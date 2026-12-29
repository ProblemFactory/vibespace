/**
 * AcpAdapter — the GENERIC Agent Client Protocol v1 backend adapter (S8 of
 * docs/design-harness-plugins.md §2.3). One class serves every ACP agent
 * (`opencode acp` first); the per-agent facts (command, args, env, harness id)
 * arrive through the harness descriptor's adapterConfig mapping.
 *
 * Chat mode runs the agent under data/bin/acp-wrapper.js inside dtach — the
 * wrapper owns the JSON-RPC stdio and journals 'acp-events' records.
 * Terminal mode runs the agent's own TUI (`opencode`), same dtach/pty path
 * as every other backend.
 *
 * Program-use billing law: the agent runs ITS OWN interactive login/provider
 * channel — this adapter never carries a vendor secret in argv or env.
 */

const os = require('os');
const { BackendAdapter } = require('./base');

class AcpAdapter extends BackendAdapter {
  constructor(config = {}) {
    super();
    this.config = config;
  }

  /** Is the agent binary resolvable on this machine (spawn would work)? */
  get installed() { return !!this.config.command; }

  /** Its own terminal program is started in no permission mode (chat hands one over in the environment, below): a start that must name one there is refused by name (row B-a545, src/server/fork-start.js) */
  get terminalTakesMode() { return false; }

  /** A Resume in its terminal takes the model saved with the conversation, or none at all: never the default for new ones, which would move a conversation whose own model nobody could ask for (src/ws-create.js) */
  get terminalResumesAsSaved() { return this.config.terminalResumeModel === 'saved'; }

  buildSessionArgs(options = {}) {
    const { cwd, model, permissionMode, resumeId, extraArgs = [], mode = 'chat', sessionName = '', initialPrompt = '' } = options;
    const command = this.config.command || this.config.commandName || this.config.harnessId || 'acp-agent';
    const baseEnv = { ...(this.config.env || {}) };
    if (mode === 'chat') {
      return {
        cmd: command,
        args: [...(this.config.acpArgs || ['acp']), ...extraArgs],
        wrapper: this.config.chatWrapper,
        cwd: cwd || os.homedir(),
        mode,
        env: {
          ...baseEnv,
          ACP_WEBUI_BACKEND: this.config.harnessId || 'acp',
          ACP_WEBUI_CWD: cwd || os.homedir(),
          ACP_WEBUI_MODEL: model || '',
          ACP_WEBUI_MODE: permissionMode || '',
          ACP_WEBUI_MODE_ORDER: this.config.modeOrder || '',
          ACP_WEBUI_RESUME_ID: resumeId || '',
          ACP_WEBUI_SESSION_NAME: sessionName || '',
          ...(this.config.ownWord ? { ACP_WEBUI_OWN_WORD: this.config.ownWord.names.join(' '), ACP_WEBUI_OWN_WORD_SINCE: this.config.ownWord.since } : {}),
        },
      };
    }
    // Terminal: the agent's own TUI. Resume = the harness's terminal resume
    // flag when it declares one (opencode: `--session <id>`); model = `--model`.
    const head = model && this.config.terminalModelFlag ? [this.config.terminalModelFlag, model] : [];
    const args = [...head, ...(this.config.terminalArgs || [])];
    if (resumeId && this.config.terminalResumeFlag) args.push(this.config.terminalResumeFlag, resumeId);
    if (extraArgs.length) args.push(...extraArgs);
    if (initialPrompt) args.push(...(this.config.terminalPromptFlag ? [this.config.terminalPromptFlag] : []), initialPrompt);
    return { cmd: command, args, wrapper: this.config.ptyWrapper, cwd: cwd || os.homedir(), mode, env: baseEnv, ...(this.config.terminalFrom ? { from: this._terminalFrom({ head, model, extraArgs }) } : {}) };
  }

  /** ITS TERMINAL FROM ONE VERSION ON (`terminal.from`, src/harnesses/opencode.js): `head` = the first words of the line above that a new one does not know, `args` = the ones it has in their place (none where the person
   *  typed one of `not`: that is another choice of the same thing, and the two are refused together), `env` = where a picked model goes. Which of the two starts is said by the program that stands there: here
   *  src/server/program-version.js terminalWords, on another machine src/remote-shell.js headThere */
  _terminalFrom({ head, model, extraArgs }) {
    const { since, args = [], not = [], model: m = null } = this.config.terminalFrom, typed = extraArgs.some((w) => [...args, ...not].includes(String(w).split('=')[0]));
    return { since, head, args: typed ? [] : [...args], env: model && m ? [{ name: m.name, value: m.of(model), over: (own) => m.of(model, own) }] : [] };
  }

  /** row B-eccc: THE ONE CONVERSATION A PERSON'S OWN TYPED ARGUMENTS BRING BACK, by the flag this program resumes with (OpenCode: `--session`, `-s`): the create takes such a start as the Resume it is; beside `--fork` the program makes a copy by itself */
  typedResume(extraArgs) { return BackendAdapter.typedIdOf(Array.isArray(extraArgs) ? extraArgs : [], { flags: this.config.terminalResumeFlag === '--session' ? ['--session', '-s'] : [this.config.terminalResumeFlag].filter(Boolean), isId: (v) => /^\w[\w-]{7,}$/.test(v), last: ['--continue', '-c'], copies: ['--fork'] }); }

  // ── Protocol formatting (called by ws-handler) ──
  formatChatInput(text, msgId) {
    const stdinPayload = JSON.stringify({ type: 'chat-input', text, msgId });
    return { stdinPayload, userMsg: AcpAdapter._buildUserPreview(text, msgId) };
  }
  droppedRecord(d) { return { type: 'acp', kind: 'queue_dropped', ts: new Date().toISOString(), ...d }; }
  formatInterrupt() { return JSON.stringify({ type: 'interrupt' }); }
  postInterrupt() {} // session/cancel is the protocol's own path — no SIGINT fallback
  formatPermissionResponse(data) {
    return JSON.stringify({
      type: 'permission-response',
      requestId: data.requestId,
      approved: !!data.approved,
      optionId: data.optionId || null,
      alwaysAllow: Array.isArray(data.permissionUpdates) && data.permissionUpdates.length > 0,
      abort: !!data.abort,
      ...(data.approved && data.toolInput && data.toolInput.answers && typeof data.toolInput.answers === 'object' ? { answers: data.toolInput.answers } : {}),   // a question's, by the text of each
    });
  }
  formatSetPermissionMode(mode) { return JSON.stringify({ type: 'set-mode', mode }); }
  formatSetModel(model) { return JSON.stringify({ type: 'set-model', model }); }
  formatSetEffort(effort) { return JSON.stringify({ type: 'set-effort', effort }); }
  // QUEUE OPS: ACP v1 has no queue verb, so the WRAPPER's promptQueue is the
  // queue — a plain local array, which is why remove/reorder/edit are real
  // here. Two things it can NOT do, each refused with the reason rather than
  // formatted into a frame the wrapper would answer with "unknown stdin verb":
  //   steer/steer-all — a running session/prompt cannot be interrupted with
  //     new input (no such method in the protocol);
  //   run-now/run-all — that queue only ever HAS entries while a prompt is
  //     running (an idle wrapper dispatches immediately), so "run it now"
  //     could only ever answer 'busy'. The caps row declares both false; this
  //     is the second line of defense.
  formatQueueOp({ op, id, afterId, text } = {}) {
    if (op === 'steer' || op === 'steer-all') throw new Error('ACP v1 has no steer: a running prompt cannot be interrupted with new input — the message runs after this turn, or you can remove it');
    if (op === 'run-now' || op === 'run-all') throw new Error('ACP v1 runs one prompt at a time: a queued message only exists while a prompt is running, so it cannot be started early — it runs as soon as this one ends');
    if (op !== 'remove' && op !== 'reorder' && op !== 'edit') throw new Error(`unknown queue op "${op}"`);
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
    return JSON.stringify({ type: 'queue-op', op: 'remove', id });
  }

  // RE-STATE THE QUEUE (2026-09-09). The wrapper's promptQueue IS the queue,
  // so this is a pure re-publication — the same answer codex gives, for the
  // same reason: a restarted server's `queue: []` is a guess (the publication
  // it would have learned from scrolled out of the stdout ring).
  formatQueueResync() {
    return JSON.stringify({ type: 'queue-resync' });
  }

  // READ-ONLY permission-rule read (owner ruling 10). ACP v1 has no
  // config-read method, and the wrapper says exactly that back
  // ('unsupported-by-protocol') plus the one permission fact the protocol DOES
  // carry: the session's live mode. The frame is still sent rather than
  // suppressed here, because a REFUSAL FROM THE AGENT is a different (and more
  // useful) statement than a refusal from us guessing on its behalf — and the
  // OpenCode rules themselves come from the serve's v1 /config, server-side.
  formatReadPermissionRules({ requestId = '' } = {}) {
    return JSON.stringify({ type: 'read-permission-rules', requestId: String(requestId || '') });
  }

  /** Preview user record (acp-events `user` shape) so the bubble renders
   *  before the wrapper's own record lands; the two dedup on msgId. */
  static _buildUserPreview(rawText, msgId) {
    let text = typeof rawText === 'string' ? rawText : '';
    const content = [];
    try {
      const parsed = JSON.parse(text);
      if (parsed?.type === 'user' && parsed.message) {
        text = '';
        for (const block of parsed.message.content || []) {
          if (block.type === 'text' && block.text) text = block.text;
          if (block.type === 'image' && block.source?.data) content.push({ type: 'image', mediaType: block.source.media_type || 'image/png', data: block.source.data });
        }
      }
    } catch {}
    if (text) content.push({ type: 'text', text });
    if (!content.length) return null;
    return { ts: new Date().toISOString(), type: 'acp', kind: 'user', msgId: msgId || '', content, peer: null, _fromWebui: true };
  }
}

module.exports = { AcpAdapter };
