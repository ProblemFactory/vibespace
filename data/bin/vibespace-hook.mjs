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
// B-1bdf unit 1 (lane bl-windows, 主开发 r6856; the law of r6943) — PURE: does a Claude Code tool call put the BYTES of one of its
// user's SSH private keys (a file under ~/.ssh that is not one of the public files) into the conversation, or copy them? The ONE
// matcher, run INSIDE the PreToolUse hook (the hook generator embeds this FILE's text: src/server/agent-tool-generators.js), so the
// hub receives a kind, a path word and an act only — never the command's text, never a byte. It opens nothing: no fs, no require —
// the call's own words are all it reads.
// THE OWNER's FRAME: this notices an ACCIDENT in the tool call's own words; what the words do not name (a script's own reads,
// $VAR, $(…) whose words are not in the line, a key named relative to a folder entered outside the line) is not seen and not claimed.
//
// sshKeyNoticeOf(toolName, toolInput, home, cwd?) → null | { kind: 'ssh', file: '~/.ssh/<rest>', act: 'read' | 'name' }
//   act 'read' — the tool puts the file's bytes into the conversation (the hub can say «reads»); act 'name' — a command NAMES
//   the file and VibeSpace cannot tell whether it reads it (the hub says «names»).
//   - Read / NotebookRead / Edit / MultiEdit / NotebookEdit (file_path, notebook_path, path): 'read' (Edit shows the lines back)
//   - Grep in its CONTENT mode (output_mode 'content'): 'read'. Its default lists file names, «count» counts: nothing held.
//   - Write, Glob and every other tool: nothing held — Write puts the agent's OWN bytes (an existing file needs a Read first, which
//     is held), Glob answers names.
//   - Bash: EACH SIMPLE COMMAND of the line is judged by itself — cut at the shell's separators (; & && | || a newline, ( ) $( ) and
//     backticks, even inside double quotes), quotes and escapes read as the shell reads them, a heredoc's body skipped (it is data),
//     leading NAME=value words and the plain wrappers (env, sudo, timeout, nohup, command, exec, nice, time) and the shell's own
//     words (if, then, do, !, { …) stepped over, a `cd <folder>` earlier in the line followed for the relative words after it.
//     NOT held: a command that USES a key (ssh, scp, sftp, sshfs, autossh, rsync, git, ssh-add, ssh-copy-id, ssh-keygen — but
//     ssh-keygen -i, an import that prints a private key, is not a use) or only MANAGES the file (chmod, chown, chgrp, ls, stat,
//     test, [, [[). HELD, act 'name': any other command whose words (its arguments, a redirect's file, a NAME=value) name a
//     private file under ~/.ssh — the unit's purpose: an unknown form is held, never passed.
//   - never held: the public files (*.pub, known_hosts*, config, authorized_keys*), the folder itself with no file named, any
//     other folder, a project's own .ssh (not under the home); a word over 4096 characters is not read (its cost bounded).
function sshKeyNoticeOf(toolName, toolInput, home, cwd) {
  const H = typeof home === 'string' && home.startsWith('/') ? home.replace(/\/+$/, '') : null;
  if (!H || !toolInput || typeof toolInput !== 'object') return null;
  const WORD_MAX = 4096;
  const PUBLIC = (name) => /\.pub$/.test(name) || /^known_hosts/.test(name) || name === 'config' || /^authorized_keys/.test(name);
  const CAP = (s) => (s.length > 140 ? s.slice(0, 139) + '…' : s);
  const ROOT = H + '/.ssh';
  /** a path word → the absolute, normalized path ('' when the word is no path) */
  const absOf = (word, base) => {
    if (typeof word !== 'string' || !word || word.length > WORD_MAX) return '';
    let w = word.trim().replace(/^['"]+|['"]+$/g, '');
    if (w.startsWith('~/')) w = H + w.slice(1);
    else if (w === '~') w = H;
    else if (w.startsWith('$HOME/') || w === '$HOME') w = H + w.slice(5);
    else if (w.startsWith('${HOME}/') || w === '${HOME}') w = H + w.slice(7);
    else if (!w.startsWith('/')) { if (typeof base !== 'string' || !base.startsWith('/')) return ''; w = base.replace(/\/+$/, '') + '/' + w; }
    const parts = [];
    for (const p of w.split('/')) { if (!p || p === '.') continue; if (p === '..') parts.pop(); else parts.push(p); }
    return '/' + parts.join('/');
  };
  /** a path word → its part under <home>/.ssh/ ('' = the folder itself), or null when it is not there */
  const underSsh = (word, base) => {
    if (typeof word !== 'string' || !word || word.length > WORD_MAX) return null;
    if (!word.includes('.ssh') && !(typeof base === 'string' && base.includes('.ssh'))) return null;   // the folder's name first: the cheap test
    const norm = absOf(word, base);
    if (!norm) return null;
    if (norm === ROOT) return '';
    return norm.startsWith(ROOT + '/') ? norm.slice(ROOT.length + 1) : null;
  };
  // a part under ~/.ssh → the notice, or null when it names only a public file or no file
  const judge = (rel, act) => {
    if (rel === null || rel === undefined || rel === '') return null;
    const name = rel.split('/').pop();
    if (!name || PUBLIC(name)) return null;
    return { kind: 'ssh', file: CAP('~/.ssh/' + rel), act };
  };
  const tool = String(toolName || '');
  if (/^(Read|NotebookRead|Edit|MultiEdit|NotebookEdit)$/.test(tool)) {
    for (const k of ['file_path', 'notebook_path', 'path']) { const n = judge(underSsh(toolInput[k], cwd), 'read'); if (n) return n; }
    return null;
  }
  if (tool === 'Grep') {
    if (toolInput.output_mode !== 'content') return null;   // its default lists file names; «count» counts — no byte of a file
    const glob = typeof toolInput.glob === 'string' ? toolInput.glob : null;
    const base = typeof toolInput.path === 'string' && toolInput.path ? toolInput.path : null;
    if (base !== null) {
      const rel = underSsh(base, cwd);
      if (rel === null) return null;
      if (rel !== '') return judge(rel, 'read');
      return judge(glob || '*', 'read');   // the folder itself: judged by what its glob names (none ⇒ every file: «*»)
    }
    return glob ? judge(underSsh(glob, cwd), 'read') : null;
  }
  if (tool !== 'Bash') return null;   // Write (its own bytes), Glob (names), every other tool
  const cmd = typeof toolInput.command === 'string' ? toolInput.command : '';
  if (!cmd.includes('.ssh')) return null;

  // ── the line → its simple commands, each a list of words as the shell reads them ──
  const REDIR = '\u0000>';   // a redirect's mark: the word after it is the redirect's file
  const cmds = [];
  {
    let words = [], w = null, dq = false;
    const stack = [];        // the open $( … ) / ( … ) / ` … ` — '"' or '"`' when opened inside double quotes
    const heredocs = [];     // the delimiters of the heredocs opened on this line, in order
    const endWord = () => { if (w !== null) words.push(w); w = null; };
    const endCmd = () => { endWord(); if (words.length) cmds.push(words); words = []; };
    const n = cmd.length;
    for (let i = 0; i < n; i++) {
      const c = cmd[i], d = cmd[i + 1];
      if (dq) {
        if (c === '"') { dq = false; continue; }
        if (c === '\\' && (d === '"' || d === '\\' || d === '$' || d === '`')) { w = (w || '') + d; i++; continue; }
        if (c === '$' && d === '(') { endCmd(); stack.push('"'); dq = false; i++; continue; }
        if (c === '`') { endCmd(); stack.push('"`'); dq = false; continue; }
        w = (w || '') + c; continue;
      }
      if (c === "'") { const j = cmd.indexOf("'", i + 1); const e = j < 0 ? n : j; w = (w || '') + cmd.slice(i + 1, e); i = e; continue; }
      if (c === '"') { dq = true; if (w === null) w = ''; continue; }
      if (c === '\\') { if (d === '\n') { i++; continue; } if (d !== undefined) { w = (w || '') + d; i++; } continue; }
      if (c === '$' && d === '(') { endCmd(); stack.push('('); i++; continue; }
      if (c === '`') { endCmd(); const top = stack[stack.length - 1]; if (top === '`' || top === '"`') { stack.pop(); if (top === '"`') { dq = true; w = ''; } } else stack.push('`'); continue; }
      if (c === '(') { endCmd(); stack.push('('); continue; }
      if (c === ')') { endCmd(); const top = stack.pop(); if (top === '"') { dq = true; w = ''; } continue; }
      if (c === '\n') {
        endCmd();
        // a heredoc's body is DATA (a config written with its IdentityFile line, a script's text): skipped to its delimiter
        while (heredocs.length) {
          const h = heredocs.shift();
          let at = i + 1;
          for (;;) {
            if (at >= n) { i = n; break; }
            const e = cmd.indexOf('\n', at), end = e < 0 ? n : e;
            const line = cmd.slice(at, end);
            if ((h.dash ? line.replace(/^\t+/, '') : line) === h.word) { i = end; break; }
            at = end + 1;
          }
        }
        continue;
      }
      if (c === ';' || c === '&' || c === '|') { endCmd(); continue; }
      if (c === '<' && d === '<' && cmd[i + 2] !== '<') {
        // a heredoc: its delimiter word (quotes taken off), its body skipped at the line's end
        endWord();
        let j = i + 2, dash = false;
        if (cmd[j] === '-') { dash = true; j++; }
        while (cmd[j] === ' ' || cmd[j] === '\t') j++;
        let word = '';
        while (j < n && !/[\s;&|<>()]/.test(cmd[j])) { if (cmd[j] !== "'" && cmd[j] !== '"' && cmd[j] !== '\\') word += cmd[j]; j++; }
        if (word) heredocs.push({ word, dash });
        i = j - 1;
        continue;
      }
      if (c === '<' || c === '>') {
        if (w !== null && /^\d+$/.test(w)) w = null;   // `2>` — the fd's number is no word
        endWord(); words.push(REDIR);
        while (cmd[i + 1] === '<' || cmd[i + 1] === '>' || cmd[i + 1] === '&' || cmd[i + 1] === '|') i++;
        continue;
      }
      if (c === ' ' || c === '\t' || c === '\r') { endWord(); continue; }
      if (c === '#' && w === null) { const j = cmd.indexOf('\n', i); if (j < 0) break; i = j - 1; continue; }   // a comment to the line's end
      w = (w || '') + c;
    }
    endCmd();
  }

  // ── each simple command by itself ──
  const ASSIGN = /^[A-Za-z_][A-Za-z0-9_]*=/;
  const KEYWORDS = new Set(['!', '{', '}', 'if', 'then', 'else', 'elif', 'fi', 'do', 'done', 'while', 'until', 'for', 'in', 'case', 'esac', 'select']);
  const USES = /^(ssh|scp|sftp|sshfs|autossh|rsync|git|ssh-add|ssh-copy-id|ssh-keygen)$/;
  const MANAGES = /^(chmod|chown|chgrp|ls|stat|test|\[|\[\[)$/;
  const baseName = (x) => String(x || '').replace(/^.*\//, '');
  /** the index of the command's own word: past assignments, redirects, the shell's own words and the plain wrappers */
  const commandAt = (ws) => {
    let i = 0;
    for (;;) {
      for (;;) {
        if (i < ws.length && ws[i] === REDIR) { i += 2; continue; }
        if (i < ws.length && (ASSIGN.test(ws[i]) || KEYWORDS.has(ws[i]))) { i++; continue; }
        break;
      }
      const b = baseName(ws[i]);
      if (b === 'env') { i++; while (i < ws.length && (ws[i].startsWith('-') || ASSIGN.test(ws[i]))) { const o = ws[i++]; if (o === '--') break; if (/^-[uCS]$/.test(o)) i++; } continue; }
      if (b === 'sudo') { i++; while (i < ws.length && ws[i].startsWith('-')) { const o = ws[i++]; if (o === '--') break; if (/^-[ugCDhpRrTUt]$/.test(o)) i++; } continue; }
      if (b === 'timeout') { i++; while (i < ws.length && ws[i].startsWith('-')) { const o = ws[i++]; if (o === '--') break; if (/^-[sk]$/.test(o)) i++; } i++; continue; }   // then its duration
      if (b === 'nice') { i++; while (i < ws.length && ws[i].startsWith('-')) { const o = ws[i++]; if (o === '--') break; if (o === '-n') i++; } continue; }
      if (b === 'command') { i++; while (i < ws.length && /^-[pvV]+$/.test(ws[i])) i++; continue; }
      if (b === 'nohup' || b === 'exec' || b === 'time') { i++; while (i < ws.length && /^-/.test(ws[i])) { const o = ws[i++]; if (o === '--') break; } continue; }
      return i;
    }
  };
  /** a word → the path part it names (`--file=~/.ssh/k`, `IdentityFile=~/.ssh/k` → the part after the last = or : before it) */
  const pathOfWord = (x) => {
    const at = x.indexOf('.ssh/');
    if (at < 0) return x;
    const cut = Math.max(x.lastIndexOf('=', at), x.lastIndexOf(':', at));
    return cut >= 0 ? x.slice(cut + 1) : x;
  };
  let here = typeof cwd === 'string' && cwd.startsWith('/') ? cwd : null;
  for (const ws of cmds) {
    const at = commandAt(ws);
    if (at >= ws.length) continue;   // assignments or a redirect alone: no command reads anything
    const name = baseName(ws[at]);
    if (name === 'cd') { const to = ws.slice(at + 1).find((x) => x !== REDIR && !x.startsWith('-')); const abs = to ? absOf(to, here) : ''; if (abs) here = abs; else if (!to) here = H; continue; }
    if (name === 'ssh-keygen' ? !ws.slice(at + 1).some((x) => /^-[A-Za-z]*i/.test(x)) : USES.test(name)) continue;   // a key USED
    if (MANAGES.test(name)) continue;   // the file MANAGED: its mode, its owner, a listing, a test
    for (let k = 0; k < ws.length; k++) {
      const x = ws[k], afterRedir = k > 0 && ws[k - 1] === REDIR;
      if (x === REDIR) continue;
      // before the command's word: only a NAME=value's value and a redirect's file are its words (never a wrapper or its option)
      if (k < at && !afterRedir && !ASSIGN.test(x)) continue;
      if (k === at && !x.includes('/')) continue;   // the command's own name (a path to a key run as a program still counts)
      const word = ASSIGN.test(x) && !afterRedir ? x.slice(x.indexOf('=') + 1) : x;
      if (!word || word.length > WORD_MAX) continue;
      // a word that names no .ssh itself is read only through a `cd` into ~/.ssh earlier in the line: never an option or a number
      if (!word.includes('.ssh') && (word.startsWith('-') || /^\d+$/.test(word))) continue;
      if (word.startsWith('-') && !word.includes('=') && !word.includes(':')) continue;   // `-i~/.ssh/k` names no path the shell expands
      const n = judge(underSsh(pathOfWord(word), here), 'name');
      if (n) return n;
    }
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
    const r = await fetch(api + '/api/agent/sign-in-notice', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ tool: String(input.tool_name || ''), kind: n.kind, file: n.file, act: n.act === 'read' ? 'read' : 'name' }), signal: ctl.signal });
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
