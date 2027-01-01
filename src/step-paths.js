'use strict';
// WHICH PATHS A COMMAND NAMES, AS IT IS WRITTEN (row B-5418, 主开发 r19983 and r19988). PURE, CJS. A program says with its ask the path that it stopped for (`blocked_path`), and of two in a line the one that weighs more; but «cd .git && rm -r hooks» it only calls a line that changes folder. So the line is read once more here, for the names in it that say what runs or what is allowed (src/team-approval.js GUARDED).
//   words   each word that may be a path, for a look at the disk: «rm» and «install» name nothing that is there, and cost a look (src/server/team-line-read.js touches)
//   names   every piece of a name in the whole text, also in what the splitter does not read, in quotes and inside another program's line («python3 -c "open('.git/config', 'w')"»). One too many is the person's, one too few is a yes for what nobody saw
const { splitShell } = require('./agent-tool-rules.js');

/** the words behind the signs that are no part of a path: a redirection, an option's own name, a name given a value, two in one with a colon */
function bare(word) {
  const out = []; for (const piece of String(word).split(/[<>&|]+/).filter(Boolean)) {
    const opt = /^--?[\w-]+=(.*)$/s.exec(piece) || /^[A-Za-z_]\w*=(.*)$/s.exec(piece); const v = opt ? opt[1] : piece; if (/^-/.test(v)) { if (!opt && /^-[A-Za-z]./.test(v) && !v.startsWith('--')) out.push(v.slice(2)); continue; }   // («-C.git», «-o.npmrc»)
    out.push(v, ...(v.includes(':') ? v.split(':') : []));
  }
  return out.filter(Boolean);
}
const tokens = (text) => String(text).split(/[^\w.~/@+-]+/).filter(Boolean);
function wordsOf(command, depth = 0) {
  const parts = depth > 4 ? null : splitShell(command), out = new Set(); if (!parts) return tokens(command);
  for (const p of parts) p.words.forEach((w, i) => { if (i && /\s/.test(w)) for (const x of wordsOf(w, depth + 1)) out.add(x); for (const x of bare(w)) out.add(x); });
  return [...out];
}
/** the names in a text, piece by piece */
const namesIn = (text) => [...new Set(tokens(text).flatMap((x) => x.split('/')).filter(Boolean))];
/** what a step names, by its tool → { words, whole: those that are a path for sure, text: all in which a name may stand } */
function ofStep({ tool, command = '', input = null } = {}) {
  if (tool === 'Bash') return { words: wordsOf(command), whole: [], text: String(command) };
  const i = input && typeof input === 'object' ? input : {}, of = (...l) => l.filter((x) => typeof x === 'string' && x), whole = of(i.file_path, i.path, i.notebook_path), words = [...whole, ...of(i.pattern)]; return { words, whole, text: words.join(' ') };
}
module.exports = { ofStep, namesIn };
