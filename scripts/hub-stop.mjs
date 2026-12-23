#!/usr/bin/env node
// scripts/hub-stop.mjs — ASK THIS FOLDER'S OWN SERVER TO STOP, AND NO OTHER PROCESS (B-55ac, 主开发 r16035 / r16078).
// scripts/update.sh runs it where a supervisor (run.sh, the container's entrypoint) starts the server again when it ends. The update
// used to send its signal to whatever process carried the number in data/server.pid. That number outlives its process: the server
// ends, the number is handed out again, and the update ended a stranger's work and said «restarted».
//
// WHICH PROCESS IT IS, by what the server wrote of itself:
//   (a) data/hub-run.json (src/server/hub-memory.js writes it at every start) names it by number, start and boot. It is that process
//       (src/proc-identity.js judge) AND a server of THIS folder by its shape (hubShapedIn: `server.js` run in here);
//   (b) no such mark, or the mark's run is over (a version before the mark; a start that has not written it yet): data/server.pid, a
//       number alone. It counts with two facts together: the process started no later than the file was written, AND the same shape.
//       A copied or restored data folder gives the file the copy's time, so there the first fact says yes to anything: the shape
//       decides, it is asked every time, and the first fact never says yes alone.
//   A fact that is missing or cannot be read is a no: nothing is signalled, and it is said by name.
// WHAT IT SENDS: ONE SIGTERM to that ONE process, its start read again at the signal (signalIdentity). Never a group, never a second
// signal, never a harder one: a server that does not end within the wait is left to end by itself, and that is said too.
// THE ANSWER (the exit status update.sh reads; the words are printed here, one line an outcome):
//   0 ended · 3 not told for certain (not a server of this folder, not readable, another user's): left running · 4 nothing there ·
//   5 asked, and still stopping
// An installation under the system's service never comes here: update.sh restarts the unit itself, as before.
// Test: scripts/test-hub-own-stop.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const PI = createRequire(import.meta.url)('../src/proc-identity.js');

export const ENDED = 0, NOT_TOLD = 3, NOTHING = 4, STOPPING = 5;
const WAIT_MS = 30000;     // the server's own stop: a hand-over in flight settles first (≤ 5 s), then its stores are written
const SLACK_MS = 1000;     // a start on the wall clock against a file's time: the same second is no contradiction
const MARK = 'data/hub-run.json', NUMBER = 'data/server.pid';

/** a file → { text, mtimeMs } | { none } | { unread: code } — «could not be read» is never «is not there». Its time first: a file
 *  written again in between then pairs the new number with the OLD time, which refuses it, never the old number with the new time */
function readFile(file) {
  try { const { mtimeMs } = fs.statSync(file); return { text: fs.readFileSync(file, 'utf8'), mtimeMs }; }
  catch (e) { return e && e.code === 'ENOENT' ? { none: true } : { unread: (e && e.code) || String(e) }; }
}
const numberOf = (v) => { const n = Number(String(v).trim()); return Number.isInteger(n) && n > 1 ? n : null; };
/** where there is no process file system (a Mac): one program's words, or null when it could not be asked */
const ask = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8', timeout: 5000, killSignal: 'SIGKILL', stdio: ['ignore', 'pipe', 'ignore'], env: PI.psBirthEnv() }); } catch { return null; } };
const LOOK = {
  args: (pid) => ask('ps', ['-ww', '-o', 'args=', '-p', String(pid)]),
  cwd: (pid) => { const m = /^n(\/.*)$/m.exec(ask('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn']) || ''); return m ? m[1] : null; },
};

/** is `pid` a server of the folder `root` by its shape: 1 yes · 0 no · -1 not read */
function shapeOf(pid, root, opts, look) {
  if (PI.hasProc(opts)) return PI.hubShapedIn(pid, root, { ...opts, tri: true });
  const line = String(look.args(pid) || '').trim();
  if (!line) return -1;
  if (!/node/i.test(line.split(/\s/)[0].split('/').pop())) return 0;
  if (line.includes(` ${root}/server.js`)) return 1;
  if (!/\s(?:\.\/)?server\.js(?:\s|$)/.test(line)) return 0;
  const at = look.cwd(pid);
  return at ? (at === root ? 1 : 0) : -1;
}
/** the process under a number alone, NOW → { id } | { gone } | { unread } */
function runsNow(pid, opts) {
  const id = PI.identityOf(pid, opts);   // its start FIRST: every other fact is read after it, and the signal reads it again
  const v = PI.judge(id || (PI.hasProc(opts) ? { pid, starttime: 0 } : { pid, lstart: '?', lform: 'u' }), opts).verdict;
  if (v === 'gone' || v === 'zombie') return { gone: true };
  return id && v === 'same' ? { id } : { unread: true };
}
const startedAt = (id, opts) => (id.starttime != null ? PI.wallStartOf(id.starttime, opts) : Date.parse(`${id.lstart} UTC`));

/** → { id } (this folder's server, proven) | { code, line } (why nothing is signalled) */
function ownServer({ root, opts, look }) {
  const no = (code, why) => ({ code, line: `Nothing was stopped: ${why}` });
  const unread = (pid) => no(NOT_TOLD, `process ${pid} could not be read (its start, its command line or its folder), so nothing proves that it is this folder's server.`);
  const other = (pid, file) => no(NOT_TOLD, `process ${pid}, which ${file} names, is not a server of this folder.`);
  const mark = readFile(path.join(root, MARK)), num = readFile(path.join(root, NUMBER));
  let m = null; try { m = mark.text ? JSON.parse(mark.text) : null; } catch { mark.unread = 'not JSON'; }
  // (a) the server's own mark: its number, start and boot
  if (m && numberOf(m.pid) && m.starttime != null) {
    const id = { pid: Number(m.pid), starttime: Number(m.starttime), bootId: m.bootId || '' }, v = PI.judge(id, opts).verdict;
    if (v === 'same') { const s = shapeOf(id.pid, root, opts, look); return s === 1 ? { id } : s === 0 ? other(id.pid, MARK) : unread(id.pid); }
    if (v === 'unknown') return unread(id.pid);   // gone, a zombie, another start, another boot: that run is over
  }
  // (b) the number alone
  const pid = num.text ? numberOf(num.text) : null;
  if (pid) {
    const now = runsNow(pid, opts);
    if (now.unread) return unread(pid);
    if (now.id) {
      const s = shapeOf(pid, root, opts, look), at = startedAt(now.id, opts);
      if (s === 0) return other(pid, NUMBER);
      if (s !== 1 || !Number.isFinite(at)) return unread(pid);
      if (at > num.mtimeMs + SLACK_MS) return no(NOT_TOLD, `process ${pid} is a server of this folder, but it started after ${NUMBER} was written, so the file does not name it.`);
      return { id: now.id };
    }
  }
  const bad = [[MARK, mark], [NUMBER, num]].find(([, f]) => f.unread);
  return bad ? no(NOT_TOLD, `${bad[0]} could not be read (${bad[1].unread}).`) : no(NOTHING, `no server of this folder runs that ${MARK} or ${NUMBER} names.`);
}

/** ask it, once → the exit status; every outcome said through `say` */
export async function hubStop({ root, opts = {}, look = {}, waitMs = WAIT_MS, say = (l) => console.log(l) }) {
  const own = ownServer({ root: fs.realpathSync(root), opts, look: { ...LOOK, ...look } });
  if (!own.id) { say(own.line); return own.code; }
  const { pid } = own.id, r = PI.signalIdentity(own.id, 'SIGTERM', opts);
  if (!r.ok) {
    const [code, why] = r.why === 'not-ours' ? [NOT_TOLD, `this folder's server (process ${pid}) runs as another user.`]
      : r.why === 'unknown' ? [NOT_TOLD, `process ${pid} could not be read again at the signal.`] : [NOTHING, `this folder's server (process ${pid}) ended by itself.`];
    say(`Nothing was stopped: ${why}`); return code;
  }
  say(`== restarting supervised server (pid ${pid})`);   // the page's update dialog reads «restarting»: said only once the signal is sent
  for (const until = Date.now() + waitMs; Date.now() < until;) {
    if (PI.aliveIdentity(own.id, opts) === false) { say(`== the server (process ${pid}) has ended`); return ENDED; }
    await new Promise((done) => setTimeout(done, 100));
  }
  say(`== the server (process ${pid}) was asked to stop and still runs after ${Math.round(waitMs / 1000)} s: nothing more is sent to it`);
  return STOPPING;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await hubStop({ root: path.join(path.dirname(fileURLToPath(import.meta.url)), '..') });
}
