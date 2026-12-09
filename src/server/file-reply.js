'use strict';
/**
 * A FILE REPLY (主开发 r10134 (e), lane bl-scratch — the stream class's follow): a shared reply helper of the hub's process. The file's
 * reader holds its error from its creation (r10041: a reader's fault ends THAT reply, never the hub). Where no header went out yet, the
 * fault is answered by a STATUS — 404 for a file that is not there (gone between its stat and its open, a folder in its place), else 500 —
 * as its siblings in channels.js and loop-holds.js answer, and that status SAYS NOTHING OF A BODY IT DOES NOT SEND (主开发 r10528 R2): the
 * caller's length, attachment and type headers are taken off first (a snapshot gone between its stat and its open answered 404 promising N
 * bytes: the client waited, then reported a broken transfer). After the headers, the reply is ended by destroy (a cut is never taken as
 * whole). A client that leaves ends the reader (a cut download held its file handle open before: `pipe` only pauses its source).
 *
 * THE ZIP DOWNLOAD's END (主开发 r10528 R1), by the program's own law — zip(1), DIAGNOSTICS and -MM: «If zip is not able to read a file,
 * it issues a warning but continues», «missing or unreadable new files being skipped», and «after the archive is created, if any files
 * were not readable zip returns the OPEN error code (18 on most systems)». So 18 is a FINISHED archive with files left out: delivered, and
 * the person told what it left out (how many, the first names) through the hub's notice. Any other non-zero end, or a signal, is a CUT:
 * never taken as whole (destroyed — or, before any header, a 500 with its reason and no attachment). A program that never starts: the same
 * 500. Its error output is READ (bounded) for the names it could not read: file-made strings, drawn as text where a person reads them.
 */
const fs = require('fs');

const NOT_THERE = new Set(['ENOENT', 'ENOTDIR', 'EISDIR']);
// the headers a caller sets for the BODY it means to send — a status that sends none takes them off (r10528 R2)
const BODY_HEADERS = ['Content-Length', 'Content-Disposition', 'Content-Type', 'Content-Range', 'Content-Encoding'];
function dropBodyHeaders(res) { for (const h of BODY_HEADERS) { try { res.removeHeader(h); } catch { } } }

/** the reader of `fp`, held for its reply `res` — the caller pipes it into that same reply (test-raw-filename's census reads each caller's site) */
function fileReader(fp, res) {
  const rs = fs.createReadStream(fp);
  rs.on('error', (e) => {
    try {
      if (!res.headersSent) { dropBodyHeaders(res); res.statusCode = NOT_THERE.has(e && e.code) ? 404 : 500; res.end(); }
      else res.destroy();
    } catch { }
  });
  res.once('close', () => { try { rs.destroy(); } catch { } });
  return rs;
}

const ZIP_LEFT_OUT = 18, ZIP_SAID_MAX = 16 * 1024, ZIP_NAMES = 5, ZIP_NAME_MAX = 160;
/** what zip's error output says it left out: { n, names } — a name from each «could not open for reading: X» / «name not matched: X»
 *  line, the count from its closing «skipped: N» when it says one (at least the names it gave, at least 1: 18 means one or more) */
function zipLeftOut(said) {
  const names = [];
  for (const line of String(said || '').split('\n')) {
    const m = /(?:could not open for reading|name not matched|not readable)\s*:\s*(.+?)\s*$/.exec(line);
    if (m && names.length < 1000) names.push(m[1].slice(0, ZIP_NAME_MAX));
  }
  const k = /skipped:\s*(\d+)/.exec(String(said || ''));
  const n = Math.max(1, names.length, k ? Number(k[1]) || 0 : 0);
  return { n, names: names.slice(0, ZIP_NAMES) };
}

/** the zip download's end by its own law — attached BEFORE the caller touches the child's stdout (主开发 r9801 (4): a start that failed has
 *  no stdout); `notice(base, { n, names })` tells the person what a finished archive left out */
function zipReply(child, res, { base = 'archive', notice = null } = {}) {
  let said = '';
  const fail = (why) => {
    if (res.writableEnded || res.destroyed) return;
    try {
      if (!res.headersSent) { dropBodyHeaders(res); res.statusCode = 500; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify({ error: why })); }
      else res.destroy();
    } catch { }
  };
  child.on('error', (e) => fail(`the zip of ${base} could not be made: the archive program did not start (${(e && (e.code || e.message)) || 'error'})`));
  if (child.stderr) child.stderr.on('data', (b) => { if (said.length < ZIP_SAID_MAX) said += String(b).slice(0, ZIP_SAID_MAX - said.length); });   // read whole (the pipe never fills), kept bounded
  child.on('close', (code, signal) => {
    if (res.writableEnded || res.destroyed) return;
    if (code === 0) { res.end(); return; }
    if (code === ZIP_LEFT_OUT && res.headersSent) {   // a FINISHED archive with files left out: delivered whole, the person told
      res.end();
      if (typeof notice === 'function') { try { notice(base, zipLeftOut(said)); } catch { } }
      return;
    }
    fail(signal ? `the zip of ${base} was cut: the archive program was ended (${signal})` : `the zip of ${base} was cut: the archive program ended with ${code}`);
  });
  res.on('close', () => { try { child.kill(); } catch { } });
}

module.exports = { fileReader, zipReply, zipLeftOut, ZIP_LEFT_OUT };
