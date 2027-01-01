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
// WHICH PROMPT IT IS ASKED ABOUT (row B-2f5a; 主开发 r19275, r19360). The program hands this hook the words exactly as it was given them: typed, or posted into its inbox by the hub, at rest or in the middle of a turn. Nothing else
// it says names a message that came by its inbox. So the first thing this hook does with its input is one line on stderr with a digest of the words, never the words. The program hands that on to the chat wrapper in the hook's own
// answer, also of a hook that a Stop has ended meanwhile (data/bin/chat-wrapper.js neverChecked says it to the hub). In a chat alone (VIBESPACE_PROMPT_DIGEST,
// set by src/adapters/claude-code.js): a terminal has nobody who listens to it. Measured on claude 2.1.358: the line stands in that answer alone, in no request to the model and in no file of the program's.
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
// B-1bdf unit 2b (lane card-door-in-chat, 主开发 r9286): A WINDOWS HOME — a drive letter (the hook hands USERPROFILE there: homeOf).
//   Every path is read with either separator, its drive's letter and no case: C:\Users\<user>\.ssh\id, C:/Users/<user>/.ssh/id,
//   Git Bash's /c/Users/<user>/.ssh/id, ~ / $HOME / ${HOME} / $USERPROFILE / $env:USERPROFILE (and their braced forms), the Win32
//   namespace's \\?\ and a FileSystem:: provider prefix; a public file and a key's usual name with no case; a command's name with no
//   case and no «.exe». The file tools' file_path arrives with backslashes (the vendor's hooks reference). The Bash tool runs in Git
//   Bash there: its line is read as Bash reads it (a non-quoted backslash is an escape — the path it spells is not the key's).
//   THE PowerShell TOOL (its command in tool_input.command, the vendor's tools reference): the line read by PowerShell's own
//   quoting rules (Microsoft's about_Quoting_Rules, 7.6): '…' verbatim ('' a quote), "…" with the backtick its escape ("" a quote,
//   $( … ) a subexpression whose commands are judged), @'…'@ / @"…"@ here-strings DATA; ; | & && || a newline { } ( ) $( ) @( ) cut
//   commands; a comma separates an array's words; # and <# … #> comments; > >> 2> *> an output's file. Set-Location and its aliases
//   cd, chdir, sl followed like cd; a parameter's value given as -Name:value read; the uses (ssh, scp, git …) pass by the same
//   credential and cargo law. ONE LAW, TWO SHELLS (主开发 r9376): what unit 1 lets through in Bash by its meaning passes in
//   PowerShell by PowerShell's own names for the same acts, each read from Microsoft's page (7.6, quoted in the kb): MANAGED — the
//   path test (Test-Path), the listing (Get-ChildItem, dir, gci, ls), the item (Get-Item, gi), the access list read and written
//   (Get-Acl, Set-Acl), the removal (Remove-Item, del, erase, rd, ri, rm, rmdir) and Windows' permission tool icacls (in Git Bash
//   too, on a Windows home), the properties (Get-ItemProperty, gp); PRINTED as words — Write-Host, Write-Output and its aliases echo,
//   write; WRITTEN as the agent's own words — Set-Content, Add-Content (ac), Out-File (as Bash's echo … > passes). An assignment $name = <a
//   value> holds nothing by itself; a command on its right is judged as that command. EVERY OTHER command whose words name a
//   private key file is held, act 'name' (Get-Content and its aliases gc, type, cat among them).
// B-1bdf U3a (lane card-door-in-chat, 主开发 r9454 / r9458): THE OTHER CREDENTIAL STORES — one law over a table, a row a store, each
//   rule read from its tool's own page (kb «THE STORES»): AWS (~/.aws/credentials and its sso / cli / login caches; config passes),
//   Google Cloud (application_default_credentials.json, wherever it lies), Azure (~/.azure's MSAL token cache), Kubernetes (the WHOLE
//   ~/.kube/config — config and credential in one; kubectl's own non-raw view passes), the registries (~/.docker/config.json, the
//   containers auth.json). A store's own variable stands for its default place. Its tool USING it passes (kubectl --kubeconfig, docker
//   --config, podman --authfile; any other command of the tool). Its PRINTING commands (aws configure get <a secret field> /
//   export-credentials, gcloud … print-access-token, az account get-access-token, kubectl config view --raw or a user's credential field,
//   gh auth token / auth status --show-token) are held, act 'print', ONLY when their output IS the call's output: captured by the words
//   (a substitution, an assignment, a pipe, a redirect to a file) they pass (r9458 (1): the law is where the output goes). A search's
//   PATTERN is text, never a file (grep / rg / Select-String): its FILE operands stay judged.
// B-1bdf U3b (主开发 r9458, the rest of the table): ~/.netrc (_netrc too on Windows; NETRC), git's credential store (~/.git-credentials,
//   ~/.config/git/credentials), the user's ~/.npmrc (config and token in one file: its whole read), ~/.pypirc, GnuPG's private keys
//   (~/.gnupg/private-keys-v1.d, secring.gpg; GNUPGHOME), Cargo's credentials ($CARGO_HOME/credentials.toml, credentials), Terraform's
//   credentials.tfrc.json and its CLI configuration file (.terraformrc, terraform.rc). Their tools' own options pass as use (curl
//   --netrc-file, npm --userconfig, twine --config-file); git credential fill and gpg --export-secret-keys / -subkeys PRINT (the same law).
// r9522 (e): THE TRIGGERS — the only words the matcher can hold on (its quick tests are built from them); the descriptor's gate lists
// exactly these (src/harnesses/claude.js prefilter — a leg holds the two equal)
const PATH_TRIGGERS = Object.freeze(['.ssh', '.aws', 'AWS_SHARED_CREDENTIALS_FILE', 'AWS_LOGIN_CACHE_DIRECTORY', 'application_default_credentials', 'CLOUDSDK_CONFIG', '.azure', 'msal_token_cache', 'AZURE_CONFIG_DIR', '.kube', 'KUBECONFIG', '.docker', 'DOCKER_CONFIG', 'auth.json', 'REGISTRY_AUTH_FILE', '.netrc', '_netrc', 'NETRC', '.git-credentials', 'git credentials', 'credentials.tfrc', '.npmrc', 'NPM_CONFIG_USERCONFIG', 'npm_config_userconfig', 'TF_CLI_CONFIG_FILE', '.pypirc', '.gnupg', 'GNUPGHOME', '.cargo', 'CARGO_HOME', '.terraformrc', 'terraform.rc']);
const PRINT_TRIGGERS = Object.freeze(['print-access-token', 'get-access-token', 'export-credentials', 'aws_secret_access_key', 'aws_access_key_id', 'aws_session_token', '--raw', 'auth token', '--show-token', 'credential fill', 'credential-store', '--export-secret']);
function sshKeyNoticeOf(toolName, toolInput, home, cwd) {
  const WIN = typeof home === 'string' && /^[A-Za-z]:[\\/]/.test(home);   // unit 2b: a Windows home (a drive letter)
  const tool = String(toolName || '');
  const PS = tool === 'PowerShell';   // unit 2b: PowerShell's own line; a path there takes either separator on every platform
  const lc = (x) => (WIN ? String(x).toLowerCase() : String(x));   // a Windows path compares with no case
  const SEP = WIN || PS ? /\.ssh[\\/]/i : null;   // «.ssh» then a separator
  const H = WIN ? (() => { const d = home.replace(/\\/g, '/').replace(/\/+$/, ''); return d[0].toLowerCase() + d.slice(1); })()
    : typeof home === 'string' && home.startsWith('/') ? home.replace(/\/+$/, '') : null;
  if (!H || !toolInput || typeof toolInput !== 'object') return null;
  const WORD_MAX = 4096;
  const PUBLIC = (name) => /\.pub$/.test(name) || /^known_hosts/.test(name) || name === 'config' || /^authorized_keys/.test(name);
  const CAP = (s) => (s.length > 140 ? s.slice(0, 139) + '…' : s);
  // U3a: each store's own variable → its default place under the home (AWS CLI, Google Cloud CLI, Azure CLI, kubectl, Docker, podman)
  // r9522 (3): a store's own variable SET (NAME=… before a command, export NAME=…, PowerShell $env:NAME = …) is its tool USING its
  // file — never a read; GOOGLE_APPLICATION_CREDENTIALS is Google Cloud's («provide the location of a credential JSON file»)
  const STORE_VARS = new Set(['AWS_SHARED_CREDENTIALS_FILE', 'AWS_CONFIG_FILE', 'AWS_LOGIN_CACHE_DIRECTORY', 'CLOUDSDK_CONFIG', 'AZURE_CONFIG_DIR', 'KUBECONFIG', 'DOCKER_CONFIG', 'REGISTRY_AUTH_FILE', 'GOOGLE_APPLICATION_CREDENTIALS', 'NETRC', 'GNUPGHOME', 'CARGO_HOME', 'NPM_CONFIG_USERCONFIG', 'npm_config_userconfig', 'TF_CLI_CONFIG_FILE']);   // U3b: curl's, GnuPG's, Cargo's; r9751 (4): npm's («npm_config_userconfig», «$NPM_CONFIG_USERCONFIG»), Terraform's («TF_CLI_CONFIG_FILE»)
  const VARS = { AWS_SHARED_CREDENTIALS_FILE: '.aws/credentials', AWS_CONFIG_FILE: '.aws/config', AWS_LOGIN_CACHE_DIRECTORY: '.aws/login/cache', CLOUDSDK_CONFIG: '.config/gcloud', AZURE_CONFIG_DIR: '.azure', KUBECONFIG: '.kube/config', DOCKER_CONFIG: '.docker', REGISTRY_AUTH_FILE: '.config/containers/auth.json', XDG_CONFIG_HOME: '.config', NETRC: '.netrc', GNUPGHOME: '.gnupg', CARGO_HOME: '.cargo', NPM_CONFIG_USERCONFIG: '.npmrc', npm_config_userconfig: '.npmrc', TF_CLI_CONFIG_FILE: '.terraformrc' };
  // ── U3a (主开发 r9454 / r9458): THE STORES — a row a store, each rule read from its tool's own page (kb «THE STORES»).
  //    dirs: folders under the home, their part judged by `priv`; names: a file's own name, judged wherever it lies (a variable moves
  //    its folder); tail: the end of a path, wherever it lies; files (U3b): a file at that place under the home ──
  const STORES = [
    { kind: 'ssh', dirs: ['.ssh'], priv: (rel, name) => !PUBLIC(name) },
    // AWS CLI: «credentials» holds the keys; «config» the «less sensitive» settings; the sso / cli / login caches hold tokens
    { kind: 'aws', dirs: ['.aws'], priv: (rel) => rel === 'credentials' || /^(sso|cli|login)\/cache\/./.test(rel) },
    // Google Cloud CLI: the one credential file its pages name (application default credentials, «a plaintext JSON file»)
    { kind: 'gcloud', names: ['application_default_credentials.json'] },
    // Azure CLI: the MSAL token cache (plaintext on Linux and macOS) and the legacy token file (accessTokens.json: no case)
    { kind: 'azure', dirs: ['.azure'], priv: (rel) => /^(msal_token_cache\.(json|bin)|accesstokens?\.json)$/i.test(rel), names: ['msal_token_cache.json', 'msal_token_cache.bin'] },
    // Kubernetes: the kubeconfig is config AND credential in one file — its whole read is held; kubectl's own view is not
    { kind: 'kube', dirs: ['.kube'], priv: (rel) => rel === 'config' },
    // registries: Docker's config.json («auths» unless a credential store keeps them); the containers auth.json (podman)
    { kind: 'registry', dirs: ['.docker', '.config/containers'], priv: (rel, name, dir) => (dir === '.docker' ? rel === 'config.json' : rel === 'auth.json'), tail: ['containers/auth.json'] },
    // ── U3b, the rest of the table (主开发 r9458), each from its tool's page ──
    // curl 8.24.0: «the .netrc file in the user's home directory» for «login name and password»; «On Windows two filenames in the home
    // directory are checked: .netrc and _netrc»; NETRC names the file. A .netrc is a credential wherever it lies
    { kind: 'netrc', names: WIN ? ['.netrc', '_netrc'] : ['.netrc'] },
    // git's credential store 2.43.0: «store your passwords unencrypted on disk» — «~/.git-credentials» then «$XDG_CONFIG_HOME/git/credentials»
    { kind: 'git', names: ['.git-credentials'], files: ['.config/git/credentials'] },
    // npm 11.21.3: the per-user «$HOME/.npmrc» holds a registry's «_authToken» — config and token in one file, its whole read held; a
    // project's own .npmrc is not the user's
    { kind: 'npm', files: ['.npmrc'] },
    // twine 7.0.0 / packaging.python.org: «$HOME/.pypirc» — «this stores your password in plain text»
    { kind: 'pypi', names: ['.pypirc'] },
    // GnuPG 2.5.23: «private-keys-v1.d: This is the directory where gpg-agent stores the private keys»; «secring.gpg: The legacy secret
    // keyring»; the rest of ~/.gnupg (public keys, trust, options) passes
    { kind: 'gpg', dirs: ['.gnupg'], priv: (rel) => /^private-keys-v1\.d(?:\/.|$)/.test(rel) || rel === 'secring.gpg' },
    // Cargo: «$CARGO_HOME/credentials.toml»; «Cargo also reads and writes credential files without the .toml extension, such as
    // .cargo/credentials»; config.toml passes
    { kind: 'cargo', dirs: ['.cargo'], priv: (rel) => rel === 'credentials.toml' || rel === 'credentials' },
    // Terraform v1.17: the token «in plain text in a local CLI configuration file called credentials.tfrc.json» (its folder is not on the
    // page: by name); its CLI configuration file (.terraformrc, Windows terraform.rc): «Each credentials block contains a token argument»
    { kind: 'terraform', names: ['credentials.tfrc.json', '.terraformrc', 'terraform.rc'] },
  ];
  // a store's quick test: one of its folders, file names or variables in the word (no case: a cheap gate before the exact one)
  const MARK = new RegExp(PATH_TRIGGERS.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '[\\\\/]')).join('|'), 'i');   // r9522 (e): built from the triggers; r9751 (3): a blank stands for a path's separator (the gate's «?»)
  const MARKP = /\.ssh[\\/]|\.aws[\\/]|\.azure[\\/]|\.kube[\\/]|\.docker[\\/]|containers[\\/]|application_default_credentials|msal_token_cache|\.netrc|_netrc|\.git-credentials|git[\\/]credentials|\.npmrc|\.pypirc|\.gnupg[\\/]|\.cargo[\\/]|credentials\.tfrc|\.terraformrc|terraform\.rc/i;   // where a path starts inside a word
  const storeAt = (n) => {   // an absolute path (compared with no case on Windows) → { s, d, rel } | null
    const ln = lc(n);
    for (const s of STORES) for (const d of s.dirs || []) {
      const root = lc(H + '/' + d);
      if (ln === root) return { s, d, rel: '' };
      if (ln.startsWith(root + '/')) return { s, d, rel: n.slice(root.length + 1) };
    }
    for (const s of STORES) for (const f of s.files || []) if (ln === lc(H + '/' + f)) return { s, d: null, rel: f };   // U3b: a file at its place
    return nameAt(n);
  };
  const nameAt = (n) => {   // a path, placed or not → the store its file's own name or its end names, or null
    const ln = lc(n), name = ln.slice(ln.lastIndexOf('/') + 1);
    for (const s of STORES) {
      if ((s.names || []).includes(name)) return { s, d: null, rel: n.slice(n.lastIndexOf('/') + 1) };
      for (const t of s.tail || []) if (ln === t || ln.endsWith('/' + t)) return { s, d: null, rel: t };
    }
    return null;
  };
  /** a path word → the absolute, normalized path ('' when the word is no path) */
  const absOf = (word, base) => {
    if (typeof word !== 'string' || !word || word.length > WORD_MAX) return '';
    let w = word.trim().replace(/^['"]+|['"]+$/g, '');
    if (WIN || PS) w = w.replace(/^(?:Microsoft\.PowerShell\.Core\\)?FileSystem::/i, '').replace(/\\/g, '/');
    // U3a: a store's own variable stands for its default place (each tool's page names the variable and that default)
    const vm = /^(?:\$\{env:|\$env:|\$\{|\$|%)([A-Za-z_][A-Za-z0-9_]*)\}?%?(?=\/|$)/i.exec(w);
    const vv = vm ? VARS[WIN || PS ? vm[1].toUpperCase() : vm[1]] : undefined;
    if (vv !== undefined) w = '~/' + vv + w.slice(vm[0].length);
    if (WIN) {
      w = w.replace(/^\/\/\?\//, '');   // the Win32 file namespace's \\?\ (LiteralPath)
      const hm = /^(~|\$HOME|\$\{HOME\}|\$USERPROFILE|\$\{USERPROFILE\}|\$env:USERPROFILE|\$\{env:USERPROFILE\})(?=\/|$)/i.exec(w);
      const dm = hm ? null : /^([A-Za-z]):(?=\/|$)/.exec(w) || /^\/([A-Za-z])(?=\/|$)/.exec(w);   // C:/… or Git Bash's /c/…
      if (hm) w = H + w.slice(hm[0].length);
      else if (dm) w = dm[1].toLowerCase() + ':' + w.slice(dm[0].length);
      else if (w.startsWith('/')) return '';   // a root with no drive (\ of the current drive, a folder of Git Bash's own root): not the home's
      else { if (/^[$%]/.test(w) || typeof base !== 'string' || !/^[a-z]:/.test(base)) return ''; w = base.replace(/\/+$/, '') + '/' + w; }   // U3a: a variable not known is no place
      const [drive, ...rest] = w.split('/');
      const kept = [];
      for (const p of rest) { if (!p || p === '.') continue; if (p === '..') kept.pop(); else kept.push(p); }
      return drive + '/' + kept.join('/');
    }
    if (w.startsWith('~/')) w = H + w.slice(1);
    else if (w === '~') w = H;
    else if (w.startsWith('$HOME/') || w === '$HOME') w = H + w.slice(5);
    else if (w.startsWith('${HOME}/') || w === '${HOME}') w = H + w.slice(7);
    else if (!w.startsWith('/')) { if (/^[$%]/.test(w) || typeof base !== 'string' || !base.startsWith('/')) return ''; w = base.replace(/\/+$/, '') + '/' + w; }   // U3a: a variable not known is no place
    const parts = [];
    for (const p of w.split('/')) { if (!p || p === '.') continue; if (p === '..') parts.pop(); else parts.push(p); }
    return '/' + parts.join('/');
  };
  /** a path word → its store { s, d, rel, norm } ('' rel = a store's folder itself), or null when it names none */
  const storeOf = (word, base) => {
    if (typeof word !== 'string' || !word || word.length > WORD_MAX) return null;
    if (!MARK.test(word) && !(typeof base === 'string' && MARK.test(base))) return null;   // the store's names first: the cheap test
    const norm = absOf(word, base);
    if (!norm) {   // no place (a variable not known, a relative word with no folder): judged by its file's own name, said as written
      const raw = word.trim().replace(/^['"]+|['"]+$/g, '').replace(/\\/g, '/');
      const hit = nameAt(raw);
      return hit ? { ...hit, norm: raw, raw: true } : null;
    }
    const hit = storeAt(norm);
    return hit ? { ...hit, norm } : null;
  };
  // a store's part → the notice, or null when it names only a public part or no file
  const judge = (hit, act) => {
    if (!hit || !hit.rel) return null;
    const rel = hit.rel, name = rel.split('/').pop();
    if (!name) return null;
    if (hit.d !== null && rel !== '*' && !hit.s.priv(lc(rel), lc(name), hit.d)) return null;
    const file = hit.s.kind === 'ssh' ? '~/.ssh/' + rel : !hit.raw && lc(hit.norm).startsWith(lc(H) + '/') ? '~/' + hit.norm.slice(H.length + 1) : hit.norm;
    return { kind: hit.s.kind, file: CAP(file), act };
  };
  // the call's folder: on Windows read like any path (C:\… or /c/…); elsewhere an absolute one as it is
  const BASE = WIN ? absOf(typeof cwd === 'string' ? cwd : '', null) || null : typeof cwd === 'string' && cwd.startsWith('/') ? cwd : null;
  if (/^(Read|NotebookRead|Edit|MultiEdit|NotebookEdit)$/.test(tool)) {
    for (const k of ['file_path', 'notebook_path', 'path']) { const n = judge(storeOf(toolInput[k], BASE), 'read'); if (n) return n; }
    return null;
  }
  if (tool === 'Grep') {
    if (toolInput.output_mode !== 'content') return null;   // its default lists file names; «count» counts — no byte of a file
    const glob = typeof toolInput.glob === 'string' ? toolInput.glob : null;
    const base = typeof toolInput.path === 'string' && toolInput.path ? toolInput.path : null;
    if (base !== null) {
      const hit = storeOf(base, BASE);
      if (!hit) return null;
      if (hit.rel !== '') return judge(hit, 'read');
      return judge({ ...hit, rel: glob || '*' }, 'read');   // the folder itself: judged by what its glob names (none ⇒ every file: «*»)
    }
    return glob ? judge(storeOf(glob, BASE), 'read') : null;
  }
  if (tool !== 'Bash' && !PS) return null;   // Write (its own bytes), Glob (names), every other tool
  const cmd0 = typeof toolInput.command === 'string' ? toolInput.command : '';
  // U3a: the line's quick test — a store's names, or one of its tool's printing verbs
  const PRINTV = new RegExp(PRINT_TRIGGERS.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')).join('|'), 'i');   // r9522 (e)
  if (!MARK.test(cmd0) && !PRINTV.test(cmd0)) return null;

  // ── a line → its simple commands, each a list of words as the shell reads them ──
  const R_IN = '\u0000<', R_OUT = '\u0000>', R_STR = '\u0000<<<';   // a redirect's mark: the word after it is its file (in / out) or its text
  const isRedir = (x) => x === R_IN || x === R_OUT || x === R_STR;
  const CAPTURES = (e) => e === '$(' || e === '"' || e === '`' || e === '"`';   // U3a: an open substitution — its commands' output is captured
  const commandsOf = (cmd) => {
    const cmds = [];
    let words = [], w = null, dq = false;
    const stack = [];        // the open $( … ) / ( … ) / ` … ` — '"' or '"`' when opened inside double quotes
    let piped = false, redirected = false;   // U3a: this command's output goes on to the next command, or into a file
    const groups = [], braces = [];   // r9522: where a subshell's / a brace group's commands begin (cmds' index)
    // a group's output piped on or sent to a file after its close — every command in it is captured
    // r9618 (4): past the error stream's own redirects (2>/dev/null, 2>&1) to where the output goes
    const groupEnds = (at, i) => { const m = /^[ \t]*(?:2>&1[ \t]*|2>>?[ \t]*[^\s|;&<>()]+[ \t]*)*(?:\|(?!\|)|&?>(?!&)|1>(?!&))/.exec(cmd.slice(i + 1, i + 200)); if (m && at !== undefined) for (let k = at; k < cmds.length; k++) cmds[k].captured = true; };
    const heredocs = [];     // the delimiters of the heredocs opened on this line, in order
    const endWord = () => { if (w !== null) words.push(w); w = null; };
    const endCmd = () => {
      endWord();
      if (words.length) {
        words.captured = piped || redirected || stack.some(CAPTURES);
        if (words[0] === '{') braces.push(cmds.length);
        cmds.push(words);
        if (words[0] === '}' && braces.length) { const at = braces.pop(); if (words.captured) for (let k = at; k < cmds.length; k++) cmds[k].captured = true; }
      }
      words = []; piped = false; redirected = false;
    };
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
      if (c === '$' && d === '(') { endCmd(); stack.push('$('); i++; continue; }
      if (c === '`') { endCmd(); const top = stack[stack.length - 1]; if (top === '`' || top === '"`') { stack.pop(); if (top === '"`') { dq = true; w = ''; } } else stack.push('`'); continue; }
      if (c === '(') { endCmd(); stack.push('('); groups.push(cmds.length); continue; }
      if (c === ')') { endCmd(); const top = stack.pop(); if (top === '"') { dq = true; w = ''; } else if (top === '(') groupEnds(groups.pop(), i); continue; }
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
      if (c === '|' && d !== '|' && cmd[i - 1] !== '|') { piped = true; endCmd(); continue; }   // U3a: a pipe — this output goes to the next command
      if (c === '&' && d === '>') { endWord(); let j = i + 1; while (cmd[j + 1] === '>') j++; words.push(R_OUT); redirected = true; i = j; continue; }   // r9522: &> / &>> — both streams into a file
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
        const fd = w !== null && /^\d+$/.test(w) ? w : null;
        if (fd !== null) w = null;   // `2>` — the fd's number is no word
        endWord();
        let j = i;
        while (cmd[j + 1] === '<' || cmd[j + 1] === '>' || cmd[j + 1] === '&' || cmd[j + 1] === '|') j++;
        if (c === '>' && (fd === null || fd === '1') && !cmd.slice(i, j + 1).startsWith('>&')) redirected = true;   // U3a: the output into a file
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

  // ── unit 2b: a PowerShell line → its commands, each a list of words as PowerShell reads them (Microsoft's about_Quoting_Rules,
  //    7.6; it reads the smart quotes as quotes too) ──
  const commandsOfPs = (cmd) => {
    const cmds = [];
    let words = [], w = null, dq = false;
    const stack = [];        // the open $( … ) / @( … ) / ( … ) — '"' when opened inside an expandable string
    let piped = false, redirected = false;   // U3a: this command's output goes on to the next command, or into a file
    const groups = [];   // r9522: where a group's commands begin (cmds' index)
    // r9618 (4): past a method call on the group's value ((…).Trim()) and the other streams' redirects (2>&1, 2>$null) to the output's place
    const opTail = (x) => /^[-+*/%]?=$/.test(x) || /^\$[\w:{}]+?[-+*/%]?=$/.test(x);   // an assignment's operator, alone or glued to its name
    const groupEnds = (at, i) => { const m = /^(?:\.[A-Za-z_]\w*\([^()]*\))*[ \t]*(?:[2-6]>&1[ \t]*|[2-6]>>?[ \t]*[^\s|;<>()]+[ \t]*)*(?:\|(?!\|)|[*1]?>(?!&))/.exec(cmd.slice(i + 1, i + 200)); if (m && at !== undefined) for (let k = at; k < cmds.length; k++) cmds[k].captured = true; };
    const SQ = "'\u2018\u2019\u201a\u201b", DQ = '"\u201c\u201d\u201e';
    const endWord = () => { if (w !== null) words.push(w); w = null; };
    const endCmd = () => { endWord(); if (words.length) { words.captured = piped || redirected || stack.some(CAPTURES); cmds.push(words); } words = []; piped = false; redirected = false; };
    const n = cmd.length;
    for (let i = 0; i < n; i++) {
      const c = cmd[i], d = cmd[i + 1] || '';
      if (dq) {
        if (DQ.includes(c)) { if (d && DQ.includes(d)) { w += d; i++; } else dq = false; continue; }   // "" is a quote
        if (c === '`') { if (d) { w += d; i++; } continue; }   // the escape character
        if (c === '$' && d === '(') { endCmd(); stack.push('"'); dq = false; i++; continue; }
        w += c; continue;
      }
      if (c === '@' && w === null && d && (SQ.includes(d) || DQ.includes(d)) && /^\r?\n/.test(cmd.slice(i + 2, i + 4))) {
        // a here-string is DATA: skipped to its closing mark (a newline, its quote, @)
        const q = SQ.includes(d) ? SQ : DQ;
        let at = cmd.indexOf('\n', i + 2), end = n;
        while (at >= 0) { if (at + 1 < n && q.includes(cmd[at + 1]) && cmd[at + 2] === '@') { end = at + 2; break; } at = cmd.indexOf('\n', at + 1); }
        i = end; continue;
      }
      if (SQ.includes(c)) {   // verbatim; '' is a quote
        if (w === null) w = '';
        let j = i + 1;
        for (; j < n; j++) { if (SQ.includes(cmd[j])) { if (j + 1 < n && SQ.includes(cmd[j + 1])) { w += cmd[j + 1]; j++; continue; } break; } w += cmd[j]; }
        i = j; continue;
      }
      if (DQ.includes(c)) { dq = true; if (w === null) w = ''; continue; }
      if (c === '`') { if (d === '\n') { i++; continue; } if (d === '\r' && cmd[i + 2] === '\n') { i += 2; continue; } if (d) { w = (w || '') + d; i++; } continue; }
      if (c === '$' && d === '{') { const j = cmd.indexOf('}', i + 2), e = j < 0 ? n - 1 : j; w = (w || '') + cmd.slice(i, e + 1); i = e; continue; }   // ${name}
      if (((c === '$' || c === '@') && d === '(') || c === '(') {   // r9522 (1): a value (something before it) is captured; at a statement's start it prints
        const valued = words.length > 0 || w !== null;
        endCmd(); stack.push(valued ? '$(' : '('); groups.push(cmds.length); if (c !== '(') i++; continue;
      }
      if (c === ')') { endCmd(); const top = stack.pop(); if (top === '"') { dq = true; w = ''; } else groupEnds(groups.pop(), i); continue; }
      // r9522 (1): $x = & cmd; r9618 (3): glued ($x=& cmd) or half-glued ($x =& cmd) — the operator however it is spaced
      if (c === '&' && d !== '&' && (w === null ? words.length >= 1 && opTail(words[words.length - 1]) && (words.length >= 2 || words[0].startsWith('$')) : opTail(w) && (words.length >= 1 || w.startsWith('$')))) { endWord(); words.callOp = true; continue; }
      if (c === '<' && d === '#') { const j = cmd.indexOf('#>', i + 2); i = j < 0 ? n : j + 1; continue; }   // a block comment
      if (c === '#' && w === null) { const j = cmd.indexOf('\n', i); if (j < 0) break; i = j - 1; continue; }   // a comment to the line's end
      if (c === '|' && d !== '|' && cmd[i - 1] !== '|') { piped = true; endCmd(); continue; }   // U3a: a pipe — this output goes to the next command
      if (c === '{' || c === '}' || c === '\n' || c === ';' || c === '|' || c === '&') { endCmd(); continue; }   // a block, a statement, a pipe, && / ||, the call operator
      if (c === '>' || c === '<') {
        const fd = w !== null && /^(\d|\*)$/.test(w) ? w : null;
        if (fd !== null) w = null;   // 2> *> — the stream's number is no word
        endWord();
        let j = i;
        while (cmd[j + 1] === '>' || cmd[j + 1] === '&') j++;
        if (c === '>' && (fd === null || fd === '1' || fd === '*') && !cmd.slice(i, j + 1).startsWith('>&')) redirected = true;   // U3a: the output into a file
        words.push(c === '<' ? R_IN : R_OUT);
        i = j;
        continue;
      }
      if (c === ',' || c === ' ' || c === '\t' || c === '\r') { endWord(); continue; }   // a comma separates an array's words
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
  // unit 2b's follow (r9376): PowerShell's own names for the same acts (Microsoft's pages, 7.6), matched with no case
  const PS_MANAGES = /^(test-path|get-childitem|dir|gci|ls|get-item|gi|get-itemproperty|gp|get-acl|set-acl|remove-item|del|erase|rd|ri|rm|rmdir|icacls)$/;
  const PS_WORDS = /^(write-host|write-output|echo|write)$/;
  // r9452 / r9454 (5): the writers of the agent's OWN words into a file pass, as Bash's echo … > passes (Microsoft's pages, 7.6)
  const PS_WRITES = /^(set-content|add-content|ac|out-file)$/;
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
  const baseName = (x) => { const b = String(x || '').replace(WIN || PS ? /^.*[\\/]/ : /^.*\//, ''); return WIN ? b.toLowerCase().replace(/\.exe$/, '') : b; };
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
  const cutOf = (x, at) => {
    if (!SEP) return Math.max(x.lastIndexOf('=', at), x.lastIndexOf(':', at));
    for (let c = at - 1; c >= 0; c--) {
      if (x[c] === '=') return c;
      if (x[c] !== ':' || /\$\{?env$/i.test(x.slice(Math.max(0, c - 5), c))) continue;   // $env:NAME is a variable, not a cut
      if (/[A-Za-z]/.test(x[c - 1] || '') && (c === 1 || /[=:]/.test(x[c - 2])) && /[\\/]/.test(x[c + 1] || '')) continue;   // a drive's colon
      return c;
    }
    return -1;
  };
  const pathOfWord = (x) => {
    const at = x.search(MARKP);   // U3a: where a store's path starts (unit 1: «.ssh/» alone)
    if (at < 0) return x;
    const cut = cutOf(x, at);
    if (cut < 0) return x;
    const p = x.slice(cut + 1), sp = p.search(/\s/);
    return sp >= 0 ? p.slice(0, sp) : p;
  };
  /** one word → the notice (act name), or null. `folderIsAll`: the folder itself counts as every file in it (a copy of the folder) */
  const judgeWord = (x, base, folderIsAll, toolWords = false) => {   // toolWords: a store tool's own bare words are its subcommands
    if (typeof x !== 'string' || !x || x.length > WORD_MAX) return null;
    const p = pathOfWord(x);
    // «.» and «./» in the keys folder (or inside it) are that folder, for a cargo carrier (r7074 (2): cd ~/.ssh && scp -r . box:)
    const inStore = typeof base === 'string' && MARK.test(base) ? storeAt(base) : null;   // the line's folder is inside a store
    const dot = folderIsAll && (SEP ? /^\.[\\/]?$/ : /^\.\/?$/).test(p) && !!inStore;
    // reached only through a cd: into ~/.ssh a key-shaped name only (unit 1); into another store any name (its rows name the files)
    if (!dot && !MARK.test(p) && !KEYNAME.test(lc(baseName(p))) && !(inStore && inStore.s.kind !== 'ssh' && !toolWords)) return null;
    const hit = storeOf(p, base);
    if (hit && hit.rel === '' && folderIsAll) return judge({ ...hit, rel: '*' }, 'name');
    return judge(hit, 'name');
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
      if (!ansible && /^[^/]*:/.test(x) && !(SEP && (/^[A-Za-z]:[\\/]/.test(x) || /^\$\{?env:/i.test(x)))) continue;   // host:path — a file of the remote machine, not this one's
      const n = judgeWord(x, here, true);
      if (n) return n;
    }
    return null;
  };
  // ── U3a: each store tool's own PRINTING commands (its pages): what they print is a store's private part ──
  const SECRET_FIELD = /(?:^|\.)(aws_access_key_id|aws_secret_access_key|aws_session_token)$/;
  const printerOf = (name, args) => {
    const pos = args.filter((x) => !isRedir(x) && !x.startsWith('-'));
    const pair = (a, b) => { const i = pos.indexOf(a); return i >= 0 && pos[i + 1] === b ? i : -1; };
    if (name === 'aws') {
      const i = pair('configure', 'get'), m = i >= 0 ? SECRET_FIELD.exec(pos[i + 2] || '') : null;
      if (m) return { kind: 'aws', file: 'aws configure get ' + m[1] };
      if (pair('configure', 'export-credentials') >= 0) return { kind: 'aws', file: 'aws configure export-credentials' };
    }
    if (name === 'gcloud') {
      if (pair('auth', 'print-access-token') >= 0) return { kind: 'gcloud', file: 'gcloud auth print-access-token' };
      const j = pair('auth', 'application-default');
      if (j >= 0 && pos[j + 2] === 'print-access-token') return { kind: 'gcloud', file: 'gcloud auth application-default print-access-token' };
    }
    if (name === 'az' && pair('account', 'get-access-token') >= 0) return { kind: 'azure', file: 'az account get-access-token' };
    if (name === 'kubectl' && pair('config', 'view') >= 0) {
      if (args.some((x) => /^--raw(?:=true)?$/.test(x))) return { kind: 'kube', file: 'kubectl config view --raw' };   // the page: «--raw: Display raw byte data and sensitive data»
    }
    if (name === 'gh') {
      if (pair('auth', 'token') >= 0) return { kind: 'gh', file: 'gh auth token' };
      if (pair('auth', 'status') >= 0 && args.includes('--show-token')) return { kind: 'gh', file: 'gh auth status --show-token' };
    }
    // U3b: git-credential 2.46.0, fill — «The username and password attributes of the credential description are then printed to stdout»
    if (name === 'git' && pair('credential', 'fill') >= 0) return { kind: 'git', file: 'git credential fill' };
    // r9751 (4): git's store helper run by hand for «get» (gitcredentials 2.51.1: «For a get operation, the helper should produce a
    // list of attributes on stdout»; the helper string runs as «git credential-<name> <args> <operation>»)
    if ((name === 'git' && pos.indexOf('credential-store') >= 0 && pos.slice(pos.indexOf('credential-store') + 1).includes('get')) || (name === 'git-credential-store' && pos.includes('get'))) return { kind: 'git', file: 'git credential-store get' };
    // U3b: GnuPG, --export-secret-keys / --export-secret-subkeys — «The exported keys are written to STDOUT or to the file given with
    // option --output» (that file: written, not printed)
    // r9751 (2): the singular form tutorials write (--export-secret-key) and every unambiguous short form of the two; -o / --output
    // (its short forms from --ou) name the file it is written to
    // r9867 (i): where the export goes is --output's VALUE — «-» is standard output (a print, held); a file is written, not printed;
    // the short form may sit in a cluster (-ao key.asc) or carry its value glued (-okey.asc)
    const gpgOut = () => {
      for (let k = 0; k < args.length; k++) {
        const x = args[k]; let m;
        if ((m = /^--ou(?:t(?:p(?:u(?:t)?)?)?)?(?:=([\s\S]*))?$/.exec(x))) return m[1] !== undefined ? m[1] : (k + 1 < args.length ? args[k + 1] : null);
        if (!x.startsWith('--') && (m = /^-[a-zA-Z]*?o([\s\S]*)$/.exec(x))) return m[1] ? m[1] : (k + 1 < args.length ? args[k + 1] : null);
      }
      return null;
    };
    const gout = (name === 'gpg' || name === 'gpg2') ? gpgOut() : null;
    if ((name === 'gpg' || name === 'gpg2') && (gout === null || gout === '-')) {
      const e = args.map((x) => (x.startsWith('--export-secret-k') && '--export-secret-keys'.startsWith(x) ? '--export-secret-keys' : x.startsWith('--export-secret-s') && '--export-secret-subkeys'.startsWith(x) ? '--export-secret-subkeys' : null)).find(Boolean);
      if (e) return { kind: 'gpg', file: 'gpg ' + e };
    }
    return null;
  };
  // a store tool's own option that names its credential file — its USE, never a read (kubectl --kubeconfig, docker --config, podman --authfile)
  const CRED_OPT = { kubectl: '--kubeconfig', docker: '--config', podman: '--authfile', curl: '--netrc-file', npm: '--userconfig', twine: '--config-file' };   // U3b: curl 8.24.0, npm 11.21.3 («the userconfig param»), twine 7.0.0 («The .pypirc config file to use»)
  // r9751 (1): each store tool's GLOBAL options that take a separate value, from its page (kubernetes.io kubectl; AWS CLI «Global
  // Options»; docker's base command; podman(1) GLOBAL OPTIONS; az «Global Parameters») — their value is no word of the command
  const OPT_VALUED = {
    kubectl: /^(?:--(?:as|as-group|azure-container-registry-config|cache-dir|certificate-authority|client-certificate|client-key|cloud-provider-gce-l7lb-src-cidrs|cloud-provider-gce-lb-src-cidrs|cluster|context|default-not-ready-toleration-seconds|default-unreachable-toleration-seconds|kubeconfig|log-backtrace-at|log-dir|log-file|log-file-max-size|log-flush-frequency|namespace|password|profile|profile-output|request-timeout|server|stderrthreshold|tls-server-name|token|user|username|v|vmodule|as-uid|kuberc|as-user-extra|proxy-url|storage-driver-buffer-duration|storage-driver-db|storage-driver-host|storage-driver-password|storage-driver-table|storage-driver-user)|-[nsv])$/,   // r9867 (iii): + «kubectl options»' as-uid, kuberc and the rest with a value
    aws: /^--(?:endpoint-url|output|query|profile|region|color|ca-bundle|cli-read-timeout|cli-connect-timeout|cli-binary-format|cli-error-format)$/,
    docker: /^(?:--(?:config|context|host|log-level|tlscacert|tlscert|tlskey)|-[cHl])$/,
    podman: /^(?:--(?:cdi-spec-dir|cgroup-manager|connection|events-backend|hooks-dir|identity|imagestore|log-level|module|network-config-dir|out|root|runroot|runtime|runtime-flag|ssh|storage-driver|storage-opt|tls-ca|tls-cert|tls-details|tls-key|tmpdir|url|volumepath)|-c)$/,
    az: /^(?:--(?:output|query|subscription)|-o)$/,   // r9867 (iii): + --subscription («Name or ID of subscription», on each az command's page)
  };
  const STORE_TOOLS = /^(aws|gcloud|az|kubectl|docker|podman|gh)$/;   // r9618 (1): their SUBCOMMAND (the first positional word) is no file; r9522: their bare words are subcommands — `cd ~/.kube && kubectl config view` passes
  // U3a, unit 2a's search card: a search tool's PATTERN is text, never a file (GNU grep 3.12 «grep [option]... [patterns] [file]...»;
  // ripgrep «rg [OPTIONS] PATTERN [PATH...]»; Select-String 7.6 -Pattern position 0) — its FILE operands stay judged; -f FILE is read
  const GREP_VAL = /^-[ABCDdm]$|^--(after-context|before-context|context|max-count|include|exclude|exclude-dir|exclude-from|devices|directories|label|binary-files|color|colour|group-separator)$/;
  const RG_VAL = /^-[ABCMgjmtT]$|^--(glob|iglob|type|type-not|max-count|max-depth|threads|context|after-context|before-context|max-columns|encoding|engine|sort|sortr|color|colors|replace|path-separator|pre|pre-glob|type-add|type-clear|ignore-file|max-filesize)$/;
  const patternsOf = (name, ws, at) => {
    const skip = new Set();
    if (/^(grep|egrep|fgrep|rg)$/.test(name)) {
      const VAL = name === 'rg' ? RG_VAL : GREP_VAL;
      let named = false, first = -1, rest = false;
      for (let k = at + 1; k < ws.length; k++) {
        const x = ws[k];
        if (isRedir(x)) { k++; continue; }
        if (!rest && x === '--') { rest = true; continue; }
        if (!rest && /^(?:-[A-Za-z]*e|--regexp)$/.test(x)) { named = true; skip.add(k + 1); k++; continue; }   // -e PATTERN (a cluster ending in e)
        if (!rest && (/^--regexp=/.test(x) || /^-e./.test(x))) { named = true; skip.add(k); continue; }
        if (!rest && /^(?:-[A-Za-z]*f|--file)$/.test(x)) { named = true; k++; continue; }   // -f FILE: the patterns' file IS read (judged)
        if (!rest && /^--file=/.test(x)) { named = true; continue; }
        if (!rest && x.startsWith('-')) { if (VAL.test(x)) k++; continue; }
        if (first < 0) first = k;
      }
      if (!named && first >= 0) skip.add(first);
    } else if (/^(select-string|sls)$/.test(name)) {
      let named = false, first = -1;
      for (let k = at + 1; k < ws.length; k++) {
        const x = ws[k];
        if (isRedir(x)) { k++; continue; }
        if (/^-pattern$/i.test(x)) { named = true; skip.add(k + 1); k++; continue; }
        if (/^-pattern:/i.test(x)) { named = true; skip.add(k); continue; }
        if (/^-(path|literalpath|pspath|lp|encoding|context|include|exclude|culture)$/i.test(x)) { k++; continue; }
        if (x.startsWith('-')) continue;
        if (first < 0) first = k;
      }
      if (!named && first >= 0) skip.add(first);
    }
    return skip;
  };
  const judgeLine = (cmd, here0, depth, ps) => {
    let here = here0;
    for (let ws of (ps ? commandsOfPs(cmd) : commandsOf(cmd))) {
      // PowerShell: an assignment ($name = …, += …) — a value on its right (a string, a variable, a number) holds nothing by itself;
      // a command there (its first word a plain name) is judged as that command
      const glued = ps && ws.length ? /^(\$[\w:{}]+?)([-+*/%]?=)([\s\S]*)$/.exec(ws[0]) : null;   // $key="…" written with no blanks
      if (glued) ws = Object.assign([glued[1], glued[2], ...(glued[3] ? [glued[3]] : []), ...ws.slice(1)], { captured: ws.captured, callOp: ws.callOp });   // r9618 (3): its marks kept
      if (ps && ws.length >= 2 && ws[0].startsWith('$') && /^[-+*/%]?=$/.test(ws[1])) {
        // r9452: a command there may carry a module's prefix (Microsoft.PowerShell.Management\Get-Content); a dot (dot-sourcing)
        // is stepped over to the command it runs
        const at2 = ws[2] === '.' ? 3 : 2;
        if (ws.length <= at2 || (!ws.callOp && !/^(?:[A-Za-z][\w.-]*\\)?[A-Za-z][\w.-]*$/.test(ws[at2]))) continue;
        ws = Object.assign(ws.slice(at2), { captured: true });   // U3a: its output is the variable's value — captured
      }
      // an INPUT redirect's file is read by the shell into the command — judged for every command (a use's stdin, a loop's < key, $(< key))
      for (let k = 0; k + 1 < ws.length; k++) if (ws[k] === R_IN) { const n = judgeWord(ws[k + 1], here, false); if (n) return n; }
      const at = commandAt(ws);
      if (at >= ws.length) continue;   // assignments or a redirect alone: nothing else is read
      const name = ps ? baseName(ws[at]).toLowerCase() : baseName(ws[at]), args = ws.slice(at + 1);
      if (name === 'cd' || (ps && /^(chdir|sl|set-location)$/.test(name))) {   // PowerShell: Set-Location and its aliases (its page, 7.6)
        const named = ps ? args.map((x) => /^-(?:path|literalpath|pspath|lp):(.+)$/i.exec(x)).find(Boolean) : null;
        const to = named ? named[1] : args.find((x) => !isRedir(x) && !x.startsWith('-')); const abs = to ? absOf(to, here) : ''; if (abs) here = abs; else if (!to) here = H; continue;
      }
      // U3a, THE PRINTING LAW (主开发 r9458 (1)): a store tool's command that prints its private part is held when its output IS
      // the tool call's output; captured by the words themselves (a substitution, an assignment, a pipe, a redirect to a file) it
      // is the tool's ordinary use and passes
      const pr = printerOf(name, args);
      if (pr) { if (ws.captured) continue; return { kind: pr.kind, file: pr.file, act: 'print' }; }
      if (SHELLS.test(name)) {
        // `bash -c '…'`: its command string is a line of its own, judged by the same law
        const ci = args.findIndex((x) => /^-[a-z]*c[a-z]*$/.test(x));
        if (ci >= 0 && ci + 1 < args.length) { if (depth < 3) { const n = judgeLine(args[ci + 1], here, depth + 1, false); if (n) return n; } continue; }
      }
      if (ps ? PS_WORDS.test(name) || PS_MANAGES.test(name) || PS_WRITES.test(name) : WORDS_ONLY.test(name) || MANAGES.test(name) || (WIN && name === 'icacls')) continue;
      if (USES.test(name)) { const n = cargoOf(name, args, here); if (n) return n; continue; }
      // any other command: every word that names a private file is held (an unknown form is held, never passed)
      const pattern = patternsOf(name, ws, at), credOpt = CRED_OPT[name];   // U3a: a search's PATTERN is text; a store tool's own credential option
      let posn = 0;   // r9618 (1): the positional words after the command, counted
      for (let k = 0; k < ws.length; k++) {
        const x = ws[k], prev = k > 0 ? ws[k - 1] : null;
        if (isRedir(x) || prev === R_IN || prev === R_STR) continue;   // an input's file is judged above; a here-string's text is data
        const positional = k > at && prev !== R_OUT && prev !== credOpt && !(OPT_VALUED[name] && prev && OPT_VALUED[name].test(prev)) && !x.startsWith('-');   // r9751 (1)
        if (positional) posn++;
        if (pattern.has(k)) continue;
        if (credOpt && k > at && (prev === credOpt || x.startsWith(credOpt + '='))) continue;
        if (k < at && prev !== R_OUT && !ASSIGN.test(x)) continue;   // before the command: only a NAME=value's value and a redirect's file
        if (k === at && !(SEP ? /[\\/]/.test(x) : x.includes('/'))) continue;   // the command's own name (a path to a key run as a program still counts)
        if (ASSIGN.test(x) && prev !== R_OUT && STORE_VARS.has(x.slice(0, x.indexOf('=')))) continue;   // r9522 (3): the tool using its file
        const word = ASSIGN.test(x) && prev !== R_OUT ? x.slice(x.indexOf('=') + 1) : x;
        if (!word || /^\d+$/.test(word)) continue;
        if (word.startsWith('-') && !(MARKP.test(word) && (word.includes('=') || word.includes(':')))) continue;   // an option, unless it hands a path (-Path:… in PowerShell)
        const n = judgeWord(word, here, false, STORE_TOOLS.test(name) && positional && posn === 1);   // r9618 (1): its subcommand only — a file operand stays judged
        if (n) return n;
      }
    }
    return null;
  };
  return judgeLine(cmd0, BASE, 0, PS);
}

/** unit 2b: THE HOME the hook judges by — USERPROFILE on Windows (PowerShell's own $HOME there, about_Automatic_Variables 7.6: «On
 *  Windows, this variable uses the value of the "$Env:USERPROFILE" Windows environment variable»), HOME on every other machine.
 *  Git Bash's HOME is not read there: the file tools hand C:\… paths. */
function homeOf(env, platform) {
  const e = env && typeof env === 'object' ? env : {};
  return String((platform === 'win32' ? e.USERPROFILE : e.HOME) || '');
}

module.exports = { sshKeyNoticeOf, homeOf, PATH_TRIGGERS, PRINT_TRIGGERS };

return module.exports; })();
async function preTool(input, api, token) {
  try {
    if (process.env.VIBESPACE_SKIP_AGENT_HOOKS) return process.exit(0);
    let n = null;   // r9522: a matcher that throws passes the step and says so — one line on stderr, kept out of the model's context
    try { n = __sshNotice.sshKeyNoticeOf(input.tool_name, input.tool_input, __sshNotice.homeOf(process.env, process.platform), input.cwd); } catch (e) { try { console.error('vibespace-hook: the sign-in notice could not judge this call — the step passes (' + String((e && e.message) || e).slice(0, 200) + ')'); } catch { } return process.exit(0); }
    if (!n) return process.exit(0);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 3000);
    const r = await fetch(api + '/api/agent/sign-in-notice', { method: 'POST', headers: { ...(await whose(input)), Authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ tool: String(input.tool_name || ''), kind: n.kind, file: n.file, act: n.act === 'read' || n.act === 'print' ? n.act : 'name' }), signal: ctl.signal });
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
    // A HELPER ASKS FOR NOTHING (row B-5d2f): Codex runs this hook for the prompt of a helper too, with this session's token and the conversation's own id, and agent_id beside them (0.177.3). What the hub
    // answers waits for the conversation the person has: handed to a helper it was confirmed as carried, and gone. (Claude names a subagent, and a teammate that runs inside the same program, by the same field)
    if (input.agent_id) return process.exit(0);
    if (event === 'UserPromptSubmit' && typeof input.prompt === 'string') await named(input.prompt);   // before anything that takes time: a Stop may be on its way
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
      const r = await fetch(api + '/api/agent/stop-check', { headers: { ...(await whose(input)), Authorization: 'Bearer ' + token }, signal: c2.signal });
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
    try { res = await fetch(api + path, { headers: { ...(await whose(input)), Authorization: 'Bearer ' + token, 'X-VibeSpace-Hook-Event': event, 'X-VibeSpace-Confirm': '1', 'X-VibeSpace-Hook-Sent': String(Date.now()), ...(event === 'UserPromptSubmit' ? begins(input.prompt) : {}) }, signal: ctl.signal }); }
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
/** row B-0848: WHICH CONVERSATION THIS CALL SPEAKS FOR, and the processes above it. A person can clear, branch or bring back a conversation inside a terminal, and its program goes on with another one while
 *  this session's token stays: so each call hands on the id the CLI gave the hook, why a session started, and its parents, the nearest first (number, start, and which program file each runs: a device and
 *  a number in hex, never a path; '.' at the end = the list reached the top). A claim: the hub reads the program's own lock before anything moves. Whatever cannot be read is left out */
async function whose(input) {
  const out = {}, id = input.session_id;
  if (typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{5,79}$/.test(id)) return out;
  out['X-VibeSpace-Conversation'] = id;
  if (typeof input.source === 'string' && /^[a-z]{1,20}$/.test(input.source)) out['X-VibeSpace-Source'] = input.source;
  // row B-0848, step two: beside a prompt, the permission mode that the program names with it, and one word of whose words it is: 'plain' where they begin with no tag and no word of the system's, as those do that a program sends by itself (a task's end, a message of another program). A tag that nobody knows yet is one: what cannot be told is no person's. What another conversation sent has no tag in front, and a head of its own. Never the words
  if (typeof input.prompt === 'string') {
    if (typeof input.permission_mode === 'string' && /^[A-Za-z]{1,30}$/.test(input.permission_mode)) out['X-VibeSpace-Mode'] = input.permission_mode;
    if (!/^(?:<[A-Za-z]|[[]SYSTEM |Another Claude session )/.test(input.prompt.trimStart())) out['X-VibeSpace-Prompt'] = 'plain';
  }
  if (process.platform !== 'linux') return out;
  try {
    const { readFileSync, statSync } = await import('node:fs'), list = [];
    let pid = process.ppid;
    for (; pid > 0 && list.length < 8; ) {
      const t = readFileSync('/proc/' + pid + '/stat', 'utf8'), f = t.slice(t.lastIndexOf(')') + 2).split(' ');
      let exe = ''; try { const st = statSync('/proc/' + pid + '/exe', { bigint: true }); exe = (st.dev.toString(16).padStart(8, '0') + st.ino.toString(16)).slice(-40); } catch { }
      list.push(pid + ':' + f[19] + ':' + exe);
      pid = Number(f[1]) || 0;
    }
    if (list.length) out['X-VibeSpace-Parents'] = list.join(',') + (pid > 0 ? '' : '.');
  } catch { }
  return out;
}
/** …the digest is that of src/server/queued-wakes.js digestOf */
async function named(prompt) { if (process.env.VIBESPACE_PROMPT_DIGEST) try { console.error('vibespace-hook: prompt ' + (await import('node:crypto')).createHash('sha256').update(prompt).digest('hex').slice(0, 24)); } catch { } }
/** …AND WHOSE WORDS THEY ARE, for the hub to say who began this turn (src/server/prompt-begins.js): how long they are and their digest, that of src/sent-provenance.js, and whether they are the program's own notice of a job of its. Never the words. In a header of its own: the same ask has the one word of whose() too */
function begins(prompt) {
  if (typeof prompt !== 'string') return {}; const s = prompt.replace(/\s+/g, ' ').trim(); let a = 0x811c9dc5, b = 0x01000193 ^ s.length; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b ^ (c + i), 0x5bd1e995) >>> 0; }
  return s ? { 'X-VibeSpace-Prompt-Is': s.length + ':' + a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0') + (s.startsWith('<task-notification>') ? ':own' : '') } : {};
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
