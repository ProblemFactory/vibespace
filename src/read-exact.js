'use strict';
// THE SHORT-READ LAW's ONE COUNTED READER, the hub's side (主开发 r7297 / r7308 / r7322 the law; r7700 this reader — lane
// card-door-in-chat). A read by position answers HOW MANY bytes it read; a buffer is zeros past that count. A positional read
// delivers EXACTLY its ask or it is «not read»: these two readers loop to the ask or the first zero count and answer the count
// read — never padded, never more than the ask, never a short count taken for the whole. A short count is the CALLER's to judge:
// each caller keeps its own words and codes for «not read whole» (409 not_read_whole, ESHORTREAD, a held answer). A read
// ERROR is thrown as is. The device agent's own reads go through ITS reader, attach-roads.js `readAt` (the agent's bundle); a
// module the hub and the agent SHARE (src/dir-ops.js) reads through this one, bundled into both.
// scripts/test-positional-read-census.mjs holds every positional read under src/ to these two, or to a stream KEPT by name.
const fs = require('fs');

/** Read `len` bytes at `pos` (null: the descriptor's own position) into `buf` at `off`; answers the count read (0..len).
 *  `most`: the most one call asks (a site that read in bounded pieces keeps its piece). */
function readExactSync(fd, buf, off, len, pos, most = Infinity) {
  let got = 0;
  while (got < len) {
    const n = fs.readSync(fd, buf, off + got, Math.min(len - got, most), pos == null ? null : pos + got);
    if (!(n > 0)) break;
    got += n;
  }
  return got;
}

/** The same over a FileHandle (fs.promises): answers the count read (0..len). */
async function readExact(fh, buf, off, len, pos, most = Infinity) {
  let got = 0;
  while (got < len) {
    const { bytesRead } = await fh.read(buf, off + got, Math.min(len - got, most), pos == null ? null : pos + got);
    if (!(bytesRead > 0)) break;
    got += bytesRead;
  }
  return got;
}

/** r7717 (主开发: «never a silent shorter answer»): the WHOLE window or «not read». Answers `len` (the count), or throws an error
 *  coded ESHORTREAD whose words say both counts — the site's own catch decides what a person or an agent is told. */
const notRead = (got, len, what) => Object.assign(new Error(`${what ? what + ': ' : ''}${got} of ${len} bytes read — not read`), { code: 'ESHORTREAD', got, len });
function readWholeSync(fd, buf, off, len, pos, what = '') {
  const got = readExactSync(fd, buf, off, len, pos);
  if (got < len) throw notRead(got, len, what);
  return got;
}
async function readWhole(fh, buf, off, len, pos, what = '') {
  const got = await readExact(fh, buf, off, len, pos);
  if (got < len) throw notRead(got, len, what);
  return got;
}

module.exports = { readExactSync, readExact, readWholeSync, readWhole };
