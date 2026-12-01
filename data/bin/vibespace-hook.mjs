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
// B-1bdf unit 1 (lane bl-windows, 主开发 r6856; the law of r6943, said whole in r7031) — PURE: does a Claude Code tool call put the BYTES of one of its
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
//     leading NAME=value words and the plain wrappers (env, sudo, timeout, nohup, command, exec, nice, time, sshpass) and the shell's
//     own words (if, then, do, !, { …) stepped over, a `cd <folder>` earlier in the line followed (a word reached only through it is
//     judged when it has a key's shape), a shell's `-c` string judged as a line of its own. THE WHOLE LAW (r7031): a key-use command
//     is NOT held when the key is its CREDENTIAL and IS held when the key is its CARGO — the users (ssh, scp, sftp, sshfs, autossh,
//     mosh, rsync, git, ssh-add, ssh-copy-id, ssh-keygen, ansible, ansible-playbook) pass, their cargo judged: an INPUT redirect's file (for
//     every command), scp / rsync SOURCE operands (past their valued options, a remote host:path and the destination — the last of
//     two or more), git add / hash-object paths, an
//     ssh-keygen -i import's file, an ansible module's words (its private-key options are the credential); a folder copied is every
//     file in it. NOT held: a file MANAGED (chmod, chown, chgrp, ls, stat, test, [, [[, rm) or words printed (echo, printf). HELD,
//     act 'name': any other command whose words (its arguments, an output redirect's file, a NAME=value) name a private file under
//     ~/.ssh — the unit's purpose: an unknown form is held, never passed.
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
  const cmd0 = typeof toolInput.command === 'string' ? toolInput.command : '';
  if (!cmd0.includes('.ssh')) return null;

  // ── a line → its simple commands, each a list of words as the shell reads them ──
  const R_IN = '\u0000<', R_OUT = '\u0000>', R_STR = '\u0000<<<';   // a redirect's mark: the word after it is its file (in / out) or its text
  const isRedir = (x) => x === R_IN || x === R_OUT || x === R_STR;
  const commandsOf = (cmd) => {
    const cmds = [];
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
        endWord();
        let j = i;
        while (cmd[j + 1] === '<' || cmd[j + 1] === '>' || cmd[j + 1] === '&' || cmd[j + 1] === '|') j++;
        words.push(cmd.slice(i, j + 1).startsWith('<<<') ? R_STR : c === '<' ? R_IN : R_OUT);
        i = j;
        continue;
      }
      if (c === ' ' || c === '\t' || c === '\r') { endWord(); continue; }
      if (c === '#' && w === null) { const j = cmd.indexOf('\n', i); if (j < 0) break; i = j - 1; continue; }   // a comment to the line's end
      w = (w || '') + c;
    }
    endCmd();
    return cmds;
  };

  // ── each simple command by itself ──
  const ASSIGN = /^[A-Za-z_][A-Za-z0-9_]*=/;
  const KEYWORDS = new Set(['!', '{', '}', 'if', 'then', 'else', 'elif', 'fi', 'do', 'done', 'while', 'until', 'for', 'in', 'case', 'esac', 'select']);
  // a key's USERS: the key is their CREDENTIAL — passed; what they CARRY is judged (cargoOf)
  const USES = /^(ssh|scp|sftp|sshfs|autossh|mosh|rsync|git|ssh-add|ssh-copy-id|ssh-keygen|ansible|ansible-playbook)$/;
  const MANAGES = /^(chmod|chown|chgrp|ls|stat|test|\[|\[\[|rm)$/;   // the file MANAGED: its mode, its owner, a listing, a test, its removal
  const WORDS_ONLY = /^(echo|printf)$/;   // their arguments are text they print, never a file they read
  const SHELLS = /^(sh|bash|zsh|dash)$/;
  // the options of the cargo carriers that TAKE A VALUE — that value is the credential's or the transport's (the identity, the config,
  // an option string, the remote shell, the port and their kin), never cargo
  const VALUED = {
    scp: { short: 'cDFiJloPSX', long: null },
    sftp: { short: 'BbcDFiJloPRSsX', long: null },
    rsync: { short: 'efBTM', long: /^--(rsh|rsync-path|exclude|include|filter|files-from|exclude-from|include-from|password-file|log-file|temp-dir|partial-dir|backup-dir|compare-dest|copy-dest|link-dest|port|chmod|chown|suffix|timeout|bwlimit|out-format|info|debug|block-size|max-size|min-size|remote-option|sockopts|iconv|usermap|groupmap)$/ },
    ansible: { short: '', long: /^--(private-key|key-file)$/ },
    'ansible-playbook': { short: '', long: /^--(private-key|key-file)$/ },
  };
  const KEYNAME = /^(id_[\w.-]+|[\w.-]+_(rsa|dsa|ecdsa|ed25519|key)|[\w.-]+\.(pem|key))$/;   // a key's usual names (a word reached only through a cd)
  const baseName = (x) => String(x || '').replace(/^.*\//, '');
  /** the index of the command's own word: past assignments, redirects, the shell's own words and the plain wrappers */
  const commandAt = (ws) => {
    let i = 0;
    for (;;) {
      for (;;) {
        if (i < ws.length && isRedir(ws[i])) { i += 2; continue; }
        if (i < ws.length && (ASSIGN.test(ws[i]) || KEYWORDS.has(ws[i]))) { i++; continue; }
        break;
      }
      const b = baseName(ws[i]);
      if (b === 'env') { i++; while (i < ws.length && (ws[i].startsWith('-') || ASSIGN.test(ws[i]))) { const o = ws[i++]; if (o === '--') break; if (/^-[uCS]$/.test(o)) i++; } continue; }
      if (b === 'sudo') { i++; while (i < ws.length && ws[i].startsWith('-')) { const o = ws[i++]; if (o === '--') break; if (/^-[ugCDhpRrTUt]$/.test(o)) i++; } continue; }
      if (b === 'timeout') { i++; while (i < ws.length && ws[i].startsWith('-')) { const o = ws[i++]; if (o === '--') break; if (/^-[sk]$/.test(o)) i++; } i++; continue; }   // then its duration
      if (b === 'nice') { i++; while (i < ws.length && ws[i].startsWith('-')) { const o = ws[i++]; if (o === '--') break; if (o === '-n') i++; } continue; }
      if (b === 'sshpass') { i++; while (i < ws.length && ws[i].startsWith('-')) { const o = ws[i++]; if (o === '--') break; if (/^-[pfdP]$/.test(o)) i++; } continue; }   // its password road is its own
      if (b === 'command') { i++; while (i < ws.length && /^-[pvV]+$/.test(ws[i])) i++; continue; }
      if (b === 'nohup' || b === 'exec' || b === 'time') { i++; while (i < ws.length && /^-/.test(ws[i])) { const o = ws[i++]; if (o === '--') break; } continue; }
      return i;
    }
  };
  /** a word → the path part it names (`--file=~/.ssh/k`, `src=~/.ssh/k dest=/tmp` → the part after the last = or : before it, to its blank) */
  const pathOfWord = (x) => {
    const at = x.indexOf('.ssh/');
    if (at < 0) return x;
    const cut = Math.max(x.lastIndexOf('=', at), x.lastIndexOf(':', at));
    if (cut < 0) return x;
    const p = x.slice(cut + 1), sp = p.search(/\s/);
    return sp >= 0 ? p.slice(0, sp) : p;
  };
  /** one word → the notice (act name), or null. `folderIsAll`: the folder itself counts as every file in it (a copy of the folder) */
  const judgeWord = (x, base, folderIsAll) => {
    if (typeof x !== 'string' || !x || x.length > WORD_MAX) return null;
    const p = pathOfWord(x);
    // «.» and «./» in the keys folder (or inside it) are that folder, for a cargo carrier (r7074 (2): cd ~/.ssh && scp -r . box:)
    const dot = folderIsAll && /^\.\/?$/.test(p) && typeof base === 'string' && base.includes('.ssh');
    if (!dot && !p.includes('.ssh') && !KEYNAME.test(baseName(p))) return null;   // reached only through a cd into ~/.ssh: a key-shaped name only
    const rel = underSsh(p, base);
    if (rel === '' && folderIsAll) return judge('*', 'name');
    return judge(rel, 'name');
  };
  /** a key USER's cargo — what it would copy, add or print — judged; the credential forms pass */
  const cargoOf = (name, args, here) => {
    if (name === 'ssh-keygen') {
      // an IMPORT (-i) prints the private key it reads: its file (the -f value) is cargo; every other form uses or makes a key
      let imp = false;
      for (let k = 0; k < args.length; k++) { const x = args[k]; if (isRedir(x)) { k++; continue; } if (/^-[CftNPbEmnOZaIVzDsrRFwY]$/.test(x)) { k++; continue; } if (/^-[A-Za-z]+$/.test(x) && x.includes('i')) imp = true; }
      if (!imp) return null;
      for (const x of args) { if (isRedir(x) || x.startsWith('-')) continue; const n = judgeWord(x, here, true); if (n) return n; }
      return null;
    }
    if (name === 'git') {
      // past git's own options (-C <path>, -c <name=value>, --git-dir=…): add and hash-object CARRY their path operands into a repository
      let k = 0, base = here;
      while (k < args.length && args[k].startsWith('-')) { const o = args[k++]; if (o === '-C' && k < args.length) { const a = absOf(args[k++], base); if (a) base = a; } else if (/^(-c|--git-dir|--work-tree|--namespace|--config-env|--super-prefix)$/.test(o) && k < args.length) k++; }   // their spaced values too (r7074 (3))
      const sub = args[k];
      if (sub !== 'add' && sub !== 'hash-object') return null;
      for (let j = k + 1; j < args.length; j++) { const x = args[j]; if (isRedir(x)) { j++; continue; } if (sub === 'hash-object' && x === '-t') { j++; continue; } if (x === '--') continue; if (x.startsWith('-')) continue; const n = judgeWord(x, base, true); if (n) return n; }
      return null;
    }
    const V = VALUED[name];
    if (!V) return null;   // ssh, sshfs, autossh, ssh-add, ssh-copy-id: the key is the credential (their stdin is judged with every command's)
    const ansible = name.startsWith('ansible');
    const ops = [];   // the command's operands, in order
    let rest = false;   // past a «--»: every word an operand
    for (let k = 0; k < args.length; k++) {
      const x = args[k];
      if (isRedir(x)) { k++; continue; }
      if (!rest && x === '--') { rest = true; continue; }
      if (!rest && x.startsWith('--')) { if (V.long && V.long.test(x)) k++; continue; }   // a long option; its spaced value when it takes one
      if (!rest && /^-[A-Za-z0-9]+$/.test(x)) {
        // a short option or a CLUSTER of them: the first letter that takes a value takes the rest of the word, or the next word when
        // it is the cluster's last (`scp -ri KEY …` — the identity, never cargo: r7074 (4))
        const L = x.slice(1), at = [...L].findIndex((ch) => V.short.includes(ch));
        if (at === L.length - 1) k++;
        continue;
      }
      if (!rest && x.startsWith('-')) continue;
      if (ansible && /(private[_-]?key|key[_-]?file)[\w-]*=/i.test(x)) continue;   // a key handed as the play's credential
      ops.push(x);
    }
    // a copy's DESTINATION is not cargo (r7074 (1)): with two operands or more the last is where the copy lands (a fetch INTO the keys
    // folder passes); a lone operand is judged. An ansible play has no destination of its own.
    const cargo = !ansible && ops.length >= 2 ? ops.slice(0, -1) : ops;
    for (const x of cargo) {
      if (!ansible && /^[^/]*:/.test(x)) continue;   // host:path — a file of the remote machine, not this one's
      const n = judgeWord(x, here, true);
      if (n) return n;
    }
    return null;
  };
  const judgeLine = (cmd, here0, depth) => {
    let here = here0;
    for (const ws of commandsOf(cmd)) {
      // an INPUT redirect's file is read by the shell into the command — judged for every command (a use's stdin, a loop's < key, $(< key))
      for (let k = 0; k + 1 < ws.length; k++) if (ws[k] === R_IN) { const n = judgeWord(ws[k + 1], here, false); if (n) return n; }
      const at = commandAt(ws);
      if (at >= ws.length) continue;   // assignments or a redirect alone: nothing else is read
      const name = baseName(ws[at]), args = ws.slice(at + 1);
      if (name === 'cd') { const to = args.find((x) => !isRedir(x) && !x.startsWith('-')); const abs = to ? absOf(to, here) : ''; if (abs) here = abs; else if (!to) here = H; continue; }
      if (SHELLS.test(name)) {
        // `bash -c '…'`: its command string is a line of its own, judged by the same law
        const ci = args.findIndex((x) => /^-[a-z]*c[a-z]*$/.test(x));
        if (ci >= 0 && ci + 1 < args.length) { if (depth < 3) { const n = judgeLine(args[ci + 1], here, depth + 1); if (n) return n; } continue; }
      }
      if (WORDS_ONLY.test(name) || MANAGES.test(name)) continue;
      if (USES.test(name)) { const n = cargoOf(name, args, here); if (n) return n; continue; }
      // any other command: every word that names a private file is held (an unknown form is held, never passed)
      for (let k = 0; k < ws.length; k++) {
        const x = ws[k], prev = k > 0 ? ws[k - 1] : null;
        if (isRedir(x) || prev === R_IN || prev === R_STR) continue;   // an input's file is judged above; a here-string's text is data
        if (k < at && prev !== R_OUT && !ASSIGN.test(x)) continue;   // before the command: only a NAME=value's value and a redirect's file
        if (k === at && !x.includes('/')) continue;   // the command's own name (a path to a key run as a program still counts)
        const word = ASSIGN.test(x) && prev !== R_OUT ? x.slice(x.indexOf('=') + 1) : x;
        if (!word || /^\d+$/.test(word)) continue;
        if (word.startsWith('-') && !(word.includes('.ssh/') && (word.includes('=') || word.includes(':')))) continue;   // an option, unless it hands a path
        const n = judgeWord(word, here, false);
        if (n) return n;
      }
    }
    return null;
  };
  return judgeLine(cmd0, typeof cwd === 'string' && cwd.startsWith('/') ? cwd : null, 0);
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
