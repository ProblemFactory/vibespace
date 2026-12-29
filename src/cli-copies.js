'use strict';
// THE COPIES OF ONE CLI ON THIS MACHINE, AND THE PERSON'S CHOICE OF WHICH ONE THEIR SHELL RUNS (主开发 r5805 / r5854, the owner's
// ask of 2026-11-28 «或者至少能让我选择用哪个版本» after r5800's fault) — PURE: reads nothing, starts nothing, writes nothing.
// THE LAW (r5854 (1)): the hub changes nothing of a person's shell setup BY ITSELF. ONE named link, in the person's own folder, on
// that person's confirmed press, with the exact change shown first, is the person's act: allowed. Nothing else, ever — no rc file,
// no PATH, no version or package manager's configuration, no copy's files, no other link; VibeSpace keeps no pin and no record of
// the choice: the link IS the choice, and the person's shell stays the truth (kb-design-lessons §24).
//   versionShapeOf — the version folders around the shell copy's npm prefix (src/cli-update-plan.js npmOwnerOf): nvm's
//     <…>/.nvm/versions/node/<v>, fnm's <…>/fnm/node-versions/<v>/installation, or any folder of version-named folders (no
//     manager known). Only that ONE parent is listed, and only version-named entries are read (r5854 (5): bounded).
//   linkVerdict — may a press repoint the link the shell resolves? (a link inside a copy's own folder — npm's bin link in a version
//     folder — is the package manager's, never the person's: the door reads that as «the PATH decides»). A symbolic link, the person's own, in a folder that is theirs,
//     not writable by others, under their home (r5854 (3)) — else a code, said on the row, and no press.
//   targetVerdict — the chosen copy's own file for the command (its package file's «bin»), resolved INSIDE that copy's folder, a
//     regular file, runnable (r5854 (3)) — else a code.
//   newerCopy — is there a copy on this machine newer than the one the shell runs (row B-e243, 主开发 r15442): a copy under the home
//     stays before a newer container image's, which is the shell's truth and is left so; the row SAYS it, it changes nothing.
//   recipeFor — where the PATH decides (no link of the person's), the one command a person would run for the copy they want, for
//     a manager the folder's shape shows; the hub types nothing and runs nothing (r5854 (6)).

const VERSION_NAME = /^v?\d+\.\d+\.\d+$/;
const MAX_VERSIONS = 24;          // version folders read at most (a home may stand on a network drive)
const READ_MS = 3000;             // the whole listing's bound
const LINK_REFUSALS = Object.freeze(['not-a-link', 'link-not-yours', 'folder-not-yours', 'folder-open', 'outside-home']);
const TARGET_REFUSALS = Object.freeze(['no-command-file', 'target-outside-copy', 'target-not-a-file', 'target-not-runnable']);
const USE_REFUSALS = Object.freeze([...LINK_REFUSALS, ...TARGET_REFUSALS, 'no-link', 'not-a-listed-copy', 'no-way-back', 'changed', 'timed-out', 'cli-missing', 'no-cli', 'swap-failed']);

const inside = (p, dir) => typeof p === 'string' && typeof dir === 'string' && !!dir && p !== dir && p.startsWith(dir.endsWith('/') ? dir : dir + '/');

/** the version folders' shape around an npm prefix → {parent, sub, version, manager: 'nvm' | 'fnm' | null} | null */
function versionShapeOf(prefix) {
  if (typeof prefix !== 'string' || !prefix.startsWith('/')) return null;
  const parts = prefix.split('/'), last = parts[parts.length - 1], up = parts[parts.length - 2];
  if (last === 'installation' && VERSION_NAME.test(up || '')) {
    const parent = parts.slice(0, -2).join('/');
    return parent ? { parent, sub: 'installation', version: up, manager: /\/fnm\/node-versions$/.test(parent) ? 'fnm' : null } : null;
  }
  if (VERSION_NAME.test(last || '')) {
    const parent = parts.slice(0, -1).join('/');
    return parent ? { parent, sub: '', version: last, manager: /\/\.nvm\/versions\/node$/.test(parent) ? 'nvm' : null } : null;
  }
  return null;
}

/** two version names compared AS VERSIONS (v8.0.0 before v10.0.0 — r5956 (f)) */
function versionOrder(a, b) {
  const p = (x) => String(x).replace(/^v/, '').split('.').map(Number);
  const x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}
const RELEASE = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;
/** two versions of a program in the order of semver (https://semver.org, 11): the three numbers, then a version before its release
 *  («1.2.0-rc.1» before «1.2.0»), its parts one by one (numbers as numbers and before words, fewer parts first)
 *  → below 0, 0, above 0 | null when one of them is no version */
function releaseOrder(a, b) {
  const x = RELEASE.exec(String(a == null ? '' : a)), y = RELEASE.exec(String(b == null ? '' : b));
  if (!x || !y) return null;
  for (let i = 1; i <= 3; i++) if (x[i] !== y[i]) return Number(x[i]) - Number(y[i]) || 0;
  if (!x[4] || !y[4]) return (x[4] ? -1 : 0) + (y[4] ? 1 : 0);
  const p = x[4].split('.'), q = y[4].split('.'), num = (s) => /^\d+$/.test(s);
  for (let i = 0; i < Math.min(p.length, q.length); i++) {
    if (p[i] === q[i]) continue;
    if (num(p[i]) && num(q[i])) return Number(p[i]) - Number(q[i]);
    if (num(p[i]) !== num(q[i])) return num(p[i]) ? -1 : 1;
    return p[i] < q[i] ? -1 : 1;
  }
  return p.length - q.length;
}
/** DOES THE PROGRAM THAT SAYS THIS OF ITSELF COME BEFORE `since`? The first three numbers, wherever they stand in its line («opencode v2.7.0», «1.19.6»)
 *  → true | false | null: it names none, or 0.0.0, somebody's own build: not known */
function olderThan(line, since) {
  const of = (s) => { const m = /(\d+)\.(\d+)\.(\d+)/.exec(String(s == null ? '' : s)); return m ? m.slice(1, 4).map(Number) : null; }, a = of(line), b = of(since);
  if (!a || !b || !a.some(Boolean)) return null;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
}
/** THE NEWER COPY — shell: the version the shell's copy reads, others: [{version, pkgDir, folder}] the copies beside it
 *  → {version, pkgDir, folder, than} the newest of them, only when it is newer than the shell's | null (equal, older, not read) */
function newerCopy(shell, others) {
  let best = null;
  for (const c of others || []) if (c && releaseOrder(c.version, best ? best.version : shell) > 0) best = c;
  return best ? { version: best.version, pkgDir: best.pkgDir, folder: best.folder || null, than: String(shell) } : null;
}
/** the neighbour prefixes to read, from the ONE listing of the shape's parent: version-named entries only, ordered as versions,
 *  at most `max` → {prefixes, cut: the listing held more than were read} */
function neighbourPrefixes(shape, names, max = MAX_VERSIONS) {
  if (!shape || !Array.isArray(names)) return { prefixes: [], cut: false };
  const vs = names.map(String).filter((n) => VERSION_NAME.test(n)).sort(versionOrder);
  return { prefixes: vs.slice(0, max).map((n) => `${shape.parent}/${n}${shape.sub ? '/' + shape.sub : ''}`), cut: vs.length > max };
}

/** the command's own file inside a copy, from its package file's «bin» → a relative path | null */
function binOf(pkg, command) {
  const b = pkg && pkg.bin;
  if (typeof b === 'string') return typeof pkg.name === 'string' && pkg.name.split('/').pop() === command ? b : null;
  if (b && typeof b === 'object' && typeof b[command] === 'string') return b[command];
  return null;
}

/** THE LINK VERDICT — {isLink, linkUid, dirUid, dirMode, uid, dirReal, homeReal} → null (a press may repoint it) | code */
function linkVerdict(f) {
  if (!f || f.isLink !== true) return 'not-a-link';
  if (f.linkUid !== f.uid) return 'link-not-yours';
  if (f.dirUid !== f.uid) return 'folder-not-yours';
  if ((Number(f.dirMode) & 0o022) !== 0) return 'folder-open';
  if (!inside(f.dirReal, f.homeReal)) return 'outside-home';
  return null;
}

/** THE TARGET VERDICT — {binRel, targetReal, pkgDirReal, isFile, runnable} → null | code */
function targetVerdict(f) {
  if (!f || typeof f.binRel !== 'string' || !f.binRel) return 'no-command-file';
  if (!inside(f.targetReal, f.pkgDirReal)) return 'target-outside-copy';
  if (f.isFile !== true) return 'target-not-a-file';
  if (f.runnable !== true) return 'target-not-runnable';
  return null;
}

/** where the PATH decides: the one command for the copy a person wants, for a manager the shape shows → text | null */
function recipeFor(manager, version) {
  const v = String(version || '').replace(/^v/, '');
  if (!/^\d+\.\d+\.\d+$/.test(v)) return null;
  if (manager === 'nvm') return `nvm alias default ${v}`;
  if (manager === 'fnm') return `fnm default ${v}`;
  return null;
}

module.exports = { VERSION_NAME, MAX_VERSIONS, READ_MS, LINK_REFUSALS, TARGET_REFUSALS, USE_REFUSALS, inside, versionOrder, releaseOrder, olderThan, newerCopy, versionShapeOf, neighbourPrefixes, binOf, linkVerdict, targetVerdict, recipeFor };
