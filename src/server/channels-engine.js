'use strict';
const OF = require('./owner-facts.js');   // lane wake-approve-card r6: a held digest's span in the owner's zone, named
/**
 * THE CHANNELS INGEST ENGINE — scheduler, single-flight, broadcast, and THE
 * SERIALIZED INDEX OWNER (docs/design-communication-panel.zh.md §5.1, §6.1,
 * §6.2). ORCH tier, one `create(deps)` factory, wired once from server.js.
 *
 * WHAT P0a IS: the skeleton with its load-bearing parts REAL from the first
 * commit — the per-adapter loop with its single flight, the pass that appends
 * to the durable log BEFORE it advances an anchor, the ONE broadcast per pass,
 * and the index owner that makes two overlapping passes queue instead of
 * clobber each other. Filtering, assignment, the wake decision and the outbox
 * are LATER PHASES and are deliberately absent rather than stubbed: a
 * declared-but-inert slot is the failure this design argues against.
 *
 * THE ENGINE IS THE INDEX'S ONLY WRITER (§5.1). `src/channel-store.js` gives
 * it persistent primitives and deliberately offers NOBODY a "write the whole
 * index back" call, because two adapter passes are overlapping BY DESIGN
 * (single-flight is PER ADAPTER, not a global mutex) and a read-modify-write
 * around one atomic write loses whichever landed first. A clobbered ANCHOR
 * makes the next pass SKIP messages.
 *
 * AND `adapters.json` IS THE SAME FILE-WITH-TWO-WRITERS PROBLEM (r2), which
 * this engine used to have in its textbook form: `adapterRecords()` re-parsed
 * the file on every call and `pass()` wrote its own private array back from
 * OUTSIDE any serialized door. Five failing passes of an auth-expired adapter
 * persisted `consecutiveFailures: 5` alone and `0` with a healthy neighbour
 * passing beside it — so the amber "{n} failed passes ({code})" row, the ONE
 * honesty signal that compensates for a static freshness chip, is exactly what
 * got clobbered. `store.adapters` is now the same single owner as the index:
 * `live()` hands back THE object and `update(fn)` is the only way bytes land.
 *
 * THE LANE IS ASKED, NEVER READ OFF `caps` (§4/r4). The tick's cadence is
 * `laneState(...).pollCadence` and the content/kick decision is
 * `laneState(...).carryContent`; on a scan adapter the source is
 * `scanState(...)`. No scheduler code reads `caps.receive` or
 * `caps.scanSources` — that is the whole reason those two resolvers exist.
 *
 * AND THE INGEST IS GATED ON THAT ANSWER (r3). The r2 engine asked
 * `scanState()` for the CHIP and then called `adapter.history()` regardless,
 * while `scan.hostFacts` had NO producer anywhere in the product (`scanHost`
 * had zero callers; the seed wrote `hostFacts: null` and nothing replaced it),
 * so the resolver could only ever answer `host-facts-stale` — and the fake
 * adapter re-derived its own source from `caps.scanSources[process.platform]`
 * two lines under a comment saying it never would. Measured on the shipped
 * seam: 11 records ingested, anchor advanced, unread badged, chip "not
 * scanning". Now `pass()` PRODUCES the facts (trigger ③ below), `ingest()`
 * refuses a scan lane the resolver gives no source, and the source the
 * resolver chose is HANDED to `history()` — the registry refuses a scan page
 * that carries none. The chip and the log agree in both directions.
 *
 * THE PUSH LANES (P1b, design §6.4 / fence 11 / decision 18). The engine ARMS
 * a push adapter's `live` half when the resolver says a lane is wanted
 * (`pushWanted`: enabled, its switch on — an opt-in lane needs an explicit
 * `true` — and a credential to connect with) and STOPS it when the answer
 * flips; the lane is single-use, so a re-declaration or an option change
 * arms a fresh one. A pushed event lands in the durable log FIRST and the
 * handler RETURNS (= the vendor's ack) before the index moves or a client is
 * told; content rides only while `laneState().carryContent` holds (since
 * 2026-09-26 for ANY conversation of the account) — otherwise the event is a cursor KICK (one
 * kick-origin pass per KICK_MIN_INTERVAL_MS, the sleep woken, not just a
 * fetch). THE EXCLUSIVITY MEASUREMENT: while push carries content, a record a
 * TIMER pass sees first is a miss and a record a KICK pass sees first is push
 * doing its job; only records stamped after `push.contentSince` on an
 * already-anchored conversation are judged (a first walk is a backlog);
 * `pushDemotionVerdict` over the ROLLING window demotes the lane, which is
 * SAID on the row and in the log and cleared by NOTHING but a re-declaration
 * (`setPush`), which zeroes the counters and retries the lane once.
 *
 * THE AGGREGATED IM (owner ruling 2026-09-26, design §5 invariant 6 / §6.2 /
 * §6.5 / §7.3). A linked account is an IM the owner reads WHOLE: there is no
 * `tracked` gate anywhere in this file any more — discovery walks the
 * account's cursor to the end, every conversation it lists is ingested, a
 * pushed event for a conversation nobody discovered yet is still written.
 * What the gate used to buy moved: COST to the scheduler (a due time PER
 * CONVERSATION — the owner's override, else the activity tier hot / warm /
 * cold from `caps.cadenceFor`, the push safety net folded in — processed
 * most-overdue first, spending a per-account budget in the VENDOR's own unit
 * that each adapter meters as it sends: `deps.meter(units)`), PRIVACY to the
 * agent side (reach: nothing is visible to an agent until the owner assigns
 * it at one of three grains — account / pattern / conversation — or grants
 * it). The reader surface lives here too: history on demand (`loadOlder`,
 * prepended to the log, never a wake), attachments fetched through the
 * adapter into a 0600 LRU cache per account (`attachment`), search over the
 * local logs off the event loop (`search`), the owner's per-conversation
 * refresh override (`setRefresh`), a window's `watch` heartbeat (hot while
 * open) and the agent's own refresh behind a per-conversation floor
 * (`agentRefresh`). Every time and capacity number is a SETTING read live
 * through `serverSetting` with the schema's default beside it.
 *
 * THE FAKE ADAPTER IS REGISTERED ALWAYS AND INSTANTIATED NEVER, unless
 * `VIBESPACE_CHANNELS_FAKE=1`. Registering it keeps the contract suite driving
 * real code; creating a record for it would put invented conversations in a
 * user's panel.
 */
const path = require('path');
const { Readable } = require('stream');   // B-5ab4 unit 1: a body handed to the kept files' door as a stream
const crypto = require('crypto');
const { AsyncLocalStorage } = require('async_hooks');
const { createChannelStore, pauseDoorsOf } = require('../channel-store.js');
const { walkSliced, WALK_SYNC_ROWS, WALK_SLICE_MS } = require('../channel-store.js');   // B-dfa4 cut 3: the one budgeted walk
const { clientSwapStep } = require('../client-swap-step.js');   // B-166e part 2's rule (PURE) — B-e40d's storage mounts say a swap by it too
const { createChannelRegistry, ChannelError } = require('../channels/index.js');
const { identityOf, identityMismatch, heldIdentity, mismatchSentence, namelessSentence, cancelledSentence, stampIdentity } = require('../channel-identity.js');   // verify r5: whose account a consent may land on; r6: the held identity read off the token it holds, a nameless consent; r7: a cancelled consent; lane slack-grid-identity: the one stamp rule
const caps = require('../channel-caps.js');
const LoopBlame = require('./loop-blame.js');   // lane lark-refresh-stall r2: what held the loop — the slow sync fs calls it timed (a stall's words name only that)
const { turn: loopTurn } = require('./loop-turns.js');   // B-f37d A2: one job a loop turn (the boot's queue) — each account's boot re-judge a turn of its own
const fake = require('../channels/fake.js');
const { secretBox, holdsCiphertext, vaultForDir } = require('../secret-box.js');
const VB = require('../vault-blocked.js');   // PURE: a refusal's actor name (lane vault-locked-refusal-notice)
/** What a refresh hears while the LOCKED vault keeps its sign-in closed — a pass that began locked, or a call a lock landed under (lane lark-refresh-stall r3). */
const VAULT_LOCKED_WORDS = 'the vault is locked — this account\'s sign-in opens after the owner unlocks it on this instance\'s page; the owner has already been told (For you names what is waiting on it)';
// lane lark-refresh-stall r4: the pass's own landing when it began under a DEAD sign-in (no landing yet) — a refusal it meets is the
// dead bearer's, never a landing's made meanwhile (`e.passLanding`, speakSignin, verifiedSignin)
const PASS_BEGAN_DEAD = -1;
const { VAULT_LOCKED: VAULT_LOCKED_CODE } = require('../key-file.js');   // lane vault-e2e-password-fix-r2: the vault's refusal code
const { OWN_KEY, CLUSTER_PREFIX } = require('./integration-store.js');   // the two credential-key forms, spelled ONCE (the store's)
const R = require('../integration-registry.js');   // PURE: the rows' `bindsPerAccount` + `clientFieldsOf` (the custom client's two fields)
const ROAD = require('../consent-road.js');   // lane pod-oauth-callback (PURE): the route a redirect consent lands on (the kinds digest's `consentRoute`)
const { createOAuthLoopback, OPTIONAL_SCOPES_MAX } = require('../oauth-loopback.js');
// P2: the PURE filter / assignment / renderer (design §7). Everything after
// `store.append` is PURE except the two ORCH calls at the end of `wake()`.
const F = require('../channel-filter.js');
const CR = require('../channel-ref.js');   // B-c127 PURE: THE NAME LADDER every human-visible conversation name takes (① name → ② description → ③ the id) + the card's ref
// P3: the outbox POLICY (state machine + direct/review + the receipt), the
// AgentReach ACL and the built-in Agents adapter (design §8, §9, §12.3).
const P = require('../channel-policy.js');
const ACL = require('../channel-acl.js');
const agents = require('../channels/agents.js');
const { deliveryVerdict, markFrom } = require('./channels-verdict.js');   // B-1ca5 part B: the ONE verdict (pure) every billed site asks
const webhook = require('../channels/webhook.js');   // lane webhook-l1-server: the built-in inbound door (seeded like agents)
// lane R2 verify r9: THE DRAIN'S SCHEDULING DECISION is PURE — every "what next, who is answered, when does the pass end" (src/channel-drain.js); this engine only drives it
const Drain = require('../channel-drain.js');
const DiskFree = require('../disk-free.js');   // B-5ab4 step 3A: the by-itself floor (one rule, one reader)
const WalkStep = require('../walk-step.js');   // B-5ab4 step 3A (主开发 r7394 / r7395): the earlier-messages walk's ONE writer, PURE
const Budget = require('../channel-budget.js');   // lane gmail-quota-share: the per-account vendor budget is LEARNED from the vendor's refusals (AIMD, PURE)
const ChannelSettings = require('../channel-settings.js');   // B-df40 part 3: the vendor budget / pace rows SETTING_BOUNDS derives
// R3 (2026-09-26, "lark图像不能预览吗？"): THE ONE ORDER an attachment request is
// judged in — cache first, a remembered refusal, ours only, fetchable, enabled,
// joined, the back-off, the budget, then the fetch (PURE; the vendor-whitelist
// census §7 pins that `fetchAttachment` is reached only through its `fetch`).
const Att = require('../channel-attachments.js');
const Av = require('../channel-avatars.js');   // lane channel-avatars (B-5fe1): a person's picture — memo facts, sniff, bounds
// design 008 (B-3cf8, userW's first Channels open: 77.5 MB, 1.49 s): THE FIRST SCREEN'S PREDICATE + the page rules,
// shared with the panel (PURE) — the first read views only the rows `candidateOf` names and `statusTag` decides.
const FO = require('../channel-focus.js');
const A = require('../attention-model.js');   // lane attention-predicate-shared (design q-044 decision 7): the Channels badge = the attention list's bands 1–4
const DM = require('../decision-model.js');   // lane decision-attention-facts (PURE): the duplicate-inbox key + count of a scan's facts
// verify r1 (S): the characters a name door drops (peerName / the ladder's oneLine) — the search's raw side drops them too
const { HIDDEN_RE } = require('../hidden-chars.js');
// §25 (2026-09-27, the render layer): a record's typed render tree — served for
// a record stored BEFORE its adapter wrote one (the module's `blocksOf`, read
// time, the store never rewritten) — and a mail thread's title for the eye.
const Blocks = require('../channel-blocks.js');
// lane channel-threads (2026-09-28): a message's PLACE (what it answers, which thread) and its REACTIONS — PURE
// folds over the log and the side log, read at every page; the schema + bounds are channel-record's
const Thr = require('../channel-thread.js');
// lane lark-threads (B): WHO IS THIS — the owner's names for authors, the vendor's way of naming people (PURE)
const Authors = require('../channel-authors.js');
const Rx = require('../channel-reactions.js');
// lane message-facts (B-f066, design 007): a message's FACTS — the fold of the record's own list and its `fx` side lines,
// the agent's line (PURE; the schema + bounds are channel-record's)
const Facts = require('../channel-facts.js');
const Rev = require('../channel-revisions.js');   // lane channel-record-revisions: the versions fold + the recheck plan (PURE)
const { validateSide, inertFrames, inertFrameLine, peerName } = require('../channel-record.js');   // verify r2: peerName = THE ONE door for a NAME
const { toAgentText: agentText } = require('../peer-text.js');   // lane peer-census: THE belt on every record's text as it leaves the store toward an agent (read / thread / search)
// verify r1 F2: a conversation TITLE the index holds (written by discovery through peerName — before the line rule for a
// title stored earlier) is answered to an agent by read / thread read / list / search and the CLI prints it before the
// next line: judged on its way out as one inline piece, like every name.
const agentTitle = (en, fallback) => agentText((en && en.title) || fallback, { kind: 'line', max: 300 });
// verify r3 F6 (lane peer-census): AN ID IS A LINE PIECE TOO. Every id the agent's answers carry is the vendor's (or a hostile
// adapter's) — makeRecord bounds them by LENGTH only (`str` / `peerText`), never the line rule — so a vendor id (`(id …)` on
// the record's line), an UNNAMED author's id (`<id>: > yes` on one line), a mention / replyTo / threadKey id and the
// conversation KEY (`<key> — <title>` on the read head and every list row) were printed raw before the next line's `> …`
// (reproduced over the real engine). The belt is a no-op on a real id (no frame, no hidden character), so `--to <id>`
// round-trips; a hostile id is neutered in the agent's COPY only — the store keeps what a fetch needs (r2 F6's rule).
const agentId = (v, max = 512) => (v == null ? v : agentText(v, { kind: 'line', max }));
// B-a085: a mail reply's envelope in an AGENT's view — To / Cc / Subject come from the answered message's headers (a
// PEER's display names and words), each a line piece; the Message-IDs and the anchor are ids; `added` is the agent's own
const agentEnvelope = (e) => (e && typeof e === 'object' ? { ...e, anchorId: agentId(e.anchorId), to: agentText(e.to == null ? '' : e.to, { kind: 'line', max: 8000 }), cc: e.cc == null ? e.cc : agentText(e.cc, { kind: 'line', max: 8000 }), subject: e.subject == null ? e.subject : agentText(e.subject, { kind: 'line', max: 1000 }), inReplyTo: agentId(e.inReplyTo), references: agentId(e.references, 8000) } : e);
// lane message-facts (B-f066): a message's FACTS in an AGENT's copy — the envelope is a PEER's (display names, addresses, a
// list id, a subject): every name through the name door, every address as a line piece, every line through the belt; a
// count keeps its number only (the reactions rule — counts, never who). The CLI prints `Facts.agentFactLines` of THIS.
const agentFacts = (list) => Facts.mapFactStrings(list, { name: (v) => peerName(v, 200) || '', id: (v) => agentText(v, { kind: 'line', max: 320 }), line: (v) => agentText(v, { kind: 'line', max: 200 }) });
const { threadsOf: threadsRow, reactionsOf: reactionsRow, revisionsOf: revisionsRow, METHOD_GATES } = require('../channels/index.js');   // + lane message-facts: `factsOf` is declared by its gate
const { searchRowOf } = require('../channels/index.js');   // design 010: the vendor's own search row (never a vendor name here)
const SR = require('../channel-search.js');   // design 010 (PURE): the merge, the refusal table, the snippet bound
// lane dc-channels-seams (rv-channels-core C11): the three families `create()` composes over ONE context object (the composition root)
const ChannelsAccess = require('./channels-access.js');
const GM = require('../grant-model.js'); // PURE: THE grant model (lane grants-unify — the round-robin's members are its answer)
const ChannelsGrants = require('./channels-grants.js'); // ORCH: the channel doors' rows in THE grants store (lane grants-unify)
const ChannelsOutbound = require('./channels-outbound.js');
const ChannelsAuth = require('./channels-auth.js');
// lane lark-search-poll (B-5aab, 2026-09-28 — design §27): THE CHANGE FEED's PURE arithmetic (the window, the page's
// trust verdict, the fold into owed marks / births, the measurement); the scheduling is drain rule 21, the one lane
// answer channel-caps `feedState` — this engine only DRIVES it (`feedPage`)
const Feed = require('../channel-feed.js');
const Census = require('../channel-census.js');   // lane scheduler-census-index (B-7978, PURE): the card's clock census as kept judgements

/** THE REAL ADAPTERS (P1). Each module names its integration row
 *  (`integration`), its Test runner (`integrationTest`), its per-record
 *  options (`OPTIONS`) and its label — the engine reads THOSE, never the
 *  kind: the contract suite's census forbids a branch on an adapter id
 *  anywhere outside src/channels/. A kind with no module here (the fakes) is
 *  seeded by the dev seam and never CONNECTED.
 *  lane dc-channels-manifest: DERIVED from THE vendor list (src/channels/registry-list.js, PURE — one line per vendor,
 *  the same list the browser's settings / registry rows derive from): each manifest names its adapter module by repo
 *  path. The module IS the registered thing (register() validates every field read here — F2); `registry.vendor(kind)`
 *  answers where a by-kind map used to. */
const VendorList = require('../channels/registry-list.js');
const VENDOR_ROOT = path.join(path.dirname(require.resolve('../channels/registry-list.js')), '..', '..');   // the manifests' `adapter` paths are repo-relative
const adapterOf = (m) => require(path.join(VENDOR_ROOT, m.adapter));
const REAL_ADAPTERS = Object.freeze(VendorList.MANIFESTS.map(adapterOf));
// the name-form setting a kind with no `nameField` row of its own reads (the first vendor that declares one)
const NAME_FIELD_KEY = Object.keys(ChannelSettings.CHANNEL_SETTINGS).map((k) => ChannelSettings.declaredKey(k, 'nameField')).find(Boolean) || null;
// lane dc-channels-consent: every adapter DECLARES how its consent comes back (`consent` row, src/channels/index.js
// validateConsent) — a bad row refuses to load here, by name, never at the first sign-in
const { validateConsent } = require('../channels/index.js');
for (const m of REAL_ADAPTERS) validateConsent(m.kind, m.consent);
/** The at-rest key for the adapters' OWN tokens (design §13: a second store
 *  from the integrations layer's — a user's consent, not an admin's
 *  credential — with its own key file). */
const KEY_FILE = '.channels-key';
/** An ACCOUNT's own OAuth client (2.369.165, design-integrations-per-
 *  account r4 §2.3): `credentialKey:'custom'` + `credential {appId,
 *  appSecretEnc}` on the adapter RECORD, the secret sealed under THIS
 *  engine's `.channels-key` — the mounts' `clientId` + `clientSecretEnc`
 *  shape. `cluster:<k>` (an env preset by key) is unchanged; `own` (the
 *  retired card's values) is copied onto the record once, reader-side. */
const CUSTOM_KEY = 'custom';
/** A consent flow started BEFORE its account exists (the account dialog's
 *  sign-in block): the token it mints waits, sealed, in memory until
 *  `connect({flowId})` creates the record — or until this long has passed. */
const PENDING_FLOW_TTL_MS = 30 * 60 * 1000;
/** DUPLICATE (r4 §8.1 #2, D4): the DECLARED set of fields a copy of an
 *  account carries — the suite derives its assertions from this table and
 *  every key has exactly one implementation in `duplicate()`. `paths` are
 *  the record paths each entry writes; nothing else on the copy differs
 *  from a fresh record of its kind. */
const DUPLICATE_FIELDS = Object.freeze([
  Object.freeze({ key: 'kind', paths: Object.freeze(['kind']), why: 'the copy is an account of the same type' }),
  Object.freeze({ key: 'client', paths: Object.freeze(['credentialKey', 'credential']), why: 'the OAuth client choice: the preset key, or the custom id + secret RE-SEALED (two accounts of one app are the common case)' }),
  Object.freeze({ key: 'filters', paths: Object.freeze(['options']), why: 'the account\'s declared filters (the option rows its adapter declares)' }),
  Object.freeze({ key: 'pushClaim', paths: Object.freeze(['push.claimedExclusive']), why: 'the push exclusivity DECLARATION (the switch itself starts at its default)' }),
  Object.freeze({ key: 'senderLine', paths: Object.freeze(['senderHonestyLine']), why: 'the per-channel sender honesty switch' }),
]);
/** …and what a copy NEVER carries, each for a reason (r4 §8.1 #2). */
const DUPLICATE_NEVER = Object.freeze([
  Object.freeze({ key: 'token', why: 'a login is one person\'s consent — the copy signs in on its own' }),
  Object.freeze({ key: 'refresh', why: 'a per-conversation refresh override is the original account\'s choice about its own conversations' }),
  Object.freeze({ key: 'access', why: 'access grants and notifications address the original account\'s conversations' }),
  Object.freeze({ key: 'reach', why: 'a grant names the original account\'s id' }),
  Object.freeze({ key: 'log', why: 'the message log and its cursors belong to the original account\'s conversations' }),
]);
/** The "For you" inbox key a failing adapter files under (fence 8). One key
 *  for the layer, like login-expiry-watch's `accounts`. */
const INBOX_KEY = 'channels';
/** A DECLARED human-visible string this engine files into the "For you"
 *  inbox as STRUCTURE (`i18n: {text, detail[], source}` = `{key, params}`),
 *  which the CLIENT words with its own t() — the server sends structure, the
 *  client says the words (a3 i18n). The marker is the identity; the i18n
 *  extractor censuses `i18nKey(…)` like `t(…)`, so every key has zh+ja rows.
 *  The English `text`/`detail` beside it stay: the store's dedupe key and the
 *  agent CLI's contract (test-channel-outbox / -acl pin their words). */
const i18nKey = (s) => s;
const INBOX_SOURCE = { key: i18nKey('Channels') };
const RESOLVED_BY = 'system';

/** §6.2's per-ACCOUNT budget (2026-09-26): the adapter DECLARES it in
 *  `caps.budget` = `{unit:'request'|'quota-unit', settingKey, default,
 *  metered}` — the setting it names (a row of its vendor's table in
 *  src/channel-settings.js) is read live, so this engine never names an
 *  adapter id. An undeclared adapter (the built-in Agents row, a suite's
 *  module) gets this many calls a minute, charged one per call. */
const DEFAULT_BUDGET_PER_MIN = 600;
/** The legacy export name (a suite still reads it). */
const REQUESTS_PER_MINUTE = DEFAULT_BUDGET_PER_MIN;
/** How long a window's `watch` heartbeat keeps a conversation HOT. */
const WATCH_TTL_MS = 90e3;
/** Retention runs at most this often per conversation (it rewrites the log). */
const TRIM_EVERY_MS = 6 * 3600e3;
/** Distinct authors remembered per conversation (the pattern rules' facts). */
const AUTHORS_MAX = 30;
/** A broadcast names at most this many conversations before it sends the whole digest. */
const PARTIAL_MAX = 200;
// B-f32b r2 (the coordinator's ruling, 2026-10-03): an account's CLOCK census (hot / warm / cold / due — every row's
// cadence at the instant) is recomputed at most this often; a broadcast inside the window reads the last one and arms
// ONE trailing recompute + broadcast at the window's end, so the card always settles on the exact numbers
const CENSUS_EVERY_MS = 5 * 1000;
// lane scheduler-census-index (B-7978): what the census index bought, measured by scripts/measure-channels-pass.mjs —
// 90 298 rows (4 authoritative-feed accounts + 2 tier accounts), 50 rounds × 6 account passes, the clock +5 s a round
const CENSUS_INDEX_PROOF = Object.freeze({ date: '2026-10-07', version: '2.369.232', box: 'dev (32 cores)', rows: 90298, before: { roundMs: 278.1, maxPassMs: 355.3, censusShare: 0.97 }, after: { roundMs: 1.7, maxPassMs: 3.4, censusShare: 0.12, rowsReadPerRound: 29 } });
// lane channel-drain-scale (2026-10-06 — a 89 000-row mailbox: `digest` / `adapterView` / `schedulerView` /
// `clockCensus` rebuilt the account views at EVERY answered fetch of a pass): THE VIEWS ARE PACED — a pass broadcasts
// its early keys at most once per VIEW_PACE_MS (physical time); a key answered inside the window waits with its answer
// for the window's broadcast (≤ VIEW_PACE_MS, or the pass's end), which still goes out FIRST (r8: the window repaints
// with the toast). The `early` set keeps its rule: a key said early is not said again at the end.
const VIEW_PACE_MS = 250;
/** An attachment larger than this is refused by name (Lark serves ≤ 100 MB without Range). */
const ATTACHMENT_MAX_BYTES = 100 * 1024 * 1024;
/** Hints a history() page may hand back (Gmail's `changed` threads) — bounded. */
const DUE_HINTS_MAX = 2000;
/** Poll cadences (seconds) — the floor is the VENDOR's, so it comes from caps. */
const RECONCILE_SECONDS = 15 * 60;
/** Exponential backoff after a typed ACCOUNT failure — `transport`, `auth-expired`,
 *  `vendor-error`, … (never `rate-limited` since lane R5: see RATE_BACKOFF_MS). */
const BACKOFF_MS = [0, 30e3, 2 * 60e3, 5 * 60e3, 15 * 60e3];
/** A vendor RATE refusal is a SHORT wait (lane R5, 2026-09-26 — the owner:
 *  "gmail一直被限速 你可能要控制下gmail默认的读取速度"; three Gmail refusals of
 *  "Units per minute per user" had climbed the ladder above to its 15-minute
 *  maximum while the per-minute budget was never exceeded — the vendor meters
 *  finer than a minute). The vendor's own hint first (`Retry-After` /
 *  `x-ogw-ratelimit-reset`, carried as `err.detail.retryAfterSec`, honoured up
 *  to RATE_RETRY_AFTER_MAX_MS), else 5 s doubling to 60 s. A rate strike never
 *  advances the failure ladder (`consecutiveFailures`, the 3-strike "For you"
 *  item); a refusal that PERSISTS through RATE_STRIKES_LOUD strikes in a row
 *  (≈ 7 min of refusals despite the pace) is said once in "For you". */
const RATE_BACKOFF_MS = [5e3, 10e3, 20e3, 40e3, 60e3];
/** lane R5 verify r3: a pace reservation older than this was never metered (a contract violation) — the phantom is dropped. */
const PACE_RESERVE_TTL_MS = 2000;
/** A PACED pass is long (the owner's 873-conversation first read at one
 *  thread a second is ~15 min): it says its progress — the conversations it
 *  read so far and the account's first-read count — at most this often, never
 *  per fetch (the broadcast law: one recomputed result per change, bounded). */
const PROGRESS_EVERY_MS = 5000;
/** HOTFIX 2.369.226: the longest synchronous run of drain steps before the pass yields the event loop once. */
const STEP_SLICE_MS = 25;
const RATE_RETRY_AFTER_MAX_MS = 15 * 60e3;
const RATE_STRIKES_LOUD = 10;
/** THE REFRESH REQUEST SET (lane R2 verify r5): a refresh is a REQUEST into
 *  the account's coalescing set, drained by the pass loop alone. At most
 *  REFRESH_QUEUE_CAP untaken waiters per account (past it:
 *  `refresh-queue-full`, by name) — an agent at CAP − REFRESH_OWNER_RESERVE,
 *  so the owner's press and a window's open are never refused by an agent's
 *  storm (r6). The numbers are the PURE drain's (src/channel-drain.js rule 1,
 *  r9); a waiter the loop has not answered within REFRESH_WAIT_MS hears
 *  `{ok, pending}` and leaves the set. */
const { REFRESH_QUEUE_CAP, REFRESH_OWNER_RESERVE } = Drain;
const REFRESH_WAIT_MS = 30e3;
/** THE CHANNELS SETTINGS THE ENGINE READS — default, min, max — the SAME
 *  numbers as their rows in src/lib/settings-schema.js (the aggregate suite
 *  pins every channels.* number row against this table: one set of bounds,
 *  two spellings, never drifting). A stored value outside them is used
 *  clamped AND SAID once per key/value (lane R2 verify, 2026-09-26: 1800
 *  typed for "at most 900" ran as 900 with no sentence anywhere). The
 *  ENGINE's own rows are below; every vendor's budget / pace row is DERIVED
 *  from its table in src/channel-settings.js (B-df40 part 3) — the default,
 *  min and max the schema row shows and the adapter's caps spread. */
const ENGINE_BOUNDS = {
  'channels.pollHotSec': { dflt: 30, min: 10, max: 300 },
  'channels.pollWarmSec': { dflt: 300, min: 30, max: 900 },
  'channels.pollColdSec': { dflt: 900, min: 60, max: 900 },      // = channel-caps COLD_MAX_SEC, the owner's 15-min maximum
  'channels.hotRecentMinutes': { dflt: 60, min: 5, max: 1440 },
  'channels.warmRecentHours': { dflt: 24, min: 1, max: 168 },
  'channels.agentRefreshFloorSec': { dflt: 20, min: 5, max: 900 },
  'channels.agentBudgetSharePct': { dflt: 25, min: 5, max: 100 },
  // B-5ab4 step 3A (lane lg-providers): the background walk's share of each account's minute (the owner: «slowly, never in the way»)
  'channels.walkBudgetSharePct': { dflt: 25, min: 5, max: 50 },
  'channels.historyPageSize': { dflt: 50, min: 10, max: 200 },
  // B-5ab4 unit 1 (r6592 A6; the fresh read's MUST 1): the person's storage limit — NONE by default and at 0 (nothing is ever
  // removed); the schema's row says the same (a 5120 / 64 row here clamped a typed 0 to 64 MB and removed the kept files beyond it)
  'channels.attachmentBudgetMB': { dflt: 0, min: 0, max: 102400 },
  // lane channel-threads (spec §3.7, drain rule 20): the reaction list calls a reader may cause per account per
  // minute (0 = never list — events only), how long a fetched list is fresh, the per-thread walk floor
  'channels.reactionsPerMin': { dflt: 20, min: 0, max: 600 },
  'channels.reactionsTtlMin': { dflt: 10, min: 1, max: 1440 },
  'channels.threadFloorSec': { dflt: 60, min: 10, max: 3600 },
  // lane lark-search-poll (design §8's settings + owner decision 4): the change feed's tick, its overlap (the index lag),
  // the single-chat catch-up's reach, and the relaxed per-conversation net once the feed is proven complete (5 min)
  'channels.feedEverySec': { dflt: 30, min: 10, max: 300 },
  'channels.feedOverlapSec': { dflt: 60, min: 30, max: 600 },
  'channels.feedBackfillDays': { dflt: 7, min: 0, max: 30 },
  'channels.relaxedPollSec': { dflt: 300, min: 60, max: 900 },
  // lane lark-threads (A2): the recent-roots recheck's cadence per active conversation (drain rule 22a)
  'channels.threadRecheckSec': { dflt: 3600, min: 300, max: 86400 },
  // lane dm-reply-infers: how long after a principal's own send a plain message may still be judged an answer (F.INFER.hours)
  'channels.replyInferHours': { dflt: 24, min: 1, max: 168 },
};
const SETTING_BOUNDS = Object.freeze({ ...ENGINE_BOUNDS, ...ChannelSettings.boundsOf(ChannelSettings.CHANNEL_SETTINGS) });
/** Consecutive failures before the adapter row goes amber and says so. */
const FAILURES_BEFORE_LOUD = 3;
/** the chain's follow (主开发 r6836 (3), design D5): a pass that could not STORE what it fetched for want of room — this computer's
 *  disk is full (ENOSPC) or the account's quota is used up (EDQUOT): never a vendor's error. */
const diskFullOf = (err) => !!err && (err.code === 'ENOSPC' || err.code === 'EDQUOT');
/** lane lark-threads (A2): the recent-roots recheck's page (the chat's newest messages, newest first). */
const RECHECK_PAGE = 50;
/** lane lark-threads (A4): feed hits the chat read did not find, read BY ID — at most this many per feed tick per
 *  account; an answer that is not a thread reply (and a refusal) is remembered this long per message id, never re-asked
 *  per tick; the hits waiting for their conversation's read, bounded (the oldest dropped). */
const BYID_PER_TICK = 5;
const BYID_MEMORY_MS = 6 * 3600e3;
const FEED_MISSING_MAX = 500;
/** lane lark-search-poll verify r1: chats the change feed saw that a COMPLETE listing did not — remembered (for one cold
 *  cycle) so their hits never re-arm a discovery walk per feed page. */
const FEED_UNLISTED_MAX = 500;
/** Records per history page. */
const PAGE = 50;
/** Pages one pass may walk before it gives up and reports `complete:false` —
 *  fence 9 says keep paging to the anchor, and this bounds "keep". */
const MAX_PAGES = 20;
/** Discovery pages (of ≤100 conversations) one pass may walk (a sanity bound
 *  of 20 000 conversations): the cursor is WALKED TO THE END — a walk the
 *  budget or this bound cuts short keeps its cursor for the next pass. The
 *  old bound of 5 pages meant conversation 501 was never discovered. */
const DISCOVERY_MAX_PAGES = 200;
/** lane channel-feed-authority: the listing's re-walk under an authoritative carrying feed (the unlisted net only). */
const FEED_ONLY_REWALK_MS = 24 * 3600e3;
/** P1b — the push lanes. A kick-origin pass is coalesced to at most one per
 *  this interval per adapter (a burst of kicks is one pass); the index
 *  update + broadcast after pushed records is debounced by this much (ONE
 *  broadcast per batch, never per message); vendor event ids are remembered
 *  this many deep for at-least-once replays (fence 11). */
const KICK_MIN_INTERVAL_MS = 3000;
const PUSH_NOTIFY_DEBOUNCE_MS = 250;
const PUSH_EVENT_DEDUP_MAX = 5000;
/** P2 — assign / filter / wake (design §7). Matched hits that are waiting
 *  (a digest window, a push coalescing window, a group with no live member,
 *  a pacing refusal) live on the index entry — PERSISTED, bounded to this
 *  many with an `elided` count — so a restart delivers them instead of
 *  forgetting them; the in-memory half is only the timer. */
const PENDING_CAP = 30;
/** Records the estimate reads from a conversation's log before it says
 *  `sampled` (the reader's cap is the estimator's honesty input, §7.1). */
const ESTIMATE_CAP = 5000;
/** How long after boot leftover pending hits are delivered as one digest. */
const BOOT_PENDING_DELAY_MS = 5000;
/** The coalescing window's default and ceiling (fence 12; the setting
 *  `channels.pushCoalesceSeconds` overrides within [0, max]). */
const COALESCE_DEFAULT_SECONDS = 60;
/** The group list's LAST LINE (design §22, 2.369.159): one line, bounded —
 *  a cache on the index entry beside `lastAt`, re-derivable from the log. */
const LAST_TEXT_MAX = 160;
const lastTextOf = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, LAST_TEXT_MAX);
/** §25: a row's one-line preview is the MESSAGE — a ticket banner, the quoted
 *  history and a signature are not. Read off the newest appended record's
 *  render tree (the store returns what it wrote); a record with no tree keeps
 *  the store's own text. */
/** A scope set's identity (order-free) — "did the credential's scopes change". */
const scopeKey = (list) => (Array.isArray(list) ? list.map(String).sort().join(' ') : '');
function previewText(w) {
  const newest = Array.isArray(w && w.fresh) ? w.fresh.find((r) => r && Number(r.at) === Number(w.lastAt) && Array.isArray(r.blocks)) : null;
  return (newest && Blocks.previewOf(newest.blocks, LAST_TEXT_MAX)) || w.lastText;
}
/** lane attention-rule-at-you: the NEWEST record of a batch that @s the owner, as the row quotes it (`{at, text, who}`), or
 *  `prev` when the batch holds none newer. */
function atYouLastOf(prev, recs, selfId) {
  let best = prev && Number(prev.at) > 0 ? prev : null;
  for (const r of Array.isArray(recs) ? recs : []) {
    if (!FO.mentionsSelf(r, selfId) || !(Number(r.at) > (best ? Number(best.at) : 0))) continue;
    best = { at: Number(r.at), text: lastTextOf((Array.isArray(r.blocks) && Blocks.previewOf(r.blocks, LAST_TEXT_MAX)) || r.text), who: String((r.author && r.author.name) || '').slice(0, 100) };
  }
  return best;
}
/** The row's @-me facts: the kept instants past the read line + the newest one's words ({} when none is unread). */
function atYouView(en) {
  const line = Number(en.readAt) || 0;
  const ats = (Array.isArray(en.atYouAts) ? en.atYouAts : []).filter((at) => Number(at) > line);
  if (!ats.length) return {};
  const l = en.atYouLast && Number(en.atYouLast.at) > line ? en.atYouLast : null;
  return { atYouAts: ats, ...(l ? { atYouText: l.text || '', atYouWho: l.who || '' } : {}) };
}
const COALESCE_MAX_SECONDS = 600;
// r7390 (2): THE WHY SAID TO A PERSON IS TRUE — an abandoned prepend says «rewritten» only when the log was (the store's whys
// replaced, cut, removed); a read that came back short (`short`) has its own words and code word; any other (`tail`: more new
// messages than the rewrite carries) the plain «could not be saved»
const REWRITTEN_WHYS = new Set(['replaced', 'cut', 'removed']);
const abandonWords = (why) => (REWRITTEN_WHYS.has(why) ? 'the log was rewritten while the page was written' : why === 'short' ? 'the log could not be read whole while the page was written' : 'the log changed while the page was written');
const abandonWhyWord = (why) => (REWRITTEN_WHYS.has(why) ? { why: 'log-rewritten' } : why === 'short' ? { why: 'log-short' } : {});


function create(deps = {}) {
  const {
    dataDir,
    broadcast = () => {},
    now = () => Date.now(),
    env = process.env,
    registry = createChannelRegistry(),
    // The §14 integration store (src/server/integration-store.js): adapters are
    // handed its `resolveIntegration` and NEVER read process.env; its
    // `onChange` re-asks every live adapter's `auth.state()` so a withdrawn
    // credential flips the Adapters row, not only the Integrations card.
    // Optional: the contract and engine suites run without one.
    integrations = null,
    // The "For you" inbox (UserTodoManager) a failing adapter SPEAKS in and
    // the SAME producer retracts from (fence 8). Optional: without it the
    // failure reaches the adapter row and the log only.
    userTodos = null,
    // The consent-flow machine (src/oauth-loopback.js). A suite hands one
    // built on a FREE port; production builds the default (the registry's
    // fixed Lark callback).
    oauth = null,
    // Adapters' HTTP. Injected by the suites (a recorded vendor); production
    // uses the runtime's fetch — in-process, bounded, never a child process
    // per item (fence 3).
    fetch: fetchFn = undefined,
    log = console,
    // P2 (design §7.4 / fence 2): THE delivery ladder (src/server/
    // conversation-deliver.js) — the ONLY thing that may open an unattended
    // turn, already behind the spend authorizer. The engine forwards to
    // `deliverToConversation` with its own declared reason and adds NOTHING
    // beside it; a refusal is stashed through the ladder's own durable stash
    // and rides the agent's next turn. Without a ladder, hits stay PENDING
    // on the index (bounded) until one is wired.
    deliver = null,
    // The setting reader (`channels.pushCoalesceSeconds`, fence 12).
    serverSetting = () => undefined,
    // B-eca3: the collect window of a direct send's receipt (channel-policy COLLECT_WINDOW_MS) — a CONSTANT, never a setting
    // (no schema row ever named it); a suite shortens it here (null ⇒ the constant).
    collectWindowMs = null,
    // lane pod-oauth-callback: THIS INSTANCE'S ADDRESS (src/server/instance-url.js `url()`, the ONE resolver) — a redirect
    // consent (Lark, Gmail) lands on <https address>/api/channels/oauth/cb/<kind> when the browser is elsewhere
    // (src/consent-road.js); null ⇒ the adapter's own loopback, as before.
    publicUrl = () => null,
    // The LIVE agent sessions an assignment can address: `() => [{cid, name,
    // groups[]}]` — cid is the conversation id the ladder addresses; groups
    // are the task-group ids the session belongs to (round-robin, §7.3).
    liveSessions = () => [],
    // B-43bc: the roster's deciding door (channels-wiring): `(cids?) => Promise<number>` — waits, bounded, for the Task Groups
    // read of the live members whose membership is still being READ (their roster entry's `groupsUnread`); null = none
    readMembership = null,
    // B-43bc third cure (L4): the kept deliveries' bound — `{convs, perConv}` (default 200 conversations × 50 each); past it a
    // kept delivery is dropped and SAID; and the hand-over mark's — `{handedPer, handedKeys}` (default 200 records a name,
    // 2 000 names; it forgets only what nothing waits for, and says so), `sayMs` its line's window (default 30 s), and
    // `takeWaitMs` how long a second chain waits for a start in flight (B-1ca5, default 30 s). A suite narrows them to reach a
    // bound with a few records.
    heldBound = null,
    lineageOf = null,   // B-4852: the Task Group store's ONE lineage reader (ids → ancestors) — an ENDED conversation's recorded own groups are re-read with it
    // B-1ca5 follow-up: `({adapterId, convId}) => void`, told when a chain starts waiting for a start in flight — a suite's
    // signal that the second chain reached its read (never a fixed sleep); null in production
    onTakeWait = null,
    // lane R5 (drain rule 18): the PER-SECOND bucket runs on a PHYSICAL clock —
    // the vendor meters requests in real time, whatever the engine's logical
    // `now` says (a suite freezes `now`; the bucket must still refill). Default:
    // the monotonic `performance.now()`. `sleep(ms)` = how a pace wait passes;
    // default a real, stop-wakeable timer. A suite may inject both (a private
    // pace clock its `sleep` advances) so pacing is exact and instantaneous.
    paceClock = () => performance.now(),
    sleep: sleepImpl = null,
    // B-5ab4 step 3A: the earlier-messages walk's NEXT LOOK — `(adapterId, ms, run)`; default a real unref'd timer. A suite injects
    // its own (it advances its clock by `ms` and awaits `run()`), so a walk of many pages runs at once and in order.
    walkLater: walkLaterImpl = null,
    // B-5ab4 step 3A: the by-itself floor's READ of the channels folder's disk — default src/disk-free.js diskFree (statfs off the
    // loop, one read in flight); a suite injects `() => ({free, total} | null)` to place a disk at will
    diskRead: diskReadImpl = null,
    // B-5ab4 step 3A U1's cure (主开发 r7267 (E)): the walk's read of a log's oldest record answers within this, or it is UNREAD
    // (a suite places a read that never answers with a short one)
    walkHeadDeadlineMs = 10e3,
    // r7267's readers: a walked page's own save answers within this, or the step says «a page is still landing» (the flight stays
    // the conversation's one flight: no second request while it is out)
    walkFlightDeadlineMs = 120e3,
    // 2.369.195: THE STORAGE MOUNTS' OWN OAUTH CLIENTS an account may borrow
    // (`{ list(vendor), of(mountId) }` over src/mounts.js's
    // `oauthClientsFor` / `oauthClientOf`). `of` hands back the DECRYPTED
    // client; the engine re-seals the secret under `.channels-key` at once
    // (`sealCustom`) and never answers it on a route. Optional: without it a
    // `fromMount` choice is refused by name (`no-mounts`).
    mountClients = null,
    // THE DECISION ENGINE (D1 of docs/design-decision-api.zh.md: src/server/decision-engine.js — the ONE decisions-API
    // caller, its memo + budget + journal), ONE instance for both of its uses here: lane decision-attention's judged rows
    // ask it through src/server/channels-attention.js (null = no judged rows); lane decision-rule's pre-judge asks it for
    // the `decision` rule (null ⇒ a decision rule never hits — fail closed).
    decisionEngine = null,
    // B-f32b r2: the clock census's pace (ms) and its trailing timer `(fn, ms) => {cancel()}` — a suite injects both
    censusEveryMs = CENSUS_EVERY_MS,
    censusTimer = (fn, ms) => { const h = setTimeout(fn, Math.max(0, ms)); if (h.unref) h.unref(); return { cancel: () => clearTimeout(h) }; },
    // lane grants-unify: THE grants store (src/server/grants-store.js — or a getter); absent ⇒ the instance's installed one
    // for this data dir. Who may see a conversation, who a notification may wake, the raw-API tiers: its rows.
    grants = null,
    // B-dfa4 cut 3: a suite's { syncRows, sliceMs, onSlice } for every budgeted walk (the store's layout, the due index, the
    // boot's sweep) — a small stand-in walked in slices, a write placed between two of them; absent ⇒ the store's numbers
    walk = null,
  } = deps;
  if (!dataDir) throw new Error('channels-engine: dataDir is required');
  const CG = ChannelsGrants.create({ grants, dataDir });

  // lane channel-threads: ONE write hook — every log writer (a pass, the push lane, a backfill, a trim, the side
  // log) keeps the derived caches (the thread index, the message → conversation map) honest; never a call-site list
  const store = createChannelStore({ dir: path.join(dataDir, 'channels'), now, log, onWrite: (a, c, w) => onStoreWrite(a, c, w), walk, heldRetry: deps.channelsHeldRetry || null });
  // B-f37d A2: the boot trace's step (server.js wires bootTrace.step through channels-wiring): a start step's hold carries its name
  const bootStep = typeof deps.bootStep === 'function' ? deps.bootStep : (name, fn) => fn();
  // B-f276 (主开发 r460): A HELD INDEX PAUSES THE CHANNELS ENGINE — nothing runs half-blind over the empty list. While the
  // store's index is held (its read failed), no tick, no poll, no push taken in, no send: every door refuses BY NAME (the
  // store's own code: store-blocked, 503) before any state changes. HELD_DOORS (below the API) is the census of the doors.
  // A2 (r487): the channels engine reads FIVE families — any one held pauses it (the groups engine asks for its own three)
  const CHAN_FAMILIES = ['index.json', 'poll-stamps.json', 'adapters.json', 'outbox.json', 'aliases.json'];
  const indexHeld = () => store.heldOf(CHAN_FAMILIES).length > 0;   // «the channels are paused» (the name kept from the index's first form)
  const PAUSED_WORDS = 'the channels are paused: the list of conversations (index.json) could not be read — nothing is fetched or sent until it reads again and VibeSpace is restarted (it is loaded at the next start)';
  const pausedWords = () => {
    const first = store.heldOf(CHAN_FAMILIES)[0] || 'index.json';
    if (store.familyKind && store.familyKind(first) === 'appeared') return `the channels are paused: ${(store.familyCame && store.familyCame(first)) ? `${store.familyCame(first)} (beside ${first})` : first === 'index.json' ? 'the list of conversations (index.json)' : first} appeared since the start (or its storage does not keep file numbers stable) — it is kept as it is; nothing is fetched or sent until VibeSpace is restarted (it is loaded then)`;   // B-f276 1b (its reads r1 N1, r2 N5)
    if (first === 'index.json') return store.familyState && store.familyState(first) === 'a-person' ? 'the channels are paused: the list of conversations (index.json) could not be read as itself (damaged) — nothing is fetched or sent until a person starts it empty (For you) or puts a good copy back and restarts VibeSpace' : PAUSED_WORDS;
    const how = store.familyState ? store.familyState(first) : 'by-itself';
    if (how === 'a-person') return `the channels are paused: ${first} could not be read as itself (damaged) — nothing is fetched or sent until a person starts it empty (For you) or puts a good copy back`;
    if (how === 'next-start') return `the channels are paused: ${first} could not be read — nothing is fetched or sent until it is loaded at the next start of VibeSpace (restart once it reads again)`;
    return `the channels are paused: ${first} could not be read — nothing is fetched or sent until it reads again (VibeSpace reads it again by itself)`;
  };
  /** the digest's `paused` (word 8): the held files, and how the first one lifts ('by-itself' | 'next-start' | 'a-person') */
  const pausedFacts = () => { const files = store.heldOf(CHAN_FAMILIES); return { files, lifts: (store.familyState && files[0] && store.familyState(files[0])) || null }; };
  const pausedError = () => { const e = new Error(pausedWords()); e.code = 'store-blocked'; e.status = 503; e.paused = true; return e; };
  const pausedAnswer = () => ({ ok: false, code: 'store-blocked', paused: true, error: pausedWords() });
  let pausedSaid = false, startOnRead = false, starts = 0;
  const sayPaused = () => { if (pausedSaid) return; pausedSaid = true; log.warn(`[channels] ${pausedWords()} — the engine does not start${store.index.held && store.index.held() ? '; once the file reads again, restart VibeSpace to load it' : ''}`); };
  // lane decision-attention (D2): the first screen's JUDGED rows — the scan, the examples, the draft; a verdict is patched
  // in by one partial broadcast of its row. The body it reads = the conversation's newest records (the store's tail).
  const attention = require('./channels-attention.js').create({ dataDir, decision: decisionEngine, serverSetting, now, log, notify: (keys) => notify(keys),
    policy: () => FO.attentionPolicy((k) => serverSetting(k)),   // lane attention-policy: the owner's switches (the judge sees what they let go)
    viewNow: (key) => { const en = store.index.live()[key]; const rec = en && !en.unlistedAt && adapterRecords().adapters.find((r) => r.id === en.adapterId); return rec ? rowView(rec, en) : null; },
    accountNever: (id) => { const r = adapterRecords().adapters.find((x) => x.id === id); return !!(r && r.judge === 'never'); },
    tailOf: (v, o) => attentionTail(v, o),
    // lane decision-attention-facts: the facts of ONE scan (built once per drain) + the row's read line / own newest message
    facts: () => attentionScanFacts(),
    factsOff: () => { try { attnInbox.drop(); } catch { } },   // B-0f37 follow (r5106 (1)): the judge switched off — the kept map dropped
    rowState: (key) => { const en = store.index.live()[key]; return en ? { readAt: Number(en.readAt) || 0, selfAt: Number(en.selfAt) || 0, lastAt: Number(en.lastAt) || 0 } : null; } });
  // A store file whose bytes did not parse at boot was SET ASIDE (r2 — never
  // silently read as empty and overwritten): ONE "For you" item per file,
  // naming where its bytes are. The store already logged the named line.
  // B-f276 (lane bl-windows, 主开发 r457): a store file whose READ FAILED is HELD — nothing set aside, nothing written over,
  // every change to it refused — and read again by the store. ONE "For you" item per file names the act that lifts it: the
  // six small families load by themselves when they read (nothing to do — the item says so and is resolved); the index and
  // the poll stamps are loaded at the next start (the item says the file reads again now: restart VibeSpace).
  const HELD_HEAD = i18nKey('Channels: {file} could not be read — it is held: nothing was set aside or written over');
  const HELD_BY_ITSELF = i18nKey('Every change to it is refused and the channels are paused until it reads again. VibeSpace reads it again by itself and loads it when it reads — nothing to do.');
  const HELD_STAMPS = i18nKey('Every change to it is refused and the channels are paused until it is loaded at the next start of VibeSpace: once it reads again, restart VibeSpace. Nothing is lost — each conversation is then fetched from where it was, and nothing is added twice.');
  const HELD_GROUPS = i18nKey('Every change to it is refused and the agent groups are paused until it reads again. VibeSpace reads it again by itself and loads it when it reads — nothing to do.');   // the agent groups' files pause the agent groups, not the channels
  // the index held = the channels PAUSED (主开发 r460): the truth of the moment, the pushed messages' clock, the act by name
  const PAUSED_HEAD = i18nKey('Channels paused: {file} could not be read — nothing is fetched or sent until it reads again');
  const PAUSED_DETAIL = i18nKey('Nothing was set aside or written over. A pushed message is delivered again only while its sender retries, so reading it again soon matters. VibeSpace reads it again; once it reads, restart VibeSpace to load it.');
  const PAUSED_READS_DETAIL = i18nKey('It is loaded at the next start of VibeSpace; until then the channels stay paused — nothing is fetched or sent.');
  const HELD_READS = i18nKey('Channels: {file} reads again — restart VibeSpace to load it');
  const HELD_READS_DETAIL = i18nKey('It is loaded at the next start of VibeSpace; until then it stays held and every change to it is refused.');
  const HELD_LOADED = i18nKey('Channels: {file} read again and loaded — nothing to do');
  const HELD_LOADED_DETAIL = i18nKey('It read again and is loaded; changes to it are written again.');
  // what the read again FOUND, said as it is (the read's M3): torn bytes / a file gone — the next start's act named
  // B-f276 1b (r809): torn bytes are HELD (damaged — one door: a person starts it empty), a file that appeared since the start is kept
  const DAMAGED_HEAD = i18nKey("Channels: {file} could not be read as itself (damaged) — every change to it is refused");
  const DAMAGED_DETAIL = i18nKey("Nothing was set aside or written over. Put a good copy back while VibeSpace is stopped, or press Start it empty: its bytes are set aside under a dated name (nothing is deleted) and it starts empty.");
  const APPEARED_HEAD = i18nKey("Channels: {file} appeared since the start (or its storage does not keep file numbers stable) — it is kept as it is and loaded at the next start");   // r1588 (7): the other cause named
  const APPEARED_DETAIL = i18nKey("Every change to it is refused until then: restart VibeSpace to load it.");
  const EMPTIED_HEAD = i18nKey("Channels: {file} started empty — its damaged bytes are kept as {where}");
  const PAUSED_HEAD_START = i18nKey("Channels paused: {file} could not be read — nothing is fetched or sent until it reads again and VibeSpace restarts");
  const PAUSED_HEAD_DAMAGED = i18nKey("Channels paused: {file} could not be read as itself — nothing is fetched or sent until it is started empty or a good copy is put back");
  const HEADS_HELD = new Set([HELD_HEAD, PAUSED_HEAD, PAUSED_HEAD_START, PAUSED_HEAD_DAMAGED, DAMAGED_HEAD, APPEARED_HEAD]);
  const heldItemOf = (file) => (x) => x && x.origin === 'channels' && x.i18n && x.i18n.text && HEADS_HELD.has(x.i18n.text.key) && x.i18n.text.params && x.i18n.text.params.file === file;
  const fillHead = (key, file) => key.replace('{file}', file);
  const whenTodos = (fn, label) => { if (!userTodos) return; if (typeof userTodos.whenRead === 'function') userTodos.whenRead(fn, label); else fn(); };
  function fileHeldNotice(q) {
    const paused = q.file === 'index.json';
    const damaged = q.kind === 'damaged', appeared = q.kind === 'appeared';
    // B-f276 1b: the head names what LIFTS it (A3's read, should 3) — a damaged file's one door is a person's (Start it empty)
    const head = appeared ? APPEARED_HEAD : damaged ? (paused ? PAUSED_HEAD_DAMAGED : DAMAGED_HEAD) : paused ? PAUSED_HEAD_START : HELD_HEAD;
    const tail = appeared ? APPEARED_DETAIL : damaged ? DAMAGED_DETAIL : paused ? PAUSED_DETAIL : q.lifts === 'next-start' ? HELD_STAMPS : q.groups ? HELD_GROUPS : HELD_BY_ITSELF;   // the store says which files are the groups' (it owns their names)
    try {
      userTodos.add(INBOX_KEY, {
        origin: 'channels', text: fillHead(head, q.came || q.file),   // its round wp3niroz5 (2): the file that CAME, by name
        detail: `${q.file} was ${q.why}.\n${tail}`,
        urgency: 'high', by: 'agent', sessionName: 'Channels',
        ...(damaged ? { action: { type: 'channel-store-damaged', file: q.file } } : {}),   // the one door (src/foryou-actions.js)
        i18n: { text: { key: head, params: { file: q.came || q.file } }, detail: [{ key: tail }], source: INBOX_SOURCE },
      });
    } catch (e) { log.warn(`[channels] could not file the held-file notice for ${q.file}: ${(e && e.message) || e}`); }
  }
  store.onHeldRead?.(() => { try { notify([], { full: true }); } catch { /* the panel re-reads on its next draw */ } });   // the panel's line follows
  store.onHeldRead?.((ev) => whenTodos(() => {
    if (!userTodos || typeof userTodos.redrawItem !== 'function') return;
    const pred = heldItemOf(ev.file);
    const it = (userTodos.openItems ? userTodos.openItems() : []).find(pred);
    try {
      if (ev.state === 'reads-again') {
        const rd = ev.file === 'index.json' ? PAUSED_READS_DETAIL : HELD_READS_DETAIL;
        userTodos.redrawItem(pred, { text: fillHead(HELD_READS, ev.file), detail: `${ev.file} reads again.\n${rd}`, i18n: { text: { key: HELD_READS, params: { file: ev.file } }, detail: [{ key: rd }], source: INBOX_SOURCE } });
      } else if (ev.state === 'appeared' && ev.q) {
        fileHeldNotice(ev.q);   // a file that appeared since the start: its own item (kept, loaded at the next start)
      } else if (ev.state === 'emptied' && it) {
        const where = (ev.q && ev.q.to) || '';
        userTodos.redrawItem(pred, { text: EMPTIED_HEAD.replace('{file}', ev.file).replace('{where}', where), detail: `${ev.file}: ${EMPTIED_HEAD.replace('{file}', ev.file).replace('{where}', where)}`, i18n: { text: { key: EMPTIED_HEAD, params: { file: ev.file, where } }, source: INBOX_SOURCE } });
        userTodos.setStatus(it.id, 'done', 'agent');
      } else if (it) {
        userTodos.redrawItem(pred, { text: fillHead(HELD_LOADED, ev.file), detail: `${ev.file}: ${HELD_LOADED_DETAIL}`, i18n: { text: { key: HELD_LOADED, params: { file: ev.file } }, detail: [{ key: HELD_LOADED_DETAIL }], source: INBOX_SOURCE } });
        userTodos.setStatus(it.id, 'done', 'agent');
      }
    } catch (e) { log.warn(`[channels] the held-file notice of ${ev.file} was not redrawn: ${(e && e.message) || e}`); }
  }, "the channels' held-file notice"));
  // B-f276 1b (r809): every entry is a HOLD — nothing is set aside at a start (torn bytes are held as damaged, with their one door)
  for (const q of store.quarantined || []) {
    if (!userTodos || typeof userTodos.add !== 'function') break;
    fileHeldNotice(q);
  }
  // THE KEY-FILE LAW (lane key-file-law-stores): a key is minted only while adapters.json and every account's own
  // callers.json hold no ciphertext — else `key-missing` (the account card's why), never a key that opens nothing
  // channel-store-off-loop (commit 1): adapters.json is the store writer's now and may lag memory — the check reads the
  // store's LIVE records first (a token sealed in memory a moment ago holds a ciphertext the file may not show yet)
  // B-f276 (主开发 r459): UNKNOWN IS NEVER «NO CIPHERTEXT» — the accounts' torn bytes set aside beside adapters.json may hold
  // sealed sign-ins this value opens: they count too (listed once at the start, off the loop; null = not listed yet = holds).
  // When ONLY a copy holds, ONE journal line names it and the two acts that end it (the account card's words are owed).
  const asideSaid = new Set(), asideHolds = new Map();
  const accountsHold = () => {
    const chan = path.join(dataDir, 'channels');
    if (holdsCiphertext({ values: [store.adapters.live()], files: [path.join(chan, 'adapters.json')], each: [{ dir: chan, file: 'callers.json' }] })) return true;
    const aside = store.adapters.asideCopies ? store.adapters.asideCopies() : [];
    if (!aside) return true;
    const hit = aside.find((n) => { if (!asideHolds.has(n)) asideHolds.set(n, holdsCiphertext({ files: [path.join(chan, n)] })); return asideHolds.get(n); });   // each copy read ONCE (a refusal may be asked on every render)
    if (!hit) return false;
    if (!asideSaid.has(hit)) { asideSaid.add(hit); log.warn(`[channels] the accounts' store value is missing and ${hit} (adapters.json's set-aside copy) holds sealed sign-ins — no new value is made over them: put the value's file back, or remove ${hit} and restart VibeSpace to start over`); }
    return true;
  };
  const box = secretBox(path.join(dataDir, KEY_FILE), { hasCiphertext: accountsHold });
  /** lane vault-e2e-password-fix-r2: the vault holds this store's key and is LOCKED — every account's sign-in (and every
   *  app credential the integrations store seals) is closed until a person unlocks: a STATE of its own, never "expired" */
  const vaultLocked = () => { try { const r = box.refusal(); return !!(r && r.code === VAULT_LOCKED_CODE); } catch { return false; } };
  /** lane vault-locked-refusal-notice: a sign-in the LOCKED vault keeps closed is noted by the account's label (the vault's
   *  ONE helper — the owner's For-you item names it; the store road noted «VibeSpace — the channels store» beside it) */
  const noteLocked = (rec) => { try { const v = vaultForDir(dataDir); if (v && typeof v.blocked === 'function') v.blocked(VB.actorOf(rec && rec.label), VB.wait('channel-signin'));   /* B-627b: a kind of wait */ } catch { } };
  const flows = oauth || createOAuthLoopback({ now, log });
  // design 018 → lane dc-channels-consent: THE ONE CONSENT MACHINE — a per-boot HMAC key signs each redirect consent's
  // state (a restart ends every flow anyway). The state's SHAPE, the landing page and the relay setting are the
  // adapter's declared `consent` row; this machine only signs, reads the row's setting and dispatches on the row.
  const consentKey = crypto.randomBytes(32);
  const signState = (clear) => crypto.createHmac('sha256', consentKey).update(String(clear)).digest('base64url');
  const consentRowOf = (kind) => { const m = registry.vendor(kind); return (m && m.consent) || null; };
  function relayUrlOf(row) {
    const s = row && row.relayUrlSetting;
    if (!s) return '';
    let v;
    try { v = serverSetting(`channels.${s.key}`); } catch { v = undefined; }
    return v === undefined || v === null ? s.fallback : String(v).trim();
  }
  /** The consent facts an adapter whose row declares a LANDING is handed (`deps.consent`): `sign` = the per-boot state
   *  HMAC, `relayUrl()` = its row's relay setting, `publicUrl()` = this instance's address (lane pod-oauth-callback: the
   *  route a redirect consent lands on), `fleetRelayUrl()` = the fleet's relay page (lane oauth-relay-road: the admin
   *  host's /relay/, one registered address for every pod and kind — lane oauth-relay-one-source: the integration store's
   *  ONE reader, the presets' fleet.json, live; this engine reads no env for it); every other adapter gets none. */
  const instanceAddress = () => { try { return publicUrl() || null; } catch { return null; } };
  const fleetRelayUrl = () => { try { return integrations && typeof integrations.fleetRelayUrl === 'function' ? String(integrations.fleetRelayUrl() || '').trim() : ''; } catch { return ''; } };
  const consentDepsOf = (kind) => { const row = consentRowOf(kind); return row && row.landing ? Object.freeze({ sign: signState, relayUrl: () => relayUrlOf(row), publicUrl: instanceAddress, fleetRelayUrl }) : null; };

  // Built-ins. The three fakes exercise BOTH axes; the real adapters register
  // the same way and nothing downstream learns their names.
  for (const mod of [fake.fakePoll, fake.fakePush, fake.fakeScan, agents, webhook, ...REAL_ADAPTERS]) {
    if (!registry.has(mod.kind)) registry.register(mod, { vendor: REAL_ADAPTERS.includes(mod) });
  }
  // The built-in Agents adapter (§12.3) exists where the server NAMES its
  // agent sessions: seeded whenever `liveSessions` was handed in (the wiring
  // always does; a bare suite engine has no sessions to address, so it gets
  // no row — the P0 exit "three fake rows" stays byte-true there).
  const agentsWanted = Object.prototype.hasOwnProperty.call(deps, 'liveSessions');
  // lane webhook-l1-server: THE SEEDED MODULES (`seed: true`) — each seeded where the server wires what it needs: an
  // `http-inbound` door exists where the server mounts src/routes/webhook.js (`deps.httpInbound`), the agents roster where
  // it names its sessions (`liveSessions`). Never a branch on a kind or on `builtin`.
  const SEEDED = [agents, webhook].filter((m) => m.seed === true);
  const seedWanted = (m) => (registry.capsOf(m.kind).pushTransport === 'http-inbound' ? deps.httpInbound === true : agentsWanted);
  // Each row's Test runner belongs to its CONSUMER (src/channels/<kind>.js);
  // the store only dispatches (§14.3 constraint 1: the store constructs no
  // vendor request — and the fake has no vendor to request from).
  if (integrations && typeof integrations.registerTest === 'function') {
    // D7 (r4): an account-bound row (`bindsPerAccount`) has NO Test verb — it
    // is not a card, and the store refuses `test()` on it by name; its runner
    // is never registered (the adapter modules keep `integrationTest` for
    // their own shape suites).
    const reg = (id, fn) => { if (R.bindsPerAccount(id)) return; if (!(integrations.hasTestRunner && integrations.hasTestRunner(id))) integrations.registerTest(id, fn); };
    for (const m of [fake, ...REAL_ADAPTERS]) if (m.integration && typeof m.integrationTest === 'function') reg(m.integration, (args) => m.integrationTest(args, fetchFn));
  }
  const resolveIntegration = integrations && typeof integrations.resolveIntegration === 'function'
    ? (id, opts) => integrations.resolveIntegration(id, opts) : undefined;
  const rowOf = (mod) => (mod && mod.integration ? R.rowById(mod.integration) : null);

  const live = new Map();     // adapterId -> { adapter, record, passing, failures, nextAt, budget }
  const paceCarry = new Map();   // adapter id -> the ghost of a dropped entry (its minute window + per-second bucket) until the id is rebuilt
  let timer = null;
  let stopped = false;
  // R4 verify r5 (money): a per-PROCESS id stamped on every wake reservation
  // (reserveWake). A reservation that outlived a CRASH — the process died
  // between the reservation (before the ladder) and the finalize (after) —
  // stays COUNTED against the cap for 24 h with no finalized row and no live
  // process: fail-closed is right, but a boot that finds a reservation from a
  // PREVIOUS boot (a different BOOT_ID — a new process is a new boot by
  // construction) with no outcome can RELEASE it by evidence
  // (`releaseStaleReservations`). A reservation from THIS boot is an in-flight
  // wake and is never touched.
  const BOOT_ID = `${process.pid}.${Date.now().toString(36)}.${Math.random().toString(36).slice(2, 8)}`;

  // ── adapter records: THE LIVE OBJECT, never a fresh parse (r2) ───────────
  // Every caller shares one object, so a mutation made by a failing pass is
  // still there when a healthy neighbour's pass writes. `adapterRecords()`
  // stays synchronous because it is on the render path (`digest()`); the WRITE
  // goes through the serialized door below.
  let seeded = false;
  const seededNow = new Set();
  function adapterRecords() {
    const a = store.adapters.live();
    if (!seeded && !a.adapters.length && env.VIBESPACE_CHANNELS_FAKE === '1') {
      // The NAMED dev/test seam. Records are written once so a restart shows
      // the same rows and `tracked` survives it.
      // Seeded from each adapter's own CAPABILITY ROW, never from its name —
      // the same discipline every other site here obeys, and the reason the
      // contract suite's grep census finds no branch on `kind` anywhere.
      a.adapters = fake.FAKE_KINDS.map((kind) => {
        const c = registry.capsOf(kind);
        return {
          id: kind, kind, label: kind, enabled: true,
          auth: { tokenEnc: null, expiresAt: null, scopes: [] },
          lastPass: null, consecutiveFailures: 0,
          push: { enabled: c.receive === 'push' && !c.pushOptIn, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] },
          scan: c.receive === 'scan' ? { hostId: null, chosenSource: null, grantAskedAt: null, hostFacts: null } : null,
        };
      });
      seeded = true;
      saveAdapters().catch((err) => console.warn('[channels] adapters write failed:', err && err.message));
    }
    // The SEEDED rows (agents, webhook): NOT removable, no consent flow, each seeded from its module's own capability row
    // by its id (never a branch on kind). An inbound door is its conversations' only source, so its push claim is
    // `exclusive` (the record carries content); `builtin` stays on the agents row as the client's word (a projection).
    for (const m of SEEDED) {
      if (!seedWanted(m) || seededNow.has(m.kind) || a.adapters.some((r) => r.id === m.kind)) continue;
      const c = registry.capsOf(m.kind);
      const inbound = c.pushTransport === 'http-inbound';
      a.adapters.push({
        id: m.kind, kind: m.kind, label: m.label || m.kind, enabled: true, ...(m.listed === false ? { builtin: true } : {}),   // the client's word for an UNLISTED internal watcher
        auth: { tokenEnc: null, expiresAt: null, scopes: ['local'], user: 'you' },
        lastPass: null, consecutiveFailures: 0,
        push: { enabled: inbound, claimedExclusive: inbound ? 'exclusive' : 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] },
        scan: c.receive === 'scan' ? { hostId: null, chosenSource: null, grantAskedAt: null, hostFacts: null } : null,
      });
      seededNow.add(m.kind);
      saveAdapters().catch((err) => console.warn('[channels] adapters write failed:', err && err.message));
    }
    return a;
  }

  /** THE ONE write of adapters.json. Serialized by the store; the records it
   *  writes are the LIVE ones every caller has been mutating. */
  function saveAdapters() { return store.adapters.update(() => {}); }

  // ── THE ADAPTER'S OWN TOKEN, encrypted at rest (design §13) ──────────────
  // A user's consent lives on the adapter RECORD as `auth.tokenEnc` (secret-box,
  // `data/.channels-key`), beside the two facts `authState` resolves from —
  // the stamped expiry and the scopes. Written through the store's serialized
  // door like every other byte of adapters.json; decrypted only for the
  // adapter that owns it. `publicView` never carries it (see `digest`).
  /** The scopes a consent dropped (bounded strings; never a secret). lane slack-scopes-lark-reauth verify r1: bounded by the
   *  consent machine's OWN optional bound (one constant) — at 16, a Lark consent narrowed through every group (17 scopes with
   *  the wide one) lost the feed's search scope from the record, and the card named only half of what Lark refused. */
  /** lane lark-minutes-scopes: how many of the app's enabled permissions a consent's token still lacks (the next pages). */
  const morePendingOf = (n) => Math.max(0, Math.min(10000, Math.floor(Number(n) || 0)));
  // lane channel-row-notices: WHICH permissions are left (names, bounded) — the row names their feature families
  const pendingScopesOf = (xs) => [...new Set((Array.isArray(xs) ? xs : []).filter((x) => typeof x === 'string' && x && x.length <= 200))].slice(0, 1000);
  const refusedScopesOf = (xs) => [...new Set((Array.isArray(xs) ? xs : []).filter((x) => typeof x === 'string' && x && x.length <= 200))].slice(0, OPTIONAL_SCOPES_MAX);
  function tokensFor(rec) {
    const read = () => {
      const a = rec.auth || {};
      if (!a.tokenEnc) return { token: null, why: 'never-authenticated' };
      try { return { token: JSON.parse(box.dec(a.tokenEnc)), why: null }; }
      catch (e) {
        if (e && e.reason === VAULT_LOCKED_CODE) { noteLocked(rec); return { token: null, why: 'vault-locked' }; }   // r2: the adapter throws `vault-locked`
        return { token: null, why: `token-undecryptable: ${(e && e.message) || e}` };
      }
    };
    return {
      read,
      /** `meta.consent` = a human consent (the adapter's exchange); `meta.supersedes` = the refresh token the writer READ
       *  (a refresh's persist, an invalid_grant stamp): the write lands ONLY while the store holds that token at APPLY
       *  time (verify r6: a compare-and-swap inside the serialized door — the r5 re-read-then-enqueue relied on there
       *  being no await between the two, a fact one edit reopens; a patched copy with an await between them reverted a
       *  re-authorize again). Answers `{written}` or `{written:false, superseded:true, held}`. */
      async write(token, meta = {}) {
        // verify r5 (credential): a token that NAMES another identity than the account's is REFUSED, never stored —
        // a re-authorize as another Google / Lark user (the wrong account in the vendor's chooser) used to land with
        // ok:true and retarget every assignment and grant on this record onto a stranger's mailbox. The identity is
        // stamped by the first consent that names one, survives a disconnect, and only remove() forgets it.
        // verify r6: the held identity is read off the token the record HOLDS when it carries no stamp (a legacy
        // Lark record's auth.user is a display name — a stranger's consent used to bind it).
        // verify r7: EVERY judgement runs INSIDE the serialized callback, at apply time (the identity check used to sit
        // before the store's await — two consents of one tick on an unbound record were both judged against nothing
        // and the record ended bound to whichever was enqueued last); a CONSENT names an account or is refused
        // whatever the record holds; a consent whose flow was CANCELLED meanwhile (`meta.consent.cancelled()` — a
        // disconnect, a cancel, a newer sign-in, the timeout) is refused: the human act that cancelled it is the later
        // one and used to be undone by this write landing after it; a CAS write never lands on a CLEARED store.
        const offered = identityOf(token);
        const consent = meta.consent || null;
        const enc = box.enc(JSON.stringify(token));
        const supersedes = meta.supersedes === undefined ? undefined : String(meta.supersedes || '');
        let verdict = { written: true };
        try {
          await store.adapters.update(() => {
            if (consent) {
              // verify r8: the engine's own stop is a cancel too (an injected loopback is its owner's to stop), and the
              // refusal says what the record HOLDS (a refused sign-in on a connected record no longer reads "nothing was connected")
              const c = (typeof consent.cancelled === 'function' ? consent.cancelled() : null) || (stopped ? 'shutdown' : null);
              if (c) { verdict = { written: false, cancelled: String(c), held: !!read().token }; return; }
              if (!Object.keys(offered).length) { verdict = { written: false, nameless: true }; return; }
            }
            const held = heldIdentity(rec, read().token);
            const mm = identityMismatch(held, offered);
            if (mm) { verdict = { written: false, mismatch: mm }; return; }
            if (supersedes !== undefined) {
              const cur = read().token; const curRt = cur ? String(cur.refresh_token || '') : '';
              if (!cur || curRt !== supersedes) { verdict = { written: false, superseded: true, held: cur ? curRt : null }; return; }
            }
            const nextScopes = Array.isArray(meta.scopes) ? meta.scopes.slice() : [];
            const scopesChanged = scopeKey(rec.auth && rec.auth.scopes) !== scopeKey(nextScopes);
            rec.auth = { ...(rec.auth || {}), tokenEnc: enc, expiresAt: meta.expiresAt == null ? null : Number(meta.expiresAt), scopes: nextScopes, user: meta.user || token.name || token.email || token.openId || (rec.auth && rec.auth.user) || null, updatedAt: now() };
            // inc-muk9jj0j-rel3: WHEN THE CREDENTIAL'S SCOPES CHANGED — every conversation judged before it is re-judged
            // (a refresh re-writing the same scopes is not a change: `updatedAt` moves on every refresh, this does not)
            if (scopesChanged || consent) rec.auth.scopesAt = now();
            // owner ruling (2026-09-28): a CONSENT carries what it dropped (the sign-in's one narrowing retry — the vendor
            // refused an optional scope on its page); a refresh keeps the evidence of the consent it renews
            if (consent) rec.auth.refusedScopes = refusedScopesOf(meta.refusedScopes);
            if (consent) rec.auth.morePending = morePendingOf(meta.morePending);   // lane lark-minutes-scopes: the pages left
            if (consent) rec.auth.morePendingScopes = pendingScopesOf(meta.morePendingScopes);   // lane channel-row-notices: which,
            if (consent) rec.auth.nextPageCount = morePendingOf(meta.nextPageCount);   // …the next page's size
            if (consent) rec.auth.morePendingPages = morePendingOf(meta.morePendingPages);   // …and the pages left
            // lane slack-grid-identity: THE ONE STAMP RULE (src/channel-identity.js `stampIdentity`) — a fact the vendor
            // names later (the organisation a workspace joined) is LEARNED once, never a different person; an unchanged
            // identity is not rewritten. A consent's card line says what it learned (`lastAuthNote`), the next one clears it.
            const st = stampIdentity(rec.identity, offered);
            if (st.changed) rec.identity = st.identity;
            if (consent) { if (st.learned) rec.lastAuthNote = { code: 'enterprise-learned', at: now() }; else delete rec.lastAuthNote; }
            if (st.learned) verdict.learned = st.learned;
          });
        } catch (err) { speakUnsaved(rec, err); throw err; }
        if (verdict.mismatch) throw new ChannelError('forbidden', mismatchSentence(rec.label || rec.id, verdict.mismatch), { retryable: false, detail: { identityMismatch: verdict.mismatch } });
        if (verdict.nameless) throw new ChannelError('forbidden', namelessSentence(rec.label || rec.id, 'the sign-in named no account'), { retryable: false, detail: { nameless: true } });
        if (verdict.cancelled) throw new ChannelError('auth-expired', cancelledSentence(rec.label || rec.id, verdict.cancelled, verdict.held), { retryable: false, detail: { cancelled: verdict.cancelled } });
        if (verdict.written) retractUnsaved(rec);
        if (verdict.learned) log.log(`[channels] ${rec.id}: the sign-in names the organisation ${verdict.learned} the account's identity did not — the same account; its identity learned it`);
        return verdict;
      },
      async clear() {
        await store.adapters.update(() => { rec.auth = { tokenEnc: null, expiresAt: null, scopes: [], user: null, updatedAt: now(), scopesAt: now() }; });
      },
    };
  }
  /** Per-record scratch an adapter may keep (a mailbox cursor); plain JSON,
   *  never a secret — the token store above is for those. */
  function stateFor(rec) {
    return {
      read: () => ({ ...((rec.state && typeof rec.state === 'object') ? rec.state : {}) }),
      write: (patch) => store.adapters.update(() => { rec.state = { ...((rec.state && typeof rec.state === 'object') ? rec.state : {}), ...(patch || {}) }; }, { paced: true }),   // channel-store-off-loop: an adapter's cursor after its rows (appended, on disk) — paced
    };
  }

  function adapterFor(rec) {
    let e = live.get(rec.id);
    if (!e || e.kind !== rec.kind) {
      // The resolver goes in FIRST and by name (the registry suite's
      // card-only control patches exactly this call); the P1 deps — the
      // record's token store, its scratch state, the consent machine, the
      // engine's finish hook and the injected fetch — ride on `adapterDeps`.
      // P3: the built-in Agents adapter sends through THE ladder and lists
      // the sessions the server names — both handed down, never reached for.
      // `credentialKey` = THIS account's binding (2026-09-22): every
      // resolveIntegration the adapter makes carries it, so two accounts of
      // one kind refresh with their OWN clients whatever the row's pick says.
      // `meter` (2026-09-26): the adapter charges every request it ACTUALLY
      // sends, in its declared unit, to THIS account's budget window.
      // `pace` (lane R5): the adapter AWAITS it before every request it sends
      // (drain rule 18's bucket, the SAME one the pass's `wait` reads) and
      // then meters it — the per-second shape is enforced call by call.
      const adapterDeps = { fetch: fetchFn, log, tokens: tokensFor(rec), state: stateFor(rec), people: { read: () => store.peopleRead(rec.id), write: (m) => store.peopleWrite(rec.id, m), held: () => !!(store.peopleHeld && store.peopleHeld(rec.id)), onLift: (fn) => { const off = store.onPeopleLift ? store.onPeopleLift(rec.id, fn) : () => { }; const l = liftOffs.get(rec.id) || []; l.push(off); liftOffs.set(rec.id, l); return off; } }, oauth: flows, consent: consentDepsOf(rec.kind), onAuthDone: (adapterId, r) => onAuthDone(adapterId, r), deliver, liveSessions, credentialKey: rec.credentialKey || null, meter: (units) => { const x = live.get(rec.id) || paceCarry.get(rec.id); if (x) charge(x, units); }, pace: (units) => paceWait(rec.id, units, rec), named: (convId) => { const en = store.index.entry(rec.id, String(convId), { create: false }); return !!(en && en.named === true); }, held: (convId) => !!store.index.entry(rec.id, String(convId), { create: false }),   /* B-2f6c: the row exists (a lost cursor reads it once) */
        // lane webhook-l1-server: the account's OWN data directory (data/channels/<id>/), the channels secret-box, a stored
        // record by its vendor id, an instance setting — handed to every adapter, read by the ones that need them
        ownDir: path.join(dataDir, 'channels', String(rec.id)), secrets: { seal: (v) => box.enc(v), open: (v) => box.dec(v) }, findRecord: async (convId, vendorId) => (store.index.entry(rec.id, String(convId), { create: false }) ? await findStored(rec.id, String(convId), String(vendorId)) : null), setting: (key) => { try { return serverSetting(key); } catch { return undefined; } },
        // lane lark-refresh-stall r2: the hub's witness of a stall — what loop-blame timed over that window ('disk' or null);
        // r3: over the HOLD's own windows (the request's live clock measured them), none ⇒ null
        loopWitness: (heldMs, windows) => { const ws = (Array.isArray(windows) ? windows : []).filter((w) => w && Number.isFinite(w.from) && Number.isFinite(w.to)); return ws.length ? caps.stallWitnessOf(LoopBlame.blame(Math.min(...ws.map((w) => w.from)), Math.max(...ws.map((w) => w.to)), { k: LoopBlame.KEPT }), { heldMs: Number(heldMs) || 0, windows: ws }) : null; } };
      // r4: the resolver is PER RECORD (`resolverFor`) — an account's own
      // (`custom`) client lives on its record, a preset in the store.
      const adapter = registry.create(rec.kind, rec, { now, resolveIntegration: resolverFor(rec), ...adapterDeps });
      if (rec.credentialKey === OWN_KEY) scheduleInline(rec);   // the reader-side legacy copy (r4 §2.6)
      e = { kind: rec.kind, adapter, record: rec, passing: null, failures: 0, nextAt: 0, win: null, exhaustedAt: 0, waiting: 0, authState: null, chargeBy: null,
        // 2026-09-26: the conversations made due NOW (a kick naming them, an
        // adapter's `changed` hint, a refresh), the discovery walk's resumable
        // cursor (lane discovery-cursor-persist: read back from the record — a restart resumes it), and the last time an
        // unconnected account was re-asked
        dueNow: new Set(), disc: discFromRecord(rec), discoverSoon: false, lastIdleAt: 0,
        // P1b: the push lane's runtime — the handle, the arm token every
        // callback is keyed on, the event-id memory, the coalesced batch and
        // the kick timer.
        liveHandle: null, liveToken: null, seenEvents: new Map(), pushBatch: null, pushTimer: null, kickTimer: null, lastKickAt: 0, kickAfter: false,
        // r5: THE REFRESH REQUEST SET, its one pending drain, the drain a running
        // pass owes, and the back-off WINDOW the owner's one honoured press is
        // keyed on (a new window per failure). r9: the set is the PURE drain's
        // state (`dq`: the waiters in filing order + the pass — src/channel-drain.js);
        // `waiters` maps each id to its settle-able promise (the delivery side)
        dq: Drain.empty(), waiters: new Map(), drainTimer: null, drainAfter: false, backoffEpoch: 0, ownerPressEpoch: -1, after: null,
        // lane R5: the PER-SECOND bucket (`paceTok` = {tokens, at}; null = full,
        // never used), the last second's charges (the card's number), the
        // sleeps a stop / a drop must wake, and the RATE ladder beside the
        // failure one (`rateStrikes`, the back-off's kind, the vendor's hint)
        paceTok: null, paceRecent: [], sleepers: new Set(), rateStrikes: 0, backoffKind: null, retryAfterSec: null,
        // lane R5 verify r2: the units `paceWait` let through that their meter has not charged yet (an ATOMIC reservation)
        paceInflight: 0, paceInflightAt: 0, paceLeakWarnAt: 0,
        // lane lark-search-poll: THE CHANGE FEED's memory — the message ids it saw (dedup across the overlap, the
        // measurement's "found"; FEED_SEEN_MAX / 2 h), the groups it found that discovery has not listed yet (≤ 200,
        // cleared by a complete discovery walk), the page tokens (the engine's — never the drain's), the start of this
        // process's first window (the measurement never judges before it), the sliding minute's page instants, the
        // records waiting for a complete window to cover them, the describe budget
        feedSeen: new Map(), feedGroups: new Map(), feedUnlisted: new Map(), feedTokens: { steady: null, catchUp: null }, feedMemStart: null, feedCalls: [], feedPending: [], feedDescribe: { at: 0, n: 0 }, feedPrevSig: null,
        // lane lark-search-miss: the completed windows (≤ Feed.SEARCH_WINS_MAX `[from, to]` — which windows searched a missed
        // record) and the newest instant a hit named per conversation (≤ Feed.FEED_SEEN_MAX — a miss's `hadSearchHit`)
        feedWins: [], feedConvAt: new Map(),
        // lane lark-threads (A4): the feed hits behind an owed chat read (≤ FEED_MISSING_MAX: vendorId → {convId, at,
        // observedAt}) — one the read did not find is read BY ID; the by-id answers remembered (≤ FEED_MISSING_MAX,
        // BYID_MEMORY_MS: vendorId → {at, kind}) and the tick's by-id count
        feedMissing: new Map(), byIdMem: new Map(), byIdTick: { at: 0, n: 0 },
        // r5 verify: the tick found the account busy while its rows were due — the
        // next pass, whatever its origin, does the timer's work (no starvation
        // of the due list by a storm of requests)
        timerDue: false };
      // verify r4: an exit never refills — a rebuilt entry (disconnect + re-authorize, an options rebuild, a client
      // switch, disable + enable) inherits the dropped one's minute window and per-second bucket (`paceCarry`)
      const ghost = paceCarry.get(rec.id);
      if (ghost) { e.win = ghost.win; e.exhaustedAt = ghost.exhaustedAt; e.paceTok = ghost.paceTok; e.paceRecent = ghost.paceRecent; e.paceLeakWarnAt = ghost.paceLeakWarnAt; paceCarry.delete(rec.id); }
      live.set(rec.id, e);
    } else { e.record = rec; e.adapter.record = rec; }
    return e;
  }

  /** The adapter's OWN answer to "can you authenticate right now", cached on
   *  the live entry so the synchronous digest can read it. Asked at the start
   *  of every pass and again whenever an integration changes (§14.3: a
   *  withdrawn application credential must answer `needs-credentials`, not
   *  `connected`, and it must do so on the Adapters row). */
  async function refreshAuth(e) {
    try { e.authState = await e.adapter.auth.state(); }
    catch (err) { e.authState = { state: 'unknown', why: `auth.state threw: ${(err && err.message) || err}` }; }
    // lane vault-e2e-password-fix-r2: a sign-in (or an app credential) the LOCKED vault keeps closed is the row's state BY
    // NAME — the pass builds no request and counts no failure, the card says 「保险库已锁定——先解锁」 with the door
    const why = String((e.authState && e.authState.why) || '');
    if (vaultLocked() && ((e.record && e.record.auth && e.record.auth.tokenEnc) || why === 'vault-locked' || /the vault is locked/.test(why))) e.authState = { state: 'vault-locked', why: 'vault-locked', expiresAt: null };
    return e.authState;
  }
  let offIntegrations = null;
  if (integrations && typeof integrations.onChange === 'function') {
    offIntegrations = integrations.onChange((id, why) => {
      Promise.all([...live.values()].map(refreshAuth)).then(() => { if (!stopped) notify([]); }).catch(() => {});
      // B-166e part 2 (1): the presets reloaded (or the vault opened: the tokens readable again) — a swapped client is said
      if (id === null && (why === 'presets' || why === 'vault') && !stopped) clientSwapCheck().catch((err) => log.warn(`[channels] client-swap check failed: ${(err && err.message) || err}`));
    });
  }

  // ── SETTINGS, read LIVE (2026-09-26: every time and capacity number) ─────
  // `serverSetting` answers the sparse stored value (undefined = unset), so
  // each reader carries the schema's own default beside its bounds.
  // A key the table does not name gets the registry's sanity range — never an
  // adapter's key since B-df40 part 3 (registration refuses an undeclared one).
  const clampSaid = new Set();   // `${key}=${stored}` already said
  function setting(key, dflt = null) {
    const b = SETTING_BOUNDS[key] || { dflt: null, min: 1, max: 1e6 };
    const d = dflt !== null && dflt !== undefined ? dflt : b.dflt;
    let v; try { v = Number(serverSetting(key)); } catch { v = NaN; }
    if (!Number.isFinite(v)) return d;
    const c = Math.min(b.max, Math.max(b.min, v));
    if (c !== v && !clampSaid.has(`${key}=${v}`)) {
      clampSaid.add(`${key}=${v}`);
      log.warn(`[channels] setting ${key} = ${v} is ${v > b.max ? `above its maximum ${b.max} — using ${b.max}` : `below its minimum ${b.min} — using ${b.min}`} (change it in Settings → Channels)`);
    }
    return c;
  }
  /** The activity tiers (§6.2) — `caps.cadenceFor` clamps to COLD_MAX_SEC. */
  function tiers() {
    return {
      hotSec: setting('channels.pollHotSec'),
      warmSec: setting('channels.pollWarmSec'),
      coldSec: Math.min(caps.COLD_MAX_SEC, setting('channels.pollColdSec')),
      hotRecentMinutes: setting('channels.hotRecentMinutes'),
      warmRecentHours: setting('channels.warmRecentHours'),
      relaxedSec: setting('channels.relaxedPollSec'),   // lane lark-search-poll: the net under a CARRYING feed
    };
  }
  /** lane lark-search-poll: the change feed's settings, read LIVE. */
  const feedOpts = () => ({ everySec: setting('channels.feedEverySec'), overlapSec: setting('channels.feedOverlapSec') });
  /** lane lark-search-miss: the measurement's rule revision — a feed row measured under an older one starts over once. */
  const FEED_MEASURE_REV = 2;
  const historyPageSize = () => Math.round(setting('channels.historyPageSize'));
  /** row B-5ab4 unit 2b (主开发 r6561 / r6567): HOW LONG A CONVERSATION's MESSAGES ARE KEPT — `channels.retention`, read at EACH trim:
   *  «keep» (the default: every message kept, nothing read to decide) or «bounds» (decision 14's 90 days / 5,000 records / 7-day
   *  floor — the release's trim). Only the exact word «bounds» trims by age or count: an unset key (settings are stored sparse — the
   *  default is never written) or a settings file held unreadable keeps every message, the side that deletes nothing */
  const retentionOpts = () => { let v; try { v = serverSetting('channels.retention'); } catch { v = undefined; } return v === 'bounds' ? {} : { keep: true }; };
  const agentRefreshFloorSec = () => setting('channels.agentRefreshFloorSec');
  const agentBudgetSharePct = () => setting('channels.agentBudgetSharePct');
  const walkBudgetSharePct = () => setting('channels.walkBudgetSharePct');   // B-5ab4 step 3A: the earlier-messages walk's share
  // B-5ab4 unit 1 (r6592 A6): THE PERSON's STORAGE LIMIT — none by default (0 / unset): nothing is ever removed; a number removes the
  // least recently opened beyond it (the old cache's ledger and the kept files alike)
  const attachmentBudgetBytes = () => { const mb = Number(setting('channels.attachmentBudgetMB')); return mb > 0 ? Math.round(mb * 1024 * 1024) : Infinity; };
  const keptOpenedAt = new Map();   // a kept file → when this process last served it (the limit's «least recently opened»; never written)
  const noteOpened = (file) => { keptOpenedAt.delete(file); keptOpenedAt.set(file, now()); if (keptOpenedAt.size > 20000) keptOpenedAt.delete(keptOpenedAt.keys().next().value); };

  // ── THE VENDOR BUDGET: per account, per minute, in the vendor's unit ────
  /** The adapter's DECLARATION (`caps.budget`), its limit read through the
   *  setting it names. */
  function budgetDecl(rec) {
    const b = (registry.capsOf(rec.kind).budget) || {};
    const dflt = Number(b.default) > 0 ? Number(b.default) : DEFAULT_BUDGET_PER_MIN;
    const cap = b.settingKey ? setting(b.settingKey, dflt) : dflt;
    // lane gmail-quota-share: the minute's limit is the LEARNED ceiling (src/channel-budget.js), the setting its CAP
    const learned = learnedOf(rec, cap);
    return { unit: b.unit === 'quota-unit' ? 'quota-unit' : 'request', limit: learned.ceiling, setting: cap, learned, metered: b.metered === true, settingKey: b.settingKey || null };
  }
  /** The facts the learned budget is stepped over: the live setting, one read's price, the clock. */
  function budgetFacts(rec, cap) {
    const p = registry.capsOf(rec.kind).pace;
    const fetchCost = p && p.cost && Number(p.cost.fetch) > 0 ? Number(p.cost.fetch) : 1;
    return { setting: cap, minUnit: fetchCost, now: now() };
  }
  /** The account's learned budget as of now (the persisted state on the record, restored by the 'boot' row). */
  function learnedOf(rec, cap) { return Budget.budgetStep(rec.budgetLearned || null, 'boot', budgetFacts(rec, cap)).state; }
  /** ONE STEP of the learned budget (the engine only drives the table): persisted beside the account when it moved. */
  function stepBudget(rec, event, extra = {}) {
    const b = registry.capsOf(rec.kind).budget || {};
    const dflt = Number(b.default) > 0 ? Number(b.default) : DEFAULT_BUDGET_PER_MIN;
    const cap = b.settingKey ? setting(b.settingKey, dflt) : dflt;
    return Budget.budgetStep(rec.budgetLearned || null, event, { ...budgetFacts(rec, cap), ...extra });
  }
  /** THE PER-SECOND PACE (lane R5, drain rule 18): the adapter DECLARES it in
   *  `caps.pace` = `{unitsPerSec, settingKey, cost: {fetch, discover,
   *  scanHost}}` (Gmail 40 quota units/s — one thread read a second; Lark 5
   *  requests/s) and the setting it names is read LIVE. The bucket it drives
   *  is COUPLED to the minute's budget: `unitsPerSec` = min(the setting,
   *  budget/60) and `burst` = min(the setting, budget/2) — so the pace never
   *  spends the minute faster than the minute allows, and any 60 s holds at
   *  most the budget plus one burst (rule 9's cut stays the outer cap). `null`
   *  = the adapter declares no pace (the built-in Agents row, the fakes). */
  function paceDecl(rec) {
    const p = registry.capsOf(rec.kind).pace;
    if (!p || typeof p !== 'object') return null;
    const dflt = Number(p.unitsPerSec) > 0 ? Number(p.unitsPerSec) : 1;
    const bd = budgetDecl(rec);
    const perSec = (p.settingKey ? setting(p.settingKey, dflt) : dflt) * Budget.ratioOf(bd.learned);   // lane gmail-quota-share: in proportion to the learned ceiling
    const limit = bd.limit;
    const cost = p.cost && typeof p.cost === 'object' ? p.cost : {};
    const c = (k) => (Number(cost[k]) >= 0 ? Number(cost[k]) : 1);
    return { perSec, unitsPerSec: Math.min(perSec, limit / 60), burst: Math.min(perSec, limit / 2), settingKey: p.settingKey || null, cost: { fetch: c('fetch'), discover: c('discover'), scanHost: c('scanHost'), feed: c('feed') } };
  }
  /** The account's bucket on the PACE clock (`paceTok` = {tokens, at}; unused = full) — the RAW level, what the meters charged. */
  function bucketOf(d, e) {
    const tok = e.paceTok || { tokens: d.burst, at: paceClock() };
    return Drain.paceFresh(d.unitsPerSec, d.burst, tok.at, tok.tokens);
  }
  /** The bucket as a JUDGEMENT reads it: the raw level minus the units already
   *  let through and not yet metered (`paceInflight`) — so two callers judged
   *  in one instant never both see the same tokens (lane R5 verify r2). */
  function bucketSeen(d, e) {
    // verify r3: the raw level is CAPPED at burst first, the reservation comes off after — subtracting before the cap
    // projected an idle bucket as over-full (tokens + dt·rate − reserved, capped at burst) and let every reservation
    // read as spent-and-refilled; the pinned behaviour held only because a caller's charge lands (a microtask) before
    // the next queued judgement runs
    const t = paceClock();
    return Drain.paceFresh(d.unitsPerSec, d.burst, t, Drain.paceLevel(bucketOf(d, e), t) - (Number(e.paceInflight) || 0));
  }
  /** ONE judgement at a time per account, in arrival order (a FIFO of promises keyed by the account id, outliving a rebuilt entry). */
  const paceQueues = new Map();
  /** The bucket as the DRAIN reads it (`null` = no pace): its level evaluated
   *  NOW on the pace clock and handed over as of the logical `now()` — the
   *  model's arithmetic then starts from this instant, whatever clock drove it. */
  function paceOf(rec, e) {
    const d = paceDecl(rec);
    if (!d) return null;
    return { unitsPerSec: d.unitsPerSec, burst: d.burst, tokens: Drain.paceLevel(bucketSeen(d, e), paceClock()), lastRefillAt: now(), cost: d.cost };
  }
  /** Charge the bucket what a call SENT (refilled first; the level may go negative — a debt). */
  function paceCharge(e, n) {
    const rec = e.record;
    const d = rec ? paceDecl(rec) : null;
    if (!d) return;
    const t = paceClock();
    const next = Drain.paceCharge(bucketOf(d, e), t, n);
    e.paceTok = { tokens: next.tokens, at: t };
    e.paceInflight = Math.max(0, (Number(e.paceInflight) || 0) - (Math.max(0, Number(n)) || 0));   // the reservation `paceWait` took for this call is now charged
    e.paceRecent.push({ at: t, n });
    while (e.paceRecent.length && (t - e.paceRecent[0].at > 1000 || e.paceRecent.length > 500)) e.paceRecent.shift();
  }
  /** Sleep `ms` on the account's behalf — WOKEN at once by a stop or a drop
   *  (`wakeSleepers`), so neither waits for a pace. The timer is referenced
   *  (like the drain's): a process whose only work is an awaited refresh does
   *  not exit mid-wait. */
  function sleepFor(e, ms) {
    if (sleepImpl) return Promise.resolve(sleepImpl(Math.max(1, Number(ms) || 1)));   // an injected clock (a suite) — the caller re-checks stop / drop after it
    return new Promise((resolve) => {
      const s = { timer: null, wake: null };
      s.wake = () => { if (s.timer) { clearTimeout(s.timer); s.timer = null; } e.sleepers.delete(s); resolve(); };
      s.timer = setTimeout(s.wake, Math.max(1, Number(ms) || 1));
      e.sleepers.add(s);
    });
  }
  function wakeSleepers(e) { for (const s of [...e.sleepers]) s.wake(); }
  /** THE ADAPTER'S PACE (`deps.pace(units)`): wait until the bucket holds
   *  what this request needs (drain rule 18's arithmetic), then return — the
   *  adapter meters it right after, with no await in between. A stop or a
   *  drop while it waits THROWS a typed abort the pass does not count as a
   *  failure. */
  async function paceWait(adapterId, units, rec = null) {
    unwantedOrThrow();   // r7267's readers (the entry): a walk's request the walk no longer wants is never sent, paced or not
    const r0 = rec || (live.get(adapterId) || {}).record || null;
    if (!r0 || !paceDecl(r0)) return;   // no pace declared: never waits, never throws
    // verify r3: a PACED adapter with no live entry — or one whose entry is replaced while it queues — is an account that
    // was removed / rebuilt under the call (`dropLive`): the call is ABORTED, typed, never let through. Returning here
    // let every caller queued behind a removed account leave in one instant, unpaced (17 × 20 units in 1 ms after a
    // remove()), each a vendor call the account's owner had just ended.
    const gone = () => new ChannelError('transport', 'the account changed (removed or rebuilt) while a request waited for its pace — the request was not sent', { retryable: true, detail: { paceAborted: true, accountChanged: true } });
    const e0 = live.get(adapterId);
    if (!e0) throw gone();
    // ONE JUDGEMENT AT A TIME, IN ARRIVAL ORDER, WITH AN ATOMIC RESERVATION (lane R5
    // verify r2): N callers outside the pass — a window's N attachment thumbnails,
    // a page-back beside the pass's fetch — each read the bucket before any of them
    // had metered (the meter runs a microtask after this returns), so 20 fetches
    // of 20 units left in ONE instant: 400 units in a second, the burst the vendor
    // refuses, and a page-back starved behind the pass for the whole ingest. Now a
    // caller waits for the callers before it (FIFO), judges, and the units it is
    // let through with are RESERVED (`paceInflight`, released by its meter) so the
    // next judgement sees them spent. A stop / a drop still wakes every sleeper.
    const need = Math.max(0, Number(units) || 0);
    const prev = paceQueues.get(adapterId) || Promise.resolve();
    let release = null;
    const mine = new Promise((r) => { release = r; });
    paceQueues.set(adapterId, prev.then(() => mine, () => mine));
    await prev;
    try {
      unwantedOrThrow();   // r7267's readers: a stop that landed while it queued
      for (;;) {
        const e = live.get(adapterId);
        if (e !== e0) throw gone();   // THE ENTRY THIS CALL QUEUED AGAINST IS GONE OR REPLACED
        const d = e.record ? paceDecl(e.record) : null;
        if (!d) return;
        if (stopped) throw new ChannelError('transport', 'the channels engine stopped while a request waited for its pace', { retryable: true, detail: { paceAborted: true } });
        const t = paceClock();
        const ms = Drain.paceWaitMs(bucketSeen(d, e), t, need);
        if (!(ms > 0)) unwantedOrThrow();   // r7267's readers: a stop while it queued — read in the same synchronous step as the judgement, before the reservation
        if (!(ms > 0)) { e.paceInflight = (Number(e.paceInflight) || 0) + need; e.paceInflightAt = t; return; }   // THE RESERVATION — the same synchronous step as the judgement
        // a reservation lives between this return and the caller's meter — the same macrotask; one older than the
        // longest legal wait was never metered (an adapter that paced a call it did not meter): a phantom that would
        // hold the account's bucket down for good — dropped, said by name (once a minute per account)
        if ((Number(e.paceInflight) || 0) > 0 && t - (Number(e.paceInflightAt) || 0) > PACE_RESERVE_TTL_MS) {
          if (t - (Number(e.paceLeakWarnAt) || 0) > 60e3) { e.paceLeakWarnAt = t; log.warn(`[channels] ${adapterId}: ${Math.round(e.paceInflight)} paced units were never metered (pace() without meter() — an adapter contract violation); the phantom reservation is dropped`); }
          e.paceInflight = 0;
          continue;
        }
        await sleepFor(e, ms);
        if (stopped || live.get(adapterId) !== e) throw new ChannelError('transport', 'the channels engine stopped (or the account changed) while a request waited for its pace', { retryable: true, detail: { paceAborted: true } });
      }
    } finally { release(); }
  }
  /** r7267's readers: THE WALK's «STILL WANTED» at every pace wait of its step's requests (the page, and the name lookups after it) —
   *  past a stop, a narrowing, a setting that bounds history, a disabled account or a paused store, the request is not sent. */
  function unwantedOrThrow() {
    const sp = spender.getStore();
    if (sp && typeof sp.wanted === 'function' && !sp.wanted()) throw new ChannelError('transport', 'the earlier-messages walk was stopped (or held) while its request waited — the request was not sent', { retryable: true, detail: { paceAborted: true, walkUnwanted: true } });
  }
  /** The pace as the account card reads it. */
  function paceView(rec, e) {
    const d = paceDecl(rec);
    if (!d) return null;
    const pt = paceClock();
    const recent = e ? e.paceRecent.filter((x) => pt - x.at <= 1000) : [];
    return { unitsPerSec: Math.round(d.unitsPerSec * 100) / 100, perSec: d.perSec, burst: Math.round(d.burst * 100) / 100, unit: budgetDecl(rec).unit, settingKey: d.settingKey, spentLastSec: Math.round(recent.reduce((a, x) => a + x.n, 0)), fetchUnits: d.cost.fetch };
  }
  /** The current minute window (reset once 60 s have passed). */
  function win(e) { const t = now(); if (!e.win || t - e.win.at >= 60e3) e.win = { at: t, spent: 0, by: { timer: 0, agent: 0, owner: 0, walk: 0 } }; return e.win; }   // B-5ab4 step 3A: + the background walk's class
  /** Charge the minute, attributed to WHO is spending it (2026-09-26, lane
   *  R2 verify): the pass in flight names its spender (`e.chargeBy` — a
   *  timer / kick / push pass is the timer's, an agent's refresh the agent's,
   *  a window's open or the owner's Refresh the owner's); a call outside a
   *  pass (a scroll-up page, an attachment) is the owner's. */
  function charge(e, n) {
    const w = win(e);
    const x = Math.max(0, Number(n) || 0);
    w.spent += x;
    const sp = spender.getStore();   // verify r1 (channel-attach-read): a call that names its spender wins over the pass's
    const by = (sp && sp.by) || e.chargeBy || 'owner';
    w.by[by] = (w.by[by] || 0) + x;
    paceCharge(e, x);   // lane R5: the same units drain the per-second bucket (rule 18)
  }
  /** AN AGENT'S SHARE OF THE MINUTE (2026-09-26, lane R2 verify): the
   *  refresh floor is per conversation, so a loop over cold rows could spend
   *  the account's whole per-minute budget and halve the owner's own polling.
   *  Agent refreshes together may spend at most `channels.agentBudgetSharePct`
   *  of it (100 = no separate limit); past it the refusal names the share and
   *  the wait. `null` = within the share. */
  /** verify r1 (lane channel-attach-read): THE SPENDER OF ONE CALL OUTSIDE A PASS (an agent's attachment fetch) rides
   *  the call's own async context — `e.chargeBy` is the account's, so across the fetch's awaits a pass (Lark meters
   *  after `await pace()`) or the owner's window wrote over it: the agent's units landed on the timer / the owner and the
   *  owner's on the agents' share. `spendAs(null, fn)` = fn as it was. */
  const spender = new AsyncLocalStorage();
  const spendAs = (by, fn, wanted = null) => (by ? spender.run({ by, wanted }, fn) : fn());   // r7267's readers: + the walk's «still wanted», read at every pace wait
  function agentShareRefusal(rec, e) {
    const pct = agentBudgetSharePct();
    if (pct >= 100) return null;
    const b = budgetDecl(rec);
    const w = win(e);
    const share = Math.max(1, Math.floor((b.limit * pct) / 100));
    const spent = Number(w.by && w.by.agent) || 0;
    if (spent < share) return null;
    const s = Math.max(1, Math.ceil((w.at + 60e3 - now()) / 1000));
    const unit = b.unit === 'quota-unit' ? 'quota units' : 'requests';
    return { ok: false, code: 'vendor-budget', error: `agents' refreshes and fetches may use at most ${pct} % of this account's vendor budget per minute (${share} of ${b.limit} ${unit}) and have used it — read what is there now, or try again in ${s} s`, retryAfterSec: s, share: { pct, limit: share, spent: Math.round(spent), of: b.limit, unit: b.unit } };
  }
  /** May the pass send one more request? `false` stamps the exhaustion the
   *  account card says out loud. */
  function affordable(rec, e) {
    const w = win(e);
    if (w.spent < budgetDecl(rec).limit) return true;
    e.exhaustedAt = now();
    return false;
  }
  /** Run ONE adapter call: a METERED adapter charged what it sent; any other
   *  one is charged a single unit for the call. */
  async function vendor(rec, e, fn) {
    const b = budgetDecl(rec);
    const before = win(e).spent;
    const r = await fn();
    if (!b.metered && win(e).spent === before) charge(e, 1);
    return r;
  }
  /** The budget as the account card reads it (§6.2's sentence is composed by
   *  the client from this structure). */
  function budgetView(rec, e, t = now()) {
    const b = budgetDecl(rec);
    const w = e && e.win && t - e.win.at < 60e3 ? e.win : { at: t, spent: 0 };
    const exhausted = !!(e && e.exhaustedAt && t - e.exhaustedAt < 70e3 && w.spent >= b.limit);
    const by = w.by || {};
    const pd = paceDecl(rec);   // lane R5: the per-second figure the budget sentence names beside the minute's
    // verify r3 (T2 ②): the minute's meter is a FIXED window; the per-second bucket (`burst` at once, then `perSec`) is what
    // bounds a SLIDING minute — at most limit + burst (the day walk measured 64 under 60 + 5): the card names the burst
    return { unit: b.unit, limit: b.limit, spent: Math.round(w.spent), spentBy: { timer: Math.round(by.timer || 0), agent: Math.round(by.agent || 0), owner: Math.round(by.owner || 0), walk: Math.round(by.walk || 0) }, exhausted, waiting: exhausted ? (e.waiting || 0) : 0, resetInSeconds: exhausted ? Math.max(0, Math.ceil((w.at + 60e3 - t) / 1000)) : 0, setting: b.setting, learned: learnedView(rec, b, t), settingKey: b.settingKey, perSec: pd ? Math.round(pd.unitsPerSec * 100) / 100 : null, burst: pd ? Math.round(pd.burst * 100) / 100 : null };
  }
  /** lane gmail-quota-share: the learned ceiling as the card words it (null = polling at the setting). */
  function learnedView(rec, b, t = now()) {
    const l = b.learned;
    if (!l || !(l.ceiling < b.setting)) return null;
    return { ceiling: l.ceiling, setting: b.setting, refusedAt: l.refusedAt || null, fullAt: Budget.fullAtOf(l, { ...budgetFacts(rec, b.setting), now: t }), halvesToday: l.halvesToday || 0 };
  }

  // ── WHICH CONVERSATIONS ARE OPEN IN A WINDOW RIGHT NOW (hot, §6.2) ───────
  const watching = new Map();   // key -> expiry epoch ms (the window's heartbeat)
  const isWatched = (key, t = now()) => (watching.get(key) || 0) > t;

  // ── the lane, asked never assumed ───────────────────────────────────────
  function laneFor(rec, entry) { return caps.laneState(registry.capsOf(rec.kind), rec, entry, now(), { feed: feedOpts() }); }
  /** THE POLL STAMPS' ONE READ (design 011 lane 2): a row's lane with lastPollAt / lastScanAt / walkStartedAt from the
   *  store's side file over it — the row no longer carries them (a quiet poll writes nothing). Every reader here asks
   *  this; every writer goes through `store.stamps.set`; channel-caps is handed this view. */
  const laneOf = (en) => store.stamps.lane(en);
  function scanFor(rec) { return caps.scanState(registry.capsOf(rec.kind), rec, rec.scan && rec.scan.hostFacts, now()); }

  /** The resolved lane for a row: `laneState` answers for EVERY adapter and
   *  says `via:'scan'` on a scan one, at which point `scanState` — the ONE
   *  scan-source resolver — is the answer. NOTHING here reads `caps.receive`
   *  (r3: this function and the ingest's lane label both did, which is how a
   *  lane the resolver had declared unavailable was labelled and used). */
  function laneOrScan(rec, entry) {
    const l = laneFor(rec, entry);
    return l.via === 'scan' ? scanFor(rec) : l;
  }

  /** The empty `scan` half of an adapter row, for a record seeded before it
   *  existed. Never written for a non-scan adapter (the caller asked the
   *  resolver first). */
  const EMPTY_SCAN = () => ({ hostId: null, chosenSource: null, grantAskedAt: null, hostFacts: null });

  // ── WHAT IS DUE (2026-09-26: a due time PER CONVERSATION, §6.2) ─────────
  /** The resolved cadence of ONE entry — the scheduler's due time and the
   *  freshness chip read this same answer. */
  function cadenceOf(rec, en, t = now(), T = tiers()) {
    return caps.cadenceFor(registry.capsOf(rec.kind), laneOrScan(rec, {}), en, t, { tiers: T, watched: isWatched(en.key, t) });
  }
  /** Every DUE conversation of one account, most-overdue first. `all` makes
   *  every listed one due (a forced pass); `dueNow` holds the ones a kick, a
   *  hint or a refresh named. A PAUSED override is never due by the timer; a
   *  conversation the vendor no longer lists (`unlistedAt`) is not polled.
   *  lane channel-feed-authority: read from THE DUE INDEX (below) — the named rows, the owed-mark rows and the index's
   *  head ≤ t, each judged by `dueRow` (the one rule); only the forced pass (`all`) walks every row. */
  function dueList(rec, e, t = now(), { all = false, sync = false, turnMax = Infinity } = {}) {
    const T = tiers();
    const out = [];
    if (all) {
      const live = store.index.live();   // B-dfa4 U2: this account's rows only (the store keeps each account's keys)
      for (const k of store.index.keysOf(rec.id)) { const en = live[k]; if (en && en.adapterId === rec.id) dueRow(rec, e, en, t, T, out, true); }
    } else {
      const ix = dueIndex(rec, t, T, { sync });
      if (!ix) return dueNotReady();   // B-dfa4 cut 3: its due index is being built in slices — said, never «nothing due»
      const cand = new Set(e.dueNow);
      for (const k of ix.marks) cand.add(k);
      const late = [];
      let more = false;
      for (let i = 0; i < ix.keys.length && ix.keys[i].at <= t; i++) { if (late.length >= turnMax) { more = true; break; } cand.add(ix.keys[i].key); late.push(ix.keys[i].key); }
      if (more) { out.more = true; out.lateTotal = dueSeek(ix.keys, t, '\uffff'); out.beyond = Math.max(0, out.lateTotal - late.length); }   // B-dfa4 cut 3: the overdue count from the sorted index; `beyond` (r764): the due rows this turn did not take
      // B-dfa4 cut 3c: while a merge brings the touched rows' keys up to date they are POSSIBLY DUE — judged here by dueRow
      // (the one rule): nothing polled that is not due; the rows touched SINCE the merge began first (a birth, a watch start, an
      // owed mark), then the pending rows — by their fresh key once the merge keyed them (only those due by it), before that
      // a cursor that moves each turn; at most turnMax a turn, `more` past it
      const job = ix.merging ? dueMerging.get(rec.id) : null;
      let pendingDue = 0, pendingWaiting = 0;   // the pending rows due by their fresh keys (whose list key is not overdue): all / not taken
      if (job && job.ix === ix) {
        // cut 3d (round wu3c992y5): the rows touched SINCE the merge began and the PENDING rows each have their OWN turnMax —
        // a pass's stamps (thousands of just-polled rows in `dirty`) never starve a pending row whose instant moved earlier
        const budget = () => { let left = turnMax; return (k) => { if (cand.has(k)) return true; if (left <= 0) { out.more = true; return false; } cand.add(k); left--; return true; }; };
        const takeDirty = budget(), takePending = budget();
        // the rows touched since the merge began from a cursor that moves each turn (r764): a pass's 2000 stamps ahead of a row
        // touched later never hold it to the landing; `dirty` only grows during a merge (its order is the touches' order). ITS
        // BOUND (r829): a row appended while the set grows may wait up to one full cycle of the set (its size / turnMax turns) —
        // never past the merge's landing (the landing hands every touched row to the next read's re-key)
        { const dn = ix.dirty.size, d0 = dn && Number.isFinite(turnMax) ? (job.dirtyCursor || 0) % dn : 0; let pos = 0, full = false;
          for (const k of ix.dirty) { if (pos++ < d0) continue; if (!takeDirty(k)) { full = true; break; } }
          if (!full && d0) { pos = 0; for (const k of ix.dirty) { if (pos++ >= d0) break; if (!takeDirty(k)) break; } }
          job.dirtyCursor = Number.isFinite(turnMax) ? d0 + turnMax : 0; }
        // the pending rows by their FRESH keys once known: the most overdue first (job.sorted), a row touched since the merge
        // began left to the touched-since budget (a polled row's stamp moved it: never the same polled rows each turn)
        if (job.sorted) {
          let i = 0;
          for (; i < job.sorted.length && job.sorted[i].at <= t; i++) { const k = job.sorted[i].key; if (ix.dirty.has(k)) continue; const counted = !(ix.at.get(k) <= t); if (!takePending(k)) break; if (counted) pendingDue++; }
          for (; i < job.sorted.length && job.sorted[i].at <= t; i++) { const k = job.sorted[i].key; if (!ix.dirty.has(k) && !(ix.at.get(k) <= t)) { pendingDue++; if (!cand.has(k)) pendingWaiting++; } }   // due, not taken (the list's overdue keys are counted apart)
          for (const k of job.owed) if (!takePending(k)) break;
        }
        else {
          const pend = job.keys, n0 = pend.length, n = Math.min(n0, turnMax);
          for (let c = 0; c < n; c++) takePending(pend[(job.cursor + c) % n0]);
          job.cursor = (job.cursor + n) % Math.max(1, n0);
          if (n0 > turnMax) out.more = true;
        }
      }
      const rows0 = store.index.rows();   // B-dfa4 cut 3c: read-only, no copy (dueRow reads only) — a copy a candidate was the release's 0.8 s
      for (const k of cand) { const en = rows0[k]; if (en && en.adapterId === rec.id) dueRow(rec, e, en, t, T, out, false); }
      // cut 3d (round wu3c992y5) + r764: during a merge `lateTotal` is every row due as the index knows it — the list's overdue
      // keys plus the pending rows due by their fresh keys (each once: one whose list key is overdue is in the first) — and
      // `beyond` the due rows this turn did NOT take (the overdue keys past its heads, the due pending rows past its budget); set
      // whenever the turn says `more`. A row touched since the merge began and not yet judged is in neither (its instant unknown)
      if (job && job.ix === ix && out.more) { const ov = dueSeek(ix.keys, t, '\uffff'); out.lateTotal = ov + pendingDue; out.beyond = Math.max(0, ov - late.length) + pendingWaiting; }
      // a head the clock did not make due after all (its tier relaxed since it was keyed — the key is a LOWER bound) moves
      // to its true instant: each row is re-keyed once per tier step, never re-judged every pass
      const due = new Set(out.map((d) => d.key));
      dueRekeyMany(rec, ix, late.filter((k) => !due.has(k)), t, T);   // B-dfa4 cut 3d: up to the turn's 2000 heads — one merge of the list
    }
    out.sort((x, y) => x.dueAt - y.dueAt || (x.key < y.key ? -1 : 1));
    return out;
  }
  /** THE ONE DUE RULE for one row (the scan's and the index's): pushes its due rows (owed thread marks, then the row). */
  function dueRow(rec, e, en, t, T, out, all) {
    const named = e.dueNow.has(en.key);
    if (en.unlistedAt && !named) return;
    // lane lark-search-poll: THE FEED'S OWED MARKS — durable, named rows at the owed instant (a restart, a cut or a
    // refused fetch never loses one); never for a PAUSED row (the owner's pause wins over the timer — the mark waits)
    const cad = cadenceOf(rec, en, t, T);
    const owedAt = Number(en.feedOwedAt) || 0;
    if (!cad.paused && en.threadOwed && typeof en.threadOwed === 'object') for (const [tk, at] of Object.entries(en.threadOwed)) out.push({ key: Feed.threadDueKey(en.key, tk), id: en.id, dueAt: Number(at) || 0 });
    if (all || named) { out.push({ key: en.key, id: en.id, dueAt: named ? -1 : 0 }); return; }
    if (owedAt && !cad.paused) { out.push({ key: en.key, id: en.id, dueAt: owedAt }); return; }
    if (cad.paused || !cad.seconds) return;
    const last = Number(laneOf(en).lastPollAt) || 0;
    const dueAt = last + cad.seconds * 1000;
    if (dueAt <= t) out.push({ key: en.key, id: en.id, dueAt });
  }

  // ── THE DUE INDEX (lane channel-feed-authority, 2026-10-06: `dueList` walked all 88 915 rows of a mailbox every pass) ──
  // Per account: `keys` sorted by (at, key) — each row's TIMER due instant under the cadence it had when keyed, a LOWER
  // bound (a tier only relaxes as time passes; a watch start re-keys) — and `marks` = the rows holding owed marks. A row
  // is re-keyed at the writes that move it: every index write (`store.index.onTouch`: a message's lastAt, an override, a
  // pause, an owed mark, unlisted), its poll stamp (`store.stamps.set`), a watch start. Built in ONE O(rows) pass at
  // boot and whenever the account's shared inputs change (the tier settings; the lane: push, the feed carrying or not).
  const dueIx = new Map();   // adapterId -> { sig, keys: [{key, at}], at: Map<key, at>, marks: Set<key>, dirty: Set<key>, stale }
  // B-dfa4 cut 3: A BIG ACCOUNT'S DUE INDEX IS BUILT IN SLICES — one O(rows) build of an 89 000-row mailbox held the loop
  // 1.2 s at the boot's first tick (measured, the tree's loop-hold reader). An account of at most DUE_SYNC_ROWS rows still
  // builds in its one turn, as before; a bigger one in slices (walkSliced, WALK.sliceMs, a macrotask between): a touch
  // during the build lands in ITS dirty set (markDue: re-keyed at the first read after it lands), a whole touch makes it
  // stale and it starts again — what lands equals a whole build at the instant it is read; until it lands the due list says
  // NOT READY (the tick skips the account by that name unless something else is due; the pass awaits the build before its
  // due turn). A forced pass (`all`) reads no index.
  const WALK = { syncRows: (walk && Number.isFinite(walk.syncRows)) ? walk.syncRows : WALK_SYNC_ROWS, sliceMs: (walk && Number.isFinite(walk.sliceMs)) ? walk.sliceMs : WALK_SLICE_MS, onSlice: (walk && typeof walk.onSlice === 'function') ? walk.onSlice : null };
  const DUE_SYNC_ROWS = WALK.syncRows;
  // the due TURN (the tick's look, the pass's turn) takes the most overdue rows only (each re-judged by dueRow, ~10 µs):
  // after a long stop EVERY row of a big account is overdue, and re-judging all 89 000 in one turn held the loop 0.8 s; the
  // rest wait for the next turn (counted: `lateTotal`, the card's waiting). A census (dueListOf) reads every due row. During a
  // MERGE (cut 3c/3d) a turn has three budgets of DUE_TURN_MAX — the heads, the rows touched since it began, the pending rows.
  const DUE_TURN_MAX = 2000;
  const dueBuilding = new Map();   // adapterId -> { ix, promise }
  const dueFailed = new Set();     // accounts whose sliced build threw: built in one turn next (a throw there fails the pass, as before — never a loop of builds)
  // B-dfa4 cut 3b: THE DUE BUILD'S RESTART BOUND, as the layout's and the sweep's: an account whose sliced build was made stale
  // (a whole-map write) or landed with more rows touched meanwhile than the rebuild line, DUE_RESTARTS times in a row, is
  // built in one turn next, said once in the journal
  const DUE_RESTARTS = 3;
  const dueRestarts = new Map();   // adapterId -> sliced builds made stale (by whole-map writes) in a row
  const dueOverLine = (ix) => ix.dirty.size > (ix.at.size >> 3) + 256;   // a mass of touched rows (the rebuild line)
  // B-dfa4 cut 3d: UNDER that line a big account's touched rows were re-keyed one by one in the read's turn, two splices of
  // its sorted list each (11 000 rows under an 89 000-row mailbox's line: 22 000 moves of the whole list in one turn). Past
  // DUE_REKEY_MAX touched rows a BIG account merges them in slices (cut 3c's road, served meanwhile); fewer, and the turn's
  // heads the clock did not make due, are re-keyed at once by ONE filter and ONE merge of the list (dueRekeyMany)
  const DUE_REKEY_MAX = (walk && Number.isFinite(walk.rekeyMax)) ? walk.rekeyMax : 512;   // a suite's seam (walk.rekeyMax)
  const dueOverMerge = (ix) => ix.dirty.size > Math.min((ix.at.size >> 3) + 256, DUE_REKEY_MAX);
  // B-dfa4 cut 3c (主开发's law: under ORDINARY row touches a big account's due index never falls back to a whole build in one
  // turn): THE MERGE — the touched rows (a stated snapshot: `pending`) keyed again in slices, then the sorted list without
  // them merged with their fresh keys in slices over a COPY of the old list (O(rows) cheap steps, never O(rows) re-keys); the
  // index is SERVED meanwhile, its pending and dirty rows judged as possibly due by dueList. A row touched meanwhile waits in
  // `dirty`; the due turn's heads the clock did not make due are still re-keyed on the LIVE list (dueRekeyMany: one merge of
  // it) and noted in `moved` — the landing re-places each by that live key (cut 3d: never back to `dirty`, never a second
  // merge for rows already keyed). A whole touch or a replaced index ends it (the touched rows go back to `dirty`).
  const dueMerging = new Map();   // adapterId -> { ix }
  function dueMerge(rec, ix, lane, T) {
    const cur = dueMerging.get(rec.id);
    if ((cur && cur.ix === ix) || stopped || dueFailed.has(rec.id)) return;   // one merge an index; a job of a replaced index is superseded
    const pending = ix.dirty; ix.dirty = new Set(); ix.pending = pending; ix.merging = true;
    const job = { ix, keys: [...pending], cursor: 0, dirtyCursor: 0, fresh: null, sorted: null, owed: new Set(), moved: new Set(), promise: null };
    dueMerging.set(rec.id, job);
    const alive = () => !stopped && !ix.stale && dueIx.get(rec.id) === ix && dueMerging.get(rec.id) === job;
    job.promise = (async () => {
      const t0 = Date.now(), t = now(), rows = store.index.rows();
      const fresh = new Map();
      let r = await walkSliced(job.keys, (k) => {
        const en = rows[k];
        if (!en || en.adapterId !== rec.id) return;
        const d = dueKeyOf(rec, lane, en, t, T);
        if (d.owed) job.owed.add(k);
        if (d.at !== Infinity) fresh.set(k, d.at);
      }, { what: 'due-merge-keys', sliceMs: WALK.sliceMs, stats: dueStats, onSlice: WALK.onSlice, alive });
      if (!r.done) return;
      job.fresh = fresh;   // the pending rows' instants known: the due list judges only those due by them
      const s1 = Date.now();
      const sorted = [...fresh].map(([key, at]) => ({ key, at })).sort((x, y) => dueCmp(x, y.at, y.key));
      job.sorted = sorted;   // cut 3d: the turn takes the pending rows by these, the most overdue first
      { const ms = Date.now() - s1; if (ms > dueStats.maxSortMs) dueStats.maxSortMs = ms; }
      const old = ix.keys.slice(), merged = [];   // a COPY: the live list keeps its re-keys meanwhile (noted in `moved`)
      let j = 0;
      r = await walkSliced(old, (en) => {
        if (pending.has(en.key)) return;
        while (j < sorted.length && dueCmp(sorted[j], en.at, en.key) < 0) merged.push(sorted[j++]);
        merged.push(en);
      }, { what: 'due-merge-list', sliceMs: WALK.sliceMs, stats: dueStats, onSlice: WALK.onSlice, alive });
      if (!r.done) return;
      while (j < sorted.length) merged.push(sorted[j++]);
      // THE LANDING, one turn: the pending rows' keys, instants and marks; a row re-keyed on the live list meanwhile leaves
      // the merged list (its instant moved since the copy) and is re-placed by its LIVE key, the newer one (cut 3d: one merge
      // of the list — never back to `dirty`; a row touched after its live re-key is in `dirty` already)
      const moved = job.moved;
      const back = [], backMarks = [];
      for (const k of moved) { const at = ix.at.get(k); if (at !== undefined) back.push({ key: k, at }); if (ix.marks.has(k)) backMarks.push(k); }
      for (const k of job.keys) { ix.at.delete(k); ix.marks.delete(k); }
      for (const [k, at] of fresh) ix.at.set(k, at);
      for (const k of job.owed) ix.marks.add(k);
      for (const k of moved) { ix.at.delete(k); ix.marks.delete(k); }
      for (const b of back) ix.at.set(b.key, b.at);
      for (const k of backMarks) ix.marks.add(k);
      ix.keys = moved.size ? dueListMerge(merged, back.sort((x, y) => dueCmp(x, y.at, y.key)), moved) : merged;
      ix.pending = null; ix.merging = false;
      if (dueMerging.get(rec.id) === job) dueMerging.delete(rec.id);   // landed: a read from here on sees no merge in flight
      dueStats.merged++; dueStats.lastMergeMs = Date.now() - t0;
    })().catch((err) => { dueFailed.add(rec.id); log.warn(`[channels] ${rec.id}: the due index merge failed: ${(err && err.message) || err} — the next build is made in one turn (its error reaches the pass)`); })
      .finally(() => {
        if (dueMerging.get(rec.id) === job) dueMerging.delete(rec.id);
        if (ix.merging && dueIx.get(rec.id) === ix) { ix.merging = false; for (const k of job.keys) ix.dirty.add(k); for (const k of job.moved) ix.dirty.add(k); ix.pending = null; }   // ended early: its rows back
        else if (ix.merging) ix.merging = false;
      });
  }
  function dueWarm(rec, sig, lane, T, keys) {
    if (stopped) return null;   // a stopped engine builds nothing (its readers are ending)
    const cur = dueBuilding.get(rec.id);
    if (cur && cur.ix.sig === sig && !cur.ix.stale) return cur.promise;
    const ix = { sig, lane, keys: [], at: new Map(), marks: new Set(), dirty: new Set(), stale: false };
    const job = { ix, promise: null };
    dueBuilding.set(rec.id, job);
    job.promise = (async () => {
      const t0 = Date.now(), t = now();
      // the keys are the account's at the build's START (a stated snapshot); a row born or touched since is in `dirty`
      const rows = store.index.rows();   // read-only (live() inside an async update in flight would be a whole touch)
      const r = await walkSliced(keys, (k) => {
        const en = rows[k];
        if (!en || en.adapterId !== rec.id) return;
        const d = dueKeyOf(rec, lane, en, t, T);
        if (d.owed) ix.marks.add(en.key);
        if (d.at !== Infinity) { ix.at.set(en.key, d.at); ix.keys.push({ key: en.key, at: d.at }); }
      }, { what: 'due', sliceMs: WALK.sliceMs, stats: dueStats, onSlice: WALK.onSlice, alive: () => !stopped && !ix.stale && dueBuilding.get(rec.id) === job });
      if (!r.done) { if (!stopped && ix.stale) dueRestarts.set(rec.id, (dueRestarts.get(rec.id) || 0) + 1); return; }
      const s1 = Date.now();
      ix.keys.sort((a, b) => dueCmp(a, b.at, b.key));
      { const sortMs = Date.now() - s1; if (sortMs > dueStats.maxSortMs) dueStats.maxSortMs = sortMs; }
      if (dueBuilding.get(rec.id) !== job || ix.stale) { if (ix.stale) dueRestarts.set(rec.id, (dueRestarts.get(rec.id) || 0) + 1); return; }
      // a landing whose rows touched meanwhile pass the rebuild line is MERGED at its next read (B-dfa4 cut 3c) — only a
      // whole-map write counts toward the one-turn bound
      dueRestarts.delete(rec.id);   // B-dfa4 cut 3c: a clean landing
      dueIx.set(rec.id, ix);
      dueStats.builds++; dueStats.sliced++; dueStats.lastBuildMs = Date.now() - t0;
    })().catch((err) => { dueFailed.add(rec.id); log.warn(`[channels] ${rec.id}: the due index build failed: ${(err && err.message) || err} — the next build is made in one turn (its error reaches the pass)`); })
      .finally(() => { if (dueBuilding.get(rec.id) === job) dueBuilding.delete(rec.id); });
    return job.promise;
  }
  /** A due list that is NOT READY (the account's due index is being built in slices): empty, and marked so — every reader
   *  checks `notReady` (the tick skips the account by name; the pass awaits the build), none takes it for «nothing due». */
  const dueNotReady = () => Object.assign([], { notReady: true });
  /** The due list once its index is ready: awaits every sliced build in flight (a whole touch during one starts another). */
  async function dueListReady(rec, e, opts = {}) {
    let dl = dueList(rec, e, now(), opts);
    while (dl.notReady) { const b = dueBuildOf(rec.id); if (!b || stopped) break; await b; dl = dueList(rec, e, now(), opts); }   // a stop ends the wait (the pass is ending)
    return dl;
  }
  /** The due build in flight for this account (the pass awaits it before its due turn), or null. */
  const dueBuildOf = (adapterId) => { const b = dueBuilding.get(adapterId); return b ? b.promise : null; };
  const dueStats = { builds: 0, rekeys: 0, lastBuildMs: 0, sliced: 0, slices: 0, maxSliceMs: 0, maxSortMs: 0, whole: 0, merged: 0, lastMergeMs: 0, rekeyBatches: 0, listRebuilds: 0, listRebuildRows: 0 };
  // lane scheduler-census-index: the scheduler card's CENSUS INDEX (`clockIndexed`, beside `schedulerScan`) is re-judged
  // at the same writes as the due index
  const censusIx = new Map();   // adapterId -> { sig, t, kept, rows: Map<key, judgement>, order: [judgement], dirty: Set<key>, stale }
  // B-dfa4 cut 4: the first digest's warm-up TAPS every due signal — a quiet poll writes only its stamp (store.stamps.set) and a
  // watch start writes no row; both reach the census through markDue alone, never the index's onTouch
  const markDueTaps = new Set();
  function markDue(key) {
    for (const tap of markDueTaps) tap(key === null || key === undefined ? null : String(key));
    if (key === null || key === undefined) { for (const ix of dueIx.values()) ix.stale = true; for (const b of dueBuilding.values()) b.ix.stale = true; for (const cx of censusIx.values()) cx.stale = true; return; }
    const k = String(key), i = k.indexOf('/');
    const ix = i > 0 ? dueIx.get(k.slice(0, i)) : null;
    if (ix) ix.dirty.add(k);
    const b = i > 0 ? dueBuilding.get(k.slice(0, i)) : null;   // B-dfa4 cut 3: a touch during a sliced build lands in it
    if (b) b.ix.dirty.add(k);
    const cx = i > 0 ? censusIx.get(k.slice(0, i)) : null;
    if (cx) cx.dirty.add(k);
  }
  store.index.onTouch(markDue);
  { const set0 = store.stamps.set; store.stamps.set = (key, patch) => { const r = set0(key, patch); markDue(key); return r; }; }
  /** One row's timer instant (Infinity = never by the clock) and whether it holds owed marks. */
  function dueKeyOf(rec, lane, en, t, T) {
    if (en.unlistedAt) return { at: Infinity, owed: false };
    const cad = caps.cadenceFor(registry.capsOf(rec.kind), lane, en, t, { tiers: T, watched: isWatched(en.key, t) });
    const owed = !cad.paused && ((Number(en.feedOwedAt) || 0) > 0 || !!(en.threadOwed && typeof en.threadOwed === 'object' && Object.keys(en.threadOwed).length));
    if (cad.paused || !cad.seconds) return { at: Infinity, owed };
    return { at: (Number(laneOf(en).lastPollAt) || 0) + cad.seconds * 1000, owed };
  }
  const dueCmp = (a, at, key) => (a.at - at) || (a.key < key ? -1 : a.key > key ? 1 : 0);
  function dueSeek(keys, at, key) { let lo = 0, hi = keys.length; while (lo < hi) { const m = (lo + hi) >> 1; if (dueCmp(keys[m], at, key) < 0) lo = m + 1; else hi = m; } return lo; }
  function dueDrop(ix, key) {
    const at = ix.at.get(key);
    ix.marks.delete(key);
    if (at === undefined) return;
    ix.at.delete(key);
    const i = dueSeek(ix.keys, at, key);
    if (ix.keys[i] && ix.keys[i].key === key) ix.keys.splice(i, 1);
  }
  function duePut(ix, key, d) {
    if (d.owed) ix.marks.add(key);
    if (d.at === Infinity) return;
    ix.at.set(key, d.at);
    ix.keys.splice(dueSeek(ix.keys, d.at, key), 0, { key, at: d.at });
  }
  function dueRekey(rec, ix, key, t, T) {
    if (ix.merging) { const job = dueMerging.get(rec.id); if (job && job.ix === ix) job.moved.add(key); }   // B-dfa4 cut 3c: the merge walks a COPY; the live list moves on, the row re-placed after the landing
    dueDrop(ix, key);
    const en = store.index.rows()[key];   // read-only, no copy
    if (en && en.adapterId === rec.id) duePut(ix, key, dueKeyOf(rec, ix.lane, en, t, T));
    dueStats.rekeys++;
  }
  /** B-dfa4 cut 3d: MANY rows re-keyed at once — the sorted list filtered once and merged with their fresh keys (O(rows +
   *  n·log n)), never one splice of the whole list each (O(rows) each); a few (DUE_REKEY_ONE) one by one, as before. The
   *  same index as re-keying each in turn (dueRekey's rule, row by row). */
  const DUE_REKEY_ONE = 64;
  /** The sorted due list `old` without the entries whose key is in `drop`, merged with the sorted `adds` — ONE pass. */
  function dueListMerge(old, adds, drop) {
    dueStats.listRebuilds++; dueStats.listRebuildRows += old.length;   // r764: the fixed cost of the one merge on a big account, for the measure
    const out = [];
    let i = 0, j = 0;
    while (i < old.length || j < adds.length) {
      if (i < old.length && drop.has(old[i].key)) { i++; continue; }
      if (j >= adds.length || (i < old.length && dueCmp(old[i], adds[j].at, adds[j].key) <= 0)) out.push(old[i++]); else out.push(adds[j++]);
    }
    return out;
  }
  function dueRekeyMany(rec, ix, keys, t, T) {
    if (keys.length <= DUE_REKEY_ONE) { for (const k of keys) dueRekey(rec, ix, k, t, T); return; }
    const job = ix.merging ? dueMerging.get(rec.id) : null;
    const moving = !!(job && job.ix === ix);
    const rows = store.index.rows();   // read-only, no copy
    const drop = new Set(keys), adds = [];
    for (const key of drop) {
      if (moving) job.moved.add(key);   // the merge walks a COPY (cut 3c): the row re-placed after its landing
      ix.marks.delete(key); ix.at.delete(key);
      const en = rows[key];
      if (en && en.adapterId === rec.id) { const d = dueKeyOf(rec, ix.lane, en, t, T); if (d.owed) ix.marks.add(key); if (d.at !== Infinity) { ix.at.set(key, d.at); adds.push({ key, at: d.at }); } }
      dueStats.rekeys++;
    }
    ix.keys = dueListMerge(ix.keys, adds.sort((a, b) => dueCmp(a, b.at, b.key)), drop);
    dueStats.rekeyBatches++;
  }
  /** The account's due index, current: built (one O(rows) pass) when absent / stale / its shared inputs changed; else
   *  the rows written since are re-keyed (O(written · log rows)). */
  function dueIndex(rec, t, T, { sync = false } = {}) {
    const lane = laneOrScan(rec, {});
    const sig = JSON.stringify([T, lane.via, lane.pollCadence, lane.why || null, lane.feedSeconds || null]);
    let ix = dueIx.get(rec.id);
    // B-dfa4 cut 3c: a BIG account's mass of touched rows (past the rebuild line) is MERGED in slices, the index served meanwhile
    // (read-only; the touched rows judged as possibly due by dueList) — never a whole build, never one in a single turn
    let ksNow = null; const keysNow = () => ksNow || (ksNow = store.index.keysOf(rec.id));   // one copy of the account's keys a call
    if (ix && !ix.stale && ix.sig === sig && !sync && !dueFailed.has(rec.id) && (ix.merging || dueOverMerge(ix)) && (ix.merging || keysNow().length > DUE_SYNC_ROWS)) { ix.lane = lane; if (!ix.merging) dueMerge(rec, ix, lane, T); if (ix.merging) return ix; }
    // a mass write (a boot's stamps, a big discovery page run) is one O(rows) build, never thousands of O(rows) splices
    if (!ix || ix.stale || ix.sig !== sig || dueOverLine(ix)) {
      const ks = keysNow();
      const restarts = dueRestarts.get(rec.id) || 0;
      if (!sync && ks.length > DUE_SYNC_ROWS && restarts >= DUE_RESTARTS) { dueRestarts.delete(rec.id); dueStats.whole++; log.warn(`[channels] ${rec.id}: its due index was made stale by whole-map writes during ${restarts} sliced builds in a row — built in one turn (${ks.length} rows)`); }
      else if (!sync && ks.length > DUE_SYNC_ROWS && !dueFailed.has(rec.id)) {   // B-dfa4 cut 3: in slices — NOT READY until it lands (never an empty index taken as truth)
        dueWarm(rec, sig, lane, T, ks);
        return null;
      }
      dueBuilding.delete(rec.id);   // a build asked in one turn (a census) replaces a sliced one in flight
      const t0 = Date.now();
      ix = { sig, lane, keys: [], at: new Map(), marks: new Set(), dirty: new Set(), stale: false };
      const live = store.index.live();
      for (const k of store.index.keysOf(rec.id)) {   // B-dfa4 U2: the build reads this account's rows, never every account's
        const en = live[k];
        if (!en || en.adapterId !== rec.id) continue;
        const d = dueKeyOf(rec, lane, en, t, T);
        if (d.owed) ix.marks.add(en.key);
        if (d.at !== Infinity) { ix.at.set(en.key, d.at); ix.keys.push({ key: en.key, at: d.at }); }
      }
      ix.keys.sort((a, b) => dueCmp(a, b.at, b.key));
      dueIx.set(rec.id, ix);
      dueFailed.delete(rec.id); dueRestarts.delete(rec.id);   // B-dfa4 cut 3c: a build in one turn (the bound's, a census's) starts the count again
      dueStats.builds++; dueStats.lastBuildMs = Date.now() - t0;
      return ix;
    }
    ix.lane = lane;
    if (ix.dirty.size && !ix.merging) { const ks = [...ix.dirty]; ix.dirty.clear(); dueRekeyMany(rec, ix, ks, t, T); }   // B-dfa4 cut 3d: one merge of the list
    return ix;
  }
  /** lane discovery-cursor-persist (B-6638): the walk's state as the record keeps it (`rec.discovery`) — the PURE drain's
   *  `listingVerdict` decides: resume the kept cursor, nothing owed (listed whole before), or a walk from the first page. */
  function discFromRecord(rec) {
    const p = Drain.discoveryOf(rec.discovery);
    const v = Drain.listingVerdict({ persisted: p, complete: !!(p && p.complete) });
    return { cursor: v === 'resume' ? p.cursor : null, startedAt: v === 'resume' ? p.startedAt : null, lastCompleteAt: v === 'rewalk' ? 0 : (p.completeAt || 0), lastAt: v === 'rewalk' ? 0 : (p.at || 0) };
  }
  function discoveryDue(rec, e, t = now()) {
    if (e.disc.cursor || e.discoverSoon || !e.disc.lastCompleteAt) return true;
    // lane channel-feed-authority: under an AUTHORITATIVE carrying feed a new conversation is born by the feed (its head
    // listing) and a reseed asks the walk itself (`discoverSoon`) — the periodic re-walk is only the net for a conversation
    // that LEFT the listing (a label removed), once a day; never every cold cycle (88 915 threads = 890 pages each 15 min)
    const every = laneOrScan(rec, {}).pollCadence === 'feed-only' ? FEED_ONLY_REWALK_MS : tiers().coldSec * 1000;
    return t - e.disc.lastCompleteAt >= every;
  }

  /**
   * DISCOVERY walks the adapter's cursor TO THE END (§6.2): a walk the budget
   * cuts short keeps its cursor and the next pass resumes it. A conversation
   * is born here (or by a pushed event); a NEW one starts with its backlog
   * READ (`readAt` = the account's `linkedAt`), so only what arrives after the
   * account was linked counts as unread. After a COMPLETE walk, a
   * conversation the vendor listed before and no longer lists (a Gmail scope
   * change, a chat the user left) is marked `unlistedAt`: kept readable,
   * never polled again unless it comes back.
   */
  async function discover(rec, e) {
    const d = e.disc;
    if (!d.cursor) d.startedAt = now();
    let pages = 0, complete = false, refused = false;
    await ensureLinked(rec);
    // lane discovery-cursor-persist: every walk's end (complete, cut by the budget, or thrown) is written to the record
    try { for (;;) {
      if (!affordable(rec, e)) break;
      const held = d.cursor;
      // the vendor refusing the KEPT cursor (its own word — `Drain.cursorRefused`) is the listing's, not a failed call
      const page = await vendor(rec, e, () => e.adapter.listConversations({ limit: 100, cursor: held }).catch((err) => { if (held && !refused && Drain.cursorRefused(err)) return { refusedCursor: err }; throw err; }));
      if (outlived(rec, e)) return { pages, complete: false };   // verify r4: a listing that outlived its entry mints no row
      if (page && page.refusedCursor) {
        refused = true;
        if (Drain.listingVerdict({ persisted: Drain.discoveryOf(rec.discovery), refused }) === 'rewalk') { d.cursor = null; d.startedAt = now(); }
        log.log(`[channels] ${rec.id}: the vendor refused the kept listing cursor (${page.refusedCursor.code}: ${String(page.refusedCursor.message || '').slice(0, 160)}) — the listing is walked again from its first page`);
        continue;
      }
      const listedAt = now();
      await store.index.update(() => {
        for (const c of page.conversations || []) admitListed(rec, c, listedAt);
      });
      d.cursor = page.cursor || null;
      pages++;
      if (!d.cursor) { complete = true; break; }
      if (pages >= DISCOVERY_MAX_PAGES) break;
    } } catch (err) { if (!outlived(rec, e)) { d.lastAt = now(); await keepDisc(rec, d).catch(() => {}); } throw err; }
    d.lastAt = now();
    if (complete) {
      d.lastCompleteAt = now();
      e.discoverSoon = false;
      const started = d.startedAt || 0;
      // lane lark-search-poll (§3.1): the GROUPS the change feed found before discovery listed them — each now listed
      // gets its owed mark (durable, like every other); one still unlisted after a complete walk is dropped and counted
      const found = e.feedGroups && e.feedGroups.size ? [...e.feedGroups] : [];
      if (e.feedGroups) e.feedGroups.clear();
      let unlistedHits = 0;
      await store.index.update(() => {
        // B-f32b: a read-only scan that marks the rows it unlists — reaching `ix.conversations` here made every
        // complete discovery's index write a whole one (0.5 s at 50 274 rows)
        const rows = store.index.rows();
        for (const k of store.index.keysOf(rec.id)) {   // B-dfa4 cut 1: this account's keys (inside an update: the kept set + what it touched)
          const en = rows[k];
          if (en && en.adapterId === rec.id && en.listedAt && en.listedAt < started && !en.unlistedAt) { en.unlistedAt = now(); store.index.touch(k); }
        }
        for (const [cid, g] of found) {
          const en = store.index.entry(rec.id, cid, { create: false });
          // verify r1: a chat the search sees and a COMPLETE listing does not — remembered, so its next hits do not re-arm a
          // discovery walk every feed page (FEED_UNLISTED_MAX, for one cold cycle; the regular discovery lists it if it comes)
          if (!en || en.unlistedAt) { unlistedHits++; if (e.feedUnlisted) { e.feedUnlisted.delete(cid); e.feedUnlisted.set(cid, now()); while (e.feedUnlisted.size > FEED_UNLISTED_MAX) e.feedUnlisted.delete(e.feedUnlisted.keys().next().value); } continue; }
          en.feedOwedAt = Math.max(Number(en.feedOwedAt) || 0, Number(g.observedAt) || 0);
          if (g.threads && g.threads.size) { const prevOwed = en.threadOwed; en.threadOwed = Feed.mergeThreadOwed(en.threadOwed, new Map([...g.threads].map(([k]) => [k, g.observedAt]))).marks; en.threadReach = Feed.mergeThreadReach(en.threadReach, prevOwed, [...g.threads.keys()], g.from, en.threadOwed); }
        }
      });
      if (unlistedHits && rec.feed) { feedRow(rec).counters.unlistedHits += unlistedHits; }
    }
    await keepDisc(rec, d);
    return { pages, complete };
  }
  /** lane discovery-cursor-persist: the walk's state reaches the record only AFTER the rows it listed are on disk (the
   *  index write FIRST — the feed's owed-before-cursor order): a crash between the two re-lists, it never skips a row.
   *  Awaited off the loop (lane hub-loop-stalls commit 2: the inline write held the loop 0.5 s at boot on a slow disk). */
  async function keepDisc(rec, d) {
    if (!(await store.index.durable())) { log.warn(`[channels] ${rec.id}: the listed conversations did not reach the disk (the index write failed — retried) — the listing's cursor on disk stays where it was`); return; }
    rec.discovery = Drain.discoveryRecord(d);
    await saveAdapters();
  }
  /** ONE listed conversation into the index — discovery's page and the authoritative feed's births share it (inside an
   *  index update; lane channel-feed-authority moved it out of `discover` verbatim). */
  function admitListed(rec, c, listedAt) {
    const isNew = !store.index.has(`${rec.id}/${c.id}`);   // B-f32b: a lookup — `ix.conversations` here made every page's index write a whole one
    const en = store.index.entry(rec.id, c.id);
    en.vendorId = c.vendorId; en.kind = c.kind;
    // lane gmail-quota-share: a STAND-IN title (the adapter skipped the naming read: the row is named) keeps the stored name
    const keepName = c.standIn === true && en.named === true;
    if (!keepName) en.title = c.title;
    if (!keepName) en.participants = c.participants;
    if (c.standIn === false) en.named = true;
    if (c.app === true) en.app = true; else if (en.app) delete en.app;   // design 012: the other side is an app
    if (c.lastAt && (!en.lastAt || c.lastAt > en.lastAt)) en.lastAt = c.lastAt;
    if (isNew) en.readAt = Number(rec.linkedAt) || listedAt;
    en.listedAt = listedAt;
    if (en.unlistedAt) delete en.unlistedAt;
    if ('tracked' in en) delete en.tracked;   // a pre-2026-09-26 row: the field gates nothing any more
  }
  /** The account's link instant (unread counts start there), stamped once. */
  async function ensureLinked(rec) {
    if (Number(rec.linkedAt) > 0) return;
    await store.adapters.update(() => { if (!(Number(rec.linkedAt) > 0)) rec.linkedAt = now(); });
  }

  // ── THE ROSTER LISTS ITS OWN ACCOUNT AT ONCE (B-4f57, 主开发 r6599 / r6601, lane bl-ci) ─────────────
  // A conversation the hub itself started could not be messaged through the built-in Agents account for up to a cold
  // cycle («no such conversation»): its row came only from the discovery walk. An account whose module DECLARES
  // `rosterListing` (its listing IS the live roster: no vendor is asked) is listed by the roster's own change
  // (`membershipChanged`, the rosterChanged hook) through the walk's ONE writer `admitListed`, inside ONE index update:
  //   L1 a BIRTH (a listed conversation the index lacks) and A1 a RETURN (its row stands marked `unlistedAt`) are listed now;
  //   L4 a DEPARTURE (a conversation this pass saw listed and no longer sees) is marked `unlistedAt` now — exactly what a
  //      complete walk marks (a row that never carried anything LEAVES the index instead: B-f37d A3, rosterBare below); a row
  //      this process never saw listed is left to the walk (a boot's filling roster unlists nothing);
  //   L2 reach is unchanged: every reader judges the row by reachFor (the module's msg-acl), as the walk's row;
  //   L3 the row is the walk's own (admitListed: a return keeps its `readAt` — A2: a flicker invents nothing unread); the
  //      walk's state (cursor, lastCompleteAt) is not touched;
  //   L5 memory reads and the index's own async update; ONE pass in flight, a change during it runs it once more — no timer;
  //      while the store is held the door is paused (HELD_DOORS) and the walk lists later.
  const rosterListed = (rec) => { try { return !!rec && rec.enabled !== false && registry.has(rec.kind) && registry.get(rec.kind).rosterListing === true; } catch { return false; } };
  const rosterSeen = new Map();   // account id → the conversation ids this pass saw listed last (a departure = one it saw, now gone)
  let rosterRun = null, rosterAgain = false;
  // B-f37d A3's last item (主开发 r6712): A ROW OF THE ROSTER-LISTED ACCOUNT THAT NEVER CARRIED ANYTHING LEAVES THE INDEX WHEN
  // ITS CONVERSATION DEPARTS — the index is rows in the hub's memory, and the roster lists every session the hub starts (a
  // person's, an automation's or an agent's, a fork once it has its own id), however brief. «Carried nothing» is read from
  // memory alone, and conservatively: every field of the row is one a listed row is born with, at its birth value where a
  // person or an agent would set it (no message, nothing unread, no policy, no filter, no grant copy, no For-you item, no held
  // hit); no outbox proposal, in any state, points at it (the outbox never reads the listed mark: a waiting draft KEEPS its
  // row); no grants row names it (a grants store not read keeps every row). Such a row is removed by the store's own road —
  // touched while present, then deleted from `rows()`: one journal line `"key":null`, no whole touch; a conversation that
  // returns is born again. Any other row is marked `unlistedAt`, as before.
  const ROSTER_BIRTH = Object.freeze({ lastAt: null, unread: 0, anchor: null, access: [], watchers: [], filterId: null, policy: null, pendingTodoId: null, reachEntries: [], stats: { hits7d: 0, msgs7d: 0 } });
  // `walkedAt` (the read's MUST 2): a walk over the account's empty history stamps it within a tick of the birth — the walk's own
  // bookkeeping, carried by nobody (with `lane` and `convCaps`, the pass's own facts)
  const ROSTER_OWN = new Set(['key', 'id', 'adapterId', 'vendorId', 'title', 'kind', 'participants', 'lane', 'readAt', 'createdAt', 'listedAt', 'unlistedAt', 'convCaps', 'named', 'app', 'tracked', 'walkedAt', ...Object.keys(ROSTER_BIRTH)]);
  function rosterBare(rec, key, en) {
    if (indexHeld()) return false;   // the read's MUST 1: a channel family not read (outbox.json above all — its drafts unseen) keeps every row
    for (const k of Object.keys(en)) {
      if (!ROSTER_OWN.has(k)) return false;
      if (Object.prototype.hasOwnProperty.call(ROSTER_BIRTH, k) && JSON.stringify(en[k] === undefined ? null : en[k]) !== JSON.stringify(ROSTER_BIRTH[k])) return false;
    }
    const cid = key.slice(rec.id.length + 1);
    for (const p of Object.values(store.outbox.live().proposals || {})) if (p && (p.key === key || (p.adapterId === rec.id && String(p.convId) === cid))) return false;
    try {
      if (CG.unread()) return false;
      const base = CG.RES.conversation(key);
      for (const door of Object.values(CG.DOORS)) {
        if (CG.rowOf(door, base).unreadable) return false;
        if (CG.resourcesOf(door, base).some((r) => r === base || r.startsWith(`${base}#`))) return false;
      }
    } catch { return false; }
    return true;
  }
  /** PURE: one listing against what the pass saw and what the index holds → { admit, gone, ids } */
  function rosterDiff(listed, seenBefore, rowOf) {
    const ids = new Set(listed.map((c) => String(c.id)));
    const admit = listed.filter((c) => { const en = rowOf(String(c.id)); return !en || !!en.unlistedAt; });
    const gone = seenBefore ? [...seenBefore].filter((cid) => !ids.has(cid)) : [];
    return { admit, gone, ids };
  }
  async function rosterPassOnce() {
    if (store.wallHeld('rosterPass')) return 0;   // B-f276 wall: as heldPass — the walk lists it later
    let moved = 0;
    for (const rec of adapterRecords().adapters) {
      if (stopped || !rosterListed(rec)) continue;
      const e = adapterFor(rec);
      let page;
      try { page = await e.adapter.listConversations({ limit: 100, cursor: null }); }
      catch (err) { log.warn(`[channels] ${rec.id}: the roster's listing failed — the walk lists it later (${(err && err.message) || err})`); continue; }
      if (outlived(rec, e) || !page || page.complete !== true) continue;   // only a WHOLE listing judges a departure
      const listed = (page.conversations || []).filter((c) => c && c.id);
      const d = rosterDiff(listed, rosterSeen.get(rec.id) || null, (cid) => store.index.peek(`${rec.id}/${cid}`));
      if (!d.admit.length && !d.gone.length) { rosterSeen.set(rec.id, d.ids); continue; }   // the roster's set did not move: no write
      if (d.admit.length) await ensureLinked(rec);
      if (outlived(rec, e)) continue;   // the walk's own rule: a listing that outlived its entry mints no row
      const t = now();
      await store.index.update(() => {
        for (const c of d.admit) {
          const was = store.index.entry(rec.id, String(c.id), { create: false });
          const returning = !!(was && was.unlistedAt);
          admitListed(rec, c, t);
          // A1: a RETURN — an answer cached while it was away («not-a-member») is made stale, so the next draft asks again
          const en = returning ? store.index.entry(rec.id, String(c.id), { create: false }) : null;
          if (en && en.convCaps && en.convCaps.why === 'not-a-member') en.convCaps = { ...en.convCaps, at: 0 };
        }
        for (const cid of d.gone) {
          const k = `${rec.id}/${cid}`, en = store.index.entry(rec.id, cid, { create: false });
          if (!(en && en.adapterId === rec.id && en.listedAt && !en.unlistedAt)) continue;
          if (rosterBare(rec, k, en)) { store.index.touch(k); delete store.index.rows()[k]; }   // A3: one journal line "key":null — born again if it returns
          else { en.unlistedAt = t; store.index.touch(k); }
        }
      });
      rosterSeen.set(rec.id, d.ids);   // only once the rows are written: a write that fails leaves the departure to the next pass
      moved += d.admit.length + d.gone.length;
    }
    return moved;
  }
  /** the roster pass, coalesced: one in flight; a call during it runs it once more after it (never a timer) → its Promise */
  function rosterPass() {
    if (rosterRun) { rosterAgain = true; return rosterRun; }
    const run = (async () => {
      let moved = 0;
      do {
        rosterAgain = false;
        try { moved += await rosterPassOnce(); }
        catch (err) { log.warn(`[channels] the roster pass failed — the next roster change, or the walk, lists it: ${(err && err.message) || err}`); }
      } while (rosterAgain && !stopped);   // a change that arrived during a pass (failed or not) runs it once more
      rosterRun = null;
      return moved;
    })();
    rosterRun = run;
    inflight.add(run); run.finally(() => inflight.delete(run));   // the run itself, never the variable (it is null by then)
    return run;
  }

  // ── THE CHANGE FEED (lane lark-search-poll, B-5aab, 2026-09-28 — design §27) ─────────────
  // ONE account-wide "what changed" page per drain action (rule 21): Lark's empty-query message search names every
  // conversation holding a new message — groups, single chats (which the chat listing never names), thread replies.
  // A hit is a MARK, never words: it becomes a DURABLE owed mark on the index FIRST (flushed), the feed's cursor moves
  // SECOND (a crash between the two costs a re-read, never a hit — design §5 invariant 4's order); the words arrive
  // through the existing readers (`history()`, the thread walk). Per-conversation polling is untouched until the feed
  // has PROVED it sees everything (the measurement below); then `laneState` answers `pollCadence:'feed'` and the rows
  // relax to the 5-minute net (owner decision 4), an open window staying hot.
  /** The adapter's declared change feed, or null. */
  function feedDecl(rec) { return caps.changeFeedRow(registry.capsOf(rec.kind)); }
  /** The adapter record's `feed` half, healed (born lazily — no migration). */
  function feedRow(rec) {
    const born = !rec.feed || typeof rec.feed !== 'object';
    if (born) rec.feed = {};
    const f = rec.feed;
    // lane lark-p2p: a row born now is written by THIS reader (no restart); an older row is healed first
    if (born) { const d = feedDecl(rec); f.readerRev = (d && d.reader) || 1; }
    else feedReaderHeal(rec);
    for (const k of ['firstRunAt', 'backlogUntil', 'cursorAt', 'window', 'catchUp', 'promotedAt', 'demotedAt', 'refused', 'backoffUntil', 'backoffWhy', 'lastOkAt', 'lastRunAt', 'lastFlip', 'strikeWhy', 'shapeRun']) if (!(k in f)) f[k] = null;
    if (!caps.FEED_MODES.includes(f.mode)) f.mode = 'measuring';
    if (!Array.isArray(f.samples)) f.samples = [];
    if (!(Number(f.strikes) >= 0)) f.strikes = 0;
    if (!f.counters || typeof f.counters !== 'object') f.counters = {};
    for (const k of ['malformed', 'stripped', 'unlistedHits', 'births', 'describeFailed', 'threadOwedDropped', 'pages']) if (!(Number(f.counters[k]) >= 0)) f.counters[k] = 0;
    // lane lark-threads (A5 — THE MEASUREMENT, zero new calls): search hits that carried a thread id; feed hits the chat
    // read did not find, read by id (A4) — a thread reply ingested, a refusal, any other answer; the recent-roots rechecks
    for (const k of ['threadHits', 'missingFetched', 'missingRefused', 'missingOther', 'rechecks', 'recheckWidened']) if (!(Number(f.counters[k]) >= 0)) f.counters[k] = 0;
    if (!f.counters.missedTypes || typeof f.counters.missedTypes !== 'object') f.counters.missedTypes = {};
    if (!Array.isArray(f.counters.malformedFields)) f.counters.malformedFields = [];
    if (!Array.isArray(f.counters.unreadableRecent)) f.counters.unreadableRecent = [];   // verify r2: the last hour's ring
    // lane lark-search-miss: a measurement taken before misses had classes counted records the search cannot return (6 of
    // the 7 that demoted the owner's feed were `system` records) — it starts over ONCE under the classified rule, measuring
    if (f.measureRev !== FEED_MEASURE_REV) {
      if (f.samples.length || f.mode !== 'measuring') log.log(`[channels] ${rec.id}: the change feed's measurement starts over — a miss now has a class, and only a miss the search could have returned counts`);
      f.samples = []; f.mode = 'measuring'; f.lastFlip = null; f.measureRev = FEED_MEASURE_REV;
    }
    return f;
  }
  /** lane lark-search-miss: the overlap THIS account's windows use (seconds) — the setting, or the learned index lag
   *  (`feed.lagMargin`, Feed.lagMargin over the miss memo) when wider. */
  function feedOverlapOf(rec) { const f = rec && rec.feed; return Feed.overlapOf(setting('channels.feedOverlapSec'), f && f.lagMargin); }
  /**
   * lane lark-search-miss: THE MISS MEMO per account (`<account>/feed-misses.json` — Feed.memoAdd's rows, ≤ 500, no text,
   * no author): read once at its first use, written whole when a miss is named (rare — never per page), dropped with the
   * account (dropLive's disconnect / removal).
   */
  const feedMemos = new Map();
  function feedMemoOf(rec) {
    if (feedMemos.has(rec.id)) return feedMemos.get(rec.id);
    const rows = Feed.memoFromDisk(store.feedMissRead(rec.id));
    feedMemos.set(rec.id, rows);
    return rows;
  }
  function feedMemoKeep(rec, rows) {
    feedMemos.set(rec.id, rows);
    try { store.feedMissWrite(rec.id, { v: 1, rows }); } catch (err) { log.warn(`[channels] ${rec.id}: the change feed's miss memo could not be written: ${(err && err.message) || err}`); }
  }
  function forgetFeedMemo(id) { feedMemos.delete(id); store.feedMissDrop(id); }
  /**
   * A FEED ROW THE OLD HIT READER WROTE STARTS OVER (lane lark-p2p, 2026-09-30). The adapter declares its reader's
   * revision (`caps.changeFeed.reader`); a row written by an older one carries that reader's cursor, its window in
   * flight, its catch-up, its measurement and its back-off — all of them what a reader that could not read the hits
   * decided (production: a window from the previous afternoon still in flight after 8 043 pages, a catch-up that never
   * ran, strikes 7). It restarts as a FIRST RUN: a fresh window, the 7-day single-chat catch-up (born READ — never news,
   * never a wake: the first run of a reader that works is now), the measurement from zero. A scope refusal (`forbidden`)
   * is the sign-in's, kept; conversations already born keep their rows. In memory — the next adapters write persists it
   * (`start()` writes it at boot). → true when the row was restarted.
   */
  function feedReaderHeal(rec) {
    const d = feedDecl(rec);
    const f = rec && rec.feed;
    if (!d || !f || typeof f !== 'object') return false;
    const want = Number(d.reader) || 1;
    const had = Number(f.readerRev) || 1;
    if (had >= want) { if (f.readerRev !== had) f.readerRev = had; return false; }
    const hadAny = !!(f.cursorAt || f.window || f.catchUp || (f.counters && Number(f.counters.pages) > 0));
    for (const k of ['firstRunAt', 'backlogUntil', 'cursorAt', 'window', 'catchUp', 'promotedAt', 'demotedAt', 'backoffUntil', 'backoffWhy', 'lastOkAt', 'lastRunAt', 'lastFlip', 'strikeWhy', 'shapeRun']) f[k] = null;
    if (f.refused && f.refused.code !== 'forbidden') f.refused = null;
    f.mode = 'measuring'; f.samples = []; f.strikes = 0;
    const c = f.counters && typeof f.counters === 'object' ? f.counters : {};
    f.counters = { ...c, malformed: 0, malformedFields: [], missedTypes: {}, unreadableRecent: [] };
    f.readerRev = want;
    const e = live.get(rec.id);
    if (e) { e.feedTokens = { steady: null, catchUp: null }; e.feedPrevSig = null; e.feedPending = []; e.feedMemStart = null; }
    if (hadAny) log.log(`[channels] ${rec.id}: the change feed's hit reader changed (revision ${had} → ${want}) — the feed starts over: a fresh window and the single-chat catch-up of the last ${setting('channels.feedBackfillDays')} days`);
    return true;
  }
  /** THE ONE ANSWER (channel-caps `feedState`) with this instance's settings. */
  function feedStateOf(rec, t = now()) { return caps.feedState(registry.capsOf(rec.kind), rec, t, feedOpts()); }
  /** Is a feed page due NOW (the timer's turn)? On, not backing off, and a window in flight / a catch-up pending / a
   *  tick's worth of time since the last steady window began. */
  function feedDue(rec, e, t = now()) {
    const decl = feedDecl(rec);
    if (!decl) return false;
    feedReaderHeal(rec);   // lane lark-p2p: an old reader's back-off / park never holds the new reader off
    const fs = feedStateOf(rec, t);
    if (!fs.on) return false;
    const f = rec.feed || {};
    if (Number(f.backoffUntil) > t) return false;
    // its own sliding minute spent ⇒ not due (a window in flight never makes the tick run an empty pass every 5 s)
    if (e && Feed.pagesLeft(e.feedCalls, t, decl.perMin) <= 0) return false;
    if (f.window || (f.catchUp && !f.catchUp.done)) return true;
    const last = Number(f.lastRunAt) || 0;
    return !last || t - last >= feedOpts().everySec * 1000;
  }
  /** A feed-LOCAL refusal of a page (§2.5): the SEARCH's own tier / scope / shape — the feed parks or waits, the
   *  account's back-off, failure count and pace bucket are NOT touched (the per-conversation polling carries on). An
   *  ACCOUNT failure (a dead token, the network) is thrown — rule 3. → the drain's `{skip}`. */
  async function feedRefusal(rec, e, f, kind, err, hadToken) {
    const code = err instanceof ChannelError ? err.code : 'vendor-error';
    // verify r1 (lane lark-search-poll): only a DEAD TOKEN is the account's (every call would fail with it) — and a pace
    // sleep a stop / a drop woke is the pass's abort. A SEARCH that does not answer (a 5xx, a timeout — typed
    // `transport`) is the FEED's own failure: it used to be thrown as the ACCOUNT's (rule 3), and since the feed runs
    // FIRST in every timer pass, a search outage failed every pass before its first fetch — no conversation was polled
    // for as long as the search was down (measured: 20 minutes, zero history reads, the account backed off with a "For
    // you" item). The network truly down is still rule 3: the pass goes on and its first fetch fails the account.
    if (code === 'auth-expired' || (err && err.detail && err.detail.paceAborted)) throw err;
    const t = now();
    const d = (err && err.detail) || {};
    let skip = code;
    // lane lark-p2p: a strike counts IN A ROW of its own kind (`strikeWhy`) — the card's "did not answer 3× in a row" is
    // true only while every strike is the same failure; an answered page ends a transport / rate / unparseable run
    const strike = (kind) => { f.strikes = (f.strikeWhy === kind ? Number(f.strikes) || 0 : 0) + 1; f.strikeWhy = kind; };
    if (code === 'rate-limited') {
      strike('rate-limited');
      const hint = Number(d.retryAfterSec);
      f.backoffUntil = t + (Number.isFinite(hint) && hint > 0 ? Math.min(RATE_RETRY_AFTER_MAX_MS, Math.max(1e3, Math.ceil(hint * 1000))) : RATE_BACKOFF_MS[Math.min(f.strikes - 1, RATE_BACKOFF_MS.length - 1)]);
      f.backoffWhy = 'rate-limited';
      if (f.strikes === RATE_STRIKES_LOUD) log.warn(`[channels] ${rec.id}: the vendor limited the change feed ${f.strikes} times in a row — per-conversation polling carries on; the search resumes by itself`);
    } else if (code === 'transport') {
      // the search's own failure ladder (30 s → 15 min), inside the feed only — the per-conversation polling carries on
      strike('transport');
      f.backoffUntil = t + BACKOFF_MS[Math.min(f.strikes, BACKOFF_MS.length - 1)];
      f.backoffWhy = 'failed';
      if (f.strikes === FAILURES_BEFORE_LOUD) log.warn(`[channels] ${rec.id}: the change feed's search did not answer ${f.strikes} times in a row (${String((err && err.message) || err).slice(0, 200)}) — each conversation is polled on its own; the search is retried by itself`);
    } else if (code === 'forbidden') {
      const req = Array.isArray(d.requiredScopes) && d.requiredScopes.length ? d.requiredScopes.slice(0, 8) : [feedDecl(rec).scope].filter(Boolean);
      f.refused = { at: t, code: 'forbidden', requiredScopes: req, retryAt: null };
      f.window = null; e.feedTokens.steady = null; e.feedTokens.catchUp = null;
      log.warn(`[channels] ${rec.id}: the change feed was refused (${req.join(' + ') || 'a permission'}) — parked until the account is re-authorized; each conversation is polled on its own`);
    } else if (hadToken && (code === 'not-found' || code === 'vendor-error')) {
      // U8: a page token the vendor no longer honours — the SAME window restarts from page 1 (the dedup absorbs it)
      e.feedTokens[kind === 'catchUp' ? 'catchUp' : 'steady'] = null;
      if (f.window && kind !== 'catchUp') f.window = { ...f.window, pages: 0 };
      strike('token');
      if (f.strikes >= 3) { f.backoffUntil = t + BACKOFF_MS[Math.min(f.strikes - 2, BACKOFF_MS.length - 1)]; f.backoffWhy = 'failed'; }
      // verify r3: said ONCE in the journal (at the outage line's count) with the vendor's own reason — a continuation
      // answering something that is not a search page included; this ladder never wrote a line
      if (f.strikes === FAILURES_BEFORE_LOUD) log.warn(`[channels] ${rec.id}: the change feed's continuation page was refused ${f.strikes} times in a row (${String((err && err.message) || err).slice(0, 200)}) — the window restarts from its first page each time; each conversation is polled on its own; the search is retried by itself`);
      skip = 'token';
    } else if (code === 'vendor-error' && d.contract) {
      f.refused = { at: t, code: 'contract', requiredScopes: [], retryAt: t + 24 * 3600e3 };
      f.window = null;
      log.warn(`[channels] ${rec.id}: the change feed answered outside its contract (${d.contract}) — parked for 24 h; each conversation is polled on its own`);
    } else if (code === 'vendor-error') {
      // an unparseable page climbs the account's failure numbers (30 s → 15 min) INSIDE the feed only.
      // verify r3: a 200 that is NOT A SEARCH PAGE (r2's `detail.envelope` — a changed API, a proxy page, a captive portal)
      // is a strike KIND of its own: the card says "answered N× in a row with something that is not a search page" (never
      // "is not answering" — it answers) and the journal names the missing field ONCE at the loud count. A vendor answering
      // that for ever used to climb this ladder as "failed N× in a row" with not one journal line (measured: 15 searches in
      // 3 h, the words "not a search page" nowhere — the r2 judge's own reason discarded here).
      const envelope = typeof d.envelope === 'string' && /^[A-Za-z0-9_.]{1,64}$/.test(d.envelope) ? d.envelope : null;
      strike(envelope ? 'envelope' : 'vendor-error');
      f.backoffUntil = t + BACKOFF_MS[Math.min(f.strikes, BACKOFF_MS.length - 1)];
      f.backoffWhy = 'failed';
      if (f.strikes === FAILURES_BEFORE_LOUD) log.warn(`[channels] ${rec.id}: the change feed's search answered ${f.strikes} times in a row with ${envelope ? `something that is not a search page (no ${envelope})` : 'a page this version cannot read'} (${String((err && err.message) || err).slice(0, 200)}) — each conversation is polled on its own; the search is retried by itself`);
    } else {
      f.refused = { at: t, code: 'vendor-error', requiredScopes: [], retryAt: t + 24 * 3600e3 };
      f.window = null;
      log.warn(`[channels] ${rec.id}: the change feed failed (${code}) — parked for 24 h`);
    }
    await store.adapters.update(() => {}, { paced: true });
    notify([]);
    return { skip };
  }
  /**
   * ONE CHANGE-FEED PAGE (the drain's `feed` action). Which page: the steady window in flight, else a NEW steady window
   * once a tick's worth of time passed, else the single-chat catch-up (the first run's backfill / a long stop's gap).
   * THE ORDER IS THE INVARIANT: the page is judged (`pageVerdict` — an ignored time range parks after ONE page), folded
   * (owed marks / births / group hints / repeats), the OWED MARKS and the births are written to the index and FLUSHED,
   * and only then does the cursor move (a window completes only when its last page is durable). → `{due, more}` for the
   * drain (the rows ahead of the plain ones) | `{skip}` (a feed-local refusal) | `{noCall}`.
   */
  async function feedPage(rec, e) {
    const decl = feedDecl(rec);
    if (!decl) return { noCall: true };
    if (decl.authority === 'authoritative') return historyFeed(rec, e);
    const t = now();
    const f = feedRow(rec);
    const opts = feedOpts();
    if (f.refused) { if (feedStateOf(rec, t).state === 'refused') return { noCall: true }; f.refused = null; f.strikes = 0; f.strikeWhy = null; f.shapeRun = null; }   // lifted: a Re-authorize, or its own retry instant
    if (Number(f.backoffUntil) > t) return { noCall: true };
    let kind = null, win = null, token = null;
    if (f.window) {
      const w = Feed.window(f, t, decl, { overlapSec: feedOverlapOf(rec), tokenAt: e.feedTokens.steady ? e.feedTokens.steady.at : null });
      kind = 'steady'; win = { from: w.from, to: w.to };
      token = w.act === 'continue' ? e.feedTokens.steady.token : null;
      if (w.act === 'restart') { e.feedTokens.steady = null; f.window = { ...f.window, pages: 0 }; }
    } else if (!f.lastRunAt || t - Number(f.lastRunAt) >= opts.everySec * 1000) {
      const w = Feed.window(f, t, decl, { overlapSec: feedOverlapOf(rec) });
      f.lastRunAt = t;
      if (w.act === 'none') { log.warn(`[channels] ${rec.id}: the clock is behind the change feed's cursor — no page this tick`); await store.adapters.update(() => {}, { paced: true }); return { noCall: true }; }
      kind = 'steady'; win = { from: w.from, to: w.to };
      f.window = { from: w.from, to: w.to, pages: 0 };
      // lane gmail-feed-gap: a long stop's older span is DECLARED a gap — no window of the feed searched it, so the coverage
      // net never judges a record there a miss (silence is not evidence the feed misses messages)
      if (w.gap) f.gaps = Feed.addGap(f.gaps, w.gap);
      if (e.feedMemStart === null) e.feedMemStart = w.from;
      const days = setting('channels.feedBackfillDays');
      if (w.first) {
        // THE FIRST RUN (§2.7): the news begins now; the last `feedBackfillDays` of SINGLE chats are a bounded backfill
        // (born READ, never a wake, never on the first screen) — an existing account takes this path once too
        if (!f.firstRunAt) f.firstRunAt = t;
        if (!f.backlogUntil) f.backlogUntil = t;
        if (decl.catchUp && days > 0 && !f.catchUp) f.catchUp = { from: t - days * 86400e3, to: w.from, pages: 0, found: 0, done: false, bounded: false, days, gap: false };
      } else if (w.gap && decl.catchUp && !(f.catchUp && !f.catchUp.done)) {
        // a stop longer than the window's reach: its older span is the SAME single-chat catch-up (groups are covered by
        // their own polls; a gap's thread replies load when the thread is opened)
        f.catchUp = { from: w.gap.from, to: w.gap.to, pages: 0, found: 0, done: false, bounded: false, days: Math.max(1, Math.round((w.gap.to - w.gap.from) / 86400e3)), gap: true };
      } else if (w.gap && decl.catchUp && f.catchUp && !f.catchUp.done && Number(w.gap.to) > Number(f.catchUp.to)) {
        // lane lark-p2p: a gap while a catch-up is still PENDING (a park lifted after a day, a back-off that outlived the
        // window's reach) WIDENS it — the gap's single chats were silently dropped (neither the steady window nor the
        // pending span holds them; they would appear only with their next message). The widened span starts from page 1.
        const cu = f.catchUp;
        f.catchUp = { ...cu, from: Math.min(Number(cu.from), Number(w.gap.from)), to: Number(w.gap.to), pages: 0, bounded: false, days: Math.max(1, Math.round((Number(w.gap.to) - Math.min(Number(cu.from), Number(w.gap.from))) / 86400e3)), gap: true };
        e.feedTokens.catchUp = null;
      }
    } else if (f.catchUp && !f.catchUp.done) {
      kind = 'catchUp'; win = { from: f.catchUp.from, to: f.catchUp.to };
      const tk = e.feedTokens.catchUp;
      token = tk && t - tk.at < Feed.PAGE_TOKEN_TTL_MS ? tk.token : null;
    } else return { noCall: true };
    // the page is charged to the feed's OWN sliding minute when it is SENT (the account's minute + pace through the gate)
    e.feedCalls = Feed.minuteAt(e.feedCalls, t).calls.concat([t]);
    let page;
    try {
      page = await vendor(rec, e, () => e.adapter.changes({ from: win.from, to: win.to, pageToken: token, chatType: kind === 'catchUp' ? decl.catchUp.chatType : null, pageSize: decl.pageSize }));
    } catch (err) {
      if (outlived(rec, e)) throw err;
      return feedRefusal(rec, e, f, kind, err, !!token);
    }
    if (outlived(rec, e)) return { skip: 'account-changed' };
    f.counters.pages++;
    // lane lark-p2p (the 504 path): the search ANSWERED — a run of "did not answer" / "limited" / "unparseable" strikes is
    // over (it used to end only when a whole window completed: a window paging for hours kept every 504 of the day on one
    // count, strikes 7, and each new 504 waited the ladder's top 15 min). A refused page TOKEN is judged per window (its
    // belt against a vendor that refuses every continuation: page 1 answers each time) — kept until the window completes.
    if (f.strikeWhy !== 'token' && (Number(f.strikes) > 0 || f.strikeWhy)) { f.strikes = 0; f.strikeWhy = null; }
    // verify r1 (U9): a continuation page is judged against the token we SENT and the previous page of THIS window — a
    // vendor that ignores the token answers the same page for ever (the window never completes)
    const wkey = `${kind}:${win.from}:${win.to}`;
    // lane lark-p2p verify r1: the pages THIS window already read — the count's own ceiling (a vendor answering
    // `has_more` for ever with fresh ids and no `total` paged one window at the feed's whole minute for ever)
    const pagesBefore = kind === 'steady' ? Number(f.window.pages) || 0 : Number(f.catchUp.pages) || 0;
    // verify r3: a continuation is judged against EVERY page of this window since its page 1 (a bounded list of signatures,
    // restarted with every page 1 — a restart re-reads the same pages legitimately): a vendor looping with a period of two
    // (A → B → A …, fresh tokens) repeated nothing the PREVIOUS page held and paged 161 times in 77 minutes before the
    // count's ceiling parked it as "ignored its time window" — parked `contract` at its third page now
    const sigList = token && e.feedPrevSig && e.feedPrevSig.key === wkey && Array.isArray(e.feedPrevSig.sigs) ? e.feedPrevSig.sigs : null;
    const verdict = Feed.pageVerdict(page, win, { pageSize: decl.pageSize, now: t, sent: token, prevSig: sigList, pages: pagesBefore });
    if (verdict.ok) e.feedPrevSig = { key: wkey, sigs: (sigList || []).concat([verdict.sig || '']).slice(-Feed.PAGE_SIGS_MAX) };
    if (!verdict.ok) {
      // BOUND BEFORE TRUST (§2.6): an ignored time range would turn "since the cursor" into "the whole history" — PARKED
      // by name after ONE page, retried in 24 h (a vendor fix); every conversation is polled on its own meanwhile
      f.refused = { at: t, code: verdict.park, requiredScopes: [], retryAt: t + 24 * 3600e3 };
      f.window = null; e.feedTokens.steady = null; e.feedTokens.catchUp = null;
      if (f.catchUp && !f.catchUp.done) f.catchUp = { ...f.catchUp, done: true, parked: true };
      log.warn(`[channels] ${rec.id}: the change feed is parked — ${verdict.why}; each conversation is polled on its own (retried in 24 h)`);
      await store.adapters.update(() => {}, { paced: true });
      notify([]);
      return { skip: verdict.park };
    }
    f.counters.malformed += verdict.malformed;
    // verify r2: the card's unreadable line is about NOW — the ring of pages of the last hour that held an unreadable hit
    // (PURE `recentUnreadable`); the cumulative counter stays for diagnostics. Two stray items in one minute used to put
    // "4 search hits could not be read" on the card for ever (a day and 2 884 clean pages later, still there).
    if (verdict.malformed > 0) f.counters.unreadableRecent = Feed.recentUnreadable(f.counters.unreadableRecent, t, verdict.malformed);
    // lane lark-p2p: WHAT was unreadable (field names, the first three lists since this reader) — the card says them
    if (Array.isArray(page.malformedFields) && page.malformedFields.length) f.counters.malformedFields = Feed.mergeFieldLists(f.counters.malformedFields, page.malformedFields);
    // THE SHAPE VERDICT (lane lark-p2p, 2026-09-30): a run of pages this reader cannot read (≥ 90 % of their items) proves
    // nothing — not the time window, not the page token (every guard above judges readable hits) — and paging it on pages
    // the vendor's whole history (production: 241 260 unreadable hits, 8 043 pages, ten hours, the card silent). PARKED by
    // name with the fields it could not read; the catch-up stays pending (it runs once a reader that reads them arrives —
    // `feedReaderHeal` — or the 24-h retry reads a readable page); every conversation is polled on its own meanwhile.
    // lane lark-p2p verify r1: the run is judged PER WINDOW — it restarts with every window that starts from page 1 (a new
    // window, a restart, the catch-up's start). A run that outlived windows counted the same stray unreadable item on every
    // overlapping tick (a 60 s overlap on a 30 s tick reads a message ~3 times): TWO odd items in a quiet minute reached
    // the 5-item park and turned the single-chat feed off for 24 h. A page of 30 unreadable still parks on page 1.
    if (f.shapeRun && (f.shapeRun.key !== wkey || pagesBefore === 0)) f.shapeRun = null;
    const sv = Feed.shapeVerdict(f.shapeRun, { items: verdict.hits.length + verdict.malformed, malformed: verdict.malformed, fields: page.malformedFields });
    f.shapeRun = sv.run ? { ...sv.run, key: wkey } : null;
    if (sv.park) {
      f.refused = { at: t, code: 'shape', requiredScopes: [], retryAt: t + 24 * 3600e3, fields: sv.fields };
      f.window = null; e.feedTokens.steady = null; e.feedTokens.catchUp = null; f.shapeRun = null;
      log.warn(`[channels] ${rec.id}: the change feed is parked — ${sv.run.malformed} of ${sv.run.items} search items have a shape this version does not read (missing or unreadable: ${sv.fields.map((l) => l.join(' + ')).join(' | ')}); each conversation is polled on its own (retried in 24 h)`);
      await store.adapters.update(() => {}, { paced: true });
      notify([]);
      return { skip: 'shape' };
    }
    if (page.stripped) { f.counters.stripped += page.stripped; log.warn(`[channels] ${rec.id}: the change feed's adapter handed ${page.stripped} hit(s) with fields outside the closed list — stripped (a contract violation)`); }
    const separate = threadsRow(registry.capsOf(rec.kind)).listing === 'separate';
    const liveIx = store.index.live();
    const stateOf = (cid) => { const en = liveIx[`${rec.id}/${cid}`]; if (!en) return null; if (en.unlistedAt) return 'unlisted'; if (en.refresh && en.refresh.every === 'paused') return 'paused'; return 'live'; };
    const fold = Feed.foldHits(verdict.hits, { seen: e.feedSeen, stateOf, hasRecord: (cid, vid) => msgConv.get(`${rec.id}\u0000${vid}`) === cid, separateThreads: separate });
    // lane lark-threads (A5): the measurement — how many of this page's new hits carry a thread id at all
    f.counters.threadHits += fold.threadHits;
    // A4: the hits behind an owed chat read (no thread id) wait for that read; one it does not find is read by id —
    // only where a by-id read is declared (a feed on an adapter whose replies are listed separately), never one remembered
    if (kind === 'steady' && separate && fold.owedHits.length) {
      for (const h of fold.owedHits) {
        if (stateOf(h.convId) !== 'live' || e.byIdMem.has(h.vendorId)) continue;
        e.feedMissing.delete(h.vendorId); e.feedMissing.set(h.vendorId, { convId: h.convId, at: h.at, observedAt: t });
      }
      while (e.feedMissing.size > FEED_MISSING_MAX) e.feedMissing.delete(e.feedMissing.keys().next().value);
    }
    // the owed instant is WHEN THE FEED SAW IT (our clock): a walk that starts after that holds the message whatever
    // the two clocks disagree by (the vendor's create_time is only the read line of a birth)
    const observed = t;
    const born = [];
    let threadDropped = 0;
    // verify r1 (LOW): a page with nothing to write (the quiet account's every tick) neither touches the index nor forces
    // its flush — it used to rewrite the whole index.json synchronously every 30 s (≈ 1 MB at 873 conversations)
    const writes = (kind === 'steady' && (fold.owed.size > 0 || fold.threadOwed.size > 0)) || fold.births.size > 0;
    if (writes) await store.index.update(() => {
      if (kind === 'steady') {
        for (const [cid] of fold.owed) {
          const en = store.index.entry(rec.id, cid, { create: false });
          if (en) en.feedOwedAt = Math.max(Number(en.feedOwedAt) || 0, observed);
        }
        for (const [cid, m] of fold.threadOwed) {
          const en = store.index.entry(rec.id, cid, { create: false });
          if (!en) continue;
          const prevOwed = en.threadOwed;
          const mt = Feed.mergeThreadOwed(en.threadOwed, new Map([...m].map(([k]) => [k, observed])));
          en.threadOwed = mt.marks; threadDropped += mt.dropped;
          en.threadReach = Feed.mergeThreadReach(en.threadReach, prevOwed, [...m.keys()], win.from, mt.marks);   // verify r2: the window's own reach
        }
      }
      for (const [cid, b] of fold.births) {
        if (store.index.has(`${rec.id}/${cid}`)) continue;   // born meanwhile (a push event, a discovery); B-f32b: a lookup, not `live()` (a whole-map touch)
        const en = store.index.entry(rec.id, cid);
        const bf = Feed.birthFacts({ at: b.at }, { linkedAt: rec.linkedAt, backlogUntil: f.backlogUntil, catchUp: kind === 'catchUp', windowFrom: win.from });   // verify r1: every message of the window is news, not only the newest
        en.kind = 'dm'; en.title = null; en.bornBy = 'feed'; en.bornAt = t;
        en.readAt = bf.readAt; en.newsSince = bf.newsSince;
        en.feedOwedAt = observed;
        en.peerIds = b.fromIds.slice(0, 4);
        // verify r2 (MONEY): the row's activity instant is the newest message CREATED, never an edit's instant — an edit of a
        // year-old message in an unknown single chat used to be born "active now": the hot tier (every 30 s for an hour, every
        // 5 min for a day, ≈ 400 reads) for a conversation nothing new was said in, and the top of All
        if (b.created && (!en.lastAt || b.created > en.lastAt)) en.lastAt = b.created;
        if (kind === 'steady' && separate && b.threads.size) { en.threadOwed = Feed.mergeThreadOwed(null, new Map([...b.threads].map(([k]) => [k, observed]))).marks; en.threadReach = Feed.mergeThreadReach(null, null, [...b.threads.keys()], win.from, en.threadOwed); }
        born.push(cid);
      }
    });
    let durable = true;
    if (writes && !(await store.index.durable())) { durable = false; log.warn(`[channels] ${rec.id}: the change feed's owed marks did not reach the disk (the index write failed — retried) — its cursor stays; the window is read again`); }
    for (const [vid] of fold.seenAdd) e.feedSeen.set(vid, t);
    Feed.trimSeen(e.feedSeen, t);
    for (const h of verdict.hits) if (h && h.convId && !(Number(e.feedConvAt.get(h.convId)) >= Number(h.at))) { e.feedConvAt.delete(h.convId); e.feedConvAt.set(h.convId, Number(h.at) || 0); }
    while (e.feedConvAt.size > Feed.FEED_SEEN_MAX) e.feedConvAt.delete(e.feedConvAt.keys().next().value);
    if (fold.groups.size) {
      // the chat listing is the authority on group membership — discovery lists it, its mark is written then. Verify r1: a
      // chat a COMPLETE walk did not list within the last cold cycle re-arms nothing (it used to set discoverSoon on every
      // page it had a hit on: a listing walk per feed page — 20 walks in 12 minutes, 9 pages each at the owner's scale)
      const coldMs = tiers().coldSec * 1000;
      let hinted = 0;
      for (const [cid, g] of fold.groups) {
        const u = e.feedUnlisted.get(cid);
        if (u !== undefined && t - u < coldMs) { f.counters.unlistedHits++; continue; }
        if (u !== undefined) e.feedUnlisted.delete(cid);
        const prev = e.feedGroups.get(cid); e.feedGroups.set(cid, { observedAt: observed, from: prev && Number(prev.from) > 0 ? Math.min(Number(prev.from), win.from) : win.from, threads: new Map([...(prev ? prev.threads : new Map()), ...g.threads]) });
        hinted++;
      }
      if (hinted) e.discoverSoon = true;
      while (e.feedGroups.size > 200) { e.feedGroups.delete(e.feedGroups.keys().next().value); f.counters.unlistedHits++; }
    }
    // THE CURSOR SECOND — only once this page's marks are durable
    let more = false;
    if (kind === 'steady') {
      f.window = { ...f.window, pages: (Number(f.window.pages) || 0) + 1 };
      if (!durable) e.feedTokens.steady = null;
      else if (page.more) { e.feedTokens.steady = { token: page.pageToken, at: t }; more = true; }
      else {
        e.feedWins = Feed.winsAdd(e.feedWins, f.window.from, f.window.to);   // lane lark-search-miss: which windows searched what
        f.cursorAt = f.window.to; f.window = null; e.feedTokens.steady = null; f.lastOkAt = t; f.strikes = 0; f.strikeWhy = null; f.backoffUntil = null;
        // a window that completed an OLD span (a restart re-read it, a pass cut it) is followed by a fresh one in the same
        // pass when a tick's worth of time has passed — the feed catches up inside the rule-21 bound, never a pass late
        if (t - (Number(f.lastRunAt) || 0) >= opts.everySec * 1000) more = true;
      }
      if (!more && f.catchUp && !f.catchUp.done) more = true;   // news first, then the backfill — inside the same bound and ceiling
    } else {
      const cu = f.catchUp;
      cu.pages++; cu.found += born.length;
      if (durable && page.more && cu.pages < decl.catchUp.pagesMax) { e.feedTokens.catchUp = { token: page.pageToken, at: t }; more = true; }
      else if (durable) { cu.done = true; cu.bounded = !!page.more; cu.doneAt = t; e.feedTokens.catchUp = null; log.log(`[channels] ${rec.id}: the single-chat catch-up found ${cu.found} single chat(s) in ${cu.pages} page(s)${cu.bounded ? ' — bounded; quieter ones appear with their next message' : ''}`); }
    }
    // the cursor moved: records fetched before a complete window covered them are judged now (the measurement's pending)
    if (kind === 'steady' && !f.window && e.feedPending.length) { try { feedSample(rec, e, []); } catch (err) { log.warn(`[channels] ${rec.id}: the change feed's measurement failed: ${(err && err.message) || err}`); } }
    f.lastHits = verdict.hits.length;
    f.counters.births += born.length;
    f.counters.unlistedHits += fold.unlisted;
    f.counters.threadOwedDropped += threadDropped;
    await store.adapters.update(() => {}, { paced: true });
    // NAME what was born (≤ DESCRIBE_MAX per feed tick, best effort, paced + metered through the gate) — never the raw id
    await describeFeedBorn(rec, e, born);
    // lane lark-threads (A4): the hits a chat read did not find, read by id (≤ BYID_PER_TICK per feed tick)
    if (separate) await fetchMissing(rec, e);
    const due = [];
    for (const cid of born) due.push({ key: `${rec.id}/${cid}`, dueAt: observed });
    if (kind === 'steady') {
      for (const [cid] of fold.owed) if (stateOf(cid) === 'live') due.push({ key: `${rec.id}/${cid}`, dueAt: observed });
      for (const [cid, m] of fold.threadOwed) if (stateOf(cid) === 'live') for (const [tk2] of m) due.push({ key: Feed.threadDueKey(`${rec.id}/${cid}`, tk2), dueAt: observed });
    }
    if (born.length) notify(born.map((cid) => `${rec.id}/${cid}`), { full: false });
    return { due, more };
  }
  /**
   * lane channel-feed-authority (OWNER'S LAW 2026-10-06: "获取更新" — fetch the updates, never ask each conversation):
   * THE AUTHORITATIVE FEED's page — ONE `changes()` (Gmail: one history.list, the pass's; the reads after it reuse its
   * memo) names the conversations that changed: they are the pass's due rows (under `feed-only` the clock makes none
   * due). A changed conversation the index lacks is born from the adapter's own listing (`admitListed`); a reseeded
   * cursor asks discovery's listing walk, never a per-row poll. A refusal is the feed's own (`feedRefusal`: a refused
   * feed's rows fall back to their tiers — positive evidence only).
   * lane gmail-feed-gap (B-5134): A GAP IS ONE WALK FROM THE CURSOR. The feed's cursor survives a silence (asleep, a
   * restart, an outage, a rate-limit park); `Feed.gapVerdict` judges it before the call: `catch-up` = this page is the
   * paged walk from the cursor (the adapter pages it, each page paced and metered through the gate), the tiers stay
   * parked meanwhile (channel-caps `feedState`: a cursor-holding feed carries through the gap — `feed.carrying`, persisted
   * with its `since`); a 404 is the adapter's `mustWalk` (the listing re-walk, as built); a rate refusal parks by name
   * and resumes from the same cursor. ONE journal line per gap. → `{due, pages?, catchUp?}` | `{skip}` | `{noCall}`.
   */
  async function historyFeed(rec, e) {
    const t = now();
    const f = feedRow(rec);
    if (f.refused) { if (feedStateOf(rec, t).state === 'refused') return { noCall: true }; f.refused = null; f.strikes = 0; f.strikeWhy = null; }
    if (Number(f.backoffUntil) > t) return { noCall: true };
    const fo = feedOpts();
    const cursorHeld = !!(f.carrying && Number(f.carrying.since) > 0);
    const gap = Feed.gapVerdict({ cursor: cursorHeld, lastPageAt: f.lastOkAt, now: t, coldTierSec: tiers().coldSec, freshBoundMs: Feed.freshMs(fo.everySec, fo.overlapSec) });
    f.lastRunAt = t;
    e.feedCalls = Feed.minuteAt(e.feedCalls, t).calls.concat([t]);
    let page;
    try { page = await vendor(rec, e, () => e.adapter.changes({})); }
    catch (err) {
      if (outlived(rec, e)) throw err;
      const r = await feedRefusal(rec, e, f, 'steady', err, false);
      if (f.refused) f.carrying = null;   // a refusal refutes the cursor: the rows fall back to their tiers (positive evidence only)
      else if (cursorHeld && f.backoffWhy === 'rate-limited' && f.strikes === 1) log.log(`[channels] ${rec.id}: the change feed's catch-up was limited by the vendor — parked by name until ${new Date(Number(f.backoffUntil)).toISOString()}; it resumes from its cursor, no conversation is read on its own`);
      return r;
    }
    if (outlived(rec, e)) return { skip: 'account-changed' };
    const changed = Array.isArray(page && page.changed) ? page.changed.map(String) : [];
    const births = (Array.isArray(page && page.conversations) ? page.conversations : []).filter((c) => c && c.id && !store.index.has(`${rec.id}/${c.id}`));
    if (births.length) { await ensureLinked(rec); await store.index.update(() => { for (const c of births) admitListed(rec, c, t); }); }
    if (page && page.mustWalk && !e.disc.cursor) e.discoverSoon = true;
    f.lastOkAt = now(); f.lastHits = changed.length; f.strikes = 0; f.strikeWhy = null; f.backoffUntil = null; f.backoffWhy = null;
    if (!cursorHeld) f.carrying = { since: f.lastOkAt };
    const pages = Math.max(1, Math.floor(Number(page && page.pages) || 1));
    const caughtUp = gap.verdict === 'catch-up' && !(page && page.mustWalk);
    if (caughtUp) {
      f.gaps = Feed.addGap(f.gaps, { from: gap.from, to: t });
      f.lastCatchUp = { at: t, gapMs: gap.gapMs, pages, touched: changed.length };
      const mins = Math.max(1, Math.round((Number(gap.gapMs) || 0) / 60e3));
      log.log(`[channels] ${rec.id}: the change feed resumed after ${mins} min — ${pages} history page${pages === 1 ? '' : 's'}, ${changed.length} conversation${changed.length === 1 ? '' : 's'} touched, 0 per-row reads`);
    } else if (gap.verdict === 'catch-up') f.lastCatchUp = { at: t, gapMs: gap.gapMs, pages, touched: 0, walked: true };   // B-2f6c: a gap that ended in a reseed (the history was gone) is said too — every conversation is checked
    await store.adapters.update(() => {}, { paced: true });
    const due = [];
    for (const id of changed) {
      const en = store.index.peek(`${rec.id}/${id}`);
      if (en && !(en.refresh && en.refresh.every === 'paused')) due.push({ key: en.key, dueAt: t });   // the owner's pause wins
    }
    if (births.length) notify(births.map((c) => `${rec.id}/${c.id}`), { full: false });
    return caughtUp ? { due, pages, catchUp: true } : { due };
  }
  /** Ask the adapter to NAME conversations the feed found (§3.3): the births of this page first, then an untitled
   *  feed-born row not described for 6 h — at most DESCRIBE_MAX per feed tick, only while the minute's budget holds;
   *  a failure names nothing and fails nothing (the client words an untitled single chat "Single chat"). */
  async function describeFeedBorn(rec, e, born) {
    const decl = feedDecl(rec);
    if (!decl || !decl.describes) return;
    const t = now();
    const ev = feedOpts().everySec * 1000;
    if (t - (Number(e.feedDescribe.at) || 0) >= ev) e.feedDescribe = { at: t, n: 0 };
    const wanted = born.slice();
    const live = store.index.live();
    for (const k of store.index.keysOf(rec.id)) {   // B-dfa4 U2: this account's rows only
      const en = live[k];
      if (wanted.length >= Feed.DESCRIBE_MAX) break;
      if (en && en.adapterId === rec.id && en.bornBy === 'feed' && !en.title && t - (Number(en.describedAt) || 0) >= 6 * 3600e3 && !wanted.includes(en.id)) wanted.push(en.id);
    }
    for (const cid of wanted) {
      // the bound counts REQUESTS (a describe may ask the chat and then up to two people): ≤ DESCRIBE_MAX (+ one describe's
      // overshoot) per feed tick — a 30-chat catch-up is named over a few ticks, never a third of the minute at once
      if (e.feedDescribe.n >= Feed.DESCRIBE_MAX || !affordable(rec, e) || outlived(rec, e)) break;
      const en0 = store.index.peek(`${rec.id}/${cid}`) || {};
      let d = null;
      try { d = await vendor(rec, e, () => e.adapter.describe(cid, { peerIds: Array.isArray(en0.peerIds) ? en0.peerIds : [] })); }
      catch (err) {
        if (err instanceof ChannelError && (err.code === 'auth-expired' || err.code === 'rate-limited')) throw err;   // verify r2 F1: a 429 on a describe is the account's (the pass's ladder), never a counter
        feedRow(rec).counters.describeFailed++;
      }
      e.feedDescribe.n += Math.max(1, Number(d && d.requests) || 1);
      if (outlived(rec, e)) return;
      await store.index.update(() => {
        const en = store.index.entry(rec.id, cid, { create: false });
        if (!en) return;
        en.describedAt = now();
        if (d && d.title && !en.title) en.title = d.title;
        if (d && d.kind && en.bornBy === 'feed') en.kind = d.kind;
      });
    }
  }
  /** A thread the change feed NAMED (§1.6 fetchOne): ONE walk, charged to the timer, the vendor's own key. The result in
   *  the drain's fetch terms: ok | a conversation-level refusal (the walk's floor / a terminal refusal) | an account
   *  failure thrown (rule 3). A terminal refusal clears the thread's owed mark (no pass per tick for it). */
  async function threadFeedFetch(rec, e, act, tk) {
    const i = tk.convKey.indexOf('/');
    const convId = tk.convKey.slice(i + 1);
    const r = await threadRefresh(rec.id, convId, tk.threadKey, { by: 'timer', vendorNamed: true });
    if (r && r.ok) return { ok: true, appended: r.appended || 0, hints: [...e.dueNow] };
    const code = (r && r.code) || 'vendor-error';
    if (['auth-expired', 'transport', 'rate-limited'].includes(code)) throw new ChannelError(code, (r && r.error) || code, { retryable: code !== 'auth-expired' });
    if (!['thread-floor', 'backoff', 'vendor-budget', 'refresh-floor'].includes(code)) {
      await store.index.update(() => {
        const en = store.index.entry(rec.id, convId, { create: false });
        if (en && en.threadOwed && en.threadOwed[tk.threadKey] !== undefined) { const m = { ...en.threadOwed }; delete m[tk.threadKey]; if (Object.keys(m).length) en.threadOwed = m; else delete en.threadOwed; }
        if (en && en.threadReach && en.threadReach[tk.threadKey] !== undefined) { const r = { ...en.threadReach }; delete r[tk.threadKey]; if (Object.keys(r).length) en.threadReach = r; else delete en.threadReach; }
      });
    }
    return { refused: code, hints: [...e.dueNow] };
  }
  /**
   * A FEED HIT THE CHAT READ DID NOT FIND (lane lark-threads A4, 2026-10-01). The vendor's doc: a chat listing returns a
   * topic's ROOT only ("对于普通对话群中的话题消息，通过 chat 容器类型仅能获取到话题的根消息") — a REPLY made in a topic
   * on an OLD root (one the recent-roots page no longer covers) is in the search (IF the search indexes replies — A5
   * measures it) and in no listing we read. Once the conversation's chat read has run since the feed saw the hit and the
   * log still lacks it, the message is read BY ID (`messageById`, ONE call): a thread reply is ingested as a record of its
   * chat (the same log, the same dedup, the same news rule), its root is offered to the place door, its thread is owed.
   * Bounds: ≤ BYID_PER_TICK per feed tick per account, the minute's budget, the pace (through the gate); every answer
   * that is not a reply (and every refusal) remembered BYID_MEMORY_MS per message id, never asked again per tick; a
   * transport failure / a rate refusal leaves the hit waiting (never remembered); a dead token is the account's.
   */
  async function fetchMissing(rec, e) {
    if (!e.feedMissing.size) return;
    const t = now();
    if (t - e.byIdTick.at >= feedOpts().everySec * 1000) e.byIdTick = { at: t, n: 0 };
    for (const [vid, m] of e.byIdMem) { if (t - m.at < BYID_MEMORY_MS && m.at <= t) break; e.byIdMem.delete(vid); }
    const f = feedRow(rec);
    for (const [vid, h] of [...e.feedMissing]) {
      if (e.byIdTick.n >= BYID_PER_TICK || !affordable(rec, e) || outlived(rec, e)) break;
      const en = store.index.peek(`${rec.id}/${h.convId}`);
      if (!en || en.unlistedAt || e.byIdMem.has(vid)) { e.feedMissing.delete(vid); continue; }   // gone, or remembered
      // verify r1 F2: the cheap gate FIRST — `msgHeld` is a whole-log scan for a message the log lacks (`findRecord` reads the
      // file backwards to its first byte, synchronously), and every waiting hit used to pay it on the page's own pass, before
      // any read could have landed it (60 hits × the log, per feed page); a hit is asked of the log only once its read ran
      if (!(Number(laneOf(en).walkStartedAt) >= h.observedAt)) continue;   // its chat read has not run since — it waits
      const held = msgHeld(rec.id, h.convId, vid);
      if (held === null) continue;   // r7290 (3)(a): the log could not be read whole — the hit WAITS (no vendor call on a guess)
      if (held) { e.feedMissing.delete(vid); continue; }   // the read found it
      e.feedMissing.delete(vid);
      e.byIdTick.n++;
      let r;
      try { r = await vendor(rec, e, () => e.adapter.messageById(h.convId, { messageId: vid })); }
      catch (err) {
        const code = err instanceof ChannelError ? err.code : 'vendor-error';
        if (code === 'auth-expired') throw err;
        if (code === 'transport' || code === 'rate-limited') {
          e.feedMissing.set(vid, h);   // the hit waits (never remembered as an answer)
          // verify r1 F1: a RATE refusal is the ACCOUNT's — the pass's failure path (the rate ladder, the bucket emptied),
          // never a by-id read that goes on calling inside the vendor's hint while the card shows no back-off
          if (code === 'rate-limited') throw err;
          break;
        }
        rememberById(e, vid, 'refused'); f.counters.missingRefused++;
        continue;
      }
      if (outlived(rec, e)) return;
      if (r && r.kind === 'reply' && r.record) { await landById(rec, e, h.convId, r); f.counters.missingFetched++; }
      else if (r && r.kind === 'root' && r.rootPatch) { store.widenPlaces(rec.id, h.convId, [r.rootPatch], { src: 'byid' }); f.counters.missingFetched++; }
      else f.counters.missingOther++;
      rememberById(e, vid, (r && r.kind) || 'absent');
    }
    if (e.byIdMem.size > FEED_MISSING_MAX) for (const k of [...e.byIdMem.keys()].slice(0, e.byIdMem.size - FEED_MISSING_MAX)) e.byIdMem.delete(k);
  }
  function rememberById(e, vid, kind) { e.byIdMem.delete(vid); e.byIdMem.set(vid, { at: now(), kind }); }
  /** A thread reply read by id becomes a record of its chat: the log (dedup), the root's place, its thread owed, the
   *  index's derived half, the news funnel (the conversation's own news line), one broadcast. */
  async function landById(rec, e, convId, r) {
    const key = `${rec.id}/${convId}`;
    const w = store.appendRecords(rec.id, convId, [r.record]);
    if (r.rootPatch) store.widenPlaces(rec.id, convId, [r.rootPatch], { src: 'byid' });
    const separate = threadsRow(registry.capsOf(rec.kind)).listing === 'separate';
    const fresh = Array.isArray(w.fresh) ? w.fresh : [];
    const en0 = store.index.peek(key) || {};
    await store.index.update(() => {
      const en = store.index.entry(rec.id, convId, { create: false });
      if (!en) return;
      if (separate && r.threadKey) { const prev = en.threadOwed; const mt = Feed.mergeThreadOwed(en.threadOwed, new Map([[r.threadKey, now()]])); en.threadOwed = mt.marks; en.threadReach = Feed.mergeThreadReach(en.threadReach, prev, [r.threadKey], Number(r.record.at) || now(), mt.marks); }
      if (fresh.length) {
        countFresh(rec, convId, en, fresh);   // lane channel-self-unread: the owner's own message is read by construction
        en.authors = mergeAuthors(en.authors, fresh);
        en.authors = Av.stampSelf(en.authors, selfIdOf(rec));   // lane channels-list-polish: the account's id, at index time
        const newest = fresh.reduce((m, x) => (Number(x.at) > m && !FO.systemRead(x) ? Number(x.at) : m), 0);   // lane lark-system-records: a notice never moves the row
        if (newest && (!en.lastAt || newest > en.lastAt)) en.lastAt = newest;
      }
    });
    if (fresh.length) {
      olderChanged(e, convId);
      const newsLine = Math.max(Number(rec.linkedAt) || 0, Number(en0.newsSince) || 0);
      const news = fresh.filter((x) => Number(x.at) > newsLine);
      if (news.length) track(onFresh(rec, convId, news, { lane: laneFor(rec, {}), origin: 'feed-by-id' }));
      notify([key], { full: false });
    }
  }
  // ── B-dfa4 U3: THE WALKS PRICED BY WHAT IS DUE ──
  // Per account and purpose, the rows that can matter, KEPT: built once from the account's keys (U2); a later write of
  // one of its rows re-judges that row alone at the next walk (the index's touch signal); a whole-map touch drops them
  // all. A row the clock alone can only take OUT of a set is dropped when the walk reads it; the clock alone brings no
  // row IN (only a write does — and a write re-judges it). A row whose key is not its own account's (a damaged act line,
  // the store's `odd` keys) makes every touch re-judge every kept set.
  const keptRows = new Map();   // `${purpose}\n${adapterId}` → { id, sig, set: Set<key>, dirty: Set<key>, memo }
  const walkCost = { recheckRows: 0, recheckKept: 0, revisionRows: 0 };   // rows each walk READ, and the turns answered kept (the leg's counts)
  store.index.onTouch((k) => {
    if (k === null) { keptRows.clear(); return; }
    const odd = keptRows.size && store.index.keysStats().odd > 0;
    // a touched row is re-judged at the next walk (its kept set, and the recheck's kept answer against that row alone)
    for (const kr of keptRows.values()) if (odd || k.startsWith(`${kr.id}/`) || kr.set.has(k)) kr.dirty.add(k);
  });
  function keptFor(purpose, rec, sig, judge, t) {
    const id = `${purpose}\n${rec.id}`;
    const live = store.index.live();
    let kr = keptRows.get(id);
    // a clock that went BACK may make fresh again a row the clock took out: the set is built again
    if (!kr || kr.sig !== sig || !(t >= kr.at)) {
      kr = { id: rec.id, sig, set: new Set(), dirty: new Set(), memo: null, at: t, touched: [] };
      for (const k of store.index.keysOf(rec.id)) if (judge(k, live[k])) kr.set.add(k);
      keptRows.set(id, kr);
    } else if (kr.dirty.size) {
      for (const k of kr.dirty) { if (judge(k, live[k])) kr.set.add(k); else kr.set.delete(k); }
    }
    kr.touched = [...kr.dirty];   // the rows written since the last walk (a rebuild has none: its answer is built fresh)
    kr.dirty.clear();
    kr.at = t;
    return kr;
  }
  function recheckRowOf(rec, en) {
    const paused = !!(en.refresh && en.refresh.every === 'paused');
    // verify r1 F4: a conversation the vendor REFUSED the owner (its last read 403d, or gone) is not re-listed — its own
    // cadence keeps probing it and a read that succeeds clears `lane.lastError` (ingest), which lets the recheck back in
    const refused = !!(en.lane && en.lane.lastError && (en.lane.lastError.code === 'forbidden' || en.lane.lastError.code === 'not-found'));
    return { key: en.key, live: !en.unlistedAt && !paused && !refused, separate: true, mode: ((effectiveConvCaps(rec, en) || {}).threads || {}).mode || null, walked: !!(en.anchor || en.walkedAt), lastRecheckAt: Number(en.threadRecheckAt) || 0, lastAt: Number(en.lastAt) || 0 };
  }
  /**
   * RULE 22a's ROWS (lane lark-threads A2): the account's conversations as the PURE `Drain.recheckDue` reads them — live
   * (never paused, never unlisted), the adapter's replies listed separately (the CAPABILITY row), the conversation's mode
   * (a topic group is never rechecked), walked once, its newest message, its last recheck. Nothing when the row says the
   * replies ride the listing.
   */
  function recheckDueFor(rec, t = now()) {
    if (threadsRow(registry.capsOf(rec.kind)).listing !== 'separate') return [];
    const everyMs = setting('channels.threadRecheckSec') * 1000;
    // B-dfa4 U3: called at EVERY drain turn — the rows that can come due are kept, and the answer is kept to its next
    // instant (PURE Drain.recheckNextAt) or to a write of one of the account's rows: a turn with nothing new reads no row
    const may = (k, en) => !!(en && en.adapterId === rec.id) && Drain.recheckMay(recheckRowOf(rec, en), { now: t, everyMs });
    const kr = keptFor('recheck', rec, `${everyMs}|${credentialChangedAt(rec) || 0}`, may, t);
    const live = store.index.live();
    if (kr.memo && t >= kr.memo.at && t < kr.memo.next) {
      // a write re-judges ITS row against the kept answer (verify r1: a pass touches every row it fetched — dropping the
      // answer at any write re-read every candidate after each pass): the answer stands while no written row was on it,
      // none is due now, and each comes due no earlier than the answer's next instant (else the list is read again)
      let stands = true;
      for (const k of kr.touched) {
        walkCost.recheckRows++;
        if (kr.memo.dueKeys.has(k)) { stands = false; break; }
        const en = live[k];
        if (!(en && en.adapterId === rec.id)) continue;
        const v = Drain.recheckRowVerdict(recheckRowOf(rec, en), { now: t, everyMs });
        if (v.due) { stands = false; break; }
        if (v.next < kr.memo.next) kr.memo.next = v.next;
      }
      if (stands && t < kr.memo.next) { walkCost.recheckKept++; return kr.memo.due.map((d) => ({ ...d })); }   // fresh objects: a caller never edits the kept answer
    }
    const rows = [];
    for (const k of kr.set) {
      const en = live[k];
      walkCost.recheckRows++;
      if (!may(k, en)) { kr.set.delete(k); continue; }   // the clock took it out: only a write brings it back
      rows.push(recheckRowOf(rec, en));
    }
    const due = Drain.recheckDue(rows, { now: t, everyMs });
    kr.memo = { at: t, next: Drain.recheckNextAt(rows, { now: t, everyMs }), due, dueKeys: new Set(due.map((d) => d.key)) };
    return due.map((d) => ({ ...d }));
  }
  /**
   * THE RECENT-ROOTS RECHECK (lane lark-threads A2 — the owner's post, a thread born after its root was stored): ONE
   * vendor page of the conversation's newest messages, NO anchor stop, offered to the store's place door ONLY — a stored
   * root that now names a topic WIDENS (the write hook then owes its walk and repaints its row); a message the log does
   * not hold is left to the conversation's own read (`dueNow` when it is newer than what the log holds). Charged to the
   * caller (`by`: the timer's rule 22a, or the owner's press, 22b), through the gate (the budget, the pace). The stamp
   * `threadRecheckAt` is the rule's clock. A conversation-level refusal is `{skip}`; an account failure is thrown (rule 3).
   */
  async function recheckOne(rec, e, convId, { by = 'timer' } = {}) {
    if (threadsRow(registry.capsOf(rec.kind)).listing !== 'separate') return { skip: 'not-supported' };
    const key = `${rec.id}/${convId}`;
    const prevBy = e.chargeBy; e.chargeBy = by === 'owner' ? 'owner' : 'timer';
    let r;
    try { r = await vendor(rec, e, () => e.adapter.recentRoots(convId, { limit: RECHECK_PAGE })); }
    catch (err) {
      const code = err instanceof ChannelError ? err.code : null;
      if (code === 'not-found' || code === 'forbidden' || code === 'not-supported') { await stampRecheck(rec, convId, by); return { skip: code }; }
      throw err;
    } finally { e.chargeBy = prevBy; }
    if (outlived(rec, e)) return { skip: 'account-changed' };
    const records = (r.records || []).filter((x) => x && x.vendorId);
    const offered = records.map((x) => ({ vendorId: String(x.vendorId), threadKey: x.threadKey || null, root: x.root || null }));
    const w = store.widenPlaces(rec.id, convId, offered.filter((x) => x.threadKey || x.root), { src: 'recheck' });
    // a message the log does not hold, newer than its newest: the conversation's own read takes it (one ingest path)
    const en0 = store.index.peek(key) || {};
    const newest = Number(en0.lastAt) || 0;
    if (records.some((x) => Number(x.at) > newest && !msgHeld(rec.id, convId, String(x.vendorId)))) e.dueNow.add(key);
    await stampRecheck(rec, convId, by);
    const f = rec.feed && feedDecl(rec) ? feedRow(rec) : null;
    if (f) { f.counters.rechecks = (Number(f.counters.rechecks) || 0) + 1; f.counters.recheckWidened = (Number(f.counters.recheckWidened) || 0) + w.widened.length; }
    if (w.widened.length) log.log(`[channels] ${key}: the recent-roots recheck found ${w.widened.length} message(s) that now head a thread — their threads are loaded next`);
    return { widened: w.widened.length };
  }
  /** Is this message in the conversation's log? (the message → conversation cache first, else the store's own lookup) */
  function msgHeld(adapterId, convId, vid) {
    if (msgConv.get(`${adapterId}\u0000${vid}`) === convId) return true;
    try { return !!store.findRecord(adapterId, convId, vid); } catch (e) { return e && e.code === 'ECHANGED' ? null : false; }   // r7290 (3)(a): null = «not read» (never «not held»)
  }
  /** Rule 22's clocks: `threadRecheckAt` (any recheck — the timer's cadence reads it) and `threadRecheckPressAt` (the
   *  owner's press — its own 60 s floor reads it). */
  async function stampRecheck(rec, convId, by = 'timer') {
    await store.index.update(() => { const en = store.index.entry(rec.id, convId, { create: false }); if (!en) return; en.threadRecheckAt = now(); if (by === 'owner') en.threadRecheckPressAt = now(); });
  }
  /** THE MEASUREMENT (§2.8): records a FETCH appended (an ingest, a thread walk — never a pushed one) judged against
   *  what the feed saw, once a complete window covers them; the mode moves by the push lane's rule, word for word, and
   *  every flip is said (the log + the card) with its numbers. */
  function feedSample(rec, e, records) {
    if (!feedDecl(rec) || !Array.isArray(records) || (!records.length && !(e.feedPending && e.feedPending.length))) return;
    const fs = feedStateOf(rec);
    if (!fs.on) return;
    const f = feedRow(rec);
    const t = now();
    const ov = feedOverlapOf(rec);
    const coveredTo = Number(f.cursorAt) > 0 ? Number(f.cursorAt) - ov * 1000 : null;
    // lane lark-search-miss: each record's facts the class reads — its chat's kind, a reply in a thread, a bot's — and when
    // the per-chat poll (the authority) first saw it; never its text
    const liveIx = store.index.live();
    const facts = records.map((r) => {
      const en = r && r.convId ? liveIx[`${rec.id}/${r.convId}`] : null;
      return { vendorId: r && r.vendorId, at: r && r.at, msgType: rawFactsOf(rec, r).type, convId: r && r.convId, chatType: en && en.kind ? en.kind : null, inThread: !!(r && r.threadKey && (r.root || r.replyTo)), fromBot: !!(r && r.author && r.author.isBot === true), firstSeenAt: t };
    });
    const sm = Feed.coverageOf(facts, { coveredTo, memStart: e.feedMemStart, seen: e.feedSeen, pending: e.feedPending, gaps: f.gaps, blind: feedDecl(rec).blind, wins: e.feedWins, convAt: e.feedConvAt, now: t });
    e.feedPending = sm.pending;
    for (const [ty, n] of Object.entries(sm.missedTypes)) if (Object.keys(f.counters.missedTypes).length < 20 || f.counters.missedTypes[ty]) f.counters.missedTypes[ty] = (Number(f.counters.missedTypes[ty]) || 0) + n;
    // every miss is NAMED (the memo), counted or not; a lag miss re-learns the overlap (persisted with the feed row)
    let memo = null;
    if (sm.misses.length) {
      memo = Feed.memoAdd(feedMemoOf(rec), sm.misses);
      feedMemoKeep(rec, memo);
      const lm = Feed.lagMargin(memo);
      if (lm && !(f.lagMargin && Number(f.lagMargin.sec) === lm.sec)) { f.lagMargin = { sec: lm.sec, n: lm.n, at: t }; log.log(`[channels] ${rec.id}: the change feed's window now overlaps by ${Feed.overlapOf(setting('channels.feedOverlapSec'), f.lagMargin)} s — learned from ${lm.n} message(s) the search had not indexed yet`); }
      const byCls = Feed.memoCounts(sm.misses);
      log.log(`[channels] ${rec.id}: the change feed did not find ${sm.misses.length} fetched message(s) — ${Object.entries(byCls).map(([k, n]) => `${k} ×${n}`).join(', ')}${sm.p ? `; ${sm.p} counted` : '; none counted'}`);
    }
    if (!sm.n) return;
    f.samples = caps.pushSamplesAdd(f.samples, { at: t, n: sm.n, p: sm.p });
    const m = caps.pushMissRate(f.samples, t);
    let lastMissAt = 0;
    for (const x of f.samples) if (Number(x && x.p) > 0 && Number(x.at) > lastMissAt) lastMissAt = Number(x.at);
    // verify r1: a promotion waits for ONE FULL COLD CYCLE of measurement (+ the overlap + two ticks: the cold reading
    // lands in a pass, its misses are judged there — never a promotion by that pass's earlier ingests) — only then has
    // every conversation, including one whose messages the search misses entirely, had its own independent reading judged
    const fo = feedOpts();
    // lane lark-search-miss: a promotion needs the last Feed.PROMOTE_CYCLES full cycles CLEAN (no counted miss since) and a
    // demotion holds Feed.DEMOTE_HOLD_MS
    const memStart = e.feedMemStart !== null ? e.feedMemStart : t;
    const v = Feed.modeVerdict(f.mode, m, { spanMs: e.feedMemStart !== null ? t - e.feedMemStart : 0, minSpanMs: (tiers().coldSec + ov + 2 * fo.everySec) * 1000, cleanMs: t - Math.max(memStart, lastMissAt), sinceDemotedMs: Number(f.demotedAt) > 0 ? t - Number(f.demotedAt) : Infinity });
    if (v.flipped) {
      f.mode = v.mode;
      if (v.mode === 'carrying') f.promotedAt = t; else f.demotedAt = t;
      // the flip's numbers AND its class — the card's one line says them until the next flip
      f.lastFlip = { at: t, from: v.from, to: v.mode, total: m.total, missed: m.missed, rate: m.rate, cls: v.mode === 'demoted' ? Feed.dominantClass(memo || feedMemoOf(rec)) : null };
      log.log(`[channels] ${rec.id}: the change feed ${v.mode === 'carrying' ? 'CARRIES the account' : 'was DEMOTED'} — ${m.missed} of ${m.total} fetched messages (${(Math.round(m.rate * 1000) / 10)} %) were not found by it; ${v.mode === 'carrying' ? `each conversation now also polls every ${Math.round(setting('channels.relaxedPollSec') / 60)} min (an open window every ${setting('channels.pollHotSec')} s)` : 'each conversation polls at its own cadence again'}`);
      notify([]);
    }
  }
  /** The feed as the account card reads it (structure — `feedText` / `feedCatchUpText` word it on the client). */
  function feedView(rec, t = now()) {
    const decl = feedDecl(rec);
    if (!decl) return null;
    const fs = feedStateOf(rec, t);
    const f = rec.feed || {};
    const m = caps.pushMissRate(Array.isArray(f.samples) ? f.samples : [], t);
    const o = feedOpts();
    const cu = f.catchUp && typeof f.catchUp === 'object' ? { done: !!f.catchUp.done, found: Number(f.catchUp.found) || 0, days: f.catchUp.days || null, bounded: !!f.catchUp.bounded, gap: !!f.catchUp.gap } : null;
    return {
      state: fs.state, why: fs.why || null, mode: fs.mode || f.mode || null, on: !!fs.on, carrying: !!fs.carrying, scope: decl.scope || null,
      requiredScopes: fs.requiredScopes || [], until: fs.until || null, retryAt: fs.retryAt || null,
      // lane lark-p2p: the back-off's count and kind ("did not answer 3× in a row … until 03:28"), a shape park's fields
      strikes: Number(f.strikes) || 0, strikeWhy: f.strikeWhy || null, fields: fs.fields || [],
      everySec: o.everySec, overlapSec: feedOverlapOf(rec), overlapSettingSec: o.overlapSec, lagLearned: f.lagMargin && Number(f.lagMargin.sec) > 0 ? { sec: Number(f.lagMargin.sec), n: Number(f.lagMargin.n) || 0 } : null,
      relaxedSec: setting('channels.relaxedPollSec'), promoteMin: Feed.PROMOTE_MIN,
      // lane lark-search-miss: the NAMED misses — the last Feed.MISS_SHOW_MAX with their class — and the classes over the memo
      ...(() => { const memo = feedMemoOf(rec); return { misses: memo.slice(-Feed.MISS_SHOW_MAX).map((x) => ({ id: x.id, convId: x.convId, msgType: x.msgType, chatType: x.chatType, at: x.createdAt, ageSec: x.ageAtFirstSeen, searchAgeSec: Feed.searchAgeSec(x), inThread: !!x.inThread, fromBot: !!x.fromBot, hadSearchHit: !!x.hadSearchHit, cls: x.cls })), missClasses: Feed.memoCounts(memo), missUncounted: Object.fromEntries(Object.entries(Feed.memoCounts(memo)).filter(([k]) => !Feed.MISS_COUNTED.includes(k))) }; })(),
      measured: { total: m.total, missed: m.missed, rate: m.rate }, lastOkAt: f.lastOkAt || null, cursorAt: f.cursorAt || null,
      catchUp: cu, lastFlip: f.lastFlip || null,
      // lane gmail-feed-gap: the cursor feed's gap — "catching up since <t>" (the last good page), the carrying fact's `since`
      gapSince: fs.gapSince || null, since: fs.since || null, lastCatchUp: f.lastCatchUp || null,
      // verify r2: `malformedRecent` / `malformedAt` = the last hour's unreadable hits (the card's line reads these, never the
      // cumulative `malformed`, which is diagnostics)
      counters: f.counters ? { malformed: f.counters.malformed || 0, malformedFields: Feed.mergeFieldLists(f.counters.malformedFields, []), ...(() => { const r = Feed.recentUnreadableCount(f.counters.unreadableRecent, t); return { malformedRecent: r.n, malformedAt: r.at }; })(), births: f.counters.births || 0, unlistedHits: f.counters.unlistedHits || 0, pages: f.counters.pages || 0, missedTypes: { ...(f.counters.missedTypes || {}) },
        // lane lark-threads (A5): the measurement the card words — "does the search carry thread ids / index thread replies"
        threadHits: f.counters.threadHits || 0, missingFetched: f.counters.missingFetched || 0, missingRefused: f.counters.missingRefused || 0, missingOther: f.counters.missingOther || 0, rechecks: f.counters.rechecks || 0, recheckWidened: f.counters.recheckWidened || 0,
        // verify r2 ②: the hits still WAITING for a by-id read (≤ BYID_PER_TICK a tick, behind their chat's read) — said, never a silent queue
        missingWaiting: (() => { const x = live.get(rec.id); return x && x.feedMissing ? x.feedMissing.size : 0; })() } : null,
    };
  }
  /** What unlocks the CHANGE FEED on this account — the module's `feedGrant` against the held scopes (like reactions). */
  function feedGrantView(rec) {
    let mod = null;
    try { mod = registry.get(rec.kind); } catch { mod = null; }
    const g = mod && mod.feedGrant;
    if (!g) return null;
    const held = new Set(((rec.auth && rec.auth.scopes) || []).map(String));
    const refusedBy = new Set(((rec.auth && rec.auth.refusedScopes) || []).map(String));
    const missing = g.scopes.filter((x) => !held.has(x));
    const decls = ((registry.vendor(rec.kind) || mod).OPTIONS) || [];
    const opt = g.option ? (decls.find((o) => o.key === g.option) || null) : null;
    const v = opt ? ((rec.options && rec.options[g.option]) || opt.default) : null;
    return { scopes: g.scopes.slice(), missing, refused: missing.filter((x) => refusedBy.has(x)), console: !!g.console, wanted: !opt || v !== 'off' };
  }
  /** lane lark-threads: what unlocks reading PEOPLE (the module's `peopleGrant`) against the held scopes. */
  function peopleGrantView(rec) {
    let mod = null;
    try { mod = registry.get(rec.kind); } catch { mod = null; }
    const g = mod && mod.peopleGrant;
    if (!g) return null;
    const held = new Set(((rec.auth && rec.auth.scopes) || []).map(String));
    const refusedBy = new Set(((rec.auth && rec.auth.refusedScopes) || []).map(String));
    const missing = g.scopes.filter((x) => !held.has(x));
    return { scopes: g.scopes.slice(), missing, refused: missing.filter((x) => refusedBy.has(x)), console: !!g.console, wanted: true };
  }
  /** lane lark-minutes-scopes: what unlocks READING 妙记 (the module's `minutesGrant`) against the held scopes. */
  function minutesGrantView(rec) {
    let mod = null;
    try { mod = registry.get(rec.kind); } catch { mod = null; }
    const g = mod && mod.minutesGrant;
    if (!g) return null;
    const held = new Set(((rec.auth && rec.auth.scopes) || []).map(String));
    const refusedBy = new Set(((rec.auth && rec.auth.refusedScopes) || []).map(String));
    const missing = g.scopes.filter((x) => !held.has(x));
    return { scopes: g.scopes.slice(), missing, refused: missing.filter((x) => refusedBy.has(x)), console: !!g.console, wanted: true };
  }
  /** lane lark-upload-preflight: what unlocks SENDING FILES (the module's `filesGrant`, `any` = one scope is enough). */
  function filesGrantView(rec) {
    let mod = null;
    try { mod = registry.get(rec.kind); } catch { mod = null; }
    const g = mod && mod.filesGrant;
    if (!g) return null;
    const held = new Set(((rec.auth && rec.auth.scopes) || []).map(String));
    const refusedBy = new Set(((rec.auth && rec.auth.refusedScopes) || []).map(String));
    // lane lark-upload-scope-split: `asked` = the scopes a consent can add (Lark: im:resource — never the deprecated V2);
    // `missing` / `refused` / `dropped` only ever name those. `dropped` = what the last consent's narrowing lost while
    // another held scope still carries files (a legacy token holding only V2) — the card says files still send
    const asked = Array.isArray(g.asked) && g.asked.length ? g.asked : g.scopes;
    const missing = g.any && g.scopes.some((x) => held.has(x)) ? [] : asked.filter((x) => !held.has(x));
    const dropped = missing.length ? [] : asked.filter((x) => !held.has(x) && refusedBy.has(x));
    return { scopes: g.scopes.slice(), missing, refused: missing.filter((x) => refusedBy.has(x)), dropped, console: !!g.console, wanted: true };
  }
  /** THE ONE GRANT LIST (§5.3): every declared grant the sign-in does not hold — the card says ONE line, ONE Re-authorize. */
  function grantsView(rec) {
    const out = [];
    const rx = reactionsGrantView(rec); if (rx) out.push({ what: 'reactions', ...rx });
    const fd = feedGrantView(rec); if (fd) out.push({ what: 'feed', ...fd });
    // lane lark-threads (B1/B5, MEASURED): reading people's profiles — the card says "One Re-authorize adds: reading
    // people's profiles" while the sign-in lacks it (never a silent refusal per person)
    const pp = peopleGrantView(rec); if (pp) out.push({ what: 'people', ...pp });
    // lane lark-upload-preflight (userW inc-muxsy69b-mjg1): SENDING FILES — "One Re-authorize adds: sending files" while
    // the sign-in holds none of the module's `filesGrant` scopes (ANY one carries files), never a silent drop at the send
    const fl = filesGrantView(rec); if (fl) out.push({ what: 'files', ...fl });
    // lane lark-minutes-scopes: READING 妙记 — a token minted before the consent asked for it says "One Re-authorize adds:
    // reading Minutes" (exactly the tokens Lark refuses a minutes read, 99991679); a consent narrowed past it names the scopes
    const mn = minutesGrantView(rec); if (mn) out.push({ what: 'minutes', ...mn });
    // …and the app's enabled permissions the last consent's page did not reach ("One Re-authorize adds: 85 more of the
    // permissions your app has enabled") — a count the consent wrote, never a list
    const more = morePendingOf(rec.auth && rec.auth.morePending);
    if (more) {
      // lane channel-row-notices (ADDENDUM 1): the pending permissions BY FEATURE FAMILY (the module's `scopeFamily`; [] for a
      // consent that predates the names) and whether an agent holds this account's raw API (the road that would use them)
      let mod = null;
      try { mod = registry.get(rec.kind); } catch { mod = null; }
      // ADDENDUM 2 (the owner): one Re-authorize asks ONE page — `next` its size, `pages` how many are left (0 = not known: a
      // consent that predates them); the families are the NEXT page's (the whole rest while the next is not known)
      const next = morePendingOf(rec.auth && rec.auth.nextPageCount), pages = morePendingOf(rec.auth && rec.auth.morePendingPages);
      const names = pendingScopesOf(rec.auth && rec.auth.morePendingScopes);
      const families = names.length && mod && typeof mod.scopeFamily === 'function' ? caps.scopeFamilies(next ? names.slice(0, next) : names, mod.scopeFamily) : [];
      let api = false;
      try { api = apiGrants().some((g) => g && g.scope && g.scope.id === rec.id && g.api && g.api !== 'none'); } catch { api = false; }
      out.push({ what: 'more', n: more, next: next || null, pages: pages || null, families, api, scopes: [], missing: [], refused: [], console: false, wanted: true });
    }
    return out;
  }

  // ── ONE pass over ONE adapter, single-flight — THE DRIVER OF THE PURE DRAIN ─
  /**
   * `force` = bypass the backoff, discover now and make EVERY conversation
   * due (a suite's and a connect's "ingest now"); `origin` = timer | kick |
   * request (a drain poked by `requestRefresh`). A conversation the vendor
   * refuses (not-found / forbidden) is noted on its row and the pass goes on;
   * a failure of the ACCOUNT (auth, rate limit, transport) fails the pass with
   * its code.
   *
   * THE DRAIN IS PURE (lane R2 verify r9 — the second structural closure).
   * WHICH conversation is fetched next, who is answered and with what, when a
   * refusal is judged, when the timer's turn and discovery run, when the pass
   * ends — every one of those decisions is `Drain.next` (src/channel-drain.js)
   * over a snapshot of the account's request set (`e.dq`), the pass and the
   * live facts. This loop only DRIVES it: requests are admitted through
   * `Drain.admit` (`requestRefresh`), each step performs the ONE action the
   * model names — the vendor call (the only await between two steps), the
   * store append inside `ingest`, the notify, the ledger charge through
   * `e.chargeBy` — and delivers exactly the answers the action names. Seven
   * rounds of an imperative scheduler whose decisions were spread across
   * `await`s each grew an ordering bug (r2 a foreign pass's answer, r3 the
   * back-off door, r4 a pass per waiter, r6 the storm that denied the owner
   * and refusals at the pass's end, r7 forced passes run thrice, r8 LIFO
   * across boundaries); the rules are now ONE numbered list pinned by a seeded
   * invariant walk (scripts/test-channel-drain.mjs), and this loop has no
   * ordering of its own to get wrong.
   */
  async function pass(adapterId, { force = false, origin = 'timer' } = {}) {
    if (indexHeld()) { sayPaused(); return pausedAnswer(); }   // B-f276: the INNER pass too (a kick timer, a sign-in's landing, setOptions) — no vendor call while the list is held
    const recs = adapterRecords();
    const rec = recs.adapters.find((r) => r.id === adapterId);
    if (!rec || rec.enabled === false) return { ok: false, why: 'no-such-adapter' };
    const e = adapterFor(rec);
    if (e.passing) {   // single flight, PER ADAPTER; a kick / a request is not lost
      if (origin === 'kick') { e.kickAfter = true; return e.passing; }
      if (origin === 'request') { e.drainAfter = true; return e.passing; }
      // a TIMER or FORCED ask while a pass runs is queued ONCE per account and a later ask JOINS it, `force` sticky (Drain rule 17 — r6 verify: never coalesced into a request pass that does no timer work; r7 verify: three Re-authorize presses behind a busy account ran three forced ingests)
      const q = Drain.queueAsk(e.after && e.after.ask, { force, origin });
      if (q.joined) { e.after.ask = q.queued; return e.after.p; }
      const queued = { ask: q.queued, p: null };
      const after = () => { e.after = null; return stopped ? { ok: false, why: 'stopped' } : pass(adapterId, queued.ask); };
      queued.p = e.passing.then(after, after);
      e.after = queued;
      return queued.p;
    }
    const wasInBackoff = inBackoff(e);
    const backoff = !force && wasInBackoff;
    if (backoff && !Drain.hasRequests(e.dq)) return { ok: false, why: 'backoff' };   // the timer waits; requests are judged (refused by name, or the owner's one press)
    e.dueBeyond = 0;   // B-dfa4 cut 3b: the rows past a due turn are this pass's to count (its timer turn or discovery sets them), never an older pass's
    e.passing = (async () => {
      // YIELD FIRST (2026-09-26): a pass that returned before its first
      // `await` ran its `finally` (e.passing = null) BEFORE this assignment
      // completed, so the settled promise stayed in `e.passing` and every
      // later pass of the account answered that stale result — a budget
      // refusal wedged the account for good (measured: the next minute's
      // pass returned the previous minute's 'budget').
      await null;
      const changed = [];
      const results = {};
      const early = new Set();   // keys broadcast at their fetch — a waiter was answered with their news (r8 medium: the toast said "N new" a whole pass before the window repainted)
      let failure = null;        // the pass's typed failure — what a taken waiter hears (Drain rule 3)
      let progressAt = now();    // lane R5: the bounded progress broadcast of a long (paced) pass
      let ended = null;          // the model's `end`
      let vendorOk = 0;          // lane lark-refresh-stall r2: the vendor calls of this pass that ANSWERED (a landed sign-in is verified by one)
      // r3 (acceptance r2 C3): the landing this pass's requests use — a NEWER one landing mid-pass is verified by its own pass.
      // r4 (acceptance r3 C5: a pass that began while the sign-in was DEAD had no landing to name — the old bearer's 401 after
      // a mid-flight landing turned the NEW landing red, then the forced pass retracted it): such a pass is PASS_BEGAN_DEAD
      e.passLanding = rec.signinVerifying && typeof rec.signinVerifying === 'object' ? Number(rec.signinVerifying.since) || null : rec.signinDead ? PASS_BEGAN_DEAD : null;
      const held = { keys: [], answers: [], timer: null, at: -Infinity };   // THE VIEWS ARE PACED: the window's early keys + their answers
      const flushEarly = () => {
        if (held.timer) { clearTimeout(held.timer); held.timer = null; }
        if (!held.keys.length) return;
        const keys = held.keys, answers = held.answers;
        held.keys = []; held.answers = []; held.at = performance.now();
        notify(keys, { full: false });
        for (const [list, outcome] of answers) deliver(list, outcome);
      };
      const sayEarly = (key) => {
        early.add(key); held.keys.push(key);
        const wait = held.at + VIEW_PACE_MS - performance.now();
        if (wait <= 0) flushEarly();
        else if (!held.timer) { held.timer = setTimeout(flushEarly, wait); if (held.timer.unref) held.timer.unref(); }
      };
      const answerAfterSaid = (key, list, outcome) => { if (held.keys.includes(key)) held.answers.push([list, outcome]); else deliver(list, outcome); };
      const idOf = (key) => key.slice(key.indexOf('/') + 1);
      // THE DELIVERY: exactly the waiters an action names, the moment it names them — a refusal at its judgement (r6), an `ok` at ITS fetch (r7), a settlement in one step (Drain rules 2–4). A waiter that already left (its bound's `pending`, a stop, a drop) is not in `e.waiters`: nothing to deliver
      const deliver = (list, outcome) => { for (const id of list) { const w = e.waiters.get(id); if (w && w.outcome === undefined) { w.outcome = outcome; w.resolve(outcome); } } };
      /** An ACCOUNT-level failure of a vendor call: the back-off, its window, the card, the log and the "For you" item — the model then answers every taken waiter with it (Drain rule 3). */
      const failPass = async (err) => {
        // verify r5: a failure that lands AFTER the entry ended (a disconnect / remove / rebuild under the vendor call) is not
        // a fact about the account — no stamp on the record, no ladder step, no "For you" item; the pass ends as the abort it is
        if (outlived(rec, e)) return { ok: false, code: stopped ? 'stopped' : 'account-changed', error: 'the refresh was cut short (the engine stopped or the account changed) — refresh again', polledAt: null };
        const code = err instanceof ChannelError ? err.code : diskFullOf(err) ? 'disk-full' : 'vendor-error';   // the chain's follow (r6836 (3)): this computer's disk, by name
        // lane lark-refresh-stall r3 (acceptance r2): a vault LOCKED under a vendor call (a lock landing while a token refresh
        // was in flight) is the vault's state, never the account's failure — no ladder step, no back-off, no item (the lock's
        // own notice names it); the pass's waiters hear `vault-locked` by name, as a pass that began locked answers them
        if (code === 'vault-locked') return { ok: false, code: 'vault-locked', error: VAULT_LOCKED_WORDS, polledAt: null };
        // lane R5: a RATE refusal is its own short ladder (the vendor's hint, else
        // 5 s doubling to 60 s) that never climbs the failure ladder; the bucket
        // is EMPTIED so the pass that resumes starts paced, never with a burst
        const rate = code === 'rate-limited';
        // verify r3: a 5xx's Retry-After (typed `transport` with the hint in its detail) is honoured by the FAILURE ladder
        // too — it waits at least the vendor's hint, never less; the rate ladder is unchanged
        const hint = (rate || code === 'transport') && err && err.detail ? Number(err.detail.retryAfterSec) : NaN;
        if (rate) {
          e.rateStrikes++;
          const own = RATE_BACKOFF_MS[Math.min(e.rateStrikes - 1, RATE_BACKOFF_MS.length - 1)];
          e.nextAt = now() + (Number.isFinite(hint) && hint > 0 ? Math.min(RATE_RETRY_AFTER_MAX_MS, Math.max(1e3, Math.ceil(hint * 1000))) : own);
          e.retryAfterSec = Number.isFinite(hint) && hint > 0 ? hint : null;
          if (paceDecl(rec)) e.paceTok = { tokens: 0, at: paceClock() };
        } else {
          e.failures++;
          const ladder = BACKOFF_MS[Math.min(e.failures, BACKOFF_MS.length - 1)];
          e.nextAt = now() + (Number.isFinite(hint) && hint > 0 ? Math.max(ladder, Math.min(RATE_RETRY_AFTER_MAX_MS, Math.ceil(hint * 1000))) : ladder);
          e.retryAfterSec = Number.isFinite(hint) && hint > 0 ? hint : null;
        }
        e.backoffKind = rate ? 'rate' : 'failure';
        // THE WINDOW: a back-off that BEGINS here (the account was not in one)
        // opens a new window with one owner press to honour; a failure INSIDE a
        // window (the honoured press itself, a forced pass) extends it and keeps
        // the press consumed — the owner's door climbs the ladder at most one
        // step per window, the timer's own retries climb the rest (r5 ruling)
        if (!wasInBackoff) e.backoffEpoch++;
        // lane gmail-quota-share: THE BUDGET LEARNS FROM THE REFUSAL — a burst's first strike halves the account's ceiling
        // (the pace follows), the later strikes only restart its quiet clock; persisted in the record's own write
        const learnt = rate ? stepBudget(rec, 'refused', { burstStart: e.rateStrikes === 1 }) : null;
        await store.adapters.update(() => { rec.lastPass = { at: now(), ok: false, code, error: String((err && err.message) || err).slice(0, 400) }; rec.consecutiveFailures = e.failures; if (learnt && learnt.changed) rec.budgetLearned = learnt.state; }, { paced: true });
        if (learnt && learnt.halved) log.warn(`[channels] ${rec.id}: the vendor refused the rate — polling slowed to ${learnt.state.ceiling} of ${learnt.state.setting} a minute`);
        if (learnt && learnt.loud) await speakSlowed(rec, learnt.state);
        // A failing loop MUST reach the user (fence 8): the adapter row goes
        // amber, the log says it, and a "For you" item is FILED naming the
        // adapter and the vendor's own words — by the producer that will
        // RETRACT it on the first passing pass (`retractFailure`). A RATE
        // refusal is said on the card from the first strike ("Google is
        // limiting the rate · resuming in N s") and filed only when it PERSISTS.
        // lane channel-reauth-visible (userW inc-mvl9qdru-dlew, B-f1bb): A DEAD SIGN-IN is said at its FIRST refused pass —
        // ONE standing urgent item per account with its Reconnect (`speakSignin`), never the 3-strike ladder's item. Only a
        // sign-in the record HOLDS can die: a Connect never finished / a disconnected account (no token) keeps the ladder
        const deadSignin = caps.signinDeadOf(err instanceof ChannelError ? err : null) && !!(rec.auth && rec.auth.tokenEnc);
        if (deadSignin) await speakSignin(rec, caps.signinCauseOf(err), { vendorWords: String((err && err.message) || ''), ...caps.signinStallOf(err) });   // lane lark-refresh-stall: a refresh-lost names its stall
        else if (!rate && e.failures === FAILURES_BEFORE_LOUD) {
          log.warn(`[channels] ${rec.id}: ${e.failures} consecutive failures (${code}): ${(err && err.message) || err}`);
          await speakFailure(rec, code, err);
        }
        if (rate && e.rateStrikes === RATE_STRIKES_LOUD) {
          log.warn(`[channels] ${rec.id}: ${e.rateStrikes} rate refusals in a row despite the pace: ${(err && err.message) || err}`);
          await speakFailure(rec, code, err, e.rateStrikes);
        }
        // r4: a press that failed INTO a back-off hears the retry instant (the toast words it; Retry-After rides the route) — a bare "failed" invited the next press
        return { ok: false, code, error: `the refresh failed (${code})`, polledAt: null, retryAfterSec: Math.max(1, Math.ceil((e.nextAt - now()) / 1000)), backoffUntil: e.nextAt };
      };
      /** A pace sleep a stop / a drop woke (`paceWait`'s typed abort): not a failure of the account. */
      const aborted = (err) => !!(err && err.detail && err.detail.paceAborted) && (stopped || live.get(rec.id) !== e);
      /** The FACTS the model reads, fresh at every step (never written by it). */
      const facts = (connected) => {
        const b = budgetDecl(rec);
        const w = win(e);
        const remainingUnits = b.limit - w.spent;
        if (!(remainingUnits > 0)) e.exhaustedAt = now();   // the card's "exhausted" stamp, exactly as `affordable` stamps it
        const pct = agentBudgetSharePct();
        const share = pct >= 100 ? Infinity : Math.max(1, Math.floor((b.limit * pct) / 100)) - (Number(w.by && w.by.agent) || 0);
        const floors = {};
        for (const r of e.dq.requests) if (!(r.key in floors)) floors[r.key] = lastPollOf(r.key) || 0;
        // lane lark-search-poll (rule 21): the change feed's pages left in its OWN sliding minute
        const fd = feedDecl(rec);
        return { now: now(), stopped, dropped: live.get(rec.id) !== e, connected, backoff: { epoch: e.backoffEpoch, pressEpoch: e.ownerPressEpoch }, budget: { remainingUnits }, agentShare: { remaining: share }, floors, floorMs: agentRefreshFloorSec() * 1000, pace: paceOf(rec, e), ...(fd ? { feedPages: { remaining: Feed.pagesLeft(e.feedCalls, now(), fd.perMin) } } : {}) };
      };
      /** ONE conversation, the round the model named. */
      const fetchOne = async (act) => {
        const key = act.key;
        e.dueNow.delete(key);
        // lane lark-search-poll: a THREAD the change feed named since its last walk (`<conv key>#<thread key>`) — ONE walk,
        // charged to the timer, the vendor's own key (its search named it in this conversation); its floor unchanged
        const tk = Feed.splitThreadDueKey(key, (k) => !!store.index.peek(k));
        if (tk) return threadFeedFetch(rec, e, act, tk);
        e.chargeBy = act.chargeTo;   // the spender of THIS fetch: the timer's due row (a rider's too), the agent's request, the owner's press / a window's open
        if (act.pressed) e.ownerPressEpoch = e.backoffEpoch;   // the press is consumed by the attempt, not by the judgement
        let got;
        try { got = await ingest(e, rec, idOf(key), origin); }
        catch (err) {
          const code = err instanceof ChannelError ? err.code : null;
          if (code !== 'not-found' && code !== 'forbidden') throw err;
          await noteConvRefusal(rec, idOf(key), code, err);
          results[key] = { ok: false, code };
          deliver(act.waiters, { ok: false, code, error: `the vendor refused this conversation (${code})`, polledAt: lastPollOf(key) });
          return { refused: code, hints: [...e.dueNow] };
        }
        results[key] = { ok: true, appended: got.appended, complete: got.complete };
        if (got.appended || got.anchorMoved) {
          changed.push(key);
          if (act.waiters.length) sayEarly(key);   // the broadcast naming the key goes out BEFORE the answer: the window repaints with the toast, not a pass later (paced: VIEW_PACE_MS)
        }
        // lane lark-threads (rule 22b): THE OWNER'S PRESS re-lists the conversation's newest page at once (a stored root that
        // grew a thread widens before the answer) — never a window's open, never an agent's refresh, never twice inside
        // RECHECK_FLOOR_MS, only while the minute holds (the floor is the OWNER's previous press — `threadRecheckPressAt` —
        // never the timer's recheck: a topic born a minute after the timer re-listed the chat is exactly what the owner
        // presses for). verify r1 F1: a RATE refusal (and a dead token) is the ACCOUNT's, whoever asked — it takes the
        // pass's failure path (the rate ladder, the bucket emptied) exactly as the timer's recheck and every other call do,
        // and the owner hears it with the retry instant; the records this fetch landed were broadcast ABOVE, before the
        // answer, so nothing is lost. Any other failure of the recheck never fails the owner's refresh (said in the log).
        if (act.recheck && threadsRow(registry.capsOf(rec.kind)).listing === 'separate' && Drain.recheckOnPress((store.index.peek(key) || {}).threadRecheckPressAt, now()) && affordable(rec, e) && !outlived(rec, e)) {
          try { await recheckOne(rec, e, idOf(key), { by: 'owner' }); }
          catch (err) { if (err instanceof ChannelError && (err.code === 'auth-expired' || err.code === 'rate-limited')) throw err; log.warn(`[channels] ${key}: the recheck on the owner's Refresh failed (${(err && err.message) || err}) — the next timer recheck tries again`); }
        }
        // THE ANSWER: this key's own fetch, completed now — after every one of its waiters began
        answerAfterSaid(key, act.waiters, { ok: true, appended: got.appended || 0, polledAt: lastPollOf(key) });
        return { ok: true, appended: got.appended || 0, hints: [...e.dueNow] };
      };
      e.chargeBy = 'timer';
      try {
        const st = await refreshAuth(e);      // the row's auth is the adapter's answer, re-asked every pass
        // A record that was never authenticated (a Connect the user began and
        // abandoned, a disconnected adapter) has nothing to pass WITH: no
        // request is built, no failure is counted, the row says "not
        // connected". A DEAD token or a WITHDRAWN credential is different —
        // those passes run, fail with the vendor's typed refusal, and SPEAK
        // (fence 8), because the user has something to act on.
        const connected = !(st && ((st.state === 'unknown' && st.why === 'never-authenticated') || st.state === 'vault-locked'));   // r2: a LOCKED vault builds no request, counts no failure
        // lane lark-refresh-stall R3: a sign-in INSIDE its refresh margin is renewed by the pass itself, with the margin to
        // spare — never only when a request needs a bearer. r2 (acceptance r1): past the back-off gate only (a pass inside a
        // back-off makes no vendor call — the drain refuses its requests by name), and a DEAD refusal it meets is this pass's
        // failure — the same ladder as a request's (failPass: the record, the item, the red line), never swallowed; anything
        // else meets the pass's first request at the same door (accessToken). r3 (acceptance r2): it runs before the drain
        // opens, so no request is TAKEN yet — the requests filed before it are this pass's waiters and hear the dead sign-in
        // (auth-expired by name) from this one failure. r4 (acceptance r3: an owner press filed WHILE the renew was in flight
        // stayed for the next pass — that drain met the dead sign-in again, two ladder steps for one press): EVERY request
        // filed by the failure, before the call or during it, hears it — one press, one step
        if (!backoff && connected && st && st.state === 'connected' && e.adapter.auth && typeof e.adapter.auth.renew === 'function') {
          try { await e.adapter.auth.renew(); }
          catch (err) {
            if (caps.signinDeadOf(err instanceof ChannelError ? err : null)) {
              failure = await failPass(err);
              for (const r of e.dq.requests.slice()) deliver([r.id], { ...failure, polledAt: lastPollOf(r.key) });
              return { ok: false, why: failure.code, changed, results };
            }
          }
        }
        // `scan.hostFacts` TRIGGER ③ (design §4 / §5 invariant 7, r6): a scan-lane pass asks the host's facts of the RESOLVER, once, before its first fetch (Drain rule 14)
        const scanLane = laneOrScan(rec, {}).via === 'scan';
        e.dq = Drain.open(e.dq, { origin, force, backoff, timerDue: e.timerDue, hostScan: scanLane });
        if (e.dq.pass.timerWork) e.timerDue = false;
        // HOTFIX 2.369.226 (a fleet pod, 2026-10-06 22:37Z): on a 89 000-row mailbox the synchronous steps below
        // (`turn` → `next` → `apply`, every refuse / answer settled inline) ran 18 s back to back inside every 20 s
        // heartbeat round — the ws heartbeat, the liveness probes and every other tenant of the loop starved. The pass
        // now steps in TIME-BOUNDED SLICES: after STEP_SLICE_MS of synchronous stepping it yields one macrotask. The
        // drain's decisions are untouched (the slice boundary is not a `wait`; rule 18 stays the vendor pace).
        let sliceAt = now();
        for (;;) {
          if (now() - sliceAt >= STEP_SLICE_MS) { await new Promise((r) => setImmediate(r)); sliceAt = now(); }
          // THE TIMER'S TURN (Drain rule 13): the pass's opening one, or a tick that found this pass busy while the account was due (`e.timerDue`, r5 verify) — the due rows by the clock NOW
          if (Drain.wantsTurn(e.dq, e.timerDue)) {
            e.timerDue = false;
            const dueNow = await dueListReady(rec, e, { all: e.dq.pass.force, turnMax: DUE_TURN_MAX });   // B-dfa4 cut 3: a sliced due build lands first
            e.dueBeyond = dueNow.more ? (Number.isFinite(dueNow.beyond) ? dueNow.beyond : Math.max(0, (dueNow.lateTotal || 0) - DUE_TURN_MAX)) : 0;   // the due rows past this turn, as the turn says them (r764: during a merge the heads alone need not fill one budget)
            const fd = feedDecl(rec);
            e.dq = Drain.turn(e.dq, { due: dueNow, discoveryDue: discoveryDue(rec, e), feedDue: feedDue(rec, e, now()), feedPerPass: fd ? fd.pagesPerPass : undefined, recheckDue: recheckDueFor(rec) });   // lane lark-threads: rule 22a's rows
          }
          const act = Drain.next({ ...e.dq, ...facts(connected) });
          e.dq = Drain.apply(e.dq, act);   // the step is taken (an async action BEGINS)
          if (act.type === 'end') { ended = act; break; }
          if (act.type === 'refuse') { deliver(act.waiters, refusalFor(rec, e, act)); continue; }
          if (act.type === 'answer') { for (const id of act.waiters) { const w = e.waiters.get(id); if (w) deliver([id], settlementFor(act, failure, w.key, !!(st && st.state === 'vault-locked'))); } continue; }
          if (act.type === 'wait') { await sleepFor(e, act.ms); continue; }   // Drain rule 18: the bucket refills; the next step judges and picks again (a stop / a drop wakes it)
          let result;
          try {
            if (act.type === 'fetch') result = await fetchOne(act);
            else if (act.type === 'discover') { e.chargeBy = 'timer'; await discover(rec, e); const dd = await dueListReady(rec, e, { all: e.dq.pass.force, turnMax: DUE_TURN_MAX }); e.dueBeyond = dd.more ? (Number.isFinite(dd.beyond) ? dd.beyond : Math.max(0, (dd.lateTotal || 0) - DUE_TURN_MAX)) : 0; result = { due: dd }; }
            else if (act.type === 'feed') { e.chargeBy = 'timer'; result = await feedPage(rec, e); }   // lane lark-search-poll: ONE change-feed page (rule 21)
            else if (act.type === 'recheck') { e.chargeBy = 'timer'; result = await recheckOne(rec, e, idOf(act.key), { by: 'timer' }); }   // lane lark-threads: ONE recent-roots page (rule 22a)
            else if (act.type === 'scanHost') {
              e.chargeBy = 'timer';
              const hf = await vendor(rec, e, () => e.adapter.scanHost((rec.scan && rec.scan.hostId) || null));
              await store.adapters.update(() => { if (!rec.scan) rec.scan = EMPTY_SCAN(); rec.scan.hostFacts = hf; }, { paced: true });
              result = {};
            } else throw new Error(`channels: the drain named an unknown action ${act.type}`);
            vendorOk++;
          } catch (err) {
            if (aborted(err)) result = { error: 'stopped' };   // a stop / a drop woke a pace sleep — the next step settles every waiter by name (rule 2)
            else { failure = await failPass(err); result = { error: failure.code }; }
          }
          e.dq = Drain.apply(e.dq, act, result);   // … and completes
          // lane R5: a long pass says its progress at most every PROGRESS_EVERY_MS — the rows it read since (a key said here is
          // not said again at the end: `early`) and, with them, the account's first-read count on the card
          if (act.type === 'fetch' && now() - progressAt >= PROGRESS_EVERY_MS) {
            const fresh = changed.filter((k) => !early.has(k));
            notify(fresh, { full: false });
            for (const k of fresh) early.add(k);
            progressAt = now();
          }
        }
        flushEarly();   // the held window's keys before the pass's own sentences
        if (ended.why === 'stopped' || ended.why === 'dropped') return { ok: false, why: ended.why === 'dropped' ? 'account-changed' : 'stopped', changed, results };
        if (ended.why === 'not-connected') return { ok: false, why: 'not-connected' };
        if (failure) { notify(changed.filter((k) => !early.has(k)), { full: false }); return { ok: false, why: failure.code, changed, results }; }
        if (ended.why === 'budget') { const dl = dueList(rec, e, now(), { turnMax: DUE_TURN_MAX }); if (!dl.notReady) e.waiting = dl.more ? dl.lateTotal : dl.length; return { ok: false, why: 'budget' }; }
        // a drain that fetched nothing inside a back-off (every request refused) changes NOTHING about the back-off
        if (ended.why === 'backoff') return { ok: false, why: 'backoff', results };
        if (ended.cut) e.waiting = ended.waiting + (e.dueBeyond || 0);   // B-dfa4 cut 3: + the overdue rows past the turn's DUE_TURN_MAX
        else if (ended.timerWork) e.waiting = e.dueBeyond || 0;   // the turn's work done; those past it wait for the next turn
        e.failures = 0;
        e.nextAt = 0;
        e.rateStrikes = 0; e.backoffKind = null; e.retryAfterSec = null;
        const quiet = rec.budgetLearned ? stepBudget(rec, 'quiet-minute') : null;   // lane gmail-quota-share: the creep back to the setting
        await store.adapters.update(() => { rec.lastPass = { at: now(), ok: true, code: null }; rec.lastOkAt = rec.lastPass.at; rec.consecutiveFailures = 0; if (quiet && quiet.changed) rec.budgetLearned = quiet.state; }, { paced: true });
        if (quiet && quiet.full) await retractSlowed(rec);
        await retractFailure(rec);
        if (rec.signinDead && !(st && (st.state === 'needs-reauth' || st.state === 'needs-credentials'))) await retractSignin(rec, 'a pass went through');   // lane channel-reauth-visible
        if (rec.signinVerifying && vendorOk > 0 && !(e.passLanding && Number(rec.signinVerifying.since) !== e.passLanding)) await verifiedSignin(rec);   // lane lark-refresh-stall r2: «works again» only after a request with the new sign-in answered (r3: THAT landing's)
        // verify r6: a write that LANDED the whole file puts the sign-in on disk. Cure r1 (C1): this pass's update is PACED (a
        // promise of memory, not disk), so the warning is withdrawn only when the adapters file has landed — a write that
        // fails again keeps it open (a restart before a landing would boot on the retired token)
        if (unsavedItems.has(rec.id)) store.adapters.landed().then(() => retractUnsaved(rec), () => { /* still not on disk: the item stays */ });
        retryHotConvCaps(rec);   // lane gmail-reply-known: an open window's refused send row asks again now
        notify(changed.filter((k) => !early.has(k)), { full: false });
        try { await revisionsPass(rec, e); } catch (err) { log.warn(`[channels] ${rec.id}: the revisions recheck failed (the next pass asks again): ${(err && err.message) || err}`); }   // lane channel-record-revisions
        return { ok: true, changed, results };
      } catch (err) {
        // something OUTSIDE a vendor call threw (the store, a bug): the pass fails like any failure, and every taken waiter hears it
        if (!failure && aborted(err)) failure = { ok: false, code: stopped ? 'stopped' : 'account-changed', error: 'the refresh was cut short (the engine stopped or the account changed) — refresh again', polledAt: null };
        if (!failure) { try { failure = await failPass(err); } catch { failure = { ok: false, code: 'vendor-error', error: 'the refresh failed (vendor-error)', polledAt: null }; } }
        for (const r of Drain.takenRequests(e.dq)) deliver([r.id], { ...failure, polledAt: lastPollOf(r.key) });
        notify(changed.filter((k) => !early.has(k)), { full: false });
        return { ok: false, why: failure.code, changed, results };
      } finally {
        flushEarly();   // every exit: the held window's broadcast and answers before the safety net below
        e.passing = null;
        e.passLanding = null;
        e.chargeBy = null;
        if (e.dq.pass) e.dq = Drain.close(e.dq);
        // THE SAFETY NET: an outcome this pass recorded is settled by the pass's end at the latest, and a pass that ended without the model's `end` leaves no taken waiter unanswered (a delivered outcome is final — a Promise cannot be re-resolved)
        for (const w of [...e.waiters.values()]) {
          if (w.outcome !== undefined) w.resolve(w.outcome);
          else if (!ended && Drain.takenRequests(e.dq).some((r) => r.id === w.id)) w.resolve(failure ? { ...failure, polledAt: lastPollOf(w.key) } : { ok: false, code: 'failed', error: 'the refresh failed (failed)', polledAt: lastPollOf(w.key) });
        }
        if (e.kickAfter) { e.kickAfter = false; kick(rec, e); }   // the kick that arrived mid-pass runs its own pass
        if (e.drainAfter || Drain.hasRequests(e.dq)) { e.drainAfter = false; pokeDrain(rec, e); }   // requests filed mid-pass, and a group the bound carried (Drain rule 15), are judged by the next drain — never by their caller
      }
    })();
    return e.passing;
  }
  /** The words of a refusal the drain named — its RULE picks the engine's sentence builder (each names its number and the wait). */
  function refusalFor(rec, e, act) {
    switch (act.rule) {
      case 'backoff': return backoffRefusal(rec, e);   // THE BACK-OFF GATE
      case 'share': return agentShareRefusal(rec, e) || budgetRefusal(rec, e);   // THE AGENT SHARE
      case 'floor': return floorRefusal(act.key) || { ok: false, code: 'refresh-floor', error: 'this conversation was refreshed moments ago — read it now, or refresh again in a moment', retryAfterSec: 1, polledAt: lastPollOf(act.key) };   // THE PER-CONVERSATION FLOOR
      case 'cut': return budgetRefusal(rec, e);   // THE CUT: every accepted waiter, by name — never `0 new`
      case 'budget': return budgetRefusal(rec, e);   // THE VENDOR BUDGET
      default: return { ok: false, code: String(act.code || 'failed'), error: `the refresh was refused (${act.code || 'failed'})` };
    }
  }
  /** A settlement the drain named for every waiter at once (Drain rules 2–4). */
  function settlementFor(act, failure, key, vaultClosed = false) {
    if (act.outcome === 'stopped') return { ok: false, code: 'stopped', error: 'the channels engine is stopping — refresh again after the restart' };
    // lane vault-e2e-password-fix-r2: a refresh of an account the LOCKED vault keeps closed hears the vault, never "not connected"
    if (act.outcome === 'not-connected' && vaultClosed) return { ok: false, code: 'vault-locked', error: VAULT_LOCKED_WORDS, polledAt: null };
    if (act.outcome === 'account-changed') return { ok: false, code: 'account-changed', error: 'the account changed while the refresh waited — refresh again' };
    if (act.outcome === 'not-connected') return { ok: false, code: 'not-connected', error: 'the refresh failed (not-connected)', polledAt: null };
    return failure ? { ...failure, polledAt: lastPollOf(key) } : { ok: false, code: String(act.code || 'failed'), error: `the refresh failed (${act.code || 'failed'})`, polledAt: lastPollOf(key) };
  }
  /** The instant a conversation was last FETCHED (a poll or a scan read). */
  function lastPollOf(key) { const l = laneOf(store.index.peek(key) || {}); return Number(l.lastPollAt || l.lastScanAt) || null; }
  /** ONE conversation the vendor refused (it left the chat, the thread is
   *  gone): said on the row, polled again at its own cadence — never the
   *  whole account's failure. */
  async function noteConvRefusal(rec, convId, code, err) {
    await store.index.update(() => {
      const en = store.index.entry(rec.id, convId, { create: false });
      if (!en) return;
      en.lane = { ...(en.lane || {}), lastError: { code, at: now(), why: String((err && err.message) || err).slice(0, 200) } };   // the refusal is a real change of the row…
      store.stamps.set(en.key, { lastPollAt: now() });   // …its poll instant is a stamp (design 011 lane 2)
      // lane lark-search-poll: the vendor REFUSED this conversation — its owed marks go (the feed would otherwise make the
      // account due on every tick for a conversation it cannot read); its own cadence polls it again
      if (en.feedOwedAt) delete en.feedOwedAt;
      if (en.threadOwed) delete en.threadOwed;
      if (en.threadReach) delete en.threadReach;
    });
  }

  /**
   * Ingest ONE conversation. THE ORDER IS THE INVARIANT (design §5 invariant
   * 4): records land in the durable append-only log FIRST, the anchor moves in
   * the index SECOND, and the coalesced flush happens LAST — so a crash
   * anywhere costs at most a re-read, which the log's dedup absorbs. The
   * anchor moves ONLY on a pass the adapter called complete. A FIRST ingest
   * (no anchor yet) asks for ONE page (`initialMax` = the history page size):
   * older history comes on demand (`loadOlder`).
   */
  async function ingest(e, rec, convId, origin = 'timer') {
    const key = `${rec.id}/${convId}`;
    const before = store.index.peek(key) || {};
    // THE LANE IS ASKED BEFORE A BYTE IS FETCHED (r3). A scan lane the
    // resolver gives no source for (facts stale, client absent, grant refused,
    // platform undeclared) ingests NOTHING and says why — `complete:false`
    // keeps the anchor where it is, exactly as an incomplete page does. This
    // is the same answer the chip draws, so the two cannot disagree.
    syncContentSince(rec);
    const lane = laneOrScan(rec, before);
    if (lane.via === 'scan' && !lane.source) return { appended: 0, duplicates: 0, anchorMoved: false, complete: false, why: lane.why };
    const pageSize = historyPageSize();
    // THE FIRST WALK of a conversation (never anchored, never completed a walk
    // before): what it finds is the vendor's BACKLOG — read, and never a wake
    // unless stamped after the account was linked. Every later walk's records
    // are news, even on a conversation whose first walk found nothing.
    const firstWalk = !before.anchor && !before.walkedAt;
    // lane lark-search-poll: the instant BEFORE the first page — an owed mark older than it is satisfied by a COMPLETE walk
    const walkStartedAt = now();
    let anchor = before.anchor || null;
    let appended = 0, duplicates = 0, lastAt = before.lastAt || null, complete = true, pages = 0;
    // the newest APPENDED record's text + instant (the group list's last line, §22): tracked apart from
    // `lastAt`, which discovery may already have set from the vendor's listing to that very instant
    let lastText = null, lastTextAt = -Infinity;
    const freshAt = [];
    const freshRecs = [];   // P2: exactly what became durable on this pass — the filter's input
    const hints = new Set();

    for (;;) {
      const opts = { anchor, limit: pageSize };
      if (firstWalk) opts.initialMax = pageSize;
      if (lane.via === 'scan') opts.source = lane.source;   // HANDED DOWN, never re-derived by the adapter
      const r = await vendor(rec, e, () => e.adapter.history(convId, opts));
      // verify r4: the entry ended under this fetch (a remove / disable / disconnect / rebuild, or the engine stopped) —
      // the page is DROPPED, never written: a remove() mid-fetch used to resurrect the removed account's index row + log
      if (outlived(rec, e)) return { appended, duplicates, anchorMoved: false, complete: false, why: 'account-changed' };
      if (Array.isArray(r.changed)) for (const id of r.changed.slice(0, DUE_HINTS_MAX)) if (id && String(id) !== String(convId)) hints.add(String(id));
      // 1. the LOG first — durable before anything claims progress
      const w = store.appendRecords(rec.id, convId, r.records);
      appended += w.appended; duplicates += w.duplicates;
      if (w.appended > 0) olderChanged(e, convId);   // rule 19: a record arrived — the "nothing older" memory is forgotten
      if (Array.isArray(w.freshAt)) freshAt.push(...w.freshAt);
      if (Array.isArray(w.fresh) && w.fresh.length) freshRecs.push(...w.fresh);
      if (Array.isArray(w.fresh) && w.fresh.length) track(persistHeldBodies(rec, e, convId, w.fresh));   // lane channel-rich: a mail's formatted body, bytes already in hand
      if (w.lastAt && (!lastAt || w.lastAt > lastAt)) lastAt = w.lastAt;
      if (w.lastAt && w.lastAt >= lastTextAt && typeof w.lastText === 'string') { lastTextAt = w.lastAt; lastText = previewText(w); }
      anchor = r.anchor || anchor;
      if (r.reachedAnchor && r.complete) break;
      if (++pages >= MAX_PAGES || !r.records.length) { complete = false; break; }
      if (!affordable(rec, e)) { complete = false; break; }
    }
    // The adapter's HINTS: conversations the vendor says changed become due
    // now; one we have never discovered asks for a discovery soon.
    if (hints.size) {
      const liveIx = store.index.live();
      for (const id of hints) { const k = `${rec.id}/${id}`; if (liveIx[k]) e.dueNow.add(k); else e.discoverSoon = true; }
    }

    // THE EXCLUSIVITY MEASUREMENT (§6.4, decision 18) — only while push
    // CARRIES CONTENT, only on a conversation that was already anchored (a
    // first walk is a backlog, not a miss), only for records stamped after the
    // lane began carrying content. A TIMER pass finding a new record is a
    // record push missed; a KICK pass finding one is push doing its job. In
    // kick mode NOTHING is sampled, so the ratio cannot poison itself (r4).
    let judged = 0, missed = 0;
    if (lane.via === 'push' && lane.carryContent && before.anchor && freshAt.length) {
      const since = Number((rec.push && rec.push.contentSince) || 0);
      judged = freshAt.filter((at) => at >= since).length;
      missed = origin === 'kick' ? 0 : judged;
      if (judged) { const p = pushRow(rec); p.samples = caps.pushSamplesAdd(p.samples, { at: now(), n: judged, p: missed }); p.missRate = caps.pushMissRate(p.samples, now()).rate; }
    }

    // 2. the index SECOND, inside ONE serialized update that describes this
    //    batch — and the cursor advances only when the pass was complete.
    let anchorMoved = false, trimNow = false, readAt = 0, rowGone = false;
    await store.index.update((ix) => {
      // B-f37d A3 (the read's MUST 3): a ROSTER-LISTED account's rows are born by its listing alone (admitListed) — a walk in flight
      // when the roster removed its bare row never makes it again (it would stand with no listedAt: no departure, no walk ever
      // unlists it); every other account's ingest creates on first touch, as ever (discovery is where a conversation is born)
      const en = store.index.entry(rec.id, convId, rosterListed(rec) ? { create: false } : {});
      if (!en) { rowGone = true; return; }
      if (firstWalk && !(Number(en.readAt) > 0)) en.readAt = Number(rec.linkedAt) || 0;   // a first walk: the backlog before the link is read
      if (complete && anchor && anchor !== en.anchor) { en.anchor = anchor; anchorMoved = true; }
      if (complete && !en.walkedAt) en.walkedAt = now();
      if (judged) { en.lane = en.lane || {}; en.lane.firstSeenTotal = (en.lane.firstSeenTotal || 0) + judged; en.lane.firstSeenByPoll = (en.lane.firstSeenByPoll || 0) + missed; }
      if (lastAt && (!en.lastAt || lastAt > en.lastAt)) en.lastAt = lastAt;
      // the group list's LAST LINE (§22): cached beside `lastAt`, re-derivable from the log
      if (typeof lastText === 'string' && lastTextAt >= (Number(en.lastAt) || 0)) en.lastText = lastTextOf(lastText);
      // DERIVED, never a stored fact (§5 invariant 7): cached for render speed
      // and re-derived from the log on every mark-read. Maintained on APPEND
      // (2026-09-26): re-reading up to 8 000 records per ingest was a pass's
      // largest synchronous cost at 873 conversations.
      // lane channel-self-unread: the owner's OWN message adds 0 and moves `readAt` to its instant (FO.readAdvance)
      if (freshRecs.length) countFresh(rec, convId, en, freshRecs);
      if (freshRecs.length) en.authors = mergeAuthors(en.authors, freshRecs);
      if (freshRecs.length) en.authors = Av.stampSelf(en.authors, selfIdOf(rec));   // lane channels-list-polish: the account's id, at index time
      // R3 (§23): the newest message the OWNER wrote here (`author.isSelf` — a reply from the vendor's own app
      // counts as much as one from our composer): one of the facts the first screen's attention list reads
      if (freshRecs.length) { const sa = selfAtOf(freshRecs); if (sa > (Number(en.selfAt) || 0)) en.selfAt = sa; }
      // The label is the RESOLVED lane — the one that just carried this
      // batch — never `caps.receive` (r3).
      en.lane = { ...en.lane, via: lane.via };
      // This pass FETCHED (a poll or a scan read), whatever lane the resolver
      // names for the row; `lastPushAt` is stamped by the push path alone.
      // design 011 lane 2: the instants are STAMPS (the store's side file) — a pass that brought nothing leaves the row's
      // bytes as they were, and the index is not written
      store.stamps.set(en.key, { [lane.via === 'scan' ? 'lastScanAt' : 'lastPollAt']: now(), ...(complete ? { walkStartedAt } : {}) });
      if (en.lane.lastError) delete en.lane.lastError;
      // lane lark-search-poll: a COMPLETE walk that started after the feed saw the message clears its owed mark (in the
      // SAME index update that stamps the walk); an incomplete one, a refusal or a cut leaves it owed
      if (complete) { if (en.feedOwedAt && Feed.owedSatisfied(en.feedOwedAt, walkStartedAt, { skewMs: 0 })) delete en.feedOwedAt; }
      // B-574d (主开发 r5834 (1)): the trim's synced rewrite takes the store's ONE pace (hub-wide, at most one a second): put off, it stays
      // OWED — its stamp is not written, so the next pass that appends asks again (a catch-up after a long stop never makes K in a row)
      if (appended && (!en.trimmedAt || now() - en.trimmedAt >= TRIM_EVERY_MS) && (typeof store.rewriteTake !== 'function' || store.rewriteTake())) { en.trimmedAt = now(); trimNow = true; }
      if ('tracked' in en) delete en.tracked;
      readAt = Number(en.readAt) || 0;
    });
    if (rowGone) return { appended, duplicates, anchorMoved: false, complete, judged, missed, readAt: 0, why: 'the row left the index during its walk' };
    if (judged) await checkDemotion(rec);
    // P2: THE FUNNEL (§6.1) — after the records are durable, the SAME
    // matcher, the SAME wake decision, whatever lane fetched them. A poll or
    // scan pass is already a batch, so its hits are one wake with no window.
    // A FIRST ingest's backlog (records from before the account was linked)
    // is NOT news: it never wakes anybody.
    // lane lark-search-poll (§3.4): a FEED-BORN conversation's first walk reads its news line (`newsSince` — the causing
    // message is news, the older page read; a catch-up birth's backlog wakes nobody); every other row as before
    const newsLine = Math.max(Number(rec.linkedAt) || 0, Number(before.newsSince) || 0);
    const news = firstWalk ? freshRecs.filter((r) => Number(r.at) > newsLine) : freshRecs;
    if (news.length) track(onFresh(rec, convId, news, { lane, origin }));
    // the change feed's COVERAGE MEASUREMENT: what this fetch appended, judged against what the feed saw (§2.8)
    if (freshRecs.length) { try { feedSample(rec, e, freshRecs); } catch (err) { log.warn(`[channels] ${rec.id}: the change feed's measurement failed: ${(err && err.message) || err}`); } }
    // 3. the flush is COALESCED by the store (dirty + debounce + interval +
    //    SIGINT/SIGTERM), never once per change.
    // RETENTION runs where the growth happens — after a pass that actually
    // appended, on the ONE conversation that grew, at most every
    // TRIM_EVERY_MS (it rewrites the log). The bounds and the 7-day floor are
    // the store's; whether they apply is channels.retention's (row B-5ab4 unit 2b:
    // «keep», the default, keeps every message — retentionOpts).
    if (trimNow) { try { await store.trimAsync(rec.id, convId, retentionOpts()); } catch (err) { console.warn('[channels] trim failed:', err && err.message); } }   // B-0248 row 8: its read off the loop; row B-5ab4 unit 2b: the setting read at each trim
    // lane channels-list-polish: the account's own id resolved once (a sign-in that never named it), and this
    // conversation's authors handed to the people warm-up (the adapter's bounds; never awaited by the pass)
    // r3279 (1), r3188 (i) WITHDRAWN: asked while the people memo is held too, as the release did — ONE vendor call (the adapter's own
    // pacing), never repeated once it answers; it writes nothing while held (the adapter's save returns, the store refuses) and the
    // vendor's id stands at the lift. Without it a held memo kept the id unknown for the whole hold: the person's own sends judged and
    // fanned out to the watchers as news (a billed turn nobody typed)
    if (typeof e.adapter.resolveSelf === 'function' && !selfIdOf(rec)) await e.adapter.resolveSelf().catch((err) => { if (err && err.code === 'rate-limited') throw err; });
    if (selfSettle.has(rec.id) && selfIdOf(rec)) settleSelf(rec.id).catch((err) => log.warn(`[channels] ${rec.id}: the rows indexed while its own id was unknown were not settled: ${(err && err.message) || err}`));   // r3279 (2): the id known now
    if (typeof e.adapter.warmPeople === 'function') {
      const en0 = store.index.live()[`${rec.id}/${convId}`];
      const ids = (en0 && Array.isArray(en0.authors) ? en0.authors : []).filter((a) => a && a.id && !a.isSelf && !a.isBot).map((a) => String(a.id));
      if (ids.length) e.adapter.warmPeople(ids).then((r) => namesFact(rec, r)).catch((err) => { if (!e.peopleWarmSaid) { e.peopleWarmSaid = true; log.warn(`[channels] ${rec.id}: the people warm-up stopped (${(err && err.message) || err})`); } });
    }
    return { appended, duplicates, anchorMoved, complete, judged, missed, readAt };
  }
  /** The newest instant among records the OWNER wrote (`author.isSelf` / the resolved `selfId` — FO.selfRead), 0 when none (R3 §23). */
  function selfAtOf(recs, selfId = null) {
    let t = 0;
    for (const r of recs || []) if (r && FO.selfRead(r, selfId) && Number(r.at) > t) t = Number(r.at);
    return t;
  }
  /** lane channel-self-unread: the log's records past `sinceAt` that are UNREAD — the re-derivation (invariant 7)
   *  without the owner's own (FO.selfRead: read by construction). */
  function unreadSince(adapterId, convId, sinceAt) {
    const self = selfIdOf({ id: adapterId });
    return store.countSince(adapterId, convId, sinceAt, (r) => !FO.selfRead(r, self) && !FO.systemRead(r));   // lane lark-system-records: a notice is read by construction
  }
  /** int229 (channel-self-unread × notify-rules-r2): "is this stored record the account's OWN message" as the watch asks it
   *  (FO.selfRead over the resolved id) — for the families: the Notify… preview never offers a match that never wakes. */
  function ownRecordOf(rec) { const self = selfIdOf(rec); return (r) => FO.selfRead(r, self); }
  /** lane channel-self-unread (userW inc-muxekkry-clfb): a batch into the row's count, at EVERY append site —
   *  FO.readAdvance: the owner's newest message moves `readAt` to its instant and the row is re-derived past it
   *  (older unread before it are read now); otherwise the batch's OTHER records past `readAt` add. */
  /** lane lark-system-records: a record that names NO author and is not a system notice is a vendor bug — the window and the hand-over
   *  print "(no sender)" (never "unknown"); logged once per conversation per hour (bounded, never per record). */
  const noSenderAt = new Map();
  function noteNoSender(rec, convId, fresh) {
    const n = (fresh || []).filter((r) => r && !FO.systemRead(r) && !(r.author && (r.author.id || r.author.name))).length;
    if (!n) return;
    const key = `${rec.id}/${convId}`, t = now();
    if (t - (noSenderAt.get(key) || 0) < 3600e3) return;
    noSenderAt.delete(key); noSenderAt.set(key, t);
    while (noSenderAt.size > 512) noSenderAt.delete(noSenderAt.keys().next().value);
    log.warn(`[channels] ${key}: ${n} record(s) name no sender and are not a system notice — shown as (no sender)`);
  }
  // r3188 (b) + (ii): THE OWN ID UNKNOWN — the account's people memo HELD (its read failed): nothing is guessed. A pass's records count as
  // the adapter stated them (an author not marked as the account's own adds to the row, the read mark does not move on it), and the row
  // is NOTED (bounded); at the memo's LIFT the noted rows are SETTLED once, off the loop: their authors stamped with the own id, the read
  // mark moved to the newest own message and the count re-derived past it, the «@ you» instants judged — never left wrong for good
  const selfUnknown = (rec) => !!(rec && store.peopleHeld && store.peopleHeld(rec.id));
  const SELF_SETTLE_MAX = 2000;
  const selfSettle = new Map();   // adapterId → Set(convId) indexed while its own id was unknown (`over`: noted past the bound)
  function noteSelfUnknown(rec, convId) {
    let s = selfSettle.get(rec.id);
    if (!s) {
      s = new Set(); s.over = 0; selfSettle.set(rec.id, s);
      // r3279 (3): the hook removes itself once it fired (a lift is once a hold); a settle with no id yet keeps the set (r3279 (2))
      if (store.onPeopleLift) { const off = store.onPeopleLift(rec.id, () => { off(); settleSelf(rec.id).catch((err) => log.warn(`[channels] ${rec.id}: the rows indexed while its own id was unknown were not settled: ${(err && err.message) || err}`)); }); }
    }
    if (s.size < SELF_SETTLE_MAX) s.add(String(convId)); else if (!s.has(String(convId))) s.over++;
  }
  async function settleSelf(adapterId) {
    const s = selfSettle.get(adapterId);
    if (!s || !s.size) { selfSettle.delete(adapterId); return 0; }
    const rec = adapterRecords().adapters.find((r) => r && r.id === adapterId);
    if (!rec) { selfSettle.delete(adapterId); return 0; }   // line 743's should: a removed account — nothing to settle, its noted rows dropped
    const self = selfIdOf(rec);
    if (!self) return 0;   // r3279 (2): no own id yet — the noted rows are KEPT, settled when a pass learns it
    selfSettle.delete(adapterId);
    let n = 0, cut = 0;
    for (const convId of s) {
      if (engineCtx.stopped) break;
      let recs = [];
      try { const t = await store.readTailAsync(adapterId, convId, { limit: 200 }); recs = (t && t.records) || []; if (t && !t.whole && recs.length >= 200) cut++; } catch { continue; }
      await store.index.update(() => {
        const en = store.index.entry(adapterId, convId, { create: false });
        if (!en) return;
        if (Array.isArray(en.authors)) en.authors = Av.stampSelf(en.authors, self);
        const t = selfAtOf(recs, self);
        if (t > (Number(en.readAt) || 0)) { en.readAt = t; en.unread = unreadSince(adapterId, convId, t); }
        const ay = FO.keepAtYou(en.atYouAts, recs, self);
        if (ay.length) { en.atYouAts = ay; en.atYouLast = atYouLastOf(en.atYouLast, recs, self); }
      });
      n++;
    }
    if (n) { log.log(`[channels] ${adapterId}: its own id known again — ${n} conversation(s) indexed meanwhile settled with it`); try { notify([...s].map((c) => `${adapterId}/${c}`)); } catch { } }
    // r3279 (4): what the settle does NOT reach, said once: the conversations past the bound and the own messages older than a
    // conversation's last 200 records (their rows heal at the next own send there, or a mark-read)
    if (s.over || cut) log.warn(`[channels] ${adapterId}: the rows indexed while its own id was unknown were settled, but not all — ${s.over ? `${s.over} conversation(s) past the bound of ${SELF_SETTLE_MAX}` : ''}${s.over && cut ? '; ' : ''}${cut ? `${cut} conversation(s) with more than their last 200 records since` : ''}: those heal at the next own send there, or a mark-read`);
    return n;
  }
  function countFresh(rec, convId, en, fresh) {
    noteNoSender(rec, convId, fresh);   // lane lark-system-records
    if (!selfIdOf(rec) && selfUnknown(rec)) noteSelfUnknown(rec, convId);   // r3188: settled at the memo's lift
    const ra = FO.readAdvance(en.readAt, fresh, selfIdOf(rec));
    if (ra.moved) { en.readAt = ra.readAt; en.unread = unreadSince(rec.id, convId, ra.readAt); }
    else en.unread = (Number(en.unread) || 0) + ra.unread;
    // lane attention-rule-at-you: the instants of the records that @ the owner (FO.keepAtYou; the row counts them past readAt)
    const ay = FO.keepAtYou(en.atYouAts, fresh, selfIdOf(rec));
    if (ay.length) { en.atYouAts = ay; en.atYouLast = atYouLastOf(en.atYouLast, fresh, selfIdOf(rec)); }
  }
  /** The distinct authors seen in a conversation, newest first, bounded —
   *  the facts a pattern's `participant` / `from-address` rules match. */
  // lane channels-list-polish: an author keeps `isSelf` / `isBot` (a direct chat's peer is told by them), an EMPTY name
  // is filled by another sighting of the same id, and the account's own id (`self`, resolved) is stamped at index time
  function mergeAuthors(prev, recs, self = null) {
    const out = [];
    const seen = new Map();
    const add = (a) => {
      if (!a) return;
      const id = String(a.id || ''); const name = peerName(String(a.name || ''), 200) || ''; const k = id || name;
      if (!k) return;
      const had = seen.get(k);
      if (had) { if (!had.name && name) had.name = name; return; }
      const x = { id, name, ...(a.isSelf ? { isSelf: true } : {}), ...(a.isBot ? { isBot: true } : {}) };
      seen.set(k, x); out.push(x);
    };
    for (const r of [...recs].sort((x, y) => (Number(y.at) || 0) - (Number(x.at) || 0))) add(r.author);
    for (const a of Array.isArray(prev) ? prev : []) add(a);
    return Av.stampSelf(out.slice(0, AUTHORS_MAX), self);
  }

  // ── the panel's digest + the ONE broadcast ───────────────────────────────
  /**
   * What `GET /api/channels` serves and what every `channels-updated` carries:
   * adapters, conversations, their RESOLVED convCaps and their freshness
   * claim. NEVER message bodies (§10.2).
   *
   * AND NEVER A HUMAN SENTENCE (r2). `freshnessClaim` / `identityWarning`
   * return STRUCTURE and the client composes the words, because this payload
   * is broadcast to every client at once while the language is per DEVICE —
   * so a sentence built here is English for everybody by construction.
   */
  /**
   * DESIGN 008 (B-3cf8, userW 2026-10-02: 「第一次打开channel还是会卡几秒」 — measured on the pod: 77 538 430 bytes,
   * 1.49 s to first byte, ≈ 50 000 conversations). Without `keys` the digest is a SCOPE, never every row:
   *   'first'    (the route's default AND every non-partial broadcast) — the adapters, the counts, the totals and
   *              `conversations` = the ATTENTION rows (at most FO.ATTENTION_MAX, newest first; `attention:
   *              {total, cut}`) + each account's newest FO.HEAD_ROWS listed rows (`heads: {[adapterId]: [keys]}`,
   *              each row once) — built by `firstRead`: one pass, a rowView only for a candidate or a head;
   *   'accounts' everything but the rows (the window's Re-authorize reads);
   *   'totals'   `{unreadTotal, awaitingTotal, needsMe, signin, at}` (the rail badge reads `needsMe` — lane attention-predicate-shared — and
   *              `signin`, the dead sign-ins — lane channel-reauth-visible).
   * `keys` = the partial broadcast's changed rows, unchanged. Every other row is read by key from `rows()`
   * (GET /api/channels/rows).
   */
  function digest(...args) { return attention.walk(() => digestWalk(...args)); }   // B-dfa4 U1: ONE walk — the judge's switch and threshold are read once inside it (attention.walk)
  function digestWalk({ keys = null, scope = 'first' } = {}) {
    const t = now();
    if (!keys && scope === 'totals') return { ...totalsNow(t), scope: 'totals', at: t, paused: indexHeld() ? pausedFacts() : null };   // B-f276 1b (word 8): the rail's badge scope says paused too — never «nothing needs you» over a list nobody read
    const recs = adapterRecords();
    const liveIx = store.index.live();
    const adapters = recs.adapters.map((rec) => adapterView(rec, t));
    // The kinds a user may still CONNECT (one record per kind in v1), each
    // with the credential facts the wizard's three copy paths need.
    const have = new Set(recs.adapters.map((r) => r.kind));
    const available = REAL_ADAPTERS.filter((m) => !have.has(m.kind)).map((m) => ({ kind: m.kind, label: m.label || m.kind, integration: m.integration || null, credential: credentialFacts(m.integration), credentials: offeredCredentials(m.integration), credentialDefault: defaultCredentialKey(m.integration), receive: m.caps.receive, sendAs: m.caps.sendAs }));
    const byId = new Map(recs.adapters.map((r) => [r.id, r]));
    const ctx = viewCtx(t);
    let conversations = null, first = null;
    if (keys) {
      conversations = keys.map((k) => liveIx[k]).filter(Boolean).map((en) => { const rec = byId.get(en.adapterId); return rec ? rowView(rec, en, ctx) : null; }).filter(Boolean);
      conversations.sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
    } else if (scope !== 'accounts') { first = firstRead(byId, liveIx, ctx); conversations = first.conversations; }
    if (keys) attnPatch(keys, conversations, liveIx, byId, t);   // lane attention-predicate-shared: the kept attention rows the broadcast names
    if (conversations) attention.note(conversations);   // lane decision-attention: the judge never holds a read up — it queues
    // THE TOTALS are over EVERY conversation, partial or not (the rail badge
    // reads them off each broadcast) — KEPT, not re-summed (B-f32b): a partial
    // broadcast re-reads the rows touched since the last one; the kept facts re-sum on a whole-map touch or a minute
    // without one (design 008: a first read no longer forces a re-sum — it is no longer a walk of every row)
    const unreadTotal = unreadTotalOf(liveIx, byId, false);
    let awaitingTotal = 0;
    for (const n of ctx.outbox.values()) awaitingTotal += n.awaiting;
    // r4: EVERY connectable type (N accounts per type) with what the
    // type-first account dialog needs — `available` above keeps its P1a shape
    // for the pre-r4 panel.
    const kinds = REAL_ADAPTERS.map((m) => kindView(m));
    return {
      adapters, available, kinds,
      ...(conversations ? { conversations } : {}),
      ...(first ? { heads: first.heads, attention: first.attention } : {}),
      scope: keys ? 'partial' : scope === 'accounts' ? 'accounts' : 'first',
      partial: !!keys,
      unreadTotal, awaitingTotal,
      // lane attention-predicate-shared (decision 7): THE CHANNELS BADGE — the conversations in bands 1–4 (kept, never a walk)
      needsMe: attnCount(t),
      // design 008: the header's numbers from the KEPT facts (F7) — every listed row of an account that exists
      // (`all` leaves the built-in watcher out, as the first screen does), on every broadcast, never a walk
      counts: countsOf(recs.adapters),
      // r3: a store file set aside (or BLOCKED) at boot, on the FIRST SCREEN —
      // the For-you item alone left a real instance's vanished accounts
      // unexplained in the panel
      paused: indexHeld() ? pausedFacts() : null,   // B-f276 A3 (r566 #8): the first screen is never an empty inbox as the truth
      quarantined: (store.quarantined || []).map(({ file, to, why, kind, at, blocked, held, lifts, readsAt, readsAs, loadedAt, done }) => ({ file, to: to || null, why, kind: kind || null, at, blocked: !!blocked, held: !!held, lifts: lifts || null, readsAt: readsAt || null, readsAs: readsAs || null, loadedAt: loadedAt || null, done: !!done })),   // B-f276: a HELD file and what lifts it
      purgeLeft: store.pendingList ? store.pendingList() : [],   // r2943 (B-92fc, L1): what is left of a removed account — the panel's line and its «Try again»
      judging: attention.on(),   // lane decision-attention: the LLM plugin judges the first screen (the account ⋯ "never judge" row)
      at: t,
    };
  }
  /** design 008: the first screen's numbers — `all` = the listed rows of every account the first screen lists (not
   *  the built-in watcher), `byAdapter` = each account's listed rows: the kept facts, the old loops' numbers (V4). */
  /** lane webhook-l1-server: does the first screen / the lists count this account — the module's DECLARED `listed` (the
   *  agents watcher declares false; every vendor and the webhook adapter are listed). */
  function listedAccount(rec) { try { return registry.get(rec.kind).listed !== false; } catch { return true; } }
  /** lane webhook-l1-server: THE PER-PATH WAKE BUDGET's verdict — `{ok:true}` when the conversation declares none, else
   *  the wakes of the last hour (every watcher's ledger rows) against `options.wakesPerHour`. The words: "path <slug> used
   *  N / M wakes this hour (woke <session> on <account>)". */
  /** the session a wake row reached, as its row names it (its name, else its conversation id) */
  const wokeLabel = (row) => String((row && (row.name || row.cid)) || 'a session');
  /** verify r1 #17 (int248 r2): the ONE fact line a wake block carries under a record's text — the facts the adapter DECLARES
   *  (`wakeFactKeys`: a webhook path's sender + declared fields), through the agent's fact words; null when it declares none. */
  function wakeFactLineOf(rec) {
    let keys = [];
    try { const ad = adapterFor(rec); keys = ad && ad.adapter && Array.isArray(ad.adapter.wakeFactKeys) ? ad.adapter.wakeFactKeys : []; } catch { keys = []; }
    return keys.length ? (r) => (r && Array.isArray(r.facts) ? Facts.agentFactLines(r.facts.filter((f) => f && keys.includes(f.k))) : '') : null;
  }
  function pathBudgetVerdict(rec, convId, en, t) {
    const lim = Math.floor(Number(en && en.options && en.options.wakesPerHour));
    if (!(lim > 0)) return { ok: true };
    const rows = (en.stats && Array.isArray(en.stats.wakes) ? en.stats.wakes : []).filter((x) => x && x.ok !== false && Number(x.at) > t - 3600e3 && Number(x.at) <= t);
    if (rows.length < lim) return { ok: true, used: rows.length, lim };
    const last = rows[rows.length - 1] || {};
    let acct = null; try { acct = typeof deps.accountOfSession === 'function' && last.cid ? deps.accountOfSession(String(last.cid)) : null; } catch { acct = null; }
    const who = wokeLabel(last);
    return { ok: false, used: rows.length, lim, why: `path ${convId} used ${rows.length} / ${lim} wakes this hour (woke ${String(who).slice(0, 80)}${acct ? ` on ${String(acct).slice(0, 80)}` : ''})` };
  }
  function countsOf(adapters) {
    const by = rowFactsNow();
    const out = { all: 0, byAdapter: {} };
    for (const rec of adapters) { const n = (by.get(rec.id) || {}).conversations || 0; out.byAdapter[rec.id] = n; if (listedAccount(rec)) out.all += n; }
    return out;
  }
  /** The rail badge's two numbers, nothing else (`?scope=totals`). */
  function totalsNow(t = now()) {
    const recs = adapterRecords();
    const byId = new Map(recs.adapters.map((r) => [r.id, r]));
    let awaitingTotal = 0;
    for (const p of Object.values(store.outbox.live().proposals || {})) if (p && p.key && p.state === 'awaiting-approval') awaitingTotal++;
    return { unreadTotal: unreadTotalOf(store.index.live(), byId, false), awaitingTotal, needsMe: attnCount(t), signin: signinList(recs.adapters), at: t };
  }
  /** lane channel-reauth-visible: the accounts whose sign-in is dead — what the rail's red badge counts and names. */
  function signinList(adapters) {
    const out = [];
    for (const rec of adapters) {
      if (!rec || !rec.signinDead || rec.enabled === false || !listedAccount(rec)) continue;
      const v = caps.signinView(rec, { running: !!(flows.runningFor(rec.id) || {}).running });
      out.push({ id: rec.id, label: rec.label || rec.id, user: (rec.auth && rec.auth.user) || null, ...v });
    }
    return out;
  }
  // lane attention-predicate-shared (design q-044 decision 7 — the owner accepted it 2026-10-19): THE CHANNELS BADGE COUNTS WHAT
  // NEEDS THE OWNER — the conversations the attention list puts in bands 1–4 (src/attention-model.js `needsMe` over
  // src/channel-focus.js `attentionRowOf`: the panel's 「需要我」, the same functions; the owner's rule switches, band
  // switches and cap read here through their ONE readers), never unread + awaiting. KEPT like the row facts (B-f32b: never a
  // walk per broadcast): every first read re-derives the tagged rows it walks anyway, a partial broadcast the keys it names;
  // a count re-asks only a kept row past its clock edge (`until` — a direct chat's 24 h) and every kept row when a switch
  // or the cap changed. A count before any first read walks the candidates once.
  const attnKept = { rows: null, sig: '' };   // rows: Map<key, attention row | null (a tagged row that is 「相关」)>
  function attnPolicies() {
    const rules = FO.attentionPolicy((k) => serverSetting(k));
    const bands = A.settingsPolicy((k) => serverSetting(k));
    return { rules, bands, sig: JSON.stringify([rules.rules, rules.judge, bands.cap, [...bands.off]]) };
  }
  /** A first read's tagged views ⇒ the kept rows, whole (a row it did not tag left the list). */
  function attnFromFirst(views, t) {
    const pol = attnPolicies();
    attnKept.rows = new Map(views.map((v) => [v.key, FO.attentionRowOf(v, t, pol.rules)]));
    attnKept.sig = pol.sig;
  }
  /** Re-derive `keys` from the live index (a key gone, unlisted or no longer tagged leaves). `views` = rowViews in hand. */
  function attnRederive(keys, t, { views = null, liveIx = store.index.live(), byId = null } = {}) {
    const pol = attnPolicies();
    const ids = byId || new Map(adapterRecords().adapters.map((r) => [r.id, r]));
    const have = new Map((views || []).map((v) => [v.key, v]));
    let ctx = null;
    for (const k of keys) {
      const en = liveIx[k], rec = en && ids.get(en.adapterId);
      if (!rec || en.unlistedAt || !listedAccount(rec)) { attnKept.rows.delete(k); continue; }
      let v = have.get(k);
      if (!v) { if (!ctx) ctx = viewCtx(t); v = rowView(rec, en, ctx); }
      if (v && FO.statusTag(v, t)) attnKept.rows.set(k, FO.attentionRowOf(v, t, pol.rules)); else attnKept.rows.delete(k);
    }
    return pol;
  }
  /** A partial broadcast's keys (its rowViews in hand). */
  function attnPatch(keys, views, liveIx, byId, t) {
    if (!attnKept.rows || attnPolicies().sig !== attnKept.sig) return;   // never read / a switch moved: the next count re-derives
    attnRederive(keys, t, { views, liveIx, byId });
  }
  /** THE BADGE'S NUMBER (`needsMe`): the kept conversations in bands 1–4 under the owner's switches. */
  function attnCount(t = now()) {   // B-dfa4: reached only inside digest's walk (digest, totalsNow) — test-decision-attention ⑬'s census holds it
    try {
      if (!attnKept.rows) {
        const recs = adapterRecords(), byId = new Map(recs.adapters.map((r) => [r.id, r])), liveIx = store.index.live(), ctx = viewCtx(t);
        const views = [];
        for (const k in liveIx) {
          const en = liveIx[k], rec = en && byId.get(en.adapterId);
          if (!rec || en.unlistedAt || !listedAccount(rec) || !FO.candidateOf(en, ctx.outbox.get(en.key), t, attention.judgedFor(en, rec))) continue;
          const v = rowView(rec, en, ctx);
          if (FO.statusTag(v, t)) views.push(v);
        }
        attnFromFirst(views, t);
      }
      const sig = attnPolicies().sig;
      const due = [];
      for (const [k, r] of attnKept.rows) if (sig !== attnKept.sig || (r && r.until !== null && r.until <= t)) due.push(k);
      const pol = due.length || sig !== attnKept.sig ? attnRederive(due, t) : attnPolicies();
      attnKept.sig = pol.sig;
      return A.needsMe([...attnKept.rows.values()].filter(Boolean), t, pol.bands).counts.needsMe;
    } catch (err) { log.warn(`[channels] the attention count failed: ${(err && err.message) || err}`); return 0; }
  }
  /** The rowViews the reads built (the scale suite's bound on a first read: ≤ ATTENTION_MAX + HEAD_ROWS per account). */
  const viewStats = { rowViews: 0, firstReads: 0, pages: 0 };
  /**
   * THE FIRST READ (design 008 §2): ONE pass over the live index — each account's listed rows gathered for its
   * newest FO.HEAD_ROWS, and the cheap `FO.candidateOf` test (the raw facts a tag is made of; it may over-include,
   * never miss). Only candidates and heads get a `rowView`; then the REAL predicate (`FO.statusTag`, the panel's own)
   * decides. The attention list is what the first screen lists — a listed row of an account that is not the built-in
   * watcher — at most FO.ATTENTION_MAX, drawn newest first; past it the LEAST urgent (FO.TAG_ORDER), then the oldest,
   * are cut (`attention.cut`, counted).
   */
  // ── B-dfa4 CUT 2: THE FIRST READ KEPT (主开发 2026-11-18; measured: a full digest = ONE walk of every row, 146 ms on a
  // stand-in store of the owner's shape — the panel's open, a broadcast naming nothing). What the walk chose is KEPT and moved
  // by what changes it: (1) every account's listed rows in the first screen's order (FO.pageOrder) — a touched row moves in
  // its account's array (binary search), the heads are their first FO.HEAD_ROWS; (2) the rows whose FACTS make them an
  // attention candidate (FO.candidateOf with no verdict) — re-judged at every read: the kept ones (a clock window only ever
  // closes as time runs, so a candidate the clock ends drops here), the rows touched since, the rows whose outbox counts
  // moved; (3) the judge's own rows (`attention.judgedKeys()`: judgedFor is null for any other) read fresh each time. A
  // whole-map touch or a clock gone back rebuilds by the walk. A row whose key is not its own `key` (only a damaged act line)
  // is re-read every time. The touch signal is read LAZILY at the next read (a row's touch may fire before its write).
  // The answer is the walk's own (firstReadWalk, the gates' definition — test-channel-first-kept holds them equal).
  const firstKept = { built: false, t: -Infinity, facts: new Set(), dirty: new Set(), ob: new Map(), heads: new Map(), at: new Map(), odd: new Set(), stats: { builds: 0, rechecked: 0, merges: 0 } };
  store.index.onTouch((k) => { if (k === null) firstKept.built = false; else if (firstKept.built) firstKept.dirty.add(k); });
  const numOf = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
  const headCmp = (p, q) => (q.a - p.a) || (p.k < q.k ? -1 : p.k > q.k ? 1 : 0) || (p.mk < q.mk ? -1 : p.mk > q.mk ? 1 : 0);
  const headAt = (arr, e) => { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (headCmp(arr[m], e) < 0) lo = m + 1; else hi = m; } return lo; };
  /** B-dfa4 cut 4: a sorted array without the entries in `gone` (a Set of the entries themselves), merged with the sorted
   *  `adds` — ONE pass (O(rows + adds)), never a splice of the whole array per row (each O(rows)). */
  function mergeSorted(arr, adds, cmp, gone = null) {
    const out = [];
    let i = 0, j = 0;
    while (i < arr.length || j < adds.length) {
      if (i < arr.length && gone && gone.has(arr[i])) { i++; continue; }
      if (j >= adds.length || (i < arr.length && cmp(arr[i], adds[j]) <= 0)) out.push(arr[i++]); else out.push(adds[j++]);
    }
    return out;
  }
  const MOVE_ONE = 64;   // B-dfa4 cut 4: this many rows or fewer move one by one (a splice each), as before; more by one merge
  function headMove(mk, en) {
    const fk = firstKept, was = fk.at.get(mk);
    if (was) { const arr = fk.heads.get(was.acct); const i = arr ? headAt(arr, was.e) : -1; if (arr && arr[i] === was.e) arr.splice(i, 1); fk.at.delete(mk); }
    fk.odd.delete(mk);
    if (!en) return;
    if (String(en.key) !== mk) fk.odd.add(mk);
    if (en.unlistedAt) return;   // a null / missing account id is a Map key too: the walk's byId.get finds a record whose id is that
    if (en.adapterId !== null && typeof en.adapterId === 'object') return;   // an object / array: no record can have it (JSON ids are strings, numbers, booleans, null) — never kept
    const acct = en.adapterId, e = { a: numOf(en.lastAt), k: String(en.key), mk };   // the RAW value: grouped as the walk groups (byId.get)
    let arr = fk.heads.get(acct); if (!arr) fk.heads.set(acct, (arr = []));
    arr.splice(headAt(arr, e), 0, e);
    fk.at.set(mk, { acct, e });
  }
  /** B-dfa4 cut 4: MANY rows moved at once in the kept heads — each account's array filtered once and merged with the moved
   *  rows' entries (mergeSorted): the same arrays as headMove row by row (a burst of thousands of touched rows was a
   *  splice of a 89 000-entry array each, in the first read's turn). */
  function headMoveMany(mks, liveIx) {
    if (mks.length <= MOVE_ONE) { for (const mk of mks) headMove(mk, liveIx[mk]); return; }
    const fk = firstKept, gone = new Set(), adds = new Map(), hit = new Set();
    for (const mk of mks) {
      const was = fk.at.get(mk);
      if (was) { gone.add(was.e); hit.add(was.acct); fk.at.delete(mk); }
      fk.odd.delete(mk);
      const en = liveIx[mk];
      if (!en) continue;
      if (String(en.key) !== mk) fk.odd.add(mk);
      if (en.unlistedAt) continue;
      if (en.adapterId !== null && typeof en.adapterId === 'object') continue;   // never kept (headMove's rule)
      const acct = en.adapterId, e = { a: numOf(en.lastAt), k: String(en.key), mk };
      let l = adds.get(acct); if (!l) adds.set(acct, (l = [])); l.push(e); hit.add(acct);
      fk.at.set(mk, { acct, e });
    }
    for (const acct of hit) fk.heads.set(acct, mergeSorted(fk.heads.get(acct) || [], (adds.get(acct) || []).sort(headCmp), headCmp, gone));
    fk.stats.merges++;
  }
  const obFact = (ob) => (ob ? `${ob.awaiting}|${ob.unknown}|${ob.ownSentAt}|${ob.latestAt}` : '');
  /** The keys whose facts may make them a candidate at `ctx.t` — a SUPERSET (each is judged by candidateOf at the read). */
  /** ONE row into the first read's kept facts (the build's, and the warm-up's — B-dfa4 cut 4). */
  function fkPlace(fk, mk, en, ctx, t) {
    if (!en) return;
    if (String(en.key) !== mk) fk.odd.add(mk);
    if (!en.unlistedAt && !(en.adapterId !== null && typeof en.adapterId === 'object')) { const acct = en.adapterId, e = { a: numOf(en.lastAt), k: String(en.key), mk }; let arr = fk.heads.get(acct); if (!arr) fk.heads.set(acct, (arr = [])); arr.push(e); fk.at.set(mk, { acct, e }); }
    if (FO.candidateOf(en, ctx.outbox.get(en.key), t, null)) fk.facts.add(mk);
  }
  function firstFacts(liveIx, ctx) {
    const fk = firstKept, t = ctx.t;
    // rebuilt by the walk: none kept yet / a whole-map touch, the clock gone back (NaN-safe), or a MASS write (a burst of moved
    // rows costs more in its accounts' arrays than one walk — the due index's rule)
    if (!fk.built || !(t >= fk.t) || fk.dirty.size > (fk.at.size >> 3) + 256) {
      fk.facts = new Set(); fk.dirty.clear(); fk.heads = new Map(); fk.at = new Map(); fk.odd = new Set(); fk.ob = new Map();
      for (const mk in liveIx) fkPlace(fk, mk, liveIx[mk], ctx, t);
      for (const arr of fk.heads.values()) arr.sort(headCmp);
      for (const [k, ob] of ctx.outbox) fk.ob.set(k, obFact(ob));
      fk.built = true; fk.stats.builds++;
    } else {
      const again = new Set(fk.facts);
      const moved = [...fk.dirty]; for (const mk of moved) again.add(mk); headMoveMany(moved, liveIx);   // B-dfa4 cut 4: one merge per account's array
      fk.dirty.clear();
      const seen = new Set();   // the outbox's counts that moved (a proposal, a send, an unknown, a prune)
      for (const [k, ob] of ctx.outbox) { seen.add(k); const f = obFact(ob); if (fk.ob.get(k) !== f) { fk.ob.set(k, f); again.add(k); } }
      for (const k of [...fk.ob.keys()]) if (!seen.has(k)) { fk.ob.delete(k); again.add(k); }
      for (const mk of again) { const en = liveIx[mk]; if (en && FO.candidateOf(en, ctx.outbox.get(en.key), t, null)) fk.facts.add(mk); else fk.facts.delete(mk); }
      fk.stats.rechecked += again.size;
    }
    fk.t = t;
    return fk.facts;
  }
  function firstRead(byId, liveIx, ctx) {   // B-dfa4: reached only inside digest's walk — test-decision-attention ⑬'s census holds it
    const t = ctx.t;
    viewStats.firstReads++;
    const keys = new Set(firstFacts(liveIx, ctx));
    for (const k of attention.judgedKeys()) keys.add(k);   // the judge's rows (a verdict or a label: judgedFor is null without one)
    for (const mk of firstKept.odd) keys.add(mk);
    const cands = [];
    for (const k of keys) {
      const en = liveIx[k];
      const rec = en && byId.get(en.adapterId);
      if (!rec || en.unlistedAt) continue;
      if (listedAccount(rec) && FO.candidateOf(en, ctx.outbox.get(en.key), t, attention.judgedFor(en, rec))) cands.push(en);
    }
    const heads = new Map();
    // the walk's own grouping, held at the read: the RAW account value, compared as byId.get compares it (a damaged row whose
    // account id is not a string but SPELLS an account's id is dropped by the walk — so here; a row the touch has not moved yet
    // is never drawn under the wrong account)
    for (const id of byId.keys()) { const arr = firstKept.heads.get(id) || []; const out = []; for (const e of arr) { if (out.length >= FO.HEAD_ROWS) break; const en = liveIx[e.mk]; if (en && !en.unlistedAt && en.adapterId === id) out.push(en); } heads.set(id, out); }
    return firstReadOf(byId, ctx, cands, heads, true);
  }
  /** THE WALK — the first read's DEFINITION (every row, every call): the gates hold the kept read to it (firstReadParity). */
  function firstReadWalk(byId, liveIx, ctx) {
    const t = ctx.t;
    const listed = new Map();   // adapterId → its listed entries (the heads are chosen per account)
    const cands = [];
    for (const k in liveIx) {
      const en = liveIx[k];
      const rec = en && byId.get(en.adapterId);
      if (!rec || en.unlistedAt) continue;
      let l = listed.get(en.adapterId);
      if (!l) { l = []; listed.set(en.adapterId, l); }
      l.push(en);
      if (listedAccount(rec) && FO.candidateOf(en, ctx.outbox.get(en.key), t, attention.judgedFor(en, rec))) cands.push(en);
    }
    const heads = new Map();
    for (const id of byId.keys()) heads.set(id, FO.selectPage(listed.get(id) || [], { limit: FO.HEAD_ROWS }).items);
    return firstReadOf(byId, ctx, cands, heads, false);
  }
  /** The first screen from its candidates and each account's head rows (the walk's and the kept read's common half). */
  function firstReadOf(byId, ctx, cands, headRows, attn) {
    const t = ctx.t;
    const views = new Map();
    const viewOf = (en) => { let v = views.get(en.key); if (!v) { v = rowView(byId.get(en.adapterId), en, ctx); views.set(en.key, v); } return v; };
    const tagged = [];
    for (const en of cands) { const v = viewOf(en); const tag = FO.statusTag(v, t); if (tag) tagged.push({ v, rank: FO.TAG_ORDER.indexOf(tag.code), p: tag.p || 0 }); }
    if (attn) attnFromFirst(tagged.map((x) => x.v), t);   // lane attention-predicate-shared: the Channels badge's kept rows, re-derived by the read it does anyway
    // verify r1 (C): 300 newer "replied" rows used to push an old draft awaiting approval off the first screen — the cut
    // keeps statusTag's own order of urgency first, then the newest
    tagged.sort((a, b) => (a.rank - b.rank) || (b.p - a.p) || FO.pageOrder(a.v, b.v));   // lane decision-attention: judged rows by p
    const out = new Map();
    for (const { v } of tagged.slice(0, FO.ATTENTION_MAX)) out.set(v.key, v);
    const heads = {};
    // EVERY account has a head — an empty one too (a complete list the broadcast's new rows join)
    for (const id of byId.keys()) heads[id] = (headRows.get(id) || []).map((en) => { const v = viewOf(en); out.set(v.key, v); return v.key; });
    // verify r1 (C): `cut` = the tagged rows this answer does NOT carry — a tagged row past the cut that rides as an
    // account's head is on the client's first screen already (the panel draws `held + cut`; it was counted twice)
    let carried = 0;
    for (const x of tagged) if (out.has(x.v.key)) carried++;
    return { conversations: [...out.values()].sort(FO.pageOrder), heads, attention: { total: tagged.length, cut: tagged.length - carried }, cands };   // `cands`: the gates' parity only (digest picks its three fields)
  }
  /**
   * EVERY OTHER ROW, BY KEY (design 008 §2, GET /api/channels/rows): one pass selecting the next `limit` rows after
   * the cursor `before = {lastAt, key}` in FO.pageOrder (no full sort). `view` 'all' = every listed row the first
   * screen lists, 'focus' = the attention rows past the first read's cut; `adapter` narrows to one account (its
   * card — the built-in watcher's too); `q` = the filter box's rule server-side (FO.textMatches over the title a
   * person reads, the account label, the last line; ≤ FO.QUERY_MAX characters); `keys` (≤ FO.PAGE_MAX) reads named
   * rows; `conv` reads a conversation id across accounts (a chat card's link). `limit` 1…FO.PAGE_MAX, default
   * FO.PAGE_ROWS. Answers `{ok, rows, next, total}` or a refusal by name.
   */
  function rows(...args) { return attention.walk(() => rowsWalk(...args)); }   // B-dfa4 U1: one walk (attention.walk)
  function rowsWalk({ view = 'all', adapter = null, q = '', before = null, limit = FO.PAGE_ROWS, keys = null, conv = null } = {}) {
    const bad = (error) => ({ ok: false, code: 'bad-request', error });
    const t = now();
    const recs = adapterRecords();
    const byId = new Map(recs.adapters.map((r) => [r.id, r]));
    const liveIx = store.index.live();
    const ctx = viewCtx(t);
    const views = new Map();
    const viewOf = (en) => { let v = views.get(en.key); if (!v) { v = rowView(byId.get(en.adapterId), en, ctx); views.set(en.key, v); } return v; };
    viewStats.pages++;
    if (keys != null) {
      if (!Array.isArray(keys) || keys.length > FO.PAGE_MAX || keys.some((k) => typeof k !== 'string' || !k || k.length > 400)) return bad(`keys must be 1–${FO.PAGE_MAX} conversation keys`);
      const out = [...new Set(keys)].map((k) => liveIx[k]).filter((en) => en && byId.has(en.adapterId)).map(viewOf).sort(FO.pageOrder);
      return { ok: true, rows: out, next: null, total: out.length };
    }
    if (conv != null) {
      if (typeof conv !== 'string' || !conv || conv.length > 400) return bad('conv must be a conversation id (1–400 characters)');
      const out = [];
      for (const k in liveIx) { const en = liveIx[k]; if (en && en.id === conv && byId.has(en.adapterId)) out.push(en); }
      const page = FO.selectPage(out, { limit: FO.PAGE_MAX });
      return { ok: true, rows: page.items.map(viewOf), next: null, total: page.total };
    }
    if (view !== 'all' && view !== 'focus') return bad('view must be all or focus');
    const n = limit == null || limit === '' ? FO.PAGE_ROWS : Number(limit);
    if (!Number.isInteger(n) || n < 1 || n > FO.PAGE_MAX) return bad(`limit must be a whole number 1–${FO.PAGE_MAX}`);
    const s = FO.queryOf(q);
    if (s === null) return bad(`q is at most ${FO.QUERY_MAX} characters`);
    if (adapter != null && adapter !== '' && !byId.has(String(adapter))) return { ok: false, code: 'not-found', error: 'no such account' };
    const only = adapter != null && adapter !== '' ? String(adapter) : null;
    if (before != null && (typeof before !== 'object' || !Number.isFinite(Number(before.lastAt)) || typeof before.key !== 'string')) return bad('before must be a cursor {lastAt, key}');
    // THE QUERY'S CHEAP HALF: the name a person reads is the ladder's (it only ever drops or re-joins pieces of the raw
    // title, participants and author names) OR a person's profile name that N2 draws in place of the vendor's (lane
    // channel-names-readable: "Mira (Marketing)" for a vendor name "Dorn" — the nickname / English name / job title /
    // department, channel-authors ALT_KEYS, on the stored author or in the account's people memo by id). So every
    // letter/digit run of a query a name holds is in one of those raw strings. A row none of whose raw strings hold every
    // run cannot match by a name; only the rest pay for the ladder.
    const runs = s ? (s.match(/[\p{L}\p{N}]+/gu) || []) : [];
    const low = (x) => (x ? String(x).toLowerCase() : '');
    const bare = (x) => (x ? String(x).replace(HIDDEN_RE, '').toLowerCase() : '');
    const labelHit = new Map();
    const nameCould = (en) => {
      // verify r1 (S): a row WITHOUT a name of its own is named by its participants / authors, and the ladder's doors
      // (peerName, oneLine) DROP a hidden character inside a word there (a zero-width space in "Bo b" reads "Bob") — so
      // for those rows the raw side drops them too (over-including is safe, missing is not); a named row's title is
      // shown as stored (cleanSubject keeps every letter) and pays nothing more
      const named = typeof en.title === 'string' && en.title.length > 0 && en.title !== en.id && en.title !== en.vendorId;
      const side = named ? low : bare;
      const src = [low(en.title), side(en.participants), low(en.id)];
      if (Array.isArray(en.authors)) for (const a of en.authors) if (a && a.name) src.push(side(a.name));
      src.push(...altNamesOf(en));
      return runs.every((r) => src.some((x) => x.includes(r)));
    };
    // the names a person reads off a profile: the authors' `alt` values (the stored author's, else the people memo's by
    // id — personView's rule), the account's own id never (a query by the owner's own nickname is no conversation's
    // name); the memo and the own id read ONCE per account per call
    const peopleOf = new Map();
    const altNamesOf = (en) => {
      if (!Array.isArray(en.authors) || !en.authors.length) return [];
      let pm = peopleOf.get(en.adapterId);
      if (!pm) {
        const rec = byId.get(en.adapterId);
        let people = {};
        try { people = (rec && store.peopleRead(rec.id).people) || {}; } catch { people = {}; }
        pm = { self: rec ? selfIdOf(rec) : null, people };
        peopleOf.set(en.adapterId, pm);
      }
      const out = [];
      for (const a of en.authors) {
        if (!a || !a.id || a.isSelf || (pm.self && String(a.id) === pm.self)) continue;
        const p = pm.people[String(a.id)];
        const alt = a.alt && typeof a.alt === 'object' ? a.alt : p && p.alt && typeof p.alt === 'object' ? p.alt : null;
        if (alt) for (const k of Authors.ALT_KEYS) if (typeof alt[k] === 'string' && alt[k]) out.push(alt[k].toLowerCase());
      }
      return out;
    };
    const matches = (rec, en) => {
      if (!labelHit.has(rec.id)) labelHit.set(rec.id, FO.textMatches([rec.label || rec.id], s));
      if (labelHit.get(rec.id) || low(en.lastText).includes(s)) return true;
      return (!runs.length || nameCould(en)) && FO.textMatches([humanNameOf(rec, en) || en.id, ...altNamesOf(en)], s);
    };
    const keep = (en) => {
      const rec = byId.get(en.adapterId);
      if (!rec || en.unlistedAt || (only ? en.adapterId !== only : !listedAccount(rec))) return false;
      if (s && !matches(rec, en)) return false;
      return view !== 'focus' || (FO.candidateOf(en, ctx.outbox.get(en.key), t, attention.judgedFor(en, byId.get(en.adapterId))) && !!FO.statusTag(viewOf(en), t));
    };
    const page = FO.selectPage(only ? store.index.rowsOf(only) : Object.values(liveIx), { before, limit: n, keep });   // B-dfa4 cut 1: one account's card reads its own rows (keep() still tests the account)
    return { ok: true, rows: page.items.map(viewOf), next: page.next, total: page.total };
  }
  /** THE KEPT ROW FACTS (B-f32b, lane channel-index-copy): every partial broadcast (a window's watch, its mark-read)
   *  summed `unread` over all 50 274 rows of userW's index, and each account's census walked them all again. A row's
   *  facts that the clock does not move — listed / unlisted, unread, paused, overridden, being read, walked — are kept
   *  per account: the store says which rows an update touched (`index.onTouch`: a key, or null = the whole map) and
   *  only those are re-read. A whole-map touch re-sums every row — the same numbers as the old loops
   *  (test-channels-index-scale ⑥, test-channels-census-pace). lane scheduler-census-index (B-7978): the minute's
   *  re-sum is gone — 100 ms of every minute's pass at 90 298 rows; the door's touch is the one signal, as for the due
   *  and census indexes (test-channel-census holds the kept facts to the walk after every step). */
  const FACTS = ['conversations', 'unread', 'unlisted', 'paused', 'overridden', 'reading', 'walked'];
  const rowKept = { stale: null, rows: new Map(), by: new Map(), at: 0, built: false, resum: null, wholeNext: false };   // stale null = re-sum
  // B-dfa4 (主开发 r5450, hold (ii): 1.6–1.8 s on the owner's hub): A VOID AFTER THE FIRST SUMS IS RE-SUMMED IN SLICES. A whole-map
  // touch voided these sums and the next reader (every digest's account cards: schedulerOf) re-summed EVERY row in its one turn.
  // Now, once the sums were built and on an index of more than WALK.syncRows rows, a void starts the warm-up's own road — walkSliced
  // over a STATED SNAPSHOT of the keys, the file's own slice budget (WALK.sliceMs) — and a reader meanwhile is answered the sums AS
  // THEY STOOD, whole (never zeros, never half a sum, never a wait). THE LANDING (one turn) installs the new sums, re-reads the rows
  // touched since the snapshot by the incremental road, and PUSHES THE RECOMPUTED RESULT ONCE (notify: the adapters and the totals
  // read again). A SECOND WHOLE-MAP TOUCH during the slices RESTARTS the walk over a fresh snapshot — the warm-up's own rule,
  // DIGEST_WARM_RESTARTS times — and then the next reader re-sums whole in its turn (said once): old sums never stand for good.
  // Before the first sums (a start) the release's road is unchanged: the warm-up's slices, else a whole re-sum.
  const rowResumStats = { started: 0, sliced: 0, restarts: 0, gaveUp: 0, slices: 0, maxSliceMs: 0, reread: 0, pushed: 0, told: 0, rowsRead: 0 };   // told: the clients told at a give-up or a throw (r5495 (4))
  store.index.onTouch((k) => {
    if (k === null) { rowKept.stale = null; if (rowKept.resum) rowKept.resum.whole = true; }
    else { if (rowKept.stale) rowKept.stale.add(k); if (rowKept.resum) rowKept.resum.touched.add(k); }
  });
  function rowFacts(en) {
    rowResumStats.rowsRead++;   // B-dfa4 r5450: the rows a turn reads, counted (the re-sum's legs judge a count, never a clock)
    if (!en) return null;
    if (en.unlistedAt) return { a: en.adapterId, unlisted: 1 };
    // the census's own reading of the cadence's override (caps.cadenceFor: 'paused' / a valid refresh = source override)
    const ov = en.refresh && typeof en.refresh === 'object' ? en.refresh.every : null;
    const paused = ov === 'paused';
    const reading = !paused && !(en.lane && en.lane.lastError);
    return { a: en.adapterId, conversations: 1, unread: Number(en.unread) || 0, paused: paused ? 1 : 0, overridden: paused || caps.validRefresh(ov) ? 1 : 0, reading: reading ? 1 : 0, walked: reading && en.walkedAt ? 1 : 0 };
  }
  function addFacts(f, sign, byMap = rowKept.by) {   // B-dfa4 cut 4: `byMap` = the warm-up's own sums
    if (!f) return;
    let tot = byMap.get(f.a);
    if (!tot && sign < 0) return;   // 主开发 r7461: a removed account's sums were dropped — its rows' old facts subtract from nothing (never a negative entry re-made)
    if (!tot) { tot = Object.fromEntries(FACTS.map((k) => [k, 0])); byMap.set(f.a, tot); }
    for (const k of FACTS) if (f[k]) tot[k] += sign * f[k];
  }
  /** Each account's kept facts (`Map<adapterId, {conversations, unread, …}>`), brought up to date. */
  function rowFactsNow(resum = false) {
    const liveIx = store.index.live(), t = now();
    if (resum || !rowKept.stale) {
      // B-dfa4 (r5450, hold (ii)): a void after the first sums — the sums as they stood, the re-sum in slices (rowResumStart)
      if (!resum && rowKept.built && !rowKept.wholeNext && (rowKept.resum || rowResumStart())) return rowKept.by;
      rowKept.wholeNext = false;
      rowKept.rows = new Map(); rowKept.by = new Map(); rowKept.at = t;
      for (const k of Object.keys(liveIx)) { const f = rowFacts(liveIx[k]); if (f) { rowKept.rows.set(k, f); addFacts(f, 1); } }
      rowKept.built = true;
    } else {
      for (const k of rowKept.stale) {
        const was = rowKept.rows.get(k), f = rowFacts(liveIx[k]);
        if (was) addFacts(was, -1);
        if (f) { rowKept.rows.set(k, f); addFacts(f, 1); } else rowKept.rows.delete(k);
      }
    }
    rowKept.stale = new Set();
    return rowKept.by;
  }
  /** B-dfa4 (r5450, hold (ii)): the row facts' re-sum after a void, in slices over a stated snapshot → true while it runs (the
   *  reader is answered the sums as they stood), false for a small index (the reader re-sums whole in its turn, as before). */
  function rowResumStart() {
    if (stopped) return false;
    let n = 0; for (const k in store.index.rows()) if (++n > WALK.syncRows) break;   // a small index: the reader re-sums whole, as before
    if (n <= WALK.syncRows) return false;
    const job = rowKept.resum = { touched: new Set(), whole: false };
    rowResumStats.started++;
    (async () => {
      try {
        for (let attempt = 0; ; attempt++) {
          if (stopped || rowKept.resum !== job) return;
          if (attempt >= DIGEST_WARM_RESTARTS) {   // the road's own bound: then the next reader re-sums whole (never old sums for good)
            rowResumStats.gaveUp++; rowKept.wholeNext = true;
            log.warn(`[channels] the row facts' re-sum was started again ${attempt} times by whole-map writes — the next read re-sums them whole`);
            if (!stopped) { rowResumStats.told++; try { notify([], { full: false }); } catch { } }   // B-dfa4 r5495 (4): the clients told ONCE — a screen never keeps the old sums waiting for another write
            return;
          }
          job.whole = false; job.touched = new Set();   // each attempt walks a fresh snapshot
          const rows = store.index.rows(), keys = Object.keys(rows), t0 = now();
          const rf = new Map(), by = new Map();
          const r = await walkSliced(keys, (k) => { const f = rowFacts(rows[k]); if (f) { rf.set(k, f); addFacts(f, 1, by); } },
            { what: 'row-facts-resum', sliceMs: WALK.sliceMs, onSlice: WALK.onSlice, stats: rowResumStats, alive: () => !stopped && rowKept.resum === job && !job.whole });
          if (!r.done) { if (stopped || rowKept.resum !== job) return; rowResumStats.restarts++; continue; }   // a whole touch: AGAIN
          if (job.whole) { rowResumStats.restarts++; continue; }   // B-dfa4 r5495 (3): a whole touch between the walk's last slice and this landing: AGAIN, never the pre-touch sums
          // THE LANDING, one turn: the new sums installed (unless a reader re-summed whole meanwhile), the rows touched since the
          // snapshot re-read now by the incremental road, the result pushed once
          if (rowKept.stale === null) {
            rowKept.rows = rf; rowKept.by = by; rowKept.at = t0; rowKept.built = true;
            rowKept.stale = new Set(job.touched); rowResumStats.reread += job.touched.size;
          }
          rowKept.resum = null;
          if (rowKept.stale && rowKept.stale.size) rowFactsNow();
          rowResumStats.sliced++;
          if (!stopped) { rowResumStats.pushed++; notify([], { full: false }); }   // THE RECOMPUTED RESULT, ONCE (the cache law)
          return;
        }
      } catch (e) {
        rowKept.wholeNext = true;   // the next reader re-sums whole: never old sums for good
        log.warn('[channels] the row facts\' re-sum failed:', (e && e.message) || e, '— the next read re-sums them whole');
        if (!stopped) { rowResumStats.told++; try { notify([], { full: false }); } catch { } }   // B-dfa4 r5495 (4): told once, as at the give-up
      } finally { if (rowKept.resum === job) rowKept.resum = null; }
    })();
    return true;
  }
  /** THE TOTALS' unread: the kept facts of every listed row of an account that exists (the old loop's rule). */
  function unreadTotalOf(liveIx, byId, resum = false) {
    const by = rowFactsNow(resum);
    let total = 0;
    for (const id of byId.keys()) { const f = by.get(id); if (f) total += f.unread; }
    return total;
  }
  /** Per-digest precomputation: the outbox counts by conversation (ONE walk
   *  over the proposals, never a clone per row) and the tiers. */
  function viewCtx(t = now()) {
    const outbox = new Map();
    for (const p of Object.values(store.outbox.live().proposals || {})) {
      if (!p || !p.key) continue;
      const c = outbox.get(p.key) || { awaiting: 0, unknown: 0, latestAt: null, ownSentAt: 0 };
      if (p.state === 'awaiting-approval') c.awaiting++;
      if (p.state === 'unknown') c.unknown++;
      // R3 (§23): the owner's OWN message that went out from here (a reply the vendor has not echoed back yet)
      if (p.state === 'sent' && p.draftedBy && p.draftedBy.kind === 'user') { const sa = Number((p.result && p.result.at) || p.updatedAt || p.at) || 0; if (sa > c.ownSentAt) c.ownSentAt = sa; }
      const at = p.updatedAt || p.at || null;
      if (at && (!c.latestAt || at > c.latestAt)) c.latestAt = at;
      outbox.set(p.key, c);
    }
    return { t, T: tiers(), outbox };
  }
  /**
   * THE LIST ROW (2026-09-26, slimmed): what the panel's list, the first
   * screen and the row menu read — never message bodies, never the reach
   * rows or the filter (the dialogs fetch the FULL view:
   * `GET /api/channels/:a/:c`). At 873 conversations the old row (~1.2 KB)
   * made every broadcast ~1 MB.
   */
  /** THE TITLE A PERSON READS (§25): a mail thread's subject without the
   *  ticket banner, the `======` rules or a `Re: RE: Fwd:` chain — gated on the
   *  adapter's DECLARED `titleForm`, never its id; the index keeps the vendor's
   *  own string (a filter matches that). */
  /**
   * A CAPABILITY DERIVED FROM A CREDENTIAL IS RE-JUDGED WHEN THE CREDENTIAL
   * CHANGES (inc-muk9jj0j-rel3, 2026-09-27 — the owner: "已经重新授权过 但还是有个
   * 邮件提示没有发送权限"). `convCaps` is cached PER CONVERSATION with its `at`,
   * and a re-authorization used to invalidate none of them: only the threads
   * the next pass happened to visit got a fresh verdict, every other thread of
   * the account kept "sending needs the send permission" indefinitely.
   * `credentialChangedAt(rec)` = the last instant the account's SCOPES changed
   * (`auth.scopesAt`, stamped by the token door) or a consent landed
   * (`lastAuthAt`) — never `auth.updatedAt`, which every hourly refresh moves.
   */
  function credentialChangedAt(rec) { return caps.credentialChangedAt(rec); }   // ONE spelling (channel-caps) — feedState reads it too
  /** A conversation's convCaps AS OF THE ACCOUNT'S CURRENT CREDENTIAL: a verdict
   *  judged after the last change is itself; an older one is RE-JUDGED — its send
   *  half recomputed from the held scopes when the adapter declares the PURE rule
   *  (`sendCapsOf`, no vendor request) and its read half was verified, else marked
   *  STALE (`at: 0` ⇒ `convCapsState` says `stale`, the window's open re-asks the
   *  vendor, the next pass recomputes). Every reader of `en.convCaps` goes through
   *  here (the views AND the send decisions), so a verdict cannot be fresh on one
   *  surface and stale on another. */
  function effectiveConvCaps(rec, en) {
    const cc = en && en.convCaps;
    if (!cc || !rec) return cc || null;
    const changed = credentialChangedAt(rec);
    if (!changed || (Number(cc.at) || 0) >= changed) return cc;
    let mod = null;
    try { mod = registry.get(rec.kind); } catch { mod = null; }
    const judge = mod && (typeof mod.capsOfScopes === 'function' ? mod.capsOfScopes : typeof mod.sendCapsOf === 'function' ? mod.sendCapsOf : null);
    if (judge && cc.read === 'yes') {
      let v = null;
      try { v = judge(((rec.auth && rec.auth.scopes) || []).map(String)); } catch { v = null; }
      if (v && Array.isArray(v.sendAs)) {
        const out = { read: 'yes', sendAs: v.sendAs.slice(), why: v.why || null, at: changed, rejudged: 'scopes' };
        // lane channel-threads (spec §2.5): replying into a thread follows sending — except what the CONVERSATION
        // refused (a group without topic replies, not a member) — and reactions follow the held scopes
        if (cc.threads) {
          const kept = cc.threads.why === 'topic-forbidden' || cc.threads.why === 'not-a-member';
          out.threads = { replyInto: !kept && v.sendAs.length > 0, mode: cc.threads.mode || null, why: kept ? cc.threads.why : (v.sendAs.length ? null : v.why || null) };
        }
        if (v.reactions) out.reactions = { read: !!v.reactions.read, add: !!v.reactions.add, why: v.reactions.why || null };
        else if (cc.reactions) out.reactions = cc.reactions;
        if (v.files) out.files = { send: !!v.files.send, why: v.files.why || null, requiredScopes: Array.isArray(v.files.requiredScopes) ? v.files.requiredScopes.slice() : [] };   // lane lark-upload-preflight
        else if (cc.files) out.files = cc.files;
        return out;
      }
    }
    return { ...cc, at: 0, rejudged: 'stale' };
  }
  /** THE WRITE-TIME HALF: every conversation of the account whose verdict predates
   *  the credential change is re-judged and PERSISTED in one index write (the
   *  caller then broadcasts ONE whole digest). Answers how many were touched. */
  const rejudgeStats = { sliced: 0, slices: 0, maxSliceMs: 0 };   // B-dfa4 cut 3: the sliced re-judge's slices (its leg prints the longest)
  async function rejudgeConvCaps(rec, why = 'credential changed') {
    if (!rec) return 0;
    let n = 0;
    // B-dfa4 cut 1: this account's keys, its rows read-only (`rows()`: never a touch), and a touch of the map's own key
    // for each row it changes — `live()` inside an update was a whole-map touch (every account's rows re-written, every
    // kept index rebuilt)
    const judge = (rows, k) => {
      const en = rows[k];
      if (!en || en.adapterId !== rec.id || !en.convCaps) return;
      const next = effectiveConvCaps(rec, en);
      if (next !== en.convCaps) { en.convCaps = next; store.index.touch(k); n++; }
    };
    try {
      // B-dfa4 cut 3: A BIG ACCOUNT IS RE-JUDGED IN SLICES — one update a slice of at most WALK.sliceMs over the account's keys
      // at its start, a macrotask between (the boot's re-judge of an 89 000-row mailbox sat in start()'s held turn, measured);
      // an account of at most WALK.syncRows rows in one update, as before. It WAITS for the per-account keys still being
      // built from the load (keysReady), never finishing them in its caller's turn. Nobody reads half: every reader of a
      // row's verdict (a send, a card, the digest) re-judges it on its way out (effectiveConvCaps) — what this persists is
      // that same judgement; a row born since is judged at its birth; a credential change starts its own re-judge; the
      // caller that awaits it (a re-authorization before its one digest) awaits every slice.
      // a big index: nothing of it in the caller's turn (the boot's start()) — the per-account keys waited for while built
      let big = 0; for (const k in store.index.rows()) if (++big > WALK.syncRows) break;
      if (big > WALK.syncRows) { if (typeof store.index.keysReady === 'function' && store.index.keysStats().warming) await store.index.keysReady(); else await new Promise((r) => setImmediate(r)); }
      let keys = null, i = 0;
      do {
        await store.index.update(() => {
          const rows = store.index.rows();
          if (!keys) {   // the account's keys, read INSIDE the update (the kept set + what it touched — B-dfa4 cut 1)
            const ks = store.index.keysOf(rec.id);
            if (ks.length <= WALK.syncRows) { for (const k of ks) judge(rows, k); return; }   // the account whole, in this update
            keys = ks;   // past the bound: this snapshot, one update a slice (a row born since is judged at its birth)
          }
          const s0 = Date.now();
          do judge(rows, keys[i++]); while (i < keys.length && Date.now() - s0 < WALK.sliceMs);
          const ms = Date.now() - s0; rejudgeStats.slices++; if (ms > rejudgeStats.maxSliceMs) rejudgeStats.maxSliceMs = ms;
        });
        if (keys && i < keys.length) { await new Promise((r) => setImmediate(r)); if (WALK.onSlice) await WALK.onSlice(i, 'rejudge'); }
      } while (keys && i < keys.length && !stopped);
      if (keys) rejudgeStats.sliced++;
    } catch (err) { log.warn(`[channels] ${rec.id}: re-judging the conversations after "${why}" failed: ${(err && err.message) || err} — each is re-judged as it is read`); return 0; }
    if (n) log.log(`[channels] ${rec.id}: ${why} — ${n} conversation(s) re-judged against the new credential`);
    return n;
  }
  /** §25: the agent-facing record — `text` is the agent's string; the render tree never reaches an agent.
   *  Lane channel-rich: nor does a message's formatted BODY (a mail's text/html part, `role: 'body'`) —
   *  agents never receive HTML. */
  function withoutBlocks(r) {
    if (!r) return r;
    let out = r;
    if (out.blocks) { const { blocks, ...rest } = out; out = rest; }
    if (Array.isArray(out.attachments) && out.attachments.some((a) => a && a.role === 'body')) out = { ...out, attachments: out.attachments.filter((a) => !(a && a.role === 'body')) };
    return out;
  }
  /** A STORED RECORD'S VENDOR FACTS (lane dc-channels-blocks, C5): the module's declared `rawFacts(record)` →
   *  {tenant, type, subject} — the engine asks by NAME and never reads a vendor's raw field. {} when the adapter
   *  declares none or its hook throws. */
  function rawFactsOf(rec, r) {
    let mod = null;
    try { mod = rec ? registry.get(rec.kind) : null; } catch { mod = null; }
    if (!r || !mod || typeof mod.rawFacts !== 'function') return {};
    try { const f = mod.rawFacts(r); return f && typeof f === 'object' ? f : {}; } catch { return {}; }
  }
  /** THE READ-TIME VIEW (lane channel-rich, D1 + D3): the module's declared `recordView(record)` — a bot a
   *  record stored before D3 calls "app" gets its name, a text stored before D1 with markup in it is read by
   *  the markup reader. ONE hook every read passes (the window's page, an agent's read, both searches); the
   *  store is never rewritten. A view that throws leaves the record as stored. */
  function viewOf(rec, r) {
    let mod = null;
    try { mod = rec ? registry.get(rec.kind) : null; } catch { mod = null; }
    const fn = mod && typeof mod.recordView === 'function' ? mod.recordView : null;
    if (!r) return r;
    let out = r;
    if (fn) { try { out = fn(r) || r; } catch { out = r; } }
    return withAuthor(rec, out);
  }
  /**
   * WHO IS THIS, at the ONE view door (lane lark-threads B2–B5, 2026-10-01): the author as the owner reads it —
   * `display` = the owner's own name for the author (the VibeSpace 备注, `aliases.json`) › the vendor's way (the
   * organization's nickname, else the name, then `(department)` / `(job title)` per the vendor's declared `nameField` row) › the id;
   * the vendor `name` kept (the title, the search key, what a filter matches); `external` when the sender's organization
   * is not the account's; a bot never "app" (the module's own view ran first; a nameless bot is "Bot <last 4>").
   */
  function withAuthor(rec, r) {
    if (!r || !r.author || typeof r.author !== 'object' || !rec) return r;
    { const pa = personView(rec, r.author); if (pa !== r.author) r = { ...r, author: pa }; }   // lane channels-list-polish: self + the people memo
    let a = r.author;
    if (a.isBot && (!a.name || a.name === 'app')) a = { ...a, name: `Bot ${String(a.id || '').replace(/[^A-Za-z0-9]/g, '').slice(-4)}`.trim() };
    const alias = aliasOf(rec.id, a.id);
    let tenantSelf = null;
    try { const e = live.get(rec.id); tenantSelf = e && e.adapter && typeof e.adapter.selfTenant === 'function' ? e.adapter.selfTenant() : null; } catch { tenantSelf = null; }
    const v = Authors.authorView(a, { alias, field: nameFieldOf(rec.kind), selfTenant: tenantSelf, tenant: rawFactsOf(rec, r).tenant });
    return { ...r, author: v };
  }
  /**
   * THE OWNER'S NAME FOR AN AUTHOR (lane lark-threads B3 — the VibeSpace 备注: Lark's own per-viewer remark is readable by
   * no API, so the owner writes it here once). Owner-only (the route refuses an agent bearer); `alias` through the name
   * door (`Authors.cleanAlias`), '' clears it; ≤ ALIASES_MAX per account (the oldest dropped). ONE `channels-updated` with
   * the result (`authors`) — every window re-spells that author's heads in place, every other client too.
   */
  const ALIASES_MAX = 5000;
  async function setAlias(adapterId, authorId, alias, { by = 'user' } = {}) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return { ok: false, code: 'not-found', error: 'No such account' };
    const id = String(authorId == null ? '' : authorId);
    if (!id || id.length > 256 || /[\u0000-\u001f\u007f]/.test(id)) return { ok: false, code: 'bad-request', error: 'an author id is required (≤ 256 characters)' };
    if (alias !== null && alias !== undefined && typeof alias !== 'string') return { ok: false, code: 'bad-request', error: 'alias is a string (empty clears it)' };
    const clean = Authors.cleanAlias(alias);
    await store.aliases.update((t) => {
      if (!t.aliases || typeof t.aliases !== 'object') t.aliases = {};
      const m = t.aliases[adapterId] && typeof t.aliases[adapterId] === 'object' ? t.aliases[adapterId] : (t.aliases[adapterId] = {});
      if (clean) { delete m[id]; m[id] = { alias: clean, at: now() }; } else delete m[id];
      const ks = Object.keys(m);
      if (ks.length > ALIASES_MAX) for (const k of ks.sort((a, b) => (Number(m[a].at) || 0) - (Number(m[b].at) || 0)).slice(0, ks.length - ALIASES_MAX)) delete m[k];
    });
    // the thread index holds viewed records (a quote's author, a pane's participants) — re-derived on the next read
    for (const k of [...thIx.keys()]) if (k.startsWith(`${adapterId}/`)) thIx.delete(k);
    audit({ at: now(), kind: 'author-alias', adapterId, author: id.slice(0, 256), set: !!clean, by });
    notify([], { full: false, extra: { authors: { [adapterId]: { [id]: { alias: clean || null } } } } });
    return { ok: true, adapterId, authorId: id, alias: clean || null };
  }
  /** The owner's names for one account's authors (`{[authorId]: alias}`) — the panel / window prefill. */
  function aliasesOf(adapterId) {
    let t = null;
    try { t = store.aliases.live().aliases; } catch { t = null; }
    const m = t && t[adapterId] && typeof t[adapterId] === 'object' ? t[adapterId] : {};
    return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v && v.alias ? String(v.alias) : '']).filter(([, v]) => v));
  }
  /** The owner's name for an author (B3) — '' when none. */
  function aliasOf(adapterId, authorId) {
    if (!authorId) return '';
    let t = null;
    try { t = store.aliases.live().aliases; } catch { t = null; }
    const row = t && t[adapterId] && t[adapterId][String(authorId)];
    return row && typeof row.alias === 'string' ? row.alias : '';
  }
  /** B5: how a person of `kind` is named — the setting its vendor's table DECLARES for the `nameField` role (lane
   *  dc-channels-manifest, rv C4 / F8: never a vendor's key here): none | department | jobTitle (default department);
   *  a kind declaring no such row (a fake) reads the one row the vendors declare — today's single setting. */
  function nameFieldOf(kind) {
    const key = ChannelSettings.declaredKey(kind, 'nameField') || NAME_FIELD_KEY;
    if (!key) return 'department';
    let v = null;
    try { v = serverSetting(key); } catch { v = null; }
    return Authors.NAME_FIELDS.includes(v) ? v : 'department';
  }
  const viewsOf = (rec, records) => (Array.isArray(records) ? records.map((r) => viewOf(rec, r)) : records);
  /** A search hit's record keeps its tree but never its formatted body (the owner's search lists words). */
  const withoutBody = (r) => (r && Array.isArray(r.attachments) && r.attachments.some((a) => a && a.role === 'body') ? { ...r, attachments: r.attachments.filter((a) => !(a && a.role === 'body')) } : r);
  // verify r3 (lane lark-search-poll): THE AGENT'S COPY IS JUDGED ON THE WAY OUT — the frame check learned to look through
  // invisible / bidi / control characters, and a record the append-only log stored before that keeps a split tag as it was
  // written; the agent's read, thread read and search re-run the ONE rule over what they hand over (idempotent on a record
  // stored after it): the text through `inertFrames`, every name through the name door
  // verify r1 #8 / #1 (int248 r2): EVERY byte an agent reads from a record goes through the belt — `raw` too (a webhook
  // record's raw.callText is the caller's own bytes): each string of it folded by `agentText` (bounded depth); and a
  // credential spelling (a `vswh_` token, a `vswp_` pairing code — it carries one) is withheld from the WHOLE copy
  const CRED_SPELLING_RE = /(vswh|vswp|vsil|vslk)_[A-Za-z0-9_-]+/g;   // row B-98ea (主开发 r7199 (2)): + a link code and a link secret
  const beltRaw = (v, d = 0) => (typeof v === 'string' ? agentText(v, { kind: 'block' }) : !v || typeof v !== 'object' || d > 6 ? v
    : Array.isArray(v) ? v.slice(0, 200).map((y) => beltRaw(y, d + 1)) : Object.fromEntries(Object.entries(v).slice(0, 200).map(([k, y]) => [k, beltRaw(y, d + 1)])));
  const withholdCreds = (v, d = 0) => (typeof v === 'string' ? (v.includes('vs') ? v.replace(CRED_SPELLING_RE, '$1_[withheld]') : v) : !v || typeof v !== 'object' || d > 8 ? v
    : Array.isArray(v) ? v.map((y) => withholdCreds(y, d + 1)) : Object.fromEntries(Object.entries(v).map(([k, y]) => [k, withholdCreds(y, d + 1)])));
  function agentCopy(r) {
    const x = withoutBlocks(r);
    if (!x || typeof x !== 'object') return x;
    const out = { ...x, text: agentText(x.text, { kind: 'block' }) };   // lane peer-census: bound → folded → the frame rule per line (a legacy record re-judged on its way out)
    for (const k of ['id', 'vendorId', 'convId', 'replyTo', 'threadKey', 'root']) if (typeof x[k] === 'string') out[k] = agentId(x[k]);   // verify r3 F6: every id as a line piece
    if (x.author && typeof x.author === 'object') out.author = { ...x.author, id: agentId(x.author.id, 256), name: peerName(x.author.name, 200) || '' };
    // lane lark-threads (B3/B5): the agent reads an author by the head the owner sees — `name` = the read-time `display`
    // (the owner's own name › Lark's way), the vendor's own name kept as `vendorName`; every name-shaped field through the
    // name door (the CLI prints `name`, unchanged — no new print)
    if (out.author) {
      for (const k of ['display', 'vendorDisplay', 'alias']) if (typeof x.author[k] === 'string') out.author[k] = peerName(x.author[k], 200) || '';
      if (x.author.alt && typeof x.author.alt === 'object') out.author.alt = Object.fromEntries(Object.entries(x.author.alt).filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, peerName(v, 200) || '']));
      // an unnamed author keeps its id print (the display there IS the id, and the id's door is agentId's line rule)
      if (out.author.display && out.author.display !== out.author.name && (out.author.name || out.author.alias)) { out.author.vendorName = out.author.name; out.author.name = out.author.display; }
    }
    if (Array.isArray(x.mentions)) out.mentions = x.mentions.map((m) => (m && typeof m === 'object' ? { ...m, id: agentId(m.id, 256), name: peerName(m.name, 200) || '' } : m));
    // verify r2 F6 (lane peer-census): an attachment's MIME and ID are the sender's too (a mail part's Content-Type /
    // Content-ID) and the CLI prints them on the name's line (`attachment: <name|id> (<mime>), N bytes`) before the next
    // record's `> …`; the store keeps them under the complete-tag rule (an id must fetch), the agent's copy takes the line rule
    if (Array.isArray(x.attachments)) out.attachments = x.attachments.map((a) => (a && typeof a === 'object' ? { ...a, name: peerName(a.name, 256) || '', id: agentText(a.id, { kind: 'line', max: 256 }), mime: agentText(a.mime, { kind: 'line', max: 128 }) } : a));
    if (Array.isArray(x.facts)) out.facts = agentFacts(x.facts);   // lane message-facts: the record's own facts through the door (withView folds the side ones in)
    if (x.raw && typeof x.raw === 'object') out.raw = beltRaw(x.raw);   // verify r1 #8: the caller's raw bytes through the belt
    return withholdCreds(out);   // verify r1 #1: no credential spelling in any field an agent reads
  }
  function titleOf(c, title) {
    if (!c || c.titleForm !== 'subject') return title;
    return Blocks.cleanSubject(title) || title;
  }
  /** A record as the window reads it (§25): its own render tree, else — for a
   *  record stored before its adapter wrote one — the module's `blocksOf` rung
   *  (declared by `caps.render: 'blocks'`); an adapter that declares nothing is
   *  drawn by the client's generic rung from `text`. A rung that throws or
   *  answers an invalid tree leaves the record as it is.
   *
   *  A STORED TREE IS JUDGED AT READ TIME TOO (verify round, 2026-09-27): the
   *  log is append-only and its writer is not always `makeRecord` — a tree that
   *  fails the schema (an unknown kind, a live frame, a `javascript:` href) used
   *  to be served to every client as stored, the renderer the only wall. Now
   *  the read validates it and a refused tree is DROPPED (the record keeps its
   *  `text`, the generic rung draws it); a valid one is served CLEANED. */
  function withBlocks(rec, records) {
    let mod = null;
    try { mod = rec ? registry.get(rec.kind) : null; } catch { mod = null; }
    const rung = mod && mod.caps && mod.caps.render === 'blocks' && typeof mod.blocksOf === 'function' ? mod.blocksOf : null;
    return viewsOf(rec, records).map((r) => {
      if (!r) return r;
      let b = null;
      if (r.blocks !== undefined) {
        try { const v = Blocks.validateBlocks(r.blocks); b = v.ok && v.blocks.length ? v.blocks : null; } catch { b = null; }
        if (!b) { const { blocks, ...rest } = r; return rest; }
        return { ...r, blocks: b };
      }
      if (!rung) return r;
      try { const v = Blocks.validateBlocks(rung(r)); b = v.ok && v.blocks.length ? v.blocks : null; } catch { b = null; }
      return b ? { ...r, blocks: b } : r;
    });
  }
  /** What unlocks SENDING on this account (§25, the window's read-only line):
   *  the module's declared `sendGrant` against the scopes the account HOLDS. */
  function sendGrantView(rec) {
    let mod = null;
    try { mod = registry.get(rec.kind); } catch { mod = null; }
    const g = mod && mod.sendGrant;
    if (!g) return null;
    const held = new Set(((rec.auth && rec.auth.scopes) || []).map(String));
    return { scopes: g.scopes.slice(), missing: g.scopes.filter((x) => !held.has(x)), console: !!g.console };
  }
  /** lane lark-search-poll (§3.3 ③): a single chat with no title yet is named by its OTHER author (no vendor call) —
   *  else null, which the client words "Single chat" (never the raw id). */
  /** lane channels-list-polish: THE ACCOUNT'S OWN ID — a resolved fact (the live adapter's, else the one the account's
   *  people memo kept from an earlier resolution); null = not known, never a guess. */
  function selfIdOf(rec) {
    let s = null;
    try { const x = rec && live.get(rec.id); s = x && x.adapter && typeof x.adapter.selfId === 'function' ? x.adapter.selfId() : null; } catch { s = null; }
    if (typeof s === 'string' && s) return s;
    try { s = rec ? store.peopleRead(rec.id).self : null; } catch { s = null; }
    return typeof s === 'string' && s ? s : null;
  }
  /** ONE author as the account's people memo names it (read time; the store is never rewritten): the own id wears
   *  `isSelf`; a person's EMPTY name goes down the ladder (member list › a message's sender name › the profile — the id
   *  stays the caller's last rung) and the profile's alternatives (`alt`: the nickname…) ride along. */
  function personView(rec, a, self = selfIdOf(rec)) {
    if (!a || typeof a !== 'object' || !a.id) return a;
    const id = String(a.id);
    if (self && id === self) return a.isSelf ? a : { ...a, isSelf: true };
    if (a.isSelf || a.isBot) return a;
    let p = null;
    try { p = store.peopleRead(rec.id).people[id] || null; } catch { p = null; }
    if (!p || typeof p !== 'object') return a;
    const name = a.name ? a.name : Av.nameLadder({ member: p.member, sender: p.sender, profile: p.name }).name;
    const alt = !a.alt && p.alt && typeof p.alt === 'object' ? p.alt : null;
    return name === a.name && !alt ? a : { ...a, name: name || a.name || '', ...(alt ? { alt } : {}) };
  }
  /** A conversation's authors as every surface reads them — an index written before the identity was known HEALS here. */
  function authorsView(rec, en) {
    const self = selfIdOf(rec);
    return (Array.isArray(en && en.authors) ? en.authors : []).map((a) => personView(rec, a, self));
  }
  function dmTitleOf(rec, en) {
    if (!en || en.kind !== 'dm') return null;
    const self = selfIdOf(rec);
    if (!self) return null;   // lane channels-list-polish: the OTHER member cannot be told without the account's own id
    const a = authorsView(rec, en).find((x) => x && x.name && !x.isSelf && x.id !== self);
    return a ? peerName(String(a.name), 200) : null;
  }
  /** B-c127 THE NAME LADDER (src/channel-ref.js) — what a HUMAN reads for a conversation: ① its own name (a chat's
   *  title, a mail's cleaned subject) → ② a single chat's other party, the description / participants the vendor
   *  listed, the authors seen in it → null, the caller's ③ (the id, only when nothing else is known). */
  function humanNameOf(rec, en) {
    if (!rec || !en) return null;
    const self = selfIdOf(rec);
    en = { ...en, authors: authorsView(rec, en) };   // lane channels-list-polish: the healed authors (self stamped, names from the memo)
    // verify r1 (F1/F5): a title that IS the conversation's id (an adapter's own fallback — lark `name || chat_id`, gmail
    // `… || id`) or shows nothing (only invisible characters the name door keeps) names nothing — the next rung goes on
    const said = (s) => (s && s !== en.id && s !== en.vendorId && CR.nameOf([s], '') ? s : null);
    return said(titleOf(registry.capsOf(rec.kind), en.title)) || said(dmTitleOf(rec, en)) || CR.describeOf(en, { selfId: self }) || null;
  }
  /** B-5fe1: the ACCOUNTS as an account badge reads them (id, kind, label, builtin) — every surface that draws a badge
   *  gets the WHOLE list, because a badge's hue is a function of it (two accounts of one vendor never share a hue). */
  function accountsBrief() {
    return adapterRecords().adapters.map((r) => ({ id: r.id, kind: r.kind, label: r.label || r.id, builtin: !!r.builtin }));
  }
  /** The same by key, for a caller holding ids only (the touches store, a proposal's view) — null when unknown. */
  function conversationName(adapterId, convId) {
    if (!adapterId || !convId) return null;
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId) || null;
    const en = store.index.live()[`${adapterId}/${convId}`];   // verify r1 F3: the LIVE map, read-only — a whole-index clone per call was ~15 ms at 1 119 rows, twice per proposal per Outbox broadcast
    return rec && en ? humanNameOf(rec, en) : null;
  }
  function rowView(rec, en, ctx = viewCtx()) {
    viewStats.rowViews++;
    const t = ctx.t;
    const c = registry.capsOf(rec.kind);
    const lane = laneOrScan(rec, en);
    const cadence = caps.cadenceFor(c, lane, en, t, { tiers: ctx.T, watched: isWatched(en.key, t) });
    const eff = effectiveFor(en);
    const ob = ctx.outbox.get(en.key) || { awaiting: 0, unknown: 0 };
    const lw = en.stats && Array.isArray(en.stats.wakes) && en.stats.wakes.length ? en.stats.wakes[en.stats.wakes.length - 1] : null;
    return {
      key: en.key, id: en.id, adapterId: en.adapterId, adapterLabel: rec.label || rec.id, title: humanNameOf(rec, en), kind: en.kind, ...(en.app ? { app: true } : {}), ...picOf(rec, en, c),   // B-c127: THE NAME LADDER (null = nothing known; the client's ③)
      participants: en.participants, lastAt: en.lastAt, lastText: en.lastText || '', ...lastWhoOf(rec, en), unread: en.unread || 0,
      ...atYouView(en),   // lane attention-rule-at-you: the @-me instants past the read line + the newest one's words
      ...(en.lastRecalled && Number(en.lastRecalled.at) >= (Number(en.lastAt) || 0) ? { lastRecalled: true } : {}),   // lane channel-record-revisions
      unlisted: !!en.unlistedAt,
      refresh: en.refresh && typeof en.refresh === 'object' ? { every: en.refresh.every, by: en.refresh.by || null } : null,
      cadence: { seconds: cadence.seconds, tier: cadence.tier, source: cadence.source, paused: !!cadence.paused },
      freshness: caps.freshnessClaim(c, lane, { ...en, lane: laneOf(en) }, t, { enabled: rec.enabled !== false, cadence }),
      offers: {
        sendAsUser: caps.offers(c, effectiveConvCaps(rec, en), 'send-as-user', t),
        sendAsBot: caps.offers(c, effectiveConvCaps(rec, en), 'send-as-bot', t),
      },
      assignment: eff ? effectiveView(rec, en, eff, t) : null,
      // R4: WHO HAS ACCESS and WHO IS WOKEN, each principal once (its finest grain)
      access: eff ? eff.access.map((x) => ({ principal: { kind: x.row.principal.kind, id: x.row.principal.id, name: x.row.principal.name || null }, authority: F.effectiveAuthority(x.row, authorityCapsFor(rec, en, t)).authority, source: x.source })) : [],
      watchers: eff ? eff.watchers.map((x) => ({ principal: { kind: x.watcher.principal.kind, id: x.watcher.principal.id, name: x.watcher.principal.name || null }, notify: x.watcher.notify, mode: x.watcher.mode, digestMinutes: x.watcher.digestMinutes, source: x.source })) : [],
      held: wakeHeld(lw),
      outbox: { awaiting: ob.awaiting, unknown: ob.unknown },
      // R3 (§23, the owner 2026-09-26: "开头不要把所有消息都放进来 … 只放重要消息/conversation"): the FACTS the
      // first screen's attention list is decided from (PURE src/lib/channel-focus.js) — present only on a row
      // something touched, so the 800 untouched rows of an aggregated account stay the slim row
      touch: touchView(en, lw, ob),
      ...attention.viewOf(en, rec),   // lane decision-attention: `judged` — the LLM plugin's verdict on this row's newest message
      lane: { via: lane.via, why: lane.why || null, source: lane.source || null },
      lastError: en.lane && en.lane.lastError ? { code: en.lane.lastError.code, at: en.lane.lastError.at } : null,
    };
  }
  /** WHAT TOUCHED THIS CONVERSATION (R3 §23) — structure, never words: the
   *  newest AGENT read (`agentReads`, stamped by the agent route's `readFor`),
   *  the last wake (whom, how, delivered or held), the pending hits, the last
   *  refusal, the owner's own newest message (a record `isSelf` or a sent
   *  proposal of the owner's). `null` when nothing did.
   *
   *  THE R3 × R4 SEAM (2.369.191): R4 tags every pending hit with the watcher
   *  it waits for (`for`, `pendingElidedBy`), and a DIGEST watcher's hits wait
   *  here by design until its window closes. `pendingFor` = `[{p, n, oldest}]`
   *  per principal key (`p: null` = a legacy untagged hit) — PURE
   *  src/lib/channel-focus.js `heldPending` reads it with the row's `watchers`
   *  so an open digest window is never drawn as "held". `pending` stays the
   *  total (every tagged elision counted). */
  /** lane owner-press-attended (R4): is this conversation's last wake STILL held? A refused wake whose stashed block a
   *  hand-over then DELIVERED (`handedOverAt`, stamped by noteHandedOver) is not — the row's «last wake held» clears then,
   *  not at the rule's next successful wake. The wake row itself stays what happened (no row is added: a hand-over is not
   *  a rule's wake, and the per-rule daily cap counts wake rows). */
  function wakeHeld(lw) { return !!(lw && lw.ok === false && !lw.handedOverAt); }
  /** A hand-over (src/server/stash-handover.js) delivered these stash entries into `cid`: every channel block among them
   *  (`source: 'channel'`, its `about.keys` = `<adapter>/<conversation>`) whose conversation's LAST wake was refused gets
   *  that wake stamped `handedOverAt`. Returns the keys it stamped. */
  async function noteHandedOver(cid, entries) {
    const keys = new Set();
    // r2 (measured: agent A's hand-over of a recall note about C cleared C's held tag while agent B's refused wake still
    // waited): only a REFUSED WAKE'S OWN BLOCK (`about.wake`, filed by the two refused-wake stash writers) counts, and only
    // for the wake row whose OWN target is this conversation (`w.cid === cid`) and which was stashed (`lane: 'stash'`)
    for (const e of Array.isArray(entries) ? entries : []) if (e && e.source === 'channel' && e.about && e.about.wake === true && Array.isArray(e.about.keys)) for (const k of e.about.keys) if (typeof k === 'string' && k.includes('/')) keys.add(k);
    if (!keys.size || engineCtx.stopped) return [];
    const t = Date.now();
    const stamped = [];
    await store.index.update(() => {
      for (const k of keys) {
        const at = k.indexOf('/');
        const e2 = store.index.entry(k.slice(0, at), k.slice(at + 1), { create: false });
        const w = e2 && e2.stats && Array.isArray(e2.stats.wakes) && e2.stats.wakes.length ? e2.stats.wakes[e2.stats.wakes.length - 1] : null;
        if (w && w.ok === false && !w.handedOverAt && w.lane === 'stash' && cid && w.cid === String(cid)) { w.handedOverAt = t; w.handedOverTo = String(cid); stamped.push(k); }
      }
    }, { durable: true });
    if (stamped.length) notify(stamped);
    return stamped;
  }
  function touchView(en, lw, ob) {
    const reads = Array.isArray(en.agentReads) ? en.agentReads : [];
    let read = null;
    for (const r of reads) if (r && Number(r.at) > 0 && (!read || Number(r.at) > read.at)) read = { id: r.id || null, name: r.name || null, at: Number(r.at), upTo: Number(r.upTo) || 0 };
    const wake = lw ? { at: Number(lw.at) || 0, ok: !wakeHeld(lw), lane: lw.lane || null, n: Number(lw.n) || 0, name: lw.name || null } : null;
    const list = Array.isArray(en.pending) ? en.pending : [];
    const per = new Map();
    const slot = (p) => { let x = per.get(p); if (!x) { x = { p, n: 0, oldest: 0 }; per.set(p, x); } return x; };
    for (const h of list) { if (!h) continue; const x = slot(h.for || null); x.n += 1; const a = Number(h.at) || 0; if (a > 0 && (!x.oldest || a < x.oldest)) x.oldest = a; }
    for (const [p, v] of Object.entries(en.pendingElidedBy && typeof en.pendingElidedBy === 'object' ? en.pendingElidedBy : {})) if (Number(v) > 0) slot(p).n += Number(v);
    if (Number(en.pendingElided) > 0) slot(null).n += Number(en.pendingElided);
    const pendingFor = [...per.values()];
    const pending = pendingFor.reduce((n, x) => n + x.n, 0);
    const refusalAt = en.stats && en.stats.lastRefusal ? (Number(en.stats.lastRefusal.at) || 0) : 0;
    const selfAt = Math.max(Number(en.selfAt) || 0, Number(ob && ob.ownSentAt) || 0);
    if (!read && !wake && !pending && !refusalAt && !selfAt) return null;
    return { read, wake, pending, pendingFor, refusalAt, selfAt };
  }
  /** THE COMPATIBILITY SUMMARY a row reads (`assignment`): the first
   *  WATCHER in effect (else the first access row) — which grain it came from
   *  (`source`), the pattern's summary, the authority of THAT principal's
   *  access row clamped by THIS conversation's two caps (§7.3). The whole
   *  answer is `access` + `watchers` beside it. */
  function effectiveView(rec, en, eff, t = now()) {
    const lead = eff.watchers[0] || null;
    const leadPk = lead ? pkOf(lead.watcher.principal) : null;
    const acc = (leadPk ? eff.access.find((x) => pkOf(x.row.principal) === leadPk) : null) || eff.access[0] || null;
    const p = lead ? lead.watcher.principal : acc.row.principal;
    const cl = F.effectiveAuthority(acc ? acc.row : null, authorityCapsFor(rec, en, t));
    const src = lead || acc;
    const w = lead ? lead.watcher : null;
    return {
      principal: { kind: p.kind, id: p.id, name: p.name || null },
      mode: w ? w.mode : null, notify: w ? w.notify : null, digestMinutes: w ? w.digestMinutes : null, dailyWakeCap: w ? w.dailyWakeCap : null,
      authority: cl.authority, authorityStored: acc ? acc.row.authority : 'draft', authorityClamped: cl.clamped, authorityWhy: cl.why || null, authorityWhyCap: cl.whyCap || null,
      source: src.source, patternId: src.patternId || null,
      patternLabel: src.source === 'pattern' ? F.patternSummary((patternById(src.patternId) || {}).pattern || { rules: [] }) : null,
      hits7d: w ? F.countSince((w.stats || {}).hits, t, 7) : 0,
    };
  }
  /** THE FULL VIEW of ONE conversation (the window's bar, the editors, the
   *  reach dialog): the row + everything the old digest row carried. */
  function conversationView(adapterId, convId) {
    const t = now();
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    const en = store.index.peek(`${adapterId}/${convId}`);
    if (!rec || !en) return null;
    const c = registry.capsOf(rec.kind);
    const lane = laneOrScan(rec, en);
    const ctx = viewCtx(t);
    const row = rowView(rec, en, ctx);
    const acct = accountGrainOf(adapterId);
    const pats = patternsOf(adapterId).filter((pa) => F.matchConversation(pa.pattern, convFacts(en)).hit);
    const capsNow = authorityCapsFor(rec, en, t);
    const own = convGrainOf(en);
    return {
      ...row,
      // inc-muk9jj0j-rel3: STALE-ON-READ — a verdict older than the account's credential is re-judged on the way out
      convCaps: caps.convCapsState(effectiveConvCaps(rec, en), t),
      convCapsChecking: convCapsFlights.has(`${adapterId}/${convId}`),   // lane gmail-reply-known: the foot says "Checking…"
      offers: {
        read: caps.offers(c, effectiveConvCaps(rec, en), 'read', t),
        sendAsUser: caps.offers(c, effectiveConvCaps(rec, en), 'send-as-user', t),
        sendAsBot: caps.offers(c, effectiveConvCaps(rec, en), 'send-as-bot', t),
        fetchAttachment: caps.offers(c, effectiveConvCaps(rec, en), 'fetch-attachment', t),
        // lane channel-threads (spec §9): the four thread / reaction controls — each exists only where offered
        threadReply: caps.offers(c, effectiveConvCaps(rec, en), 'thread-reply', t),
        react: caps.offers(c, effectiveConvCaps(rec, en), 'react', t),
        unreact: caps.offers(c, effectiveConvCaps(rec, en), 'unreact', t),
        readReactions: caps.offers(c, effectiveConvCaps(rec, en), 'read-reactions', t),
        // lane owner-composer-attach: may the owner's composer carry a file here — the SAME offer the send judges (held scopes first)
        sendAttachment: filesOfferFor(rec, effectiveConvCaps(rec, en), t),
      },
      // the conversation's thread shape (a topic group opens a thread per message) + the adapter's rows as the window draws them
      // + the PLACEMENTS the channel declares (PURE `placementsOf` — the engine's own verdict reads the same list): the
      //   window's message bar offers Quote / Reply in thread only where they are declared (lane reaction-hover)
      threads: { mode: ((effectiveConvCaps(rec, en) || {}).threads || {}).mode || null, read: threadsRow(c).read, listing: threadsRow(c).listing, placements: P.placementsOf(c) },
      reactionCaps: { read: reactionsRow(c).read, add: reactionsRow(c).add, remove: reactionsRow(c).remove, custom: reactionsRow(c).custom, perMessageMax: reactionsRow(c).perMessageMax },
      attachments: c.attachments || 'metadata',
      olderHistory: c.olderHistory || 'none',
      identityWarning: caps.identityWarning(c),
      lane: { via: lane.via, why: lane.why, source: lane.source || null },
      // P2 (design §7): the CONVERSATION grain as stored (the editor edits
      // it), the grains it would otherwise inherit, its filter, the
      // after-the-fact measurement, the two caps `authority:'send'` is gated
      // on and the honest per-lane wake latency — structure, the editor words.
      ownAssignment: assignmentView(rec, en, t),
      // R4: the conversation's OWN two lists (the Grant access / Notify
      // dialogs edit them) and what it inherits from the account and the
      // rules it matches (each grain's own lists)
      own: { access: own.access.map((r) => accessRowView(r, capsNow)), watchers: own.watchers.map((w) => watcherView(w, t)), except: [...(own.except || [])], watchExcept: [...(own.watchExcept || [])] },   // lane grants-unify: + the members left out
      eligibleAbove: eligibleAboveView(en),   // lane channel-agent-watch W3: Notify… may name these without a per-chat access row
      inherits: { account: acct ? grainView(rec, acct, t) : null, patterns: pats.map((pa) => grainView(rec, pa, t)) },
      filter: (en.filterId && filterFor(en.filterId)) || null,
      stats: statsView(en, t),
      // lane webhook-l2-ui: the per-path wake budget as the owner reads it (null where the conversation declares none) — the
      // Notify dialog's budget row and, once spent, the header's refusal words (the engine's own sentence)
      wakeBudget: (() => { const b = pathBudgetVerdict(rec, convId, en, t); return b.lim ? { used: b.used, lim: b.lim, spent: !b.ok, why: b.why || null } : null; })(),
      authorityCaps: authorityCapsFor(rec, en, t),
      wakeLatency: wakeLatencyFor(rec, en, lane, t),
      // P3 (design §8/§9): the sending policy as it READS, the reach rows
      // from all three homes WITH their origin, the open access requests.
      policy: policyFor(rec, en),
      reach: reachView(en),
      authors: Array.isArray(en.authors) ? en.authors.slice(0, 10) : [],
      readAt: en.readAt || 0,
      hot: isWatched(en.key, t),
    };
  }
  /** The presets an account of this type may pick RIGHT NOW (`{key,label}`,
   *  the store's one reader); `[]` without a store. */
  function presetsOf(mod) {
    if (!mod || !mod.integration || !integrations || typeof integrations.presetsFor !== 'function') return [];
    try { return integrations.presetsFor(mod.integration); } catch { return []; }
  }
  /** The custom client's two inputs, declared by the registry row (labels
   *  are English KEYS — the client words them). */
  function clientFieldDecls(mod) {
    const row = rowOf(mod);
    if (!row || !row.bindsPerAccount) return null;
    const cf = R.clientFieldsOf(row);
    return { id: cf.id, secret: cf.secret };
  }
  /** An account's own client for the WIRE: the id and THAT a secret is held — never a byte of it, not even a tail (THE WRITE-ONLY
   *  LAW, lane ui-controls-and-bugs; 主开发's ruling: only an Integrations card keeps its declared tail). */
  function customClientView(rec) {
    if (!rec || !rec.credential || typeof rec.credential !== 'object') return null;
    let undecryptable = false;
    if (rec.credential.appSecretEnc) { try { box.dec(rec.credential.appSecretEnc); } catch { undecryptable = true; } }   // a fact about the key, never the bytes
    return { appId: String(rec.credential.appId || ''), secretSet: !!rec.credential.appSecretEnc, undecryptable };
  }
  function consentRouteOf(m, row) {
    const cr = consentRowOf(m.kind);
    if (!cr || !cr.landing || (row && row.signin === 'paste')) return null;
    return ROAD.consentRoad({ kind: m.kind, publicUrl: instanceAddress() || '', origin: null }).redirectUri;
  }
  /** lane oauth-relay-road (the owner 2026-10-22: one registered address per app, never one per instance): the RELAY PAGES
   *  a person's OWN app of this type registers ONCE — `{url, who}`: the fleet's (`fleet`, the presets' fleet.json —
   *  fleetRelayUrl) and the instance's relay setting (`page`, default the project's public page); [] for a
   *  type with no relay setting or one that signs in by paste (Slack keeps its own steps). A company preset's page is
   *  its own (presetsView). */
  const ridesRelays = (m, row) => { const cr = consentRowOf(m.kind); return !!(cr && cr.landing && cr.relayUrlSetting && !(row && row.signin === 'paste')); };
  function relayPagesOf(m, row) {
    const cr = consentRowOf(m.kind);
    if (!ridesRelays(m, row)) return [];
    const out = [];
    for (const [url, who] of [[ROAD.relayPageOf(fleetRelayUrl()), 'fleet'], [ROAD.relayPageOf(relayUrlOf(cr)), 'page']]) if (url && !out.some((x) => x.url === url)) out.push({ url, who });
    return out;
  }
  /** ADDENDUM 1 (the owner 2026-10-22: «github 那个 url 不能加到我们公司的 lark 和 slack app 默认配置里»): the presets of a type
   *  that rides relay pages, each with ITS relay page (`relayPage`: the preset's own relayUrl › the fleet's — the page
   *  its sign-in names; null = the preset has none yet: the route / the loopback), never the instance's setting. */
  function presetsView(m, row) {
    const list = presetsOf(m);
    if (!list.length) return list;
    const relays = ridesRelays(m, row);
    return list.map((p) => {
      const v = presetValuesOf(m, p.key);
      const wayIn = presetWayIn(m, row, v);   // lane gmail-connect-wall: the dialog says the road BEFORE the press (r2: from the start's own inputs)
      if (!relays) return wayIn ? { ...p, wayIn } : p;
      return { ...p, relayPage: ROAD.relayPick({ fleet: fleetRelayUrl(), preset: typeof v.relayUrl === 'string' ? v.relayUrl : '' }).url || null, ...(wayIn ? { wayIn } : {}) };
    });
  }
  /** A company preset's values as the account resolves them (`{}` when it does not resolve to the cluster). */
  function presetValuesOf(m, key) {
    try { const r = integrations.resolveIntegration(m.integration, { credentialKey: CLUSTER_PREFIX + key }); return r && r.source === 'cluster' && r.values ? r.values : {}; } catch { return {}; }
  }
  /** lane gmail-connect-wall (the owner 2026-11-09: the dialog walked a company preset into Google's wall and said so only
   *  after) — r2 (law D, the acceptance: a road computed here for the instance's own address told a page opened under another
   *  name the wrong thing): the INPUTS a start of this preset reads — the same relayOf the adapter calls (over the engine's
   *  own fleet page) and the client's kind as the adapter reads it under a preset (the preset's fact, R4) — for
   *  src/consent-road.js `wayOf` in the page, with the page's own origin: ONE verdict, two readers. */
  function presetWayIn(m, row, values) {
    const cr = consentRowOf(m.kind);
    if (!cr || !cr.landing) return null;
    const r = ROAD.relayOf({ fleetRelayUrl: () => fleetRelayUrl() }, { source: 'cluster', values });
    return { publicUrl: instanceAddress() || '', relayUrl: r.relayUrl, relayFleet: r.relayFleet, preset: true, listed: r.listed, clientType: ROAD.CLIENT_TYPES.includes(values.clientType) ? values.clientType : '', clientKinds: !!(row && row.redirect && row.redirect.clientTypes), loopback: (cr.mode || []).some((x) => x === 'ephemeral' || x === 'fixed'), fixedOnly: (cr.mode || []).includes('fixed') && !(cr.mode || []).includes('ephemeral') };
  }
  /** lane oauth-setup-instructions (the owner 2026-10-23: a self-hoster with their own vendor app met the redirect URIs only
   *  after a refusal): THE SETUP CARD'S FACTS for a type whose registry row declares `redirect` — src/oauth-setup.js (PURE)
   *  renders them in the Connect dialog's fold and ⚙ → Integrations: `base` = this instance's https base ('' = none),
   *  `relayPages` = a person's own app's relay pages (the fleet's, the type's relay setting — Slack's too: a workspace
   *  app rides the same pages), `presets` = each company preset's {key, relayPage (its own › the fleet's, null = none),
   *  clientType (what a Google preset says it is, null = not said)}. null for a type with none. */
  function oauthSetupOf(m, row) {
    if (!row || !row.redirect || row.redirect.selfRegisters) return null;
    const cr = consentRowOf(m.kind);
    const pages = [];
    if (cr && cr.relayUrlSetting) for (const [url, who] of [[ROAD.relayPageOf(fleetRelayUrl()), 'fleet'], [ROAD.relayPageOf(relayUrlOf(cr)), 'page']]) if (url && !pages.some((x) => x.url === url)) pages.push({ url, who });
    const presets = (presetsOf(m) || []).map((p) => {
      const v = presetValuesOf(m, p.key);
      const relayPage = ROAD.relayPick({ fleet: fleetRelayUrl(), preset: typeof v.relayUrl === 'string' ? v.relayUrl : '' }).url || null;
      const clientType = ROAD.CLIENT_TYPES.includes(v.clientType) ? v.clientType : null;
      const listed = ROAD.listedOf(v);
      // lane gmail-connect-wall (law 5, the admin's door named): what the preset does not say — the client's kind (a vendor
      // with two) and a way back from another computer (a relay page, or its app listing this instance's own address; a
      // Desktop client never needs one) — src/oauth-setup.js LACK_KEYS
      const lacks = [...(row.redirect.clientTypes && !clientType ? ['clientType'] : []), ...(clientType !== 'desktop' && !relayPage && !listed ? ['road'] : [])];
      return { key: p.key, relayPage, clientType, listed, lacks };
    });
    // …and WHERE the presets are stated: the presets directory (watched — an edit takes effect without a restart) or the env
    const source = integrations && typeof integrations.presetSourceOf === 'function' ? integrations.presetSourceOf(m.integration) : null;
    return { base: ROAD.httpsBaseOf(instanceAddress() || ''), relayPages: pages, presets, ...(source ? { presetSource: source } : {}) };
  }
  function kindView(m) {
    const row = rowOf(m);
    return {
      kind: m.kind, label: m.label || m.kind, integration: m.integration || null,
      bindsPerAccount: !!(row && row.bindsPerAccount),
      presets: presetsView(m, row), clientHint: row ? (row.clientHint || null) : null, clientFields: clientFieldDecls(m),
      // the custom branch's console setup (Lark: the registered redirect URL + its three prerequisites) — the registry's declaration
      setup: row && row.setup ? { callbackUrl: row.setup.callbackUrl || null, callbackNote: row.setup.callbackNote || null, prerequisites: (row.setup.prerequisites || []).slice() } : null,
      // lane pod-oauth-callback: where a consent of this type lands when the browser is elsewhere — this instance's route
      // (src/consent-road.js; null without an https address, or for a type whose consent never lands here / signs in by paste)
      consentRoute: consentRouteOf(m, row),
      relayPages: relayPagesOf(m, row),   // lane oauth-relay-road: the addresses an app of this type registers once
      oauthSetup: oauthSetupOf(m, row),   // lane oauth-setup-instructions: the setup card's facts (src/oauth-setup.js)
      // lane channel-row-notices: the push lane's setup steps (the setup card's «Real-time push (optional)», Diagnostics)
      pushSetup: m.pushSetup && Array.isArray(m.pushSetup.steps) ? { steps: m.pushSetup.steps.map((s) => ({ words: s.words, code: s.code || null })), after: m.pushSetup.after || null } : null,
      optionsSchema: (m.OPTIONS || []).map((o) => ({ key: o.key, label: o.label, help: o.help || '', default: o.default === undefined ? '' : o.default, placeholder: o.placeholder || '', choices: Array.isArray(o.choices) ? o.choices.slice() : null, choiceLabels: o.choiceLabels && typeof o.choiceLabels === 'object' ? { ...o.choiceLabels } : null, usedWhen: o.usedWhen && typeof o.usedWhen === 'object' ? JSON.parse(JSON.stringify(o.usedWhen)) : null, ...(o.signIn === true ? { signIn: true } : {}), ...(o.presetFact === true ? { presetFact: true } : {}) })),   // lane oauth-setup-instructions: `signIn` = read at each sign-in; lane gmail-connect-wall: `presetFact` = a preset's admin states it
      receive: m.caps.receive, sendAs: m.caps.sendAs, pushOptIn: !!m.caps.pushOptIn, browserSignIn: !!m.caps.browserSignIn,   // B-e630
    };
  }
  /** This conversation's outbox counts (the digest half; the list is the
   *  outbox broadcast's). */
  function outboxCountsFor(key) {
    const list = proposalsFor(key);
    return { awaiting: list.filter((p) => p.state === 'awaiting-approval').length, unknown: list.filter((p) => p.state === 'unknown').length, latestAt: list.length ? list[0].updatedAt || list[0].at : null };
  }

  /** The vendor's DECLARED name for a record (lane R5): the module's
   *  `vendorNameOf(record)` (a per-record brand), else `caps.vendorName`, else
   *  null (the card then says "the vendor"). Never derived from the kind. */
  function vendorNameOf(rec) {
    let mod = null; try { mod = registry.get(rec.kind); } catch { mod = null; }
    let v = null;
    if (mod && typeof mod.vendorNameOf === 'function') { try { v = mod.vendorNameOf(rec); } catch { v = null; } }
    if (!v && mod && mod.caps) v = mod.caps.vendorName || null;
    return typeof v === 'string' && v.trim() ? v.trim() : null;
  }
  /** ONE adapter row of the digest. It is the record's PUBLIC VIEW: the token
   *  (`auth.tokenEnc`) and the flow's `state` never leave this function. */
  function adapterView(rec, t = now()) {
    const c = registry.capsOf(rec.kind);
    const lane = laneOrScan(rec, {});
    const mod = registry.vendor(rec.kind) || null;
    const decl = (() => { try { return registry.get(rec.kind); } catch { return null; } })();   // lane webhook-l1-server: declared facts
    const st = live.has(rec.id) ? live.get(rec.id).authState : null;
    // The adapter's OWN last answer outranks the record's stamps: a
    // withdrawn application credential is `needs-credentials` whatever
    // the token record says (§14.3).
    const auth = caps.authState(rec, t, { adapterState: st });
    return {
      id: rec.id, kind: rec.kind, label: rec.label, enabled: rec.enabled !== false, builtin: !!rec.builtin,
      // lane webhook-l1-server: the module's DECLARED facts (the panel's remove / list / reach controls read these)
      removable: !decl || decl.removable !== false, listed: !decl || decl.listed !== false, reach: (decl && decl.reach) || 'grants',
      // lane webhook-l2-ui: the capability row's transport — an inbound door (`http-inbound`) ⇒ the panel offers paths + callers
      pushTransport: c.pushTransport || null,
      // r3223 (1): the module's DECLARED note about its own list (the webhook callers: held, or started empty from torn bytes) — the
      // panel words it in the account's section, where a person looks when no path is left
      listNote: decl && typeof decl.listNote === 'function' ? (() => { try { return decl.listNote({ ownDir: path.join(dataDir, 'channels', String(rec.id)) }) || null; } catch { return null; } })() : null,
      // r3: a send here starts a BILLED TURN (the module's declaration) — the
      // composer says so and echoes the count with its Send (`expectWakes`)
      sendStartsTurn: sendStartsTurn(rec),
      // The built-in row's login IS this instance (`self`), never a named
      // user — the seed's `user: 'you'` was an English word on the wire (a3 i18n).
      // `tokenHeld` (verifier r1): does the record HOLD a token — a token-less
      // account (never authenticated / disconnected) may be re-bound by the
      // wizard's credential step; a held one is bound to its credential
      // `renews` (2026-09-26): the adapter says its refresh token is RE-ISSUED
      // on every automatic refresh (Lark: 7 days, sliding) — the card then
      // says nothing until renewals have actually stopped
      auth: { ...auth, self: !!(decl && decl.consent === null), user: decl && decl.consent === null ? null : ((st && st.user) || (rec.auth && rec.auth.user) || null), scopes: (rec.auth && rec.auth.scopes) || [], credentialSource: (st && st.credentialSource) || null, credentialKey: (st && st.credentialKey) || rec.credentialKey || null, tokenHeld: !!(rec.auth && rec.auth.tokenEnc), renews: !!(st && st.renews), renewWindowMs: (st && Number(st.renewWindowMs)) || null,
        // lane channel-row-notices (ADDENDUM 2): a paged consent's numbers — the permissions left in all and the NEXT page's size
        morePending: morePendingOf(rec.auth && rec.auth.morePending), nextPageCount: morePendingOf(rec.auth && rec.auth.nextPageCount) || null },
      lastPass: rec.lastPass || null, consecutiveFailures: rec.consecutiveFailures || 0,
      // 2026-09-26 (lane R2 verify): "last sync" is the last GOOD pass — a
      // failed one stamps `lastPass` too, and the card used to print it as a
      // sync — and the retry instant of a back-off (in memory only) rides the
      // view, so a vendor 429 is said from the FIRST failure
      lastOkAt: Number(rec.lastOkAt) || (rec.lastPass && rec.lastPass.ok ? Number(rec.lastPass.at) || null : null),
      backoffUntil: (() => { const x = live.get(rec.id); return x && x.nextAt > t && rec.lastPass && rec.lastPass.ok === false ? x.nextAt : null; })(),
      // lane R5: WHICH back-off — a vendor RATE refusal (the short ladder, said
      // "Google is limiting the rate · resuming in N s") or a failure — and the
      // strikes / the vendor's own hint; null while no back-off runs
      backoff: (() => { const x = live.get(rec.id); return x && x.nextAt > t && rec.lastPass && rec.lastPass.ok === false ? { kind: x.backoffKind || 'failure', until: x.nextAt, strikes: x.backoffKind === 'rate' ? x.rateStrikes : x.failures, retryAfterSec: x.retryAfterSec } : null; })(),
      // the VENDOR's name as the card says it (a declared label — `caps.vendorName`,
      // or the module's `vendorNameOf(record)` for a per-record brand) — never the kind id
      vendor: vendorNameOf(rec),
      // the per-second pace (drain rule 18): its numbers and the last second's spend
      pace: paceView(rec, live.get(rec.id) || paceCarry.get(rec.id) || null),   // verify r5: a toggled account not yet rebuilt reads its ghost, not zero
      lane: { via: lane.via, why: lane.why, live: !!lane.live, carryContent: !!lane.carryContent },
      sendAs: c.sendAs, receive: c.receive, identityMarking: c.identityMarking,
      // §25: how a send READS in the composer's one line — `draft` = a
      // two-phase adapter drafts in the thread and sends that draft (mail),
      // `direct` = one request; and what would unlock sending here
      sendForm: c.idempotency === 'two-phase' ? 'draft' : 'direct',
      // design 012 (Slack S1): the policy modes the vendor allows (the picker hides the rest), what removing the account
      // does to its local copy, and the first real install's probe list (`setup`, written by the adapter by name)
      policyModes: P.policyModesOf(c), retention: c.retention || 'keep', setup: setupView(rec),
      // B-a085: a reply here may go to EVERYONE on the message it answers (mail — the composer's "Reply all")
      replyAll: c.replyEnvelope === true,
      // lane owner-composer-attach: the adapter's file limits — the composer's chips are judged by them before the send
      sendAttachments: c.sendAttachments || null,
      sendGrant: sendGrantView(rec),
      // lane channel-threads: what unlocks READING reactions (the scope, the console step) + the trickle's minute
      reactionsGrant: reactionsGrantView(rec),
      // lane lark-search-poll: the change feed (its state, mode, measurement, catch-up) + THE ONE GRANT LIST (§5.3)
      feed: feedView(rec, t),
      grants: grantsView(rec),
      consentChain: consentChainOf(rec.id),   // lane lark-consent-chain: the consent pages one press is walking ({page, total}) or null
      // lane channel-names-readable: whether this sign-in may read people's profiles (the kept fact) + the caps row word
      namesReadable: caps.namesView(rec.namesReadable),
      names: caps.namesRow(rec.namesReadable),
      reactionPolicy: P.reactionPolicyOf(rec.reactionPolicy),
      judge: rec.judge === 'never' ? 'never' : null,   // lane decision-attention: the account's "never judge" (design §2.8)
      agentDirectory: ACL.directoryOf(rec),   // lane channel-agent-watch W2: may agents see the list of conversations (groups / single chats)
      directoryClass: registry.has(rec.kind) && registry.capsOf(rec.kind).directoryClass === 'single' ? 'single' : 'kind',   // 主开发 r8849: the class its adapter declares — the Edit dialog draws only the switch that covers something here
      reactions: (() => { const x = live.get(rec.id); const m = x ? Drain.rxMinuteAt(x.rxMinute, t) : { n: 0 }; return { read: reactionsRow(registry.capsOf(rec.kind)).read, add: !!reactionsRow(registry.capsOf(rec.kind)).add, perMinute: reactionsPerMin(), listedThisMinute: m.n, calls60s: x ? (x.rxCalls || []).filter((y) => t - y < 60e3).length : 0 }; })(),
      // P1: what the panel's connect / re-authorize / options controls read.
      connectable: !!mod,
      integration: mod ? mod.integration || null : null,
      // THE ACCOUNT MODEL (2026-09-22): which credential THIS account is bound
      // to (`cluster:<k>` / `own` / null = legacy, follows the row's pick),
      // its label (a preset's env label; `own` is worded by the client), the
      // facts resolved FOR THAT KEY, and every credential a further account
      // of this kind may bind to (the wizard's credential step, shown only
      // when more than one is offered).
      credentialKey: rec.credentialKey || null,
      credentialLabel: mod ? credentialLabelFor(mod.integration, rec.credentialKey || null) : null,
      credential: mod ? credentialFactsFor(rec) : null,
      credentials: mod ? offeredCredentials(mod.integration) : [],
      // r4 (design-integrations-per-account §2.2–§2.5): the account dialog's
      // `OAuth client` field — the presets `{key,label}` the one env reader
      // offers, the row's hint line and the custom client's two field
      // declarations; `customClient` = THIS account's own client as the card
      // may show it (the id, the secret MASKED — the Edit dialog's prefilled
      // secret comes from the owner-only config route, D3, never from here).
      bindsPerAccount: !!(mod && rowOf(mod) && rowOf(mod).bindsPerAccount),
      presets: mod ? presetsView(mod, rowOf(mod)) : [],
      clientHint: mod && rowOf(mod) ? (rowOf(mod).clientHint || null) : null,
      clientFields: mod ? clientFieldDecls(mod) : null,
      customClient: customClientView(rec),
      // the row's CURRENT pick = what a further account of this kind is bound
      // to unless the wizard says otherwise (c2: the credential step's
      // pre-picked radio) — never this account's own key
      credentialDefault: mod ? defaultCredentialKey(mod.integration) : null,
      flow: safeFlow(flows.runningFor(rec.id)),
      lastAuthError: rec.lastAuthError || null, lastAuthAt: rec.lastAuthAt || null,
      lastAuthNote: rec.lastAuthNote && rec.lastAuthNote.code ? { code: String(rec.lastAuthNote.code), at: rec.lastAuthNote.at || null } : null,   // lane slack-grid-identity: what the last sign-in learned (a code the card words)
      failureItem: rec.failureItem ? { id: rec.failureItem.id, code: rec.failureItem.code, at: rec.failureItem.at } : null,
      // lane channel-reauth-visible: THE DEAD SIGN-IN — authState 'expired' | 'pending' (a consent in flight) | 'ok', its cause, since when
      ...caps.signinView(rec, { running: !!(flows.runningFor(rec.id) || {}).running }),
      // P1b: the push lane's public half (null = no push lane); the panel
      // composes the sentence with `pushLaneText` in the device's language.
      push: pushView(rec, t),
      // 2026-09-26 (the aggregated IM): the vendor budget, the scheduler's
      // census, the attachment cache and the account / pattern grains — all
      // STRUCTURE the card words
      budget: budgetView(rec, live.get(rec.id) || paceCarry.get(rec.id) || null, t),
      scheduler: schedulerView(rec, t),
      attachments: { ...store.attachmentUsage(rec.id), budgetBytes: attachmentBudgetBytes(), fetch: registry.capsOf(rec.kind).attachments === 'fetch' },
      linkedAt: rec.linkedAt || null,
      // R4: the ACCOUNT grain's two lists (`accountGrain`; `assignment` = the
      // same view, the pre-split name a legacy reader asks for) and every
      // rule with its own two lists
      // lane held-except-doors r2 (主开发's acceptance, BLOCKER): a grain holding only exceptions is DRAWN (its 除了 kept from an
      // earlier grant — the dialog shows it and its ✕ names the removal; hidden, every later Save left it out unnamed)
      accountGrain: accountGrainOf(rec.id) && (heldRead(accountGrainOf(rec.id)).access.length || heldRead(accountGrainOf(rec.id)).watchers.length || accountGrainOf(rec.id).except.length || accountGrainOf(rec.id).watchExcept.length) ? grainView(rec, accountGrainOf(rec.id), t) : null,   // r5: the one reader
      assignment: accountGrainOf(rec.id) && (heldRead(accountGrainOf(rec.id)).access.length || heldRead(accountGrainOf(rec.id)).watchers.length) ? grainView(rec, accountGrainOf(rec.id), t) : null,
      patterns: patternsOf(rec.id).map((pa) => grainView(rec, pa, t)),
      // R4 (B-6acc): the ACCOUNT's sending policy (what a composed message reads, the Grant access dialog's `send` cap)
      policy: policyFor(rec, null),
      // P4: the §21-item-3 proof (a real send's observed sender_type) and the
      // per-channel honesty switch as the panel draws them.
      identityObserved: rec.identityObserved ? { ...rec.identityObserved } : null,
      senderHonestyLine: c.sendAs.length && c.honestyLine !== 'never' ? { record: rec.senderHonestyLine === true ? true : rec.senderHonestyLine === false ? false : null, effective: honestyLineFor(rec) } : null,
      rawApi: !!(mod && mod.api),   // lane channel-vendor-one-file: the account menu's "API access…" row reads this, never a kind
      options: viewOptions(mod, rec),
      optionsSchema: (mod && mod.OPTIONS ? mod.OPTIONS : []).map((o) => ({ key: o.key, label: o.label, help: o.help || '', default: o.default === undefined ? '' : o.default, placeholder: o.placeholder || '', choices: Array.isArray(o.choices) ? o.choices.slice() : null, choiceLabels: o.choiceLabels && typeof o.choiceLabels === 'object' ? { ...o.choiceLabels } : null, usedWhen: o.usedWhen && typeof o.usedWhen === 'object' ? JSON.parse(JSON.stringify(o.usedWhen)) : null, ...(o.signIn === true ? { signIn: true } : {}), ...(o.presetFact === true ? { presetFact: true } : {}) })),   // lane oauth-setup-instructions: `signIn` = read at each sign-in; lane gmail-connect-wall: `presetFact` = a preset's admin states it
    };
  }

  /** The account's scheduler census computed from EVERY row at instant `t` (the card's "N conversations · M unread"
   *  line and the tiers' counts) — THE DEFINITION the kept census below is held to; reached only by `schedulerExact`
   *  (the gates), never by a pass (lane scheduler-census-index). */
  function schedulerScan(rec, t = now()) {
    const out = { conversations: 0, unread: 0, hot: 0, warm: 0, cold: 0, paused: 0, overridden: 0, unlisted: 0, due: 0, lastDiscoveryAt: null, discovering: false, firstIngest: null };
    let walked = 0, reading = 0;   // lane R5: the first-read census — conversations being read (not paused, not refused by the vendor) and those walked once
    const T = tiers();
    const c = registry.capsOf(rec.kind);
    const lane = laneOrScan(rec, {});
    for (const en of Object.values(store.index.live())) {
      censusIxStats.rowsRead++;
      if (!en || en.adapterId !== rec.id) continue;
      if (en.unlistedAt) { out.unlisted++; continue; }
      out.conversations++;
      out.unread += Number(en.unread) || 0;
      const cad = caps.cadenceFor(c, lane, en, t, { tiers: T, watched: isWatched(en.key, t) });
      if (cad.paused) out.paused++; else if (cad.tier === 'hot') out.hot++; else if (cad.tier === 'warm') out.warm++; else out.cold++;
      if (cad.source === 'override') out.overridden++;
      const last = Number(laneOf(en).lastPollAt) || 0;
      if (!cad.paused && cad.seconds && last + cad.seconds * 1000 <= t) out.due++;
      if (!cad.paused && !(en.lane && en.lane.lastError)) { reading++; if (en.walkedAt) walked++; }
    }
    return finishCensus(rec, out, walked, reading);
  }
  function finishCensus(rec, out, walked, reading) {
    const e = live.get(rec.id) || null;
    if (e) { out.lastDiscoveryAt = e.disc.lastCompleteAt || null; out.discovering = !!e.disc.cursor; }
    // lane R5: THE FIRST READ — every listed conversation's first complete walk
    // (`walkedAt`), and at the pace how long the rest takes; null once done
    if (reading && walked < reading) {
      const pv = paceView(rec, e);
      const left = reading - walked;
      out.firstIngest = { done: walked, total: reading, etaSec: pv && pv.unitsPerSec > 0 ? Math.ceil((left * pv.fetchUnits) / pv.unitsPerSec) : null };
    }
    return out;
  }
  /** THE PACED CENSUS (B-f32b r2 — the coordinator's ruling, 2026-10-03): every broadcast walked every row of every
   *  account to count its tiers by the clock — ~90 ms per broadcast at 50 274 rows, 95 % of a window open once the
   *  index copies were gone. What a user's action moves stays EXACT on every broadcast (the kept row facts: listed,
   *  unread, unlisted, paused, overridden, the first read); the CLOCK counts (hot / warm / cold / due) are walked at
   *  most once per `censusEveryMs` per account. A broadcast inside the window reads the last walk and arms ONE trailing
   *  walk + broadcast at the window's end (never from a trailing broadcast itself), so the card settles exact. */
  const censusTimed = new Map();   // adapterId → { at, hot, warm, cold, due, timer }
  const censusCount = new Map();   // adapterId → clock walks (the gates)
  let censusTrailing = false;
  function clockCensus(rec, t) {
    let c = censusTimed.get(rec.id);
    if (c && t >= c.at && t - c.at < censusEveryMs) {
      if (!c.timer && !censusTrailing && !stopped) c.timer = censusTimer(() => censusTrail(rec.id), c.at + censusEveryMs - t);
      return c;
    }
    if (c && c.timer) { try { c.timer.cancel(); } catch { } }
    const s = clockIndexed(rec, t);
    c = { at: t, hot: s.hot, warm: s.warm, cold: s.cold, due: s.due, timer: null };
    censusTimed.set(rec.id, c);
    censusCount.set(rec.id, (censusCount.get(rec.id) || 0) + 1);
    return c;
  }
  /** THE CENSUS INDEX (lane scheduler-census-index, B-7978 — 2026-10-07: the card's clock counts walked every row of
   *  the index for every account, ≈ 270 ms a pass at 90 298 rows, the pass's last O(rows) term). Per account: each
   *  row's JUDGEMENT (src/channel-census.js `rowClock`: its class, due, and the instant until which both hold) and the
   *  counters they sum to. A census re-judges the rows a write touched (`markDue`: an index write, a poll stamp, a
   *  watch start) and the rows whose instant the clock passed (`order`, soonest first) — O(touched + crossed), never
   *  O(rows). Built in ONE O(rows) pass when absent / stale (a whole-map write) / its shared inputs changed (the tier
   *  settings; the lane — the due index's signature) / the clock went back / a mass write (as the due index). */
  // `rowsRead` = every row a census looked at, either path (the build counts too — the gates' work meter); since B-dfa4 cut 1 a
  // build reads its OWN account's rows (rowsOf), so it counts those, never another account's
  const censusIxStats = { builds: 0, rejudged: 0, rowsRead: 0, lastBuildMs: 0, merges: 0, crossedMerges: 0 };
  function censusJudge(rec, lane, en, t, T) {
    if (!en || en.adapterId !== rec.id || en.unlistedAt) return null;
    const cad = caps.cadenceFor(registry.capsOf(rec.kind), lane, en, t, { tiers: T, watched: isWatched(en.key, t) });
    const j = Census.rowClock({ paused: cad.paused, tier: cad.tier, seconds: cad.seconds, lastPollAt: Number(laneOf(en).lastPollAt) || 0, tierUntil: caps.tierUntil(en, t, { tiers: T }), watchUntil: watching.get(en.key) || 0 }, t);
    j.key = en.key;
    return j;
  }
  function censusPut(cx, j) {
    cx.rows.set(j.key, j);
    if (j.at === Infinity) return;
    let lo = 0, hi = cx.order.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (Census.untilCmp(cx.order[m], j) < 0) lo = m + 1; else hi = m; }
    cx.order.splice(lo, 0, j);
  }
  function censusDrop(cx, key) {
    const j = cx.rows.get(key);
    if (!j) return null;
    cx.rows.delete(key);
    if (j.at !== Infinity) {
      let lo = 0, hi = cx.order.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (Census.untilCmp(cx.order[m], j) < 0) lo = m + 1; else hi = m; }
      if (cx.order[lo] === j) cx.order.splice(lo, 1);
    }
    return j;
  }
  function censusRejudge(rec, cx, key, t, T) {
    const was = censusDrop(cx, key);
    const j = censusJudge(rec, cx.lane, store.index.peek(key), t, T);
    Census.censusStep(cx.kept, was, j);
    if (j) censusPut(cx, j);
    censusIxStats.rejudged++; censusIxStats.rowsRead++;
  }
  /** B-dfa4 cut 4: MANY rows re-judged at once — read from the live rows (read-only, never a deep copy each), the order
   *  filtered once and merged with their fresh judgements (mergeSorted): the same index as censusRejudge row by row. */
  function censusRejudgeMany(rec, cx, keys, t, T) {
    if (keys.length <= MOVE_ONE) { for (const k of keys) censusRejudge(rec, cx, k, t, T); return; }
    const rows = store.index.rows(), gone = new Set(), adds = [];
    for (const key of keys) {   // cx.dirty's keys: each once
      const was = cx.rows.get(key) || null;
      if (was) { cx.rows.delete(key); if (was.at !== Infinity) gone.add(was); }
      const j = censusJudge(rec, cx.lane, rows[key], t, T);
      Census.censusStep(cx.kept, was, j);
      if (j) { cx.rows.set(j.key, j); if (j.at !== Infinity) adds.push(j); }
      censusIxStats.rejudged++; censusIxStats.rowsRead++;
    }
    cx.order = mergeSorted(cx.order, adds.sort(Census.untilCmp), Census.untilCmp, gone);
    censusIxStats.merges++;
  }
  /** ONE row into an account's census index being built (the build's, and the warm-up's — B-dfa4 cut 4). */
  function censusAdd(rec, cx, en, t, T) {
    censusIxStats.rowsRead++;
    if (!en || en.adapterId !== rec.id) return;
    const j = censusJudge(rec, cx.lane, en, t, T);
    if (!j) return;
    Census.censusStep(cx.kept, null, j);
    cx.rows.set(j.key, j);
    if (j.at !== Infinity) cx.order.push(j);
  }
  const censusSig = (T, lane) => JSON.stringify([T, lane.via, lane.pollCadence, lane.why || null, lane.feedSeconds || null]);
  /** The account's clock counters at `t` ({hot, warm, cold, due} — what `schedulerScan` counts), from the index. */
  function clockIndexed(rec, t) {
    const T = tiers();
    const lane = laneOrScan(rec, {});
    const sig = censusSig(T, lane);
    let cx = censusIx.get(rec.id);
    if (!cx || cx.stale || cx.sig !== sig || t < cx.t || cx.dirty.size > (cx.rows.size >> 3) + 256) {
      const t0 = Date.now();
      cx = { sig, t, lane, kept: Census.emptyCounts(), rows: new Map(), order: [], dirty: new Set(), stale: false };
      for (const en of store.index.rowsOf(rec.id)) censusAdd(rec, cx, en, t, T);   // B-dfa4 cut 1: the build reads this account's rows (at boot: once per account, each its own)
      cx.order.sort(Census.untilCmp);
      censusIx.set(rec.id, cx);
      censusIxStats.builds++; censusIxStats.lastBuildMs = Date.now() - t0;
      return { ...cx.kept };
    }
    cx.lane = lane;
    if (cx.dirty.size) { const ks = [...cx.dirty]; cx.dirty.clear(); censusRejudgeMany(rec, cx, ks, t, T); }   // B-dfa4 cut 4: one merge of the order
    // the rows whose judgement the clock passed: taken off the head once, re-judged at `t` (each re-keys past `t`)
    let n = 0;
    while (n < cx.order.length && Census.expired(cx.order[n], t)) n++;
    if (n) {
      const crossed = cx.order.splice(0, n);
      // B-dfa4 cut 4: read from the live rows (read-only, no copy each), placed back by ONE merge when many crossed at once
      const rows = store.index.rows(), back = [];
      for (const j of crossed) { if (cx.rows.get(j.key) === j) cx.rows.delete(j.key); else continue; const now2 = censusJudge(rec, lane, rows[j.key], t, T); Census.censusStep(cx.kept, j, now2); if (now2) back.push(now2); censusIxStats.rejudged++; censusIxStats.rowsRead++; }
      if (back.length <= MOVE_ONE) for (const j of back) censusPut(cx, j);
      else { const adds = []; for (const j of back) { cx.rows.set(j.key, j); if (j.at !== Infinity) adds.push(j); } cx.order = mergeSorted(cx.order, adds.sort(Census.untilCmp), Census.untilCmp); censusIxStats.merges++; censusIxStats.crossedMerges++; }
    }
    cx.t = t;
    return { ...cx.kept };
  }
  function censusTrail(id) {
    const c = censusTimed.get(id);
    if (!c) return;
    c.timer = null;
    if (stopped) return;
    censusTimed.delete(id);   // the trailing walk happens even when a timer fires a hair early
    censusTrailing = true;
    try { notify([], { full: false }); } finally { censusTrailing = false; }
  }
  function schedulerView(rec, t = now()) {
    const c = clockCensus(rec, t);
    return schedulerOf(rec, c);
  }
  /** The card's census from the kept row facts + clock counters `c`. */
  function schedulerOf(rec, c) {
    const f = rowFactsNow().get(rec.id) || {};
    const out = { conversations: f.conversations || 0, unread: f.unread || 0, hot: c.hot, warm: c.warm, cold: c.cold, paused: f.paused || 0, overridden: f.overridden || 0, unlisted: f.unlisted || 0, due: c.due, lastDiscoveryAt: null, discovering: false, firstIngest: null };
    return finishCensus(rec, out, f.walked || 0, f.reading || 0);
  }

  /** ONE broadcast per pass, carrying the recomputed RESULT — never one per
   *  message, and never a bare "something changed" (the cache-invalidation
   *  law: one dirty signal, one computation). */
  // ── B-dfa4 cut 4: THE FIRST DIGEST'S WARM-UP ───────────────────────────
  // The first full digest after a boot built three kept indexes whole in ITS turn (0.35 s on 96 500 rows, measured): the row
  // facts' sums (rowKept), the first read's kept facts (firstKept) and each account's census index (censusIx). On an index of
  // more than WALK.syncRows rows they are now built in slices from the turn after start() (walkSliced), over a STATED SNAPSHOT
  // of the rows and one clock instant; a row touched meanwhile is re-read by each index's own incremental road at its first
  // read after the landing; a whole-map touch STARTS IT AGAIN (DIGEST_WARM_RESTARTS times — then said once, and the first read
  // builds whole). THE LANDING installs each index unless a reader built it whole meanwhile. ITS READERS WAIT: GET
  // /api/channels awaits digestReady() (bounded); a broadcast asked meanwhile is made ONCE at the landing (the changed keys
  // merged); a synchronous digest() before the landing builds whole — the release's road, never a partial answer.
  const DIGEST_WARM_RESTARTS = 3;
  const digestWarmStats = { sliced: 0, slices: 0, maxSliceMs: 0, walkMs: 0, restarts: 0, gaveUp: 0, deferred: 0, reread: 0, landMs: 0, notifyMs: 0, boundPassed: 0, finished: 0, finishRows: 0, finishMs: 0 };   // landMs / notifyMs: the landing turn's own cost (its sorts; the deferred broadcast)
  let digestWarm = null;   // { touched: Set<key>, whole, promise, pending: {changed: Set, full} }
  store.index.onTouch((k) => { if (!digestWarm) return; if (k === null) digestWarm.whole = true; else digestWarm.touched.add(String(k)); });
  /** Resolves when the first digest's indexes are warm (at once when no warm-up runs). */
  // r829 (1): ONE BOUND for every reader that waits on it — GET /api/channels (digestReady's `boundMs`) and a broadcast asked
  // meanwhile (made at the bound, whole, if the landing has not come): DIGEST_WAIT_MS (a suite's `walk.digestWaitMs`)
  const DIGEST_WAIT_MS = (walk && Number.isFinite(walk.digestWaitMs)) ? walk.digestWaitMs : 5000;
  // the bound's TIMER (a suite's `walk.digestTimer(fn, ms) → {cancel}`, as censusTimer: a leg PLACES the bound's passing, never
  // waits it out on the wall clock); the default an unref'd setTimeout
  const digestTimer = (walk && typeof walk.digestTimer === 'function') ? walk.digestTimer : (fn, ms) => { const tm = setTimeout(fn, ms); if (tm.unref) tm.unref(); return { cancel: () => clearTimeout(tm) }; };
  /** Resolves true when the first digest's indexes are warm (at once when no warm-up runs), false at `boundMs` (the reader
   *  then builds whole — the release's road, never a partial answer). */
  const digestReady = ({ boundMs = null } = {}) => {
    if (!digestWarm) return Promise.resolve(true);
    if (digestWarm.boundPassed) return Promise.resolve(false);   // the bound has passed: the readers build whole now
    const landed = digestWarm.promise.then(() => true, () => true);
    if (boundMs === null) boundMs = Math.max(0, digestWarm.startedAt + DIGEST_WAIT_MS - Date.now());   // ONE deadline: the warm-up's start + the bound
    if (!Number.isFinite(boundMs)) return landed;
    let tm = null;
    const job = digestWarm;   // B-dfa4 r5450 hold (iii): AT THE BOUND the reader FINISHES the warm-up's rows left in its own turn (never a second whole pass)
    return Promise.race([landed, new Promise((r) => { tm = digestTimer(() => r(digestWarm !== job ? !!job.finished : digestWarmFinish(job)), boundMs); })]).finally(() => { if (tm) tm.cancel(); });
  };
  /** B-dfa4 (主开发 r5450, hold (iii): 1.1–1.3 s five seconds after a start on the owner's hub): AT THE BOUND THE READER FINISHES THE
   *  WARM-UP's ROWS LEFT in its own turn — the current walk from its next row, then the walks not begun, each over the attempt's own
   *  STATED SNAPSHOT — and lands them (the rows touched since the snapshot each index's dirty rows, as the async landing): never a
   *  second whole pass, the same answer. The broadcasts asked meanwhile go out at once, on the landed indexes. → true when it landed;
   *  false (the release's road: the reader builds whole) when no attempt stands or a whole touch has staled its snapshot. */
  function digestWarmFinish(job) {
    if (!job || digestWarm !== job || stopped || job.finished || job.whole || !job.state || !job.state.land) return false;
    const st = job.state, f0 = Date.now();
    let n = 0;
    for (let p = st.phase; p < st.phases.length; p++) {
      const ph = st.phases[p];
      for (let i = p === st.phase ? st.next : 0; i < st.keys.length; i++) { ph.fn(st.keys[i]); n++; }
    }
    st.phase = st.phases.length; st.next = 0;
    job.finished = true;
    st.land();
    digestWarm = null;   // the readers read the landed indexes now; the async walk stops at its next look (alive)
    digestWarmStats.finished++; digestWarmStats.finishRows += n; digestWarmStats.finishMs = Date.now() - f0;
    if (job.boundTimer) { job.boundTimer.cancel(); job.boundTimer = null; }
    const p = job.pending; job.pending = null;
    if (p && !stopped) notify([...p.changed], { full: p.full ? true : (p.asked || !p.changed.size ? null : false) });   // the broadcasts asked meanwhile: ONE, now
    return true;
  }
  function digestWarmStart({ syncRows = WALK.syncRows, sliceMs = WALK.sliceMs, onSlice = WALK.onSlice } = {}) {
    if (digestWarm) return digestWarm.promise;
    let n = 0; for (const k in store.index.rows()) if (++n > syncRows) break;
    if (n <= syncRows) return Promise.resolve(false);   // a small index: its first read builds in its own turn, as before
    const job = { touched: new Set(), dueOnly: new Set(), whole: false, pending: null, promise: null, boundTimer: null, boundPassed: false, startedAt: Date.now() };
    digestWarm = job;
    const tap = (k) => { if (digestWarm !== job) return; if (k === null) job.whole = true; else job.dueOnly.add(k); };   // r829 (2): the census's alone (a stamp, a watch: nothing the row facts or the first read reads)
    markDueTaps.add(tap);
    job.promise = (async () => {
      try {
        const w0 = Date.now();
        for (let attempt = 0; ; attempt++) {
          if (stopped || digestWarm !== job) return false;
          if (attempt >= DIGEST_WARM_RESTARTS) { digestWarmStats.gaveUp++; log.warn(`[channels] the first digest's warm-up was started again ${attempt} times by whole-map writes — the first read builds its indexes whole`); return false; }
          job.whole = false; job.touched = new Set(); job.dueOnly = new Set();   // each attempt walks a fresh snapshot
          const t0 = now(), ctx = viewCtx(t0), T = tiers();
          const rows = store.index.rows(), keys = Object.keys(rows);
          const alive = () => !stopped && digestWarm === job && !job.whole && !job.finished;
          const opts = (what) => ({ what, sliceMs, onSlice, stats: digestWarmStats, alive });
          // the three indexes' builds over this attempt's own snapshot; each account's census index (clockIndexed's build) set up
          // here, at the attempt's start (B-dfa4 r5450 hold (iii): a reader at the bound may finish any walk of the three)
          const rf = new Map(), by = new Map();
          const fk2 = { facts: new Set(), heads: new Map(), at: new Map(), odd: new Set() };
          const cxs = new Map(), recOf = new Map();
          for (const rec of adapterRecords().adapters) { const lane = laneOrScan(rec, {}); cxs.set(rec.id, { sig: censusSig(T, lane), t: t0, lane, kept: Census.emptyCounts(), rows: new Map(), order: [], dirty: new Set(), stale: false }); recOf.set(rec.id, rec); }
          // (1) the row facts' sums (rowFactsNow's re-sum); (2) the first read's kept facts (firstFacts' build); (3) each account's
          // census index: ONE walk over this attempt's own snapshot, each row to its account's index (the round wv9avukxt (15) + its
          // fresh read: never the store's keysOf — before its per-account keys land, or after a whole touch voided them, a
          // synchronous keysOf builds every account's keys in its own turn)
          const st = job.state = { keys, phase: 0, next: 0, phases: [
            { what: 'row-facts', fn: (k) => { const f = rowFacts(rows[k]); if (f) { rf.set(k, f); addFacts(f, 1, by); } } },
            { what: 'first-read', fn: (mk) => fkPlace(fk2, mk, rows[mk], ctx, t0) },
            { what: 'census', fn: (k) => { const en = rows[k]; const cx = en && cxs.get(en.adapterId); if (cx) censusAdd(recOf.get(en.adapterId), cx, en, t0, T); } },
          ], land: null };
          // THE LANDING, one turn: each index installed unless a reader built it whole meanwhile; the rows touched since the
          // snapshot are each index's dirty rows (re-read at its first read) — the async road's and the bound's finish alike
          st.land = () => {
            const l0 = Date.now(), touched = job.touched, dueOnly = job.dueOnly;
            digestWarmStats.reread += touched.size + [...dueOnly].filter((k) => !touched.has(k)).length;
            if (rowKept.stale === null) { rowKept.rows = rf; rowKept.by = by; rowKept.at = t0; rowKept.stale = new Set(touched); rowKept.built = true; }
            if (!firstKept.built) {
              for (const arr of fk2.heads.values()) arr.sort(headCmp);
              firstKept.facts = fk2.facts; firstKept.heads = fk2.heads; firstKept.at = fk2.at; firstKept.odd = fk2.odd;
              firstKept.ob = new Map(); for (const [k, ob] of ctx.outbox) firstKept.ob.set(k, obFact(ob));   // the snapshot's outbox: a change since is re-checked at the read
              firstKept.dirty = new Set(touched); firstKept.t = t0; firstKept.built = true; firstKept.stats.builds++;
            }
            for (const [id, cx] of cxs) {
              const cur = censusIx.get(id);
              if (cur && !cur.stale) continue;   // a reader built it meanwhile
              cx.order.sort(Census.untilCmp);
              for (const k of touched) if (k.startsWith(id + '/')) cx.dirty.add(k);
              for (const k of dueOnly) if (k.startsWith(id + '/')) cx.dirty.add(k);   // r829 (2): the due signals — the census's alone
              censusIx.set(id, cx); censusIxStats.builds++;
            }
            digestWarmStats.landMs = Date.now() - l0;
          };
          let done = true;
          for (let p = 0; p < st.phases.length && done; p++) {
            st.phase = p; st.next = 0;
            const ph = st.phases[p];
            done = (await walkSliced(keys, (k, i) => { ph.fn(k); st.next = i + 1; }, opts(ph.what))).done;
          }
          if (job.finished) return true;   // a reader at the bound finished the rows left and landed them (digestWarmFinish)
          if (!done) { if (stopped || digestWarm !== job) return false; digestWarmStats.restarts++; continue; }   // a whole touch: AGAIN
          if (job.whole) { digestWarmStats.restarts++; continue; }   // B-dfa4 r5495 (3): a whole touch between the last slice and the landing: AGAIN
          st.land();
          digestWarmStats.sliced++; digestWarmStats.walkMs = Date.now() - w0;
          return true;
        }
      } finally {
        markDueTaps.delete(tap);
        if (job.boundTimer) { job.boundTimer.cancel(); job.boundTimer = null; }
        if (digestWarm === job) digestWarm = null;
        const p = job.pending; job.pending = null;
        if (p && !stopped) { const n0 = Date.now(); notify([...p.changed], { full: p.full ? true : (p.asked || !p.changed.size ? null : false) }); digestWarmStats.notifyMs = Date.now() - n0; }   // the broadcasts asked meanwhile: ONE, now
      }
    })();
    return job.promise;
  }
  function notify(changed = [], { full = null, extra = null } = {}) {
    // B-dfa4 cut 4: during the first digest's warm-up a broadcast waits for its landing (merged: the changed keys, full if any
    // asked full) — never a whole build of its indexes in this turn; one carrying side patches (`extra`) goes now
    if (digestWarm && !extra && !digestWarm.boundPassed) {
      if (!digestWarm.pending) {   // r829 (1): the first deferred ask arms the bound — past it the asks go out now (whole), the rest unwaited
        const job = digestWarm;
        job.boundTimer = digestTimer(() => { if (digestWarm !== job) return; digestWarmStats.boundPassed++; if (digestWarmFinish(job)) return; job.boundPassed = true; const q = job.pending; job.pending = null; if (q && !stopped) notify([...q.changed], { full: q.full ? true : (q.asked || !q.changed.size ? null : false) }); }, Math.max(0, job.startedAt + DIGEST_WAIT_MS - Date.now()));
      }
      const p = digestWarm.pending || (digestWarm.pending = { changed: new Set(), full: false, asked: false });
      for (const c of Array.isArray(changed) ? changed : []) if (c) p.changed.add(String(c));
      if (full === true || (full === null && !(Array.isArray(changed) && changed.length))) p.full = true;
      if (full === null) p.asked = true;   // an ask that left the choice to notify's own rule (keys that resolve to nothing ⇒ whole)
      digestWarmStats.deferred++;
      return;
    }
    try {
      // 2026-09-26: a broadcast carries the CHANGED conversations only
      // (`partial`), the adapters and the totals always; the whole digest
      // only for a structural change (`full`) or too many rows to name. A
      // bare convId (a caller that predates account ids in keys) names every
      // account's conversation of that id.
      const liveIx = store.index.live();
      const keys = [];
      for (const c of Array.isArray(changed) ? changed : []) {
        const k = String(c || '');
        if (!k) continue;
        if (liveIx[k]) { keys.push(k); continue; }
        for (const kk of Object.keys(liveIx)) if (kk.endsWith('/' + k) && liveIx[kk].id === k) keys.push(kk);
      }
      const uniq = [...new Set(keys)];
      // `full` unset: naming nothing is an ACCOUNT-level change (auth, push,
      // enable, options, assignment grains) the rows may reflect ⇒ the whole
      // digest; a pass that changed nothing says `{full:false}` explicitly
      const partial = !(full === null ? uniq.length === 0 : full) && uniq.length <= PARTIAL_MAX;
      // design 008: a non-partial broadcast is the FIRST READ's shape (bounded) — "what you show may be stale"; the
      // client re-reads the list on screen (src/lib/channel-rows.js `applyBroadcast`), never every row
      const d = digest(partial ? { keys: uniq } : { scope: 'first' });
      // lane channel-threads: a SIDE change (reactions) / a thread's stats ride the SAME message as the RESULT —
      // `patches: {[convKey]: {[vendorId]: {reactions}}}`, `threads: {[convKey]: {[threadKey]: {count, lastAt}}}`,
      // `rereadReactions: [convKey]` past the patch bound — the window applies them IN PLACE (no new message type);
      // `revised: {[convKey]: {[vendorId]: <the row's read shape>}}` (lane channel-record-revisions) — a recall / an edit redrawn in place
      const more = extra && typeof extra === 'object' ? extra : {};
      broadcast({ type: 'channels-updated', changed: uniq.map((k) => liveIx[k] ? liveIx[k].id : k.slice(k.indexOf('/') + 1)), changedKeys: uniq, partial, digest: d, ...(more.patches ? { patches: more.patches } : {}), ...(more.revised ? { revised: more.revised } : {}), ...(more.threads ? { threads: more.threads } : {}), ...(more.rereadReactions && more.rereadReactions.length ? { rereadReactions: more.rereadReactions } : {}), ...(more.authors ? { authors: more.authors } : {}) });
    } catch (err) { console.warn('[channels] broadcast failed:', err && err.message); }
  }

  // ── P1b: THE PUSH LANES — armed by the engine, judged by the resolver ────
  /** The record's `push` half, healed to the P1b shape (records seeded
   *  before it existed carry no `samples`). */
  function pushRow(rec) {
    if (!rec.push || typeof rec.push !== 'object') rec.push = { enabled: true, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null };
    if (!Array.isArray(rec.push.samples)) rec.push.samples = [];
    if (!caps.PUSH_CLAIMS.includes(rec.push.claimedExclusive)) rec.push.claimedExclusive = 'unknown';
    return rec.push;
  }
  /** Is a lane WANTED for this record right now: a push adapter with a live
   *  half, enabled, its switch on (an opt-in lane needs an explicit `true`),
   *  and a credential it can connect WITH. */
  function pushWanted(rec, e) {
    const c = registry.capsOf(rec.kind);
    if (c.receive !== 'push' || !e.adapter.live || typeof e.adapter.live.start !== 'function') return false;
    if (rec.enabled === false) return false;
    const p = pushRow(rec);
    if (p.enabled === false || (c.pushOptIn && p.enabled !== true)) return false;
    return !!(e.authState && e.authState.state === 'connected');
  }
  function armPush(rec, e) {
    const p = pushRow(rec);
    const token = {};
    e.liveToken = token;
    let handle;
    try {
      handle = e.adapter.live.start({
        onState: (st) => { if (e.liveToken !== token) return; onPushState(rec, e, st || {}); },
        onEvent: (ev) => { if (e.liveToken !== token) return { ok: false, why: 'stopped' }; return onPushEvent(rec, e, ev || {}); },
      });
    } catch (err) {
      e.liveToken = null;
      p.state = 'unavailable'; p.lastStateWhy = `live.start threw: ${(err && err.message) || err}`; p.lastStateAt = now();
      log.warn(`[channels] ${rec.id}: push lane could not start: ${p.lastStateWhy}`);
      return;
    }
    e.liveHandle = handle;
    log.log(`[channels] ${rec.id}: push lane armed (${registry.capsOf(rec.kind).pushTransport}, declared ${p.claimedExclusive})`);
  }
  function disarmPush(e, why = 'stopped') {
    const h = e.liveHandle;
    e.liveHandle = null; e.liveToken = null;
    if (e.kickTimer) { clearTimeout(e.kickTimer); e.kickTimer = null; }
    if (h) { try { h.stop(why); } catch (err) { log.warn(`[channels] ${e.record && e.record.id}: push lane stop threw: ${(err && err.message) || err}`); } }
  }
  /** Arm every lane that is wanted and stop every one that is not — called
   *  by the tick and by the mutations that change the answer. */
  async function syncPushLanes() {
    if (indexHeld()) return;   // B-f276: no live lane is armed while the list is held (a sign-in's landing, an option, the tick)
    if (stopped) return;
    for (const rec of adapterRecords().adapters) {
      if (registry.capsOf(rec.kind).receive !== 'push') continue;
      const e = adapterFor(rec);
      if (rec.enabled !== false && !e.authState) await refreshAuth(e);
      if (stopped) return;
      const want = pushWanted(rec, e);
      if (want && !e.liveHandle) armPush(rec, e);
      else if (!want && e.liveHandle) disarmPush(e, rec.enabled === false ? 'adapter disabled' : 'push switched off');
    }
  }
  /** `push.contentSince`: the instant the lane began CARRYING CONTENT, kept in
   *  step with the resolver's answer — the measurement judges only records
   *  stamped after it. Returns the resolver's lane. */
  function syncContentSince(rec) {
    if (registry.capsOf(rec.kind).receive !== 'push') return null;
    const p = pushRow(rec);
    const l = laneFor(rec, {});
    if (l.carryContent && !p.contentSince) p.contentSince = now();
    if (!l.carryContent && p.contentSince) p.contentSince = null;
    return l;
  }
  /** The lane's state, on the LIVE record: a heartbeat only refreshes
   *  `lastEventAt` in memory; a TRANSITION persists and broadcasts. */
  function onPushState(rec, e, st) {
    const p = pushRow(rec);
    const prev = p.state;
    p.state = st.state || null;
    if (st.heard) p.lastEventAt = Number(st.at) || now();
    p.lastStateAt = Number(st.at) || now();
    if (st.why !== undefined) p.lastStateWhy = st.why || null;
    else if (st.state === 'live') p.lastStateWhy = null;
    // the lane's permanent CODE (`sdk-not-installed`, `push-not-configured`, …):
    // the card words the remedy by it (2026-09-26), the `why` stays the log's
    if (st.code !== undefined) p.lastStateCode = st.code || null;
    else if (st.state === 'live') p.lastStateCode = null;
    syncContentSince(rec);
    if (prev !== p.state) {
      log.log(`[channels] ${rec.id}: push lane ${p.state}${p.lastStateWhy ? ` (${p.lastStateWhy})` : ''}`);
      if (!stopped) {
        store.adapters.update(() => {}, { paced: true }).catch((err) => log.warn('[channels] adapters write failed:', err && err.message));
        notify([]);
      }
    }
  }
  /**
   * ONE pushed event. THE ORDER IS FENCE 11: the record lands in the durable
   * log FIRST and this function RETURNS (= the ack) before the index moves or
   * anyone is told; the index update + broadcast run after, coalesced per
   * batch. Content rides when the resolver says `carryContent` — for EVERY
   * conversation of the account (2026-09-26: there is no `tracked` gate; a
   * conversation nobody discovered yet is born here and discovery fills in
   * its title) — otherwise the event is a cursor KICK that makes the named
   * conversation due NOW (Gmail's note names none: the account's newest
   * conversation is the probe whose history call syncs the mailbox).
   */
  async function onPushEvent(rec, e, ev) {
    if (indexHeld()) throw pausedError();   // B-f276: refused BY NAME before the seen-mark below — the sender delivers it again
    const p = pushRow(rec);
    const t = now();
    p.lastEventAt = t;                                   // any frame is positive evidence
    const id = ev.eventId != null && ev.eventId !== '' ? String(ev.eventId) : null;
    if (id) {
      if (e.seenEvents.has(id)) return { ok: true, duplicate: true, persisted: false };   // the vendor's replay (fence 11)
      e.seenEvents.set(id, t);
      if (e.seenEvents.size > PUSH_EVENT_DEDUP_MAX) { const it = e.seenEvents.keys(); for (let i = e.seenEvents.size - PUSH_EVENT_DEDUP_MAX; i > 0; i--) e.seenEvents.delete(it.next().value); }
    }
    const lane = syncContentSince(rec) || laneFor(rec, {});
    // lane channel-threads (spec §3.3 source 1): a REACTION event — ONE side record, judged by `validateSide` BEFORE
    // anything reads it (attack 2: a 64 KiB emoji name is refused by its length, logged by its length, never
    // verbatim), placed on the message's conversation (Lark's event names none — L10), DURABLE before this function
    // returns (fence 11), whatever the push claim says (a reaction is not a message; the claim is about messages).
    // A reaction NEVER reaches the wake funnel (test-architecture §64).
    if (ev.kind === 'side' && ev.side) {
      const v = validateSide(ev.side);
      if (!v.ok) { log.warn(`[channels] ${rec.id}: a pushed side record was refused ${v.code} (key length ${String((ev.side && ev.side.key) || '').length})`); return { ok: true, persisted: false, refused: v.code }; }
      const located = ev.convId != null && ev.convId !== '' ? { convId: String(ev.convId), why: null } : await convOfMessage(rec, v.side.msg);
      // a conversation the event NAMES still holds only messages it stored: an unknown message's side line would be
      // a line about nothing (folded onto nothing, compacted onto nothing — a storm of them is unbounded growth)
      if (located.convId && ev.convId != null && msgConv.get(`${rec.id}\u0000${v.side.msg}`) !== located.convId) {
        if (await findStored(rec.id, located.convId, v.side.msg)) noteMsgConv(rec.id, located.convId, v.side.msg);
        else located.convId = null, located.why = 'not-in-conversation';
      }
      const sideConv = located.convId;
      if (!sideConv) { if (located.why !== 'remembered') log.log(`[channels] ${rec.id}: a reaction on a message this account never stored — dropped (it is folded onto nothing${located.why === 'locate-budget' ? '; the store search budget of this minute is spent' : ''})`); return { ok: true, persisted: false, dropped: 'message-unknown', why: located.why }; }
      if (!store.index.live()[`${rec.id}/${sideConv}`]) {
        await store.index.update(() => { const en = store.index.entry(rec.id, sideConv); if (!(Number(en.readAt) > 0)) en.readAt = Number(rec.linkedAt) || 0; if (en.title === undefined) en.title = null; });   // lane lark-search-poll: never the raw id — the client words an untitled row
        kick(rec, e, sideConv);
      }
      const w = store.appendSide(rec.id, sideConv, [v.side]);   // DURABLE — the ack is this function's return
      if (w.appended) notifySide(rec.id, sideConv, w.msgs);
      return { ok: true, persisted: w.appended > 0, duplicate: w.duplicates > 0 };
    }
    const convId = ev.convId != null ? String(ev.convId) : null;
    if (ev.kind === 'record' && ev.record && convId) {
      if (lane.carryContent) {
        if (!store.index.live()[`${rec.id}/${convId}`]) {
          // born by push: the row exists before the record's index half lands
          await store.index.update(() => { const en = store.index.entry(rec.id, convId); if (!(Number(en.readAt) > 0)) en.readAt = Number(rec.linkedAt) || 0; if (en.title === undefined) en.title = null; });   // lane lark-search-poll: never the raw id — the client words an untitled row
        }
        const batch = [ev.record]; batch.placeSrc = 'event';   // verify r1 F6: a push-delivered copy that widens a stored place names its source
        const w = store.appendRecords(rec.id, convId, batch);   // DURABLE — the ack is this function's return
        if (w.appended) olderChanged(e, convId);   // rule 19 (verify r7): a record the PUSH lane appended forgets the "nothing older" memory, like the poll's
        if (w.appended) { p.samples = caps.pushSamplesAdd(p.samples, { at: t, n: w.appended, p: 0 }); p.missRate = caps.pushMissRate(p.samples, t).rate; }
        afterPush(rec, e, convId, w);
        if (Array.isArray(w.fresh) && w.fresh.length) track(persistHeldBodies(rec, e, convId, w.fresh));   // lane channel-rich
        // P2: the SAME funnel as a poll pass (fence 12) — and because this
        // lane carries content one message at a time, `onFresh` opens the
        // coalescing window before the wake decision. Never awaited here:
        // the ack is this function's return and it must not wait on a turn.
        if (Array.isArray(w.fresh) && w.fresh.length) track(onFresh(rec, convId, w.fresh, { lane, origin: 'push' }));
        return { ok: true, persisted: true, appended: w.appended, duplicates: w.duplicates };
      }
      // kick mode: the record is NOT taken from the event — the poll carries it
    }
    if (convId && !store.index.live()[`${rec.id}/${convId}`]) {
      // a conversation discovery cannot list (Lark never lists p2p chats) is
      // still a conversation: born here, so the kick has a row to make due
      await store.index.update(() => { const en = store.index.entry(rec.id, convId); if (!(Number(en.readAt) > 0)) en.readAt = Number(rec.linkedAt) || 0; if (en.title === undefined) en.title = null; });   // lane lark-search-poll: never the raw id — the client words an untitled row
    }
    kick(rec, e, convId);
    return { ok: true, persisted: false, kicked: true };
  }
  /** After the ack: the index (unread / lastAt / the push observation) and
   *  ONE broadcast per batch — never per message. */
  function afterPush(rec, e, convId, w) {
    if (!e.pushBatch) e.pushBatch = new Map();
    const b = e.pushBatch.get(convId) || { appended: 0, lastAt: null, lastText: null, lastTextAt: -Infinity, selfAt: 0 };
    b.appended += w.appended;
    if (Array.isArray(w.fresh)) { const sa = selfAtOf(w.fresh, selfIdOf(rec)); if (sa > (b.selfAt || 0)) b.selfAt = sa; b.atYouAts = FO.keepAtYou(b.atYouAts, w.fresh, selfIdOf(rec)); b.atYouLast = atYouLastOf(b.atYouLast, w.fresh, selfIdOf(rec)); }
    if (w.lastAt && (!b.lastAt || w.lastAt > b.lastAt)) b.lastAt = w.lastAt;
    if (w.lastAt && w.lastAt >= b.lastTextAt && typeof w.lastText === 'string') { b.lastTextAt = w.lastAt; b.lastText = previewText(w); }
    e.pushBatch.set(convId, b);
    if (e.pushTimer) return;
    e.pushTimer = setTimeout(() => { e.pushTimer = null; flushPushBatch(rec, e).catch((err) => log.warn(`[channels] ${rec.id}: push batch failed: ${(err && err.message) || err}`)); }, PUSH_NOTIFY_DEBOUNCE_MS);
    if (e.pushTimer.unref) e.pushTimer.unref();
  }
  async function flushPushBatch(rec, e) {
    const batch = e.pushBatch; e.pushBatch = null;
    if (!batch || !batch.size) return;
    const changed = [], trims = [];
    await store.index.update(() => {
      for (const [convId, b] of batch) {
        const en = store.index.entry(rec.id, convId, { create: false });
        if (!en) continue;
        if (b.lastAt && (!en.lastAt || b.lastAt > en.lastAt)) en.lastAt = b.lastAt;
        if (typeof b.lastText === 'string' && b.lastTextAt >= (Number(en.lastAt) || 0)) en.lastText = lastTextOf(b.lastText);
        if (b.selfAt > (Number(en.selfAt) || 0)) en.selfAt = b.selfAt;
        if (b.selfAt > (Number(en.readAt) || 0)) en.readAt = b.selfAt;   // lane channel-self-unread: sending = read up to it
        en.unread = unreadSince(rec.id, convId, en.readAt || 0);
        if (b.atYouAts && b.atYouAts.length) { en.atYouAts = FO.keepAtYou([...(en.atYouAts || []), ...b.atYouAts], []); if (b.atYouLast && !(Number(en.atYouLast && en.atYouLast.at) >= b.atYouLast.at)) en.atYouLast = b.atYouLast; }   // lane attention-rule-at-you
        en.lane = { ...(en.lane || {}), via: 'push', lastPushAt: now(), firstSeenTotal: ((en.lane && en.lane.firstSeenTotal) || 0) + b.appended };
        changed.push(`${rec.id}/${convId}`);
        // B-0248 row 8 (主开发 r3322): the push road's retention GATED as the poll road's — after a batch that APPENDED, at most
        // every TRIM_EVERY_MS a conversation (it trimmed at EVERY batch: a whole read of the log on the loop each time)
        if (b.appended && (!en.trimmedAt || now() - en.trimmedAt >= TRIM_EVERY_MS) && (typeof store.rewriteTake !== 'function' || store.rewriteTake())) { en.trimmedAt = now(); trims.push(convId); }   // r5834 (1): the store's one pace — put off, owed
      }
    });
    if (!stopped) notify(changed);
    for (const c of trims) { if (stopped) break; try { await store.trimAsync(rec.id, c, retentionOpts()); } catch (err) { console.warn('[channels] trim failed:', err && err.message); } }   // one read at a time, off the loop; row B-5ab4 unit 2b: the setting read at each trim
  }
  /** A cursor kick: wake the SLEEP, not just a fetch — one kick-origin pass
   *  at most every KICK_MIN_INTERVAL_MS per adapter (a burst is one pass),
   *  respecting the adapter's own backoff. A kick that NAMES a conversation
   *  makes exactly that one due now (2026-09-26); a kick that names none
   *  (Gmail's mailbox note) makes the account's newest conversation the
   *  probe — its history call syncs the mailbox, and the threads the mailbox
   *  names come back as hints and become due in the same pass. */
  function kick(rec, e, convId = null) {
    if (convId) e.dueNow.add(`${rec.id}/${convId}`);
    else {
      let best = null;
      for (const en of store.index.rowsOf(rec.id)) if (en && en.adapterId === rec.id && !en.unlistedAt && (!best || (Number(en.lastAt) || 0) > (Number(best.lastAt) || 0))) best = en;
      if (best) e.dueNow.add(best.key); else e.discoverSoon = true;
    }
    if (stopped || e.kickTimer) return;
    const wait = Math.max(0, (e.lastKickAt || 0) + KICK_MIN_INTERVAL_MS - now());
    e.kickTimer = setTimeout(() => {
      e.kickTimer = null;
      if (stopped) return;
      e.lastKickAt = now();
      pass(rec.id, { origin: 'kick' }).catch((err) => log.warn(`[channels] ${rec.id}: kick pass failed: ${(err && err.message) || err}`));
    }, wait);
    if (e.kickTimer.unref) e.kickTimer.unref();
  }
  /** THE DEMOTION (§6.4): the product withdrawing its own claim, SAID on the
   *  row and in the log, and cleared by NOTHING but a re-declaration. */
  async function checkDemotion(rec) {
    const p = pushRow(rec);
    const v = caps.pushDemotionVerdict(p, now());
    p.missRate = v.rate;
    if (!v.demote) return false;
    p.demotedAt = now(); p.demotedWhy = 'miss-rate';
    p.demoted = { rate: v.rate, total: v.total, missed: v.missed, threshold: v.threshold, at: p.demotedAt, claim: p.claimedExclusive };
    syncContentSince(rec);
    await store.adapters.update(() => {}, { paced: true });
    log.warn(`[channels] ${rec.id}: push is not exclusive here — ${v.missed} of ${v.total} records (${(v.rate * 100).toFixed(1)}%) were first seen by the reconciliation poll; fell back to cursor kicks, polling returned to the fast cadence. Re-declare exclusivity from the Channels panel (Push…) to retry.`);
    if (!stopped) notify([]);
    return true;
  }
  /** The push switch and the exclusivity CLAIM (`PUT /api/channels/adapters/:id`
   *  `{push:{enabled?, claimedExclusive?}}`). A re-declaration is THE ONE
   *  thing that clears a demotion: counters zeroed, the lane retried ONCE
   *  with a fresh arm (single-use). */
  async function setPush(adapterId, patch) {
    const rec = recordOrThrow(adapterId);
    const c = registry.capsOf(rec.kind);
    const bad = (m, code = 'bad-request') => { const err = new Error(m); err.status = 400; err.code = code; throw err; };
    if (c.receive !== 'push') bad(`${rec.label || rec.id} has no push lane (receive: ${c.receive})`, 'no-push-lane');
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) bad('push must be an object');
    if (patch.claimedExclusive !== undefined && !caps.PUSH_CLAIMS.includes(patch.claimedExclusive)) bad(`push.claimedExclusive must be one of ${caps.PUSH_CLAIMS.join(', ')}`);
    if (patch.enabled !== undefined && typeof patch.enabled !== 'boolean') bad('push.enabled must be a boolean');
    const p = pushRow(rec);
    let redeclared = false;
    await store.adapters.update(() => {
      if (typeof patch.enabled === 'boolean') p.enabled = patch.enabled;
      if (patch.claimedExclusive !== undefined) {
        p.claimedExclusive = patch.claimedExclusive;
        redeclared = true;
        p.demotedAt = null; p.demotedWhy = null; p.demoted = null;
        p.samples = []; p.missRate = 0; p.contentSince = null; p.redeclaredAt = now();
      }
    });
    const e = adapterFor(rec);
    if (redeclared || patch.enabled === false) disarmPush(e, redeclared ? 're-declared' : 'push switched off');
    if (redeclared) log.log(`[channels] ${rec.id}: push exclusivity re-declared as '${p.claimedExclusive}' — counters cleared, the lane is retried once`);
    await syncPushLanes();
    notify([]);
    return { ok: true, push: pushView(rec) };
  }
  /** The push half of an adapter row — public, no secrets. `null` for an
   *  adapter with no push lane (the panel gates its Push… control on it). */
  function unavailableWordsOf(rec) {
    let mod = null;
    try { mod = registry.get(rec.kind); } catch { mod = null; }
    return mod && mod.unavailableWords && typeof mod.unavailableWords === 'object' ? { ...mod.unavailableWords } : null;
  }
  /** lane channel-row-notices: the live lane's CAUSE words for its parked codes (the row's ⓘ — never a command). */
  function unavailableCausesOf(rec) {
    let mod = null;
    try { mod = registry.get(rec.kind); } catch { mod = null; }
    return mod && mod.unavailableCauses && typeof mod.unavailableCauses === 'object' ? { ...mod.unavailableCauses } : null;
  }
  function pushView(rec, t = now()) {
    const c = registry.capsOf(rec.kind);
    if (c.receive !== 'push') return null;
    const p = pushRow(rec);
    const m = caps.pushMissRate(p.samples, t);
    return {
      enabled: c.pushOptIn ? p.enabled === true : p.enabled !== false, optIn: !!c.pushOptIn, transport: c.pushTransport || null,
      claimedExclusive: p.claimedExclusive || 'unknown', state: p.state || null, lastStateWhy: p.lastStateWhy || null, lastStateAt: p.lastStateAt || null, lastEventAt: p.lastEventAt || null,
      demotedAt: p.demotedAt || null, demotedWhy: p.demotedWhy || null, demoted: p.demoted || null, redeclaredAt: p.redeclaredAt || null,
      missRate: { rate: m.rate, total: m.total, missed: m.missed, enough: m.enough, threshold: caps.PUSH_MISS_THRESHOLD },
      contentSince: p.contentSince || null, lastStateCode: p.lastStateCode || null,
      // lane dc-channels-blocks (C6): the live lane's OWN words for its parked codes, while it is parked
      unavailableWords: p.state === 'unavailable' ? unavailableWordsOf(rec) : null,
      unavailableCauses: p.state === 'unavailable' ? unavailableCausesOf(rec) : null,   // lane channel-row-notices
    };
  }

  // ── mutations the routes reach for ──────────────────────────────────────
  /**
   * DOES THIS PAIR EXIST — asked BEFORE anything is mutated (r2).
   *
   * `store.index.entry()` creates on first touch, which is right for the
   * ingest pass and wrong for a route: `POST /track` and `POST /read` on any
   * id whatsoever used to mint a permanent, invisible row in `index.json` —
   * a file read on every render and deep-cloned by `digest()` on every
   * broadcast — while the track route's own `404 No such conversation` was
   * unreachable dead code, because `setTracked` always answered true.
   */
  function known(adapterId, convId) {
    if (!adapterRecords().adapters.some((r) => r.id === adapterId)) return false;
    // B-f32b (lane channel-index-copy): a lookup, never `snapshot()` — that deep copy of the WHOLE index (0.5 s at
    // 50 274 conversations) ran up to five times per Channel window opened (watch, refresh, messages, markRead, the
    // broadcast's re-read); 19 opens queued ~40 s of server thread (userW inc-muro2wt1-e8lu)
    return store.index.has(`${adapterId}/${convId}`);
  }

  // ── THE READER SURFACE (2026-09-26, design §6.5) ────────────────────────
  /** THE OWNER'S REFRESH OVERRIDE ("Refresh every ▸"): 30 | 60 | 300 | 900 |
   *  'paused', or null = back to the activity tier. Persisted on the entry,
   *  broadcast; the scheduler and the chip read it through `cadenceFor`. */
  async function setRefresh(adapterId, convId, every, by = 'user') {
    if (!known(adapterId, convId)) return { ok: false, code: 'not-found', error: 'No such conversation' };
    if (every !== null && !caps.validRefresh(every)) return { ok: false, code: 'bad-request', error: `every must be one of ${caps.REFRESH_CHOICES.join(', ')} (seconds), or null for automatic` };
    const t = now();
    await store.index.update(() => {
      const en = store.index.entry(adapterId, convId, { create: false });
      if (!en) return;
      if (every === null) delete en.refresh; else en.refresh = { every, by: by === 'migration' ? 'migration' : 'user', at: t };
    }, { durable: true });
    notify([`${adapterId}/${convId}`]);
    const en = store.index.peek(`${adapterId}/${convId}`);
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    return { ok: true, refresh: en.refresh || null, cadence: rec ? cadenceOf(rec, en) : null };
  }

  /** REFRESH ONE conversation now (a window's open, the owner's "Refresh",
   *  the agent's verb): a REQUEST into the account's coalescing set — the
   *  pass loop alone judges it and answers (`requestRefresh`, lane R2 verify
   *  r5). `{ok, appended, polledAt}` | `{ok, pending}` | a NAMED refusal. */
  async function refresh(adapterId, convId, { origin = 'refresh' } = {}) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec || !known(adapterId, convId)) return { ok: false, code: 'not-found', error: 'No such conversation' };
    if (rec.enabled === false) return { ok: false, code: 'disabled', account: rec.id, error: `${rec.label || rec.id} is disabled` };   // B-7aef: the account's id — the page's «Enable this account» door
    olderChanged(adapterFor(rec), convId);   // rule 19: the owner's Refresh forgets the "nothing older" memory
    if (origin === 'refresh') revAsked.set(`${adapterId}/${convId}`, now());   // lane channel-record-revisions: the owner's press re-asks this conversation's stored messages sooner
    return requestRefresh(rec, adapterFor(rec), `${adapterId}/${convId}`, { origin });
  }
  /** Is the account inside the back-off a failed pass set (`e.nextAt`)? */
  const inBackoff = (e) => e.nextAt > now();
  /** The back-off refusal: the last pass's code, the retry instant, the wait —
   *  no vendor call was made (lane R2 verify r3). */
  function backoffRefusal(rec, e) {
    const s = Math.max(1, Math.ceil((e.nextAt - now()) / 1000));
    const code = (rec.lastPass && rec.lastPass.ok === false && rec.lastPass.code) || 'vendor-error';
    return { ok: false, code: 'backoff', error: `the vendor refused this account's last fetch (${code}) — it is retried in ${s} s; read what is there now`, retryAfterSec: s, backoffUntil: e.nextAt, lastCode: code };
  }
  /** The budget refusal, named with its number and the wait. */
  function budgetRefusal(rec, e) {
    const b = budgetView(rec, e);
    const w = win(e);
    const s = Math.max(1, Math.ceil((w.at + 60e3 - now()) / 1000));
    const unit = b.unit === 'quota-unit' ? 'quota units' : 'requests';
    return { ok: false, code: 'vendor-budget', error: `this account's vendor budget for this minute (${b.limit} ${unit}/min) is spent — try again in ${s} s`, retryAfterSec: s, budget: { unit: b.unit, limit: b.limit } };
  }
  /** THE PER-CONVERSATION FLOOR of the agent's refresh (`channels.
   *  agentRefreshFloorSec`, measured from the conversation's last fetch by
   *  ANYONE — so an agent cannot turn itself into a poll loop): the refusal
   *  with its number and the wait, or `null` past the floor. Judged by the
   *  drain, once per key per pass (r5). */
  function floorRefusal(key) {
    const t = now();
    const floor = agentRefreshFloorSec();
    const last = lastPollOf(key) || 0;
    if (!last || t - last >= floor * 1000) return null;
    const ago = Math.max(0, Math.round((t - last) / 1000));
    const wait = Math.max(1, Math.ceil((last + floor * 1000 - t) / 1000));
    return { ok: false, code: 'refresh-floor', error: `this conversation was refreshed ${ago} s ago (floor ${floor} s) — read it now, or refresh again in ${wait} s`, retryAfterSec: wait, polledAt: last, floorSec: floor };
  }

  // ── THE REFRESH REQUEST SET (lane R2 verify r5; r9: the PURE drain's) ───
  /**
   * A refresh is a REQUEST — `{id, key, origin, principal, at}` admitted into
   * the account's set by THE PURE DRAIN (`Drain.admit`, src/channel-drain.js
   * rule 1) — and a poke of the pass loop; NOTHING is judged here. The loop
   * (`pass`) asks `Drain.next` for every step: every gate once, per key, at
   * the first step that sees it; one fetch per key per round; every waiter
   * answered by the step that names it. Three rounds patched the caller's side
   * of this seam (r2: an answer from a foreign pass; r3: the back-off door;
   * r4: a pass per waiter) — the caller no longer has a side.
   *
   * Bounds, every one typed: at most REFRESH_QUEUE_CAP untaken waiters per
   * account (`refresh-queue-full`, the wait) — of which an agent may fill at
   * most CAP − REFRESH_OWNER_RESERVE, so the owner's press and a window's
   * open are never refused by an agent's storm (r6); a waiter the loop has
   * not answered within REFRESH_WAIT_MS hears `{ok, pending}` and leaves the
   * set (the fetch, if nobody else waits for it, is not made — nobody is
   * listening); an account rebuilt or removed while it waited hears
   * `account-changed`; an engine stopping hears `stopped`. Requests live in
   * MEMORY: a restart drops them (their HTTP calls fail with the connection) —
   * boot re-files none, so a restart never turns them into a burst of fetches.
   */
  /** The engine's `origin` words → the drain's (the owner's Refresh press is `owner`). */
  const DRAIN_ORIGIN = { refresh: 'owner', open: 'open', agent: 'agent' };
  let waiterSeq = 0;
  function requestRefresh(rec, e, key, { origin = 'refresh', principal = null } = {}) {
    if (stopped) return Promise.resolve({ ok: false, code: 'stopped', error: 'the channels engine is stopping — refresh again after the restart' });
    const id = ++waiterSeq;
    const who = principal && principal.id ? { kind: principal.kind || 'agent', id: principal.id } : null;
    const a = Drain.admit(e.dq, { id, key, origin: DRAIN_ORIGIN[origin] || 'agent', principal: who, at: now() });
    // THE CAP, with the owner's reserve (Drain rule 1; r6 verify): an agent's request is refused once the set holds CAP − RESERVE untaken waiters of ANY origin, the owner's press / a window's open only at CAP
    if (!a.ok) return Promise.resolve({ ok: false, code: 'refresh-queue-full', error: `${a.queued} refreshes of ${rec.label || rec.id} are already waiting — read what is there now, or try again in a moment`, retryAfterSec: 1, queued: a.queued, cap: a.cap });
    e.dq = a.snap;
    return new Promise((resolve) => {
      const w = { id, key, origin, principal: who, at: now(), settled: false, timer: null, outcome: undefined, resolve: null };
      w.resolve = (outcome) => {
        if (w.settled) return;
        w.settled = true;
        if (w.timer) { clearTimeout(w.timer); w.timer = null; }
        e.waiters.delete(id);
        e.dq = Drain.withdraw(e.dq, id);   // answered, or left by itself — gone from the drain either way
        resolve(outcome);
      };
      // the bound's timer is REFERENCED (r5 verify): a waiter held by a hung adapter must hear `pending` at the bound even in a process with nothing else to do — it is cleared the moment the waiter settles (its answer, a stop, a drop)
      w.timer = setTimeout(() => w.resolve({ ok: true, pending: true, polledAt: lastPollOf(key) }), REFRESH_WAIT_MS);
      e.waiters.set(id, w);
      pokeDrain(rec, e);
    });
  }
  /** Wake the loop for the requests: ONE pending drain pass per account (a
   *  burst of requests in one tick is one pass); a pass in flight takes them
   *  at its next step (`drainAfter` for its `finally`); an engine that stopped
   *  drains nothing (the requests were settled by `stop`). */
  function pokeDrain(rec, e) {
    if (stopped) return;
    // lane R5 verify: a pass ASLEEP on a pace wait (drain rule 18) is woken so the
    // model judges the new request at its next step NOW — a refusal (the floor, the
    // share, the back-off) or the owner's press never waits out the sleep (≤ 1 s);
    // the wait resumes for what is left of the bucket's shortfall
    if (e.passing) { e.drainAfter = true; wakeSleepers(e); return; }
    if (e.drainTimer) return;
    // the drain HOLDS the event loop (never unref'd): a process whose only pending work is an awaited refresh must not exit before the drain answers it
    e.drainTimer = setImmediate(() => {
      e.drainTimer = null;
      if (stopped || !Drain.hasRequests(e.dq)) return;
      pass(rec.id, { origin: 'request' }).catch((err) => log.warn(`[channels] ${rec.id}: refresh drain failed: ${(err && err.message) || err}`));
    });
  }
  /** Settle EVERY waiter of an entry — in the set AND held by a pass in
   *  flight — with one typed outcome (the account is gone / rebuilt / the
   *  engine stops) and drop its pending drain. */
  function settleRequests(e, outcome) {
    if (e.drainTimer) { clearImmediate(e.drainTimer); e.drainTimer = null; }
    for (const w of [...e.waiters.values()]) w.resolve(outcome);   // the set's AND the ones a running (or hung) pass holds — the pass's later answer is a no-op, its next step ends it (Drain rule 2)
  }
  /** THE ONE EXIT (lane R5 verify r4): every lifecycle end of an account's
   *  right to call the vendor — remove, disable, disconnect, an options
   *  rebuild, a client switch, a refused connect — retires the live entry
   *  HERE: its push lane disarmed, its waiters answered `account-changed` by
   *  name (never left hanging on an entry the next pass can no longer see),
   *  every pace sleeper woken so a queued call aborts by name (`paceWait`
   *  re-checks the entry after every await), the pass in flight ending at
   *  its next step and WRITING NOTHING more (`outlived`), the entry dropped.
   *  The account's BUCKETS outlive it in `paceCarry`: a call that passed the
   *  gate before the drop still meters into them, and the rebuilt entry
   *  inherits them — an exit never refills a bucket. The census in
   *  test-channels-aggregate ③g reads this file: `live.delete(` has this ONE
   *  site and every lifecycle verb takes it. */
  // r3279 (3): the people memo's lift hooks a live adapter added — removed with its live copy (a rebuilt adapter's dead copy never writes)
  const liftOffs = new Map();   // adapterId → [remover]
  function dropLive(id, why) {
    for (const off of liftOffs.get(id) || []) { try { off(); } catch { } }
    liftOffs.delete(id);
    // lane search-card-open (.233): the vendor-search memo outlives a rebuild (options, client, disabled) but not the
    // account — a disconnect or a removal forgets it, file and all (a later sign-in may be someone else)
    if (why === 'disconnected' || why === 'removed') { forgetSearchMemo(id); forgetFeedMemo(id); }   // lane lark-search-miss: the miss memo too
    if (why === 'removed') walkForget(id);   // U1's cure (r7111): a removed account's walk timer and memories go with it
    if (why === 'removed') { dueRestarts.delete(id); dueFailed.delete(id); dueMerging.delete(id); dueIx.delete(id); dueBuilding.delete(id); censusIx.delete(id); try { dueRechecking.delete(id); } catch { } }   // B-dfa4 cut 3c: the due index's per-account maps
    if (why === 'removed') { firstKept.heads.delete(id); rowKept.by.delete(id); }   // 主开发 r7461 (lane bl-ci's r7458 table, rows 4 and 5): the first screen's kept heads and the per-account sums of a removed account go too — read over live accounts only, never kept
    if (why === 'removed') for (const [kid, kr] of keptRows) if (kr.id === id) keptRows.delete(kid);   // 2.369.429 (主开发 r7449 (B)): a removed account's kept sets go with its other per-account maps (since B-f37d A3 its removal touches the index by key, never the whole map)
    const e = live.get(id);
    if (!e) return;
    disarmPush(e, why);
    live.delete(id);
    // lane discovery-cursor-persist: every lifecycle verb (a client switch, re-connect, options, disable) re-lists the
    // account from its first page, as before the cursor was kept — the record's walk state goes with the entry
    if (e.record) e.record.discovery = null;
    paceCarry.set(id, { record: e.record, win: e.win, exhaustedAt: e.exhaustedAt, paceTok: e.paceTok, paceRecent: e.paceRecent, paceInflight: 0, paceInflightAt: 0, paceLeakWarnAt: e.paceLeakWarnAt, chargeBy: null });
    settleRequests(e, { ok: false, code: 'account-changed', error: `the account changed while the refresh waited (${why}) — refresh again` });
    wakeSleepers(e);   // lane R5: a pace sleep of the dropped entry ends now (its pass settles on the next step)
  }
  /** Did the account's live entry end under this call (verify r4)? A fetch
   *  that outlives its entry — or the engine — WRITES NOTHING: no index row,
   *  no log page, no cache file for an account the owner just ended. */
  const outlived = (rec, e) => stopped || live.get(rec.id) !== e;
  /** r7: wait until an account has no pass in flight, none queued behind it,
   *  no drain pending and no request waiting (a suite's settle — an `ok` is
   *  delivered at its fetch now, so "every answer landed" ≠ "the pass ended"). */
  async function idle(adapterId) {
    const e = live.get(adapterId);
    if (!e) return;
    for (;;) {
      if (stopped) return;
      if (e.passing) { await e.passing.catch(() => {}); continue; }
      if (e.after) { await e.after.p.catch(() => {}); continue; }
      if (e.drainTimer || Drain.hasRequests(e.dq)) { await new Promise((r) => setImmediate(r)); continue; }
      return;
    }
  }
  /** The request set as a suite / a diagnostic reads it: the UNTAKEN waiters
   *  (what the cap counts), their keys, and how many a pass has taken (`held`). */
  function refreshQueueOf(adapterId) {
    const e = live.get(adapterId);
    if (!e) return { waiters: 0, keys: [] };
    const c = Drain.census(e.dq);
    return { waiters: c.waiters, agents: c.agents, keys: c.keys, held: c.held, draining: !!e.drainTimer, passing: !!e.passing };
  }

  /**
   * THE AGENT'S OWN REFRESH (`vibespace-channels refresh <conv>` / `read
   * --fresh`, design §6.5): reach FIRST (invisible = the uniform
   * not-found), then a REQUEST like every other refresh — the loop judges
   * the back-off, the agent share, the budget and the per-conversation floor
   * at drain time (r5; each refusal names its number and the wait). A drain
   * still running after 15 s answers `pending` (the request stays filed).
   */
  async function agentRefresh(ctx, adapterId, convId) {
    const { en, rec } = convFor(adapterId, convId);
    if (!en || !rec || rec.enabled === false) return ACL.notFound();
    if (!ACL.canSee(reachFor(ctx, rec, en).level)) return ACL.notFound();
    const e = adapterFor(rec);
    const r = await Promise.race([requestRefresh(rec, e, en.key, { origin: 'agent', principal: ctx }), new Promise((res) => { const tm = setTimeout(() => res({ ok: true, pending: true }), 15000); if (tm.unref) tm.unref(); })]);
    if (!stillSees(ctx, adapterId, convId)) return ACL.notFound();   // verify r2: the revoke may have landed while the refresh ran
    if (r && r.ok) return { ok: true, appended: r.appended || 0, pending: !!r.pending, polledAt: r.polledAt || null, conversation: { key: agentId(en.key), adapterId, id: agentId(convId), title: agentTitle(en, convId) } };   // verify r3 F6: the key + id as line pieces; verify r2 F4: the refresh answer's title through the belt (an agent-facing answer, whether or not the CLI prints it today)
    return r;
  }

  /** A window is OPEN on this conversation (its heartbeat, every ~60 s): it
   *  is HOT while the heartbeat lasts; a stale one is fetched at once, and a
   *  stale capability cache is re-asked (convCaps trigger ①). */
  async function watch(adapterId, convId) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec || !known(adapterId, convId)) return { ok: false, code: 'not-found', error: 'No such conversation' };
    const key = `${adapterId}/${convId}`;
    const t = now();
    const was = isWatched(key, t);
    watching.set(key, t + WATCH_TTL_MS);
    if (!was) markDue(key);   // lane channel-feed-authority: the due index re-keys a row whose cadence just shortened
    for (const [k, exp] of watching) if (exp <= t) watching.delete(k);
    const en = store.index.peek(key) || {};
    const last = Number(laneOf(en).lastPollAt) || 0;
    let fetched = false;
    // a window opened during a vendor back-off is hot (it is watched) but does
    // not poke the vendor — the timer resumes at `nextAt` (r3). `fetched` says
    // whether a REQUEST was filed; the drain alone judges whether it is fetched (r5)
    if (rec.enabled !== false && !inBackoff(adapterFor(rec)) && (!last || t - last > tiers().hotSec * 1000)) {
      fetched = true;
      refresh(adapterId, convId, { origin: 'open' }).catch((err) => log.warn(`[channels] ${key}: refresh on open failed: ${(err && err.message) || err}`));
    }
    if (!was) {
      const cc = caps.convCapsState(effectiveConvCaps(rec, en), t);
      const waits = cc.retryAt && cc.retryAt > t;   // lane gmail-reply-known: a refused row is asked again by its own timer
      if (rec.enabled !== false && !waits && (cc.why === 'stale' || cc.why === 'unknown' || cc.read === 'unknown')) refreshConvCaps(adapterId, convId, { polite: true }).then(() => notify([key]), (err) => log.warn(`[channels] ${key}: send row lookup on open failed: ${(err && err.message) || err}`));
      notify([key]);   // the chip says hot now
    }
    return { ok: true, hotUntil: t + WATCH_TTL_MS, fetched };
  }

  /**
   * HISTORY ON DEMAND (the window scrolled past the local log's start): the
   * local page first; what it lacks is asked of the adapter's `older` (only
   * where `caps.olderHistory === 'page'`), PREPENDED to the log (one rewrite,
   * order kept, dedup as always) and NEVER sent through the wake funnel —
   * backfill is not news. Honest: `exhausted` = the vendor has nothing older;
   * `vendorHasNoOlder` = this adapter cannot page back (Gmail: a thread's
   * first walk is the whole thread).
   *
   * THE SERVER BELT (lane channel-render verify r6, 2026-09-27 — drain rule
   * 19): whatever a client does, per conversation the vendor is asked ONCE at
   * a time (a second ask JOINS the flight and reads the log it filled), at
   * most once per OLDER_FLOOR_MS (`refused: 'older-floor'` with the wait,
   * the local page still answered), and never again for what it answered
   * `exhausted` (remembered on the live entry until a record is appended — by
   * the poll ingest OR the push lane, the two writers of one log (verify r7:
   * r6 wired the poll's append alone; test-channels-engine ⑭ ⑧ + its control) —
   * the owner's Refresh, a re-authorization — `olderChanged` — or the memory's
   * TTL). Reproduced before it: 20 concurrent /older = 20 vendor calls for
   * one page; 16 wasted calls in 2 s after `exhausted`; the minute budget the
   * only bound. Judged BEFORE the budget — a joined or remembered answer
   * costs no unit; rule 9 (the minute) and rule 18 (the adapter's pace) stay
   * the outer caps.
   */
  /** Rule 19's memory for one conversation, on the account's live entry (dies with it). */
  function olderMemOf(e, convId) {
    if (!e.older) e.older = new Map();
    let m = e.older.get(convId);
    if (!m) { m = Drain.olderEmpty(); e.older.set(convId, m); }
    return m;
  }
  const olderFlights = new Map();   // `${adapterId}/${convId}` → the vendor ask in flight (the promise a joiner awaits)
  /** The conversation CHANGED (a record appended, a refresh, a re-authorization): its `exhausted` memory is forgotten. */
  function olderChanged(e, convId) {
    if (!e || !e.older || !e.older.has(convId)) return;
    e.older.set(convId, Drain.olderApply(e.older.get(convId), 'changed', now()));
  }
  /** row B-5ab4 unit 2b cure (主开发 r6814 MUST 1, law D2: NO READER TAKES A WHOLE LOG ON THE LOOP): a page of a conversation's
   *  log — the newest, or BEFORE a boundary — read OFF THE LOOP through the store's readTailAsync: readTail's own backward walk,
   *  order and patches through a FileHandle, an await between windows, no synchronous read. Under «keep» a log has no bound, and
   *  the synchronous walk from the end back to a boundary near the head read the whole log in one turn (twice a vendor page in
   *  loadOlder). → {records} | {failed: true, error} (the chain's follow, r6836 (2): its callers answer `page-unreadable` by name). */
  async function pageBefore(adapterId, convId, opts) {
    // the chain's follow (主开发 r6836 (1)(2)): read from the file that stands (at most twice — a clear or a fold renamed in under the
    // first walk); a page that still cannot be read is a NAMED failure the window says — never an empty page that looks like the start
    let err = null;
    try { const r = await store.readTailSettled(adapterId, convId, opts); if (!r.stale) return { records: r.records }; err = Object.assign(new Error('the log was rewritten under both reads of the page'), { code: 'ECHANGED' }); } catch (e) { err = e; }
    console.warn(`[channels] ${adapterId}/${convId}: a page of its log could not be read (${(err && err.code) || (err && err.message) || err}) — answered by name (page-unreadable)`);
    return { failed: true, error: `this page of the conversation could not be read on this computer (${(err && err.code) || 'error'}) — read it again` };
  }
  /** THE VENDOR PART OF AN OLDER PAGE — split out of loadOlder unchanged (B-5ab4 step 3A, lane lg-providers): the memory says
   *  `ask` in the same synchronous step the flight is filed (a second caller in that instant sees `inflight` and joins); the
   *  page is prepended (`prependRecords` — no consumer of the append road); the memory learns `landed` or `failed`. TWO callers:
   *  loadOlder (a person's scroll) and walkStep (the background walk) — each judged the one-flight rule, the floor and the
   *  budget BEFORE it. `oldest` = the boundary `{at, vendorId}` (null = the newest page); `want` = the records asked. */
  function olderFlight(rec, e, convId, oldest, want) {
    const key = `${rec.id}/${convId}`;
    e.older.set(convId, Drain.olderApply(olderMemOf(e, convId), 'ask', now()));
    const flight = (async () => {
      try {
        const r = await vendor(rec, e, () => e.adapter.older(convId, { before: oldest, limit: want }));
        if (outlived(rec, e)) throw new ChannelError('account-changed', 'the account changed while the page was fetched — nothing was kept', { retryable: true });
        // B-574d (主开发 r5834 (4)): a refused write (a read, a sync, a rename) is named as what it is — the page came, it was not saved
        let w;
        // (not a ChannelError: that class is the VENDORS' closed set — src/channels/index.js CHANNEL_ERROR_CODES — and answers any other code
        // as «vendor-error»; this refusal is this computer's own, marked for the flight's catch below)
        // row B-5ab4 unit 2a (主开发 r6567): the page lands OFF THE LOOP (prependRecordsAsync: streamed, the old bytes behind a new head;
        // an append during it kept, once)
        try { w = typeof store.prependRecordsAsync === 'function' ? await store.prependRecordsAsync(rec.id, convId, r.records || []) : store.prependRecords(rec.id, convId, r.records || []); if (w && w.abandoned) throw Object.assign(new Error(`${abandonWords(w.why)} (${w.why || 'abandoned'})`), { code: 'EABANDONED', why: w.why || null }); } catch (err) { throw Object.assign(new Error(`the older messages came from the platform but could not be saved here (${(err && err.code === 'EABANDONED' && err.message) || (err && err.code) || (err && err.message) || err}) — nothing was kept`), { olderNotSaved: true, storeWhy: err && err.code === 'EABANDONED' ? (err.why || 'abandoned') : null }); }
        e.older.set(convId, Drain.olderApply(olderMemOf(e, convId), { type: 'landed', exhausted: !!r.exhausted }, now()));
        return { r, w };
      } catch (err) { e.older.set(convId, Drain.olderApply(olderMemOf(e, convId), 'failed', now())); throw err; }   // the flight ended without an answer: nothing remembered, the floor's clock kept
    })();
    olderFlights.set(key, flight);
    return flight.finally(() => { if (olderFlights.get(key) === flight) olderFlights.delete(key); });
  }
  async function loadOlder(adapterId, convId, { before = null, beforeId = null, limit = null } = {}) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec || !known(adapterId, convId)) return { ok: false, code: 'not-found', error: 'No such conversation' };
    const n = Math.min(200, Math.max(1, Number(limit) || historyPageSize()));
    const key = `${adapterId}/${convId}`;
    let joined = false;
    for (;;) {
      const lp = await pageBefore(adapterId, convId, { before, beforeId, limit: n });   // row B-5ab4 unit 2b cure (主开发 r6814 MUST 1): off the loop
      if (lp.failed) return { ok: false, code: 'page-unreadable', error: lp.error };   // the chain's follow (r6836 (2)): never an end that is not the end
      const local = lp.records;
      if (local.length >= n) return { ok: true, records: withView(rec, local, { convId }), source: joined ? 'joined' : 'local', fetched: 0, exhausted: false };
      const c = registry.capsOf(rec.kind);
      if (c.olderHistory !== 'page' || rec.enabled === false) return { ok: true, records: withView(rec, local, { convId }), source: 'local', fetched: 0, exhausted: true, vendorHasNoOlder: c.olderHistory !== 'page' };
      const e = adapterFor(rec);
      let v = Drain.olderVerdict(olderMemOf(e, convId), now());
      if (v.act === 'join') {
        // ONE FLIGHT PER CONVERSATION: wait for it, then read the log it filled (never wait twice — an ask that
        // started after our join is refused by the floor like any second ask)
        if (!joined) { joined = true; const f = olderFlights.get(key); if (f) { try { await f; } catch {} } continue; }
        v = { act: 'floor', retryAfterMs: Drain.OLDER_FLOOR_MS };
      }
      if (v.act === 'exhausted') return { ok: true, records: withView(rec, local, { convId }), source: 'memory', fetched: 0, exhausted: true, vendorHasNoOlder: false };
      if (v.act === 'floor') {
        const s = Math.max(1, Math.ceil(v.retryAfterMs / 1000));
        return { ok: true, refused: 'older-floor', code: 'older-floor', error: `older history of this conversation was asked from the vendor less than ${Math.ceil(Drain.OLDER_FLOOR_MS / 1000)} s ago — try again in ${s} s`, retryAfterMs: v.retryAfterMs, retryAfterSec: s, records: withView(rec, local, { convId }), source: 'local', fetched: 0, exhausted: false };
      }
      if (!affordable(rec, e)) return { ...budgetRefusal(rec, e), ok: true, refused: 'vendor-budget', records: withView(rec, local, { convId }), source: 'local', fetched: 0, exhausted: false };
      // r7290 (3)(a): the boundary is NEVER «the oldest» of a log not read whole — the page says it could not be read (no vendor ask from no boundary)
      let oldest;
      try { oldest = local.length ? local[0] : (before !== null && before !== undefined ? { at: Number(before), vendorId: beforeId || null } : store.oldestRecord(adapterId, convId)); } catch (err) { if (err && err.code === 'ECHANGED') return { ok: false, code: 'page-unreadable', error: 'this conversation\'s saved messages could not be read whole just now — nothing was asked; try again' }; throw err; }
      let landed;
      try { landed = await olderFlight(rec, e, convId, oldest ? { at: Number(oldest.at), vendorId: oldest.vendorId || null } : null, n - local.length); }
      catch (err) {
        if (err && err.olderNotSaved) log.warn && log.warn(`[channels] ${adapterId}/${convId}: ${(err && err.message) || err}`);   // r7092 (b): the journal says the why too (store words only, no message's)
        return { ok: false, code: err && err.olderNotSaved ? 'older-not-saved' : err instanceof ChannelError ? err.code : 'vendor-error', ...(err && err.storeWhy ? abandonWhyWord(err.storeWhy) : {}), error: String((err && err.message) || err), records: local };
      }   // r5834 (4): a refused save is named as a write
      const { r, w } = landed;
      const ag = await pageBefore(adapterId, convId, { before, beforeId, limit: n });   // the page the vendor's records landed in front of — off the loop
      if (ag.failed) return { ok: false, code: 'page-unreadable', error: ag.error, fetched: (r.records || []).length, appended: w.appended };   // landed, then not read: said
      const again = ag.records;
      const cutoff = retentionOpts().keep ? -Infinity : now() - 90 * 86400e3;   // row B-5ab4 unit 2b: «truncated» = the trim will cut it — never under «keep»
      return { ok: true, records: withView(rec, again, { convId }), source: 'vendor', fetched: (r.records || []).length, appended: w.appended, exhausted: !!r.exhausted, truncated: (r.records || []).some((x) => Number(x.at) < cutoff) };
    }
  }

  // ── THE BACKGROUND WALK: ALL EARLIER MESSAGES (B-5ab4 step 3 part A, lane lg-providers, 主开发 r6564 / r6571) ──────────
  // A PERSON's function, never the hub's (the owner's card: «后台缓慢抓取 … 实例不会自己擅自开始»): «fetch all earlier
  // messages» of an account, or of one conversation, turned on by a person's press at one of TWO doors (src/routes/channels.js
  // POST /api/channels/:adapterId/walk and …/:convId/walk) and kept as a RECORD of that act on the account's row (`walk`:
  // on, by, at, scope, convs {done, all}, oldestAt, fetched, waitingSince, waitingWhy, limit). After a restart the walk
  // continues ONLY where a person wrote that record (`walkResume`: by 'owner'); no default, no setting and no timer starts
  // one. Each step pages ONE conversation older through loadOlder's own vendor part (`olderFlight`: the same flight, the
  // same floor and «nothing older» memory, the same prepend), from the log's OWN oldest record (the log is the cursor),
  // one conversation at a time an account, spending at most `channels.walkBudgetSharePct` of the account's minute (the
  // minute's spender class `walk`, beside timer / agent / owner). It HOLDS — no vendor call, said by its why — while the
  // account's live work is owed (a pass running or due, a request waiting, a push batch, the change feed's page or
  // catch-up), the minute or the walk's share is spent, the vendor said slow down (the back-off), the vault is locked,
  // the disk's free space is under the floor (ONE floor with lane nl-mounts' attachment fetches, r6571 (1)), or the hub
  // keeps history BOUNDED (the retention trim would delete what the walk fetched, r6571 (2): the walk is refused by name).
  // What it lands reaches NONE of the append road's consumers — the prepend calls none: no unread, no order, no preview,
  // no wake, no stats — and before a conversation's first walked page an unset `readAt` is set below its oldest held
  // record (a later recount never counts history as unread). A vendor's own limit is said BY NAME and ends the walk
  // there: a conversation's (`olderEnd.code`: not a member, gone) or the account's (`walk.limit`: a missing scope);
  // a transient failure pauses 1 min, 5 min, 30 min, then ends the conversation, said — nothing is retried in a loop.
  /** THE BY-ITSELF FLOOR (主开发 r6592): src/disk-free.js's one rule over the store's one reader — min(5 GiB, a tenth of the disk);
   *  an unread disk holds. */
  /** A hold looks again after this, or after the wait its refusal names (the shorter). */
  const WALK_HOLD_MS = WalkStep.BOUNDS.holdMs;
  /** The conversations one walk record names by id (a window's switch adds one; the account's switch names none). */
  const WALK_SCOPE_MAX = WalkStep.BOUNDS.scopeMax;
  /** The digest's progress broadcast: at most one a this long while counts move (a state change says itself at once). */
  const WALK_NOTIFY_MS = 30e3;
  /** The walk's queue is built in slices of this many rows (an account of 20 000 conversations never holds a turn). */
  const WALK_QUEUE_SLICE = 2000;
  /** THE SEAM (r6571 (3)): lane nl-mounts' ONE door for a landed record's files — that lane's unit 2 sets it to its
   *  `attachmentsAuto(adapterId, convId, records, {by})` (null until then: the walk lands descriptions only, and the keep pass
   *  takes the files later). */
  let attachmentsDoor = null;
  // THE WALK's HANDLES (B-5ab4 step 3A, 主开发 r7394 / r7395): none of them is the walk's STATE — the state is the account record's
  // `walk` (v: 2), written by src/walk-step.js walkNext alone, through walkPump; these are only what this process holds while it acts
  const walkTimers = new Map();   // adapterId -> the next look (ONE an account)
  const walkBusy = new Set();     // adapterId: an effect of its walk in flight (one at a time)
  const walkKick = new Set();     // adapterId: a person's press met a busy walk — its look comes when the effect in flight ends
  const walkQueues = new Map();   // adapterId -> the scope's conversations, newest first (a cache: rebuilt from the index, its counts recounted)
  const walkHeadOut = new Map();  // `${adapterId}/${convId}` -> the head read still out: never a second beside it (r7267 (E))
  const walkSaidAt = new Map();   // adapterId -> the last progress broadcast
  /** Does this hub KEEP history? Lane lg-rewind's unit 2b's reader (`retentionOpts`, read at each trim): only the stored word
   *  «bounds» trims by age or count — there the next trim would delete what a walk fetched, so no walk (r6571 (2)). */
  const historyKept = () => !!retentionOpts().keep;
  /** The disk's free bytes under the data folder — the STORE's read (fs.promises.statfs off the loop, bounded, remembered 60 s);
   *  null (unread, past its bound, a platform without statfs) HOLDS, never read as enough. */
  const walkDiskRead = () => (diskReadImpl ? Promise.resolve(diskReadImpl()) : DiskFree.diskFree(path.join(dataDir, 'channels')));
  /** THE WALK'S SHARE of the account's minute (`channels.walkBudgetSharePct`): null = within it, else the refusal with its wait. */
  function walkShareRefusal(rec, e) {
    const pct = walkBudgetSharePct();
    const b = budgetDecl(rec);
    const w = win(e);
    const share = Math.max(1, Math.floor((b.limit * pct) / 100));
    const spent = Number(w.by && w.by.walk) || 0;
    if (spent < share) return null;
    const s = Math.max(1, Math.ceil((w.at + 60e3 - now()) / 1000));
    return { ok: false, code: 'vendor-budget', retryAfterSec: s, share: { pct, limit: share, spent: Math.round(spent), of: b.limit, unit: b.unit } };
  }
  /** Is the account's LIVE work owed now? The walk is behind every bit of it. */
  function walkLiveOwed(rec, e) {
    if (e.passing || e.timerDue || e.kickAfter || e.drainAfter || e.pushBatch) return true;
    if (e.dueNow && e.dueNow.size) return true;
    if (Number(e.dueBeyond) > 0) return true;
    if (e.dq && Array.isArray(e.dq.requests) && e.dq.requests.length) return true;
    try { if (feedDue(rec, e, now())) return true; } catch { return true; }   // r7267's readers: a read that failed is never «nothing owed»
    return false;
  }
  /** THE HOLD: null = a step may ask the vendor now, else `{why, ms}` (no vendor call; the why is said on the record). r7267's readers:
   *  the record's own doors first (no live entry is built for a refused account), the store's pause, the waits no press skips; then
   *  the sign-in as the adapter answers it NOW (a fresh entry after a start has none cached, and the vault locks at every start). */
  function walkHoldOfRecord(rec) {
    if (registry.capsOf(rec.kind).walk !== 'older-pager') return { why: 'not-supported', ms: 60e3 };   // U1's cure (r7111 (4)): read at EVERY step — an adapter that no longer declares the walk is never asked
    if (rec.enabled === false) return { why: 'disabled', ms: 60e3 };
    if (!historyKept()) return { why: 'bounds', ms: 60e3 };
    if (indexHeld()) return { why: 'index-held', ms: 60e3 };   // r7267's readers: the store paused (a family held) — the engine's every other door reads it
    return null;
  }
  async function walkHold(rec, e) {
    const t = now();
    const r0 = walkHoldOfRecord(rec);
    if (r0) return r0;
    const st = await refreshAuth(e);
    if (st && st.state === 'vault-locked') return { why: 'vault-locked', ms: 60e3 };
    if (st && (st.state === 'needs-reauth' || st.state === 'needs-credentials' || (st.state === 'unknown' && st.why === 'never-authenticated'))) return { why: 'sign-in', ms: WalkStep.BOUNDS.signInHoldMs };   // r7267's readers: no request with a sign-in the adapter calls dead
    if (inBackoff(e)) return { why: 'backoff', ms: Math.max(1000, e.nextAt - t) };
    const w = win(e);
    if (w.spent >= budgetDecl(rec).limit) return { why: 'budget', ms: Math.max(1000, w.at + 60e3 - t) };
    const sh = walkShareRefusal(rec, e);
    if (sh) return { why: 'share', ms: sh.retryAfterSec * 1000 };
    if (walkLiveOwed(rec, e)) return { why: 'live', ms: WALK_HOLD_MS };
    const dh = DiskFree.byItselfHold(await walkDiskRead());
    if (dh) return { why: 'disk', ms: 60e3, facts: dh.why === 'unread' ? { unread: true } : { free: dh.free, floor: dh.floor } };
    return null;
  }
  /** r7267's readers: IS THIS STEP STILL WANTED — read before the belt, before the call, at every pace wait of its requests (the page
   *  and the lookups after it), and before the attachment door: the walk on, the conversation in its scope, the account standing,
   *  enabled and declaring the walk, history kept, the store not paused, the vault open, the engine running. */
  function walkWanted(rec, e, convId) {
    const w = rec.walk;
    if (stopped || !w || w.on !== true || !walkScopeHas(w, convId)) return false;
    if (rec.enabled === false || !historyKept() || indexHeld()) return false;
    if (registry.capsOf(rec.kind).walk !== 'older-pager') return false;   // the capability, at every request
    if (e && e.authState && e.authState.state === 'vault-locked') return false;
    return adapterRecords().adapters.find((r) => r.id === rec.id) === rec;
  }
  /** The pace between two steps: the walk's share spread over the minute (Lark 60/min at 25 % ⇒ 15 pages ⇒ one every 4 s), never under the floor. */
  function walkGapMs(rec) {
    const b = budgetDecl(rec);
    const share = Math.max(1, Math.floor((b.limit * walkBudgetSharePct()) / 100));
    return Math.max(Drain.OLDER_FLOOR_MS, Math.ceil(60e3 / share));
  }
  /** May this account be walked at all? null, or the refusal by name. */
  function walkRefusal(rec) {
    const c = registry.capsOf(rec.kind);
    if (c.walk !== 'older-pager') return { ok: false, code: 'not-supported', error: c.olderHistory === 'page' ? 'this account cannot fetch all earlier messages yet' : 'nothing earlier exists at this vendor to fetch — this account has no earlier history to walk' };
    if (rec.enabled === false) return { ok: false, code: 'disabled', error: 'this account is turned off — turn it on to fetch its earlier messages' };
    if (!historyKept()) return { ok: false, code: 'history-bounded', error: 'keeping is bounded on this hub: the retention trim deletes messages past 90 days or 5 000 a conversation, so fetching all earlier messages would fetch what the next trim deletes' };
    return null;
  }
  /** A PERSON's start (one of the two doors): the account (`scope` 'account') or ONE conversation (`scope` {convId}). The press is
   *  an EVENT of the walk's one writer (src/walk-step.js walkNext, through walkPump): a walk that is on goes on at its own pace. */
  async function walkStart(adapterId, scope, { by = null } = {}) {
    if (by !== 'owner') return { ok: false, code: 'forbidden', error: "fetching all earlier messages is the person's own act — only the owner's press starts it" };
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return { ok: false, code: 'not-found', error: 'No such account' };
    const no = walkRefusal(rec);
    if (no) return no;
    const convId = scope && typeof scope === 'object' && scope.convId ? String(scope.convId) : null;
    if (convId && !known(adapterId, convId)) return { ok: false, code: 'not-found', error: 'No such conversation' };
    await walkPump(adapterId, { type: 'press', scope: convId ? { convId } : 'account', by: 'owner' });
    return { ok: true, walk: walkView(rec) };
  }
  /** A PERSON's stop: nothing more is fetched; the stopped record keeps its counts (a later press is a NEW walk, counted anew from
   *  its own start). A conversation's stop leaves the account's walk (and the others) as they are: it leaves the queue in the
   *  same step, and its answers in flight are read as stale. */
  async function walkStop(adapterId, scope, { by = null } = {}) {
    if (by !== 'owner') return { ok: false, code: 'forbidden', error: "stopping the earlier-messages walk is the person's own act" };
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return { ok: false, code: 'not-found', error: 'No such account' };
    const convId = scope && typeof scope === 'object' && scope.convId ? String(scope.convId) : null;
    const w0 = WalkStep.readWalk(rec.walk);
    if (!w0 || !w0.on) return { ok: true, walk: walkView(rec) };
    if (convId && w0.scope === 'account') return { ok: false, code: 'account-walk', error: "this conversation is fetched by its account's walk — stop it on the account's card", walk: walkView(rec) };
    let left = null;
    if (convId) { const q = walkQueues.get(adapterId); if (q) { const i = q.keys.indexOf(`${adapterId}/${convId}`); if (i >= 0) q.keys.splice(i, 1); left = q.keys.length + q.unwalked; } }
    await walkPump(adapterId, { type: 'stop', convId, left });
    return { ok: true, walk: walkView(rec) };
  }
  /** U1's cure (主开发 r7111): a REMOVED account's walk leaves nothing behind (its next look, its queue, its handles). */
  function walkForget(adapterId) {
    const h = walkTimers.get(adapterId); if (h) clearTimeout(h);
    walkTimers.delete(adapterId); walkQueues.delete(adapterId); walkSaidAt.delete(adapterId); walkKick.delete(adapterId);
    const pre = `${adapterId}/`;
    for (const k of [...walkHeadOut.keys()]) if (k.startsWith(pre)) walkHeadOut.delete(k);
  }
  /** At the start: the walks a PERSON turned on continue (only a record a person wrote — `by: 'owner'`; anything else is left as it
   *  is). The record keeps every wait (its end) and every ladder: a restart inside the vendor's wait looks again only at its end. */
  function walkResume() {
    for (const rec of adapterRecords().adapters) {
      const w = WalkStep.readWalk(rec.walk);
      if (!w || w.on !== true || w.by !== 'owner') continue;
      walkPump(rec.id, { type: 'restart' }).catch((err) => log.warn(`[channels] ${rec.id}: the earlier-messages walk failed: ${(err && err.message) || err}`));
    }
  }
  /** The record as the card and the routes read it (never a token, never a conversation's title). */
  function walkView(rec) { return WalkStep.viewOf(WalkStep.readWalk(rec && rec.walk)); }
  /** The scope's conversations not yet ended, newest conversation first — built ONCE a round, in slices, a cache tagged by its walk
   *  (start and scope). Its COUNTS are the conversations' own ends in this walk (olderEnd at or after the walk's start; failed when
   *  the end has a code), recounted at every build; a conversation the poll has not walked yet is counted apart (`unwalked`). */
  async function walkQueueOf(rec) {
    const w = WalkStep.readWalk(rec.walk);
    const sig = `${w.at}|${JSON.stringify(w.scope)}`;
    const q = walkQueues.get(rec.id);
    if (q && q.keys.length && q.sig === sig) return q;
    const ix = store.index.live();
    const rows = [];
    let done = 0, failed = 0, unwalked = 0;
    const take = (k, en) => {
      if (walkOpen(en, w)) { if (!en.anchor && !en.walkedAt) unwalked++; else rows.push([k, Number(en.lastAt) || 0]); }
      else if (en.olderEnd && Number(en.olderEnd.at) >= Number(w.at)) { done++; if (en.olderEnd.code) failed++; }
    };
    if (w.scope === 'account') {
      let n = 0;
      for (const k of store.index.keysOf(rec.id)) {
        const en = ix[k];
        if (en && en.adapterId === rec.id) take(k, en);
        if (++n % WALK_QUEUE_SLICE === 0) await new Promise((r) => setImmediate(r));
      }
    } else for (const id of w.scope.convs) { const k = `${rec.id}/${id}`; const en = ix[k]; if (en) take(k, en); }
    rows.sort((a, b) => b[1] - a[1]);
    const out = { keys: rows.map((r) => r[0]), at: now(), sig, done, failed, unwalked };
    const cur = WalkStep.readWalk(rec.walk);
    if (cur && `${cur.at}|${JSON.stringify(cur.scope)}` === sig) walkQueues.set(rec.id, out);   // never a queue of a walk that is gone
    return out;
  }
  /** The digest's word: at once when the walk's state says it, else at most one a WALK_NOTIFY_MS while counts move. */
  function walkSay(adapterId, say) {
    const t = now();
    if (say || t - (walkSaidAt.get(adapterId) || 0) >= WALK_NOTIFY_MS) { walkSaidAt.set(adapterId, t); notify([]); }
  }
  /** ONE STEP OF THE ONE WRITER: walkNext runs INSIDE the record's update (call-ordered with every other write of the record), and the
   *  record is written DURABLE — `landed` false when that write did not land (r7395 (1): no call then). */
  async function walkApply(rec, event) {
    let r = null, landed = true;
    try {
      await store.adapters.update(() => { r = WalkStep.walkNext(WalkStep.readWalk(rec.walk), event, { now: now(), gapMs: walkGapMs(rec) }); if (r.state) rec.walk = r.state; });
    } catch (err) {
      landed = false;
      log.warn(`[channels] ${rec.id}: the earlier-messages walk's record could not be written (${(err && err.code) || (err && err.message) || err})`);
    }
    if (!r) return null;
    if (r.log) log.warn(`[channels] ${rec.id}: ${r.log}`);
    walkSay(rec.id, r.say);
    return { effect: r.effect, landed };
  }
  /** THE PUMP — walkNext's ONLY CALLER (主开发 r7394 / r7395): it applies an event (a person's press or stop, the loop's look or
   *  restart, the answer of an effect) and performs the ONE effect the step chose — a read, the call, a conversation's end, the
   *  next look — feeding each answer back, ONE effect in flight an account. A person's event is applied whatever is in flight. */
  async function walkPump(adapterId, event) {
    if (stopped) return;
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return;
    const w = WalkStep.readWalk(rec.walk);
    const person = event.type === 'press' || event.type === 'stop';
    if (!person && (!w || w.on !== true || w.by !== 'owner')) return;   // only a record a PERSON wrote moves by itself
    const r0 = await walkApply(rec, event);   // the event's state written (a person's door answers once it is)
    if (!r0) return;
    // the chain of effects: ONE effect in flight an account; a person's event that meets it applies at once and its look comes when
    // the effect in flight ends. A person's door answers once its event is written (the chain runs on); the loop's own events wait
    const chain = (async () => {
      let r = r0, mine = false;
      try {
        for (;;) {
          const eff = r.effect || { kind: 'none' };
          if (eff.kind === 'none') return;
          if (eff.kind === 'cancel') { const h = walkTimers.get(adapterId); if (h) clearTimeout(h); walkTimers.delete(adapterId); return; }
          if (eff.kind === 'later') { walkLater(adapterId, eff.ms); return; }
          if (!mine) { if (walkBusy.has(adapterId)) { walkKick.add(adapterId); return; } walkBusy.add(adapterId); mine = true; }
          const answer = await walkEffect(rec, eff, r.landed);
          if (!answer) return;
          r = await walkApply(rec, answer);
          if (!r) return;
        }
      } catch (err) {
        // r7267's readers: A THROW NEVER ENDS THE WALK UNSAID — the record says it (`error`) and the walk looks again in a minute
        log.warn(`[channels] ${adapterId}: the earlier-messages walk met an error — it looks again in a minute: ${(err && err.message) || err}`);
        try { const r2 = await walkApply(rec, { type: 'hold', answer: { why: 'error', ms: 60e3 } }); if (r2 && r2.effect && r2.effect.kind === 'later') walkLater(adapterId, r2.effect.ms); } catch (e2) { log.warn(`[channels] ${adapterId}: the walk's record could not say it: ${(e2 && e2.message) || e2}`); }
      } finally {
        if (mine) { walkBusy.delete(adapterId); if (walkKick.delete(adapterId) && !stopped) walkLater(adapterId, 0); }
      }
    })();
    if (person) chain.catch((err) => log.warn(`[channels] ${adapterId}: the earlier-messages walk failed: ${(err && err.message) || err}`));
    else await chain;
  }
  /** THE ENGINE PERFORMS ONE EFFECT and answers with the event walkNext reads next. A removed account is forgotten (no answer). */
  async function walkEffect(rec, eff, landed) {
    const adapterId = rec.id;
    if (adapterRecords().adapters.find((r) => r.id === adapterId) !== rec) { walkForget(adapterId); return null; }
    if (eff.kind === 'readHold') {
      const r0 = walkHoldOfRecord(rec);   // the record's doors first: no live entry is built for a refused account
      return { type: 'hold', answer: r0 || await walkHold(rec, adapterFor(rec)) };
    }
    if (eff.kind === 'readQueue') {
      const q = await walkQueueOf(rec);
      return { type: 'queue', keys: q.keys.map((k) => k.slice(adapterId.length + 1)), unwalked: q.unwalked, done: q.done, failed: q.failed };
    }
    if (eff.kind === 'readHead') {
      const base = { convId: eff.convId, at: eff.at, n: eff.n };
      if (!store.index.live()[`${adapterId}/${eff.convId}`]) return { type: 'head', ...base, answer: { exhausted: true } };   // the conversation is gone
      const v = Drain.olderVerdict(olderMemOf(adapterFor(rec), eff.convId), now());
      if (v.act === 'join') return { type: 'head', ...base, answer: { join: true, ms: Drain.OLDER_FLOOR_MS } };   // a page of it is still landing (a person's scroll, or the walk's own slow save)
      if (v.act === 'floor') return { type: 'head', ...base, answer: { floor: v.retryAfterMs } };
      if (v.act === 'exhausted') return { type: 'head', ...base, answer: { exhausted: true } };
      const head = await walkHeadRead(adapterId, eff.convId);
      return { type: 'head', ...base, answer: !head || head.unread ? { unread: (head && head.unread) || 'unread' } : { record: head.record || null } };
    }
    if (eff.kind === 'call') return walkStep(rec, eff, landed);
    if (eff.kind === 'writeEnd') {
      try { await walkEnd(rec, eff.convId, eff.code ? { code: eff.code, words: eff.words } : null); }
      catch (err) { return { type: 'saveFailed', words: `a conversation's end could not be written (${(err && err.code) || (err && err.message) || err})` }; }
      { const q = walkQueues.get(adapterId); if (q) { const i = q.keys.indexOf(`${adapterId}/${eff.convId}`); if (i >= 0) { q.keys.splice(i, 1); q.done++; if (eff.code) q.failed++; } } }   // the cache's counts follow its ends (a recount at its next build)
      return { type: 'endWritten', convId: eff.convId, code: eff.code || null, afterCall: !!eff.afterCall, at: eff.at, n: eff.n };
    }
    return null;
  }
  /** A step's failure, read BY NAME for walkNext (the engine's own «account-changed» rides ChannelError's undeclaredCode; a missing
   *  scope is the account's limit; a request the walk no longer wanted is «unwanted», never a failure). */
  function walkFailedOf(err, base) {
    if (err && err.detail && err.detail.walkUnwanted) return { type: 'unwanted', ...base };
    const code0 = err && err.olderNotSaved ? 'older-not-saved' : err instanceof ChannelError ? (err.detail && err.detail.undeclaredCode === 'account-changed' ? 'account-changed' : err.code) : 'vendor-error';
    const d = (err && err.detail) || {};
    const scopeMissing = code0 === 'forbidden' && ((Array.isArray(d.requiredScopes) && d.requiredScopes.length) || d.error === 'missing_scope' || d.why === 'scope');
    const code = scopeMissing ? 'missing-scope' : d.paceAborted ? 'account-changed' : code0;
    return { type: 'failed', ...base, code, detail: { retryAfterSec: Number(d.retryAfterSec) || 0 }, words: String((err && err.message) || err).slice(0, 300) };
  }
  /** THE CALL (the one effect that reaches the vendor): ONE page of ONE conversation, older than its log's oldest record, through
   *  loadOlder's own vendor part. r7395 (1): it leaves only after the state that chose it has LANDED — a write that did not land
   *  is a failed save, and no request leaves. walkWanted is read before the belt, before the call, at every pace wait of its
   *  requests and before the attachment door; the page's save has a deadline (past it: «a page is still landing», and a failure
   *  that comes after it takes the failure road, late). */
  async function walkStep(rec, eff, landed) {
    const convId = eff.convId, oldest = eff.cursor || null, base = { convId, at: eff.at, n: eff.n };
    if (!landed) return { type: 'saveFailed', words: "the walk's record could not be written before its request — no request left" };
    const e = adapterFor(rec);
    if (!walkWanted(rec, e, convId)) return { type: 'unwanted', ...base };
    const en = store.index.live()[`${rec.id}/${convId}`] || {};
    // THE BELT: an unset readAt is set below the oldest held record before the first walked page — nothing fetched is ever unread
    if (!(Number(en.readAt) > 0)) await store.index.update(() => { const x = store.index.entry(rec.id, convId, { create: false }); if (x && !(Number(x.readAt) > 0)) x.readAt = oldest ? Math.max(0, Number(oldest.at) - 1) : now(); });
    if (!walkWanted(rec, e, convId)) return { type: 'unwanted', ...base };   // a stop, a setting, a pause that landed during the belt
    // rule 19 again, right before the call (a person's scroll may have started this conversation's flight since the head read)
    const v = Drain.olderVerdict(olderMemOf(e, convId), now());
    if (v.act !== 'vendor') return { type: 'head', ...base, answer: v.act === 'join' ? { join: true, ms: Drain.OLDER_FLOOR_MS } : v.act === 'floor' ? { floor: v.retryAfterMs } : { exhausted: true } };
    let landedPage, timer = null;
    const flight = spendAs('walk', () => olderFlight(rec, e, convId, oldest ? { at: Number(oldest.at), vendorId: oldest.vendorId || null } : null, historyPageSize()), () => walkWanted(rec, e, convId));
    const late = new Promise((r) => { timer = setTimeout(() => r(null), Math.max(0, Number(walkFlightDeadlineMs) || 0)); if (timer.unref) timer.unref(); });
    try { landedPage = await Promise.race([flight, late]); }
    catch (err) { return walkFailedOf(err, base); }
    finally { clearTimeout(timer); }
    if (!landedPage) {
      // r7395 (the round's page): a flight that settles with an error AFTER its deadline takes the failure road (never swallowed)
      flight.then(() => {}, (err) => { const ev = walkFailedOf(err, base); if (ev.type === 'failed') walkPump(rec.id, { ...ev, late: true }).catch((e2) => log.warn(`[channels] ${rec.id}: the walk's late failure could not be read: ${(e2 && e2.message) || e2}`)); });
      return { type: 'slow', ...base };
    }
    const { r, w } = landedPage;
    const recs = Array.isArray(r.records) ? r.records : [];
    // THE SEAM (r6571 (3)): each landed record that names an attachment goes to lane nl-mounts' ONE door (descriptions only here; its
    // fetches ride behind the live work) — called only while that door exists and the walk still wants this conversation
    const withFiles = recs.filter((x) => x && Array.isArray(x.attachments) && x.attachments.some((a) => a && a.id && a.role !== 'body'));
    if (withFiles.length && typeof attachmentsDoor === 'function' && walkWanted(rec, e, convId)) { try { attachmentsDoor(rec.id, convId, withFiles, { by: 'walk' }); }   // lane nl-mounts' door: declared in this factory by that lane's unit 2 (until then `typeof` answers 'undefined')
     catch (err) { log.warn(`[channels] ${rec.id}: the attachment door refused a walked page: ${(err && err.message) || err}`); } }
    return { type: 'page', ...base, landed: { appended: Number(w.appended) || 0, oldestLanded: w.oldestLanded || null, exhausted: !!r.exhausted }, oldest };
  }
  /** The pump's next look, ONE timer an account. */
  function walkLater(adapterId, ms) {
    if (stopped) return;
    const h0 = walkTimers.get(adapterId);
    if (h0) { clearTimeout(h0); walkTimers.delete(adapterId); }
    const run = () => { walkTimers.delete(adapterId); return walkPump(adapterId, { type: 'look' }).catch((err) => log.warn(`[channels] ${adapterId}: the earlier-messages walk failed: ${(err && err.message) || err}`)); };
    const wait = Math.max(0, Math.round(ms));
    if (walkLaterImpl) { walkLaterImpl(adapterId, wait, run); return; }
    const h = setTimeout(run, wait);
    if (h.unref) h.unref();
    walkTimers.set(adapterId, h);
  }
  /** Is a conversation still to walk? Never ended — or ended by a refusal or a failure BEFORE this walk began (a person's new
   *  start asks it again, once); one the vendor said has nothing older stays done. */
  const walkOpen = (en, w) => !en.olderEnd || (!!en.olderEnd.code && Number(en.olderEnd.at) < Number(w.at));
  /** r7267 (C): is this conversation still inside the walk's scope (the account's: every one; a window's: its named ones)? */
  const walkScopeHas = (w, convId) => w.scope === 'account' || !!(w.scope && Array.isArray(w.scope.convs) && w.scope.convs.includes(String(convId)));
  /** r7267 (E): THE HEAD READ — the store's off-loop read of a log's oldest record, with a DEADLINE and ONE in flight a log: a read
   *  still out is raced again, never a second started beside it (a dead mount holds one pool thread, not one a step); the deadline's
   *  end, and a read that throws, are UNREAD (`{unread: why}`) — never «no log». */
  async function walkHeadRead(adapterId, convId) {
    const k = `${adapterId}/${convId}`;
    let p = walkHeadOut.get(k);
    if (!p) {
      p = Promise.resolve().then(() => store.oldestRecordAsync(adapterId, convId)).then((v) => v, (e) => ({ unread: (e && e.code) || 'failed' }));
      walkHeadOut.set(k, p);
      p.then(() => { if (walkHeadOut.get(k) === p) walkHeadOut.delete(k); });
    }
    let timer = null;
    const late = new Promise((r) => { timer = setTimeout(() => r({ unread: 'deadline' }), Math.max(0, Number(walkHeadDeadlineMs) || 0)); if (timer.unref) timer.unref(); });
    try { return await Promise.race([p, late]); } finally { clearTimeout(timer); }
  }
  /** A conversation's walk ENDED: the vendor has nothing older (`code` null), or said a limit of this conversation (its code + words). */
  async function walkEnd(rec, convId, limit) {
    await store.index.update(() => { const x = store.index.entry(rec.id, convId, { create: false }); if (x) x.olderEnd = limit ? { at: now(), code: limit.code, words: limit.words } : { at: now() }; });
  }

  /**
   * ONE ATTACHMENT, fetched on demand (design §6.5; R3 §23): the steps are
   * PURE `Att.fetchVerdict`'s, asked as the facts are learned —
   *   1. CACHE FIRST — a cached file is served whatever the budget says;
   *   2. a REMEMBERED refusal (a vendor answer, `Att.negativeTtlMs`) answers
   *      with no second vendor call — a window of gone images re-opened is
   *      not a request per image per open; `retry` (the person's Retry) skips it;
   *   3. the record that carries it is FOUND in this conversation's log — by
   *      its message (`msg` = the vendorId, a direct look-up however old)
   *      first, else in the newest 5000 records; an id no record of ours names
   *      is refused (the route is not a proxy for arbitrary vendor keys);
   *   4–8. fetchable (`caps.attachments`), the account enabled, a fetch in
   *      flight JOINED (single-flight: one vendor call, one charge), never in
   *      the vendor's back-off (a pass's, or an attachment's own rate limit),
   *      never past the minute's budget;
   *   9. the adapter fetches it (charged to the budget) and the store writes
   *      it 0600 into the account's LRU cache, evicting down to
   *      `channels.attachmentBudgetMB`.
   * Serving it — nosniff, sandbox CSP, `attachment` unless a raster image — is
   * the route's. Every refusal is typed (`code`, `retryAfterSec` where a wait
   * fixes it) — the window's thumbnail says it, never a silent chip.
   */
  // verify r1 (lane channel-attach-read): the key names the MESSAGE too — a Gmail part id (`part:1`) repeats in every mail
  // of a thread, so one mail's formatted body and the next mail's PDF shared one cache file, one flight and one refusal
  const attInflight = new Map();   // `${adapterId}/${convId}/${msg}/${attId}` -> Promise of the answer
  const attRefused = new Map();    // same key -> {code, error, retryAfterSec, until} (a VENDOR's refusal, remembered)
  function rememberedRefusal(k, t = now()) {
    const r = attRefused.get(k);
    if (!r) return null;
    if (r.until <= t) { attRefused.delete(k); return null; }
    return r;
  }
  // lane channels-attachment-outside-archive (B-5f20): A MESSAGE A VENDOR READ SHOWED, NOT STORED — an `around` read
  // (the owner's sheet, an agent's `read --around`) answers messages older than the saved copy, each with its files; the
  // agent's line printed `fetch: vibespace-channels attachment <conv> <msg> <id>` and the fetch answered not-found (no
  // ARCHIVED message carried the id). The answer's messages with a file are remembered here by (account, conversation,
  // message) — the vendor's own answer for THAT conversation placed them in it, never an id a caller typed (Lark's
  // resource address names no chat: a typed pair would fetch another conversation's file through this one's reach).
  // Memory only (never the log — F8: a log is contiguous from its oldest), the newest SHOWN_OUTSIDE_MAX messages.
  const SHOWN_OUTSIDE_MAX = 2000;
  const shownOutside = new Map();   // `${adapterId}\0${convId}\0${vendorId}` -> {vendorId, at, author, attachments}
  function noteShownOutside(adapterId, convId, records) {
    for (const r of Array.isArray(records) ? records : []) {
      const parts = r && r.vendorId && Array.isArray(r.attachments) ? r.attachments.filter((a) => a && a.id && a.role !== 'body') : [];
      if (!parts.length) continue;
      const k = `${adapterId}\0${convId}\0${r.vendorId}`;
      shownOutside.delete(k);
      shownOutside.set(k, { vendorId: String(r.vendorId), at: Number(r.at) || null, author: r.author || null, attachments: parts.map((a) => ({ id: String(a.id), name: a.name || null, mime: a.mime || null, bytes: a.bytes || null })), shown: true });
      if (shownOutside.size > SHOWN_OUTSIDE_MAX) shownOutside.delete(shownOutside.keys().next().value);
    }
  }
  function shownCarrier(adapterId, convId, attId, msg) {
    const r = msg ? shownOutside.get(`${adapterId}\0${convId}\0${String(msg)}`) : null;
    return r && r.attachments.some((a) => String(a.id) === String(attId)) ? r : null;
  }
  /** row B-5ab4 chain follow (主开发 r6748 (4)): THE AWAITING LOOKUP of one stored record by id — the store's findRecordAsync (any depth,
   *  2 MiB windows off the loop) — every caller gated before it (test-record-clear-census: a helper row) */
  const findStored = (adapterId, convId, vid) => store.findRecordAsync(adapterId, convId, String(vid));
  /** The two not-founds an attachment road can end on, each naming where it looked. */
  const NOT_IN_EITHER = 'that message is not in the saved copy, and no read --around showed it in this conversation — find it first: vibespace-channels search "words" --full, then vibespace-channels read <conv> --around <msg id>';
  const VENDOR_HAS_NONE = 'that message is not in the saved copy, and the vendor has no such message (or no such file on it) any more — nothing fetched';
  async function ownerRecordOf(adapterId, convId, attId, msg) {
    const has = (r) => r && Array.isArray(r.attachments) && r.attachments.some((a) => a && String(a.id) === String(attId));
    if (msg) {
      const byMsg = await findStored(adapterId, convId, String(msg));
      if (byMsg && has(byMsg)) return byMsg;
    }
    const recs = store.readTail(adapterId, convId, { limit: 5000 });
    // B-5f20: the archive FIRST, then a message a vendor read showed in this conversation (`shown: true` — source 'vendor')
    return recs.find((r) => (!msg || String(r.vendorId) === String(msg)) && has(r)) || shownCarrier(adapterId, convId, attId, msg);
  }
  /**
   * A MESSAGE'S FORMATTED BODY, KEPT AT INGEST (lane channel-rich, D2): an
   * adapter that READ a part's bytes while normalizing (Gmail's text/html —
   * the thread read `format=full` carries it) holds them for a moment
   * (`heldAttachment(messageId, attId)` — taken once); the engine writes them
   * into the attachment cache the moment the record is durable, so the
   * window's formatted view costs ZERO vendor units and survives a restart.
   * Only `role: 'body'` attachments — never a picture (pictures stay on
   * demand, test-vendor-whitelist §7). Best effort: a failed write leaves the
   * route's on-demand fetch.
   */
  async function persistHeldBodies(rec, e, convId, fresh) {
    const take = e && e.adapter && typeof e.adapter.heldAttachment === 'function' ? e.adapter.heldAttachment : null;
    if (!take) return;
    for (const r of fresh) {
      for (const a of Array.isArray(r && r.attachments) ? r.attachments : []) {
        if (!a || a.role !== 'body') continue;
        const h = take(r.vendorId, a.id);
        if (!h || !h.data) continue;
        try {
          if (await store.attachmentGetAsync(rec.id, convId, a.id, r.vendorId)) continue;   // B-360d r1360: off the loop (a meta's open on the share held it)
          await store.attachmentPut(rec.id, convId, a.id, { msg: r.vendorId, data: h.data, name: peerName(a.name, 256) || null, mime: h.mime || a.mime || 'text/html' }, { budgetBytes: attachmentBudgetBytes() });
        } catch (err) { log.warn(`[channels] ${rec.id}: keeping the formatted body of ${r.vendorId} failed (${(err && err.message) || err}) — the window fetches it on demand`); }
      }
    }
  }
  /** lane channel-attach-read (B-d6b9, design 005 §2.A): WHAT AN AGENT IS TOLD beside the bytes — who sent the message
   *  that carries it and in which conversation (the head `read` prints: the read-time view + the agent's copy), and the
   *  type the vendor said; each a line piece through the belt (a peer's name, a title and a mail part's Content-Type are
   *  the peer's words). REACH IS ASKED AGAIN here: the fetch / the join awaited, and the owner's revoke may have landed
   *  inside it (the read route's rule — `stillSees`); a refusal passes through as it is. */
  async function agentAttachmentAnswer(ctx, adapterId, convId, attId, msg, r) {
    if (!stillSees(ctx, adapterId, convId)) return ACL.notFound();
    if (!r || !r.ok) return r;
    const { en, rec } = convFor(adapterId, convId);
    const stored = msg ? await findStored(adapterId, convId, String(msg)) : null;
    if (!stillSees(ctx, adapterId, convId)) return ACL.notFound();   // the reach again, after the lookup's await
    const inStore = !!(stored && Array.isArray(stored.attachments) && stored.attachments.some((a) => a && String(a.id) === String(attId)));
    const carrier = inStore ? stored : shownCarrier(adapterId, convId, attId, msg);   // B-5f20: or the message a vendor read showed
    const seen = carrier ? viewsOf(rec, [carrier]).map(agentCopy)[0] : null;
    const who = seen && seen.author ? seen.author.name || seen.author.id : null;
    const meta = r.meta || {};
    return {
      ok: true, file: r.file, cached: !!r.cached, source: inStore ? 'archive' : 'vendor',
      mime: meta.mime ? agentText(meta.mime, { kind: 'line', max: 128 }) : null, from: who ? agentText(who, { kind: 'line', max: 200 }) : null, conversation: { key: agentId(en.key), adapterId, id: agentId(convId), title: agentTitle(en, convId) },
    };
  }
  async function attachment(adapterId, convId, attId, { msg = null, retry = false, by = 'owner', principal: ctx = null, bound = ATTACHMENT_MAX_BYTES, room = null, gate = null } = {}) {
    // lane channel-attach-read (B-d6b9): AN AGENT'S FETCH is the read route's reach FIRST — a conversation it may not
    // read (hidden, requestable, a disabled account, none at all) is the uniform not-found, before the cache is asked
    const agent = by === 'agent';
    if (agent && !(ctx && ctx.kind === 'agent' && stillSees(ctx, adapterId, convId))) return ACL.notFound();
    const answer = (x) => (agent ? agentAttachmentAnswer(ctx, adapterId, convId, attId, msg, x) : x);
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec || !known(adapterId, convId)) return { ok: false, code: 'not-found', error: 'No such conversation' };
    // …and it names the MESSAGE that carries it (read prints both): a part of that record — never the formatted BODY (a
    // `role: 'body'` part: §25, an agent reads `text`, the window draws the body; its id is guessable, `part:1`), and never a
    // cached file of this conversation by an id no message it names carries — both the same not-found as no attachment
    if (agent) {
      // B-5f20: the archive FIRST; a message the saved copy does not hold, once a vendor read SHOWED it here (never body)
      const carrier = (msg ? await findStored(adapterId, convId, String(msg)) : null) || shownCarrier(adapterId, convId, attId, msg);
      if (!(ctx && ctx.kind === 'agent' && stillSees(ctx, adapterId, convId))) return ACL.notFound();   // r7024: the reach again after the carrier lookup's await — a revoke inside it answers the uniform not-found
      if (!carrier) return { ok: false, code: 'not-found', error: NOT_IN_EITHER };
      const part = carrier && Array.isArray(carrier.attachments) ? carrier.attachments.find((a) => a && String(a.id) === String(attId)) : null;
      if (!part || part.role === 'body') return { ok: false, code: 'not-found', error: 'no message in this conversation carries that attachment' };
    }
    const scope = msg ? String(msg) : null;
    const k = `${adapterId}/${convId}/${scope || ''}/${attId}`;
    // B-5ab4 step 3 part B unit 1 (lane nl-mounts, 主开发 r6565 / r6592 / r6654): A FILE KEPT FOR GOOD under the layout the hub names
    // (store.files, src/channel-files.js) is served FIRST — found by the record the vendor's message names (its own time: the month
    // level; its part: the display name), never by a vendor's text in a path; what is fetched lands through the streamed door
    const specOf = (r0) => { const part = r0 && Array.isArray(r0.attachments) ? r0.attachments.find((a) => a && String(a.id) === String(attId)) : null; return part && store.files ? { account: adapterId, kind: rec.kind, convTitle: conversationName(adapterId, convId), conv: convId, msg: String(r0.vendorId), msgAt: r0.at, att: String(attId), name: peerName(part.name, 256) || null, mime: part.mime || null, stated: Number.isFinite(Number(part.bytes)) && part.bytes != null ? Number(part.bytes) : null, author: r0.author && r0.author.name } : null; };
    const keptSpec = scope ? specOf((await findStored(adapterId, convId, scope)) || shownCarrier(adapterId, convId, attId, msg)) : null;   // the form on 2.369.430 (the chain follow's law, 主开发 r6748 (4)): the kept file's record found at ANY depth — a bounded synchronous miss lost an old message's kept copy   // the saved copy, else what a vendor read SHOWED (B-5f20)
    const kept = keptSpec ? await store.files.get(keptSpec) : null;
    if (kept && kept.file) noteOpened(kept.file);
    if (kept && kept.file) return answer({ ok: true, file: kept.file, meta: { id: String(attId), msg: scope, name: kept.record.name, mime: kept.record.mime, bytes: kept.record.kept && kept.record.kept.bytes, at: kept.record.at }, cached: true, kept: true });
    // the door's answers, worded as this route's (a cut by the caller's bound; a held room — the disk; a purge meanwhile; a name of another)
    const keepInto = async (spec, stream, source) => {
      let L;
      try { L = await store.files.put({ ...spec, stream, bound, room }); }
      catch (err) {
        // the vendor's body broke while it streamed (its own typed refusal), or the disk refused the bytes: NOTHING kept (the door
        // removed its temp); a person's Retry asks again at once (no remembered refusal for a broken body)
        if (err instanceof ChannelError) return { ok: false, code: err.code, error: String(err.message || err.code) };
        if (err && (err.code === 'ENOSPC' || err.code === 'EDQUOT')) return { ok: false, code: 'disk-low', error: 'the disk is full — the attachment was not kept' };
        // any other refusal of the disk (a read-only or refused folder, an I/O error): said in words, the path in the hub's log only
        log.warn(`[channels] ${adapterId}/${convId}: an attachment could not be kept: ${(err && err.message) || err}`);
        return { ok: false, code: 'store-error', error: `the attachment could not be kept on this hub (${(err && err.code) || 'error'})` };
      }
      if (L.gone) return { ok: false, code: 'account-changed', error: 'the account changed while the attachment was fetched — nothing was kept' };
      if (L.cut) return { ok: false, code: 'too-large', cut: L.cut, error: `the attachment is larger than ${Math.round(L.cut.bound / 1048576)} MB — nothing was kept` };
      if (L.held) return { ok: false, code: 'disk-low', error: 'the disk is nearly full — the attachment was not kept' };
      if (L.stands) return { ok: false, code: 'kept-name-stands', error: 'another file holds this attachment\'s place — nothing was replaced' };
      noteOpened(L.file);
      const lim = attachmentBudgetBytes();   // a person's number: beyond it the least recently opened go (r6592 A6); none: nothing ever
      const spare = (f) => f === L.file || (keptOpenedAt.get(f) || 0) >= now() - 60000;   // never the file just landed, nor one served this minute — asked LIVE, at each removal
      if (!L.already && Number.isFinite(lim)) store.files.trimTo(adapterId, lim, keptOpenedAt, { spare }).then((x) => { if (x.removed) log.log(`[channels] ${adapterId}: over the attachment limit — ${x.removed} least recently opened file(s) removed`); }, (e) => log.warn(`[channels] ${adapterId}: the attachment limit could not be kept: ${(e && e.code) || e}`));
      return { ok: true, file: L.file, meta: { id: String(attId), msg: String(spec.msg), name: L.record.name, mime: L.record.mime, bytes: L.bytes, at: L.record.at }, cached: false, kept: true, source };
    };
    // a file cached under the bare id before the key named the message is the owner's window's still (it opens what it
    // drew); an agent is never handed one — it cannot tell which mail of the thread wrote it. verify r2: and the window only
    // while ONE message of the conversation carries that id — a Gmail `part:N` repeats in every mail of a thread, so a bare
    // file of a repeated id is whichever mail was drawn first (mail g0's body opened as g1's body, as g2's PDF): re-fetched
    const legacy = () => {
      const o = store.attachmentGet(adapterId, convId, attId);
      if (!o || (o.meta && o.meta.msg)) return null;
      const carriers = store.readTail(adapterId, convId, { limit: 5000 }).filter((r) => r && Array.isArray(r.attachments) && r.attachments.some((a) => a && String(a.id) === String(attId)));
      return carriers.length === 1 && String(carriers[0].vendorId) === scope ? o : null;
    };
    const hit = store.attachmentGet(adapterId, convId, attId, scope) || (scope && !agent ? legacy() : null);
    const t = now();
    const remembered = rememberedRefusal(k, t);
    let v = Att.fetchVerdict({ cached: !!hit, remembered, retry: !!retry });
    if (v.act === 'serve') return answer({ ok: true, file: hit.file, meta: hit.meta, cached: true });
    if (v.act === 'refuse') return { ok: false, code: v.code, error: remembered.error, retryAfterSec: remembered.retryAfterSec ? Math.max(1, Math.ceil((remembered.until - t) / 1000)) : undefined, remembered: true };
    if (retry) attRefused.delete(k);
    const owner = await ownerRecordOf(adapterId, convId, attId, msg);
    const e = adapterFor(rec);
    const c = registry.capsOf(rec.kind);
    // lane channel-rich: a body the adapter still HOLDS from its ingest (zero vendor units) — written, then served
    const held = owner && e && e.adapter && typeof e.adapter.heldAttachment === 'function' ? e.adapter.heldAttachment(owner.vendorId, attId) : null;
    if (held && held.data) {
      const hatt = owner.attachments.find((a) => String(a.id) === String(attId)) || {};
      const hspec = specOf(owner);
      if (hspec) return answer(await keepInto({ ...hspec, mime: held.mime || hspec.mime || null }, Readable.from([Buffer.isBuffer(held.data) ? held.data : Buffer.from(held.data)]), owner.shown ? 'vendor' : 'archive'));
      const put = await store.attachmentPut(adapterId, convId, attId, { msg: scope, data: held.data, name: peerName(hatt.name, 256) || null, mime: held.mime || hatt.mime || null }, { budgetBytes: attachmentBudgetBytes() });
      if (!put) return answer({ ok: false, code: 'account-changed', error: 'the account changed while the attachment was fetched — nothing was kept' });   // 主开发 r2878 (a): the store refused a purged account's write
      return answer({ ok: true, file: put.file, meta: put.meta, cached: false, held: true, source: owner.shown ? 'vendor' : 'archive' });
    }
    v = Att.fetchVerdict({
      cached: false, remembered: null, owner: !!owner, fetchable: c.attachments === 'fetch', enabled: rec.enabled !== false,
      inflight: attInflight.has(k), backoff: inBackoff(e) || (Number(e.attBackoffUntil) || 0) > t, affordable: affordable(rec, e),
    });
    if (agent && v.act === 'join') return answer(await attInflight.get(k));   // a fetch already in flight: joined, no second charge
    switch (v.act) {
      case 'join': return attInflight.get(k);
      case 'fetch': break;
      default:
        if (v.code === 'not-found') return { ok: false, code: 'not-found', error: msg && !(await findStored(adapterId, convId, String(msg))) ? NOT_IN_EITHER : 'no message in this conversation carries that attachment' };
        if (v.code === 'not-supported') return { ok: false, code: 'not-supported', error: `${rec.label || rec.id} can list attachments but not fetch them` };
        if (v.code === 'disabled') return { ok: false, code: 'disabled', account: rec.id, error: `${rec.label || rec.id} is disabled` };   // B-7aef: the account's id — the page's «Enable this account» door
        if (v.code === 'backoff') {
          if (inBackoff(e)) return backoffRefusal(rec, e);
          const s = Math.max(1, Math.ceil(((Number(e.attBackoffUntil) || 0) - t) / 1000));
          return { ok: false, code: 'backoff', error: `the vendor rate-limited this account's last attachment fetch — it is tried again in ${s} s`, retryAfterSec: s, lastCode: 'rate-limited' };
        }
        return budgetRefusal(rec, e);
    }
    // THE AGENTS' SHARE (B-d6b9): an agent's fetch is an agent refresh's door — past `channels.agentBudgetSharePct` of
    // the account's minute it is refused by name with the wait, and what it spends is charged to the agents' share
    if (agent) { const sh = agentShareRefusal(rec, e); if (sh) return sh; }
    if (typeof gate === 'function') { const g = gate(rec, e); if (g) return g; }   // B-5ab4 unit 2's share and hold (its caller's gate)
    const att = owner.attachments.find((a) => String(a.id) === String(attId));
    const fspec = specOf(owner);   // the kept files' identity: the vendor's body is STREAMED into it (by an adapter that answers one)
    const run = (async () => {
      let r;
      // verify r2: the OWNER's fetch names its spender too — `e.chargeBy` is the pass's, and an agent's own refresh in flight
      // (`chargeTo: 'agent'`) put the owner's opened picture on the agents' share
      try { r = await spendAs(agent ? 'agent' : 'owner', () => vendor(rec, e, () => e.adapter.fetchAttachment(convId, { messageId: owner.vendorId, attachmentId: attId, mime: att.mime || null, name: att.name || null, answers: [owner.replyTo, owner.root].filter((x) => typeof x === 'string' && x), streamed: !!fspec }))); }
      catch (err) {
        const code = err instanceof ChannelError ? err.code : 'vendor-error';
        const retryAfterSec = Number(err && err.detail && err.detail.retryAfterSec) || null;
        const ttl = Att.negativeTtlMs(code, { retryAfterSec });
        // B-fbac: an adapter that NAMED why (its words carry the message and what it tried) keeps them over «no such message»
        const named = !!(err && err.detail && (err.detail.notInMessage || err.detail.recalled));
        const error = owner.shown && code === 'not-found' && !named ? VENDOR_HAS_NONE : String((err && err.message) || err);
        // integration 2.369.192 (R3 × R5): a call the account's END aborted (R5's dropLive — a disable, a disconnect, a new
        // sign-in: "the account changed") is NOT the vendor's refusal — an answer that outlived its entry keeps nothing, the
        // negative cache included (else the next ask read a remembered `transport` before the account's own `disabled`)
        const ended = outlived(rec, e);
        // B-fbac: the vendor says the message was deleted / recalled — said by name, and the recall is RECORDED (the revisions'
        // own fact speller), so the read says «recalled» and offers no fetch from now on. Cure (the verdict): only when the
        // answer did not outlive its entry, and ONCE (the recheck site's guard — a Retry after the TTL appends nothing new)
        if (err && err.detail && err.detail.recalled === true) {
          if (!ended) {
            try {
              const sides0 = store.readSide(rec.id, convId, { msgs: new Set([String(owner.vendorId)]) }).filter((x) => x && (x.k === 'rv' || x.k === 'fx'));
              if (!Rev.recalledAtOf(sides0)) appendSides(rec, convId, [{ k: 'fx', msg: String(owner.vendorId), at: now(), src: 'recheck', facts: Rev.recallFacts() }]);
            } catch (e2) { log.warn(`[channels] ${rec.id}/${convId}: the recall could not be recorded: ${(e2 && e2.message) || e2}`); }
            attRefused.set(k, { code: 'recalled', error, retryAfterSec: null, until: now() + Att.negativeTtlMs('not-found') });
          }
          return { ok: false, code: 'recalled', error };
        }
        // B-5ab4 unit 1 (r6592 A3): the vendor NO LONGER SERVES it — remembered on the kept file's record (what was kept stays)
        if (!ended && code === 'not-found' && owner.shown !== false) { const gspec = specOf(owner); if (gspec) { try { await store.files.mark(gspec, { gone: { status: code } }); } catch (e3) { log.warn(`[channels] ${rec.id}/${convId}: «no longer served» could not be remembered: ${(e3 && e3.code) || e3}`); } } }
        if (ttl && !ended) attRefused.set(k, { code, error, retryAfterSec: Att.TRANSIENT.includes(code) || code === 'vendor-error' ? Math.ceil(ttl / 1000) : null, until: now() + ttl });
        // a rate limit is the ACCOUNT's, not this picture's: the other thumbnails of the render wait it out too
        if (code === 'rate-limited' && !ended) e.attBackoffUntil = now() + (ttl || Att.NEGATIVE_TTL.transient);
        return { ok: false, code, error, ...(Att.TRANSIENT.includes(code) || code === 'vendor-error' ? { retryAfterSec: Math.max(1, Math.ceil((ttl || Att.NEGATIVE_TTL.transient) / 1000)) } : {}) };
      }
      const drop = () => { if (r && r.stream && typeof r.stream.cancel === 'function') r.stream.cancel(); };   // a body never read is ENDED (its socket freed)
      if (outlived(rec, e)) { drop(); return { ok: false, code: 'account-changed', error: 'the account changed while the attachment was fetched — nothing was kept' }; } // R5 verify: an answer that outlived its entry keeps nothing
      const tooLarge = () => { if (bound === ATTACHMENT_MAX_BYTES) attRefused.set(k, { code: 'too-large', error: 'too large', retryAfterSec: null, until: now() + Att.negativeTtlMs('too-large') }); };   // the release's bound is remembered; a caller's own is its find (A3)
      if (r && r.stream) {
        // B-5ab4 unit 1: A STREAMED BODY — its said length over the bound is refused BEFORE a byte is read; else it streams into the
        // kept files' door, which cuts it at the bound by its own count (a length that lies is no way past it)
        const said = Number(r.length);
        if (!fspec || (Number.isFinite(said) && said > bound)) {
          drop();
          if (!fspec) return { ok: false, code: 'vendor-error', error: 'the adapter answered a stream where bytes were asked — nothing was kept' };
          tooLarge();
          return { ok: false, code: 'too-large', cut: { by: 'length', bound, bytes: said }, error: `the attachment is ${Math.round(said / 1048576)} MB — larger than ${Math.round(bound / 1048576)} MB` };
        }
        const out = await keepInto({ ...fspec, name: fspec.name || peerName(r.name, 256) || null, mime: r.mime || fspec.mime || null }, r.stream, owner.shown ? 'vendor' : 'archive');
        if (out && out.code === 'too-large') tooLarge();
        return out;
      }
      const data = r && Buffer.isBuffer(r.data) ? r.data : Buffer.from((r && r.data) || '');
      if (data.length > ATTACHMENT_MAX_BYTES) {
        attRefused.set(k, { code: 'too-large', error: 'too large', retryAfterSec: null, until: now() + Att.negativeTtlMs('too-large') });
        return { ok: false, code: 'too-large', error: `the attachment is ${Math.round(data.length / 1048576)} MB — larger than ${ATTACHMENT_MAX_BYTES / 1048576} MB` };
      }
      if (fspec) return keepInto({ ...fspec, name: fspec.name || peerName(r && r.name, 256) || null, mime: (r && r.mime) || fspec.mime || null }, Readable.from([data]), owner.shown ? 'vendor' : 'archive');
      const put = await store.attachmentPut(adapterId, convId, attId, { msg: scope, data, name: peerName(att.name, 256) || peerName(r && r.name, 256) || null, mime: (r && r.mime) || att.mime || null }, { budgetBytes: attachmentBudgetBytes() });
      if (!put) return { ok: false, code: 'account-changed', error: 'the account changed while the attachment was fetched — nothing was kept' };   // r2878 (a)
      if (put.evicted.length) log.log(`[channels] ${adapterId}: attachment cache over ${Math.round(attachmentBudgetBytes() / 1048576)} MB — evicted ${put.evicted.length} least-recently-used file(s)`);
      return { ok: true, file: put.file, meta: put.meta, cached: false, evicted: put.evicted.length, source: owner.shown ? 'vendor' : 'archive' };
    })();
    attInflight.set(k, run);
    try { return await answer(await run); } finally { attInflight.delete(k); }
  }

  /** B-5ab4 step 3 part B unit 1 (lane nl-mounts, r6592 A3): a page's records with each attachment's KEPT FILE's finds — `keptState`
   *  { kept, over, gone, removed } (the tile: «no longer served», unit 2's «larger than the size»); COPIES (the log's records are
   *  never touched), read off the loop one small read at a time; a record without a kept file's record carries none. */
  async function keptStates(adapterId, convId, records) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec || !store.files || !Array.isArray(records)) return records;
    // the records' small reads EIGHT AT A TIME (the fresh read's should 11: one after another, a page of 200 waited on each)
    const asks = [];
    records.forEach((r, i) => { if (r && Array.isArray(r.attachments)) r.attachments.forEach((a, j) => { if (a && a.role !== 'body' && a.id != null) asks.push({ i, j, spec: { account: adapterId, kind: rec.kind, conv: convId, msg: String(r.vendorId), msgAt: r.at, att: String(a.id) } }); }); });
    const found = new Map();
    let next = 0;
    const worker = async () => {
      while (next < asks.length) {
        const q = asks[next++];
        try { const kr = await store.files.recordOf(q.spec); if (kr) found.set(`${q.i}/${q.j}`, { kept: kr.kept || null, over: kr.over || null, gone: kr.gone || null, removed: kr.removed || null }); } catch (e) { log.warn(`[channels] ${adapterId}/${convId}: a kept file's record could not be read (${(e && e.code) || e})`); }
      }
    };
    await Promise.all(Array.from({ length: Math.min(8, asks.length) }, worker));
    if (!found.size) return records;
    return records.map((r, i) => (r && Array.isArray(r.attachments) && r.attachments.some((a, j) => found.has(`${i}/${j}`)) ? { ...r, attachments: r.attachments.map((a, j) => (found.has(`${i}/${j}`) ? { ...a, keptState: found.get(`${i}/${j}`) } : a)) } : r));
  }

  // ══ lane message-facts (B-f066, design 007 S5): THE FACTS OF A MESSAGE STORED BEFORE THEM ═══════════════
  // The owner opens Details on a message whose record carries no facts (stored before the lane): ONE `factsOf` of the
  // whole thread — single-flight per thread, through the account's budget and back-off, refusals by name (the attachment
  // route's discipline) — writes an `fx` side line for EVERY message of this conversation's log it names; every later ask
  // (any message of that thread) is a side hit, served free. Only the owner's route asks: ingest never backfills, an
  // agent's read prints what is stored.
  const factsFlights = new Map();   // `${adapterId}/${convId}` → the ONE thread read in flight
  async function storedOf(adapterId, convId, vid) {
    const hit = await findStored(adapterId, convId, vid);   // the chain follow (r6748 (4)): the awaiting lookup — a stored message is findable at any depth
    if (hit) return hit;
    return store.readTail(adapterId, convId, { limit: 5000 }).find((r) => String(r.vendorId) === vid) || null;
  }
  async function messageFacts(adapterId, convId, msg) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec || !known(adapterId, convId)) return { ok: false, code: 'not-found', error: 'No such conversation' };
    const vid = typeof msg === 'string' ? msg : '';
    if (!vid || vid.length > 512 || /[\u0000-\u001f\u007f]/.test(vid)) return { ok: false, code: 'bad-request', error: 'msg is required (a message id of this conversation, at most 512 characters)' };
    const c = registry.capsOf(rec.kind);
    if (!(Array.isArray(c.facts) && c.facts.length)) return { ok: false, code: 'not-supported', error: `${rec.label || rec.id} declares no message facts` };
    const owner = await storedOf(adapterId, convId, vid);
    if (!owner) return { ok: false, code: 'not-found', error: 'no message of this conversation has that id' };
    const fxOf = () => store.readSide(adapterId, convId, { msgs: new Set([vid]) }).filter((x) => x && x.k === 'fx');
    const fx0 = fxOf();
    if (Array.isArray(owner.facts) || fx0.length) return { ok: true, msg: vid, facts: Facts.foldFacts(owner.facts, fx0), cached: true };
    if (!METHOD_GATES.factsOf(c)) return { ok: false, code: 'not-supported', error: `${rec.label || rec.id} cannot read the facts of a message stored before them` };
    if (rec.enabled === false) return { ok: false, code: 'disabled', account: rec.id, error: `${rec.label || rec.id} is disabled` };   // B-7aef: the account's id — the page's «Enable this account» door
    const k = `${adapterId}/${convId}`;
    const e = adapterFor(rec);
    if (!factsFlights.has(k)) {
      if (inBackoff(e)) return backoffRefusal(rec, e);
      if (!affordable(rec, e)) return budgetRefusal(rec, e);
      const run = (async () => {
        let r;
        try { r = await vendor(rec, e, () => e.adapter.factsOf(convId)); }
        catch (err) {
          const retryAfterSec = Number(err && err.detail && err.detail.retryAfterSec) || null;
          return { ok: false, code: err instanceof ChannelError ? err.code : 'vendor-error', error: String((err && err.message) || err), ...(retryAfterSec ? { retryAfterSec } : {}) };
        }
        if (outlived(rec, e)) return { ok: false, code: 'account-changed', error: 'the account changed while the facts were read — nothing was kept' };
        // ONE fx line per message of THIS conversation's log the answer names (an empty list = "asked, none"); an id the
        // log does not hold is never written — another conversation's message cannot ride this side log
        const got0 = r && r.facts && typeof r.facts === 'object' ? r.facts : {};
        const tail = store.readTail(adapterId, convId, { limit: 5000 });
        const held = new Set(tail.map((x) => String(x.vendorId)));
        // verify r1 F3: a stored message the answer does NOT name (re-threaded or deleted at the vendor) is "asked, none"
        // too — before, its every Details click (and every reload's) was one more metered read of the whole thread
        const got = { ...got0 };
        for (const x of tail) if (!Array.isArray(x.facts) && !Object.prototype.hasOwnProperty.call(got, String(x.vendorId))) got[String(x.vendorId)] = [];
        const t = now();
        const ids = Object.keys(got).filter((id) => held.has(id));
        // written straight to the log (each line judged by `validateSide`), no side broadcast: the asking window has the
        // answer (`all`), another window's ask is a side hit
        const ok = [];
        for (const id of ids) { const v = validateSide({ k: 'fx', msg: id, at: t, src: 'list', facts: got[id] }); if (v.ok) ok.push(v.side); else log.warn(`[channels] ${k}: a facts side line was refused ${v.code}`); }
        const w = ok.length ? store.appendSide(adapterId, convId, ok) : { appended: 0 };
        return { ok: true, appended: w.appended || 0, all: Object.fromEntries(ids.map((id) => [id, got[id]])) };
      })();
      factsFlights.set(k, run);
      run.finally(() => factsFlights.delete(k));
    }
    const res = await factsFlights.get(k);
    if (!res.ok) return res;
    return { ok: true, msg: vid, facts: Facts.foldFacts(owner.facts, fxOf()), cached: false, all: res.all };
  }

  // ══ lane channel-threads (2026-09-28): THREADS + REACTIONS ═══════════════════════════════════════════
  // The owner: "我发现你似乎不支持 lark 的内嵌回复 (thread) 功能, 以及 reaction (附加在消息上的表情)". A message's
  // PLACE is derived from the log (PURE src/channel-thread.js), its REACTIONS folded from the side log (PURE
  // src/channel-reactions.js, invariant 8 of the store) — both at READ time, never stored on the message line.
  // Every metered read is drain rule 20 (PURE src/channel-drain.js): the reaction trickle for the OPEN window's
  // visible rows only, the thread walk on the pane's open; a REACTION NEVER OPENS A TURN (test-architecture §64).
  const THREAD_IX_RECORDS = 5000;
  const THREAD_IX_LRU = 32;
  const MSG_CONV_MAX = 200000;
  /** verify r1 (MONEY / the event loop): a reaction event that names a message this account never stored used to
   *  search the WHOLE account store — every message log read into memory and scanned — once per event, and a miss
   *  was never remembered (measured: 14.3 MiB read per event on a 12-conversation account, 717 MiB for 50 events on
   *  ONE unknown id). Lark delivers a reaction event for every message of every chat the bot is in, listed here or
   *  not, and a member can toggle one in a loop. A MISS is remembered (bounded, with a TTL — a message stored later
   *  is placed by the write hook's positive memo first) and the store search itself has a per-account budget per
   *  minute; past it an unplaceable event is dropped `message-unknown` (acked) with `why: 'locate-budget'` — the
   *  next list snapshot of that message is the truth for its counts anyway. */
  const MSG_MISS_MAX = 20000;
  const MSG_MISS_TTL_MS = 10 * 60e3;
  const LOCATE_PER_MIN = 30;
  const SIDE_PATCH_MAX = 50;
  const SIDE_NOTIFY_DEBOUNCE_MS = 250;
  const EMOJI_SET_TTL_MS = 6 * 3600e3;
  const THREAD_WALKS_KEPT = 200;
  const reactionsPerMin = () => Math.round(setting('channels.reactionsPerMin'));
  const reactionsTtlMs = () => setting('channels.reactionsTtlMin') * 60e3;
  const threadFloorMs = () => setting('channels.threadFloorSec') * 1000;
  /** `${adapterId}/${convId}` → { recs: Map<vendorId, record>, ix|null } — the newest THREAD_IX_RECORDS of a
   *  conversation and the index over them, LRU-bounded; kept current by the store's write hook. */
  const thIx = new Map();
  /** `${adapterId}\0${vendorId}` → convId — which conversation holds a message (a Lark reaction event names none). */
  const msgConv = new Map();
  const msgMiss = new Map();   // `${adapterId}\0${vendorId}` → the instant the store search found nothing (verify r1)
  const locateMinute = new Map();   // adapterId → [instants of store searches in the last 60 s]
  const noteMsgConv = (adapterId, convId, vendorId) => {
    const k = `${adapterId}\u0000${vendorId}`;
    if (msgConv.has(k)) msgConv.delete(k);
    msgConv.set(k, convId);
    if (msgMiss.size && msgMiss.has(k)) msgMiss.delete(k);
    if (msgConv.size > MSG_CONV_MAX) { const it = msgConv.keys(); for (let i = msgConv.size - MSG_CONV_MAX; i > 0; i--) msgConv.delete(it.next().value); }
  };
  /** THE STORE'S WRITE HOOK: an append feeds the caches its fresh records; a prepend / trim drops the thread index. */
  function onStoreWrite(adapterId, convId, what) {
    const k = `${adapterId}/${convId}`;
    const w = what || {};
    if (w.kind === 'append' || w.kind === 'prepend') for (const r of w.fresh || []) if (r && r.vendorId) noteMsgConv(adapterId, convId, String(r.vendorId));
    if (w.kind === 'append') {
      const c = thIx.get(k);
      if (c) { for (const r of w.fresh || []) if (r && r.vendorId) c.recs.set(String(r.vendorId), r); c.ix = null; }
    } else if (w.kind === 'prepend' || w.kind === 'trim') thIx.delete(k);
    else if (w.kind === 'place') {
      // lane lark-threads (A1): a stored record's place WIDENED (the store's one door) — the thread index re-derives from
      // the patched copies at once, and the widened topics are owed a walk + said to every window (`markPlaces`)
      const c = thIx.get(k);
      if (c) { for (const p of w.patched || []) { const r0 = c.recs.get(String(p.vendorId)); if (r0) c.recs.set(String(p.vendorId), Thr.applyPlace(r0, p)); } c.ix = null; }
      track(markPlaces(adapterId, convId, w.patched || []));
    }
  }
  /**
   * A WIDENED PLACE IS A THREAD OWED (lane lark-threads A1, 2026-10-01): every topic key the place door wrote is owed a
   * walk exactly as a feed-named key is (drain rule 20 via the timer — `threadOwed`, its reach = one recheck cadence
   * back: a reply older than that was never news), where replies are listed separately; and the roots' rows grow their
   * chip in every open window (`notifyThreads` — the result rides the broadcast, no reload). Capability-gated on the
   * threads row, never an adapter id.
   */
  async function markPlaces(adapterId, convId, patched) {
    const keys = [...new Set((patched || []).map((p) => p && p.threadKey).filter(Boolean).map(String))];
    if (!keys.length || stopped) return;
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return;
    const separate = threadsRow(registry.capsOf(rec.kind)).listing === 'separate';
    if (separate) {
      const t = now();
      await store.index.update(() => {
        const en = store.index.entry(adapterId, convId, { create: false });
        if (!en || en.unlistedAt) return;
        const prevOwed = en.threadOwed;
        const mt = Feed.mergeThreadOwed(en.threadOwed, new Map(keys.map((x) => [x, t])));
        en.threadOwed = mt.marks;
        en.threadReach = Feed.mergeThreadReach(en.threadReach, prevOwed, keys, t - setting('channels.threadRecheckSec') * 1000, mt.marks);
      });
    }
    notifyThreads(adapterId, convId, keys);
  }
  /** The conversation's thread index (built from the newest THREAD_IX_RECORDS on first use), with `extra` records
   *  (an older page the window paged to) folded in so their places resolve too. */
  function threadIxOf(adapterId, convId, extra = null) {
    const k = `${adapterId}/${convId}`;
    let c = thIx.get(k);
    if (!c) {
      c = { recs: new Map(), ix: null };
      // the .197 integration (lane-redact's clear census): the log of a conversation this engine KNOWS (an index row) —
      // never another's; an unknown one's index is built from the records the caller hands (`extra`) alone
      // lane lark-threads (B2/B3): the records through the ONE view door — a quote's author, a pane's participants read the
      // owner's name / the vendor's way, never "app"
      const vrec = adapterRecords().adapters.find((x) => x.id === adapterId) || null;
      if (store.index.live()[k]) for (const r0 of store.readTail(adapterId, convId, { limit: THREAD_IX_RECORDS })) { const r = vrec ? viewOf(vrec, r0) : r0; if (r && r.vendorId) { c.recs.set(String(r.vendorId), r); noteMsgConv(adapterId, convId, String(r.vendorId)); } }
      thIx.set(k, c);
      if (thIx.size > THREAD_IX_LRU) thIx.delete(thIx.keys().next().value);
    } else { thIx.delete(k); thIx.set(k, c); }
    let added = false;
    for (const r of extra || []) if (r && r.vendorId && !c.recs.has(String(r.vendorId))) { c.recs.set(String(r.vendorId), r); added = true; }
    if (!c.ix || added) c.ix = Thr.threadIndex([...c.recs.values()], { convId });
    return c.ix;
  }
  /** The account's reaction vocabulary (the adapter's `reactionSet`, cached 6 h; a declaration for Lark and the
   *  fake — no vendor call). Asked in the background; a fold before it lands draws keys as `:key:`. */
  function vocabularyOf(rec, e) {
    if (!reactionsRow(registry.capsOf(rec.kind)).add) return null;
    const v = e.rxSet;
    if ((!v || now() - v.at > EMOJI_SET_TTL_MS) && !e.rxSetFlight) {
      e.rxSetFlight = e.adapter.reactionSet().then((set) => { e.rxSet = { set: set || null, at: now() }; }, (err) => { e.rxSet = { set: null, at: now(), error: (err && err.code) || 'vendor-error' }; }).finally(() => { e.rxSetFlight = null; });
    }
    return v && v.set ? v.set : null;
  }
  /** The members' names a snapshot's ids resolve against (the conversation's authors, a delta's own actor name). */
  function namesOf(adapterId, convId) {
    const en = store.index.live()[`${adapterId}/${convId}`];
    const m = new Map();
    for (const a of (en && Array.isArray(en.authors)) ? en.authors : []) if (a && a.id) m.set(String(a.id), peerName(String(a.name || ''), 200) || '');
    return m;
  }
  /** Fold the side log for these messages → Map<vendorId, the read-shape list>. */
  function reactionsFor(rec, convId, vids, { e = null, sides: given = null } = {}) {
    const out = new Map();
    const list = [...new Set((vids || []).map(String))].filter(Boolean);
    if (!rec || !list.length || reactionsRow(registry.capsOf(rec.kind)).read === 'none') return out;
    const ee = e || adapterFor(rec);
    const sides = given || store.readSide(rec.id, convId, { msgs: new Set(list) });   // ONE read per page (verify r1)
    if (!sides.length) return out;
    const by = new Map();
    for (const x of sides) { const k = String(x.msg); if (!by.has(k)) by.set(k, []); by.get(k).push(x); }
    const opts = { selfId: ee.adapter.selfId(), names: namesOf(rec.id, convId), vocabulary: vocabularyOf(rec, ee) };
    for (const [vid, xs] of by) { const f = Rx.foldReactions(xs.filter((x) => x.k === 'rx'), opts); if (f.length) out.set(vid, f); }
    return out;
  }
  /** A thread's walked stamp (the chip's "open to load" until a walk ran) — on the index entry, bounded. */
  const walkedAt = (en, key) => Number((en && en.threadWalks && en.threadWalks[key]) || 0) || null;
  /** THE CUT WALK'S STOP (verify r3): `threadCuts[key] = {stopAt, at}` beside `threadWalks`, bounded like it (the newest
   *  THREAD_WALKS_KEPT), FLUSHED at once — it must be on disk before the page that moves the derived anchor is appended
   *  (the index's own write is debounced; a crash inside the debounce would leave the hole this closes). */
  async function writeThreadCut(adapterId, convId, key, stopAt) {
    await store.index.update(() => {
      const en = store.index.entry(adapterId, convId, { create: false });
      if (!en) return;
      const tc = { ...(en.threadCuts && typeof en.threadCuts === 'object' ? en.threadCuts : {}), [key]: { stopAt: String(stopAt).slice(0, 512), at: now() } };
      const ks = Object.keys(tc).sort((a, b) => (Number(tc[b] && tc[b].at) || 0) - (Number(tc[a] && tc[a].at) || 0));
      en.threadCuts = Object.fromEntries(ks.slice(0, THREAD_WALKS_KEPT).map((x) => [x, tc[x]]));
    });
    if (!(await store.index.durable())) log.warn(`[channels] ${adapterId}/${convId}: the thread walk's stop did not reach the disk (the index write failed — it rides the retry)`);
  }
  /**
   * THE READ SHAPE (spec §3.5): a page of records as the window reads it — `withBlocks` + each record's `place`
   * ({quote, thread}) + its `reactions` (the fold). `agent` = the agent's copy: no render tree, reactions WITHOUT
   * `by` (§6.4 — counts and "the account owner", never who), the place as words (`placeText`).
   */
  function withView(rec, records, { convId = null, agent = false } = {}) {
    // the agent's copy passes the same read-time view as the window's page (lane channel-rich: a bot's name, markup read)
    // — then agentCopy (lark-search-poll verify r3: withoutBlocks — no tree, no formatted body — and the frame rule +
    // the name door re-run on the way out); the window's page = withBlocks (which runs viewsOf itself)
    const base = agent ? viewsOf(rec, records).map(agentCopy) : withBlocks(rec, records);
    if (!rec || !base.length) return base;
    const cid = convId || (base[0] && base[0].convId);
    const c = registry.capsOf(rec.kind);
    const th = threadsRow(c), rxr = reactionsRow(c);
    let ix = null, rx = new Map(), sidesTh = new Map();
    // lane message-facts (B-f066): an adapter that declares facts folds its `fx` side lines in (`sidesFx`); one that can read a
    // stored thread's facts (`factsOf`) marks a record stored before them (`factsAsk` — the window's Details asks, ONCE per thread)
    const factsOn = Array.isArray(c.facts) && c.facts.length > 0;
    const canAsk = !agent && METHOD_GATES.factsOf(c);
    const sidesFx = new Map();
    // lane channel-record-revisions: an adapter whose stored messages can still learn a recall / an edit folds its `rv` and
    // `fx` lines into `recalledAt` + `versions` (the current body = the newest version; the record stays the original)
    const revOn = revisionsRow(c).how !== 'none';
    const sidesRv = new Map();
    try { if (th.read !== 'none') ix = threadIxOf(rec.id, cid, base); } catch (err) { log.warn(`[channels] ${rec.id}/${cid}: thread index failed: ${(err && err.message) || err}`); }
    try {
      // ONE side read per page (verify r1): the reactions and the thread stats come off the same lines
      const sides = (rxr.read !== 'none' || th.read !== 'none' || factsOn || revOn) ? store.readSide(rec.id, cid, { msgs: new Set(base.map((r) => r && String(r.vendorId))) }) : [];
      if (revOn) for (const x of sides) if (x.k === 'rv' || x.k === 'fx') { const k = String(x.msg); if (!sidesRv.has(k)) sidesRv.set(k, []); sidesRv.get(k).push(x); }
      if (factsOn) for (const x of sides) if (x.k === 'fx') { const k = String(x.msg); if (!sidesFx.has(k)) sidesFx.set(k, []); sidesFx.get(k).push(x); }
      if (rxr.read !== 'none') rx = reactionsFor(rec, cid, base.map((r) => r && r.vendorId), { sides });
      if (th.read !== 'none') for (const x of sides) if (x.k === 'th') sidesTh.set(String(x.msg), x);
    } catch (err) { log.warn(`[channels] ${rec.id}/${cid}: the side log could not be read: ${(err && err.message) || err}`); }
    const en = store.index.live()[`${rec.id}/${cid}`];
    const separate = th.listing === 'separate';
    const t = now();
    return base.map((r) => {
      if (!r || !r.vendorId) return r;
      const out = { ...r };
      if (ix) {
        const place = Thr.placeOf(r, ix);
        if (place.thread) {
          const vs = place.thread.isRoot ? sidesTh.get(String(r.vendorId)) : null;
          if (vs) { const m = Thr.mergeThreadStats({ count: place.thread.count, lastAt: place.thread.lastAt, participants: [] }, vs); place.thread.count = m.count; place.thread.lastAt = m.lastAt; }
          if (separate) { const w = walkedAt(en, place.thread.key); place.thread.walked = !!w; place.thread.walkedAt = w; }
          place.thread.separate = separate;
        }
        if (place.quote || place.thread) out.place = place;
        if (agent && (place.quote || place.thread)) { const w = Thr.agentPlaceLine(place, { now: t }); out.placeText = w; }
      }
      const list = rx.get(String(r.vendorId));
      if (list && list.length) out.reactions = agent ? Rx.forAgent(list) : list;
      if (agent && list && list.length) out.reactionsText = Rx.agentReactionsLine(list);
      if (factsOn) {
        const fx = sidesFx.get(String(r.vendorId)) || [];
        const folded = fx.length ? Facts.foldFacts(r.facts, fx) : (Array.isArray(r.facts) ? r.facts : []);
        if (folded.length) out.facts = agent ? agentFacts(folded) : folded; else delete out.facts;
        if (agent && out.facts && r.kind !== 'draft') { const w = Facts.agentFactLines(out.facts); if (w) out.factsText = w; }   // lane gmail-draft-not-a-message: a draft went to nobody — no To / Cc line
        if (canAsk && !Array.isArray(r.facts) && !fx.length) out.factsAsk = true;
      }
      if (revOn) Object.assign(out, revisionView(r, sidesRv.get(String(r.vendorId)) || [], { agent }));
      return out;
    });
  }

  // ── the SIDE broadcast: ONE per batch, the RESULT pushed (the cache-invalidation law) ──
  const sideBatch = new Map();   // `${adapterId}/${convId}` → Set<vendorId>
  let sideTimer = null;
  /** A side change on these messages: batched (a burst of reaction events is ONE broadcast), then each changed
   *  message's FOLDED list rides the broadcast (`patches`, ≤ SIDE_PATCH_MAX per conversation — past it the
   *  window re-reads the page, `rereadReactions`). */
  function notifySide(adapterId, convId, msgs) {
    const k = `${adapterId}/${convId}`;
    if (!sideBatch.has(k)) sideBatch.set(k, new Set());
    for (const m of msgs || []) sideBatch.get(k).add(String(m));
    if (sideTimer || stopped) return;
    sideTimer = setTimeout(flushSide, SIDE_NOTIFY_DEBOUNCE_MS);
    if (sideTimer.unref) sideTimer.unref();
  }
  // B-43bc (the B-55dc residual): a live member whose Task Groups are still being READ (the roster's `groupsUnread`) is
  // never judged «not a member» on that answer — a delivery first waits for the read (readMembership: bounded, off the loop),
  // then judges a fresh roster. The wake (onFresh), the recall note (noteRecall) and the reaction digest (flushSide) do.
  const unreadNow = (cids = null) => {
    try { const want = Array.isArray(cids) ? new Set(cids.map(String)) : null; return (liveSessions() || []).some((x) => x && x.groupsUnread && (!want || want.has(String(x.cid)))); } catch { return false; }
  };
  const readFirst = async (cids = null) => {
    if (typeof readMembership !== 'function' || !unreadNow(cids)) return 0;
    try { return await readMembership(cids); } catch { return 0; }
  };
  // B-43bc CURE (主开发 04:09Z — «said, never silent»; the third form 09:05Z, laws L1–L5): a delivery whose audience is STILL
  // being read when the hold ends (the decided read's bound, or at once for a path in its back-off) is KEPT, never dropped —
  // the wake's records for a watcher that names THAT member (its via row, a named agent an exception re-judges, its
  // All-agents item, its split group item), a recall's note (its «noted» mark left unset), a reaction digest's line — and
  // re-judged by heldPass when the read lands (the store's signal → membershipChanged) and at the latest every HELD_LOOK_MS
  // after it. A GROUP's OWN row is never kept (L2): its round-robin wakes a member that carries the groups it knows, or its
  // hits wait as the durable pending row, as on the release. A re-run keeps nothing new (L3). ONE journal line a hold
  // (never a line a message). Memory only: a restart forgets it (as the owed batches). Past the bound a kept delivery is
  // dropped and SAID — one line a conversation and member until that member's hold clears (L4).
  const HELD_LOOK_MS = 30e3;
  const HELD_CONVS = Math.max(1, Math.floor(Number(heldBound && heldBound.convs) || 200));
  const HELD_PER_CONV = Math.max(1, Math.floor(Number(heldBound && heldBound.perConv) || 50));
  const heldUnread = new Map();   // `${adapterId}/${convId}` → {adapterId, convId, cids: Set, wake: Map(record id → {r, at, pks: Set}), notes: Map(vid → Set(cid))}
  let heldTimer = null, heldBusy = false;
  const liveUnreadCids = () => { try { return (liveSessions() || []).filter((x) => x && x.cid && x.groupsUnread).map((x) => String(x.cid)); } catch { return []; } };
  /** The member a per-member watcher key names (`agent:<cid>`, `everyone:*><cid>`, `group:<G>><cid>`); null for a group's own. */
  const cidOfPk = (pk) => { const k = String(pk || ''); const i = k.indexOf('>'); return i >= 0 ? k.slice(i + 1) : k.startsWith('agent:') ? k.slice(6) : null; };
  // L4: PAST THE BOUND IT IS SAID — one line a (conversation, member), again only after that member's hold cleared (its read
  // landed: clearOverSaid at the end of every look)
  const overSaid = new Set();   // `${adapterId}/${convId}\u0000${cid}`
  function sayOver(key, what, cids) {
    const fresh = [...new Set((cids || []).filter(Boolean).map(String))].filter((c) => !overSaid.has(`${key}\u0000${c}`));
    if (!fresh.length) return;
    for (const c of fresh) overSaid.add(`${key}\u0000${c}`);
    while (overSaid.size > HELD_CONVS * HELD_PER_CONV) overSaid.delete(overSaid.values().next().value);
    log.warn(`[channels] ${key}: past the kept bound (${HELD_CONVS} conversations × ${HELD_PER_CONV} each) — ${what} kept for ${fresh.join(', ')} DROPPED; said once for this conversation and member until its Task Groups read lands`);
  }
  function clearOverSaid() { for (const k of [...overSaid]) if (!unreadNow([k.slice(k.lastIndexOf('\u0000') + 1)])) overSaid.delete(k); }
  function holdFor(kind, rec, convId, cids, add) {
    const key = `${rec.id}/${convId}`;
    let h = heldUnread.get(key);
    if (!h) {
      if (heldUnread.size >= HELD_CONVS) { const [k0, h0] = heldUnread.entries().next().value; heldUnread.delete(k0); sayOver(k0, 'every delivery', [...h0.cids]); }
      h = { adapterId: rec.id, convId, cids: new Set(), wake: new Map(), notes: new Map() }; heldUnread.set(key, h);
    }
    const who = [...new Set(cids.map(String))];
    for (const c of who) h.cids.add(c);
    add(h);
    while (h.wake.size > HELD_PER_CONV) { const [id0, e0] = h.wake.entries().next().value; h.wake.delete(id0); sayOver(key, 'a wake', [...e0.pks].map(cidOfPk)); }
    while (h.notes.size > HELD_PER_CONV) { const [v0, c0] = h.notes.entries().next().value; h.notes.delete(v0); sayOver(key, 'a recall note', [...c0]); }
    log.warn(`[channels] ${key}: a ${kind} judged on «still reading» for ${who.join(', ')} — KEPT for them, delivered when their Task Groups read lands (the store's signal; at the latest ${Math.round(HELD_LOOK_MS / 1000)} s after it)`);
    if (!heldTimer && !stopped) { heldTimer = setInterval(() => { track(heldPass()); }, HELD_LOOK_MS); if (heldTimer.unref) heldTimer.unref(); }
  }
  /** The kept deliveries whose members are read now are judged again, ONCE: the wake through the owed road (it reaches only
   *  the watchers it was kept for, and keeps nothing new — L3), the note through noteRecall (its mark still unset), the
   *  digest re-batched. */
  async function heldPass() {
    if (store.wallHeld('heldPass')) return 0;   // B-f276 wall: kept deliveries are never dropped over a list nobody read
    if (heldBusy || stopped) return 0;
    if (!heldUnread.size) { clearOverSaid(); return 0; }
    heldBusy = true;
    let n = 0;
    try {
      for (const [key, h] of [...heldUnread]) {
        if (unreadNow([...h.cids])) await readFirst([...h.cids]);
        if (unreadNow([...h.cids])) continue;   // still being read: kept for the next signal / look
        heldUnread.delete(key);
        const rec = adapterRecords().adapters.find((x) => x.id === h.adapterId);
        if (!rec || rec.enabled === false) continue;
        if (h.wake.size) { n += h.wake.size; try { await onFresh(rec, h.convId, [...h.wake.values()].map((e) => e.r), { origin: 'unread', owed: h.wake }); } catch (err) { log.warn(`[channels] ${key}: a kept wake failed — ${(err && err.message) || err}`); } }
        for (const vid of h.notes.keys()) { n++; try { await noteRecall(rec, h.convId, vid); } catch (err) { log.warn(`[channels] ${key}: a kept recall note failed — ${(err && err.message) || err}`); } }
      }
    } finally { heldBusy = false; }
    clearOverSaid();
    if (!heldUnread.size && heldTimer) { clearInterval(heldTimer); heldTimer = null; }
    return n;
  }
  // THE DIGEST'S OWN HOLD (test-architecture §64: a side record never reaches a wake site — the digest's kept lines are
  // re-batched by their own pass, which only queues the side batch again; never heldPass, never onFresh)
  const heldDigest = new Map();   // `${adapterId}/${convId}` → {adapterId, convId, cids: Set, vids: Map(vid → cid)}
  let heldDigestTimer = null;
  function holdDigestFor(rec, convId, kept) {
    const key = `${rec.id}/${convId}`;
    let h = heldDigest.get(key);
    if (!h) {
      if (heldDigest.size >= HELD_CONVS) { const [k0, h0] = heldDigest.entries().next().value; heldDigest.delete(k0); sayOver(k0, 'every reaction digest', [...h0.cids]); }
      h = { adapterId: rec.id, convId, cids: new Set(), vids: new Map() }; heldDigest.set(key, h);
    }
    const who = [...new Set(kept.map((x) => String(x[1])))];
    for (const [v, c] of kept) { const vid = String(v), cid = String(c); h.vids.delete(vid); h.vids.set(vid, cid); h.cids.add(cid); }   // message id → the member it is kept for
    while (h.vids.size > HELD_PER_CONV) { const [, c0] = h.vids.entries().next().value; h.vids.delete(h.vids.keys().next().value); sayOver(key, 'a reaction digest', [c0]); }
    log.warn(`[channels] ${key}: a reaction digest judged on «still reading» for ${who.join(', ')} — KEPT for them, delivered when their Task Groups read lands (the store's signal; at the latest ${Math.round(HELD_LOOK_MS / 1000)} s after it)`);
    if (!heldDigestTimer && !stopped) { heldDigestTimer = setInterval(heldDigestPass, HELD_LOOK_MS); if (heldDigestTimer.unref) heldDigestTimer.unref(); }
  }
  function heldDigestPass() {
    for (const [key, h] of [...heldDigest]) {
      if (unreadNow([...h.cids])) continue;   // still being read: kept (the digest's flush itself reads first)
      heldDigest.delete(key);
      notifySide(h.adapterId, h.convId, [...h.vids.keys()]);
    }
    clearOverSaid();
    if (!heldDigest.size && heldDigestTimer) { clearInterval(heldDigestTimer); heldDigestTimer = null; }
  }
  // B-43bc third cure — L1, THE HAND-OVER MARK («this watcher has this record»): ONE mark, read and written AT THE WAKE SITE
  // (wakeNow, stashHits, flushScopeNow — every road ends at one of them: a fresh batch, the owed road, a kept re-run, a
  // group's round-robin, a pending row's carry), never by a caller: a record a watcher was handed on this conversation is
  // never handed to that watcher again, whichever road brings it back. Memory, as the kept and owed batches it guards (a
  // restart forgets all three; a pending row is durable and leaves at its own hand-over, clearCarried); bounded per watcher
  // and in all, the oldest first.
  // B-43bc FOURTH cure (主开发 19:23Z — L1 RESTATED: one message starts at most ONE billed turn to one RECEIVING
  // conversation, whichever watcher row or road carries it): the same map holds a second name a hand-over — the RECEIVER
  // (`→<cid>`) — read at each site once its target is resolved (through the ONE verdict, `judgeHits`: B-1ca5 part B) and
  // written with the watcher's name. The
  // watcher's name still holds a group whose round-robin would pick ANOTHER member for a record the group already handed.
  const HANDED_PER = Math.max(1, Math.floor(Number(heldBound && heldBound.handedPer) || 200));
  const HANDED_KEYS = Math.max(1, Math.floor(Number(heldBound && heldBound.handedKeys) || 2000));
  const handed = new Map();   // `${adapterId}/${convId}\u0000${pk}` | `${adapterId}/${convId}\u0000→${cid}` → Map(record id → at)
  // THE MARK'S BOUND FITS IT (主开发 19:42Z, the smalls of round w13lgr9dm): a name past its bound forgets the oldest record
  // NOTHING WAITS FOR any more — no kept wake, no owed record, no pending row of this conversation holds it, so no road can
  // bring it back; that is routine in a busy conversation and SAID as such (`log.log`). Only a name holding nothing but
  // waiting records forgets one of those — the one case a road could hand it again — and that is a WARNING. Each kind says
  // its first line at once, then at most one a `HANDED_SAY_MS` with the count since the last; the last count is said when
  // the window ends (a one-shot timer), so a burst that stops is never left unsaid.
  const HANDED_SAY_MS = Math.max(1, Math.floor(Number(heldBound && heldBound.sayMs) || HELD_LOOK_MS));
  const forgot = { routine: { n: 0, at: 0, timer: null }, waiting: { n: 0, at: 0, timer: null } };
  function sayForgotNow(kind) {
    const f = forgot[kind];
    if (f.timer) { clearTimeout(f.timer); f.timer = null; }
    if (!f.n) return;
    const n = f.n; f.n = 0; f.at = now();
    if (kind === 'routine') log.log(`[channels] the hand-over mark forgot ${n} record(s) nothing waits for any more — routine in a busy conversation (${HANDED_PER} records a name, ${HANDED_KEYS} names); no road can bring them back`);
    else log.warn(`[channels] the hand-over mark forgot ${n} record(s) STILL WAITING (a kept wake, an owed record or a pending row holds them) — every record of the name past its bound was waiting; a road that brings one of them back could hand it again`);
  }
  function sayForgot(kind, n) {
    const f = forgot[kind];
    f.n += n;
    const t = now();
    if (!f.at || t - f.at >= HANDED_SAY_MS) { sayForgotNow(kind); return; }
    if (!f.timer && !stopped) { f.timer = setTimeout(() => { f.timer = null; sayForgotNow(kind); }, Math.max(1, HANDED_SAY_MS - (t - f.at))); if (f.timer.unref) f.timer.unref(); }
  }
  /** The record ids a road can still bring to this conversation: its kept wakes, its owed records, its pending rows. */
  function waitingIds(adapterId, convId) {
    const key = `${adapterId}/${convId}`, out = new Set();
    const h = heldUnread.get(key); if (h) for (const id of h.wake.keys()) out.add(String(id));
    const o = owed.get(key); if (o && o.recs) for (const id of o.recs.keys()) out.add(String(id));
    let en = null; try { en = store.index.peek(key); } catch { en = null; }
    for (const p of (en && Array.isArray(en.pending) ? en.pending : [])) if (p && p.record && p.record.id !== undefined && p.record.id !== null) out.add(String(p.record.id));
    return out;
  }
  function markHanded(adapterId, convId, pk, hits, t) {
    if (!pk) return;
    const k = `${adapterId}/${convId}\u0000${pk}`;
    const m = handed.get(k) || new Map();
    for (const h of hits || []) { const id = h && h.record ? h.record.id : null; if (id === null || id === undefined) continue; m.delete(String(id)); m.set(String(id), t); }
    let routine = 0, waiting = 0;
    if (m.size > HANDED_PER) {
      const wait = waitingIds(adapterId, convId);
      while (m.size > HANDED_PER) {
        let victim = null;
        for (const id of m.keys()) if (!wait.has(id) && typeof m.get(id) !== 'object') { victim = id; break; }   // the oldest record nothing waits for
        if (victim === null) { for (const id of m.keys()) if (typeof m.get(id) !== 'object') { victim = id; break; } if (victim !== null) waiting++; } else routine++;
        if (victim === null) break;   // B-1ca5: what is left are starts in flight — a take is never forgotten
        m.delete(victim);
      }
    }
    handed.delete(k); handed.set(k, m);
    while (handed.size > HANDED_KEYS) {
      // a whole name goes: the oldest of the first few holding nothing a road waits for, else the oldest (said as waiting)
      let vk = null, tried = 0;
      for (const [k0, m0] of handed) {
        if (k0 === k) continue;
        if (++tried > 16) break;
        const c0 = k0.slice(0, k0.indexOf('\u0000')), i0 = c0.indexOf('/');
        const wait0 = waitingIds(c0.slice(0, i0), c0.slice(i0 + 1));
        if (![...m0.keys()].some((id) => wait0.has(id)) && ![...m0.values()].some((v) => typeof v === 'object')) { vk = k0; break; }
      }
      if (vk === null) { for (const [k0, m0] of handed) if (k0 !== k && ![...m0.values()].some((v) => typeof v === 'object')) { vk = k0; waiting += m0.size; break; } } else routine += handed.get(vk).size;
      if (vk === null) break;   // B-1ca5: every name left holds a start in flight
      handed.delete(vk);
    }
    if (routine) sayForgot('routine', routine);
    if (waiting) sayForgot('waiting', waiting);
    // the evictions stopped: a count left from the last window is said at the next write past it (the timer is the backstop)
    for (const kind of Object.keys(forgot)) { const f = forgot[kind]; if (f.n && now() - f.at >= HANDED_SAY_MS) sayForgotNow(kind); }
  }
  function markHandedTo(adapterId, convId, cid, hits, t) { if (cid) markHanded(adapterId, convId, `→${cid}`, hits, t); }
  // B-1ca5 (主开发 r199, 2026-11-20 — the race B-43bc left): ONE DELIVERY STARTS AT MOST ONE BILLED TURN, whatever two chains
  // do across a ladder await. A billed site (wakeNow, flushScopeNow) TAKES the mark of what it is about to start — under the
  // watcher's name and the receiver's — in the same synchronous step as its read, BEFORE its first await. A start that took
  // (billed, or refused and stashed) writes the mark over its takes (markHanded) and is done (`tookIt`); every other end — a
  // hold, a refusal, a failure, a throw — GIVES ITS TAKES BACK BY NAME (`giveBack` in a `finally`: its own takes only). A
  // second chain that meets a take waits for that start to end (bounded: TAKE_WAIT_MS), then reads the mark again: handed ⇒
  // it does nothing; given back ⇒ it may start. Past the bound the record stays out of its block with its row KEPT (never
  // billed twice, never dropped). The spend guard is untouched: nothing here changes what it counts. The next-turn stash
  // (stashHits) is free and reads and writes the mark with no await between, so it takes nothing; it waits like a reader.
  const TAKE_WAIT_MS = Math.max(1, Math.floor(Number(heldBound && heldBound.takeWaitMs) || HELD_LOOK_MS));
  /** The start in flight holding this record under `name` (null when handed, given back, or never taken). */
  function takeOf(adapterId, convId, name, h) {
    if (!name) return null;
    const m = handed.get(`${adapterId}/${convId}\u0000${name}`);
    const id = h && h.record ? h.record.id : null;
    const v = m && id !== null && id !== undefined ? m.get(String(id)) : undefined;
    return v && typeof v === 'object' && v.ticket && !v.ticket.done ? v.ticket : null;
  }
  // B-1ca5 part B (round w5y5digbw — THE SHAPE): ONE VERDICT for «may this chain deliver this record now», PURE
  // (src/server/channels-verdict.js), asked at EVERY read of EVERY billed site through `judgeHits` — the only reader of the
  // hand-over map a billed site uses (scripts/test-channel-take-race.mjs's census: a site that reads a mark by hand is red by name)
  /** The record's MARK under `name`: null · { handed: true } · { flying: ticket } (a start in flight). */
  function markOf(adapterId, convId, name, h) {
    if (!name) return null;
    const m = handed.get(`${adapterId}/${convId}\u0000${name}`);
    const id = h && h.record ? h.record.id : null;
    const v = m && id !== null && id !== undefined ? m.get(String(id)) : undefined;
    return v === undefined ? ledgerMark(adapterId, convId, name, h) : markFrom(v);
  }
  /** B-1ca5's remainder — THE DOOR'S DURABLE HALF: a record HANDED TO A RECEIVER IS NEVER STARTED FOR THAT RECEIVER (or that watcher)
   *  AGAIN, WHATEVER ROW SURVIVES. When the memory map holds nothing for it (a restart; a mark forgotten past HANDED_PER), the
   *  conversation's own ledger (`wokeFor`, written in the hand's one durable write) answers: a row of this RECORD (`rid`, the key the
   *  memory map uses — a stored copy may share the vendor id) for this receiver (`→cid`) or this watcher ⇒ handed — the verdict says spent and the row is dropped at the door, whatever chain left it. */
  function ledgerMark(adapterId, convId, name, h) {
    const r = h && h.record;
    const rid = r && r.id !== null && r.id !== undefined ? doorCut(r.id, DOOR_RID_MAX) : null;   // the RECORD, as the memory map keys it
    if (!rid) return null;
    // B-1ca5 follow (主开发 r1273, 1): THE DOOR'S READ TOUCHES NOTHING — the live row through the store's read-only accessor,
    // never `entry()` (outside an update that marks the row changed: its key into the dirty set, every touch hook fired, the
    // row judged and written again at the next flush). This read runs for every hit the memory map holds no mark for
    const en = store.index.rows()[`${adapterId}/${convId}`];
    const rows = en && Array.isArray(en.wokeFor) ? en.wokeFor : null;
    if (!rows || !rows.length) return null;
    // the same cut on both sides (r1273, 5): the note keeps a receiver's id to DOOR_CID_MAX and a watcher's name to DOOR_PK_MAX
    const recv = name.startsWith('→') ? doorCut(name.slice(1), DOOR_CID_MAX) : null, pkCut = recv === null ? doorCut(name, DOOR_PK_MAX) : null;
    return rows.some((w) => w && w.door === 1 && w.rid === rid && (recv !== null ? w.cid === recv : w.pk === pkCut)) ? { handed: true } : null;
  }
  /** THE READ: every hit sorted by the verdict, under the watcher's name and (once known) the receiver's. With `take` (a
   *  ticket, or true for a new one) the hits it may deliver are TAKEN under both names IN THE SAME SYNCHRONOUS CALL — the
   *  verdict and the take are one step (B-1ca5's law: no await between a site's read and its take). */
  function judgeHits(adapterId, convId, pk, cid, hits, { own = null, ranOut = false, take = null } = {}) {
    const out = { deliver: [], wait: [], kept: [], spent: [], ticket: null };
    for (const h of hits || []) out[deliveryVerdict({ watcher: markOf(adapterId, convId, pk, h), receiver: cid ? markOf(adapterId, convId, `→${cid}`, h) : null, own, ranOut })].push(h);
    if (take) out.ticket = takeHits(adapterId, convId, [pk, cid ? `→${cid}` : null], out.deliver, take === true ? null : take);
    return out;
  }
  /** THE TAKE (one step, no await): every record of `hits` not marked yet, under each name, into `ticket` (made when none). */
  function takeHits(adapterId, convId, names, hits, ticket = null) {
    let tk = ticket;
    if (!tk) { tk = { ids: [], done: false, handed: false, kept: [], settle: null, settled: null }; tk.settled = new Promise((res) => { tk.settle = res; }); }
    for (const name of names) {
      if (!name) continue;
      const k = `${adapterId}/${convId}\u0000${name}`;
      const m = handed.get(k) || new Map();
      for (const h of hits || []) { const id = h && h.record ? h.record.id : null; if (id === null || id === undefined || m.has(String(id))) continue; m.set(String(id), { ticket: tk, at: now() }); tk.ids.push([k, String(id)]); }
      handed.delete(k); handed.set(k, m);
    }
    return tk;
  }
  /** GIVE BACK (a start that did not take): exactly this ticket's takes go, by name; its waiters read again. */
  function giveBack(tk) {
    if (!tk || tk.done) return;
    tk.done = true;
    for (const [k, id] of tk.ids) { const m = handed.get(k); const v = m ? m.get(id) : undefined; if (v && typeof v === 'object' && v.ticket === tk) m.delete(id); }
    tk.settle();
  }
  /** The start took: its site wrote the mark over its takes (markHanded); its waiters read again. */
  function tookIt(tk) { if (tk && !tk.done) { tk.done = true; tk.handed = true; tk.settle(); } }
  // B-1ca5 follow-up (1) — A KEPT ROW LEARNS ITS MESSAGE WAS HANDED: a chain whose wait ran out keeps its row and names it to
  // the start that holds the record (`keepFor`); that start, if it hands the message, clears the named rows in its OWN final
  // durable write (`clearKept`), so a restart after it never finds them; a row parked later than that write sees the ticket
  // handed at write time and is never written (keepPending's `skip`). A start that gives back leaves them: they are the backup.
  /** B-1ca5 part B (round wig9owq5o): THE LATE PARK'S SKIP — for each of `hits`, the starts in flight that hold it NOW; the park
   *  skips one whose holder has HANDED by the time the row is written. The ONE reader of a ticket's state outside the verdict
   *  (test-channel-take-race's census names it). */
  function skipHandedOf(adapterId, convId, names, hits) { const tks = new Map((hits || []).map((h) => [h, ticketsOf(adapterId, convId, names, h)])); return (h) => (tks.get(h) || []).some((tk) => tk.handed); }
  function ticketsOf(adapterId, convId, names, h) { const out = []; for (const nm of names) { const tk = takeOf(adapterId, convId, nm, h); if (tk && !out.includes(tk)) out.push(tk); } return out; }
  function keepFor(adapterId, convId, names, pk, hs) {
    for (const h of hs || []) {
      if (!h || !h.record || h.record.id === null || h.record.id === undefined) continue;
      for (const tk of ticketsOf(adapterId, convId, names, h)) if (!tk.kept.some((x) => x.convId === convId && x.pk === pk && x.id === h.record.id)) tk.kept.push({ convId, pk, id: h.record.id });
    }
  }
  // B-1ca5 round w8ghfur9h (found by its own restart leg): THE HAND-OVER CLEARS THE SAME RECEIVER'S OTHER ROWS. A pending row of
  // ANOTHER watcher for the same record and the same receiving conversation — a key that names that one member (`agent:<cid>`,
  // `everyone:*><cid>`, `group:<G>><cid>`) — goes in the handing start's own durable write: in this process the receiver's mark
  // would leave it out anyway; after a restart (the mark is memory) it would start that message again. A group's OWN row names no
  // member and is never dropped here (its kept rows: clearKept). Through clearCarried, the one writer of that drop.
  function clearForReceiver(e2, cid, hits, ownPk) {
    if (!e2 || !cid || !Array.isArray(e2.pending) || !e2.pending.length) return 0;
    const ids = new Set((hits || []).map((h) => (h && h.record ? h.record.id : null)).filter((id) => id !== null && id !== undefined));
    if (!ids.size) return 0;
    const pks = new Set(e2.pending.filter((p) => p && p.record && ids.has(p.record.id) && p.for && p.for !== ownPk && !p.aside && cidOfPk(p.for) === String(cid)).map((p) => p.for));
    const before = e2.pending.length;
    for (const k of pks) clearCarried(e2, k, null, { ids, elidedTagged: 0, elidedUntagged: 0 });
    return before - e2.pending.length;
  }
  /** Inside the handing start's final store update: drop the rows waiters kept for this ticket on this conversation. */
  function clearKept(e2, tk, convId) {
    if (!tk || !tk.handed || !Array.isArray(tk.kept) || !tk.kept.length) return 0;
    const byPk = new Map();
    for (const x of tk.kept) if (x.convId === convId) { if (!byPk.has(x.pk)) byPk.set(x.pk, new Set()); byPk.get(x.pk).add(x.id); }
    let n = 0;
    for (const [pk, ids] of byPk) { const before = e2.pending.length; clearCarried(e2, pk, wakeEffOf(e2), { ids, elidedTagged: 0, elidedUntagged: 0 }); n += before - e2.pending.length; }
    return n;
  }
  /** A SECOND CHAIN: wait (bounded) while another start holds any of these records under any of these names. → none in flight. */
  // B-1ca5 follow-up (2) ONE DEADLINE: `until` (a site's one bound for its whole block — a scope digest over N held
  // conversations waits TAKE_WAIT_MS in all, never N × it); (3) stop() settles every wait in progress (`takeWaits`)
  const takeWaits = new Set();
  async function waitTaken(adapterId, convId, names, hits, until = null) {
    const end = until || (Date.now() + TAKE_WAIT_MS);
    let told = false;
    for (;;) {
      if (stopped) return false;   // B-1ca5 round w8ghfur9h: a stop is read at the top of every turn — a give-back in between never lets it go on
      const busy = new Set();
      for (const h of hits || []) for (const nm of names) { const tk = takeOf(adapterId, convId, nm, h); if (tk) busy.add(tk); }
      if (!busy.size) return true;
      if (!told) { told = true; if (typeof onTakeWait === 'function') { try { onTakeWait({ adapterId, convId, until: end }); } catch { } } }
      const left = end - Date.now();
      if (left <= 0 || stopped) return false;
      let tm = null, wake = null;
      const bound = new Promise((res) => { wake = res; tm = setTimeout(res, left); });
      takeWaits.add(wake);
      try { await Promise.race([Promise.all([...busy].map((tk) => tk.settled)), bound]); } finally { takeWaits.delete(wake); if (tm) clearTimeout(tm); }
    }
  }
  /** THE WAKE'S AUDIENCE STILL BEING READ (the cure's should): only the members THIS conversation's watchers can depend on —
   *  a via row names its member; a group row (or an exception anywhere) can name any member still being read. */
  function unreadAudience(en) {
    const unread = liveUnreadCids();
    if (!unread.length || !en) return [];
    let e0 = null; try { e0 = effectiveFor(en); } catch { e0 = null; }
    const ws = e0 && Array.isArray(e0.watchers) ? e0.watchers : [];
    if (CG.hasAnyExcept() || ws.some((it) => it && it.watcher && it.watcher.principal && it.watcher.principal.kind === 'group')) return unread;
    const via = new Set(ws.filter((it) => it && it.watcher && it.watcher.via && it.watcher.principal && it.watcher.principal.kind === 'agent').map((it) => String(it.watcher.principal.id)));
    return unread.filter((c) => via.has(c));
  }
  /** What a member STILL being read would have got from this wake — the watchers that name THAT member and its membership
   *  decides (its via row; a named agent an exception re-judges; its All-agents item; a split group row's per-member item),
   *  the ones this wake did not reach — is KEPT (said once), never dropped. A group's OWN row is never kept (L2: it was
   *  reached, or its hits are the durable pending row). A re-run (`owedFor`: the owed road, a kept re-run) keeps only what
   *  it was asked to deliver, never a watcher or record more (L3). */
  function holdUnreadWake(rec, convId, en, eff, aud, fresh0, owedFor = null) {
    const still = aud.filter((c) => unreadNow([c]));
    if (!still.length || !Array.isArray(fresh0) || !fresh0.length) return;
    let e0 = null; try { e0 = effectiveFor(en); } catch { e0 = null; }
    if (!e0 || !Array.isArray(e0.watchers)) return;
    const given = new Set(eff && Array.isArray(eff.watchers) ? eff.watchers.map((it) => pkOf(it.watcher.principal)) : []);
    const anyExcept = CG.hasAnyExcept();
    const split = (w) => !F.fanTargetOf(w.principal) && w.mode === 'filtered' && F.hasSentRule(filterFor(w.filterId));
    const pks = new Set();
    for (const it of e0.watchers) {
      const w = it && it.watcher, p = w && w.principal;
      if (!p) continue;
      if (p.kind === 'agent' && still.includes(String(p.id)) && (w.via || anyExcept)) pks.add(pkOf(p));
      else if (p.kind === 'group' && split(w)) for (const c of still) pks.add(pkOf({ kind: 'group', id: p.id, target: c }));
      else if (p.kind === 'everyone' && anyExcept) for (const c of still) pks.add(pkOf({ kind: 'everyone', target: c }));
    }
    const keep = [...pks].filter((pk) => pk && !given.has(pk));
    if (!keep.length) return;
    const add = [];
    for (const r of fresh0) {
      const id = String(r && r.id);
      const asked = owedFor ? owedFor.get(id) : null;
      const ks = owedFor ? keep.filter((pk) => !!asked && asked.pks.has(pk)) : keep;
      if (ks.length) add.push([r, id, ks]);
    }
    if (!add.length) return;
    const t = now();
    holdFor('wake', rec, convId, [...new Set(add.flatMap((x) => x[2].map(cidOfPk)).filter(Boolean))], (h) => {
      for (const [r, id, ks] of add) {
        const e = h.wake.get(id) || { r, at: t, pks: new Set() };
        for (const pk of ks) e.pks.add(pk);
        h.wake.delete(id); h.wake.set(id, e);
      }
    });
  }
  function flushSide() {
    // B-43bc: the digest judges each sender's reach by its Task Groups — a sender still being read is waited for first; the
    // batch keeps filling meanwhile (the slot stays taken), then ONE flush takes it all
    if (!stopped && typeof readMembership === 'function' && unreadNow()) {
      sideTimer = { reading: true };
      readFirst().catch(() => 0).then(() => { sideTimer = null; flushSideNow(); });
      return;
    }
    flushSideNow();
  }
  function flushSideNow() {
    sideTimer = null;
    const batch = [...sideBatch]; sideBatch.clear();
    if (!batch.length || stopped) return;
    const patches = {}, reread = [];
    for (const [k, set] of batch) {
      const i = k.indexOf('/');
      const adapterId = k.slice(0, i), convId = k.slice(i + 1);
      const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
      if (!rec || !store.index.live()[k]) continue;
      const ids = [...set];
      if (ids.length > SIDE_PATCH_MAX) { reread.push(k); continue; }
      let folded = new Map();
      try { folded = reactionsFor(rec, convId, ids); } catch (err) { log.warn(`[channels] ${k}: reactions fold failed: ${(err && err.message) || err}`); continue; }
      patches[k] = {};
      for (const id of ids) patches[k][id] = { reactions: folded.get(id) || [] };
      try { reactionDigest(rec, convId, ids, folded); } catch (err) { log.warn(`[channels] ${k}: the reaction digest failed: ${(err && err.message) || err}`); }
    }
    const keys = [...Object.keys(patches), ...reread];
    if (keys.length) notify(keys, { full: false, extra: { patches, rereadReactions: reread } });
  }
  /**
   * THE REACTION DIGEST (spec §5.4): reactions on a message an AGENT SENT from here become ONE line in that agent's
   * NEXT-TURN STASH (the free lane — `stashFor`, never the ladder, never a wake: a reaction never opens a turn,
   * test-architecture §64) — `👍 ×3 · 🎉 ×1 on your reply in <conversation>`. At most one line per message per hour
   * (and only when the fold changed), at most RX_DIGEST_CONV_MAX of this conversation's lines held at once, and
   * DROPPED — never held, never evicting another entry — when the agent's stash is at its cap.
   */
  const RX_DIGEST_MSG_MS = 3600e3;
  const RX_DIGEST_CONV_MAX = 5;
  const RX_DIGEST_STASH_CAP = 30;
  const RX_DIGEST_FROM = require('../stash-summary.js').REACTION_DIGEST_FROM;   // spelled ONCE (the strip + the injection read it)
  const rxDigested = new Map();   // `${adapterId}/${convId}#${vendorId}` → {at, sig}
  function reactionDigest(rec, convId, ids, folded) {
    if (!deliver || typeof deliver.stashFor !== 'function') return;
    const en = store.index.live()[`${rec.id}/${convId}`];
    const sentBy = en && en.sentBy && typeof en.sentBy === 'object' ? en.sentBy : null;
    if (!sentBy) return;
    const whose = new Map();
    for (const [pk, list] of Object.entries(sentBy)) if (pk.startsWith('agent:')) for (const v of Array.isArray(list) ? list : []) whose.set(String(v), pk.slice(6));
    if (!whose.size) return;
    const t = now();
    const tag = inertFrames(`(${rec.id}/${convId})`);
    const title = agentText(en.title || convId, { kind: 'line', max: 120 });   // lane peer-census: a vendor title as one inline piece
    // verify r1 (continued, IDENTITY): REACH FIRST, like every agent-facing path — the digest is new information
    // FROM the conversation (who else reacts to the agent's old message, how many, the title), so an agent whose
    // access the owner removed after it sent hears nothing more from here (it used to keep receiving counts)
    const reach = new Map();
    const mayHear = (cid) => {
      if (!reach.has(cid)) {
        let ok = false;
        try { ok = ACL.canSee(reachFor({ kind: 'agent', id: cid, name: null, groups: groupsOfSession(cid), inheritedGroups: inheritedOfSession(cid), ...require('./groups-hold.js').fact(), msgLevelFor: () => 'none' }, rec, en).level); } catch { ok = false; }
        reach.set(cid, ok);
      }
      return reach.get(cid);
    };
    const keptFor = [];   // B-43bc cure: [vid, cid] of a sender still being read — KEPT (said once below), never skipped
    for (const vid of ids) {
      const cid = whose.get(String(vid));
      if (!cid) continue;
      if (unreadNow([cid])) { keptFor.push([String(vid), cid]); continue; }
      if (!mayHear(cid)) continue;
      const list = folded.get(vid) || [];
      const sig = list.map((x) => `${x.key}:${x.count}`).join(',');
      const mk = `${rec.id}/${convId}#${vid}`;
      const prev = rxDigested.get(mk);
      if (!sig || (prev && (prev.sig === sig || t - prev.at < RX_DIGEST_MSG_MS))) continue;
      let held = [];
      try { held = typeof deliver.stashPeek === 'function' ? deliver.stashPeek(cid, { memory: true }) || [] : []; } catch { held = []; }   // r3919 (the class): while the list is unread the caps count what memory holds (the refused peek read [] and the caps counted nothing)
      if (held.length >= RX_DIGEST_STASH_CAP) { log.log(`[channels] ${rec.id}/${convId}: a reaction digest for ${cid} was dropped — its next-turn queue is full`); continue; }
      if (held.filter((x) => x && x.fromName === RX_DIGEST_FROM && String(x.text || '').endsWith(tag)).length >= RX_DIGEST_CONV_MAX) continue;
      const line = Rx.reactionDigestLine(list, { title });
      if (!line) continue;
      rxDigested.set(mk, { at: t, sig });
      if (rxDigested.size > 5000) rxDigested.delete(rxDigested.keys().next().value);
      try { deliver.stashFor(cid, { source: 'channel', kind: 'notification', fromName: RX_DIGEST_FROM, text: `${line} — message ${inertFrames(String(vid).slice(0, 200))} ${tag}`, about: stashAbout({ keys: [`${rec.id}/${convId}`], cid }) }); }
      catch (err) { log.warn(`[channels] ${rec.id}/${convId}: a reaction digest could not be stored for ${cid}: ${(err && err.message) || err}`); }
    }
    if (keptFor.length) holdDigestFor(rec, convId, keptFor);
  }
  /** A thread changed (a reply appended into it, a walk landed): the roots' chips are re-spelled in place. */
  function notifyThreads(adapterId, convId, keys) {
    const k = `${adapterId}/${convId}`;
    if (!keys || !keys.length || stopped) return;
    let ix = null;
    try { ix = threadIxOf(adapterId, convId); } catch { return; }
    const threads = { [k]: {} };
    // lane lark-threads: + whether the thread was ever walked and whether its replies are listed separately — a root that
    // just became a topic (the place door) grows "in thread · open to load" until its walk lands, never "0 replies"
    const en = store.index.live()[k];
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    const separate = !!rec && threadsRow(registry.capsOf(rec.kind)).listing === 'separate';
    for (const tk of keys) { const e2 = ix.threads.get(tk); if (e2) threads[k][tk] = { count: e2.count, lastAt: e2.lastAt, root: e2.root, walked: !separate || !!walkedAt(en, tk), separate }; }
    notify([k], { full: false, extra: { threads } });
  }

  /** A thread / reaction control's offer — the cached verdict unknown or stale (never resolved, or older than
   *  its TTL) is resolved ONCE first (one chat lookup, the pattern a proposal follows), then asked again. */
  async function offerNow(rec, adapterId, convId, what) {
    const c = registry.capsOf(rec.kind);
    const en0 = store.index.live()[`${adapterId}/${convId}`];
    let o = caps.offers(c, effectiveConvCaps(rec, en0), what, now());
    if (!o.offered && (o.why === 'unknown' || o.why === 'stale') && rec.enabled !== false) {
      try { await refreshConvCaps(adapterId, convId); } catch (err) { log.warn(`[channels] ${adapterId}/${convId}: convCaps refresh for ${what} failed: ${(err && err.message) || err}`); }
      o = caps.offers(c, effectiveConvCaps(rec, store.index.live()[`${adapterId}/${convId}`]), what, now());
    }
    return o;
  }
  /** Is this conversation ours and its account alive? → {rec, e, c} | a typed refusal. */
  function convOr404(adapterId, convId) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec || !known(adapterId, convId)) return { refusal: { ok: false, code: 'not-found', error: 'No such conversation' } };
    return { rec, e: adapterFor(rec), c: registry.capsOf(rec.kind) };
  }
  const thMemOf = (e, key) => { if (!e.th) e.th = new Map(); return e.th.get(key) || Drain.rxEmpty(); };
  /** quote-vs-topic (owner 2026-09-28): the TOPIC a message — or a topic's own key — names, through THE classifier
   *  (`Thr.placeKindOf`, the one the window's chip / tag read): `{key}`; `{key: null, quote: true}` = a message the
   *  index holds in a reply CHAIN (a quoted reply, or the message quotes answer) — it has no thread to read or load;
   *  `{key: null}` = a message this conversation's log does not hold. */
  function topicKeyOf(ix, id) {
    const c = Thr.placeKindOf(id, ix);
    if (c.topic) return { key: c.topic };
    const e = ix.threads.get(id);
    if (e && e.kind === 'vendor') return { key: id };
    return { key: null, quote: !!(e || ix.byRecord.has(id)) };
  }
  const NOT_A_THREAD = 'that message is not in a thread — a quoted reply and the message it quotes are both shown in the conversation itself (read the conversation)';
  const thFlights = new Map();   // `${adapterId}/${convId}#${threadKey}` → the walk in flight

  /**
   * ONE THREAD (spec §9 `GET …/thread/:msg`): the root + its replies from the LOCAL log (never a vendor call).
   * `msg` names the root — or any reply (its thread answers). A message the log does not hold is
   * `thread-not-loaded` (records [], walked:false — the pane says "opening it loads it" and asks refresh).
   */
  function threadRead(adapterId, convId, msg, { limit = 50, before = null, beforeId = null, agent = false } = {}) {
    const g = convOr404(adapterId, convId);
    if (g.refusal) return g.refusal;
    const { rec, c } = g;
    if (threadsRow(c).read === 'none') return { ok: false, code: 'not-supported', error: `${rec.label || rec.id} has no threads` };
    const ix = threadIxOf(adapterId, convId);
    const id = String(msg || '');
    const tk = topicKeyOf(ix, id);
    const key = tk.key;
    const en = store.index.live()[`${adapterId}/${convId}`];
    const separate = threadsRow(c).listing === 'separate';
    if (!key) return { ok: true, code: tk.quote ? 'not-a-thread' : 'thread-not-loaded', thread: { key: null, kind: null, root: id, count: 0, lastAt: null, participants: [], walked: false, walkedAt: null, separate }, records: [], exhausted: true };
    const recs = [];
    const cc = thIx.get(`${adapterId}/${convId}`);
    if (cc) recs.push(...cc.recs.values());
    const v = Thr.threadView(recs, key, { limit: Math.min(200, Math.max(1, Number(limit) || 50)), before: before !== null && before !== undefined ? { at: Number(before), vendorId: beforeId || '' } : null, convId });
    const th = v.thread || ix.threads.get(key);
    const w = walkedAt(en, key);
    return {
      ok: true,
      thread: { key, kind: th.kind, root: th.root, count: th.count, lastAt: th.lastAt, participants: th.participants, walked: !separate || !!w, walkedAt: w, separate },
      records: withView(rec, v.records, { convId, agent }), exhausted: v.exhausted,
    };
  }
  /**
   * THE THREAD WALK (spec §3.1 / drain rule 20a, `POST …/thread/:msg/refresh`): the vendor's replies of ONE thread,
   * paged to the thread's own anchor (the newest reply the log holds), appended to the CONVERSATION's log. Only
   * where replies are NOT in the listing (`threads.listing === 'separate'`); one flight per thread, a per-thread
   * floor, the vendor back-off and the minute's budget first. Charged to the owner's window (origin `open`).
   */
  async function threadRefresh(adapterId, convId, msg, { older = false, depth = null, by = 'owner', vendorNamed = false } = {}) {
    const g = convOr404(adapterId, convId);
    if (g.refusal) return g.refusal;
    const { rec, e, c } = g;
    if (threadsRow(c).listing !== 'separate') return { ok: false, code: 'not-supported', error: `${rec.label || rec.id} lists thread replies with the conversation — there is nothing to walk` };
    if (rec.enabled === false) return { ok: false, code: 'disabled', account: rec.id, error: `${rec.label || rec.id} is disabled` };   // B-7aef: the account's id — the page's «Enable this account» door
    const ix = threadIxOf(adapterId, convId);
    const id = String(msg || '');
    // THE KEY IS THIS CONVERSATION'S (verify r1, IDENTITY): a thread is walked only under a key the conversation's
    // own index names — a record's thread, or a thread key its members declare (a root not loaded is still named
    // by its replies). A raw id the log never saw is NEVER handed to the vendor: Lark answers a thread listing by
    // `container_id` whatever chat the caller named, so `refresh X --thread <omt_ of chat Y>` walked Y's replies
    // into X's log, where a principal with reach on X alone read them. Refused by name, no vendor call.
    // `vendorNamed` = the TWO internal callers whose key is the vendor's own answer: a reply sent INTO this conversation
    // (a `reply_in_thread` on a plain message mints a thread the log cannot know yet) and a thread the change feed's
    // search NAMED in this conversation (lane lark-search-poll, rule 21) — never a route's
    const tk = topicKeyOf(ix, id);
    // quote-vs-topic (2026-09-28): a QUOTE (a reply chain) has no thread to load — refused by name, no vendor call
    if (!tk.key && tk.quote && vendorNamed !== true) return { ok: false, code: 'not-a-thread', error: NOT_A_THREAD, walked: false };
    const key = tk.key || (vendorNamed === true ? id : null);
    if (!key) return { ok: false, code: 'thread-not-loaded', error: 'this conversation holds no message of that thread — nothing to walk here', walked: false };
    const fk = `${adapterId}/${convId}#${key}`;
    const v = Drain.threadVerdict(thMemOf(e, fk), now(), threadFloorMs());
    if (v.act === 'join') { const f = thFlights.get(fk); if (f) { try { await f; } catch { } } return { ok: true, joined: true, appended: 0, walked: true }; }
    if (v.act === 'floor') { const s = Math.max(1, Math.ceil(v.retryAfterMs / 1000)); return { ok: false, code: 'thread-floor', error: `this thread was loaded from the vendor less than ${Math.round(threadFloorMs() / 1000)} s ago — try again in ${s} s`, retryAfterSec: s }; }
    if (inBackoff(e)) return backoffRefusal(rec, e);
    if (!affordable(rec, e)) return budgetRefusal(rec, e);
    // the anchor: the newest reply the log holds in this thread (a walk stops there); `older` = walk past it
    const th = ix.threads.get(key);
    const anchor = older || !th || !th.replies.length ? null : th.replies[th.replies.length - 1];
    // THE CUT WALK'S STOP (verify r3, MONEY/completeness — the r2 held LOW): the anchor above is DERIVED from the log,
    // and a walk appends page by page, so a walk cut mid-way (a transport error, the budget, MAX_PAGES) moved it past a
    // range it never read; the continuation lived only in the adapter's memory (Lark `walks`, 5 min), and after a
    // restart that range was never walked (measured: 200 of the 250 replies, for good). The walk's own stop is now
    // PERSISTED before the first page that moves the derived anchor (`threadCuts[key]`, beside `threadWalks`; the
    // conversation walk's log-before-anchor order) and cleared only by a COMPLETE walk; while it stands every walk hands
    // it to the adapter as `stopAt` — the adapter's own in-memory continuation still wins (one call), and a fresh adapter
    // (a restart) walks from the newest back to it (bounded by the adapter's first-ingest bound, like an uncut walk).
    const en0 = store.index.peek(`${adapterId}/${convId}`) || {};
    const cut0 = !older && en0.threadCuts && typeof en0.threadCuts === 'object' && en0.threadCuts[key] && typeof en0.threadCuts[key].stopAt === 'string' ? en0.threadCuts[key].stopAt : null;
    e.th.set(fk, Drain.threadApply(thMemOf(e, fk), 'ask', now()));
    // lane lark-search-poll: a walk the change feed named runs on the TIMER's charge (rule 20a's exception)
    const prevBy = e.chargeBy; e.chargeBy = by === 'agent' ? 'agent' : by === 'timer' ? 'timer' : 'owner';
    const walkStartedAt = now();   // the as-of instant — the walked stamp and the owed mark read it
    const flight = (async () => {
      let appended = 0, pages = 0, walkAnchor = anchor, foreign = 0, complete = false, cutWritten = !!cut0, bounded = false;
      const fresh = [];
      const stopAt = cut0 || anchor;
      try {
        for (;;) {
          // `older` (verify r3): a walk from the newest PAST the replies the log holds — `depth` = what it holds + one page
          // (the adapter clamps it to its own bound); a first walk takes one page
          const firstMax = older && Number(depth) > 0 ? Math.floor(Number(depth)) : historyPageSize();
          const r = await vendor(rec, e, () => e.adapter.threadHistory(convId, key, { anchor: walkAnchor, limit: historyPageSize(), ...(walkAnchor ? {} : { initialMax: firstMax }), ...(cut0 ? { stopAt: cut0 } : {}) }));
          if (outlived(rec, e)) throw new ChannelError('transport', 'the account changed while the thread was fetched — nothing was kept', { retryable: true, detail: { accountChanged: true } });
          // THE BELT (verify r1): a walk record is a message of THIS conversation by the adapter's own word — one
          // stamped with another conversation (the vendor named another chat) is dropped, counted, never appended
          const ours = (r.records || []).filter((x) => x && (x.convId === undefined || x.convId === null || String(x.convId) === String(convId)));
          foreign += (r.records || []).length - ours.length + (Number(r.foreign) || 0);
          const last = !!(r.reachedAnchor && r.complete);
          // the stop is durable BEFORE a page that is not the walk's last moves the derived anchor (a crash after it
          // leaves the stop; a crash before it appended nothing)
          if (!last && !cutWritten && stopAt && ours.length) { await writeThreadCut(adapterId, convId, key, stopAt); cutWritten = true; }
          ours.placeSrc = 'walk';   // verify r1 F6: a side line this walk's repeated root writes names its source (it said `history`)
          const w = store.appendRecords(adapterId, convId, ours);
          appended += w.appended;
          if (Array.isArray(w.fresh)) fresh.push(...w.fresh);
          walkAnchor = r.anchor || walkAnchor;
          if (last) { complete = true; bounded = r.bounded === true; break; }
          if (++pages >= MAX_PAGES || !(r.records || []).length || !affordable(rec, e)) break;
        }
        e.th.set(fk, Drain.threadApply(thMemOf(e, fk), 'landed', now()));
      } catch (err) { e.th.set(fk, Drain.threadApply(thMemOf(e, fk), 'failed', now())); throw err; }
      finally { e.chargeBy = prevBy; }
      if (foreign) log.warn(`[channels] ${adapterId}/${convId}: the thread walk of ${key} answered ${foreign} message(s) of another conversation — dropped`);
      return { appended, fresh, foreign, complete: complete && !older, bounded, reachedStart: older && complete && !bounded };
    })();
    thFlights.set(fk, flight);
    let landed;
    try { landed = await flight; }
    catch (err) { return { ok: false, code: err instanceof ChannelError ? err.code : 'vendor-error', error: String((err && err.message) || err) }; }
    finally { if (thFlights.get(fk) === flight) thFlights.delete(fk); boundLiveMem(e); }
    // the walked stamp (bounded) + the index's derived half for what landed; ONE broadcast
    await store.index.update(() => {
      const en = store.index.entry(adapterId, convId, { create: false });
      if (!en) return;
      // lane lark-search-poll: the walked stamp is the walk's START (its as-of instant); a COMPLETE walk that started after
      // the feed saw the reply clears the thread's owed mark
      const tw = { ...(en.threadWalks && typeof en.threadWalks === 'object' ? en.threadWalks : {}), [key]: walkStartedAt };
      if (landed.complete && en.threadOwed && typeof en.threadOwed === 'object' && en.threadOwed[key] !== undefined && Feed.owedSatisfied(en.threadOwed[key], walkStartedAt, { skewMs: 0 })) { const m = { ...en.threadOwed }; delete m[key]; if (Object.keys(m).length) en.threadOwed = m; else delete en.threadOwed; if (en.threadReach && en.threadReach[key] !== undefined) { const r = { ...en.threadReach }; delete r[key]; if (Object.keys(r).length) en.threadReach = r; else delete en.threadReach; } }
      const ks = Object.keys(tw).sort((a, b) => tw[b] - tw[a]);
      en.threadWalks = Object.fromEntries(ks.slice(0, THREAD_WALKS_KEPT).map((x) => [x, tw[x]]));
      // a COMPLETE walk clears its cut stop (verify r3) — an incomplete one keeps it for the next walk
      if (landed.complete && en.threadCuts && typeof en.threadCuts === 'object' && en.threadCuts[key]) { const tc = { ...en.threadCuts }; delete tc[key]; if (Object.keys(tc).length) en.threadCuts = tc; else delete en.threadCuts; }
      if (landed.fresh.length) {
        countFresh(rec, convId, en, landed.fresh);   // lane channel-self-unread
        en.authors = mergeAuthors(en.authors, landed.fresh);
        en.authors = Av.stampSelf(en.authors, selfIdOf(rec));   // lane channels-list-polish: the account's id, at index time
        const newest = landed.fresh.reduce((m, r) => (Number(r.at) > m && !FO.systemRead(r) ? Number(r.at) : m), 0);   // lane lark-system-records
        if (newest && (!en.lastAt || newest > en.lastAt)) en.lastAt = newest;
      }
    });
    if (landed.appended) olderChanged(e, convId);
    if (landed.fresh.length) { try { feedSample(rec, e, landed.fresh); } catch (err) { log.warn(`[channels] ${rec.id}: the change feed's measurement failed: ${(err && err.message) || err}`); } }
    // A THREAD REPLY IS A MESSAGE: what the walk found goes through the SAME funnel as a pass (onFresh — the
    // watcher rules, the ONE billed-wake door). A reply first seen by a walk while push claims content is a MISS.
    const lane = laneFor(rec, {});
    if (landed.fresh.length && lane.via === 'push' && lane.carryContent) {
      const since = Number((rec.push && rec.push.contentSince) || 0);
      const judged = landed.fresh.filter((r) => Number(r.at) >= since).length;
      if (judged) { const p = pushRow(rec); p.samples = caps.pushSamplesAdd(p.samples, { at: now(), n: judged, p: judged }); p.missRate = caps.pushMissRate(p.samples, now()).rate; await checkDemotion(rec); }
    }
    // verify r1 (lane lark-search-poll): THE BACKLOG OF A THREAD IS NEVER NEWS. A walk the change feed NAMED (by the timer)
    // on a thread the log never walked reads its newest page — weeks of replies after `linkedAt`; every one of them used to
    // be news: one new reply in an old thread ⇒ 41 "new" replies, and a two-week-old reply matching a watcher's filter
    // woke the agent (a billed turn no new message caused). Such a first walk's news line is the feed's reach: the owed
    // mark's instant − the widest window (`maxWindowSec`) − the range slack — a reply the feed could have named is news,
    // an older one is backlog. A feed-born conversation's own line (`newsSince`, a catch-up birth's backlog) holds too.
    const owedAt0 = en0.threadOwed && typeof en0.threadOwed === 'object' ? Number(en0.threadOwed[key]) || 0 : 0;
    const fdecl0 = feedDecl(rec);
    // verify r2: … or the start of the window that named it, when that is earlier (a window re-read long after it began — a
    // restart after an hour down, a search outage that kept it in flight — named a NEW reply the reach line called backlog)
    const reach0 = en0.threadReach && typeof en0.threadReach === 'object' ? Number(en0.threadReach[key]) || 0 : 0;
    const feedLine = by === 'timer' && !anchor && !cut0 && owedAt0 > 0 && fdecl0 ? Math.min(owedAt0 - (Number(fdecl0.maxWindowSec) || 3600) * 1000, reach0 > 0 ? reach0 : Infinity) - Feed.RANGE_SLACK_MS : 0;
    const newsLine = Math.max(Number(rec.linkedAt) || 0, Number(en0.newsSince) || 0, feedLine);
    const news = landed.fresh.filter((r) => Number(r.at) > newsLine);
    if (news.length) track(onFresh(rec, convId, news, { lane, origin: 'thread-walk' }));
    notify([`${adapterId}/${convId}`]);
    notifyThreads(adapterId, convId, [key]);
    return { ok: true, appended: landed.appended, walked: true, key, ...(landed.foreign ? { foreign: landed.foreign } : {}), ...(landed.bounded ? { bounded: true } : {}), ...(landed.reachedStart ? { reachedStart: true } : {}) };
  }
  /** THE AGENT'S THREAD WALK (spec §5.1, `refresh <conv> --thread <msg>`): reach first (the uniform not-found), the
   *  agents' SHARE of the minute's budget, then the SAME walk the pane asks (its per-thread floor, the back-off, the
   *  budget), charged to the agents' share. The ONLY door by which an agent causes a thread walk — never `read`. */
  async function agentThreadRefresh(ctx, adapterId, convId, msg) {
    const { en, rec } = convFor(adapterId, convId);
    if (!en || !rec || rec.enabled === false) return ACL.notFound();
    if (!ACL.canSee(reachFor(ctx, rec, en).level)) return ACL.notFound();
    const e = adapterFor(rec);
    const sh = agentShareRefusal(rec, e);
    if (sh) return sh;
    const r = await threadRefresh(adapterId, convId, msg, { by: 'agent' });
    // verify r2 (IDENTITY): REACH RE-ASKED after the walk's await — a revoke that landed while the vendor answered
    // leaves the agent the uniform not-found, never the walk's count and the conversation's title
    if (!stillSees(ctx, adapterId, convId)) return ACL.notFound();
    // a thread this conversation never named is the SAME uniform not-found as a conversation it may not see (no
    // existence oracle for another chat's thread ids — verify r1)
    if (r && !r.ok && r.code === 'thread-not-loaded') return ACL.notFound();
    return r && r.ok ? { ...r, conversation: { key: agentId(en.key), adapterId, id: agentId(convId), title: agentTitle(en, convId) } } : r;   // verify r1 F2: the title through the belt; r3 F6: the key + id
  }
  /** `POST …/thread/:msg/older`: the thread's local page before the boundary; past its start (and where replies
   *  are walked separately) ONE walk from the newest back (the rule-19 belt: the per-thread floor), then the page.
   *
   *  verify r3 (MONEY/completeness — r2's held LOW): that walk had NO depth — it asked the vendor's newest page (a
   *  thread listing has no time window, L3) and found nothing it did not hold, so on Lark a thread's replies older than
   *  its newest page were unreachable from the pane, for one wasted call per press. The walk now goes from the newest
   *  PAST what the log holds (`depth` = the replies held + one page; the adapter clamps it to its own first-ingest
   *  bound — Lark 200, and a continuation keeps it), and a walk that finds nothing older is REMEMBERED on the thread's
   *  memory (`olderNone`, keyed by the replies held, for the rule-19 memory's six hours) — the next press answers
   *  `vendorHasNoOlder` with no call. When the walk stopped at the adapter's bound while the vendor held more
   *  (`bounded`) the answer says so (`olderBeyondReach`) and the pane words it: the replies before the newest N are
   *  out of reach here, never a silent "start of the thread". */
  async function threadOlder(adapterId, convId, msg, { before = null, beforeId = null, limit = null } = {}) {
    const n = Math.min(200, Math.max(1, Number(limit) || historyPageSize()));
    const local = threadRead(adapterId, convId, msg, { limit: n, before, beforeId });
    if (!local.ok || local.code === 'thread-not-loaded' || local.code === 'not-a-thread' || local.records.length >= n || !local.exhausted) return local;
    const g = convOr404(adapterId, convId);
    if (g.refusal || threadsRow(g.c).listing !== 'separate') return { ...local, vendorHasNoOlder: true };
    const held = Number(local.thread && local.thread.count) || 0;
    const fk = `${adapterId}/${convId}#${local.thread.key}`;
    const mem = thMemOf(g.e, fk);
    const none = mem.olderNone;
    if (none && none.count === held && now() - none.at < Drain.OLDER_MEMORY_MS) return { ...local, fetched: 0, vendorHasNoOlder: true, source: 'memory', ...(none.bounded ? { olderBeyondReach: true } : {}) };
    const w = await threadRefresh(adapterId, convId, msg, { older: true, depth: held + n });
    if (!w.ok) return { ...local, refused: w.code, code: w.code === 'thread-floor' ? 'older-floor' : w.code, retryAfterSec: w.retryAfterSec || null, ok: true };
    const after = threadRead(adapterId, convId, msg, { limit: n, before, beforeId });
    // remembered: nothing older came (at the bound, or at the vendor's last page), or the walk reached the vendor's last
    // page — the log then holds every reply the vendor lists, and the next press past it needs no call
    const heldAfter = Number(after.thread && after.thread.count) || held;
    if (!w.appended || w.reachedStart) g.e.th.set(fk, { ...thMemOf(g.e, fk), olderNone: { count: heldAfter, at: now(), bounded: !w.appended && !!w.bounded } });
    if (!w.appended) return { ...after, fetched: 0, vendorHasNoOlder: true, ...(w.bounded ? { olderBeyondReach: true } : {}) };
    return { ...after, fetched: w.appended };
  }

  /** verify r2 (MONEY): a 429 answered to a reaction LIST call is the account's reaction lists' back-off
   *  (`e.rxBackoffUntil`, the vendor's Retry-After else the picture path's transient wait) — every list call inside it
   *  (the trickle, an unreact's list-first, a reaction reconcile) is REFUSED `backoff` by name, never sent; the account's
   *  own back-off (a failed pass) refuses them the same way. Judged BEFORE the rule-20 verdict, so a refused batch
   *  reserves no slot of the minute's ceiling and floors no row. Before: a 429 on one list call stopped only its own
   *  batch — the next viewport settle sent the next batch straight into the vendor's Retry-After. */
  const rxBackedOff = (e) => inBackoff(e) || (Number(e.rxBackoffUntil) || 0) > now();
  function rxBackoffRefusal(rec, e) {
    if (inBackoff(e)) return backoffRefusal(rec, e);
    const s2 = Math.max(1, Math.ceil(((Number(e.rxBackoffUntil) || 0) - now()) / 1000));
    return { ok: false, code: 'backoff', error: `the vendor rate-limited this account's reaction lists — they are asked again in ${s2} s; the stored reactions are shown meanwhile`, retryAfterSec: s2, lastCode: 'rate-limited' };
  }
  /** THE CEILING COUNTS REQUESTS (verify r3): a list that sent more than one request (`pages`, the adapter's own count —
   *  absent = one) charges its extra pages to the account's reaction minute, like its first. Bounded per list. */
  const RX_PAGES_MAX = 10;
  const notePages = (e, r) => { const pages = Math.min(RX_PAGES_MAX, Math.max(1, Math.floor(Number(r && r.pages) || 1))); for (let k = 1; k < pages; k++) e.rxMinute = Drain.rxReserve(e.rxMinute, now()); };
  const noteRxRateLimit = (e, err) => { const sec = Number(err && err.detail && err.detail.retryAfterSec); e.rxBackoffUntil = now() + (Number.isFinite(sec) && sec > 0 ? Math.min(600, sec) * 1000 : Att.NEGATIVE_TTL.transient); };
  /** The reaction memory of one conversation (rule 20b), on the account's live entry — dies with it. */
  const rxMapOf = (e, key) => { if (!e.rx) e.rx = new Map(); if (!e.rx.has(key)) e.rx.set(key, new Map()); return e.rx.get(key); };
  /** …a READ of it creates nothing (a window's `GET …/reactions` used to mint an empty map per conversation read). */
  const NO_MEM = new Map();
  const rxMemPeek = (e, key) => (e.rx && e.rx.get(key)) || NO_MEM;
  /** OUR reaction ids per message per key (an unreact needs the vendor's id) — never served (§6.4). verify r3: an
   *  entry is `{at, keys: {key: rid}}` (the bound below needs WHEN it was written), an empty one is not kept. */
  const ridsOf = (e, ck, id) => { const m = e.myRids && e.myRids.get(ck); const v = m && m.get(id); return v && v.keys ? { ...v.keys } : {}; };
  function ridsPut(e, ck, id, keys) {
    const clean = Object.fromEntries(Object.entries(keys || {}).filter(([, r]) => r));
    let m = e.myRids && e.myRids.get(ck);
    if (!Object.keys(clean).length) { if (m) { m.delete(id); if (!m.size) e.myRids.delete(ck); } return; }
    if (!e.myRids) e.myRids = new Map();
    if (!m) { m = new Map(); e.myRids.set(ck, m); }
    m.set(id, { at: now(), keys: clean });
  }
  /**
   * THE PER-ACCOUNT MEMORIES ARE BOUNDED (verify r3, MONEY/memory — r2's held LOW): the reaction memory (`e.rx`, one
   * row per message a window ever listed), our reaction ids (`e.myRids`, one per message listed — even an empty one)
   * and the thread memory (`e.th`, one per thread ever walked) grew for as long as the account's live entry lived — a
   * busy room open for a month is ~20 list calls a minute of new rows, each kept for good. Each is on this closed table
   * with a COUNT cap per account and a 30-day trim: a row whose newest stamp is older than LIVE_MEM_KEEP_MS goes at the
   * hourly sweep; past the cap the least recently stamped go (down to 90 %, so a trim is rare); a row IN FLIGHT is never
   * dropped. Forgetting costs at most one list / walk later (the floor's clock, an `asOf`, our reaction id — an unreact
   * lists first), never a wrong answer: the floors are minutes and the cap is thousands of rows. test-channels-engine ㉑
   * is the census (every per-account Map / Set this engine hangs on a live entry is on its table with its bound).
   */
  const LIVE_MEM_KEEP_MS = 30 * 86400e3;
  const LIVE_MEM_SWEEP_MS = 3600e3;
  const LIVE_MEMS = Object.freeze({
    rx: Object.freeze({ max: 20000, nested: true, stamp: (v) => Math.max(Number(v && v.askedAt) || 0, Number(v && v.fetchedAt) || 0), live: (v) => !!(v && v.inflight) }),
    myRids: Object.freeze({ max: 20000, nested: true, stamp: (v) => Number(v && v.at) || 0, live: () => false }),
    th: Object.freeze({ max: 5000, nested: false, stamp: (v) => Math.max(Number(v && v.askedAt) || 0, Number(v && v.fetchedAt) || 0, Number(v && v.olderNone && v.olderNone.at) || 0), live: (v) => !!(v && v.inflight) }),
  });
  function boundLiveMem(e, t = now()) {
    if (!e) return;
    const sweep = !(Number(e.memSweptAt) > 0) || t - e.memSweptAt >= LIVE_MEM_SWEEP_MS;
    for (const [name, spec] of Object.entries(LIVE_MEMS)) {
      const top = e[name];
      if (!top || !top.size) continue;
      const maps = spec.nested ? [...top.entries()] : [[null, top]];
      let n = 0;
      for (const [, m] of maps) n += m.size;
      if (!sweep && n <= spec.max) continue;
      const rows = [];
      for (const [, m] of maps) for (const [id, v] of m) { if (spec.live(v)) continue; const st = spec.stamp(v); if (t - st >= LIVE_MEM_KEEP_MS) { m.delete(id); n--; } else rows.push([m, id, st]); }
      if (n > spec.max) {
        rows.sort((a, b) => a[2] - b[2]);
        const keep = Math.floor(spec.max * 0.9);
        for (let i = 0; i < rows.length && n > keep; i++) if (rows[i][0].delete(rows[i][1])) n--;
      }
      if (spec.nested) for (const [ck, m] of maps) if (!m.size) top.delete(ck);
    }
    if (sweep) e.memSweptAt = t;
  }
  // ── lane channel-record-revisions: A STORED MESSAGE KEEPS LEARNING (owner 2026-10-13, userW's recall) ──
  /** The read shape's revision fields for ONE record: `recalledAt` (when the recall was learned — the content stays),
   *  `versions` (oldest → newest, the original first) and the CURRENT body (the newest version's text / tree). */
  function revisionView(r, xs, { agent = false } = {}) {
    const o = {};
    if (!xs.length) return o;
    const ra = Rev.recalledAtOf(xs);
    if (ra) o.recalledAt = ra;
    const vs = Rev.foldVersions(r, xs);
    if (vs.length > 1) {
      const cur = vs[vs.length - 1];
      o.versions = vs.map((v) => ({ at: v.at, text: agent ? agentText(v.text, { kind: 'block' }) : v.text, ...(v.original ? { original: true } : {}), ...(v.truncated ? { truncated: true } : {}) }));
      o.text = agent ? agentText(cur.text, { kind: 'block' }) : cur.text;
      if (!agent) {
        let b = null;
        try { const v = Array.isArray(cur.blocks) ? Blocks.validateBlocks(cur.blocks) : null; b = v && v.ok && v.blocks.length ? v.blocks : null; } catch { b = null; }
        o.blocks = b || undefined;   // no tree for the newest body = the generic rung draws its text
      }
    }
    if (agent) { const w = Rev.agentRevisionLine({ recalledAt: o.recalledAt || null, versions: o.versions || null }); if (w) o.revisionText = w; }
    return o;
  }
  const revLast = new Map();    // `${accountId}\n${convId}\n${vendorId}` → the last recheck's ms (Infinity = recalled: done)
  const revSpent = new Map();   // accountId → the recheck instants of the sliding hour
  const revAsked = new Map();   // `${accountId}/${convId}` → the owner's last Refresh of it (the re-ask door)
  /** V3 (src/channel-revisions.js): after a good pass, the account's stored messages younger than 24 h — and the ones a
   *  wake fired on, for 7 d — re-read BY ID within the plan's budget; a recall lands as an `fx` flag (+ the ONE note to
   *  the conversations a wake fired on), an edit as an `rv` version; each changed row is pushed to every client. */
  async function revisionsPass(rec, e) {
    const c = registry.capsOf(rec.kind);
    if (revisionsRow(c).how === 'none' || !e || !e.adapter || typeof e.adapter.revisionOf !== 'function') return { asked: 0 };
    const t = now();
    const ix = store.index.live();
    const items = [], recs = new Map();
    // B-dfa4 U3: the rows FRESH within the window (a message in the last 24 h, or woken for in the last 7 days), kept —
    // a write re-judges its row, the clock only takes one out — instead of judging every row of the account each pass
    const fresh = (k, en) => !!en && k.startsWith(`${rec.id}/`) && (Number(en.lastAt) > t - Rev.RECHECK_FRESH_MS || (Array.isArray(en.wokeFor) && en.wokeFor.some((w) => w && w.vid !== null && Number(w.at) > t - Rev.RECHECK_WOKE_MS)));
    const kept = keptFor('revisions', rec, '', fresh, t);
    for (const k of kept.set) {
      const en = ix[k];
      walkCost.revisionRows++;
      if (!fresh(k, en)) { kept.set.delete(k); continue; }   // aged out: only a write brings it back
      const convId = k.slice(rec.id.length + 1);
      const woke = Array.isArray(en.wokeFor) ? en.wokeFor.filter((w) => w && w.vid !== null && Number(w.at) > t - Rev.RECHECK_WOKE_MS) : [];   // a door-only row (no vendor id) is never asked
      let tail = [];
      try { tail = store.readTail(rec.id, convId, { limit: 40 }) || []; } catch { tail = []; }
      for (const r of tail) if (r && r.vendorId && Number(r.at) > t - Rev.RECHECK_FRESH_MS && r.kind !== 'system') { const key = `${convId}\n${r.vendorId}`; recs.set(key, r); items.push({ key, at: r.at }); }
      for (const w of woke) { const key = `${convId}\n${w.vid}`; items.unshift({ key, at: Number(w.msgAt) || 0, wokeAt: w.at }); if (!recs.has(key)) recs.set(key, { vendorId: String(w.vid), convId, at: Number(w.msgAt) || null, threadKey: w.tk || null }); }
    }
    const last = new Map();
    for (const it of items) { const l = revLast.get(`${rec.id}\n${it.key}`); if (l !== undefined) last.set(it.key, l); }
    for (const it of items) if (last.get(it.key) === Infinity) it.recalled = true;
    const spent = (revSpent.get(rec.id) || []).filter((x) => x > t - 3600e3);
    // the owner's Refresh of a conversation (in the last 2 min) re-asks ITS messages after a minute, inside the hour's cap
    const pressed = (it) => (Number(revAsked.get(`${rec.id}/${it.key.slice(0, it.key.indexOf('\n'))}`)) || 0) > t - 120e3;
    const plan = [...new Set([...Rev.planRecheck({ now: t, items: items.filter(pressed), last, spent, forced: true }), ...Rev.planRecheck({ now: t, items, last, spent })])].slice(0, Rev.RECHECK_PER_PASS);
    const revised = {};
    const changedKeys = new Set();
    const states = {};
    let asked = 0;
    for (const key of plan) {
      if (!affordable(rec, e)) break;   // the pass's own budget first — a recheck never starves the reads
      const i = key.indexOf('\n');
      const convId = key.slice(0, i), vid = key.slice(i + 1);
      const r0 = recs.get(key) || { vendorId: vid, convId };
      let ans = null;
      spent.push(t); asked++;
      revLast.set(`${rec.id}\n${key}`, now());
      try { ans = await vendor(rec, e, () => e.adapter.revisionOf(convId, { messageId: vid, threadKey: r0.threadKey || null })); } catch (err) { log.warn(`[channels] ${rec.id}/${convId}: a recheck by id failed (${(err && err.code) || 'error'}) — asked again in an hour`); if (err && (err.code === 'rate-limited' || err.code === 'vendor-budget')) break; continue; }
      const st = (ans && ans.state) || 'unknown'; states[st] = (states[st] || 0) + 1;
      const sides = store.readSide(rec.id, convId, { msgs: new Set([vid]) }).filter((x) => x && (x.k === 'rv' || x.k === 'fx'));
      let add = [];
      if (ans && ans.state === 'recalled') {
        revLast.set(`${rec.id}\n${key}`, Infinity);
        if (!Rev.recalledAtOf(sides)) add = [{ k: 'fx', msg: vid, at: now(), src: 'recheck', facts: Rev.recallFacts() }];
      } else if (ans && ans.state === 'edited') {
        const vs = Rev.foldVersions(r0, sides);
        if (vs[vs.length - 1].text !== ans.text && !sides.some((x) => x.k === 'rv' && Number(x.editedAt) === ans.editedAt)) {
          add = [{ k: 'rv', msg: vid, at: now(), src: 'recheck', editedAt: ans.editedAt, text: ans.text, blocks: ans.blocks }];
          if (Rev.editedAtOf(Facts.foldFacts(r0.facts, sides.filter((x) => x.k === 'fx'))) < ans.editedAt) add.push({ k: 'fx', msg: vid, at: now(), src: 'recheck', facts: Rev.editFacts(ans.editedAt) });
        }
      }
      if (!add.length) continue;
      const w = appendSides(rec, convId, add);
      if (!w.appended) continue;
      if (add[0].k === 'fx') {
        if (Number(r0.at) > 0) await store.index.update(() => { const en = store.index.entry(rec.id, convId, { create: false }); if (en && Number(r0.at) >= (Number(en.lastAt) || 0)) en.lastRecalled = { vid: String(vid).slice(0, 512), at: Number(r0.at) }; });
        await noteRecall(rec, convId, vid);
        changedKeys.add(`${rec.id}/${convId}`);
      }
      const k = `${rec.id}/${convId}`;
      if (r0.text !== undefined) { try { const v = withView(rec, [r0], { convId })[0]; if (v) (revised[k] || (revised[k] = {}))[vid] = v; } catch (err) { log.warn(`[channels] ${k}: the revised row could not be drawn: ${(err && err.message) || err}`); } }
    }
    revSpent.set(rec.id, spent.slice(-Rev.RECHECK_PER_HOUR));
    if (asked) log.log(`[channels] ${rec.id}: the recheck re-read ${asked} stored message(s) by id — ${Object.keys(revised).length + changedKeys.size ? 'a recall / an edit learned' : 'nothing changed'} (${Object.entries(states).map(([k, n]) => `${k} ${n}`).join(', ')})`);
    const keys = [...new Set([...Object.keys(revised), ...changedKeys])];
    if (keys.length) notify(keys, { full: false, extra: { revised } });
    return { asked, revised: keys.length };
  }
  /** The WOKEN-FOR ledger (bounded, on the index entry): which message reached which conversation, when — the 7-day
   *  recheck window and the recall note read it.
   *  THE LEDGER DOOR (lane channel-recall-ledger, B-70d2): `noteDelivered` is its ONE writer, called by EVERY road a
   *  message reaches a conversation by, once the hand-over took — a billed wake and a refused wake stashed (`wakeNow`),
   *  the free next-turn stash (`stashHits` — was: no row, so a recall of what it handed told nobody), a scope digest's
   *  carried hits (`flushScopeNow`: one row per message on each conversation it carried, never a row for the digest).
   *  A row is keyed by the message's revision key (`Rev.wokeKeyOf` — the id the by-id recheck asks with, the same for
   *  every version); the bound is fair (`Rev.capWokeRows`). Census: scripts/test-channel-revisions.mjs ⑧. */
  const WOKE_FOR_MAX = 40;
  /** B-1ca5 follow (r1273, 5): the ledger keeps a receiver's id, a watcher's name and a record's id to these lengths — the
   *  note writes them cut and the door (`ledgerMark`) compares the SAME cut (a receiver's conversation key holds up to 200
   *  characters; a watcher name passes 256 as a group's per-member key: an id of up to 120, «>», a member's key) */
  const DOOR_CID_MAX = 128, DOOR_PK_MAX = 256, DOOR_RID_MAX = 128;
  function doorCut(v, max) { return String(v).slice(0, max); }
  function noteDelivered(en, hits, cid, t, pk = null, door = false) {
    if (!en || !cid) return;
    // B-1ca5's remainder (THE DOOR): the ledger row is the DURABLE fact «this record (`rid`) was handed to this receiver, for this watcher»
    // the verdict reads after a restart (markOf → ledgerMark) — it names the watcher too, and a door row whose record still has a
    // pending row in this conversation is kept past the age and the cap (a row that could start it again outlives it never). `door` = a
    // hand-over a restart KEEPS (billed, or a stash stored): only such a row is the door's fact — a stash «held in memory only» is
    // forgotten by a restart, so its message must still reach the receiver after one (must 3)
    // B-1ca5 follow (r1273, 2): the door's fact is keyed by the RECORD id ALONE — a record with no vendor id (the recall
    // ledger cannot ask it, so it had no row) gets a door row too (`vid: null`: the recall readers skip it); a door row whose
    // record still has a pending row in this conversation (`pend`: those record ids) outlives the age and the cap
    const pend = new Set((Array.isArray(en.pending) ? en.pending : []).map((p) => (p && p.record && p.record.id !== null && p.record.id !== undefined ? doorCut(p.record.id, DOOR_RID_MAX) : null)).filter(Boolean));
    const prev = Array.isArray(en.wokeFor) ? en.wokeFor.filter((w) => w && (Number(w.at) > t - Rev.RECHECK_WOKE_MS || pend.has(w.rid))) : [];
    for (const h of hits || []) {
      const r = h && h.record;
      if (!r) continue;
      const vid = Rev.wokeKeyOf(r.vendorId);
      const rid = door && r.id !== null && r.id !== undefined ? doorCut(r.id, DOOR_RID_MAX) : null;
      if (!vid && !rid) continue;   // neither a recall row nor a door row
      prev.push({ vid: vid || null, cid: doorCut(cid, DOOR_CID_MAX), ...(pk ? { pk: doorCut(pk, DOOR_PK_MAX) } : {}), ...(rid ? { door: 1, rid } : {}), at: t, msgAt: Number(r.at) || null, tk: r.threadKey ? String(r.threadKey).slice(0, 512) : null });
    }
    en.wokeFor = Rev.capWokeRows(prev, WOKE_FOR_MAX, pend);
  }
  const REV_NOTE_FROM = 'Channels · recalls';
  /** ONE next-turn note per (message, conversation a wake carried it to) when the message is recalled — the free lane
   *  (`stashFor`, never a wake: a recall never opens a turn); our words + the time only, through the belt. */
  async function noteRecall(rec, convId, vid) {
    if (!deliver || typeof deliver.stashFor !== 'function') return;
    const due = [];
    // B-43bc cure: the recipients are DECIDED before any mark — read first; one STILL being read keeps its «noted» mark
    // unset (KEPT: heldPass runs this again when its read lands), never marked and then dropped
    const wkey = Rev.wokeKeyOf(vid);
    const en0 = store.index.live()[`${rec.id}/${convId}`];
    const cand = [...new Set((en0 && Array.isArray(en0.wokeFor) ? en0.wokeFor : []).filter((w) => w && w.vid !== null && String(w.vid) === wkey && !w.noted).map((w) => String(w.cid)))];
    if (cand.length) await readFirst(cand);
    const still = new Set(cand.filter((c) => unreadNow([c])));
    // round 3 (smaller 2): the note goes WITH the mark — a durable update that failed (not-durable: applied in memory, not on
    // disk yet) still sends the notes; round 2 rejected before them and the agent never heard of the recall (master sent it)
    let notDurable = null;
    try { await store.index.update(() => {
      const en = store.index.entry(rec.id, convId, { create: false });
      if (!en || !Array.isArray(en.wokeFor)) return;
      // ONE note per conversation (lane channel-recall-engine-leg): a message carried to it twice (a re-delivery, a scope
      // digest beside a wake) has two rows here — both are marked, the conversation hears it once (the first wake's time)
      const key = Rev.wokeKeyOf(vid);   // the door's key (lane channel-recall-ledger)
      for (const w of en.wokeFor) if (w && w.vid !== null && String(w.vid) === key && !w.noted && !still.has(String(w.cid))) { w.noted = true; if (!due.some((d) => d.cid === w.cid)) due.push({ cid: w.cid, at: w.at }); }
    }, { durable: true }); } catch (e) { if (e && e.code === 'not-durable' && e.applied) notDurable = e; else throw e; }
    if (notDurable && due.length) log.warn(`[channels] ${rec.id}/${convId}: a recall's «noted» marks are in memory, not on disk yet — the note is sent now (a restart before the storage answers may send it once more)`);
    if (still.size) holdFor('recall note', rec, convId, [...still], (h) => { const v = String(vid); const c0 = h.notes.get(v) || new Set(); for (const c of still) c0.add(c); h.notes.delete(v); h.notes.set(v, c0); });
    const en = store.index.live()[`${rec.id}/${convId}`];
    // REACH FIRST (the reaction digest's rule): the note is news FROM the conversation — an agent whose access the owner
    // removed since the wake hears nothing more from here
    const mayHear = (cid) => { try { return ACL.canSee(reachFor({ kind: 'agent', id: cid, name: null, groups: groupsOfSession(cid), inheritedGroups: inheritedOfSession(cid), ...require('./groups-hold.js').fact(), msgLevelFor: () => 'none' }, rec, en).level); } catch { return false; } };
    for (const d of due) {
      if (!mayHear(d.cid)) continue;
      const text = Rev.recallNoteText({ account: peerName(String(rec.label || rec.id), 80) || '', conversation: peerName(String((en && en.title) || convId), 120) || '', at: d.at });
      try { deliver.stashFor(d.cid, { source: 'channel', kind: 'notification', fromName: REV_NOTE_FROM, text: inertFrames(text), about: stashAbout({ keys: [`${rec.id}/${convId}`], cid: d.cid }) }); } catch (err) { log.warn(`[channels] ${rec.id}/${convId}: the recall note was not stashed: ${(err && err.message) || err}`); }
    }
  }
  /** Append side records (each judged by `validateSide` first — bound before parse), then the ONE broadcast. */
  function appendSides(rec, convId, sides) {
    const ok = [];
    for (const s of sides) {
      const v = validateSide(s);
      if (!v.ok) { log.warn(`[channels] ${rec.id}/${convId}: a side record was refused ${v.code} (key length ${String((s && s.key) || '').length})`); continue; }
      ok.push(v.side);
    }
    if (!ok.length) return { appended: 0, duplicates: 0, msgs: [] };
    const w = store.appendSide(rec.id, convId, ok);
    if (w.appended) notifySide(rec.id, convId, w.msgs);
    return w;
  }
  /** `GET …/reactions?ids=` — the LOCAL fold (never a vendor call) + when each message's list was last fetched. */
  function reactionsRead(adapterId, convId, ids) {
    const g = convOr404(adapterId, convId);
    if (g.refusal) return g.refusal;
    const list = (Array.isArray(ids) ? ids : []).map(String).filter(Boolean);
    if (list.length > 50) return { ok: false, code: 'bad-request', error: 'at most 50 ids per read' };
    const folded = reactionsFor(g.rec, convId, list, { e: g.e });
    const mem = rxMemPeek(g.e, `${adapterId}/${convId}`);
    const out = {}, asOf = {};
    for (const id of list) { out[id] = folded.get(id) || []; const m = mem.get(id); asOf[id] = m && m.fetchedAt ? m.fetchedAt : null; }
    return { ok: true, reactions: out, asOf };
  }
  /**
   * THE REACTION TRICKLE (spec §3.3, drain rule 20b, `POST …/reactions/refresh {ids ≤ 20}`): the OPEN window's
   * visible rows only. The PURE verdict first (one flight per message, the per-message floor, the account's
   * per-minute CEILING — judged before the budget), then per message, ONE AT A TIME: the vendor back-off and the
   * minute's budget (rule 9 — a cut refuses the rest by name), the adapter's paced + metered list call (rule 18),
   * ONE snapshot side record, the broadcast. Charged to the owner's window. `inline` / `events` lists are never
   * fetched (they arrive with the history / as events).
   */
  async function reactionsRefresh(adapterId, convId, ids) {
    const g = convOr404(adapterId, convId);
    if (g.refusal) return g.refusal;
    const { rec, e, c } = g;
    const list = (Array.isArray(ids) ? ids : []).map(String).filter(Boolean);
    if (list.length > Drain.REACTIONS_BATCH_MAX) return { ok: false, code: 'bad-request', error: `at most ${Drain.REACTIONS_BATCH_MAX} ids per refresh` };
    const r0 = reactionsRow(c);
    if (r0.read === 'none') return { ok: false, code: 'not-supported', error: `${rec.label || rec.id} has no reactions` };
    if (r0.read !== 'list') return { ok: true, asked: [], refused: [], floorMs: Drain.REACTIONS_FLOOR_MS, via: r0.read };
    if (rec.enabled === false) return { ok: false, code: 'disabled', account: rec.id, error: `${rec.label || rec.id} is disabled` };   // B-7aef: the account's id — the page's «Enable this account» door
    const offer = await offerNow(rec, adapterId, convId, 'read-reactions');
    if (!offer.offered && offer.why === 'reactions-scope-not-granted') return { ok: false, code: 'reactions-scope-not-granted', error: 'reading reactions needs a re-authorization with the reactions read permission', why: offer.why, scopes: reactionsGrantView(rec) ? reactionsGrantView(rec).scopes : [] };
    if (!offer.offered) return { ok: false, code: 'react-not-available', error: `reactions cannot be read here (${offer.why})`, why: offer.why };
    const key = `${adapterId}/${convId}`;
    const mem = rxMapOf(e, key);
    // verify r2: a back-off (the account's, or a 429 on a reaction list) refuses the whole batch BEFORE the verdict
    if (rxBackedOff(e)) { const b = rxBackoffRefusal(rec, e); return { ok: true, asked: [], joined: [], refused: [...new Set(list)].map((id) => ({ id, code: 'backoff', rule: 'backoff', retryAfterMs: (b.retryAfterSec || 1) * 1000 })), floorMs: Drain.REACTIONS_FLOOR_MS, ttlMs: reactionsTtlMs(), perMinute: reactionsPerMin(), backoff: b }; }
    const tv = now();
    const v = Drain.reactionsVerdict({ ids: list, mem: (id) => mem.get(id), now: tv, floorMs: Drain.REACTIONS_FLOOR_MS, perMinute: reactionsPerMin(), minute: e.rxMinute });
    e.rxMinute = v.minute;
    const refused = v.refused.slice();
    const asked = [];
    const before = new Map(v.ask.map((id) => [id, mem.get(id)]));   // what a row's memory was before its `ask` (a cut restores it)
    for (const id of v.ask) mem.set(id, Drain.rxApply(mem.get(id), 'ask', tv));
    const prevBy = e.chargeBy;
    // a row cut BEFORE its call was never asked: its memory is what it was (no floor), its slot is given back — exact,
    // those requests did not happen (verify r3)
    const cutRows = (rows, why) => {
      for (const x of rows) { const b0 = before.get(x); if (b0) mem.set(x, b0); else mem.delete(x); refused.push({ id: x, code: why === 'backoff' ? 'backoff' : 'vendor-budget', rule: why === 'backoff' ? 'backoff' : why === 'ceiling' ? 'ceiling' : 'budget', retryAfterMs: why === 'ceiling' ? Math.max(1, Drain.rxMinuteAt(e.rxMinute, now()).at + 60e3 - now()) : null }); }
      if (rows.length) e.rxMinute = Drain.rxRelease(e.rxMinute, rows.length, tv, now());
    };
    let end = v.ask.length;
    for (let i = 0; i < end; i++) {
      const id = v.ask[i];
      // the OUTER caps before each call: the vendor back-off, the minute's budget (rule 9 — THE CUT, by name)
      const hard = rxBackedOff(e) ? 'backoff' : !affordable(rec, e) ? 'vendor-budget' : null;
      if (hard) { cutRows(v.ask.slice(i, end), hard); end = i; break; }
      // (verify r3) THE CEILING IN REQUESTS: a list is paged (Lark ≤ 3 requests, 150 reactions) and every extra page is
      // charged to the minute's ceiling as it lands (`notePages`); what that overshoots is taken from the END of the
      // batch (those rows' slots given back), so the minute never holds more than the ceiling + one list's extra pages.
      // Before: the ceiling counted LISTS — one batch of 20 three-page lists spent 60 requests = Lark's whole minute,
      // and the timer's message pass right after was refused (measured).
      const over = Drain.rxMinuteAt(e.rxMinute, now()).n - reactionsPerMin();
      if (over > 0) { const from = Math.max(i, end - over); cutRows(v.ask.slice(from, end), 'ceiling'); end = from; if (i >= end) break; }
      e.chargeBy = 'owner';
      try {
        const r = await vendor(rec, e, () => e.adapter.reactions(convId, { messageId: id }));
        if (outlived(rec, e)) { mem.set(id, Drain.rxApply(mem.get(id), 'failed', now())); refused.push({ id, code: 'account-changed', rule: 'account', retryAfterMs: null }); continue; }
        notePages(e, r);
        const snap = { k: 'rx', msg: id, at: Number(r && r.at) || now(), form: 'snapshot', src: 'list', list: (r && r.list) || [], ...(r && r.truncated ? { truncated: true } : {}) };
        appendSides(rec, convId, [snap]);
        const mine = Rx.myRidsOf(validateSide(snap).side || snap, e.adapter.selfId());
        ridsPut(e, key, id, { ...ridsOf(e, key, id), ...mine });
        mem.set(id, Drain.rxApply(mem.get(id), 'landed', now()));
        asked.push(id);
      } catch (err) {
        mem.set(id, Drain.rxApply(mem.get(id), 'failed', now()));
        const code = err instanceof ChannelError ? err.code : 'vendor-error';
        refused.push({ id, code, rule: 'vendor', retryAfterMs: null });
        if (code === 'rate-limited' && !outlived(rec, e)) noteRxRateLimit(e, err);
        if (code === 'rate-limited' || code === 'auth-expired') { for (const rest of v.ask.slice(i + 1, end)) { mem.set(rest, Drain.rxApply(mem.get(rest), 'failed', now())); refused.push({ id: rest, code, rule: 'vendor', retryAfterMs: null }); } break; }
      } finally { e.chargeBy = prevBy; }
    }
    e.rxCalls = (e.rxCalls || []).filter((x) => now() - x < 60e3).concat(asked.map(() => now()));
    boundLiveMem(e);
    return { ok: true, asked, joined: v.join, refused, floorMs: Drain.REACTIONS_FLOOR_MS, ttlMs: reactionsTtlMs(), perMinute: reactionsPerMin() };
  }
  /** A reaction refusal (the adapter's `detail.why`) → the route's closed code. */
  function reactionRefusal(err) {
    const why = err && err.detail && err.detail.why;
    const map = { 'bad-emoji': 'bad-emoji', 'already-reacted': 'already-reacted', 'reaction-cap': 'reaction-cap', 'not-reactable': 'not-reactable', 'reaction-not-mine': 'reaction-not-mine' };
    if (map[why]) return { ok: false, code: map[why], error: String((err && err.message) || err) };
    const code = err instanceof ChannelError ? err.code : 'vendor-error';
    // LOST (attack 6): the adapter threw mid-flight or the transport failed after the request may have left — the
    // chip does not flip and nothing is retried; an approved proposal reads `unknown` (one list read decides it)
    const d = (err && err.detail) || {};
    const lost = !!(d.threw || d.lost) || code === 'transport';
    return { ok: false, code: code === 'transport' ? 'transport' : code, error: String((err && err.message) || err), retryAfterSec: Number(d.retryAfterSec) || undefined, ...(lost ? { lost: true } : {}) };
  }
  /** Is this key one the adapter's set lists? (the picker never offers another; an agent's pick is judged here) */
  async function keyAllowed(rec, e, key) {
    if (!Rx.reactionKeyOf(key) || Rx.reactionKeyOf(key) !== key) return false;
    let set = vocabularyOf(rec, e);
    if (!set && e.rxSetFlight) { try { await e.rxSetFlight; } catch { } set = e.rxSet && e.rxSet.set; }
    if (!set) return false;
    return (set.keys || []).some((k) => k && k.key === key);
  }
  /**
   * ADD A REACTION AS THE USER (spec §3.4 F7, `POST …/messages/:msg/reactions {key}`): `react` offered here, a key
   * the set lists, a message the log holds; ONE paced + metered vendor call, NEVER retried (two adds are not
   * idempotent — attack 6); the `self` delta is written only AFTER the vendor answered (a refused add writes
   * nothing — the chip never flips on a guess); the route answers the FOLDED list. `by:'agent'` = an approved
   * proposal (§5.3) — the same act, `src:'agent'`.
   */
  async function react(adapterId, convId, msg, key, { by = 'user' } = {}) {
    const g = convOr404(adapterId, convId);
    if (g.refusal) return g.refusal;
    const { rec, e, c } = g;
    const offer = await offerNow(rec, adapterId, convId, 'react');
    if (!offer.offered) return { ok: false, code: 'react-not-available', error: `reactions cannot be added here (${offer.why})`, why: offer.why };
    if (!(await keyAllowed(rec, e, String(key || '')))) return { ok: false, code: 'bad-emoji', error: 'that emoji is not one this channel allows' };
    const id = String(msg || '');
    if (!id || !(await findStored(adapterId, convId, id))) return { ok: false, code: 'not-found', error: 'no such message in this conversation' };
    if (inBackoff(e)) return backoffRefusal(rec, e);
    if (!affordable(rec, e)) return budgetRefusal(rec, e);
    let r;
    const prevBy = e.chargeBy; e.chargeBy = 'owner';
    try { r = await vendor(rec, e, () => e.adapter.react(convId, { messageId: id, key })); }
    catch (err) { return reactionRefusal(err); }
    finally { e.chargeBy = prevBy; }
    if (outlived(rec, e)) return { ok: false, code: 'account-changed', error: 'the account changed while the reaction was added' };
    const self = e.adapter.selfId() || (r && r.actor) || 'self';
    appendSides(rec, convId, [{ k: 'rx', msg: id, at: Number(r && r.at) || now(), form: 'delta', op: 'add', key, actor: { id: String(self), name: '' }, src: by === 'agent' ? 'agent' : 'self', ...(r && r.reactionId ? { rid: r.reactionId } : {}) }]);
    if (r && r.reactionId) { const ck0 = `${adapterId}/${convId}`; ridsPut(e, ck0, id, { ...ridsOf(e, ck0, id), [key]: String(r.reactionId) }); boundLiveMem(e); }
    audit({ kind: 'reaction', op: 'add', adapterId, convId, msg: id, key, by });
    return { ok: true, reactions: reactionsFor(rec, convId, [id], { e }).get(id) || [] };
  }
  /**
   * REMOVE OUR REACTION (F8, `DELETE …/messages/:msg/reactions/:key`): needs the vendor's id of OUR reaction —
   * known from our own add or a snapshot, else ONE list call first (paced, metered, counted against the minute's
   * ceiling); none of ours ⇒ `reaction-not-mine`.
   */
  async function unreact(adapterId, convId, msg, key, { by = 'user' } = {}) {
    const g = convOr404(adapterId, convId);
    if (g.refusal) return g.refusal;
    const { rec, e, c } = g;
    const offer = await offerNow(rec, adapterId, convId, 'unreact');
    if (!offer.offered) return { ok: false, code: 'react-not-available', error: `reactions cannot be removed here (${offer.why})`, why: offer.why };
    if (!Rx.reactionKeyOf(String(key || ''))) return { ok: false, code: 'bad-emoji', error: 'that is not a reaction' };
    const id = String(msg || '');
    if (!id || !(await findStored(adapterId, convId, id))) return { ok: false, code: 'not-found', error: 'no such message in this conversation' };
    if (inBackoff(e)) return backoffRefusal(rec, e);
    if (!affordable(rec, e)) return budgetRefusal(rec, e);
    const ck = `${adapterId}/${convId}`;
    let rid = ridsOf(e, ck, id)[key] || null;
    const prevBy = e.chargeBy; e.chargeBy = 'owner';
    try {
      if (!rid && reactionsRow(c).read === 'list') {
        if (rxBackedOff(e)) return rxBackoffRefusal(rec, e);   // verify r2: the list-first call waits out a reaction 429
        const m0 = rxMapOf(e, ck);
        const minute = Drain.rxMinuteAt(e.rxMinute, now());
        if (minute.n >= reactionsPerMin()) return { ok: false, code: 'vendor-budget', error: 'the reaction list budget of this minute is spent — try again in a moment', retryAfterSec: Math.max(1, Math.ceil((minute.at + 60e3 - now()) / 1000)) };
        e.rxMinute = Drain.rxReserve(minute, now());
        let r0;
        try { r0 = await vendor(rec, e, () => e.adapter.reactions(convId, { messageId: id })); }
        catch (err) { if (err instanceof ChannelError && err.code === 'rate-limited' && !outlived(rec, e)) noteRxRateLimit(e, err); throw err; }
        notePages(e, r0);
        const snap = { k: 'rx', msg: id, at: Number(r0 && r0.at) || now(), form: 'snapshot', src: 'list', list: (r0 && r0.list) || [], ...(r0 && r0.truncated ? { truncated: true } : {}) };
        appendSides(rec, convId, [snap]);
        m0.set(id, Drain.rxApply(Drain.rxApply(m0.get(id), 'ask', now()), 'landed', now()));
        const mine = Rx.myRidsOf(validateSide(snap).side || snap, e.adapter.selfId());
        ridsPut(e, ck, id, { ...ridsOf(e, ck, id), ...mine });
        rid = mine[key] || null;
      }
      if (!rid) return { ok: false, code: 'reaction-not-mine', error: 'only a reaction you added can be removed' };
      await vendor(rec, e, () => e.adapter.unreact(convId, { messageId: id, key, reactionId: rid }));
    } catch (err) { return reactionRefusal(err); }
    finally { e.chargeBy = prevBy; }
    if (outlived(rec, e)) return { ok: false, code: 'account-changed', error: 'the account changed while the reaction was removed' };
    const self = e.adapter.selfId() || 'self';
    appendSides(rec, convId, [{ k: 'rx', msg: id, at: now(), form: 'delta', op: 'remove', key, actor: { id: String(self), name: '' }, src: by === 'agent' ? 'agent' : 'self', rid: `${rid}:removed` }]);
    const cur = ridsOf(e, ck, id); delete cur[key]; ridsPut(e, ck, id, cur);
    boundLiveMem(e);
    audit({ kind: 'reaction', op: 'remove', adapterId, convId, msg: id, key, by });
    return { ok: true, reactions: reactionsFor(rec, convId, [id], { e }).get(id) || [] };
  }
  /**
   * lane channels-proposals-recall: TAKE BACK THE USER'S OWN MESSAGE (an approved `recall` proposal — the adapter's
   * `recall`, declared by `canRecall` beside `revisions.recall`): the row and this conversation's offer, then
   * `P.recallVerdict` again (a window that passed while the card waited is refused with no vendor call); ONE paced +
   * metered vendor call, NEVER retried; only AFTER the vendor answered is the record marked recalled — the same `fx` line a
   * by-id recheck writes (the content stays: "Recalled … — VibeSpace keeps the content"). A lost answer is `lost`.
   */
  async function recallMessage(adapterId, convId, msg, { by = 'user' } = {}) {
    const g = convOr404(adapterId, convId);
    if (g.refusal) return g.refusal;
    const { rec, e, c } = g;
    const row = caps.recallRowOf(c);
    const offer = row ? await offerNow(rec, adapterId, convId, 'recall') : null;
    if (offer && !offer.offered) return { ok: false, code: 'recall-not-available', why: offer.why, error: `a message cannot be taken back here (${offer.why})` };
    const id = String(msg || '');
    const recalledAt = () => Rev.recalledAtOf(store.readSide(adapterId, convId, { msgs: new Set([id]) }).filter((x) => x && x.k === 'fx'));
    const recalledRec = id ? await findStored(adapterId, convId, id) : null;   // the chain follow (r6748 (4)): awaited — a message at any depth
    const v = P.recallVerdict({ record: recalledRec, row, recalledAt: id ? recalledAt() : null, now: now() });
    if (!v.ok) return v;
    if (inBackoff(e)) return backoffRefusal(rec, e);
    if (!affordable(rec, e)) return budgetRefusal(rec, e);
    let r;
    const prevBy = e.chargeBy; e.chargeBy = 'owner';
    try { r = await vendor(rec, e, () => e.adapter.recall(convId, { messageId: id })); }
    catch (err) { return recallRefusal(err); }
    finally { e.chargeBy = prevBy; }
    if (outlived(rec, e)) return { ok: false, code: 'account-changed', error: 'the account changed while the message was taken back' };
    if (!recalledAt()) appendSides(rec, convId, [{ k: 'fx', msg: id, at: Number(r && r.at) || now(), src: by === 'agent' ? 'agent' : 'self', facts: Rev.recallFacts() }]);
    audit({ kind: 'recall', adapterId, convId, msg: id, by });
    return { ok: true, at: Number(r && r.at) || now() };
  }
  /** A refused recall keeps the vendor's code and words; a transport failure after the request may have left is `lost`
   *  (the reaction rule — the proposal reads `unknown`, one read of the message settles it). */
  function recallRefusal(err) {
    const code = err instanceof ChannelError ? err.code : 'vendor-error';
    const d = (err && err.detail) || {};
    const lost = !!(d.threw || d.lost) || code === 'transport';
    return { ok: false, code, error: String((err && err.message) || err), retryAfterSec: Number(d.retryAfterSec) || undefined, ...(lost ? { lost: true } : {}) };
  }
  /** One audit line per reaction act (the owner's record of what went out in their name). */
  function audit(line) { try { store.audit(line); } catch (err) { log.warn(`[channels] reaction audit failed: ${(err && err.message) || err}`); } }
  /** `GET /api/channels/:adapterId/emoji-set` — the picker's vocabulary (cached 6 h). */
  async function emojiSet(adapterId) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return { ok: false, code: 'not-found', error: 'no such account' };
    const c = registry.capsOf(rec.kind);
    if (!reactionsRow(c).add) return { ok: false, code: 'not-supported', error: `${rec.label || rec.id} has no reactions` };
    const e = adapterFor(rec);
    vocabularyOf(rec, e);
    if (e.rxSetFlight) { try { await e.rxSetFlight; } catch { } }
    const s = e.rxSet && e.rxSet.set;
    if (!s) return { ok: false, code: (e.rxSet && e.rxSet.error) || 'vendor-error', error: 'the reaction set could not be loaded' };
    const keys = (s.keys || []).filter((k) => k && Rx.reactionKeyOf(k.key) === k.key).map((k) => ({ key: k.key, glyph: k.glyph || null, label: peerName(String(k.label || k.key), 40) || k.key, custom: k.custom === true }));
    return { ok: true, keys, quick: Rx.quickSet(s), custom: !!s.custom, at: e.rxSet.at, replaces: reactionsRow(c).perMessageMax === 1 };
  }
  /** `GET /api/channels/:adapterId/emoji/:key` — a CUSTOM emoji's picture through OUR route: the key judged by
   *  its alphabet BEFORE any path is built (attack 22), a key the set lists as custom only, then THE ONE PICTURE ORDER
   *  an attachment follows (PURE `Att.fetchVerdict`: the account's LRU cache first · a REMEMBERED refusal · one flight ·
   *  the back-off — the account's and a picture rate limit — · the budget · ONE paced + metered fetch). verify r2
   *  (MONEY): the route had its own order with no memory — a picture the vendor refused (a deleted custom emoji, one
   *  past 1 MB) was fetched again on EVERY draw of its chip, and a 429 answered to one was asked again at once inside
   *  the vendor's Retry-After (the account's other pictures too): measured 10 asks = 10 vendor calls, 5 = 5. */
  const emojiFlights = new Map();
  const emojiRefused = new Map();   // `${adapterId}/${key}` → {code, error, retryAfterSec, until} (a VENDOR's refusal, remembered)
  async function emojiImage(adapterId, key) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return { ok: false, code: 'not-found', error: 'no such account' };
    const k = String(key || '');
    if (Rx.reactionKeyOf(k) !== k || /\.\.|\//.test(k)) return { ok: false, code: 'not-found', error: 'no such emoji' };
    if (reactionsRow(registry.capsOf(rec.kind)).custom !== 'image') return { ok: false, code: 'not-supported', error: `${rec.label || rec.id} has no custom emoji` };
    const e = adapterFor(rec);
    const set = vocabularyOf(rec, e) || (e.rxSetFlight ? (await e.rxSetFlight.catch(() => {}), e.rxSet && e.rxSet.set) : null);
    if (!set || !(set.keys || []).some((x) => x && x.key === k && x.custom === true)) return { ok: false, code: 'not-found', error: 'no such emoji' };
    const fk = `${adapterId}/${k}`;
    const hit = store.attachmentGet(adapterId, '~emoji', k);
    const t = now();
    let remembered = emojiRefused.get(fk) || null;
    if (remembered && remembered.until <= t) { emojiRefused.delete(fk); remembered = null; }
    let v = Att.fetchVerdict({ cached: !!hit, remembered });
    if (v.act === 'serve') return { ok: true, file: hit.file, meta: hit.meta, cached: true };
    if (v.act === 'refuse') return { ok: false, code: v.code, error: remembered.error, retryAfterSec: remembered.retryAfterSec ? Math.max(1, Math.ceil((remembered.until - t) / 1000)) : undefined, remembered: true };
    v = Att.fetchVerdict({ cached: false, remembered: null, owner: true, fetchable: true, enabled: rec.enabled !== false, inflight: emojiFlights.has(fk), backoff: inBackoff(e) || (Number(e.attBackoffUntil) || 0) > t, affordable: affordable(rec, e) });
    switch (v.act) {
      case 'join': return emojiFlights.get(fk);
      case 'fetch': break;
      default:
        if (v.code === 'disabled') return { ok: false, code: 'disabled', account: rec.id, error: `${rec.label || rec.id} is disabled` };   // B-7aef: the account's id — the page's «Enable this account» door
        if (v.code === 'backoff') {
          if (inBackoff(e)) return backoffRefusal(rec, e);
          const s2 = Math.max(1, Math.ceil(((Number(e.attBackoffUntil) || 0) - t) / 1000));
          return { ok: false, code: 'backoff', error: `the vendor rate-limited this account's last picture fetch — it is tried again in ${s2} s`, retryAfterSec: s2, lastCode: 'rate-limited' };
        }
        return budgetRefusal(rec, e);
    }
    const run = (async () => {
      let r;
      try { r = await vendor(rec, e, () => e.adapter.emojiImage(k)); }
      catch (err) {
        const code = err instanceof ChannelError ? err.code : 'vendor-error';
        const retryAfterSec = Number(err && err.detail && err.detail.retryAfterSec) || null;
        const ttl = Att.negativeTtlMs(code, { retryAfterSec });
        const error = String((err && err.message) || err);
        const ended = outlived(rec, e);   // an answer that outlived its entry keeps nothing (R5), the memory included
        if (ttl && !ended) emojiRefused.set(fk, { code, error, retryAfterSec: Att.TRANSIENT.includes(code) || code === 'vendor-error' ? Math.ceil(ttl / 1000) : null, until: now() + ttl });
        // a rate limit is the ACCOUNT's, not this picture's: every picture (emoji and attachment) waits it out
        if (code === 'rate-limited' && !ended) e.attBackoffUntil = now() + (ttl || Att.NEGATIVE_TTL.transient);
        return { ok: false, code, error, ...(Att.TRANSIENT.includes(code) || code === 'vendor-error' ? { retryAfterSec: Math.max(1, Math.ceil((ttl || Att.NEGATIVE_TTL.transient) / 1000)) } : {}) };
      }
      if (outlived(rec, e)) return { ok: false, code: 'account-changed', error: 'the account changed while the picture was fetched — nothing was kept' };
      const data = r && Buffer.isBuffer(r.data) ? r.data : Buffer.from((r && r.data) || '');
      if (data.length > 1024 * 1024) {
        emojiRefused.set(fk, { code: 'too-large', error: 'a custom emoji is larger than 1 MB', retryAfterSec: null, until: now() + Att.negativeTtlMs('too-large') });
        return { ok: false, code: 'too-large', error: 'a custom emoji is larger than 1 MB' };
      }
      const put = await store.attachmentPut(adapterId, '~emoji', k, { data, name: `${k}.png`, mime: (r && r.mime) || 'image/png' }, { budgetBytes: attachmentBudgetBytes() });
      if (!put) return { ok: false, code: 'account-changed', error: 'the account changed while the emoji was fetched — nothing was kept' };   // r2878 (a)
      return { ok: true, file: put.file, meta: put.meta, cached: false };
    })();
    emojiFlights.set(fk, run);
    try { return await run; } finally { emojiFlights.delete(fk); }
  }
  /** lane channel-avatars (B-5fe1): `GET /api/channels/avatar?account=&author=` — A PERSON'S PICTURE through OUR
   *  route, in THE ONE PICTURE ORDER an attachment follows (PURE `Att.fetchVerdict`, fed by PURE `Av.memoFacts`): the
   *  account's on-disk memo first (a picture < 30 days old is served whatever the budget says) · a REMEMBERED refusal
   *  ("no picture", a refused scope — no vendor call inside its TTL) · OURS ONLY (an author a record of this account
   *  names — the route is not a directory lookup) · the row says `fetch` · an enabled account · one flight per person ·
   *  the back-off · the budget · then ONE paced + metered `avatarImage` (two vendor requests: the profile, the bytes).
   *  The bytes are bounded (≤ 256 KiB) and their type is SNIFFED; a stale picture is served when the refresh is refused. */
  const avatarFlights = new Map();
  /** A direct chat's other person (the panel row's picture): `{peer: id}` or nothing. */
  // lane channels-list-polish (the owner: "这个是我的头像，却展示在 Bob 私聊里"): a direct chat's peer is the author that
  // is NOT the account's identity — and the identity is a resolved fact (Av.peerOf: unknown ⇒ no peer, initials, never
  // the owner's face); a group chat's own picture is `chat~<id>`, a bot's `bot~<id>` — only the kinds the row fetches
  function picOf(rec, en, c) {
    const row = Av.avatarRow(c);
    if (!row.fetch) return {};
    if (en.kind === 'group' && row.kinds.includes('chat') && Av.authorOk(Av.memoKey('chat', en.id))) return { peer: Av.memoKey('chat', en.id) };
    if (en.kind !== 'dm') return {};
    const authors = authorsView(rec, en);
    const id = Av.peerOf(authors, selfIdOf(rec));
    const a = id ? authors.find((x) => x && String(x.id) === id) : null;
    const kind = a && a.isBot ? 'bot' : 'person';
    return id && row.kinds.includes(kind) ? { peer: Av.memoKey(kind, id) } : {};
  }
  /** The list row's LAST LINE head: who wrote the newest message (the authors are newest first) — `self` for the owner. */
  function lastWhoOf(rec, en) {
    const a = authorsView(rec, en)[0];
    if (!a || !en.lastText) return {};
    if (a.isSelf) return { lastWho: { self: true } };
    const alt = a.alt && typeof a.alt === 'object' ? a.alt : null;
    const name = String((alt && alt.nickname) || a.name || '').slice(0, 80);
    return name ? { lastWho: { name } } : {};
  }
  function authorIsOurs(adapterId, key, convId) {
    const all = store.index.live();
    // lane channels-list-polish: a picture key names (kind, id) — a group chat's own is ours when the account lists the chat
    const pk = Av.keyOf(key), author = pk.id;
    if (pk.kind === 'chat') return !!all[`${adapterId}/${author}`];
    const named = (en) => !!en && Array.isArray(en.authors) && en.authors.some((a) => a && String(a.id || '') === author);
    if (convId && named(all[`${adapterId}/${convId}`])) return true;
    for (const [k, en] of Object.entries(all)) if (k.startsWith(adapterId + '/') && named(en)) return true;
    if (!convId || !all[`${adapterId}/${convId}`]) return false;
    return store.readTail(adapterId, convId, { limit: 500 }).some((r) => r && r.author && String(r.author.id || '') === author);
  }
  async function avatarImage(adapterId, author, { convId = null } = {}) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return { ok: false, code: 'not-found', error: 'no such account' };
    const a = String(author || '');
    if (!Av.authorOk(a)) return { ok: false, code: 'not-found', error: 'no such person' };
    const row = Av.avatarRow(registry.capsOf(rec.kind));
    if (!row.fetch) return { ok: false, code: 'not-supported', error: row.why };
    // lane channels-list-polish: the key is (kind, id) — a group chat's own picture, a bot's, a person's
    const pk = Av.keyOf(a);
    if (!row.kinds.includes(pk.kind)) return { ok: false, code: 'not-supported', error: row.kindsWhy || `no ${pk.kind} pictures` };
    const fk = `${adapterId}/${a}`;
    const t = now();
    const memo = store.avatarGet(adapterId, a);
    const f = Av.memoFacts(memo, t);
    let v = Att.fetchVerdict({ cached: f.cached, remembered: f.remembered });
    if (v.act === 'serve') return { ok: true, file: memo.file, meta: memo.meta, cached: true };
    if (v.act === 'refuse') return { ok: false, code: v.code, error: f.remembered.error, remembered: true };
    const stale = f.stale ? { ok: true, file: memo.file, meta: memo.meta, cached: true, stale: true } : null;
    const e = adapterFor(rec);
    v = Att.fetchVerdict({ cached: false, remembered: null, owner: authorIsOurs(adapterId, a, convId ? String(convId) : null), fetchable: true, enabled: rec.enabled !== false, inflight: avatarFlights.has(fk), backoff: inBackoff(e) || (Number(e.attBackoffUntil) || 0) > t, affordable: affordable(rec, e) });
    switch (v.act) {
      case 'join': return avatarFlights.get(fk);
      case 'fetch': break;
      default:
        if (stale) return stale;
        if (v.code === 'not-found') return { ok: false, code: 'not-found', error: 'no message of this account names this person' };
        if (v.code === 'disabled') return { ok: false, code: 'disabled', account: rec.id, error: `${rec.label || rec.id} is disabled` };   // B-7aef: the account's id — the page's «Enable this account» door
        if (v.code === 'backoff') return inBackoff(e) ? backoffRefusal(rec, e) : { ok: false, code: 'backoff', error: 'the vendor rate-limited this account\'s last picture fetch', retryAfterSec: Math.max(1, Math.ceil(((Number(e.attBackoffUntil) || 0) - t) / 1000)) };
        return budgetRefusal(rec, e);
    }
    const run = (async () => {
      let r;
      try { r = await vendor(rec, e, () => e.adapter.avatarImage(a)); }
      catch (err) {
        const code = err instanceof ChannelError ? err.code : 'vendor-error';
        const why = err && err.detail ? err.detail.why : null;
        const retryAfterSec = Number(err && err.detail && err.detail.retryAfterSec) || null;
        const ttl = Av.refusalTtlMs(code, why, Att.negativeTtlMs, { retryAfterSec });
        const error = String((err && err.message) || err);
        const ended = outlived(rec, e);
        if (ttl && !ended) store.avatarRefuse(adapterId, a, { code: why === 'no-picture' ? 'no-picture' : code, error, until: now() + ttl });
        if (code === 'rate-limited' && !ended) e.attBackoffUntil = now() + (ttl || Att.NEGATIVE_TTL.transient);
        if (stale) return stale;
        return { ok: false, code: why === 'no-picture' ? 'no-picture' : code, error, ...(why === 'scope' && err.detail.scope ? { scope: String(err.detail.scope) } : {}) };
      }
      if (outlived(rec, e)) return { ok: false, code: 'account-changed', error: 'the account changed while the picture was fetched — nothing was kept' };
      const data = r && Buffer.isBuffer(r.data) ? r.data : Buffer.from((r && r.data) || '');
      const mime = Av.sniffImage(data);
      if (data.length > Av.AVATAR_MAX_BYTES || !mime) {
        const code = mime ? 'too-large' : 'not-supported';
        store.avatarRefuse(adapterId, a, { code, error: mime ? 'a profile picture is larger than 256 KiB' : 'the profile picture is not a png / jpeg / gif / webp', until: now() + Att.negativeTtlMs(code) });
        return { ok: false, code, error: mime ? 'a profile picture is larger than 256 KiB' : 'the profile picture is not a raster image' };
      }
      const put = await store.avatarPut(adapterId, a, { data, mime });
      if (!put) return { ok: false, code: 'account-changed', error: 'the account changed while the picture was fetched — nothing was kept' };   // r2878 (a)
      return { ok: true, file: put.file, meta: put.meta, cached: false };
    })();
    avatarFlights.set(fk, run);
    try { return await run; } finally { avatarFlights.delete(fk); }
  }
  /** What unlocks READING reactions on this account (the window's line): the module's `reactionsGrant` against
   *  the scopes it HOLDS — like `sendGrantView`. */
  function reactionsGrantView(rec) {
    let mod = null;
    try { mod = registry.get(rec.kind); } catch { mod = null; }
    const g = mod && mod.reactionsGrant;
    if (!g) return null;
    const held = new Set(((rec.auth && rec.auth.scopes) || []).map(String));
    const refusedBy = new Set(((rec.auth && rec.auth.refusedScopes) || []).map(String));
    const missing = g.scopes.filter((x) => !held.has(x));
    // owner ruling (2026-09-28): WANTED while the account's declared option is not `off` (the option's own default
    // when the record never set it); REFUSED = what the last consent dropped because the vendor refused it
    const decls = ((registry.vendor(rec.kind) || mod).OPTIONS) || [];   // the module declares the options (the registered adapter object carries none)
    const opt = g.option ? (decls.find((o) => o.key === g.option) || null) : null;
    const v = opt ? ((rec.options && rec.options[g.option]) || opt.default) : null;
    return { scopes: g.scopes.slice(), missing, refused: missing.filter((x) => refusedBy.has(x)), console: !!g.console, wanted: !opt || v !== 'off' };
  }
  /** WHICH CONVERSATION a side event names (Lark's reaction event carries none — L10): the event's own, else the
   *  message → conversation map, else the store's bounded search of the account's logs. */
  async function convOfMessage(rec, messageId) {
    const k = `${rec.id}\u0000${messageId}`;
    const hit = msgConv.get(k);
    if (hit) return { convId: hit, why: null };
    const t = now();
    const missAt = msgMiss.get(k);
    if (missAt && t - missAt < MSG_MISS_TTL_MS) return { convId: null, why: 'remembered' };
    const calls = (locateMinute.get(rec.id) || []).filter((x) => t - x < 60e3);
    if (calls.length >= LOCATE_PER_MIN) { locateMinute.set(rec.id, calls); return { convId: null, why: 'locate-budget' }; }
    calls.push(t); locateMinute.set(rec.id, calls);
    let c = null;
    try { c = await store.locateMessage(rec.id, messageId); } catch { c = null; }
    if (c) { noteMsgConv(rec.id, c, messageId); msgMiss.delete(k); return { convId: c, why: null }; }
    if (msgMiss.has(k)) msgMiss.delete(k);
    msgMiss.set(k, t);
    if (msgMiss.size > MSG_MISS_MAX) { const it = msgMiss.keys(); for (let i = msgMiss.size - MSG_MISS_MAX; i > 0; i--) msgMiss.delete(it.next().value); }
    return { convId: null, why: 'missed' };
  }

  /**
   * THE MIGRATION (spec §3.6, `2026-09-channel-threads-derive`): NO message line is rewritten — a record's place
   * is DERIVED (the fold recovers an `omt_` thread's root as its earliest record with no parent). Through the
   * engine's two serialized doors: every conversation whose adapter declares a thread / reaction row and whose
   * cached verdict predates the rows is re-resolved on its next open (`convCaps.at = 0`), and every account is
   * stamped `reactionPolicy: 'propose'` (an absent row reads `propose` anyway — the stamp makes the census
   * explicit). The plan is computed NOW (these counts ARE the rows it changes); `write` resolves when both landed.
   */
  function migrateThreads() {
    const recs = adapterRecords().adapters;
    const stamp = recs.filter((r) => !P.REACTION_POLICIES.includes(r.reactionPolicy)).map((r) => r.id);
    const byId = new Map(recs.map((r) => [r.id, r]));
    const resets = [];
    for (const en of Object.values(store.index.live())) {
      const rec = en && byId.get(en.adapterId);
      if (!rec || !en.convCaps) continue;
      const c = registry.capsOf(rec.kind);
      if ((threadsRow(c).read !== 'none' && !en.convCaps.threads) || (reactionsRow(c).read !== 'none' && !en.convCaps.reactions)) resets.push(en.key);
    }
    const write = Promise.all([
      stamp.length ? store.adapters.update(() => { for (const r of adapterRecords().adapters) if (!P.REACTION_POLICIES.includes(r.reactionPolicy)) r.reactionPolicy = 'propose'; }) : Promise.resolve(),
      // B-a09e: the index's part settles once it is ON DISK (its ordering write); not landed ⇒ rejects: the migration runs again next boot
      resets.length ? store.index.update(() => { for (const k of resets) { const en = store.index.live()[k]; if (en && en.convCaps) en.convCaps = { ...en.convCaps, at: 0 }; } })
        .then(() => store.index.durable()).then((ok) => { if (!ok) throw new Error('index.json is not on disk yet (the storage held or refused the write): the migration runs again next boot'); }) : Promise.resolve(),
    ]);
    return { write, stamped: stamp, reset: resets.length };
  }
  /** The account's reaction policy (§2.6) — the Edit dialog's `PUT {reactionPolicy}`. */
  async function setReactionPolicy(adapterId, value) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return { ok: false, code: 'not-found', error: 'no such account' };
    if (!P.REACTION_POLICIES.includes(value)) return { ok: false, code: 'bad-request', error: 'reactionPolicy must be propose, direct or off' };
    await store.adapters.update(() => { rec.reactionPolicy = value; });
    notify([]);
    return { ok: true, reactionPolicy: value };
  }

  /** lane decision-attention (design §2.8): the account's "never judge" — 'never' | null (every account judged by default). */
  async function setJudge(adapterId, value) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return { ok: false, code: 'not-found', error: 'no such account' };
    if (value !== 'never' && value !== null) return { ok: false, code: 'bad-request', error: 'judge must be never or null' };
    await store.adapters.update(() => { if (value === 'never') rec.judge = 'never'; else delete rec.judge; });
    notify([]);
    return { ok: true, judge: value };
  }
  /** lane decision-attention: the judge's body — a KNOWN conversation's newest records (an index row first; the record-clear
   *  census's gate), never a system notice; the owner's own marked (`self`). lane decision-attention-facts: ONE bounded
   *  backward read (`limit`, ≤ 50 — never the whole log); with the read line known (`since`) the records past it when any,
   *  else the last 8; each with its instant and its FLAGS for the facts line — an @ of the owner (`FO.mentionsSelf`, the
   *  at-you rule's predicate), a reply to one of the owner's messages in the read, the mail's `automated` level. */
  function attentionTail(v, { since = 0, limit = 8 } = {}) {
    if (!v || !store.index.has(`${v.adapterId}/${v.id}`)) return [];
    const rec = adapterRecords().adapters.find((r) => r.id === v.adapterId);
    const selfId = rec ? selfIdOf(rec) : null;
    const recs = store.readTail(v.adapterId, v.id, { limit: Math.max(1, Math.min(50, Number(limit) || 8)) }).filter((r) => r && !FO.systemRead(r));
    const line = Number(since) || 0;
    const shown = line > 0 && recs.some((r) => Number(r.at) > line) ? recs.filter((r) => Number(r.at) > line) : recs.slice(-8);
    const own = new Set(recs.filter((r) => FO.selfRead(r, selfId)).map((r) => r.vendorId));
    return shown.map((r) => ({ who: r.author && r.author.name, text: r.text, self: FO.selfRead(r, selfId), at: Number(r.at) || 0, atYou: FO.mentionsSelf(r, selfId), toSelf: !!(r.replyTo && own.has(r.replyTo)), automated: DM.automatedOf(r.facts) }));
  }
  /** lane decision-attention-facts: THE FACTS OF AN ATTENTION SCAN — per row (by key) its kind, the members the vendor
   *  counted, the owner's newest message (null = never stamped), the read line, the unread count, how many of the owner's
   *  inboxes got the same mail (`DM.inboxCount` over the KEPT duplicate-inbox map below). Counts, kinds and instants — never a
   *  name. Read AT THE CALL: the scan's judged row awaits `ready()` first (src/server/channels-attention.js judgeOne). */
  function attentionScanFacts() {
    const view = (v) => {
      const en = v && store.index.live()[v.key];
      if (!en) return {};
      // B-0f37 follow (主开发 r5106 (3)): «is this row mail» is read from the ACCOUNTS at the call (as the release), never from the
      // map — and the inbox count is said only from a WHOLE, current map (none while it is failed, half or being walked)
      const mail = attnMailIds().has(en.adapterId);
      const m = attnInbox.whole();
      const k = mail && m ? DM.inboxKey(en.title, attnSenderOf(en)) : '';
      const aud = en.convCaps && en.convCaps.audience;
      return { dm: en.kind === 'dm', app: !!en.app, mail, members: aud && Number.isInteger(aud.members) ? aud.members : null,
        selfAt: 'selfAt' in en || Number(v.touch && v.touch.selfAt) > 0 ? Math.max(Number(en.selfAt) || 0, Number(v.touch && v.touch.selfAt) || 0) : null, readAt: Number(en.readAt) || 0, unread: Number(en.unread) || 0,
        inboxes: k ? DM.inboxCount(attnInbox.seenOf(m, k), en.adapterId, en.lastAt) : (mail ? null : 0) };
    };
    view.ready = () => attnInbox.ready();
    return view;
  }
  // B-0f37 (lane bl-loop-a, 主开发 r5024 / r5035; found by lane login-request-card): THE DUPLICATE-INBOX MAP IS KEPT CURRENT.
  // The release built it once a scan in ONE synchronous turn over every live row (the kit, 198 043 rows: 128 ms with no mail
  // account, 539 ms with the biggest account mail — a hold on a hub whose rows are mostly mail) and kept it until the queue
  // emptied: a row a later poll queued was judged without «the same message reached 2 of the reader's inboxes». Now the map is
  // built ONCE after a start (the first judged row's need: a hub whose judge is off builds nothing), in slices over each mail
  // account's own kept keys (the store's per-account map through a held iterator — no snapshot of every key in one turn — at
  // most WALK.sliceMs a turn and a turn of its own for each account, built aside), and kept current by the index's touch hook:
  // ONE row's work a touch (its old entry out, its new key in; a touch during the walk lands in the map being built). A judged
  // row waits for `ready()`, then reads the index as it stands: the facts of its own moment. A whole-map touch or a change of the
  // mail accounts walks it again (the judged rows wait); whole touches during a walk start one more after it, at most
  // ATTN_RESTARTS in a row. The facts stay input, never memo material: no paid call added, none asked again.
  // THE FOLLOW (主开发 r5106): (1) THE MAP COSTS NO MORE THAN IT MUST — a subject's bucket is ONE plain entry until a second row
  // joins it (then an array), the subject's key string is kept ONCE (every entry of a bucket points at the bucket's own string),
  // and the map is DROPPED when the judge is switched off (src/server/channels-attention.js note: `factsOff`) — no map kept, no
  // work at a touch — and built again at the next judged row's need; (2) A HALF MAP IS NEVER SERVED AS CURRENT: past the
  // restarts' bound it lands MARKED STALE, the rows waiting on it are not judged now ('half': no paid call, judged at a later
  // read) and the next judged row's wait walks again, by the same ladder; (3) A FAILED BUILD (a throw, the engine stopped) serves
  // no map ('none': each row judged with its mail read from the accounts and no inbox count), is said once and tried again only
  // after ATTN_BACKOFF_MS, never at every row.
  const ATTN_RESTARTS = 3;
  const ATTN_BACKOFF_MS = 30e3;
  const attnSenderOf = (en) => (Array.isArray(en.authors) && en.authors[0] && en.authors[0].name) || '';
  const attnMailList = () => adapterRecords().adapters.filter((r) => registry.capsOf(r.kind).glyph === 'mail').map((r) => r.id).sort();
  const attnMailIds = () => new Set(attnMailList());
  const attnInbox = (() => {
    const stats = { builds: 0, walks: 0, slices: 0, maxSliceMs: 0, applied: 0, landedAsItStood: 0, failed: 0, dropped: 0, fallback: 0 };
    // byKey: subject key → ONE entry {k, a, t} (k = the bucket's own key string, a = the row's account, t = its time) or, from the
    // second row of the same subject, an array of them; keyOf: row key → its entry (its removal finds its bucket by e.k)
    const blank = (ids) => ({ byKey: new Map(), keyOf: new Map(), mailIds: new Set(ids), sig: ids.join('\n') });
    let served = null, stale = false, job = null, stoodSaid = false, failedAt = null, failSaid = false;
    function unlink(m, key) {
      const e = m.keyOf.get(key);
      if (e === undefined) return;
      m.keyOf.delete(key);
      const b = m.byKey.get(e.k);
      if (b === e) { m.byKey.delete(e.k); return; }
      if (Array.isArray(b)) { const i = b.indexOf(e); if (i >= 0) b.splice(i, 1); if (b.length === 1) m.byKey.set(e.k, b[0]); else if (!b.length) m.byKey.delete(e.k); }
    }
    /** ONE row's work: its old entry out of its bucket, its subject key from the live row (a listed mail row) in */
    function apply(m, key) {
      unlink(m, key);
      const rows = store.index.rows();   // read-only (a hook runs after its update closed; a walk reads between updates)
      const en = Object.prototype.hasOwnProperty.call(rows, key) ? rows[key] : null;
      if (!en || !m.mailIds.has(en.adapterId) || en.unlistedAt) return;
      const k = DM.inboxKey(en.title, attnSenderOf(en));
      if (!k) return;
      const b = m.byKey.get(k), t = Number(en.lastAt) || 0;
      let e;
      if (b === undefined) { e = { k, a: en.adapterId, t }; m.byKey.set(k, e); }   // a new subject: its string kept once, here
      else if (Array.isArray(b)) { e = { k: b[0].k, a: en.adapterId, t }; b.push(e); }
      else { e = { k: b.k, a: en.adapterId, t }; m.byKey.set(b.k, [b, e]); }   // the second row: the bucket becomes an array
      m.keyOf.set(key, e);
    }
    const yieldTurn = () => new Promise((r) => setImmediate(r));
    const gone = (j) => stopped || j.again || j.dropped;
    /** a held iterator over a kept Map's keys, at most WALK.sliceMs a turn (a Map's iterator survives its writes between turns) */
    async function walkKeys(j, it) {
      for (;;) {
        const s0 = Date.now();
        let n;
        do { n = it.next(); if (!n.done) apply(j.m, n.value); } while (!n.done && Date.now() - s0 < WALK.sliceMs);
        const ms = Date.now() - s0;
        stats.slices++; if (ms > stats.maxSliceMs) stats.maxSliceMs = ms;
        if (n.done) return true;
        await yieldTurn();
        if (WALK.onSlice) await WALK.onSlice(stats.slices, 'attention-inbox');
        if (gone(j)) return false;
      }
    }
    /** one walk of every mail account's kept keys (and the keys whose row and account disagree) into j.m — each account in a turn
     *  of its own (a slice never spans two accounts) */
    async function walkMail(j) {
      for (const id of j.m.mailIds) {
        await yieldTurn();   // nothing of it in the asking turn, and each account starts a turn of its own
        if (gone(j)) return false;
        let kept = store.index.keysKept(id);
        while (!kept && store.index.keysStats().warming) { await store.index.keysReady(); if (gone(j)) return false; kept = store.index.keysKept(id); }
        if (!kept) {   // the store keeps no per-account map now (rows that are not plain, or none built yet): one snapshot, read in slices
          stats.fallback++;
          const keys = Object.keys(store.index.rows()).filter((k) => k.startsWith(`${id}/`));
          if (!(await walkKeys(j, keys[Symbol.iterator]()))) return false;
          continue;
        }
        if (!(await walkKeys(j, kept.keys.keys()))) return false;
      }
      if (gone(j)) return false;
      const odd = j.m.mailIds.size ? store.index.keysKept(j.m.mailIds.values().next().value) : null;   // the odd keys are every account's
      if (odd && odd.odd && odd.odd.size) for (const k of odd.odd.keys()) apply(j.m, k);
      return true;
    }
    function start() {
      const j = job = { m: blank(attnMailList()), again: false, dropped: false, restarts: 0, done: null };
      stats.builds++;
      j.done = (async () => {
        let full = false;
        for (;;) {
          stats.walks++;
          const ok = await walkMail(j);
          if (stopped || j.dropped) return 'none';
          if (ok && !j.again) { full = true; break; }
          if (j.restarts >= ATTN_RESTARTS) {   // whole touches kept coming: it lands MARKED STALE (r5106 (2)) — never served as current
            stats.landedAsItStood++;
            if (!stoodSaid) { stoodSaid = true; log.warn(`[channels] the attention facts' duplicate-inbox map did not finish a walk: ${ATTN_RESTARTS + 1} walks in a row each met a whole-map touch — it is kept STALE (no inbox count is said from it) and the next judged row walks it again`); }
            break;
          }
          j.restarts++; j.again = false; j.m = blank(attnMailList());
        }
        if (job === j) { served = j.m; stale = !full; job = null; }
        if (full) { failedAt = null; failSaid = false; }
        return full ? 'whole' : 'half';
      })().catch((e) => {
        if (job === j) job = null;
        failedAt = now(); stats.failed++;
        if (!failSaid) { failSaid = true; log.warn(`[channels] the attention facts' duplicate-inbox map could not be built: ${(e && e.message) || e} — judged rows say no inbox count meanwhile; it is tried again after ${Math.round(ATTN_BACKOFF_MS / 1000)} s`); }
        return 'none';
      });
      return j.done;
    }
    store.index.onTouch((key) => {
      if (!job && !served) return;   // no map (the judge off, or never asked): no work at a touch
      if (key === null || key === undefined) { if (job) job.again = true; if (served) stale = true; return; }
      const k = String(key);
      if (job) apply(job.m, k);
      if (served) apply(served, k);
      stats.applied++;
    });
    /** the map CURRENT → 'whole'; a walk under way is awaited; 'half' (the ladder's bound: kept stale), 'none' (failed: backing off, or stopped) */
    function ready() {
      if (stopped) return Promise.resolve('none');
      if (job) return job.done;
      if (served && !stale && served.sig === attnMailList().join('\n')) return Promise.resolve('whole');
      if (failedAt !== null && now() - failedAt < ATTN_BACKOFF_MS) return Promise.resolve('none');
      return start();
    }
    /** the judge switched off (r5106 (1)): no map kept, no work at a touch — built again at the next judged row's need */
    function drop() {
      if (!served && !job) return;
      if (job) job.dropped = true;
      served = null; stale = false; job = null; stats.dropped++;
    }
    const whole = () => (served && !stale && !job && served.sig === attnMailList().join('\n') ? served : null);
    const seenOf = (m, k) => { const b = m.byKey.get(k); return b === undefined ? [] : (Array.isArray(b) ? b : [b]).map((e) => ({ adapterId: e.a, lastAt: e.t })); };
    return { ready, drop, whole, seenOf, served: () => served, stats: () => ({ ...stats, kept: !!served && !stale, walking: !!job, keys: served ? served.byKey.size : 0, rows: served ? served.keyOf.size : 0 }) };
  })();
  /** lane decision-attention: "needs" / "not" on a judged row — a labeled example (src/server/channels-attention.js). */
  function labelJudged(key, lastAt, label) {
    const en = store.index.live()[String(key || '')];
    const rec = en && adapterRecords().adapters.find((r) => r.id === en.adapterId);
    return attention.label(String(key || ''), lastAt, label, rec ? rowView(rec, en) : null);
  }

  /** SEARCH one account's local logs (design §6.5) — async, byte-capped. */
  async function search(adapterId, q, { limit = 100, convId = null } = {}) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return { ok: false, code: 'not-found', error: `no such account '${adapterId}'` };
    const query = String(q || '').trim();
    if (query.length < 2) return { ok: false, code: 'bad-request', error: 'a search needs at least 2 characters' };
    const r = await store.search(adapterId, query, { limit: Math.min(200, Math.max(1, Number(limit) || 100)), ...(convId ? { convIds: [convId] } : {}) });   // .212: scoped to ONE conversation (the agent's search row)
    const liveIx = store.index.live();
    const sc = registry.capsOf(rec.kind);
    const results = r.results.map((x) => ({ key: `${adapterId}/${x.convId}`, convId: x.convId, title: titleOf(sc, (liveIx[`${adapterId}/${x.convId}`] || {}).title) || null, record: withoutBody(viewOf(rec, x)) }));   // lane lark-search-poll: an untitled row is worded by the client, never its raw id
    // design 010: what the scan COVERED (conversations read / eligible, the byte cap, the oldest instant) + whether the
    // account's vendor offers its own search (the dialog's second section asks it on the same press)
    const sd = searchRowOf(sc);
    return { ok: true, results, truncated: r.truncated, scannedBytes: r.scannedBytes, files: r.files, coverage: SR.coverageOf(r.coverage), vendorSearch: sd ? { match: sd.match, adds: sd.adds, context: sd.context || null } : null };
  }

  // ── DESIGN 010 (B-c9be, lane channels-full-search): THE VENDOR'S OWN SEARCH, ON A PERSON'S PRESS ─────────────────
  // The owner's Search press (or Enter) is the person's intent — the standing of a scroll-up in a window: for an account
  // whose adapter declares `caps.search`, the engine asks the vendor's own search for the WORDS over its whole history.
  // Doors: the owner's GET /api/channels/search/full (a press: ≤ pagesPerPress pages; a scroll: one page by its token)
  // and an agent's explicit `--full` (one page, its share, its floor, reach after the answer). Never a timer, an ingest,
  // a keystroke or a reconnect (test-vendor-whitelist's census). A hit the local copy holds is dropped (it is in section
  // one); nothing a vendor search or an `around` read answers is ever stored (F8: a log is contiguous from its oldest).
  /** Is a vendor hit already in the local copy? An unknown conversation or an instant older than the conversation's
   *  oldest stored record ⇒ no, with no read past that record (counted: VS1); else the log is asked by id. */
  function storedHit(adapterId, convId, vendorId, at, memo) {
    if (!store.index.has(`${adapterId}/${convId}`)) { memo.unknown++; return false; }
    let o = memo.oldest.get(convId);
    // r7290 (3)(a): a log not read whole is never «the oldest» (nothing cached) and never «not stored» by a guess: the hit is SHOWN
    // (section two — a copy the local log may hold, shown twice at worst, never dropped on an unread log); counted in `memo.unread`
    if (o === undefined) { let r0; try { r0 = store.oldestRecord(adapterId, convId); } catch (err) { if (err && err.code === 'ECHANGED') { memo.unread = (memo.unread || 0) + 1; return false; } throw err; } o = r0 ? Number(r0.at) || 0 : 0; memo.oldest.set(convId, o); }
    // verify r1 F1: a search hit's instant is WHOLE SECONDS (Lark's ISO 8601 form), a stored record's milliseconds — the
    // conversation's oldest stored message must never read as older than the stored history (it is in section one)
    if (!o || Math.floor(Number(at) / 1000) < Math.floor(o / 1000)) { memo.older++; return false; }
    try { return !!store.findRecord(adapterId, convId, vendorId); } catch (err) { if (err && err.code === 'ECHANGED') { memo.unread = (memo.unread || 0) + 1; return false; } throw err; }
  }
  /** THE MEASUREMENT (VS1–VS4, shape only — counts, names, booleans, never a word): on the change feed's existing
   *  record (`rec.feed.counters.fullSearch` — the account that has the feed is the account whose search facts are
   *  open), said once per process per account in the journal. */
  const fullSearchSaid = new Set();
  function measureFullSearch(rec, m) {
    if (!feedDecl(rec)) return;
    const fresh = () => ({ presses: 0, pages: 0, hits: 0, olderThanStored: 0, unknownConv: 0, shape: null, cjk: { queries: 0, of: 0, holding: 0 }, other: { queries: 0, of: 0, holding: 0 }, around: { reads: 0, withTarget: 0, before: 0, after: 0 }, firstAt: null, lastAt: null });
    Promise.resolve(store.adapters.update(() => {
      const c = feedRow(rec).counters;
      const x = c.fullSearch && typeof c.fullSearch === 'object' && c.fullSearch.cjk ? c.fullSearch : (c.fullSearch = fresh());
      const t = now();
      if (m.around) {
        x.around.reads++;
        if (m.around.target) x.around.withTarget++;
        x.around.before = Math.max(x.around.before, m.around.before || 0); x.around.after = Math.max(x.around.after, m.around.after || 0);
      } else {
        x.presses++; x.pages += m.pages; x.hits += m.hits; x.olderThanStored += m.older; x.unknownConv += m.unknown;
        const sh = m.shape && m.shape.form !== 'absent' ? m.shape : null;
        if (sh) x.shape = { form: sh.form, keys: sh.keys.slice(0, 12), length: Math.max(Number(x.shape && x.shape.length) || 0, sh.length), markup: !!((x.shape && x.shape.markup) || sh.markup), entities: !!((x.shape && x.shape.entities) || sh.entities) };
        const b = m.cjk ? x.cjk : x.other;
        b.queries++; b.of += m.of; b.holding += m.holding;
      }
      x.firstAt = x.firstAt || t; x.lastAt = t;
    }, { paced: true })).catch((err) => log.warn(`[channels] ${rec.id}: the full search's measurement was not written: ${(err && err.message) || err}`));
    const k = `${rec.id}\0${m.around ? 'around' : 'search'}`;
    if (fullSearchSaid.has(k)) return;
    fullSearchSaid.add(k);
    if (m.around) log.log(`[channels] ${rec.id}: the first "around" read answered ${m.around.before} before / ${m.around.after} after the instant, the hit ${m.around.target ? 'among them' : 'NOT among them'} (counts only — VS4)`);
    else log.log(`[channels] ${rec.id}: the first full search answered ${m.hits} hits on ${m.pages} page(s): ${m.older} older than the stored history, ${m.unknown} in conversations not stored (VS1); the snippet is ${m.shape ? `${m.shape.form}${m.shape.keys.length ? ` {${m.shape.keys.join(', ')}}` : ''}, ${m.shape.length} characters, markup ${m.shape.markup ? 'seen' : 'not seen'}` : 'absent'} (VS2); ${m.holding} of ${m.of} snippets hold the ${m.cjk ? 'CJK' : 'non-CJK'} words as written (VS3) — names and counts only`);
  }
  /**
   * ONE VENDOR SEARCH (the core of both doors): the refusal table (`SR.fullSearchVerdict` — scope, the endpoint's
   * shared back-off, the floor, an agent's share, the endpoint's minute, the account's budget), then ≤ `pages` pages
   * paced + metered through `vendor()` and charged to `by`, then the merge (a stored hit dropped). A RATE refusal
   * backs the ENDPOINT off for the account — the change feed shares it and waits with it (its card says so as today).
   * THE MEMO (lane vendor-search-memo, .230 — `SR.searchMemo`; lane search-card-open, .233: PER ACCOUNT, PERSISTED in
   * `<account>/search-memo.json` (`memoOf` / `memoKeep`), a LIFE for an ask (B-5b32: SR.SEARCH_MEMO_LIFE_MS from the
   * account's answer; the dialog's look reads an older page with its age), dropped with the account — dropLive's disconnect /
   * removal — or when the file names another identity): an answer is remembered per (scope, normalized query, page)
   * and FANNED per conversation (+ 'all' when an agent's scope `covers` the account); a press, a reopen (`peek`) or an
   * agent's repeat (it reads the owner's 'all' first, then its own conversation set's) is answered from it — 0 vendor
   * calls, no floor stamped, `memo: {askedAt, ageMs, by}` said. The OWNER reads `memoScopes` (the card's exact agent
   * scope, then 'all', then the dialog's conversation; its look takes the youngest of them, B-5b32); an answer from any
   * scope but the owner's own 'all' carries no page
   * token (it belongs to the searcher who asked). `again` (the owner's "Search again", a press) forgets every scope it
   * would read, then asks under today's table. `peek` with nothing remembered asks nothing (`unasked`). A refusal, a
   * failure or a partial answer is never remembered.
   * → { ok: true, sd, hits, next, stored, repeated, pages, memo? , unasked? } | a typed refusal `{ ok: false, code, error, retryAfterSec }`
   */
  const searchMemos = new Map();   // adapterId → the memo state (SR.searchMemo's), read from its file at first use
  function memoOf(rec) {
    if (searchMemos.has(rec.id)) return searchMemos.get(rec.id);
    const disk = store.searchMemoRead(rec.id);
    let held = {};
    try { held = heldIdentity(rec, tokensFor(rec).read().token); } catch { held = {}; }
    let st = SR.memoFromDisk(disk);
    if (disk && identityMismatch(disk.identity || {}, held)) { st = SR.memoFromDisk(null); store.searchMemoDrop(rec.id); log.log(`[channels] ${rec.id}: the remembered vendor searches named another identity — forgotten`); }
    searchMemos.set(rec.id, st);
    return st;
  }
  /** The memo after a step: kept in memory; `write` (a put / a clear) writes the account's file whole. */
  function memoKeep(rec, st, write = false) {
    searchMemos.set(rec.id, st);
    if (!write) return;
    let held = {};
    try { held = heldIdentity(rec, tokensFor(rec).read().token); } catch { held = {}; }
    try { store.searchMemoWrite(rec.id, SR.memoToDisk(st, Object.keys(held).length ? held : null)); }
    catch (err) { log.warn(`[channels] ${rec.id}: the vendor-search memo could not be written: ${(err && err.message) || err}`); }
  }
  function forgetSearchMemo(id) { searchMemos.delete(id); store.searchMemoDrop(id); }
  async function vendorSearch(rec, query, { pageToken = null, by = 'owner', ctx = null, shows = null, scope = SR.MEMO_ALL, again = false, peek = false, memoScopes = null, covers = false } = {}) {
    const sd = searchRowOf(registry.capsOf(rec.kind));
    const e = sd && rec.enabled !== false ? adapterFor(rec) : null;
    const t = now();
    const agentKey = ctx && ctx.id ? String(ctx.id) : '';
    if (e && !e.searchAgentAt) e.searchAgentAt = new Map();
    if (e && !e.searchFlights) e.searchFlights = new Set();
    const fkey = by === 'agent' ? `a:${agentKey}` : 'owner';
    const minute = e ? Feed.minuteAt(e.searchCalls, t) : { n: 0, calls: [] };
    const b = budgetDecl(rec);
    const w = e ? win(e) : null;
    const share = e && by === 'agent' ? agentShareRefusal(rec, e) : null;
    const held = Array.isArray(rec.auth && rec.auth.scopes) ? rec.auth.scopes.map(String) : [];
    const feedWait = rec.feed && rec.feed.backoffWhy === 'rate-limited' ? Number(rec.feed.backoffUntil) || 0 : 0;
    // verify r1 F3: agents together never take the owner's press — one press's pages of the endpoint's minute stay the owner's
    const agentReserve = sd && by === 'agent' ? sd.pagesPerPress : 0;
    const reads = by === 'agent' ? (scope === SR.MEMO_ALL ? [SR.MEMO_ALL] : [SR.MEMO_ALL, scope]) : Array.isArray(memoScopes) && memoScopes.length ? memoScopes : [scope];
    if (e && again && !pageToken) memoKeep(rec, SR.searchMemo(memoOf(rec), { op: 'clear', scopes: reads, query }).state, true);
    // B-5b32: an ask (a press, the scroll's next page, an agent's --full) is answered only inside the page's life; the
    // dialog's LOOK (`peek`: it never asks) reads an older page with its true age
    const mq = e && !(again && !pageToken) ? SR.searchMemo(memoOf(rec), { op: 'get', scopes: reads, query, page: pageToken, now: t, look: !!peek && !pageToken }) : null;
    if (mq) memoKeep(rec, mq.state);
    const kept = mq && mq.answer;
    const v = SR.fullSearchVerdict({
      declared: !!(sd && e), scopeHeld: !sd || !sd.scope || held.includes(sd.scope), now: t,
      memo: !!kept, peek: !!peek && !pageToken,
      backoffUntil: Math.max(e ? Number(e.searchBackoffUntil) || 0 : 0, feedWait),
      inflight: !!(e && e.searchFlights.has(fkey)), floorMs: by === 'agent' ? SR.AGENT_FLOOR_MS : SR.OWNER_FLOOR_MS,
      // verify r1 F4: the 2 s floor is a PRESS's (a held Enter key = one ask); the scroll's next page (a token, one request)
      // is bounded by the one flight, the endpoint's minute and the budget — floored, a scroll inside 2 s was refused
      lastAt: e ? (by === 'agent' ? e.searchAgentAt.get(agentKey) || 0 : pageToken ? 0 : e.searchOwnerAt || 0) : 0,
      shareRefused: !!share, shareRetrySec: share ? share.retryAfterSec : 0,
      minuteLeft: sd ? sd.perMin - minute.n - agentReserve : 0, minuteResetAt: minute.calls.length ? minute.calls[0] + 60e3 : t + 60e3,
      budgetLeft: w ? Math.floor((b.limit - w.spent) / ((sd && sd.cost) || 1)) : 0, budgetResetAt: w ? w.at + 60e3 : t + 60e3,
      pages: pageToken || by === 'agent' ? 1 : sd ? sd.pagesPerPress : 1,
    });
    // lane channels-search-says-hidden: WHERE the merge's stored hits were (`[[convId, n]…]`) — the agent's `--full` asks
    // whether one is in a conversation it may not read (existence only; the owner's dialog never reads it)
    const storedIn = new Map();
    const storedTally = (cid, vid, at, m) => { const yes = storedHit(rec.id, cid, vid, at, m); if (yes) storedIn.set(String(cid), (storedIn.get(String(cid)) || 0) + 1); return yes; };
    if (v.act === 'memo') {
      // a snapshot: a hit the local copy has since stored is dropped (it is in section one), nothing else re-asked
      const om = { oldest: new Map(), older: 0, unknown: 0 };
      const mg = SR.mergeVendorHits(kept.hits, { stored: (cid, vid, at) => storedTally(cid, vid, at, om) });
      const own = kept.scope === scope && !kept.derived;   // a page token belongs to the searcher who asked
      return { ok: true, sd, hits: mg.hits, next: own ? kept.next : null, stored: mg.stored, repeated: mg.repeated, pages: 0, memo: { askedAt: kept.askedAt, ageMs: kept.ageMs, lifeMs: kept.lifeMs, ...(kept.past ? { past: true } : {}), by: kept.by }, storedIn: [...storedIn], unshown: kept.unshown || [] };
    }
    if (v.act === 'unasked') return { ok: true, sd, hits: [], next: null, stored: 0, repeated: 0, pages: 0, unasked: true };
    if (v.act !== 'ask') {
      const sec = Math.max(1, Math.ceil(v.retryAfterMs / 1000));
      const words = {
        'not-supported': `this channel offers no search of its own (${rec.label || rec.id}) — the saved copy is all there is`,
        'needs-scope': `this account's sign-in does not hold ${(sd && sd.scope) || 'the search scope'} — Re-authorize it to search the vendor's history`,
        backoff: `the vendor is limiting its search for this account — try again in ${sec} s`,
        'search-floor': `this account's own search was asked a moment ago — try again in ${sec} s`,
        'search-minute': `this account's full searches used this minute's ${sd ? sd.perMin - agentReserve : 0} pages${agentReserve ? ' (one press is kept for the user)' : ''} — try again in ${sec} s`,
        'vendor-budget': share ? share.error : `this account's vendor budget for this minute (${b.limit}) is spent — try again in ${sec} s`,
      };
      return { ok: false, code: v.code, error: words[v.code] || v.code, ...(v.retryAfterMs ? { retryAfterSec: sec } : {}) };
    }
    if (by === 'agent') { e.searchAgentAt.set(agentKey, t); if (e.searchAgentAt.size > 500) e.searchAgentAt.delete(e.searchAgentAt.keys().next().value); }
    else e.searchOwnerAt = t;
    e.searchFlights.add(fkey);
    const prevBy = e.chargeBy; e.chargeBy = by === 'agent' ? 'agent' : 'owner';
    const hits = [], facts = [], unshown = new Map();
    let next = pageToken, pages = 0, failure = null, answeredAt = 0;   // B-5b32: answeredAt = when the account's first page landed
    // design 010 S6 (lane channels-followups): two HINTS for an adapter that reads each hit's details one request at a
    // time (Gmail's metadata read): what the local copy already holds (its stored instant — section one shows it, no
    // read) and, for an agent, which conversations it may be shown (`shows` — none ⇒ no read: neither its units nor its
    // count spent). An adapter answering a page in one request ignores both; the merge and the reach judge decide anyway.
    const storedAt = (cid, vid) => { if (!store.index.has(`${rec.id}/${cid}`)) return 0; let r0 = null; try { r0 = store.findRecord(rec.id, String(cid), String(vid)); } catch (err) { if (!(err && err.code === 'ECHANGED')) throw err; } return r0 ? Number(r0.at) || 0 : 0; };   // r7290 (3)(a): a hint — an unread log hints «not stored» (the merge and the reach judge anyway)
    try {
      do {
        if (pages > 0 && (!affordable(rec, e) || Feed.pagesLeft(e.searchCalls, now(), sd.perMin) <= 0)) break;
        e.searchCalls = Feed.minuteAt(e.searchCalls, now()).calls.concat([now()]);
        const page = await vendor(rec, e, () => e.adapter.search({ query, pageToken: next, storedAt, shows }));
        pages++;
        if (pages === 1) answeredAt = now();   // B-5b32: the life counts from the account's answer, not the press
        if (outlived(rec, e)) throw new ChannelError('account-changed', 'the account changed while the vendor searched — nothing was kept', { retryable: true });
        hits.push(...page.hits);
        if (page.facts) facts.push(page.facts);
        for (const [cid, n] of SR.unshownOf(page.unshown)) unshown.set(cid, (unshown.get(cid) || 0) + n);   // lane channels-search-says-hidden
        next = page.next;
      } while (next && pages < v.pages);
    } catch (err) {
      const code = err instanceof ChannelError ? err.code : 'vendor-error';
      if (code === 'rate-limited') {
        const until = now() + Math.max(5, Number(err.detail && err.detail.retryAfterSec) || 60) * 1000;
        e.searchBackoffUntil = Math.max(Number(e.searchBackoffUntil) || 0, until);
        if (feedDecl(rec)) await store.adapters.update(() => { const f = feedRow(rec); if (!(Number(f.backoffUntil) >= until)) { f.backoffUntil = until; f.backoffWhy = 'rate-limited'; } }, { paced: true }).catch(() => {});
        failure = { ok: false, code: 'backoff', error: `the vendor is limiting its search for this account — try again in ${Math.ceil((until - now()) / 1000)} s`, retryAfterSec: Math.max(1, Math.ceil((until - now()) / 1000)) };
      } else if (code === 'forbidden') failure = { ok: false, code: 'needs-scope', error: `the vendor refused this account's search (${String((err && err.message) || err).slice(0, 200)}) — Re-authorize it` };
      else failure = { ok: false, code: code === 'account-changed' ? 'account-changed' : 'vendor-failed', error: `the vendor's search did not answer: ${String((err && err.message) || err).slice(0, 200)}` };
    } finally { e.chargeBy = prevBy; e.searchFlights.delete(fkey); }
    if (failure && !pages) return failure;
    const memo = { oldest: new Map(), older: 0, unknown: 0 };
    const mg = SR.mergeVendorHits(hits, { stored: (cid, vid, at) => storedTally(cid, vid, at, memo) });
    const sum = (k) => facts.reduce((a, f) => a + (Number(f[k]) || 0), 0);
    measureFullSearch(rec, { pages, hits: hits.length, older: memo.older, unknown: memo.unknown, shape: (facts.find((f) => f.shape && f.shape.form !== 'absent') || {}).shape || null, cjk: SR.isCjk(query), of: sum('of'), holding: sum('holding') });
    if (!failure && !outlived(rec, e)) memoKeep(rec, SR.searchMemo(memoOf(rec), { op: 'put', scope, query, page: pageToken, now: answeredAt || t, hits: mg.hits, next: next || null, by, covers: !!covers, unshown: [...unshown] }).state, true);
    return { ok: true, sd, hits: mg.hits, next: failure ? null : next || null, stored: mg.stored, repeated: mg.repeated, pages, storedIn: [...storedIn], unshown: [...unshown], ...(failure ? { partial: failure.code } : {}) };
  }
  /** THE OWNER'S FULL SEARCH (GET /api/channels/search/full): a press (no token: ≤ pagesPerPress pages) or the scroll's
   *  next page (its token: one). Each hit: the conversation's NAME from the index (an unknown one: `known:false`, no
   *  name — the client words it), the author's name only where the owner named them (never an id), the instant, the
   *  vendor's snippet (THE reader's), the chip's fact (never stored). */
  async function searchVendor(adapterId, q, { pageToken = null, again = false, peek = false, memo = null, convId = null } = {}) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return { ok: false, code: 'not-found', error: `no such account '${adapterId}'` };
    const query = String(q || '').trim();
    if (query.length < 2) return { ok: false, code: 'bad-request', error: 'a search needs at least 2 characters' };
    if (query.length > SR.QUERY_MAX) return { ok: false, code: 'bad-request', error: `a search is at most ${SR.QUERY_MAX} characters` };
    const tok = pageToken === null || pageToken === undefined || pageToken === '' ? null : String(pageToken);
    if (tok && (tok.length > 2048 || /[\u0000-\u001f]/.test(tok))) return { ok: false, code: 'bad-request', error: 'a malformed page token' };
    // lane search-card-open (.233): the dialog opened from an agent's search row names that search's scope (`memo` — read
    // first, exact) and its conversation (`convId` — what any searcher found for it); the owner's own 'all' between
    const cid = convId === null || convId === undefined || convId === '' ? null : String(convId).slice(0, 512);
    const memoScopes = [...new Set([...(SR.isMemoScope(memo) ? [memo] : []), SR.MEMO_ALL, ...(cid ? [SR.memoConv(cid)] : [])])];
    const r = await vendorSearch(rec, query, { pageToken: tok, by: 'owner', again: !!again && !tok, peek: !!peek && !again && !tok, memoScopes });
    if (!r.ok) return r;
    const liveIx = store.index.live();
    const sc = registry.capsOf(rec.kind);
    const hits = r.hits.map((h) => {
      const key = `${rec.id}/${h.convId}`;
      const en = liveIx[key];
      const alias = h.fromId ? peerName(aliasOf(rec.id, h.fromId), 80) : null;
      return { key, convId: h.convId, vendorId: h.vendorId, at: h.at, known: !!en, title: en ? titleOf(sc, en.title) || null : null, author: alias ? { name: alias } : null, snippet: h.snippet, threadKey: h.threadKey };
    });
    return { ok: true, hits, next: r.next, stored: r.stored, pages: r.pages, match: r.sd.match, adds: r.sd.adds, context: r.sd.context || null, ...(r.partial ? { partial: r.partial } : {}), ...(r.memo ? { memo: r.memo } : {}), ...(r.unasked ? { unasked: true } : {}) };
  }
  /** A HIT IN CONTEXT for the owner (GET /api/channels/:adapterId/:convId/around): ONE `around` read (the adapter's
   *  two requests), charged to the owner under the minute budget, one flight per hit; the records drawn by the window's
   *  view — and NOTHING stored, appended, counted unread, broadcast or stamped (F8; V5 / V8). */
  const aroundFlights = new Map();
  async function aroundFor(adapterId, convId, { vendorId = null, at = null, by = 'owner' } = {}) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec || rec.enabled === false) return { ok: false, code: 'not-found', error: 'No such account' };
    const sd = searchRowOf(registry.capsOf(rec.kind));
    if (!sd || !sd.context) return { ok: false, code: 'not-supported', error: 'this channel cannot read a found message in context' };
    const cid = String(convId || ''), vid = vendorId === null || vendorId === undefined ? '' : String(vendorId);
    const ok = (x) => x && x.length <= 512 && !/[\u0000-\u001f\u007f]/.test(x);
    if (!ok(cid) || !ok(vid) || !(Number(at) > 0)) return { ok: false, code: 'bad-request', error: 'a found message is named by its conversation, its id and its instant' };
    const e = adapterFor(rec);
    const fk = `${rec.id}/${cid}/${vid}`;
    let flight = aroundFlights.get(fk);
    if (!flight) {
      if (!affordable(rec, e)) return budgetRefusal(rec, e);
      flight = (async () => {
        const prevBy = e.chargeBy; e.chargeBy = by === 'agent' ? 'agent' : 'owner';
        try { return await vendor(rec, e, () => e.adapter.around(cid, { vendorId: vid, at: Number(at) })); }
        finally { e.chargeBy = prevBy; }
      })();
      aroundFlights.set(fk, flight);
    }
    let r;
    try { r = await flight; }
    catch (err) { return { ok: false, code: err instanceof ChannelError ? err.code : 'vendor-error', error: String((err && err.message) || err).slice(0, 300) }; }
    finally { if (aroundFlights.get(fk) === flight) aroundFlights.delete(fk); }
    if (r.facts) measureFullSearch(rec, { around: r.facts });
    if (!outlived(rec, e)) noteShownOutside(rec.id, cid, r.records);   // B-5f20: what it showed with a file can be fetched
    const en = store.index.live()[`${rec.id}/${cid}`];
    return { ok: true, rec, records: r.records, known: !!en, title: en ? titleOf(registry.capsOf(rec.kind), en.title) || null : null, vendorId: vid };
  }
  async function aroundOwner(adapterId, convId, opts = {}) {
    const r = await aroundFor(adapterId, convId, { ...opts, by: 'owner' });
    if (!r.ok) return r;
    return { ok: true, records: withView(r.rec, r.records, { convId: String(convId) }), known: r.known, title: r.title, vendorId: r.vendorId, stored: false };
  }

  /** ONE convCaps LOOKUP PER CONVERSATION IN FLIGHT (verify r3, MONEY — r1's held LOW): every caller that found the
   *  cached verdict unknown or stale (a window's reaction trickle, react / unreact, a draft, a watch on open) asked the
   *  vendor itself — 20 concurrent reaction refreshes on a stale conversation = 20 chat lookups (measured, r1b-money).
   *  A caller now JOINS the lookup in flight for that conversation. `join:false` (approve's unconditional re-resolution:
   *  a proposal is decided on an answer asked AFTER the decision) starts its own — which the next callers join. */
  const convCapsFlights = new Map();   // `${adapterId}/${convId}` → the lookup in flight
  function refreshConvCaps(adapterId, convId, { join = true, owner = false, polite = false } = {}) {
    const k = `${adapterId}/${convId}`;
    const f = join ? convCapsFlights.get(k) : null;
    if (f) return f;
    const run = (async () => {
      const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
      if (!rec) return null;
      const e = adapterFor(rec);
      // lane gmail-reply-known: the account's OWN listing returned this row ⇒ `listed` (an adapter declaring
      // `convCapsFromListing` answers from held facts, no vendor call — so no back-off applies to it); a POLITE
      // caller's lookup (the window's open, the engine's own re-ask, an agent's propose) inside the account's vendor
      // back-off is refused by name, the OWNER's Retry exempt (as their refresh press is); the reaction / thread
      // offers keep their own back-off refusals; a refused lookup is WRITTEN into the row (named, retried) — never swallowed
      const en0 = store.index.peek(k);
      const listed = !!(en0 && en0.adapterId === adapterId && en0.listedAt && !en0.unlistedAt);
      if (polite && !owner && inBackoff(e) && !(listed && heldByListing(rec))) return convCapsFailed(rec, e, adapterId, convId, null, 'backoff');
      let cc;
      try { cc = await e.adapter.convCaps(convId, { listed }); } catch (err) { return convCapsFailed(rec, e, adapterId, convId, err); }
      // `create:false`: a conversation the vendor no longer lists may have been
      // removed from the index between the ask and the answer, and a cache entry
      // is not a reason to resurrect the row it describes.
      await store.index.update(() => { const en = store.index.entry(adapterId, convId, { create: false }); if (en) en.convCaps = cc; });
      clearConvCapsRetry(k);
      return cc;
    })();
    convCapsFlights.set(k, run);
    const done = () => { if (convCapsFlights.get(k) === run) convCapsFlights.delete(k); };
    run.then(done, done);
    return run;
  }

  /** A REFUSED SEND-ROW LOOKUP IS SAID AND RETRIED (lane gmail-reply-known, 2026-10-05 — a fleet user's old listed Gmail
   *  thread had no reply box: the lookup's 429 was swallowed and the foot kept "not known yet" for ever). The row
   *  gets `{read:'unknown', sendAs:[], why, detail, at, retryAt}` (why ∈ caps.CONV_CAPS_FAIL_WHYS) unless it holds a
   *  fresh RESOLVED verdict (a refusal at approve never erases a working reply box); the journal says it once per
   *  (conversation, why) per 5 min; at `retryAt` the engine asks again BY ITSELF — for an OPEN window only (the
   *  heartbeat's hot set, never a sweep over the index). Returns the failed row, so every caller reads a named why. */
  const convCapsRetry = new Map();   // key → the hot window's own re-ask timer (never the drain's)
  const convCapsSaid = new Map();    // `${key} ${why}` → when the journal last said it
  const CONV_CAPS_SAY_MS = 5 * 60e3;
  function heldByListing(rec) { try { return registry.get(rec.kind).convCapsFromListing === true; } catch { return false; } }
  function clearConvCapsRetry(k) { const tm = convCapsRetry.get(k); if (tm) { clearTimeout(tm); convCapsRetry.delete(k); } }
  async function convCapsFailed(rec, e, adapterId, convId, err, whyIn = null) {
    const k = `${adapterId}/${convId}`;
    const t = now();
    const code = whyIn || (err instanceof ChannelError ? err.code : 'vendor-error');
    const hint = err && err.detail ? Number(err.detail.retryAfterSec) : NaN;
    const hintMs = Number.isFinite(hint) && hint > 0 ? Math.min(RATE_RETRY_AFTER_MAX_MS, Math.max(1e3, Math.ceil(hint * 1000))) : 0;
    const why = code === 'backoff' ? 'backoff' : code === 'rate-limited' ? 'rate-limited' : code === 'vault-locked' ? 'vault-locked'   // r2: the sealed sign-in, LOCKED
      : code === 'auth-expired' ? (caps.authState(rec, t).state === 'unknown' ? 'not-connected' : 'auth-expired') : 'vendor-error';
    const retryAt = why === 'backoff' ? e.nextAt
      : why === 'rate-limited' ? t + (hintMs || (inBackoff(e) ? e.nextAt - t : RATE_BACKOFF_MS[RATE_BACKOFF_MS.length - 1] / 2))
        : why === 'vendor-error' ? t + (hintMs || 60e3) : null;   // a sign-in needs the owner — no timer
    const row = { read: 'unknown', sendAs: [], why, detail: code, at: t, retryAt };
    await store.index.update(() => {
      const en = store.index.entry(adapterId, convId, { create: false });
      if (en && caps.convCapsState(effectiveConvCaps(rec, en), t).read === 'unknown') en.convCaps = row;
    });
    const sk = `${k} ${why}`;
    if (t - (convCapsSaid.get(sk) || 0) >= CONV_CAPS_SAY_MS) {
      convCapsSaid.set(sk, t);
      if (convCapsSaid.size > 500) convCapsSaid.delete(convCapsSaid.keys().next().value);
      log.warn(`[channels] ${k}: send row not resolved (${why}${retryAt ? `, retry ${new Date(retryAt).toISOString().slice(11, 16)}Z` : ''})`);
    }
    clearConvCapsRetry(k);
    if (retryAt && !stopped) {
      const tm = setTimeout(() => {
        convCapsRetry.delete(k);
        if (stopped || !isWatched(k)) return;   // the window closed: its next open asks
        refreshConvCaps(adapterId, convId, { polite: true }).then(() => notify([k]), (er) => log.warn(`[channels] ${k}: send row re-ask failed: ${(er && er.message) || er}`));
      }, Math.max(250, retryAt - t));
      if (tm.unref) tm.unref();
      convCapsRetry.set(k, tm);
    }
    return row;
  }
  /** THE OWNER'S Retry on the foot: exempt from the account's back-off (as their refresh press is), one flight per
   *  conversation (joins one in flight). */
  async function retryConvCaps(adapterId, convId) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec || !known(adapterId, convId)) return { ok: false, code: 'not-found', error: 'No such conversation' };
    const k = `${adapterId}/${convId}`;
    if (rec.enabled !== false) await refreshConvCaps(adapterId, convId, { owner: true, polite: true });
    notify([k]);
    return { ok: true, convCaps: caps.convCapsState(effectiveConvCaps(rec, store.index.peek(k)), now()) };
  }
  /** The account answered again (a pass went through): the OPEN windows whose send row was refused ask again now. */
  function retryHotConvCaps(rec) {
    const t = now();
    for (const [k, exp] of watching) {
      if (exp <= t || !k.startsWith(`${rec.id}/`)) continue;
      const cc = (store.index.peek(k) || {}).convCaps;
      if (!cc || cc.read !== 'unknown' || !caps.CONV_CAPS_FAIL_WHYS.includes(cc.why)) continue;
      refreshConvCaps(rec.id, k.slice(rec.id.length + 1), { polite: true }).then(() => notify([k]), (er) => log.warn(`[channels] ${k}: send row re-ask failed: ${(er && er.message) || er}`));
    }
  }

  /**
   * MARK READ. Two things here are load-bearing (r2), and together they are
   * what breaks a self-feeding loop between this engine and an open window:
   *
   * 1. THE DEFAULT INSTANT IS THE NEWEST RECORD'S, NOT `now()`. "Read" means
   *    "I have seen everything this conversation holds", and a vendor is free
   *    to stamp a record ahead of our clock (the fake adapter spreads a day
   *    over the whole current UTC day, so future-dated records are ALWAYS
   *    present; a real vendor's clock skew does the same thing). With `now()`
   *    those records stay unread for ever, so `unread` never reaches 0 and
   *    nothing that watches `unread` can ever settle. Taking the newest record
   *    is also strictly MORE honest than `now()` in the other direction: a
   *    record that arrives between the newest one and this instant stays
   *    unread instead of being silently marked read.
   *
   *    AND IT REALLY IS THE NEWEST RECORD'S (r3). The r2 spelling was
   *    `Math.max(now(), newest.at)` — right for the fake adapter, whose
   *    records are always future-dated, and `now()` for every adapter whose
   *    records are stamped in the PAST, i.e. every real one. There a message
   *    stamped before the mark but fetched after it (the routine shape: the
   *    poll interval is 30-300 s) was SILENTLY MARKED READ and never badged,
   *    and `changed` was true on every call, so rule 2 below was structurally
   *    inert. The suite could not tell the two rules apart because its fixture
   *    ASSERTED it was future-dated. With no record at all the mark is left
   *    where it was — there is nothing to have seen.
   *
   * 2. A NO-OP DOES NOT BROADCAST. Every broadcast recomputes the digest
   *    (which deep-clones the index), re-renders every panel and re-reads
   *    every open window's tail. Notifying when nothing moved turned one open
   *    window into ~500 requests a second, for ever, with the user touching
   *    nothing — and each cycle rewrote `readAt`, destroying the mark it was
   *    supposed to set. The cache-invalidation law is one DIRTY signal, one
   *    computation; an unchanged value is not a dirty signal.
   */
  async function markRead(adapterId, convId, at = null) {
    if (!known(adapterId, convId)) return false;
    let changed = false, found = false;
    await store.index.update(() => {
      const en = store.index.entry(adapterId, convId, { create: false });
      if (!en) return;
      found = true;
      const newest = store.readTail(adapterId, convId, { limit: 1 })[0];
      const stamp = Number.isFinite(at) ? at : (newest ? (Number(newest.at) || 0) : (en.readAt || 0));
      const unread = unreadSince(adapterId, convId, stamp);
      changed = en.readAt !== stamp || en.unread !== unread;
      en.readAt = stamp;
      en.unread = unread;
    }, { durable: true });
    if (!found) return false;
    // B-f32b: the KEY — a bare id makes notify scan every key of the index (50 274 at userW's)
    if (changed) notify([`${adapterId}/${convId}`]);
    return true;
  }

  /** `beforeId` is the OTHER half of the page boundary — see the store's
   *  `(at, vendorId)` total order. Dropping it here would put the loss back.
   *  ONLY a conversation this engine KNOWS (an adapter record + the index row —
   *  the gate `loadOlder` / `readFor` / `attachment` already have): null for
   *  anything else, never a raw read of a store log by path. Verify r1 of
   *  "Clear content…": the agent-group log (`groups/<gid>`) is the store's too,
   *  and this reader served its ORIGINAL lines to `GET /api/channels/groups/
   *  <gid>/messages` after a clear — the groups engine's own read folds the
   *  clears, this one knew nothing of them. */
  function messages(adapterId, convId, { before = null, beforeId = null, limit = 50 } = {}) {
    // row B-5ab4 unit 2b cure (主开发 r6814 MUST 1): a page BEFORE a boundary is read off the loop (messagesAsync, the route's) — this
    // synchronous form serves the newest page only (a bounded read: `limit` records from the end)
    if (before !== null && before !== undefined) throw Object.assign(new Error('a page before a boundary is read off the loop — messagesAsync'), { code: 'EPAGEASYNC' });
    if (!known(adapterId, convId)) return null;
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId) || null;
    // lane channel-threads: the READ SHAPE — each record's place + reactions (§3.5)
    return withView(rec, store.readTail(adapterId, convId, { before, beforeId, limit }), { convId });
  }
  /** row B-5ab4 unit 2b cure (主开发 r6814 MUST 1, law D2): THE WINDOW's PAGE OFF THE LOOP — the route's reader (GET …/messages,
   *  `before` / `beforeId` the store's `(at, vendorId)` boundary). The same gate and read shape as `messages`; the log read by
   *  pageBefore (the store's readTailAsync), so a page near the head of a log kept for good never holds the loop. */
  async function messagesAsync(adapterId, convId, { before = null, beforeId = null, limit = 50 } = {}) {
    if (!known(adapterId, convId)) return null;   // messagesAsync's gate — the same as messages' (row B-5ab4 unit 2b cure)
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId) || null;
    const pg = await pageBefore(adapterId, convId, { before, beforeId, limit });
    if (pg.failed) return { ok: false, code: 'page-unreadable', error: pg.error };   // the chain's follow (r6836 (2)): the route says it by name
    return withView(rec, pg.records, { convId });
  }

  // ── failures SPOKEN and RETRACTED by the same producer (fence 8) ─────────
  /** What the user can DO about a code — the item's detail must say. */
  function remedyFor(rec, code) {
    const mod = registry.vendor(rec.kind);
    // r4: an account's OAuth client lives ON the account (never an Integrations card)
    const perAccount = !!(mod && rowOf(mod) && rowOf(mod).bindsPerAccount);
    switch (code) {
      case 'auth-expired': return `Re-authorize ${rec.label || rec.id} from the Channels panel (rail → Channels → ${rec.label || rec.id} → Re-authorize).${perAccount ? ' If its OAuth client was withdrawn, pick another one in the same dialog — switching the client is a re-authorization.' : ''}`;
      case 'vault-locked': return 'The vault is locked — this account\'s sign-in opens after the owner unlocks the vault on this instance\'s page; the owner has already been told (For you names what is waiting on it) — an agent never asks for the password. Nothing needs re-authorizing.';   // lane vault-e2e-password-fix-r2
      case 'rate-limited': return `The vendor is limiting how fast this account may read. VibeSpace paces its calls per second and per minute (Settings → Channels) and retries after a short wait — the vendor's own Retry-After when it sends one, else 5 s doubling to 60 s — never a 15-minute park. If this persists, lower the per-second setting, or check other clients reading the same account.`;
      case 'forbidden': return 'The vendor refuses this account access to these conversations. Check the app\'s granted scopes and the account\'s membership in them.';
      case 'transport': return 'The vendor could not be reached from this machine. Check egress / DNS; the loop retries with backoff.';
      default: return 'See the adapter row in the Channels panel; the loop retries with backoff.';
    }
  }
  /** verify r6: THE OWNER IS TOLD when a sign-in the vendor answered could not reach the disk. The store's write mutates
   *  the live record BEFORE the file write (the process keeps using the vendor's token; the disk lags until the next
   *  successful adapters write), so the ONE thing nothing on disk can know is what a restart before that means — under
   *  Lark's rotation the disk holds a RETIRED token and the next boot's refresh is `invalid_grant`. ONE open item per
   *  account, in memory (the store is what failed), retracted by the next write that lands (a token write, a passing pass —
   *  channel-store-off-loop cure r1: a pass's paced update waits for `store.adapters.landed()`, never its own resolve). */
  const unsavedItems = new Map();   // rec.id -> {id, text}
  function speakUnsaved(rec, err) {
    const why = String((err && err.message) || err || 'write refused').slice(0, 200);
    log.error(`[channels] ${rec.id}: the sign-in could not be saved to disk (${why}) — the process keeps using it; a restart before the disk is writable again needs a re-authorize`);
    if (!userTodos || typeof userTodos.add !== 'function' || unsavedItems.has(rec.id)) return;
    const label = rec.label || rec.id;
    const text = `Channel ${label}: its refreshed sign-in could not be saved to disk (${why})`;
    try {
      const item = userTodos.add(INBOX_KEY, {
        origin: 'channels', // B-328d
        text,
        detail: `Adapter: ${label} (${rec.kind})\nThe vendor answered a refreshed sign-in and VibeSpace keeps using it, but data/channels/adapters.json could not be written: ${why}\n\nIt is written again with the next change. If VibeSpace restarts before a write succeeds, the disk still holds the previous sign-in — re-authorize ${label} then.\n\nThis item is retracted automatically once a write lands.`,
        urgency: 'high', by: 'agent', sessionName: 'Channels',
        i18n: { text: { key: i18nKey('Channel {label}: its refreshed sign-in could not be saved to disk ({error})'), params: { label, error: why } }, source: INBOX_SOURCE },
      });
      if (item && item.id) unsavedItems.set(rec.id, { id: item.id, text });
    } catch (e) { log.warn(`[channels] ${rec.id}: could not file the unsaved sign-in in the inbox: ${(e && e.message) || e}`); }
  }
  function retractUnsaved(rec) {
    const it0 = unsavedItems.get(rec.id);
    if (!it0) return;
    unsavedItems.delete(rec.id);
    if (!userTodos || typeof userTodos.get !== 'function') return;
    try {
      const it = userTodos.get(it0.id);
      if (it && it.status === 'open' && it.sessionKey === INBOX_KEY && it.text === it0.text) { userTodos.setStatus(it0.id, 'done', RESOLVED_BY); log.log(`[channels] ${rec.id}: the sign-in reached the disk — retracted the inbox item`); }
    } catch (e) { log.warn(`[channels] ${rec.id}: could not retract the unsaved-sign-in item: ${(e && e.message) || e}`); }
  }
  async function speakFailure(rec, code, err, n = FAILURES_BEFORE_LOUD) {
    if (!userTodos || typeof userTodos.add !== 'function') return;
    if (rec.signinDead) return;   // lane channel-reauth-visible: while the sign-in is dead ITS item is the account's one item
    // ONE OPEN ITEM PER ACCOUNT (lane R5 verify r2): the two ladders — the rate
    // one (loud at RATE_STRIKES_LOUD) and the failure one (loud at
    // FAILURES_BEFORE_LOUD) — are independent, so a transport failure after a
    // rate item (or the reverse) filed a SECOND item while `rec.failureItem`
    // could remember only one: the first outlived the recovery, open forever,
    // its own detail promising a retraction. The standing item is retracted as
    // SUPERSEDED before this one is filed; the first good pass retracts this one.
    if (rec.failureItem) await retractFailure(rec, 'superseded');
    if (code === 'disk-full') return speakDiskFull(rec, err);   // the chain's follow (r6836 (3)): a full disk is said as a full disk
    const text = `Channel ${rec.label || rec.id}: ${n} consecutive failed passes (${code})`;
    const vendorWords = String((err && err.message) || err || '').slice(0, 600);
    try {
      const item = userTodos.add(INBOX_KEY, {
        origin: 'channels', // B-328d
        text,
        detail: `Adapter: ${rec.label || rec.id} (${rec.kind})\nFailure: ${code}\nVendor said: ${vendorWords}\n\nWhat to do: ${remedyFor(rec, code)}\n\nThis item is retracted automatically by the channels engine when a pass succeeds again.`,
        urgency: code === 'auth-expired' ? 'high' : 'normal',
        by: 'agent', sessionName: 'Channels',
        // the headline as structure; the detail keeps the vendor's verbatim and the remedy
        i18n: { text: { key: i18nKey('Channel {label}: {n} consecutive failed passes ({code})'), params: { label: rec.label || rec.id, n, code } }, source: INBOX_SOURCE },
      });
      if (item && item.id) await store.adapters.update(() => { rec.failureItem = { id: item.id, text, code, at: now() }; });
    } catch (e) { log.warn(`[channels] ${rec.id}: could not file the failure in the inbox: ${(e && e.message) || e}`); }
  }
  /** the chain's follow (主开发 r6836 (3), design D5): A FULL DISK IS SAID AS A FULL DISK — the failure ladder's item for passes that
   *  could not store what they fetched for want of room: it names THIS COMPUTER's disk (never «vendor error»), says that nothing was
   *  deleted and that fetching waits, and points at the setting; its words in three languages (the i18n lines). Retracted by the first
   *  pass that lands, as every failure item (`rec.failureItem`). */
  async function speakDiskFull(rec, err) {
    const label = rec.label || rec.id;
    const HEAD = i18nKey('Channel {label}: this computer\'s disk is full — no message was deleted; fetching waits until there is room');
    const LINES = [
      i18nKey('Free space on this computer\'s disk: VibeSpace keeps channel messages in the channels folder of its data folder, and with «Every message» they only grow.'),
      i18nKey('Or choose «The last 90 days or 5,000 per conversation» under Settings → Channels → Keep channel messages: older messages are then removed, and are not restored.'),
      i18nKey('Fetching tries again by itself; this item goes away when a pass lands.'),
    ];
    const text = HEAD.replace('{label}', () => label);   // a function: a label holding $& or $' is taken as it is
    const sysWords = String((err && err.message) || err || '').slice(0, 300);
    try {
      const item = userTodos.add(INBOX_KEY, {
        origin: 'channels', text,
        detail: `${LINES.join('\n')}\n\nAdapter: ${label} (${rec.kind})\nThe system said: ${sysWords}`,
        urgency: 'high', by: 'agent', sessionName: 'Channels',
        i18n: { text: { key: HEAD, params: { label } }, detail: LINES.map((key) => ({ key })), source: INBOX_SOURCE },
      });
      if (item && item.id) await store.adapters.update(() => { rec.failureItem = { id: item.id, text, code: 'disk-full', at: now() }; });
    } catch (e) { log.warn(`[channels] ${rec.id}: could not file the full disk in the inbox: ${(e && e.message) || e}`); }
  }
  /** lane gmail-quota-share: the vendor refused this account's quota TWICE today, so its polling slowed itself
   *  (src/channel-budget.js) — ONE "For you" item per (account, day), retracted when the ceiling is back at the setting. */
  async function speakSlowed(rec, st) {
    if (!userTodos || typeof userTodos.add !== 'function') return;
    if (rec.budgetItem && rec.budgetItem.day === st.day) return;
    if (rec.budgetItem) await retractSlowed(rec, 'superseded');
    const vendor = String((registry.capsOf(rec.kind) || {}).vendorName || 'the vendor');
    const label = rec.label || rec.id;
    const text = `Channel ${label}: ${vendor} refused its quota twice today — polling slowed to ${st.ceiling} of ${st.setting} a minute`;
    try {
      const item = userTodos.add(INBOX_KEY, {
        origin: 'channels',
        text,
        detail: `Adapter: ${label} (${rec.kind})\nPolling now spends at most ${st.ceiling} of the ${st.setting} a minute its setting allows; every minute without a refusal raises it by a tenth of the setting.\n\nThe vendor meters this account's quota across EVERY app that polls it: if this account is also connected on another VibeSpace instance (or another app reads it), the two share one quota. Disconnecting it there, or lowering its budget setting on one of them, keeps both under the limit.\n\nThis item is retracted automatically by the channels engine when polling is back at the setting.`,
        urgency: 'normal',
        by: 'agent', sessionName: 'Channels',
        i18n: { text: { key: i18nKey('Channel {label}: {vendor} refused its quota twice today — polling slowed to {n} of {m} a minute'), params: { label, vendor, n: st.ceiling, m: st.setting } }, source: INBOX_SOURCE },
      });
      if (item && item.id) await store.adapters.update(() => { rec.budgetItem = { id: item.id, text, day: st.day, at: now() }; });
    } catch (e) { log.warn(`[channels] ${rec.id}: could not file the slowed-polling item: ${(e && e.message) || e}`); }
  }
  async function retractSlowed(rec, why = 'back at the setting') {
    if (!rec.budgetItem) return;
    const bi = rec.budgetItem;
    await store.adapters.update(() => { rec.budgetItem = null; });
    if (!userTodos || typeof userTodos.get !== 'function') return;
    try {
      const it = userTodos.get(bi.id);
      if (it && it.status === 'open' && it.sessionKey === INBOX_KEY && it.text === bi.text) { userTodos.setStatus(bi.id, 'done', RESOLVED_BY); log.log(`[channels] ${rec.id}: ${why} — retracted the slowed-polling item`); }
    } catch (e) { log.warn(`[channels] ${rec.id}: could not retract the slowed-polling item: ${(e && e.message) || e}`); }
  }
  /** lane channel-names-readable (userW, 2026-10-08: "Channels cannot find my conversation with" a colleague — the sign-in held
   *  no contact permission and only the boot log said so): THE NAMES FACT. The adapter's people warm-up answers whether
   *  this sign-in may read people's profiles (`unreadable: {why, missing}`) or read one (`ok`); the account KEEPS it
   *  (caps.namesVerdict, PURE — a write only when it changes) and it is said where the owner looks: the card's note line,
   *  ONE For-you item per sign-in (speakNames), the search's empty state, the agent's list / search line. */
  async function namesFact(rec, r) {
    try {
      const next = caps.namesVerdict(rec.namesReadable || null, r, now());
      if (next !== undefined) {
        await store.adapters.update(() => { if (next) rec.namesReadable = next; else delete rec.namesReadable; });
        notify([]);
      }
      if (rec.namesReadable && rec.namesReadable.ok === false) await speakNames(rec);
      else if (rec.namesItem) await retractNames(rec);
    } catch (err) { log.warn(`[channels] ${rec.id}: the names fact could not be kept: ${(err && err.message) || err}`); }
  }
  /** ONE "For you" item per (account, sign-in) — keyed by the instant the sign-in's scopes last changed
   *  (caps.credentialChangedAt): a pass never files again, a dismissal stands for that sign-in, a re-authorize that
   *  still lacks the permission files ONE new item, one that fixes it resolves the item (namesFact). */
  async function speakNames(rec) {
    if (!userTodos || typeof userTodos.add !== 'function') return;
    const signin = caps.credentialChangedAt(rec);
    if (rec.namesItem && rec.namesItem.signin === signin) return;
    if (rec.namesItem) await retractNames(rec, 'superseded');
    const label = rec.label || rec.id;
    const text = `Channel ${label}: people's names and pictures cannot be read — re-authorize to add the contact permission`;
    const missing = (rec.namesReadable && rec.namesReadable.missing) || [];
    try {
      const item = userTodos.add(INBOX_KEY, {
        origin: 'channels', kind: 'action',
        text,
        detail: `Adapter: ${label} (${rec.kind})\nThis sign-in holds none of the permissions that read people's profiles${missing.length ? ` (${missing.join(' / ')})` : ''}, so a conversation shows the vendor's name only and a search by a person's nickname or other name finds nothing.\n\nRe-authorize the account: its consent asks for the contact permission. This item is resolved automatically when a profile is read.`,
        urgency: 'normal', by: 'agent', sessionName: 'Channels',
        action: { type: 'channel-reauth', adapterId: rec.id },
        i18n: { text: { key: i18nKey("Channel {label}: people's names and pictures cannot be read — re-authorize to add the contact permission"), params: { label } }, source: INBOX_SOURCE },
      });
      if (item && item.id) await store.adapters.update(() => { rec.namesItem = { id: item.id, text, signin, at: now() }; });
    } catch (e) { log.warn(`[channels] ${rec.id}: could not file the names item: ${(e && e.message) || e}`); }
  }
  /** B-166e part 2 (1) — 主开发 2026-11-18 20:07Z: THE FLEET'S PRESETS CANNOT BE REFUSED, SO A CLIENT SWAP IS SAID. A company
   *  preset (key `cluster:…`) that names ANOTHER OAuth client leaves the accounts signed in under it on the old one — each keeps
   *  refreshing with its own minted client (B-166e) until the vendor deletes it. Per preset (integration row + key, named by its
   *  label): ONE For-you item «N account(s) still signed in with the old one», its door the Re-authorize of the first (by label).
   *  THE MEMO IS WHAT WAS SAID (the 2026-11-19 00:42Z ruling): `clientSwaps[row|key] = {to, named, itemId, sig}` on the adapters
   *  store — the client in force at the last check, the accounts named in an item for it, the item, the words last drawn; the
   *  rule is the PURE `clientSwapStep` (src/client-swap-step.js — its table: test-channels-gmail-shape ㉗ (1c)). Counted: enabled accounts with a
   *  live sign-in whose token names a client (a token minted before the B-166e rule names none). NOTHING is judged while the
   *  vault is locked; a preset with a sign-in the check cannot read, or a withdrawn preset, is left as it stands. Run at a
   *  presets reload / the vault's event, the boot, and every door that changes who is counted (a sign-in landing, a remove, an
   *  enable change, a disconnect, a rename, a dead sign-in set or cleared); one running, at most one queued. */
  let swapChain = Promise.resolve(), swapQueued = null;
  const blindSaid = new Set();   // presets whose unread sign-in was said in the journal (once, until it reads again)
  const fullSaid = new Set();    // presets whose item a FULL tray refused, said once an episode (it ends when an item is filed or a check has nothing to file)
  function clientSwapCheck() {
    // a burst coalesces: one check running, at most ONE queued (it reads the state after the running one)
    if (swapQueued) return swapQueued;
    const run = swapChain.then(() => { swapQueued = null; return clientSwapCheckNow(); });
    swapQueued = run;
    swapChain = run.catch(() => {});
    return run;
  }
  const CLIENT_SWAP_WORDS = i18nKey('{kind}: the company preset «{preset}» signs in with another client now — {n} account(s) still signed in with the old one; re-authorize each');
  const SWAP_DONE_WORDS = i18nKey('Closed: none of the accounts this notice counts is still on the old client — a disabled account or a dead sign-in is not counted.');   // the rule's close (nobody owed)
  const SWAP_STALE_WORDS = i18nKey('Closed: this notice is out of date — the preset names another client since, or no account is left under it.');   // a superseded item's close, and the sweep's (no memo holds it)
  // A REOPENED client-swap item is judged AT ONCE (the store says a reopen: verify-r6 W2) — one no memo holds closes again,
  // the rule's own is read by the rule — never left open with stale words until some later check
  const offSwapReopen = userTodos && typeof userTodos.onStatus === 'function' ? userTodos.onStatus((it, { status } = {}) => { if (status === 'open' && it && it.sessionKey === INBOX_KEY && it.i18n && it.i18n.text && it.i18n.text.key === CLIENT_SWAP_WORDS && !stopped) clientSwapCheck().catch((err) => log.warn(`[channels] client-swap check (a reopen) failed: ${(err && err.message) || err}`)); }) : null;
  const swapMemoOf = (x) => (x && typeof x === 'object' && typeof x.to === 'string' && x.to
    ? { to: x.to, named: Array.isArray(x.named) ? x.named.filter((id) => typeof id === 'string') : [], itemId: typeof x.itemId === 'string' && x.itemId ? x.itemId : null, sig: typeof x.sig === 'string' ? x.sig : '', stuck: typeof x.stuck === 'string' ? x.stuck : '' } : null);   // a hand-edited / older memo read strictly
  async function clientSwapCheckNow() {
    if (store.wallHeld('clientSwapCheck')) return;   // B-f276 wall: a held accounts file would close every open client-swap item as out of date
    if (stopped || !integrations || typeof integrations.resolveIntegration !== 'function' || vaultLocked()) return;
    const memos = (() => { const m = store.adapters.live().clientSwaps; return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; })();
    const keys = new Map();   // `${row}|${key}` → { key, to, kind, label, need: [rec], blind }
    for (const rec of adapterRecords().adapters) {
      const key = typeof rec.credentialKey === 'string' ? rec.credentialKey : '';
      if (!key.startsWith(CLUSTER_PREFIX)) continue;
      let mod = null; try { mod = registry.get(rec.kind); } catch { mod = null; }
      if (!mod || !mod.integration) continue;
      const mk = `${mod.integration}|${key}`;
      let k = keys.get(mk);
      if (!k) {
        let r = null; try { r = integrations.resolveIntegration(mod.integration, { credentialKey: key }); } catch { r = null; }
        const v = r && r.source === 'cluster' && r.values ? r.values : null;
        keys.set(mk, (k = { key, to: v && v.clientId ? String(v.clientId) : '', kind: mod.label || rec.kind, label: (r && r.clusterLabel) || '', need: [], blind: false }));
      }
      // COUNTED: an ENABLED account with a live sign-in (a dead one is said by its own item, a disabled one is not in use)
      if (!k.to || rec.enabled === false || rec.signinDead) continue;
      const rd = tokensFor(rec).read();
      if (!rd.token) { if (rd.why !== 'never-authenticated') k.blind = true; continue; }
      const minted = rd.token.client && typeof rd.token.client.id === 'string' ? rd.token.client.id : '';
      if (minted && minted !== k.to) k.need.push(rec);
    }
    // a preset whose LAST account left it (removed, moved to another key): its memo alone — nobody left to act, its item closes
    for (const [mk, raw] of Object.entries(memos)) {
      const m0 = swapMemoOf(raw);
      if (keys.has(mk) || !m0) continue;
      const integ = mk.slice(0, mk.indexOf('|')), key = mk.slice(mk.indexOf('|') + 1);
      let r = null; try { r = integrations.resolveIntegration(integ, { credentialKey: key }); } catch { r = null; }
      const v = r && r.source === 'cluster' && r.values ? r.values : null;
      keys.set(mk, { key, to: v && v.clientId ? String(v.clientId) : m0.to, kind: '', label: (r && r.clusterLabel) || '', need: [], blind: false, only: true });
    }
    const byLabel = new Map();
    for (const k of keys.values()) if (k.label) byLabel.set(k.label, (byLabel.get(k.label) || 0) + 1);
    for (const k of keys.values()) { const bare = k.key.slice(CLUSTER_PREFIX.length); k.preset = k.label ? (byLabel.get(k.label) > 1 ? `${k.label} (${bare})` : k.label) : bare; }
    const close = (id) => { try { const it = userTodos && id ? userTodos.get(id) : null; if (it && it.status === 'open' && it.sessionKey === INBOX_KEY) userTodos.setStatus(id, 'done', RESOLVED_BY); } catch { } };
    const isOpen = (id) => { try { const it = userTodos && id ? userTodos.get(id) : null; return !!(it && it.status === 'open' && it.sessionKey === INBOX_KEY); } catch { return false; } };
    // B-166e smalls (主开发 2026-11-19 03:35Z): an item this check CLOSES says WHY in one line FIRST — a person who reopened it
    // sees the reason it closed again, never a silent close. Its own lines stay after it (who was named; an earlier why is
    // dropped, never stacked); its words and door kept. A refused redraw is said in the journal and the item still closes.
    // → true when the why was drawn
    const SWAP_WHYS = new Set([SWAP_DONE_WORDS, SWAP_STALE_WORDS]);
    const closeWhy = (id, why) => {
      let drawn = false;
      try {
        const it = userTodos && id ? userTodos.get(id) : null;
        if (it && it.status === 'open' && it.sessionKey === INBOX_KEY && typeof userTodos.redrawItem === 'function' && it.i18n && it.i18n.text && it.action) {
          const rows = (Array.isArray(it.i18n.detail) ? it.i18n.detail : []).filter((l) => !(l && SWAP_WHYS.has(l.key)));
          const plain = String(it.detail || '').split('\n').filter((l) => l && !SWAP_WHYS.has(l)).join('\n');
          const r = userTodos.redrawItem((x) => x.id === id, { text: it.text, detail: plain ? `${why}\n${plain}` : why, i18n: { text: it.i18n.text, detail: [{ key: why, params: {} }, ...rows].slice(0, 12), source: it.i18n.source || INBOX_SOURCE }, action: it.action });
          drawn = !!(r && r.ok);
          if (!drawn) log.warn(`[channels] the client-swap item's closing words were refused (${(r && r.code) || 'refused'}) — it closes without them`);
        }
      } catch (e) { log.warn(`[channels] the client-swap item's closing words could not be drawn: ${(e && e.message) || e}`); }
      close(id);
      return drawn;
    };
    const next = { ...memos };
    let changed = false;
    for (const [mk, k] of keys) {
      // A PRESET THIS CHECK CANNOT FULLY READ is left as it stands — said ONCE in the journal while it lasts
      if (k.blind) { if (!blindSaid.has(mk)) { blindSaid.add(mk); log.warn(`[channels] ${k.key}: a sign-in under this preset cannot be read — its client-swap notice waits until every one reads`); } continue; }
      blindSaid.delete(mk);
      if (!k.to) { fullSaid.delete(mk); continue; }   // the preset withdrawn: as it stands (the accounts' own refresh says it); nothing to file
      const m = swapMemoOf(memos[mk]);
      try {
        k.need.sort((a, b) => String(a.label || a.id).localeCompare(String(b.label || b.id)) || (a.id < b.id ? -1 : 1));
        // THE RULE (a pure function — its table is in test-channels-gmail-shape ㉗ (1c)); the memo's `open` is the item's own state
        const step = clientSwapStep(m ? { to: m.to, named: m.named, open: isOpen(m.itemId) } : null, k.to, k.need.map((r) => r.id));
        let itemId = step.supersede || !m || m.to !== k.to ? null : m.itemId, sig = m && m.to === k.to ? m.sig : '', refused = false, stuck = m && m.to === k.to ? m.stuck : '';
        if (step.act !== 'file') fullSaid.delete(mk);   // nothing to file now: a later full tray is a new episode, said again
        if (step.act === 'file' || step.act === 'redraw') {
          const n = k.need.length, labels = k.need.map((r) => r.label || r.id).join(', ');
          const text = `${k.kind}: the company preset «${k.preset}» signs in with another client now — ${n} account(s) still signed in with the old one; re-authorize each`;
          const L1 = 'Its OAuth client is another one now. These accounts keep refreshing with the client they signed in with until the vendor deletes it: {labels}.';
          const L2 = 'Re-authorize opens the next one; this item resolves when none is left.';
          const detail = `${L1.replace('{labels}', labels)}\n${L2}`;
          const i18n = { text: { key: CLIENT_SWAP_WORDS, params: { kind: k.kind, preset: k.preset, n } }, detail: [{ key: i18nKey(L1), params: { labels } }, { key: i18nKey(L2), params: {} }], source: INBOX_SOURCE };
          const action = { type: 'channel-reauth', adapterId: k.need[0].id };
          const want = JSON.stringify([text, detail, action.adapterId]);
          if (step.act === 'file' && userTodos && typeof userTodos.add === 'function') {
            // filed FIRST (a full tray refuses it by name: the older item stays), then a superseded item closed
            const item = userTodos.add(INBOX_KEY, { origin: 'channels', kind: 'action', text, detail, urgency: 'normal', by: 'agent', sessionName: 'Channels', action, i18n, openCap: Math.max(20, 4 * (adapterRecords().adapters.length + 1)) });
            itemId = item && item.id ? item.id : null; sig = want; stuck = ''; fullSaid.delete(mk);
            log.log(`[channels] ${k.key}: the preset's client changed — ${n} account(s) to re-authorize, said`);
          } else if (step.act === 'redraw' && want !== sig && itemId && userTodos && typeof userTodos.redrawItem === 'function') {   // only when its words or its door moved
            if (want === stuck) refused = true;   // the tray refused these very words before: said once, never tried again until they change
            else {
              const r = userTodos.redrawItem((x) => x.id === itemId, { text, detail, i18n, action });
              if (r && r.ok) { sig = want; stuck = ''; }
              else { refused = true; stuck = want; log.warn(`[channels] ${k.key}: the tray refused to redraw the client-swap item (${(r && r.code) || 'refused'}) — said once; tried again when its words change`); }
            }
          }
        }
        if (step.act === 'file' && !itemId) continue;   // nothing was filed (no tray): nobody is named, the memo stands — the next check says it
        // the owed are NAMED only when an item showed them: a redraw refused (the item closed meanwhile) names nobody new
        const named = refused && m && m.to === k.to ? m.named : step.memo.named;
        if (step.supersede && m && m.itemId && m.itemId !== itemId) closeWhy(m.itemId, SWAP_STALE_WORDS);   // a superseded item says it is out of date
        if (step.act === 'close' && closeWhy(itemId, k.only ? SWAP_STALE_WORDS : SWAP_DONE_WORDS)) { sig = ''; stuck = ''; }   // no account left: out of date (never «none on the old client»); the why drawn ⇒ a reopen with someone owed is redrawn
        // a preset with NO account left whose item is closed: nothing to remember — its memo leaves the map
        if (k.only && !step.memo.open) { if (mk in next) { delete next[mk]; changed = true; } continue; }
        const after = { to: step.memo.to, named, itemId, sig, ...(stuck ? { stuck } : {}) };
        if (JSON.stringify(after) !== JSON.stringify(m ? { to: m.to, named: m.named, itemId: m.itemId, sig: m.sig, ...(m.stuck ? { stuck: m.stuck } : {}) } : null)) { next[mk] = after; changed = true; }
      } catch (e) {
        if (e && e.code === 'full') { if (!fullSaid.has(mk)) { fullSaid.add(mk); log.warn(`[channels] ${k.key}: the For-you tray is full — the client-swap item waits (said once, until an item is filed or nothing is owed)`); } }
        else log.warn(`[channels] ${k.key}: the client-swap notice could not be kept: ${(e && e.message) || e}`);
      }
    }
    // AN OPEN CLIENT-SWAP ITEM NO MEMO HOLDS (a person re-opened the closed item of a preset whose memo was pruned — its last
    // account removed or moved to another key; or a superseded one): closed again — the rule holds every item it still owns,
    // so one no memo holds says nothing true. The item is known by its own words' key, never by its action's type (§78: no
    // branch on a member id outside its owner)
    try {
      const held = new Set(Object.values(next).map((x) => x && x.itemId).filter(Boolean));
      const dead = userTodos && typeof userTodos.idsWhere === 'function' ? userTodos.idsWhere((i) => i && i.status === 'open' && i.sessionKey === INBOX_KEY && !held.has(i.id) && i.i18n && i.i18n.text && i.i18n.text.key === CLIENT_SWAP_WORDS) : [];
      for (const id of dead) closeWhy(id, SWAP_STALE_WORDS);
    } catch (e) { log.warn(`[channels] the client-swap sweep failed: ${(e && e.message) || e} — an item no memo holds stays open until the next check`); }
    if (changed && !stopped) {
      try { await store.adapters.update(() => { store.adapters.live().clientSwaps = next; }); }
      catch (e) { log.warn(`[channels] the client-swap memo was not written: ${(e && e.message) || e} — the next check reads the presets again`); }
    }
  }
  async function retractNames(rec, why = 'a profile was read') {
    if (!rec.namesItem) return;
    const ni = rec.namesItem;
    await store.adapters.update(() => { delete rec.namesItem; });
    if (!userTodos || typeof userTodos.get !== 'function') return;
    try {
      const it = userTodos.get(ni.id);
      if (it && it.status === 'open' && it.sessionKey === INBOX_KEY && it.text === ni.text) { userTodos.setStatus(ni.id, 'done', RESOLVED_BY); log.log(`[channels] ${rec.id}: ${why} — resolved the names item`); }
    } catch (e) { log.warn(`[channels] ${rec.id}: could not resolve the names item: ${(e && e.message) || e}`); }
  }
  /** lane channel-reauth-visible (the owner 2026-10-23: 「对于需要 reauth 的 channel 应该需要更明显的提示，在 inbox 或者 sidebar 高亮出来这里
   *  需要处理」; userW inc-mvl9qdru-dlew, B-f1bb — every Gmail account's refresh refused at 07:14 PT, the 3-strike items
   *  retracted as `superseded` and nothing standing; a revoked hub Lark behind a LOW vendor-error line for 7 h). A DEAD
   *  SIGN-IN IS ONE STANDING ITEM until the account works again: `rec.signinDead = {cause, since, item: {id, text}, at}` is
   *  kept ON THE RECORD (a restart, a vault lock, a supersede, a started consent never touch it) and the item is urgent
   *  (band 1 — the top of For you), worded «<login> (<the account's label>): sign-in expired — re-authorize (<cause>)», with the
   *  `channel-reauth` action (its Reconnect opens the account's Re-authorize dialog). A failing pass with nothing new says
   *  nothing again (no write, no reopen: the person's own dismissal stands); a NEW cause — or `reassert` (a consent that
   *  ended unfinished) — re-files the SAME item (same text ⇒ same id, its words updated, reopened). Retracted only by
   *  `retractSignin`: the first pass that went through, the account's removal, the owner's own disconnect. A consent that
   *  LANDED (lane lark-refresh-stall R5 → r2) is `landSignin`: «signed in — verifying» until its first request answers. */
  const SIGNIN_KEYS = Object.freeze({
    kc: i18nKey('{account} ({kind}): sign-in expired — re-authorize ({cause})'), k: i18nKey('{account} ({kind}): sign-in expired — re-authorize'),
    c: i18nKey('{account}: sign-in expired — re-authorize ({cause})'), n: i18nKey('{account}: sign-in expired — re-authorize'),
  });
  /** «<login> (<the account's label>)» — the person's words for WHICH account (several Gmail accounts share the label 'Gmail');
   *  an account that names no login is its label alone */
  const signinWho = (rec) => {
    const label = String(rec.label || rec.id);
    const user = rec.auth && typeof rec.auth.user === 'string' && rec.auth.user && !label.includes(rec.auth.user) ? rec.auth.user : '';
    return { account: user || label, kind: user ? label : '' };
  };
  async function speakSignin(rec, cause0, { reassert = false, vendorWords = '', heldMs = null, heldWhy = null } = {}) {
    const prev = rec.signinDead && typeof rec.signinDead === 'object' ? rec.signinDead : null;
    // lane lark-refresh-stall r2: a refusal while a LANDED sign-in verifies (its first request) is that new sign-in's — its
    // own cause, or that it was refused at its first request; `since` = the landing; said once (red ONCE, never a flap)
    const ver = !prev && rec.signinVerifying && typeof rec.signinVerifying === 'object' ? rec.signinVerifying : null;
    // a failure that names no cause keeps the one already known (Lark's stamped grant says only "refused" after 20064)
    const cause = caps.SIGNIN_CAUSES.includes(cause0) ? cause0 : ver ? 'refused-at-first-use' : prev && caps.SIGNIN_CAUSES.includes(prev.cause) ? prev.cause : null;
    // r3 (acceptance r2 C3): ONE VERDICT PER LANDING — a refusal in a pass that began under an EARLIER landing is that landing's
    // (said in the log); a newer sign-in landed since and is verified by its own first request — its row is not turned red by
    // a token it replaced, and `since` is never a stale landing
    const passLanding = ver && !reassert ? Number((live.get(rec.id) || {}).passLanding) || null : null;
    if (ver && passLanding && passLanding !== Number(ver.since)) {
      const was = passLanding === PASS_BEGAN_DEAD ? `a request of a pass that began under the dead sign-in (its bearer) was refused${caps.SIGNIN_CAUSES.includes(cause0) ? ` (${cause0})` : ''}` : `the sign-in that landed ${new Date(passLanding).toISOString()} was refused at its first request (${cause || 'refused'})`;
      log.warn(`[channels] ${rec.id}: ${was} — a newer sign-in landed ${new Date(Number(ver.since)).toISOString()} since; it is verified by its own first request`);
      return;
    }
    // lane lark-refresh-stall R2/R4: a `refresh-lost` carries the stall the lost answer waited through — the log line, the item
    // and the row name it; r2: and WHAT held the loop only when the hub's witness of that window named it (`heldWhy`)
    const stallMs = cause !== 'refresh-lost' ? null : Number(heldMs) > 0 ? Number(heldMs) : prev && prev.cause === cause && Number(prev.heldMs) > 0 ? Number(prev.heldMs) : null;
    const stallWhy = !stallMs ? null : caps.STALL_WITNESSES.includes(heldWhy) ? heldWhy : !(Number(heldMs) > 0) && prev && caps.STALL_WITNESSES.includes(prev.heldWhy) ? prev.heldWhy : null;
    const held = prev && prev.item && userTodos && typeof userTodos.get === 'function' ? userTodos.get(prev.item.id) : null;
    if (prev && !reassert && (prev.cause || null) === cause && (held ? !held.clearedAt : !userTodos)) return;   // nothing new: the item stands as it is
    const since = prev && Number(prev.since) ? Number(prev.since) : ver && Number(ver.since) ? Number(ver.since) : now();
    const stallSaid = stallMs ? `; the hub's loop was held ${Math.round(stallMs / 1000)} s while the refresh's answer waited${stallWhy === 'disk' ? ' — slow synchronous disk calls held it' : ''}` : '';
    if (ver) log.warn(`[channels] ${rec.id}: the new sign-in (landed ${new Date(since).toISOString()}) was refused at its first request (${cause}${stallSaid}) — a "For you" item asks the owner to re-authorize: ${String(vendorWords).slice(0, 300)}`);
    else if (!prev) log.warn(`[channels] ${rec.id}: the sign-in expired${cause ? ` (${cause}${stallSaid})` : ''} — a "For you" item asks the owner to re-authorize: ${String(vendorWords).slice(0, 300)}`);
    let item = prev && prev.item ? prev.item : ver && ver.item ? ver.item : null;
    if (userTodos && typeof userTodos.add === 'function') {
      const { account, kind } = signinWho(rec);
      const text = `${kind ? `${account} (${kind})` : account}: sign-in expired — re-authorize`;
      const causeWords = caps.signinCauseText(cause, { heldMs: stallMs, heldWhy: stallWhy });
      const causeLine = caps.signinCauseText(cause, { heldMs: stallMs, heldWhy: stallWhy, t: (key, params) => ({ key, ...(params ? { params } : {}) }) });   // the item's words as structure (a stall's length rides as a param)
      // r2: the store REFUSES a words shape it cannot keep by name (src/user-todos.js) — said in the log, and the item is
      // filed with its cause's plain sentence left out (never a «{minutes}» on the person's screen)
      const fileWith = (withCause) => {
        const key = SIGNIN_KEYS[(kind ? 'k' : '') + (cause && withCause ? 'c' : '') || 'n'];
        return userTodos.add(INBOX_KEY, {
          origin: 'channels', kind: 'action',
          text,
          detail: `Account: ${account}${kind ? ` (${kind})` : ''} — ${rec.id}\nSince: ${new Date(since).toISOString()}${causeWords ? `\nWhy: ${causeWords}` : ''}${vendorWords ? `\nVendor said: ${String(vendorWords).slice(0, 600)}` : ''}\n\nWhat to do: ${remedyFor(rec, 'auth-expired')} Re-authorizing keeps the account's options, access and history.\n\nNothing new arrives from this account until then. This item stays until a pass of the account goes through again — then it is retracted automatically.`,
          urgency: 'urgent', by: 'agent', sessionName: 'Channels',
          action: { type: 'channel-reauth', adapterId: rec.id, signin: 'expired' },
          // ONE open item per account row: the producer's own bound (the agents' cap of 20 is shared by every account's items under one key)
          openCap: Math.max(20, 4 * (adapterRecords().adapters.length + 1)),
          i18n: { text: { key: i18nKey(key), params: { account, ...(kind ? { kind } : {}), ...(cause && withCause ? { cause: causeLine } : {}) } }, source: INBOX_SOURCE },   // the cause: channel-caps signinCauseText's own key (+ its params)
        });
      };
      try {
        if (rec.failureItem) await retractFailure(rec, 'the dead sign-in item took over');   // ONE item per account: the ladder's goes
        let it;
        try { it = fileWith(true); }
        catch (e) {
          if (!(cause && /^i18n\./.test(String((e && e.message) || '')))) throw e;
          log.warn(`[channels] ${rec.id}: the For-you store refused the dead sign-in's cause words (${e.message}) — the item is filed without them`);
          it = fileWith(false);
        }
        if (it && it.id) item = { id: it.id, text };
      } catch (e) { log.warn(`[channels] ${rec.id}: could not file the dead sign-in in the inbox: ${(e && e.message) || e}`); }
    }
    await store.adapters.update(() => { rec.signinDead = { cause, since, item, at: now(), ...(stallMs ? { heldMs: stallMs } : {}), ...(stallWhy ? { heldWhy: stallWhy } : {}) }; delete rec.signinVerifying; });
    clientSwapCheck().catch(() => {});   // B-166e part 2: a dead sign-in is said by its own item — no longer counted on its preset's old client
    notify([], { full: false });   // the account views (the rail badge, the red line) carry it at once
  }
  /** lane lark-refresh-stall r2 (acceptance r1's R5 attack: a landing whose new token the vendor REFUSED went green at +1 ms
   *  and red at the forced pass's first request — the item done then re-filed, the cause lost, `since` reset, and the log
   *  said «the sign-in works again» before any request had used the token): A CONSENT THAT LANDS ON A DEAD SIGN-IN IS «signed
   *  in — verifying». In the landing's own broadcast the red line goes and the item is resolved; `rec.signinVerifying =
   *  {since, item}` stands until the first pass whose vendor calls ANSWERED (`verifiedSignin`: «works again», said once) or
   *  the first refusal (`speakSignin`: red ONCE, that refusal's own cause, `since` = the landing). */
  async function landSignin(rec) {
    const d = rec.signinDead && typeof rec.signinDead === 'object' ? rec.signinDead : null;
    const v = !d && rec.signinVerifying && typeof rec.signinVerifying === 'object' ? rec.signinVerifying : null;
    if (!d && !v) return;
    const at = now();
    if (v) {
      // r3 (acceptance r2 C3: a third landing while the second still verified — its refusal was dated, and named, by the second):
      // a NEWER landing on a verifying record moves `since` to itself; the earlier one's request, if it answers later, is its own
      await store.adapters.update(() => { rec.signinVerifying = { since: at, ...(v.item ? { item: v.item } : {}) }; });
      log.log(`[channels] ${rec.id}: a newer sign-in landed — verifying it with its first request (the one that landed ${new Date(Number(v.since)).toISOString()} was not verified yet)`);
      notify([], { full: false });
      return;
    }
    await store.adapters.update(() => { delete rec.signinDead; rec.signinVerifying = { since: at, ...(d.item ? { item: d.item } : {}) }; });
    log.log(`[channels] ${rec.id}: a new sign-in landed — verifying it with its first request (the dead sign-in's item is resolved)`);
    resolveSigninItem(rec, d, 'a new sign-in landed');
    notify([], { full: false });
  }
  async function verifiedSignin(rec) {
    if (!rec.signinVerifying) return;
    await store.adapters.update(() => { delete rec.signinVerifying; });
    log.log(`[channels] ${rec.id}: the sign-in works again (the first requests with the new sign-in went through)`);
    notify([], { full: false });
  }
  function resolveSigninItem(rec, d, why) {
    if (!(d.item && userTodos && typeof userTodos.get === 'function')) return;
    try {
      const it = userTodos.get(d.item.id);
      if (it && it.status === 'open' && it.sessionKey === INBOX_KEY && it.text === d.item.text) { userTodos.setStatus(d.item.id, 'done', RESOLVED_BY); log.log(`[channels] ${rec.id}: ${why} — retracted the dead sign-in item`); }
    } catch (e) { log.warn(`[channels] ${rec.id}: could not retract the dead sign-in item: ${(e && e.message) || e}`); }
  }
  async function retractSignin(rec, why = 'a pass went through') {
    const d = rec.signinDead && typeof rec.signinDead === 'object' ? rec.signinDead : null;
    if (!d) { if (rec.signinVerifying) { await store.adapters.update(() => { delete rec.signinVerifying; }); notify([], { full: false }); } return; }
    await store.adapters.update(() => { delete rec.signinDead; delete rec.signinVerifying; });
    clientSwapCheck().catch(() => {});   // B-166e part 2: a live sign-in again — counted on its preset's old client
    log.log(`[channels] ${rec.id}: the sign-in works again (${why})`);
    resolveSigninItem(rec, d, why);
    notify([], { full: false });
  }
  /** The retraction: ONLY the item this engine filed (same id, same text),
   *  only while it is still open — the user's own resolution stands. */
  async function retractFailure(rec, why = 'recovered') {
    if (!rec.failureItem) return;
    const fi = rec.failureItem;
    await store.adapters.update(() => { rec.failureItem = null; });
    if (!userTodos || typeof userTodos.get !== 'function') return;
    try {
      const it = userTodos.get(fi.id);
      if (it && it.status === 'open' && it.sessionKey === INBOX_KEY && it.text === fi.text) {
        userTodos.setStatus(fi.id, 'done', RESOLVED_BY);
        log.log(`[channels] ${rec.id}: ${why} — retracted the inbox item (${fi.code})`);
      }
    } catch (e) { log.warn(`[channels] ${rec.id}: could not retract the inbox item: ${(e && e.message) || e}`); }
  }

  // ── the scheduler: ONE loop per adapter, never one per conversation ──────
  // ── P2: ASSIGN, FILTER, WAKE (design §7; fences 2 + 12) ──────────────────
  // THE FUNNEL: every lane calls `onFresh` with exactly the records that
  // became durable. After that nothing knows which lane they came from — the
  // same matcher, the same pacing cap, the same ladder, the same authorizer.
  // The ONE lane-dependent step is fence 12's coalescing window, opened only
  // while `laneState().carryContent` holds (a poll or scan pass is already a
  // batch), so "turn on real-time push" cannot multiply a bill by a burst.
  //
  // THREE LAYERS, THREE JOBS (§7.4): the per-assignment daily wake cap here
  // is PACING; the ladder's per-conversation floor is FLOOD CONTROL; the
  // spend authorizer INSIDE the ladder is THE MONEY BOUND — the engine passes
  // `spendReason:'channel-message'` and adds nothing beside it (fence 2).
  //
  // A REFUSAL LOSES NOTHING: the record is in the store; hits the engine
  // cannot wake for yet (a window, a group with no live member, the pacing
  // cap) are PENDING on the index — persisted, bounded — and a wake the
  // ladder refuses (spend, unreachable) is stashed through the ladder's own
  // durable stash and rides the agent's next turn.
  const inflight = new Set();
  /** Track a fire-and-forget wake chain so `stop()` and a suite can settle it. */
  function track(p) {
    const q = Promise.resolve(p).catch((err) => log.warn(`[channels] wake path failed: ${(err && err.message) || err}`));
    inflight.add(q);
    q.finally(() => inflight.delete(q));
    return q;
  }
  const settleWakes = async () => { while (inflight.size) await Promise.all([...inflight]); };

  const wakeTimers = new Map();   // `${adapterId}/${convId}` → { timer, kind:'coalesce'|'digest', startedAt }
  const parkedKeys = new Set();   // lane stash-pending-live: `${adapterId}/${convId}` a pending row was written to (carryParked's list; pruned when empty)
  function clearWakeTimer(key) { const w = wakeTimers.get(key); if (w) { clearTimeout(w.timer); wakeTimers.delete(key); } }

  /** The coalescing window in SECONDS (fence 12) — the setting, bounded;
   *  fractional values are honoured so a suite can shrink it, and 0 means
   *  "wake per message" (the setting's own words). */
  function coalesceSeconds() {
    const v = Number(serverSetting('channels.pushCoalesceSeconds'));
    if (!Number.isFinite(v) || v < 0) return COALESCE_DEFAULT_SECONDS;
    return Math.min(COALESCE_MAX_SECONDS, v);
  }

  // ── THE DECISION RULE'S PRE-JUDGE (lane decision-rule, D3 of docs/design-decision-api.zh.md §2.5) ──────────────
  // `matchRecord` is SYNC and PURE, so the answers come FIRST: for every fresh record a `decision` rule in scope could
  // match, ONE judgment through D1's engine (the ONE caller: its memo — a re-pass never re-bills —, its daily budget,
  // its backoff) carrying EVERY such rule's question (a rule on several rows = one question; the wake path never
  // batches records); the answers land in `ctx.decisions` (rule key + record id) before any filter runs. A refusal (no
  // key, the budget, a backoff, a switch off, the rule's own hour cap) = no hit + ONE journal line per rule per hour —
  // never a wake, never a toast. A hit wakes through the existing ladder (`channel-message`; no new spend reason).
  const DECISION_SAY_MS = 3600e3;
  const decisionHours = new Map();   // rule key → the judgments it took this hour (its `perHour`; a memo answer costs none)
  const decisionSaid = new Map();    // `${rule key} ${why}` → when the journal last said it (once an hour)
  function decisionSay(rec, convId, key, rule, why) {
    const k = `${key} ${why}`, t = now();
    if (t - (decisionSaid.get(k) || 0) < DECISION_SAY_MS) return;
    decisionSaid.set(k, t);
    if (decisionSaid.size > 2000) decisionSaid.delete(decisionSaid.keys().next().value);
    log.log(`[channels] ${rec.id}/${convId}: decision rule ${key} not judged — ${why} (no match; said once an hour)`);
  }
  /** The conversation's last 3 turns before each record (author as the owner reads them + text; D1's plan cuts each). */
  function decisionTail(rec, convId, fresh) {
    let tail = [];
    if (store.index.peek(`${rec.id}/${convId}`)) { try { tail = store.readTail(rec.id, convId, { limit: fresh.length + 3 }) || []; } catch { tail = []; } }   // a KNOWN conversation's own log only
    const ids = tail.map((r) => String(r && r.id));
    return (r) => {
      const i = ids.indexOf(String(r.id));
      return (i >= 0 ? tail.slice(Math.max(0, i - 3), i) : tail.slice(-3)).filter((x) => x && !FO.systemRead(x)).map((x) => { const v = viewOf(rec, x); return `${(v.author && (v.author.display || v.author.name)) || 'someone'}: ${v.text || ''}`; });
    };
  }
  // lane judged-watch-state (B-f42e): THE ROAD's facts once a batch (decisionEngine.roadFacts — the plugin, its switch, the
  // key, what is left today against one judgment's price) + the rule's own hour ⇒ ONE verdict (DM.judgedRoadState). The key
  // and the money stay the judge's own refusal (its journal line, its notice) — the judge's gate reads the same verdict
  const JUDGE_REFUSES = new Set(['no-key', 'budget-spent']);
  const NO_ROAD = Object.freeze({ pluginOn: false });
  function roadFactsOf(use) {
    if (!decisionEngine || typeof decisionEngine.judge !== 'function') return NO_ROAD;
    try {
      if (typeof decisionEngine.roadFacts === 'function') return decisionEngine.roadFacts(use) || NO_ROAD;
      const s = decisionEngine.settings();   // an engine without the road's facts (an older seam): its switches — the judge refuses the rest
      const f = use === 'routing' ? 'routing' : 'rules';
      return { pluginOn: !!s.pluginOn, rulesOn: !!(s.features && s.features[f] === true), keyPresent: true, budgetLeft: Infinity, estUsd: 0, route: f === 'routing' };
    } catch { return NO_ROAD; }
  }
  const roadOf = (facts, hourCapHit = false, perHour = null) => DM.judgedRoadState({ ...facts, hourCapHit, rulePerHour: perHour });
  async function preJudge(rec, convId, fresh, order, selfId, skip = () => {}) {
    const rules = new Map();
    for (const item of order) { const w = item.watcher; if (w.mode === 'filtered') for (const r of F.decisionRulesOf(filterFor(w.filterId))) rules.set(F.decisionKeyOf(r), r); }
    if (!rules.size) return null;
    const decisions = new Map();
    const keys = [...rules.keys()].sort();   // a stable question order: a memo answer lines up with the same rules
    const judgedHere = fresh.filter((r0) => !FO.selfRead(r0, selfId) && !FO.systemRead(r0));   // the owner's own message and a vendor notice are never judged
    if (!decisionEngine || typeof decisionEngine.judge !== 'function') { for (const k of keys) decisionSay(rec, convId, k, rules.get(k), 'no LLM plugin on this server'); for (const r0 of judgedHere) for (const k of keys) skip(r0, 'plugin-off', { key: k }); return decisions; }
    const facts = { rule: roadFactsOf('rule'), routing: roadFactsOf('routing') };
    if (!facts.rule.pluginOn) { for (const k of keys) decisionSay(rec, convId, k, rules.get(k), 'plugin-off'); for (const r0 of judgedHere) for (const k of keys) skip(r0, 'plugin-off', { key: k }); return decisions; }
    let tailOf = null;
    for (const r0 of judgedHere) {
      const t = now();
      const ask = [];
      for (const k of keys) {
        const rule = rules.get(k);
        const hrs = (decisionHours.get(k) || []).filter((x) => x > t - 3600e3);
        decisionHours.set(k, hrs);
        const road = roadOf(facts[F.isRouteRule(rule) ? 'routing' : 'rule'], hrs.length >= F.decisionPerHour(rule), F.decisionPerHour(rule));   // THE verdict: the switch, the key, the money, the rule's hour
        if (!road.live && !JUDGE_REFUSES.has(road.why)) { decisionSay(rec, convId, k, rule, DM.ROAD_GATE_WHY[road.why]); skip(r0, road.why, { key: k }); continue; }
        hrs.push(t);   // RESERVE the rule's hour slot in the same step as its check (decision-verify F5): concurrent passes see it
        ask.push(k);
      }
      if (!ask.length) continue;
      tailOf = tailOf || decisionTail(rec, convId, fresh);
      const routes = ask.filter((k) => F.isRouteRule(rules.get(k)));
      const memo = { id: String(r0.id), rule: ask.join(','), ...(routes.length ? { groups: routes.join(',') } : {}) };
      let res = null;
      try {
        res = await decisionEngine.judge(routes.length ? 'routing' : 'rule', { body: r0.text || '', thread: tailOf(r0) }, { questions: ask.map((k, i) => F.decisionQuestion(rules.get(k), `q${i + 1}`)), memo, accountNever: rec.judge === 'never' });
      } catch (err) { res = { ok: false, why: `error: ${(err && err.message) || err}`.slice(0, 160) }; }
      if (!res || !res.ok || res.memo) {   // no call made (a refusal, a memo answer): the reserved hour slots go back
        for (const k of ask) { const a = decisionHours.get(k) || []; const i = a.lastIndexOf(t); if (i >= 0) a.splice(i, 1); }
      }
      if (!res || !res.ok) { for (const k of ask) { decisionSay(rec, convId, k, rules.get(k), (res && res.why) || 'refused'); skip(r0, DM.roadWhyOf(res && res.why), { key: k }); } continue; }
      ask.forEach((k, i) => { decisions.set(`${k}|${r0.id}`, res.answers[i] || null); });
    }
    if (decisionHours.size > 2000) for (const [k, v] of decisionHours) if (!v.length) decisionHours.delete(k);
    return decisions;
  }

  // ── THE REPLY RULE'S JUDGED ROAD (lane dm-reply-infers, B-6b4b — owner 2026-10-20: «用 decision api 判定一次就行了，
  // 也不一定非得对方下一条就是回复，错误 trigger 还是挺贵的») ──────────────────────────────────────────────────────────────
  // A `reply-to-sent` rule with `infer: true` (opt-in): every fresh record in its SCOPE (PURE `F.inferCandidate` — a peer's
  // UNMARKED message after a send of the watcher's principal, within `channels.replyInferHours`) is judged ONCE through D1's
  // engine (use `reply-infer`: ONE fixed question, the parts = the sent text + the candidate's text + the gap + what was
  // written BETWEEN in fixed words — lane reply-infer-owner-between: the chat owner's own messages, their kind, the minutes,
  // read from the thread index, never anybody's words; the memo = the record's id + the sent message's id + the question's
  // version, so a re-pass, a restart or a second watcher never re-bills),
  // BEFORE any filter runs; the answers land in `ctx.inferred`. A candidate is asked once a batch however many watchers
  // share it. Bounded by the conversation's own hour cap (F.INFER.perHour — reserved with its check, given back when no
  // call was made) inside D1's daily budget / switches / backoff; a refusal = no hit + ONE journal line per reason per
  // conversation an hour (never a wake). Outside the scope, and for a rule without `infer`, nothing is asked.
  const inferHourly = new Map();   // `${adapterId}/${convId}` → the judgments it took this hour (a memo answer costs none)
  const inferSaid = new Map();     // `${conv} ${why}` → when the journal last said it (once an hour)
  function inferSay(rec, convId, why, n) {
    const k = `${rec.id}/${convId} ${why}`, t = now();
    if (t - (inferSaid.get(k) || 0) < DECISION_SAY_MS) return;
    inferSaid.set(k, t);
    if (inferSaid.size > 2000) inferSaid.delete(inferSaid.keys().next().value);
    log.log(`[channels] ${rec.id}/${convId}: reply-infer — ${n} plain message(s) not judged — ${why} (no hit, no wake; said once an hour)`);
  }
  const inferHoursSetting = () => setting('channels.replyInferHours');   // THE settings reader (SETTING_BOUNDS = the schema row's numbers)
  const INFER_PARALLEL = 4;        // judgments in flight per pass (review r1: never the sum of N calls before the batch's other watchers)
  async function preInfer(rec, convId, fresh, order, selfId, ctxOf, extra = {}, skip = () => {}) {
    // the half an item matches with (a group row's `rest` item never reads the sent rule — its members' items do)
    const items = order.filter((item) => { if (item.watcher.mode !== 'filtered') return false; const f0 = filterFor(item.watcher.filterId); return F.inferRuleOf(item.split ? F.splitFilter(f0, item.split) : f0); });
    if (!items.length) return null;
    const hours = inferHoursSetting();
    const inferred = new Map();
    const asks = new Map();   // inferKeyOf → {r0, c}: one judgment per record × send, whoever watches
    for (const item of items) {
      const f0 = filterFor(item.watcher.filterId);
      const f = item.split ? F.splitFilter(f0, item.split) : f0;
      const cx = { ...ctxOf(item.watcher.principal), ...extra, principal: item.watcher.principal, inferHours: hours };
      for (const r0 of fresh) {
        try {   // one record the scope cannot read is skipped by name — never the batch's other candidates (R4 verify r5's rule)
          if (FO.selfRead(r0, selfId) || FO.systemRead(r0)) continue;   // the owner's own message and a vendor notice are never judged
          const c = F.inferCandidate(r0, cx);
          // a judgment that cannot change this filter's answer is never bought (review r1: `any` already hit, `every` already missed)
          if (c && F.inferWorth(f, r0, cx)) { if (!asks.has(c.key)) asks.set(c.key, { r0, c, items: new Set() }); asks.get(c.key).items.add(item); }   // + who asked (lane judged-watch-state: a skip is counted for them)
        } catch (err) { log.warn(`[channels] ${rec.id}/${convId}: a record could not be scoped for reply-infer — not judged: ${(err && err.message) || err}`); }
      }
    }
    if (!asks.size) return { inferred, hours };   // nothing in scope: no call, nothing to say
    if (!decisionEngine || typeof decisionEngine.judge !== 'function') { inferSay(rec, convId, 'no LLM plugin on this server', asks.size); for (const a of asks.values()) skip(a.r0, 'plugin-off', { items: a.items }); return { inferred, hours }; }
    const facts = roadFactsOf('reply-infer');   // lane judged-watch-state: THE road (its Rules switch, the key, the money) once a pass
    if (!facts.pluginOn) { inferSay(rec, convId, 'plugin-off', asks.size); for (const a of asks.values()) skip(a.r0, 'plugin-off', { items: a.items }); return { inferred, hours }; }
    const conv = `${rec.id}/${convId}`;
    const queue = [...asks];
    const one = async ([key, { r0, c, items }]) => {
      const t = now();
      const hrs = (inferHourly.get(conv) || []).filter((x) => x > t - 3600e3);
      inferHourly.set(conv, hrs);
      const road = roadOf(facts, hrs.length >= F.INFER.perHour, F.INFER.perHour);   // THE verdict: the switch, the key, the money, the conversation's hour
      if (!road.live && !JUDGE_REFUSES.has(road.why)) { inferSay(rec, convId, DM.ROAD_GATE_WHY[road.why], 1); skip(r0, road.why, { items }); return; }
      hrs.push(t);   // RESERVE the hour slot in the same step as its check: concurrent passes see it
      const sentText = String(c.sent.text || c.sent.words || c.sent.subject || '') || '(a file)';
      let res = null;
      try {
        // + what was written between (lane reply-infer-owner-between): F's fixed line, never anybody's words — the judge sees the turns around the candidate
        res = await decisionEngine.judge('reply-infer', { sent: sentText, reply: r0.text || '', gap: `${c.gapMin} minutes`, ...(c.between ? { between: F.inferBetweenLine(c.between) } : {}) }, { questions: [DM.REPLY_INFER_QUESTION], memo: { id: String(r0.id), sent: String(c.sent.id) }, accountNever: rec.judge === 'never' });
      } catch (err) { res = { ok: false, why: `error: ${(err && err.message) || err}`.slice(0, 160) }; }
      if (!res || !res.ok || res.memo) { const a = inferHourly.get(conv) || []; const i = a.lastIndexOf(t); if (i >= 0) a.splice(i, 1); }   // no call made: the slot goes back
      if (!res || !res.ok) { inferSay(rec, convId, (res && res.why) || 'refused', 1); skip(r0, DM.roadWhyOf(res && res.why), { items }); return; }
      const a = (Array.isArray(res.answers) && res.answers[0]) || null;
      inferred.set(key, a);
      const p = a && !a.refused && typeof a.probability === 'number' ? a.probability : null;
      log.log(`[channels] ${conv}: reply-infer — a plain message ${c.gapMin} min after a send judged ${p !== null && p >= F.INFER.threshold ? 'an answer' : 'not an answer'}${p !== null ? ` (${p.toFixed(2)})` : ' (no score)'}${res.memo ? ' — remembered, no call' : ''}`);
    };
    // ≤ INFER_PARALLEL in flight: the hour slot is reserved in the same synchronous step as its check, so N workers see it
    await Promise.all(Array.from({ length: Math.min(INFER_PARALLEL, queue.length) }, async () => { while (queue.length) await one(queue.shift()); }));
    if (inferHourly.size > 2000) for (const [k, v] of inferHourly) if (!v.length) inferHourly.delete(k);
    return { inferred, hours };
  }

  // ── THE SKIP'S THREE DOORS (lane judged-watch-state, B-f42e — «simply not a hit» was a silent failure) ──────────────
  // A message a judged rule could not judge (the road down: the plugin / its switch off, no key, the day's budget, the
  // rule's hour, a refusal of the judge) is NEVER remembered as a no (the memo keeps answers only) and never silent:
  //   ① OWED — kept in memory (≤ OWED_PER_CONV a conversation, ≤ OWED_CONVS conversations; a restart forgets them) for the
  //      watchers it missed, and judged when the road returns (`owedPass`, a look a minute while anything is owed) as a
  //      fresh batch would be — the same doors, wakes and next-turn deliveries; past the reply-judging window
  //      (`channels.replyInferHours`, Settings › Channels, default 24 h — the judged road's own window) it is dropped;
  //   ② THE AGENT — the agent the rule notifies gets ONE line a day per cause through its next-turn delivery (the free
  //      stash, never a wake — the spend authorizer's rule): DM.judgedSkipLine;
  //   ③ THE OWNER — a skip because the day's budget is spent files the LLM plugin's ONE For-you item of the day naming whose
  //      rules paused (decisionEngine.notePaused).
  const OWED_PER_CONV = 50, OWED_CONVS = 200, OWED_LOOK_MS = 60e3;
  const owed = new Map();       // `${adapterId}/${convId}` → {adapterId, convId, recs: Map(record id → {r, at, pks: Set})}
  const skipDays = new Map();   // `${cid} ${why}` → {day, ids: Set, said} — what one agent's judged rules skipped today, per cause
  let owedTimer = null, owedBusy = false;
  const dayOfNow = (t) => DM.dayOf(t, new Date(t).getTimezoneOffset());
  function owe(rec, convId, r, pk, at) {
    const key = `${rec.id}/${convId}`;
    let o = owed.get(key);
    if (!o) { if (owed.size >= OWED_CONVS) owed.delete(owed.keys().next().value); o = { adapterId: rec.id, convId, recs: new Map() }; owed.set(key, o); }
    const id = String(r && r.id);
    const e = o.recs.get(id) || { r, at, pks: new Set() };
    e.pks.add(pk);
    o.recs.delete(id); o.recs.set(id, e);
    while (o.recs.size > OWED_PER_CONV) o.recs.delete(o.recs.keys().next().value);
    if (!owedTimer && !stopped) { owedTimer = setInterval(() => { track(owedPass()); }, OWED_LOOK_MS); if (owedTimer.unref) owedTimer.unref(); }
  }
  /** What a batch's judged rules could not judge (`skips` = {r0, why, key | items}) → the three doors above. A watcher the
   *  record reached anyway (another rule hit) owes nothing. */
  function noteSkips(rec, convId, fresh0, order, skips, per, owedFor) {
    if (!skips.length) return;
    const t = now();
    const raw = new Map(fresh0.map((r) => [String(r && r.id), r]));
    const hitBy = new Map();
    for (const { item, hits } of per) for (const h of hits) { const id = String(h.record && h.record.id); if (!hitBy.has(id)) hitBy.set(id, new Set()); hitBy.get(id).add(pkOf(item.watcher.principal)); }
    const filterOfItem = (item) => { const f0 = item.watcher.mode === 'filtered' ? filterFor(item.watcher.filterId) : null; return f0 && item.split ? F.splitFilter(f0, item.split) : f0; };
    const told = new Map();   // cid → Map(why → Set(record id))
    const paused = new Set();
    for (const s of skips) {
      const id = String(s.r0 && s.r0.id);
      const items = s.items ? [...s.items] : order.filter((item) => { const f = filterOfItem(item); return !!f && F.decisionRulesOf(f).some((r) => F.decisionKeyOf(r) === s.key); });
      for (const item of items) {
        const p = item.watcher.principal, pk = pkOf(p);
        if (hitBy.has(id) && hitBy.get(id).has(pk)) continue;
        const still = stillInEffect(rec, convId, pk);   // THE GATE (§65): only a watcher still in effect here is owed or told
        if (!still || !still.watched) continue;
        owe(rec, convId, raw.get(id) || s.r0, pk, owedFor && owedFor.get(id) ? owedFor.get(id).at : t);
        const cid = p.kind === 'agent' ? String(p.id) : F.fanTargetOf(p);
        if (cid) { if (!told.has(cid)) told.set(cid, new Map()); const m = told.get(cid); if (!m.has(s.why)) m.set(s.why, new Set()); m.get(s.why).add(id); }
        if (s.why === 'budget-spent') paused.add(String(p.name || cid || p.id));
      }
    }
    const day = dayOfNow(t);
    for (const [cid, m] of told) {
      for (const [why, ids] of m) {
        const k = `${cid} ${why}`;
        let d = skipDays.get(k);
        if (!d || d.day !== day) { d = { day, ids: new Set(), said: false }; skipDays.delete(k); skipDays.set(k, d); }
        for (const id of ids) if (d.ids.size < 1000) d.ids.add(id);
        if (d.said || !deliver || typeof deliver.stashFor !== 'function') continue;
        d.said = true;   // ONE line a day per cause — the next-turn road (the free stash), never a wake
        // `about` = the conversation the count came from (lane ci-337-reds: the 7th producer filed none, so the stash gate
        // kept it whole for an agent whose access was removed before its next turn — the census of ⑲c)
        try { deliver.stashFor(cid, { source: 'channel', kind: 'notification', fromName: 'Channels · judged rules', text: DM.judgedSkipLine(d.ids.size, why, { windowHours: inferHoursSetting() }), about: stashAbout({ keys: [`${rec.id}/${convId}`], cid }) }); }
        catch (err) { d.said = false; log.warn(`[channels] ${rec.id}/${convId}: the judged rules' not-a-hit line for ${cid} could not be stashed: ${(err && err.message) || err}`); }
      }
    }
    while (skipDays.size > 2000) skipDays.delete(skipDays.keys().next().value);
    if (paused.size && decisionEngine && typeof decisionEngine.notePaused === 'function') { try { decisionEngine.notePaused([...paused]); } catch (err) { log.warn(`[channels] the budget's paused-rules notice failed: ${(err && err.message) || err}`); } }
  }
  /** THE ROAD CAME BACK — the owed messages are judged now, for the watchers their skip named (as a fresh batch: the same
   *  pre-passes, filters and doors); one past the reply-judging window is dropped. → how many were handed back. */
  async function owedPass() {
    if (store.wallHeld('owedPass')) return 0;   // B-f276 wall: owed deliveries are never dropped over a list nobody read
    if (owedBusy || stopped) return 0;
    owedBusy = true;
    let n = 0;
    try {
      const t = now(), span = inferHoursSetting() * 3600e3;
      const live = ['rule', 'routing', 'reply-infer'].some((u) => roadOf(roadFactsOf(u)).live);
      for (const [key, o] of [...owed]) {
        for (const [id, e] of o.recs) if (t - e.at > span) o.recs.delete(id);
        if (!o.recs.size) { owed.delete(key); continue; }
        if (!live) continue;
        owed.delete(key);
        const rec = adapterRecords().adapters.find((x) => x.id === o.adapterId);
        if (!rec || rec.enabled === false) continue;
        n += o.recs.size;
        try { await onFresh(rec, o.convId, [...o.recs.values()].map((e) => e.r), { origin: 'owed', owed: o.recs }); }
        catch (err) { log.warn(`[channels] ${key}: the owed judgments failed — ${(err && err.message) || err}`); }
      }
    } finally { owedBusy = false; }
    if (!owed.size && owedTimer) { clearInterval(owedTimer); owedTimer = null; }
    return n;
  }
  /** THE DOORS' READING of a filter's judged rules (the watch answer, `watch --show`, `watches`): null = no judged rule;
   *  else {state, line} — the first rule whose road is down names it, else live; `cid` = the asking agent (its skips of
   *  the day ride a down road's line). */
  function judgedRoadFor(filter, { cid = null } = {}) {
    if (!filter || !Array.isArray(filter.rules)) return null;
    const t = now();
    const uses = F.decisionRulesOf(filter).map((r) => ({ use: F.isRouteRule(r) ? 'routing' : 'rule', hour: (decisionHours.get(F.decisionKeyOf(r)) || []).filter((x) => x > t - 3600e3).length >= F.decisionPerHour(r), perHour: F.decisionPerHour(r) }));
    if (F.inferRuleOf(filter)) uses.push({ use: 'reply-infer', hour: false, perHour: F.INFER.perHour });
    if (!uses.length) return null;
    let state = null;
    for (const u of uses) { const s = roadOf(roadFactsOf(u.use), u.hour, u.perHour); if (!s.live) { state = s; break; } state = state || s; }
    let skipped = 0;
    if (cid && !state.live) { const d = skipDays.get(`${cid} ${state.why}`); skipped = d && d.day === dayOfNow(t) ? d.ids.size : 0; }
    return { state, line: DM.judgedRoadLine(state, { skipped }) };
  }

  /** THE FUNNEL ENTRY. `fresh` are the records that just became durable.
   *  R4: EVERY WATCHER in effect matches with ITS OWN filter and is delivered
   *  on its own (a wake, a digest window, a scope digest), each against its
   *  own pace ledger; ACCESS alone is never on this path. */
  async function onFresh(rec, convId, fresh0, { lane, origin, owed: owedFor = null } = {}) {
    if (stopped || !Array.isArray(fresh0) || !fresh0.length) return;
    // lane lark-threads (B2–B5): the batch through the ONE view door — a wake / a For-you item names an author as the owner
    // reads them (`author.display`: the owner's name › the vendor's way); the vendor `name` (what a rule matches) unchanged
    const fresh = fresh0.map((r) => viewOf(rec, r));
    // lane slack-file-send-key (B-2840): a self-authored share re-keys a file send BEFORE this batch is judged (the share
    // precedes its replies by ts, so a reply in this very batch already names a known message); never costs the wake
    try { await learnSentFiles(rec, convId, fresh0); } catch (err) { log.warn(`[channels] ${rec.id}/${convId}: a file send's message could not be learned (a reply under it will not count): ${(err && err.message) || err}`); }
    const t = now();
    const selfId = selfIdOf(rec);
    const en = store.index.peek(`${rec.id}/${convId}`);
    if (!en) return;
    // The two LEDGERS below are DERIVED counts (§5 invariant 7: cached for
    // the panel, always re-derivable) — a failed write costs one stale
    // number and is SAID; it must never cost the wake that follows, which is
    // the one thing on this path that cannot be re-derived.
    const ledger = async (what, fn) => { try { await store.index.update(fn); } catch (err) { log.warn(`[channels] ${rec.id}/${convId}: ${what} ledger failed: ${(err && err.message) || err}`); } };
    // msgs7d — the estimate's denominator measured after the fact (§7.2)
    if (!owedFor) await ledger('msgs', () => { const e2 = store.index.entry(rec.id, convId, { create: false }); if (!e2) return; healP2(e2); e2.stats.msgs.push({ at: t, n: fresh.length }); e2.stats.msgs = F.pruneLedger(e2.stats.msgs, t); e2.stats.msgs7d = F.countSince(e2.stats.msgs, t, 7); });
    // B-43bc: a member whose Task Groups are still being read is READ first (only the members THIS conversation's watchers can
    // depend on) — the wake never judges «not a member» on it; what one still being read would have got is KEPT, said
    const aud = unreadAudience(en);
    if (aud.length && (await readFirst(aud)) && stopped) return;
    const eff = wakeEffOf(en);   // ALL AGENTS fanned out: one item per running conversation
    holdUnreadWake(rec, convId, en, eff, aud, fresh0, owedFor);
    if (!eff || !eff.watchers.length) return;
    // a named AGENT first, then groups (and the All-agents fan-out): a group's round-robin skips a session
    // this batch already reached (one batch never bills one agent twice)
    let order = eff.watchers.slice().sort((a, b) => (a.watcher.principal.kind === 'agent' ? 0 : 1) - (b.watcher.principal.kind === 'agent' ? 0 : 1));
    // lane judged-watch-state: an OWED batch (the road came back) reaches only the watchers its skip named — never again one it reached
    if (owedFor) { const want = new Set([...owedFor.values()].flatMap((o) => [...o.pks])); order = order.filter((item) => want.has(pkOf(item.watcher.principal))); if (!order.length) return; }
    const per = [];
    const union = new Set();
    // lane channel-threads (spec §5.4): the two PLACE rules read WHOSE a message is — the owner's (author.isSelf in the
    // log) and what THIS principal sent from here (the outbox's `sentBy`; a group = its live members') — and the
    // record's thread (the index over the log + this batch). Built once per batch, only when a filter asks.
    let placeBase = null;
    const subjectOf = (r) => rawFactsOf(rec, r).subject;   // lane dc-channels-blocks: the `subject` rule asks the adapter
    const placeCtx = (principal) => {
      if (!placeBase) {
        let ix = null;
        try { ix = threadIxOf(rec.id, convId, fresh); } catch (err) { log.warn(`[channels] ${rec.id}/${convId}: the thread index for the place rules failed: ${(err && err.message) || err}`); }
        const owner = new Set();
        if (ix) for (const r of ix.byId.values()) if (r && r.author && r.author.isSelf && r.vendorId) owner.add(String(r.vendorId));
        const threadOf = (r) => {
          if (!ix || !r || !r.vendorId) return [];
          const k = ix.byRecord.get(String(r.vendorId));
          const th = k ? ix.threads.get(k) : null;
          // owner decision A (2026-09-28): a TOPIC only — a reply chain is quotes, never "a thread I am in"; a mail
          // thread IS the conversation ("in a thread with me" would be every message)
          if (!th || th.kind !== 'vendor') return [];
          return [th.root, ...(th.all || th.replies)].filter(Boolean);   // every reply (verify r2: `replies` = the newest 500)
        };
        // THE classifier (the one the window's tag and the placement read) — the place rules ask it first
        const kindOf = (r) => (ix ? Thr.placeKindOf(r, ix) : { kind: 'plain', topic: null, quotes: null });
        // lane reply-to-sent: what each drafter SENT here, from the outbox's sent proposals (the last 30 days, ≤ 500 per
        // drafter) — {at, words, subject} per vendor id; `reply-to-sent` reads only these
        const sentOut = new Map();   // cid → Map(vid → {at, words, subject})
        const since = t - F.SENT_WINDOW_MS;
        const props = Object.values((store.outbox.snapshot() || {}).proposals || {}).filter((p) => p && p.state === 'sent' && p.adapterId === rec.id && p.convId === convId && p.kind !== 'reaction' && p.draftedBy && p.draftedBy.kind === 'agent' && p.result && p.result.vendorMessageId && Number(p.result.at || p.at) >= since);
        props.sort((a, b) => Number(a.result.at || a.at) - Number(b.result.at || b.at));
        for (const p of props) {
          const m = sentOut.get(String(p.draftedBy.id)) || new Map();
          for (const v of P.sentIdsOf(p.result)) m.set(v, { at: Number(p.result.at || p.at), words: String(p.text || '').replace(/\s+/g, ' ').trim().slice(0, 80), subject: String((p.compose && p.compose.subject) || p.title || '').slice(0, 120), id: String(p.result.vendorMessageId), text: String(p.text || '').slice(0, 2000) });   // + id / text: lane dm-reply-infers (the send a plain reply is judged against — every part shares the first id)
          if (m.size > F.SENT_MAX) m.delete(m.keys().next().value);
          sentOut.set(String(p.draftedBy.id), m);
        }
        // lane reply-infer-owner-between (fb-377439b167): THE TURNS BETWEEN a send and a plain reply (F.inferBetween) — the
        // records the place rules read (the thread index: the newest THREAD_IX_RECORDS of the log + this batch; no vendor
        // call), the newest ≤ F.INFER.between strictly between the two instants, each `{at, self, kind}`: `self` = the chat's
        // owner wrote it (FO.selfRead) and it is no agent's send from here (an agent writes from the owner's account — its
        // echo is not the owner's turn); a vendor notice is nobody's turn, and the ASKING principal's own sends (`mine` — the
        // send asked about, its parts, its echo) are not "between" at all. No index ⇒ null: no fact, the judge as before
        const agentSent = new Set();
        for (const v of Object.values(en.sentBy && typeof en.sentBy === 'object' ? en.sentBy : {})) for (const x of Array.isArray(v) ? v : []) agentSent.add(String(x));
        for (const m of sentOut.values()) for (const v of m.keys()) agentSent.add(String(v));
        let byAt = null;
        const turnsBetween = (from, to, mine = null) => {
          if (!ix) return null;
          if (!byAt) byAt = [...ix.byId.values()].filter((r) => r && !FO.systemRead(r) && Number.isFinite(Number(r.at))).sort((a, b) => Number(a.at) - Number(b.at));
          const out = [];
          for (let i = byAt.length - 1; i >= 0 && out.length < F.INFER.between; i--) {
            const r = byAt[i], at = Number(r.at);
            if (at >= to) continue;
            if (at <= from) break;
            if (mine && mine.has(String(r.vendorId))) continue;
            out.push({ at, self: FO.selfRead(r, selfId) && !agentSent.has(String(r.vendorId)), kind: F.turnKindOf(r) });
          }
          return out.reverse();
        };
        placeBase = { owner, threadOf, kindOf, sentBy: en.sentBy && typeof en.sentBy === 'object' ? en.sentBy : {}, sentOut, convKind: en.kind || null, threadOnly: F.threadOnlyCaps(registry.capsOf(rec.kind)), turnsBetween };   // lane channel-reply-real: Slack-style thread_ts roots
      }
      const cids = !principal ? [] : principal.kind === 'agent' ? [String(principal.id)] : F.fanTargetOf(principal) ? [F.fanTargetOf(principal)] : principal.kind === 'everyone' ? [] : Object.keys(placeBase.sentBy).filter((k) => k.startsWith('agent:')).map((k) => k.slice(6)).filter((cid) => groupsOfSession(cid).includes(String(principal.id)));
      // lane reply-to-sent: `ctx.mine` split — the OWNER's (`ownerMine`) and THIS principal's sends (`sentByMe` from the
      // outbox; `sentIds` = the index ledger); `reply-to-mine` reads all three, `reply-to-sent` only `sentByMe`
      const sentIds = new Set();
      const sentByMe = new Map();
      for (const cid of cids) { for (const v of placeBase.sentBy[`agent:${cid}`] || []) sentIds.add(String(v)); for (const [v, s] of placeBase.sentOut.get(cid) || []) sentByMe.set(v, s); }
      return { ownerMine: placeBase.owner, sentIds, sentByMe, convKind: placeBase.convKind, threadOnly: placeBase.threadOnly, threadOf: placeBase.threadOf, kindOf: placeBase.kindOf, turnsBetween: (from, to) => placeBase.turnsBetween(from, to, sentByMe) };
    };
    // R4 verify r5: ONE BAD RECORD (or a throw preparing one watcher) MUST NOT
    // DROP THE REST OF THIS CONVERSATION'S BATCH. onFresh is tracked per
    // conversation, so a throw here never ends the pass or reaches another
    // conversation (the r4 note's "remaining conversations" was already bounded
    // by `track`) — but before this guard a single record the matcher could
    // not handle rejected the whole call, and this conversation's news (every
    // watcher, the good records beside the bad one) was lost silently. Each
    // record is matched, and each watcher prepared, on its own: a failure is
    // logged BY NAME and skipped, never dropped for the batch.
    // lane decision-rule: the decision rules' answers BEFORE any filter runs (null = no decision rule in scope — no cost)
    let decisions = null;
    const skips = [];   // lane judged-watch-state: what the judged rules could not judge this batch (the skip's three doors)
    const skip = (r0, why, o = {}) => { skips.push({ r0, why, ...o }); };
    try { decisions = await preJudge(rec, convId, fresh, order, selfId, skip); } catch (err) { log.warn(`[channels] ${rec.id}/${convId}: the decision pre-judge failed — no decision rule hits this batch: ${(err && err.message) || err}`); }
    // lane dm-reply-infers: the reply rule's judged road — its answers before any filter runs (null = no `infer` rule in scope)
    let infer = null;
    try { infer = await preInfer(rec, convId, fresh, order, selfId, placeCtx, { subjectOf, ...(decisions ? { decisions } : {}) }, skip); } catch (err) { log.warn(`[channels] ${rec.id}/${convId}: the reply-infer pre-pass failed — no plain message is judged this batch: ${(err && err.message) || err}`); }
    for (const item of order) {
      try {
        const w = item.watcher;
        const filter0 = w.mode === 'filtered' ? filterFor(w.filterId) : null;
        if (w.mode === 'filtered' && !filter0) { log.warn(`[channels] ${rec.id}/${convId}: ${pkOf(w.principal)}'s notification names filter ${w.filterId} which does not exist — not woken (fail closed)`); continue; }
        // lane reply-to-sent: a group row carrying the rule is judged PER MEMBER (F.fanOutWatchers' `split`): a member's item
        // reads only the sent half, for that member's sends; the group's own item the rest of the rules
        const filter = item.split ? F.splitFilter(filter0, item.split) : filter0;
        if (item.split && !filter) continue;
        const hits = [];
        const mctx = { ...(filter && Array.isArray(filter.rules) && filter.rules.some((x) => x && F.PLACE_RULE_KINDS.includes(x.kind)) ? placeCtx(w.principal) : {}), subjectOf, ...(decisions ? { decisions, principal: w.principal } : {}), ...(infer ? { inferred: infer.inferred, inferHours: infer.hours } : {}) };
        for (const r of fresh) {
          try {
            if (owedFor) { const o = owedFor.get(String(r.id)); if (!o || !o.pks.has(pkOf(w.principal))) continue; }   // lane judged-watch-state: an owed message, only for a watcher that missed it
            // lane channel-self-unread (B-c91b: 'inc-' matched the owner's OWN Outbox replies to userW): the owner's
            // own message is never a hit — no keyword / regex / place rule, no @ in it, no 'all' watcher (FO.selfRead)
            if (FO.selfRead(r, selfId)) continue;
            if (FO.systemRead(r)) continue;   // lane lark-system-records: a vendor notice (a recall, a join) is nobody's message — not even an 'all' watcher's
            if (w.mode === 'all') { hits.push({ record: r, why: [] }); continue; }
            const m = F.matchRecord(filter, r, mctx);
            if (m.hit) hits.push({ record: r, why: m.why, ...(m.sent ? { sent: m.sent } : {}) });
          } catch (err) { log.warn(`[channels] ${rec.id}/${convId}: a record could not be matched for ${pkOf(w.principal)} — skipped: ${(err && err.message) || err}`); }
        }
        if (!hits.length) continue;
        for (const h of hits) union.add((h.record && h.record.id) || h);
        per.push({ item, hits });
      } catch (err) { log.warn(`[channels] ${rec.id}/${convId}: the notification for ${pkOf(item.watcher && item.watcher.principal)} could not be prepared — skipped: ${(err && err.message) || err}`); }
    }
    try { noteSkips(rec, convId, fresh0, order, skips, per, owedFor); } catch (err) { log.warn(`[channels] ${rec.id}/${convId}: the judged rules' skips could not be noted: ${(err && err.message) || err}`); }
    if (!per.length) return;
    await ledger('hits', (ix) => {
      const e2 = store.index.entry(rec.id, convId, { create: false }); if (!e2) return; healP2(e2); e2.stats.hits.push({ at: t, n: union.size }); e2.stats.hits = F.pruneLedger(e2.stats.hits, t); e2.stats.hits7d = F.countSince(e2.stats.hits, t, 7);
      // each watcher measures its OWN rate too (the editor's "since" line)
      for (const { item, hits } of per) { const own = watcherRef(ix, rec, e2, item); if (own) own.stats.hits = F.pruneLedger([...(Array.isArray(own.stats.hits) ? own.stats.hits : []), { at: t, n: hits.length }], t); }
    });
    const batch = { got: new Map() };
    const cs = coalesceSeconds();
    const runs = [];
    for (const { item, hits } of per) {
      const w = item.watcher;
      const pk = pkOf(w.principal);
      // lane channel-agent-watch W5: a NEXT-TURN watcher is never woken — its hits ride its next turn (the ladder's
      // durable stash, drained at the next injection): no billed turn, no cap spent, no wake row — the woken-for
      // ledger still takes its rows (lane channel-recall-ledger) (F.deliveryModeOf is the ONE reader; a row written
      // before the choice existed reads `wake`, as it always behaved)
      if (F.deliveryModeOf(w) === 'next-turn') { runs.push(stashHits(rec, convId, hits, { item, pk, batch })); continue; }
      if (w.notify === 'digest') {
        // an INHERITED digest delivers ONCE per window for its whole scope (§7.3)
        runs.push(item.source !== 'conversation' ? queueScopeWindow(rec, convId, hits, item, { ms: w.digestMinutes * 60e3 }) : queueForWindow(rec, convId, hits, { kind: 'digest', ms: w.digestMinutes * 60e3, pk }));
        continue;
      }
      // FENCE 12: the window opens ONLY while push carries content — a poll or
      // scan pass is already a batch (r4/r6), and a kick-mode push lane's
      // records arrive by poll. Gated on the RESOLVED lane, never `caps.receive`.
      if (lane && lane.via === 'push' && lane.carryContent && cs > 0) { runs.push(queueForWindow(rec, convId, hits, { kind: 'coalesce', ms: cs * 1000, pk })); continue; }
      runs.push(wake(rec, convId, hits, { origin, pk, batch }));
    }
    // R4 verify r5: allSettled — one watcher's door throwing does not cancel
    // the siblings already dispatched (each door catches the ladder itself, so
    // a rejection here is a bug, not a refusal; it is logged, never swallowed).
    for (const s of await Promise.allSettled(runs)) if (s.status === 'rejected') log.warn(`[channels] ${rec.id}/${convId}: a notification failed unexpectedly: ${(s.reason && s.reason.message) || s.reason}`);
  }

  /**
   * lane channel-agent-watch W5: A NEXT-TURN WATCHER'S HITS — the same block a wake carries, handed to the ladder's
   * durable stash for the watcher's conversation (drained into its next turn's context); never the ladder itself, so
   * never a billed turn. A group picks its member like a wake does; nobody live ⇒ the hits wait as pending on the
   * NEXT-TURN road (`road: 'next-turn'` — the next boot's flush stashes them, never wakes; lane boot-flush-next-turn).
   * THE CARRY (lane stash-pending-live): what this watcher parked rides the NEXT hand-over to a live member, the way a
   * wake carries held hits — ONE block, the parked hits first, the fresh after; the ledger door takes every carried
   * message; the carried rows are cleared (`clearCarried`). Started by a fresh hit (here) or by a member's own turn
   * (`carryParked`), and read on the conversation's CHAIN (the boot flush and every wake read `pending` there), so two
   * doors never hand one parked row over twice. Nobody live ⇒ the parked rows stay as they are.
   * `fromPending` = a flush handing over STORED hits (`stashPending`): they are already pending, so a hold never
   * re-parks them. One batch never hands one session the same hit twice.
   */
  async function stashHits(rec, convId, hits, { item, pk, batch = null, fromPending = null, carry = false, prefer = null } = {}) {
    const en = store.index.peek(`${rec.id}/${convId}`);
    if (!en) return { ok: false, why: 'gone' };
    const w = item.watcher;
    // a fresh hit whose watcher holds parked hits goes onto the conversation's chain, where the carry reads them
    if (!fromPending && !carry && !stopped && parkedNextTurn(en, w, pk)) return billedWake({ conv: `${rec.id}/${convId}` }, () => stashHits(rec, convId, hits, { item, pk, batch, carry: true, prefer }));
    const parked = carry ? parkedNextTurn(en, w, pk) : null;
    if (carry && !parked && !hits.length) return { ok: true, n: 0, why: 'nothing-parked' };
    // THE GATE (§65): the watcher is still in effect for this principal NOW — its access (here or above) may have gone
    // since the batch was matched; a watcher no longer in effect hands nothing
    const still = stillInEffect(rec, convId, pk);
    if (!still || !still.watched) { log.log(`[channels] ${rec.id}/${convId}: ${pk} no longer watches — the next-turn notification is dropped`); return { ok: false, why: 'not-watching' }; }
    // a stop while this waited on the chain HOLDS the fresh hits (the boot flush stashes them) — never drops them
    const target = stopped ? { cid: null, why: 'stopped' } : resolveTarget(w, batch, prefer, wakeAdmitOf(en, item, { rec }));
    if (!target.cid || !deliver || typeof deliver.stashFor !== 'function') { if (!fromPending) await keepPending(rec, convId, hits, 0, pk, 'next-turn'); return { ok: false, held: true, why: target.why || 'no stash wired' }; }
    const seen = batch && batch.got ? batch.got.get(target.cid) : null;
    // the carried rows first (oldest first, as a wake carries held hits); a fresh hit that is also parked rides once
    const all = parked ? [...parked.hits, ...hits.filter((h) => !(h.record && parked.ids.has(h.record.id)))] : hits;
    // B-1ca5: a record another chain is starting for this receiver is waited for (bounded) before the mark is read
    const names = [pk, target.cid ? `→${target.cid}` : null];
    if (judgeHits(rec.id, convId, pk, target.cid, all).wait.length) await waitTaken(rec.id, convId, names, all);   // B-1ca5 part B: the verdict at this read
    if (stopped) {   // B-1ca5 round w8ghfur9h: held, never stashed after a stop (a record in flight elsewhere named to that start, as a wait that ran out)
      const fl = judgeHits(rec.id, convId, pk, target.cid, all, { ranOut: true }).kept;
      keepFor(rec.id, convId, names, pk, fl);
      if (!fromPending && !carry) await keepPending(rec, convId, withSkip(hits, skipHandedOf(rec.id, convId, names, fl)), 0, pk, 'next-turn');
      return { ok: false, held: true, why: 'stopped' };
    }
    // B-1ca5 part B — THE VERDICT at this read (after the wait: a record still in flight is KEPT): handed to this watcher or this
    // receiver ⇒ spent; in flight elsewhere ⇒ its row kept, named to that start. MUST 2 of round w5y5digbw: from this read to the
    // mark below is ONE synchronous step (the stash takes nothing — it marks); the park of a fresh hit in flight waits until after it
    const vS = judgeHits(rec.id, convId, pk, target.cid, all, { ranOut: true });
    if (parked) for (const h of vS.kept) if (h && h.record) parked.ids.delete(h.record.id);
    // round wig9owq5o — THE MUST: a row the verdict KEPT for its holder leaves the carried set the pending stash clears
    // (stashPending's clearCarried after this returns), as the wake's own carried set and the parked case — never cleared as spent
    if (fromPending && fromPending.ids) for (const h of vS.kept) if (h && h.record) fromPending.ids.delete(h.record.id);
    keepFor(rec.id, convId, names, pk, vS.kept);
    const flyS = !fromPending && !carry ? vS.kept.filter((h) => hits.includes(h) && !(parked && parked.ids.has(h.record.id))) : [];
    const parkFlying = async () => { if (!flyS.length) return; await keepPending(rec, convId, withSkip(flyS, skipHandedOf(rec.id, convId, names, flyS)), 0, pk, 'next-turn'); };
    const fresh = seen ? vS.deliver.filter((h) => !(h.record && seen.has(h.record.id))) : vS.deliver;
    const carriedNow = fromPending || parked;
    if (!fresh.length && !(parked && parked.elided)) {
      await parkFlying();
      if (parked) await store.index.update(() => { const e2 = store.index.entry(rec.id, convId, { create: false }); if (!e2) return; healP2(e2); clearCarried(e2, pk, wakeEffOf(e2), parked); }, { durable: true });   // this batch already handed them to that session
      return { ok: true, deduped: true, cid: target.cid, n: 0 };
    }
    const label = rec.label || rec.id;
    const title = humanNameOf(rec, en) || convId;   // B-c127 THE NAME LADDER (lane channel-agent-watch's next-turn wake, composed at the 2.369.202 integration)
    const inherited = item.source === 'conversation' ? null : { kind: item.source, label: item.source === 'pattern' ? F.patternSummary((patternById(item.patternId) || {}).pattern || { rules: [] }) : null };
    const text = F.renderWakeBlock({ adapterLabel: label, title, convId, hits: fresh, elided: carriedNow ? carriedNow.elided : 0, inherited, others: othersFor(wakeEffOf(en), pk), factLine: wakeFactLineOf(rec) });
    let st = null;
    const fromName = `Channels · ${label}`;
    try { st = deliver.stashFor(target.cid, { source: 'channel', kind: 'notification', fromName, text, about: stashAbout({ keys: [`${rec.id}/${convId}`], cid: target.cid }) }); }
    catch (err) { log.warn(`[channels] ${rec.id}/${convId}: the next-turn notification for ${pk} could not be stashed: ${(err && err.message) || err}`); if (!fromPending) await keepPending(rec, convId, fresh.filter((h) => !parked || !parked.hits.includes(h)), 0, pk, 'next-turn'); await parkFlying(); return { ok: false, held: true, why: 'stash-failed' }; }
    if (batch && batch.got) { const g0 = batch.got.get(target.cid) || new Set(); for (const h of fresh) if (h.record && h.record.id) g0.add(h.record.id); batch.got.set(target.cid, g0); }
    markHanded(rec.id, convId, pk, fresh, now()); markHandedTo(rec.id, convId, target.cid, fresh, now());   // B-43bc — L1: the mark (both names), written at the wake site
    await parkFlying();   // B-1ca5 part B (must 2): after the mark, never between the read and it
    const durableS = !(st && st.stored === false);   // must 3: «not stored: held in memory only» is no hand-over a restart keeps
    // the carried rows were handed over — clear those and only those (still on the chain: the next reader sees them gone)
    if (parked) { await store.index.update(() => { const e2 = store.index.entry(rec.id, convId, { create: false }); if (!e2) return; healP2(e2); clearCarried(e2, pk, wakeEffOf(e2), parked); }, { durable: true }); notify([convId]); }
    // THE LEDGER DOOR — the free stash road (lane channel-recall-ledger, B-70d2): the hits reached this conversation, so a
    // later recall of one of them is noted here too (was: no row — a next-turn watch, the agent's default, heard nothing)
    try { await store.index.update(() => { const e2 = store.index.entry(rec.id, convId, { create: false }); if (e2) noteDelivered(e2, fresh, target.cid, now(), pk, !!durableS); if (e2 && durableS) clearForReceiver(e2, target.cid, fresh, pk); }, { durable: true }); }
    catch (err) { log.warn(`[channels] ${rec.id}/${convId}: the woken-for ledger could not take the next-turn delivery for ${pk}: ${(err && err.message) || err}`); }
    log.log(`[channels] ${rec.id}/${convId}: ${fresh.length} hit(s) for ${pk} ride its next turn (next-turn notification, no wake)${parked ? ` — ${parked.hits.length} parked while nobody was live carried along` : ''}`);
    return { ok: true, stashed: true, next: true, cid: target.cid, n: fresh.length, ...(parked ? { carried: parked.hits.length } : {}), stored: st && st.stored };
  }
  /** Persist hits as PENDING (bounded, elided counted, tagged with the
   *  watcher they wait for) and arm ONE timer per (conversation, watcher)
   *  for the window; a second burst inside the window joins it. The hits are
   *  on disk before the timer exists. */
  async function queueForWindow(rec, convId, hits, { kind, ms, pk }) {
    await keepPending(rec, convId, hits, 0, pk);
    const key = `${rec.id}/${convId}|${pk}`;
    if (wakeTimers.has(key) || stopped) return;
    const startedAt = now();
    const timer = setTimeout(() => {
      wakeTimers.delete(key);
      track(flushPending(rec, convId, { kind, startedAt, pk }));
    }, Math.max(0, ms));
    if (timer.unref) timer.unref();
    wakeTimers.set(key, { timer, kind, startedAt });
  }
  // B-1ca5: `withSkip(hits, skip)` — a hits list whose `skip(h)` is judged when the row is WRITTEN (a start in flight that has
  // handed by then: that row is never written); the road stays the call's LAST argument
  const withSkip = (hits, skip) => Object.assign([...hits], { skip });
  async function keepPending(rec, convId, hits0, elided = 0, pk = null, road = 'wake') {
    await store.index.update(() => {
      const e2 = store.index.entry(rec.id, convId, { create: false });
      if (!e2) return;
      healP2(e2);
      const hits = hits0 && typeof hits0.skip === 'function' ? hits0.filter((h) => !hits0.skip(h)) : hits0;   // B-1ca5 follow-up: judged when the row is WRITTEN
      if (hits.length) parkedKeys.add(`${rec.id}/${convId}`);
      for (const h of hits) e2.pending.push({ record: h.record, why: h.why || [], ...(h.sent ? { sent: h.sent } : {}), at: now(), road, ...(pk ? { for: pk } : {}) });
      if (!pk) { e2.pendingElided += Number(elided) || 0; return; }
      if (Number(elided) > 0) e2.pendingElidedBy[pk] = (Number(e2.pendingElidedBy[pk]) || 0) + Number(elided);
      // PENDING_CAP per (conversation, watcher): the oldest of THIS watcher's go — never a hit set aside for the owner's
      // decision (r8: those live in the decision's own store; an r6 row marked `aside` in place is skipped the same way)
      const idx = [];
      e2.pending.forEach((p, i) => { if (p && p.for === pk && !p.aside) idx.push(i); });
      if (idx.length > PENDING_CAP) {
        const drop = new Set(idx.slice(0, idx.length - PENDING_CAP));
        e2.pendingElidedBy[pk] = (Number(e2.pendingElidedBy[pk]) || 0) + drop.size;
        e2.pending = e2.pending.filter((_, i) => !drop.has(i));
      }
    }, { durable: true });
  }
  /** THE ROAD OF STORED HITS (lane boot-flush-next-turn, MONEY): a pending row remembers the road it was parked on
   *  (`road: 'next-turn'` from `stashHits` — nobody was live; `'wake'` from a held wake / a window). A door may start a
   *  BILLED wake from stored hits only when BOTH say wake: the watch's delivery mode NOW (`F.deliveryModeOf`) and the
   *  road of what it carries — every row parked on the next-turn road ⇒ the free stash. A row written before the field
   *  (no `road`) is read by the watch's CURRENT mode, never defaulted to a wake (was: the boot flush billed a next-turn
   *  watch whose hits waited while nobody was live). Every door that starts a delivery from stored hits asks here
   *  first — `flushPending`, `flushScopeNow`, `scheduleBootPending` (census: scripts/test-spend-paths.mjs §10c). */
  function pendingRoadOf(w, pend) {
    if (F.deliveryModeOf(w) === 'next-turn') return 'next-turn';
    const roads = (pend && pend.roads) || [];
    return roads.length && roads.every((r) => r === 'next-turn') ? 'next-turn' : 'wake';
  }
  /** A flush's NEXT-TURN road: the stored hits go to the free stash (`stashHits`, the next-turn door) and are cleared
   *  once it took them; nobody live ⇒ they stay pending as they are. Never the ladder, never a wake row. */
  async function stashPending(rec, convId, item, pk, pend) {
    const r = await stashHits(rec, convId, pend.hits, { item, pk, fromPending: pend });
    if (!r || !r.ok) return r;
    await store.index.update(() => { const e2 = store.index.entry(rec.id, convId, { create: false }); if (!e2) return; healP2(e2); clearCarried(e2, pk, wakeEffOf(e2), pend); }, { durable: true });
    notify([convId]);
    return r;
  }
  /** WHAT WATCHER `pk` PARKED THAT RIDES THE FREE ROAD NOW (lane stash-pending-live): its stored hits when the ONE road
   *  judge (`pendingRoadOf`) says next-turn, else null — a wake road's rows wait for their own flush. The carry's only
   *  read of stored hits (`stashHits` on the conversation's chain, `carryParked` to choose what to queue). */
  function parkedNextTurn(en, w, pk, eff = null) {
    if (!en || ((!Array.isArray(en.pending) || !en.pending.length) && !elidedTotal(en))) return null;
    const pend = pendingOf(en, pk, eff || wakeEffOf(en));
    if (!pend.hits.length && !pend.elided) return null;
    return pendingRoadOf(w, pend) === 'next-turn' ? pend : null;
  }
  /** A MEMBER'S OWN TURN CARRIES WHAT ITS WATCHERS PARKED (lane stash-pending-live): a hit parked while nobody was live
   *  used to wait for the next hit or the next BOOT. The hook injection that drains the stash (agent-routes task-context
   *  / prompt-context) asks here first: every parked conversation whose watcher reaches `cid` (a member of its group,
   *  the agent named) queues a carry onto that conversation's chain — `stashHits` hands the parked hits to `cid`'s
   *  stash (free; never a wake, never a timer) and they ride this member's next injection. `parkedKeys` = the
   *  conversations a pending row was written to (keepPending, a wake's re-hold, the boot scan), pruned here when empty.
   *  Answers how many carries it queued. */
  function carryParked(cid) {
    if (stopped || !cid || !parkedKeys.size) return 0;
    let live = [];
    try { live = liveSessions() || []; } catch { live = []; }
    if (!live.some((x) => x && x.cid === cid)) return 0;   // a session not on the roster is nobody's target
    const rows0 = store.index.live();
    let n = 0;
    for (const key of parkedKeys) {
      const en = rows0[key];
      if (!en || ((!Array.isArray(en.pending) || !en.pending.length) && !elidedTotal(en))) { parkedKeys.delete(key); continue; }
      const rec = adapterRecords().adapters.find((r) => r.id === en.adapterId);
      const eff = rec ? wakeEffOf(en) : null;
      if (!eff) continue;
      for (const item of eff.watchers) {
        const pk = pkOf(item.watcher.principal);
        if (!parkedNextTurn(en, item.watcher, pk, eff)) continue;
        const t = resolveTarget(item.watcher, null, cid, wakeAdmitOf(en, item, { rec }));
        if (t.cid !== cid || !t.live) continue;
        n++;
        track(billedWake({ conv: key }, () => stashHits(rec, en.id, [], { item, pk, carry: true, prefer: cid })));
      }
    }
    return n;
  }
  /** AN INHERITED DIGEST (account / pattern grain, §7.3): the hits wait on
   *  their own conversation (persisted, bounded — the same `pending`, tagged
   *  with the watcher), and ONE timer per (SCOPE, watcher) delivers every
   *  conversation's hits of that window as ONE block — never a digest per
   *  conversation of an 800-thread account. */
  async function queueScopeWindow(rec, convId, hits, item, { ms }) {
    const pk = pkOf(item.watcher.principal);
    await keepPending(rec, convId, hits, 0, pk);
    const key = `scope:${scopeKeyOf(item, rec)}`;
    if (wakeTimers.has(key) || stopped) return;
    const startedAt = now();
    const timer = setTimeout(() => { wakeTimers.delete(key); track(flushScope(rec, item.source, item.patternId, pk, { startedAt })); }, Math.max(0, ms));
    if (timer.unref) timer.unref();
    wakeTimers.set(key, { timer, kind: 'scope-digest', startedAt });
  }
  /** Everyone else on a conversation, for a block's "also on this
   *  conversation" line: `[{name, notify?, authority}]` (R4 — two woken
   *  agents are told about each other). */
  function othersFor(eff0, pk) {
    const eff = eff0 && eff0.base ? eff0.base : eff0;   // the answer as stored (one All row, never its fan-out)
    if (!eff) return [];
    const fan = F.fanOfKey(pk);
    const self = (k) => k === pk || (fan && k === fan.root);
    const out = new Map();
    for (const a of eff.access) { const k = pkOf(a.row.principal); if (!self(k)) out.set(k, { name: a.row.principal.kind === 'everyone' ? 'all agents' : (a.row.principal.name || a.row.principal.id), authority: a.row.authority, notify: null }); }
    for (const w of eff.watchers) { const k = pkOf(w.watcher.principal); if (!self(k) && out.has(k)) out.get(k).notify = w.watcher.notify; }
    return [...out.values()];
  }
  /** r6: what a digest's header says of its span — a delivery with no window of its own (a boot's leftovers, a held digest the
   *  owner released) names its oldest hit's time (unknown ⇒ «held for an unknown time»); a window's carry of older hits too;
   *  else null (the window's own «in the last N min» is true). */
  const heldSpanOf = (oldest, startedAt) => { const x = !startedAt ? (oldest || 'unknown') : (oldest && oldest < startedAt ? oldest : null); return x === 'unknown' ? 'held for an unknown time' : x ? `held since ${OF.when(x)}` : null; };   // in the owner's zone, named (owner-facts)
  /** Deliver ONE scope digest for ONE watcher: every conversation of the
   *  account whose EFFECTIVE watcher for this principal is this grain and
   *  that holds its pending hits. Paced by THIS watcher's own ledger; a
   *  refusal keeps every hit pending. */
  async function flushScope(rec, source, patternId = null, pk = null, opts = {}) {
    if (stopped) return { ok: false, why: 'stopped' };
    const sKey = `${source === 'account' ? `acct:${rec.id}` : `pat:${patternId}`}|${pk}`;
    if (opts.also && opts.also.size) {   // r15: the held decision's ONE block holds the chain of every conversation it reads (see billedWake `roads`)
      const convs = [...opts.also].sort();
      const roads = () => { const sc = new Set([sKey]); for (const k of convs) { const eff = wakeEffOf(store.index.peek(k)); const item = eff ? eff.watchers.find((x) => itemIs(x, pk)) : null; const sk = item ? scopeKeyOf(item, rec) : null; if (sk) sc.add(sk); } return { convs, scopes: [...sc].sort() }; };
      return billedWake({ roads, settle: opts.settle }, (held) => flushScopeNow(rec, source, patternId, pk, sKey, { ...opts, holds: held.holds }));
    }
    return billedWake({ scopeOf: () => sKey, settle: opts.settle }, () => flushScopeNow(rec, source, patternId, pk, sKey, opts));
  }
  /** The scope digest's SECTION BODY — reached only through `billedWake` (see `flushScope`). `also` (lane wake-approve-card r13 —
   *  a held decision's Deliver is ONE block, one billed turn): conversation keys that ride THIS block whatever grain wakes their
   *  watcher now (a held digest's conversation the account still wakes after its rule was narrowed); this scope's watcher
   *  paces, targets and books it. */
  async function flushScopeNow(rec, source, patternId, pk, sKey, { startedAt = null, also = null, holds = null, sending = null } = {}) {
    {
      if (stopped) return { ok: false, why: 'stopped', held: true };   // the hits are pending already; the next boot delivers them
      const t = now();
      const holder = source === 'account' ? accountGrainOf(rec.id) : patternById(patternId);
      const w = storedWatcherFor(holder, pk);   // an All-agents fan-out key ⇒ that running conversation's own watcher
      if (!w) return { ok: false, why: 'not-watching' };
      const groups = [];
      const held = [];   // [{id, key, carried}]
      const spent = [];   // B-43bc third cure — L1: rows whose every record this watcher was already handed
      let others = null;
      for (const en of store.index.rowsOf(rec.id)) {   // B-dfa4 cut 1: this account's rows only
        if (!en || en.adapterId !== rec.id || !Array.isArray(en.pending) || !en.pending.length) continue;
        const eff = wakeEffOf(en);
        const item = eff ? eff.watchers.find((x) => itemIs(x, pk)) : null;
        const ownRoad = !!item && item.source === source && (source !== 'pattern' || item.patternId === patternId);
        if (!item || (!ownRoad && !(also && also.has(en.key)))) continue;
        const road = ownRoad ? null : scopeKeyOf(item, rec);
        if (!ownRoad && (!holds || (road && !holds.has(road)))) continue;   // r15: never a read outside the chains this block holds (its conversation's own chain is held for every `also` key)
        const pend0 = pendingOf(en, pk, eff);
        // B-43bc third cure — L1: the mark, read at the wake site — a record this watcher was already handed rides no digest
        // (its row leaves with this delivery, or at once when nothing else of this conversation rides it)
        // B-1ca5 r432 (主开发's skeptic — the MUST): a record another chain holds IN FLIGHT under this name is NOT handed: it stays in
        // the block (waited for below, under both names) and its row is KEPT — never counted spent and cleared at this first read
        // B-1ca5 part B: the verdict at this read (the receiver not resolved yet: the watcher's name only) — spent leaves; one in
        // flight stays in the block and is judged again after the wait
        const v0 = judgeHits(rec.id, en.id, pk, null, pend0.hits);
        const pend = v0.spent.length ? { ...pend0, hits: pend0.hits.filter((x) => !v0.spent.includes(x)) } : pend0;
        if (!pend.hits.length && !pend.elided) { if (pend0.hits.length) spent.push({ id: en.id, eff, carried: { ids: pend0.ids, elidedTagged: 0, elidedUntagged: 0 } }); continue; }
        if (pendingRoadOf(item.watcher, pend) !== 'wake') continue;   // THE ROAD (lane boot-flush-next-turn): next-turn hits wait for the boot flush's free stash, never a billed digest
        if (!others) others = othersFor(eff, pk);
        const via = ownRoad ? null : item.source === 'account' ? 'the whole account' : item.source === 'pattern' ? `the conversations matching a rule (${F.patternSummary((patternById(item.patternId) || {}).pattern || { rules: [] })})` : 'a notification set on this conversation itself';   // r15: a conversation pulled in through another road says THAT road, never the block's
        groups.push({ title: humanNameOf(rec, en) || en.id, convId: en.id, hits: pend.hits, elided: pend.elided, ...(via ? { via } : {}) });   // B-c127: the ladder
        held.push({ key: en.key, id: en.id, eff, carried: pend, admit: wakeAdmitOf(en, item, { rec }) });
      }
      const item0 = { watcher: w, source, patternId };
      const target = groups.length ? resolveTarget(w, null, null, (cid, gs, ih) => held.every((h) => h.admit(cid, gs, ih))) : { cid: null, why: 'nothing-pending' };   // lane grants-unify: a member that may hear EVERY conversation of the digest   // lane lg-group-parents (the U3c read, BLOCKER 3): + the lineage
      // B-1ca5: a record another chain is starting for this receiver is waited for (bounded), then the marks are read again
      const names = [pk, target.cid ? `→${target.cid}` : null];
      const until = Date.now() + TAKE_WAIT_MS;   // B-1ca5 follow-up (2): ONE deadline for the whole block
      if (target.cid) for (const h of held) if (judgeHits(rec.id, h.id, pk, target.cid, h.carried.hits).wait.length) await waitTaken(rec.id, h.id, names, h.carried.hits, until);   // B-1ca5 part B: the verdict at this read
      if (stopped) {   // B-1ca5 round w8ghfur9h: after a wait stop() settled the digest starts nothing; its rows stay pending, and one in flight elsewhere is named to that start
        if (target.cid) for (const h of held) keepFor(rec.id, h.id, names, pk, judgeHits(rec.id, h.id, pk, target.cid, h.carried.hits, { ranOut: true }).kept);
        return { ok: false, why: 'stopped', held: true };
      }
      // B-1ca5 part B — THE READ AFTER THE WAIT, with THE TAKE in the same synchronous step (given back by name in the `finally`
      // at this block's end unless the digest took). The verdict reads BOTH names — MUST 1 of round w5y5digbw: this read asked
      // only the RECEIVER's mark, so a record the block handed to another member of the same watcher rode again. Handed to this
      // watcher or this receiver ⇒ spent (its row goes with what was handed); in flight past the wait ⇒ its row KEPT, named to
      // that start; a conversation left with nothing leaves the block
      let take = null;
      if (target.cid) for (let i = groups.length - 1; i >= 0; i--) {
        const g = groups[i], h = held[i];
        const vR = judgeHits(rec.id, h.id, pk, target.cid, g.hits, { ranOut: true, take: take || true });
        take = vR.ticket;
        if (vR.deliver.length === g.hits.length) continue;
        const ids = new Set([...h.carried.ids].filter((id) => !vR.kept.some((x) => x && x.record && x.record.id === id)));
        keepFor(rec.id, h.id, names, pk, vR.kept);   // B-1ca5 follow-up (1)
        if (!vR.deliver.length && !g.elided) { spent.push({ id: h.id, eff: h.eff, carried: { ids, elidedTagged: 0, elidedUntagged: 0 } }); groups.splice(i, 1); held.splice(i, 1); continue; }
        g.hits = vR.deliver; h.carried = { ...h.carried, hits: vR.deliver, ids };
      }
      try {
      if (spent.length) await store.index.update(() => { for (const x of spent) { const e2 = store.index.entry(rec.id, x.id, { create: false }); if (!e2) continue; healP2(e2); clearCarried(e2, pk, x.eff, x.carried); } }, { durable: true });
      if (!groups.length) return { ok: false, why: 'nothing-pending' };
      const why = !target.cid ? target.why : null;
      const pace = target.cid ? F.paceVerdict((w.stats && w.stats.wakes) || [], t, F.digestCap(w)) : { ok: true };
      if (!target.cid || !pace.ok) {
        const wy = why || pace.why;
        await store.index.update((ix) => { const own = watcherRef(ix, rec, null, item0); if (own) own.stats.lastRefusal = { at: t, why: String(wy || '').slice(0, 200) }; });
        log.log(`[channels] scope digest ${sKey}: ${groups.length} conversation(s) held — ${wy}`);
        return { ok: false, why: wy, held: true };
      }
      const label = rec.label || rec.id;
      const scopeLabel = source === 'account' ? 'the whole account' : `the conversations matching a rule (${F.patternSummary(holder.pattern)})`;
      const oldest = held.some((h) => !h.carried.oldest) ? null : Math.min(...held.map((h) => h.carried.oldest));
      const text = F.renderScopeDigestBlock({ adapterLabel: label, scopeLabel, groups, windowMinutes: startedAt ? Math.max(1, Math.round((t - startedAt) / 60e3)) : w.digestMinutes, others, since: heldSpanOf(oldest, startedAt) });   // r6: the TRUE span (a boot window has no start: was «the last 60 min» for hits months old)
      const n = groups.reduce((x, g) => x + g.hits.length + (g.elided || 0), 0);
      const fromName = `Channels · ${label}`;
      const cardText = `${groups.length} conversation${groups.length === 1 ? '' : 's'}: ${n} message${n === 1 ? '' : 's'} — digest`;
      const wk0 = { at: t, n, cid: target.cid, ok: true, lane: 'reserved', why: null, refused: null, digest: true, grain: source, conversations: groups.length, p: pk };
      const resId = await reserveWake(rec, null, item0, wk0);
      if (!resId) { log.log(`[channels] scope digest ${sKey}: ${groups.length} conversation(s) held — the ledger could not take the row`); return { ok: false, why: 'ledger-unwritable', held: true }; }
      let r = null;
      if (typeof sending === 'function' && deliver && typeof deliver.deliverToConversation === 'function') { try { await sending(); } catch (err) { r = { ok: false, reason: `the press could not record its send: ${(err && err.message) || err}`, refused: 'error' }; } }   // lane bl-msg B-84b4: the held press's stamp, BEFORE the send (see wakeNow)
      if (r) { /* held */ } else if (!deliver || typeof deliver.deliverToConversation !== 'function') r = { ok: false, reason: 'no delivery ladder wired', refused: 'unwired' };
      else {
        try { r = await deliver.deliverToConversation(target.cid, text, { kind: 'notification', spendReason: 'channel-message', fromName, cardText }); }
        catch (err) { r = { ok: false, reason: `ladder threw: ${(err && err.message) || err}`, refused: 'error' }; }
      }
      const ok = !!(r && r.ok);
      let stashed = false, stashKept = false;   // B-1ca5 part B (must 3): stashKept = the stash STORED it (a restart keeps it)
      // R4 verify r2: re-ask after the ladder's await (see wakeNow) — a scope
      // digest refused after its watcher lost access is dropped, never stashed
      const wNow = ok ? w : storedWatcherFor(source === 'account' ? accountGrainOf(rec.id) : patternById(patternId), pk);
      const still = ok ? IN_EFFECT : { watched: !!wNow, targetGone: !!wNow && target.via === 'group' && !groupStillHas(w, target.cid) };
      const stillWatched = ok || still.watched;
      const targetGone = !ok && still.watched && still.targetGone;   // r3: the member died — the hits stay pending for the group's next digest
      if (!ok && !stillWatched) log.log(`[channels] scope digest ${sKey}: ${pk} lost its notification while the digest was in flight — the refused block is not stashed`);
      if (targetGone) log.log(`[channels] scope digest ${sKey}: ${target.cid} left group ${pk} while the digest was in flight — ${n} hit(s) held for the group's next digest`);
      if (!ok && stillWatched && !targetGone && deliver && typeof deliver.stashFor === 'function') { try { const st = deliver.stashFor(target.cid, { source: 'channel', kind: 'notification', fromName, text, about: stashAbout({ keys: held.map((h) => h.key), cid: target.cid, wake: true }) }); stashed = true; stashKept = !(st && st.stored === false); if (st && st.stored === false) log.warn(`[channels] ${target.cid}: ${st.why}`); } catch (err) { log.warn(`[channels] stash failed: ${(err && err.message) || err}`); } }
      const words = ok ? { why: null, refused: null } : refusalWords(still, r, 'digest');
      const wk = { ...wk0, ok, lane: ok ? (r.lane || 'message') : (stashed ? 'stash' : 'none'), why: words.why, refused: words.refused };
      // B-43bc — L1: the mark (both names), written at the wake site (B-1ca5: over its takes). B-1ca5 follow-up (主开发 r362): marked
      // and settled BEFORE the durable write below, as the wake does — the write's clearKept clears only for a ticket that HANDED
      if (ok || stashed) { for (const h of held) { markHanded(rec.id, h.id, pk, h.carried.hits, t); markHandedTo(rec.id, h.id, target.cid, h.carried.hits, t); } tookIt(take); }
      try { await store.index.update((ix) => {
        const own = watcherRef(ix, rec, null, item0);
        if (own) finalizeRow(own, resId, wk, t);
        if (target.via === 'group' && target.cursor !== null) rotationsOf(ix)[w.principal.id] = target.cursor;
        if (!(ok || stashed)) return;
        for (const h of held) {
          const e2 = store.index.entry(rec.id, h.id, { create: false });
          if (!e2) continue;
          healP2(e2);
          clearCarried(e2, pk, h.eff, h.carried);
          e2.stats.wakes.push({ ...wk, n: h.carried.hits.length + h.carried.elided });   // B-43bc smalls: what THIS digest handed here (a record the receiver already had is left out — its row cleared, never counted)
          e2.stats.wakes = F.pruneLedger(e2.stats.wakes, t);
          noteDelivered(e2, h.carried.hits, target.cid, t, pk, !!(ok || stashKept));   // THE LEDGER DOOR — the digest road (lane channel-recall-engine-leg): EVERY conversation the digest carried (was: single-conversation wakes only — a recall after a digest said nothing)
          if (ok || stashKept) clearKept(e2, take, h.id);   // B-1ca5 follow-up (1): the rows waiters kept for this digest, in the same durable write — only on a hand-over a restart keeps (must 3)
          if (ok || stashKept) clearForReceiver(e2, target.cid, h.carried.hits, pk);   // B-1ca5 round w8ghfur9h: the same receiver's rows on other roads, in the same write (must 3: durable only)
        }
      }, { durable: true }); } catch (err) { log.warn(`[channels] scope digest ${sKey}: the ledger could not take the outcome — the reservation stays counted: ${(err && err.message) || err}`); }
      log.log(`[channels] scope digest ${sKey} → ${target.name || target.cid}: ${groups.length} conversation(s), ${n} hit(s) — ${ok ? `delivered via ${r.lane || 'message'}` : `${stashed ? 'stashed for the next turn' : 'held'}: ${(r && r.reason) || 'refused'}`}`);
      notify(held.map((h) => h.key));
      return { ok, stashed, cid: target.cid, n, conversations: groups.length };
      } finally { giveBack(take); }   // B-1ca5: a digest that did not take gives its takes back, by name
    }
  }
  /** Deliver everything pending on one conversation for ONE watcher (`pk`)
   *  — or, without `pk`, for every watcher holding pending hits — as ONE
   *  wake each (a digest block for a digest window or a boot leftover; a
   *  wake block that says "N in this window" for a coalesced burst). */
  async function flushPending(rec, convId, { kind = 'coalesce', startedAt = null, pk = null, settle = null, sending = null } = {}) {
    if (stopped) return { ok: false, why: 'stopped' };
    // the read of `pending` happens INSIDE the conversation's serial section
    // (see serialWake): a flush queued behind a direct wake sees what that
    // wake left, never what it was about to carry
    const once = settleOnce(settle);   // r16: under the wake's own chains when it runs one, else still under the conversation's
    return billedWake({ conv: `${rec.id}/${convId}`, settle: once }, async () => {
      const results = [];
      const en0 = store.index.peek(`${rec.id}/${convId}`);
      const eff0 = wakeEffOf(en0);
      if (!en0 || !eff0) return { ok: false, why: 'nothing-pending' };
      const pks = pk ? [pk] : eff0.watchers.map((x) => pkOf(x.watcher.principal));
      for (const p of pks) {
        const en = store.index.peek(`${rec.id}/${convId}`);
        const eff = wakeEffOf(en);
        const item = eff ? eff.watchers.find((x) => itemIs(x, p)) : null;
        if (!en || !item) continue;
        const pend = pendingOf(en, p, eff);
        if (!pend.hits.length && !pend.elided) continue;
        // THE ROAD (lane boot-flush-next-turn, MONEY): hits a next-turn watch parked while nobody was live ride the free
        // stash — the boot flush used to bill them as a wake (`spendReason: channel-message`) on a watch that asked never to be woken
        if (pendingRoadOf(item.watcher, pend) === 'next-turn') { results.push(await stashPending(rec, convId, item, p, pend)); continue; }
        const n = pend.hits.length + pend.elided;
        const seconds = startedAt ? (now() - startedAt) / 1000 : 0;
        results.push(await billedWake({ scopeOf: () => scopeFor(rec, convId, p), settle: once }, () => wakeNow(rec, convId, pend.hits, {
          elided: pend.elided, fromPending: pend, pk: p, sending,   // lane bl-msg B-84b4: the held press's stamp before its send
          digest: kind === 'digest' || kind === 'boot',
          windowMinutes: kind === 'digest' ? (item.watcher.digestMinutes || F.DEFAULT_DIGEST_MINUTES) : Math.max(1, Math.round(seconds / 60)),
          since: kind === 'boot' ? heldSpanOf(pend.oldest, null) : startedAt ? heldSpanOf(pend.oldest, startedAt) : null,   // r6: a boot's leftovers (no window) or hits older than this window say since when
          coalesced: kind === 'coalesce' && n > 1 ? { n, seconds } : null,
        })));
      }
      if (!results.length) return { ok: false, why: 'nothing-pending' };
      return { ...results[0], results };
    });
  }
  /** Who is woken: the agent named, or the group's next live member (§7.3
   *  round-robin, the cursor in the index). A group with no live member is
   *  "keep for the next turn", NEVER "wake them all". `batch` (R4) = the
   *  sessions THIS batch already reached (`got`: cid → record ids): a group
   *  prefers a member the batch has not reached yet. */
  function resolveTarget(w, batch = null, prefer = null, admit = null) {
    let live = [];
    try { live = liveSessions() || []; } catch (err) { log.warn(`[channels] liveSessions threw: ${(err && err.message) || err}`); }
    if (w.principal.kind === 'agent') {
      const s = live.find((x) => x && x.cid === w.principal.id);
      return { cid: w.principal.id, name: (s && s.name) || w.principal.name || w.principal.id, via: 'agent', live: !!s, cursor: null };
    }
    // ALL AGENTS (lane everyone-principal): a fan-out item names its ONE running conversation; the stored All row
    // itself is never a target (the wake paths read the fan-out — this answer is the fail-closed one)
    if (w.principal.kind === 'everyone') {
      const cid = F.fanTargetOf(w.principal);
      const s = cid ? live.find((x) => x && x.cid === cid) : null;
      if (!cid) return { cid: null, name: null, via: 'everyone', live: false, cursor: null, why: 'all agents — no running conversation named (kept for the next pass)' };
      return { cid, name: (s && s.name) || w.principal.name || cid, via: 'everyone', live: !!s, cursor: null };
    }
    // lane reply-to-sent: a group MEMBER's item (the per-member fan-out) names its one member — never the round-robin
    const mt = F.fanTargetOf(w.principal);
    if (mt) { const s = live.find((x) => x && x.cid === mt); return { cid: mt, name: (s && s.name) || w.principal.member || mt, via: 'group', live: !!s, cursor: null }; }
    // lane grants-unify: the group's members are THE model's answer — `admit` (channels-access wakeAdmitOf: the watch row's
    // entry for this group, its `except` honoured, the member's reach re-asked when an exception decides it) or, without
    // one, `admits` over the group alone — a member the owner left out is never the round-robin's pick (never billed)
    const inhOf = (x) => (Array.isArray(x.inherited) ? x.inherited.map(String) : []);   // lane lg-group-parents U3c: the member's lineage (the roster's)
    const all = live.filter((x) => x && x.cid && (typeof admit === 'function' ? admit(String(x.cid), Array.isArray(x.groups) ? x.groups.map(String) : [], inhOf(x)) : GM.admits([{ door: 'channel-watch', resource: '-', to: [GM.fromChannelPrincipal(w.principal)].filter(Boolean), except: [] }], { conversationKey: String(x.cid), groupIds: Array.isArray(x.groups) ? x.groups.map(String) : [], inheritedGroupIds: inhOf(x) }).ok)).map((x) => x.cid);
    if (prefer && all.includes(prefer)) { const s = live.find((x) => x.cid === prefer); return { cid: prefer, name: (s && s.name) || prefer, via: 'group', live: true, cursor: null }; }   // lane stash-pending-live: the member whose turn carries
    const got = batch && batch.got ? batch.got : null;
    const fresh = got ? all.filter((c) => !got.has(c)) : all;
    const members = fresh.length ? fresh : all;
    const rot = store.index.table('rotations') || {};   // B-f32b: a read of one cursor
    const pick = F.pickRoundRobin(members, Number(rot[w.principal.id]) || 0);
    if (!pick.id) return { cid: null, name: null, via: 'group', live: false, cursor: null, why: `no live session in group ${w.principal.name || w.principal.id} — kept for its next turn` };
    const s = live.find((x) => x.cid === pick.id);
    return { cid: pick.id, name: (s && s.name) || pick.id, via: 'group', live: true, cursor: pick.cursor };
  }

  // WAKES ON ONE CONVERSATION RUN ONE AT A TIME (2026-09-16, the P4 verifier):
  // after a restart the boot flush (5 s) and the first tick's pass (5 s) both
  // read `pending` before either had cleared it, so the same held hits went
  // out twice — two billed turns. The second wake now reads the index only
  // after the first has removed what it carried. R4: every watcher of one
  // conversation queues on this ONE chain, in the order onFresh enqueued them.
  const wakeChains = new Map();   // `${adapterId}/${convId}` | `scope:<grain>|<pk>` → the tail of the wakes queued on it
  // PRIVATE to `billedWake` (R4 verify r4): no other site may take a chain by hand.
  function serialWake(key, fn) {
    const prev = wakeChains.get(key) || Promise.resolve();
    const run = prev.then(() => fn(), () => fn());
    const tail = run.then(() => {}, () => {}).then(() => { if (wakeChains.get(key) === tail) wakeChains.delete(key); });
    wakeChains.set(key, tail);
    return run;
  }
  // AN INHERITED GRAIN'S WAKES RUN ONE AT A TIME TOO (2026-09-26, lane R2
  // verify, critical): an account / pattern watcher has ONE pace ledger for
  // many conversations, and `wakeNow` reads it (paceVerdict) BEFORE the
  // ladder's await and writes it AFTER — so the wakes of a burst, serialized
  // only per CONVERSATION, all passed the check on the same stale ledger: one
  // pass bringing news to 100 conversations under a cap of 5 started 100
  // billed turns whenever the ladder took more than ~2 ms (the real one
  // always does). A grain's wake also queues on its SCOPE's chain — the same
  // key `flushScope` holds, R4: per (scope, PRINCIPAL), because each watcher
  // has its own ledger (two watchers of one account never wait on each
  // other, and neither can pass the other's cap) — so the check and the
  // write of one wake can never straddle another's. Order: conversation,
  // then scope (flushScope takes the scope alone), so no two chains wait on
  // each other.
  //
  // THE ONE DOOR TO A BILLED CHANNEL TURN (R4 verify r4, 2026-09-27 — the
  // fourth strike of "check-then-write across an await" in this campaign:
  // R2's wake cap, S2's credit count, R5's token bucket, R4's receipt —
  // every round a NEW billed-wake writer sat outside the serialized section).
  // `billedWake(keys, fn)` is the ONLY way a section body (`wakeNow`,
  // `flushScopeNow`, `receiptNow`) is entered: it takes the conversation's
  // chain, then — resolved INSIDE that section, never before it — the
  // watcher's scope chain, and runs `fn` there. The cap READ, the ledger
  // RESERVATION (before the ladder) and its FINALIZE (after) all happen
  // inside `fn`. A scope that MOVED while the wake waited for it (the owner
  // re-grained the watcher) is re-taken under the new key, a few times, so
  // the section always holds the chain of the ledger it reads.
  // test-channels-engine ⑫ is the census: every ladder call with a channel
  // reason and every ledger write is lexically inside a section body, and
  // every section body is called only as `billedWake`'s `fn`.
  const SCOPE_MOVED = Symbol('scope-moved');
  const SCOPE_BOUNCE_MAX = 4;
  // ONE BLOCK OVER SEVERAL ROADS (lane wake-approve-card r15 — the r13 acceptance, skep-r13-race.mjs: a held decision's ONE
  // Deliver block read the rows of conversations whose watcher is woken through ANOTHER chain — the account's scope, or a
  // conversation row's own — while holding only its own scope's; a window flush on that chain read the same rows during the
  // ladder's await, and the same held messages went out in TWO billed turns). `roads()` names every chain the block reads
  // NOW — `convs`: each of its conversations' own chains (fixed: the decision's), `scopes`: the block's scope + each
  // conversation's road scope — and they are taken ONE fixed order: every conversation chain (sorted), then every scope
  // chain (sorted, resolved inside — the order above: conversation, then scope). A scope that moved while the block waited is
  // re-taken (SCOPE_BOUNCE_MAX); `fn` gets the scope chains it HOLDS (`holds`) and reads no conversation outside them.
  // THE CALLER'S WRITE UNDER THE SAME HOLD (lane wake-approve-card r16 — the r15 acceptance, skep-w2-rehold.mjs: a held
  // decision put the rows its refused block had not carried back on its card in a write AFTER the block released its chains;
  // a window flush queued on one of them read the same rows first and billed them, and the card still held them — billed again
  // at the next Deliver). `settle(result)` runs after `fn`, BEFORE any chain this door took is released (a throw in `fn` settles
  // `{ok: false}` and is re-thrown; a throw in `settle` is said, never the result's): no wake queued behind sees a state between.
  function billedWake({ conv = null, scopeOf = null, roads = null, settle = null }, fn0) {
    const fn = typeof settle !== 'function' ? fn0 : (h) => {
      const done = async (r) => { try { await settle(r); } catch (err) { log.warn(`[channels] a billed wake's settle failed: ${(err && err.message) || err}`); } return r; };
      return Promise.resolve().then(() => fn0(h)).then(done, async (err) => { await done({ ok: false, why: (err && err.message) || String(err) }); throw err; });
    };
    if (typeof roads === 'function') {
      const take = (keys, i, run) => (i < keys.length ? serialWake(keys[i], () => take(keys, i + 1, run)) : run());
      const inside = async () => {
        for (let bounce = 0; ; bounce++) {
          const want = roads().scopes;
          const r = await take(want.map((k) => `scope:${k}`), 0, () => (bounce < SCOPE_BOUNCE_MAX && roads().scopes.join('\n') !== want.join('\n') ? SCOPE_MOVED : fn({ conv: null, scope: null, holds: new Set(want) })));
          if (r !== SCOPE_MOVED) return r;
        }
      };
      return take(roads().convs, 0, inside);
    }
    const inner = async () => {
      for (let bounce = 0; ; bounce++) {
        const sk = typeof scopeOf === 'function' ? scopeOf() : null;
        if (!sk) return fn({ conv, scope: null });
        const r = await serialWake(`scope:${sk}`, () => (bounce < SCOPE_BOUNCE_MAX && scopeOf() !== sk ? SCOPE_MOVED : fn({ conv, scope: sk })));
        if (r !== SCOPE_MOVED) return r;
      }
    };
    return conv ? serialWake(conv, inner) : inner();
  }
  /** r16: a caller's `settle` that runs at most once (flushPending hands it to the wake's door and to its own: the innermost hold settles). */
  const settleOnce = (f) => { if (typeof f !== 'function') return null; let done = false; return async (r) => { if (done) return; done = true; await f(r); }; };
  /** The scope chain of watcher `pk` on this conversation, read NOW (null = the conversation grain, whose chain is its conversation's). */
  const scopeFor = (rec, convId, pk) => { const eff = wakeEffOf(store.index.peek(`${rec.id}/${convId}`)); const item = eff ? eff.watchers.find((x) => itemIs(x, pk)) : null; return item ? scopeKeyOf(item, rec) : null; };
  function wake(rec, convId, freshHits, opts = {}) { return billedWake({ conv: `${rec.id}/${convId}`, scopeOf: () => scopeFor(rec, convId, opts.pk) }, () => wakeNow(rec, convId, freshHits, opts)); }
  let wakeSeq = 0;
  /** RESERVE THE LEDGER ROW BEFORE THE BILL (R4 verify r4, money): the
   *  watcher's ledger takes the row (`reserved`) inside the section BEFORE
   *  the ladder is asked; the ladder's answer then FINALIZES that same row
   *  (`finalizeRow`, by id). A reservation that cannot be written is a HOLD
   *  — no row, no bill (a store that could not take the row used to be billed
   *  without bound: the write came after the ladder, so a failing write left
   *  the cap at zero forever); a finalize that fails leaves the reservation
   *  COUNTED (fail closed: one slot burnt, never one turn uncounted). */
  async function reserveWake(rec, convId, item, row) {
    const id = `${row.at}-${++wakeSeq}`;
    try {
      await store.index.update((ix) => {
        const e2 = convId ? store.index.entry(rec.id, convId, { create: false }) : null;
        const own = watcherRef(ix, rec, e2, item);
        if (!own) throw new Error('the watcher is gone');
        // R4 verify r5: {bootId, pid} rides the reservation so a crash's ghost
        // (a reserved row never finalized, from a previous boot) is releasable.
        own.stats.wakes = F.pruneLedger([...(Array.isArray(own.stats.wakes) ? own.stats.wakes : []), { ...row, id, reserved: true, bootId: BOOT_ID, pid: process.pid }], row.at);
      }, { durable: true });
      return id;
    } catch (err) { log.warn(`[channels] ${rec.id}${convId ? '/' + convId : ''}: the ledger could not take the wake's row — held, not billed: ${(err && err.message) || err}`); return null; }
  }
  /** The reserved row becomes the final one (found by id; appended if the ledger was pruned under it). */
  function finalizeRow(own, id, row, t) {
    const list = Array.isArray(own.stats.wakes) ? own.stats.wakes : [];
    const i = list.findIndex((x) => x && x.id === id);
    if (i >= 0) list[i] = { ...row, id }; else list.push({ ...row, id });
    own.stats.wakes = F.pruneLedger(list, t);
    own.stats.lastRefusal = null;
  }
  /** Is a group's target session STILL one of its live members? (a session that
   *  left the group while its wake was in flight is not stashed for) */
  function groupStillHas(w, cid) {
    if (!w || w.principal.kind !== 'group') return true;
    let live = []; try { live = liveSessions() || []; } catch { return false; }
    // lane grants-unify: THE model's answer (a member of the group NOW), never a hand-written membership test
    return live.some((x) => x && x.cid === cid && GM.admits([{ door: 'channel-watch', resource: '-', to: [GM.fromChannelPrincipal(w.principal)].filter(Boolean), except: [] }], { conversationKey: String(cid), groupIds: Array.isArray(x.groups) ? x.groups.map(String) : [], inheritedGroupIds: Array.isArray(x.inherited) ? x.inherited.map(String) : [], groupsUnreadable: x.inherited === null }).ok);   // lane lg-group-parents U3c
  }
  /** R4 verify r2: is the watcher `pk` of this conversation STILL in effect
   *  (its access + notification rows, read fresh) and its target still
   *  addressable? Asked AFTER the ladder's await, before a refused block is
   *  filed into the principal's durable stash. R4 verify r3: TWO answers,
   *  not one — `watched` (the rows are in effect) and `targetGone` (the group
   *  MEMBER this wake was sent to is no longer a live member of the group).
   *  A dead member is not a removed notification: the group still stands
   *  and its hits are HELD for the next wake, which the round-robin routes
   *  to another member. Read as one boolean, a member dying mid-wake dropped
   *  the batch as "access removed" with four live members watching. */
  const IN_EFFECT = Object.freeze({ watched: true, targetGone: false });
  function stillInEffect(rec, convId, pk, target) {
    const eff = wakeEffOf(store.index.peek(`${rec.id}/${convId}`));   // a fan-out target that stopped running is no longer watched
    const item = eff ? eff.watchers.find((x) => itemIs(x, pk)) : null;
    if (!item) return { watched: false, targetGone: false };
    return { watched: true, targetGone: !!(target && target.via === 'group' && !groupStillHas(item.watcher, target.cid)) };
  }
  /** The refused row's two words for the ledger: why + the closed `refused` code. */
  const refusalWords = (still, r, unit) => (!still.watched
    ? { why: `notification removed while the ${unit} was in flight`, refused: 'access-removed' }
    : still.targetGone ? { why: `the group member woken left the group while the ${unit} was in flight — held for the next ${unit}`, refused: 'member-gone' }
      : { why: String((r && r.reason) || 'refused').slice(0, 200), refused: (r && r.refused) || null });

  /**
   * THE WAKE — one delivery for one batch of hits, for ONE watcher (`pk`).
   * Says why (the rule strings ride the block and the log), is paced by THAT
   * watcher's daily cap, goes through the ladder with
   * `spendReason:'channel-message'` (the authorizer inside it charges the
   * slot it authorized), and stashes what the ladder refuses. Records the
   * attempt on the conversation's history and the watcher's ledger either
   * way. Reached ONLY through `wake()` / `flushPending()` (the serial
   * section — the conversation's, and for an inherited grain its scope's).
   */
  async function wakeNow(rec, convId, freshHits, { origin = null, coalesced = null, elided = 0, digest = false, windowMinutes = null, since = null, fromPending = null, pk = null, batch = null, sending = null } = {}) {
    const t = now();
    const en = store.index.peek(`${rec.id}/${convId}`);
    const eff = wakeEffOf(en);
    const item = eff ? eff.watchers.find((x) => itemIs(x, pk)) : null;
    if (!en || !item) return { ok: false, why: 'not-watching' };
    // R4 verify r4: a wake queued behind one in flight when the engine STOPPED
    // is not started — its fresh hits are held for the next boot (two billed
    // turns used to start after stop(), into a process on its way out)
    if (stopped) { if (!fromPending) await keepPending(rec, convId, freshHits, elided, pk); return { ok: false, why: 'stopped', held: true }; }
    const w = item.watcher;
    // the pace ledger of THIS WATCHER (per principal, per grain — never one
    // per conversation of a scope, never one shared by two watchers)
    const paceWakes = (w.stats && w.stats.wakes) || [];
    // HELD HITS RIDE THE NEXT WAKE. A batch the pacing cap or an empty group
    // held is PENDING on the index; a later direct wake carries it along
    // (oldest first), so a hold is a delay and never a drop. Only the NEW
    // hits are re-held on a refusal — the carried ones are already there.
    const carried = fromPending || pendingOf(en, pk, eff);
    const hits = fromPending ? [...freshHits] : [...carried.hits, ...freshHits];
    const newElided = fromPending ? 0 : elided;
    const allElided = fromPending ? carried.elided : elided + carried.elided;
    const target = resolveTarget(w, batch, null, wakeAdmitOf(en, item, { rec }));
    // ONE BATCH NEVER BILLS ONE SESSION TWICE (R4): a session this batch
    // already reached through another watcher (a named agent, a group's
    // round-robin) is sent only the hits it has not seen — none left ⇒ no
    // wake at all, the carried hits counted as delivered.
    const already = batch && batch.got && target.cid ? batch.got.get(target.cid) : null;
    if (already) {
      const unseen = hits.filter((h) => !(h.record && already.has(h.record.id)));
      if (!unseen.length && !allElided) {
        await store.index.update(() => { const e2 = store.index.entry(rec.id, convId, { create: false }); if (!e2) return; healP2(e2); clearCarried(e2, pk, eff, carried); }, { durable: true });
        log.log(`[channels] ${rec.id}/${convId}: ${pk} — this batch already reached ${target.cid} through another notification; not woken twice`);
        return { ok: true, deduped: true, cid: target.cid, n: 0 };
      }
      hits.splice(0, hits.length, ...unseen);
    }
    // B-1ca5: a record ANOTHER CHAIN is starting for this watcher or this receiver (taken before its ladder await, not yet
    // handed) is waited for, bounded; then the mark is read again — handed ⇒ left out; given back ⇒ startable
    const names = [pk, target.cid ? `→${target.cid}` : null];
    if (judgeHits(rec.id, convId, pk, target.cid, hits).wait.length) await waitTaken(rec.id, convId, names, hits);   // B-1ca5 part B: the verdict at this read
    // B-1ca5 round w8ghfur9h: a wait that stop() settled — what is left of the block is HELD (as the stop path at the top), never started
    if (stopped) {
      if (!fromPending) {   // a record still in flight elsewhere is named to that start and parked only if it has not handed by write time
        const fl = judgeHits(rec.id, convId, pk, target.cid, freshHits, { ranOut: true }).kept;
        keepFor(rec.id, convId, names, pk, fl);
        await keepPending(rec, convId, withSkip(freshHits, skipHandedOf(rec.id, convId, names, fl)), elided, pk, 'wake');
      }
      return { ok: false, why: 'stopped', held: true };
    }
    // B-43bc — L1, THE MARK, read HERE (the wake site), never by a caller, once the target is resolved: a record THIS
    // WATCHER was already handed on this conversation, or one THIS RECEIVING conversation was already handed here through
    // ANY watcher row or road (the fourth cure, 主开发 19:23Z) — or one this block would carry twice (its pending row and the
    // same record fresh) — goes once; nothing left ⇒ no wake, the carried rows done
    const fresh0 = freshHits;
    let flyFresh = [];
    let handedNow = () => false;   // B-1ca5 follow-up: a kept fresh hit's late park is skipped once a start that held it handed (skipHandedOf)
    // B-1ca5 part B — THE VERDICT at this read, with THE TAKE in the same synchronous call (a receiver resolved: both names;
    // given back by name in the `finally` at this function's end unless the start took)
    const vW = judgeHits(rec.id, convId, pk, target.cid, hits, { ranOut: true, take: target.cid ? true : null });
    const verdictW = new Map();
    for (const k of ['deliver', 'kept', 'spent']) for (const h of vW[k]) verdictW.set(h, k);
    { const vF = judgeHits(rec.id, convId, pk, target.cid, freshHits.filter((h) => !verdictW.has(h)), { ranOut: true, own: vW.ticket }); for (const k of ['deliver', 'kept', 'spent']) for (const h of vF[k]) verdictW.set(h, k); }   // round wig9owq5o: its own take never reads as another's flight   // a fresh hit the batch left out of `hits`
    const take = vW.ticket;
    try {
    {
      const once = new Set();
      const had = new Set(hits.filter((h) => { const id = h && h.record ? h.record.id : null; if (id === null || id === undefined) return false; if (once.has(String(id)) || verdictW.get(h) !== 'deliver') return true; once.add(String(id)); return false; }));
      if (had.size) {
        // B-1ca5: a record still in flight elsewhere past the bound is left out WITHOUT its row cleared (that start may yet fail)
        const fly = [...had].filter((h) => h && h.record && verdictW.get(h) === 'kept');
        for (const h of fly) if (carried && carried.ids) carried.ids.delete(h.record.id);
        flyFresh = fromPending ? [] : fly.filter((h) => fresh0.includes(h));
        keepFor(rec.id, convId, names, pk, fly);   // B-1ca5 follow-up (1): the start in flight clears them when it hands
        handedNow = skipHandedOf(rec.id, convId, names, flyFresh);
        freshHits = freshHits.filter((h) => !had.has(h) && verdictW.get(h) === 'deliver');
        hits.splice(0, hits.length, ...hits.filter((h) => !had.has(h)));
        if (!hits.length && !allElided) {
          await store.index.update(() => { const e2 = store.index.entry(rec.id, convId, { create: false }); if (!e2) return; healP2(e2); clearCarried(e2, pk, eff, carried); }, { durable: true });
          if (flyFresh.length) await keepPending(rec, convId, withSkip(flyFresh, handedNow), 0, pk, 'wake');   // B-1ca5: still in flight elsewhere — kept, never dropped
          log.log(`[channels] ${rec.id}/${convId}: ${pk} — ${had.size} record(s) already handed to this watcher or to ${target.cid || 'its receiver'}; not handed twice`);
          return { ok: true, deduped: true, cid: target.cid || null, n: 0 };
        }
      }
    }
    if (!target.cid) {
      if (!fromPending) await keepPending(rec, convId, freshHits, newElided, pk);
      await noteRefusal(rec, convId, target.why, t, item);
      log.log(`[channels] ${rec.id}/${convId}: ${hits.length + allElided} hit(s) held for ${pk} — ${target.why}`);
      return { ok: false, why: target.why, held: true };
    }
    // B-1ca5: THE TAKE was made in the verdict's call above (the same step as the read; part B)
    if (flyFresh.length) await keepPending(rec, convId, withSkip(flyFresh, handedNow), 0, pk, 'wake');   // B-1ca5: still in flight elsewhere — kept, never dropped
    // lane webhook-l1-server: THE PER-PATH WAKE BUDGET (design-webhook §6) — a conversation whose options declare
    // `wakesPerHour` wakes at most that many times an hour across ALL its watchers, judged BEFORE the watcher's own pace.
    // A refusal is a HOLD like a paced one; its words name the path and whom it woke (the owner's panel and the agent's
    // refusal line — the caller's receipt never hears of it).
    const budget = pathBudgetVerdict(rec, convId, en, t);
    if (!budget.ok) {
      if (!fromPending) await keepPending(rec, convId, freshHits, newElided, pk);
      await noteRefusal(rec, convId, budget.why, t, item);
      log.log(`[channels] ${rec.id}/${convId}: ${hits.length + allElided} hit(s) held for ${pk} — ${budget.why}`);
      return { ok: false, why: budget.why, held: true, budget: true };
    }
    // PACING (layer one, §7.4) — a refusal here is a HOLD, never a drop.
    const pace = F.paceVerdict(paceWakes, t, F.digestCap(w));
    if (!pace.ok) {
      if (!fromPending) await keepPending(rec, convId, freshHits, newElided, pk);
      await noteRefusal(rec, convId, pace.why, t, item);
      log.log(`[channels] ${rec.id}/${convId}: ${hits.length + allElided} hit(s) held for ${pk} — ${pace.why}`);
      return { ok: false, why: pace.why, held: true };
    }
    const label = rec.label || rec.id;
    const title = humanNameOf(rec, en) || convId;   // B-c127 THE NAME LADDER: the id only when nothing else is known (the reply hint keeps it for the CLI)
    const whys = [...new Set(hits.flatMap((h) => h.why || []))];
    const inherited = item.source === 'conversation' ? null : { kind: item.source, label: item.source === 'pattern' ? F.patternSummary((patternById(item.patternId) || {}).pattern || { rules: [] }) : null };
    const others = othersFor(eff, pk);
    const text = digest
      ? F.renderDigestBlock({ adapterLabel: label, title, convId, hits, elided: allElided, windowMinutes: windowMinutes || w.digestMinutes, since })   // r6: `since` — held hits say their true span
      : F.renderWakeBlock({ adapterLabel: label, title, convId, hits, elided: allElided, coalesced, inherited, others, factLine: wakeFactLineOf(rec) });
    const fromName = `Channels · ${label}`;
    const n = hits.length + allElided;
    // B-c127: the card opens with the conversation's NAME (its ref makes it the link) and says who wrote — a mail's sender
    const senders = [...new Set(hits.map((h) => (h.record && h.record.author && peerName(String(h.record.author.name || ''), 60)) || '').filter(Boolean))];
    const fromWords = senders.length ? ` from ${senders.slice(0, 3).join(', ')}${senders.length > 3 ? ` +${senders.length - 3}` : ''}` : '';
    const cardText = `${CR.nameOf([title], convId)}: ${n} message${n === 1 ? '' : 's'}${fromWords} — ${F.whyText(whys)}${coalesced && coalesced.n > 1 ? ` (${coalesced.n} in ${Math.round(coalesced.seconds)} s, one wake)` : ''}`;
    const channel = CR.refOf({ adapterId: rec.id, convId, name: title, account: label, vendor: rec.kind });
    // a direct wake that carries a window's held hits IS that window's
    // delivery — its timer would otherwise fire into an empty (or worse, a
    // refilled) pending and the panel would show a window that is over
    if (!fromPending && (carried.ids.size || carried.elided)) clearWakeTimer(`${rec.id}/${convId}|${pk}`);
    // THE ROW BEFORE THE BILL (see reserveWake): no row ⇒ no ladder call ⇒ the hits are held; R3 (§23): it NAMES whom it reached (the first screen's tag "→ <name>"), bounded
    const wk0 = { at: t, n, cid: target.cid, name: target.name ? String(target.name).slice(0, 80) : null, ok: true, lane: 'reserved', why: null, refused: null, whys: whys.slice(0, 8), digest: !!digest, grain: item.source, p: pk };
    const resId = await reserveWake(rec, convId, item, wk0);
    if (!resId) {
      if (!fromPending) await keepPending(rec, convId, freshHits, newElided, pk).catch(() => {});
      await noteRefusal(rec, convId, 'the ledger could not take the wake\'s row — held', t, item).catch(() => {});
      return { ok: false, why: 'ledger-unwritable', held: true };
    }
    let r = null;
    // lane bl-msg B-84b4 (ruled B): `sending` = the held press's durable stamp, written BEFORE the send — a stop inside the send's await cannot tell sent from not sent, so the boot's re-held rows say «may already have reached» (channels-access reconcilePressIn); a stamp that cannot be written holds the send
    if (typeof sending === 'function' && deliver && typeof deliver.deliverToConversation === 'function') { try { await sending(); } catch (err) { r = { ok: false, reason: `the press could not record its send: ${(err && err.message) || err}`, refused: 'error' }; } }
    if (r) { /* held: the stamp is the send's precondition */ } else if (!deliver || typeof deliver.deliverToConversation !== 'function') {
      r = { ok: false, reason: 'no delivery ladder wired', refused: 'unwired' };
    } else {
      // THE ONE UNATTENDED-TURN DOOR (fence 2). The ladder asks the spend
      // authorizer with THIS reason, charges the identity it authorized and
      // releases its hold in its own finally; nothing is added beside it.
      try { r = await deliver.deliverToConversation(target.cid, text, { kind: 'notification', spendReason: 'channel-message', fromName, cardText, channel }); }
      catch (err) { r = { ok: false, reason: `ladder threw: ${(err && err.message) || err}`, refused: 'error' }; }
    }
    const ok = !!(r && r.ok);
    let stashed = false, stashKept = false;   // B-1ca5 part B (must 3): stashKept = the stash STORED it (a restart keeps it)
    // R4 verify r2 (2026-09-27): THE LADDER IS AN AWAIT — re-ask whether this
    // watcher is STILL in effect before its refused block is stashed for the
    // principal's next turn. The owner removing A's access while A's wake sat
    // inside the ladder (a spend hold, a remote peer-post) used to file the
    // record's text into A's durable stash, drained hours later into a session
    // that no longer held access. A refused wake for a principal that lost its
    // notification at the last await is DROPPED by name, never stashed.
    const still = ok ? IN_EFFECT : stillInEffect(rec, convId, pk, target);
    const stillWatched = ok || still.watched;
    // R4 verify r3: the member a GROUP wake was sent to died / left the group
    // while the wake sat in the ladder — the group is still watching, so the
    // hits are HELD (pending) for its next wake, never stashed for a session
    // that is gone and never dropped as "access removed".
    const targetGone = !ok && still.watched && still.targetGone;
    if (!ok && !stillWatched) log.log(`[channels] ${rec.id}/${convId}: ${pk} lost its notification while the wake was in flight — the refused block is not stashed`);
    if (targetGone) log.log(`[channels] ${rec.id}/${convId}: ${target.cid} left group ${pk} while its wake was in flight — ${hits.length + allElided} hit(s) held for the group's next wake`);
    if (!ok && stillWatched && !targetGone && deliver && typeof deliver.stashFor === 'function') {
      // The ladder's own durable stash: drained into the agent's next
      // context injection (renderMsgStash), so a refusal loses nothing.
      try { const st = deliver.stashFor(target.cid, { source: 'channel', kind: 'notification', fromName, text, about: stashAbout({ keys: [`${rec.id}/${convId}`], cid: target.cid, wake: true }) }); stashed = true; stashKept = !(st && st.stored === false); if (st && st.stored === false) log.warn(`[channels] ${target.cid}: ${st.why}`); } catch (err) { log.warn(`[channels] stash failed: ${(err && err.message) || err}`); }
    }
    if ((ok || stashed) && batch && batch.got) { const g0 = batch.got.get(target.cid) || new Set(); for (const h of hits) if (h.record && h.record.id) g0.add(h.record.id); batch.got.set(target.cid, g0); }
    if (ok || stashed) { markHanded(rec.id, convId, pk, hits, t); markHandedTo(rec.id, convId, target.cid, hits, t); tookIt(take); }   // B-43bc — L1: the mark (the watcher's name and the receiver's), written at the wake site (B-1ca5: over its takes)
    const words = ok ? { why: null, refused: null } : refusalWords(still, r, 'wake');
    const wk = { ...wk0, ok, lane: ok ? (r.lane || 'message') : (stashed ? 'stash' : 'none'), why: words.why, refused: words.refused };
    try { await store.index.update((ix) => {
      const e2 = store.index.entry(rec.id, convId, { create: false });
      if (!e2) return;
      healP2(e2);
      e2.stats.wakes.push({ ...wk, id: resId });
      e2.stats.wakes = F.pruneLedger(e2.stats.wakes, t);
      if (ok || stashed) noteDelivered(e2, hits, target.cid, t, pk, !!(ok || stashKept));   // THE LEDGER DOOR — the wake road: billed, or refused and stashed (lane channel-record-revisions)
      if (ok || stashKept) clearKept(e2, take, convId);   // B-1ca5 follow-up (1): the rows waiters kept for this start, in the same durable write — only on a hand-over a restart keeps (must 3)
      if (ok || stashKept) clearForReceiver(e2, target.cid, hits, pk);   // B-1ca5 round w8ghfur9h: the same receiver's rows on other roads, in the same write
      e2.stats.lastRefusal = null;
      const own = watcherRef(ix, rec, e2, item);
      if (own) finalizeRow(own, resId, wk, t);
      // the pending hits this wake CARRIED were delivered (or durably
      // stashed) — clear those and only those; with no ladder wired at all
      // they stay pending until one is
      if (ok || stashed) clearCarried(e2, pk, eff, carried);
      else if (!stillWatched) clearCarried(e2, pk, eff, carried);   // nobody waits for them any more (prunePending would drop them next)
      else if (!fromPending) {
        for (const h of freshHits) e2.pending.push({ record: h.record, why: h.why || [], at: t, road: 'wake', for: pk });
        if (freshHits.length) parkedKeys.add(`${rec.id}/${convId}`);
        if (Number(newElided) > 0) e2.pendingElidedBy[pk] = (Number(e2.pendingElidedBy[pk]) || 0) + Number(newElided);
      }
      if (target.via === 'group' && target.cursor !== null) rotationsOf(ix)[w.principal.id] = target.cursor;
    }, { durable: true }); } catch (err) { log.warn(`[channels] ${rec.id}/${convId}: the ledger could not take the wake's outcome — the reservation stays counted: ${(err && err.message) || err}`); }
    log.log(`[channels] wake ${rec.id}/${convId} → ${target.name || target.cid}: ${n} hit(s) (${F.whyText(whys)})${coalesced && coalesced.n > 1 ? `, ${coalesced.n} coalesced in ${Math.round(coalesced.seconds)} s` : ''}${digest ? ', digest' : ''} — ${ok ? `delivered via ${r.lane || 'message'}` : `${stashed ? 'stashed for the next turn' : 'held'}: ${(r && r.reason) || 'refused'}`}`);
    notify([convId]);
    return { ok, stashed, cid: target.cid, n, why: ok ? null : ((r && r.reason) || 'refused'), refused: ok ? null : refusalWords(still, r, 'wake').refused, held: targetGone || undefined };
    } finally { giveBack(take); }   // B-1ca5: a start that did not take gives its takes back, by name (one that took is done already)
  }
  async function noteRefusal(rec, convId, why, t, item = null) {
    await store.index.update((ix) => {
      const e2 = store.index.entry(rec.id, convId, { create: false });
      if (!e2) return;
      healP2(e2);
      e2.stats.lastRefusal = { at: t, why: String(why || '').slice(0, 200) };
      if (item) { const own = watcherRef(ix, rec, e2, item); if (own) own.stats.lastRefusal = { at: t, why: String(why || '').slice(0, 200) }; }
    });
  }
  // ══════════════════════════════════════════════════════════════════════════
  // THE COMPOSITION ROOT (lane dc-channels-seams, rv-channels-core C11). Three families left this closure verbatim —
  // channels-access.js (policy / reach / requests / directory / grants / the agent's reads), channels-outbound.js (the
  // outbox: propose / compose / decide / approve / send / receipts / reconcile / sweeps) and channels-auth.js (credential
  // resolution, the consent flows, reauthorize, the identity door, the account verbs). Each is `create(engineCtx)` over THIS
  // one object: the engine names every field a family may read; a family's answer is merged back in, so a family
  // created later reads an earlier one's doors here and an earlier one reads a later one's at call time.
  // ══════════════════════════════════════════════════════════════════════════
  const engineCtx = {
    agentTitle, agentId, agentEnvelope, KEY_FILE, CUSTOM_KEY, PENDING_FLOW_TTL_MS, DUPLICATE_FIELDS, INBOX_KEY, i18nKey, INBOX_SOURCE, RESOLVED_BY,
    RECONCILE_SECONDS, ESTIMATE_CAP, registry, liveSessions, log, now, userTodos, serverSetting, broadcast, deliver, integrations, mountClients,
    fetchFn, store, box, flows, signState, consentRowOf, consentDepsOf, agentsWanted, resolveIntegration, rowOf, live, paceCarry, BOOT_ID,
    adapterRecords, saveAdapters, refusedScopesOf, morePendingOf, pendingScopesOf, tokensFor, adapterFor, refreshAuth, tiers, agentShareRefusal, affordable, vendor, isWatched,
    laneOf, EMPTY_SCAN, pass, effectiveConvCaps, rejudgeConvCaps, rawFactsOf, ownRecordOf, viewOf, agentCopy, humanNameOf, accountsBrief, conversationName,
    presetsOf, clientFieldDecls, customClientView, vendorNameOf, adapterView, notify, disarmPush, syncPushLanes, kick, known, budgetRefusal,
    dropLive, outlived, reactionsPerMin, threadIxOf, vocabularyOf, reactionsFor, withView, offerNow, NOT_A_THREAD, threadRead, threadRefresh,
    rxBackedOff, rxBackoffRefusal, notePages, noteRxRateLimit, appendSides, react, unreact, recallMessage, vendorSearch, aroundFor, refreshConvCaps, retractUnsaved,
    retractFailure, track, wakeTimers, clearWakeTimer, coalesceSeconds, billedWake, pathBudgetVerdict, collectWindowMs,
    flushScope, flushPending,   // lane wake-approve-card r6: a held digest the owner releases is delivered through the same flush (channels-access decideHeld)
    speakSignin, retractSignin, landSignin,   // lane channel-reauth-visible: the dead sign-in's ONE item (an unfinished consent re-asserts it; a removal / a disconnect ends it); lane lark-refresh-stall r2: a landing VERIFIES
    clientSwapCheck,   // B-166e part 2 (1): a re-authorize / a connect under a company preset recounts its key's client-swap item
    judgedRoadFor,   // lane judged-watch-state: the watch answers' judged-road line (channels-access)
    CG,              // lane grants-unify: the channel doors' rows (src/server/channels-grants.js)
    get stopped() { return stopped; },
    get timer() { return timer; },
  };
  const {
    mayUseFor,   // unit what-it-may-use (channels-access)
    policyFor, authorityCapsFor, healP2, rotationsOf, filterFor, assignmentView, pendingOf, clearCarried, elidedTotal, statsView, wakeLatencyFor,
    accountGrainOf, patternsOf, patternById, pkOf, legacyConvAssignment, convGrainOf, convFacts, effectiveFor, fanTargets, wakeEffOf,
    storedWatcherFor, itemIs, scopeKeyOf, watcherRef, accessRowView, watcherView, eligibleAboveView, grainView, reachFor, reachWalkOf, groupsOfSession, inheritedOfSession, liveGroupsOf, convFor,
    stillSees, effectiveForAccount, searchFor, readAroundFor, setPolicy, setReach, reachView, request, requestView, decideRequest, directoryLists,
    setAgentDirectory, agentWatch, agentUnwatch, agentWatchesFor, listFor, reachCountFor, signinExpiredFor, readFor, readForAsync, readThreadFor, statusFor, proposalsListFor, setGrain, setAccess, setWatchers, removePattern,
    setAssignment, setScopeAssignment, accessFor, accessForStats, estimateScope, migrateAggregated, migrateGrants, setFilter, estimateFilter,
    previewRule, membersNow, wakeAdmitOf, expireWatchRequests, withdrawWatchRequest, reconcileAsks, completeGrainActs, healGrainRows, grainActsOwedNow, agentWatchCount, wakeHeldAt, grainReadAt, grainReadLive, heldRead, resurfacePointers, openAccessPointers, holdAside,
  } = Object.assign(engineCtx, ChannelsAccess.create(engineCtx));
  const {
    honestyLineFor, proposalsFor, stashAbout, stashGate, outboxView, sendStartsTurn, outboxAttachment, filesSweep, propose, proposeReaction, proposeRecall, compose, composeEach,
    approve, reject, onProposal, withdrawProposal, resendRest, replaceProposal, noteReceiptStash, noteReceiptWakeFell, reconcileReceiptFates, reconcile, sweepSending, sweepReplaces,
    receipt, expireSweep, pointerSync, learnSentFiles, filesOfferFor, releaseHeld, stopHeld, collectReceipt, stopCollect,
  } = Object.assign(engineCtx, ChannelsOutbound.create(engineCtx));
  const {
    clientFor, resolverFor, credentialFactsFor, credentialFacts, offeredCredentials, defaultCredentialKey, credentialLabelFor, connectableFor,
    newRecord, mountClientsFor, viewOptions, startOAuth, oauthStatus, oauthCancel, consentLandingOf, oauthLanding, oauthCallback, connect, reauthorize,
    recordOrThrow, safeFlow, finishAuth, narrowAuth, oauthNarrow, cancelAuth, onAuthDone, disconnect, referencesOf, remove, purgeAgain, setupView, duplicate,
    setLabel, setCustomSecret, adapterConfig, inlineLegacyClient, scheduleInline, inlineLegacyClients, stampIdentities, stampCredentialKeys,
    setEnabled, setAccountPolicy, setSenderHonesty, setOptions,
    connectOffer, connectOffers, connectTaught, consentChainOf,
  } = Object.assign(engineCtx, ChannelsAuth.create(engineCtx));

  const EXPIRY_SWEEP_MS = 60e3;
  let lastExpirySweep = 0;
  let offStash = deliver && typeof deliver.onStash === 'function'
    ? deliver.onStash((ev, cid, entries, extra) => { noteReceiptStash(ev, cid, entries, extra).catch((err) => log.warn(`[channels] receipt fate update failed: ${(err && err.message) || err}`)); })
    : null;
  // lane paced-wake-retry (D6): a decider's wake the pace held and the park could not send — the card and the owner hear it
  let offRetryFell = deliver && typeof deliver.onRetry === 'function'
    ? deliver.onRetry((ev, cid, e, extra) => { if (ev === 'fell' && e && e.producer === 'stash-wake' && e.meta && e.meta.ref) noteReceiptWakeFell(e.meta.ref, cid, extra).catch((err) => log.warn(`[channels] receipt ${e.meta.ref}: the fallen wake could not be noted: ${(err && err.message) || err}`)); })
    : null;
  // verify r3 (IDENTITY): the stash gate — what this engine filed for an agent's next turn is re-judged at every read
  let offStashGate = deliver && typeof deliver.registerStashGate === 'function' ? deliver.registerStashGate(stashGate) : null;

  /** Boot: hits left pending by a restart (a window that never fired) are
   *  delivered as ONE digest per (conversation, watcher) shortly after start
   *  — an inherited digest's leftovers as ONE scope digest per (scope,
   *  watcher). Hits nobody waits for any more are left to `prunePending`.
   *  r6 (主开发: «a billed delivery nobody clicked says its age or asks»): each delivery the boot would start is judged by the
   *  AGE of what it carries — its oldest hit parked longer than F.HELD_AGE_WINDOWS of the watcher's window (a day for a 60-min
   *  digest) is NOT delivered by itself: its hits are set aside for ONE For-you decision (channels-access holdAside — deliver /
   *  discard, the person verdict), never a burst of months-old turns; a younger one is delivered with its true span. */
  function scheduleBootPending() {
    const live = store.index.live();
    const plan = new Map();   // r6: the boot's deliveries — key → {key, kind, rec, item, pk, convs:[{key, id, title, ids, elidedTagged, elidedUntagged}], oldest, n, unknown}
    const joinPlan = (key, kind, rec, item, pk, en, pend) => {
      const p0 = plan.get(key) || { key, kind, rec, item, pk, convs: [], oldest: Infinity, n: 0, unknown: false };
      p0.convs.push({ key: en.key, id: en.id, title: humanNameOf(rec, en) || en.id, ids: [...pend.ids], elidedTagged: pend.elidedTagged, elidedUntagged: pend.elidedUntagged });
      if (pend.oldest) p0.oldest = Math.min(p0.oldest, pend.oldest); else p0.unknown = true;
      p0.n += pend.hits.length + pend.elided;
      plan.set(key, p0);
    };
    for (const k of Object.keys(live)) {
      const en0 = live[k];
      if (!en0 || !Array.isArray(en0.pending) || (!en0.pending.length && !elidedTotal(en0))) continue;
      parkedKeys.add(k);   // lane stash-pending-live: what nobody live takes at the boot flush, a member's turn carries later
      const en = store.index.peek(k);   // B-f32b: the rows holding hits are copied, never the index
      const eff = wakeEffOf(en);
      if (!eff || !eff.watchers.length) continue;
      const rec = adapterRecords().adapters.find((r) => r.id === en.adapterId);
      if (!rec) continue;
      for (const item of eff.watchers) {
        const pk = pkOf(item.watcher.principal);
        const pend = pendingOf(en, pk, eff);
        if (!pend.hits.length && !pend.elided) continue;
        if (item.source !== 'conversation' && item.watcher.notify === 'digest' && pendingRoadOf(item.watcher, pend) === 'wake') {
          // an inherited digest's leftovers go out as ONE scope digest (a next-turn road's go to flushPending ⇒ the free stash)
          const sk = `scope:${scopeKeyOf(item, rec)}`;
          if (wakeTimers.has(sk)) continue;
          joinPlan(sk, 'scope', rec, item, pk, en, pend);
          continue;
        }
        const key = `${en.key}|${pk}`;
        if (wakeTimers.has(key)) continue;
        if (pendingRoadOf(item.watcher, pend) !== 'wake') { armBoot(key, () => flushPending(rec, en.id, { kind: 'boot', pk })); continue; }   // the free stash — no age to ask about
        joinPlan(key, 'conversation', rec, item, pk, en, pend);
      }
    }
    const t = now();
    for (const p0 of plan.values()) {
      if (F.heldTooOld(p0.item.watcher, p0.unknown ? null : p0.oldest, t)) { track(holdAside(p0)); continue; }   // r6: too old to deliver by itself ⇒ the owner decides
      if (p0.kind === 'scope') armBoot(p0.key, () => flushScope(p0.rec, p0.item.source, p0.item.patternId, p0.pk, {}));
      else armBoot(p0.key, () => flushPending(p0.rec, p0.convs[0].id, { kind: 'boot', pk: p0.pk }));
    }
  }
  /** One boot delivery, BOOT_PENDING_DELAY_MS after start. */
  function armBoot(key, run) {
    const timer = setTimeout(() => { wakeTimers.delete(key); track(run()); }, BOOT_PENDING_DELAY_MS);
    if (timer.unref) timer.unref();
    wakeTimers.set(key, { timer, kind: 'boot', startedAt: now() });
  }

  function tick() {
    if (stopped || indexHeld()) return;   // B-f276: paused while the index is held
    // The push lanes follow the resolver's answer on every tick: armed when
    // wanted, stopped when not (an option, a switch, a credential changed).
    syncPushLanes().catch((err) => console.warn('[channels] push lanes sync failed:', err && err.message));
    // P3: the outbox TTL sweep, once a minute (a proposal nobody decided on
    // expires with a receipt — §9.1).
    if (now() - lastExpirySweep >= EXPIRY_SWEEP_MS) { lastExpirySweep = now(); track(expireSweep()); track(filesSweep().catch((err) => log.warn(`[channels] the attachments sweep failed: ${(err && err.message) || err}`))); track(expireWatchRequests().catch((err) => log.warn(`[channels] the wake-ask lifetime sweep failed: ${(err && err.message) || err}`))); }   // lane wake-approve-card r3: a wake ask has a lifetime
    const t = now();
    for (const rec of adapterRecords().adapters) {
      if (rec.enabled === false) continue;
      const e = adapterFor(rec);
      if (Drain.hasRequests(e.dq) && !e.passing && !e.drainTimer) pokeDrain(rec, e);   // r5 safety net: a waiter is never stranded past one tick
      if (t < e.nextAt) continue;
      // An account that is not connected is re-asked once a minute, never
      // every tick (a pass for it costs no request, but nothing is due).
      const st = e.authState;
      if (st && st.state !== 'connected') { if (e.passing || t - e.lastIdleAt < 60e3) continue; e.lastIdleAt = t; pass(rec.id).catch((err) => console.warn('[channels] pass failed:', err && err.message)); continue; }
      // 2026-09-26: DUE PER CONVERSATION — the cadence each row resolves
      // (`caps.cadenceFor`: the owner's override, else hot / warm / cold by
      // activity, the push safety net folded in) is the SAME number its chip
      // claims. The budget is the account's, in the vendor's unit: an
      // exhausted window waits for the next minute and the card says so.
      // lane lark-search-poll: a quiet account whose change feed is due runs a pass too (else the feed never runs)
      const otherDue = discoveryDue(rec, e, t) || e.dueNow.size > 0 || feedDue(rec, e, t);
      const dl = otherDue ? null : dueList(rec, e, t, { turnMax: DUE_TURN_MAX });
      if (dl && dl.notReady) continue;   // B-dfa4 cut 3: its due index is being built in slices (NOT READY, by name) — a later tick reads it
      const due = otherDue || dl.length > 0;
      if (!due) { if (dl && dl.more) dueRecheck(rec); continue; }   // B-dfa4 cut 3b: the turn's heads all re-keyed, more behind them
      if (e.passing) { e.timerDue = true; continue; }   // r5 verify: busy while due — the pass in flight (or the next drain) does the timer's work, a request storm cannot starve the due list
      if (!affordable(rec, e)) { const w = dl || dueList(rec, e, t, { turnMax: DUE_TURN_MAX }); if (!w.notReady) e.waiting = w.more ? w.lateTotal : w.length; continue; }
      pass(rec.id).catch((err) => console.warn('[channels] pass failed:', err && err.message));
    }
  }

  // B-dfa4 cut 3b: THE TURN'S HEADS ALL RE-KEYED, MORE BEHIND THEM. The due turn takes the DUE_TURN_MAX most overdue keys;
  // each key is a LOWER bound (a tier only relaxes), so all of them can turn out not due after all (re-keyed to their true
  // instant, they leave the head) while truly due rows wait past them: the list is empty though `more`. The account is then
  // asked again on the NEXT turn of the loop — one more turn of re-keys each, never a 5 s tick each — until a due row comes
  // out (a pass is started, as the tick would) or none waits: the release found it in one pass.
  const dueRechecking = new Set();
  function dueRecheck(rec) {
    if (stopped || dueRechecking.has(rec.id)) return;
    dueRechecking.add(rec.id);
    const mj = dueMerging.get(rec.id);   // B-dfa4 cut 3c: a merge in flight — ask again when it lands, never every turn meanwhile
    const next = mj && mj.promise ? (fn) => mj.promise.then(() => setImmediate(fn), () => setImmediate(fn)) : (fn) => setImmediate(fn);
    next(() => {
      dueRechecking.delete(rec.id);
      const r0 = adapterRecords().adapters.find((r) => r.id === rec.id);
      const e = r0 && live.get(r0.id), t = now();
      if (stopped || !r0 || r0.enabled === false || !e) return;   // removed or disabled meanwhile: nothing to ask
      rec = r0;
      if (e.passing) { e.timerDue = true; return; }
      const dl = dueList(rec, e, t, { turnMax: DUE_TURN_MAX });
      if (dl.notReady) return;   // its index is being built: a later tick reads it
      if (!dl.length) { if (dl.more) dueRecheck(rec); return; }
      if (!affordable(rec, e)) { e.waiting = dl.more ? dl.lateTotal : dl.length; return; }
      pass(rec.id).catch((err) => console.warn('[channels] pass failed:', err && err.message));
    });
  }

  /**
   * THE OWNER'S OWN NEWEST MESSAGE, for rows that predate the field (R3 §23):
   * `selfAt` is stamped as records arrive; a conversation active in the last
   * two days that has never been stamped gets it derived ONCE from its log
   * tail (the owner's reply of this morning must reach the attention list on
   * the day of the update). One conversation per turn of the event loop,
   * after boot, never blocking it; a row stamped 0 is never re-read; the rows
   * that turned out to hold one are said in one partial broadcast.
   */
  async function healSelfAt({ windowMs = SELF_AT_WINDOW_MS, tail = 200, plan: planned = null } = {}) {
    const t = now();
    // B-dfa4 cut 3: at boot the plan is the boot sweep's (selfAtPlanned, the same rule read once with the censuses)
    const plan = Array.isArray(planned) ? planned : Object.values(store.index.live()).filter((en) => selfAtPlanned(en, t, windowMs)).map((en) => en.key);
    const found = [];
    for (const key of plan) {
      if (stopped) break;
      await new Promise((r) => setImmediate(r));
      const i = key.indexOf('/');
      const sa = selfAtOf(store.readTail(key.slice(0, i), key.slice(i + 1), { limit: tail }));
      try {
        await store.index.update(() => { const en = store.index.entry(key.slice(0, i), key.slice(i + 1), { create: false }); if (en && !('selfAt' in en)) en.selfAt = sa; });
      } catch (err) { log.warn(`[channels] selfAt heal stopped: ${(err && err.message) || err}`); break; }
      if (sa) found.push(key);
    }
    if (found.length && !stopped) notify(found);
    return { planned: plan.length, found: found.length };
  }
  /** R4 verify r2: NOTIFICATION ROWS WITHOUT ACCESS AT THEIR GRAIN — the
   *  store invariant every write keeps, re-counted at boot (a hand edit, a
   *  copy of a store from another version). The PURE reader (`F.grainOf`)
   *  already leaves such a row INERT; this names them once so nobody wonders
   *  why a listed notification never fires. Returns `[{grain, id, principal}]`. */
  function orphanWatchers({ rows = true } = {}) {
    const out = [];
    const check = (grain, id, raw, read) => orphansAt(grain, id, raw, read, out);
    for (const [id, g] of Object.entries(store.index.table('accountAssignments') || {})) check('account', id, g, grainReadAt(id, { kind: 'account' }));
    for (const [id, g] of Object.entries(store.index.table('patternAssignments') || {})) check('pattern', id, g, g && g.adapterId ? grainReadAt(g.adapterId, { kind: 'pattern', id }) : null);
    if (rows) for (const en of Object.values(store.index.live())) { const rd = grainReadLive(en); if (rd) check('conversation', en.key, en, rd); }   // r8: the live row, read only when it stores a row (no copy)
    return out;
  }
  /** orphanWatchers' rule for ONE grain (the boot sweep's too): its stored rows the one reader does not keep → `out`. */
  function orphansAt(grain, id, raw, read, out) {
    const rawW = Array.isArray(raw && raw.watchers) ? raw.watchers.filter((w) => w && pkOf(w.principal)) : [];
    // lane grants-unify: the grain's access is its row; a watcher its watch row does not list is inert too. lane
    // wake-approve-card r6: read by THE one reader (the access ABOVE the grain counts — F.grainOf with none named a FIRING rule
    // digest and room wake «without access at their grain» at every boot)
    const kept = new Set((read ? read.watchers : []).map((w) => pkOf(w.principal)));
    for (const w of rawW) if (!kept.has(pkOf(w.principal))) out.push({ grain, id, principal: pkOf(w.principal) });
  }
  /** r6: every grain's rows IN EFFECT, read by the one reader (`fn(row, grain, id)` for each) — the boot censuses below. r8: a
   *  conversation's through grainReadLive (the live row, never a copy; one that stores no row has none in effect). */
  function eachRowInEffect(fn, { rows = true } = {}) {
    for (const id of Object.keys(store.index.table('accountAssignments') || {})) for (const w of (grainReadAt(id, { kind: 'account' }) || { watchers: [] }).watchers) fn(w, 'account', id);
    for (const [id, g] of Object.entries(store.index.table('patternAssignments') || {})) if (g && g.adapterId) for (const w of (grainReadAt(g.adapterId, { kind: 'pattern', id }) || { watchers: [] }).watchers) fn(w, 'pattern', id);
    if (rows) for (const en of Object.values(store.index.live())) for (const w of (grainReadLive(en) || { watchers: [] }).watchers) fn(w, 'conversation', en.key);
  }
  /** R4 verify r5 (money): RELEASE THE RESERVATIONS OF A DEAD BOOT. A wake
   *  reservation (reserveWake, written before the ladder) whose `bootId` is
   *  NOT this process's and which was never finalized (`reserved === true`
   *  still) belonged to a process that has since died between the reservation
   *  and the finalize — its cap slot is held forever (24 h) with no live
   *  process to finalize it. At boot such rows are dropped, so the cap they
   *  held is freed; a reservation from THIS boot (an in-flight wake) is never
   *  touched. A legacy reservation with no `bootId` at all can only predate
   *  this fix (this boot stamps one) — it is a previous boot's and released. */
  function releaseStaleReservations() {
    let released = 0;
    const sweep = (ws) => {
      if (!Array.isArray(ws)) return;
      for (const w of ws) {
        if (!w || !w.stats) continue;
        // an All row's fan-out ledgers (one per conversation) hold reservations too
        const ledgers = [w.stats, ...(w.stats.fan && typeof w.stats.fan === 'object' ? Object.values(w.stats.fan) : [])];
        for (const l of ledgers) {
          if (!l || !Array.isArray(l.wakes)) continue;
          const before = l.wakes.length;
          l.wakes = l.wakes.filter((r) => !(r && r.reserved === true && r.bootId !== BOOT_ID));
          released += before - l.wakes.length;
        }
      }
    };
    // B-dfa4 remainder: the rows holding a STALE reservation are found READ-ONLY first (store.index.rows() touches nothing),
    // then only they are touched and swept — reaching ix.conversations inside the update was a whole-map touch at EVERY boot:
    // every kept index (the due index, the census, the row facts, the kept first read) rebuilt and the whole index rewritten
    const stale = (ws) => Array.isArray(ws) && ws.some((w) => w && w.stats && [w.stats, ...(w.stats.fan && typeof w.stats.fan === 'object' ? Object.values(w.stats.fan) : [])]
      .some((l) => l && Array.isArray(l.wakes) && l.wakes.some((r) => r && r.reserved === true && r.bootId !== BOOT_ID)));
    const staleKeys = [];
    const rows0 = store.index.rows() || {};
    for (const k of Object.keys(rows0)) { const en = rows0[k]; if (en && stale(en.watchers)) staleKeys.push(k); }   // a cheap read of each row's own field (no pair per row)
    return store.index.update((ix) => {
      const rows = store.index.rows();
      for (const k of staleKeys) { const en = rows[k]; if (!en) continue; store.index.touch(k); sweep(en.watchers); }
      for (const g of Object.values(ix.accountAssignments || {})) if (g) sweep(g.watchers);
      for (const g of Object.values(ix.patternAssignments || {})) if (g) sweep(g.watchers);
      return released;
    }).then((n) => { if (n) log.warn(`[channels] released ${n} wake reservation(s) from a previous boot (never finalized, the process is gone) — the cap they held is freed`); return n; }, (err) => { log.warn(`[channels] boot reservation release failed: ${(err && err.message) || err}`); return 0; });
  }
  /** R4 verify r5: NAME A STORED cap-0 DIGEST WATCHER ONCE. `dailyWakeCap: 0`
   *  on a `notify:'digest'` watcher is now refused at write (validateWatcher /
   *  validateAssignment); a row stored before that refusal existed would never
   *  deliver (a digest IS a paced wake). `F.digestCap` reads such a row as
   *  cap 1 so it delivers once per window — the store is NOT rewritten (the
   *  owner edits the notification to set a real cap; a silent on-disk migration
   *  would hide the choice). This names them once. */
  function capZeroDigests() {
    const out = [];
    // r6: the rows in effect as THE one reader reads them (the access above each grain included)
    eachRowInEffect((w, grain, id) => { if (capZeroRow(w)) out.push({ grain, id, principal: pkOf(w.principal) }); });
    return out;
  }
  const capZeroRow = (w) => !!(w && w.notify === 'digest' && Number(w.dailyWakeCap) === 0);   // capZeroDigests' rule (the sweep's too)
  /** 2026-09-27: the per-watcher `receiptWake` opt-in is DEPRECATED (the
   *  delivery of a receipt is chosen at the Approve / Reject action) — the
   *  watchers still carrying `true`, counted for the ONE boot line. */
  function deprecatedReceiptWakes() {
    const out = [];
    eachRowInEffect((w, grain, id) => { if (receiptWakeRow(w)) out.push({ grain, id, principal: pkOf(w.principal) }); });   // r6: the one reader
    return out;
  }
  const receiptWakeRow = (w) => !!(w && w.receiptWake === true);   // deprecatedReceiptWakes' rule (the sweep's too)

  // ── B-dfa4 cut 3: THE BOOT'S SWEEP ──────────────────────────────────────
  // start() walked every row FOUR times in its one turn for what only its log lines and the selfAt heal read: the three
  // censuses above (each row read by the one reader; capZeroDigests alone held 0.3–0.4 s of start() on 96 500 rows, measured
  // by the tree's loop-hold reader) and healSelfAt's plan. They are now ONE walk reading each row once (bootRowOf: the same
  // rules — orphansAt, capZeroRow, receiptWakeRow, selfAtPlanned): in start()'s own turn for a store of at most
  // WALK.syncRows rows, as before; for a bigger one in slices (walkSliced) over the keys at its start. A row touched meanwhile
  // is read again when it lands; a change of the grants rows (CG.generation: every row's reading by the one reader rests on
  // them) or a whole touch STARTS IT AGAIN (after BOOT_SWEEP_RESTARTS it walks in one turn, so it always lands) — what it
  // says equals the whole walks at the instant it lands. Its only readers are the three log lines and the heal, both at the
  // landing (a person's first page reads none of it). The two walks whose readers act AT ONCE stay in start()'s own turn:
  // the stale reservations' release (a wake's cap must never count a dead boot's slot) and the boot deliveries' scan
  // (parkedKeys, the boot timers) — each a cheap read of a row's own field.
  const SELF_AT_WINDOW_MS = 48 * 3600e3;
  const BOOT_SWEEP_RESTARTS = 3;
  const bootSweepStats = { sliced: 0, rows: 0, slices: 0, maxSliceMs: 0, walkMs: 0, reread: 0, restarts: 0, whole: 0, failed: 0 };
  let bootJob = null;   // the sliced sweep in flight: { touched: Set<key>, stale, gen }
  store.index.onTouch((k) => { if (!bootJob) return; if (k === null || k === undefined) bootJob.stale = true; else bootJob.touched.add(String(k)); });
  /** healSelfAt's rule: a row active in the window that was never stamped. */
  const selfAtPlanned = (en, t, windowMs = SELF_AT_WINDOW_MS) => !!(en && !('selfAt' in en) && Number(en.lastAt) > t - windowMs);
  /** ONE conversation row as the boot reads it (the one reader, once) → its census rows + whether the heal plans it, or null. */
  function bootRowOf(en, t) {
    const rd = grainReadLive(en);
    const receipt = [], capZero = [], orphans = [];
    for (const w of (rd || { watchers: [] }).watchers) {
      if (receiptWakeRow(w)) receipt.push({ grain: 'conversation', id: en.key, principal: pkOf(w.principal) });
      if (capZeroRow(w)) capZero.push({ grain: 'conversation', id: en.key, principal: pkOf(w.principal) });
    }
    if (rd) orphansAt('conversation', en.key, en, rd, orphans);
    const selfAt = selfAtPlanned(en, t);
    return (receipt.length || capZero.length || orphans.length || selfAt) ? { receipt, capZero, orphans, selfAt } : null;
  }
  /** The landing: the grains' rows (read now — a handful) first, then each row's in the map's order — the whole walks' order. */
  function bootLand(per, order) {
    const out = { receipt: [], capZero: [], orphans: [], selfAtPlan: [], failed: {} };
    try { out.orphans = orphanWatchers({ rows: false }); } catch (err) { out.failed.orphans = err; }   // each census as before: one failing says so, the others are said
    try {
      eachRowInEffect((w, grain, id) => {
        if (receiptWakeRow(w)) out.receipt.push({ grain, id, principal: pkOf(w.principal) });
        if (capZeroRow(w)) out.capZero.push({ grain, id, principal: pkOf(w.principal) });
      }, { rows: false });
    } catch (err) { out.failed.receipt = out.failed.capZero = err; }
    for (const k of order) {
      const r = per.get(k);
      if (!r) continue;
      out.receipt.push(...r.receipt); out.capZero.push(...r.capZero); out.orphans.push(...r.orphans);
      if (r.selfAt) out.selfAtPlan.push(k);
    }
    return out;
  }
  /** THE BOOT'S SWEEP → { sync: result } for a small store (this turn), else { promise } of the result (null once stopped).
   *  result = { receipt, capZero, orphans } as deprecatedReceiptWakes / capZeroDigests / orphanWatchers say them, and
   *  selfAtPlan (healSelfAt's). `syncRows` / `sliceMs` / `onSlice`: a suite's (WALK's by default). */
  let bootSweeping = null;   // the sliced sweep in flight: a second call joins it (one sweep at a time — bootJob is one)
  function bootSweep({ syncRows = WALK.syncRows, sliceMs = WALK.sliceMs, onSlice = WALK.onSlice } = {}) {
    if (bootSweeping) return { promise: bootSweeping };
    let err0 = null;
    const visitor = (per, rows, t) => (k) => {
      const en = rows[k];
      if (!en) { per.delete(k); return; }
      let r = null;
      try { r = bootRowOf(en, t); } catch (err) { bootSweepStats.failed++; if (!err0) err0 = err; }
      if (r) per.set(k, r); else per.delete(k);
    };
    const said = (out) => { if (err0) log.warn(`[channels] boot census: ${bootSweepStats.failed} row(s) could not be read (${(err0 && err0.message) || err0}) — counted as none`); return out; };
    const n = Object.keys(store.index.rows()).length;
    if (n <= syncRows) {
      const t0 = Date.now(), t = now(), rows = store.index.rows(), keys = Object.keys(rows), per = new Map();
      keys.forEach(visitor(per, rows, t));
      const out = bootLand(per, keys);
      bootSweepStats.rows = keys.length; bootSweepStats.walkMs = Date.now() - t0;
      return { sync: said(out) };
    }
    const promise = (async () => {
      await new Promise((r) => setImmediate(r));   // nothing of it in the caller's turn (start())
      const t0 = Date.now();
      for (let attempt = 0; ; attempt++) {
        if (stopped) return null;
        const t = now(), rows = store.index.rows(), keys = Object.keys(rows), per = new Map();
        const job = { touched: new Set(), stale: false, gen: CG.generation() };
        bootJob = job;
        const visit = visitor(per, rows, t);
        let done;
        if (attempt >= BOOT_SWEEP_RESTARTS) { log.warn(`[channels] the boot sweep was started again ${attempt} times (whole-map writes or grants changes) — swept in one turn (${keys.length} rows)`); const s0 = Date.now(); keys.forEach(visit); done = true; bootSweepStats.whole++; bootSweepStats.slices++; bootSweepStats.maxSliceMs = Math.max(bootSweepStats.maxSliceMs, Date.now() - s0); }
        else done = (await walkSliced(keys, visit, { what: 'boot-sweep', sliceMs, onSlice, stats: bootSweepStats, alive: () => !stopped && !job.stale && CG.generation() === job.gen })).done;
        if (bootJob === job) bootJob = null;
        if (stopped) return null;
        if (!done || job.stale || CG.generation() !== job.gen) { bootSweepStats.restarts++; continue; }   // a whole touch / a grants change: AGAIN
        // the rows touched meanwhile, read again as they stand now (a removed one leaves, one born since is read)
        const s1 = Date.now();
        for (const k of job.touched) { bootSweepStats.reread++; visit(k); }
        const out = bootLand(per, Object.keys(store.index.rows()));
        bootSweepStats.maxSliceMs = Math.max(bootSweepStats.maxSliceMs, Date.now() - s1);
        bootSweepStats.sliced++; bootSweepStats.rows = keys.length; bootSweepStats.walkMs = Date.now() - t0;
        return said(out);
      }
    })();
    bootSweeping = promise;
    promise.then(() => { if (bootSweeping === promise) bootSweeping = null; }, () => { if (bootSweeping === promise) bootSweeping = null; });
    return { promise };
  }
  function start() {
    if (timer || stopped) return;
    if (indexHeld()) {   // B-f276: no tick, no boot pass, no push lane while a family is held
      sayPaused();
      // A2 (r487): THE START ON READ — when every held family has read again (taken in place), this SAME start runs once; the index
      // and the poll stamps never read again in a life, so a hold of theirs waits for the next start of VibeSpace
      if (!startOnRead) { startOnRead = true; store.whenRead(CHAN_FAMILIES, () => { startOnRead = false; pausedSaid = false; start(); }); }
      return;
    }
    starts++;   // B-f276 A3 (r566 #5): the start that ran (the leg: a held small family lifts ⇒ the engine starts, once)
    timer = setInterval(tick, 5000);
    if (timer.unref) timer.unref();
    // lane lg-group-parents (B-526c): an Access-dialog act the stop cut short (on disk in the grants rows, its index copy still in the pace) is completed FIRST — queued on the index before anything this boot reads a grain through it; a boot that owes any part sweeps after it (every other boot sweeps in this turn, as before)
    const owedAtBoot = grainActsOwedNow(), completing = completeGrainActs(owedAtBoot).catch((err) => log.warn(`[channels] boot: the grain completion failed: ${(err && err.message) || err}`));
    track(completing);
    // r2541 (a): AFTER the completion (a row that carries is today's road), a grants row an older release rewrote short takes what it
    // carries from the index's copy — once a row, said by name (channels-access healGrainRows)
    track(completing.then(() => healGrainRows()).catch((err) => log.warn(`[channels] boot: the grants heal failed: ${(err && err.message) || err}`)));
    // B-5ab4 step 3 part B unit 1 (lane nl-mounts, 主开发 r6592 A5): THE OLD CACHE's ONE MOVE into the kept layout — the migrations'
    // own runner with its own ledger beside the store (never the boot's file), at most once, a failure retried at the next start;
    // off the loop in small steps (src/channel-store.js moveOldAttachments); never a delete of bytes, never a copy across disks
    if (typeof store.moveOldAttachments === 'function') {
      // its ledger read OFF the loop first (the fresh read's MUST 3): once the move is recorded, nothing synchronous runs at a start
      const MOVE_ID = '2026-11-b5ab4-old-attachments-kept';
      track(store.oldAttachmentsMoved(MOVE_ID).then((done) => done ? null : require('../migration-runner.js').runMigrations({
        ledgerPath: store.filesMovedLedger, log: (l) => log.log(l), warn: (l) => log.warn(l),
        migrations: [{ id: MOVE_ID, note: 'the old attachment cache moved into the kept files\' layout (B-5ab4 step 3 part B unit 1)',
          run: () => store.moveOldAttachments({ accounts: adapterRecords().adapters.map((r) => ({ id: r.id, kind: r.kind })), convsOf: (id) => store.index.rowsOf(id).filter((en) => en && en.adapterId === id).map((en) => en.id), titleOf: (id, conv) => conversationName(id, conv) })
            .then((r) => { log.log(`[channels] the old attachment cache: ${r.moved} file(s) moved into the kept layout, ${r.stayed} stayed where they were`); }) }],
      })).catch((err) => log.warn(`[channels] boot: the old attachment cache's move failed (it is tried again at the next start): ${(err && err.message) || err}`)));
    }
    // B-dfa4 cut 3: the three censuses and the heal's plan — ONE walk (bootSweep), in this turn for a small store, in slices for a big one
    const bootSaid = (r) => {
      if (!r) return;
      healSelfAt({ plan: r.selfAtPlan }).catch((err) => log.warn(`[channels] selfAt heal failed: ${(err && err.message) || err}`));
      try { if (r.failed && r.failed.receipt) throw r.failed.receipt; const d = r.receipt; if (d.length) log.log(`[channels] ${d.length} watcher(s) still carry receiptWake:true — IGNORED since 2026-09-27 (a receipt's delivery is chosen at the Approve / Reject action: "tell it with its next message" or "wake it now"): ${d.map((o) => `${o.principal} on ${o.grain} ${o.id}`).join(', ').slice(0, 600)}`); } catch (err) { log.warn(`[channels] boot receiptWake census failed: ${(err && err.message) || err}`); }
      try { if (r.failed && r.failed.orphans) throw r.failed.orphans; const orphans = r.orphans; if (orphans.length) log.warn(`[channels] ${orphans.length} notification row(s) without access at their grain or above it (the account, a matching rule) — inert until a person grants it: ${orphans.map((o) => `${o.principal} on ${o.grain} ${o.id}`).join(', ').slice(0, 600)}`); } catch (err) { log.warn(`[channels] boot notification census failed: ${(err && err.message) || err}`); }
      try { if (r.failed && r.failed.capZero) throw r.failed.capZero; const z = r.capZero; if (z.length) log.warn(`[channels] ${z.length} digest notification(s) stored with a daily cap of 0 — read as cap 1 (a digest is a paced wake and cap 0 never delivers); the store is not rewritten, edit each to set a real cap: ${z.map((o) => `${o.principal} on ${o.grain} ${o.id}`).join(', ').slice(0, 600)}`); } catch (err) { log.warn(`[channels] boot digest-cap census failed: ${(err && err.message) || err}`); }
    };
    try { const w = digestWarmStart(); if (w && typeof w.catch === 'function') w.catch((err) => log.warn(`[channels] the first digest's warm-up failed: ${(err && err.message) || err} — the first read builds whole`)); } catch (err) { log.warn(`[channels] the first digest's warm-up failed: ${(err && err.message) || err}`); }   // B-dfa4 cut 4
    const sweepNow = () => { try { const sw = bootSweep(); if (sw.promise) track(sw.promise.then(bootSaid, (err) => log.warn(`[channels] the boot sweep failed: ${(err && err.message) || err}`))); else bootSaid(sw.sync); } catch (err) { log.warn(`[channels] the boot sweep failed: ${(err && err.message) || err}`); } };
    if (owedAtBoot.completed.length) track(completing.then(sweepNow)); else sweepNow();
    try { track(releaseStaleReservations()); } catch (err) { log.warn(`[channels] boot reservation release failed: ${(err && err.message) || err}`); }
    reconcileReceiptFates().catch((err) => log.warn(`[channels] boot receipt-fate reconcile failed: ${(err && err.message) || err}`));
    const pendingNow = () => { try { scheduleBootPending(); } catch (err) { log.warn(`[channels] boot pending scan failed: ${(err && err.message) || err}`); } };
    if (owedAtBoot.completed.length) track(completing.then(pendingNow)); else pendingNow();   // r937 round: a boot that completes plans its pending after the completion (the watcher's settings the act left)
    // lane wake-approve-card r3: the asks' boot reconcile — wake asks past their lifetime expire, one whose item ended while
    // nobody listened is settled, an open access request's hidden pointer comes back to the tray
    // B-44f3: it judges each card by what For you holds — while For you is held unread (an empty list because it is unread) it waits
    // for the read (a held decision's card «gone» would be filed twice, a card «ended» would settle its request)
    const askReconcile = () => reconcileAsks().then((r) => { if (r.expired.length || r.settled || r.resurfaced || r.refiled) log.log(`[channels] boot asks: ${r.expired.length} wake ask(s) expired, ${r.settled} settled by their item, ${r.resurfaced} hidden access pointer(s) back in For you, ${r.refiled || 0} held decision card(s) filed again`); })
      .catch((err) => log.warn(`[channels] boot asks reconcile failed: ${(err && err.message) || err}`));
    if (userTodos && typeof userTodos.whenRead === 'function') userTodos.whenRead(askReconcile, "the channels' boot asks reconcile"); else askReconcile();
    // inc-muk9jj0j-rel3: a verdict judged before the account's LAST credential change (a re-authorization that landed
    // before this code) is re-judged once at boot — the read path re-judges on the way out anyway; this persists it
    // B-f37d A2 (主开发 r6924; measure 5: the accounts' re-judge held start()'s turn 222 ms at 198 043 rows over ten accounts, 324 ms
    // at 1.5x — each account's size probe walks the whole index once): EACH ACCOUNT's RE-JUDGE IS A STEP OF ITS OWN, in a loop turn
    // of its own after start()'s (src/server/loop-turns.js: one job a turn), named in the boot trace (`bootStep`: its share read by
    // the gate); nothing else of the start moves. A stop before its turn re-judges nothing; a reader meanwhile re-judges on its way out.
    for (const rec of adapterRecords().adapters.slice()) loopTurn(() => { if (stopped) return; bootStep(`caps-rejudge ${rec.id}`, () => { rejudgeConvCaps(rec, 'boot').catch(() => {}); }); });
    clientSwapCheck().catch((err) => log.warn(`[channels] boot client-swap check failed: ${(err && err.message) || err}`));   // B-166e part 2 (1): a swap while the hub was down
    // B-f276 A2: a family held at the open paused this start; the start on read (above) runs it whole once they read — its
    // passes (the caps re-judge, the client-swap check) then see the accounts taken in
    // lane lark-p2p: a change-feed row an older hit reader wrote starts over NOW (never waits out that reader's back-off
    // or park) — written at once so the card says "searching for the first time", not the old reader's state
    try {
      let healed = 0;
      for (const rec of adapterRecords().adapters) if (feedReaderHeal(rec)) healed++;
      if (healed) store.adapters.update(() => {}, { paced: true }).then(() => notify([])).catch((err) => log.warn(`[channels] boot feed-reader heal write failed: ${(err && err.message) || err}`));
    } catch (err) { log.warn(`[channels] boot feed-reader heal failed: ${(err && err.message) || err}`); }
    // P4: a proposal the previous process died on mid-send is `unknown`, not
    // "not sent" — and never re-sent.
    sweepSending().catch((err) => log.warn(`[channels] boot outbox sweep failed: ${(err && err.message) || err}`));
    sweepReplaces().catch((err) => log.warn(`[channels] boot replace sweep failed: ${(err && err.message) || err}`));   // verify r2: a replace the previous process died inside
    walkResume();   // B-5ab4 step 3A: the earlier-messages walks a PERSON turned on continue (only theirs)
  }
  function stop() {
    stopped = true;
    for (const k of [...convCapsRetry.keys()]) clearConvCapsRetry(k);   // lane gmail-reply-known
    for (const c of censusTimed.values()) if (c.timer) { try { c.timer.cancel(); } catch { } c.timer = null; }   // B-f32b r2
    if (offIntegrations) { try { offIntegrations(); } catch {} offIntegrations = null; }
    if (offStash) { try { offStash(); } catch {} offStash = null; }   // 2026-09-27: the receipt-fate listener
    if (offRetryFell) { try { offRetryFell(); } catch {} offRetryFell = null; }   // lane paced-wake-retry: the fallen wake's listener
    if (offStashGate) { try { offStashGate(); } catch {} offStashGate = null; }   // verify r3: the stash gate
    if (offSwapReopen) { try { offSwapReopen(); } catch {} }   // B-166e: the client-swap item's reopen listener
    if (timer) { clearInterval(timer); timer = null; }
    for (const h of walkTimers.values()) clearTimeout(h);   // B-5ab4 step 3A: the walks' next looks
    walkTimers.clear();
    if (heldDigestTimer) { clearInterval(heldDigestTimer); heldDigestTimer = null; }
    for (const f of Object.values(forgot)) if (f.timer) { clearTimeout(f.timer); f.timer = null; }   // B-43bc smalls: the mark's forget lines
    for (const w of [...takeWaits]) { try { w(); } catch { } }   // B-1ca5 follow-up (3): every wait in progress settles at stop
    if (heldTimer) { clearInterval(heldTimer); heldTimer = null; }   // B-43bc cure: the kept deliveries' look (memory: a restart forgets it)
    if (owedTimer) { clearInterval(owedTimer); owedTimer = null; }   // lane judged-watch-state: the owed look (what is owed is memory — a restart forgets it)
    // P2: a window that never fired keeps its hits PENDING on the index (they
    // were persisted before the timer existed), so the next boot delivers them.
    for (const key of [...wakeTimers.keys()]) clearWakeTimer(key);
    stopHeld();   // lane lark-send-hold: a held send's release timer (its stamp stays — the next boot re-arms it)
    stopCollect();   // lane channel-direct-send-sync: the collect fallback timers (a receipt held in memory re-delivers at the next boot sweep)
    for (const e of live.values()) {
      disarmPush(e, 'engine stopped');
      if (e.pushTimer) { clearTimeout(e.pushTimer); e.pushTimer = null; }
      settleRequests(e, { ok: false, code: 'stopped', error: 'the channels engine is stopping — refresh again after the restart' });   // r5: no waiter outlives the engine
      wakeSleepers(e);   // lane R5: no pace sleep outlives it either
    }
    if (!oauth) { try { flows.stopAll(); } catch {} }   // ours to stop; an injected machine is its owner's
    store.close();
  }

  try { stampIdentities(); } catch (err) { log.warn(`[channels] identity stamp failed: ${(err && err.message) || err}`); }   // verify r6: legacy records bound to their holder at boot
  // ── THE RAW API'S ENGINE SIDE (B-2198, docs/design-channel-raw-api.md; the orchestrator is src/server/channel-api.js) ──
  // The tier rows are rows of THE grants store (lane grants-unify: door `channel-api`, the credential the resource, each
  // entry its `tier` + `perDay`, the row's `except` = the members of a granted Task Group / All agents left out) — handed
  // here in channel-acl's row shape (origin `api`, level `hidden`), so an API grant never widens reach and never shows as
  // an access row; the credential's token stays inside the adapter (`apiBearer`) and is handed to the orchestrator's ONE
  // fetch site only; the account's minute meters every call.
  function apiGrants() { return CG.apiGrants(); }
  /** The members left out of one credential's tier row. */
  function apiExceptOf(cred) { return [...CG.rowOf(CG.DOORS.api, String(cred || '')).except]; }
  /** The tier rows of ONE credential, replaced whole — the owner's (an agent's `by` is refused before anything is written). */
  async function setApiGrants(cred, rows, { by = 'user', except = undefined, removeExcept = [] } = {}) {
    if (/^agent:/.test(String(by))) return { ok: false, code: 'not-yours', error: 'API access is the user\'s to grant' };
    const id = String(cred || '');
    if (!id) return { ok: false, code: 'bad-request', error: 'cred is required' };
    if (except !== undefined && except !== null && !Array.isArray(except)) return { ok: false, code: 'bad-request', error: 'except must be a list of the conversations / Task Groups left out' };
    const w = CG.setApiRows(id, rows, { except: except === null ? [] : except, removeExcept, by });   // THE ONE WRITER (lane held-except-doors: + the exceptions the Save names as taken away)
    if (!w.ok) return { ok: false, code: w.code, error: w.error };
    try { store.audit({ kind: 'api-acl', cred: id, rows: rows.map((g) => ({ principal: g.principal, api: g.api })), at: now(), by }); } catch {}
    return { ok: true, rows: apiGrants().filter((g) => g.scope && g.scope.id === id), ...(Array.isArray(w.endedWindows) && w.endedWindows.length ? { endedWindows: w.endedWindows } : {}) };   // r5982 (b): the hours this save ended, for the page to say
  }
  /** The tier of a principal on a credential — asked BEFORE and AGAIN after every await of a call (a revoke lands at once). */
  // the chain's cure (E, the U3c read): an agent principal whose conversation RUNS is judged with its groups and lineage NOW — an API
  // proposal's approve / redirect press carries the ones recorded at filing (a parent removed since must not run the call); an
  // ended conversation keeps the recorded ones
  // B-4852: an ENDED one re-reads its recorded OWN groups' ancestors NOW (a parent removed since no longer counts); a read that throws
  // is UNKNOWN (a parent's grant undecided, refused by name; the own groups still judged) — never the wider lineage recorded at filing
  const lineageNowOf = (ctx) => { if (typeof lineageOf !== 'function') return ctx; let inh = []; try { inh = (lineageOf(Array.isArray(ctx.groups) ? ctx.groups.map(String) : []) || []).map(String); } catch { inh = null; } return { ...ctx, inheritedGroups: inh }; };   // a read that throws is UNKNOWN (null ⇒ unreadable), never «no parents» (主开发 07:59Z, the seventh site)
  /** r5809 (lane bl-proposals): the hour window's one door, its list, a conversation's own entry (src/server/channels-grants.js). */
  async function setApiWindow(cred, principal, fn, { by = 'user' } = {}) { if (/^agent:/.test(String(by))) return { ok: false, code: 'not-yours', error: 'an hour window is the user\'s to allow' }; return CG.setApiWindow(cred, principal, fn, { by }); }
  function apiWindows() { return CG.apiWindows(); }
  function apiEntryOf(cred, principal) { return CG.apiEntryOf(cred, principal); }
  function apiTierFor(ctx, cred) { const live = ctx && ctx.kind === 'agent' ? liveGroupsOf(ctx.id) : null; return ACL.effectiveApi(live ? { ...ctx, groups: live.groups, inheritedGroups: live.inherited, ...(live.groupsUnreadable === true ? { groupsUnreadable: true } : {}) } : ctx && ctx.kind === 'agent' ? lineageNowOf(ctx) : ctx, String(cred || ''), apiGrants()); }
  /** A Channels account as a raw-API credential: its kind, its adapter's DECLARED raw-API row (`api`), its label, its
   *  bearer, the account's meter. `null` = no such account. */
  function apiCredential(adapterId) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId) || null;
    if (!rec || rec.enabled === false) return null;
    const e = adapterFor(rec);
    const bearer = e && e.adapter && typeof e.adapter.apiBearer === 'function' ? () => e.adapter.apiBearer() : null;
    return {
      id: rec.id, kind: rec.kind, api: (e && e.adapter && e.adapter.api) || null, label: rec.label || rec.id, source: 'channels', bearer,
      scopes: () => (rec.auth && Array.isArray(rec.auth.scopes) && rec.auth.scopes.length ? rec.auth.scopes.map(String) : null),   // B-4e97: what its sign-in granted (an empty list = not known: every declared host stays listed)
      // the account's vendor meter, shared with the channel's own reads: back-off, the minute's budget, the agents' share
      gate: () => (inBackoff(e) ? backoffRefusal(rec, e) : !affordable(rec, e) ? budgetRefusal(rec, e) : agentShareRefusal(rec, e)),
      charge: () => spendAs('agent', () => charge(e, budgetDecl(rec).unit === 'quota-unit' ? 5 : 1)),
      // a vendor 429 enters the account's rate ladder (its back-off), never a retry loop
      rateLimited: (sec) => { e.nextAt = Math.max(e.nextAt || 0, now() + Math.min(600, Math.max(1, Number(sec) || 30)) * 1000); },
    };
  }
  // lane vault-contents-window: THE VAULT WINDOW's rows of this store — each account's consent token and custom client
  // secret, plus what an adapter keeps sealed in its own dir (its module's declared `vaultRows` — never a branch on a
  // kind); masked (the ciphertext rides only to the length class). `vaultReveal` = ONE value through this store's box.
  const vaultModOf = (r) => { try { const m = registry.get(r.kind); return m && typeof m.vaultRows === 'function' ? m : null; } catch { return null; } };
  // B-f276's family (r3223 (3), lane bl-ci): an account whose own sealed file is HELD (its module's vaultRows threw the hold's refusal) is
  // remembered by the last listing — the Vault window says which, never a silently shorter list (vaultHeld)
  let lastVaultHeld = [];
  function vaultHeld() { return lastVaultHeld.map((h) => ({ ...h })); }
  function vaultRows() {
    const out = [], held = [];
    lastVaultHeld = held;
    for (const r of adapterRecords().adapters) {
      if (!r || !r.id) continue;
      const label = r.label || r.id, detail = r.kind || '';
      if (r.auth && typeof r.auth.tokenEnc === 'string' && r.auth.tokenEnc) out.push({ entry: r.id, field: 'token', kind: 'oauth-token', label, detail, createdAt: r.auth.updatedAt || null, cipher: r.auth.tokenEnc });
      if (r.credential && typeof r.credential.appSecretEnc === 'string' && r.credential.appSecretEnc) out.push({ entry: r.id, field: 'appSecret', kind: 'client-secret', label, detail, cipher: r.credential.appSecretEnc });
      const mod = vaultModOf(r);
      if (mod) { try { for (const x of mod.vaultRows({ ownDir: path.join(dataDir, 'channels', String(r.id)) }) || []) out.push({ entry: r.id, field: x.field, kind: x.kind, label: x.label || label, detail: x.detail || detail, createdAt: x.createdAt || null, cipher: x.cipher }); } catch (e) { if (e && e.status === 503 && /_unread$/.test(String(e.code || ''))) held.push({ entry: r.id, label, code: String(e.code) }); log.warn(`[channels] ${r.id}: the vault rows could not be listed (${(e && e.code) || 'error'})`); } }
    }
    return out;
  }
  function vaultReveal(entry, field) {
    const r = adapterRecords().adapters.find((x) => x && x.id === entry);
    if (!r) return null;
    if (field === 'token') return r.auth && typeof r.auth.tokenEnc === 'string' && r.auth.tokenEnc ? box.dec(r.auth.tokenEnc) : null;
    if (field === 'appSecret') return r.credential && typeof r.credential.appSecretEnc === 'string' && r.credential.appSecretEnc ? box.dec(r.credential.appSecretEnc) : null;
    const mod = vaultModOf(r);
    return mod && typeof mod.vaultReveal === 'function' ? mod.vaultReveal({ ownDir: path.join(dataDir, 'channels', String(r.id)), secrets: { open: (v) => box.dec(v) } }, field) : null;
  }
  // the accounts whose adapter DECLARES a raw-API row (src/channels/index.js validateApi) — never a list of kinds
  const declaresApi = (kind) => { try { return registry.has(kind) && !!registry.get(kind).api; } catch { return false; } };
  function apiAccounts() { return adapterRecords().adapters.filter((r) => r && r.enabled !== false && declaresApi(r.kind)).map((r) => ({ id: r.id, kind: r.kind, label: r.label || r.id })); }
  // B-f276 (主开发 r460): THE CENSUS OF THE ENGINE'S DOORS while the index is held — EVERY key of the API below is a row of
  // HELD_DOORS (scripts/test-channel-store.mjs ⑮ is red on a key without one): `paused` does nothing and answers the paused
  // refusal (timer / boot / pass work — no vendor call, no state change), `refused` refuses BY NAME before any state change
  // (async ⇒ a rejected promise, sync ⇒ a throw: the store's code store-blocked, the routes' 503), `read` answers from the empty
  // held list, `none` never touches the index. Row = [class, 'async' | 'sync' | 'const', why].
  const HELD_DOORS = {
    startedCount: ['allow', 'sync', 'how many times the start ran — a counter, reads no family'],
    grantsUnread: ['allow', 'sync', 'r3059: whether the grants store could not read its file — a fact the removers ask first (unknown removes nothing); reads no channel family'],
    pausedState: ['allow', 'sync', 'the pause itself: the held families by name — never a verdict on what they hold'],
    startDamagedEmpty: ['allow', 'async', 'the ONE door of a damaged family (a person’s route): answers what it did — none when the file is not damaged; it changes only the file that could not be read'],
    bootSweep: ['paused', 'sync', 'the boot census walk of the index rows (B-dfa4 cut 3): boot work — while paused it does nothing (the start runs it after the pause)'],
    bootSweepStats: ['allow', 'sync', 'the boot sweep counters (rows, slices, the longest slice, restarts) — reads no family'],
    digestReady: ['allow', 'async', 'whether the first digest’s warm-up has landed (a promise of true) — reads no family; the digest itself says paused'],
    digestWarm: ['paused', 'async', 'the first digest’s sliced warm-up over the index rows (B-dfa4 cut 4): boot work — while paused it does nothing'],
    digestWarmStats: ['allow', 'sync', 'the warm-up counters (slices, the longest slice, restarts) — reads no family'],
    rowResumStats: ['allow', 'sync', 'the row facts’ sliced re-sum counters after a void (slices, restarts, the rows re-read at the landing) — reads no family'],
    digestWaitMs: ['allow', 'const', 'a constant: how long GET /api/channels waits for the first digest’s warm-up before it builds whole (DIGEST_WAIT_MS, 5 s; a suite’s walk.digestWaitMs) — answers the same held or not; the digest itself says paused'],
    rejudgeConvCaps: ['refused', 'async', 'refused while paused (no allow row): re-judges the conversations of an account — writes rows of the held list'],
    rejudgeStats: ['allow', 'sync', 'the sliced re-judge counters (slices, the longest slice) — reads no family'],
    store: ['allow', 'const', 'a constant — answers the same held or not'],
    registry: ['allow', 'const', 'a constant — answers the same held or not'],
    digest: ['allow', 'sync', 'the first screen: while a family is held it carries paused + the held files and the held line — never an empty inbox as the truth'],
    notify: ['refused', 'sync', 'refused while paused (no allow row): broadcasts digest of an index read channels-engine.js:4368; held ⇒ an empty-list broadcast, nothing written'],
    pass: ['paused', 'async', 'the account pass: vendor reads + index writes channels-engine.js:2386; todays own refusals {ok:false,why}; the INNER pass is also reached by kick timers, setOptions, o…'],
    refreshConvCaps: ['refused', 'async', 'vendor e.adapter.convCaps BEFORE index.update, no known gate channels-engine.js:7310: a vendor call while held today'],
    markRead: ['refused', 'async', 'index.update readAt/unread durable channels-engine.js:7427; known false while held ⇒ false today'],
    messagesAsync: ['refused', 'async', 'row B-5ab4 unit 2b cure (主开发 r6814): the window route’s page — the store’s readTailSettled off the loop (pageBefore) through withView; while paused an empty answer would say «no such conversation» or «nothing» — refused by name'],
    messages: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (readTail through withView channels-engine.js:7457; known false ⇒ null ⇒ rout'],
    noteHandedOver: ['paused', 'async', 'stash-handover.js:506 hook answer ignored, .catch stamps handedOverAt by an index write channels-engine.js:3811, 3820; no-op answer []'],
    retryConvCaps: ['refused', 'async', 'owner Retry → refreshConvCaps vendor ask channels-engine.js:7375, known gate first'],
    conversationView: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (an index read channels-engine.js:3873; held ⇒ null ⇒ route 404)'],
    setRefresh: ['refused', 'async', 'owner override written by an index write channels-engine.js:4727, 4731; known answers not-found while held today'],
    refresh: ['refused', 'async', 'owner/window Refresh → requestRefresh → the drains vendor pass channels-engine.js:4746; known = not-found while held today'],
    agentRefresh: ['refused', 'async', 'agent refresh → requestRefresh vendor fetch channels-engine.js:4924; convFor peek = not-found while held'],
    watch: ['refused', 'async', 'window heartbeat: marks watched/due + fires refresh and refreshConvCaps vendor asks channels-engine.js:4938; known not-found today'],
    walkStart: ['refused', 'async', 'B-5ab4 step 3A: a person starts the earlier-messages walk — writes the account row and pages older from the vendor (olderFlight → prependRecords): refused by name while held'],
    walkStop: ['refused', 'async', 'B-5ab4 step 3A: a person stops the earlier-messages walk — writes the account row: refused by name while held'],
    loadOlder: ['refused', 'async', 'vendor e.adapter.older + the store’s prependRecords channels-engine.js:5034; known index.has, :4715 answers not-found while held today'],
    keptStates: ['allow', 'async', 'B-5ab4 unit 1: the attachments of a page with the finds of their kept files — the kept records only (fs.promises), never a vendor or a held file; it answers the records it was handed'],
    attachment: ['refused', 'async', 'cache miss falls back to vendor e.adapter.fetchAttachment + the store’s attachmentPut channels-engine.js:5241'],
    search: ['refused', 'async', 'refused while paused (no allow row): local the store’s search, no vendor channels-engine.js:7025; NOTE store readdirs every log on disk channel-store.js:1753: held ⇒ hits from the logs with null title'],
    searchVendor: ['refused', 'async', 'vendorSearch has NO index gate channels-engine.js:7236: a real vendor search runs while held today'],
    aroundOwner: ['refused', 'async', 'aroundFor calls e.adapter.around, only a rec check channels-engine.js:7254, 7267: a vendor call while held today'],
    readAroundFor: ['refused', 'async', 'convFor peek then a vendor around read channels-access.js:756, 774'],
    forgetSearchMemo: ['refused', 'sync', 'refused while paused (no allow row): drops the search memo memory + the store’s searchMemoDrop, no index channels-engine.js:7120'],
    conversationName: ['allow', 'sync', 'a card’s name: null while the index is held (the card says the id) — a name, never a verdict'],
    accountsBrief: ['refused', 'sync', 'refused while paused (no allow row): adapters.json records only channels-engine.js:3743'],
    healSelfAt: ['paused', 'async', 'boot one-shot walking live + an index write per row channels-engine.js:9328, 9338; no-op answer {planned:0,found:0}'],
    setScopeAssignment: ['refused', 'async', '→ setGrain or removePattern channels-access.js:2705-2722'],
    estimateScope: ['refused', 'sync', 'refused while paused (no allow row): rowsOf + local readTail, no vendor channels-access.js:2761'],
    effectiveFor: ['refused', 'sync', 'refused while paused (no allow row): the API lambda peeks the index channels-engine.js:9567 → effectiveFor null = null channels-access.js:322-323'],
    migrateAggregated: ['refused', 'sync', 'migration: already throws on an index read channels-access.js:2811-2812; migrations.js:546 needs a THROW to fail + retry — a paused object would break it'],
    setGrain: ['refused', 'async', 'CG.setGrainRows lands channels-access.js:2408 BEFORE the refused index.update channels-access.js:2412 ⇒ half-applied today; owner/agent routes'],
    setAccess: ['refused', 'async', 'plain function returning setGrains Promise channels-access.js:2657'],
    setWatchers: ['refused', 'async', 'plain function returning setGrains Promise channels-access.js:2660'],
    removePattern: ['refused', 'async', 'CG.removeRule channels-access.js:2668 then index.update channels-access.js:2670'],
    accessFor: ['refused', 'sync', 'refused while paused (no allow row): accountGrainOf, patternsOf, rowsOf channels-access.js:2730-2752'],
    accessForStats: ['allow', 'sync', 'what accessFor read, counted (calls, rows, the grains read) — reads no family'],
    migrateGrants: ['refused', 'sync', 'migration: already throws on blocked channels-access.js:2865-2866; a paused object would be RECORDED as success migrations.js:571-575 resolves rep.write undefined'],
    compose: ['refused', 'async', 'vendor composeCaps channels-outbound.js:980 + outbox create :1002 + direct sendNow :1020; def channels-outbound.js:966'],
    searchFor: ['refused', 'async', 'walks an index read channels-access.js:657; with full:true asks the vendor vendorSearch channels-access.js:732; held ⇒ the agent reads «nothing»'],
    setAccountPolicy: ['refused', 'async', 'refused while paused (no allow row): adapters.json policy + audit + notify channels-auth.js:1474-1484; own refusals are {ok:false,code,error}'],
    effectiveForAccount: ['refused', 'sync', 'refused while paused (no allow row): accountGrainOf reads an index read accountAssignments channels-access.js:219, 624'],
    dueListOf: ['refused', 'sync', 'refused while paused (no allow row): dueList over the due index / an index read channels-engine.js:9571, 1223; null on no account'],
    dueIndexStats: ['refused', 'sync', 'refused while paused (no allow row): a copy of the due index counters channels-engine.js:9572'],
    walkCostStats: ['refused', 'sync', 'refused while paused (no allow row): walk counters + kept-row count channels-engine.js:9573'],
    recheckDueOf: ['refused', 'sync', 'refused while paused (no allow row): recheckDueFor walks an index read channels-engine.js:9574, 2111'],
    revisionsPassOf: ['paused', 'async', 'the leg of revisionsPass: vendor e.adapter.revisionOf + an index write channels-engine.js:9575, 6338, 6396; null on no account'],
    cadenceOf: ['refused', 'sync', 'refused while paused (no allow row): an index read then cadenceOf channels-engine.js:9576; held ⇒ null'],
    budgetOf: ['refused', 'sync', 'refused while paused (no allow row): the accounts minute meter from live/paceCarry channels-engine.js:9577, budgetView 1167'],
    flushScope: ['paused', 'async', 'a scope digests delivery wake/stash + index ledger write = the window timers work channels-engine.js:9579, 8602; timer 8577; own refusals {ok:false,why}'],
    adapterRecords: ['allow', 'sync', 'the accounts for a name / glyph lookup: no account while adapters.json is held (the lookup says unknown) — never a verdict'],
    laneOrScan: ['refused', 'sync', 'refused while paused (no allow row): the resolvers lane over the record + entry passed channels-engine.js:1201'],
    start: ['allow', 'sync', 'its own pause inside: while a family is held it arms nothing and waits through the store’s whenRead, then the same start runs once'],
    stop: ['allow', 'sync', 'stops the engine’s timers — reads no family'],
    vaultRows: ['refused', 'sync', 'refused while paused (no allow row): adapters.json sealed tokens/secrets, masked channels-engine.js:9532'],
    vaultHeld: ['allow', 'sync', 'r3223 (3): the accounts whose own sealed file the last vault listing met held — the last listing’s list in memory, reads no family (while paused the listing is refused, so it stays as it was)'],
    vaultReveal: ['refused', 'sync', 'refused while paused (no allow row): one sealed value through the box channels-engine.js:9544'],
    secrets: ['allow', 'const', 'a constant — answers the same held or not'],
    pushInbound: ['refused', 'async', 'HTTP inbound door: may arm the lane, then e.adapter.live.deliver → onPushEvent stores + indexes channels-engine.js:9601, 4504; webhook.js:132 answers 200 only on persi…'],
    firstReadParity: ['refused', 'sync', 'refused while paused (no allow row): the gates oracle over an index read channels-engine.js:9615'],
    clientSwapCheck: ['refused', 'async', 'refused while paused (no allow row): adapters.json memos + tokens + a For-you item, no index channels-engine.js:7619'],
    clientSwapSettled: ['refused', 'async', 'refused while paused (no allow row): returns the swap chain promise channels-engine.js:9621'],
    schedulerExact: ['refused', 'sync', 'refused while paused (no allow row): schedulerScan walks an index read channels-engine.js:9622, 4213'],
    censusStats: ['refused', 'sync', 'refused while paused (no allow row): clock-walk counters channels-engine.js:9623'],
    censusIndexStats: ['refused', 'sync', 'refused while paused (no allow row): census-index work counters channels-engine.js:9625'],
    CENSUS_INDEX_PROOF: ['allow', 'const', 'a constant — answers the same held or not'],
    schedulerIndexed: ['refused', 'sync', 'refused while paused (no allow row): clockIndexed builds from an index read channels-engine.js:9626, 4311'],
    rows: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (rowsWalk pages an index read channels-engine.js:3269; held ⇒ an empty page)'],
    digestStats: ['refused', 'sync', 'refused while paused (no allow row): view counters channels-engine.js:9628'],
    liveMemSizes: ['refused', 'sync', 'refused while paused (no allow row): counts the live entrys memories channels-engine.js:9630'],
    keptAccountsOf: ['refused', 'sync', 'refused while paused (no allow row): reads whether one account has a kept heads entry and sums (a look for the gates, 主开发 r7461) channels-engine.js:11294'],
    LIVE_MEM_KEEP_MS: ['allow', 'const', 'a constant — answers the same held or not'],
    connect: ['refused', 'async', 'refused while paused (no allow row): writes the account record adapters.json only — its pass and its push lanes are paused INSIDE the pass / push-lane guards; a one-time sign-in code is never thrown a'],
    reauthorize: ['refused', 'async', 'refused while paused (no allow row): writes the account record adapters.json only — its pass and its push lanes are paused INSIDE the pass / push-lane guards; a one-time sign-in code is never thrown a'],
    finishAuth: ['refused', 'async', 'refused while paused (no allow row): writes the account record adapters.json only — its pass and its push lanes are paused INSIDE the pass / push-lane guards; a one-time sign-in code is never thrown a'],
    cancelAuth: ['refused', 'async', 'refused while paused (no allow row): flows.cancel + pendingFlows delete + notify channels-auth.js:1054'],
    narrowAuth: ['refused', 'sync', 'refused while paused (no allow row): flows.narrow: a new consent URL for a running sign-in channels-auth.js:1035'],
    oauthNarrow: ['refused', 'sync', 'refused while paused (no allow row): the same for a pending sign-in channels-auth.js:1042'],
    disconnect: ['refused', 'async', 'clears token + adapters.json, then rejudgeConvCaps an index write channels-auth.js:1138; while held that write is refused and swallowed ⇒ half done'],
    setEnabled: ['refused', 'async', 'refused while paused (no allow row): writes the account record adapters.json only — its pass and its push lanes are paused INSIDE the pass / push-lane guards; a one-time sign-in code is never thrown a'],
    setOptions: ['refused', 'async', 'refused while paused (no allow row): writes the account record adapters.json only — its pass and its push lanes are paused INSIDE the pass / push-lane guards; a one-time sign-in code is never thrown a'],
    adapterView: ['refused', 'sync', 'refused while paused (no allow row): the cards census via schedulerView → clockIndexed over an index read channels-engine.js:4073, 4311'],
    setAlias: ['refused', 'async', 'refused while paused (no allow row): aliases.json only an aliases write + thread-index cache drop channels-engine.js:3564'],
    aliasesOf: ['refused', 'sync', 'refused while paused (no allow row): aliases.json channels-engine.js:3585'],
    clientFor: ['refused', 'sync', 'refused while paused (no allow row): resolves the client from the record + integration store; side effect only scheduleInline, an adapters.json copy channels-auth.js:50, 91-92'],
    startOAuth: ['refused', 'async', 'refused while paused (no allow row): in-memory pending sign-in + adapter auth.begin; its landing waits for Connect, no pass onPendingDone channels-auth.js:632-650; def :780'],
    oauthStatus: ['refused', 'sync', 'refused while paused (no allow row): reads pendingFlows / flows.status channels-auth.js:800'],
    oauthCancel: ['refused', 'sync', 'refused while paused (no allow row): flows.cancel of a pending sign-in channels-auth.js:816'],
    oauthCallback: ['refused', 'async', 'refused while paused (no allow row): paste-back for a NEW-account pending only pendingOrThrow refuses targetId, channels-auth.js:794; onPendingDone writes memory + a For-you ask :864'],
    oauthLanding: ['refused', 'async', 'refused while paused (no allow row): writes the account record adapters.json only — its pass and its push lanes are paused INSIDE the pass / push-lane guards; a one-time sign-in code is never thrown a'],
    consentLandingOf: ['refused', 'sync', 'refused while paused (no allow row): the consent rows landing HTML channels-auth.js:826'],
    duplicate: ['refused', 'async', 'refused while paused (no allow row): adds a new record to adapters.json only, no rows, no grants channels-auth.js:1291'],
    referencesOf: ['refused', 'sync', 'refused while paused (no allow row): an index read channels-auth.js:1153 + accountGrainOf index table answer the empty held list; grants + outbox still read'],
    remove: ['refused', 'async', 'removeRecord runs CG.removeAccount channels-auth.js:1208 before an index write :1218: held ⇒ grants gone, rows kept; the empty referencesOf passes the reference check'],
    purgeAgain: ['refused', 'async', 'r2943 (B-92fc): a person’s Try again on the panel line of a removed account’s leftovers — the store purge refuses by name while adapters.json is not read or a record carries the id; then it waits for the index’s journal (B-f37d A3’s follow)'],
    setLabel: ['refused', 'async', 'refused while paused (no allow row): adapters.json label + clientSwapCheck channels-auth.js:1301'],
    setCustomSecret: ['refused', 'async', 'refused while paused (no allow row): adapters.json credential only channels-auth.js:1317'],
    adapterConfig: ['refused', 'sync', 'refused while paused (no allow row): a view of the record channels-auth.js:1329'],
    mountClientsFor: ['refused', 'sync', 'refused while paused (no allow row): storage mounts list, nothing stored channels-auth.js:364'],
    inlineLegacyClient: ['refused', 'async', 'refused while paused (no allow row): returns a Promise: adapters.json own→custom copy + dropLive channels-auth.js:1369'],
    inlineLegacyClients: ['refused', 'sync', 'refused while paused (no allow row): migration migrations.js:509: adapters.json through inlineLegacyClient; returns {…,write:Promise} channels-auth.js:1397'],
    DUPLICATE_FIELDS: ['allow', 'const', 'a constant — answers the same held or not'],
    DUPLICATE_NEVER: ['allow', 'const', 'a constant — answers the same held or not'],
    blankRecord: ['refused', 'sync', 'refused while paused (no allow row): newRecord of a connectable type, never stored channels-engine.js:9641'],
    offeredCredentials: ['refused', 'sync', 'refused while paused (no allow row): the integration stores offered list channels-auth.js:138'],
    defaultCredentialKey: ['refused', 'sync', 'refused while paused (no allow row): resolveIntegration pick channels-auth.js:145'],
    stampCredentialKeys: ['refused', 'sync', 'refused while paused (no allow row): migration migrations.js:481 stamps credentialKey, saveAdapters channels-auth.js:1441'],
    stampIdentities: ['refused', 'sync', 'refused while paused (no allow row): boot stamp of rec.identity from the token, saveAdapters channels-auth.js:1424; called at channels-engine.js create'],
    setPush: ['refused', 'async', 'refused while paused (no allow row): writes the account record adapters.json only — its pass and its push lanes are paused INSIDE the pass / push-lane guards; a one-time sign-in code is never thrown a'],
    syncPushLanes: ['paused', 'async', 'tick / mutations: refreshAuth + armPush starts the vendor live lane channels-engine.js:4447, 4420'],
    pushView: ['refused', 'sync', 'refused while paused (no allow row): the records push half channels-engine.js:4687'],
    kick: ['paused', 'sync', 'marks the newest row an index read due + a timer pass channels-engine.js:9645, 4612; answer undefined'],
    oauth: ['allow', 'const', 'a constant — answers the same held or not'],
    setAssignment: ['refused', 'async', '→ setGrain channels-access.js:2682-2700'],
    setFilter: ['refused', 'async', 'index.update channels-access.js:2913, 2921'],
    estimateFilter: ['refused', 'sync', 'refused while paused (no allow row): known + local readTail channels-access.js:2981'],
    settleWakes: ['refused', 'async', 'refused while paused (no allow row): awaits the wakes in flight channels-engine.js:7941'],
    coalesceSeconds: ['refused', 'sync', 'refused while paused (no allow row): a setting read channels-engine.js:7950'],
    previewRule: ['refused', 'async', 'refused while paused (no allow row): index peek/rowsOf + local the store’s search, no vendor channels-access.js:2944'],
    apiGrants: ['refused', 'sync', 'refused while paused (no allow row): the credential-level rows of the raw-API grants'],
    apiExceptOf: ['refused', 'sync', 'refused while paused (no allow row): one CG rows except list channels-engine.js:9497'],
    setApiGrants: ['refused', 'async', 'refused while paused (no allow row): the raw-API grants, their own store — reads no conversation'],
    setApiWindow: ['refused', 'async', 'refused while paused (no allow row): a conversation’s hour window on the raw-API grants, their own store — reads no conversation'],
    apiWindows: ['refused', 'sync', 'refused while paused (no allow row): the hour windows of the raw-API grants'],
    apiEntryOf: ['refused', 'sync', 'refused while paused (no allow row): one conversation’s raw-API entry (its windows)'],
    apiTierFor: ['refused', 'sync', 'refused while paused (no allow row): ACL.effectiveApi over apiGrants channels-engine.js:9510'],
    apiCredential: ['refused', 'sync', 'refused while paused (no allow row): the raw API src/server/channel-api.js reads no conversation — see the line: its vendor call is the agent’s own act under its grant'],
    apiAccounts: ['refused', 'sync', 'refused while paused (no allow row): adapters.json records declaring a raw-API row channels-engine.js:9554'],
    composeEach: ['refused', 'async', 'convFor + vendor adapter.prepareSend channels-outbound.js:958, then propose per recipient; def :951'],
    propose: ['refused', 'async', 'convFor index peek held ⇒ not-found today, vendor prepareSend + outbox create + sendNow channels-outbound.js:592'],
    approve: ['refused', 'async', 'engine wraps it in onProposal; convFor index channels-outbound.js:1149, vendor refreshConvCaps/composeCaps, transition + sendNow :1109'],
    reject: ['refused', 'async', 'transition to rejected channels-outbound.js:1255 + receipt + pointerSync index write :1260'],
    outboxView: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (outbox snapshot + proposalViews an index read for convKind/filesBlocked chan'],
    expireSweep: ['paused', 'async', 'ticks minute sweep: transition to expired + receipt + pointerSync channels-outbound.js:2313'],
    pointerSync: ['paused', 'async', 'internal: an index read channels-outbound.js:2340 — held peek null ⇒ returns; else userTodos.add + index update :2367, 2379'],
    receipt: ['paused', 'async', 'internal follow-on reject :1259, expireSweep :2321, no src caller of .receipt : outbox write channels-outbound.js:2212 + receiptNow index peek/update :2237, 2304'],
    filesSweep: ['paused', 'async', 'ticks minute sweep: OF.sweep deletes files + an outbox write attachmentsGoneAt channels-outbound.js:586-588; no index'],
    outboxAttachment: ['refused', 'async', 'refused while paused (no allow row): outbox snapshot + OF.verify of the stored file, no index channels-outbound.js:574'],
    withdrawProposal: ['refused', 'async', 'not declared async, always a Promise; agent door → withdrawNow outbox write + pointerSync channels-outbound.js:1310, 1364'],
    resendRest: ['refused', 'async', 'the onProposal promise → resendRestNow → propose = a vendor send channels-outbound.js:1343'],
    replaceProposal: ['refused', 'async', 'agent door: make proposes, outbox replaces-stamp + withdrawNow channels-outbound.js:1377, 1391-1392'],
    reconcileReceiptFates: ['paused', 'async', 'boot only start: deliver.stashPeek + an outbox write channels-outbound.js:1441, 1456; outbox only'],
    reconcile: ['refused', 'async', 'engine wraps it in onProposal; the owners Check outcome asks the vendor for a lost sends fate + outbox update channels-outbound.js:1918, 1930'],
    sweepSending: ['paused', 'async', 'boot: moves sending to unknown + pointerSync, re-arms the held-send timers that later SEND channels-outbound.js:2080, 2083'],
    sweepReplaces: ['paused', 'async', 'boot: withdrawNow of a half-finished replace = outbox write + pointerSync channels-outbound.js:2109'],
    releaseHeld: ['paused', 'async', 'returns a Promise; the held-send timers work → sendNow = a vendor send channels-outbound.js:1632, 1646; timer :1626'],
    setSenderHonesty: ['refused', 'async', 'refused while paused (no allow row): adapters.json + notifyOutbox broadcast, no outbox write channels-auth.js:1487'],
    honestyLineFor: ['refused', 'sync', 'refused while paused (no allow row): rec.senderHonestyLine + serverSetting, no index channels-outbound.js:87'],
    deprecatedReceiptWakes: ['refused', 'sync', 'refused while paused (no allow row): boot census over index tables + live via eachRowInEffect channels-engine.js:9420; held ⇒ []'],
    collectReceipt: ['refused', 'async', 'agent CLI route agent-routes.js:2530: writes the outbox receipt road + disarmCollect channels-outbound.js:2193, 2201'],
    setPolicy: ['refused', 'async', 'writes the index an index write channels-access.js:788; owner route'],
    policyFor: ['refused', 'sync', 'refused while paused (no allow row): pure over the rec/en passed + registry caps channels-access.js:59-74'],
    setReach: ['refused', 'async', 'writes a grants row CG.setLevel channels-access.js:807, 815; owner route'],
    reachView: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (grantsOfConversation over the passed en + the patternAssignments table chann'],
    reachFor: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (over the passed en; derivesFromRule reads the index table patternAssignments'],
    reachWalkOf: ['refused', 'sync', 'one walk’s reader of reach (B-360d, the rule walk): the reader it makes reads the rules that hold a row and each account’s own answer from the index — while paused that answer would say «nothing reaches» to every conversation a walk asks, so the door is refused by name before a reader is made; the engine’s own walks call the access module’s reader, never this door'],
    request: ['refused', 'async', 'agent door: files a For-you item userTodos.add channels-access.js:849 then index.update :869'],
    requestView: ['refused', 'sync', 'the one-card page’s read (B-3dc8 U2, routes/channels.js GET reach-requests/:id): while paused an empty answer would say «no such request» — refused by name (store.index.live rows + the watchRequests table; userTodos.get for a wake item’s words)'],
    decideRequest: ['refused', 'async', 'owner decide route routes/channels.js:1382: index.update + CG.setLevel channels-access.js:902, 915'],
    expireWatchRequests: ['paused', 'async', 'minute sweep / boot: index.update channels-access.js:1696; no-op answer [] callers read .length'],
    withdrawWatchRequest: ['refused', 'async', 'agent route agent-routes.js:2478: index.update channels-access.js:1678'],
    reconcileAsks: ['paused', 'async', 'boot reconcile: index.update, userTodos, re-filing channels-access.js:1709-1736; no-op answer {expired:[],settled,resurfaced,refiled,presses}'],
    wakeHeldAt: ['refused', 'sync', 'refused while paused (no allow row): tables + rows channels-access.js:2230; held ⇒ NOT_HELD; the routes wakeRefused guard routes/channels.js:496 — the write after it is refused'],
    grainReadAt: ['refused', 'sync', 'refused while paused (no allow row): index peek or tables + CG channels-access.js:261'],
    resurfacePointers: ['paused', 'sync', 'boot reconcileAsks channels-access.js:1733 / migration migrations.js:910: walks live, reopens For-you items userTodos.setStatus :883; no-op answer a count'],
    openAccessPointers: ['refused', 'sync', 'migration: [] is taken as «done» and recorded {open:0} migrations.js:891-892; only a THROW fails and retries it channels-access.js:1784'],
    agentWatch: ['refused', 'async', 'agent door: setGrain channels-access.js:1025 or fileWatchRequest = For-you + index writes :1023, 1153, 1185'],
    agentUnwatch: ['refused', 'async', 'agent door: setGrain drop channels-access.js:1097'],
    agentWatchesFor: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (index live + accountAssignments/patternAssignments tables channels-access.js'],
    agentWatchCount: ['refused', 'sync', 'an agent’s own notifications counted over the index rows and its two tables (its limit, the wake-ask card; B-526c r937): while paused the held list counts none — an agent would be told of room it may not have — refused by name; the engine’s own callers use the access module’s count, never this door'],
    setAgentDirectory: ['refused', 'async', 'refused while paused (no allow row): adapters.json only an accounts write channels-access.js:948'],
    directoryLists: ['refused', 'sync', 'refused while paused (no allow row): pure over rec/en via ACL.directoryOf channels-access.js:936'],
    attention: ['allow', 'const', 'a constant — answers the same held or not'],
    attentionFacts: ['allow', 'const', 'a constant — the kept duplicate-inbox map (B-0f37): its ready and its stats read memory only, held or not'],
    setJudge: ['refused', 'async', 'refused while paused (no allow row): adapters.json only an accounts write channels-engine.js:6965'],
    labelJudged: ['refused', 'sync', 'writes an attention example attention.label save, channels-attention.js:217 after reading index.live channels-engine.js:7016; held ⇒ view null ⇒ not-found today'],
    owedPass: ['paused', 'async', 'owedTimers look → onFresh channels-engine.js:8186; timer 8139; no-op answer a count'],
    judgedRoadFor: ['refused', 'sync', 'refused while paused (no allow row): decision-road state of a filter, no index channels-engine.js:8211'],
    heldPass: ['paused', 'async', 'heldTimers look → onFresh / noteRecall channels-engine.js:5636; timer 5631; no-op answer a count'],
    membershipChanged: ['paused', 'async', 'the rosterChanged hook channels-wiring.js:235 → rosterPass (B-4f57: the roster-listed account’s births, returns and departures, one index update) + heldDigestPass + heldPass channels-engine.js:9669; returns a Promise'],
    rosterPass: ['paused', 'async', 'B-4f57: the roster-listed account listed by the roster’s change — admitListed / unlistedAt inside one index.update; coalesced, no timer; held ⇒ the walk lists later; no-op answer a count'],
    onFresh: ['paused', 'async', 'the hit funnel: match + wake + index ledger writes channels-engine.js:8228, 8244; pass / push work'],
    carryParked: ['paused', 'sync', 'agent-routes.js:2177 turn hook answer ignored: reads live, starts billedWake stashes channels-engine.js:8542; no-op answer 0'],
    listFor: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (walks an index read channels-access.js:1822; held ⇒ an empty list)'],
    readFor: ['refused', 'sync', 'agent route agent-routes.js:2245; writes the index on its road stampAgentRead channels-access.js:1942 → index.update :1975; held ⇒ a false «not found»'],
    readForAsync: ['refused', 'async', 'row B-5ab4 unit one: the agent route agent-routes.js read — a page of the stored log OFF THE LOOP (store.readPageAsync); stamps only a read of the tail (readReply → stampAgentRead); held ⇒ a false «not found»'],
    statusFor: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (outbox proposals + stillSees / convFor peeks channels-access.js:2022; held ⇒'],
    proposalsListFor: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (ownProposals + agentProposalView, read-only channels-access.js:2053)'],
    proposeRecall: ['refused', 'async', 'convFor peek; outbox create channels-outbound.js:906 + pointerSync :921; def :883'],
    reachCountFor: ['refused', 'sync', 'refused while paused (no allow row): walks live channels-access.js:1899; held ⇒ null'],
    mayUseFor: ['refused', 'sync', 'refused while paused (no allow row): reads the index rows an index read channels-access.js:3025 + CG rows; held ⇒ no rows'],
    signinExpiredFor: ['refused', 'sync', 'refused while paused (no allow row): rowsOf of the dead accounts channels-access.js:1913; held ⇒ []'],
    speakSignin: ['refused', 'async', 'refused while paused (no allow row): adapters.json signinDead + a For-you item channels-engine.js:7789'],
    retractSignin: ['refused', 'async', 'refused while paused (no allow row): adapters.json + closes the For-you item channels-engine.js:7889'],
    landSignin: ['refused', 'async', 'refused while paused (no allow row): adapters.json signinVerifying channels-engine.js:7858'],
    retractFailure: ['refused', 'async', 'refused while paused (no allow row): adapters.json failureItem + closes the item channels-engine.js:7900'],
    connectOffer: ['refused', 'sync', 'refused while paused (no allow row): registry + adapterRecords only; own refusal {ok:false,code,error} channels-auth.js:216'],
    connectOffers: ['refused', 'sync', 'refused while paused (no allow row): registry + adapterRecords channels-auth.js:227'],
    connectTaught: ['refused', 'sync', 'refused while paused (no allow row): registry + adapterRecords channels-auth.js:230'],
    flushPending: ['paused', 'async', 'a conversation windows delivery wake/stash + index ledger = the wake timers work channels-engine.js:9678, 8733; timer 8478; own refusals {ok:false,why}'],
    orphanWatchers: ['refused', 'sync', 'refused while paused (no allow row): boot census over index tables + live channels-engine.js:9350; held ⇒ []'],
    releaseStaleReservations: ['paused', 'async', 'boot GC: an index write dropping dead boots reservations channels-engine.js:9381, 9397; returns a Promise of a count'],
    capZeroDigests: ['refused', 'sync', 'refused while paused (no allow row): boot census via eachRowInEffect channels-engine.js:9411; held ⇒ []'],
    pendingWindows: ['refused', 'sync', 'refused while paused (no allow row): in-memory wake timers channels-engine.js:9684'],
    REQUESTS_PER_MINUTE: ['allow', 'const', 'a constant — answers the same held or not'],
    RECONCILE_SECONDS: ['allow', 'const', 'a constant — answers the same held or not'],
    PAGE: ['allow', 'const', 'a constant — answers the same held or not'],
    MAX_PAGES: ['allow', 'const', 'a constant — answers the same held or not'],
    KICK_MIN_INTERVAL_MS: ['allow', 'const', 'a constant — answers the same held or not'],
    PUSH_NOTIFY_DEBOUNCE_MS: ['allow', 'const', 'a constant — answers the same held or not'],
    PENDING_CAP: ['allow', 'const', 'a constant — answers the same held or not'],
    ESTIMATE_CAP: ['allow', 'const', 'a constant — answers the same held or not'],
    DEFAULT_BUDGET_PER_MIN: ['allow', 'const', 'a constant — answers the same held or not'],
    WATCH_TTL_MS: ['allow', 'const', 'a constant — answers the same held or not'],
    DISCOVERY_MAX_PAGES: ['allow', 'const', 'a constant — answers the same held or not'],
    REFRESH_QUEUE_CAP: ['allow', 'const', 'a constant — answers the same held or not'],
    REFRESH_OWNER_RESERVE: ['allow', 'const', 'a constant — answers the same held or not'],
    REFRESH_WAIT_MS: ['allow', 'const', 'a constant — answers the same held or not'],
    refreshQueueOf: ['refused', 'sync', 'refused while paused (no allow row): the drain census in memory channels-engine.js:4909'],
    idle: ['allow', 'async', 'waits for the engine to settle — reads no family'],
    tick: ['paused', 'sync', 'the 5 s scheduler step: syncPushLanes, sweeps, passes channels-engine.js:9287; interval 9427; the worktree already returns while held'],
    messageFacts: ['refused', 'async', 'vendor e.adapter.factsOf channels-engine.js:5318 + fx side lines the store’s appendSide :5339'],
    threadRead: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (local thread view from thIx + index.live channels-engine.js:6037; convOr404 '],
    threadRefresh: ['refused', 'async', 'vendor e.adapter.threadHistory + appendRecords + index.update channels-engine.js:6107, 6137'],
    threadOlder: ['refused', 'async', 'past the local page it calls threadRefresh {older:true} channels-engine.js:6227'],
    reactionsRead: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (local fold of the side log, reactionsFor channels-engine.js:6484; convOr404 '],
    reactionsRefresh: ['refused', 'async', 'vendor e.adapter.reactions + appendSides channels-engine.js:6544'],
    react: ['refused', 'async', 'vendor e.adapter.react + self delta side line channels-engine.js:6605'],
    unreact: ['refused', 'async', 'vendor e.adapter.reactions / unreact channels-engine.js:6642, 6653'],
    emojiSet: ['refused', 'async', 'refused while paused (no allow row): account-level reaction set via vocabularyOf channels-engine.js:6713; the reaction set of every adapter is a static list today'],
    emojiImage: ['refused', 'async', 'cache miss fetches vendor e.adapter.emojiImage + attachmentPut channels-engine.js:6759; never reads the index account-level fetch'],
    avatarImage: ['refused', 'async', 'memo miss fetches vendor e.adapter.avatarImage + avatarPut channels-engine.js:6858; authorIsOurs reads the index ⇒ not-found while held unless memo-cached'],
    migrateThreads: ['refused', 'sync', 'migration: index.live scan + index.update + adapters stamp channels-engine.js:6945; held ⇒ stamps adapters, reset 0, RECORDED done migrations.js:590 — must THROW to retry'],
    setReactionPolicy: ['refused', 'async', 'refused while paused (no allow row): adapters.json only an accounts write channels-engine.js:6955'],
    proposeReaction: ['refused', 'async', 'convFor index peek; outbox create channels-outbound.js:847; direct ⇒ sendNow :863; def :807'],
    readThreadFor: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (convFor peek + threadRead, a local fold, no vendor channels-access.js:1992)'],
    agentThreadRefresh: ['refused', 'async', 'the agents thread walk = threadRefresh {by:agent} channels-engine.js:6195'],
    withView: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (render helper over caller records: side log + index.live walked stamps chann'],
    reactionsFor: ['refused', 'sync', 'a person’s / an agent’s read: while paused an empty answer would say «no such conversation» or «nothing» — refused by name (side-log fold + namesOf index authors; empty Map on no account channels-engi'],
    rxStateOf: ['refused', 'sync', 'refused while paused (no allow row): the live entrys reaction-minute counters channels-engine.js:9694'],
    appendSides: ['refused', 'sync', 'writes the conversation side log the store’s appendSide + notifySide channels-engine.js:6474; suite-only door lambda :9695'],
  };
  function pauseDoors(api) { return pauseDoorsOf(api, HELD_DOORS, { held: indexHeld, error: pausedError, answer: pausedAnswer, say: sayPaused }); }   // THE ONE WRAPPER (src/channel-store.js)

  return pauseDoors({
    startedCount: () => starts,   // B-f276 A3: how many times the start ran (the start-on-read leg)
    pausedState: () => (indexHeld() ? { code: 'store-blocked', error: pausedWords(), held: store.heldOf(CHAN_FAMILIES) } : null),
    startDamagedEmpty: async (file) => (typeof store.startDamagedEmpty === 'function' ? store.startDamagedEmpty(file) : { ok: true, state: 'none' }),   // B-f276 1b: the damaged door   // B-f276 A2: the pause, asked by the routes and the raw API
    store, registry, digest, notify, pass, refreshConvCaps, markRead, messages, messagesAsync,
    noteHandedOver,   // lane owner-press-attended: a hand-over delivered a held wake's block — the row's «last wake held» clears
    retryConvCaps,   // lane gmail-reply-known: the owner's Retry on a refused send row
    // 2026-09-26: the aggregated IM — the reader surface, the scheduler's
    // override, the agent refresh, the three assignment grains, the migration
    conversationView, setRefresh, refresh, agentRefresh, watch, loadOlder, attachment, search, keptStates,
    walkStart, walkStop,   // B-5ab4 step 3A: the person's two doors of the earlier-messages walk
    // design 010: the vendor's own search (the owner's press / scroll), a hit in context, the agent's `--around`
    searchVendor, aroundOwner, readAroundFor, forgetSearchMemo,
    conversationName,   // B-c127: THE NAME LADDER by key (the touches store names a touch by it)
    grantsUnread: () => CG.unread(),   // r3059: the grants unread — the wall a remover outside the engine asks (the api cards' sweep)
    accountsBrief,   // B-5fe1: the account list a badge's hue is computed from
    healSelfAt,   // R3 (§23): the one-shot derivation of the owner's newest message for rows that predate the field
    setScopeAssignment, estimateScope, effectiveFor: (adapterId, convId) => effectiveFor(store.index.peek(`${adapterId}/${convId}`)), migrateAggregated,
    // R4 (2026-09-27): access and notification — two operations, access first; the compose verb; the agent's search
    setGrain, setAccess, setWatchers, removePattern, accessFor, accessForStats, migrateGrants, compose, searchFor, setAccountPolicy, effectiveForAccount,   // accessForStats: B-dfa4 r5450 hold (i) — the rows and the grains accessFor read (test-channel-acl's parity census)
    // lane channel-feed-authority: the scheduler's due rows of one account (the census legs) and the due index's counters
    dueListOf: (adapterId, { all = false, sync = true, turnMax = Infinity } = {}) => { const rec = adapterRecords().adapters.find((r) => r.id === adapterId); const e = rec && live.get(rec.id); return rec ? dueList(rec, e || { dueNow: new Set() }, now(), { all, sync, turnMax }) : null; },   // B-dfa4 cut 3: a census reads every due row, built in its turn (sync: false = the tick's reading)
    dueIndexStats: () => ({ ...dueStats, merging: dueMerging.size }),
    walkCostStats: () => ({ ...walkCost, kept: keptRows.size }),   // B-dfa4 U3: rows the recheck / revisions walks read, and the recheck turns answered kept
    recheckDueOf: (adapterId, t = null) => { const rec = adapterRecords().adapters.find((r) => r.id === adapterId); return rec ? recheckDueFor(rec, t == null ? now() : t) : null; },   // B-dfa4 U3: the drain turn's recheck list (the leg)
    revisionsPassOf: async (adapterId) => { const rec = adapterRecords().adapters.find((r) => r.id === adapterId); const e = rec ? adapterFor(rec) : null; return e ? revisionsPass(rec, e) : null; },   // B-dfa4 U3: one revisions recheck of an account (the leg)
    cadenceOf: (adapterId, convId) => { const rec = adapterRecords().adapters.find((r) => r.id === adapterId); const en = store.index.peek(`${adapterId}/${convId}`); return rec && en ? cadenceOf(rec, en) : null; },
    budgetOf: (adapterId) => { const rec = adapterRecords().adapters.find((r) => r.id === adapterId); return rec ? budgetView(rec, live.get(rec.id) || paceCarry.get(rec.id) || null) : null; },
    // R4: one scope digest per WATCHER — `pk` (`kind:id`) names it; without one, every watcher of that grain is flushed
    flushScope: async (adapterId, source, patternId, pk = null) => {
      const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
      if (!rec) return { ok: false, why: 'no-such-adapter' };
      if (pk) return flushScope(rec, source, patternId || null, pk, {});
      const holder = source === 'account' ? accountGrainOf(rec.id) : patternById(patternId);
      const results = [];
      // an ALL-AGENTS watcher is flushed per running conversation (its fan-out keys — each its own window and ledger)
      for (const w of holder ? heldRead(holder).watchers : []) {   // r5: the one reader (the account's access included)
        const pks = w.principal.kind === 'everyone' ? fanTargets().map((x) => pkOf(F.fanWatcher(w, x.cid).principal)) : [pkOf(w.principal)];
        for (const k of pks) results.push(await flushScope(rec, source, patternId || null, k, {}));
      }
      const first = results.find((x) => x && x.ok) || results[0] || { ok: false, why: 'not-watching' };
      return { ...first, results };
    },
    adapterRecords, laneOrScan, start, stop,
    vaultRows, vaultReveal, // lane vault-contents-window: the Vault window's masked rows + its one-value reveal
    vaultHeld,   // r3223 (3): the accounts whose sealed rows the last listing could not list because their own file is held
    // lane webhook-l1-server: THE HTTP INBOUND DOOR — an `http-inbound` push adapter's route hands a JUDGED event here and
    // it reaches the armed lane's emitter (onPushEvent: stored first, deduped by eventId, then indexed / broadcast / the
    // rule funnel); a lane not armed yet is armed now (its auth is local: `connected`). The route answers 200 only on
    // `persisted` (or a duplicate of a stored event).
    // lane webhook-l1-server: the channels secret-box (data/.channels-key) for the inbound door's callers file
    secrets: Object.freeze({ seal: (v) => box.enc(v), open: (v) => box.dec(v) }),
    pushInbound: async (adapterId, ev) => {
      const rec = adapterRecords().adapters.find((r) => r.id === adapterId && r.enabled !== false);
      if (!rec) return { ok: false, why: 'no-account', persisted: false };
      const e = adapterFor(rec);
      if (!e.liveToken) {
        if (!e.authState) { try { e.authState = await e.adapter.auth.state(); } catch { e.authState = null; } }
        if (pushWanted(rec, e)) armPush(rec, e);
      }
      if (!e.liveToken || !e.adapter.live || typeof e.adapter.live.deliver !== 'function') return { ok: false, why: 'not-armed', persisted: false };
      return e.adapter.live.deliver(ev);
    },
    // B-f32b r2: the census's definition (every row at `t`) and the paced census's clock walks, for the gates
    // B-dfa4 cut 2: the gates' oracle — the KEPT first read and the WALK (its definition) over the same instant and outbox. Its
    // kept read is a digest's first read in effect: it re-derives the badge's kept attention rows (attnFromFirst) as one does
    firstReadParity: () => attention.walk(() => {
      const t = now(), recs = adapterRecords(), byId = new Map(recs.adapters.map((r) => [r.id, r])), liveIx = store.index.live(), ctx = viewCtx(t);
      const kept = firstRead(byId, liveIx, ctx), walk = firstReadWalk(byId, liveIx, ctx);
      const shape = (r) => ({ conversations: r.conversations, heads: r.heads, attention: r.attention, cands: r.cands.map((en) => en.key).sort() });
      return { kept: shape(kept), walk: shape(walk), stats: { ...firstKept.stats, facts: firstKept.facts.size, objectKeys: [...firstKept.heads.keys()].filter((k) => k !== null && typeof k === 'object').length } };
    }),
    clientSwapCheck, clientSwapSettled: () => swapChain,   // B-166e part 2 (1): the gates run the check / await the one a reload, the boot or a door started
    schedulerExact: (adapterId, t = now()) => { const rec = adapterRecords().adapters.find((r) => r.id === adapterId); return rec ? schedulerScan(rec, t) : null; },
    censusStats: () => Object.fromEntries(censusCount),
    // lane scheduler-census-index: the census index's work — O(rows) builds, rows re-judged, rows read in all
    censusIndexStats: () => ({ ...censusIxStats }), CENSUS_INDEX_PROOF,
    schedulerIndexed: (adapterId, t = now()) => { const rec = adapterRecords().adapters.find((r) => r.id === adapterId); return rec ? schedulerOf(rec, clockIndexed(rec, t)) : null; },
    // design 008: the paged read + the first read's view counter (the scale suite's bound)
    rows, digestStats: () => ({ ...viewStats }),
    // verify r3: a READ-ONLY count of the per-account memories on the table above (the census leg + a diagnostic)
    keptAccountsOf: (adapterId) => ({ heads: firstKept.heads.has(adapterId), sums: rowKept.by.has(adapterId), negative: !!(rowKept.by.get(adapterId) && Object.values(rowKept.by.get(adapterId)).some((v) => v < 0)) }),   // r7461: a READ-ONLY look for the gates
    liveMemSizes: (adapterId) => { const e = live.get(adapterId); if (!e) return null; const out = {}; for (const [name, spec] of Object.entries(LIVE_MEMS)) { const top = e[name]; let n = 0; if (top) { if (spec.nested) { for (const m of top.values()) n += m.size; } else n = top.size; } out[name] = n; } for (const k of ['feedSeen', 'feedGroups', 'feedUnlisted']) if (e[k] && typeof e[k].size === 'number') out[k] = e[k].size; return out; },   // verify r2: + the change feed's bounded memories
    LIVE_MEM_KEEP_MS,
    connect, reauthorize, finishAuth, cancelAuth, narrowAuth, oauthNarrow, disconnect, setEnabled, setOptions, adapterView,
    // lane lark-threads (B3): the owner's names for authors
    setAlias, aliasesOf,
    // r4 (design-integrations-per-account): the account's own client, the
    // transient consent, duplicate / remove with its reference check, the
    // owner-only config (D3), the in-place edits and the legacy own → custom copy
    clientFor, startOAuth, oauthStatus, oauthCancel, oauthCallback, oauthLanding, consentLandingOf, duplicate, referencesOf, remove, purgeAgain, setLabel, setCustomSecret, adapterConfig, mountClientsFor,
    inlineLegacyClient, inlineLegacyClients, DUPLICATE_FIELDS, DUPLICATE_NEVER,
    // a fresh record of a connectable type, never stored — the suites' baseline for "a copy differs only where DUPLICATE_FIELDS says"
    blankRecord: (kind) => newRecord(connectableFor(kind), { id: kind }),
    // 2026-09-22 the account model: the offered credentials (key + label) and the legacy stamp
    offeredCredentials, defaultCredentialKey, stampCredentialKeys, stampIdentities,
    // P1b: the push lanes
    setPush, syncPushLanes, pushView, kick: (adapterId) => { const rec = adapterRecords().adapters.find((r) => r.id === adapterId); if (rec) kick(rec, adapterFor(rec)); },
    oauth: flows,
    // P2: assign / filter / wake
    setAssignment, setFilter, estimateFilter, settleWakes, coalesceSeconds,
    previewRule,   // lane notify-rules-r2: the Notify… dialog's local preview of ONE keyword / regex rule
    // B-2198: the raw API's engine side (src/server/channel-api.js is its orchestrator)
    apiGrants, apiExceptOf, setApiGrants, setApiWindow, apiWindows, apiEntryOf, apiTierFor, apiCredential, apiAccounts,
    // P3: outbox / policy / reach + the agent-facing reads (§9, §8, §11)
    composeEach,   // lane webhook-l1-server: compose --caller ⇒ one proposal per caller (its own line: test-channel-outbox anchors the next)
    propose, approve: (id, o) => onProposal(id, () => approve(id, o)), reject: (id, o) => onProposal(id, () => reject(id, o)), outboxView, expireSweep, pointerSync, receipt,
    filesSweep, outboxAttachment,   // design 005 §2.B (B-fd1f): attachments retention + the owner's file
    // 2026-09-27: the agent withdraws / replaces its OWN proposal (a decision of the user waits for a replace in flight)
    withdrawProposal, resendRest, replaceProposal, reconcileReceiptFates,   // lane bl-msg B-da74: «Send the rest»
    // P4: reconcile / the boot sweep / the per-channel honesty switch
    reconcile: (id, o) => onProposal(id, () => reconcile(id, o)), sweepSending, sweepReplaces, releaseHeld, setSenderHonesty, honestyLineFor, deprecatedReceiptWakes,   // verify r2: two Check-outcome presses ask the adapter ONCE
    collectReceipt,   // lane channel-direct-send-sync: the drafting CLI reads a direct send's receipt inline (GET status?id&collect=1)
    setPolicy, policyFor, setReach, reachView, reachFor, reachWalkOf, request, requestView, decideRequest,
    expireWatchRequests, withdrawWatchRequest, reconcileAsks,   // lane bl-msg B-ae13: the asker takes its own wake request back; lane wake-approve-card r3: a wake ask's lifetime + the asks' boot reconcile (suites drive them)
    wakeHeldAt,   // lane wake-approve-card r4: does this grain hold a wake? (the routes ask it before EVERY grain write — wakeRefused)
    grainReadAt,   // r5: THE one reader of a grain (the access above it included; every stored row, active or inert) — «held» reads it
    resurfacePointers, openAccessPointers,   // r4: the 2026-10-closed-access-pointers-hidden migration (src/server/migrations.js) goes through these
    agentWatch, agentUnwatch, agentWatchesFor, agentWatchCount, setAgentDirectory, directoryLists,   // lane channel-agent-watch; B-526c r937: agentWatchCount — what an agent's own limit and its wake-ask card count
    attention, setJudge, labelJudged,   // lane decision-attention: the judged rows' scan, the account's "never judge", a label
    attentionFacts: { ready: () => attnInbox.ready(), drop: () => attnInbox.drop(), stats: () => attnInbox.stats() },   // B-0f37: the kept duplicate-inbox map (its suites' reads; drop = the judge switched off)
    owedPass, judgedRoadFor,
    heldPass, membershipChanged: () => { rosterPass(); if (heldDigest.size) heldDigestPass(); return heldUnread.size ? track(heldPass()) : Promise.resolve(0); },
    rosterPass,   // B-4f57: the roster lists its own account at once (membershipChanged runs it; a suite awaits it by hand)   // B-43bc cure: the kept deliveries' look (the store's signal; a suite drives heldPass by hand)   // lane judged-watch-state: the owed re-judgment's look (a suite drives it by hand) + the doors' reading of a judged road
    onFresh,   // lane channel-agent-watch: the hit dispatch, driven by test-channel-agent-watch ⑤ with records the store already holds
    carryParked,   // lane stash-pending-live: a member's own turn (the hook's stash drain) carries what its watchers parked
    listFor, readFor, readForAsync, statusFor,
    proposalsListFor, proposeRecall,   // lane channels-proposals-recall: the agent's own proposals as a list; a recall of the user's message, proposed
    reachCountFor,   // lane channels-teach: the hook teaches vibespace-channels on this (a count, never a render)
    mayUseFor,   // unit what-it-may-use: the channel doors for ONE conversation, off the prepared rows (Session Properties «What it may use»)
    signinExpiredFor, speakSignin, retractSignin, landSignin, retractFailure,   // lane channel-reauth-visible: the hook's dead-sign-in names; the items' doors (suites drive them)
    connectOffer, connectOffers, connectTaught,   // lane pod-oauth-callback: the agent's `connect` verb, `list`'s not-connected line, the 'connect' reach word
    flushPending: (adapterId, convId, opts) => { const rec = adapterRecords().adapters.find((r) => r.id === adapterId); return rec ? flushPending(rec, convId, opts || {}) : Promise.resolve({ ok: false, why: 'no-such-adapter' }); },
    // R4: a window is per (conversation | scope, WATCHER) — `key` names the conversation (or `scope:acct:<id>` / `scope:pat:<id>`), `principal` the watcher
    orphanWatchers,
    // R4 verify r5: the boot GC of a dead boot's stuck wake reservations (a
    // suite drives it by hand — it also runs in `start()`)
    releaseStaleReservations, capZeroDigests,
    bootSweep, bootSweepStats: () => ({ ...bootSweepStats }), rejudgeConvCaps, rejudgeStats: () => ({ ...rejudgeStats }),   // B-dfa4 cut 3: the boot's one sweep (its legs: parity, a write between two slices)
    digestReady, digestWaitMs: DIGEST_WAIT_MS, digestWarm: digestWarmStart, digestWarmStats: () => ({ ...digestWarmStats }),   // B-dfa4 cut 4: the first digest's warm-up (its legs: test-sliced-walk (h))
    rowResumStats: () => ({ ...rowResumStats, running: !!rowKept.resum }),   // B-dfa4 r5450 hold (ii): the row facts' sliced re-sum after a void (its legs: test-sliced-walk (i))
    pendingWindows: () => [...wakeTimers.entries()].map(([k, w]) => { const i = k.lastIndexOf('|'); return { key: i > 0 ? k.slice(0, i) : k, principal: i > 0 ? k.slice(i + 1) : null, kind: w.kind, startedAt: w.startedAt }; }),
    REQUESTS_PER_MINUTE, RECONCILE_SECONDS, PAGE, MAX_PAGES, KICK_MIN_INTERVAL_MS, PUSH_NOTIFY_DEBOUNCE_MS, PENDING_CAP, ESTIMATE_CAP,
    DEFAULT_BUDGET_PER_MIN, WATCH_TTL_MS, DISCOVERY_MAX_PAGES, REFRESH_QUEUE_CAP, REFRESH_OWNER_RESERVE, REFRESH_WAIT_MS,
    // r5: the refresh request set as a suite / a diagnostic reads it; `tick` = the scheduler's one step (the suites drive it by hand)
    refreshQueueOf, idle, tick,
    // lane channel-threads (2026-09-28): threads + reactions — the owner's routes, the read shape, the side log
    messageFacts,   // lane message-facts (B-f066): the owner's Details on a message stored before its facts
    threadRead, threadRefresh, threadOlder, reactionsRead, reactionsRefresh, react, unreact, emojiSet, emojiImage, avatarImage, migrateThreads, setReactionPolicy, proposeReaction, readThreadFor, agentThreadRefresh,
    withView: (adapterId, convId, records, o = {}) => withView(adapterRecords().adapters.find((r) => r.id === adapterId) || null, records, { ...o, convId }),
    reactionsFor: (adapterId, convId, ids) => { const rec = adapterRecords().adapters.find((r) => r.id === adapterId); return rec ? reactionsFor(rec, convId, ids) : new Map(); },
    rxStateOf: (adapterId) => { const e = live.get(adapterId); return e ? { reserved: Drain.rxMinuteAt(e.rxMinute, now()).n, calls: (e.rxCalls || []).filter((x) => now() - x < 60e3).length } : null; },
    appendSides: (adapterId, convId, sides) => { const rec = adapterRecords().adapters.find((r) => r.id === adapterId); return rec ? appendSides(rec, convId, sides) : { appended: 0 }; },
  });
}

module.exports = { create, clientSwapStep, previewText, SETTING_BOUNDS, DUPLICATE_FIELDS, DUPLICATE_NEVER, CUSTOM_KEY, PENDING_FLOW_TTL_MS, REQUESTS_PER_MINUTE, DEFAULT_BUDGET_PER_MIN, WATCH_TTL_MS, DISCOVERY_MAX_PAGES, REFRESH_QUEUE_CAP, REFRESH_OWNER_RESERVE, REFRESH_WAIT_MS, ATTACHMENT_MAX_BYTES, RECONCILE_SECONDS, BACKOFF_MS, PAGE, MAX_PAGES, FAILURES_BEFORE_LOUD, REAL_ADAPTERS, KEY_FILE, INBOX_KEY, KICK_MIN_INTERVAL_MS, PUSH_NOTIFY_DEBOUNCE_MS, PUSH_EVENT_DEDUP_MAX, PENDING_CAP, ESTIMATE_CAP, COALESCE_DEFAULT_SECONDS, COALESCE_MAX_SECONDS, BOOT_PENDING_DELAY_MS };
