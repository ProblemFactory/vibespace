'use strict';
// THE HOOK's COMMAND as the register writes it into a CLI's settings (lane card-door-in-chat, 主开发 r9286 — B-1bdf's Windows
// ground, its first unit). PURE, no require: the generated register (src/server/agent-tool-generators.js →
// data/bin/vibespace-hook-register.mjs) embeds this FILE's TEXT, as it embeds the applier's.
//   hookCommandOf(node, hook, platform) → the command string
// ON EVERY MACHINE BUT WINDOWS the command is TODAY's bytes, byte for byte: the node quoted as JSON, a blank, the hook's path as it is
// (a changed spelling would make every paired machine's hooks row read «changed» for nothing). ONE exception, cured in one line: a
// path that holds a blank (a home such as /Users/user W, or a hub's checkout under such a folder). Today's spelling splits it in two
// words there, the node is handed a script that does not exist, and every hook fails as a non-blocking error; it is now written in
// single quotes. Only such a machine's bytes change, and its hooks never ran. Any other character the shell reads (a quote, a $, a
// backtick) stays as today's spelling reads it: said, not cured.
// ON WINDOWS the vendor runs a hook's shell form in Git Bash (Claude Code's hooks reference, «Exec form and shell form»), and Bash
// reads a non-quoted backslash as its escape character (the GNU Bash reference, «Escape Character»): a path spelled with backslashes
// and not quoted names a file that does not exist, and the hook never runs. There both paths are written with FORWARD SLASHES, the
// node's quoted as JSON (as today), the hook's in SINGLE quotes (a blank, a `$`, a backtick held as they are; a quote of its own as '\'').
const sq = (p) => "'" + String(p).replace(/'/g, "'\\''") + "'";
function hookCommandOf(node, hook, platform) {
  if (platform !== 'win32') return JSON.stringify(node) + ' ' + (/\s/.test(hook) ? sq(hook) : hook);
  const fwd = (p) => String(p).replace(/\\/g, '/');
  return JSON.stringify(fwd(node)) + ' ' + sq(fwd(hook));
}

module.exports = { hookCommandOf };
