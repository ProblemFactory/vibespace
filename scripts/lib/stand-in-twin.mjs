// THE STAND-IN TWIN (主开发 r7813 (2) / r7853 (4), row B-98ea lane A). A suite's stand-in answers IN THE REAL SHAPE: an answer another
// module's exported maker can build is built by that maker (never typed); an answer typed by hand — its module exports no maker, or
// its maker builds it only inside a whole keeper / runtime / engine — is pinned HERE to the real function's text, BOTH WAYS:
//   · every field the stand-in's answer carries is named in the real function's own body (its first line, found ONCE, to the line
//     that closes it at its own indent) — a field the real one never answers is red;
//   · every field of the row's `required` list (the fields the real answer of that kind ALWAYS carries, each named in the real body
//     too) is carried by the stand-in's answer — a field the stand-in LEAVES OUT is red. That was the fault the twin exists for:
//     test-browser-peer-door's stand-in dialog answer left out the passkey block the real one always sends, and the suite stayed
//     green while lane A's door refused every linked ask.
// The row hands the stand-in's ANSWER itself (the suite calls its own stand-in), never a list typed beside it. PURE: reads files.
import fs from 'node:fs';
import path from 'node:path';

/** the real function's own text: from its anchor (found once) to the line that closes it at the anchor line's indent; an anchor
 *  whose line does not open a block is its line (a one-line function, an object member) */
export function realBodyOf(text, at) {
  const i = text.indexOf(at);
  if (i < 0) return null;
  const lineStart = text.lastIndexOf('\n', i) + 1;
  const ls = text.slice(lineStart).split('\n'), ind = /^\s*/.exec(ls[0])[0];
  if (!/\{\s*(\/\/.*)?$/.test(ls[0])) return ls[0];
  for (let k = 1; k < ls.length; k++) if (ls[k].startsWith(ind + '}')) return ls.slice(0, k + 1).join('\n');
  return ls[0];
}

/** a field named in a body: `field:` · `field,` · `field }` (shorthand) · `{ field` */
const named = (body, f) => new RegExp(`(^|[^\\w.$'"])${f}\\s*[:,}]|\\{\\s*${f}\\b`).test(body);
/** the fields an answer carries (an array, a string, null: none — its rows pin only that the real function stands) */
export const fieldsOf = (answer) => (answer && typeof answer === 'object' && !Array.isArray(answer) ? Object.keys(answer) : []);

/** rows: [{ what, file, at, answer, required }] → the problems, each named (an empty list is green) */
export function standInTwins(repo, rows) {
  const problems = [];
  for (const r of rows) {
    let text = '';
    try { text = fs.readFileSync(path.join(repo, r.file), 'utf8'); } catch { problems.push(`${r.what}: ${r.file} cannot be read`); continue; }
    const n = text.split(r.at).length - 1;
    if (n !== 1) { problems.push(`${r.what}: the real maker's anchor is found ${n} times in ${r.file} (${JSON.stringify(r.at.slice(0, 70))})`); continue; }
    const body = realBodyOf(text, r.at);
    const typed = fieldsOf(r.answer), required = Array.isArray(r.required) ? r.required : [];
    const extra = typed.filter((f) => !named(body, f));
    if (extra.length) problems.push(`${r.what}: the stand-in answers ${extra.map((f) => `«${f}»`).join(', ')}, which the real one (${r.file}) does not answer`);
    const unreal = required.filter((f) => !named(body, f));
    if (unreal.length) problems.push(`${r.what}: the twin requires ${unreal.map((f) => `«${f}»`).join(', ')}, which the real one (${r.file}) does not answer — the list is wrong`);
    const left = required.filter((f) => !typed.includes(f));
    if (left.length) problems.push(`${r.what}: the stand-in LEAVES OUT ${left.map((f) => `«${f}»`).join(', ')}, which the real answer always carries`);
  }
  return problems;
}

/** a stand-in no leg reaches: it answers NOTHING typed — a call throws by name (a leg that starts to reach it must build it) */
export const neverReached = (what) => () => { throw new Error(`${what}: a stand-in no leg of this suite reaches was called — build its answer by its module's maker, or pin it with a twin`); };
