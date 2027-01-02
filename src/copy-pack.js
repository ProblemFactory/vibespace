'use strict';
/**
 * copy-pack.js — SHARED (row B-333c): A COPY OF A PAIRED MACHINE's CONVERSATION THAT NOBODY OPENS LIES PACKED, AND NEVER GOES ⇒ kb-file-structure «A COPY THAT RESTS IS PACKED».
 *
 * A program clears its own conversations away after some weeks (Claude after thirty days), on a paired machine as here. The copy of one that somebody opened here (data/remote-jsonl/<machine>/<conversation>.jsonl, src/hosts.js) went after thirty days as well,
 * and then nobody had it. Now it is packed instead (`<machine>/packed/<its name>.gz`, about a tenth of it), its record beside it, and laid out again before anybody looks for it: every road that reads a copy finds one, and none of them knows of this.
 *   · IN A FOLDER DOWN: a VibeSpace from before this row, to which a person went back, removes whatever is thirty days old in the machine's own folder, by no name, and looks into no folder below it. What was deleted there meanwhile is told by the list of the deleted (`sweep`).
 *   · WHEN: nobody opened it for REST_MS (`usedAt`: an opening is a use, src/hosts.js asks `ready`; not only the day its last bytes came). One that is not a conversation's own, and one that waits for another file, stay as they are: src/hosts.js _restsFor judges that.
 *   · THE ONE THAT STANDS PLAIN IS THE TRUTH: where both stand, one of the two acts was broken off, or an older VibeSpace brought it anew, and the packed one goes at the next sweep.
 *   · IT MAY BE THE LAST THERE IS: what was packed is unpacked once more and counted before the plain one goes, and that one has to stand as it was read. One that cannot be laid out (no room on the disk, a broken file) stays as it is.
 *   · ONE ACT A COPY AT A TIME (`inTurn`), in the hub's own thread: whoever asks for it meanwhile waits for that one.
 *   · ITS TIMES ARE THE PLAIN ONE's: the line «copy from …» and the search's place in it go by them, in whole milliseconds.
 * Off the loop; it asks no machine.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { pipeline } = require('stream/promises');
const FC = require('./fd-close.js');
const fsp = fs.promises;

const REST_MS = 30 * 86400000, DAY = 86400000, FOLDER = 'packed', TAIL = '.gz', TEMP = '.end-tmp';   // (TEMP: the name of a landing's own file, src/copy-end.js isLeftover: what a stopped hub left of one goes at the next start)
const WHERE = 'a kept copy', say = (l) => console.warn(l);
const below = (copy) => path.join(folderOf(path.dirname(copy)), path.basename(copy)), recordOf = (f) => `${f}.meta`;
/** where those of one machine lie, whose folder is `dir`; where a copy lies packed */
const folderOf = (dir) => path.join(dir, FOLDER);
const packedName = (copy) => below(copy) + TAIL;
/** when somebody last had to do with it */
const usedAt = (s) => Math.max(s.atimeMs, s.mtimeMs);
const none = (e) => !!e && (e.code === 'ENOENT' || e.code === 'ENOTDIR'), look = (f) => fsp.stat(f).catch((e) => { if (none(e)) return null; throw e; });
const same = (a, b) => !!a && !!b && a.ino === b.ino && a.size === b.size && a.mtimeMs === b.mtimeMs;   // (not by its last use: a disk counts this very reading as one)
/** …in seconds, as a file system is told: the middle of that millisecond, for a whole one may come back as the one before it */
const sec = (ms) => (Math.floor(ms) + 0.5) / 1000;
const away = (f) => fsp.rm(f, { force: true });

const turns = new Map();   // a copy → the act that is under way
function inTurn(copy, act) { const mine = Promise.resolve(turns.get(copy)).catch(() => { }).then(act), kept = mine.catch(() => { }).finally(() => { if (turns.get(copy) === kept) turns.delete(copy); }); turns.set(copy, kept); return mine; }
/** whoever takes copies away waits for what is under way with them (`named(copy)`) */
const quiet = (named) => Promise.all([...turns].filter(([copy]) => named(copy)).map(([, act]) => act));

/** one file, by what `read` makes of it, into a new one beside its place, synced, and then its name; whatever fails leaves nothing. `check(its own file)` before the name: what it throws, or `false`, lands nothing → did it land */
async function lay(to, read, { mode = 0o600, times = null, check = async () => true } = {}) {
  const tmp = to + TEMP;
  try {
    await away(tmp); let out = await fsp.open(tmp, 'wx', mode), failed = null;
    try { await read(out); try { await out.sync(); } catch (e) { if (!FC.syncUnsupportedLands(e, WHERE, say)) throw e; } } catch (e) { failed = e; }
    out = await FC.closeWrittenHandle(out, WHERE, (l) => { failed = failed || Object.assign(new Error(l), { code: 'ECOPYCLOSE' }); }); if (failed) throw failed;
    if (!(await check(tmp))) return false; if (times) await fsp.utimes(tmp, ...times); await fsp.rename(tmp, to); return true;   // (its times behind the check, which reads it: a disk counts that as a use)
  } finally { await away(tmp).catch(() => { }); }
}
const through = (from, turn) => (out) => pipeline(fs.createReadStream(from), turn, (its) => out.writeFile(its));
/** its record goes where it goes: which file it is of, how long that was. → was there one */
const layRecord = async (from, to) => { const text = await fsp.readFile(from).catch((e) => { if (none(e)) return null; throw e; }); return text !== null && lay(to, (out) => out.writeFile(text)); };
const counts = (said) => async (its) => { for await (const b of its) said.n += b.length; };
const lengthOf = async (gz) => { const said = { n: 0 }, turn = zlib.createGunzip(), count = counts(said); await pipeline(fs.createReadStream(gz), turn, count); return said.n; };   // (all that could fail is made before the file is opened)

/** → true: it lies packed now · false: there is none, or somebody had to do with it meanwhile. What throws leaves it as it was */
const pack = (copy, { gone = () => false } = {}) => inTurn(copy, async () => {
  const was = await look(copy), to = packedName(copy); if (!was || gone()) return false; await fsp.mkdir(path.dirname(to), { mode: 0o700 }).catch((e) => { if (!e || e.code !== 'EEXIST') throw e; });   // (never the folder above it: that machine was taken off the list)
  const check = async (tmp) => { const n = await lengthOf(tmp); if (n !== was.size) throw Object.assign(new Error(`a kept copy is not what was packed: ${n} bytes, ${was.size} meant`), { code: 'ECOPYPROOF' }); return !gone() && same(await look(copy), was); };
  await layRecord(recordOf(copy), recordOf(below(copy))); if (!(await lay(to, through(copy, zlib.createGzip()), { mode: was.mode & 0o777, times: [sec(was.atimeMs), sec(was.mtimeMs)], check }))) { if (!(await look(to))) await away(recordOf(below(copy))); return false; }
  await fsp.unlink(copy); await away(recordOf(copy)); return true;
});
/** A COPY IS ASKED FOR: one that lies packed is laid out, and one that stands was used today → true: it was packed. `gone(when it was used last)`: it was deleted since. What throws bears `packed`: there is one, and it could not be laid out */
const ready = (copy, { gone = () => false } = {}) => inTurn(copy, async () => {
  const s = await look(copy), now = Date.now(); if (s) { if (now - usedAt(s) > DAY) await fsp.utimes(copy, now / 1000, sec(s.mtimeMs)).catch(() => { }); return false; }
  const gz = packedName(copy), was = await look(gz); if (!was || gone(usedAt(was))) return false;
  try { await layRecord(recordOf(below(copy)), recordOf(copy)); await lay(copy, through(gz, zlib.createGunzip()), { mode: was.mode & 0o777, times: [now / 1000, sec(was.mtimeMs)] }); } catch (e) { throw Object.assign(e, { packed: true }); }
  await away(gz); await away(recordOf(below(copy))); return true;
});
/** what lies packed of one machine (`dir`: its folder), once a sweep: one whose plain copy stands goes, one that was deleted since it was used last (by a VibeSpace that knew nothing of this folder), what a stopped hub left (`since`: this one's start), and a record with nothing beside it */
async function sweep(dir, { gone = () => false, since = 0, leftover = () => false } = {}) {
  const at = folderOf(dir); let names = []; try { names = await fsp.readdir(at); } catch (e) { if (none(e)) return; throw e; }
  for (const n of names) try {
    const f = path.join(at, n); if (leftover(n)) { const s = await look(f); if (s && s.mtimeMs < since) await away(f); continue; }
    const name = n.replace(/(?:\.gz|\.meta)$/, ''), copy = path.join(dir, name); if (n.endsWith('.meta')) { if (!names.includes(name + TAIL) && !turns.has(copy)) await away(f); continue; }
    await inTurn(copy, async () => { const s = await look(f); if (s && ((await look(copy)) || gone(name.replace(/\.jsonl$/, ''), usedAt(s)))) { await away(f); await away(recordOf(below(copy))); } });
  } catch { /* the next sweep */ }
}

module.exports = { REST_MS, folderOf, packedName, usedAt, pack, ready, quiet, sweep };
