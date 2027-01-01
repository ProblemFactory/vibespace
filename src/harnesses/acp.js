'use strict';
// ACP HARNESS DESCRIPTOR FACTORY (S8 of docs/design-harness-plugins.md §2.3).
// One call = one harness descriptor for any Agent Client Protocol v1 agent:
//   acpHarness({ id, label, command, args, env, store, brand, terminal })
// The wrapper (data/bin/acp-wrapper.js), adapter (adapters/acp.js) and
// normalizer (acp-message-manager.js) are SHARED by every ACP harness; the
// per-agent facts are the executable, its ACP args, optional env, its store
// hooks and the brand mark. Capabilities
// beyond the static caps row (fork/list/load/image…) are read from the
// agent's `initialize` reply at spawn time by the wrapper — capability-driven,
// never hardcoded per agent.
const { BACKEND_CAPS } = require('../backend-caps');
const { AcpAdapter } = require('../adapters/acp');
const { AcpMessageManager, AcpSessionMessages } = require('../acp-message-manager');
const { NULL_QUOTA } = require('./null-quota');
const { HARNESS_SETTINGS } = require('../harness-settings'); // PURE: a built-in ACP harness (opencode) has a declared table; a contributed one brings its own

const ACP_DEFAULT_CAPS = Object.freeze({
  pool: false, hotSwitch: 'unverified', hotSwitchEvidence: null, planC: false, sealedOrders: false, resetCredit: false, quotaProbe: null,
  fork: false, streamProtocol: 'acp-events', peerDelivery: 'stash-only', frameFile: true,
});

/** A COMPACTION'S END, in the protocol's own words (`compaction_update`, which goes to a client that asks for it; row B-c19d): `of(record)` → {id, at: when it was written}, or null; `words` = what to look for in a wrapper's file.
 *  One of a conversation read back as it is opened (the wrapper's `replay`) is of any age */
const updateOf = (r) => (r && r.type === 'acp' && r.kind === 'update' && !r.replay && r.update) || {};
const compactionSaid = Object.freeze({ words: ['"compaction_update"'], of: (r) => { const u = updateOf(r); return u.sessionUpdate === 'compaction_update' && u.status === 'completed' && u.compactionId ? { id: String(u.compactionId), at: r.ts } : null; } });

function acpHarness({ ui, id, label, command, args = ['acp'], env = {}, store = {}, brand = null, terminal = {}, caps = null, ownWord = null } = {}) {
  if (typeof id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(id)) throw new Error(`acpHarness: id must be a lowercase slug (got ${JSON.stringify(id)})`);
  if (typeof command !== 'string' || !command) throw new Error(`acpHarness('${id}'): command (the agent executable name) is required`);
  const capsRow = caps || BACKEND_CAPS[id] || ACP_DEFAULT_CAPS;
  if (capsRow.streamProtocol !== 'acp-events') throw new Error(`acpHarness('${id}'): caps.streamProtocol must be 'acp-events' (got ${capsRow.streamProtocol})`);
  return {
    id,
    label: label || id,
    kind: 'chat',
    caps: capsRow,
    Adapter: AcpAdapter,
    // cli-env resolves each ACP harness's executable ONCE (acpCommands[id] =
    // absolute path or null when not installed) and hands the shared wrapper
    // paths; everything else is this descriptor's own declaration.
    adapterConfig: (cfg) => ({
      harnessId: id,
      label: label || id,
      commandName: command,
      command: (cfg.acpCommands && cfg.acpCommands[id]) || null,
      acpArgs: args,
      env,
      chatWrapper: cfg.acpWrapper,
      ptyWrapper: cfg.ptyWrapper,
      terminalArgs: terminal.args || [],
      terminalResumeFlag: terminal.resumeFlag || null,
      terminalModelFlag: terminal.modelFlag || null,
      terminalPromptFlag: terminal.promptFlag || null,   // none: the first message is the bare last word
      terminalFrom: terminal.from || null,   // {since, args, not, model}: from this version on its terminal is started in other words
      terminalResumeModel: terminal.resumeModel || null,   // 'saved': a Resume in a terminal is handed the model saved with the conversation, or none
      modeOrder: capsRow.modeOrder || '',   // row B-b79a: which of its modes is narrower; a mode that is not in it counts as wider
      ownWord,   // {names, since}: an agent that opens a server of its own for a chat, the names of the variable its word is read from (the first is the one filled) and the first version that speaks with that server under one
    }),
    wrapper: 'data/bin/acp-wrapper.js',
    Normalizer: AcpMessageManager,
    store: {
      locate: typeof store.locate === 'function' ? store.locate : () => null,           // S3 name: (id, cwd) → path|null — ACP exposes no transcript read API; the wrapper journal is the history
      // THE RESUMABLE ID (boot-restore): the ACP session id the wrapper loads (session/load, when the agent adverts it)
      resumeIdOf: (meta) => (meta && typeof meta.backendSessionId === 'string' && meta.backendSessionId) || null,
      // RESUME CONTINUITY (B-6b6d): deliberately NO `lastTurnModel`/
      // `lastTurnEffort` here. ACP itself exposes no way to ask an agent what a
      // stopped conversation was running, and the hook's PRESENCE is the whole
      // declaration (src/resume-continuity.js) — so a generic ACP harness sends
      // NOTHING on a resume and the agent's own record decides, rather than
      // having `<id>.defaultModel` (a NEW-session default) applied to a
      // continuation. A harness whose agent DOES name it adds the hook to its
      // own store: src/harnesses/opencode.js reads it off `opencode serve`.
      SessionMessages: AcpSessionMessages,
      // B-54e3 THE KEPT HEAD (主开发 r14502; r14465 (c), r14483 round 350's must before it): what the hub's ring of the journal cuts is
      // KEPT ON DISK (src/server/journal-head.js), so the store reads its ring again: a hidden window is answered from the ring alone, C3
      // lets a live conversation go, and its whole reader reads the head then the ring — every card drawn since the start comes back.
      // A session whose keep FAILED in this hub life (a failed append) is judged per session: its hidden attach loads whole and C3 holds it
      // «cards-only-here» (journal-head ringReadable / onlyHere)
      ringReader: true,
      keepsHead: true,
      recordFrom: 'lines',   // row B-333c: a conversation's record is made of the lines VibeSpace has of it (src/record-source.js), for no file of the program's is read
    },
    quota: NULL_QUOTA,            // no quota concept over ACP (usage_update is context size, not a subscription window)
    // AUTO-RESUME'S RESUME VERB (owner ruling 2026-09-08) — see the claude
    // descriptor for the law. FORM 'prompt': the shared acp-wrapper's
    // `chat-input` verb dispatches `session/prompt` when nothing is running
    // (its own promptQueue holds it otherwise), so the verb EXISTS and is
    // declared honestly. The other half does NOT: `quota` above is NULL_QUOTA,
    // so `caps.autoResume.signal` is false and `supported` is false — ACP v1
    // exposes no subscription window, so nothing can ever ARM an ACP session
    // and no surface offers the toggle. Declaring the verb anyway is the point
    // of deriving the row: the day an ACP agent reports a limit, this harness
    // already knows how to continue it, and nothing had to be guessed.
    resume: {
      form: 'prompt',
      deliver: (session, text, deps) => !!deps.sendChatInput(session, text),
    },
    ui: ui || null,               // the declared UI row the client META mirrors (lane dc-client-billing)
    creds: null,                  // the agent holds its own login; VibeSpace never manages ACP credentials
    settingsPrefix: id,
    // THE SETTINGS TABLE (design-harness-settings §2/§7): the built-in ACP
    // harness's table by identity; a contributed harness registers its own
    // through register() (validated there), and one without settings is null.
    settings: HARNESS_SETTINGS[id] || null,
    configFiles: {},              // no CLI config file VibeSpace writes for an ACP agent (v1)
    artifactTools: require('./artifacts-of.js').ARTIFACT_TOOLS.acp, // lane artifacts-prompt-hint: unnamed — the intro says "your file tools"
    refusalOf: null,   // B-e243: an ACP agent's (OpenCode's) refusal of a model is NOT MEASURED — no card, its words as today
    // row B-5418: how each state is known (./now-from.js). Nobody has recorded such an agent: the protocol's words, and the names that OpenCode gives its tools
    nowFrom: (({ format, names }) => Object.freeze({
      begins: format('our prompt goes to it (session/prompt)'), ends: format('its answer to that prompt, with why it stopped'), thinks: format('agent_thought_chunk, till it says another thing'), writes: format('agent_message_chunk, till it says another thing: the protocol has no word for the end of a text'),
      runs: format('a tool call of the kind «execute», till it is completed or failed'), works: format('any other tool call, till then'), yes: format('session/request_permission, till it is answered'), asks: format('a form of its own (elicitation/create), till it is answered'),
      helpers: format('the call of its tool «task», till it is completed'), behind: null, terminal: null,
      kept: (side) => ({ helpers: null, asks: names(side.pendingRequests), left: [] }),
    }))(require('./now-from.js')),
    artifactsOf: require('./artifacts-of.js').acp, // lane artifacts-model: a tool call's diff / fs write_text_file → the deliverable rows
    compactionSaid,   // row B-c19d: what takes the task groups' texts out of its conversation
    // CONTEXT INJECTION (S6 kind 'acp'): the wrapper prefixes each prompt with
    // the /api/agent/prompt-context text (no hooks exist in a generic agent;
    // SessionStart is never honoured because it is never run).
    inject: { kind: 'acp', hookFile: null, hookEvents: [], sessionStartHonoured: false },
    acp: { command, args, env, brand: brand || null },
  };
}

module.exports = { acpHarness, ACP_DEFAULT_CAPS, updateOf };
