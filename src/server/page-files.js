'use strict';
// THE PAGE'S OWN FILES, KEPT IN MEMORY (row B-e5ba, cure 2, 主开发 r18781, lane hub-loop-stalls). A reload while the drive that holds VibeSpace does not answer
// must bring the whole page or nothing: index.html helps only if what it asks for next comes as well. So the hub keeps the page, its scripts and styles, the
// terminal's style, the fonts (public/fonts.css names them) and the marks of the programs (public/brand) as one set, read beside the loop.
//   · WHILE THE DRIVE ANSWERS NOTHING CHANGES: every request looks at the disk first, off the loop, and is answered from it (the static door, src/server/static-public.js);
//     a build without a restart is seen by the next page, as before.
//   · WHERE THAT LOOK HAS NO ANSWER WITHIN `BOUND_MS`, or comes back with a fault of the drive's (a mount whose program died says so at once), the kept set answers, for this request and for every one behind it until the look comes back: ONE look is out at a
//     time, whatever is asked, so a drive that is away holds one thread of the pool and no page waits twice.
//   · WHILE NO SET IS KEPT (the first moments after a start) the page waits for its look without a bound, as it always did: what stood in its place would be the raw file, without
//     its stamps and its headers, off the same drive.
//   · THE SET IS ONE BUILD: it is replaced whole, once every file of it was read and stood still while all of it was read; the page from memory names the stamps of the
//     kept files, never of others.
//   · THE BOUND: `MOST_BYTES` for the whole set. A set past it is not kept, and that is said once: a reload then waits for the drive, as before.
// What is loaded later (the diagrams, the viewers' own programs) is not in it: it comes when the drive does.
const fs = require('fs');
const path = require('path');
const { isFault } = require('./data-drive.js');

const BOUND_MS = 1000, MOST_BYTES = 32 * 1024 * 1024, AGAIN_MS = 60e3;
const TYPES = Object.freeze({ '.html': 'text/html; charset=UTF-8', '.js': 'application/javascript; charset=UTF-8', '.css': 'text/css; charset=UTF-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' });
const LOCAL = /(href|src)="\/([^"?]+\.(?:js|css))"/g;   // the assets the page names: each gets its own stamp (?v=), so that no browser goes on with one from before an update
const FONT = /url\(\/(fonts\/[\w.-]+\.woff2)\)/g;

/** the page's text with the stamp of each script and style it names; `stampOf(file)` → whole ms, or null (no such file: named as it stands) */
const stamped = (html, stampOf) => html.replace(LOCAL, (m, attr, file) => { const v = stampOf(file); return v == null ? m : `${attr}="/${file}?v=${v}"`; });
const assetsOf = (html) => [...new Set([...html.matchAll(LOCAL)].map((m) => m[2]))];

function create(publicDir, { boundMs = BOUND_MS, mostBytes = MOST_BYTES, againMs = AGAIN_MS, log = console, later = setTimeout, clear = clearTimeout, now = Date.now } = {}) {
  const ELSEWHERE = { 'xterm.css': path.join(publicDir, '..', 'node_modules/@xterm/xterm/css/xterm.css') };   // the terminal's style is served out of its package (server.js)
  const at = (name) => ELSEWHERE[name] || path.join(publicDir, name);
  const stampOf = (st) => Math.floor(st.mtimeMs);
  let n = 0, set = null, taking = null, failedAt = null, late = false, tooLarge = false;
  const looks = new Map();   // what is asked → the look that is out
  /** one look, shared by all who ask the same meanwhile */
  function look(what, fn) { let p = looks.get(what); if (!p) { p = Promise.resolve().then(fn).finally(() => { looks.delete(what); late = false; }); p.catch(() => { }); looks.set(what, p); } return p; }
  /** its answer, or `null` where it has none within the bound (from then on nobody waits until a look has come back) */
  async function within(what, fn) {
    if (late) return null;
    let t = null; const bound = new Promise((r) => { t = later(() => { late = looks.size > 0; r(null); }, boundMs); if (t && t.unref) t.unref(); });
    try { return await Promise.race([look(what, fn), bound]); } finally { clear(t); }
  }

  /** the page and the stamps of what it names, off the disk; a set that is older is taken anew, also where this read came too late for who asked: a slow drive's new build is the next page's */
  async function readPage() {
    const html = await fs.promises.readFile(at('index.html'), 'utf-8'), stamps = new Map();
    await Promise.all(assetsOf(html).map(async (name) => { stamps.set(name, await fs.promises.stat(at(name)).then(stampOf, (e) => { if (isFault(e)) throw e; return null; })); }));
    if (!set || html !== set.html || [...stamps].some(([name, v]) => v != null && (set.files.get(name) || {}).stamp !== v)) take();
    return { html, stamps };
  }
  /** THE PAGE: what the disk holds now, else the kept one → its text, or null: no such file, or the drive said no and nothing is kept (the caller goes on as for a file that is not there) */
  async function page() {
    let seen = null; try { seen = await (set ? within('page', readPage) : look('page', readPage)); } catch (e) { if (!isFault(e)) return null; }   // no such file, or not readable: as before
    if (seen) return stamped(seen.html, (name) => seen.stamps.get(name));
    return set ? stamped(set.html, (name) => (set.files.get(name) || {}).stamp) : null;
  }

  /** every file of the set, one after the other → { html, files } or null: a file changed while it was read (a build is under way), or all of it is past the bound */
  async function readSet() {
    const files = new Map(); let bytes = 0;
    const read = async (name) => {
      const before = await fs.promises.stat(at(name)); bytes += before.size; if (bytes > mostBytes) { if (!tooLarge) { tooLarge = true; log.warn?.(`[page-files] the page's own files are more than ${Math.round(mostBytes / 1048576)} MB: none is kept in memory, and a reload waits for the drive`); } return false; }
      const body = await fs.promises.readFile(at(name)), after = await fs.promises.stat(at(name));
      if (after.mtimeMs !== before.mtimeMs || after.size !== before.size || body.length !== after.size) return false;
      files.set(name, { body, stamp: stampOf(after), etag: `W/"${after.size.toString(16)}-${after.mtime.getTime().toString(16)}"`, modified: after.mtime.toUTCString(), type: TYPES[path.extname(name)] }); return true;
    };
    if (!(await read('index.html'))) return null;
    const html = files.get('index.html').body.toString('utf-8');
    for (const name of assetsOf(html)) { try { if (!(await read(name))) return null; } catch (e) { if (!e || e.code !== 'ENOENT') throw e; } }   // named and not there (not built): the page names it as it stands
    const css = files.get('fonts.css');
    if (css) for (const [, name] of css.body.toString('utf-8').matchAll(FONT)) { try { if (!files.has(name) && !(await read(name))) return null; } catch (e) { if (!e || e.code !== 'ENOENT') throw e; } }
    const marks = await fs.promises.readdir(at('brand')).catch((e) => { if (e && e.code === 'ENOENT') return []; throw e; });
    for (const name of marks) if (/^[\w.-]+\.svg$/.test(name) && !(await read(`brand/${name}`))) return null;
    for (const [name, f] of files) if (stampOf(await fs.promises.stat(at(name))) !== f.stamp) return null;   // a build that landed between two of them: a set of two builds
    tooLarge = false;
    return { html, files };
  }
  /** take the set anew, beside whoever asked; one at a time, and one that did not come whole is tried again a minute later at the earliest */
  function take() {
    if (taking || (failedAt !== null && Math.abs(now() - failedAt) < againMs)) return taking;
    taking = readSet().then((s) => { if (s) set = s; return !!s; }, (e) => { log.warn?.(`[page-files] the page's own files were not read (${(e && e.code) || 'error'}): what is kept of them stays`); return false; }).then((whole) => { failedAt = whole ? null : now(); return whole; }).finally(() => { taking = null; });
    return taking;
  }

  /** A FILE OF THE SET, asked for by the browser: from the disk by whoever serves it (`next`) while that answers, else the kept bytes, under the headers that the disk's would have */
  function serve(req, res, next) {
    const name = String(req.path || '').slice(1), k = (req.method === 'GET' || req.method === 'HEAD') && name !== 'index.html' && set ? set.files.get(name) : null;
    if (!k) return next();
    return within('answers', () => fs.promises.stat(at(`.is-the-drive-there-${process.pid}-${++n}`)).then(() => true, (e) => !isFault(e))).then((answered) => {   // does the disk answer at all: one look for all who ask, for a name nobody used (a mount answers for the page's own out of its cache)
      if (answered) return next();
      res.set('ETag', k.etag); res.set('Last-Modified', k.modified); if (k.type) res.set('Content-Type', k.type);
      const v = req.query && req.query.v; res.set('Cache-Control', typeof v === 'string' && v !== String(k.stamp) ? 'no-store' : 'public, max-age=0');   // under another build's address: not to be kept as that one's
      return res.send(k.body);
    }).catch(next);
  }
  return { page, serve, take, facts: () => ({ kept: set ? set.files.size : 0, bytes: set ? [...set.files.values()].reduce((n, f) => n + f.body.length, 0) : 0, late, out: looks.size }) };
}

const made = new Map();
/** THE ONE SET of a folder: the page's route and the static door ask the same */
function of(publicDir) { const key = path.resolve(publicDir); let p = made.get(key); if (!p) made.set(key, p = create(key)); return p; }

module.exports = { of, create, stamped, assetsOf, BOUND_MS, MOST_BYTES };
