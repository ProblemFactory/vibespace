'use strict';
/**
 * THE GRANT MODEL — PURE (imports nothing; CJS so the server's stores and doors, the migration, the suites AND the
 * browser bundle share ONE spelling of every rule). Lane grants-unify, 2026-10-23 — the owner: «权限系统要 unify
 * 一下，不想引入太多复杂度» then «我觉得可以 就这么做吧» over the group-grant census (the design lane of the same day).
 *
 * WHY. Eight places gave agents access — a browser profile's "Who can use it", an automation key's grant and its
 * reach, a channel's reach / raw-API tier / notification, a machine's exit, a desktop window's share, a Task Group's
 * outside visibility — in seven store tables, judged by eight hand-rolled «is it in the group» tests, none of which
 * could leave ONE member of a chosen group out. Now there is ONE row shape, ONE verdict (`admits`), ONE store
 * (src/server/grants-store.js, data/grants.json) and ONE writer (`grants.set`); the doors keep their own words.
 *
 * THE ROW — the only two user-facing concepts are 「给谁」 (`to`) and 「除了」 (`except`):
 *   { door, resource, to: [principal], except: [principal], at, by }
 *   principal = {kind:'everyone'} | {kind:'group', id} | {kind:'conversation', key}
 * A `to` entry may carry the door's OWN per-member setting (an annotation, never an admission input — ENTRY_FIELDS):
 * a channel access row's send `authority`, a raw-API `tier` + `perDay`, a window share's `origin`, a Task Group
 * visibility `level`; every entry may carry a display `name` and its provenance `at` / `by`. lane lg-group-parents (B-526c): a
 * channel WATCH entry carries its watcher's SETTINGS (notify, mode, the pace, the delivery, an inline filter's body) and a channel
 * row may carry `rule` / `blocks` (ROW_FIELDS) — what the boot needs to complete a person's act whose channel-index half was
 * still in the index's pace when the process stopped (the act's durable half is THIS record).
 *
 * ONE CONVERSATION-KEY SPELLING: the bare CONVERSATION ID (`cid` — what channels' agent rows, automation's `session:`
 * subjects and the principal picker's `agent:<cid>` rows already carry: 13 of the 15 conversation rows on the owner's
 * stores, 2026-10-23); a session that has no conversation id yet answers to `webui:<id>` (window-reach's callerKeys
 * rule). The other spellings map in at read / migration time: exit + windows `<backend>:<cid>` → `<cid>`
 * (`keyFromSessionKey`), automation `session:<cid>` → `<cid>` (`keyFromSubject`), a browser `bk-…` key → the
 * conversation it is bound to, else itself (`browserKeyResolver` — the caller hands the binding lookup).
 *
 * THE VERDICT `admits(rows, facts)` — facts = {conversationKey | conversationKeys, groupIds, inheritedGroupIds?,
 * groupsUnreadable?, forkPending?, forkOf?}. A row admits the caller when (everyone ∨ one of its keys ∨ one of its groupIds is in `to`) ∧ none of
 * its keys / groups is in `except`, `forkOf` with them (row B-34bd: a fork that waits for its first message has no id a list could name, and
 * whoever left its SOURCE out left out what is a copy of it so far: that id counts for `except` alone, never for `to`). ROWS ADD: any admitting row admits; an exception subtracts ONLY its own row's
 * contribution (a member's own direct row elsewhere still counts — the owner's default 2). Fail CLOSED, by NAME:
 *   · a malformed `to` ENTRY is dropped (dropping NARROWS); a malformed `except` entry VOIDS the whole row (dropping an
 *     exception would WIDEN — it would admit the one the owner left out) ⇒ `unknown_shape`; a row of an unknown door,
 *     a `to` / `except` that is not a list ⇒ `unknown_shape`; never «everyone»;
 *   · a group the caller's membership could decide while the Task Group store could not be read ⇒ `groups_unreadable`
 *     (never «not in any group»; a group in `except` that cannot be judged keeps the row from admitting);
 *   · the caller named (or one of its groups named) in an admitting row's `except` and no other row admits ⇒ `excepted`
 *     (the door words it: the exception, and where the owner lifts it);
 *   · a pending fork nothing reached ⇒ `fork_pending`; else `not_granted`.
 * Precedence when no row admits: groups_unreadable › unknown_shape › excepted › fork_pending › not_granted.
 *
 * THE LINEAGE (lane lg-group-parents, B-91a7 — Task Group parents, the owner's four rules of 2026-11-05, 「没问题」): a group
 * may name several parents (a DAG; the ONE writer refuses a cycle, src/task-groups.js) and a child MAY USE what its
 * parents are granted. It is a FACT fed to this verdict, never a second rule beside it: `inheritedGroupIds` = the
 * ancestors of the caller's own groups (its own never among them — `groupIds` stays its own), from the ONE reader
 * (TaskGroupManager.grantGroupsOf). Grants are additive SETS, so there is no order, no override:
 *   · a `to` group entry admits its own members AND its descendants' (rule ②, «含子组» — the default); an entry marked
 *     `only: true` («仅本组») admits its own members only;
 *   · an `except` group entry ALWAYS covers the descendants too (rule ③ — no opt-out: a new subgroup never escapes an
 *     exclusion; `only` on an exception is refused at the write, ignored at the read — narrower);
 *   · rule ④ (what a child may USE, never who may SEE it): the group-visibility door opens by own groups only, and the same-group
 *     message rule (`sharesGroup`) reads own groups only; an `except` at that door covers the descendants as at every other (row B-96a4: msg-acl hands `inheritedGroupIds` there);
 *   · an unreadable Task Group store (`groupsUnreadable`) leaves the ancestors undecided as well — the same refusal.
 *
 * AN ARCHIVED TASK GROUP (row B-96a4, 主开发 r15950 / r15955, lane bl-fleet) GIVES NOTHING AND STILL LEAVES OUT. It stands in the same two
 * lists as a MARK, made and read by this file alone («an archived Task Group in a caller's lists», below): never read for `to`, read for
 * `except`. A refusal it decided says `archived: true`.
 *
 * LEGACY. Every shape the census found on disk maps to rows here (`fromExitGrant`, `fromBrowserOwner`,
 * `fromWindowRecord`, `fromAutomationGrant`, `fromAutomationReach`, `fromChannelAccess`, `fromChannelRow`,
 * `fromChannelApiRows`, `fromChannelWatchers`, `fromGroupVisibility`) — used by the ONE migration
 * (src/server/migrations.js `2026-10-grants-unify`) and the suites; `LEGACY` keeps each OLD reader's membership test,
 * verbatim in meaning, for the migration's EQUIVALENCE check only (old verdict ≡ new verdict for every live principal,
 * else the migration refuses and names the row). No other file may hold a membership test (test-architecture §97).
 *
 * Gate: scripts/test-grant-model.mjs (fast — every legacy shape, every refusal by name, rows add, except subtracts only
 * its row, the malformed to / except asymmetry, the write validator, patched-copy controls).
 */

/** THE DOORS — every place a grant is judged (a door not here refuses `unknown_door` at the write, `unknown_shape` at
 *  the read). The resource grammar per door (the store keys a row by door + resource):
 *    browser-profile       <profileId>                          (a profile's "Who can use it")
 *    automation-key-use    <grantId>                            (who holds one grant of a key — one row per grant)
 *    automation-key-reach  <grantId>                            (which conversations that grant may act on; absent ⇒
 *                                                                 'opened', the key's own openings only)
 *    channel-reach         account:<adapterId> | conversation:<adapterId>/<convId> | rule:<patternId>  (the grain's
 *                          access list, level visible) · conversation:<key>#request (approved requests, visible) ·
 *                          conversation:<key>#user (the owner's reach rows, each entry its `level`)
 *    channel-watch         the grain resource (as channel-reach's three) — who that grain's notification wakes
 *    channel-api           <credential>  (an account id or mount:<id>; each entry its `tier`, `perDay`)
 *    exit                  <hostId>:use | <hostId>:run
 *    window                <windowId>    (a desktop-app window record; each entry its `origin`)
 *    group-visibility      <groupId>     (the group's members shown to outside agents; the entry's `level`)
 *    browser-login         <origin>#<user> | <origin>#* | *   (lane browser-login: who may have a saved web login filled on
 *                          the custom kernel — ONE account, «any account on this site», «any site»; rows of the three ADD;
 *                          the shape is RESOURCE_SHAPES' — a write of any other is `bad_resource`, a read `unknown_shape`)
 *    vault-use             <store>:<entry>#<field>   (lane vault-use-grants, the owner 2026-10-27 「每个密码请求都要我同意太麻烦了！」:
 *                          who may USE a vault entry in `vibespace-vault run` with NO card — the Vault window's row id; each
 *                          entry its `hosts` (the destinations the use may reach: host names / addresses, or `@entry` = the
 *                          hosts the entry itself was stored for — never «any host») and an optional `until` (ms); the door's
 *                          reader is PURE src/vault-use-grant.js, its writer src/server/vault-use-grants.js)
 *    vault-job             <store>:<entry>#<field>   (lane vault-job-road, design-vault-service-secret D1: the owner's approval
 *                          that a Background Work JOB uses a vault entry at every start — the Vault window's row id; the member =
 *                          the job's owner conversation, its `jobs` = the job ids it approves (a scheduled run's: its cron); the
 *                          reader is PURE src/vault-job.js `approvedBy`, its writer lane vault-job-approval)
 *    connection            <connectionId>   (row B-2565 «Connections», lane bl-tests-chrome, 主开发 r6781 / r6784: which conversations
 *                          VibeSpace tells about a declared command-line connection, serves with its command and wakes after an
 *                          approval — NOT a wall: a plain command works anyway; the id is src/connection-model.js's `cn-` + 12 hex;
 *                          a connection's removal drops its rows through the grants store's own writer, before the row)
 *    sign-in-place         <kind> = ssh | aws | gcloud | azure | kube | registry | gh | netrc | git | npm | pypi | gpg | cargo | terraform   (B-1bdf unit 1, U3a and U3b, lane card-door-in-chat: the owner's «Always for this conversation» on a
 *                          sign-in notice — a conversation's tool call that names one of its user's SSH private keys passes the
 *                          PreToolUse hook with no card; the reader and the writer are src/server/sign-in-notice.js) */
const DOORS = Object.freeze(['browser-profile', 'automation-key-use', 'automation-key-reach', 'channel-reach', 'channel-watch', 'channel-api', 'exit', 'window', 'group-visibility', 'browser-login', 'vault-use', 'vault-job', 'connection', 'sign-in-place']);
/** lane browser-login: a door whose resource has a SHAPE of its own (the rest: any id RESOURCE_RE takes). browser-login: an
 *  origin (scheme + lower-case host + a port, as src/browser-login.js originOf spells it) `#` a lower-cased user name (no white
 *  space, no `#`) or `*`; or `*` alone. */
const RESOURCE_SHAPES = Object.freeze({
  'browser-login': /^(?:\*|https?:\/\/(?:[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63}){0,20}|\[[0-9a-f:.]{2,45}\])(?::\d{1,5})?#(?:\*|[^\s#A-Z\u0000-\u001f\u007f]{1,160}))$/,
  'vault-use': /^[a-z][a-z-]{0,30}:[^\s\u0000-\u001f\u007f]{1,330}#[\w.:-]{1,60}$/,   // lane vault-use-grants: the Vault window's row id (src/vault-inventory.js refOf)
  'sign-in-place': /^(?:ssh|aws|gcloud|azure|kube|registry|gh|netrc|git|npm|pypi|gpg|cargo|terraform)$/,   // B-1bdf: the place kinds the sign-in notice knows (src/server/sign-in-notice.js KINDS; U3a: a row a store; U3b: the rest)
  'vault-job': /^[a-z][a-z-]{0,30}:[^\s\u0000-\u001f\u007f]{1,330}#[\w.:-]{1,60}$/,   // lane vault-job-road: the same row id as vault-use's
  'connection': /^cn-[0-9a-f]{12}$/,   // row B-2565: a declared connection's id (src/connection-model.js ID_RE — the store mints it)
});
const resourceShapeOk = (door, resource) => { const re = RESOURCE_SHAPES[door]; return re ? re.test(str(resource)) : RESOURCE_RE.test(str(resource)); };
const PRINCIPAL_KINDS = Object.freeze(['everyone', 'group', 'conversation']);
/** WHAT ELSE A ROW MAY NAME: SOMEBODY'S PLACE IN A TEAM (row B-5418, 主开发 r18278 (4), lane bl-design). Neither is a conversation that the row gives to:
 *    post    {kind:'post', team:T}                  whoever leads the team T now
 *    member  {kind:'member', team:T, key:M, from:G}  G, who is of T, lets M use it too: a share, never wider than what G has, and gone with it
 *  Nobody is let in by one of them as it stands here (`judgePrepared`). WHO THAT IS TODAY is worked out by src/grant-held.js, for the judges alone: a door on TEAM_DOORS is one whose judge asks that reading. On any other door
 *  a write of one is refused and a read drops it, and a release before this one drops both everywhere: it reads less, never more */
const TEAM_KINDS = Object.freeze(['post', 'member']), ofTeam = (e) => !!e && TEAM_KINDS.includes(e.kind);
const TEAM_DOORS = Object.freeze(['connection', 'exit', 'window', 'browser-profile', 'browser-login', 'channel-reach', 'channel-api', 'automation-key-use', 'vault-use']);
/** …and of these, what whoever LEADS alone shares (主开发 r18473): a key acts for the whole instance and may open conversations that cost money. A share of one stands while its giver leads (src/grant-held.js), and the verb refuses it by name (team-gives.js) */
const BY_LEAD = Object.freeze(['automation-key-use']);
/** Every code `admits` answers a refusal with — CLOSED. */
const REFUSALS = Object.freeze(['not_granted', 'excepted', 'groups_unreadable', 'unknown_shape', 'fork_pending']);
/** Every code the write validator answers — CLOSED. */
const WRITE_REFUSALS = Object.freeze(['unknown_door', 'bad_resource', 'bad_principal', 'bad_except', 'except_conflicts', 'too_many', 'bad_row', 'worked_out']);
const LIST_MAX = 256;
const GROUP_ID_RE = /^[A-Za-z0-9._:-]{1,120}$/;
/** A conversation key: the conversation id, or `webui:<id>` before it has one. */
const CONVERSATION_KEY_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/;
/** row B-98ea (lane lg-vault-file, 主开发 r6912 / r6919; memo int359/board/cross-instance-profiles/memo-1.md «theForm»): a LINKED VibeSpace's link id —
 *  the `peer` principal `{kind:'peer', peer:'pl-<8 hex>', of:'everyone'|'conversation', key?}` names the conversations of that ONE linked
 *  instance (all of them, or one by the key that instance states). Read on the browser-profile door only. WRITTEN (r7017) on that door
 *  only, for a link the writer is told STANDS (validateWrite's `standingLinks`) — «all conversations of a link» (of everyone), and since
 *  unit 3 (主开发 r11081) ONE conversation of it by the key that instance states, in `to` and in `except` (a key with no lasting id
 *  yet, `webui:…`, is never written: it changes at that conversation's next answer). */
const PEER_LINK_RE = /^pl-[0-9a-f]{8}$/;
const PEER_OF = Object.freeze(['everyone', 'conversation']);
const RESOURCE_RE = /^[^\u0000-\u001f\u007f]{1,400}$/;
const cleanName = (s) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 120) : '');
const str = (v) => (v === undefined || v === null ? '' : String(v));

/** The door's OWN per-member settings a `to` entry may carry (a closed value set each, or a typed value: `count` a
 *  positive integer, `hosts` a host list, `time` an instant in ms) — never read by `admits` (a door's own reader reads them
 *  over admits' hits: vault-use's hosts and expiry, src/vault-use-grant.js). */
const ENTRY_FIELDS = Object.freeze({
  'channel-reach': Object.freeze({ authority: Object.freeze(['draft', 'send']), level: Object.freeze(['visible', 'requestable']) }),
  'channel-api': Object.freeze({ tier: Object.freeze(['none', 'read', 'write-ask', 'write-auto', 'write-all']), perDay: 'count', windows: 'apiwindows' }),   // r5730 / r5731: a conversation's «Allow <class> for 1 hour» windows (src/channel-api-window.js, their one door)
  window: Object.freeze({ origin: Object.freeze(['user', 'request', 'self-open']) }),
  'group-visibility': Object.freeze({ level: Object.freeze(['visible', 'messageable']) }),
  'vault-use': Object.freeze({ hosts: 'hosts', until: 'time', tool: 'tool', toolFor: 'toolmap', mac: 'mac', commands: 'commands', source: Object.freeze(['owner', 'request', 'card']), scopes: 'scopes' }),   // lane vault-standing-request r4 (THE ROOT MODEL): `scopes` = the member's SCOPES, each with ITS OWN end / tool / writer (scopeListOf) — a member is ONE shape: `scopes`, or the one-end fields before it (read as each scope with the member's end)   // lane vault-standing-request: `commands` = the COMMAND SHAPES a member may run (a program whose destination the hub cannot read — the owner trusts the command itself), `source` = who wrote the member last (the owner's row, an agent's standing request he allowed, a card's «Always»)   // lane vault-use-grants (round 3: `tool` scopes a wildcard default to its CLI; round 4 item 3: `toolFor` scopes PER HOST — a wildcard row carries the tool that minted it, never rewritten by a later «Always» from another CLI; `mac` is the vault's HMAC so a forged row is dropped)
  'vault-job': Object.freeze({ jobs: 'jobs', since: 'jobtimes' }),   // lane vault-job-road: the job ids the member's approval names (src/vault-job.js approvedBy); stage L3's F1 (主开发 r2528): `since` — when each was approved (the card says what stands, since when)
  // lane lg-group-parents (B-526c): a watch row's entry carries its WATCHER's settings — the Access dialog's act is on disk in
  // this record before its answer (the channel index's copy follows at its pace; the boot completes it — src/server/
  // channels-access.js completeGrainActs). `notify` marks an entry that carries them: an older record's bare principal reads
  // exactly as before (the index's watcher row the only settings)
  'channel-watch': Object.freeze({ notify: Object.freeze(['wake', 'digest']), mode: Object.freeze(['all', 'filtered']), digestMinutes: 'count', dailyWakeCap: 'natural', receiptWake: 'flag', delivery: Object.freeze(['next-turn', 'wake']), origin: Object.freeze(['agent']), via: 'text', filterId: 'text', filter: 'blob' }),
});
/** lane lg-group-parents (B-526c): a plain JSON object a channel row CARRIES for the boot's completion (an inline filter's body,
 *  a rule's pattern) — never read by `admits`; the channel model validates it where it is used. An object (never a list) of
 *  at most BLOB_MAX bytes as JSON → a copy | null (a bigger one is not carried: its act waits for the index's disk). */
const BLOB_MAX = 16384;
const TEXT_MAX = 512;
const utf8Len = (x) => (typeof TextEncoder === 'function' ? new TextEncoder().encode(x).length : x.length * 3);
function blobOf(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  let j;
  try { j = JSON.stringify(v); } catch { return null; }
  if (typeof j !== 'string' || utf8Len(j) > BLOB_MAX) return null;
  return JSON.parse(j);
}
const textOk = (v) => typeof v === 'string' && v.length > 0 && v.length <= TEXT_MAX && !/[\u0000-\u001f\u007f]/.test(v);
/**
 * lane lg-group-parents (B-526c) — THE FIELDS A CHANNEL ROW CARRIES beside its two lists, for the boot's completion of an act
 * whose index half never landed (never read by `admits`):
 *   `rule`    a `rule:<id>` row of channel-reach / channel-watch: `{adapterId, pattern, at?}` — the rule's account and its pattern
 *   `blocks`  a channel-watch row: `[{key, at?, by?}]` — the agents whose OWN watch the person removed at this grain (the mark
 *             that refuses their own re-watch there); r1040: an EMPTY list is kept — a row that carried the grain's blocks says
 *             so even when there are none, and a row without the field (written short, or older) carried none: the boot lifts nothing
 *   `cleared` a channel-watch row a grain write EMPTIED: the instant (r937 MUST 2 — the row is kept, so the boot can redo the
 *             removal its index copy may not have landed)
 * A row holding only these is a row (the grants store keeps it). → `{fields, bad}` — `bad` names the first field that cannot be
 * read: the write refuses it (`bad_row`), the read drops THAT field (the lists still read).
 */
const BLOCK_KEY_RE = /^(agent|group|everyone):[^\u0000-\u001f\u007f]{1,256}$/;
function rowFieldsOf(door, resource, src) {
  const fields = {};
  let bad = null;
  const o = src && typeof src === 'object' ? src : {};
  if (o.rule !== undefined && o.rule !== null) {
    const r = o.rule && typeof o.rule === 'object' && !Array.isArray(o.rule) ? o.rule : null;
    const pattern = r ? blobOf(r.pattern) : null;
    if (!r || !(door === 'channel-reach' || door === 'channel-watch') || !/^rule:/.test(str(resource)) || !textOk(r.adapterId) || !pattern) bad = 'rule';
    else fields.rule = { adapterId: r.adapterId, pattern, ...(Number(r.at) > 0 && Number(r.at) <= 8.64e15 ? { at: Number(r.at) } : {}) };
  }
  if (o.blocks !== undefined && o.blocks !== null) {
    const list = Array.isArray(o.blocks) ? o.blocks : null, out = [];
    let readable = door === 'channel-watch' && !!list && list.length <= LIST_MAX;
    for (const b of readable ? list : []) {
      const key = b && typeof b === 'object' ? str(b.key) : '';
      if (!BLOCK_KEY_RE.test(key)) { readable = false; break; }
      if (out.some((x) => x.key === key)) continue;
      out.push({ key, ...(Number(b.at) > 0 && Number(b.at) <= 8.64e15 ? { at: Number(b.at) } : {}), ...(typeof b.by === 'string' && b.by ? { by: b.by.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 64) } : {}), ...(/^agent:/.test(key) ? alongOf(b) : {}) });
    }
    if (!readable) bad = bad || 'blocks';
    else fields.blocks = out;   // r1040: [] kept — «the record carried this grain's blocks: none»
  }
  if (o.cleared !== undefined && o.cleared !== null) {   // r937 MUST 2
    const c = Number(o.cleared);
    if (door !== 'channel-watch' || !(c > 0) || c > 8.64e15) bad = bad || 'cleared';
    else fields.cleared = Math.floor(c);
  }
  return { fields, bad };
}
/** lane vault-use-grants: ONE destination a vault-use entry may name — EVERY shape the run card can name (round 2 MAJOR):
 *  a host name (one label like `router` or many like `api.example.com`), an IPv4 / IPv6 address (IPv6 bracketed or bare),
 *  any of those with a `:port`, or a `*.domain` wildcard over a registrable domain (`*.amazonaws.com`, never `*.com`); or
 *  `@entry` («the hosts the entry was stored for», resolved at use time). Never «any host» — no `*` alone, no `*.<TLD>`. A
 *  bare label (`com`, `lan`) is a HOST NAME, not a wildcard: it covers ONLY itself (src/vault-use-grant.js `hostCovers`
 *  requires a dot before it may match subdomains — a single label can never stand for everything under it). */
const _L = '[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?';   // round 3 (MINOR): a DNS label never starts or ends with a hyphen (`bad-.com` refused)
const HOST_TOKEN_RE = new RegExp(`^(?:@entry|(?:${_L}(?:\\.${_L})*\\.?|\\*(?:\\.${_L}){2,}|\\[[0-9a-f:.]{2,45}\\])(?::\\d{1,5})?|[0-9a-f]{0,4}(?::[0-9a-f]{0,4}){2,7})$`, 'i');
const HOSTS_MAX = 16;
const JOB_ID_RE = /^jb-[0-9a-f]{8}$/;   // lane vault-job-road: a Background Work job's id (src/jobs.js rid)
const JOBS_MAX = 64;
// lane vault-use-grants round 3 (item 5): the small public-suffix list (the top multi-label registry boundaries). A
// wildcard whose BASE is one of these (`*.co.uk`) spans unrelated parties, so it is refused; the full PSL stays backlog. A
// wildcard over a MULTI-TENANT registrable domain (`*.amazonaws.com`, `*.github.io`) is allowed but said in words on the card.
const PUBLIC_SUFFIXES = new Set(['co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'me.uk', 'ltd.uk', 'plc.uk', 'net.uk', 'sch.uk', 'com.au', 'net.au', 'org.au', 'edu.au', 'gov.au', 'id.au', 'co.nz', 'net.nz', 'org.nz', 'govt.nz', 'co.jp', 'ne.jp', 'or.jp', 'go.jp', 'ac.jp', 'co.za', 'org.za', 'com.br', 'net.br', 'gov.br', 'com.cn', 'net.cn', 'org.cn', 'gov.cn', 'com.mx', 'com.sg', 'com.hk', 'co.in', 'co.kr', 'com.tr', 'co.il']);
const ipv4ok = (h) => !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(h) || h.split('.').every((o) => Number(o) <= 255);   // round 3 (MINOR): a dotted-quad's octets are ≤ 255 (1.2.3.999 refused)
// lane vault-use-grants round 5 (MAJOR item 5): a single-label host spelled like a URL scheme the tools know (curl's
// Protocols + the ssh family) is NEVER grantable — a command's scheme-shaped token (`ftp:/HOST`, `http://http/`) would read
// the SCHEME WORD as a host and falsely match such a grant, sending the value where the word, not the owner, points. The
// grant is refused at mint (`scheme_word_host`); the run always draws the card. (The reader also BLINDS the token — src/vault-run.js.)
const SCHEME_WORD_HOSTS = new Set(['dict', 'file', 'ftp', 'ftps', 'gopher', 'gophers', 'http', 'https', 'imap', 'imaps', 'ipfs', 'ipns', 'ldap', 'ldaps', 'mqtt', 'pop3', 'pop3s', 'rtmp', 'rtmpe', 'rtmps', 'rtmpt', 'rtmpte', 'rtmpts', 'rtsp', 'scp', 'sftp', 'smb', 'smbs', 'smtp', 'smtps', 'telnet', 'tftp', 'ws', 'wss', 'ssh', 'svn', 'git', 'rsync']);
/** A single host token is valid: the shape grammar + a port in 1..65535 + IPv4 octets ≤ 255 + a wildcard base that is
 *  neither numeric nor a public suffix (round 3, item 5 + ports MINOR). → the normalized token | null. */
function hostTokenOk(h) {
  if (h === '@entry') return '@entry';
  if (h.length > 253 || !HOST_TOKEN_RE.test(h)) return null;
  const m = /:(\d{1,5})$/.exec(h.replace(/^\[.*\]/, ''));   // a :port (not inside IPv6 brackets)
  if (m) { const p = Number(m[1]); if (!(p >= 1 && p <= 65535)) return null; }
  const n = h.replace(/\.$/, '').replace(/^\[(.*)\]$/, '$1');
  const bare = n.replace(/:(\d{1,5})$/, '').replace(/^\[(.*)\]$/, '$1');
  if (!ipv4ok(bare)) return null;
  if (bare.startsWith('*.')) {
    const base = bare.slice(2);
    const labels = base.split('.');
    if (/^\d+$/.test(labels[labels.length - 1])) return null;   // a wildcard never ends in a numeric label (never an address: *.1.1, *.168.1.1)
    if (PUBLIC_SUFFIXES.has(base)) return null;                 // a wildcard over a public suffix is refused
  }
  if (!bare.includes('.') && !bare.includes(':') && !bare.startsWith('*') && SCHEME_WORD_HOSTS.has(bare)) return null;   // round 5 item 5: a single label that IS a URL scheme word is not grantable
  return n;
}
/** lane vault-standing-request: ONE COMMAND SHAPE a vault-use member may run — `{program, pre, arg, sha, psha}`: the program's
 *  real path (absolute), the words between it and the script (`pre` — the options / the subcommand its pin grammar admits,
 *  src/vault-run.js PIN_GRAMMAR; [] for none), the SCRIPT's real path, the sha256 of the script's bytes and of the program's
 *  (null when only root can write it). r2 (MAJOR 2 — the acceptance pinned a dummy file named `eval` for `deno eval <code>`):
 *  a token pins a script FILE by its bytes — never a literal word, never argv[1] alone. Closed keys, each bounded; → the
 *  normal token | null (refused at a write, dropped at a read). */
const COMMANDS_MAX = 16;
const PRE_MAX = 8;
const SHA_RE = /^[0-9a-f]{64}$/;
const pathish = (v, abs) => typeof v === 'string' && v.length > 0 && v.length <= 400 && !/[\u0000-\u001f\u007f]/.test(v) && (!abs || v[0] === '/');
function commandTokenOk(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
  if (Object.keys(c).some((k) => !['program', 'pre', 'arg', 'sha', 'psha'].includes(k))) return null;
  if (!pathish(c.program, true)) return null;
  const pre = c.pre == null ? [] : c.pre;
  if (!Array.isArray(pre) || pre.length > PRE_MAX || pre.some((w) => typeof w !== 'string' || !w || w.length > 200 || /[\u0000-\u001f\u007f]/.test(w))) return null;
  if (!pathish(c.arg, true) || !SHA_RE.test(String(c.sha))) return null;   // r2: the script's real path + its digest — a FILE, always
  if (c.psha != null && !SHA_RE.test(String(c.psha))) return null;
  return { program: c.program, pre: pre.slice(), arg: c.arg, sha: String(c.sha), psha: c.psha == null ? null : String(c.psha) };
}
/** A command token's identity (dedup + the exact match a run is judged by) — every word up to and including the script. */
const commandKeyOf = (c) => JSON.stringify([c.program, Array.isArray(c.pre) ? c.pre : [], c.arg == null ? null : c.arg, c.sha == null ? null : c.sha, c.psha == null ? null : c.psha]);
/** A `commands` value → its normal list (deduplicated, ≤ COMMANDS_MAX) | null when it is not a non-empty list of tokens. */
function commandListOf(v) {
  if (!Array.isArray(v) || !v.length || v.length > COMMANDS_MAX) return null;
  const out = [], seen = new Set();
  for (const x of v) { const c = commandTokenOk(x); if (!c) return null; const k = commandKeyOf(c); if (!seen.has(k)) { seen.add(k); out.push(c); } }
  return out;
}
/** lane vault-standing-request r4 (THE ROOT MODEL — 主开发: «a member's scopes carry THEIR OWN ENDS … never one end per
 *  member»): a vault-use member's `scopes` → its normal list | null. Each scope is a HOST `{host, until?, tool?, source?, at?}`
 *  (a host token as `hosts` takes it; `tool` the CLI a wildcard is scoped to) or a COMMAND `{command: <token>, until?,
 *  source?, at?}` (a token as `commands` takes it) — closed keys, `until` an instant in ms (none = no end), `source` who wrote
 *  that scope ('owner' | 'request' | 'card'), `at` when. ≤ HOSTS_MAX host scopes and ≤ COMMANDS_MAX command scopes, never
 *  none; a host or a command named twice is refused (a scope has ONE end — never two read as one).
 *  r7 (the owner 2026-10-31 «不清楚发往何处的话，就允许我直接给agent … 1个小时授权吧»): a WINDOW `{kind: 'window', until, source?, at?}` —
 *  «this conversation may use this entry in ANY run until `until`» — at most ONE per member; its shape only here (the ONE reader
 *  src/vault-use-grant.js scopesOf drops one with no end: it admits nothing, ever). */
const SCOPE_SOURCES = Object.freeze(['owner', 'request', 'card']);
/** r5730 / r5731 (the owner's yes, r5735 — lane bl-proposals): a channel-api entry's WINDOWS — «this conversation may run calls of
 *  THIS class through THIS account, with no card, until `until`»: `{kind: 'window', cls, until, at?, by?}`, at most ONE a class, for
 *  the classes that never offer «Always» only (an upload, a large body), on a CONVERSATION's own entry only (never a group's or
 *  everyone's), its END REQUIRED. The shape only here; its one writer and reader (the hour's length, the clock): src/channel-api-window.js. */
const API_WINDOW_CLASSES = Object.freeze(['upload', 'large-body']);
function apiWindowsOf(v) {
  if (!Array.isArray(v) || !v.length || v.length > API_WINDOW_CLASSES.length) return null;
  const out = [], seen = new Set();
  for (const w of v) {
    if (!w || typeof w !== 'object' || Array.isArray(w) || w.kind !== 'window' || Object.keys(w).some((k) => !['kind', 'cls', 'until', 'at', 'by'].includes(k))) return null;
    if (!API_WINDOW_CLASSES.includes(w.cls) || seen.has(w.cls)) return null;
    seen.add(w.cls);
    const until = Math.floor(Number(w.until));
    if (w.until == null || !(until > 0) || until > 8.64e15) return null;   // its END is required: a window with none is never written
    const o = { kind: 'window', cls: w.cls, until };
    const at = Math.floor(Number(w.at));
    if (w.at == null || !(at > 0) || at > 8.64e15 || until <= at || until - at > 3600e3) return null;   // r5809: its START required too, and never longer than one hour (whoever wrote it)
    o.at = at;
    if (w.by != null) { if (typeof w.by !== 'string' || !w.by) return null; o.by = w.by.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 64); }
    out.push(o);
  }
  return out;
}
const TOOL_RE = /^[a-z0-9][a-z0-9.+-]{0,39}$/;
function scopeListOf(v) {
  if (!Array.isArray(v) || !v.length || v.length > HOSTS_MAX + COMMANDS_MAX + 1) return null;
  const out = [], hostsSeen = new Set(), cmdsSeen = new Set();
  let winSeen = false;
  for (const s of v) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
    if (s.kind !== undefined) {   // r7: a WINDOW scope (closed keys; one per member)
      if (s.kind !== 'window' || winSeen || Object.keys(s).some((k) => !['kind', 'until', 'source', 'at'].includes(k))) return null;
      winSeen = true;
      const o = { kind: 'window' };
      if (s.until != null) { const n = Math.floor(Number(s.until)); if (!(n > 0) || n > 8.64e15) return null; o.until = n; }
      if (s.source != null) { if (!SCOPE_SOURCES.includes(s.source)) return null; o.source = s.source; }
      if (s.at != null) { const n = Math.floor(Number(s.at)); if (!(n > 0) || n > 8.64e15) return null; o.at = n; }
      out.push(o);
      continue;
    }
    const isHost = s.host !== undefined, isCmd = s.command !== undefined;
    if (isHost === isCmd) return null;
    if (Object.keys(s).some((k) => !(isHost ? ['host', 'until', 'tool', 'source', 'at'] : ['command', 'until', 'source', 'at']).includes(k))) return null;
    const o = {};
    if (isHost) {
      const h = hostTokenOk(String(s.host == null ? '' : s.host).trim().toLowerCase());
      if (!h || hostsSeen.has(h)) return null;
      hostsSeen.add(h); o.host = h;
      if (s.tool != null) { const t = String(s.tool).toLowerCase(); if (!TOOL_RE.test(t) || h === '@entry') return null; o.tool = t; }
    } else {
      const c = commandTokenOk(s.command);
      if (!c) return null;
      const k = commandKeyOf(c);
      if (cmdsSeen.has(k)) return null;
      cmdsSeen.add(k); o.command = c;
    }
    if (s.until != null) { const n = Math.floor(Number(s.until)); if (!(n > 0) || n > 8.64e15) return null; o.until = n; }
    if (s.source != null) { if (!SCOPE_SOURCES.includes(s.source)) return null; o.source = s.source; }
    if (s.at != null) { const n = Math.floor(Number(s.at)); if (!(n > 0) || n > 8.64e15) return null; o.at = n; }
    out.push(o);
  }
  if (hostsSeen.size > HOSTS_MAX || cmdsSeen.size > COMMANDS_MAX) return null;
  return out;
}
/** A `hosts` value → its normal list (lower-cased, a trailing dot and IPv6 brackets dropped, deduplicated, ≤ HOSTS_MAX) |
 *  null when it is not a non-empty list of host tokens (the entry is then refused at a write, dropped at a read). */
function hostListOf(v) {
  if (!Array.isArray(v) || !v.length || v.length > HOSTS_MAX) return null;
  const out = [];
  for (const x of v) {
    const h = String(x == null ? '' : x).trim().toLowerCase();
    const n = hostTokenOk(h);
    if (n === null) return null;
    if (n && !out.includes(n)) out.push(n);
  }
  return out.length ? out : null;
}

// ── principals ──────────────────────────────────────────────────────────────
/** A principal's identity — `everyone` | `group:<id>` | `conversation:<key>` | `peer:<link>:everyone` | `peer:<link>:conversation:<key>`
 *  (the dedup unit, the audit's word). */
function principalKey(p) {
  if (!p || typeof p !== 'object') return null;
  if (p.kind === 'everyone') return 'everyone';
  if (p.kind === 'peer') return p.of === 'conversation' ? `peer:${p.peer}:conversation:${p.key}` : `peer:${p.peer}:everyone`;   // row B-98ea
  if (p.kind === 'group') return `group:${p.id}`;
  if (p.kind === 'conversation') return `conversation:${p.key}`;
  if (p.kind === 'post') return `post:${p.team}`;
  if (p.kind === 'member') return `member:${p.team} ${p.key} ${p.from}`;   // (no name of these holds a space)
  return null;
}
/** the place in a team that an entry of a row as it holds today stands for (row B-5418, src/grant-held.js `worked`), bare; the very same entry where it stands by its own name. For what is counted and told by who it was given to */
function placeOf(e) { const w = e && e.worked; return w && w.team && e.kind === 'conversation' ? (w.post ? { kind: 'post', team: w.team } : { kind: 'member', team: w.team, key: e.key, from: w.from }) : e; }
/** The bare principal (kind + id/key), or null when it is not one. */
function bareOf(p) {
  if (!p || typeof p !== 'object') return null;
  if (p.kind === 'everyone') return { kind: 'everyone' };
  if (p.kind === 'group') { const id = str(p.id); return GROUP_ID_RE.test(id) ? { kind: 'group', id } : null; }
  if (p.kind === 'conversation') { const key = str(p.key); return CONVERSATION_KEY_RE.test(key) ? { kind: 'conversation', key } : null; }
  if (p.kind === 'peer') {   // row B-98ea: a linked VibeSpace's conversations — all of them, or one by the key that instance states
    const peer = str(p.peer);
    if (!PEER_LINK_RE.test(peer) || !PEER_OF.includes(p.of)) return null;
    if (p.of === 'everyone') return { kind: 'peer', peer, of: 'everyone' };
    const key = str(p.key); return CONVERSATION_KEY_RE.test(key) ? { kind: 'peer', peer, of: 'conversation', key } : null;
  }
  if (ofTeam(p)) {
    const team = str(p.team); if (!GROUP_ID_RE.test(team)) return null; if (p.kind === 'post') return { kind: 'post', team };
    const key = str(p.key), from = str(p.from); return CONVERSATION_KEY_RE.test(key) && CONVERSATION_KEY_RE.test(from) && key !== from ? { kind: 'member', team, key, from } : null;
  }
  return null;
}
/** A `to` entry as stored for `door`: the bare principal + its annotations (`name`, `at`, `by`, the door's own
 *  fields). `strict` (the write) ⇒ a bad annotation value refuses the entry (null); the read drops the ENTRY too (an
 *  entry whose setting cannot be read is never read as some other setting — it narrows). */
function normEntry(e, door) {
  const b = bareOf(e);
  if (!b) return null;
  if (b.kind === 'peer' && door !== 'browser-profile') return null;   // row B-98ea: a linked VibeSpace is read on the browser-profile door only — any other door drops it (narrowing)
  if (ofTeam(b) && !TEAM_DOORS.includes(door)) return null;
  if (ofTeam(b) && door === 'channel-api' && (e.tier === 'write-all' || e.windows !== undefined)) return null;   // «Full trust» and an hour's leave are given to one conversation by its name, never to a place
  const out = { ...b };
  const name = cleanName(e.name);
  if (name && b.kind !== 'everyone') out.name = name;
  // lane lg-group-parents (rule ②): «仅本组» — a group entry that reaches its own members only, never its child groups'. Any
  // other value, or the flag on an entry that is not a group, cannot be read: refused at the write, the entry dropped at the
  // read (narrowing — never read as «含子组»); `false` is the default and is not stored
  if (e.only !== undefined && e.only !== null && e.only !== false) {
    if (e.only !== true || b.kind !== 'group' || door === 'group-visibility') return null;   // rule ④: the visibility door never inherits — a flag there would draw «仅本组» on nothing
    out.only = true;
  }
  // «ONLY THIS ONE»: whom the person named, or whoever leads, may use it and may not share it in the team (src/grant-held.js). As above: what cannot be read is no entry, and `false` is not stored
  if (e.keeps !== undefined && e.keeps !== null && e.keeps !== false) { if (e.keeps !== true || !['conversation', 'post'].includes(b.kind) || !TEAM_DOORS.includes(door)) return null; out.keeps = true; }
  if (Number.isFinite(Number(e.at)) && e.at !== null && e.at !== undefined && e.at !== '') out.at = Number(e.at);
  if (typeof e.by === 'string' && e.by) out.by = e.by.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 64);
  const fields = ENTRY_FIELDS[door] || {};
  for (const [f, allowed] of Object.entries(fields)) {
    if (e[f] === undefined || e[f] === null) continue;
    if (allowed === 'count') { const n = Math.floor(Number(e[f])); if (!(n > 0) || n > 100000) return null; out[f] = n; continue; }
    if (allowed === 'jobs') { const v = e[f]; if (!Array.isArray(v) || !v.length || v.length > JOBS_MAX || !v.every((x) => JOB_ID_RE.test(String(x)))) return null; out[f] = [...new Set(v.map(String))]; continue; }   // lane vault-job-road
    if (allowed === 'hosts') { const h = hostListOf(e[f]); if (!h) return null; out[f] = h; continue; }   // lane vault-use-grants
    if (allowed === 'commands') { const c = commandListOf(e[f]); if (!c) return null; out[f] = c; continue; }   // lane vault-standing-request
    if (allowed === 'scopes') { const s = scopeListOf(e[f]); if (!s) return null; out[f] = s; continue; }   // lane vault-standing-request r4: per-scope ends
    if (allowed === 'apiwindows') { if (b.kind !== 'conversation') return null; const w = apiWindowsOf(e[f]); if (!w) return null; out[f] = w; continue; }   // r5730 / r5731: a conversation's own hour windows
    if (allowed === 'tool') { const t = String(e[f]).toLowerCase(); if (!/^[a-z0-9][a-z0-9.+-]{0,39}$/.test(t)) return null; out[f] = t; continue; }   // lane vault-use-grants round 3: the CLI a wildcard default is granted to
    if (allowed === 'toolmap') { const v = e[f]; if (!v || typeof v !== 'object' || Array.isArray(v)) return null; const keys = Object.keys(v); if (keys.length > HOSTS_MAX) return null; const m = {}; for (const k of keys) { const hk = hostTokenOk(String(k).trim().toLowerCase()); const tv = String(v[k]).toLowerCase(); if (hk === null || hk === '@entry' || !/^[a-z0-9][a-z0-9.+-]{0,39}$/.test(tv)) return null; m[hk] = tv; } if (Object.keys(m).length) out[f] = m; continue; }   // lane vault-use-grants round 4 item 3: host → the CLI that minted its wildcard grant
    if (allowed === 'mac') { if (!/^[0-9a-f]{64}$/.test(String(e[f]))) return null; out[f] = String(e[f]); continue; }   // lane vault-use-grants round 3: the vault's HMAC over the canonical member
    if (allowed === 'time') { const n = Math.floor(Number(e[f])); if (!(n > 0) || n > 8.64e15) return null; out[f] = n; continue; }
    if (allowed === 'jobtimes') {   // stage L3's F1: { <job id>: <instant in ms> } — a job id each key, at most JOBS_MAX
      const v = e[f]; if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
      const keys = Object.keys(v); if (keys.length > JOBS_MAX) return null;
      const m = {}; for (const k of keys) { const n = Math.floor(Number(v[k])); if (!JOB_ID_RE.test(k) || !(n > 0) || n > 8.64e15) return null; m[k] = n; }
      out[f] = m; continue;
    }
    if (allowed === 'natural') { const n = Number(e[f]); if (!Number.isInteger(n) || n < 0 || n > 100000) return null; out[f] = n; continue; }   // lane lg-group-parents B-526c: a count that may be 0 (a wake's daily cap)
    if (allowed === 'flag') { if (e[f] === false) continue; if (e[f] !== true) return null; out[f] = true; continue; }   // B-526c: stored only when true
    if (allowed === 'text') { if (!textOk(e[f])) return null; out[f] = e[f]; continue; }   // B-526c: a filter id, an agent's `via`
    if (allowed === 'blob') { const b = blobOf(e[f]); if (!b) return null; out[f] = b; continue; }   // B-526c: an inline filter's body
    if (!allowed.includes(e[f])) return null;
    out[f] = e[f];
  }
  // lane vault-standing-request r4: a vault-use member is ONE shape — `scopes` (each its own end), or the one-end fields it
  // replaces. Both at once is refused at a write and dropped at a read (never one read as the other: narrowing, never wider)
  if (ofTeam(b) && door === 'vault-use' && (out.scopes || []).some((s) => s.kind === 'window')) return null;   // (row B-5418: an hour in which any run goes is one conversation's, never a place's)
  if (door === 'vault-use' && out.scopes && ['hosts', 'commands', 'until', 'tool', 'toolFor', 'source'].some((f) => out[f] !== undefined)) return null;
  // stage L3's F1: a vault-job member's `since` names only the jobs it approves (a time of a job it no longer names is dropped)
  if (door === 'vault-job' && out.since) { for (const k of Object.keys(out.since)) if (!(out.jobs || []).includes(k)) delete out.since[k]; if (!Object.keys(out.since).length) delete out.since; }
  if (b.kind === 'conversation') Object.assign(out, lookedOf(e));   // row B-2484 (the last field, as marksAfter puts it)
  if (e.worked) out.worked = e.worked;
  return out;
}
/** A ROW THAT WAS WORKED OUT IS NEVER WRITTEN (主开发 r18278 (4)): src/grant-held.js answers who may use a thing today, with the leader and whoever got a share as if they were named. Written back, a share would be the person's own grant, for good.
 *  So every entry of such a row carries `worked`, and the one writer refuses it by that word. A writer and a page ask for the row AS STORED */
const WORKED_WORDS = 'that is the list as it holds today, worked out of who leads a team and who shares with whom: a list is written as it is stored, so nothing was written';
/** row B-2484: WHAT VIBESPACE ADDED TO A LIST BY ITSELF IS KNOWN BY A MARK, which names the program whose conversation it is (`claude`, `codex`): whether that one is still there is asked of that program's own files, where they can say it. `along: '<program>'` = a
 *  conversation of this machine that is left out beside the one it comes from (leaveOutAlong, below), in `except` and in a channel's `blocks`; in `to` it is the giver's word, `by: 'start:<program>'`: ticked at a start (row B-604a; the bare
 *  `by: 'start'` names no program, and nothing takes that entry). `looked` = when the first look found that conversation gone for good (afterLook). An entry without the mark is a person's, and so is every one from before this row.
 *  A release that does not know the mark reads the entry as what it is, and drops `along` and `looked` with its next write; the giver's word in `to` it keeps, whoever writes that list (`asSaved`, below): a person's from then on */
const lookedOf = (e) => { const n = Math.floor(Number(e.looked)); return n > 0 && n <= 8.64e15 ? { looked: n } : {}; };
const programOf = (w) => (typeof w === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(w) ? w : '');
const alongOf = (e) => (programOf(e.along) ? { along: e.along, ...lookedOf(e) } : {});
const STARTED = 'start', startedBy = (program) => (programOf(program) ? `${STARTED}:${program}` : STARTED), ofStart = (by) => by === STARTED || !!startOf(by), startOf = (by) => (typeof by === 'string' && by.startsWith(STARTED + ':') ? programOf(by.slice(STARTED.length + 1)) : '');
/** …no body of a write names a mark (validateWrite): one that asks for it is read without it */
const unmarked = ({ along, looked, ...e }) => e;
/** …and WHAT A WRITE LEAVES OF THE MARKS of the row it writes over: `was` = the row as it stands, `next` = the valid one that takes its place. A PERSON'S SAVE of a list ends every mark in it: whoever it names there, a person named. Any other
 *  writer's keeps the mark of each entry that stays → `next`, or it with the marks (`by`: the person's word for an entry that a start gave) */
function marksAfter(was, next, { person = false, by = 'user' } = {}) {
  if (person) return next.to.some((e) => ofStart(e.by)) ? { ...next, to: next.to.map((e) => (ofStart(e.by) ? { ...e, by } : e)) } : next;
  if (!was) return next;
  const mark = (list, had, of, take) => { const all = (Array.isArray(had) ? had : []).filter(Boolean), m = new Map(all.filter((e) => e.along || e.looked).map((e) => [of(e), take(e)])); for (const e of m.size ? all : []) if (!e.along && !e.looked) m.delete(of(e)); return m.size && list ? list.map((e) => (m.has(of(e)) ? { ...e, ...m.get(of(e)) } : e)) : list; };
  const blocks = mark(next.blocks, was.blocks, (b) => b.key, alongOf);
  return { ...next, to: mark(next.to, was.to, principalKey, lookedOf), except: mark(next.except, was.except, principalKey, alongOf), ...(blocks ? { blocks } : {}) };
}
/** …A ROW AS ITS FILE IS READ: what a person wrote last names persons. Here a Save ends the marks (above), so a start's word in such a row is one that a release from before the mark left on what was saved there */
const asSaved = (row) => (/^user\b/.test(str(row.by)) ? marksAfter(null, row, { person: true, by: row.by }) : row);
/** …and where ONE LIST NAMES A CONVERSATION TWICE, once by the hub and once by a person, the person's word stands: `n` = the later of the two, `list` = what was read so far */
function personsWord(list, n) {
  if (n.along || ofStart(n.by)) return;
  const k = principalKey(n), i = list.findIndex((e) => principalKey(e) === k), e = list[i];
  if (!e || !(e.along || ofStart(e.by))) return;
  const { along, looked, by, ...rest } = e; list[i] = { ...rest, ...(n.by ? { by: n.by } : {}) };
}
/** An `except` entry: a conversation or a Task Group — never everyone, never annotated beyond a display name and the mark above (a group
 *  exception always covers its child groups, rule ③: an `only` flag here is never read — validateWrite refuses it). */
function normExcept(e) {
  const b = bareOf(e);
  if (!b || b.kind === 'everyone' || ofTeam(b) || (b.kind === 'peer' && b.of !== 'conversation')) return null;   // row B-98ea unit 3: a linked VibeSpace is left out ONE conversation at a time; any other peer exception cannot be read — the row is voided (fail closed; a release before unit 3 voids every peer exception the same way)
  const name = cleanName(e && e.name);
  return { ...b, ...(name ? { name } : {}), ...(b.kind === 'conversation' ? alongOf(e) : {}), ...(e.worked ? { worked: e.worked } : {}) };
}

/** lane lg-group-parents (the U1 read, 3): the same group named twice, once «仅本组» and once not — the union is the WIDER one
 *  (rows and entries add; no order decides): the kept entry loses its `only`. */
function widerOf(list, n) {
  const k = list.find((x) => principalKey(x) === principalKey(n));
  for (const f of ['only', 'keeps']) if (k && k[f] && !n[f]) delete k[f];
}

// ── the row ─────────────────────────────────────────────────────────────────
/** A stored row read back → `{ok:true, row}` | `{ok:false, code:'unknown_shape', why}`. Malformed `to` entries are
 *  DROPPED (narrowing); one malformed `except` entry voids the row (widening is never a guess). */
function normRow(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return { ok: false, code: 'unknown_shape', why: 'not a row' };
  if (r.owed) return { ok: false, code: 'unknown_shape', why: str(r.owed).slice(0, 300) };   // r12339: a store whose own boot step is owed — refused by its words, never judged as a grant
  if (!DOORS.includes(r.door)) return { ok: false, code: 'unknown_shape', why: `a door this release cannot judge (${str(r.door).slice(0, 40)})` };
  const resource = str(r.resource);
  if (!RESOURCE_RE.test(resource)) return { ok: false, code: 'unknown_shape', why: 'no resource' };
  if (!resourceShapeOk(r.door, resource)) return { ok: false, code: 'unknown_shape', why: `a ${r.door} resource of another shape` };   // lane browser-login
  if (r.to !== undefined && !Array.isArray(r.to)) return { ok: false, code: 'unknown_shape', why: '`to` is not a list' };
  if (r.except !== undefined && !Array.isArray(r.except)) return { ok: false, code: 'unknown_shape', why: '`except` is not a list' };
  const to = [], seen = new Set();
  for (const e of r.to || []) {
    const n = normEntry(e, r.door);
    if (n && seen.has(principalKey(n))) { widerOf(to, n); personsWord(to, n); continue; }
    if (!n) continue;
    seen.add(principalKey(n)); to.push(n);
    if (to.length >= LIST_MAX) break;
  }
  const except = [], seenX = new Set();
  for (const e of r.except || []) {
    const n = normExcept(e);
    if (!n) return { ok: false, code: 'unknown_shape', why: 'an exception this release cannot read — the whole grant is refused rather than read wider' };
    if (seenX.has(principalKey(n))) { personsWord(except, n); continue; }
    seenX.add(principalKey(n)); except.push(n);
  }
  if (except.length > LIST_MAX) return { ok: false, code: 'unknown_shape', why: 'too many exceptions' };
  const row = { door: r.door, resource, to, except };
  if (Number.isFinite(Number(r.at)) && r.at !== null && r.at !== undefined) row.at = Number(r.at);
  if (typeof r.by === 'string' && r.by) row.by = r.by.slice(0, 64);
  if (r.worked) row.worked = true;
  Object.assign(row, rowFieldsOf(r.door, resource, r).fields);   // lane lg-group-parents B-526c: what the row carries (a field it cannot read is dropped — the lists still read)
  return { ok: true, row };
}

/**
 * row B-98ea r7017 (lane lg-vault-file): THE ONE peer entry a write stores — on the browser-profile door, «all conversations of a link»
 * `{kind:'peer', peer, of:'everyone'}` (with the annotations any entry carries), and since unit 3 (主开发 r11081) ONE conversation of it
 * `{kind:'peer', peer, of:'conversation', key}` in `to` and in `except` (never a `webui:` key), for a well-formed link id that STANDS. Whether a link
 * stands is not this model's to know: the store's one writer is handed the standing link ids (`standingLinks`, an Array or a Set;
 * absent or any other shape ⇒ none stands) by the link's engine. → the refusal's words | null (admitted). Every other peer entry is
 * refused by name here (`except: true` — an exception names one conversation, never all of a link).
 */
function peerWriteRefused(e, door, standingLinks, { except = false } = {}) {
  if (door !== 'browser-profile') return `a linked VibeSpace (peer) entry is written on the browser-profile door only, never on ${door} — nothing was written`;
  const peer = str(e.peer);
  if (!PEER_LINK_RE.test(peer)) return `${JSON.stringify(peer.slice(0, 40))} is not a link id (pl- and 8 hex digits) — nothing was written`;
  if (e.of === 'conversation') {   // row B-98ea unit 3 (主开发 r11081): ONE conversation of a link, by the key that instance states
    const key = str(e.key);
    if (!CONVERSATION_KEY_RE.test(key)) return `${JSON.stringify(key.slice(0, 40))} is not a conversation key — nothing was written`;
    if (key.startsWith('webui:')) return 'that conversation of the linked VibeSpace has no lasting id there yet (its key changes at its next answer) — it can be named once it asks again; nothing was written';
  } else if (except) return 'a linked VibeSpace is left out one conversation at a time (of conversation, with its key) — nothing was written';
  else if (e.key !== undefined && e.key !== null) return 'all conversations of a linked VibeSpace (of everyone) carry no key — nothing was written';
  else if (e.of !== 'everyone') return `a linked VibeSpace entry is all of its conversations (of everyone) or one of them (of conversation), never ${JSON.stringify(str(e.of).slice(0, 40))} — nothing was written`;
  const stands = standingLinks instanceof Set ? standingLinks.has(peer) : Array.isArray(standingLinks) ? standingLinks.includes(peer) : false;
  return stands ? null : `the linked VibeSpace ${peer} is not linked now — nothing was written`;
}
/**
 * THE WRITE'S VERDICT (the ONE writer, src/server/grants-store.js `set`, asks it) — strict where the read is
 * tolerant: every entry must be one (`bad_principal` / `bad_except` by name, never dropped quietly), at most LIST_MAX
 * each (`too_many`), a principal both given and excepted is a contradiction (`except_conflicts` — the picker greys a
 * member with its own row «有自己的授权»). → `{ok:true, row}` | `{ok:false, code, error}`.
 * row B-98ea r7017: `standingLinks` (the second options object — the link ids that STAND now, an Array or a Set) is what the store's one
 * writer is handed by the link's engine; absent ⇒ no link stands, so every peer entry is refused (peerWriteRefused).
 */
function validateWrite(door, resource, { to = [], except = [], rule = undefined, blocks = undefined, cleared = undefined } = {}, { at = null, by = null, standingLinks = null } = {}) {   // lane lg-group-parents B-526c: + what a channel row carries
  const no = (code, error) => ({ ok: false, code, error });
  if (!DOORS.includes(door)) return no('unknown_door', `no door "${str(door).slice(0, 40)}" — one of ${DOORS.join(', ')}`);
  if (!RESOURCE_RE.test(str(resource))) return no('bad_resource', 'a resource is a non-empty id (≤ 400 characters, no control characters)');
  if (!resourceShapeOk(door, resource)) return no('bad_resource', `a ${door} resource is ${door === 'browser-login' ? '<origin>#<user>, <origin>#* or *' : door === 'vault-use' || door === 'vault-job' ? 'a vault entry id <store>:<entry>#<field>' : 'of its own shape'}`);   // lane browser-login
  if (!Array.isArray(to)) return no('bad_row', '`to` must be a list');
  if (!Array.isArray(except)) return no('bad_row', '`except` must be a list');
  if (to.length > LIST_MAX || except.length > LIST_MAX) return no('too_many', `at most ${LIST_MAX} entries in "to" and in "except"`);
  if ([...to, ...except].some((e) => e && e.worked)) return no('worked_out', WORKED_WORDS);
  const outTo = [], seen = new Set();
  for (const e of to) {
    if (e && typeof e === 'object' && e.kind === 'peer') { const why = peerWriteRefused(e, door, standingLinks); if (why) return no('bad_principal', why); }   // row B-98ea r7017: ONE peer form, ONE door, a link that stands
    const n = normEntry(e, door);
    if (!n) return no('bad_principal', `${JSON.stringify(e).slice(0, 80)} is not one of: everyone, a Task Group {kind:'group', id}, a conversation {kind:'conversation', key}${ENTRY_FIELDS[door] ? ` (with ${Object.keys(ENTRY_FIELDS[door]).join(' / ')} as this door allows)` : ''}`);
    if (seen.has(principalKey(n))) { widerOf(outTo, n); continue; }
    seen.add(principalKey(n)); outTo.push(unmarked(n));
  }
  const outX = [], seenX = new Set();
  for (const e of except) {
    if (e && typeof e === 'object' && e.kind === 'peer') { const why = peerWriteRefused(e, door, standingLinks, { except: true }); if (why) return no('bad_except', why); }   // row B-98ea unit 3: a linked conversation left out — ONE door, a link that stands
    const n = normExcept(e);
    if (!n) return no('bad_except', `${JSON.stringify(e).slice(0, 80)} cannot be an exception — an exception names a conversation or a Task Group`);
    if (e && e.only !== undefined && e.only !== null && e.only !== false) return no('bad_except', `${principalKey(n)} cannot be left out for itself only — an exception always covers the group's child groups too`);   // lane lg-group-parents (rule ③)
    if (seenX.has(principalKey(n))) continue;
    if (seen.has(principalKey(n))) return no('except_conflicts', `${principalKey(n)} is both given and excepted — a member with its own grant here cannot also be left out of it`);
    seenX.add(principalKey(n)); outX.push(unmarked(n));
  }
  const rf = rowFieldsOf(door, resource, { rule, blocks, cleared });
  if (rf.fields.blocks) rf.fields.blocks = rf.fields.blocks.map(unmarked);
  if (rf.bad) return no('bad_row', rf.bad === 'cleared' ? 'a cleared mark is a time on a channel-watch row' : rf.bad === 'rule' ? 'a rule\'s carried record is `{adapterId, pattern}` on a rule:<id> row of channel-reach / channel-watch (the pattern an object of at most ' + BLOB_MAX + ' bytes)' : 'blocks are a list of `{key}` (agent:<id> / group:<id>) on a channel-watch row');   // lane lg-group-parents B-526c
  const row = { door, resource: str(resource), to: outTo, except: outX, ...rf.fields };
  if (Number.isFinite(Number(at)) && at !== null) row.at = Number(at);
  if (typeof by === 'string' && by) row.by = by.slice(0, 64);
  return { ok: true, row };
}
/**
 * «除了» LEAVES BY NAME ONLY (lane held-except-doors, 2026-10-31 — the vault-standing-request r11 acceptance (d): every grant
 * dialog but one saved `except: []` whenever its «除了» row was not offered, so a grant the owner narrowed to «everyone
 * except Cee» became «everyone» the next time the dialog was saved for another reason). A write keeps every exception the
 * stored row `was` holds unless it NAMES it in `removeExcept` (principal keys, or entries — what the page SAID it takes
 * away: «Cee will no longer be excluded»). → the first exception left out unnamed (its principal key) | null. The ONE
 * writer refuses such a write `except_unnamed` (EXCEPT_UNNAMED_WORDS), nothing written; its explicit `remove` (a resource
 * that is gone) is the one road that names the whole row.
 */
function exceptUnnamed(was, except, removeExcept) {
  const keyOf = (x) => (x && typeof x === 'object' ? principalKey(x) : typeof x === 'string' && x ? x : null);
  const next = new Set((Array.isArray(except) ? except : []).map(keyOf).filter(Boolean));
  const named = new Set((Array.isArray(removeExcept) ? removeExcept : []).map(keyOf).filter(Boolean));
  for (const x of was && Array.isArray(was.except) ? was.except : []) { const k = keyOf(x); if (k && !next.has(k) && !named.has(k)) return k; }
  return null;
}
const EXCEPT_UNNAMED_WORDS = 'this Save leaves out a conversation or Task Group you excluded (除了) without naming it — nothing was written; open the dialog again to see who is left out';
/** A PLACE IN A TEAM LEAVES A ROW BY ITS NAME ONLY (row B-5418): whoever writes a list that names none of those the stored row has (a page that does not draw them, a door that maps the row into its own words) keeps them. `named` = the
 *  principal keys this write takes away. SO DOES A LIST THAT IS EMPTIED: who has the thing through a team stands beside it with a press of its own (src/lib/team-places.js); a page whose word is «Nobody» names them.
 *  `named: true`: THE THING ITSELF IS GONE (a machine, an account, a rule, a key's grant, an entry): its row goes with everybody in it, for whatever has that name next starts with nobody. A row of a KEY is its receiver's: where
 *  only shares are left in it whoever passed it on has it no more, and they go too. → the list to store, the very same where nothing is carried */
function placesCarried(was, to, named = [], door = '') {
  if (named === true || !Array.isArray(to)) return to;
  const held = was && Array.isArray(was.to) && Array.isArray(to) ? was.to.filter(ofTeam) : [], said = new Set([...to.filter((e) => e && typeof e === 'object').map(principalKey), ...(Array.isArray(named) ? named.map(String) : [])]), kept = held.filter((e) => !said.has(principalKey(e)));
  const all = kept.length ? [...to, ...kept] : to;
  return door === 'automation-key-use' && all.length && all.every((e) => e && e.kind === 'member') ? [] : all;
}
/**
 * «仅本组» LEAVES BY NAME ONLY (lane lg-group-parents — the U1 read, MAJOR 2: a dialog or a verb that never knew the flag would
 * re-save a «仅本组» entry as «含子组», WIDER, with no word). The ONE writer asks this before it validates: a group entry the
 * stored row `was` marks `only: true`, written again with NO `only` at all, KEEPS it (carried); only an explicit `only: false`
 * widens it. An entry carrying the vault's mark (`mac` — its canon covers the flag) cannot be carried here: → `{refused: key}`
 * (the door that marks it must say the flag itself). → `{to}` (the same list when nothing is carried) | `{refused}`.
 */
function onlyCarried(was, to) {
  const held = new Map((was && Array.isArray(was.to) ? was.to : []).filter((e) => e && ((e.kind === 'group' && e.only === true) || e.keeps === true)).map((e) => [principalKey(e), e.keeps === true ? 'keeps' : 'only']));   // («only this one», `keeps`: the same law)
  if (!held.size || !Array.isArray(to)) return { to };
  let moved = false;
  const out = [];
  for (const e of to) {
    const f = e && typeof e === 'object' ? held.get(principalKey(e)) : null;
    if (f && (e[f] === undefined || e[f] === null)) {   // the U1 verdict: `null` is as silent as absent (the tree's `x || null` spelling) — only `false` widens
      if (e.mac !== undefined) return { refused: principalKey(e) };
      out.push({ ...e, [f]: true }); moved = true;
    } else out.push(e);
  }
  return { to: moved ? out : to };
}
const ONLY_UNNAMED_WORDS = 'this Save would let the child groups of a Task Group marked «only this group» in — nothing was written; open the dialog again and say it with the switch';

// ── an archived Task Group in a caller's lists ───────────────────────────────
/** row B-96a4 (主开发 r15950 / r15955, lane bl-fleet). The two lists of a caller's groups (its own, and the ones above) hold living groups as
 *  their ids. A group that ONLY LEAVES OUT stands there as a mark: its id, a sign no id may hold, and a word:
 *    out      the caller is of this archived group, or the group stands above one, and no living group of the caller reaches it
 *    reading  whether the caller is of this group, archived or living, is not known yet (its folder is still being read, or sits on a mount that
 *             does not answer): a row that leaves out THIS group is refused `groups_unreadable`; every other row is judged as if the mark were not there
 *    not:…    NOT FOR THIS ONE (row B-5418, 主开发 r18278, lane bl-design): the caller is of a team, and whoever leads it has said that this one thing is not for it. It stands BESIDE the group, which is living, in both
 *             lists: at the team and at each group above it that the caller reaches by the team alone. A row of that thing gives it nothing by that group; every other row is judged as if the mark were not there, and
 *             an exception over the group covers it still. What the person gave the caller by its own name stands, and so does what everybody has
 *  A word this release does not know is undecided too (`reading`), never «no group».
 *  THE SIGN AND THE WORDS STAND IN THIS FILE ALONE. The verdict takes a marked list as it is; every other reader of such a list (who shares a
 *  group, a list for a page or for an agent, a count) asks `livingOf`: a mark is no group there. */
const MARK_SIGN = '#';
const markOut = (id) => `${id}${MARK_SIGN}out`;
const markReading = (id) => `${id}${MARK_SIGN}reading`;
/** ONE THING, as a person knows it: a channel's own list, the owner's lines and an approved request of it are one, and so is who is told of it */
const thingOf = (door, resource) => { const d = door === 'channel-watch' ? 'channel-reach' : str(door); return `${d}:${d === 'channel-reach' ? str(resource).replace(/#(?:request|user)$/, '') : str(resource)}`; };
const NOT_WORD = `${MARK_SIGN}not:`, ALL_THINGS = '*';
/** `x` = { door, resource } · the thing as splitGroups answered it · null: every thing there is (a row of the team's record that nobody here can read) */
const markNot = (id, x) => `${id}${NOT_WORD}${x === null ? ALL_THINGS : typeof x === 'string' ? x : thingOf(x.door, x.resource)}`;
/** WHAT ONE CHANNEL IS, for such a mark: the conversation and the account it is of. Kept from the account, a member is kept from every chat of it; kept from one chat, it has the others. A rule is a way to give many chats and no thing: none is kept by it */
const channelThings = ({ key = '', adapterId = '' } = {}) => [...(key ? [`conversation:${key}`] : []), ...(adapterId ? [`account:${adapterId}`] : [])].map((resource) => ({ door: 'channel-reach', resource }));
/** may this be a Task Group's id at all? One that holds the sign would be read as a mark */
const holdsMark = (id) => str(id).includes(MARK_SIGN);
/** a list as it was handed out → `{living, out, reading}`, ids alone, in their order, and `not`: [{ id, thing }] (a list that is none → all empty) */
function splitGroups(list) {
  const living = [], out = [], reading = [], not = [];
  for (const g of Array.isArray(list) ? list : []) {
    if (g === undefined || g === null || g === '') continue;
    const s = String(g), at = s.indexOf(MARK_SIGN);
    if (at < 0) living.push(s);
    else if (at > 0 && s.startsWith(NOT_WORD, at)) not.push({ id: s.slice(0, at), thing: s.slice(at + NOT_WORD.length) });
    else if (at > 0) (s === markOut(s.slice(0, at)) ? out : reading).push(s.slice(0, at));
  }
  return { living, out, reading, not };
}
const notAgain = (g) => g.not.map((x) => markNot(x.id, x.thing));
/** a caller's list, as one thing finds it: a group whose lead keeps that thing from it gives nothing and still leaves out, just as an archived one does. For a judge whose rows do not say which thing they are asked for */
const groupsAt = (list, things) => { const g = splitGroups(list); if (!g.not.length) return list; const its = new Set(things.map((x) => thingOf(x.door, x.resource))), kept = new Set(g.not.filter((x) => x.thing === ALL_THINGS || its.has(x.thing)).map((x) => x.id)); return !kept.size ? list : [...g.living.filter((id) => !kept.has(id)), ...[...kept].map(markOut), ...g.out.map(markOut), ...g.reading.map(markReading)]; };
/** is this one thing kept from whoever these lists are of (by any team)? `things`: the thing itself, and the wider ones it is part of */
const notForThis = (facts, things) => { const F = facts && facts[PREPARED] ? facts : factsOf(facts); return F.nots.has(ALL_THINGS) || things.some((x) => F.nots.has(thingOf(x.door, x.resource))); };
const livingOf = (list) => splitGroups(list).living;
/** every group, of its own and above, whose exception leaves the caller out: living and archived (one still being read is not known yet) */
const leaversOf = (own, above = []) => [...new Set([own, above].flatMap((l) => { const g = splitGroups(l); return [...g.living, ...g.out]; }))];
/** does the list wait on a group's folder? Whoever HOLDS a thing (an open exit, a window, a browser, a message owed) keeps it on `groups_unreadable`
 *  while this says so, as on a membership still being read, and is judged again when the read lands */
const stillReading = (list) => splitGroups(list).reading.length > 0;
/** the list without what is still being read. A refusal that stands over it too does not wait on any folder: it is the row's own answer, and is said as such */
const settledOf = (list) => { const g = splitGroups(list); return [...g.living, ...g.out.map(markOut), ...notAgain(g)]; };
/** HOW A READ STILL TO COME MAY END, for a caller's own list and the one above: a thing that is refused now waits for that read only where one of these
 *  would let it through. `gives(id)` / `leavesOut(id)` = does some row give to that group / leave it out (null = it may). To be of a group no row gives to
 *  opens nothing: the caller is taken as not of it. One that a row gives to and none leaves out can only open: it is taken as of it, always. One of both is
 *  asked both ways, with every mix of the others. NEVER WHO IS LET IN NOW: a mark gives nothing. A group and the one above it are asked apart, though they
 *  are read together: a thing may be kept for an end that cannot come, and is judged when the read lands.
 *  → [{ own, above }], each a list without a word «still being read»; null = more than READ_ENDS_MAX ends: nothing can be said, so it waits */
const READ_ENDS_MAX = 8;
function readEnds(own, above, { gives = null, leavesOut = null } = {}) {
  const a = splitGroups(own), b = splitGroups(above), none = [settledOf(own), settledOf(above)];
  const ids = [...new Set([...a.reading, ...b.reading])].filter((id) => !gives || gives(id)), both = ids.filter((id) => !leavesOut || leavesOut(id));
  if (2 ** both.length > READ_ENDS_MAX) return null;
  const asOf = (not) => { const of = ids.filter((id) => !not.includes(id)); return { own: [...none[0], ...a.reading.filter((id) => of.includes(id))], above: [...none[1], ...b.reading.filter((id) => of.includes(id))] }; };
  return Array.from({ length: 2 ** both.length }, (_, mix) => asOf(both.filter((_id, i) => mix & (1 << i))));
}
/** A LIST OF OWN TASK GROUPS TAKEN EARLIER (a proposal, a stash, an ask, an «always allow», a create's picks), AS THE STORE DECIDES EACH ID NOW.
 *  `read` = the store's one reader (tasks.grantGroupsOf): a living group stands plain, an archived one marked, a gone one is dropped, and the road
 *  above is walked again. The road recorded beside the list is never used: a mark on it could come back as a membership. A read that throws is
 *  UNREADABLE, never «in no group». No reader handed = a stand-in: the list as recorded. `who` = the conversation the list is of (its key or its own
 *  id): an id written down as «still being read» is decided by what the store knows of that conversation, not only of the group.
 *  → { ids, inherited, unreadable } (+ `again: true`: what is still being read here is asked anew at the next judgment, so that one may know more) */
function groupsAsNow(read, ids, inherited = [], who = null) {
  const own = (Array.isArray(ids) ? ids : []).map(String);
  if (typeof read !== 'function') return { ids: own, inherited: Array.isArray(inherited) ? inherited.map(String) : [], unreadable: !Array.isArray(inherited) };
  try { const now = read(own, who); return { ids: now.ids.map(String), inherited: now.inherited.map(String), unreadable: false, ...(now.again === true ? { again: true } : {}) }; } catch { return { ids: own, inherited: [], unreadable: true }; }
}

// ── the verdict ─────────────────────────────────────────────────────────────
/** The caller's facts, normalized: its keys (a Set), its groups (a Set), the ancestors of its groups (a Set — never one of
 *  its own: an id in both is its own), the groups that only leave out (`marks`: id → 'own' | 'above' | 'reading'; never one that is
 *  living in either list, and a decided mark before an undecided one), the two fault flags. */
function factsOf(f = {}) {
  const keys = new Set();
  for (const k of [f.conversationKey, ...(Array.isArray(f.conversationKeys) ? f.conversationKeys : [])]) if (k !== undefined && k !== null && k !== '') keys.add(String(k));
  const own = splitGroups(f.groupIds), above = splitGroups(f.inheritedGroupIds);
  const groups = new Set(own.living);
  const inherited = new Set(above.living.filter((g) => !groups.has(g)));
  const marks = new Map();
  for (const [ids, word] of [[own.out, 'own'], [above.out, 'above'], [own.reading, 'reading'], [above.reading, 'reading']]) for (const g of ids) if (!groups.has(g) && !inherited.has(g) && !marks.has(g)) marks.set(g, word);
  // the U1 read (4): a lineage handed in a shape the model cannot read is UNREADABLE (an exception over a parent must never be
  // read as «no ancestors» — fail closed, groups_unreadable)
  const badLineage = f.inheritedGroupIds !== undefined && f.inheritedGroupIds !== null && !Array.isArray(f.inheritedGroupIds);
  // row B-98ea: a LINKED caller (a conversation of a linked VibeSpace, as that one states it) carries `peer` — its link id. A malformed one is
  // kept as a link id no entry can hold, so it can never be read as «no link» (a local caller)
  const peer = f.peer === undefined || f.peer === null ? null : PEER_LINK_RE.test(String(f.peer)) ? String(f.peer) : '!';
  const nots = new Map(); for (const { id, thing } of [...own.not, ...above.not]) nots.set(thing, (nots.get(thing) || new Set()).add(id));
  return { keys, groups, inherited, marks, nots, unreadable: !!f.groupsUnreadable || badLineage, forkPending: !!f.forkPending, forkOf: f.forkOf ? String(f.forkOf) : null, peer, nobody: !!f.nobody };
}
const SPECIFIC = Object.freeze({ conversation: 2, group: 1, everyone: 0, peer: -1 });   // row B-98ea: a linked VibeSpace's entry ranks below every local one (it is only ever judged alone)
/** How SPECIFIC an admission's kind is — its own › a Task Group's › All agents' (B-3190 follow-up: the automation keys' pick
 *  reads THIS order, never a copy); a kind it does not know ranks below every one. lane lg-group-parents U3d (its read, 1): an
 *  admission a PARENT's group entry decided (`admits`' `inherited: true`, handed as the second argument) ranks below the caller's
 *  own Task Group's and above All agents' — a parent's key never outranks the one granted to the caller's own group. */
const specificityOf = (kind, inherited = false) => (typeof kind === 'string' && Object.prototype.hasOwnProperty.call(SPECIFIC, kind) ? SPECIFIC[kind] - (inherited === true && kind === 'group' ? 0.5 : 0) : -1);
/** ONE row against the caller → `{state:'ok', hits}` | `{state:'excepted', entry}` | `{state:'unreadable'}` |
 *  `{state:'unknown', why}` | `{state:'no'}`. */
function judgeRow(raw, F, things) { return judgePrepared(normRow(raw), F, things); }
/** ONE row ALREADY normalised (`normRow`'s answer, kept by its reader — lane grants-read-is-a-lookup) against the caller. */
function judgePrepared(n, F, things = null) {
  if (!n || !n.ok) return { state: 'unknown', why: n ? n.why : 'not a row' };
  const row = n.row;
  // lane lg-group-parents (the U1 verdict): rule ④ holds IN THE MODEL — the group-visibility door never inherits, whatever its
  // caller hands it (a facts object shared across doors, e.g. grants-store rowsForPrincipal, carries no lineage there)
  // (the `to` side only — an exception keeps covering the descendants: rule ③ fails closed on every door, this one too)
  const toInherited = row.door === 'group-visibility' ? null : F.inherited;
  // row B-98ea, THE TWO RULES: a caller with a `peer` fact meets ONLY peer entries of that same link (no local entry and no local exception —
  // those name this instance's own conversations and groups); a caller without one NEVER meets a peer entry, in `to` or in `except`
  // (unit 3, 主开发 r11081: a peer exception leaves out ONE conversation of its own link, by the key that instance states)
  const peerCaller = F.peer !== null && F.peer !== undefined;
  let exceptUndecided = false, reading = null;
  for (const x of row.except) {
    if (x.kind === 'peer') { if (peerCaller && x.peer === F.peer && F.keys.has(x.key)) return { state: 'excepted', row, entry: x }; continue; }
    if (peerCaller) continue;
    if (x.kind === 'group' && F.inherited && F.inherited.has(x.id)) return { state: 'excepted', row, entry: x, inherited: true };   // lane lg-group-parents rule ③: a group's exception covers its descendants, always (the cure (B): it says it came through a parent)
    if (x.kind === 'conversation' && F.forkOf && x.key === F.forkOf) return { state: 'excepted', row, entry: x };
    const mark = x.kind === 'group' && F.marks ? F.marks.get(x.id) : undefined;   // B-96a4: an archived group still leaves out (and only here is a mark read: it gives nothing)
    if (mark === 'reading') { exceptUndecided = true; reading = reading || x; }
    else if (mark) return { state: 'excepted', row, entry: x, archived: true, ...(mark === 'above' ? { inherited: true } : {}) };
    if (x.kind === 'conversation' && F.keys.has(x.key)) return { state: 'excepted', row, entry: x };
    if (x.kind === 'group') { if (F.groups.has(x.id)) return { state: 'excepted', row, entry: x }; if (F.unreadable) exceptUndecided = true; }
  }
  const hits = [];
  let groupUndecided = false, onlyHeld = null;   // the chain's cure (B): the «仅本组» entry that held this caller (a child) out
  const nots = F.nots && F.nots.size ? [ALL_THINGS, ...(things || [row]).map((x) => thingOf(x.door, x.resource))].map((x) => F.nots.get(x)).filter(Boolean) : []; let kept = null;   // row B-5418: what the team's lead keeps from this one
  for (const e of row.to) {
    if (e.kind === 'peer') { if (peerCaller && e.peer === F.peer && (e.of === 'everyone' ? F.keys.size > 0 : F.keys.has(e.key))) hits.push(e); continue; }
    if (peerCaller) continue;
    if (e.kind === 'everyone') { if (F.keys.size) hits.push(e); }
    else if (e.kind === 'conversation') { if (F.keys.has(e.key)) hits.push(e); }
    else if (ofTeam(e)) { if (e.kind === 'member' ? F.keys.has(e.key) : F.unreadable) groupUndecided = true; }   // a place in a team lets nobody in by itself. One that still stands here was not worked out: the teams, or whoever shared it, cannot be read now, and that is no «no»
    else if (e.kind === 'group') { if (F.groups.has(e.id) || (!e.only && toInherited && toInherited.has(e.id))) { if (nots.some((ids) => ids.has(e.id))) kept = kept || e; else hits.push(e); } else { if (e.only && !onlyHeld && toInherited && toInherited.has(e.id)) onlyHeld = e; if (F.unreadable) groupUndecided = true; } }   // lane lg-group-parents rule ②: «含子组» unless «仅本组»
  }
  if (hits.length) return exceptUndecided ? { state: 'unreadable', row, ...(reading ? { entry: reading } : {}) } : { state: 'ok', row, hits: hits.sort((a, b) => SPECIFIC[b.kind] - SPECIFIC[a.kind]) };
  if (groupUndecided) return { state: 'unreadable', row };
  return { state: 'no', row, ...(kept ? { kept } : onlyHeld ? { only: onlyHeld } : {}) };
}
/**
 * May this caller use what `rows` grant? → `{ok:true, via:'conversation'|'group'|'everyone', row, entry, hits}` (the
 * most SPECIFIC admitting entry is named: its own > a group's > everyone; `hits` = every admitting `{row, entry}`, for a
 * door that combines settings, e.g. MAX of tiers) | `{ok:false, code, row?, entry?, why?}` — `entry` on `excepted` is
 * the exception that decided (the door names it and where it is lifted).
 * `things` (row B-5418): WHAT THE QUESTION IS ABOUT, [{ door, resource }], the thing itself and the wider ones it is part of. It is asked for one reason alone: the lead of a team keeps one thing from a member, and the row that
 * would let that one in may be a wider thing's (the account's, for one chat), or one made for the question with no name in it ('-'). Unsaid: each row's own.
 */
function admits(rows, facts = {}, things = null) {
  const F = facts && facts[PREPARED] ? facts : factsOf(facts);
  return verdictOf((Array.isArray(rows) ? rows : rows ? [rows] : []).map((raw) => (raw && raw[PREPARED] ? judgePrepared(raw, F, things) : judgeRow(raw, F, things))), F);
}
/** A READ IS A LOOKUP (lane grants-read-is-a-lookup — the hub's channel reach walk re-normalised every grant at every check,
 *  2.5 M normalisations a walk): a reader that judges the same row again and again keeps `prepareRow(row)` (normRow's answer,
 *  marked as the model's own) until its store changes, and the asker's `prepareFacts(facts)` for as long as the asker is the
 *  same; `admits` takes either kind — a prepared one is judged as it stands, never normalised again. Same verdict, by
 *  construction: `admits([prepareRow(r)], prepareFacts(f))` ≡ `admits([r], f)`. */
const PREPARED = Symbol.for('vibespace.grant-model.prepared');   // REGISTERED: a patched copy of this model (a suite's red control) knows a prepared row too
function prepareRow(raw) { const n = normRow(raw); n[PREPARED] = true; return n; }
/** `prev` (this asker's facts as last prepared) is answered again when `facts` is made of the SAME values — the key, the key
 *  list, the group list and the inherited group list as the same arrays of the same lengths, the two flags, the peer fact (row B-98ea) — else the facts are prepared afresh. The
 *  sameness test lives HERE, with the model: a reader hands the asker's groups only inside the facts it gives the model. */
const lenOf = (a) => (Array.isArray(a) ? a.length : -1);
function prepareFacts(facts = {}, prev = null) {
  const f = facts || {}, o = prev && prev[PREPARED] && prev[FACTS_OF];
  if (o && o.k === f.conversationKey && o.ks === f.conversationKeys && o.ksn === lenOf(f.conversationKeys) && o.g === f.groupIds && o.gn === lenOf(f.groupIds) && o.ig === f.inheritedGroupIds && o.ign === lenOf(f.inheritedGroupIds) && o.u === f.groupsUnreadable && o.fp === f.forkPending && o.fo === f.forkOf && o.p === f.peer && o.n === !!f.nobody) return prev;   // row B-98ea r6970 (b): the peer fact too — a local asker's prepared set is never handed back for a linked one
  const F = factsOf(f); F[PREPARED] = true;
  F[FACTS_OF] = { k: f.conversationKey, ks: f.conversationKeys, ksn: lenOf(f.conversationKeys), g: f.groupIds, gn: lenOf(f.groupIds), ig: f.inheritedGroupIds, ign: lenOf(f.inheritedGroupIds), u: f.groupsUnreadable, fp: f.forkPending, fo: f.forkOf, p: f.peer, n: !!f.nobody };
  return F;
}
const FACTS_OF = Symbol('grant-model.facts-of');
/** does any team keep anything from this asker? (a judge asked very often names the things only then) */
const keptAny = (F) => !!(F && F.nots && F.nots.size);
/** …and the resources of one door whose name begins so (every chat of an account), that some team keeps from it */
const keptUnder = (F, door, head) => (keptAny(F) ? [...F.nots.keys()].filter((k) => k.startsWith(`${door}:${head}`)).map((k) => k.slice(door.length + 1)) : []);
function verdictOf(judged, F) {
  if (F.nobody) return { ok: false, code: 'not_granted' };   // row B-0848: a terminal whose program went on with a conversation that is not its own is NOBODY: no row reaches it, All agents' neither (src/window-standing.js)
  const hits = [];
  let excepted = null, unknown = null, unreadable = null, onlyHeld = null, kept = null;
  for (const j of judged) {
    if (j.state === 'ok') for (const e of j.hits) hits.push({ row: j.row, entry: e });
    else if (j.state === 'excepted') excepted = excepted || j;
    else if (j.state === 'unreadable') unreadable = unreadable || j;
    else if (j.state === 'unknown') unknown = unknown || j;
    else if (j.state === 'no' && j.only) onlyHeld = onlyHeld || j;   // the chain's cure (B)
    else if (j.state === 'no' && j.kept) kept = kept || j;
  }
  if (hits.length) {
    // lane lg-group-parents (the U1 read, 8): among group hits the caller's OWN group is named before a parent's; a verdict
    // decided by a parent's entry says so (`inherited: true` — the door's words: «through its parent group …»)
    const viaParent = (e) => (e.kind === 'group' && !F.groups.has(e.id) ? 1 : 0);
    hits.sort((a, b) => SPECIFIC[b.entry.kind] - SPECIFIC[a.entry.kind] || viaParent(a.entry) - viaParent(b.entry));
    for (const h of hits) if (viaParent(h.entry)) h.inherited = true;   // the chain's cure (B): each hit a parent's entry made says so (a door names it, never re-reads the groups)
    return { ok: true, via: hits[0].entry.kind, row: hits[0].row, entry: hits[0].entry, hits, ...(viaParent(hits[0].entry) ? { inherited: true } : {}) };
  }
  if (unreadable) return { ok: false, code: 'groups_unreadable', row: unreadable.row, ...(unreadable.entry ? { entry: unreadable.entry } : {}) };
  if (unknown) return { ok: false, code: 'unknown_shape', why: unknown.why };
  if (excepted) return { ok: false, code: 'excepted', row: excepted.row, entry: excepted.entry, ...(excepted.inherited ? { inherited: true } : {}), ...(excepted.archived ? { archived: true } : {}) };
  if (F.forkPending) return { ok: false, code: 'fork_pending' };
  // the chain's cure (B): a child held out by a «仅本组» entry is told THAT (`only` = the entry, `row` = its row) — never a bare «not granted»
  // (row B-5418: …and what the lead of its team keeps from it says so, `kept` = the group by which it would have it: it is no exception of the owner's)
  return { ok: false, code: 'not_granted', ...(kept ? { kept: kept.kept, row: kept.row } : onlyHeld ? { only: onlyHeld.only, row: onlyHeld.row } : {}) };
}
/** the chain's cure (B — the owner's «a refusal names its door; what a grant admits is said»): the words a door adds to a verdict
 *  its LINEAGE decided, '' when it did not — an admit through a parent, an exception reached through a parent, a child held out
 *  by a «仅本组» entry. `nameOf(id)` = the group's name as the reader may read it (the door belts it; the id when it has none).
 *  The door adds WHERE the grant is changed (its own words already name that place). */
const LINEAGE_WORDS = Object.freeze({
  through: (n) => `through its parent Task Group "${n}"`,
  excepted: (n) => `left out through its parent Task Group "${n}" (leaving a group out leaves out every group under it)`,
  only: (n) => `the grant names its parent Task Group "${n}" as "this group only" — its child groups are not included; the owner can switch that entry to include them`,
  archived: (n) => `left out through the archived Task Group "${n}": an archived group gives nothing and still leaves its conversations out; the owner lifts it in this grant's Except list`,
  archivedAbove: (n) => `left out through the Task Group "${n}", which stands above its own: an archived group on that road gives nothing and still leaves its conversations out; the owner lifts it in this grant's Except list`,
});
/** row B-5418: what the lead of its team keeps from one member. No list of the owner's says it, so no list is where it is lifted */
const KEPT_WORDS = 'the lead of its team keeps it from this conversation: whoever leads the team may let it have it again (vibespace-team), and so may the owner on the team\'s page';
/** …and what a card says that asks the owner for it all the same: a line of its own, translated */
const KEPT_LINE = 'The lead of this conversation\'s team keeps this from it. What you allow here stands all the same.';
function lineageWords(v, nameOf = null) {
  if (!v || typeof v !== 'object') return '';
  if (v.ok === false && v.code === 'not_granted' && v.kept) return KEPT_WORDS;
  const nm = (e) => { const id = e && e.id; let n = null; try { n = typeof nameOf === 'function' ? nameOf(id) : null; } catch { n = null; } return String(n || id || '?'); };
  if (v.ok === true && v.inherited && v.entry && v.entry.kind === 'group') return LINEAGE_WORDS.through(nm(v.entry));
  if (v.ok === false && v.code === 'excepted' && v.archived && v.entry) return v.inherited ? LINEAGE_WORDS.archivedAbove(nm(v.entry)) : LINEAGE_WORDS.archived(nm(v.entry));   // B-96a4: before the next line, which knows no archive
  if (v.ok === false && v.code === 'excepted' && v.inherited && v.entry) return LINEAGE_WORDS.excepted(nm(v.entry));
  if (v.ok === false && v.code === 'not_granted' && v.only && v.only.kind === 'group') return LINEAGE_WORDS.only(nm(v.only));
  return '';
}
/** row B-f7b2 (主开发 r16908): what a refusal adds for A COPY that shows its source's id (`forkOf` = the conversation it was made from, src/caller-facts.js), '' for any other caller and
 *  any other code. The words hold for one that waits and for one that waits for nothing (`forkPending` false: a terminal on a paired machine), so they say «while … is not known» and
 *  promise no moment. `either` is for a door whose answer is the same for any resource, so it cannot say which of the two it is. */
const COPY_WORDS = Object.freeze({
  leftOut: 'it is a copy, and the conversation it was made from is the one left out: while this copy\'s own conversation is not known, the two count as one there',
  either: 'it is a copy: where the conversation it was made from is left out it is left out too, and what was approved for that one is not approved for it, until the user picks this copy itself',
  notIts: 'it is a copy, and what was approved for the conversation it was made from is not approved for it: it counts as one that nobody picked until the user picks this copy itself, and most lists do not show it while this copy\'s own conversation is not known',
});
function copyWords(v, forkOf) {
  if (!forkOf || !v || v.ok !== false) return '';
  if (v.code === 'excepted') return v.entry && v.entry.kind === 'conversation' && v.entry.key === String(forkOf) ? COPY_WORDS.leftOut : '';
  return v.code === 'not_granted' || v.code === 'fork_pending' ? COPY_WORDS.notIts : '';
}
/** row B-96a4: the same words for a door that says no lineage — '' unless an ARCHIVED Task Group is what leaves the caller out (`; …`, to be put behind the door's own sentence) */
const archivedWords = (v, nameOf = null) => (v && v.ok === false && v.archived ? `; ${lineageWords(v, nameOf)}` : '');
/** …and WHY a verdict is `groups_unreadable` (主开发 r16057): one group is still being read (the verdict has its `entry`), which is no «no» and says so; else
 *  `whole`, the door's own words for a list nobody could read. The group is not named: whether the caller is of it is what is not known */
const readingWords = (whom = 'the conversation') => `a Task Group that may hold ${whom} is still being read, or its folder is on a storage mount that does not answer (this is not a «no»: what waits on it is judged again by itself once it is read)`, READING_WORDS = readingWords();
const unreadWhy = (v, whole = '') => (v && v.code === 'groups_unreadable' && v.entry ? READING_WORDS : whole);
/** Every admitting `{row, entry}` (a MAX door's input) — `admits(...).hits`, [] when refused. */
function hitsOf(rows, facts = {}) { const v = admits(rows, facts); return v.ok ? v.hits : []; }
/** Do two conversations share a Task Group (msg-acl's «same group ⇒ full mutual reach» default — not a stored grant, but
 *  a membership test, so it lives here with every other one)? A LIVING one: two members of one archived group hold the same mark, and a
 *  mark joins nobody (B-96a4). */
function sharesGroup(groupsA, groupsB) {
  const b = new Set(livingOf(groupsB));
  return livingOf(groupsA).some((g) => b.has(g));
}
/** Is this principal NAMED by a row — in `to` or `except` (the permissions window's «rows that name X»)? */
function names(row, principal) {
  const n = normRow(row), k = principalKey(bareOf(principal));
  if (!n.ok || !k) return { to: false, except: false };
  return { to: n.row.to.some((e) => principalKey(e) === k), except: n.row.except.some((e) => principalKey(e) === k) };
}

// ── what a page may see ─────────────────────────────────────────────────────
/** A row as a page (the owner's views, the broadcast) sees it — ids, kinds, names, the door's settings; never a value
 *  (a row holds none) and never a malformed field: an unreadable row is answered as `{door, resource, unknown:true}`. */
function publicRow(r) {
  const n = normRow(r);
  const why = !n.ok ? n.why : n.row.worked ? WORKED_WORDS : null;   // (a page shows what it would save again: never a row that was worked out)
  if (why) return { door: DOORS.includes(r && r.door) ? r.door : null, resource: str(r && r.resource).slice(0, 400) || null, unknown: true, why };
  const { to, except, blocks } = n.row;   // (the marks of row B-2484 are the store's own)
  return JSON.parse(JSON.stringify({ ...n.row, to: to.map(unmarked), except: except.map(unmarked), ...(blocks ? { blocks: blocks.map(unmarked) } : {}) }));
}
const rowKey = (door, resource) => `${door}\u0000${resource}`;

// ── WHAT THE BOOK OF DECISIONS SAYS OF A ROW (src/trail.js, src/server/trail.js: who decided what, when and by which right) ──────────
/** Twelve hex of a text that is not to be written down itself (a command's shape, an inline filter): whether it is another one now is all it tells */
const shapeHash = (x) => { const s = JSON.stringify(x); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16).padStart(14, '0').slice(-12); };
const whole = (v) => v, commandSaid = (c) => ({ program: String((c && c.program) || '').split('/').pop().slice(0, 40), shape: shapeHash(c) });
const scopeSaid = (s) => ({ ...(s.kind === 'window' ? { any: true } : s.command ? commandSaid(s.command) : { host: s.host, ...(s.tool ? { tool: s.tool } : {}) }), ...(s.until != null ? { until: s.until } : {}), ...(s.source ? { source: s.source } : {}) });
/** EVERY DOOR, AND HOW MUCH AN ENTRY OF IT MAY: the settings of ENTRY_FIELDS in closed words, ids and numbers. A door that is not here, or a field of it that is neither here nor in SETTINGS_UNSAID, is red (test-trail) */
const SETTINGS = Object.freeze({
  'browser-profile': {}, 'automation-key-use': {}, 'automation-key-reach': {}, exit: {}, 'browser-login': {}, connection: {}, 'sign-in-place': {},
  'channel-reach': { level: whole, authority: whole },
  'channel-watch': { notify: whole, mode: whole, digestMinutes: whole, dailyWakeCap: whole, receiptWake: whole, delivery: whole, origin: whole, filterId: whole, filter: shapeHash },
  'channel-api': { tier: whole, perDay: whole, windows: (l) => l.map((w) => ({ cls: w.cls, until: w.until })) },
  window: { origin: whole },
  'group-visibility': { level: whole },
  'vault-use': { hosts: whole, until: whole, tool: whole, toolFor: whole, source: whole, commands: (l) => l.map(commandSaid), scopes: (l) => l.map(scopeSaid) },
  'vault-job': { jobs: whole },
});
/** …and what of a row no line says, with the reason: `<door>.<field>`, `row.<field>`, `entry.<field>` */
const SETTINGS_UNSAID = Object.freeze({
  'vault-use.mac': 'the vault\'s mark over the member: no setting, made anew at every write of the row',
  'vault-job.since': 'when each job was approved: the line\'s own time says it',
  'channel-watch.via': 'the word an agent gave for its watch: no right, and free text',
  'entry.name': 'a display name: a line holds ids', 'entry.at': 'the line has its time', 'entry.by': 'the line has its author, minted',
  'entry.along': 'the hub\'s own mark on whom it left out: the line of that act says the rule', 'entry.looked': 'when the hub last looked for a conversation that is gone: nobody\'s decision',
  'entry.worked': 'an entry of the list as it holds today: such a row is never written',
  'row.at': 'the line has its time', 'row.by': 'read by the rules of this model, and kept as it is; the line has its author, minted',
  'row.rule': 'what a rule matches is the channels\' own record, carried here for a start that completes it', 'row.cleared': 'when a list was emptied, for the same start',
  'row.worked': 'a row that was worked out is never written',
});
/** one entry's settings, as a line says them: `true` where it has none */
function settingsOf(door, e) {
  const out = {}; for (const [f, word] of Object.entries(SETTINGS[door] || {})) if (e[f] !== undefined && e[f] !== null) out[f] = word(e[f]);
  for (const f of ['only', 'keeps']) if (e[f] === true) out[f] = true;
  return Object.keys(out).length ? out : true;
}
/** THE KEYS of the grants in the book: what is decided, by ids. The principal stands last, so a resource may hold any sign */
const trailKeys = Object.freeze({ grant: (door, resource, who) => `grant|${door}|${resource}|${who}`, except: (door, resource, who) => `except|${door}|${resource}|${who}`, block: (door, resource, who) => `block|${door}|${resource}|${who}` });
/** WHAT ONE CHANGE OF A ROW DECIDED: the row before and after (null: none) → [{ k, from, to }], `null` = is not there. Over `to`, `except` and `blocks`, each entry with its settings, so one that stays and may more now shows.
 *  A row this release cannot read let nobody in: whoever a repair names is let in by it. Whom such a row left out is named where that can be read (the store names the rest, src/server/grants-store.js) */
function setsOf(before, next) {
  const row = next || before, n0 = before ? normRow(before) : null, was = n0 && n0.ok ? n0.row : null, out = [], same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const over = (key, a, b) => { for (const [k, v] of b) { const had = a.has(k) ? a.get(k) : null; if (!same(had, v)) out.push({ k: key(row.door, row.resource, k), from: had, to: v }); } for (const [k, v] of a) if (!b.has(k)) out.push({ k: key(row.door, row.resource, k), from: v, to: null }); };
  const people = (list, as) => new Map((Array.isArray(list) ? list : []).map((e) => [principalKey(bareOf(e)), e]).filter(([k]) => k).map(([k, e]) => [k, as(e)]));
  over(trailKeys.grant, people(was && was.to, (e) => settingsOf(row.door, e)), people(next && next.to, (e) => settingsOf(row.door, e)));
  over(trailKeys.except, people(was ? was.except : before && before.except, () => true), people(next && next.except, () => true));
  const blocks = (r) => new Map((r && Array.isArray(r.blocks) ? r.blocks : []).filter(Boolean).map((b) => [String(b.key), true])); over(trailKeys.block, blocks(was), blocks(next));
  return out;
}
/** does an entry of this door go on under a changed id of its conversation (moveConversationKey: a row whose members the vault marks stays as it is) */
const movesWithId = (door) => !Object.values(ENTRY_FIELDS[door] || {}).includes('mac');

/**
 * The principals of a row read against the ROSTER a page draws from (`{sessions:[{id, name, backendSessionId |
 * claudeSessionId}], groups:[{id, title|name, archived}]}`) at the moment the words are drawn: the same principals (ids
 * untouched — a save writes exactly them) with `name` = a live conversation's / a listed group's CURRENT name, or the
 * stored name plus `absent: 'conversation'` («not running now») / `absent: 'group'` («not in the list now»). Everyone
 * is never absent. (window-reach `principalsNow`'s rule, in the one spelling.)
 */
function namesNow(principals, roster) {
  const live = new Map();
  for (const s of roster && Array.isArray(roster.sessions) ? roster.sessions : []) {
    if (!s || !s.id) continue;
    for (const k of conversationKeysOf(s, s.id)) if (!live.has(k)) live.set(k, s);
  }
  const listed = new Map();
  for (const g of roster && Array.isArray(roster.groups) ? roster.groups : []) if (g && g.id && !g.archived) listed.set(String(g.id), g);
  return (Array.isArray(principals) ? principals : []).map((p) => {
    if (!p || typeof p !== 'object') return p;
    if (p.kind === 'everyone') return { kind: 'everyone' };
    if (p.kind === 'peer') return { ...p };   // row B-98ea unit 3: a linked VibeSpace's conversation is never on this instance's roster — its name is that instance's word (the link's asked list says whether it asks), never «not in the list now»
    if (p.kind === 'conversation') { const s = live.get(String(p.key)); return s ? { ...p, name: cleanName(s.name) || p.name || String(p.key).slice(0, 8) } : { ...p, absent: 'conversation' }; }
    if (p.kind === 'post') { const g = listed.get(String(p.team)); return g ? { ...p, name: cleanName(g.title || g.name) || String(p.team) } : { ...p, absent: 'group' }; }   // (the team's name: who leads it is not the row's to say)
    if (p.kind === 'member') { const of = (k) => { const s = live.get(String(k)); return (s && cleanName(s.name)) || ''; }, name = of(p.key) || p.name || String(p.key).slice(0, 8), fromName = of(p.from); return { ...p, name, ...(fromName ? { fromName } : {}), ...(live.has(String(p.key)) ? {} : { absent: 'conversation' }) }; }
    const g = listed.get(String(p.id));
    return g ? { ...p, name: cleanName(g.title || g.name) || String(p.id) } : { ...p, absent: 'group' };
  });
}

/** …an entry under its conversation's new name: whether that one is gone was never asked (row B-2484) */
const movedAs = ({ looked, ...e }, key) => ({ ...e, key });
/** row B-9bf6 (主开发 r11333 J1): a grant belongs to the CONVERSATION — `row` with every local conversation entry that names `from`
 *  naming `to` instead, in `to` and in `except` alike, each entry's own fields kept. MOVED, never added: a list that already names
 *  `to` is left as it is (no merge — no principal gained or lost there); but where `from` is a WINDOW's name it goes (row B-f7b2): it
 *  named that same conversation before it had an id, and left there it would come back once a person takes the conversation itself off. → {row, moved} (moved 0 ⇒ the same row, untouched).
 *  `forkWaits` (row B-3a0a): a fork of `from` waits for its first message. It has no name yet and is judged by the id it shows (`forkOf`
 *  above), so a list that leaves `from` out goes on naming it, beside the new name (`stays`): the move lets nobody in */
function moveConversationKey(row, from, to, { forkWaits = false } = {}) {
  const f = str(from), t = str(to);
  if (!row || typeof row !== 'object' || f === t || !CONVERSATION_KEY_RE.test(f) || !CONVERSATION_KEY_RE.test(t) || /^webui:/.test(t)) return { row, moved: 0 };
  // r11365 K1: THE VAULT'S MARKS ARE THE VAULT'S — a door whose members carry a mark (its entry fields declare `mac`: the vault's HMAC
  // over the member and the row's leave-out list) is never rewritten here; its rows stay byte for byte (kb-features limit (c)). ITS
  // BOUNDARY (r11397 d): the test reads the model's DECLARED entry fields only — a door whose mark lived only BESIDE the row (a sidecar,
  // not a declared field) would not be caught by it
  if (Object.values(ENTRY_FIELDS[row.door] || {}).includes('mac')) return { row, moved: 0 };
  let moved = 0; const page = /^webui:/.test(f), its = (e) => !!e && e.kind === 'conversation' && e.key === f;
  const has = (list, k) => Array.isArray(list) && list.some((e) => e && e.kind === 'conversation' && e.key === k);
  const each = (list) => (!Array.isArray(list) ? list : has(list, t) ? (page && list.some(its) ? list.filter((e) => !its(e) || !++moved) : list)
    : list.map((e) => (e && e.kind === 'conversation' && e.key === f ? (moved++, movedAs(e, t)) : e)));
  // a share (TEAM_KINDS) names two: whichever of them goes on under the new name does so in it, and one that would then name one conversation twice, or stand there twice, goes
  const shares = (list) => { if (!Array.isArray(list) || !list.some((e) => e && e.kind === 'member' && (e.key === f || e.from === f))) return list; const seen = new Set(), now = (k) => (k === f ? t : k); return list.map((e) => { if (!e || e.kind !== 'member') return e; const n = { ...e, key: now(e.key), from: now(e.from) }, k = principalKey(n); if (n.key !== e.key || n.from !== e.from) moved++; if (n.key === n.from || seen.has(k)) return null; seen.add(k); return n; }).filter((e) => e !== null); };
  const next = { ...row, to: shares(each(row.to)), except: each(row.except) };
  // r11365 K5: never a row that gives AND leaves out the same conversation (the store's write check refuses it: except_conflicts) —
  // where the move would make one, the row is left as it is
  if (has(next.to, t) && has(next.except, t)) return { row, moved: 0, left: true };   // r11397 a: the follower says it once
  const stays = forkWaits && moved && !has(next.except, f) ? (row.except || []).filter((e) => e && e.kind === 'conversation' && e.key === f) : [];
  if (stays.length) next.except.push(...stays);
  return moved ? { row: next, moved, ...(stays.length ? { stays: true } : {}) } : { row, moved: 0 };
}
/** row B-0848 (主开发 r17371): A PERSON'S NARROWER WORD GOES ALONG, A GRANT DOES NOT. `to` is the next conversation of a clear or of a branch made
 *  in a window, `from` the one it was made in (a list: every name that one has here). A row that leaves `from` out leaves `to` out as well,
 *  and a channel whose notice a person took off `from` is not taken up again by `to` (`blocks`). ADDED beside, never moved: the one that was
 *  left keeps what it had, and no `to` list is touched. A list that gives `to` a right of its own by name is a person's later word: left as it is.
 *  → { row, added } (added 0 ⇒ the same row) + `full` where a list would be longer than a write may make it (LIST_MAX), with `left`: which of `from` stands on it, + `marked` where the row's members carry the vault's mark over this very list (as above: `mac`):
 *  the row is not to be written by anybody but the one that marks them. `taken`: the lists of this row ('except', 'blocks') that a person took `to` off since it was left out along: it stays off them.
 *  `here` (row B-2484): the program that `to` began in on this machine, so whether it is still there can be asked: its entries carry the mark, and go once it is gone for good (afterLook). Another machine's stand.
 *  `window` (row B-9a0f): `to` is a window's own name (`webui:<id>`), the one name it has till its first conversation; only the restart that begins it says so, for behind a going-on that name answers for nothing
 *  `instead` (row B-9a0f, 主开发 r19078): one of `from` that answers for nobody from here on: the name of a window that ended and has another in its place, or that a first conversation has now. `to` stands where it stood (→ `instead: true`): a list grows by none, and holds one open window by one name alone */
function leaveOutAlong(row, from, to, taken = [], { here = '', window = false, instead = '' } = {}) {
  const t = str(to), left = (Array.isArray(from) ? from : [from]).map(str).filter((f) => f !== t && CONVERSATION_KEY_RE.test(f));
  if (!row || typeof row !== 'object' || !left.length || !CONVERSATION_KEY_RE.test(t) || (/^webui:/.test(t) && !window)) return { row, added: 0 };
  const is = (k) => (e) => !!e && e.kind === 'conversation' && (Array.isArray(k) ? k.includes(e.key) : e.key === k), some = (list, k) => Array.isArray(list) && list.some(is(k));
  const out = !taken.includes('except') && some(row.except, left) && !some(row.except, t) && !some(row.to, t);
  const off = !taken.includes('blocks') && Array.isArray(row.blocks) && !row.blocks.some((b) => b && b.key === `agent:${t}`) ? row.blocks.find((b) => b && left.some((f) => b.key === `agent:${f}`)) : null;
  const mark = alongOf({ along: here }), was = str(instead), twice = !!was && some(row.except, was) && some(row.except, t);   // (`twice`: `to` was left out by its own name before: one of the two is enough)
  if (!out && !off && !twice) return { row, added: 0 };
  /** the new entry where the one it stands for was, else behind the others */
  const laid = (list, its, entry) => (was && list.some(its) ? list.map((e) => (its(e) ? entry : e)) : [...list, entry]), blockOf = (k) => (b) => !!b && b.key === `agent:${k}`, goes = twice || (!!was && ((out && some(row.except, was)) || (!!off && row.blocks.some(blockOf(was)))));
  const next = { ...row, ...(out ? { except: laid(row.except, is(was), { kind: 'conversation', key: t, ...mark }) } : twice ? { except: row.except.filter((e) => !is(was)(e)) } : {}), ...(off ? { blocks: laid(row.blocks, blockOf(was), { ...unmarked(off), key: `agent:${t}`, ...mark }) } : {}) };
  return { row: next, added: (out || twice ? 1 : 0) + (off ? 1 : 0), ...(goes ? { instead: true } : {}), ...([next.except, next.blocks].some((l) => (l || []).length > LIST_MAX) ? { full: true, left: left.find((f) => some(row.except, f)) || left[0] } : {}), ...(Object.values(ENTRY_FIELDS[row.door] || {}).includes('mac') && (row.to || []).length ? { marked: true } : {}) };
}
/** row B-2484 (主开发 r17759): WHAT ONLY VIBESPACE ADDED GOES AGAIN ONCE ITS CONVERSATION CANNOT COME BACK. The entries of `row` that carry the mark → [{ list: 'to' | 'except' | 'blocks', key: the conversation, program: whose it is, looked: ms | 0 }] */
function laidIn(row) {
  if (!row || typeof row !== 'object') return [];
  return LAID_LISTS.flatMap((list) => (Array.isArray(row[list]) ? row[list] : []).map((e) => ({ list, ...laidOf(list, e), looked: e ? lookedOf(e).looked || 0 : 0 })).filter((x) => x.key));
}
const LAID_LISTS = Object.freeze(['to', 'except', 'blocks']);
/** …the `to` of a new row as `by` gives it: a start's word stands on the entry itself, not on the row alone, which has the word of its last writer */
const toAs = (to, by) => (startOf(by) ? to.map((e) => (e.kind === 'conversation' ? { ...e, by } : e)) : to);
/** the conversation of an entry that carries the mark, and its program, or null */
function laidOf(list, e) {
  if (!e || typeof e !== 'object' || (list === 'blocks' ? !/^agent:/.test(str(e.key)) : e.kind !== 'conversation')) return null;
  const program = list === 'to' ? startOf(e.by) : programOf(e.along);
  return program ? { key: list === 'blocks' ? str(e.key).slice(6) : str(e.key), program } : null;
}
/** …and the row after a look: `gone(key, program)` = that conversation was found gone for good (true) · it is there, or awaited (false) · nobody can tell (null: its entry stays as it is). One found gone for the first time has the instant written beside it (`looked`);
 *  one that was found gone at least LOOKS_APART_MS before goes; one that is there again has the instant taken off. No other entry is touched, nor what the row says of itself: a row whose last exception goes stands, with an empty list
 *  → { row, gone, looked, back }: how many of each (all 0 ⇒ the same row), + `whole`: the one whom a grant of a key was given to is gone, so the grant goes whole, by the engine that has it (one that it leaves out goes as on any other list: the grant is somebody else's) */
const LOOKS_APART_MS = 7 * 24 * 3600 * 1000;
function afterLook(row, gone, at) {
  const n = { gone: 0, looked: 0, back: 0 };
  if (!row || typeof row !== 'object') return { row, ...n };
  const step = (e, list, { key, program }) => {
    const g = gone(key, program), was = lookedOf(e).looked || 0;
    if (g === null || g === undefined) return e;
    if (g !== true) { if (!was) return e; n.back++; const { looked, ...rest } = e; return rest; }
    if (!was || was > at) { n.looked++; return { ...e, looked: at }; }
    if (at - was < LOOKS_APART_MS) return e;
    if (list === 'to' && row.door === 'automation-key-use') { n.whole = true; return e; }
    n.gone++; return null;
  };
  const next = { ...row };
  for (const list of LAID_LISTS) if (Array.isArray(row[list])) next[list] = row[list].map((e) => { const laid = laidOf(list, e); return laid ? step(e, list, laid) : e; }).filter(Boolean);
  return { row: n.gone || n.looked || n.back ? next : row, ...n };
}
/** row B-96a4 (主开发 r15843 / r15860): A DELETED TASK GROUP'S RIGHTS END WITH IT — `row` without the entries that name the group, on ONE
 *  side at a time ('to': given to it · 'except': leaving it out), since the delete takes the two in two writes, in an order in which a
 *  stop between them leaves nobody a right (src/task-groups.js _removeNow). Every other entry stands as it is. The group's own
 *  visibility row is keyed by it and goes WHOLE, with the 'to' side.
 *  Three rows are not simply shortened: (0) a use row of an automation key is ONE grant to one receiver: with nobody left it goes whole, as
 *  its own ✕ takes it (the engine's dropRows: the exceptions with it); (1) a channel's watch row whose 'to' empties is KEPT, stamped `cleared`, as the channel's own door
 *  keeps it (r937 MUST 2: the engine's completion reads there what to take off its index) — never an earlier instant than its entries';
 *  (2) a door whose members carry a mark (`mac`, r11365 K1: vault-use) keeps the group in its 'except': the mark is over that list, so
 *  taking one out would void every other member's right; the entry names a group that is gone, and no later one can be it (_genId).
 *  → { row: the next row, or null (nothing left: the row goes), gone: entries taken, kept: entries (2) left standing } */
function withoutGroup(row, id, side, { at = 0 } = {}) {
  const g = str(id), n = normRow(row);
  if (!n.ok || !GROUP_ID_RE.test(g) || (side !== 'to' && side !== 'except')) return { row, gone: 0, kept: 0 };
  if (row.door === 'group-visibility' && row.resource === g) return side === 'to' ? { row: null, gone: Math.max(1, n.row.to.length), kept: 0 } : { row, gone: 0, kept: 0 };
  const is = (e) => !!e && ((e.kind === 'group' && e.id === g) || (ofTeam(e) && e.team === g)), list = Array.isArray(row[side]) ? row[side] : [], gone = list.filter(is).length;
  if (!gone) return { row, gone: 0, kept: 0 };
  if (side === 'except' && Object.values(ENTRY_FIELDS[row.door] || {}).includes('mac')) return { row, gone: 0, kept: gone };
  const next = { ...row, [side]: list.filter((e) => !is(e)) };
  if (side === 'to' && row.door === 'channel-watch' && !next.to.length) next.cleared = Math.floor(Math.max(1, Number(at) || 0, Number(row.cleared) || 0, ...list.map((e) => (Number(e.at) || 0) + 1)));
  if (side === 'to' && row.door === 'automation-key-use' && next.to.every((e) => e.kind === 'member')) return { row: null, gone, kept: 0 };   // (a share of a key stands in the row of whoever shares it, and goes with it)
  const holds = next.to.length || (next.except || []).length || next.rule || (next.blocks && next.blocks.length) || next.cleared;
  return { row: holds ? next : null, gone, kept: 0 };
}
/** row B-5418: WHOEVER WAS TAKEN OUT OF A TEAM (`keys`: conversations) LEAVES ITS SHARES BEHIND — `row` without what somebody of `team` lets one of them use, and what one of them lets somebody use; the same row where there is none.
 *  It gave nothing from the moment that one was out; without this, coming back would bring back a right that nobody gives any more. A row of a key is its receiver's, never a share's alone */
function withoutShares(row, team, keys) {
  const n = normRow(row), out = new Set((keys || []).map(String)); if (!n.ok || !out.size) return row;
  const is = (e) => !!e && e.kind === 'member' && e.team === team && (out.has(e.key) || out.has(e.from)); if (!Array.isArray(row.to) || !row.to.some(is)) return row;
  const next = { ...row, to: row.to.filter((e) => !is(e)) }; return next.to.length || (next.except || []).length || next.rule || (next.blocks && next.blocks.length) || next.cleared ? next : null;
}
/** …AND WHOSE CHAT WAS CLEARED TAKES THEM ALONG (主开发 r18288): the shares of `team` that name `from`, as the one who has it or as the one who gave it, name `to`, each with its own settings. MOVED, never added: one that would then name one conversation
 *  twice goes, and so does one that stands there already. The row of a door whose members carry the vault's mark is the vault's to write (as in moveConversationKey) → { row (null: nothing is left in it), moved } */
function moveShares(row, team, from, to) {
  const n = normRow(row), f = str(from), t = str(to), its = (e) => !!e && e.kind === 'member' && e.team === team && (e.key === f || e.from === f); if (!n.ok || f === t || !CONVERSATION_KEY_RE.test(t) || !Array.isArray(row.to) || !row.to.some(its) || Object.values(ENTRY_FIELDS[row.door] || {}).includes('mac')) return { row, moved: 0 };
  const on = (k) => (k === f ? t : k), seen = new Set(row.to.filter((e) => !its(e)).map(principalKey)), list = []; let moved = 0;
  for (const e of row.to) { if (!its(e)) { list.push(e); continue; } moved++; const x = { ...e, key: on(e.key), from: on(e.from) }, k = principalKey(x); if (x.key === x.from || seen.has(k)) continue; seen.add(k); list.push(x); }
  const next = { ...row, to: list }; return { row: list.length || (next.except || []).length || next.rule || (next.blocks && next.blocks.length) || next.cleared ? next : null, moved };
}
// ── a write that did not reach the disk ──────────────────────────────────────
/** B-574d (主开发 r17398): HOW TWO SETTINGS OF ONE ENTRY MEET — every field of ENTRY_FIELDS, by what it lets the member do. `order`: from
 *  the narrowest up (`absent`: what no word means at its door) · `least`: the smaller number · 'both': what stands in both lists ·
 *  (`travels`: the most of it that a place in a team may hold, normEntry) ·
 *  'windows': the hours in both, each to its earlier end · 'stays': no right in it (a watcher's pace, who opened a window): the later
 *  word stays, as in every other store. A door whose members carry a mark (`mac`) hands its own meeting (src/vault-use-grant.js
 *  meetMember); asked without it, none of its members stands */
const MEET = Object.freeze({
  'channel-reach': Object.freeze({ authority: { order: ['draft', 'send'], absent: 'draft' }, level: { order: ['requestable', 'visible'], absent: 'visible' } }),
  'channel-api': Object.freeze({ tier: { order: ENTRY_FIELDS['channel-api'].tier, absent: 'none', travels: 'write-auto' }, perDay: { least: 1000 }, windows: 'windows' }),   // (1000: src/channel-api.js BUDGET_DEFAULT.perDay)
  window: Object.freeze({ origin: 'stays' }),
  'group-visibility': Object.freeze({ level: { order: ['none', 'visible', 'messageable'], absent: 'none' } }),
  'vault-job': Object.freeze({ jobs: 'both', since: 'stays' }),   // (a time of a job that goes, goes with it: normEntry)
  'channel-watch': Object.freeze(Object.fromEntries(Object.keys(ENTRY_FIELDS['channel-watch'] || {}).map((f) => [f, 'stays']))),
});
/** WHAT SEVERAL ENTRIES LET ONE DO TOGETHER, each setting at its widest: what a share of it in a team says (row B-5418, src/server/team-gives.js). What is one entry's own (`stays`), and an hour's leave, are not in it; what no place in a team may hold is said as the most that one may (`travels`) → the settings */
function widestOf(door, entries) {
  const out = {}, all = Array.isArray(entries) ? entries : [];
  for (const [f, how] of all.length ? Object.entries(MEET[door] || {}) : []) {
    if (how.order) out[f] = how.order[Math.min(how.travels ? how.order.indexOf(how.travels) : how.order.length, Math.max(...all.map((e) => how.order.indexOf(e[f] === undefined ? how.absent : e[f]))))];
    else if (how.least && all.some((e) => e[f] !== undefined)) out[f] = Math.max(...all.map((e) => (e[f] === undefined ? how.least : e[f])));
  }
  return out;
}
/** does `x` name everyone that `y` names, and more (what the model alone can know: who is in a group is not in it) */
const wholeOf = (x, y) => (x.kind === 'everyone' ? ['group', 'conversation', ...TEAM_KINDS].includes(y.kind) : x.kind === 'group' ? ofTeam(y) && y.team === x.id : x.kind === 'peer' && x.of === 'everyone' && y.kind === 'peer' && y.of === 'conversation' && x.peer === y.peer);
/** ONE member as both sides have it: `e` = the entry of the narrower principal, `x` = the other side's → the entry with the narrower of
 *  each setting | null (nothing of it is in both) */
function meetEntry(door, e, x) {
  const out = { ...e }, put = (f, v) => { if (v === undefined) delete out[f]; else out[f] = v; };
  if (e.kind === 'group' && x.kind === 'group' && x.only === true) out.only = true;
  if (x.keeps === true && principalKey(x) === principalKey(e)) out.keeps = true;
  for (const [f, how] of Object.entries(MEET[door] || {})) {
    if (how === 'stays') continue;
    if (how.order) { const at = (v) => how.order.indexOf(v === undefined ? how.absent : v); if (at(x[f]) < at(out[f])) put(f, x[f]); }
    else if (how.least) { if ((x[f] === undefined ? how.least : x[f]) < (out[f] === undefined ? how.least : out[f])) put(f, x[f]); }
    else if (how === 'both') { const l = (out[f] || []).filter((v) => (x[f] || []).includes(v)); if (!l.length) return null; out[f] = l; }
    else if (how === 'windows') { const l = (out[f] || []).map((w) => { const o = (x[f] || []).find((v) => v.cls === w.cls); return !o ? null : o.until < w.until ? o : w; }).filter(Boolean); put(f, l.length ? l : undefined); }
  }
  if (door === 'channel-api' && !out.windows && (out.tier === undefined || (out.tier === 'none' && e.tier !== 'none'))) return null;
  return normEntry(out, door);
}
const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
/** what an entry lets its member do, as one text (who wrote it, when, and its display name aside) */
const saysOf = ({ at, by, name, mac, looked, worked, ...e }) => JSON.stringify(sorted(e));
/**
 * THE NARROWER OF BEFORE AND AFTER (主开发 r17398): what stands in memory where a write of a row did not reach the disk — `was` = the row the
 * disk has, `next` = the row as it was to become (null: no row). JUDGED BY WHAT THE CHANGE DOES: nobody has more than BOTH give, and
 * whoever EITHER leaves out stays left out. So a right that was being given is not given, a right that was being taken away is gone, and
 * a change that did both keeps its taking half. «Everyone» changed to one group is a taking: the group stands. Where only the ids could
 * tell (one group changed to another), neither stands. A row that comes or goes WHOLE is given or taken whole, its exceptions with it: where there is none nobody is in. A row that nobody can read admits nobody: it is left as it lies.
 * Asked again over its own answer it answers the same. `entry(e, x)` / `says(e)`: a marked door's own meeting of two members and its own
 * text of one. → { row (the very `next` or `was` where it equals one of them), gives: something of `next` does not stand,
 * takes: something of `was` does not stand }
 */
function narrower(was, next, { entry = null, says = saysOf } = {}) {
  const a = was ? normRow(was) : null, b = next ? normRow(next) : null;
  if (!was && !next) return { row: null, gives: false, takes: false };
  if (!next && !(a.ok && (a.row.blocks || []).length)) return { row: null, gives: false, takes: true };   // a row that goes whole: nobody is in, and an exception of it has nothing left to be an exception of
  if (a && !a.ok) return { row: was, gives: true, takes: false };
  if (b && !b.ok) return { row: next, gives: false, takes: true };
  if (!was && b.row.to.length && !(b.row.blocks || []).length) return { row: null, gives: true, takes: false };   // …and one that was not there: the same
  const none = { to: [], except: [] }, A = a ? a.row : none, B = b ? b.row : none, { door, resource } = (b || a).row;
  const meet = entry || (Object.values(ENTRY_FIELDS[door] || {}).includes('mac') ? () => null : (e, x) => meetEntry(door, e, x)), keyed = (l) => new Map(l.map((e) => [principalKey(e), e])), inA = keyed(A.to), inB = keyed(B.to);
  const except = [...B.except], out = new Set(except.map(principalKey));
  for (const x of A.except) if (!out.has(principalKey(x))) { out.add(principalKey(x)); except.push(x); }
  const oneRule = !(A.rule && B.rule) || JSON.stringify(sorted([A.rule.adapterId, A.rule.pattern])) === JSON.stringify(sorted([B.rule.adapterId, B.rule.pattern]));   // a rule that covers other conversations now: who has it in both has not the same in both
  const to = [];
  if (oneRule) {
    for (const [k, e] of inB) { const x = inA.get(k) || A.to.find((y) => wholeOf(y, e)), m = x && !out.has(k) ? meet(e, x) : null; if (m) to.push(m); }
    for (const [k, e] of inA) { const x = inB.has(k) ? null : B.to.find((y) => wholeOf(y, e)), m = x && !out.has(k) ? meet(e, x) : null; if (m) to.push(m); }
  }
  const blocks = [...(B.blocks || [])]; for (const x of A.blocks || []) if (!blocks.some((y) => y.key === x.key)) blocks.push(x);
  const cleared = to.length ? 0 : Math.max(Number(A.cleared) || 0, Number(B.cleared) || 0), own = b && next ? B : A;
  const N = { door, resource, to, except, ...(own.at !== undefined ? { at: own.at } : {}), ...(own.by ? { by: own.by } : {}), ...(B.rule ? { rule: B.rule } : {}), ...(blocks.length || A.blocks ? { blocks } : {}), ...(cleared ? { cleared } : {}) };
  const holds = to.length || except.length || blocks.length || cleared || (a && b && N.rule);
  const text = (r) => JSON.stringify([r.to.map(says).sort(), r.except.map(principalKey).sort(), (r.blocks || []).map((x) => x.key).sort(), !!r.cleared, r.rule ? sorted([r.rule.adapterId, r.rule.pattern]) : null]);
  const is = text(holds ? N : none), gives = is !== text(B), takes = is !== text(A);
  return { row: !gives ? next : !takes ? was : holds ? N : null, gives, takes };
}
// ── the one spelling ────────────────────────────────────────────────────────
/** The conversation key of a live conversation's ROW, as a page lists it — its conversation id, else `webui:<id>`. A row that says it is a copy whose own conversation is not
 *  known yet (`early.fork`) shows its SOURCE's id: its key is its page's name (row B-f7b2). The hub's own readers of a session ask src/caller-facts.js. */
function conversationKeyOf(s, webuiId) {
  const cid = s && !(s.early && s.early.fork) && (s.backendSessionId || s.claudeSessionId);
  return cid ? String(cid) : `webui:${webuiId}`;
}
/** Every key a live session answers to: its conversation id AND its webui key (a grant written before it had an id). */
function conversationKeysOf(s, webuiId) {
  const out = [conversationKeyOf(s, webuiId)];
  if (webuiId !== undefined && webuiId !== null && webuiId !== '') { const w = `webui:${webuiId}`; if (!out.includes(w)) out.push(w); }
  return out;
}
/** exit / windows' `<backend>:<cid>` (and `webui:<id>`) → the one spelling. */
function keyFromSessionKey(k) {
  const s = str(k);
  if (/^webui:/.test(s)) return CONVERSATION_KEY_RE.test(s) ? s : null;
  const m = /^[a-z][a-z0-9_-]{0,31}:(.+)$/.exec(s);
  return m && CONVERSATION_KEY_RE.test(m[1]) ? m[1] : null;
}
/** automation's `session:<cid>` → the one spelling (null for `group:` / `external` / junk). */
function keyFromSubject(s) { const m = /^session:(.+)$/.exec(str(s)); return m && CONVERSATION_KEY_RE.test(m[1]) ? m[1] : null; }
// ── legacy shapes → rows (the migration's mappers; each refuses an unmappable shape by returning `unknown`) ──────
/** A legacy principal of the window / exit spelling (`{kind:'session'|'group'|'everyone', id}`) → a principal. */
function fromSessionPrincipal(p) {
  if (!p || typeof p !== 'object') return null;
  if (p.kind === 'everyone') return { kind: 'everyone' };
  if (p.kind === 'group') return bareOf({ kind: 'group', id: p.id, name: p.name });
  if (p.kind === 'session') { const key = keyFromSessionKey(p.id); return key ? { kind: 'conversation', key } : null; }
  return null;
}
const withName = (b, name) => (b && name && b.kind !== 'everyone' && cleanName(name) ? { ...b, name: cleanName(name) } : b);
/** exit `use` / `run` (`{mode:'nobody'|'everyone'|'only', who}`; `allowExit:true` arrives as everyone) → `{to}` | null
 *  (nobody ⇒ no row) | `{unknown:true}`. `everyone` KEEPS its rows (restored when All is taken away). */
function fromExitGrant(g) {
  if (!g || typeof g !== 'object' || Array.isArray(g)) return { unknown: true };
  if (!['nobody', 'everyone', 'only'].includes(g.mode)) return { unknown: true };
  if (g.mode === 'nobody') return null;
  const to = g.mode === 'everyone' ? [{ kind: 'everyone' }] : [];
  for (const w of Array.isArray(g.who) ? g.who : []) { if (w && w.kind === 'everyone') continue; const p = fromSessionPrincipal(w); if (p) to.push(p); }
  return { to };
}
/** The hub list the OLD exit reader could read (exit-reach `normHub` before this lane): absent, or one of hub-act-policy's
 *  POLICIES (test-grant-model pins the copy) — anything else, a spelled-out `default` included (the old writer never stored
 *  one), made the WHOLE access unknown: both lists refused (verify F4). */
const OLD_HUB_MODES = Object.freeze(['nobody', 'everyone', 'ask']);
const oldHubReadable = (hub) => hub === undefined || hub === null || (!!hub && typeof hub === 'object' && !Array.isArray(hub) && OLD_HUB_MODES.includes(hub.mode));
/** A host record's exit (every shape: `exit` present, legacy `allowExit:true`, absent) → `{use, run}` each as
 *  `fromExitGrant` answers (unknown exit — or a hub the old reader could not read — ⇒ both unknown: the old reader
 *  refused both). */
function fromHostExit(h) {
  if (!h || typeof h !== 'object') return { use: null, run: null };
  if (h.exit !== undefined) {
    const e = h.exit;
    if (!e || typeof e !== 'object' || Array.isArray(e)) return { use: { unknown: true }, run: { unknown: true } };
    if (e.use === undefined && e.run === undefined) return { use: null, run: null };   // a record written after the unify (no lists on it)
    if (!oldHubReadable(e.hub)) return { use: { unknown: true }, run: { unknown: true } };
    const use = fromExitGrant(e.use), run = fromExitGrant(e.run);
    if ((use && use.unknown) || (run && run.unknown)) return { use: { unknown: true }, run: { unknown: true } };
    return { use, run };
  }
  if (h.allowExit === true) return { use: { to: [{ kind: 'everyone' }] }, run: { to: [{ kind: 'everyone' }] } };
  return { use: null, run: null };
}
/**
 * A browser profile's `owner` → `{to}` | `{unknown:true}` | `{ephemeral:true}` (a conversation's own temporary browser
 * is NOT a grant — never shareable, never a picker's; the keeper judges it as itself). A `bk-…` browser key is spelled
 * by `browserKeyResolver(resolveBrowserKey)` — its bound conversation, else the key itself (a malformed one cannot be
 * carried and is dropped: the migration's equivalence check then refuses if a live conversation held it). Shapes: legacy / null / missing / instance ⇒
 * everyone (+ its kept rows); `only` ⇒ its rows; the pre-list singles `{kind:'session'|'task', id}` ⇒ that row.
 */
const EPHEMERAL_KEY_RE = /^bk-[0-9a-f]{8}(\.\d{1,4})?$/;   // browser-profiles isEphemeralProfile's key rule (a conversation's key or a helper's)
const CHILD_KEY_RE = /^bk-[0-9a-f]{8}\.\d{1,4}$/;   // browser-profiles' helper key (test-grant-model pins the copy)
/** A helper's browser key → its conversation's (browser-profiles `parentKeyOf`: the old reader collapsed a helper's key into
 *  its parent's, on the list and on the caller alike — so does the keeper's caller keys). */
const parentKeyOf = (bk) => { const s = str(bk); return CHILD_KEY_RE.test(s) ? s.slice(0, s.indexOf('.')) : s; };
/** THE ONE SPELLING of a pre-list browser key (the migration's — verify F6): a helper's key is its parent's; then the
 *  conversation its binding names, else the key ITSELF — a key no binding names stands for its own conversation (the
 *  keeper's caller keys carry it). `resolveBrowserKey(bk)` → the bound conversation id | null (none handed in ⇒ every key
 *  stands for itself). */
function browserKeyResolver(resolveBrowserKey = null) {
  return (bk) => { const k = parentKeyOf(bk); let c = null; try { c = typeof resolveBrowserKey === 'function' ? resolveBrowserKey(k) : null; } catch { c = null; } return c || k; };
}
function fromBrowserOwner(profile, { resolveBrowserKey = null } = {}) {
  const p = profile && typeof profile === 'object' ? profile : null;
  const resolveKey = browserKeyResolver(resolveBrowserKey);
  if (!p) return { unknown: true };
  if (p.ephemeral === true && p.owner && p.owner.kind === 'conversation' && EPHEMERAL_KEY_RE.test(str(p.owner.id))) return { ephemeral: true };
  const row = (w) => {
    if (!w || typeof w !== 'object') return null;
    if (w.kind === 'task') return bareOf({ kind: 'group', id: w.id });
    if (w.kind === 'session') { if (!EPHEMERAL_KEY_RE.test(str(w.id))) return null; const key = resolveKey(str(w.id)); return key && CONVERSATION_KEY_RE.test(key) ? { kind: 'conversation', key } : null; }
    return null;
  };
  if (p.legacy) return { to: [{ kind: 'everyone' }] };
  const o = p.owner;
  if (o === undefined || o === null) return { to: [{ kind: 'everyone' }] };
  if (typeof o !== 'object' || Array.isArray(o)) return { unknown: true };
  const uniq = (list) => list.filter((e, i) => e && list.findIndex((x) => x && principalKey(x) === principalKey(e)) === i);   // a helper's key and its parent's are ONE entry
  if (o.kind === 'instance') return { to: uniq([{ kind: 'everyone' }, ...(Array.isArray(o.who) ? o.who.map(row) : [])]) };
  // a pre-list single: a malformed id is an owner the old reader could not read (unknown); a well-formed browser key is carried
  // as its conversation, else as itself (browserKeyResolver)
  if (o.kind === 'session' || o.kind === 'task') { const r = row(o); return r ? { to: [r] } : (o.kind === 'task' || !EPHEMERAL_KEY_RE.test(str(o.id)) ? { unknown: true } : { to: [] }); }
  if (o.kind === 'only' && Array.isArray(o.who)) return { to: uniq(o.who.map(row)) };
  return { unknown: true };
}
/** A window-reach record `{rows:[{principal, grantedAt, by}]}` → `{to}` (each entry its `origin`, `at`, `name`). */
function fromWindowRecord(rec) {
  const to = [];
  for (const r of rec && Array.isArray(rec.rows) ? rec.rows : []) {
    const p = fromSessionPrincipal(r && r.principal);
    if (!p) continue;
    to.push({ ...withName(p, r.principal.name), ...(Number(r.grantedAt) ? { at: Number(r.grantedAt) } : {}), origin: ['user', 'request', 'self-open'].includes(r.by) ? r.by : 'user' });
  }
  return { to };
}
/** An automation grant's subject (`session:<cid>` | `group:<id>` | `everyone:*` | `external`) → a principal (null for
 *  external — an outside caller is not a conversation; automation judges it by its own rule). `everyone:*` = ALL AGENTS
 *  (lane key-grant-everyone: every conversation, the ones started later included — the picker's row key, one spelling). */
function fromSubject(s) {
  const t = str(s);
  if (t === 'everyone:*') return { kind: 'everyone' };
  if (/^group:/.test(t)) return bareOf({ kind: 'group', id: t.slice('group:'.length) });
  if (/^post:/.test(t)) return bareOf({ kind: 'post', team: t.slice('post:'.length) });   // row B-5418: whoever leads that team
  const k = keyFromSubject(t);
  return k ? { kind: 'conversation', key: k } : null;
}
/** One automation grant record → its use row's `{to}` (null for `external`). */
function fromAutomationGrant(g) { const p = g && fromSubject(g.subject); return p ? { to: [p] } : null; }
/** An automation grant's `reach` → `{to}` | null ('opened' or absent — the key's openings only, automation's own rung) |
 *  `{unknown:true}`. 'instance' ⇒ everyone; `{taskGroups}` ⇒ those groups. */
function fromAutomationReach(r) {
  if (r === undefined || r === null || r === 'opened') return null;
  if (r === 'instance') return { to: [{ kind: 'everyone' }] };
  if (r && typeof r === 'object' && !Array.isArray(r) && Array.isArray(r.taskGroups) && Object.keys(r).length === 1) {
    const to = r.taskGroups.map((g) => bareOf({ kind: 'group', id: g }));
    if (to.length && to.every(Boolean)) return { to };
  }
  return { unknown: true };
}
/** A channel principal (`{kind:'agent'|'group'|'everyone', id, name}`) → a principal. */
function fromChannelPrincipal(p) {
  if (!p || typeof p !== 'object') return null;
  if (p.kind === 'everyone') return { kind: 'everyone' };
  if (p.kind === 'group') { const g = withName(bareOf({ kind: 'group', id: p.id }), p.name); return g && typeof p.only === 'boolean' ? { ...g, only: p.only } : g; }   // lane lg-group-parents (the U1 read, MAJOR 1; the chain's cure (C): false too — a switch-off is said): «仅本组» rides the channel spelling both ways
  if (p.kind === 'agent') return withName(bareOf({ kind: 'conversation', key: p.id }), p.name);
  return null;
}
/** A principal → the channel spelling (`agent` / `group` / `everyone:'*'`) the channel models keep speaking. */
function toChannelPrincipal(p) {
  if (!p) return null;
  if (p.kind === 'everyone') return { kind: 'everyone', id: '*', name: null };
  if (p.kind === 'group') return { kind: 'group', id: p.id, name: p.name || null, ...(p.only === true ? { only: true } : {}) };
  if (p.kind === 'conversation') return { kind: 'agent', id: p.key, name: p.name || null };
  return null;
}
/** A grain's ACCESS list (`[{principal, authority, createdAt, createdBy}]`) → `{to}` (each entry its `authority`). */
function fromChannelAccess(access) {
  const to = [];
  for (const a of Array.isArray(access) ? access : []) {
    const p = fromChannelPrincipal(a && a.principal);
    if (!p) continue;
    to.push({ ...p, authority: a.authority === 'send' ? 'send' : 'draft', ...(Number(a.createdAt) ? { at: Number(a.createdAt) } : {}), ...(typeof a.createdBy === 'string' && a.createdBy ? { by: a.createdBy.slice(0, 64) } : {}) });
  }
  return { to };
}
/** channel-acl rows of one origin on one scope (`reachEntries` of origin user / request) → `{to}` (each its `level`). */
function fromChannelRows(rows) {
  const to = [];
  for (const g of Array.isArray(rows) ? rows : []) {
    const p = fromChannelPrincipal(g && g.principal);
    if (!p || !['visible', 'requestable'].includes(g.level)) continue;
    to.push({ ...p, level: g.level, ...(Number(g.at) ? { at: Number(g.at) } : {}), ...(typeof g.by === 'string' && g.by ? { by: g.by.slice(0, 64) } : {}) });
  }
  return { to };
}
/** The raw-API rows of one credential → `{to}` (each its `tier`, `perDay`). */
function fromChannelApiRows(rows) {
  const to = [];
  for (const g of Array.isArray(rows) ? rows : []) {
    const p = fromChannelPrincipal(g && g.principal);
    if (!p || !['none', 'read', 'write-ask', 'write-auto', 'write-all'].includes(g.api)) continue;
    to.push({ ...p, tier: g.api, ...(Number(g.perDay) > 0 ? { perDay: Math.min(100000, Math.floor(Number(g.perDay))) } : {}), ...(Number(g.at) ? { at: Number(g.at) } : {}) });
  }
  return { to };
}
/** A grain's WATCHERS → `{to}` (who that grain's notification may wake; a member watcher saved through its group's
 *  access (`via`) is the conversation itself). */
function fromChannelWatchers(watchers) {
  const to = [];
  for (const w of Array.isArray(watchers) ? watchers : []) { const p = fromChannelPrincipal(w && w.principal); if (p) to.push(p); }
  return { to };
}
/** A Task Group's `externalVisibility` → `{to:[that group at the level]}` | null ('none' / absent / unknown — the
 *  group stays opaque, the old reader's `none`). */
function fromGroupVisibility(level, groupId) {
  if (level !== 'visible' && level !== 'messageable') return null;
  const g = bareOf({ kind: 'group', id: groupId });
  return g ? { to: [{ ...g, level }] } : null;
}

// ── whole pre-unify stores → rows (the migration's per-store mappers; the suites' fixtures use the same) ─────────
/** hosts.json's records → `{rows, unknown}`: each machine's `use` / `run` list as a row `exit` / `<id>:use|run` (nobody ⇒
 *  no row); a record whose exit the old reader could not read (`unknown` — it refused both) carries no row (nobody —
 *  still refused) and is NAMED in `unknown`. `asks` = the machines whose `run` asked each time (the record's new `ask`). */
function rowsOfHosts(hosts) {
  const rows = [], unknown = [], asks = [];
  for (const h of Array.isArray(hosts) ? hosts : []) {
    if (!h || typeof h !== 'object' || typeof h.id !== 'string' || !h.id) continue;
    const m = fromHostExit(h);
    if ((m.use && m.use.unknown) || (m.run && m.run.unknown)) { unknown.push(h.id); continue; }
    if (m.use && m.use.to.length) rows.push({ door: 'exit', resource: `${h.id}:use`, to: m.use.to, except: [] });
    if (m.run && m.run.to.length) rows.push({ door: 'exit', resource: `${h.id}:run`, to: m.run.to, except: [] });
    if (h.exit && h.exit.run && h.exit.run.ask === true) asks.push(h.id);
  }
  return { rows, unknown, asks };
}

/** browser-profiles.json's records → `{rows, unknown, ephemeral, dropped}`: each NAMED profile's "Who can use it" as a row
 *  `browser-profile` / `<profileId>` (legacy / instance / missing owner ⇒ everyone; a conversation's own temporary
 *  browser is no grant — counted in `ephemeral`); a `bk-…` key is carried as the conversation it is bound to, else as
 *  itself (`browserKeyResolver` — THE migration's spelling; a malformed one is dropped — counted, by profile, in `dropped`); an owner the old reader could not
 *  read (it refused everyone) carries no row and is NAMED in `unknown`. */
function rowsOfBrowserProfiles(profiles, { resolveBrowserKey = null } = {}) {
  const rows = [], unknown = [], dropped = [];
  let ephemeral = 0;
  for (const p of Array.isArray(profiles) ? profiles : []) {
    if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !p.id) continue;
    const m = fromBrowserOwner(p, { resolveBrowserKey });
    if (m.ephemeral) { ephemeral++; continue; }
    if (m.unknown) { unknown.push(p.id); continue; }
    const o = p.owner && typeof p.owner === 'object' ? p.owner : null;
    const had = o ? (o.kind === 'only' || o.kind === 'instance' ? (Array.isArray(o.who) ? o.who.length : 0) : (o.kind === 'session' || o.kind === 'task') ? 1 : 0) : 0;
    const carried = m.to.filter((e) => e.kind !== 'everyone').length;
    if (!p.legacy && carried < had) dropped.push({ id: p.id, rows: had - carried });
    rows.push({ door: 'browser-profile', resource: p.id, to: m.to, except: [] });
  }
  return { rows, unknown, ephemeral, dropped };
}

/** automation-keys.json's grants → `{rows, unknown, external}`: each grant's subject as its use row (`automation-key-use` /
 *  `<grantId>`) and a reach wider than 'opened' as its reach row (`automation-key-reach` / `<grantId>`); an `external` grant
 *  (an outside caller — no conversation) carries no row (counted); a grant whose reach the old reader voided (it was NO
 *  grant) carries no row and is NAMED in `unknown`. */
function rowsOfAutomationGrants(grants) {
  const rows = [], unknown = [];
  let external = 0;
  for (const g of Array.isArray(grants) ? grants : []) {
    if (!g || typeof g !== 'object' || typeof g.id !== 'string' || !g.id) continue;
    if (g.subject === 'external') { external++; continue; }
    const r = fromAutomationReach(g.reach);
    const u = fromAutomationGrant(g);
    if (!u || (r && r.unknown)) { unknown.push(g.id); continue; }
    rows.push({ door: 'automation-key-use', resource: g.id, to: u.to, except: [] });
    if (r) rows.push({ door: 'automation-key-reach', resource: g.id, to: r.to, except: [] });
  }
  return { rows, unknown, external };
}

// ── the OLD readers' membership tests (the migration's equivalence check ONLY — §97 keeps them here) ──────────────
/**
 * Each answers the question its door's reader answered before this lane, over the OLD shape and the OLD spelling of
 * the caller — `true` (admitted) | `false`. The migration asks it and `admits` over the mapped rows for every live
 * principal; a disagreement refuses the migration naming the row.
 */
const LEGACY = Object.freeze({
  /** exit-reach `exitAccessOf` + `exitVerdict` over a host RECORD (verify F4: the record, not one list — the old reader
   *  read the WHOLE access, so an unreadable exit, hub or either list refused both): grant = 'use' | 'run';
   *  ctx = {sessionKeys, groupIds}. */
  exit(h, grant, ctx = {}) {
    if (!h || typeof h !== 'object') return false;
    const legacy = h.allowExit === true ? 'everyone' : 'nobody';
    const e = h.exit !== undefined ? h.exit : { use: { mode: legacy }, run: { mode: legacy } };
    if (!e || typeof e !== 'object' || Array.isArray(e) || !oldHubReadable(e.hub)) return false;
    const readable = (x) => !!x && typeof x === 'object' && !Array.isArray(x) && ['nobody', 'everyone', 'only'].includes(x.mode);
    if (!readable(e.use) || !readable(e.run)) return false;
    const g = e[grant === 'run' ? 'run' : 'use'];
    if (g.mode === 'nobody') return false;
    if (g.mode === 'everyone') return true;
    const keys = new Set((ctx.sessionKeys || []).map(String)), gids = new Set((ctx.groupIds || []).map(String));
    return (g.who || []).some((p) => (p.kind === 'session' && keys.has(p.id)) || (p.kind === 'group' && gids.has(p.id)));
  },
  /** browser-profiles `mayAttach`'s admission over `whoMayUse` (U = {mode:'all'|'only'|'unknown', who}); ctx = {browserKey, taskIds}. */
  browser(U, ctx = {}) {
    if (!U) return false;
    if (U.mode === 'all') return true;
    if (U.mode !== 'only') return false;
    const K = parentKeyOf(ctx.browserKey), mine = new Set((ctx.taskIds || []).map(String));   // the old reader collapsed the caller's helper key too
    return (U.who || []).some((w) => (w.kind === 'session' && K && w.id === K) || (w.kind === 'task' && mine.has(w.id)));
  },
  /** window-reach `reachFor`'s exposure: rec = {rows}; ctx = {sessionKeys, groupIds}. */
  window(rec, ctx = {}) {
    const keys = new Set((ctx.sessionKeys || []).map(String)), groups = new Set((ctx.groupIds || []).map(String));
    return (rec && rec.rows || []).some((r) => r && r.principal && (r.principal.kind === 'everyone' ? keys.size > 0 : r.principal.kind === 'session' ? keys.has(r.principal.id) : groups.has(r.principal.id)));
  },
  /** automation `useVerdict`'s subject match: subjects = callerSubjects (session:<cid> + group:<gid>). */
  automationUse(g, subjects = []) { return !!g && subjects.includes(g.subject); },
  /** automation `reachVerdict`'s reach rung: r = 'opened' | 'instance' | {taskGroups}; groups = the target's. */
  automationReach(r, groups = []) {
    if (r === 'instance') return true;
    return !!(r && typeof r === 'object' && Array.isArray(r.taskGroups) && (groups || []).some((g) => r.taskGroups.includes(g)));
  },
  /** channel-acl `principalApplies`: grant = {principal:{kind, id}}; ctx = {kind:'agent', id, groups}. */
  channel(grant, ctx = {}) {
    const p = grant && grant.principal;
    if (!p) return false;
    if (p.kind === 'everyone') return ctx.kind === 'agent' && !!ctx.id;
    if (p.kind === 'agent') return ctx.kind === 'agent' && ctx.id === p.id;
    if (p.kind === 'group') return Array.isArray(ctx.groups) && ctx.groups.includes(p.id);
    return false;
  },
  /** msg-acl `levelFor`'s group rung: is `target` exposed through group `gid` at a level above none? */
  groupVisibility(level, gid, targetGroups = []) { return (level === 'visible' || level === 'messageable') && (targetGroups || []).includes(gid); },
});

module.exports = {
  LINEAGE_WORDS, KEPT_WORDS, KEPT_LINE, lineageWords, archivedWords, unreadWhy, readingWords, READING_WORDS,   // the chain's cure (B)
  COPY_WORDS, copyWords,   // row B-f7b2
  markOut, markReading, markNot, notForThis, keptAny, keptUnder, channelThings, groupsAt, thingOf, holdsMark, splitGroups, livingOf, leaversOf, withoutShares, moveShares, stillReading, settledOf, readEnds, groupsAsNow,   // B-96a4: an archived Task Group in a caller's lists
  DOORS, PRINCIPAL_KINDS, TEAM_KINDS, TEAM_DOORS, BY_LEAD, ofTeam, placeOf, WORKED_WORDS, meetEntry, widestOf, saysOf, REFUSALS, WRITE_REFUSALS, LIST_MAX, ENTRY_FIELDS, GROUP_ID_RE, CONVERSATION_KEY_RE, PEER_LINK_RE, PEER_OF, RESOURCE_SHAPES, resourceShapeOk, HOST_TOKEN_RE, HOSTS_MAX, hostListOf, PUBLIC_SUFFIXES, COMMANDS_MAX, commandListOf, commandKeyOf, scopeListOf,
  rowFieldsOf, blobOf, BLOB_MAX,   // lane lg-group-parents B-526c: what a channel row carries
  API_WINDOW_CLASSES, apiWindowsOf,   // r5730 / r5731: a conversation's hour windows on a channel-api entry
  principalKey, bareOf, normEntry, normExcept, normRow, validateWrite, exceptUnnamed, EXCEPT_UNNAMED_WORDS, placesCarried, onlyCarried, ONLY_UNNAMED_WORDS, factsOf, admits, prepareRow, prepareFacts, hitsOf, sharesGroup, names, namesNow, specificityOf,
  settingsOf, setsOf, trailKeys, SETTINGS, SETTINGS_UNSAID, movesWithId,   // the book of decisions (src/trail.js): what a change of a row decided, in keys and closed words
  publicRow, rowKey, conversationKeyOf, conversationKeysOf, keyFromSessionKey, keyFromSubject, moveConversationKey, leaveOutAlong, startedBy, toAs, marksAfter, asSaved, laidIn, afterLook, LOOKS_APART_MS, withoutGroup, narrower, MEET,
  fromSessionPrincipal, fromExitGrant, fromHostExit, browserKeyResolver, fromBrowserOwner, fromWindowRecord, fromSubject, fromAutomationGrant,
  fromAutomationReach, fromChannelPrincipal, toChannelPrincipal, fromChannelAccess, fromChannelRows, fromChannelApiRows,
  fromChannelWatchers, fromGroupVisibility, rowsOfHosts, rowsOfBrowserProfiles, rowsOfAutomationGrants, LEGACY, OLD_HUB_MODES,
};
