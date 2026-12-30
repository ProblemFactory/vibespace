// A SUITE WITH A STAND-IN OF AN AGENT PROGRAM PROVES THAT NO REAL ONE IS IN REACH (主开发 r19540, lanes bl-design + bl-ci). A suite lays a small
// script under an agent program's name (claude, codex, gemini, agy, opencode) into its scratch and hands a search path on that finds it there. The
// same path mostly holds the machine's own program folders too: a real program there would run wherever the stand-in is not laid down yet, is taken
// away, or stands behind it. So the suite asks this check ONCE, before it starts anything, with the names it declares:
//     standInsOnly({ names: ['opencode'], searchPath: env.PATH, roots: [ROOT] });
// (pathWithout makes the machine's part of that path: its folders without such a program)
// A finding ends the suite red by name, and nothing was started. No line of it names a folder of the machine: how many, and which kind.
//   · names       the declared programs, a literal list: the census in scripts/ci.mjs reads it beside the row's `standIn`
//   · searchPath  the path the suite hands on, a string or a list of them (a login shell of the suite that sets its own path is one more)
//   · roots       the suite's own scratch folders; all that lies in them is the suite's
// WHAT IS A FINDING, for each folder of the path:
//   real     a folder outside the roots holds an entry of a declared name (whatever it is: a link that leads nowhere today is one too)
//   link     an entry of such a name inside the roots leads to something outside them: that is no stand-in
//   unread   the folder is no absolute path, or cannot be read: nobody can say what it holds. (A folder that does not exist holds nothing.)
// A folder is judged by where it REALLY lies: a link inside the roots to a folder of the machine is a folder of the machine.
// Test: scripts/test-standin-reach.mjs (each finding made, the end of a whole suite run as a child).
import fs from 'node:fs';
import path from 'node:path';

const GONE = new Set(['ENOENT', 'ENOTDIR']);
const inside = (roots, p) => roots.some((r) => p === r || p.startsWith(r + path.sep));

/** The machine's search path without the folders that would be a finding: one that holds an entry of a declared name, that nobody can read, or that is no
 *  absolute path. Node's own folder may go with them (npm lays programs beside it): start a hub by process.execPath, never by the word «node». */
export function pathWithout(names, searchPath = process.env.PATH || '') {
  return searchPath.split(path.delimiter).filter((d) => { if (!path.isAbsolute(d)) return false; try { const held = fs.readdirSync(d); return !names.some((n) => held.includes(n)); } catch { return false; } }).join(path.delimiter);
}

/** What stands in the way: [{ name, kind: 'real' | 'link' | 'unread', at }] — `at` is the folder's place in the path (counted from 1), never its name. */
export function standInReach({ names, searchPath, roots }) {
  for (const [what, list] of [['names', names], ['roots', roots]]) if (!Array.isArray(list) || !list.length || !list.every((x) => typeof x === 'string' && x)) throw new TypeError(`standInReach: ${what} is a list of words, and not an empty one`);
  if (names.some((n) => n.includes('/'))) throw new TypeError('standInReach: a name is a program\'s name, no path');
  const paths = Array.isArray(searchPath) ? searchPath : [searchPath];
  if (!paths.length || !paths.every((p) => typeof p === 'string' && p)) throw new TypeError('standInReach: searchPath is the path that the suite hands on, or a list of them');
  const own = roots.map((r) => fs.realpathSync(r)), found = [], seen = new Set();
  paths.flatMap((p) => p.split(path.delimiter)).forEach((dir, i) => {
    if (seen.has(dir)) return; seen.add(dir);
    const say = (kind, name = null) => found.push({ name, kind, at: i + 1 });
    if (!path.isAbsolute(dir)) return say('unread');   // an empty or a relative one: the folder that a child happens to stand in
    let real, held;
    try { real = fs.realpathSync(dir); held = new Set(fs.readdirSync(real)); } catch (e) { return GONE.has(e.code) ? undefined : say('unread'); }
    for (const name of names) {
      if (!held.has(name)) continue;
      if (!inside(own, real)) { say('real', name); continue; }
      let to; try { to = fs.realpathSync(path.join(real, name)); } catch (e) { if (!GONE.has(e.code)) say('unread', name); continue; }   // a stand-in's link whose end is not laid down yet
      if (!inside(own, to)) say('link', name);
    }
  });
  return found;
}

const WORDS = { real: (f) => `a real «${f.name}» lies in reach`, link: (f) => `the «${f.name}» of the scratch is a link to one outside it`, unread: () => 'a folder cannot be read, so nobody can say what it holds' };

/** The one call of a suite, before its first start. A finding: one red line each, the closing line, and the end of the process with 1 (no door of its own: a suite cannot soften it). Nothing found: one ✓ line, and it goes on. */
export function standInsOnly({ names, searchPath, roots }) {
  const found = standInReach({ names, searchPath, roots });
  if (!found.length) { console.log(`  ✓ only stand-ins of ${names.join(', ')} are in reach of what this suite starts`); return true; }
  for (const f of found) console.error(`  ✗ ${WORDS[f.kind](f)} (folder ${f.at} of the search path that this suite hands on)`);
  console.log('  NOTHING WAS STARTED: this suite runs with stand-ins only');
  console.log(`\n${found.length} FAILED (0 passed)`);
  process.exit(1); return false;
}
