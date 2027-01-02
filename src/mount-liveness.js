// src/mount-liveness.js — THE verdict table of the mount health sweep (lane mount-liveness, 2026-10-09; the owner's
// OneDrive was torn down 37× in 7 days because ONE `ls` of its root took over 6 s while its daemon waited on Microsoft).
// PURE: imports nothing. src/mounts.js `_healthSweep` only GATHERS witnesses (children with timeouts, /proc reads) and
// applies the verdict this file returns — there is no second decision site. Two questions, never one:
//   LIVENESS  — does the mount's own process answer?  `attr` = `ls -d <mp>`, a root GETATTR rclone serves from its VFS
//               root node without a backend call (measured, rclone 1.69.3, read the same at 1.76.1, over a SIGSTOPped webdav backend: 3–4 ms while
//               `ls` hung; the daemon SIGSTOPped ⇒ hung). Only its silence is the deadlock signature.
//   READINESS — does the storage answer?  `list` = `ls <mp>` (a cold listing is a backend round trip by construction),
//               `backend` = a fresh-process `rclone lsf` run only when the listing hung.
// Verdicts: alive · slow (listing over listMs, the process answers — NEVER a teardown) · wedged (the listing hung
// wedgedStrikes sweeps in a row while the backend answered each time) · unreachable (listing + backend both silent —
// kept mounted, blocked, said; torn down only at unreachableCeilingMs) · dead (attr hung `strikes` sweeps in a row, no
// CPU progress) · died (the daemon is gone) · limited (B-edbe: the listing hung while the daemon's own profile shows its
// pacer waiting on the provider — a throttle, never a strike) · paced (主开发 r9278: the listing hung while the provider answered a
// fresh listing and calls wait in the daemon's OWN request rate limit — never a strike) · unanswered (主开发 r9711 / r9714: the ROOT
// CHECK hung while the daemon's own door — its control socket — answered the sweep's one ask with no call waiting in its pacer or its
// own limit: not answered is not dead — never a strike, bounded). A teardown always names its cause (`reason`) — no silent teardown.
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
 *  data): under many listings the provider throttles; rclone obeys (its pacer honours a Retry-After uncapped, at v1.76.1), says
 *  nothing at the NOTICE level, and every other listing waits on the lock of the folder whose read waits in the pacer — a daemon
 *  that is ALIVE. The witness is the daemon's own goroutine profile (/debug/pprof/goroutine?debug=1, read through its control
 *  socket), its frames matched by their FUNCTION NAMES at the pinned v1.76.1 (the same at v1.69.3), never by a line number: a goroutine WAITING in the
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
/** 主开发 r9711: the probe that hung — the root's listing, OR the root check itself (its folder's attributes: the listing is then never
 *  asked) — both rules below stand on either. */
const hungOf = (x) => !!(x && x.state === 'hung');
/** THE rule, in one place (the table's verdict and the sweep's back-off both ask it): «limited» stands for this sweep — the listing
 *  (or the root check) hung, BOTH frames in the profile, the episode younger than its bound. PURE. */
function limitedNow(state, w) {
  const p = w && w.pacer, now = Number.isFinite(w && w.now) ? w.now : 0, since = Number((state && state.limitedSince) || 0);
  const witnessed = !!(w && (hungOf(w.list) || hungOf(w.attr)) && p && p.waiter === true && p.sleeper === true);
  return witnessed && !(since > 0 && now - since >= LIMITED.boundMs);
}

/** 主开发 r9275 / r9278 «PACED» — the owner's OneDrive on 2.369.430 (its root check ~5 ms, a fresh listing ~2 s, the root's listing
 *  hung two sweeps in a row ⇒ wedged, torn down, parked): the wait is the daemon's OWN request rate limit (--tpslimit, its burst
 *  --tpslimit-burst), not the provider's. At v1.76.1 EVERY HTTP request of the daemon passes ONE bucket — listings, file reads and
 *  the change poll alike: fs/fshttp's (*Transport).RoundTrip calls fs/accounting's LimitTPS, which waits in the bucket of
 *  golang.org/x/time v0.16.0 ((*Limiter).Wait → WaitN → wait). The bucket gives each call its moment in order, so under a walk the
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
  const witnessed = !!(w && (hungOf(w.list) || hungOf(w.attr)) && w.backend && w.backend.state === 'ok' && p && Number.isInteger(p.waiting) && p.waiting >= 1);
  return witnessed && !(since > 0 && now - since >= LIMITED.boundMs);
}

/** 主开发 r9711 / r9714 «UNANSWERED» — the owner's OneDrive on 2.369.436: a program in the mount burst, the provider throttled, and the
 *  ROOT CHECK hung two sweeps 54 s apart — ONE `ls -d` child, still asleep in the kernel at the second sweep («hung (still)»: never a
 *  second child), made both strikes, its «cpu +0» read over the instant between two reads around a check that returned at once ⇒ torn
 *  down while the daemon lived. NOT ANSWERED IS NOT DEAD: the daemon's own DOOR (its control socket) answered the sweep's one ask (its
 *  goroutine profile) — its runtime runs and serves. No call waiting in its pacer («limited») nor in its own rate limit («paced»): what
 *  the folder waits on is NOT in that profile — debug=1 carries no goroutine's wait reason, a call reading its answer's body stands
 *  under no transport frame of rclone's, a backend that does not speak HTTP (sftp) under none at all — so «nothing waits» is never
 *  claimed from it: the patience is BOUNDED (主开发 r9714 (3): «where you cannot witness it truly, keep your 15 minutes»), `boundMs`
 *  from the first of CONSECUTIVE such sweeps, inside the episode's one clock (`limitedSince`, LIMITED.boundMs). WHY 15 min: by the
 *  hub's own argv for a cloud mount (src/mount-argv.js: --contimeout 15s, --timeout 60s, --low-level-retries 10) ONE call of the
 *  daemon waits at most 10 × 75 s = 12.5 min on a silent provider (the pacer's sleeps between its tries show as «limited»); a
 *  listing of many pages under one folder's lock can wait longer — the bound covers one call and is a POLICY beyond it. Past a
 *  bound, today's verdicts: the release's strike road, its CPU guard first — torn down at its second sweep past the bound. */
const UNANSWERED = Object.freeze({ boundMs: 15 * 60e3 });
/** 主开发 r9718 M3: THE PATH BLOCK HAS NO GAP — from the instant a root check is known hung (src/mounts.js sets it BEFORE asking any
 *  further witness) until a verdict says alive (it lifts it) or the mount is down (a teardown's own block replaces it): longer than the
 *  episode's whole bound, renewed at every verdict of the hung root, so a late or skipped sweep never lets the hub's readers in. */
const ROOT_HOLD = Object.freeze({ blockMs: LIMITED.boundMs + 10 * 60e3 });
/** r9711 (its read 2): two strikes of the strike road past a bound are never closer than one sweep (60 s, less a margin) — a sweep run
 *  out of turn (the fs canary's, at a stalled pool) never counts the second one sooner than the row said. */
const STRIKE_GAP_MS = 50e3;
/** Is this text a goroutine profile (debug=1: at least one «<count> @» stack)? A door that answered anything else did not answer. */
function isProfile(text) { return stacksOf(text).some((x) => x.count > 0 && x.fns.length > 0); }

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
    en: 'storage busy — its process is working and its folder took over {s} s to answer; kept connected, re-checked every minute',
    zh: '存储忙 — 其进程正在工作，文件夹超过 {s} 秒没有回应；保持连接，每分钟复查',
    ja: 'ストレージが処理中 — プロセスは動作中で、フォルダーの応答に {s} 秒以上かかりました。接続を維持し、毎分再確認します',
  },
  // B-edbe «limited» (主開发 r7276 (4)): said ONCE an episode (the row keeps it while it lasts, cleared at the first alive verdict);
  // no For-you item — there is nothing for the person to do
  limited: {
    // 主开发 r7823 (a): the two frames stand when the provider LIMITS requests and also when it or the network FAILS them fast (the
    // pacer sleeps longer after errors too): the words say what is known — the provider slows or refuses, the mount waits — and
    // promise no recovery
    en: 'storage waiting on its provider — the provider is slowing down or refusing its requests, so it does not answer for now (this follows many folders listed in a short time, or the provider or the network failing); kept connected',
    zh: '存储在等待服务商 — 服务商正在放慢或拒绝它的请求，所以它暂时没有回应（短时间内列出大量文件夹之后，或服务商、网络出错时会这样）；保持连接',
    ja: 'ストレージがプロバイダーを待っています — プロバイダーがリクエストを遅らせているか拒否しているため、いまは応答していません（短時間に多くのフォルダーを一覧した後、またはプロバイダーやネットワークの障害時に起こります）。接続は維持しています',
  },
  // 主开发 r9278 (3) «paced»: the row says it (no card, no notice): slow because its requests are paced at {r} a second (the daemon's
  // own option, read through its control socket) and {m} are waiting (the profile); it goes on by itself. `pacedQueue`: the
  // option not read — the rate is never typed
  paced: {
    en: 'storage slow because its requests to the provider are paced at {r} a second, with {m} waiting their turn; kept connected',
    zh: '存储较慢：它对服务商的请求限速为每秒 {r} 个，有 {m} 个在排队等候；保持连接',
    ja: 'ストレージが遅いのは、プロバイダーへのリクエストが毎秒 {r} 件に制限され、{m} 件が順番を待っているためです。接続は維持しています',
  },
  pacedQueue: {
    en: 'storage slow because its requests to the provider are paced, with {m} waiting their turn; kept connected',
    zh: '存储较慢：它对服务商的请求受到限速，有 {m} 个在排队等候；保持连接',
    ja: 'ストレージが遅いのは、プロバイダーへのリクエストの速度が制限され、{m} 件が順番を待っているためです。接続は維持しています',
  },
  // 主开发 r9711 / r9714 / r9718 (M5–M8): the ROOT CHECK hung while the daemon's own door answered. «limited» and «paced» there say their
  // one sentence (above). «unanswered» — {min}: the ONE deadline the code acts on (to its bound, then the strike road's sweeps); its
  // «Next» form under a minute («within a minute»: a sweep out of turn never makes it sooner); its door (Disconnect, then Connect: both on a mounted row,
  // both working while the path is blocked) offered WITH what it does to the bare folder (M8). «unreachableRoot» the same for silence.
  // A teardown past a bound names its cause and its minutes (M7): «waitedOut» (its process ran), «waitedProvider» (it waited on its provider)
  unanswered: {
    en: 'storage not answering — its process runs but its folder does not; kept connected, restarted in {min} min if still so. To restart now: stop programs working in it, then Disconnect and Connect (what they write meanwhile stays on this machine, moved aside at the next connect)',
    zh: '存储无响应 — 其进程仍在运行，但文件夹没有回应；保持连接，若仍如此将在 {min} 分钟后重启。如需立即重启：先停止在其中工作的程序，再点“断开”和“连接”（其间写入的内容会留在 Hub 所在设备上，并在下次连接时被移到一旁）',
    ja: 'ストレージが応答しません — プロセスは動作していますが、フォルダーが応答しません。接続を維持し、このままなら {min} 分後に再起動します。今すぐ再起動するには、そこで作業中のプログラムを止めてから「切断」と「接続」を押してください（その間に書き込まれたものはこのマシンに残り、次の接続時に別の場所へ移されます）',
  },
  unansweredNext: {
    en: 'storage not answering — its process runs but its folder does not; kept connected, restarted within a minute if still so. To restart now: stop programs working in it, then Disconnect and Connect (what they write meanwhile stays on this machine, moved aside at the next connect)',
    zh: '存储无响应 — 其进程仍在运行，但文件夹没有回应；保持连接，若仍如此将在一分钟内重启。如需立即重启：先停止在其中工作的程序，再点“断开”和“连接”（其间写入的内容会留在 Hub 所在设备上，并在下次连接时被移到一旁）',
    ja: 'ストレージが応答しません — プロセスは動作していますが、フォルダーが応答しません。接続を維持し、このままなら1分以内に再起動します。今すぐ再起動するには、そこで作業中のプログラムを止めてから「切断」と「接続」を押してください（その間に書き込まれたものはこのマシンに残り、次の接続時に別の場所へ移されます）',
  },
  unreachableRoot: {
    en: 'storage unreachable — its folder and a fresh check both got no answer; kept connected, re-checked every minute, disconnected in {min} min if neither answers',
    zh: '存储无法访问 — 文件夹和一次全新检查都没有回应；保持连接，每分钟复查，若仍无回应将在 {min} 分钟后断开',
    ja: 'ストレージに到達できません — フォルダーも新しい確認も応答がありません。接続を維持して毎分再確認し、応答がないままなら {min} 分後に切断します',
  },
  unreachableRootNext: {
    en: 'storage unreachable — its folder and a fresh check both got no answer; kept connected, disconnected within a minute if neither answers',
    zh: '存储无法访问 — 文件夹和一次全新检查都没有回应；保持连接，若仍无回应将在一分钟内断开',
    ja: 'ストレージに到達できません — フォルダーも新しい確認も応答がありません。接続を維持し、応答がないままなら1分以内に切断します',
  },
  // 主开发 r9714 (8) (its read 2): a remount HELD because a process this hub ended at the mount point has not ended yet — said on the row
  // (never a silent «will retry»), the code's own act named, no promise beyond it
  heldAfter: {   // r9782 (c): the wait said beside a teardown's cause
    en: 'the retry waits: the process it ran on has not ended yet; it is connected again at the first check after that process ends',
    zh: '重试在等待：它原来运行的进程尚未结束；该进程结束后的第一次检查时会重新连接',
    ja: '再試行は待機中です：実行していたプロセスがまだ終了していません。そのプロセスが終了した後の最初の確認で再接続します',
  },
  remountHeld: {
    en: 'storage disconnected — the process it ran on has not ended yet; it is connected again at the first check after that process ends',
    zh: '存储已断开 — 它原来运行的进程尚未结束；该进程结束后的第一次检查时会重新连接',
    ja: 'ストレージは切断されています — 実行していたプロセスがまだ終了していません。そのプロセスが終了した後の最初の確認で再接続します',
  },
  waitedOut: {
    en: 'storage stopped answering — its folder did not answer for {min} min while its process ran; disconnected to protect the server; will retry',
    zh: '存储停止响应 — 其进程仍在运行，但文件夹 {min} 分钟没有回应；为保护服务器已断开，将自动重试',
    ja: 'ストレージが応答を停止 — プロセスは動作していましたが、フォルダーが {min} 分間応答しませんでした。サーバー保護のため切断しました。再試行します',
  },
  waitedProvider: {
    en: 'storage stopped answering — its folder did not answer for {min} min while it waited on its provider; disconnected to protect the server; will retry',
    zh: '存储停止响应 — 它在等待服务商时，文件夹 {min} 分钟没有回应；为保护服务器已断开，将自动重试',
    ja: 'ストレージが応答を停止 — プロバイダーを待つ間、フォルダーが {min} 分間応答しませんでした。サーバー保護のため切断しました。再試行します',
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
    zh: '存储卡住 — 服务商有回应，但列目录连续 {N} 次挂起；已断开且不再自动重连（重连后通常会再次挂起）— 点“连接”（或“待你处理”里的“重新连接”）再试',
    ja: 'ストレージが停止状態 — プロバイダーは応答するのに一覧が {N} 回続けて止まりました。切断したまま自動では再接続しません（再接続すると通常また止まります）— 「接続」（または「あなたへ」の「再接続」）で再試行できます',
  },
  // B-edbe: a PARKED mount is tried again by itself — its row names the next try ({at}: a time, worded in the reader's own clock
  // and language by wordsFor) and the try's number; a try in flight says so (its folder stays closed until the sweep says alive)
  parked: {
    en: 'storage stuck — its listing hung {N} times in a row while the provider answered; disconnected, trying again by itself at {at} (try {n}) — Connect it to try now',
    zh: '存储卡住 — 服务商有回应，但列目录连续 {N} 次挂起；已断开，将在 {at} 自动重试（第 {n} 次）— 点“连接”可立即重试',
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
/** 主开发 r9782 (c): the causes a held remount is said beside — a teardown's own sentences. */
const HELD_CAUSES = Object.freeze(['dead', 'gone', 'waitedOut', 'waitedProvider', 'wedgedRetry', 'parked']);
function wordsFor(key, lang, vars, { clock = null } = {}) {
  // r9782 (c): «remountHeld» carrying its teardown's cause (`vars.cause`): the cause's own sentence first, the wait beside it
  if (key === 'remountHeld' && vars && HELD_CAUSES.includes(vars.cause)) return `${wordsFor(vars.cause, lang, vars, { clock })} — ${wordsFor('heldAfter', lang, {}, { clock })}`;
  const w = WORDS[key];
  if (!w) return '';
  const s = w[lang] || w.en;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] != null ? (k === 'at' ? (typeof clock === 'function' && Number(vars[k]) > 0 ? clock(Number(vars[k])) : clockOf(vars[k], lang)) : String(vars[k])) : ''));
}

const STATES = Object.freeze(['ok', 'error', 'hung', 'skipped']);
const answered = (b) => b === 'ok' || b === 'error';   // an auth error is an ANSWER: the vendor is reachable
const EMPTY = Object.freeze({ silent: 0, wedged: 0, slow: 0, unreachableSince: 0, limitedSince: 0, unansweredSince: 0, rootSince: 0, rootWaited: 0, strikeAt: 0, strikeDoor: 0, strikeList: 0 });

/** A state after a while in which nobody looked, from `since` to `now` (the hub's own data drive was away, 主开发 r18809): the clocks of its episodes did not run meanwhile (one that a
 *  start's first check set in between begins now), its counts stand */
const notCounted = (s, since, now) => { const o = { ...s }; for (const k of ['unreachableSince', 'limitedSince', 'unansweredSince', 'rootSince', 'strikeAt']) if (o[k] > 0) o[k] = o[k] > since ? now : o[k] + (now - since); return o; };

/**
 * One sweep's verdict for one mount.
 *   state     — the previous step's `state` (or undefined): { silent, wedged, slow, unreachableSince, limitedSince }
 *   w         — witnesses: { daemonAlive, attr: {state, ms}, list: {state, ms}, backend: {state, ms}, cpuTicks (Δ|null), now,
 *               pacer: {waiter, sleeper} | null (B-edbe: the daemon's profile, read only when the listing hung),
 *               paced: {waiting, rate} | null (主开发 r9278: the calls waiting in its own rate limit, its rate read through its socket),
 *               door: 'answered' | 'silent' | null (主开发 r9711: a HUNG ROOT CHECK's one ask of the daemon's control socket — its profile
 *               answered, not answered in its bound or no profile, or no door at all), cpuWindowMs (r9714 (4): a HELD root check's
 *               CPU is read over the whole interval since the last sweep's read — its length; absent: the probes' own window) }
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
  // 主开发 r9714 (4): the guard's bar is a RATE — its ticks over the root check's own bound — so a HELD check's whole interval
  // (`cpuWindowMs`, longer than that bound) needs as many more ticks; the probes' own window keeps the bar as it was
  const progress = w && w.cpuTicks != null && w.cpuTicks >= (Number.isFinite(w.progressTicks) ? w.progressTicks : P.progressTicks) * Math.max(1, (Number(w.cpuWindowMs) || 0) / P.attrMs);
  const still = !!(w && w.list && w.list.state === 'hung' && w.list.held);   // B-5ce7: the listing hung SINCE an earlier sweep («hung (still)»)
  const out = (verdict, reason, o) => {
    const r = { verdict, reason, teardown: false, park: false, blockMs: 0, unblock: false, strikes: { n: 0, N: 0 }, ...o };
    // r9711 (its read's S2): «unanswered»'s own quiet clock runs only across CONSECUTIVE sweeps of the root road's patience (and its strike
    // past the bound) — any other verdict ends it, so a quiet stretch never counts minutes the root check answered or calls waited
    if (r.state && r.state.unansweredSince && verdict !== 'unanswered' && !r.keepQuiet) r.state = { ...r.state, unansweredSince: 0 };
    // r9718: the run of hung root checks ends at the first verdict whose root check answered
    if (r.state && attr !== 'hung' && (r.state.rootSince || r.state.rootWaited)) r.state = { ...r.state, rootSince: 0, rootWaited: 0 };
    delete r.keepQuiet;
    return r;
  };

  if (w && w.daemonAlive === false) {
    return out('died', 'the mount daemon is gone', { teardown: true, words: { key: 'died', vars: {} }, state: { ...EMPTY } });
  }
  if (attr === 'hung') {
    const held = !!(w && w.attr && w.attr.held);   // r9711 (5): the SAME check as an earlier sweep's, still asleep in the kernel — ONE check
    const still = held ? ' (the same check, still hung)' : '';
    // 主开发 r9718 M2: NO VERDICT AT A HUNG ROOT CHECK IS WITHOUT A CLOCK — the episode's ONE clock (`limitedSince`, LIMITED.boundMs) runs
    // for every verdict of this branch (busy and a first silent strike too); `rootSince` / `rootWaited`: the run of hung root checks (its
    // start: the teardown's minutes; whether calls waited on the provider in it: the teardown's cause, M7). M3: every verdict that keeps
    // the mount blocks its path for ROOT_HOLD.blockMs — a block a late or skipped sweep never outruns, lifted by the alive verdict
    const M = 60e3, episode = s.limitedSince || now, rootSince = s.rootSince || now, pastEpisode = now - episode >= LIMITED.boundMs;
    const hold = ROOT_HOLD.blockMs;
    const run = (waited) => ({ limitedSince: episode, rootSince, rootWaited: waited || s.rootWaited ? 1 : 0 });
    // 主开发 r9711 / r9714: THE DOOR ANSWERED the sweep's ONE ask (the daemon's profile over its control socket): its runtime runs and
    // serves — NOT ANSWERED IS NOT DEAD; the door's witness comes FIRST (r9718 M2: CPU never outranks it). Its pacer waiting ⇒ «limited»;
    // calls in its own rate limit with the provider answering ⇒ «paced»; else, by the fresh ask's outcome (M1): silence ⇒ «unreachable»,
    // an answer, a refusal or nothing proved ⇒ «unanswered» — never dead, never unbounded. Past a bound: TODAY's VERDICTS, the release's
    // strike road (no CPU patience past it, M2) — torn down at its second sweep past the bound, its cause named (M7)
    if (w && w.door === 'answered') {
      const quiet = s.unansweredSince || now;
      // S (r9718): absence is claimed only from a WHOLE profile — a cut one keeps the longer clock (the episode's), never the quiet one
      const pastQuiet = !w.cut && now - quiet >= UNANSWERED.boundMs;
      // M6: the row's minutes are the ONE deadline the code acts on — to the bound, then the strike road's sweeps (the teardown at its last)
      const left = (at) => Math.max(1, Math.ceil((at - now) / M)) + (P.strikes - 1);
      const lim = limitedNow(s, w), pac = !lim && pacedNow(s, w);   // the ONE rule each (their own place), read once
      if (lim) {
        return out('limited', `limited by its provider: the root check hung${still} while the daemon's door answered and its pacer waits on the provider (a call in its begin-call, its sleeper asleep) — no strike counted`, {
          blockMs: hold, words: { key: 'limited', vars: {} }, strikes: { n: 0, N: P.strikes },
          state: { ...s, silent: 0, wedged: 0, slow: s.slow + 1, unreachableSince: s.unreachableSince || now, ...run(true) } });
      }
      if (pac) {
        const m = w.paced.waiting, r = Number.isFinite(w.paced.rate) && w.paced.rate > 0 ? w.paced.rate : null;
        return out('paced', `paced by its own request limit: the root check hung${still} while ${m} call${m === 1 ? '' : 's'} wait in the daemon's rate limit (${r ? `${r} a second` : 'its rate not read'}), the provider answered a fresh listing — no strike counted`, {
          blockMs: hold, words: r ? { key: 'paced', vars: { r, m } } : { key: 'pacedQueue', vars: { m } }, strikes: { n: 0, N: P.strikes },
          state: { ...s, silent: 0, wedged: 0, slow: s.slow + 1, unreachableSince: 0, ...run() } });   // its own limit: no wait on the provider witnessed
      }
      // M1: only SILENCE is «unreachable» — its own ceiling judged FIRST (its read 2: the ceiling and the episode's bound fall on one
      // sweep when both clocks start together; the provider's silence is the cause said, never «its process ran»)
      const since = s.unreachableSince || now, ceilingAt = since + P.unreachableCeilingMs;
      if (backend === 'hung' && now >= ceilingAt) {
        return out('unreachable', `the storage gave no answer for ${mins(now - since)} min (the root check and a fresh check both silent; the daemon's door answered)`, {
          teardown: true, blockMs: 90000, words: { key: 'gone', vars: { min: mins(now - since) } }, state: { ...EMPTY } });
      }
      if (!pastEpisode && !pastQuiet) {
        if (backend === 'hung') {
          const boundAt = episode + LIMITED.boundMs, min = ceilingAt <= boundAt ? Math.max(1, Math.ceil((ceilingAt - now) / M)) : left(boundAt);
          return out('unreachable', `the root check hung${still} and a fresh check got no answer; the daemon's own door answers`, {
            blockMs: hold, words: min <= 1 ? { key: 'unreachableRootNext', vars: {} } : { key: 'unreachableRoot', vars: { min } }, strikes: { n: 0, N: P.strikes },
            state: { ...s, silent: 0, wedged: 0, slow: s.slow + 1, unreachableSince: since, ...run() } });
        }
        // M1: answered, refused, or nothing proved (the fresh ask throttled, inconclusive, its starter silent): all on «unanswered»'s clock
        const min = left(w.cut ? episode + LIMITED.boundMs : Math.min(episode + LIMITED.boundMs, quiet + UNANSWERED.boundMs));
        return out('unanswered', `not answered, not dead: the root check hung${still} while the daemon's own door answered with no call waiting in its pacer or its own limit${w.cut ? ' (its profile cut: absence not claimed)' : ''}; the fresh check ${backend === 'ok' ? 'answered' : backend === 'error' ? 'was refused' : 'proved nothing'} — no strike counted (restarted in ${min} min if it still does not answer)`, {
          blockMs: hold, words: { key: 'unanswered', vars: { min } }, strikes: { n: 0, N: P.strikes },
          state: { ...s, silent: 0, wedged: 0, slow: s.slow + 1, unreachableSince: answered(backend) ? 0 : s.unreachableSince, unansweredSince: quiet, ...run() } });
      }
      // PAST A BOUND: today's verdicts — the strike road; the door's answer is no witness of silence, so each strike stands on the bound:
      // never a teardown at the first sweep past it (strikes ≥ 2), never at once on a clock the listing alone kept; no CPU patience (M2);
      // its read 2: two strikes never closer than one sweep (STRIKE_GAP_MS — an extra sweep, the fs canary's, never counts one sooner)
      // r9782 (a): past the EPISODE's bound ONE chain — a listing's strike and a root check's count together (before it each road resets
      // the other's kind, as the release did), so a root and a listing hanging by turns are torn down, never promised a restart for ever
      const bound = pastEpisode ? `the episode's ${mins(LIMITED.boundMs)} min bound` : `«unanswered»'s ${mins(UNANSWERED.boundMs)} min bound`;
      // its read: two strikes of the chain never closer than one sweep, whichever road struck last (`strikeAt`, the listing's too past the bound)
      // r9865 (a): a listing's strike counts here only when it was itself made past the bound (`strikeList`) — one made before it never
      // joins the chain, so the first sweep past the bound is never a second strike
      const prevN = pastEpisode && s.strikeList === 1 ? Math.max(s.silent, s.wedged) : s.silent;
      const soon = prevN >= 1 && now - (s.strikeAt || 0) < STRIKE_GAP_MS, n = soon ? prevN : prevN + 1;
      // r9782 MUST TWO (M5, M7; its read): the provider's SILENCE is the cause when the state COUNTED it (`unreachableSince`) and this
      // check is still silent — «gone», that silence's own minutes; otherwise the cause the run showed. The strike says THIS sweep's
      // witness ((b)): a silent check ⇒ the unreachable road's sentence, and the teardown after it says «gone» while the silence holds
      const from = Math.min(episode, rootSince), counted = backend === 'hung' && s.unreachableSince > 0;
      if (n >= P.strikes && !soon) {
        // M7: the cause the witnesses showed — the provider's silence the state counted («gone», its own minutes), calls waiting on its
        // provider in the run («waitedProvider»), else its process ran («waitedOut»); the run's minutes from the episode's first sweep
        const min = Math.max(1, mins(now - from)), quiet = counted ? Math.max(1, mins(now - s.unreachableSince)) : 0;
        const why = !counted && s.rootWaited ? ' and calls waited on its provider' : '';
        const tail = backend !== 'hung' ? '' : counted ? `; the fresh checks silent ${quiet} min` : '; its last fresh check got no answer';
        return out('dead', `the root check hung while the daemon's own door answered${why} — the folder not answering ${min} min${tail}, past ${bound}, ${n} sweeps past it`, {
          teardown: true, blockMs: 90000, words: counted ? { key: 'gone', vars: { min: quiet } } : { key: s.rootWaited ? 'waitedProvider' : 'waitedOut', vars: { min } }, strikes: { n, N: P.strikes }, state: { ...EMPTY } });
      }
      return out('dead', `the root check hung${still} past ${bound} while the daemon's own door answered (strike ${n} of ${P.strikes})`, {
        blockMs: hold, words: { key: backend === 'hung' ? 'unreachableRootNext' : 'unansweredNext', vars: {} }, strikes: { n, N: P.strikes }, keepQuiet: true,
        state: { ...s, silent: n, wedged: 0, strikeDoor: 1, strikeAt: soon ? s.strikeAt : now, unreachableSince: backend === 'hung' ? (s.unreachableSince || now) : answered(backend) ? 0 : s.unreachableSince, ...run() } });
    }
    // the door SILENT in its bound, or no profile (r9711 (3): «dead» as today — its silence is this sweep's own witness, so a HELD check's
    // second strike stands on it) — or NO DOOR: a row with no control socket at all (CephFS's kernel mount), or an rclone daemon whose
    // socket is absent or refused (`none`). 主开发 r9714 (4): no second witness exists there, so TODAY's COUNT is kept on purpose — the held
    // check counts its second strike one sweep later, the release's own verdict — a hung kernel mount must still come down: a LIMIT, named.
    // r9718 M2: CPU progress buys patience only INSIDE the episode's clock, its bar a rate over its window (`cpuWindowMs`)
    const door = w && w.door === 'silent' ? '; its control socket did not answer either' : w && w.door === 'none' ? '; it has no control socket to ask' : '';
    if (progress && !pastEpisode) {   // the 10-04 guard as a witness: a process burning CPU is working, never dead — on the clock
      return out('slow', `the root check hung but the daemon made +${w.cpuTicks} CPU ticks${door}`, {
        blockMs: hold, words: { key: 'busy', vars: { s: secs(P.attrMs) } }, strikes: { n: 0, N: P.strikes },
        state: { ...s, silent: 0, wedged: 0, slow: s.slow + 1, ...run() } });
    }
    const n = s.silent + 1;
    if (n >= P.strikes) {
      return out('dead', `the mount's own process did not answer a root check ${n} sweeps in a row (no CPU progress)${door}`, {
        teardown: true, blockMs: 90000, words: { key: 'dead', vars: { N: n } }, strikes: { n, N: P.strikes }, state: { ...EMPTY } });
    }
    return out('dead', `the mount's own process did not answer a root check (strike ${n} of ${P.strikes})${door}`, {
      blockMs: hold, words: { key: 'silent', vars: { n, N: P.strikes } }, strikes: { n, N: P.strikes },
      state: { ...s, silent: n, wedged: 0, strikeDoor: 0, ...run() } });
  }
  // the process answers its root check (ok, or an error the kernel returned — responsive either way)
  if (list !== 'hung') {
    return out('alive', 'the root check and the listing answered', { unblock: s.silent + s.wedged + s.slow > 0 || s.unreachableSince > 0 || s.rootSince > 0, state: { ...EMPTY } });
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
    // r9782 (a): past the episode's bound ONE chain — a root check's strike counts with the listing's; such a teardown names the folder's
    // cause (never «its listing hung N times in a row», one of them was the root check)
    // its read: only a strike of the DOOR-ANSWERED root road joins the chain (`strikeDoor` — a silent door's strike is the release's own),
    // and past the bound two strikes of the chain are never closer than one sweep (STRIKE_GAP_MS, `strikeAt`)
    const pastB = s.limitedSince > 0 && now - s.limitedSince >= LIMITED.boundMs;
    const chain = pastB && s.strikeDoor === 1 && Math.max(s.silent, s.wedged) > 0;   // a door-answered root strike stands in this run's chain
    const base = chain ? Math.max(s.wedged, s.silent) : s.wedged, heldC = pastB && base >= 1 && now - (s.strikeAt || 0) < STRIKE_GAP_MS;
    const n = heldC ? base : base + 1;
    if (!heldC && n >= P.wedgedStrikes && chain) {
      const min = Math.max(1, mins(now - (s.rootSince ? Math.min(s.limitedSince, s.rootSince) : s.limitedSince)));
      return out('dead', `the listing hung while the provider answered, after the root check hung, past the episode's ${mins(LIMITED.boundMs)} min bound — the folder not answering ${min} min, ${n} sweeps past it`, {
        teardown: true, blockMs: 90000, words: { key: s.rootWaited ? 'waitedProvider' : 'waitedOut', vars: { min } }, strikes: { n, N: P.wedgedStrikes }, state: { ...EMPTY } });
    }
    if (!heldC && n >= P.wedgedStrikes) {
      return out('wedged', `the listing hung ${n} sweeps in a row while the backend answered each time — the daemon is not serving what the vendor serves`, {
        // PARKED only when the provider answered with its listing (`ok`): a refusal (`error` — a dead token) is no wedge a
        // person can lift by reconnecting; the reconnect meets the refusal and says its re-authorize words
        teardown: true, park: backend === 'ok', blockMs: 90000, words: { key: backend === 'ok' ? 'wedged' : 'wedgedRetry', vars: { N: n } }, strikes: { n, N: P.wedgedStrikes }, state: { ...EMPTY } });
    }
    return out('slow', `the listing took over ${secs(P.listMs)} s; the backend answered (strike ${n} of ${P.wedgedStrikes})`, {
      blockMs: P.slowBlockMs, words: { key: 'slow', vars: { s: secs(P.listMs) } }, strikes: { n, N: P.wedgedStrikes },
      state: { ...s, silent: 0, wedged: n, slow: s.slow + 1, unreachableSince: 0, strikeList: pastB ? 1 : 0, ...(pastB ? { strikeAt: heldC ? s.strikeAt : now } : {}) } });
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
  const tail = v.teardown ? ` — TEARDOWN: ${v.reason}` : v.verdict === 'limited' || v.verdict === 'paced' || v.verdict === 'unanswered' ? ` — ${v.reason}` : '';
  return `[mounts] ${name} ${v.verdict}: attr ${fmt(w.attr)} · list ${fmt(w.list)} · backend ${b} · cpu ${cpu} · strike ${v.strikes.n}/${v.strikes.N}${tail}`;
}

module.exports = { DEFAULTS, probeCell, cellProblems, WORDS, wordsFor, clockOf, livenessStep, notCounted, verdictLine, STATES, PARK_RETRY, parkWaitMs, LIMITED, pacerWitness, limitedNow, PACED, pacedWitness, pacedNow, UNANSWERED, ROOT_HOLD, STRIKE_GAP_MS, HELD_CAUSES, isProfile };
