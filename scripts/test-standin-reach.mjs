#!/usr/bin/env node
// lane bl-design (主开发 r19540): A SUITE WITH A STAND-IN OF AN AGENT PROGRAM PROVES THAT NO REAL ONE IS IN REACH. scripts/lib/standin-reach.mjs over
// folders of this suite's own: nothing is started, no folder of the machine is read.
//   ① the suite's own stand-in, and folders that hold nothing of the name: no finding   ② a real one behind, before and beside the scratch
//   ③ a folder of the scratch that is a link to the machine's, an entry of the scratch that is a link out of it
//   ④ a folder that nobody can read, an empty and a relative one   ⑤ the one call: silent where all is well; else red by name, the end with 1, and no path in any line
//   ⑥ a call with nothing in it is refused   ⑦ the red copies: each rule left out, and the leg that then fails   ⑧ pathWithout: the machine's path without such folders
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { standInReach, standInsOnly, pathWithout } from './lib/standin-reach.mjs';
const { ok, report } = checker(), HERE = path.dirname(fileURLToPath(import.meta.url));
const TOP = fs.realpathSync(scratchDir('standin-reach')); process.on('exit', () => fs.rmSync(TOP, { recursive: true, force: true }));
const at = (...p) => path.join(TOP, ...p), dir = (...p) => { fs.mkdirSync(at(...p), { recursive: true }); return at(...p); }, put = (d, n) => { fs.writeFileSync(path.join(d, n), '#!/bin/sh\n', { mode: 0o755 }); return d; };
const ROOT = dir('suite'), BIN = put(dir('suite', 'bin'), 'opencode'), LATER = dir('suite', 'later');                 // the suite's scratch: a stand-in; a folder where one is laid down later
const BARE = put(dir('machine', 'bare'), 'node'), REAL = put(dir('machine', 'real'), 'opencode'), NEAR = put(dir('suite-of-another'), 'opencode');   // the machine: no such program; one; a neighbour whose name begins like the scratch
fs.symlinkSync(REAL, at('suite', 'linked')); const OUT = dir('suite', 'out'); fs.symlinkSync(path.join(REAL, 'opencode'), path.join(OUT, 'opencode'));
const OWN = dir('suite', 'own'); fs.symlinkSync(path.join(BIN, 'opencode'), path.join(OWN, 'opencode')); const SOON = dir('suite', 'soon'); fs.symlinkSync(at('suite', 'not-yet'), path.join(SOON, 'opencode'));
fs.symlinkSync(at('round'), at('round')); const DEAD = dir('machine', 'dead'); fs.symlinkSync(at('nowhere'), path.join(DEAD, 'opencode'));
const legsOf = (reach) => { const of = (searchPath, names = ['opencode'], roots = [ROOT]) => { try { return reach({ names, searchPath, roots }).map((f) => `${f.kind} ${f.name || ''} ${f.at}`.replace('  ', ' ')).join(', '); } catch (e) { return `threw ${e.name}`; } }, p = (...d) => d.join(path.delimiter); return [
  ['① the suite\'s own stand-in, a folder where it is laid down later, a link to it, a link whose end is not there yet, and the machine\'s folders without one', of(p(BIN, LATER, OWN, SOON, BARE, at('no-such-folder'))), ''],
  ['② a real one BEHIND the stand-in is a finding: it runs as soon as the stand-in is taken away', of(p(BIN, BARE, REAL)), 'real opencode 3'],
  ['② one before it too, a neighbour whose folder begins like the scratch, and an entry that leads nowhere today', of(p(REAL, BIN, NEAR, DEAD)), 'real opencode 1, real opencode 3, real opencode 4'],
  ['② each declared name for itself, and a name that is not declared is none', `${of(p(BIN, REAL), ['node', 'opencode'])} / ${of(p(BARE, REAL), ['node'])}`, 'real opencode 2 / real node 1'],
  ['② of a list of paths each is read, and a folder that stands twice is said once', of([p(BIN, BARE), p(BIN, REAL, REAL)]), 'real opencode 4'],
  ['③ a folder of the scratch that is a link to the machine\'s is the machine\'s', of(p(BIN, at('suite', 'linked'))), 'real opencode 2'],
  ['③ an entry of the scratch that is a link out of it is no stand-in', of(p(OUT)), 'link opencode 1'],
  ['④ a folder that cannot be read is said, never passed over', of(p(BIN, at('round'))), 'unread 2'],
  ['④ an empty and a relative folder: where a child happens to stand', of(`${BIN}::bin`), 'unread 2, unread 3'],
  ['⑥ no name, no root, no path, a path in the place of a name: refused', [of(BIN, []), of(BIN, ['opencode'], []), of(''), of(undefined), of(BIN, ['bin/opencode'])].join(', '), Array(5).fill('threw TypeError').join(', ')],
]; };
for (const [name, got, want] of legsOf(standInReach)) ok(got === want, name, { got, want });

// the call as a suite writes it, with the process's own end and the two writers held for its time
const call = (searchPath) => { const out = [], end = [], was = [process.exit, console.log, console.error]; let went = false;
  process.exit = (c) => { end.push(c); throw new Error('ended'); }; console.log = console.error = (l) => out.push(l);
  try { standInsOnly({ names: ['opencode'], searchPath, roots: [ROOT] }); went = true; } catch (e) { if (e.message !== 'ended') throw e; } finally { [process.exit, console.log, console.error] = was; }
  return { text: out.join('\n'), end: end.join(), went }; };
const well = call(BIN), ill = call([BIN, REAL, at('round')].join(path.delimiter));
ok(well.went && well.end === '' && /^  ✓ only stand-ins of opencode/.test(well.text), '⑤ all is well: one line, and the suite goes on', well);
ok(!ill.went && ill.end === '1' && ill.text.includes('  ✗ a real «opencode» lies in reach (folder 2 ') && ill.text.includes('  ✗ a folder cannot be read') && ill.text.includes('NOTHING WAS STARTED') && ill.text.endsWith('\n2 FAILED (0 passed)'), '⑤ a finding: a red line each, by name, the closing line, the process ended with 1, and nothing behind the call runs', ill);
ok(!ill.text.includes(TOP) && !well.text.includes(TOP), '⑤ no line names a folder');

// ⑧ the machine's path without them: what is left is no finding, in its order
const whole = [BARE, REAL, '', 'bin', at('round'), DEAD, at('no-such-folder'), OWN].join(path.delimiter), left = pathWithout(['opencode'], whole);
ok(left === BARE && standInReach({ names: ['opencode'], searchPath: [BIN, left].join(path.delimiter), roots: [ROOT] }).length === 0 && pathWithout(['no-such-program'], [BARE, REAL].join(path.delimiter)) === [BARE, REAL].join(path.delimiter),
  '⑧ pathWithout leaves out a folder with such a program (a dead link too), one nobody can read, an empty and a relative one, and keeps the rest', left.split(TOP).join('…'));

// ⑦ the red copies: one rule left out of a copy of the file, and exactly the leg that is about it fails
const text = fs.readFileSync(path.join(HERE, 'lib/standin-reach.mjs'), 'utf8');
for (const [i, what, from, to, legs] of [
  [1, 'a folder is judged by the name it has in the path', 'real = fs.realpathSync(dir);', 'real = dir;', ['③ a folder of the scratch']],
  [2, 'a link out of the scratch is let through', "if (!inside(own, to)) say('link', name);", '', ['③ an entry of the scratch']],
  [3, 'a folder that cannot be read is passed over', "return GONE.has(e.code) ? undefined : say('unread');", 'return undefined;', ['④ a folder that cannot']],
  [4, 'a relative folder is read from where the check stands', "if (!path.isAbsolute(dir)) return say('unread');", '', ['④ an empty and a relative']],
  [5, 'a neighbour whose name begins like the scratch counts as the scratch', 'p.startsWith(r + path.sep)', 'p.startsWith(r)', ['② one before it too']],
]) {
  const f = at(`red-${i}.mjs`); fs.writeFileSync(f, anchored(text, from, to, what)); const M = await import(pathToFileURL(f).href);
  const red = legsOf(M.standInReach).filter(([, got, want]) => got !== want).map(([n]) => n);
  ok(red.length === legs.length && legs.every((l, k) => red[k].startsWith(l)), `⑦ RED, ${what}: the leg about it fails, and no other`, red);
}
report();
