'use strict';
/**
 * B-bf17 (主开发 r8013 / r8019, lane bl-scratch — the owner's ask): AN UPLOAD's LINE — percent, the bytes sent of the WHOLE batch, the
 * speed and the time left — the chat window's and the file explorer's ONE model. PURE: samples in (the page's steady clock, the bytes
 * sent so far), the line's facts out; nothing here reads a clock, a file or the page.
 *   · THE SPEED is an average over a SLIDING WINDOW of the last WINDOW_MS (the bytes between its first and its last sample over that
 *     span), given once the window holds SPEED_MIN_SPAN_MS — never one sample.
 *   · THE TIME LEFT is given once ETA_AFTER_MS of samples stand («working it out…» before), as (total − sent) / speed, ROUNDED: to
 *     5 s under a minute, to the minute above.
 *   · A STALL: no new byte for STALL_MS is said as a stall with its seconds — the speed and the time left are not shown (never a
 *     frozen time).
 *   · ALL BYTES SENT and no answer yet: «sent, being written…» (the hub writes, or hands the file on to its machine) — never «done»,
 *     never 100 % beside a time left of nought; done is the caller's, at the hub's answer.
 *   · THE BYTES NEVER GO BACK on their own: a lower count recorded never takes the line backwards — the highest stands.
 *   · A RE-SEND IS SHOWN AS A RE-SEND (主开发 r8047 (1)): when the sender sends bytes AGAIN (the per-file fallback after a chunk that
 *     got no answer of the hub's, the explorer's salvage) its caller says so (`resend`): the line goes back to the bytes answered for
 *     before the re-sent files, counts the re-send from there, says «sending again», and its speed and time left start anew — never
 *     «sent, being written…» or «no progress» while the re-sent bytes go out.
 *   · A BATCH OF ONLY EMPTY FILES (r8047 (4)) is all sent at once: «sent, being written…», never «0 B / 0 B» or «no progress».
 *   · THE FILES: «d of n files» counts files the hub has ANSWERED for where the road knows it (`filesWord: 'answered'`); on a road
 *     that only knows what it SENT (the explorer's one multipart) it counts files whose bytes are all sent (`'sent'`: never «done»).
 */
const WINDOW_MS = 5000, SPEED_MIN_SPAN_MS = 1000, ETA_AFTER_MS = 2000, STALL_MS = 5000;

/** a batch: its whole size (the files' own sizes, known before the first byte), its file count, the moment it began */
function startProgress({ totalBytes = 0, totalFiles = 1, at = 0, filesWord = 'answered' } = {}) {
  return { total: Math.max(0, Number(totalBytes) || 0), files: Math.max(0, Number(totalFiles) || 0), startAt: Number(at) || 0, sent: 0, samples: [[Number(at) || 0, 0]], lastMoveAt: Number(at) || 0, filesDone: 0, filesWord: filesWord === 'sent' ? 'sent' : 'answered', ended: null, again: false };
}
/** a RE-SEND begins (r8047 (1)): the line goes back to `sent` (the bytes answered for before the re-sent files) and, when given, the
 *  files back to `files` (those answered for); the window starts anew from this sample, so the speed and the time left are the
 *  re-send's own; the view says it is a re-send until the batch ends. B-e0c3: `again` false = the line GOES ON from `sent` (the bytes
 *  the hub already holds — after a break, after a reload): the window anew, nothing said of a re-send; «going on from N %» said
 *  (`reload`: the file was already partly sent before this page) until the new speed is worked out */
function resend(p, at, sent, files = null, again = true, { reload = false } = {}) {
  const t = Number(at) || 0, s = Math.min(p.total, Math.max(0, Number(sent) || 0));
  p.sent = s; p.samples = [[t, s]]; p.startAt = t; p.lastMoveAt = t; p.paused = false;
  if (again) p.again = true; else p.goingOn = { pct: p.total ? Math.floor((s / p.total) * 100) : 0, reload: !!reload };
  if (files != null) p.filesDone = Math.min(p.files, Math.max(0, Number(files) || 0));
  return p;
}
/** B-e0c3: a PAUSE — a piece got no answer of the hub's; the line says «paused: no connection» (no speed, no time left) until the
 *  upload goes on (resend with again false) or a byte moves */
function pause(p) { p.paused = true; return p; }
/** a sample: the bytes sent so far at `at` (the highest stands; never past the whole); the window keeps WINDOW_MS behind its newest */
function record(p, at, sent) {
  const t = Number(at) || 0, s = Math.min(p.total, Math.max(p.sent, Number(sent) || 0));
  if (s > p.sent) { p.lastMoveAt = t; p.paused = false; }
  p.sent = s;
  p.samples.push([t, s]);
  while (p.samples.length > 2 && p.samples[1][0] <= t - WINDOW_MS) p.samples.shift();   // the oldest kept is the last one at or before the window's start
  return p;
}
/** the files done: answered by the hub (`'answered'`) or all their bytes sent (`'sent'`) — never fewer than before */
function filesDone(p, n) { p.filesDone = Math.max(p.filesDone, Math.min(p.files, Number(n) || 0)); return p; }
/** the files whose bytes are all sent, in their order (the explorer's one multipart): sizes [] against the bytes sent */
function filesSentOf(sizes, sent) { let k = 0, acc = 0; for (const z of sizes || []) { acc += Number(z) || 0; if (acc <= sent) k++; else break; } return k; }
/** 主开发 r8078 (B): each file's OWN bytes sent, in their order (the one multipart sends them in order): sizes [] against the bytes
 *  sent → [bytes of each file sent] — a row says its own file (waiting, its own percent, sent), never the batch's */
function fileSentBytes(sizes, sent) { let left = Math.max(0, Number(sent) || 0); return (sizes || []).map((z) => { const n = Math.max(0, Number(z) || 0), s = Math.min(n, left); left -= s; return s; }); }
/** the batch ended by the hub's answer: 'done' | 'failed' (the caller's words say how) */
function end(p, how) { p.ended = how === 'failed' ? 'failed' : 'done'; return p; }
const roundEta = (ms) => (ms < 60000 ? Math.max(5000, Math.round(ms / 5000) * 5000) : Math.max(60000, Math.round(ms / 60000) * 60000));
/** the line's facts now: {phase, pct, sent, total, speed (bytes a second) | null, etaMs | null, stallMs, filesDone, files, filesWord}
 *  phase: sending · working-out · stalled · writing · done · failed */
function view(p, now) {
  const t = Number(now) || 0;
  const pct = p.total ? Math.min(100, Math.floor((p.sent / p.total) * 100)) : (p.sent ? 100 : 0);
  const base = { pct, sent: p.sent, total: p.total, filesDone: p.filesDone, files: p.files, filesWord: p.filesWord, speed: null, etaMs: null, stallMs: 0, again: !!p.again, goingOn: null };
  if (p.ended) return { ...base, phase: p.ended, pct: p.ended === 'done' ? 100 : pct };
  if (p.sent >= p.total) return { ...base, phase: 'writing', pct: 100, goingOn: p.goingOn || null };   // r8424 (2): a reload that found the whole file says so   // every byte sent (a batch of only empty files: at once, r8047 (4))
  if (p.paused) return { ...base, phase: 'paused' };   // B-e0c3: no answer of the hub's — it goes on by itself
  const w = p.samples.filter(([at]) => at >= t - WINDOW_MS);
  const win = w.length >= 2 ? w : p.samples.slice(-2);
  const span = win.length >= 2 ? win[win.length - 1][0] - win[0][0] : 0;
  const speed = span >= SPEED_MIN_SPAN_MS ? ((win[win.length - 1][1] - win[0][1]) / span) * 1000 : null;
  if (t - p.lastMoveAt >= STALL_MS) return { ...base, phase: 'stalled', stallMs: Math.floor((t - p.lastMoveAt) / 1000) * 1000 };
  if (t - p.startAt < ETA_AFTER_MS || !speed || speed <= 0) return { ...base, phase: 'working-out', speed: speed && speed > 0 ? speed : null, goingOn: p.goingOn || null };   // B-e0c3: «going on from N %» while the new speed is worked out
  return { ...base, phase: 'sending', speed, etaMs: roundEta(((p.total - p.sent) / speed) * 1000) };
}

module.exports = { WINDOW_MS, SPEED_MIN_SPAN_MS, ETA_AFTER_MS, STALL_MS, startProgress, record, resend, pause, filesDone, filesSentOf, fileSentBytes, end, view, roundEta };
