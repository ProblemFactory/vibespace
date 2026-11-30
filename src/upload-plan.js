'use strict';
/**
 * B-1db4 (主开发 r6556, lane nl-mounts): AN UPLOAD NEVER REPLACES AN ENTRY THAT STANDS AT ITS NAME WITHOUT THE PERSON'S WORD — the
 * page's decision, PURE. Before an upload is sent its TOP names (a file's own name, a folder upload's root) that already stand where
 * it would land are asked about ONCE for the batch, with the paste's own question («Overwrite?», src/lib/file-explorer-ops.js
 * _paste); `planUpload` says which files are then sent: all of them with the word (`overwrite`), else every file whose top does not
 * stand (the standing ones left out and said). The ask itself is src/lib/upload-ask.js; the hub's check is POST /api/upload/check.
 */
const topOf = (name) => String(name).split('/')[0];
/** The distinct top names of an upload, in order. */
function topsOf(names) { return [...new Set((names || []).map(topOf).filter(Boolean))]; }
/** `names[i]` is file i's upload name; `stand` the tops that stand; `overwrite` the person's answer. */
function planUpload(names, stand, overwrite) {
  const list = names || [];
  const standing = new Set(stand || []);
  if (!standing.size || overwrite) return { overwrite: !!(standing.size && overwrite), keep: list.map((_, i) => i), skipped: [] };
  const keep = [], skipped = [];
  list.forEach((n, i) => { const top = topOf(n); if (!standing.has(top)) keep.push(i); else if (!skipped.includes(top)) skipped.push(top); });
  return { overwrite: false, keep, skipped };
}
/** Names a person reads in one line: «a», «b», «c» +N (the first `max`). */
function listNames(names, max = 5) {
  const all = names || [];
  const shown = all.slice(0, max).map((n) => `«${n}»`).join(', ');
  return all.length > max ? `${shown} +${all.length - max}` : shown;
}
/** B-1db4's round (主开发 r6657 2): THE EXPLORER's RETRY after its one request failed, from the hub's answer `d` (null when the hub
 *  did not answer: a proxy's page, a cut connection). `landed` = the files 1..k−1 that LANDED (B-422c: taken only when the answer
 *  counted THIS request and lists fewer than all); `refused` = file k when the hub refused it BY NAME (final, never sent again);
 *  `from` = the first file the retry sends. PURE, so a leg runs the arithmetic itself (an index off by one drops a file silently). */
function retryAfter(n, d, names) {
  const answered = !!(d && typeof d === 'object');
  const landed = answered && Array.isArray(d.landed) && d.landedOf === n && d.landed.length < n ? d.landed : [];
  const refused = answered && d.code === 'upload_target_stands' && (landed.length || !(Array.isArray(d.landed) && d.landed.length))
    ? { name: (names || [])[landed.length], error: d.error, code: d.code, params: d.params } : null;
  return { answered, landed, refused, from: landed.length + (refused ? 1 : 0) };
}
/** The most top names one check asks about (the hub refuses more: `check_too_many`); the page asks in slices of it. */
const CHECK_MAX = 2000;
module.exports = { topOf, topsOf, planUpload, listNames, retryAfter, CHECK_MAX };
