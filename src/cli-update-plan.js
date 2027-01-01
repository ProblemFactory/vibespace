'use strict';
// THE CLI UPDATE DOOR'S PLAN AND ITS ANSWER (主开发 r5800, the owner's report of 2026-11-28 — PURE: reads nothing, starts nothing).
// «Update» on the Codex row said it updated two packages, and the version read after it still said the old one: the person's
// shell finds codex through a link in their own bin folder into ONE node version's global folder, and the update ran ANOTHER
// node version's npm (the one first on the hub's PATH), which installed a second copy into ITS global folder. Two copies stood
// side by side, the link still pointed at the old one, and the update's own words said it had worked.
// THE LAW (the CLI location law, applied to an update): AN UPDATE UPDATES THE COPY THE PERSON'S SHELL RUNS, OR IT SAYS BY NAME
// THAT IT DID NOT. The door (src/server/cli-update.js) resolves the CLI as the person's shell does (src/server/cli-cmd.js, the
// one resolution), follows the link to the file it names, and hands this module the facts it read there:
//   planUpdate — WHO OWNS THAT COPY, and the one start that updates it: a copy inside an npm global folder
//     (<prefix>/lib/node_modules/<package>/…, the package READ FROM THE COPY'S OWN FOLDER — its path and its package file, never
//     a list kept by hand: kb-design-lessons §24, the owner refused a hand-kept source of truth) is updated by THAT folder's own
//     npm (<prefix>/bin/npm, its node first on the PATH), into THAT prefix or the one that npm itself names (below) — never another
//     npm's; a copy no npm owns is updated by the CLI's own
//     updater where its harness declares one (`ownUpdate`: `claude update`, `agy update` — the copy the shell runs updates itself). Where the owner
//     cannot be told, NOTHING is started and the refusal is BY NAME: the shell holds no program, a link that cannot be
//     followed, a copy no package and no updater of its own owns, a folder with no npm of its own, a folder this account may
//     not write. No managed prefix, no pin, no link of the person's is made or changed.
//     WHERE IT IS PUT (row B-e243, 主开发 r15442): into that copy's own folder, unless THAT npm itself says it installs somewhere
//     else (`npm prefix -g`: a person's own setting, or a container image's, whose folder outside the home goes at a rebuild) AND
//     that folder is searched before the copy's AND it can take the program (its name free, its folders writable, room on its disk). Then the update goes there: it is what the person's
//     own `npm install -g` would do, the shell runs it from the next start on, and the old copy stays where it was. Any of these
//     not so, or not known: the copy's own folder, as ever.
//   newestAnswer — NOTHING NEWER, NOTHING INSTALLED (主开发 r15497): an update that would put a SECOND copy into that other folder is
//     not started for what the shell runs already. The registry's newest version is asked first; that very one: the answer is given
//     without a start. Another one (an OLDER one too: the vendor took a release back, and going back is the cure), or not known
//     (no answer, no version read): the start, as ever.
//   updateAnswer — WHAT THE DOOR MAY SAY AFTER: the version read again through the same resolution. «updated to X» only when
//     the copy the shell runs reads X (npm: X = what the owner folder's package file reads after the run); the same version
//     as before ⇒ nothing newer was installed; npm's folder reading X while the shell's copy reads another ⇒ both named (where
//     the new copy went, what the shell runs); a run that failed, or a version that could not be read again, claims nothing.
// The page words each code in the person's language (src/lib/manage-agents.js cliUpdateWords).

// The CLI's own updater is its harness descriptor's `ownUpdate` row (claude, antigravity: ['update'] — the words the rows have
// always run; codex declares none), handed in by the door: no table here keyed by a harness, no package name, path or version.
const { releaseOrder } = require('./cli-copies.js');   // semver's order (PURE)

/** the refusals, each by name — nothing is started for any of them */
const REFUSALS = Object.freeze(['no-cli', 'cli-missing', 'link-unfollowed', 'not-a-package', 'package-name', 'no-npm', 'not-writable']);
const OUTCOMES = Object.freeze(['updated', 'reads', 'same', 'newest', 'elsewhere', 'failed', 'unread']);
/** npm's own rule for a package name (r5855 (6)): checked BEFORE anything is planned, and the option list is closed with «--»
 *  before the spec — nothing a folder names passes as an option or as another kind of spec (file:, a URL, git) */
const PKG_NAME = /^(@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*$/;
const SEG = '/lib/node_modules/';

/** the npm global folder that owns a real path: <prefix>/lib/node_modules/<package>/… (posix; the package is the path's next
 *  name, or the two after it for a scope «@x/y») → {prefix, pkg, pkgDir, nodeModules, npm, bin} | null */
function npmOwnerOf(real) {
  if (typeof real !== 'string' || !real.startsWith('/')) return null;
  const i = real.indexOf(SEG);
  if (i < 0) return null;
  const rest = real.slice(i + SEG.length).split('/');
  const pkg = rest[0] && rest[0].startsWith('@') ? (rest[1] && rest.length > 2 ? `${rest[0]}/${rest[1]}` : null) : (rest[0] && rest.length > 1 ? rest[0] : null);
  if (!pkg || pkg.startsWith('.') || /^@[^/]*$/.test(pkg)) return null;
  const prefix = real.slice(0, i) || '/';
  const base = prefix === '/' ? '' : prefix;
  return { prefix, pkg, pkgDir: base + SEG + pkg, nodeModules: base + SEG.slice(0, -1), npm: base + '/bin/npm', bin: base + '/bin' };
}

/** the version inside a `--version` answer's first line ("codex-cli 0.63.0", "2.1.332 (Claude Code)") → string | null */
function versionIn(line) {
  const m = /(?:^|[^0-9A-Za-z.])v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)(?![0-9A-Za-z.])/.exec(String(line == null ? '' : line).split('\n')[0]);
  return m ? m[1] : null;
}

/** does the search path decide what the shell runs under this word? Yes with no alias and no function of the name; yes with an alias
 *  that only adds words behind that same bare name (`alias codex='codex --x'`). Any other one is the person's own and is never
 *  read further: not known (wrapper: src/login-shell.js wrapperOf's {kind, text}) */
function pathDecides(wrapper, command) {
  if (!wrapper) return true;
  const m = wrapper.kind === 'alias' ? /^[^=]*?(?:: aliased to |=)\s*['"]?([^\s'"]+)/.exec(String(wrapper.text || '')) : null;
  return !!m && m[1] === command;
}
/** a folder's name without the slashes at its end (the root stays itself) */
const bareDir = (d) => { let e = d.length; while (e > 1 && d[e - 1] === '/') e--; return d.slice(0, e); };
/** the folders searched before `dir` on a search path (its text, «:» between) → absolute names in order; [] when `dir` is not on it */
function dirsBefore(dir, searchPath) {
  const all = String(searchPath == null ? '' : searchPath).split(':').filter((d) => d.startsWith('/')).map(bareDir);
  const i = typeof dir === 'string' && dir ? all.indexOf(bareDir(dir)) : -1;
  return i < 0 ? [] : all.slice(0, i);
}
/** what `npm prefix -g` printed → the folder that npm installs into (its last line, an absolute path) | null */
function prefixSaid(text) {
  const l = String(text == null ? '' : text).split('\n').map((x) => x.trim()).filter(Boolean).pop() || '';
  return l.startsWith('/') && l.length <= 1024 ? bareDir(l) : null;
}
/** an npm folder's own places: where its packages, its programs and one package stand */
const placesOf = (prefix, pkg) => { const base = prefix === '/' ? '' : prefix; return { nodeModules: base + SEG.slice(0, -1), bin: base + '/bin', pkgDir: base + SEG + pkg }; };

/** THE PLAN — {known: the door serves this CLI (a harness with a registered CLI), ownUpdate: its descriptor's own updater (argv
 *  after the program) or null, cmdPath: the shell's copy, real: the file its link names (null: not followed), facts: {pkgName: the
 *  owner folder's package file's name, npmUsable: its npm runs, shellNpm: the npm the person's login shell resolves (asked only
 *  when the folder has none of its own), writable: its node_modules may be written; npmPrefix: the folder that npm says it installs
 *  into, npmPrefixFirst: its programs are searched before the copy's, npmPrefixReady: it can take this one — three facts, each
 *  absent when it was not asked or not known}}
 *  r5855 (2): NOTHING A PERSON HAD IS TAKEN AWAY — a prefix with no npm of its own (a person's own prefix set in npm's
 *  configuration) is updated by the npm the login shell resolves, with THAT copy's prefix named; refused only where no npm at all
 *  → {ok: true, kind: 'folder', start, pathFirst, prefix, pkgDir, pkg} | {ok: true, kind: 'own', start} | {ok: false, code, path?}
 *  (`start` = [program, ...args]: the one start) */
function planUpdate({ known = false, ownUpdate = null, cmdPath, real, facts = {} } = {}) {
  if (known !== true) return { ok: false, code: 'no-cli' };
  if (typeof cmdPath !== 'string' || !cmdPath) return { ok: false, code: 'cli-missing' };
  if (typeof real !== 'string' || !real) return { ok: false, code: 'link-unfollowed', path: cmdPath };
  const own = npmOwnerOf(real);
  if (own) {
    if (!facts || facts.pkgName !== own.pkg) return { ok: false, code: 'not-a-package', path: real };   // the folder's package file names another (or none)
    if (!PKG_NAME.test(own.pkg)) return { ok: false, code: 'package-name', path: own.pkgDir };
    const shellNpm = typeof facts.shellNpm === 'string' && facts.shellNpm.startsWith('/') ? facts.shellNpm : null;
    const npm = facts.npmUsable === true ? own.npm : shellNpm;
    if (!npm) return { ok: false, code: 'no-npm', path: own.prefix };
    const theirs = npm === own.npm && typeof facts.npmPrefix === 'string' && facts.npmPrefix.startsWith('/') && facts.npmPrefix !== own.prefix && facts.npmPrefixFirst === true && facts.npmPrefixReady === true;   // row B-e243
    if (!theirs && facts.writable !== true) return { ok: false, code: 'not-writable', path: own.nodeModules };
    const npmDir = npm === own.npm ? own.bin : npm.slice(0, npm.lastIndexOf('/')) || '/';
    const prefix = theirs ? facts.npmPrefix : own.prefix;
    return { ok: true, kind: 'folder', start: [npm, 'install', '-g', '--prefix', prefix, '--', `${own.pkg}@latest`], pathFirst: npmDir, npmBy: npm === own.npm ? 'folder' : 'shell', prefix, pkgDir: placesOf(prefix, own.pkg).pkgDir, pkg: own.pkg, ...(theirs ? { leaves: own.prefix } : {}) };
  }
  if (Array.isArray(ownUpdate) && ownUpdate.length && ownUpdate.every((a) => typeof a === 'string' && a)) return { ok: true, kind: 'own', start: [cmdPath, ...ownUpdate] };
  return { ok: false, code: 'not-a-package', path: real };
}

/** what `npm view <package>@latest version` printed → that version (its last line, a version and nothing else) | null */
function newestSaid(text) {
  const l = linesOf(text).pop() || '';
  return releaseOrder(l, l) === 0 ? l : null;
}
/** THE ANSWER WITH NO START — {plan, before: the shell's copy's version line, newest: newestSaid's, path: the shell's copy}
 *  → {ok, outcome: 'newest', …} where the update would leave a second copy of the version the shell runs | null: start it */
function newestAnswer({ plan, before = null, newest = null, path = null } = {}) {
  const b = versionIn(before), order = plan && plan.leaves && b && newest ? releaseOrder(newest, b) : null;
  return order === 0 ? { ok: true, outcome: 'newest', copy: path, before: b, after: b, kind: plan.kind } : null;
}

/** THE ANSWER AFTER — {plan, before: the shell's copy's version line before, run: {code, signal, timedOut, unknown, error, tail},
 *  afterPath: the shell's copy found again, after: its version line, pkgVersion: (a folder's npm) the owner folder's package version}
 *  → {ok, outcome, copy, before, after, newCopy?, newVersion?, why?, tail?} — `after` is the shell's copy's, never npm's word */
/** the line a program stopped with, as text, bounded: its last one — but where one of its lines names a FULL DISK, that line (npm
 *  says it in the middle and ends with the place of its log: row B-e243, 主开发 r15442) */
const NO_SPACE = 'no space left';   // the why of a run that ended with 0 and named a full disk
const FULL_DISK = Object.freeze([/no space left on device|disk quota exceeded/i, /\b(?:ENOSPC|EDQUOT)\b/]);
const linesOf = (tail) => String(tail == null ? '' : tail).split('\n').map((l) => l.trim()).filter(Boolean);
const fullDiskLine = (tail) => { const lines = linesOf(tail); return FULL_DISK.map((re) => lines.filter((l) => re.test(l)).pop()).find(Boolean) || null; };
const lastLineOf = (tail) => (fullDiskLine(tail) || linesOf(tail).pop() || '').slice(0, 300);
function updateAnswer({ plan, before = null, run = {}, afterPath = null, after = null, pkgVersion = null } = {}) {
  const b = versionIn(before), a = versionIn(after);
  const base = { copy: afterPath || null, before: b, after: a, kind: plan && plan.kind };
  // npm goes on when a file could not be written whole (its unpacker only warns) and ends with 0: a full disk named by it is no success
  const cut = !!run && run.code === 0 && !run.unknown && !run.timedOut && !!fullDiskLine(run.tail);
  const failed = !run || run.unknown || run.timedOut || run.code !== 0 || cut;
  if (failed) {
    const why = !run ? 'no answer' : cut ? NO_SPACE : run.unknown ? 'the starter gave no answer' : run.timedOut ? 'timed out' : run.error ? String(run.error) : run.signal ? String(run.signal) : `exit ${run.code}`;   // a run ended from outside has a signal's name and no exit code
    return { ok: false, outcome: 'failed', ...base, why, last: lastLineOf(run && run.tail), tail: String((run && run.tail) || '').slice(-1500) };
  }
  if (!a) return { ok: false, outcome: 'unread', ...base };
  if (plan && plan.kind === 'folder') {
    const nv = versionIn(pkgVersion);
    if (!nv) return { ok: false, outcome: 'unread', ...base, newCopy: plan.pkgDir };
    if (nv !== a) return { ok: false, outcome: 'elsewhere', ...base, newCopy: plan.pkgDir, newVersion: nv };
  }
  if (!b) return { ok: true, outcome: 'reads', ...base };   // r5855 (5): «updated» only when the read BEFORE is known and differs
  return a !== b ? { ok: true, outcome: 'updated', ...base } : { ok: true, outcome: 'same', ...base };
}

/** folders of managers that lay a package with npm, or a file, into a place of their own: theirs to update and to take off, never npm's (Homebrew, mise, asdf, Nix) */
const MANAGED = /\/(?:Cellar|mise|\.?asdf|nix)\//;
/** …and one that lays npm packages in folders of its own, behind a word that npm does not know: npm would take the package and leave the word pointing at nothing. Only a removal minds it: an update there is npm's as ever */
const SHIMMED = /\/\.?volta\//;
const VERSION_NAME = /^\d+\.\d+\.\d+(?:[-+.][0-9A-Za-z.+-]+)?$/;
/** IS IT WHAT THE PROGRAM'S OWN INSTALLER LAID: `laid` its descriptor's places ([{ word, file }], under the home; `<version>` the name of one), `word` and `file` what the shell found. A program that is its word alone must be no script: whoever has
 *  one of their own by that name, in that very place too, keeps it */
const laidThere = (laid, word, file, script) => (Array.isArray(laid) ? laid : []).some((l) => l && l.word === word && (/\/<version>$/.test(l.file) ? file.slice(0, file.lastIndexOf('/')) === l.file.slice(0, l.file.lastIndexOf('/')) && VERSION_NAME.test(file.slice(file.lastIndexOf('/') + 1)) : file === l.file && script === false));
const inside = (p, dir) => !!p && !!dir && p !== dir && p.startsWith(dir === '/' ? '/' : `${dir}/`);
/** TAKING A COPY OFF (row B-6631) — {cmdPath, real: as in planUpdate; facts: {homeReal: the home, followed; of an npm folder: pkgName, npmUsable, shellNpm, writable, as there; of any other copy: laid: where its installer lays it (the descriptor's `laidAt`), script: it begins with «#!», file: it is
 *  one file, mine: it and its word belong to this account, entryDir: the folder of its word, followed, writable: both folders, versions: the names beside it where its folder is called `versions`}}
 *  → {ok: true, kind: 'folder', start, pathFirst, prefix, pkg, takes} | {ok: true, kind: 'own', takes, folder?} | {ok: false, code, path?}. `takes` = every path that goes, the word that starts it first */
function planRemove({ known = false, cmdPath, real, facts = {} } = {}) {
  if (known !== true) return { ok: false, code: 'no-cli' };
  if (typeof cmdPath !== 'string' || !cmdPath) return { ok: false, code: 'cli-missing' };
  if (typeof real !== 'string' || !real) return { ok: false, code: 'link-unfollowed', path: cmdPath };
  if (!real.startsWith('/')) return { ok: false, code: 'by-hand', path: real };   // (a Windows machine: its installers have an uninstall of their own)
  if (MANAGED.test(real) || SHIMMED.test(real)) return { ok: false, code: 'managed', path: real };
  const own = npmOwnerOf(real);
  if (own) {
    if (facts.pkgName !== own.pkg) return { ok: false, code: 'not-a-package', path: real };
    if (!PKG_NAME.test(own.pkg)) return { ok: false, code: 'package-name', path: own.pkgDir };
    const npm = facts.npmUsable === true ? own.npm : typeof facts.shellNpm === 'string' && facts.shellNpm.startsWith('/') ? facts.shellNpm : null;
    if (!npm) return { ok: false, code: 'no-npm', path: own.prefix };
    if (facts.writable !== true) return { ok: false, code: 'not-writable', path: own.nodeModules };
    return { ok: true, kind: 'folder', start: [npm, 'uninstall', '-g', '--prefix', own.prefix, '--', own.pkg], pathFirst: npm.slice(0, npm.lastIndexOf('/')) || '/', prefix: own.prefix, pkg: own.pkg, takes: [own.pkgDir] };   // (its word beside it is npm's own link: npm takes it away)
  }
  const entry = facts.entryDir ? `${facts.entryDir === '/' ? '' : facts.entryDir}/${cmdPath.split('/').pop()}` : null, home = facts.homeReal;
  if (!home || home === '/' || !inside(real, home) || !inside(entry, home)) return { ok: false, code: 'outside-home', path: real };
  if (facts.file !== true || real.includes('/node_modules/')) return { ok: false, code: 'not-a-package', path: real };   // (a folder of packages that npm keeps for something else)
  if (facts.mine !== true) return { ok: false, code: 'not-yours', path: real };
  if (!laidThere(facts.laid, entry.slice(home.length + 1), real.slice(home.length + 1), facts.script)) return { ok: false, code: 'by-hand', path: entry };   // (a script of the person's own, a link to what they build, what another installer left: nobody can say that it is ours to delete)
  if (facts.writable !== true) return { ok: false, code: 'not-writable', path: real.slice(0, real.lastIndexOf('/')) || '/' };
  const dir = real.slice(0, real.lastIndexOf('/')), all = Array.isArray(facts.versions) && facts.versions.length > 0 && facts.versions.every((n) => VERSION_NAME.test(n));   // every version of it, and nothing but versions
  return { ok: true, kind: 'own', takes: [...new Set([entry, all ? dir : real])], ...(all ? { folder: dir } : {}) };
}
/** THE ANSWER AFTER — {plan, before, run, left: what still stands of `takes`, asked: did the shell answer, afterPath, after: the copy it finds now} → {ok, outcome: 'removed' | 'another' | 'failed' | 'unread', …} */
function removeAnswer({ plan, before = null, run = {}, left = [], asked = true, afterPath = null, after = null } = {}) {
  const base = { act: 'remove', before: versionIn(before), copy: afterPath || null, after: versionIn(after), kind: plan && plan.kind, ...(left.length ? { left } : {}) };
  if (!run || run.unknown || run.timedOut || run.code !== 0 || left.length) {
    const why = !run ? 'no answer' : run.unknown ? 'the starter gave no answer' : run.timedOut ? 'timed out' : run.error ? String(run.error) : run.signal ? String(run.signal) : run.code === 0 ? 'files are left' : `exit ${run.code}`;
    return { ok: false, outcome: 'failed', ...base, why, last: lastLineOf(run && run.tail) };
  }
  if (!asked) return { ok: true, outcome: 'unread', ...base };
  return { ok: true, outcome: afterPath ? 'another' : 'removed', ...base };
}

module.exports = { MANAGED, planRemove, removeAnswer, REFUSALS, OUTCOMES, NO_SPACE, PKG_NAME, npmOwnerOf, versionIn, dirsBefore, prefixSaid, placesOf, pathDecides, planUpdate, newestSaid, newestAnswer, updateAnswer, lastLineOf };
