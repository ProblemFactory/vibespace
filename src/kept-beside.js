'use strict';
/**
 * src/kept-beside.js — THE NAME A VERSION OF A FILE IS KEPT UNDER, BESIDE THE ONE THAT TOOK ITS PLACE (主开发 r19005, lane bl-storage; here for every road since
 * r19231, lane hub-loop-stalls). Two texts met at one name and nobody's words are thrown away: one stands at the name, the other lies beside it,
 *
 *     notes (kept here 2026-12-28 21.47).md                 a folder mounted on a machine: what was changed here (src/webdav.js)
 *     notes (kept from harbour 2026-12-29 01.21).md         a Task Group's folder on two machines: from which one (src/ctx-sync.js)
 *
 * so that its own program still opens it, whoever reads the folder sees whose it is and when it was put aside, and no name is ever taken twice.
 */
const fsp = require('fs').promises;
const path = require('path');

const FORM = /^(.*) \(kept (?:here|from [^()/]+) \d{4}-\d{2}-\d{2} \d{2}\.\d{2}(?: \d{1,2})?\)((?:\.[^./]*)?)$/s;
/** a path → its folder, its name and its ending, the name cut (by whole letters) where the kept one would be too long for a disk: 255 bytes */
function partsOf(p, room = 200) {
  let { dir, name, ext } = path.parse(p); if (Buffer.byteLength(ext) > 20) { name += ext; ext = ''; }
  while (Buffer.byteLength(name) > room) name = [...name].slice(0, -1).join('');
  return { dir, name, ext };
}
/** a machine's name as part of a file's: nothing that a file system or this form reads as its own */
function machineWord(name) {
  let s = String(name == null ? '' : name).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff/\\:*?"<>|()]+/g, ' ').replace(/\s+/g, ' ').trim();
  while (Buffer.byteLength(s) > 40) s = [...s].slice(0, -1).join('').trim();
  return s || 'another machine';
}
/** is `q` a version of some file that was kept by this rule; `of`: of that very file */
function isKept(q, of = null) {
  const at = FORM.exec(path.basename(q)); if (!at) return false; if (of === null) return true;
  const { name, ext } = partsOf(of, Infinity), cut = Buffer.byteLength(name) > 100 && Buffer.byteLength(at[1]) > 100 && name.startsWith(at[1]);   // (a long name was cut)
  return path.dirname(q) === path.dirname(of) && at[2] === ext && (at[1] === name || cut);
}
/** a free name beside that one, handed to `put` (→ null: taken meanwhile, the next one). `from`: the machine whose version it is; none: this one's, «kept here» */
async function beside(p, put, { from = null } = {}) {
  const whose = from === null ? 'here' : `from ${machineWord(from)}`, { dir, name, ext } = partsOf(p, 204 - Buffer.byteLength(whose));
  const now = new Date(), two = (n) => String(n).padStart(2, '0'), at = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())} ${two(now.getHours())}.${two(now.getMinutes())}`;
  for (let i = 1; i < 100; i++) {
    const to = path.join(dir, `${name} (kept ${whose} ${at}${i > 1 ? ` ${i}` : ''})${ext}`);
    if (await fsp.lstat(to).then(() => true, (e) => e.code !== 'ENOENT')) continue;
    const r = await put(to); if (r) return r;
  }
  throw Object.assign(new Error('no free name beside it'), { code: 'EEXIST' });
}

/** the same form as rsync's own pattern, for a road that leaves these names alone (src/ctx-sync.js) */
const N = '[0-9]', PATTERN = `* (kept * ${N}${N}${N}${N}-${N}${N}-${N}${N} ${N}${N}.${N}${N}*)*`;

module.exports = { beside, isKept, machineWord, PATTERN };
