'use strict';
// DOES A RULE OF SOMEBODY'S SPEAK OF THIS STEP: «ask me first», or «never»? (row B-5418.) PURE, CJS. A lead may say yes to what nobody is asked about (src/team-approval.js `ruled`); where a file of settings asks about it, or keeps it out, it is the person's. The programs say most of that beside their ask; this
// is the second look, in the files themselves (src/server/team-line-read.js asksFirst reads them), and it is wider than theirs on purpose: a rule that MAY be about it is one about it.
//   A COMMAND is asked part by part, and each part with every one of its tails: «sudo git push», «timeout 5 git push» and «bash -c "git push"» are all asked about as «git push». A line that the splitter does not read is «not known», but only where there is a rule about commands at all.
//   ANOTHER TOOL is asked by its name alone. Claude's rule for Read holds for Glob and Grep as well.
// → true · false · null: not known. The step: { tool: a name of Claude's, command: of a Bash }
const UN = require('./unasked.js');
const { splitShell } = require('./agent-tool-rules.js');

const READS = Object.freeze(['Read', 'Glob', 'Grep']), TAILS = 400;
const nameOf = (rule) => String(rule || '').trim().split('(')[0].trim(), like = (pattern, name) => new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*+/g, '.*')}$`).test(name);
/** the lines a command may be asked about as → [line] | null: not read */
function linesOf(command) {
  const parts = splitShell(command); if (!parts) return null; const out = [String(command)];
  for (const p of parts) for (let i = 0; i < p.words.length; i++) { if (out.length >= TAILS) return null; out.push(p.words.slice(i).join(' ')); if (i && /\s/.test(p.words[i])) { const inner = linesOf(p.words[i]); if (!inner) return null; out.push(...inner); } }
  return out;
}
/** `rules`: of the lists `ask` and `deny` of Claude's settings, as they stand there */
function claudeAsks(rules, { tool, command = '' }) {
  const list = (Array.isArray(rules) ? rules : []).filter((r) => typeof r === 'string' && r.trim());
  if (tool !== 'Bash') { const names = READS.includes(tool) ? READS : [tool]; return list.some((r) => { const n = nameOf(r); return !n || n.length > 200 || names.some((t) => like(n, t)); }); }
  const about = list.filter((r) => UN.asksAbout([r], '') || UN.asksCommands(r)); if (!about.length) return false;
  const lines = linesOf(command); return lines ? lines.some((l) => UN.asksAbout(about, l)) : null;
}
/** `files`: [{ text, got? }] of Codex's rules (.rules; `got`: taken apart already, src/unasked.js codexRules). One that holds more than can be read says nothing of what else it asks about */
function codexAsks(files, { tool, command = '' }) {
  const read = (Array.isArray(files) ? files : []).map((f) => (f.got || (typeof f.text === 'string' ? UN.codexRules(f.text) : { rules: [], odd: true }))), rules = read.flatMap((x) => x.rules), asks = rules.filter((r) => r.decision !== 'allow'), odd = read.some((x) => x.odd);
  if (tool !== 'Bash') return /^Web/.test(tool) && asks.some((r) => r.decision.startsWith('network')) ? true : odd ? null : false;
  const about = asks.filter((r) => Array.isArray(r.each)), parts = about.length || asks.length ? splitShell(command) : []; if (parts === null) return null;
  const tails = parts.flatMap((p) => p.words.map((_, i) => p.words.slice(i))), inner = parts.flatMap((p) => p.words.filter((w, i) => i && /\s/.test(w)));
  if (about.some((r) => tails.some((t) => r.each.every((place, i) => place.includes(t[i]))))) return true; if (asks.some((r) => !Array.isArray(r.each) && !r.decision.startsWith('network'))) return null;
  for (const w of about.length ? inner : []) { const v = codexAsks(files, { tool, command: w }); if (v !== false) return v; } return odd ? null : false;
}
module.exports = { claudeAsks, codexAsks };
