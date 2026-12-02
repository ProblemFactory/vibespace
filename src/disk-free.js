'use strict';
/**
 * THE BY-ITSELF FLOOR (主开发 r6592: ONE rule for everything a hub fetches BY ITSELF — the earlier-messages walk, a channel's
 * attachments fetched by themselves): what runs by itself PAUSES while the data folder's disk has less free than the SMALLER
 * of 5 GiB and a tenth of the disk; a disk that cannot be read HOLDS too (never read as enough). ONE reader, here:
 * fs.promises.statfs off the loop, ONE read in flight a folder (a read that has not answered is never asked again while it
 * is out — a dead mount holds one pool thread, not four), remembered 60 s, each caller's wait bounded by `deadlineMs`; a
 * folder not made yet is read at its nearest existing ancestor. Every caller reads THIS module (lane lg-providers' walk,
 * lane bl-vault's attachments by themselves); none writes a second one.
 */
const fs = require('fs');
const path = require('path');

const GiB = 1024 * 1024 * 1024;
const FLOOR_CAP_BYTES = 5 * GiB;
const OPEN_FLOOR_CAP_BYTES = 1 * GiB;
const MEMO_MS = 60e3;
const ANCESTORS_MAX = 8;
const memo = new Map();   // the folder (resolved) -> { at, v, out }

/** One read of a folder's disk: `{free, total}` bytes, or null (no statfs, a refusal, nothing readable up to 8 ancestors). */
async function readOnce(dir, statfs) {
  let d = dir;
  for (let i = 0; i <= ANCESTORS_MAX; i++) {
    try {
      const s = await statfs(d);
      const free = Number(s.bavail) * Number(s.bsize), total = Number(s.blocks) * Number(s.bsize);
      return Number.isFinite(free) && Number.isFinite(total) && total > 0 ? { free, total } : null;
    } catch (e) {
      if (!e || e.code !== 'ENOENT') return null;
      const up = path.dirname(d);
      if (up === d) return null;
      d = up;
    }
  }
  return null;
}

/** THE READER: `{free, total}` or null — a READING remembered 60 s (a «not read» never: the next ask reads again, 主开发 r7808 (2b)),
 *  one read in flight a folder, the wait bounded (null at the bound). */
function diskFree(dir, { deadlineMs = 5000, statfs = null } = {}) {
  const key = path.resolve(String(dir || '.'));
  let m = memo.get(key);
  if (!m) { m = { at: 0, v: null, out: null }; memo.set(key, m); }
  if (m.at && Date.now() - m.at < MEMO_MS) return Promise.resolve(m.v);
  const sf = statfs || (fs.promises && typeof fs.promises.statfs === 'function' ? fs.promises.statfs : null);
  if (!sf) { m.at = 0; m.v = null; return Promise.resolve(null); }   // 主开发 r7808 (2b): «not read» is never remembered as a state of the disk
  // 主开发 r7267 (D): ONE read in flight however long it stands (a dead mount holds one pool thread, not one a minute); meanwhile each
  // caller's answer is null at its bound — «unread», which the walk's hold says on its record
  if (!m.out) {
    const p = readOnce(key, sf).then((v) => v, () => null).then((v) => { if (m.out === p) { m.v = v; m.at = v ? Date.now() : 0; m.out = null; } return v; });   // r7808 (2b): a reading is remembered 60 s, a «not read» never (the next ask reads again)
    m.out = p;
  }
  let timer = null;
  const bound = new Promise((r) => { timer = setTimeout(() => r(null), Math.max(0, Number(deadlineMs) || 0)); if (timer.unref) timer.unref(); });
  return Promise.race([m.out, bound]).finally(() => clearTimeout(timer));
}

/** THE FLOOR of a disk of `total` bytes: min(5 GiB, a tenth of it). */
function byItselfFloor(total) { return Math.min(FLOOR_CAP_BYTES, Number(total) / 10); }

/** THE OPEN FLOOR (r6592 A1, lane nl-mounts' person's open): an open's stream stops only where the disk would keep less than
 *  the SMALLER of 1 GiB and a fiftieth of the disk — a person's own act gives way later than what runs by itself. */
function openFloor(total) { return Math.min(OPEN_FLOOR_CAP_BYTES, Number(total) / 50); }

/** THE HOLD over one read: null = run; `{why: 'unread'}` = the disk was not read; `{why: 'low', free, floor}` = under the floor. */
function byItselfHold(read) {
  if (!read || !(Number(read.total) > 0) || !Number.isFinite(Number(read.free))) return { why: 'unread' };
  const floor = byItselfFloor(read.total);
  return Number(read.free) < floor ? { why: 'low', free: Number(read.free), floor } : null;
}

module.exports = { diskFree, byItselfFloor, byItselfHold, openFloor, FLOOR_CAP_BYTES, OPEN_FLOOR_CAP_BYTES, MEMO_MS };
