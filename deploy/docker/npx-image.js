#!/usr/bin/env node
'use strict';
// `npx <name>` IN THE FLEET IMAGE (row B-e243, 主开发 r15497). The build puts this file beside npm's own npx and links it as
// /usr/local/bin/npx (deploy/docker/Dockerfile). npm installs under the home there (deploy/docker/npmrc), so npm's npx looks for a
// program of that name in the project and in the home's npm folder, never in the image's: it would fetch the registry's package of
// that name, and «codex» there is another project.
// THIS IS npm's OWN npx, WITH ONE ANSWER CHANGED: the folder of globally installed programs that it looks into after the project.
// For the bare name of a program of the image that folder is the one THE SHELL finds the name in, the image's where the path has
// none; a script there that may call npx for its own name is passed over (`callsNpx`). npm reads its own words and settings, looks
// into the project first, starts the program and passes on its end, as ever; it is handed no setting (npm writes its settings into
// the environment of all it starts, and they would reach every program there).
// ⇒ docs/kb-design-lessons.md §24 · gated by scripts/test-fleet-image-seed.mjs §2 (f), and by the image's build.
const fs = require('node:fs');
const path = require('node:path');

const NPM = path.dirname(__dirname);                      // <image>/lib/node_modules/npm
const BIN = path.resolve(NPM, '../../../bin');            // the image's programs
const runs = (f) => { try { fs.accessSync(f, fs.constants.X_OK); return fs.statSync(f).isFile(); } catch { return false; } };
/** may this file call npx for its own name again (a person's own script around a program: started by npx it would be started for
 *  ever): it is no binary and no installed package's, and its text (its first 64 KiB) holds the word */
const callsNpx = (f) => {
  try {
    const b = Buffer.alloc(64 * 1024), fd = fs.openSync(f, 'r'); let n = 0; try { n = fs.readSync(fd, b, 0, b.length, 0); } finally { fs.closeSync(fd); }
    const text = b.toString('latin1', 0, n);
    return !text.startsWith('\x7fELF') && /\bnpx\b/.test(text) && !fs.realpathSync(f).includes('/node_modules/');
  } catch { return false; }
};
/** does a node_modules/.bin from this folder up to the root hold it (npm puts them in front of the program's search path) */
const holds = (dir, name) => { for (let d = dir; ; d = path.dirname(d)) { if (runs(path.join(d, 'node_modules/.bin', name))) return true; if (d === path.dirname(d)) return false; } };

/** what npm's `exec` was asked (libnpmexec's own options) → where the program is: {name, dir, onPath: the shell finds that very one
 *  first} | null: not the bare name of a program of the image, npm's to answer. The first on the search path (a relative folder is
 *  seen from here, as the shell sees it) that does not call npx itself, the image's at the end */
function choose({ args = [], call = '', packages = [] } = {}, env = process.env) {
  const name = args[0];
  if (call || packages.length || !name || name.includes('/') || !runs(path.join(BIN, name)) || callsNpx(path.join(BIN, name))) return null;
  const all = String(env.PATH || BIN).split(':').map((d) => path.resolve(d)).filter((d) => runs(path.join(d, name)));
  const dir = all.find((d) => !callsNpx(path.join(d, name))) || BIN;
  return { name, dir, onPath: dir === all[0] };
}

/** a module of npm's, handed on with `make` around it (npm loads each of its modules once, so whoever asks next gets this one) */
function around(id, make) {
  const at = require.resolve(id, { paths: [NPM] }), real = require(at);
  require.cache[at].exports = Object.assign(make(real), real);
}
function main() {
  let at = null;
  try {
    // npm puts that folder in front of the program's search path; where the path finds the program by itself it is left as it is, so
    // that the programs this one starts are the shell's too (another program's newer copy in the home, VibeSpace's own commands)
    around('@npmcli/run-script', (real) => (o) => real(at && at.onPath && o.event === 'npx' && !holds(o.path, at.name) ? { ...o, binPaths: (o.binPaths || []).filter((d) => d !== at.dir) } : o));
    around('libnpmexec', (real) => (o) => {
      at = choose(o);
      return real(at ? { ...o, globalBin: at.dir, globalPath: o.globalPath || path.resolve(BIN, '../lib') } : o);
    });
  } catch (e) {   // an npm of another shape: its own answer, said; and the build's question fails the image by name
    console.error(`npx-image: the guard for the image's own programs is off (${String((e && e.message) || e).split('\n')[0]}); npm's own answer follows`);
  }
  require('./npx-cli.js');
}

module.exports = { choose };
if (require.main === module) main();
