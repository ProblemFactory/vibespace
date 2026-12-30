'use strict';
/**
 * WINDOW STREAM — the pictures of a window as a stream, for the agent that holds it (`vibespace-window stream`; the owner's ask of
 * 2026-12-29: «why must it be a screenshot each time, can the window's content not be streamed?»). SHARED tier: node builtins +
 * src/socket-dir.js, as src/window-targets.js. What the agent may ask for, where the pictures stand and the one process that
 * makes them; WHO may have them and for how long is src/server/window-stream-engine.js.
 *
 * THE ROAD OF A PICTURE. One standing process a stream (src/window-stream-helper.py) puts the newest picture in a file in memory;
 * the agent's own command reads it there and writes a plain stream on its stdout, or its program maps the file itself. NO PICTURE
 * PASSES THIS PROCESS: the hub starts, tells, ends. The file's layout is the helper's docstring; HEAD below is its one table in
 * the tree (data/bin/vibespace-window ships alone and carries a mirror, held equal by scripts/test-window-stream.mjs).
 *
 * WHERE THE FILE STANDS (`foldersFor`): a folder of this user's own in MEMORY, its kind proven (statfs), 0700, the file 0600.
 * First the user's runtime folder (/run/user/<uid>): a command of an agent may run inside its harness's sandbox, and those are
 * built as «the whole machine to read, a /dev of its own» — read in the installed programs (2026-12-29): Codex binds the real
 * /dev/shm into it again, others may not, and /run is seen in both. /dev/shm second (a container has no runtime folder). None ⇒
 * refused by name; never a disk.
 */
const path = require('path');
const { spawn } = require('child_process');
const { ownedSocketDirAsync } = require('./socket-dir.js');

const HELPER_PATH = path.join(__dirname, 'window-stream-helper.py');
/** The head of the file: byte offsets, and the two words of a slot's `form`. */
const HEAD = Object.freeze({ MAGIC: 'VSPICT01', VERSION: 1, STATE: 12, SEQUENCE: 16, SLOTS: 24, HEAD_BYTES: 28, SLOT_BYTES: 32, RECORDS: 64, RECORD: 64, BGRX: 1, JPEG: 2, LIVE: 1, ENDED: 2 });
const LIMITS = Object.freeze({
  FPS: 30, FPS_MAX: 60, QUALITY: 85, SIDE_MIN: 16, SIDE_MAX: 7680,
  SLOTS: 3, SLOT_BYTES: 7680 * 4320 * 4,   // a place for the largest window a pin allows; only what is written takes memory
  FOR_MAX_S: 24 * 86400,                   // a timer's own bound
  MACHINE: 3,                              // streams at one time on this machine (one a held window)
  START_MS: 10000,                         // the helper's first picture
  END_MS: 120,                             // from «end» to the kill of a helper that does not answer: a cut is over inside 200 ms
  ANSWER_MS: 10000,                        // a running helper asked whether it is there: silent longer than this, it (or the display) hangs
});
const FORMATS = Object.freeze({ mjpeg: 'jpeg', bgr: 'bare', rgb: 'bare', shared: 'bare' });
const REFUSALS = Object.freeze(['bad-request', 'stream_open', 'stream_cap', 'stream_other_machine', 'stream_own_desktop', 'stream_no_memory', 'stream_no_room', 'stream_too_large', 'stream_unavailable', 'stream_failed', 'stream_ended', 'no-display', 'screenshot_failed', 'python3_missing', 'app_gone']);
const refuse = (code, why) => { if (!REFUSALS.includes(code)) throw new Error(`window-stream: unknown refusal code ${code}`); return { ok: false, code, why }; };

/** A request → `{ ok, ask: { format, form, fps, quality, region, maxSide, forMs } }`, or a refusal that names the word at fault. */
function askOf(body = {}) {
  const b = body && typeof body === 'object' ? body : {};
  const format = b.format == null || b.format === '' ? 'mjpeg' : String(b.format);
  if (!Object.prototype.hasOwnProperty.call(FORMATS, format)) return refuse('bad-request', `--format is ${Object.keys(FORMATS).filter((f) => f !== 'shared').join(' | ')} — not ${JSON.stringify(format).slice(0, 40)}`);
  const whole = (v, d, lo, hi, name) => { if (v == null || v === '') return { v: d }; const n = Number(v); return Number.isInteger(n) && n >= lo && n <= hi ? { v: n } : { no: `${name} is a whole number from ${lo} to ${hi}` }; };
  const fps = whole(b.fps, LIMITS.FPS, 1, LIMITS.FPS_MAX, '--fps'), quality = whole(b.quality, LIMITS.QUALITY, 1, 95, '--quality');
  const maxSide = whole(b.maxSide, null, LIMITS.SIDE_MIN, LIMITS.SIDE_MAX, '--max-side'), secs = b.forSeconds == null || b.forSeconds === '' ? null : Number(b.forSeconds);
  for (const x of [fps, quality, maxSide]) if (x.no) return refuse('bad-request', x.no);
  if (secs !== null && !(secs > 0 && secs <= LIMITS.FOR_MAX_S)) return refuse('bad-request', `--for is a number of seconds, more than 0 and at most ${LIMITS.FOR_MAX_S}`);
  let region = null;
  if (b.region != null && b.region !== '') {
    const m = /^\s*(\d{1,5})\s*,\s*(\d{1,5})\s*,\s*(\d{1,5})\s*,\s*(\d{1,5})\s*$/.exec(String(b.region));
    region = m ? m.slice(1).map(Number) : null;
    if (!region || region[2] < 1 || region[3] < 1) return refuse('bad-request', '--region is x,y,width,height in the pixels of `vibespace-window screenshot`');
  }
  return { ok: true, ask: { format, form: FORMATS[format], fps: fps.v, quality: quality.v, region, maxSide: maxSide.v, forMs: secs === null ? null : Math.round(secs * 1000) } };
}
/** Does the region stand inside the window's image as it is now? (Later the window may shrink: what is outside is black then, and
 *  the size of the pictures stays the region's.) → null, or the words of the refusal */
function regionOutside(region, plan) {
  if (!region || !plan) return null;
  const [x, y, w, h] = region;
  return x + w <= plan.w && y + h <= plan.h ? null : `the region ${region.join(',')} reaches out of the window's image (${plan.w}x${plan.h}) — --region is x,y,width,height in the pixels of \`vibespace-window screenshot\``;
}

// ── the folder in memory ──
const MEMORY_FS = new Set([0x01021994, 0x858458f6]);   // tmpfs, ramfs: the kernel's own numbers (statfs f_type), as src/jobs.js
/** The roots to try, in order (see the head of this file). `key` names the hub, so that two hubs of one user never clean each other's. */
function foldersFor({ env = {}, uid = null } = {}) {
  const abs = (p) => typeof p === 'string' && p.startsWith('/') && p !== '/';
  return [...new Set([env.XDG_RUNTIME_DIR, uid == null ? null : `/run/user/${uid}`, '/dev/shm'].filter(abs).map((p) => p.replace(/\/+$/, '')))];
}
const folderOf = (root, key) => path.join(root, `vibespace-stream-${key}`);
/** The first root that is memory, with this hub's own folder in it, made and checked off the loop. → `{ ok, dir }` or stream_no_memory */
async function folderIn(roots, key, { statfs = (p) => require('fs').promises.statfs(p), own = ownedSocketDirAsync } = {}) {
  const tried = [];
  for (const root of roots) {
    let kind = null;
    try { kind = Number((await statfs(root)).type) >>> 0; } catch (e) { tried.push(`${root}: ${(e && e.code) || 'not read'}`); continue; }
    if (!MEMORY_FS.has(kind)) { tried.push(`${root}: a disk`); continue; }
    const dir = folderOf(root, key), v = await own(dir, { recursive: false });
    if (v.ok) return { ok: true, dir };
    tried.push(`${dir}: ${v.why}`);
  }
  return refuse('stream_no_memory', `a stream's pictures stand in a folder in memory, and this machine has none VibeSpace can use (${tried.join('; ').slice(0, 400)}) — take single pictures with \`vibespace-window screenshot\``);
}
const NAME_RE = /^s-[0-9a-f]{16}\.(?:pictures|bell)$/;

// ── the one process ──
/**
 * Start the helper of one stream. `on(kind)` hears 'changed' (the windows changed: answer with `plan()`). → a handle:
 *   ready   a promise: the helper's first word ({ok: true, w, h, …} once a picture stands, else a refusal)
 *   gone    a promise: `{ pictures, why, said, swept }` once the process has ended (why = 'asked' | 'hub' | 'display' | 'signal' |
 *           'failed' | null when it said nothing: it was killed; then its files are the caller's to sweep)
 *   plan(p) / end()   its windows now / empty the file and end; a helper that does not within END_MS is killed by its own handle
 *   there(now)        asks it whether it still answers → false: it was asked ANSWER_MS ago or longer and has not
 */
function start({ req, env, python = 'python3', helper = HELPER_PATH, on = () => { }, limits = LIMITS } = {}) {
  let child = null, ready = null, gone = null, out = '', bye = null, ending = null, first = null, askedAt = null;
  const h = { ready: new Promise((r) => { ready = r; }), gone: new Promise((r) => { gone = r; }), pid: null, plan: () => { }, there: () => true, end: () => { } };
  const settle = (v) => { if (first) return; first = v; clearTimeout(late); ready(v); };
  const kill = () => { try { child.kill('SIGKILL'); } catch { /* gone */ } };
  const late = setTimeout(() => { settle(refuse('stream_failed', `no picture came within ${limits.START_MS / 1000} s`)); h.end(); }, limits.START_MS);
  const over = (v) => { settle(v); clearTimeout(ending); gone({ pictures: bye ? Number(bye.pictures) || 0 : null, why: bye ? String(bye.why || '') : null }); };
  const noStart = (e) => over(e && e.code === 'ENOENT' ? refuse('python3_missing', `${python} is not on PATH — a stream needs python3 on the machine that runs the window`) : refuse('stream_failed', `the stream's process did not start (${(e && e.code) || 'an error'})`));
  try { child = spawn(python, [helper], { env, stdio: ['pipe', 'pipe', 'ignore'] }); } catch (e) { noStart(e); return h; }
  h.pid = child.pid || null;
  child.on('error', (e) => { if (!child.pid) noStart(e); });
  child.on('close', () => over(refuse('stream_failed', 'the stream\'s process ended before its first picture')));
  child.stdin.on('error', () => { /* it ended first: 'close' answers */ });
  const tell = (o) => { if (!child.stdin.destroyed) child.stdin.write(JSON.stringify(o) + '\n'); };
  child.stdout.on('data', (d) => {
    out = (out + d).slice(-65536);
    for (let i = out.indexOf('\n'); i >= 0; i = out.indexOf('\n')) {
      let j = null; try { j = JSON.parse(out.slice(0, i)); } catch { j = null; }
      out = out.slice(i + 1);
      if (!j) continue;
      if (j.bye) bye = j;
      else if (j.changed) on('changed');
      else if (j.there) askedAt = null;
      else if (j.ok === true) settle(j);
      else if (j.ok === false) { const r = refuse(REFUSALS.includes(j.code) ? j.code : 'stream_failed', String(j.why || 'no reason given').slice(0, 300)); if (first) h.failed = r; settle(r); }
    }
  });
  h.plan = (plan) => tell({ plan });
  h.there = (now = Date.now()) => { if (askedAt !== null) return now - askedAt < limits.ANSWER_MS; askedAt = now; tell({ there: true }); return true; };
  h.end = () => { if (ending) return; ending = setTimeout(kill, limits.END_MS); tell({ end: true }); try { child.stdin.end(); } catch { /* gone */ } };
  tell(req);
  return h;
}
/** What a killed helper (or a killed hub) left in memory: emptied under a reader that still has it mapped, and removed. The same
 *  helper does it, so that ONE program knows the file. → how many pictures each had, by name */
function sweep({ files, env, python = 'python3', helper = HELPER_PATH, timeout = 5000 } = {}) {
  return new Promise((resolve) => {
    if (!files || !files.length) return resolve({});
    let child = null, out = '';
    const done = () => { clearTimeout(timer); let j = null; try { j = JSON.parse(out.trim().split('\n').pop() || '{}'); } catch { j = null; } resolve((j && j.swept) || {}); };
    const timer = setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* gone */ } }, timeout);
    try { child = spawn(python, [helper], { env, stdio: ['pipe', 'pipe', 'ignore'] }); } catch { return done(); }
    child.on('error', () => { if (!child.pid) done(); });
    child.on('close', done);
    child.stdout.on('data', (d) => { if (out.length < 65536) out += d; });
    child.stdin.on('error', () => { /* 'close' answers */ });
    child.stdin.end(JSON.stringify({ sweep: files }) + '\n');
  });
}

module.exports = { askOf, regionOutside, foldersFor, folderOf, folderIn, start, sweep, refuse, HEAD, LIMITS, FORMATS, REFUSALS, HELPER_PATH, NAME_RE, MEMORY_FS };
