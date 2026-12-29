'use strict';
/**
 * WHAT COUNTS AS A NEW VERSION OF A PLUGIN (row B-44c1, 主开发 r18549 / r18553) — PURE: no file, no request, no clock of its own.
 *   lookOf      — what a plugin's source can be asked: 'git' | 'release' | 'path', or why nothing is asked ({none}): an uploaded file, a folder
 *                 placed by hand, a full commit the person chose, a plugin the cluster pins.
 *   refPatterns / parseRefs / refNews — git: the question of ONE `ls-remote`, its answer, and what stands at the source now. A branch (or the
 *                 repository's own HEAD): another commit. A tag that names a version: those above it under the same name, the highest first
 *                 (`to`, then `below`: one that cannot be used here hides no good one under it, B-5e72). Any other tag, or that same tag set
 *                 anew: it names another commit.
 *   newerReleases — a GitHub repository's releases: those above the installed one, the highest first.
 *   standing    — the package found beside the installed one, by their manifests' versions: 'new' | 'same' (other content under the same
 *                 number) | 'lower' | 'none'.
 *   silenced    — «skip this version»: it, and everything not above it, is not told again; other content under the same number is.
 *   folderNews  — a folder goes by its number alone: a look reads its manifest, never all of it.
 *   nextLook / lookDue / openDue — once a day at a wandering hour; a page that opens looks again when the last look is over an hour old.
 *   cutNotes / releaseNotes / titleNotes — what changed, from the package's CHANGELOG, else the releases' own texts, else the commits' titles. It is
 *                 ANOTHER PERSON'S TEXT: cleaned to plain words (no control sign, no sign that turns the reading direction, no link, no HTML
 *                 comment), at most NOTES_ENTRIES entries and NOTES_BYTES bytes, and `more` says how many entries are not shown.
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
/** what tells one release's package from another: its tag, and the file it holds now (an author may put another file under the same tag) */
const releaseKey = (rel) => { const a = releaseAsset(rel) || {}; return [rel.tag_name, a.id, a.updated_at].filter(Boolean).join(' '); };
/** the names that can be asked for and written down again: a git ref (a tag, a branch or a full sha: no leading `-`, no `..`, no `@{`), a release's tag.
 *  The installer refuses any other, so a source that names one is passed over */
const REF_OK = /^(?!-)(?!.*\.\.)(?!.*@\{)[A-Za-z0-9._\/-]{1,100}$/, RELEASE_OK = /^[A-Za-z0-9._\/+@-]{1,200}$/;
/** A tag as a name and a version: «v0.2.0», «0.2.0», «kit-v0.2», «kit-0.2.0-rc.1» → {name, version} | null (a tag that holds none) */
function tagVersion(tag) {
  if (String(tag || '').length > 200) return null;   // (its search tries each start: never over a name of any length)
  const m = /^(.*?)v?(\d+\.\d+)(\.\d+)?((?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?)$/.exec(String(tag || ''));
  return m ? { name: m[1], version: m[2] + (m[3] || '.0') + m[4] } : null;
}
const isPre = (version) => /^[^+]*-/.test(String(version || ''));
/** the versions above `mine` among `tags` (of the same name; a pre-release only where `pre`) → the tags, the highest first */
function tagsAbove(mine, tags, pre) {
  const l = [];
  for (const tag of tags) { const v = tagVersion(tag); if (v && v.name === mine.name && (pre || !isPre(v.version)) && releaseOrder(v.version, mine.version) > 0) l.push({ tag, v: v.version }); }
  return l.sort((a, b) => releaseOrder(b.v, a.v) || 0).map((x) => x.tag);
}
/** THE RELEASES AN UPDATE MAY TAKE. `list` = the repository's releases, the newest first; `have` = the tag the installed package came from. Only those
 *  a plugin can be installed from (no draft; a pre-release only for who runs one). Where `have` names a version: those above it under
 *  the same name (a repository may release more than one thing), the highest first. Where it names none: those released after it, the newest first (the
 *  newest alone where the list does not hold ours: nothing says which of the others came after it).
 *  → [release]; none: nothing newer, what is installed stays */
function newerReleases(list, have) {
  const l = Array.isArray(list) ? list : [], at = l.findIndex((r) => r && r.tag_name === have), mine = tagVersion(have);
  const pre = at >= 0 ? !!l[at].prerelease : !!mine && isPre(mine.version);
  const usable = l.filter((r, i) => r && !r.draft && RELEASE_OK.test(r.tag_name || '') && r.tag_name !== have && (pre || !r.prerelease) && releaseAsset(r) && (mine || at < 0 || i < at));
  return mine ? tagsAbove(mine, usable.map((r) => r.tag_name), true).map((tag) => usable.find((r) => r.tag_name === tag)) : at < 0 ? usable.slice(0, 1) : usable;   // (which of them are pre-releases, the list has said)
}

/** What the source of an install record can be asked → {ask: 'git' | 'release' | 'path'} | {none: 'hand' | 'file' | 'commit' | 'cluster'} */
function lookOf(inst, { cluster = false } = {}) {
  if (!inst) return { none: 'hand' };
  if (cluster) return { none: 'cluster' };   // named by it NOW: one that it has dropped since is a plugin at its commit, like any other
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
/** What stands at the source now, beside what was installed ({ref, sha}) → {to: {ref, sha}, below: [{ref, sha}]} | {none: true} | {gone: true}: no such ref
 *  any more. `below` = the versions between, the highest first, down to one that names the installed commit; the installed tag itself last, where it was
 *  set anew. A name that is a tag and a branch is the tag, as git's own fetch reads it */
function refNews({ ref = null, sha = null } = {}, refs) {
  const is = (r, at) => (at === sha ? { none: true } : { to: { ref: r, sha: at }, below: [] });
  if (!ref) return refs.has('HEAD') ? is(null, refs.get('HEAD')) : { gone: true };
  const tag = refs.get(`refs/tags/${ref}`), mine = tagVersion(ref);
  if (!tag && refs.has(`refs/heads/${ref}`)) return is(ref, refs.get(`refs/heads/${ref}`));
  const tags = mine ? tagsAbove(mine, [...refs.keys()].filter((r) => r.startsWith('refs/tags/')).map((r) => r.slice(10)).filter((r) => REF_OK.test(r)), isPre(mine.version)) : [];
  if (!tags.length && !tag) return { gone: true };
  const all = [...tags, ...(tag ? [ref] : [])].map((r) => ({ ref: r, sha: refs.get(`refs/tags/${r}`) })), mineAt = all.findIndex((x) => x.sha === sha), [to, ...below] = mineAt < 0 ? all : all.slice(0, mineAt);
  return to ? { to, below } : { none: true };
}

/** The found package beside the installed one ({version, id}: `id` = what tells its content) → 'new' | 'same' | 'lower' | 'none' */
function standing(have, found) {
  if (!found || found.id === have.id) return 'none';
  const o = releaseOrder(found.version, have.version);
  return o === null ? 'same' : o > 0 ? 'new' : o < 0 ? 'lower' : 'same';
}
/** what a folder's manifest ({version, needs}) says beside the installed package → what is written down of it | null: no higher number. The Update dialog, which reads
 *  the whole folder, writes the same: other content under the same number is said in the dialog, never on the row for an hour and then gone */
const folderNews = (have, m) => (standing({ version: have.version, id: null }, { version: m.version, id: 'folder' }) === 'new' ? { key: m.version, id: `folder ${m.version}`, version: m.version, needs: m.needs || null } : null);
/** «Skip this version»: `skip` = {version, id} of what was skipped */
function silenced(skip, kind, found) {
  if (!skip || !found) return false;
  if (skip.id === found.id) return true;
  const o = releaseOrder(found.version, skip.version);
  return kind === 'new' && o !== null && o <= 0;
}

/** the next daily look: 20 to 28 hours after this one, drawn anew each time */
const nextLook = (now, rand = Math.random) => now + DAY_FROM + Math.floor(rand() * DAY_SPAN);
/** has that hour come? One further ahead than a look is ever put was written under a clock that stood wrong: it has */
const lookDue = (nextAt, now) => !(nextAt > now) || nextAt - now > DAY_FROM + DAY_SPAN;
/** the plugin list opens: is the last look over an hour old? (a time ahead of the clock counts as old) */
const openDue = (at, now) => !(at > 0) || now - at > OPEN_MS || at > now;

// ── what changed ──
const NOTES_ENTRIES = 20, NOTES_BYTES = 64 * 1024, LINE_MAX = 1000, NOTES_RAW = 256 * 1024;
// each step over this text is LINEAR in it: it is somebody else's, and it is read on the hub's loop
const LINK = /!?\[([^[\]\n]{0,300})\]\([^()[\]\n]{0,2000}\)/g;
function noComments(s) {
  let out = '', i = 0;
  for (;;) { const a = s.indexOf('<!--', i), b = a < 0 ? -1 : s.indexOf('-->', a + 4); if (b < 0) return out + s.slice(i); out += s.slice(i, a); i = b + 3; }
}
/** another person's text as plain words, line by line */
function plainText(s) {
  return noComments(String(s == null ? '' : s).slice(0, NOTES_RAW).replace(/\r\n?/g, '\n'))
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g, ' ').replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, '').replace(/[\u2028\u2029]/g, '\n')
    .replace(LINK, '$1').replace(LINK, '$1')   // (twice: a picture inside a link)
    .split('\n').map((l) => l.trimEnd().slice(0, LINE_MAX)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
/** entries [{version, head, body}] held to the bounds → {entries, more}: `more` = the entries left out, whole or in part */
function bounded(all) {
  const entries = []; let left = NOTES_BYTES, raw = NOTES_RAW, cut = 0;
  for (const e of all.slice(0, NOTES_ENTRIES)) {
    if (left <= 0 || raw <= 0) break;
    const text = String(e.body || '').slice(0, raw); raw -= text.length; if (text.length < String(e.body || '').length) cut = 1;
    let body = plainText(text); const n = Buffer.byteLength(body);
    if (n > left) { body = Buffer.from(body).subarray(0, left).toString('utf8').replace(/\uFFFD{1,3}$/, '').replace(/\n[^\n]*$/, ''); cut = 1; }
    left -= Math.max(1, n); entries.push({ ...e, head: plainText(e.head).slice(0, 200), body });
  }
  return { entries, more: all.length - entries.length + cut };
}
/** a CHANGELOG's entries above `from` and up to `to`: a heading of one or two signs that names a version («## 0.1.5», «## [0.1.5] - 2026-12-27», «# v0.1.5») */
function cutNotes(text, { from, to }) {
  const all = []; let e = null;
  for (const line of String(text || '').replace(/\r\n?/g, '\n').split('\n')) {
    const h = /^#{1,2}\s+\[?v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\]?(?![0-9.])/.exec(line);
    if (h) { const day = /\b(\d{4}-\d{2}-\d{2})\b/.exec(line); e = { version: h[1], head: h[1] + (day ? ` — ${day[1]}` : ''), lines: [] }; all.push(e); }
    else if (/^#{1,2}\s/.test(line)) e = null;   // a heading of the file itself («Unreleased», «About»)
    else if (e) e.lines.push(line);
  }
  return bounded(all.filter((x) => releaseOrder(x.version, from) > 0 && !(releaseOrder(x.version, to) > 0)).map((x) => ({ version: x.version, head: x.head, body: x.lines.join('\n') })));
}
/** the texts of the releases above `from` and up to `to` (tags) of the same name, the highest first */
function releaseNotes(list, from, to) {
  const a = tagVersion(from), b = tagVersion(to), of = (r) => tagVersion(r.tag_name), day = (r) => (/^\d{4}-\d{2}-\d{2}/.exec(String(r.published_at || '')) || [])[0];
  const l = (Array.isArray(list) ? list : []).filter((r) => r && !r.draft && r.tag_name && (r.tag_name === to || (a && b && of(r) && of(r).name === a.name && releaseOrder(of(r).version, a.version) > 0 && !(releaseOrder(of(r).version, b.version) > 0))));
  if (a && b) l.sort((x, y) => releaseOrder(of(y).version, of(x).version) || 0);
  const all = l.filter((r) => String(r.body || '').trim()).map((r) => { const v = of(r) ? of(r).version : plainText(r.tag_name); return { version: v, head: v + (day(r) ? ` — ${day(r)}` : ''), body: r.body }; });
  return bounded(all);
}
/** commit titles, the newest first → one entry without a version */
function titleNotes(titles, total = titles.length) {
  const l = titles.map((s) => plainText(s).split('\n')[0]).filter(Boolean), shown = l.slice(0, NOTES_ENTRIES);
  return { entries: shown.length ? [{ version: '', head: '', body: shown.map((s) => `- ${s.replace(/^[-*]\s+/, '')}`).join('\n') }] : [], more: Math.max(0, total - shown.length) };
}

module.exports = { REF_OK, NOTES_ENTRIES, NOTES_BYTES, plainText, cutNotes, releaseNotes, titleNotes, SHA, releaseAsset, releaseKey, tagVersion, newerReleases, lookOf, refPatterns, parseRefs, refNews, standing, folderNews, silenced, nextLook, lookDue, openDue };
