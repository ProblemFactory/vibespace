'use strict';
/**
 * THE SLACK ADAPTER (design 012, lane S1 slack-core — B-ff09: Slack as the fourth Channels adapter). ORCH tier, the
 * §4 contract (src/channels/index.js), the same shape as lark.js and gmail.js.
 *
 * ONE PERSON, ONE INTERNAL APP, ONE PASTED TOKEN (F1, F2, D1, D2). Each person creates their own internal Slack app
 * from the link VibeSpace builds (src/channels/slack-manifest.js), installs it, and pastes the User OAuth Token
 * (`xoxp-…`) back: oauth-loopback's `paste` mode carries the flow — `auth.begin()` answers `{mode:'paste',
 * consentUrl: <the manifest link>}`, `auth.finish(flowId, pasted)` judges the paste's SHAPE (a bot / app token is
 * refused by name, the flow stays open for the right one) and the exchange is ONE `auth.test` with it: who it is
 * (`T…/U…` — the identity key `userId`, design D11), the workspace, and the scopes from the `x-oauth-scopes` header.
 * The token never expires (rotation off in the manifest); it is written only through the engine's sealed token store,
 * never logged, echoed or carried in an error (`withoutSent` scrubs the Bearer by value from every vendor answer).
 *
 * TWO PASTES (design 017): the SAME flow first takes an app configuration token in step 1's box (`box: 'config'`) —
 * ONE `apps.manifest.create` with it as the Bearer (a JSON POST), the app id kept, `credentials` never read, the token
 * dropped in `finally` (no record, log, error or flow holds it) — and answers `{continue: true, step: 'created',
 * facts}`: the flow keeps running at step 2 (the app's install page by id); step 3's box takes the `xoxp-` as above.
 * A token in the wrong box is refused by its shape before any call (slack-manifest.js `pasteAction`).
 *
 * ONE APP PER WORKSPACE (design 018): an account bound to a workspace app — `cluster:<k>` (a preset: client id,
 * secret, relay page, workspace) or `custom` (the client id / secret typed for the person's own workspace app) — signs in
 * on Slack's consent page (oauth-loopback `public`): `auth.begin({origin})` builds the authorize URL with the redirect
 * (the relay › this instance's https origin › none) and a state the engine signs; the code comes back through the
 * instance's GET landing route (or a paste) and the exchange is ONE `oauth.v2.access` (client id + secret as HTTP Basic,
 * read from the resolved client INSIDE the call, the same `redirect_uri` the consent carried) then the paste path's own
 * `auth.test` with the new `xoxp-` — the account record is the paste path's, byte for byte. An account with no client
 * key is the per-person path above, unchanged.
 *
 * POLL ONLY (S1). `users.conversations` lists every conversation the person is in (channels, private channels, group
 * DMs, DMs — an app's DM flagged `app`, never a "Direct" tag); `conversations.history` pages newest-first to the
 * stored anchor (`oldest`); `conversations.replies` answers a thread from its first reply on (`threads.order: 'oldest'`); reactions are a per-message list
 * (`reactions.get` — `read:'list'`, design F4: an `inline` declaration would drop them all) answered from the last
 * page's own `reactions[]` when it is fresh. Every request goes token → THE PER-METHOD BUCKET (slack-limits.js, D3:
 * Slack meters each method × workspace × app on its own) → the engine's pace → the meter → the request; a spent
 * method is the typed `rate-limited` with `retryAfterSec`, a 429 honours `Retry-After` for that method alone.
 *
 * SENDING AS THE PERSON, THROUGH THE OUTBOX (D8, D20, D21; «send directly», 主开发 r11355): `caps.policyModes:
 * ['review', 'direct']` — "send directly" is chosen for ONE conversation at a time (`accountPolicyModes: ['review']`: the
 * account always asks first) and holds only where who would see it is a kind in `directAudiences` (a DM, a private channel,
 * the workspace); a conversation shared with another organization, or one whose audience is not known yet, waits for the
 * person (src/channel-policy.js withAudience — the policy read, the picker, the send cap and the verdict read it); the
 * default stays review; `caps.prepareSend` — when a
 * proposal is made, `prepareSend(convId, {text})` resolves each `@Name` against the conversation's members ONCE
 * (two people answering one name = `unresolved`, the proposal refused by name; no one = words that notify nobody; where
 * not every member is known, a name is looked for among everybody known and what stays open is said: row B-0f7e)
 * and says who will be notified; that decision is stored on the proposal, shown on the card and handed back verbatim
 * to `send` (a member renamed meanwhile changes nothing). `convCaps.audience` says who will SEE it (a DM, a private
 * channel, the whole workspace, people of another organization). `idempotency: 'none'`: Slack has no idempotency
 * key, so a lost answer stays `unknown` and the card says to check Slack — never resent.
 *
 * WHAT THE FIRST REAL INSTALL ANSWERS (the lane cannot call Slack): the adapter writes each probe into the account's
 * setup report BY NAME (`state.setup.probes`) the first time it can see it — `lastRead` (does `conversations.info`
 * carry `last_read`), `sendMarker` (does a sent message carry an app marker), `userOnlyManifest` (the user-scope-only
 * manifest was accepted — a pasted token proves it), `scopes` (the header), `planLimited` (`is_limited`),
 * `historyTier` (a page asked for 50+ that answers more than 15 — the internal-app tier is real).
 *
 * EVERY OUTBOUND HOST IS DECLARED in `EGRESS`: the Web API on slack.com and the files on files.slack.com — a file URL
 * on any other host is refused BEFORE the token could be sent there.
 *
 * AN ORG-WIDE INSTALL (lane slack-org-team-id, B-8ca4 + B-091e): on an Enterprise Grid an app may be installed on the
 * whole ORGANIZATION (`is_enterprise_install: true` on `auth.test` / `oauth.v2.access`); its token is the org's, so a
 * workspace-scoped method must name the workspace (`team_id`) or Slack answers `missing_argument` /
 * `team_access_not_granted`. The token record learns the kind (`isEnterpriseInstall`) and the workspace (`team`, its
 * source in `teamFrom`); `METHOD_SCOPE` names every method this file sends as `workspace` or `org`, and `withTeam` —
 * called by `api()` alone — adds `team_id` to a `workspace` method on such a record. A workspace-level record (every
 * record before this lane: no field reads as `false`) sends byte-identical requests.
 */
const { makeRecord, makeConversation, peerName, validateFacts } = require('../channel-record.js');
const { ChannelError, walkLost, notConnectedError, retryAfterSeconds, sentSecrets, withoutSent, bodyChunks } = require('./index.js');
const { budgetOf, paceOf } = require('../channel-settings.js');
const MANIFEST = require('./slack/manifest.js');   // lane dc-channels-manifest: this vendor's declarations (PURE) — its settings table, integration row, option rows
const Text = require('./slack-text.js');
const Limits = require('./slack-limits.js');
const Manifest = require('./slack-manifest.js');
const CR = require('../consent-road.js');   // lane gmail-connect-wall (PURE): routeAllowed — a company app's own-address road is its admin's fact
const Words = require('./slack-words.js');
const SR = require('../channel-search.js');   // lane slack-search: the search row's bounds + the snippet bound (PURE)

const KIND = 'slack';
const LABEL = 'Slack';
/** The integration row this adapter consumes — a `signin:'paste'` row: no client, nothing to resolve (each person's
 *  own app). The adapter never asks `resolveIntegration('slack')` for a credential — there is none. */
const INTEGRATION = 'slack';
const API = 'https://slack.com/api/';
const FILES_ORIGIN = 'https://files.slack.com/';
const EGRESS = Object.freeze(['slack.com', 'files.slack.com', 'avatars.slack-edge.com']);   // + lane channel-avatars: uploaded profile pictures
/** B-2198: THE RAW-API ROW (the one schema: src/channels/index.js validateApi) — Slack's facts for the raw API's fence,
 *  declared HERE beside `apiBearer`; the fence and the orchestrator read this row and name no vendor. */
const API_ROW = Object.freeze({
  label: 'Slack',
  hosts: Object.freeze(['slack.com']),
  docs: Object.freeze(['https://api.slack.com/methods']),
  // 主开发 r11562: a POST reads only where Slack's own page says so, anchored at both ends. The family's page: https://docs.slack.dev/reference/methods
  // (walked 2026-12-13: no method there whose name ends in one of the four verbs changes data — e.g. «Lists all channels in a Slack team.»,
  // «Gets information about a user.», «Fetches a conversation's history of messages and events.», «Retrieve a thread of messages posted to a
  // conversation»). The search reads' pages: https://docs.slack.dev/reference/methods/search.all «Searches for messages and files matching a
  // query.», https://docs.slack.dev/reference/methods/search.files «Searches for files matching a query.»,
  // https://docs.slack.dev/reference/methods/search.messages «Searches for messages matching a query.»; a method takes a POST too:
  // https://docs.slack.dev/apis/web-api/ «POST parameters presented as `application/x-www-form-urlencoded`»
  // B-a2df (主开发 r11624 V1): SLACK's PATHS NAME METHODS — the same page: «Pass arguments as: GET querystring parameters, POST
  // parameters presented as `application/x-www-form-urlencoded`, or a mix of both GET and POST parameters» — so the verb does not class
  // a call here: a GET or a HEAD reads only at the paths this list names too (`methodsInPath`), any other is a write. The named reads
  // beside the two families, each its page: https://docs.slack.dev/reference/methods/auth.test «Checks authentication & identity.»,
  // https://docs.slack.dev/reference/methods/conversations.members «Retrieve members of a conversation.»,
  // https://docs.slack.dev/reference/methods/users.conversations «List conversations the calling user is a member of.»,
  // https://docs.slack.dev/reference/methods/users.getPresence «Gets user presence information.»,
  // https://docs.slack.dev/reference/methods/users.lookupByEmail «Find a user with an email address.»,
  // https://docs.slack.dev/reference/methods/users.profile.get «Retrieve a user's profile information, including their custom status.»,
  // https://docs.slack.dev/reference/methods/team.profile.get «Retrieve a team's profile.»,
  // https://docs.slack.dev/reference/methods/reactions.get «Gets reactions for an item.»,
  // https://docs.slack.dev/reference/methods/chat.getPermalink «Retrieve a permalink URL for a specific extant message»
  // r11686 S2 — THE PRICE OF THE FENCE PAID BACK BY NAME (reads a working agent made by GET at the release; each its page, walked
  // 2026-12-13): https://docs.slack.dev/reference/methods/chat.scheduledMessages.list «Returns a list of scheduled messages.»,
  // https://docs.slack.dev/reference/methods/team.externalTeams.list «Returns a list of all the external teams connected and details
  // about the connection.», https://docs.slack.dev/reference/methods/dnd.teamInfo «Retrieves the Do Not Disturb status for up to 50
  // users on a team.», https://docs.slack.dev/reference/methods/users.identity «Get a user's identity.»,
  // https://docs.slack.dev/reference/methods/api.test «Checks API calling code.»,
  // https://docs.slack.dev/reference/methods/canvases.sections.lookup «Find sections matching the provided criteria»,
  // https://docs.slack.dev/reference/methods/assistant.search.context «Searches messages, files, channels and users across your Slack
  // organization.» — NOT named (an admin's or an export's, not a working agent's read): team.billableInfo, team.accessLogs,
  // team.integrationLogs, apps.manifest.export, migration.exchange, slackLists.download.get, users.discoverableContacts.lookup
  readByPost: Object.freeze([/^\/api\/[a-z.]+\.(list|info|history|replies)$/, /^\/api\/search\.(all|files|messages)$/, /^\/api\/(auth\.test|conversations\.members|users\.conversations|users\.getPresence|users\.lookupByEmail|users\.profile\.get|team\.profile\.get|reactions\.get|chat\.getPermalink|chat\.scheduledMessages\.list|team\.externalTeams\.list|dnd\.teamInfo|users\.identity|api\.test|canvases\.sections\.lookup|assistant\.search\.context)$/]),
  methodsInPath: true,
  sensitive: Object.freeze([/^\/api\/admin\./, /\.(delete|remove|kick|invite|archive)$/, /^\/api\/files\.upload/, /^\/api\/users\.admin/]),
});
const i18nKey = (s) => s;
/** Per-record OPTIONS: archived channels are skipped by default (`exclude_archived`); the owner may list them. */
const OPTIONS = Object.freeze([
  { key: 'archived', label: i18nKey('Archived channels'), default: 'skip', choices: Object.freeze(['skip', 'list']), rebuild: false,
    choiceLabels: Object.freeze({ skip: i18nKey('Skip archived channels'), list: i18nKey('Also list archived channels (read once, never polled)') }),
    help: i18nKey('Archived channels can be read but not written to. Skipping them keeps the first read short.') },
]);
function optionOf(record, key) {
  const d = OPTIONS.find((o) => o.key === key);
  const o = (record && record.options) || {};
  const v = o[key];
  return v === undefined || v === null || v === '' ? (d ? d.default : undefined) : v;
}
const REQUEST_TIMEOUT_MS = 20000;
const FIRST_INGEST_MAX = 200;
const WALK_TTL_MS = 5 * 60 * 1000;
const PAGE_MAX = 200;                     // a history / replies page asked of Slack (Tier 3 allows up to 999)
const PEOPLE_TTL_MS = 6 * 3600e3;
const PEOPLE_MAX = 5000;
const PEOPLE_LOOKUPS_PER_CALL = 10;       // users.info asked per page for authors the cache does not hold (Tier 4)
const PEOPLE_LIST_PAGES = 5;              // users.list pages read per 6 h (Tier 2; 200 people a page)
const MEMBERS_TTL_MS = 30 * 60 * 1000;
const MEMBERS_MAX = 1000;
const MENTIONS_MAX = 50;                  // the registry's prepared-mention bound (src/channels/index.js) — counted here first
const DIRECTORY_PROPOSE_MS = 8000;        // the follow-up: a directory read inside a propose ends well under the CLI's write budget
const TEAMS_MAX = 50;
const RX_CACHE_TTL_MS = 60 * 1000;
const RX_CACHE_MAX = 2000;
const ATTACH_MAX_BYTES = 100 * 1024 * 1024;
/** lane channel-avatars (B-5fe1): a person's UPLOADED picture lives here (Slack's default face is a gravatar — no
 *  picture: the initials stay); fetched with NO token, ≤ 256 KiB. */
const AVATAR_ORIGIN = 'https://avatars.slack-edge.com/';
const AVATAR_MAX_BYTES = 256 * 1024;
/** lane slack-search: `search.messages` pages by NUMBER (1…100 — the vendor's own bound on `page`). */
const SEARCH_PAGES_MAX = 100;
/** The "around" read's after-window floor (s): the messages after a hit are read inside half the span its before-page
 *  covered, never less than this (Slack answers a window newest first — see `around`). */
const AROUND_SPAN_MIN_SEC = 600;
const THREAD_IN_LINK_RE = /[?&]thread_ts=(\d{9,11}\.\d{1,6})(?:&|$)/;
/** The thread a search MATCH sits in: its own `thread_ts`, else the one its permalink names (Slack's documented match
 *  carries no thread field; a reply's permalink ends `?thread_ts=<root>&cid=<channel>`). PURE. */
function threadOfMatch(m) {
  if (m && TS_RE.test(String(m.thread_ts || ''))) return String(m.thread_ts);
  const x = THREAD_IN_LINK_RE.exec(typeof (m && m.permalink) === 'string' ? m.permalink.slice(0, 2048) : '');
  return x ? x[1] : null;
}
/** The picture address a `users.info` answer names (`profile.image_72`), '' = no uploaded picture. Peer bytes. */
function avatarUrlOf(u) {
  const p = u && typeof u === 'object' && u.profile && typeof u.profile === 'object' ? u.profile : null;
  if (!p || p.is_custom_image === false) return '';
  const raw = typeof p.image_72 === 'string' && p.image_72.length <= 2048 ? p.image_72 : '';
  return raw.startsWith(AVATAR_ORIGIN) && !/[\s\\]/.test(raw) ? raw : '';
}
const SEND_GAP_WAIT_MS = 1100;   // one wait for Slack's per-conversation second, then the bucket decides
/** lane channel-upload-retry (userW inc-mw35tppf-jrvo: files.slack.com answered one file's bytes HTTP 504 and the send
 *  stopped "partly sent"): a TRANSPORT failure of a file's BYTES step is tried again before any refusal is said — by THE
 *  plan the Lark twin shares (src/channel-upload-plan.js: the count, the 1 s / 3 s backoff, r2 the vendor's Retry-After
 *  and the send's budget). Only the bytes step: nothing shows in Slack until `files.completeUploadExternal` names the
 *  file (an id never completed is aborted by Slack). */
const Plan = require('../channel-upload-plan.js');
/** The failure of an upload the plan stopped trying: the last transport failure, its words saying why it stopped. */
const stoppedUpload = (e, n, stop) => new ChannelError('transport', `${e.message} ${Plan.stopWords({ n, stop, retryAfterSec: e.detail && e.detail.retryAfterSec })}`, { retryable: true, detail: { ...(e.detail || {}), attempts: n, stopped: stop } });
/** r3 m1: a retry's URL ask — callSlack's own 20 s at most, and it leaves the bytes their minimum window. */
// r4 (B-0207): a retry's chain is three requests — the URL ask leaves the bytes AND the completing call their minimum, the
// bytes leave the completing call its; the fit check counts all three
const ASK_WINDOW = Object.freeze({ ownMs: REQUEST_TIMEOUT_MS, leaveMs: 2 * Plan.UPLOAD_MIN_WINDOW_MS });
const BYTES_WINDOW = Object.freeze({ ownMs: Plan.UPLOAD_WINDOW_MS, leaveMs: Plan.UPLOAD_MIN_WINDOW_MS });
const ATTEMPT_NEED_MS = 3 * Plan.UPLOAD_MIN_WINDOW_MS;
/** r4: the send's time ran out before a request that follows a landed retry could leave — nothing of it was sent */
const budgetStop = (what) => new ChannelError('transport', `slack ${what}: the send's time ran out after a retry — not sent (budget)`, { retryable: true, detail: { method: what, stopped: true, budget: true } });
const TS_RE = /^\d{9,11}\.\d{1,6}$/;
const ID_RE = /^[A-Z0-9][A-Z0-9_]{1,40}$/;
const tsMs = (ts) => (TS_RE.test(String(ts || '')) ? Math.round(Number(ts) * 1000) : 0);
const msTs = (ms) => (Number(ms) > 0 ? (Number(ms) / 1000).toFixed(6) : null);

/** lane dc-channels-consent: THE CONSENT ROW (src/channels/index.js validateConsent) — a workspace app's Allow comes back
 *  to `GET /api/channels/oauth/cb/slack` (design 018: the state is Slack's `v1.<facts>.<hmac>`, judged here, signed by
 *  the engine's per-boot key; the page in en / zh / ja); the per-person app is the paste-back. */
const CONSENT = Object.freeze({
  mode: Object.freeze(['public', 'paste']),
  landing: Object.freeze({ stateVerdict: Manifest.stateVerdict, landingHtml: Words.landingHtml }),
  relayUrlSetting: Object.freeze({ key: 'slackRelayUrl', fallback: Manifest.RELAY_DEFAULT }),   // the server setting channels.<key>
});

/** THE CAPABILITY ROW (design §4 Lane S1). */
const caps = Object.freeze({
  receive: 'poll',
  directoryClass: 'kind',   // 主开发 r8849: a single chat by the single-chats switch, a channel by the group switch
  mentions: 'people',   // lane attention-rule-at-you: rich_text `user` elements → mentions (slack-text.js; usergroup / broadcast keep their own kind)
  pollInterval: { hot: 30, cold: 300, floor: 10 },   // D5: no Slack-only cadence — the tiers, the floor and the budget ladder bound it
  scanSources: null,
  browserSignIn: true,   // B-e630: its own web app works in a signed-in browser profile
  scanLatency: null,
  history: 'page',
  historyBySource: null,
  listConversations: true,
  sendAs: ['user'],                 // AS THE PERSON (the user token) — convCaps narrows per conversation
  // lane channel-send-files (.212): an agent's files — per file `files.getUploadURLExternal` → the bytes to Slack's upload
  // URL (files.slack.com) → `files.completeUploadExternal` into the conversation; the text rides as the FIRST file's
  // `initial_comment`. Needs `files:write` on the user token (refused by name when not held). Gmail's bounds (Slack's own
  // per-file ceiling is 1 GB)
  sendAttachments: Object.freeze({ maxCount: 10, maxTotalBytes: 25e6, withText: true, alone: true }),   // lane composer-file-only-send: a file by itself is a message
  sendAttachmentsWhy: null,
  identityMarking: 'unknown',       // the probe `sendMarker`: whether a message sent with the person's token carries an app marker
  identityMarkingWhere: null,
  identityMarkingText: null,
  tosRisk: 'none',
  idempotency: 'none',              // D8: Slack has no idempotency key — a lost answer stays unknown, never resent
  threading: 'thread-id',
  editSent: false,
  readReceipts: false,
  render: 'blocks',
  attachments: 'fetch',
  // B-5ab4 unit 2 (r7197 MUST 3): asked `streamed`, it answers the body as a STREAM (the file read answered as chunks (bodyChunks)) — the kept door writes it to disk as it
  // comes, so a person's open has no size bound here (only the disk floor); an adapter without this row answers in memory (its bound stays)
  attachmentsStreamed: true,
  // lane channel-avatars (B-5fe1): a person's picture from `users.info` (`avatarImage`)
  avatars: 'fetch',
  olderHistory: 'page',
  walk: 'older-pager',   // B-5ab4 step 3A: a person's «fetch all earlier messages» loops the older pager
  budget: { unit: 'request', metered: true, ...budgetOf(MANIFEST.settings) },
  pace: { ...paceOf(MANIFEST.settings), cost: { fetch: 1, discover: 1 } },
  vendorName: i18nKey('Slack'),
  facts: Object.freeze(['via', 'edited', 'recalled']),
  // lane channel-record-revisions: Slack keeps no recall flag — a deleted message VANISHES from history (a tombstone
  // when it had replies), so a stored message re-read around its ts and ABSENT is recalled; `edited.ts` = a version
  revisions: Object.freeze({ recall: true, edit: true, how: 'absent' }),
  // F3: Slack's thread object (`thread_ts`), replies listed separately (`conversations.replies`), a reply in the
  // thread or in the thread AND the channel (`reply_broadcast`); the norm for answering a message is its thread
  // B-09d2: Slack's file sharing (files.completeUploadExternal) has no `reply_broadcast` — files go into the chat or a thread,
  // never «in the thread and also in the chat»; refused at submit (src/channel-policy.js placementVerdict), not at approval
  // B-f78c: `rootsPage` = the hourly look's one page asks for as many messages as a history page may hold (an app that is not the workspace's own is given 15)
  threads: Object.freeze({ read: 'vendor', replyInto: true, listing: 'separate', order: 'oldest', rootsPage: PAGE_MAX, placements: Object.freeze(['chat', 'thread', 'thread+chat']), filePlacements: Object.freeze(['chat', 'thread']), rootReply: 'thread' }),
  // F4 / D7: a per-message list; added / removed as the person (own only); named emoji; custom emoji pictures are a
  // later step (their host is not in this adapter's egress yet) — drawn as `:name:`
  reactions: Object.freeze({ read: 'list', add: true, remove: 'own', vocabulary: 'names', custom: 'none', perMessageMax: null }),
  // Slack «send directly» (主开发 r11355, the owner's bounds): a CONVERSATION may be set to send directly; the ACCOUNT never reads
  // direct (`accountPolicyModes`: a send row at the account grain or on a rule stays refused); and direct holds only where who
  // would see it is a kind listed here (`directAudiences`) — a conversation shared with another organization, or one whose
  // audience is not known yet, reads review (src/channel-policy.js withAudience). The default stays review: nothing turns
  // direct at the update
  policyModes: Object.freeze(['review', 'direct']),
  accountPolicyModes: Object.freeze(['review']),
  directAudiences: Object.freeze(['dm', 'private', 'public']),
  prepareSend: true,
  mentionId: '^[A-Z0-9][A-Z0-9_]{1,40}$',   // B-82c2: Slack's own id shape for a prepared mention (U…/W…; the registry held it for every adapter)
  retention: 'purge-on-remove',
  // design 010's third reading row (lane slack-search, owner 2026-10-12: 「话说slack不支持搜索吗？」): THE OWNER'S FULL
  // SEARCH — `search.messages` with the person's words as Slack's own `query`, on a person's press only, under the HELD
  // `search:read` (every workspace app asks it — slack-manifest USER_SCOPES). 2 pages of 20 a press, 10 pages a sliding
  // minute (half the method's own Tier 2 bucket, slack-limits.js); a page = one request of the account's budget. A hit
  // read in context = `around` (the channel at its instant; a thread reply = its thread). Slack matches WORDS and its
  // modifiers (`in:` `from:` `before:`), so `tokens`: the words say "may be related". A hit ADDS what the copy here never
  // saved — a public channel never joined, history before the first read, a thread reply — so `unsaved`, never "older".
  search: Object.freeze({ via: 'query', scope: 'search:read', pageSize: 20, pagesPerPress: 2, perMin: 10, cost: 1, snippet: true, context: 'around', match: 'tokens', adds: 'unsaved' }),
});

const READ_SCOPES = Manifest.READ_SCOPES;
const SEND_SCOPES = Manifest.SEND_SCOPES;
const has = (scopes, s) => Array.isArray(scopes) && scopes.includes(s);
const FILES_SCOPE = 'files:write';
/** The send verdict from the HELD scopes alone (PURE — the engine re-judges every conversation on a credential change). */
function sendCapsOf(scopes) {
  const send = SEND_SCOPES.every((s) => has(scopes, s));
  return { sendAs: send ? ['user'] : [], why: send ? null : 'send-scope-not-granted' };
}
function capsOfScopes(scopes) {
  const sc = Array.isArray(scopes) ? scopes : [];
  const read = has(sc, 'reactions:read'), add = has(sc, 'reactions:write');
  return { ...sendCapsOf(sc), reactions: { read, add, why: read && add ? null : 'reactions-scope-not-granted' } };
}
function vendorNameOf() { return i18nKey('Slack'); }

/** ONE Web API round trip: POST form → `{body, scopes}`. Typed failures (slack-words.js); the Bearer scrubbed by value
 *  from every refusal's words; a 429's `Retry-After` rides `detail.retryAfterSec`. */
async function callSlack(fetchFn, method, params, { token, signal = null, json = false, basic = null } = {}) {
  const what = `slack ${method}`;
  // design 018: `oauth.v2.access` authenticates the APP (client id + secret as HTTP Basic), never a token
  const pair = basic ? Buffer.from(`${basic.id}:${basic.secret}`, 'utf8').toString('base64') : null;
  const headers = { Authorization: pair ? `Basic ${pair}` : `Bearer ${token}` };
  const sent = pair ? [...sentSecrets({ fields: { client_secret: String(basic.secret) } }), { name: 'client_secret', value: pair }] : sentSecrets({ headers });
  const form = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) if (v !== undefined && v !== null && v !== '') form.set(k, String(v));
  let r;
  try {
    r = await fetchFn(API + method, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': json ? 'application/json; charset=utf-8' : 'application/x-www-form-urlencoded; charset=utf-8', ...headers },
      body: json ? JSON.stringify(params || {}) : form.toString(),
      signal: signal || AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (e) {
    throw new ChannelError('transport', withoutSent(`${what}: ${(e && e.message) || e}`, sent), { retryable: true, detail: { method, lost: method === 'chat.postMessage' } });
  }
  const hdr = (k) => { try { return r.headers && typeof r.headers.get === 'function' ? r.headers.get(k) : null; } catch { return null; } };
  const sc = hdr('x-oauth-scopes');
  if (r.status === 429) {
    const ra = retryAfterSeconds(r.headers);
    throw new ChannelError('rate-limited', `${what}: Slack answered 429 (rate limited)${ra ? ` — Retry-After ${ra} s` : ''}`, { retryable: true, detail: { method, error: 'ratelimited', why: 'rate-limited', status: 429, ...(Number.isFinite(ra) && ra > 0 ? { retryAfterSec: ra } : {}) } });
  }
  let body = null;
  try { body = await r.json(); } catch { body = null; }
  if (!body || typeof body !== 'object') {
    const f = Words.failureOf(null, { status: r.status || 500 });
    throw new ChannelError(f.code, `${what}: HTTP ${r.status} without a JSON answer`, { retryable: f.retryable, detail: { method, status: r.status, why: f.why } });
  }
  if (body.ok !== true) {
    const clean = withoutSent(body, sent);
    const f = Words.failureOf(clean.error, { status: r.status });
    const needed = f.error === 'missing_scope' ? Words.neededScopes(clean) : [];
    throw new ChannelError(f.code, `${what}: ${f.error || 'refused'}${needed.length ? ` (needs ${needed.join(', ')})` : ''}`, { retryable: f.retryable, detail: { method, error: f.error, why: f.why, status: r.status, ...(needed.length ? { requiredScopes: needed } : {}) } });
  }
  return { body, scopes: sc ? Manifest.scopesOfHeader(sc) : null };
}

/** lane slack-org-team-id: EVERY Web API method this file sends through `callSlack`, by where it acts. `workspace` = the
 *  method acts in one workspace — an ORG-WIDE install's token must name it (`team_id`; docs.slack.dev "Developing apps
 *  for Enterprise orgs": "a safe option is to always pass a team_id", ignored on a workspace-level token); `org` = the
 *  token itself, the sign-in, the app, or a team named by its own argument (`team.info {team}`). test-slack-org-install's
 *  census fails a method the file calls that this table does not name, and a row nothing calls. (`files.upload` /
 *  `files.download` are the upload URL's POST and a file GET — no Web API method, never through callSlack.) */
const METHOD_SCOPE = Object.freeze({
  'auth.test': 'org', 'auth.teams.list': 'org', 'team.info': 'org', ...Object.fromEntries(Manifest.SIGN_IN_METHODS.map((m) => [m, 'org'])),   // + the sign-in's two, named once in slack-manifest.js
  'users.conversations': 'workspace', 'users.list': 'workspace', 'users.info': 'workspace', 'bots.info': 'workspace',
  'conversations.info': 'workspace', 'conversations.members': 'workspace', 'conversations.history': 'workspace', 'conversations.replies': 'workspace',
  'chat.postMessage': 'workspace', 'search.messages': 'workspace', 'reactions.get': 'workspace', 'reactions.add': 'workspace', 'reactions.remove': 'workspace',
  'files.info': 'workspace', 'files.getUploadURLExternal': 'workspace', 'files.completeUploadExternal': 'workspace',
});
const TEAMS_LIST_MAX = 100;
/** THE ONE PLACE `team_id` is added (lane slack-org-team-id): a method that is not `org` on an org-wide install's
 *  record names the workspace the record learned; anything else is handed back AS IS (the same object — a
 *  workspace-level record's request is byte-identical to before). A method with no row counts as `workspace`. */
function withTeam(method, params, held) {
  const t = held || {};
  if (t.isEnterpriseInstall !== true || typeof t.team !== 'string' || !ID_RE.test(t.team) || METHOD_SCOPE[method] === 'org') return params;
  return { ...(params || {}), team_id: t.team };
}
/** Slack's `missing_argument` / `team_access_not_granted` on an org-wide install's record = the workspace it names is
 *  not granted to the app — said with the door (Re-authorize), never as the vendor's bare code (it rides `detail.error`). */
function orgRefusal(method, e, held) {
  const d = (e && e.detail) || {};
  if (!(e instanceof ChannelError) || !held || held.isEnterpriseInstall !== true || (d.error !== 'missing_argument' && d.error !== 'team_access_not_granted')) return e;
  const team = typeof held.team === 'string' ? held.team : '?';
  return new ChannelError('forbidden', `slack ${method}: the app is installed for the whole organization, and the workspace ${team} is not granted to it — Re-authorize from a workspace the app is added to`, { retryable: false, detail: { method, error: d.error, why: 'org-team-not-granted', status: d.status, team, orgInstall: true } });
}

/** The bounded name of a Slack person object. */
function personOf(u) {
  const p = (u && u.profile) || {};
  const display = peerName(p.display_name, 200) || '';
  const real = peerName(p.real_name || u.real_name, 200) || '';
  const handle = peerName(u && u.name, 200) || '';
  return { name: display || real || handle, display, real, handle, isBot: !!(u && (u.is_bot || u.id === 'USLACKBOT')), deleted: !!(u && u.deleted), team: u && typeof u.team_id === 'string' ? u.team_id.slice(0, 40) : null };
}

/** The facts a message carries that S1 can read (D25): the app it came through, an edit. */
function factsOfMessage(m, appName) {
  const out = [];
  const via = m.bot_id || m.app_id;
  if (via) out.push({ k: 'via', v: { id: String(via).slice(0, 64), name: String(appName || '') } });
  const ed = m.edited && tsMs(m.edited.ts);
  if (ed) out.push({ k: 'edited', v: ed });
  const v = validateFacts(out);
  return v.ok ? v.facts : [];
}

/** lane lark-system-records: the subtypes that are the vendor's NOTICE about the channel, each to its closed kind (src/channel-record.js
 *  SYSTEM_KINDS). Every other subtype (a pin, a huddle, a tombstone) stays the message of whoever did it. */
const SYSTEM_SUBTYPES = Object.freeze({ channel_join: 'join', group_join: 'join', bot_add: 'join', channel_leave: 'leave', group_leave: 'leave', bot_remove: 'leave', channel_name: 'rename', channel_topic: 'other', channel_purpose: 'other' });
const systemKindOf = (m) => (typeof m.subtype === 'string' && Object.prototype.hasOwnProperty.call(SYSTEM_SUBTYPES, m.subtype) ? SYSTEM_SUBTYPES[m.subtype] : null);
/** THE PLACE OF A MESSAGE: a reply (and a `thread_broadcast` — ONE record, D25) answers its thread's root; a root that has replies carries its own
 *  thread key. One rule for a stored message and for the hourly look's bare rows. */
function placeOfMessage(m) {
  const threadTs = TS_RE.test(String(m.thread_ts || '')) ? String(m.thread_ts) : null;
  const isReply = !!(threadTs && threadTs !== m.ts);
  return {
    replyTo: isReply ? threadTs : null,
    threadKey: threadTs || (Number(m.reply_count) > 0 ? String(m.ts) : null),
    root: isReply ? threadTs : null,
  };
}
/** ONE Slack message → ONE ChannelRecord. `ctx` = {users: Map id→name, channels: Map id→name, selfId, selfTeam,
 *  botName(id)}. The id is the conversation + `ts` (D25: `ts` repeats across channels, never inside one). */
function toRecord(adapterId, convId, m, ctx = {}) {
  const place = placeOfMessage(m);
  const parts = Text.messageParts(m, { users: ctx.users || new Map(), channels: ctx.channels || new Map() });
  const isBot = !!(m.bot_id && (!m.user || m.subtype === 'bot_message'));
  const botName = isBot ? (peerName((m.bot_profile && m.bot_profile.name) || (typeof ctx.botName === 'function' ? ctx.botName(m.bot_id) : ''), 200) || '') : '';
  const uid = typeof m.user === 'string' ? m.user : '';
  const uname = uid && ctx.users ? (ctx.users.get(uid) || '') : '';
  const external = !!(!isBot && ctx.selfTeam && typeof m.user_team === 'string' && m.user_team && m.user_team !== ctx.selfTeam);
  const facts = factsOfMessage(m, botName || (m.bot_profile && m.bot_profile.name) || '');
  // lane lark-system-records: a join / leave / topic / app-added notice is the VENDOR's (src/channel-record.js kind system) — never the
  // joiner's message: no author, no place, no facts; the words stay Slack's own ("Ada has joined the channel")
  const sysKind = systemKindOf(m);
  if (sysKind) return makeRecord({ adapterId, convId, vendorId: String(m.ts || ''), at: tsMs(m.ts), kind: 'system', systemKind: sysKind, author: {}, text: parts.text, mentions: parts.mentions, attachments: [], blocks: parts.blocks, raw: { subtype: m.subtype.slice(0, 40), channel: String(convId).slice(0, 40) } });
  return makeRecord({
    adapterId, convId,
    vendorId: String(m.ts || ''),
    at: tsMs(m.ts),
    author: isBot
      ? { id: String(m.bot_id), name: botName, isSelf: false, isBot: true }
      : { id: uid, name: uname, isSelf: !!ctx.selfId && uid === ctx.selfId, isBot: !!(ctx.botUsers && ctx.botUsers.has(uid)), ...(external ? { external: true } : {}) },
    text: parts.text,
    mentions: parts.mentions,
    attachments: parts.attachments,
    blocks: parts.blocks,
    ...place,
    raw: {
      subtype: typeof m.subtype === 'string' ? m.subtype.slice(0, 40) : null, channel: String(convId).slice(0, 40),
      ...(isBot && typeof m.username === 'string' && m.username ? { username: peerName(m.username, 80) || '' } : {}),
      ...(m.bot_id ? { bot_id: String(m.bot_id).slice(0, 40) } : {}),
      ...(Number(m.reply_count) > 0 ? { reply_count: Math.min(1e6, Number(m.reply_count)) } : {}),
      ...(place.replyTo ? { thread_ts: place.replyTo } : {}),
      ...(typeof m.user_team === 'string' ? { user_team: m.user_team.slice(0, 40) } : {}),
    },
    ...(facts.length ? { facts } : {}),
  });
}
/** THE READ-TIME VIEW: a bot is shown as "<name> · app" — the per-message `username` a bot may set (any name, design
 *  F4) beside the app's own; the STORED name (what a filter matches) stays the app's registered one. */
function recordView(record) {
  const r = record;
  if (!r || typeof r !== 'object' || !r.author || !r.author.isBot) return r;
  const reg = r.author.name || '';
  const over = r.raw && typeof r.raw.username === 'string' ? r.raw.username : '';
  const base = over && over !== reg ? (reg ? `${over} (${reg})` : over) : reg;
  const name = peerName(`${base || 'Bot'} · app`, 200) || 'app';
  return name === r.author.name ? r : { ...r, author: { ...r.author, name } };
}

function create(record = {}, deps = {}) {
  const adapterId = record.id || KIND;
  const now = typeof deps.now === 'function' ? deps.now : () => Date.now();
  const fetchFn = typeof deps.fetch === 'function' ? deps.fetch : (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
  const tokens = deps.tokens || null;
  const oauth = deps.oauth || null;
  const state = deps.state || null;
  // design 018: the workspace app's client (the engine's per-record resolver) and the instance's consent facts
  // (`sign` = the per-boot state HMAC, `relayUrl()` = the custom rung's relay page setting, `ttlMs`)
  const resolveIntegration = typeof deps.resolveIntegration === 'function' ? deps.resolveIntegration : null;
  const consent = deps.consent || null;
  const clientKey = () => { const k = deps.credentialKey || record.credentialKey || null; return k === 'custom' || (typeof k === 'string' && k.startsWith('cluster:')) ? k : null; };
  const log = deps.log || console;
  const meter = typeof deps.meter === 'function' ? deps.meter : () => {};
  const pace = typeof deps.pace === 'function' ? deps.pace : async () => {};
  const buckets = deps.slackBuckets || Limits.createBuckets();
  const sleep = typeof deps.sleep === 'function' ? deps.sleep : (ms) => new Promise((r) => { const t = setTimeout(r, ms); if (t.unref) t.unref(); });
  const random = typeof deps.random === 'function' ? deps.random : Math.random;   // lane channel-upload-retry: the bytes retry's jitter
  const walks = new Map();       // convId -> {stopAt, cursor, newest, at, count, max} (a thread keeps none: its place is the engine's, B-24f6)
  const people = new Map();      // user id -> {name, display, real, handle, isBot, deleted, team, at}
  const bots = new Map();        // bot id -> {name, at}
  const chanNames = new Map();   // conversation id -> name (for `<#C…>`)
  const members = new Map();     // convId -> {ids, at}
  const teams = new Map();       // team id -> {name, at}
  const rxCache = new Map();     // `${convId}|${ts}` -> {list, at}
  let peopleListedAt = 0;

  // ── the token ──
  function readToken() {
    if (!tokens) return { token: null, why: 'no token store was handed to this adapter' };
    const t = tokens.read();
    if (!t || !t.token) return { token: null, why: (t && t.why) || 'never-authenticated' };
    return { token: t.token, why: null };
  }
  function bearer() {
    const { token, why } = readToken();
    if (!token || !token.access_token) throw notConnectedError('Slack', why);   // lane vault-e2e-password-fix-r2: a LOCKED vault is `vault-locked`, never "expired"
    if (token.revokedAt) throw new ChannelError('auth-expired', 'Slack refused this token (revoked or the app was removed) — paste a new one with Re-authorize', { retryable: false, detail: { why: 'token-revoked' } });
    return token.access_token;
  }
  // lane hub-loop-stalls (主开发 r16030): the sign-in's two plain ids, asked once a record drawn — the token store's kept ones
  // (`tokens.ownIds`, the engine's tokensFor), else (a locked vault, a store without them) the sign-in itself
  const idsOfToken = (t) => ({ id: typeof t.user === 'string' ? t.user : null, tenant: typeof t.team === 'string' && t.team.length <= 64 ? t.team : null });
  const ownIds = () => (tokens && typeof tokens.ownIds === 'function' ? tokens.ownIds(idsOfToken) : null) || idsOfToken(readToken().token || {});
  const selfId = () => ownIds().id;
  const selfTeam = () => ownIds().tenant;
  const scopesHeld = () => ((readToken().token || {}).scopes || []).map(String);

  // ── the setup report (the first real install's probe list, by name) ──
  const probes = () => { const s = state ? state.read() : {}; return (s && s.setup && s.setup.probes && typeof s.setup.probes === 'object') ? s.setup.probes : {}; };
  function probe(name, value) {
    if (!state) return;
    const cur = probes();
    if (cur[name] !== undefined && cur[name] !== null && JSON.stringify(cur[name]) === JSON.stringify(value)) return;
    if (cur[name] !== undefined && cur[name] !== null && name !== 'scopes' && name !== 'planLimited') return;   // a probe is answered once (scopes / plan follow the token)
    Promise.resolve(state.write({ setup: { probes: { ...cur, [name]: value }, at: now() } })).catch(() => {});
  }

  /** design 017 STEP 1: ONE `apps.manifest.create` with the pasted setup token (once per human paste, like the
   *  consent's auth.test). Kept from the answer: the app id and the workspace (`team_id`, named by `team_domain`); `credentials`
   *  and `oauth_authorize_url` are never read. The caller drops the token. */
  async function createApp(setupToken, ownerName) {
    const manifest = Manifest.manifestFor({ ownerName });
    const req = Manifest.createRequest(manifest);
    let r;
    try { r = await callSlack(fetchFn, req.method, req.body, { token: setupToken, json: true }); }   // ungated: consent-app-create (once per human paste)
    catch (e) {
      const ce = e instanceof ChannelError ? e : null;
      const error = ce && ce.detail && typeof ce.detail.error === 'string' ? ce.detail.error : null;
      const why = Words.createWhyOf(error, { status: ce && ce.detail && ce.detail.status ? ce.detail.status : (ce && ce.code === 'transport' ? 503 : 200) });
      throw new ChannelError(ce ? ce.code : 'vendor-error', `Slack did not create the app: ${error || (ce && ce.code === 'transport' ? 'no answer' : 'refused')}`, { retryable: false, detail: { why, error, ...(ce && ce.detail && ce.detail.requiredScopes ? { requiredScopes: ce.detail.requiredScopes } : {}) } });
    }   // rate-ok: consent-app-create
    const a = r.body || {};
    const appId = typeof a.app_id === 'string' && Manifest.APP_ID_RE.test(a.app_id) ? a.app_id : null;
    if (!appId) throw new ChannelError('vendor-error', 'Slack answered the create without an app id — no app to install', { retryable: false, detail: { why: 'app-create-refused', error: null } });
    const teamId = typeof a.team_id === 'string' && ID_RE.test(a.team_id) ? a.team_id : null;
    // design-desk q-017-probe (measured 2026-10-03): the answer carries `team_id` + `team_domain` (the workspace's
    // subdomain) and no name — the step names the workspace by its domain, with no second call
    const domain = typeof a.team_domain === 'string' && /^[a-z0-9][a-z0-9-]{0,62}$/.test(a.team_domain) ? `${a.team_domain}.slack.com` : '';
    const teamName = peerName(typeof a.team_name === 'string' ? a.team_name : (a.team && typeof a.team.name === 'string' ? a.team.name : domain), 100) || null;
    log.log && log.log(`[slack] ${adapterId}: made the app ${appId}${teamId ? ` in ${teamId}` : ''} from a pasted setup token (the token is not kept)`);
    return { continue: true, step: 'created', facts: { appId, appName: manifest.display_information.name, teamId, teamName, installUrl: Manifest.installLink(appId) } };
  }

  /** design 018: the account's workspace app, resolved NOW (a preset rotated mid-flow is read at exchange time). */
  function workspaceClient() {
    const k = clientKey();
    const r = k && resolveIntegration ? resolveIntegration(INTEGRATION, { credentialKey: k }) : null;
    const v = (r && r.values) || {};
    if (!r || r.source === 'none' || !v.clientId || !v.clientSecret) throw new ChannelError('auth-expired', `the Slack workspace app is not usable: ${(r && r.why) || 'no client id / secret'}`, { retryable: false, detail: { why: 'client-missing' } });
    return { source: r.source, clientId: String(v.clientId), secret: () => String(v.clientSecret), relayUrl: typeof v.relayUrl === 'string' ? v.relayUrl : '', teamDomain: typeof v.teamDomain === 'string' ? v.teamDomain : '', listed: CR.listedOf(v) };
  }
  /** lane slack-org-team-id: the workspaces an org-wide install is granted — ONE `auth.teams.list` (an org method, no
   *  scope, Tier 3); the first names the record's workspace (several workspaces under one token = not now). */
  async function grantedTeam(pasted) {
    let r;
    try { r = await callSlack(fetchFn, 'auth.teams.list', { limit: TEAMS_LIST_MAX }, { token: pasted }); }   // ungated: consent-teams-list (once per human paste, an org-wide install only)
    catch (e) { throw new ChannelError(e instanceof ChannelError ? e.code : 'vendor-error', `Slack did not list the organization's workspaces for this app: ${e instanceof ChannelError && e.detail && e.detail.error ? e.detail.error : 'no answer'}`, { retryable: false, detail: { why: e instanceof ChannelError && e.detail ? e.detail.why : 'vendor', orgInstall: true } }); }   // rate-ok: consent-teams-list
    const t = (Array.isArray(r.body && r.body.teams) ? r.body.teams : []).find((x) => x && typeof x.id === 'string' && ID_RE.test(x.id) && !x.id.startsWith('E'));
    return t ? { team: t.id, title: peerName(t.name, 100) || null } : { team: null, title: null };
  }
  /** THE TOKEN, CONNECTED: one `auth.test` names who it is; the record the paste path and the workspace consent share.
   *  lane slack-org-team-id: an ORG-WIDE install (`is_enterprise_install` on auth.test, or on the consent's exchange —
   *  `hint`; or an auth.test whose `team_id` IS the org) records `isEnterpriseInstall: true` and the workspace its
   *  `workspace` methods name, by `teamFrom`: auth.test's `team_id` when it names a workspace (not the org) › the
   *  exchange's `team.id` › the first workspace `auth.teams.list` names. None ⇒ refused by name, nothing connected.
   *  Every sign-in writes the whole record, so a re-authorize learns the later facts. */
  async function connectUserToken(pasted, cancelled, hint = null) {
    let r;
    try { r = await callSlack(fetchFn, 'auth.test', {}, { token: pasted }); }   // ungated: consent-auth-test (once per human paste)
    catch (e) { throw new ChannelError(e instanceof ChannelError ? e.code : 'vendor-error', `Slack refused the pasted token: ${e instanceof ChannelError && e.detail && e.detail.error ? e.detail.error : 'no answer'}`, { retryable: false, detail: { why: e instanceof ChannelError && e.detail ? e.detail.why : 'vendor' } }); }   // rate-ok: consent-auth-test
    const a = r.body || {};
    const ent = typeof a.enterprise_id === 'string' && ID_RE.test(a.enterprise_id) ? a.enterprise_id : null;
    const said = typeof a.team_id === 'string' && ID_RE.test(a.team_id) ? a.team_id : null;
    const org = a.is_enterprise_install === true || !!(hint && hint.isEnterpriseInstall === true) || (!!ent && said === ent);
    let team = org && said && (said === ent || said.startsWith('E')) ? null : said;
    let teamFrom = team ? 'auth.test' : null, teamTitle = null;
    const user = typeof a.user_id === 'string' && ID_RE.test(a.user_id) ? a.user_id : null;
    if (org && user && !team && hint && typeof hint.team === 'string' && ID_RE.test(hint.team) && !hint.team.startsWith('E')) { team = hint.team; teamFrom = 'exchange'; }
    if (org && user && !team) { const g = await grantedTeam(pasted); team = g.team; teamTitle = g.title; teamFrom = team ? 'auth.teams.list' : null; }
    if (org && user && !team) throw new ChannelError('forbidden', 'Slack: the app is installed for the whole organization, but no workspace is granted to it yet — an admin adds the app to a workspace, then Re-authorize — nothing was connected', { retryable: false, detail: { why: 'org-team-not-granted', orgInstall: true } });
    if (!team || !user) throw new ChannelError('vendor-error', 'Slack answered the pasted token without naming a workspace and a person — nothing was connected', { retryable: false, detail: { nameless: true } });
    const scopes = r.scopes || [];
    const teamName = (teamFrom === 'auth.teams.list' ? teamTitle : null) || peerName(a.team, 100) || team;
    const handle = peerName(a.user, 100) || user;
    const tok = { access_token: pasted, user, team, ...(ent ? { enterprise: ent } : {}), isEnterpriseInstall: org, ...(org ? { teamFrom } : {}), userId: `${ent ? `${ent}/` : ''}${team}/${user}`, teamName, name: handle, label: `${teamName} · @${handle}`, scopes, url: typeof a.url === 'string' && /^https:\/\/[a-z0-9.-]+\.slack\.com\/$/i.test(a.url) ? a.url : null };
    if (tokens) await tokens.write(tok, { expiresAt: null, scopes, user: tok.label, consent: { cancelled } });
    probe('userOnlyManifest', 'accepted');
    probe('scopes', scopes);
    return { ok: true, user: tok.label, scopes };
  }
  /** design 018: THE CODE EXCHANGE — ONE `oauth.v2.access` (the app's id + secret as HTTP Basic, the code, the SAME
   *  redirect_uri the consent carried — Slack refuses a mismatch and, with several registered, needs it on both steps). */
  async function exchangeCode(code, redirectUri, cancelled) {
    const c = workspaceClient();
    let r;
    try { r = await callSlack(fetchFn, Manifest.EXCHANGE_METHOD, { code: String(code), ...(redirectUri ? { redirect_uri: redirectUri } : {}) }, { basic: { id: c.clientId, secret: c.secret() } }); }   // ungated: consent-code-exchange (once per human Allow)
    catch (e) {
      const error = e instanceof ChannelError && e.detail && typeof e.detail.error === 'string' ? e.detail.error : null;
      const why = Words.exchangeWhyOf(error);
      throw new ChannelError(e instanceof ChannelError ? e.code : 'vendor-error', `Slack did not finish the sign-in: ${Words.exchangeSentenceOf(why, error)}`, { retryable: false, detail: { why, error } });
    }   // rate-ok: consent-code-exchange
    const u = (r.body && r.body.authed_user) || {};
    const tok = typeof u.access_token === 'string' ? u.access_token : '';
    if (Manifest.tokenShapeOf(tok) !== 'user') throw new ChannelError('vendor-error', 'Slack finished the sign-in without a user token (the app asks for no user scopes?) — nothing was connected', { retryable: false, detail: { why: 'no-user-token' } });
    // lane slack-org-team-id: an org-wide install answers `is_enterprise_install: true` and `team: null` here
    const b = r.body || {};
    return connectUserToken(tok, cancelled, { isEnterpriseInstall: b.is_enterprise_install === true, team: b.team && typeof b.team.id === 'string' ? b.team.id : null });
  }

  // ── THE GATE: token → the method's bucket → the pace → the meter → the request ──
  async function api(method, params = {}, { convId = null, windowOf = null } = {}) {
    bearer();
    let v = buckets.take(method, now(), { convId });
    // Slack's one-message-a-second per conversation: a gap under a second is WAITED once (two approvals in one
    // channel a moment apart both go), never turned into a failed send
    if (!v.go && v.why === 'send-gap') { await sleep(SEND_GAP_WAIT_MS); v = buckets.take(method, now(), { convId }); }
    if (!v.go && v.why === 'unknown-method') throw new ChannelError('vendor-error', `slack ${method}: a method with no row in the per-method table (src/channels/slack-limits.js) — never sent unmetered`, { retryable: false, detail: { method, why: 'unknown-method' } });
    if (!v.go) {
      const why = v.why === 'send-gap' ? 'one message a second per conversation' : v.why === 'vendor-hold' ? "Slack's own Retry-After is still running" : v.why === 'unknown-method' ? 'a method this adapter does not meter' : `this method's ${Limits.perMinOf(method)} a minute are spent`;
      throw new ChannelError('rate-limited', `slack ${method}: ${why} — again in ${v.retryAfterSec || 60} s`, { retryable: true, detail: { method, why: v.why, retryAfterSec: v.retryAfterSec || 60, bucket: true } });
    }
    await pace(1);
    const w = windowOf ? windowOf() : null;   // lane channel-upload-retry r3: a retry's request reads its window HERE, after the pace (none left: thrown, nothing metered or sent)
    meter(1);
    const tok = bearer();   // re-read after the pace (a disconnect while waiting sends nothing)
    const held = readToken().token;   // lane slack-org-team-id: the record's install kind + workspace (withTeam)
    try {
      const r = await callSlack(fetchFn, method, withTeam(method, params, held), { token: tok, signal: w ? AbortSignal.timeout(w) : null });
      if (r.scopes && r.scopes.length) probe('scopes', r.scopes);
      return r.body;
    } catch (e) {
      if (e instanceof ChannelError && e.code === 'rate-limited' && e.detail && Number(e.detail.retryAfterSec) > 0) buckets.hold(method, e.detail.retryAfterSec, now());
      if (e instanceof ChannelError && e.code === 'auth-expired' && e.detail && (e.detail.error === 'token_revoked' || e.detail.error === 'account_inactive' || e.detail.error === 'invalid_auth')) {
        const t = readToken().token;
        if (t && t.access_token === tok && tokens) { try { await tokens.write({ ...t, revokedAt: now(), revokedWhy: e.detail.error }, { expiresAt: null, scopes: t.scopes || [], user: t.label || null }); } catch { /* the next call says it again */ } }
      }
      throw orgRefusal(method, e, held);
    }
  }

  // ── people, bots, channels (names; best effort except a RATE refusal, which goes to the ladder) ──
  const rateOrNull = (e) => { if (e instanceof ChannelError && (e.code === 'rate-limited' || e.code === 'auth-expired')) throw e; return null; };
  function rememberPerson(u, at) {
    if (!u || typeof u.id !== 'string' || !ID_RE.test(u.id)) return;
    if (!people.has(u.id) && people.size >= PEOPLE_MAX) people.delete(people.keys().next().value);
    people.set(u.id, { ...personOf(u), at });
  }
  /** → null, or why this read ended early (the registry's words for a look-up that was not whole). */
  async function listPeople({ until = null } = {}) {
    if (now() - peopleListedAt < PEOPLE_TTL_MS) return null;
    const was = peopleListedAt;
    peopleListedAt = now();
    let cursor = null;
    for (let i = 0; i < PEOPLE_LIST_PAGES; i++) {
      // the follow-up: `until` — a propose's read ends at its deadline (the names it could not match stay words)
      if (until !== null && now() >= until) { peopleListedAt = was; return 'members-no-answer'; }   // the cure: a read the deadline cut short never stamps its 6 h
      let d;
      try { d = await api('users.list', { limit: 200, ...(cursor ? { cursor } : {}) }, until !== null ? { windowOf: () => Math.max(1000, until - now()) } : {}); }
      catch (e) { peopleListedAt = was; rateOrNull(e); return 'members-no-answer'; }   // follow-up + the cure: a read refused for rate, or cut by a transport error, never stamps its 6 h
      for (const u of Array.isArray(d.members) ? d.members.slice(0, 1000) : []) rememberPerson(u, now());
      cursor = d.response_metadata && d.response_metadata.next_cursor ? String(d.response_metadata.next_cursor).slice(0, 2048) : null;
      if (!cursor) break;
    }
    return null;
  }
  async function namePeople(ids) {
    let asked = 0;
    for (const id of ids) {
      if (!ID_RE.test(id)) continue;
      const p = people.get(id);
      if (p && now() - p.at < PEOPLE_TTL_MS) continue;
      if (asked >= PEOPLE_LOOKUPS_PER_CALL) break;
      asked++;
      try { const d = await api('users.info', { user: id }); rememberPerson(d.user, now()); } catch (e) { rateOrNull(e); }
    }
  }
  async function nameBots(ids) {
    let asked = 0;
    for (const id of ids) {
      if (!ID_RE.test(id) || bots.has(id) || asked >= 3) continue;
      asked++;
      try { const d = await api('bots.info', { bot: id }); bots.set(id, { name: peerName(d.bot && d.bot.name, 200) || '', at: now() }); } catch (e) { rateOrNull(e); bots.set(id, { name: '', at: now() }); }
    }
  }
  const nameMap = () => { const m = new Map(); for (const [id, p] of people) if (p.name) m.set(id, p.name); return m; };
  const botUsers = () => { const s = new Set(); for (const [id, p] of people) if (p.isBot) s.add(id); return s; };
  async function ctxFor(msgs) {
    const ids = new Set(), botIds = new Set();
    for (const m of msgs) {
      if (m && typeof m.user === 'string') ids.add(m.user);
      if (m && m.bot_id && !(m.bot_profile && m.bot_profile.name)) botIds.add(String(m.bot_id));
      const t = typeof (m && m.text) === 'string' ? m.text.slice(0, Text.TEXT_MAX) : '';
      for (const x of t.matchAll(/<@([A-Z0-9]{2,40})(?:\|[^>]{0,200})?>/g)) { ids.add(x[1]); if (ids.size > 200) break; }
    }
    await namePeople([...ids]);
    if (botIds.size) await nameBots([...botIds]);
    for (const m of msgs) if (m && m.bot_id && m.bot_profile && m.bot_profile.name && !bots.has(String(m.bot_id))) bots.set(String(m.bot_id), { name: peerName(m.bot_profile.name, 200) || '', at: now() });
    return { users: nameMap(), channels: chanNames, selfId: selfId(), selfTeam: selfTeam(), botUsers: botUsers(), botName: (id) => (bots.get(id) || {}).name || '' };
  }
  function keepReactions(convId, msgs) {
    for (const m of msgs) {
      if (!m || !TS_RE.test(String(m.ts || ''))) continue;
      const k = `${convId}|${m.ts}`;
      if (!rxCache.has(k) && rxCache.size >= RX_CACHE_MAX) rxCache.delete(rxCache.keys().next().value);
      rxCache.set(k, { list: Array.isArray(m.reactions) ? m.reactions.slice(0, 64) : [], at: now() });
    }
  }
  const rxList = (list) => (Array.isArray(list) ? list : []).slice(0, 64).filter((x) => x && typeof x.name === 'string' && x.name.length <= 64).map((x) => {
    const users = (Array.isArray(x.users) ? x.users : []).filter((u) => typeof u === 'string' && ID_RE.test(u));
    const own = users.indexOf(selfId());   // B-0f7e: the account's own is never the one the twenty cut («yours», and what takes it back)
    const by = own >= 20 ? [users[own], ...users.slice(0, 19)] : users.slice(0, 20);
    return { key: x.name, count: Math.max(by.length, Math.min(1e6, Number(x.count) || 0)), by, rids: by.map(() => x.name) };
  });

  // ── the histories ──
  async function page(method, convId, params) {
    const d = await api(method, { channel: convId, ...params }, { convId });
    const msgs = (Array.isArray(d.messages) ? d.messages : []).filter((m) => m && TS_RE.test(String(m.ts || ''))).slice(0, PAGE_MAX);
    if (method === 'conversations.history') {
      if (typeof d.is_limited === 'boolean') probe('planLimited', d.is_limited);
      const asked = Number(params.limit) || 0;
      if (asked > 15 && msgs.length > 15) probe('historyTier', 'internal');
      else if (asked > 15 && msgs.length === 15 && d.has_more === true) probe('historyTier', 'limited-15');
    }
    keepReactions(convId, msgs);
    const next = d.has_more === true && d.response_metadata && d.response_metadata.next_cursor ? String(d.response_metadata.next_cursor).slice(0, 2048) : null;
    return { msgs, next };
  }
  /** THE CHANNEL's walk: `conversations.history` answers the newest of the range first, so it goes back from there to the place held. */
  async function walk(convId, { anchor = null, limit = 50, initialMax = null, goesOn = false } = {}) {
    const size = Math.min(PAGE_MAX, Math.max(1, Number(limit) || 50));
    const firstMax = Number(initialMax) > 0 ? Math.min(FIRST_INGEST_MAX, Number(initialMax)) : FIRST_INGEST_MAX;
    let w = walks.get(convId);
    const continuing = !!(w && w.newest && anchor === w.newest && (goesOn || now() - w.at < WALK_TTL_MS));
    if (goesOn && !continuing) throw walkLost();   // B-7169: begun anew from here it would end at once and call itself complete
    if (!continuing) { w = { stopAt: anchor || null, cursor: null, newest: null, at: now(), count: 0, max: 0 }; w.max = w.stopAt ? FIRST_INGEST_MAX : firstMax; walks.set(convId, w); }
    const params = { limit: size };
    if (w.stopAt && TS_RE.test(w.stopAt)) params.oldest = w.stopAt;
    if (w.cursor) params.cursor = w.cursor;
    const { msgs, next } = await page('conversations.history', convId, params);
    w.at = now();
    const fresh = [];
    let reached = false;
    for (const m of msgs) {
      if (w.stopAt && (String(m.ts) === w.stopAt || tsMs(m.ts) <= tsMs(w.stopAt))) { reached = true; break; }
      fresh.push(m);
    }
    if (!w.newest && fresh.length) w.newest = String(fresh[0].ts);
    w.count += fresh.length;
    const max = Number(w.max) > 0 ? w.max : firstMax;
    const done = reached || !next || w.count >= max;
    const bounded = !reached && !!next && w.count >= max;
    if (done) walks.delete(convId); else w.cursor = next;
    const ctx = await ctxFor(fresh);
    const records = fresh.slice(0, size).reverse().map((m) => toRecord(adapterId, convId, m, ctx));
    return { records, anchor: w.newest || w.stopAt || null, reachedAnchor: done, complete: done, newestFirst: true, ...(bounded ? { bounded: true } : {}) };
  }

  // ── prepareSend: who an @Name is, decided ONCE (D21) ──
  /** → { ids, cut }: the members, and whether the conversation has more of them than this look-up reads. */
  async function membersOf(convId) {
    const c = members.get(convId);
    if (c && now() - c.at < MEMBERS_TTL_MS) return c;
    const ids = [];
    let cursor = null, cut = false;
    for (let i = 0; i < 2 && ids.length < MEMBERS_MAX; i++) {
      const d = await api('conversations.members', { channel: convId, limit: 500, ...(cursor ? { cursor } : {}) }, { convId });
      for (const id of Array.isArray(d.members) ? d.members : []) if (typeof id === 'string' && ID_RE.test(id)) { if (ids.length < MEMBERS_MAX) ids.push(id); else cut = true; }
      cursor = d.response_metadata && d.response_metadata.next_cursor ? String(d.response_metadata.next_cursor).slice(0, 2048) : null;
      if (!cursor) break;
    }
    const m = { ids, cut: cut || !!cursor, at: now() };
    members.set(convId, m);
    return m;
  }
  const fold = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  /** THE NAME TIERS an `@Name` is matched in, most specific first: the handle, the display name, the full name (spaces
   *  dropped: `@AliceChen`), a first name. The FIRST tier with any match decides: one person = resolved, two or more =
   *  ambiguous (refused) — so `@alice.c` reaches one Alice while `@Alice` with two "Alice"s asks for the full name. */
  const firstOf = (s) => fold(String(s || '').trim().split(/\s+/)[0]);
  const NAME_TIERS = [(p) => [fold(p.handle)], (p) => [fold(p.display)], (p) => [fold(p.real)], (p) => [firstOf(p.display), firstOf(p.real)]];
  /** per tier: a name as it is matched → who bears it (`list`: [id, person] pairs) */
  const nameIndex = (list) => {
    const tiers = NAME_TIERS.map(() => new Map());
    for (const [id, p] of list) NAME_TIERS.forEach((tier, k) => { for (const w of new Set(tier(p))) if (w) { const at = tiers[k].get(w); if (at) at.push(id); else tiers[k].set(w, [id]); } });
    return tiers;
  };
  /**
   * WHERE NOT EVERY MEMBER IS KNOWN (row B-0f7e, 主开发 r17964): the list is longer than one look-up reads (`cut`), or a member
   * in it has no name yet. Then a name is never settled by those who are known alone. Past a cut list whoever is known
   * elsewhere (the directory, the people of the conversation's own records: `known`) may be a member too: two who may be
   * meant ⇒ refused by name; one who is not in the list ⇒ `open` («not looked up»: words that notify nobody), as is a name
   * nobody bears; one who is in it ⇒ notified, and said to be `unchecked`. Never «not a member» of somebody nobody looked for.
   * A MEMBER NOBODY READ IS NAMED BY THE CONVERSATION'S OWN RECORDS, the list cut or not (after a start of the hub that is nearly
   * everybody past the directory's first thousand): in neither index, their namesake was notified in their place, even by the full
   * name. What is shown comes from the same look-up. A name that stands in CODE alone asks nobody past the list: it is no address.
   */
  async function prepareSendImpl(convId, { text = '', known = [] } = {}) {
    const t = String(text == null ? '' : text);
    const tooLong = [...t].length > Text.SEND_MAX;
    const names = Text.atNamePairs(Text.withoutTypedMentions(t)).filter((n) => !Text.BROADCAST_WORDS.includes(n.one.toLowerCase()));   // follow-up: a name inside a typed token's label is the token's, never a mention of its own
    const raws = Text.rawMentions(t);   // B-a0ae: a typed `<@U…>`
    const out = { notifies: [], unresolved: [], plain: [], over: [], mentions: [], open: [], unchecked: [], tooLong, sendMax: Text.SEND_MAX, at: now() };
    let whole = true, why = null;
    if (names.length || raws.length) {
      const { ids, cut } = await membersOf(convId);
      await namePeople(ids.filter((id) => !people.has(id)).slice(0, 20));
      // B-a0ae: a channel holding members the bounded lookups did not name reads the directory (users.list, Tier 2 —
      // listPeople's own 6 h pace): a person past the first lookups was never matched and their @Name notified nobody.
      // r1: best effort — a rate limit there never refuses the proposal (the names it could not match stay words)
      if (cut || ids.some((id) => !people.has(id))) { try { why = await listPeople({ until: now() + DIRECTORY_PROPOSE_MS }); } catch (e) { why = e && e.code === 'auth-expired' ? 'members-signed-out' : 'members-rate-limited'; /* best effort: the lookups' names stand */ } }
      whole = !cut && ids.every((id) => people.has(id));
      why = cut ? 'members-partial' : why || 'members-unnamed';
      const here = new Set(ids);
      const byRecord = (Array.isArray(known) ? known : []).filter((x) => x && ID_RE.test(String(x.id || '')) && !people.has(x.id)).map((x) => [x.id, { handle: '', display: x.name, real: x.name, name: x.name }]);
      const named = new Map([...byRecord, ...people]);   // whoever has a name: the people read, else the records' word
      const everybody = [...people, ...byRecord].filter(([, p]) => !p.deleted);
      const inList = nameIndex(everybody.filter(([id]) => here.has(id)));
      const elsewhere = cut ? nameIndex(everybody.filter(([id]) => !here.has(id))) : null;
      const pairOf = (n) => [n.one, ...n.longer].join('\n'), spoken = new Set(Text.atNamePairs(Text.withoutCode(Text.withoutTypedMentions(t))).map(pairOf));
      const bearers = (n, past) => {
        const want = fold(n), first = (at) => { for (let k = 0; k < NAME_TIERS.length; k++) { const d = at(k); if (d.length) return d; } return []; };
        const inside = (k) => inList[k].get(want) || [];
        return [...new Set([...first(inside), ...(past ? first((k) => [...inside(k), ...(past[k].get(want) || [])]) : [])])];
      };
      for (const r of raws) {
        const p = named.get(r.id);
        if (ids.includes(r.id) && !(p && p.deleted)) { out.mentions.push({ name: r.token, id: r.id, raw: true }); out.notifies.push((p && p.name) || r.id); }
        else (cut && !(p && p.deleted) ? out.open : out.plain).push(r.token);
      }
      for (const { one, longer } of names) {
        const past = spoken.has(pairOf({ one, longer })) ? elsewhere : null, match = (n) => bearers(n, past);
        // B-a0ae: «@First Last» — the longest name that answers ONE person first (the full name with its spaces: `@Alice
        // Chen`, `@Ann Marie Smith`); else the one word, as before (two people ⇒ refused by name, nobody ⇒ words)
        // the follow-up (verdict 05:26Z, as if a must): AN AMBIGUOUS NAME IS REFUSED, NEVER GUESSED — the longest reading that
        // answers ANYONE decides (two people ⇒ ambiguous, refused with the names); a shorter one only when it answers nobody
        let hit = null;
        for (const l of [...longer, one]) { const d = match(l); if (d.length) { hit = [l, d]; break; } }
        const [n, distinct] = hit || [one, []];
        if (distinct.length === 1 && here.has(distinct[0])) { out.mentions.push({ name: n, id: distinct[0] }); out.notifies.push(named.get(distinct[0]).name || n); }
        else if (distinct.length > 1) out.unresolved.push(n);
        else (whole ? out.plain : out.open).push(n);
      }
    }
    // the follow-up: the registry keeps MENTIONS_MAX marks — typed tokens and names counted together; past it they go as
    // plain words, SAID on the card («not notified»), never dropped unseen
    if (out.mentions.length > MENTIONS_MAX) { out.over = out.mentions.splice(MENTIONS_MAX).map((m) => m.name); out.notifies.splice(MENTIONS_MAX); }   // the cure: its own list (a member past the bound is no «not a member»)
    if (!whole) { out.unchecked = [...new Set(out.notifies.filter((_, i) => !out.mentions[i].raw))]; out.openWhy = out.uncheckedWhy = why; }   // a typed token names its one person by id: nobody else can be meant
    out.text = Text.toMrkdwn(t, out.mentions, [...out.open, ...out.over]);
    return out;
  }

  // ── send (as the person) ──
  /**
   * lane channel-send-files (.212): FILES into a conversation, ONE chain per file — `files.getUploadURLExternal`
   * (name + length) → the bytes to its `upload_url` (files.slack.com only; no token rides) → `files.completeUploadExternal`
   * (the channel, the thread, and on the first file the text as `initial_comment`). The first refusal STOPS the chain
   * (never retried); `parts` say per file what landed. A token without `files:write` is refused by name before any request.
   * lane channel-upload-retry: a refusal here is FINAL — a transport failure of the bytes was already tried again inside
   * `uploadFile` (a part that landed so carries `retried`); the completing call is never retried (its lost answer is `lost`).
   */
  async function sendFiles(convId, params, files, deadline = Infinity) {
    if (!has(scopesHeld(), FILES_SCOPE)) throw new ChannelError('forbidden', `slack: the pasted token has no ${FILES_SCOPE} scope — nothing was sent (add ${FILES_SCOPE} to the app's user scopes and paste the new token)`, { retryable: false, detail: { why: 'files-scope-not-granted', requiredScopes: [FILES_SCOPE] } });
    const parts = [];
    let first = null, bounded = false;   // r4 (B-0207): once a retry landed, every later request reads the send's budget
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const label = { part: 'attachment', name: f.name, ...(i === 0 && params.text ? { withText: true } : {}) };
      try {
        const { url, fid, retried } = await uploadFile(f, convId, deadline, bounded);
        if (retried) bounded = true;
        const c = { files: JSON.stringify([{ id: fid, title: f.name }]), channel_id: convId, ...(params.thread_ts ? { thread_ts: params.thread_ts } : {}), ...(i === 0 && params.text ? { initial_comment: params.text } : {}) };
        const completeWindow = bounded ? () => { const w = Plan.windowMs(1, now(), deadline, { ownMs: REQUEST_TIMEOUT_MS, bounded: true }); if (!w) throw budgetStop('files.completeUploadExternal'); return w; } : null;
        try { await api('files.completeUploadExternal', c, { convId, windowOf: completeWindow }); }
        catch (e) { if (e instanceof ChannelError && e.detail && e.detail.stopped) throw e; if (e instanceof ChannelError && e.code === 'transport') throw new ChannelError('transport', `${e.message} — the request left and Slack's answer was lost; check Slack before sending again`, { retryable: false, detail: { ...(e.detail || {}), lost: true } }); throw e; }
        parts.push({ ...label, ok: true, vendorMessageId: fid, ...(retried ? { retried } : {}) });
        if (!first) first = { ok: true, vendorMessageId: fid, at: now(), sentAs: 'user', observed: { senderType: 'user', senderId: null, ...(params.thread_ts ? { threadKey: params.thread_ts } : {}) } };
      } catch (e) {
        const no = { ...label, ok: false, code: (e && e.code) || 'vendor-error', why: String((e && e.message) || e).slice(0, 300), ...(e && e.detail && e.detail.lost ? { lost: true } : {}), ...(e && e.detail && e.detail.requiredScopes ? { requiredScopes: e.detail.requiredScopes } : {}) };
        const rest = files.slice(i + 1).map((g) => ({ part: 'attachment', name: g.name, ok: false, code: 'not-sent' }));
        if (!first) { if (e instanceof ChannelError) e.detail = { ...(e.detail || {}), parts: [no, ...rest] }; throw e; }
        parts.push(no, ...rest);
        break;
      }
    }
    return { ...first, parts };
  }
  /** lane channel-upload-retry: ONE file's bytes, every attempt on a FRESH upload URL (`files.getUploadURLExternal`, then
   *  the POST — Slack's docs promise nothing about posting to one URL twice). A TRANSPORT failure of the POST (a 5xx from
   *  files.slack.com, a network error, the attempt's timeout) is tried again as THE plan says, each attempt through the
   *  bucket + pace + meter: r2 F1 never inside the wait the vendor named (a 5xx's Retry-After), r2 F3 never past the
   *  send's `deadline`. r3: the URL ask and the bytes each read their window right before they leave (`windowOf`, after
   *  their bucket + pace): the ask min(its 20 s, what is left − the bytes' minimum), the bytes min(60 s, what is left);
   *  none left ⇒ nothing sent and the upload stops on the budget (a retry's ask that fails once none is left too). The
   *  URL ask itself (callSlack's own judgement), a 429 (the ladder's hold) and any other refusal are never retried. A
   *  landing after a retry is said on the console; the last failure says why it stopped (the count, or the budget). */
  async function uploadFile(f, convId, deadline = Infinity, bounded = false) {
    let lastErr = null;
    for (let n = 1; ; n++) {
      // r4: `bounded` (a retry landed for an earlier file) — this file's first attempt reads the budget too
      const windowOf = (own) => { const w = Plan.windowMs(n, now(), deadline, { ...own, bounded }); if (!w) throw (lastErr ? stoppedUpload(lastErr, n - 1, 'budget') : budgetStop(own === ASK_WINDOW ? 'files.getUploadURLExternal' : 'files.upload')); return w; };
      let u;
      try { u = await api('files.getUploadURLExternal', { filename: f.name, length: f.data.length }, { convId, windowOf: () => windowOf(ASK_WINDOW) }); }
      catch (e) { if ((n > 1 || bounded) && e instanceof ChannelError && e.code === 'transport') windowOf(ASK_WINDOW); throw e; }   // r3: a retry's ask that failed once no window is left = the budget's stop (r4: a later file's bounded first ask too)
      const url = String((u && u.upload_url) || ''), fid = String((u && u.file_id) || '');
      if (!url.startsWith(FILES_ORIGIN) || !ID_RE.test(fid)) throw new ChannelError('vendor-error', 'slack files.getUploadURLExternal: the answer names no files.slack.com upload URL — nothing was uploaded', { retryable: false, detail: { why: 'upload-url' } });
      try { await uploadBytes(url, f.data, convId, () => windowOf(BYTES_WINDOW)); }
      catch (e) {
        if (e instanceof ChannelError && e.detail && e.detail.stopped) throw e;   // r3: the budget's stop before the bytes left
        if (!(e instanceof ChannelError) || e.code !== 'transport') throw e;   // a 429, a 403 / 413, any other refusal: ONE request
        const next = Plan.nextTry({ n, retryAfterSec: e.detail && e.detail.retryAfterSec, random, now: now(), deadline, needMs: ATTEMPT_NEED_MS });   // r2 F1: the vendor's wait, at least; r4: all three requests fit
        if (!next.go) throw stoppedUpload(e, n, next.stop);
        lastErr = e;
        await sleep(next.waitMs);
        continue;
      }
      if (n > 1) log.warn && log.warn(`[slack] ${adapterId}: ${lastErr.message} — retried, landed on attempt ${n}`);
      return { url, fid, retried: n - 1 };
    }
  }
  /** The bytes to Slack's upload URL — metered as its own method; the answer judged here (a 429 is the ladder's; r2 F1:
   *  a 5xx's Retry-After rides the failure as `retryAfterSec`, the plan's floor for the next attempt). r3: `windowOf()`
   *  is read after the bucket + the pace, right before the bytes leave (none left: it throws, nothing metered or sent). */
  async function uploadBytes(url, data, convId, windowOf = () => Plan.UPLOAD_WINDOW_MS) {
    const v = buckets.take('files.upload', now(), { convId });
    if (!v.go) throw new ChannelError('rate-limited', `slack files.upload: again in ${v.retryAfterSec || 60} s`, { retryable: true, detail: { method: 'files.upload', retryAfterSec: v.retryAfterSec || 60, bucket: true } });
    await pace(1);
    const w = windowOf();
    meter(1);
    let r;
    try { r = await fetchFn(url, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: data, redirect: 'error', signal: AbortSignal.timeout(w) }); }
    catch (e) { throw new ChannelError('transport', `slack files.upload: ${(e && e.message) || e}`, { retryable: true, detail: { method: 'files.upload' } }); }
    if (r.status === 429) { const ra = retryAfterSeconds(r.headers); if (Number(ra) > 0) buckets.hold('files.upload', ra, now()); throw new ChannelError('rate-limited', `slack files.upload: Slack answered 429 (rate limited)`, { retryable: true, detail: { method: 'files.upload', status: 429, ...(Number(ra) > 0 ? { retryAfterSec: ra } : {}) } }); }
    if (!r.ok) { const ra = r.status >= 500 ? retryAfterSeconds(r.headers) : null; throw new ChannelError(r.status === 413 ? 'too-large' : r.status === 403 ? 'forbidden' : r.status >= 500 ? 'transport' : 'vendor-error', `slack files.upload: HTTP ${r.status}`, { retryable: r.status >= 500, detail: { method: 'files.upload', status: r.status, ...(Number(ra) > 0 ? { retryAfterSec: ra } : {}) } }); }
  }
  async function sendImpl(convId, { text, replyTo = null, as = 'user', placement = null, prepared = null, replyAnchor = null, attachments = null, budgetMs = null } = {}) {
    const deadline = Plan.deadlineOf(budgetMs, now());   // r2 F3: the caller's remaining time bounds the bytes retry
    if (as !== 'user') throw new ChannelError('send-not-available', `slack: sending as '${as}' is not declared (caps.sendAs: user)`, { retryable: false, detail: { sendAs: caps.sendAs } });
    if (!SEND_SCOPES.every((s) => has(scopesHeld(), s))) throw new ChannelError('forbidden', 'slack: the pasted token has no chat:write scope — add it to the app and paste the new token (Re-authorize)', { retryable: false, detail: { why: 'send-scope-not-granted' } });
    const body = String(text == null ? '' : text);
    if ([...body].length > Text.SEND_MAX + 400) throw new ChannelError('too-large', `slack: a message of ${[...body].length} characters is over the ${Text.SEND_MAX}-character bound — nothing was sent`, { retryable: false, detail: { why: 'too-long' } });
    const mentions = prepared && Array.isArray(prepared.mentions) ? prepared.mentions : [];
    const words = [prepared && prepared.open, prepared && prepared.over].flatMap((x) => (Array.isArray(x) ? x : []));
    const params = { channel: convId, text: Text.toMrkdwn(body, mentions, words) };
    if (replyTo) {
      // a reply lands in the thread its anchor belongs to (the anchor's own stored thread, else the anchor itself is the root)
      const a = replyAnchor && typeof replyAnchor === 'object' ? replyAnchor : null;
      const raw = a && a.raw && typeof a.raw === 'object' ? a.raw : {};
      if (raw.channel && String(raw.channel) !== String(convId)) throw new ChannelError('not-found', 'slack: the message this reply answers belongs to another conversation — nothing was sent', { retryable: false, detail: { why: 'reply-anchor-elsewhere' } });
      const root = TS_RE.test(String(raw.thread_ts || '')) ? String(raw.thread_ts) : String(replyTo);
      if (!TS_RE.test(root)) throw new ChannelError('not-found', 'slack: the message this reply answers has no Slack timestamp — nothing was sent', { retryable: false, detail: { why: 'reply-anchor' } });
      params.thread_ts = root;
      if (placement === 'thread+chat') params.reply_broadcast = 'true';
    }
    const files = Array.isArray(attachments) ? attachments.filter((a) => a && Buffer.isBuffer(a.data)) : [];
    // verify r1 (F4): Slack's files.completeUploadExternal has no `reply_broadcast` — a file into a thread AND the channel
    // would land in the thread only while the receipt said both; refused by name before any request
    if (files.length && params.reply_broadcast) throw new ChannelError('send-not-available', 'slack: a file shared into a thread cannot also go to the channel (Slack\'s file sharing has no "also send to the channel") — nothing was sent; send it into the thread only', { retryable: false, detail: { why: 'attachment-placement' } });
    if (files.length) return sendFiles(convId, params, files, deadline);
    let d;
    try { d = await api('chat.postMessage', params, { convId }); }
    catch (e) {
      if (e instanceof ChannelError && e.code === 'transport') throw new ChannelError('transport', `${e.message} — the request left and Slack's answer was lost; check Slack before sending again`, { retryable: false, detail: { ...(e.detail || {}), lost: true } });
      throw e;
    }
    const m = (d && d.message) || {};
    const marked = !!(m.app_id || m.bot_id || m.bot_profile);
    probe('sendMarker', marked ? 'marked' : 'none');
    return { ok: true, vendorMessageId: String(d.ts || m.ts || ''), at: tsMs(d.ts || m.ts) || now(), sentAs: 'user', observed: { senderType: marked ? 'app-marked' : 'user', senderId: typeof m.user === 'string' ? m.user : null, ...(params.thread_ts ? { threadKey: params.thread_ts } : {}) } };
  }

  return {
    // B-2198: the raw API's bearer — handed to src/server/channel-api.js's ONE fetch site only, never to a route; its
    // vendor facts are the module's declared `API_ROW` (the registry refuses a bearer without one)
    apiBearer: async () => bearer(),
    auth: {
      async state() {
        const { token, why } = readToken();
        const k = clientKey();
        const src = k ? (k === 'custom' ? 'custom' : 'cluster') : 'paste';   // design 018: a workspace app's account names its rung
        if (!token) return { state: 'unknown', expiresAt: null, scopes: [], why, credentialSource: src, credentialKey: k };
        if (token.revokedAt) return { state: 'needs-reauth', expiresAt: null, scopes: token.scopes || [], why: 'token-revoked', credentialSource: src, credentialKey: k };
        probe('userOnlyManifest', 'accepted');   // a held user token proves Slack accepted the user-scope-only manifest (the consent's own write ran on a record that did not exist yet)
        const missing = READ_SCOPES.filter((s) => !has(token.scopes, s));
        return { state: 'connected', expiresAt: null, scopes: token.scopes || [], why: missing.length ? `scopes-missing:${missing.join(',')}` : null, credentialSource: src, credentialKey: k, user: token.label || null };
      },
      /** THE PASTE FLOW (oauth-loopback `paste`): the consent URL is the manifest link; nothing listens. */
      async begin({ origin = null } = {}) {
        if (!oauth) throw new ChannelError('not-supported', 'slack.auth.begin: no sign-in machine was handed to this adapter', { retryable: false });
        const label = record && typeof record.label === 'string' && record.label !== LABEL ? record.label : '';
        if (clientKey()) {
          // design 018: THE WORKSPACE APP — Slack's consent page, the member presses Allow
          if (!consent || typeof consent.sign !== 'function') throw new ChannelError('not-supported', 'slack.auth.begin: no state signer was handed to this adapter', { retryable: false });
          const c = workspaceClient();
          const own = Manifest.originOf(origin);
          // lane oauth-relay-road addendum 1 (the owner 2026-10-22: the public page is never a company app's): a preset rides
          // its own relay page, else the fleet's (the presets' fleet.json) — never the setting; a custom app the setting
          const fleet = typeof consent.fleetRelayUrl === 'function' ? String(consent.fleetRelayUrl() || '').trim() : '';
          // lane gmail-connect-wall r3 (law D's admin-typo cell): a company preset's relay is relayPick's — its own page when it is
          // one, else the fleet's — the ONE function state A reads too (a malformed own page falls back, as for Gmail and Lark)
          const relay = c.source === 'cluster' ? CR.relayPick({ fleet, preset: typeof c.relayUrl === 'string' ? c.relayUrl : '' }).url : (typeof consent.relayUrl === 'function' ? String(consent.relayUrl() || '') : '');
          // lane gmail-connect-wall (R3, the same law as Gmail and Lark — src/consent-road.js routeAllowed): a COMPANY app comes back
          // to this instance's own https address only when its preset says the app lists it; Slack has no loopback road
          const ownOk = CR.routeAllowed({ preset: c.source === 'cluster', listed: c.listed });
          const to = Manifest.redirectFor({ relayUrl: relay, origin: ownOk ? own : null });
          if (to.via === 'bad-relay') throw new ChannelError('forbidden', 'the Slack relay page address is not an https URL — fix it (the company preset\'s relayUrl, or Settings → Channels → Slack relay page)', { retryable: false, detail: { why: 'bad-relay' } });
          if (!to.uri && c.source === 'cluster' && !ownOk && own && own.startsWith('https://')) throw new ChannelError('not-supported', 'the company Slack app has no relay page and does not list this VibeSpace’s own address — your admin states one in the preset (its relayUrl, or "instanceAddress": "listed"); until then use "make your own app" instead', { retryable: false, detail: { why: 'preset-unlisted' } });
          if (!to.uri && c.source === 'cluster') throw new ChannelError('not-supported', 'this VibeSpace has no https address and the company Slack app names no relay page — use "make your own app" instead', { retryable: false, detail: { why: 'no-https' } });
          return oauth.begin({
            id: adapterId, mode: 'public', label: 'Slack', timeoutMs: 15 * 60 * 1000, redirectUri: to.uri,
            stateFor: ({ flowId, issuedAt }) => Manifest.stateOf({ origin: own, flowId, issuedAt }, consent.sign),
            buildConsentUrl: ({ redirectUri, state: st }) => Manifest.authorizeUrl({ clientId: c.clientId, redirectUri, state: st }),
            exchange: async ({ code, redirectUri, cancelled = null }) => exchangeCode(code, redirectUri, cancelled),
            onDone: deps.onAuthDone ? (r) => deps.onAuthDone(adapterId, r) : null,
          });
        }
        return oauth.begin({
          id: adapterId, mode: 'paste', label: 'Slack', timeoutMs: 30 * 60 * 1000,   // making the app takes a few minutes
          buildConsentUrl: () => Manifest.createLink(Manifest.manifestFor({ ownerName: label })),
          exchange: async ({ code, cancelled = null, box = null }) => {
            let pasted = String(code == null ? '' : code).trim();
            const act = Manifest.pasteAction(box, Manifest.tokenShapeOf(pasted));
            if (act.act === 'create') {
              try { return await createApp(pasted, label); } finally { pasted = null; }   // design 017: the setup token goes HERE — never stored, logged or said
            }
            if (act.act !== 'connect') throw new ChannelError('forbidden', 'that is not a Slack user token (it starts xoxp-)', { retryable: false, detail: { why: act.why } });
            return connectUserToken(pasted, cancelled);
          },
          onDone: deps.onAuthDone ? (r) => deps.onAuthDone(adapterId, r) : null,
        });
      },
      /** The paste lands here: its SHAPE is judged first against the BOX it was pasted into (step 1's `config`, step
       *  3's `user`; none = an older dialog) — the flow stays open for a wrong one — then the exchange. */
      async finish(flowId, pasted, { box = null } = {}) {
        if (!oauth) throw new ChannelError('not-supported', 'slack.auth.finish: no sign-in machine was handed to this adapter', { retryable: false });
        const fl = typeof oauth.status === 'function' ? oauth.status(flowId) : null;
        if (fl && fl.mode === 'public') {   // design 018: the code a relay page showed, or the address the browser landed on
          const r = await oauth.forwardCallback(flowId, typeof pasted === 'string' ? pasted : '');
          return { ok: r.ok, error: r.error || null, why: r.why || null, record: r.result || null, step: null, stepFacts: null };
        }
        const b = Manifest.BOXES.includes(box) ? box : null;
        const shape = Manifest.tokenShapeOf(typeof pasted === 'string' ? pasted : '');
        const act = Manifest.pasteAction(b, shape);
        if (act.act === 'refuse') {
          const what = shape === 'bot' ? 'a bot token (xoxb-)' : shape === 'app' ? 'an app-level token (xapp-)' : shape === 'empty' ? 'nothing' : shape === 'user' ? 'the User OAuth Token (xoxp-)' : shape === 'config' ? 'the setup token (xoxe.)' : shape === 'refresh' ? 'the refresh token (xoxe-)' : 'not a Slack token';
          const want = act.why === 'user-token-wrong-box' ? 'paste it in step 3; this box takes the setup token (it starts xoxe.xoxp-)'
            : act.why === 'refresh-token-not-config' ? 'copy the token above it on the same page (it starts xoxe.xoxp-)'
              : act.why === 'not-a-config-token' ? 'paste the setup token from "Your App Configuration Tokens" (it starts xoxe.xoxp-)'
                : act.why === 'config-token-wrong-box' ? 'paste it in step 1; this box takes the User OAuth Token (it starts xoxp-)'
                  : 'paste the User OAuth Token from the app\'s "OAuth & Permissions" page; it starts xoxp-';
          throw new ChannelError('forbidden', `that is ${what} — ${want}`, { retryable: false, detail: { why: act.why, shape } });
        }
        const r = await oauth.forwardCallback(flowId, pasted.trim(), { box: b });
        return { ok: r.ok, error: r.error || null, why: r.why || null, record: r.result || null, step: r.step || null, stepFacts: r.stepFacts || null };
      },
    },

    async listConversations({ cursor = null, limit = 100 } = {}) {
      if (!cursor) await listPeople();
      // lane discovery-cursor-persist: the vendor's own word for a kept listing cursor it no longer honours (`invalid_cursor`)
      const d = await api('users.conversations', { types: 'public_channel,private_channel,mpim,im', exclude_archived: optionOf(record, 'archived') === 'list' ? 'false' : 'true', limit: Math.min(200, Math.max(1, Number(limit) || 100)), ...(cursor ? { cursor } : {}) }).catch((e) => { if (cursor && e && e.detail && e.detail.error === 'invalid_cursor') e.detail.cursorRefused = true; throw e; });
      const items = (Array.isArray(d.channels) ? d.channels : []).filter((c) => c && typeof c.id === 'string' && ID_RE.test(c.id)).slice(0, 1000);
      const ims = items.filter((c) => c.is_im && typeof c.user === 'string').map((c) => c.user);
      if (ims.length) await namePeople(ims);
      const conversations = items.map((c) => {
        if (c.name && !c.is_im) { if (chanNames.size >= 20000) chanNames.delete(chanNames.keys().next().value); chanNames.set(c.id, String(c.name).slice(0, 200)); }
        if (c.is_im) {
          const p = people.get(c.user) || null;
          const app = !!(p && p.isBot) || c.user === 'USLACKBOT';
          return makeConversation({ id: c.id, vendorId: c.id, title: app ? `${(p && p.name) || 'Slackbot'} · app` : ((p && p.name) || c.user), kind: 'dm', app, participants: '', lastAt: null });
        }
        if (c.is_mpim) {
          const t = typeof c.purpose === 'object' && c.purpose && c.purpose.value ? c.purpose.value : String(c.name || '').replace(/^mpdm-/, '').replace(/-\d+$/, '').split('--').join(', ');
          return makeConversation({ id: c.id, vendorId: c.id, title: t, kind: 'group', participants: '', lastAt: null });
        }
        return makeConversation({ id: c.id, vendorId: c.id, title: `#${c.name || c.id}`, kind: 'group', participants: c.topic && typeof c.topic.value === 'string' ? c.topic.value : '', lastAt: null });
      });
      const next = d.response_metadata && d.response_metadata.next_cursor ? String(d.response_metadata.next_cursor).slice(0, 2048) : null;
      return { conversations, cursor: next, complete: !next };
    },

    /** ONE `conversations.info`: membership, archived / read-only / thread-only / frozen narrowing, and WHO WILL SEE a
     *  message sent here (`audience`). Never wider than `caps`. */
    async convCaps(convId) {
      let c;
      try { c = (await api('conversations.info', { channel: convId, include_num_members: 'true' }, { convId })).channel || {}; }
      catch (e) {
        if (e instanceof ChannelError && (e.code === 'forbidden' || e.code === 'not-found')) {
          const why = (e.detail && e.detail.why) || 'not-a-member';
          return { read: 'no', sendAs: [], why: why === 'not-found' ? 'not-a-member' : why, at: now(), threads: { replyInto: false, mode: null, why }, reactions: { read: false, add: false, why } };
        }
        throw e;
      }
      // r11897 S1: THE ANSWER IS ABOUT THE CONVERSATION ASKED — one that names another id is not read (a failed read: who would
      // see it stays not known, and a direct send waits)
      if (typeof c.id === 'string' && c.id !== String(convId)) throw new ChannelError('vendor-error', `slack conversations.info: the answer names another conversation (${c.id.slice(0, 40)}) — not read`, { retryable: true, detail: { method: 'conversations.info', why: 'other-conversation' } });
      probe('lastRead', Object.prototype.hasOwnProperty.call(c, 'last_read') ? 'yes' : 'no');
      const verdict = capsOfScopes(scopesHeld());
      const member = !!(c.is_member || c.is_im || c.is_mpim);
      const archived = !!c.is_archived, frozen = !!c.is_frozen, readOnly = !!c.is_read_only, threadOnly = !!c.is_thread_only;
      const narrow = archived ? 'archived' : frozen ? 'frozen' : readOnly ? 'read-only-channel' : !member ? 'not-a-member' : null;
      const sendAs = narrow ? [] : verdict.sendAs;
      const why = narrow || verdict.why;
      const orgs = [];
      const own = (readToken().token || {}).teamName;
      if (own) orgs.push(own);
      const ext = !!(c.is_ext_shared || c.is_pending_ext_shared);
      if (ext) {
        const others = [...new Set([...(Array.isArray(c.connected_team_ids) ? c.connected_team_ids : []), ...(Array.isArray(c.shared_team_ids) ? c.shared_team_ids : [])])].filter((t) => typeof t === 'string' && ID_RE.test(t) && t !== selfTeam()).slice(0, 4);
        for (const t of others) {
          let n = teams.get(t);
          if (!n || now() - n.at > PEOPLE_TTL_MS) {
            try { const d = await api('team.info', { team: t }); n = { name: peerName(d.team && d.team.name, 100) || t, at: now() }; } catch (e) { rateOrNull(e); n = { name: t, at: now() }; }
            if (teams.size >= TEAMS_MAX) teams.delete(teams.keys().next().value);
            teams.set(t, n);
          }
          orgs.push(n.name);
        }
      }
      // Slack «send directly» (主开发 r11355 D1, r11897 M1): SHARED WINS OVER «DM» — a conversation that carries the shared flag is
      // `external` whatever else it is. And whatever the flag says, a ONE-TO-ONE direct message is `dm` only where the other person
      // is KNOWN to be of this account's own workspace (the team the people road keeps for each person — one users.info inside
      // the pace when the person is not kept fresh): another team reads `external`; not known (not read, the read failed, no team
      // on the record, no own workspace named) reads `unknown` — a kind the rule does not list, so a direct send waits.
      // r11897 S1: `public` only where the vendor says channel; a shape this adapter does not know reads `unknown` too.
      // NAMED LIMITS (what is left): a workspace guest inside an internal conversation, and a conversation shared across one
      // organization's own workspaces, are not seen as outside the workspace; a direct message with a person of ANOTHER workspace of
      // the same Enterprise Grid organization reads `external` (held, never sent through); an answer naming another conversation fails
      // the whole read (the row waits and is asked again — whether the vendor ever answers so is not established)
      let imPeer = null;
      if (c.is_im && !ext) {
        const peer = typeof c.user === 'string' && ID_RE.test(c.user) ? c.user : null;
        // a person kept fresh costs nothing; else ONE users.info inside the pace. r11934 F1: ITS REFUSAL IS CAUGHT HERE — the pace, an
        // ended consent: the person is NOT KNOWN (review) and the rest of the read stands (the reply box of a review DM stays)
        if (peer) { try { await namePeople([peer]); } catch { /* the person not known */ } }
        // r11937 W2: only a record FRESH at this read decides (a kept one past its bound whose refresh was refused is not used —
        // whether a person's workspace can change under one id is not established): else not known, read again at the next reply
        const p = peer ? people.get(peer) : null, mine = selfTeam();
        const freshP = !!(p && now() - p.at < PEOPLE_TTL_MS);
        imPeer = freshP && p.team && mine ? (p.team === mine ? 'own' : 'other') : null;
      }
      // r11934 F3: a GROUP direct message (is_mpim) is not «private» by its shape — its members are not read one by one: `group`, a
      // kind the rule does not list (an agent's reply there always waits), unless the shared flag says external
      const kind = ext ? 'external' : c.is_im ? (imPeer === 'own' ? 'dm' : imPeer === 'other' ? 'external' : 'unknown')
        : c.is_mpim ? 'group' : (c.is_private || c.is_group) ? 'private' : c.is_channel === true ? 'public' : 'unknown';
      const membersN = Number.isFinite(Number(c.num_members)) ? Number(c.num_members) : null;
      return {
        read: member ? 'yes' : 'no', sendAs, why, at: now(),
        threads: { replyInto: sendAs.length > 0, mode: threadOnly ? 'thread' : 'chat', why: sendAs.length ? null : why },
        reactions: { read: verdict.reactions.read && member, add: verdict.reactions.add && !narrow, why: narrow || verdict.reactions.why },
        audience: { kind, orgs, members: membersN, title: c.is_im ? null : (c.name ? `${c.is_private || c.is_mpim ? '' : '#'}${String(c.name).slice(0, 80)}` : null) },
      };
    },

    async history(convId, { anchor = null, limit = 50, initialMax = null, goesOn = false } = {}) {
      return walk(convId, { anchor, limit, initialMax, goesOn });
    },
    /** ONE page strictly OLDER than `before` (`latest` = its ts, exclusive). */
    async older(convId, { before = null, limit = 50 } = {}) {
      const size = Math.min(PAGE_MAX, Math.max(1, Number(limit) || 50));
      const latest = before && TS_RE.test(String(before.vendorId || '')) ? String(before.vendorId) : (before && Number(before.at) > 0 ? msTs(before.at) : null);
      const { msgs, next } = await page('conversations.history', convId, { limit: size, ...(latest ? { latest, inclusive: 'false' } : {}) });
      const ctx = await ctxFor(msgs);
      const records = msgs.slice(0, size).reverse().map((m) => toRecord(adapterId, convId, m, ctx));
      return { records, exhausted: !next };
    },
    /** A THREAD, ONE PAGE ON FROM THE PLACE IT IS HELD TO (B-24f6). `conversations.replies` answers the earliest of the range first
     *  (docs.slack.dev, read 2026-12-24), so a thread is read as it was said: `anchor` = the last reply up to which every one is held (null: from the
     *  first), and the answer's `anchor` is where the next page goes on. Nothing is kept between two pages. A page that brings none ends the walk. */
    async threadHistory(convId, threadKey, { anchor = null, limit = 50 } = {}) {
      const ts = String(threadKey || '');
      if (!TS_RE.test(ts)) throw new ChannelError('not-found', 'slack: a thread is named by its root timestamp', { retryable: false });
      const size = Math.min(PAGE_MAX, Math.max(1, Number(limit) || 50)), from = TS_RE.test(String(anchor || '')) ? String(anchor) : null;
      const { msgs, next } = await page('conversations.replies', convId, { limit: size, ts, ...(from ? { oldest: from } : {}) });
      // the root is a message of the channel's own listing; it may stand on any page
      const fresh = msgs.filter((m) => String(m.ts) !== ts && (!from || Number(m.ts) > Number(from))).sort((a, b) => Number(a.ts) - Number(b.ts)).slice(0, size);
      const ctx = await ctxFor(fresh);
      const done = !next || !fresh.length;
      return { records: fresh.map((m) => toRecord(adapterId, convId, m, ctx)), anchor: fresh.length ? String(fresh[fresh.length - 1].ts) : from, reachedAnchor: done, complete: done };
    },
    /** The recent-roots recheck's page: the channel's newest messages, no anchor stop (a stored root re-listed with
     *  `thread_ts` / `reply_count` now heads a thread), each as its id, its time and its place ALONE: nobody stores one, so no name is
     *  asked for. `heads` (B-f78c): for each that has replies, the newest of them as Slack names it (`latest_reply`). */
    async recentRoots(convId, { limit = 50 } = {}) {
      const size = Math.min(PAGE_MAX, Math.max(1, Number(limit) || 50));
      const { msgs } = await page('conversations.history', convId, { limit: size });
      const rows = msgs.slice(0, size).reverse().map((m) => ({ m, place: systemKindOf(m) ? {} : placeOfMessage(m) }));
      return {
        records: rows.map(({ m, place }) => ({ vendorId: String(m.ts), convId, at: tsMs(m.ts), ...place })),
        heads: rows.filter(({ m, place }) => place.threadKey === String(m.ts) && TS_RE.test(String(m.latest_reply || ''))).map(({ m, place }) => ({ root: String(m.ts), threadKey: place.threadKey, latest: String(m.latest_reply), at: tsMs(m.latest_reply) })),
      };
    },
    /** lane channel-record-revisions: ONE stored message re-read around its ts (`oldest = latest = ts`, inclusive) — the
     *  channel's history, or the thread's replies for a reply. Absent or a tombstone = recalled; `edited.ts` = a version. */
    async revisionOf(convId, { messageId = null, threadKey = null } = {}) {
      const ts = String(messageId || '');
      if (!TS_RE.test(ts)) throw new ChannelError('not-found', 'slack: a message is named by its timestamp', { retryable: false });
      const tk = threadKey && TS_RE.test(String(threadKey)) && String(threadKey) !== ts ? String(threadKey) : null;
      const { msgs } = await page(tk ? 'conversations.replies' : 'conversations.history', convId, { ...(tk ? { ts: tk } : {}), oldest: ts, latest: ts, inclusive: 'true', limit: tk ? 2 : 1 });
      const m = msgs.find((x) => String(x.ts) === ts);
      if (!m || m.subtype === 'tombstone') return { state: 'recalled' };
      const ed = m.edited && tsMs(m.edited.ts);
      if (!ed) return { state: 'same' };
      const rec = toRecord(adapterId, convId, m, await ctxFor([m]));
      return { state: 'edited', editedAt: ed, text: rec.text, blocks: rec.blocks || null };
    },
    /**
     * THE OWNER'S FULL SEARCH, ONE PAGE (design 010; lane slack-search): `search.messages` with the words as Slack's
     * `query` VERBATIM — no modifier invented (the engine names no conversation scope; the person's own `in:#…` /
     * `from:@…` / `before:` ride as typed) — newest first, `count` = the row's page, the continuation = Slack's page
     * NUMBER (≤ 100). Messages only (`search.all` would add files). The envelope is judged (no `messages` object, or
     * `matches` that is not a list, is not a page); per match the channel id (this adapter's conversation id), its ts,
     * its author, the thread it sits in (`threadOfMatch`), and the snippet = its text through the mrkdwn reader and the
     * name door (cut to SR.SNIPPET_READ_MAX first, ≤ SR.SNIPPET_MAX). A 429 holds the method's own bucket for its
     * Retry-After (`api`) and reaches the engine as `rate-limited` — never retried here.
     */
    async search({ query, pageToken = null } = {}) {
      const q = String(query || '').trim().slice(0, SR.QUERY_MAX);
      const size = caps.search.pageSize;
      const tok = pageToken === null || pageToken === undefined || pageToken === '' ? '1' : String(pageToken);
      const pg = /^\d{1,3}$/.test(tok) ? Number(tok) : 0;
      if (!(pg >= 1 && pg <= SEARCH_PAGES_MAX)) throw new ChannelError('not-found', `slack search: a page token is a page number 1–${SEARCH_PAGES_MAX}`, { retryable: false, detail: { why: 'page-token' } });
      const d = await api('search.messages', { query: q, sort: 'timestamp', sort_dir: 'desc', count: size, page: pg });
      const envelope = (field, why) => new ChannelError('vendor-error', `slack search.messages: ${why} — not a search page`, { retryable: true, detail: { envelope: field } });
      const box = d && d.messages;
      if (!box || typeof box !== 'object' || Array.isArray(box)) throw envelope('messages', 'the answer carries no messages');
      if (box.matches !== undefined && box.matches !== null && !Array.isArray(box.matches)) throw envelope('matches', 'matches is not a list');
      const items = Array.isArray(box.matches) ? box.matches : [];
      const paging = box.paging && typeof box.paging === 'object' ? box.paging : {};
      const pagination = box.pagination && typeof box.pagination === 'object' ? box.pagination : {};
      const pages = Math.min(SEARCH_PAGES_MAX, Math.max(0, Math.floor(Number(paging.pages !== undefined ? paging.pages : pagination.page_count) || 0)));
      const ctx = { users: nameMap(), channels: chanNames };
      const hits = [];
      let malformed = 0, holding = 0, withSnippet = 0, shape = null;
      for (const m of items) {
        const cid = m && m.channel && typeof m.channel === 'object' ? String(m.channel.id || '') : '';
        const ts = String((m && m.ts) || '');
        if (!ID_RE.test(cid) || !TS_RE.test(ts)) { malformed++; continue; }
        const raw = typeof m.text === 'string' ? m.text.slice(0, SR.SNIPPET_READ_MAX) : '';
        const snippet = raw ? peerName(Text.mrkdwnText(raw, ctx).text, SR.SNIPPET_MAX) : null;
        if (!shape && m.text !== undefined) shape = SR.snippetShape(m.text);
        if (snippet) { withSnippet++; if (SR.holdsQuery(snippet, q)) holding++; }
        hits.push({ convId: cid, vendorId: ts, at: tsMs(ts), fromId: typeof m.user === 'string' && ID_RE.test(m.user) ? m.user : null, threadKey: threadOfMatch(m), snippet });
      }
      return { hits, next: items.length && pg < pages ? String(pg + 1) : null, malformed, facts: { shape: shape || SR.snippetShape(undefined), holding, of: withSnippet } };
    },

    /**
     * A HIT IN CONTEXT (design 010; lane slack-search): the conversation AT the hit, read-only, ≤ SR.AROUND_MAX, ≤ 3
     * requests. `conversations.history` ending at its ts (`latest`, inclusive — the hit and the messages before it), then
     * the messages after it inside half the span that page covered (`oldest` exclusive … `latest`): Slack answers a
     * window NEWEST first, so an after-window holding more than a page is not the hit's neighbours — that side is left
     * out (never drawn with a gap). A hit the channel listing does not hold is a THREAD reply (Slack lists replies
     * apart): its thread is read instead — `conversations.replies` named by the reply's own ts (the vendor's documented
     * door), oldest first, root first; a thread longer than the page is read again from the hit (`oldest`, inclusive)
     * under its root. A thread Slack no longer finds (a deleted reply) leaves the channel page.
     * What was said between that root and the hit is not on the page: `gap` names the two messages it is missing between (row B-d9d2).
     */
    async around(convId, { vendorId = null, at = null } = {}) {
      const cid = String(convId || '');
      const ts = TS_RE.test(String(vendorId || '')) ? String(vendorId) : msTs(at);
      if (!ID_RE.test(cid) || !ts || !TS_RE.test(ts)) throw new ChannelError('not-found', 'slack around: a hit is named by its conversation and its timestamp', { retryable: false });
      const half = Math.floor(SR.AROUND_MAX / 2);
      let requests = 1, begun = null;   // `begun` = the first replies of a long thread, read and not shown: the hit is not among them
      const before = await page('conversations.history', cid, { latest: ts, inclusive: 'true', limit: half });
      let msgs = before.msgs.slice();
      if (msgs.some((m) => String(m.ts) === ts)) {
        const oldest = msgs.reduce((a, m) => Math.min(a, Number(m.ts)), Number(ts));
        const span = Math.max(AROUND_SPAN_MIN_SEC, Math.floor((Number(ts) - oldest) / 2));
        requests++;
        const after = await page('conversations.history', cid, { oldest: ts, inclusive: 'false', latest: (Number(ts) + span).toFixed(6), limit: half });
        if (!after.next) msgs.push(...after.msgs);
      } else {
        let r = null;
        requests++;
        try { r = await page('conversations.replies', cid, { ts, limit: SR.AROUND_MAX }); }
        catch (e) { if (!(e instanceof ChannelError && e.code === 'not-found')) throw e; }
        if (r && r.msgs.length) {
          msgs = r.msgs.slice();
          if (!msgs.some((m) => String(m.ts) === ts) && r.next) {
            const root = msgs.find((m) => String(m.ts) === String(m.thread_ts || '')) || null;
            requests++;
            const tail = await page('conversations.replies', cid, { ts, oldest: ts, inclusive: 'true', limit: half });
            msgs = [...(root ? [root] : []), ...tail.msgs];
            if (root) begun = r.msgs;
          }
        }
      }
      const seen = new Set();
      msgs = msgs.filter((m) => !seen.has(String(m.ts)) && seen.add(String(m.ts))).sort((x, y) => Number(x.ts) - Number(y.ts));
      const hit = msgs.findIndex((m) => String(m.ts) === ts);
      if (msgs.length > SR.AROUND_MAX) { const from = Math.max(0, Math.min(msgs.length - SR.AROUND_MAX, (hit < 0 ? msgs.length : hit) - half)); msgs = msgs.slice(from, from + SR.AROUND_MAX); }
      const ctx = await ctxFor(msgs);
      const between = begun && msgs.length > 1 && begun.some((m) => Number(m.ts) > Number(msgs[0].ts) && Number(m.ts) < Number(msgs[1].ts)), placed = (m) => ({ at: tsMs(m.ts), id: String(m.ts) });
      return { records: msgs.map((m) => toRecord(adapterId, cid, m, ctx)), requests, ...(between ? { gap: { from: placed(msgs[0]), to: placed(msgs[1]) } } : {}), facts: { before: msgs.filter((m) => Number(m.ts) < Number(ts)).length, after: msgs.filter((m) => Number(m.ts) > Number(ts)).length, target: hit >= 0 } };
    },

    /** ONE message's reactions: the last page's own `reactions[]` while fresh (no request), else `reactions.get`. */
    async reactions(convId, { messageId } = {}) {
      const ts = String(messageId || '');
      if (!TS_RE.test(ts)) throw new ChannelError('not-found', 'slack: a reaction list needs the message timestamp', { retryable: false });
      const c = rxCache.get(`${convId}|${ts}`);
      if (c && now() - c.at < RX_CACHE_TTL_MS) return { list: rxList(c.list), truncated: false, at: c.at, pages: 0 };
      const d = await api('reactions.get', { channel: convId, timestamp: ts, full: 'true' }, { convId });
      const m = (d && d.message) || {};
      return { list: rxList(m.reactions), truncated: false, at: now(), pages: 1 };
    },
    /** ADD a reaction as the person: Slack has no reaction id — the NAME is what removes it (`reactionId` = the name). */
    async react(convId, { messageId, key } = {}) {
      const ts = String(messageId || '');
      if (!TS_RE.test(ts) || !key) throw new ChannelError('not-found', 'slack: a reaction needs its message and its emoji', { retryable: false });
      rxCache.delete(`${convId}|${ts}`);   // B-0f7e: before it too: where the answer is lost, the page read earlier would say «it never landed»
      await api('reactions.add', { channel: convId, timestamp: ts, name: String(key) }, { convId });
      rxCache.delete(`${convId}|${ts}`);
      return { ok: true, reactionId: String(key), at: now(), actor: selfId() };
    },
    async unreact(convId, { messageId, key = null, reactionId = null } = {}) {
      const ts = String(messageId || '');
      const name = String(reactionId || key || '');
      if (!TS_RE.test(ts) || !name) throw new ChannelError('not-found', 'slack: removing a reaction needs its emoji', { retryable: false, detail: { why: 'reaction-not-mine' } });
      rxCache.delete(`${convId}|${ts}`);
      await api('reactions.remove', { channel: convId, timestamp: ts, name }, { convId });
      rxCache.delete(`${convId}|${ts}`);
      return { ok: true, at: now() };
    },
    async reactionSet() { return { keys: Text.SLACK_EMOJI.map((e) => ({ key: e.key, glyph: e.glyph, label: e.label, custom: false })), quick: Text.SLACK_QUICK.slice() }; },

    send: sendImpl,
    prepareSend: prepareSendImpl,
    /** `idempotency: 'none'` — the engine never asks (canReconcile refuses); present because a sendable adapter declares it. */
    async reconcile() { throw new ChannelError('not-supported', 'slack: a lost send cannot be looked up by the machine (no idempotency key) — check Slack', { retryable: false, detail: { why: 'no-idempotency' } }); },

    /** A file's bytes: `files.info` first (a Slack Connect file says `check_file_info`), then the private download URL —
     *  ONLY on files.slack.com (the token never goes anywhere else), bounded at 100 MB while it reads. */
    /** lane channel-avatars (B-5fe1): ONE person's picture — `users.info` through the gate (users:read; a refused
     *  scope said BY NAME), then the uploaded picture's bytes (paced, metered, NO token), ≤ 256 KiB. */
    async avatarImage(author) {
      const id = String(author || '');
      if (!ID_RE.test(id)) throw new ChannelError('not-found', 'slack: a person is named by a user id', { retryable: false, detail: { why: 'no-picture' } });
      let d;
      try { d = await api('users.info', { user: id }); }
      catch (e) {
        if (e && e.detail && e.detail.error === 'missing_scope') throw new ChannelError('forbidden', 'slack: people\'s profiles cannot be read — re-authorize to grant users:read', { retryable: false, detail: { why: 'scope', scope: 'users:read' } });
        throw e;
      }
      const url = avatarUrlOf(d && d.user);
      if (!url) throw new ChannelError('not-found', 'slack: this person has no uploaded profile picture', { retryable: false, detail: { why: 'no-picture' } });
      await pace(1);
      meter(1);
      let r;
      try { r = await fetchFn(url, { redirect: 'error', signal: AbortSignal.timeout(30000) }); }
      catch (e) { throw new ChannelError('transport', `slack avatar: ${(e && e.message) || e}`, { retryable: true }); }
      if (!r.ok) throw new ChannelError(r.status === 404 ? 'not-found' : r.status === 429 ? 'rate-limited' : r.status === 403 ? 'forbidden' : 'transport', `slack avatar: HTTP ${r.status}`, { retryable: r.status === 429 || r.status >= 500, detail: { retryAfterSec: retryAfterSeconds(r.headers) } });
      if (Number((r.headers && r.headers.get && r.headers.get('content-length')) || 0) > AVATAR_MAX_BYTES) throw new ChannelError('too-large', 'slack avatar: over the 256 KiB bound', { retryable: false });
      const parts = [];
      let n = 0;
      if (r.body && typeof r.body.getReader === 'function') {
        const rd = r.body.getReader();
        for (;;) {
          const { done, value } = await rd.read();
          if (done) break;
          n += value.length;
          if (n > AVATAR_MAX_BYTES) { try { await rd.cancel(); } catch { } throw new ChannelError('too-large', 'slack avatar: the answer ran past the 256 KiB bound — cancelled, nothing kept', { retryable: false }); }
          parts.push(Buffer.from(value));
        }
      } else { const b = Buffer.from(await r.arrayBuffer()); if (b.length > AVATAR_MAX_BYTES) throw new ChannelError('too-large', 'slack avatar: over the 256 KiB bound', { retryable: false }); parts.push(b); }
      return { data: Buffer.concat(parts), mime: null };
    },
    async fetchAttachment(convId, { attachmentId, streamed = false } = {}) {
      const id = String(attachmentId || '');
      if (!ID_RE.test(id)) throw new ChannelError('not-found', 'slack: a file is named by its id', { retryable: false });
      const d = await api('files.info', { file: id }, { convId });
      const f = (d && d.file) || {};
      const url = String(f.url_private_download || f.url_private || '');
      if (!url.startsWith(FILES_ORIGIN)) throw new ChannelError('forbidden', 'slack: the file is not served from files.slack.com — not fetched (the token goes to Slack only)', { retryable: false, detail: { why: 'file-host' } });
      if (!streamed && Number(f.size) > ATTACH_MAX_BYTES) throw new ChannelError('too-large', `slack: the file is ${Number(f.size)} bytes, over the 100 MB bound`, { retryable: false });
      const v = buckets.take('files.download', now(), { convId });
      if (!v.go) throw new ChannelError('rate-limited', `slack files.download: again in ${v.retryAfterSec || 60} s`, { retryable: true, detail: { method: 'files.download', retryAfterSec: v.retryAfterSec || 60, bucket: true } });
      await pace(1);
      meter(1);
      const tok = bearer();
      const sent = sentSecrets({ headers: { Authorization: `Bearer ${tok}` } });
      let r;
      try { r = await fetchFn(url, { headers: { Authorization: `Bearer ${tok}` }, redirect: 'error', signal: AbortSignal.timeout(60000) }); }
      catch (e) { throw new ChannelError('transport', withoutSent(`slack file: ${(e && e.message) || e}`, sent), { retryable: true }); }
      if (!r.ok) throw new ChannelError(r.status === 404 ? 'not-found' : r.status === 403 ? 'forbidden' : r.status === 429 ? 'rate-limited' : 'transport', `slack file: HTTP ${r.status}`, { retryable: r.status >= 500 || r.status === 429, detail: { status: r.status } });
      const ct = String((r.headers && r.headers.get && r.headers.get('content-type')) || '');
      if (/text\/html/.test(ct)) throw new ChannelError('auth-expired', 'slack file: Slack answered a sign-in page instead of the file (the token cannot read it)', { retryable: false, detail: { why: 'file-auth' } });
      // B-5ab4 step 3 part B unit 1 (lane nl-mounts): a person's OPEN takes the body AS IT COMES — the engine streams it into the kept
      // files' door and holds it to ITS bound (files.info's size said here before a byte is read, then the stream's own count)
      if (streamed) { const said = Number(f.size) > 0 ? Number(f.size) : Number((r.headers && r.headers.get && r.headers.get('content-length')) || 0); return { stream: bodyChunks(r, 'slack file'), length: said > 0 ? said : null, mime: (ct.split(';')[0].trim() || (typeof f.mimetype === 'string' ? f.mimetype : null)), name: peerName(f.name, 256) || null }; }
      let data;
      if (r.body && typeof r.body.getReader === 'function') {
        const rd = r.body.getReader(), parts = [];
        let n = 0;
        for (;;) {
          const { done, value } = await rd.read();
          if (done) break;
          n += value.length;
          if (n > ATTACH_MAX_BYTES) { try { await rd.cancel(); } catch { } throw new ChannelError('too-large', 'slack file: the answer ran past the 100 MB bound — cancelled, nothing kept', { retryable: false }); }
          parts.push(Buffer.from(value));
        }
        data = Buffer.concat(parts);
      } else data = Buffer.from(await r.arrayBuffer());
      return { data, mime: (ct.split(';')[0].trim() || (typeof f.mimetype === 'string' ? f.mimetype : null)), name: peerName(f.name, 256) || null };
    },

    selfId() { return selfId(); },
    selfTenant() { return selfTeam(); },
    /** The buckets' view (a suite, the card): per method {used, perMin, heldFor}. */
    bucketView() { return buckets.view(now()); },
  };
}

const SEND_GRANT = Object.freeze({ scopes: SEND_SCOPES, console: true });
const REACTIONS_GRANT = Object.freeze({ scopes: Object.freeze(['reactions:read']), console: true });
module.exports = {
  kind: KIND, caps, create, manifest: MANIFEST, api: API_ROW, sendGrant: SEND_GRANT, reactionsGrant: REACTIONS_GRANT, API_ROW, consent: CONSENT, label: LABEL, integration: INTEGRATION, OPTIONS, optionOf,
  EGRESS, API, FILES_ORIGIN, FIRST_INGEST_MAX, WALK_TTL_MS, PAGE_MAX, PEOPLE_TTL_MS, PEOPLE_LOOKUPS_PER_CALL, RX_CACHE_TTL_MS, ATTACH_MAX_BYTES,
  toRecord, recordView, factsOfMessage, personOf, avatarUrlOf, AVATAR_ORIGIN, callSlack, sendCapsOf, capsOfScopes, vendorNameOf, tsMs, msTs, threadOfMatch, SEARCH_PAGES_MAX,
  SEND_GRANT, REACTIONS_GRANT, READ_SCOPES, SEND_SCOPES, blocksOf: Text.slackStoredBlocks, METHOD_SCOPE,
};
// lane dc-channels-manifest (rv F2): the module IS the registered thing — register() validates every field the engine
// reads off it; `adapter` stays the module itself for the suites that register it by that name
module.exports.adapter = module.exports;
