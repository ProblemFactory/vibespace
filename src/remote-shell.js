'use strict';
/**
 * ONE source of truth for the remote shell prelude (CS unification, 2.274.0).
 *
 * WHY: every remote command VibeSpace runs — session spawns (ssh terminal /
 * ssh chat / dial terminal / dial chat), capability probes, agentd bootstrap,
 * the usage-scan harvest — has to fix up the same two things first, because a
 * non-login `ssh host cmd` shell inherits almost no PATH:
 *   1. `$HOME/.local/bin` on PATH (where the native claude installer puts the
 *      binary, and where our own tools land)
 *   2. nvm sourced (the #1 cause of "node: not found" on developer machines —
 *      nvm.sh is only loaded by interactive login shells)
 * That string was COPY-PASTED into ~10 call sites, and the copies drifted:
 * the audit found spawn builders whose prelude had fallen behind the others.
 * A divergent prelude is a remote-only bug generator — the exact class the
 * owner asked to eliminate. Change it HERE and every caller gets it.
 *
 * NOTE the POSIX constraint: the spawn shell is often dash (Debian's /bin/sh),
 * where `nvm.sh` sourcing silently does nothing. That is why nodeFinder()
 * exists as well (2.244.4, userN's Novita chicken-and-egg): it locates node
 * without any shell-specific machinery and exports its dir onto PATH.
 */

const { HANDED_MARK, markOf } = require('./conversation-env.js');   // PURE: the computed mark (B-ba47's follow-up)
const RC = require('./remote-command.js');   // B-3972 unit 2 (主开发 r14384 / r14388): the save script's decode lines, the one builder's own

/** PATH + nvm — the base every remote command needs. */
const REMOTE_PRELUDE = 'export PATH="$HOME/.local/bin:$PATH"; [ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh" >/dev/null 2>&1; ';

/**
 * POSIX node finder (2.244.4): PATH → newest nvm → common absolute paths.
 * Sets VS_NODE and (when found) prepends its dir to PATH, which also revives
 * every `#!/usr/bin/env node` agent tool on a dash host. Emit this BEFORE any
 * command that needs node when the shell may not be bash.
 */
/** B-3972 (ii-c)'s second follow (主开发 r11981 (A), THE LAW M1: WHAT STARTED AT THE RELEASE STILL STARTS). Under plain sh the version
 *  manager's script does nothing, so the finder's first rung (`command -v node`) found a SYSTEM node where the release's login shell
 *  had the manager's first on PATH: a distribution's old node beside the manager then failed the keeper. THE MANAGER's RUNG: where
 *  the manager's own folder stands and the node found is NOT one of its own, the manager's NEWEST BY NUMBER (each part compared as a
 *  number, never as text — v20 after v9, read by the shell's own glob, parameter words and test) takes over BY THE BAR BELOW: only
 *  where it raises the node. Not always the default the person chose there: the difference from the release, said in the kb. Where
 *  no manager's folder stands, the release's rungs run as they were (one test more, no program more). On the dial road a node the agent HANDED
 *  stays first. Alphabet: no «!», one line (the builder's script). r11993: the loop runs INSIDE a command substitution whose errors are
 *  silenced and prints the winner — a login shell that refuses an unmatched glob (native zsh, the manager's folder empty) ends only that
 *  subshell, never the line (the release's own rung kept its glob so too).
 *  r12036 (M), THE BAR: THE RUNG ONLY EVER RAISES THE NODE (under sh a start never gets a node older than the one the release would
 *  have run there). (a) Where the manager ITSELF loaded in this shell (its own function stands: `command -v nvm` answers), the rung is
 *  skipped — the node on PATH is then the manager's own choice, its «system» default included: the release's node, exactly. (b) Else
 *  its newest takes over only where no node is on PATH, or where it is STRICTLY NEWER BY NUMBER than the node on PATH: that node's
 *  own version is read ONCE (one program, and only where the folder holds a candidate), by the same shape test (vs_p) and the same
 *  compare (vs_g) as the folders'; a version that cannot be read so leaves the PATH node where it is. Every part, a folder's or the
 *  PATH node's, passes a DIGITS-ONLY test (vs_n: one to four digits, a pattern with no «!») BEFORE any compare — a test builtin reads
 *  more than digits as a number (bash's reads « 99» as 99), and a part is never more than a short number to it. Where no manager's
 *  folder stands nothing more starts. */
function nvmNewest(agentNode) {
  return 'if [ -d "$HOME/.nvm/versions/node" ]; then '
    + 'case "$VS_NODE" in "$HOME"/.nvm/versions/node/*' + (agentNode ? '|"${vs_a:-vs-none}"' : '') + ') ;; *) '   // the agent's handed node stays (never an empty match)
    + 'command -v nvm >/dev/null 2>&1 || { '   // r12036 (M)(a): the manager loaded in this shell — the node on PATH is its own choice
    + 'vs_b="$(exec 2>/dev/null; '   // r11993: the loop in its own subshell, its errors silenced (its functions die with it)
    + 'vs_n() { case "$1" in ([0-9]|[0-9][0-9]|[0-9][0-9][0-9]|[0-9][0-9][0-9][0-9]) ;; (*) return 1;; esac; }; '   // balanced patterns: a case inside $( ) parses on every sh
    + 'vs_p() { case "$1" in (*.*.*) ;; (*) return 1;; esac; vs_1=${1%%.*}; vs_r=${1#*.}; vs_2=${vs_r%%.*}; vs_3=${vs_r#*.}; vs_3=${vs_3%%[-+]*}; '
    + 'vs_n "$vs_1" && vs_n "$vs_2" && vs_n "$vs_3"; }; '
    + 'vs_g() { [ "$1" -gt "$4" ] || { [ "$1" -eq "$4" ] && { [ "$2" -gt "$5" ] || { [ "$2" -eq "$5" ] && [ "$3" -gt "$6" ]; }; }; }; }; '
    + 'vs_b=; vs_1b=-1; vs_2b=-1; vs_3b=-1; '
    + 'for vs_d in "$HOME"/.nvm/versions/node/v*; do [ -x "$vs_d/bin/node" ] && vs_p "${vs_d##*/v}" && vs_g "$vs_1" "$vs_2" "$vs_3" "$vs_1b" "$vs_2b" "$vs_3b" || continue; '
    + 'vs_b=$vs_d; vs_1b=$vs_1; vs_2b=$vs_2; vs_3b=$vs_3; done; '
    + 'if [ -n "$vs_b" ] && [ -n "$VS_NODE" ]; then vs_o="$("$VS_NODE" --version </dev/null)"; '   // (M)(b): the PATH node's own version, read ONCE
    + 'vs_p "${vs_o#v}" && vs_g "$vs_1b" "$vs_2b" "$vs_3b" "$vs_1" "$vs_2" "$vs_3" || vs_b=; fi; '   // strictly newer, or the PATH node stays
    + 'printf %s "$vs_b")"; '
    + '[ -n "$vs_b" ] && VS_NODE="$vs_b/bin/node"; };; esac; fi; ';
}
function nodeFinder({ agentNode = false } = {}) {
  // B-b83c: on the DIAL road the agent's own node comes FIRST — handed in the run's env as VS_AGENT_NODE (an argv-safe value,
  // never spliced into this text), a FILE that runs; where the shell has cygpath (Git Bash, MSYS2) a drive path is turned into the
  // shell's own spelling (/c/…), so the release's last step (its folder on PATH, for THIS run only: the agent's own program — the
  // hook register — nothing of the person's) reads it whole. None handed ⇒ this text is byte for byte the release's
  return (agentNode ? 'VS_NODE=""; if [ -n "$VS_AGENT_NODE" ]; then vs_a="$VS_AGENT_NODE"; command -v cygpath >/dev/null 2>&1 && vs_a="$(cygpath -u "$vs_a" 2>/dev/null || printf %s "$vs_a")"; [ -f "$vs_a" ] && [ -x "$vs_a" ] && VS_NODE="$vs_a"; fi; [ -z "$VS_NODE" ] && ' : '')
    + 'VS_NODE="$(command -v node 2>/dev/null)"; '
    + nvmNewest(agentNode)
    + '[ -z "$VS_NODE" ] && VS_NODE="$(ls -1 "$HOME"/.nvm/versions/node/*/bin/node 2>/dev/null | sort | tail -1)"; '
    + 'if [ -z "$VS_NODE" ]; then for vs_c in /usr/local/bin/node /usr/bin/node /opt/homebrew/bin/node "$HOME/.local/bin/node"; do [ -x "$vs_c" ] && VS_NODE="$vs_c" && break; done; fi; '
    + '[ -n "$VS_NODE" ] && export PATH="$(dirname "$VS_NODE"):$PATH"; ';
}

/** The agent-tool dir onto PATH — spelled ONCE (test-remote-shell's drift
 *  guard fails a hand-written copy in ws-create). */
const TOOLS_ON_PATH = 'export PATH="$HOME/.vibespace/bin:$PATH"; ';

/**
 * THE remote prelude, ONE composition: `REMOTE_PRELUDE → nodeFinder → tools`.
 * The ORDER is load-bearing (design-browser-takeover §4, T2): the node finder
 * PREPENDS node's directory — on an nvm/npm-global host that is exactly the
 * directory holding the real browser CLI — so the tools dir must be prepended
 * LAST to stay first on PATH, or the `agent-browser` shim VibeSpace ships
 * there (the agent's only road is `vibespace-browser`) would be shadowed by
 * the binary it exists to hide. Three ws-create builders once hand-wrote the
 * tools prepend, one of them BEFORE the finder.
 * @param {object} [o]
 * @param {boolean} [o.toolsOnPath]  also put ~/.vibespace/bin on PATH (agent tools) — LAST, so first
 * @param {boolean} [o.withNodeFinder] the POSIX node finder (before the tools)
 * @returns {string} a `;`-terminated shell prefix
 */
function buildRemoteShellPrelude({ toolsOnPath = false, withNodeFinder = false } = {}) {
  let s = REMOTE_PRELUDE;
  if (withNodeFinder) s += nodeFinder();
  if (toolsOnPath) s += TOOLS_ON_PATH;
  return s;
}

/** Ambient long-lived-token strip (B-211a 2.267.0 ⑦): an inherited
 *  CLAUDE_CODE_OAUTH_TOKEN in a host profile has TOP credential precedence
 *  and silently re-bills every remote session. It had to be HAND-ADDED to
 *  all five command builders once — the drift generator buildRemoteExec
 *  exists to kill. Deliberate oat spawns re-add theirs via tokenAssign. */
const AMBIENT_OAT_UNSET = 'unset CLAUDE_CODE_OAUTH_TOKEN CLAUDE_CODE_OAUTH_TOKEN_FILE_DESCRIPTOR 2>/dev/null; ';

/**
 * THE remote spawn command line (CS separation, 2.279.0). Five builders in
 * ws-handler assembled `cd + prelude + unset + tokens + exec env …` by hand
 * with drifting copies (two of them included REMOTE_PRELUDE twice; a new
 * security prefix meant editing five sites). One composition now; every
 * difference is a NAMED parameter:
 *  - pre:        transport prelude (ra.prelude / REMOTE_PRELUDE + tools PATH)
 *  - browser:    the agent browser's HOST-DECIDED user-data-dir rung
 *                (browser-profiles.remoteBrowserPrelude, r3): a shell fragment
 *                that reads that machine's own config AFTER the `cd` (so
 *                `./agent-browser.json` is the session's directory) and exports
 *                AGENT_BROWSER_PROFILE only when the config names a profile —
 *                the one shape where the names alone make two browsers collide.
 *                Placed after `pre` because it needs the host's PATH, before
 *                `resolve`/the token reads because it is not one of them.
 *  - resolve:    extra resolution snippet (dial pty's shellResolve)
 *  - tokenAssign/acctEnv: secret-by-$(cat) assignments — NEVER values in argv
 *  - parts:      PRE-QUOTED env pairs + argv tokens (caller owns quoting)
 *  - tail:       verbatim suffix instead of argv (the keeper runTail)
 */
function buildRemoteExec({ cwd, shq, pre = '', browser = '', resolve = '', tokenAssign = '', acctEnv = '', parts = [], tail = '' }) {
  return `cd ${shq(cwd)} 2>/dev/null; ` + sessionCwdExport(cwd, shq) + pre + browser + resolve + AMBIENT_OAT_UNSET + tokenAssign + acctEnv
    + `${HANDED_MARK}=${shq(markOf(remoteWrittenNames({ parts, tokenAssign, acctEnv, browser })))} `
    + 'exec env ' + parts.join(' ') + tail;
}

/** Does the program that stands there not come before `since`? Its own word for it, the first three numbers wherever they stand in its first line that has them («1.19.6», «opencode v2.7.0»); one that names none, and 0.0.0, a
 *  build of somebody's own, is taken for a new one. A shell condition; '' where `since` is no version. The hub's rule for this machine: src/cli-copies.js olderThan */
const notOlderThere = (cmd, since) => {
  const v = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(since)); if (!v) return '';
  return `${cmd} --version </dev/null 2>/dev/null | awk 'n == 0 && match($0, /[0-9]+\\.[0-9]+\\.[0-9]+/) { n = 1; split(substr($0, RSTART, RLENGTH), p, "."); at = p[1] * 1000000 + p[2] * 1000 + p[3]; old = (at > 0 && at < ${v[1] * 1e6 + v[2] * 1e3 + +v[3]}) } END { exit old ? 1 : 0 }'`;
};
/** THE FIRST WORDS OF A TERMINAL'S LINE ON ANOTHER MACHINE, for a program that takes other ones from one version on (`from`: src/adapters/acp.js): which of the two, its own shell asks the very program that starts. → { pre: goes
 *  into the `browser` slot of buildRemoteExec (behind the `cd` and the PATH, and what it exports is in the mark), cmd: the program with those words behind it; the rest of the line follows as ever }. Each word is a variable
 *  of that shell alone, so none is read as shell text. What stands there of the names it would set is that machine's own, and stays: said in the terminal */
function headThere({ since, head = [], args = [], env = [] }, cmd) {
  const is = cmd ? notOlderThere(cmd, since) : '', n = Math.max(head.length, args.length); if (!is) return { pre: '', cmd: [cmd, ...head.map(shqSh)].join(' ') };
  const names = Array.from({ length: n }, (_, i) => `vs_h${i}`), set = (list) => names.map((v, i) => `${v}=${i < list.length ? shqSh(list[i]) : ''}; `).join('');
  const lay = env.map(({ name, value }) => `if [ -z "\${${name}:-}" ]; then ${name}=${shqSh(value)}; export ${name}; else echo 'vibespace: ${name} stands on this machine: what was picked is not handed to the program by it' >&2; fi; `).join('');
  return { pre: `if ${is}; then ${set(args)}${lay}:; else ${set(head)}:; fi; `, cmd: cmd + names.map((v) => ` \${${v}:+"$${v}"}`).join('') };
}

/** THE WORD OF THE SERVER A PROGRAM OPENS FOR ITSELF, for a chat that runs on another machine: made THERE, by its shell, new at each start and in that shell's environment alone; never carried from here, in no argument and
 *  no line that anybody keeps. `env` = the start's names, where the program's descriptor says which variable it reads (`ownWord`, src/harnesses/acp.js; the wrapper has the same rule for this machine: data/bin/acp-wrapper.js
 *  ownWord), `cmd` = the program as the start spells it. The person's own word there, by any of its names, stands. A program older than `since` gets none, for it could not speak with its own server; one that does not say its
 *  version is taken for a new one. It rides in the `browser` slot of buildRemoteExec, behind the `cd` and the PATH, so its name is in the mark. '' where there is nothing to make */
function ownWordThere(env, cmd) {
  const names = String((env && env.ACP_WEBUI_OWN_WORD) || '').split(' ').filter((n) => /^[A-Z][A-Z0-9_]*$/.test(n)), since = notOlderThere(cmd, (env && env.ACP_WEBUI_OWN_WORD_SINCE) || '0.0.0');
  if (!names.length || !cmd || !since) return '';
  const [n, ...more] = names;
  return `if [ -z "\${${n}:-}" ] && ${since}; then `
    + `vs_w=${more.length ? `"\${${more[0]}:-}"` : ''}; [ -n "$vs_w" ] || vs_w="$(od -An -N32 -tx1 /dev/urandom 2>/dev/null | tr -d ' \\n')"; `
    + `if [ -n "$vs_w" ]; then ${n}="$vs_w"; export ${n}; else echo 'vibespace: this machine gave no random bytes: the program starts without a word of its own' >&2; fi; unset vs_w; fi; `;
}

/** THE ACCOUNT ASSIGNMENT SHAPES of the remote roads, ONE spelling each (B-ba47 pick B's re-land, 主开发 r1043 item 4: the class
 *  leg drives these, never pairs of its own): the folder an account lives in, double-quoted so a `$HOME/…` expands on the far
 *  side; a secret read from its 0600 file by $(cat), never a value in argv. Both ride buildRemoteExec's acctEnv / tokenAssign. */
const acctFolderAssign = (envVar, dir) => `${envVar}="${dir}" `;
const acctSecretAssign = (name, file) => `${name}="$(cat "${file}")" `;
/** WHICH ACCOUNT A CHAT THAT STILL RUNS THERE WAS STARTED ON (row B-fb3d, 主开发 r16850 (2)), read on that machine: sh text, `vs_rec_acct <record>`, the record a
 *  device agent keeps of a pipe chat (its start line, as JSON). It reads back the two shapes above and nothing else, where buildRemoteExec writes them: between
 *  the unset and the mark, beside the run's own token and editor (a folder's name or a prompt that quotes such a line holds no mark of this form: its quotes are
 *  escaped). ONE word: the account's id · `-` = the line names none, the machine's own login · `?` = not known (an older hub's line, the old keeper's record,
 *  which holds only the program after its `--`, two accounts, a folder that is no account's, any other text there). Never a folder, a file name or a piece of the record */
const RUN_ACCOUNT_FN = `vs_rec_acct() {
  vs_ra=$(sed -n "s/.*${AMBIENT_OAT_UNSET.replace(/[/.]/g, '\\$&')}\\(.*\\)${HANDED_MARK}='[A-Za-z0-9_,]*' exec env .*/=\\1/p" "$1" 2>/dev/null | head -n 1 | sed -e 's/VIBESPACE_SESSION_TOKEN=\\\\"[$](cat \\\\"[^"]*\\\\")\\\\" //' -e 's/EDITOR=\\\\"[^"]*\\\\" //')
  case "$vs_ra" in '') echo '?'; return 0 ;; '=') echo '-'; return 0 ;; esac
  vs_ra=$(printf '%s\\n' "$vs_ra" | sed -n -e 's/^=[A-Za-z_][A-Za-z0-9_]*=\\\\"[$]HOME\\/\\.vibespace\\/[A-Za-z0-9_-]*\\/\\([a-z][a-z]*-[0-9a-f][0-9a-f]*\\)\\\\" $/\\1/p' -e 's/^=[A-Za-z_][A-Za-z0-9_]*=\\\\"[$](cat \\\\"[^"]*\\/\\.vibespace\\/\\([a-z][a-z]*-[0-9a-f][0-9a-f]*\\)\\.key\\\\")\\\\" $/\\1/p')
  echo "\${vs_ra:-?}"
}`;
/** THE KEEPER ROAD'S TAIL (ssh chat's keeper fallback): ` node <keeper> run <sid> __VS_OFFSET__` — a resume — or with ` -- <cmd> …`
 *  a start (`cmd` = the program and its args, each already quoted by the caller). */
const keeperRunTail = ({ sid, shq, cmd = null }) => ` node "$HOME/.vibespace/bin/vibespace-remote-keeper" run ${shq(sid)} __VS_OFFSET__ --caps mayrun` + (cmd ? ' -- ' + cmd.join(' ') : '');   // B-0bd4 U2 (r7574 (1)): the hub's wrappers read the may-live sentinel

/** THE REMOTE ROADS' MARK (B-ba47's follow-up, 主开发 r979): the names THIS command writes into the remote child's env — the cwd
 *  export, the token / account `$(cat)` assignments, the browser prelude's export, every pre-quoted `NAME=` pair before the
 *  program — handed to the child as VIBESPACE_HANDED (names only, never a value), so a suite run inside that remote
 *  conversation drops exactly them. The remote machine's own environment is that machine's, never marked. */
const ASSIGNED_RE = /(?:^|[\s;])([A-Za-z_][A-Za-z0-9_]*)=/g;
function remoteWrittenNames({ parts = [], tokenAssign = '', acctEnv = '', browser = '' } = {}) {
  const names = ['VIBESPACE_SESSION_CWD'];
  for (const p of parts || []) { const m = /^'?([A-Za-z_][A-Za-z0-9_]*)=/.exec(String(p)); if (!m) break; names.push(m[1]); }
  for (const t of [tokenAssign, acctEnv]) for (const m of String(t || '').matchAll(ASSIGNED_RE)) names.push(m[1]);
  for (const m of String(browser || '').matchAll(/\bexport\s+([A-Za-z_][A-Za-z0-9_]*)/g)) names.push(m[1]);
  return names;
}

/** lane L r5 F3 — THE SESSION'S DIRECTORY, EXPORTED beside the `cd` (the
 *  browser tool's write fence: `vibespace-browser` confines a file write to
 *  VIBESPACE_SESSION_CWD, /tmp and ~/Downloads, and with the variable absent
 *  only to the last two — the invoking shell's cwd is where the agent stands,
 *  never what the session is). The value is the session's OWN cwd field — the
 *  one this line `cd`s into, host label already stripped by ws-create —, spelled
 *  as the `cd` spells it (quoted by the caller's shq; a `cd` that fails leaves a
 *  fence on a directory that does not exist, which admits nothing). Structural:
 *  all five remote builders compose this function, so no transport can omit it
 *  (the local twin rides ws-create's r6Argv — test-architecture §59). */
function sessionCwdExport(cwd, shq) {
  return `VIBESPACE_SESSION_CWD=${shq(cwd)}; export VIBESPACE_SESSION_CWD; `;
}

/** B-b83c: the agent's OWN node as the hub read it from the hello (`nodePath`) — a PATH, never a display string: absolute (POSIX
 *  `/…`, or a drive `X:\…` / `X:/…`), no control or direction-changing format character, at most 1024 characters; a drive path given forward slashes (a word
 *  the device's sh runs as a path, never a name it searches PATH for). Anything else — an older agent says none — ⇒ null. PURE. */
function agentNodeOf(info) {
  const p = info && typeof info.nodePath === 'string' ? info.nodePath : '';
  if (!p || p.length > 1024 || /[\u0000-\u001f\u007f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/.test(p)) return null;   // control + direction-changing format characters
  if (/^[A-Za-z]:[\\/]/.test(p)) return info.platform === 'win32' ? p.replace(/\\/g, '/') : null;   // a drive path only from a Windows agent
  return p.startsWith('/') ? p : null;
}

/** B-bcb8's save unit (主开发 r5816 / r5824 / r5900): THE ONE REMOTE COMMAND OF A PERSON's SAVE over ssh — its quoting and its shell
 *  (POSIX `sh -c '…'` whatever the login shell is) live HERE, beside the prelude, under test-remote-shell's drift guard. PURE: the file,
 *  the byte count, a random suffix, the ONE sync helper's line (src/install-slot.js SYNC_FILE) and, on the hub's second send, the
 *  direct write's why → the command. ITS LAW: a dropped link never touches the person's file; a save the release made is never refused.
 *  - QUOTING (shqSh): a quote rides as '"'"' and a backslash as '"\\"', so the command holds no `\'` and no `\\` — the two escapes a
 *    FISH login reads inside single quotes (fish 3.7.1) — and the file rides as an ARGUMENT (`… sh home <rest>` for `~/…`, `… sh path
 *    <file>`), never inside the script: one quoting level.
 *  - THE SAFE ROAD, only for a NEW file or a PLAIN one: regular, ours (`ls -lnid`'s numeric owner = `id -u`), writable by us, one link,
 *    no mark (its mode word just 10 characters: GNU «+» an ACL, «.» a label, a Mac's «@» xattrs; no xattr at all where getfattr is
 *    there — on Linux its exit too: a getfattr that fails says nothing, the copy road, as the device judges; never a BusyBox ls, which shows no ACL; its FOLDER unmarked too: a default ACL would reach the temp) — a temp beside it
 *    (CLOSED, umask 077 — a new file's under the person's umask, no chmod), the bytes COUNTED, its data synced (sync_file, before the
 *    chmod: BusyBox's sync reads the file; a sync that FAILS never renames — the copy road below, as the release wrote), the group kept
 *    (`chgrp`), THEN the mode put back from the mode word (a chgrp clears set-uid / set-gid; they are never re-armed), the file checked unchanged (its inode; a new
 *    one still absent: else refused, «save again»), renamed → «VS-SAVE-SAFE» (a rename said failed that did happen: SAFE too).
 *  - EVERY OTHER CASE: the bytes cross into a CLOSED temp on that machine (beside the file, else $TMPDIR / /tmp), are counted THERE,
 *    and are copied INTO the file by a copy on that machine (`{ opened=1; cat <&3; } > "$f"`: the counted temp held open, opened before the file) —
 *    its inode, links, label, marks and owner stand → «VS-SAVE-LOCAL» (said by nobody). A file it may not write: the release's own
 *    refusal, before anything (`true >> "$f"`). Its sync is asked where it can be read, and never turns a landed save into «not saved».
 *  - NO ROOM, MEASURED where it can be: a temp beside the file that cannot take the bytes says how many it did take (p): the
 *    release's own write fits only if the new bytes ≤ p + the file's own blocks (`du -k`) — quotas and snapshots counted, which df
 *    never sees — so «VS-SAVE-AGAIN no-room p» (the file untouched; the hub sends the bytes ONCE more by the direct write), else
 *    refused, the file as it was. A copy that would not fit (`df -Pk`: «Available», a negative one counted, root given its reserve —
 *    1024-blocks less Used — plus the file's own blocks): the temp beside the file removed, which proves the direct write fits —
 *    «AGAIN no-room», never a refusal; a temp in $TMPDIR proves nothing there: measured again once it is gone, refused only if the
 *    bytes still do not fit. A measure that reads nothing (df's 1024-blocks 0, du's 0 for a file that is not empty) is «cannot
 *    measure» (r6035 (b)): written as the release wrote — a cut there is said: «torn» on the copy road, the direct write's own word on the direct one. A copy whose OPEN of the file fails is «as it was» by that fact alone — the copy never
 *    ran (`{ opened=1; cat <&3; } > "$f"`: POSIX 2.8.1, a redirection error with a compound command does not exit the shell; the
 *    group never runs) — never a guess from size or time; a new file's empty one removed. The DIRECT write says the same way when it BEGAN and did
 *    not end (`VS-SAVE-CUT` on stderr: the hub words «may be incomplete»), and says `VS-SAVE-OPEN` (stderr) only once its open of the
 *    file SUCCEEDED (a send that said it and no last word ended inside the write: UNKNOWN, «may be incomplete»; an open refused — a
 *    read-only or append-only file — is the machine's own refusal, the file as it was: r6174 (a)).
 *  - KNOWN BEFORE THE BYTES ARE TAKEN (r6174): where the room is measured and a temp beside the file cannot fit while the release's
 *    own write can (the file's own blocks counted), the temp is dropped and the direct write is made IN THE FIRST SEND, the bytes still
 *    on its input — never a second send on what is left of the bound. A copy that fails anyway (a quota) →
 *    «VS-SAVE-AGAIN torn» (the counted temp kept where the hub cannot be told: the only whole copy); the second send mends it, or
 *    says the file may be incomplete. An empty new file made for the copy is removed again on any of these.
 *  - Never the safe road where no mark can be seen: a BusyBox ls, a Linux without getfattr (user xattrs: GNU ls shows none), an
 *    MSYS / Git Bash / Cygwin shell (Windows ACLs).
 *  - NO TEMP POSSIBLE at all: the direct write (where it fits), its count checked → «VS-SAVE-DIRECT no-temp» (the hub says a direct
 *    write once a machine, where the page shows it).
 *  - A SIGNAL ends the save where it stands (its traps, set before the temp is made, remove it and exit: a trap's action is an eval),
 *    and a closed channel never kills it before its EXIT trap (SIGPIPE ignored: a write to it fails, the script goes on to its exit). */
const shqSh = (s) => `'${String(s).replace(/[\\']/g, (c) => (c === '\\' ? `'"\\\\"'` : `'"'"'`))}'`;
/** B-3972 unit 2 (主开发 r14384 / r14388): THE SAVE's FIVE VALUES, each ONE encoded argument of the one builder (src/remote-command.js) —
 *  the road word (home | path), the file (its part after «~/» on the home road), the byte count, the temp's random tag, the direct-road
 *  word; the count, the tag and the word bounded here as at the release (they rode the script's text then) */
function saveArgsOf({ file, bytes, rnd, direct = null }) {
  const s = String(file), n = Math.max(0, Math.trunc(Number(bytes) || 0));
  const R = String(rnd || '').replace(/[^0-9a-f]/g, '').slice(0, 24) || '0', D = String(direct || '').replace(/[^a-z-]/g, '').slice(0, 24);
  const [road, part] = s === '~' ? ['home', ''] : s.startsWith('~/') ? ['home', s.slice(2)] : ['path', s];
  return [road, part, String(n), R, D];
}
/** THE SAVE's FIXED SCRIPT (B-3972 unit 2): the tree's text only — ONE line (its parts joined by «; »), no «!» (each of the release's
 *  sixteen is rewritten EQUAL: a test's negation by vs_nt (the test's three answers kept: 0 ↔ 1, an error stays 2), a command's by
 *  vs_no (the shell's own «!»), a compound's by if/then :/else, the digits case by its two edge cases and a loop of the shell's
 *  own trims, no outside program — the table in the unit's line), its five values its ARGUMENTS (saveArgsOf), the bytes alone on its input */
function saveScriptOf({ syncFile } = {}) {
  const script = [
    "trap '' PIPE",
    String(syncFile || 'sync_file() { :; }'),
    'vs_no() { if "$@"; then return 1; fi; return 0; }',
    'vs_nt() { "$@"; case $? in 0) return 1 ;; 1) return 0 ;; esac; return 2; }',
    `${RC.decodeArg('m', 1)}; ${RC.decodeArg('fp', 2)}; ${RC.decodeArg('n', 3)}; ${RC.decodeArg('R', 4)}; ${RC.decodeArg('D', 5)}`,
    'case $m in home) f=$HOME${fp:+/$fp} ;; *) f=$fp ;; esac; case $f in -*) f=./$f ;; esac',
    'd=$(dirname -- "$f"); mkdir -p -- "$d" || exit 1',
    'cnt() { wc -c < "$1" | tr -d " "; }',
    'mkc() { ( umask 077; set -C; : > "$1" ) 2>/dev/null; }',
    'mko() { ( set -C; : > "$1" ) 2>/dev/null; }',
    'modeoct() { o=0; i=1; for w in 256 128 64 32 16 8 4 2 1; do i=$((i+1)); c=$(printf "%s" "$1" | cut -c"$i"); case $c in [rwxst]) o=$((o+w)) ;; esac; done; printf "%o" "$o"; }',
    'ino() { set -f; set -- $(ls -id -- "$1" 2>/dev/null); set +f; printf "%s" "${1-}"; }',
    'mw() { set -f; set -- $(ls -lnd -- "$1" 2>/dev/null); set +f; printf "%s" "${1-}"; }',
    'fkb() { du -k -- "$f" 2>/dev/null | awk \'{print $1; exit}\'; }',
    "room() { set -f; set -- $(df -Pk -- \"$d\" 2>/dev/null | awk 'NR==2{for(i=2;i<=NF;i++) if ($i ~ /^[0-9]+%$/) {print $(i-3), $(i-2), $(i-1); exit}}'); set +f; vs_nt [ \"${1-}\" = 0 ] || return 0; a=${3-}; if [ \"$(id -u)\" = 0 ] && [ -n \"${2-}\" ]; then a=$(( $1 - $2 )); fi; h=0; vs_nt [ -f \"$f\" ] || h=$(fkb); vs_nt [ -s \"$f\" ] || vs_nt [ \"${h:-0}\" = 0 ] || return 0; case \"${a#-}:$h\" in :*|*:) return 0 ;; esac; dg=\"${a#-}:$h\"; while [ -n \"$dg\" ]; do case $dg in [0-9:]*) dg=${dg#?} ;; *) return 0 ;; esac; done; mz=1; [ $(( (n + 1023) / 1024 )) -le $(( a + h )) ]; }",
    'noroom() { [ -z "${nf-}" ] || rm -f -- "$f"; echo "that machine could not hold the new bytes beside the file: the file is as it was" >&2; exit 1; }',
    'lnk=; if [ -L "$f" ]; then r=$( { realpath "$f" || readlink -f "$f"; } 2>/dev/null | head -n 1); if [ -n "$r" ] && [ -e "$r" ]; then f=$r; d=$(dirname -- "$f"); else lnk=1; fi; fi',
    'os=$(uname -s 2>/dev/null); bb=; gf=; case $(ls --help 2>&1) in *BusyBox*) bb=1 ;; esac; case $os in MINGW*|MSYS*|CYGWIN*) bb=1 ;; Linux) if command -v getfattr >/dev/null 2>&1; then gf=1; else bb=1; fi ;; esac; dm=$(mw "$d")',
    'safe=; o=; g=; i0=; if [ -z "$D" ] && [ -z "$lnk" ] && [ -w "$d" ]; then if vs_nt [ -e "$f" ] && vs_nt [ -L "$f" ]; then safe=new; elif [ -z "$bb" ] && [ "${#dm}" -eq 10 ] && [ -f "$f" ] && vs_nt [ -L "$f" ] && [ -w "$f" ]; then set -f; set -- $(ls -lnid -- "$f"); set +f; if [ "${#2}" -eq 10 ] && [ "$3" = 1 ] && [ "$4" = "$(id -u)" ] && { if [ -n "$gf" ]; then gx=$(getfattr -m - -- "$f" 2>/dev/null) && [ -z "$gx" ]; else [ -z "$(getfattr -m - -- "$f" 2>/dev/null)" ]; fi; }; then safe=plain; i0=$1; o=$(modeoct "$2"); g=$5; fi; fi; fi',
    `t=; own=; bs=; copying=; trap '[ -z "$own" ] || [ -n "$copying" ] || rm -f -- "$t"' EXIT; trap '[ -z "$own" ] || [ -n "$copying" ] || rm -f -- "$t"; exit 1' HUP INT TERM`,
    `if [ -z "$D" ]; then t="$d/.vs-save-$R"; { if [ "$safe" = new ]; then mko "$t"; else mkc "$t"; fi; } && own=1 && bs=1 || { safe=; t="\${TMPDIR:-/tmp}/.vs-save-$R"; mkc "$t" && own=1 || t=; }; fi`,
    'if [ -n "$bs" ]; then mz=; if room && [ -n "$mz" ] && [ $(( (n + 1023) / 1024 )) -gt "$a" ]; then rm -f -- "$t"; own=; t=; bs=; D=no-room; fi; fi',
    'if [ -z "$t" ]; then [ -n "$D" ] || room || noroom; opened=; if { opened=1; echo VS-SAVE-OPEN >&2; cat; } > "$f"; then :; else [ -z "$opened" ] || echo VS-SAVE-CUT >&2; exit 1; fi; if [ -f "$f" ] && [ -r "$f" ]; then [ "$(cnt "$f")" -ge "$n" ] || { echo "the direct write stopped short" >&2; echo VS-SAVE-CUT >&2; exit 1; }; sync_file "$f" || true; fi; echo "VS-SAVE-DIRECT ${D:-no-temp}"; exit 0; fi',
    'if cat > "$t"; then :; else p=$(cnt "$t" 2>/dev/null); rm -f -- "$t"; own=; h=0; vs_nt [ -f "$f" ] || h=$(fkb); if [ -n "$bs" ]; then if [ -s "$f" ] && [ "${h:-0}" = 0 ]; then :; else [ "$n" -le $(( ${p:-0} + ${h:-0} * 1024 )) ] || noroom; fi; else room || noroom; fi; echo "VS-SAVE-AGAIN no-room ${p:-0}"; exit 0; fi',
    '[ "$(cnt "$t")" -eq "$n" ] || { echo "the save did not arrive whole: the file is as it was" >&2; exit 1; }',
    'exec 3< "$t" || exit 1; ti=$(ino "$t")',
    'if [ -n "$safe" ]; then sok=1; vs_nt [ -r "$t" ] || sync_file "$t" || sok=; if [ -n "$sok" ] && { [ "$safe" = new ] || { { [ -z "$g" ] || chgrp "$g" "$t" 2>/dev/null; } && chmod "$o" "$t"; }; }; then still=; if [ "$safe" = new ]; then [ -e "$f" ] || [ -L "$f" ] || still=1; else vs_nt [ "$(ino "$f")" = "$i0" ] || still=1; fi; [ -n "$still" ] || { echo "the file changed on that machine while this save was on its way: not saved, save again" >&2; exit 1; }; if mv -f -- "$t" "$f"; then echo VS-SAVE-SAFE; exit 0; fi; vs_nt [ "$(ino "$f")" = "$ti" ] || { own=; echo VS-SAVE-SAFE; exit 0; }; fi; fi',
    'nf=; [ -e "$f" ] || [ -L "$f" ] || nf=1; true >> "$f" || exit 1',
    'if vs_no room; then exec 3<&-; rm -f -- "$t"; own=; [ -n "$bs" ] || room || noroom; [ -z "$nf" ] || rm -f -- "$f"; echo "VS-SAVE-AGAIN no-room $n"; exit 0; fi',
    'opened=; copying=1; if { opened=1; cat <&3; } > "$f"; then :; else copying=; if [ -z "$opened" ]; then [ -z "$nf" ] || rm -f -- "$f"; echo "the file could not be opened for the copy: it is as it was" >&2; exit 1; fi; if echo "VS-SAVE-AGAIN torn"; then exec 3<&-; rm -f -- "$t"; own=; else own=; fi; exit 0; fi; copying=; if [ -f "$f" ] && [ -r "$f" ]; then sync_file "$f" || true; fi; echo VS-SAVE-LOCAL; exit 0',
  ].join('; ');
  return script;
}

/** THE WAYS TO THE DEVICE AGENT OF A MACHINE REACHED BY SSH (row B-0577). AGENT_STDIO is the agent's own bridge (src/agentd/agentd.js `--stdio`), which STARTS the agent where none
 *  runs. AGENT_REACH goes to the one that runs and starts nothing: with none there it ends with AGENT_NONE. AGENT_LOOK reads what is there and changes nothing: an agent that answers
 *  (`runs`), one that only lies there (`lies`), none; and whether the older keeper lies there. The socket is where the agent says it listens (src/sock-path.js WITNESS_NAME), else the
 *  natural place. Both ride the one builder, their program (AGENT_ASK) its argument; on a machine without node none runs. The program's home is that machine's own, read there.
 *  The way in tries for REACH_WAIT_MS: an agent that was just updated is not listening for a moment, and that is no machine without one */
const AGENT_AT = '$HOME/.vibespace/agentd/current/agentd.js', AGENT_NONE = 69, REACH_WAIT_MS = 3000;
const AGENT_ASK = `const f = require('fs'), look = process.argv[1] === 'look', t0 = Date.now(),
  d = process.env.HOME + '/.vibespace/agentd/state/';
(function go() {
  let s = d + 'agentd.sock', up = false, over = false;
  try { const w = f.readFileSync(d + 'socket-path', 'utf8').split('\\n')[0].trim(); if (w[0] === '/' && f.statSync(w).isSocket()) s = w; } catch (e) {}
  const c = require('net').connect(s), end = () => { if (over) return; over = true; if (up || look || Date.now() - t0 >= ${REACH_WAIT_MS}) process.exit(up ? 0 : ${AGENT_NONE}); setTimeout(go, 200); };
  c.on('connect', () => { up = true; if (look) process.exit(0); process.stdin.pipe(c); c.pipe(process.stdout); });
  c.on('error', end); c.on('close', end);
})();`;
const AGENT_STDIO = REMOTE_PRELUDE + `exec node "${AGENT_AT}" --stdio`;
const REACH_SCRIPT = `${RC.decodeArg('p', 1)}; ${buildRemoteShellPrelude({ withNodeFinder: true })}`;
const AGENT_REACH = RC.remoteCommand(REACH_SCRIPT + `[ -n "$VS_NODE" ] || exit ${AGENT_NONE}; exec "$VS_NODE" -e "$p"`, [AGENT_ASK]);
const AGENT_LOOK = REACH_SCRIPT + `if [ -n "$VS_NODE" ] && "$VS_NODE" -e "$p" look </dev/null 2>/dev/null; then echo AGENT:runs; elif [ -e "${AGENT_AT}" ]; then echo AGENT:lies; else echo AGENT:none; fi; `
  + '[ -e "$HOME/.vibespace/bin/vibespace-remote-keeper" ] && echo KEEPER:lies; true';
/** what the look said → { agent: 'runs' | 'lies' | 'none', keeper }, or null: it did not run to its end */
const agentLookOf = (out) => { const m = /^AGENT:(runs|lies|none)$/m.exec(String(out || '')); return m ? { agent: m[1], keeper: /^KEEPER:lies$/m.test(String(out)) } : null; };

module.exports = { REMOTE_PRELUDE, AGENT_STDIO, AGENT_REACH, AGENT_LOOK, AGENT_ASK, AGENT_NONE, agentLookOf, shqSh, saveScriptOf, saveArgsOf, TOOLS_ON_PATH, nodeFinder, agentNodeOf, buildRemoteShellPrelude, buildRemoteExec, ownWordThere, headThere, remoteWrittenNames, acctFolderAssign, acctSecretAssign, RUN_ACCOUNT_FN, keeperRunTail, AMBIENT_OAT_UNSET, sessionCwdExport };
