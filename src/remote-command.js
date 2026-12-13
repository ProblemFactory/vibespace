'use strict';
// B-3972 (主开发 r11638 / r11648, lane bl-scratch): THE ONE ROAD A COMMAND TAKES TO ANOTHER MACHINE's LOGIN SHELL.
//
// ssh hands its command string to the person's LOGIN SHELL on that machine ($SHELL -c <string>): sh, bash, zsh, dash or ksh, but also
// fish (which reads \' and \\ inside single quotes) or csh and tcsh (where a newline inside quotes is an error). A name inside that
// string is another party's text (a cloned repository, an unpacked archive), so NO BYTE OF A NAME MAY BECOME A SECOND COMMAND UNDER ANY
// LOGIN SHELL. The shape (r11648):
//   - THE SCRIPT is fixed text from the tree, run by sh: `sh -c '<script>' sh <arg>…`. Its alphabet is held here (scriptFault): no
//     newline, no «!», no NUL, no backslash before a quote or a backslash, none at its end. A quote in it rides as '\'' (the closing
//     quote, an escaped quote OUTSIDE the span, a new span): sh, fish and csh read that alike.
//   - EVERY NAME rides as ONE argument, ENCODED (encodeArg): each byte outside [A-Za-z0-9._/-] written as printf's %b octal form
//     \0ooo, inside plain single quotes. No quote, newline, «$», backquote, «!», «\'» or «\\» can stand in it, so every login shell
//     hands sh the same bytes. THE SCRIPT decodes each argument with decodeArg's line: v=$(printf %b. "$1"); v=${v%.} (the «.» keeps
//     a trailing newline that $(…) would strip; a DOT, below 0x30, because no double-byte encoding — GBK, GB18030, Big5, Shift-JIS —
//     reads it as a trail byte: an «x» there could join a name's last lead byte into one character under bash in such a locale, the
//     strip missing, the name arriving with an «x» added — 主开发 r11657 (2))
//   - THE LENGTH: a built command past MAX_COMMAND BYTES is refused BY NAME (remote_command_too_long), never cut — the script's alphabet
//     is printable ASCII (and a tab) and every encoded argument is ASCII, so its length in characters IS its length in bytes (r11657 (3)).
// PURE: no process, no file. The hub builds; the machine's sh runs it as it runs any command (nothing the signed agent bundles is here).
// scripts/test-remote-command.mjs holds every law here with its red, under every shell the test machines hold, and its census.

const MAX_COMMAND = 65536;   // under Linux's one-argument bound (MAX_ARG_STRLEN, 128 KiB: the login shell gets the command as ONE
                             // argument), OpenSSH's packet (256 KiB) and the device link's control line; a name of 255 bytes encodes
                             // to at most 1275 characters, a path of 4096 to at most 20480
const KEPT = /^[A-Za-z0-9._/-]$/;

const named = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

/** a name (a string, read as UTF-8, or a Buffer of any bytes) → its encoded text: [A-Za-z0-9._/-] as they are, every other byte \0ooo.
 *  A NUL cannot ride (no name holds one; sh's variables cannot): refused by name. */
function encodeArg(name) {
  const b = Buffer.isBuffer(name) ? name : Buffer.from(String(name ?? ''), 'utf8');
  if (b.includes(0)) throw named('remote_name_has_nul', 'a name holding a NUL byte cannot be handed to another machine — refused');
  let out = '';
  for (const c of b) {
    const ch = String.fromCharCode(c);
    out += c < 0x80 && KEPT.test(ch) ? ch : '\\0' + c.toString(8).padStart(3, '0');
  }
  return out;
}

/** why a script may not ride, or null. Its alphabet: printable ASCII and a tab (so the bound counts bytes); no newline, no carriage
 *  return, no «!», no NUL; no backslash before a quote or a backslash; no backslash at its end (it would meet the closing quote). */
function scriptFault(script) {
  const s = String(script ?? '');
  if (!s.trim()) return 'it is empty';
  if (/[^\x20-\x7e\t\n\r]/.test(s)) return 'it holds a character outside printable ASCII (its length in bytes must be its length in characters)';
  if (/[\n\r]/.test(s)) return 'it holds a newline (csh reads a newline inside quotes as an error): join its lines with «;»';
  if (s.includes('!')) return 'it holds a «!» (csh history)';
  if (s.includes('\0')) return 'it holds a NUL';
  if (/\\['\\]/.test(s)) return 'it holds a backslash before a quote or a backslash (fish reads \\\' and \\\\ inside single quotes)';
  if (s.endsWith('\\')) return 'it ends with a backslash';
  return null;
}

/** the script quoted for any login shell: its quotes as '\'' (never a backslash inside a span: scriptFault holds that) */
const quoteScript = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;

/** THE BUILDER: a fixed script and the names it is handed → the one command string a login shell receives. A script outside the
 *  alphabet throws (a fault of the tree, said by name); a command past MAX_COMMAND is refused by name, never cut. */
function remoteCommand(script, args = []) {
  const fault = scriptFault(script);
  if (fault) throw named('remote_script_refused', `a command for another machine was refused before it was sent: its script ${fault}`);
  const cmd = `sh -c ${quoteScript(script)} sh` + (args || []).map((a) => ` '${encodeArg(a)}'`).join('');
  if (cmd.length > MAX_COMMAND) {
    throw named('remote_command_too_long', `the command for that machine would be ${cmd.length} bytes, over the ${MAX_COMMAND} it may carry — refused, not cut (a name or a path too long to send)`, { status: 413, bytes: cmd.length, cap: MAX_COMMAND });
  }
  return cmd;
}

/** the script's line that decodes its n-th argument (1-based) into the variable v — `v=$(printf %b. "${n}"); v=${v%.}` */
const decodeArg = (v, n) => `${v}=$(printf %b. "\${${n}}"); ${v}=\${${v}%.}`;

/** THE ARGV SCRIPT: decodes every argument in place and runs them as one command (`exec "$@"`) — for a runner whose callers hand a
 *  program and its arguments (src/machine-mounts.js _run): the program and every argument ride encoded */
const ARGV_SCRIPT = 'for a in "$@"; do v=$(printf %b. "$a"); set -- "$@" "${v%.}"; shift; done; exec "$@"';   // the list is expanded once, before the loop: each original argument is read, its decoded form appended, the original shifted off

/** B-3972 unit (ii-a) (主开发 r11682, THE RUNNER LAST): is this string the builder's own form — `sh -c '<script>' sh` and its encoded
 *  arguments, nothing else? PARSED, never judged by a prefix: the script's quoted spans joined only by '\'' (it holds no backslash
 *  before a quote, so the join is unambiguous), its text inside scriptFault's alphabet, every argument [A-Za-z0-9._/-] or \0ooo
 *  inside plain quotes, the whole within MAX_COMMAND. A runner that takes only this form cannot hand a name to a login shell. */
function isBuilt(cmd) {
  if (typeof cmd !== 'string' || cmd.length > MAX_COMMAND || !cmd.startsWith("sh -c '")) return false;
  let i = 7, script = '';
  for (;;) {
    const j = cmd.indexOf("'", i);
    if (j < 0) return false;
    script += cmd.slice(i, j);
    if (cmd.startsWith("'\\''", j)) { script += "'"; i = j + 4; continue; }
    i = j + 1; break;
  }
  return scriptFault(script) === null && /^ sh(?: '(?:[A-Za-z0-9._/-]|\\0[0-7]{3})*')*$/.test(cmd.slice(i));
}

/** the runner's gate: the builder's form passes as it is; anything else is refused BY NAME before anything is sent */
function mustBeBuilt(cmd) {
  if (isBuilt(cmd)) return cmd;
  throw named('remote_command_unbuilt', 'a command for another machine was refused before it was sent: it was not made by the one builder (src/remote-command.js), so a name in it could reach that machine\'s login shell');
}

module.exports = { MAX_COMMAND, encodeArg, scriptFault, quoteScript, remoteCommand, decodeArg, ARGV_SCRIPT, isBuilt, mustBeBuilt };
