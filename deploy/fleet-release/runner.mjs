// THE OWNER's COMMANDS' OWN ROAD (row B-079b K5's runners, part R1; lane bl-jobs; 主开发 r7245 / r7254). Not PURE: the one place the
// owner's stage, status and close commands start a child, keep a private folder and wait. Every law here is said once:
//   · ONE CHILD SEAM: a program and an ARGUMENT ARRAY (no shell, no text built into a command), a timeout on every child, and the
//     child signalled only through the handle held for it — never by a name or a looked-up pid: every call runs under the bound
//     ./child-bound.cjs, which ends it with SIGTERM at the timeout and HARD (SIGKILL) after a short grace when it ignores that
//     first end (主开发 r7313 S8); the bound itself is this seam's own child, with a last limit of its own.
//   · THE CHILD's ENVIRONMENT is an allowlist in ONE constant (ENV_NAMES / ENV_PREFIXES): wide enough for a person's real road to a
//     cluster; `--pass-env NAME` passes one more NAME (names only). A child that fails before it reaches the server is told so,
//     with the flag named. The seed is NEVER in an environment.
//   · THE PRIVATE FOLDER: the user's runtime folder when it is set and the user's alone (memory-backed), else the temp folder; a
//     fresh folder of mode 0700, files of mode 0600, removed on every exit path; a hard kill can leave one — at its start the
//     command NAMES each folder of its own prefix this user owns (one read of one folder; nothing removed by a pattern).
//   · EVERY WAIT HAS A DEADLINE.
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ENV_NAMES = Object.freeze(['PATH', 'HOME', 'KUBECONFIG', 'USER', 'LOGNAME', 'TZ',
  'HTTP_PROXY', 'HTTPS_PROXY', 'NO_PROXY', 'ALL_PROXY', 'http_proxy', 'https_proxy', 'no_proxy', 'all_proxy',
  'LANG', 'LANGUAGE', 'LC_ALL']);
export const ENV_PREFIXES = Object.freeze(['LC_', 'XDG_', 'HELM_']);
const NAME_RE = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
/** the child's environment: the allowlist plus the NAMES the owner passed (a name that is no name is refused) */
export function childEnv(env = process.env, pass = []) {
  for (const n of pass) if (!NAME_RE.test(String(n))) throw new Error(`--pass-env ${JSON.stringify(String(n).split('=')[0].slice(0, 40))}: a NAME alone (letters, digits, _), no value`);   // a value typed behind it is never said back
  const out = {};
  for (const [k, v] of Object.entries(env || {})) if (ENV_NAMES.includes(k) || ENV_PREFIXES.some((p) => k.startsWith(p)) || pass.includes(k)) out[k] = String(v);
  return out;
}
export const SHORT_ENV_WORDS = 'this command runs helm and kubectl with a SHORT environment (PATH, HOME, KUBECONFIG, the proxy and locale names, XDG_* and HELM_*): a sign-in helper your cluster\'s config starts may need one more NAME — pass it with --pass-env NAME';
/** a child that failed before it reached the server (its program missing, or a sign-in helper that could not start) */
const BEFORE_SERVER_RE = /executable file not found|getting credentials|exec plugin|no such file or directory|command not found|ENOENT/i;

/** the bound every child runs under (./child-bound.cjs) and the grace it gives a child that ignores the first end */
export const BOUND = path.join(path.dirname(fileURLToPath(import.meta.url)), 'child-bound.cjs');
export const GRACE_MS = 5000;
/** THE ONE CHILD SEAM → run(program, args, { input, timeoutMs, act }) → { ok, status, stdout, stderr, timedOut, interrupted, hard, words } */
export function makeRun({ env, defaultTimeoutMs = 120000, graceMs = GRACE_MS, onAct = () => {} } = {}) {
  const notes = new Set();   // words said ONCE at the command's end (a child that failed before it reached the server)
  const run = function run(program, args, { input = undefined, timeoutMs = defaultTimeoutMs, act = null } = {}) {
    if (!Array.isArray(args) || args.some((a) => typeof a !== 'string')) throw new Error('the seam takes an argument array');
    onAct(act || `${program} ${args[0] || ''}`.trim());
    // the bound (our own child) runs the program; its LAST limit — past the program's timeout and grace — ends the bound itself.
    // r7393 (7): that last limit (and the 64 MiB output cap) reach the BOUND only: the program it started may outlive it and finish
    // its write after the command said STOPPED. The bound's own timers end the program first in every case but one it cannot
    // signal (a child in uninterruptible sleep); such an outcome is read from the live object, never from the tool's exit.
    const r = spawnSync(process.execPath, [BOUND, String(timeoutMs), String(graceMs), program, ...args], { env, input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe', 'pipe'], timeout: timeoutMs + graceMs + 10000, killSignal: 'SIGKILL', maxBuffer: 64 * 1024 * 1024, shell: false, windowsHide: true });
    let rep = null; try { rep = JSON.parse(String((r.output || [])[3] || '').trim() || 'null'); } catch { rep = null; }
    const timedOut = !!(rep && rep.timedOut) || !!(r.error && r.error.code === 'ETIMEDOUT');
    const hard = !!(rep && rep.hard);
    const failedStart = rep && rep.error ? String(rep.error) : '';
    const stderr = String(r.stderr || '') + failedStart + (r.error && !timedOut ? String(r.error.code || r.error.message) : '');
    const ok = !r.error && !!rep && !failedStart && !rep.timedOut && rep.code === 0;
    // a child that died by the terminal's own interrupt (Ctrl-C reaches the whole foreground group) IS the owner's stop
    const sig = rep ? rep.signal : r.signal;
    const interrupted = !timedOut && (sig === 'SIGINT' || sig === 'SIGTERM' || sig === 'SIGHUP') ? sig : null;
    let words = '';
    if (interrupted) words = `${program} ${args[0] || ''}: stopped by ${interrupted}`;
    else if (timedOut) words = `${program} ${args[0] || ''}: no answer in ${Math.round(timeoutMs / 1000)} s — stopped (its own child only${hard ? `; it ignored the first end and was ended HARD after ${Math.round(graceMs / 1000)} s` : ''})`;
    else if (!rep && !r.error) words = `${program} ${args[0] || ''}: its bound gave no report — read as failed`;
    else if (!ok && BEFORE_SERVER_RE.test(stderr)) { words = `${program} ${args[0] || ''} failed before it reached the server — ${SHORT_ENV_WORDS}`; notes.add(`a child failed before it reached the server — ${SHORT_ENV_WORDS}`); }
    return { ok, status: rep ? rep.code : r.status, stdout: String(r.stdout || ''), stderr, timedOut, interrupted, hard, words };
  };
  run.notes = notes;
  return run;
}

export const PREFIX = 'vs-fleet-stage-';
/** the folder a private folder is made in: the user's runtime folder when set, a folder, the user's own and closed to others */
export function scratchParent(env = process.env) {
  const rt = env.XDG_RUNTIME_DIR;
  try {
    if (rt) { const st = fs.statSync(rt); if (st.isDirectory() && st.uid === process.getuid() && (st.mode & 0o077) === 0) return rt; }
  } catch { /* not there: the temp folder */ }
  return os.tmpdir();
}
/** folders of this command's prefix this user owns, in both places — NAMED, never removed (a hard kill can leave one) */
export function leftovers(env = process.env) {
  const out = [];
  for (const dir of [...new Set([scratchParent(env), os.tmpdir()])]) {
    let names = []; try { names = fs.readdirSync(dir); } catch { continue; }
    for (const n of names) {
      if (!n.startsWith(PREFIX)) continue;
      try { const st = fs.lstatSync(path.join(dir, n)); if (st.isDirectory() && st.uid === process.getuid()) out.push(path.join(dir, n)); } catch { /* gone meanwhile */ }
    }
  }
  return out.sort();
}
/** a fresh private folder (0700); file(name, text) writes 0600 once; remove() takes the folder and its files away */
export function makeScratch(env = process.env) {
  const dir = fs.mkdtempSync(path.join(scratchParent(env), PREFIX));
  fs.chmodSync(dir, 0o700);
  let gone = false;
  return {
    dir,
    file(name, text) {
      if (!/^[A-Za-z0-9._-]{1,80}$/.test(name)) throw new Error('a scratch file name');
      const p = path.join(dir, name);
      fs.writeFileSync(p, text, { mode: 0o600, flag: 'wx' });
      return p;
    },
    remove() { if (gone) return; gone = true; fs.rmSync(dir, { recursive: true, force: true }); },
  };
}

/** THE LAST WORDS of a run that ends now, written at once. An ordinary write to a pipe whose reader is gone fails a moment later, when the process has already
 *  ended, and the words are lost: a stop typed at a terminal ends the reader of `| tee` too. What the output does not take goes to the error stream */
export function lastWords(text, outGone = false) {
  let left = Buffer.from(String(text));
  for (const fd of outGone ? [2] : [1, 2]) { try { while (left.length) left = left.subarray(fs.writeSync(fd, left)); return; } catch { /* its reader is gone, or takes no more */ } }
}

/** the command's loop gets a turn: a signal that came while a child ran is handled HERE, between two acts (a synchronous run
 *  never lets its handler run before it ends) */
export const tick = () => new Promise((r) => setTimeout(() => setImmediate(r), 0));   // past one poll of the loop: a timer alone can be due before a waiting signal is handed over
/** THE PLAN's DIGEST (K7, 主开发 r7760 (2): «every cluster WRITE prints its plan and waits for a second explicit word»): the first 16
 *  hex of a sha256 over the plan's lines as printed (each trimmed) — the second word, --yes --plan-sha <it>, runs exactly the plan
 *  that was read, or nothing */
export const planDigest = (lines) => crypto.createHash('sha256').update(lines.map((l) => String(l).trim()).join('\n')).digest('hex').slice(0, 16);
export const PLAN_SHA_RE = /^[0-9a-f]{16}$/;
/** the same wait, asynchronous: a signal is handled during it */
export async function waitUntilAsync(check, { deadlineMs, everyMs = 2000, now = () => Date.now() } = {}) {
  if (!(deadlineMs > 0)) throw new Error('every wait has a deadline');
  const t0 = now(); let last = null;
  for (;;) {
    last = check();
    if (last && last.done) return { ok: true, last, waitedMs: now() - t0 };
    if (now() - t0 >= deadlineMs) return { ok: false, last, waitedMs: now() - t0 };
    await new Promise((r) => setTimeout(r, Math.min(everyMs, Math.max(0, deadlineMs - (now() - t0)))));
  }
}
/** a synchronous sleep (the command is a terminal tool; nothing else runs on its loop) */
export function sleepMs(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.max(0, ms)); }
/** check() until it answers { done: true }, at most until the deadline → { ok, last, waitedMs } */
export function waitUntil(check, { deadlineMs, everyMs = 2000, now = () => Date.now(), sleep = sleepMs } = {}) {
  if (!(deadlineMs > 0)) throw new Error('every wait has a deadline');
  const t0 = now(); let last = null;
  for (;;) {
    last = check();
    if (last && last.done) return { ok: true, last, waitedMs: now() - t0 };
    if (now() - t0 >= deadlineMs) return { ok: false, last, waitedMs: now() - t0 };
    sleep(Math.min(everyMs, Math.max(0, deadlineMs - (now() - t0))));
  }
}
