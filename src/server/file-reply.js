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
const { StringDecoder } = require('string_decoder');   // 主开发 r10848 R2: one decoder a stream

const NOT_THERE = new Set(['ENOENT', 'ENOTDIR', 'EISDIR']);
// the headers a caller sets for the BODY it means to send — a status that sends none takes them off (r10528 R2); its cache lifetime too
// (r11123: a refusal is never kept by the browser as the body would have been — the channels' file, avatar and emoji replies set one)
const BODY_HEADERS = ['Content-Length', 'Content-Disposition', 'Content-Type', 'Content-Range', 'Content-Encoding', 'Cache-Control'];
function dropBodyHeaders(res) { for (const h of BODY_HEADERS) { try { res.removeHeader(h); } catch { } } }

/** has the one who asked left already? (its `close` is past, and says nothing a second time) */
const replyGone = (res) => res.destroyed === true || !!(res.req && res.req.socket && res.req.socket.destroyed === true);

/** A FILE'S READER ENDS WITH ITS REPLY (主开发 r15957's class at the hub's own doors): a client that left — now, or while its file was still
 *  being found (`close` is past: only `destroyed` says it) — leaves no file open; `pipe` only pauses its source. The reply's SOCKET is
 *  asked and heard too: a second request waiting its turn on one connection is not told by Node 22 (src/interface/relay.js). → the reader */
function endsWithReply(rs, res) {
  const sock = (res.req && res.req.socket) || null;
  const end = () => { try { rs.destroy(); } catch { } };
  if (replyGone(res)) { end(); return rs; }
  if (typeof res.once === 'function') res.once('close', end);   // a caller's stand-in answer object hears nothing
  if (sock && typeof sock.once === 'function') { sock.once('close', end); rs.once('close', () => sock.removeListener('close', end)); }
  return rs;
}

/** the reader of `fp` (of its `range` {start, end} alone, where one is asked), held for its reply `res` — the caller pipes it into that same reply (test-raw-filename's census reads each caller's site) */
function fileReader(fp, res, range = undefined) {
  const rs = fs.createReadStream(fp, range);
  rs.on('error', (e) => {
    try {
      if (!res.headersSent) { dropBodyHeaders(res); res.statusCode = NOT_THERE.has(e && e.code) ? 404 : 500; res.end(); }
      else res.destroy();
    } catch { }
  });
  return endsWithReply(rs, res);
}

const ZIP_LEFT_OUT = 18, ZIP_SAID_MAX = 16 * 1024, ZIP_NAMES = 5, ZIP_NAME_MAX = 160, ZIP_LINE_MAX = 4 * 1024;
/** 主开发 r10848 R1 / r10854 — AS MEASURED (the system's Zip 3.0, July 5th 2008, its archive to its output): WITHOUT -q its error output
 *  carries «  adding: NAME …» for EVERY file, «zip warning: could not open for reading: NAME» for each file it could not read, and at its
 *  end «files/entries read: N (…)  skipped: N (…)»; WITH -q it carries only «zip warning: Permission denied», once a file — NO name, NO
 *  count. So neither road passes the quiet switch, and what is KEPT of the error output is the program's WARNING lines and its closing
 *  COUNT line only: a per-file line is read and dropped as it comes — the pipe is always drained, and nothing is bounded by their number */
const ZIP_KEEP = /zip warning:|could not open for reading|name not matched|not readable|skipped:\s*\d+/;
/** r10953 P1: THE COUNT COMES FROM THE PROGRAM's CLOSING LINE ONLY — «files/entries read: N (…)  skipped: N (…)», whole, and the LAST line it
 *  wrote: a file whose NAME holds those words never sets the count (more of the program's output follows it), and an output that never
 *  reached its closing line (cut short) says no count */
const ZIP_CLOSING = /^\s*files\/entries read:\s*\d+\s*\([^)]*\)\s+skipped:\s*(\d+)\s*\([^)]*\)\s*$/;
const closingCountOf = (line) => { const m = ZIP_CLOSING.exec(String(line || '').replace(/\r$/, '')); return m ? Number(m[1]) : null; };
const lastCountOf = (text) => { const ls = String(text || '').split('\n').filter((l) => l.trim()); return ls.length ? closingCountOf(ls[ls.length - 1]) : null; };
const ZIP_NAMED = /(?:could not open for reading|name not matched|not readable)\s*:\s(.*)$/;
/** what zip's kept lines say it left out: { n, names } — a name from each «could not open for reading: X» / «name not matched: X» line,
 *  shown as it is (its trailing spaces kept, a name past ZIP_NAME_MAX cut and marked «…»), the first ZIP_NAMES. r10854: A COUNT IS SAID
 *  ONLY WHEN THE PROGRAM SAID IT — its closing «skipped: N» (`count`, else read from the text); none read (another program's shape, an
 *  output cut short, the quiet shape): `n` is null and the notice says NO number */
function zipLeftOut(text, count = undefined, printed = undefined, first = null) {
  const names = Array.isArray(first) ? first.slice() : [];   // r10990 (A): the stream's first names, kept apart from the bounded text
  if (!Array.isArray(first)) for (const line of String(text || '').split('\n')) {
    const m = ZIP_NAMED.exec(line.replace(/\r$/, ''));
    if (m && m[1] && names.length < 1000) names.push(m[1].length > ZIP_NAME_MAX ? m[1].slice(0, ZIP_NAME_MAX) + '…' : m[1]);
  }
  const k = count === undefined ? lastCountOf(text) : count;
  return { n: Number.isFinite(k) && k > 0 ? k : null, names: names.slice(0, ZIP_NAMES), printed: printed === undefined ? names.length : printed };   // `printed`: every name the program printed (r10953 P2)
}
/** the zip's error output, kept: its warning lines (bounded) and its closing count — through ONE decoder for the whole stream (r10848 R2:
 *  a name of several bytes a letter split across two chunks stays whole); a per-file line is dropped as it comes */
function zipSaid() {
  const dec = new StringDecoder('utf8');
  let kept = '', part = '', last = '', printed = 0;
  const first = [];   // r10990 (A): the first names the program printed, kept APART from the bounded text (a flood of unnamed warnings
                      // before them never leaves the notice saying the program named none)
  const take = (line) => {
    if (line.trim()) last = line;   // r10953 P1: the program's LAST line, kept whatever the kept text's bound — its closing count, or none
    const named = ZIP_NAMED.exec(line.replace(/\r$/, ''));
    if (named) { printed++; if (named[1] && first.length < ZIP_NAMES) first.push(named[1].length > ZIP_NAME_MAX ? named[1].slice(0, ZIP_NAME_MAX) + '…' : named[1]); }   // r10953 P2: every name it printed, counted past the kept bound too
    if (!ZIP_KEEP.test(line)) return;   // a per-file line («  adding: …»): read and dropped
    if (kept.length < ZIP_SAID_MAX) kept += (line + '\n').slice(0, ZIP_SAID_MAX - kept.length);
  };
  const feed = (s) => { const lines = (part + s).split('\n'); part = lines.pop(); if (part.length > ZIP_LINE_MAX) part = part.slice(0, ZIP_LINE_MAX); for (const l of lines) take(l); };
  return {
    add(b) { feed(typeof b === 'string' ? b : dec.write(b)); },
    leftOut() { feed(dec.end()); if (part) { take(part); part = ''; } return zipLeftOut(kept, closingCountOf(last), printed, first); },
  };
}

/** the person's words for a finished zip that left files out (r10638, r10854): { key, params, text } — `key` the i18n key the page words,
 *  `text` its English filled in ONE pass with a function (a name holding «{n}» or «$&» is shown as it is). A number only where the program
 *  said one; names only where it named them; `lo.unnamed`: the machine that made it handed no error output (the device road) */
const ZIP_WORDS = Object.freeze({
  counted: 'The zip of «{name}» was downloaded without {n} file(s) it could not read: {names}',
  countedAmong: 'The zip of «{name}» was downloaded without {n} file(s) it could not read, among them: {names}',
  countedUnnamed: 'The zip of «{name}» was downloaded without {n} file(s) it could not read (the archive program did not name them)',
  namedUncounted: 'The zip of «{name}» was downloaded without some files it could not read, among them: {names} (the archive program said no number)',
  neither: 'The zip of «{name}» was downloaded without some files it could not read (the archive program named none and said no number)',
  device: 'The zip of «{name}» was downloaded without some files it could not read (the machine that made it did not name them)',
  namedMismatched: 'The zip of «{name}» was downloaded without some files it could not read, among them: {names} (the archive program\'s count did not match the files it named)',
});
function zipLeftOutWords(base, lo) {
  const names = (lo && lo.names) || [], k = lo ? Number(lo.n) : NaN, figure = Number.isFinite(k) && k > 0 ? k : null;
  // r10953 P2: A COUNT AND ITS NAMES AGREE, OR THE COUNT IS NOT SAID — the program's figure against every name it printed (never «without
  // 2 file(s)» above three names); where they differ the words name the files with no figure and say why
  const printed = lo && Number.isFinite(Number(lo.printed)) ? Number(lo.printed) : names.length, mismatched = figure != null && printed > 0 && figure !== printed;
  const n = mismatched ? null : figure;
  const key = lo && lo.unnamed ? ZIP_WORDS.device : mismatched ? ZIP_WORDS.namedMismatched : n != null ? (names.length ? (n > names.length ? ZIP_WORDS.countedAmong : ZIP_WORDS.counted) : ZIP_WORDS.countedUnnamed) : (names.length ? ZIP_WORDS.namedUncounted : ZIP_WORDS.neither);
  const params = { name: String(base), n: n == null ? '' : n, names: names.join(', ') };
  return { key, params, text: key.replace(/\{(name|names|n)\}/g, (m, p) => String(params[p])) };
}

/** the zip download's end by its own law — attached BEFORE the caller touches the child's stdout (主开发 r9801 (4): a start that failed has
 *  no stdout); `notice(base, { n, names })` tells the person what a finished archive left out */
function zipReply(child, res, { base = 'archive', notice = null } = {}) {
  const said = zipSaid();
  const fail = (why) => {
    if (res.writableEnded || res.destroyed) return;
    try {
      if (!res.headersSent) { dropBodyHeaders(res); res.statusCode = 500; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify({ error: why })); }
      else res.destroy();
    } catch { }
  };
  child.on('error', (e) => fail(`the zip of ${base} could not be made: the archive program did not start (${(e && (e.code || e.message)) || 'error'})`));
  // r10638 (the class's own law on the streams this commit made): the zip child's TWO PIPES hold their errors — its output's fault is a
  // cut; its error output read whole (the pipe never fills), kept as a bounded head and tail
  if (child.stdout) child.stdout.on('error', (e) => fail(`the zip of ${base} was cut: its output failed (${(e && (e.code || e.message)) || 'error'})`));
  if (child.stderr) { child.stderr.on('error', () => { }); child.stderr.on('data', (b) => said.add(b)); }
  child.on('close', (code, signal) => {
    if (res.writableEnded || res.destroyed) return;
    if (code === 0) { res.end(); return; }
    if (code === ZIP_LEFT_OUT && res.headersSent) {   // a FINISHED archive with files left out: delivered whole, the person told
      res.end();
      if (typeof notice === 'function') { try { notice(base, said.leftOut()); } catch { } }
      return;
    }
    fail(signal ? `the zip of ${base} was cut: the archive program was ended (${signal})` : `the zip of ${base} was cut: the archive program ended with ${code}`);
  });
  const left = () => { try { child.kill(); } catch { } };
  if (replyGone(res)) left(); else res.on('close', left);   // gone while the folder was still being found: its archive is not made
}

module.exports = { fileReader, endsWithReply, replyGone, dropBodyHeaders, zipReply, zipLeftOut, zipSaid, zipLeftOutWords, ZIP_WORDS, ZIP_LEFT_OUT };
