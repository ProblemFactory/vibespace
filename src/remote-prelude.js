'use strict';
/**
 * THE PATH OF A REMOTE COMMAND, THE TEXT ALONE (row B-6631: moved out of src/remote-shell.js, word for word, so that the device agent may carry it without the builders of the starts beside it). PURE: it
 * asks for nothing. src/remote-shell.js hands every name of it on; why there is one of it, and what drifted before, stands at the head of that file.
 *   who asks here: src/program-facts.js (which agent programs stand on a machine, run by that machine's own agent too). Everybody else asks src/remote-shell.js.
 */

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

module.exports = { REMOTE_PRELUDE, TOOLS_ON_PATH, nodeFinder, buildRemoteShellPrelude };
