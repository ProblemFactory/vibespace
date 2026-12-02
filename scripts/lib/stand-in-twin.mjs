// THE STAND-IN TWIN (主开发 r7813 (2), row B-98ea lane A). A suite's stand-in answers IN THE REAL SHAPE: an answer another module's
// exported maker can build is built by that maker (never typed); an answer typed by hand — its module exports no maker, or its maker
// builds it only inside a whole keeper / runtime / store — is pinned HERE to the real function's text: every field the stand-in
// types is named in the real function's own body (its first line, found ONCE, to the line that closes it at its own indent). When
// the real answer's text moves, the twin is red by name and the stand-in follows it. The class it closes: test-browser-peer-door's
// stand-in dialog answer left out the passkey block the real one always sends, and the suite stayed green while lane A's door
// refused every linked ask. PURE: reads files, runs nothing.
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
  for (let k = 1; k < ls.length; k++) if (ls[k].startsWith(ind + '}') && !ls[k].startsWith(ind + ' ')) return ls.slice(0, k + 1).join('\n');
  return ls[0];
}

/** a field named in a body: `field:` · `field,` · `field }` (shorthand) · `{ field` */
const named = (body, f) => new RegExp(`(^|[^\\w.$'"])${f}\\s*[:,}]|\\{\\s*${f}\\b`).test(body);

/** rows: [{ what, file, at, fields }] → the problems, each named (an empty list is green) */
export function standInTwins(repo, rows) {
  const problems = [];
  for (const r of rows) {
    let text = '';
    try { text = fs.readFileSync(path.join(repo, r.file), 'utf8'); } catch { problems.push(`${r.what}: ${r.file} cannot be read`); continue; }
    const n = text.split(r.at).length - 1;
    if (n !== 1) { problems.push(`${r.what}: the real maker's anchor is found ${n} times in ${r.file} (${JSON.stringify(r.at.slice(0, 70))})`); continue; }
    const body = realBodyOf(text, r.at);
    const missing = (r.fields || []).filter((f) => !named(body, f));
    if (missing.length) problems.push(`${r.what}: the stand-in types ${missing.map((f) => `«${f}»`).join(', ')}, which the real one (${r.file}) does not answer`);
  }
  return problems;
}

/** a stand-in no leg reaches: it answers NOTHING typed — a call throws by name (a leg that starts to reach it must build it) */
export const neverReached = (what) => () => { throw new Error(`${what}: a stand-in no leg of this suite reaches was called — build its answer by its module's maker, or pin it with a twin`); };
