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
