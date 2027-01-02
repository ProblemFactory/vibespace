import { t } from './i18n.js';
// The queue VERB TABLE law lives once, in the PURE server module (CJS pulled
// into the bundle like task-color-seq/search-card): each row below declares
// its own {queue, queueVerbs} MIRROR of src/backend-caps.js and derives the
// {steer, queueOps} view through the SAME function, so a drifted mirror is a
// drifted verb LIST (which scripts/test-queue-steer.mjs ① deep-compares
// against the server row) and never a hand-copied boolean that disagrees with
// the list next to it.
import { statusBarOf } from '../status-bar-facts.js'; // PURE (lane agy-status-bar-facts): the status-bar facts row
import { modeFacesOf } from '../harness-settings-words.js'; // PURE: the words of a permission mode, one table for every door
import { effortVerdict, effortDoorView } from '../effort-verdict.js'; // PURE (lane lg-providers, 主开发 r5749): THE model / effort verdict every door reads
import { SEND_DOOR_TABLE as SHARED_SEND_DOOR_TABLE, sendDoors, deriveInputModes, notificationDelivery, worktreeCaps as serverWorktreeCaps, NO_WORKTREE, NO_CHECKPOINTS, worktreePick, worktreeLatchWrite, capsOf as serverCapsOf, subagentView as serverSubagentView, toolAllowlistArgs, forkMinterOf } from '../backend-caps.js';

export const BACKEND_META = {
  claude: {
    id: 'claude',
    label: 'Claude',
    shortLabel: 'CLAUDE',
    badgeClass: 'badge-backend-claude',
    color: 'var(--accent-hover)',
    icon: '✦',
    iconSrc: '/brand/claude.svg',
    iconClass: 'backend-icon-claude',
    brandColor: '#D97757',
    // The CLI's auto-memory dirs (~/.claude/projects/<proj>/memory/ and
    // ~/.claude/memory/) — file ops here classify as the 'memory' collapse
    // kind and label memory/<name> in fold summaries. A NEW backend with a
    // memory dir adds ONE memoryPathRe and everything downstream picks it up
    // (agentMemoryPathRes unions across backends deliberately: the PATH
    // identifies memory content regardless of which session touches it).
    memoryPathRe: /\/\.claude\/(?:projects\/[^/]+\/)?memory\//,
    // Offline fallback for the model dropdown when /api/available-models is
    // unreachable — per-backend so a codex/gemini session never lists claude
    // models (Track B, design-backend-parity.md §5).
    fallbackModels: ['fable', 'opus', 'sonnet', 'haiku'],
    // row B-6631: THE SIGN-IN THAT THE PROGRAM HAS BY ITSELF ON A MACHINE, as Manage agents reads it. `row`: the name of its line · `here` / `there`: the source of its reading on the hub's computer / on another machine
    // (manage-agents.js rosterUsageSnapshot; `part`: under which name of that machine's reading) · `facts`: its field in GET /api/hosts/:id/accounts-status · `keys`: an API key may stand there in its place · `command`: what
    // replaces a sign-in that stands · `startsBy`: the ways (the hub's word, evaluateOnHost) by which an account of the list can start there
    // WHAT VIBESPACE'S OWN ENTRY IN ITS HOOKS FILE IS FOR (Manage agents, the row of the integration): `does`: an English key, t() at render · `here`: on the hub's own computer alone, and only where the program has run. No such row: it has none
    integration: { does: 'Installed: conversations of a Task Group get its context by themselves' },
    ownSignIn: { row: '__global__', here: 'global', there: 'host-own', facts: 'subscription', keys: true, command: 'claude /login', startsBy: ['oat', 'host-login', 'ship'] },
    // FEATURE capabilities (P4 client descriptor): chrome gates on THESE, not
    // on backend ids — a new backend declares its features here once.
    // inputModes MIRRORS the server's backend-caps row (test-harness-contract
    // deep-equals them): what a message sent DURING a turn can do here.
    // peerDelivery mirrors the same row's live-delivery lane; the two together
    // DERIVE what a VibeSpace notification does to a busy session
    // (notificationDeliveryFor below — one law, shared with the server).
    // turnState/inProgressTools MIRROR the server row as well (§3.5): the
    // status bar's third state and the tool-card spinner set gate on THESE,
    // never on a backend id. 'authoritative' is what the PROTOCOL can do — the
    // per-session fact rides the attach payload / the live turn-state push.
    // inProgressTools is FALSE on every harness today: claude's record for it
    // never leaves the CLI's own host callback (backend-caps.js carries the
    // dump + the wire measurement), so nothing may draw an "executing" dot.
    caps: { fork: !!serverCapsOf('claude').fork, forkAtMessage: true, checkpoints: serverCapsOf('claude').checkpoints, review: false, renameWriteback: false, autoResume: { signal: true, resume: 'message', supported: true }, accounts: true, peerDelivery: 'cli-inbox', inputModes: deriveInputModes({ queue: true, queueVerbs: ['remove', 'steer', 'steer-all', 'reorder', 'edit'], enterDoor: 'steer' }), turnState: 'authoritative', inProgressTools: false, responseStyle: { live: false, closed: false, values: ['Concise', 'Explanatory', 'Learning', 'Proactive'] }, worktree: { supported: true, flag: '--worktree', named: true, requiresGitRepo: true, hookEscape: 'WorktreeCreate', landsIn: '.claude/worktrees/<name>', branchPrefix: 'worktree-' }, permissionRules: { source: 'settings-files', session: true, instance: true, liveVerb: false }, toolAllowlist: { kind: 'tools', allow: '--allowedTools', deny: '--disallowedTools', tools: ['Read', 'Edit', 'Write', 'Bash', 'Glob', 'Grep', 'WebFetch', 'WebSearch', 'NotebookEdit'], keep: ['Bash'] } },
    // One-line hint per response-style VALUE (same contract as effortHints:
    // English key, t() at render — the VALUE itself is protocol and is never
    // translated).
    responseStyleHints: {
      Concise: 'lead with results, skip preamble',
      Explanatory: 'explain choices and patterns',
      Learning: 'teach while doing',
      Proactive: 'act first, minimize interruptions',
    },
    settingsPrefix: 'claude', // settings-schema key family (<prefix>.defaultModel/.defaultEffort/…)
    // Offline seed for the permission-mode dropdown before the first status
    // (the live list comes from the session's chatStatus.permissionModes).
    permissionModes: ['default', 'acceptEdits', 'bypassPermissions', 'plan', 'auto'],
    // the strip's FACE per mode (lane mask-value-shape — page §4's «全部放行»): a word of strip-faces.js PERM_FACES, for THIS harness, beside
    // the mode's sentence in the one table of both (src/harness-settings-words.js PERMISSION_MODE_WORDS)
    permissionModeFaces: modeFacesOf('claude'),
    // THE DECLARED UI ROW (lane dc-client-billing, 2026-10-04): billing words, the accounts-store default field,
    // the usage bucket, effort/lock facts and the legacy id forms — the chrome reads THESE, never an id. The
    // client META mirrors it key for key (test-harness-contract deep-compares). effortExtras (lane effort-ultracode): the effort
    // rows that are NOT --effort values — appended AFTER the CLI's parsed levels, never replaced by them; a row
    // whose requiresLevel the probe did not parse is absent by name (ultracode spawns as --effort xhigh).
    ui: { billing: { globalLogin: 'Subscription', cliLogin: 'CLI login', pickLogin: 'Subscription (Pro/Max login)', pickLoginHost: '', planSuffix: ' (Pro/Max)', switchLogin: 'Subscription (Pro/Max)', defaultIdField: 'defaultAccountId', apiKeys: true, longLivedToken: true, hostLogin: true, machineUsage: true, usage: 'accounts', globalUsageKey: '__global__', estimates: true }, effortReport: 'commanded', effortLevels: 'cli-help', effortExtras: [{ value: 'ultracode', label: 'Ultracode', hint: 'xhigh effort + standing dynamic-workflow orchestration', requiresLevel: 'xhigh' }], modelLock: true, legacyIds: true, resumeResend: true, subagents: 'virtual', statusBar: { context: 'reported', cache: true, odometer: false, model: true, duration: false, windows: null } },
  },
  shell: {
    id: 'shell',
    label: 'Terminal',
    shortLabel: 'SHELL',
    badgeClass: 'badge-backend-shell',
    color: 'var(--green)',
    icon: '>_',
    iconSrc: null,
    iconClass: 'backend-icon-shell',
    brandColor: '#3fb950',
  },
  codex: {
    id: 'codex',
    label: 'Codex',
    shortLabel: 'CODEX',
    badgeClass: 'badge-backend-codex',
    color: 'var(--blue)',
    icon: '⬢',
    iconSrc: '/brand/codex.svg',
    iconClass: 'backend-icon-codex',
    brandColor: '#000000',
    // Codex Memories (0.144.0, config-gated `[memories]` in config.toml,
    // developers.openai.com/codex/memories): background jobs distill rollouts
    // (memories_1.sqlite stage1 → global consolidation) into FILES under
    // $CODEX_HOME/memories/ — MEMORY.md, memory_summary.md, raw_memories.md,
    // rollout_summaries/ (paths verified in the 0.144.0 binary). Sessions can
    // also touch them via dedicated tools or plain file ops — either way the
    // path marks the content as memory.
    memoryPathRe: /\/\.codex\/memories\//,
    // gpt-6-astra first: in the 0.153.4 catalog (default effort medium here);
    // 0.153.4 makes it the CLI default when config.toml has no `model`, so the
    // dropdown must be able to name what the CLI would pick anyway.
    fallbackModels: ['gpt-6-astra', 'gpt-5.6-sol', 'gpt-5.6-terra', 'gpt-5.6-luna', 'gpt-5.5'],
    // autoResume: the DERIVED server row (src/backend-caps deriveAutoResume),
    // mirrored key for key — test-harness-contract deep-compares it. `signal`
    // = this harness can classify a limit at all, `resume` = HOW a stopped
    // turn is restarted ('turn-start': the wrapper's app-server RPC lane),
    // `supported` = what a surface may OFFER. Never a backend id anywhere.
    // fork: the thread-fork RPC exists but is unwired (flips when wired).
    // fork: true since 2.369.21 — thread/fork is wired end to end (wrapper
    // CODEX_WEBUI_FORK → thread/fork; server _forkRequested per caps).
    caps: { fork: !!serverCapsOf('codex').fork, forkAtMessage: false, checkpoints: serverCapsOf('codex').checkpoints, review: true, renameWriteback: true, autoResume: { signal: true, resume: 'turn-start', supported: true }, quotaRefresh: 'session-rpc', accounts: true, peerDelivery: 'rpc-queue', inputModes: deriveInputModes({ queue: true, queueVerbs: ['remove', 'steer', 'steer-all', 'reorder', 'edit', 'run-now', 'run-all'], frameRemove: 'handed-back' }), turnState: 'authoritative', inProgressTools: false, responseStyle: { live: true, closed: true, values: ['none', 'friendly', 'pragmatic'] }, worktree: NO_WORKTREE, permissionRules: { source: 'config-read', session: true, instance: false, liveVerb: true }, toolAllowlist: { kind: 'sandbox', sandboxFlag: '--sandbox', approvalFlag: '--ask-for-approval', sandbox: ['read-only', 'workspace-write', 'danger-full-access'], approval: ['untrusted', 'on-request', 'on-failure', 'never'] } },
    // codex Personality values (0.153.4 schema): protocol strings, hinted here.
    responseStyleHints: {
      none: 'no persona — the model\u2019s plain voice',
      friendly: 'warmer, more conversational',
      pragmatic: 'terse and task-focused',
    },
    // an account's own sign-in on another machine: its folder there (~/.vibespace/<folder>/<id>), the variable that names it, and the
    // command — --device-auth, always: a plain `codex login` opens a localhost page on that machine (row B-9f45)
    integration: { does: 'Installed: conversations of a Task Group get its context by themselves' },
    ownSignIn: { row: '__codex_global__', here: 'codex', there: 'host-codex', part: 'codex', facts: 'codex', startsBy: ['host-login', 'ship'] },   // (as claude's, above)
    hostSignIn: { folder: 'codex-subs', envVar: 'CODEX_HOME', command: 'codex login --device-auth' },
    settingsPrefix: 'codex',
    permissionModes: ['default', 'read-only', 'safe-yolo', 'yolo'],
    // the strip's FACE per mode (lane mask-value-shape — page §4's «全部放行»): a word of strip-faces.js PERM_FACES, for THIS harness, beside
    // the mode's sentence in the one table of both (src/harness-settings-words.js PERMISSION_MODE_WORDS)
    permissionModeFaces: modeFacesOf('codex'),
    // Effort rows that deserve a one-line hint (B-21e4 item 3): 'ultra' is
    // codex 0.153's multi-agent delegation level — the model spawns sub-agent
    // threads, which burn extra usage. Offered only when the served model's
    // catalog entry reports it (supported_reasoning_levels); English key,
    // t() at render (effortLabel below).
    effortHints: { ultra: 'delegates to sub-agents (multi-agent), extra usage' },
    // The effort value that is NOT a reasoning level but a delegation MODE
    // (2.369.62): under codex 'ultra' the model still reasons at the served
    // model's catalog `multi_agent_reasoning_effort` (gpt-6-astra: xhigh), so
    // a user who picked ultra and reads "xhigh" in the metadata popup is
    // seeing a TRUE fact stated as if it were their own pick. Surfaces gate on
    // THIS row, never on a backend id (2.369.58 law).
    multiAgentEffort: 'ultra',
    // THE DECLARED UI ROW (lane dc-client-billing, 2026-10-04): billing words, the accounts-store default field,
    // the usage bucket, effort/lock facts and the legacy id forms — the chrome reads THESE, never an id. The
    // client META mirrors it key for key (test-harness-contract deep-compares).
    ui: { billing: { globalLogin: 'ChatGPT login', cliLogin: 'ChatGPT login', pickLogin: 'ChatGPT login', pickLoginHost: 'ChatGPT login (on the host)', planSuffix: '', switchLogin: 'ChatGPT login', defaultIdField: 'defaultCodexAccountId', apiKeys: false, longLivedToken: false, hostLogin: false, machineUsage: false, usage: 'codexAccounts', globalUsageKey: '__global_codex__', estimates: false }, effortReport: 'per-turn', effortLevels: 'model-catalog', modelLock: false, legacyIds: false, resumeResend: true, subagents: 'threads', statusBar: { context: 'reported', cache: true, odometer: true, model: true, duration: false, windows: null } },
  },
  // OpenCode over ACP v1 (S8, design-harness-plugins §2.3). No accounts
  // roster (the agent holds its own provider login), no effort/fork/review
  // chrome; the model list comes from the AGENT's session config options
  // (modelsFromAgent) — the offline fallback is deliberately empty because a
  // guessed model id would be rejected by the agent anyway. "Permission
  // modes" = the agent's session modes (build/plan on opencode).
  opencode: {
    id: 'opencode',
    label: 'OpenCode',
    shortLabel: 'OPENCODE',
    badgeClass: 'badge-backend-opencode',
    color: 'var(--green)',
    icon: '>',
    iconSrc: '/brand/opencode.svg',
    iconClass: 'backend-icon-opencode',
    brandColor: '#4ade80',
    fallbackModels: [],
    modelsFromAgent: true,
    caps: { fork: !!serverCapsOf('opencode').fork, forkAtMessage: false, checkpoints: serverCapsOf('opencode').checkpoints, review: false, renameWriteback: false, autoResume: { signal: false, resume: 'prompt', supported: false }, accounts: false, peerDelivery: 'stash-only', inputModes: deriveInputModes({ queue: true, queueVerbs: ['remove', 'reorder', 'edit'] }), turnState: 'authoritative', inProgressTools: false, responseStyle: { live: false, closed: true, values: [] }, worktree: NO_WORKTREE, permissionRules: { source: 'serve-config', session: false, instance: true, liveVerb: false }, toolAllowlist: null },
    settingsPrefix: 'opencode',
    permissionModes: ['build', 'plan'],
    // the strip's FACE per mode (lane mask-value-shape — page §4's «全部放行»): a word of strip-faces.js PERM_FACES, for THIS harness, beside
    // the mode's sentence in the one table of both (src/harness-settings-words.js PERMISSION_MODE_WORDS)
    permissionModeFaces: modeFacesOf('opencode'),
    // The STORE (stopped conversations: list/open/resume/fork) runs behind a
    // built-in plugin that is OFF by default (2026-09-07 owner decision) —
    // the id is the mirror of the harness descriptor's store.servicePlugin,
    // and `service` is filled from /api/home + the plugins-updated /
    // harness-store-updated pushes. Chrome gates on THIS, never on the id.
    servicePlugin: 'opencode-serve',
    service: null,
    // THE DECLARED UI ROW (lane dc-client-billing, 2026-10-04): billing words, the accounts-store default field,
    // the usage bucket, effort/lock facts and the legacy id forms — the chrome reads THESE, never an id. The
    // client META mirrors it key for key (test-harness-contract deep-compares).
    ui: { billing: null, effortReport: null, effortLevels: null, modelLock: true, legacyIds: false, resumeResend: false, subagents: 'none', statusBar: { context: 'reported', cache: false, odometer: false, model: true, duration: false, windows: null } },
  },
  // Antigravity CLI (`agy`, lane antigravity-harness): not ACP, but its chat wrapper journals the ACP records, so the
  // protocol rows mirror opencode's. An account roster (commit 2: Google accounts, each its own HOME root), no effort
  // chip yet (agy's --effort is set by the Settings default; the status bar's ladder is another harness's), the model
  // list = the slugs the headless docs list until `agy models` can be read. Permission modes = our words over agy's
  // --mode values + bypass = --dangerously-skip-permissions.
  antigravity: {
    id: 'antigravity',
    label: 'Antigravity CLI',
    shortLabel: 'AGY',
    badgeClass: 'badge-backend-antigravity',
    color: 'var(--blue)',
    icon: '▲',
    iconSrc: '/brand/antigravity.svg',
    iconClass: 'backend-icon-antigravity',
    integration: { does: 'Installed: when it asks you something it waits for your answer, and VibeSpace’s own commands run without a card', here: true },   // (src/agy-ask.js)
    brandColor: '#4285F4',
    fallbackModels: ['gemini-4-argon-high', 'gemini-3.8-flash-medium'],
    modelsFromAgent: true,
    modelsReported: true, // lane agy-models-report: `agy models` per account — a chat's model menu OPENING asks for it (POST /api/cli-models/open)
    caps: { fork: !!serverCapsOf('antigravity').fork, forkAtMessage: false, checkpoints: serverCapsOf('antigravity').checkpoints, review: false, renameWriteback: false, autoResume: { signal: true, resume: 'prompt', supported: true, only: 'bound-move' }, accounts: true, peerDelivery: 'rpc-queue', inputModes: deriveInputModes({ queue: true, queueVerbs: ['remove', 'steer', 'reorder', 'edit'], steerJoinsTurn: false, queuedAtEnd: 'not-delivered', frameRemove: 'handed-back' }), turnState: 'authoritative', inProgressTools: false, responseStyle: { live: false, closed: true, values: [] }, worktree: NO_WORKTREE, permissionRules: { source: null, session: false, instance: false, liveVerb: false }, toolAllowlist: null },
    settingsPrefix: 'antigravity',
    permissionModes: ['accept-edits', 'auto', 'plan', 'bypassPermissions'],
    // the strip's FACE per mode (lane mask-value-shape — page §4's «全部放行»): a word of strip-faces.js PERM_FACES, for THIS harness, beside
    // the mode's sentence in the one table of both (src/harness-settings-words.js PERMISSION_MODE_WORDS). Three are no pick (B-2063 A): the
    // two names its init says at a start with none picked, each by the CLI's own word, and `default` = it named none yet
    permissionModeFaces: modeFacesOf('antigravity'),
    // THE DECLARED UI ROW — mirrors src/harnesses/antigravity.js key for key (test-harness-contract deep-compares).
    ui: { billing: { globalLogin: 'Google login', cliLogin: 'Google login', pickLogin: 'Google login (Antigravity CLI)', pickLoginHost: 'Google login (on the host)', planSuffix: '', switchLogin: 'Google login', accountLogin: 'Google', defaultIdField: 'defaultAntigravityAccountId', apiKeys: false, longLivedToken: false, hostLogin: false, machineUsage: false, usage: null, globalUsageKey: null, estimates: false }, effortReport: null, effortLevels: ['low', 'medium', 'high', 'xhigh', 'max'], modelEffort: 'slug-suffix', modelLock: true, legacyIds: false, resumeResend: false, subagents: 'cards', statusBar: { context: 'table', cache: true, odometer: true, model: true, duration: true, windows: [{ prefix: 'gemini-4-carbon', tokens: 1048576 }, { prefix: 'gemini-4-argon', tokens: 1048576 }, { prefix: 'gemini-3.8-flash', tokens: 1048576 }, { prefix: 'gemini-3.7-flash', tokens: 1048576 }, { prefix: 'gemini-3.6-flash', tokens: 1048576 }, { prefix: 'gemini-3.1-pro', tokens: 1048576 }] } },
  },
};
// 主开发 r13536 small 5: THE PAGE's COPY OF THE TWO FORK FIELDS of EVERY row is the hub's own (src/backend-caps.js) — a terminal that
// cannot fork (forkTerminal), a fork the store mints (forkBy) — so a row added later cannot part from the hub's (forkMinterOf reads both)
for (const [id, meta] of Object.entries(BACKEND_META)) {
  if (!meta || !meta.caps) continue;
  const row = serverCapsOf(id);
  for (const k of ['forkTerminal', 'forkBy']) { if (k in row) meta.caps[k] = row[k]; else delete meta.caps[k]; }   // a field the hub's row does not hold is not the page's either
}

/** Settings key family for a backend (S7): `<prefix>.defaultModel` etc. An
 *  unknown backend reads its OWN id family (never claude's — the old
 *  `=== 'codex' ? … : 'claude'` collapse fed a third backend claude's
 *  defaults). */
/** Picker label for an effort level: the plain value (capitalized for the
 *  New-Session / settings pickers, lowercase for the status-bar rows) plus the
 *  harness's META `effortHints` one-liner when the level has one (codex
 *  'ultra' → "… — delegates to sub-agents (multi-agent), extra usage"). A
 *  declared ui.effortExtras row (claude 'ultracode') carries its own label +
 *  hint the same way. */
export function effortLabel(backend, value, { capitalize = false, model = '' } = {}) {
  const v = String(value || '');
  const extra = BACKEND_META[backend]?.ui?.effortExtras?.find((x) => x.value === v);
  // ui-words: the harness's level as its pickers spell it (capitalised in the release's pickers) — a protocol value, never named
  const base = capitalize ? (extra?.label || v.charAt(0).toUpperCase() + v.slice(1)) : v;
  const hint = BACKEND_META[backend]?.effortHints?.[v] || extra?.hint;
  if (hint) return `${base} — ${t(hint)}`;
  // B-0444 H7: where our table has no words for a level, the CLI's own list says what it is (each model's row carries its levels'
  // descriptions) — the CLI's words as they are, never re-typed here
  const own = levelWordsFor(backend, v, model);
  return own ? `${base} — ${own}` : base;
}

/** THE EFFORT PICKER ROWS (lane effort-ultracode): [head], the CLI's parsed levels, then the
 *  harness's declared extras — APPENDED, never swapped in for one another (the
 *  /api/session-options fetch used to REPLACE the list with the parsed levels,
 *  and ultracode — not an --effort value — vanished from every claude picker).
 *  `extras` is what the server answered (already gated on the CLI); pass the
 *  META row only as the seed before/without an answer. Pure. */
export function effortOptions(backend, levels, extras, { head = null, capitalize = true } = {}) {
  const lv = (levels || []).map(String).filter(Boolean);
  const ex = (extras || []).filter((x) => x?.value && !lv.includes(x.value));
  return [...(head ? [head] : []),
    ...[...lv, ...ex.map((x) => x.value)].map((value) => ({ value, label: effortLabel(backend, value, { capitalize }) }))];
}

// ── MODEL CATALOG (2.369.62) ──
// The per-model facts /api/available-models carries that are NOT pickable
// options — today only `multiAgentEffort` (the catalog's own
// multi_agent_reasoning_effort). Kept HERE rather than in app.js because the
// consumers are chat surfaces and agent-meta may not import app.js (app.js
// imports this module). Every fetcher of /api/available-models feeds it; an
// unknown backend/model simply answers ''.
const MODEL_CATALOG = new Map(); // `${backend}:${modelId}` → { multiAgentEffort }
const LEVEL_WORDS = new Map();   // B-0444 H7: `${backend}:${level}` → the CLI's own description of that level (the last model noted that has one)
/** The CLI's own words for a level — the model's own row first, else any noted model's — or ''. */
function levelWordsFor(backend, level, model) {
  const own = model ? MODEL_CATALOG.get(`${backend}:${model}`)?.effortHints?.[level] : '';
  return own || LEVEL_WORDS.get(`${backend}:${level}`) || '';
}

/** Record what the server's model catalog says about a backend's models. */
export function noteModelCatalog(backend, models) {
  if (!backend || !Array.isArray(models)) return;
  for (const m of models) {
    if (!m || !m.id) continue;
    if (!(Array.isArray(m.efforts) && m.efforts.length) && MODEL_CATALOG.get(`${backend}:${m.id}`)?.efforts?.length) continue;   // r11618 F2: a row that carries no levels (another machine's, a provider account's) never overwrites what the catalogue holds
    const hints = m.effortHints && typeof m.effortHints === 'object' ? m.effortHints : null;
    MODEL_CATALOG.set(`${backend}:${m.id}`, { multiAgentEffort: m.multiAgentEffort || '', label: m.label || '', efforts: Array.isArray(m.efforts) ? m.efforts.map(String) : null, ...(hints ? { effortHints: hints } : {}) });   // + the model's own efforts (r5749: the verdict's row); B-0444: its levels' own words
    if (hints) for (const [lv, words] of Object.entries(hints)) if (typeof words === 'string' && words) LEVEL_WORDS.set(`${backend}:${lv}`, words);
  }
}

/** The catalog's label for a model id («Fable 5» for claude-fable-5) — '' when the catalog does not know it (lane
 *  ui-language, the walk's chat-status-bar-4: the chip printed the id while its own menu named the model). */
export function modelLabelFor(backend, model) {
  if (!backend || !model) return '';
  return MODEL_CATALOG.get(`${backend}:${model}`)?.label || '';
}

/** The reasoning level a DELEGATING effort actually runs the model at, per the
 *  catalog. '' when the model is unknown or the catalog names none — callers
 *  must then say nothing rather than guess (the level is per-model and moves
 *  with every codex release; hardcoding it is how a label goes quietly stale). */
export function multiAgentReasoningFor(backend, model) {
  if (!backend || !model) return '';
  return MODEL_CATALOG.get(`${backend}:${model}`)?.multiAgentEffort || '';
}

/** How an effort VALUE is shown to a human (metadata popup, status-bar
 *  tooltip). Almost always the value itself — the exception is a harness whose
 *  META names a `multiAgentEffort`: codex's 'ultra' is a delegation mode, and
 *  the reasoning level the model actually runs at is a DIFFERENT string from
 *  the catalog. Saying just "xhigh" there (what the ledger and turn_context
 *  legitimately record for such a turn) reads as "your ultra was ignored";
 *  saying just "ultra" hides why every other readout says xhigh. So we say
 *  both, and only when the catalog knows the level. PURE. */
export function effortDisplay(backend, value, { model = '' } = {}) {
  const v = String(value || '');
  if (!v || BACKEND_META[backend]?.multiAgentEffort !== v) return v;
  const level = multiAgentReasoningFor(backend, model);
  return level ? t('{effort} (multi-agent · reasoning {level})', { effort: v, level }) : v;
}

/** Picker label for a response-style VALUE: the harness's own protocol string
 *  plus its META `responseStyleHints` one-liner ("Concise \u2014 lead with results\u2026").
 *  The empty string is the UNSET row and is labelled by the caller. */
export function responseStyleLabel(backend, value) {
  const v = String(value || '');
  const hint = BACKEND_META[backend]?.responseStyleHints?.[v];
  return hint ? `${v} \u2014 ${t(hint)}` : v;
}

/** The harness's response-style capability row ({live, values}) — mirrors the
 *  server's backend-caps entry; unknown backend = the no-knob row. */
export function responseStyleCaps(backend) {
  return backendFeatureCaps(backend).responseStyle || NO_FEATURE_CAPS.responseStyle;
}

/** The client mirror of the server's `worktree` caps row (owner ruling 9).
 *  EVERY worktree surface — the New Session checkbox, the Session Properties
 *  row, the session-card badge — reads THIS, never a backend id. The server
 *  row is the source; scripts/test-harness-contract.mjs deep-compares them, so
 *  a drifted mirror is a red test rather than a checkbox that offers a flag
 *  the spawn will refuse. */
export function worktreeCapsFor(backend) {
  return backendFeatureCaps(backend).worktree || NO_WORKTREE;
}

/** The PURE per-session worktree rules, re-exported so every CLIENT surface
 *  (the Session Properties checkbox, the fork path, the chat-view latch) reads
 *  the ONE implementation that lives beside the spawn rules — a paraphrase in
 *  two places is how the fork lost the pick entirely (round-2 verifier). */
export { worktreePick, worktreeLatchWrite };

/** The client mirror of the server's `toolAllowlist` caps row (lane new-session-form): the New Session form's 「可用工具」
 *  row exists ONLY when this answers a row (claude's --allowedTools / --disallowedTools, codex's sandbox + approval); a
 *  plain shell / opencode / antigravity answer null and the row is absent. test-harness-contract deep-compares the
 *  mirror with the server row; `toolAllowlistArgs` is the server's PURE rule, re-exported so the form's command-line
 *  preview is the spawn's own answer. */
export function toolAllowlistFor(backend) {
  const row = backendFeatureCaps(backend).toolAllowlist;
  return row && (row.kind === 'tools' || row.kind === 'sandbox') ? row : null;
}
export { toolAllowlistArgs };

/** PURE (DOM-free, suite-tested): can a style change land on THIS session
 *  without a restart? TWO independent facts — and forgetting the second one is
 *  a shipped class of bug (2.361.1 / 2.364.1, and here in r2 review):
 *    ① the HARNESS caps row says the protocol supports it at all;
 *    ② the RUNNING WRAPPER's own advert says this process serves the verb —
 *       a codex session spawned before the live-switch release does not, and
 *       the server refuses it (`code:'style-wrapper-old'`, which is what
 *       flips this flag; `style-not-live` is the transient/other refusal).
 *  `wrapperLive === undefined` = "not told yet" (the creator payload cannot
 *  know: the sidecar is not written at spawn time) ⇒ TRY it; a refusal flips
 *  the flag to false and the restart row appears in the same menu. */
export function styleAppliesLive(caps, wrapperLive) {
  return !!(caps && caps.live) && wrapperLive !== false;
}

/** THE SEND-DOOR TABLE (lane claude-steer-inject — the owner's ruling «A», 2026-10-27: «Enter 立即送入，Alt+Enter 排队»).
 *  ONE row per default: which door PLAIN ENTER opens while a turn runs, and which the SECOND key opens (Alt+Enter; the
 *  button beside Send ≤ 768 px). A harness row picks its default with `inputModes.enterDoor` (absent = 'queue'):
 *    'queue' — Enter holds the message until the turn ends (editable); the second key injects it now (codex);
 *    'steer' — Enter hands it to the running turn at once (the agent reads it at its next tool call — the Claude CLI's
 *              own default); the second key holds it until the turn ends (claude). */
export const SEND_DOOR_TABLE = SHARED_SEND_DOOR_TABLE;   // ONE table — src/backend-caps.js (lane reply-door-follows-enter: the server's doors read it too)

/** PURE (DOM-free, suite-tested): what the COMPOSER may do while a turn is
 *  running, from ONE `inputModes` row. The caller passes the caps it has
 *  already intersected with the RUNNING wrapper's advert (chat-view's
 *  `_queueCaps()` — the very object the queue strip's Steer buttons read), so
 *  the chord, the hint and the strip can never disagree about this session.
 *  A DOOR IS DRAWN ONLY WHERE THE RUNNING WRAPPER BACKS IT (the 2.361.4
 *  accept-and-ignore lesson): the steer door ⇔ `steer` (the wrapper names the
 *  verb — for claude that advert IS the hand-over door, lane
 *  claude-steer-inject), the queue door ⇔ `queue` ∧ `queueOps` (a held message
 *  with a strip to show it — a line announcing "it is queued" with nothing on
 *  screen is a promise we cannot keep). The row's default door
 *  (SEND_DOOR_TABLE[enterDoor]) is Enter's when it is drawn; otherwise Enter
 *  keeps the door the wrapper really serves (a claude session on a .354
 *  wrapper HOLDS every frame: «Enter queues» alone, honestly) and the second
 *  key has nothing to open.
 *    enterDoor / altDoor — 'queue' | 'steer' | null.
 *    queueSegment / steerSegment — the hint names that door (on either key).
 *    allowSteerChord — the second key STEERS (codex: send, then convert the
 *      queued item — the `chat.steerNow` command); allowHoldChord — the second
 *      key HOLDS (claude: a plain send the wrapper keeps — `chat.holdNow`). A
 *      chord that would silently degrade to a plain send is worse than no
 *      chord, so each is the SAME fact as its segment.
 *    steerOnEnter — plain Enter carries the hand-over stamp (`steer: true` on
 *      the ws `chat-input`).
 *    showHint — draw the line at all. `false` ⇒ no hint AND no chord (shell,
 *      any unknown backend, a claude session spawned before 2.369.354).
 *  WHERE the surfaces appear is CSS's business, not this predicate's: the
 *  hint is the desktop face and the button beside Send is the ≤768px one
 *  (chat.css, same shape as `.chat-attach-btn`). */
export function composerSendModes(caps, { enterSends = true } = {}) {
  const { enterDoor, altDoor } = sendDoors(caps);   // THE ONE decision (src/backend-caps.js) — the server's doors read it too
  const queueSegment = enterDoor === 'queue' || altDoor === 'queue';
  const steerSegment = enterDoor === 'steer' || altDoor === 'steer';
  // chat.enterSends off (lane chat-enter-ime): Enter is a newline, so the line must say which key sends — Enter's own
  // door segment names it where there is one, a send segment everywhere else.
  const sendSegment = enterSends === false && !enterDoor;
  // B-f3d9 follow (主开发 r10099 (4)): the row's DECLARED «its steer is a stop» (`steerJoinsTurn: false`) rides as `steerStops` —
  // the composer's words for sending into a running turn name the stop there; absent for every steer that joins the turn
  return { enterDoor, altDoor, queueSegment, steerSegment, allowSteerChord: altDoor === 'steer', allowHoldChord: altDoor === 'queue', steerOnEnter: enterDoor === 'steer', sendSegment, enterSends: enterSends !== false, showHint: queueSegment || steerSegment || sendSegment, ...(caps && caps.steerJoinsTurn === false ? { steerStops: true } : {}) };
}

/** PURE: WHICH FACT is the response style a panel is showing? `live` = what the
 *  running session was started/updated with (server truth, '' = no key was ever
 *  sent), `picked` = the pick saved for this conversation (undefined = never
 *  picked here). Keying only on "does a pick exist" called the value the user's
 *  choice while the panel's own pending note said the pick had not landed yet
 *  (r2 review) — the two must agree, so they read the same comparison. */
export function responseStyleOrigin(live, picked) {
  const l = live || '';
  const p = picked === undefined ? undefined : (picked || '');
  if (l) {
    if (p === undefined) return 'instance';  // no pick here ⇒ the spawn read the instance default
    if (p === l) return 'chosen';
    return 'spawn';                          // a DIFFERENT pick is saved; the live value dates from the spawn
  }
  return p ? 'saved' : 'harness';
}

/** PURE: WHICH FACT is the model/effort a panel is showing? Same question as
 *  responseStyleOrigin, one rung more honest — for these two knobs the answer
 *  cannot be DERIVED from the values at all: a conversation's own last value
 *  and the instance default are frequently the same string, and only the server
 *  ever read the conversation's records. So the SERVER states it at spawn (the
 *  ladder in src/resume-continuity.js) and rides it on the session record /
 *  'created' reply as 'chosen' | 'conversation' | 'instance' | 'harness'
 *  (B-6b6d), and this helper only decides how to SHOW it:
 *    · a pick saved AFTER the spawn that differs from the live value is
 *      'spawn' — the same rule responseStyleOrigin's r2 review imposed, so the
 *      origin and the "(saved: X — applies on the next resume)" note beside it
 *      can never contradict each other;
 *    · a session that predates the field (`stated` null/undefined — every
 *      session restored from an older session-meta) may only claim what the two
 *      VALUES prove, and for these knobs that is just the pick: a DIFFERENT
 *      saved pick means the live value dates from the spawn, a pick with no
 *      live value is what the panel is showing, a pick that MATCHES the live
 *      value did apply, and a pick with a live value that is EMPTY is what
 *      the row is showing whatever the spawn's origin was. With no pick at all nothing is provable — the instance
 *      default and the conversation's own value are the same string too often —
 *      so the answer is 'unknown' and the caller shows NO origin (r2 review:
 *      borrowing responseStyleOrigin here asserted "instance default" as a fact
 *      about every session that predates the field, including ones whose model
 *      came from the New Session dialog). */
export function spawnValueOrigin(stated, live, picked) {
  const l = live || '';
  const p = picked === undefined ? undefined : (picked || '');
  if (l && p !== undefined && p && p !== l) return 'spawn';
  // Nothing was COMMANDED but a pick is saved ⇒ the row is showing the PICK,
  // whatever the spawn's own origin was. This is now the common shape on a
  // claude resume (round 2: claude commands neither knob, so `stated` is
  // 'harness' and the live value is empty) — labelling the user's saved pick
  // "harness default" would describe the spawn while showing something else.
  if (!l && p) return 'saved';
  // 'task-group' = the profile pin's third rung (agent browser P1, §3.2.5): the
  // fifth value of the server's SPAWN_ORIGINS, mirrored here so it renders its
  // own label instead of falling through to a wrong one.
  if (stated === 'chosen' || stated === 'conversation' || stated === 'task-group' || stated === 'instance' || stated === 'harness') return stated;
  if (l && p === undefined) return 'unknown';   // nothing to compare ⇒ say nothing
  return responseStyleOrigin(live, picked);
}

export function settingsPrefixFor(backend) {
  const b = backend || 'claude';
  return BACKEND_META[b]?.settingsPrefix ?? b;
}

/** Feature caps for a backend (all-false for unknown/shell — chrome shows nothing it can't do). */
const NO_FEATURE_CAPS = Object.freeze({ fork: false, forkAtMessage: false, checkpoints: NO_CHECKPOINTS, review: false, renameWriteback: false, autoResume: Object.freeze({ signal: false, resume: null, supported: false }), responseStyle: Object.freeze({ live: false, closed: true, values: Object.freeze([]) }), worktree: NO_WORKTREE, permissionRules: Object.freeze({ source: null, session: false, instance: false, liveVerb: false }), toolAllowlist: null });
// 主开发 r13382 / r13426 / r13429 (lane lg-providers): A FORK THAT CANNOT BE MADE — nothing mints it (src/backend-caps.js forkMinterOf,
// the ONE function the hub asks too), read off the page's copy of the caps rows (the fork fields read from the hub's own rows above),
// the mode the fork would open in and the conversation's machine. The menu's «Fork…» and the card's Fork button are not drawn
// there, nothing greyed; the hub refuses such a request by name (src/ws-create.js forkRefusalOf). PURE
export function forkCannotBeMadeIn(backend, mode, onThisMachine = true) { return !forkMinterOf(backendFeatureCaps(backend || 'claude'), mode || 'chat', onThisMachine !== false); }
/** row B-333c: A CONVERSATION WHOSE PROGRAM'S OWN FILE IS GONE (its row is VibeSpace's own copy: src/server/own-lines-store.js rowsBeside): it can be read, and there is nothing to resume or to fork. PURE */
export const onlyRead = (s) => !!s && s.ownCopy === true;
export const onlyReadIn = (rows, backend, id) => (rows || []).some((s) => onlyRead(s) && (s.backend || 'claude') === (backend || 'claude') && (s.backendSessionId || s.sessionId) === id);
// …for a conversation as the page holds it: the mode read as session-lifecycle forkSession reads it (the conversation's own, else
// the default), the machine as its card holds it (a host or a host id: on a paired machine — as forkSession's create sends it). PURE
// Nor on the row of a terminal whose program runs a conversation that is not its own (row B-0848): that row stands for no conversation, and the one it runs has its own row, with its own Fork
export function forkCannotBeMade(s, app) {
  if (s && (s.standing || onlyRead(s))) return true;
  const mode = (s && s.webuiMode) || (app && app.settings && typeof app.settings.get === 'function' && app.settings.get('session.defaultMode')) || 'chat';
  return forkCannotBeMadeIn((s && s.backend) || 'claude', mode, !(s && (s.host || s.hostId)));   // r13536 small 2: as the fork's own create sends it
}
export function backendFeatureCaps(backend) {
  return BACKEND_META[backend]?.caps || NO_FEATURE_CAPS;
}

/** THE DECLARED UI ROW (lane dc-client-billing, 2026-10-04 — rv-client F1/F5/F7, rv-harnesses M8/M13). The New
 *  Session account picker, the status bar, Session Properties, the usage meter, the billing switcher and the
 *  window ids read their billing words / account fields / usage bucket / effort+lock facts from THIS row, so a
 *  third subscription-billed harness is its descriptor `ui` row + its META row (scripts/test-billing-row.mjs
 *  drives the surfaces with a fake one). An unknown backend gets the neutral row (no billing, no lock). */
const NO_UI = Object.freeze({ billing: null, effortReport: null, effortLevels: null, modelLock: false, legacyIds: false, resumeResend: false });
const NO_BILLING = Object.freeze({ globalLogin: 'Subscription', cliLogin: 'CLI login', pickLogin: 'Subscription', pickLoginHost: '', planSuffix: '', switchLogin: 'Subscription', defaultIdField: 'defaultAccountId', apiKeys: true, longLivedToken: false, hostLogin: false, machineUsage: false, usage: 'accounts', globalUsageKey: '__global__', estimates: false });
/** A harness with NO agent (caps.terminalOnly = the descriptor's `kind: 'terminal'` — a plain login shell): no chat,
 *  no browser pin, no name prompt. ONE row both tiers read (lane dc-harness-tail). */
export function terminalOnly(backend) {
  return serverCapsOf(backend).terminalOnly === true;
}
/** Does a conversation of this harness live in ONE account's own store (backend-caps `accountBound` — the descriptor's
 *  store.accountBound, bound by test-dead-socket-keeps-chat-meta §10)? Its Resume offers that account alone (B-a5a4 follow-up). */
export function accountBound(backend) {
  return serverCapsOf(backend).accountBound === true;
}
/** Is a pool of this harness MEMBER-BOUND (B-4373 unit A — the memo's law (1))? The server's DERIVED row (backend-caps deriveMemberBound:
 *  caps.pool AND accountBound), read off the same module the page bundles — never hand-set here. Such a pool has no link and no current
 *  member: a conversation started on it is bound to one real account, the pool its mark. */
export function memberBound(backend) {
  return serverCapsOf(backend).memberBound === true;
}
/** May this harness's accounts form a POOL (backend-caps `pool`, the row the hub's create route refuses by)? A roster draws
 *  «+ Add pooled account…» only where it says so — never by the harness's name (B-4373 unit C, 主开发 r7362). */
export function poolCapable(backend) {
  return serverCapsOf(backend).pool === true;
}
/** Does this harness's server STATE the model facts (and re-pin a lock at the turn's end)? Its capability row (backend-caps
 *  `modelFacts`, lane fable-52-cli-321) — never whether a frame of facts has arrived yet (a bar before its first frame). */
export function declaresModelFacts(backend) {
  return serverCapsOf(backend).modelFacts === true;
}
/** What this harness can SHOW of its agent's subagents ('virtual' | 'threads' | 'cards' | 'none' — the caps row both tiers
 *  read, lane agy-subagent-cards): 'none' ⇒ a subagent's tool row says the harness shows no details. */
export function subagentView(backend) {
  return serverSubagentView(backend);
}
export function uiRow(backend) {
  return BACKEND_META[backend || 'claude']?.ui || NO_UI;
}
/** THE STATUS-BAR FACTS ROW (lane agy-status-bar-facts): what this harness's status bar can show — its declared
 *  ui.statusBar (src/status-bar-facts.js), else nothing reported (a shell, an unknown id). The bar gates every fact chip
 *  on it — never on an id — and says «not reported by this harness» for what it lacks. */
export function statusBarRow(backend) {
  return statusBarOf(uiRow(backend));
}
/** Does this harness HAVE an effort menu? ONE fact — its declared ui.effortLevels (lane effort-menu-per-harness; the
 *  client-only caps.effort flag it replaces said false for antigravity while the bar offered claude's ladder). null =
 *  the CLI takes no effort: no chip, no dialog row, no Properties row — never a «?» that opens another harness's list. */
export function hasEffortMenu(backend) {
  return uiRow(backend).effortLevels != null;
}
/** THE MODEL / EFFORT VERDICT at a client door (lane lg-providers, 主开发 r5749 — the owner: a «Gemini 4 Carbon (High)» row beside a
 *  free effort choice started conversations the CLI ended at once). `levels` = the levels this door holds (its menu's answer; the
 *  declared list when omitted), `row` = the model's catalogue row (codex's own efforts). → src/effort-verdict.js's verdict:
 *  kind 'fixed' (the model's slug carries its level: shown as a fact, no second control) · 'none' · 'choose' (offer) — and
 *  `changed` when the asked effort falls to automatic. ONE function for New Session, the status bar and the parameters popover.
 *  `asHub` (主开发 r5979 (d)): judged as the HUB judges a switch — the declared list and the model's own level only, never a cached
 *  catalogue row — so a door clears an effort only where the hub resets it too (the chip never shows what the CLI is not sent). */
export function effortVerdictFor(backend, { model = '', effort = '', levels, row = null, extras = [], asHub = false } = {}) {
  const ui = uiRow(backend);
  const lv = levels !== undefined ? levels : (Array.isArray(ui.effortLevels) ? ui.effortLevels : ui.effortLevels === null ? null : undefined);
  return effortVerdict({ ui, levels: lv, model, effort, row: asHub ? null : (row || catalogRowFor(backend, model)), extras });
}
/** THE PARAMETERS POPOVER's EFFORT ROW (主开发 r5749 / r5979 / r6090) — PURE: what the row DRAWS and whether it WRITES. The door's
 *  view (effortDoorViewFor), read again as the HUB judges a start (asHub): a saved level the hub will still SEND (a Codex level its
 *  model's held row lacks — the hub judges no catalogue) is drawn as SAVED, the select on it and no «back to automatic» sentence; the
 *  sentence is said only where the hub will really drop the level. A DRAW never writes; only a person's press writes a mended value.
 *  → { v, value, offered, fact, note, write } */
export function effortPopoverRow(backend, { options = [], model = '', row = null, effort = '', press = false } = {}) {
  const dv = effortDoorViewFor(backend, { options, model, row, effort });
  const was = String(effort || '');
  const kept = !!was && dv.note === 'not-offered' && !effortVerdictFor(backend, { model, effort: was, asHub: true }).changed;
  const offered = kept && !dv.offered.some((o) => o && String(o.value) === was) ? [...dv.offered, { value: was, label: was }] : dv.offered;
  const value = kept ? was : dv.value;
  return { v: dv.v, value, offered, fact: dv.fact, note: kept ? null : dv.note, write: press === true && value !== was };
}
/** The catalogue's row for a model (its own efforts, when a fetcher of /api/available-models noted them), else null. */
export function catalogRowFor(backend, model) {
  const r = backend && model ? MODEL_CATALOG.get(`${backend}:${model}`) : null;
  return r && r.efforts ? { id: model, efforts: r.efforts } : null;
}
/** A client door's VIEW (New Session's effort row, the parameters popover): src/effort-verdict.js effortDoorView over this
 *  harness's declared row — the options offered, the value held, the fact shown, the note said. */
export function effortDoorViewFor(backend, { options = [], model = '', row = null, effort = '' } = {}) {
  return effortDoorView({ ui: uiRow(backend), options, model, row: row || catalogRowFor(backend, model), effort });
}
/** The levels a menu shows BEFORE / WITHOUT the server's per-backend answer: a declared list is itself (antigravity),
 *  the CLI's --help parse seeds the classic five (claude); the model catalog (codex) has its own fetch; none ⇒ []. */
export function effortSeedLevels(backend) {
  const decl = uiRow(backend).effortLevels;
  return Array.isArray(decl) ? [...decl] : decl === 'cli-help' ? ['low', 'medium', 'high', 'xhigh', 'max'] : [];
}
export function billingRow(backend) {
  return uiRow(backend).billing || NO_BILLING;
}
/** Every harness's DEFAULT-ACCOUNT field — its billing row's `defaultIdField` (claude's defaultAccountId, codex's
 *  defaultCodexAccountId, antigravity's defaultAntigravityAccountId …), read off the rows at call time. */
export function defaultIdFields() {
  const out = [NO_BILLING.defaultIdField];
  for (const be of Object.keys(BACKEND_META)) { const f = billingRow(be).defaultIdField; if (f && !out.includes(f)) out.push(f); }
  return out;
}
/** THE CLIENT ACCOUNT CACHE'S DEFAULTS from a server answer (GET /api/accounts, the accounts-updated push): every
 *  harness's field, null when unset. Lane antigravity-card-fixes (the owner 2026-10-20: the ★ never moved to an
 *  Antigravity account): the cache copied two hand-picked fields (claude's + codex's), so the server stored
 *  defaultAntigravityAccountId and every roster / New Session read of it saw undefined — the machine login stayed ★. */
/** THE PAGE'S ACCOUNT ROWS from a server answer (lane lg-providers U5): the accounts + the third-party providers' rows the
 *  server carries beside them (`providerRows`: one per harness a provider fits, type 'provider') — one list for every
 *  surface that picks an account (New Session, Session Properties → Billing, the badge). */
export function accountRowsOf(answer) {
  return [...((answer && Array.isArray(answer.accounts)) ? answer.accounts : []), ...((answer && Array.isArray(answer.providerRows)) ? answer.providerRows : [])];
}
/** a third party's key that this agent could use and may not, by the person's choice (row B-6631: src/model-providers.js rowsNotFor), out of the page's account list → its row, or null */
export const notForRow = (list, backend, id) => ((list && list.notFor) || []).find((a) => a && a.id === id && a.backend === backend) || null;
/** a pool that nobody is in yet (row B-6631: a new one begins so; the hub's row says `members: []`, where `null` is «all of them»): nothing can start on it, so no list offers it as a choice */
export const poolIsEmpty = (a) => !!a && (a.pooled === true || a.type === 'pooled') && Array.isArray(a.members) && !a.members.length;
export function accountDefaultsOf(answer) {
  return Object.fromEntries(defaultIdFields().map((f) => [f, (answer && answer[f]) || null]));
}
/** The chat window id of a conversation — ONE spelling (F5/M7). The row with `legacyIds` keeps the pre-backend
 *  form `view-<id>` (claude's saved layouts); every other backend is `view-<backend>-<id>`. Exact backend: no default. */
export function viewIdFor(backend, bsid) {
  return BACKEND_META[backend]?.ui?.legacyIds ? `view-${bsid}` : `view-${backend}-${bsid}`;
}
/** The legacy `claudeSessionId` field's value: the id on the `legacyIds` row, null elsewhere. */
/** 主开发 r13622 P2 (lane lg-providers): THE ONE READER of a window whose fork LANDED while its page was away — its conversation is its
 *  spec's from then on: no door matches a row by the window's old session id (a stale live row of that session names the source) — the
 *  identity sync, the taskbar's row, the billing switcher and the chat view's own ids ask it */
export function landedAway(win) { return !!(win && win._forkLanded); }
export function legacyIdFor(backend, bsid) {
  return BACKEND_META[backend]?.ui?.legacyIds ? bsid : null;
}
// /api/usage carries a named account's quota in one of two maps; the billing row names which (app fields below)
const USAGE_STORES = Object.freeze({ accounts: '_accountUsage', codexAccounts: '_codexAccountUsage' });
export function accountUsageStore(app, backend) {
  return app?.[USAGE_STORES[billingRow(backend).usage]] || null;
}

/** WHAT A **VIBESPACE NOTIFICATION** (a Background Work event, a system
 *  notice) DOES TO A BUSY SESSION on this backend — 'steer' | 'queue' |
 *  'cli-inbox' | 'stash'. The LAW is the PURE one in src/backend-caps.js and
 *  it is DERIVED from {peerDelivery, inputModes.steer} (+ a row's declared
 *  `steerJoinsTurn: false` — agy's steer is a new turn, lane agy-peer-wake); this wrapper only
 *  feeds it the client's mirror row, so the chrome and the server can never
 *  disagree about which lane a notification takes (owner decision 2026-09-07:
 *  notifications steer, human peer messages queue). */
export function notificationDeliveryFor(backend) {
  return notificationDelivery(BACKEND_META[backend]?.caps || null);
}

/** THE READ-ONLY PERMISSION-RULE ROW (owner ruling 10), mirroring
 *  src/backend-caps.js `permissionRules`. Every surface that decides whether
 *  to draw the "Permission rules" section, and at which SCOPE, reads THIS —
 *  never a backend id. `source: null` ⇒ the section is not drawn at all.
 *  scripts/test-harness-contract.mjs deep-compares it against the server row. */
export function permissionRulesCaps(backend) {
  return (BACKEND_META[backend]?.caps || NO_FEATURE_CAPS).permissionRules || NO_FEATURE_CAPS.permissionRules;
}

/** The client mirror of the server's `autoResume` caps row (owner ruling
 *  2026-09-08). EVERY surface that offers or explains auto-continue reads
 *  THIS — the status-bar chip, the toggle, the settings copy — never a backend
 *  id, so a harness that cannot be armed (no limit signal) or cannot be
 *  continued (no resume verb) never gets a control nothing serves. The server
 *  row is the source and test-harness-contract deep-compares them. */
export function autoResumeCapsFor(backend) {
  return backendFeatureCaps(backend).autoResume || NO_FEATURE_CAPS.autoResume;
}

/** CAN THIS HARNESS SPEND A STORED RESET CREDIT (design-reset-credits p2)? The
 *  SERVER row itself (src/backend-caps.js `resetCredit`, pulled into the bundle
 *  like the verb table) — no client mirror to drift: the roster's "Use…" button
 *  is live where this is true and disabled WITH its reason elsewhere. */
export function resetCreditCapable(backend) {
  return serverCapsOf(backend).resetCredit === true;
}

/** CAN ONLY THE ⟳ READ ANSWER THIS HARNESS'S NOT-READ MODEL-SCOPED CAP (lane usage-two-rings r4, renamed r5, reason r6)?
 *  The SERVER row itself (src/backend-caps.js `scopedCapsOnDemand`, pulled into the bundle like `resetCredit`): only there
 *  is a reading that names no cap NOT READ — Claude's passive feed writes its cap when it carries it, but nothing passive
 *  can be asked; the ⟳ read is the only road that can answer — so only there does the Agents roster run capRing: its words
 *  and its not-read ring (a reading without a 5h window ⇒ [7d, the cap ring]). Any other harness's caps are drawn as the
 *  base drew them (usage-source `readingCaps`). Absent = claude (capsOf's own rule). */
export function scopedCapsReadOnDemand(backend) {
  return serverCapsOf(backend).scopedCapsOnDemand === true;
}

/** Every backend's agent-memory path pattern (see BACKEND_META.claude). */
export function agentMemoryPathRes() {
  return Object.values(BACKEND_META).map((m) => m.memoryPathRe).filter(Boolean);
}

// ── AGENT MEMORY: THE FRAME FIRST, THE REGEX AS FALLBACK (§2.6) ────────────
// The claude init frame carries `memory_paths {auto?, team?}` and upstream's
// own reason for the field is exactly our use of it: "Lets SDK renderers
// classify Read/Write/Edit tool calls on these paths as memory operations
// without re-implementing CLI path detection." Our `memoryPathRe` IS that
// re-implementation, and it goes quietly wrong the moment a user points the
// store somewhere else — a memory write then renders as an ordinary Write card
// on a long dotfile path. So: a directory the CLI NAMED wins; the regexes stay
// for old CLIs, codex (no init frame at all) and any path outside the declared
// dirs. Declared dirs accumulate (several sessions, several stores) and are
// matched as PREFIXES on a normalised path — a directory named `…/memoryfoo`
// must not match `…/memory`, so the prefix always ends in '/'.
const MEMORY_DIRS = new Set();
const MEMORY_RES = agentMemoryPathRes();

/** Record the memory directories an init frame declared ({auto?, team?}). */
export function noteMemoryPaths(paths) {
  if (!paths || typeof paths !== 'object') return;
  for (const key of ['auto', 'team']) {
    const p = paths[key];
    if (typeof p === 'string' && p) MEMORY_DIRS.add(p.endsWith('/') ? p : p + '/');
  }
}

/** PURE: is this file path an agent-memory file? Frame-declared dirs first
 *  (authoritative), the per-backend regexes second (the degrade path). */
export function isAgentMemoryPath(fp) {
  if (!fp) return false;
  const p = String(fp);
  for (const dir of MEMORY_DIRS) if (p.startsWith(dir)) return true;
  return MEMORY_RES.some((re) => re.test(p));
}

/** Test seam ONLY (the module keeps process-lifetime state on purpose: a
 *  memory dir named by ANY session identifies memory content in every view). */
export function _resetMemoryPaths() { MEMORY_DIRS.clear(); }

/** PURE: what an init frame says is WRONG right now — the facts behind the
 *  init card's health strip (§2.6). Today a claude session with a failed MCP
 *  server looks exactly like one with no such server configured: its tools
 *  simply do not exist and nothing anywhere says why (this instance's own
 *  live sessions carry `status:'failed'` servers).
 *  Rows are {kind, name, detail}; kind ∈ mcp-server | mcp-config | plugin.
 *  The status vocabulary is an OPEN string set on the wire ('connected',
 *  'failed', 'needs-auth' observed) — so anything that is not exactly
 *  'connected' is reported and the status is shown VERBATIM, never mapped
 *  through a table that a new value would fall out of.
 *  The inverse is deliberately NOT computed: an ABSENT plugin_errors /
 *  mcp_server_errors key does not mean "clean" (upstream omits both on
 *  frame-persisting lanes), so this never renders an "all healthy" claim. */
export function initHealthIssues(frame) {
  if (!frame || typeof frame !== 'object') return [];
  const out = [];
  for (const s of frame.mcpServers || []) {
    // ui-words: the status is DATA here — initHealthLabel words it where it is drawn
    if (s && s.status && s.status !== 'connected') out.push({ kind: 'mcp-server', name: s.name || '', detail: s.status });
  }
  for (const e of frame.mcpServerErrors || []) out.push({ kind: 'mcp-config', name: e.name || '', detail: [e.type, e.message].filter(Boolean).join(': ') });
  for (const e of frame.pluginErrors || []) out.push({ kind: 'plugin', name: e.plugin || '', detail: [e.type, e.message].filter(Boolean).join(': ') });
  return out;
}

/** PURE: the init frame a NORMALIZED record carries, or null (§2.6, round 5).
 *  THE ONE READER of where the frame lives. Two consumers need it — the
 *  renderer (which draws the card) and ChatView (which applies the health
 *  facts to the pinned chip BEFORE the "viewing history" deferral, so a
 *  mid-session respawn's frame is not lost when the reader happens to be
 *  scrolled back) — and two spellings of `content[0].initData.frame` is the
 *  drift this file exists to prevent. Frame-less producers (codex, ACP /
 *  OpenCode, a pre-2.1.2xx claude) return null, which every consumer reads as
 *  "never told" — ABSENT ≠ CLEAN. */
export function initFrameOf(msg) {
  return (msg && msg.content && msg.content[0] && msg.content[0].initData && msg.content[0].initData.frame) || null;
}

/** PURE: the one human label for an initHealthIssues() row (§2.6, round 4).
 *  TWO surfaces now show these rows — the init card's warn strip/detail list
 *  (chat-renderers) and the pinned status-bar chip that gives the same facts
 *  an ATTACH path (chat-status-bar) — and the whole point of the second one
 *  is that a window which opens later AGREES with one that watched the
 *  session start. Two spellings of "MCP x — failed" would be exactly the
 *  disagreement it exists to remove, so the composition lives here once.
 *  `detail` is protocol text (an open status vocabulary, an upstream error
 *  message) and is shown VERBATIM — never translated, never mapped. */
export function initHealthLabel(issue) {
  if (!issue) return '';
  const name = issue.name || '';
  const head = issue.kind === 'plugin' ? t('plugin {name}', { name }) : t('MCP {name}', { name });
  return head + (issue.detail ? ' — ' + issue.detail : '');
}

/** PURE: the composer's slash-command completion list. TWO rules, both from
 *  the init frame (§2.6):
 *    ① `terminal_slash_commands` is upstream's own "Subset of slash_commands
 *       whose UX is bound to the local terminal (e.g. exit, statusline).
 *       Phone/remote UIs should hide these from command menus" — a chat
 *       composer is such a UI, and offering /exit there is a control that
 *       does nothing when clicked;
 *    ② every entry is shown with its leading slash.
 *  An absent or empty terminal list (old CLI, codex, ACP) filters nothing. */
export function slashCompletionList(commands, terminal) {
  if (!Array.isArray(commands)) return [];
  const hide = new Set((Array.isArray(terminal) ? terminal : []).map((c) => String(c).replace(/^\//, '')));
  const out = [];
  for (const raw of commands) {
    const name = String(raw || '').replace(/^\//, '');
    if (!name || hide.has(name)) continue;
    out.push('/' + name);
  }
  return out;
}

export function getBackendMeta(backend) {
  return BACKEND_META[backend] || {
    id: backend || 'unknown',
    label: backend || 'Unknown',
    shortLabel: (backend || 'UNKNOWN').toUpperCase(),
    badgeClass: 'badge-backend-generic',
    color: 'var(--text-dim)',
    icon: '•',
    iconSrc: '',
    iconClass: 'backend-icon-generic',
    brandColor: '',
  };
}

const MIN_ICON_CONTRAST = 4.2;

function parseCssColor(input) {
  const value = String(input || '').trim();
  if (!value) return null;

  const hex = value.match(/^#([0-9a-f]{3,8})$/i);
  if (hex) {
    const raw = hex[1];
    if (raw.length === 3 || raw.length === 4) {
      const [r, g, b] = raw.slice(0, 3).split('').map((ch) => parseInt(ch + ch, 16));
      return { r, g, b, a: raw.length === 4 ? parseInt(raw[3] + raw[3], 16) / 255 : 1 };
    }
    if (raw.length === 6 || raw.length === 8) {
      return {
        r: parseInt(raw.slice(0, 2), 16),
        g: parseInt(raw.slice(2, 4), 16),
        b: parseInt(raw.slice(4, 6), 16),
        a: raw.length === 8 ? parseInt(raw.slice(6, 8), 16) / 255 : 1,
      };
    }
  }

  const rgb = value.match(/^rgba?\(([^)]+)\)$/i);
  if (!rgb) return null;
  const parts = rgb[1].split(',').map((part) => parseFloat(part.trim()));
  if (parts.length < 3 || parts.slice(0, 3).some((n) => Number.isNaN(n))) return null;
  return {
    r: Math.max(0, Math.min(255, parts[0])),
    g: Math.max(0, Math.min(255, parts[1])),
    b: Math.max(0, Math.min(255, parts[2])),
    a: Number.isFinite(parts[3]) ? Math.max(0, Math.min(1, parts[3])) : 1,
  };
}

function mixColors(base, target, amount) {
  const t = Math.max(0, Math.min(1, amount));
  return {
    r: Math.round((base.r * (1 - t)) + (target.r * t)),
    g: Math.round((base.g * (1 - t)) + (target.g * t)),
    b: Math.round((base.b * (1 - t)) + (target.b * t)),
    a: 1,
  };
}

function compositeColors(fg, bg) {
  const fgAlpha = Number.isFinite(fg?.a) ? Math.max(0, Math.min(1, fg.a)) : 1;
  const bgAlpha = Number.isFinite(bg?.a) ? Math.max(0, Math.min(1, bg.a)) : 1;
  const outAlpha = fgAlpha + (bgAlpha * (1 - fgAlpha));
  if (outAlpha <= 0.001) return { r: 255, g: 255, b: 255, a: 0 };
  return {
    r: Math.round(((fg.r * fgAlpha) + (bg.r * bgAlpha * (1 - fgAlpha))) / outAlpha),
    g: Math.round(((fg.g * fgAlpha) + (bg.g * bgAlpha * (1 - fgAlpha))) / outAlpha),
    b: Math.round(((fg.b * fgAlpha) + (bg.b * bgAlpha * (1 - fgAlpha))) / outAlpha),
    a: outAlpha,
  };
}

function relativeLuminance({ r, g, b }) {
  const toLinear = (channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const [lr, lg, lb] = [r, g, b].map(toLinear);
  return (0.2126 * lr) + (0.7152 * lg) + (0.0722 * lb);
}

function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const [lighter, darker] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (lighter + 0.05) / (darker + 0.05);
}

function rgbToCss({ r, g, b }) {
  return `rgb(${r}, ${g}, ${b})`;
}

function findEffectiveBackgroundColor(el) {
  const layers = [];
  let node = el;
  while (node && node !== document.documentElement) {
    const bg = parseCssColor(getComputedStyle(node).backgroundColor);
    if (bg && bg.a > 0.02) {
      layers.push(bg);
      if (bg.a >= 0.999) break;
    }
    node = node.parentElement;
  }

  const rootStyles = getComputedStyle(document.documentElement);
  const bodyStyles = document.body ? getComputedStyle(document.body) : null;
  const rootBg = parseCssColor(rootStyles.getPropertyValue('--bg-root'))
    || parseCssColor(rootStyles.backgroundColor)
    || parseCssColor(bodyStyles?.backgroundColor || '');

  let composite = rootBg
    ? { r: rootBg.r, g: rootBg.g, b: rootBg.b, a: 1 }
    : { r: 255, g: 255, b: 255, a: 1 };

  for (let i = layers.length - 1; i >= 0; i -= 1) {
    composite = compositeColors(layers[i], composite);
  }

  return { r: composite.r, g: composite.g, b: composite.b, a: 1 };
}

function computeAdaptiveBrandColor(meta, el) {
  const original = parseCssColor(meta.brandColor);
  if (!original) return '';
  const bg = findEffectiveBackgroundColor(el.parentElement || el);
  if (contrastRatio(original, bg) >= MIN_ICON_CONTRAST) return meta.brandColor;

  const styles = getComputedStyle(el);
  const textColor = parseCssColor(styles.getPropertyValue('--text')) || parseCssColor(styles.color) || original;
  if (contrastRatio(textColor, bg) >= MIN_ICON_CONTRAST && meta.brandColor === '#000000') {
    return rgbToCss(textColor);
  }
  let best = original;
  for (let step = 0.12; step <= 1.001; step += 0.08) {
    const candidate = mixColors(original, textColor, step);
    best = candidate;
    if (contrastRatio(candidate, bg) >= MIN_ICON_CONTRAST) break;
  }
  return rgbToCss(best);
}

function applyBackendIconContrast(el, meta = getBackendMeta(el?.dataset?.backend)) {
  if (!el || !meta || !meta.iconSrc || !meta.brandColor) return;
  const color = computeAdaptiveBrandColor(meta, el) || meta.brandColor;
  el.style.setProperty('--backend-icon-color', color);
}

let refreshTimer = null;

export function refreshBackendIcons(root = document) {
  const scope = root?.querySelectorAll ? root : document;
  scope.querySelectorAll('.backend-icon[data-backend]').forEach((el) => applyBackendIconContrast(el));
}

function scheduleBackendIconRefresh(target) {
  let attempts = 0;
  const run = () => {
    if (!target) return;
    if (target.isConnected) {
      applyBackendIconContrast(target);
      return;
    }
    if (attempts >= 6) return;
    attempts += 1;
    requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
}

if (typeof window !== 'undefined') {
  window.addEventListener('theme-colors-changed', () => {
    if (refreshTimer) cancelAnimationFrame(refreshTimer);
    refreshTimer = requestAnimationFrame(() => refreshBackendIcons(document));
  });

  const observeBackendIcons = () => {
    // a module-load side effect must not break an importer without the DOM's observer (a node suite's DOM shim
    // imports this through the principal picker — channel-polish, 2026-09-27)
    if (typeof MutationObserver === 'undefined') return;
    if (!document.body || window.__backendIconObserverInstalled) return;
    window.__backendIconObserverInstalled = true;
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          if (node.matches?.('.backend-icon[data-backend]')) {
            scheduleBackendIconRefresh(node);
          }
          node.querySelectorAll?.('.backend-icon[data-backend]').forEach((el) => scheduleBackendIconRefresh(el));
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', observeBackendIcons, { once: true });
  } else {
    observeBackendIcons();
  }
}

export const AGENT_KIND_META = {
  primary: {
    id: 'primary',
    label: 'Primary',
    shortLabel: 'MAIN',
    icon: '●',
    iconClass: 'agent-kind-icon-primary',
    color: 'var(--text-dim)',
  },
  subagent: {
    id: 'subagent',
    label: 'Subagent',
    shortLabel: 'SUB',
    icon: '↳',
    iconClass: 'agent-kind-icon-subagent',
    color: 'var(--yellow)',
  },
  review: {
    id: 'review',
    label: 'Review',
    shortLabel: 'REV',
    icon: '✓',
    iconClass: 'agent-kind-icon-review',
    color: 'var(--blue)',
  },
};

/** The sidebar's agent-kind filter (2026-09-24, owner: "这么多subagent啥情况，
 *  为啥没自动filter掉"). The choice is a VIEW of this page, never a saved
 *  preference: 2.369.32 persisted an explicit ALL (and any kind tab) in
 *  localStorage, so one click — the ↳ / ALL tabs are 12 px icons — flooded
 *  the list with every codex sub-agent on every later load (35 of 48 rollouts
 *  on a real box are v2 children). Now the choice lives in sessionStorage
 *  (this tab; a reload keeps it, a new page starts clean) and the legacy
 *  localStorage key is dropped at load. `null` / unknown ⇒ PRIMARY; 'all' ⇒ ''. */
export const AGENT_KIND_FILTER_KEY = 'agentKindFilter';
export function agentKindFilterAtLoad(sessionValue) {
  if (sessionValue == null || sessionValue === '') return 'primary';
  if (sessionValue === 'all') return '';
  return Object.prototype.hasOwnProperty.call(AGENT_KIND_META, sessionValue) ? sessionValue : 'primary';
}
/** Does a session row pass the agent-kind filter ('' = ALL)? ONE predicate
 *  for the local list and every remote zone (a remote codex sub-agent carries
 *  agentKind from the SC discovery line since 2026-09-24). */
export function passesAgentKindFilter(session, filter) {
  return !filter || ((session && session.agentKind) || 'primary') === filter;
}
/** The kinds present across EVERY list the filter is applied to (verifier r1,
 *  2026-09-24): the ↳ / ALL tabs and the kind hint were derived from the local
 *  sessions alone, so a remote-only sub-agent was hidden by the primary-only
 *  default with no tab to show it. `lists` = the local sessions plus each
 *  loaded remote host's discovered sessions. */
export function agentKindsIn(lists) {
  const kinds = new Set();
  for (const list of lists || []) for (const s of list || []) kinds.add((s && s.agentKind) || 'primary');
  return [...kinds];
}

export function getAgentKindMeta(kind) {
  return AGENT_KIND_META[kind] || {
    id: kind || 'unknown',
    label: kind || 'Unknown',
    shortLabel: (kind || 'UNK').slice(0, 4).toUpperCase(),
    icon: '•',
    iconClass: 'agent-kind-icon-generic',
    color: 'var(--text-dim)',
  };
}

export function pickAgentIdentity(source = {}) {
  return {
    backend: source.backend || 'claude',
    backendSessionId: source.backendSessionId || source.sessionId || null,
    sessionKey: source.sessionKey || getSessionKey(source),
    agentKind: source.agentKind || 'primary',
    agentRole: source.agentRole || '',
    agentNickname: source.agentNickname || '',
    sourceKind: source.sourceKind || '',
    parentThreadId: source.parentThreadId || null,
  };
}

export function getBackendSessionId(source = {}) {
  if (source.backendSessionId || source.sessionId || source.claudeSessionId) {
    return source.backendSessionId || source.sessionId || source.claudeSessionId || null;
  }
  if (typeof source.sessionKey === 'string' && source.sessionKey.includes(':')) {
    return source.sessionKey.split(':').slice(1).join(':') || null;
  }
  return null;
}

export function getSessionKey(source = {}) {
  if (typeof source.sessionKey === 'string' && source.sessionKey) return source.sessionKey;
  const backend = source.backend || 'claude';
  const backendSessionId = getBackendSessionId(source);
  return backendSessionId ? `${backend}:${backendSessionId}` : '';
}

/** WHERE THE PERSON'S NAME FOR A CONVERSATION STANDS (the custom names of their state): under its own id. A branch that waits for its first message shows its source's id and has none of its own yet: its name stands under its window's, and is its own as soon as it has one
 *  (src/server/called.js). Under the source's, as it was, a name given to the branch renamed the one it was made from */
export function nameKeyOf(row = {}) {
  const win = row.early?.fork ? row.webuiId || row.id : '';
  return win ? `${row.backend || 'claude'}:${win}` : getSessionKey(row);
}

export function createBackendIcon(backend, { title, className = '' } = {}) {
  const meta = getBackendMeta(backend);
  const el = document.createElement('span');
  el.className = `backend-icon ${meta.iconClass} ${className}`.trim();
  el.dataset.backend = meta.id;
  el.title = title || meta.label;
  el.setAttribute('aria-label', title || meta.label);
  if (meta.iconSrc) {
    const mark = document.createElement('span');
    mark.className = 'backend-icon-mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.style.setProperty('--backend-icon-mask', `url("${meta.iconSrc}")`);
    el.appendChild(mark);
    el.style.setProperty('--backend-icon-color', meta.brandColor || '');
    scheduleBackendIconRefresh(el);
  } else {
    el.textContent = meta.icon;
  }
  return el;
}

export function createBackendIconHtml(backend, opts = {}) {
  return createBackendIcon(backend, opts).outerHTML;
}

export function createAgentKindIcon(kind, { title, className = '' } = {}) {
  const meta = getAgentKindMeta(kind);
  const el = document.createElement('span');
  el.className = `agent-kind-icon ${meta.iconClass || ''} ${className}`.trim();
  el.textContent = meta.icon;
  el.title = title || meta.label;
  el.setAttribute('aria-label', title || meta.label);
  return el;
}

/**
 * Create a backend icon with a small mode badge in the corner.
 * Backend logo at normal size, mode indicated by a tiny corner dot.
 */
export function createModeBackendIcon(backend, mode, { title, className = '' } = {}) {
  const icon = createBackendIcon(backend, { title: title || `${getBackendMeta(backend).label} ${mode === 'chat' ? 'Chat' : 'Terminal'}`, className });
  icon.classList.add('mode-backend-icon');
  const badge = document.createElement('span');
  badge.className = 'mode-badge';
  if (mode === 'chat') {
    badge.innerHTML = `<svg viewBox="0 0 10 10" fill="none" stroke="var(--text)" stroke-width="1.2" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M1 1.8a1.2 1.2 0 0 1 1.2-1.2h5.6A1.2 1.2 0 0 1 9 1.8v4.4a1.2 1.2 0 0 1-1.2 1.2H4.2L1 9.5V1.8Z" fill="var(--bg-sidebar, var(--bg-root))"/></svg>`;
  } else {
    badge.innerHTML = `<svg viewBox="0 0 10 10" fill="none" stroke="var(--text)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M1 2.5l3 2.5-3 2.5"/><path d="M5.5 8h3.5"/></svg>`;
  }
  icon.appendChild(badge);
  return icon;
}

/** THE MARK A WINDOW WEARS (lane phone-take-photo, the owner 2026-11-09 «手机上对话列表的图标也match一下harness»): its title
 *  bar's slot (window.js _applyTitleMeta, `listed: false`) and EVERY list a person picks a window from — the phone's window
 *  list, the desk's ⧉ list, its «+N» list, the warmth list, the overlap switcher — draw it here, so an agent conversation
 *  wears ITS HARNESS'S mark wherever it is picked: a chat / terminal = the mode mark, any other window with a harness = the
 *  plain one, a harness with no mark of its own = the generic one (getBackendMeta — never an empty box); a window that is
 *  not an agent conversation keeps its type glyph. A listed mark carries its window's id (`data-list-mark`): a harness
 *  known late (a restored row) is re-drawn in every open list by followListMarks. The contrast helper reaches it as it
 *  reaches every `.backend-icon[data-backend]` (on insertion, on theme-colors-changed). */
export function windowListMark(win, { className = '', listed = true } = {}) {
  // the harness by OWN key (the acceptance, 2026-11-10): an inherited name (__proto__, constructor, toString) or a non-string
  // id draws the generic mark — never an empty box, never a throw that takes a whole list down; a plain unknown name keeps its
  // own label on the generic mark
  const raw = win && win.titleMeta && win.titleMeta.backend, type = win && win.type;
  const backend = !raw ? null : typeof raw === 'string' && (Object.prototype.hasOwnProperty.call(BACKEND_META, raw) || !(raw in Object.prototype)) ? raw : 'unknown';
  let el;
  if (backend) el = type === 'chat' || type === 'terminal' ? createModeBackendIcon(backend, type, { className }) : createBackendIcon(backend, { className });
  // the type glyph keeps its own size: `className` sizes a HARNESS mark (the desk lists pass the title bar's 14-px class,
  // whose font-size 8px would shrink a glyph drawn at 1em)
  else { el = document.createElement('span'); el.className = 'window-type-mark'; el.innerHTML = (win && win._typeIcon) || ''; }
  if (listed && win && win.id != null) { el.dataset.listMark = String(win.id); el.dataset.listMarkClass = className; }
  return el;
}
/** …and every OPEN list follows its window: a harness known late, a harness changed (window.js _applyTitleMeta calls it). */
export function followListMarks(win) {
  if (!win || win.id == null || typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
  for (const old of document.querySelectorAll('[data-list-mark]')) {
    if (old && old.dataset && old.dataset.listMark === String(win.id)) old.replaceWith(windowListMark(win, { className: old.dataset.listMarkClass || '' }));
  }
}

export function getAgentRoleLabel(role) {
  if (!role) return null;
  return String(role).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').trim();
}

export function getAgentRoleShortLabel(role) {
  const label = getAgentRoleLabel(role);
  if (!label) return null;
  const normalized = label.toLowerCase();
  const predefined = {
    default: 'DEF',
    explorer: 'EXP',
    worker: 'WRK',
    reviewer: 'REV',
    planner: 'PLN',
    assistant: 'AST',
  };
  if (predefined[normalized]) return predefined[normalized];
  const compact = label
    .split(/\s+/)
    .map(part => part[0] || '')
    .join('')
    .slice(0, 3)
    .toUpperCase();
  return compact || label.slice(0, 3).toUpperCase();
}
