'use strict';
/**
 * CAN THIS MACHINE KEEP A TERMINAL (row B-fb3d, 主开发 r15441 3 / r15465 B). SHARED and PURE: sh texts and their readers; it starts nothing.
 *
 * dtach holds a terminal's program on a paired machine (src/spawn/dial-hold.js). A machine without it runs the program as before, and the
 * program ends when the link drops: the person is told, with the command that cures it. VibeSpace installs no program of another maker there.
 *
 * ONE SEARCH, two readers: the terminal's own start (START, on the machine) and the device agent's fact (src/machine-probes.js dtachFact) run
 * the SAME text WITH THE SAME PATH (the agent hands its question the environment it starts a terminal with), so the row never says a machine
 * keeps its terminals where a start would not find the program, nor the other way round. The places in order: that PATH; the folders package
 * managers use (an agent started by launchd or systemd has a short PATH). NO LOGIN SHELL IS ASKED: a person's profile may start a program that
 * keeps the answer's pipe open, print, or ask for a passphrase, and a look before every start waits for all of it — the terminal would never
 * open. A dtach that only a login's PATH names, outside these folders, reads as none.
 *
 * THE FACT: { state, manager, root } — state 'yes' | 'no' | 'windows' (no dtach, and there is none to install: the terminal ends, plainly).
 * An agent older than the word says nothing: no fact, «not known», and nothing is drawn. An answer that is not one of ours is no fact either.
 * THE COMMAND a person copies comes from the closed table here by the manager's NAME: no text a machine sent is ever shown as a command.
 *
 * Gate: scripts/test-dtach-fact.mjs (fast) · scripts/test-dial-terminal-hold.mjs (the same text at a start).
 */
const PLACES = '"$HOME/.local/bin/dtach" "$HOME/bin/dtach" /opt/homebrew/bin/dtach /usr/local/bin/dtach /home/linuxbrew/.linuxbrew/bin/dtach /opt/local/bin/dtach "$HOME/.nix-profile/bin/dtach" /run/current-system/sw/bin/dtach';
// vs_dtach_find: DT = where dtach is, or ''. It runs nothing: a shell's own lookup and tests of files
const FIND_SH = `vs_dtach_find() {
  DT=$(command -v dtach 2>/dev/null)
  case "$DT" in /*) [ -x "$DT" ] && return 0;; esac
  for DT in ${PLACES}; do
    [ -x "$DT" ] && return 0
  done
  DT=; return 1
}`;
// the five managers this project installs it by (install.sh), in the order they are looked for. Homebrew asks for no password and refuses root
const INSTALL = Object.freeze({ brew: 'brew install dtach', 'apt-get': 'apt-get install -y dtach', dnf: 'dnf install -y dtach', yum: 'yum install -y dtach', pacman: 'pacman -S --noconfirm dtach' });
const MANAGERS = Object.freeze(Object.keys(INSTALL));
const lineOf = (manager, root) => (manager === 'brew' || root ? '' : 'sudo ') + INSTALL[manager];
// vs_dtach_how, asked with no dtach there: vs_ok = no | windows, vs_mgr = the package manager or '-', vs_who = root | user, vs_cmd = what a person
// types or ''. Names of our own: START runs the program from this very shell, and a variable the person exports keeps its value there
const HOW_SH = `vs_dtach_how() {
  vs_ok=no; vs_mgr=-; vs_who=user; vs_cmd=
  case "$(uname -s 2>/dev/null)" in MINGW*|MSYS*|CYGWIN*) vs_ok=windows; return 0;; esac
  if [ "$(id -u 2>/dev/null)" = 0 ]; then vs_who=root; fi
  for vs_pm in ${MANAGERS.join(' ')}; do
    if [ "$vs_pm" = brew ] && [ $vs_who = root ]; then continue; fi
    if command -v "$vs_pm" >/dev/null 2>&1; then vs_mgr=$vs_pm; break; fi
    if [ "$vs_pm" = brew ]; then for vs_pb in /opt/homebrew/bin/brew /usr/local/bin/brew /home/linuxbrew/.linuxbrew/bin/brew; do if [ -x "$vs_pb" ]; then vs_mgr=brew; fi; done; fi
    if [ $vs_mgr = brew ]; then break; fi
  done
  case "$vs_mgr.$vs_who" in
${MANAGERS.flatMap((m) => ['user', ...(m === 'brew' ? [] : ['root'])].map((w) => `    ${m}.${w}) vs_cmd='${lineOf(m, w === 'root')}';;`)).join('\n')}
  esac
}`;
/** the agent's question: one line of answer */
const PROBE = `${FIND_SH}
${HOW_SH}
if vs_dtach_find; then echo 'VS-DTACH yes - user'; else vs_dtach_how; echo "VS-DTACH $vs_ok $vs_mgr $vs_who"; fi`;
/** THE SENTENCE a person reads, one for the window (src/spawn/dial-hold.js WORDS) and the installers, about `what`. «New terminals»: one that runs
 *  already ends with its link though dtach is installed meanwhile. Behind `no` stands «: <the command>», nothing after it (a person copies it), or «.» */
const SAY = Object.freeze({
  no: (what) => `this machine has no dtach: ${what} ends if the connection drops. To keep programs running in new terminals, install dtach`,
  windows: (what) => `on Windows ${what} ends if the connection drops.`,
});

const STATES = Object.freeze(['yes', 'no', 'windows']);

/** any value a machine sent → the fact, or null (not one of ours: not known). Only closed words leave this function */
function factOf(v) {
  if (!v || typeof v !== 'object' || !STATES.includes(v.state)) return null;
  const no = v.state === 'no', root = no && v.root === true;
  return { state: v.state, manager: no && MANAGERS.includes(v.manager) && !(root && v.manager === 'brew') ? v.manager : null, root };
}
/** the PROBE's stdout → the fact, or null: it did not answer */
function factFromOut(stdout) {
  const m = /^VS-DTACH (yes|no|windows) (\S+) (root|user)\s*$/m.exec(String(stdout || ''));
  return m ? factOf({ state: m[1], manager: m[2], root: m[3] === 'root' }) : null;
}
/** the command to copy, or '' (no manager of ours there) — the same line the window says */
const installLine = (fact) => { const f = factOf(fact); return f && f.manager ? lineOf(f.manager, f.root) : ''; };
/** what a person's screen is handed for one machine: { state, command } — null while it is not known, and for a machine that has dtach */
function rowOf(fact) {
  const f = factOf(fact);
  return f && f.state !== 'yes' ? { state: f.state, command: installLine(f) } : null;
}
/** the pairing installer's last line (src/agentd/setup-mode.js `--setup terminals`), ASCII for a Windows console: the window's sentence, said of the
 *  machine — '' where it can keep them, and where it did not answer */
function installerLine(fact) {
  const f = factOf(fact);
  if (!f || f.state === 'yes') return '';
  const what = 'a program in a terminal opened from VibeSpace', cmd = installLine(f);
  return f.state === 'windows' ? SAY.windows(what) : SAY.no(what) + (cmd ? `: ${cmd}` : '.');
}
const same = (a, b) => JSON.stringify(factOf(a)) === JSON.stringify(factOf(b));

module.exports = { PLACES, FIND_SH, HOW_SH, PROBE, SAY, STATES, MANAGERS, INSTALL, factOf, factFromOut, installLine, installerLine, rowOf, same };
