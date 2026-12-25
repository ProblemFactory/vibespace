// A COMPUTER MADE OF WORDS, for the suites of row B-0848 (scripts/test-window-standing.mjs, scripts/test-window-goes-on.mjs): the three kinds
// of small files src/server/window-standing.js reads (a line of the process table, the lock a program keeps of itself, the head of a
// transcript) stand in memory, and the clock moves only when a leg moves it. No program is started, no real file of anybody is read, and no
// leg waits by the wall clock: a look is a handful of awaited reads that are answered at once, so one turn of the loop ends it.
import path from 'node:path';

export const HOME = '/world', CWD = '/world/work', PROJECT = path.join(HOME, 'projects', CWD.replace(/[^A-Za-z0-9]/g, '-'));
/** one turn of the loop: whatever was asked and answered in memory has run */
export const turn = async (n = 3) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
let made = 0;
/** a conversation id */
export const cid = (word) => `${String(++made).padStart(8, '0')}-${Buffer.from(String(word)).toString('hex').padEnd(4, '0').slice(0, 4)}-4000-8000-${String(made).padStart(12, '0')}`;

/** a clock that is moved by hand → { now, later, drop, pass(ms) }: every timer due on the way runs at its own moment */
export function clock(start = 1_800_000_000_000) {
  let t = start, n = 0; const due = new Map();
  const later = (fn, ms) => { const id = ++n; due.set(id, { at: t + Math.max(0, Number(ms) || 0), fn }); return id; }, drop = (id) => { due.delete(id); };
  const pass = async (ms) => {
    const end = t + ms; await turn();
    for (;;) {
      const next = [...due].filter(([, d]) => d.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0]; if (!next) break;
      due.delete(next[0]); t = Math.max(t, next[1].at); next[1].fn(); await turn();
    }
    t = end;
  };
  return { now: () => t, later, drop, pass, waiting: () => due.size };
}

/** the files → { fsp, reads, put, gone, lock, tear, talk, torn, link, isClaude }. `births: false`: a home that keeps none · `isClaude`: is the program of that number a Claude: the one that wrote a lock here, till another has its number */
export function machine(clk, { births = true } = {}) {
  const files = new Map(), reads = [], claudes = new Set(), links = new Map(), no = (fp) => Object.assign(new Error('not there: ' + fp), { code: 'ENOENT' });
  const at = (fp) => { const f = files.get(fp); if (!f) throw no(fp); if (f.refuse) throw Object.assign(new Error('refused'), { code: f.refuse }); return f; };
  const fsp = {
    async readFile(fp) { reads.push(fp); return at(fp).text; },
    async stat(fp) { reads.push(fp); const f = at(fp); return { isFile: () => true, size: Buffer.byteLength(f.text), birthtimeMs: births ? f.born : 0, ctimeMs: f.changed, mtimeMs: f.changed }; },
    async realpath(dir) { reads.push(dir); return links.get(dir) || dir; },
    async readdir(dir) { reads.push(dir + '/'); return [...files.keys()].filter((f) => path.dirname(f) === dir).map((f) => path.basename(f)); },
    async open(fp) { reads.push(fp); const f = at(fp); return { async read(b, off, len, pos) { return { bytesRead: Buffer.from(f.text).copy(b, off, pos, pos + len) }; }, async close() { } }; },
  };
  const write = (fp, text, { born = null, changed = clk.now() } = {}) => { const f = files.get(fp); files.set(fp, { text, born: born ?? (f ? f.born : clk.now()), changed }); };
  const proc = (pid) => `${HOME}/proc/${pid}/stat`, lockFile = (pid) => `${HOME}/sessions/${pid}.json`, fileOf = (id) => path.join(PROJECT, `${id}.jsonl`);
  return {
    fsp, reads, files, write, proc, lockFile, fileOf, link: (from, to) => { links.set(from, to); }, isClaude: (pid) => claudes.has(Number(pid)),
    /** a process: its number, its parent, and the moment it started, as the process table spells it */
    put: (pid, ppid, { start = String(pid) + '00', state = 'S', name = 'a (b) c' } = {}) => { claudes.delete(pid); write(proc(pid), `${pid} (${name}) ${state} ${ppid} ${Array(17).fill(0).join(' ')} ${start} 0 0\n`); return { pid, start }; },
    gone: (pid) => { claudes.delete(pid); files.delete(proc(pid)); files.delete(lockFile(pid)); },
    /** the lock program `pid` keeps of itself: the conversation it runs, and since when (absent for the first of a start); `stamp: false`: of a build that does not write down when its program started */
    lock: (pid, id, { since = 0, start = String(pid) + '00', cwd = CWD, version = '9.9.1', startedAt = clk.now(), stamp = true } = {}) => { claudes.add(pid); write(lockFile(pid), JSON.stringify({ pid, sessionId: id, ...(stamp ? { procStart: start } : {}), startedAt, ...(since ? { sessionSince: since } : {}), cwd, version, kind: 'interactive' })); },
    /** …as it stands while its program writes it */
    tear: (pid) => { claudes.add(pid); write(lockFile(pid), '{"pid":'); },
    /** a conversation's file: its first dated record at `at`, of `parent` where it was made from one */
    talk: (id, { at = clk.now(), parent = null, born = null, changed = clk.now(), more = '' } = {}) => write(fileOf(id), `${JSON.stringify({ type: 'mode', sessionId: id })}\n${JSON.stringify({ type: 'user', sessionId: id, timestamp: new Date(at).toISOString(), ...(parent ? { forkedFrom: { sessionId: parent, messageUuid: 'x' } } : {}) })}\n${more}`, { born: born ?? at, changed }),
    torn: (id) => write(fileOf(id), '{"type":"user","timest'),
    refuse: (fp, code = 'EIO') => { const f = files.get(fp) || { text: '', born: 0, changed: 0 }; files.set(fp, { ...f, refuse: code }); }, allow: (fp) => { const f = files.get(fp); if (f) delete f.refuse; },
  };
}

/** the headers the hook of window-side process `chain` hands on: the processes above it, the nearest first; `file` names the program each runs */
export const headersOf = (names, source, chain, { whole = true } = {}) => ({ 'x-vibespace-conversation': names, 'x-vibespace-source': source, 'x-vibespace-parents': chain.map((p) => `${p.pid}:${p.start}:${p.file || 'aa'}`).join(',') + (whole ? '.' : '') });
