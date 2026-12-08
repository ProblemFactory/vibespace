'use strict';
/**
 * A FILE REPLY (主开发 r10134 (e), lane bl-scratch — the stream class's follow). The file's reader holds its error from its creation
 * (r10041: a reader's fault ends THAT reply, never the hub). Where no header went out yet, the fault is answered by a STATUS — 404 for a
 * file that is not there (gone between its stat and its open, a folder in its place), else 500 — as its siblings in channels.js and
 * loop-holds.js answer; after the headers, the reply is ended by destroy (a cut is never taken as whole). A client that leaves ends the
 * reader (a cut download held its file handle open before: `pipe` only pauses its source).
 */
const fs = require('fs');

const NOT_THERE = new Set(['ENOENT', 'ENOTDIR', 'EISDIR']);

/** the reader of `fp`, held for its reply `res` — the caller pipes it into that same reply (test-raw-filename's census reads each caller's site) */
function fileReader(fp, res) {
  const rs = fs.createReadStream(fp);
  rs.on('error', (e) => {
    try {
      if (!res.headersSent) { res.statusCode = NOT_THERE.has(e && e.code) ? 404 : 500; res.end(); }
      else res.destroy();
    } catch { }
  });
  res.once('close', () => { try { rs.destroy(); } catch { } });
  return rs;
}

module.exports = { fileReader };
