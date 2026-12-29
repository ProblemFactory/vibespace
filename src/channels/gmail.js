'use strict';
/**
 * THE GMAIL READ ADAPTER (docs/design-communication-panel.zh.md §6.3, §12.2,
 * §13, §14.2 — the DELEGATING row; P1's first half). ORCH tier, the §4
 * contract.
 *
 * It owns exactly three things: vendor auth (a USER token minted by the
 * dual-mode loopback flow's EPHEMERAL mode — Google accepts any loopback port,
 * RFC 8252 §7.3, so this is src/gmail-sync.js's flow through the shared
 * machine), vendor paging (`threads.list` under the INCLUDE QUERY for
 * discovery; `history.list?startHistoryId=…&historyTypes=messageAdded` once
 * per pass — a cheap request when nothing changed — with a 404 meaning
 * RESEED and a per-thread 404 meaning SKIP THAT THREAD, never freeze the pass;
 * the thread itself through `threads.get`), and the vendor's message shape
 * (a MIME tree whose `text/plain` part is the record's text; an HTML-only
 * message is flattened; attachments are METADATA only).
 *
 * THE OAUTH CLIENT IS ASKED OF THE ONE RESOLVER, NEVER OF process.env:
 * `deps.resolveIntegration('gmail')` — the `gmail` row DELEGATES to the
 * existing `VIBESPACE_GDRIVE_CLIENTS` presets (decision 5: a cluster adds a
 * `channels` preset key rather than widening the mounts' client), so on a
 * cluster-only instance the answer is `source:'cluster'` with the preset's
 * client id / secret and NOTHING here reads an env name. `auth.state()` takes
 * that answer as an INPUT: a withdrawn client is `needs-credentials` however
 * fresh the token looks — every refresh needs the client secret.
 *
 * A CONVERSATION IS A THREAD (`threadId` = `convId`) and only threads matching
 * the include query become conversations (default `label:INBOX`, a per-record
 * OPTION the panel edits) — otherwise a mailbox is forty thousand rows.
 *
 * THE MAILBOX CURSOR (`history.list` is mailbox-wide) is persisted in the
 * account's state with the threads it named and nobody read yet (2026-09-26),
 * so a restart, a dead sign-in and a Disconnect resume from it (B-2f6c); every
 * pass costs one `history.list` plus one `threads.get` per thread that
 * actually changed. A cursor the vendor no longer honours (404) reseeds and
 * judges each listed thread against the lost one; a LOST cursor reads every
 * thread the engine already holds once (that walk survives a restart).
 *
 * THE PUSH LANE IS THE `live` HALF (src/channels/live/gmail.js — `users.watch`
 * + a Pub/Sub PULL subscription, decision 20): `caps.receive` is `push` with
 * `pushOptIn: true`, so the switch is OFF until the user turns it on (the
 * adapter record's `push.enabled === true`); `laneState()` treats an opt-in
 * lane that was never enabled as the poll lane. A pulled note carries no
 * mail — it is a cursor kick — and enabling push adds the `pubsub` scope to
 * the NEXT consent (`scopesFor()`), which the lane refuses by name until it
 * is held.
 *
 * SENDING (P4, §9.4 / §12.2): `caps.sendAs` = `['user']`, narrowed by
 * `convCaps` to `[]` with `send-scope-not-granted` until the held token
 * carries a scope that covers DRAFTS + SENDING — `gmail.compose` (what the
 * consent asks for since the R4 verify, 2026-09-27; `gmail.modify` or
 * `https://mail.google.com/` cover it too). Google's own method table:
 * `drafts.create` / `drafts.send` / `drafts.delete` accept mail.google.com,
 * gmail.modify, gmail.compose — NOT `gmail.send` ("Send email on your behalf"
 * covers `messages.send` alone), so the P4 consent (readonly + gmail.send)
 * minted tokens whose every REPLY would have been refused 403 at the draft.
 * One re-consent for such a token; until then `convCaps` says
 * `send-scope-not-granted` and `send()` refuses BY NAME before any request.
 * A token holding only `gmail.send` still COMPOSES (`messages.send`, R4):
 * `sendVerbsOf(scopes)` is the ONE table of what the held scopes allow.
 * `idempotency: 'two-phase'`: Gmail has no idempotency
 * key on send, so `send()` first CREATES A DRAFT in the thread (a durable
 * handle, reported to the engine through `onHandle` BEFORE the send so a
 * crash between the two phases leaves something `reconcile()` can ask about)
 * and then SENDS THAT DRAFT; a transport failure after phase 2 left is
 * `detail.lost`. Threading = `threadId` + `In-Reply-To`/`References` taken
 * from the anchor message's own `Message-ID` (the replied-to record, else the
 * thread's newest), `To` = its Reply-To/From (its To when it is ours),
 * `Subject` = `Re:` + its subject. `reconcile()` asks whether the draft still
 * exists (⇒ never sent; the draft is discarded and `landed:false`), and when
 * it is gone whether the thread now holds our SENT message (⇒ `landed:true`),
 * else honestly `unknown`. `identityMarking` is the MEASURED `marked` at
 * `raw-headers` (a `Received:` header naming gmailapi.google.com — invisible
 * in mail clients, visible in "Show original").
 *
 * EVERY OUTBOUND HOST IS DECLARED in `EGRESS` (design §3.1); the scope URL's
 * host is declared too — it is a literal in a file that makes requests, and
 * the census reads code.
 */
const { makeRecord, makeConversation, draftStateOf, MAX_TEXT, MAX_ATTACHMENTS } = require('../channel-record.js');
const { ChannelError, notConnectedError, vaultLockedWhy, holdsNone, retryAfterSeconds, sentSecrets, withoutSent } = require('./index.js');
const { budgetOf, paceOf } = require('../channel-settings.js');   // B-df40 part 3: the budget + pace rows are DECLARED there (the schema row, the engine bound and this caps all read it)
const MANIFEST = require('./gmail/manifest.js');   // lane dc-channels-manifest: this vendor's declarations (PURE) — its settings table, integration row, option rows
const { namelessSentence, looksLikeEmail } = require('../channel-identity.js');   // verify r6: a consent must name its account; r7: an address by the ONE rule
const { createGmailLive, PUBSUB_SCOPE, UNAVAILABLE_WORDS } = require('./live/gmail.js');
// §25 (2026-09-27): THE MAIL RUNG — the quoted history folded with its
// attribution, ticket banners and signatures set apart; `text` stays whole.
const Blocks = require('../channel-blocks.js');
const SR = require('../channel-search.js');   // design 010 S6: THE snippet reader + the search bounds (PURE)
const CR = require('../consent-road.js');   // lane pod-oauth-callback: WHERE the sign-in comes back (the instance's route / the loopback) + the route's state and page (PURE)

const KIND = 'gmail';
const LABEL = 'Gmail';
const INTEGRATION = 'gmail';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
/** THE SEND SCOPE the consent asks for (P4 decision 5, corrected by the R4
 *  verify 2026-09-27): `gmail.compose` = "Manage drafts and send emails" —
 *  the ONLY scope short of modify / mail.google.com that covers the reply's
 *  `drafts.create` + `drafts.send` (+ reconcile's `drafts.delete`) AND
 *  `messages.send`. `gmail.send` ("Send email on your behalf") covers
 *  `messages.send` alone: it is RECOGNISED on a held token (compose only) and
 *  never asked for again — two overlapping rows on the consent screen would
 *  read as two permissions for one thing. Both readonly and compose are
 *  Google's RESTRICTED class, so the app's verification class is unchanged. */
const SCOPE_COMPOSE = 'https://www.googleapis.com/auth/gmail.compose';
const SCOPE_SEND = 'https://www.googleapis.com/auth/gmail.send';
const SCOPE_MODIFY = 'https://www.googleapis.com/auth/gmail.modify';
const SCOPE_MAIL = 'https://mail.google.com/';
/** THE SCOPE TABLE (PURE): what the HELD scopes allow. `reply` = the
 *  two-phase draft send (compose | modify | mail.google.com); `compose` = one
 *  `messages.send` (any of those, or the legacy `gmail.send`). */
function sendVerbsOf(scopes) {
  const s = new Set(Array.isArray(scopes) ? scopes.map(String) : []);
  const drafts = s.has(SCOPE_COMPOSE) || s.has(SCOPE_MODIFY) || s.has(SCOPE_MAIL);
  return { reply: drafts, compose: drafts || s.has(SCOPE_SEND), drafts };
}
/** A REPLY's send verdict from the HELD scopes alone (inc-muk9jj0j-rel3,
 *  2026-09-27): PURE — no request — so the engine re-judges every thread of
 *  the account the moment its credential changes (a re-authorization), never
 *  only the threads the next pass happens to visit. `convCaps` below uses the
 *  SAME function (one rule, two callers). */
function sendCapsOf(scopes) {
  const reply = sendVerbsOf(scopes).reply;
  return { sendAs: reply ? ['user'] : [], why: reply ? null : 'send-scope-not-granted' };
}
/** The header a composed message carries so a lost answer can be matched to
 *  its PROPOSAL without trusting Gmail to keep our Message-ID (R4 verify). */
const PROPOSAL_HEADER = 'X-VibeSpace-Proposal';
const API = 'https://gmail.googleapis.com/gmail/v1/users/me';
/** design 005 §2.B (B-fd1f): the UPLOAD form of drafts.create / messages.send (the same host, declared in EGRESS). Google
 *  documents a 5 MB cap (5 242 880 bytes) on a JSON request body — the base64url `raw` inside it — and up to 35 MB through
 *  `/upload/…?uploadType=multipart` (the JSON metadata + the message/rfc822 bytes). A message whose `raw` passes
 *  JSON_RAW_MAX goes the upload way. NOT measured on the owner's account (a lane makes no live call): set under the
 *  documented cap, so the JSON form keeps every message it carried before. */
const UPLOAD_API = 'https://gmail.googleapis.com/upload/gmail/v1/users/me';
const JSON_RAW_MAX = 4 * 1024 * 1024;
/** `[pathq, opts]` for a POST carrying `raw` (a base64url RFC 822 message): a DRAFT (drafts.create — the Message
 *  inside `{message}`) or a Message (messages.send — `raw` at the top), with its thread when it has one — PURE */
function rawRequest(pathq, raw, { draft = false, threadId = null } = {}) {
  const thread = threadId ? { threadId } : {};
  if (String(raw).length <= JSON_RAW_MAX) return [pathq, { json: draft ? { message: { ...thread, raw } } : { ...thread, raw } }];
  const msg = Buffer.from(String(raw), 'base64url');
  const b = `vs_upload_${msg.length.toString(36)}`;   // a line of our MIME never starts with `--vs_upload_` (its own boundary is `=_vs_…`, bodies are base64)
  const meta = draft ? (threadId ? { message: thread } : {}) : thread;
  const head = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: message/rfc822\r\n\r\n`;
  return [`${pathq}?uploadType=multipart`, { upload: true, raw: { type: `multipart/related; boundary=${b}`, body: Buffer.concat([Buffer.from(head, 'utf-8'), msg, Buffer.from(`\r\n--${b}--\r\n`, 'utf-8')]) } }];
}
/** THE DECLARED EGRESS (§3.1). `www.googleapis.com` and `mail.google.com`
 *  are SCOPE identifiers, not request targets — declared because they are
 *  host literals in a file that constructs requests, and the census reads
 *  code, not intent. */
const EGRESS = Object.freeze(['oauth2.googleapis.com', 'accounts.google.com', 'gmail.googleapis.com', 'www.googleapis.com', 'mail.google.com',
  // B-2198: the raw API's other Google hosts (API below) — the ORCH's ONE fetch site reaches them with this account's token
  'docs.googleapis.com', 'sheets.googleapis.com', 'slides.googleapis.com', 'drive.googleapis.com', 'people.googleapis.com', 'tasks.googleapis.com']);
/** B-2198: THE RAW-API ROW (the one schema: src/channels/index.js validateApi) — the Google APIs a Gmail account's token
 *  reaches through the raw API's fence, declared HERE beside `apiBearer`; the fence and the orchestrator name no vendor.
 *  Every host is in EGRESS above (test-channels-egress derives the census from this row). */
const API_ROW = Object.freeze({
  label: 'Google APIs',
  hosts: Object.freeze(['www.googleapis.com', 'gmail.googleapis.com', 'docs.googleapis.com', 'sheets.googleapis.com', 'slides.googleapis.com', 'drive.googleapis.com', 'people.googleapis.com', 'tasks.googleapis.com']),
  docs: Object.freeze(['https://developers.google.com/workspace/explore', 'https://developers.google.com/gmail/api/reference/rest']),
  // 主开发 r11562: a POST reads only where Google's own page says so — the release's suffix (/:batchGet$/) matched any path's end, and the batch gets these
  // hosts' pages name are GETs: https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/batchGet «GET
  // https://sheets.googleapis.com/v4/spreadsheets/{spreadsheetId}/values:batchGet», https://developers.google.com/people/api/rest/v1/people/getBatchGet
  // «GET https://people.googleapis.com/v1/people:batchGet», https://developers.google.com/people/api/rest/v1/contactGroups/batchGet «GET
  // https://people.googleapis.com/v1/contactGroups:batchGet» — no page read names a POST that reads here, so none is listed (not known is a write)
  readByPost: Object.freeze([]),
  sensitive: Object.freeze([/\/permissions/, /trash/i, /delete/i, /\/acl/]),   // `batchDelete` too
  // B-4e97: the scopes (any one) each Google API host needs — this account's consent asks the Gmail ones only, so the raw
  // API's docs list the hosts its token reaches and name the rest with what they need (whether the consent asks for more is
  // the owner's); www.googleapis.com serves many APIs and is not judged
  hostScopes: Object.freeze(Object.fromEntries(Object.entries({
    'gmail.googleapis.com': ['gmail.readonly', 'gmail.compose', 'gmail.modify', 'gmail.send', 'gmail.metadata', 'gmail.labels', 'gmail.insert'],
    'docs.googleapis.com': ['documents', 'documents.readonly', 'drive', 'drive.readonly', 'drive.file'],
    'sheets.googleapis.com': ['spreadsheets', 'spreadsheets.readonly', 'drive', 'drive.readonly', 'drive.file'],
    'slides.googleapis.com': ['presentations', 'presentations.readonly', 'drive', 'drive.readonly', 'drive.file'],
    'drive.googleapis.com': ['drive', 'drive.readonly', 'drive.file', 'drive.metadata', 'drive.metadata.readonly', 'drive.appdata'],
    'people.googleapis.com': ['contacts', 'contacts.readonly', 'contacts.other.readonly', 'directory.readonly', 'userinfo.profile', 'userinfo.email'],
    'tasks.googleapis.com': ['tasks', 'tasks.readonly'],
  }).map(([h, l]) => [h, Object.freeze([...l.map((x) => `https://www.googleapis.com/auth/${x}`), ...(h === 'gmail.googleapis.com' ? ['https://mail.google.com/'] : [])])]))),
});

/** Per-record OPTIONS the engine stores and the panel edits (§6.3). */
/** A declared `label` / `help` is a KEY the client renders with `t()` (a3
 *  i18n): scripts/i18n-extract.mjs collects i18nKey(…) literals, the
 *  dictionaries carry zh + ja. The marker is the identity. */
const i18nKey = (s) => s;
const OPTIONS = Object.freeze([
  // THE MAILBOX SCOPE (2026-09-26, the aggregated IM): INBOX by default; all
  // mail, chosen labels or a free search query per account. `query` stays
  // the advanced form (and what a pre-scope record carries).
  { key: 'scope', label: i18nKey('Mailbox'), default: 'inbox', choices: ['inbox', 'all', 'labels', 'query'],
    choiceLabels: { inbox: i18nKey('Inbox'), all: i18nKey('All mail (not spam or trash)'), labels: i18nKey('These labels'), query: i18nKey('A search query') },
    help: i18nKey('Which threads become conversations. Inbox is the default; "These labels" reads the label list below, "A search query" the query below.') },
  { key: 'labels', label: i18nKey('Labels'), default: '', placeholder: 'Work, Receipts', maxLength: 500, usedWhen: { scope: ['labels'] },
    help: i18nKey('Comma-separated Gmail label names — used when the mailbox is "These labels".') },
  { key: 'query', label: i18nKey('Include query'), default: 'label:INBOX', placeholder: 'label:INBOX', maxLength: 500, usedWhen: { scope: ['query'] },
    help: i18nKey('A Gmail search query; only threads matching it become conversations. Used when the mailbox is "A search query".') },
  // THE PUSH LANE'S TWO RESOURCE NAMES (decision 20). `relive:true`: a change
  // restarts the LANE (single-use), never the adapter — the mailbox cursor is
  // untouched.
  { key: 'pushTopic', label: i18nKey('Pub/Sub topic (push)'), default: '', placeholder: 'projects/<project>/topics/<topic>', maxLength: 300, relive: true,
    help: i18nKey('The Cloud Pub/Sub topic Gmail publishes mailbox changes to (users.watch). Grant gmail-api-push@system.gserviceaccount.com the Publisher role on it. Only read when push is enabled.') },
  { key: 'pushSubscription', label: i18nKey('Pub/Sub subscription (push)'), default: '', placeholder: 'projects/<project>/subscriptions/<name>', maxLength: 300, relive: true,
    help: i18nKey('THIS instance\'s own pull subscription of that topic — one per instance is what makes push exclusive here. Only read when push is enabled.') },
  // lane oauth-setup-instructions (the owner 2026-10-23: a self-hoster's own Google client): WHICH kind of client this account
  // signs in through — it decides the address the sign-in asks Google for (src/consent-road.js `clientType`): a Web
  // application client the relay page / this instance's https address / the FIXED 127.0.0.1 address (MANIFEST
  // GMAIL_LOOPBACK_URL); a Desktop app client 127.0.0.1 on any port, never an https address. Empty = not said (as before);
  // a company preset that says (its gdrive-clients entry's `clientType`) is the default. Read at each sign-in only.
  // lane gmail-connect-wall (R4): `presetFact` — for an account under a COMPANY preset the kind is the admin's fact (the
  // preset's `clientType`, or not said): the dialogs never ask it and clientTypeOf never reads the account's own value then
  // (a stored value is kept, simply not read)
  { key: 'clientType', label: i18nKey('OAuth client type'), default: '', choices: Object.freeze(['', 'web', 'desktop']), rebuild: false, signIn: true, presetFact: true,
    choiceLabels: Object.freeze({ '': i18nKey('Not said'), web: i18nKey('Web application'), desktop: i18nKey('Desktop app') }),
    help: i18nKey('The kind of Google OAuth client this account signs in through. Web application: the sign-in comes back through the relay page or this VibeSpace’s https address, and on this machine to the fixed 127.0.0.1 address. Desktop app: the sign-in comes back to 127.0.0.1 on any port — from another computer, paste the last page’s address back.') },
]);

/**
 * EVERY OUTBOUND CALL THIS ADAPTER MAKES OUTSIDE `api()` — THE GATE (lane R5
 * verify r4). Four rounds of the pace each found one more path around it, so
 * the set is CLOSED here: the census in test-channels-gmail-shape reads the
 * `// ungated: <id>` markers off the code (this file + src/channels/live/
 * gmail.js) and this list must name exactly those ids, each with the reason it
 * may stand outside the pace — and it must be a reason an agent or a loop
 * cannot multiply. A new outbound call with no marker, or a marker with no
 * row, is red.
 */
const UNGATED = Object.freeze([
  { id: 'token-refresh', why: 'oauth2.googleapis.com is not Gmail quota; ONE refresh in flight per adapter (`refreshing`), so N callers at one expiry are one POST' },
  { id: 'consent-exchange', why: 'the loopback consent flow: once per human consent, taken by the flow\'s one-time state' },
  { id: 'consent-profile', why: 'ONE profile read inside that same consent (who signed in); 1 unit, once' },
  { id: 'pubsub', why: 'src/channels/live/gmail.js: the push lane\'s Pub/Sub pull + acknowledge — a different API and quota; one pull in flight per lane, PULL_BACKOFF_MS on failure, the lane parked on a permanent refusal' },
]);
/** THE DELIBERATE SWALLOWS (lane lark-threads verify r3 — the 429 class closed by construction, both adapters): every
 *  `catch` over a vendor call either re-throws a RATE refusal to the pass's ladder or carries `// rate-ok: <id>` with a row
 *  here saying why the swallow is BOUNDED; the response census (scripts/vendor-response-census.mjs, run by
 *  test-channels-gmail-shape over this file and src/channels/live/gmail.js) is red for any other catch. */
const RATE_OK = Object.freeze([
  { id: 'consent-profile', why: 'ONE profile read inside a human consent: a refusal of any kind ends that consent as nameless, by name; no pass, nothing retried' },
]);

const REQUEST_TIMEOUT_MS = 20000;
const REFRESH_MARGIN_MS = 60 * 1000;
/** The mailbox sync is memoised for one pass's worth of history() calls. */
const MAILBOX_MEMO_MS = 20 * 1000;
/** A fetched thread is held for the rest of its walk (several history()
 *  calls of ONE pass page through it). */
const THREAD_MEMO_MS = 60 * 1000;
/** Thread titles (Subject/From) are looked up at most this many per
 *  listConversations call — a discovery pass costs ≤ 1 + this requests. */
const META_PER_LIST = 10;
/** lane gmail-quota-share: THE NAMING READ's price — ONE `messages.get?format=metadata` (20 units) of the thread's
 *  first message, whose id IS the thread's id in Gmail; `threads.list` answers only {id, snippet, historyId}
 *  (the recorded fixture), and a `threads.get` costs 40 whatever its `fields` (at format=metadata; 120 at full — r9715). A 404
 *  there falls back to the thread. */
const NAME_READ_UNITS = unitsFor('/messages/m?format=metadata');   // r9715: from the one table — a metadata read, 20
const META_TTL_MS = 6 * 60 * 60 * 1000;
/** Past this many changed threads the memory says "everything changed". */
const CHANGED_CAP = 5000;
/** lane gmail-feed-gap: history pages ONE sync reads (500 records each); a longer walk resumes from its token next sync. */
const HISTORY_PAGES_PER_SYNC = 20;
/** lane gmail-anchor-churn (B-3081): THE RE-READ'S BOUND — a thread whose stored anchor vanished this many times (distinct
 *  ids) within LOST_WINDOW_MS, none sticking in between, is HELD: no `threads.get` on a mere history mention until a
 *  delivered (INBOX) or sent (SENT) message joins it, the window passes, or a reseed owes it a walk. LOST_MAX threads
 *  are remembered (the oldest forgotten first). */
const LOST_HOLD_AT = 3;
const LOST_WINDOW_MS = 60 * 60 * 1000;
const LOST_MAX = 1000;
/** design 010 S6: a full-search page — `messages.list` answers this many ids, each one the person is shown costs ONE
 *  metadata read, so the page's worst cost is the list + this many reads (the row's `cost`). */
const SEARCH_PAGE = 10;
/** verify r1 (V2): the ids page of a caller limited by REACH (an agent's `--full`) — the list's price is the same 5 units
 *  at any size, the reads stay ≤ SEARCH_PAGE shown hits; only this many NEWER hidden mails holding all its words could
 *  push a visible hit off the page (at 10, ten did — the hit's absence counted mail the agent may not see). */
const SEARCH_IDS_NARROW = 100;

/** lane dc-channels-consent: THE CONSENT ROW (src/channels/index.js validateConsent) — Google's installed-app consent comes
 *  back to an EPHEMERAL loopback port. lane pod-oauth-callback (study 2 B2): on an instance with an https address and a
 *  browser elsewhere it comes back to the instance's own route (`public`, src/consent-road.js) — a web client's
 *  registered redirect. lane oauth-relay-road (the owner 2026-10-22: one registered address per app): THE RELAY PAGE
 *  first — the fleet's, the company preset's, else this setting (channels.gmailRelayUrl, default the project's public
 *  page; empty = none). */
// lane oauth-setup-instructions: + the FIXED loopback (`fixed`, the registry row's `redirect.loopback`) — a Web application
// client's address on this machine (it takes only exact addresses); a Desktop client keeps the ephemeral port.
const CONSENT = Object.freeze({
  mode: Object.freeze(['ephemeral', 'fixed', 'public']),
  callbackUrl: MANIFEST.GMAIL_LOOPBACK_URL,
  landing: Object.freeze({ stateVerdict: (s, o = {}) => CR.stateVerdict(s, { ...o, kind: KIND }), landingHtml: (r, o = {}) => CR.landingHtml(r, { lang: o.lang, name: 'Google' }) }),
  relayUrlSetting: Object.freeze({ key: 'gmailRelayUrl', fallback: CR.RELAY_DEFAULT }),   // the server setting channels.<key>
});

/** lane oauth-setup-instructions: the account's Google client kind — its own `clientType` option, else its company preset's
 *  (`values.clientType`, a gdrive-clients entry), else '' (not said). lane gmail-connect-wall (R4): under a COMPANY preset
 *  (`preset`) the kind is the admin's fact ONLY — the account's own option is not read (kept on the record, unread). */
function clientTypeOf(options, values, { preset: isPreset = false } = {}) {
  const own = !isPreset && options && typeof options.clientType === 'string' ? options.clientType : '';
  if (CR.CLIENT_TYPES.includes(own)) return own;
  const preset = values && typeof values.clientType === 'string' ? values.clientType : '';
  return CR.CLIENT_TYPES.includes(preset) ? preset : '';
}

const caps = Object.freeze({
  receive: 'push',
  directoryClass: 'single',   // 主开发 r8849 (the owner, 2026-12-04): a mail thread is of the single-chat class — its subject listed to agents only under the single-chats switch
  pushTransport: 'pubsub-pull',
  mentions: 'not-applicable',   // lane attention-rule-at-you: mail has no @ — a To / Cc is the direct address
  pushAckBudgetMs: 10000,          // Pub/Sub's default ack deadline — we ack after the engine answered (fence 11)
  pushOptIn: true,                 // DEFAULT OFF (decision 20): `push.enabled === true` on the record turns it on
  pollInterval: { hot: 60, cold: 300, floor: 30 },
  // lane channel-feed-authority (OWNER'S LAW 2026-10-06: fetch the updates, never ask each conversation): history.list
  // is Google's own sync primitive — AUTHORITATIVE. Carrying, it replaces every per-row timer (channel-caps `feed-only`):
  // a pass = ONE history.list (`changes()`, 2 units) + a read of each thread it named. Its one gap — an expired cursor —
  // is the listing walk (threads.list pages), never a read per thread.
  changeFeed: Object.freeze({ via: 'history', authority: 'authoritative', scope: SCOPE, pagesPerPass: 1, perMin: 6 }),
  scanSources: null,
  browserSignIn: true,   // B-e630: its own web app works in a signed-in browser profile
  scanLatency: null,
  history: 'page',
  historyBySource: null,
  listConversations: true,
  sendAs: ['user'],                // P4: as the USER; convCaps narrows until gmail.send is held
  compose: true,                   // R4 (B-6acc): a NEW message — `messages.send` under the same gmail.send scope
  // r6 verify F3 (2026-09-28): a reply's To / Cc / Subject follow from the message it answers — resolved when
  // the reply is PROPOSED (`replyEnvelope`), stored on the proposal, shown on the card, sent verbatim
  replyEnvelope: true,
  identityMarking: 'marked',
  identityMarkingWhere: 'raw-headers',
  identityMarkingText: 'Mail sent through the Gmail API carries a Received: header naming gmailapi.google.com — invisible in mail clients, visible in "Show original".',
  tosRisk: 'none',
  archiveTakeBack: true,           // B-5ab4 (主开发 r13975): a new link of the SAME mailbox (its address read at that consent) takes back an earlier link's archive of older mail
  idempotency: 'two-phase',        // a draft (the durable handle) is created, then sent (§9.4)
  threading: 'reply-to',
  editSent: false,
  readReceipts: false,
  // §25 (2026-09-27): every record carries its render tree (the mail rung),
  // a stored one is served through `blocksOf`; a thread's title is its
  // SUBJECT — the window and the row show it cleaned (`cleanSubject`)
  render: 'blocks',
  titleForm: 'subject',
  // lane dc-channels-blocks: the library glyph a touch row wears (closed: chat | mail | robot)
  glyph: 'mail',
  // 2026-09-26 (the aggregated IM): attachments FETCHED on demand
  // (`messages.get` → the part → `attachments.get`), no "older" paging (a
  // thread's first walk is the whole thread), and every request METERED in
  // Gmail's quota units against the account's budget (6000 units/min per
  // user is the vendor's cap; the default 3000 leaves the other half — the
  // default and the setting come from the settings table of ./gmail/manifest.js)
  attachments: 'fetch',
  // lane channel-avatars (B-5fe1): a mail sender has no picture any Gmail API answers — the initials stay
  avatars: null, avatarsWhy: 'Gmail has no profile pictures for mail senders',
  // lane message-facts (B-f066, design 007): the per-message FACTS every record carries from its headers (the closed
  // kinds of src/channel-facts.js — the contract suite holds every emit to this list), and `factsOf(convId)` — ONE
  // metadata read of a thread stored before them, asked only by a person's Details click (the engine's `messageFacts`)
  facts: Object.freeze(['to', 'cc', 'bcc', 'reply-to', 'sender', 'list', 'delivered-to', 'subject', 'importance', 'automated']),
  factsOf: true,
  // design 005 §2.B (B-fd1f): an agent's files ride ONE mail (multipart/mixed) with its text — 25 MB together (the
  // design's bound; Gmail's own limit on the encoded message answers by name if it is lower)
  sendAttachments: Object.freeze({ maxCount: 10, maxTotalBytes: 25e6, withText: true, alone: true }),   // lane composer-file-only-send: a file by itself is a message
  // lane bl-mail (fb-5c2d190c69): a mail goes as text/plain — the characters as typed; Markdown marks reach the reader literally
  sendText: 'plain',
  olderHistory: 'none',
  // B-5ab4 unit 3, C2 (主开发 r9356): the mailbox's OWN walk — every earlier thread listed, named once and landed in the account's cold
  // archive (src/cold-walk.js, the engine's cold walk), a person's press only; it replaces U2's «waits for the index's own unit»
  walk: 'all-mail',
  budget: { unit: 'quota-unit', metered: true, ...budgetOf(MANIFEST.settings) },
  // lane R5 (2026-09-26, the owner: "gmail一直被限速 你可能要控制下gmail默认的读
  // 取速度"): the vendor refused whole passes that stayed under the minute's
  // budget but spent ~2 000–2 800 units in ~20 s (100–200 units/s) — it meters
  // finer than a minute. PACED PER SECOND (drain rule 18): 60 units/s (主开发 r10054, the owner's
  // choice; was 40) = one FULL thread read every 2 s — r9715: a full read is 120 (Google's per-user cap is 6 000/min = 100/s), every
  // request awaited on the account's bucket before it is sent. `cost` = what
  // the drain expects one action to charge: a thread read (threads.get format=full, 120), a
  // discovery page (threads.list 10 + up to META_PER_LIST metadata reads).
  // lane gmail-quota-share: a discovery page = threads.list + up to META_PER_LIST naming reads at 20 (messages.get), was 40 each
  pace: { ...paceOf(MANIFEST.settings), cost: { fetch: unitsFor('/threads/t?format=full'), discover: unitsFor('/threads') + NAME_READ_UNITS * META_PER_LIST, scanHost: 1 } },   // r9715: a fetch is the ingest's FULL thread read (120 at the vendor's table), from the one table
  vendorName: i18nKey('Google'),
  // lane channel-threads (2026-09-28): the mail THREAD is the conversation (threadKey === convId — kind
  // `conversation`, the window draws nothing new) and mail has no reactions — declared, so no control appears
  // 2026-09-28 (reply PLACEMENTS): every reply lands in the mail thread (= the conversation) — `chat` answers the
  // thread's newest message, `quote` a named one (In-Reply-To / References); nothing is a separate thread
  threads: Object.freeze({ read: 'none', replyInto: false, listing: 'none', placements: Object.freeze(['chat', 'quote']), rootReply: 'quote' }),
  reactions: Object.freeze({ read: 'none', add: false, remove: 'none', vocabulary: 'names', custom: 'none', perMessageMax: null }),
  revisions: Object.freeze({ recall: false, edit: false, how: 'none' }),   // lane channel-record-revisions: nothing is ever rechecked
  // design 010 S6 (B-c9be, lane channels-followups): THE OWNER'S FULL SEARCH over the WHOLE mailbox — `messages.list` with
  // the words as `q` (all mail but spam and trash: also the threads outside the synced scope, F3's second gap), on a
  // person's press only; per hit the person will be SHOWN (not held here, inside the caller's reach) ONE
  // `messages.get format=metadata` for its instant, sender and Gmail's snippet; a hit read in context = its THREAD, read
  // once (`around`, one threads.get), never stored. Gmail's search matches WORDS (its query language), so `tokens`: the
  // words say "may be related". `cost` = the page's worst case in quota units (the list + SEARCH_PAGE reads, each priced by the
  // format it SENDS — a metadata read, 20: 主开发 r9869, a format-less spelling priced it full, 605 a page), so the
  // budget verdict never sends a page the minute cannot pay; 2 pages a press, 6 a sliding minute (≤ 1 230 of 3 000).
  // A hit ADDS mail the copy here never saved (outside the synced scope, or a reply newer than its stored thread) —
  // `adds: 'unsaved'`: the words say "not saved here", never "older" (verify r1 F2).
  search: Object.freeze({ via: 'query', scope: null, pageSize: SEARCH_PAGE, pagesPerPress: 2, perMin: 6, cost: unitsFor('/messages') + SEARCH_PAGE * unitsFor('/messages/id?format=metadata'), snippet: true, context: 'thread', match: 'tokens', adds: 'unsaved' }),
});

/** THE QUOTA COST of one Gmail API call (units, the vendor's published table — developers.google.com/workspace/gmail/api/
 *  reference/quota, read again 2026-12-07: getProfile 1, history.list 2, threads.list 10, threads.get «40 (120 when format is
 *  full)», messages.get «20 (60 when format is full, raw, or html)», drafts.get the same as messages.get, messages.list 5,
 *  messages.attachments.get 20, drafts.create 10, drafts.send 100, messages.send 100 (R4 compose), drafts.list 5, drafts.delete 10,
 *  watch 100, stop 50, labels.list 1). 主开发 r9715 (lane lg-providers): THE FORMAT IS PRICED — the query is read, never cut off
 *  first; a read naming no format is priced as the vendor's default format, full. One call has one price, whoever asks. PURE. */
function unitsFor(pathq, method = 'GET') {
  const m = String(method || 'GET').toUpperCase();
  const s = String(pathq || ''), qi = s.indexOf('?');
  const pth = qi < 0 ? s : s.slice(0, qi);
  // 主开发 r9869 (a should): the CHEAP price only when EVERY format the query names is metadata or minimal — a format named twice
  // is priced by its dearest value, an unknown one as the vendor's default (full): never under what the vendor charges
  let named = [];
  if (qi >= 0) { try { named = new URLSearchParams(s.slice(qi + 1)).getAll('format'); } catch { named = []; } }
  const cheap = named.length > 0 && named.every((f) => { const v = String(f).toLowerCase(); return v === 'metadata' || v === 'minimal'; });
  if (pth === '/profile') return 1;
  if (pth === '/history') return 2;
  if (pth === '/threads') return 10;
  if (pth.startsWith('/threads/')) return cheap ? 40 : 120;   // threads.get: 120 when its format is full (the default)
  if (pth === '/messages/send') return 100;   // R4 (B-6acc): a composed NEW message (messages.send)
  if (/^\/messages\/[^/]+\/attachments\//.test(pth)) return 20;
  if (pth.startsWith('/messages/')) return cheap ? 20 : 60;   // messages.get: 60 when full (the default), raw or html
  if (pth === '/messages') return 5;
  if (pth === '/drafts/send') return 100;
  if (pth === '/drafts') return m === 'POST' ? 10 : 5;
  if (pth.startsWith('/drafts/')) return m === 'DELETE' ? 10 : cheap ? 20 : 60;   // drafts.get priced as messages.get
  if (pth === '/watch') return 100;
  if (pth === '/stop') return 50;
  if (pth.startsWith('/labels')) return 1;
  return 10;
}
/** The scope a record is REALLY read with: a custom query on a record whose
 *  scope is unset or the default (a pre-scope record, an API write) is the
 *  query scope — the panel and the Edit dialog read THIS, so the health line
 *  never says "Inbox" over a mailbox read by a query. */
function scopeOf(options) {
  const o = options || {};
  const q = String(o.query || '').trim();
  const custom = !!q && q !== 'label:INBOX';
  return !o.scope || o.scope === 'inbox' ? (custom ? 'query' : 'inbox') : o.scope;
}
/** The options as they are APPLIED (the engine's view calls this when an
 *  adapter declares it) — declared keys only, the scope made explicit. */
function effectiveOptions(options) {
  return { ...(options || {}), scope: scopeOf(options) };
}
/** The include query a record's options DESCRIBE (PURE): the mailbox scope
 *  first — `all` / `labels` / `query` as chosen; the DEFAULT scope (`inbox`,
 *  which every record carries once created) yields to a custom query, so a
 *  record from before the scope option (or an API caller that sets only
 *  `query`) keeps its own query. The dialog restores the query's default
 *  when the owner picks Inbox. */
/** U3c unit B's cure (主开发 r11290 M3): THE LABELS FIELD as the sync reads it — split on commas, trimmed, empty names dropped (queryOf's
 *  own split) — and a NAME's key as the sync's query spells it (spaces to «-», quotes and brackets dropped; Gmail matches label names
 *  without regard to case): the run compares names by this key, never by exact text */
function labelNamesOf(options) { return String((options && options.labels) || '').split(',').map((x) => x.trim()).filter(Boolean); }
function labelKey(name) { return String(name).trim().replace(/\s+/g, '-').replace(/["()]/g, '').toLowerCase(); }
function queryOf(options) {
  const o = options || {};
  const q = String(o.query || '').trim();
  const scope = scopeOf(o);
  if (scope === 'all') return 'in:anywhere -in:spam -in:trash';
  if (scope === 'labels') {
    const ls = String(o.labels || '').split(',').map((x) => x.trim()).filter(Boolean).map((x) => x.replace(/\s+/g, '-').replace(/["()]/g, ''));
    return ls.length ? (ls.length === 1 ? `label:${ls[0]}` : `{${ls.map((x) => `label:${x}`).join(' ')}}`) : 'label:INBOX';
  }
  if (scope === 'query') return q || 'label:INBOX';
  return 'label:INBOX';
}

// ── the vendor's message shape → ONE plain-text record ──────────────────
function b64url(data) {
  if (!data) return '';
  try { return Buffer.from(String(data).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf-8'); } catch { return ''; }
}
function header(headers, name) {
  const n = String(name).toLowerCase();
  for (const h of headers || []) if (h && String(h.name || '').toLowerCase() === n) return String(h.value || '');
  return '';
}
/** `Name <addr>` / `addr` / `"Name" <addr>` → {id: addr, name}. */
/** ONE LOOK, BOUNDED (security verify r2, 2026-09-28): the lazy `^(.*?)\s*<([^>]+)>\s*$` re-tried every prefix
 *  for every `<` — a From header of 64 KB of `<` was 1.4 s, 128 KB 5.8 s of the event loop at ingest. The address
 *  is the LAST `<…>` pair (found once); the header is cut at ADDRESS_MAX first (a From over 2 KB is not an address). */
const ADDRESS_MAX = 2048;
function parseAddress(s) {
  const raw = String(s || '').slice(0, ADDRESS_MAX).trim();
  const lt = raw.lastIndexOf('<');
  const gt = lt >= 0 ? raw.indexOf('>', lt + 1) : -1;
  if (lt >= 0 && gt > lt + 1 && !raw.slice(gt + 1).trim()) {
    const addr = raw.slice(lt + 1, gt).trim();
    if (addr && !addr.includes('>')) return { id: addr.toLowerCase(), name: raw.slice(0, lt).trim().replace(/^"|"$/g, '').trim() || addr };
  }
  return { id: raw.toLowerCase(), name: raw };
}
// The read of a mail's formatted part: readHtml below (its bound, its one walk, B-dbe2's addresses and marks).
const STRIP_HTML_MAX = 512 * 1024;
const STRIP_RAW = /^(style|script|title|textarea|noscript|template)\b/i;
const STRIP_BLOCK_CLOSE = /^(p|div|tr|li|h[1-6]|blockquote|pre|table|ul|ol|section|article|header|footer)$/i;
// B-dbe2 (主开发 r8797 / r8909 — the owner's QR code of 2026-12-03, a confirmation mail whose «Scan the QR code below» read as a
// blank to an agent): what the text form KEEPS beside the words. Each link's address after its words; a MARK where each picture
// stood (its alt words and where to reach it: a part of the mail by its attachment id, a remote picture by its address, a picture
// carried inside the HTML as a derived attachment `inline:K`). Nothing is fetched because a mail arrived: an address is only
// printed. Bounded: the same one walk, each tag's attributes read once inside that tag.
const LINK_ADDRESS_MAX = 200;
const PICTURE_MARK_MAX = 50;
const ADDRESS_SHOWN_MAX = 2048;
const ALT_MAX = 200;
const INLINE_OFFER_MAX = 20;
const INLINE_BYTES_MAX = 5 * 1024 * 1024;
const INLINE_TYPES = Object.freeze({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' });
const SHOWN_SCHEME = /^(https?|mailto|tel):/i;
/** The six entities the text decodes, in the text's own order. */
function decodeEntities(t) {
  return String(t).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}
const wsCode = (c) => c === 32 || c === 9 || c === 10 || c === 13 || c === 12;
/** A tag's attributes, read ONCE left to right inside the tag (never past its `>`): the first value of each name asked for. */
function attrsOf(inner, names) {
  const out = {};
  const n = inner.length;
  let i = 0;
  while (i < n && !wsCode(inner.charCodeAt(i)) && inner[i] !== '/') i++;   // the tag's own name
  while (i < n) {
    while (i < n && (wsCode(inner.charCodeAt(i)) || inner[i] === '/')) i++;
    const s0 = i;
    while (i < n && !wsCode(inner.charCodeAt(i)) && inner[i] !== '/' && inner[i] !== '=') i++;
    if (i === s0) { i++; continue; }   // a stray «=»
    const name = inner.slice(s0, i).toLowerCase();
    while (i < n && wsCode(inner.charCodeAt(i))) i++;
    let value = null;
    if (inner[i] === '=') {
      i++;
      while (i < n && wsCode(inner.charCodeAt(i))) i++;
      const q = inner[i];
      if (q === '"' || q === "'") { const e = inner.indexOf(q, i + 1); const end = e < 0 ? n : e; value = inner.slice(i + 1, end); i = end + 1; } else { const v0 = i; while (i < n && !wsCode(inner.charCodeAt(i))) i++; value = inner.slice(v0, i); }
    }
    if (value !== null && names.includes(name) && !(name in out)) out[name] = value;
  }
  return out;
}
/** An address as the text prints it — another party's text, riding the record's text through the one belt like the words around
 *  it: entities decoded once, tabs and line breaks out, only http(s) / mailto / tel, and every character a reader could take for
 *  something else (< > " ` spaces, control characters) percent-encoded. null = not printed; {long: n} = too long to print. */
function addressShown(raw) {
  const a = decodeEntities(raw == null ? '' : raw).replace(/[\t\n\r]/g, '').trim();
  if (!a || !SHOWN_SCHEME.test(a)) return null;
  const t = a.replace(/[<>"`\s\u0000-\u001f\u007f]/g, (c) => encodeURIComponent(c));   // UTF-8 escapes: a wide space is %E3%80%80, never «%3000»
  return t.length > ADDRESS_SHOWN_MAX ? { long: t.length } : { text: t };
}
/** A picture's alt words: decoded, folded to one line, no brackets (the mark's own), at most ALT_MAX (never half a pair). */
function altOf(raw) {
  let t = decodeEntities(raw == null ? '' : raw).replace(/\s+/g, ' ').replace(/\[/g, '(').replace(/\]/g, ')').trim();
  if (t.length > ALT_MAX) { let n = ALT_MAX; const c = t.charCodeAt(n - 1); if (c >= 0xd800 && c <= 0xdbff) n--; t = t.slice(0, n) + '…'; }
  return t;
}
/** Where a tag ends (主开发 r8926 (4)): the first `>` OUTSIDE a quoted attribute value, in ONE pass — a value's closing quote is
 *  looked for once, from its opening. A value whose quote never closes ends the tag at the first `>` after it (the old rule), so an
 *  unbalanced quote never makes the rest of the mail one tag. -1: no end. */
function tagEnd(s, from) {
  const n = s.length;
  let i = from;
  while (i < n) {
    const c = s.charCodeAt(i);
    if (c === 62) return i;
    if (c !== 61) { i++; continue; }   // not «=»: no value opens here
    let j = i + 1;
    while (j < n && wsCode(s.charCodeAt(j))) j++;
    const q = s[j];
    if (q !== '"' && q !== "'") { i = j; continue; }
    const e = s.indexOf(q, j + 1);
    if (e < 0) return s.indexOf('>', j + 1);
    i = e + 1;
  }
  return -1;
}
/** A cid address's key, as walkParts' Content-ID is matched: %-escapes decoded, angle brackets off, lower case. */
function cidKey(v) {
  let t = String(v == null ? '' : v).trim();
  try { t = decodeURIComponent(t); } catch {}
  return t.replace(/^<|>$/g, '').trim().toLowerCase();
}
/** A data address's picture, COUNTED, never decoded here: its type, its bytes, and whether it is offered (a picture type, base64,
 *  1 byte to INLINE_BYTES_MAX). */
function dataPicture(src) {
  const m = /^data:([a-z0-9.+-]{1,64}\/[a-z0-9.+-]{1,64})((?:;[^,;]{0,100}){0,4}),/i.exec(src.slice(0, 600));
  if (!m) return { mime: null };
  const mime = m[1].toLowerCase(), ext = INLINE_TYPES[mime];
  if (!ext || !/;base64/i.test(m[2])) return { mime };
  const b64 = src.slice(m[0].length).replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(b64) || b64.length % 4 === 1) return { mime };
  const bytes = Math.floor((b64.length * 3) / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0);
  return bytes >= 1 && bytes <= INLINE_BYTES_MAX ? { mime, ext, bytes, offered: true } : { mime };
}
/** THE READ of a mail's formatted part (no text/plain part ⇒ the record's `text`, an agent's read). ONE WALK, BOUNDED
 *  (security verify r2, 2026-09-28): the regex chain before it (`<[^>]+>`, `<style[\s\S]*?<\/style>`) re-scanned to the end for
 *  every `<` with no `>` / every `<style` with no closer — 64 KB of `<` was 1.2 s and 128 KB 4.7 s of the server's event loop AT
 *  INGEST, with no cap at all on the part (Gmail hands over megabytes). Now: the input is cut at STRIP_HTML_MAX (the record's
 *  text is bounded to MAX_TEXT after it anyway), a tag's `>` and a raw-text element's closer are each looked for ONCE (none ⇒ the
 *  rest is text / dropped, never re-walked). B-dbe2: a link's address and a picture's mark are held aside while the words are
 *  walked and put in after the words' own decoding and folding (an address is never decoded twice). A tag the CUT left unfinished
 *  is dropped, never printed, and the text says what was not read. `keep`: the fetch's own walk keeps each inline picture's data.
 *  Returns {text, pictures (each mark, in order), picturesOver, inline (the derived rows), cut}. */
function readHtml(html, { cids = null, keep = false, room = INLINE_OFFER_MAX, max = STRIP_HTML_MAX, bare = false } = {}) {   // bare: the release-2.369.430 walk (no link or picture rule, a tag's end at its first «>», no notes) — the old text a record may hold
  const whole = String(html || '');
  const cut = whole.length > STRIP_HTML_MAX;
  const s = whole.slice(0, STRIP_HTML_MAX).replace(/\u0000/g, '');
  const pieces = [];
  const put = (t) => { pieces.push(t); return ` \u0000${pieces.length - 1}\u0000 `; };
  const pictures = [], inline = [];
  let out = '', i = 0, link = null, links = 0, linksOver = 0, pics = 0, picsOver = 0, k = 0, offered = 0;
  const closeLink = () => {
    if (!link) return;
    const words = decodeEntities(out.slice(link.at).replace(/\u0000\d+\u0000/g, 'x')).replace(/\s+/g, ' ').trim();
    const a = addressShown(link.href);
    link = null;
    if (!a) return;
    if (links >= LINK_ADDRESS_MAX) { linksOver++; return; }
    links++;
    if (a.long) { out += put(`(a link address of ${a.long} characters, not shown)`); return; }
    if (words === a.text || words === a.text.replace(/^(mailto|tel):/i, '')) return;   // the words ARE the address: printed once
    out += put(words ? `(${a.text})` : a.text);
  };
  const pictureOf = (at) => {
    const src = decodeEntities(at.src == null ? '' : at.src).trim();
    const data = /^data:/i.test(src);
    if (data) k++;   // every picture carried inside, in the walk's order (the fetch walks the same way)
    if (pics >= PICTURE_MARK_MAX) { picsOver++; return ' '; }
    pics++;
    let where = null;
    if (data) {
      const d = dataPicture(src);
      if (d.offered && offered < Math.min(INLINE_OFFER_MAX, room)) {   // r8926 (3): never a row the record's bound would cut (its id would answer not-found)
        offered++;
        const name = `image-${k}.${d.ext}`;
        inline.push({ k, id: `inline:${k}`, name, mime: d.mime, bytes: d.bytes, ...(keep ? { src } : {}) });
        where = `attachment ${name}, id inline:${k}`;
      } else where = `carried inside the mail${d.mime ? ` (${d.mime})` : ''}, not offered`;
    } else if (/^cid:/i.test(src)) {
      const c = cids && typeof cids.get === 'function' ? cids.get(cidKey(src.slice(4))) : null;
      where = c ? `attachment ${c.name}, id ${c.id}` : 'a part this mail does not carry';
    } else {
      const a = addressShown(src);
      if (a && a.long) where = `an address of ${a.long} characters, not shown`;
      else if (a && /^https?:/i.test(a.text)) where = a.text;
    }
    const alt = altOf(at.alt);
    const mark = `[image${alt ? `: ${alt}` : ''}${where ? ` — ${where}` : ''}]`;
    pictures.push(mark);
    return put(mark);
  };
  while (i < s.length) {
    const lt = s.indexOf('<', i);
    if (lt < 0) { out += s.slice(i); break; }
    out += s.slice(i, lt);
    // a comment / a declaration: to its end, once
    if (s.startsWith('<!--', lt)) { const e = s.indexOf('-->', lt + 4); i = e < 0 ? s.length : e + 3; out += ' '; continue; }
    if (s[lt + 1] === '!' || s[lt + 1] === '?') { const e = s.indexOf('>', lt + 2); i = e < 0 ? s.length : e + 1; out += ' '; continue; }
    const gt = bare ? s.indexOf('>', lt + 1) : tagEnd(s, lt + 1);
    if (gt < 0) { if (!cut || bare) out += s.slice(lt); break; }   // an unfinished tag: the rest is words (a browser's rule) — unless the CUT made it
    const inner = s.slice(lt + 1, gt);
    const nm = /^\/?([A-Za-z][A-Za-z0-9-]*)/.exec(inner);
    const name = nm ? nm[1].toLowerCase() : '';
    const closing = inner[0] === '/';
    if (!closing && STRIP_RAW.test(name)) {
      // raw text to the closer, found once; none ⇒ the rest is the element's (dropped)
      const close = s.toLowerCase().indexOf(`</${name}`, gt + 1);
      if (close < 0) { i = s.length; out += ' '; break; }
      const end = s.indexOf('>', close);
      i = end < 0 ? s.length : end + 1;
      out += ' ';
      continue;
    }
    if (name === 'a' && !bare) { closeLink(); out += ' '; if (!closing) link = { href: attrsOf(inner, ['href']).href, at: out.length }; i = gt + 1; continue; }
    if (name === 'img' && !closing && !bare) {
      const at = attrsOf(inner, ['src', 'alt', 'width', 'height']);
      const pixel = at.width != null && at.height != null && parseFloat(at.width) <= 2 && parseFloat(at.height) <= 2;   // a tracking pixel: no mark
      out += pixel ? ' ' : pictureOf(at);
      i = gt + 1;
      continue;
    }
    if (name === 'br' || (closing && STRIP_BLOCK_CLOSE.test(name))) out += '\n'; else out += ' ';
    i = gt + 1;
  }
  closeLink();
  let text = decodeEntities(out)
    .replace(/[ \t]+/g, ' ').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
    .replace(/\u0000(\d+)\u0000/g, (m0, n0) => pieces[Number(n0)] || '');
  const notes = [];
  if (linksOver) notes.push(`(${linksOver} more link address${linksOver === 1 ? '' : 'es'} not shown)`);
  if (picsOver) notes.push(`(${picsOver} more picture${picsOver === 1 ? '' : 's'} not shown)`);
  if (cut) notes.push(`(the rest of the formatted mail, past its first ${STRIP_HTML_MAX / 1024} KB, was not read)`);
  if (notes.length && !bare) {
    const tail = notes.join('\n');
    if (text.length + tail.length + 2 > max) text = text.slice(0, Math.max(0, max - tail.length - 2));   // the text, notes and all, stays within its bound
    text = (text ? `${text}\n\n` : '') + tail;
  } else if (text.length > max) text = text.slice(0, max);
  return { text, pictures, picturesOver: picsOver, inline, cut };
}
/** A plain part with the formatted part's pictures after it, in one block — the plain part cut before the block when both would
 *  pass the record's MAX_TEXT, and saying so (r8926 (5)). */
function plainWithPictures(plain, read) {
  const block = `Pictures in the formatted mail:\n${read.pictures.join('\n')}${read.picturesOver ? `\n(${read.picturesOver} more picture${read.picturesOver === 1 ? '' : 's'} not shown)` : ''}`;
  const fits = MAX_TEXT - block.length - 2;
  return `${plain.length > fits ? `${plain.slice(0, Math.max(0, fits - 80))}\n(the plain part is cut here: the pictures of the formatted mail follow)` : plain}\n\n${block}`;
}
/** B-dbe2 THE KEPT BODY (主开发 r9001 / r9003): a record whose text is the OLD kind — stored before this release's ingest, which
 *  marks a record raw.textForm 2 when its text is readHtml's (or it has no formatted part) — and that has a formatted part (a body
 *  row). r9873 U0: a mail whose formatted part the vendor served by attachment id is marked 1 (its text the snippet) or not at all
 *  (its text the plain part): owed too. PURE. */
/** r9873 U1 (M1): THE OLD KIND WITH NO BODY ROW — a record stored before the body rows (before 2.369.197), or one whose mail has no
 *  formatted part: not marked 2, no body row, a vendor id. A formatted part the older mails' run kept for it sits in the cache under
 *  the engine's reserved name with the plain-or-html fact beside it; without one, its read is today's (nothing said). PURE. */
function keptTextMaybe(rec) {
  return !!rec && !!rec.vendorId && !(rec.raw && rec.raw.textForm === 2) && !(Array.isArray(rec.attachments) && rec.attachments.some((a) => a && a.role === 'body'));
}
function keptTextNeeded(rec) {
  return !!rec && !(rec.raw && rec.raw.textForm === 2) && Array.isArray(rec.attachments) && rec.attachments.some((a) => a && a.role === 'body');
}
/** THE KEPT BODY's TEXT for such a record (PURE): its text as this release's ingest writes it, derived from the kept formatted part,
 *  with the picture rows it derives (role inline). A record whose stored text was the stripped HTML (it equals the old walk's) gets
 *  readHtml's; one whose text was its plain part keeps it and gains the pictures' block. Its own Content-ID rows name its parts. */
function textFromBody(html, rec, fact = null) {
  const stored = String((rec && rec.text) || '');
  const atts = Array.isArray(rec && rec.attachments) ? rec.attachments : [];
  const cids = new Map();
  for (const a of atts) if (a && a.cid && a.role !== 'body') cids.set(cidKey(a.cid), { id: a.id, name: a.name || 'image' });
  // r10010 (2) NO FACT, NO GUESS: a mail with no body row is read from its kept part only by the fact kept beside it — with none, or one
  // outside plain/html, its read is today's (the stored text, nothing derived), never a compare of texts
  if (keptTextMaybe(rec) && fact !== 'plain' && fact !== 'html') return { text: stored, rows: [] };
  const read = readHtml(html, { cids, room: Math.max(0, MAX_ATTACHMENTS - atts.length), max: MAX_TEXT });
  // r10010 (5): the bare walk (the old ingest's text, for the compare) only when no fact decides — never a second 2 MiB parse
  const wasHtmlByCompare = () => { const old = readHtml(html, { bare: true, max: MAX_TEXT }).text; return (rec && rec.raw && rec.raw.textForm === 1) || stored === old || (stored.length > 0 && old.startsWith(stored)); };   // r9873 U0: the snippet that stood in for it is replaced
  // r9873 U1 (L1): the plain-or-html fact written beside a kept part decides, never a compare — the old ingest's own choice re-made
  // on the vendor's parts (a non-empty plain part carried inline: the text WAS it; else the formatted part's words or the snippet)
  const fromHtml = fact === 'html' ? true : fact === 'plain' ? false : wasHtmlByCompare();
  const text = fromHtml ? read.text : (read.pictures.length || read.picturesOver ? plainWithPictures(stored, read) : stored);
  return { text, rows: read.inline.map((x) => ({ id: x.id, name: x.name, bytes: x.bytes, mime: x.mime, role: 'inline' })) };
}
/** The words of an HTML-only mail (readHtml's text). */
function stripHtml(html) {
  return readHtml(html).text;
}
/** The K-th picture carried inside a mail's formatted part, decoded — the fetch of a derived row `inline:K` (the same walk as the
 *  ingest's, so K names the same picture); null when that mail carries no such picture, or it is not offered. */
function inlinePicture(html, k) {
  const x = readHtml(html, { keep: true }).inline.find((e) => e.k === k);
  if (!x || !x.src) return null;
  const data = Buffer.from(x.src.slice(x.src.indexOf(',') + 1).replace(/\s+/g, ''), 'base64');
  return data.length === x.bytes ? { data, mime: x.mime, name: x.name } : null;
}
/** Walk the MIME tree ONCE: the first text/plain body, the first text/html
 *  body, and every part that carries a filename (an attachment). */
/** A part's Content-ID without its angle brackets (a `cid:` picture's name), or null. */
function contentIdOf(p) {
  const v = header(p && p.headers, 'Content-ID') || header(p && p.headers, 'X-Attachment-Id');
  const id = String(v || '').trim().replace(/^<|>$/g, '').trim();
  return id && id.length <= 256 ? id : null;
}
/** The formatted body's attachment name (never shown — the window draws the frame, an agent never sees it). */
const BODY_NAME = 'message.html';
function walkParts(payload) {
  // lane channel-rich (D2): the first text/html part is KEPT — as the record's `role: 'body'` attachment
  // (`htmlPart`), its bytes handed to the adapter's ingest hold — and every picture carries its Content-ID
  const out = { plain: null, html: null, htmlPart: null, attachments: [] };
  const visit = (p) => {
    if (!p || typeof p !== 'object') return;
    const mime = String(p.mimeType || '').toLowerCase();
    const body = p.body || {};
    const cid = contentIdOf(p);
    // 2026-09-26: an attachment's id is `part:<partId>` — short and stable
    // (a Gmail attachmentId runs past the record's 256-char bound, and it
    // is re-minted per fetch); `fetchAttachment` finds the part again. An
    // INLINE image with no filename (a `cid:` picture) is an attachment too.
    if (p.filename) {
      out.attachments.push({ id: p.partId != null && p.partId !== '' ? `part:${p.partId}` : String(body.attachmentId || p.filename), name: String(p.filename), bytes: Number.isFinite(Number(body.size)) ? Number(body.size) : null, mime: mime || null, ...(cid ? { cid } : {}) });
    } else if (mime.startsWith('image/') && (body.attachmentId || body.data) && p.partId != null && p.partId !== '') {
      out.attachments.push({ id: `part:${p.partId}`, name: 'image', bytes: Number.isFinite(Number(body.size)) ? Number(body.size) : null, mime, ...(cid ? { cid } : {}) });
    } else if (mime === 'text/plain' && out.plain === null && body.data) out.plain = b64url(body.data);
    else if (mime === 'text/html' && out.htmlPart === null && (body.data || body.attachmentId) && ((p.partId != null && p.partId !== '') || p === payload)) {
      // a single-part HTML mail's body IS the root payload (Gmail's root partId is "") — named `part:root`
      if (body.data) out.html = b64url(body.data);
      out.htmlPart = { id: p.partId != null && p.partId !== '' ? `part:${p.partId}` : 'part:root', name: BODY_NAME, bytes: Number.isFinite(Number(body.size)) ? Number(body.size) : null, mime: 'text/html', role: 'body' };
    } else if (mime === 'text/html' && out.html === null && body.data) out.html = b64url(body.data);
    for (const c of p.parts || []) visit(c);
  };
  visit(payload);
  return out;
}
/** ONE vendor message → ONE ChannelRecord. `selfEmail` is the authorizing
 *  user's address (from `users.getProfile`). */
function toRecord(adapterId, convId, m, { selfEmail = null, onBody = null, threadSubject = null } = {}) {
  const headers = (m.payload && m.payload.headers) || [];
  const from = parseAddress(header(headers, 'From'));
  const parts = walkParts(m.payload);
  // D2: the formatted body FIRST among the attachments (the record's 64-attachment bound never cuts it), its
  // bytes handed to the adapter's hold (the engine keeps them the moment the record is durable)
  if (parts.htmlPart) {
    parts.attachments.unshift(parts.htmlPart);
    if (parts.html && typeof onBody === 'function') { try { onBody(String(m.id || ''), parts.htmlPart.id, parts.html); } catch {} }
  }
  // B-dbe2: the formatted part READ (its links' addresses, a mark where each picture stood) with the mail's own parts named by their
  // Content-ID; a mail with a plain part keeps it as written, and the pictures its formatted part holds follow it in one block (a
  // plain part never carries a picture). A picture carried inside the HTML is a DERIVED row (`inline:K`, role 'inline'): fetched
  // only when asked (never by itself), decoded from that message's formatted part on that ask
  const cids = new Map();
  for (const a of parts.attachments) if (a && a.cid && a.role !== 'body') cids.set(cidKey(a.cid), { id: a.id, name: a.name || 'image' });
  const plain = parts.plain && parts.plain.trim() ? parts.plain.trim() : null;
  // r8926 (3): the derived rows only where the record's attachment bound keeps them (the body and every real file first); the text's
  // notes and the pictures' block inside the record's MAX_TEXT (a long plain part is cut before them, and says so)
  const read = parts.html ? readHtml(parts.html, { cids, room: Math.max(0, MAX_ATTACHMENTS - parts.attachments.length), max: MAX_TEXT }) : null;
  let text = plain || (read ? read.text : String(m.snippet || ''));
  if (plain && read && (read.pictures.length || read.picturesOver)) {
    text = plainWithPictures(plain, read);
  }
  for (const x of read ? read.inline : []) parts.attachments.push({ id: x.id, name: x.name, bytes: x.bytes, mime: x.mime, role: 'inline' });
  // 主开发 r9873 U0 (M8): THE MARK SAYS WHERE THE TEXT CAME FROM — 2: readHtml's read of the formatted part, or a mail with none (its
  // text is whole); 1: the vendor's snippet standing in for a formatted part the vendor serves by attachment id (never read here: no
  // vendor call because a mail arrived) — owed as the old kind, and its kept body's read REPLACES it; no mark: the sender's plain part
  // beside such a part — owed, its kept body's read keeps it and adds the pictures' block after it
  const unreadHtml = !!parts.htmlPart && parts.html == null;
  const textForm = !unreadHtml ? 2 : plain ? null : 1;
  const subject = header(headers, 'Subject') || null;
  // lane gmail-draft-not-a-message (fb-9aa1d3bd1e): THE KIND IS READ OFF THE LABELS — a message Gmail labels DRAFT is the
  // account's unsent draft, never a message of the thread (in the Trash / Spam: `draftState: 'trashed'`)
  const labels = Array.isArray(m.labelIds) ? m.labelIds : [];
  const draft = labels.includes('DRAFT');
  return makeRecord({
    adapterId, convId,
    vendorId: String(m.id || ''),
    at: Number(m.internalDate) || 0,
    ...(draft ? { kind: 'draft', draftState: draftStateOf(labels) } : {}),
    // lane channel-reply-real (verify r3): the SENT label is the self witness — the owner's reply from a send-as ALIAS
    // (From ≠ the account address) is still the owner's, never a peer's answer (FO.selfRead skips it before any rule)
    author: { id: from.id, name: from.name, isSelf: sentLabel(m) === true || (!!selfEmail && from.id === String(selfEmail).toLowerCase() && sentLabel(m) !== false), isBot: false },
    text,
    mentions: [],
    attachments: parts.attachments,
    replyTo: null,          // In-Reply-To names a Message-ID header, not a vendor id; the thread is the link
    threadKey: String(m.threadId || convId),
    raw: { subject, labelIds: Array.isArray(m.labelIds) ? m.labelIds.slice(0, 20) : [], messageId: header(headers, 'Message-ID') || null, to: header(headers, 'To') || null, ...(textForm ? { textForm } : {}) },   // B-dbe2 r9003: this text is readHtml's (addresses, marks) — a record without it is the old kind
    blocks: Blocks.emailToBlocks(text, { subject, attachments: parts.attachments }),
    // lane message-facts (B-f066): the envelope — To / Cc / Bcc (own sent mail) / Reply-To / Sender / List-Id /
    // Delivered-To / Subject / Importance / Automated — from the headers `format=full` already carries (`raw.to` stays)
    facts: factsFromHeaders(headers, { selfEmail, threadSubject, sent: sentLabel(m) }),
  });
}

// ── a message's FACTS from its headers (lane message-facts, B-f066 — design 007 "Gmail now"; PURE) ─────────
/** RFC 2047 encoded-words left in a display name (`=?UTF-8?B?…?=`, `=?ISO-8859-1?Q?…?=`) decoded — Gmail's API hands
 *  most names decoded, a malformed or an unusual charset one is not. Whitespace between two encoded-words is dropped
 *  (§6.2); an unknown charset or a broken word stays as written. ONE pass, bounded quantifiers (linear). */
const ENC_WORD_RE = /=\?([A-Za-z0-9_.:-]{1,40})(?:\*[A-Za-z-]{1,20})?\?([BbQq])\?([^?\s]{0,1000})\?=/g;
function decodeWords(v) {
  const s = String(v == null ? '' : v);
  if (!s.includes('=?')) return s;
  return s.replace(/(\?=)[ \t]+(?==\?)/g, '$1').replace(ENC_WORD_RE, (m, cs, enc, txt) => {
    try {
      const bytes = /b/i.test(enc) ? Buffer.from(txt, 'base64') : Buffer.from(txt.replace(/_/g, ' ').replace(/=([0-9A-Fa-f]{2})/g, (x, h) => String.fromCharCode(parseInt(h, 16))), 'latin1');
      return new TextDecoder(cs.toLowerCase(), { fatal: false }).decode(bytes);
    } catch { return m; }
  });
}
/** An address header as PARTIES (`addressList` + `addressParts` — never the last `<` of a comment): each `{id: the
 *  address, lower-cased, name: the decoded display words, self}`; `null` = no header; a header over ADDRESS_LIST_MAX is
 *  the fact with no parties and `cut: true` ("too long to list") — refused, never a parse of a megabyte. */
function partiesOfHeader(v, self) {
  if (!v) return null;
  const list = addressList(v);
  if (list === null) return { v: [], cut: true };
  const v2 = [];
  for (const item of list) {
    const { addr, words } = addressParts(item);
    if (!addr) continue;
    const id = addr.toLowerCase();
    v2.push({ id, name: decodeWords(words) || id, ...(self && id === self ? { self: true } : {}) });
  }
  return v2.length ? { v: v2 } : null;
}
const IMPORTANCE = Object.freeze({ high: 'high', low: 'low', urgent: 'urgent', 'non-urgent': 'low' });
/** Importance / Priority / X-Priority → low | high | urgent (normal ⇒ none). */
function importanceOf(headers) {
  const imp = IMPORTANCE[header(headers, 'Importance').trim().toLowerCase()];
  if (imp) return imp;
  const pri = header(headers, 'Priority').trim().toLowerCase();
  if (pri === 'urgent') return 'urgent';
  if (pri === 'non-urgent') return 'low';
  const x = /^\s*([1-5])\b/.exec(header(headers, 'X-Priority').slice(0, 64));
  if (x) return x[1] === '1' || x[1] === '2' ? 'high' : x[1] === '4' || x[1] === '5' ? 'low' : null;
  return null;
}
/** Auto-Submitted / Precedence → auto-reply | bulk | notification (a person's own mail ⇒ none). */
function automatedOf(headers) {
  const a = header(headers, 'Auto-Submitted').trim().toLowerCase().slice(0, 64);
  if (a.startsWith('auto-replied')) return 'auto-reply';
  if (a.startsWith('auto-generated') || a.startsWith('auto-notified')) return 'notification';
  const p = header(headers, 'Precedence').trim().toLowerCase().slice(0, 64);
  if (p === 'auto_reply') return 'auto-reply';
  if (p === 'bulk' || p === 'list' || p === 'junk') return 'bulk';
  return null;
}
/**
 * THE FACTS OF ONE MAIL from its headers (PURE): `to`, `cc`, `bcc` (ONLY on mail the account itself sent — From is the
 * account), `reply-to`, `sender` (when it is not From: "sent by … for …"), `list` (List-Id's id), `delivered-to` (when it
 * is not the account's own address — an alias), `subject` (when it differs from the thread's, `threadSubject`; Re: /
 * Fwd: prefixes do not count), `importance`, `automated`. `self: true` marks the account's own address. Every string is
 * judged again by `validateFacts` (the record's door) — this reads, it does not trust.
 */
function factsFromHeaders(headers, { selfEmail = null, threadSubject = null, sent = null } = {}) {
  const h = Array.isArray(headers) ? headers : [];
  const self = selfEmail ? String(selfEmail).toLowerCase() : null;
  const out = [];
  const from = partiesOfHeader(header(h, 'From'), self);
  const fromId = from && from.v && from.v[0] ? from.v[0].id : null;
  // verify r1 F2: From is a STRANGER's word — inbound mail that spoofs From = the account carried its own Bcc header onto
  // the window and the agent's read. Our own sent mail is the mail Gmail labels SENT (`sent`: the message's labels, both
  // reads carry them); From = the account decides alone only when the labels are unknown (`sent` null)
  const ours = !!self && fromId === self && sent !== false;
  for (const [k, name] of [['to', 'To'], ['cc', 'Cc'], ['bcc', 'Bcc'], ['reply-to', 'Reply-To']]) {
    if (k === 'bcc' && !ours) continue;
    const p = partiesOfHeader(header(h, name), self);
    if (p) out.push({ k, ...p });
  }
  const sender = partiesOfHeader(header(h, 'Sender'), self);
  if (sender && sender.v && sender.v[0] && sender.v[0].id !== fromId) out.push({ k: 'sender', v: sender.v[0] });
  const lid = header(h, 'List-Id').slice(0, ADDRESS_MAX).trim();
  if (lid) { const m = /<([^<>]{1,255})>/.exec(lid); out.push({ k: 'list', v: (m ? m[1] : lid).trim() }); }
  const dto = partiesOfHeader(header(h, 'Delivered-To'), self);
  if (dto && dto.v && dto.v[0] && !dto.v[0].self) out.push({ k: 'delivered-to', v: dto.v[0] });
  const subject = header(h, 'Subject');
  const same = (x) => String(x).replace(/^(?:\s*(?:re|fwd?|aw|sv|wg|回复|答复|转发)\s*[:：])+/i, '').replace(/\s+/g, ' ').trim().toLowerCase();   // "RE: plan" is the thread "Plan"
  if (subject && threadSubject && same(subject) !== same(threadSubject)) out.push({ k: 'subject', v: subject });
  const imp = importanceOf(h);
  if (imp) out.push({ k: 'importance', v: imp });
  const auto = automatedOf(h);
  if (auto) out.push({ k: 'automated', v: auto });
  return out;
}
/** verify r1 F2: Gmail's SENT label of a message — true / false, null when the message carries no label list. */
const sentLabel = (m) => (m && Array.isArray(m.labelIds) ? m.labelIds.includes('SENT') : null);
/** lane gmail-anchor-churn (B-3081) — THE ANCHOR RULE (PURE): an anchor is a message the vendor will KEEP. A DRAFT's id is
 *  replaced on every save and when it is sent; a message in the TRASH is expunged later — neither is ever an anchor. */
const TRANSIENT_LABELS = Object.freeze(['DRAFT', 'TRASH']);
const transientMessage = (m) => !!m && Array.isArray(m.labelIds) && m.labelIds.some((l) => TRANSIENT_LABELS.includes(l));
/** A thread's anchor from its messages (oldest first): the newest one that is not transient; none ⇒ `keep` (the previous
 *  anchor, or null) — a thread holding only drafts never anchors on one. */
function anchorOf(msgs, keep = null) {
  const list = Array.isArray(msgs) ? msgs : [];
  for (let i = list.length - 1; i >= 0; i--) if (list[i] && list[i].id && !transientMessage(list[i])) return String(list[i].id);
  return keep == null ? null : String(keep);
}
/** lane gmail-draft-not-a-message: a thread's LAST MAIL instant — the newest message that is not the account's draft (a
 *  draft saved last week dated the row as new mail); null when the thread holds only drafts. */
const lastMailAt = (msgs) => (Array.isArray(msgs) ? msgs : []).reduce((a, m) => (m && !(Array.isArray(m.labelIds) && m.labelIds.includes('DRAFT')) ? Math.max(a, Number(m.internalDate) || 0) : a), 0) || null;
// B-5ab4 unit 3, C2 (主开发 r9356 fork 2): the all-mail walk files a thread under when it BEGAN — its earliest message that is not a draft
const firstMailAt = (msgs) => (Array.isArray(msgs) ? msgs : []).reduce((a, m) => { const d = m && !(Array.isArray(m.labelIds) && m.labelIds.includes('DRAFT')) ? Number(m.internalDate) || 0 : 0; return d > 0 && (a === 0 || d < a) ? d : a; }, 0) || null;
/** A `history.list` messagesAdded[].message that is NEWS for its thread: not transient (a draft saved in the mail app is
 *  no new mail — the reply, once sent, arrives as its own add). Unknown labels are news (read, as before). */
const addIsNews = (m) => !!(m && m.threadId) && !transientMessage(m);
/** An add Gmail DELIVERED (INBOX) or the account SENT — the only mention that reads a HELD thread. */
const addDelivered = (m) => !!m && Array.isArray(m.labelIds) && (m.labelIds.includes('INBOX') || m.labelIds.includes('SENT'));
/** The headers a stored thread's facts are read from (`factsOf` — one `format=metadata` read). */
const FACT_HEADERS = Object.freeze(['Subject', 'From', 'To', 'Cc', 'Bcc', 'Reply-To', 'Sender', 'List-Id', 'Delivered-To', 'Importance', 'Priority', 'X-Priority', 'Auto-Submitted', 'Precedence']);
/** §25: the render tree of a record stored BEFORE this layer (read time —
 *  the store is never rewritten): the same mail rung over its `text`. */
/** A STORED RECORD'S VENDOR FACTS, by name (lane dc-channels-blocks, C5): the mail's subject (the `subject` filter
 *  rule — the engine and the matcher read `raw.subject` themselves before). */
function rawFacts(record) {
  const raw = (record && record.raw) || {};
  return { subject: raw.subject };
}
function blocksOf(record) {
  const r = record || {};
  return Blocks.emailToBlocks(String(r.text || ''), { subject: (r.raw && r.raw.subject) || null, attachments: r.attachments });
}

// ── the outbound message (P4): RFC 5322 text, threading headers ─────────
/** A header value: ASCII as-is, else RFC 2047 encoded-word (UTF-8, base64). */
function encodeHeader(s) {
  const v = String(s == null ? '' : s).replace(/[\r\n]+/g, ' ');
  return /^[\x20-\x7e]*$/.test(v) ? v : `=?UTF-8?B?${Buffer.from(v, 'utf-8').toString('base64')}?=`;
}
/**
 * THE MIME the draft carries: text/plain, base64, CRLF; From/To/Cc/Subject and
 * the two threading headers when the anchor has a Message-ID. PURE.
 */
function buildMime({ from = null, to, cc = null, subject = '', inReplyTo = null, references = null, messageId = null, text = '', extraHeaders = null, attachments = null } = {}) {
  const lines = [];
  if (from) lines.push(`From: ${encodeHeader(from)}`);
  lines.push(`To: ${encodeAddressHeader(to)}`);
  if (cc) lines.push(`Cc: ${encodeAddressHeader(cc)}`);
  lines.push(`Subject: ${encodeHeader(subject)}`);
  if (messageId) lines.push(`Message-ID: ${String(messageId).replace(/[\r\n]+/g, '')}`);
  // extra headers (R4 verify: `X-VibeSpace-Proposal`) — names and values
  // stripped of CR/LF so nothing can inject a second header
  for (const [k, v] of Object.entries(extraHeaders && typeof extraHeaders === 'object' ? extraHeaders : {})) if (/^X-[A-Za-z0-9-]+$/.test(k) && v != null) lines.push(`${k}: ${String(v).replace(/[\r\n]+/g, ' ').slice(0, 200)}`);
  if (inReplyTo) lines.push(`In-Reply-To: ${String(inReplyTo).replace(/[\r\n]+/g, ' ')}`);
  if (references) lines.push(`References: ${String(references).replace(/[\r\n]+/g, ' ')}`);
  const b64 = (buf) => buf.toString('base64').replace(/(.{76})/g, '$1\r\n');
  const body = b64(Buffer.from(String(text == null ? '' : text), 'utf-8'));
  const files = Array.isArray(attachments) ? attachments.filter((a) => a && Buffer.isBuffer(a.data)) : [];
  if (!files.length) {
    lines.push('MIME-Version: 1.0', 'Content-Type: text/plain; charset="UTF-8"', 'Content-Transfer-Encoding: base64', '');
    lines.push(body);
    return lines.join('\r\n');
  }
  // design 005 §2.B (B-fd1f): multipart/mixed — the text part as above, then one part per file: the SNIFFED type, an
  // attachment disposition with an ASCII fallback name and the RFC 2231 `filename*` (continued in ≤ 60-character pieces,
  // so no line passes RFC 5322's 998), base64 in 76-column lines. No header value carries a control character; the
  // boundary holds `_`, which a base64 line never does.
  const boundary = `=_vs_${files.map((f) => String(f.sha256 || '').replace(/[^0-9a-f]/g, '').slice(0, 8)).join('').slice(0, 40)}_${files.length}`;
  lines.push('MIME-Version: 1.0', `Content-Type: multipart/mixed; boundary="${boundary}"`, '', `--${boundary}`, 'Content-Type: text/plain; charset="UTF-8"', 'Content-Transfer-Encoding: base64', '', body);
  for (const f of files) {
    const name = String(f.name || 'attachment').replace(/\p{Cc}+/gu, ' ').slice(0, 200);
    const ascii = name.replace(/[^ -~]/g, '_').replace(/["\\]/g, '_');
    const star = encodeURIComponent(name).replace(/['()*!]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`);
    const pieces = star.match(/(?:%[0-9A-F]{2}|[^%]){1,60}/g) || [''];
    const ext = pieces.length === 1 ? `filename*=UTF-8''${star}` : pieces.map((x, i) => `filename*${i}*=${i === 0 ? "UTF-8''" : ''}${x}`).join(';\r\n ');
    const type = /^[a-z0-9][a-z0-9.+-]*\/[a-z0-9][a-z0-9.+-]*$/.test(String(f.mime || '')) ? f.mime : 'application/octet-stream';
    lines.push(`--${boundary}`, `Content-Type: ${type}; name="${ascii}"`, `Content-Disposition: attachment; filename="${ascii}";\r\n ${ext}`, 'Content-Transfer-Encoding: base64', '', b64(f.data));
  }
  lines.push(`--${boundary}--`, '');
  return lines.join('\r\n');
}
/** An address-list header (To / Cc / Reply-To) as its addresses, each kept as written (PURE), by RFC 5322's grammar:
 *  a comma inside a quoted display name (`"Lee, Sam" <sam@x>`), a comment (`j@x (Doe, John)`), `<…>` or a domain
 *  literal never splits; a group's label (`Team:`) is dropped and its `;` ends a member; an item whose quote / comment
 *  / `<` never closes, or that names no address (`addressParts`), is no address (verify r1: a comment's comma split
 *  `j@x (Doe, John), k@x` into an UNCLOSED comment that swallowed k on the wire; a group member hid us from the self
 *  filter). A header over ADDRESS_LIST_MAX is `null` — REFUSED, never clipped (a clipped list is another set of
 *  recipients). ONE pass. */
const ADDRESS_LIST_MAX = 16 * 1024;
function addressList(v) {
  const s = String(v == null ? '' : v);
  if (s.length > ADDRESS_LIST_MAX) return null;
  const out = [];
  let cur = '', quoted = false, angle = false, lit = false, depth = 0, esc = false;
  const push = () => { const a = cur.trim(); const open = quoted || angle || lit || depth > 0 || esc; cur = ''; if (a && !open && addressParts(a).addr) out.push(a); };
  for (const ch of s) {
    if (esc) { cur += ch; esc = false; continue; }
    if ((quoted || depth) && ch === '\\') { cur += ch; esc = true; continue; }
    if (quoted) { if (ch === '"') quoted = false; cur += ch; continue; }
    if (depth) { if (ch === '(') depth++; else if (ch === ')') depth--; cur += ch; continue; }
    if (angle) { if (ch === '>') angle = false; cur += ch; continue; }
    if (lit) { if (ch === ']') lit = false; cur += ch; continue; }
    if (ch === '"') quoted = true;
    else if (ch === '(') depth = 1;
    else if (ch === '<') angle = true;
    else if (ch === '[') lit = true;
    else if (ch === ':') { cur = ''; continue; }
    else if (ch === ',' || ch === ';') { push(); continue; }
    cur += ch;
  }
  push();
  return out;
}
/** WHO ONE item of an address list names (PURE, verify r1): `addr` = its `<…>` outside quotes and comments, else its
 *  bare addr-spec with the comments taken out (`null` = none: no `@`, two `<…>`, a quote / comment / `<` never closed);
 *  `words` = the rest a reader sees as the name (the display name's words, a comment's). The self / duplicate filter
 *  and the wire encoding read THIS — never the last `<` (it can sit inside a comment: `j@x (张 <evil@x>)` is j). */
function addressParts(item) {
  const s = String(item == null ? '' : item);
  const none = { addr: null, words: '' };
  let atoms = '', phrase = '', notes = '', angle = null, i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '"' || ch === '(') {
      let d = 1, j = i + 1, w = '';
      for (; j < s.length; j++) {
        const c = s[j];
        if (c === '\\') { w += s[j + 1] || ''; j++; continue; }
        if (ch === '(' && c === '(') d++;
        else if (c === (ch === '"' ? '"' : ')') && !--d) break;
        w += c;
      }
      if (j >= s.length) return none;
      if (ch === '"') { atoms += s.slice(i, j + 1); phrase += w; } else { atoms += ' '; phrase += ` ${w} `; notes += ` ${w}`; }
      i = j + 1;
      continue;
    }
    if (ch === '<') {
      const j = s.indexOf('>', i + 1);
      if (angle !== null || j < 0) return none;
      angle = s.slice(i + 1, j).trim();
      i = j + 1;
      continue;
    }
    atoms += ch; phrase += ch; i++;
  }
  const sp = (x) => x.replace(/\s+/g, ' ').trim();
  const addr = angle !== null ? angle : sp(atoms);
  if (!addr || !addr.includes('@') || /[\s<>()]/.test(addr)) return none;
  return { addr, words: sp(angle !== null ? phrase : notes) };
}
/** An address-list header ON THE WIRE (B-a085): a display name that is not ASCII is encoded ON ITS OWN, the address
 *  beside it stays bare — one encoded-word over the whole value (`encodeHeader`) hid every address of a reply-all
 *  with one CJK name in it (RFC 2047 §5: an encoded-word never carries an addr-spec). ASCII values pass as they are. */
function encodeAddressHeader(v) {
  const s = String(v == null ? '' : v).replace(/[\r\n]+/g, ' ');
  if (/^[\x20-\x7e]*$/.test(s)) return s;
  const list = addressList(s);
  if (!list || !list.length) return encodeHeader(s);
  // verify r1: each item rebuilt from ITS address (`addressParts`) — the words around it encoded, the address NEVER
  // inside an encoded-word (a comment-form `z@x (张三)` was hidden whole) and never the last `<` of a comment
  return list.map((a) => {
    if (/^[\x20-\x7e]*$/.test(a)) return a;
    const { addr, words } = addressParts(a);
    if (!words) return addr;
    return `${/^[\x20-\x7e]*$/.test(words) ? `"${words.replace(/[\\"]/g, '\\$&')}"` : encodeHeader(words)} <${addr}>`;
  }).join(', ');
}
/**
 * WHO A REPLY GOES TO, from the anchor message's headers (PURE). Ours (From
 * is the authorizing user) ⇒ reply to its To; anybody else's ⇒ its Reply-To,
 * else its From. Subject gets ONE `Re:`; In-Reply-To/References chain on the
 * anchor's Message-ID (absent ⇒ the thread id alone links, and both stay
 * null rather than invented).
 * REPLY ALL (B-a085, `all`): To = that same answer plus the anchor's To (ours ⇒ its To alone), Cc = the anchor's
 * Cc — the account's own address and every duplicate removed (by address, case-blind; To wins over Cc). Nobody
 * left in To ⇒ the Cc moves up; nobody at all (a note to yourself) ⇒ the plain reply's To.
 */
function replyHeaders(anchor, selfEmail = null, { all = false } = {}) {
  const h = (anchor && anchor.payload && anchor.payload.headers) || [];
  const from = parseAddress(header(h, 'From'));
  const ours = !!selfEmail && from.id === String(selfEmail).toLowerCase();
  const to = ours ? header(h, 'To') : (header(h, 'Reply-To') || header(h, 'From'));
  const subject0 = header(h, 'Subject') || '';
  const subject = /^\s*re:/i.test(subject0) ? subject0.trim() : `Re: ${subject0}`.trim();
  const mid = header(h, 'Message-ID') || null;
  const refs = header(h, 'References') || '';
  const chain = { subject, inReplyTo: mid, references: [refs, mid].filter(Boolean).join(' ') || null, ours };
  if (!all) return { to: to || null, cc: null, ...chain };
  const self = selfEmail ? String(selfEmail).toLowerCase() : null;
  const seen = new Set();
  const keep = (list) => list.filter((a) => { const id = String(addressParts(a).addr || '').toLowerCase(); if (id === self || seen.has(id)) return false; seen.add(id); return true; });
  const lists = [addressList(to), ours ? [] : addressList(header(h, 'To')), addressList(header(h, 'Cc'))];
  if (lists.some((x) => x === null)) return { to: null, cc: null, ...chain, all: true, tooLong: true };
  let toL = keep([...lists[0], ...lists[1]]);
  let ccL = keep(lists[2]);
  if (!toL.length) { toL = ccL; ccL = []; }
  if (!toL.length) toL = lists[0];
  return { to: toL.join(', ') || to || null, cc: ccL.length ? ccL.join(', ') : null, ...chain, all: true };
}

// ── typed failures ─────────────────────────────────────────────────────
/** Google's RATE words (lane R5): a 403 whose reason is a rate/usage limit, or
 *  whose message names a quota metric ("Quota exceeded for quota metric 'Total
 *  Query Cost' and limit 'Units per minute per user'", the production refusal)
 *  is a RATE refusal, never `forbidden` — the engine's short back-off, not the
 *  failure ladder. `dailyLimitExceeded` stays rate-limited too (a retry every
 *  ≤ 60 s costs nothing and heals at the day's turn). */
const RATE_REASONS = Object.freeze(['rateLimitExceeded', 'userRateLimitExceeded', 'quotaExceeded', 'dailyLimitExceeded']);
const RATE_WORDS = /quota exceeded|rate limit|quota metric|too many requests/i;
/** B-166e: THE CLIENT A REFRESH USES. A Google refresh token answers only to the OAuth client it was issued to, so a token
 *  names the client it was minted under (`client {id, secret, key}`, sealed with the token). The preset's values while they
 *  name that same client (a rotated secret is the preset's); the MINTED client when the preset under the account's key now
 *  names another one (the 2026-10-23 fleet outage: the presets were replaced under the same keys and every refresh was
 *  refused for hours); a token minted before this rule names none — the preset's (its first good refresh adopts it). */
function refreshClientOf(token, values, open = () => null) {
  const m = token && token.client && typeof token.client === 'object' && typeof token.client.id === 'string' && token.client.id ? token.client : null;
  const v = values || {};
  if (!m || m.id === String(v.clientId || '')) return { clientId: v.clientId, clientSecret: v.clientSecret, swapped: false, minted: m };
  // its secret rides SEALED (`secretEnc`, the account's secret-box) — the token JSON a Vault reveal shows carries ciphertext
  const sec = typeof m.secretEnc === 'string' && m.secretEnc ? open(m.secretEnc) : null;
  if (typeof sec !== 'string' || !sec) return { clientId: null, clientSecret: null, swapped: true, minted: m, secretless: true, ...(typeof m.secretEnc === 'string' && m.secretEnc ? { unreadable: true } : {}) };
  return { clientId: m.id, clientSecret: sec, swapped: true, minted: m };
}
/** B-166e cure (the verdict, B): a refusal caused by the CLIENT is never a permanent death — its stamp names the client
 *  that was tried, and holds only while that client is still the one a refresh would send (the owner put the first preset
 *  back ⇒ one more try, then the truth). A dead refresh grant (any other cause, or a stamp from before the rule) holds. */
function stampHolds(token, values, open = () => null) {
  if (!token || !token.invalidGrantAt) return false;
  if (token.refusedCause !== 'client-changed' || !token.refusedClient) return true;
  const use = refreshClientOf(token, values, open);
  const would = use.secretless ? (use.minted && use.minted.id) : use.clientId;
  return String(would || '') === String(token.refusedClient);
}
function typedFailure(status, body, what, retryAfterSec = null) {
  const err = body && body.error;
  const msg = (err && (err.message || err.status)) || (body && (body.error_description || body.error)) || `HTTP ${status}`;
  const reason = err && Array.isArray(err.errors) && err.errors[0] && err.errors[0].reason;
  const domain = err && Array.isArray(err.errors) && err.errors[0] && err.errors[0].domain;
  // client-from-mount verify r5: `invalid_client` (Google: HTTP 401 "Unauthorized") is the CLIENT refused — the id is
  // unknown or the secret is wrong — not the token; measured on a channel account whose borrowed storage-mount client
  // had its secret re-entered on the storage side: the words said "Unauthorized (401)" / "the vendor refused to refresh
  // the login", the owner re-authorized under the same held copy and hit the same 401. Named here so every carrier
  // of the sentence (lastPass, lastAuthError, the For-you item) says what to do: re-enter the secret or pick the mount again
  if (body && body.error === 'invalid_client') return new ChannelError('auth-expired', `${what}: ${msg} — Google refused the OAuth client itself (invalid_client: the client id is unknown or its secret is wrong; if the client came from a storage mount whose secret was re-entered, pick that mount again in Re-authorize, else re-enter the client secret) (${status})`, { retryable: false, detail: { status, reason: 'invalid_client', clientRefused: true } });
  if (status === 401 || body && body.error === 'invalid_grant') return new ChannelError('auth-expired', `${what}: ${msg} (${status})`, { retryable: false, detail: { status, reason: reason || (body && body.error) || null, ...(body && body.error === 'invalid_grant' ? { cause: 'refresh-refused' } : {}) } });
  if (status === 429 || RATE_REASONS.includes(reason) || (status === 403 && (domain === 'usageLimits' || RATE_WORDS.test(String(msg))))) return new ChannelError('rate-limited', `${what}: ${msg} (${status})`, { retryable: true, detail: { status, reason: reason || null, retryAfterSec: Number.isFinite(retryAfterSec) ? retryAfterSec : null } });
  if (status === 403) return new ChannelError('forbidden', `${what}: ${msg} (${status})`, { retryable: false, detail: { status, reason } });
  if (status === 404) return new ChannelError('not-found', `${what}: ${msg} (${status})`, { retryable: false, detail: { status, reason } });
  // verify r3: a 5xx's Retry-After rides the failure too — the engine's failure ladder waits at least that long
  if (status >= 500) return new ChannelError('transport', `${what}: ${msg} (${status})`, { retryable: true, detail: { status, ...(Number.isFinite(retryAfterSec) && retryAfterSec > 0 ? { retryAfterSec } : {}) } });
  return new ChannelError('vendor-error', `${what}: ${msg} (${status})`, { retryable: false, detail: { status, reason } });
}
async function callJson(fetchFn, url, { method = 'GET', headers = {}, form = null, json = null, raw = null, what = 'gmail', signal = null } = {}) {
  // client-from-mount verify r4: what this request CARRIES in its secret fields (the client secret, a refresh
  // token, the Bearer) never comes back in a refusal's words — scrubbed by exact value before the error is built
  const sent = sentSecrets({ fields: form || json, headers });
  let r;
  try {
    r = await fetchFn(url, {
      method, headers: { Accept: 'application/json', ...(raw ? { 'Content-Type': raw.type } : form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : json != null ? { 'Content-Type': 'application/json; charset=utf-8' } : {}), ...headers },
      body: raw ? raw.body : form ? new URLSearchParams(form).toString() : json != null ? JSON.stringify(json) : undefined,
      signal: signal || AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (e) {
    throw new ChannelError('transport', withoutSent(`${what}: ${(e && e.message) || e}`, sent), { retryable: true });
  }
  let parsed = null;
  try { parsed = await r.json(); } catch { parsed = null; }
  if (!r.ok) throw typedFailure(r.status, withoutSent(parsed, sent), what, retryAfterSeconds(r.headers));   // lane R5: the vendor's own wait, when it says one
  return parsed || {};
}

// ── the adapter ───────────────────────────────────────────────────────
function create(record = {}, deps = {}) {
  const adapterId = record.id || KIND;
  const now = typeof deps.now === 'function' ? deps.now : () => Date.now();
  const fetchFn = typeof deps.fetch === 'function' ? deps.fetch : (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
  const resolveIntegration = typeof deps.resolveIntegration === 'function' ? deps.resolveIntegration : null;
  const tokens = deps.tokens || null;
  const oauth = deps.oauth || null;
  const consent = deps.consent || null;   // lane pod-oauth-callback: the engine's consent facts (sign, publicUrl) — the route road's
  const log = deps.log || console;

  /** The include query is read from the LIVE record at call time — the
   *  engine mutates that object in place when the panel edits it. */
  const query = () => queryOf(record.options);
  const meter = typeof deps.meter === 'function' ? deps.meter : () => {};   // 2026-09-26: quota units per request SENT
  const pace = typeof deps.pace === 'function' ? deps.pace : async () => {};   // lane R5: awaited BEFORE every request (drain rule 18's bucket)
  /** The push switch and its two resource names, read LIVE from the record. */
  const pushEnabled = () => !!(record.push && record.push.enabled === true);
  const pushOptions = () => ({ topic: String((record.options && record.options.pushTopic) || '').trim(), subscription: String((record.options && record.options.pushSubscription) || '').trim() });
  /** The consent's scopes: the read scope always; the pubsub scope when the
   *  push switch is on at consent time (an existing token is untouched —
   *  scopes bind at consent, so enabling push asks for ONE re-authorize). */
  const scopesFor = () => (pushEnabled() ? [SCOPE, SCOPE_COMPOSE, PUBSUB_SCOPE] : [SCOPE, SCOPE_COMPOSE]);
  /** What the HELD token's scopes allow (P4 / R4 — the ONE table). */
  const heldVerbs = () => sendVerbsOf(((readToken().token || {}).scopes) || []);
  /** May a REPLY (drafts.create + drafts.send) be built with the held token? */
  const hasReplyScope = () => heldVerbs().reply;
  /** May a NEW message (messages.send) be built with the held token? */
  const hasComposeScope = () => heldVerbs().compose;

  // `walked` = the threads this PROCESS has fully read at least once since
  // the last (re)seed: a thread not in it is fetched whatever history.list
  // says (the first pass after a restart, or after a reseed), one in it is
  // fetched only when history.list names it.
  const mailbox = { historyId: null, at: 0, changed: new Set(), walked: new Set(), self: null, mustWalk: true, walkFrom: null, walk: null, walkPages: 0 };
  // THE CURSOR SURVIVES A RESTART (2026-09-26): the mailbox's `historyId` and
  // the threads it named but nobody fetched yet are persisted in the
  // account's `state` (plain JSON, the engine's serialized door). A restored
  // cursor means a thread with an anchor is NOT re-walked unless history.list
  // names it — the old in-memory cursor re-read every thread (a full read each, 120 units at the vendor's table)
  // on every restart. A reseed (no cursor, or a 404) walks everything once.
  const stateStore = deps.state && typeof deps.state.read === 'function' ? deps.state : null;
  try {
    const st0 = stateStore ? stateStore.read() : {};
    if (st0 && st0.gmailHistoryId) { mailbox.historyId = String(st0.gmailHistoryId); mailbox.mustWalk = !!st0.gmailWalkFrom || st0.gmailMustWalk === true; mailbox.walkFrom = st0.gmailWalkFrom ? String(st0.gmailWalkFrom) : null; for (const id of Array.isArray(st0.gmailChanged) ? st0.gmailChanged : []) mailbox.changed.add(String(id)); }
  } catch { /* an unreadable state is a fresh seed */ }
  let persistTimer = null, persisted = '';
  function persistCursor(soon = true) {
    if (!stateStore) return;
    const doIt = () => {
      persistTimer = null;
      const next = JSON.stringify([mailbox.historyId, [...mailbox.changed].slice(0, 2000), mailbox.walkFrom, mailbox.mustWalk]);
      if (next === persisted) return;
      persisted = next;
      // B-2f6c: + the walk a LOST cursor owes (no `walkFrom` to judge by) — a restart mid-walk walks again, never skips it
      Promise.resolve(stateStore.write({ gmailHistoryId: mailbox.historyId, gmailChanged: [...mailbox.changed].slice(0, 2000), gmailWalkFrom: mailbox.walkFrom, gmailMustWalk: mailbox.mustWalk === true })).catch((e) => log.warn && log.warn(`[channels] gmail: the mailbox cursor could not be persisted: ${(e && e.message) || e}`));
    };
    if (!soon) { if (persistTimer) { clearTimeout(persistTimer); persistTimer = null; } doIt(); return; }
    if (persistTimer) return;
    persistTimer = setTimeout(doIt, 5000);
    if (persistTimer.unref) persistTimer.unref();
  }
  const threads = new Map();   // convId -> { thread, at }
  const meta = new Map();      // convId -> { title, participants, lastAt, at }

  /** THIS ACCOUNT's credential binding (2026-09-22): `cluster:<k>` / `own`,
   *  handed down by the engine (`deps.credentialKey`) and read LIVE off the
   *  record as a fallback (the legacy stamp lands after construction); null
   *  = the row's own pick. EVERY resolveIntegration below carries it, so
   *  the consent, the refresh, the status and the Test all name ONE client. */
  const credentialKeyOf = () => (typeof deps.credentialKey === 'string' && deps.credentialKey) || (record && typeof record.credentialKey === 'string' && record.credentialKey) || null;
  function credential() {
    const credentialKey = credentialKeyOf();
    if (!resolveIntegration) return { values: null, why: 'no integration resolver was handed to this adapter', missing: [], credentialKey };
    let r;
    try { r = resolveIntegration('gmail', { credentialKey }); } catch (e) { return { values: null, why: `integration lookup failed: ${(e && e.message) || e}`, missing: [], credentialKey }; }
    if (!r || r.source === 'none' || (Array.isArray(r.missing) && r.missing.length)) {
      return { values: null, why: (r && r.why) || 'no Google OAuth client is configured', whyCode: (r && r.whyCode) || null, whyParams: (r && r.whyParams) || null, missing: (r && r.missing) || [], source: r ? r.source : 'none', credentialKey };
    }
    return { values: r.values, why: null, missing: [], source: r.source, clusterLabel: r.clusterLabel || null, clusterKey: r.clusterKey || null, credentialKey };
  }
  let unsaved = null;   // verify r5: {token, supersedes} — a refreshed token the store could not persist, held until the store's next chance
  function readToken() {
    if (!tokens) return { token: null, why: 'no token store was handed to this adapter' };
    const t = tokens.read();
    if (!t || !t.token) { if (holdsNone(t && t.why) || vaultLockedWhy(t && t.why)) unsaved = null;   // (a locked vault too: no plain sign-in stays past the lock, and the one that is stored refreshes again)
      return { token: null, why: (t && t.why) || 'never-authenticated' }; }
    // verify r5: a refreshed token the store could not persist stands in for the one it superseded (the vendor's
    // answer is the truth, the store a cache that lagged) — until the store holds anything else (cleared, re-authorized)
    if (unsaved) { if (String(t.token.refresh_token || '') === unsaved.supersedes) return { token: unsaved.token, why: null }; unsaved = null; }
    return { token: t.token, why: null };
  }
  /** A live access token, refreshed with the CLIENT the resolver answers.
   *  ONE REFRESH IN FLIGHT PER ADAPTER (lane R5 verify r4): N callers that find
   *  the token expired in the same instant share one POST and re-read the
   *  store after it — 20 concurrent thumbnails were 20 refresh POSTs, and
   *  under a vendor that ROTATES the refresh token every one after the first
   *  is `invalid_grant`, whose stamp then overwrote the sibling's fresh token
   *  with the stale one (the account logged itself out). */
  let refreshing = null;
  async function accessToken(depth = 0) {   // verify r4 F1: `depth` bounds the re-entry (a superseded refresh re-reads ONCE)
    const cred = credential();
    if (!cred.values) throw vaultLockedWhy(cred.why) ? notConnectedError('Gmail', cred.why) : new ChannelError('auth-expired', `Google OAuth client missing: ${cred.why}`, { retryable: false, detail: { needsCredentials: true } });
    const { token, why } = readToken();
    if (!token) throw notConnectedError('Gmail', why);   // lane vault-e2e-password-fix-r2: a LOCKED vault is `vault-locked`, never "expired"
    // B-166e: a refusal stamped for the WRONG client keeps saying so (the next pass used to read it as «refresh refused»)
    if (token.invalidGrantAt && stampHolds(token, cred.values, openSecret)) throw new ChannelError('auth-expired', token.refusedCause === 'client-changed' ? 'Gmail refresh was refused: the client under this account\'s key changed since its sign-in — re-authorize' : 'Gmail refresh token was refused — re-authorize', { retryable: false, detail: { cause: token.refusedCause === 'client-changed' ? 'client-changed' : 'refresh-refused' } });
    if (unsaved && unsaved.token === token) await persistToken(token, unsaved.supersedes);   // verify r5: the store's next chance at a token it could not persist
    if (token.access_token && Number(token.expiresAt) > now() + REFRESH_MARGIN_MS) return token.access_token;
    if (!token.refresh_token) throw new ChannelError('auth-expired', 'Gmail access token expired and no refresh token is held — re-authorize', { retryable: false, detail: { cause: 'token-expired' } });
    if (refreshing) { await refreshing; return accessToken(depth + 1); }   // a sibling's refresh: wait for it, then read what it wrote
    refreshing = refreshAccessToken(cred, token).finally(() => { refreshing = null; });
    const got = await refreshing;
    if (got) return got;
    // verify r5: a refresh SUPERSEDED while in flight (a re-authorize landed, a sibling entry's rotation won) wrote nothing — the store's token is the one to use.
    // verify r4 F1: that re-read happens ONCE — a stored token that still cannot be used after it is a typed failure, never another refresh (a 200 answer
    // without an access_token used to be stored as `access_token: ''` and re-entered here for ever: one refresh POST per loop, unbounded, the pass never ending)
    if (depth >= 1) throw new ChannelError('vendor-error', `gmail: the token refresh did not yield a usable access token (re-entered after a superseded refresh) — re-authorize if it persists`, { retryable: true, detail: { refreshLoop: true } });
    return accessToken(depth + 1);
  }
  /** Persist a token the vendor answered (verify r5). A write the store refuses (a full disk) used to lose it — and
   *  under a ROTATING refresh token the old one is already retired at the vendor, so the next refresh was
   *  `invalid_grant` and the account logged itself out (measured on Lark: ONE failed write ⇒ needs-reauth). The
   *  token is kept in memory as the truth and written again at the next request; a restart before it lands loses it. */
  let persisting = null;   // {token, p}: ONE write in flight PER TOKEN — the waiters of a refresh each re-enter accessToken() and share it; a write of ANOTHER token queues behind it (verify r6: it used to be handed the earlier token's promise and DROPPED — under a rotating vendor the store then kept a retired token)
  /** `supersedes` = the refresh token this write replaces (what the refresh tried / what the unsaved token stood in for):
   *  the store lands the write only while it holds that token at apply time (the door's compare-and-swap, verify r6)
   *  and answers `{superseded:true}` otherwise — nothing of ours is then in memory either. */
  function persistToken(next, supersedes) {
    if (persisting && persisting.token === next) return persisting.p;
    const prev = persisting ? persisting.p.catch(() => {}) : Promise.resolve();
    const p = prev.then(async () => {
      const raw = tokens.read(); const storeRt = raw && raw.token ? String(raw.token.refresh_token || '') : '';
      const over = supersedes === undefined ? storeRt : String(supersedes || '');
      try {
        const w = await tokens.write(next, { expiresAt: null, scopes: next.scopes || [], user: next.email || null, supersedes: over });
        if (w && w.superseded) { if (unsaved && unsaved.token === next) unsaved = null; return { written: false, superseded: true }; }
        unsaved = null; return { written: true };
      } catch (e) {
        unsaved = { token: next, supersedes: over };
        log.warn && log.warn(`[channels] gmail: the refreshed token could not be persisted (${(e && e.message) || e}) — held in memory and written again at the next request`);
        return { written: false, failed: true };
      }
    }).finally(() => { if (persisting && persisting.p === p) persisting = null; });
    persisting = { token: next, p };
    return p;
  }
  let swapSaid = null;   // B-166e: the swap is said once per (minted, preset) pair
  // B-166e: the minted client's secret is SEALED with the account's secret-box (never plaintext in the token JSON)
  const sealSecret = (v) => { try { return deps.secrets && typeof deps.secrets.seal === 'function' && v ? { secretEnc: String(deps.secrets.seal(String(v))) } : {}; } catch { return {}; } };
  const sealBeside = async (v) => { const s = deps.secrets; if (!s || typeof s.sealBeside !== 'function') return sealSecret(v); try { return v ? { secretEnc: String(await s.sealBeside(String(v))) } : {}; } catch { return {}; } };   // …by the clock: the key file is asked beside the loop
  const openSecret = (enc) => { try { return deps.secrets && typeof deps.secrets.open === 'function' ? String(deps.secrets.open(enc)) : null; } catch { return null; } };
  async function refreshAccessToken(cred, token) {
    const use = refreshClientOf(token, cred.values, openSecret);
    if (use.secretless) throw new ChannelError('auth-expired', `gmail token refresh: the Google client this account signed in with (${use.minted.id}) is no longer the one under its key, and its secret ${use.unreadable ? 'could not be opened (its sealed copy did not open)' : 'was not kept'} — re-authorize (the new client signs in from now on)`, { retryable: false, detail: { cause: 'client-changed' } });
    if (use.swapped && swapSaid !== `${use.minted.id}>${cred.values.clientId}`) {
      swapSaid = `${use.minted.id}>${cred.values.clientId}`;
      log.warn && log.warn(`[channels] gmail: this account refreshes with the client it signed in with (${use.minted.id}) — the client under its key${cred.credentialKey ? ` ${cred.credentialKey}` : ''} is now ${cred.values.clientId}; a re-authorize moves it to the new one`);
    }
    let d;
    try {
      refreshCalls++;   // U3c unit B (r11120 B2): a call to Google the older mails' read tells as its own
      d = await callJson(fetchFn, TOKEN_URL, { method: 'POST', what: 'gmail token refresh', form: { grant_type: 'refresh_token', client_id: use.clientId, client_secret: use.clientSecret, refresh_token: token.refresh_token } }).catch((e0) => {   // ungated: token-refresh
        // B-166e: `unauthorized_client` (401) = the refresh token was issued to ANOTHER client — the client under the key changed
        // …and on an account refreshing with its MINTED client, `invalid_client` is that client gone — never «re-enter the secret»
        if (use.swapped && e0 instanceof ChannelError && e0.detail && e0.detail.reason === 'invalid_client') throw new ChannelError('auth-expired', `gmail token refresh: the client this account signed in with (${use.minted.id}) was refused (invalid_client) — the client under its key changed since; re-authorize under the new client`, { retryable: false, detail: { status: 401, reason: 'invalid_client', cause: 'client-changed' } });
        if (e0 instanceof ChannelError && e0.detail && e0.detail.reason === 'unauthorized_client') throw new ChannelError('auth-expired', `gmail token refresh: Google refused this refresh for this OAuth client (unauthorized_client) — the sign-in was made with another client: the client under this account's key changed; re-authorize under the new client`, { retryable: false, detail: { status: 401, reason: 'unauthorized_client', cause: 'client-changed' } });
        throw e0;
      });
    } catch (e) {
      // `invalid_grant` = the refresh token is dead (revoked, or a Testing
      // client's 7-day lifetime): stamped on the record so `auth.state()`
      // says `needs-reauth` instead of retrying a dead grant every pass —
      // ONLY while the stored token is still the one this refresh tried (a
      // newer one, written meanwhile, is never overwritten with a stale copy).
      if (e instanceof ChannelError && e.code === 'auth-expired' && tokens) {
        const cur = readToken().token;
        // verify r5: a refusal for a token the store has since REPLACED (a re-authorize, a sibling entry's rotation
        // that landed first) is superseded, not a fact about the account — the caller re-reads the store
        if (cur && !cur.invalidGrantAt && String(cur.refresh_token || '') !== String(token.refresh_token || '')) return null;
        // cure 2 (the verdict 09:27Z, NOT TAKEN: a dead grant after a client-caused stamp kept the old client fields ⇒ the stamp
        // never held, the vendor was asked on every pass, the account read «connected»): the stamp is written from the token
        // WITHOUT a former refusal's client fields — they come back only when THIS refusal is client-caused
        const plainOf = (t) => { const { refusedCause: _cause, refusedClient: _client, ...rest } = t; return rest; };
        if (cur && String(cur.refresh_token || '') === String(token.refresh_token || '')) try { await tokens.write({ ...plainOf(cur), invalidGrantAt: now(), ...(e.detail && e.detail.cause === 'client-changed' ? { refusedCause: 'client-changed', refusedClient: String(use.clientId || (use.minted && use.minted.id) || '') } : {}) }, { expiresAt: null, scopes: cur.scopes || [], user: cur.email || null, supersedes: String(cur.refresh_token || '') }); } catch { }   // the refusal is said whatever becomes of its mark (its key file does not say: the mark is made at the next one)
      }
      throw e;
    }
    // verify r4 F1: an answer without an access token is not a token — nothing stored, the request not sent (it used to be stored as '' and refreshed again for ever)
    if (!d || typeof d.access_token !== 'string' || !d.access_token) throw new ChannelError('vendor-error', `gmail token refresh: the vendor's answer carried no access_token — nothing was stored; re-authorize if it persists`, { retryable: true, detail: { noAccessToken: true } });
    const next = { ...token, access_token: String(d.access_token || ''), expiresAt: now() + Number(d.expires_in || 3600) * 1000, refresh_token: String(d.refresh_token || token.refresh_token) };
    // B-166e cure: a refresh that WORKED after a client-caused stamp stopped holding (the first preset put back) clears it —
    // today ONLY such a stamp lets a refresh through (a dead-grant stamp always holds): a later change that lets another
    // stamp through must decide what a success clears
    delete next.invalidGrantAt; delete next.refusedCause; delete next.refusedClient;
    // B-166e: a token minted before the rule (or by a sign-in that could not seal) adopts the client that just refreshed it;
    // cure: the sealed copy FOLLOWS a secret rotated under the same id (a later swap sends the minted client with its live
    // secret, never a stale one). A lazy field on the ordinary refresh write — a token without it stays a valid read.
    const keptSecret = !use.swapped && use.minted && use.minted.secretEnc ? openSecret(use.minted.secretEnc) : null;
    if (!use.swapped && (!use.minted || !use.minted.secretEnc || keptSecret !== String(use.clientSecret))) { const sealed = await sealBeside(use.clientSecret); if (!use.minted || sealed.secretEnc) next.client = { id: String(use.clientId), key: cred.credentialKey || null, ...sealed }; }
    // verify r5: the store is written ONLY while it still holds the token this refresh tried. A disconnect (cleared)
    // or a re-authorize (a different token) that landed while the POST was in flight is never overwritten by this
    // late write — measured before: 25 of 50 trials reverted a re-authorize to the old refresh token, a disconnected
    // account reconnected itself, a client-switch rebind ended with the OLD client's token on the record (⇒ the next
    // refresh `invalid_grant`, the owner's fresh consent undone). Superseded ⇒ the caller re-reads the store.
    const { token: cur, why: curWhy } = readToken();
    if (!cur && !holdsNone(curWhy)) { if (!vaultLockedWhy(curWhy)) unsaved = { token: next, supersedes: String(token.refresh_token || '') }; throw notConnectedError('Gmail', curWhy); }   // round 973: it does not open now (a key file that is gone): held, and written at the first read that opens it; under a lock it is let go
    if (!cur) throw new ChannelError('auth-expired', 'Gmail was disconnected while its token was refreshed — the refreshed token was discarded, the request was not sent', { retryable: false, detail: { tokenDropped: true } });
    if (String(cur.refresh_token || '') !== String(token.refresh_token || '')) return null;
    const w = await persistToken(next, String(token.refresh_token || ''));   // verify r6: the door's compare-and-swap — superseded at apply time ⇒ nothing written, the caller re-reads
    if (w && w.superseded) return null;
    return next.access_token;
  }
  /** THE BEARER AS IT IS NOW (lane R5 verify r4): the store, re-read
   *  synchronously AFTER the pace wait. A disconnect that landed meanwhile
   *  refuses the request by name (it was captured before the wait and would
   *  have gone out with a token the owner had dropped); a re-authorize's or a
   *  sibling's refresh's newer token is the one sent, never the captured one. */
  function bearerNow(at) {
    const t = readToken().token;
    if (!t || !t.access_token) throw new ChannelError('auth-expired', 'Gmail was disconnected while the request waited for its pace — the request was not sent', { retryable: false, detail: { tokenDropped: true } });
    return t.access_token !== at && Number(t.expiresAt) > now() ? t.access_token : at;
  }
  /** Is the token the store holds NOW past its expiry (verify r5)? A queue longer than the token's remaining life
   *  (34 of 50 thumbnails at 5 units/s went out expired, 401) is refreshed ONCE (single-flight) before the send. */
  const bearerExpired = () => { const t = readToken().token; return !!(t && t.access_token) && !(Number(t.expiresAt) > now()); };
  // THE GATE: every Gmail request goes token → pace → meter → send, with the
  // bearer re-read after the wait. The census in test-channels-gmail-shape
  // reads this file: an outbound call outside it carries `// ungated: <id>`
  // and `UNGATED` names the id with its reason, or the suite is red.
  const api = async (pathq, opts = {}) => {
    let at = await accessToken();
    const units = unitsFor(pathq, opts.method);
    await pace(units);   // lane R5: the per-SECOND shape — the bucket holds this request's cost (or is full) before it goes
    meter(units);        // …charged the moment it is sent, no await in between
    if (bearerExpired()) at = await accessToken();   // verify r5: the bearer EXPIRED while the request waited — one refresh before the send, never an expired bearer on the wire
    return callJson(fetchFn, `${opts.upload ? UPLOAD_API : API}${pathq}`, { ...opts, headers: { Authorization: `Bearer ${bearerNow(at)}`, ...(opts.headers || {}) } });
  };
  const selfEmail = () => { const t = readToken().token; return (t && t.email) || mailbox.self || null; };
  /** D2 (lane channel-rich): the formatted bodies read at ingest, held until the engine takes them —
   *  BOUNDED (HELD_MAX_BYTES, oldest first out; a body the engine never took is fetched on demand). */
  const HELD_MAX_BYTES = 32 * 1024 * 1024;
  const HELD_MAX_BODY = 4 * 1024 * 1024;
  const held = new Map();
  let refreshCalls = 0;   // U3c unit B (r11120 B2): every token refresh this adapter sent — a read that spans one tells it among its calls
  let heldBytes = 0;
  function holdBody(messageId, attId, html) {
    const data = Buffer.from(String(html || ''), 'utf-8');
    if (!messageId || !data.length || data.length > HELD_MAX_BODY) return;
    const k = `${messageId}|${attId}`;
    const prev = held.get(k);
    if (prev) { heldBytes -= prev.data.length; held.delete(k); }
    held.set(k, { data, at: now() });
    heldBytes += data.length;
    while (heldBytes > HELD_MAX_BYTES && held.size) { const [k0, v0] = held.entries().next().value; held.delete(k0); heldBytes -= v0.data.length; }
  }

  /** A thread's messages with the reply headers (ONE metadata read through the gate), oldest first. */
  async function anchorThread(convId) {
    const t = await api(`/threads/${encodeURIComponent(convId)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Cc&metadataHeaders=Reply-To&metadataHeaders=Message-ID&metadataHeaders=References`, { what: 'gmail thread (reply anchor)' });
    const msgs = (Array.isArray(t.messages) ? t.messages : []).filter((m) => m && m.id)
      .sort((a, b) => (Number(a.internalDate) || 0) - (Number(b.internalDate) || 0) || String(a.id).localeCompare(String(b.id)));
    if (!msgs.length) throw new ChannelError('not-found', `gmail: thread ${convId} holds no message to reply to`, { retryable: false });
    return msgs;
  }

  // lane gmail-anchor-churn (B-3081): A LOST ANCHOR IS SAID ONCE AND ITS RE-READ IS BOUNDED. Per thread: the vanished id
  // last noted (the SAME id again — a pass that never completed kept it — is silent and not counted), the instants
  // distinct anchors vanished, the hold (LOST_HOLD_AT within LOST_WINDOW_MS) and `muted` (the hold was said: silent until
  // an anchor sticks). A read that FINDS its stored anchor forgets the thread. In memory, ≤ LOST_MAX threads.
  const lost = new Map();
  function anchorLost(convId, id) {
    const t = now();
    let L = lost.get(convId);
    if (!L) { L = { id: null, at: [], heldAt: 0, muted: false }; lost.set(convId, L); if (lost.size > LOST_MAX) lost.delete(lost.keys().next().value); }
    if (L.id === String(id)) return;
    L.id = String(id);
    L.at = L.at.filter((x) => t - x < LOST_WINDOW_MS).concat(t);
    const hold = L.at.length >= LOST_HOLD_AT;
    if (hold) L.heldAt = t;
    if (L.muted) return;
    if (hold) L.muted = true;
    if (log.warn) log.warn(hold
      ? `[channels] gmail: thread ${convId} lost its anchor ${L.at.length} times within an hour — it is read again when a delivered or sent message joins it (or in an hour)`
      : `[channels] gmail: the stored anchor ${id} of ${convId} is no longer in the thread — re-reading it (the dedup absorbs the re-read)`);
  }
  function anchorHeld(convId) {
    const L = lost.get(convId);
    if (!L || !L.heldAt) return false;
    if (now() - L.at[L.at.length - 1] < LOST_WINDOW_MS) return true;
    L.heldAt = 0; L.at = [];
    return false;
  }
  function heldRelease(convId) { const L = lost.get(convId); if (L) L.heldAt = 0; }

  /** ONE `history.list` per pass (memoised): which threads gained messages
   *  since the cursor. A 404 is RESEED (the cursor is too old); no cursor is
   *  RESEED too (a fresh process). "Reseed" = walk every tracked thread. */
  async function syncMailbox() {
    if (now() - mailbox.at < MAILBOX_MEMO_MS) return mailbox;
    mailbox.at = now();
    if (!mailbox.historyId) {
      const p = await api('/profile', { what: 'gmail profile' });
      mailbox.historyId = String(p.historyId || '');
      mailbox.self = p.emailAddress ? String(p.emailAddress).toLowerCase() : mailbox.self;
      mailbox.walked.clear();
      mailbox.mustWalk = true;
      persistCursor(false);
      return mailbox;
    }
    // lane gmail-feed-gap (B-5134): A GAP IS ONE WALK FROM THE CURSOR, bounded by PAGES. A walk the vendor refused mid-way
    // (a rate limit, an outage) or one longer than HISTORY_PAGES_PER_SYNC keeps its page token in `mailbox.walk` and the
    // next sync RESUMES there — the cursor moves only when the walk's last page is read (the cursor used to jump to the
    // mailbox's newest id after 20 pages: every change past page 20 was lost; a refused page re-asked pages 1…n).
    const w0 = mailbox.walk && mailbox.walk.from === mailbox.historyId ? mailbox.walk : null;
    let pageToken = w0 ? w0.token : null, pages = 0, newest = w0 ? w0.newest : mailbox.historyId;
    const from = mailbox.historyId;
    mailbox.walkPages = 0;
    try {
      do {
        const q = new URLSearchParams({ startHistoryId: mailbox.historyId, historyTypes: 'messageAdded', maxResults: '500' });
        if (pageToken) q.set('pageToken', pageToken);
        const h = await api(`/history?${q}`, { what: 'gmail history' });
        mailbox.walkPages++;
        // lane gmail-anchor-churn (B-3081): a DRAFT saved in the mail app (or a message added straight to the trash) is no
        // news — its thread is not read for it; a delivered or sent add also lifts a HELD thread
        for (const ev of h.history || []) for (const a of ev.messagesAdded || []) if (addIsNews(a && a.message)) { mailbox.changed.add(String(a.message.threadId)); if (addDelivered(a.message)) heldRelease(String(a.message.threadId)); }
        if (h.historyId) newest = String(h.historyId);
        pageToken = h.nextPageToken ? String(h.nextPageToken) : null;
        mailbox.walk = pageToken ? { from, token: pageToken, newest } : null;
      } while (pageToken && ++pages < HISTORY_PAGES_PER_SYNC);
      if (pageToken) { persistCursor(false); return mailbox; }   // the walk continues at the next sync, from its token
      mailbox.historyId = newest;
      if (mailbox.changed.size > CHANGED_CAP) { mailbox.changed.clear(); mailbox.walked.clear(); mailbox.mustWalk = true; mailbox.walkFrom = mailbox.walkFrom || from; }
      persistCursor(false);
    } catch (e) {
      if (e instanceof ChannelError && e.code === 'not-found') {
        // The stored historyId is too old for the vendor: reseed from the
        // profile and walk everything once (gmail-sync's own rule).
        log.warn && log.warn(`[channels] gmail: history cursor ${mailbox.historyId} expired — reseeding, every tracked thread is walked once`);
        const p = await api('/profile', { what: 'gmail profile' });
        mailbox.historyId = String(p.historyId || '');
        mailbox.changed.clear();
        mailbox.walked.clear();
        mailbox.mustWalk = true;
        mailbox.walkFrom = mailbox.walkFrom || from;   // lane channel-feed-authority: the walk judges each thread against the LOST cursor
        mailbox.walk = null;
        persistCursor(false);
        return mailbox;
      }
      mailbox.at = 0;   // verify r4 F3: a refused sync is NO sync — the next pass asks again (the memo used to serve it for MAILBOX_MEMO_MS as if it had succeeded: an ok pass that read nothing, the ladder reset, the card cleared while the vendor still refused)
      throw e;
    }
    return mailbox;
  }
  async function threadFull(convId) {
    const c = threads.get(convId);
    if (c && now() - c.at < THREAD_MEMO_MS) return c.thread;
    const t = await api(`/threads/${encodeURIComponent(convId)}?format=full`, { what: 'gmail thread' });
    threads.set(convId, { thread: t, at: now() });
    // the FULL thread already names its subject and senders — the title cache
    // is filled for free (a metadata read is 40 more units)
    try {
      const msgs = Array.isArray(t.messages) ? t.messages : [];
      if (msgs.length) {
        const first = msgs[0] || {};
        const names = [...new Set(msgs.map((m) => parseAddress(header(m.payload && m.payload.headers, 'From')).name).filter(Boolean))];
        meta.set(convId, { title: header(first.payload && first.payload.headers, 'Subject') || '(no subject)', participants: names.join(', '), lastAt: lastMailAt(msgs), at: now() });
      }
    } catch { /* a title is a nicety */ }
    return t;
  }
  /** Title + participants for a thread, from ONE metadata read, cached. B-5ab4 unit 3, C2: `{ keep: false }` is the all-mail
   *  walk's read — nothing cached (a walk names a whole mailbox once, the cache would hold every thread) and the thread under its
   *  EARLIEST message's date (主开发 r9356 fork 2: when it began). */
  async function metaFor(convId, { keep = true } = {}) {
    const c = keep ? meta.get(convId) : null;
    if (c && now() - c.at < META_TTL_MS) return c;
    const t = await api(`/threads/${encodeURIComponent(convId)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`, { what: 'gmail thread metadata' });
    const msgs = Array.isArray(t.messages) ? t.messages : [];
    const first = msgs[0] || {};
    const subject = header(first.payload && first.payload.headers, 'Subject') || '(no subject)';
    const names = [...new Set(msgs.map((m) => parseAddress(header(m.payload && m.payload.headers, 'From')).name).filter(Boolean))];
    const lastAt = keep ? lastMailAt(msgs) : firstMailAt(msgs);
    const out = { title: subject, participants: names.join(', '), lastAt, at: now() };
    if (keep) meta.set(convId, out);
    return out;
  }
  /** lane gmail-quota-share: DISCOVERY's naming read — the thread's FIRST message (its id is the thread's) as metadata:
   *  20 units where the thread's metadata read is 40. Subject = the thread's, From = who started it, the instant a lower bound the
   *  engine only ever raises; a first message that is gone (404) falls back to the thread read. */
  async function nameFor(convId, { keep = true } = {}) {
    let m;
    try { m = await api(`/messages/${encodeURIComponent(convId)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`, { what: 'gmail thread name' }); }
    catch (e) { if (e instanceof ChannelError && e.code === 'not-found') return metaFor(convId, { keep }); throw e; }
    const hs = m && m.payload && m.payload.headers;
    const from = parseAddress(header(hs, 'From')).name;
    const out = { title: header(hs, 'Subject') || '(no subject)', participants: from || '', lastAt: Number(m && m.internalDate) || null, at: now() };
    if (keep) meta.set(convId, out);
    return out;
  }
  const named = typeof deps.named === 'function' ? deps.named : () => false;   // the engine's index: the row already carries a read name
  const holds = typeof deps.held === 'function' ? deps.held : named;   // B-2f6c: the engine's index holds the row (named or not)

  // THE PUSH LANE (decision 20, default off): the watch + pull loop over this
  // adapter's own authorized call, token and LIVE options.
  const live = createGmailLive({
    adapterId, api, accessToken, fetch: fetchFn, now, log,
    tokenScopes: () => ((readToken().token || {}).scopes || []),
    options: pushOptions,
    reconnectMinMs: deps.reconnectMinMs, reconnectMaxMs: deps.reconnectMaxMs,
    pullTimeoutMs: deps.pullTimeoutMs, watchRenewMs: deps.watchRenewMs,
  });

  return {
    live,
    // B-2198: the raw API's bearer — handed to src/server/channel-api.js's ONE fetch site only, never to a route; its
    // vendor facts are the module's declared `API_ROW` (the registry refuses a bearer without one)
    apiBearer: () => accessToken(),
    auth: {
      async state() {
        const cred = credential();
        const credentialKey = cred.credentialKey || null;   // the view NAMES the account's credential
        if (!cred.values) return { state: 'needs-credentials', expiresAt: null, scopes: [], why: cred.why, whyCode: cred.whyCode || null, whyParams: cred.whyParams || null, missing: cred.missing.slice(), credentialSource: cred.source || 'none', credentialKey };
        const { token, why } = readToken();
        if (!token) return { state: 'unknown', expiresAt: null, scopes: [], why, credentialSource: cred.source, credentialKey };
        // B-166e cure (the verdict, A): the state's cause follows the stamp's cause — «the client changed» is never «refresh refused»
        if (token.invalidGrantAt && stampHolds(token, cred.values, openSecret)) return { state: 'needs-reauth', expiresAt: null, scopes: token.scopes || [], why: token.refusedCause === 'client-changed' ? 'client-changed' : 'refresh-refused', credentialSource: cred.source, credentialKey };
        if (!token.refresh_token) return { state: 'needs-reauth', expiresAt: Number(token.expiresAt) || null, scopes: token.scopes || [], why: 'no-refresh-token', credentialSource: cred.source, credentialKey };
        // A Google refresh token carries no stated lifetime (a Testing
        // client's 7-day one is a policy, not a field), so the countdown is
        // null and the honest signal is the vendor's `invalid_grant`.
        const sw = refreshClientOf(token, cred.values, openSecret);   // B-166e: the client under the key changed since this sign-in (it refreshes with its own)
        // cure (A): the minted client with no secret to send — its next refresh is CERTAIN to be refused: say it now, not at the first failed pass
        if (sw.secretless) return { state: 'needs-reauth', expiresAt: null, scopes: token.scopes || [], why: 'client-changed', credentialSource: cred.source, credentialKey, user: token.email || null, clientSwapped: true };
        return { state: 'connected', expiresAt: null, scopes: token.scopes || [], why: null, credentialSource: cred.source, clusterKey: cred.clusterKey || null, credentialKey, user: token.email || null, ...(sw.swapped ? { clientSwapped: true } : {}) };
      },
      /** The EPHEMERAL-mode loopback flow (§12.4): gmail-sync's own consent
       *  parameters, the CLIENT from the resolver, the exchange requiring a
       *  refresh_token (gmail-sync's own check), then ONE profile read so
       *  `isSelf` and the row's "who" can be answered. */
      async begin({ origin = null, road = null } = {}) {
        if (!oauth) throw new ChannelError('not-supported', 'gmail.auth.begin: no OAuth loopback was handed to this adapter', { retryable: false });
        const cred = credential();
        if (!cred.values) throw new ChannelError('auth-expired', `cannot start a Gmail consent flow: ${cred.why}`, { retryable: false, detail: { needsCredentials: true, missing: cred.missing } });
        const { clientId, clientSecret } = cred.values;
        // lane oauth-setup-instructions: WHICH kind of Google client — the account's own option, else what its company preset says
        const clientType = clientTypeOf(record.options, cred.values, { preset: cred.source === 'cluster' });
        // lane pod-oauth-callback: THE ROAD — the instance's route (its https address, a browser elsewhere) or the ephemeral loopback;
        // lane oauth-relay-road: the relay page first (the fleet's › the preset's › the setting's), when it sends this browser back;
        // lane oauth-setup-instructions: a Desktop client only the loopback (any port), a Web client's loopback the FIXED one
        // lane gmail-connect-wall: a company preset's route only when it says its app lists this address; a preset that does not
        // say its client's kind (`clientKinds`: Google has two) signs in at the documented Desktop form, the fixed address its other road
        const way = CR.consentRoad({ kind: KIND, publicUrl: consent && typeof consent.publicUrl === 'function' ? consent.publicUrl() : '', origin, road, clientType, clientKinds: true, ...CR.relayOf(consent, cred) });
        const viaRoute = way.road !== 'loopback' && !!consent && typeof consent.sign === 'function';
        return oauth.begin({
          id: adapterId, label: 'Gmail',
          ...(viaRoute ? { mode: 'public', redirectUri: way.redirectUri, stateFor: ({ flowId, issuedAt }) => CR.stateOf({ origin: way.u, flowId, issuedAt, kind: KIND }, consent.sign), road: way.road } : way.fixed ? { mode: 'fixed', registeredCallbackUrl: CONSENT.callbackUrl } : { mode: 'ephemeral' }),
          other: way.other || null,   // lane gmail-connect-wall: the dialog's visible second road
          successText: 'VibeSpace: Gmail connected — you can close this tab.',
          buildConsentUrl: ({ redirectUri, state }) => AUTH_URL + '?' + new URLSearchParams({
            client_id: clientId, redirect_uri: redirectUri, response_type: 'code', scope: scopesFor().join(' '),
            access_type: 'offline', prompt: 'consent', state,
          }),
          exchange: async ({ code, redirectUri, cancelled = null }) => {
            const d = await callJson(fetchFn, TOKEN_URL, { method: 'POST', what: 'gmail token exchange', form: { code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: 'authorization_code' } });   // ungated: consent-exchange
            if (!d.refresh_token) throw new ChannelError('vendor-error', 'no refresh_token returned — remove the app from myaccount.google.com/permissions and retry', { retryable: false });
            const tok = { access_token: String(d.access_token || ''), expiresAt: now() + Number(d.expires_in || 3600) * 1000, refresh_token: String(d.refresh_token), scopes: String(d.scope || SCOPE).split(/\s+/).filter(Boolean), email: null, clusterKey: cred.clusterKey || null,
              client: { id: String(clientId), key: cred.credentialKey || null, ...sealSecret(clientSecret) } };   // B-166e: the client this token answers to (its secret sealed)
            // verify r6: A CONSENT MUST NAME ITS ACCOUNT — a token the profile read could not name bound nothing (the
            // record then took anyone's next consent) and, on a bound record, landed unjudged; refused, nothing stored
            try {
              const me = await callJson(fetchFn, `${API}/profile`, { what: 'gmail profile', headers: { Authorization: `Bearer ${tok.access_token}` } });   // ungated: consent-profile
              tok.email = looksLikeEmail(me.emailAddress) ? String(me.emailAddress).trim().toLowerCase() : null;   // verify r7: whitespace / a bare word is NOBODY
              mailbox.self = tok.email;
            } catch (e) { throw new ChannelError('vendor-error', namelessSentence('Google', `profile: ${(e && e.message) || e}`), { retryable: false, detail: { nameless: true } }); }   // rate-ok: consent-profile
            if (!tok.email) throw new ChannelError('vendor-error', namelessSentence('Google', 'the profile carried no email address'), { retryable: false, detail: { nameless: true } });
            // verify r7: `consent.cancelled` — the door refuses, INSIDE its serialized write, a consent whose flow was
            // cancelled meanwhile (a disconnect / cancel / newer sign-in used to be undone by this write landing late)
            if (tokens) await tokens.write(tok, { expiresAt: null, scopes: tok.scopes, user: tok.email, consent: { cancelled } });
            return { ok: true, user: tok.email, scopes: tok.scopes };
          },
          onDone: deps.onAuthDone ? (r) => deps.onAuthDone(adapterId, r) : null,
        });
      },
      async finish(flowId, url) {
        if (!oauth) throw new ChannelError('not-supported', 'gmail.auth.finish: no OAuth loopback was handed to this adapter', { retryable: false });
        const r = await oauth.forwardCallback(flowId, url);
        return { ok: r.ok, error: r.error || null, record: r.result || null };
      },
    },

    /** Threads under the include query. Titles come from ONE bounded batch
     *  of metadata reads per call; an untitled thread shows its snippet
     *  until its turn comes. */
    /** lane channel-feed-authority: THE AUTHORITATIVE CHANGE FEED (`caps.changeFeed`) — the pass's ONE history.list (the
     *  per-thread `history()` reads after it reuse its memo) → `changed` = every thread that gained a message since the
     *  cursor. A changed thread the engine has not NAMED (a new thread, most often) is listed the way discovery lists it —
     *  the head page of the listing's own query, newest first — so the feed never births a thread outside the query; one
     *  the head page does not hold is dropped (the cold discovery walk is its net). `mustWalk` = the cursor was reseeded:
     *  the engine walks the listing (above), never a read per thread. */
    async changes() {
      mailbox.at = 0;   // the feed's call IS the pass's sync
      const mb = await syncMailbox();
      const fresh = mb.mustWalk ? [] : [...mb.changed].filter((id) => !named(id));
      let conversations = [];
      if (fresh.length) {
        const head = await this.listConversations({ limit: 100 });
        const listed = new Set(head.conversations.map((c) => c.id));
        conversations = head.conversations.filter((c) => fresh.includes(c.id));
        let dropped = 0;
        for (const id of fresh) if (!listed.has(id) && mb.changed.delete(id)) dropped++;
        if (dropped) persistCursor();
      }
      return { changed: [...mb.changed], conversations, mustWalk: mb.mustWalk === true, pages: Math.max(1, Number(mb.walkPages) || 1) };
    },
    // B-5ab4 unit 3, C2 (主开发 r9356): THE WALK's two reads, on this adapter's ONE request door (`api`: the pace, the meter, the
    // vendor's stop) and on endpoints the adapter already reads — no new vendor call site. A page of the threads THE ACCOUNT's OWN
    // MAILBOX SETTING COVERS (主开发 r9469, the round's must: the walk fetches what the setting covers, no more — the same query the
    // live listing uses, as the setting stands NOW; a setting changed since the walk's page token was given lists from the top under
    // the new query, `restarted`), ids only (threads.list answers {id, snippet, historyId}); and a thread's NAME through discovery's own
    // naming read (nameFor: its FIRST message, 20 units — r9356 fork 2; the thread's metadata, 40, only when that message is gone, its
    // earliest remaining date then), uncached. Never the reseed's state.
    async allMailPage({ cursor = null, limit = 100, listedBy = null } = {}) {
      const q = query();
      const restarted = !!(cursor && listedBy != null && String(listedBy) !== q);   // a token of another query is never handed on
      const p = new URLSearchParams({ q, maxResults: String(Math.min(100, Math.max(1, Number(limit) || 100))) });
      if (cursor && !restarted) p.set('pageToken', String(cursor));
      // a kept page token the vendor no longer honours is typed in its own word, as the listing's (the walk lists from the top again)
      const d = await api(`/threads?${p}`, { what: 'gmail threads (all mail)' }).catch((e) => { if (cursor && e && e.code === 'vendor-error' && e.detail && e.detail.status === 400 && /page ?token/i.test(String(e.message))) e.detail.cursorRefused = true; throw e; });
      // r9523: the setting this page was listed under, in its own three fields (the card names what an ended walk fetched)
      const o = record.options || {};
      return { ids: (d.threads || []).filter((t) => t && t.id).map((t) => String(t.id)), next: d.nextPageToken ? String(d.nextPageToken) : null, query: q, restarted, as: { scope: scopeOf(o), labels: String(o.labels || ''), query: String(o.query || '') } };
    },
    async nameThread(convId) {
      const n = await nameFor(convId, { keep: false });
      return { id: String(convId), title: n.title, participants: n.participants, lastAt: n.lastAt };
    },
    async listConversations({ cursor = null, limit = 100 } = {}) {
      const p = new URLSearchParams({ q: query(), maxResults: String(Math.min(100, Math.max(1, Number(limit) || 100))) });
      if (cursor) p.set('pageToken', String(cursor));
      // lane discovery-cursor-persist: the vendor's own word for a kept listing cursor it no longer honours (400 "Invalid pageToken")
      const d = await api(`/threads?${p}`, { what: 'gmail threads' }).catch((e) => { if (cursor && e && e.code === 'vendor-error' && e.detail && e.detail.status === 400 && /page ?token/i.test(String(e.message))) e.detail.cursorRefused = true; throw e; });
      const items = (d.threads || []).filter((t) => t && t.id);
      // lane channel-feed-authority: THE RESEED WALK (an expired cursor, a CHANGED_CAP overflow, a first connect) — threads.list
      // answers each thread's historyId, so a thread is judged against the LOST cursor right here: newer ⇒ named changed (the
      // feed's next pass reads it), else walked (nothing to read). No per-thread read rides the walk; a complete walk ends it.
      if (!mailbox.mustWalk) mailbox.walkHead = false;
      if (mailbox.mustWalk) {
        for (const t of items) {
          const id = String(t.id);
          // B-2f6c: a walk with NO lost cursor (the cursor itself was lost — a wiped state) cannot judge a thread by its
          // historyId: a thread the engine already HOLDS is read once (its anchor keeps the read to what is new), only a
          // thread it never held is walked (its birth reads it) — every known thread used to be walked: its news never read
          if (mailbox.walkFrom ? (t.historyId && Number(t.historyId) > Number(mailbox.walkFrom)) : holds(id)) mailbox.changed.add(id);
          else mailbox.walked.add(id);
        }
        // complete = from the listing's FIRST page to its last under this walk (a reseed mid-listing waits for the next walk)
        if (!cursor) mailbox.walkHead = true;
        if (!d.nextPageToken && mailbox.walkHead) { mailbox.mustWalk = false; mailbox.walkFrom = null; mailbox.walkHead = false; }
        persistCursor();
      }
      let budget = META_PER_LIST;
      const conversations = [];
      for (const t of items) {
        const id = String(t.id);
        let m = meta.get(id);
        if (m && now() - m.at >= META_TTL_MS) m = null;
        // lane gmail-quota-share: a thread the engine already NAMED is never re-read by discovery (the restart / the 6 h
        // memo re-read ten titles a page, 400 units, at every listing) — its stand-in keeps the stored name
        const keep = !m && named(id);
        if (!m && !keep && budget > 0) {
          budget--;
          // verify r3 (the vendor-budget class, the Gmail twin of r2 F1): a RATE refusal on a title read used to be swallowed —
          // the listing went on reading the next titles into the vendor's stop (ten of ten refused) and the pass resolved ok,
          // so the account's rate ladder never saw it; now the READ's 429 is the pass's (the discovery cursor is kept)
          try { m = await nameFor(id); } catch (e) {
            if (e instanceof ChannelError && (e.code === 'auth-expired' || e.code === 'rate-limited')) throw e;
            // verify r4 F2: a vendor 5xx on a title read is the vendor's STOP too (its Retry-After rides the failure ladder) — thrown; a network
            // blip is not a stop, but the rest of this listing's titles wait for the next pass (it used to send nine more reads into a
            // dead connection / a 503 window while the pass resolved ok)
            if (e instanceof ChannelError && e.code === 'transport' && e.detail && Number(e.detail.status) >= 500) throw e;
            budget = 0; m = null;
          }
        }
        conversations.push(makeConversation({
          id, vendorId: id,
          title: (m && m.title) || String(t.snippet || id).slice(0, 120) || id,
          kind: 'thread',
          participants: (m && m.participants) || '',
          lastAt: (m && m.lastAt) || null,
          standIn: !m,
        }));
      }
      const next = d.nextPageToken ? String(d.nextPageToken) : null;
      return { conversations, cursor: next, complete: !next };
    },

    /** Membership = the thread is readable by this account (one metadata
     *  read); a 404 is `read:'no'` with the reason. Never wider than caps:
     *  sending is offered ONLY while the held token carries a scope that
     *  covers drafts + sending (`gmail.compose`; P4 / R4 verify), else `[]`
     *  with `send-scope-not-granted` — a `gmail.send`-only token cannot
     *  create the draft a reply rides. */
    /*  lane gmail-reply-known (2026-10-05): a thread THIS account's own listing returned (`listed`, the engine's
     *  index row under this account) needs no vendor call — the listing is the membership evidence, the send row is
     *  the held token's scopes, and the thread's existence is proven at PROPOSE anyway (replyEnvelope → a 404 ⇒
     *  `reply-anchor-elsewhere`). The metadata read stays for an id the account never listed (`not-a-member`). */
    async convCaps(convId, { listed = false } = {}) {
      if (listed === true) return { read: 'yes', ...sendCapsOf(((readToken().token || {}).scopes) || []), at: now(), source: 'listing' };
      try {
        await metaFor(convId);
        return { read: 'yes', ...sendCapsOf(((readToken().token || {}).scopes) || []), at: now() };
      } catch (e) {
        if (e instanceof ChannelError && (e.code === 'not-found' || e.code === 'forbidden')) return { read: 'no', sendAs: [], why: 'not-a-member', at: now() };
        throw e;
      }
    },

    /**
     * THE TWO-PHASE SEND (P4, §9.4). Phase 0: the anchor message's headers
     * (ONE metadata read of the thread) decide To / Subject / threading.
     * Phase 1: `drafts.create` in the thread — the DURABLE HANDLE, handed to
     * `onHandle` and awaited BEFORE phase 2 so the engine persists it. Phase
     * 2: `drafts.send`. A transport failure in phase 1 is a refusal (nothing
     * was sent; at worst a stray draft, said in `detail`); in phase 2 it is
     * `detail.lost` with the handle (the draft may have gone out).
     */
    /**
     * WHO THIS REPLY GOES TO (r6 verify F3), asked when the reply is PROPOSED:
     * ONE metadata read of the thread, the anchor = the message the ENGINE
     * picked from its own store (`anchorId`, never "the newest now") — absent
     * from the thread ⇒ `not-found` (`reply-anchor-elsewhere`) — and its
     * headers through `replyHeaders`. The engine stores the answer on the
     * proposal, the card shows it, `send` sends to exactly it.
     */
    async replyEnvelope(convId, { anchorId = null, all = false } = {}) {
      const msgs = await anchorThread(convId);
      const anchor = anchorId ? msgs.find((m) => String(m.id) === String(anchorId)) : null;
      if (!anchor) throw new ChannelError('not-found', `gmail: message ${String(anchorId || '').slice(0, 80)} is not in thread ${convId} — a reply answers a message of its own thread`, { retryable: false, detail: { why: 'reply-anchor-elsewhere', anchorId: anchorId ? String(anchorId) : null } });
      // verify r2 (B-a085): Gmail lists an unsent DRAFT among the thread's messages (the sync stores it, isSelf) — it is no
      // message anybody received, and answering it addressed ITS unsent To / Cc (a forward being written to counsel), direct
      if ((Array.isArray(anchor.labelIds) ? anchor.labelIds : []).includes('DRAFT')) throw new ChannelError('not-found', `gmail: message ${anchor.id} is your unsent draft — a reply answers a message that was sent or received (name one with --to <message id>)`, { retryable: false, detail: { why: 'reply-anchor-draft', anchorId: String(anchor.id) } });
      const h = replyHeaders(anchor, selfEmail(), { all: all === true });
      if (h.tooLong) throw new ChannelError('vendor-error', `gmail: the message ${anchor.id} lists recipients over ${ADDRESS_LIST_MAX} characters — a reply to everyone is refused (nothing was created)`, { retryable: false, detail: { why: 'reply-all-too-long', anchorId: String(anchor.id) } });
      if (!h.to) throw new ChannelError('vendor-error', `gmail: the anchor message ${anchor.id} names no recipient to reply to`, { retryable: false, detail: { anchorId: String(anchor.id) } });
      // B-a085: `all` is ECHOED — the engine refuses a reply-all whose answer does not say it resolved everyone
      return { anchorId: String(anchor.id), to: h.to, cc: h.cc, subject: h.subject, inReplyTo: h.inReplyTo, references: h.references, ...(h.all ? { all: true } : {}) };
    },
    /**
     * THE FACTS OF A STORED THREAD (lane message-facts, B-f066): ONE `threads.get?format=metadata` through the gate (the
     * read `anchorThread` makes, with the fact headers) → `{facts: {[messageId]: [...]}}` for EVERY message of the thread.
     * Asked only by the engine's `messageFacts` — a person's Details click on a message stored before its facts (never at
     * ingest, never by an agent's read); the engine writes the answer to the side log once.
     */
    async factsOf(convId) {
      const q = FACT_HEADERS.map((x) => `metadataHeaders=${encodeURIComponent(x)}`).join('&');
      const t = await api(`/threads/${encodeURIComponent(convId)}?format=metadata&${q}`, { what: 'gmail thread facts' });
      const msgs = (Array.isArray(t.messages) ? t.messages : []).filter((m) => m && m.id)
        .sort((a, b) => (Number(a.internalDate) || 0) - (Number(b.internalDate) || 0) || String(a.id).localeCompare(String(b.id)));
      const threadSubject = msgs.length ? header(msgs[0].payload && msgs[0].payload.headers, 'Subject') || null : null;
      const self = selfEmail();
      const out = {};
      for (const m of msgs.slice(0, 500)) out[String(m.id)] = factsFromHeaders(m.payload && m.payload.headers, { selfEmail: self, threadSubject, sent: sentLabel(m) });
      return { facts: out };
    },

    async send(convId, { text, replyTo = null, idemKey, as = 'user', onHandle = null, envelope = null, attachments = null } = {}) {
      if (as !== 'user') throw new ChannelError('send-not-available', `gmail: sending as '${as}' is not declared (caps.sendAs: user)`, { retryable: false, detail: { sendAs: caps.sendAs } });
      if (!hasReplyScope()) throw new ChannelError('forbidden', 'gmail: the held token carries no scope covering drafts + sending (gmail.compose) — reconnect to request it', { retryable: false, detail: { why: 'send-scope-not-granted', held: heldVerbs() } });
      // r6 verify F3: the recipients were decided when the reply was PROPOSED and shown on the card; nothing is
      // re-derived here — without them the send is refused by name (a reply proposed before this rule)
      const env = envelope && typeof envelope === 'object' ? envelope : null;
      if (!env || !env.anchorId || !env.to) throw new ChannelError('vendor-error', 'gmail: this reply carries no recipients resolved when it was proposed — nothing was sent (propose it again)', { retryable: false, detail: { why: 'reply-envelope-missing' } });
      if (replyTo && String(replyTo) !== String(env.anchorId)) throw new ChannelError('vendor-error', `gmail: the reply's recipients were resolved for message ${env.anchorId}, not ${String(replyTo).slice(0, 80)} — nothing was sent`, { retryable: false, detail: { why: 'reply-envelope-mismatch' } });
      const msgs = await anchorThread(convId);
      // the message it answers must still be in the thread — gone ⇒ refused by name, never another anchor
      const anchor = msgs.find((m) => String(m.id) === String(env.anchorId));
      if (!anchor) throw new ChannelError('not-found', `gmail: the message this reply answers (${env.anchorId}) is no longer in thread ${convId} — nothing was sent`, { retryable: false, detail: { why: 'reply-anchor-gone', anchorId: String(env.anchorId) } });
      const self = selfEmail();
      const h = { to: String(env.to), cc: env.cc ? String(env.cc) : null, subject: String(env.subject || ''), inReplyTo: env.inReplyTo || null, references: env.references || null };
      const raw = Buffer.from(buildMime({ from: self, to: h.to, cc: h.cc, subject: h.subject, inReplyTo: h.inReplyTo, references: h.references, text, attachments }), 'utf-8').toString('base64url');
      const [draftPath, draftBody] = rawRequest('/drafts', raw, { draft: true, threadId: convId });
      let d;
      try { d = await api(draftPath, { method: 'POST', what: 'gmail draft create', ...draftBody }); }
      catch (e) {
        if (e instanceof ChannelError && e.code === 'transport') throw new ChannelError('transport', `${e.message} — nothing was sent (a stray draft may exist)`, { retryable: true, detail: { ...(e.detail || {}), phase: 'draft', draftMayExist: true } });
        throw e;
      }
      const handle = { draftId: String((d && d.id) || ''), messageId: d && d.message && d.message.id ? String(d.message.id) : null, threadId: convId, at: now() };
      if (!handle.draftId) throw new ChannelError('vendor-error', 'gmail: drafts.create answered without a draft id', { retryable: false, detail: { phase: 'draft' } });
      if (typeof onHandle === 'function') await onHandle(handle);
      let s2;
      try { s2 = await api('/drafts/send', { method: 'POST', what: 'gmail draft send', json: { id: handle.draftId } }); }
      catch (e) {
        if (e instanceof ChannelError && e.code === 'transport') throw new ChannelError('transport', `${e.message} — the send request left and the answer was lost`, { retryable: true, detail: { ...(e.detail || {}), lost: true, phase: 'send', handle } });
        throw e;
      }
      return { ok: true, vendorMessageId: String((s2 && s2.id) || handle.messageId || ''), at: now(), sentAs: 'user', handle, threadId: (s2 && s2.threadId) || convId, anchorId: String(anchor.id) };
    },

    /** THE ACCOUNT's send identity for a NEW message (R4, B-6acc): the held
     *  token carries a scope covering `messages.send` (gmail.compose, or the
     *  legacy gmail.send) or it does not — no vendor call. */
    async composeCaps() {
      const send = hasComposeScope();
      return { sendAs: send ? ['user'] : [], why: send ? null : 'send-scope-not-granted', at: now() };
    },
    /**
     * COMPOSE A NEW MESSAGE (R4, B-6acc — the owner: "给我一个agent使用我的
     * gmail 的能力，让它能读取和发送邮件"). ONE request: `messages.send`
     * with a fresh RFC-822 message (no threadId — Gmail starts a thread),
     * under `gmail.compose` (the consent's scope) or a legacy `gmail.send`.
     * The message carries its own `Message-ID` built from the idempotency
     * key AND an `X-VibeSpace-Proposal: <idemKey>` header — the durable
     * handle handed to `onHandle` BEFORE the request. When the answer is
     * lost, `reconcile` looks for the Message-ID in the SENT mail
     * (`rfc822msgid:`) and, should Gmail have rewritten it, for the proposal
     * header among the SENT messages to the first recipient since the
     * attempt (R4 verify: the idempotency never depends on the Message-ID
     * surviving). A transport failure after the request left is `detail.lost`.
     */
    async compose({ to = [], cc = [], subject = '', text, idemKey, as = 'user', onHandle = null, attachments = null } = {}) {
      if (as !== 'user') throw new ChannelError('send-not-available', `gmail: sending as '${as}' is not declared (caps.sendAs: user)`, { retryable: false, detail: { sendAs: caps.sendAs } });
      if (!hasComposeScope()) throw new ChannelError('forbidden', 'gmail: the held token carries no scope covering sending (gmail.compose) — reconnect to request it', { retryable: false, detail: { why: 'send-scope-not-granted', held: heldVerbs() } });
      const self = selfEmail();
      const domain = (String(self || '').split('@')[1] || 'localhost').replace(/[^A-Za-z0-9.-]/g, '') || 'localhost';
      const messageId = `<${String(idemKey || '').replace(/[^A-Za-z0-9._-]/g, '') || 'msg'}.${Buffer.from(String(idemKey || '') + String(subject)).toString('hex').slice(0, 12)}@${domain}>`;
      const toList = (Array.isArray(to) ? to : [to]).filter(Boolean);
      const ccList = (Array.isArray(cc) ? cc : [cc]).filter(Boolean);
      if (!toList.length) throw new ChannelError('vendor-error', 'gmail: a new message needs at least one recipient', { retryable: false });
      const proposalHeader = String(idemKey || '').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 120) || null;
      const raw = Buffer.from(buildMime({ from: self, to: toList.join(', '), cc: ccList.length ? ccList.join(', ') : null, subject, messageId, text, extraHeaders: proposalHeader ? { [PROPOSAL_HEADER]: proposalHeader } : null, attachments }), 'utf-8').toString('base64url');
      const handle = { messageIdHeader: messageId, proposalHeader, to: toList[0], at: now(), compose: true };
      if (typeof onHandle === 'function') await onHandle(handle);
      let s2;
      const [sendPath, sendBody] = rawRequest('/messages/send', raw);
      try { s2 = await api(sendPath, { method: 'POST', what: 'gmail send (new message)', ...sendBody }); }
      catch (e) {
        if (e instanceof ChannelError && e.code === 'transport') throw new ChannelError('transport', `${e.message} — the send request left and the answer was lost`, { retryable: true, detail: { ...(e.detail || {}), lost: true, phase: 'send', handle } });
        throw e;
      }
      return { ok: true, vendorMessageId: String((s2 && s2.id) || ''), threadId: (s2 && s2.threadId) ? String(s2.threadId) : null, at: now(), sentAs: 'user', handle };
    },

    /**
     * A LOST OUTCOME ONLY (§9.4). With the persisted handle: `drafts.get` —
     * still there ⇒ never sent ⇒ discarded (it would otherwise sit in the
     * user's Drafts as a stale duplicate) ⇒ `landed:false`; gone ⇒ the thread
     * must hold our SENT message (by the draft's message id, else any SENT
     * message from us since the send) ⇒ `landed:true`; neither ⇒ `unknown`.
     * Without a handle (the crash came before phase 1's handle was persisted)
     * the drafts list is searched for one in this thread first.
     */
    async reconcile(convId, { idemKey, sentAt = null, handle = null, text = null, compose = null } = {}) {
      const since = (Number(sentAt) || now()) - 60e3;
      // R4 (B-6acc): a COMPOSED message has no thread to look in — its own
      // Message-ID (the handle) is searched in the SENT mail; found ⇒ landed,
      // not found ⇒ honestly unknown (Gmail search lags; absence is no proof)
      if (compose) {
        const mid = handle && handle.messageIdHeader ? String(handle.messageIdHeader) : null;
        const ph = handle && handle.proposalHeader ? String(handle.proposalHeader) : (String(idemKey || '').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 120) || null);
        const firstTo = (handle && handle.to) || (compose && Array.isArray(compose.to) ? compose.to[0] : null) || null;
        if (!mid && !(ph && firstTo)) return { unknown: true, reason: 'the composed message has no recorded Message-ID or proposal header to look for', detail: { how: 'no-handle' } };
        try {
          // ① our Message-ID in the sent mail (Gmail kept it)
          if (mid) {
            const l = await api(`/messages?${new URLSearchParams({ q: `in:sent rfc822msgid:${mid.replace(/^<|>$/g, '')}`, maxResults: '5' })}`, { what: 'gmail sent search (reconcile)' });
            const m = (l.messages || [])[0];
            if (m && m.id) return { landed: true, vendorMessageId: String(m.id), at: null, detail: { how: 'message-id-in-sent', threadId: m.threadId ? String(m.threadId) : null } };
          }
          // ② the proposal header among the SENT messages to the first
          // recipient since the attempt (bounded: the 10 newest), read one
          // metadata header each — identity by witness, never by position
          if (ph && firstTo) {
            const after = Math.max(0, Math.floor(since / 1000));
            const l2 = await api(`/messages?${new URLSearchParams({ q: `in:sent to:${firstTo} after:${after}`, maxResults: '10' })}`, { what: 'gmail sent search (reconcile, by recipient)' });
            for (const m of (l2.messages || []).slice(0, 10)) {
              if (!m || !m.id) continue;
              const g = await api(`/messages/${encodeURIComponent(String(m.id))}?format=metadata&metadataHeaders=${PROPOSAL_HEADER}`, { what: 'gmail message headers (reconcile)' });
              if (header(g.payload && g.payload.headers, PROPOSAL_HEADER) === ph) return { landed: true, vendorMessageId: String(m.id), at: Number(g.internalDate) || null, detail: { how: 'proposal-header-in-sent', threadId: g.threadId ? String(g.threadId) : (m.threadId ? String(m.threadId) : null) } };
            }
          }
          return { unknown: true, reason: 'no sent message carries this Message-ID or proposal header yet (search can lag — check the Sent folder)', detail: { how: 'not-found-in-sent' } };
        } catch (e) { if (e instanceof ChannelError && e.code === 'rate-limited') throw e; return { unknown: true, reason: `the sent mail could not be searched: ${(e && e.message) || e}`, detail: { how: 'search-failed' } }; }   // verify r3: a RATE refusal inside the owner's reconcile is thrown (the account's), never an `unknown` that invites the next press into the stop
      }
      let draftId = handle && handle.draftId ? String(handle.draftId) : null;
      if (!draftId) {
        try {
          const l = await api('/drafts?maxResults=100', { what: 'gmail drafts list' });
          const mine = (l.drafts || []).find((x) => x && x.message && String(x.message.threadId) === String(convId));
          if (mine) draftId = String(mine.id);
        } catch (e) { if (e instanceof ChannelError && e.code === 'rate-limited') throw e; return { unknown: true, reason: `the drafts could not be listed: ${(e && e.message) || e}`, detail: { how: 'list-failed' } }; }
      }
      if (draftId) {
        let exists = null;
        try { await api(`/drafts/${encodeURIComponent(draftId)}?format=minimal`, { what: 'gmail draft get' }); exists = true; }
        catch (e) {
          if (e instanceof ChannelError && e.code === 'rate-limited') throw e;   // verify r3
          if (e instanceof ChannelError && e.code === 'not-found') exists = false;
          else return { unknown: true, reason: `the draft could not be read: ${(e && e.message) || e}`, detail: { how: 'draft-get-failed', draftId } };
        }
        if (exists) {
          let discarded = false;
          try { await api(`/drafts/${encodeURIComponent(draftId)}`, { method: 'DELETE', what: 'gmail draft delete' }); discarded = true; } catch (e) { if (e instanceof ChannelError && e.code === 'rate-limited') throw e; }   // verify r3
          return { landed: false, reason: `the draft was never sent${discarded ? ' — it has been discarded' : ' (it could not be discarded; delete it by hand)'}`, detail: { how: 'draft-still-exists', draftId, discarded } };
        }
      }
      try {
        const t = await api(`/threads/${encodeURIComponent(convId)}?format=metadata&metadataHeaders=From&metadataHeaders=Message-ID`, { what: 'gmail thread (reconcile)' });
        const self = selfEmail();
        const msgs = (Array.isArray(t.messages) ? t.messages : []).filter((m) => m && m.id);
        const byId = handle && handle.messageId ? msgs.find((m) => String(m.id) === String(handle.messageId)) : null;
        const cand = byId || msgs
          .filter((m) => (Array.isArray(m.labelIds) ? m.labelIds : []).includes('SENT') && (Number(m.internalDate) || 0) >= since && (!self || parseAddress(header(m.payload && m.payload.headers, 'From')).id === self))
          .sort((a, b) => (Number(b.internalDate) || 0) - (Number(a.internalDate) || 0))[0];
        if (cand) return { landed: true, vendorMessageId: String(cand.id), at: Number(cand.internalDate) || null, detail: { how: byId ? 'draft-message-id' : 'sent-in-thread', draftId } };
        return { unknown: true, reason: draftId ? 'the draft is gone but no sent message of yours is in the thread since the send' : 'no draft and no sent message of yours in the thread since the send', detail: { how: 'no-evidence', draftId } };
      } catch (e) { if (e instanceof ChannelError && e.code === 'rate-limited') throw e; return { unknown: true, reason: `the thread could not be read: ${(e && e.message) || e}`, detail: { how: 'thread-failed', draftId } }; }
    },

    /**
     * ONE thread's messages newer than the anchor, oldest-first, at most
     * `limit` per call; the SAME pass continues with the anchor it returned.
     * `history.list` decides whether the thread is fetched at all: with an
     * anchor and a mailbox cursor that names no change for this thread the
     * answer is an EMPTY COMPLETE page and no vendor request beyond the one
     * shared sync. A thread the vendor no longer serves is SKIPPED (empty,
     * complete, said once) — a dead id never freezes the pass (§6.3).
     */
    async history(convId, { anchor = null, limit = 50 } = {}) {
      const size = Math.min(100, Math.max(1, Number(limit) || 50));
      const mb = await syncMailbox();
      // the OTHER threads the mailbox names (a HINT: the engine makes them due
      // now, so new mail in a cold thread does not wait for its own cadence)
      const hint = () => [...mb.changed].filter((id) => id !== convId).slice(0, 500);
      if (anchor && !mb.changed.has(convId) && !threads.has(convId) && (mb.walked.has(convId) || !mb.mustWalk)) {
        return { records: [], anchor, reachedAnchor: true, complete: true, changed: hint() };
      }
      // lane gmail-anchor-churn: a HELD thread (its anchor kept vanishing) is not read on a mere mention — it stays in
      // `changed` and is read once a delivered/sent message joins it, the hold's hour passes, or a reseed owes it a walk
      if (anchor && anchorHeld(convId) && !threads.has(convId) && (mb.walked.has(convId) || !mb.mustWalk)) {
        return { records: [], anchor, reachedAnchor: true, complete: true, changed: hint() };
      }
      let t;
      try { t = await threadFull(convId); }
      catch (e) {
        if (e instanceof ChannelError && e.code === 'not-found') {
          log.warn && log.warn(`[channels] gmail: thread ${convId} is no longer served — skipped (the pass continues)`);
          mailbox.changed.delete(convId);
          return { records: [], anchor, reachedAnchor: true, complete: true };
        }
        throw e;
      }
      const msgs = (Array.isArray(t.messages) ? t.messages : []).filter((m) => m && m.id)
        .sort((a, b) => (Number(a.internalDate) || 0) - (Number(b.internalDate) || 0) || String(a.id).localeCompare(String(b.id)));
      let idx = -1;
      if (anchor) {
        idx = msgs.findIndex((m) => String(m.id) === String(anchor));
        if (idx < 0) anchorLost(convId, anchor);   // said once per vanished id, bounded (B-3081)
        else lost.delete(convId);
      }
      const pending = msgs.slice(idx + 1);
      const page = pending.slice(0, size);
      const drained = page.length === pending.length;
      if (drained) { if (mailbox.changed.delete(convId)) persistCursor(); mailbox.walked.add(convId); threads.delete(convId); }
      const self = selfEmail();
      const threadSubject = msgs.length ? header(msgs[0].payload && msgs[0].payload.headers, 'Subject') || null : null;   // lane message-facts: a message's own subject is a fact only when it differs
      return {
        records: page.map((m) => toRecord(adapterId, convId, m, { selfEmail: self, onBody: holdBody, threadSubject })),
        // lane gmail-anchor-churn (B-3081): a DRAINED thread anchors on its newest message the vendor will keep (never a
        // draft or trash — the newest id used to be a draft the next save replaced: a re-read + a warn every poll); a page
        // mid-walk hands back its own last id (the SAME pass continues from there)
        anchor: drained ? anchorOf(msgs, anchor) : String(page[page.length - 1].id),
        reachedAnchor: drained,
        complete: drained,
        changed: hint(),
      };
    },

    /**
     * THE OWNER'S FULL SEARCH, ONE PAGE (design 010 S6): `messages.list` with the words as `q` over the WHOLE mailbox
     * (never the record's scope query — the point is the mail outside it), ≤ SEARCH_PAGE ids on its `pageToken`. The
     * answer is judged as a page (not an object, a `messages` that is not a list, more ids than a page ⇒ refused). Then
     * the engine's two HINTS per id, BEFORE any read: `shows(convId)` false — the caller may not see that thread ⇒
     * dropped, NO read of any kind (an agent's `--full`: neither the vendor's units nor the local log, so no timing
     * counts it — the page's `unshown` names its thread, for the engine's EXISTENCE answer only); `storedAt(convId,
     * vendorId)` > 0 — the local copy holds it ⇒ the hit at its stored instant, NO read (section one shows it; the merge
     * drops it).
     * Every other id = ONE `messages.get format=metadata` (From only): the instant (`internalDate`), the sender's address
     * and Gmail's `snippet` through THE ONE snippet reader (`SR.snippetOf`: cut, markup, entities, the name door, ≤ 400).
     * A message gone between the list and its read (404) is counted malformed; a RATE refusal re-throws (the engine
     * backs the account's search off).
     */
    async search({ query, pageToken = null, storedAt = null, shows = null } = {}) {
      // verify r1 (V2): a caller limited by reach (`shows`) asks WORDS — each one quoted, so Gmail's operators are inert
      // (`OR`, `from:`, `after:`, `label:` …): with them `(from:x after:y) OR <a word of a visible mail>` made that mail's
      // place on the page count the hidden mail the operators named. Its ids page is wide (SEARCH_IDS_NARROW, same price).
      const narrow = typeof shows === 'function';
      const words = String(query || '').trim().slice(0, SR.QUERY_MAX);
      const q = narrow ? words.split(/\s+/).map((w) => w.replace(/"/g, '')).filter(Boolean).map((w) => `"${w}"`).join(' ') : words;
      if (!q) return { hits: [], next: null, malformed: 0 };
      const max = narrow ? SEARCH_IDS_NARROW : SEARCH_PAGE;
      const p = new URLSearchParams({ q, maxResults: String(max) });
      if (pageToken) p.set('pageToken', String(pageToken));
      const d = await api(`/messages?${p}`, { what: 'gmail message search' });
      const envelope = (field, why) => new ChannelError('vendor-error', `gmail message search: ${why} — not a search page`, { retryable: true, detail: { envelope: field } });
      if (!d || typeof d !== 'object' || Array.isArray(d)) throw envelope('body', 'the answer is not an object');
      if (d.messages !== undefined && d.messages !== null && !Array.isArray(d.messages)) throw envelope('messages', 'messages is not a list');
      const items = Array.isArray(d.messages) ? d.messages : [];
      if (items.length > max) throw new ChannelError('vendor-error', `gmail full search: ${items.length} messages for a page of ${max} — maxResults ignored`, { retryable: false, detail: { contract: 'page-size' } });
      const next = !narrow && typeof d.nextPageToken === 'string' && d.nextPageToken ? d.nextPageToken : null;
      const idOk = (v) => typeof v === 'string' && v.length > 0 && v.length <= 256 && /^[A-Za-z0-9_-]+$/.test(v);
      const hits = [];
      const unshown = new Map();   // lane channels-search-says-hidden: threadId → ids dropped unread (the engine asks only WHETHER)
      let malformed = 0;
      for (const it of items) {
        if (hits.length >= SEARCH_PAGE) break;   // a page shows ≤ SEARCH_PAGE hits (≤ that many reads) whatever the ids page
        if (!it || !idOk(it.id) || !idOk(it.threadId)) { malformed++; continue; }
        if (typeof shows === 'function' && !shows(it.threadId)) { unshown.set(it.threadId, (unshown.get(it.threadId) || 0) + 1); continue; }
        const held = typeof storedAt === 'function' ? Number(storedAt(it.threadId, it.id)) || 0 : 0;
        if (held > 0) { hits.push({ convId: it.threadId, vendorId: it.id, at: held, fromId: null, threadKey: null, snippet: null }); continue; }
        let m;
        try { m = await api(`/messages/${encodeURIComponent(it.id)}?format=metadata&metadataHeaders=From`, { what: 'gmail search hit' }); }
        catch (e) { if (e && e.code === 'rate-limited') throw e; if (!(e instanceof ChannelError && e.code === 'not-found')) throw e; malformed++; continue; }
        const at = Number(m && m.internalDate) || 0;
        if (!(at > 0) || String((m && m.threadId) || it.threadId) !== it.threadId) { malformed++; continue; }
        const from = parseAddress(header(m.payload && m.payload.headers, 'From'));
        hits.push({ convId: it.threadId, vendorId: it.id, at, fromId: from.id || null, threadKey: null, snippet: SR.snippetOf(typeof m.snippet === 'string' ? m.snippet : null) });
      }
      return { hits, next, malformed, ...(unshown.size ? { unshown: [...unshown] } : {}) };
    },

    /**
     * A HIT IN CONTEXT (design 010 S6, `context: 'thread'`): the mail's THREAD, read once (`threads.get format=full`,
     * the history's own read, 120 units at format=full — r9715) — no memo, no title cache, no formatted body held: the caller shows the records
     * for the dialog's life and stores nothing (F8). Ordered by (internalDate, id), ≤ SR.AROUND_MAX centred on the hit
     * (by its id, else the first message at or after its instant).
     */
    async around(convId, { vendorId = null, at = null } = {}) {
      const t = await api(`/threads/${encodeURIComponent(convId)}?format=full`, { what: 'gmail thread around' });
      const msgs = (t && Array.isArray(t.messages) ? t.messages : []).filter((m) => m && m.id && String(m.threadId || convId) === String(convId))
        .sort((a, b) => (Number(a.internalDate) || 0) - (Number(b.internalDate) || 0) || String(a.id).localeCompare(String(b.id)));
      let i = msgs.findIndex((m) => String(m.id) === String(vendorId));
      const target = i >= 0;
      if (i < 0) i = Math.max(0, msgs.findIndex((m) => (Number(m.internalDate) || 0) >= Number(at)));
      const from = Math.max(0, Math.min(i - Math.floor(SR.AROUND_MAX / 2) + 1, msgs.length - SR.AROUND_MAX));
      const win = msgs.slice(from, from + SR.AROUND_MAX);
      const self = selfEmail();
      return { records: win.map((m) => toRecord(adapterId, convId, m, { selfEmail: self })), requests: 1, facts: { before: Math.max(0, i - from), after: Math.max(0, from + win.length - i - 1), target } };
    },

    /**
     * ONE ATTACHMENT's bytes (2026-09-26): the record names the part
     * (`part:<partId>`), so the message is read once (`messages.get`, 20
     * units) and the part's inline data used, or its `attachmentId` fetched
     * (`attachments.get`, 20 more). A legacy id that IS an attachmentId is
     * fetched directly. Bounded at 100 MB.
     */
    /** D2 (lane channel-rich): the formatted body this adapter READ at ingest, TAKEN once by the engine
     *  (`persistHeldBodies`, or the route's first ask) — zero vendor units. */
    // B-dbe2 THE KEPT BODY (r9003): the engine derives an old record's text, and decodes a picture carried inside, from the kept body
    keptTextNeeded, keptTextMaybe, textFromBody, inlinePicture,
    /** U3c unit B (主开发 r11120 B2; the U3c list's 3): THE OLDER MAILS' RUN's ONE READ of a conversation — ONE fresh full read of the thread
     *  through the gate (token → pace → meter → send; never the 60 s memo: a memo's hit is no read), and no mailbox state touched (never
     *  history(): no cursor, no walk). → { mails: [{ id, html, plain, byId }], labels, calls } — `html` = the formatted part the read
     *  CARRIES (null: none; `byId` true where Gmail serves it by its own attachment id — not carried in the thread's read, never
     *  fetched here: the run tells such a mail apart, «part-by-id»); `plain` = the plain part carried inline (the engine's factOf reads it: the fact's rule in ONE place); `labels` = the
     *  union of the thread's labels (L8's coverage); `calls` = this read + every token refresh sent while it ran (another caller's refresh
     *  inside the window only OVER-counts). A fault is thrown as every read's (its status and reason in its detail). */
    async keptBodiesOf(convId) {
      const r0 = refreshCalls;
      const t = await api(`/threads/${encodeURIComponent(convId)}?format=full`, { what: 'gmail thread' });
      const msgs = Array.isArray(t && t.messages) ? t.messages : [];
      const labels = [...new Set(msgs.flatMap((m) => (m && Array.isArray(m.labelIds) ? m.labelIds.map(String) : [])))];
      const mails = msgs.filter((m) => m && m.id != null).map((m) => { const p = walkParts(m.payload || {}); return { id: String(m.id), html: p.html, plain: p.plain, byId: !p.html && !!p.htmlPart }; });
      return { mails, labels, calls: 1 + (refreshCalls - r0) };
    },
    /** U3c unit B (r11120): THE ACCOUNT's CHEAPEST LIVE READ (users.getProfile, 1 unit) — the run's «does the account answer» after an odd
     *  reply (r10280 (2)) → { ok: true, calls } (a token refresh sent meanwhile told among its calls); a fault is thrown as every read's */
    /** U3c unit B (主开发 r11190 4): THE LABELS LISTING for an account on the LABELS scope — ONE users.labels.list through the gate, the
     *  account's label NAMES mapped to their ids by the key the sync's query spells → { ids, missing, calls } (a name no label carries is said in
     *  missing; r11335 P3: two labels whose names read as one key give BOTH ids) */
    async labelIdsOf(names) {
      const r0 = refreshCalls;
      const d = await api('/labels', { what: 'gmail labels' });
      const byKey = new Map();   // r11335 P3: two labels that read as ONE key keep BOTH ids (neither one's conversations judged «outside»)
      for (const l of (d && Array.isArray(d.labels) ? d.labels : [])) { if (!l || l.id == null) continue; const k = labelKey(l.name || ''); if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(String(l.id)); }
      const want = (Array.isArray(names) ? names : []).map(String).filter((n) => n.trim());
      const ids = [...new Set(want.flatMap((n) => byKey.get(labelKey(n)) || []))];
      const missing = want.filter((n) => !byKey.has(labelKey(n)));   // r11290 M3: a name the listing does not find is said, never «outside»
      return { ids, missing, calls: 1 + (refreshCalls - r0) };
    },
    /** U3c unit B's cure (主开发 r11290 M3): THE SCOPE AS THIS ADAPTER READS IT — ONE meaning of the account's options, the sync's: its
     *  kind (scopeOf), and for the labels scope the names as queryOf splits them; an EMPTY labels field is the inbox (queryOf reads it as
     *  label:INBOX) → { kind: 'inbox' | 'all' | 'labels' | 'query', names } */
    oldMailScope() {
      const o = record.options || {};
      const kind = scopeOf(o);
      if (kind !== 'labels') return { kind, names: [] };
      const names = labelNamesOf(o);
      return names.length ? { kind: 'labels', names } : { kind: 'inbox', names: [] };
    },
    async liveRead() {
      const r0 = refreshCalls;
      await api('/profile', { what: 'gmail profile' });
      return { ok: true, calls: 1 + (refreshCalls - r0) };
    },
    heldAttachment(messageId, attachmentId) {
      const k = `${messageId}|${attachmentId}`;
      const h = held.get(k);
      if (!h) return null;
      held.delete(k); heldBytes -= h.data.length;
      return { data: h.data, mime: 'text/html', name: BODY_NAME };
    },
    async fetchAttachment(convId, { messageId, attachmentId, mime = null, name = null } = {}) {
      if (!messageId || !attachmentId) throw new ChannelError('not-found', 'gmail: an attachment needs its message id and part', { retryable: false });
      const id = String(attachmentId);
      let data = null, partMime = mime, partName = name;
      const fetchById = async (aid) => {
        const d = await api(`/messages/${encodeURIComponent(String(messageId))}/attachments/${encodeURIComponent(aid)}`, { what: 'gmail attachment' });
        return d && d.data ? Buffer.from(String(d.data).replace(/-/g, '+').replace(/_/g, '/'), 'base64') : Buffer.alloc(0);
      };
      if (id.startsWith('inline:')) {
        // B-dbe2 (主开发 r8909 (a)): a picture carried inside the formatted part — decoded ONLY from that message's formatted part on
        // this ask: the body this adapter still holds from the ingest (no vendor unit), else that one message read (format=full, the
        // ingest's own part: walkParts' html). The same walk as the ingest's names the same K; a K that is not offered, or a picture
        // whose type or size is not the row's, is not found
        const km = /^inline:([1-9][0-9]{0,3})$/.exec(id);
        if (!km) throw new ChannelError('not-found', 'gmail: no such picture in this mail', { retryable: false });
        let html = null;
        for (const [hk, hv] of held) if (hk.startsWith(`${messageId}|`)) { html = hv.data.toString('utf-8'); break; }
        if (html == null) html = walkParts((await api(`/messages/${encodeURIComponent(String(messageId))}?format=full`, { what: 'gmail message' })).payload).html;
        const pic = html == null ? null : inlinePicture(html, Number(km[1]));
        if (!pic || (mime && pic.mime !== String(mime).toLowerCase())) throw new ChannelError('not-found', `gmail: message ${messageId} carries no picture ${id} inside its formatted part`, { retryable: false });
        return { data: pic.data, mime: pic.mime, name: pic.name };
      }
      if (id.startsWith('part:')) {
        const partId = id.slice(5);
        const m = await api(`/messages/${encodeURIComponent(String(messageId))}?format=full`, { what: 'gmail message' });
        let part = null;
        const visit = (p) => { if (!p || part) return; if (String(p.partId) === partId) { part = p; return; } for (const c of p.parts || []) visit(c); };
        if (partId === 'root') part = (m && m.payload) || null;   // lane channel-rich: a single-part mail's body
        else visit(m && m.payload);
        if (!part) throw new ChannelError('not-found', `gmail: message ${messageId} has no part ${partId}`, { retryable: false });
        partMime = String(part.mimeType || partMime || '') || null;
        partName = part.filename || partName;
        const body = part.body || {};
        if (body.data) data = Buffer.from(String(body.data).replace(/-/g, '+').replace(/_/g, '/'), 'base64');
        else if (body.attachmentId) data = await fetchById(String(body.attachmentId));
        else data = Buffer.alloc(0);
      } else data = await fetchById(id);
      if (data.length > 100 * 1024 * 1024) throw new ChannelError('too-large', `gmail attachment: ${data.length} bytes is over the 100 MB bound`, { retryable: false });
      return { data, mime: partMime || null, name: partName || null };
    },
  };
}

/**
 * THE INTEGRATION TEST RUNNER (§14.2 `shape-only`, ZERO network): a Google
 * OAuth client cannot be exchanged for anything on its own (no
 * client-credentials grant), so the verdict is the client's SHAPE and the
 * authorization URL it would build. The row's caveat says the rest.
 */
async function integrationTest({ resolved } = {}) {
  const r = resolved || {};
  if (r.source === 'none' || !r.values) return { ok: false, error: `no OAuth client resolved for Gmail: ${r.why || (Array.isArray(r.missing) && r.missing.length ? `missing ${r.missing.join(', ')}` : 'nothing configured')}` };
  const id = String(r.values.clientId || ''), secret = String(r.values.clientSecret || '');
  if (!/\.apps\.googleusercontent\.com$/.test(id)) return { ok: false, error: `the resolved client id does not look like a Google OAuth client id (…apps.googleusercontent.com)${r.source === 'cluster' ? ` — check the cluster preset${r.clusterKey ? ` '${r.clusterKey}'` : ''}` : ''}` };
  if (secret.length < 8) return { ok: false, error: 'the resolved client secret is shorter than 8 characters' };
  const url = AUTH_URL + '?' + new URLSearchParams({ client_id: id, redirect_uri: 'http://127.0.0.1:0', response_type: 'code', scope: SCOPE, access_type: 'offline', prompt: 'consent', state: 'shape-only' });
  return { ok: true, detail: { source: r.source, clusterKey: r.clusterKey || null, clientId: id, authHost: new URL(url).host, scope: SCOPE } };
}

module.exports = {
  kind: KIND, caps, create, manifest: MANIFEST, api: API_ROW, API_ROW, consent: CONSENT, label: LABEL, integration: INTEGRATION, integrationTest, OPTIONS, UNGATED, RATE_OK, clientTypeOf,
  EGRESS, SCOPE, SCOPE_SEND, SCOPE_COMPOSE, SCOPE_MODIFY, SCOPE_MAIL, sendVerbsOf, PROPOSAL_HEADER, PUBSUB_SCOPE, TOKEN_URL, AUTH_URL, API, MAILBOX_MEMO_MS, THREAD_MEMO_MS, META_PER_LIST, NAME_READ_UNITS, unitsFor, queryOf, scopeOf, effectiveOptions,
  toRecord, walkParts, parseAddress, addressList, stripHtml, readHtml, inlinePicture, textFromBody, keptTextNeeded, keptTextMaybe, typedFailure, buildMime, replyHeaders, encodeHeader, encodeAddressHeader,
  rawRequest, JSON_RAW_MAX, UPLOAD_API,   // design 005 §2.B: the upload form past the JSON body's cap
  blocksOf, sendCapsOf,
  rawFacts, unavailableWords: UNAVAILABLE_WORDS,   // lane dc-channels-blocks
  factsFromHeaders, decodeWords, FACT_HEADERS,   // lane message-facts (B-f066)
  anchorOf, transientMessage, addIsNews, addDelivered, TRANSIENT_LABELS, LOST_HOLD_AT, LOST_WINDOW_MS, LOST_MAX,   // lane gmail-anchor-churn (B-3081)
  convCapsFromListing: true,   // lane gmail-reply-known: a listed thread's send row is answered from held facts (no vendor call)
};
// lane dc-channels-manifest (rv F2): the module IS the registered thing — register() validates every field the engine
// reads off it; `adapter` stays the module itself for the suites that register it by that name
module.exports.adapter = module.exports;
