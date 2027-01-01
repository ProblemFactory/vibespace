'use strict';
// WHICH PATHS A COMMAND NAMES, AS IT IS WRITTEN (row B-5418, 主开发 r19983 and r19988). PURE, CJS. A program says with its ask the path that it stopped for (`blocked_path`), and of two in a line the one that weighs more; but «cd .git && rm -r hooks» it only calls a line that changes folder. So the line is read once more here, for the names in it that say what runs or what is allowed (src/team-approval.js GUARDED).
//   words      each word that may be a path, for a look at the disk: «rm» and «install» name nothing that is there, and cost a look (src/server/team-line-read.js touches)
//   names      every piece of a name in the whole text, also in what the splitter does not read, in quotes and inside another program's line («python3 -c "open('.git/config', 'w')"»). One too many is the person's, one too few is a yes for what nobody saw
//   patterns   what the shell makes names of: «.g*/hooks», «.{git,husky}»
const { splitShell } = require('./agent-tool-rules.js');

/** the words behind the signs that are no part of a path: a redirection, an option's own name, a name given a value, two in one with a colon, and the «@» of a program that is handed a file («curl -d @.npmrc») */
function bare(word) {
  const out = []; for (const piece of String(word).split(/[<>&|]+/).filter(Boolean)) {
    const opt = /^--?[\w-]+=(.*)$/s.exec(piece) || /^[A-Za-z_]\w*=(.*)$/s.exec(piece); const v = opt ? opt[1] : piece; if (/^-/.test(v)) { if (!opt && /^-[A-Za-z]./.test(v) && !v.startsWith('--')) out.push(v.slice(2)); continue; }   // («-C.git», «-o.npmrc»)
    for (const x of [v, ...(v.includes(':') ? v.split(':') : [])]) out.push(x, ...(x.startsWith('@') ? [x.replace(/^@+/, '')] : []));
  }
  return out.filter(Boolean);
}
const tokens = (text) => String(text).split(/[^\w.~/@+-]+/).filter(Boolean);
function wordsOf(command, depth = 0) {
  const parts = depth > 4 ? null : splitShell(command), out = new Set(); if (!parts) return [...new Set(tokens(command).flatMap(bare))];
  for (const p of parts) p.words.forEach((w, i) => { if (i && /\s/.test(w)) for (const x of wordsOf(w, depth + 1)) out.add(x); for (const x of bare(w)) out.add(x); });
  return [...out];
}
/** the names in a text, piece by piece */
const namesIn = (text) => [...new Set(tokens(text).flatMap((x) => x.split('/')).map((x) => x.replace(/^[@+-]+/, '')).filter(Boolean))];

/** «a{b,c}» is «ab» and «ac»; a row of signs («{1..5}») is any one of them. More than sixty are any name at all */
function spread(word) {
  const all = [word]; for (;;) {
    const i = all.findIndex((w) => /\{[^{}]*\}/.test(w)); if (i < 0) return all; const w = all[i], m = /\{([^{}]*)\}/.exec(w), put = (x) => w.slice(0, m.index) + x + w.slice(m.index + m[0].length);
    all.splice(i, 1, ...(m[1].includes(',') ? m[1].split(',') : [m[1].includes('..') ? '?' : m[1]]).map(put)); if (all.length > 60) return ['.*'];
  }
}
const QUOTED = /'[^']*'|"(?:\\.|[^"\\])*"/gs, named = (x) => new RegExp(`^${x.replace(/\[[^\]]*\]/g, '?').replace(/[.+^$()|{}\\[\]]/g, '\\$&').replace(/\*+/g, '.*').replace(/\?/g, '.')}$`, 'i');
/** the patterns of a line, each a test for a name. Only such as begin with a dot: «*» leaves out the names that do. In quotes the shell makes nothing of them, but a whole line may stand there («sh -c "…"») */
function patternsIn(text, depth = 0) {
  const t = String(text), out = t.replace(QUOTED, ' ').split(/[\s;|&<>()=:]+/).filter((w) => /[*?[{]/.test(w)).flatMap(spread).flatMap((w) => w.split('/')).map((x) => x.replace(/^[@+-]+/, '')).filter((x) => /^\../.test(x)).map(named);
  return depth > 4 ? out : [...out, ...(t.match(QUOTED) || []).filter((q) => /\s/.test(q)).flatMap((q) => patternsIn(q.slice(1, -1), depth + 1))];
}
/** what a step names, by its tool → { words, whole: those that are a path for sure, text: all in which a name may stand, patterns } */
function ofStep({ tool, command = '', input = null } = {}) {
  if (tool === 'Bash') { const text = String(command).replace(/\$(?:HOME\b|\{HOME\})/g, '~'); return { words: wordsOf(text), whole: [], text, patterns: patternsIn(text) }; }
  const i = input && typeof input === 'object' ? input : {}, of = (...l) => l.filter((x) => typeof x === 'string' && x), whole = of(i.file_path, i.path, i.notebook_path), sought = of(tool === 'Grep' ? i.glob : i.pattern), words = [...whole, ...(tool === 'Grep' ? [] : sought)], text = [...whole, ...sought].join(' ');   // (what Grep looks for is no path)
  return { words, whole, text, patterns: patternsIn(sought.join(' ')) };
}
module.exports = { ofStep, namesIn, patternsIn };
