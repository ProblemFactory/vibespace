'use strict';
/**
 * THE LARK / 飞书 READ ADAPTER (docs/design-communication-panel.zh.md §6.3,
 * §12.1, §13, §14.3; P1's first half). ORCH tier, the §4 contract.
 *
 * It owns exactly three things: vendor auth (a USER token minted by the
 * dual-mode loopback flow's FIXED mode — Lark redirects only to a URL
 * registered ahead of time, byte for byte, so the port and the URL are the
 * `lark` row's `setup.callbackUrl`, imported by src/oauth-loopback.js and
 * never spelled here), vendor paging (`im/v1/chats` for discovery,
 * `im/v1/messages` per tracked chat newest-first, PAGING TO THE STORED
 * ANCHOR — reading only the first page is a documented way to lose messages
 * silently, and the ops notes record a 300+-message day), and the vendor's
 * message shape (`body.content` is a JSON string per `msg_type`; `mentions`
 * carry `@_user_N` placeholders that are PER-MESSAGE ORDINALS, which
 * src/channel-record.js resolves against the record's own `mentions`).
 *
 * THE APP CREDENTIAL IS ASKED OF THE ONE RESOLVER, NEVER OF process.env:
 * `deps.resolveIntegration('lark')` (§14.3). `auth.state()` takes that answer
 * as an INPUT: a withdrawn app credential (an admin removed the cluster env,
 * the user cleared their keys) is `needs-credentials` however fresh the token
 * record looks, because a tenant token is minted from app id + secret on
 * every call and a user token is refreshed with them.
 *
 * SENDING (P4, §9.4 / §9.5 / §12.1): `caps.sendAs` is `['user']` — the
 * platform CAN send as the user — and `convCaps` NARROWS it to `[]` with
 * `why:'send-scope-not-granted'` until the HELD token carries both send
 * scopes (`im:message` + `im:message.send_as_user`, a DOT: the console
 * reports the colon spelling only as "no such permission"), which is one
 * re-consent after the app's version publish. `send()` posts ONE text message
 * (or ONE reply) with the vendor's `uuid` = the proposal id (≤ 50 chars —
 * hashed past that), which the vendor dedups for ONE HOUR to at most one
 * successful send; a transport failure AFTER the request left is reported
 * `detail.lost` (the vendor may have processed it) — never a refusal. The
 * response's `sender.sender_type` is returned as `observed` — THE IDENTITY
 * PROOF the design's §21 item 3 asks for — while `identityMarking` stays
 * `unknown` in this declaration until a real send has been read (then it is
 * flipped here, with the text). `reconcile()` (a lost outcome only) scans the
 * chat newest-first back to the send instant for our own text, re-issues the
 * SAME uuid inside the hour (safe by construction), and answers
 * `landed:false` only when a COMPLETE scan past the hour holds nothing.
 *
 * THE PUSH LANE IS THE `live` HALF (src/channels/live/lark.js — the official
 * SDK's long connection over the APP credential): `caps.receive` is `push`,
 * but WHICH lane carries a conversation, and whether push may carry CONTENT
 * or only kick the cursor, is `laneState()`'s answer alone (DEMOTED > LIVE >
 * CLAIM; the claim lives on the adapter record's `push.claimedExclusive`).
 * The lane normalizes through the SAME `toRecord()` the poll uses, so a
 * message that arrives both ways is one record (invariant 2).
 *
 * EVERY OUTBOUND HOST IS DECLARED in `EGRESS` (design §3.1): the egress census
 * (scripts/test-channels-egress.mjs) requires every `https://` literal in
 * this file to be one of them, and every declared one to be used.
 *
 * No `process.platform`, no `scanSources` — this is not a scan adapter.
 */
const crypto = require('crypto');
const diagnostics = require('diagnostics_channel');   // lane lark-refresh-stall r2: did the refresh's first byte leave (undici's sendHeaders)
const { AsyncLocalStorage } = require('async_hooks');
const { makeRecord, makeConversation, peerName, validateFacts } = require('../channel-record.js');   // peerName: THE name door (the .197 integration — the D3 app names pass it, lark-search-poll ④g)
const { ChannelError, walkLost, notConnectedError, vaultLockedWhy, holdsNone, retryAfterSeconds, sentSecrets, withoutSent, bodyChunks } = require('./index.js');
const Holds = require('./vendor-hold.js');   // lane lark-send-hold: the ACCOUNT's send hold (the one shape Slack's per-method hold uses)
const { namelessSentence } = require('../channel-identity.js');   // verify r6: a consent must name its account
const { createLarkLive, NAMES_WAIT_MS, UNAVAILABLE_WORDS, UNAVAILABLE_CAUSES, PUSH_SETUP } = require('./live/lark.js');
// §25 (2026-09-27): THE RENDER RUNGS — a vendor item → the typed block tree
// the window draws (a post's rich text kept, mentions as chips, a picture as
// the picture); `text` stays the agent-facing string.
const LM = require('./lark/mentions.js');   // B-82c2: Lark's half of the outbox's mention contract (PURE)
const Blocks = require('./lark/blocks.js');   // lane dc-channels-blocks: Lark's rungs live with Lark
const { blocksToPlain } = require('../channel-blocks.js');
// lane lark-search-poll (B-5aab): the change feed's PURE arithmetic — the hit shape, the declared unit, the ISO window
const Feed = require('../channel-feed.js');
const { budgetOf, paceOf } = require('../channel-settings.js');   // B-df40 part 3: the budget + pace rows are DECLARED there (the schema row, the engine bound and this caps all read it)
const MANIFEST = require('./lark/manifest.js');   // lane dc-channels-manifest: this vendor's declarations (PURE) — its settings table, integration row, option rows
const SR = require('../channel-search.js');   // design 010: THE snippet reader + the shape-only measurement (PURE)
const CR = require('../consent-road.js');   // lane pod-oauth-callback: WHERE the sign-in comes back (the instance's route / the loopback) + the route's state and page (PURE)

const KIND = 'lark';
const LABEL = 'Lark / 飞书';
/** The integration row this adapter consumes (§14.2's `consumers`). */
const INTEGRATION = 'lark';

/** The two brands of the same platform: Feishu (China) and Lark (international). */
const HOSTS = Object.freeze({
  feishu: { open: 'https://open.feishu.cn', accounts: 'https://accounts.feishu.cn', docs: 'https://open.feishu.cn' },
  lark: { open: 'https://open.larksuite.com', accounts: 'https://accounts.larksuite.com', docs: 'https://open.larksuite.com' },
});
const BRANDS = Object.freeze(Object.keys(HOSTS));
/** THE DECLARED EGRESS (§3.1): every host this file may construct a request to. */
const EGRESS = Object.freeze(['open.feishu.cn', 'accounts.feishu.cn', 'open.larksuite.com', 'accounts.larksuite.com', 'feishucdn.com', 'larksuitecdn.com']);   // + lane channel-avatars: the people's picture hosts
/** B-2198: THE RAW-API ROW (the one schema: src/channels/index.js validateApi) — Lark's facts for the raw API's fence,
 *  declared HERE beside `apiBearer`; the fence and the orchestrator read this row and name no vendor. */
const API_ROW = Object.freeze({
  label: 'Lark / Feishu',
  hosts: Object.freeze(['open.feishu.cn', 'open.larksuite.com']),
  docs: Object.freeze(['https://open.feishu.cn/document/server-docs/api-call-guide/calling-process/overview', 'https://open.larksuite.com/document/server-docs/api-call-guide/calling-process/overview']),
  // 主开发 r11562 (lane card-door-in-chat): A POST READS ONLY WHERE THE VENDOR's OWN PAGE SAYS THAT PATH READS — each path NAMED,
  // anchored at both ends (an id segment as `[^/]+`), the page and its own words beside it; ANY OTHER POST IS A WRITE (not known
  // is a write). The release matched a segment anywhere (/search, /batch_get, /query, /list): the search connector's writes —
  // a schema, a data source, an item indexed (/open-apis/search/v2/…) — ran as reads under the Read tier. The pages are read at
  // open.feishu.cn, the row's first host
  readByPost: Object.freeze([
    /^\/open-apis\/search\/v2\/message$/,   // https://open.feishu.cn/document/server-docs/search-v2/suite-search/create «搜索消息» — «用户可以通过关键字搜索可见消息，可见性和套件内搜索一致。»
    /^\/open-apis\/search\/v2\/app$/,   // https://open.feishu.cn/document/server-docs/search-v2/suite-search/create-2 «搜索应用» — «用户可以通过关键字搜索到可见应用，应用可见性与套件内搜索一致。»
    /^\/open-apis\/im\/v1\/messages\/search$/,   // https://open.feishu.cn/.well-known/skills/lark-im/references/lark-im-messages-search.md «Search Feishu messages across conversations.» — «internally calls `POST /open-apis/im/v1/messages/search`» (the vendor's skill reference; this adapter's own search)
    /^\/open-apis\/suite\/docs-api\/search\/object$/,   // https://open.feishu.cn/document/server-docs/docs/drive-v1/search/document-search «搜索云文档» — «该接口用于根据搜索关键词（search_key）对当前用户可见的云文档进行搜索。»
    /^\/open-apis\/bitable\/v1\/apps\/[^/]+\/tables\/[^/]+\/records\/search$/,   // https://open.feishu.cn/document/uAjLw4CM/ukTMukTMukTM/reference/bitable-v1/app-table-record/search «查询记录» — «该接口用于查询数据表中的现有记录，单次最多查询 500 行记录，支持分页获取。»
    /^\/open-apis\/bitable\/v1\/apps\/[^/]+\/tables\/[^/]+\/records\/batch_get$/,   // https://open.feishu.cn/document/docs/bitable-v1/app-table-record/batch_get «批量获取记录» — «通过多个记录 ID 查询记录信息。»
    /^\/open-apis\/calendar\/v4\/freebusy\/list$/,   // https://open.feishu.cn/document/uAjLw4CM/ukTMukTMukTM/reference/calendar-v4/freebusy/list «查询主日历日程忙闲信息» — «调用该接口查询指定用户的主日历忙闲信息，或者查询指定会议室的忙闲信息。»
    /^\/open-apis\/calendar\/v4\/calendars\/search$/,   // https://open.feishu.cn/document/server-docs/calendar-v4/calendar/search «搜索日历» — «调用该接口通过关键字搜索日历，搜索结果为标题或描述包含关键字的公共日历或用户主日历。»
    /^\/open-apis\/calendar\/v4\/calendars\/[^/]+\/events\/search$/,   // https://open.feishu.cn/document/server-docs/calendar-v4/calendar-event/search «搜索日程» — «调用该接口搜索指定日历下的相关日程，支持关键词搜索、过滤条件搜索。»
    /^\/open-apis\/contact\/v3\/users\/batch_get_id$/,   // https://open.feishu.cn/document/server-docs/contact-v3/user/batch_get_id «通过手机号或邮箱获取用户 ID» — «调用该接口通过手机号或邮箱获取一个或多个用户的 ID （包括 user_id、open_id、union_id）与状态信息。»
    /^\/open-apis\/contact\/v3\/departments\/search$/,   // https://open.feishu.cn/document/server-docs/contact-v3/department/search «搜索部门» — «调用该接口以用户身份通过部门名称关键词查询可见部门的信息，包括部门的 ID、父部门、负责人以及状态等。»
    /^\/open-apis\/drive\/v1\/metas\/batch_query$/,   // https://open.feishu.cn/document/server-docs/docs/drive-v1/file/batch_query «获取文件元数据» — «该接口用于根据文件 token （文件的唯一标识）获取其元数据，包括标题、所有者、创建时间、密级、访问链接等数据。»
    /^\/open-apis\/wiki\/v2\/nodes\/search$/,   // https://open.feishu.cn/document/server-docs/docs/wiki-v2/search_wiki «搜索 Wiki» — «搜索 Wiki，用户通过关键词查询 Wiki，只能查找自己可见的 wiki»
  ]),
  sensitive: Object.freeze([/\/permission/, /\/member/, /\/transfer/, /delete/i, /remove/i, /\/admin/, /\/approval/, /\/pay/]),   // `batch_delete` too
});

/** Per-record OPTIONS the engine stores and the panel edits: which console
 *  the app was created in decides every host this adapter talks to, so a
 *  change REBUILDS the adapter (`rebuild:true` — the engine drops the live
 *  instance; a walk restart is safe, the store owns every cursor). */
/** A declared `label` / `help` is a KEY the client renders with `t()` (a3
 *  i18n): scripts/i18n-extract.mjs collects i18nKey(…) literals, the
 *  dictionaries carry zh + ja. The marker is the identity. */
const i18nKey = (s) => s;
const OPTIONS = Object.freeze([
  { key: 'brand', label: i18nKey('Brand'), default: 'feishu', choices: BRANDS, rebuild: true,
    help: i18nKey('feishu = 飞书 (open.feishu.cn), lark = Lark international (open.larksuite.com) — the console the app was created in.') },
  // lane channel-threads (2026-09-28): READING reactions needs `im:message.reactions:read` (L8). OWNER RULING
  // (2026-09-28): ON BY DEFAULT — the default consent asks for it beside the five base scopes (an app that has every
  // permission enabled needs one Re-authorize, never an option found first). Lark refuses a WHOLE consent that
  // names a scope the app has not enabled (20027, on its own page — never redirected), so the scope is OPTIONAL
  // (`OPTIONAL_SCOPES`): the sign-in dialog offers ONE retry without it and the account then says, by name, that
  // Lark refused it (never a silent narrower consent). Adding / removing one's OWN reaction needs `im:message`,
  // which the consent already asks for.
  { key: 'reactions', label: i18nKey('Reactions'), default: 'read', choices: Object.freeze(['off', 'read']), rebuild: false,
    choiceLabels: Object.freeze({ off: i18nKey('Add and remove only'), read: i18nKey('Also read who reacted') }),
    help: i18nKey('Reading who reacted needs the im:message.reactions:read permission; the sign-in asks for it. If Lark refuses because the app has not enabled it, the sign-in dialog offers one retry without it and the account says what is missing.') },
  // lane lark-search-poll (B-5aab, 2026-09-28 — the owner: "从 lark pull 消息可以通过搜索空格+时间范围来搜索最近所有新消息吧，这样也顺便能解决私聊问题"):
  // ONE search per account per tick finds every new message — groups, single chats (which `im/v1/chats` never lists),
  // thread replies. ON BY DEFAULT; `off` drops both scopes from the consent and turns the feed off.
  { key: 'search', label: i18nKey('New-message search'), default: 'on', choices: Object.freeze(['off', 'on']), rebuild: false,
    choiceLabels: Object.freeze({ off: i18nKey('Check each chat on its own'), on: i18nKey('One search finds new messages (also single chats)') }),
    help: i18nKey('Needs search:message (and im:message.p2p_msg:get_as_user to read single chats); the sign-in asks for them. If Lark refuses because the app has not enabled them, the sign-in offers a retry without them and the account says what is missing.') },
]);
/** An option's value on a record: the stored one, else the declared default (a record written before an option
 *  existed — or before its default changed — reads the declaration). */
function optionOf(record, key) {
  const d = OPTIONS.find((o) => o.key === key);
  const o = (record && record.options) || {};
  const v = o[key];
  return v === undefined || v === null || v === '' ? (d ? d.default : undefined) : v;
}
/** The scope that unlocks READING reactions (L8) and the one ADD / REMOVE ride (L7 — already asked for). */
const REACTIONS_READ_SCOPES = Object.freeze(['im:message.reactions:read', 'im:message:readonly']);
/** lane lark-search-poll: THE CHANGE FEED's scopes — the search itself, and the user-token read of a SINGLE chat's
 *  history (the Feishu CN page names it for user-token single-chat reads — V6; whether a token without it already
 *  reads them is unverified, so it is asked for and a refused single-chat read names it). */
const SEARCH_SCOPE = 'search:message';
const P2P_READ_SCOPE = 'im:message.p2p_msg:get_as_user';
/** The scopes the consent asks for but can do without, as ORDERED GROUPS, least valuable first (owner decision 5,
 *  2026-09-28: "one scope dropped per retry, each a click naming the scope"): reactions only colour chips; without the
 *  single-chat read the feed still serves groups and threads; without search there is no feed. Lark refuses a WHOLE
 *  consent naming a scope the app has not enabled (20027, on its own page), so each retry drops the NEXT group. */
/** lane lark-threads (B1/B5, MEASURED 2026-10-01 — an owner-approved read-only probe): `contact/v3/users/:id` of ANOTHER
 *  person under the consent's `contact:user.base:readonly` (= the token holder's OWN profile) answered 99991679 "required
 *  one of these privileges under the user identity: [contact:contact.base:readonly, …]" — the existing name fallback
 *  could never name anybody. `PEOPLE_SCOPE` reads a person (and a department's name — contact/v3/departments/:id asks
 *  contact:contact.base:readonly for a user token); the two FIELD scopes add a profile's job title (`job_title` ⇐
 *  contact:user.employee:readonly) and departments (`department_ids` ⇐ contact:user.department:readonly). All optional. */
const PEOPLE_SCOPE = 'contact:contact.base:readonly';
const JOB_SCOPE = 'contact:user.employee:readonly';
const DEPT_SCOPE = 'contact:user.department:readonly';
/** The API-level scopes that let a USER token read another person (the users/get doc: any one of them). */
const PEOPLE_READ_SCOPES = Object.freeze([PEOPLE_SCOPE, 'contact:contact:readonly', DEPT_SCOPE]);
/** lane slack-scopes-lark-reauth (owner 2026-10-03: 「你最好多申请一些权限防止以后有什么新功能需要新权限（比如现在lark就是老让我
 *  重新auth）」): EVERY USABLE SCOPE, ASKED FOR ONCE. Production (journal + the account record, read-only): 2 consents in
 *  14 days, 0 refresh failures — the token renewed itself for 7 days 9 hours; the second consent was the Re-authorize the
 *  people scopes 2.369.202 added asked for (2.369.197 had added three more). These are the scopes Lark's OWN token
 *  answer named for the owner's app on 2026-10-03 beyond the ones a feature reads today — spelled by the vendor and
 *  enabled on that app (Lark refuses a whole consent naming one an app has not enabled, 20027): reads of every group's
 *  and chat's history, documents, sheets, bases, the wiki, drive, the calendar — held before the feature that needs
 *  them ships. ONE optional group, dropped FIRST: one press signs in without all of them (what every consent asked
 *  before), and nothing a feature uses today is lost. */
const WIDE_SCOPES = Object.freeze(['auth:user.id:read', 'im:message:readonly', 'im:message.group_msg:get_as_user', 'im:chat:read', 'docx:document', 'docx:document:readonly', 'drive:drive', 'sheets:spreadsheet', 'bitable:app', 'wiki:wiki:readonly', 'calendar:calendar:readonly']);
// lane lark-upload-preflight (userW inc-muxsy69b-mjg1, MEASURED 2026-10-07): uploading a file / picture as the USER
// answers 99991679 "required one of these privileges under the user identity: [im:resource:upload, im:resource]" when
// the token holds neither — the consent ASKS for both (an OPTIONAL group: an app that has not enabled them still signs
// in, and the account then says by name that sending files needs a Re-authorize); EITHER one held carries files.
// lane lark-upload-scope-split: the API-level PAIR judges a HELD token (a legacy token holding only V2 still uploads);
// the CONSENT asks V1 alone (`UPLOAD_CONSENT_SCOPES`, below)
const UPLOAD_SCOPES = Object.freeze(['im:resource:upload', 'im:resource']);
// lane lark-upload-scope-split (owner 2026-10-08, Lark's own permission doc, quoted): "im:resource:upload（上传文件V2，高级）—
// 该权限已不再维护，不可新增申请；你可申请开通权限 im:resource（获取与上传图片或文件资源）". V2 is DEPRECATED: no app can add
// it (the owner's console catalog has no such scope), Lark refuses EVERY consent naming it (20027), and with the pair as
// one optional group the retry dropped the working V1 too. The consent asks — and every word names — `im:resource` only.
const UPLOAD_CONSENT_SCOPES = Object.freeze(['im:resource']);
// lane lark-minutes-scopes (owner 2026-10-15: the app holds every permission — the token lacked 妙记 only because no consent
// asked): READING A MINUTE and EXPORTING ITS TRANSCRIPT, spelled as Lark's own doc spells them. GET minutes/v1/minutes/:token
// "开启任一权限即可调用": 查看、创建、编辑及管理妙记文件(minutes:minutes) · 获取妙记的基本信息(minutes:minutes.basic:read) ·
// 查看妙记文件(minutes:minutes:readonly); GET …/:token/transcript: 导出妙记文件(minutes:minute:download) · 导出妙记转写的文字内容
// (minutes:minutes.transcript:export), and "“导出妙记文件”权限不再开放，已添加权限的应用不受影响，新应用请使用“导出妙记转写的文字内容”权限。"
// The consent asks the READ-ONLY form (never the write form) and the export new apps can add (never the closed one).
const MINUTES_SCOPES = Object.freeze(['minutes:minutes:readonly', 'minutes:minutes.transcript:export']);
// …and DOWNLOADING ITS RECORDING (the owner, 2026-10-15: 「新权限能下载视频吗」): GET minutes/v1/minutes/:token/media "开启任一权限即可
// 调用": 导出妙记文件(minutes:minute:download) · 下载妙记的音视频文件(minutes:minutes.media:export), and again "“导出妙记文件”权限不再开放，
// 已添加权限的应用不受影响，新应用请使用“下载妙记的音视频文件”权限。" — the floor asks the one new apps can add; an app that still holds the
// closed one has it asked through its own list (below). Its OWN group, pressed before the read's: an app without it keeps 妙记.
const MINUTES_MEDIA_SCOPES = Object.freeze(['minutes:minutes.media:export']);
/** Scopes Lark has CLOSED to new apps (its doc: im:resource:upload "该权限已不再维护，不可新增申请", minutes:minute:download
 *  "权限不再开放") — never in the FLOOR (an app that cannot add one refuses the whole consent, 20027 — lane lark-upload-scope-split's
 *  lesson); an app whose own list still holds one ("已添加权限的应用不受影响") has it asked like any other enabled permission. */
const CLOSED_SCOPES = Object.freeze(['im:resource:upload', 'minutes:minute:download']);
/** lane lark-minutes-scopes (owner 2026-10-15: 「你就不能一次性索要全部权限吗？」): THE CONSENT ASKS EVERY USER PERMISSION THE APP
 *  HAS ENABLED. Lark's authorize doc names no "everything" form — `scope` is "用户需要增量授予应用的权限" and the developer
 *  "自主拼接 `scope` 参数" — so the app's list is READ when a consent starts: GET application/v6/applications/me (a tenant
 *  token; application:application:self_manage or admin:app.info:readonly) answers `app.scopes` with `token_types`
 *  ("返回用户身份类型user、应用身份类型tenant"), and every `user` one is asked. The hand list (`consentScopes`) is the FLOOR —
 *  asked whatever the read says, and alone when it cannot be read. Bounded: the doc's "应用最多一次可以请求用户授予 200 个
 *  `scope`" (CONSENT_SCOPES_MAX), ≤ APP_SCOPES_READ_MAX rows walked, each name in SCOPE_SHAPE, an answer within
 *  APP_SCOPES_WAIT_MS (a human is waiting for the page). */
const CONSENT_SCOPES_MAX = 200;
/** …and ONE CONSENT'S AUTHORIZE URL ≤ CONSENT_URL_MAX_BYTES (MEASURED by 主开发, 2026-10-15: a 200-scope consent — a 5.6 KB URL —
 *  was answered HTTP 431 by accounts.larksuite.com in the owner's browser, his Lark cookies riding the same request against a
 *  ~8 KB header limit; 115 scopes = 3.3 KB passed). The app's extras are PAGED: a consent asks the floor + the extras the held
 *  token lacks, in the app's order, while the URL fits; Lark's grants accumulate ("最新生成的 user_access_token 将包含用户历史上已
 *  授予的所有权限"), so each Re-authorize asks the next page and the account says how many are left (`morePending`). */
const CONSENT_URL_MAX_BYTES = 3000;
/** ONE consent's page of extras: in order, while the floor + the page stay ≤ CONSENT_SCOPES_MAX scopes and the authorize URL
 *  (`bytesOf(scopes)` = its encoded bytes) ≤ CONSENT_URL_MAX_BYTES. */
function consentPage(floor, todo, bytesOf) {
  const page = [];
  for (const x of todo) {
    if (floor.length + page.length >= CONSENT_SCOPES_MAX || bytesOf([...floor, ...page, x]) > CONSENT_URL_MAX_BYTES) break;
    page.push(x);
  }
  return page;
}
/** lane lark-consent-chain (the owner 2026-10-23, on «另外 248 项权限»: 「不能一次性打开所有吗？」): the pages cannot be one — but
 *  ONE press walks them all (src/consent-road.js CHAIN_PAGES_MAX: the landing of page k sends the same tab on to page
 *  k+1). THE PLAN: the pages `consentPage` cuts from `todo`, in order (counted to CONSENT_PLAN_MAX). */
const CONSENT_PLAN_MAX = 50;
function consentPlan(floor, todo, bytesOf) {
  const pages = [];
  for (let rest = todo; rest.length && pages.length < CONSENT_PLAN_MAX;) { const pg = consentPage(floor, rest, bytesOf); if (!pg.length) break; pages.push(pg); rest = rest.slice(pg.length); }
  return pages;
}
/** …in this ORDER (rule 4): the namespaces whose scopes a SHIPPED feature reaches beyond the floor — an agent's raw Lark
 *  API over messages, people, calendar, docs, drive, bitable, 妙记, approval — come FIRST, so the first page alone carries
 *  them and a chain stopped after it costs nothing the product uses; the long tail (the app's other permissions) fills
 *  the later pages, each part in the app's own order. A MINIMAL map (lane channel-row-notices' feature families had not
 *  landed when this was cut). */
const CHAIN_FIRST_NAMESPACES = Object.freeze(['im', 'contact', 'calendar', 'docx', 'docs', 'wiki', 'sheets', 'drive', 'bitable', 'minutes', 'approval']);
function chainOrder(todo) {
  const first = [], rest = [];
  for (const x of todo) (CHAIN_FIRST_NAMESPACES.includes(String(x).split(':')[0]) ? first : rest).push(x);
  return [...first, ...rest];
}
/** A chain's later page reuses the app's permission list its first page read this long (one press, one read). */
const CHAIN_APP_READ_REUSE_MS = 10 * 60e3;
const APP_SCOPES_READ_MAX = 2000;
const APP_SCOPES_WAIT_MS = 8000;
/** lane lark-signin-dialog: at most this many «lacking» names in the consent's one log line (the rest counted). */
const LACKING_SAID_MAX = 20;
const SCOPE_SHAPE = /^[a-z][a-z0-9_.-]{0,63}(?::[a-z0-9_.-]{1,64}){0,4}$/;
/** lane channel-row-notices (ADDENDUM 1 — the owner: «重新授权干啥？»): WHICH FEATURE FAMILY a Lark permission unlocks (the
 *  shared vocabulary is src/channel-caps.js SCOPE_FAMILIES) — by the namespace before its first colon, Lark's own grouping
 *  (calendar:calendar:readonly, docx:document, bitable:app, contact:user.base:readonly …); the row names the pending
 *  permissions' gain by these, never a bare count. */
const SCOPE_FAMILY_OF = Object.freeze({
  calendar: 'calendar', docx: 'docs', docs: 'docs', doc: 'docs', drive: 'docs', sheets: 'docs', bitable: 'docs', base: 'docs', wiki: 'docs', board: 'docs', slides: 'docs', space: 'docs',
  contact: 'contacts', directory: 'contacts', mail: 'mail', approval: 'approval', attendance: 'attendance', task: 'tasks', todo: 'tasks',
  vc: 'meetings', meeting_room: 'meetings', minutes: 'minutes', im: 'messages', okr: 'okr', corehr: 'hr', ehr: 'hr', hire: 'hr', payroll: 'hr', search: 'search',
});
function scopeFamily(scope) {
  const ns = String(scope || '').split(':')[0];
  return Object.prototype.hasOwnProperty.call(SCOPE_FAMILY_OF, ns) ? SCOPE_FAMILY_OF[ns] : 'other';
}
/** …and at most this many of the pending permissions' NAMES are kept on the account (the consent writes them). */
const PENDING_NAMES_MAX = 600;
// lane lark-upload-preflight: the upload scopes come right after the wide group — an app that has not enabled one loses
// only it, never the reactions / profiles / search after it.
// lane lark-upload-scope-split: the upload group is `im:resource` ALONE (V2 is deprecated — never asked); the ladder is
// WIDE → im:resource → reactions → job → department → people → p2p → search (one group per press)
// lane lark-minutes-scopes: the 妙记 groups right after WIDE — the recording's first (an app without it keeps reading 妙记), then
// the read + transcript; an app that has not enabled them loses only them (the owner's app, which holds everything, keeps
// them): WIDE → 妙记 media → 妙记 → im:resource → reactions → job → department → people → p2p → search
// lane lark-threads: the profile scopes join the ordered groups AFTER the reactions — the two field scopes (a job title,
// a department: cosmetic) next, then reading people (it names who left a chat), the feed's two last
const OPTIONAL_SCOPE_GROUPS = Object.freeze([Object.freeze([...WIDE_SCOPES]), Object.freeze([...MINUTES_MEDIA_SCOPES]), Object.freeze([...MINUTES_SCOPES]), Object.freeze([...UPLOAD_CONSENT_SCOPES]), Object.freeze([REACTIONS_READ_SCOPES[0]]), Object.freeze([JOB_SCOPE]), Object.freeze([DEPT_SCOPE]), Object.freeze([PEOPLE_SCOPE]), Object.freeze([P2P_READ_SCOPE]), Object.freeze([SEARCH_SCOPE])]);
/** …flat (every optional scope — what a narrowed consent may have dropped). */
const OPTIONAL_SCOPES = Object.freeze(OPTIONAL_SCOPE_GROUPS.flat());
const REACTIONS_WRITE_SCOPES = Object.freeze(['im:message', 'im:message.reactions:write_only']);
/** Pages of a message's reaction list read at most (50 each — 150 reactions; more ⇒ `truncated`). */
const REACTION_PAGES_MAX = 3;
/** A group that refused a reply INTO a thread (230071) is remembered this long (spec §3.1). */
const TOPIC_FORBIDDEN_TTL_MS = 6 * 3600e3;

/** THE SEND SCOPE PAIR (§12.1, decision 2): `im:message` AND
 *  `im:message.send_as_user` — a DOT, not a colon. Both must be HELD by the
 *  token for `convCaps` to offer sending; the consent asks for them (P4). */
const SEND_SCOPES = Object.freeze(['im:message', 'im:message.send_as_user']);
/** The scope set the consent requests: read + send (P4). */
const SCOPES = Object.freeze(['im:message', 'im:message.send_as_user', 'im:chat:readonly', 'contact:user.base:readonly', 'offline_access']);
/** Lark dedups `uuid` for ONE HOUR (§9.4): inside it a re-issue with the same
 *  uuid succeeds at most once — the reconcile's safe rung. */
const UUID_WINDOW_MS = 60 * 60 * 1000;
/** The vendor's cap on `uuid` (≤ 50 chars); a longer key is hashed. */
const UUID_MAX = 50;
/** reconcile's scan: newest-first back to `sentAt` minus this slack, at most
 *  RECONCILE_SCAN_MAX records — a complete scan that holds nothing is the
 *  ONLY evidence for `landed:false`. */
const RECONCILE_SLACK_MS = 5 * 60 * 1000;
const RECONCILE_SCAN_MAX = 200;

const REQUEST_TIMEOUT_MS = 20000;
/** lane lark-search-poll: the message search's field NAMES are said once per process (U1's check against reality). */
let feedFieldsSaid = false;
/**
 * THE ONE READER OF A MESSAGE-SEARCH HIT (lane lark-p2p, 2026-09-30) — PURE. The shape is READ from the vendor's own
 * answer: the production probe of 2026-09-30 printed `display_info, id, meta_data; meta_data: chat_id, create_time,
 * from_id, is_p2p_chat, message_id, position, type`, and the vendor's doc (im-v1/message/search) spells the same item —
 *   { id, display_info, meta_data: { message_id, type, create_time (ISO 8601), update_time?, position, chat_id,
 *     from_id, thread_id?, thread_position?, is_p2p_chat (boolean) } }
 * Tolerant of both spellings the two carry (the message id in `meta_data.message_id` or the item's own `id`;
 * `is_p2p_chat` a boolean or its string); bounded BEFORE parse (an object, `meta_data` an object, every id through the
 * feed module's bounded id reader, the instant through its bounded ISO reader in the DECLARED form); `display_info`
 * (the snippet — unbounded peer text) is never read. A hit it cannot read is malformed BY NAME: `fields` = the fields
 * that are missing or unreadable (names only, never a value), so the account card can say WHAT, not just how many.
 *   → { ok: true, hit } | { ok: false, why, fields: [name…] }
 */
function readSearchHit(item, { now = 0, unit = caps.changeFeed.timeUnit } = {}) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return { ok: false, why: 'not-an-object', fields: ['item'] };
  const m = item.meta_data;
  if (!m || typeof m !== 'object' || Array.isArray(m)) return { ok: false, why: 'no-meta-data', fields: ['meta_data'] };
  const fields = [];
  if (!Feed.idOf(m.chat_id)) fields.push('meta_data.chat_id');
  const vendorId = [m.message_id, item.id].find((x) => Feed.idOf(x) !== null);
  if (vendorId === undefined) fields.push('meta_data.message_id', 'id');
  if (Feed.readTime(m.create_time, unit, now) === null) fields.push('meta_data.create_time');
  const thread = m.thread_id === null || m.thread_id === undefined || m.thread_id === '' ? null : m.thread_id;
  if (thread !== null && !Feed.idOf(thread)) fields.push('meta_data.thread_id');
  if (fields.length) return { ok: false, why: 'unreadable', fields };
  const v = Feed.normalizeHit({ convId: m.chat_id, vendorId, createTime: m.create_time, updateTime: m.update_time, threadKey: thread, isP2p: m.is_p2p_chat === true || m.is_p2p_chat === 'true', fromId: m.from_id || null }, { unit, now });
  if (!v.ok) return { ok: false, why: v.why, fields: [{ 'no-conversation': 'meta_data.chat_id', 'no-message-id': 'meta_data.message_id', 'bad-thread': 'meta_data.thread_id' }[v.why] || 'meta_data.create_time'] };
  return v;
}
/** The FORM of a field's value, never the value (the probe's words): `iso8601` | `digits(13)` | `number` | `text` | … */
function valueFormOf(v) {
  if (typeof v === 'string') { if (v.length > 64) return 'text'; if (Feed.isoMs(v) !== null) return 'iso8601'; return /^\d{1,20}$/.test(v) ? `digits(${v.length})` : 'text'; }
  if (typeof v === 'number') return 'number';
  return v === null ? 'null' : typeof v;
}
/** A fresh conversation has no anchor: its first ingest walks newest-first
 *  this far and then reports a COMPLETE pass with the newest id as the
 *  anchor. Older history is the vendor's (a "load older" is P5). Without
 *  this bound a 10 000-message chat could never complete a pass, so its
 *  anchor could never advance. */
const FIRST_INGEST_MAX = 200;
/** How long a newest-first walk (paging toward the anchor across several
 *  history() calls of ONE pass) stays continuable. */
const WALK_TTL_MS = 5 * 60 * 1000;
/** Chat member names are looked up ONCE per conversation per this window. */
const MEMBERS_TTL_MS = 6 * 60 * 60 * 1000;
/** Refresh the access token when it is inside this margin of expiring. lane lark-refresh-stall R3 (the owner's hub
 *  2026-10-26 13:34 PT + 2026-10-27 19:17 PT): a QUARTER HOUR of the access token's two hours, never the last minute — a
 *  refresh that starts with 15 min to spare outlives a held loop shorter than that with the old bearer still good, and
 *  the engine's pass renews inside it on its own (`auth.renew`), not only when a request needs a bearer. */
const REFRESH_MARGIN_MS = 15 * 60 * 1000;
/** The tenant token's own margin (the vendor re-answers a cached tenant token with ≥ 30 min left; not single-use). */
const TENANT_MARGIN_MS = 60 * 1000;
/** lane lark-refresh-stall R1: the token refresh's bound — LIVE loop time (`liveDeadline`), never a wall-clock timer. */
const REFRESH_BOUND_MS = 20000;
/** lane lark-refresh-stall R3: inside the margin the bearer still lives — a refresh that failed without killing the sign-in
 *  (a lost answer, a 5xx, a rate refusal, an unknown refusal) is no failure of the request: it goes on with the bearer it
 *  holds, the refresh asked again after this. r2: only while the store still holds THAT token (a Disconnect / re-authorize
 *  in flight never gets the dropped bearer back) and while the bearer has more than TENANT_MARGIN_MS left (the old margin:
 *  never a bearer that expires on the wire); the pause ends there at the latest. */
const REFRESH_RETRY_MS = 60 * 1000;
/**
 * EVERY OUTBOUND CALL THIS ADAPTER MAKES OUTSIDE `api()` — THE GATE (lane R5
 * verify r4). The census in test-channels-lark-shape reads the markers off the
 * code: `// gated-inline: <id>` = a raw send with its own `await pace(1);
 * meter(1)` right above it (the token refresh, the two send forms, the
 * resource bytes); `// ungated: <id>` = a call that stands outside the pace
 * for a reason an agent or a loop cannot multiply, named HERE. A new outbound
 * call with no marker, a gated-inline site without its pace, or an ungated id
 * with no row, is red.
 */
const UNGATED = Object.freeze([
  { id: 'consent-exchange', why: 'the fixed-mode loopback consent flow: once per human consent, taken by the flow\'s one-time state' },
  { id: 'consent-user-info', why: 'ONE user_info read inside that same consent (who signed in); once' },
  { id: 'integration-test', why: 'the integrations panel\'s Test button (a human POST): one tenant token per brand, no user token, nothing listed or sent' },
]);
/** THE DELIBERATE SWALLOWS (lane lark-threads verify r3 — the 429 class closed by construction): every `catch` over a
 *  vendor call in this file either re-throws a RATE refusal to the pass's ladder or carries `// rate-ok: <id>` with a row
 *  here saying why the swallow is BOUNDED; the response census (scripts/vendor-response-census.mjs, run by
 *  test-channels-lark-shape) reads the file and is red for any other catch — r1 F1 and r2 F1 were this class twice. */
const RATE_OK = Object.freeze([
  { id: 'push-names', why: 'the push path must persist the record inside the vendor\'s 3 s ack budget, so a names refusal never fails a message; a RATE refusal pauses the push path\'s lookups for the vendor\'s hint (at most 5 min) instead of one members read per pushed message into the stop' },
  { id: 'prepare-members', why: 'B-82c2 round wn462wr7s (the coordinator\'s r845): a proposal\'s or an edit\'s ONE member read for the words its records leave open — a refusal of any kind, a 429 too, NEVER refuses the proposal (an at-word in pasted code was refusing it): the words stay open, plain on the wire and said on the card with the reason; the rate refusal has already set the account\'s people pause inside namesFor, so the next proposals read nothing until the vendor\'s hint; no pass, nothing retried' },
  { id: 'consent-user-info', why: 'ONE user_info read inside a human consent: a refusal of any kind ends that consent as nameless, by name; no pass, nothing retried' },
  { id: 'consent-app-scopes', why: 'lane lark-minutes-scopes: ONE read of the app\'s own permission list when a human starts a consent: a refusal of any kind (a 429 too) asks the built-in list instead, said once in the log; no pass, nothing retried' },
  { id: 'integration-test', why: 'the integrations panel\'s Test button (a human POST): the refusal\'s words ARE the answer; no pass, nothing retried' },  { id: 'send-parts', why: 'lane channel-send-files: a message sent in PARTS (the text, then one message per file) whose LATER part is refused — a rate refusal included — STOPS the chain: no further request, nothing retried, the receipt names the refusal; a refusal before anything landed is re-thrown to the ladder; lane lark-send-hold: a RATE refusal also holds the account\'s later sends until the vendor\'s reset (noteSendHold)' },
]);

/** lane dc-channels-consent: THE CONSENT ROW (src/channels/index.js validateConsent) — Lark's consent comes back to the
 *  FIXED loopback its registry row registers (`setup.callbackUrl`, src/integration-registry.js); nothing lands on the
 *  instance's own routes. */
// lane pod-oauth-callback (study 2 B2): on an instance with an https address the consent comes back to its own route
// (`public`, src/consent-road.js); the registered FIXED loopback stays the road of a browser on this machine.
// lane oauth-relay-road (the owner 2026-10-22: one registered address per app): THE RELAY PAGE first — the fleet's, the
// company preset's, else this setting (channels.larkRelayUrl, default the project's public page; empty = none).
const CONSENT = Object.freeze({
  mode: Object.freeze(['fixed', 'public']),
  landing: Object.freeze({ stateVerdict: (s, o = {}) => CR.stateVerdict(s, { ...o, kind: KIND }), landingHtml: (r, o = {}) => CR.landingHtml(r, { lang: o.lang, name: 'Lark' }) }),
  callbackUrl: require('../integration-registry.js').rowById(INTEGRATION).setup.callbackUrl,
  relayUrlSetting: Object.freeze({ key: 'larkRelayUrl', fallback: CR.RELAY_DEFAULT }),   // the server setting channels.<key>
});

const caps = Object.freeze({
  receive: 'push',
  directoryClass: 'kind',   // 主开发 r8849: a single chat by the single-chats switch, a group by the group switch
  pushTransport: 'ws-long-conn',
  mentions: 'people',   // lane attention-rule-at-you: the message's at-user list → mentions (mentionsOf, open_id on both lanes); @所有人 is a broadcast
  pushAckBudgetMs: 3000,           // the vendor's: HTTP 200 within 3 s — we ack after DURABILITY (fence 11)
  pollInterval: { hot: 30, cold: 300, floor: 10 },
  scanSources: null,
  browserSignIn: true,   // B-e630: its own web app works in a signed-in browser profile
  scanLatency: null,
  history: 'page',
  historyBySource: null,
  listConversations: true,
  sendAs: ['user'],                // P4: as the USER (decision 2); convCaps narrows until the send scopes are held
  // B-82c2 (the owner's proposal whose @names notified nobody): WHO A PROPOSAL'S @NAME IS, decided when it is proposed and
  // at every edit (src/channels/lark/mentions.js — the conversation's own people first, ONE read of the chat's members only
  // for a name not found there); sent in Lark's own form; the ids this adapter's mentions carry (open_id, or `all`)
  prepareSend: true,
  mentionId: LM.MENTION_ID,
  // lane channel-send-files (.212): an agent's pictures and files — uploaded with the ACCOUNT's user token (im/v1/images
  // `image_type=message` ≤ 10 MB, else im/v1/files ≤ 30 MB — the docs list user_access_token for both), then ONE message
  // per attachment as the user (`msg_type: image|file` + the key). Lark has NO mixed message as a user: the text goes
  // FIRST as its own message, the files follow under the same proposal; the receipt names each part that landed or not.
  // Gmail's bounds (Lark's own per-file ceilings are higher; a picture over 10 MB goes as a file)
  sendAttachments: Object.freeze({ maxCount: 10, maxTotalBytes: 25e6, withText: true, alone: true }),   // lane composer-file-only-send: a file by itself is a message
  sendAttachmentsWhy: null,
  // lane bl-mail (fb-5c2d190c69): a reply goes as `msg_type: 'text'` — the characters as typed; Markdown marks reach the reader
  // literally (the agent's answer and the approval card say so; rendering it as a post is an optimization, parked)
  sendText: 'plain',
  identityMarking: 'unknown',      // UNVERIFIED until one real send's `sender.sender_type` is read (§21 item 3) — treated as `marked`
  identityMarkingWhere: null,
  identityMarkingText: null,
  tosRisk: 'none',
  idempotency: 'key',              // the vendor's `uuid`, one hour
  threading: 'reply-to',
  editSent: false,
  readReceipts: false,
  // §25 (2026-09-27): every record carries its render tree (`blocks`), and a
  // record stored before that is served through `blocksOf` at read time
  render: 'blocks',
  // 2026-09-26 (the aggregated IM): images and files are fetched ON DEMAND
  // through `messages/:message_id/resources/:key`, history pages back with
  // `end_time`, and every request is metered against the account's budget —
  // 1000/min per API per app per TENANT is the vendor's pool (a cluster app
  // shares it), so the default is 60 (6 %) — the default and the setting come
  // from the settings table of ./lark/manifest.js BY IDENTITY (B-df40 part 3)
  attachments: 'fetch',
  // B-5ab4 unit 2 (r7197 MUST 3): asked `streamed`, it answers the body as a STREAM (the resource read answered as chunks (bodyChunks)) — the kept door writes it to disk as it
  // comes, so a person's open has no size bound here (only the disk floor); an adapter without this row answers in memory (its bound stays)
  attachmentsStreamed: true,
  // lane channel-avatars (B-5fe1): a person's picture from the contact profile (`avatarImage`, PEOPLE_SCOPE)
  avatars: 'fetch',
  // lane channels-list-polish: a GROUP's own picture (`im/v1/chats/:id` → `avatar`, readable to a member on the user token);
  // a bot's picture is its APP's avatar — no user-token answer carries it, so a bot keeps its glyph, said here by name
  avatarKinds: ['person', 'chat'],
  avatarKindsWhy: 'a Lark bot\'s picture is its app\'s avatar, which no user sign-in can read (the application API takes the tenant token) — a bot keeps its robot glyph',
  olderHistory: 'page',
  historyPageMax: 50,   // B-7169: `page_size` of a message listing, whatever the setting says
  walk: 'older-pager',   // B-5ab4 step 3A: a person's «fetch all earlier messages» loops the older pager
  budget: { unit: 'request', metered: true, ...budgetOf(MANIFEST.settings) },
  // lane R5 (2026-09-26): PACED PER SECOND as well (drain rule 18). The
  // vendor's frequency tiers are per API, per app, per TENANT — the chat /
  // message / member / resource reads are tier 4, "1000/min, 50/s" — and a
  // cluster app shares that pool with every instance and user, so the
  // default is 5 requests/s (10 % of the per-second tier); the engine also
  // spreads the minute's budget (60 ⇒ about one a second).
  pace: { ...paceOf(MANIFEST.settings), cost: { fetch: 1, discover: 1, scanHost: 1, feed: 1 } },
  vendorName: i18nKey('Lark'),
  // lane channel-threads (2026-09-28; vendor facts L3, L6–L12): a VENDOR thread object (`omt_…`) whose replies are
  // NOT in the chat listing (`threadHistory` walks `container_id_type=thread`), a reply INTO it (`reply_in_thread`);
  // reactions are a PER-MESSAGE list call (never in a message answer — L4), added / removed as the user (own only —
  // 231007), named by `emoji_type` (L9), no custom pictures
  // 2026-09-28 (reply PLACEMENTS): a plain message, a QUOTE (the reply endpoint — shown in the chat), a reply IN the
  // thread (`reply_in_thread`); no broadcast into the chat. The norm for a message outside a thread is a quote
  // (threads are opt-in on Lark); a message already in one is answered in it (PL3 — Lark files it there anyway, L6)
  // lane message-facts-lark (B-f066 part 2, design 007 "Lark now"): the per-message FACTS `toRecord` emits from fields it
  // already reads — the app a message came through (`sender_type: app`), a merged forward, an edit (`updated` + its
  // `update_time`), a recall (`deleted`); the contract suite holds every emit to this list. No `factsOf`: nothing to backfill
  facts: Object.freeze(['via', 'forwarded-from', 'edited', 'recalled']),
  // lane channel-record-revisions (owner 2026-10-13, userW's recall): a stored message re-read BY ID (`GET
  // im/v1/messages/:id` — `deleted` = 撤回, `updated` + `update_time` + the new body = an edit); the search feed only names NEW
  revisions: Object.freeze({ recall: true, edit: true, how: 'byid' }),
  // lane channels-proposals-recall (agent feedback fb-1b79b2d9d4): the WRITE half — `DELETE im/v1/messages/:message_id`
  // (撤回) AS the user (the user token): the vendor takes back only a message the user sent, and only inside the tenant's
  // recall window (the admin console sets it; 24 h is the vendor's default — declared here, judged before any call)
  canRecall: Object.freeze({ windowSec: 24 * 3600 }),
  threads: Object.freeze({ read: 'vendor', replyInto: true, listing: 'separate', placements: Object.freeze(['chat', 'quote', 'thread']), rootReply: 'quote' }),
  reactions: Object.freeze({ read: 'list', add: true, remove: 'own', vocabulary: 'names', custom: 'none', perMessageMax: null }),
  // lane lark-search-poll (B-5aab, design §1.3): THE CHANGE FEED — `im/v1/messages/search` with an EMPTY query and a
  // `time_range` (V1): one page of ≤ 30 hits names every conversation with a new message the user can see (groups,
  // single chats, thread replies). 10 pages per sliding minute = 10 % of the vendor's 100/min TENANT tier (V3); the
  // window never reaches further back than an hour (a long stop's older span is a single-chat catch-up, and one more search
  // of every chat for the replies in topics, `topicPages`: no chat listing holds those, B-7169).
  // lane lark-p2p (2026-09-30): a hit's `create_time` is an ISO 8601 STRING (`2026-03-21T16:15:30+08:00`) — the vendor's
  // doc (im-v1/message/search, response `meta_data.create_time` "创建时间(iso8601)") and the production answer agree; the
  // .197 declaration `ms` read every one of 241 260 hits malformed. `reader: 2` = the hit reader's revision (a feed row
  // the old reader wrote starts over — the engine's `feedReaderHeal`)
  // lane lark-search-miss (owner 2026-10-11, measured read-only on the owner's account): what this search does NOT return —
  // `system` records (a member joined / left: 6 of the 7 misses that demoted the feed, 51 of 59 lifetime) — and the thread
  // replies, whose declared source is the topic check (the recent-roots recheck, 检查新话题): a miss of either is named,
  // never counted. Bot messages ARE returned (no app-sent card was ever missed), so `bots: false`
  changeFeed: Object.freeze({ via: 'search', scope: SEARCH_SCOPE, option: 'search', pageSize: 30, pagesPerPass: 5, perMin: 10, maxWindowSec: 3600, catchUp: Object.freeze({ chatType: 'p2p', pagesMax: 20, topicPages: 20 }),
    blind: Object.freeze({ msgTypes: Object.freeze(['system']), chatTypes: Object.freeze([]), bots: false, threadReplies: true }), describes: true, timeUnit: 'iso', reader: 2 }),
  // design 010 (B-c9be, lane channels-full-search): THE OWNER'S FULL SEARCH — the same endpoint with the owner's WORDS and
  // no time filter (F6: no filter = the whole searchable history), on a person's press only. 3 pages a press, 12 pages a
  // sliding minute beside the feed's 10 (22 of the vendor's 100/min tenant tier together); a hit read in context = the
  // chat's history at its instant (`around`, two `im/v1/messages` pages). VS3 — how CJK words match — is MEASURED on the
  // owner's first press (the engine's record `rec.feed.counters.fullSearch`): until it says substring, `match` stays
  // 'unknown' and the words say "may be related" (可能相关). THE LINE THAT FLIPS THEM: `match: 'unknown'` → 'substring'.
  search: Object.freeze({ via: 'query', scope: SEARCH_SCOPE, pageSize: 30, pagesPerPress: 3, perMin: 12, cost: 1, snippet: true, context: 'around', match: 'unknown', adds: 'older' }),
});
/**
 * THE REACTION VOCABULARY (lane channel-threads, 2026-09-28; vendor fact L9):
 * Lark's `emoji_type` is a NAME — mixed case (`THUMBSUP`, `ThumbsDown`,
 * `LGTM`, `OnIt`, `2022`) — never a unicode character. Case sensitivity is
 * NOT confirmed by the vendor, so a key's case is never changed. The names are
 * the vendor page's own list, in page order (scripts/fixtures/lark-emoji-
 * types.json, pinned by test-channel-reactions: same count, same names, every
 * key in the reaction-key alphabet, every glyph one emoji cluster). The glyph
 * is OURS — the nearest unicode picture drawn as TEXT (Lark's own art is its
 * sticker set; a reaction is content, drawn as the reader's emoji) — and the
 * label the English words the picker searches.
 */
const LARK_EMOJI = Object.freeze([
  ['OK', '👌', 'ok'], ['THUMBSUP', '👍', 'thumbs up'], ['THANKS', '🙏', 'thanks'], ['MUSCLE', '💪', 'muscle'], ['FINGERHEART', '🫰', 'finger heart'],
  ['APPLAUSE', '👏', 'applause'], ['FISTBUMP', '👊', 'fist bump'], ['JIAYI', '➕', 'plus one'], ['DONE', '✅', 'done'], ['SMILE', '🙂', 'smile'],
  ['BLUSH', '😊', 'blush'], ['LAUGH', '😄', 'laugh'], ['SMIRK', '😏', 'smirk'], ['LOL', '😂', 'lol'], ['FACEPALM', '🤦', 'facepalm'],
  ['LOVE', '😍', 'love'], ['WINK', '😉', 'wink'], ['PROUD', '😎', 'proud'], ['WITTY', '🤓', 'witty'], ['SMART', '🧐', 'smart'],
  ['SCOWL', '😒', 'scowl'], ['THINKING', '🤔', 'thinking'], ['SOB', '😭', 'sob'], ['CRY', '😢', 'cry'], ['ERROR', '😵', 'error'],
  ['NOSEPICK', '😑', 'nose pick'], ['HAUGHTY', '😤', 'haughty'], ['SLAP', '🤚', 'slap'], ['SPITBLOOD', '🤕', 'spit blood'], ['TOASTED', '🥵', 'toasted'],
  ['GLANCE', '👀', 'glance'], ['DULL', '😐', 'dull'], ['INNOCENTSMILE', '😇', 'innocent smile'], ['JOYFUL', '😆', 'joyful'], ['WOW', '😮', 'wow'],
  ['TRICK', '😜', 'trick'], ['YEAH', '✌️', 'yeah'], ['ENOUGH', '🙅', 'enough'], ['TEARS', '🥲', 'tears'], ['EMBARRASSED', '😅', 'embarrassed'],
  ['KISS', '😗', 'kiss'], ['SMOOCH', '😘', 'smooch'], ['DROOL', '🤤', 'drool'], ['OBSESSED', '🥰', 'obsessed'], ['MONEY', '🤑', 'money'],
  ['TEASE', '😝', 'tease'], ['SHOWOFF', '🤩', 'show off'], ['COMFORT', '🫂', 'comfort'], ['CLAP', '🙌', 'clap'], ['PRAISE', '🌟', 'praise'],
  ['STRIVE', '✊', 'strive'], ['XBLUSH', '😳', 'flushed'], ['SILENT', '🤐', 'silent'], ['WAVE', '👋', 'wave'], ['WHAT', '❓', 'what'],
  ['FROWN', '☹️', 'frown'], ['SHY', '🙈', 'shy'], ['DIZZY', '😵\u200d💫', 'dizzy'], ['LOOKDOWN', '🙄', 'look down'], ['CHUCKLE', '🤭', 'chuckle'],
  ['WAIL', '😫', 'wail'], ['CRAZY', '🤪', 'crazy'], ['WHIMPER', '🥺', 'whimper'], ['HUG', '🤗', 'hug'], ['BLUBBER', '😿', 'blubber'],
  ['WRONGED', '😣', 'wronged'], ['HUSKY', '🐕', 'husky'], ['SHHH', '🤫', 'shhh'], ['SMUG', '😼', 'smug'], ['ANGRY', '😡', 'angry'],
  ['HAMMER', '🔨', 'hammer'], ['SHOCKED', '😱', 'shocked'], ['TERROR', '😨', 'terror'], ['PETRIFIED', '😰', 'petrified'], ['SKULL', '💀', 'skull'],
  ['SWEAT', '😓', 'sweat'], ['SPEECHLESS', '😶', 'speechless'], ['SLEEP', '😴', 'sleep'], ['DROWSY', '😪', 'drowsy'], ['YAWN', '🥱', 'yawn'],
  ['SICK', '😷', 'sick'], ['PUKE', '🤮', 'puke'], ['BETRAYED', '😞', 'betrayed'], ['HEADSET', '🎧', 'headset'], ['EatingFood', '🍜', 'eating'],
  ['MeMeMe', '🙋', 'me me me'], ['Sigh', '😮\u200d💨', 'sigh'], ['Typing', '⌨️', 'typing'], ['Lemon', '🍋', 'lemon'], ['Get', '📥', 'got it'],
  ['LGTM', '🆗', 'looks good to me'], ['OnIt', '🏃', 'on it'], ['OneSecond', '⏳', 'one second'], ['VRHeadset', '🥽', 'vr headset'], ['YouAreTheBest', '🏅', 'you are the best'],
  ['SALUTE', '🫡', 'salute'], ['SHAKE', '🤝', 'handshake'], ['HIGHFIVE', '✋', 'high five'], ['UPPERLEFT', '↖️', 'upper left'], ['ThumbsDown', '👎', 'thumbs down'],
  ['SLIGHT', '🙃', 'slight'], ['TONGUE', '😛', 'tongue'], ['EYESCLOSED', '😌', 'eyes closed'], ['RoarForYou', '🦁', 'roar for you'], ['CALF', '🐮', 'calf'],
  ['BEAR', '🐻', 'bear'], ['BULL', '🐂', 'bull'], ['RAINBOWPUKE', '🌈', 'rainbow puke'], ['ROSE', '🌹', 'rose'], ['HEART', '❤️', 'heart'],
  ['PARTY', '🎉', 'party'], ['LIPS', '💋', 'lips'], ['BEER', '🍺', 'beer'], ['CAKE', '🎂', 'cake'], ['GIFT', '🎁', 'gift'],
  ['CUCUMBER', '🥒', 'cucumber'], ['Drumstick', '🍗', 'drumstick'], ['Pepper', '🌶️', 'pepper'], ['CANDIEDHAWS', '🍢', 'candied haws'], ['BubbleTea', '🧋', 'bubble tea'],
  ['Coffee', '☕', 'coffee'], ['Yes', '🙆', 'yes'], ['No', '🚫', 'no'], ['OKR', '🎯', 'okr'], ['CheckMark', '✔️', 'check mark'],
  ['CrossMark', '❌', 'cross mark'], ['MinusOne', '➖', 'minus one'], ['Hundred', '💯', 'hundred'], ['AWESOMEN', '🤘', 'awesome'], ['Pin', '📌', 'pin'],
  ['Alarm', '⏰', 'alarm'], ['Loudspeaker', '📢', 'loudspeaker'], ['Trophy', '🏆', 'trophy'], ['Fire', '🔥', 'fire'], ['BOMB', '💣', 'bomb'],
  ['Music', '🎵', 'music'], ['XmasTree', '🎄', 'christmas tree'], ['Snowman', '⛄', 'snowman'], ['XmasHat', '🎅', 'santa hat'], ['FIREWORKS', '🎆', 'fireworks'],
  ['2022', '🐯', '2022'], ['REDPACKET', '🧧', 'red packet'], ['FORTUNE', '💰', 'fortune'], ['LUCK', '🍀', 'luck'], ['FIRECRACKER', '🧨', 'firecracker'],
  ['StickyRiceBalls', '🍡', 'sticky rice balls'], ['HEARTBROKEN', '💔', 'heartbroken'], ['POOP', '💩', 'poop'], ['StatusFlashOfInspiration', '💡', 'flash of inspiration'], ['18X', '🔞', '18+'],
  ['CLEAVER', '🔪', 'cleaver'], ['Soccer', '⚽', 'soccer'], ['Basketball', '🏀', 'basketball'], ['GeneralDoNotDisturb', '⛔', 'do not disturb'], ['Status_PrivateMessage', '💬', 'private message'],
  ['GeneralInMeetingBusy', '📅', 'in a meeting'], ['StatusReading', '📖', 'reading'], ['StatusInFlight', '✈️', 'in flight'], ['GeneralBusinessTrip', '🧳', 'business trip'], ['GeneralWorkFromHome', '🏠', 'working from home'],
  ['StatusEnjoyLife', '🏖️', 'enjoying life'], ['GeneralTravellingCar', '🚗', 'travelling by car'], ['StatusBus', '🚌', 'bus'], ['GeneralSun', '☀️', 'sun'], ['GeneralMoonRest', '🌙', 'resting'],
  ['MoonRabbit', '🐇', 'moon rabbit'], ['Mooncake', '🥮', 'mooncake'], ['JubilantRabbit', '🐰', 'jubilant rabbit'], ['TV', '📺', 'tv'], ['Movie', '🎬', 'movie'],
  ['Pumpkin', '🎃', 'pumpkin'], ['BeamingFace', '😁', 'beaming face'], ['Delighted', '😃', 'delighted'], ['ColdSweat', '😥', 'cold sweat'], ['FullMoonFace', '🌝', 'full moon face'],
  ['Partying', '🥳', 'partying'], ['GoGoGo', '🏁', 'go go go'], ['ThanksFace', '🥹', 'thanks face'], ['SaluteFace', '🫡', 'salute face'], ['Shrug', '🤷', 'shrug'],
  ['ClownFace', '🤡', 'clown face'], ['HappyDragon', '🐉', 'happy dragon'],
].map(([key, glyph, label]) => Object.freeze({ key, glyph, label })));
/** The picker's quick row (≤ 24): the everyday answers in a work chat. */
const LARK_QUICK = Object.freeze(['THUMBSUP', 'OK', 'DONE', 'THANKS', 'Get', 'OnIt', 'LGTM', 'JIAYI', 'MUSCLE', 'APPLAUSE', 'HEART', 'PARTY',
  'Fire', 'Hundred', 'CheckMark', 'CrossMark', 'SMILE', 'LAUGH', 'LOVE', 'THINKING', 'WOW', 'FACEPALM', 'SOB', 'ThumbsDown']);

/** The vendor's name for ONE record (lane R5): the brand it was created in —
 *  Feishu (open.feishu.cn, the default) or Lark international. A declared
 *  label the client words with t(), never derived from the kind. */
function vendorNameOf(record) {
  const r = record || {};
  const b = BRANDS.includes(r.brand) ? r.brand : (r.options && BRANDS.includes(r.options.brand) ? r.options.brand : 'feishu');
  return b === 'lark' ? i18nKey('Lark') : i18nKey('Feishu');
}
/** The refresh token is valid for 7 days and RE-ISSUED at every automatic
 *  refresh (`tokenFromExchange` slides `refreshExpiresAt`), so a running
 *  instance never needs a re-authorization — only one off for longer. */
const RENEW_WINDOW_MS = 7 * 24 * 3600e3;

/** The vendor's `uuid` for an idempotency key: the key itself up to the cap,
 *  else a stable digest of it (the SAME key always maps to the SAME uuid). */
function uuidFor(idemKey) {
  const k = String(idemKey == null ? '' : idemKey);
  if (k && k.length <= UUID_MAX) return k;
  return crypto.createHash('sha1').update(k).digest('hex').slice(0, UUID_MAX);
}
/** Does a token record hold BOTH send scopes? */
function hasSendScopes(token) {
  const sc = Array.isArray(token && token.scopes) ? token.scopes : [];
  return SEND_SCOPES.every((s) => sc.includes(s));
}
/** The send verdict from the HELD scopes alone (inc-muk9jj0j-rel3): PURE — the
 *  engine re-judges every chat of the account when its credential changes;
 *  `convCaps` uses the SAME rule (its chat lookup is the READ half). */
function sendCapsOf(scopes) {
  const send = hasSendScopes({ scopes: Array.isArray(scopes) ? scopes : [] });
  return { sendAs: send ? ['user'] : [], why: send ? null : 'send-scope-not-granted' };
}
/** THE SCOPE VERDICT, grown a reactions half (lane channel-threads, spec §2.5): PURE — the engine re-judges every
 *  chat of the account when its credential changes, so reading / adding reactions narrows exactly like sending.
 *  `add` rides `im:message` (already asked for); `read` needs `im:message.reactions:read` (or `:readonly`). */
function capsOfScopes(scopes) {
  const sc = Array.isArray(scopes) ? scopes : [];
  const send = sendCapsOf(sc);
  const read = REACTIONS_READ_SCOPES.some((s) => sc.includes(s));
  const add = REACTIONS_WRITE_SCOPES.some((s) => sc.includes(s));
  // lane lark-upload-preflight: a FILE rides the send AND an upload scope — the `send-attachment` offer reads this row
  const upload = UPLOAD_SCOPES.some((s) => sc.includes(s));
  const files = { send: send.sendAs.length > 0 && upload, why: !send.sendAs.length ? send.why : upload ? null : 'attachments-not-sendable', requiredScopes: upload ? [] : UPLOAD_CONSENT_SCOPES.slice() };   // what to ENABLE: never the deprecated V2
  return { ...send, reactions: { read, add, why: read && add ? null : 'reactions-scope-not-granted' }, files };
}

// ── the vendor's message shape → ONE plain-text record ──────────────────
/** `body.content` is a JSON string whose shape depends on `msg_type`. */
function parseContent(raw) {
  if (raw == null) return null;
  if (typeof raw === 'object') return raw;
  try { return JSON.parse(String(raw)); } catch { return null; }
}
/** A `post` (rich text) body: `content` is an array of lines, each an array
 *  of `{tag, text|user_name|href|image_key…}` elements. Flattened to text;
 *  an `at` element becomes `@<name>` (it is not an ordinal placeholder). */
/** The tokens `textOf` writes for a picture / a video (R3: also the
 *  attachment's `placeholder`, so the two can never spell it differently). */
const IMAGE_TOKEN = '[image]';
const VIDEO_TOKEN = '[video]';
/** A post's body: `{title, content}` at the top (the `im/v1` list answer) or
 *  under a locale key (`zh_cn` / `en_us` — the event and some older answers).
 *  ONE reader for the text AND the attachments (R3: the two used to disagree
 *  about the wrapper, so a wrapped post named "[image]" with no attachment). */
const postBody = Blocks.larkPostBody;   // §25: the ONE reader lives with the render rung (text, attachments AND blocks read it)
function postText(c0) {
  const c = postBody(c0);
  const lines = Array.isArray(c && c.content) ? c.content : [];
  const out = [];
  if (c && c.title) out.push(String(c.title));
  for (const line of lines) {
    if (!Array.isArray(line)) continue;
    out.push(line.map((el) => {
      if (!el || typeof el !== 'object') return '';
      switch (el.tag) {
        // lane channel-rich (D1): markup in an element is READ (never printed) — the same reader as the blocks
        case 'text': case 'md': return Blocks.larkPlainText(String(el.text || ''));
        case 'a': return `${Blocks.markupPlainLine(String(el.text || ''))}${el.href ? ` (${el.href})` : ''}`;
        case 'at': return `@${Blocks.markupPlainLine(String(el.user_name || '')) || el.user_id || ''}`;
        case 'img': return IMAGE_TOKEN;
        case 'media': return VIDEO_TOKEN;
        case 'emotion': return `[${el.emoji_type || 'emoji'}]`;
        case 'code_block': return String(el.text || '');
        case 'hr': return '—';
        default: return Blocks.larkPlainText(String(el.text || ''));
      }
    }).join(''));
  }
  return out.join('\n');
}
/** An interactive card's words for an agent (lane channel-rich, D1): "[card] <title>" then its elements' text. */
function cardText(c) {
  const title = Blocks.markupPlainLine(Blocks.cardTitleOf(c));
  const body = blocksToPlain(Blocks.larkCardBlocks(c, [], {})).trim();
  return [title ? `[card] ${title}` : '[card]', body].filter(Boolean).join('\n');
}
/** Plain text for every `msg_type` this adapter recognises; an unknown type
 *  is named rather than dropped (a message that was sent is a message). */
function textOf(item) {
  // lane channel-rich (D1): the markup reader for a body that carries a tag, then the fence: a `<…>` named as one of
  // OUR frames becomes ‹…›, any other is content as written (owner 2026-10-09). GUARDED (security verify, 2026-09-28): a body the reader
  // cannot read is its raw words behind the wall, never a throw — a throwing normalizer is a poison message
  // that fails every pass of its conversation
  try { return Blocks.quoteTags(textOfRaw(item)); } catch {
    const c = parseContent(item && item.body && item.body.content);
    return Blocks.quoteTags(String((c && (c.text || c.title)) || `[${(item && item.msg_type) || 'message'}]`).slice(0, 64 * 1024));
  }
}
function textOfRaw(item) {
  const c = parseContent(item.body && item.body.content);
  if (item.deleted === true) return '[deleted]';
  switch (item.msg_type) {
    case 'text': return Blocks.larkPlainText(String((c && c.text) || ''));
    case 'post': return postText(c);
    case 'image': return IMAGE_TOKEN;
    case 'file': return `[file: ${(c && c.file_name) || 'file'}]`;
    case 'audio': return '[audio]';
    case 'media': return `[video${c && c.file_name ? `: ${c.file_name}` : ''}]`;
    case 'sticker': return '[sticker]';
    case 'share_chat': return '[shared a chat]';
    case 'share_user': return '[shared a contact]';
    case 'merge_forward': return '[forwarded messages]';
    case 'interactive': return cardText(c);
    case 'system': return Blocks.larkPlainText(String((c && (c.text || c.template)) || '[system]'));
    case 'location': return `[location${c && c.name ? `: ${c.name}` : ''}]`;
    case 'folder': return `[folder: ${(c && c.file_name) || 'folder'}]`;
    default: return `[${item.msg_type || 'message'}]`;
  }
}
/** Attachments a message carries (2026-09-26: FETCHED on demand through
 *  `fetchAttachment`): an image's `image_key`, a file / media / audio's
 *  `file_key`, and every image and video INSIDE a rich-text `post`
 *  (`img.image_key`, `media.file_key`). `mime` 'image/*' is what
 *  `type=image` is asked with (the resource endpoint answers the concrete
 *  type, which the cache stores). R3 (2026-09-26, "lark图像不能预览吗？"): an
 *  image carries `placeholder: '[image]'` — the token `textOf` wrote for it —
 *  so the window can drop that line once the picture itself is drawn — and NO
 *  invented name (the vendor gives a picture none: the window says "image" in
 *  the device's language, the cache keeps the resource's own file name). */
function attachmentsOf(item) {
  const c = parseContent(item.body && item.body.content) || {};
  if (item.msg_type === 'image' && c.image_key) return [{ id: c.image_key, name: null, bytes: null, mime: 'image/*', placeholder: IMAGE_TOKEN }];
  if ((item.msg_type === 'file' || item.msg_type === 'media' || item.msg_type === 'audio' || item.msg_type === 'folder') && c.file_key) return [{ id: c.file_key, name: c.file_name || item.msg_type, bytes: null, mime: item.msg_type === 'media' ? 'video/*' : item.msg_type === 'audio' ? 'audio/*' : null }];
  if (item.msg_type === 'post') {
    const out = [];
    for (const line of postBody(c).content) for (const el of Array.isArray(line) ? line : []) {
      if (!el || typeof el !== 'object') continue;
      if (el.tag === 'img' && el.image_key) out.push({ id: String(el.image_key), name: null, bytes: null, mime: 'image/*', placeholder: IMAGE_TOKEN });
      else if (el.tag === 'media' && el.file_key) out.push({ id: String(el.file_key), name: el.file_name || 'video', bytes: null, mime: 'video/*', placeholder: VIDEO_TOKEN });
    }
    return out;
  }
  return [];
}
/** `mentions[]` in ORDINAL order: `@_user_1` is mentions[0] (design §4). */
function mentionsOf(item) {
  const ms = Array.isArray(item.mentions) ? item.mentions.slice() : [];
  const ord = (m) => { const mm = /^@_user_(\d+)$/.exec(String((m && m.key) || '')); return mm ? Number(mm[1]) : Number.MAX_SAFE_INTEGER; };
  ms.sort((a, b) => ord(a) - ord(b));
  // lane attention-rule-at-you: @所有人 (`@_all`) is a BROADCAST (D21) — its own id, never a person's, so it never reads as @ me
  return ms.map((m) => (String((m && m.key) || '') === '@_all' ? { id: '!all', name: 'all', kind: 'broadcast' } : { id: String((m && m.id) || ''), name: String((m && m.name) || '') }));
}

// ── D3 (lane channel-rich, 2026-09-28): A BOT HAS A NAME ────────────────
// The owner: "lark 里还有标记为 app 的情况，其实是个 bot 应该是有名字的". A
// sender with `sender_type: 'app'` is an APPLICATION (its id an `app_id`,
// `cli_…`), and the chat-members endpoint never lists bots — so its name
// comes from the application API: `GET /open-apis/application/v6/
// applications/:app_id?lang=…` with a TENANT token (scope
// `admin:app.info:readonly`, or `application:application:self_manage` for
// our own app). ONE resolver: the names live here, per app id, beside the
// member names (the same 6 h TTL; a REFUSAL is remembered as long, so a
// missing scope is asked once, not per message, and said once in the log),
// and every surface reads `author.name`. A name a message's own mentions
// carry for that app id is taken for free. When nothing names it: "Bot" +
// the id's last four characters — NEVER the literal "app".
/** app_id → {name|null, at, why} — module-wide: an app id names one application whichever account reads it. */
const APP_NAMES = new Map();
const APP_NAMES_MAX = 2000;
/** The row's words when nothing names the bot. */
function botFallbackName(appId) {
  const id = String(appId || '').replace(/[^A-Za-z0-9]/g, '');
  return id ? `Bot ${id.slice(-4)}` : 'Bot';
}
/** The name this process knows for an app id (resolved, or a message's mention), else ''. */
function knownAppName(appId) {
  const h = APP_NAMES.get(String(appId || ''));
  return h && h.name ? h.name : '';
}
function rememberAppName(appId, name, { at = Date.now(), why = null, weak = false } = {}) {
  const id = String(appId || '');
  if (!id) return;
  const cur = APP_NAMES.get(id);
  if (weak && cur && cur.name) return;   // a mention's name never overwrites the API's
  APP_NAMES.set(id, { name: name ? (peerName(name, 200) || null) : null, at, why, weak: !!weak });
  if (APP_NAMES.size > APP_NAMES_MAX) APP_NAMES.delete(APP_NAMES.keys().next().value);
}
/** The name an app sender is shown with: the resolved one, else the fallback. */
function appNameOf(appId, names = null) {
  return (names && typeof names.get === 'function' && names.get(String(appId))) || knownAppName(appId) || botFallbackName(appId);
}
/** Free names: a message that @-mentions an application carries its name (`id_type: app_id`). */
function seedAppNamesFrom(item, at = Date.now()) {
  for (const m of Array.isArray(item && item.mentions) ? item.mentions : []) {
    if (m && m.id_type === 'app_id' && m.id && m.name) rememberAppName(String(m.id), Blocks.markupPlainLine(String(m.name)), { at, weak: true });
  }
}
// ── lane lark-threads (B1/B5, 2026-10-01): WHO IS THIS — a person's profile, read ONCE per 6 h per id ──────────────
// `contact/v3/users/:id` (doc: name, en_name, nickname — the organization's alias for the person —, job_title,
// department_ids; NO per-viewer remark: what the owner wrote in his own Lark client is readable by no API) and the
// department's name (`contact/v3/departments/:id`, 24 h). Module-wide (an open_id names one person per app, whichever
// account reads it), bounded; a refusal is remembered as long as a hit, so a missing scope is asked once.
const PEOPLE = new Map();   // open_id → {name, enName, nickname, jobTitle, deptIds:[], at, why}
/** What the member / people lookups SAID once (a dissolved chat, a refused privilege) — never a line per pass. */
const SAID_MEMBERS = new Set();
const PEOPLE_MAX = 5000;
const DEPTS = new Map();    // open_department_id → {name, at, why}
const DEPTS_TTL_MS = 24 * 3600e3;
/** Contact lookups ONE page may ask (B1: ≤ 3 per pass per conversation — the unnamed first), and per minute per account
 *  (B5: ≤ 20 — every one paced + metered through the gate). */
const PEOPLE_LOOKUPS_PER_CALL = 3;
const PEOPLE_PER_MIN = 20;
const pName = (v) => (typeof v === 'string' ? (peerName(Blocks.markupPlainLine(v), 200) || '') : '');
/** THE PROFILE ANSWER'S READER (PURE, bounded): `data.user` → {name, enName, nickname, jobTitle, deptIds ≤ 5}. */
/** lane channel-avatars (B-5fe1): the picture address a `contact/v3/users/:id` answer names — `avatar.avatar_72` (else
 *  `avatar_240`), https on Lark's own picture hosts only, ≤ 2048 chars; '' = the person has no picture. Peer bytes:
 *  read through this ONE bounded reader, never handed to a client (the address may carry a token). */
const AVATAR_ORIGINS = Object.freeze(['https://feishucdn.com', 'https://larksuitecdn.com']);   // Lark's picture hosts and their subdomains (s1-imfile.feishucdn.com …)
const avatarHostOk = (h) => AVATAR_ORIGINS.some((o) => { const d = o.slice('https://'.length); return h === d || h.endsWith('.' + d); });
function avatarUrlOf(data) {
  const u = data && typeof data === 'object' && data.user && typeof data.user === 'object' ? data.user : null;
  const av = u && u.avatar && typeof u.avatar === 'object' ? u.avatar : null;
  const raw = av ? [av.avatar_72, av.avatar_240].find((x) => typeof x === 'string' && x.length > 0 && x.length <= 2048) : null;
  if (!raw) return '';
  let url;
  try { url = new URL(raw); } catch { return ''; }
  return url.protocol === 'https:' && !url.username && !url.password && avatarHostOk(url.hostname) ? url.href : '';
}
/** lane channels-list-polish: a GROUP's picture address — `im/v1/chats/:id` answers `data.avatar` (a URL string on Lark's
 *  picture hosts) to a member, user token included; the same host rule, ≤ 2048 chars; '' = the chat has no picture. */
function chatAvatarUrlOf(data) {
  const raw = data && typeof data === 'object' && typeof data.avatar === 'string' && data.avatar.length <= 2048 ? data.avatar : '';
  if (!raw) return '';
  let url;
  try { url = new URL(raw); } catch { return ''; }
  return url.protocol === 'https:' && !url.username && !url.password && avatarHostOk(url.hostname) ? url.href : '';
}
/** How many people ONE account's memo keeps (the oldest answer goes first). */
const PEOPLE_MEMO_MAX = 2000;
/** B-c756's sibling (主开发 r14470): the field of this kind's consent identity that names the account's OWN id — the same id the people
 *  memo keeps as its `self` (user_info's open_id): a re-sign-in whose consent states another one drops the memo (channels-auth.js) */
const PEOPLE_SELF_KEY = 'openId';
/** The picture's bytes, bounded at 256 KiB WHILE reading (a chunked answer says no length; a wrong one says less). */
async function readAvatarBytes(r, what) {
  const MAX = 256 * 1024;
  if (Number((r.headers && r.headers.get && r.headers.get('content-length')) || 0) > MAX) throw new ChannelError('too-large', `${what}: over the 256 KiB bound`, { retryable: false });
  if (!(r.body && typeof r.body.getReader === 'function')) { const b = Buffer.from(await r.arrayBuffer()); if (b.length > MAX) throw new ChannelError('too-large', `${what}: over the 256 KiB bound`, { retryable: false }); return b; }
  const rd = r.body.getReader(), parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    n += value.length;
    if (n > MAX) { try { await rd.cancel(); } catch { } throw new ChannelError('too-large', `${what}: the answer ran past the 256 KiB bound — cancelled, nothing kept`, { retryable: false }); }
    parts.push(Buffer.from(value));
  }
  return Buffer.concat(parts);
}
function readPersonAnswer(data) {
  const u = data && typeof data === 'object' && data.user && typeof data.user === 'object' ? data.user : null;
  if (!u) return null;
  const deptIds = (Array.isArray(u.department_ids) ? u.department_ids.slice(0, 5) : []).filter((x) => typeof x === 'string' && x.length > 0 && x.length <= 128 && !/[\u0000-\u001f]/.test(x));
  return { name: pName(u.name), enName: pName(u.en_name), nickname: pName(u.nickname), jobTitle: pName(u.job_title), deptIds };
}
/** A person's profile alternatives for `author.alt` (only what differs from the head name / is set). */
function personAltOf(id) {
  const p = PEOPLE.get(String(id || ''));
  if (!p || !p.name && !p.nickname && !p.enName) return null;
  const alt = {};
  if (p.enName && p.enName !== p.name) alt.enName = p.enName;
  if (p.nickname && p.nickname !== p.name) alt.nickname = p.nickname;
  if (p.jobTitle) alt.jobTitle = p.jobTitle;
  const d = (p.deptIds || []).map((x) => DEPTS.get(x)).find((x) => x && x.name);
  if (d) alt.department = d.name;
  return Object.keys(alt).length ? alt : null;
}
function rememberPerson(id, v, at) {
  PEOPLE.delete(id); PEOPLE.set(id, { ...v, at });
  while (PEOPLE.size > PEOPLE_MAX) PEOPLE.delete(PEOPLE.keys().next().value);
}
/** THE READ-TIME VIEW of a stored record (the engine asks it for every read — the window, an agent's read,
 *  a search): a bot a record stored before D3 calls "app" gets its name (or the fallback), and a text a
 *  record stored before D1 carries markup in is read by the same markup reader. The store is never rewritten. */
/** A STORED RECORD'S VENDOR FACTS, by name (lane dc-channels-blocks, C5 — the engine read `raw.tenant_key` and
 *  `raw.msg_type` itself): the sender's tenant (the external-author verdict) and the message type (the change
 *  feed's missed-type counters). */
function rawFacts(record) {
  const raw = (record && record.raw) || {};
  return { tenant: raw.tenant_key, type: raw.msg_type };
}
function recordView(record) {
  const r = record;
  if (!r || typeof r !== 'object') return r;
  let out = r;
  const a = r.author || {};
  if (a.isBot && (!a.name || a.name === 'app' || /^Bot( [A-Za-z0-9]{1,4})?$/.test(a.name))) {
    const nm = appNameOf(a.id);
    if (nm !== a.name) {
      out = { ...out, author: { ...a, name: nm } };
      // lane message-facts-lark: the `via` chip names the app as the head does — its party renamed the same way, through
      // the record's validator (the name door), only when it still carries the old name
      const fs0 = Array.isArray(r.facts) ? r.facts : null;
      const vi = fs0 ? fs0.findIndex((f) => f && f.k === 'via' && f.v && String(f.v.id || '') === String(a.id || '') && String(f.v.name || '') === String(a.name || '')) : -1;
      if (vi >= 0) { const v = validateFacts(fs0.map((f, i) => (i === vi ? { ...f, v: { ...f.v, name: nm } } : f))); if (v.ok) out.facts = v.facts; }
    }
  }
  // lane lark-threads (B1/B5): a PERSON the profile cache knows — an unnamed author gets the profile's name, and every
  // author its alternatives (the nickname, the department…) for the view's head; the store is never rewritten
  if (!a.isBot && a.id && PEOPLE.has(String(a.id))) {
    const p = PEOPLE.get(String(a.id));
    const alt = personAltOf(a.id);
    const cur = out.author || a;
    const name = cur.name || (p && p.name) || '';
    if (name !== cur.name || (alt && JSON.stringify(alt) !== JSON.stringify(cur.alt || null))) out = { ...out, author: { ...cur, name, ...(alt ? { alt } : {}) } };
  }
  const type = String((r.raw && r.raw.msg_type) || '');
  if ((type === 'text' || type === 'post' || type === 'system' || type === 'interactive' || !type) && Blocks.carriesTag(r.text)) {
    out = { ...out, text: Blocks.quoteTags(Blocks.larkPlainText(r.text)) };
  }
  return out;
}

/**
 * THE BY-ID ANSWER'S VERDICT (lane lark-threads A4, 2026-10-01) — PURE, bounded before parse. `GET /im/v1/messages/
 * :message_id` answers `data.items` (the message, plus the children of a merged forward — the doc: "合并转发消息 … 返回
 * 父消息及 N 条子消息"); each item carries `thread_id` when it lives in a topic ("话题消息包含 thread_id") and
 * `root_id` / `parent_id` only on a reply. The one item that IS the asked message decides (≤ BYID_ITEMS_MAX read):
 *   absent   no item names the message (a deleted or recalled message answers no content)
 *   foreign  the item names ANOTHER chat (never a record of this conversation — the walk's identity belt)
 *   deleted  `deleted: true`
 *   reply    a thread REPLY (`thread_id` + `root_id` ≠ itself): the record + the ROOT's patch {vendorId: root_id, threadKey}
 *   root     a topic ROOT (`thread_id`, no other root): the root's own patch
 *   plain    no `thread_id` — a message the chat listing does show (counted, never retried)
 * → { kind, item|null, threadKey|null, rootPatch: {vendorId, threadKey}|null }
 */
const BYID_ITEMS_MAX = 20;
const BYID_ID_MAX = 512;
const byIdOk = (v) => typeof v === 'string' && v.length > 0 && v.length <= BYID_ID_MAX && !/[\u0000-\u001f\u007f]/.test(v);
function readByIdAnswer(data, { messageId, convId } = {}) {
  const none = (kind) => ({ kind, item: null, threadKey: null, rootPatch: null });
  const items = data && typeof data === 'object' && Array.isArray(data.items) ? data.items.slice(0, BYID_ITEMS_MAX) : [];
  const want = String(messageId || '');
  const item = items.find((m) => m && typeof m === 'object' && !Array.isArray(m) && String(m.message_id || '') === want) || null;
  if (!item) return none('absent');
  if (item.chat_id !== undefined && item.chat_id !== null && String(item.chat_id) !== String(convId || '')) return none('foreign');
  if (item.deleted === true) return none('deleted');
  const tk = byIdOk(item.thread_id) ? item.thread_id : null;
  if (!tk) return { kind: 'plain', item, threadKey: null, rootPatch: null };
  const root = byIdOk(item.root_id) && item.root_id !== want ? item.root_id : null;
  if (root) return { kind: 'reply', item, threadKey: tk, rootPatch: { vendorId: root, threadKey: tk } };
  return { kind: 'root', item, threadKey: tk, rootPatch: { vendorId: want, threadKey: tk } };
}
const BYID_KINDS = Object.freeze(['absent', 'foreign', 'deleted', 'reply', 'root', 'plain']);

/**
 * A MESSAGE'S FACTS from the vendor item (lane message-facts-lark, B-f066 part 2 — design 007 "Lark now"; PURE): `via` = the
 * application a message came through (`sender_type: 'app'` — its id and the name the head shows), `forwarded-from` = a
 * merged forward (`msg_type: 'merge_forward'`; the list item names no original sender, so the party is nameless `{}`),
 * `edited` = `updated: true` at its `update_time` (epoch ms — no readable instant, no fact: a time is never invented),
 * `recalled` = `deleted: true` (the vendor's 撤回). An unedited, unforwarded person's message emits none. The record's
 * validator judges every string (the name door) and the contract suite holds the kinds to `caps.facts`.
 */
function factsOfItem(item, { appName = '' } = {}) {
  const out = [];
  const sender = (item && item.sender) || {};
  if (sender.sender_type === 'app' && (sender.id || appName)) out.push({ k: 'via', v: { id: String(sender.id || ''), name: String(appName || '') } });
  if (item && item.msg_type === 'merge_forward') out.push({ k: 'forwarded-from', v: {} });
  const upd = Number(item && item.update_time);
  if (item && item.updated === true && Number.isFinite(upd) && upd > 0) out.push({ k: 'edited', v: upd });
  if (item && item.deleted === true) out.push({ k: 'recalled', v: true });
  return out;
}

/** ONE vendor item → ONE ChannelRecord. `names` maps open_id → display name
 *  (chat members, cached) and app_id → application name (D3); `selfId` is
 *  the authorizing user's open_id. */
/** lane lark-system-records: Lark's SYSTEM message content (documented shape) is `{template, <name>: [...]}` — the template's
 *  `{name}` placeholders name ARRAYS of the content (`from_user`, `to_chatters`, … display names) — filled by the blocks
 *  rung's own bounded `larkSystemSentence`, read as words (`markupPlainLine`: a name's markup gone); a placeholder the
 *  content does not fill is dropped (never a brace left), whitespace folded, '' when nothing is left (the client words
 *  the kind — never ' '). */
function systemWordsOf(c) {
  return Blocks.markupPlainLine(Blocks.larkSystemSentence(c, '')).replace(/\{[A-Za-z_]{0,40}\}/g, '').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
}
/** The notice's KIND off the vendor's TEMPLATE words (never the filled names): src/channel-record.js SYSTEM_KINDS. */
const SYSTEM_KIND_WORDS = [['recall', /recall|撤回/i], ['rename', /rename|changed the (?:group|chat) name|群名称|改名/i], ['leave', /\bleft\b|\bleave|removed|退出|移出|移除/i], ['join', /join|invite|added|加入|邀请/i]];
function systemKindOf(c) {
  const tpl = String((c && (c.template || c.text)) || '').slice(0, 4096);
  for (const [k, re] of SYSTEM_KIND_WORDS) if (re.test(tpl)) return k;
  return 'other';
}
/** A SYSTEM message (`msg_type: system`) or one that names no sender at all (`sender_type` null, no id) is the vendor
 *  talking about the chat — kind system: no author, no place, no facts, its words filled (src/channel-record.js). */
function isSystemItem(item) { const s = item && item.sender; return !!item && (item.msg_type === 'system' || !s || (!s.id && !s.sender_type)); }
function systemRecordOf(adapterId, convId, item, names) {
  const c = parseContent(item.body && item.body.content) || {};
  const text = systemWordsOf(c);
  return makeRecord({
    adapterId, convId, vendorId: String(item.message_id || ''), at: Number(item.create_time) || 0,
    kind: 'system', systemKind: systemKindOf(c), author: {}, text,
    blocks: Blocks.larkToBlocks(item, [], { names, text }),   // the rung's one `sys` line (the window draws the record's words)
    raw: { msg_type: item.msg_type || null, chat_id: item.chat_id || null, sender_type: null, updated: item.updated || null },
  }, { resolveMentions: false });
}

function toRecord(adapterId, convId, item, { names = new Map(), selfId = null, selfTenant = null } = {}) {
  if (isSystemItem(item)) return systemRecordOf(adapterId, convId, item, names);   // lane lark-system-records: nobody's message
  const sender = item.sender || {};
  const sid = String(sender.id || '');
  const text = textOf(item);
  const mentions = mentionsOf(item);
  seedAppNamesFrom(item);
  const isApp = sender.sender_type === 'app';
  const facts = factsOfItem(item, { appName: isApp ? appNameOf(sid, names) : '' });   // lane message-facts-lark: the app named as the head names it
  return makeRecord({
    adapterId, convId,
    vendorId: String(item.message_id || ''),
    at: Number(item.create_time) || 0,
    // lane lark-threads (B1/B4/B5): an unnamed person named by the profile cache; the profile's alternatives; EXTERNAL when
    // the sender's tenant is not the account's (both known without a call — the sender's `tenant_key`, the account's own)
    author: { id: sid, name: isApp ? appNameOf(sid, names) : (names.get(sid) || (PEOPLE.get(sid) || {}).name || ''), isSelf: !!selfId && sid === selfId, isBot: isApp,
      ...(!isApp && personAltOf(sid) ? { alt: personAltOf(sid) } : {}),
      ...(!isApp && selfTenant && sender.tenant_key && String(sender.tenant_key) !== String(selfTenant) ? { external: true } : {}) },
    text,
    mentions,
    attachments: attachmentsOf(item),
    // §25: the render tree from the VENDOR item (the post's links / mentions /
    // pictures survive here and nowhere else — `text` is flattened)
    blocks: Blocks.larkToBlocks(item, mentions, { names, text }),
    // THE RECORD'S PLACE (lane channel-threads, vendor facts L1–L3): `parent_id` is what it answers, the
    // THREAD is `thread_id` (an `omt_…` topic) else the reply chain's `root_id`, and the ROOT message is
    // `root_id` — kept as `root` (it used to be dropped whenever a thread id existed, so the root of an
    // `omt_` thread could only be guessed); makeRecord drops a self-reference and a root with no place
    replyTo: item.parent_id ? String(item.parent_id) : null,
    threadKey: item.thread_id ? String(item.thread_id) : (item.root_id ? String(item.root_id) : null),
    root: item.root_id ? String(item.root_id) : null,
    raw: { msg_type: item.msg_type || null, chat_id: item.chat_id || null, sender_type: sender.sender_type || null, updated: item.updated || null, ...(typeof sender.tenant_key === 'string' && sender.tenant_key.length <= 64 ? { tenant_key: sender.tenant_key } : {}) },
    ...(facts.length ? { facts } : {}),   // a message with none stays byte-identical
  });
}

/** The vendor's page continuation. The documented field is `page_token`
 *  (beside `has_more`); the ops notes this design was written from call it
 *  `next_page_token`, so both spellings are read — a page that names either
 *  is a page that continues. */
const nextToken = (d) => (d && d.has_more !== false && (d.next_page_token || d.page_token)) ? String(d.next_page_token || d.page_token) : null;

// ── typed failures ─────────────────────────────────────────────────────
/** Lark's own error codes that mean "this token is dead" / "slow down" / "no permission". */
const CODE_AUTH = new Set([99991661, 99991663, 99991664, 99991665, 99991667, 99991668, 99991669, 99991670, 99991671, 20001, 20003, 20005, 20007, 20008, 20026, 20027, 20050]);
/** lane channel-reauth-visible (the hub's Lark, 2026-10-23 06:46 PT: `20064` — the same user signed in to the same app on
 *  another instance — arrived as `vendor-error`, so 30 passes re-POSTed a dead grant behind a LOW "3 consecutive failed
 *  passes" line for 7 h): the token endpoint's own codes for a DEAD refresh token, each with its cause (channel-caps
 *  SIGNIN_CAUSES), and its words for one — a refresh refused this way is `auth-expired` at the FIRST answer. */
const REFRESH_DEAD = new Map([[20037, 'token-expired'], [20064, 'revoked-elsewhere'], [20073, 'refresh-refused']]);
const REFRESH_DEAD_WORDS = /refresh[ _-]?token[^.]{0,80}?\b(revoked|refused|expired|invalid|used|not exist)/i;
/** A token-refresh failure as the sign-in fact it is: a dead grant ⇒ `auth-expired` + its cause; a rate refusal, a 5xx or
 *  a network failure stays what it was (the ladder retries those). */
function refreshFailure(e) {
  if (!(e instanceof ChannelError) || e.code === 'rate-limited' || e.code === 'transport' || (e.detail && (e.detail.tokenDropped || e.detail.paceAborted))) return e;
  const code = e.detail && Number(e.detail.code);
  const cause = REFRESH_DEAD.get(code) || (e.code === 'auth-expired' || REFRESH_DEAD_WORDS.test(String(e.message || '')) ? 'refresh-refused' : null);
  if (!cause) return e;
  return new ChannelError('auth-expired', e.message, { retryable: false, detail: { ...(e.detail || {}), cause } });
}
const CODE_RATE = new Set([99991400, 99991401, 99991402, 99991403, 11232, 230020]);
const CODE_FORBIDDEN = new Set([99991672, 99991679, 230002, 230006, 230011, 230013, 230014]);
const CODE_NOT_FOUND = new Set([230001, 230003, 230026]);
/** lane channel-record-revisions: a message read by id answered with one of these WAS recalled / deleted by its sender. */
const RECALL_CODES = new Set([230011, 230110]);
/** B-fbac: Lark's «File not in message» — the resource key does not belong to the message asked (the doc's 234003). */
const RESOURCE_NOT_IN_MESSAGE = 234003;
/** B-fbac: Lark's «Action unavailable as the message has been deleted» (230110 — a recall too) on the resource route. */
const MESSAGE_DELETED = 230110;
function typedFailure(status, body, what, retryAfterSec = null) {
  const code = body && Number(body.code);
  const msg = (body && (body.msg || body.error_description || body.error)) || `HTTP ${status}`;
  if (status === 401 || CODE_AUTH.has(code)) return new ChannelError('auth-expired', `${what}: ${msg} (${code || status})`, { retryable: false, detail: { code, status } });
  // lane R5: the vendor's `x-ogw-ratelimit-reset` (seconds) rides the refusal — the engine waits exactly that, never a 15-minute park
  // verify r3 (T2 ⑤): 99991400 is the APP's frequency limit, 99991403 THIS USER's (the vendor's error-code list) — the
  // recorded fixtures carry only 99991400, so the user-level kind is unmeasured; both park the ACCOUNT (the safe reading:
  // every call of this sign-in rides the same app) and the words say which limit answered
  if (status === 429 || CODE_RATE.has(code)) return new ChannelError('rate-limited', `${what}: ${msg} (${code || status})${code === 99991403 ? ' — the user-level limit' : code === 99991400 ? ' — the app-level limit' : ''}`, { retryable: true, detail: { code, status, retryAfterSec: Number.isFinite(retryAfterSec) ? retryAfterSec : null } });
  if (status === 403 || CODE_FORBIDDEN.has(code)) {
    // lane lark-search-poll (§2.5): the vendor's own words name the scope it wants ("… one of these privileges …") —
    // read BOUNDED (the first 4 KiB, ≤ 8 names of ≤ 64 characters in the scope alphabet) into `requiredScopes`
    const requiredScopes = requiredScopesOf(msg);
    return new ChannelError('forbidden', `${what}: ${msg} (${code || status})`, { retryable: false, detail: { code, status, ...(requiredScopes.length ? { requiredScopes } : {}) } });
  }
  if (status === 404 || CODE_NOT_FOUND.has(code)) return new ChannelError('not-found', `${what}: ${msg} (${code || status})`, { retryable: false, detail: { code, status } });
  // verify r3: a 5xx's Retry-After rides the failure too — the engine's failure ladder waits at least that long
  if (status >= 500) return new ChannelError('transport', `${what}: ${msg} (${status})`, { retryable: true, detail: { code, status, ...(Number.isFinite(retryAfterSec) && retryAfterSec > 0 ? { retryAfterSec } : {}) } });
  return new ChannelError('vendor-error', `${what}: ${msg} (${code || status})`, { retryable: false, detail: { code, status } });
}

/** The scope names a refusal's words carry (Lark's "required one of these privileges: [a, b]"), bound before parse:
 *  the first 4 KiB only, a linear scan, ≤ 8 names, each ≤ 64 characters of the scope alphabet. */
const SCOPE_NAME_RE = /(?<![A-Za-z0-9_.:])[a-z][a-z0-9_]{0,31}(?::[a-z0-9_.]{1,40}){1,3}(?![A-Za-z0-9_.:])/g;   // whole tokens only — a truncated prefix of an over-long one is not a scope
function requiredScopesOf(msg) {
  const head = String(msg == null ? '' : msg).slice(0, 4096);
  const out = [];
  for (const m of head.matchAll(SCOPE_NAME_RE)) {
    const x = m[0];
    if (x.length <= 64 && !out.includes(x)) out.push(x);
    if (out.length >= 8) break;
  }
  return out;
}

/**
 * A BOUND ON LIVE LOOP TIME (lane lark-refresh-stall R1 — the owner's hub, 2026-10-26 13:34 PT: the loop held 12–17 s
 * several times in a row; 2026-10-27 19:17 PT: an 89.5-min NFS hold). The token refresh ran under
 * `AbortSignal.timeout(20000)`: the timer came due WHILE the loop was held, and libuv runs due timers BEFORE it polls the
 * sockets, so the abort fired with the vendor's answer already waiting in the socket — the single-use refresh token was
 * spent, its successor dropped, and the retry was refused 20064. Here a 1 s MONOTONIC tick counts only the time the loop
 * RAN: a tick that comes late (the loop was held) counts one tick, adds the rest to `heldMs`, so ONE long hold moves the
 * bound by a single tick and the poll phase after it reads whatever the socket holds first. The socket's own bounds stay
 * (undici's connect / headers / body timers count loop ticks — `fastNow += TICK_MS` — so a held loop expires none of them).
 * r2 (acceptance r1's fake-clock drive): a gap of 1.5 ticks or more counts its EXCESS as held — never all-or-nothing (a
 * loop held 0.5–1 s of every turn used to count fully as running and cut a vendor answering at 25 s off at 21 s) — and the
 * bound fires on the first tick past `boundMs` of LIVE time even when that tick came late (a loop held EVERY turn used to
 * never fire: 601 turns of 2.1 s = 21 min). Worst case the owner waits: `boundMs / tickMs` turns of the loop — 20 s on a
 * loop that runs, 20 × the hold when every turn is held (10 min at 30 s holds); beyond that undici's own headers timeout
 * (300 s of ITS ticks) is the outer bound.
 * r3 (acceptance r2: r2's late tick aborted in the TIMERS phase, before the poll phase read an answer that came during the
 * hold — a hold straddling the bound lost the rotated token, the incident's own mechanism): the tick that reaches the bound
 * never aborts by itself — it DEFERS the abort past the poll phase (`setImmediate`, the check phase of the same turn), so an
 * answer already in the socket is READ first and `end()` cancels the abort; with nothing read, it fires in that same turn
 * (a loop held every turn is still bounded). A tick that finds the abort still due (a driver that turns no loop) fires it.
 * r4 (acceptance r3: the deferral's OTHER edge — a hold that began AFTER the crossing tick, in that turn's own poll phase or
 * in an immediate queued before `fire`, lost an answer that landed DURING it: the turn's poll had already returned, `fire`
 * ran next): the deferred abort that finds the loop was held since the crossing tick (a gap of 1.5 ticks or more — the same
 * measure that counts a gap as held) counts that hold and defers ONCE more, past the next turn's poll phase; the tick of that
 * turn leaves it to the immediate. One re-defer, never a loop: a hold in the next turn too ends in that turn's check phase.
 * `end()` stops it and answers the held milliseconds it measured (the stall the words name); `windows()` answers WHERE the
 * loop was held — each late gap's own wall-clock span `{from, to}` (r3: the witness judges these, never the instant a loss is
 * recorded; at most HOLD_WINDOWS_MAX, the longest kept).
 */
const LIVE_TICK_MS = 1000;
const HOLD_WINDOWS_MAX = 32;
function liveDeadline(boundMs, { tickMs = LIVE_TICK_MS, mono = () => performance.now(), wall = () => Date.now() } = {}) {
  const ctl = new AbortController();
  let last = mono(), live = 0, heldMs = 0, ended = false, due = false, again = false;
  const holds = [];
  const held = (gap) => {
    const to = wall();
    holds.push({ from: Math.round(to - gap), to: Math.round(to) });
    if (holds.length > HOLD_WINDOWS_MAX) holds.splice(holds.reduce((m, h, i) => (h.to - h.from < holds[m].to - holds[m].from ? i : m), 0), 1);
  };
  const step = () => { const at = mono(); const gap = at - last; last = at; if (gap >= 1.5 * tickMs) { heldMs += gap - tickMs; live += tickMs; held(gap); } else live += gap; };
  const abort = () => {
    ended = true; clearInterval(timer);
    ctl.abort(new Error(`no answer in ${Math.round(live / 1000)} s of running time${heldMs >= 1000 ? ` (the loop was held ${Math.round(heldMs / 1000)} s besides)` : ''}`));
  };
  const fire = () => {
    if (ended) return;   // the answer was read in the poll phase — end() came first
    // r4: held since the crossing tick (`last`) — an answer that landed during the hold is read by the next poll first
    if (!again && mono() - last >= 1.5 * tickMs) { again = true; step(); setImmediate(fire); return; }
    abort();
  };
  const timer = setInterval(() => {
    if (due) { if (!again) abort(); return; }   // r4: a re-deferred abort is the immediate's (after this turn's poll)
    step();
    if (live < boundMs) return;
    due = true;
    setImmediate(fire);   // r3: past the poll phase — an answer already in the socket is read before any abort
  }, tickMs);
  if (timer.unref) timer.unref();
  return { signal: ctl.signal, end: () => { if (!ended) { ended = true; clearInterval(timer); step(); } return Math.round(heldMs); }, windows: () => holds.map((h) => ({ ...h })) };
}
/** DID THE REQUEST LEAVE (lane lark-refresh-stall r2 — acceptance r1: a deadline abort while dns.lookup / connect still
 *  waited behind a starved threadpool was a bare Error, read as «lost», and a later genuine 20064 was worded as a hub
 *  stall). The request's own fact first: undici publishes `undici:request:create` in the caller's async context and
 *  `undici:client:sendHeaders` just before its first byte goes to the socket — a request created and never sent NEVER LEFT
 *  (whatever the error), one whose headers went out LEFT (whatever the error: an EHOSTUNREACH / ENETUNREACH a dead TCP
 *  keepalive reports after the send is a LOST answer, never «not sent»). A fetch undici never saw (a test's own fetch)
 *  falls back to the failure's phase: a connect / getaddrinfo syscall or undici's connect timeout never left. */
const NOT_SENT_CODES = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'UND_ERR_CONNECT_TIMEOUT']);
const NOT_SENT_SYSCALLS = new Set(['connect', 'getaddrinfo']);
const notSentCause = (x) => !!(x && (NOT_SENT_SYSCALLS.has(x.syscall) || NOT_SENT_CODES.has(x.code)));
const sendWatch = new AsyncLocalStorage();
const watchedRequests = new WeakMap();
let sendWatchOn = false;
function watchSends() {
  if (sendWatchOn) return;
  sendWatchOn = true;
  diagnostics.subscribe('undici:request:create', ({ request }) => { const w = sendWatch.getStore(); if (w && request) { w.created = true; watchedRequests.set(request, w); } });
  diagnostics.subscribe('undici:client:sendHeaders', ({ request }) => { const w = request ? watchedRequests.get(request) : null; if (w) w.sent = true; });
}
const notSent = (e, w = null) => {
  if (w && w.created) return !w.sent;
  const c = e && e.cause;
  return !!(c && (notSentCause(c) || (Array.isArray(c.errors) && c.errors.length && c.errors.every(notSentCause))));
};

/** A bounded JSON round trip; a network failure is `transport` (retryable). `liveMs` (the token refresh): bounded by
 *  live loop time instead of a wall-clock timer, and a failure after the request may have left — an abort, a cut socket,
 *  a body that never came — is `transport` with `detail.lost` + the `heldMs` the request waited through. */
async function callJson(fetchFn, url, { method = 'GET', headers = {}, body = null, what = 'lark', signal = null, liveMs = 0 } = {}) {
  // client-from-mount verify r4: what this request CARRIES in its secret fields (the app secret, a refresh
  // token, the Bearer) never comes back in a refusal's words — scrubbed by exact value before the error is built
  const sent = sentSecrets({ fields: body, headers });
  const clock = liveMs > 0 && !signal ? liveDeadline(liveMs) : null;
  const watch = clock ? { created: false, sent: false } : null;   // r2: the request's own «did it leave»
  const lost = (e) => { const left = !notSent(e, watch); const heldMs = clock.end(); return new ChannelError('transport', withoutSent(`${what}: ${left ? 'the answer was lost — ' : ''}${(e && e.message) || e}`, sent), { retryable: true, detail: { lost: left, heldMs, heldWindows: clock.windows() } }); };
  let r;
  try {
    const go = () => fetchFn(url, {
      method, headers: { Accept: 'application/json', ...(body != null ? { 'Content-Type': 'application/json; charset=utf-8' } : {}), ...headers },
      body: body == null ? undefined : JSON.stringify(body),
      signal: signal || (clock ? clock.signal : AbortSignal.timeout(REQUEST_TIMEOUT_MS)),
    });
    if (watch) watchSends();
    r = watch ? await sendWatch.run(watch, go) : await go();
  } catch (e) {
    if (clock) throw lost(e);
    throw new ChannelError('transport', withoutSent(`${what}: ${(e && e.message) || e}`, sent), { retryable: true });
  }
  let parsed = null;
  try { parsed = await r.json(); } catch (e) { if (clock && r.ok) throw lost(e); parsed = null; }
  if (clock) clock.end();
  if (!r.ok || !parsed || (parsed.code !== undefined && Number(parsed.code) !== 0)) throw typedFailure(r.status, withoutSent(parsed, sent), what, retryAfterSeconds(r.headers));
  return parsed;
}

/** lane lark-send-hold (B-efa0 LOW): an upload's answer is a few hundred bytes of JSON (`{code, data: {image_key}}`) — read
 *  BOUNDED at the existing 256 KiB answer ceiling (`readAvatarBytes`: a chunked or lying answer is cancelled past it,
 *  nothing kept); a fixture answer without a body is read through its own `json()`. */
async function readAnswerJson(r, what) {
  if (r && ((r.body && typeof r.body.getReader === 'function') || typeof r.arrayBuffer === 'function')) return JSON.parse((await readAvatarBytes(r, what)).toString('utf8'));
  return r.json();
}
/** lane channel-send-files: ONE multipart upload (im/v1/images · im/v1/files) — the same judge as `callJson`. */
async function callForm(fetchFn, url, { headers = {}, fields = {}, file = null, what = 'lark upload', signal = null } = {}) {
  const sent = sentSecrets({ headers });
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.append(k, String(v));
  if (file) form.append(file.field, new Blob([file.data], { type: file.mime || 'application/octet-stream' }), file.name);
  let r;
  try { r = await fetchFn(url, { method: 'POST', headers: { Accept: 'application/json', ...headers }, body: form, signal: signal || AbortSignal.timeout(60000) }); }
  catch (e) { throw new ChannelError('transport', withoutSent(`${what}: ${(e && e.message) || e}`, sent), { retryable: true }); }
  let parsed = null;
  try { parsed = await readAnswerJson(r, what); } catch (e) { if (e instanceof ChannelError && e.code === 'too-large') throw e; parsed = null; }
  const refused = !r.ok || !parsed || (parsed.code !== undefined && Number(parsed.code) !== 0);
  if (refused) throw typedFailure(r.status, withoutSent(parsed, sent), what, retryAfterSeconds(r.headers));
  return parsed;
}
/** The documented picture types of im/v1/images and its 10 MB ceiling; im/v1/files' `file_type` by the sniffed type. */
const LARK_IMAGE_TYPES = Object.freeze(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/bmp', 'image/tiff']);
const LARK_IMAGE_MAX = 10 * 1024 * 1024;
const LARK_FILE_MAX = 30 * 1024 * 1024;
/** lane lark-send-hold (B-efa0): how long a send 429 that names no reset holds the account's sends. Lark's rate body
 *  (code 99991400 app-level / 99991403 user-level + msg) names none; the reset rides `x-ogw-ratelimit-reset` (seconds). */
const SEND_HOLD_DEFAULT_SEC = 30;
/** lane channel-upload-retry (userW inc-mw35tppf-jrvo — the Slack twin): a TRANSPORT failure of an upload (im/v1/images ·
 *  im/v1/files) is tried again before any refusal is said — by THE plan Slack shares (src/channel-upload-plan.js: the
 *  count, the 1 s / 3 s backoff, r2 the vendor's Retry-After / x-ogw-ratelimit-reset and the send's budget). Only the
 *  upload: nothing shows in the chat until a message names the uploaded key. */
const Plan = require('../channel-upload-plan.js');
/** The failure of an upload the plan stopped trying: the last transport failure, its words saying why it stopped. */
const stoppedUpload = (e, n, stop) => new ChannelError('transport', `${e.message} ${Plan.stopWords({ n, stop, retryAfterSec: e.detail && e.detail.retryAfterSec })}`, { retryable: true, detail: { ...(e.detail || {}), attempts: n, stopped: stop } });
/** r4 (B-0207): a retry's chain is two requests — the upload leaves the file's message its minimum; the fit check counts both */
const UPLOAD_LEAVE = Object.freeze({ ownMs: Plan.UPLOAD_WINDOW_MS, leaveMs: Plan.UPLOAD_MIN_WINDOW_MS });
const ATTEMPT_NEED_MS = 2 * Plan.UPLOAD_MIN_WINDOW_MS;
/** r4: the send's time ran out before a request that follows a landed retry could leave — nothing of it was sent */
const budgetStop = (what) => new ChannelError('transport', `${what}: the send's time ran out after a retry — not sent (budget)`, { retryable: true, detail: { what, stopped: 'budget' } });
/** PURE: how ONE stored attachment goes to Lark — `{route, msgType, fields, field, keyName}`. */
function attachmentPlan(f) {
  const mime = String((f && f.mime) || '');
  const bytes = Number(f && (f.bytes || (f.data && f.data.length))) || 0;
  if (LARK_IMAGE_TYPES.includes(mime) && bytes <= LARK_IMAGE_MAX) return { route: '/im/v1/images', msgType: 'image', fields: { image_type: 'message' }, field: 'image', keyName: 'image_key' };
  const ext = (String((f && f.name) || '').match(/\.([A-Za-z0-9]{1,5})$/) || [])[1];
  const e = ext ? ext.toLowerCase() : '';
  const type = mime === 'application/pdf' || e === 'pdf' ? 'pdf' : mime === 'video/mp4' || e === 'mp4' ? 'mp4' : e === 'opus' ? 'opus' : /^docx?$/.test(e) ? 'doc' : /^xlsx?$/.test(e) ? 'xls' : /^pptx?$/.test(e) ? 'ppt' : 'stream';
  return { route: '/im/v1/files', msgType: 'file', fields: { file_type: type, file_name: String((f && f.name) || 'file') }, field: 'file', keyName: 'file_key' };
}

// ── the adapter ───────────────────────────────────────────────────────
function create(record = {}, deps = {}) {
  const adapterId = record.id || KIND;
  const now = typeof deps.now === 'function' ? deps.now : () => Date.now();
  const fetchFn = typeof deps.fetch === 'function' ? deps.fetch : (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
  const resolveIntegration = typeof deps.resolveIntegration === 'function' ? deps.resolveIntegration : null;
  const tokens = deps.tokens || null;        // { read(): {token, why}, write(token, {expiresAt, scopes}), clear() } — the ENGINE's encrypted store
  const oauth = deps.oauth || null;          // src/oauth-loopback.js instance — the ENGINE's
  const consent = deps.consent || null;      // lane pod-oauth-callback: the engine's consent facts (sign, publicUrl) — the route road's
  const log = deps.log || console;
  const brand = BRANDS.includes(record.brand) ? record.brand : (record.options && BRANDS.includes(record.options.brand) ? record.options.brand : 'feishu');
  const H = HOSTS[brand];

  const meter = typeof deps.meter === 'function' ? deps.meter : () => {};   // 2026-09-26: one unit per request SENT
  const pace = typeof deps.pace === 'function' ? deps.pace : async () => {};   // lane R5: awaited BEFORE every request (drain rule 18's bucket)
  // lane lark-send-hold (B-efa0): THE ACCOUNT'S SEND HOLD. A 429 on any send request (the text, a reply, an upload, a
  // file's message) holds EVERY later send of this account until the vendor's reset (`x-ogw-ratelimit-reset`, else
  // SEND_HOLD_DEFAULT_SEC; at most vendor-hold's 15 min); a held send is refused BEFORE any request with the typed
  // `rate-limited` + `held: true` + `heldUntil` (the outbox WAITS it — never a failed send). In memory; forgotten by the
  // first success after the reset (a request that left before the 429 and lands after it frees nothing early).
  const sendHold = Holds.createHolds();
  const noteSendHold = (e) => {
    if (!(e instanceof ChannelError) || e.code !== 'rate-limited' || (e.detail && e.detail.held === true)) return;
    const hint = e.detail && e.detail.retryAfterSec != null ? Number(e.detail.retryAfterSec) : NaN;
    const s = sendHold.hold('send', Number.isFinite(hint) && hint >= 0 ? hint : SEND_HOLD_DEFAULT_SEC, now());
    log.warn && log.warn(`[channels] lark ${adapterId}: the vendor rate-limited a send — this account's next sends wait ${s} s`);
  };
  const heldRefusal = () => {
    const wait = sendHold.heldFor('send', now());
    if (!wait) return null;
    const until = sendHold.untilOf('send', now());
    const vendor = vendorNameOf(record);
    return new ChannelError('rate-limited', `lark send: ${vendor} asked to slow down — nothing was sent; this account's sends wait until ${new Date(until).toISOString()} (${wait} s)`, { retryable: true, detail: { why: 'vendor-hold', held: true, retryAfterSec: wait, heldUntil: until, vendor } });
  };
  const walks = new Map();      // convId -> { stopAt, pageToken, newest, at, count }; a THREAD walk is keyed `${convId}#${threadKey}`
  const members = new Map();    // convId -> { names: Map, at }
  // lane channels-list-polish: THE ACCOUNT'S PEOPLE MEMO (deps.people → <account>/people.json): who the account IS (`self`,
  // resolved once by user_info when the sign-in never named it — the owner's record had no open_id, so no author was ever
  // `isSelf` and his own face stood on a direct chat) and what each author was named by (member list, a message's sender
  // name, the profile + its alternatives) — so a restart forgets nobody; bounded PEOPLE_MEMO_MAX, written at most every 10 s
  const peopleStore = deps.people && typeof deps.people.read === 'function' ? deps.people : null;
  // B-c756's sibling, round 357: `selfOf` = what the self was learned under (the token's app, user_info's union id and user id) — the
  // engine compares an open id only under the same app; it travels with the self (read, written, lifted), never apart from it
  const memo = (() => { let m = null; try { m = peopleStore ? peopleStore.read() : null; } catch { m = null; } const self = m && typeof m.self === 'string' ? m.self : null; return { self, selfOf: self && m.selfOf && typeof m.selfOf === 'object' ? { ...m.selfOf } : null, people: { ...((m && m.people) || {}) } }; })();
  let memoDirty = false, memoWrittenAt = 0, selfAskedUntil = 0, selfStated = false;   // selfStated: the vendor named the own id in THIS life
  const memoHeld = () => { try { return !!(peopleStore && typeof peopleStore.held === 'function' && peopleStore.held()); } catch { return false; } };
  const flushMemo = (force = false) => {
    if (!peopleStore || !memoDirty || (!force && now() - memoWrittenAt < 10e3)) return;
    if (memoHeld()) return;   // r3188 (a): the memo's file could not be read — this copy never writes over it (the lift merges it in)
    const ids = Object.keys(memo.people);
    if (ids.length > PEOPLE_MEMO_MAX) for (const id of ids.sort((a, b) => (Number(memo.people[a].at) || 0) - (Number(memo.people[b].at) || 0)).slice(0, ids.length - PEOPLE_MEMO_MAX)) delete memo.people[id];
    memoDirty = false; memoWrittenAt = now();
    try { peopleStore.write({ self: memo.self, ...(memo.self && memo.selfOf ? { selfOf: memo.selfOf } : {}), people: memo.people }); } catch (e) { log.warn && log.warn(`[channels] lark: the people memo was not written (${(e && e.message) || e})`); }
  };
  // r3188 (a): AT THE LIFT the file's memo is taken in, merged with what this copy learned meanwhile — an author's fields learned since
  // win over the file's (they are newer), the file's fill the rest; the own id from the file stands unless the vendor named another since
  if (peopleStore && typeof peopleStore.onLift === 'function') {
    const offLift = peopleStore.onLift((file) => {
      if (typeof offLift === 'function') offLift();   // r3279 (3): once — a lift is once a hold
      const fp = (file && file.people && typeof file.people === 'object') ? file.people : {};
      const merged = { ...fp };
      for (const [id, p] of Object.entries(memo.people)) { const f = fp[id] || {}; merged[id] = { ...f, ...p, at: Math.min(Number(f.at) || Infinity, Number(p.at) || Infinity) === Infinity ? now() : Math.min(Number(f.at) || Infinity, Number(p.at) || Infinity) }; }
      memo.people = merged;
      if (!selfStated && file && typeof file.self === 'string' && file.self) { memo.self = file.self; memo.selfOf = file.selfOf && typeof file.selfOf === 'object' ? { ...file.selfOf } : null; }   // round 357: its selfOf with it
      memoDirty = true;
      flushMemo(true);
    });
  }
  const noteName = (id, field, name) => {
    const k = String(id || ''), v = pName(String(name || ''));
    if (!Feed.idOf(k) || !v) return;
    const cur = memo.people[k] || {};
    if (cur[field] === v) return;
    memo.people[k] = { ...cur, [field]: v, at: cur.at || now() };
    memoDirty = true;
  };
  const notePerson = (id) => {
    const p = PEOPLE.get(id);
    if (!p) return;
    const cur = memo.people[id] || {};
    const alt = personAltOf(id);
    memo.people[id] = { ...cur, name: p.name || '', ...(alt ? { alt } : { alt: undefined }), at: p.at, ...(p.why ? { why: p.why, until: p.at + MEMBERS_TTL_MS } : { why: undefined, until: undefined }) };
    memoDirty = true;
  };
  // a profile the memo kept (read before a restart) is known again without a request
  for (const [id, p] of Object.entries(memo.people)) {
    if (!p || !p.at || p.why || PEOPLE.has(id) || !(p.name || p.alt)) continue;
    const alt = p.alt && typeof p.alt === 'object' ? p.alt : {};
    rememberPerson(id, { name: p.name || '', enName: alt.enName || '', nickname: alt.nickname || '', jobTitle: alt.jobTitle || '', deptIds: [], why: null }, Number(p.at) || 0);
  }
  /** The account's own open_id: the consent's, else the one resolved later (memo) — null = not known. */
  const selfOpenId = () => (ownIds().id || memo.self || null);
  /** lane hub-loop-stalls (主开发 r16030): the consent's two plain ids (own open_id, own organization), asked once a record drawn: from the
   *  token store's kept ones (`tokens.ownIds`, the engine's tokensFor), else — a locked vault, a store without them — the sign-in itself.
   *  A refresh carries both over unchanged, so a token held unsaved names the same two */
  const idsOfToken = (t) => ({ id: t.openId || null, tenant: t.tenantKey || null });
  const ownIds = () => (tokens && typeof tokens.ownIds === 'function' ? tokens.ownIds(idsOfToken) : null) || idsOfToken(readToken().token || {});

  const topicForbidden = new Map();   // convId -> until (a 230071 "this group does not support replies in threads", remembered)
  // lane lark-search-poll: the SINGLE chats this adapter learned of (a feed hit's `is_p2p_chat`, a describe) — U7: the
  // chat lookup may refuse a p2p id under a user token, so for these the membership answer is the last good history
  // read (`p2pRead`) and an author is named through the contact lookup (`peerNames`, cached MEMBERS_TTL_MS)
  const p2pIds = new Set();
  const p2pRead = new Map();    // convId -> the last instant its history() answered
  /** The consent's scope list: the base set + the reactions READ scope unless the owner turned it off (OPTIONS —
   *  on by default); `without` = the optional scopes the one narrowing retry dropped. */
  // lane lark-search-poll: + the change feed's two scopes unless the owner turned the search off (on by default)
  // lane lark-threads (B1/B5): + reading people's profiles (and their job title / department) — measured necessary
  // lane slack-scopes-lark-reauth: + every other scope the app grants (WIDE_SCOPES) — the next feature needs no Re-authorize.
  // verify r1: a wide scope that ALSO reads who reacted (im:message:readonly is in REACTIONS_READ_SCOPES — capsOfScopes) is
  // asked only while the reactions option is 'read': "Add and remove only" stays a consent that cannot read reactions
  const wideScopes = () => WIDE_SCOPES.filter((x) => optionOf(record, 'reactions') === 'read' || !REACTIONS_READ_SCOPES.includes(x));
  const consentScopes = (without = []) => [...SCOPES, ...UPLOAD_CONSENT_SCOPES, ...(optionOf(record, 'reactions') === 'read' ? [REACTIONS_READ_SCOPES[0]] : []), JOB_SCOPE, DEPT_SCOPE, PEOPLE_SCOPE, ...(optionOf(record, 'search') !== 'off' ? [P2P_READ_SCOPE, SEARCH_SCOPE] : []), ...MINUTES_SCOPES, ...MINUTES_MEDIA_SCOPES, ...wideScopes()].filter((x) => !(Array.isArray(without) && without.includes(x)));
  // lane lark-minutes-scopes: what the owner's OPTIONS keep out of a consent — never asked back through the app's own list
  const optedOut = () => [...(optionOf(record, 'reactions') === 'read' ? [] : REACTIONS_READ_SCOPES), ...(optionOf(record, 'search') !== 'off' ? [] : [P2P_READ_SCOPE, SEARCH_SCOPE])];
  const sleep = typeof deps.sleep === 'function' ? deps.sleep : (ms) => new Promise((r) => { const t = setTimeout(r, ms); if (t.unref) t.unref(); });
  const random = typeof deps.random === 'function' ? deps.random : Math.random;   // lane channel-upload-retry: the upload retry's jitter

  /** THIS ACCOUNT's credential binding (2026-09-22): `cluster:<k>` / `own`,
   *  handed down by the engine (`deps.credentialKey`) and read LIVE off the
   *  record as a fallback (the legacy stamp lands after construction); null
   *  = the row's own pick. EVERY resolveIntegration below carries it, so
   *  the consent, the refresh, the status and the Test all name ONE tenant app. */
  const credentialKeyOf = () => (typeof deps.credentialKey === 'string' && deps.credentialKey) || (record && typeof record.credentialKey === 'string' && record.credentialKey) || null;
  /** The app credential, from THE resolver. `null` = none/missing, with why. */
  function credential() {
    const credentialKey = credentialKeyOf();
    if (!resolveIntegration) return { values: null, why: 'no integration resolver was handed to this adapter', missing: [], credentialKey };
    let r;
    try { r = resolveIntegration('lark', { credentialKey }); } catch (e) { return { values: null, why: `integration lookup failed: ${(e && e.message) || e}`, missing: [], credentialKey }; }
    if (!r || r.source === 'none' || (Array.isArray(r.missing) && r.missing.length)) {
      return { values: null, why: (r && r.why) || 'no Lark app credential is configured', whyCode: (r && r.whyCode) || null, whyParams: (r && r.whyParams) || null, missing: (r && r.missing) || [], source: r ? r.source : 'none', credentialKey };
    }
    return { values: r.values, why: null, missing: [], source: r.source, clusterLabel: r.clusterLabel || null, clusterKey: r.clusterKey || null, credentialKey };
  }

  let unsaved = null;   // verify r5: {token, supersedes} — a refreshed token the store could not persist, held until the store's next chance
  let lostUnsaved = null;   // lane lark-refresh-stall r4: {rt, fact} — a LOST answer the locked store could not record, held until the unlock
  function readToken() {
    if (!tokens) return { token: null, why: 'no token store was handed to this adapter' };
    const t = tokens.read();
    // r3: a LOCKED vault reads no token but drops nothing — a rotated token (r4: a lost answer's fact) held unsaved waits for the unlock; round 973: a key file that is gone the same, for its return
    if (!t || !t.token) { if (holdsNone(t && t.why)) { unsaved = null; lostUnsaved = null; } return { token: null, why: (t && t.why) || 'never-authenticated' }; }
    // verify r5: a refreshed token the store could not persist stands in for the one it superseded (the vendor
    // ROTATED it — the old one is retired) until the store holds anything else (cleared, re-authorized)
    if (unsaved) { if (String(t.token.refresh_token || '') === unsaved.supersedes) return { token: unsaved.token, why: null }; unsaved = null; }
    return { token: t.token, why: null };
  }

  /** A live access token — refreshed through the app credential when inside
   *  the margin. `auth-expired` when the refresh token is dead.
   *  ONE REFRESH IN FLIGHT PER ADAPTER (lane R5 verify r4): the vendor ROTATES
   *  the refresh token (the v2 refresh answers a new one and retires the old),
   *  so 12 concurrent callers at one expiry were 12 paced refresh POSTs with
   *  the SAME old token — the first succeeded, the other eleven were
   *  `invalid_grant` and each stamped the STALE token back over the fresh one
   *  (`invalidGrantAt`): the account logged itself out and asked the owner to
   *  re-authorize. Now siblings wait for the one refresh and read what it wrote. */
  let refreshing = null;
  let refreshPaused = null;   // lane lark-refresh-stall R3: {until, rt} — a failed refresh of THAT token (`rt`) waits its pause while its bearer lives
  async function accessToken(depth = 0) {   // verify r4 F1: `depth` bounds the re-entry (a superseded refresh re-reads ONCE)
    const cred = credential();
    if (!cred.values) throw vaultLockedWhy(cred.why) ? notConnectedError('Lark', cred.why) : new ChannelError('auth-expired', `Lark app credential missing: ${cred.why}`, { retryable: false, detail: { needsCredentials: true } });
    let { token, why } = readToken();
    if (!token) throw notConnectedError('Lark', why);   // lane vault-e2e-password-fix-r2: a LOCKED vault is `vault-locked`, never "expired"
    if (token.invalidGrantAt) throw new ChannelError('auth-expired', 'Lark refresh token was refused — re-authorize', { retryable: false, detail: { cause: token.invalidGrantCause || 'refresh-refused', ...(token.invalidGrantHeldMs ? { heldMs: token.invalidGrantHeldMs } : {}), ...(token.invalidGrantHeldWhy ? { heldWhy: token.invalidGrantHeldWhy } : {}) } });   // verify r5: a dead grant is not POSTed again per request (auth.state already said needs-reauth)
    if (unsaved && unsaved.token === token) await persistToken(token, unsaved.supersedes);   // verify r5: the store's next chance at a token it could not persist
    if (lostUnsaved) token = await writeLost(token);   // r4: the lost answer the locked store could not take — on the token before the refresh decides
    if (token.access_token && Number(token.expiresAt) > now() + REFRESH_MARGIN_MS) return token.access_token;
    if (token.access_token && Number(token.expiresAt) > now() + TENANT_MARGIN_MS && refreshPaused && refreshPaused.until > now() && refreshPaused.rt === String(token.refresh_token || '')) return token.access_token;   // lane lark-refresh-stall R3: the bearer still lives; the failed refresh of THIS token waits its pause
    if (!token.refresh_token) throw new ChannelError('auth-expired', 'Lark access token expired and no refresh token is held — re-authorize', { retryable: false, detail: { cause: 'token-expired' } });
    if (Number(token.refreshExpiresAt) && Number(token.refreshExpiresAt) <= now()) throw new ChannelError('auth-expired', 'Lark refresh token expired — re-authorize', { retryable: false, detail: { cause: 'token-expired' } });
    if (refreshing) { await refreshing; return accessToken(depth + 1); }   // a sibling's refresh: wait for it, then read what it wrote
    refreshing = refreshAccessToken(cred, token).finally(() => { refreshing = null; });
    const got = await refreshing;
    if (got) return got;
    // verify r5: a refresh SUPERSEDED while in flight (a re-authorize landed, a sibling entry's rotation won) wrote nothing — the store's token is the one to use.
    // verify r4 F1: that re-read happens ONCE — a stored token that still cannot be used after it is a typed failure, never another refresh (a 200 answer
    // without an access_token used to be stored as `access_token: ''` and re-entered here for ever: one refresh POST per loop, unbounded, the pass never ending)
    if (depth >= 1) throw new ChannelError('vendor-error', `lark: the token refresh did not yield a usable access token (re-entered after a superseded refresh) — re-authorize if it persists`, { retryable: true, detail: { refreshLoop: true } });
    return accessToken(depth + 1);
  }
  /** Persist a token the vendor answered (verify r5). The v2 refresh ROTATES the refresh token — the old one is retired
   *  the moment the vendor answers — so a write the store refuses (a full disk) used to mean the next refresh POSTed a
   *  retired token: `invalid_grant`, stamped, the account logged itself out (measured: ONE failed write ⇒ needs-reauth).
   *  The token is kept in memory as the truth and written again at the next request; a restart before it lands loses it. */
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
        const w = await tokens.write(next, { expiresAt: next.refreshExpiresAt, scopes: next.scopes, supersedes: over });
        if (w && w.superseded) { if (unsaved && unsaved.token === next) unsaved = null; return { written: false, superseded: true }; }
        unsaved = null; return { written: true };
      } catch (e) {
        unsaved = { token: next, supersedes: over };
        log.warn && log.warn(`[channels] lark: the refreshed token could not be persisted (${(e && e.message) || e}) — held in memory and written again at the next request`);
        return { written: false, failed: true };
      }
    }).finally(() => { if (persisting && persisting.p === p) persisting = null; });
    persisting = { token: next, p };
    return p;
  }
  /** lane lark-refresh-stall R2: the refresh's answer was LOST after the request left — the fact goes on the token record
   *  it tried (only while the store still holds that token: the same compare-and-swap as every token write), with the
   *  longest stall a lost answer waited through; said once per loss in the hub's log. */
  async function noteLost(token, e) {
    const held = Number(e.detail.heldMs) || 0;
    const heldMs = Math.max(Number(token.refreshLostHeldMs) || 0, held);
    // r2: WHAT held the loop is said only when the hub's witness of that window names it (`deps.loopWitness`: the slow sync
    // fs calls loop-blame timed) — never a guess; the longest stall keeps its own witness. r3 (acceptance r2): the witness is
    // handed the HOLD's own windows (the live clock's late gaps), never judged at this call's instant — up to 20 s of live
    // waiting can lie between the hold and the loss
    let why = held >= heldMs && held >= 1000 && typeof deps.loopWitness === 'function' ? (() => { try { return deps.loopWitness(held, e.detail.heldWindows || null) || null; } catch { return null; } })() : null;
    if (!why && heldMs > held) why = token.refreshLostHeldWhy || null;
    log.warn && log.warn(`[channels] lark: the token refresh's answer was lost after the request left (${String(e.message || '').slice(0, 200)}${heldMs >= 1000 ? `; the hub's loop was held ${Math.round(heldMs / 1000)} s while it waited${why ? ` — ${why === 'disk' ? 'slow synchronous disk calls' : why} held it` : ''}` : ''}) — the outcome is unknown (Lark may have spent the single-use refresh token); the next refresh tries it once`);
    const { token: cur, why: curWhy } = readToken();
    // r4 (acceptance r3: a loss while the vault LOCKED was not recorded — after the unlock the retry's 20064 was worded
    // `revoked-elsewhere`, the incident's own wrong words): the fact is held in memory for the token this refresh tried and
    // written at the first read after the unlock (like a rotated token held unsaved); a restart while locked loses it
    if (!cur && !holdsNone(curWhy)) { lostUnsaved = { rt: String(token.refresh_token || ''), fact: { refreshLostAt: Number(token.refreshLostAt) || now(), refreshLostHeldMs: heldMs, ...(why ? { refreshLostHeldWhy: why } : {}) } }; return; }
    if (!cur || String(cur.refresh_token || '') !== String(token.refresh_token || '')) return;
    try { await tokens.write({ ...cur, refreshLostAt: Number(cur.refreshLostAt) || now(), refreshLostHeldMs: heldMs, ...(why ? { refreshLostHeldWhy: why } : {}) }, { expiresAt: cur.refreshExpiresAt || null, scopes: cur.scopes || [], supersedes: String(cur.refresh_token || '') }); } catch { lostUnsaved = { rt: String(token.refresh_token || ''), fact: { refreshLostAt: Number(token.refreshLostAt) || now(), refreshLostHeldMs: heldMs, ...(why ? { refreshLostHeldWhy: why } : {}) } }; /* not written (its key file, a full disk): held, as under a locked vault; the next refresh decides on it */ }
  }
  /** r4: a lost answer's fact held while the vault was locked meets the token read after the unlock — written ONLY while the
   *  store still holds the token that refresh tried (a re-authorize meanwhile drops it); the token the refresh then decides
   *  on carries it even when the write fails (kept for the next read). */
  async function writeLost(cur) {
    const l = lostUnsaved;
    if (!l || String(cur.refresh_token || '') !== l.rt || cur.invalidGrantAt) { lostUnsaved = null; return cur; }
    const next = { ...cur, ...l.fact, refreshLostAt: Number(cur.refreshLostAt) || l.fact.refreshLostAt, refreshLostHeldMs: Math.max(Number(cur.refreshLostHeldMs) || 0, l.fact.refreshLostHeldMs) };
    try { await tokens.write(next, { expiresAt: cur.refreshExpiresAt || null, scopes: cur.scopes || [], supersedes: l.rt }); lostUnsaved = null; } catch { /* held: the next read tries again */ }
    return next;
  }
  async function refreshAccessToken(cred, token) {
    let d, sentAt = null;
    try {
      await pace(1);
      // verify r6: the token was captured BEFORE the pace wait — a disconnect / re-authorize that landed meanwhile would
      // send this POST with a dropped or superseded refresh token (one vendor call the owner had ended); re-read first
      const { token: t2, why: w2 } = readToken();
      if (!t2) throw vaultLockedWhy(w2) ? notConnectedError('Lark', w2) : new ChannelError('auth-expired', 'Lark was disconnected while its refresh waited for its pace — the refresh was not sent', { retryable: false, detail: { tokenDropped: true } });   // r3: a lock is named as locked
      if (String(t2.refresh_token || '') !== String(token.refresh_token || '')) return null;
      meter(1);
      sentAt = now();   // r2: the vendor mints the token when the POST arrives — its lifetime counts from here, never from a late read
      d = await callJson(fetchFn, `${H.open}/open-apis/authen/v2/oauth/token`, {   // gated-inline: token-refresh
        method: 'POST', what: 'lark token refresh', liveMs: REFRESH_BOUND_MS,
        body: { grant_type: 'refresh_token', client_id: cred.values.appId, client_secret: cred.values.appSecret, refresh_token: token.refresh_token },
      });
    } catch (e) {
      e = refreshFailure(e);   // lane channel-reauth-visible: 20064 & co. are a dead grant at the FIRST answer, never 3 vendor-errors
      // lane lark-refresh-stall R2: an answer LOST after the request left is an UNKNOWN outcome (the vendor may have spent
      // the single-use refresh token), recorded on the token; the next refresh tries the same token ONCE, and a refusal
      // that follows a recorded loss is `refresh-lost` (the true cause, with the stall it waited through) — never
      // «signed in elsewhere», which is said only when no lost answer precedes it
      if (e instanceof ChannelError && e.code === 'transport' && e.detail && e.detail.lost && tokens) await noteLost(token, e);
      else if (e instanceof ChannelError && e.code === 'auth-expired' && token.refreshLostAt && e.detail && (e.detail.cause === 'revoked-elsewhere' || e.detail.cause === 'refresh-refused')) {
        e = new ChannelError('auth-expired', e.message, { retryable: false, detail: { ...e.detail, cause: 'refresh-lost', vendorCause: e.detail.cause, lostAt: token.refreshLostAt, heldMs: Number(token.refreshLostHeldMs) || 0, ...(token.refreshLostHeldWhy ? { heldWhy: token.refreshLostHeldWhy } : {}) } });
      }
      // A refresh the vendor REFUSES is a fact about the token record, so it
      // is stamped on it: `auth.state()` answers `needs-reauth` from now on
      // (the row's re-authorize control), instead of retrying a dead grant
      // on every pass — ONLY while the stored token is still the one this
      // refresh tried (a newer one, written meanwhile, is never overwritten
      // with a stale copy).
      if (e instanceof ChannelError && e.code === 'auth-expired' && tokens) {
        const cur = readToken().token;
        // verify r5: a refusal for a token the store has since REPLACED (a re-authorize, a sibling entry's rotation
        // that landed first — the straggler of a rotation) is superseded, not a fact about the account
        if (cur && !cur.invalidGrantAt && String(cur.refresh_token || '') !== String(token.refresh_token || '')) return null;
        if (cur && String(cur.refresh_token || '') === String(token.refresh_token || '')) try { await tokens.write({ ...cur, invalidGrantAt: now(), invalidGrantCause: (e.detail && e.detail.cause) || 'refresh-refused', ...(e.detail && e.detail.cause === 'refresh-lost' ? { invalidGrantHeldMs: Number(e.detail.heldMs) || 0, ...(e.detail.heldWhy ? { invalidGrantHeldWhy: e.detail.heldWhy } : {}) } : {}) }, { expiresAt: cur.refreshExpiresAt || null, scopes: cur.scopes || [], supersedes: String(cur.refresh_token || '') }); } catch { }   // the refusal is said whatever becomes of its mark (its key file does not say: the mark is made at the next one)
      }
      // lane lark-refresh-stall R3: the refresh ran early, so the bearer usually still lives — a failure that did not kill the
      // sign-in (a lost answer, a 5xx, a rate refusal, an unknown refusal; never a dead grant, a drop or a pace abort) serves
      // the bearer held, and the refresh waits its pause. r2 (acceptance r1: a Disconnect while the POST was in flight, then a
      // 503 — the raw-API door sent the DROPPED bearer): the store is read again first — a cleared store is refused by name
      // (`disconnected`), a store that holds another token now (a re-authorize, a sibling's rotation) is read again by the
      // caller like a superseded refresh — the dropped bearer is never handed back; nor one inside its last TENANT_MARGIN_MS.
      // r3 (acceptance r2): the re-read reads WHY — a vault locked meanwhile is `vault-locked` by name (the engine counts no
      // failure for it), never «disconnected»
      if (e instanceof ChannelError && e.code !== 'auth-expired' && e.code !== 'vault-locked' && !(e.detail && (e.detail.tokenDropped || e.detail.paceAborted)) && tokens) {
        const { token: cur, why: curWhy } = readToken();
        if (!cur && vaultLockedWhy(curWhy)) throw notConnectedError('Lark', curWhy);
        if (!cur) throw new ChannelError('auth-expired', 'Lark was disconnected while its token refresh was in flight — the bearer it held is not used', { retryable: false, detail: { tokenDropped: true, why: 'disconnected' } });
        if (String(cur.refresh_token || '') !== String(token.refresh_token || '') || String(cur.access_token || '') !== String(token.access_token || '')) return null;
        if (token.access_token && Number(token.expiresAt) > now() + TENANT_MARGIN_MS) {
          refreshPaused = { until: Math.min(now() + REFRESH_RETRY_MS, Number(token.expiresAt) - TENANT_MARGIN_MS), rt: String(token.refresh_token || '') };
          return token.access_token;
        }
      }
      throw e;
    }
    // verify r4 F1: an answer without an access token is not a token — nothing stored, the request not sent (it used to be stored as '' and refreshed again for ever)
    if (!d || typeof d.access_token !== 'string' || !d.access_token) throw new ChannelError('vendor-error', `lark token refresh: the vendor's answer carried no access_token${d && d.code !== undefined ? ` (code ${d.code})` : ''} — nothing was stored; re-authorize if it persists`, { retryable: true, detail: { noAccessToken: true } });
    const next = tokenFromExchange(d, token, sentAt);
    // verify r5: written ONLY while the store still holds the token this refresh tried — a disconnect (cleared) or a
    // re-authorize (a different token) that landed while the POST was in flight is never overwritten by this late
    // write (25 of 50 trials reverted a re-authorize to the old family's rotated token). Superseded ⇒ re-read.
    const { token: cur, why: curWhy } = readToken();
    // r3: a vault locked while the POST was in flight — the vendor ROTATED the token, the store cannot take it now: it is held
    // in memory (as an unsaved write) and written at the first read after the unlock; the request hears `vault-locked` (round 973: a sign-in that does not open for its key file, the same)
    if (!cur && !holdsNone(curWhy)) { unsaved = { token: next, supersedes: String(token.refresh_token || '') }; throw notConnectedError('Lark', curWhy); }
    if (!cur) throw new ChannelError('auth-expired', 'Lark was disconnected while its token was refreshed — the refreshed token was discarded, the request was not sent', { retryable: false, detail: { tokenDropped: true } });
    if (String(cur.refresh_token || '') !== String(token.refresh_token || '')) return null;
    const w = await persistToken(next, String(token.refresh_token || ''));   // verify r6: the door's compare-and-swap — superseded at apply time ⇒ nothing written, the caller re-reads
    if (w && w.superseded) return null;
    return next.access_token;
  }
  /** lane lark-refresh-stall r4 (acceptance r3: a vault locked while an ORDINARY request waited for its pace was «Lark was
   *  disconnected» and climbed the failure ladder — the twin of r3's refresh-pace fix): every re-read reads WHY — a locked
   *  vault is `vault-locked` by name (the engine counts no failure for it), the request not sent. */
  function bearerRead() {
    const { token: t, why } = readToken();
    if (!t && vaultLockedWhy(why)) throw notConnectedError('Lark', why);
    return t;
  }
  /** THE BEARER AS IT IS NOW (lane R5 verify r4): the store, re-read
   *  synchronously AFTER the pace wait — a disconnect that landed meanwhile
   *  refuses the request by name (never sent with a token the owner dropped);
   *  a re-authorize's or a sibling's refresh's newer token is the one sent. */
  function bearerNow(at) {
    const t = bearerRead();
    if (!t || !t.access_token) throw new ChannelError('auth-expired', 'Lark was disconnected while the request waited for its pace — the request was not sent', { retryable: false, detail: { tokenDropped: true } });
    return t.access_token !== at && Number(t.expiresAt) > now() ? t.access_token : at;
  }
  /** Is the token the store holds NOW past its expiry (verify r5)? A queue longer than the token's remaining life is
   *  refreshed ONCE (single-flight) before the send — never an expired bearer on the wire. */
  const bearerExpired = () => { const t = bearerRead(); return !!(t && t.access_token) && !(Number(t.expiresAt) > now()); };

  /** `at` = the instant the request was SENT (r2: an answer read 90 min late kept `read + expires_in` — the adapter believed
   *  120 min where the vendor gave 30, 14 passes refused); a lifetime counts from the vendor's mint, never from the read. */
  function tokenFromExchange(d, prev = {}, at = null) {
    const t = Number.isFinite(at) ? at : now();
    return {
      access_token: String(d.access_token || ''),
      expiresAt: t + Number(d.expires_in || 7200) * 1000,
      refresh_token: String(d.refresh_token || prev.refresh_token || ''),
      refreshExpiresAt: d.refresh_token_expires_in ? t + Number(d.refresh_token_expires_in) * 1000 : (prev.refreshExpiresAt || null),
      scopes: String(d.scope || (prev.scopes || []).join(' ')).split(/\s+/).filter(Boolean),
      openId: prev.openId || null, name: prev.name || null, unionId: prev.unionId || null, userId: prev.userId || null, tenantKey: prev.tenantKey || null, appId: prev.appId || null, brand,   // appId: B-c756's sibling, round 357
    };
  }

  // THE GATE: every Lark request goes token → pace → meter → send, with the
  // bearer re-read after the wait. The census in test-channels-lark-shape
  // reads this file: an outbound call outside it is `// gated-inline: <id>`
  // (its own pace + meter right above it) or `// ungated: <id>` with a row in
  // `UNGATED` naming the reason — or the suite is red.
  const api = async (pathq, opts = {}) => {
    let at = await accessToken();
    await pace(1);   // lane R5: the per-SECOND shape — then charged the moment it is sent
    meter(1);
    if (bearerExpired()) at = await accessToken();   // verify r5: the bearer EXPIRED while the request waited — one refresh before the send
    return callJson(fetchFn, `${H.open}/open-apis${pathq}`, { ...opts, headers: { Authorization: `Bearer ${bearerNow(at)}`, ...(opts.headers || {}) } });
  };

  /** Chat member names, ONCE per conversation per MEMBERS_TTL_MS — best
   *  effort: a refused lookup leaves the ids bare rather than failing the
   *  pass (a message with an unnamed author is still a message). */
  /** lane lark-threads (B4): the ACCOUNT's own organization — the consent's user_info `tenant_key` when the token holds
   *  it, else learned (no call) from the chat members' answer (the owner's own row) or one of the owner's own messages. */
  let learnedTenant = null;
  const selfTenant = () => (ownIds().tenant || learnedTenant || null);
  const learnTenant = (memberId, tenantKey) => { const me = selfOpenId(); if (me && String(memberId) === me && typeof tenantKey === 'string' && tenantKey && tenantKey.length <= 64) learnedTenant = tenantKey; };
  const MEMBERS_OWN_COPY_MS = 60e3;   // round wwb543hm7 (b): a proposal reuses a member list read in the last minute
  /** lane lark-threads (B1): a DISSOLVED chat (232009) — its members are asked again only after this, and said ONCE. */
  const DISSOLVED_TTL_MS = 24 * 3600e3;
  async function namesFor(convId, { fresh = false } = {}) {   // B-82c2: `fresh` = a proposal's ONE read of the list
    const c = members.get(convId);
    // round wwb543hm7 (b): a proposal's read uses its own copy when under a minute old, and never reads while the adapter's back-off
    // holds (a transport pause on this chat, or the vendor's moment on people reads): null = no read now, said BY ITS CAUSE
    // (memberListFor: «rate limited» for the vendor's rate pause, «no answer» for a transport one)
    if (fresh && c && !c.refused && now() - c.at < MEMBERS_OWN_COPY_MS) return c.names;
    // B-82c2 round wqdnv452s (the MUST): the member read waits for the VENDOR's moments only (`vendorRateUntil` / `vendorBlipUntil`: a rate refusal or a
    // transport blip, by its cause) — never for a profile-privilege refusal, which is another privilege and paused it for 6 h
    if (fresh && ((c && c.until && now() < c.until) || vendorRateUntil > now() || vendorBlipUntil > now())) return null;
    if (!fresh && c && (c.until ? now() < c.until : now() - c.at < (c.dissolved ? DISSOLVED_TTL_MS : MEMBERS_TTL_MS))) return c.names;
    const names = new Map();
    let refused = false, dissolved = false, until = 0, partial = false;
    try {
      let pageToken = null, pages = 0;
      do {
        const p = new URLSearchParams({ member_id_type: 'open_id', page_size: '100' });
        if (pageToken) p.set('page_token', pageToken);
        const d = await api(`/im/v1/chats/${encodeURIComponent(convId)}/members?${p}`, { what: 'lark chat members' });
        for (const m of (d.data && d.data.items) || []) if (m && m.member_id) { names.set(String(m.member_id), String(m.name || '')); learnTenant(m.member_id, m.tenant_key); noteName(m.member_id, 'member', m.name); }
        pageToken = nextToken(d.data);
      } while (pageToken && ++pages < 10);
      partial = !!pageToken;   // round wn462wr7s: a page mark LEFT after ten pages = the list is not whole (a chat over 1000 members)
    } catch (e) {
      if (e instanceof ChannelError && e.code === 'auth-expired') throw e;   // a dead token is the pass's failure, not a missing name
      // verify r2 F1 (the vendor-budget class): a RATE refusal on the members page is the READ's 429 — the account's back-off
      // (the pass's ladder, the vendor's hint), never the chat's refusal remembered MEMBERS_TTL_MS, and never a page that goes
      // on sending its profile reads into the vendor's stop (it did: three more, then the pass went on at pace)
      if (e instanceof ChannelError && e.code === 'rate-limited') { pausePeople(now() + peoplePauseMs(e), 'rate'); throw e; }
      refused = true;
      dissolved = !!(e && e.detail && Number(e.detail.code) === 232009);
      // verify r4 F4: a transport blip (a 5xx, the network) is the VENDOR's moment, never the chat's — asked again after the vendor's hint
      // (else a minute, at most five), not remembered as the chat's refusal for MEMBERS_TTL_MS (6 h of authors named by profile reads)
      if (e instanceof ChannelError && e.code === 'transport') until = now() + peoplePauseMs(e);
      // lane lark-threads (B1): a dissolved chat answered 232009 on every pass (17 identical lines in production) — said
      // ONCE per chat, remembered a day; its authors are named by their profiles (peopleFor), never by a member list
      const sayKey = `${convId}:${dissolved ? 'dissolved' : 'refused'}`;
      if (!p2pIds.has(convId) && !SAID_MEMBERS.has(sayKey)) {
        SAID_MEMBERS.add(sayKey); if (SAID_MEMBERS.size > 2000) SAID_MEMBERS.delete(SAID_MEMBERS.values().next().value);
        log.warn && log.warn(`[channels] lark: member names for ${convId} unavailable (${(e && e.message) || e})${dissolved ? ' — the chat was dissolved; asked again in 24 h' : until ? ` — asked again in ${Math.round((until - now()) / 1000)} s` : ''} — authors are named by their profiles where the sign-in may read them`);
      }
    }
    members.set(convId, { names, at: now(), refused, dissolved, until, partial });
    return names;
  }
  /** round wn462wr7s: THE MEMBER LIST AS ITS READ RECORDED IT, for a decision — `{list, whole, why}`. «Whole» is the READ's own
   *  fact, never a caller's: whole only when it ended with no page mark left, was not refused and stood under no back-off. And a
   *  read that FAILS never refuses the proposal: a rate refusal, a back-off, a transport blip, a refusal, a dead token — each is a
   *  list not whole with the reason (`why`), and the words it would have decided stay open, said. */
  async function memberListFor(convId) {
    let names;
    try { names = await namesFor(convId, { fresh: true }); }
    catch (e) { return { list: [], whole: false, why: e instanceof ChannelError && e.code === 'auth-expired' ? 'members-signed-out' : e instanceof ChannelError && e.code === 'rate-limited' ? 'members-rate-limited' : 'members-no-answer' }; }   // rate-ok: prepare-members
    // the follow (r1402 (1)): the back-off that holds is said BY ITS CAUSE — the vendor's rate pause on people reads is «rate
    // limited», a transport pause on this chat «no answer» (the words were «no answer» for both)
    if (names === null) return { list: [], whole: false, why: vendorRateUntil > now() ? 'members-rate-limited' : 'members-no-answer' };   // the back-off that holds, BY ITS CAUSE: a rate pause that holds is said, even inside a longer transport one
    const m = members.get(convId) || {};
    if (m.refused) return { list: [], whole: false, why: m.dissolved ? 'chat-dissolved' : m.until ? 'members-no-answer' : 'members-unreadable' };   // a transport failure is «no answer», never «may not read»
    const list = [...names].map(([id, name]) => ({ id, name }));
    return m.partial ? { list, whole: false, why: 'members-partial' } : { list, whole: true, why: null };
  }
  /** May this sign-in read ANOTHER person's profile? (the users/get doc: any one of PEOPLE_READ_SCOPES for a user token —
   *  MEASURED: `contact:user.base:readonly` alone is refused 99991679). Asked before every lookup: nothing is sent
   *  without it, and the account card says "re-authorize to read people's profiles" (`peopleGrant`). */
  const canReadPeople = () => { const sc = ((readToken().token || {}).scopes) || []; return PEOPLE_READ_SCOPES.some((x) => sc.includes(x)); };
  /** round wfgpbe038 RULE B — THE MEMBERS DECIDE WHENEVER THEY CAN BE READ: a proposal's text with any at-word reads the
   *  member list ONCE, and that read is KEPT for the proposal's edits under a key stored with its decision (`readKey`): bound
   *  to this chat and this account (this adapter), at most READS_KEPT_MAX of them, a day at most; a read that failed is not
   *  kept (an edit asks again, under the same back-off), and after a restart the first edit reads once more. */
  const READS_KEPT = new Map(), READS_KEPT_MAX = 200, READS_KEPT_MS = 24 * 3600e3;
  async function memberFactFor(convId, readKey) {
    const k = typeof readKey === 'string' && /^rk-[0-9a-f]{16}$/.test(readKey) ? readKey : null;
    const kept = k ? READS_KEPT.get(k) : null;
    if (kept && kept.convId === convId && now() - kept.at < READS_KEPT_MS) return { fact: kept.fact, readKey: k };
    const fact = await memberListFor(convId);
    const key = k || `rk-${crypto.randomBytes(8).toString('hex')}`;
    if (fact.list.length || fact.whole) {
      READS_KEPT.delete(key); READS_KEPT.set(key, { convId, fact, at: now() });
      while (READS_KEPT.size > READS_KEPT_MAX) READS_KEPT.delete(READS_KEPT.keys().next().value);
    }
    return { fact, readKey: key };
  }
  /** B-82c2 — A PROPOSAL'S MENTIONS, decided by THE ONE DECISION (LM.decideMentions: the same call for the proposal and every
   *  edit; the reconcile's re-issue sends the decision the approve stored): the text, the people the engine read from this
   *  conversation's own records (`known`: its authors, the members its messages mention, an earlier decision's name+id pairs)
   *  and — whenever the text holds an at-word (rule B) — the member list of the proposal's ONE read with its own «whole or
   *  not». Nothing here throws for the read: a failed read decides by the records alone, each such name SAID on the card
   *  (`unchecked` + why), every other word open (`openWhy`). */
  async function prepareSendImpl(convId, { text = '', known = null, readKey = null } = {}) {
    const t = String(text == null ? '' : text);
    let members = null, rk = null;
    if (LM.hasAtWords(t)) ({ fact: members, readKey: rk } = await memberFactFor(String(convId), readKey));
    const d = LM.decideMentions({ text: t, known, members });
    return { text: t, ...d, over: [], ...(rk ? { readKey: rk } : {}), tooLong: false, sendMax: null, at: now() };
  }
  /** …and a department's name (`contact/v3/departments/:id` under a user token asks contact:contact.base:readonly). */
  const canReadDepts = () => (((readToken().token || {}).scopes) || []).some((x) => x === PEOPLE_SCOPE || x === 'contact:contact:readonly');
  let peopleRefusedUntil = 0;   // every PEOPLE read (a profile, a department, the pages that name authors) waits while it holds
  // B-82c2 round wqdnv452s (the MUST): THE VENDOR's MOMENTS, each kept apart BY ITS CAUSE — what a proposal's member read waits
  // for and what its words name; a profile-privilege refusal pauses the people reads only (`pausePeople`). Round wpi95ogqk (the
  // small): the rate moment and the transport moment are TWO deadlines, so a rate refusal standing inside a longer transport pause
  // is said «rate limited» (it was named by the longer of the two)
  let vendorRateUntil = 0, vendorBlipUntil = 0;
  /** THE ONE WRITER of the people pauses: `cause` = 'rate' | 'transport' | 'privilege'. A pause only LENGTHENS (a later blip never
   *  cuts a vendor's longer word short); each of the vendor's moments also sets its own deadline for the member read. */
  function pausePeople(until, cause) {
    if (until > peopleRefusedUntil) peopleRefusedUntil = until;
    if (cause === 'rate' && until > vendorRateUntil) vendorRateUntil = until;
    if (cause === 'transport' && until > vendorBlipUntil) vendorBlipUntil = until;
  }

  /** verify r1 F3: how long the account's people lookups pause after a vendor rate refusal / a transport blip — the
   *  vendor's Retry-After when it gave one, else a minute; a transport blip never more than five. B-82c2 the second follow
   *  (主开发 r1403 (1)): a RATE refusal is never asked again SOONER than the vendor's own word — its hint is kept whole (a
   *  day at most, a guard against a broken header), and nothing asks on a timer: the next read is a person's or an agent's act. */
  const peoplePauseMs = (e) => { const hint = e && e.detail ? Number(e.detail.retryAfterSec) : NaN; const ms = Math.max(1e3, (Number.isFinite(hint) && hint > 0 ? hint : 60) * 1000); return e instanceof ChannelError && e.code === 'rate-limited' ? Math.min(24 * 3600e3, ms) : Math.min(300e3, ms); };
  let peopleMinute = [];
  const peopleBudget = () => { const t = now(); peopleMinute = peopleMinute.filter((x) => x <= t && t - x < 60e3); return PEOPLE_PER_MIN - peopleMinute.length; };
  /** ONE person's profile (B1/B5): `contact/v3/users/:id` (+ the first department's name, 24 h) — through the gate, at
   *  most PEOPLE_PER_MIN a minute per account, cached 6 h (a hit or a refusal); a missing privilege (99991679 / a 403)
   *  stops every lookup of this account for MEMBERS_TTL_MS and is said once. → the cached entry, or null (not asked). */
  async function lookupPerson(id) {
    const key = String(id || '');
    if (!Feed.idOf(key)) return null;
    const hit = PEOPLE.get(key);
    if (hit && now() - hit.at < MEMBERS_TTL_MS) return hit;
    if (!canReadPeople() || now() < peopleRefusedUntil || peopleBudget() <= 0) return hit || null;
    peopleMinute.push(now());
    try {
      const d = await api(`/contact/v3/users/${encodeURIComponent(key)}?user_id_type=open_id&department_id_type=open_department_id`, { what: 'lark user' });
      const v = readPersonAnswer(d && d.data) || { name: '', enName: '', nickname: '', jobTitle: '', deptIds: [] };
      rememberPerson(key, { ...v, why: null }, now());
      if (v.deptIds.length) await departmentName(v.deptIds[0]);
      notePerson(key);
    } catch (e) {
      if (e instanceof ChannelError && e.code === 'auth-expired') throw e;
      const vc = e && e.detail ? Number(e.detail.code) : null;
      if (vc === 99991679 || (e && e.code === 'forbidden')) {
        pausePeople(now() + MEMBERS_TTL_MS, 'privilege');
        if (!SAID_MEMBERS.has(`people:${adapterId}`)) { SAID_MEMBERS.add(`people:${adapterId}`); log.warn && log.warn(`[channels] lark: people's profiles cannot be read (${(e && e.message) || e}) — re-authorize to read people's profiles (${PEOPLE_SCOPE})`); }
      }
      // verify r1 F3: a RATE refusal or a transport blip is the VENDOR's moment, never the person's — the id is NOT
      // remembered as a failure (it used to be, for 6 h, while the page went on asking the next ids into the same 429),
      // and this account's lookups pause for the vendor's hint (else a minute, at most five)
      if (e && (e.code === 'rate-limited' || e.code === 'transport')) {
        pausePeople(now() + peoplePauseMs(e), e.code === 'rate-limited' ? 'rate' : 'transport');
        // verify r2 F1: a RATE refusal is the READ's — thrown to the pass, whose ladder honours the vendor's hint (up to 15 min)
        // and stops every shape; this pause alone re-asked every 5 min into a 3600 s hint while the account kept reading at pace
        if (e.code === 'rate-limited') throw e;
        return hit || null;
      }
      rememberPerson(key, { name: (hit && hit.name) || '', enName: '', nickname: '', jobTitle: '', deptIds: [], why: (e && e.code) || 'vendor-error' }, now());
      notePerson(key);
    }
    return PEOPLE.get(key) || null;
  }
  async function departmentName(id) {
    const k = String(id || '');
    const c = DEPTS.get(k);
    if (c && now() - c.at < DEPTS_TTL_MS) return c.name;
    if (!canReadDepts() || peopleBudget() <= 0) return c ? c.name : null;
    peopleMinute.push(now());
    let name = null;
    try {
      const d = await api(`/contact/v3/departments/${encodeURIComponent(k)}?department_id_type=open_department_id`, { what: 'lark department' });
      const dep = (d && d.data && d.data.department) || {};
      const i18n = dep.i18n_name && typeof dep.i18n_name === 'object' ? dep.i18n_name[lang] : null;
      name = pName(String(i18n || dep.name || '')) || null;
    } catch (e) {
      if (e instanceof ChannelError && e.code === 'auth-expired') throw e;
      if (e.code === 'rate-limited' || e.code === 'transport') { pausePeople(now() + peoplePauseMs(e), e.code === 'rate-limited' ? 'rate' : 'transport'); if (e.code === 'rate-limited') throw e; return c ? c.name : null; }   // verify r1 F3: the vendor's moment — asked again after the pause, never a day without a name; verify r2 F1: a 429 is the read's (thrown)
      name = null;
    }
    DEPTS.delete(k); DEPTS.set(k, { name, at: now() });
    while (DEPTS.size > 2000) DEPTS.delete(DEPTS.keys().next().value);
    return name;
  }
  /** ONE person's name (the describe ladder's ②, lane lark-search-poll §3.3) — now through the profile reader. */
  async function contactName(openId) {
    const p = await lookupPerson(openId);
    return p && p.name ? p.name : null;
  }
  /**
   * EVERY AUTHOR OF A PAGE, AS LARK SHOWS THEM (lane lark-threads B1/B5): the person senders the page names, their profile
   * asked ONCE per 6 h per id — the UNNAMED first (a person who left the chat, an external contact, a dissolved chat's
   * author: the member list cannot name them), then the rest for their nickname / department — at most
   * PEOPLE_LOOKUPS_PER_CALL per page, PEOPLE_PER_MIN per minute per account; a name the profile gives fills `names`.
   */
  async function peopleFor(convId, items, names) {
    const me = selfOpenId();   // the account's own profile is never looked up (the consent named it)
    const ids = [...new Set((items || []).filter((m) => m && m.sender && m.sender.sender_type !== 'app' && m.sender.id && String(m.sender.id) !== me).map((m) => String(m.sender.id)))];
    for (const m of items || []) if (m && m.sender && m.sender.id) learnTenant(m.sender.id, m.sender.tenant_key);
    const due = ids.filter((id) => { const p = PEOPLE.get(id); return !(p && now() - p.at < MEMBERS_TTL_MS); }).sort((a, b) => Number(!!names.get(a)) - Number(!!names.get(b)));
    let asked = 0;
    for (const id of due) {
      if (asked >= PEOPLE_LOOKUPS_PER_CALL || !canReadPeople() || now() < peopleRefusedUntil || peopleBudget() <= 0) break;
      asked++;
      await lookupPerson(id);
    }
    // verify r1 F3: a department the last pass could not name (a 429, a blip — never remembered as an answer) is asked for a
    // person whose profile is known, within the same per-page bound, the minute and the pause
    for (const id of ids) {
      if (asked >= PEOPLE_LOOKUPS_PER_CALL || !canReadDepts() || now() < peopleRefusedUntil || peopleBudget() <= 0) break;
      const p = PEOPLE.get(id);
      const dep = p && Array.isArray(p.deptIds) && p.deptIds.length ? p.deptIds[0] : null;
      if (!dep) continue;
      const c = DEPTS.get(dep);
      if (c && now() - c.at < DEPTS_TTL_MS) continue;
      asked++;
      await departmentName(dep);
    }
    for (const id of ids) if (!names.get(id)) { const p = PEOPLE.get(id); if (p && p.name) names.set(id, p.name); }
    return names;
  }

  /** D3: THE TENANT TOKEN (the application API accepts no user token) — the self-built app's
   *  `tenant_access_token/internal` exchange, cached for the vendor's `expire` less a margin. */
  let tenant = null;   // {token, until}
  let tenantInflight = null;
  async function tenantToken() {
    if (tenant && tenant.until > now() + TENANT_MARGIN_MS) return tenant.token;
    if (tenantInflight) return tenantInflight;
    tenantInflight = (async () => {
      const cred = credential();
      if (!cred.values || !cred.values.appId || !cred.values.appSecret) throw new ChannelError('auth-expired', `Lark app credential missing: ${cred.why || 'no app id / secret'}`, { retryable: false, detail: { needsCredentials: true } });
      await pace(1);   // D3: a vendor request like any other — paced, then metered
      meter(1);
      const d = await callJson(fetchFn, `${H.open}/open-apis/auth/v3/tenant_access_token/internal`, { method: 'POST', what: 'lark tenant token', body: { app_id: cred.values.appId, app_secret: cred.values.appSecret } });   // gated-inline: tenant-token
      if (!d || !d.tenant_access_token) throw new ChannelError('vendor-error', 'lark tenant token: no tenant_access_token in the answer', { retryable: false });
      tenant = { token: String(d.tenant_access_token), until: now() + Math.max(60, Number(d.expire) || 7200) * 1000 };
      return tenant.token;
    })().finally(() => { tenantInflight = null; });
    return tenantInflight;
  }
  /** D3: the application names of these app ids — cached (hit or refusal) for MEMBERS_TTL_MS, at most
   *  APP_LOOKUPS_PER_CALL asked per call, best effort (a refusal is the fallback name, said ONCE). */
  const APP_LOOKUPS_PER_CALL = 5;
  const appInflight = new Map();
  const lang = brand === 'lark' ? 'en_us' : 'zh_cn';
  /** lane lark-minutes-scopes: the USER permissions this app has enabled, read from Lark when a consent starts —
   *  `{scopes, why}`; `why` names a read that failed (the consent then asks the floor alone). */
  async function readAppUserScopes() {
    try {
      const tt = await tenantToken();
      await pace(1);   // a vendor request like any other — paced, then metered
      meter(1);
      const d = await callJson(fetchFn, `${H.open}/open-apis/application/v6/applications/me?lang=${lang}`, { what: 'lark app scopes', headers: { Authorization: `Bearer ${tt}` }, signal: AbortSignal.timeout(APP_SCOPES_WAIT_MS) });   // gated-inline: consent-app-scopes
      const rows = d && d.data && d.data.app && Array.isArray(d.data.app.scopes) ? d.data.app.scopes.slice(0, APP_SCOPES_READ_MAX) : null;
      if (!rows) return { scopes: [], why: 'the answer carried no scope list' };
      const out = new Set();
      for (const r of rows) {
        const x = r && typeof r.scope === 'string' ? r.scope : '';
        if (!SCOPE_SHAPE.test(x) || !(Array.isArray(r.token_types) && r.token_types.includes('user'))) continue;
        out.add(x);
      }
      return { scopes: [...out], why: null };
    } catch (e) {   // rate-ok: consent-app-scopes
      return { scopes: [], why: String((e && e.message) || e).slice(0, 300) };
    }
  }
  /** lane lark-consent-chain: the last list read (a chain's later pages reuse it — CHAIN_APP_READ_REUSE_MS). */
  let appRead = null;
  /** …within APP_SCOPES_WAIT_MS — a human is waiting for the consent page; a late answer is the floor's. */
  async function appUserScopes() {
    let timer = null;
    const late = new Promise((resolve) => { timer = setTimeout(() => resolve({ scopes: [], why: `no answer in ${APP_SCOPES_WAIT_MS / 1000} s` }), APP_SCOPES_WAIT_MS); if (timer.unref) timer.unref(); });
    try { return await Promise.race([readAppUserScopes(), late]); } finally { clearTimeout(timer); }
  }
  async function appNamesFor(appIds) {
    const want = [...new Set((appIds || []).map(String).filter(Boolean))].filter((id) => { const h = APP_NAMES.get(id); return !h || h.weak || now() - h.at >= MEMBERS_TTL_MS; }).slice(0, APP_LOOKUPS_PER_CALL);
    for (const id of want) {
      if (appInflight.has(id)) { try { await appInflight.get(id); } catch {} continue; }
      const run = (async () => {
        try {
          const tt = await tenantToken();
          await pace(1);   // D3: paced, then metered
          meter(1);
          const d = await callJson(fetchFn, `${H.open}/open-apis/application/v6/applications/${encodeURIComponent(id)}?lang=${lang}`, { what: 'lark app info', headers: { Authorization: `Bearer ${tt}` } });   // gated-inline: app-name
          const app = (d && d.data && d.data.app) || {};
          const i18n = Array.isArray(app.i18n) ? app.i18n.find((x) => x && x.i18n_key === lang && x.name) : null;
          const name = peerName(Blocks.markupPlainLine(String((i18n && i18n.name) || app.app_name || '')), 200) || '';
          rememberAppName(id, name || null, { at: now(), why: name ? null : 'unnamed' });
        } catch (e) {
          // a refusal (the scope `admin:app.info:readonly` not granted — 210508 / 403; no such app — 210504/210506)
          // or a failure: the fallback name, remembered as long as a hit so the next message does not ask again
          const why = (e && e.code) || 'vendor-error';
          const prev = APP_NAMES.get(id);
          // a TRANSIENT failure (a rate limit, the network) is asked again in 5 minutes, a refusal in MEMBERS_TTL_MS
          const transient = why === 'rate-limited' || why === 'transport';
          rememberAppName(id, prev && prev.name ? prev.name : null, { at: transient ? now() - MEMBERS_TTL_MS + 5 * 60e3 : now(), why });
          if (why === 'rate-limited') throw e;   // verify r2 F1: a 429 on the application read is the read's (the pass's ladder); the 5-min memo stays as the guard after it
          if (!prev || prev.why !== why) log.warn && log.warn(`[channels] lark: the application name of ${id} is not available (${(e && e.message) || e}) — shown as "${botFallbackName(id)}"; granting the app the scope admin:app.info:readonly names it`);
        }
      })();
      appInflight.set(id, run);
      try { await run; } finally { appInflight.delete(id); }
    }
  }
  const appSendersOf = (items) => (items || []).filter((m) => m && m.sender && m.sender.sender_type === 'app' && m.sender.id).map((m) => String(m.sender.id));
  /** ONE resolver for a page's names: chat members (open_id) + application names (app_id). */
  async function allNamesFor(convId, items) {
    const names = new Map(await namesFor(convId));
    for (const m of items || []) seedAppNamesFrom(m, now());
    const apps = appSendersOf(items);
    if (apps.length) { await appNamesFor(apps); for (const id of apps) { const nm = knownAppName(id); if (nm) names.set(id, nm); } }
    // lane lark-threads (B1/B5): every person sender named as Lark shows them — a profile per id per 6 h (the unnamed first)
    await peopleFor(convId, items, names);
    // lane channels-list-polish: a person a message @-mentions carries their name (`id_type: open_id`) — the ladder's sender rung
    for (const m of items || []) for (const x of Array.isArray(m && m.mentions) ? m.mentions : []) if (x && x.id_type === 'open_id' && typeof x.id === 'string') { noteName(x.id, 'sender', x.name); if (!names.get(x.id) && x.name) names.set(x.id, pName(String(x.name))); }
    flushMemo();
    return names;
  }

  // THE PUSH LANE, over the SAME credential resolver and the SAME normalizer
  // the poll uses. Member names are awaited for at most NAMES_WAIT_MS on the
  // push path: the record must be durable inside the vendor's 3 s ack budget,
  // and an author shown by id is still a message (the poll re-reads names
  // into its own cache; the dedup keeps the pushed record).
  // verify r3 (the vendor-budget class on the PUSH path): a RATE refusal on the push path's names used to be ONE members
  // read per pushed message into the vendor's stop (six messages = six refused reads, a warn line each, the hint never
  // honoured) — the push path cannot throw (the record must be durable inside the ack budget), so it PAUSES its lookups
  // for the vendor's hint (peoplePauseMs: Retry-After, else a minute, at most five) and serves the cached names meanwhile
  let pushNamesPausedUntil = 0;
  /** verify r4 (T2 ①): the push path's pause honours the vendor's hint up to the ENGINE's own cap (RATE_RETRY_AFTER_MAX_MS, 15 min) —
   *  the people-lookup cap of 5 min asked again every 5 min into an hour-long stop (12 refused reads an hour, a warn line each, the
   *  pass's ladder never seeing them) */
  const PUSH_PAUSE_MAX_MS = 15 * 60e3;
  const pushPauseMs = (e) => { const hint = e && e.detail ? Number(e.detail.retryAfterSec) : NaN; return Math.min(PUSH_PAUSE_MAX_MS, Math.max(1e3, (Number.isFinite(hint) && hint > 0 ? hint : 60) * 1000)); };
  const live = createLarkLive({
    adapterId, brand, credential, now, log, sdk: deps.larkSdk || null,
    reconnectMinMs: deps.reconnectMinMs, reconnectMaxMs: deps.reconnectMaxMs,
    toRecord: async (convId, item) => {
      const cached = () => (members.get(convId) || { names: new Map() }).names;
      let names = cached();
      if (now() >= pushNamesPausedUntil) {
        // ONE catch on the lookup itself, so a refusal that lands AFTER the ack-budget race was lost still pauses the path
        const lookup = allNamesFor(convId, [item]).catch((e) => {   // rate-ok: push-names
          if (e instanceof ChannelError && e.code === 'rate-limited') { pushNamesPausedUntil = Math.max(pushNamesPausedUntil, now() + pushPauseMs(e)); log.warn && log.warn(`[channels] lark: the vendor rate-limited the push path's member names (${(e && e.message) || e}) — no lookup on the push path for ${Math.round(pushPauseMs(e) / 1000)} s`); }
          else log.warn && log.warn(`[channels] lark: member names for ${convId} unavailable on the push path (${(e && e.message) || e})`);
          return null;
        });
        names = (await Promise.race([lookup, sleep(NAMES_WAIT_MS).then(cached)])) || cached();
      }
      const selfId = selfOpenId();
      return toRecord(adapterId, convId, item, { names, selfId, selfTenant: selfTenant() });
    },
  });

  /**
   * THE SEND (P4, §9.4): ONE text message into the chat (`receive_id_type=
   * chat_id`) or ONE reply under `replyTo`, with the vendor's `uuid` = the
   * idempotency key. The token is resolved BEFORE the request, so a
   * credential failure is a plain refusal; a transport failure AFTER the
   * request left is `detail.lost` — the outcome is unknown, not refused.
   * The vendor's own `sender.sender_type` rides back as `observed`.
   */
  /**
   * lane channel-send-files (.212): A MESSAGE WITH FILES, as the user — the text first (its own message, the proposal's
   * uuid), then per file: ONE upload with the account's token (`attachmentPlan`) and ONE message carrying its key
   * (`uuid` = the proposal's + `:a<i>`). The first refusal STOPS the chain (no retry, no storm: a rate refusal is the
   * ladder's when nothing landed); the answer's `parts` say, per piece, what landed and what did not (the receipt's words).
   * lane channel-upload-retry: an upload's transport failure was already tried again inside `upload` (a part that landed
   * so carries `retried`); a message send is never retried here.
   */
  async function sendWithFiles(convId, { text, replyTo, replyAnchor, idemKey, inThread, placement, files, deadline = Infinity }) {
    const parts = [];
    const one = async (what, body, i, windowOf = null) => {
      return sendImpl(convId, { text: '', replyTo, idemKey: i == null ? idemKey : `${idemKey}:a${i}`, replyAnchor, inThread, placement, _body: body, _windowOf: windowOf });
    };
    // r4 (B-0207): once a retry landed, every later request (this file's message, a later file's upload) reads the budget
    let first = null, bounded = false;
    const messageWindow = (what) => () => { const w = Plan.windowMs(1, now(), deadline, { ownMs: REQUEST_TIMEOUT_MS, bounded: true }); if (!w) throw budgetStop(what); return w; };
    const hasText = !!String(text == null ? '' : text).trim();
    const fail = (e, part) => ({ ...part, ok: false, code: (e && e.code) || 'vendor-error', why: String((e && e.message) || e).slice(0, 300), ...(e && e.detail && e.detail.lost ? { lost: true } : {}), ...(e && e.detail && e.detail.requiredScopes ? { requiredScopes: e.detail.requiredScopes } : {}) });
    const pieces = [...(hasText ? [{ part: 'text' }] : []), ...files.map((f, i) => ({ part: 'attachment', name: f.name, i, f }))];
    for (let k = 0; k < pieces.length; k++) {
      const p = pieces[k];
      const label = p.part === 'text' ? { part: 'text' } : { part: 'attachment', name: p.name };
      const tally = { retried: 0 };
      try {
        let r;
        if (p.part === 'text') r = await one('lark send', { msg_type: 'text', content: JSON.stringify({ text: String(text) }) }, null);
        else {
          const plan = attachmentPlan(p.f);
          if (plan.msgType === 'file' && Number(p.f.data.length) > LARK_FILE_MAX) throw new ChannelError('too-large', `lark: ${JSON.stringify(String(p.name).slice(0, 80))} is over Lark's 30 MB file ceiling`, { retryable: false, detail: { why: 'attachment-too-large' } });
          const up = await upload(plan, p.f, tally, deadline, bounded);
          if (tally.retried) bounded = true;
          r = await one(`lark send ${plan.msgType}`, { msg_type: plan.msgType, content: JSON.stringify({ [plan.keyName]: up }) }, p.i, bounded ? messageWindow(`lark send ${plan.msgType}`) : null);
        }
        parts.push({ ...label, ok: true, vendorMessageId: r.vendorMessageId, ...(tally.retried ? { retried: tally.retried } : {}) });
        if (!first) first = r;
      } catch (e) {   // rate-ok: send-parts
        noteSendHold(e);   // lane lark-send-hold: a part's 429 (an upload's too) holds the account's later sends
        // nothing landed yet: the plain refusal (the ladder reads a rate / lost answer as for any send)
        if (!first) { if (e instanceof ChannelError) { e.detail = { ...(e.detail || {}), parts: [fail(e, label), ...pieces.slice(k + 1).map((q) => ({ part: q.part, ...(q.name ? { name: q.name } : {}), ok: false, code: 'not-sent' }))] }; } throw e; }
        parts.push(fail(e, label));
        for (const q of pieces.slice(k + 1)) parts.push({ part: q.part, ...(q.name ? { name: q.name } : {}), ok: false, code: 'not-sent' });
        break;
      }
    }
    return { ...first, parts };
  }
  /** ONE upload with the account's user token, through the gate's pace + meter — the vendor's key, or its refusal.
   *  lane channel-upload-retry: a TRANSPORT failure (a 5xx, a network error, the attempt's timeout) is tried again as THE
   *  plan says — the same request, its multipart form rebuilt, each attempt paced + metered, none inside the account's
   *  send hold, r2 F1 none inside the wait the vendor named (a 5xx's Retry-After / reset), r2 F3 none past the send's
   *  `deadline` — r3: its window read right before it leaves, after the token + the pace (none left ⇒ not sent, no unit
   *  metered, the budget's stop); a 429 (the hold's) and any other refusal are never retried.
   *  `tally.retried` = the tries before it landed. */
  async function upload(plan, f, tally = {}, deadline = Infinity, bounded = false) {
    let d = null, n = 0, lastErr = null;
    for (;;) {
      n++;
      let at0 = await accessToken();
      await pace(1);
      if (bearerExpired()) at0 = await accessToken();
      const w = Plan.windowMs(n, now(), deadline, { ...UPLOAD_LEAVE, bounded });   // r3 m1: read HERE, after the token + the pace (r2 F3: attempt 1's own 60 s, a retry's = what is left); r4: less the message's minimum
      if (!w) throw lastErr ? stoppedUpload(lastErr, n - 1, 'budget') : budgetStop(`lark upload ${plan.msgType}`);   // r3 m2: none left — not sent, no unit metered
      meter(1);
      try { d = await callForm(fetchFn, `${H.open}/open-apis${plan.route}`, { what: `lark upload ${plan.msgType}`, headers: { Authorization: `Bearer ${bearerNow(at0)}` }, fields: plan.fields, file: { field: plan.field, data: f.data, mime: f.mime, name: f.name }, signal: AbortSignal.timeout(w) }); break; }   // gated-inline: upload
      catch (e) {
        if (e instanceof ChannelError && e.code === 'rate-limited') throw e;   // the account's send hold (noteSendHold) — ONE request
        if (!(e instanceof ChannelError) || e.code !== 'transport') throw e;   // a 403 / 4xx / a refused body: ONE request
        const next = Plan.nextTry({ n, retryAfterSec: e.detail && e.detail.retryAfterSec, random, now: now(), deadline, needMs: ATTEMPT_NEED_MS });   // r2 F1: the vendor's wait, at least; r4: both requests fit
        if (!next.go) throw stoppedUpload(e, n, next.stop);
        lastErr = e;
        await sleep(next.waitMs);
        const hold = heldRefusal(); if (hold) throw hold;   // another send's 429 while this one waited: no request inside the reset
      }
    }
    if (n > 1) { tally.retried = n - 1; log.warn && log.warn(`[channels] lark ${adapterId}: ${lastErr.message} — retried, landed on attempt ${n}`); }
    const key = d && d.data && d.data[plan.keyName];
    if (typeof key !== 'string' || !key || key.length > 200) throw new ChannelError('vendor-error', `lark upload ${plan.msgType}: the answer carries no ${plan.keyName}`, { retryable: false, detail: { why: 'no-key' } });
    return key;
  }
  async function sendImpl(convId, { text, replyTo = null, idemKey, as = 'user', replyAnchor = null, inThread = false, placement = null, attachments = null, prepared = null, _body = null, _windowOf = null, budgetMs = null } = {}) {
    const deadline = Plan.deadlineOf(budgetMs, now());   // r2 F3: the caller's remaining time bounds the upload retry
    if (as !== 'user') throw new ChannelError('send-not-available', `lark: sending as '${as}' is not declared (caps.sendAs: user)`, { retryable: false, detail: { sendAs: caps.sendAs } });
    // r6 verify F1 (the belt under the engine's gate): the reply endpoint names only the MESSAGE, never the chat —
    // a message id of chat B posted into B whatever `convId` said. So a reply is sent only with the anchor's STORED
    // facts handed down by the engine (`replyAnchor` = the record it found in THIS conversation's log) and only when
    // they name this chat: the record's own `raw.chat_id` (the vendor's field, kept at ingest) must be `convId`.
    // Known without a vendor call; anything else is refused by name before any request.
    if (replyTo) {
      const a = replyAnchor && typeof replyAnchor === 'object' ? replyAnchor : null;
      const chatOf = a && a.raw && a.raw.chat_id ? String(a.raw.chat_id) : null;
      if (!a || String(a.vendorId || '') !== String(replyTo) || String(a.convId || '') !== String(convId) || (chatOf !== null && chatOf !== String(convId))) {
        throw new ChannelError('not-found', `lark: the message this reply answers (${String(replyTo).slice(0, 80)}) is not a stored message of chat ${String(convId).slice(0, 80)} — nothing was sent (reply_anchor_elsewhere)`, { retryable: false, detail: { why: 'reply-anchor-elsewhere', replyTo: String(replyTo).slice(0, 200), chatOfAnchor: chatOf } });
      }
    }
    if (!hasSendScopes(readToken().token)) throw new ChannelError('forbidden', 'lark: the held token has no send scopes (im:message + im:message.send_as_user) — reconnect to request them', { retryable: false, detail: { why: 'send-scope-not-granted' } });
    // lane lark-send-hold: while the vendor's reset runs, NO send request leaves — refused by name (the outbox waits it)
    const held = heldRefusal();
    if (held) throw held;
    const files = Array.isArray(attachments) ? attachments.filter((a) => a && Buffer.isBuffer(a.data)) : [];
    // B-82c2: each mention decided at the proposal in Lark's own form (`<at user_id="ou_…">Name</at>`); a name not decided stays its characters
    const unplaced = [];   // the follow (r1402 (2)): a decided place that no longer sits on this text is SAID — the log and the answer
    const wire = LM.wireText(String(text == null ? '' : text), prepared && prepared.places, unplaced);   // round wfgpbe038 D: the decision's own places
    if (unplaced.length) log.warn && log.warn(`[channels] lark ${adapterId}: ${unplaced.length} decided mention place(s) no longer sit on the text sent to ${String(convId).slice(0, 80)} — sent as their characters (${unplaced.map((u) => u.why).join(', ')})`);
    if (files.length) { const rf = await sendWithFiles(convId, { text: wire, replyTo, replyAnchor, idemKey, inThread, placement, files, deadline }); return unplaced.length && rf && typeof rf === 'object' ? { ...rf, mentionsUnplaced: unplaced.length } : rf; }
    const uuid = uuidFor(idemKey);
    const body = { ...(_body || { msg_type: 'text', content: JSON.stringify({ text: wire }) }), uuid };
    // lane channel-threads (L6): a reply INTO a thread says so — `reply_in_thread` is a PROMISE the composer made
    // (a reply to a message already in a thread lands there anyway; one to a plain message mints the thread)
    // (2026-09-28: the registry hands a declared PLACEMENT — `thread` sets the flag, `quote` is the plain reply endpoint)
    if (replyTo && (placement === 'thread' || (placement === null && inThread === true))) body.reply_in_thread = true;
    let at0 = await accessToken();
    let d;
    try {
      await pace(1);   // lane R5 verify r4: a send is a vendor request like any other — paced, then metered (it was neither)
      let win = _windowOf ? _windowOf() : null;   // r4 (B-0207): a file's message after a landed retry reads the budget here (none left: thrown, nothing metered or sent)
      meter(1);
      if (bearerExpired()) { at0 = await accessToken(); if (_windowOf) win = _windowOf(); }   // verify r5: an expired bearer is refreshed before the send, never sent; r4 r1: the window read again after the refresh
      const at = bearerNow(at0);
      d = replyTo
        ? await callJson(fetchFn, `${H.open}/open-apis/im/v1/messages/${encodeURIComponent(String(replyTo))}/reply`, { method: 'POST', what: 'lark reply', headers: { Authorization: `Bearer ${at}` }, body, ...(win ? { signal: AbortSignal.timeout(win) } : {}) })   // gated-inline: send-reply
        : await callJson(fetchFn, `${H.open}/open-apis/im/v1/messages?receive_id_type=chat_id`, { method: 'POST', what: 'lark send', headers: { Authorization: `Bearer ${at}` }, body: { receive_id: convId, ...body }, ...(win ? { signal: AbortSignal.timeout(win) } : {}) });   // gated-inline: send
    } catch (e) {
      if (e instanceof ChannelError && e.detail && e.detail.stopped === 'budget' && !e.detail.status) throw e;   // r4: the budget's stop BEFORE the message left — never «the answer was lost»
      noteSendHold(e);   // lane lark-send-hold: a send's own 429 holds the account's later sends
      if (e instanceof ChannelError && e.code === 'transport') throw new ChannelError('transport', `${e.message} — the request left and the answer was lost`, { retryable: true, detail: { ...(e.detail || {}), lost: true, uuid } });
      // lane channel-threads (L6 errors): 230019 the thread is gone, 230071 this group does not support replies in
      // threads (REMEMBERED on the conversation — convCaps narrows `threads.replyInto` for 6 h), 230072 a merged message
      const vc = e instanceof ChannelError && e.detail ? Number(e.detail.code) : null;
      if (vc === 230071) { topicForbidden.set(convId, now() + TOPIC_FORBIDDEN_TTL_MS); throw new ChannelError('forbidden', `${e.message} — this group does not allow replies in threads`, { retryable: false, detail: { code: vc, why: 'topic-forbidden' } }); }
      if (vc === 230019) throw new ChannelError('not-found', `${e.message} — the thread no longer exists`, { retryable: false, detail: { code: vc, why: 'thread-not-found' } });
      if (vc === 230072) throw new ChannelError('forbidden', `${e.message} — a merged message cannot be replied to`, { retryable: false, detail: { code: vc, why: 'merged-message' } });
      throw e;
    }
    sendHold.release('send', now());   // lane lark-send-hold: the first success after the reset forgets the hold
    const m = (d && d.data) || {};
    const senderType = m.sender && m.sender.sender_type ? String(m.sender.sender_type) : null;
    const taken = LM.takenOf(d);   // B-82c2: the mentions Lark's own answer says it took (the receipt's count; no extra call)
    return {
      ok: true, vendorMessageId: String(m.message_id || ''), at: Number(m.create_time) || now(), sentAs: 'user', uuid,
      observed: { senderType, senderId: m.sender && m.sender.id ? String(m.sender.id) : null, ...(m.thread_id ? { threadKey: String(m.thread_id) } : {}) },
      ...(taken !== null ? { mentionsTaken: taken } : {}),
      ...(unplaced.length ? { mentionsUnplaced: unplaced.length } : {}),
    };
  }

  // ── lane channel-threads: the THREAD WALK and the REACTIONS (L3, L7, L8) ──
  /** ONE thread's replies, newest-first TO ITS ANCHOR — `history()`'s walk over `container_id_type=thread` (no time
   *  window on a thread listing — L3), keyed `${convId}#${threadKey}`, the same TTL and first-ingest bound. The
   *  records are messages of the CHAT (the same log, the same dedup); a root the answer repeats dedups there. */
  async function threadHistoryImpl(convId, threadKey, { anchor = null, limit = 50, initialMax = null, stopAt = null, stopTime = null, goesOn = false } = {}) {
    const size = Math.min(50, Math.max(1, Number(limit) || 50));
    const firstMax = Number(initialMax) > 0 ? Math.min(FIRST_INGEST_MAX, Number(initialMax)) : FIRST_INGEST_MAX;
    const wk = `${convId}#${threadKey}`;
    let w = walks.get(wk);
    // B-7169: a walk asked with its stop's time goes on with one that has that stop, never with one past what is held («load older», which ends by a count of its own)
    const continuing = !!(w && w.newest && anchor === w.newest && (goesOn || now() - w.at < WALK_TTL_MS) && (!(Number(stopTime) > 0) || w.stopTime === Number(stopTime)));
    if (goesOn && !continuing && !stopAt && !(Number(stopTime) > 0)) throw walkLost();   // (with a stop it begins at the newest reply once more, and goes back to it)
    // `stopAt` (verify r3): the engine's PERSISTED stop of a walk that was cut mid-way — this adapter's own continuation
    // wins while it lives (one call); a fresh walk (a restart, the TTL) stops there instead of at the log's newest reply
    if (!continuing) { w = { stopAt: (stopAt ? String(stopAt) : null) || anchor || null, pageToken: null, newest: null, at: now(), count: 0, max: 0 }; w.max = w.stopAt ? FIRST_INGEST_MAX : firstMax; walks.set(wk, w); }
    // B-7169: with the stop's TIME the walk goes back to it however many came since, and ends there though that message be gone; the engine bounds a pass
    if (!continuing && Number(stopTime) > 0) Object.assign(w, { stopAt: stopAt ? String(stopAt) : null, stopTime: Number(stopTime), max: Infinity });
    const p = new URLSearchParams({ container_id_type: 'thread', container_id: String(threadKey), sort_type: 'ByCreateTimeDesc', page_size: String(size) });
    if (w.pageToken) p.set('page_token', w.pageToken);
    const d = await api(`/im/v1/messages?${p}`, { what: 'lark thread messages' });
    w.at = now();
    // THE VENDOR'S OWN WORD ON WHERE A MESSAGE LIVES (verify r1, IDENTITY): a thread listing answers by
    // `container_id` whatever chat the caller named, and every item carries its `chat_id` — an item of ANOTHER
    // chat never becomes a record of this conversation (it is counted and dropped, never stamped with `convId`)
    const all = ((d.data && d.data.items) || []).filter((m) => m && m.message_id);
    const items = all.filter((m) => !m.chat_id || String(m.chat_id) === String(convId));
    const foreign = all.length - items.length;
    if (foreign && log.warn) log.warn(`[channels] lark: thread ${String(threadKey).slice(0, 64)} of ${convId}: ${foreign} message(s) of another chat in its listing — dropped`);
    const names = items.length ? await allNamesFor(convId, items) : new Map();   // lane lark-threads: + the profiles (B1/B5)
    const selfId = selfOpenId();
    const fresh = [];
    let reached = false;
    for (const m of items) {
      if (w.stopTime && Number(m.create_time) < w.stopTime) { reached = true; break; }
      if (w.stopAt && String(m.message_id) === w.stopAt) { reached = true; break; }
      fresh.push(m);
    }
    if (!w.newest && fresh.length) w.newest = String(fresh[0].message_id);
    w.count += fresh.length;
    const next = nextToken(d.data);
    // the walk's bound is the one it STARTED with (verify r3: a continuation call carries no `initialMax`, so a deep walk
    // — the pane's older page — used to run on to FIRST_INGEST_MAX whatever depth it asked for)
    const max = Number(w.max) > 0 ? w.max : (w.stopAt ? FIRST_INGEST_MAX : firstMax);
    const done = reached || !next || w.count >= max;
    // `bounded` (verify r3): the walk stopped at its count bound while the vendor held more — the pane says the older
    // replies are out of reach here, never a silent "start of the thread"
    const bounded = !reached && !!next && w.count >= max;
    if (done) walks.delete(wk); else w.pageToken = next;
    const records = fresh.reverse().map((m) => toRecord(adapterId, convId, m, { names, selfId, selfTenant: selfTenant() }));
    return { records: records.slice(-size), anchor: w.newest || w.stopAt || null, reachedAnchor: done, complete: done, ...(foreign ? { foreign } : {}), ...(bounded ? { bounded: true } : {}) };
  }
  /**
   * THE RECENT-ROOTS RECHECK'S PAGE (lane lark-threads A2, 2026-10-01): the chat's NEWEST page, `container_id_type=chat`
   * newest first, NO anchor stop — the one place the vendor says a stored root now heads a topic (the doc: a chat
   * listing returns a topic's ROOT only, carrying `thread_id` once the topic exists, "不返回说明该消息不是话题形式的
   * 消息"). The engine offers every item to the store's place door (a stored root widens) and ingests nothing here.
   * ONE request (+ the members' names, cached 6 h).
   */
  async function recentRootsImpl(convId, { limit = 50 } = {}) {
    const size = Math.min(50, Math.max(1, Number(limit) || 50));
    const p = new URLSearchParams({ container_id_type: 'chat', container_id: convId, sort_type: 'ByCreateTimeDesc', page_size: String(size) });
    const d = await api(`/im/v1/messages?${p}`, { what: 'lark recent roots' });
    const items = ((d.data && d.data.items) || []).filter((m) => m && m.message_id && (!m.chat_id || String(m.chat_id) === String(convId))).slice(0, size);
    const names = items.length ? await allNamesFor(convId, items) : new Map();
    const selfId = selfOpenId();
    return { records: items.reverse().map((m) => toRecord(adapterId, convId, m, { names, selfId, selfTenant: selfTenant() })), topics: items.filter((m) => m.thread_id).length };
  }
  /**
   * ONE MESSAGE BY ITS ID (lane lark-threads A4): a change-feed hit the conversation's chat read did not find — the doc's
   * thread REPLY ("对于普通对话群中的话题消息，通过 chat 容器类型仅能获取到话题的根消息"). `GET /im/v1/messages/:message_id`
   * under the user token (the user must be in the chat), ONE paced + metered request; the answer judged by the PURE
   * `readByIdAnswer` (the asked item, this chat, deleted, reply / root / plain). → `{kind, record|null, rootPatch|null,
   * threadKey|null}` — a record only for a thread reply (a message of this chat the listing never shows).
   */
  async function messageByIdImpl(convId, { messageId } = {}) {
    if (!byIdOk(messageId)) throw new ChannelError('not-found', 'lark: a message read by id needs its id', { retryable: false });
    const d = await api(`/im/v1/messages/${encodeURIComponent(String(messageId))}`, { what: 'lark message by id' });
    const v = readByIdAnswer((d && d.data) || null, { messageId, convId });
    if (v.kind !== 'reply') return { kind: v.kind, record: null, rootPatch: v.rootPatch, threadKey: v.threadKey };
    const names = await allNamesFor(convId, [v.item]);
    const selfId = selfOpenId();
    return { kind: v.kind, record: toRecord(adapterId, convId, v.item, { names, selfId, selfTenant: selfTenant() }), rootPatch: v.rootPatch, threadKey: v.threadKey };
  }
  /** lane channel-record-revisions: ONE stored message re-read by its id — `deleted` ⇒ recalled; `updated` at a readable
   *  `update_time` ⇒ edited, with the body `toRecord` reads (the poll's own normalizer); anything else the same / unknown. */
  async function revisionOfImpl(convId, { messageId } = {}) {
    if (!byIdOk(messageId)) throw new ChannelError('not-found', 'lark: a message recheck needs its id', { retryable: false });
    let d;
    // the vendor answers a recalled / deleted message by its CODE (230011 "recalled", 230110 "deleted" — the error-code list;
    // test-channels-lark-shape A4's om_gone), or an item with `deleted: true` — both are the recall
    try { d = await api(`/im/v1/messages/${encodeURIComponent(String(messageId))}`, { what: 'lark message recheck' }); } catch (err) { if (err && err.code === 'rate-limited') throw err; if (err && err.detail && RECALL_CODES.has(Number(err.detail.code))) return { state: 'recalled' }; throw err; }
    const v = readByIdAnswer((d && d.data) || null, { messageId, convId });
    if (v.kind === 'deleted') return { state: 'recalled' };
    if (!v.item) return { state: 'unknown' };
    const ed = factsOfItem(v.item).find((f) => f.k === 'edited');
    if (!ed) return { state: 'same' };
    const names = await allNamesFor(convId, [v.item]);
    const rec = toRecord(adapterId, convId, v.item, { names, selfId: selfOpenId(), selfTenant: selfTenant() });
    return { state: 'edited', editedAt: ed.v, text: rec.text, blocks: rec.blocks || null };
  }
  /** ONE message's reactions (L8): the vendor's list, paged to `has_more === false` but at most REACTION_PAGES_MAX
   *  pages (150); grouped by emoji_type with the reactors' open ids and their reaction ids aligned (the engine keeps
   *  OUR ids for an unreact and never serves them). `truncated` when the vendor held more. Twenty reactors a key are
   *  kept, and THE ACCOUNT'S OWN is one of them whenever the read met it (B-0f7e): past the twentieth it was cut like
   *  any other, so the chip did not say «yours» and it could not be taken back from here. */
  async function reactionsImpl(convId, { messageId } = {}) {
    if (!messageId) throw new ChannelError('not-found', 'lark: a reaction list needs its message id', { retryable: false });
    const byKey = new Map();
    const own = selfOpenId();
    let pageToken = null, pages = 0, truncated = false;
    do {
      const p = new URLSearchParams({ page_size: '50', user_id_type: 'open_id' });
      if (pageToken) p.set('page_token', pageToken);
      const d = await api(`/im/v1/messages/${encodeURIComponent(String(messageId))}/reactions?${p}`, { what: 'lark reactions' });
      for (const it of (d.data && d.data.items) || []) {
        const key = it && it.reaction_type && String(it.reaction_type.emoji_type || '');
        if (!key) continue;
        const op = it.operator || {};
        const who = String(op.operator_id || '');
        let e = byKey.get(key);
        if (!e) { e = { key, count: 0, by: [], rids: [] }; byKey.set(key, e); }
        e.count++;
        if (who === own && e.by.length >= 20) { e.by.length = 19; e.rids.length = 19; }
        if (who && e.by.length < 20) { e.by.push(who); e.rids.push(String(it.reaction_id || '')); }
      }
      pageToken = nextToken(d.data);
      pages++;
    } while (pageToken && pages < REACTION_PAGES_MAX);
    if (pageToken) truncated = true;
    // `pages` (verify r3): the requests this list SENT — the engine's reaction ceiling counts requests, not lists
    return { list: [...byKey.values()], truncated, at: now(), pages };
  }
  /** Typed refusals of the reaction calls (F9): the vendor's codes → the closed set + a named `why`. */
  function reactionFailure(e) {
    if (!(e instanceof ChannelError)) return e;
    const vc = e.detail ? Number(e.detail.code) : null;
    if (vc === 231001) return new ChannelError('vendor-error', `${e.message} — not an emoji this channel allows`, { retryable: false, detail: { code: vc, why: 'bad-emoji' } });
    if (vc === 231003) return new ChannelError('not-found', `${e.message} — the message was recalled or cannot take a reaction`, { retryable: false, detail: { code: vc, why: 'not-reactable' } });
    if (vc === 231007) return new ChannelError('forbidden', `${e.message} — only a reaction you added can be removed`, { retryable: false, detail: { code: vc, why: 'reaction-not-mine' } });
    if (vc === 231002 || vc === 231008) return new ChannelError('forbidden', e.message, { retryable: false, detail: { code: vc, why: 'forbidden' } });
    return e;
  }
  /** ADD a reaction AS THE USER (L7): ONE paced + metered request; the answer's `reaction_id` + `action_time` are
   *  what the engine writes (a refused add writes nothing). Never retried — two adds are not idempotent. */
  async function reactImpl(convId, { messageId, key } = {}) {
    if (!messageId || !key) throw new ChannelError('not-found', 'lark: a reaction needs its message and its emoji', { retryable: false });
    let d;
    try { d = await api(`/im/v1/messages/${encodeURIComponent(String(messageId))}/reactions`, { method: 'POST', what: 'lark add reaction', body: { reaction_type: { emoji_type: String(key) } } }); }
    catch (e) { throw reactionFailure(e); }
    const m = (d && d.data) || {};
    const op = m.operator || {};
    return { ok: true, reactionId: m.reaction_id ? String(m.reaction_id) : null, at: Number(m.action_time) || now(), actor: op.operator_id ? String(op.operator_id) : (selfOpenId()) };
  }
  /** REMOVE OUR reaction (L8): needs the vendor's `reaction_id` (the engine knows ours, or lists first). */
  async function unreactImpl(convId, { messageId, reactionId } = {}) {
    if (!messageId || !reactionId) throw new ChannelError('not-found', 'lark: removing a reaction needs its reaction id', { retryable: false, detail: { why: 'reaction-not-mine' } });
    try { await api(`/im/v1/messages/${encodeURIComponent(String(messageId))}/reactions/${encodeURIComponent(String(reactionId))}`, { method: 'DELETE', what: 'lark remove reaction' }); }
    catch (e) { throw reactionFailure(e); }
    return { ok: true, at: now() };
  }

  /** lane channels-proposals-recall: RECALL a message the USER sent (`DELETE im/v1/messages/:message_id`, 撤回) AS the
   *  user: ONE request, never retried. Not exercised against the vendor in this lane (no vendor calls): a message of
   *  someone else's or one past the tenant's window is refused by the ENGINE before this call (`not-yours` /
   *  `window-passed`); any refusal the vendor still answers keeps its own code and words (a typed ChannelError). */
  async function recallImpl(convId, { messageId } = {}) {
    if (!messageId) throw new ChannelError('not-found', 'lark: a recall needs its message id', { retryable: false });
    await api(`/im/v1/messages/${encodeURIComponent(String(messageId))}`, { method: 'DELETE', what: 'lark recall message' });
    return { ok: true, at: now() };
  }

    /** lane channels-list-polish: the paced, metered, token-free fetch of a picture address one of the readers vetted. */
  return {
    live,
    // B-2198: the raw API's bearer — handed to src/server/channel-api.js's ONE fetch site only, never to a route; its
    // vendor facts are the module's declared `API_ROW` (the registry refuses a bearer without one)
    apiBearer: () => accessToken(),
    auth: {
      /** Four-valued and honest (§13): the credential question FIRST. */
      async state() {
        const cred = credential();
        const credentialKey = cred.credentialKey || null;   // the view NAMES the account's credential
        if (!cred.values) return { state: 'needs-credentials', expiresAt: null, scopes: [], why: cred.why, whyCode: cred.whyCode || null, whyParams: cred.whyParams || null, missing: cred.missing.slice(), credentialSource: cred.source || 'none', credentialKey };
        const { token, why } = readToken();
        if (!token) return { state: 'unknown', expiresAt: null, scopes: [], why, credentialSource: cred.source, credentialKey };
        const refreshExpiresAt = Number(token.refreshExpiresAt) || null;
        if (refreshExpiresAt && refreshExpiresAt <= now()) return { state: 'needs-reauth', expiresAt: refreshExpiresAt, scopes: token.scopes || [], why: 'refresh-token-expired', credentialSource: cred.source, credentialKey };
        if (token.invalidGrantAt) return { state: 'needs-reauth', expiresAt: refreshExpiresAt, scopes: token.scopes || [], why: 'refresh-refused', credentialSource: cred.source, credentialKey };
        return { state: 'connected', expiresAt: refreshExpiresAt, scopes: token.scopes || [], why: null, credentialSource: cred.source, clusterKey: cred.clusterKey || null, credentialKey, user: token.name || token.openId || null, brand, renews: true, renewWindowMs: RENEW_WINDOW_MS };
      },
      /** lane lark-refresh-stall R3: the engine's pass renews a sign-in INSIDE its margin on its own — the refresh runs
       *  with a quarter hour to spare, never only when a request needs a bearer. `false` = nothing to renew now. */
      async renew() {
        const t = readToken().token;
        // r2: never inside the bearer's last TENANT_MARGIN_MS — there the request's own refresh is the one try (a renew that
        // failed there was followed by a second POST from the same pass's first request)
        if (!t || !t.access_token || !t.refresh_token || t.invalidGrantAt || Number(t.expiresAt) > now() + REFRESH_MARGIN_MS || Number(t.expiresAt) <= now() + TENANT_MARGIN_MS) return false;
        await accessToken();
        return true;
      },
      /** The FIXED-mode loopback flow (§12.4): the vendor consent URL is built
       *  with the REGISTERED redirect_uri; the exchange mints the user token
       *  and looks the user up once so `isSelf` can be answered.
       *  lane pod-oauth-callback: on an instance with an https address and a browser elsewhere (`origin` — the page that
       *  pressed Connect) the consent is `public` — redirect_uri = the instance's /api/channels/oauth/cb/lark, the state
       *  this boot signs; `road: 'loopback'` = the person asked for the copy-the-address way (src/consent-road.js).
       *  lane oauth-relay-road: a RELAY page that sends this browser back comes first — redirect_uri = the relay page, the
       *  state's `u` = the browser's own origin (the relay sends it on to <u>/api/channels/oauth/cb/lark). */
      async begin({ origin = null, road = null, chain = null } = {}) {
        if (!oauth) throw new ChannelError('not-supported', 'lark.auth.begin: no OAuth loopback was handed to this adapter', { retryable: false });
        const cred = credential();
        if (!cred.values) throw new ChannelError('auth-expired', `cannot start a Lark consent flow: ${cred.why}`, { retryable: false, detail: { needsCredentials: true, missing: cred.missing } });
        const { appId, appSecret } = cred.values;
        // lane lark-minutes-scopes: EVERY user permission the app has enabled (read now) beyond the floor, never one the
        // owner's options keep out, a page at a time (consentPage); a read that failed asks the floor alone, said once.
        // lane lark-consent-chain: `chain` = this begin is page k of a chain (the engine begins it when page k-1 lands) —
        // its list is the one page 1 read moments ago
        const at = CR.chainOf(chain);
        const app = at && at.page > 1 && appRead && now() - appRead.at < CHAIN_APP_READ_REUSE_MS ? appRead.v : await appUserScopes();
        if (!app.why) appRead = { at: now(), v: app };
        if (app.why) log.warn && log.warn(`[channels] lark: the app's permission list could not be read (${app.why}) — this consent asks the built-in list; granting the app application:application:self_manage lets a consent ask every permission it has enabled`);
        const floor = consentScopes(), out = optedOut();
        const enabled = app.scopes.filter((x) => !floor.includes(x) && !out.includes(x));
        // THE PAGE: the extras the held token lacks (grants accumulate), as many as one authorize URL carries — measured with the
        // registered callback and a state longer than any the loopback mints
        const heldTok = readToken().token || {};
        const heldNow = new Set(heldTok.scopes || []);
        // lane lark-refresh-stall r2 (acceptance r1): Lark's evidence that a scope is granted is a LIVE token's list — a dead
        // one (a refused grant, a refresh token past its life) is never refreshed, so a scope the app's admin disabled since
        // stays on it; it is never subtracted from what the app's list lacks
        const heldLive = heldTok.invalidGrantAt || (Number(heldTok.refreshExpiresAt) && Number(heldTok.refreshExpiresAt) <= now()) ? new Set() : heldNow;
        const urlOf = (scopes, redirectUri, state) => `${H.accounts}/open-apis/authen/v1/authorize?` + new URLSearchParams({ client_id: appId, redirect_uri: redirectUri, scope: scopes.join(' '), state });
        // lane pod-oauth-callback: THE ROAD — the instance's route (its https address, a browser elsewhere) or the fixed loopback;
        // lane oauth-relay-road: the relay page first (the fleet's › the preset's › the setting's), when it sends this browser back
        const way = CR.consentRoad({ kind: KIND, publicUrl: consent && typeof consent.publicUrl === 'function' ? consent.publicUrl() : '', origin, road, ...CR.relayOf(consent, cred) });
        const viaRoute = way.road !== 'loopback' && !!consent && typeof consent.sign === 'function';
        // lane lark-consent-chain: THE PLAN, measured the way every page is (below) — its first page is this consent's; the
        // chain's place (`here`, signed into the state with the rest) is this page of the pages done + the pages to go,
        // ≤ CR.CHAIN_PAGES_MAX — an app whose permissions need more is said once, and the row counts what the chain left
        const pageNo = at ? at.page : 1;
        const bytesWith = (stateLen) => (sc) => Buffer.byteLength(urlOf(sc, viaRoute ? way.redirectUri : CONSENT.callbackUrl, 'x'.repeat(Math.max(64, stateLen))));
        // the page is measured with the redirect this consent names and a state as long as any it carries (a chain's place
        // included — one digit each, so the real state is never longer)
        const sampleState = viaRoute ? CR.stateOf({ origin: way.u, flowId: '0'.repeat(16), issuedAt: now(), kind: KIND, chain: { page: 1, total: 2 } }, consent.sign) : '';
        // int349 (channel-row-notices × lark-consent-chain): the pages a consent LEAVES (the row's «下一组 N 个») are measured
        // and cut the way the next consent cuts them — this plan's measure, its feature-first order
        const pageBytes = bytesWith(sampleState.length);
        const lacked = enabled.filter((x) => !heldNow.has(x));
        // the feature-first order only where there are pages to order (one page asks them all, in the app's order as before)
        const plan0 = consentPlan(floor, lacked, bytesWith(sampleState.length));
        const todo = plan0.length > 1 ? chainOrder(lacked) : lacked;
        const plan = plan0.length > 1 ? consentPlan(floor, todo, bytesWith(sampleState.length)) : plan0;
        const extras = plan[0] || [];
        const total = Math.min(CR.CHAIN_PAGES_MAX, pageNo - 1 + Math.max(1, plan.length));
        const here = CR.chainOf({ page: Math.min(pageNo, total), total });
        const stateFor = ({ flowId, issuedAt }) => CR.stateOf({ origin: way.u, flowId, issuedAt, kind: KIND, chain: here }, consent.sign);
        if (pageNo === 1 && plan.length > CR.CHAIN_PAGES_MAX) log.warn && log.warn(`[channels] lark: the app has enabled ${todo.length} user permissions this sign-in does not hold — ${plan.length} consent pages (Lark: ≤ ${CONSENT_SCOPES_MAX} scopes and a ${CONSENT_URL_MAX_BYTES}-byte authorize URL a page); one press walks ${CR.CHAIN_PAGES_MAX}, the account counts the rest for a later Re-authorize`);
        const asked = (without = []) => [...consentScopes(without), ...extras.filter((x) => !(Array.isArray(without) && without.includes(x)))];
        // ADDENDUM 1: where the list came from — the app's own (a scope Lark would refuse, 20027, can only be one of the floor's
        // the list LACKS) or the floor (the read failed: any of the floor may be one the app lacks)
        // lane lark-signin-dialog (the owner 2026-10-26: «不含 这 11 项额外权限 重新登录» on an account whose token HOLDS all 11): a
        // scope the held token carries is one Lark already granted THIS app for this person (grants accumulate) — enabled by
        // Lark's own evidence, whatever the list omits — so it is never «lacking»; a first sign-in (nothing held) keeps the list's word
        const listed = new Set(app.scopes);
        const scopeSource = { from: app.why ? 'floor' : 'app', why: app.why || null, lacking: app.why ? [] : floor.filter((x) => !listed.has(x) && !heldLive.has(x)) };
        // …and SAID, once per consent page: the next «why is this row here» is answered by the log — which scope the list
        // omitted (lacking), and which omitted ones the held token covers (never lacking, still the list's gap)
        const namesOf = (xs) => xs.slice(0, LACKING_SAID_MAX).join(', ') + (xs.length > LACKING_SAID_MAX ? ` +${xs.length - LACKING_SAID_MAX} more` : '');
        const covered = app.why ? [] : floor.filter((x) => !listed.has(x) && heldLive.has(x));
        log.log && log.log(`[channels] lark: consent page ${Math.min(pageNo, total)}/${total} asks ${asked().length} scopes (${app.why ? `the floor: ${app.why}` : `list from app: ${app.scopes.length} user permissions read`}); lacking: ${scopeSource.lacking.length ? namesOf(scopeSource.lacking) : 'none'}; held: ${heldNow.size}${heldLive !== heldNow && heldNow.size ? ' (a dead sign-in\'s list — not counted)' : ''}${covered.length ? ` (covering ${covered.length} the list omits: ${namesOf(covered)})` : ''}`);
        return oauth.begin({
          id: adapterId, label: 'Lark',
          ...(viaRoute ? { mode: 'public', redirectUri: way.redirectUri, stateFor, road: way.road } : { mode: 'fixed', registeredCallbackUrl: CONSENT.callbackUrl }),
          other: way.other || null,   // lane gmail-connect-wall: the dialog's visible second road (a company preset with no relay and no listed address has none: its fixed loopback IS the road)
          successText: 'VibeSpace: Lark connected — you can close this tab.',
          chain: here, scopeSource,
          // lane lark-consent-chain: a page whose authorize URL passes CONSENT_URL_MAX_BYTES is REFUSED by name, never sent
          // (Lark's sign-in host answers it 431 — the person would see an error page in the middle of a chain)
          buildConsentUrl: ({ redirectUri, state, without = [] }) => {
            const u = urlOf(asked(without), redirectUri, state);
            const n = Buffer.byteLength(u);
            if (n > CONSENT_URL_MAX_BYTES) throw new ChannelError('vendor-error', `lark: this consent page's authorize URL is ${n} bytes — over the ${CONSENT_URL_MAX_BYTES} Lark's sign-in host takes (it answers 431); the page is not sent`, { retryable: false, detail: { why: 'consent-url-too-long', bytes: n } });
            return u;
          },
          // the ORDERED groups this consent actually names (a group whose scopes the owner's options leave out is not offered)
          // lane lark-minutes-scopes: when the app's own list was read, a group naming a scope that list LACKS goes first (that
          // is what Lark refuses with 20027 — an app without 妙记 loses only the 妙记 group on the first press), the groups it
          // covers keep their order after them, and the app's own extras are the LAST group (the least likely cause of a 20027;
          // a stale read still has its one press)
          optionalScopes: (() => {
            const groups = OPTIONAL_SCOPE_GROUPS.map((g) => g.filter((x) => floor.includes(x))).filter((g) => g.length);
            const lackSet = new Set(scopeSource.lacking);   // lane lark-signin-dialog: the list's gaps the held token does not cover
            const lacks = (g) => g.some((x) => lackSet.has(x));
            // lane lark-refresh-stall r2 (acceptance r1: 10 of the 11 held, the list omits the 11th — the row said «the 11» and
            // its press dropped 10 held scopes): the first presses drop ONLY what the list lacks; the rest of such a group keeps
            // its place among the groups the list covers
            return [...groups.filter(lacks).map((g) => g.filter((x) => lackSet.has(x))), ...groups.map((g) => (lacks(g) ? g.filter((x) => !lackSet.has(x)) : g)), extras].filter((g) => g.length);
          })(),
          exchange: async ({ code, redirectUri, cancelled = null, narrowed = [] }) => {
            // lane lark-refresh-stall r2: the consent's code is single-use too — the exchange is bounded by LIVE loop time
            // (a hold never aborts an answer already in the socket; a lost one is said as lost), its lifetime from the send
            const sentAt = now();
            const d = await callJson(fetchFn, `${H.open}/open-apis/authen/v2/oauth/token`, {   // ungated: consent-exchange
              method: 'POST', what: 'lark token exchange', liveMs: REFRESH_BOUND_MS,
              body: { grant_type: 'authorization_code', client_id: appId, client_secret: appSecret, code, redirect_uri: redirectUri },
            });
            const tok = tokenFromExchange(d, {}, sentAt);
            tok.appId = String(appId || '') || null;   // B-c756's sibling, round 357: the app this sign-in was made under (an open id is per app)
            // verify r6: A CONSENT MUST NAME ITS ACCOUNT — a token user_info could not name bound nothing (the record
            // then took anyone's next consent) and, on a bound record, landed unjudged; refused, nothing stored
            try {
              const me = await callJson(fetchFn, `${H.open}/open-apis/authen/v1/user_info`, { what: 'lark user info', headers: { Authorization: `Bearer ${tok.access_token}` } });   // ungated: consent-user-info
              const idOf = (v) => (v == null ? null : String(v).trim() || null);   // verify r7: a whitespace id is NOBODY
              tok.openId = idOf(me.data && me.data.open_id);
              tok.name = (me.data && me.data.name) || null;
              tok.unionId = idOf(me.data && me.data.union_id);   // verify r5: the identity the record is bound to — open_id is per app, union_id per developer, user_id per tenant
              tok.userId = idOf(me.data && me.data.user_id);
              tok.tenantKey = idOf(me.data && me.data.tenant_key);   // lane lark-threads (B4): the account's own organization
            } catch (e) { throw new ChannelError('vendor-error', namelessSentence('Lark', `user_info: ${(e && e.message) || e}`), { retryable: false, detail: { nameless: true } }); }   // rate-ok: consent-user-info
            if (!tok.openId) throw new ChannelError('vendor-error', namelessSentence('Lark', 'user_info carried no open_id'), { retryable: false, detail: { nameless: true } });
            // verify r7: `consent.cancelled` — the door refuses, INSIDE its serialized write, a consent whose flow was
            // cancelled meanwhile (a disconnect / cancel / newer sign-in used to be undone by this write landing late)
            // owner ruling (2026-09-28): a consent the person narrowed (Lark refused an optional scope on its page) carries
            // WHAT it dropped — the account says it by name, never a silent narrower consent
            const refusedScopes = (Array.isArray(narrowed) ? narrowed : []).filter((x) => (OPTIONAL_SCOPES.includes(x) || extras.includes(x)) && !(tok.scopes || []).includes(x));
            // lane lark-minutes-scopes: the app's enabled permissions this token still lacks (the next pages) — never one this
            // consent dropped (the refusal names it)
            const pending = enabled.filter((x) => !(tok.scopes || []).includes(x) && !refusedScopes.includes(x));
            const morePending = pending.length;
            // lane channel-row-notices: and WHICH ones (bounded) — the row names their feature families — and the PAGES they
            // fill (the owner: «继续授权以获取应用下一组权限（xxx 个），总计剩余 yyy 个权限» — one Re-authorize asks ONE page):
            // the next page's size and how many pages are left, by the same `consentPage` the next consent runs
            const morePendingScopes = pending.slice(0, PENDING_NAMES_MAX);
            // int349: …the plan the next consent runs (lark-consent-chain's consentPlan + chainOrder over what is left)
            const pages0 = consentPlan(floor, pending, pageBytes);
            const pageSizes = (pages0.length > 1 ? consentPlan(floor, chainOrder(pending), pageBytes) : pages0).map((pg) => pg.length);
            const nextPageCount = pageSizes[0] || 0, morePendingPages = pageSizes.length;
            if (tokens) await tokens.write(tok, { expiresAt: tok.refreshExpiresAt, scopes: tok.scopes, consent: { cancelled }, refusedScopes, morePending, morePendingScopes, nextPageCount, morePendingPages });
            return { ok: true, user: tok.name || tok.openId || null, scopes: tok.scopes, refusedScopes, morePending };
          },
          onDone: deps.onAuthDone ? (r) => deps.onAuthDone(adapterId, r) : null,
        });
      },
      /** Paste-back: the user pastes the redirect URL their browser landed on. */
      async finish(flowId, url) {
        if (!oauth) throw new ChannelError('not-supported', 'lark.auth.finish: no OAuth loopback was handed to this adapter', { retryable: false });
        const r = await oauth.forwardCallback(flowId, url);
        return { ok: r.ok, error: r.error || null, record: r.result || null };
      },
    },

    async listConversations({ cursor = null, limit = 100 } = {}) {
      const p = new URLSearchParams({ page_size: String(Math.min(100, Math.max(1, Number(limit) || 100))), user_id_type: 'open_id' });
      if (cursor) p.set('page_token', String(cursor));
      // lane discovery-cursor-persist: the vendor's own word for a kept listing cursor it no longer honours (a page_token refusal)
      const d = await api(`/im/v1/chats?${p}`, { what: 'lark chats' }).catch((e) => { if (cursor && e && e.code === 'vendor-error' && e.detail && /page_?token/i.test(String(e.message))) e.detail.cursorRefused = true; throw e; });
      const items = (d.data && d.data.items) || [];
      const conversations = items.filter((c) => c && c.chat_id).map((c) => makeConversation({
        id: String(c.chat_id), vendorId: String(c.chat_id),
        title: String(c.name || c.chat_id), kind: c.chat_mode === 'p2p' ? 'dm' : 'group',
        participants: String(c.description || ''), lastAt: null,
      }));
      const next = nextToken(d.data);
      return { conversations, cursor: next, complete: !next };
    },

    /** Membership is verified with ONE chat lookup: a chat the vendor answers
     *  403/404 for is `read:'no'` with the reason. Never wider than `caps`:
     *  sending is offered ONLY while the held token carries both send scopes
     *  (P4) — otherwise `[]` with `send-scope-not-granted`, the reason the UI
     *  turns into "reconnect to request it". */
    async convCaps(convId) {
      try {
        const d = await api(`/im/v1/chats/${encodeURIComponent(convId)}`, { what: 'lark chat' });
        const chat = (d && d.data) || {};
        const verdict = capsOfScopes(((readToken().token || {}).scopes) || []);
        // lane channel-threads (L11): 话题群 = chat_mode 'topic' (every message opens a thread), 话题形式群 =
        // group_message_type 'thread'; a 230071 answer is remembered (the group refuses replies in threads)
        const mode = chat.chat_mode === 'topic' ? 'topic' : chat.group_message_type === 'thread' ? 'thread' : 'chat';
        const forbiddenUntil = Number(topicForbidden.get(convId)) || 0;
        const forbidden = forbiddenUntil > now();
        if (!forbidden && forbiddenUntil) topicForbidden.delete(convId);
        const { reactions: rx, ...send } = verdict;
        // reading needs the read scope — held only once the owner chose "Also read" and re-authorized (OPTIONS)
        return {
          read: 'yes', ...send, at: now(),
          threads: { replyInto: send.sendAs.length > 0 && !forbidden, mode, why: forbidden ? 'topic-forbidden' : (send.sendAs.length ? null : send.why) },
          reactions: { read: rx.read, add: rx.add, why: rx.why },
        };
      } catch (e) {
        // lane lark-search-poll (U7): a SINGLE chat the chat lookup refuses under a user token is still readable when its
        // history answered — the membership answer is that read (narrowing only: the send half is the held scopes')
        if (e instanceof ChannelError && (e.code === 'forbidden' || e.code === 'not-found') && p2pIds.has(convId) && Number(p2pRead.get(convId)) > 0) {
          const { reactions: rx, ...send } = capsOfScopes(((readToken().token || {}).scopes) || []);
          return { read: 'yes', ...send, at: now(), threads: { replyInto: send.sendAs.length > 0, mode: 'chat', why: send.sendAs.length ? null : send.why }, reactions: { read: rx.read, add: rx.add, why: rx.why } };
        }
        if (e instanceof ChannelError && (e.code === 'forbidden' || e.code === 'not-found')) return { read: 'no', sendAs: [], why: 'not-a-member', at: now(), threads: { replyInto: false, mode: null, why: 'not-a-member' }, reactions: { read: false, add: false, why: 'not-a-member' } };
        throw e;
      }
    },

    /**
     * THE CHANGE FEED'S PAGE (lane lark-search-poll, design §2 / §4): `POST /im/v1/messages/search` with an EMPTY query
     * and the window as `time_range` (ISO 8601, whole seconds) — the pagination rides the query string like every Lark
     * list (`page_size` ≤ 30, `page_token`; U9 — a refused shape parks the feed by name); the window and the chat type
     * (the single-chat catch-up only) ride the body's `filter` (lane lark-p2p). Each item becomes ONE hit through THE ONE
     * reader `readSearchHit` in the DECLARED form (ISO 8601); an unreadable one is counted with the fields it lacked
     * (`malformedFields`); `display_info` — the snippet, unbounded peer text, possibly markup — is never read, kept or
     * logged here. The field NAMES and the `create_time` FORM (never values) of the first page this process reads are
     * logged once (the fixture's check against reality).
     */
    async changes({ from, to, pageToken = null, chatType = null, pageSize = 30 } = {}) {
      const size = Math.min(caps.changeFeed.pageSize, Math.max(1, Number(pageSize) || caps.changeFeed.pageSize));
      const q = new URLSearchParams({ user_id_type: 'open_id', page_size: String(size) });
      if (pageToken) q.set('page_token', String(pageToken));
      // lane lark-p2p (2026-09-30): `time_range` and `chat_type` are fields of the request's `filter` object (the vendor's
      // doc: `{query, filter: {time_range, chat_type, …}}`). The .197 request put them at the TOP LEVEL, where the vendor
      // does not read them — every page answered the whole searchable history (production: 8 043 pages, the window
      // never completed), which no guard saw because every hit was also unreadable (the shape verdict now parks that)
      const filter = { time_range: { start_time: Feed.isoSec(from), end_time: Feed.isoSec(to) } };
      if (chatType === 'p2p' || chatType === 'group') filter.chat_type = chatType;
      const body = { query: '', filter };
      const d = await api(`/im/v1/messages/search?${q}`, { method: 'POST', what: 'lark message search', body });
      const data = (d && d.data) || {};
      // lane lark-p2p verify r2: THE ENVELOPE IS JUDGED BEFORE THE PAGE IS TRUSTED. `has_more` is the doc's one REQUIRED
      // field of a search page and a `page_token` rides every `has_more: true`. A 200 that carried neither ({}, {code:0},
      // data:{}, or has_more:true with no token) was read as "this window is complete": the engine moved its cursor past
      // everything the window still held (measured: 470 of 500 hits on a page that said has_more with no token — every
      // single chat among them born only with its next message, silently). Refused as the search's OWN failure —
      // `vendor-error`, retryable: the feed's 30 s → 15 min ladder, the card "failed N× in a row", the cursor held — never
      // the 24-h contract park (a gateway's empty answer is not a vendor that changed). `items` absent or null on a page
      // that says has_more:false is an empty page (tolerated); anything but an array is not a page.
      const envelope = (field, why) => new ChannelError('vendor-error', `lark message search: ${why} — not a search page`, { retryable: true, detail: { envelope: field } });
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw envelope('data', 'the answer carries no data');
      if (typeof data.has_more !== 'boolean') throw envelope('has_more', 'the answer carries no has_more (the page contract)');
      const next = nextToken(data);
      if (data.has_more === true && !next) throw envelope('page_token', 'has_more with no page_token (the rest of the window cannot be asked for)');
      if (data.items !== undefined && data.items !== null && !Array.isArray(data.items)) throw envelope('items', 'items is not a list');
      const items = Array.isArray(data.items) ? data.items : [];
      // verify r1: a page LARGER than asked is the vendor ignoring `page_size` — refused as the page contract (the feed parks
      // by name, design §2.6 (a)); it used to be cut to the first 30 with the rest counted "malformed" and silently lost
      if (items.length > size) throw new ChannelError('vendor-error', `lark message search: ${items.length} items for a page size of ${size} — the vendor ignored page_size`, { retryable: false, detail: { contract: 'page-size' } });
      const t = now();
      const hits = [];
      let malformed = 0;
      const malformedFields = [];
      for (const it of items) {
        // lane lark-p2p: THE ONE hit reader (the measured shape); an unreadable hit is counted WITH the fields it lacked
        const v = readSearchHit(it, { now: t, unit: caps.changeFeed.timeUnit });
        if (!v.ok) {
          malformed++;
          if (malformedFields.length < Feed.SHAPE_FIELDS_MAX && !malformedFields.some((l) => l.join() === v.fields.join())) malformedFields.push(v.fields);
          continue;
        }
        if (v.hit.isP2p) { p2pIds.add(v.hit.convId); if (p2pIds.size > 5000) p2pIds.delete(p2pIds.values().next().value); }
        hits.push(v.hit);
      }
      if (!feedFieldsSaid && items.length) {
        feedFieldsSaid = true;
        // names only, each bounded to the field alphabet (a vendor key is never logged whole) — plus the FORM of the one
        // field whose form decides everything (`create_time`: iso8601 / digits(13) / …, never its value) and what this
        // version could not read: the probe that prints the vendor's shape is the parser's check against reality
        const nameOk = (k) => /^[A-Za-z0-9_.]{1,64}$/.test(k);
        const top = [...new Set(items.flatMap((it) => (it && typeof it === 'object' ? Object.keys(it).filter(nameOk) : [])))].slice(0, 20);
        const meta = [...new Set(items.flatMap((it) => (it && it.meta_data && typeof it.meta_data === 'object' ? Object.keys(it.meta_data).filter(nameOk) : [])))].slice(0, 30);
        const first = items.find((it) => it && it.meta_data && typeof it.meta_data === 'object' && 'create_time' in it.meta_data);
        const form = first ? valueFormOf(first.meta_data.create_time) : 'absent';
        const unread = malformed ? `; ${malformed} of ${items.length} unreadable by this version (${malformedFields.map((l) => l.join(' + ')).join(' | ')})` : `; all ${items.length} readable`;
        // lane lark-threads (A5 + B5): how many hits carry a thread id (does the search name topics / index their replies)
        // and display_info's sub-field NAMES (never a value — does the search carry a display name?)
        const threaded = hits.filter((h) => h.threadKey).length;
        const disp = [...new Set(items.flatMap((it) => (it && it.display_info && typeof it.display_info === 'object' && !Array.isArray(it.display_info) ? Object.keys(it.display_info).filter(nameOk) : [])))].slice(0, 20);
        const dispForm = disp.length ? disp.join(', ') : (items.some((it) => it && typeof it.display_info === 'string') ? '(a string)' : 'absent');
        log.log && log.log(`[channels] lark: the message search's first page carries fields ${top.join(', ')}; meta_data: ${meta.join(', ')}; display_info: ${dispForm}; create_time form: ${form}; thread_id on ${threaded} of ${hits.length} hits${unread} (names and forms only — the fixture's check against reality)`);
      }
      const total = Number.isFinite(Number(data.total)) ? Number(data.total) : null;
      return { hits, more: data.has_more === true && !!next, pageToken: next, total, malformed, malformedFields };
    },

    /**
     * NAME A CONVERSATION THE FEED FOUND (§3.3): ① the chat lookup's `name` (U7 — it may refuse a p2p id under a user
     * token); ② else a single chat's OTHER MEMBER by the chat's member list (B-64f6); ③ else the PEER — a hit author who
     * is not this account — through the contact lookup; ④ else no title (the client words "Single chat"). Never the raw
     * chat id. A failure never fails anything but a dead token.
     */
    async describe(convId, { peerIds = [] } = {}) {
      let requests = 0;
      let kind = null;
      try {
        requests++;
        const d = await api(`/im/v1/chats/${encodeURIComponent(convId)}`, { what: 'lark chat' });
        const chat = (d && d.data) || {};
        kind = chat.chat_mode === 'p2p' ? 'dm' : (chat.chat_mode ? 'group' : (p2pIds.has(convId) ? 'dm' : null));
        if (kind === 'dm') p2pIds.add(convId);
        if (typeof chat.name === 'string' && chat.name.trim()) return { title: chat.name.trim(), kind, peers: [], requests };
      } catch (e) {
        if (e instanceof ChannelError && (e.code === 'auth-expired' || e.code === 'rate-limited')) throw e;   // verify r2 F1: a 429 on the chat lookup is the account's, never a fall-through to two more reads
      }
      const self = selfOpenId();
      // B-64f6 (the owner's oc_e53d…, 2026-10-03): production's 12 single chats were ALL titled null — the chat lookup
      // names no single chat and the contact lookup refused every peer, while the chat's member list (the one that names
      // its authors) named both people. So ② = the OTHER member by that list (cached MEMBERS_TTL_MS, one request when
      // not): never a group (its name is its own), never without this account's own id (the owner would be "other")
      if (self && kind !== 'group') {
        const m0 = members.get(convId);
        if (!(m0 && now() - m0.at < MEMBERS_TTL_MS)) requests++;
        const others = [...(await namesFor(convId))].map(([id, n]) => [id, String(n || '').trim().slice(0, 200)]).filter(([id, n]) => id !== self && n).slice(0, 2);
        if (others.length) return { title: others.map(([, n]) => n).join(', '), kind: kind || (p2pIds.has(convId) ? 'dm' : null), peers: others.map(([id, name]) => ({ id, name })), requests };
      }
      const peers = [];
      for (const id of (Array.isArray(peerIds) ? peerIds : []).map(String).filter((x) => x && x !== self).slice(0, 2)) {
        const c = PEOPLE.get(id);
        if (!(c && now() - c.at < MEMBERS_TTL_MS) && canReadPeople()) requests++;
        const name = await contactName(id);
        if (name) peers.push({ id, name });
      }
      if (peers.length) return { title: peers.map((x) => x.name).join(', '), kind: 'dm', peers, requests };
      return { title: null, kind: p2pIds.has(convId) ? 'dm' : null, peers: [], requests };
    },

    /** The account's own open id (a reaction's `mine`). */
    selfId() { return selfOpenId(); },
    /** lane channels-list-polish: WHO THIS ACCOUNT IS, resolved ONCE when the sign-in never named it (a consent from before
     *  user_info was read): `authen/v1/user_info` on the user token, through the gate; kept in the people memo (a restart
     *  does not ask again); a refusal is remembered MEMBERS_TTL_MS (a rate refusal goes to the pass's ladder). */
    async resolveSelf() {
      const known = selfOpenId();
      if (known || now() < selfAskedUntil) return known;
      selfAskedUntil = now() + MEMBERS_TTL_MS;
      // B-c756's sibling, round 358: the app is read off the record the request is SENT with, BEFORE the await — a sign-in under another
      // app landing during the call never stamps this answer's open id with that app
      const t0 = readToken().token;
      let d;
      try { d = await api('/authen/v1/user_info', { what: 'lark user info' }); }
      catch (e) {
        if (e instanceof ChannelError && (e.code === 'auth-expired' || e.code === 'rate-limited')) { if (e.code === 'rate-limited') selfAskedUntil = now() + peoplePauseMs(e); throw e; }
        log.warn && log.warn(`[channels] lark: this account's own id could not be read (${(e && e.message) || e}) — a direct chat shows no picture until it is; asked again in 6 h`);
        return null;
      }
      const id = d && d.data && typeof d.data.open_id === 'string' ? d.data.open_id.trim() : '';
      if (!Feed.idOf(id)) return null;
      // B-c756's sibling, round 357: WHAT THE SELF WAS LEARNED UNDER — the app of the token this read was made with (an open id is
      // per app; a token from before apps were recorded: none), and user_info's union id and user id (they compare across apps)
      const str = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
      const selfOf = { app: str(t0 && t0.appId), unionId: str(d.data.union_id), userId: str(d.data.user_id) };
      for (const k of Object.keys(selfOf)) if (!selfOf[k]) delete selfOf[k];
      memo.self = id; memo.selfOf = Object.keys(selfOf).length ? selfOf : null; selfStated = true; memoDirty = true; flushMemo(true);
      return id;
    },
    /** lane channels-list-polish (the owner's "Kit" is Lark's "Mia (Marketing)"): EVERY author id a conversation carries
     *  is looked up — the nameless first, then those with no profile in the memo — within the adapter's bounds
     *  (PEOPLE_LOOKUPS_PER_CALL per call, PEOPLE_PER_MIN per minute, the pause), and the answers kept on disk. */
    async warmPeople(ids) {
      const me = selfOpenId();
      if (!canReadPeople()) {
        if (!SAID_MEMBERS.has(`people-scope:${adapterId}`)) { SAID_MEMBERS.add(`people-scope:${adapterId}`); log.warn && log.warn(`[channels] lark: people's profiles are not read — this sign-in holds none of ${PEOPLE_READ_SCOPES.join(' / ')}; re-authorize to read nicknames and pictures`); }
        // lane channel-names-readable: the refusal is ANSWERED (the engine keeps it on the account and says it where the
        // owner looks) — never only the boot log line above
        return { asked: 0, ok: 0, unreadable: { why: 'scopes', missing: PEOPLE_READ_SCOPES.slice() } };
      }
      const named = (id) => !!(memo.people[id] && (memo.people[id].member || memo.people[id].sender || memo.people[id].name));
      // a profile (or a refusal) younger than MEMBERS_TTL_MS is not asked again — the schedule, never every draw
      const due = [...new Set(ids)].filter((id) => Feed.idOf(id) && id !== me && !knownAppName(id) && !(PEOPLE.get(id) && now() - PEOPLE.get(id).at < MEMBERS_TTL_MS))
        .sort((a, b) => Number(named(a)) - Number(named(b)));
      let asked = 0, ok = 0;
      for (const id of due) {
        if (asked >= PEOPLE_LOOKUPS_PER_CALL || now() < peopleRefusedUntil || peopleBudget() <= 0) break;
        asked++;
        const p = await lookupPerson(id);
        if (p && !p.why) ok++;   // a profile READ (the engine clears the account's "names cannot be read" fact)
      }
      flushMemo(asked > 0);
      return { asked, ok };
    },
    /** lane lark-threads (B4): the account's own organization (the consent's, else learned without a call) — null unknown. */
    selfTenant() { return selfTenant(); },
    threadHistory: threadHistoryImpl,
    // lane lark-threads: the recent-roots recheck's page (A2) and one message by its id (A4)
    recentRoots: recentRootsImpl,
    messageById: messageByIdImpl,
    revisionOf: revisionOfImpl,
    reactions: reactionsImpl,
    react: reactImpl,
    unreact: unreactImpl,
    recall: recallImpl,   // lane channels-proposals-recall
    /** The picker's vocabulary (L9) — a declaration, no vendor call. */
    async reactionSet() { return { keys: LARK_EMOJI.map((e) => ({ key: e.key, glyph: e.glyph, label: e.label, custom: false })), quick: LARK_QUICK.slice(), custom: false, at: now() }; },

    send: sendImpl,
    prepareSend: prepareSendImpl,   // B-82c2

    /**
     * A LOST OUTCOME ONLY (§9.4). ① the chat itself: newest-first back to the
     * send instant (minus slack), bounded — our own text message (same parent
     * for a reply) found there IS the answer. ② inside the uuid window a
     * re-issue with the SAME uuid is safe BY CONSTRUCTION (at most one send
     * per uuid per hour) and its answer is the truth — and it is the right
     * thing to do for an approved message that did not land. ③ past the
     * window, a COMPLETE scan (reached the instant, or the vendor's last page)
     * that holds nothing is `landed:false`; anything short of that is
     * `unknown` with the reason.
     */
    async reconcile(convId, { idemKey, sentAt = null, text = null, replyTo = null, replyAnchor = null, inThread = false, threadKey = null, prepared = null } = {}) {
      const selfId = selfOpenId();
      const wanted = String(text == null ? '' : text);
      // round wwb543hm7 MUST 2: the decided mentions ride the reconcile too — its scan compares ONE form on both sides (our wire's
      // tags, the stored message's per-message placeholders through its own mentions list), its re-issue sends them in Lark's form
      const wantCanon = LM.canonWire(prepared && Array.isArray(prepared.places) ? LM.wireText(wanted, prepared.places) : wanted);
      const sent = Number(sentAt) || now();
      const since = sent - RECONCILE_SLACK_MS;
      let pageToken = null, scanned = 0, reachedSince = false, scanErr = null;
      // lane channel-threads (L3): a reply INTO a thread is not in the chat listing — its thread's container is
      // scanned when the thread is known (a thread id); matched by `thread_id` as well as by parent
      const inThreadScan = inThread === true && typeof threadKey === 'string' && /^omt_/.test(threadKey);
      try {
        do {
          const p = new URLSearchParams(inThreadScan ? { container_id_type: 'thread', container_id: threadKey, sort_type: 'ByCreateTimeDesc', page_size: '50' } : { container_id_type: 'chat', container_id: convId, sort_type: 'ByCreateTimeDesc', page_size: '50' });
          if (pageToken) p.set('page_token', pageToken);
          const d = await api(`/im/v1/messages?${p}`, { what: 'lark reconcile scan' });
          const items = (d.data && d.data.items) || [];
          for (const m of items) {
            scanned++;
            if (Number(m.create_time) < since) { reachedSince = true; break; }
            const mine = selfId ? String((m.sender && m.sender.id) || '') === selfId : (m.sender && m.sender.sender_type) !== 'app';
            if (!mine || m.msg_type !== 'text' || m.deleted === true) continue;
            const c = parseContent(m.body && m.body.content);
            if (c && LM.canonVendor(String(c.text || ''), m.mentions) === wantCanon && (!replyTo || String(m.parent_id || '') === String(replyTo) || (inThreadScan && String(m.thread_id || '') === threadKey))) {
              return { landed: true, vendorMessageId: String(m.message_id), at: Number(m.create_time) || null, detail: { how: 'found-in-chat', scanned } };
            }
          }
          pageToken = reachedSince ? null : nextToken(d.data);
          if (!pageToken) reachedSince = true;   // the vendor's last page: everything since `since` was seen
        } while (pageToken && scanned < RECONCILE_SCAN_MAX);
      } catch (e) { if (e instanceof ChannelError && e.code === 'rate-limited') throw e; scanErr = e; }   // verify r3: a RATE refusal on the scan is the account's — thrown; the owner's reconcile used to swallow it and RE-ISSUE the send into the vendor's stop
      if (now() - sent < UUID_WINDOW_MS) {
        try {
          const r = await sendImpl(convId, { text: wanted, replyTo, idemKey, as: 'user', replyAnchor, inThread, prepared });   // MUST 2: the re-issue carries the decision
          return { landed: true, vendorMessageId: r.vendorMessageId, at: r.at, detail: { how: 'reissued-same-uuid', scanned, observed: r.observed || null } };
        } catch (e) {
          if (e instanceof ChannelError && e.code === 'rate-limited') throw e;   // verify r3: the re-issue's own 429 is the account's too
          return { unknown: true, reason: `the re-issue with the same uuid did not settle it: ${(e && e.message) || e}`, detail: { how: 'reissue-refused', code: (e && e.code) || null, scanned } };
        }
      }
      if (!scanErr && reachedSince) return { landed: false, reason: `no message of yours with that text in the chat since the send (${scanned} scanned, past the vendor's one-hour dedup window)`, detail: { how: 'scan-complete', scanned } };
      return { unknown: true, reason: scanErr ? `the chat could not be scanned: ${(scanErr && scanErr.message) || scanErr}` : `the scan hit its bound (${scanned}) before reaching the send instant`, detail: { how: scanErr ? 'scan-failed' : 'scan-bounded', scanned } };
    },

    /**
     * Newest-first paging TO THE ANCHOR (§6.3). One history() call fetches
     * ONE vendor page (≤ `limit`) and returns the records newer than the
     * stored anchor it found on it; while the anchor has not been met the
     * answer is `reachedAnchor:false, complete:false` and the walk continues
     * on the next call of the SAME pass (the engine hands back the `anchor`
     * this call returned, which is how a continuation is recognised). The
     * returned `anchor` is always the NEWEST id seen, so once the walk is
     * complete the store's cursor is where the next pass stops.
     */
    async history(convId, { anchor = null, limit = 50, initialMax = null, goesOn = false } = {}) {
      const size = Math.min(50, Math.max(1, Number(limit) || 50));
      // a FIRST ingest takes `initialMax` (one page — 2026-09-26: older
      // history is fetched on demand by `older()`), never more than the bound
      const firstMax = Number(initialMax) > 0 ? Math.min(FIRST_INGEST_MAX, Number(initialMax)) : FIRST_INGEST_MAX;
      let w = walks.get(convId);
      const continuing = !!(w && w.newest && anchor === w.newest && (goesOn || now() - w.at < WALK_TTL_MS));
      if (goesOn && !continuing) throw walkLost();   // B-7169: begun anew from here it would end at once and call itself complete
      if (!continuing) { w = { stopAt: anchor || null, pageToken: null, newest: null, at: now(), count: 0 }; walks.set(convId, w); }
      const p = new URLSearchParams({ container_id_type: 'chat', container_id: convId, sort_type: 'ByCreateTimeDesc', page_size: String(size) });
      if (w.pageToken) p.set('page_token', w.pageToken);
      const d = await api(`/im/v1/messages?${p}`, { what: 'lark messages' });
      w.at = now();
      if (p2pIds.has(convId)) p2pRead.set(convId, now());   // lane lark-search-poll: a single chat we can read (U7's membership evidence)
      const items = ((d.data && d.data.items) || []).filter((m) => m && m.message_id);
      const names = items.length ? await allNamesFor(convId, items) : new Map();   // lane lark-threads: the profiles ride allNamesFor (B1 — every chat, not only single ones)
      const selfId = selfOpenId();
      const fresh = [];
      let reached = false;
      for (const m of items) {
        if (w.stopAt && String(m.message_id) === w.stopAt) { reached = true; break; }
        fresh.push(m);
      }
      if (!w.newest && fresh.length) w.newest = String(fresh[0].message_id);
      w.count += fresh.length;
      const next = nextToken(d.data);
      // THE WALK ENDS at the anchor, at the vendor's last page, or at the
      // FIRST_INGEST_MAX bound — and every end is a COMPLETE pass with the
      // NEWEST id as the cursor. A fresh conversation (no anchor) takes the
      // bound (older history is the vendor's; a "load older" is P5). A stored
      // anchor the vendor no longer serves (a deleted message, or one older
      // than the API still lists) is read PAST — everything the vendor serves
      // has been offered to the log, so nothing was skipped and the dedup
      // absorbs the re-read; calling it incomplete would re-walk the whole
      // chat on every pass for ever. It is SAID, once per walk.
      const exhausted = !next || w.count >= (w.stopAt ? FIRST_INGEST_MAX : firstMax);
      const done = reached || exhausted;
      if (done) walks.delete(convId); else w.pageToken = next;
      if (done && w.stopAt && !reached) log.warn && log.warn(`[channels] lark: the stored anchor ${w.stopAt} of ${convId} is no longer served — walked ${w.count} records to ${!next ? "the vendor's last page" : `the ${FIRST_INGEST_MAX}-record bound`} and re-anchored on ${w.newest || w.stopAt}`);
      // Oldest-first within the batch (the store orders by (at, vendorId) anyway).
      const records = fresh.reverse().map((m) => toRecord(adapterId, convId, m, { names, selfId, selfTenant: selfTenant() }));
      return { records, anchor: w.newest || w.stopAt || null, reachedAnchor: done, complete: done, newestFirst: true, ...(done && !reached && next ? { bounded: true } : {}) };   // B-7169: ended by its count, older ones stand at the service
    },

    /**
     * HISTORY ON DEMAND (2026-09-26): ONE page of messages strictly OLDER
     * than `before` — `end_time` counts whole SECONDS, and the service's page
     * does not say whether a message later in that second is still in it: the
     * NEXT second is named (B-7169), so none of the boundary's own second is
     * missed. What is not older is dropped here by `(at, vendorId)`; the
     * store's dedup absorbs the rest. `exhausted` = the vendor's last page.
     */
    async older(convId, { before = null, limit = 50 } = {}) {
      const size = Math.min(50, Math.max(1, Number(limit) || 50));
      const p = new URLSearchParams({ container_id_type: 'chat', container_id: convId, sort_type: 'ByCreateTimeDesc', page_size: String(size) });
      if (before && Number(before.at) > 0) p.set('end_time', String(Math.floor(Number(before.at) / 1000) + 1));
      const d = await api(`/im/v1/messages?${p}`, { what: 'lark older messages' });
      const items = ((d.data && d.data.items) || []).filter((m) => m && m.message_id);
      const b = before && Number(before.at) > 0 ? before : null;
      const olderOnes = b ? items.filter((m) => { const at = Number(m.create_time) || 0; return at < Number(b.at) || (at === Number(b.at) && b.vendorId && String(m.message_id) < String(b.vendorId)); }) : items;
      const names = olderOnes.length ? await allNamesFor(convId, olderOnes) : new Map();
      const selfId = selfOpenId();
      const records = olderOnes.reverse().map((m) => toRecord(adapterId, convId, m, { names, selfId, selfTenant: selfTenant() }));
      return { records: records.slice(-size), exhausted: !nextToken(d.data) && items.length < size };
    },

    /**
     * THE OWNER'S FULL SEARCH, ONE PAGE (design 010): `POST /im/v1/messages/search` with the words as `query` and NO
     * `filter` (the whole searchable history — F6), paging on the query string like the feed (≤ 30, `page_token`). The
     * envelope is judged like the feed's (a page without `has_more`, or `has_more` with no token, is not a page); each
     * item through THE ONE hit reader (`readSearchHit`); `display_info` — the snippet, a stranger's text — through THE
     * ONE snippet reader (`SR.snippetOf`: cut to 4 000 characters before any regex, markup stripped, the name door, ≤ 400).
     * `facts` = what VS2 / VS3 need, shape only: the snippet's form / key names / length / markup seen, and how many
     * snippets hold the words as written (never a character of any of them).
     */
    async search({ query, pageToken = null } = {}) {
      const q = String(query || '').trim().slice(0, SR.QUERY_MAX);
      const size = caps.search.pageSize;
      const p = new URLSearchParams({ user_id_type: 'open_id', page_size: String(size) });
      if (pageToken) p.set('page_token', String(pageToken));
      const d = await api(`/im/v1/messages/search?${p}`, { method: 'POST', what: 'lark message search', body: { query: q } });
      const data = (d && d.data) || {};
      const envelope = (field, why) => new ChannelError('vendor-error', `lark message search: ${why} — not a search page`, { retryable: true, detail: { envelope: field } });
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw envelope('data', 'the answer carries no data');
      if (typeof data.has_more !== 'boolean') throw envelope('has_more', 'the answer carries no has_more (the page contract)');
      const next = nextToken(data);
      if (data.has_more === true && !next) throw envelope('page_token', 'has_more with no page_token');
      if (data.items !== undefined && data.items !== null && !Array.isArray(data.items)) throw envelope('items', 'items is not a list');
      const items = Array.isArray(data.items) ? data.items : [];
      if (items.length > size) throw new ChannelError('vendor-error', `lark full search: ${items.length} items for a page of ${size} — page_size ignored`, { retryable: false, detail: { contract: 'page-size' } });
      const t = now();
      const hits = [];
      let malformed = 0, holding = 0, withSnippet = 0, shape = null;
      for (const it of items) {
        const v = readSearchHit(it, { now: t, unit: caps.changeFeed.timeUnit });
        if (!v.ok) { malformed++; continue; }
        const snippet = SR.snippetOf(it.display_info);
        if (!shape && it.display_info !== undefined) shape = SR.snippetShape(it.display_info);
        if (snippet) { withSnippet++; if (SR.holdsQuery(snippet, q)) holding++; }
        hits.push({ convId: v.hit.convId, vendorId: v.hit.vendorId, at: v.hit.at, fromId: v.hit.fromId || null, threadKey: v.hit.threadKey || null, snippet });
      }
      return { hits, next: data.has_more === true ? next : null, malformed, facts: { shape: shape || SR.snippetShape(undefined), holding, of: withSnippet } };
    },

    /**
     * A HIT IN CONTEXT (design 010, VS4): the chat's history AT the hit's instant — two `im/v1/messages` pages, the
     * newest-first page ending at its second (`end_time`, inclusive) and the oldest-first page starting there
     * (`start_time`) — merged by message id, ordered by (at, id), ≤ SR.AROUND_MAX around the hit. Read-only: the
     * caller shows them for the dialog's life and stores nothing (F8 — a log is contiguous from its oldest record).
     */
    async around(convId, { vendorId = null, at = null } = {}) {
      const sec = Math.floor(Number(at) / 1000);
      if (!(sec > 0)) throw new ChannelError('not-found', 'lark around: a hit needs its instant', { retryable: false });
      const half = Math.floor(SR.AROUND_MAX / 2);
      const pb = new URLSearchParams({ container_id_type: 'chat', container_id: convId, sort_type: 'ByCreateTimeDesc', page_size: String(half), end_time: String(sec) });
      const pa = new URLSearchParams({ container_id_type: 'chat', container_id: convId, sort_type: 'ByCreateTimeAsc', page_size: String(half), start_time: String(sec) });
      const before = await api(`/im/v1/messages?${pb}`, { what: 'lark messages around' });
      const after = await api(`/im/v1/messages?${pa}`, { what: 'lark messages around' });
      const seen = new Set();
      const items = [];
      for (const m of [...(((before.data && before.data.items) || [])), ...(((after.data && after.data.items) || []))]) {
        if (!m || !m.message_id || seen.has(String(m.message_id))) continue;
        seen.add(String(m.message_id));
        items.push(m);
      }
      items.sort((x, y) => (Number(x.create_time) || 0) - (Number(y.create_time) || 0) || (String(x.message_id) < String(y.message_id) ? -1 : 1));
      const names = items.length ? await allNamesFor(convId, items) : new Map();
      const selfId = selfOpenId();
      const records = items.slice(0, SR.AROUND_MAX).map((m) => toRecord(adapterId, convId, m, { names, selfId, selfTenant: selfTenant() }));
      return { records, requests: 2, facts: { before: ((before.data && before.data.items) || []).length, after: ((after.data && after.data.items) || []).length, target: !!vendorId && seen.has(String(vendorId)) } };
    },

    /**
     * ONE ATTACHMENT's bytes (2026-09-26): `GET messages/:message_id/
     * resources/:key?type=image|file` with the user token — an image
     * (including one inside a rich text) is `type=image`, every file / audio
     * / video `type=file`. A JSON answer is the vendor's refusal, typed.
     * Bounded at 100 MB (the vendor's own no-Range ceiling).
     */
    /**
     * lane channel-avatars (B-5fe1): ONE person's picture — the contact profile (`contact/v3/users/:id`, through the
     * gate, under PEOPLE_READ_SCOPES: a token without one is refused BY NAME, never a silent blank), then the picture's
     * bytes from Lark's picture host (paced, metered, NO bearer — the address carries what it needs), ≤ 256 KiB.
     * "No picture" is `not-found` + `why: 'no-picture'` (the engine remembers it).
     */
    async avatarImage(author) {
      // lane channels-list-polish: the engine's picture key names (kind, id) — `chat~<chat_id>` is a group's own picture
      const pk = /^(chat|bot)~(.+)$/.exec(String(author || ''));
      const kind = pk ? pk[1] : 'person', key = pk ? pk[2] : String(author || '');
      let url = '';
      // lane channels-list-polish: a GROUP's own picture — `im/v1/chats/:id` names it (`avatar`) to a member, user token
      if (kind === 'chat') {
        if (!Feed.idOf(key)) throw new ChannelError('not-found', 'lark: a chat is named by its chat_id', { retryable: false, detail: { why: 'no-picture' } });
        const d = await api(`/im/v1/chats/${encodeURIComponent(key)}`, { what: 'lark chat avatar' });
        url = chatAvatarUrlOf(d && d.data);
        if (!url) throw new ChannelError('not-found', 'lark: this chat has no picture', { retryable: false, detail: { why: 'no-picture' } });
      } else if (kind !== 'person') throw new ChannelError('not-supported', caps.avatarKindsWhy, { retryable: false });
      else {
      if (!Feed.idOf(key)) throw new ChannelError('not-found', 'lark: a person is named by an open_id', { retryable: false, detail: { why: 'no-picture' } });
      if (!canReadPeople()) throw new ChannelError('forbidden', `lark: people's profiles cannot be read — re-authorize to grant ${PEOPLE_SCOPE}`, { retryable: false, detail: { why: 'scope', scope: PEOPLE_SCOPE } });
      let d;
      try { d = await api(`/contact/v3/users/${encodeURIComponent(key)}?user_id_type=open_id`, { what: 'lark user avatar' }); }
      catch (e) {
        const vc = e && e.detail ? Number(e.detail.code) : null;
        if (vc === 99991679) throw new ChannelError('forbidden', `lark: people's profiles cannot be read — re-authorize to grant ${PEOPLE_SCOPE}`, { retryable: false, detail: { why: 'scope', scope: PEOPLE_SCOPE } });
        throw e;
      }
      url = avatarUrlOf(d && d.data);
      if (!url) throw new ChannelError('not-found', 'lark: this person has no profile picture', { retryable: false, detail: { why: 'no-picture' } });
      }
      await pace(1);
      meter(1);
      let r;
      try { r = await fetchFn(url, { redirect: 'error', signal: AbortSignal.timeout(30000) }); }   // gated-inline: avatar-bytes
      catch (e) { throw new ChannelError('transport', `lark avatar: ${(e && e.message) || e}`, { retryable: true }); }
      if (!r.ok) throw typedFailure(r.status || 500, null, 'lark avatar', retryAfterSeconds(r.headers));
      return { data: await readAvatarBytes(r, 'lark avatar'), mime: null };
    },
    async fetchAttachment(convId, { messageId, attachmentId, mime = null, answers = null, streamed = false } = {}) {
      if (!messageId || !attachmentId) throw new ChannelError('not-found', 'lark: an attachment needs its message id and key', { retryable: false });
      let at = await accessToken();
      const type = /^image\//.test(String(mime || '')) ? 'image' : 'file';
      // ONE ask of a message's resource — paced, metered, the bearer re-read; a JSON answer is the vendor's refusal, typed
      const ask = async (mid) => {
        await pace(1);
        meter(1);
        if (bearerExpired()) at = await accessToken();   // verify r5: an expired bearer is refreshed before the send
        let r;
        try {
          r = await fetchFn(`${H.open}/open-apis/im/v1/messages/${encodeURIComponent(String(mid))}/resources/${encodeURIComponent(String(attachmentId))}?type=${type}`, { headers: { Authorization: `Bearer ${bearerNow(at)}` }, signal: AbortSignal.timeout(60000) });   // gated-inline: resource
        } catch (e) { throw new ChannelError('transport', `lark resource: ${(e && e.message) || e}`, { retryable: true }); }
        const ct = String((r.headers && r.headers.get && r.headers.get('content-type')) || '');
        if (r.ok && !/application\/json/.test(ct)) return { r, ct };   // the type rides the answer: the read below names the file's mime by it
        let body = null; try { body = await r.json(); } catch { body = null; }
        return { refused: typedFailure(r.status || 500, body, 'lark resource', retryAfterSeconds(r.headers)), code: body ? Number(body.code) : null };
      };
      let got = await ask(messageId);
      // B-fbac: Lark's own word for a deleted / recalled message (the doc's 230110) — said as such, never «vendor error»
      if (got.refused && got.code === MESSAGE_DELETED) throw new ChannelError('not-found', `lark resource: Lark says message ${messageId} was deleted or recalled (230110) — its attachment cannot be fetched any more`, { retryable: false, detail: { code: MESSAGE_DELETED, status: 400, recalled: true } });
      // B-fbac (userW 2026-11-09: a quote-reply's picture, listed with its fetch command, answered «File not in msg.
      // (234003)» while the message existed): Lark's 234003 = the key is not THIS message's (the doc: the two must match).
      // A reply's picture may be the message's it answers — ONE ask of each message it answers (its parent, its thread
      // root; the stored record names them), the same key (a key only answers its own message: never another picture).
      // None ⇒ refused in words that say where it was listed and what was tried.
      if (got.refused && got.code === RESOURCE_NOT_IN_MESSAGE) {
        // what it answers: the engine's own record names them (its parent, its thread root) — the caller passes them; no
        // stored-log fallback (it would walk a whole log synchronously on the loop, and no caller leaves them out)
        const rel = Array.isArray(answers) ? answers : [];
        const alts = [...new Set(rel.filter((x) => typeof x === 'string' && x && x !== String(messageId)))].slice(0, 2);
        const tried = [];
        for (const alt of alts) {
          const g = await ask(alt);
          tried.push(alt);
          if (!g.refused) { got = g; log.log && log.log(`[channels] lark: the attachment ${String(attachmentId).slice(0, 80)} listed on ${messageId} is its answered message ${alt}'s — fetched from there`); break; }
          // another refusal on the way is THAT message's — named, never passed off as the asked message's own
          if (g.code !== RESOURCE_NOT_IN_MESSAGE) { const x = g.refused; throw new ChannelError(x.code, `lark resource: asking ${alt} (the message ${messageId} answers) for this attachment — ${x.message}`, { retryable: !!x.retryable, detail: { ...(x.detail || {}), askedAnswered: alt, notInMessage: true } }); }
        }
        if (got.refused && got.code === RESOURCE_NOT_IN_MESSAGE) throw new ChannelError('vendor-error', `lark resource: Lark says this attachment is not part of message ${messageId}${tried.length ? `, nor of the message${tried.length > 1 ? 's' : ''} it answers (${tried.join(', ')})` : ''} (234003: File not in message) — it was listed there from the message's own content; read the message again, or ask the sender to send it again`, { retryable: false, detail: { code: RESOURCE_NOT_IN_MESSAGE, status: 400, notInMessage: true, tried } });
      }
      if (got.refused) throw got.refused;
      const r = got.r;
      const len = Number((r.headers && r.headers.get && r.headers.get('content-length')) || 0);
      // the file's name from the answer's Content-Disposition (a malformed escape keeps the raw text, never a throw with the body unread)
      const named = () => { const cd = String((r.headers && r.headers.get && r.headers.get('content-disposition')) || ''); const nm = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd); if (!nm) return null; try { return decodeURIComponent(nm[1]); } catch { return nm[1]; } };
      // B-5ab4 step 3 part B unit 1 (lane nl-mounts): a person's OPEN takes the body AS IT COMES — the engine streams it into the kept
      // files' door and holds it to ITS bound (the length said here before a byte is read, then the stream's own count)
      if (streamed) return { stream: bodyChunks(r, 'lark resource'), length: len > 0 ? len : null, mime: String(got.ct || '').split(';')[0].trim() || null, name: named() };
      if (len > 100 * 1024 * 1024) throw new ChannelError('too-large', `lark resource: ${len} bytes is over the 100 MB bound`, { retryable: false });
      // verify r1 (lane channel-attach-read): the declared length is the vendor's word — the READ is bounded too (a chunked
      // answer says no length; a wrong one says less): past 100 MB the transfer is cancelled, nothing is kept
      let data;
      if (r.body && typeof r.body.getReader === 'function') {
        const rd = r.body.getReader(), parts = [];
        let n = 0;
        for (;;) {
          const { done, value } = await rd.read();
          if (done) break;
          n += value.length;
          if (n > 100 * 1024 * 1024) { try { await rd.cancel(); } catch { } throw new ChannelError('too-large', 'lark resource: the answer ran past the 100 MB bound — cancelled, nothing kept', { retryable: false }); }
          parts.push(Buffer.from(value));
        }
        data = Buffer.concat(parts);
      } else data = Buffer.from(await r.arrayBuffer());
      return { data, mime: String(got.ct || '').split(';')[0].trim() || null, name: named() };
    },
  };
}

/**
 * THE INTEGRATION TEST RUNNER (§14.2 `credential-exchange`): exchange the
 * app id / secret pair for ONE tenant token — the self-built-app endpoint,
 * which needs only the pair. Lists no conversation, sends no message. Both
 * brands are tried (an app lives on exactly one); the verdict names which
 * one answered. The row's `test.caveat` is rendered beside it: this proves
 * the pair, not the three console prerequisites.
 */
async function integrationTest({ resolved, signal } = {}, fetchFn = null) {
  const r = resolved || {};
  if (r.source === 'none' || !r.values || !r.values.appId || !r.values.appSecret) return { ok: false, error: `no credential resolved for Lark: ${r.why || (Array.isArray(r.missing) && r.missing.length ? `missing ${r.missing.join(', ')}` : 'nothing configured')}` };
  const f = fetchFn || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
  if (!f) return { ok: false, error: 'no fetch available in this runtime' };
  const errors = [];
  for (const b of BRANDS) {
    try {
      const d = await callJson(f, `${HOSTS[b].open}/open-apis/auth/v3/tenant_access_token/internal`, { method: 'POST', what: `lark tenant token (${b})`, body: { app_id: r.values.appId, app_secret: r.values.appSecret }, signal: signal || null });   // ungated: integration-test
      if (d && d.tenant_access_token) return { ok: true, detail: { brand: b, source: r.source, expire: d.expire || null } };
      errors.push(`${b}: no tenant_access_token in the answer`);
    } catch (e) { errors.push(`${b}: ${(e && e.message) || e}`); }   // rate-ok: integration-test
  }
  return { ok: false, error: errors.join('; ') };
}

/** §25: WHAT UNLOCKS SENDING, for the window's read-only line — the send
 *  scopes the token must HOLD, and `console: true` = they must first be
 *  enabled in the app's developer console and a version published (a
 *  re-consent alone cannot add a scope the app does not have). */
const SEND_GRANT = Object.freeze({ scopes: SEND_SCOPES, console: true });
/** lane channel-threads: WHAT UNLOCKS READING REACTIONS — the read scope (enabled in the app's console first, a
 *  version published), then the account's "Also read" option + a re-authorization (see OPTIONS). */
// `option`: the account option that WANTS reading (owner ruling 2026-09-28 — on by default; `off` silences the account's
// "can be read after one Re-authorize" line)
const REACTIONS_GRANT = Object.freeze({ scopes: Object.freeze([REACTIONS_READ_SCOPES[0]]), console: true, option: 'reactions' });
/** lane lark-search-poll (§5.3): WHAT UNLOCKS THE CHANGE FEED — the search + the single-chat read (enabled in the app
 *  console, a version published), then ONE Re-authorize; silent while the account's `search` option is off. */
const FEED_GRANT = Object.freeze({ scopes: Object.freeze([SEARCH_SCOPE, P2P_READ_SCOPE]), console: true, option: 'search' });
/** lane lark-threads (B1/B5): WHAT UNLOCKS READING PEOPLE'S PROFILES — the measured scope (a person who left a chat, an
 *  external contact, the organization's nickname, the department) — the card's ONE Re-authorize line names it. */
const PEOPLE_GRANT = Object.freeze({ scopes: Object.freeze([PEOPLE_SCOPE]), console: true });
/** lane lark-upload-preflight: what unlocks SENDING FILES — ANY one of the upload scopes (the card: "One Re-authorize adds: sending files"). */
// lane lark-upload-scope-split: `scopes` judge the HELD token (either carries files); `asked` = what a consent can add
const FILES_GRANT = Object.freeze({ scopes: UPLOAD_SCOPES, asked: UPLOAD_CONSENT_SCOPES, console: true, any: true });
/** lane lark-minutes-scopes: what unlocks READING 妙记 (a minute, its transcript, its recording) — the card: "One Re-authorize adds:
 *  reading Minutes and their recordings". */
const MINUTES_GRANT = Object.freeze({ scopes: Object.freeze([...MINUTES_SCOPES, ...MINUTES_MEDIA_SCOPES]), console: true });
module.exports = {
  attachmentPlan, LARK_IMAGE_MAX, LARK_FILE_MAX, SEND_HOLD_DEFAULT_SEC,
  kind: KIND, caps, create, manifest: MANIFEST, api: API_ROW, sendGrant: SEND_GRANT, reactionsGrant: REACTIONS_GRANT, feedGrant: FEED_GRANT, peopleGrant: PEOPLE_GRANT, filesGrant: FILES_GRANT, minutesGrant: MINUTES_GRANT, API_ROW, consent: CONSENT, label: LABEL, integration: INTEGRATION, integrationTest, OPTIONS, UNGATED, RATE_OK,
  EGRESS, HOSTS, BRANDS, SCOPES, SEND_SCOPES, FIRST_INGEST_MAX, WALK_TTL_MS, UUID_WINDOW_MS, UUID_MAX, RECONCILE_SLACK_MS, RECONCILE_SCAN_MAX, RENEW_WINDOW_MS, REFRESH_MARGIN_MS, REFRESH_BOUND_MS, REFRESH_RETRY_MS, liveDeadline,
  toRecord, textOf, mentionsOf, attachmentsOf, typedFailure, avatarUrlOf, AVATAR_ORIGINS, nextToken, uuidFor, hasSendScopes, vendorNameOf,
  SEND_GRANT, blocksOf: Blocks.larkStoredBlocks, sendCapsOf,
  // lane dc-channels-blocks: the record's vendor facts by name + the live lane's words for its parked codes
  rawFacts, unavailableWords: UNAVAILABLE_WORDS,
  // lane channel-row-notices: the parked codes' causes (the row's ⓘ), the push lane's setup steps, a permission's feature family
  unavailableCauses: UNAVAILABLE_CAUSES, pushSetup: PUSH_SETUP, scopeFamily,
  // D3 (lane channel-rich): the ONE bot-name resolver's module half + the read-time view
  recordView, botFallbackName, appNameOf, knownAppName, rememberAppName, APP_NAMES,
  // lane channel-threads: the reaction vocabulary (L9), the scope verdict, what unlocks reading
  LARK_EMOJI, LARK_QUICK, capsOfScopes, REACTIONS_GRANT, REACTIONS_READ_SCOPES, REACTIONS_WRITE_SCOPES, REACTION_PAGES_MAX, TOPIC_FORBIDDEN_TTL_MS, OPTIONAL_SCOPES, optionOf,
  // lane lark-search-poll: the change feed's scopes, the ordered optional groups, what unlocks it, the refusal's scope reader
  SEARCH_SCOPE, P2P_READ_SCOPE, OPTIONAL_SCOPE_GROUPS, FEED_GRANT, requiredScopesOf,
  // lane slack-scopes-lark-reauth: every usable scope, asked once (the first optional group)
  WIDE_SCOPES, UPLOAD_SCOPES, UPLOAD_CONSENT_SCOPES, FILES_GRANT,
  // lane lark-minutes-scopes: 妙记's two scopes + their grant, the closed scopes, the consent's read of the app's own list
  MINUTES_SCOPES, MINUTES_MEDIA_SCOPES, MINUTES_GRANT, CLOSED_SCOPES, CONSENT_SCOPES_MAX, CONSENT_URL_MAX_BYTES, consentPage, consentPlan, chainOrder, CHAIN_FIRST_NAMESPACES, CONSENT_PLAN_MAX, CHAIN_APP_READ_REUSE_MS, APP_SCOPES_READ_MAX, APP_SCOPES_WAIT_MS, SCOPE_SHAPE, SCOPE_FAMILY_OF, PENDING_NAMES_MAX,
  // lane lark-p2p: THE ONE search-hit reader (the measured shape) + the probe's value-form words
  readSearchHit, valueFormOf,
  // lane lark-threads (A4): the by-id answer's verdict
  readByIdAnswer, BYID_KINDS, BYID_ITEMS_MAX,
  // lane lark-threads (B): reading people — the measured scope, the field scopes, the grant, the profile reader, the cache
  PEOPLE_SELF_KEY,   // B-c756's sibling: the consent identity's field the people memo keeps as its self
  PEOPLE_SCOPE, JOB_SCOPE, DEPT_SCOPE, PEOPLE_READ_SCOPES, PEOPLE_GRANT, readPersonAnswer, PEOPLE, DEPTS, personAltOf, PEOPLE_LOOKUPS_PER_CALL, PEOPLE_PER_MIN, chatAvatarUrlOf, PEOPLE_MEMO_MAX,
};
// lane dc-channels-manifest (rv F2): the module IS the registered thing — register() validates every field the engine
// reads off it; `adapter` stays the module itself for the suites that register it by that name
module.exports.adapter = module.exports;
