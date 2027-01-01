/**
 * ClaudeCodeAdapter — BackendAdapter implementation for Claude Code CLI.
 *
 * Manages sessions via dtach for persistence. Chat mode uses chat-wrapper.js
 * (stream-json), terminal mode uses pty-wrapper.js (raw PTY).
 *
 * This adapter encapsulates all Claude-Code-specific knowledge:
 * - CLI flags (--output-format, --input-format, --verbose, --permission-prompt-tool)
 * - JSONL file locations (~/.claude/projects/<projDir>/<sessionId>.jsonl)
 * - Lock file format for session discovery
 * - control_request/control_response protocol for permissions
 * - stream-json message format
 */

const { BackendAdapter } = require('./base');
const { CHAT_TRANSPORT_ARGS, LETTERS_FLAG, CLAUDE_RESUME_FLAG, CLAUDE_FORK_FLAG, CLAUDE_FORK_AT_FLAG, claudeSpawnMode, claudeRestartArgs, VALUE_FLAGS, flagsEnd, flagWords } = require('../harnesses/claude-transport'); // the ONE spelling (chat-wrapper reads it too) — B-60a0 U3: the fork / resume flags and the in-wrapper restart's list (claudeRestartArgs) with it
const { worktreeSpawnArgs, toolAllowlistArgs } = require('../backend-caps');
const { claudeAllowRules, claudeAskRulesFor, spawnPermissionMode } = require('../agent-tool-rules.js'); // lane L: VibeSpace's own agent tools never ask per command (publish asks in a mode that asks anyway)
// PURE (imports nothing): `parseGetUsageResponse` marks whether its own parse
// enumerated the model-scoped set — the claim that lets a write RETIRE a limit
// (r6). Deliberately the SAME function the other two claude parsers use; a
// second spelling of "did I see the whole set" is the twin class this store has
// already paid for six times.
const quotaModel = require('../quota-model.js');
const ENTRY = require('../claude-entry-label.js'); // 主开发 r4483: the entry label a CHAT start reports (claude.entryLabel; PURE, no words)
// B-0a39 (the owner's word, 2026-12-08: no Bash edit diff stores for VibeSpace's own conversations): the CLI's own switch, its name
// spelled ONCE here — buildSessionArgs hands it on every start unless the row claude.keepBashEditDiff is on
const BASH_EDIT_DIFF_VAR = 'CLAUDE_CODE_BASH_EDIT_DIFF';
const path = require('path');
const fs = require('fs');
const os = require('os');

/**
 * PROMPT-CACHE LEVERS (owner ruling 8(c): settings, ALL default OFF).
 * Each row maps ONE setting key to its EXACT flag, dumped from
 * `claude --help` on 2.1.257 — never an invented spelling:
 *   --system-prompt-snapshot <on|off>
 *       "Record the system prompt once per conversation and reuse it verbatim
 *        on every request and resume (recommended: on)."
 *   --exclude-dynamic-system-prompt-sections   (boolean, no value)
 *       "Move per-machine sections (cwd, env info, memory paths, git status)
 *        from the system prompt into the first user message. Improves
 *        cross-user prompt-cache reuse."
 *   --autocompact <auto|tokens>
 *       "Auto-compact window size (auto, or 100k–1M tokens)". The CLI's own
 *        validator: "It must be 'auto', or between 100k and 1M (e.g. 500k,
 *        200000, or 200 as shorthand)".
 * `validate` is what keeps an argv token honest: a settings value the CLI
 * would reject must never reach a spawn (it exits before the session exists),
 * and a value with whitespace/shell metacharacters must never reach argv at
 * all — an empty/invalid value simply drops the flag (spawn hygiene: flags
 * carry switches, never secrets and never unvalidated user text).
 */
// `key` = the ROW key of the claude settings table (src/harness-settings.js)
// — the value arrives as `opts.settings.<key>` (design-harness-settings §5),
// never as a `claude.*` settings path the adapter would have to spell.
// A FORK IS A FORK WHOEVER ASKS (B-8b7b, 2026-10-02): `--fork-session` and
// `--resume-session-at <uuid>` are DERIVED here from the fork fact (`fork` +
// the resume id, `forkAt` = the message to fork at) — the ONE producer, for a
// local, ssh, dial and daemon-pipe spawn alike (they all consume this argv).
// A `create {fork: true}` sent through the API carried no client extraArgs, so
// the CLI RESUMED the parent: a second writer on its transcript (the B-4058
// class). A copy of either flag in extraArgs (a stale client, a caller) is
// dropped, so the flag is never spelled twice and never without the fact.
const FORK_FLAGS = new Set([CLAUDE_FORK_FLAG, CLAUDE_FORK_AT_FLAG]);   // B-60a0 U3: spelled once (claude-transport) — the restart drops the same two
/** PURE: the fork flags of one claude spawn. A fork point that is not an
 *  id-shaped token is dropped (never an argv token from a free string). */
function claudeForkArgs({ resumeId, fork, forkAt } = {}) {
  if (!resumeId || !fork) return [];
  const at = typeof forkAt === 'string' && /^[0-9a-f][0-9a-f-]{7,63}$/i.test(forkAt) ? forkAt : '';
  return at ? [CLAUDE_FORK_FLAG, CLAUDE_FORK_AT_FLAG, at] : [CLAUDE_FORK_FLAG];
}

/** PURE: the person's extra args as the spawn reads them — a fork flag dropped (the fork fact owns it), `--settings=<v>` split
 *  into the two-word form so it IS the one flag. → { xa, dropped } */
function normalizeExtraArgs(extraArgs = []) {
  const xa = [], dropped = [];
  for (let i = 0; i < extraArgs.length; i++) {
    const a = extraArgs[i];
    if (a === '--') { xa.push(...extraArgs.slice(i)); break; }   // the program's own separator: what stands behind it is text, no flag
    const flag = typeof a === 'string' ? a.split('=')[0] : '';
    if (FORK_FLAGS.has(flag)) { // the fork fact owns these (claudeForkArgs) — never a second spelling
      if (flag === '--resume-session-at' && !a.includes('=')) i++;
      dropped.push(flag);
      continue;
    }
    if (typeof a === 'string' && a.startsWith('--settings=')) xa.push('--settings', a.slice('--settings='.length));
    else { xa.push(a); if (VALUE_FLAGS.has(a) && i + 1 < extraArgs.length) xa.push(extraArgs[++i]); }   // (a flag's value is none of these, whatever it looks like)
  }
  return { xa, dropped };
}
/** PURE (row B-16eb): do these extra args BRING AN EARLIER CONVERSATION BACK — a flag of the CLI's own a person typed into a start (`--resume`, `--continue`, a pull request's, a web one's; in
 *  short form too, with its value on it or beside `-p`)? The hub's own resume never comes this way (`resumeId`), and a chat's id alone tells nobody that it is an old one.
 *  A word that is the VALUE of another flag is none, however it begins (VALUE_FLAGS, src/harnesses/claude-transport.js). Behind a flag that is not in it the word is read, the safe side: not added, one press adds it */
const BACK_FLAGS = new Set([CLAUDE_RESUME_FLAG, '--continue', '--from-pr', '--teleport']);
const bringsBackIn = (words) => {
  const xa = flagWords(words).flags;
  for (let i = 0; i < xa.length; i++) { const a = xa[i]; if (typeof a !== 'string') continue; if (BACK_FLAGS.has(a.split('=')[0]) || /^-p*[cr]/.test(a)) return true; if (VALUE_FLAGS.has(a)) i++; }
  return false;
};
/** …AND WHICH ONE, where they name it by its whole id (row B-eccc): the hub takes such a start as the Resume it is (src/ws-create.js) → { id, two: another way to bring one back stands beside it (a second id, a title, the last one), copy: so does a flag that only a fork of the hub's hands on (the
 *  program's own of a copy, or of a message to go back to), args: the others } or null: no whole id. What stands behind the program's own separator (`--`) is text */
const WHOLE_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const typedResumeIn = (words) => {
  const { xa, dropped } = normalizeExtraArgs(words), args = []; let id = '', two = false;
  for (let i = 0; i < xa.length; i++) {
    const a = String(xa[i]); if (a === '--') { args.push(...xa.slice(i)); break; }
    const named = a === CLAUDE_RESUME_FLAG || a === '-r' ? String(xa[++i] ?? '') : a.startsWith(`${CLAUDE_RESUME_FLAG}=`) ? a.slice(CLAUDE_RESUME_FLAG.length + 1) : /^-r./.test(a) ? a.slice(2).replace(/^=/, '') : null;
    if (named !== null) { const at = BackendAdapter.wholeId(named); if (!WHOLE_ID.test(at) || (id && id !== at)) two = true; else id = at; continue; }
    if (BACK_FLAGS.has(a.split('=')[0]) || /^-p*[cr]/.test(a)) two = true;
    args.push(xa[i]); if (VALUE_FLAGS.has(a) && i + 1 < xa.length) args.push(xa[++i]);
  }
  return id ? { id, two, copy: dropped.length > 0, args } : null;
};
/** PURE: the person's own settings FILE in normalized extra args (`--settings <v>` whose value is not an inline JSON object), or
 *  null — the start whose defaults stand down, and the one a subscription pick may set aside (unit «billing pick alive») */
function settingsFileIn(words) {
  const xa = flagWords(words).flags, i = xa.indexOf('--settings');
  if (i < 0) return null;
  const v = xa[i + 1];
  try { const o = JSON.parse(v); if (o && typeof o === 'object' && !Array.isArray(o)) return null; } catch { }
  return typeof v === 'string' ? v : String(v == null ? '' : v);
}

const PROMPT_CACHE_FLAGS = [
  { key: 'systemPromptSnapshot', flag: '--system-prompt-snapshot', kind: 'value', validate: (v) => (v === 'on' || v === 'off' ? v : null) },
  { key: 'excludeDynamicSystemPromptSections', flag: '--exclude-dynamic-system-prompt-sections', kind: 'boolean' },
  { key: 'autocompact', flag: '--autocompact', kind: 'value', validate: (v) => validAutocompact(v) },
];

/** 'auto' | 100k–1M as the CLI spells it. Returns null (⇒ drop the flag) for
 *  anything else, INCLUDING an out-of-range number: the CLI would exit 1. */
function validAutocompact(v) {
  const s = String(v == null ? '' : v).trim().toLowerCase();
  if (!s) return null;
  if (s === 'auto') return 'auto';
  const m = /^(\d+)(k|m)?$/.exec(s);
  if (!m) return null;
  const n = Number(m[1]) * (m[2] === 'k' ? 1e3 : m[2] === 'm' ? 1e6 : 1);
  // "200 as shorthand" = 200k — the CLI's own example, so a bare number under
  // 1000 is read the same way here rather than refused as out of range.
  const tokens = (!m[2] && n < 1000) ? n * 1e3 : n;
  return (tokens >= 1e5 && tokens <= 1e6) ? s : null;
}

class ClaudeCodeAdapter extends BackendAdapter {
  /**
   * @param {object} config - { claudeCmd, nodeCmd, dtachCmd, envCmd, editorCmd,
   *                            ptyWrapper, chatWrapper, buffersDir, port }
   */
  constructor(config) {
    super();
    this.config = config;
  }

  /** the person's own settings FILE this start's extra args carry (null = none, or an inline JSON object) — the create asks it
   *  BEFORE the one build, so only such a start waits on the machine's key-helper fact (src/billing-pick.js) */
  ownSettingsFile(extraArgs) { return settingsFileIn(normalizeExtraArgs(Array.isArray(extraArgs) ? extraArgs : []).xa); }
  /** …and do they bring an earlier conversation back: such a start began nothing that a Task Group of its window takes (row B-16eb) */
  bringsBack(extraArgs) { return bringsBackIn(normalizeExtraArgs(Array.isArray(extraArgs) ? extraArgs : []).xa); }
  /** …the one conversation they name, for the create to take as a Resume of it (row B-eccc) */
  typedResume(extraArgs) { return typedResumeIn(Array.isArray(extraArgs) ? extraArgs : []); }
  /** WHERE A LINE'S FLAGS END (row B-4b24): what the create adds to a line that is built goes in front of it */
  flagsEnd(line) { return flagsEnd(line); }
  /** WHICH PERMISSION MODE THEY LAY over the one a start names (row B-a545: a fork's dialog says the one it runs in) → { mode: null = they name none, settings: they hand the program settings of their own, which may name one too } */
  modeOfArgs(extraArgs) { const xa = flagWords(normalizeExtraArgs(Array.isArray(extraArgs) ? extraArgs : []).xa).flags; return { mode: claudeSpawnMode(xa), settings: xa.includes('--settings') }; }
  /** IS THIS MODEL A WORD OF CLAUDE CODE'S OWN, which a login may be commanded with (row B-a545)? Asked of a pick only where its conversation ran, or may have run, on a provider. The rule (src/model-family.js loginWord)
   *  is handed in by the caller: only the hub asks this, and this file is an input of the signed device agent, which that module is not. No rule handed in ⇒ no. */
  loginTakesModel(model, loginWord) { return typeof loginWord === 'function' && loginWord(model) === true; }


  /**
   * Create a Claude Code session.
   * Spawns dtach with the appropriate wrapper (chat or terminal).
   *
   * Note: actual PTY spawning is handled by the server's existing code.
   * This adapter provides the command line arguments and session config.
   */
  buildSessionArgs(options) {
    const { cwd, model, permissionMode, resumeId, sessionName, effort, outputStyle, extraArgs = [], mode = 'chat', neutralizeKeyHelper, keyHelperNamed } = options;
    // THE INSTANCE SPAWN SETTINGS BAG (design-harness-settings §5): every spawn
    // row of the claude table, typed by the server (harnessSpawnSettings) —
    // brief / the prompt-cache trio / disableModelFallback / tuiRenderer. An
    // explicit per-session `tuiRenderer` pick still outranks the instance row.
    const S = options.settings && typeof options.settings === 'object' ? options.settings : {};
    const tuiRenderer = options.tuiRenderer || S.tuiRenderer || '';
    const disableModelFallback = S.disableModelFallback === true;
    const args = [];
    // lane L r2 — EXACTLY ONE --settings FLAG, EVER. Repeated flags are
    // undefined behaviour, and every merge below finds "the" flag by
    // indexOf. A user's `--settings=<v>` in extraArgs is split into the
    // two-word form so it IS that flag; a user's `--settings <file>` (not an
    // inline JSON object) makes every default this spawn would ADD stand down
    // — the user's file governs (`notes` says so; the server logs it).
    const notes = [];
    // row B-4b24: what a person typed behind the program's own separator (a bare `--`) is text for it, and goes LAST, behind every flag of this line. Left where it was typed it made text of the hub's own flags too: who pays, its rules, the settings
    const { xa: typed, dropped } = normalizeExtraArgs(extraArgs), { flags: xa, text } = flagWords(typed);
    for (const flag of dropped) notes.push(`extraArgs ${flag} dropped: the fork flags derive from the fork fact${options.fork ? '' : ' (this create is not a fork)'}`);
    let userSettingsMergeable = settingsFileIn(xa) === null;
    // B-8dcf item two (ruled 2026-11-18 01:19Z — src/settings-file-words.js): the person's own settings FILE meets the values this
    // start adds. An explicit subscription pick NEVER stands down (a money choice a file does not override) — but the file is set
    // aside ONLY WHEN THAT IS NEEDED (the unit «billing pick alive»'s cure, 主开发 09:09Z): the machine's Claude settings name a
    // key helper (`keyHelperNamed` true — said `billing`), or that fact could not be read (null / not given — billing wins, said
    // `billingUnread`); then the other defaults apply as on a start without it. A machine that names no helper (false): the file
    // applies WHOLE, as on the release. Otherwise the file governs: the output style, the no-fallback setting and the Background
    // Work inbound accept stand down. Each said by name, once per start (`settingsNotes`).
    const settingsNotes = [];
    // B-e7c0: a file this machine read (ownSettings) is MERGED, not set aside — the create writes it to <id>.settings (engineering log)
    let ownFileMerged = false;
    const own = options.ownSettings && typeof options.ownSettings === 'object' && !Array.isArray(options.ownSettings) ? options.ownSettings : null;
    if (!userSettingsMergeable && neutralizeKeyHelper && keyHelperNamed !== false && own) {
      const i = xa.indexOf('--settings');
      notes.push(`subscription pick: the session's own --settings ${JSON.stringify(String(xa[i + 1] || ''))} is merged with the override into the conversation's own settings file`);
      xa[i + 1] = JSON.stringify(own);
      userSettingsMergeable = true; ownFileMerged = true;
    }
    if (!userSettingsMergeable && neutralizeKeyHelper && keyHelperNamed !== false) {
      const i = xa.indexOf('--settings');
      notes.push(`subscription pick: the session's own --settings ${JSON.stringify(String(xa[i + 1] || ''))} is set aside for this start (${keyHelperNamed === true ? 'the machine\'s Claude settings name a key helper, which never bills a subscription pick' : 'whether the machine\'s Claude settings name a key helper could not be read — the pick bills'})`);
      xa[i + 1] = '{}';
      userSettingsMergeable = true;
      settingsNotes.push(keyHelperNamed === true ? 'billing' : 'billingUnread');
    }
    const fileGoverns = !userSettingsMergeable;
    const standDown = (kind, what) => { settingsNotes.push(kind); notes.push(`${what} stands down: the session's own --settings ${JSON.stringify(String(xa[xa.indexOf('--settings') + 1] || ''))} is not inline JSON, so its file governs`); };

    if (resumeId) {
      args.push(CLAUDE_RESUME_FLAG, resumeId);   // B-60a0 U3: spelled once (claude-transport) — the in-wrapper restart puts the same flag first
    }
    args.push(...claudeForkArgs({ resumeId, fork: options.fork, forkAt: options.forkAt }));
    if (sessionName && this.config.supportsName) args.push('--name', sessionName);
    if (model) args.push('--model', model);
    if (permissionMode) args.push('--permission-mode', permissionMode);
    // THE 「可用工具」 TICKS (lane new-session-form): the harness's own --allowedTools / --disallowedTools, judged by the
    // PURE rule in backend-caps (closed tool list; a ✗ Bash never reaches argv — deny beats allow and would block the
    // vibespace-* allow rules below). Pushed here, before --effort / the user's flags / the wrapper's transport flags, so a dash always ends the variadic lists.
    const toolPick = toolAllowlistArgs({ backend: 'claude', pick: options.tools });
    if (toolPick.dirty) args.push(...toolPick.args);
    if (toolPick.dropped.length) notes.push(`tool pick: ${toolPick.dropped.join(', ')} dropped (not a switch this harness offers here)`);
    // "ultracode" is NOT an effortLevel value — it's a separate boolean
    // settings key = xhigh effort + standing dynamic-workflow orchestration
    // (from disassembly: --effort ultracode parses to plain xhigh WITHOUT the
    // mode). Enable the mode at spawn via --settings (a documented setter for
    // the ultracode key); otherwise pass --effort verbatim.
    // lane L r2: the ultracode key is MERGED into the one flag after the
    // user's extraArgs land (it used to be pushed as its own flag first, so a
    // user's `--settings <file>` made TWO); with a user's settings FILE it
    // stands down — the file governs, and the log says the mode is not on.
    if (effort === 'ultracode') {
      args.push('--effort', 'xhigh');
    } else if (effort) {
      args.push('--effort', effort);
    }
    if (xa.length) args.push(...xa);
    // PER-SESSION GIT WORKTREE (owner ruling 9). The decision is the PURE
    // rule in backend-caps — the flag is passed on a NEW session and on a
    // FORK, never on a plain resume (the CLI re-enters its own recorded
    // worktree there; a second --worktree would create a second tree).
    // `--tmux` is NEVER emitted: its own help says it needs --worktree, and a
    // tmux inside our dtach session is a second multiplexer nobody attaches
    // to. The assert below is the guard, not a comment.
    if (mode === 'chat' || mode === 'terminal') {
      const wt = worktreeSpawnArgs({ backend: 'claude', want: !!options.worktree, resume: !!resumeId, fork: !!options.fork });
      if (wt.pass) args.push(...wt.args);
      if (wt.args.includes('--tmux')) throw new Error('claude adapter: --tmux must never be spawned (dtach is the persistence layer)');
    }
    // AGENT→USER CHANNEL (owner ruling 8(c), setting `claude.brief`, default
    // OFF): `--brief  Enable SendUserMessage tool for agent-to-user
    // communication` — the CLI's own first-class channel, which VibeSpace now
    // renders as a highlighted card (src/user-channel.js). A boolean switch,
    // no value, so nothing user-typed reaches argv.
    if (S.brief === true) args.push('--brief');
    // THE REPLY LETTER BY LETTER (row B-f955, 主开发 r18932; the setting chat.replyLetters): the program says each piece of its text too, and the chat's wrapper reads them. Only where the caller asks: a chat of this computer
    // (src/ws-create.js). A paired computer keeps what its program says in a file that nothing bounds yet, so it is no flag of the transport's list
    if (options.replyLetters === true && this.config.supportsLetters && mode === 'chat' && !args.includes(LETTERS_FLAG)) args.push(LETTERS_FLAG);
    // Prompt-cache levers — each an explicit setting, each validated against
    // the CLI's own accepted vocabulary before it becomes an argv token.
    for (const row of PROMPT_CACHE_FLAGS) {
      const raw = S[row.key];
      if (row.kind === 'boolean') { if (raw === true) args.push(row.flag); continue; }
      const v = row.validate(raw);
      if (v) args.push(row.flag, v);
    }
    // Disable model fallback (2.228.0, user request "stop instead of becoming
    // opus"): switchModelsOnFlag=false is the CLI's OWN settings key ("When
    // off, your session will pause instead") — it stops the server-lane
    // `fallbacks` request param (no more {type:'fallback'} reroutes) and, in
    // our dialog-less stream-json shape, the client-lane refusal retry too
    // (refusals surface as system/model_refusal_no_fallback and the turn
    // ends). Merged into ONE --settings flag (repeated flags are undefined
    // behavior; the statusline injection in ws-handler merges the same way).
    // The env var additionally covers SUBAGENTS, which ignore the settings
    // key (verified in the 2.1.220 disassembly: x2c requires isMainThread).
    const env = {};
    const mergeSettings = (patch) => {
      let settingsObj = {};
      const si = args.indexOf('--settings');
      if (si >= 0 && args[si + 1]) { try { settingsObj = JSON.parse(args[si + 1]) || {}; } catch {} }
      settingsObj = require('../settings-merge.js').mergeLayer(settingsObj, patch);   // THE ONE MERGE RULE (r895): a person's rule lists and hooks kept, the hub's other keys win — the same rule a paired machine's agent merges by
      const sjson = JSON.stringify(settingsObj);
      if (si >= 0) args[si + 1] = sjson; else args.push('--settings', sjson);
    };
    // A FOLDER'S OWN PROGRAMS LEFT OUT (`folderWithout`: { deny, ask, permissions, tree }, src/server/folder-door.js; measured on 2.1.358, 主开发 r18836): only the person's own settings are read, so no hook, server, helper command or variable of the folder. Named as a further
    // folder, with that variable, its CLAUDE.md and its rules are read all the same; its skills, commands and helpers are not. The folder's rules that deny or ask go along by the start's own settings: the chat may never do more than it could with them.
    // Where the person's own settings FILE rules this start it is left as it is: they stand as tools that are denied, those that would ask too, the mode goes by its own flag where that file picks none (`fileMode`: '' none, null: it was not
    // read, and then only a mode that no other one is narrower than), and what cannot go, as a switch against a mode, is said (settings-file-words.js).
    // `permissions`: the folder's narrower mode, where this start names none, and its switches against a mode.
    // `tree`: the program makes a worktree of the folder and runs there, and a folder that is named is one it may write in: the checkout itself is not, so its CLAUDE.md is not read either
    if (options.folderWithout) {
      const W = options.folderWithout, deny = Array.isArray(W.deny) ? W.deny : [], ask = Array.isArray(W.ask) ? W.ask : [], more = { ...(W.permissions || {}) };
      if (/"defaultMode"/.test(String(args[args.indexOf('--settings') + 1]))) delete more.defaultMode;   // (the person's own words for this start name one)
      args.push(...(W.tree ? [] : ['--add-dir', cwd || os.homedir()]), '--setting-sources', 'user'); if (!W.tree) env.CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD = '1';
      if (fileGoverns) {
        const i = args.indexOf('--disallowedTools'), all = [...new Set([...deny, ...ask])].join(','), { defaultMode: its, ...switches } = more; if (all && i >= 0 && args[i + 1]) args[i + 1] += `,${all}`; else if (all) args.push('--disallowedTools', all);
        const free = !!its && !spawnPermissionMode(args), goes = free && (W.fileMode === null ? ['plan', 'dontAsk'].includes(its) : !W.fileMode);
        if (goes) args.push('--permission-mode', its); if (Object.keys(switches).length || (free && !goes && W.fileMode === null)) standDown('folderSwitch', 'the folder\'s narrower mode, or its switch against a wider one,');
      } else if (deny.length + ask.length + Object.keys(more).length) mergeSettings({ permissions: { ...more, ...(deny.length ? { deny } : {}), ...(ask.length ? { ask } : {}) } });   // (the one merge rule keeps a person's own rules beside them)
    }
    // A KEY THAT ASKS AT EACH STEP (`askTools`: src/server/asks-said.js rulesFor): the bare tools that a file lets through whole, named to ask, never a rule's own words. The program asks before it allows, so these hold back what the files let through
    if (options.askTools && options.askTools.length) { if (fileGoverns) notes.push('what a key asks about stands down: the session\'s own --settings file governs'); else mergeSettings({ permissions: { ask: options.askTools } }); }
    if (effort === 'ultracode') {
      if (userSettingsMergeable) mergeSettings({ ultracode: true });
      else notes.push(`ultracode stands down: the session's own --settings ${JSON.stringify(String(xa[xa.indexOf('--settings') + 1] || ''))} is not inline JSON, so its file governs — effort runs as xhigh without the ultracode mode (add "ultracode": true to that file to have it)`);
    }
    // Output style (2.368.0): the CLI's built-in styles (Concise / Explanatory
    // / Learning / Proactive) are a SETTINGS key, and a stream-json session is
    // never offered `/output-style` (verified against a real init record), so
    // spawn is the only door — which is why the UI says "next resume".
    if (outputStyle && outputStyle !== 'default') { if (fileGoverns) standDown('outputStyle', 'the output style'); else mergeSettings({ outputStyle }); }
    if (disableModelFallback) {
      if (fileGoverns) standDown('noFallback', 'disableModelFallback');   // both halves stand down — the notice says the setting is not applied
      else { mergeSettings({ switchModelsOnFlag: false }); env.CLAUDE_CODE_DISABLE_REFUSAL_FALLBACK = '1'; }
    }
    // CLAUDE CODE'S OWN AUTO-CONTINUE AT A USAGE LIMIT (owner ruling
    // 2026-09-22; row `autoContinueAtUsageLimit`, default OFF). The CLI's own
    // settings key, read from policy > --settings > user settings (2.1.280
    // disassembly: `D7` walks ["policySettings","flagSettings","userSettings"])
    // and treated as ON when absent. WHAT IT CHANGES DEPENDS ON THE MODE (2.1.280,
    // read by byte offset): the feature arms only in an INTERACTIVE launch
    // (`ETe` → `lzr` → `Wmt` → `id()` = launchOptions.isInteractive, set from
    // `Zrn(argv)`, which is false whenever `!process.stdout.isTTY`).
    //   · CHAT: every chat transport hands the CLI a pipe/file for stdout
    //     (chat-wrapper `stdio:['pipe','pipe','pipe']`, the ssh keeper, the
    //     agentd pipe session) ⇒ non-interactive ⇒ the CLI's continue NEVER
    //     arms, whatever this key says. src/server/auto-resume.js is the only
    //     producer there; the key is passed anyway as belt and braces (a later
    //     CLI that armed non-interactively would otherwise double-bill).
    //   · TERMINAL: pty-wrapper gives it a TTY ⇒ interactive ⇒ the CLI's own
    //     continue WAS the only automatic continue (VibeSpace's auto-resume
    //     delivers through sendChatInput, chat only). OFF therefore means a
    //     terminal session stops at the wall with the limit dialog offering the
    //     wait as a choice, and NOBODY continues it by itself — accepted because
    //     the CLI's continue is a turn nobody typed that no spend ceiling bounds
    //     (the owner's ruling; the trade-off is his to revisit via this row).
    // A --settings value also hides the CLI's own /config toggle (it only
    // toggles a userSettings or absent value). It rides EVERY transport because
    // it is in `args`: ws-create shq's each arg into buildRemoteExec (ssh
    // terminal / ssh keeper chat / ssh agentd pipe / dial pty / dial pipe) and
    // the local r6Argv/dtach tail reads the same array.
    // NEVER CLOBBER A USER'S OWN --settings FILE for a DEFAULT: when
    // `extraArgs` already carries `--settings <path>` (not inline JSON), the
    // other merges here overwrite it (their long-standing behaviour); a value
    // this spawn adds on its own would do that on every spawn, so it stands
    // down and the user's file governs (policy settings still outrank both).
    // An explicit key in the user's own inline JSON is kept too.
    if (S.autoContinueAtUsageLimit !== true) {
      const si = args.indexOf('--settings');
      let userObj = null;
      if (si >= 0) { try { userObj = JSON.parse(args[si + 1]); } catch { userObj = undefined; } }
      const mergeable = si < 0 || (userObj && typeof userObj === 'object' && !Array.isArray(userObj));
      if (mergeable && !(userObj && Object.prototype.hasOwnProperty.call(userObj, 'autoContinueAtUsageLimit'))) mergeSettings({ autoContinueAtUsageLimit: false });
    }
    // VIBESPACE'S OWN AGENT TOOLS NEVER ASK PER COMMAND (lane L, 2026-09-25;
    // row `allowAgentTools`, default ON — an absent bag is ON too). The naive-
    // user study counted 7–15 "Permission: Bash" cards per browser task in the
    // default permission mode, and "Always Allow" never stopped the next one
    // (the CLI suggests the command's first TWO words, `vibespace-browser
    // click *`). The allow rules ride the inline --settings JSON = the CLI's
    // `flagSettings` source, which ADDS to the user/project/local rules (every
    // source is kept; 2.1.281) and writes nothing to disk. The table and the
    // measured rule spelling live in src/agent-tool-rules.js (a verb that runs
    // an arbitrary shell command — `vibespace-job run` — is held). Same
    // stand-down as the default above: a user's own `--settings <file>` governs;
    // a user's own inline `permissions.allow` is KEPT and ours appended.
    // r2 (owner 2026-09-25): `vibespace-page publish` keeps asking — it is
    // not in the allow list, and it rides `permissions.ask` beside it (2.1.281:
    // deny > ask > allow, the ask-rule check before the mode check), so a
    // user's own broader allow rule never pre-approves it either. A user's own
    // inline `ask` is kept first, ours appended without duplicates.
    // r3 (integrator 2026-09-26): the ask rule outranks the MODE, so it rides
    // only a spawn whose mode asks anyway (default / manual / acceptEdits /
    // plan) — in bypassPermissions publish runs as it always did, in dontAsk it
    // is refused as it always was, auto / no flag decide for themselves. The
    // mode is read off THIS argv (the same `--permission-mode` pushed above, a
    // user's own flag or --dangerously-skip-permissions in extraArgs
    // included). A mid-session set_permission_mode rewrites no settings, so
    // the rule follows the SPAWN mode. A user's own inline ask is never touched.
    let oursHanded = false;   // …and the start says where it was not handed them (`oursAsked`): the program then asks for each itself (src/mode-reach.js)
    if (S.allowAgentTools !== false) {
      const si = args.indexOf('--settings');
      let userObj = null;
      if (si >= 0) { try { userObj = JSON.parse(args[si + 1]); } catch { userObj = undefined; } }
      const mergeable = si < 0 || (userObj && typeof userObj === 'object' && !Array.isArray(userObj));
      if (mergeable) {
        const prev = userObj && userObj.permissions && typeof userObj.permissions === 'object' && !Array.isArray(userObj.permissions) ? userObj.permissions : {};
        const had = Array.isArray(prev.allow) ? prev.allow.filter((r) => typeof r === 'string') : [];
        const next = { ...prev, allow: [...had, ...claudeAllowRules().filter((r) => !had.includes(r))] };
        const askRules = claudeAskRulesFor(spawnPermissionMode(args));
        if (askRules.length) {
          const hadAsk = Array.isArray(prev.ask) ? prev.ask.filter((r) => typeof r === 'string') : [];
          next.ask = [...hadAsk, ...askRules.filter((r) => !hadAsk.includes(r))];
        }
        mergeSettings({ permissions: next }); oursHanded = true;
      }
    }
    // AUTHORITATIVE TURN STATE (design-harness-features §2.5/§3.5, owner
    // decision 8(c)): 2.1.257 emits `system/session_state_changed`
    // {idle|running|requires_action} — its own describe calls 'idle' the
    // "authoritative turn-over signal" — ONLY when this env var is set
    // (`if (a.CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS) mu({type:"system",
    // subtype:"session_state_changed", state:e})`, verified in the binary).
    // Without it the consumer branch is dead code and `_isStreaming` keeps
    // being INFERRED from result/compact_boundary — the fuzzy area both
    // 2.339.2 (stuck thinking) and 2.369.16 (attach storm) landed in.
    // It is the ONE spawn default this batch changes: pure observability, no
    // behaviour change in the CLI, so nothing about the turn itself differs.
    // Set on the spawn env, never on AGENT_ENV_KEEP — agentEnv() is a DROP
    // table (ws-handler.js: everything not dropped is passed through), so an
    // allowlist edit would be both wrong and unnecessary.
    // CHAT ONLY. The consumer is the stream-json parse; a terminal session has
    // no such reader, and we have not proven what the TUI's own yield sink does
    // with an extra record — turning a record ON for a surface that cannot use
    // it is exactly the kind of unverified spawn change this batch is not for.
    if (mode === 'chat') env.CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS = '1';
    // THE PROMPT HOOK'S PHASE (lane claude-steer-inject r4): with this set the CLI says `system/hook_started` /
    // `hook_response` for its UserPromptSubmit hooks (`if (i.CLAUDE_CODE_EMIT_USER_PROMPT_SUBMIT_HOOK_EVENTS)
    // userPromptSubmitStartAndEndEnabled = !0`, 2.1.312) — the one word before a turn's init that says a turn is starting.
    // data/bin/chat-wrapper.js reads them (no backstop counts while a prompt hook runs: the Stop window and an owed turn
    // wait for the init the hook precedes) and keeps them out of the chat. Pure observability, chat only, like the state events above.
    // …and our own hook says there, by a digest, which prompt it was asked about (row B-2f5a: data/bin/vibespace-hook.mjs named; the wrapper hears it). A word of our own: the program keeps the other one to itself (measured, 2.1.358)
    if (mode === 'chat') { env.CLAUDE_CODE_EMIT_USER_PROMPT_SUBMIT_HOOK_EVENTS = '1'; env.VIBESPACE_PROMPT_DIGEST = '1'; }
    // THE ENTRY LABEL (主开发 r4483, the owner's word; the row claude.entryLabel, OFF by default): a CHAT start reports the name the
    // person chose on its requests — the CLI keeps a CLAUDE_CODE_ENTRYPOINT already set. Off, an empty typed field or a name the
    // vendor's rule refuses (src/claude-entry-label.js) pass NOTHING: the CLI's own label stands. A TERMINAL start never carries
    // it — the CLI's interactive start, whose own label (cli) is the true one. This env rides every road with the rest of it
    // (ws-create's spawn pairs: the local dtach line, the ssh ladder's quoted parts, the device agent's pipe session).
    // 主开发 r4672 (1): a third-party PROVIDER's conversation never carries it (ws-create hands the resolved account's kind); and the
    // mode is the caller's own word — a caller that names none (this method's `mode` defaults to chat) carries no name.
    { const en = ENTRY.entryNameFor({ mode: options.mode, value: S.entryLabel, accountKind: options.accountKind }); if (en) env[ENTRY.ENTRY_VAR] = en; }
    // THE BASH EDIT DIFF STORES ARE NOT MADE (B-0a39 — the owner's word of 2026-12-08, «A 关掉（建议）»; 主开发 r10262 / r10314). For a Bash
    // command that changes files the CLI can record which files changed, keeping a copy of the project's uncommitted files in its
    // temp folder for each such command — copies it never removes (a fleet instance was evicted for its local disk). The vendor's
    // own switch, code.claude.com/docs/en/env-vars, read 2026-12-08: «Set to 0 to turn off the diff of the files that changed while a
    // Bash command ran, or 1 to record it in every permission mode. Takes precedence over the bashEditDiffEnabled setting. Requires
    // Claude Code v2.1.269 or later». Handed EXPLICITLY here, on the spawn env — which lies over the sanitized base (agentEnv), so it
    // is after the sanitize — never left to the hub's own environment (server.js strips every CLAUDE_CODE_ name when the hub was
    // started inside Claude Code; a remote line never sees the hub's env). It rides every conversation road with the rest of this env
    // (ws-create's spawn pairs: the local dtach line in both modes, the device agent's pipe session, the ssh and dial ladders' remote
    // lines). CHAT AND TERMINAL alike, any account. The row claude.keepBashEditDiff (advanced, off) hands NOTHING: the CLI's own
    // default and a person's own bashEditDiffEnabled stand. The one-shots never pass here (each builds its own env).
    // ⇒ docs/kb-file-structure.md ### src/agent-env.js «What a Claude conversation is handed after the sanitize»
    if (S.keepBashEditDiff !== true) env[BASH_EDIT_DIFF_VAR] = '0';
    // Per-session apiKeyHelper neutralization (2.236.0, userN's "can't
    // switch to my subscription" on a keyHelper machine): a configured
    // apiKeyHelper in the merged settings UNCONDITIONALLY overrides claude.ai
    // OAuth (2.191.0 disassembly), so an explicit SUBSCRIPTION pick silently
    // billed via the helper key. VERIFIED live (2026-07-31 controlled A/B):
    // an inline --settings apiKeyHelper:"" overrides the file's helper —
    // apiKeySource flips from 'apiKeyHelper' to 'none' (subscription OAuth)
    // and the turn succeeds. Harmless no-op on machines without a helper, so
    // it is applied for EVERY explicit subscription pick. (null is NOT usable
    // — the CLI's field-level schema .catch DROPS it.)
    // (the cure: a person's own settings FILE that applies whole — the machine names no helper — is never overwritten by the
    // inline override: there is no helper to set aside, and the file is that one flag's value)
    if (neutralizeKeyHelper && !fileGoverns) mergeSettings({ apiKeyHelper: '' });
    // Background-job owner notifications ride the CLI's cross-session
    // messaging inbox (2.344.0). Our sessions run bypassPermissions, whose
    // inbound default HOLDS a message from a sender that can't attest a
    // permission class (VibeSpace's jobs engine can't — it isn't a session),
    // so the notification would sit in a dialog nobody sees. The CLI's own
    // documented unattended-accept knob is crossSessionInbound:"accept" in
    // --settings (docs/en/cross-session-messaging §Non-interactive sessions);
    // repo/managed settings can still tighten it — we never override a hold.
    if (options.acceptPeerMessages) { if (fileGoverns) standDown('jobNotices', 'crossSessionInbound accept'); else mergeSettings({ crossSessionInbound: 'accept' }); }

    // TUI renderer for terminal-mode sessions (CLI ≥2.1.x): "fullscreen" is the
    // flicker-free alternate-screen renderer with virtualized scrollback (same
    // as /tui fullscreen), "classic" forces the main-screen renderer. Unset =
    // whatever preference the CLI has saved. Chat mode has no TUI — skip.
    if (mode !== 'chat') {
      if (tuiRenderer === 'fullscreen') env.CLAUDE_CODE_NO_FLICKER = '1';
      else if (tuiRenderer === 'classic') env.CLAUDE_CODE_DISABLE_ALTERNATE_SCREEN = '1';
    }

    // a stand-down is SAID (lane L r2) — the server journal carries it
    if (!options._aside) for (const n of notes) console.warn(`[claude-adapter] ${n}`);
    // B-e7c0: a merged start also carries the release's set-aside (this build without the person's file) — for a file the create cannot write
    const aside = ownFileMerged ? this.buildSessionArgs({ ...options, ownSettings: null, _aside: true }) : null;
    return {
      cmd: this.config.claudeCmd,
      args: [...args, ...text],
      env,
      wrapper: mode === 'chat' ? this.config.chatWrapper : this.config.ptyWrapper,
      cwd: cwd || os.homedir(),
      mode,
      ...(notes.length ? { notes } : {}), ...(oursHanded ? {} : { oursAsked: true }), ...(!permissionMode && spawnPermissionMode(args) ? { modeNamed: spawnPermissionMode(args) } : {}),   // none was picked, and a person's own arguments name one (src/mode-reach.js)
      ...(settingsNotes.length ? { settingsNotes } : {}),   // B-8dcf item two: the kinds the create SAYS to the person (src/settings-file-words.js)
      ...(fileGoverns ? { settingsFileGoverns: true } : {}),   // batch 21's cure: the file governs EVERY kind it covers (the create records them all)
      ...(ownFileMerged ? { ownFileMerged: true, setAside: { merged: args[args.indexOf('--settings') + 1], settings: aside.args[aside.args.indexOf('--settings') + 1], settingsNotes: aside.settingsNotes || [] } } : {}),   // B-e7c0 (the create writes <id>.settings)
    };
  }

  /** The chat transport flags a spawn WITHOUT the local chat-wrapper must
   *  append itself (ws-create's remote leg) — the harness's one spelling. */
  chatTransportArgs() { return CHAT_TRANSPORT_ARGS; }

  // ── Protocol formatting (called by ws-handler) ──

  // THE FRAME NAMES ITS MESSAGE (2.369.354, lane claude-wrapper-queue): the wrapper HOLDS a frame that arrives mid-turn
  // and publishes it as a queue row, so the row must carry the bubble it belongs to (`webui_msg_id` — the queue chip's
  // join) and, for a frame VibeSpace typed (`origin`: 'auto-resume' | 'dispatch'), who typed it (`webui_origin`: never
  // editable, never put back into the composer on Stop). Two TOP-LEVEL keys the CLI does not know — MEASURED on
  // 2.1.308 with a local mock API: it runs the frame and strips them (the transcript never holds them), so a wrapper
  // spawned before 2.369.354 that forwards this frame verbatim loses nothing. A client-built frame (an image paste) is
  // spliced, never re-serialized: the keys go in front of its first key (a 38 MB paste is copied once, not re-encoded).
  // `steer` (2.369.361, lane claude-steer-inject — the owner's ruling «A»): the person's door was «hand it to the running
  // turn» (plain Enter, the CLI's own default) ⇒ `webui_steer: true`, a third key the CLI strips the same way. A wrapper
  // that serves the 'steer' verb writes such a frame to the CLI at once even mid-turn; any older one holds it (and its
  // composer never offered the door). Never stamped for a frame VibeSpace types (`origin`): those are always held.
  formatChatInput(text, msgId, { origin = null, steer = false, byPress = false } = {}) {
    let stdinPayload, userMsg;
    let parsed = null;
    try { parsed = JSON.parse(text); if (!(parsed.type === 'user' && parsed.message)) parsed = null; } catch {}
    // A KEPT REFERENCE IS THE WRAPPER'S OWN RECORD (lane claude-steer-inject r6): only its restart copy names a picture by
    // reference (src/kept-copies.js) — a sent message carries the picture itself. A client-built one is refused by name.
    if (parsed && Array.isArray(parsed.message.content) && parsed.message.content.some((b) => require('../kept-copies.js').isKeptBlock(b))) {
      throw new Error('kept_refused: a message may not carry a kept picture reference (only the wrapper\'s restart copy names one) — send the picture itself');
    }
    // B-fcd6 (主开发 r6103 (1)): A CLIENT'S TEXT CANNOT SET THE HUB'S OWN MARKS — a frame's own pressed / origin words are taken out
    // first (the later copy of a key wins on parse); only such a frame is re-serialized, every other is spliced as before
    if (parsed && ('webui_pressed' in parsed || 'webui_origin' in parsed)) { delete parsed.webui_pressed; delete parsed.webui_origin; text = JSON.stringify(parsed); }
    const marks = { ...(msgId ? { webui_msg_id: String(msgId) } : {}), ...(origin ? { webui_origin: String(origin) } : {}), ...(steer === true && !origin ? { webui_steer: true } : {}), ...(byPress === true ? { webui_pressed: true } : {}) };   // B-fcd6 (r5988 (e)): a frame a person's press asked, whatever its origin — the word only (the press itself never leaves its request)
    const markJson = JSON.stringify(marks).slice(1, -1);
    if (parsed) {
      stdinPayload = markJson ? text.replace(/^\s*\{/, '{' + markJson + ',') : text;
      userMsg = { ...parsed, msgId, timestamp: new Date().toISOString() };
    } else {
      // POISON GUARD (2.360.0, the 79928a2b 38MB incident): a huge
      // unparseable blob that LOOKS like a frame is a shredded image paste —
      // wrapping it as text would poison the transcript (context overflow
      // kills every later API call AND the tail-window history view). Refuse
      // loudly; the ws handler surfaces this to the user as an error toast.
      if (text.length > 512 * 1024 && /^\s*\{"type"\s*:\s*"user"/.test(text)) {
        throw new Error(`image message corrupted in transit (${Math.round(text.length / 1024)}KB fragment) — refused to protect the conversation; try again or send fewer/smaller images`);
      }
      stdinPayload = JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text }] }, ...marks });
      userMsg = { type: 'user', message: { role: 'user', content: text }, msgId, timestamp: new Date().toISOString() };
    }
    userMsg._fromWebui = true;
    return { stdinPayload, userMsg };
  }

  formatInterrupt(opts) {
    // B-fcd6 (r5988 (a)): the product's own stop names itself (`webuiOrigin`) — the wrapper reads it for the hold's words and takes it off
    const r = ClaudeCodeAdapter.buildInterruptRequest();
    if (opts && typeof opts.webuiOrigin === 'string' && opts.webuiOrigin) r.webui_origin = opts.webuiOrigin;
    return JSON.stringify(r);
  }

  /** A Stop was PRESSED: it is SETTLING from here until the CLI says idle (B-02a3, the wrapper's own window: it holds every frame inside it) —
   *  claude-stream-json clears it at that word; the group press refuses while it stands (src/server/user-input.js). At the press, its line
   *  taken by a bridge or not (src/server/press-road.js takes the mark off when the Stop never reached the program). */
  stopPressed(session) {
    if (session._turnLive === true || session._isStreaming === true) session._stopAskedAt = Date.now();   // a Stop at idle opens no window (the wrapper's own rule: only a live or owed turn)
  }

  /** THE SECOND STEP OF A STOP THAT WAS HEARD AND DID NOT WORK (主开发 r15374): src/server/press-road.js calls this once the wrapper said it read
   *  the interrupt, so the two seconds begin there. `opts.say(words)`: where the person pressed (B-0bd4 U1: a withheld second step is SAID
   *  there, once). `opts.heard()`: a wrapper too old to say what it read — asked at the clock's end: not one word since ⇒ nothing is signalled. */
  postInterrupt(session, sessionId, opts = {}) {
    // Delayed SIGINT fallback: if Claude is still streaming 2s after the
    // control_request, send SIGINT as last resort. In recent Claude Code
    // versions SIGINT exits the whole process (killing the session), so we
    // avoid it unless the protocol-level interrupt actually failed.
    // Historical context: bugs #17466, #3455 — may be fixed now.
    // REMOTE sessions: _childPid is the LOCAL transport (ssh keeper pipe /
    // agentd-attach bridge), NOT claude — SIGINT would kill the pipe and
    // read as a session drop while remote claude keeps running (audit
    // 2.192.0). The protocol interrupt still reaches claude via stdin.
    this.stopPressed(session);
    if (session.host) return;
    // lane hub-loop-stalls unit 1 of (g) (主开发 r6456): the child is read by the hub's pid pass OFF the loop — a Stop while that pass
    // is in flight (a start, a create's +3 s) arms the fallback too, and the fallback awaits the pass before it judges (the hub hands
    // pidsPending / pidsSettled through this config; none = the release's road: no child known, no fallback)
    if (!session._childPid && !(typeof this.config.pidsPending === 'function' && this.config.pidsPending())) return;
    if (session._interruptTimer) clearTimeout(session._interruptTimer);
    const settling = session._stopAskedAt > 0;
    const fallback = () => {
      if (!session._childPid) return;   // the pass landed without a child: no fallback, as the release with none known
      if (typeof opts.heard === 'function' && !opts.heard()) return;
      if (settling && !(session._stopAskedAt > 0)) return;   // the CLI said idle since (or the Stop was lost): what streams now is another turn, a queued message's or a goal's
      // Check if the control_request interrupt worked by reading wrapper meta
      try {
        const metaPath = path.join(this.config.buffersDir, sessionId + '.json');
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
        if (!meta.streaming) return; // Interrupt worked — no need for SIGINT
        // row B-2f5a: the wrapper holds a Stop until the CLI has taken the message up (written before, it stops nothing): the two seconds begin when it goes
        const left = meta.stopWaits === true ? 2000 : 2000 - (Date.now() - (Number(meta.stopWentAt) || 0));
        if (left > 0) { session._interruptTimer = setTimeout(() => { session._interruptTimer = null; fallback(); }, left); return; }
      } catch {}
      // Still streaming after 2s → force SIGINT. The exit it may cause was ASKED for (B-f698: never respawned as unexpected)
      session._exitAsked = { by: 'interrupt', at: Date.now() };
      // B-5ee1: _childPid was read off the wrapper's meta, so it is a RECORD — signalled only while its recorded birth
      // names it (signalIdentity); a legacy wrapper's meta has none ⇒ the cmdline rung, said once (retire 2026-12-01)
      const PI = require('../proc-identity');
      if (session._childIdentity) PI.signalIdentity(session._childIdentity, 'SIGINT', { what: `the interrupt of ${sessionId}` }); // a refusal is journalled once by name
      else if (!session._secondStepSaid) {
        // B-0bd4 U1: a record with NO birth is never signalled — the person's Stop keeps its FIRST road (the control_request already
        // sent); the withheld second step is said ONCE for this conversation, where the Stop was pressed (and in the journal).
        // U1 cure (the round's should): «said» only when a press SAID it — a stop no person pressed (the fallback stop passes no
        // `say`) is journalled and leaves the person's next Stop its one sentence
        const w = PI.secondStepWords(session.name || sessionId);
        console.warn(`[interrupt] ${sessionId}: pid ${session._childPid} — no recorded birth, the second step (SIGINT) not sent`);
        if (typeof opts.say === 'function') { session._secondStepSaid = true; try { opts.say(w); } catch { } }
      }
    };
    session._interruptTimer = setTimeout(() => {
      session._interruptTimer = null;
      const settled = !session._childPid && typeof this.config.pidsSettled === 'function' ? this.config.pidsSettled() : null;   // the pass in flight, awaited
      if (settled) Promise.resolve(settled).then(fallback, fallback); else fallback();
    }, 2000);
  }

  formatPermissionResponse(data) {
    return JSON.stringify(ClaudeCodeAdapter.buildPermissionResponse(data.requestId, data.approved, data.toolInput, data.permissionUpdates, data.denyMessage));
  }

  formatSetPermissionMode(mode) {
    return JSON.stringify(ClaudeCodeAdapter.buildSetPermissionMode(mode));
  }

  // Tracked variant (2.195.0): the CLI ANSWERS set_permission_mode with a real
  // success/error control_response (verified on 2.1.215 — bypassPermissions is
  // REFUSED unless the session was launched bypass-capable). The caller records
  // the request_id so the stdout parser can surface the verdict instead of the
  // old fire-and-forget silence.
  buildTrackedSetPermissionMode(mode) {
    const req = ClaudeCodeAdapter.buildSetPermissionMode(mode);
    return { line: JSON.stringify(req), requestId: req.request_id };
  }

  // ── Static helpers (kept for backward compat) ──

  // `denyMessage` (lane J r2): the words the MODEL reads for a deny — the
  // browser takeover's stale sweep names browser_paused here; a user's own
  // Deny keeps the CLI's familiar sentence.
  static buildPermissionResponse(requestId, approved, toolInput, permissionUpdates, denyMessage) {
    const allowResponse = { behavior: 'allow', updatedInput: toolInput || {} };
    // THE CLI'S OWN SPELLING IS `updatedPermissions` (lane L, 2026-09-25 — the
    // naive-user study's "Always Allow does not stop the next one"). The stdio
    // permission-prompt result is parsed by the 2.1.281 schema
    // `{behavior:'allow', updatedInput?, updatedPermissions?: PermissionUpdate[],
    // toolUseID?, decisionClassification?}` (read in the binary; the Agent SDK's
    // PermissionResult spells it the same), and a zod object STRIPS unknown
    // keys — so the `permission_updates` this sent since the HAQI days was
    // dropped on arrival and every "Always Allow" was a plain Allow (no rule,
    // nothing written to settings.local.json). `updatedPermissions` is applied
    // by the CLI (`setSessionToolPermissionContext` + persisted to the update's
    // own destination). test-agent-tool-rules pins the spelling.
    if (permissionUpdates?.length) allowResponse.updatedPermissions = permissionUpdates;
    const message = typeof denyMessage === 'string' && denyMessage.trim() ? denyMessage.slice(0, 2000) : 'User denied this action';
    return {
      type: 'control_response',
      response: approved
        ? { subtype: 'success', request_id: requestId, response: allowResponse }
        : { subtype: 'success', request_id: requestId, response: { behavior: 'deny', message } },
    };
  }

  // row B-1c52: …and the same answer as the reply to a held call (the hook PermissionRequest) of the interactive program: `r` = { allow, input?, updates?, message?, interrupt? }, a
  // person's (src/interactive-acts.js `answer`, src/server/interactive-hand.js). A plain yes carries no input: only a question's and a plan's is taken back by the program
  static buildHookDecision(r) {
    const decision = r.allow === true ? { behavior: 'allow', ...(r.input ? { updatedInput: r.input } : {}), ...(r.updates?.length ? { updatedPermissions: r.updates } : {}) } : { behavior: 'deny', message: String(r.message || '').slice(0, 8000) || 'User denied this action', ...(r.interrupt === true ? { interrupt: true } : {}) };
    return { hookSpecificOutput: { hookEventName: 'PermissionRequest', decision } };
  }

  // B-437e: rewind_conversation {target_message_uuid, last_seen_user_message_uuid} under a vsr- id, never interrupt_if_running ⇒ kb-file-structure «rewind-door.js»
  static buildRewind({ targetUuid, lastSeenUuid = null, id = null } = {}) {
    if (typeof targetUuid !== 'string' || !targetUuid) throw new Error('rewind: no target uuid');
    const { REWIND_REQUEST_PREFIX, REWIND_LIFE_MS } = require('../rewind-cut.js'); // (the small module: the device agent bundles this adapter)
    return {
      type: 'control_request',
      request_id: REWIND_REQUEST_PREFIX + (typeof id === 'string' && /^[\w-]{4,40}$/.test(id) ? id : Date.now().toString(36) + Math.random().toString(36).slice(2, 8)),
      request: { subtype: 'rewind_conversation', target_message_uuid: targetUuid, ...(typeof lastSeenUuid === 'string' && lastSeenUuid ? { last_seen_user_message_uuid: lastSeenUuid } : {}), expires_at: new Date(Date.now() + REWIND_LIFE_MS).toISOString() },
    };
  }
  static rewindRequest(plan, { id = null } = {}) {
    const req = ClaudeCodeAdapter.buildRewind({ targetUuid: plan && plan.targetId, lastSeenUuid: plan && plan.lastSeenUuid, id });
    return { line: JSON.stringify(req), requestId: req.request_id };
  }

  // B-437e files tier: a rewind_files BODY (the PURE src/rewind-files.js filesRequestOf — its one spelling) under a vsf- id ⇒ kb-features «the FILES tier, the server half»
  static rewindFilesRequest(body, { id = null } = {}) {
    if (!body || body.subtype !== 'rewind_files' || typeof body.user_message_id !== 'string' || !body.user_message_id) throw new Error('rewind files: no request body');
    const { REWIND_FILES_PREFIX } = require('../rewind-cut.js');
    const requestId = REWIND_FILES_PREFIX + (typeof id === 'string' && /^[\w-]{4,40}$/.test(id) ? id : Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
    return { line: JSON.stringify({ type: 'control_request', request_id: requestId, request: body }), requestId };
  }

  static buildInterruptRequest() {
    return {
      type: 'control_request',
      request_id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      request: { subtype: 'interrupt' },
    };
  }

  static buildSetPermissionMode(mode) {
    return {
      type: 'control_request',
      request_id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      request: { subtype: 'set_permission_mode', mode },
    };
  }

  // Mid-session model switch (stream-json control protocol, CLI >=2.1.x).
  // The CLI echoes "<local-command-stdout>Set model to X (resolved-full-id)"
  // as a user record — that echo is the authoritative confirmation (the
  // control_response says success even for bogus model names).
  formatSetModel(model) {
    return JSON.stringify(ClaudeCodeAdapter.buildSetModel(model));
  }

  static buildSetModel(model) {
    return {
      type: 'control_request',
      request_id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      request: { subtype: 'set_model', model },
    };
  }

  // Mid-session effort switch. There is NO set_effort subtype and /effort is
  // blocked in stream-json — but apply_flag_settings is the CLI's OWN mechanism
  // (its /effort command sends exactly this). Verified by disassembly: the CLI
  // sends BOTH keys together — `{ effortLevel, ultracode }`. "ultracode" is a
  // SEPARATE boolean (xhigh effort + standing dynamic-workflow orchestration),
  // NOT an effortLevel value, so picking it maps to effortLevel:'xhigh' +
  // ultracode:true; any real level sets ultracode:false (turning the mode off);
  // reset (empty) → effortLevel:null + ultracode:false. Response is
  // success-blind and nothing echoes back — the commanded value is all we have
  // to display. (ultracode is gated CLI-side on an xhigh-capable model +
  // dynamic workflows enabled — a no-op otherwise.)
  // Mid-session fallback-policy flip ("动态对对话进行调整"): rides the SAME
  // apply_flag_settings channel as effortLevel — the CLI merges schema-valid
  // keys into its inline flag-settings layer and re-reads them next turn.
  // Re-enable sends the literal `true`, NEVER null: null DELETES the key from
  // the inline layer, and whether a spawn-time --settings false would then
  // resurface depends on undocumented source precedence — an explicit value
  // wins in any layering.
  formatSetFallbackPolicy(disabled) {
    return JSON.stringify({
      type: 'control_request',
      request_id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      request: { subtype: 'apply_flag_settings', settings: { switchModelsOnFlag: !disabled } },
    });
  }

  formatSetEffort(effort) {
    const ultracode = effort === 'ultracode';
    const settings = ultracode
      ? { effortLevel: 'xhigh', ultracode: true }
      : { effortLevel: effort || null, ultracode: false };
    return JSON.stringify({
      type: 'control_request',
      request_id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      request: { subtype: 'apply_flag_settings', settings },
    });
  }

  // WHAT THIS CONVERSATION MAY BE CALLED, ASKED OF CLAUDE ITSELF (row B-333c; src/server/name-ask.js says when). Measured on the real 2.1.358, fenced: one request of ~4 KB on the
  // conversation's own model, no tool; the answer is {title}, in the language of the words; `persist` has it written into the transcript too (`ai-title`).
  formatAskName(words, prefix = 'vsn-') {
    const requestId = prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    return { requestId, line: JSON.stringify({ type: 'control_request', request_id: requestId, request: { subtype: 'generate_session_title', description: String(words || ''), persist: true } }) };
  }

  // QUEUE OPS (2.369.354, lane claude-wrapper-queue): the mid-turn queue is the WRAPPER's (data/bin/chat-wrapper.js
  // holds a frame that arrives while a turn runs), so a queue op is a frame for the wrapper — the acp/agy shape verbatim:
  // remove / reorder (afterId null = the front) / edit, and since 2.369.361 (lane claude-steer-inject) steer / steer-all
  // = hand a held row to the running turn (MEASURED on 2.1.308: the CLI takes a frame written mid-turn into the turn at
  // its next tool result; the codex `steer-all` shape, id null). NOT run-now / run-all: a held message only exists while
  // a turn runs and goes the moment it ends. Refused HERE with the reason, before a frame exists (accept-and-ignore is
  // the 2.361.4 failure).
  formatQueueOp({ op, id, afterId, text } = {}) {
    if (op === 'run-now' || op === 'run-all') throw new Error('a held message starts as soon as the current turn ends — it cannot start before it');
    if (op === 'steer-all') return JSON.stringify({ type: 'queue-op', op, id: null });
    if (op !== 'remove' && op !== 'reorder' && op !== 'edit' && op !== 'steer') throw new Error(`unknown queue op "${op}"`);
    if (!id) throw new Error(`queue op "${op}" needs an item id`);
    if (op === 'reorder') {
      if (afterId === undefined) throw new Error('queue op "reorder" needs an anchor (afterId, or null for the front of the queue)');
      const anchor = afterId === null ? null : String(afterId);
      if (anchor === id) throw new Error('queue op "reorder" cannot anchor an item to itself');
      return JSON.stringify({ type: 'queue-op', op, id, afterId: anchor });
    }
    if (op === 'edit') {
      if (typeof text !== 'string' || !text.trim()) throw new Error('queue op "edit" needs the new message text');
      return JSON.stringify({ type: 'queue-op', op, id, text });
    }
    return JSON.stringify({ type: 'queue-op', op, id });
  }

  // "state your queue again" — the wrapper answers with its whole queue (an empty one too); the ws attach asks only a
  // wrapper whose sidecar adverts queueResync (a pre-2.369.354 wrapper would forward the line to the CLI).
  formatQueueResync() {
    return JSON.stringify({ type: 'queue-resync' });
  }

  // B-7edc: ask the CLI ITSELF for usage over the control channel (subtype
  // 'get_usage', verified present in the 2.1.222 control-request dispatch).
  // Its reply carries the FULL rate_limits object incl. `model_scoped` (the
  // Fable/opus/sonnet weekly buckets the statusline payload does NOT have) and
  // `extra_usage`. ToS posture is strictly better than our raw ⟳: the request
  // is made BY the CLI as a first-party client, we never touch the API with a
  // subscription token. Still HUMAN-TRIGGERED + throttled — the CLI's own
  // handler does a real usage fetch (Cbn→Tbn→BRe), which can 429.
  static buildGetUsage() {
    return {
      type: 'control_request',
      request_id: 'vsu-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      request: { subtype: 'get_usage' },
    };
  }
  formatGetUsage() {
    return JSON.stringify(ClaudeCodeAdapter.buildGetUsage());
  }

  // Parse the `get_usage` control-response's rate_limits into our usage-cache
  // shape (same fields _parseUsage(GET /api/oauth/usage) produces). The
  // control payload's rate_limits is the CLI's OWN merged object:
  //   { five_hour, seven_day, seven_day_opus, seven_day_sonnet, extra_usage,
  //     limits, model_scoped:[{display_name, utilization, resets_at}] }
  // where each window is { used_percentage|utilization, resets_at }. We map
  // model_scoped → scopedWeekly (the shape the quota popup already renders).
  static parseGetUsageResponse(payload) {
    if (!payload || typeof payload !== 'object') return null;
    const rl = payload.rate_limits;
    if (!rl || typeof rl !== 'object') return null;
    // THE SCALE IS THE REPLY's, NOT THE NUMBER's (lane bl-accounts, found beside r18190): the vendor's own body, which the program hands
    // on, counts percents and writes each reset as an ISO text (harnesses/claude-quota.js parseOAuthUsage reads the same). «Over 1 =
    // percents» alone read a window at 1 %, right after its reset, as 100 % spent, and a `used_percentage` over 100 as 1 %. A reply whose
    // resets are seconds is not that body: the number tells, as before. Each window by its own reset; one that states none by the others'
    const iso = (w) => !!w && typeof w === 'object' && typeof w.resets_at === 'string';
    const isoReply = [rl.five_hour, rl.seven_day, ...(Array.isArray(rl.model_scoped) ? rl.model_scoped : [])].some(iso);
    const toWin = (w) => {
      if (!w) return { utilization: 0, resetsAt: 0, status: 'allowed' };
      const u = typeof w.utilization === 'number' ? w.utilization : 0;
      const pct = typeof w.used_percentage === 'number' ? w.used_percentage / 100 : iso(w) || (w.resets_at == null && isoReply) || u > 1 ? u / 100 : u;
      const resetsAt = typeof w.resets_at === 'number' ? w.resets_at
        : (w.resets_at ? Math.floor(Date.parse(w.resets_at) / 1000) || 0 : 0);
      return { utilization: pct, resetsAt, status: pct >= 1 ? 'limited' : 'allowed' };
    };
    // A WINDOW THE PAYLOAD DID NOT STATE IS NO WINDOW (lane no-5h-window): `toWin(null)` used to answer a 0 %
    // 'allowed' window the vendor never stated — the most convincing fabrication of all. And NO CLAIM about a missing
    // one (r3): this is the CLI's OWN merged state, which drops a window whose reset has passed — the same shape every
    // member has right after its 5-hour reset (see usage-cache-write `passiveAnswer`).
    const fiveHour = rl.five_hour && typeof rl.five_hour === 'object' ? toWin(rl.five_hour) : null;
    const sevenDay = rl.seven_day && typeof rl.seven_day === 'object' ? toWin(rl.seven_day) : null;
    const scopedWeekly = [];
    // Model caps this parse SAW but could not turn into a bucket (r6). Only a
    // parse that dropped none of them may claim to have enumerated the scope,
    // because that claim is what lets a write RETIRE a limit the file holds
    // (src/quota-model.js `markScopedEnumeration` / `authoritativeScopesOf`).
    let dropped = 0;
    // How many entries this parse NAMED as a model cap (B-9f4b): a
    // `model_scoped` display name or a `seven_day_<model>` key. A CODENAME
    // sibling key (`nimbus_quill`) is still KEPT as a bucket — a stated spend
    // counts — but it is inferred from the key's shape, never named, so it
    // cannot carry the right to retire (quota-model `authoritativeScopesOf`).
    let named = 0;
    for (const s of (Array.isArray(rl.model_scoped) ? rl.model_scoped : [])) {
      if (!s?.display_name) { if (s && typeof s === 'object') dropped++; continue; }
      // A NAME WITHOUT A NUMBER IS A DROP (quota r2): the key loop below counts
      // a window-shaped entry that states no readable number as `dropped`; this
      // branch used to count the same shape as NAMED and write a fabricated
      // 0 % — one parser, two answers, and under B-9f4b the named count is
      // the right to retire. What marks a bucket is a NUMBER.
      if (typeof s.utilization !== 'number' && typeof s.used_percentage !== 'number') { dropped++; continue; }
      named++;
      const w = toWin(s);
      scopedWeekly.push({
        name: s.display_name,
        utilization: w.utilization,
        resetsAt: w.resetsAt,
        severity: s.severity || 'normal',
      });
    }
    // NAMED scoped buckets (seven_day_opus/seven_day_sonnet + internal
    // codename buckets) are MERGED, never used as a mere fallback.
    // 2.305.0 (inc-msof8i22, user report "没有自动切换还有opus用量的账号"): this
    // was `if (!scopedWeekly.length)`, so an account whose model_scoped array
    // held ONE entry (Fable) never had its `seven_day_opus` field read — the
    // Opus cap was INVISIBLE to every consumer, including the pool's
    // exhaustion test. The pool therefore saw 5h/7d/Fable all healthy and
    // stayed on an account whose Opus was spent, which is exactly the switch
    // the feature exists to make. An array entry wins over a named field of
    // the same bucket (dedupe by name).
    //
    // A BUCKET WITHOUT A RESET IS STILL A BUCKET (r6). This loop used to
    // require `v.resets_at`, while the `model_scoped` array above accepts an
    // entry without one — one parser, two answers for one payload shape (and
    // the array branch really does produce them: 3 of this instance's
    // reset-less scoped anchor readings carry `source: 'control'`). r3/r4
    // already settled what such a bucket means: a STATED SPEND is decisive and
    // counts, it merely may not name a DEADLINE. Dropping it turned "this model
    // cap is spent" into ignorance — the inc-msof8i22 harm, one layer down.
    // What still marks a bucket is a NUMBER; a candidate that is shaped like a
    // window (any of utilization/used_percentage/percent/resets_at) but states
    // no number we can read is counted as a DROP, so this parse stops claiming
    // to have enumerated the scope instead of silently under-reporting it.
    {
      const have = new Set(scopedWeekly.map((x) => String(x.name).toLowerCase()));
      const SKIP = new Set(['five_hour', 'seven_day', 'extra_usage', 'seven_day_oauth_apps']);
      const WINDOWISH = ['utilization', 'used_percentage', 'percent', 'resets_at'];
      for (const [k, v] of Object.entries(rl)) {
        if (SKIP.has(k) || !v || typeof v !== 'object' || Array.isArray(v)) continue;
        if (typeof v.utilization !== 'number' && typeof v.used_percentage !== 'number') {
          if (WINDOWISH.some((f) => f in v)) dropped++;
          continue;
        }
        const w = toWin(v);
        const name = k.replace(/^seven_day_/, '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        if (have.has(name.toLowerCase())) continue; // array entry wins
        have.add(name.toLowerCase());
        if (/^seven_day_./.test(k)) named++;
        scopedWeekly.push({ name, utilization: w.utilization, resetsAt: w.resetsAt, severity: w.utilization >= 1 ? 'exceeded' : 'normal' });
      }
    }
    return quotaModel.markScopedEnumeration({
      ...(fiveHour ? { fiveHour } : {}), ...(sevenDay ? { sevenDay } : {}), scopedWeekly,
      overallStatus: ((fiveHour && fiveHour.status === 'limited') || (sevenDay && sevenDay.status === 'limited')) ? 'limited' : 'allowed',
      fetchedAt: Date.now(), source: 'control',
      scopedFetchedAt: scopedWeekly.length ? Date.now() : undefined,
    }, dropped === 0, named);
  }

  // Chat-mode PASSIVE limit signal (2.260.0, ToS-clean by construction): the
  // CLI prints "You've reached your … limit" INTO the stream when a bucket
  // hits zero — the freshest possible exhaustion signal, zero API calls
  // (auto-firing get_usage was REJECTED as an automated quota-check pattern).
  // Returns {kind:'fiveHour'|'sevenDay'|'scoped', name?} or null.
  /** The banner's own "resets 12:40pm (America/Los_Angeles)" → epoch ms of
   *  the NEXT such wall time in that zone (2.368.34 — the armer used to guess
   *  now+5h while the precise time sat in the text). Returns 0 when absent/
   *  unparseable; minute precision. */
  static parseBannerResetMs(text, nowMs = Date.now()) {
    const m = /resets\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*\(([\w/_+-]+)\)/i.exec(String(text || ''));
    if (!m) return 0;
    let h = parseInt(m[1], 10) % 12;
    if (/pm/i.test(m[3])) h += 12;
    const min = parseInt(m[2] || '0', 10);
    const tz = m[4];
    try {
      // tz offset at a given instant (locale-string round-trip; minute precision)
      const offAt = (at) => new Date(new Date(at).toLocaleString('en-US', { timeZone: tz })).getTime() - new Date(new Date(at).toLocaleString('en-US', { timeZone: 'UTC' })).getTime();
      for (let d = 0; d <= 1; d++) {
        const dayAt = nowMs + d * 86400000;
        const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(dayAt));
        const cand = Date.parse(`${ymd}T${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}:00Z`) - offAt(dayAt);
        if (cand > nowMs) return cand;
      }
    } catch { }
    return 0;
  }

  static parseLimitBanner(text) {
    // BOTH wordings are live: "You've reached your …" (chat banner) AND
    // "You've hit your session limit · resets 3am" (subagent/workflow failure
    // strings — real 2026-08-09 incident: the reach-only regex was blind to
    // it and the pool switch waited for exhaustion). Non-anchored: the phrase
    // can sit inside a task-notification/failure blob.
    const m = /You've (?:reached|hit) your (.{0,40}?) ?limit/i.exec(String(text || ''));
    if (!m) return null;
    const what = m[1] || '';
    if (/5[- ]?hour|session/i.test(what)) return { kind: 'fiveHour' };
    const model = /\b(Fable|Opus|Sonnet|Haiku)\b/i.exec(what);
    // A model name in the banner ⇒ the model-scoped weekly bucket, with or
    // without the word "weekly" — the live wording is just "You've reached
    // your Fable 5 limit" (real 2026-08-09 incident #2: the week-word
    // requirement mis-marked it as 5h, which self-heals in ≤5h while the
    // scoped bucket is actually dead for up to a week).
    if (model) return { kind: 'scoped', name: model[1][0].toUpperCase() + model[1].slice(1).toLowerCase() };
    if (/week|7[- ]?day/i.test(what)) return { kind: 'sevenDay' };
    // unknown wording → treat as the SHORTEST-recovery bucket (self-heals in
    // ≤5h via the reset-passed rule; a re-attempt re-banners and re-marks) —
    // MARKED as a guess (lane no-5h-window): on an account whose plan has no
    // 5-hour window the wall can only be its week, and the engine asks.
    return { kind: 'fiveHour', guessed: true };
  }
}

module.exports = { ClaudeCodeAdapter, claudeForkArgs, claudeRestartArgs /* B-60a0 U3: the in-wrapper restart's list, beside the fork flags (its home: src/harnesses/claude-transport.js) */, settingsFileIn, normalizeExtraArgs, BASH_EDIT_DIFF_VAR };
