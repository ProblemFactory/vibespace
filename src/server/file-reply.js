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

const ZIP_LEFT_OUT = 18, ZIP_SAID_MAX = 16 * 1024, ZIP_NAMES = 5, ZIP_NAME_MAX = 160, ZIP_LINE_MAX = 4 * 1024;
/** 主开发 r10848 R1 / r10854 — AS MEASURED (the system's Zip 3.0, July 5th 2008, its archive to its output): WITHOUT -q its error output
 *  carries «  adding: NAME …» for EVERY file, «zip warning: could not open for reading: NAME» for each file it could not read, and at its
 *  end «files/entries read: N (…)  skipped: N (…)»; WITH -q it carries only «zip warning: Permission denied», once a file — NO name, NO
 *  count. So neither road passes the quiet switch, and what is KEPT of the error output is the program's WARNING lines and its closing
 *  COUNT line only: a per-file line is read and dropped as it comes — the pipe is always drained, and nothing is bounded by their number */
const ZIP_KEEP = /zip warning:|could not open for reading|name not matched|not readable|skipped:\s*\d+/;
const lastCountOf = (text) => { const ks = [...String(text || '').matchAll(/skipped:\s*(\d+)/g)]; return ks.length ? Number(ks[ks.length - 1][1]) : null; };
/** what zip's kept lines say it left out: { n, names } — a name from each «could not open for reading: X» / «name not matched: X» line,
 *  shown as it is (its trailing spaces kept, a name past ZIP_NAME_MAX cut and marked «…»), the first ZIP_NAMES. r10854: A COUNT IS SAID
 *  ONLY WHEN THE PROGRAM SAID IT — its closing «skipped: N» (`count`, else read from the text); none read (another program's shape, an
 *  output cut short, the quiet shape): `n` is null and the notice says NO number */
function zipLeftOut(text, count = undefined) {
  const names = [];
  for (const line of String(text || '').split('\n')) {
    const m = /(?:could not open for reading|name not matched|not readable)\s*:\s(.*)$/.exec(line.replace(/\r$/, ''));
    if (m && m[1] && names.length < 1000) names.push(m[1].length > ZIP_NAME_MAX ? m[1].slice(0, ZIP_NAME_MAX) + '…' : m[1]);
  }
  const k = count === undefined ? lastCountOf(text) : count;
  return { n: Number.isFinite(k) && k > 0 ? k : null, names: names.slice(0, ZIP_NAMES) };
}
/** the zip's error output, kept: its warning lines (bounded) and its closing count — through ONE decoder for the whole stream (r10848 R2:
 *  a name of several bytes a letter split across two chunks stays whole); a per-file line is dropped as it comes */
function zipSaid() {
  const dec = new StringDecoder('utf8');
  let kept = '', part = '', count = null;
  const take = (line) => {
    if (!ZIP_KEEP.test(line)) return;   // a per-file line («  adding: …»): read and dropped
    const k = /skipped:\s*(\d+)/.exec(line); if (k) count = Number(k[1]);   // the closing count, kept whatever the kept text's bound
    if (kept.length < ZIP_SAID_MAX) kept += (line + '\n').slice(0, ZIP_SAID_MAX - kept.length);
  };
  const feed = (s) => { const lines = (part + s).split('\n'); part = lines.pop(); if (part.length > ZIP_LINE_MAX) part = part.slice(0, ZIP_LINE_MAX); for (const l of lines) take(l); };
  return {
    add(b) { feed(typeof b === 'string' ? b : dec.write(b)); },
    leftOut() { feed(dec.end()); if (part) { take(part); part = ''; } return zipLeftOut(kept, count); },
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
});
function zipLeftOutWords(base, lo) {
  const names = (lo && lo.names) || [], k = lo ? Number(lo.n) : NaN, n = Number.isFinite(k) && k > 0 ? k : null;
  const key = lo && lo.unnamed ? ZIP_WORDS.device : n != null ? (names.length ? (n > names.length ? ZIP_WORDS.countedAmong : ZIP_WORDS.counted) : ZIP_WORDS.countedUnnamed) : (names.length ? ZIP_WORDS.namedUncounted : ZIP_WORDS.neither);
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
  res.on('close', () => { try { child.kill(); } catch { } });
}

module.exports = { fileReader, zipReply, zipLeftOut, zipSaid, zipLeftOutWords, ZIP_WORDS, ZIP_LEFT_OUT };
