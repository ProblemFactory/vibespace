const i18nKey = (k) => k;   // marks a dictionary key (the i18n check reads it) — the B-f276 remainder's held-stop notice
/**
 * WebSocket connection handler — terminal/chat I/O, session create/attach/kill,
 * state sync, layout sync, tmux attach, permission/interrupt control.
 */

const { MessageManager } = require('./message-manager');
const { refusedByName } = require('./device-acts.js');   // row B-0577: a machine's «no» to a look nobody pressed, by its name
const { listName: LIST_OF } = require('./history-seam.js');   // 主开发 r19488: a list's name, for the asks by position
const SHORT = require('./server/short-load.js');   // 主开发 r18345: a long conversation is loaded from its newest part alone, where that part may be its list (history.openNewest, on)
const STANDS = require('./copy-stands.js');   // B-1309 step A: the copies of paired machines' files that stand still
const LC = require('./server/loop-counts.js');   // loop-day-report M5: the hour's counts — bound ONCE (a bump on a hot path is an add)
const { createMessageManager, feedLive, feedPeerCard, rebuildHistory, seedHelperView, convertWithCards, browserCardsFor, browserCardsOwed, browserCardsLate, helperCardsAsked, artifactDeriveOpts } = require('./normalizers');
const { chipAsksOf } = require('./helper-ask.js'); // PURE (lane S1): the pending asks, per harness — the ONE function the chip and the wait watch read
const { createWsHeartbeat, measurePageLife } = require('./server/ws-heartbeat');
const { readOffLoop, ATTACH_ACK_MS } = require('./attach-read'); // lane resume-all-paced L3: every attach reads a codex history off the loop, acked while it waits
const BULK = require('./bulk-read');   // B-cd4b: the bulk mark's ONE place (isBulk / replied at the doors / personAct)
const LOAD_LINE = require('./server/load-line.js');   // r6974 THE LOAD LINE: at most two conversations hub-wide between «history read asked» and «rebuild settled»
const SHOWN = require('./shown-clock.js');   // C2 of stage C: the shown clock (which page sockets show a conversation; when the last showing ENDED)
const { addressableId } = require('./claude-lock-capture');   // the id a live session may be addressed by (a pending fork's borrowed id is nobody's)
const { pickCodexThreadCandidate, normalizeComparablePath } = require('./codex-thread-pick.js');
const { findCodexSessionJsonlPath, extractCodexThreadMeta } = require('./adapters/codex');
const { cwdToProjectDir, findSessionJsonlPath } = require('./session-store');
const { get: harnessOf, list: harnessList } = require('./harnesses'); // S3: store.warmTranscript per harness (claude parse-cache warm / codex thread/read fallback)
const { capsOf } = require('./backend-caps');
const ConversationOps = require('./server/conversation-ops.js'); // design q-046: the conversations' server-side ops (the ws case and the automation door share them)      // inputModes.queueVerbs / review / renameWriteback gates (never a backend-id branch)
const { activityCode, noteTurnFlight, reconciledSay, reconcileAttachStreaming } = require('./turn-state'); // §2.5: ONE attach-time streaming decision, shared with the live consumer
const TF = require('./server/turn-facts.js');   // PURE: does a turn run there, or may one (not known is not at rest)
const { pidsMatchingCmdline, procCmdline, shortNameOf } = require('./cli-identity'); // THE process reader: the kill path's `pgrep -f` without the fork, of the dtach processes alone (B-6bb9); a pid's own argv (B-318f: the scan takes only a dtach of the socket)
const PI = require('./proc-identity'); // the ssh kill compares the meta's recorded birth (vs_same_proc, B-5ee1)
const { shrinkVerdict, windowIds, layerGate } = require('./lib/desktop-record.js'); // PURE (userW inc-mun7qjmw-iksh): the layout-sync shrink belt + the layer gate (design q-039 P1)
const { staleVerdict, keepIdentities } = require('./lib/desktop-record.js'); // PURE (lane layout-stale-record-sync): a record never goes backwards; a write never forgets who a window is
const { keepNames } = require('./lib/desktop-record.js'); // PURE (lane layout-stopped-window): a window that replaced a named one takes its name — never written nameless
const { refusalKey, refusalStorm, stormEnd, stormSweep, STORM_MS } = require('./lib/desktop-record.js'); // PURE (userW inc-mw1ogdno-5jny): a refusal is said once — the server never answers a storm
const { refusalsStanding } = require('./lib/desktop-record.js'); // PURE (lane phone-resume-keeps-layout r4 N4): the refused newcomers a desktop's record still remembers
const { noteDupsLeft, chainsAgree, sessionOf } = require('./lib/desktop-record.js'); // PURE (r3, inc-mw1ogdno-5jny): the dedup trace (who is looking outlives the socket); a write never makes a record's chains disagree
const whyNot = () => (require('./server/data-drive.js').isSilent() ? { drive: 'silent' } : {});   // row B-574d (c): a choice that is not on the disk because the drive says nothing: the page's one sentence for it
const { endedBelt } = require('./server/queue-putback.js');   // …of a run that has ended (row B-b79a)
const { beltValue: putbackBelt } = require('./queue-putback.js'); // PURE (lane stop-refills-composer): the server belt of a Stop put-back — a draft set that never saw it keeps it in front

/** The sentence a harness-level verb refusal carries. Every branch says what
 *  happens to the message ANYWAY — a refusal that only says "no" leaves the
 *  user wondering whether their message is lost (the no-silent-failures rule
 *  applies to the WORDING too). English here like every other server notice;
 *  the client renders the sentence as it arrives. */
function queueVerbRefusal(op, label) {
  switch (op) {
    case 'steer':
    case 'steer-all':
      return `${label} cannot steer: a message sent during a turn runs after it. You can remove it instead.`;
    case 'reorder':
      return `${label} cannot reorder its queue — queued messages run in the order they were sent.`;
    case 'edit':
      return `${label} cannot edit a queued message — remove it and send a new one.`;
    case 'run-now':
      return `${label} cannot start a queued message early — it runs when the current turn ends.`;
    case 'run-all':
      return `${label} cannot run its queue early — the messages run when the current turn ends.`;
    default:
      return `${label} has no queue action "${op}".`;
  }
}
const crypto = require('crypto');
const fs = require('fs');
const fsp = require('fs').promises; // B-c134 cure: the device agent's pid file, read off the loop (the ctx's fs is a harness's own in tests)
const path = require('path');
const SP = require('./storage-path.js'); // lane hub-fuse-sync-guard: the witness's storage roots
const { execFile } = require('child_process');
const { createWsCreateHandler, pressedBy } = require('./ws-create');
// Remote twin of the LOCAL ambient-oat strip (B-211a AGENT_ENV_DROP): a host
// profile exporting CLAUDE_CODE_OAUTH_TOKEN silently re-bills EVERY remote
// spawn (top precedence in the CLI's credential getter) — the local spawn env
// deletes it, but `sh -lc` re-sources the host's profiles. Runs after profile
// sourcing, before the command-prefix assignments (a deliberate oat spawn's
// own `CLAUDE_CODE_OAUTH_TOKEN="$(cat …)"` prefix survives an earlier unset).
// AMBIENT_OAT_UNSET moved into buildRemoteExec (src/remote-shell.js, 2.279.0) —
// every spawn line gets it structurally instead of by five hand-edits.

// Crash-loop detector state (2.207.0): conversation id → recent create times
const crashLoopRef = {};
// Unresumable-conversation circuit breaker (2.207.1): conversation ids whose
// resume died with the CLI's "No conversation found with session ID" — the
// transcript does not exist on the target machine (a session killed before
// its first message ever flushes has NO transcript, forever). Server.js
// stamps entries at teardown; the create case refuses further resumes for
// 10 minutes with a CLEAR error instead of feeding a bootloop (real
// incident: 5 auto-recreations in 2 minutes, each dying in ~2s).
const noConvoRef = { map: new Map() };

// Unknown ws message types (the switch's `default:` case, Plugin Ph1 —
// design-harness-plugins §3.1: the switch had no default, so a typo'd or
// newer-client type was silently ignored and the sender waited forever with
// no signal anywhere). Per type per boot: the first sighting logs and later
// ones re-log at most every 10 minutes carrying the running count — a chatty
// stale client cannot flood the journal, and one line is enough to find it.
// Every occurrence is a telemetry event (Diagnostics).
const UNKNOWN_WS_TYPE_LOG_MS = 10 * 60 * 1000;
const unknownWsTypes = new Map(); // type label → { n, lastLogAt }
const clipWsType = (t) => (typeof t === 'string' ? t : String(t)).slice(0, 80);   // B-ae8c: the type a client sent, clipped (a protocol word, no person's)
function noteUnknownWsType(telemetry, type) {
  const wsType = clipWsType(type);
  const rec = unknownWsTypes.get(wsType) || { n: 0, lastLogAt: 0 };
  rec.n++;
  const now = Date.now();
  if (now - rec.lastLogAt >= UNKNOWN_WS_TYPE_LOG_MS) {
    rec.lastLogAt = now;
    console.warn(`[ws] unknown message type "${wsType}" (${rec.n}× this boot) — replied error/unknown-type`);
  }
  unknownWsTypes.set(wsType, rec);
  try { telemetry?.record({ kind: 'event', name: 'ws-unknown-type', detail: wsType }); } catch {}
  return rec;
}

// ── Server-runtime env must NEVER reach an agent session (2.227.12) ──
// A session inherits `process.env` so the CLI sees the user's PATH etc. — but
// the container's env also carries (a) OPERATIONAL vars that break the agent's
// own work and (b) the instance's SECRETS.
//   (a) real report: `NODE_ENV=production` made every `npm install` the agent
//       ran silently skip devDependencies, and `PORT=3456` (the server's own
//       listen port, set by the image) was inherited by dev servers the agent
//       started. npm_* leaks the same way when the server was started via npm.
//   (b) the helm chart injects VIBESPACE_PASSWORD (the login password!),
//       S3/CephFS/Drive/frps credentials and the telemetry token — an agent
//       could read all of them with one `env`.
// Everything the agent legitimately needs is set EXPLICITLY after this strip
// (VIBESPACE_API / _SESSION_TOKEN / _TASK_ID / remote-transport hints), so the
// allowlist only has to cover vars set elsewhere and passed through.
//
// THE RULE LIVES IN PURE src/agent-env.js (2026-09-14): the daemon is a
// SECOND HOLDER of the server env — `DeviceManager._spawnLocal` spawned it
// with `{...process.env}` and `agentd.spawnEnv()` laid the sanitized session
// env OVER `process.env`, so every daemon child inherited the cluster
// integration secrets (measured on a real claude CLI's /proc/<pid>/environ).
// One filter, two processes: this module re-exports it under the name every
// consumer already requires from here. `agentEnv()` with no argument keeps
// its `process.env` default — the PURE module never reads the process.
// B-6be2: the descriptors' account-selector names ride every call (src/harness-env.js — the job door strips
// the same list whole), so a harness registered later is stripped by the next spawn.
const { agentEnv: agentEnvPure } = require('./agent-env.js');
const { agentCredentialEnvNames } = require('./harness-env.js');
function agentEnv(base = process.env) { return agentEnvPure(base, { drop: agentCredentialEnvNames(harnessList()) }); }


function getSessionKey(session = {}) {
  const backend = session.backend || 'claude'; // fallback needed: called with API data too
  const backendSessionId = session.backendSessionId || session.sessionId || session.claudeSessionId || null;
  return backendSessionId ? `${backend}:${backendSessionId}` : '';
}

// Terminal QUERY-RESPONSE sequences xterm.js auto-emits when an app queries the
// terminal: CPR/DECXCPR (\e[n;mR), DA1/DA2 (\e[?…c / \e[>…c), DSR-ok (\e[0n),
// DECRPM (\e[?n;m$y), OSC 4/10/11/12 color reports, DCS replies (XTVERSION/
// XTGETTCAP/DECRQSS/DA3). Used by the 'input' case to arbitrate multi-client
// answers — keep in sync with TERM_QUERY_RESP_RE in src/lib/terminal.js.
const TERM_QUERY_RESP_RE = /\x1b\[\??\d+(?:;\d+){0,2}R|\x1b\[[?>][\d;]*c|\x1b\[0n|\x1b\[\?\d+;\d+\$y|\x1b\](?:4|1[0-2]);[^\x07\x1b]*(?:\x07|\x1b\\)|\x1bP[^\x1b]*\x1b\\/g;
// Is an `input` chunk a PERSON typing? (design-communication-panel §22 D2: the
// `_userInputAt` stamp decides whether the next UserPromptSubmit is a user
// turn that may carry next-turn group reports.) A chunk made only of the
// terminal's own automatic answers — query responses (TERM_QUERY_RESP_RE) and
// focus-in/out events (\e[I / \e[O, sent when the window gains/loses focus
// under DEC 1004) — is the emulator, not the owner (2026-09-23 verifier: a
// focus-in flipped a machine turn into a user turn). MOUSE REPORTS too (r2):
// the CLI turns mouse tracking on, so a wheel scroll or a click in the
// terminal sends SGR (\e[<b;x;yM / m) or X10 (\e[M + 3 bytes) reports — a
// person LOOKING, not a prompt (the same SGR shape src/lib/terminal.js strips
// while the Ctrl+G editor is open).
const TERM_FOCUS_RE = /\x1b\[[IO]/g;
const TERM_MOUSE_RE = /\x1b\[<\d+;\d+;\d+[Mm]|\x1b\[M[\s\S]{3}/g;
function isTypedInput(chunk) {
  if (typeof chunk !== 'string') return !!chunk;
  if (!chunk) return false;
  return !!chunk.replace(TERM_QUERY_RESP_RE, '').replace(TERM_MOUSE_RE, '').replace(TERM_FOCUS_RE, '');
}

// Async exec that KEEPS execFileSync's throw-on-failure contract (the remote
// spawn path's catch blocks depend on it) while never blocking the event loop
// — the 2.242.0 instance-freeze lesson applied to the create ladder (P1 of the
// lag/CS audit: four ssh round trips ran SYNC on the loop, so one wedged host
// froze the whole server for up to 20s per spawn). stdin errors are swallowed
// on the STREAM (2.241.1 rule: pipe errors arrive as stream 'error' events).
const { REMOTE_PRELUDE, nodeFinder, buildRemoteExec } = require('./remote-shell.js');
const { sweepWriters } = require('./writer-sweep.js');
const { wrapperCaps, notificationSteerOf, LEGACY_QUEUE_VERBS, QUEUE_EDIT_MAX_CHARS, QUEUE_OP_MAX_BYTES, removeWrapperFiles, removeOffLoop } = require('./server/wrapper-files.js');
// perf lane chunk D: resume BY SEQ — the attach's rung (PURE) + the entry's capability/arming state
const { armResume, lettersAgain, clientCaps, resumeFor, attachedFrameText, takenAnswerOf, sendHeld, sendHeldEnds } = require('./server/session-broadcast.js');
// E7 STEP FOUR UNIT B (主开发 r11220 (ii), src/server/old-page.js): an attach WITHOUT the word «history-at» is an OLDER page's — answered as
// any other, said ONCE a conversation a run in the journal (by its id only, bounded)
// perf r1: the slab an attach asked for (`slab:'floor'|'text'`) → the text window's opts
const { attachWindowOpts } = require('./text-window.js');
const nextTurn = () => new Promise((r) => setImmediate(r));   // the loop is everybody's in between
/** The clients-map entry's op-seq state (caps / armed / lagged) survives an
 *  entry rewrite that is not an attach (a resize, a subagent viewer's entry on
 *  the parent) — only a new attach starts it over. */
const seqStateOf = (prev) => (prev ? { caps: prev.caps || null, resumeArmed: !!prev.resumeArmed, lagged: prev.lagged || null, ...(prev.pending ? { pending: true } : {}) } : {});   // B-299b A2 r4: an attach still in its pre-verdict waits stays pending through a resize / a helper view's attach

function execFileAsync(cmd, args, { input, timeout = 20000, maxBuffer = 8 * 1024 * 1024, encoding = 'buffer', env = process.env } = {}) {
  return new Promise((resolve, reject) => {
    const cp = require('child_process').execFile(cmd, args, { timeout, maxBuffer, encoding, env },
      (err, stdout) => (err ? reject(err) : resolve(stdout)));
    cp.stdin?.on('error', () => { });
    cp.stdout?.on('error', () => { });
    if (input != null) { try { cp.stdin.end(input); } catch { } } else { try { cp.stdin.end(); } catch { } }
  });
}

// The EXPLICIT ctx contract (拆分P2): every dependency registerWsHandler and
// the extracted case handlers consume. Validated at registration — a missing
// key is a LOUD boot error naming itself, never a silent undefined at the
// bottom of a 1600-line create path. scripts/test-ws-contract.mjs pins the
// destructure below, this list, and server.js's call site to each other.
const WS_CTX_CONTRACT = [
  'activeSessions', 'WS_OPEN', 'broadcastActiveSessions', 'broadcastToSession', 'resizeSessionToMin',
  'setupSessionPty', 'reattachLocalPty', 'ptyQuietSince', 'refreshWebuiPids', 'deleteSessionMeta', 'writeSessionMeta', 'readSessionMeta', 'autoResume',
  'readLayouts', 'writeLayouts', 'getSyncStore', 'serverSetting', 'integrationEnabled', 'agentdRemote', 'dialBridge',
  'harnessSetting', 'harnessDeclares', 'harnessSpawnSettings', 'cliConfigPlanB64', 'cliConfigGate', 'ownerWriteRefusal', 'rootFactsNow', // harness settings (design-harness-settings §5/§6) + the root verdict (src/server-root.js: a worktree / temp server runs no register helper)
  'sessionCounterRef', 'createSessionMessages', 'poolChooser', 'markProofStartBind',
  'SOCKETS_DIR', 'BUFFERS_DIR', 'PTY_WRAPPER', 'CHAT_WRAPPER',
  'NODE_CMD', 'DTACH_CMD', 'CLAUDE_CMD', 'EDITOR_CMD', 'AGENT_BIN_DIR', 'PORT', 'X_ENV', 'cliCmds', 'toolsLanded', // cliCmds: the spawn-time re-resolve (B-a18e); toolsLanded: r11073
  'adapterRegistry', 'pty', 'path', 'fs', 'os', 'ensureDir', 'hosts', // execFileSync dropped (lane hub-sync-holds: a sync child nothing here called)
  'accounts', 'scheduleCtxSync', 'activeSessionsPayload',
  'USAGE_STATUSLINE_CMD', 'userStatuslineCmd', 'serverNotice', 'otelEnv', 'telemetry',
  'sendUserInput', // THE typing path (src/server/user-input.js) — the chat-input case and the For-you reply route share it
  'getDesign', // the Design window's hub (src/server/design-engine.js): design-watch / design-unwatch, a socket's close unwatches
  'browserEnvSocketPlace', 'browserEnvReads', // what every conversation's own browser is told of this hub (src/server/mounts-plugins-wiring.js): src/ws-create.js reads both at its first use
  'setCustomName', // lane peer-card-sender: rename-session writes user-state customNames (src/routes/persistence.js — the sidebar rename's store)
];

// B-299b A2 r2: the attach's task-state warm, BOUNDED — a worker queue past ATTACH_TASK_WARM_MS never holds an attach (the
// answer is then the state kept so far; the warm ends on its own and the next answer reads it). Never throws.
// The look through the whole file for the steps is none of it (主开发 r19447, `steps: 'behind'`): it goes behind the answer (src/server/steps-behind.js)
const ATTACH_TASK_WARM_MS = 10000;
async function warmTaskStateFor(session) {
  let t = null;
  try {
    const wts = harnessOf(session.backend || 'claude').store?.warmTaskState;
    if (!wts) return;
    await Promise.race([Promise.resolve().then(() => wts(session.claudeSessionId || session.backendSessionId, session.cwd, { bulk: BULK.isBulk(session), standing: session._historyLoaded === true, short: SHORT.wants(session), steps: 'behind' })).catch(() => { }), new Promise((r) => { t = setTimeout(r, ATTACH_TASK_WARM_MS); })]);   // r935: a bulk resume's first attach warms in the bulk line
  } catch { } finally { if (t) clearTimeout(t); }
}

// STAGE B (主开发 r7043 / r7047, the owner's «step four»): A WINDOW NOT ON SCREEN GETS NO TRANSCRIPT BYTE. A page that knows the caps
// word HISTORY_ON_SHOW says `shown: false` for a window it does not paint; such an attach of a conversation whose history is not
// loaded, of a harness whose store declares `ringReader` (never a harness id), is answered from the OUTPUT RING ALONE — no load line,
// no warm, no remote fetch, no transcript read — by the «not loaded» road with its own cause (`not_shown`); the history loads at the
// first SHOWN attach (the ONE load entry below, untouched). An older page sends no caps word ⇒ today's road; an older hub knows
// neither word ⇒ today's road.
const HISTORY_ON_SHOW = 'history-on-show';
const notShownAttach = (data, session) => !!(data && data.shown === false && session && session.mode === 'chat' && session._normalizer && !session._historyLoaded
  && (clientCaps(data) || []).includes(HISTORY_ON_SHOW) && require('./server/journal-head.js').ringReadable(harnessOf(session.backend || 'claude').store, session));   // B-54e3 the kept head: a session whose keep failed loads whole

// row B-422c (r1243): the time the page asks again, said as a DELAY too (`retryIn`, ms from the hub's now) — a page's clock is not
// the hub's; the page counts from its own now when the frame lands
// STAGE B (主开发 r8028, REQUIRED): a join of the conversation's rebuild in flight that runs out of its rounds (another page's rebuilds
// kept coming) never takes the rebuild still in flight as its own answer — the answer says the cause in words (the reader's «busy»
// words; the page asks again by its one re-ask decision) under no epoch (no later resume keeps what it drew), and ONE line is traced
const SETTLE_SPENT = 'rebuild_in_flight';
const settleSpent = (sid, road) => { try { console.warn(`[ws] ${sid}: ${road}: its history was still being rebuilt after 8 joins — answered «not loaded yet» (${SETTLE_SPENT}); the page asks again`); } catch { } return SETTLE_SPENT; };
const withRetryIn = (info) => (info ? { ...info, retryIn: Number(info.retryAt) ? Math.max(0, info.retryAt - Date.now()) : null } : null);
let _historyReadableOff = null, _copyMovedOff = null;   // the one listener of this process (a later registration — a test's next scene — replaces it)
// r1461 (2): the VIEW windows waiting on a history (a stopped conversation, View History — not in activeSessions): history id → the
// sockets and the view ids they asked under; told once at that history's readable, then forgotten. Bounded; a closed socket skipped
// B-0bd4 U1 follow (主开发 r7364): ONE PRESS, ONE REFUSAL IN EVERY TIMING. A Terminate press is two frames (2.369.16: the id-resolving
// one once, the acknowledged one re-sent), and the page names its press on both. A frame of a press already asked gets THAT ask — even
// after it settled — and is no asker (it says nothing); a frame with no press id (an older page) shares only an ask in flight. The
// asks by press live on the conversation, the last 8 kept. `ask` starts the one ask. → { asker, asking }
function killPressAsk(pre, press, ask) {
  const presses = press ? (pre._killPresses || (pre._killPresses = new Map())) : null;
  let asking = presses ? presses.get(press) : undefined;
  const asker = !asking && !pre._killAsk;
  if (asker) pre._killAsk = ask();
  if (!asking) asking = pre._killAsk;
  if (presses && !presses.has(press)) { presses.set(press, asking); if (presses.size > 8) presses.delete(presses.keys().next().value); }
  return { asker, asking };
}
// B-318f (主开发 r8919 / r8920): THE BOUNDS OF A LOCAL dtach CONVERSATION's END (endSessionBody below): the holder's hangup, then its end by
// force; the masters' stop, then the end by force of every process the scan named. Each wait is a poll on a timer (`pollMs`; where no
// /proc is, each look is ONE `ps` listing for every identity, off the loop: `noProcPollMs`), never the loop's own time. What still stands after the end by force is NOT PROVEN GONE: its later look reads it again every `lookEveryMs` for
// `lookForMs`; its socket and its record stay until it is proven gone (主开发 r8995, B-318f's full round: a start lists it again — the truth).
const END_BOUNDS = { holderMs: 2000, holderHardMs: 1000, namedMs: 2000, namedHardMs: 1000, pollMs: 25, noProcPollMs: 250, lookEveryMs: 5000, lookForMs: 120000, goneMs: 2000 };   // goneMs (主开发 r15711): the word to the page waits this long for the socket's file and the record to go
// B-318f (主开发 r8995, B-318f's full round (c)): IS THIS argv A dtach OF THIS SOCKET — its program the configured dtach (argv[0]'s base name
// is DTACH_CMD's) and the path its OWN socket argument (the word right after -c / -A / -n / -a). Any other process whose argument list
// merely holds the path is never the conversation's. Where no /proc is, `ps` gives the argv as one text split at spaces (cli-identity
// readPsIdentity): there a path holding a space is matched on the joined words. PURE.
const DTACH_SOCK_FLAGS = ['-c', '-A', '-n', '-a'];
function dtachOfSocket(argv, sock, dtachCmd, { joined = false } = {}) {
  const base = (p) => { const t = String(p == null ? '' : p); return t.slice(t.lastIndexOf('/') + 1); };
  if (!Array.isArray(argv) || argv.length < 3 || !sock || !base(dtachCmd) || base(argv[0]) !== base(dtachCmd)) return false;
  if (argv.some((w, i) => i > 0 && DTACH_SOCK_FLAGS.includes(w) && argv[i + 1] === String(sock))) return true;
  const all = ` ${argv.join(' ')} `;
  return joined && DTACH_SOCK_FLAGS.some((f) => all.includes(` ${f} ${sock} `));
}

function createViewWaiters({ max = 4096 } = {}) {
  const byId = new Map();
  return {
    note(historyId, ws, sid) {
      if (!historyId || !ws || !sid) return;
      let m = byId.get(historyId);
      if (!m) { m = new Map(); byId.set(historyId, m); while (byId.size > max) byId.delete(byId.keys().next().value); }
      let ids = m.get(ws); if (!ids) { ids = new Set(); m.set(ws, ids); } ids.add(sid);
    },
    take(historyId, open) { const m = byId.get(historyId); byId.delete(historyId); const out = []; for (const [ws, ids] of m || []) if (open(ws)) for (const sid of ids) out.push([ws, sid]); return out; },
    size: () => byId.size,
  };
}
const _viewWaiters = createViewWaiters();
/** THE LATE BROWSER CARDS OF A VIEW (主开发 r15331): a View History window drawn before the browser record was read (past the bounded wait) is
 *  given its cards as live ops when it is, each at its own place — never by a reload, which would take the reader's place. A newer ask of
 *  the same window has its own: the cards of the older are dropped. A window that is closed (`view-close`, or its socket's end) lets its
 *  history go at once (主开发 r15360): what waits for the disk holds the place, `own`, never the history itself. */
function dropLateCards(ws, sid) { const o = ws._lateCards && ws._lateCards.get(sid); if (o) { o.mm = null; ws._lateCards.delete(sid); } }
/** `placed`, `mark` (E8 unit 11): who is told where they stand, and the list of the window (src/view-list.js). Two windows of a page may share the id: the cards of the newer ask reach both, so
 *  the older one's list, another one, is let go, and that window draws itself anew at its next ask */
function lateCardsTo(ws, sid, mm, conversationId, owed, placed = null, mark = null) {
  const late = ws._lateCards || (ws._lateCards = new Map()), own = { mm, placed, mark }, was = late.get(sid);
  dropLateCards(ws, sid);
  if (was && was.placed && was.mark !== mark) was.placed(null);
  if (!owed) return;
  late.set(sid, own);
  mm.onOp((op) => ws.send(JSON.stringify({ type: 'msg', sessionId: sid, ...op })));
  browserCardsLate(() => { const to = ws.readyState === 1 ? own.mm : null; if (late.get(sid) === own) late.delete(sid); return to; }, { conversationId }, owed, placed);
}
/** …and who is told where they stand: the list the window's mark names. Made HERE, so what waits for the disk holds three values, never the answer that drew the window (its reader, its history) */
const intoList = (conv, mark, n) => (cards) => require('./transcript-service').lateInList(conv, mark, cards, n);
/** B-1309 step A: THE HISTORY WINDOWS A PAGE OPENED — a copy one was drawn from that begins to stand still, or that is the file's again, is
 *  told to each (`history-copy-moved`: the page draws the window again from the copy as it is now). By window and machine, and kept to the
 *  socket's end: two windows of a page may bear one id, and one that is closed takes no frame. A page's next socket is told of its windows by the
 *  page (`history-ask` … `here`). `held`: its answer is on its way — what changes meanwhile is told BEHIND that answer, never before it, where the
 *  page has no window yet or takes the answer for the newer word (copyViewAnswered). Changes are COUNTED and a hold keeps the count it began at:
 *  an answer whose making began after the change says nothing of it, however many of that window's answers overlap */
const _copyViews = new Map();   // ws → Map(window and conversation → { sid, host, backend, id, key, held, changes })
function noteCopyView(ws, sid, host, backend, id, held = false) {
  if (!ws || ws.readyState !== 1 || !sid || !id) return null;   // a page that went while its copy was fetched: its end was heard already
  const key = STANDS.keyOf(host, backend, id), at = `${sid}\n${key}`;
  let m = _copyViews.get(ws); if (!m) _copyViews.set(ws, m = new Map());
  const v = m.get(at) || { sid, host: host || '', backend, id, key, held: 0, changes: 0 };
  m.delete(at); m.set(at, v); if (m.size > 512) m.delete(m.keys().next().value);
  if (held) v.held++;
  return { v, since: v.changes };
}
const sayCopyMoved = (ws, v) => { if (ws.readyState === 1) { try { ws.send(JSON.stringify({ type: 'history-copy-moved', sessionId: v.sid, host: v.host, stands: STANDS.conversation(v.host, v.backend, v.id) })); } catch { } } };
/** an answer held for (`hold`, null: none was) went, or none will */
function copyViewAnswered(ws, hold) {
  if (!hold) return;
  hold.v.held--;
  if (hold.v.changes > hold.since) sayCopyMoved(ws, hold.v);
}
STANDS.onChange(({ whose }) => { for (const [ws, m] of _copyViews) for (const v of m.values()) if (whose.has(v.key)) { v.changes++; if (!v.held) sayCopyMoved(ws, v); } });
const _askSeq = new WeakMap();   // ws → Map(asked id → the newest ask's number): an older ask of the same window is dropped before it reads
function registerWsHandler(wss, ctx) {
  const missing = WS_CTX_CONTRACT.filter((k) => !(k in ctx));
  if (missing.length) throw new Error('[ws-handler] ctx contract violated — missing: ' + missing.join(', '));
  const {
    getDeliver = () => null,
    sessionWordOf = null,   // row B-1c52: is a terminal that is not here still on its way back after a start of the hub (boot-restore)?
    roadOf = null,   // r11153 F6 (lane hub-loop-stalls): a conversation's road into the live set (boot-restore) — the layout's shrink keeps the window of one not back yet
    activeSessions, WS_OPEN, broadcastActiveSessions, broadcastToSession, resizeSessionToMin,
    setupSessionPty, reattachLocalPty, ptyQuietSince, refreshWebuiPids, deleteSessionMeta, writeSessionMeta, readSessionMeta, autoResume,
    readLayouts, writeLayouts, getSyncStore, serverSetting, integrationEnabled, agentdRemote, dialBridge,
    sessionCounterRef, createSessionMessages, poolChooser,
    SOCKETS_DIR, BUFFERS_DIR, PTY_WRAPPER, CHAT_WRAPPER,
    NODE_CMD, DTACH_CMD, CLAUDE_CMD, EDITOR_CMD, AGENT_BIN_DIR, PORT, X_ENV,
    adapterRegistry, pty, path, fs, os, ensureDir, hosts,
    accounts, scheduleCtxSync, activeSessionsPayload,
    USAGE_STATUSLINE_CMD, userStatuslineCmd, otelEnv, telemetry,
    sendUserInput, getExitProxy = () => null, getDesign = () => null, setCustomName = null, patchSessionMeta = null,
  } = ctx;

  // ROW B-422c (主开发 r1243 item 2): A PAGE TOLD «NOT LOADED» IS NOTIFIED when the session store next loads that history (its one
  // entry point, src/session-store.js onHistoryReadable): every live conversation of that transcript whose history is not loaded
  // gets `history-ready` — its page asks again by itself (a re-attach), never a re-open. r1461 (2): matched by the id the marks are
  // kept under (the parse's — getHistorySessionId: a fork or a resumed parent reads by its backend id), never by claudeSessionId alone
  try { _historyReadableOff?.(); } catch { }
  const SSH = require('./session-store');
  _historyReadableOff = SSH.onHistoryReadable((historyId) => {
    for (const [sid, s] of SSH.historyWaitersOf(activeSessions, historyId)) {
      try { broadcastToSession(s, sid, { type: 'history-ready', sessionId: sid }); } catch (e) { console.warn('[ws] history-ready not sent:', e && e.message); }
    }
    for (const [vws, vsid] of _viewWaiters.take(historyId, (w) => w.readyState === WS_OPEN)) { try { vws.send(JSON.stringify({ type: 'history-ready', sessionId: vsid })); } catch { } }   // the views waiting on it
  });
  // B-1309 step A: A LIVE CONVERSATION OF A PAIRED MACHINE IS DRAWN FROM THIS HUB's COPY TOO. Whether its history bears the line is asked of the
  // records it was drawn from (`_copyStood`; `_copyPaged`: of the page's answer its first window was drawn from, which no attach made). It bears
  // the line and no copy of it stands still any more (its file landed), or it was read before the copy's own record had answered and bears none
  // ⇒ the history is let go: not loaded, its pages attach again (history-let-go) and the shown load reads the copy as
  // it is now — ONCE for a word (`_copyLet`: a copy with no record to lay the line behind is not read for ever), and said again behind an answer
  // that was on its way. A copy that only BEGINS to stand still, or goes on standing under its other word, takes nothing from it: what ran since is in no copy
  const copyStandsNow = (s) => !!s.host && STANDS.conversation(s.host, s.backend, SSH.getHistorySessionId(s));
  const letCopyGo = (s, sid) => {
    s._historyLoaded = false; s._loadedAt = 0; s._copyPaged = null; s._copyLet = copyStandsNow(s); s._copyMark = null;
    try { broadcastToSession(s, sid, { type: 'history-let-go', sessionId: sid }); } catch (e) { console.warn('[ws] history-let-go not sent:', (e && e.code) || 'error'); }
  };
  // «NOT LOOKED AT» BESIDE IT (row B-0577: that machine's list held the look back): no load, yet its cards are the kept copy's, whole — so it bears a mark and is taken back as a loaded one is
  const notLooked = (info) => info?.readerCause === require('./transcript-service').NOT_LOOKED, ofItsCopy = (s) => s._historyLoaded || !!s._copyMark;
  const unlookedLetGo = (s) => !!s.host && !s._copyMark && notLooked(s._historyNotLoadedInfo);   // …once let go it has the mark no more (each such drawing bears one, copyDrawn), and its cause, which only a rebuild takes away, still stands
  const landedSince = (s) => !!s._copyMark && STANDS.movedSince(s.host, s.backend, SSH.getHistorySessionId(s), s._copyMark, { whole: true });   // step A3: a whole file landed over a copy it was drawn from (one that has begun may fail: its end tells)
  const copyDrawn = (s, sid, records, at) => {   // the history was just made of these records, read of the copy from `at` on
    const now = copyStandsNow(s); s._copyStood = STANDS.lineIn(records); s._copyMark = s._historyLoaded || notLooked(s._historyNotLoadedInfo) ? at : null;
    if (ofItsCopy(s)) s._copyPaged = null;   // a load speaks for every window of it from now on
    const agrees = s._copyStood === now; if (agrees) s._copyLet = null;
    if (ofItsCopy(s) && ((!agrees && s._copyLet !== now) || landedSince(s))) letCopyGo(s, sid);
  };
  const copyMovedMeanwhile = (s, sid, ws, drawn) => {
    if (drawn && typeof s._copyLet === 'boolean' && !ofItsCopy(s) && ws.readyState === WS_OPEN) { try { ws.send(JSON.stringify({ type: 'history-let-go', sessionId: sid })); } catch { } }
  };
  const takesBack = (s, stands, old) => {   // is that news a reason to draw it from its copy again?
    const had = ofItsCopy(s) ? s._copyStood : s._copyPaged;   // the line is drawn, is not, or nothing is drawn
    return stands ? old && typeof had === 'boolean' && s._copyLet !== true : (had === true || landedSince(s)) && !copyStandsNow(s);
  };
  try { _copyMovedOff?.(); } catch { }
  _copyMovedOff = STANDS.onChange(({ whose, stands, old }) => { for (const [sid, s] of activeSessions) if (s && whose.has(STANDS.keyOf(s.host, s.backend, SSH.getHistorySessionId(s))) && takesBack(s, stands, old)) letCopyGo(s, sid); });
  /** a window made with its conversation says what the page's answer it was drawn from bore (`here`): no «attached» ever told it, and no load of this hub's drew it */
  const copyPaged = (s, sid, ws, stood) => {
    if (!s.host || typeof stood !== 'boolean' || !(s.clients instanceof Map && s.clients.has(ws))) return;
    if (ofItsCopy(s)) { if ((s._copyStood === true) !== stood) { try { ws.send(JSON.stringify({ type: 'history-let-go', sessionId: sid })); } catch { } } return; }   // another page's load drew it meanwhile
    s._copyPaged = stood;
    if (copyStandsNow(s) !== stood) letCopyGo(s, sid);   // it changed between that read and now
  };
  // C3 OF STAGE C (主开发 r8894): THE RELEASE of loaded histories over their budget (src/server/history-release.js — its act is stage B's
  // hidden-attach road): it needs this hub's sessions, the ring reader, the harness registry and the rebuild — handed once, here
  require('./server/history-release.js').wire({ activeSessions, createSessionMessages, harnessOf, rebuildHistory, serverSetting, hosts });   // r8975: the Settings row read live (serverSetting), a paired machine's link (hosts.linkState)
  require('./server/history-trim.js').wire({ activeSessions, serverSetting });   // E8 cut (ii), unit 14: the oldest cards of a long conversation go (history.trimWindow, held, off), asked at the memory census's minute
  const TERMINAL_CARDS = require('./server/terminal-cards.js').install(require('./server/terminal-cards.js').create({ activeSessions, broadcastToSession, createSessionMessages, hosts, wordOf: (id) => (sessionWordOf ? sessionWordOf(id) : null) }));   // row B-1c52
  // B-574d (主开发 r15562 line 7): a view of a paired machine's conversation whose copy did not come and that shows nothing — the machine's
  // own reason is asked once and said on the reader (src/transcript-service.js sayThere); no reason: the view answers as before
  const copyHere = (data) => (data.host && hosts?.copyAsOf ? hosts.copyAsOf(data.host, data.backend || 'claude', data.backendSessionId || data.claudeSessionId).catch(() => null) : null);
  /** A PAIRED MACHINE'S COPY THAT THIS LOOK DID NOT BRING UP TO DATE (row B-333c) → { at, of, why } | null: it did, or none is here. `silent`: the machine gave no answer · `later`: it did, and the end of a
   *  long file is fetched by a later look · `failed`: the look failed over the copy that is kept · `gone`: it answered, and has no file of that conversation · `looking`: it is out still */
  const oldCopyOf = async (data, look, failed) => { const why = failed ? 'failed' : look.gone ? 'gone' : look.endLater ? 'later' : look.unanswered ? 'silent' : null, was = why ? await copyHere(data) : null; return was ? { ...was, why } : null; };
  /** THE LOOK OF AN OPENING (row B-333c): where a copy is here it is given FIRST_LOOK_MS, and behind that the window is drawn of the copy and asks how the look ended (`history-ask` with `oldCopy`), which waits for this very one: no second look, and none in another's name.
   *  WITH NO COPY HERE that machine's own agent is asked to draw the newest screen meanwhile (src/transcript-service.js firstThere), whichever comes first: a long file is a minute on its way, and one past FETCH_CAP never comes. The window is that agent's then, and asks the same way how the look ended: the copy is here, and the
   *  window is drawn of it, the reader's place kept; or none will come, and it stays with the agent. An agent that was asked and says nothing in THERE_MS: that machine does not answer
   *  → { failed: why no copy came, or null, old agent?: `agentOld` } | { old: the copy's time, as it was before it is read } | { there: the screen } | { silent: true }. `looked`: the page comes back from that ask, and the look is not made again */
  const openLooks = new WeakMap(), THERE_MS = 10000, FIRST_LOOK_MS = 400, LOOK_HELD_MS = 15000, soon = (p, ms) => { let t = null; return Promise.race([p, new Promise((r) => { t = setTimeout(r, ms, null); })]).finally(() => clearTimeout(t)); }, lookKey = (data) => `${data.sessionId}\n${STANDS.keyOf(data.host, data.backend, data.backendSessionId || data.claudeSessionId)}`;
  async function lookOf(ws, data, look) {
    if (data.again === true) hosts.askAnew?.(data.host);   // (a person's «Try again»: that machine is asked now, though it gave no answer a moment ago)
    const conv = data.backendSessionId || data.claudeSessionId; if (data.looked === true) { const was = await copyHere(data); if (was && Date.now() - was.at < 10000) return { failed: null }; }
    const p = (async () => { try { await hosts.fetchTranscript(data.host, data.backend || 'claude', conv, { by: pressedBy(ws, data), look }); return { failed: null }; } catch (e) { console.error('remote jsonl fetch failed:', e && e.message); return { failed: (e && e.message) || 'failed' }; } })();   // the harness's store.remoteFind names where it lives
    const first = await soon(p, FIRST_LOOK_MS), old = !first || first.failed ? await copyHere(data) : null; if (first && (!first.failed || old || harnessOf(data.backend || 'claude').store?.hostUnanswered?.(conv, data.host) === 'unreachable')) return first;
    const keep = () => { const m = openLooks.get(ws) || new Map(), k = lookKey(data); openLooks.set(ws, m); m.delete(k); m.set(k, { p, look }); if (m.size > 64) m.delete(m.keys().next().value); };
    if (old) { keep(); return { old: { ...old, why: 'looking' } }; } if (typeof harnessOf(data.backend || 'claude').store?.remoteFind !== 'function' || look.held || typeof hosts.deviceBounded !== 'function') return p;
    let agentOld = false, asked = true; const drawn = thereService().firstThere({ backend: data.backend || 'claude', sessionId: conv, cwd: data.cwd || '', host: data.host, by: pressedBy(ws, data) }).catch(() => null).then((x) => { if (x && x.messages) return { there: x }; agentOld = !!(x && x.old); asked = false; return null; });
    const came = await soon(Promise.race([p.then((r) => (r.failed ? drawn.then((d) => d || { ...r, agentOld }) : r)), drawn.then((d) => d || p.then((r) => ({ ...r, agentOld })))]), THERE_MS);
    if (came && came.there) { keep(); return came; } if (came) return came; return asked ? { silent: true } : p.then((r) => ({ ...r, agentOld }));
  }
  let _there = null;
  const thereService = () => (_there ||= require('./transcript-service').createTranscriptService({ activeSessions, createSessionMessages, hosts }));
  const compressedSaid = (sm, data, failed) => thereService()
    .sayThere(sm, { backend: data.backend || 'claude', sessionId: data.backendSessionId || data.claudeSessionId, host: data.host }, failed)
    .catch((e) => { console.warn(`[view] why ${data.host} shows nothing of it was not learned (${(e && (e.code || e.name)) || 'error'})`); return false; });

  // Monotonic sequence for layout-sync rebroadcasts (shared across all
  // connections; resets on server restart — clients reset their counter on WS
  // reconnect, which a server restart always forces).
  const layoutSyncSeqRef = { value: 0 };
  // THE BELT'S MEMORY OF ARRIVALS (lane desktop-move verify r1, D4/D2): per desktop, the windows a write ADDED to
  // the stored record and which socket wrote them, for 10 min. A later write from ANOTHER socket that drops one of
  // them with nothing to explain it is refused at ANY count (PURE shrinkVerdict's `recent`): that socket wrote from a
  // base older than the arrival — a broadcast it missed under a gate, an outage, a boot read that predated the write.
  // A socket's own arrivals it may drop by the ≥ 2 rule. A deleted desktop forgets its arrivals.
  const ARRIVAL_TTL_MS = 10 * 60 * 1000;
  const layoutArrivals = new Map(); // desktopId → Map(winId → {at, by})
  let layoutClientSeq = 0;
  const layoutClientOf = (ws) => (ws._layoutClient || (ws._layoutClient = ++layoutClientSeq));
  const recentArrivals = (desktopId, ws) => {
    const m = layoutArrivals.get(desktopId); if (!m) return [];
    const now = Date.now(), me = layoutClientOf(ws), out = [];
    for (const [id, a] of m) { if (now - a.at > ARRIVAL_TTL_MS) { m.delete(id); continue; } if (a.by !== me) out.push(id); }
    return out;
  };
  // THE STALENESS GATE'S MEMORY (lane layout-stale-record-sync): per desktop, the last writes {who, at, replaced} — which
  // socket stored which stamp, over which — so a writer's OWN earlier write (its ack not read yet) never counts as a
  // record it has not seen (PURE staleVerdict / foreignStamp). A deleted desktop forgets them.
  const WRITES_KEPT = 16;
  const layoutWrites = new Map(); // desktopId → [{who, at, replaced}]
  const noteLayoutWrite = (desktopId, ws, at, replaced) => {
    const list = layoutWrites.get(desktopId) || [];
    list.push({ who: layoutClientOf(ws), at, replaced: Number(replaced) || 0 });
    if (list.length > WRITES_KEPT) list.splice(0, list.length - WRITES_KEPT);
    layoutWrites.set(desktopId, list);
  };
  // the rollback ring names what it saw (lane layout-stale-record-sync): the next point's meta carries the write that made
  // it (`writer`) and the refusals since the last one (`refused`) — routes/persistence.js writeLayouts.note
  const noteToRing = (entry) => { try { writeLayouts.note?.(entry); } catch { } };
  // THE RING NAMES THE WINDOWS (lane layout-stopped-window — 09:19:35 read «unbuilt: 7» and nobody could tell which seven): a write's
  // evidence, per reason, as the windows' titles (the record before the write, else after it, else the id; 12 per reason, then «+N»)
  const ringEvidence = (evidence, before, after) => {
    const title = (id) => { for (const l of [before, after]) { const w = (Array.isArray(l) ? l : []).find((x) => x && (x.winId || x.id) === id); if (w && w.title) return String(w.title).slice(0, 48); } return String(id); };
    const out = {};
    for (const e of Array.isArray(evidence) ? evidence : []) {
      const k = (e && typeof e === 'object' && typeof e.why === 'string' && e.why) || 'id';
      const id = e && typeof e === 'object' ? (e.winId || e.id) : e;
      const l = out[k] || (out[k] = []);
      if (l.length < 12) l.push(title(id)); else if (typeof l[12] === 'string' && /^\+\d+$/.test(l[12])) l[12] = '+' + (Number(l[12].slice(1)) + 1); else l.push('+1');
    }
    return out;
  };
  // THE SERVER NEVER ANSWERS A STORM (userW inc-mw1ogdno-5jny — 222 layout-sync-refused in 130 s, one per 515 ms, a warn toast on
  // the page for each): a client that re-sends a record refused for the same reason with the same drop set (PURE refusalKey)
  // within STORM_MS of its last gets NOTHING — no refusal, no journal line, no telemetry per repeat (its one refusal stands). The
  // storm is said ONCE when it ends (a changed record judged afresh, an accepted write, STORM_MS of quiet — PURE refusalStorm /
  // stormEnd / stormSweep): one journal line naming the client, the desktop and the count; telemetry `layout-sync-storm`.
  const layoutStorms = new Map(); // `${client}\0${desktopId}` → the last refusal's key and its repeats
  let layoutStormTimer = null;
  const sayStorm = (s) => {
    if (!s) return;
    console.warn(`[layout-sync] STORM: client #${s.who} re-sent a record of desktop ${s.desktopId} that was refused for the same reason ${s.count} more time(s) in ${((s.lastAt - s.firstAt) / 1000).toFixed(1)} s — not answered (its one refusal stands)`);
    try { telemetry?.record?.({ kind: 'event', name: 'layout-sync-storm', detail: String(s.count) }); } catch { }
  };
  const armStormSweep = () => {
    if (layoutStormTimer || !layoutStorms.size) return;
    layoutStormTimer = setTimeout(() => { layoutStormTimer = null; for (const s of stormSweep(layoutStorms)) sayStorm(s); armStormSweep(); }, STORM_MS + 500);
    layoutStormTimer.unref?.();
  };
  /** true = this client's last refusal of `desktopId` again (the same key within STORM_MS): dropped unanswered */
  const layoutStormed = (ws, desktopId, key) => { const v = refusalStorm(layoutStorms, { who: layoutClientOf(ws), desktopId, key }); sayStorm(v.ended); armStormSweep(); return !v.answer; };
  /** Every OTHER desktop's stored windows — where a duplicate's `by` may show its session (A DUPLICATE IS EXPLAINED WHEREVER IT IS SHOWN) */
  /** DEDUP NEVER REMOVES A WINDOW SOMEONE IS LOOKING AT (the r1 acceptance): ANOTHER open socket has session `sid` attached
   *  (the attach case puts every viewer's socket in `session.clients`) — it shows that conversation, so no copy of it leaves */
  //  — a LIVE connection only (in `wss.clients`, open): a socket that left keeps its entry until its own close handler runs, and a
  //  creating socket may never be listed in its connection's attachedSessions
  const viewersElsewhere = (ws, sid) => { const s = activeSessions.get(sid); let n = 0; if (!s || !(s.clients instanceof Map)) return n; for (const c of s.clients.keys()) if (c !== ws && c && c.readyState === WS_OPEN && wss.clients.has(c)) n++; return n; };
  const showingElsewhere = (ws, sid) => viewersElsewhere(ws, sid) > 0;
  // ALIVE FOR THE TRACE MEANS «A WINDOW CAN STILL SHOW IT» (r5 N, inc-mw1ogdno-5jny — the r4 acceptance's q4: the trace forgot every
  // conversation missing from activeSessions, so a STOPPED one — its CLI exited, every page keeps its window as read-only history —
  // lost its entry, and the page that showed it closed it; a session the hub had not adopted yet after a restart would have lost its
  // entry too): only the conversation's END takes it out of the dedup trace — this hub's end seam (endSessionBody: the ws kill, the
  // routes, an automation key), at once, on every desktop. An absence the hub has not confirmed never shrinks the trace.
  /** B-225b (cut 3): the desktops HELD (layouts.json could not be read at the start — no value): a ws layout door answers
   *  `layout-held` BY NAME to its sender — nothing applied, nothing relayed, nothing written; the page keeps its change (R4) */
  const layoutsOrHeld = (ws, data) => {
    try { return readLayouts(); }
    catch (e) {
      if (!(e && e.code === 'store_unread')) throw e;
      try { ws.send(JSON.stringify({ type: 'layout-held', op: (data && data.type) || null, desktopId: (data && data.desktopId) || null, held: e.held || null, sentAt: (data && data.sentAt) ?? null })); } catch { }
      return null;
    }
  };
  const endedConvs = new Map(); // sid → at, this hub's life (capped: a forgotten end only lets a later dedup of its copy be traced)
  const endTraces = (sid) => {
    if (!sid) return;
    endedConvs.delete(String(sid)); endedConvs.set(String(sid), Date.now());
    while (endedConvs.size > 4096) endedConvs.delete(endedConvs.keys().next().value);
    try {
      const layoutData = readLayouts();
      let n = 0;
      for (const v of Object.values((layoutData && layoutData.desktops) || {})) {
        if (!v || !Array.isArray(v.dupsLeft)) continue;
        const t = noteDupsLeft(v.dupsLeft, { alive: (x) => !endedConvs.has(x) });
        if (t.length === v.dupsLeft.length) continue;
        n += v.dupsLeft.length - t.length;
        if (t.length) v.dupsLeft = t; else delete v.dupsLeft;
      }
      if (n) { writeLayouts(layoutData); console.log(`[layout-sync] conversation ${sid} ended: ${n} dedup trace entr${n === 1 ? 'y' : 'ies'} dropped`); }
    } catch (e) { console.warn('[layout-sync] an ended conversation\'s trace entries were not dropped:', e.message); }
  };
  const otherRecords = (layoutData, desktopId) => Object.entries(layoutData.desktops || {}).filter(([k]) => k !== desktopId && k !== '__stage__').map(([, v]) => (v && v.autoSave && Array.isArray(v.autoSave.windows) ? v.autoSave.windows : []));
  const noteArrivals = (desktopId, prevIds, nextIds, ws) => {
    let m = layoutArrivals.get(desktopId); if (!m) { m = new Map(); layoutArrivals.set(desktopId, m); }
    const prev = new Set(prevIds), next = new Set(nextIds), at = Date.now(), by = layoutClientOf(ws);
    for (const id of next) if (!prev.has(id)) m.set(id, { at, by });
    for (const id of prev) if (!next.has(id)) m.delete(id);
  };

  // 'create' case family — extracted to src/ws-create.js (拆分P2). Handler is
  // connection-agnostic; ws/data/attachedSessions ride per call.
  const handleCreate = createWsCreateHandler({
    ctx, agentEnv, crashLoopRef, noConvoRef, execFileAsync,
    pickCodexThreadCandidate, getSessionKey, normalizeComparablePath,
  });

  // B-c134 cure (MUST A): no stop's walk enters another conversation's holder — every live conversation's process the hub holds
  // (its pty's pid: a terminal conversation's attach client, a local chat conversation's own process, a shim's), by that pid
  PI.keepOut('conversations', () => { const out = []; for (const s of activeSessions.values()) { const p = Number(s && s.pty && s.pty.pid); if (p > 1 && !s.host) out.push([p, 0]); } return out; });   // a remote shim's pid is another machine's
  // …nor the DEVICE AGENT of this machine (its state/agentd.pid, written at its start): read off the loop, at most once a minute
  let devPid = 0, devAt = 0;
  const devRead = () => {   // the modules themselves (never the ctx's fs / os: a harness's ctx may hand neither) — and it never throws; the agent's own ROOT rule (src/agentd/agentd.js)
    if (Date.now() - devAt < 60_000) return; devAt = Date.now();
    try { fsp.readFile(require('path').join(process.env.VIBESPACE_DEVICE_ROOT || process.env.VIBESPACE_AGENTD_ROOT || require('path').join(require('os').homedir(), '.vibespace', 'agentd'), 'state', 'agentd.pid'), 'utf8').then((t) => { devPid = Number(String(t).trim()) || 0; }, () => { devPid = 0; }); } catch { devPid = 0; }
  };
  devRead();
  PI.keepOut('device-agent', () => { devRead(); return devPid > 1 ? [[devPid, 0]] : []; });

  // THE CONVERSATION VERBS' BODIES (design q-046): the kill body, moved VERBATIM out of the switch into a named function (lane
  // automation-verbs — the only edits: the case-level `break` gone, the requester's socket became `reply` (its `killed`
  // answer) and `actBy` (the subject its device teardown audits)); the rename body lives in src/server/conversation-ops.js
  // (`renameSession`, moved there whole by lane automation-keys-core). Both are handed with the create handler to the
  // seams: the ws cases below, the routes and an automation key all go through them — a seam answers without a socket,
  // and names who asked.
  // B-c134 cure (the coordinator's question): the background tree ends ONLY when the end asks — a person's Terminate and an archive
  // (the page's kill carries endTree: true; the automation archive verb passes it). An end a resume follows (a restart, an account
  // or permission switch, a pool's cold restart), a setup flow's own terminal and the automation end verb keep it, as the release did
  const META_UNREAD_STOP = i18nKey('“{name}” was stopped here, but its record could not be read — if it ran on another machine, its side there may still be running.');   // r3749: its Stop ends the side here; with its record unread the hub cannot know a machine's side (i18n rows: zh / ja)
  // lane hub-loop-stalls unit 2 of (g) (主开发 r6456): a survivor LISTED while its files are still read (`why: 'files'` — a slow disk past the
  // start's cap) takes this listing's road with words of its own (i18n rows: zh / ja); it is registered in full once its read lands
  // r6695 (3): its record WAS read — the words name the CONVERSATION with its socket beside, and say «another machine» only of one
  const FILES_PENDING_STOP = i18nKey('“{name}” ({sock}) was stopped here while its files were still being read.');
  const FILES_PENDING_STOP_REMOTE = i18nKey('“{name}” ({sock}) was stopped here while its files were still being read — it ran on another machine, and its side there may still be running.');
  const FILES_PENDING_ACT = i18nKey('“{name}” ({sock}): its files are still being read — this change is refused until it opens. Stop ends the conversation.');
  const filesWords = (k, mu) => ({ key: k, params: { name: mu.name || mu.sock, sock: mu.sock }, text: k.replace('{name}', mu.name || mu.sock).replace('{sock}', mu.sock) });
  const sayUnreadStop = (s) => { const nm = s._metaUnread.sock, files = s._metaUnread.why === 'files', w = files ? filesWords(s._metaUnread.remote ? FILES_PENDING_STOP_REMOTE : FILES_PENDING_STOP, s._metaUnread) : { key: META_UNREAD_STOP, params: { name: nm }, text: META_UNREAD_STOP.replace('{name}', nm) }; try { ctx.serverNotice?.(`meta-unread-stop:${nm}`, w.text, { level: 2, i18n: { key: w.key, params: w.params }, journal: `${s._metaUnread.why || 'record'}${s._metaUnread.remote ? ' remote' : ''}` }); } catch { } };   // B-ae8c step two (E12): which of the three, by its codes   // r3245 (1) / r3749: a LISTED conversation whose record could not be read — its Stop alone names its socket (its process ended) and its record (the removal remembered for its read), and tells the person what may still run elsewhere
  const META_UNREAD_ACT = i18nKey('“{name}”: its record could not be read — this change is refused, because it would be lost at the next start. Stop ends the conversation.');   // r3920: the words the asking page shows for a refused act (zh / ja rows)
  const META_UNREAD_PASSES = new Set(['attach', 'kill', 'view-close', 'resize', 'size-override', 'interactive-watch', 'interactive-keys', 'interactive-act']);   // r3749: what a listed unread conversation takes (the attach refuses by name itself) — ws message types, not a signal's argv (listed so the pid census never reads one as an argv). B-1c52: a look at a screen is one too, asked again every few seconds by a page nobody presses on; and its keys: their own door refuses them by name, in their order
  // r11718 U2 (L1): A CONVERSATION BEING MOVED (the move's judge wrote its row and set session._moveHold, src/server/conversation-move.js)
  // TAKES NOTHING THAT REACHES ITS CLI — each act of this ONE LIST (a send, a steer, a queue verb, a setting that restarts the CLI, an
  // interrupt, a rewind, a goal, a review, raw keys, a permission answer, a continue) is refused BY NAME to the page that pressed
  // (refusedMoving below); a view, an attach, a resize, a rename and Stop pass. ws message types, not a signal's argv
  const MOVE_HELD = new Set(['chat-input', 'input', 'queue-op', 'set-model', 'set-effort', 'set-permission-mode', 'set-response-style', 'interrupt', 'rewind', 'rewind-files', 'rewind-files-put-back', 'set-goal', 'review-start', 'permission-response', 'auto-resume']);
  const CHAT_WENT_ON = i18nKey('This chat has just begun a new conversation. Press again to act on that one.'), TERMINAL_WENT_ON = i18nKey('This terminal has just begun a new conversation. Press again to act on that one.');   // (a page's own words too: src/lib/window-standing-view.js)
  const leftPresses = new Set();   // …the presses refused for it (pressedOnLeft), the last ones
  const PICKS = new Set(['set-permission-mode', 'set-model', 'set-effort', 'set-response-style']);   // row B-b79a: what a message runs in; one picked after it goes to the program after it
  const OVER_WORDS = i18nKey('The conversation ended before this reached the agent: nothing was changed.');   // zh / ja rows
  const MOVING_WORDS = i18nKey('It is being moved to another account — this was not sent to it. Send it again once it runs there.');   // zh / ja rows
  // B-318f (主开发 r8995, B-318f's full round (b)): a local dtach conversation's later look that ENDS with something still standing — told
  // once where notices are read (the end's own notice road), by name and pids (zh / ja rows)
  const END_CLEAN_BROKE = i18nKey('“{name}” was ended and its processes are gone, but clearing what it left broke ({error}).');   // 主开发 r9058 (4): the later look's own failure after all was gone
  // 主开发 r15881 (3), r16049: a file an end left and could not remove — by the disk's own code, else in words of ours (the store writer's answers are phrases of the journal, never a person's) — and what a start does with it: only the socket's file brings the conversation back
  const END_LEFT_REFUSED = i18nKey('“{name}” was ended, but the disk refused to remove a file it left ({error}). After a restart it may be listed as stopped.'), END_LEFT_REFUSED_RECORD = i18nKey('“{name}” was ended, but the disk refused to remove a file it left ({error}).');   // zh / ja rows
  const END_LEFT = i18nKey('“{name}” was ended, but a file it left could not be removed. After a restart it may be listed as stopped.'), END_LEFT_RECORD = i18nKey('“{name}” was ended, but a file it left could not be removed.');   // zh / ja rows
  const END_NOT_GONE = i18nKey('“{name}” was ended, but after two minutes {n} of its processes are still not proven gone (pid {pids}) — its row stays; end them on this machine, or press Terminate again.');
  // r11718 U2 (a): THE MOVE's END IS THE PERSON's OWN END with what the move needs HANDED IN — keepFiles: the wrapper's files (its side
  // file: the identities and the CLI's own end the move's proof reads) are NOT removed at the end itself; the move's judge removes them
  // through the one remover on every exit of its press (src/server/conversation-move.js). An end not proven gone keeps them as before
  // for its later look, which removes them once all is gone
  const endSessionBody = async (data, { reply, actBy, endTree = false, keepFiles = false } = {}) => {
    // Stale-serverId robustness (2.179.0): after a server restart the
    // client can hold an OLD webui id — a kill that silently no-ops
    // leaves the session alive, and the follow-up resume (billing
    // switch) then double-writes the same claude id (userW's duplicate
    // incident). Fall back to resolving by the conversation id.
    // The requester matches replies on the id IT sent (review-caught:
    // replying with the remapped id left every stale-id kill unanswered).
    const requestedKillId = data.sessionId;
    if (!activeSessions.has(data.sessionId)) { const u = require('./server/session-meta-verdict.js').listedFor(activeSessions, data.sessionId); if (u) data.sessionId = u.sock; }   // row B-6cfa: the window of one that is not read yet is closed, or its Stop pressed: that listing ends, as by its own row
    if (!activeSessions.has(data.sessionId) && data.backendSessionId) {
      for (const [eid, es] of activeSessions) {
        if (addressableId(es) === data.backendSessionId) { ConversationOps.noteRun(activeSessions, requestedKillId, es); data.sessionId = eid; break; }   // r15131: the restart that follows names the id it holds — what this run has, noted under it too   // row B-34bd: never a fork that waits: it shows its source's id
      }
    }
    // B-318f (主开发 r8919 / r8920): ONE END A CONVERSATION. A kill that finds a local dtach conversation's end under way JOINS it: it waits
    // for that end's answer and is answered the same, under the id it sent. It signals nothing and starts no second end (the page sends a
    // press as two frames, and re-sends one across reconnects)
    // r12010 F4: AN END THAT MEETS A MOVE's PRESS (the conversation's doors held, session._moveHold) marks the press's hold — a person's Stop
    // joining the press's end, or the press's end joining the Stop's: the press then starts nothing again (src/server/conversation-move.js)
    { const js = activeSessions.get(data.sessionId); if (js && js._ending) { if (js._moveHold && typeof js._moveHold === 'object') js._moveHold.stopMet = true; let a = null; try { a = await js._ending; } catch { a = null; } try { reply({ type: 'killed', sessionId: requestedKillId, ...(a || { resolvedId: data.sessionId, ok: false, reason: 'not-found' }) }); } catch { } return; } }
    // B-0bd4 U1 (主开发 r6796): A DIAL CHAT's TERMINATE ASKS THE AGENT FIRST — the conversation stays LISTED until the agent answers.
    // An ANSWERED refusal (its record holds no birth; its birth not read now) tears nothing down: the conversation stays as it is,
    // said by name at every press, and a later Terminate asks again. No answer, a lost link, an unreachable machine: today's road
    // (the teardown, and the unconfirmed words); an older agent (no kill-result) answers nothing — the teardown as before
    let machineGone = false;   // B-fb3d: a held terminal's machine is in the list no more
    let askSettle = null;   // …and the settle of the promise this press makes at its ask, for the answer below that finds no conversation
    let unsure = false;   // row B-ce17 (d): …and whether that its program is gone was not confirmed: the answers below say so, beside «not found» and beside «ended»
    let askedAgain = null;   // …the machine asked a second time below, where the first ask itself failed (the link lost, its agent not reached): a promise → whether it confirmed the end (round 690)
    {
      const pre = activeSessions.get(data.sessionId);
      let h0 = null;
      // its own end, begun before this press (a window's exit waits for its wrapper's record, a chat's comes at any time), may take the row while the
      // machine is asked (session-stdout finishTeardown): what was not done there is said as ever, and the answer is «not found», never that it stands
      const rowGone = () => activeSessions.get(data.sessionId) !== pre;
      // B-fb3d (主开发 r15048): A HELD TERMINAL's TERMINATE TOO — dtach on that machine holds its program (src/spawn/dial-hold.js), so the end
      // of its window ends nothing there: the machine is asked first, by the recorded pid and birth (src/server/dial-holds.js stop). Its
      // refusals are the chat's (the row stays, said by name); an answer that does not come, or a program still running after the last
      // signal, is the chat's road (the teardown, the unconfirmed words) with its end OWED, paid at the machine's next dial-in — and
      // where even that could not be recorded the row stays: never forgotten in silence
      const holds = pre && pre.mode !== 'chat' && pre.keeperSid && pre._dialDeviceId ? dialBridge?.holds : null, heldSid = holds ? String(pre.keeperSid) : '';
      const hostsHeld = !!hosts && typeof hosts.held === 'function' && hosts.held();
      if (pre && pre.host && (pre.mode === 'chat' || heldSid) && hosts && !hostsHeld) { try { h0 = hosts.get(pre.host); } catch { h0 = null; } }
      // nobody can be asked now: the machines cannot be read (remoteStop below asks once they read), or this one was removed from this hub a
      // moment ago (paid if it is paired again under its name). Its end is owed on disk; not recorded ⇒ the row stays, as below
      machineGone = !!heldSid && !hostsHeld && !h0;
      // its program's end reaches the window's own pty before the machine's answer does: the end under way owns the session (`_ending`:
      // session-stdout's onExit leaves it alone, a kill meanwhile joins it), settled by the teardown's one answer or the refusal's
      if (heldSid && !pre._ending) pre._ending = new Promise((res) => { let done = false; pre._endSettle = (a) => { if (done) return false; done = true; res(a); return true; }; });
      if (heldSid) askSettle = pre._endSettle;
      if (heldSid && (hostsHeld || machineGone) && !(await holds.owe(heldSid, pre._dialDeviceId, machineGone ? 'its machine was removed from this hub' : 'its Terminate met machines that could not be read', { by: actBy }))) {
        notifyKillUnconfirmed(pre.hostName || pre.host, { host: pre.host });
        const refusal = { type: 'killed', resolvedId: data.sessionId, ok: false, reason: rowGone() ? 'not-found' : 'not-confirmed', ...(rowGone() ? { unconfirmed: true } : {}) };
        pre._endSettle?.(refusal); pre._ending = null; pre._endSettle = null;   // a new Terminate is a new end
        try { reply({ ...refusal, sessionId: requestedKillId }); } catch { }
        return;
      }
      const heldAsk = () => holds.ending(heldSid, async () => {   // …and a Resume that finds its program meanwhile waits for all of this (row B-ce17)
        const a = await holds.stop(pre.host, heldSid, { by: actBy || undefined });
        if (a && (a.answer === 'NOBIRTH' || a.answer === 'UNREAD') && !a.left) return { ok: false, why: a.answer === 'NOBIRTH' ? 'unprovable' : 'unread', pid: a.pid, held: a };
        if (require('./spawn/dial-hold.js').stopped(a)) return { ok: true, held: a };
        return { ok: false, why: (await holds.owe(heldSid, pre._dialDeviceId, a ? a.left ? `pid ${a.pid} was left there with no terminal` : `pid ${a.pid} still ran after the last signal` : 'its machine did not answer the Terminate', { by: actBy })) ? 'owed' : 'unrecorded', held: a };
      });
      // the hub's OWN local agent road too (a local pipe conversation: device(null)) — the same question, the same words
      let askDm = null, where = '';
      if (h0 && h0.transport === 'dial') { askDm = () => hosts.deviceBounded(pre.host, 8000); where = h0.name; }
      else if (pre && !pre.host && pre.agentdSession && pre.keeperSid && hosts) { askDm = () => hosts.device(null); where = 'this machine'; }
      if (askDm) {
        const sidSafe = String(pre.keeperSid || data.sessionId).replace(/[^\w-]/g, ''), hadPty = !!pre.pty;
        let ans = null;
        // U1 cure (the round's should): ONE ask a press — the page sends a press as two frames (the id-resolving one once, the
        // acknowledged one re-sent; 2.369.16), and both meet here: the second waits on the first's ask, and only the asker SAYS a refusal
        // r7364: ONE press, ONE refusal in every timing (killPressAsk, above registerWsHandler)
        const press = typeof data.press === 'string' && /^[a-z0-9]{4,16}$/.test(data.press) ? data.press : '';
        const { asker, asking } = killPressAsk(pre, press, () => (async () => { try { if (heldSid) return await heldAsk(); const dm = await askDm(); return (await dm.killPipeSession(sidSafe)) || null; } catch (e) { console.warn('[session] terminate: the agent could not be asked first:', e.message); return null; } })());
        if (!heldSid && pre.host && asker) hosts.endOut?.(pre.host, sidSafe, asking);   // row B-a621: its window may go by itself meanwhile; a Resume that meets this run waits for its end
        try { ans = await asking; } finally { if (pre._killAsk === asking) pre._killAsk = null; }
        // the window's own end came while the machine was asked (its exit left the row to this end): no row is kept for a window that is
        // over — its program's end is owed, and the teardown goes on
        if (heldSid && ans && ans.ok === false && ans.why !== 'owed' && hadPty && !pre.pty && await holds.owe(heldSid, pre._dialDeviceId, `its window ended while its Terminate was asked (${ans.why})`, { by: actBy })) ans = { ...ans, why: 'owed' };
        if (ans && ans.ok === false && (ans.why === 'unprovable' || ans.why === 'unread' || ans.why === 'unrecorded')) {
          const nm = pre.name || sidSafe;
          const ids = { host: pre.host || 'local', conv: data.sessionId };   // B-ae8c (主开发 r12084): the notice's CODE names the machine by its registry id and the conversation by its id (its words keep the names)
          if (asker) console.warn(`[session] terminate ${data.sessionId} on ${pre.host || 'this machine'}: REFUSED by the agent (${ans.why}${ans.differs ? ', its start read and differing' : ''}${ans.pid ? ', pid ' + ans.pid : ''}) — nothing signalled${rowGone() ? '' : ', the conversation stays listed'}`);
          if (!asker) { /* the same press's second frame: answered below, said once by its asker */ }
          else if (ans.why === 'unprovable') notifyKillNoBirth(nm, where, ids);
          else if (ans.why === 'unrecorded') notifyKillUnconfirmed(where, { host: pre.host });
          else { const w = ans.differs ? PI.differsWords(nm, where, ans.pid) : PI.notReadWords(nm, where); try { ctx.serverNotice?.(`kill-not-read:${ids.host}:${ids.conv}`, w.text, { level: 'warn', i18n: w.i18n, keep: false }); } catch { } }
          const refusal = { type: 'killed', resolvedId: data.sessionId, ok: false, reason: rowGone() ? 'not-found' : ans.why === 'unprovable' ? 'no-birth' : ans.why === 'unrecorded' ? 'not-confirmed' : 'not-read', ...(rowGone() ? { unconfirmed: true } : {}) };
          if (heldSid) { pre._endSettle?.(refusal); pre._ending = null; pre._endSettle = null; }   // a new Terminate is a new end
          try { reply({ ...refusal, sessionId: requestedKillId }); } catch { }
          return;
        }
        if (ans) pre._killAnswered = ans;   // the remote stop below reads this answer, never asks twice
        // …and where the row went by itself meanwhile, no row is left for that stop to say it of: a chat's end that was not confirmed is said here, by its asker (row B-ce17 (e): one this machine's own agent holds too)
        if (!heldSid && (!ans || PI.killAnswerOutcome(ans) === 'unconfirmed')) { unsure = true; if (rowGone() && asker) notifyKillUnconfirmed(where, { host: pre.host || 'local' }); }
        // 主开发 r15881 (6): THE MARK IS LOOKED AT AGAIN — the two frames of one press wait on the one ask; the first to go on marked the end
        // meanwhile (it waits for its files), and the second joins it as a later press does, never a second teardown. Never a held terminal's:
        // its mark was made at this very ask (above), so it would wait for itself; its second frame joined at the body's head
        if (!heldSid && pre._ending && activeSessions.get(data.sessionId) === pre) return endSessionBody({ ...data, sessionId: requestedKillId }, { reply, actBy, endTree, keepFiles });
      }
      // …a held terminal's end that is not confirmed (owed) too
      if (heldSid && !pre._killAnswered?.ok) { unsure = true; if (rowGone()) notifyKillUnconfirmed(pre.hostName || pre.host, { host: pre.host }); }
    }
    { const ks = activeSessions.get(data.sessionId); if (ks && ks._bridgePort) { try { dialBridge?.close(data.sessionId); } catch { } if (ks._dialDeviceId && ks._dialReversePort) { hosts.device(ks.host).then((dm) => dm.reverseUnforward(ks._dialReversePort)).catch(() => {}); } } }
    const session = activeSessions.get(data.sessionId);
    // Reply to the REQUESTER either way (2.369.16): 'exited' only
    // reaches attached clients, so a sidebar Terminate of an unattached
    // (or already-gone) session had no acknowledgement — and the client
    // now re-sends an unacknowledged kill across reconnects (a kill
    // written to a socket the server later terminated was simply lost).
    if (session && session.host && hosts && typeof hosts.held === 'function' && hosts.held()) unsure = true;   // …nor of one whose machine cannot be asked now (remoteStop below asks it once the machines read)
    let doubt = unsure ? { unconfirmed: true } : {};
    if (!session) { try { reply({ type: 'killed', sessionId: requestedKillId, resolvedId: data.sessionId, ok: false, reason: 'not-found', ...doubt }); } catch {} }
    // 主开发 r16687 (c): a held terminal whose own end was waiting for its wrapper's record as it was pressed took its row away while its machine was
    // asked (session-stdout finishTeardown): who joined that ask (the press's second frame, another page) hears the same answer, never a wait with no end
    if (!session && askSettle) askSettle({ type: 'killed', resolvedId: data.sessionId, ok: false, reason: 'not-found', ...doubt });   // no `sessionId`: each joiner is answered under the id it asked by
    if (session) {
      console.log(`[session] killed ${data.sessionId} mode=${session.mode} backend=${session.backend || 'claude'}`);
      global.__vsEvent?.('session-killed', `${session.mode}/${session.backend || 'claude'}`);
      // (B-c134's tree helpers stand BEFORE the actor mark: they read, they kill nothing — the mark stays within reach of each kill)
      // B-c134 A CONVERSATION'S END LEAVES NOTHING OF ITS OWN RUNNING: the tree under its process is read BEFORE the first signal
      // (src/proc-identity.js treeOf — the children lists, procfs, the tree's own cost, bounded), and a moment after the teardown what of it SURVIVED hears the stop, once (the hangup reached the rest — never a
      // second signal), its grace, then by force — said in one line. Roots: the dtach master(s) of a local terminal conversation and
      // a local chat conversation's own pty process (a real node-pty) — never a pipe conversation's or an OpenCode serve's (their pty is
      // a shim: the device agent's / the serve's — the remainder), or a plain shell's (a person's `nohup` there is the person's to keep)
      const treeRoots = [];
      let treeCut = false;
      const readTree = (pid) => { const t = PI.treeOf([pid], { since: Number((PI.identityOf(pid) || {}).starttime) || 0 }); if (t.cut) treeCut = true; if (t.pruned) console.log(`[session] ${data.sessionId}: its tree walk left alone ${t.pruned} process${t.pruned === 1 ? '' : 'es'} it does not own (the hub's, another conversation's or job's, the device agent's)`); treeRoots.push(...t); };   // procfs, the tree's own cost, bounded
      const ownTree = (endTree === true || data.endTree === true) && !capsOf(session.backend).terminalOnly;   // a plain shell's leftovers are the person's (the declared row, never an id); only an end that asks (above)
      const localPty = ownTree && session.pty && Number(session.pty.pid) > 1 && session.pty.constructor && session.pty.constructor.name !== 'Object' && !session.socketPath ? Number(session.pty.pid) : 0;
      const treeName = session.name || data.sessionId;
      // cure (MUST B): what could not be ended — or a walk CUT, even when all it read has ended — is told to the PERSON through the
      // end path's notice (every page toasts it, in the person's words), the journal line kept
      const tellTree = (r, cut) => {
        const line = PI.treeLine(r, { cut }); if (line) console.log(`[session] ${data.sessionId}: its end ${line}`);   // B-ae8c: the journal names the conversation by its id (the notice below keeps its name)
        const tn = PI.treeNotice(r, { cut }, treeName);
        if (tn) { try { ctx.serverNotice?.(`tree-left:${data.sessionId}`, tn.text, { level: 2, i18n: { key: tn.key, params: tn.params } }); } catch { } }   // level 2: the page's warning toast; one key a conversation
      };
      // B-318f (主开发 r8919 / r8920): A LOCAL dtach CONVERSATION ENDS IN ITS ORDER, AND IS ANSWERED LAST. The create's HOLDER (`dtach -c`, the
      // hub's own node-pty child) forks the MASTER, which forks the WRAPPER. The release scanned once, signalled by number and answered in the
      // same turn: a master forked AFTER the scan was never signalled (its wrapper wrote its files after their removal), and a wrapper still
      // starting wrote its first record after the removal. Now the holder ends FIRST, by its identity (its hangup, as node-pty's kill sends;
      // then by force): once it is gone, what it forked exists. THEN the one scan: each master's identity and its own children (its wrapper)
      // are read before the first signal, each master hears the stop, every process named has its bound, what stands is ended by force. The
      // files go only after the waits (below). Every wait polls on a timer, never the loop's own time: each kill frame is its own handler, so
      // N ends run side by side (their wall time is one bound, never the sum). Defined here beside B-c134's helpers, CALLED below the mark.
      const localDtach = !!(session.socketPath || (session._metaUnread && session._metaUnread.socketPath)) && !session.host;   // (a listed survivor's socket is set below the mark) · a remote conversation's local half, a pipe or an OpenCode one (no socket), a tmux view: their roads as before
      const hp = session.pty && !session.pty._daemon && !session.pty._pipe && Number(session.pty.pid) > 1 ? Number(session.pty.pid) : 0;   // the hub's OWN child (a device's shim keeps its own handle's kill)
      const holderOwn = localDtach && hp > 0;
      const standingOf = (ids) => ids.filter((m) => PI.aliveIdentity(m) !== false);   // alive, or not provable either way: NOT PROVEN GONE
      // 主开发 r8995 (B-318f's full round (d)): WHERE NO /proc IS, a look is ONE awaited listing a tick for every identity still held —
      // proc-identity's processListing (one `ps` off the loop, bounded: the reader tokenVerdicts uses), compared as judge compares a `ps`
      // birth: gone when a listing that answered lacks the pid, another process when its start differs, a zombie gone; a listing that
      // failed proves nothing (standing). Where /proc is: aliveIdentity, as before (no child at all)
      const standingNow = async (ids) => {
        if (!ids.length || PI.hasProc()) return standingOf(ids);
        let rows = null; try { rows = await PI.processListing(); } catch { rows = null; }
        const norm = (t) => String(t || '').trim().replace(/\s+/g, ' ');
        return ids.filter((m) => {
          if (!m || m.lform !== 'u' || !m.lstart) return PI.aliveIdentity(m) !== false;   // a record of another form: its own reader
          if (!(rows instanceof Map) || !rows.size) return true;   // not read: NOT PROVEN GONE
          const row = rows.get(Number(m.pid));
          return !!row && norm(row.lstart) === norm(m.lstart) && !/^Z/.test(String(row.stat || ''));
        });
      };
      const endWait = async (ids, ms) => { const t0 = Date.now(), every = PI.hasProc() ? END_BOUNDS.pollMs : END_BOUNDS.noProcPollMs; let left = await standingNow(ids); while (left.length && Date.now() - t0 < ms) { await new Promise((r) => setTimeout(r, every)); left = await standingNow(left); } return left; };
      let endSettle = session._endSettle || null;   // the ending's one answer: a kill meanwhile joins it (→ true once, when it settles; false after); a held terminal's was made at its ask (above)
      // the mark of an end under way: the promise of its one answer, its settle (主开发 r8995 (a): the one end door, endSessionSettled below the body, settles
      // it by name if the body throws), the ROW's word (b)
      const markEnding = () => {
        if (!endSettle) {   // a held terminal's promise stands since its ask: whoever joined it there is answered by it
          session._ending = new Promise((res) => { let done = false; endSettle = (a) => { if (done) return false; done = true; res(a); return true; }; });
          session._endSettle = endSettle;
        }
        session._endState = 'ending';   // (b): the list's `ending` fact: every page draws «Ending…»
        // …and SAID as it is marked, by every end (主开发 r15881 (6): a remote conversation's or a socketless one's too): its pages, every list
        try { broadcastToSession(session, data.sessionId, { type: 'session-ending', sessionId: data.sessionId }); } catch { }
        try { broadcastActiveSessions(); } catch { }
      };
      // 主开发 r15881 (3): A REMOVAL THE DISK REFUSED (not «later»: a code) is TOLD TO THE PERSON, by name with the code, whenever it is answered —
      // «ended» was true, but its socket's file still stands and the next start may list the conversation as one a restart stopped
      const tellLeft = (asked, sockFirst) => { Promise.all(asked).then((rs) => {   // `sockFirst`: the first of them is the socket's file
        const refused = (r) => !!r && r.removed === false && r.why !== 'absent', left = rs.filter(refused); if (!left.length) return;
        const error = [...new Set(left.map((r) => String(r.why)).filter((w) => /^E[A-Z0-9_]+$/.test(w)))].join(', '), back = sockFirst && refused(rs[0]), name = session.name || data.sessionId;
        const key = error ? (back ? END_LEFT_REFUSED : END_LEFT_REFUSED_RECORD) : (back ? END_LEFT : END_LEFT_RECORD);
        try { ctx.serverNotice?.(`end-left:${data.sessionId}`, key.replace('{name}', () => name).replace('{error}', error), { level: 2, keep: false, i18n: { key, params: { name, error } } }); } catch { }
      }, () => { }); };
      // ROW B-6bb9: a dtach whose command line could NOT BE READ at the end (its state, an exec, a read that failed) may be this conversation's own
      // master: never signalled unread, never told as gone. It is among what still stands, and the later look below READS IT AGAIN, by its number
      // and its start: one of this conversation is ended there as the scan ends one, a stranger's falls out of what this end waits for
      let unread = [], justEnded = false;   // `justEnded`: a look signalled one and has not waited for it (a remote conversation's local half): it is looked at once more before a person is told
      const as = hp ? shortNameOf(hp) : null, what = `conversation ${data.sessionId}`;   // `as`: what the hub's own dtach child is called, read before it is ended (a dtach started through a script)
      const argvOf = (m) => (PI.hasProc() && PI.stateOf(m.pid) === 'D' ? null : procCmdline(m.pid));   // one dtach's own, its state read first
      const notReadYet = (pids) => { for (const p of pids) { const m = p > 1 && p !== hp && p !== process.pid && PI.identityOf(p); if (m) unread.push(m); } };
      /** the dtachs of THIS socket among these identities, ended (local) → what of them still stands; `named` hears each process before its first signal */
      const endDtachs = async (ids, named) => {
        const masters = [], mine = [];
        for (const mid of ids) {
          // 主开发 r8995 (c) + (d): only a dtach of THIS socket (its program DTACH_CMD's, the path its own socket argument) and its
          // children — its argv read AFTER its identity (where no /proc is, the match and the identity are two reads apart): a pid
          // handed on between them reads another program, or another start at the signal
          const argv = argvOf(mid);
          // 主开发 r9058 (2): NOT READ IS NOT GONE — an argument list that cannot be read after its identity was read (a `ps` that failed
          // or timed out where no /proc is; a read that failed where it is) is never taken for «not ours»: that process is judged as it
          // stands at the end, UNSIGNALLED — still there, the end answers not proven gone and keeps the socket (it may be the master)
          if (argv == null) { unread.push(mid); continue; }
          if (!dtachOfSocket(argv, session.socketPath, DTACH_CMD, { joined: !PI.hasProc() })) continue;
          if (ownTree) readTree(mid.pid);   // B-c134: its tree read first
          const under = new Map(), kids = PI.treeOf([mid.pid], { since: Number(mid.starttime) || 0, under }).filter((m) => under.get(m.pid) === mid.pid);   // its wrapper: the master's own children, named before the first signal
          masters.push(mid); mine.push(mid, ...kids); named.push(mid, ...kids);
        }
        for (const m of masters) PI.signalIdentity(m, 'SIGTERM', { what: `a dtach master of ${what}` });
        // r11718 U1: a wrapper that ends only after its CLI (its harness STATES that bound: wrapperEndBoundMs) is never signalled harder
        // before it has passed — else the hard signal ends the wrapper and leaves its CLI alive; every other harness waits as before
        // r11870 C6: a survivor LISTED while its files were read hands its harness here too (its record read); one whose record was not read ends as at the base
        const ownBound = (() => { try { const b = Number((harnessOf(session.backend || (session._metaUnread && session._metaUnread.backend) || 'claude') || {}).wrapperEndBoundMs); return b > 0 ? b : 0; } catch { return 0; } })();
        let left = await endWait(mine, Math.max(END_BOUNDS.namedMs, ownBound));
        if (left.length) { for (const m of left) PI.signalIdentity(m, 'SIGKILL', { what: `a process of ${what}` }); left = await endWait(left, END_BOUNDS.namedHardMs); }
        return left;
      };
      const endLocalDtach = async () => {   // → the identities still standing ([] = every process it named is proven gone)
        const named = [], standing = [];
        markEnding();   // MARKED (a kill meanwhile joins it, at the body's head) and SAID before the first wait
        try {
          // the holder: the create's record of its own child, read at the spawn; else (a restored or re-attached pty) read now off the handle the hub holds
          // 主开发 r8995 (B-318f's full round, MUST 2): that read is KEPT on the conversation (a later end judges the record: gone or
          // recycled, never signalled). 主开发 r9058 (its other half): a handle whose holder was proven gone — or read gone — is LET GO:
          // taken OFF the row, as the exit ladder does when it sees an exit. No door reaches it then — the hub's stop (bridge-watch
          // endAttachPtys), the re-attach (session-stdout reattachLocalPty), a later end — whose number may name a stranger by then
          // (node-pty's kill is a hangup by that number alone); the end's own reads go by the kept identity
          const letGo = () => { if (session.pty && Number(session.pty.pid) === hp) session.pty = null; };
          const holder = holderOwn ? (session._holderId && Number(session._holderId.pid) === hp ? session._holderId : PI.identityOf(hp)) : null;
          if (holder) session._holderId = holder;
          else if (holderOwn) letGo();
          if (holder) {
            PI.signalIdentity(holder, 'SIGHUP', { what: `the holder of ${what}` });
            let left = await endWait([holder], END_BOUNDS.holderMs);
            if (left.length) { PI.signalIdentity(holder, 'SIGKILL', { what: `the holder of ${what}` }); left = await endWait(left, END_BOUNDS.holderHardMs); }
            if (!left.length) letGo();   // proven gone: its handle is let go (off the row)
            standing.push(...left);
          }
          const found = await pidsMatchingCmdline(session.socketPath, { program: DTACH_CMD, named: [as] });
          notReadYet(found.unread);   // B-6bb9: may be this conversation's master: judged as it stands at the end, never signalled here
          const ids = found.filter((dpid) => dpid > 1 && dpid !== hp && dpid !== process.pid).map((dpid) => PI.identityOf(dpid)).filter(Boolean);   // their identities NOW, in the scan's own pass: signalled only while each is still that process
          standing.push(...(await endDtachs(ids, named)));
          if (unread.length) standing.push(...(unread = await standingNow(unread)));   // r9058 (2): its argv not read — judged as it stands, never signalled
        } catch (e) { console.warn(`[session] ${data.sessionId}: its end's order broke (${(e && e.message) || e}) — what it named is judged as it stands`); for (const m of await standingNow([...named, ...unread])) if (!standing.includes(m)) standing.push(m); }
        return standing;
      };
      // a remote conversation's LOCAL half (its dtach runs the ssh) keeps its one-turn road: the scan, each master signalled in the same pass. For a
      // terminal over ssh that master is all that ends the far program, so one that could not be read is no end told as done (B-6bb9): it is what
      // still stands, the row, the socket and the record stay, and the later look reads it again → those identities
      const remoteOwn = (argv) => argv.join('\0').includes(session.socketPath);   // as its scan matches one
      const endRemoteMaster = (m) => { if (ownTree) readTree(m.pid); PI.signalIdentity(m, 'SIGTERM', { what: `a dtach master of ${what}` }); };   // B-c134: its tree read first · B-318f: signalled by its identity, never by a bare number
      const endRemoteHalf = async () => {
        try {
          // Find the dtach process by socket path and kill it. THE
          // PROCESS READER answers this — `pgrep -f` is a fork, and a
          // fork is paid by THIS process in proportion to its own RSS
          // (measured: 2.0 ms of blocked loop at 58 MB, 69.4 ms at
          // 1,564 MB, plus `pgrep`'s own ~85 ms walk of a 3,400-process
          // /proc). This is the kill path, i.e. the incident's own
          // trigger, so where /proc exists it starts no child at all:
          // B-6bb9: and it reads the command line of a dtach alone, a slice of
          // the processes a turn: a row is signalled by the start read WITH it.
          const found = await pidsMatchingCmdline(session.socketPath, { program: DTACH_CMD, named: [as] });
          notReadYet(found.unread);
          for (const dpid of found) {
            if (!dpid || dpid === session.pty?.pid) continue;
            const mid = PI.identityOf(dpid), start = found.starts.get(dpid);
            if (mid && (start === undefined || mid.starttime === start)) endRemoteMaster(mid);
          }
          if (unread.length) unread = await standingNow(unread);
          const pids = unread.map((m) => Number(m.pid));
          if (pids.length) console.warn(`[session] ${data.sessionId}: a dtach process could not be read at its end (pid ${pids.join(', ')}) — if it is this conversation's own, its local half still runs, and what it holds on the other machine with it`);
        } catch {}
        return [...unread];
      };
      /** the later look's reading of what was not read: → what of it still stands (B-6bb9: read again, never only asked whether it lives) */
      const readAgain = async () => {
        const ids = unread; unread = [];
        if (localDtach) return [...(await endDtachs(ids, [])), ...unread];
        const signalled = [];
        for (const m of ids) { const argv = argvOf(m); if (argv == null) unread.push(m); else if (remoteOwn(argv)) { endRemoteMaster(m); signalled.push(m); } }
        justEnded = signalled.length > 0;
        return [...signalled, ...unread];
      };
      // B-c134: what of the trees read so far still runs a moment after their roots were ended → ended, and said
      const lookAtTrees = () => {
        const roots = treeRoots.splice(0), cut = treeCut; treeCut = false;
        if (!roots.length && !cut) return;   // cure 2 (its reading): a walk cut before its first row still speaks
        const t = setTimeout(() => {
          const left = roots.filter((m) => PI.aliveIdentity(m) === true);
          if (!left.length && !cut) return;
          (left.length ? PI.endTree(left, { graceMs: 5000 }) : Promise.resolve({ ended: [], left: [], stale: 0 })).then((r) => tellTree(r, cut)).catch(() => { });
        }, 3000);
        t.unref?.();
      };
      ConversationOps.noteRun(activeSessions, data.sessionId, session);   // 主开发 r15027: what this run had, for the restart that names it (memory only)
      // B-b79a: WHAT WAITED WITH ITS WRAPPER is given back at this end too, by the wrapper's own file: read once a local one is gone (its last word is in it); a remote conversation's local
      // half before its signal — no wait stands between that signal and the row's end
      const putback = require('./server/queue-putback.js'), waitedNow = () => putback.leftOnFile(BUFFERS_DIR, (session._metaUnread && session._metaUnread.id) || data.sessionId);
      const gaveBack = (waited) => { const putBack = putback.create({ getSyncStore, activeSessions }).atEnd(session, (session._metaUnread && session._metaUnread.id) || data.sessionId, waited); return putBack ? { putBack } : {}; };   // → for the `exited` frame
      try { require('./server/unexpected-exit.js').endedByHand(session, data.sessionId); } catch { }   // row B-f271
      session._exitAsked = { by: 'terminate', at: Date.now() }; // B-f698: the record names the actor (this case deletes the session before onExit — the belt)
      endTraces(data.sessionId); // r5 N: the conversation's end — its copies leave every desktop's dedup trace
      // Cancel any pending delayed-SIGINT from a recent interrupt — after
      // kill, the childPid may be reused by an unrelated process
      if (session._interruptTimer) { clearTimeout(session._interruptTimer); session._interruptTimer = null; }
      if (session._metaUnread) { session.socketPath = session._metaUnread.socketPath; session.sockName = session._metaUnread.sock; sayUnreadStop(session); }   // r3245 (1) / r3749: a listed unread conversation (sayUnreadStop)
      // Kill the dtach session process (which kills claude as its child)
      // The dtach process is the parent of our attach PTY's target
      let standing = [];   // B-318f: what the end named and could not prove gone
      const going = [];   // 主开发 r15711: the socket's file, then the record — asked in this order of the store writer's ONE lane, never on the loop; the word to the page waits for them (below)
      let waited = null;
      if (session.socketPath) {
        if (!localDtach) markEnding();   // 主开发 r15881 (6): before its first wait too — a second press joins, its terminal's exit starts no teardown of its own
        if (!localDtach) waited = await waitedNow();
        if (localDtach) standing = await endLocalDtach(); else standing = await endRemoteHalf();   // B-318f: both above (a local one waits, a remote one's local half does not)
        if (localDtach && !standing.length) waited = await waitedNow();
        if (!standing.length) going.push(removeOffLoop(session.socketPath, `${data.sessionId}: its socket's file`));   // 主开发 r8995 (MUST 1): only once nothing stands — else its later look
      }
      if (localPty) readTree(localPty);   // B-c134: read before the pty's kill
      lookAtTrees();
      if (session.pty && !holderOwn) session.pty.kill();   // B-318f: a local dtach conversation's holder was ended by its identity, first (above)
      if (session.sockName && !standing.length) going.push(deleteSessionMeta(session.sockName));   // 主开发 r8995 (MUST 1): the record as the socket
      // Clean up wrapper buffer files — THE ONE LIST (src/server/wrapper-files.js, lane human-cli r5): .buf, .json, and the
      // .receipts a wrapper killed past its own exit handler leaves (off the loop). B-318f: only once every process the end named is
      // proven gone — a conversation NOT PROVEN GONE keeps them (no file is removed under a writer that may live); its later look takes them
      const dropFiles = () => {
        removeWrapperFiles(BUFFERS_DIR, data.sessionId, { of: session });
        if (session._metaUnread && session._metaUnread.id) removeWrapperFiles(BUFFERS_DIR, session._metaUnread.id);   // r6695 (6): a survivor listed while its files were read is named by its SOCKET; its own wrapper files carry the id its record names
      };
      if (!standing.length && !keepFiles) dropFiles();   // r11718 U2: a move's end hands them to its judge (keepFiles)
      // Per-session agentd attach cfg (0600 — vsht_ host token + full
      // spawn command) accumulated forever (audit #16/#53). The path is
      // derivable, so a restart-restored session (in-memory field lost)
      // still gets its cfg removed.
      {
        const cfgF = session._agentdCfgFile
          || (agentdRemote && path.join(agentdRemote.agentdDir, 'session-' + ((session._metaUnread && session._metaUnread.id) || data.sessionId) + '.json'));
        if (cfgF) removeOffLoop(cfgF, `${data.sessionId}: its attach config`);
      }
      // Remote CHAT sessions (2.124.0): claude runs DETACHED on the host
      // under vibespace-remote-keeper — killing the local pipeline no
      // longer kills it. Stop it remotely (best-effort, async) and bust
      // the host's discovery cache so the sidebar updates on next poll.
      // the B-f276 remainder's cure (主开发 23:20Z): while the paired machines cannot be read, the remote stop is OWED — said to the
      // person by name now (never «ended» in silence while the agent there runs on), and run once the machines read (hosts.whenRead)
      const remoteStop = () => { if (machineGone) return notifyKillUnconfirmed(session.hostName || session.host, { host: session.host }); if (session.host && hosts) {   // removed: owed above, said once here
        try {
          const h = hosts.get(session.host);
          if (h.transport === 'dial') {
            // Dial device: the ssh teardown below throws for dial (no ssh
            // fields) and used to be SWALLOWED — the device-side claude
            // survived every terminate and a later resume raced it
            // (double JSONL writers, the B-4058 class). Kill the daemon
            // pipe session + drop the agent token over the device link.
            if (session.mode === 'chat') {
              // the pipe sid ≠ webui id for attach-adopted sessions
              const sidSafe = String(session.keeperSid || data.sessionId).replace(/[^\w-]/g, '');
              // BOUNDED + CONFIRMED (2.271.0 T1-3): an unbounded
              // device() could hang the teardown forever, and BOTH legs
              // were swallowed — an unconfirmed kill left the device-side
              // claude alive while the UI said "terminated" (the
              // double-writer precursor). Tell the user when we could not
              // confirm; the sidebar re-discovery then shows the truth.
              let heard = null; if (!session._killAnswered) askedAgain = new Promise((r) => { heard = r; });
              const over = hosts.deviceBounded(session.host, 8000, { by: actBy }).then(async (dm) => {
                // B-0bd4 U0: an agent that says 'kill-result' ANSWERS (PI.killAnswerOutcome): a refusal for a record with no birth is
                // said by name, never «stopped»; an unread birth, no answer or a lost link: it may run on (the unconfirmed words); an
                // older agent answers nothing — as before
                let outcome = 'unconfirmed';
                // B-0bd4 U1: the answer the Terminate asked for FIRST (above) is read here — the agent is never asked twice
                try { outcome = PI.killAnswerOutcome(session._killAnswered || await dm.killPipeSession(sidSafe)); } catch (e) { console.warn('[dial] kill-pipe-session failed:', e.message); }
                heard?.(outcome === 'stopped');
                try { await dm.runCmd('sh', ['-c', 'rm -f "$HOME/.vibespace/bin/.tok-$1"', 'sh', sidSafe], { timeoutMs: 10000, by: actBy || 'system:session-end' }); } catch {}   // r13927 S0 (b): the id as sh's argument, never text
                try { hosts.invalidateDiscovery(session.host); } catch {}
                if (outcome === 'no-birth') { console.warn(`[dial] kill-pipe-session ${sidSafe} on ${session.host}: refused — its record has no birth, not signalled`); notifyKillNoBirth(session.name || sidSafe, h.name, { host: session.host, conv: data.sessionId }); }
                else if (outcome !== 'stopped') notifyKillUnconfirmed(h.name, { host: session.host, outcome });   // B-ae8c step two (E11): the outcome, by its code
              }).catch((e) => { console.warn('[dial] terminate teardown unreachable:', e.message); notifyKillUnconfirmed(h.name, { host: session.host }); heard?.(false); });
              // row B-a621: …and so does one pressed now, with the row gone. That agent answers at its first signal; its second, by force, comes 2.5 s after it (agentd.js pipeSessions.kill)
              hosts.endOut?.(session.host, sidSafe, over.then(() => new Promise((r) => { setTimeout(r, 3000).unref(); })));
            } else {
              // B-fb3d: a held terminal's answer was asked FIRST (above) and is told here; the stop that waited for the machines to read
              // is asked now. Nothing recorded there (NONE, BARE): the window's end was the program's, as before
              const holds = session.keeperSid && session._dialDeviceId ? dialBridge?.holds : null;
              const told = (a, stoppedNow) => {
                if (a && a.answer === 'RECYCLED') sayKillWithheld(`REFUSED:${a.pid}:pid-recycled`, h.name, session);
                else if (a && a.answer === 'NOBIRTH') notifyKillNoBirth(session.name || data.sessionId, h.name, { host: session.host, conv: data.sessionId });
                else if (!stoppedNow) notifyKillUnconfirmed(h.name, { host: session.host, outcome: a ? a.answer.toLowerCase() : 'no-answer' });
              };
              if (holds && session._killAnswered) told(session._killAnswered.held, session._killAnswered.ok === true);
              else if (holds) holds.ending(String(session.keeperSid), async () => {
                const a = await holds.stop(session.host, String(session.keeperSid), { by: actBy || undefined });
                const ended = require('./spawn/dial-hold.js').stopped(a);
                if (ended) await holds.forget(String(session.keeperSid), session._dialDeviceId); else await holds.owe(String(session.keeperSid), session._dialDeviceId, 'its stop was not confirmed', { by: actBy });
                told(a, ended);
              }).catch((e) => console.warn(`[dial] the stop of ${data.sessionId} broke: ${(e && (e.code || e.name)) || 'error'}`));
              setTimeout(() => { try { hosts.invalidateDiscovery(session.host); } catch {} }, 2000);
            }
          } else if (session.mode === 'chat') {
            // Mechanism-agnostic teardown (2.219.0): _agentdSession used
            // to pick ONE branch, but the flag wasn't restored across
            // restarts — a restored agentd session's keeper-stop was a
            // silent no-op and the remote claude ran on (double-writer
            // class). Both shapes no-op harmlessly when inapplicable.
            // agentd-ADOPTED sessions run under the pipe sid = keeperSid,
            // NOT the webui id — the state-file leg used to read
            // sessions/<webui-id>.json (never exists for adopted) and the
            // remote claude survived every Terminate (B-b87b; mirrors the
            // dial branch's sidSafe above). The keeper leg is a harmless
            // no-op for agentd sids, kept for legacy keeper sessions.
            const sshSidSafe = String(session.keeperSid || data.sessionId).replace(/[^\w-]/g, '');
            // B-5ee1: the meta's childPid is signalled only while its recorded birth (agentd's startTime) names
            // it — vs_same_proc, the sh twin; a mismatch prints REFUSED:<pid>:<why> and kills nothing (the keeper
            // stop prints its own); B-0bd4 U1: a birth-less meta whose pid answers prints UNPROVEN:<pid> and is NEVER signalled
            // 主开发 r13927 S0 (b): A VALUE A REQUEST NAMES NEVER BECOMES TEXT OF A COMMAND — the far sh reads the Terminate's FIXED text
            // (PI.sshTerminateScript) on its standard input and takes the session's ids as its ARGUMENTS — the keeper's (the state file and
            // the keeper take it) and the conversation's own (主开发 r13928: its token file, shipped at an attach too), each stripped,
            // encoded by the one builder (src/remote-command.js ARGV_SCRIPT runs «sh -s -- <keeper's> <own>»); the client's sessionId, raw,
            // no longer reaches the token files' removal. r13955 (1): the END-OF-OPTIONS word — an id keeps a leading dash through the strip, and
            // without it the far sh read «-e» or «-x» as its own option: the first argument was then the wrong one and a token file stayed
            const RCT = require('./remote-command.js'), convSafe = String(data.sessionId).replace(/[^\w-]/g, '');
            let over = () => { }; hosts.endOut?.(session.host, sshSidSafe, new Promise((r) => { over = r; }));   // row B-a621: a Resume that meets this run waits for its end
            const termChild = execFile('ssh', [...hosts.sshArgs(h), '--', RCT.remoteCommand(RCT.ARGV_SCRIPT, ['sh', '-s', '--', sshSidSafe, convSafe])],
              { env: hosts.sshEnv(), timeout: 15000 }, (err, stdout) => {
                if (err) setTimeout(over, 3000).unref(); else over();   // …as on a paired machine: this side gave up, and the far one may be between its two signals still
                try { hosts.invalidateDiscovery(session.host); } catch {}
                try { sayKillWithheld(stdout, h.name, session); } catch {}
                // ssh leg failed (host lag/down) — the remote claude may
                // still be running; say so instead of silently claiming
                // the terminate worked (2.271.0 T1-3).
                if (err) { console.warn('[remote] terminate teardown failed:', err.message); notifyKillUnconfirmed(h.name, { host: session.host }); }
              });
            if (termChild && termChild.stdin) { termChild.stdin.on('error', () => { }); termChild.stdin.end(PI.sshTerminateScript() + '\n'); }   // r13927 S0 (b): the fixed text on stdin
          } else {
            setTimeout(() => { try { hosts.invalidateDiscovery(session.host); } catch {} }, 2000);
          }
        } catch {}
      } };
      if (session.host && hosts && typeof hosts.held === 'function' && hosts.held()) {
        if (session.mode !== 'chat' && session.keeperSid && session._dialDeviceId) notifyKillUnconfirmed(session.hostName || session.host, { host: session.host });   // B-fb3d: its end is owed on disk — a restart forgets nothing
        else notifyKillHeld(session.hostName || session.host, { host: session.host, conv: data.sessionId });   // B-ae8c step two (E8): the conversation by its id, for the journal
        if (typeof hosts.whenRead === 'function') hosts.whenRead(remoteStop, `the remote stop of conversation ${data.sessionId}`, `stop:${data.sessionId}`, { onLetGo: () => notifyKillLetGo(session.name || data.sessionId, session.hostName || session.host, { host: session.host, conv: data.sessionId }) });   // keyed: a Terminate pressed again waits ONCE; 主开发 04:33Z (3): one LET GO is told, by name
      } else remoteStop();
      // R6: a LOCAL daemon pipe session has no dtach socket — kill the
      // daemon-side child explicitly (mirrors the dial branch's shape)
      // row B-ce17 (e): its end not confirmed ⇒ said, as of a chat another machine's agent holds
      const ownAnswer = (a) => { const o = PI.killAnswerOutcome(a); if (o === 'no-birth') notifyKillNoBirth(session.name || data.sessionId, 'this machine', { host: 'local', conv: data.sessionId }); else if (o !== 'stopped') notifyKillUnconfirmed('this machine', { host: 'local' }); return o === 'stopped'; };
      if (!session.host && session.agentdSession && session.keeperSid && session._killAnswered) ownAnswer(session._killAnswered);
      if (!session.host && session.agentdSession && session.keeperSid && !session._killAnswered) {   // B-0bd4 U1: asked first above ⇒ never twice
        try { askedAgain = hosts.device(null).then((dm) => dm.killPipeSession(session.keeperSid)).then(ownAnswer, () => ownAnswer({ ok: null, why: 'no-answer' })); } catch { ownAnswer({ ok: null, why: 'no-answer' }); }
      }
      // B-574d (主开发 r15711, WAY A): THE WORD TO THE PAGE WAITS FOR THOSE TWO TO BE GONE, two seconds at most — and only that word: the stop of
      // what runs elsewhere was asked above (主开发 r15881 (1): a hub stopped inside this wait would have left it running, asked by nobody). A hub
      // killed hard before then has told nobody «ended»; past the bound (a disk that stands) the page is told all the same and the removals go on
      // in their lane; a stop finishes them inside its own bound, else it leaves what a hard kill leaves (docs/kb-file-structure.md). Every end
      // carries the mark while it waits (marked at its first wait, above; one with no socket, here): its own terminal's exit starts no second
      // teardown, a kill meanwhile joins it. A removal REFUSED (the disk says no, not «later») is told to the person (tellLeft)
      tellLeft(going, !!session.socketPath && !standing.length);
      // round 690: the answer to that second ask, where it comes within the same two seconds, is the one that is told: a doubt the machine has settled is told to nobody
      const wordBy = Date.now() + END_BOUNDS.goneMs, inTime = async (p) => { let late = null; try { return await Promise.race([p, new Promise((r) => { late = setTimeout(r, Math.max(0, wordBy - Date.now()), false); })]); } catch { return false; } finally { clearTimeout(late); } };   // ONE bound for both waits; a wait that breaks ends no end
      if (unsure && askedAgain) { if (session._endState !== 'ending') markEnding(); if (await inTime(askedAgain)) doubt = {}; }
      if (going.some((g) => g && typeof g.then === 'function')) {
        if (session._endState !== 'ending') markEnding();   // by the word: a held terminal's promise is older than its word
        const gone = await inTime(Promise.all(going).then(() => true));
        if (!gone) console.warn(`[session] ${data.sessionId}: its socket's file and its record are not gone after ${END_BOUNDS.goneMs / 1000} s (the storage is slow) — its end is told now, the removal goes on off the loop`);
      }
      // Tell every attached client the session ended (windows flip to the
      // read-only view). This must happen HERE, deterministically: we
      // delete the session from activeSessions right below, and the pty's
      // async onExit starts with `if (!activeSessions.has(id)) return`
      // (the 46de4ec stale-PTY guard) — so relying on onExit to emit
      // Teardown watchers/normalizers HERE: onExit early-returns once
      // the session leaves activeSessions (stale-PTY guard), so killed
      // sessions leaked every subagent fs.watch + retry timer +
      // normalizer + buffered subagent messages (audit round-2, high).
      if (session.subagentWatchers) {
        for (const [, entry] of session.subagentWatchers) {
          try { entry.watcher?.close(); } catch {}
          if (entry.retry) clearTimeout(entry.retry);
        }
        session.subagentWatchers.clear();
      }
      session._subNormalizers?.clear?.();
      if (session._normalizer) session._normalizer.listeners.length = 0;
      session.subagentBuffers = null;
      session.subagentEmittedUuids = null;
      try { require('./server/input-road.js').heldEnds(session); } catch { }   // row B-b4bf: a typed line that still waits in the hub went to nobody, and its asker hears it (onExit's own teardown never runs here)
      // what the session held goes with it, then its row — after the answer (B-318f: a conversation NOT PROVEN GONE runs this at its later look)
      const finish = () => {
        try { if (session._accountId && accounts?.get?.(session._accountId)?.type === 'pooled') accounts.dropSessionPoolLink(session._accountId, data.sessionId, (f) => removeOffLoop(f, `${data.sessionId}: its pool link`)); } catch { }   // 主开发 r15881: its file off the loop too, the start's sweep takes one that stays
        try { if (session._accountId && accounts?.get?.(session._accountId)?.type !== 'pooled') accounts?.leftGonePool?.(session._accountId, data.sessionId, [...activeSessions].filter(([k, x]) => x !== session && k !== data.sessionId && x && x._accountId === session._accountId).map(([k]) => k), (f) => removeOffLoop(f, `${data.sessionId}: the link of a pool that is gone`)); } catch { }   // row B-6631: it ran on a pool that was taken apart under it — its link goes now, the pool's folder with the last one
        try { require('./server/window-standing.js').current().ended(data.sessionId, session); } catch { }   // row B-0848: a conversation it was not proven to have left is let go first
        try { require('./server/helper-asks').forget(session); } catch { } // lane S1 verify r1: a killed parent's helper asks wait for nobody — timers cleared, For-you items resolved
        try { require('./server/main-asks').forget(session); } catch { } // lane parked-ask-inbox: a killed conversation's own asks — items resolved
        // lane queued-is-not-woke round 3: the kill road removes the session BEFORE its pty exits (session-stdout's teardown never
        // reaches the ladder) — the frames its wrapper held are handed back AT THE ACT (returned only on evidence newer than its last turn start)
        try { const qc = session.claudeSessionId || session.backendSessionId; if (qc) getDeliver()?.noteProcessGone?.(qc, 'the conversation was terminated'); } catch { }
        try { require('./server/journal-head.js').endLife(session); } catch { }   // B-54e3 round 395 R7: its kept head's life ends with it
        try { require('./server/interactive-road.js').ended(session); } catch { }   // row B-1c52: its pages hear the end, and nothing waits for its wrapper any more
        require('./server/turn-log.js').gone(session);   // the turn that ran was cut
        try { getExitProxy()?.onSessionEnd?.(session, data.sessionId); } catch { } // verify-r2: its exit pairs are dropped with their connections, its waiting asks settled
        activeSessions.delete(data.sessionId);
        refreshWebuiPids();
        broadcastActiveSessions();
      };
      if (standing.length) {
        // B-318f: NOT PROVEN GONE — something the end named still stands after its end by force (or cannot be read either way). The answer
        // says so with the pids alone (the asking page tells the person); the row, its SOCKET, its RECORD and the wrapper's files are KEPT
        // (主开发 r8995, B-318f's full round, MUST 1: the socket is the conversation — a master that stands is reached by it, and a start
        // lists it again), and a LATER LOOK reads those identities again: all gone, the socket, the record and the files go, the pages hear
        // 'exited' and the row goes; still there when the look ends, the person is told ONCE where notices are read (by name, with the
        // pids), the row stays marked «ended, not proven gone» (the list's `ending` fact) and a new Terminate is a new end. A kill
        // meanwhile joins this answer
        const pids = standing.map((m) => Number(m.pid)), answer = { type: 'killed', resolvedId: data.sessionId, ok: false, reason: 'not-proven-gone', pids };
        console.warn(`[session] ${data.sessionId}: ended, but ${pids.length} of its processes are not proven gone (pid ${pids.join(', ')}) — its row, its socket and its files are kept, looked at again every ${END_BOUNDS.lookEveryMs / 1000} s for ${END_BOUNDS.lookForMs / 1000} s`);
        session._endState = 'not-proven-gone';
        try { reply({ type: 'killed', sessionId: requestedKillId, ...answer }); } catch { }
        if (endSettle) endSettle(answer);
        try { broadcastActiveSessions(); } catch { }
        // (d): each look ONE awaited read of every identity (standingNow) — never two at once; (a): a throw in it clears the end, said
        let looking = false;
        const since = Date.now(), look = setInterval(() => {
          if (looking) return;
          if (activeSessions.get(data.sessionId) !== session) { clearInterval(look); return; }
          looking = true;
          standingNow(standing).then(async (left) => {
            const again = left.filter((m) => unread.includes(m));
            if (again.length) { unread = again; left = left.filter((m) => !again.includes(m)).concat(await readAgain()); lookAtTrees(); }   // B-6bb9: what was not read is read again
            standing = left;
            const waited = left.length ? null : await waitedNow();
            looking = false;
            if (activeSessions.get(data.sessionId) !== session) { clearInterval(look); return; }
            const ended = justEnded; justEnded = false;
            if (!left.length) {
              clearInterval(look);
              // 主开发 r9058 (4): ALL GONE — the row's word «not proven gone» is no longer true from here, whatever a step below meets; each
              // step is its own try, and one that broke is said ONCE where notices are read (by name, with what broke), never only in the journal
              session._endState = null;
              console.log(`[session] ${data.sessionId}: what its end left is gone now — its socket, its record, its files and its row go`);
              const broke = [];
              const last = [];
              try { if (session.socketPath) last.push(removeOffLoop(session.socketPath, `${data.sessionId}: its socket's file`)); } catch (e) { broke.push(e); }   // MUST 1: the socket and the record only now, in this order, off the loop (r15711) — its press was answered long ago: nothing waits for them
              try { if (session.sockName) last.push(deleteSessionMeta(session.sockName)); } catch (e) { broke.push(e); }
              tellLeft(last, !!session.socketPath);
              try { dropFiles(); } catch (e) { broke.push(e); }
              session._resumeLoad = null;   // r12897 B3: the session's own end clears a resume's loading fact (the pages clear its line on «exited»)
              try { getDeliver()?.noteLoadGone?.(session); } catch { }   // r13238 (2): the frames that load held are given back now, once
              try { broadcastToSession(session, data.sessionId, { type: 'exited', sessionId: data.sessionId, reason: 'terminated', ...gaveBack(waited) }); } catch { }
              try { finish(); } catch (e) { broke.push(e); }
              if (broke.length) {
                const name = session.name || data.sessionId, error = broke.map((e) => String((e && e.message) || e)).join('; ');
                console.warn(`[session] ${data.sessionId}: its processes are gone, but clearing what it left broke (${error}) — told once where notices are read`);
                if (activeSessions.get(data.sessionId) === session) { session._ending = null; session._endSettle = null; }   // a row the step left: a new Terminate is a new end
                try { ctx.serverNotice?.(`end-clean-broke:${data.sessionId}`, END_CLEAN_BROKE.replace('{name}', name).replace('{error}', error), { level: 2, keep: false, i18n: { key: END_CLEAN_BROKE, params: { name, error } } }); } catch { }
                try { broadcastActiveSessions(); } catch { }
              }
            } else if (Date.now() - since >= END_BOUNDS.lookForMs && !ended) {
              clearInterval(look);
              session._ending = null; session._endSettle = null;   // a new Terminate is a new end (the row keeps its word)
              const still = left.map((m) => Number(m.pid)), name = session.name || data.sessionId;
              console.warn(`[session] ${data.sessionId}: still not proven gone after ${END_BOUNDS.lookForMs / 1000} s (pid ${still.join(', ')}) — its row, its socket and its record stay (a start lists it again), its files for the age sweep; told once where notices are read`);
              // (b) THE LOOK NEVER GIVES UP SILENTLY: said ONCE to the person, by name and pids (level 2: the page's warning toast; never a
              // key kept for the hub's life — each look gives up once, and a later end's look is a new word)
              const params = { name, n: still.length, pids: still.join(', ') };
              try { ctx.serverNotice?.(`end-not-gone:${data.sessionId}`, END_NOT_GONE.replace('{name}', name).replace('{n}', String(still.length)).replace('{pids}', params.pids), { level: 2, keep: false, i18n: { key: END_NOT_GONE, params } }); } catch { }
              try { broadcastActiveSessions(); } catch { }
            }
          }).catch((e) => {
            looking = false; clearInterval(look);
            session._ending = null; session._endSettle = null;
            console.warn(`[session] ${data.sessionId}: its later look broke (${(e && e.message) || e}) — the end is cleared (a new Terminate is a new end), its row, socket and record kept`);
          });
        }, END_BOUNDS.lookEveryMs);
        look.unref?.();
        return;
      }
      // 'exited' silently broke terminate-from-sidebar.
      session._resumeLoad = null;   // r12897 B3: the session's own end clears a resume's loading fact (the pages clear its line on «exited»)
      try { getDeliver()?.noteLoadGone?.(session); } catch { }   // r13238 (2): the frames that load held are given back now, once
      try { broadcastToSession(session, data.sessionId, { type: 'exited', sessionId: data.sessionId, reason: 'terminated', ...gaveBack(waited) }); } catch { }   // 主开发 r9058 (5): a throw here never reads «may still be running» — all of it is gone
      try { reply({ type: 'killed', sessionId: requestedKillId, resolvedId: data.sessionId, ok: true, ...doubt }); } catch {}
      if (endSettle) endSettle({ type: 'killed', resolvedId: data.sessionId, ok: true, ...doubt });   // B-318f: a kill that joined is answered the same
      finish();
    }
  };
  // B-318f (主开发 r8995, B-318f's full round (a)): THE END's PROMISE ALWAYS SETTLES. A throw anywhere after an end's mark (a wait, a file,
  // a teardown step) answers the press BY NAME — {ok:false, reason:'end-broke'} — and every kill joined to it the same, and clears the
  // mark and the row's word (a new Terminate is a new end): never a wait that does not end. A throw with no end pending: as before
  const endSessionSettled = async (data, o = {}) => {
    const asked = data && data.sessionId;
    try { return await endSessionBody(data, o); } catch (e) {
      const sid = data && data.sessionId, s = activeSessions.get(sid), answer = { type: 'killed', resolvedId: sid, ok: false, reason: 'end-broke' };
      if (!(s && typeof s._endSettle === 'function' && s._endSettle(answer))) throw e;
      console.warn(`[session] ${sid}: its end broke after its mark (${(e && e.message) || e}) — answered by name (end-broke), the end cleared`);
      s._ending = null; s._endSettle = null; s._endState = null;
      try { if (typeof o.reply === 'function') o.reply({ type: 'killed', sessionId: asked, ...answer }); } catch { }
      try { broadcastActiveSessions(); } catch { }
      return undefined;
    }
  };
  const byOfWs = (ws) => ({ kind: 'human', actBy: ws && typeof ws._actBy === 'string' ? ws._actBy : null, ...(ws && ws._personPage === true ? { personPage: true } : {}) }); // a browser sign-in's subject (device-audit byOfReq); personPage: a person's own page (personOfUpgrade — B-87fd r6166 (3))
  const convOpsOwn = {
    handleCreate, endSession: endSessionSettled, activeSessions, getSessionKey, WS_OPEN,   // B-318f (a): the body, its end always settled
    deviceOf: (hostId) => (hosts && typeof hosts.connectedDevice === 'function' ? hosts.connectedDevice(hostId) : null),   // settleBegun: the machine's link as it stands, never a connect
    keepBegun: (s) => { if (s.sockName) writeSessionMeta(s.sockName, { ...(readSessionMeta(s.sockName) || {}), begunId: s._begunId }, { durable: true }); },
    keepStart: (s, facts, id) => void patchSessionMeta(s.sockName, facts, { owner: id, durable: true }),   // row B-16eb: what a start owes its groups, and what is known of whose conversation the window shows (the store tries again and says so)
    listChanged: broadcastActiveSessions,   // …an answer landed: the list's ONE notify point runs the birth pass, then tells the pages
    hubPress: (data, o) => hubPress(data, o),   // row B-5418: a model, an effort, a mode and a stop that no page sends
    rename: (data) => ConversationOps.renameSession({ activeSessions, setCustomName, writeSessionMeta, readSessionMeta, broadcastActiveSessions, getSessionKey }, data),
  };
  require('./server/mode-notes.js').wire({ keep: convOpsOwn.keepStart });   // (what of a mode is not answered yet, into that session's record)
  ConversationOps.provide(convOpsOwn); // the routes' and the automation engine's seams reach THIS server's create / rename / end
  const convOps = ConversationOps.forDeps(convOpsOwn);

  // Shared by the dial + ssh terminate legs: a kill we could not confirm on
  // the machine must reach the USER (静默失败零容忍), not just the log.
  /** A WITHHELD signal reaches the user where the kill was asked (B-5ee1, the no-silent-failures law): the remote
   *  shell / keeper stop printed REFUSED:<pid>:<why> — that pid now names another process, so nothing was signalled;
   *  the session is torn down all the same (nothing of VibeSpace's runs there). The journal line names the door. */
  const pidBound = (x) => { const n = Number(x); return Number.isSafeInteger(n) && n > 0 && String(n) === x; };   // the sweep's pidOk, at the Terminate's door
  const sayKillWithheld = (stdout, hostName, session) => {
    const hostKey = (session && session.host) || 'remote';   // B-ae8c (主开发 r12084): the notices' CODES name the machine by its registry id (their words keep its name)
    for (const line of String(stdout || '').split('\n')) {
      // B-0bd4 U1: a birth-less record whose pid answers — no stop was sent, said at EVERY refusal (r6796 (1)), only what is known
      // 主开发 r7941 (6): a device's pid is BOUNDED at this door as at the sweep's (writer-sweep pidOk): a positive safe integer, no
      // leading zero — a line with any other number is not a refusal of ours and is passed over
      const u = /^UNPROVEN:(\d+)/.exec(line.trim());
      if (u && !pidBound(u[1])) continue;
      if (u) { const w = PI.noBirthWords((session && session.name) || hostName, hostName); console.warn(`[remote] ssh kill on ${(session && session.host) || 'a paired machine'}: pid ${u[1]} — no recorded birth, not signalled`); try { ctx.serverNotice?.(`kill-no-birth:${hostKey}:${u[1]}`, w.text, { level: 'warn', i18n: w.i18n, keep: false }); } catch { } continue; }
      const m = /^REFUSED:(\d+):([\w-]+)/.exec(line.trim());
      if (!m || !pidBound(m[1])) continue;
      // B-0bd4 U1 (L-mac): «unknown» is a birth NOT READ now (or another rung's) — that process may be ours: never «another process»
      if (m[2] === 'unknown') { const w = PI.notReadWords((session && session.name) || hostName, hostName); console.warn(`[remote] ssh kill on ${(session && session.host) || 'a paired machine'}: pid ${m[1]} — its birth not read, not signalled`); try { ctx.serverNotice?.(`kill-not-read:${hostKey}:${m[1]}`, w.text, { level: 'warn', i18n: w.i18n, keep: false }); } catch { } continue; }
      const when = session && session.createdAt ? new Date(session.createdAt).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : 'earlier';
      const w = PI.withheldWords((session && session.name) || hostName, m[1], when);
      console.warn(`[remote] ssh kill on ${(session && session.host) || 'a paired machine'}: pid ${m[1]} — ${m[2]}, not signalled`);
      try { ctx.serverNotice?.(`kill-withheld:${hostKey}:${m[1]}`, w.text, { level: 'warn', i18n: w.i18n, keep: false }); } catch { }   // r6796 (1): every refusal said
    }
  };
  // the B-f276 remainder's cure: a Terminate while the paired machines cannot be read — the stop there is owed, said by name
  const notifyKillHeld = (hostName, ids = {}) => {   // B-ae8c (主开发 r12084): `ids` — the CODE by the machine's registry id (the words keep its name)
    try {
      ctx.serverNotice?.(`kill-held:${ids.host || 'remote'}`,
        `The session on ${hostName} is not stopped yet — VibeSpace cannot read its paired machines right now; it stops it there as soon as they read (a VibeSpace restart before then forgets it: stop it again).`,
        { level: 'warn', ...(ids.conv ? { journal: `stop owed: ${ids.conv}` } : {}), i18n: { key: i18nKey('The session on {machine} is not stopped yet — VibeSpace cannot read its paired machines right now; it stops it there as soon as they read (a VibeSpace restart before then forgets it: stop it again).'), params: { machine: String(hostName) } } });
    } catch { }
  };
  // 主开发 04:33Z (3): the stop that waited for the machines was LET GO (past the waits' bound) — the person was told it stops «as soon as
  // they read»: told now that it will not, naming the conversation
  const notifyKillLetGo = (name, hostName, ids = {}) => {   // B-ae8c (主开发 r12084): the CODE by the machine's registry id and the conversation's id
    try {
      ctx.serverNotice?.(`kill-let-go:${ids.host || 'remote'}:${ids.conv || 'conversation'}`,
        `The session «${name}» on ${hostName} was not stopped — VibeSpace could not read its paired machines, and so many actions waited for them that its stop was let go. It may still be running there: stop it again once the machines read.`,
        { level: 'warn', i18n: { key: i18nKey('The session «{name}» on {machine} was not stopped — VibeSpace could not read its paired machines, and so many actions waited for them that its stop was let go. It may still be running there: stop it again once the machines read.'), params: { name: String(name), machine: String(hostName) } } });
    } catch { }
  };
  // B-0bd4 U0 (主开发 r6722 / r6725): a device REFUSED the kill — the conversation's process has no recorded birth (started by an
  // older VibeSpace, or on a Windows machine before its birth reader), so it is never signalled. One plain sentence: what was not done,
  // why, the one thing to do — never «stopped»
  const notifyKillNoBirth = (name, hostName, ids = {}) => {   // B-ae8c (主开发 r12084): the CODE by the machine's registry id and the conversation's id
    const w = PI.noBirthWords(name, hostName);
    // r6796 (1): said at EVERY refusal — a kept notice's key would silence a second Terminate (keep: false, r5931 (g))
    try { ctx.serverNotice?.(`kill-no-birth:${ids.host || 'remote'}:${ids.conv || 'conversation'}`, w.text, { level: 'warn', i18n: w.i18n, keep: false }); } catch { }
  };
  const KILL_UNSURE = i18nKey('Couldn’t confirm the session was stopped on {machine} — it may still be running there. Check the machine’s sessions in the sidebar.');   // zh / ja rows
  const KILL_UNSURE_HERE = i18nKey('Couldn’t confirm the session was stopped on this machine — it may still be running here. Check the sessions in the sidebar.');   // …of one this machine's own agent holds
  const notifyKillUnconfirmed = (hostName, ids = {}) => {   // B-ae8c (主开发 r12084): the CODE by the machine's registry id
    try {
      const key = ids.host === 'local' ? KILL_UNSURE_HERE : KILL_UNSURE;
      ctx.serverNotice?.(`kill-unconfirmed:${ids.host || 'remote'}`, key.replace('{machine}', () => String(hostName)),
        { level: 'warn', keep: false, ...(ids.outcome ? { journal: `outcome ${ids.outcome}` } : {}), i18n: { key, params: ids.host === 'local' ? {} : { machine: String(hostName) } } });   // r6796 (1): said at every unconfirmed Terminate (B-0bd4 U0 sends more cases here)
    } catch { }
  };

  // Heartbeat: without ping/pong a half-open WS (network blip, sleep/wake,
  // the OOM-induced unresponsiveness from heavy local jobs) is NOT detected
  // by the server — the dead ws lingers in every session.clients map for the
  // full TCP keepalive window (~2h), and its stale size keeps shrinking the
  // PTY via resizeSessionToMin. Ping every 30s; a client that misses two
  // consecutive pongs is terminated, which fires 'close' and cleans it up.
  // STALL-AWARE (2.369.16, userW inc-mtndq0vb): a pong that "never came"
  // while OUR OWN event loop was blocked is not evidence the client died —
  // the old tick terminated userW's live client right after a 4-minute
  // history-rebuild stall and dropped every inbound frame queued on that
  // socket (the second attach, two kills). src/server/ws-heartbeat.js.
  if (!wss._heartbeatTimer) createWsHeartbeat(wss).start();

  // B-46fc part 2 — THE ONE «apply a layout save»: the socket's `layout-sync` case and POST /api/layout-sync (a page that left with its
  // socket not open — src/server/layout-sync-door.js) both run THIS, so every rule below holds for both. `ws` = the sender: the
  // page's socket, or the route's stand-in (its answers return in the HTTP reply). A frame naming the page's `writer` token is ITS
  // writer whichever road carries it (the staleness gate counts a writer's own earlier write, its ack unread, as its own).
  const layoutWriters = new Map(); // a page's writer token → its socket's layout client (≤ 256, the oldest dropped)
  function applyLayoutSync(ws, data) {
    if (data && typeof data.writer === 'string' && /^[\w-]{8,64}$/.test(data.writer)) {
      if (ws._layoutRoute) { const who = layoutWriters.get(data.writer); if (who && !ws._layoutClient) ws._layoutClient = who; }
      else { layoutWriters.delete(data.writer); layoutWriters.set(data.writer, layoutClientOf(ws)); if (layoutWriters.size > 256) layoutWriters.delete(layoutWriters.keys().next().value); }
    }
          // Layout state sync: save to disk + broadcast to other clients.
          // Each rebroadcast carries a monotonically increasing seq — receivers
          // drop anything <= the last seq they applied, so a delayed/stale
          // broadcast can never "undo" a newer one (the ping-pong bug where an
          // operation on one client got reverted and replayed several times).
          const layoutData = layoutsOrHeld(ws, data); if (!layoutData) return;   // B-225b: held ⇒ `layout-held` by name
          const desktopId = data.desktopId;
          // The Stage is NOT a desktop — its state lives in the 'stage'
          // SyncStore. A '__stage__' record here is the pre-2.209.0 poisoning
          // (raw switchTo while staged captured the stage's window set into
          // desktop records → lazy-replayed as slot-bounds window copies).
          // Refuse new writes and scrub any persisted residue.
          if (desktopId === '__stage__') return;
          if (layoutData.desktops?.__stage__) delete layoutData.desktops.__stage__;
          // A DESKTOP THE META DOES NOT NAME (lane desktop-move verify r2 ⑦): a per-desktop write for a desktop deleted
          // meanwhile — a page still on it, an old bundle, a concurrent delete of the deleter's target — used to
          // re-create `desktops[<id>]`: an orphan record no meta names, cached as a ghost held record on every boot,
          // its windows reachable by nobody. Refused; the sender gets the current meta and drops the desktop too.
          if (desktopId && Array.isArray(layoutData.desktopMeta) && layoutData.desktopMeta.length && !layoutData.desktopMeta.some((d) => d && d.id === desktopId)) {
            console.warn(`[layout-sync] REFUSED a record of desktop ${desktopId}: no such desktop (deleted meanwhile); the sender is told`);
            try { telemetry?.record?.({ kind: 'event', name: 'layout-sync-refused', detail: 'no-such-desktop' }); } catch { }
            try { ws.send(JSON.stringify({ type: 'layout-sync-refused', desktopId, reason: 'no-such-desktop', desktops: layoutData.desktopMeta, sentAt: data.sentAt ?? null })); } catch { }
            return;
          }
          // THE STALENESS GATE (lane layout-stale-record-sync, §6b guard 11 — a record never goes backwards): a write names
          // its `base`, the server stamp of the newest record of this desktop its page had seen; one older than the newest
          // record ANOTHER writer stored was written without it (a page that slept with an old copy, a save queued before the
          // wake's re-read) and is REFUSED — nothing written, nothing broadcast, the sender told WITH the record kept: it adopts
          // it and re-sends from it (onSyncRefused). A write naming no base (an older bundle) is not judged. PURE staleVerdict.
          if (desktopId && layoutData.desktops?.[desktopId]?.autoSave && data.state && typeof data.state === 'object') {
            const stored = layoutData.desktops[desktopId].autoSave;
            const sv = staleVerdict({ writes: layoutWrites.get(desktopId), who: layoutClientOf(ws), storedAt: stored.updatedAt, base: data.base });
            if (!sv.ok && layoutStormed(ws, desktopId, refusalKey({ desktopId, reason: sv.reason, base: sv.base }))) return; // a storm is never answered (inc-mw1ogdno-5jny)
            if (!sv.ok) {
              const by = data.viewport === 'phone' || data.viewport === 'desktop' ? data.viewport + ' ' : '';
              console.warn(`[layout-sync] REFUSED a ${by}record of desktop ${desktopId}: written from an older base (${new Date(sv.base).toISOString()} < the record kept, ${new Date(sv.held).toISOString()}) — ${(stored.windows || []).length} → ${Array.isArray(data.state.windows) ? data.state.windows.length : '?'} windows; the sender adopts the record kept`);
              try { telemetry?.record?.({ kind: 'event', name: 'layout-sync-refused', detail: `stale ${Math.round((sv.held - sv.base) / 1000)}s` }); } catch { }
              noteToRing({ refused: 'stale', desktopId, viewport: data.viewport || null, base: sv.base, held: sv.held, windows: [(stored.windows || []).length, Array.isArray(data.state.windows) ? data.state.windows.length : null] });
              try { ws.send(JSON.stringify({ type: 'layout-sync-refused', desktopId, reason: 'stale', state: stored, sentAt: data.sentAt ?? null })); } catch { }
              return;
            }
          }
          // THE SHRINK BELT (userW inc-mun7qjmw-iksh — the money of that bug is data loss): a sync that drops ≥ 2
          // windows of the stored record that nothing explains is REFUSED for that desktop. Explained = the client's
          // own evidence (a close, a move, a replace, a window it tried to build and could not — `evidence`, the
          // client's recent ops) or the window's session being gone. The server keeps its record, tells the sender
          // `layout-sync-refused` WITH that record (the sender reconciles: its view becomes the record plus what it
          // built, and the corrected record comes back), writes nothing, broadcasts nothing. A legitimate bulk close
          // carries a close for every window it drops. PURE rule: src/lib/desktop-record.js shrinkVerdict.
          if (desktopId && layoutData.desktops?.[desktopId]?.autoSave && data.state && Array.isArray(data.state.windows)) {
            const stored = layoutData.desktops[desktopId].autoSave;
            // A REFUSED NEWCOMER STAYS REFUSED (lane phone-resume-keeps-layout r3 C1): the boxless windows a write was refused for, per
            // desktop (`newcomers`, [newcomer, kept row]) — written again beside the placed row they were to replace, the same refusal (an
            // old bundle's re-send never lands a second row of the conversation). KEPT IN THE DESKTOP'S RECORD (r4 N4 — the r3 acceptance:
            // the memory lived on the socket; a phone woken, a hub restart — the incident's own setting — met an empty one and the re-send
            // landed the boxless row): `refusedNewcomers` beside `autoSave` (persisted, ≤ 64), a pair leaving it when its newcomer is
            // placed or its kept row is gone from the record (an accepted write below)
            const refusedHere = Array.isArray(layoutData.desktops[desktopId].refusedNewcomers) ? layoutData.desktops[desktopId].refusedNewcomers : [];
            const v = shrinkVerdict({ prev: stored.windows, next: data.state.windows, evidence: data.evidence, alive: (sid) => activeSessions.has(sid) || !!(roadOf && roadOf(sid)), recent: recentArrivals(desktopId, ws), elsewhere: otherRecords(layoutData, desktopId), showing: (sid) => showingElsewhere(ws, sid), refused: refusedHere });
            // THE NEWEST PAIR ALWAYS LANDS (r5 N2 — the r4 acceptance: a length test after the cut froze a full memory): a pair refused
            // again moves to the end, the oldest beyond 64 leaves. WRITTEN WHEN ITS MEMBERSHIP CHANGES, NEVER WHEN ONLY ITS ORDER DOES (r6 —
            // the r5 acceptance: two remembered pairs alternating wrote layouts.json at every refusal): a new pair or an eviction writes once;
            // the move-to-end lives in the cache readLayouts hands every message and rides a write that happens anyway — never causes one
            if (!v.ok && v.newcomers?.length) { const pk = ([a, b]) => a + '|' + b, had = new Set(refusedHere.map(pk)), now = new Map(v.newcomers.map((p) => [pk(p), p])), next = [...refusedHere.filter((p) => !now.has(pk(p))), ...now.values()].slice(-64); layoutData.desktops[desktopId].refusedNewcomers = next; if (next.length !== refusedHere.length || next.some((p) => !had.has(pk(p)))) writeLayouts(layoutData); } // the memory is written (never the record: autoSave, its stamp, nothing relayed)
            // UNBUILT IS NOT DROPPED (lane layout-stopped-window): the session windows a page dropped as 'unbuilt' are NAMED — by their
            // window ids, never a count (B-ae8c's follow: a window's title is its conversation's name and the journal names a conversation
            // by its id, as the named line below; a person reads the titles on the page — src/lib/layout.js's placeholder tiles)
            const unbuiltIds = (v.unbuilt || []).map((id) => String(id));
            const unbuiltTitles = (v.unbuilt || []).map((id) => { const w = (stored.windows || []).find((x) => x && (x.winId || x.id) === id); return String(w && w.title ? w.title : id).slice(0, 48); });
            const unbuiltSaid = unbuiltIds.length ? `; ${unbuiltIds.length} stopped / unknown session window(s) dropped as 'unbuilt' — a page shows them as placeholders: ${unbuiltIds.join(' · ')}` : '';
            const ringUnbuilt = unbuiltTitles.length ? { unbuilt: unbuiltTitles } : {};
            const shownSaid = v.shown?.length ? `; ${v.shown.length} offered as a duplicate while another page shows its conversation — kept (${v.shown.map((id) => { const w = (stored.windows || []).find((x) => x && (x.winId || x.id) === id); const sid = w && (w.serverSessionId || (w.openSpec && w.openSpec.serverId)); return `${viewersElsewhere(ws, sid)} other page(s) attached`; }).join(', ')})` : ''; // r2: the hub's dedup verdict, said
            // POSITIONS ARE NEVER DROPPED WITHOUT A MOVE (lane phone-resume-keeps-layout): the rows whose box this write loses are NAMED
            const unplacedSaid = v.unplaced?.length ? `; ${v.unplaced.length} would lose their position with no move (${v.unplaced.join(', ')}) — a viewport that cannot see a position never drops it` : '';
            if (!v.ok && layoutStormed(ws, desktopId, refusalKey({ desktopId, reason: v.reason, unexplained: v.unexplained }))) return; // a storm is never answered (inc-mw1ogdno-5jny)
            if (!v.ok) {
              const arrived = (v.arrived?.length ? `; ${v.arrived.length} of them (${v.arrived.join(', ')}) arrived from another client lately — this record was written from an older base` : '') + (v.live?.length ? `; ${v.live.length} LIVE (the sender could not build them)` : '');
              console.warn(`[layout-sync] REFUSED a record of desktop ${desktopId}: it drops ${v.unexplained.length} window(s) with no close/move/kill (${v.unexplained.join(', ')}) — ${(stored.windows || []).length} → ${data.state.windows.length}${arrived}${unbuiltSaid}${shownSaid}${unplacedSaid}; the server keeps its record`);
              try { telemetry?.record?.({ kind: 'event', name: 'layout-sync-refused', detail: `${v.reason} ${v.unexplained.length}/${(stored.windows || []).length}${v.arrived?.length ? ' arrived=' + v.arrived.length : ''}` }); } catch { }
              noteToRing({ refused: v.reason, desktopId, viewport: data.viewport || null, n: v.unexplained.length, live: v.live?.length || 0, ...ringUnbuilt });
              try { ws.send(JSON.stringify({ type: 'layout-sync-refused', desktopId, reason: v.reason, unexplained: v.unexplained, arrived: v.arrived || [], ...(v.unplaced?.length ? { unplaced: v.unplaced } : {}), state: stored, sentAt: data.sentAt ?? null })); } catch { }
              return;
            }
          }
          // A WRITE NEVER MAKES A RECORD'S CHAINS DISAGREE (r3 G, inc-mw1ogdno-5jny — the r2 acceptance: a refused dedup's re-send
          // paired a shrunk host chain with the copy's restored guest row; accepted, every page ungrouped the copy's window): a row
          // whose chain names a member the record holds whose own row's chain differs is not a consistent record — REFUSED for that
          // desktop, the rows named, the record kept (a disagreement already stored is carried). PURE: desktop-record.js chainsAgree.
          if (desktopId && layoutData.desktops?.[desktopId]?.autoSave && Array.isArray(data.state?.windows)) {
            const stored = layoutData.desktops[desktopId].autoSave;
            const c = chainsAgree(data.state.windows, stored.windows);
            if (!c.ok && layoutStormed(ws, desktopId, refusalKey({ desktopId, reason: c.reason, windows: c.rows }))) return; // a storm is never answered (inc-mw1ogdno-5jny)
            if (!c.ok) {
              console.warn(`[layout-sync] REFUSED a record of desktop ${desktopId}: its rows disagree about a tab group (${c.rows.join(', ')}: a member's own row names other members) — the server keeps its record`);
              try { telemetry?.record?.({ kind: 'event', name: 'layout-sync-refused', detail: `${c.reason} ${c.rows.length}` }); } catch { }
              noteToRing({ refused: c.reason, desktopId, viewport: data.viewport || null, n: c.rows.length });
              try { ws.send(JSON.stringify({ type: 'layout-sync-refused', desktopId, reason: c.reason, windows: c.rows, state: stored, sentAt: data.sentAt ?? null })); } catch { }
              return;
            }
          }
          // THE LAYER GATE (design q-039 P1, §6b item 10 — the layer law's server half): a PHONE-stamped record may change
          // the workspace only. One that moves a held window's z / box / maximize / minimize / snap, the grid, the sidebar,
          // the bars, the theme or the fonts of the record held is REFUSED for that desktop, whichever bundle sent it (an old
          // phone tab, a new bug) — the shrink belt's door: nothing written, nothing broadcast, the sender told WITH the
          // record kept; it reconciles (its view = that record + what it built; a phone's re-send carries the held
          // arrangement — its membership change lands). A desktop / unstamped writer is not judged. PURE: desktop-record.js layerGate.
          if (desktopId && layoutData.desktops?.[desktopId]?.autoSave && data.state && typeof data.state === 'object') {
            const stored = layoutData.desktops[desktopId].autoSave;
            const g = layerGate(data.viewport, stored, data.state);
            if (!g.ok && layoutStormed(ws, desktopId, refusalKey({ desktopId, reason: g.reason, fields: g.fields, windows: g.windows }))) return; // a storm is never answered (inc-mw1ogdno-5jny)
            if (!g.ok) {
              console.warn(`[layout-sync] REFUSED a phone record of desktop ${desktopId}: it changes ${g.fields.join(', ')}${g.windows.length ? ` (window${g.windows.length > 1 ? 's' : ''} ${g.windows.join(', ')})` : ''} — a phone writes the workspace only; the server keeps its record`);
              try { telemetry?.record?.({ kind: 'event', name: 'layout-sync-refused', detail: `${g.reason} ${g.fields.join(',')}` }); } catch { }
              noteToRing({ refused: g.reason, desktopId, viewport: data.viewport || null, fields: g.fields });
              try { ws.send(JSON.stringify({ type: 'layout-sync-refused', desktopId, reason: g.reason, fields: g.fields, state: stored, sentAt: data.sentAt ?? null })); } catch { }
              return;
            }
          }
          // THE WRITER'S VIEWPORT (§6b guard 10): the sync's own stamp — 'phone' | 'desktop' — is stored on the record and
          // rebroadcast; a desktop applies a phone's record as membership only. A stamp a record carries INSIDE its state is a
          // held copy's, never this writer's: replaced by the sync's (an unstamped write = an old sender = a desktop's, as before)
          const viewport = data.viewport === 'phone' || data.viewport === 'desktop' ? data.viewport : null;
          if (data.state && typeof data.state === 'object') { delete data.state.viewport; if (viewport) data.state.viewport = viewport; }
          delete layoutData.autoSaveMobile; // the retired phone slot (guard 10) — never read; this write drops it
          // IDENTITY IS NEVER FORGOTTEN (lane layout-stale-record-sync): an entry its writer captured before the window's
          // attach answered names no session (a phone woke and saved within a second: 工作's five windows went nameless and
          // no desktop could build them) — the stored entry's identity stays, IN PLACE (the relay below carries it too)
          const replacedAt = desktopId ? Number(layoutData.desktops?.[desktopId]?.autoSave?.updatedAt) || 0 : 0;
          const prevWins = desktopId ? layoutData.desktops?.[desktopId]?.autoSave?.windows || [] : []; // the ring names the windows of this write's evidence by title (lane layout-stopped-window)
          if (desktopId && Array.isArray(data.state?.windows) && layoutData.desktops?.[desktopId]?.autoSave) data.state.windows = keepIdentities(layoutData.desktops[desktopId].autoSave.windows, data.state.windows);
          // A WINDOW NEVER LOSES ITS NAME (lane layout-stopped-window — the owner's 个人, 2026-10-30 09:18:22: a resume-all's NEW windows,
          // captured before their creates answered, written in place of the seven named ones they replaced): a NEW entry that names no
          // conversation and no server session takes the name of the entry it replaced (the evidence's `by`, else the one dropped entry
          // of its name); one that replaced nothing named is left out of THIS write — said in the journal and the ring. PURE keepNames.
          const named = desktopId && Array.isArray(data.state?.windows) ? keepNames({ prev: layoutData.desktops?.[desktopId]?.autoSave?.windows || [], next: data.state.windows, evidence: data.evidence }) : null;
          if (named) data.state.windows = named.windows;
          // A DUPLICATE IS EXPLAINED WHEREVER IT IS SHOWN (userW inc-mw1ogdno-5jny): the copies this write lets go, said with the window that shows each
          const dupsLeft = desktopId && Array.isArray(data.evidence) && Array.isArray(data.state?.windows) ? data.evidence.filter((e) => e && typeof e === 'object' && e.why === 'dup' && prevWins.some((w) => w && (w.winId || w.id) === e.id) && !data.state.windows.some((w) => w && (w.winId || w.id) === e.id)) : [];
          if (dupsLeft.length) console.log(`[layout-sync] desktop ${desktopId}: ${dupsLeft.length} duplicate window(s) left — each conversation stays in the window that shows it (${dupsLeft.map((e) => `${e.id} → ${e.by}`).join(', ')})`);
          if (named && (named.carried.length || named.withheld.length)) console.log(`[layout-sync] desktop ${desktopId}: ${named.carried.length} window(s) took the name of the window they replaced${named.withheld.length ? `; ${named.withheld.length} with no name left out of this write (${named.withheld.map((w) => w.id).join(' · ')})` : ''}`);
          if (desktopId) {
            // Per-desktop save
            if (!layoutData.desktops) layoutData.desktops = {};
            if (!layoutData.desktops[desktopId]) layoutData.desktops[desktopId] = {};
            if (Array.isArray(data.state?.windows)) noteArrivals(desktopId, windowIds(layoutData.desktops[desktopId].autoSave || null), windowIds(data.state.windows), ws); // what this write ADDS is remembered against every OTHER socket
            layoutData.desktops[desktopId].autoSave = { ...data.state, updatedAt: Date.now() };
            // the refused newcomers that still stand (r4 N4): the kept row still placed in this record, the newcomer not placed in it
            if (layoutData.desktops[desktopId].refusedNewcomers) {
              const left = refusalsStanding(layoutData.desktops[desktopId].refusedNewcomers, data.state?.windows);
              if (left.length) layoutData.desktops[desktopId].refusedNewcomers = left; else delete layoutData.desktops[desktopId].refusedNewcomers;
            }
            // THE DEDUP TRACE (r3 F): the copies this write let go, kept beside the record (persisted; relayed; every re-read reads it) —
            // a page that SHOWS one never closes it for this record; an id a write lists again leaves the trace (PURE noteDupsLeft).
            // r4 K/M: only a 'dup' drop enters it, each with its conversation; a window this write says left by a person's act (a
            // close — a kill closes its window —, a move, a replace) leaves it here — a person's close is never undone by a keep —
            // and an entry whose conversation ENDED leaves it (r5 N: a kill — endTraces; a stopped conversation stays); never cut by count
            if (Array.isArray(data.state?.windows)) {
              const left = dupsLeft.map((e) => ({ id: e.id, by: e.by, sid: sessionOf(prevWins.find((w) => w && (w.winId || w.id) === e.id)) }));
              const gone = (Array.isArray(data.evidence) ? data.evidence : []).filter((e) => e && typeof e === 'object' && (e.why === 'closed' || e.why === 'moved' || e.why === 'replaced')).map((e) => e.id);
              const trace = noteDupsLeft(layoutData.desktops[desktopId].dupsLeft, { left, listed: data.state.windows, gone, alive: (sid) => !endedConvs.has(sid) });
              if (trace.length) layoutData.desktops[desktopId].dupsLeft = trace; else delete layoutData.desktops[desktopId].dupsLeft;
            }
          } else {
            // Legacy single-desktop save
            layoutData.autoSave = { ...data.state, updatedAt: Date.now() };
          }
          const stampNow = desktopId ? layoutData.desktops[desktopId].autoSave.updatedAt : layoutData.autoSave.updatedAt; // the server's stamp: rides the relay and the ack (each page's next `base`)
          if (desktopId) noteLayoutWrite(desktopId, ws, stampNow, replacedAt);
          if (desktopId) sayStorm(stormEnd(layoutStorms, { who: layoutClientOf(ws), desktopId })); // an accepted write ends this client's storm of it (said once)
          noteToRing({ wrote: desktopId || null, viewport, windows: Array.isArray(data.state?.windows) ? data.state.windows.length : null, evidence: ringEvidence(data.evidence, prevWins, data.state?.windows), ...(named && (named.carried.length || named.withheld.length) ? { named: { carried: named.carried.length, withheld: named.withheld.map((w) => w.title.slice(0, 48)) } } : {}), base: typeof data.base === 'number' ? data.base : null });
          writeLayouts(layoutData);
          // Broadcast to other clients (sender excluded) — include desktopMeta
          const syncMsg = JSON.stringify({ type: 'layout-sync', seq: ++layoutSyncSeqRef.value, desktopId, state: data.state, updatedAt: stampNow, desktopMeta: layoutData.desktopMeta || [], ...(viewport ? { viewport } : {}), ...(desktopId && layoutData.desktops[desktopId].dupsLeft ? { dupsLeft: layoutData.desktops[desktopId].dupsLeft } : {}) }); // r3 F: the dedup trace rides the relay
          wss.clients.forEach(client => {
            if (client !== ws && client.readyState === WS_OPEN) { try { client.send(syncMsg); } catch {} }
          });
          // THE ACK (lane desktop-move verify r5 ⑤): the sender learns its record was READ and written — `sentAt` names the
          // save back; the client releases the acts that save carried only now, never at its send (a save on a socket the
          // server never read used to count as sent, and the reconnect's re-read reversed the act for good)
          try { ws.send(JSON.stringify({ type: 'layout-sync-ack', desktopId: desktopId || null, sentAt: data.sentAt ?? null, seq: layoutSyncSeqRef.value, updatedAt: stampNow })); } catch { }
  }
  try { require('./server/layout-sync-door.js').set(applyLayoutSync); } catch (e) { console.warn('[layout-sync] the route\'s door not set:', e.message); }

  /** THE MODEL AND THE EFFORT OF A CONVERSATION THAT RUNS: the one body, for a page's press and for a team's lead (row B-5418, `hubPress`). `ws` = who hears a refusal */
  function pressKnob(ws, data) {
      switch (data.type) {
        case 'set-model': {
          // THE DOOR (lane fable-52-cli-321 r5): a model a frame names is a string, trimmed, bounded, id-shaped — anything else and
          // the frame is refused WHOLE (nothing changes, nothing reaches the CLI) and its sender is told. A frame that names no model
          // (a lock set or lifted) changes no model (law D). THE LOCK ROAD IS MASTER'S CODE (round 14): what a Lock holds, its echo
          // upgrade (A5), the repin — master's lines; where the 1M context lives is B-6c55's.
          const MA = require('./server/model-ask.js');
          const LOCKCTX = require('./lock-context.js');   // B-6c55: the context a lock keeps (PURE)
          const door = MA.setModelDoor(data);
          // the refusal names its press (reqId) and its REASON (a code the client turns into the person's language — r7)
          const refuse = (reason, why) => { try { ws.send(JSON.stringify({ type: 'error', code: 'model-refused', reason, scope: 'action', sessionId: data.sessionId, reqId: data.reqId ?? null, error: `Model not changed: ${why}`, message: `Model not changed: ${why}` })); } catch { } };
          if (!door.ok) { refuse('not-a-model-id', door.why); break; }
          const model = door.model;
          const ask0 = (() => { const s0 = activeSessions.get(data.sessionId); return s0 ? require('./server/stream-wall.js').ownModelOf(s0) : null; })();
          // a pick goes to the CLI: its live echo answers it, in the order sent (model-ask notePick / noteEcho — round 15)
          { const s1 = activeSessions.get(data.sessionId); if (s1 && model) MA.notePick(s1, model); }
          { const s1 = activeSessions.get(data.sessionId); if (s1 && data.model && model) { s1._typedModel = null; require('./server/conversation-ops.js').handPick(s1, { model }); } }   // 主开发 r15029: a hand change wins over the pick the conversation was opened with (src/stated-picks.js)
          { const s2 = activeSessions.get(data.sessionId); if (s2 && model) { s2._pickedModel = model; s2._pickedModelAt = Date.now(); if (data.model) s2._modelOrigin = 'chosen'; try { writeSessionMeta(s2.sockName, { ...readSessionMeta(s2.sockName), pickedModel: s2._pickedModel, pickedModelAt: s2._pickedModelAt, modelOrigin: s2._modelOrigin || null }, { durable: true }).then((ok) => { if (ok === false) { try { ws.send(JSON.stringify({ type: 'error', code: 'not-durable', scope: 'action', sessionId: data.sessionId, ...whyNot(), error: 'Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.' })); } catch { } } }); } catch { } } }   // round 3 (smaller 6a): its promise is never dropped — a failure is said
          const session = activeSessions.get(data.sessionId);
          let lockSaid = null;   // the lock frame's promise, when this frame moved the lock (its broadcast waits for the durable write)
          const PRESS = require('./server/press-road.js');   // 主开发 r15374 (9): the pick is a wish that stands, a bridge there or not
          if (PRESS.takesWish(session) && (model || 'lock' in data)) {
            const adapter = adapterRegistry.get(session.backend);
            try {
              // THE MODEL / EFFORT VERDICT (lane lg-providers, 主开发 r5749 (3)): CHANGING THE MODEL JUDGES THE EFFORT AGAIN — an effort the
              // new model does not take falls to automatic BEFORE the model reaches the CLI (agy's wrapper restarts once, reading both
              // flags: never a process on a pair its CLI refuses), remembered, and SAID to the conversation (src/effort-verdict.js)
              if (model && session._effort && adapter?.formatSetEffort) {
                const EV = require('./effort-verdict.js'), hz = (() => { try { return require('./harnesses').get(session.backend); } catch { return null; } })(), ui = hz && hz.ui;
                const ev = EV.effortVerdict({ ui, levels: EV.declaredLevelsOf(ui), model, effort: session._effort });
                if (EV.resetsOnModelChange(ev)) {   // one the model does not take, and ANY effort beside a model that fixes its own
                  PRESS.pressWish(session, data.sessionId, 'effort-reset', adapter.formatSetEffort(''));
                  session._effort = null; session._effortOrigin = 'chosen';
                  if (session.sockName) { try { writeSessionMeta(session.sockName, { ...readSessionMeta(session.sockName), effort: null, effortOrigin: 'chosen' }, { durable: true }); } catch { } }
                  const said = EV.effortSaid(ev, { model, name: String(session.name || '').slice(0, 80) || 'This conversation' });
                  if (said) { try { ctx.serverNotice?.(`effort-verdict:${data.sessionId}:${model}:${ev.was}`, said.words, { level: 1, i18n: { key: said.key, params: said.params } }); } catch { } }   // the wrapper's own meta moves every chip to automatic
                  try { broadcastActiveSessions(); } catch { }
                }
              }
              if (model && adapter?.formatSetModel) PRESS.pressWish(session, data.sessionId, 'model', adapter.formatSetModel(model));
              // Model LOCK v2 (#6, user-corrected semantics): fallback stays
              // ALLOWED — the lock records the TARGET model, and the server
              // re-pins it via set_model at every turn end where the served
              // model drifted (maybeRepinLockedModel in server.js). So a
              // safety-reroute completes the flagged turn on the fallback,
              // but every subsequent turn re-attempts the original model.
              if ('lock' in data) {
                // B-6c55: the PERSON's context ask beside the target — their pick, else what their spawn commanded — only when it names the locked model
                session._lockedContext = data.lock ? LOCKCTX.contextAskFor({ picked: session._pickedModel, spawn: session._spawnModel, spawnContext: session._spawnContext }, data.lockModel || session._servedModel || null, MA.sameModel) : null;
                session._modelLocked = !!data.lock;
                session._lockedModel = data.lock ? (data.lockModel || session._servedModel || null) : null; if (!model && (!data.lock || session._lockedModel)) require('./server/conversation-ops.js').handLocked(session, session._lockedModel);   // (in a team a lock is the person's word for that one, as a pick is)
                lockSaid = Promise.resolve(session.sockName ? writeSessionMeta(session.sockName, { ...readSessionMeta(session.sockName), modelLocked: session._modelLocked, lockedModel: session._lockedModel, lockedContext: session._lockedContext }, { durable: true, press: true }) : true).then((ok) => {   // round 2 (law B): a person's act — the writer's NEXT write, the ANSWER after it
                  broadcastToSession(session, data.sessionId, require('./server/stream-wall.js').lockFrame(session, data.sessionId)); // every client of the conversation, live (F1)
                  broadcastActiveSessions(); ((ok) => { if (ok === false) { try { ws.send(JSON.stringify({ type: 'error', code: 'not-durable', scope: 'action', sessionId: data.sessionId, ...whyNot(), error: 'Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.', message: 'Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.' })); } catch { } } })(ok);
                }, () => { });
              } else if (model && session._modelLocked) {
                // changing the model while locked re-targets the lock
                session._lockedContext = LOCKCTX.lockContextFor(model);   // B-6c55: [1m] or none
                session._lockedModel = model;
                lockSaid = Promise.resolve(session.sockName ? writeSessionMeta(session.sockName, { ...readSessionMeta(session.sockName), lockedModel: session._lockedModel, lockedContext: session._lockedContext }, { durable: true, press: true }) : true).then((ok) => {
                  broadcastToSession(session, data.sessionId, require('./server/stream-wall.js').lockFrame(session, data.sessionId)); // every client of the conversation, live (F1)
                  ((ok) => { if (ok === false) { try { ws.send(JSON.stringify({ type: 'error', code: 'not-durable', scope: 'action', sessionId: data.sessionId, ...whyNot(), error: 'Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.', message: 'Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.' })); } catch { } } })(ok);
                }, () => { });
              }
            } catch {}
          }
          // the ask moved only if its VALUE moved (law D: a lock set or lifted on the same value takes no number), and EVERY client of a
          // harness that declares these facts is told (src/server/model-ask.js — lane fable-52-cli-321 r4, r5, round 14)
          // (the facts and the answer go AFTER the lock frame when this frame moved the lock — hub-loop-stalls commit 2 sends that frame once
          // its durable write answers; a page told the facts while it still held the old lock would draw them under it, then unlock stale)
          { const s3 = activeSessions.get(data.sessionId); if (s3 && (model || 'lock' in data)) MA.askAfter(s3, ask0, { readSessionMeta, writeSessionMeta }); }
          const tellFacts = () => { const s3 = activeSessions.get(data.sessionId); if (s3 && (model || 'lock' in data)) MA.broadcastFacts(s3, data.sessionId, broadcastToSession); };
          // EVERY frame that passed the door is ANSWERED to its sender (r6) — the facts as they stand, even when nothing moved — so the
          // pressing client's press always hears its fate; it never invents a fact or a number of its own
          const answer = () => { const s4 = activeSessions.get(data.sessionId); if (s4) { try { ws.send(JSON.stringify(MA.answerFrame(s4, data.sessionId, data.reqId))); } catch { } } };
          if (lockSaid) lockSaid.then(() => { tellFacts(); answer(); }, () => { tellFacts(); answer(); }); else { tellFacts(); answer(); }
          break;
        }

        case 'set-effort': {
          const session = activeSessions.get(data.sessionId);
          const PRESS = require('./server/press-road.js');
          if (PRESS.takesWish(session) && data.effort != null) {
            const adapter = adapterRegistry.get(session.backend);
            if (adapter?.formatSetEffort) {
              // A level the harness's CLI does not have is REFUSED BY NAME (lane effort-menu-per-harness): the adapter
              // throws effort_not_supported with its levels — never written, never remembered as this session's effort.
              // THE MODEL / EFFORT VERDICT (主开发 r5749): a pick the conversation's model does not take is REFUSED BY NAME — never written
              // (agy would restart on a pair its CLI refuses and end the conversation); the words name the model's own effort or levels
              {
                const EV = require('./effort-verdict.js'), hz = (() => { try { return require('./harnesses').get(session.backend); } catch { return null; } })(), ui = hz && hz.ui;
                const own = (() => { try { return require('./server/stream-wall.js').ownModelOf(session); } catch { return null; } })() || session._pickedModel || session._spawnModel || '';
                const pv = EV.effortVerdict({ ui, levels: EV.declaredLevelsOf(ui), model: own, effort: data.effort });
                if (pv.kind === 'fixed' && !pv.changed) break;   // the model's own level asked: nothing to send (never a second --effort beside it)
                const no = EV.effortRefusal(pv, { model: own });
                if (no) { try { ws.send(JSON.stringify({ type: 'error', code: no.code, scope: 'action', sessionId: data.sessionId, effort: data.effort, kind: no.kind, fixed: no.fixed, levels: no.levels, error: no.message, message: no.message, i18n: no.i18n })); } catch { } break; }
              }
              let effortLine;
              try { effortLine = adapter.formatSetEffort(data.effort); }
              catch (e) {
                if (e?.code === 'effort_not_supported') { try { ws.send(JSON.stringify({ type: 'error', code: e.code, scope: 'action', sessionId: data.sessionId, effort: e.effort, levels: e.levels, error: e.message, message: e.message })); } catch { } }
                break;
              }
              try {
                PRESS.pressWish(session, data.sessionId, data.effort ? 'effort' : 'effort-reset', effortLine, { picked: true });
                // remembered for attach restore — the CLI never reports effort
                // back (claude), so the last COMMANDED value is what we show.
                // Persisted in session meta so it survives server restarts.
                session._effort = data.effort || null;
                // B-6b6d: a pick made INSIDE the session re-authors the origin —
                // otherwise the panel keeps calling a hand-changed value "this
                // conversation's own value" (the contradiction 2.369.58's r2
                // review removed from the response-style row).
                session._effortOrigin = 'chosen';
                ConversationOps.handPick(session, { effort: session._effort || '' });   // 主开发 r15029: the last hand change wins (src/stated-picks.js)
                if (session.sockName) {
                  const m = readSessionMeta(session.sockName);
                  writeSessionMeta(session.sockName, { ...m, effort: session._effort, effortOrigin: session._effortOrigin }, { durable: true, press: true }).then((ok) => { if (ok === false) { try { ws.send(JSON.stringify({ type: 'error', code: 'not-durable', scope: 'action', sessionId: data.sessionId, ...whyNot(), error: 'Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.', message: 'Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.' })); } catch { } } }, () => { });
                }
              } catch {}
            }
          }
          break;
        }

        // the response style of a run, and all else that a page sends: handleMessage, below
      }
  }
  /** …AND A PRESS THAT NO PAGE SENDS (row B-5418: a member of a team, changed or stopped by whoever may). The gates of a page's press stand before it, and what a page would be told comes back as the answer
   *  → { ok: true } | { ok: false, code, why }. It is no person's: a mode is not saved as picked by hand, and a stopped turn is not the person's stop. `holds`: asked where it waited behind a message, for what it was judged by may be
   *  another by then → null | a refusal, and nothing is sent */
  async function hubPress(data, { lost = null, holds = null } = {}) {
    const no = (code, why) => ({ ok: false, code, why }), over = () => { const s = activeSessions.get(data.sessionId); return !s || s._ending || s._endState ? no('not_running', 'it does not run any more: nothing was changed') : s._metaUnread ? no('session-meta-unread', 'its record could not be read, so the change would be lost at its next start: nothing was changed') : s._moveHold ? no('conversation-moving', 'it is being moved to another account just now: ask again once it runs there') : null; };
    let gone = over(); if (gone) return gone;
    const s = activeSessions.get(data.sessionId), adapter = adapterRegistry.get(s.backend), PRESS = require('./server/press-road.js');
    if (!s.pty && typeof s._attachPending === 'function') s._attachPending();
    if (data.type === 'interrupt') {
      if (sendUserInput && typeof sendUserInput.stopAsked === 'function') sendUserInput.stopAsked(data.sessionId);
      if (s.mode !== 'chat') return no('not_changeable', 'it runs in a terminal, and a turn there is stopped in its own window alone: nothing was sent');
      const live = PRESS.turnMark(s).live; let kept = null; PRESS.pressStop(s, data.sessionId, adapter, { origin: 'team', say: (w) => { try { ctx.serverNotice?.(`interrupt-second-step:${data.sessionId}`, w.text, { level: 'warn', i18n: w.i18n, keep: false }); } catch { } }, lost: (why, runs) => { kept = kept || String(why || 'no answer'); if (runs) lost?.(); } });
      // …what kept it from going in this very moment is the answer: a yes would name a turn that goes on
      return !kept ? (live ? { ok: true } : no('no_turn', 'no turn of it that VibeSpace sees runs now, so there was nothing to stop')) : kept === 'no turn runs' ? no('no_turn', 'no turn of it that VibeSpace sees runs now, and what waited for one was taken back: there was nothing to stop') : kept === 'process-ended' ? no('not_running', 'its program has ended: there is nothing to stop') : no('not_sent', 'its program has no connection now, so the stop did not reach it and its turn goes on: ask again in a moment');
    }
    const mode = data.type === 'set-permission-mode', nth = mode ? require('./server/input-road.js').nthAct() : undefined;
    const behind = sendUserInput && typeof sendUserInput.behind === 'function' ? sendUserInput.behind(data.sessionId, mode ? { mode: data.mode, nth } : {}) : null;   // (what was typed before it goes first)
    if (behind) { const went = await behind; gone = over(); if (gone) return gone; if (!went) return no('not_changed', 'something that was picked after it came first: nothing was changed'); const not = holds ? await holds() : null; gone = not || over(); if (gone) return gone; }
    if (mode && s.mode !== 'chat') return no('not_changeable', 'it runs in a terminal, and its permission mode is changed there alone');
    if (mode) { PRESS.pressMode(s, data.sessionId, adapter, data.mode, undefined, { person: data.person === true /* on the page of its team: src/server/team-values.js setOne */, nth }); return { ok: true }; }
    if (!PRESS.takesWish(s) || !(data.type === 'set-model' ? adapter?.formatSetModel : adapter?.formatSetEffort)) return no('not_changeable', `the ${data.type === 'set-model' ? 'model' : 'effort'} of a running ${s.backend} conversation cannot be changed here`);
    let refused = null; pressKnob({ send: (frame) => { let m = null; try { m = JSON.parse(String(frame)); } catch { } if (m && m.type === 'error' && !refused) refused = m; } }, data);   // (what is told later, that its record is not on the disk yet, is the journal's)
    return refused ? no(String(refused.code || 'not_changed'), String(refused.message || refused.error || 'it was not changed')) : { ok: true };
  }

  wss.on('connection', (ws, req) => {
    // lane device-act-audit: WHO this socket is (a browser sign-in's handle, never the cookie) — an act it starts on a
    // device (a session's setup, its teardown) names it (src/device-audit.js byOfReq)
    try { ws._actBy = req ? require('./device-audit.js').byOfReq(req) : null; } catch { ws._actBy = null; }
    try { ws._personPage = require('./server/rewind-requests.js').personOfUpgrade(req); } catch { ws._personPage = false; } // B-437e: a person on this page, proven at the handshake
    ws._pageUa = String((req && req.headers && req.headers['user-agent']) || '').slice(0, 200);   // which device it is, where no sign-in says it (src/server/who-acts.js ofWs)
    ws._isAlive = true;
    ws.on('pong', () => { ws._isAlive = true; });
    try { require('./server/claude-signin.js'); require('./server/interactive-door.js'); } catch { }   // row B-e5ba: what its end asks (below) is read now: a page is reloaded while the drive with VibeSpace is away, and a part of the program read for the first time then holds the hub
    require('./server/live-socket.js').holdSocket(ws, 'a page\'s socket');   // row B-e351 (主开发 r10134): a receiver fault (a message over the bound, a broken frame, bad UTF-8) ends THIS socket, said once — never the hub
    measurePageLife(ws);   // row B-b025: how this connection ends and how long it lived, one number at its close
    // loop-day-report M5: the hour's page-socket messages out — every send to this page counted where it leaves (one add)
    { const send0 = ws.send.bind(ws); ws.send = (d, o, cb) => { LC.inc('wsOut'); return send0(d, o, cb); }; }   // fixed arity: no array per frame
    const attachedSessions = new Set();
    // A server notice nobody was connected to hear is re-asked for the client
    // that just arrived (agent-browser P0 r5; the hook is a no-op once it was
    // delivered — see ws-create's `onClientConnected`).
    try { handleCreate.onClientConnected?.(); } catch { }

    // Send current active sessions on connect — THE SAME payload builder as
    // broadcastActiveSessions (a second hardcoded field list here silently
    // dropped every later-added field — auth/account/todo badges were dead
    // after a server-restart reconnect until the next organic broadcast).
    ws.send(JSON.stringify({ type: 'active-sessions', sessions: activeSessionsPayload() }));

    ws.on('message', async (raw) => {
      LC.inc('wsIn');   // loop-day-report M5: the hour's page-socket messages in (R2: the module bound once, at load)
      let data;
      try { data = JSON.parse(raw); } catch { return; }
      await require('./server/who-acts.js').onMessage(ws, data && data.type, async () => {   // who acts, for whatever this message changes (the book of decisions), till its handler has settled
      try {
        if (refusedUnread(data)) return;   // r3749: a listed conversation whose record could not be read takes only Stop (and its attach's own refusal)
        if (refusedMoving(data)) return;   // r11718 U2 (L1): a conversation being moved takes nothing that reaches its CLI
        // «big message» (B-574d): a message over 64 KB has its file written off the loop BEFORE its case runs, and what the person sends
        // after it waits behind it (src/server/user-input.js landing: null = nothing to wait for, the case runs in this very step)
        const landing = data && data.type === 'chat-input' && sendUserInput && typeof sendUserInput.landing === 'function' ? sendUserInput.landing(data.sessionId, data.text, { msgId: data.msgId, steer: data.steer === true, page: ws, names: data.pictures, rows: data.draftPictures }) : null;
        const held = landing ? activeSessions.get(data.sessionId) : null;
        if (held) {   // its page is told that the hub holds it (r15279 (3)); one closed or reloaded meanwhile changes nothing here: the message goes
          data.answered = null; sendHeld(held, ws, data.sessionId, data.msgId);
          await landing;
        }
        // row B-b79a: …and what the person PICKS behind it does too: in front of it, a message would run in what was picked after it was typed. A narrower mode waits for nothing
        const nth = data?.type === 'set-permission-mode' ? require('./server/input-road.js').nthAct() : undefined;   // …its place among the person's acts, once and here: a card answered while it waits is the later one
        // (…a goal and a review as well, row B-fea9: they open a turn of their own, and the message typed before them comes first)
        const turn = !!data && (data.type === 'review-start' || (data.type === 'set-goal' && (data.action === 'resume' || (!data.action && !!data.goal))));
        const pick = data && (PICKS.has(data.type) || (data.type === 'set-goal' && data.action !== 'status') || turn) && sendUserInput && typeof sendUserInput.behind === 'function' ? sendUserInput.behind(data.sessionId, data.type === 'set-permission-mode' ? { mode: data.mode, by: data.by, nth, person: ws._personPage === true } : { turn, pin: turn && typeof data.typed === 'string' ? data.typed : null }) : null;
        if (pick) { saysGoalWaits(data, true); pick.then((its) => { if (its) saysGoalWaits(data, false); else if (turn) saysStopped(data); }); }
        if (pick && (!(await pick) || refusedUnread(data) || refusedMoving(data) || refusedOver(data))) return;   // a narrower mode went ahead of it, a card switched the mode after it, or the conversation takes nothing any more
        if (pick && turn && data.typed && ws.readyState !== WS_OPEN && sendUserInput.pinStands?.(data.sessionId, String(data.typed))) { console.log(`[ws] ${data.sessionId}: a typed goal waited, and its page is gone: it stands in the box, and is not set as well`); return; }   // …where the box has other words by now it is set, as it was typed
        try { await handleMessage(data, nth); }
        finally { if (held) sendHeldEnds(held, ws, data.sessionId, data.msgId, data.answered); }   // …and what became of it, wherever its page stands now — a send that threw waits no more either
        if (held && data.answered && !data.answered.ok) sendUserInput.refusedHeld?.(held, data.msgId, data.answered.code);   // …and its words come back from here where no page keeps them
      } catch (err) {
        // A malformed/unexpected client message must never crash the server
        // (observed: array extraArgs → .trim() TypeError killed the process).
        console.error('[ws] message handler error:', err.message, '| type:', data?.type);
        try { ws.send(JSON.stringify({ type: 'error', message: 'Internal error handling ' + (data?.type || 'message'), sessionId: data?.sessionId, reqId: data?.reqId })); } catch {} // the request it answers is named (r5: a create that throws ends its own wait, never every pending one)
      }
      });
    });

    // r3749: a LISTED conversation whose record could not be read — the person's acts other than Stop are refused BY NAME (each would change memory only)
    function refusedUnread(data) {
      const id = data && (typeof data.sessionId === 'string' ? data.sessionId : typeof data.webuiId === 'string' ? data.webuiId : null);   // (r3920: a rename names its row by webuiId)
      const s = id && activeSessions ? activeSessions.get(id) : null;
      if (!s || !s._metaUnread || META_UNREAD_PASSES.has(data.type)) return false;
      const nm = s._metaUnread.sock, files = s._metaUnread.why === 'files', w = files ? filesWords(FILES_PENDING_ACT, s._metaUnread) : { key: META_UNREAD_ACT, params: { name: nm }, text: META_UNREAD_ACT.replace('{name}', nm) };
      try { ws.send(JSON.stringify({ type: 'error', sessionId: id, reqId: data.reqId, code: 'session-meta-unread', why: s._metaUnread.why || null, message: `${nm}: ${files ? 'its files are still being read' : 'its record could not be read'} — ${String(data.type).slice(0, 40)} is refused (it would change memory only); Stop ends it` })); } catch { }
      try { ws.send(JSON.stringify({ type: 'server-notice', key: `meta-unread-act:${nm}:${Date.now()}`, text: w.text, level: 2, i18n: { key: w.key, params: w.params } })); } catch { }   // r3920: the asking page SHOWS it (a bare error has no page handler)
      return true;
    }
    // r11718 U2 (L1): refused BY NAME with the press's own handles echoed — its msgId (the page puts the words back in the box), its reqId
    // (a model press is answered), its id (a queue row ends) — never handed to a wrapper that is ending, never lost in silence
    function refusedMoving(data) {
      const id = data && typeof data.sessionId === 'string' ? data.sessionId : null;
      const s = id && activeSessions ? activeSessions.get(id) : null;
      if (!s || !s._moveHold || !MOVE_HELD.has(data.type)) return false;
      try { ws.send(JSON.stringify({ type: 'error', code: 'conversation-moving', scope: 'action', sessionId: id, msgId: data.msgId ?? null, reqId: data.reqId ?? null, id: typeof data.id === 'string' ? data.id : null, of: String(data.type).slice(0, 40), error: MOVING_WORDS, message: MOVING_WORDS })); } catch { }
      return true;
    }
    /** a goal waits here, or goes now: its page's own ten seconds for an answer rest meanwhile */
    function saysGoalWaits(data, waits) { if (data.type === 'set-goal') { try { ws.send(JSON.stringify({ type: 'goal-waits', sessionId: data.sessionId, waits })); } catch { } } }
    /** a goal or a review that a Stop found waiting: it would have opened a turn behind that Stop. Told to its page; where that one is gone, to those that are there, with the words that were typed */
    function saysStopped(data) {
      const words = data.type === 'review-start' ? 'Stop came first: no review was started.' : 'Stop came first: no goal was set.', gone = ws.readyState !== WS_OPEN, all = gone ? activeSessions.get(data.sessionId)?.clients : null;
      const text = JSON.stringify({ type: 'error', code: 'turn-stopped', scope: 'action', sessionId: data.sessionId, reqId: data.reqId ?? null, of: data.type, error: words, message: words, ...(gone && data.typed ? { typed: String(data.typed) } : {}) });
      for (const c of gone ? (all ? [...all.keys()] : []) : [ws]) if (c.readyState === WS_OPEN) { try { c.send(text); } catch { } }
    }
    // row B-b79a: …and one that waited behind a long message until its conversation was gone, or is being ended: said by name to the page that picked it
    function refusedOver(data) {
      const s = activeSessions.get(data.sessionId); if (s && !s._ending && !s._endState) return false;
      try { ws.send(JSON.stringify({ type: 'error', code: 'conversation-over', scope: 'action', sessionId: data.sessionId, reqId: data.reqId ?? null, of: data.type, error: OVER_WORDS, message: OVER_WORDS })); } catch { }
      return true;
    }
    // row B-8656: A RESTART PRESSED ON A PAGE THAT HAS NOT HEARD YET that this window went on with another conversation (it slept through a clear, or is of the release before, which asks nobody first) names the one that was let go: nothing is
    // ended, and it is told once. A page sends a press as two frames, and the second is sent again where its socket died: it says which conversation the press was for (`saw`); one of the release before says nothing there, and is known by its press.
    // A plain Terminate names none in either, and ends what the window runs
    function pressedOnLeft(data) {
      const s = activeSessions.get(data.sessionId), press = typeof data.press === 'string' ? data.press.slice(0, 16) : '', heard = !!press && leftPresses.has(press);
      const named = data.backendSessionId || data.saw, WS = require('./window-standing.js');
      if (!s || !(heard || WS.hasLeft(s, named) || (named && named === WS.heldIdOf(s) && require('./server/window-standing.js').current().goesYet(data.sessionId, s)))) return false;   // (or the one it still holds, while the hub knows already that its program runs another)
      if (!heard) {
        if (press) { leftPresses.add(press); if (leftPresses.size > 64) leftPresses.delete(leftPresses.values().next().value); }
        const words = s.mode === 'chat' ? CHAT_WENT_ON : TERMINAL_WENT_ON;
        console.log(`[session] ${data.sessionId}: a restart that names a conversation this window has let go ended nothing`);
        try { ws.send(JSON.stringify({ type: 'server-notice', key: `went-on-act:${data.sessionId}:${Date.now()}`, text: words, level: 2, i18n: { key: words, params: {} } })); } catch { }
      }
      try { ws.send(JSON.stringify({ type: 'killed', sessionId: data.sessionId, resolvedId: data.sessionId, ok: false, reason: 'went-on' })); } catch { }
      return true;
    }
    async function handleMessage(data, nth) {
      // B-cd4b: a restored survivor whose batched attach still waits (src/server/boot-restore.js) is attached at its first use —
      // every message below may read or write its pty (input, an interrupt, a resize, an attach)
      if (data && typeof data.sessionId === 'string' && activeSessions) { const s = activeSessions.get(data.sessionId); if (s && !s.pty && !s._ending && typeof s._attachPending === 'function') s._attachPending(); }   // B-318f: never under an end that is under way
      switch (data.type) {
        case 'create': {
          await convOps.openConversation(data, byOfWs(ws), { ws, attachedSessions }); // lane automation-verbs: THE seam — a ws caller runs its own create, byte-identical
          break;
        }
        case 'resume-pays': require('./server/fork-start.js').resumePays(ws, data, { activeSessions, accounts }); break;   // row B-a2bc: the Resume bar asks whose account an ended conversation goes on, before anything starts
        case 'model-goes': require('./server/fork-start.js').modelGoes(ws, data, { activeSessions, adapterRegistry, accounts, poolChooser }); break;   // row B-206b: Session Properties and the card's settings ask what an account they are about to save does with the conversation's model
        case 'fork-start': require('./server/fork-start.js').answer(ws, data, { activeSessions, adapterRegistry, hosts, accounts }); break;   // row B-a545: the Fork dialog asks what its create would start in, before it closes
        case 'set-permission-mode': {   // its road to the program, what settles it, and what a lost one says: src/server/press-road.js
          const session = activeSessions.get(data.sessionId);
          require('./server/press-road.js').pressMode(session, data.sessionId, session && adapterRegistry.get(session.backend), data.mode, data.by, { person: ws._personPage === true, nth });
          break;
        }

        // lane artifacts-model: the user's own save in an editor window linked to this chat (`from`) — the owning
        // conversation's deliverable row gets by:user edits+1 (its card patched) and ONE next-turn note (the stash, free)
        // lane door-signin-fixes: the page that started a Claude sign-in HOLDS its run (src/server/claude-signin.js) — this
        // socket's close releases it; a run nobody holds again within SIGNIN_ORPHAN_MS is cancelled, not left to its TTL
        case 'claude-signin-hold': {
          try { require('./server/claude-signin.js').socketHold(ws, data); } catch { }
          break;
        }
        case 'artifact-touch': {
          try { require('./server/artifact-registry.js').touch({ sessionId: data.sessionId, host: data.host || '', path: data.path, summary: String(data.summary || '').slice(0, 300) }); } catch (e) { console.warn('[artifacts] touch failed:', e.message); }
          break;
        }
        case 'set-model': case 'set-effort': pressKnob(ws, data); break;

        // LIVE RESPONSE STYLE (2.369.58). The per-session `outputStyle` slot is
        // harness-neutral; WHEN it can be applied is not, and that verdict lives
        // in the caps row, never in a backend id:
        //   · responseStyle.live === false (claude) ⇒ REFUSED here with the
        //     reason; the chip's menu shows "Restart now to apply" instead.
        //   · a value outside the harness's own vocabulary ⇒ REFUSED (the enum
        //     is closed upstream; sending it would fail server-side silently).
        //   · the RUNNING wrapper must advert it too (the 2.361.1/2.364.1 skew
        //     rule): a codex session spawned before this release drops the
        //     unknown stdin verb without a word.
        // Persisted to session meta + broadcast so every client's chip agrees.
        case 'set-response-style': {
          const session = activeSessions.get(data.sessionId);
          // TWO refusal codes, because they mean different things to the UI
          // (2.369.58 r2 — the 2.363.1 law: one error type with several meanings
          // must split by code): 'style-wrapper-old' = THIS session's wrapper
          // will never serve the verb ⇒ the client stops offering the live
          // switch and shows "Restart now to apply"; 'style-not-live' = every
          // other reason (dead session, spawn-only harness, unknown value, a
          // sidecar not written YET) ⇒ the client changes no capability belief.
          const refuse = (message, code = 'style-not-live') => { try { ws.send(JSON.stringify({ type: 'error', code, scope: 'action', sessionId: data.sessionId, error: message, message })); } catch { } };
          if (!session?.pty || session.mode !== 'chat') { refuse('This action needs a live chat session.'); break; }
          let label = session.backend;
          try { label = harnessOf(session.backend).label || label; } catch { }
          const rs = capsOf(session.backend).responseStyle || { live: false, closed: true, values: [] };
          if (!rs.live) { refuse(`${label} only reads its response style at startup — restart the session to apply a change.`); break; }
          const style = typeof data.style === 'string' ? data.style.trim() : '';
          // Only a CLOSED vocabulary may reject: an open one (user-defined
          // styles) would eat a value the harness understands perfectly well.
          if (style && rs.closed && !rs.values.includes(style)) { refuse(`${label} does not accept the response style "${style}" (it knows: ${rs.values.join(', ')}).`); break; }
          const wcaps = wrapperCaps(BUFFERS_DIR, data.sessionId, session.socketPath);
          if (!wcaps.responseStyle) {
            const started = wcaps.startedAt ? new Date(wcaps.startedAt).toISOString().replace('T', ' ').slice(0, 16) + ' UTC' : 'unknown time';
            refuse(wcaps.reason === 'no-sidecar'
              ? 'This session\'s agent has not reported its capabilities yet (still starting up?) — try again in a moment.'
              : `This session's agent (started ${started}) predates the live style switch. Terminate + Resume the session to change it.`,
              wcaps.reason === 'no-sidecar' ? 'style-not-live' : 'style-wrapper-old');
            console.log(`[${data.sessionId}] set-response-style REFUSED: wrapper caps ${wcaps.reason} (pid ${wcaps.pid}, started ${wcaps.startedAt})`);
            break;
          }
          const adapter = adapterRegistry.get(session.backend);
          let payload;
          try { payload = adapter.formatSetResponseStyle(style); }
          catch (e) { refuse(e.message); break; }
          session.pty.write(payload + '\n');
          session._outputStyle = style || null;
          Promise.resolve(session.sockName ? writeSessionMeta(session.sockName, { ...readSessionMeta(session.sockName), outputStyle: session._outputStyle }, { durable: true, press: true }) : true).then((ok) => {
            broadcastToSession(session, data.sessionId, { type: 'response-style-updated', sessionId: data.sessionId, outputStyle: session._outputStyle, live: true });
            ((ok) => { if (ok === false) { try { ws.send(JSON.stringify({ type: 'error', code: 'not-durable', scope: 'action', sessionId: data.sessionId, ...whyNot(), error: 'Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.', message: 'Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.' })); } catch { } } })(ok);
          }, () => { });
          break;
        }

        case 'input': {
          const session = activeSessions.get(data.sessionId);
          if (!session?.pty) break;
          // B-318f (主开发 r9058 (1)): AN ENDED ROW TAKES NO KEYS — while its end runs, and once it was ended and is not proven gone, a person
          // ended it: nothing typed is written into it (its row's own word, «Ending…» / «Ended, not proven gone», says why)
          if (session._ending || session._endState) break;
          // KEYS ARE A TERMINAL'S (row B-437e unit 3b, 主开发 r15702 (ii)): a chat conversation's input takes our own frames, each made by the door that
          // checked it; a page's own bytes in there would be any verb its wrapper serves, asked by nobody (a rewind among them). No page sends them
          if (session.mode === 'chat') { try { ws.send(JSON.stringify({ type: 'error', code: 'not-a-terminal', scope: 'action', sessionId: data.sessionId, error: 'This conversation takes messages, not keys: nothing was sent.', message: 'This conversation takes messages, not keys: nothing was sent.' })); } catch { } break; }
          // B-1c52: behind an interactive conversation's terminal stands its wrapper, which takes frames: the old keys could spell any of them. A person's keys have a frame of their own
          if (require('./server/interactive-door.js').isInteractive(session)) { require('./server/interactive-door.js').refuseOldKeys(ws, session, data.sessionId); break; }
          // Terminal query-response arbitration: with dtach every attached
          // browser client is a full terminal emulator, so an app's query
          // (\e[6n cursor pos, \e]11;? bg color, DA…) is answered by EVERY
          // client — the app consumes one answer and the tty ECHOES the extras
          // as literal "^[]11;rgb:…^[[3;1R" junk at the prompt (real report,
          // 2 clients attached). Responses are pure well-known sequences that
          // never share a chunk with typed input: forward them only from ONE
          // designated client (the size owner, else the oldest attached).
          // Known collision (accepted): modified-F3 is \e[1;2R = CPR shape —
          // a non-owner client's Shift+F3 in a multi-client session is eaten.
          const chunk = data.data;
          if (typeof chunk === 'string' && session.clients?.size > 1
              && chunk.includes('\x1b') && !chunk.replace(TERM_QUERY_RESP_RE, '')) {
            const owner = (session._sizeOwnerWs && session.clients.has(session._sizeOwnerWs))
              ? session._sizeOwnerWs : session.clients.keys().next().value;
            if (owner && owner !== ws) break;
          }
          // a PERSON is typing into this session: the next UserPromptSubmit is
          // theirs, so prompt-context may hand it the next-turn group reports
          // (design-communication-panel §22 D2 — never on a machine turn)
          if (ws._personPage === true && isTypedInput(chunk)) session._personTypedAt = Date.now();   // row B-0848, step two: …and by the proof of this socket's handshake it is a person: with that a message sent there may be one's (src/older-in-place.js wrote)
          if (isTypedInput(chunk)) session._userInputAt = Date.now();
          session.pty.write(chunk);
          if (/[\r\n]/.test(chunk) && isTypedInput(chunk)) require('./server/member-holds.js').wrote(session);   // (a line of the user's ends its hold in a team, as a message does)
          break;
        }

        case 'chat-input': {
          // THE TYPING PATH lives in src/server/user-input.js (design-user-inbox-reply
          // D1.1): ONE implementation shared with the For-you reply route. The two
          // SEND refusals answer this socket (code 'input-rejected' — a send
          // refusal, never an attach failure: inc-mt2arppw); since row B-437e's
          // follow every refusal that was silent answers it too, by name (below).
          // `steer` = the person's door (.361): hand it to the running turn — only `true` counts
          const r = sendUserInput(data.sessionId, data.text, { msgId: data.msgId, origin: 'ws', steer: data.steer === true, typedIn: typeof data.typedIn === 'string' ? data.typedIn : null });
          if (!r.ok && (r.code === 'input_rejected' || r.code === 'too_large')) {
            try { ws.send(JSON.stringify({ type: 'error', code: 'input-rejected', sessionId: data.sessionId, msgId: data.msgId ?? null, error: r.error, message: r.error })); } catch { }   // row B-437e (r6527): with THAT send's id — its words come back
          }
          if (!r.ok && r.code === 'rewind_out') { try { ws.send(JSON.stringify({ type: 'error', code: 'rewind-out', scope: 'action', sessionId: data.sessionId, msgId: data.msgId ?? null, left: r.left, error: r.error, message: r.error })); } catch { } } // B-437e: the words come back to the box
          // row B-437e's follow (主开发 r6573 (4), r6799): THE SILENT REFUSALS answered BY NAME, with THAT send's id — no live session,
          // not a chat session (an ended row too), a survivor not reconnected, one being reconnected, a write the session did not take:
          // one frame, the code as `reason` (the undelivered door's own name, `send-refused`), scoped to the action (a page from before
          // reads it as one line). 主开发 r11186 M1: THE LAW HELD BY FORM — every code src/server/user-input.js send() can return that is
          // not a success is ANSWERED on this socket (SEND_ANSWERS: its frame) or stands in NOT_THIS_ROAD with its why; a new code with
          // neither is red (scripts/test-checkpoints.mjs §9 reads send()'s returns against both) — and is answered here all the same
          // conversation_moving (r11718 U2; the idle-move chain's train form): the held door refuses a moved conversation's words by name
          // before this case (refusedMoving, above handleMessage); a hold set while this case awaits is answered here, on this socket
          const SEND_ANSWERS = { input_rejected: 'input-rejected', too_large: 'input-rejected', rewind_out: 'rewind-out', no_session: 'send-refused', not_chat: 'send-refused', attach_failed: 'send-refused', reconnecting: 'send-refused', send_failed: 'send-refused', conversation_moving: 'send-refused', stopped_first: 'send-refused', not_stored: 'send-refused', cleared_since: 'send-refused' };
          const NOT_THIS_ROAD = { not_mid_turn: 'a group hand-over\'s own (origin group-handover): this road never hands over', stopping: 'a group hand-over\'s own', not_steerable: 'a group hand-over\'s own' };
          if (!r.ok && (SEND_ANSWERS[r.code] === 'send-refused' || (!SEND_ANSWERS[r.code] && !NOT_THIS_ROAD[r.code]))) { try { ws.send(JSON.stringify({ type: 'error', code: 'send-refused', scope: 'action', reason: r.code, sessionId: data.sessionId, msgId: data.msgId ?? null, error: r.error, message: r.error, ...(r.code === 'cleared_since' ? { typedIn: data.typedIn, now: r.now } : {}) })); } catch { } }
          if (r.ok && ws._personPage === true) require('./server/delivery-wake-line.js').current()?.spoke(data.sessionId);   // row B-ae0a: who writes there has seen what stands above the box
          if (r.ok && Array.isArray(data.draftPictures)) require('./server/draft-pictures.js').current()?.takeOut(data.draftPictures);   // row B-1e68: the pictures that had come back into the box went with it: their rows are over, on every page
          data.answered = r;   // a message the hub held (above): its answer reaches its page on whatever socket it stands now
          break;
        }

        // row B-1e68: the ✕ on a picture that came back into the box (or that could not be fetched): its row goes, on every page of the conversation
        case 'draft-pictures-remove': {
          require('./server/draft-pictures.js').current()?.takeOut(data.ids);
          break;
        }

        // Auto-continue-after-limit: the live per-session toggle (2.368.0). The
        // wait itself lives server-side (src/server/auto-resume.js) so it
        // survives a reload, a reconnect and a server restart.
        case 'auto-resume': {
          const st = autoResume?.setEnabled?.(data.sessionId, !!data.enabled) || null;
          try { ws.send(JSON.stringify({ type: 'auto-resume', sessionId: data.sessionId, status: st })); } catch { }
          break;
        }

        // Manual codex quota read (2.368.21): the on-demand rateLimits read
        // rides the session's own app-server via a wrapper stdin verb
        // (official client makes the fetch; §ban-safety). Result comes back
        // on the normal event stream. Gated on the harness's CAPABILITY row,
        // never a backend id (2.369.151): the live-app-server rung
        // `quotaProbe === 'rpc-rate-limits'` — the same rung
        // usage-pool-engine's probeQuotaForKey writes this verb on.
        // The RESET-CREDIT verb is NOT a ws case any more (design-reset-credits
        // r2): it was a second writer outside the engine's ONE writer — no
        // spend ceiling, no per-identity floor, no origin, so its failure walked
        // the switch/wait ladder as an auto attempt. A person spends a credit
        // through POST /api/accounts/:id/reset-credit (the confirm dialog), which
        // writes through writeResetCredit; an old client's frame now gets the
        // `unknown-type` answer.
        case 'codex-read-limits': {
          const session = activeSessions.get(data.sessionId);
          const qcaps = capsOf(session?.backend);
          const served = qcaps.quotaProbe === 'rpc-rate-limits';
          if (session?.pty && session.mode === 'chat' && served) {
            try { session.pty.write(JSON.stringify({ type: data.type }) + '\n'); } catch { }
          } else {
            try { ws.send(JSON.stringify({ type: 'error', sessionId: data.sessionId, code: 'not-codex-chat', message: 'This action needs a live Codex chat session.' })); } catch { }
          }
          break;
        }

        // THE REWIND (B-437e): the person's «Rewind to here» on one of their own messages — the verdict, the plan and the
        // harness's request in src/server/rewind-requests.js; the answer rides the conversation's stream (`rewind-answer`)
        case 'rewind': {
          const { nowNamed } = require('./server/card-lines.js'), due = SHORT.awaited(activeSessions.get(data.sessionId), nowNamed(activeSessions.get(data.sessionId), data.msgId));   // its row is on its way: waited for (主开发 r18380)
          const came = !due || await due, session = activeSessions.get(data.sessionId);
          const r = !came ? { ok: false, reason: 'rebuilding', cls: 'busy' } : require('./server/rewind-requests.js').requestRewind({ session, msgId: data.msgId, lastSeenUuid: data.lastSeenUuid, shownTo: data.shownTo, by: ws._personPage === true ? byOfWs(ws) : null, reqId: typeof data.reqId === 'string' ? data.reqId : null, dryRun: data.dryRun === true, expectTaken: Number.isFinite(data.expectTaken) ? data.expectTaken : null, expectTurns: Number.isFinite(data.expectTurns) ? data.expectTurns : null });
          // `notLoaded`: a window that a Resume opened drew its first page by itself, and the hub reads the list at an attach alone: nothing «changed meanwhile», the page attaches and asks again (chat-view.js _rewindOnceLoaded)
          try { ws.send(JSON.stringify({ type: 'rewind-result', sessionId: data.sessionId, reqId: data.reqId ?? null, msgId: data.msgId ?? null, ...r, ...(r.reason === 'target-not-found' && SHORT.rowless(session) ? { noRows: true } : {}), ...(r.reason === 'target-not-found' && session && session._historyLoaded !== true ? { reason: 'rebuilding', cls: 'busy', notLoaded: true } : {}), ...(r.reason === 'target-not-found' && SHORT.cleared(session) ? { reason: 'not-a-point', cls: 'cannot' } : {}) })); } catch { }
          break;
        }

        case 'rewind-files': {   // B-437e files tier: the confirm's facts (dryRun) or a press with its choice — src/server/rewind-files-door.js; the PERSON only
          const session = activeSessions.get(data.sessionId), D = require('./server/rewind-files-door.js'), by = ws._personPage === true ? byOfWs(ws) : null;
          const conv = require('./server/rewind-kept-door.js').convKeyOf(session);   // the CONVERSATION's own folder (the kept copies follow it across a resume — r2372 (1))
          const due = data.dryRun === true ? SHORT.awaited(session, require('./server/card-lines.js').nowNamed(session, data.msgId)) : null, confirm = () => D.filesConfirmOf({ session: activeSessions.get(data.sessionId) || session, msgId: data.msgId, by, hosts, conv });   // …as the confirm it stands in
          const job = data.dryRun === true ? (due ? due.then(confirm) : confirm())
            : D.pressFiles({ session, msgId: data.msgId, by, hosts, conv, choice: data.choice, drawn: data.drawn || null, lastSeenUuid: data.lastSeenUuid, shownTo: data.shownTo, expectTaken: Number.isFinite(data.expectTaken) ? data.expectTaken : null, expectTurns: Number.isFinite(data.expectTurns) ? data.expectTurns : null, reqId: typeof data.reqId === 'string' ? data.reqId : null });
          const reply = (r) => { try { ws.send(JSON.stringify({ type: 'rewind-files-result', sessionId: data.sessionId, reqId: data.reqId ?? null, msgId: data.msgId ?? null, ...r, ...(r.reason === 'target-not-found' && SHORT.cleared(session) ? { reason: 'not-a-point', cls: 'cannot' } : {}) })); } catch { } };
          job.then((r) => { reply(r); if (data.dryRun !== true) require('./server/rewind-kept-door.js').afterFilesPress(session, conv, r, { broadcastToSession, hosts, msgId: require('./server/card-lines.js').nowNamed(session, data.msgId), sid: data.sessionId }); }, (e) => { console.error('[rewind-files] the door failed:', e && e.message); reply({ ok: false, reason: 'door-failed', cls: 'failed' }); });   // a throw is said, never a silent page
          break;
        }

        case 'rewind-files-put-back': {   // B-437e the kept copy: «put my files back as they were» — the plan (dryRun) or the act; the PERSON only; files only
          const session = activeSessions.get(data.sessionId), by = ws._personPage === true ? byOfWs(ws) : null;
          const reply = (r) => { try { ws.send(JSON.stringify({ type: 'rewind-files-put-back-result', sessionId: data.sessionId, reqId: data.reqId ?? null, press: data.press ?? null, ...r })); } catch { } };
          const conv = require('./server/rewind-kept-door.js').convKeyOf(session);   // the conversation's own folder (r2372 (1))
          require('./server/rewind-kept-door.js').putBack({ session, conv, press: data.press, by, hosts, dryRun: data.dryRun === true, expect: Array.isArray(data.expect) ? data.expect : null })
            .then((r) => { reply(r); require('./server/rewind-kept-door.js').afterPutBack(session, conv, data.press, r, { broadcastToSession, hosts, sid: data.sessionId }); }, (e) => { console.error('[rewind-files] the put-back failed:', e && e.message); reply({ ok: false, reason: 'door-failed', cls: 'failed' }); });
          break;
        }

        case 'undelivered-resend':
        case 'undelivered-dismiss': {   // B-5a4d root unit 3: «Send again» / «Dismiss» on a message proven not delivered — a PERSON's press only
          // (the page verdict proved at this socket's handshake); the answer goes to THIS window alone, the end state to every window by the
          // wrapper's own word (src/server/undelivered-door.js)
          const session = activeSessions.get(data.sessionId), D = require('./server/undelivered-door.js'), by = ws._personPage === true ? byOfWs(ws) : null;
          const msgId = typeof data.msgId === 'string' ? data.msgId : null;
          const r = data.type === 'undelivered-resend' ? await D.resend(session, data.sessionId, { by, msgId, sendUserInput }) : D.dismiss(session, data.sessionId, { by, msgId });
          if (r.ok && by && data.type === 'undelivered-resend') require('./server/delivery-wake-line.js').current()?.spoke(data.sessionId);   // row B-ae0a: …as a message typed there
          try { ws.send(JSON.stringify({ type: data.type + '-result', sessionId: data.sessionId, reqId: data.reqId ?? null, msgId, ...r })); } catch { }
          break;
        }

        case 'end-left-behind': {   // B-69a7: «End them» — a PERSON's press only (the page verdict proved at this socket's handshake)
          const session = activeSessions.get(data.sessionId);
          require('./server/left-behind-door.js').endLeft(session, { by: ws._personPage === true ? byOfWs(ws) : null, at: data.at, hosts })
            .then((r) => { try { ws.send(JSON.stringify({ type: 'end-left-behind-result', sessionId: data.sessionId, reqId: data.reqId ?? null, ...r })); } catch { } }, () => { });
          break;
        }

        case 'interactive-watch': {   // B-1c52 the third mode: this page looks at the program's own screen, or away (src/server/interactive-door.js)
          const r = require('./server/interactive-door.js').watch(ws, activeSessions.get(data.sessionId), data);
          if (!r.ok) try { ws.send(JSON.stringify({ type: 'interactive-watch-result', sessionId: data.sessionId, view: data.view ?? null, ...r })); } catch { }
          break;
        }

        case 'interactive-keys': {   // …and a PERSON's keys for it (the page verdict proved at this socket's handshake): never the old `input`
          require('./server/interactive-door.js').keys(ws, activeSessions.get(data.sessionId), data)
            .catch((e) => { console.error('[interactive] the keys were not handled:', (e && (e.code || e.name)) || 'an error'); return { ok: false, code: 'no-answer' }; })
            .then((r) => { try { ws.send(JSON.stringify({ type: 'interactive-keys-result', sessionId: data.sessionId, view: data.view ?? null, reqId: data.reqId ?? null, ...r })); } catch { } });
          break;
        }
        case 'interactive-act': {   // …and what a PERSON does in it, by name: a message, a Stop, the answer to an ask (src/server/interactive-hand.js). A press of a page, never of a clock or an agent
          const its = activeSessions.get(data.sessionId), back = (texts) => require('./server/queue-putback.js').create({ getSyncStore, activeSessions }).back(its, data.sessionId, texts);
          require('./server/interactive-hand.js').act(ws, its, data, { back })
            .then((r) => { try { ws.send(JSON.stringify({ type: 'interactive-act-result', sessionId: data.sessionId, reqId: data.reqId ?? null, act: String(data.act || '').slice(0, 40), ...r })); } catch { } });
          break;
        }

        case 'interrupt': {   // STOP: src/server/press-road.js. `person` = a PERSON's press (proven at this socket's handshake)
          const session = activeSessions.get(data.sessionId);
          if (sendUserInput && typeof sendUserInput.stopAsked === 'function') sendUserInput.stopAsked(data.sessionId);   // «big message»: what still lands, or waits behind such a one, is not sent after this Stop
          // B-0bd4 U1: a withheld second step is said where the Stop was pressed (every page; not kept: each conversation once, by its adapter)
          const say = (w) => { try { ctx.serverNotice?.(`interrupt-second-step:${data.sessionId}`, w.text, { level: 'warn', i18n: w.i18n, keep: false }); } catch { } };
          require('./server/press-road.js').pressStop(session, data.sessionId, session && adapterRegistry.get(session.backend), { person: ws._personPage === true, say });
          break;
        }

        // QUEUE OPS on a message the user sent mid-turn (remove / steer /
        // steer-all / reorder / edit / run-now / run-all). TWO gates, both
        // required:
        //   ① the HARNESS's verb table (`inputModes.queueVerbs` in
        //      backend-caps — never a backend id), i.e. what this KIND of
        //      agent can do at all;
        //   ② the RUNNING WRAPPER's own advert (`caps.queueVerbs` in the
        //      sidecar IT writes, read through wrapperCaps; a remote wrapper's
        //      sidecar lives on ITS machine, so the in-band verb list its
        //      queue publication carries is the fallback). A codex session
        //      spawned before this release wears ① and would answer ② with the
        //      three legacy verbs: its wrapper drops an unknown stdin verb
        //      SILENTLY — the 2.361.1/2.364.1 skew class, where a static
        //      capability was trusted for a long-lived process. Never cache a
        //      negative verdict (a wrapper resuming a huge thread writes its
        //      sidecar late) — this is a rare user action, so read it each time.
        // The reply is a CODED, `scope:'action'` error carrying a machine
        // `reason` as well as the sentence: the client renders it in-chat and
        // leaves the live window alone (the inc-mt2arppw rule).
        case 'queue-op': {
          const session = activeSessions.get(data.sessionId);
          // The refusal ECHOES the op and its id: this reply never becomes a
          // `queue_op_result` (the wrapper never saw the frame), so the id is
          // the only way the strip can find the row it marked pending and end
          // it (round-2 verifier — those rows spun forever).
          const refuse = (message, reason) => { try { ws.send(JSON.stringify({ type: 'error', code: 'queue-op-unsupported', reason: reason || 'unsupported', scope: 'action', sessionId: data.sessionId, op: data.op || null, id: data.id || null, error: message, message })); } catch { } };
          if (!session?.pty || session.mode !== 'chat') { refuse('This action needs a live chat session.', 'not-live'); break; }
          const adapter = adapterRegistry.get(session.backend);
          if (!adapter) { refuse(`No adapter for backend "${session.backend}".`, 'no-adapter'); break; }
          const modes = capsOf(session.backend).inputModes || {};
          const harnessVerbs = modes.queueVerbs || [];
          // harnessOf THROWS on an unknown id by design — the label is chrome,
          // so it degrades to the id rather than taking the socket down.
          let label = session.backend;
          try { label = harnessOf(session.backend).label || label; } catch { }
          if (!harnessVerbs.length) { refuse(`${label} owns its own input queue — VibeSpace cannot list or change it.`, 'no-queue-ops'); break; }
          if (!harnessVerbs.includes(data.op)) { refuse(queueVerbRefusal(data.op, label), 'verb-unsupported'); break; }
          // Sidecar advert OR the in-band proof: a REMOTE wrapper writes its
          // sidecar on ITS OWN machine, so `no-sidecar` there means "not local",
          // not "old" — but a wrapper that has actually published a queue on
          // this stream demonstrably serves the verbs it named in that
          // publication (and the legacy three if it named none).
          const wcaps = wrapperCaps(BUFFERS_DIR, data.sessionId, session.socketPath);
          const inBand = session._normalizer?.queueVerbsPublished?.();
          const served = wcaps.inputQueue ? wcaps.queueVerbs
            : (Array.isArray(inBand) ? inBand
              : (session._normalizer?.queuePublished?.() ? LEGACY_QUEUE_VERBS.slice() : null));
          if (!served) {
            const started = wcaps.startedAt ? new Date(wcaps.startedAt).toISOString().replace('T', ' ').slice(0, 16) + ' UTC' : 'unknown time';
            refuse(wcaps.reason === 'no-sidecar'
              ? 'This session\'s agent has not reported its capabilities yet (still starting up?) — try again in a moment.'
              : `This session's agent (started ${started}) predates the input-queue update, so it cannot act on its queue: the message runs when the current turn ends. Terminate + Resume the session to get the controls.`, 'wrapper-no-queue');
            console.log(`[${data.sessionId}] queue-op ${data.op} REFUSED: wrapper caps ${wcaps.reason} (pid ${wcaps.pid}, started ${wcaps.startedAt})`);
            break;
          }
          if (!served.includes(data.op)) {
            refuse(`This session's agent is an older build that does not serve "${data.op}" — it serves ${served.join(', ')}. Terminate + Resume the session to get the newer controls.`, 'wrapper-verb-skew');
            console.log(`[${data.sessionId}] queue-op ${data.op} REFUSED: running wrapper serves [${served.join(',')}]`);
            break;
          }
          // SIZE, BEFORE THE FRAME IS BUILT: `edit` is the one verb that
          // carries user text, and this frame reaches the wrapper over RAW PTY
          // STDIN — the `input` case routes anything large through the frame
          // file precisely because a big pty write gets shredded (the
          // 79928a2b/c1206711 class). Refuse with evidence rather than send
          // something that may arrive in pieces; the client keeps the typed
          // text and re-opens the editor on the refusal.
          if (typeof data.text === 'string' && data.text.length > QUEUE_EDIT_MAX_CHARS) {
            refuse(`That edit is too long (${data.text.length.toLocaleString('en-US')} characters; the limit is ${QUEUE_EDIT_MAX_CHARS.toLocaleString('en-US')}): it was NOT saved. Shorten it, or remove the queued message and send a new one.`, 'text-too-long');
            break;
          }
          let payload;
          try {
            payload = adapter.formatQueueOp({
              op: data.op,
              id: data.id || null,
              // `afterId: null` MEANS the front of the queue — carry the key
              // only when the client actually sent one, so the adapter can
              // tell "front" from "no anchor" and refuse the latter.
              ...('afterId' in data ? { afterId: data.afterId === null ? null : String(data.afterId || '') } : {}),
              ...('text' in data ? { text: typeof data.text === 'string' ? data.text : '' } : {}),
            });
          }
          catch (e) { refuse(e.message, 'malformed'); break; }
          // …and the frame ITSELF, after JSON escaping (a control-char-heavy
          // string grows sixfold): the char cap above does not bound this one.
          if (payload.length > QUEUE_OP_MAX_BYTES) {
            refuse(`That queue action does not fit in one message to the agent (${payload.length.toLocaleString('en-US')} bytes; the limit is ${QUEUE_OP_MAX_BYTES.toLocaleString('en-US')}): it was NOT sent.`, 'frame-too-large');
            console.log(`[${data.sessionId}] queue-op ${data.op} REFUSED: frame ${payload.length}B over the ${QUEUE_OP_MAX_BYTES}B pty-stdin ceiling`);
            break;
          }
          session.pty.write(payload + '\n');
          break;
        }

        // Start a code review (§2.13). Gated on the HARNESS caps row, never on
        // a backend id — the client's own button already reads the mirror of
        // this row, and a server that disagreed would silently drop the frame.
        case 'review-start': {
          const session = activeSessions.get(data.sessionId);
          if (session?.pty && session.mode === 'chat' && capsOf(session.backend).review && data.target) {
            require('./server/turn-log.js').reviewAsked(session);
            session.pty.write(JSON.stringify({
              type: 'review-start',
              target: data.target,
              delivery: data.delivery || undefined,
            }) + '\n');
          }
          break;
        }

        case 'permission-response': {
          // ASK cards raised by the OpenCode SERVE are answered on the serve's
          // OWN route (S9 remainder piece (b), B-eac2) — not on a session's
          // stdin, because the conversation may have no live process here at
          // all (a stopped conversation opened read-only still shows a pending
          // ask). The card forwards the `via` the record that created it
          // carried, so this layer never guesses a backend, and `host` makes
          // the answer land on the machine the serve runs on.
          if (data.via === 'opencode-serve') {
            const { access } = require('./server/opencode-access');
            const answers = (data.toolInput && data.toolInput.answers) || {};
            const act = data.approved
              ? access().call(data.host || null, 'answer', { requestId: data.requestId, answers })
              : access().call(data.host || null, 'reject', { requestId: data.requestId });
            const W = require('./server/who-acts.js'), who = W.kept(), via = W.door();   // (the book of decisions: whose answer, once that server has taken it, which names the conversation)
            act.then((r) => { try { require('./server/mode-notes.js').noteAnswer(activeSessions.get(data.sessionId) || null, data.sessionId, { approved: !!data.approved, tool: 'AskUserQuestion' }, { who, via, ask: data.requestId, conv: (r && r.sessionID) || null }); } catch { } }, () => { });
            act.catch((e) => {
              // a refused answer MUST reach the user: the card already flipped
              // itself to "answered" optimistically, so silence would be a lie.
              // `scope:'action'` is LOAD-BEARING (2.363.1, inc-mt2arppw): a
              // session-scoped `error` frame without it is read as "attach
              // failed" and flips the LIVE window into the read-only Resume
              // bar — an OpenCode question we could not answer must refuse ONE
              // ACTION, never condemn the conversation.
              try { ws.send(JSON.stringify({ type: 'error', scope: 'action', code: 'opencode-question', sessionId: data.sessionId, requestId: data.requestId, error: `OpenCode did not accept the answer: ${e.message}`, message: `OpenCode did not accept the answer: ${e.message}` })); } catch { }
            });
            break;
          }
          // THE one answer path (src/server/permission-answer.js) — the browser takeover's stale sweep answers through it too.
          // A client's own Deny keeps the CLI's sentence: `denyMessage` is the server's alone (a stale answer names
          // browser_paused, and a client must not be able to paint a card "stale" by sending one)
          // lane S1: a HELPER's ask answered from its View Log window names that
          // window's virtual id (`sub-<tool_use_id>`) — the answer belongs on the
          // PARENT's stdin (the CLI's request ids are process-wide), found by the
          // request it answers. A frame no live session can take is SAID, never
          // dropped (the card already flipped itself optimistically).
          // verify r3: the whole case is ONE lookup into the ask's transition table
          // (src/helper-ask.js askTransition, through helper-asks.answerFrame): which live
          // session answers, what it knows about the request, and whether a press from
          // that state WRITES (asked / unknown — the CLI decides) or is REFUSED by code
          // (permission-settled: answered from the other window, withdrawn by the CLI,
          // its helper over; permission-unrouted: no live session holds it — a stale View
          // Log window after Terminate + Resume). The refusal is said in the window that
          // pressed the button (its card flipped itself optimistically).
          const r = require('./server/helper-asks').answerFrame(data, { activeSessions, adapterRegistry, feedLive });
          if (!r.ok) { try { ws.send(JSON.stringify({ type: 'error', scope: 'action', code: r.code, sessionId: data.sessionId, requestId: data.requestId, settled: r.state, error: r.words, message: r.words })); } catch { } }
          break;
        }

        // a window was closed whose box kept the words of messages that wait here: were they refused, nobody would give them back (src/server/user-input.js letGo)
        case 'sends-let-go': { sendUserInput?.letGo?.(activeSessions.get(data.sessionId), data.ids, ws); break; }

        case 'set-goal': {
          const session = activeSessions.get(data.sessionId);
          if (session?.mode === 'chat') {
            // B-437e (主开发 r2682): a person's goal set / clear / resume waits on a rewind that is out, refused by name as typing is
            // (src/server/rewind-requests.js goalFenceOf); reading the goal is never stopped
            const fenced = require('./server/rewind-requests.js').goalFenceOf(session, data.action);
            if (fenced) { try { ws.send(JSON.stringify({ type: 'error', code: 'rewind-out', scope: 'goal', sessionId: data.sessionId, left: fenced.left, error: fenced.error, message: fenced.error })); } catch { } break; }
            if (data.action === 'status') {
              const goal = session._goal;
              const prev = session._prevGoal;
              let msg = goal ? `Goal active: ${goal}\n\`/goal clear\` to remove, \`/goal <new text>\` to replace.` : 'No goal set. Usage: `/goal <condition>`';
              if (!goal && prev) msg += `\nPrevious goal available — \`/goal resume\` to re-activate.`;
              ws.send(JSON.stringify({ type: 'goal-updated', sessionId: data.sessionId, goal: session._goal || null, statusMsg: msg }));
            } else if (data.action === 'resume') {
              const prev = session._prevGoal;
              if (!prev) {
                ws.send(JSON.stringify({ type: 'goal-updated', sessionId: data.sessionId, goal: null, statusMsg: 'No previous goal to resume.' }));
              } else {
                session._goal = prev;
                session._prevGoal = null;
                session._goalStatus = 'active';
                session._lastGoalStatusUuid = null; // fresh native goal → re-sync from JSONL
                if (session.pty) { require('./server/turn-log.js').goalSet(session, prev); session.pty.write(JSON.stringify({ type: 'set-goal', goal: prev }) + '\n'); }
                broadcastToSession(session, data.sessionId, { type: 'goal-updated', sessionId: data.sessionId, goal: prev, goalStatus: 'active', statusMsg: `Goal resumed: ${prev}` });
              }
            } else {
              const goalText = data.goal || null;
              // Save the previous goal for /goal resume on BOTH clear and
              // replace (both backends natively replace an active goal:
              // Claude /goal swaps the Stop-hook condition; Codex
              // thread/goal/set updates/replaces, steering a running turn)
              if (session._goal && session._goal !== goalText) {
                session._prevGoal = session._goal;
                // /goal resume survives restarts (2.219.0): stash in session meta
                try { if (session.sockName) writeSessionMeta(session.sockName, { ...readSessionMeta(session.sockName), prevGoal: session._prevGoal }, { durable: true, press: true }).then((ok) => { if (ok === false) { try { ws.send(JSON.stringify({ type: 'error', code: 'not-durable', scope: 'action', sessionId: data.sessionId, ...whyNot(), error: 'Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.', message: 'Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.' })); } catch { } } }, () => { }); } catch {}
              }
              if (session.pty) { { const TL = require('./server/turn-log.js'); if (goalText) TL.goalSet(session, goalText); else TL.dropped(session, TL.GOAL_DOOR); } session.pty.write(JSON.stringify({ type: 'set-goal', goal: goalText }) + '\n'); }
              session._goal = goalText;
              session._goalStatus = goalText ? 'active' : null;
              session._goalElapsed = 0;
              session._lastGoalStatusUuid = null;
              const msg = goalText ? `Goal set: ${goalText}` : `Goal cleared`;
              broadcastToSession(session, data.sessionId, { type: 'goal-updated', sessionId: data.sessionId, goal: goalText, goalStatus: session._goalStatus, goalElapsed: 0, statusMsg: msg });
            }
          }
          break;
        }

        case 'rename-session': {
          convOps.renameConversation(data, data.name, byOfWs(ws)); // the seam — the body is conversation-ops' renameSession (L1 moved it there whole)
          break;
        }

        case 'resize': {
          const session = activeSessions.get(data.sessionId);
          if (session && data.cols > 0 && data.rows > 0) {
            // real:true marks this as a genuine terminal fit (vs the 120×30
            // placeholder set at attach) — only these drive resizeSessionToMin
            const prev = session.clients.get(ws);
            const firstRealFit = !prev?.real;
            session.clients.set(ws, { ...seqStateOf(prev), cols: data.cols, rows: data.rows, real: true });
            const before = session.pty ? { cols: session.pty.cols, rows: session.pty.rows } : null;
            resizeSessionToMin(session, data.sessionId);
            // Fresh attach (first real fit from this client): if the min-size
            // came out unchanged, the PTY got no SIGWINCH — the TUI never
            // repaints and this client is stuck with whatever partial frame the
            // buffer replay contained. Nudge one column down and back to force
            // a clean repaint (same trick as dtach's `-r winch` refresh mode).
            if (firstRealFit && session.mode !== 'chat' && session.pty && before
                && session.pty.cols === before.cols && session.pty.rows === before.rows) {
              try {
                session.pty.resize(Math.max(1, before.cols - 1), before.rows);
                setTimeout(() => { try { session.pty.resize(before.cols, before.rows); } catch {} }, 60);
              } catch {}
            }
          }
          break;
        }

        case 'size-override': {
          // Take over the PTY size: this client's window size wins over the
          // min-of-all-clients policy (smaller clients show a blocked overlay
          // with a "Resume here" takeover button). release:true → min policy.
          const session = activeSessions.get(data.sessionId);
          if (session) {
            session._sizeOwnerWs = data.release ? null : ws;
            resizeSessionToMin(session, data.sessionId);
          }
          break;
        }

        case 'view-shown': {   // C2 of stage C: the page says a window of this conversation started or stopped being shown (hidden, or closed) — the shown clock; no reply
          const s = activeSessions.get(data.sessionId);
          if (s && s.mode === 'chat' && s.clients && s.clients.has(ws)) SHOWN.noteShown(s, ws, data.shown === true, Date.now());
          break;
        }
        case 'terminal-cards': void TERMINAL_CARDS.look(ws, data, { by: pressedBy(ws, data) }); break;   // row B-1c52: a page shows the Cards of a live terminal's conversation (`on`), or no longer; answered on the same type, its cards by `attached`
        // row B-f955: letters came to this page and some before them are missing there, or it has just drawn a stretch with a card that grows: it gets each open card whole. A helper's view (`sub-…`) goes by the conversation this page watches it in
        // row B-512b: THE CARDS OF HELPERS THAT WERE STILL BEING READ when this window's rows were drawn (`cardReading: 'ask'`), asked for by their calls: a window that
        // stands on no live list of the hub's (a View History, an older page, the first page of the window that made the chat) is given each as it is read, by an edit of its row
        case 'cards-ask': {
          const conv = data.backendSessionId || data.claudeSessionId;
          if (!conv || data.host || !data.sessionId) break;
          let of = null; for (const [, s] of activeSessions) if (addressableId(s) === conv && !s.host) { of = s; break; }   // its account's store, where it runs; else the machine's login, as the reader of its history
          helperCardsAsked(of || { backend: data.backend || 'claude', backendSessionId: conv, claudeSessionId: conv, cwd: '', buffer: '' }, data.calls, (op) => { if (ws.readyState === WS_OPEN) ws.send(JSON.stringify({ type: 'msg', sessionId: data.sessionId, ...op })); }, () => ws.readyState === WS_OPEN);
          break;
        }

        case 'letters-ask': {
          const of = String(data.sessionId || '');
          for (const sid of of.startsWith('sub-') ? attachedSessions : [of]) { const s = activeSessions.get(sid); if (s && s.clients && s.clients.has(ws)) lettersAgain(s, ws); }
          break;
        }
        case 'view-close': { try { require('./session-store').dropJsonlView(ws, data.sessionId); } catch { } dropLateCards(ws, data.sessionId); break; } // B-360d (A) r1374: a history window closed — its tail's hold goes with it
        // ROW B-422c (主开发 r1461 (3)): THE PAGE'S RE-ASK OF A HISTORY ANSWERED «NOT LOADED», CHEAP. The reader reads again — the warm,
        // then the read (off the loop; a refused file answered from memory) — and NOTHING is rebuilt: still «not loaded» ⇒ the door and
        // the next try (`history-not-loaded`: the page changes only the time in its words); loaded ⇒ `history-ready` to THIS page, which
        // then re-attaches (a live window) or re-sends its view. A live session: its own clients only; a view: by its own ids.
        case 'history-ask': {
          const live = data.sessionId ? activeSessions.get(data.sessionId) : null;
          // B-1309 step A: `here` — a history window this page holds, said on a new socket (or by a live window whose session ended): noted like one
          // that is opened, and told at once where its copy is not what it has drawn (`copyStands`). No answer, no look at the machine, no read
          if (data.here === true && live) { copyPaged(live, data.sessionId, ws, data.copyStands); break; }
          if (data.here === true) {
            const bsid = data.backendSessionId || data.claudeSessionId, hold = data.viewOnly && typeof data.copyStands === 'boolean' ? noteCopyView(ws, data.sessionId, data.host, data.backend, bsid, true) : null;
            if (!hold) break;
            try { await hosts?.standsKnown?.(data.host, data.backend, bsid); if (data.host) await STANDS.recordsHome(data.host, data.backend, bsid); } catch { }
            const mark = data.host ? Number(data.residentMark) || 0 : 0;   // step A3: when its read of a machine's copy began (a window of this machine's own has a mark of another kind) — another file may have landed while its socket was gone
            if (STANDS.conversation(data.host, data.backend, bsid) !== data.copyStands || (mark > 0 && STANDS.movedSince(data.host, data.backend, bsid, mark))) hold.since = -1;
            copyViewAnswered(ws, hold);
            break;
          }
          const reply = (o) => { try { ws.send(JSON.stringify({ sessionId: data.sessionId, ...o })); } catch { } };
          let seqs = _askSeq.get(ws); if (!seqs) { seqs = new Map(); _askSeq.set(ws, seqs); }
          const askNo = (seqs.get(data.sessionId) || 0) + 1; seqs.set(data.sessionId, askNo);
          const current = () => ws.readyState === WS_OPEN && seqs.get(data.sessionId) === askNo;   // the page's newer ask of the same window supersedes this one (it re-asks when an answer is late)
          let viewHid = null;
          let sm = null, copyFailed = null; const look = {};   // copyFailed: why a paired machine's copy did not come (B-574d); look: its list held this look back (row B-0577)
          if (live) {
            if (!(live.clients instanceof Map && live.clients.has(ws))) break;
            if (live._historyLoaded) { reply({ type: 'history-ready' }); break; }
            // row B-0577: nobody looked at that machine's file (its list held the hub's own look back) — a person's ask re-attaches, which looks as the person; the page's own changes nothing
            if (live._historyNotLoadedInfo?.readerCause === require('./transcript-service').NOT_LOOKED) { reply(pressedBy(ws, data) ? { type: 'history-ready' } : { type: 'history-not-loaded', historyNotLoaded: live._historyNotLoaded, historyNotLoadedInfo: withRetryIn(live._historyNotLoadedInfo) }); break; }
            const hid = SSH.getHistorySessionId(live);   // the id its marks and its parse use
            try { const warm = harnessOf(live.backend || 'claude').store?.warmTranscript; if (warm && hid) await warm(hid, live.cwd, { remote: !!live.host, session: live, bulk: BULK.isBulk(live) }); } catch { }   // B-cd4b's mark read through its one place: a bulk resume's first read stays the bulk line's (the ask replies no history: it consumes nothing)
            sm = createSessionMessages(live, data.sessionId);
          } else if (data.viewOnly && (data.backendSessionId || data.claudeSessionId)) {
            const bsid = data.backendSessionId || data.claudeSessionId;
            const first = data.host && hosts && Number.isFinite(data.oldCopy) ? openLooks.get(ws)?.get(lookKey(data)) : null;   // row B-333c: the look of its opening
            if (first) { const r = await soon(first.p, LOOK_HELD_MS); if (!current()) break; if (r) { copyFailed = r.failed; Object.assign(look, first.look); openLooks.get(ws).delete(lookKey(data)); } else { const was = await copyHere(data); reply({ type: 'history-not-loaded', historyNotLoaded: 'copy-stands', historyNotLoadedInfo: null, oldCopy: data.oldCopy ? was && { ...was, of: data.oldCopy, why: 'looking' } : { at: Date.now(), of: 0, why: 'there' } }); break; } }
            else if (data.host && hosts) { try { await hosts.fetchTranscript(data.host, data.backend || 'claude', bsid, { by: pressedBy(ws, data), look }); } catch (e) { copyFailed = (e && e.message) || 'failed'; } }   // 主开发 r7942: a view of a conversation on another machine asks that machine again (its note follows the answer: never «ready» while it does not answer)
            // B-1309 step A: a window under «this copy stands still» asks whether that is still so (`copyStands`: what it has drawn) — that look
            // is the whole answer: no transcript is read for it. The window's clock asks, and its frame says so (`byItself`): the hub's own look
            if (typeof data.copyStands === 'boolean') {
              if (!current()) break;
              noteCopyView(ws, data.sessionId, data.host, data.backend, bsid);
              // …and one under «this copy is an old one» (`oldCopy`: when the bytes it was drawn from came): the machine answered and nothing newer came ⇒ its line goes; something did ⇒ it is drawn again
              let old = null, same = STANDS.conversation(data.host, data.backend, bsid) === data.copyStands;
              if (same && Number.isFinite(data.oldCopy)) { old = await oldCopyOf(data, look, copyFailed); same = ((await copyHere(data))?.of || 0) === data.oldCopy; if (!current()) break; }   // (0: none was here as its machine's agent drew it)
              if (same && look.held && Number.isFinite(data.oldCopy)) { reply({ type: 'history-not-loaded', historyNotLoaded: 'transcript_reader_restarting', historyNotLoadedInfo: { readerCause: require('./transcript-service').NOT_LOOKED }, oldCopy: null }); break; }   // (that machine's list let nobody look)
              reply(same ? { type: 'history-not-loaded', historyNotLoaded: 'copy-stands', historyNotLoadedInfo: null, ...(Number.isFinite(data.oldCopy) ? { oldCopy: old } : {}) } : { type: 'history-ready' });
              break;
            }
            try { const warm = harnessOf(data.backend || 'claude').store?.warmTranscript; if (warm) await warm(bsid, data.cwd || '', { remote: !!data.host, short: SHORT.viewWants(data) }); } catch { }
            sm = createSessionMessages({ backend: data.backend || 'claude', backendSessionId: bsid, claudeSessionId: data.claudeSessionId || bsid, cwd: data.cwd || '', host: data.host || '', buffer: '', opens: true });
            viewHid = SSH.getHistorySessionId({ backendSessionId: bsid, claudeSessionId: data.claudeSessionId || bsid });
          } else break;
          await readOffLoop(sm, { label: `history-ask ${data.sessionId}`, wanted: current, bulk: live ? BULK.isBulk(live) : false, anew: !!live && SHORT.owed(live), short: !live && SHORT.viewWants(data) });   // the mark read through its one place (never consumed here); `anew`: its newest part was looked at and is no history (src/server/short-load.js); `short`: a View History's, as its attach reads it
          if (!current()) break;
          let parsed = true;
          try { sm.raw(); } catch (e) { parsed = false; console.warn(`[ws] history-ask ${data.sessionId}: its read failed — ${(e && e.message) || e}`); }   // a reader with no off-loop read (claude's): its parse — the warm's copy, or the refusal from memory
          if (parsed && viewHid && typeof sm.prepare === 'function') { try { await sm.prepare(); } catch { /* its program's refusal: the view that draws itself anew says it */ } }   // row B-333c: a conversation that VibeSpace alone keeps, or whose program keeps it behind a service, is read there, as its view does; one that cannot be read is «not loaded» by the reader's word (below)
          if (!parsed) { reply({ type: 'history-not-loaded', historyNotLoaded: 'transcript_reader_restarting', historyNotLoadedInfo: null }); break; }   // never «ready» for a read that failed
          if (viewHid && copyFailed) await compressedSaid(sm, data, copyFailed);   // B-574d: as the view's own answer says it (below)
          if (look.held) require('./transcript-service').markNotLooked(sm);   // row B-0577: never «ready» for a look that was not made
          if (!sm.notLoaded) { reply({ type: 'history-ready' }); break; }
          if (viewHid) _viewWaiters.note(viewHid, ws, data.sessionId);   // a VIEW waiting on it: told at its readable (r1461 (2))
          reply({ type: 'history-not-loaded', historyNotLoaded: sm.notLoaded, historyNotLoadedInfo: withRetryIn({ storageHung: !!sm.notLoadedStorage, retryAt: sm.notLoadedRetryAt || null, readerGone: !!sm.notLoadedReaderGone, readerCause: sm.notLoadedReaderCause || null, ...(sm.notLoadedDetail ? { readerDetail: sm.notLoadedDetail } : {}), notKnownYet: sm.notLoadedNotKnown || false }) });   // B-a60e (r2439): «not known yet» one more cause
          break;
        }

        case 'attach': {
          // PROOF-OF-LIFE ACK (2.234.1, userL mass "session died" incident):
          // the full attach reply can lawfully take >20s (degraded event loop,
          // remote transcript pulls, MB-scale payload bursts on reload) — the
          // client's no-reply fallback used to conclude "session no longer
          // exists" and flip every window read-only while all sessions were
          // alive. This tiny synchronous ack tells the client the server is
          // alive and processing, so it WAITS instead of declaring death.
          // r4686: THE ATTACH's OWN ID (the page's `attachId`), echoed on its ack and its answer; the newest one this socket asked for a
          // session is kept, so an older attach still in its waits steps aside and never re-registers the socket over the newer one
          const attachId = Number.isSafeInteger(data.attachId) ? data.attachId : null;   // a malformed id acts as an old page's (none), never a mixed-type comparison
          if (attachId != null) { const M = ws.__attachLatest || (ws.__attachLatest = new Map()), was = M.get(data.sessionId); if (was == null || attachId > was) M.set(data.sessionId, attachId); }   // the NEWEST (the page's ids rise), never the last to arrive
          try { ws.send(JSON.stringify({ type: 'attach-ack', sessionId: data.sessionId, ...(attachId != null ? { attachId } : {}) })); } catch {} try { require('./server/local-index.js').note('attach', data.sessionId); } catch {} // lane human-cli: the person's index notes the attach
          if (attachId != null) { try { LOAD_LINE.dropUnwanted(ws); } catch { } }   // r7039 (c): the waiters of this socket a newer attach supersedes leave the load line NOW (unread, their acks stopped)
          if (attachId != null && ws.__attachLatest && ws.__attachLatest.get(data.sessionId) > attachId) break;   // r4708 (its delta read): an attach KNOWN older at its arrival (one queued while its socket was closing, flushed after the reconnect's own) does nothing at all — no join, no warm, no read
          // Virtual subagent session: sub-{parentToolUseId} or sub-agent-{agentId}
          if (data.sessionId?.startsWith('sub-')) {
            const subId = data.sessionId;
            // THE LIVE VIEW FIRST (lane S1): only a live helper's view (`sub-<tool_use_id>`)
            // receives its permission asks and their answers — the disk read below is a
            // snapshot. A live view whose buffers are gone (the helper finished and was
            // collected, a restart) falls back to the disk read when the viewer names the
            // helper (`agentId`), instead of the empty reply it used to get.
            const liveTuid = subId.startsWith('sub-agent-') ? null : subId.slice('sub-'.length);
            let found = false;
            if (liveTuid) require('./server/acp-subagents.js').seed(activeSessions, liveTuid, data.parentSessionId || null); // an ACP sub (agy): its records from the journal when memory has none
            if (liveTuid) {
              const toolUseId = liveTuid;
              for (const [sid, sess] of activeSessions) {
                if (sess.subagentBuffers?.has(toolUseId) || sess._helperRearm?.has(toolUseId)) {   // H3: a re-armed helper may hold no record yet
                  // viewer:true — receive broadcasts but NEVER influence the
                  // parent session's PTY size (this read-only window has no terminal)
                  // 主开发 r11411 R1 / r11414: VIEWER-ONLY where this page holds no entry of its own for the parent (it draws none of its cards: no older page)
                  { const prevV = sess.clients.get(ws); let vOnly = false; try { vOnly = require('./server/old-page.js').viewerOnly(prevV); } catch { } sess.clients.set(ws, { ...seqStateOf(prevV), cols: 120, rows: 30, viewer: true, ...(vOnly ? { viewerOnly: true } : {}) }); }   // r11614 T4: a module that cannot be read counts it (the safe side)
                  if ((clientCaps(data) || []).includes('letters')) sess.clients.get(ws).letters = true;   // row B-f955: this page reads them, whichever window it opened first
                  attachedSessions.add(sid); // so ws close removes us from the parent's clients map
                  const rawMsgs = sess.subagentBuffers.get(toolUseId) || [];
                  // Use existing sub-normalizer if available, or create one
                  if (!sess._subNormalizers) sess._subNormalizers = new Map();
                  let subMM = sess._subNormalizers.get(toolUseId);
                  const rq = sess._helperRearm?.get(toolUseId);
                  // H3 (主开发 r7108 MUST 2): a stored view that LACKS its disk part (its read failed) is never served as whole — its count
                  // not shown lives on the helper's mark and is said at EVERY attach, and every attach reads the disk again until one joins it
                  let notShown = rq && rq.notShown ? rq.notShown : null;
                  if (!subMM || notShown) {
                    const fresh = require('./server/acp-subagents.js').normalizerFor(sess, subId) || new MessageManager(subId);
                    fresh.onOp((op) => broadcastToSession(sess, sid, { type: 'msg', sessionId: subId, ...op }));
                    // THE HELPER WATCH (incident hotfix H3, 主开发 r6980 (c)): a RESTORE-re-armed helper (marked from the restore, r7108) holds
                    // only its records since the restart; its log's earlier part is read from disk by the helper's one road (off the loop,
                    // src/server/subagent-transcript.js), joined with the kept records by uuid. A refused or failed read: the kept records,
                    // and the count not shown is said. The kept records COPIED (the bound may drop the oldest while they convert)
                    let history = rawMsgs.slice(), joined = false, failed = null, diskPart = null;
                    if (rq) {
                      let disk = null;
                      try {
                        const pdir = path.join(os.homedir(), '.claude', 'projects');
                        const T = require('./server/subagent-transcript'), exactDir = path.join(pdir, cwdToProjectDir(sess.cwd || '')), under = await T.logUnder(sess, toolUseId, rq.agentId, exactDir);   // (row B-8656: one that ran on past a clear has its log under the conversation it began in)
                        const got = await T.agentTranscript({ claudeSessionId: under || sess.backendSessionId || sess.claudeSessionId || '', agentId: rq.agentId, exactDir, first: [], root: pdir });
                        if (got && got.fp && !got.refused) { disk = (got.records || []).filter((m) => m && (m.type === 'user' || m.type === 'assistant' || m.type === 'result')); diskPart = got.part || null; }   // B-12e0 (主开发 r8284): a disk read answered IN PART is joined AS a part — never the whole
                      } catch { disk = null; }
                      if (disk) { const seen = new Set(disk.map((m) => m && m.uuid).filter(Boolean)); history = [...disk, ...history.filter((m) => !(m && m.uuid && seen.has(m.uuid)))]; joined = true; }
                      else failed = { n: (Number(rq.earlier) || 0) + (Number(rq.trimmed) || 0), partial: !!rq.partial || !!rq.pending };
                    }
                    await fresh.convertHistoryAsync(history);
                    const now = sess._subNormalizers.get(toolUseId);
                    if (rq && now && !rq.notShown) { subMM = now; notShown = null; }   // a WHOLE view stored meanwhile (another attach's joined read): that one
                    else if (rq && !joined && now) { subMM = now; notShown = rq.notShown || failed; }   // still short: the stored one, and its sentence
                    else {
                      // H3: records the watcher kept WHILE this view was read and built (a re-armed helper has no view to feed) — fed here, in
                      // the turn of the set below, so none falls between; never one twice (by the object, or its uuid)
                      if (rq) { const had = new Set(history), ids = new Set(history.map((m) => m && m.uuid).filter(Boolean)); for (const m of (sess.subagentBuffers.get(toolUseId) || [])) if (m && !had.has(m) && !(m.uuid && ids.has(m.uuid))) { fresh.processLive(m); if (m.uuid) ids.add(m.uuid); } fresh._heldIds = ids; }   // r7440: the ids this view holds go WITH it (the watch's feed passes over them)
                      subMM = fresh;
                      sess._subNormalizers.set(toolUseId, subMM);
                      if (rq) { rq.notShown = joined ? null : failed; rq.part = joined ? diskPart : null; notShown = rq.notShown; }   // B-12e0: the part kept on the helper's mark — every attach of this stored view says it
                      seedHelperView(sess, toolUseId, subMM); // lane S1: the helper's unanswered asks, from the parent's cards
                    }
                  }
                  ws.send(JSON.stringify({ type: 'attached', sessionId: subId, mode: 'chat', messages: subMM.messages, totalCount: subMM.total, ...(notShown ? { earlierNotShown: notShown } : {}), ...(rq && rq.part ? { loadPart: rq.part } : {}) }));   // B-12e0: the newest part, said as the cold road says it
                  found = true;
                  break;
                }
              }
            }
            const diskAgentId = subId.startsWith('sub-agent-') ? subId.slice('sub-agent-'.length)
              : (typeof data.agentId === 'string' && /^[\w-]+$/.test(data.agentId) ? data.agentId : '');
            if (!found && diskAgentId) {
              // Completed agent: load from JSONL
              const agentId = diskAgentId;
              // Find parent session to get claudeSessionId/cwd
              const parentId = data.parentSessionId;
              const parentSession = parentId ? activeSessions.get(parentId) : null;
              const cwd = parentSession?.cwd || data.cwd || '';
              const T = require('./server/subagent-transcript'), WS_ = require('./window-standing.js'), ran = WS_.saysFor(parentSession) ? WS_.helperRan(parentSession, liveTuid) : [];   // (row B-8656: a chat that was cleared shows the helpers of the one before too)
              let claudeId = (ran.length && !(data.hostId || parentSession.host) && await T.ranIn(ran, diskAgentId, path.join(os.homedir(), '.claude', 'projects', cwdToProjectDir(cwd)))) || ran[0] || parentSession?.backendSessionId || parentSession?.claudeSessionId || data.backendSessionId || data.claudeSessionId || '';
              // lane lg-recovery (主开发 r2350 / r2374): found and read OFF THE LOOP through ONE helper (src/server/subagent-transcript.js —
              // the place kept, the exact folder first, the other folders walked asynchronously; the transcript pool's paged parse, the
              // file whole, ONE read at a time and asks of one file sharing its read: a reconnect's storm of agent windows queues, each
              // acked already and keeping what it shows). The release listed the projects root and every folder's workflows and read,
              // split and parsed the whole file HERE, on the hub's loop (11–119 ms an open at the stand-in's sizes). A pool that
              // refuses is SAID in the window (`loadRefused`) — never a read on the loop.
              const projectsDir = path.join(os.homedir(), '.claude', 'projects');
              let rawMsgs = [], meta = {}, subFetchErr = null, subFetchCode = null, refused = null, refusedSaid = null, part = null;   // part: B-12e0, the newest part only (said)
              const pulled = [];   // a remote parent's agent transcript, pulled into the local cache: asked first
              // REMOTE parent (2.191.0, remote workflow viewer's View Log):
              // pull the agent transcript into the local cache first — the
              // helper then reads it like any other place.
              const subHost = data.hostId || parentSession?.host || null;
              // r2865: ids not of the CLI's shape are refused by name (the helper says it) BEFORE any file call — the pull too
              const aimedOf = require('./server/subagent-transcript').idsRefusalOf(claudeId, agentId), aimed = aimedOf ? aimedOf.text : null;
              // r2991 (b): the words fit the cause — a parent of ANOTHER harness keeps no Claude Code sub-agent log; no conversation named
              // (the parent's harness by its DECLARED row: store.pictures.subagents — its sub-agents keep records under
              // <conversation>/subagents/, src/harnesses/*.js — never a branch on a harness id)
              const subBackend = String(parentSession?.backend || data.backend || 'claude');
              const subHarness = (() => { try { return harnessOf(subBackend); } catch { return null; } })();
              const keepsAgentFiles = !!subHarness?.store?.pictures?.subagents;
              const harnessLabel = subHarness?.label || subBackend;
              const aimedWords = !aimed ? null
                : !keepsAgentFiles ? `its parent is a ${harnessLabel} conversation, and no Claude Code sub-agent log is kept for it here`
                : !claudeId ? 'no conversation was named for this agent'
                : aimed;
              // …and its code for the page's own words (r3103 (4): src/lib/chat-view.js SUBAGENT_REFUSED, zh / ja)
              const aimedSaid = !aimed ? null : !keepsAgentFiles ? { code: 'other-harness', vars: { harness: harnessLabel } } : !claudeId ? { code: 'no-conversation' } : aimedOf.said;
              if (!aimed && subHost && hosts && /^[\w-]+$/.test(agentId)) {
                try {
                  for (const x of ran.length > 1 ? ran : [claudeId]) { const p = await hosts.fetchAgentJsonl(String(subHost), agentId, { claudeSessionId: x, by: pressedBy(ws, data) }); if (p) { pulled.push(p); claudeId = x; break; } }
                } catch (e) {
                  // Remote pull failed (host lag/down): the viewer used to fall
                  // through and render an EMPTY log, indistinguishable from "the
                  // agent said nothing" (2.272.1). Say what happened instead.
                  console.error('remote agent jsonl fetch failed:', e.message);
                  subFetchErr = e.message; if (refusedByName(e)) subFetchCode = e.code;   // row B-0577: that machine's list said no: the page says «not looked at», the kept part drawn or not
                }
              }
              const got = aimed ? { fp: null, refused: aimedWords, said: aimedSaid } : await require('./server/subagent-transcript').agentTranscript({ claudeSessionId: claudeId, agentId, exactDir: path.join(projectsDir, cwdToProjectDir(cwd)), first: pulled, root: projectsDir });
              if (got.refused) { refused = got.refused; refusedSaid = got.said || null; }
              else if (got.fp) { rawMsgs = got.records.filter((m) => m && (m.type === 'user' || m.type === 'assistant' || m.type === 'result')); meta = got.meta || {}; part = got.part || null; }
              const subMM = new MessageManager(subId);
              await subMM.convertHistoryAsync(rawMsgs);
              // An empty log after a FAILED remote pull is a lie — tell the
              // client so the viewer can show "couldn't load from <host>"
              // with a retry instead of a blank read-only window.
              ws.send(JSON.stringify({ type: 'attached', sessionId: subId, mode: 'chat', messages: subMM.messages, totalCount: subMM.total, meta,
                ...(rawMsgs.length === 0 && subFetchErr ? { loadError: `Couldn’t load this agent’s log from the machine: ${subFetchErr}` } : {}),
                ...(subFetchCode ? { loadErrorCode: subFetchCode } : {}),
                ...(refused ? { loadRefused: refused, ...(refusedSaid ? { loadRefusedCode: refusedSaid } : {}) } : {}),
                ...(part ? { loadPart: part } : {}) }));   // B-12e0 (主开发 r7937): the newest part only — the page says the rest is too large to show here
            } else if (!found) ws.send(JSON.stringify({ type: 'attached', sessionId: subId, mode: 'chat', messages: [], totalCount: 0 }));
            break;
          }

          // B-299b A2: EVERY attach answers taskState (the payload below), not only the first rebuild — the harness's task-state
          // warm runs for it (claude: the task-tool lines the transcript gained, read in the transcript worker; a stat when
          // nothing moved). r2 (its fixes' read): it runs BEFORE this socket joins session.clients — a live frame broadcast while
          // it waits never reaches the socket ahead of `attached` (a resume by seq would skip the frames it replays), and from
          // the join to the send stays synchronous as it always was; bounded (ATTACH_TASK_WARM_MS), the session read after it
          // r3 (its re-read, S1 + S2): the socket joins PENDING before the waits — an unstamped live frame (a helper's status, a
          // published file, the sign-in card) still reaches it, as on the release; a stamped one (`msg`) the choke point holds
          // back from it (src/server/session-broadcast.js), and the verdict taken after the waits replays it or ships the slab.
          // The kept copies' preload (a restore's) is waited for here too, never between the join and the verdict
          let waitedFor = null;   // the session whose kept copies were waited for before the join (r4)
          let reAt = 0;             // B-1309 step A3: when that reader began
          let reSm = null;        // a RE-ATTACH's reader, read off the loop in this pending window (lane resume-all-paced L3 P1)
          let sidecarFacts = null;   // r6050 (c): the streaming backstop's sidecar facts, read off the loop in this pending window
          let copyView = null;       // B-1309 step A: this history window's note, held until its answer went (the finally below)
          let loadTicket = null;     // r6974 THE LOAD LINE's ticket (src/server/load-line.js): left at «rebuild settled» or at ANY exit (the finally below)
          try {
          {
            const s0 = activeSessions.get(data.sessionId);
            if (s0 && s0.mode === 'chat') {
              waitedFor = s0;
              if (s0._historyLoaded && landedSince(s0) && !copyStandsNow(s0)) letCopyGo(s0, data.sessionId);   // B-1309 step A3: a file landed over its copy and nobody was told: every ask of that history would be refused
              s0.clients.set(ws, { cols: 120, rows: 30, caps: clientCaps(data), pending: true }); attachedSessions.add(data.sessionId);
              sendUserInput?.keptBy?.(s0, data.awaiting, ws);   // a page that came back on another socket keeps the words of what it sent, as before: from the step on in which it hears of a refusal
              if (s0._keptLoad) { try { await s0._keptLoad; } catch { } }
              // r6974 THE LOAD LINE (the heap incident of 2.369.425: a reconnect's storm of first loads piled read tails in the heap): a
              // conversation whose history is not loaded enters the hub's ONE line HERE — in the pending window, before its first whole-
              // tail read (claude's task-state warm IS that read) — and holds its slot until its rebuild settles. The slot is the
              // CONVERSATION's: a second asker joins it (no second read). Waiting, the window is acked; a closed socket or a newer attach
              // of this window leaves unread. A conversation REPLACED meanwhile passes (it loads as the release does — the rare corner)
              const hiddenAsk = notShownAttach(data, s0);   // STAGE B: the output ring alone — nothing to line up, nothing to warm
              if (s0._normalizer && !s0._historyLoaded && !hiddenAsk) {
                loadTicket = await LOAD_LINE.enter(data.sessionId, { bulk: BULK.isBulk(s0), sock: ws,
                  wanted: () => ws.readyState === WS_OPEN && !(attachId != null && ws.__attachLatest && ws.__attachLatest.get(data.sessionId) > attachId),
                  loaded: () => !!s0._historyLoaded || activeSessions.get(data.sessionId) !== s0,
                  ack: () => { try { ws.send(JSON.stringify({ type: 'attach-ack', sessionId: data.sessionId, progress: null, queued: true, ...(attachId != null ? { attachId } : {}) })); } catch { } } });
                if (!loadTicket) { if ((ws.readyState === 2 || ws.readyState === 3) && s0.clients.get(ws)?.pending) s0.clients.delete(ws); break; }   // it left while it waited: nothing read, nothing answered; the pending entry goes only with a closed socket (r7039 (a): a newer attach of the window owns it)
                if (loadTicket.kind === 'slot') loadTicket.ackWhileLoading(() => { if (ws.readyState !== WS_OPEN) return; try { ws.send(JSON.stringify({ type: 'attach-ack', sessionId: data.sessionId, progress: null, queued: true, ...(attachId != null ? { attachId } : {}) })); } catch { } });   // r7039 (d): told from the admission
              }
              if (!hiddenAsk) await warmTaskStateFor(s0);
              // lane resume-all-paced L3 P1 on THIS rule (every wait of an attach here, never between the join and the verdict): a
              // RE-ATTACH (the history loaded) reads its codex history off the loop now, acked while it waits; the attach below keeps
              // this reader. A first attach reads after its harness's warm (below — a missing rollout is written there first)
              reAt = s0.host ? STANDS.tick() : 0;
              if (s0._historyLoaded) { reSm = createSessionMessages(s0, data.sessionId); await readOffLoop(reSm, { label: data.sessionId, wanted: () => ws.readyState === WS_OPEN && activeSessions.get(data.sessionId) === s0, ack: () => { try { ws.send(JSON.stringify({ type: 'attach-ack', sessionId: data.sessionId, progress: null, queued: true, ...(attachId != null ? { attachId } : {}) })); } catch { } }, today: true }); }   // r12356 (2): a re-attach whose history is loaded takes the reader's status facts — today's bound
              // r6050 (c) (lane hub-loop-stalls, 主开发 r6052 — a person's attach reads nothing of the data folder on the loop): the
              // streaming backstop's sidecar (its `streaming` flag and its age) read OFF the loop HERE, bounded, never between the join
              // and the verdict; the reconcile below takes it from hand
              if (TF.mayRun(s0) && !s0.host) sidecarFacts = await require('./server/wrapper-files.js').readSidecarFacts(BUFFERS_DIR, data.sessionId, path.join(SOCKETS_DIR, data.sessionId.replace(/^sess-/, 'cw-')));
              const left = activeSessions.get(data.sessionId) !== s0 || ws.readyState === 2 || ws.readyState === 3;   // replaced / ended, or the socket closing
              if (left && s0.clients.get(ws)?.pending) s0.clients.delete(ws);
              if (ws.readyState === 2 || ws.readyState === 3) break;   // closing / closed during the waits: nothing to attach to
            }
          }
          if (attachId != null && ws.__attachLatest && ws.__attachLatest.get(data.sessionId) > attachId) break;   // r4686: a newer attach of this session on this socket owns it
          const session = activeSessions.get(data.sessionId);   // read AFTER the warm: one that ended meanwhile is gone
          if (session && session._metaUnread) { ws.send(JSON.stringify({ type: 'error', sessionId: data.sessionId, code: 'session-meta-unread', why: session._metaUnread.why || null, message: `${session._metaUnread.sock}: ${session._metaUnread.why === 'files' ? 'its files are still being read (it opens by itself once they are read)' : 'its record could not be read when the hub started'} — it keeps running and is not opened here; it opens after the next start once its record reads (Stop ends it)` })); break; }   // r3245 (1): refused BY NAME, never attached
          if (session) {
            // `caps` (perf lane chunk D): what this client can answer — `op-seq` =
            // it reads `seq`, resumes by `sinceSeq` and re-attaches on `lagged`.
            // A NEW entry: an attach starts the op-seq state over (armed again
            // once `attached` is written below).
            session.clients.set(ws, { cols: 120, rows: 30, caps: clientCaps(data) });
            attachedSessions.add(data.sessionId);
            sendUserInput?.keptBy?.(session, data.awaiting, ws);
            if (session.mode === 'chat') SHOWN.noteShown(session, ws, !(data.shown === false && (clientCaps(data) || []).includes(HISTORY_ON_SHOW)), Date.now());   // C2: the first value is the attach's OWN word (no default of «not shown»); a hidden attach replacing a shown one is a way out of shown
            if (session.mode === 'chat') {
              // Remote session: pull its transcript into the local cache BEFORE
              // the first history load, so pre-resume history renders and the
              // pagination/search machinery has a real file to work on.
              let hidden = notShownAttach(data, session);   // STAGE B: a window not on screen, its history not loaded — the ring alone
              const look = {};   // row B-0577: its machine's list held this attach's look back
              let settleSaid = null;   // r8028: set when a join ran out of its rounds — the answer then says so (settleSpent)
              const ackQueued = () => { try { ws.send(JSON.stringify({ type: 'attach-ack', sessionId: data.sessionId, progress: null, queued: true, ...(attachId != null ? { attachId } : {}) })); } catch { } };   // r8044: a join tells the window while it waits (as the shown road's)
              // STAGE B, THE LAW (主开发 r7927 (1)): an attach's answer is built only from a SETTLED history — every attach, hidden or shown,
              // joins a rebuild of its conversation in flight before it reads anything of it (another page's full rebuild swaps its new
              // normalizer and epoch in at once and converts later: a hidden attach answered from it kept a half-built piece as the whole);
              // after the join a hidden attach whose joined rebuild loaded the history is answered with it (hidden is read again)
              if (session._rebuildPromise) {
                const joinAck = setInterval(ackQueued, ATTACH_ACK_MS);
                try { await session._rebuildPromise; } catch { } finally { clearInterval(joinAck); }
                if (ws.readyState !== WS_OPEN || activeSessions.get(data.sessionId) !== session) { if (ws.readyState === WS_OPEN) ws.send(JSON.stringify({ type: 'error', sessionId: data.sessionId, code: 'ended-during-attach', message: `Session ${data.sessionId} ended while its history was loading` })); break; }   // gone, or ended meanwhile: the release's two answers
                hidden = notShownAttach(data, session);
              }
              if (session.host && hosts && !session._historyLoaded && !hidden && (session.claudeSessionId || session.backendSessionId)) {
                try {
                  const rid = session.claudeSessionId || session.backendSessionId;
                  await hosts.fetchTranscript(session.host, session.backend || 'claude', rid, { by: pressedBy(ws, data), look }); // the harness's store.remoteFind names where it lives
                }
                catch (e) { console.error('remote jsonl fetch failed:', e.message); }
              }
              if (session._keptLoad && session !== waitedFor) { try { await session._keptLoad; } catch { } } // the copies' kept pictures, read off the loop at the restore (r6) — waited for before the join (B-299b A2 r4) unless the session was replaced meanwhile
              // B-1309 step A3: its history was let go while this attach read (a file landed over its copy), and another page may have loaded it since: what this one read is the old file's
              if (session.host && (!session._historyLoaded || STANDS.movedSince(session.host, session.backend, SSH.getHistorySessionId(session), reAt, { whole: true }))) reSm = null;
              const sm = !hidden && reSm && session === waitedFor ? reSm : createSessionMessages(session, data.sessionId, hidden ? { ringOnly: true } : {});   // a re-attach's reader read before the join; STAGE B: a hidden window's reader of the ring alone
              // Initialize normalizer from full JSONL + buffer history on first attach.
              // Can't use total===0: PTY output via processLive may have populated the
              // normalizer with partial buffer data before any client connected.
              // the first attach of a conversation a paced «Resume all» created reads in the hub's BULK line, behind every person's
              // window (lane resume-all-paced L3 cure); every later attach is a person's
              const bulkRead = BULK.isBulk(session);   // read through the one place; consumed when this attach REPLIES (its door, below)
              if (hidden && (!session._historyNotLoaded || unlookedLetGo(session))) {   // r7927: only when no cause stands — another page's cause (a storage code, its retry time) is kept; a copy nobody looked at that was let go is a history let go: its old cards go here too, for no later word would take them
                // STAGE B: the conversation drawn from its OUTPUT RING ALONE (no line, no warm, no transcript read) by the «not loaded»
                // road with its own cause; a later hidden attach finds it so and rebuilds nothing; the first SHOWN attach loads it below
                await sm.rawAsync();   // the reader's door, as every read of a reader takes it (test-transcript-door's census): a ring-only reader warms and reads no transcript
                const ringRecords = sm.raw();
                await rebuildHistory(session, data.sessionId, ringRecords, { helperResults: typeof sm.helperResults === 'function' ? sm.helperResults() : null, notLoaded: 'not_shown', notLoadedInfo: null });
                if (ws.readyState !== WS_OPEN) break;
                if (activeSessions.get(data.sessionId) !== session) { ws.send(JSON.stringify({ type: 'error', sessionId: data.sessionId, code: 'ended-during-attach', message: `Session ${data.sessionId} ended while its history was loading` })); break; }
              }
              if (session._normalizer && !session._historyLoaded && !hidden) {
                let copyAt = session.host ? STANDS.tick() : null;   // B-1309 step A3: when this read of the copy began
                // 2.235.0: warm the JSONL parse cache in the transcript worker
                // FIRST — the sync rebuild below then reads a warm cache
                // instead of blocking the loop ~0.5-1s per big-tail parse
                // (the userL-incident spike class). Codex sessions read their
                // rollouts off the loop too since lane resume-all-paced (sm.rawAsync below).
                // …through the harness descriptor (S3): claude = the worker parse
                // cache warm above; codex = the 0.153 thread/read FALLBACK for a
                // MISSING rollout (B-21e4 item 5, local only — the local
                // app-server knows no remote thread); a harness without the
                // hook skips. Never throws, never blocks the loop (child process).
                // TIME-SLICED + single-flight (2.369.16, userW inc-mtndq0vb):
                // the old sync convertHistory blocked the loop for seconds per
                // multi-MB transcript — after a restart, a reconnect storm of
                // 19 attaches stalled the server ~4 minutes, the heartbeat
                // terminated the client mid-stall and its queued kills were
                // lost with the socket. Live records arriving during the
                // rebuild queue behind it (feedLive gate) and replay in order;
                // _historyLoaded is still set only AFTER success (2.89.2).
                // While it converts (seconds; minutes behind a queue of big
                // sessions after a restart) keep proving life to the client
                // with progress acks — its re-attach ladder extends on a fresh
                // ack instead of flipping read-only at 2 minutes.
                // P2 (lane resume-all-paced L3 cure, 主开发 23:16Z): WHILE AN ATTACH WAITS, THE WINDOW IS TOLD — the acks start HERE, before the
                // warm and the off-loop read: a read waits its turn in the hub's one-read-at-a-time line (minutes behind a storm), and a
                // window late in it went silent after its first ack; `queued` until the rebuild starts converting (session._rebuildProgress)
                if (loadTicket) loadTicket.quiet?.();   // r7039 (d): the rebuild's own progress acks take over from the admission's
                const progressTimer = setInterval(() => {
                  const p = session._rebuildProgress;
                  try { ws.send(JSON.stringify({ type: 'attach-ack', sessionId: data.sessionId, progress: p ? { done: p.done, total: p.total } : null, queued: !p, ...(attachId != null ? { attachId } : {}) })); } catch { }
                }, ATTACH_ACK_MS);
                const asShort = SHORT.wants(session);   // this read may bring the newest part alone
                try {
                  try { const warm = harnessOf(session.backend || 'claude').store?.warmTranscript; if (warm) await warm(session.claudeSessionId || session.backendSessionId, session.cwd, { remote: !!session.host, session, attach: true, bulk: bulkRead, short: SHORT.wants(session) }); } catch {} // lane agy-harness-fixes: + the session (agy reads its account's transcript); agy's cards are asked for there and nobody waits for them (row B-512b)
                  // lane resume-all-paced (L2): a store that can read its records OFF the loop does so first (codex: the parse in the
                  // transcript worker, the merge in slices — measured 380–880 ms of one sync hold per 120 MB rollout); raw() then reads it.
                  // L3: its turn in the hub's line — a person's window first, the first attach of a bulk resume's conversation after them
                  const anew = SHORT.owed(session);   // its newest part was looked at and refused: this read is of the whole, whoever asks
                  await readOffLoop(sm, { bulk: bulkRead, label: data.sessionId, short: asShort && !anew, anew, wanted: () => ws.readyState === WS_OPEN && activeSessions.get(data.sessionId) === session });   // r6974 belt: a socket gone (or a session replaced) while its read waited reads nothing
                  if (ws.readyState !== WS_OPEN) break;   // r6974 belt: no rebuild started for a socket that is gone (nor its records parsed on the loop by raw())
                  if (activeSessions.get(data.sessionId) !== session) { ws.send(JSON.stringify({ type: 'error', sessionId: data.sessionId, code: 'ended-during-attach', message: `Session ${data.sessionId} ended while its history was loading` })); break; }   // r7039 (1): stopped or replaced while its read waited — no read ON THE LOOP (raw()), no rebuild of a dead history; the release's own answer
                  // STAGE B, THE LAW (r7927 (2)): a SHOWN attach is never answered by a RING rebuild — one another page's hidden attach began
                  // while this read waited is joined first (rebuildHistory would hand this attach ITS promise and drop these records), then
                  // this attach rebuilds from its own records when the history is still not loaded
                  if (session._rebuildPromise) {   // only when one is in flight: no step of this road changes otherwise
                    for (let j = 0; session._rebuildPromise && j < 8; j++) { try { await session._rebuildPromise; } catch { } }
                    if (ws.readyState !== WS_OPEN || activeSessions.get(data.sessionId) !== session) { if (ws.readyState === WS_OPEN) ws.send(JSON.stringify({ type: 'error', sessionId: data.sessionId, code: 'ended-during-attach', message: `Session ${data.sessionId} ended while its history was loading` })); break; }
                    if (session._rebuildPromise) settleSaid = settleSpent(data.sessionId, 'the shown load');   // r8028: rounds spent — never the rebuild in flight as its own reply
                  }
                  // row B-8656: the chat was cleared while this read waited: what was read is the file of the one it has let go. The one it holds now is read, and a rebuild that began meanwhile joined as above
                  let over = false;
                  for (let j = 0; j < 3 && !over && !session._historyLoaded && !settleSaid && sm.readOfAnother?.(); j++) {
                    if (session.host && hosts) { Object.assign(look, { held: null, again: false }); try { await hosts.fetchTranscript(session.host, session.backend || 'claude', SSH.getHistorySessionId(session), { by: pressedBy(ws, data), look }); } catch (e) { console.error('remote jsonl fetch failed:', (e && e.code) || 'an error'); } copyAt = STANDS.tick(); }   // (another file, looked at anew: what the first look said is that one's)
                    await readOffLoop(sm, { bulk: bulkRead, label: data.sessionId, wanted: () => ws.readyState === WS_OPEN && activeSessions.get(data.sessionId) === session });
                    for (let k = 0; session._rebuildPromise && k < 8; k++) { try { await session._rebuildPromise; } catch { } }
                    over = ws.readyState !== WS_OPEN || activeSessions.get(data.sessionId) !== session;
                  }
                  if (over) { if (ws.readyState === WS_OPEN) ws.send(JSON.stringify({ type: 'error', sessionId: data.sessionId, code: 'ended-during-attach', message: `Session ${data.sessionId} ended while its history was loading` })); break; }
                  if (look.held && !session._historyLoaded && !settleSaid) require('./transcript-service').markNotLooked(sm);   // row B-0577: what the kept copy holds is drawn, and the history is NOT loaded by it — the next look that a person asks for loads it
                  const draws = !session._historyLoaded && !settleSaid;   // B-1309 step A: this attach's own read is what the history is drawn from (another page's may have loaded it meanwhile, and said so)
                  const read = () => ({ of: sm.readId || null, helperResults: typeof sm.helperResults === 'function' ? sm.helperResults() : null, fromStart: sm.fromStart === true && !session.host, notLoaded: sm.notLoaded || null, notLoadedInfo: sm.notLoaded ? { storageHung: !!sm.notLoadedStorage, retryAt: sm.notLoadedRetryAt || null, readerGone: !!sm.notLoadedReaderGone, readerCause: sm.notLoadedReaderCause || null, ...(sm.notLoadedDetail ? { readerDetail: sm.notLoadedDetail } : {}), notKnownYet: sm.notLoadedNotKnown || false } : null });   // B-437e: a paired machine's copy may be a stale fetch: never whole on a rebuild // verify r3: the helpers' tool_results (skipped from the record list) settle an asked ask the table's result rows
                  if (!session._historyLoaded && !settleSaid && !(asShort && !anew && SHORT.owed(session))) await rebuildHistory(session, data.sessionId, sm.raw(), { ...read(), may: SHORT.may });   // …another page's drawing said so already: that part is not drawn once more
                  // …READ FROM ITS NEWEST PART ALONE, AND THAT PART MAY NOT BE ITS LIST (主开发 r18345, src/server/short-load.js): the same conversation once more, whole, as ever. Nothing was answered yet. (Also where this read asked for the
                  // whole and was handed the short copy that is kept, for the reader took nothing: never the answer as if it were the conversation)
                  if (draws && !anew && !session._historyLoaded && SHORT.owed(session)) {
                      for (let j = 0; j < 8 && !session._historyLoaded; j++) {   // …read again behind another page's rebuild (as above): what came while that one was drawn went into its list, and stands in no record read before it
                        await readOffLoop(sm, { bulk: bulkRead, label: data.sessionId, anew: true, wanted: () => ws.readyState === WS_OPEN && activeSessions.get(data.sessionId) === session });
                        if (!session._rebuildPromise && !sm.readOfAnother?.()) break;   // (row B-8656: the chat was cleared while this one waited, as above)
                        try { await session._rebuildPromise; } catch { }
                      }
                      if (ws.readyState !== WS_OPEN || activeSessions.get(data.sessionId) !== session) { if (ws.readyState === WS_OPEN) ws.send(JSON.stringify({ type: 'error', sessionId: data.sessionId, code: 'ended-during-attach', message: `Session ${data.sessionId} ended while its history was loading` })); break; }
                      if (session._rebuildPromise) settleSaid = settleSpent(data.sessionId, 'the whole load');
                      if (SHORT.owed(session) && !session._historyLoaded && !settleSaid) await rebuildHistory(session, data.sessionId, sm.raw(), { ...read(), may: SHORT.may });
                  }
                  if (draws && session.host) copyDrawn(session, data.sessionId, sm.raw(), copyAt);
                }
                finally { clearInterval(progressTimer); if (loadTicket) loadTicket.leave(); }   // r6974: the slot leaves at «rebuild settled» (or at a throw in it)
                // THE ANSWER IS MADE IN A TURN OF ITS OWN (主开发 r18380, row B-88e9): it was made behind the last stretch of the reading, in the same turn of the loop, and everything else waited for the two together.
                // What it asks of every record is asked in a turn between them (`askAhead`; a reader without it answers as before). Both waits stand above the join below: from there to the send nothing awaits
                if (session._historyLoaded) { await nextTurn(); if (typeof sm.askAhead === 'function') { try { sm.askAhead(); } catch { } await nextTurn(); } }
                // A kill / CLI exit can land during the (now non-blocking)
                // rebuild — never hand the client a live ChatView on a dead
                // session (review-caught).
                if (activeSessions.get(data.sessionId) !== session) {
                  ws.send(JSON.stringify({ type: 'error', sessionId: data.sessionId, code: 'ended-during-attach', message: `Session ${data.sessionId} ended while its history was loading` }));
                  break;
                }
                // B-54e3 unit 7 (主开发 r15241): DRAWN ⇒ ITS PARSED TAIL GOES (in a turn of its own: this answer is built from `sm`, which holds
                // what it read); a reconnect and the services read the facts kept in its place
                if (session._historyLoaded) { try { harnessOf(session.backend || 'claude').store?.letTailGo?.(SSH.getHistorySessionId(session)); } catch { } }
              }
              // P1 (lane resume-all-paced L3 cure, 主开发 23:16Z): A RE-ATTACH IS AN ATTACH — read in the pending window above (B-299b's
              // rule); an attach that kept that reader awaits nothing here (from the join to the send stays synchronous — a failed
              // pending read falls back to the reader's own road, counted and said «ON THE MAIN LOOP»). This call reads for a reader built
              // after the waits (a session replaced meanwhile, a remote one whose history landed during its fetch). A reload, a reconnect, a second device: the
              // history is loaded, but this reader is a fresh one and its chat status below would parse the whole rollout ON THE LOOP
              // (master's storm frame, one open conversation after another). It reads off the loop first, acked while it waits; a reader
              // that has read already (the first attach above) answers at once.
              const another = sm.readOfAnother?.() === true;   // row B-8656: the chat was cleared while this attach waited, and another page has loaded its list meanwhile: the status below is read of the one it holds now
              if (another || sm !== reSm) await readOffLoop(sm, { label: data.sessionId, ack: () => { try { ws.send(JSON.stringify({ type: 'attach-ack', sessionId: data.sessionId, progress: null, queued: true, ...(attachId != null ? { attachId } : {}) })); } catch { } }, today: true });   // a re-attach whose history is loaded: its status facts
              // STAGE B, THE LAW (主开发 r8028 (1)): THE ANSWER IS BUILT FROM A SETTLED HISTORY AT THE MOMENT IT IS BUILT. Every await of this
              // road above (the kept load, the remote fetch, the reader's door, a rebuild, the read off the loop just above) let another
              // page's full rebuild swap its new history and epoch in at once and convert later; here, after the LAST await and before the
              // answer, a rebuild of this conversation in flight is joined (bounded, as the shown road's rounds) — from here to the send
              // nothing awaits, so the answer's history and epoch are the settled ones (a hidden attach whose joined rebuild loaded the
              // history is answered with it; one that is still not loaded, with what stands)
              if (session._rebuildPromise && !settleSaid) {
                const settleAck = setInterval(ackQueued, ATTACH_ACK_MS);
                try { for (let j = 0; session._rebuildPromise && j < 8; j++) { try { await session._rebuildPromise; } catch { } } } finally { clearInterval(settleAck); }
                if (ws.readyState !== WS_OPEN || activeSessions.get(data.sessionId) !== session) { if (ws.readyState === WS_OPEN) ws.send(JSON.stringify({ type: 'error', sessionId: data.sessionId, code: 'ended-during-attach', message: `Session ${data.sessionId} ended while its history was loading` })); break; }
                if (session._rebuildPromise) settleSaid = settleSpent(data.sessionId, 'the answer');
              }
              // Recover goal state from wrapper meta (populated by thread/goal/get on startup)
              if (!session._goal) {
                const wMeta = require('./window-conversation.js').sideSince(sm.wrapperMeta?.(), session._letGoAt) || {};   // (row B-8656: of the conversation the window holds)
                if (wMeta.goal) {
                  session._goal = wMeta.goal;
                  session._goalStatus = wMeta.goalStatus || null;
                  session._goalElapsed = wMeta.goalElapsed || 0;
                  session._goalTokensUsed = wMeta.goalTokensUsed || 0;
                }
                // Claude fallback: goal_status attachments in JSONL
                if (!session._goal && session.backend === 'claude') {
                  const gs = session._normalizer?.goalState?.();
                  if (gs?.condition && !gs.above) {   // one said above the list alone (a stretch written twice, src/read-once.js): the hub and the program say there is none, so it is an old one (row B-72d1)
                    if (!gs.met) session._goal = gs.condition;
                    else session._prevGoal = gs.condition;
                  }
                }
              }
              // THE ATTACH SLAB is a TEXT window (src/text-window.js), not tail(50): a
              // deterministic function of the list, so a same-epoch re-attach ships the
              // SAME slab and the client's identical-skip still fires (2.369.2).
              // RESUME BY SEQ (perf lane chunk D) decides first: a same-epoch
              // client whose last frame is still in the ring gets those frames
              // replayed and NO slab — so neither the text window nor the turn
              // map is computed for it.
              const resume = resumeFor(session, data);
              const totalCount = session._normalizer ? session._normalizer.total : 0;
              const pendingPerms = sm.activePendingPermissions?.() || {};
              // session._isStreaming is tracked explicitly from protocol signals
              // (result/compact_boundary/user for claude and — since §2.5 — its
              // own session_state_changed; turn events for codex; prompt_end for
              // ACP). Falls back to the wrapper metadata file for sessions the
              // server is not tracking yet.
              // ATTACH RECONCILIATION — ONE decision, PURE
              // (src/turn-state.js reconcileAttachStreaming), shared with the
              // live consumer's reading of what each state means. Two rungs, in
              // order:
              //   ① the harness's OWN last turn state wins in BOTH directions,
              //     including "still running" — which the derived path could
              //     never say, because the CLI's `idle` fires after the bg-agent
              //     loop exits, strictly later than `result`.
              //   ② the wrapper sidecar stays the BACKSTOP (2.339.2: it flips
              //     streaming:false the moment the result record flows). It is a
              //     DERIVED observer, so it never outranks the harness — but it
              //     is the only thing between us and a session that shows
              //     "thinking" forever if an `idle` record is ever lost. Under
              //     authority its settle window is 30s instead of 3s, and when it
              //     fires anyway the override SAYS so (telemetry) instead of
              //     quietly deciding the new signal was wrong.
              if (session.mode === 'chat') {
                let sidecar = null;
                // r6050 (c): the sidecar's facts were read OFF the loop in the pending window above (wrapper-files readSidecarFacts);
                // nothing of the data folder is read here. Unread, late, or another session's window: it heals nothing, as an
                // unreadable sidecar never did
                if (sidecarFacts && session === waitedFor) TF.told(session, sidecarFacts.streaming);   // nobody had said whether its turn runs: its wrapper's file does
                if (session._isStreaming && !session.host && session === waitedFor && sidecarFacts) {
                  sidecar = { streaming: sidecarFacts.streaming, ageMs: Date.now() - sidecarFacts.mtimeMs };
                }
                const rec = reconcileAttachStreaming({
                  turnStateSeen: session._turnStateSeen === true, turnState: session._turnState || null,
                  isStreaming: !!session._isStreaming, sidecar,
                });
                if (rec.action !== 'none') {
                  console.log(reconciledSay(data.sessionId, rec, session._turnState, session._lastKinds)); // B-ba09 (C): + the kinds of the last three records
                  session._isStreaming = rec.isStreaming;
                  if (rec.clearLabel) session._streamingLabel = '';
                  if (rec.staleAuthority) {
                    try { telemetry?.record?.({ kind: 'event', name: 'turn-state-stale', detail: String(session._turnState || '') }); } catch { }
                    // the override is a STATE change, not a display tweak:
                    // leaving 'running' behind would make the NEXT attach undo it
                    session._turnState = 'idle';
                  }
                  noteTurnFlight(session, Date.now()); // the in-flight cache fact follows the reconciled flags (lane cache-warmth-tiles r3)
                }
              }
              const isStreaming = session._isStreaming ?? sm.isStreaming;
              const streamingLabel = isStreaming ? (session._streamingLabel || 'thinking...') : '';
              // Merge session-known permission mode into chatStatus — the JSONL
              // can't provide it (init records are stdout-only), so freshly
              // resumed sessions had an empty mode until the first reply
              const chatStatus = sm.chatStatus() || {};
              if (hidden) Object.defineProperty(chatStatus, 'fromRing', { value: true });   // r7927: a status read from the RING alone (not enumerable: never on the wire)
              if (!chatStatus.permissionMode && session._permissionMode) chatStatus.permissionMode = session._permissionMode;
              if (!chatStatus.effort && session._effort) chatStatus.effort = session._effort;
              // …and the PENDING pick separately (2.369.62): `effort` is what
              // the running/last turn is at, `effortNext` what the next one
              // will be. Collapsing them is how a turn codex ran at 'ultra'
              // reported 'xhigh' on every message of that turn.
              if (!chatStatus.effortNext && session._effort) chatStatus.effortNext = session._effort;
              // ALWAYS present (review-caught): omitting the false case left a
              // reconnecting second client showing LOCKED forever after an unlock
              chatStatus.modelLocked = !!session._modelLocked;
              chatStatus.lockedModel = session._lockedModel || null;
              chatStatus.lockedContext = session._lockedContext || null;   // B-6c55: the person's context ask beside the target
              if (!chatStatus.fromRing) session._transcriptModel = chatStatus.lastAsked || chatStatus.model || null;   // r7927: never from a ring slab (the chip and the Lock's target keep what the hub held until a shown load)
                // the model the conversation would continue with — the record's LAST (round 11; else the attach's) — a Lock's target when nothing else is known (round 9)
              // THE MODEL FACTS (lane fable-52-cli-321 r4): the ask (the lock, else the pick, else the spawn model), the lock and the
              // served model, each numbered from the conversation's one counter — the chip shows these and nothing a client draws
              { const MA = require('./server/model-ask.js'); if (MA.declares(session)) Object.assign(chatStatus, MA.modelFacts(session)); }   // DECLARED on the harness's capability row (r5) — never inferred from a key
              // ONE sidecar read for BOTH wrapper adverts below: resolveWrapperFiles
              // walks /proc when the sidecar is missing (collision sessions), and
              // doing that twice inside the ws attach handler is the 2.369.16 law
              // (no avoidable sync work here).
              const wcapsAttach = wrapperCaps(BUFFERS_DIR, data.sessionId, session.socketPath);
              session._undeliveredActs = !!(wcapsAttach.caps && wcapsAttach.caps.undeliveredActs); if (wcapsAttach.reason === 'no-sidecar') session._undeliveredActs = null;   // the door's one fact; no file yet: not known (actsHeard)
              require('./server/undelivered-door.js').lookAgain(session).catch(() => { });   // row B-3a40: a picture that could not be read before, once more, off the loop
              // THE QUEUE ADVERT, hoisted out of the payload literal because
              // the RESYNC decision below needs the same two facts (2026-09-09).
              const queueAdvert = (() => {
                const wc = wcapsAttach; // the ONE sidecar read above (2.369.16 law)
                const inBand = session._normalizer?.queueVerbsPublished?.();
                // Has THIS server ever seen THIS wrapper publish its queue?
                const published = !!session._normalizer?.queuePublished?.();
                const served = wc.inputQueue ? wc.queueVerbs
                  : (Array.isArray(inBand) ? inBand
                    : (published ? LEGACY_QUEUE_VERBS.slice() : null));
                // NULL means "we do not know", NOT "it serves nothing": an
                // empty ARRAY is a real answer (a wrapper that named no
                // verbs) and the client intersects with it, so answering []
                // for the unknown case hid every control (round-2 verifier).
                //
                // KNOWN vs GUESSED (2026-09-09, the ghost-row incident). A
                // queue publication is a stdout record and the wrapper's
                // stdout is an 800KB RING (MAX_BUFFER, head-dropped), so a
                // normalizer REBUILT after a server restart has never seen
                // one: `queueState()` is [] whether the wrapper's queue is
                // empty or holds 25 items, and the two are byte-identical on
                // the wire. Say WHICH it is — the client shows no rows on a
                // guess (a row nobody can act on is worse than a row that
                // reappears one round trip later) and the resync below asks
                // the one process that actually knows.
                // …and whether THIS process steers a notification into a
                // running turn or queues it as a billed one (B-d963) — the
                // strip's restart hint; null = unknown, never a hint.
                return { queueSupported: !!served, queueVerbs: served || null, queueKnown: !served || published, queueNotifSteer: notificationSteerOf(wc, { inBand, published }),
                  queueModeFrom: (wc.caps && wc.caps.modeFrom) || session._normalizer?.queueModeFrom?.() || null };   // B-b79a: from when on a mode picked holds, where THIS process says it (one of an older build does not)
              })();
              // ONE builder for every live fact; the slab (messages + turnMap) is
              // the only thing the held rung leaves out.
              // B-a60e (主开发 r2439): a rollout «not known yet» is line 411's «not loaded» with its own cause (the rebuild keeps the history
              // unloaded). r2743 (3) as r2873 (a) meant it: the final word («not found») is never said of a conversation this hub started
              // FRESH (asked before its file is written: it keeps «not known yet» and the re-ask); a restored or resumed one is told —
              // the reader's one rule (finalWordFor). A VIEW carries it too
              if (ws.readyState !== WS_OPEN) break;   // r6974 belt: a socket gone meanwhile gets no answer text built
              if (attachId != null && ws.__attachLatest && ws.__attachLatest.get(data.sessionId) > attachId) break;   // r4686: AGAIN after the waits above — a newer attach that came meanwhile answers; this one builds and sends nothing
              try { require('./server/history-floor.js').markWordless(session, clientCaps(data), ws); } catch { }   // E8 cut (ii) unit 11: a page that cannot read about a floor marks the conversation, so none is set under it
              try { require('./server/old-page.js').atAttach({ ws, data, session, harnessOf }); } catch { }   // 主开发 r11220 (ii) / r11414: an older page's attach marks the conversation (its epoch) and is said once a conversation a run
              const livePayload = { type: 'attached', sessionId: data.sessionId, ...(attachId != null ? { attachId } : {}), name: session.name, cwd: session.cwd, ...require('./spawn/line.js').startWarning(session, ws), mode: 'chat', ...require('./codex-session-store.js').finalWordFor(sm, session), historyNotLoaded: settleSaid || (session._historyLoaded ? null : (session._historyNotLoaded || null)), historyNotLoadedInfo: settleSaid ? { readerCause: 'busy' } : session._historyLoaded ? null : withRetryIn(session._historyNotLoadedInfo),   // row B-422c: the page says the history waits on the reader
                totalCount, chatStatus, isStreaming, streamingLabel, streamingKind: isStreaming ? (session._streamingKind || null) : null, autoResume: autoResume?.statusFor?.(data.sessionId) || null, outputStyle: session._outputStyle || null, permissionNotKnown: require('./resume-continuity.js').modeNotRead(session), worktree: !!session._worktree, worktreePath: session._worktreePath || null, spawnOrigin: { model: session._modelOrigin || null, effort: session._effortOrigin || null }, taskState: session._normalizer?.tasksByCards ? session._normalizer.tasksByCards(sm.taskState()) : sm.taskState(), pendingPermissions: pendingPerms,
                // The input queue as the normalizer knows it (the wrapper's
                // queue_changed replays through the buffer on a rebuild) —
                // ALWAYS present so a reconnecting client can clear a stale
                // strip; harnesses without a queue report [].
                queue: session._normalizer?.queueState?.() || [],
                streamingSays: activityCode(streamingLabel),   // which of the hub's sentences the line over the box is (r18136)
                // B-f3d9 U2's follow (主开发 r10403 (1)): …and the bubbles still «Queued» that list no longer names (being HANDED: off the
                // wrapper's list, their «written» not read yet) — a page that attaches in that window keeps their chip, with no press; a
                // manager that keeps no such list answers none
                queueHeld: session._normalizer?.queueHeld?.() || [],
                // …and whether the RUNNING wrapper actually publishes/serves a
                // queue (its own sidecar advert), WHICH verbs it serves, and
                // whether the `queue` above is a FACT or a guess — see
                // queueAdvert above.
                ...queueAdvert,
                // …and whether that same running wrapper serves the LIVE style
                // verb. The client needs BOTH facts (2.369.58): with only the
                // harness caps row, a session spawned before the live-switch
                // release lost the "Restart now to apply" row, kept an
                // invisible saved pick, and got an optimistic toast the
                // server's refusal then contradicted.
                // TRI-STATE: null = the wrapper has not written its sidecar yet
                // (a session spawned seconds ago), which is NOT the same as "it
                // cannot" — the client keeps its "try it" state instead of
                // wearing a restart row it does not need.
                responseStyleLive: wcapsAttach.reason === 'no-sidecar' ? null : !!wcapsAttach.responseStyle,
                // B-5a4d root unit 3: the running wrapper ends a «not delivered» message by the person's Send again / Dismiss — the bubble
                // draws the two acts only where it says so (a wrapper started before the update draws none)
                undeliveredActs: session._undeliveredActs,
                ...require('./server/draft-pictures.js').attachOf(data.sessionId),   // row B-1e68: draftPictures, the pictures that came back into this conversation's box, by row, and what did not and is still to be told (src/server/draft-pictures.js)
                // The harness's OWN turn state and the tool ids it says are
                // running (§2.5). TRI-STATE like responseStyleLive: null = this
                // session has never emitted one (old CLI / spawned before the
                // env), and the client then keeps showing the derived state
                // instead of wearing a third state nobody reported.
                turnState: session._turnStateSeen ? (session._turnState || null) : null,
                inProgressTools: session._inProgressTools ? [...session._inProgressTools] : [],
                backgroundTasks: session._normalizer?.backgroundTasks?.() || null, // the harness's last published level set (design-unknown-records) — null = never published
                // lane S1: EVERY ask the user can answer here (the session's own permission
                // cards and each helper's), oldest first — the waiting chip names who waits and
                // jumps to the card even when it is outside the loaded window (`msgIndex`)
                pendingAsks: chipAsksOf(session),
                // lane door-healthy-chat: the kinds of record the harness added (never drawn in the chat — the bar's quiet chip)
                recordKinds: (() => { try { return session._normalizer?.addedKinds?.() || []; } catch { return []; } })(),
                normEpoch: settleSaid ? 0 : (session._normEpoch || 0),   // r8028: rounds spent — no epoch (the next attach takes a whole slab)
                begunAtClear: require('./server/cleared-line.js').begunAtClear(session),   // row B-8656: { of, before } where this window's conversation began at a clear (null: it did not)
                remoteState: session._vaultWait ? { state: 'vault-locked', at: session._vaultWait } : require('./server/input-road.js').linkTold(session) || (session._bareRemote ? { state: 'unprotected' } : null),   // lane vault-e2e-password-fix-r2: waiting for the vault
                resumeLoad: session._resumeLoad || null,   // r12881: a Codex resume still loading — a page opened meanwhile draws the same line
                goal: session._goal || null, goalElapsed: session._goalElapsed || 0, goalStatus: session._goalStatus || null,
                ...(session.host ? { copyStands: session._copyStood === true, ...(session._copyMark ? { residentMark: String(session._copyMark) } : {}) } : {}),   // B-1309 step A: what a window whose session ends has drawn
                leftBehind: (() => { try { return require('./server/left-behind-door.js').linesOf(session); } catch { return []; } })(),   // B-69a7 (d): a reload draws them again
                rewindOff: require('./server/rewind-requests.js').rewindOffOf(session) || null,   // B-437e unit 3: why this one conversation cannot be rewound (null: it can, or it is not known yet)
                ...require('./server/folder-door.js').toPage(data.sessionId, session._openedMode), ...(require('./resume-line.js').asksCommands(session._openedMode) ? { asksEach: true } : {}),   // row B-d4c0: it runs without what its folder brings (src/server/folder-door.js), and its page says so, behind a restart of the hub too
                fileCheckpoints: session._fileCheckpoints === true,   // B-437e U3: the conversation's own files fact (U1 sets it) — the page asks the files confirm only then
                waitingSends: sendUserInput?.waitingOf?.(session) || [], wentSends: sendUserInput?.wentOf?.(session, data.standing) || [], startsNow: require('./server/input-road.js').isStarting(session),   // 主开发 r19146: what a person sent and no program has yet
                ...takenAnswerOf(session, data.awaiting),   // 主开发 r11504: the page's doubtful sends, answered — which of them this hub took, and how far back it knows
                ...((name) => (name ? { inList: name } : {}))(session.host ? null : LIST_OF(session._historyLoaded ? session._residentStart : session._normalizer && session._normalizer.heldStart)),   // 主开发 r19488: the name of the list its cards are of, a kept copy's too while its history is not loaded; the page says it with each ask by position
                ...(session._historyFloor ? { historyFloor: session._historyFloor } : {}),   // E8 cut (ii) unit 11: where the hub's list begins, on the slab and on the replay alike; absent while none was set
                shownWord: true,   // C2: this hub reads the page's `view-shown` frames (an older hub never says so: the page sends none)
              };
              // + `opSeq` on both rungs (the capability advert: the last seq this
              // socket is current to), then the replay OR the slab. Written to
              // the socket BEFORE any later live frame for this session
              // (synchronous from the verdict to here — no await), so a replay is
              // followed by exactly the frames after it.
              ws.send(attachedFrameText(livePayload, resume, () => ({
                // perf r1: the slab the attach ASKED for — 'floor' (a hidden view /
                // a burst past its first few) = tail(50); else the text window
                messages: session._normalizer ? session._normalizer.tailWindow(attachWindowOpts(data.slab)) : [],
                turnMap: session._normalizer ? session._normalizer.turnMap() : [],
              })));
              if (ws.readyState === WS_OPEN && !livePayload.historyNotLoaded) BULK.replied(session);   // B-cd4b r1093, THE DOOR: the attach replied the history (whatever served it: its read, the hub's copy, a replay) — a socket gone first keeps the mark   // row B-422c at the move: a «not loaded» reply is a refusal said — it consumes nothing (bulk-read.js: the retry is still the first read)
              if (!livePayload.historyNotLoaded) require('./server/conversation-record.js').opened(session);   // row B-333c: it has a record from now on
              if (!hidden && livePayload.taskState?.stepsDue === true) require('./server/steps-behind.js').behind(session);   // 主开发 r19447: the look that this answer did not wait for; a window that is not on the screen reads nothing (it asks again as it is shown)
              // THE OLDER PART IS READ BEHIND THE OPEN, NEVER BEFORE IT (主开发 r9600 law a, r18016): the answer has gone, and only then is this conversation's pass walked, so that its older pages come as the
              // whole conversation draws them. Only when the PAGE stated that a person sees it now (`seen`); one walk a conversation (src/transcript-service.js attachWalk)
              if (ws.readyState === WS_OPEN) { const conv = session.claudeSessionId || session.backendSessionId || null; SHORT.walkFor(session, { prefix: data.sessionId, conv }, (rows) => require('./transcript-service').attachWalk({ backend: session.backend || 'claude', conv, cwd: session.cwd || '', host: session.host || null, prefix: data.sessionId, seen: data.seen, stamp: session._residentStart || (require('./server/card-lines.js').bornHere(session) ? { byte: 0 } : null), rows })).catch(() => { }); }   // …and a conversation begun here is held from its first line before any stamp says so
              require('./server/card-lines.js').loadLines(session).catch(() => { });   // …and the lines of the cards this load made (主开发 r18268): nothing where none was loaded since
              copyMovedMeanwhile(session, data.sessionId, ws, !hidden && (!livePayload.historyNotLoaded || notLooked(livePayload.historyNotLoadedInfo)));
              armResume(session, ws);
              try { const KD = require('./server/rewind-kept-door.js'), c = KD.convKeyOf(session); if (c) KD.sendKeptLines(ws, c, { sid: data.sessionId }); } catch { }   // B-437e U3: the kept lines (what a rewind did to its files) drawn again
              // ASK THE ONE PROCESS THAT KNOWS (2026-09-09, the ghost-row
              // incident). We just told the client our queue is a GUESS, so
              // the strip is showing NOTHING; the wrapper's answer is an
              // ordinary authoritative `queue_changed` (including an empty
              // one) and it arrives through the normal consumer → normalizer →
              // meta-op path, correcting every attached client at once.
              //
              // ONLY when we do not know: once the wrapper has published,
              // `queueKnown` is true and this never fires again — self-limiting
              // rather than one frame per attach.
              //
              // TWO GATES, the same pair every queue frame passes (never a
              // backend id): the HARNESS declares a queue at all, and the
              // RUNNING WRAPPER adverts `queueResync` in the sidecar IT wrote.
              // The second is load-bearing here for a reason a dropped frame
              // usually is not: the ACP wrapper answers an unknown stdin verb
              // with a VISIBLE error card, so asking an older process would
              // put a red notice in the user's chat on every attach. A wrapper
              // that cannot answer (old build, or REMOTE — its sidecar lives
              // on ITS machine) leaves the client on the honest "no rows"
              // state until that wrapper's own next publication; that is the
              // state a freshly-loaded page already had, so it is not a
              // regression, and a stale row is what this whole change removes.
              // Adapter-formatted like every other stdin verb, so the wire
              // spelling lives with formatQueueOp rather than here.
              if (!queueAdvert.queueKnown && session.pty && wcapsAttach.queueResync
                  && (capsOf(session.backend).inputModes?.queueVerbs || []).length) {
                try {
                  const ad = adapterRegistry.get(session.backend);
                  if (ad) session.pty.write(ad.formatQueueResync() + '\n');
                } catch (e) { console.log(`[${data.sessionId}] queue resync not sent: ${e.message}`); }
              }
            } else {
              ws.send(JSON.stringify({ type: 'attached', sessionId: data.sessionId, ...(attachId != null ? { attachId } : {}), name: session.name, cwd: session.cwd, ...require('./spawn/line.js').startWarning(session, ws), ...(session.form ? { form: session.form } : {}), buffer: session.buffer || '' }));
              if (ws.readyState === WS_OPEN) BULK.replied(session);   // B-cd4b r1093, THE DOOR: a terminal's attach replied its history (the buffer)
              if (session.form) require('./server/interactive-road.js').greet(session, data.sessionId, (f) => ws.send(JSON.stringify(f)));   // row B-1c52: what is known of it now
              // A Ctrl+G edit still in flight (helper script blocking on its
              // signal file, claude on "Save and close editor to continue…")
              // exists only as a one-shot broadcast — re-deliver it so a page
              // reload / server restart doesn't leave the session silently
              // hung with no visible editor pane. Local sessions verify the
              // tmpfile still exists (gone = the edit settled or was aborted
              // via Escape → drop the record); remote is best-effort.
              const pe = session._pendingEditor;
              if (pe) {
                const settle = (live) => {
                  if (session._pendingEditor !== pe) return;   // it was settled, or another took its place, while the file was looked for
                  if (Date.now() - (pe.at || 0) > 24 * 3600 * 1000) live = false;
                  if (live) {
                    if (ws.readyState === WS_OPEN) ws.send(JSON.stringify({ type: 'editor-open', filePath: pe.filePath, signalPath: pe.signalPath, sessionId: data.sessionId, host: pe.host || null }));
                  } else {
                    session._pendingEditor = null;
                    try { if (session.sockName) writeSessionMeta(session.sockName, { ...(readSessionMeta(session.sockName) || {}), pendingEditor: null }); } catch {}
                  }
                };
                // lane hub-fuse-sync-guard: on a storage mount best-effort like remote (never a stat from the loop). 主开发 r18901: any other is
                // looked for beside the loop, bounded: only «not there» settles the edit; a folder that does not answer leaves it as it stands
                if (pe.host || SP.storageRootOf(pe.filePath)) settle(true);
                else require('./server/browser-env-line.js').look(pe.filePath, (f) => fs.promises.stat(f), { ms: 2000 }).then(() => settle(true), (e) => settle(!['ENOENT', 'ENOTDIR'].includes(e && e.code)));
              }
            }
          } else if (data.viewOnly && (data.backendSessionId || data.claudeSessionId)) {
            // View-only: load JSONL history without an active session
            const backendSessionId = data.backendSessionId || data.claudeSessionId;
            try { require('./session-store').noteJsonlView(ws, backendSessionId, data.sessionId || backendSessionId); } catch { } // B-360d (A): a window open on its history HOLDS the tail — under the cache's own key, by window (r1374)
            // Remote session: pull the transcript over ssh into the local
            // cache first (findSessionJsonlPath scans it) — history then
            // loads through the normal path. Stale cache beats no history.
            let copyFailed = null, oldCopy = null, agentOld = false; const look = {};   // look: its list held this look back (row B-0577) · agentOld: no copy came, and that machine's agent is too old to draw a screen · oldCopy: from when what is drawn is, where the look did not bring it up to date, or is out still (row B-333c)
            if (data.host && hosts) { const r = await lookOf(ws, data, look); copyFailed = r.failed || null; oldCopy = r.old || (r.there || r.silent ? null : await oldCopyOf(data, look, copyFailed)); agentOld = r.agentOld === true;
              if ((r.there || r.silent) && ws.readyState !== WS_OPEN) break;
              const first = { type: 'attached', sessionId: data.sessionId, ...(attachId != null ? { attachId } : {}), ...(Number.isSafeInteger(data.askId) ? { askId: data.askId } : {}), name: data.name || '', cwd: data.cwd || '', mode: 'chat', isStreaming: false, viewOnly: true };
              if (r.there) { ws.send(JSON.stringify({ ...first, messages: r.there.messages, totalCount: r.there.total, chatStatus: r.there.chatStatus, historyNotLoaded: null, historyNotLoadedInfo: null, byAgent: true, oldCopy: { at: Date.now(), of: 0, why: 'there' } })); break; }
              if (r.silent) { _viewWaiters.note(SSH.getHistorySessionId({ backendSessionId, claudeSessionId: data.claudeSessionId || backendSessionId }), ws, data.sessionId); ws.send(JSON.stringify({ ...first, messages: [], totalCount: 0, chatStatus: null, historyNotLoaded: 'transcript_reader_restarting', historyNotLoadedInfo: withRetryIn({ readerCause: 'unreachable' }) })); break; } }
            const copyAt = data.host ? STANDS.tick() : null;   // B-1309 step A3: this window's mark — when its read of the copy began
            copyView = noteCopyView(ws, data.sessionId, data.host, data.backend, backendSessionId, true);
            // row B-333c: ITS RECORD, where it has one: the newest screen, however long it is (src/server/record-view.js); else as ever
            const RV = require('./server/record-view.js'), sayRecord = (v) => ws.send(JSON.stringify({ type: 'attached', sessionId: data.sessionId, ...(attachId != null ? { attachId } : {}), ...(Number.isSafeInteger(data.askId) ? { askId: data.askId } : {}), name: data.name || '', cwd: data.cwd || '', mode: 'chat', messages: v.messages, totalCount: v.total, chatStatus: v.chatStatus, isStreaming: false, viewOnly: true, historyNotLoaded: null, historyNotLoadedInfo: null, residentMark: v.mark, ...(v.ownCopy ? { ownCopy: v.ownCopy } : {}), ...(oldCopy ? { oldCopy } : {}) }));
            const byRecord = await RV.view({ backend: data.backend || 'claude', conv: backendSessionId, cwd: data.cwd || '', name: data.name || '', sid: data.sessionId, host: data.host || null, opts: attachWindowOpts(data.slab) }, activeSessions);
            if (ws.readyState !== WS_OPEN) break;
            if (byRecord) { sayRecord(byRecord); break; }
            // The harness's pre-read hook (S3 store.warmTranscript): claude warms
            // its worker parse cache, codex reads a MISSING rollout through
            // thread/read (B-21e4 item 5, local only) — a dead 0.153 thread whose
            // history lives only in codex's paginated store still opens read-only.
            const short = SHORT.viewWants(data);   // 主开发 r19478: its newest part will do, as a live window's does; whether it does is asked once it is drawn (below)
            try { const warm = harnessOf(data.backend || 'claude').store?.warmTranscript; if (warm) await warm(backendSessionId, data.cwd || '', { remote: !!data.host, short }); } catch {}
            const asked = {
              backend: data.backend || 'claude',
              backendSessionId,
              claudeSessionId: data.claudeSessionId || backendSessionId,
              agentKind: data.agentKind || 'primary',
              agentRole: data.agentRole || '',
              agentNickname: data.agentNickname || '',
              sourceKind: data.sourceKind || '',
              parentThreadId: data.parentThreadId || null,
              cwd: data.cwd || '',
              host: data.host || '',   // r8097 (3): the machine whose «did not answer» note this load reads
              buffer: '', opens: true,   // (row B-333c: this read decides which list the window counts in, where a program has two)
            };
            let sm = createSessionMessages(asked);
            // THE FOURTH READER SITE (found by the S9-remainder browser leg,
            // B-eac2): a store-backed reader has no bytes until `prepare()` has
            // run — transcript-service awaits it at its three sites, and this
            // one did not, so EVERY stopped OpenCode conversation opened from
            // "View History" said "No messages in this session's transcript
            // yet." while the serve had them. A reader that is not prepared is
            // EMPTY, never wrong, which is exactly why it was silent.
            await readOffLoop(sm, { label: `view ${backendSessionId}`, wanted: () => ws.readyState === WS_OPEN, short });   // lane resume-all-paced (L2/L3): codex's records off the loop — in the hub's line, a person's read; a closed socket's read is dropped before it starts
            if (ws.readyState !== WS_OPEN) break;   // …and its view goes no further: nothing to send, and no read of the reader on the loop for it
            let refused = null;   // …and one that was REFUSED says why in the window (主开发 r19496): it was «no messages yet» there and one line in the hub's log
            if (typeof sm.prepare === 'function') { try { await sm.prepare(); } catch (e) { console.warn(`[view] ${data.backend || 'claude'} reader prepare failed for ${backendSessionId}: ${e.message}`); const i18n = e.i18n || require('./opencode-serve.js').otherVersionIn(e.message); refused = { message: String(e.message || ''), ...(i18n ? { i18n } : {}) }; } }
            if (refused && data.host) { const v = await RV.view({ backend: data.backend || 'claude', conv: backendSessionId, cwd: data.cwd || '', name: data.name || '', sid: data.sessionId, host: data.host, away: true, opts: attachWindowOpts(data.slab) }, activeSessions).catch(() => null); if (ws.readyState !== WS_OPEN) break; if (v) { sayRecord(v); break; } }   // (a program that answers on that machine does not now: what VibeSpace heard of it)
            // …and one whose program's own file is gone, or holds nothing that anybody said: what VibeSpace has of it → true: answered, or its page is gone
            const keptOf = async () => {
              const kept = await RV.viewGone({ backend: data.backend || 'claude', conv: backendSessionId, cwd: data.cwd || '', name: data.name || '', sid: data.sessionId, opts: attachWindowOpts(data.slab), empty: true }).catch((e) => { console.warn(`[record] what is kept of a conversation could not be looked for (${(e && e.code) || 'an error'})`); return { maybe: true }; });
              if (ws.readyState !== WS_OPEN) return true; if (!kept) return false;
              if (!kept.late && !kept.unread) { const no = ['cannot', 'maybe', 'none'].find((k) => kept[k]); sayRecord(no ? { messages: [], total: 0, chatStatus: null, ownCopy: no } : kept); return true; }
              _viewWaiters.note(SSH.getHistorySessionId({ backendSessionId, claudeSessionId: data.claudeSessionId || backendSessionId }), ws, data.sessionId); ws.send(JSON.stringify({ type: 'attached', sessionId: data.sessionId, ...(attachId != null ? { attachId } : {}), ...(Number.isSafeInteger(data.askId) ? { askId: data.askId } : {}), name: data.name || '', cwd: data.cwd || '', mode: 'chat', messages: [], totalCount: 0, chatStatus: null, isStreaming: false, viewOnly: true, historyNotLoaded: 'transcript_reader_restarting', historyNotLoadedInfo: withRetryIn(kept.unread ? { storageHung: true } : { readerCause: 'own-copy' }) })); return true;   // (it is being made, or where its program keeps it gives no answer: the page says so and asks again by itself)
            };
            const bare = !data.host && !sm.notLoaded && !sm.raw().length; if (bare && await keptOf()) break;
            if (agentOld && copyFailed && sm.notLoaded && sm.notLoadedReaderCause === 'unreadable') sm.notLoadedReaderCause = 'agent-old';   // (past what a look brings whole, and its agent does not know the ask: an update of it is what opens this one)
            if (copyFailed) await compressedSaid(sm, data, copyFailed);   // B-574d (主开发 r15562 line 7): a paired machine's compressed record that neither machine shows is SAID, never an empty view
            if (look.held) require('./transcript-service').markNotLooked(sm);   // row B-0577: nor a history nobody looked at drawn as the whole of it
            const placed = () => typeof sm.readOwn === 'function' && !sm.notLoaded && sm.total > 0;   // records of a file, whose place a stamp says
            // the window's list, drawn of what this reader read → null: its socket closed meanwhile · `again`: read short (`part`), and known before it is drawn to be no list of its own
            const draws = async (part = false) => {
              const mm = createMessageManager(data.backend || 'claude', data.sessionId || 'view', { threadId: backendSessionId }); // the rendered conversation's id (codex ledger key)
              if (sm.fromStart === false) mm.recordsFromStart = false;   // as rebuildHistory says it for a live window: what a rewind took back may lie above these records
              const viewStamp = sm._residentStart || null;
              mm.cardsLate = 'ask';   // row B-512b: a helper's card that is still being read: its row says so, and the window asks for it (`cards-ask`)
              { const home = require('./normalizers').browserCardsReady(); if (home) { await home; if (ws.readyState !== WS_OPEN) return null; } }   // 主开发 r15273 (4): the browser record's first read — its cards are placed by time, so the view waits for them (bounded)
              const cardsOwed = browserCardsOwed();
              // E8 unit 11 (主开发 r16307): THE WINDOW's OWN LIST, kept with its stamp as this answer lays it (src/view-list.js): its later pages, its minimap and its search count in it, whatever the
              // conversation did since. Only where its place in a file of this machine is known: a paired machine's window, and one whose reader makes no stamp, are handed no mark
              const own = data.host || sm.notLoaded || !data.sessionId ? null : await require('./transcript-service').ownListOf({ id: data.sessionId, conv: backendSessionId, cwd: data.cwd || '', stamp: viewStamp, recs: typeof sm.handedRecs === 'function' ? sm.handedRecs() : [], end: typeof sm.listEnd === 'function' ? sm.listEnd() : null, owed: !!cardsOwed });
              if (own && ws.readyState !== WS_OPEN) return null;
              if (part && !sm.notLoaded) { const again = SHORT.viewWhy(viewStamp, { list: own, read: placed() }); if (again) return { again, viewStamp }; }
              const drawn = own ? require('./view-list.js').draft(own) : null;
              await require('./transcript-service.js').gatedRead({ host: data.host || null, conv: backendSessionId }, () => convertWithCards(mm, sm.raw(), browserCardsFor({ conversationId: backendSessionId }), { artifacts: artifactDeriveOpts({ backend: data.backend || 'claude', cwd: data.cwd || '' }), ...(drawn ? { view: drawn } : {}) })); // lane artifacts-model: its deliverable cards, derived at the read // view-only replay of a dead session — same loop-friendly slicing (boot replay opens N of these at once); its browser-session cards by time (2026-09-27)
              try { if (typeof mm.endLateAllows === 'function') mm.endLateAllows(false); } catch { }   // B-9ff2's remainder (r1296 (2)): a STOPPED conversation's waiting late Allows — the agent never said
              if (own) require('./view-list.js').commit(own, { ...drawn, total: mm.total });
              return { mm, own, drawn, viewStamp, cardsOwed };
            };
            let list = await draws(short);
            // …AND WHERE THAT PART DOES NOT HOLD THE NEWEST SCREEN, or cannot be counted by, the whole tail is read as ever and drawn once more (src/server/short-load.js viewWhy): nothing was answered yet, and no page was handed the first list's mark
            // (cards of the hub's own from before its first record stand in front of it, and are none of that screen)
            if (list && short && !sm.notLoaded && (list.again || SHORT.viewWhy(list.viewStamp, { list: list.own, above: () => require('./text-window.js').textWindow(list.mm.messages, attachWindowOpts(data.slab)).start - (list.drawn ? list.drawn.out.laid.filter((x) => x.j === 0).length : 0) }))) {
              const part = sm;
              sm = createSessionMessages(asked);
              await readOffLoop(sm, { label: `view ${backendSessionId}`, wanted: () => ws.readyState === WS_OPEN });
              // …UNLESS THE WHOLE TAIL IS REFUSED NOW, and the part wants nothing but a list of its own (its file could not be read again for that): it was read, so it is no history «not loaded», and it goes on under its
              // name, as a whole tail in hand always did. Said to be not loaded, its window lost the place it counts from: the file readable again, a page by position was one of the whole tail's
              if (sm.notLoaded && list.again === 'no-list' && LIST_OF(list.viewStamp) && !SHORT.viewWhy(list.viewStamp, { list: true })) sm = part;
              list = ws.readyState === WS_OPEN ? await draws() : null;
            }
            if (!list) break; if (!data.host && !bare && !sm.notLoaded && !list.mm.total && await keptOf()) break;   // (what stands in its file is the program's own words alone)
            const { mm, own, drawn, viewStamp, cardsOwed } = list;
            const still = own ? await require('./session-store').keptListOf(own) : null;   // …another window's of the same start, kept to an earlier end: is the file as that one counted it
            const viewMark = data.host || !data.sessionId ? null : require('./session-store').noteViewStamp(data.sessionId, backendSessionId, viewStamp, own, still);   // r8097: this window's own stamp — its older reads end at ITS resident's start; the mark names its list among the conversation's
            if (sm.notLoaded) _viewWaiters.note(SSH.getHistorySessionId({ backendSessionId, claudeSessionId: data.claudeSessionId || backendSessionId }), ws, data.sessionId);   // r1461 (2): this view waits on it — told at its readable
            const copyMark = data.host && (!sm.notLoaded || notLooked({ readerCause: sm.notLoadedReaderCause })) ? String(copyAt) : null;   // B-1309 step A3: a paired machine's window is handed the time its read of the copy began, in the same field; it names no list of this hub's (row B-0577: also where nobody looked, its cards are the kept copy's)
            ws.send(JSON.stringify({ type: 'attached', sessionId: data.sessionId, ...(attachId != null ? { attachId } : {}), ...(Number.isSafeInteger(data.askId) ? { askId: data.askId } : {}), name: data.name || '', cwd: data.cwd || '', mode: 'chat',
              messages: mm.tailWindow(attachWindowOpts(data.slab)), totalCount: mm.total, chatStatus: sm.chatStatus(), isStreaming: false, viewOnly: true, ...(sm.notFound ? { historyNotFound: true } : {}), historyNotLoaded: sm.notLoaded || null, historyNotLoadedInfo: sm.notLoaded ? withRetryIn({ storageHung: !!sm.notLoadedStorage, retryAt: sm.notLoadedRetryAt || null, readerGone: !!sm.notLoadedReaderGone, readerCause: sm.notLoadedReaderCause || null, ...(sm.notLoadedDetail ? { readerDetail: sm.notLoadedDetail } : {}), notKnownYet: sm.notLoadedNotKnown || false }) : null, ...(viewMark || copyMark ? { residentMark: viewMark || copyMark } : !data.host && LIST_OF(viewStamp || sm.heldStart) ? { inList: LIST_OF(viewStamp || sm.heldStart) } : {}), ...(STANDS.lineIn(sm.raw()) ? { copyStands: true } : {}), ...(oldCopy && !sm.notLoaded ? { oldCopy } : {}), ...(refused ? { historyRefused: refused } : {}) }));   // row B-422c // the slab asked for, as the live attach (perf r1)
            if (ws.readyState === WS_OPEN && !sm.notLoaded) for (const [, s] of activeSessions) if (addressableId(s) === backendSessionId && (s.host || null) === (data.host || null)) BULK.replied(s);   // B-cd4b r1093, THE DOOR: View History replied the history of the live conversation it names (its own address: a pending fork carrying the id is not it)
            if (!data.host && !sm.notLoaded && mm.total) require('./server/conversation-record.js').opened({ backend: data.backend || 'claude', conv: backendSessionId, cwd: data.cwd || '', name: data.name || '' }, { ended: true });   // row B-333c: it has a record from now on
            if (ws.readyState === WS_OPEN && !sm.notLoaded) require('./transcript-service').attachWalk({ backend: data.backend || 'claude', conv: backendSessionId, cwd: data.cwd || '', host: data.host || null, prefix: require('./history-seam').VIEW_PREFIX, seen: data.seen, stamp: viewStamp }).catch(() => { });   // its older part is read behind the answer, as a live attach's
            lateCardsTo(ws, data.sessionId, mm, backendSessionId, cardsOwed, viewMark ? intoList(backendSessionId, viewMark, drawn.out.n) : null, viewMark);   // …in the list its mark names too
          } else {
            // Include sessionId so the requesting ChatView can correlate the
            // failure (otherwise it waits forever on a blank window)
            // row B-6cfa: one that is not read yet stands under its socket's name: its window hears that, by its own id, never «not found», which is the word for one that is gone
            const waits = require('./server/session-meta-verdict.js').listedFor(activeSessions, data.sessionId);
            ws.send(JSON.stringify({ type: 'error', sessionId: data.sessionId, ...(waits ? { code: 'session-meta-unread', why: (!waits.stays && waits.why) || null, message: `Session ${data.sessionId} ${waits.why === 'files' && !waits.stays ? 'is still being read' : 'could not be read'}; it keeps running` } : { code: 'session-unknown', message: `Session ${data.sessionId} not found` }) }));
          }
          } finally { copyViewAnswered(ws, copyView); if (loadTicket) loadTicket.leave(); }   // r6974 THE LOAD LINE: EVERY exit leaves — each break above, the ended-during-attach, a throw
          break;
        }

        // Terminate could not be CONFIRMED on the machine — the local
        // pipeline is gone either way, but the remote claude may live on, so
        // never let the UI imply a clean kill (2.271.0 T1-3).
        case 'kill': {
          if (pressedOnLeft(data)) break;
          await convOps.endConversation(data, byOfWs(ws), { reply: (m) => ws.send(JSON.stringify(m)) }); // lane automation-verbs: THE seam — the body is endSessionBody (above)
          break;
        }

        case 'state-set': {
          const store = getSyncStore(data.store);
          if (store && store.clientWrites !== false && data.key && typeof data.key === 'string') { // lane agent-feedback: a server-owned mirror (`feedback`) takes no client write
            if (typeof data.writer === 'string' && /^[\w-]{8,64}$/.test(data.writer)) ws._writer = data.writer;   // r17202: which page this socket is of, for a late save of a draft that went on (src/sync-store.js writerOf)
            // lane stop-refills-composer, THE BELT: a draft set whose basedOn is below a Stop put-back's version was sent
            // before that client saw it (an autosave in flight) — the stored value keeps the put-back in front of it
            const belt = data.store === 'drafts' && data.key.startsWith('chat:') ? activeSessions.get(data.key.slice(5))?._putbackBelt || endedBelt(store, data.key.slice(5)) : null;
            const value = belt ? putbackBelt(belt, data.value, data.basedOn) : data.value;
            // law (E) (r4040): a page's rollback re-push is a RESTORE — the store decides (never over a key written in its life)
            if (data.restore === true && typeof store.restore === 'function') store.restore(data.key, value, ws, data.basedOn);
            else if (value == null || value === '') store.delete(data.key, ws, data.basedOn);
            else store.set(data.key, value, ws, data.basedOn); // answered to the sender (state-ack), stamped from + basedOn (lane statesync-last-arrival)
            // lane worker-dispatch verify r2 ①: a non-empty chat draft is a PERSON composing a reply (not yet sent, so
            // _userInputAt is stale) — stamp it so a dispatch never compacts a worker whose owner is mid-draft.
            if (data.store === 'drafts' && data.restore !== true && data.value != null && data.value !== '' && data.key.startsWith('chat:')) {   // a restore is no person composing (r4106)
              const s = activeSessions.get(data.key.slice(5));
              if (s) s._draftEditAt = Date.now();
            }
          }
          break;
        }

        case 'state-resync': {
          // Client reconnected — send missed ops or full snapshot per store
          if (data.versions && typeof data.versions === 'object') {
            const unreadNames = Array.isArray(data.unread) ? data.unread : [];   // r3654 3: the stores this page holds as unread
            for (const [name, sinceVersion] of Object.entries(data.versions)) {
              const store = getSyncStore(name);
              if (!store) continue;
              // lane lg-recovery (主开发 r3262 / r3271, law (a)): the store's own answer — a HELD store says `state-held` (the page
              // keeps what it holds), never a snapshot of its unread state; a page unread gets the full snapshot once the store reads
              for (const m of store.resyncAnswer(sinceVersion, { unread: unreadNames.includes(name) })) ws.send(JSON.stringify(m));
            }
          }
          break;
        }

        case 'layout-sync': { applyLayoutSync(ws, data); break; } // B-46fc part 2: the ONE «apply a layout save» (the route POST /api/layout-sync calls it too)

        case 'desktop-create': {
          const layoutData = layoutsOrHeld(ws, data); if (!layoutData) break;   // B-225b: held ⇒ `layout-held` by name
          if (!layoutData.desktopMeta) layoutData.desktopMeta = [];
          if (!layoutData.desktops) layoutData.desktops = {};
          const newId = data.id || ('desk-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5));
          const newName = data.name || `Desktop ${layoutData.desktopMeta.length + 1}`;
          // Avoid duplicates (migration sends id that may already exist)
          if (!layoutData.desktopMeta.find(d => d.id === newId)) {
            layoutData.desktopMeta.push({ id: newId, name: newName });
          }
          if (!layoutData.desktops[newId]) layoutData.desktops[newId] = {};
          writeLayouts(layoutData);
          const broadcast = JSON.stringify({ type: 'desktop-updated', desktops: layoutData.desktopMeta });
          wss.clients.forEach(c => { if (c !== ws && c.readyState === WS_OPEN) try { c.send(broadcast); } catch {} });
          break;
        }

        case 'desktop-delete': {
          const layoutData = layoutsOrHeld(ws, data); if (!layoutData) break;   // B-225b: held ⇒ `layout-held` by name
          if (layoutData.desktopMeta) {
            layoutData.desktopMeta = layoutData.desktopMeta.filter(d => d.id !== data.desktopId);
          }
          if (layoutData.desktops) delete layoutData.desktops[data.desktopId];
          layoutArrivals.delete(data.desktopId); // the belt's memory of a deleted desktop goes with it
          layoutWrites.delete(data.desktopId); // …and the staleness gate's
          writeLayouts(layoutData);
          const broadcast = JSON.stringify({ type: 'desktop-updated', desktops: layoutData.desktopMeta || [] });
          wss.clients.forEach(c => { if (c !== ws && c.readyState === WS_OPEN) try { c.send(broadcast); } catch {} });
          break;
        }

        case 'desktop-rename': {
          const layoutData = layoutsOrHeld(ws, data); if (!layoutData) break;   // B-225b: held ⇒ `layout-held` by name
          const meta = (layoutData.desktopMeta || []).find(d => d.id === data.desktopId);
          if (meta) meta.name = data.name;
          writeLayouts(layoutData);
          const broadcast = JSON.stringify({ type: 'desktop-updated', desktops: layoutData.desktopMeta || [] });
          wss.clients.forEach(c => { if (c !== ws && c.readyState === WS_OPEN) try { c.send(broadcast); } catch {} });
          break;
        }

        case 'conv-now-watch': { if (ws._personPage === true) void require('./server/conv-now.js').current()?.watch(ws, data.on === true); break; }   // this page shows what conversations do now, or does not any more
        case 'team-said-watch': { if (ws._personPage === true) require('./server/team-said.js').current()?.watch(ws, String(data.team || ''), data.on === true); break; }   // row B-5418: this page shows the talk of a team, or does not any more
        case 'desktop-mute': {   // 主开发 r19459 (the owner's wish): nothing on a muted desktop blinks or pops up; the mark stands in its record, for every screen
          const layoutData = layoutsOrHeld(ws, data); if (!layoutData) break;   // B-225b: held ⇒ `layout-held` by name
          const meta = (layoutData.desktopMeta || []).find(d => d.id === data.desktopId);
          if (meta) { if (data.muted === true) meta.muted = true; else delete meta.muted; }
          writeLayouts(layoutData);
          const broadcast = JSON.stringify({ type: 'desktop-updated', desktops: layoutData.desktopMeta || [] });
          wss.clients.forEach(c => { if (c !== ws && c.readyState === WS_OPEN) try { c.send(broadcast); } catch {} });
          break;
        }

        case 'desktop-reorder': {
          // Reorder desktopMeta to the client-supplied id order (drag-to-reorder,
          // 2.250.0). Reconcile against the stored set so a stale client can't
          // drop or invent a desktop: keep only known ids in the given order,
          // then append any stored ids the client omitted.
          const layoutData = layoutsOrHeld(ws, data); if (!layoutData) break;   // B-225b: held ⇒ `layout-held` by name
          const cur = layoutData.desktopMeta || [];
          const byId = new Map(cur.map(d => [d.id, d]));
          const seen = new Set();
          const next = [];
          for (const id of (Array.isArray(data.order) ? data.order : [])) {
            if (byId.has(id) && !seen.has(id)) { next.push(byId.get(id)); seen.add(id); }
          }
          for (const d of cur) if (!seen.has(d.id)) next.push(d);
          if (next.length === cur.length) {
            layoutData.desktopMeta = next;
            writeLayouts(layoutData);
            const broadcast = JSON.stringify({ type: 'desktop-updated', desktops: layoutData.desktopMeta });
            wss.clients.forEach(c => { if (c !== ws && c.readyState === WS_OPEN) try { c.send(broadcast); } catch {} });
          }
          break;
        }

        // THE DESIGN WINDOW'S WATCH (lane design-core): a window showing a design folder asks the hub to poll it (this
        // machine: an async stat sweep every 2 s while any window watches) — refcounted per socket, answered with an ack
        // that carries NO sessionId (a session-scoped error would flip a live chat window read-only)
        case 'design-watch':
        case 'design-unwatch': {
          const de = getDesign && getDesign();
          const host = typeof data.host === 'string' && data.host ? data.host : null;
          const dir = typeof data.dir === 'string' ? data.dir : '';
          const r = !de ? { ok: false, code: 'unavailable', error: 'the Design window is not available on this server' }
            : data.type === 'design-watch' ? de.watch(ws, host, dir) : de.unwatch(ws, host, dir);
          try { ws.send(JSON.stringify({ type: 'design-watch-ack', op: data.type === 'design-watch' ? 'watch' : 'unwatch', host, dir, ok: !!r.ok, ...(r.ok ? { watchers: r.watchers, polled: r.polled === true } : { code: r.code, error: r.error }), reqId: data.reqId || undefined })); } catch { }
          break;
        }

        case 'tmux-attach': {
          // Attach to a running tmux pane (read-only view of external session)
          const tmuxTarget = data.tmuxTarget;
          if (!tmuxTarget) { ws.send(JSON.stringify({ type: 'error', message: 'No tmux target' })); break; }

          const id = 'tmux-' + (++sessionCounterRef.value) + '-' + Date.now();
          const tmuxPty = pty.spawn('tmux', ['attach-session', '-t', tmuxTarget], {
            name: 'xterm-256color', cols: data.cols || 120, rows: data.rows || 30,
            env: { ...agentEnv(), TERM: 'xterm-256color', COLORTERM: 'truecolor' },
          });

          const session = {
            pty: null, clients: new Map([[ws, { cols: data.cols || 120, rows: data.rows || 30 }]]),
            cwd: data.cwd || '', name: data.name || tmuxTarget,
            createdAt: Date.now(), tmuxTarget, isTmuxView: true,
            backend: 'claude', buffer: '',
          };
          activeSessions.set(id, session);
          session._webuiId = id; // per-session pool link key (plan C) — the id the session is registered under
          attachedSessions.add(id);

          setupSessionPty(session, id, tmuxPty, { cleanupOnExit: false });

          ws.send(JSON.stringify({ type: 'created', sessionId: id, name: session.name, cwd: session.cwd, isTmuxView: true, reqId: data.reqId || undefined }));
          broadcastActiveSessions();
          break;
        }
        default: {
          // LOUD unknown type (Plugin Ph1; design-harness-plugins §3.1): this
          // switch had no default, so an unknown type vanished — no log, no
          // telemetry, no reply, and the sender waited forever. Rate-limited
          // log + a telemetry count + a reply to the sender. The reply carries
          // NO sessionId ON PURPOSE: a session-scoped `error` frame is what
          // flips a live window into the attach-failed / exited path
          // (chat-view's error branch and terminal's per-session handler key on
          // msg.sessionId; ws.js routes by it) — an unknown TYPE is not a dead
          // session. reqId IS echoed so a ws.request() caller fails fast
          // instead of hanging.
          noteUnknownWsType(telemetry, data?.type);
          const unknownType = clipWsType(data?.type);
          try { ws.send(JSON.stringify({ type: 'error', code: 'unknown-type', message: `Unknown message type: ${unknownType}`, unknownType, reqId: data?.reqId || undefined })); } catch {}
          break;
        }
      }
    }

    ws.on('close', () => {
      try { const de = getDesign && getDesign(); if (de) de.unwatchSocket(ws); } catch { }   // a closed socket's design watches end with it
      try { require('./server/claude-signin.js').socketClosed(ws); } catch { }   // lane door-signin-fixes: the sign-in runs this page held
      try { require('./session-store').dropJsonlViews(ws); } catch { }   // B-360d (A): its history windows hold their tails no more
      _copyViews.delete(ws);
      for (const sid of [...(ws._lateCards || new Map()).keys()]) dropLateCards(ws, sid);   // …nor their histories, while the browser record is still read
      try { LOAD_LINE.dropSocket(ws); } catch { }   // r6974 THE LOAD LINE: its waiters leave in this turn, unread
      try { require('./server/interactive-door.js').socketClosed(ws); } catch { }   // B-1c52: its looks at a program's screen end with it
      try { TERMINAL_CARDS.gone(ws); } catch { }   // row B-1c52: what it looked at of a live terminal is followed no more for it
      for (const sid of attachedSessions) {
        const session = activeSessions.get(sid);
        if (session) {
          SHOWN.noteGone(session, ws, Date.now());   // C2: the socket closing while it showed the conversation ends that showing
          session.clients.delete(ws);
          resizeSessionToMin(session, sid);
        }
      }
    });
  });
  // the create case for a creator that is not a socket: a For-you reply reopening an ended conversation
  // (src/server/inbox-reopen.js hands it a headless creator — lane inbox-reply-dead-session)
  return { convOps }; // THIS server's conversation seams — the one create door handed out (the inbox reopener opens through it; int322)
}

// pickCodexThreadCandidate also serves restoreSessions' id recapture (a
// restart inside the create-time capture window killed the retry chain)
module.exports = { createViewWaiters, lateCardsTo, dropLateCards, registerWsHandler, noConvoRef, agentEnv, WS_CTX_CONTRACT, isTypedInput };
