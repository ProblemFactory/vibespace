'use strict';
/**
 * WHAT COUNTS AS A NEW VERSION OF A PLUGIN (row B-44c1, 主开发 r18549 / r18553) — PURE: no file, no request, no clock of its own.
 *   lookOf      — what a plugin's source can be asked: 'git' | 'release' | 'path', or why nothing is asked ({none}): an uploaded file, a folder
 *                 placed by hand, a full commit the person chose, a plugin the cluster pins.
 *   refPatterns / parseRefs / refNews — git: the question of ONE `ls-remote`, its answer, and what stands at the source now. A branch (or the
 *                 repository's own HEAD): another commit. A tag that names a version: the highest one above it under the same name. Any other
 *                 tag, or that same tag set anew: it names another commit.
 *   newerRelease — a GitHub repository's releases: the one an Update takes.
 *   standing    — the package found beside the installed one, by their manifests' versions: 'new' | 'same' (other content under the same
 *                 number) | 'lower' | 'none'.
 *   silenced    — «skip this version»: it, and everything not above it, is not told again; other content under the same number is.
 *   nextLook / openDue — once a day at a wandering hour; a page that opens looks again when the last look is over an hour old.
 * The look itself: src/server/plugin-news.js. The requests and the package: src/server/plugin-install.js.
 */
const { releaseOrder } = require('./cli-copies.js');   // semver's order (PURE)

const HOUR = 3600e3, OPEN_MS = HOUR, DAY_FROM = 20 * HOUR, DAY_SPAN = 8 * HOUR;
const SHA = /^[0-9a-f]{40}$/;

/** The one file of a release a plugin is installed from: its *.vsp, else its only *.zip → the asset | null */
function releaseAsset(rel) {
  const l = Array.isArray(rel && rel.assets) ? rel.assets : [], zips = l.filter((a) => /\.zip$/i.test(a.name || ''));
  return l.find((a) => /\.vsp$/i.test(a.name || '')) || (zips.length === 1 ? zips[0] : null);
}
/** A tag as a name and a version: «v0.2.0», «0.2.0», «kit-v0.2», «kit-0.2.0-rc.1» → {name, version} | null (a tag that holds none) */
function tagVersion(tag) {
  const m = /^(.*?)v?(\d+\.\d+)(\.\d+)?((?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?)$/.exec(String(tag || ''));
  return m ? { name: m[1], version: m[2] + (m[3] || '.0') + m[4] } : null;
}
const isPre = (version) => /^[^+]*-/.test(String(version || ''));
/** the highest version above `mine` among `tags` (of the same name; a pre-release only where `pre`) → the tag | null */
function highestAbove(mine, tags, pre) {
  let best = null;
  for (const tag of tags) { const v = tagVersion(tag); if (v && v.name === mine.name && (pre || !isPre(v.version)) && releaseOrder(v.version, best ? best.v : mine.version) > 0) best = { tag, v: v.version }; }
  return best ? best.tag : null;
}
/** THE RELEASE AN UPDATE TAKES. `list` = the repository's releases, the newest first; `have` = the tag the installed package came from. Only one
 *  a plugin can be installed from (no draft; a pre-release only for who runs one). Where `have` names a version: the highest one above it under
 *  the same name (a repository may release more than one thing). Where it names none: the newest one released after it.
 *  → the release | null: nothing newer, what is installed stays */
function newerRelease(list, have) {
  const l = Array.isArray(list) ? list : [], at = l.findIndex((r) => r && r.tag_name === have), mine = tagVersion(have);
  const pre = at >= 0 ? !!l[at].prerelease : !!mine && isPre(mine.version);
  const usable = l.filter((r, i) => r && !r.draft && r.tag_name && r.tag_name !== have && (pre || !r.prerelease) && releaseAsset(r) && (mine || at < 0 || i < at));
  if (!mine) return usable[0] || null;
  const tag = highestAbove(mine, usable.map((r) => r.tag_name), true);   // (which of them are pre-releases, the list has said)
  return tag ? usable.find((r) => r.tag_name === tag) : null;
}

/** What the source of an install record can be asked → {ask: 'git' | 'release' | 'path'} | {none: 'hand' | 'file' | 'commit' | 'cluster'} */
function lookOf(inst, { cluster = false } = {}) {
  if (!inst) return { none: 'hand' };
  if (cluster || inst.by === 'fleet') return { none: 'cluster' };
  if (inst.source === 'git') return SHA.test(inst.ref || '') ? { none: 'commit' } : { ask: 'git' };
  return inst.source === 'github-release' ? { ask: 'release' } : inst.source === 'path' ? { ask: 'path' } : { none: 'file' };
}

/** the refs one `ls-remote` is asked for, for a recorded ref (null = the repository's own HEAD) */
function refPatterns(ref) {
  if (!ref) return ['HEAD'];
  return [`refs/heads/${ref}`, ...(tagVersion(ref) ? ['refs/tags/*'] : [`refs/tags/${ref}`, `refs/tags/${ref}^{}`])];
}
/** `ls-remote`'s answer → Map(ref → the commit it names): a tag with words of its own names its commit on a second line (`^{}`) */
function parseRefs(text) {
  const refs = new Map();
  for (const line of String(text || '').split('\n')) {
    const m = /^([0-9a-f]{40})\s+(\S+)$/.exec(line.trim()); if (!m) continue;
    const peeled = m[2].endsWith('^{}'), name = peeled ? m[2].slice(0, -3) : m[2];
    if (peeled || !refs.has(name)) refs.set(name, m[1]);
  }
  return refs;
}
/** What stands at the source now, beside what was installed ({ref, sha}) → {to: {ref, sha}} | {none: true} | {gone: true}: no such ref any more.
 *  A name that is a tag and a branch is the tag, as git's own fetch reads it */
function refNews({ ref = null, sha = null } = {}, refs) {
  const is = (r, at) => (at === sha ? { none: true } : { to: { ref: r, sha: at } });
  if (!ref) return refs.has('HEAD') ? is(null, refs.get('HEAD')) : { gone: true };
  const tag = refs.get(`refs/tags/${ref}`), mine = tagVersion(ref);
  if (!tag && refs.has(`refs/heads/${ref}`)) return is(ref, refs.get(`refs/heads/${ref}`));
  const above = mine ? highestAbove(mine, [...refs.keys()].filter((r) => r.startsWith('refs/tags/')).map((r) => r.slice(10)), isPre(mine.version)) : null;
  if (above) return is(above, refs.get(`refs/tags/${above}`));
  return tag ? is(ref, tag) : { gone: true };
}

/** The found package beside the installed one ({version, id}: `id` = what tells its content) → 'new' | 'same' | 'lower' | 'none' */
function standing(have, found) {
  if (!found || found.id === have.id) return 'none';
  const o = releaseOrder(found.version, have.version);
  return o === null ? 'same' : o > 0 ? 'new' : o < 0 ? 'lower' : 'same';
}
/** «Skip this version»: `skip` = {version, id} of what was skipped */
function silenced(skip, kind, found) {
  if (!skip || !found) return false;
  if (skip.id === found.id) return true;
  const o = releaseOrder(found.version, skip.version);
  return kind === 'new' && o !== null && o <= 0;
}

/** the next daily look: 20 to 28 hours after this one, drawn anew each time */
const nextLook = (now, rand = Math.random) => now + DAY_FROM + Math.floor(rand() * DAY_SPAN);
/** the plugin list opens: is the last look over an hour old? (a time ahead of the clock counts as old) */
const openDue = (at, now) => !(at > 0) || now - at > OPEN_MS || at > now;

module.exports = { SHA, releaseAsset, tagVersion, newerRelease, lookOf, refPatterns, parseRefs, refNews, standing, silenced, nextLook, openDue };
