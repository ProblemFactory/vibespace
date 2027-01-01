'use strict';
// WHAT THE BOOK OF DECISIONS KEEPS OF AN ANSWER ON A CARD (src/trail.js, the act `answer`) — PURE. Whoever gave it, when, and: yes, always, in this folder, or no; and the tool it was asked for. NEVER A COMMAND LINE: a masker lets a password in one
// pass (`mysql -p…`, `docker login -p …`), so none is kept, masked or not. Of an «always» the program's own word as well (`npm`), read by the one reader of a shell's line (src/agent-tool-rules.js splitShell) behind any NAME=value in front of it,
// for that is where a secret stands, and only where it is 1 to 40 plain signs; and twelve signs of a hash of the rule, by which two answers can be told to be about the same one.
// AN «ALWAYS» STANDS NOWHERE HERE: the agent program keeps the rule in its own settings file, where a person may have taken it out since. The book says that it was allowed on that day.
const crypto = require('crypto');
const { splitShell, agentCommandText } = require('./agent-tool-rules.js');

const TOOL_RE = /^[\w.:-]{1,80}$/, PROGRAM_RE = /^[A-Za-z0-9._-]{1,40}$/, SETS_RE = /^[A-Za-z_]\w*\+?=/, PROGRAMS_MAX = 5;
/** the program that a shell's line runs first, by the last part of its path → 'npm' | null: none that can be told without a guess, or none of plain signs */
function programOf(line) {
  const segs = splitShell(String(line || '').replace(/:\*$/, '')), words = (segs && segs[0] && segs[0].words) || [], first = String(words.find((w) => !SETS_RE.test(w)) || ''), name = first.slice(first.lastIndexOf('/') + 1);
  return PROGRAM_RE.test(name) ? name : null;
}
/** ONE ANSWER AS A LINE HAS IT → { said: 'allow' | 'always' | 'folder' | 'deny', tool?, programs?, rule?, mode? }. `updates`: what goes to the program with it (Claude Code's own list, or the kind of the option of another program), `folder`: it was the press that lets it work in this folder */
function keptOf({ approved = false, tool = '', input = null, updates = [], folder = false } = {}) {
  const name = TOOL_RE.test(String(tool || '')) ? { tool: String(tool) } : {}; if (approved !== true) return { said: 'deny', ...name };
  const all = (Array.isArray(updates) ? updates : []).filter((u) => u && typeof u === 'object'), mode = all.filter((u) => u.type === 'setMode' && typeof u.mode === 'string' && TOOL_RE.test(u.mode)).map((u) => u.mode).pop();
  const rules = all.flatMap((u) => (Array.isArray(u.rules) ? u.rules : [])).filter((r) => r && typeof r === 'object').map((r) => ({ tool: String(r.toolName || ''), what: String(r.ruleContent || '') })), dirs = all.some((u) => u.type === 'addDirectories'), keeps = all.some((u) => !['setMode', 'addDirectories'].includes(u.type));
  const said = folder === true ? 'folder' : keeps ? 'always' : dirs ? 'folder' : 'allow', more = mode ? { mode } : {}; if (said !== 'always') return { said, ...name, ...more };
  const shell = rules.filter((r) => r.tool === 'Bash' && r.what).map((r) => r.what), programs = [...new Set((shell.length ? shell : rules.length ? [] : [agentCommandText(input)]).map(programOf).filter(Boolean))].slice(0, PROGRAMS_MAX);
  const rule = rules.length ? crypto.createHash('sha256').update(rules.map((r) => `${r.tool}(${r.what})`).sort().join('\n')).digest('hex').slice(0, 12) : null;
  return { said, ...name, ...(programs.length ? { programs } : {}), ...(rule ? { rule } : {}), ...more };
}

module.exports = { keptOf, programOf };
