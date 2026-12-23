'use strict';
// THE FRESHEST CODEX ROLLOUTS' LAST LIMITS, READ OFF THE HUB'S LOOP (B-54e3, the hub that stood still with its disk; 主开发 r15710, H2).
// The usage answer files a reading a rollout states under its account. At each answer, at most once in 30 s, it walked the rollouts' day
// folders on the hub's loop, asked every file's date and read the tails of the freshest 24. The home that holds them may be a network
// folder: one that stood for a minute held the whole hub at the next open usage page.
//
// THE READ IS ONE AT A TIME, off the loop, AT_ONCE calls of the hub's pool of 32 at most, so a home that never answers holds that many and
// no more. `fresh()` starts one when the last began more than `everyMs` ago and answers when it ended, or after `waitMs`: a read that is out
// longer than that is waited for by nobody, and `rows()` stays what the last read that ENDED found. A reading carries its own time, so an
// older one is never taken for a new one (quota-model's merge, the write path's guard).
// A file whose date and size did not change is not read again. One that could not be read has no row this time and is asked again. A
// sessions folder that does not list is «not read», never «no rollouts»: the rows stay (no such folder = no rollouts).
const fs = require('fs');
const path = require('path');
const { readWhole } = require('../read-exact.js');   // r7700: the hub's one counted reader (the short-read law)

const EVERY_MS = 30000;
const WAIT_MS = 2000;      // the usage folder's own bound (src/usage-cache-folder.js): the two are waited for side by side
const TAIL = 65536;        // a rollout is many MB; its last limits stand near its end
const MOST = 24, DAYS = 14;
const AT_ONCE = 4;

/** the last limits a rollout's tail states, or null. `normalize(rateLimits, at)` = the codex harness's own */
function limitsOf(content, normalize) {
  const lines = content.split('\n');
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i].trim();
    if (!line || !line.includes('"type":"event_msg"') || !line.includes('"type":"token_count"') || !line.includes('"rate_limits"')) continue;
    const record = JSON.parse(line);
    const timestamp = record?.timestamp ? Date.parse(record.timestamp) : 0;
    const normalized = normalize(record?.payload?.rate_limits || null, Number.isFinite(timestamp) ? timestamp : Date.now());
    // Mined from a rollout TRANSCRIPT, not from a live stream: a different producer with a different freshness story, so it says so
    // (2026-09-07 r3: the codex panel used to label every reading "via unknown").
    if (normalized) { normalized.source = 'codex-rollout'; return normalized; }
  }
  return null;
}

/** the reader of one sessions folder (`dir` = <codex home>/sessions, organized YYYY/MM/DD) */
function create({ dir, normalize, everyMs = EVERY_MS, waitMs = WAIT_MS, fsp = fs.promises, log = (m) => console.warn(m) } = {}) {
  let rows = [];             // [{ path, mtimeMs, size, snapshot }], the freshest file first: what the last read that ended found
  let kept = new Map();      // path → its row, for the next read's «did it change»
  let began = -Infinity;     // when the last read began
  let out = null;            // the read that is out: { since, done, late }
  let said = false;          // «did not answer» said, and no read has ended inside its bound since: a home that is only slow is said once, not at every read
  let unread = null;         // the code the last read ended with, said once

  // every rollout of the last DAYS days. The walk is pruned by the folders' dates: unpruned it is every rollout ever made
  async function list() {
    const cutoff = new Date(Date.now() - DAYS * 86400000);
    const cutoffYMD = [cutoff.getFullYear(), cutoff.getMonth() + 1, cutoff.getDate()];
    const tooOld = (rel) => {
      const segs = rel.split(path.sep).filter(Boolean).map(Number);
      for (let i = 0; i < Math.min(segs.length, 3); i++) {
        if (!Number.isFinite(segs[i])) return false; // not a date layout — keep descending
        if (segs[i] < cutoffYMD[i]) return true;
        if (segs[i] > cutoffYMD[i]) return false;
      }
      return false;
    };
    const names = [], stack = [dir];
    while (stack.length) {
      const current = stack.pop();
      let entries;
      try { entries = await fsp.readdir(current, { withFileTypes: true }); } catch (e) { if (current === dir && !(e && e.code === 'ENOENT')) throw e; continue; }   // a day's folder that is gone or does not list: its rollouts are not named this time
      for (const entry of entries) {
        const fp = path.join(current, entry.name);
        if (entry.isDirectory()) { if (!tooOld(path.relative(dir, fp))) stack.push(fp); continue; }
        if (entry.isFile() && fp.endsWith('.jsonl')) names.push(fp);
      }
    }
    const files = new Array(names.length);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(AT_ONCE, names.length) }, async () => {
      while (next < names.length) {
        const i = next++;
        try { const st = await fsp.stat(names[i]); files[i] = { path: names[i], mtimeMs: st.mtimeMs, size: st.size }; } catch { files[i] = null; }   // gone between the list and its look
      }
    }));
    return files.filter(Boolean).sort((a, b) => b.mtimeMs - a.mtimeMs).slice(0, MOST);
  }

  /** a file's tail, whole or not at all (a short count is thrown); the answer of a file with no limits in its tail is null */
  async function tailOf(fp) {
    const fh = await fsp.open(fp, 'r');
    try {
      const st = await fh.stat();
      if (st.size <= TAIL) return limitsOf(await fh.readFile('utf-8'), normalize);
      const buf = Buffer.alloc(TAIL);
      const n = await readWhole(fh, buf, 0, TAIL, st.size - TAIL);
      const content = buf.toString('utf-8', 0, n);
      return limitsOf(content.slice(content.indexOf('\n') + 1), normalize);   // drop the cut-off first line
    } finally { await fh.close(); }
  }

  async function read() {
    const found = [], keep = new Map();
    for (const f of await list()) {
      const was = kept.get(f.path);
      let row = was && was.mtimeMs === f.mtimeMs && was.size === f.size ? was : null;
      if (!row) { try { row = { ...f, snapshot: await tailOf(f.path) }; } catch { continue; } }   // not read, or a last line still being written: asked again next time
      keep.set(f.path, row); found.push(row);
    }
    kept = keep; rows = found;
  }

  function late(o) { o.late = true; if (said) return; said = true; log(`[usage] the Codex rollouts did not answer within ${Math.round(waitMs / 100) / 10} s — the usage answer keeps the readings it had`); }

  /** true: no read is out any more; false: one still is, and the rows are those of the last that ended. Never throws */
  async function fresh() {
    if (!out) {
      if (Date.now() - began < everyMs) return true;
      const mine = out = { since: Date.now(), done: null, late: false };
      began = mine.since;
      mine.done = read().then(() => { unread = null; if (said && !mine.late) { said = false; log('[usage] the Codex rollouts answer again'); } }, (e) => { const code = (e && e.code) || 'error'; if (code !== unread) log(`[usage] the Codex rollouts were not read (${code}) — the usage answer keeps the readings it had`); unread = code; })
        .then(() => { out = null; });
    }
    const mine = out, left = mine.since + waitMs - Date.now();
    if (left <= 0) { late(mine); return false; }   // nobody waits a second time for a read that is out this long
    let timer = null;
    const over = new Promise((r) => { timer = setTimeout(() => r(false), left); if (timer.unref) timer.unref(); });
    const inTime = await Promise.race([mine.done.then(() => true), over]);
    clearTimeout(timer);
    if (!inTime) late(mine);
    return inTime;
  }

  return { fresh, rows: () => rows };
}

module.exports = { create, limitsOf, EVERY_MS, WAIT_MS, TAIL, MOST, AT_ONCE };
