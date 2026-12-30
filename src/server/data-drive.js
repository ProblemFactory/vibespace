'use strict';
// DOES THE DRIVE THAT HOLDS VIBESPACE'S DATA ANSWER (row B-e5ba, cure 2, 主开发 r18781, lane hub-loop-stalls). ORCH. While it does not, conversations wait and a change is
// written later; nobody was told, and a page that stands still looks like a broken program. Every page shows ONE standing line from here, as long as it is so, and
// once more when it is over (src/lib/data-drive-line.js).
//   · THE LOOK: every `EVERY_MS` one question to the data folder, off the loop: is there a file of a name nobody ever used. No cache can answer it, and nothing is read
//     or written. «Not there» is the answer. ONE look is out at a time: a drive that is away holds one thread of the pool here, however long. It goes past the line in front of a drive
//     (src/server/drive-gate.js): it asks whether the drive answers, not whether other drives leave it a place.
//   · AWAY: a look without an answer for `SAY_AFTER_MS`, by the steady clock (a machine that slept is no drive that was away), or looks that came back with a fault of
//     the drive's for as long. It counts from the instant the look was really sent, and before it is said the hub's own thread takes one turn more: a hub that was held
//     itself has the answer lying there unread, and blames no drive. `since` is the wall clock's instant at which the first of them was sent; the page says it in the person's own clock.
//   · BACK: the first look that is answered. `back` = from when to when, kept for `BACK_SHOWN_MS`, so that a person who comes a few minutes later still reads why; then gone.
//   · WHAT IS NOT SAVED (`unsaved`): the store writer's one fact (notTaken, 主开发 r18853), of the files under the data folder alone (a mailbox may be kept on another drive): how many hold changes the drive has not taken, since when, and whether it gave
//     no answer or said no, with its code. It stands beside the look: a drive may answer a look and take nothing (full, read-only).
//   · WHAT IT IS CALLED: `net`: a network drive, by the verdict the Settings row shows (src/server/data-folder-notice.js, from the kernel's mount table), taken while
//     all is well; else a disk.
//   · A PAGE'S QUESTION NEVER WAITS FOR THE DRIVE'S RETURN (`guard`): a browser has six connections for a hub, and each question without an answer holds one, so six
//     of them stop the whole page, what the hub knows by heart with them. While the drive is away, a page's GET, or a read that it asks by POST (`READ_BY_POST`), that has had no answer for `ANSWER_MS` gets one:
//     503, code `storage_drive_away` (the family of codes that the Files window, a viewer and a link read as «its storage did not answer»); what its handler says later goes
//     nowhere. ONE OF A KIND STANDS THERE: while that handler has not come back, the same question is answered at the door, so that a page that asks and is loaded again and
//     again takes no thread more each time. When the drive is back the page asks again what a reconnect asks; an open window is the person's to ask again.
//   · LEFT ALONE, for the word would be false, or its asker has a bound and words of its own: an answer that has begun; a question about another machine (`host`,
//     /api/hosts/<id>/…, what a mount there has not uploaded yet); an agent's; a sign-in's landing and a search at a vendor (`ELSEWHERE`); and the file roads (`FILE_ROADS`: a listing, a download, an archive, a workbook:
//     bounds of 15 to 60 s, words of their own), but for a path on the mount that the data folder lies on. Which mount a path lies on is asked of the kernel's table, read while
//     all is well: by its name alone, no disk is asked. Where there is no such table (macOS), it is the folder VibeSpace is installed in.
//   · A PERSON'S PRESS DOES NOT WAIT FOR IT EITHER (row B-574d (c), 主开发 r19493): the store writer asks this watch (`onDrive`) whether the drive is silent, and has it look at once, for a press that waits for its
//     landing (src/store-writer.js, `press: true`). The answer such a press gets says «not on the disk» in its
//     door's own way, and `actWord` lays the reason beside it (`drive: 'silent'`), so that the page says it in one sentence whatever door it was (src/lib/utils.js).
//   · WHAT WAS SAID TO BE KEPT IS TOLD AS LOST where the hub went before it was written: `run` names this start of the hub, so a page that knew of unsaved files and meets another start says so
//     (src/lib/data-drive-line.js). A stop that got them onto the disk after all says that first (`atStop`, behind the writer's last flush).
// Memory alone: GET /api/data-drive and the page's socket are answered without the drive. Not told: a hub whose own thread stands still tells nobody anything; what of
// the hub still asks the drive there is the table of scripts/test-quiet-hub.mjs.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createHash, randomUUID } = require('crypto');
const { mountOf } = require('../local-index.js');
const { dropBodyHeaders } = require('./file-reply.js');

const FILE_ROADS = /^\/api\/(?:files|file\/[\w-]+|download|download-zip|archive\/[\w-]+|dir-complete|home-folders)(?:\?|$)/;
const ELSEWHERE = /^\/api\/(?:channels\/oauth\/cb\/|(?:machine-mounts\/[^/?]+\/not-uploaded|channels\/search\/full|apps\/search|browser\/builds\/available)(?:\?|$))/;
// a person's reads, which the page asks by POST at «…/read» (row B-fa62): the page's own closed list, word for word (src/lib/shared-gets.js). test-data-drive holds the two together, test-person-reads that list to the hub's routes
const READ_BY_POST = /^\/api\/(?:vault|automation|may-use|accounts|hosts|connections|frontends)\/(?:.+\/)?read$/;
/** what a question of the page stands at the drive as: its address, and for a read by POST what it asks for too (its print, never its words); null: no question, it changes something */
const askOf = (req, url) => (req.method === 'GET' ? url : req.method === 'POST' && READ_BY_POST.test(url.split('?')[0]) ? `${url} ${createHash('sha256').update(JSON.stringify(req.body ?? null)).digest('hex')}` : null);
const TABLE_MS = 60e3;   // the kernel's table of mounts: read again behind an answered look, a minute later at the earliest
const EVERY_MS = 10e3, SAY_AFTER_MS = 20e3, BACK_SHOWN_MS = 10 * 60e3, ANSWER_MS = 2500, SWEEP_MS = 500;
const AWAY_WORDS = "The drive that holds VibeSpace's data does not answer. Try again when it does.";
const FAULTS = new Set(['EIO', 'ENOTCONN', 'ESTALE', 'ETIMEDOUT', 'EHOSTDOWN', 'EHOSTUNREACH', 'ENETDOWN', 'ENETUNREACH', 'ECONNABORTED', 'EREMOTEIO', 'ENXIO', 'ENODEV', 'ESHUTDOWN']);
/** an error that is the drive's own: it said nothing of the file (src/server/page-files.js asks the same) */
const isFault = (e) => FAULTS.has(e && e.code);

function create({ dataDir, app = null, tell = () => { }, verdict = async () => null, writer = null, gate = null, stat = (p) => { const ask = () => fs.promises.stat(p); return gate ? gate.past(ask) : ask(); }, table = () => fs.promises.readFile('/proc/self/mountinfo', 'utf8'), land = (p) => fs.promises.realpath(p), now = Date.now, steady = () => performance.now(), set = setTimeout, clear = clearTimeout, log = console,
  everyMs = EVERY_MS, sayAfterMs = SAY_AFTER_MS, backShownMs = BACK_SHOWN_MS, answerMs = ANSWER_MS, sweepMs = SWEEP_MS } = {}) {
  let n = 0, out = null, first = null, away = null, back = null, net = false, next = null, say = null, gone = null, unhook = null, ungate = null, stopped = true, owedSaid = false;
  const run = randomUUID();   // this start of the hub
  const later = (fn, ms) => { const t = set(fn, ms); if (t && t.unref) t.unref(); return t; };
  /** what the drive has not taken, as the store writer tells it now, or null */
  const unsaved = () => { const f = writer && writer.notTaken(dataDir); return f ? { files: f.files, since: f.sinceMs, why: f.why, ...(f.code ? { code: f.code } : {}) } : null; };
  /** the calls that wait in memory in front of the data folder's drive (src/server/drive-gate.js), or null: what waits for another one is no word of this */
  const line = () => { const at = gate && gate.driveOf(dataDir), d = at && gate.facts().drives.find((x) => x.at === at.at); return d && d.waiting ? { calls: d.waiting, since: d.since } : null; };
  const view = () => ({ away: away ? { since: away.since } : null, unsaved: unsaved(), waiting: line(), back: back ? { ...back } : null, net, run });
  let calls = 0;   // how many waited as the pages were told last
  const told = () => { try { const v = view(); calls = v.waiting ? v.waiting.calls : 0; owedSaid = !!v.unsaved; tell(v); } catch (e) { log.warn?.(`[data-drive] the pages were not told (${(e && e.code) || 'error'})`); } };
  const iso = (at) => new Date(at).toISOString();   // (the journal's time)

  let mounts = '', home = path.resolve(dataDir), landed = false, tableAt = null;
  /** where the data folder lies, by its links' end and the kernel's table: while all is well */
  async function places() {
    if (tableAt !== null && steady() - tableAt < TABLE_MS) return; tableAt = steady();
    try { if (!landed) { home = String(await land(home)); landed = true; } } catch { /* asked again behind a later look */ }
    try { mounts = String(await table()); } catch { /* no such table: by the install's folder */ }
  }
  /** does this path lie on the data folder's drive, by its name */
  const onIt = (p) => { const mine = mountOf(home, mounts), its = mine && mountOf(p, mounts), own = path.dirname(home); return mine ? !!its && its.target === mine.target : p === own || p.startsWith(own + path.sep); };
  /** the paths a file road is asked about, as the road reads them (`~` is the home, and so is no path at all); null: no file road */
  function pathsOf(req, url) {
    if (!FILE_ROADS.test(url)) return null;
    const q = req.query || {}, one = (v) => { const s = String(Array.isArray(v) ? v[0] : v); return path.resolve(s === '~' || s.startsWith('~/') ? os.homedir() + s.slice(1) : s); };
    let bases = []; try { bases = JSON.parse(String(q.bases || '[]')); } catch { bases = []; }
    return [q.path || q.dir || q.root || '~', ...(Array.isArray(bases) ? bases : []).filter((b) => typeof b === 'string' && b)].map(one);
  }
  const waiting = new Set();   // the pages' questions that have no answer yet: { res, at, ask, paths }
  /** may the drive's word stand in the place of this one's answer? */
  const itsOwn = (row) => !row.paths || row.paths.some(onIt);
  const standing = new Set();   // the questions whose page has its word, or is gone, and whose handler has not come back yet, by their address (askOf)
  /** the look has no answer for as long as a question may wait: known to be away, or as good as (a person reloads before the twenty seconds are over) */
  const silent = (looks = 1) => !!away || (!!first && steady() - first.steady >= answerMs * looks);   // (`looks`: for how many times that long)
  /** …or it answers, and a write has had no answer for as long as one is given */
  const quiet = () => silent() || (unsaved() || {}).why === 'no answer';
  let sweep = null;
  function guard(req, res, next) {
    const url = req.originalUrl || ''; if (!url.startsWith('/api/') || url.startsWith('/api/agent/') || /^\/api\/hosts\/[^/?]+\//.test(url) || ELSEWHERE.test(url) || (req.query && req.query.host)) return next();
    const ask = askOf(req, url); if (ask === null) return next();
    if (standing.has(ask) && silent()) return void instead(res);
    const row = { res, at: steady(), ask, paths: pathsOf(req, url) }; waiting.add(row); res.once('close', () => { waiting.delete(row); if (!res.headersSent && (away || first) && itsOwn(row)) later(() => { if (!res.headersSent && !res.writableEnded && silent()) park(res, ask); }, Math.max(0, answerMs - (steady() - row.at))); });   // (its page left: it counts as one that stands there once it has stood as long as any may wait; many answer before)
    res.once('finish', () => waiting.delete(row)); if (away) sweepSoon(); next();
  }
  function sweepSoon() { if (!sweep && !stopped) sweep = later(answerAll, sweepMs); }
  function answerAll() {
    sweep = null; if (!away) return;
    for (const row of waiting) if (steady() - row.at >= answerMs) { waiting.delete(row); if (!row.res.headersSent && itsOwn(row)) refuse(row.res, row.ask); }
    if (waiting.size) sweepSoon();
  }
  let failed = false;
  const instead = (res) => { try { dropBodyHeaders(res); res.set('Cache-Control', 'no-store'); res.status(503).json({ error: AWAY_WORDS, code: 'storage_drive_away', since: away ? away.since : first.at }); return true; } catch (e) { if (!failed) log.warn?.(`[data-drive] a page's question could not be given the word in its answer's place (${(e && e.code) || 'error'}); said once`); failed = true; return false; } };
  /** the answer in place of its handler's, which comes when the drive does and is dropped then */
  const refuse = (res, ask) => {
    if (!instead(res)) return; const req = res.req; park(res, ask);
    if (req) res.once('finish', () => { try { const its = req.socket; Object.defineProperty(req, 'socket', { configurable: true, value: Object.create(its, { destroy: { value: () => its } }) }); } catch { } });   // a handler that ends in next(error) has express close its connection, and by then the browser asks for something else on it (the rest of it stays the real one's: node goes on reading there)
  };
  /** nobody waits for this answer any more; its handler stands there until it says something */
  function park(res, ask) {
    standing.add(ask);
    for (const k of ['setHeader', 'appendHeader', 'removeHeader', 'writeHead', 'flushHeaders']) res[k] = () => res;
    const over = () => { standing.delete(ask); return res; }, file = (...a) => { const cb = a[a.length - 1]; if (typeof cb === 'function') cb(Object.assign(new Error('nobody waits for this file any more'), { code: 'ECONNABORTED' })); return over(); };   // (as express tells its handler of a page that left)
    res.end = res.redirect = over; res.sendFile = res.download = file;   // (json and send end in `end`)
    res.write = () => true;
  }

  function isAway(sure = false) {
    say = null; if (away || !first) return;
    const left = sayAfterMs - (steady() - first.steady); if (left > 0) { say = later(isAway, left); return; }
    if (!sure) { say = later(() => isAway(true), 0); return; }   // a timer runs before what the disk said while this thread stood still: one turn more, and an answer that lies there is heard
    away = { since: first.at }; back = null; if (gone) { clear(gone); gone = null; }
    log.warn?.(`[data-drive] the drive with the data folder has not answered since ${iso(away.since)}: the pages say so`); told(); answerAll();
  }
  function answered() {
    first = null; if (say) { clear(say); say = null; } kind(); places();
    standing.clear(); if (!away) return;
    const began = away.since, ended = now(); back = { from: began, to: ended }; away = null; log.warn?.(`[data-drive] the drive with the data folder answers again: it was away from ${iso(began)} to ${iso(ended)}`); told();
    gone = later(() => { gone = null; back = null; told(); }, backShownMs);
  }
  function look() {
    if (out || stopped) return out;
    if (!first) first = { at: now(), steady: steady(), unsent: true };
    out = Promise.resolve().then(() => { if (first && first.unsent) { first = { at: now(), steady: steady() }; say = later(isAway, sayAfterMs); } return stat(path.join(dataDir, `.is-the-drive-there-${process.pid}-${++n}`)); }).then(() => null, (e) => (e && e.code) || 'error').then((code) => { out = null; if (!stopped && !isFault({ code })) answered(); });
    return out;
  }
  function tick() { next = null; if (stopped) return; look(); if (away && ((line() || {}).calls || 0) !== calls) told(); next = later(tick, everyMs); }   // (the gate tells its begin and its end; between them the number is told at most once a look, where it is another one)
  let asked = false;
  /** a network drive or not: asked behind a look that was answered, once it is known never again */
  async function kind() { if (asked) return; asked = true; try { const v = await verdict(); if (v && v.state !== 'unknown') net = v.state === 'remote' && !(v.view && v.kind !== 'network'); else asked = false; } catch { asked = false; } }
  if (app && typeof app.get === 'function') app.get('/api/data-drive', (req, res) => { res.set('Cache-Control', 'no-store'); if (!stopped) look(); res.json({ ...view(), silent: silent() }); });   // (`silent`: for a page whose own act waits, src/lib/utils.js `whileItWaits`: this very ask sends a look where none is out)
  const it = {
    start() {
      if (!stopped) return; stopped = false;
      if (writer) { const hooks = [writer.onNotTaken(told), typeof writer.onDrive === 'function' ? writer.onDrive({ dir: path.resolve(dataDir), silent, look }) : null]; unhook = () => { for (const off of hooks) if (off) off(); }; }
      if (gate) ungate = gate.on(told);
      tick();
    },
    stop() { stopped = true; for (const t of [next, say, gone, sweep]) if (t) clear(t); next = say = gone = sweep = null; if (unhook) unhook(); if (ungate) ungate(); unhook = ungate = null; },
    /** the hub's stop, behind the writer's last flush: what the pages were told is not saved lies on the disk now → told, or they would say at the next start that it may be lost */
    atStop() { if (owedSaid !== !!unsaved()) told(); },
    view, look, guard, quiet,
  };
  if (app) current = it;   // the hub's one: `pageGuard` stands in front of the routes and asks it
  return it;
}
let current = null;
/** the door in front of the hub's routes (server.js), there before the watch is */
const pageGuard = (req, res, next) => (current ? current.guard(req, res, next) : next());
/** the drive says nothing now, or takes nothing of what is written: why an act is not on the disk */
const isSilent = () => !!current && current.quiet();
const ofAgent = (req) => String((req && (req.originalUrl || req.url)) || '').startsWith('/api/agent/');
const NOT_THERE = /not[-_](?:on[-_]disk|durable|written)/;
/** AN ACT'S ANSWER THAT SAYS «NOT ON THE DISK» SAYS WHY, where the drive's silence is why: `drive: 'silent'` beside the door's own words. In front of the doors, so that it hears what goes out last */
function actWord(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD' || ofAgent(req)) return next();
  const json = res.json;
  res.json = function said(b) { return json.call(this, b && typeof b === 'object' && !Array.isArray(b) && (b.notOnDisk === true || NOT_THERE.test(String(b.code || ''))) && isSilent() ? { ...b, drive: 'silent' } : b); };
  return next();
}
module.exports = { create, EVERY_MS, SAY_AFTER_MS, BACK_SHOWN_MS, ANSWER_MS, pageGuard, actWord, isSilent, isFault };
