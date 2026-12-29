'use strict';
/**
 * WHAT THE DEVICE AGENT KNOWS OF A CONVERSATION'S PROGRAM, on a disk that may take no byte, or take a second for each (row B-a89e, 主开发 r19088 /
 * r19130). Each pipe conversation has a record (state/sessions/<sid>.json: its program's pid and birth, later how it ended) and, as the last line of
 * what its program wrote (<sid>.out), its END MARK, which the chat reads. Both were written in place, the record with no try inside the handler of the
 * program's end: on a full disk any program's end ended the agent and every link and terminal of that machine with it; the write had cut the record to
 * nothing first, so the agent that came back knew of no program and started the ended one again.
 *   read(sid)     → { state, rec }: 'held' (the disk has not taken it yet: what is kept here counts) · 'read' · 'none' (no such file)
 *                   · 'unread' (NOT KNOWN, never «none»; `code`: why. `errno`: the read itself failed, an error of the moment; else the file says nothing)
 *   must(sid, r)  → a promise: the record is on the disk (its sync too: a network home says «no room» there), or it REJECTS and nothing is kept: awaited
 *                   BEFORE a program begins
 *   write(sid, r) — kept here at once, written behind. Never throws: what the disk refuses counts as the record and is tried again until it lands
 *   end(sid, mark, r) — a program's end, the same way: its mark, on a line of its own, and ONLY THEN its record: a record that says «ended» beside an output
 *                   that does not would leave whoever reads that output waiting for good
 *   owedMark(sid) → an end mark the disk refused, or did not take within a second, and that the output does not say: whoever reads that output now is told it by
 *                   the agent itself
 *   marked(sid)   → the end mark, if the output's last line is one: what tells an ended conversation where no record does; an output that cannot be read throws
 *   drop(sid)     — its files go: nothing more is owed · flush() — the agent leaves: what the disk refused is offered once more, and what was given within the
 *                   last second (an update or a stop right behind a start: its program's number) is written in place. A disk that is late is not waited for
 * NONE OF IT IS WRITTEN ON THE LOOP (durable-file.js writeDurableBeside, the device's one door): every terminal and conversation of the machine hangs on
 * that loop. One write at a time for each conversation, AT_ONCE of all together: a disk that hangs holds so many threads and no more.
 * WHAT IT CANNOT DO: what is kept here is this process's memory. An agent that is killed before the disk has taken it leaves a record that says «runs» or
 * «starting», or none that can be read; its next one reads the mark, and where there is none it says that it does not know.
 */
const { writeDurable, writeDurableBeside, syncRefusal } = require('./durable-file.js');
const { readAt } = require('./attach-roads.js');   // the agent's one counted reader
const AGAIN_MS = Object.freeze([1000, 5000, 15000, 30000]);   // the last for as long as it takes
const AT_ONCE = 2, LATE_MS = 1000;
const MARK_MAX = 4096;   // an end mark is one short line; what is longer is the program's own

function sessionRecords({ fs, paths, log = () => { }, later = setTimeout, now = Date.now }) {
  const owed = new Map();   // sid → { rec, mark, tries, timer, since, out }: what the disk has not taken (`out`: a write of it is on its way)
  const line = []; let busy = 0;
  const next = () => { while (busy < AT_ONCE && line.length) { busy++; line.shift()(); } };
  const turn = (fn) => new Promise((res, rej) => { line.push(() => fn().then(res, rej).finally(() => { busy--; next(); })); next(); });
  const why = (e) => String((e && e.code) || 'error').slice(0, 40);
  const recordOf = (sid, rec) => { const file = paths(sid).meta; return { fs, file, tmp: `${file}.tmp`, data: JSON.stringify(rec), log, strict: true }; };   // strict: what the sync refuses is not on the disk
  const tail = (sid, most) => { const fd = fs.openSync(paths(sid).out, 'r'); try { const size = fs.fstatSync(fd).size, want = Math.min(size, most); return { size, b: want ? readAt(fs, fd, size - want, want) : null }; } finally { fs.closeSync(fd); } };
  /** HOW THE MARK GOES INTO THE OUTPUT, read anew every time: where it stands whole at the end, over itself, the same bytes in the same place (`over`); else behind the last byte, on a line of its own (a
   *  program that was killed in the middle of a line, or a mark the disk took a piece of, left no line end). An output that is there and cannot be read throws */
  const placeOf = (sid, mark) => {
    const line = Buffer.from(JSON.stringify(mark) + '\n'); let size = 0, b = null; try { ({ size, b } = tail(sid, line.length + 1)); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }
    const at = b ? b.length - line.length : -1, over = at >= 0 && b.subarray(at).equals(line) && (at > 0 ? b[at - 1] === 10 : size === line.length);
    return over ? { over, flags: 'r+', pos: size - line.length, buf: line } : { over, flags: 'a', pos: null, buf: b && b[b.length - 1] !== 10 ? Buffer.concat([Buffer.from('\n'), line]) : line };
  };
  /** the end mark that the output itself ends with, or null; an output that cannot be read throws */
  const lastMark = (sid) => {
    let text = ''; try { const { b } = tail(sid, MARK_MAX); text = (b ? b.toString('utf8') : '').replace(/\n+$/, '').split('\n').pop(); } catch (e) { if (e && e.code === 'ENOENT') return null; throw e; }
    try { const m = JSON.parse(text); return m && m.type === '_remote_exit' && Number.isInteger(m.code) ? m : null; } catch { return null; }
  };
  /** the mark at the output's end, and on the disk. A REFUSED SYNC IS TOLD ONCE (主开发 r19189): the pages count as clean from then on, a network home drops them, and the next sync says «yes» to bytes that are
   *  gone. So no try rests on what an earlier one wrote: it looks (placeOf), writes, and only then syncs, and the sync speaks of its own bytes. Said once all the same */
  const short = () => Object.assign(new Error('a write that took nothing'), { code: 'ESHORT' }), at = (p, off) => (p.over ? p.pos + off : null);
  const putMark = async (sid, mark) => {
    const p = placeOf(sid, mark), h = await fs.promises.open(paths(sid).out, p.flags);
    try {
      for (let off = 0; off < p.buf.length;) { const n = (await h.write(p.buf, off, p.buf.length - off, at(p, off))).bytesWritten; if (!(n > 0)) throw short(); off += n; }
      try { await h.sync(); } catch (e) { if (syncRefusal(e) === 'failed') throw e; }
    } finally { await h.close(); }
  };
  /** the same in place, for a process that leaves */
  const putMarkNow = (sid, mark) => {
    const p = placeOf(sid, mark), fd = fs.openSync(paths(sid).out, p.flags);
    try {
      for (let off = 0; off < p.buf.length;) { const n = fs.writeSync(fd, p.buf, off, p.buf.length - off, at(p, off)); if (!(n > 0)) throw short(); off += n; }
      try { fs.fsyncSync(fd); } catch (e) { if (syncRefusal(e) === 'failed') throw e; }
    } finally { fs.closeSync(fd); }
  };
  /** one try of what is owed for `sid`, behind the loop: the mark first */
  const go = (sid) => {
    const o = owed.get(sid); if (!o || o.out) return;
    if (o.timer) { clearTimeout(o.timer); o.timer = null; }
    o.out = true;
    turn(async () => {
      let e = null;
      if (o.mark && !o.gone) { try { await putMark(sid, o.mark); o.mark = null; } catch (x) { e = x; } }
      if (o.rec && !o.mark && !o.gone) { const rec = o.rec; try { await writeDurableBeside(recordOf(sid, rec)); if (o.rec === rec) o.rec = null; } catch (x) { e = x; } }
      return e;
    }).then((e) => {
      o.out = false;
      if (o.gone) { for (const f of [paths(sid).meta, paths(sid).out]) fs.promises.unlink(f).catch(() => { }); return; }   // its files went while this was on its way
      if (!o.mark && !o.rec) { owed.delete(sid); if (o.tries) log(`pipe-session ${sid}: what was owed to the disk of it is written`); return; }
      if (!e) { go(sid); return; }   // it changed meanwhile
      if (!o.tries) log(`pipe-session ${sid}: ${[o.mark && 'its end mark', o.rec && 'its record'].filter(Boolean).join(' and ')} could not be written (${why(e)}): kept in memory, tried again`);
      o.timer = later(() => { o.timer = null; go(sid); }, AGAIN_MS[Math.min(o.tries++, AGAIN_MS.length - 1)]); o.timer?.unref?.();
    });
  };
  const owe = (sid, what) => { const o = owed.get(sid) || { rec: null, mark: null, tries: 0, timer: null, since: 0, out: false, gone: false }; o.since = now(); owed.set(sid, Object.assign(o, what)); go(sid); };
  return {
    read(sid) {
      const o = owed.get(sid); if (o && o.rec) return { state: 'held', rec: o.rec };
      let text; try { text = fs.readFileSync(paths(sid).meta, 'utf-8'); } catch (e) { return e && e.code === 'ENOENT' ? { state: 'none', rec: null } : { state: 'unread', rec: null, code: why(e), errno: true }; }
      let rec = null; try { rec = JSON.parse(text); } catch { /* cut */ }
      return rec && typeof rec === 'object' && !Array.isArray(rec) ? { state: 'read', rec } : { state: 'unread', rec: null, code: text ? 'torn' : 'empty' };
    },
    must: (sid, rec) => turn(() => writeDurableBeside(recordOf(sid, rec))),
    write: (sid, rec) => owe(sid, { rec }),
    end: (sid, mark, rec) => owe(sid, { mark, rec }),
    owedMark(sid) { const o = owed.get(sid); if (!o || !o.mark || !(o.tries > 0 || now() - o.since > LATE_MS)) return null; try { return placeOf(sid, o.mark).over ? null : o.mark; } catch { return o.mark; } },   // where the output says it at this moment, its reader has it from there
    marked: (sid) => (owed.get(sid) || {}).mark || lastMark(sid),
    drop(sid) { const o = owed.get(sid); if (o) { o.gone = true; if (o.timer) clearTimeout(o.timer); } owed.delete(sid); },
    flush() {   // in place: the process leaves
      for (const [sid, o] of owed) if (o.out ? now() - o.since <= LATE_MS : o.tries) { try { if (o.mark) { putMarkNow(sid, o.mark); o.mark = null; } if (o.rec) { writeDurable({ ...recordOf(sid, o.rec), tmp: `${paths(sid).meta}.last.tmp` }); o.rec = null; } } catch { /* it refuses still */ } if (!o.mark && !o.rec) owed.delete(sid); }
      return owed.size;
    },
    get owed() { return owed.size; },
  };
}

module.exports = { sessionRecords, AGAIN_MS, AT_ONCE };
