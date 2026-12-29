'use strict';
// DOES THE DRIVE THAT HOLDS VIBESPACE'S DATA ANSWER (row B-e5ba, cure 2, 主开发 r18781, lane hub-loop-stalls). ORCH. While it does not, conversations wait and a change is
// written later; nobody was told, and a page that stands still looks like a broken program. Every page shows ONE standing line from here, as long as it is so, and
// once more when it is over (src/lib/data-drive-line.js).
//   · THE LOOK: every `EVERY_MS` one question to the data folder, off the loop: is there a file of a name nobody ever used. No cache can answer it, and nothing is read
//     or written. «Not there» is the answer. ONE look is out at a time: a drive that is away holds one thread of the pool here, however long.
//   · AWAY: a look without an answer for `SAY_AFTER_MS`, by the steady clock (a machine that slept is no drive that was away), or looks that came back with a fault of
//     the drive's for as long. `since` is the wall clock's instant at which the first of them was sent; the page says it in the person's own clock.
//   · BACK: the first look that is answered. `back` = from when to when, kept for `BACK_SHOWN_MS`, so that a person who comes a few minutes later still reads why; then gone.
//   · WHAT IS NOT SAVED (`unsaved`): the store writer's one fact (notTaken, 主开发 r18853): how many files hold changes the drive has not taken, since when, and whether it gave
//     no answer or said no, with its code. It stands beside the look: a drive may answer a look and take nothing (full, read-only).
//   · WHAT IT IS CALLED: `net`: a network drive, by the verdict the Settings row shows (src/server/data-folder-notice.js, from the kernel's mount table), taken while
//     all is well; else a disk.
//   · A PAGE'S QUESTION NEVER WAITS FOR THE DRIVE'S RETURN (`guard`): a browser has six connections for a hub, and each question without an answer holds one, so six
//     of them stop the whole page, what the hub knows by heart with them. While the drive is away, a page's GET that has had no answer for `ANSWER_MS` gets one:
//     503, code `storage_drive_away` (the family of codes that the Files window, a viewer and a link read as «its storage did not answer»); what its handler says later goes
//     nowhere. ONE OF A KIND STANDS THERE: while that handler has not come back, the same question is answered at the door, so that a page that asks and is loaded again and
//     again takes no thread more each time. When the drive is back the page asks again what a reconnect asks; an open window is the person's to ask again. Left alone: an answer
//     that has begun, a question about another machine (`host`, /api/hosts/<id>/…: a round of its own, no word of this drive), an agent's.
// Memory alone: GET /api/data-drive and the page's socket are answered without the drive. Not told: a hub whose own thread stands still tells nobody anything; what of
// the hub still asks the drive there is the table of scripts/test-quiet-hub.mjs.
const fs = require('fs');
const path = require('path');

const EVERY_MS = 10e3, SAY_AFTER_MS = 20e3, BACK_SHOWN_MS = 10 * 60e3, ANSWER_MS = 2500, SWEEP_MS = 500;
const AWAY_WORDS = "The drive that holds VibeSpace's data does not answer. Try again when it does.";
const FAULTS = new Set(['EIO', 'ENOTCONN', 'ESTALE', 'ETIMEDOUT', 'EHOSTDOWN', 'EHOSTUNREACH', 'ENETDOWN', 'ENETUNREACH', 'ECONNABORTED', 'EREMOTEIO', 'ENXIO', 'ENODEV', 'ESHUTDOWN']);
/** an error that is the drive's own: it said nothing of the file (src/server/page-files.js asks the same) */
const isFault = (e) => FAULTS.has(e && e.code);

function create({ dataDir, app = null, tell = () => { }, verdict = async () => null, writer = null, stat = (p) => fs.promises.stat(p), now = Date.now, steady = () => performance.now(), set = setTimeout, clear = clearTimeout, log = console,
  everyMs = EVERY_MS, sayAfterMs = SAY_AFTER_MS, backShownMs = BACK_SHOWN_MS, answerMs = ANSWER_MS, sweepMs = SWEEP_MS } = {}) {
  let n = 0, out = null, first = null, away = null, back = null, net = false, next = null, say = null, gone = null, unhook = null, stopped = true;
  const later = (fn, ms) => { const t = set(fn, ms); if (t && t.unref) t.unref(); return t; };
  /** what the drive has not taken, as the store writer tells it now, or null */
  const unsaved = () => { const f = writer && writer.notTaken(); return f ? { files: f.files, since: f.sinceMs, why: f.why, ...(f.code ? { code: f.code } : {}) } : null; };
  const view = () => ({ away: away ? { since: away.since } : null, unsaved: unsaved(), back: back ? { ...back } : null, net });
  const told = () => { try { tell(view()); } catch (e) { log.warn?.(`[data-drive] the pages were not told (${(e && e.code) || 'error'})`); } };
  const iso = (at) => new Date(at).toISOString();   // (the journal's time)

  const waiting = new Set();   // the pages' GETs that have no answer yet: { res, at, url }
  const standing = new Set();   // the questions whose page has its word, or is gone, and whose handler has not come back yet, by their address
  /** the look has no answer for as long as a question may wait: known to be away, or as good as (a person reloads before the twenty seconds are over) */
  const silent = () => !!away || (!!first && steady() - first.steady >= answerMs);
  let sweep = null;
  function guard(req, res, next) {
    const url = req.originalUrl || ''; if (req.method !== 'GET' || !url.startsWith('/api/') || url.startsWith('/api/agent/') || /^\/api\/hosts\/[^/?]+\//.test(url) || (req.query && req.query.host)) return next();
    if (standing.has(url) && silent()) return void instead(res);
    const row = { res, at: steady(), url }; waiting.add(row); res.once('close', () => { waiting.delete(row); if (!res.headersSent && (away || first)) later(() => { if (!res.headersSent && !res.writableEnded && silent()) park(res, url); }, Math.max(0, answerMs - (steady() - row.at))); });   // (its page left: it counts as one that stands there once it has stood as long as any may wait; many answer before)
    res.once('finish', () => waiting.delete(row)); if (away) sweepSoon(); next();
  }
  function sweepSoon() { if (!sweep && !stopped) sweep = later(answerAll, sweepMs); }
  function answerAll() {
    sweep = null; if (!away) return;
    for (const row of waiting) if (steady() - row.at >= answerMs) { waiting.delete(row); if (!row.res.headersSent) refuse(row.res, row.url); }
    if (waiting.size) sweepSoon();
  }
  const instead = (res) => { try { res.set('Cache-Control', 'no-store'); res.status(503).json({ error: AWAY_WORDS, code: 'storage_drive_away', since: away ? away.since : first.at }); return true; } catch { return false; } };
  /** the answer in place of its handler's, which comes when the drive does and is dropped then */
  const refuse = (res, url) => { if (instead(res)) park(res, url); };
  /** nobody waits for this answer any more; its handler stands there until it says something */
  function park(res, url) {
    standing.add(url);
    for (const k of ['setHeader', 'appendHeader', 'removeHeader', 'writeHead', 'flushHeaders']) res[k] = () => res;
    const over = () => { standing.delete(url); return res; }, file = (...a) => { const cb = a[a.length - 1]; if (typeof cb === 'function') cb(Object.assign(new Error('nobody waits for this file any more'), { code: 'ECONNABORTED' })); return over(); };   // (as express tells its handler of a page that left)
    res.end = res.redirect = over; res.sendFile = res.download = file;   // (json and send end in `end`)
    res.write = () => true;
  }

  function isAway() {
    say = null; if (away || !first) return;
    const left = sayAfterMs - (steady() - first.steady); if (left > 0) { say = later(isAway, left); return; }
    away = { since: first.at }; back = null; if (gone) { clear(gone); gone = null; }
    log.warn?.(`[data-drive] the drive with the data folder has not answered since ${iso(away.since)}: the pages say so`); told(); answerAll();
  }
  function answered() {
    first = null; if (say) { clear(say); say = null; } kind();
    standing.clear(); if (!away) return;
    const began = away.since, ended = now(); back = { from: began, to: ended }; away = null; log.warn?.(`[data-drive] the drive with the data folder answers again: it was away from ${iso(began)} to ${iso(ended)}`); told();
    gone = later(() => { gone = null; back = null; told(); }, backShownMs);
  }
  function look() {
    if (out || stopped) return out;
    if (!first) { first = { at: now(), steady: steady() }; say = later(isAway, sayAfterMs); }
    out = Promise.resolve().then(() => stat(path.join(dataDir, `.is-the-drive-there-${process.pid}-${++n}`))).then(() => null, (e) => (e && e.code) || 'error').then((code) => { out = null; if (!stopped && !isFault({ code })) answered(); });
    return out;
  }
  function tick() { next = null; if (stopped) return; look(); next = later(tick, everyMs); }
  let asked = false;
  /** a network drive or not: asked behind a look that was answered, once it is known never again */
  async function kind() { if (asked) return; asked = true; try { const v = await verdict(); if (v && v.state !== 'unknown') net = v.state === 'remote' && !(v.view && v.kind !== 'network'); else asked = false; } catch { asked = false; } }
  if (app && typeof app.get === 'function') app.get('/api/data-drive', (req, res) => { res.set('Cache-Control', 'no-store'); res.json(view()); });
  const it = {
    start() { if (!stopped) return; stopped = false; if (writer) unhook = writer.onNotTaken(told); tick(); },
    stop() { stopped = true; for (const t of [next, say, gone, sweep]) if (t) clear(t); next = say = gone = sweep = null; if (unhook) unhook(); unhook = null; },
    view, look, guard,
  };
  if (app) current = it;   // the hub's one: `pageGuard` stands in front of the routes and asks it
  return it;
}
let current = null;
/** the door in front of the hub's routes (server.js), there before the watch is */
const pageGuard = (req, res, next) => (current ? current.guard(req, res, next) : next());
module.exports = { create, EVERY_MS, SAY_AFTER_MS, BACK_SHOWN_MS, ANSWER_MS, pageGuard, isFault };
