#!/usr/bin/env node
// vibespace-hook — delivers VibeSpace task context through the harness's OWN
// native hooks (never by rewriting the user's message):
//   SessionStart     → the task's context (goal, plan, files, rules)
//   UserPromptSubmit → any pending status-override notice for this session
// No-op unless the session was spawned by VibeSpace (VIBESPACE_* env present).
// THE TURN CARRIED IT — THEN THE HUB MARKS IT (lane report-mark-on-ack, 2026-11-09): the hub moves the marks of an answer
// (a group message «read by», a Task Group delta seen, a notice consumed) only when this hook says it handed the answer to
// the CLI — its stdout written, then the answer's delivery id POSTed back (measured on claude 2.1.321: the CLI attaches
// what the hook printed before exit 0; an answer later than the 3 s fetch abort, or a Stop that SIGTERMs this hook, prints
// nothing and confirms nothing — the hub composes it again next turn). When it prints nothing it says WHY on stderr: the
// CLI keeps a hook's stderr out of the model's context (measured) and hands it to the chat wrapper's log.
let buf = '';
let ran = false;
// B-1bdf unit 1 (lane bl-windows, 主开发 r6856): THE SIGN-IN NOTICE (PreToolUse, the hub's own machine) — a tool call that NAMES
// one of the user's SSH private keys (the PURE matcher below: src/ssh-key-notice.js's FILE TEXT, embedded verbatim — never
// Function.toString) is asked of the hub with a kind and a path word only, never the command's text; the hub's «deny» is printed
// as the vendor's PreToolUse answer (hookSpecificOutput.permissionDecision 'deny' + its reason, shown to Claude). EVERY failure
// passes the step: exit 0 and nothing printed — never exit 2 (the vendor's exit 2 blocks). VIBESPACE_SKIP_AGENT_HOOKS honoured.
const __sshNotice = (() => { const module = { exports: {} }; const exports = module.exports;
'use strict';
// B-1bdf unit 1 (lane bl-windows, 主开发 r6856) — PURE: does a Claude Code tool call NAME a file under its user's ~/.ssh that holds
// a KEY (not one of the public files)? The ONE matcher, run INSIDE the PreToolUse hook (the hook generator inlines
// sshKeyNoticeOf by its source text: src/server/agent-tool-generators.js), so the hub receives a kind and a path word only —
// never the command's text, never a byte. It opens nothing: no fs, no require — the call's own words are all it reads.
// THE OWNER's FRAME: this notices an ACCIDENT in the tool call's own words; what the words do not name (a script's own reads,
// $VAR, $(…)) is not seen and not claimed.
//
// sshKeyNoticeOf(toolName, toolInput, home, cwd?) → null | { kind: 'ssh', file: '~/.ssh/<rest>' }
//   - Read / Edit / Write / MultiEdit / NotebookRead / NotebookEdit: their file path (file_path, notebook_path, path)
//   - Glob / Grep: their path (the folder) joined with their pattern (a Glob pattern, a Grep glob), or a pattern alone
//   - Bash: a WORD of the command that names such a file (~/.ssh/x, $HOME/.ssh/x, ${HOME}/.ssh/x, <home>/.ssh/x) — a plain word
//     split, no shell parsing; a command whose FIRST word USES a key without reading it (ssh, scp, sftp, rsync, git) is not
//     noticed: the key's bytes never enter the conversation
//   - not noticed: the public files (*.pub, known_hosts*, config, authorized_keys*), the folder itself with no file named, any
//     other folder, a project's own .ssh (not under the home)
function sshKeyNoticeOf(toolName, toolInput, home, cwd) {
  const H = typeof home === 'string' && home.startsWith('/') ? home.replace(/\/+$/, '') : null;
  if (!H || !toolInput || typeof toolInput !== 'object') return null;
  const PUBLIC = (name) => /\.pub$/.test(name) || /^known_hosts/.test(name) || name === 'config' || /^authorized_keys/.test(name);
  const CAP = (s) => (s.length > 140 ? s.slice(0, 139) + '…' : s);
  // a path word → its part under <home>/.ssh/ ('' = the folder itself), or null when it is not there
  const underSsh = (word) => {
    if (typeof word !== 'string' || !word) return null;
    let w = word.trim().replace(/^['"]+|['"]+$/g, '');
    if (w.startsWith('~/')) w = H + w.slice(1);
    else if (w === '~') w = H;
    else if (w.startsWith('$HOME/') || w === '$HOME') w = H + w.slice(5);
    else if (w.startsWith('${HOME}/') || w === '${HOME}') w = H + w.slice(7);
    else if (!w.startsWith('/') && typeof cwd === 'string' && cwd.startsWith('/')) w = cwd.replace(/\/+$/, '') + '/' + w;
    const parts = [];
    for (const p of w.split('/')) { if (!p || p === '.') continue; if (p === '..') parts.pop(); else parts.push(p); }
    const norm = '/' + parts.join('/');
    const root = H + '/.ssh';
    if (norm === root) return '';
    return norm.startsWith(root + '/') ? norm.slice(root.length + 1) : null;
  };
  // a part under ~/.ssh → the notice, or null when it names only a public file or no file
  const judge = (rel) => {
    if (rel === null || rel === '') return null;
    const name = rel.split('/').pop();
    if (!name || PUBLIC(name)) return null;
    return { kind: 'ssh', file: CAP('~/.ssh/' + rel) };
  };
  const tool = String(toolName || '');
  if (/^(Read|Edit|Write|MultiEdit|NotebookRead|NotebookEdit)$/.test(tool)) {
    for (const k of ['file_path', 'notebook_path', 'path']) { const n = judge(underSsh(toolInput[k])); if (n) return n; }
    return null;
  }
  if (tool === 'Glob' || tool === 'Grep') {
    const pattern = typeof toolInput.pattern === 'string' ? toolInput.pattern : null;
    const glob = tool === 'Grep' && typeof toolInput.glob === 'string' ? toolInput.glob : null;
    const base = typeof toolInput.path === 'string' && toolInput.path ? toolInput.path : null;
    const named = tool === 'Glob' ? pattern : glob;
    if (base !== null) {
      const rel = underSsh(base);
      if (rel === null) return null;
      if (rel !== '') return judge(rel);
      // the folder itself: judged by what its pattern names (none ⇒ every file: «*»)
      return judge(named || '*');
    }
    return named ? judge(underSsh(named)) : null;
  }
  if (tool === 'Bash') {
    const cmd = typeof toolInput.command === 'string' ? toolInput.command : '';
    if (!cmd.includes('.ssh')) return null;
    const words = cmd.split(/[\s;|&<>()`]+/).filter(Boolean);
    const first = (words[0] || '').replace(/^.*\//, '');
    if (/^(ssh|scp|sftp|rsync|git)$/.test(first)) return null;
    for (const w of words) {
      const i = w.search(/(~|\$HOME|\$\{HOME\}|\/)[^\s]*\.ssh\//);
      if (i < 0) continue;
      const n = judge(underSsh(w.slice(i).replace(/^=/, '')));
      if (n) return n;
    }
    return null;
  }
  return null;
}

module.exports = { sshKeyNoticeOf };

return module.exports; })();
async function preTool(input, api, token) {
  try {
    if (process.env.VIBESPACE_SKIP_AGENT_HOOKS) return process.exit(0);
    const n = __sshNotice.sshKeyNoticeOf(input.tool_name, input.tool_input, process.env.HOME || '', input.cwd);
    if (!n) return process.exit(0);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 3000);
    const r = await fetch(api + '/api/agent/sign-in-notice', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ tool: String(input.tool_name || ''), kind: n.kind, file: n.file }), signal: ctl.signal });
    clearTimeout(timer);
    if (!r.ok) return process.exit(0);
    const d = await r.json();
    if (d && d.decision === 'deny' && typeof d.reason === 'string') {
      process.stdout.on('error', () => { });
      await new Promise((resolve) => process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: d.reason } }), () => resolve()));
    }
  } catch { }
  process.exit(0);
}
async function run(input) {
  if (ran) return;
  ran = true;
  try {
    const event = input.hook_event_name;
    const api = process.env.VIBESPACE_API;
    const token = process.env.VIBESPACE_SESSION_TOKEN;
    if (!api || !token) return process.exit(0);
    if (event === 'PreToolUse') return preTool(input, api, token);   // B-1bdf unit 1: the sign-in notice (below)
    let path;
    if (event === 'SessionStart') {
      // Which Task Group(s) this session belongs to is resolved SERVER-SIDE from
      // the token (live-derived — explicit tag / auto-include folder / spawned-
      // into group), so the hook passes no id. With groups it returns their
      // shared context; with none, the baseline VibeSpace tools intro (so every
      // session still learns to report its status).
      path = '/api/agent/task-context';
    } else if (event === 'UserPromptSubmit') {
      path = '/api/agent/prompt-context';
    } else if (event === 'Stop') {
      // Bookkeeping nudge with teeth: the SERVER decides (status freshness +
      // 30min cooldown) whether the agent must update its board before this
      // stop sticks. stop_hook_active = we already nudged — never loop.
      if (input.stop_hook_active) return process.exit(0);
      const c2 = new AbortController();
      const t2 = setTimeout(() => c2.abort(), 2500);
      const r = await fetch(api + '/api/agent/stop-check', { headers: { Authorization: 'Bearer ' + token }, signal: c2.signal });
      clearTimeout(t2);
      if (r.ok) {
        const d = await r.json();
        if (d && d.block && d.reason) process.stdout.write(JSON.stringify({ decision: 'block', reason: d.reason }));
      }
      return process.exit(0);
    } else {
      return process.exit(0);
    }
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 3000);
    // The hook NAMES its event (channel-jump verify r7): a harness that runs this hook and drops its answer (the codex
    // app-server) gets an empty one and nothing is drained or consumed for it — the wrapper's own call is its delivery.
    // It says it will CONFIRM (lane report-mark-on-ack) and when it asked (the hub's journal names an answer it was too late for).
    let res;
    try { res = await fetch(api + path, { headers: { Authorization: 'Bearer ' + token, 'X-VibeSpace-Hook-Event': event, 'X-VibeSpace-Confirm': '1', 'X-VibeSpace-Hook-Sent': String(Date.now()) }, signal: ctl.signal }); }
    catch (e) { say(ctl.signal.aborted ? 'the hub did not answer within 3 s' : 'the hub is unreachable (' + ((e && e.cause && e.cause.code) || (e && e.message) || e) + ')'); return process.exit(0); }
    clearTimeout(timer);
    if (!res.ok) say('the hub answered HTTP ' + res.status);
    if (res.ok) {
      const data = await res.json();
      if (data && data.context) {
        // BOTH harnesses read the NESTED hookSpecificOutput.additionalContext
        // (verified against the Claude 2.1.201 binary — it suggests "Did you
        // mean hookSpecificOutput" — and the Codex *HookSpecificOutputWire
        // JSON schema). Emit ONLY that: Codex's output schema is strict
        // (additionalProperties:false), so an extra top-level additionalContext
        // key makes Codex reject the whole object and inject nothing.
        // a stdout the CLI closed is an answer, never a crash (acceptance r1, law C): the write's error is said below
        process.stdout.on('error', () => { });
        const wrote = await new Promise((resolve) => process.stdout.write(JSON.stringify({
          hookSpecificOutput: { hookEventName: event, additionalContext: data.context },
        }), (e) => resolve(e ? (e.code || 'error') : true)));
        if (wrote !== true) say('its answer could not be written to the CLI (' + wrote + ')');
        else if (typeof data.delivery === 'string') await carried(api, token, data.delivery);
      }
    }
  } catch (e) { say('the hook failed (' + ((e && e.message) || e) + ')'); }
  process.exit(0);
}
/** why this turn has no hub context — stderr only (never the model's context), one line */
function say(why) { try { console.error('vibespace-hook: no hub context this turn — ' + String(why).slice(0, 200)); } catch { } }
/** the answer is written to the CLI: hand its delivery id back. The request is WRITTEN (flushed to the socket)
 *  before this exits — the hub reads a complete request even after the hook is gone; the turn never waits on its answer. */
async function carried(api, token, delivery) {
  try {
    const u = new URL(api + '/api/agent/prompt-context/carried');
    const mod = await import(u.protocol === 'https:' ? 'node:https' : 'node:http');
    const body = JSON.stringify({ delivery });
    await new Promise((resolve) => {
      const done = setTimeout(resolve, 1000);
      const rq = mod.request(u, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) } }, (r) => { r.resume(); r.on('end', () => { clearTimeout(done); resolve(); }); });
      rq.on('error', () => { clearTimeout(done); resolve(); });
      rq.on('finish', () => { clearTimeout(done); setTimeout(resolve, 20); });
      rq.end(body);
    });
  } catch { }
}
process.stdin.setEncoding('utf-8');
process.stdin.on('data', (c) => { buf += c; try { run(JSON.parse(buf)); } catch { } });
process.stdin.on('end', () => { try { run(JSON.parse(buf)); } catch { } if (!ran) process.exit(0); });
setTimeout(() => { say('the hook stopped at its 8 s limit (the CLI did not take its answer)'); process.exit(0); }, 8000); // never hang a session start — and say so (lane report-mark-on-ack r3)
