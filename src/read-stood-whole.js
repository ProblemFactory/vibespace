'use strict';
// AN OLDER AGENT's READ, JUDGED BY ONE RULE (主开发 r7522 (1); lane card-door-in-chat — the short-read law, unit D's cure). An agent
// that does not say `read-range-counted` in its hello PADS a short read with zeros to the length asked. It reads short only when the
// file SHRANK under the read — a file that only GREW is read whole (a live conversation's transcript grows during every turn). So its
// bytes stand when a stat AFTER the read finds the file at least as long as the end of the bytes asked; at the very size it had before,
// the time must be the one stated before too (rewritten in place under the read). PURE: the caller states the file again; the four
// readers of the hub use this one rule (src/remote-fs.js, src/hosts.js, src/ctx-sync.js, src/server/desktop-access.js).
/** before {size, mtimeMs?} (the stat the read was asked from), after {size, mtimeMs?} (a stat after it), askedEnd (the end of the
 *  bytes asked) → true when an uncounted read of it stands whole */
function stoodWhole(before, after, askedEnd) {
  if (!after || !Number.isFinite(Number(after.size))) return false;
  if (Number(after.size) < Number(askedEnd)) return false;   // shrank under the read: an older agent padded it with zeros
  if (before && Number.isFinite(Number(before.mtimeMs)) && Number(after.size) === Number(before.size) && Number(after.mtimeMs) !== Number(before.mtimeMs)) return false;   // the same size, another time: rewritten under the read
  return true;
}
module.exports = { stoodWhole };
