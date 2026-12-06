// src/mount-liveness.js — THE verdict table of the mount health sweep (lane mount-liveness, 2026-10-09; the owner's
// OneDrive was torn down 37× in 7 days because ONE `ls` of its root took over 6 s while its daemon waited on Microsoft).
// PURE: imports nothing. src/mounts.js `_healthSweep` only GATHERS witnesses (children with timeouts, /proc reads) and
// applies the verdict this file returns — there is no second decision site. Two questions, never one:
//   LIVENESS  — does the mount's own process answer?  `attr` = `ls -d <mp>`, a root GETATTR rclone serves from its VFS
//               root node without a backend call (measured, rclone 1.69.3 over a SIGSTOPped webdav backend: 3–4 ms while
//               `ls` hung; the daemon SIGSTOPped ⇒ hung). Only its silence is the deadlock signature.
//   READINESS — does the storage answer?  `list` = `ls <mp>` (a cold listing is a backend round trip by construction),
//               `backend` = a fresh-process `rclone lsf` run only when the listing hung.
// Verdicts: alive · slow (listing over listMs, the process answers — NEVER a teardown) · wedged (the listing hung
// wedgedStrikes sweeps in a row while the backend answered each time) · unreachable (listing + backend both silent —
// kept mounted, blocked, said; torn down only at unreachableCeilingMs) · dead (attr hung `strikes` sweeps in a row, no
// CPU progress) · died (the daemon is gone) · limited (B-edbe: the listing hung while the daemon's own profile shows its
// pacer waiting on the provider — a throttle, never a strike) · paced (主开发 r9278: the listing hung while the provider answered a
// fresh listing and calls wait in the daemon's OWN request rate limit — never a strike). A teardown always names its cause (`reason`)
// — no silent teardown.
'use strict';

/** The table's defaults for a row that declares no `probe` cell (every cloud row). */
const DEFAULTS = Object.freeze({
  attrMs: 6000,                     // the liveness probe's patience (a GETATTR answers in ms)
  listMs: 20000,                    // a listing slower than this is `slow` (Graph root listings measured 1.4–2.1 s cold)
  strikes: 2,                       // consecutive silent liveness probes before `dead` tears down (≥ 2: one blip never does)
  wedgedStrikes: 2,                 // consecutive hung listings WITH the backend answering before `wedged` tears down
  slowBlockMs: 65000,               // the path stays blocked (fail fast) until the next sweep re-checks
  unreachableCeilingMs: 30 * 60e3,  // the dead-host defense: unreachable this long ⇒ teardown
  progressTicks: 30,                // CPU ticks between two reads that prove a busy daemon is working (the 10-04 guard)
});
const FLOORS = Object.freeze({ strikes: 2, wedgedStrikes: 2 });

/** B-edbe (主开发 r7240 / r7243 — the coordinator's numbers, the owner's word «重试应该更频繁»; in ONE place): A PARKED MOUNT IS
 *  TRIED AGAIN BY ITSELF. The first try TWO minutes after the park, then 5, 10, 20, 40, capped at 60 minutes; a try counts BACK
 *  only at the sweep's first alive verdict; the count returns to 0 after a probation of TWO hours of alive sweeps; after
 *  `sayAfter` wedges in a row the item says the count and the first wedge's time (still trying at the cap). The hub's loop is
 *  safe at this pace: every step of a try is a child with its deadline (src/mounts.js _parkTry). */
const PARK_RETRY = Object.freeze({ stepsMs: Object.freeze([2, 5, 10, 20, 40, 60].map((min) => min * 60e3)), probationMs: 2 * 3600e3, sayAfter: 8 });
/** The wait before the next try of a park whose ladder holds `n` wedges (n = 1: the park itself) — never 0, never past the cap. */
function parkWaitMs(n) {
  const k = Math.max(1, Math.floor(Number(n)) || 1), S = PARK_RETRY.stepsMs;
  return S[Math.min(k, S.length) - 1];
}

/** B-edbe «LIMITED BY THE PROVIDER» (主开发 r7275 / r7276 — the cause of the owner's «wedges», measured by the coordinator on real
 *  data): under many listings the provider throttles; rclone obeys (its pacer honours a Retry-After uncapped, at v1.69.3), says
 *  nothing at the NOTICE level, and every other listing waits on the lock of the folder whose read waits in the pacer — a daemon
 *  that is ALIVE. The witness is the daemon's own goroutine profile (/debug/pprof/goroutine?debug=1, read through its control
 *  socket), its frames matched by their FUNCTION NAMES at the pinned v1.69.3, never by a line number: a goroutine WAITING in the
 *  pacer's begin-call AND the pacer's SLEEPER (the closure begin-call starts) in its sleep, in the same profile, while the listing
 *  has hung past the probe's bound. A waiter alone may wait for a CONNECTION turn (the pacer's bound on calls in flight) behind
 *  calls hung on a dead network — no provider's limit, so today's verdicts stand for it. `boundMs`: an episode (from its first
 *  «limited» to the first alive verdict) believed this long; past it the strikes count again and the park's ladder takes over.
 *  主开发 r7823: both frames ALSO stand when the provider or the network FAILS calls fast (the pacer sleeps longer after errors):
 *  the words promise nothing, and the episode's time counts toward the unreachable ceiling (a dead network is torn down no later
 *  than without this rule); a wedged daemon whose queue shows both frames is held at most the bound — the bound is what
 *  guarantees a wedge is still judged a wedge. */
const LIMITED = Object.freeze({
  boundMs: 30 * 60e3,
  waiter: 'github.com/rclone/rclone/lib/pacer.(*Pacer).beginCall',   // the method: a call waits there for its turn
  sleep: 'time.Sleep',                                                 // the sleeper's own frame while it sleeps
});
/** The sleeper: begin-call's own closure (Go names it «<method>.func<n>»). */
const isSleeperFn = (fn) => fn.startsWith(LIMITED.waiter + '.func') && /^\d+$/.test(fn.slice(LIMITED.waiter.length + 5));
/** The profile's text (debug=1: a «<count> @ <pcs>» line, then «#\t0x<pc>\t<function>+0x<off>\t<file>:<line>» per frame, the
 *  innermost first) → its stacks: { count (the goroutines standing in it), fns (the function names, innermost first) }. */
function stacksOf(text) {
  const out = [];
  for (const stack of String(text || '').split(/\n(?=\d+ @ )/)) {
    const head = /^(\d+) @ /.exec(stack), fns = [];
    for (const line of stack.split('\n')) { const m = /^#\s+0x[0-9a-f]+\s+(\S+?)\+0x[0-9a-f]+(?:\s|$)/.exec(line); if (m) fns.push(m[1]); }
    out.push({ count: head ? Number(head[1]) : 0, fns });
  }
  return out;
}
/** → { waiter, sleeper }: a stack holding the method's frame; a stack holding its closure's frame AND time.Sleep. Anything else
 *  (no such frame, a text that is no profile) is false — never a guess. */
function pacerWitness(text) {
  const out = { waiter: false, sleeper: false };
  for (const { fns } of stacksOf(text)) {
    if (fns.includes(LIMITED.waiter)) out.waiter = true;
    if (fns.some(isSleeperFn) && fns.includes(LIMITED.sleep)) out.sleeper = true;
  }
  return out;
}
/** THE rule, in one place (the table's verdict and the sweep's back-off both ask it): «limited» stands for this sweep — the listing
 *  hung, BOTH frames in the profile, the episode younger than its bound. PURE. */
function limitedNow(state, w) {
  const p = w && w.pacer, now = Number.isFinite(w && w.now) ? w.now : 0, since = Number((state && state.limitedSince) || 0);
  const witnessed = !!(w && w.list && w.list.state === 'hung' && p && p.waiter === true && p.sleeper === true);
  return witnessed && !(since > 0 && now - since >= LIMITED.boundMs);
}

/** 主开发 r9275 / r9278 «PACED» — the owner's OneDrive on 2.369.430 (its root check ~5 ms, a fresh listing ~2 s, the root's listing
 *  hung two sweeps in a row ⇒ wedged, torn down, parked): the wait is the daemon's OWN request rate limit (--tpslimit, its burst
 *  --tpslimit-burst), not the provider's. At v1.69.3 EVERY HTTP request of the daemon passes ONE bucket — listings, file reads and
 *  the change poll alike: fs/fshttp's (*Transport).RoundTrip calls fs/accounting's LimitTPS, which waits in the bucket of
 *  golang.org/x/time v0.8.0 ((*Limiter).Wait → WaitN → wait). The bucket gives each call its moment in order, so under a walk the
 *  k-th call waits about k / N s; the folder whose re-read waits holds its lock (vfs (*Dir).ReadDirAll and stat), so the probe's
 *  root listing waits behind the queue. The pacer's begin-call has RETURNED by then (the call waits inside the function the pacer
 *  runs): «limited»'s two frames do not stand. THE WITNESS (`frames`): a stack holding the limiter's wait UNDER LimitTPS UNDER the
 *  transport's RoundTrip, matched by their FUNCTION NAMES at the pinned version, never a line number (docs/kb-file-structure.md
 *  quotes the published source's own text); the profile's «<count> @» of each such stack = the calls waiting. */
const PACED = Object.freeze({
  frames: Object.freeze([   // innermost first: each one stands UNDER the one before it in the same stack
    'golang.org/x/time/rate.(*Limiter).wait',
    'github.com/rclone/rclone/fs/accounting.LimitTPS',
    'github.com/rclone/rclone/fs/fshttp.(*Transport).RoundTrip',
  ]),
});
/** The profile's text → { waiting }: the goroutines standing in a stack that holds PACED.frames in their order. 0 for anything
 *  else (no such stack, a text that is no profile) — never a guess. */
function pacedWitness(text) {
  let waiting = 0;
  for (const { count, fns } of stacksOf(text)) {
    let at = -1;
    if (count > 0 && PACED.frames.every((f) => (at = fns.indexOf(f, at + 1)) >= 0)) waiting += count;
  }
  return { waiting };
}
/** THE rule of «paced», in one place: the root's listing hung, a FRESH process's listing ANSWERED with the provider's listing
 *  (`ok` — a dead network is never called paced; a refusal keeps today's words), at least one call waiting in the daemon's own
 *  rate limit — and the episode younger than ITS bound. BOUNDED AS «limited» IS, ON ITS CLOCK (`limitedSince`, LIMITED.boundMs:
 *  one episode of waiting is believed 30 min in all, whichever of the two it shows, never 30 + 30): the frames say calls wait for
 *  the limiter, not that calls past it are answered — a daemon whose own connections hang while a fresh process gets fresh ones
 *  shows the same frames — so past the bound the strikes count again and the park's ladder takes over. PURE. */
function pacedNow(state, w) {
  const p = w && w.paced, now = Number.isFinite(w && w.now) ? w.now : 0, since = Number((state && state.limitedSince) || 0);
  const witnessed = !!(w && w.list && w.list.state === 'hung' && w.backend && w.backend.state === 'ok' && p && Number.isInteger(p.waiting) && p.waiting >= 1);
  return witnessed && !(since > 0 && now - since >= LIMITED.boundMs);
}

/** A row's effective probe cell: the row's `probe` over the table's defaults; strikes never below 2. */
function probeCell(row) {
  const own = (row && row.probe) || {};
  const out = { ...DEFAULTS };
  for (const k of Object.keys(DEFAULTS)) if (Number.isFinite(own[k]) && own[k] > 0) out[k] = own[k];
  for (const [k, min] of Object.entries(FLOORS)) out[k] = Math.max(min, Math.floor(out[k]));
  return Object.freeze(out);
}

/** A cell's problems (the row census in test-mount-providers): [] when valid. */
function cellProblems(cell) {
  const bad = [];
  if (!cell || typeof cell !== 'object') return ['not an object'];
  for (const k of Object.keys(cell)) if (!(k in DEFAULTS)) bad.push(`unknown key ${k}`);
  for (const k of Object.keys(DEFAULTS)) if (k in cell && !(Number.isFinite(cell[k]) && cell[k] > 0)) bad.push(`${k} not a positive number`);
  for (const [k, min] of Object.entries(FLOORS)) if (k in cell && cell[k] < min) bad.push(`${k} < ${min}`);
  return bad;
}

const secs = (ms) => Math.round(ms / 1000);
const mins = (ms) => Math.round(ms / 60000);
/** One sentence per verdict, en / zh / ja ({s} {n} {N} {min} filled by wordsFor). */
const WORDS = Object.freeze({
  slow: {
    en: 'storage slow — its listing took over {s} s; kept connected, re-checked every minute',
    zh: '存储响应慢 — 列目录超过 {s} 秒；保持连接，每分钟复查',
    ja: 'ストレージの応答が遅い — 一覧に {s} 秒以上かかりました。接続を維持し、毎分再確認します',
  },
  busy: {
    en: 'storage busy — its process is working and the listing took over {s} s; kept connected, re-checked every minute',
    zh: '存储忙 — 其进程正在工作，列目录超过 {s} 秒；保持连接，每分钟复查',
    ja: 'ストレージが処理中 — プロセスは動作中で、一覧に {s} 秒以上かかりました。接続を維持し、毎分再確認します',
  },
  // B-edbe «limited» (主開发 r7276 (4)): said ONCE an episode (the row keeps it while it lasts, cleared at the first alive verdict);
  // no For-you item — there is nothing for the person to do
  limited: {
    // 主开发 r7823 (a): the two frames stand when the provider LIMITS requests and also when it or the network FAILS them fast (the
    // pacer sleeps longer after errors too): the words say what is known — the provider slows or refuses, the mount waits — and
    // promise no recovery
    en: 'storage waiting on its provider — the provider is slowing down or refusing its requests, so listings wait (this follows many folders listed in a short time, or the provider or the network failing); kept connected',
    zh: '存储在等待服务商 — 服务商正在放慢或拒绝它的请求，所以列目录在等待（短时间内列出大量文件夹之后，或服务商、网络出错时会这样）；保持连接',
    ja: 'ストレージがプロバイダーを待っています — プロバイダーがリクエストを遅らせているか拒否しているため、一覧は待っています（短時間に多くのフォルダーを一覧した後、またはプロバイダーやネットワークの障害時に起こります）。接続は維持しています',
  },
  // 主开发 r9278 (3) «paced»: the row says it (no card, no notice): slow because its requests are paced at {r} a second (the daemon's
  // own option, read through its control socket) and {m} are waiting (the profile); it goes on by itself. `pacedQueue`: the
  // option not read — the rate is never typed
  paced: {
    en: 'storage slow because its requests to the provider are paced at {r} a second, with {m} waiting their turn; it goes on by itself, kept connected',
    zh: '存储较慢：它对服务商的请求限速为每秒 {r} 个，有 {m} 个在排队等候；会自行继续，保持连接',
    ja: 'ストレージが遅いのは、プロバイダーへのリクエストが毎秒 {r} 件に制限され、{m} 件が順番を待っているためです。自動で続行し、接続は維持しています',
  },
  pacedQueue: {
    en: 'storage slow because its requests to the provider are paced, with {m} waiting their turn; it goes on by itself, kept connected',
    zh: '存储较慢：它对服务商的请求受到限速，有 {m} 个在排队等候；会自行继续，保持连接',
    ja: 'ストレージが遅いのは、プロバイダーへのリクエストの速度が制限され、{m} 件が順番を待っているためです。自動で続行し、接続は維持しています',
  },
  unreachable: {
    en: 'storage unreachable — its listing and a fresh check both got no answer; kept connected, re-checked every minute (disconnected after {min} min)',
    zh: '存储无法访问 — 列目录和一次全新检查都没有回应；保持连接，每分钟复查（{min} 分钟后断开）',
    ja: 'ストレージに到達できません — 一覧も新しい確認も応答がありません。接続を維持し、毎分再確認します（{min} 分後に切断）',
  },
  silent: {
    en: 'storage not answering — its process did not answer a basic check ({n} of {N}); kept connected, re-checked every minute',
    zh: '存储无响应 — 其进程未回应基本检查（第 {n}/{N} 次）；保持连接，每分钟复查',
    ja: 'ストレージが応答しません — プロセスが基本確認に応答しません（{n}/{N} 回目）。接続を維持し、毎分再確認します',
  },
  dead: {
    en: 'storage stopped answering — its process did not answer {N} checks in a row; disconnected to protect the server; will retry',
    zh: '存储停止响应 — 其进程连续 {N} 次未回应检查；为保护服务器已断开，将自动重试',
    ja: 'ストレージが応答を停止 — プロセスが {N} 回続けて確認に応答しません。サーバー保護のため切断しました。再試行します',
  },
  // B-5ce7: a wedge is PARKED — a reconnect re-wedged the owner's OneDrive in 10–30 min, three times a night — so its words
  // say it stays disconnected and name the door (the For-you item's Reconnect, the mount row's Connect)
  wedged: {
    en: 'storage stuck — its listing hung {N} times in a row while the provider answered; disconnected and left disconnected (a reconnect usually hangs it again) — Connect it (or Reconnect in For you) to try again',
    zh: '存储卡住 — 服务商有回应，但列目录连续 {N} 次挂起；已断开且不再自动重连（重连后通常会再次挂起）— 点「连接」（或「待你处理」里的「重新连接」）再试',
    ja: 'ストレージが停止状態 — プロバイダーは応答するのに一覧が {N} 回続けて止まりました。切断したまま自動では再接続しません（再接続すると通常また止まります）— 「接続」（または「あなたへ」の「再接続」）で再試行できます',
  },
  // B-edbe: a PARKED mount is tried again by itself — its row names the next try ({at}: a time, worded in the reader's own clock
  // and language by wordsFor) and the try's number; a try in flight says so (its folder stays closed until the sweep says alive)
  parked: {
    en: 'storage stuck — its listing hung {N} times in a row while the provider answered; disconnected, trying again by itself at {at} (try {n}) — Connect it to try now',
    zh: '存储卡住 — 服务商有回应，但列目录连续 {N} 次挂起；已断开，将在 {at} 自动重试（第 {n} 次）— 点「连接」可立即重试',
    ja: 'ストレージが停止状態 — プロバイダーは応答するのに一覧が {N} 回続けて止まりました。切断中で、{at} に自動で再試行します（{n} 回目）— 「接続」で今すぐ再試行できます',
  },
  parkedTrying: {
    en: 'storage stuck — trying to reconnect it now (try {n}); its folder stays closed until it answers',
    zh: '存储卡住 — 正在自动重新连接（第 {n} 次）；在它回应之前，文件夹保持关闭',
    ja: 'ストレージが停止状態 — いま再接続を試しています（{n} 回目）。応答するまでフォルダーは閉じたままです',
  },
  // the wedge whose provider answered with a REFUSAL (a dead token: the cold listing hangs, a fresh lsf says 401) — not parked:
  // the reconnect meets the refusal and says its re-authorize words (adversarial r1 #3)
  wedgedRetry: {
    en: 'storage stuck — its listing hung {N} times in a row while the provider answered; disconnected to protect the server; will retry',
    zh: '存储卡住 — 服务商有回应，但列目录连续 {N} 次挂起；为保护服务器已断开，将自动重试',
    ja: 'ストレージが停止状態 — プロバイダーは応答するのに一覧が {N} 回続けて止まりました。サーバー保護のため切断しました。再試行します',
  },
  gone: {
    en: 'storage unreachable for {min} min — disconnected to protect the server; will retry',
    zh: '存储已 {min} 分钟无法访问 — 为保护服务器已断开，将自动重试',
    ja: 'ストレージに {min} 分間到達できません — サーバー保護のため切断しました。再試行します',
  },
  died: {
    en: 'mount daemon died — reconnecting…',
    zh: '挂载进程已退出 — 正在重新连接…',
    ja: 'マウントプロセスが終了しました — 再接続しています…',
  },
});
/** B-edbe: a time var (`at`, epoch ms) is worded in the reader's language and clock — hours and minutes, nothing read but the value. */
const LOCALE = Object.freeze({ en: 'en-GB', zh: 'zh-CN', ja: 'ja-JP' });
function clockOf(ms, lang) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return '';
  // page-time: a shared CJS table (the hub's words and the page's row through src/mount-error-words.js) cannot import the page's ESM clock
  try { return new Date(n).toLocaleTimeString(LOCALE[lang] || LOCALE.en, { hour: '2-digit', minute: '2-digit' }); } catch { return ''; }   // page-time: the table's own words, in the reader's language
}
/** `clock`: the PAGE hands its own formatter (src/lib/page-time.js stampAt: the page's zone, named when the device's differs — the one
 *  every other time on the page is said in: the item, the door, the start; B-edbe's pictures, r7419); the hub's own sentence keeps clockOf */
function wordsFor(key, lang, vars, { clock = null } = {}) {
  const w = WORDS[key];
  if (!w) return '';
  const s = w[lang] || w.en;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] != null ? (k === 'at' ? (typeof clock === 'function' && Number(vars[k]) > 0 ? clock(Number(vars[k])) : clockOf(vars[k], lang)) : String(vars[k])) : ''));
}

const STATES = Object.freeze(['ok', 'error', 'hung', 'skipped']);
const answered = (b) => b === 'ok' || b === 'error';   // an auth error is an ANSWER: the vendor is reachable
const EMPTY = Object.freeze({ silent: 0, wedged: 0, slow: 0, unreachableSince: 0, limitedSince: 0 });

/**
 * One sweep's verdict for one mount.
 *   state     — the previous step's `state` (or undefined): { silent, wedged, slow, unreachableSince, limitedSince }
 *   w         — witnesses: { daemonAlive, attr: {state, ms}, list: {state, ms}, backend: {state, ms}, cpuTicks (Δ|null), now,
 *               pacer: {waiter, sleeper} | null (B-edbe: the daemon's profile, read only when the listing hung),
 *               paced: {waiting, rate} | null (主开发 r9278: the calls waiting in its own rate limit, its rate read through its socket) }
 *   row       — the record's EFFECTIVE provider row (its `probe` cell; a child reads its parent's row)
 * → { verdict, reason, teardown, park, blockMs, unblock, words: {key, vars}, strikes: {n, N}, state }
 *   park — B-5ce7: a teardown that must NOT be followed by an automatic reconnect (a wedge: the reconnect re-wedges); the
 *          manager keeps the record disconnected until the person's Reconnect
 */
function livenessStep(state, w, row) {
  const P = probeCell(row);
  const s = { ...EMPTY, ...(state || {}) };
  const now = Number.isFinite(w && w.now) ? w.now : 0;
  const attr = (w && w.attr && w.attr.state) || 'skipped';
  const list = (w && w.list && w.list.state) || 'skipped';
  const backend = (w && w.backend && w.backend.state) || 'skipped';
  const progress = w && w.cpuTicks != null && w.cpuTicks >= (Number.isFinite(w.progressTicks) ? w.progressTicks : P.progressTicks);
  const still = !!(w && w.list && w.list.state === 'hung' && w.list.held);   // B-5ce7: the listing hung SINCE an earlier sweep («hung (still)»)
  const out = (verdict, reason, o) => ({ verdict, reason, teardown: false, park: false, blockMs: 0, unblock: false, strikes: { n: 0, N: 0 }, ...o });

  if (w && w.daemonAlive === false) {
    return out('died', 'the mount daemon is gone', { teardown: true, words: { key: 'died', vars: {} }, state: { ...EMPTY } });
  }
  if (attr === 'hung') {
    if (progress) {   // the 10-04 guard as a witness: a process burning CPU is working, never dead
      return out('slow', `the root check hung but the daemon made +${w.cpuTicks} CPU ticks`, {
        blockMs: P.slowBlockMs, words: { key: 'busy', vars: { s: secs(P.attrMs) } }, strikes: { n: 0, N: P.strikes },
        state: { ...s, silent: 0, slow: s.slow + 1 } });
    }
    const n = s.silent + 1;
    if (n >= P.strikes) {
      return out('dead', `the mount's own process did not answer a root check ${n} sweeps in a row (no CPU progress)`, {
        teardown: true, blockMs: 90000, words: { key: 'dead', vars: { N: n } }, strikes: { n, N: P.strikes }, state: { ...EMPTY } });
    }
    return out('dead', `the mount's own process did not answer a root check (strike ${n} of ${P.strikes})`, {
      blockMs: P.slowBlockMs, words: { key: 'silent', vars: { n, N: P.strikes } }, strikes: { n, N: P.strikes },
      state: { ...s, silent: n, wedged: 0 } });
  }
  // the process answers its root check (ok, or an error the kernel returned — responsive either way)
  if (list !== 'hung') {
    return out('alive', 'the root check and the listing answered', { unblock: s.silent + s.wedged + s.slow > 0 || s.unreachableSince > 0, state: { ...EMPTY } });
  }
  // B-edbe «limited» (主开发 r7275 / r7276): the listing hung while the daemon's own profile shows its pacer waiting on the provider —
  // a THROTTLE, never a wedge: no strike, no teardown, no park; the wedged chain HELD (never advanced, never reset); the path
  // blocked as for slow (no reader of the hub waits inside the queue). Past LIMITED.boundMs of one episode, today's verdicts.
  if (limitedNow(s, w)) {
    return out('limited', 'limited by its provider: the daemon\'s pacer waits on it (a call in its begin-call, its sleeper asleep) — no strike counted', {
      blockMs: P.slowBlockMs, words: { key: 'limited', vars: {} }, strikes: { n: s.wedged, N: P.wedgedStrikes },
      // 主开发 r7823 (b): the time «limited» stands COUNTS toward the ceiling that judges a storage unreachable — the same frames stand
      // while a dead network fails calls fast: past the bound, a backend that still gives no answer is torn down at once (never
      // a second half hour after the first)
      state: { ...s, silent: 0, slow: s.slow + 1, unreachableSince: s.unreachableSince || now, limitedSince: s.limitedSince || now } });
  }
  // 主开发 r9278 «paced»: the listing hung, the provider ANSWERED a fresh process, calls wait in the daemon's own rate limit — ALIVE
  // AND PACED: no strike, no teardown, no park; the wedged chain HELD; the path blocked as for slow; the provider answered, so
  // the unreachable clock is cleared. Past LIMITED.boundMs of the episode (its clock shared with «limited»), today's verdicts
  if (pacedNow(s, w)) {
    const m = w.paced.waiting, r = Number.isFinite(w.paced.rate) && w.paced.rate > 0 ? w.paced.rate : null;
    return out('paced', `paced by its own request limit: ${m} call${m === 1 ? '' : 's'} waiting in the daemon's rate limit (${r ? `${r} a second` : 'its rate not read'}), the provider answered a fresh listing — no strike counted`, {
      blockMs: P.slowBlockMs, words: r ? { key: 'paced', vars: { r, m } } : { key: 'pacedQueue', vars: { m } }, strikes: { n: s.wedged, N: P.wedgedStrikes },
      state: { ...s, silent: 0, slow: s.slow + 1, unreachableSince: 0, limitedSince: s.limitedSince || now } });
  }
  if (backend === 'hung') {   // the listing AND a fresh process both got no answer: the storage is unreachable
    const since = s.unreachableSince || now;
    if (now - since >= P.unreachableCeilingMs) {
      return out('unreachable', `the storage gave no answer for ${mins(now - since)} min (listing and a fresh check both silent)`, {
        teardown: true, blockMs: 90000, words: { key: 'gone', vars: { min: mins(now - since) } }, state: { ...EMPTY } });
    }
    return out('unreachable', 'the listing and a fresh check both got no answer; the mount\'s own process answers', {
      blockMs: P.slowBlockMs, words: { key: 'unreachable', vars: { min: mins(P.unreachableCeilingMs) } },
      state: { ...s, silent: 0, wedged: 0, slow: s.slow + 1, unreachableSince: since } });   // an outage breaks the chain (r1 #12)
  }
  if (answered(backend)) {   // the vendor answers a fresh process but the daemon's listing hangs
    const n = s.wedged + 1;
    if (n >= P.wedgedStrikes) {
      return out('wedged', `the listing hung ${n} sweeps in a row while the backend answered each time — the daemon is not serving what the vendor serves`, {
        // PARKED only when the provider answered with its listing (`ok`): a refusal (`error` — a dead token) is no wedge a
        // person can lift by reconnecting; the reconnect meets the refusal and says its re-authorize words
        teardown: true, park: backend === 'ok', blockMs: 90000, words: { key: backend === 'ok' ? 'wedged' : 'wedgedRetry', vars: { N: n } }, strikes: { n, N: P.wedgedStrikes }, state: { ...EMPTY } });
    }
    return out('slow', `the listing took over ${secs(P.listMs)} s; the backend answered (strike ${n} of ${P.wedgedStrikes})`, {
      blockMs: P.slowBlockMs, words: { key: 'slow', vars: { s: secs(P.listMs) } }, strikes: { n, N: P.wedgedStrikes },
      state: { ...s, silent: 0, wedged: n, slow: s.slow + 1, unreachableSince: 0 } });
  }
  // backend unknown (no fresh-process probe for this row, or an inconclusive answer): slow, and the wedged chain breaks —
  // UNLESS the listing is the SAME hung probe as before (`held`: «hung (still)»): one listing hung across sweeps is no slow
  // storage, so the chain is HELD (never advanced without a backend answer, never reset to 0/0 — B-5ce7)
  return out('slow', `the listing took over ${secs(P.listMs)} s; no backend answer to compare${still ? ' (the same listing, still hung — the chain is held)' : ''}`, {
    blockMs: P.slowBlockMs, words: { key: 'slow', vars: { s: secs(P.listMs) } }, ...(still ? { strikes: { n: s.wedged, N: P.wedgedStrikes } } : {}),
    state: { ...s, silent: 0, wedged: still ? s.wedged : 0, slow: s.slow + 1, unreachableSince: 0 } });
}

const fmt = (x) => (!x || x.state === 'skipped') ? 'skipped' : x.state === 'hung' ? (x.held ? 'hung (still)' : 'hung') : `${Math.round(x.ms || 0)}ms${x.state === 'error' ? ' error' : ''}`;
/** THE journal line of a strike / teardown: `[mounts] <name> <verdict>: attr … · list … · backend … · cpu +… · strike n/N`. */
function verdictLine(name, v, w) {
  const b = !w.backend || w.backend.state === 'skipped' ? 'skipped' : w.backend.state === 'hung' ? 'silent' : fmt(w.backend);
  const cpu = w.cpuTicks == null ? '?' : `+${w.cpuTicks}`;
  const tail = v.teardown ? ` — TEARDOWN: ${v.reason}` : v.verdict === 'limited' || v.verdict === 'paced' ? ` — ${v.reason}` : '';
  return `[mounts] ${name} ${v.verdict}: attr ${fmt(w.attr)} · list ${fmt(w.list)} · backend ${b} · cpu ${cpu} · strike ${v.strikes.n}/${v.strikes.N}${tail}`;
}

module.exports = { DEFAULTS, probeCell, cellProblems, WORDS, wordsFor, clockOf, livenessStep, verdictLine, STATES, PARK_RETRY, parkWaitMs, LIMITED, pacerWitness, limitedNow, PACED, pacedWitness, pacedNow };
