'use strict';
/**
 * VIBESPACE'S OWN AUTOMATION KEYS — PURE (imports only the PURE grant model and the PURE model-providers.js; CJS so the hub's engine, the routes, the Vault window and the
 * suites share ONE set of rules). Design q-046 (the owner, 2026-10-19 22:1xZ: "给 vibespace 本身开发个 API … 相关可以用作自动
 * 化的 API 都提供专门的 key 授权，存在 vault 里，内部 agent 可以被单项授权这个 key，全程不需要我看到 key"), lane L1
 * automation-keys-core.
 *
 *   · A KEY is a record `{id, name, scopes[], createdAt, createdBy, revokedAt, lastUsedAt, digest}` (data/automation-keys.json,
 *     0600) — its VALUE (`vsak_<base64url of 32 random bytes>`) is a vault entry `apikey:<id>` and nothing else; the record
 *     keeps its sha256 `digest` only (the external door, L3, finds a key by it — like a login token). The owner never sees a
 *     value unless he reveals one in the Vault window to hand to an outside party.
 *   · SCOPES is a CLOSED table: one row per verb {verb, layer, billed, args}; a new verb is a row + its consumer (decision
 *     25's discipline) — there is no "every API" key.
 *   · A GRANT `{id, keyId, subject, mode, at, by, spentAt}` lets a SUBJECT use a key: `session:<conversation id>` (one
 *     conversation), `group:<task id>` (every conversation of that Task Group), `everyone:*` (lane key-grant-everyone — the
 *     owner 2026-10-26 「Vault 里的自动化 key 没有办法保存给整个 vibespace 这个权限」: ALL AGENTS — every conversation of this
 *     instance, the ones started later included, minus the ones its «除了» leaves out), `external` (an outside caller with the
 *     value — L3). Grants are written by a PERSON only: the Vault window's 授权给… and the first-use card's answer.
 *   · `useVerdict` is THE judgment of one use, made on the hub: the caller's own session token names the subject, the
 *     grant table says whether that subject may use the key, the key's scopes whether the verb is in it, the vault's state
 *     whether anything may happen at all — an agent never holds a value (q-043's 「用而不见」 holds by construction).
 *   · `identityOf(keyId)` = `automation:<keyId>` — the spend identity a billed verb (conversations.open, L2) is charged to.
 *   · REACH (lane conversations-archive-verb, the owner 2026-10-20 「这些不用 archive 吗」): a verb that names ANOTHER conversation
 *     is judged by ONE rule, `reachVerdict` — the key OPENED it (the store's `opened` rows), or it is the caller itself, or
 *     the grant's REACH below names it. The opener's lifecycle (rename / bind / end / archive / status) covers what it
 *     opened, across a hub restart — the fact is persisted, never a Map in memory. A grant that NAMES the target is no reach
 *     of its own (B-3190, 2026-11-17: it was keyed to the KEY — any holder at 只有它开的会话 ended what ANOTHER grant of the
 *     key names; the words a person reads decide, and they say «only the conversations it opens (and itself)»).
 *   · THE GRANT'S REACH (lane key-instance-scope — the owner 2026-10-20 23:2xZ 「key 应该可以被授权在整个 vibe space 上工作」): a grant
 *     row carries `reach` — 'opened' (the default and the NARROWEST: what the key opened and the caller — nothing else),
 *     {taskGroups: [ids]} (every conversation of those Task Groups too) or 'instance' (EVERY conversation of this instance,
 *     present and later — the owner's choice, red-tinted wherever it is offered). ONE more row of reachVerdict's table; the
 *     verbs' own refusals (subject_busy / asks_open / already_archived) stay whatever the reach. A missing field reads
 *     'opened'; a damaged one is NO grant at all (fail closed — a bad value never widens a key).
 *   · LIMITS (lane automation-open-limits — the q-048 verify's M2, q-046 §2 「key 的 limits」): WHAT a key's
 *     conversations.open may ask for — `{cwdRoots, accounts, permissionModes, models, modes}`, picked by the owner when
 *     the key is minted, edited in the Vault window (边界…). `openLimitsVerdict` judges the EFFECTIVE open (the folder's
 *     real path, the account / model / permission mode the spawn would use) on the hub, after the grant and BEFORE the
 *     spend authorizer and the spawn. A key minted before limits existed (or a damaged `limits`) reads as a FRESH key —
 *     no folders — so it REFUSES every open until the owner sets its bounds (q-049 M1: fail closed, never unbounded).
 *   · FEEDBACK (lane feedback-handled-verb — the owner 2026-10-20: 「你处理过的 agent 反馈你怎么不进行标记呢？」): the
 *     maintainer conversation the owner granted marks an agent's feedback report handled — the OWNER's own act (PATCH
 *     /api/feedback/:id), through the same store call — naming the release that shipped the fix (`feedback.handled`), and
 *     reads the open reports it acts on (`feedback.list`, a READ). Their doors: src/server/feedback-store.js automationVerbs.
 *   · EDITED AFTER MINTING (lane key-folder-picker-all — the owner 2026-10-21: 「我之前授权给你的 key 似乎没法改变"能做什么"」):
 *     a key's verbs and limits change through `editPlan` — the SAME scope rules as `mintPlan` (`scopesPlan`: ⊆ the table, at
 *     least one) and the same `limitsPlan`; its value and its grants never change. A verb added rides the grants the key
 *     already has (a grant is per key × conversation, not per verb); a verb removed is refused from the next call
 *     (`verb_not_in_scope` — `pickKey` says it by name when the caller's granted keys lack the verb). A folder root covers
 *     its subfolders; `/` (ALL_PATHS) is 「所有路径」 — any folder on this instance, the words say so (`limitsWords`).
 *   · THE MAINTAINER KEY (lane fleet-feedback-marks — the owner's option B, 2026-10-21: a fleet instance's feedback is READ
 *     from the cluster side, and the maintainers had no door to MARK it — only that instance's owner cookie or a key its
 *     owner granted). An instance started with env VIBESPACE_MAINTAINER_KEY_SHA (the chart's `maintainerKeySha`, provisioned
 *     by the cluster admin) accepts the key whose sha256 that is — `vsmk_<43 base64url>` — for EXACTLY feedback.list and
 *     feedback.handled, reach the whole instance; any other verb or door is refused by name `maintainer_key_scope`
 *     (`maintainerVerdict`). Its VALUE never lives on the instance (no vault entry, no record, no grant, no first-use card —
 *     the admin provisioned it; the maintainers' triage job holds the value). The vault's lock does not stop it: it opens
 *     no vault entry, and an instance whose owner never set a vault up is marked all the same. ONE audit line a use,
 *     subject `maintainer` («marked handled by the maintainer key · 2.369.NNN» — `maintainerNote`).
 */

const KEY_ID_RE = /^ak-[0-9a-f]{12}$/;
const VALUE_PREFIX = 'vsak_';
const VALUE_RE = /^vsak_[A-Za-z0-9_-]{43}$/;
const ENTRY_PREFIX = 'apikey:';
const NAME_MAX = 60;
const ARG_TEXT_MAX = 120;
const ID_RE = /^[\w.:-]{1,200}$/;          // a conversation / session / task id as the routes name them
const FEEDBACK_ID_RE = /^fb-[0-9a-f]{10}$/;  // a feedback report's id (src/server/feedback-store.js mints them)
const RELEASE_RE = /^\d{1,4}\.\d{1,4}\.\d{1,6}$/;   // a release (2.369.330) — the one that shipped a fix
const NOTE_MAX = 200;                       // feedback.handled's note
const SUBJECT_RE = /^(?:session:[\w.:-]{1,200}|group:[\w.:-]{1,120}|everyone:\*|external)$/;
const EVERYONE_SUBJECT = 'everyone:*';      // lane key-grant-everyone: ALL AGENTS as a grant's subject (the picker's row key, the audit's word)
const MODES = Object.freeze(['always', 'once']);
const REACHES = Object.freeze(['opened', 'groups', 'instance']);   // lane key-instance-scope: the KINDS of a grant's reach, narrowest first
const GROUP_ID_RE = /^[\w.:-]{1,120}$/;                            // a Task Group id as the subjects name it (group:<id>)
const REACH_GROUPS_MAX = 50;
const TEAM_UNREAD = '-';                                           // a key's team whose name cannot be read: no Task Group has this id, so the key does nothing (src/team-key.js team_gone)
const ASK_TTL_MS = 60e3;                    // the first-use card: 60 s, then refused (hub-act-ask's discipline)
const ASK_QUIET_MS = 10 * 60e3;             // a refusal silences that (key, subject) pair for 10 minutes
const AUDIT_FILE = 'automation-audit.jsonl';
const STORE_FILE = 'automation-keys.json';

const str = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const clean = (v, n) => str(v).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').trim().slice(0, n);
const bad = (why) => ({ ok: false, code: 'bad_args', why });
const idArg = (v, what, { optional = false } = {}) => {
  if (v == null || v === '') return optional ? { ok: true, value: null } : bad(`${what} is required`);
  const s = str(v).trim();
  return ID_RE.test(s) ? { ok: true, value: s } : bad(`${what} must be an id (letters, digits, . _ : -; ≤ 200)`);
};
/** A name as it was ASKED, for the refusal that names it: whole up to `n` (a blank at its end stays), longer ones cut with a mark. */
const asked = (v, n) => { const s = str(v).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' '); return s.length > n ? `${s.slice(0, n)}…` : s; };
/** The MODEL a call names (主开发 r15112): the one rule a key's save and the open spec ask (limitModelOk below), exact, never trimmed into
 *  another text — provider/model is a name; none said = none asked. */
const modelArg = (v, what) => (v == null || v === '' ? { ok: true, value: null } : limitModelOk(v) ? { ok: true, value: v } : bad(`${what}: "${asked(v, MODEL_NAME_MAX)}" is not a model id`));
const textArg = (v, what, { optional = false, max = ARG_TEXT_MAX } = {}) => {
  if (v == null || v === '') return optional ? { ok: true, value: null } : bad(`${what} is required`);
  if (typeof v !== 'string') return bad(`${what} must be text`);
  const s = clean(v, max + 1);
  if (!s) return optional ? { ok: true, value: null } : bad(`${what} is required`);
  return s.length > max ? bad(`${what} is at most ${max} characters`) : { ok: true, value: s };
};
/** A value that must match ONE shape (an id the store minted, a release number) — refused by name, never trimmed to fit. */
const shapeArg = (v, what, re, words) => {
  if (v == null || v === '') return bad(`${what} is required`);
  const s = str(v).trim();
  return re.test(s) ? { ok: true, value: s } : bad(`${what} must be ${words}`);
};
/** A LIST of ids (lane login-request-card, conversations.propose's targets): an array of ids, or ONE string split on commas /
 *  blanks (the CLI's one positional); each an id (ID_RE), duplicates folded, 1..max — refused by name, never trimmed to fit. */
const idListArg = (v, what, { max = 20 } = {}) => {
  const list = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[\s,]+/) : null;
  if (!list) return bad(`${what} is one or more ids`);
  const out = [];
  for (const x of list) { const t = str(x).trim(); if (!t) continue; if (!ID_RE.test(t)) return bad(`${what}: «${clean(t, 40)}» must be an id (letters, digits, . _ : -; ≤ 200)`); if (!out.includes(t)) out.push(t); }
  if (!out.length) return bad(`${what} is required`);
  return out.length > max ? bad(`${what} is at most ${max} ids`) : { ok: true, value: out };
};
/** A yes/no argument: true / 'true' / 'yes' / '1' / 'on' ⇒ true; absent / false / 'no' / '0' / 'off' ⇒ none (the verb's default). */
const boolArg = (v, what) => {
  if (v == null || v === '' || v === false) return { ok: true, value: null };
  if (v === true) return { ok: true, value: true };
  const t = str(v).trim().toLowerCase();
  if (['true', 'yes', '1', 'on'].includes(t)) return { ok: true, value: true };
  if (['false', 'no', '0', 'off'].includes(t)) return { ok: true, value: null };
  return bad(`${what} is yes or no`);
};
/** An on/off argument that must be SAID (no default): true / 'on' / 'yes' ⇒ true; false / 'off' / 'no' ⇒ false. */
const onOffArg = (v, what) => {
  if (v === true || v === false) return { ok: true, value: v };
  const t = str(v == null ? '' : v).trim().toLowerCase();
  if (['true', 'yes', '1', 'on'].includes(t)) return { ok: true, value: true };
  if (['false', 'no', '0', 'off'].includes(t)) return { ok: true, value: false };
  return bad(`${what} is required: on or off`);
};
/** Validate an args object against named fields: `spec` = { field: (v) => {ok, value} }; unknown fields are refused by name. */
function argsOf(raw, spec) {
  const a = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null;
  if (!a) return bad('the arguments are a JSON object');
  for (const k of Object.keys(a)) if (!Object.prototype.hasOwnProperty.call(spec, k)) return bad(`unknown argument "${clean(k, 40)}"`);
  const out = {};
  for (const [k, fn] of Object.entries(spec)) { const r = fn(a[k]); if (!r.ok) return r; if (r.value != null) out[k] = r.value; }
  return { ok: true, args: out };
}
/** B-2083 unit A: conversations.pin's arguments — the target, and exactly ONE of `member` (a pool member's id) or `automatic` (yes:
 *  the pin cleared, placed automatically again). Both, neither or an unknown field ⇒ bad_args by name. */
function pinArgs(raw) {
  const v = argsOf(raw, { target: (x) => idArg(x, 'target'), member: (x) => idArg(x, 'member', { optional: true }), automatic: (x) => boolArg(x, 'automatic') });
  if (!v.ok) return v;
  if (v.args.member && v.args.automatic) return bad('name ONE of member <id> or automatic, not both');
  return v.args.member || v.args.automatic ? v : bad('member <id> or automatic is required');
}
/**
 * B-2083 unit A — THE MONEY LAW of conversations.pin (主开发 r5180): a key never moves a conversation onto MONEY; only a person's
 * own press can. `overage` = THE spend guard's ONE reader's answer for the member (src/server/spend-guard.js overageFor →
 * src/spend-authorizer.js overageState, `unread` when its reading cannot be told). FAIL CLOSED: only a reading that STATES paid
 * usage is off for the member's organisation (`mode: 'disabled'`) lets the pin through; paid overage in use (`inUse`), usage
 * credits enabled (`allowed`: past its limit it bills pay-per-use), nothing stated (`unknown` — a member with no overage record,
 * a Codex member today), a reading that cannot be told (`unread`) or no reading at all ⇒ paid_member, by name.
 * → { ok: true } | { ok: false, code: 'paid_member', why }.
 */
function pinMoneyVerdict(overage, member = '') {
  const o = overage && typeof overage === 'object' ? overage : null;
  const why = !o ? 'its usage reading is not available'
    : o.unread ? 'its usage reading cannot be told right now'
      : o.mode === 'inUse' ? 'it is billing paid overage'
        : o.mode === 'allowed' ? 'its organisation has usage credits enabled: past its limit it bills pay-per-use'
          : o.mode === 'disabled' ? null
            : 'its usage reading does not say whether it bills paid usage';
  return why ? { ok: false, code: 'paid_member', why: `${clean(member, 120) || 'that member'}: ${why} — a key never moves a conversation onto money; only a person's own press can pin it there` } : { ok: true };
}

/** THE CLOSED TABLE — the verbs a key may carry (the first five = what the dispatcher needs, design q-046 §2). `label` is an
 *  English t() key (the window words it); `args` validates a call's arguments → {ok, args} | {ok:false, code:'bad_args', why}. */
const SCOPES = Object.freeze([
  Object.freeze({ verb: 'conversations.open', layer: 'act', billed: true, label: 'Open a conversation',
    args: (a) => argsOf(a, { backend: (v) => idArg(v, 'backend', { optional: true }), mode: (v) => idArg(v, 'mode', { optional: true }), cwd: (v) => textArg(v, 'cwd', { max: 400 }), name: (v) => textArg(v, 'name', { optional: true }),
      model: (v) => modelArg(v, 'model'), effort: (v) => idArg(v, 'effort', { optional: true }), permission: (v) => idArg(v, 'permission', { optional: true }),
      task: (v) => idArg(v, 'task', { optional: true }), pool: (v) => idArg(v, 'pool', { optional: true }) }) }),
  Object.freeze({ verb: 'conversations.rename', layer: 'act', billed: false, label: 'Rename a conversation',
    args: (a) => argsOf(a, { name: (v) => textArg(v, 'name'), target: (v) => idArg(v, 'target', { optional: true }) }) }),
  Object.freeze({ verb: 'conversations.bind', layer: 'act', billed: false, label: 'Put a conversation in a task group',
    args: (a) => argsOf(a, { target: (v) => idArg(v, 'target'), task: (v) => idArg(v, 'task') }) }),
  // lane end-obeys-verdict (majordomo piece 3): the end obeys the verdict; `force` passes it only for a conversation this key opened
  Object.freeze({ verb: 'conversations.end', layer: 'act', billed: false, label: 'End a conversation',
    args: (a) => argsOf(a, { target: (v) => idArg(v, 'target'), force: (v) => boolArg(v, 'force') }) }),
  // the manager design's piece 4 (2026-11-17): resume an ENDED conversation the way a person's Resume press does — the page's own
  // resume road run headless, NOTHING sent and nothing billed (no spend row); through the hub's one line (at most two starts); it
  // refuses by name an active goal, a CLI timer mark, and an unknown goal on a harness that continues one by itself (goal_active /
  // timer_marked / goal_unknown), a harness that declared neither (harness_unread), a thread queue the record states non-empty
  // (queue_kept) or a queue it never read on a harness that runs one by itself (queue_unknown), a conversation still running (not_ended), an archived one, one that resumes only in a window a person opens
  // (needs_a_page), and a full line (line_full); a create that failed answers resume_failed
  Object.freeze({ verb: 'conversations.resume', layer: 'act', billed: false, label: 'Resume a conversation',
    args: (a) => argsOf(a, { target: (v) => idArg(v, 'target') }) }),
  Object.freeze({ verb: 'groups.invite', layer: 'act', billed: false, label: 'Invite a conversation into a group',
    args: (a) => argsOf(a, { group: (v) => idArg(v, 'group'), target: (v) => idArg(v, 'target') }) }),
  // lane automation-verbs (L2): the ids a just-opened conversation reports a moment later (`pending` until its CLI said its
  // conversation id) — a READ, nothing acts; a key holds it like any verb
  Object.freeze({ verb: 'conversations.status', layer: 'read', billed: false, label: "Look up a conversation's ids",
    args: (a) => argsOf(a, { target: (v) => idArg(v, 'target') }) }),
  // lane conversations-archive-verb (the owner 2026-10-20 「这些不用 archive 吗」): the opener's lifecycle ENDS with the sidebar's
  // 归档 — ends the conversation if it is still live, then archives it exactly as the sidebar does (the ONE user-state write);
  // a running turn ⇒ subject_busy unless `force`; open For-you asks of the target ⇒ asks_open (their ids) unless `resolveAsks`
  Object.freeze({ verb: 'conversations.archive', layer: 'act', billed: false, label: 'Archive a conversation',
    args: (a) => argsOf(a, { target: (v) => idArg(v, 'target'), force: (v) => boolArg(v, 'force'), resolveAsks: (v) => boolArg(v, 'resolveAsks') }) }),
  // lane conversation-facts (majordomo piece 2): ONE snapshot — the machine's memory, the desktops, every conversation and
  // running browser the key reaches (the caller marked self), each fact a value or «unknown» with its reason, the busy verdict
  // precomputed (src/conversation-facts.js endVerdict) — a READ, not billed
  Object.freeze({ verb: 'conversations.list', layer: 'read', billed: false, label: 'List conversations and browsers', // ui-words: a t() key — the Vault window words it (zh / ja rows)
    args: (a) => argsOf(a, {}) }),
  // the manager design's piece 7 (主开发 2026-11-17 05:13Z — the owner: «the manager agent can do it for the person»): set or clear
  // a job's or schedule's GRANT to resume its conversation after that conversation was ended on purpose — on a job whose owner
  // conversation the key reaches; the row records the key as who set it (the window's wake line names it). Nothing is billed.
  Object.freeze({ verb: 'jobs.wakeGrant', layer: 'act', billed: false, label: 'Let a job resume its conversation after an end on purpose',   // ui-words: a t() key — the Vault window words it (zh / ja rows exist)
    args: (a) => argsOf(a, { job: (v) => idArg(v, 'job'), grant: (v) => onOffArg(v, 'grant') }) }),
  // lane login-request-card (majordomo piece 3b — the owner's addition, 2026-11-16): an agent that may NOT end a conversation PROPOSES
  // the end to the person — ONE For-you card per proposer (a second proposal refreshes it), its rows from conversations.list's
  // builder; the person's press is the person's own Terminate; the answer reaches the proposer at its next turn, free. Not billed;
  // the door the end verb's refusal names (src/server/end-proposals.js)
  Object.freeze({ verb: 'conversations.propose', layer: 'act', billed: false, label: 'Propose ending conversations to the person',   // ui-words: a verb's label, worded through t() by the key's window
    args: (a) => argsOf(a, { targets: (v) => idListArg(v, 'targets', { max: 20 }), why: (v) => textArg(v, 'why', { max: 200 }) }) }),
  // lane browsers-stop (majordomo piece 6): stop ONE running browser by the id conversations.list printed, through the keeper's
  // own stop — refused while anybody uses it (src/browser-profiles.js stopVerdict); a conversation's own browser keeps its tabs
  // B-2083 unit A (主开发 r5167 / r5180): set or clear a conversation's POOL PIN through the person's pin road's ONE writer
  // (src/server/usage-pool-engine.js setConversationPin, handed over by its owner beside the pin route); refused by name where that
  // road refuses, and — a law — a member that bills usage credits or paid overage, or whose paying state is unknown (paid_member,
  // pinMoneyVerdict). A pin starts no turn (not billed). DARK: no key holds it until the owner ticks it on that key by hand
  Object.freeze({ verb: 'conversations.pin', layer: 'act', billed: false, label: 'Pin a conversation to a pool member', // ui-words: a t() key — the Vault window words it (zh / ja rows)
    args: pinArgs }),
  Object.freeze({ verb: 'browsers.stop', layer: 'act', billed: false, label: 'Stop a browser', // ui-words: a t() key — the Vault window words it (zh / ja rows)
    args: (a) => argsOf(a, { id: (v) => idArg(v, 'id'), closeTabs: (v) => boolArg(v, 'closeTabs') }) }),
  // lane feedback-handled-verb: the owner's «Mark handled» on an agent's feedback report, naming the release that shipped
  // the fix (+ a note); and the OPEN reports with their ids — a READ (another agent's words: belted at the hub)
  Object.freeze({ verb: 'feedback.handled', layer: 'act', billed: false, label: "Mark an agent's feedback handled",
    args: (a) => argsOf(a, { id: (v) => shapeArg(v, 'id', FEEDBACK_ID_RE, 'a feedback report id (fb- and 10 hex digits — feedback.list names them)'),
      version: (v) => shapeArg(v, 'version', RELEASE_RE, 'the release that shipped the fix (like 2.369.330)'), note: (v) => textArg(v, 'note', { optional: true, max: NOTE_MAX }) }) }),
  Object.freeze({ verb: 'feedback.list', layer: 'read', billed: false, label: "Read the agents' open feedback",
    args: (a) => argsOf(a, {}) }),
]);
const VERBS = Object.freeze(SCOPES.map((s) => s.verb));
const scopeOf = (verb) => SCOPES.find((s) => s.verb === verb) || null;
// lane grants-unify (2026-10-23): a grant's WHO is a row of the ONE grants store — door `automation-key-use` (its subject, and
// the members a Task Group grant LEAVES OUT), and its REACH another — door `automation-key-reach` (everyone = 整个 VibeSpace,
// Task Groups, minus the members left out; no row = the key's own openings). The engine hydrates both (`use`, `reachRow`)
// from the store; every admission is the model's `admits` (src/grant-model.js). A grant built from a pre-unify record (its
// `subject` / `reach` — the migration's and the suites' shape) is read through the model's mappers.
const GM = require('./grant-model.js');
const { namedModel, MODEL_NAME_MAX } = require('./model-providers.js');   // PURE → PURE: the one rule for a model's name (主开发 r15085)
const { stampOf } = require('./list-stamp.js');   // PURE → PURE (row B-acf4)
const { rowFacts, rowGives } = require('./grant-save.js');   // PURE → PURE (row B-708a)
const { conversationOf } = require('./task-membership.js');   // the bare id of a session key

/** THE CODES a use answers, and their HTTP status (the door's table — src/routes/automation.js). */
const CODES = Object.freeze({
  not_granted: 403, key_revoked: 403, verb_not_in_scope: 403, vault_locked: 423, vault_not_set_up: 409, subject_ended: 403, once_spent: 403,
  key_ambiguous: 409, unknown_verb: 404, verb_not_wired: 501, bad_args: 400, ask_denied: 403, ask_expired: 403, ask_quiet: 403,
  ask_unfiled: 503, session_only: 403, unauthorized: 401, not_found: 404, failed: 500,
  // lane automation-verbs (L2): the spend ceiling refused a billed verb (its bucket named) · the conversation has not
  // reported its id yet (poll conversations.status)
  spend_refused: 429, pending: 409,
  // q-048 verify M1: the caller went away while its first-use card waited (withdrawn; nothing ran — the audit line is the record)
  caller_gone: 410,
  // lane automation-open-limits (q-048 verify M2): the open asks for what its key's limits do not allow (one code per field)
  cwd_outside_roots: 403, account_not_allowed: 403, permission_not_allowed: 403, model_not_allowed: 403, mode_not_allowed: 403, agent_not_allowed: 403, running_full: 403,
  // lane feedback-handled-verb: the feedback store could not write the change (data/feedback.json) — nothing changed
  write_failed: 503,
  // lane conversations-archive-verb: the target's turn is running (`force` ends it anyway) · the target has open For-you asks
  // (the answer lists their ids; `resolveAsks` closes them, after the end and before the archive) · the target is already in the sidebar's archived list ·
  // row B-ce17: it is ended and not archived, for an ask that could not be dismissed (a decision closes by the owner's own answer alone) · it was started
  // again while its archive was under way (that run stands, nothing is archived)
  subject_busy: 409, asks_open: 409, already_archived: 409, asks_not_dismissed: 409, started_again: 409,
  // 主开发 r16687 (d): the end was refused — its machine holds no record of that process's start · could not prove it is this conversation's · did
  // not confirm the end or could not be asked, and that it is owed could not be written here: the conversation stands
  no_birth: 409, not_read: 409, not_confirmed: 409,
  // lane fleet-feedback-marks: the maintainer key asked for a verb (or a door) outside its two · a vsmk_ bearer this instance's
  // sha does not name (or the instance has none)
  maintainer_key_scope: 403, maintainer_key_unknown: 401,
  // row B-34bd (conversations.bind): a person took that conversation out of the Task Group — only a person puts it back
  taken_out: 409,
  // row B-5418 (conversations.open, .bind): that Task Group is the lead's place of a ready-made team, which the person alone gives, on the team's page
  team_by_person_only: 403,
  // …and the team's key (src/team-key.js): the team has none now · its lead holds another key too and says neither · asked by somebody who does not lead · another matter
  // than the team's, or the team's by another key · an act on a worker by another key · the team is put away · it is gone · a person ended that worker · the person's words alone
  team_no_key: 409, say_which: 409, team_key: 403, team_key_only: 403, team_worker: 403, team_resting: 409, team_gone: 409, ended_by_person: 409, effort_by_person: 403, permission_by_person: 403, asks_by_person: 403,
  // …and the line a worker starts under (src/team-line.js): not what the person confirmed any more · a folder with settings of its own · nobody was shown one · not read
  plan_moved: 409, folder_differs: 409, agent_no_line: 409, plan_unread: 409,
  fork_pending: 409,   // row B-f7b2: a copy whose own conversation is not known yet uses no key
  // lane grants-unify: the owner LEFT THIS CONVERSATION OUT of the Task Group grant (or the reach) that would have covered it
  excepted: 403,
  // lane key-grant-everyone r2: the caller's Task Groups could not be read while a grant's Task Group (in `to` or «除了»)
  // decides — never judged as «in no Task Group» (that admitted a conversation left out of All agents); call again
  groups_unreadable: 409,
  // B-2083 unit A (conversations.pin): the pin road's own refusals, by its names — the conversation bills no pool · runs on another
  // machine · the member is not in its pool · it ended between the reach and the pin · the pin's record could not be written
  // (nothing changed) — and the money law: a member that bills usage credits or paid overage, or whose paying state is unknown
  not_pooled: 400, remote_session: 400, not_member: 400, no_session: 404, pin_not_saved: 503, paid_member: 403,
  // the round's small (r5244 / r5363): the pin road called for anyone but a person with no money guard handed (a wiring fault: fail closed)
  no_money_guard: 503,
  // the manager design's piece 6 (browsers.stop, round wztkervx5 (b)): the browser registry could not be read just now — the keeper refuses
  // by name while it is held (as the browser routes answer it: 503); nothing was stopped, call again
  store_unread: 503,
  // the manager design's piece 4 (conversations.resume): the conversation is running · archived · resumes only in a window a person
  // opens · its kept record shows an active goal / a CLI timer mark / an unknown goal on a harness that continues one by itself (a
  // resume could start a billed turn nobody pressed) · this key's ten waiting resumes · the create refused (its own reason named)
  // (+ its cure round: a harness row that declares neither value · a thread queue the record states non-empty) · its program still runs on a paired machine
  // this hub lost it on, in a mode nobody has read (src/resume-line.js attachRefusal)
  not_ended: 409, archived: 409, needs_a_page: 409, goal_active: 409, timer_marked: 409, goal_unknown: 409, harness_unread: 409, queue_kept: 409, queue_unknown: 409, line_full: 429, resume_failed: 503, still_runs_there: 409,
  // row B-0b2c: it goes on under another id since · that may be, and nothing shows it · what it is called now cannot be asked just now
  id_changed: 409, id_not_shown: 409, names_unread: 503,
});

/** A key record off disk → its shape (null = not a record). Copies NAMED fields only — never a spread. */
function keyOf(raw) {
  if (!raw || typeof raw !== 'object' || !KEY_ID_RE.test(str(raw.id))) return null;
  const num = (v) => (Number.isFinite(Number(v)) && v !== null ? Number(v) : null);
  return {
    id: raw.id, name: clean(raw.name, NAME_MAX) || raw.id, scopes: (Array.isArray(raw.scopes) ? raw.scopes : []).filter((v, i, a) => VERBS.includes(v) && a.indexOf(v) === i),
    createdAt: num(raw.createdAt), createdBy: clean(raw.createdBy, 60) || null, revokedAt: num(raw.revokedAt), lastUsedAt: num(raw.lastUsedAt),
    digest: /^[0-9a-f]{64}$/.test(str(raw.digest)) ? raw.digest : null,
    // lane automation-open-limits + q-049 M1: absent / null / malformed ⇒ a FRESH key's limits (no folders ⇒ every open
    // refused until the owner sets them). A missing field never WIDENS a key — fail closed, like a damaged value.
    limits: limitsOf(raw.limits) || limitsOf(DEFAULT_LIMITS),
    ...(raw.team === undefined ? {} : { team: GROUP_ID_RE.test(str(raw.team)) ? raw.team : TEAM_UNREAD, plan: Array.isArray(raw.plan) ? raw.plan : [] }),   // row B-5418: the ready-made team whose key it is. A name nobody can read is a team that is not there: never a key of no team. `plan`: the lines its person confirmed, one an agent and folder (src/team-line.js reads each; none = nobody starts)
  };
}
/** What a page may see of a key: everything but the digest (never a value — the record holds none). `stamp` (row B-acf4): what a save of it hands back as the list it read. */
function publicKey(k) {
  const r = keyOf(k);
  return r ? { id: r.id, name: r.name, scopes: r.scopes.slice(), createdAt: r.createdAt, createdBy: r.createdBy, revokedAt: r.revokedAt, lastUsedAt: r.lastUsedAt, limits: r.limits, stamp: keyStamp(r), ...(r.team ? { team: r.team } : {}) } : null;
}
/** A grant's REACH (lane key-instance-scope) → 'opened' | 'instance' | { taskGroups: [ids] } | null (not a reach). Absent /
 *  null ⇒ 'opened', the narrowest (a missing field never widens a grant — q-049 M1's law); anything else unknown ⇒ null. */
function reachOf(raw) {
  if (raw === undefined || raw === null) return 'opened';
  if (raw === 'opened' || raw === 'instance') return raw;
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && Array.isArray(raw.taskGroups) && Object.keys(raw).length === 1) {
    const ids = [...new Set(raw.taskGroups.map(str))];
    if (ids.length && ids.length <= REACH_GROUPS_MAX && ids.every((g) => GROUP_ID_RE.test(g))) return { taskGroups: ids };
  }
  return null;
}
/** The KIND of a reach ('opened' | 'groups' | 'instance'); anything unknown reads as the narrowest. */
const reachKind = (r) => (r === 'instance' ? 'instance' : r && typeof r === 'object' && Array.isArray(r.taskGroups) ? 'groups' : 'opened');
/** The WIDEST of several reaches (a caller holding a key by two roads acts by the wider): instance › groups (their union) › opened. */
function widestReach(list) {
  const rs = (Array.isArray(list) ? list : []).map(reachOf).filter(Boolean);
  if (rs.some((r) => r === 'instance')) return 'instance';
  const groups = rs.filter((r) => reachKind(r) === 'groups').flatMap((r) => r.taskGroups).filter((g, i, a) => a.indexOf(g) === i);
  return groups.length ? { taskGroups: groups } : 'opened';
}
/** lane grants-unify: a use row's subject in the grant table's spelling (`session:<cid>` / `group:<id>`), null when it names none. */
function subjectOfRow(row) {
  const n = row ? GM.normRow(row) : null;
  const e = n && n.ok ? n.row.to[0] : null;
  return !e ? null : e.kind === 'conversation' ? `session:${e.key}` : e.kind === 'group' ? `group:${e.id}` : e.kind === 'everyone' ? EVERYONE_SUBJECT : null;
}
/** lane grants-unify: a reach row → the grant's reach summary ('opened' | 'instance' | {taskGroups}) — null = a row the model
 *  cannot read (the grant is then NO grant: a damaged reach is never read wider nor quietly narrower). */
function reachOfRow(row) {
  if (row === null || row === undefined) return 'opened';
  const n = GM.normRow(row);
  if (!n.ok) return null;
  if (n.row.to.some((e) => e.kind === 'everyone')) return 'instance';
  const ids = n.row.to.filter((e) => e.kind === 'group').map((e) => e.id);
  return ids.length ? { taskGroups: ids } : 'opened';
}
/** A grant record → its shape (null = not one). Its WHO: the store's use row (`use`, hydrated by the engine), else (a
 *  pre-unify record — the migration's / the suites' shape) its `subject`; its REACH: the store's reach row (`reachRow`), else
 *  `reach` (absent ⇒ 'opened'; unknown ⇒ NO grant). */
function grantOf(raw) {
  if (!raw || typeof raw !== 'object' || !KEY_ID_RE.test(str(raw.keyId)) || !MODES.includes(raw.mode)) return null;
  const hasUse = raw.use !== undefined && raw.use !== null;
  const subject = hasUse ? subjectOfRow(raw.use) : (SUBJECT_RE.test(str(raw.subject)) ? raw.subject : null);
  if (!subject) return null;
  const hasReachRow = raw.reachRow !== undefined;
  const reach = hasReachRow ? reachOfRow(raw.reachRow) : reachOf(raw.reach);
  if (reach === null) return null;   // a damaged reach is refused whole — never read as wider (nor quietly as narrower)
  const num = (v) => (Number.isFinite(Number(v)) && v !== null ? Number(v) : null);
  return { id: /^ag-[0-9a-f]{12}$/.test(str(raw.id)) ? raw.id : null, keyId: raw.keyId, subject, mode: raw.mode, at: num(raw.at), by: clean(raw.by, 60) || null, spentAt: num(raw.spentAt), reach,
    ...(hasUse ? { use: raw.use } : {}), ...(hasReachRow ? { reachRow: raw.reachRow } : {}) };
}
/** lane grants-unify: the row the model judges a grant's WHO by — the store's (hydrated), else its subject mapped. null for an
 *  `external` grant (an outside caller is no conversation: its own rule). */
function useRowOf(g) {
  if (!g || g.subject === 'external') return null;
  if (g.use) return g.use;
  const m = GM.fromAutomationGrant(g);
  return m ? { door: 'automation-key-use', resource: g.id || '-', to: m.to, except: [] } : null;
}
/** …and its REACH row (null = 'opened' — the key's own openings only). */
function reachRowOf(g) {
  if (!g) return null;
  if (g.reachRow !== undefined) return g.reachRow;
  const m = GM.fromAutomationReach(g.reach);
  return !m ? null : m.unknown ? { door: 'automation-key-reach', resource: g.id || '-', to: 'unreadable' } : { door: 'automation-key-reach', resource: g.id || '-', to: m.to, except: [] };
}
/** The use row a NEW grant writes (the ONE writer's input): its subject as the grant model's principal. */
/** r5746 unit two (the New Session form's key ticks): the use row of a grant AS THE LIST SHOWS IT (engine.list(): its subject,
 *  its 「除了」 and «仅本组» — never the stored row) — the row grant() wrote (useRowForSubject + its except + only), so a page that
 *  holds only the list asks THE model's verdict (grant-model admits) over the same row. null: an outside caller, a subject this
 *  release cannot read. */
function listedUseRow(g) {
  if (!g || g.subject === 'external') return null;
  const m = GM.fromAutomationGrant({ subject: g.subject });
  if (!m) return null;
  const to = m.to.map((e) => (e.kind === 'group' && g.only === true ? { ...e, only: true } : e));
  return { door: 'automation-key-use', resource: String(g.id || '-'), to, except: Array.isArray(g.except) ? g.except : [] };
}
function useRowForSubject(subject) { const m = GM.fromAutomationGrant({ subject }); return m ? { to: m.to, except: [] } : null; }
/** The reach row a grant writes for a reach summary (null = 'opened' — no row). */
function reachRowFor(reach) { const m = GM.fromAutomationReach(reach); return !m || m.unknown ? null : { to: m.to, except: [] }; }
const isSubject = (s) => SUBJECT_RE.test(str(s));
/** The subjects a CALLER is: its own conversation and each Task Group it belongs to. */
const callerSubjects = (conversationId, groupIds = []) => [`session:${conversationId}`, ...(Array.isArray(groupIds) ? groupIds : []).filter(Boolean).map((g) => `group:${g}`)];

/** A conversation a key OPENED (the store's `opened` rows — src/server/automation-engine.js writes one per successful
 *  conversations.open: the webui id at once, the conversation id when the CLI has reported it). `asker`: the conversation whose use of the key
 *  opened it (null: an outside caller's, or a row of an earlier version). The row FOLLOWS its conversation (the engine's openedLive / openedMoved):
 *  the id it has now, the live session it runs in. null = not a row. */
function openedOf(raw) {
  if (!raw || typeof raw !== 'object' || !KEY_ID_RE.test(str(raw.keyId))) return null;
  const webuiId = ID_RE.test(str(raw.webuiId)) ? raw.webuiId : null;
  const conversationId = ID_RE.test(str(raw.conversationId)) ? raw.conversationId : null;
  if (!webuiId && !conversationId) return null;
  const at = Number(raw.at);
  return { keyId: raw.keyId, webuiId, conversationId, at: Number.isFinite(at) ? at : null, asker: ID_RE.test(str(raw.asker)) ? raw.asker : null };
}
/** The conversations a person set aside, by their bare ids (`archived`: the sidebar's own list, `<harness>:<id>`, or an old list's bare id), less those that run
 *  now (`running`: bare ids; null = one with no id of its own yet) → Set. The opened rows' bound lets go of these alone. */
function asideIds(archived, running = []) {
  const run = new Set(running), out = new Set();
  for (const k of Array.isArray(archived) ? archived : []) { const id = conversationOf(str(k)); if (id && !run.has(id)) out.add(id); }
  return out;
}
/** WHY a reach over a conversation could not be judged, and what asking again does (row B-96a4) → { cause, again }: the refusal says both, and a door that names
 *  several conversations (the list, a proposal) says them in its own sentence. `folder` = the ended reader's `folderUnknown`: no read under way will tell */
function reachUnread(rv, folder) {
  if (folder === 'paused') return { cause: 'the hub\'s discovery is paused because a storage mount does not answer, so its list of conversations is not being read and where the conversation is now is not known', again: 'asking again will not help until that storage answers — tell the user' };
  if (folder === 'machines') return { cause: 'the conversation list and what was recorded of the conversation name two different machines for it', again: '' };
  if (folder === 'running') return { cause: 'VibeSpace has not brought back every conversation that ran when it last started, and this one may still run, on a paired machine or here: nothing has said yet that it ended', again: 'try again in a moment; if it repeats, tell the user, who can resume it from its card in the sidebar' };   // row B-0b2c, B-7c5e
  if (folder) return { cause: 'the folder the conversation worked in is not known here (the conversation list does not name it)', again: '' };
  return { cause: GM.unreadWhy(rv, 'the Task Groups could not be read just now'), again: rv && rv.entry ? 'try again in a moment; if it repeats, tell the user' : 'try again in a moment' };
}

/** did THIS row's key open that conversation? (reachVerdict (a); a team asks the same of its workers) */
const openedThat = (o, { cid = null, wid = null, begun = false }) => (o.conversationId ? o.conversationId === cid : !!wid && o.webuiId === wid && (!cid || begun === true));
/**
 * THE REACH OF ONE VERB (lane conversations-archive-verb) — may a use of `keyId` by `caller` (a conversation id) touch
 * `target`? ONE rule for rename / bind / end / archive / status / invite (design q-046: a grant is key × conversation, and
 * the OPENER is the natural holder of the lifecycle of what it opened): the target is within reach when
 *   (a) THE KEY OPENED IT — an `opened` row of this key names its conversation id; or, while the row has no conversation id yet, its live session,
 *       where that one shows none either or the conversation its own start began (`begun`: a person may have brought an older one of theirs back in it).
 *       `asker` on a row GRANTS NOTHING: no verdict reads who asked for an opening; a unit that means to must add its own check, or
 *   (b) — none (B-3190, 主开发's ruling 2026-11-17: THE WORDS A PERSON READS DECIDE). It read «a grant of this key names it»,
 *       keyed to the KEY, not to the grant this use rides: a holder at 只有它开的会话 ended / renamed / archived whatever
 *       ANOTHER grant of the key names (a conversation, every member of a Task Group). That reach says the caller and what
 *       the key opened, nothing else; a Task Group's members are reached only by a reach that names them — (d)'s groups —
 *   (c) the target IS the caller, or
 *   (d) THE GRANT'S REACH says so (lane key-instance-scope): `reach` = the reach of the grant this use rides — 'instance'
 *       reaches EVERY conversation; {taskGroups} reaches one in those Task Groups; 'opened' (the default) adds nothing.
 * `target` = { conversationId, webuiId?, begun?, groups?, forkOf? (a waiting fork's source) }. → { ok: true, by: 'self' | 'opener' | 'instance' | 'groups' }
 * | { ok: false, code, why, reach? } (the refusal names the reach the grant has, and the door that widens it).
 */
function reachVerdict({ keyId = '', caller = '', target = {}, opened = [], reach = 'opened', reachRows = null, nameOf = null } = {}) {
  const t = target && typeof target === 'object' ? target : {};
  const cid = str(t.conversationId) || null, wid = str(t.webuiId) || null;
  if (!cid && !wid) return { ok: false, code: 'not_found', why: 'no conversation named' };
  if (caller && (cid ? cid === str(caller) : `webui:${wid}` === str(caller))) return { ok: true, by: 'self' };   // row B-f7b2: a copy goes by its page's name
  const rows = (Array.isArray(opened) ? opened : []).map(openedOf).filter((o) => o && o.keyId === keyId);
  // a row that has its conversation's id counts by that alone: another conversation begun in the same live session (a program started anew in its terminal) is not what the key opened
  if (rows.some((o) => openedThat(o, { cid, wid, begun: t.begun }))) return { ok: true, by: 'opener' };
  // THE ONE ADMISSION (lane grants-unify — src/grant-model.js admits): the target as the caller the grant's REACH would name
  // (B-3190: no grant row is a reach of its own — the `grants` a caller passes are not read)
  // lane lg-group-parents U3d: + the target's lineage (the ONE reader's — conversation-ops hands it)
  const facts = { conversationKeys: cid ? [cid] : [`webui:${wid}`], groupIds: (Array.isArray(t.groups) ? t.groups : []).filter(Boolean).map(String), inheritedGroupIds: Array.isArray(t.inherited) ? t.inherited.filter(Boolean).map(String) : t.inherited, groupsUnreadable: t.groupsUnreadable === true };   // the U3d read (2, 3): a lineage that could not be read is unreadable
  if (str(t.forkOf)) facts.forkOf = str(t.forkOf);   // row B-34bd: a fork that waits for its first message is out where its source is left out (grant-model)
  if (t.groupsUnreadable === true) facts.groupsUnreadable = true;   // THE STORE HELD UNREAD (lane bl-windows): the hub hands it (a fact of the target) — a reach «…, except G» never admits a target whose groups are unknown
  const r = reachOf(reach) || 'opened';   // an unknown reach reads as the narrowest
  // the reach this use rides (`reachRows`, the riding grants' rows — useVerdict's), else the summary mapped
  const rrows = (Array.isArray(reachRows) ? reachRows : [reachRowOf({ reach: r })]).filter(Boolean);
  const rv = GM.admits(rrows, facts);
  if (rv.ok) return { ok: true, by: rv.via === 'everyone' ? 'instance' : 'groups' };
  if (rv.code === 'excepted') return { ok: false, code: 'excepted', reach: reachKind(r), why: `the owner left that conversation out of this grant's reach (an exception on the key's row in the Vault window) — ask the owner to lift it${GM.archivedWords(rv, nameOf)}` };
  // THE STORE HELD UNREAD (the hold's law, 主开发 2026-11-19 05:42Z): a target whose Task Groups are unknown is refused BY NAME — never «not in the groups»
  // lane lg-group-parents U3d (its read, 2): a target whose PARENTS could not be read lands here too — a parent's «除了» still leaves the child's conversation out (restack 415)
  if (rv.code === 'groups_unreadable') { const unread = reachUnread(rv, t.folderUnknown); return { ok: false, code: 'groups_unreadable', reach: reachKind(r), unread, why: `${unread.cause}, so whether this grant reaches that conversation is unknown — nothing was done${unread.again ? `; ${unread.again}` : ''}` }; }
  const kind = reachKind(r);
  return { ok: false, code: 'not_granted', reach: kind, why: kind === 'groups'
    ? `that conversation is not in the Task Groups this grant reaches (${r.taskGroups.join(', ')}) and the key did not open it — widen the grant's reach on the key's row in the Vault window (整个 VibeSpace)`
    : 'the key did not open that conversation — this grant reaches only what the key opened and the caller itself; widen its reach on the key\'s row in the Vault window (这些岗位的会话 / 整个 VibeSpace)' };
}

/**
 * THE JUDGMENT OF ONE USE (on the hub, before anything runs). `key` = the key named / chosen (null = none), `grants` =
 * every grant of the store, `subject` = the caller (`session:<id>` or `external`), `subjectGroups` = the Task Group ids the
 * caller belongs to (a session), `subjectGroupsUnreadable` = those could not be read (lane key-grant-everyone r2: a grant
 * a Task Group decides — in `to` or in «除了» — is then `groups_unreadable`, never judged against []; any other grant that
 * admits still counts), `subjectLive` = the caller's conversation still runs, `vaultState` = the vault's state.
 * → { ok: true, grant, via, spend, reach } (`spend` = a once-grant this use consumes; `reach` = the reach this use rides — the
 * widest of the caller's always-grants, else the once-grant's — lane key-instance-scope; `via` = how specific the admitting
 * grant is: 'conversation' › 'group' › 'everyone', B-3190) | { ok: false, code } — in this order: the vault (everything stops
 * while it is locked), the key, its scope, the caller, the grant.
 */
function useVerdict({ key = null, grants = [], subject = '', subjectGroups = [], subjectGroupsUnreadable = false, subjectInherited = [], subjectForkOf = null, subjectLive = true, verb = '', vaultState = 'locked' } = {}) {
  if (vaultState !== 'unlocked') return { ok: false, code: 'vault_locked' };
  const k = keyOf(key);
  if (!k) return { ok: false, code: 'not_granted' };
  if (k.revokedAt) return { ok: false, code: 'key_revoked' };
  if (!scopeOf(verb) || !k.scopes.includes(verb)) return { ok: false, code: 'verb_not_in_scope' };
  const external = subject === 'external';
  if (!external && (!/^session:/.test(str(subject)) || !isSubject(subject))) return { ok: false, code: 'not_granted' };
  if (!external && !subjectLive) return { ok: false, code: 'subject_ended' };
  // an outside caller is judged by `external` grants ONLY; a conversation by THE ONE ADMISSION over each grant's use row
  // (lane grants-unify: its own conversation, one of its Task Groups, All agents — minus the members the owner left out) — never the other's
  const facts = { conversationKeys: [str(subject).slice('session:'.length)], groupIds: Array.isArray(subjectGroups) ? subjectGroups : [], inheritedGroupIds: subjectInherited, groupsUnreadable: !!subjectGroupsUnreadable, forkOf: subjectForkOf };   // lane lg-group-parents U3d: + the caller's lineage; row B-f7b2: + what a copy is made of
  const cands = [];
  let excepted = false, could = null, onlyHeld = null;   // the chain's cure (B): the «仅本组» entry that held this caller (a child) out
  for (const g of (Array.isArray(grants) ? grants : []).map(grantOf)) {
    if (!g || g.keyId !== k.id) continue;
    if (external) { if (g.subject === 'external') cands.push({ g, via: 'external' }); continue; }
    if (g.subject === 'external') continue;
    const v = GM.admits([useRowOf(g)].filter(Boolean), facts);
    const canAdmit = !(g.mode === 'once' && g.spentAt);   // B-3190 follow-up: a spent once-grant can never admit — it decides nothing, excepted or undecided
    if (v.ok) cands.push({ g, via: v.via, inherited: v.inherited === true }); else if (v.code === 'excepted' && canAdmit) excepted = excepted || v;
    else if (v.code === 'not_granted' && v.only && canAdmit && !onlyHeld) onlyHeld = { kind: 'group', id: v.only.id };   // the chain's cure (B)
    // B-3190 r1: a grant a Task Group decides, not judged (the groups unreadable), counts only when it COULD be used — a spent
    // once-grant could not, read or not; `could` = the best of them (how specific it could be, its mode) — pickKey's question
    else if (v.code === 'groups_unreadable' && canAdmit) { const c = { spec: viaRank(undecidedVia(g)), always: g.mode === 'always', ...(v.entry ? { waits: v } : {}) }; if (!could || c.spec > could.spec || (c.spec === could.spec && c.always && !could.always)) could = c; }
  }
  const unreadable = !!could, cx = could ? { could, ...(could.waits ? { left: could.waits } : {}) } : {};   // row B-96a4: `left` = the verdict of one group still being read (the door says it by GM.unreadWhy)
  if (!cands.length) return { ok: false, code: unreadable ? 'groups_unreadable' : excepted ? 'excepted' : 'not_granted', ...cx, ...(!unreadable && excepted && (excepted.archived || GM.copyWords(excepted, subjectForkOf)) ? { left: excepted } : {}), ...(!unreadable && !excepted && onlyHeld ? { only: onlyHeld } : {}) };   // row B-96a4: `left` = the model's verdict where an archived group is why (the door says it by GM.archivedWords), or what a copy is made of (copyWords)
  // B-3190: the MOST SPECIFIC grant is the one this use rides — the caller's own › a Task Group's › All agents' (a stable sort:
  // the store's order breaks a tie). A released once-grant to All agents is no longer spent by the call the owner's «Allow once»
  // answered (key-grant-everyone r2's minor: the grant the answer wrote stayed unspent, the next open ran with no card)
  const bySpec = cands.slice().sort((a, b) => viaRank(b.via, b.inherited) - viaRank(a.via, a.inherited));   // lane lg-group-parents U3d (its read, 1): a parent's grant after the own group's
  // `spec` = the KEY's claim on this caller: its most specific grant that can be used (any mode — the caller's own once-grant
  // makes the key the caller's own even while an «Always» to All agents is the one ridden; r1: ranking by the ridden one was
  // not monotonic — adding an All-agents «Always» to a key made it lose to a Task Group's key)
  const usable = bySpec.filter((c) => c.g.mode === 'always' || !c.g.spentAt), spec = usable.length ? viaRank(usable[0].via, usable[0].inherited) : -1;
  const always = bySpec.filter((c) => c.g.mode === 'always');
  if (always.length) return { ok: true, grant: always[0].g, via: always[0].via, spec, spend: false, reach: widestReach(always.map((c) => c.g.reach)), reachRows: always.map((c) => reachRowOf(c.g)).filter(Boolean), ...cx };
  const once = bySpec.find((c) => c.g.mode === 'once' && !c.g.spentAt);
  if (once) return { ok: true, grant: once.g, via: once.via, spec, spend: true, reach: once.g.reach, reachRows: [reachRowOf(once.g)].filter(Boolean), ...cx };
  // B-3190 (r2's minor): every grant that admits is a SPENT once-grant and a grant a Task Group decides could not be judged ⇒
  // groups_unreadable by name (that grant may admit the moment the groups read) — never a first-use card
  return { ok: false, code: unreadable ? 'groups_unreadable' : 'once_spent', ...cx };
}
/** How SPECIFIC an admission is — the grant model's own order (GM.specificityOf: its own › a Task Group's › All agents'), read,
 *  never restated (B-3190 follow-up); anything else ranks last. */
const viaRank = (via, inherited = false) => GM.specificityOf(via, inherited);   // lane lg-group-parents U3d: + a parent's group (the model's `inherited`)
/** An undecided grant (a Task Group decides it, the groups unreadable) at best: a Task Group's when its row names one, else All agents'. */
const undecidedVia = (g) => { const n = GM.normRow(useRowOf(g)); return n && n.ok && n.row.to.some((e) => e.kind === 'group') ? 'group' : 'everyone'; };

/** the key a call names: by its id, else by its name (of two that share one, the key that stands) → the record | null */
function keyNamed(keys, want) {
  const w = str(want).trim(); if (!w) return null;
  return keys.find((x) => x.id === w) || keys.filter((x) => x.name === w).sort((a, b) => (a.revokedAt ? 1 : 0) - (b.revokedAt ? 1 : 0))[0] || null;
}
/**
 * WHICH KEY a use names: `want` = the caller's `--key` (an id or a name; null = let the hub choose). → { ok: true, key, ask }
 * (`ask` = no grant covers the caller yet — the first-use card may ask for this key) | { ok: false, code }.
 * Without `want`: a key that already lets this caller use the verb wins — the MOST SPECIFIC grant first (the caller's own ›
 * a Task Group's › All agents', B-3190), then an `always` grant, then the oldest key; else the ONE live key whose scope holds
 * the verb is asked for; none ⇒ not_granted; several ⇒ key_ambiguous (`names`). The caller's Task Groups unreadable and a key
 * they decide in the running ⇒ groups_unreadable (`names`), unless the caller's own grant wins whatever they read.
 */
function pickKey({ keys = [], grants = [], want = null, subject = '', subjectGroups = [], subjectGroupsUnreadable = false, subjectInherited = [], subjectForkOf = null, verb = '' } = {}) {
  const all = (Array.isArray(keys) ? keys : []).map(keyOf).filter(Boolean);
  const live = all.filter((k) => !k.revokedAt && k.scopes.includes(verb));
  if (want != null && want !== '') {
    const k = keyNamed(all, want);
    return k ? { ok: true, key: k, ask: false } : { ok: false, code: 'not_found' };
  }
  const judged = live.map((k) => ({ k, v: useVerdict({ key: k, grants, subject, subjectGroups, subjectGroupsUnreadable, subjectInherited, subjectForkOf, verb, vaultState: 'unlocked' }) }));
  const granted = judged.filter((x) => x.v.ok);
  // a key a Task Group decides, not judged (the caller's groups could not be read)
  const undecided = judged.filter((x) => !x.v.ok && x.v.code === 'groups_unreadable'), unread = undecided.map((x) => x.k.name).slice(0, 20);
  // row B-96a4: the verdict of one group still being read, where that is what a key waits on (the engine says it by GM.unreadWhy)
  const leftWaiting = (xs) => { const x = xs.find((o) => o.v.could && o.v.could.waits); return x ? { left: x.v.could.waits } : {}; };
  if (granted.length) {
    // B-3190 (key-grant-everyone's acceptance): it ranked by key age alone — an older All-agents / Task Group key overrode a
    // conversation's own key, with that key's reach and limits, on every call without --key. A key's rank = [how specific
    // its claim is (`spec`), «Always» ridden, older]
    const rank = (spec, always, k) => [spec, always ? 1 : 0, -(k.createdAt || 0)];
    const above = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
    const rk = (x) => rank(x.v.spec, x.v.grant.mode === 'always', x.k);
    const pick = granted.sort((a, b) => above(rk(b), rk(a)))[0];
    // an undecided grant that would OUTRANK the pick once the groups read ⇒ said by name — never a quiet pick of another
    // key's reach and limits (r1: one that could not outrank it — spent, or below it — refuses nothing)
    const over = judged.filter((x) => x !== pick && x.v.could && above(rank(x.v.could.spec, x.v.could.always, x.k), rk(pick)) > 0);
    if (over.length) return { ok: false, code: 'groups_unreadable', names: over.map((x) => x.k.name).slice(0, 20), ...leftWaiting(over), works: { id: pick.k.id, name: pick.k.name } };   // r2: the key granted to the caller NOW — the door that works without waiting (r3: by id — names are not unique)
    return { ok: true, key: pick.k, ask: false };
  }
  if (live.length === 1) return { ok: true, key: live[0], ask: true };
  if (!live.length) {
    // lane key-folder-picker-all: a verb the owner took off the keys THIS caller holds is refused by name (verb_not_in_scope,
    // the keys named) — never a not_granted that reads as «ask for a grant»
    const held = all.filter((k) => !k.revokedAt && useVerdict({ key: k, grants, subject, subjectGroups, subjectGroupsUnreadable, subjectInherited, subjectForkOf, verb: k.scopes[0], vaultState: 'unlocked' }).ok);
    return held.length ? { ok: false, code: 'verb_not_in_scope', names: held.map((k) => k.name).slice(0, 20) } : { ok: false, code: 'not_granted' };
  }
  // B-3190 (r2's minor): several keys hold the verb, one a Task Group decides could not be judged ⇒ said by name — key_ambiguous
  // steered the caller to --key a key the owner never granted (a first-use card) when the undecided one may admit it
  if (unread.length) return { ok: false, code: 'groups_unreadable', names: unread, ...leftWaiting(undecided) };
  return { ok: false, code: 'key_ambiguous', names: live.map((k) => k.name).slice(0, 20) };
}

/**
 * A NEW KEY's plan (the engine seals `value` as the vault entry `entry`, writes `record` — which keeps only the digest —
 * and forgets the value). `randomBytes(n)` / `sha256(text)` are injected (this module brings no crypto: the browser bundle
 * reads it too). → { ok, record, value, entry } | { ok: false, code: 'bad_args', why }.
 */
const NO_PLAN = 'a team\'s key keeps the line its person confirmed for each agent and folder: without one no worker starts';
function mintPlan({ name, scopes, limits, by = 'user', now = 0, randomBytes, sha256, team = null, plan = null } = {}) {   // `team`: the ready-made team whose key it is, `plan`: the lines its person confirmed (row B-5418); only its own door names them
  if (typeof randomBytes !== 'function' || typeof sha256 !== 'function') throw new TypeError('mintPlan: randomBytes and sha256 are injected');
  const n = clean(name, NAME_MAX + 1);
  if (!n) return bad('a key needs a name');
  if (n.length > NAME_MAX) return bad(`a key's name is at most ${NAME_MAX} characters`);
  const sc = scopesPlan(scopes);
  if (!sc.ok) return sc;
  if (team && !(Array.isArray(plan) && plan.length)) return bad(NO_PLAN);
  const lim = limitsPlan(limits === undefined ? {} : limits, sc.scopes, { team: !!team });   // a fresh key: the owner picks (no folder and no account until then)
  if (!lim.ok) return lim;
  const id = 'ak-' + Buffer.from(randomBytes(6)).toString('hex');
  const value = VALUE_PREFIX + Buffer.from(randomBytes(32)).toString('base64url');
  const digest = str(sha256(value));
  return { ok: true, value, entry: entryOf(id), record: { id, name: n, scopes: sc.scopes, createdAt: Number(now) || 0, createdBy: clean(by, 60) || 'user', revokedAt: null, lastUsedAt: null, digest, limits: lim.limits, ...(team ? { team, plan } : {}) } };
}
/** THE SCOPE RULE of a mint AND an edit: the verbs a key holds are ⊆ the closed table, at least one, each once → { ok,
 *  scopes } in the table's order | bad_args naming the verb (never dropped — what is stored is what the owner picked). */
function scopesPlan(scopes) {
  const sc = (Array.isArray(scopes) ? scopes : []).filter((v, i, a) => a.indexOf(v) === i);
  if (!sc.length) return bad('a key needs at least one verb');
  const unknown = sc.find((v) => !VERBS.includes(v));
  if (unknown) return bad(`no such verb "${clean(unknown, 60)}" (one of: ${VERBS.join(', ')})`);
  return { ok: true, scopes: VERBS.filter((v) => sc.includes(v)) };
}
/**
 * 编辑… — A KEY EDITED AFTER MINTING (lane key-folder-picker-all): `scopes` / `limits` undefined = the key's own. The SAME
 * rules as the mint (scopesPlan + limitsPlan over the new scopes: a key that now opens conversations names its folders);
 * the value, the digest and the grants are not the plan's to touch. → { ok, scopes, limits, added, removed } (added /
 * removed in the table's order) | bad_args.
 */
function editPlan(key, { scopes, limits, plan } = {}) {   // `plan`: a team's key alone (row B-5418)
  const k = keyOf(key);
  if (!k) return bad('not a key');
  const sc = scopes === undefined ? { ok: true, scopes: k.scopes } : scopesPlan(scopes);
  if (!sc.ok) return sc;
  if (plan !== undefined && !(k.team && Array.isArray(plan) && plan.length)) return bad(k.team ? NO_PLAN : 'only a team\'s key keeps lines');
  // a page or a script from before a bound knows nothing of it and leaves it out: what the key has stands (said away only by its own word, LIMITS_SPARE)
  const kept = limits && typeof limits === 'object' && !Array.isArray(limits) && k.limits ? Object.fromEntries(Object.keys(LIMITS_SPARE).filter((f) => limits[f] === undefined && k.limits[f] !== undefined).map((f) => [f, k.limits[f]])) : {};
  const lim = limitsPlan(limits === undefined ? k.limits : limits && typeof limits === 'object' && !Array.isArray(limits) ? { ...limits, ...kept } : limits, sc.scopes, { team: !!k.team });
  if (!lim.ok) return lim;
  return { ok: true, scopes: sc.scopes, limits: lim.limits, ...(k.team ? { plan: plan === undefined ? k.plan : plan } : {}), added: sc.scopes.filter((v) => !k.scopes.includes(v)), removed: k.scopes.filter((v) => !sc.scopes.includes(v)) };
}
/** The audit line's words for an edit of the verbs: «scopes changed by the owner: +feedback.handled +feedback.list -x». */
const scopesChangeWords = ({ added = [], removed = [] } = {}) => `scopes changed by the owner: ${[...added.map((v) => `+${v}`), ...removed.map((v) => `-${v}`)].join(' ')}`.trim();
const entryOf = (keyId) => `${ENTRY_PREFIX}${keyId}`;
const keyIdOfEntry = (entry) => { const s = str(entry); return s.startsWith(ENTRY_PREFIX) && KEY_ID_RE.test(s.slice(ENTRY_PREFIX.length)) ? s.slice(ENTRY_PREFIX.length) : null; };
/** The spend identity of a key (a billed verb is charged to it — src/server/spend-guard.js, L2). */
const identityOf = (keyId) => `automation:${keyId}`;

// ── LIMITS (lane automation-open-limits — the q-048 verify's M2: an open key had NO bounds — any cwd incl. `/` and an
// unnormalized `/tmp/../etc`, any account, any model, bypassPermissions, terminal — the grant was the only fence) ──
const LIMIT_FIELDS = Object.freeze(['cwdRoots', 'agents', 'accounts', 'permissionModes', 'models', 'modes', 'running']);
/** One refusal code per field (403 at the door — CODES below). */
const LIMIT_CODES = Object.freeze({ cwdRoots: 'cwd_outside_roots', agents: 'agent_not_allowed', accounts: 'account_not_allowed', permissionModes: 'permission_not_allowed', models: 'model_not_allowed', modes: 'mode_not_allowed', running: 'running_full' });
/** row B-5418 (U3): the two a key may have or not. Not there = no such bound, as every key before them; a value nobody can read is the NARROW one (no agent, no place), never none */
const LIMITS_SPARE = Object.freeze({ agents: 'any', running: null });   // field → what takes the bound away (the owner's word; it is not stored)
const OPEN_MODES = Object.freeze(['chat', 'terminal']);
const HARNESS_DEFAULT = 'default';     // a permission mode / model the open did not name: the harness's own choice (no flag)
const SUBSCRIPTION = 'subscription';   // the CLI's own login — the account an open bills when it names none and no default is set
const ROOTS_MAX = 20, LIMIT_LIST_MAX = 50, PATH_MAX = 4096, RUNNING_MAX = 500;
const ACCOUNT_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;            // an account / pool id (src/conversation-spec.js)
const LIMIT_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:\-[\]]{0,79}$/;      // a permission-mode id (and the rule a limit's MODELS were saved under up to 2.369.456)
/** THE RULES A SAVE JUDGES BY, read by a door that OFFERS ids (主开发 r15076; conversation-ops limitChoices): what a page offers is what a
 *  save takes. A permission mode is judged by LIMIT_ID_RE; a MODEL by the one rule every door asks (主开发 r15085: src/model-providers.js
 *  namedModel — provider/model is a name), exact: never trimmed into another text. */
const limitIdOk = (v) => typeof v === 'string' && LIMIT_ID_RE.test(v);
const limitModelOk = (v) => typeof v === 'string' && namedModel(v) === v;
/** A STORED limit's model: a name by today's rule, or by the rule it was saved under — such a one keeps its text (the window shows it, the
 *  next save refuses it by name), never dropped in silence (r15085). */
const heldModelOk = (v) => limitModelOk(v) || limitIdOk(v);
const PATH_BAD_RE = /[\u0000-\u001f\u007f\u2028\u2029]/;
/** 「所有路径」 (lane key-folder-picker-all): the root `/` — any folder on this instance, the owner's home included. Not a new
 *  verdict: `/` was always a valid root (a root covers its subfolders); the window writes exactly `['/']` for it. */
const ALL_PATHS = '/';
const allPaths = (limits) => { const L = limitsOf(limits); return !!L && L.cwdRoots.includes(ALL_PATHS); };
/** A FRESH key's limits: no folder and no account until the owner picks them; the harness's own permission mode; any
 *  model; chat only. */
const DEFAULT_LIMITS = Object.freeze({ cwdRoots: Object.freeze([]), accounts: Object.freeze([]), permissionModes: Object.freeze([HARNESS_DEFAULT]), models: 'any', modes: Object.freeze(['chat']) });
/** An absolute path, lexically normalized (`.` / `..` / `//` folded — `/tmp/../etc` is `/etc`); null = not absolute. */
function normPath(p) {
  const s = str(p);
  if (!s.startsWith('/') || s.length > PATH_MAX || PATH_BAD_RE.test(s)) return null;
  const out = [];
  for (const part of s.split('/')) { if (!part || part === '.') continue; if (part === '..') out.pop(); else out.push(part); }
  return '/' + out.join('/');
}
/** `p` is `root` or below it (both normalized). */
const within = (p, root) => root === '/' || p === root || p.startsWith(root + '/');
/** A record's limits → their shape (named fields only; a malformed entry is dropped) | null (not an object). */
function limitsOf(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const ids = (v, takes) => (Array.isArray(v) ? v : []).map(str).filter((x, i, a) => takes(x) && a.indexOf(x) === i).slice(0, LIMIT_LIST_MAX);
  return {
    cwdRoots: (Array.isArray(raw.cwdRoots) ? raw.cwdRoots : []).map(normPath).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, ROOTS_MAX),
    accounts: raw.accounts === 'any' ? 'any' : ids(raw.accounts, (x) => ACCOUNT_RE.test(x)),
    permissionModes: ids(raw.permissionModes, limitIdOk),
    models: raw.models === 'any' ? 'any' : ids(raw.models, heldModelOk),
    modes: OPEN_MODES.filter((m) => Array.isArray(raw.modes) && raw.modes.includes(m)),
    ...(raw.agents === undefined || raw.agents === LIMITS_SPARE.agents ? {} : { agents: ids(raw.agents, limitIdOk) }),
    ...(raw.running === undefined || raw.running === LIMITS_SPARE.running ? {} : { running: Number.isInteger(raw.running) && raw.running >= 1 && raw.running <= RUNNING_MAX ? raw.running : 0 }),
  };
}
/**
 * THE OWNER'S PICK (the mint and the 边界… doors) → { ok, limits } | bad_args naming the field. Strict: an unknown field or a
 * malformed entry is refused by name (never dropped — what is stored is what he picked); a field left out takes the fresh
 * key's default. A key that holds conversations.open must name at least one folder, its accounts (or any), a permission
 * mode, its models (or any) and a mode — a key that can open nothing is refused at the door, not discovered at the first call.
 */
function limitsPlan(raw, scopes = [], { team = false } = {}) {   // `team` (row B-5418): what its workers may do without asking is the lines beside the limits, so no list of modes stands here and none can be named for another
  const a = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null;
  if (!a) return bad(`the limits are an object {${LIMIT_FIELDS.join(', ')}}`);
  for (const k of Object.keys(a)) if (!LIMIT_FIELDS.includes(k)) return bad(`unknown limit "${clean(k, 40)}" (one of: ${LIMIT_FIELDS.join(', ')})`);
  const v = { ...DEFAULT_LIMITS, ...(team ? { permissionModes: [] } : {}), ...Object.fromEntries(Object.entries(a).filter(([, x]) => x !== undefined)) };
  const listOf = (k, takes, what, { any = false, max = LIMIT_LIST_MAX } = {}) => {
    if (any && v[k] === 'any') return null;
    if (!Array.isArray(v[k])) return bad(`${k} is a list${any ? ' or "any"' : ''}`);
    if (v[k].length > max) return bad(`${k} holds at most ${max}`);
    const badOne = v[k].find((x) => typeof x !== 'string' || !takes(x));
    return badOne === undefined ? null : bad(`${k}: "${asked(badOne, MODEL_NAME_MAX)}" is not ${what}`);
  };
  const e = (() => {
    if (!Array.isArray(v.cwdRoots)) return bad('cwdRoots is a list of absolute folders');
    if (v.cwdRoots.length > ROOTS_MAX) return bad(`cwdRoots holds at most ${ROOTS_MAX}`);
    const badRoot = v.cwdRoots.find((r) => normPath(r) === null);
    if (badRoot !== undefined) return bad(`cwdRoots: "${clean(badRoot, 80)}" is not an absolute folder`);
    return listOf('accounts', (x) => ACCOUNT_RE.test(x), 'an account or pool id', { any: true })
      || listOf('permissionModes', limitIdOk, 'a permission mode')
      || listOf('models', limitModelOk, 'a model id', { any: true })
      || listOf('modes', (x) => OPEN_MODES.includes(x), 'chat or terminal')
      || (v.agents === undefined ? null : listOf('agents', limitIdOk, 'an agent', { any: true }) || (Array.isArray(v.agents) && !v.agents.length ? bad('agents names at least one agent, or any') : null))
      || (v.running === undefined || v.running === LIMITS_SPARE.running || (Number.isInteger(v.running) && v.running >= 1 && v.running <= RUNNING_MAX) ? null : bad(`running is a whole number from 1 to ${RUNNING_MAX}, or null for no such limit`));
  })();
  if (e) return e;
  const lim = limitsOf(v);
  if ((Array.isArray(scopes) ? scopes : []).includes('conversations.open')) {
    if (!lim.cwdRoots.length) return bad('a key that opens conversations names at least one folder they may open in');
    if (lim.accounts !== 'any' && !lim.accounts.length) return bad('a key that opens conversations names the accounts they may use (or any)');
    if (team ? lim.permissionModes.length : !lim.permissionModes.length) return bad(team ? 'a team\'s key lists no permission mode: what a worker may do without asking is the line its person confirmed' : `a key that opens conversations names at least one permission mode (${HARNESS_DEFAULT} = the harness's own)`);
    if (lim.models !== 'any' && !lim.models.length) return bad('a key that opens conversations names its models (or any)');
    if (!lim.modes.length) return bad('a key that opens conversations names chat, terminal or both');
  } else if ((Array.isArray(scopes) ? scopes : []).includes('conversations.resume') && !team && !lim.permissionModes.length) return bad('a key that resumes conversations names at least one permission mode');
  return { ok: true, limits: lim };
}
// ── A KEY SAVED OVER THE LISTS ITS PAGE READ (row B-acf4; the law: src/list-stamp.js) ──
/** The facts a key's stamp is made of: its verbs and each limit (a list by its members; «any» and an empty list each by a line of its own kind). */
function keyFacts(key) {
  const k = keyOf(key); if (!k) return [];
  const ofLimit = (f) => { const v = k.limits[f]; return v === undefined ? [] : !Array.isArray(v) ? [[f, null, String(v)]] : v.length ? v.map((x) => [f, x]) : [[f]]; };   // (a bound the key does not have says nothing: the stamp of such a key is the one it had before that bound was known)
  return [...k.scopes.map((v) => ['verb', v]), ...LIMIT_FIELDS.flatMap(ofLimit), ...(k.plan || []).map((l) => ['line', JSON.stringify(l)])];
}
const keyStamp = (key) => stampOf(keyFacts(key));
const ANY_LIMITS = Object.freeze({ cwdRoots: Object.freeze([ALL_PATHS]), accounts: 'any', permissionModes: Object.freeze([HARNESS_DEFAULT]), models: 'any', modes: OPEN_MODES });
const ASKED_AS = Object.freeze({ agents: 'backend', accounts: 'accountId', permissionModes: 'permissionMode', models: 'model', modes: 'mode' });   // a limit → what an open says of it
const ONE_MORE = 'one-that-no-list-names';
/**
 * WHAT WOULD `next` LET THROUGH THAT THE STANDING KEY REFUSES (主开发 r16933) → by name, [] = nothing: such a save only takes away. Each limit is asked of the judge of the opens itself
 * (openLimitsVerdict, runningVerdict), one at a time beside limits that refuse nothing: for every value the new list names, and where it names none because it bounds nothing, for one
 * that no list names. So what an empty list, «any» or a bound left out means is the judge's word, not read here. Judged whatever verbs the key holds: a wider list stays with
 * the key and counts the day the verb comes. A permission mode the standing list does not name is given, a narrower one too: the judge knows no order of them.
 * `realpath` (injected, as the judge's): a folder below a standing one is no more than that one only by its REAL path; not known (none injected, a folder that is not there) it is given.
 */
function keyGives(standing, next, { realpath = null } = {}) {
  const was = keyOf(standing), to = keyOf(next); if (!was || !to) return ['key'];
  const out = to.scopes.filter((v) => !was.scopes.includes(v)).map((v) => `verb ${v}`), L = was.limits, N = to.limits;
  const passes = (lim, f, say, how) => openLimitsVerdict({ ...ANY_LIMITS, [f]: lim[f] }, { cwd: ALL_PATHS, ...say }, how).ok;
  for (const r of N.cwdRoots) if (!L.cwdRoots.includes(r) && !L.cwdRoots.includes(ALL_PATHS) && !(typeof realpath === 'function' && passes(L, 'cwdRoots', { cwd: r }, { realpath }))) out.push(`cwdRoots ${r}`);
  for (const [f, says] of Object.entries(ASKED_AS)) for (const v of Array.isArray(N[f]) ? N[f] : [ONE_MORE]) if (passes(N, f, { [says]: v }) && !passes(L, f, { [says]: v })) out.push(`${f} ${v === ONE_MORE ? 'any' : v}`);
  if (L.running !== undefined && !runningVerdict(N, Array(L.running).fill('-'))) out.push('running');   // as many as the standing number run: the standing key starts no more
  const had = new Set((was.plan || []).filter(Boolean).map(lineText));   // (by what is judged of a line: how many rules a person has in the settings moves none)
  const lines = (to.plan || []).filter(Boolean), stay = new Set(lines.map(lineText));
  for (const l of lines) if (!had.has(lineText(l))) out.push(`line ${str(l.agent)}`);
  for (const l of (was.plan || []).filter(Boolean)) if (l.folder && !stay.has(lineText(l)) && lines.some((o) => lineAbove(l, o))) out.push(`line ${str(l.agent)}`);   // the nearest folder's line answers (src/team-line.js planVerdict): without it, its folder starts under the one above
  return out;
}
/** a line of a team's key by what a start is JUDGED by (src/team-line.js movedFrom), as text: how many rules each settings file holds, a person's own among them, is only drawn beside it, and so is who turned a mode off, and the
 *  name of the file that set it */
const lineText = ({ layers, off, ...l }) => JSON.stringify({ ...l, layer: l.layer ? { id: l.layer.id } : null });
/** is `o` a line of that agent for a folder above `l`'s: the one that answers for that folder where `l` is gone (the nearest folder's line does: src/team-line.js planVerdict) */
const lineAbove = (l, o) => o.agent === l.agent && !!o.folder && o.folder !== l.folder && within(l.folder, o.folder);
/** WHAT BOTH OF TWO RECORDS OF ONE KEY LET THROUGH (row B-574d: what stands of an edit whose write did not land) → `key` itself where it lets nothing through that `than` does not, else a copy with the verbs, the
 *  limits and a team's lines that stand in both. As the judges read them: an empty list lets nothing through, «any», all paths and a bound that is not there everything, and of two numbers the smaller one
 *  holds; a folder below another one is no less than it by its name alone (keyGives), so it does not stand; a line stands by what is judged of it (lineText); one for a folder above one whose own line does not stand goes too, else that folder would
 *  start under it. What this release does not know of stays as it is */
function narrowerKey(key, than) {
  const a = keyOf(key), b = keyOf(than); if (!a || !b) return key;
  const all = (l) => l === undefined || l === 'any' || l.includes(ALL_PATHS), both = (x, y) => (all(y) ? x : all(x) ? y : x.filter((v) => y.includes(v))), least = (x, y) => (x === undefined || y < x ? y : x);
  const scopes = both(a.scopes, b.scopes), limits = Object.fromEntries(LIMIT_FIELDS.map((f) => [f, (f === 'running' ? least : both)(a.limits[f], b.limits[f])]).filter(([, v]) => v !== undefined));
  const [had, its] = [a, b].map((k) => (k.plan || []).filter(Boolean)), stands = new Set(its.map(lineText));
  let lines = had.filter((l) => stands.has(lineText(l)));
  for (let n = -1; n !== lines.length;) { n = lines.length; const stay = new Set(lines.map(lineText)), gone = [...had, ...its].filter((l) => l.folder && !stay.has(lineText(l))); lines = lines.filter((o) => !gone.some((l) => lineAbove(l, o))); }
  if (scopes.length === a.scopes.length && lines.length === had.length && LIMIT_FIELDS.every((f) => JSON.stringify(limits[f]) === JSON.stringify(a.limits[f]))) return key;
  return { ...key, scopes: (Array.isArray(key.scopes) ? key.scopes : []).filter((v) => !VERBS.includes(v) || scopes.includes(v)), limits: { ...key.limits, ...limits }, ...(a.plan ? { plan: lines } : {}) };
}
/** …and OF A GRANT: whom it is given to, whom it leaves out, and its reach with whom that leaves out: the rows as they stand, by the one reading of a row that is saved whole (src/grant-save.js, row B-708a). */
function grantFacts(g) {
  const of = (tag, row) => rowFacts(row).map((f) => [tag, ...f]);
  return [...(g.use ? of('who', g.use) : [['who', null, str(g.subject)]]), ...(g.reachRow ? of('reach', g.reachRow) : [['reach', null, reachKind(g.reach)]])];
}
const grantStamp = (g) => stampOf(grantFacts(g));
const reachRowIn = (g, reach, except = []) => { const r = reachRowFor(reach); return r ? { door: 'automation-key-reach', resource: str(g.id), to: r.to, except } : null; };
/** What another reach would let through that the standing one refuses → by name, [] = nothing. What the key opened is within every reach (reachVerdict), so back to that gives nothing. Another
 *  KIND of reach carries no exception over (the engine's setReach): whom the standing one leaves out would be within it. */
function reachGives(g, next) {
  const was = g.reachRow || reachRowIn(g, reachOf(g.reach) || 'opened');
  return rowGives(was, reachRowIn(g, next, was && reachKind(next) === reachKind(g.reach) ? was.except : [])).map((who) => `reach ${who}`);
}
/**
 * ONE LIMIT'S SET IN WORDS (lane vault-key-row-compact — the owner 2026-10-21 05:4xZ on the key row: 「授权很多的时候，这个界面需
 * 要优化一下」; its 权限模式 line named all eleven modes while 账号 / 模型 said 任何 for the same situation). `value` = the stored
 * pick (a list, or 'any'); `table` = every choice there is NOW (the harness tables' permission modes, the roster's
 * accounts, the tables' models; the modes are OPEN_MODES), null when the caller cannot say. → { any, names, n, count }:
 * 'any' — or a list holding every row of a table of two or more — is ANY (an unrestricted set is never enumerated); up to
 * NAMED_MAX picks are NAMED; more are COUNTED (the window's 「N 种」, the names in its title). Names only — the caller words
 * each one; `names` is the stored list (empty for a literal 'any').
 */
const NAMED_MAX = 3;
function limitSetView(value, table = null) {
  const list = Array.isArray(value) ? value.map(str).filter(Boolean) : [];
  const rows = Array.isArray(table) ? [...new Set(table.map(str).filter(Boolean))] : null;
  const any = value === 'any' || (!!rows && rows.length > 1 && rows.every((x) => list.includes(x)));   // a one-row table is NAMED (one name says more than «any»)
  return { any, names: list, n: list.length, count: !any && list.length > NAMED_MAX };
}
/** The limits in words (the CLI's refusal, the audit view): names only — an unrestricted set says «any» (lane
 *  vault-key-row-compact: `tables` = {permissionModes, accounts, models} — the choices there are now, when the caller has
 *  them; the modes' table is OPEN_MODES). An agent reads the names of a narrower set (it must stay inside them). */
function limitsWords(limits, tables = null) {
  const L = limitsOf(limits);
  if (!L) return 'no bounds set — every open is refused until you set them in the Vault window';
  const tb = tables && typeof tables === 'object' ? tables : {};
  const said = (v, table) => { const w = limitSetView(v, table); return w.any ? 'any' : w.names.join(', ') || 'none'; };
  // lane key-folder-picker-all: `/` is said as all paths, never a bare slash; a root covers its subfolders and says so
  const folders = L.cwdRoots.includes(ALL_PATHS) ? 'all paths' : L.cwdRoots.length ? `${L.cwdRoots.join(', ')} (with subfolders)` : 'none';
  return `folders ${folders} · accounts ${said(L.accounts, tb.accounts)} · permission modes ${said(L.permissionModes, tb.permissionModes)} · models ${said(L.models, tb.models)} · modes ${said(L.modes, OPEN_MODES)}${L.agents ? ` · agents ${L.agents.join(', ') || 'none'}` : ''}${L.running === undefined ? '' : ` · at most ${L.running} running at a time`}`;
}
/**
 * THE JUDGMENT OF AN OPEN AGAINST ITS KEY'S LIMITS (on the hub — src/server/automation-engine.js use(): after the grant,
 * BEFORE the grant is spent, the spend authorizer runs and anything spawns). `spec` = the EFFECTIVE open the hub resolved
 * — {mode, cwd, accountId, model, permissionMode}, a value the caller did not name being the one the spawn would use (the
 * hub's default account else `subscription`, the instance's default model else `default`, the harness's own permission
 * mode `default`, chat). `realpath(p)` is INJECTED (this module reads no disk): the folder's real path, null = missing.
 * → { ok: true, cwd } (`cwd` = the REAL folder — the spawn uses it, so the judged path is the opened one)
 * | { ok: false, code, field, why } — one code per field, in the
 * order folders › accounts › permission modes › models › modes. A folder is inside a root only by its REAL path: `..`
 * and a symlink out of the roots are refused `cwd_outside_roots` like any other folder outside them.
 */
function openLimitsVerdict(limits, spec = {}, { realpath = null, byLine = false } = {}) {   // `byLine` (row B-5418): a team's key; its caller judges the permission mode by the line the person confirmed
  const s = spec && typeof spec === 'object' ? spec : {};
  // q-049 M1: null / undefined / malformed limits ⇒ a FRESH key's (no folders) — every open is refused, never unbounded
  const L = limitsOf(limits) || limitsOf(DEFAULT_LIMITS);
  const no = (field, why) => ({ ok: false, code: LIMIT_CODES[field], field, why });
  const real = (p) => {
    if (typeof realpath !== 'function') return p;
    try { const r = realpath(p); return typeof r === 'string' ? normPath(r) : null; } catch { return null; }
  };
  if (!normPath(s.cwd)) return no('cwdRoots', 'a cwd is an absolute folder');
  // the path AS ASKED goes to realpath (the kernel's own reading: a symlink before a `..` is followed first); without an
  // injected realpath (the browser bundle) the lexical fold stands in
  const cwd = typeof realpath === 'function' ? real(str(s.cwd)) : normPath(s.cwd);
  const named = (words) => (words.length ? words.join(', ') : 'none');
  if (!cwd) return no('cwdRoots', `"${clean(s.cwd, 200)}" does not exist (a folder's real path decides where it is)`);
  const roots = L.cwdRoots.map(real).filter(Boolean);
  if (!roots.some((r) => within(cwd, r))) return no('cwdRoots', `"${clean(s.cwd, 200)}"${cwd !== str(s.cwd) ? ` (really ${cwd})` : ''} is outside this key's folders (${named(L.cwdRoots)})`);
  if (L.agents && !L.agents.includes(str(s.backend))) return no('agents', `the agent ${str(s.backend) || '(not named)'} is not one of this key's (${named(L.agents)})`);
  const account = str(s.accountId) || SUBSCRIPTION;
  if (L.accounts !== 'any' && !L.accounts.includes(account)) return no('accounts', `the account ${account} is not one of this key's (${named(L.accounts)})`);
  const perm = str(s.permissionMode) || HARNESS_DEFAULT;
  if (!byLine && !L.permissionModes.includes(perm)) return no('permissionModes', `the permission mode ${perm} is not one of this key's (${named(L.permissionModes)})`);
  const model = str(s.model) || HARNESS_DEFAULT;
  if (L.models !== 'any' && !L.models.includes(model)) return no('models', `the model ${model} is not one of this key's (${named(L.models)})`);
  const mode = str(s.mode) || 'chat';
  if (!L.modes.includes(mode)) return no('modes', `the mode ${mode} is not one of this key's (${named(L.modes)})`);
  return { ok: true, cwd };
}
/** HOW MANY OF A KEY'S CONVERSATIONS RUN AT ONCE (row B-5418, U3): `running` = the names of those that run now or have a place already (the hub counts: src/server/automation-engine.js
 *  placesOf). null: there is room, or the key has no such bound; else the refusal, which names who has the places */
function runningVerdict(limits, running = []) {
  const L = limitsOf(limits); if (!L || L.running === undefined || running.length < L.running) return null;
  const names = running.slice(0, 8).map((n) => clean(n, 60)), more = running.length - names.length;
  return { ok: false, code: LIMIT_CODES.running, field: 'running', why: L.running === 0 ? 'how many of this key\'s conversations may run at a time could not be read, so none starts: the owner sets it again' : `${running.length} of ${L.running} run: ${names.join(', ')}${more > 0 ? ` and ${more} more` : ''}. A place is free when one of them has ended` };
}

/**
 * q-049 M2 — `default` IS NOT A CAP (lane automation-open-permission-resolve). A key listing `default` lets an open name no
 * permission mode, and the CLI's own three-layer config then decides what runs — bypassPermissions included. So the hub
 * RESOLVES it (src/server/permission-rules.js resolveDefaultMode over the REAL folder the folder judge passed — the project
 * layer follows the cwd, hence AFTER openLimitsVerdict) and judges the RESOLVED mode against the key's list. `resolved` =
 * {ok, mode, layer: {short, file} | null, disabledBy, cwd} (PURE src/permission-rules.js claudeDefaultMode); null or
 * `ok: false` = nothing resolved (no resolver wired, another harness): the harness's own `default` stands, as
 * openLimitsVerdict already judged it. ONE «not ok» REFUSES (lane bl-design): `settings-unread`, a file the CLI may read and the hub did not, so what
 * would run is not known. → { ok: true, mode, resolved } | { ok: false, code: 'permission_not_allowed', field:
 * 'permissionModes', why, resolved } — the why names the resolved mode and the layer that set it:
 * «the CLI's own setting (project, /x/.claude/settings.json) is bypassPermissions; this key allows default, acceptEdits».
 */
function permissionResolvedVerdict(limits, resolved) {
  const L = limitsOf(limits) || limitsOf(DEFAULT_LIMITS);
  const r = resolved && typeof resolved === 'object' && resolved.ok === true ? resolved : null;
  if (!r && resolved && resolved.reason === 'settings-unread') {
    const at = resolved.layer && typeof resolved.layer === 'object' ? resolved.layer : {};
    return { ok: false, code: LIMIT_CODES.permissionModes, field: 'permissionModes', why: `the CLI's own setting is not known: ${clean(at.file, 300) || 'a settings file'} was not read (${clean(resolved.note, 160) || 'no reason given'}); this key allows ${L.permissionModes.join(', ')}`, resolved: { ...resolved, mode: null } };
  }
  if (!r) return { ok: true, mode: HARNESS_DEFAULT, resolved: null };
  const mode = str(r.mode).trim() || HARNESS_DEFAULT;
  if (L.permissionModes.includes(mode)) return { ok: true, mode, resolved: r };
  const layer = r.layer && typeof r.layer === 'object' ? r.layer : null;
  const where = layer ? `${clean(layer.short || layer.id, 20).toLowerCase() || 'a layer'}, ${clean(layer.file, 300) || clean(r.cwd, 300) || 'no file'}` : 'built-in';
  return { ok: false, code: LIMIT_CODES.permissionModes, field: 'permissionModes', why: `the CLI's own setting (${where}) is ${clean(mode, 40)}; this key allows ${L.permissionModes.join(', ')}`, resolved: r };
}

// ── THE KEY ROW, BOUNDED (lane vault-key-row-compact — the owner 2026-10-21: two grants already made a wall of text; twelve
// would be a screen tall). The row's head counts (「N 个动作」 · 「授权给 N 个」), the verbs open grouped by FAMILY, the grants
// open as a bounded list (groups, then running conversations, then ended ones — each by name) with ONE cleanup door.
/** The verbs' FAMILIES — the closed table's own groups, by a verb's first word (the verbs popover's heads). */
const FAMILIES = Object.freeze([
  Object.freeze({ id: 'conversations', label: 'Conversations' }),
  Object.freeze({ id: 'groups', label: 'Agent groups' }),
  // ui-words: a t() key — the popover's family head (zh / ja rows exist); the manager design's piece 7: jobs.wakeGrant
  Object.freeze({ id: 'jobs', label: 'Background Work' }),
  Object.freeze({ id: 'feedback', label: 'Feedback' }),
  Object.freeze({ id: 'browsers', label: 'Browsers' }), // ui-words: a t() key the Vault window words (zh / ja rows) — lane browsers-stop (majordomo piece 6)
]);
const familyOf = (verb) => { const f = str(verb).split('.')[0]; return FAMILIES.some((x) => x.id === f) ? f : 'other'; };
/** A key's verbs grouped by family, in the table's order → [{ id, label, verbs: [verb…] }] (a family it holds none of is absent). */
function verbFamilies(scopes) {
  const held = SCOPES.map((s) => s.verb).filter((v) => (Array.isArray(scopes) ? scopes : []).includes(v));
  return [...FAMILIES, { id: 'other', label: 'Other' }].map((f) => ({ id: f.id, label: f.label, verbs: held.filter((v) => familyOf(v) === f.id) })).filter((f) => f.verbs.length);
}
/** A grant is ENDED when it names ONE conversation (`session:<id>`) that is not running here — `live` = the running
 *  conversations' subjects (a Set or a list). A use needs that conversation's own live session token, so the grant can
 *  never be used while the conversation is gone; a Task Group's grant never ends here. */
function grantEnded(g, live) {
  const s = str(g && g.subject);
  if (!/^session:/.test(s)) return false;
  return !(live instanceof Set ? live.has(s) : Array.isArray(live) && live.includes(s));
}
/** The grants list's ORDER: All agents FIRST (lane key-grant-everyone), then Task Groups, then running conversations, then
 *  ended ones — each by its name (the caller's words, else the subject). `rows` = [{ subject, name?, ended? }] → a new sorted list. */
function grantOrder(rows) {
  const rank = (r) => (str(r && r.subject) === EVERYONE_SUBJECT ? -1 : /^group:/.test(str(r && r.subject)) ? 0 : r && r.ended ? 2 : 1);
  const nameOf = (r) => str((r && r.name) || (r && r.subject));
  return (Array.isArray(rows) ? rows : []).slice().sort((a, b) => rank(a) - rank(b) || nameOf(a).localeCompare(nameOf(b)) || str(a.subject).localeCompare(str(b.subject)));
}
/** Did VibeSpace itself do what a line of the audit says, and nobody press for it (the grants of conversations that are gone for good, row B-2484; a key whose value had left the vault; an «allow once» that ended as the
 *  vault was locked; a take that could not be read back)? The page names it, never «You» */
const byItself = (line) => /^(?:system|hub|vault|lock|unknown)$/.test(str(line && line.by));
/** The audit note of 清理已结束的授权: what went, by subject — within the audit's 300 characters («+N more» past them). */
function pruneWords(subjects) {
  const list = (Array.isArray(subjects) ? subjects : []).map(str);
  const head = `took back ${list.length} grant${list.length === 1 ? '' : 's'} to ended conversations: `;
  let out = head;
  for (let i = 0; i < list.length; i++) {
    const more = list.length - i - 1;
    const next = `${i ? ', ' : ''}${list[i]}`;
    if ((out + next).length + (more ? ` +${more} more`.length : 0) > 300) return `${out} +${list.length - i} more`;
    out += next;
  }
  return out;
}

// ── THE MAINTAINER KEY (lane fleet-feedback-marks — the header's last row) ──
const MAINTAINER_PREFIX = 'vsmk_';
const MAINTAINER_RE = /^vsmk_[A-Za-z0-9_-]{43}$/;
const MAINTAINER_SHA_ENV = 'VIBESPACE_MAINTAINER_KEY_SHA';
const MAINTAINER_VERBS = Object.freeze(['feedback.list', 'feedback.handled']);
const MAINTAINER_SUBJECT = 'maintainer';
const MAINTAINER_NAME = 'the maintainer key';
/** The instance's maintainer sha off its env → 64 lowercase hex | null (NO key — a malformed value is none, never a wildcard). */
const maintainerShaOf = (raw) => { const s = str(raw).trim().toLowerCase(); return /^[0-9a-f]{64}$/.test(s) ? s : null; };
/** A bearer of the maintainer key's kind (the door hands it to maintainerVerdict, never to the session-token reader). */
const isMaintainerToken = (t) => str(t).startsWith(MAINTAINER_PREFIX);
/**
 * THE JUDGMENT OF ONE MAINTAINER CALL: `token` = the bearer, `sha` = the instance's env value, `verb` = what it asks;
 * `matches(token, sha)` = the constant-time compare of the token's sha256 with the sha (INJECTED — this module imports
 * nothing; the engine hands src/pairing-token.js tokenMatches). The key is judged FIRST (an unknown bearer learns nothing
 * of the table), then the closed list of two. → { ok: true, subject: 'maintainer', reach: 'instance' }
 * | { ok: false, code: 'maintainer_key_unknown' | 'maintainer_key_scope', why }.
 */
function maintainerVerdict({ token = '', sha = null, verb = '', matches } = {}) {
  if (typeof matches !== 'function') throw new TypeError('maintainerVerdict: matches is injected');
  const want = maintainerShaOf(sha);
  if (!want) return { ok: false, code: 'maintainer_key_unknown', why: `this instance has no maintainer key (${MAINTAINER_SHA_ENV} is not set)` };
  if (!MAINTAINER_RE.test(str(token)) || !matches(str(token), want)) return { ok: false, code: 'maintainer_key_unknown', why: 'its sha256 is not this instance\'s ' + MAINTAINER_SHA_ENV };
  if (!MAINTAINER_VERBS.includes(str(verb))) return { ok: false, code: 'maintainer_key_scope', why: `the maintainer key holds ${MAINTAINER_VERBS.join(' and ')} only — not ${clean(verb, 60) || 'that door'}` };
  return { ok: true, subject: MAINTAINER_SUBJECT, reach: 'instance' };
}
/** The audit note of a maintainer mark: «marked handled by the maintainer key · 2.369.NNN» (null for any other line). */
const maintainerNote = (verb, args) => (verb === 'feedback.handled' && args && RELEASE_RE.test(str(args.version)) ? `marked handled by ${MAINTAINER_NAME} · ${args.version}` : null);

/** A call's arguments as the AUDIT keeps them: names and ids only — never a text body (a rename's new name IS a name). */
function argsSummary(verb, args) {
  const a = args && typeof args === 'object' ? args : {};
  const out = {};
  for (const k of ['target', 'task', 'group', 'backend', 'mode', 'model', 'effort', 'permission', 'pool', 'id', 'version', 'force', 'resolveAsks', 'reach', 'member', 'automatic']) if (a[k] != null) out[k] = clean(a[k], 200);   // member / automatic: conversations.pin (B-2083 unit A) — ids only, as the pool's own rows name them   // a feedback note is a text body: never kept; `reach`: an owner's key.grant / key.reach line (lane key-instance-scope)
  if (a.name != null) out.name = clean(a.name, 80);
  if (verb === 'conversations.open' && a.cwd != null) out.cwd = clean(a.cwd, 200);
  return out;
}
/** ONE audit line (data/automation-audit.jsonl): {at, key, subject, verb, args, ok, code, by?, ask?, note?}. */
function auditLine({ at, keyId = null, subject = '', verb = '', args = null, ok = false, code = null, by = null, ask = null, once = null, note = null } = {}) {
  return { at: new Date(Number(at) || 0).toISOString(), key: KEY_ID_RE.test(str(keyId)) ? keyId : null, subject: isSubject(subject) ? subject : clean(subject, 80) || null,
    verb: VERBS.includes(verb) ? verb : clean(verb, 60), args: argsSummary(verb, args), ok: !!ok, code: ok ? null : clean(code, 40) || 'failed', ...(by ? { by: clean(by, 60) } : {}), ...(ask ? { ask: clean(ask, 20) } : {}), ...(once ? { once: clean(once, 20) } : {}), ...(note ? { note: clean(note, 300) } : {}) };   // note: an owner's edit in words (key.scopes) · once: a refused open's reserved once-grant 'released' / 'kept' (lane key-grant-everyone r2)
}

module.exports = {
  argsOf, idArg, shapeArg,   // row B-3dc8 P2 U3: the paired frontends' read verbs validate their arguments with THESE (src/frontend-verbs.js), never a copy
  KEY_ID_RE, VALUE_PREFIX, VALUE_RE, ENTRY_PREFIX, NAME_MAX, SUBJECT_RE, EVERYONE_SUBJECT, MODES, REACHES, ASK_TTL_MS, ASK_QUIET_MS, AUDIT_FILE, STORE_FILE, FEEDBACK_ID_RE, RELEASE_RE, NOTE_MAX,
  SCOPES, VERBS, scopeOf, CODES, pinMoneyVerdict, keyOf, publicKey, grantOf, reachOf, reachKind, widestReach, viaRank, isSubject, callerSubjects, openedOf, asideIds, openedThat, reachVerdict, reachUnread,
  subjectOfRow, reachOfRow, useRowOf, reachRowOf, useRowForSubject, reachRowFor,   // lane grants-unify
  listedUseRow,   // r5746 unit two: the form's key ticks
  keyFacts, keyStamp, keyGives, narrowerKey, grantFacts, grantStamp, reachGives,   // row B-acf4
  useVerdict, keyNamed, pickKey, mintPlan, scopesPlan, editPlan, scopesChangeWords, entryOf, keyIdOfEntry, identityOf, argsSummary, auditLine,
  LIMIT_FIELDS, LIMIT_CODES, OPEN_MODES, HARNESS_DEFAULT, SUBSCRIPTION, DEFAULT_LIMITS, ALL_PATHS, allPaths, normPath, limitsOf, limitsPlan, limitIdOk, limitModelOk, limitsWords, openLimitsVerdict, runningVerdict, LIMITS_SPARE, RUNNING_MAX, permissionResolvedVerdict,
  NAMED_MAX, limitSetView, FAMILIES, familyOf, verbFamilies, grantEnded, grantOrder, pruneWords, byItself,   // lane vault-key-row-compact
  MAINTAINER_PREFIX, MAINTAINER_RE, MAINTAINER_SHA_ENV, MAINTAINER_VERBS, MAINTAINER_SUBJECT, MAINTAINER_NAME, maintainerShaOf, isMaintainerToken, maintainerVerdict, maintainerNote,   // lane fleet-feedback-marks
};
