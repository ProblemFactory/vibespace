'use strict';
/**
 * own-lines-store.js — ORCH (row B-333c; 主开发 r19476, r19478; lane lg-vault-file): THE LINES VIBESPACE KEEPS OF A CONVERSATION ITSELF, written when its window goes and read when it is opened again ⇒ kb-file-structure «OUR OWN LINES». Which lines are read, and as
 * what: src/own-lines.js (PURE).
 *   keepWindow   THE KEEP: a window's files (src/server/wrapper-files.js) become one run of its conversation, before they go. In their order, each line once by its number, the pieces of one text as one line, the vault's secrets and what is one by its shape taken
 *                out, to a name beside it, synced, renamed. What is kept already of that run is read first, so a keep adds and never takes away. ONE AT A TIME for the whole hub: many windows end together, and each keep reads and writes all of its files; one
 *                that a reader waits for goes in front, a run that is judged anew behind all.
 *   readRuns     THE READ, for a conversation with no window: its runs, the newest READ_MAX of them. What a window of it that is no more has not given yet (the hub was killed, the machine was, a disk was full) is kept first; where that fails the read fails: a chat
 *                that is short is never shown as if it were whole. A reader waits OWED_MS for it at the most: «not loaded», and the page asks again by itself.
 *   rowsBeside   the conversations of a program that are kept, for its list: held in memory, read once behind the first ask, for nobody else writes here.
 *   keepCopy     what VibeSpace has of a conversation whose program's own file is gone (src/record-copy.js): written as a run is, by whoever found it gone (src/server/conversation-record.js).
 *   dropConversation   all of one conversation's, for whoever deletes it.
 * WHAT IS KEPT IS NEVER LET GO (r19514): no bound over all of it; a run that has grown to RUN_MOST is kept no further (`full` in its foot).
 * Nothing here holds the loop: every read and write is asked of the system's threads, and what is done with a page is cut at SLICE_MS.
 */
const fs = require('fs');
const path = require('path');
const { StringDecoder } = require('string_decoder');
const OWN = require('../own-lines.js');
const FC = require('../fd-close.js');
const RING = require('../ring-read.js');
const { numberIn, numberOf, overOf } = require('../said-journal.js');
const { readExact } = require('../read-exact.js');

const PAGE = 1024 * 1024, SLICE_MS = 10, AT_ONCE = 32 * 1024;   // AT_ONCE: that many characters of lines are judged together (src/own-lines.js maskRows)
const READ_MAX = 32 * 1024 * 1024;   // a conversation is read from its newest lines back to here, as a live one is (src/server/journal-head.js)
const RUN_MOST = 80 * 1024 * 1024;   // …and one run is kept up to here, from its first line on (主开发 r19514): what a wrapper's two files hold and its ring behind them, with room, so that nothing a wrapper has is left out. Then nothing more, and the chat says so where that is
const FOOT_MOST = 16 * 1024, OURS = `.${process.pid}-${require('crypto').randomBytes(4).toString('hex')}.tmp`;   // OURS: what this very hub is writing (a number of a process comes again)
const LOOK_MS = 10000, HELD_MS = 60000, OWED_MS = 20000, AGAIN_MS = 5 * 60000;   // a conversation's windows are looked for again · its records, read, wait that long for the next page of it · a reader waits for a keep · a run that could not be judged anew is tried again
const WARN = (l) => console.warn(l);
const codeOf = (e) => (e && e.code) || 'an error';
const missingFile = (e) => !!e && (e.code === 'ENOENT' || e.code === 'ENOTDIR');
const dataOf = (buffersDir) => path.dirname(path.resolve(String(buffersDir)));
const dirOf = (dataDir, program, conv) => path.join(dataDir, OWN.FOLDER, OWN.folderOf(program, conv));
/** does VibeSpace hold the only copy of what this program said? null: no such program here (its plugin is off, or did not load): its lines are judged by themselves */
const programKeeps = (program) => { let h = null; try { h = require('../harnesses').get(program); } catch { return null; } return h.store?.keepsHead === true; };
const pacer = () => { let at = performance.now(); return async () => { if (performance.now() - at > SLICE_MS) { await RING.turn(); at = performance.now(); } }; };

/** the whole lines of a file, a page of it a turn (`from`: from that byte on, its first part of a line left out); a last line without its end too; no such file: none */
async function* pagesOf(file, { from = 0 } = {}) {
  let fh = null;
  try {
    try { fh = await fs.promises.open(file, 'r'); } catch (e) { if (missingFile(e)) return; throw e; }
    const { size } = await fh.stat(), buf = Buffer.alloc(Math.min(PAGE, Math.max(1, size - from))), dec = new StringDecoder('utf8');
    let carry = [], first = from > 0;
    for (let at = from; at < size;) {
      const got = await readExact(fh, buf, 0, Math.min(buf.length, size - at), at);
      if (!got) break;
      at += got;
      const lines = dec.write(buf.subarray(0, got)).split('\n'), rest = lines.pop();
      if (!lines.length) { carry.push(rest); continue; }   // a line longer than a page: its parts are joined once, at its end
      lines[0] = carry.join('') + lines[0]; carry = [rest];
      if (first) { lines.shift(); first = false; }
      if (lines.length) yield lines;
    }
    const end = carry.join('');
    if (end && !first) yield [end];
  } finally { if (fh) await fh.close().catch((e) => WARN(`[own-lines] a file that was read did not close (${(e && e.code) || 'an error'})`)); }
}
/** the foot of a run's file → its facts, or null: none (not a file of ours, or one that was never finished) */
async function footIn(file) {
  let fh = null;
  try {
    fh = await fs.promises.open(file, 'r');
    const { size, mtimeMs } = await fh.stat(), n = Math.min(size, FOOT_MOST), buf = Buffer.alloc(n), got = n ? await readExact(fh, buf, 0, n, size - n) : 0;
    const text = buf.toString('utf8', 0, got).trimEnd(), foot = JSON.parse(text.slice(text.lastIndexOf('\n') + 1));
    return OWN.isFoot(foot) ? { ...foot, size, laid: Math.round(mtimeMs) } : null;
  } catch (e) { if (missingFile(e) || e instanceof SyntaxError) return null; throw e; } finally { if (fh) await fh.close().catch((e) => WARN(`[own-lines] a file that was read did not close (${(e && e.code) || 'an error'})`)); }
}

/** what a window's side file says of whose lines these are → { program, conv, cwd, name, host } | null: no such file, or no conversation in it yet */
async function whoseIs(buffersDir, id) {
  let side = null;
  try { side = JSON.parse(await fs.promises.readFile(path.join(buffersDir, `${id}.json`), 'utf8')); } catch (e) { if (missingFile(e) || e instanceof SyntaxError) return null; throw e; }
  return side && typeof side.sessionId === 'string' && side.sessionId && typeof side.backend === 'string' ? { program: side.backend, conv: side.sessionId, cwd: String(side.cwd || ''), name: String(side.sessionName || ''), host: typeof side.host === 'string' ? side.host : '' } : null;
}
const sides = new Map();   // a side file → { p, at }: its read for a reader or a deletion, on its way: one for all of them, for each has a file thread of the hub's in its hands
/** …for who cannot wait for a disk that gives no answer → undefined: not known, once that read is as late as a keep may be (`lateMs`) */
function whoseSoon(buffersDir, id) {
  const k = path.join(path.resolve(String(buffersDir)), String(id)); let r = sides.get(k); if (!r) { r = { at: Date.now(), p: whoseIs(buffersDir, id).catch(() => null).finally(() => sides.delete(k)) }; sides.set(k, r); }
  let t = null; return Promise.race([r.p, new Promise((y) => { t = setTimeout(y, Math.max(0, lateMs - (Date.now() - r.at)), undefined); t.unref?.(); })]).finally(() => clearTimeout(t));
}
/** A WRAPPER ON ANOTHER MACHINE: what the hub has of it, its kept head and what it heard since, is given the form of a window's own files before anything else, so that a keep that fails, or a hub that dies here, finds them again */
async function filesOfFar(buffersDir, id, of) {
  if (!of || !of.host || typeof of.backendSessionId !== 'string' || !of.backendSessionId) return;
  const buf = path.join(buffersDir, `${id}.buf`), text = require('./journal-head.js').streamOf(of);
  if (await whoseIs(buffersDir, id)) try { await fs.promises.access(buf); return; } catch (e) { if (!missingFile(e)) throw e; }   // (a disk that gives no answer has not said that nothing stands there: the keep fails, and is asked again)
  await fs.promises.writeFile(path.join(buffersDir, `${id}.json`), JSON.stringify({ pid: 0, mode: 'chat', backend: of.backend, sessionId: of.backendSessionId, cwd: of.cwd || '', sessionName: of.name || '', host: of.host }), { mode: 0o600 });   // (first: a few words, and with them the head that stands here already has an owner, also where the disk takes no more)
  await fs.promises.writeFile(buf, text, { mode: 0o600 });
}
/** when a line was said, by itself; NaN: it does not say */
const tsOf = (line) => { const m = /^\{"ts":"([^"]{1,40})"/.exec(line); return m ? Date.parse(m[1]) : NaN; };
/** …and the last line of a file that says so → 0: none */
async function saidLast(file) { let t = 0; for await (const lines of pagesOf(file)) for (const l of lines) t = tsOf(l) || t; return t; }
/** the vault as it stands: is it set up, and closed? Then its own secrets cannot be told, and the run is judged once more when it is open (`tidy`) */
const closedVault = (dataDir) => { try { const v = require('../secret-box.js').vaultForDir(dataDir); return !!v && v.state() === 'locked'; } catch { return false; } };
const maskerOf = (dataDir) => (text) => require('../agent-output-belt.js').maskForSink(text, { dataDir, kept: true });

const LATE_MOST = 2, waits = [], ASKED = 0, ENDS = 1, ANEW = 2;   // whom a keep is for: a reader who waits, a window that went, nobody
let busy = false, late = 0, lateMs = 30000, over = null, onKept = null;   // late: how many keeps are out that a disk has not answered for that long: the line goes on beside them, LATE_MOST at most, for each has a file thread of the hub's in its hands · over: the one that holds the line meanwhile and is late too: it is passed as soon as one of those is over · onKept: a run was written, or written anew, of which window (src/server/conversation-record.js)
/** the hub's one keep at a time, those of a lower `rank` first; one that is late holds up nobody */
function inLine(job, rank = ENDS, key = null) { return new Promise((resolve, reject) => { queued({ job, rank, key, resolve, reject }); next(); }); }
function queued(w) { const i = waits.findIndex((x) => x.rank > w.rank); waits.splice(i < 0 ? waits.length : i, 0, w); }
async function next() {
  if (busy || !waits.length) return;
  const w = waits.shift(); busy = true; let out = false;
  const pass = () => { if (late < LATE_MOST) { over = null; out = true; late++; busy = false; next(); } else over = pass; }, t = setTimeout(pass, lateMs); t.unref?.();
  try { w.resolve(await w.job()); } catch (e) { w.reject(e); } finally { clearTimeout(t); if (over === pass) over = null; if (out) { late--; over?.(); } else busy = false; next(); }
}
/** a reader waits for this one now */
function sooner(key) { const i = waits.findIndex((w) => w.key === key); if (i >= 0 && waits[i].rank > ASKED) queued({ ...waits.splice(i, 1)[0], rank: ASKED }); }
const going = new Map();   // a window → { p: its keep on the way, id, dir, of }: whoever asks meanwhile (its end, a start's sweep, a reader) waits for the one
/** → { kept: true, file, lines } · { kept: false, why } : there is nothing to keep, its files may go · { failed: code }: they stay, and whoever asks next tries again */
function keepWindow(buffersDir, id, o = {}) {
  const key = path.join(path.resolve(String(buffersDir)), String(id)), was = going.get(key);
  if (was) { if (o.asked) sooner(key); return was.p; }
  if (o.of && !o.of._metaUnread && typeof o.of.backend === 'string' && (o.keeps || programKeeps)(o.of.backend) === false) return Promise.resolve({ kept: false, why: 'its-own-file' });   // (its own session says whose it is: nothing is read, and nobody is waited for. Not of one whose files were never read: its row names a program by default)
  const p = inLine(() => keepNow(buffersDir, id, o), o.asked ? ASKED : ENDS, key).catch((e) => { (o.log || WARN)(`[own-lines] ${id}: what its agent said could not be kept (${(e && e.code) || 'an error'}): its files stay, and it is tried again`); return { failed: codeOf(e) }; }).finally(() => going.delete(key));
  going.set(key, { p, id: String(id), dir: path.dirname(key), of: o.of || null });
  return p;
}
async function keepNow(buffersDir, id, { of = null, mask = null, log = WARN, now = Date.now, keeps = programKeeps } = {}) {
  const HD = require('./journal-head.js'), dataDir = dataOf(buffersDir);
  await filesOfFar(buffersDir, id, of);
  const who = await whoseIs(buffersDir, id);
  if (!who) return { kept: false, why: 'no-conversation' };
  if (require('./deleted-list.js').isGone(who.conv, who.program)) return { kept: false, why: 'deleted' };   // a window of it whose end comes late, or a killed hub left
  if (keeps(who.program) === false) return { kept: false, why: 'its-own-file' };
  const buf = path.join(buffersDir, `${id}.buf`), head = path.join(buffersDir, `${id}.head`), over = overOf(buf), last = async (file) => { let n = null; for await (const lines of pagesOf(file)) for (const l of lines) n = numberIn(l) || n; return n; };
  // the run: as its newest line names it, also where some of the files are gone already
  const end = await last(buf) || await last(over) || await last(head), upto = end ? 0 : await saidLast(buf) || await saidLast(head), run = end ? end.run : String(id), dir = dirOf(dataDir, who.program, who.conv), final = path.join(dir, OWN.fileOf(run)), stands = await footIn(final);
  if (stands && (stands.full || (end ? stands.to >= end.n : stands.at >= upto))) return { kept: true, file: final, lines: stands.lines };   // a hub that died behind the rename; two ends of one window; a run that is full. (An older wrapper numbers nothing: there the time of the last line says whether it went on since)
  /** the lines of this window in their order, what is kept of the run already in front (each is taken once, by its number). A wrapper that numbers them has its whole run in its own files; of one elsewhere, and of an older one, the hub's kept head has the
   *  beginning, and the ring goes on where that ends */
  async function* source() {
    if (stands) yield* pagesOf(final);
    if (end) { for (const f of [`${over}.1`, over, `${head}.1`, head, buf]) yield* pagesOf(f); return; }   // (the hub's head behind the wrapper's own files: what they took no more, or never had)
    for (const f of [`${head}.1`, head]) for await (const lines of pagesOf(f)) yield stands ? lines.filter((l) => !(tsOf(l) <= stands.at)) : lines;
    let text = ''; for await (const lines of pagesOf(buf)) text += lines.join('\n') + '\n';
    const stream = HD.recordLinesOf(RING.wholeLines(text)), upTo = await HD.headEnd(head, undefined, id);
    const rest = (upTo && upTo.w ? stream.slice(RING.atFind(stream, upTo.w).at) : stream).split('\n');
    yield stands ? rest.filter((l) => !(tsOf(l) <= stands.at)) : rest;   // (kept once already, while it still ran: what it has said since)
  }
  if (!(await HD.landed(head))) throw Object.assign(new Error('the kept head did not land'), { code: 'EHEADNOTLANDED' });
  return write({ dir, final, source, end, who, run, dataDir, id, mask, log, now, of });
}
/** the folder's own list of names on the disk too: whoever is told that a run is kept takes what it was made of away. One that cannot be written there is a keep that failed */
async function folderSynced(dir, say) { const h = await fs.promises.open(dir, 'r'); try { await h.sync(); } catch (e) { if (!FC.syncUnsupportedLands(e, 'the folder of the lines kept of a conversation', say)) throw e; } finally { await h.close().catch((e) => say(`[own-lines] the folder of the lines kept of a conversation did not close (${(e && e.code) || 'an error'})`)); } }
let nth = 0;   // (a name of its own each time: one that could not be taken away stands in nobody's way)
/** a run written whole: `source` = its lines · `end`: they are numbered, of that run */
async function write({ dir, final, source, end, who, run, dataDir, id, mask = null, log = WARN, now = Date.now, of = null, full = false, part = false, most = RUN_MOST, still = () => true }) {
  const HD = require('./journal-head.js'), closed = !mask && closedVault(dataDir), judge = mask || maskerOf(dataDir), turn = pacer(), J = OWN.joiner();
  const facts = { run, conv: who.conv, program: who.program, cwd: who.cwd || '', name: judge(String((of && of.name) || who.name || '')), ...(who.host ? { host: who.host } : {}), began: 0, at: 0, from: 0, to: 0, lines: 0, holes: 0, said: 0, ...(full ? { full } : {}), ...(part ? { part } : {}), ...(closed ? { shapes: true } : {}) };
  let rows = [], chars = 0, bytes = 0;
  const flush = async (fh, foot = null) => {
    if (!rows.length && !foot) return;
    const b = Buffer.from([...(rows.length ? await OWN.maskRows(rows, judge, { turn }) : []), ...(foot ? [foot] : [])].join('\n') + '\n', 'utf8');
    rows = []; chars = 0;
    for (let off = 0; off < b.length;) { const { bytesWritten } = await fh.write(b, off, b.length - off); if (!(bytesWritten > 0)) throw Object.assign(new Error('nothing was written'), { code: 'EIO' }); off += bytesWritten; }
    bytes += b.length;
  };
  const lay = async (fh, done, line1) => { for (const { rec, whole, cut } of done) { const l = whole && rec === line1.rec ? line1.line : null; rows.push({ rec, line: l, ...(cut ? { cut } : {}) }); chars += l ? l.length : JSON.stringify(rec).length; if (chars >= AT_ONCE) await flush(fh); } };
  const fill = async (fh) => {
    for await (const lines of source()) for (const raw of lines) {
      if (bytes >= most) { facts.full = true; break; }
      const line0 = RING.lineOf(raw);
      if (!HD.isRecordLine(line0)) continue;
      const it = numberIn(line0);
      if (end && (!it || it.run !== end.run)) continue;
      let rec = null; try { rec = JSON.parse(line0); } catch { continue; }   // a part of a line: its whole one stands behind it
      if (OWN.isFoot(rec)) continue;
      if (it) {
        const to = (numberOf({ n: rec.thru }) || it).n;   // (a line that is kept already may be many: its last one's number)
        if (to <= facts.to) continue;   // written twice, or in two of the files
        if (!facts.from) facts.from = it.n; else facts.holes += Math.max(0, it.n - facts.to - 1);
        facts.to = to;
      }
      const t = Date.parse(rec.ts); if (t) { facts.at = t; facts.began = facts.began || t; }   // (its lines' own times: one that is kept a week late stands where it was)
      if (rec.kind === 'lines_missing') facts.holes += Number(rec.lines) || 1;   // (a copy's: src/record-copy.js GAP)
      facts.lines++; if (OWN.spoken(rec)) facts.said++;
      await lay(fh, J.take(rec), { rec, line: line0 });
      await turn();
    }
    await lay(fh, J.rest(), { rec: null });
    if (!facts.at) facts.at = facts.began = now();
    await flush(fh, JSON.stringify(OWN.footOf(facts)));
  };
  await fs.promises.mkdir(dir, { recursive: true, mode: 0o700 });
  for (const n of await fs.promises.readdir(dir)) if (n.endsWith('.tmp') && !n.endsWith(OURS)) await fs.promises.rm(path.join(dir, n), { force: true });   // what a hub that was killed in here left (not this one's: a late keep may stand beside this one)
  const wrote = await FC.renameSyncedStreamed(`${final}.${++nth}${OURS}`, final, { fill, last: () => still() && (facts.said > 0 || (part && facts.lines > 0)), onRenamed: () => { tableOf(dataDir).shapes.delete(final); }, mode: 0o600, where: 'the lines kept of a conversation', say: log });
  if (!wrote) { await fs.promises.rmdir(dir).catch(() => { }); return { kept: false, why: 'nothing-said' }; }   // (rmdir: only an empty folder)
  if (facts.holes || facts.from > 1) log(`[own-lines] ${id}: ${facts.holes + Math.max(0, facts.from - 1)} line(s) of its agent stood in none of its files when they were kept`);
  noteRun(dataDir, dir, { ...facts, file: final }); await folderSynced(dir, log);
  try { onKept?.(dataDir, facts.program, facts.conv, id); } catch { /* a listener's own trouble */ }
  return { kept: true, file: final, lines: facts.lines };
}

/** the cards of a conversation whose program's own file is gone, as a run of ours: `source()` = its lines, a page at a time; `run`: which of its copies, by whoever has looked that nothing is written over by less (src/server/conversation-record.js `gone`); `part`: what the others lack, and no more. No bound but the record's own → as keepWindow */
function keepCopy(dataDir, { program, conv, cwd = '', name = '', run, part = false, source, log = WARN }) {
  const dir = dirOf(dataDir, program, conv), final = path.join(dir, OWN.fileOf(run)), was = going.get(final); if (was) return was.p;
  const p = inLine(() => (require('./deleted-list.js').isGone(conv, program) ? { kept: false, why: 'deleted' } : write({ dir, final, source, end: null, who: { program, conv, cwd, name }, run, part, dataDir, id: 'a conversation whose file is gone', log, most: Infinity })), ENDS, final)
    .catch((e) => { log(`[own-lines] what VibeSpace has of a conversation whose file is gone could not be kept (${(e && e.code) || 'an error'}): it is tried again`); return { failed: codeOf(e) }; }).finally(() => going.delete(final));
  going.set(final, { p, id: run, dir, of: { backend: program, backendSessionId: conv, name } });
  return p;
}
/** how our own lines of a conversation stand, without reading one: when a run was laid there last · '': there are none */
const standsAs = (dataDir, program, conv) => fs.promises.stat(dirOf(dataDir, program, conv)).then((s) => `${s.ino} ${s.mtimeMs}`, () => '');
/** …and where those lie, the older one in front → [{ file, run, part }]; [] = there is none. And their names on the disk, for whoever takes away what they were made of */
const copiesOf = async (dataDir, program, conv) => (await runsOf(dirOf(dataDir, program, conv))).filter((r) => OWN.isCopy(r.foot.run)).map((r) => ({ file: r.file, run: r.foot.run, part: r.foot.part === true })), syncCopies = (dataDir, program, conv) => folderSynced(dirOf(dataDir, program, conv), WARN);

/** the runs of a conversation, the one that began first in front → [{ file, foot }] */
async function runsOf(dir) {
  let names = [];
  try { names = await fs.promises.readdir(dir); } catch (e) { if (missingFile(e)) return []; throw e; }
  const out = [];
  for (const n of names) if (n.endsWith('.jsonl')) { const foot = await footIn(path.join(dir, n)); if (foot) out.push({ file: path.join(dir, n), foot }); }
  return out.sort((a, b) => a.foot.began - b.foot.began || a.foot.at - b.foot.at || (a.file < b.file ? -1 : 1));
}
const looked = new Map();   // folder → when its conversation's windows were last looked for
/** a reader's own wait: past it the keep goes on, and the reader says «not loaded» */
const inTime = (p, ms = OWED_MS) => { let t = null; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error('it is being kept'), { code: 'EOWNLINESWAIT' })), ms); })]).finally(() => clearTimeout(t)); };
/** the windows of a conversation that are no more and whose files still stand are kept now → throws where one cannot be */
async function owed(buffersDir, program, conv, active) {
  const dir = dirOf(dataOf(buffersDir), program, conv), here = path.resolve(String(buffersDir)), ofIt = (w) => !!w && w.conv === conv && w.program === program;
  const keep = async (id) => { const r = await inTime(keepWindow(buffersDir, id, { asked: true })); if (r.failed) throw Object.assign(new Error('a window of it could not be kept'), { code: r.failed }); };
  // one whose keep is on its way: always asked, for it may have begun since they were looked for; and of a wrapper on another machine nothing stands here before its turn comes
  for (const g of [...going.values()]) if (g.dir === here && (ofIt(g.of && { conv: g.of.backendSessionId, program: g.of.backend }) || ofIt(await inTime(whoseSoon(buffersDir, g.id))))) await keep(g.id);
  if (Date.now() - (looked.get(dir) || 0) < LOOK_MS) return;
  let names = [];
  try { names = await fs.promises.readdir(buffersDir); } catch (e) { if (!missingFile(e)) throw e; }
  for (const n of names) {
    if (!n.endsWith('.json') || active(n.slice(0, -5))) continue;
    const id = n.slice(0, -5);
    if (ofIt(await inTime(whoseSoon(buffersDir, id)))) await keep(id);   // (one that cannot be read, or whose disk gives no answer, is nobody's here: the sweep of old files says it)
  }
  looked.set(dir, Date.now()); if (looked.size > 500) looked.delete(looked.keys().next().value);
}
let held = null;   // { dir, sig, got, t }: the records of the conversation read last, for its next page
/** A CONVERSATION THAT HAS NO WINDOW, AS ITS READER TAKES IT (src/acp-message-manager.js `_ownLines`) → { records, fromStart, holes } | null: nothing is kept of it. Its newest READ_MAX: a run that does not fit is read from its end. `parse(text, into)`: the reader's own */
async function readRuns(buffersDir, program, conv, { active = () => false, parse } = {}) {
  await owed(buffersDir, program, conv, active);
  const dir = dirOf(dataOf(buffersDir), program, conv), runs = await runsOf(dir);
  if (!runs.length) return null;
  const sig = JSON.stringify(runs.map((r) => [r.file, r.foot.size, r.foot.to, r.foot.at]));
  if (!held || held.dir !== dir || held.sig !== sig) {
    let left = READ_MAX, fromStart = !(runs[0].foot.from > 1), inside = false; const files = [];
    for (let i = runs.length - 1; i >= 0; i--) {
      if (left <= 0) { fromStart = false; break; }
      const { file, foot } = runs[i], from = Math.max(0, foot.size - left), pages = [];
      for await (const lines of pagesOf(file, { from })) { pages.push(lines.join('\n') + '\n'); await RING.turn(); }
      if (from > 0) { fromStart = false; inside = true; }
      left -= foot.size - from; files.unshift(pages);
    }
    const all = [];
    for (const text of files.flat()) await parse(text, all);
    if (held) clearTimeout(held.t);
    const records = await OWN.chainSliced(OWN.holed(all, { inside }), RING.turn);
    held = { dir, sig, got: { records, fromStart, holes: records.reduce((n, r) => n + (r.kind === 'lines_missing' ? r.lines : 0), 0) }, t: null };
  }
  clearTimeout(held.t); held.t = setTimeout(() => { held = null; }, HELD_MS); held.t.unref?.();
  return { ...held.got, records: held.got.records.slice() };
}

const tables = new Map();   // <data> → { rows: Map(folder → its newest run's facts), shapes: Map(file → facts): those that were judged with the vault closed, ready }
const tableOf = (dataDir) => { if (!tables.has(dataDir)) tables.set(dataDir, { rows: new Map(), shapes: new Map(), ready: null, said: new Set(), anew: null, again: 0 }); return tables.get(dataDir); };
function noteRun(dataDir, dir, f) {
  const T = tableOf(dataDir), was = T.rows.get(dir);
  if (!was || f.at >= was.at) T.rows.set(dir, { program: f.program, conv: f.conv, cwd: f.cwd, name: f.name, at: f.at, host: f.host || null, copy: OWN.isCopy(f.run) });
  if (f.shapes) T.shapes.set(f.file, { ...f, dir }); else T.shapes.delete(f.file);
}
/** the table of a data folder, read once; one folder that cannot be read costs its own row and is said */
function readTable(dataDir, log = WARN) {
  const T = tableOf(dataDir);
  return T.ready = T.ready || (async () => {
    const root = path.join(dataDir, OWN.FOLDER); let names = [];
    try { names = await fs.promises.readdir(root); } catch (e) { if (!missingFile(e)) { T.ready = null; if (!T.said.has(root)) { T.said.add(root); log(`[own-lines] the conversations that are kept could not be listed (${(e && e.code) || 'an error'})`); } } }
    for (const n of names) {
      try { for (const { file, foot } of await runsOf(path.join(root, n))) noteRun(dataDir, path.join(root, n), { ...foot, file }); } catch (e) { log(`[own-lines] ${n}: a conversation that is kept could not be read for the list (${(e && e.code) || 'an error'})`); }
      await RING.turn();
    }
  })();
}
/** THE CONVERSATIONS THAT ONLY VIBESPACE HAS, AS ROWS OF THE LIST: those of a program that its own list (`rows`) does not name and no window runs: an agent with no list of its own, OpenCode while its service is off, a conversation whose own file is gone. From
 *  memory: the first ask begins the read and has what is there. `ownLines`: this row is ours, and says nothing of where its program keeps the conversation (src/routes/sessions.js heldOf); `ownCopy`: its program had a file of it, and that is gone: it can be read, and not gone on with */
function rowsBeside(dataDir, program, rows, activeSessions) {
  readTable(dataDir); tidy(dataDir);
  const has = new Set((Array.isArray(rows) ? rows : []).map((r) => r && (r.backendSessionId || r.sessionId)));
  for (const [, s] of activeSessions || []) if (s && (s.backend || 'claude') === program) for (const id of [s.backendSessionId, s.claudeSessionId]) if (id) has.add(id);
  return [...tableOf(dataDir).rows.values()].filter((r) => r.program === program && !has.has(r.conv)).map((r) => ({ backend: program, backendSessionId: r.conv, sessionId: r.conv, cwd: r.cwd || '', startedAt: r.at, status: 'stopped', name: r.name || '', ownLines: true, ...(r.copy ? { ownCopy: true } : {}), ...(r.host ? { host: r.host } : {}), webuiId: null, webuiName: null, webuiMode: null }));
}
/** a run that was judged while the vault was closed is judged again now that it is open: from its own file, over it. One behind the other, each behind every keep that waits; one that fails ends it for AGAIN_MS. One that took so long that a newer keep of that very run went past it is let go as it would take its name (`still`) */
function tidy(dataDir, log = WARN) {
  const T = tableOf(dataDir);
  if (T.anew || !T.shapes.size || Date.now() < T.again || closedVault(dataDir)) return;
  T.anew = (async () => {
    for (const [file, f] of [...T.shapes]) {
      if (closedVault(dataDir)) return;
      const key = `tidy ${file}`, still = () => T.shapes.get(file) === f, p = inLine(() => (still() ? write({ still, dir: f.dir, final: file, source: () => pagesOf(file), end: f.to ? { run: f.run, n: f.to } : null, who: f, run: f.run, dataDir, id: 'a kept run', log, full: f.full === true, part: f.part === true, ...(OWN.isCopy(f.run) ? { most: Infinity } : {}) }) : null), ANEW, key);
      going.set(key, { p: p.catch(() => null), id: f.run, dir: f.dir, of: { backend: f.program, backendSessionId: f.conv } }); try { await p; } finally { going.delete(key); }   // (a deletion waits for it, as for a keep)
    }
  })().catch((e) => { T.again = Date.now() + AGAIN_MS; log(`[own-lines] a kept run could not be judged again (${(e && e.code) || 'an error'})`); }).finally(() => { T.anew = null; });
}
/** all of a conversation's runs, gone → true: nothing of it stands. Behind each keep of its own that waits: a window that ended a moment ago would write its lines back where the conversation stays in the list (the box off: no deleted one, that the keep would ask for) */
async function dropConversation(dataDir, program, conv) {
  const dir = dirOf(dataDir, program, conv), ms = lateMs + 5000;   // (a disk that gives no answer: the line goes on after that long, and past it whoever asks is told «not yet» and asks again)
  for (const [key, g] of [...going]) {
    const w = g.of && g.of.backendSessionId ? { conv: g.of.backendSessionId, program: g.of.backend } : await whoseSoon(g.dir, g.id);
    if (w === undefined && !require('./deleted-list.js').isGone(conv, program)) throw Object.assign(new Error('whose lines are being kept is not known yet'), { code: 'EOWNLINESWAIT' });   // (of a deleted one the keep itself asks, and writes nothing)
    if (w && w.conv === conv && w.program === program) { sooner(key); await inTime(g.p, ms); }
  }
  return inTime(inLine(async () => { await fs.promises.rm(dir, { recursive: true, force: true }); const T = tableOf(dataDir); T.rows.delete(dir); for (const f of [...T.shapes.keys()]) if (path.dirname(f) === dir) T.shapes.delete(f); if (held && held.dir === dir) { clearTimeout(held.t); held = null; } return true; }, ASKED), ms);
}

const SUM_MS = 4000;
/** WHAT ALL OF IT TAKES, for ⚙ Diagnostics (主开发 r19514: all of it has no bound now, so its sum is named) → { n: conversations, bytes }, or null: a folder that did not answer in time. One at a time: a drive that hangs is asked once */
let summing = null;
function sumOf(dataDir, { ms = SUM_MS } = {}) {
  const root = path.join(dataDir, OWN.FOLDER), walk = async () => {
    let n = 0, bytes = 0, dirs = []; try { dirs = await fs.promises.readdir(root); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }
    for (const d of dirs) { let files = []; try { files = await fs.promises.readdir(path.join(root, d)); } catch (e) { if (e && (e.code === 'ENOTDIR' || e.code === 'ENOENT')) continue; throw e; } if (files.length) n++; for (const f of files) bytes += await fs.promises.lstat(path.join(root, d, f)).then((s) => s.size, () => 0); }
    return { n, bytes };
  };
  if (!summing) { summing = walk().catch(() => null); summing.then(() => { summing = null; }); }
  let t = null; return Promise.race([summing, new Promise((r) => { t = setTimeout(r, ms, null); t.unref?.(); })]).finally(() => clearTimeout(t));
}

/** a keep, for who has others to ask behind it (src/server/wrapper-files.js, the sweep): as late as the line lets one be it is «not yet» → as keepWindow */
const soon = (p) => { let t = null; return Promise.race([p, new Promise((y) => { t = setTimeout(y, lateMs, { failed: 'late' }); t.unref?.(); })]).finally(() => clearTimeout(t)); };

module.exports = { _lateAfterForTest: (ms) => { lateMs = ms; }, soon, listen: (fn) => { onKept = fn; }, settled: owed, keepWindow, readRuns, runsOf, pagesOf, readTable, rowsBeside, dropConversation, sumOf, dirOf, standsAs, keepCopy, copiesOf, syncCopies, READ_MAX };
