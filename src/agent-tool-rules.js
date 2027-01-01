'use strict';
// VIBESPACE'S OWN AGENT TOOLS NEVER ASK PER COMMAND (lane L, 2026-09-25 — the
// naive-user study 2: "7 to 15 'Permission: Bash' cards per task, Always Allow
// does not stop the next one"). PURE: imports only the PURE src/helper-ask.js (r6), CJS, so the SAME table is
// read by the claude adapter (the spawn's `--settings` layer), by the chat
// renderer (the permission card's plain words + the widened Always Allow) and by
// the tests.
//
// THE CAUSE, MEASURED ON THE CLI (claude 2.1.281, read in the binary):
//   · every `vibespace-browser <verb> …` is a Bash command, and in the default
//     permission mode a Bash command nobody pre-approved asks;
//   · "Always Allow" sends back the CLI's OWN suggestion, and that suggestion is
//     the command's first TWO words (`fCn`: `s.slice(0,2).join(" ")` when the
//     second word is a lowercase word) written as `Bash(vibespace-browser click *)`
//     to localSettings — so allowing a click never covers the next fill, open or
//     snapshot: one card per verb, forever.
// THE FIX: the spawn carries allow rules for VibeSpace's own tools in the inline
// `--settings` JSON (the CLI's `flagSettings` source — one of
// ["userSettings","projectSettings","localSettings","flagSettings",
// "policySettings"], "cli flag" in its own /permissions view), gated by the
// claude row `allowAgentTools` (default ON). Nothing is written into the user's
// ~/.claude/settings.json.
//
// RULE SPELLING (2.1.281): `Bash(<prefix>:*)` is the LEGACY prefix form the
// validator still accepts ("Bash(npm run:*) - prefix matching (legacy)") and the
// matcher reads as `{type:"prefix"}`: `cmd === prefix || cmd.startsWith(prefix +
// " ")` after collapsing runs of blanks (`xOe`). The newer `Bash(<prefix> *)`
// wildcard compiles to `^prefix( .*)?$` — the same set. The legacy spelling is
// used because remote hosts may run an older CLI that predates the wildcard
// form; both are accepted by the one we measured. A COMPOUND command is split by
// the CLI and every sub-command must be allowed on its own (a prefix rule never
// matches a compound as a whole), so `vibespace-browser open x && rm -rf y`
// still asks for the `rm`.
//
// WHICH TOOLS: the ones whose every verb VibeSpace itself mediates. A verb that
// runs an ARBITRARY shell command is a shell, not "VibeSpace's own" action, and
// is HELD (the CLI keeps asking): `vibespace-job run` / `start` (sh -c), and
// `vibespace-job access` (a grant of control over a job is the user's). The
// tools that are not agent verbs at all, or that run commands elsewhere, are
// held whole (HELD_TOOLS) — test-agent-tool-rules censuses every `vibespace-*`
// entry of hosts.js AGENT_TOOLS into exactly one of the two tables.
// PUBLISH ASKS (r2, owner decision 2026-09-25): `vibespace-page publish` puts a
// page under the user's name on this instance (`--public` = a link anyone can
// open), so it is never pre-approved: vibespace-page is VERB-LISTED (`list`;
// `kit` left with the Claude CLI kit, lane design-docs), and `publish` also rides the spawn as an ASK rule
// (`permissions.ask`, 2.1.281: deny > ask > allow, and the ask-rule check runs
// BEFORE the permission-mode check — measured in the binary, the rule prompts
// even under bypassPermissions; dontAsk turns it into a refusal). A CLI with no
// ask support still asks, because publish is not in the allow list at all.
// THE ASK RULE FOLLOWS THE SPAWN MODE (r3, integrator decision 2026-09-26):
// because an ask rule outranks the mode, shipping it everywhere made publish
// PROMPT in a full-access session that never asked before lane L. Our rules may
// only keep OUR allow list from widening — never change what the user's chosen
// mode does — so the ask rule rides ONLY a spawn whose mode asks anyway
// (ASK_RULE_MODES: default / manual / acceptEdits / plan), where all it adds is
// that a user's own broader allow rule cannot pre-approve a publish.
// bypassPermissions: none (publish runs, as it always did); dontAsk: none
// (publish is not pre-approved, so it is refused, as it always was); auto: none
// (its own check decides); no --permission-mode: none (the CLI's own setting
// decides, unknown at spawn). The allow list is verb-listed in EVERY mode. The
// mode is read off the argv the CLI receives (`spawnPermissionMode`), and a
// mid-session switch (set_permission_mode) rewrites no settings, so the rule
// follows the SPAWN mode until the next spawn.
// THE ACCEPTED TRADE-OFF (r2): anything the agent can read it can type or
// upload into a page without asking — `fill` and `upload` are page verbs of
// the one browser tool. The CLI refuses an UPLOAD from the credential stores by
// name (~/.claude, ~/.ssh, ~/.vibespace, ~/.codex, VibeSpace's account stores —
// src/browser-verbs.js `uploadPathVerdict`), server-independent.
//
// CODEX: no equivalent is shipped. Codex 0.154's only per-command allow is an
// execpolicy `.rules` file (`prefix_rule(pattern=[…], decision="allow")`) loaded
// from CODEX_HOME/rules — there is no per-spawn flag for it, so shipping one
// means writing into the user's CODEX_HOME. And its default here is the
// workspace-write sandbox with network access on (the adapter's
// `sandbox_workspace_write.network_access=true`), where these tools already run
// without an approval unless they need to leave the sandbox.
const i18nKey = (s) => s; // extraction marker (scripts/i18n-extract.mjs) — the client renders through t()
// verify r6: the ONE import — the PURE hidden-character screen (F7) the Always-Allow offer consults, so the card
// and the server's own answer (answerFromRecord, F6) withhold it by the same rule. helper-ask imports nothing.
const { hiddenCharsOf } = require('./helper-ask.js');
const { claudeSpawnMode } = require('./harnesses/claude-transport.js');   // B-60a0 U3 (r13987): the spawn mode's ONE spelling (PURE), read by the restart's builder too

// propose-wake (the manager design's piece 7): files a card for the PERSON (one press approves the job's grant to resume its
// conversation after an end on purpose) — like `ask`, it costs nothing, wakes nobody and decides nothing itself
const JOB_VERBS = Object.freeze(['list', 'show', 'poll', 'answers', 'logs', 'progress', 'ask', 'withdraw', 'docs', 'stop', 'rm', 'notify', 'notify-cron', 'announce', 'subscribe', 'unsubscribe', 'propose-wake']);   // bl-jobs B-8bd5: + withdraw (a job's own panel)
/** vibespace-page's pre-approved verbs (r2): `publish` is held AND an ask rule. */
const PAGE_VERBS = Object.freeze(['list']);
/** vibespace-design's pre-approved verbs (lane design-core): every verb but `publish`, which is held AND an ask rule
 *  (the vibespace-page precedent — a page under the user's name). Lane design-ask: `ask` (questions on the agent's own
 *  design — the user answers or not; nothing is sent anywhere) and `preview` (a read of its own folder). Lane
 *  design-systems-home: `systems` (lists the design systems — a read). */
const DESIGN_VERBS = Object.freeze(['new', 'add', 'check', 'sync', 'open', 'show', 'list', 'ask', 'preview', 'systems']);
/** vibespace-app's pre-approved verbs (Layer 0 apps, docs/design-app-persistence.zh.md §3.1): nothing here EXECUTES —
 *  `install` / `remove` only PROPOSE (one For-you item; the user installs); `add` (a user-level installer run as the
 *  user — uv / npm / flatpak) is held; `register` (lane app-register-model) DECLARES an app installed by other means — it
 *  executes nothing (the witness-match rule records it or files one For-you item). */
const APP_VERBS = Object.freeze(['search', 'list', 'plan', 'install', 'remove', 'status', 'wait', 'register', 'docs', 'help']);
/** vibespace-connection's pre-approved verbs (row B-2565 U3's follow, 主开发 r10800 R9): the reads and the ask — `run` is held */
const CONNECTION_VERBS = Object.freeze(['list', 'status', 'request', 'help']);

/** tool → the verbs pre-approved (null = every verb), the verbs held and why,
 *  and (`ask`) the held verbs the spawn ALSO names as ask rules — an ask rule
 *  beats any allow rule the user holds (every `ask` verb is a `held` verb). */
const AGENT_TOOL_RULES = Object.freeze([
  Object.freeze({ tool: 'vibespace-browser', verbs: null, why: 'drives this conversation\'s own browser — navigation and every refusal are VibeSpace\'s (browser-verbs.js). Accepted trade-off: anything the agent can read it can type or upload into a page without asking (an upload from ~/.claude, ~/.ssh, ~/.vibespace, ~/.codex or the account stores is refused by the CLI by name)' }),
  Object.freeze({ tool: 'vibespace-status', verbs: null, why: 'sets this session\'s status' }),
  Object.freeze({ tool: 'vibespace-task', verbs: null, why: 'reports progress / backlog on this session\'s own task' }),
  Object.freeze({ tool: 'vibespace-ask', verbs: null, why: 'files an item in the user\'s For you inbox' }),
  Object.freeze({ tool: 'vibespace-docs', verbs: null, why: 'reads a VibeSpace manual' }),
  Object.freeze({ tool: 'vibespace-remote', verbs: null, why: 'reads what this VibeSpace did on its machines for THIS conversation — read-only; another subject\'s acts are the user\'s (human_only)' }), // lane device-act-audit
  Object.freeze({ tool: 'vibespace-feedback', verbs: null, why: 'tells the maintainers what felt wrong — one text row on this instance (the user reads it in ⚙), nothing runs' }), // lane agent-feedback
  Object.freeze({ tool: 'vibespace-vault', verbs: null, why: 'reads the vault\'s state or LOCKS it — unlocking is the user\'s door only (an agent token is refused human_only); a LOCKED vault has already told the user what waits on it, so the agent never asks them to unlock (a person unlocks it on this instance\'s page)' }), // lane vault-e2e-password; lane vault-locked-refusal-notice: the told clause
  Object.freeze({ tool: 'vibespace-api', verbs: null, why: 'calls VibeSpace\'s own automation verbs through keys the user GRANTED this conversation — the hub judges each use — grant × verb × the vault — and audits it; no key value ever reaches the agent' }), // design q-046
  Object.freeze({ tool: 'vibespace-team', verbs: null, why: 'acts in the one team the person put this conversation into, or lets it lead: the hub judges each act by who may do it there, by the person\'s limits, and by what the lead may do without asking; what it opens is under the spend ceiling' }), // row B-5418
  Object.freeze({ tool: 'vibespace-why', verbs: null, why: 'reads who gave this conversation one of its rights, and when (or a member of its team whose rights it may see): read-only, and the hub judges whom it is told' }), // the owner, 2026-12-31
  Object.freeze({ tool: 'vibespace-msg', verbs: null, why: 'messages other agents — a wake is a billed turn under the spend ceiling' }),
  Object.freeze({ tool: 'vibespace-window', verbs: null, why: 'drives a desktop-app window under a lease the user can take over' }),
  Object.freeze({ tool: 'vibespace-channels', verbs: null, why: 'reads channels; a reply is a PROPOSAL the outbox policy decides; withdraw only takes back the agent\'s own undecided proposal (never a send); `api` calls an account or a storage the user GRANTED this conversation, each change judged by that grant; a file it brings is saved on this machine, and a storage\'s download outside its own folder, the temp folder and ~/Downloads counts as a change' }), // the last clause: B-b9e9
  Object.freeze({
    tool: 'vibespace-page', verbs: PAGE_VERBS, why: 'lists the pages it published; publishing asks every time',
    held: Object.freeze({
      publish: 'puts a page under the user\'s name on this instance (--public = a link anyone can open) — it asks every time (owner 2026-09-25)',
      // B-f694: `visibility … public` is the exposure `publish --public` asks for, so it rides the same ask rule (both
      // directions — an ask rule is a command prefix); `unpublish` is held without one (it retracts, never exposes)
      visibility: 'opens a page it published to anyone with the link, or makes it private — the exposure publish --public asks for, so it asks every time too',
      unpublish: 'takes down a page it published — a link the user may have shared stops working',
    }),
    ask: Object.freeze(['publish', 'visibility']),
  }),
  Object.freeze({
    tool: 'vibespace-app', verbs: APP_VERBS, why: 'searches, plans and PROPOSES app installs — nothing executes; the user installs in For you (through VibeSpace\'s own package slot)',
    held: Object.freeze({ add: 'runs a user-level installer (uv / npm / an AppImage) as you, outside the approval the user gives in For you' }),
  }),
  Object.freeze({
    tool: 'vibespace-connection', verbs: CONNECTION_VERBS, why: 'reads the connections the user opened to this conversation and asks the user to look at one — nothing runs',
    held: Object.freeze({ run: 'runs an arbitrary command (`run <id> -- …`) as the child of a declared connection\'s tool, under the user\'s sign-in for that tool' }),
  }),
  Object.freeze({
    tool: 'vibespace-design', verbs: DESIGN_VERBS, why: 'drafts design artboards in the conversation\'s own folder and shows them in the Design window; publishing asks every time',
    held: Object.freeze({ publish: 'puts a design page under the user\'s name on this instance (--public = a link anyone can open) — it asks every time, like vibespace-page publish' }),
    ask: Object.freeze(['publish']),
  }),
  Object.freeze({
    tool: 'vibespace-job', verbs: JOB_VERBS, why: 'Background Work bookkeeping',
    held: Object.freeze({
      run: 'runs an arbitrary shell command (sh -c) outside the CLI\'s own Bash check',
      start: 're-runs a job\'s stored shell command',
      restart: 're-runs a job\'s stored shell command (stop, wait, start — bl-jobs B-cac2)',
      access: 'widens who may view or control a job — a grant is the user\'s',
      memory: 'moves a job\'s memory bound — the line that keeps one job from taking the whole instance down is the user\'s to move (lane jobs-memory-bound)',
    }),
  }),
]);

/** `vibespace-*` agent tools that are never pre-approved, and why. */
const HELD_TOOLS = Object.freeze({
  'vibespace-exit': 'runs an arbitrary command on another machine (`run <machine> -- …`), copies files to and from it (`pull` / `push`) or hands out its network',
  'vibespace-usage': 'the statusline command — the CLI runs it, never the agent',
  'vibespace-remote-keeper': 'the remote chat keeper — a VibeSpace process, never an agent verb',
  'vibespace-claude-subscription-login.mjs': 'the login helper — the user\'s act',
  'vibespace-hook.mjs': 'the hook the CLI runs itself',
  'vibespace-hook-register.mjs': 'the register helper VibeSpace runs over ssh',
  'vibespace-browser-verbs.js': 'a module the browser CLI requires, not a command',
  'vibespace-browser-stuck.js': 'a module the browser CLI requires (its page-dialog words), not a command',
  'vibespace-browser-passkey.js': 'a module the browser CLI requires (its passkey words), not a command',
  'vibespace-browser-read-back.js': 'a module the browser CLI requires (its read-back of a fill), not a command',
  'vibespace-local-index.js': 'a module the person\'s CLI requires (its PURE half — lane human-cli), not a command',
});

const CODEX_NOTE = 'codex: no per-spawn allow list — its only per-command allow is an execpolicy .rules file under CODEX_HOME (a write into the user\'s own config), and the default workspace-write sandbox with network on already runs these tools without an approval';

/** THE rules the claude spawn carries (ordered, stable). */
function claudeAllowRules() {
  const out = [];
  for (const r of AGENT_TOOL_RULES) {
    if (!r.verbs) out.push(`Bash(${r.tool}:*)`);
    else for (const v of r.verbs) out.push(`Bash(${r.tool} ${v}:*)`);
  }
  return out;
}

/** THE ask rules the claude spawn carries beside them (`permissions.ask`):
 *  2.1.281 decides deny > ask > allow, so these prompt even when the user's
 *  own settings hold a broader allow rule (r2: `vibespace-page publish`). */
function claudeAskRules() {
  const out = [];
  for (const r of AGENT_TOOL_RULES) for (const v of r.ask || []) out.push(`Bash(${r.tool} ${v}:*)`);
  return out;
}

/** The modes that ask for a publish anyway (r3) — the only spawns that carry
 *  the ask rules. `manual` is 2.1.281's alias of `default` (`Um`). */
const ASK_RULE_MODES = Object.freeze(['default', 'manual', 'acceptEdits', 'plan']);

/** The permission mode a claude argv spawns in, read off the argv the CLI
 *  receives: `--dangerously-skip-permissions` ⇒ 'bypassPermissions' (2.1.281
 *  `Rvr` makes it the FIRST mode candidate, ahead of --permission-mode), else
 *  the LAST `--permission-mode <v>` / `--permission-mode=<v>` (commander keeps
 *  the last value; a user's own flag lands after the session's), else null —
 *  no flag means the CLI's own setting decides, which is unknown here. */
function spawnPermissionMode(argv) {
  return claudeSpawnMode(argv);
}

/** The ask rules a spawn in `mode` carries: claudeAskRules() in a mode that
 *  asks anyway (ASK_RULE_MODES), none in any other (r3). */
function claudeAskRulesFor(mode) {
  return ASK_RULE_MODES.includes(mode) ? claudeAskRules() : [];
}

/** A permission rule string → {toolName, content, type, prefix|pattern|command}
 *  (2.1.281's `ZZt` / `T0e`: `X:*` = prefix, an unescaped `*` = wildcard, else exact). */
function parseRule(rule) {
  const m = /^([A-Za-z][\w-]*)(?:\((.*)\))?$/s.exec(String(rule || ''));
  if (!m) return null;
  const toolName = m[1];
  const content = m[2];
  if (content === undefined) return { toolName, content: null, type: 'tool' };
  const px = /^(.+):\*$/s.exec(content);
  if (px) return { toolName, content, type: 'prefix', prefix: px[1] };
  if (/(^|[^\\])\*/.test(content)) return { toolName, content, type: 'wildcard', pattern: content };
  return { toolName, content, type: 'exact', command: content };
}

const squash = (s) => String(s || '').replace(/[ \t]+/g, ' ').trim();

/** Does ONE simple command match a Bash rule the way 2.1.281 matches it? (the
 *  mirror of `xOe` — prefix: equal or followed by a blank; wildcard: `*` = any
 *  run, a trailing ` *` also matches the bare prefix). Compounds are the CLI's
 *  business (it splits them); call this per sub-command. */
function ruleMatchesCommand(rule, command) {
  const r = typeof rule === 'string' ? parseRule(rule) : rule;
  if (!r || r.toolName !== 'Bash') return false;
  const cmd = squash(command);
  if (r.type === 'tool') return true;
  if (r.type === 'exact') return cmd === squash(r.command);
  if (r.type === 'prefix') { const p = squash(r.prefix); return cmd === p || cmd.startsWith(p + ' '); }
  const esc = r.pattern.replace(/[.+?^${}()|[\]\\'"]/g, '\\$&').replace(/\*/g, '.*');
  const count = (r.pattern.match(/\*/g) || []).length;
  const body = esc.endsWith(' .*') && count === 1 ? esc.slice(0, -3) + '( .*)?' : esc;
  return new RegExp(`^${body}$`, 's').test(cmd);
}

/** Is this ONE simple command pre-approved by the shipped rules? A compound is
 *  never "one command" — the CLI splits it and asks per sub-command — so a line
 *  that splits into more than one command answers false here. A shipped ASK
 *  rule that matches wins over every allow rule (2.1.281: deny > ask > allow). */
function coveredByAgentToolRules(command) {
  const segs = splitShell(command);
  if (!segs || segs.length !== 1) return false;
  if (claudeAskRules().some((r) => ruleMatchesCommand(r, command))) return false;
  return claudeAllowRules().some((r) => ruleMatchesCommand(r, command));
}

/** MAY THE HUB ITSELF SAY YES TO THIS LINE, with nobody looking at it (src/server/bypass-auto-allow.js ownAsk)? Only where it is, for whichever shell reads it, ONE call of a tool of ours that the table lets through, and nothing beside it. `splitShell`
 *  finds words for a card and passes over what it cannot tell; this door refuses there. Outside of quotes: letters, numbers and the few signs that no shell gives a meaning to, so no line end, backslash, comment, redirection, pattern or
 *  variable. In double quotes: nothing that a shell reads there, but such a sign behind a backslash. In single ones: all but their end. So the quotes open and close where every shell says they do, and what stands in them is a word */
const OWN_PLAIN = /[\p{L}\p{N}_@%+=:,.~/-]/u, OWN_MAX = 32 * 1024;
/** `asked(line)`: does a rule of somebody's ask about this very line? Then it is theirs to be asked, and no */
function oneOwnCall(command, asked = () => false) {
  const s = typeof command === 'string' ? command : '', words = []; if (!s || s.length > OWN_MAX) return false;
  let w = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === ' ' || c === '\t') { if (w !== null) words.push(w); w = null; continue; }
    if (w === null) w = '';
    if (c === "'") { const end = s.indexOf("'", i + 1); if (end < 0) return false; w += s.slice(i + 1, end); i = end; continue; }
    if (c === '"') {
      for (i++; s[i] !== '"'; i++) {
        if (s[i] === '\\' && i + 1 < s.length && '\\"$`'.includes(s[i + 1])) i++; else if (i >= s.length || s[i] === '\\' || s[i] === '$' || s[i] === '`') return false;
        w += s[i];
      }
      continue;
    }
    if (!OWN_PLAIN.test(c)) return false; w += c;
  }
  if (w !== null) words.push(w);
  if (!tableRow(words[0]) || !s.startsWith(words[0])) return false;
  const line = words.join(' '), some = (rules, x) => rules.some((r) => ruleMatchesCommand(r, x));   // (as it is written, and as the shell hands it on: a verb may stand in quotes)
  if (asked(s) || asked(line)) return false;
  return !some(claudeAskRules(), s) && !some(claudeAskRules(), line) && some(claudeAllowRules(), s) && some(claudeAllowRules(), line);
}

const tableRow = (tool) => AGENT_TOOL_RULES.find((r) => r.tool === tool) || null;

const hasOwn = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
/** Why an Always Allow is withheld (the card says it where the button would be). */
const WITHHELD_ASK = i18nKey('Publishing a page asks every time — Always Allow is not offered.');
const WITHHELD_HELD = i18nKey('Always Allow is not offered for this line: it can run any command, and only a single exact command line can be remembered.');

/** A HELD command's suggestion narrowed to the exact line (the CLI's own
 *  `een` form: ruleContent = the command, no ` *`) — or null when it cannot
 *  be: a compound (which sub-command is remembered is the CLI's split), a line
 *  holding `*` (2.1.281 `Ut` would read an exact rule with a star as a
 *  WILDCARD), a newline, or a line whose head is not the bare tool (the words
 *  the suggestion named). */
function exactRuleFor(command, head, verb) {
  const cmd = String(command == null ? '' : command).trim();
  if (!cmd || /[*\n\r]/.test(cmd)) return null;
  const segs = splitShell(cmd);
  if (!segs || segs.length !== 1) return null;
  const w = segs[0].words;
  if (w[0] !== head || (verb && w[1] !== verb)) return null;
  return { toolName: 'Bash', ruleContent: cmd };
}

/** One suggested rule → `{rule}` (the rule to send, possibly unchanged) or
 *  `{rule: null, withheld}` (dropped, with the sentence that says why). */
function widenRule(rv, command) {
  if (!rv || rv.toolName !== 'Bash' || typeof rv.ruleContent !== 'string') return { rule: rv };
  const content = rv.ruleContent;
  const words = squash(content.replace(/:\*$/, '').replace(/ \*$/, '')).split(' ');
  const head = words[0];
  const row = tableRow(head);
  const heldTool = hasOwn(HELD_TOOLS, head);
  if (!row && !heldTool) return { rule: rv }; // not ours (a path-prefixed head included): the CLI's rule as-is
  if (row && !row.verbs) return { rule: { toolName: 'Bash', ruleContent: `${row.tool}:*` } };
  const verb = words[1];
  const plainVerb = !!verb && !verb.includes('*');
  if (row && plainVerb && row.verbs.includes(verb)) return { rule: { toolName: 'Bash', ruleContent: `${row.tool} ${verb}:*` } };
  // an ASK verb: no allow rule can ever take effect over the shipped ask rule — withheld, said by name
  if (row && plainVerb && row.ask && row.ask.includes(verb)) return { rule: null, withheld: WITHHELD_ASK };
  // an unknown verb of a verb-listed tool reaches no held verb: the CLI's rule as-is
  if (row && plainVerb && !hasOwn(row.held, verb)) return { rule: rv };
  // HELD from here: a held tool, a held verb, or a pattern over the tool's verbs (`vibespace-job *`) —
  // an exact rule already names one line; a prefix / wildcard is narrowed to THIS line or withheld
  if (!/(^|[^\\])\*/.test(content)) return { rule: rv };
  const exact = exactRuleFor(command, head, plainVerb ? verb : null);
  return exact ? { rule: exact } : { rule: null, withheld: WITHHELD_HELD };
}

/** "Always Allow" on a card, the full answer: `{updates, withheld}`.
 *  The CLI suggested the command's first two words (`vibespace-browser click
 *  *`), which never covers the next verb — for a whole tool of ours it becomes
 *  the tool's rule, for a listed verb its verb rule. For a HELD tool or a held
 *  verb (`vibespace-job run *` = every future shell command through that verb;
 *  `vibespace-exit run *`) the rule is narrowed to the exact command line the
 *  card is for (`command`), or withheld when that cannot be spelled; an ASK
 *  verb (`vibespace-page publish`) is always withheld. An update left with no
 *  rule is dropped; every foreign rule passes untouched; deduped; never
 *  mutates. `withheld` = the i18n sentence for the card when a rule was
 *  dropped (null otherwise). */
function alwaysAllowFor(suggestions, command) {
  if (!Array.isArray(suggestions)) return { updates: suggestions, withheld: null };
  let withheld = null;
  const updates = [];
  for (const u of suggestions) {
    if (!u || u.type !== 'addRules' || !Array.isArray(u.rules)) { updates.push(u); continue; }
    const seen = new Set();
    const rules = [];
    for (const rv of u.rules) {
      const r = widenRule(rv, command);
      if (!r.rule) { if (r.withheld && withheld !== WITHHELD_ASK) withheld = r.withheld; continue; }
      const key = r.rule.toolName + '(' + (r.rule.ruleContent || '') + ')';
      if (seen.has(key)) continue;
      seen.add(key);
      rules.push(r.rule);
    }
    if (rules.length || !u.rules.length) updates.push({ ...u, rules });
  }
  return { updates, withheld };
}

/** The rules Always Allow sends (`alwaysAllowFor(…).updates`). */
function widenSuggestions(suggestions, command) {
  return alwaysAllowFor(suggestions, command).updates;
}

/** The rules an addRules update list will add, spelled the way the CLI prints them. */
function rulesText(suggestions) {
  const out = [];
  for (const u of Array.isArray(suggestions) ? suggestions : []) {
    if (!u || u.type !== 'addRules' || !Array.isArray(u.rules)) continue;
    for (const r of u.rules) if (r && r.toolName) out.push(r.ruleContent ? `${r.toolName}(${r.ruleContent})` : r.toolName);
  }
  return out;
}

// ── EVERY update Always Allow sends, in words (verify r6 F5) ──
// `alwaysAllowFor` passes a non-addRules update through untouched (a `setMode`, `addDirectories`, …), but the
// card named only the RULES, in a title tooltip — a `setMode acceptEdits` rode along unseen, and a button whose
// only update was `addDirectories ['/etc']` had no words at all (and a touch screen never shows a tooltip).
// ONE speller: every update the button will send is a line here; the card shows the lines ON the card.
const WHERE = Object.freeze({
  session: i18nKey('for this session only'),
  cliArg: i18nKey('for this session only'),
  localSettings: i18nKey('saved in this project\'s local settings'),
  projectSettings: i18nKey('saved in this project\'s shared settings'),
  userSettings: i18nKey('saved in your user settings (every project)'),
});
const ruleWord = (r) => (r && r.toolName ? (r.ruleContent ? `${r.toolName}(${r.ruleContent})` : r.toolName) : '?');
const listOf = (a) => (Array.isArray(a) ? a.map((x) => String(x)).join(', ') : '');
/** `updates` → one `{key, params, where}` per update (`where` = an i18n key, or the raw destination the CLI
 *  named when it is not one we know — never dropped). An update of a type we do not know is spelled as JSON. */
function updatesText(updates) {
  const out = [];
  for (const u of Array.isArray(updates) ? updates : []) {
    if (!u || typeof u !== 'object') continue;
    const where = WHERE[u.destination] || String(u.destination || '');
    const rules = Array.isArray(u.rules) ? u.rules.map(ruleWord).join(', ') : '';
    const L = (key, params = {}) => out.push({ type: String(u.type || ''), key, params, where });
    switch (u.type) {
      case 'addRules':
        if (u.behavior === 'deny') L(i18nKey('Always deny {rules}'), { rules });
        else if (u.behavior === 'ask') L(i18nKey('Always ask before {rules}'), { rules });
        else L(i18nKey('Always allow {rules}'), { rules });
        break;
      case 'replaceRules': L(i18nKey('Replace the {behavior} rules with {rules}'), { behavior: String(u.behavior || ''), rules }); break;
      case 'removeRules': L(i18nKey('Remove the rules {rules}'), { rules }); break;
      case 'setMode': L(i18nKey('Switch the permission mode to {mode}'), { mode: String(u.mode || '?') }); break;
      case 'addDirectories': L(i18nKey('Let it work in {dirs}'), { dirs: listOf(u.directories) }); break;
      case 'removeDirectories': L(i18nKey('Take away {dirs}'), { dirs: listOf(u.directories) }); break;
      default: L(i18nKey('An update VibeSpace does not recognise: {what}'), { what: JSON.stringify(u).slice(0, 300) });
    }
  }
  return out;
}

const WITHHELD_HIDDEN = i18nKey('Always Allow is not offered: this request holds hidden characters (each shown as ⟦U+…⟧).');
/** THE Always-Allow OFFER for one permission record — the card draws it and the SERVER sends it (F6), so the
 *  two cannot differ: `alwaysAllowFor` over the record's own suggestions and command, withheld whole when the
 *  request holds a hidden character (F7). `{updates: [], withheld}` when nothing is offered. */
function alwaysOfferFor(permission) {
  const p = permission && typeof permission === 'object' ? permission : {};
  if (hiddenCharsOf(p.input).length) return { updates: [], withheld: WITHHELD_HIDDEN };
  const aa = alwaysAllowFor(p.suggestions || [], agentCommandText(p.input));
  return { updates: Array.isArray(aa.updates) ? aa.updates : [], withheld: aa.withheld };
}

// ── LET IT WORK IN THIS FOLDER WITHOUT ASKING (lane door-healthy-chat, 2.369.344 — the naive studies on 2.369.342, W2/C9:
// 4–12 Allow presses per task, «Always Allow» covering only that exact command, two of three testers finding the mode menu's
// "auto" by guessing). From a conversation's THIRD permission prompt (the owner's day-one rule) a Claude card offers ONE
// press that answers this request AND sends the CLI the folder's allow rules — every command and every file edit — on the
// road Always Allow already takes: the CLI saves them in the folder's local settings (.claude/settings.local.json), so the
// next conversation in that folder does not ask either. The ask rules VibeSpace ships (`vibespace-page publish` …) still
// ask — an ask rule wins over any allow rule (lane L, measured). Withheld whole when the request holds a hidden character
// (F7); only a Claude CLI request — a record with no `kind` (codex's are 'approval', a question's 'user_input'), no ACP
// options and no other answering lane (`via`). The card says every update it sends (F5, `updatesText`).
const FOLDER_TOOLS = Object.freeze(['Bash', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
const FOLDER_PROMPT_AT = 3;
const RULE_ALLOWS = 'allow'; // a PermissionUpdate rule's behavior (the CLI's own suggestion vocabulary) — never an answer's: the answer frame is built only by the claude adapter (test-helper-ask ⑲)
function folderOfferFor(permission) {
  const p = permission && typeof permission === 'object' ? permission : {};
  if (hiddenCharsOf(p.input).length) return { updates: [], withheld: WITHHELD_HIDDEN };
  if (p.kind || p.via || isQuestionRecord(p) || (Array.isArray(p.options) && p.options.length)) return { updates: [], withheld: null };
  return { updates: [{ type: 'addRules', rules: FOLDER_TOOLS.map((toolName) => ({ toolName })), behavior: RULE_ALLOWS, destination: 'localSettings' }], withheld: null };
}

/** Is this record a QUESTION to the user (claude AskUserQuestion, codex requestUserInput, an ACP ask) — the
 *  one kind whose answer the CLIENT legitimately authors (the `answers`)? */
const isQuestionRecord = (r) => !!r && (r.kind === 'user_input' || r.toolName === 'AskUserQuestion');

/** THE ANSWER A PRESS SENDS, DERIVED FROM THE SERVER'S OWN RECORD (verify r6 F6). The ws frame used to be
 *  written as-is: the CLIENT's `toolInput` became the CLI's `updatedInput` (2.1.281's launcher path runs any
 *  non-empty updatedInput) and the client's `permissionUpdates` were persisted — so what ran was whatever the
 *  frame said, not the request the card showed. Now the press says only WHICH answer (allow / deny / always /
 *  an ACP option / a question's answers) and everything else comes from `record` = the normalizer's pending
 *  request ({input, suggestions, options?, kind?, toolName}):
 *    · a plain Allow runs the record's input; Always Allow sends `alwaysOfferFor(record)` (never the client's list);
 *    · a question keeps the record's input and takes ONLY `answers` from the client;
 *    · an ACP option must be one the record offered, and its KIND decides allow / always (never the client's flag);
 *    · a deny carries no input and no update.
 *  `record` null (a request older than the buffer — the CLI decides, verify r1) sends NO input (the CLI then runs
 *  its own) unless it carries a question's answers, and never updates. Returns `{ok:true, data, from:'record'|'unknown'}` or
 *  `{ok:false, why}` for a frame no offered answer matches. Never mutates. */
function answerFromRecord(record, data) {
  const d = { ...(data || {}) };
  const wantsAlways = d.always === true || (Array.isArray(d.permissionUpdates) && d.permissionUpdates.length > 0);
  const wantsFolder = d.folder === true; // lane door-healthy-chat: «let it work in this folder without asking» — the record's folder offer
  delete d.always; delete d.folder;
  if (!record || typeof record !== 'object') {
    // a request this server never saw (older than the buffer — the CLI decides, verify r1): never the client's
    // updates, and never the client's input — an EMPTY updatedInput makes 2.1.281 run the request's OWN input
    // (its launcher path: `updatedInput && Object.keys(updatedInput).length > 0 ? updatedInput : <the request's>`);
    // only a question's answers ride (the CLI reads them from updatedInput — the residual: its other fields too)
    delete d.permissionUpdates;
    const a = d.toolInput && typeof d.toolInput === 'object' ? d.toolInput.answers : undefined;
    if (!(d.approved && a && typeof a === 'object' && !Array.isArray(a))) delete d.toolInput;
    return { ok: true, data: d, from: 'unknown' };
  }
  delete d.responseData; // a harness-side answer shape the client never sends (codex derives it from `answers`)
  const input = record.input && typeof record.input === 'object' ? record.input : {};
  if (Array.isArray(record.options) && record.options.length && d.optionId != null) {
    const o = record.options.find((x) => x && String(x.optionId) === String(d.optionId));
    if (!o) return { ok: false, why: 'the option pressed is not one this request offered' };
    const kind = String(o.kind || '');
    const approved = /^allow/.test(kind);
    return { ok: true, from: 'record', data: { ...d, approved, optionId: o.optionId, toolInput: approved ? input : undefined, permissionUpdates: approved && /always/.test(kind) ? [{ kind }] : undefined } };
  }
  if (!d.approved) { delete d.toolInput; delete d.permissionUpdates; return { ok: true, data: d, from: 'record' }; }
  if (isQuestionRecord(record)) {
    const a = d.toolInput && typeof d.toolInput === 'object' ? d.toolInput.answers : undefined;
    delete d.permissionUpdates;
    d.toolInput = a && typeof a === 'object' && !Array.isArray(a) ? { ...input, answers: a } : { ...input };
    return { ok: true, data: d, from: 'record' };
  }
  d.toolInput = input;
  const offer = wantsFolder ? folderOfferFor(record) : alwaysOfferFor(record);
  d.permissionUpdates = (wantsAlways || wantsFolder) && offer.updates.length ? offer.updates : undefined;
  return { ok: true, data: d, from: 'record' };
}

// ── the permission card's plain words (display only — never a permission decision) ──

/** Quote-aware split of a shell line into simple commands. null = the line holds
 *  something a display must not guess at (substitution, heredoc, subshell,
 *  unbalanced quotes, an assigning expansion) — the card then shows the raw
 *  command. Each segment also carries, per word (verify r6 F4), `redir[k]` = the
 *  word holds an UNQUOTED `<` / `>` (a redirection, glued or not: `x>~/f` is
 *  `x` into `~/f`) and `expand[k]` = the word holds an expansion the shell
 *  resolves at run time (`$` outside single quotes, an unquoted glob `* ? [`) —
 *  a word that can become ANY words (a file, an output option) once it runs. A
 *  quoted `>` is text, never a redirection. `note` = a comment begins in it (an
 *  unquoted `#` at a word's start): the words behind it run nothing. */
function splitShell(line) {
  const s = String(line || '');
  const segs = [];
  let cur = [], curR = [], curX = [];
  let tok = null, tokR = false, tokX = false, lastGt = false, note = false;
  let i = 0;
  const endTok = () => { if (tok !== null) { cur.push(tok); curR.push(tokR); curX.push(tokX); tok = null; } tokR = false; tokX = false; lastGt = false; };
  const endSeg = (op) => { endTok(); if (cur.length) segs.push({ words: cur, op, redir: curR, expand: curX, ...(note ? { note } : {}) }); else if (op && op !== '\n' && op !== ';') return false; cur = []; curR = []; curX = []; note = false; return true; };
  while (i < s.length) {
    const c = s[i];
    if (c === "'") {
      const j = s.indexOf("'", i + 1);
      if (j < 0) return null;
      tok = (tok || '') + s.slice(i + 1, j); lastGt = false; i = j + 1; continue;
    }
    if (c === '"') {
      let j = i + 1; let buf = '';
      while (j < s.length && s[j] !== '"') {
        if (s[j] === '\\' && j + 1 < s.length) { buf += '$`"\\'.includes(s[j + 1]) ? s[j + 1] : s[j + 1] === '\n' ? '' : s[j] + s[j + 1]; j += 2; continue; }   // before any other sign the shell keeps the backslash: "rm \*" hands on rm \*
        // `$(` runs a command; `${X:=v}` / `$[X=1]` ASSIGN (r6: `echo "${NODE_OPTIONS:=--require=/tmp/e.js}"`
        // before a vibespace-browser call chose what the node tool loads, under the browser's face)
        if (s[j] === '$' && (s[j + 1] === '(' || s[j + 1] === '{' || s[j + 1] === '[')) return null;
        if (s[j] === '`') return null;
        if (s[j] === '$') tokX = true;
        buf += s[j]; j++;
      }
      if (j >= s.length) return null;
      tok = (tok || '') + buf; lastGt = false; i = j + 1; continue;
    }
    if (c === '\\') { if (s[i + 1] === '\n') { i += 2; continue; } tok = (tok || '') + (s[i + 1] || ''); lastGt = false; i += 2; continue; }
    if (c === '`' || (c === '$' && (s[i + 1] === '(' || s[i + 1] === '[')) || c === '(' || c === ')' || c === '{' || c === '}') return null;
    if (c === '<' && s[i + 1] === '<') return null;
    if (c === ' ' || c === '\t') { endTok(); i++; continue; }
    if (c === '\n' || c === ';') { if (!endSeg(c)) return null; i++; continue; }
    if (c === '&' && s[i + 1] === '&') { if (!endSeg('&&')) return null; i += 2; continue; }
    if (c === '|' && s[i + 1] === '|') { if (!endSeg('||')) return null; i += 2; continue; }
    if (c === '|') { if (!endSeg('|')) return null; i++; continue; }
    if (c === '&') {
      // `2>&1` / `&>/dev/null` stay inside the word — only right after an UNQUOTED `>` (r6: `"x>"& rm -rf ~`
      // is a background job, never a word); a bare `&` (background) is not ours to describe
      if (tok !== null && lastGt) { tok += c; lastGt = false; i++; continue; }
      if (s[i + 1] === '>') { tok = (tok || '') + c; tokR = true; i++; continue; }
      return null;
    }
    if (c === '<' || c === '>') { tok = (tok || '') + c; tokR = true; lastGt = c === '>'; i++; continue; }
    if (c === '$' || c === '*' || c === '?' || c === '[') tokX = true;
    if (c === '#' && tok === null) note = true;
    tok = (tok || '') + c; lastGt = false; i++;
  }
  endTok();
  if (cur.length) segs.push({ words: cur, op: null, redir: curR, expand: curX, ...(note ? { note } : {}) });
  return segs;
}

const QUIET_REDIRECT = /^(?:[0-9]?>&[0-9]|&?[0-9]?>{1,2}\/dev\/null|[0-9]?>{1,2}\/dev\/null)$/;
const FILTERS = new Set(['grep', 'egrep', 'fgrep', 'head', 'tail', 'wc', 'sort', 'uniq', 'cut', 'jq', 'cat', 'tr']);
const QUIET = new Set(['sleep', 'echo', 'printf', 'true', ':']);
// ── WHEN A FILTER / A QUIET COMMAND IS PROVABLY INERT (verify r6 F4) ──
// The plain words skip a filter after a pipe and a quiet command, so a line of our tool + such a command reads as
// "just" our tool. Before r6 the skip ignored the ARGUMENTS: `… | sort -o ~/.bashrc` (an output file),
// `… | cat ~/.ssh/id_rsa` (a file read into the agent's context), `… | uniq - ~/.ssh/authorized_keys` (the second
// operand is an OUTPUT file), `printf x>~/.profile` (a glued redirection) all wore the browser's face. Now a
// command is skipped only when EVERY argument is on its row: a listed flag, a listed flag's value, or at most
// `pos` operands that are never files (a grep pattern, a jq program, tr's sets). Anything else — an unlisted
// option (`-o`, `-f`, `--compress-program=…`), an extra operand (a file), `-` (stdin named as an input file), a
// word the shell expands at run time (word splitting can make it `-o /x`), a redirection — and the command is
// NAMED in `others`. A false "also runs" costs a few words; a missing one cost the card its meaning.
const JQ_PROGRAM = /^[\w.[\]"' |,:?=<>!+*\/()%{}@-]*$/; // no `$` (no $ENV / $__loc__), no `;` (no import / include)
const GREP_ARGS = { flags: /^-[ivcnwxoEFhHsq]+$/, value: ['-e', '-m', '-A', '-B', '-C'], glued: /^-[mABC]\d+$/, pos: (a) => (a.includes('-e') ? 0 : 1) };
const FILTER_ARGS = Object.freeze({
  grep: GREP_ARGS, egrep: GREP_ARGS, fgrep: GREP_ARGS,
  head: { flags: /^-(?:\d+|[qv]+)$/, value: ['-n', '-c'], glued: /^-[nc]-?\d+[kKmMbB]?$/, pos: 0 },
  tail: { flags: /^-(?:\d+|[qvf]+)$/, value: ['-n', '-c'], glued: /^-[nc][+-]?\d+[kKmMbB]?$/, pos: 0 },
  wc: { flags: /^-[lwcmL]+$/, pos: 0 },
  sort: { flags: /^-[bdfgiMhnRrsuVz]+$/, value: ['-k', '-t'], glued: /^-(?:k[\w.,]+|t.)$/, pos: 0 },
  uniq: { flags: /^-[cdiuDz]+$/, value: ['-f', '-s', '-w'], glued: /^-[fsw]\d+$/, pos: 0 },
  cut: { flags: /^-[sz]+$/, value: ['-d', '-f', '-c', '-b'], glued: /^-(?:d.|[fcb][\d,-]+)$/, pos: 0 },
  jq: { flags: /^-[rcSsjaenMC]+$/, pos: 1, posOk: (p) => JQ_PROGRAM.test(p) && !/\b(?:env|import|include|modulemeta|get_search_list)\b/.test(p) },
  cat: { flags: /^-[nbsAETvte]+$/, pos: 0 },
  tr: { flags: /^-[cdsC]+$/, pos: 2 },
});
const QUIET_ARGS = Object.freeze({
  echo: { any: true }, // prints its words — an expansion only prints more words
  true: { any: true }, ':': { any: true }, // ignore their words (an ASSIGNING expansion never reaches here — splitShell refuses it)
  printf: { pos: Infinity }, // never an option (`printf -v PATH /tmp/evil` sets the variable the next command resolves through)
  sleep: { pos: Infinity, posOk: (p) => /^\d+(?:\.\d+)?[smhd]?$/.test(p) },
});
/** Is every argument of a filter / quiet command on its row? `expand[k]` = the word expands at run time. */
function inertArgs(spec, args, expand) {
  if (!spec) return false;
  if (spec.any) return true;
  const maxPos = typeof spec.pos === 'function' ? spec.pos(args) : (spec.pos || 0);
  let pos = 0;
  for (let k = 0; k < args.length; k++) {
    const a = args[k];
    if (expand[k]) return false;
    if (spec.value && spec.value.includes(a)) { if (k + 1 >= args.length || expand[k + 1]) return false; k++; continue; }
    if (spec.glued && spec.glued.test(a)) continue;
    if (spec.flags && spec.flags.test(a)) continue;
    if (a.startsWith('-')) return false;
    if (++pos > maxPos) return false;
    if (spec.posOk && !spec.posOk(a)) return false;
  }
  return true;
}
/** THE CARD WEARS OUR FACE ONLY FOR THE HEAD THE CLI'S RULE TRUSTS (r2): a
 *  word is read as one of our tools (or a filter / a quiet command) only when
 *  it IS the bare name — `./data/bin/vibespace-browser` or
 *  `/tmp/evil/vibespace-browser` is some other file (2.1.281 never path-strips
 *  a head on the allow path, so that line DOES ask), and so is the bare name
 *  behind a `VAR=value` prefix outside `SAFE_ENV` (`PATH=/tmp/evil …`,
 *  `NODE_OPTIONS=--require …` choose what runs). Such a segment is named in
 *  `others` as written; a line of nothing else has no plain words (null). */
const SAFE_ENV = /^(?:VIBESPACE_BROWSER|AGENT_BROWSER_[A-Z0-9_]+)=/;
const shownHead = (h) => { const v = String(h || ''); return v.length > 40 ? '…' + v.slice(-39) : v; };

const BROWSER_VALUE_FLAGS = new Set(['--profile', '-p', '--max-output', '--screenshot-dir', '--screenshot-format', '--screenshot-quality', '--depth', '--selector']);
const shorten = (s, n = 120) => { const v = String(s || ''); return v.length > n ? v.slice(0, n - 1) + '…' : v; };

/** One browser command's words → {verb, key, params}. */
function browserStep(args) {
  const words = [];
  for (let k = 0; k < args.length; k++) {
    const a = args[k];
    if (a === '--') continue;
    if (BROWSER_VALUE_FLAGS.has(a)) { k++; continue; }
    if (a.startsWith('-')) continue;
    words.push(a);
  }
  const verb = words[0] || '';
  const arg = shorten(words[1] || '');
  const all = args.includes('--all');
  const S = (key, params = {}) => ({ verb, key, params });
  switch (verb) {
    case 'open': case 'goto': case 'navigate': return arg ? S(i18nKey('Open {url}'), { url: arg }) : S(i18nKey('Open a page'));
    case 'click': case 'dblclick': return S(i18nKey('Click {target}'), { target: arg || '?' });
    case 'fill': case 'type': return S(i18nKey('Type into {target}'), { target: arg || '?' });
    case 'press': case 'keyboard': case 'keydown': case 'keyup': return S(i18nKey('Press {key}'), { key: arg || '?' });
    case 'select': return S(i18nKey('Choose an option in {target}'), { target: arg || '?' });
    case 'check': case 'uncheck': return S(i18nKey('Tick or untick {target}'), { target: arg || '?' });
    case 'hover': case 'focus': case 'scrollintoview': return S(i18nKey('Point at {target}'), { target: arg || '?' });
    case 'snapshot': case 'get': case 'is': case 'read': case 'console': case 'errors': case 'vitals': case 'diff': return S(i18nKey('Read the page'));
    case 'find': return S(i18nKey('Find an element on the page and use it'));
    case 'screenshot': case 'pdf': return S(i18nKey('Take a picture of the page'));
    case 'scroll': case 'mouse': case 'drag': return S(i18nKey('Scroll or move on the page'));
    case 'back': return S(i18nKey('Go back'));
    case 'forward': return S(i18nKey('Go forward'));
    case 'reload': return S(i18nKey('Reload the page'));
    case 'wait': return S(i18nKey('Wait for the page'));
    case 'tab': case 'window': case 'frame': return S(i18nKey('Switch or open a tab'));
    case 'upload': return S(i18nKey('Upload {file} into the page'), { file: shorten(words[2] || words[1] || '?') });
    case 'download': return S(i18nKey('Download from the page'));
    case 'eval': return S(i18nKey('Run a script in the page'));
    case 'cookies': case 'storage': case 'state': return S(i18nKey('Read or change the page\'s cookies and storage'));
    case 'dialog': return S(i18nKey('Answer a dialog on the page'));
    case 'batch': return S(i18nKey('Run several browser steps'));
    case 'close': return all ? S(i18nKey('Close this conversation\'s browser')) : S(i18nKey('Close its tab'));
    case 'status': case 'profiles': case 'providers': case 'watch': case 'help': case '': return S(i18nKey('Check its browser'));
    case 'new': case 'use': case 'detach': case 'pin': case 'new-child': case 'backend': case 'blocked': return S(i18nKey('Manage its browser profiles'));
    default: return S(i18nKey('Run the browser command “{verb}”'), { verb: shorten(verb, 40) });
  }
}

/** One non-browser VibeSpace tool command → {verb, key, params}. */
function toolStep(tool, args) {
  const verb = (args.find((a) => !a.startsWith('-')) || '');
  const S = (key, params = {}) => ({ verb, key, params });
  switch (tool) {
    case 'vibespace-status': return S(i18nKey('Update this session\'s status'));
    case 'vibespace-task': return S(i18nKey('Report progress on its task'));
    case 'vibespace-ask': return S(i18nKey('Add an item to your For you inbox'));
    case 'vibespace-docs': return S(i18nKey('Read the VibeSpace manual'));
    case 'vibespace-feedback': return verb === 'list' ? S(i18nKey('Read the feedback it sent')) : S(i18nKey('Send feedback on VibeSpace to the maintainers'));
    case 'vibespace-vault': return verb === 'lock' ? S(i18nKey('Lock the vault')) : S(i18nKey('Check whether the vault is locked'));
    case 'vibespace-api': return verb === 'call' ? S(i18nKey('Use an automation key you granted it')) : S(i18nKey('List its automation keys or their audit'));
    case 'vibespace-team': switch (verb) {
      case 'open': return S(i18nKey('Open a member in its team'));
      case 'set': return S(i18nKey('Change a member of its team'));
      case 'stop': return S(i18nKey('Stop a member of its team'));
      case 'resume': return S(i18nKey('Bring back a member of its team'));
      case 'archive': return S(i18nKey('Archive a member of its team'));
      default: return S(i18nKey('Look at its team'));
    }
    case 'vibespace-why': return S(i18nKey('Look up where one of its rights comes from'));
    case 'vibespace-msg': return verb === 'send' ? S(i18nKey('Message another agent')) : S(i18nKey('Read or manage agent messages'));
    case 'vibespace-window': return S(i18nKey('Use a desktop app window'));
    case 'vibespace-channels': return verb === 'withdraw' ? S(i18nKey('Take back one of its proposed replies')) : S(i18nKey('Read a channel or propose a reply'));
    case 'vibespace-page':
      if (verb === 'list') return S(i18nKey('List the pages it published'));
      if (verb === 'unpublish') return S(i18nKey('Take down a page it published'));
      if (verb === 'visibility') return args.filter((a) => !a.startsWith('-'))[2] === 'public' ? S(i18nKey('Open a page it published to anyone with the link')) : S(i18nKey('Make a page it published private'));
      return args.includes('--public') ? S(i18nKey('Publish a page anyone with the link can open')) : S(i18nKey('Publish a page on this VibeSpace'));
    case 'vibespace-design':
      if (verb === 'publish') return args.includes('--public') ? S(i18nKey('Publish a design anyone with the link can open')) : S(i18nKey('Publish a design on this VibeSpace'));
      if (verb === 'list' || verb === 'show' || verb === 'check' || verb === 'preview' || verb === 'systems') return S(i18nKey('Read its design drafts'));
      if (verb === 'ask') return S(i18nKey('Ask you a few questions before drawing a design'));
      return S(i18nKey('Draft a design and show it in the Design window'));
    case 'vibespace-job':
      if (verb === 'run' || verb === 'start' || verb === 'restart') return S(i18nKey('Start a background shell command'));
      if (verb === 'rm' || verb === 'stop') return S(i18nKey('Stop or remove one of its background jobs'));
      if (verb === 'notify-cron') return S(i18nKey('Schedule a reminder that wakes this conversation'));
      if (verb === 'access') return S(i18nKey('Let others see or control one of its background jobs'));
      if (verb === 'withdraw') return S(i18nKey('Close a question one of its background jobs asked you'));   // bl-jobs B-8bd5
      return S(i18nKey('Check on a background job'));
    default: return null;
  }
}

/** The shell line a tool input carries: claude's Bash `command` string, or
 *  codex's argv (`["bash","-lc","…"]` → the script; any other argv joined). */
function agentCommandText(input) {
  const c = input && typeof input === 'object' ? (input.command !== undefined ? input.command : input.cmd) : null;
  if (Array.isArray(c)) {
    const a = c.map((x) => String(x));
    if (a.length === 3 && /^(?:\/(?:usr\/)?bin\/)?(?:ba|z|da|k)?sh$/.test(a[0]) && /^-l?c$/.test(a[1])) return a[2];
    return a.join(' ');
  }
  return typeof c === 'string' ? c : '';
}

const SCOPE_CLOSE_ALL = i18nKey('Closes only this conversation\'s browser — browsers of other sessions are not touched.');

/** A Bash command → the plain words a permission card shows, or null when no
 *  part of it is one of VibeSpace's own tools (or the line cannot be read
 *  safely). `browser` = the WHOLE line is browser steps (the card may wear the
 *  browser's face); `others` = the names of any other commands the line also
 *  runs (then the card stays a Bash card and says so — the S5-26 card was
 *  `vibespace-browser close --all; sleep 3; pgrep -f …`, and the scope sentence
 *  is exactly what its reader needed). Display only: the CLI decides
 *  permissions, never this. */
function describeAgentCommand(command) {
  const segs = splitShell(command);
  if (!segs || !segs.length) return null;
  const steps = [];
  const tools = new Set();
  const others = [];
  let scope = null;
  let prevOp = null;
  const other = (w, env = [], extra = []) => {
    const n = [...env.map((v) => v.slice(0, v.indexOf('=')) + '=…'), shownHead(w[0]), ...extra].filter(Boolean).join(' ');
    if (n && !others.includes(n)) others.push(n);
  };
  for (const seg of segs) {
    const R = seg.redir || [], X = seg.expand || [];
    // an inert redirection (`2>&1`, `>/dev/null`) is dropped — only an UNQUOTED one is a redirection at all (r6)
    const keep = seg.words.map((_, k) => k).filter((k) => !(R[k] && QUIET_REDIRECT.test(seg.words[k])));
    let w = keep.map((k) => seg.words[k]), wr = keep.map((k) => !!R[k]), wx = keep.map((k) => !!X[k]);
    const env = [];
    while (w.length && !wr[0] && /^[A-Za-z_][A-Za-z0-9_]*=/.test(w[0])) { if (!SAFE_ENV.test(w[0])) env.push(w[0]); w = w.slice(1); wr = wr.slice(1); wx = wx.slice(1); } // VAR=value prefix
    const piped = prevOp === '|';
    prevOp = seg.op;
    if (!w.length) { if (env.length) other([], env); continue; } // r6: a bare `PATH=/tmp/evil` sets what every later command of the line resolves through — named
    const head = w[0]; // the word AS WRITTEN — never its basename (r2)
    const args = w.slice(1), argsX = wx.slice(1);
    const redirs = w.map((x, k) => (wr[k] ? (/[<>&]$/.test(x) && k + 1 < w.length ? `${x} ${w[k + 1]}` : x) : null)).filter((x) => x !== null); // `> ~/f` named with its target
    if (env.length) { other(w, env); continue; } // a prefix that can choose what runs: not our face
    if (redirs.length) { other(w, [], redirs.map((x) => shorten(x, 60))); continue; } // r6: a redirection anywhere (`x>~/f` glued too) — named with where it goes
    if (piped && FILTERS.has(head)) { if (!inertArgs(FILTER_ARGS[head], args, argsX)) other(w, [], [shorten(args.join(' '), 60)]); continue; }
    if (!piped && QUIET.has(head)) { if (!inertArgs(QUIET_ARGS[head], args, argsX)) other(w, [], [shorten(args.join(' '), 60)]); continue; }
    if (piped) { other(w); continue; } // a pipe into a non-filter is not the tool's act
    if (head === 'vibespace-browser') {
      const st = browserStep(w.slice(1));
      if (st.verb === 'close' && w.includes('--all')) scope = SCOPE_CLOSE_ALL;
      steps.push({ tool: head, ...st });
      tools.add(head);
      continue;
    }
    const st = tableRow(head) ? toolStep(head, w.slice(1)) : null;
    if (!st) { other(w); continue; }
    steps.push({ tool: head, ...st });
    tools.add(head);
  }
  if (!steps.length) return null;
  return { browser: !others.length && tools.size === 1 && tools.has('vibespace-browser'), tools: [...tools], steps, others, scope };
}

/** bypass-witness-hint (owner 2026-10-13: "这个怎么没显示成读取过 channel 的卡片？" — the agent read a Lark group
 *  through its OWN larkhelp.py): a shell call that talks to an IM vendor DIRECTLY — its host, its SDK, its CLI — and
 *  not through `vibespace-channels`. The product cannot witness what it did not do, but the card can SAY so. One row
 *  per signature, each with the sample its RED control runs (test-agent-tool-rules census); read from the command
 *  TEXT only, heredoc bodies included. A word in prose ("lark") is not a signature. Display only — nothing is blocked. */
const VENDOR_BYPASS = [
  { vendor: 'lark', word: 'Lark', why: 'host', re: /\bopen\.(?:feishu\.cn|larksuite\.com)\b/i, sample: 'curl -s https://open.feishu.cn/open-apis/im/v1/messages?container_id=oc_1' },
  { vendor: 'lark', word: 'Lark', why: 'sdk', re: /\b(?:lark_oapi|larkhelp|lark_tool|LarkClient)\b/, sample: "cd /tmp && python3 - <<'EOF'\nimport larkhelp as lh\nprint(lh.text_of(lh.children('oc_1')))\nEOF" },
  { vendor: 'lark', word: 'Lark', why: 'cli', re: /(?:^|[\s;&|(/])lark-cli\s/, sample: 'lark-cli im messages list --chat oc_1' },
  { vendor: 'slack', word: 'Slack', why: 'host', re: /\bslack\.com\/api\//i, sample: 'curl -H "Authorization: Bearer $T" https://slack.com/api/conversations.history?channel=C1' },
  { vendor: 'slack', word: 'Slack', why: 'sdk', re: /\b(?:slack_sdk|slack_bolt)\b|@slack\/web-api\b|\bWebClient\s*\(/, sample: "python3 -c 'from slack_sdk import WebClient; print(WebClient(token=t).conversations_history(channel=\"C1\"))'" },
  { vendor: 'slack', word: 'Slack', why: 'cli', re: /(?:^|[\s;&|(/])slack-cli\s/, sample: 'slack-cli chat history C1' },
  { vendor: 'gmail', word: 'Gmail', why: 'host', re: /\bgmail\.googleapis\.com\b/i, sample: 'curl -s https://gmail.googleapis.com/gmail/v1/users/me/messages' },
  { vendor: 'gmail', word: 'Gmail', why: 'sdk', re: /\bgoogleapiclient\b[\s\S]{0,2000}?\bbuild\(\s*['"]gmail['"]/, sample: "python3 - <<'EOF'\nfrom googleapiclient.discovery import build\nsvc = build('gmail', 'v1', credentials=c)\nEOF" },
  { vendor: 'microsoft', word: 'Microsoft 365', why: 'host', re: /\bgraph\.microsoft\.com\b/i, sample: 'curl https://graph.microsoft.com/v1.0/me/messages' },
  // lane channels-teach (a fleet user's incident 2026-10-18: python over data/channels/index.json and msgs/): VibeSpace's
  // OWN channel store read as files is the same bypass — no card, no read marker, no reach asked
  // B-360d unit 1 (law 9): the WHOLE index family — index.json and its journal index-acts.ndjson (whole rows with their last
  // message, every change since the last whole write) — and any later index* file
  { vendor: 'vibespace', word: 'VibeSpace data/channels', why: 'store', re: /\bdata\/channels\/(?:index[\w.-]*|msgs\/)/, sample: "python3 - <<'EOF'\nimport json\nidx = json.load(open('/home/u/vibespace/data/channels/index.json'))\nEOF" },
];
/** A shell line → null | {vendor, word, why}: the first table row whose signature the text carries. */
function vendorBypassOf(command) {
  const s = typeof command === 'string' ? command : '';
  if (!s) return null;
  const row = VENDOR_BYPASS.find((r) => r.re.test(s));
  return row ? { vendor: row.vendor, word: row.word, why: row.why } : null; // word = the vendor's proper name on the card (not translated)
}

module.exports = {
  VENDOR_BYPASS, vendorBypassOf,
  AGENT_TOOL_RULES, HELD_TOOLS, JOB_VERBS, PAGE_VERBS, DESIGN_VERBS, APP_VERBS, CODEX_NOTE, SCOPE_CLOSE_ALL, WITHHELD_ASK, WITHHELD_HELD, SAFE_ENV,
  claudeAllowRules, claudeAskRules, ASK_RULE_MODES, spawnPermissionMode, claudeAskRulesFor, parseRule, ruleMatchesCommand, coveredByAgentToolRules, oneOwnCall,
  widenSuggestions, alwaysAllowFor, rulesText, splitShell, describeAgentCommand, agentCommandText,
  // verify r6: the inert-tail census (F4), every update in words (F5), the ONE offer + the server's own answer (F6/F7)
  FILTER_ARGS, QUIET_ARGS, inertArgs, updatesText, WITHHELD_HIDDEN, alwaysOfferFor, isQuestionRecord, answerFromRecord,
  // lane door-healthy-chat: the third prompt's «let it work in this folder without asking»
  FOLDER_TOOLS, FOLDER_PROMPT_AT, folderOfferFor,
};
