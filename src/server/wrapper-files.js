// Resolve the CHAT WRAPPER's actual buffer/sidecar file pair for a session
// (2.339.2, the 设备运维大师 stuck-thinking incident). The expected pair is
// <BUFFERS_DIR>/<id>.{buf,json} — but sessions born in the 2.302.0
// counter-collision window carry a DIFFERENT id inside the wrapper argv/env
// than their socket/meta filename (7/15 fleet sessions measured back then),
// so the sidecar the wrapper actually maintains lives under the OTHER id and
// every restart silently restored nothing for them: streaming state, goal,
// todos, running-agent watchers and the buffer replay all vanished into a
// catch{}. Fallback: the dtach MASTER process of the session's socket carries
// the wrapper argv, and argv[2] IS the buffer path — read it out of /proc
// (Linux; best-effort, returns the expected pair when anything fails).
// THE SOCKET IS A WORD (ci358-reds, found by lane phone-back-reload): the master is the process whose argv word after
// `dtach -c` IS sockPath — a cmdline merely CONTAINING it is a stranger (test-harness-contract's '/x' sat inside 62 live
// wrappers' paths on the lanes' box, and their sidecar's caps were read as the missing session's). `procDir` = a
// fixture's fake /proc (the RED control), never set by the product.
const fs = require('fs');
const path = require('path');

const { cmdlinesOfNamedNow: dtachNow, cmdlinesOfNamed: dtachSoon } = require('../cli-identity.js');
const { sideTurn } = require('../turn-state.js');   // PURE: does a turn run, by the wrapper's own file
/** THE dtach MASTER of a socket: `dtach -c <sockPath> … chat-wrapper.js <buf> <sidecar> …` — its socket WORD, never a substring (claude / codex
 *  chat wrappers and the ACP wrapper, S8) → its wrapper's buffer file | null. Its program's name is asked of every process FIRST, its command line
 *  of a dtach alone (row B-6bb9: src/cli-identity.js cmdlinesOfNamed says why) — the rule asks for that word anyway */
const DTACH_NAMES = ['dtach'];
function bufOfMaster(rows, sockPath) {
  for (const { raw } of rows) {
    const cmd = raw.toString('utf8'), argv = cmd.split('\0'), c = argv.findIndex((a, i) => a === '-c' && /(^|\/)dtach$/.test(argv[i - 1] || ''));
    const buf = c >= 0 && argv[c + 1] === sockPath && /(chat|acp)-wrapper\.js/.test(cmd) ? argv.find((a) => a.endsWith('.buf')) : null;
    if (buf) return buf;
  }
  return null;
}
/** a dtach not read is no answer: said by the start's look and the attach's in the same words, the expected pair taken */
const sayNotRead = (id, unread) => { if (unread.length) console.warn(`[restore] ${id}: a dtach process could not be read (pid ${unread.join(', ')}) — if it is this session's, its wrapper files lie under another name than the one taken`); };
function resolveWrapperFiles(BUFFERS_DIR, id, sockPath, { procDir = '/proc' } = {}) {
  const expected = { buf: path.join(BUFFERS_DIR, id + '.buf'), sidecar: path.join(BUFFERS_DIR, id + '.json') };
  try {
    if (fs.existsSync(expected.sidecar)) return expected;
    if (!sockPath) return expected;
    const { rows, unread } = dtachNow(DTACH_NAMES, { procRoot: procDir }), buf = bufOfMaster(rows, sockPath);
    if (buf) {
      console.log(`[restore] ${id}: wrapper files resolved via /proc (counter-collision session) → ${buf}`);   // B-ae8c: a whole path stays (masked at the journal's two doors off the machine)
      return { buf, sidecar: buf.replace(/\.buf$/, '.json') };
    }
    sayNotRead(id, unread);
  } catch { }
  return expected;
}

/** r6050 (lane hub-loop-stalls, 主开发 r6052): THE SAME RESOLVER, OFF THE LOOP — a person's attach reads nothing of the data folder on
 *  the loop. The expected sidecar's presence by fs.promises; absent, the same look at the dtach processes (B-6bb9: a process's command
 *  line is no file of a disk, and a read of it by fs.promises would park one of the process's four threads where it hangs), one not
 *  read looked at again for a quarter of a second. → the same pair resolveWrapperFiles answers. */
async function resolveWrapperFilesAsync(BUFFERS_DIR, id, sockPath, { procDir = '/proc', fsp = fs.promises } = {}) {
  const expected = { buf: path.join(BUFFERS_DIR, id + '.buf'), sidecar: path.join(BUFFERS_DIR, id + '.json') };
  try {
    try { await fsp.access(expected.sidecar); return expected; } catch { }
    if (!sockPath) return expected;
    const { rows, unread } = await dtachSoon(DTACH_NAMES, { procRoot: procDir }), buf = bufOfMaster(rows, sockPath);
    if (buf) return { buf, sidecar: buf.replace(/\.buf$/, '.json') };
    sayNotRead(id, unread);
  } catch { }
  return expected;
}
const SIDECAR_FACTS_MS = 5000;   // r6050: the attach's streaming backstop — past this, «unreadable sidecar heals nothing», as before
const lookSide = require('./browser-env-line.js').looks({ out: 4 });   // the looks at the side files (readSidecarFacts): four at a time, for a reload attaches every conversation at once and each waits in line inside its own bound
/** r6050: THE STREAMING BACKSTOP's FACTS for an attach (ws-handler's reconcileAttachStreaming): whether the sidecar says that a turn runs (src/turn-state.js sideTurn) and its mtime,
 *  read OFF the loop and bounded → {streaming, mtimeMs, pid, pidStart, pidBoot} | null (the wrapper's own birth as it recorded it: B-7e2d's
 *  witness of a terminal codex conversation's own process reads it here, never a read of its own) (unread, unparsable, or not within boundMs: the backstop then heals
 *  nothing, exactly as an unreadable sidecar did). It is asked by clocks (a terminal codex conversation's witness, a window's standing) and at each attach, and the bound ends
 *  the wait, never the call: ONE LOOK OUT A CONVERSATION (主开发 r18912), on a shelf of its own, so a data folder that gives no answer costs the hub four of its file threads, not one
 *  more at each ask; who asks while a look is late hears null at once */
async function readSidecarFacts(BUFFERS_DIR, id, sockPath, { boundMs = SIDECAR_FACTS_MS, procDir = '/proc', fsp = fs.promises } = {}) {
  let t = null;
  const read = lookSide([BUFFERS_DIR, id, sockPath || ''].join('\0'), async () => {
    const wf = await resolveWrapperFilesAsync(BUFFERS_DIR, id, sockPath, { procDir, fsp });
    const st = await fsp.stat(wf.sidecar);
    const sc = JSON.parse(await fsp.readFile(wf.sidecar, 'utf-8'));
    return { streaming: sideTurn(sc), mtimeMs: st.mtimeMs, pid: sc.pid, pidStart: sc.pidStart, pidBoot: sc.pidBoot };   // B-7e2d: and the wrapper's own birth, from the same read
  }, { ms: Math.max(0, boundMs) }).catch(() => null);
  const r = await Promise.race([read, new Promise((res) => { t = setTimeout(() => res(null), Math.max(0, boundMs)); })]);
  if (t) clearTimeout(t);
  return r;
}

/** row B-1c52: WHAT A TERMINAL'S PROGRAM SAID OF ITSELF, as its wrapper keeps it (data/bin/pty-wrapper.js `told`, src/terminal-word.js) → { told }, or null: the record cannot be read now, or is not there. `told`
 *  undefined: a wrapper from before that. Off the loop; its caller bounds it (src/server/terminal-says.js) */
async function toldOf(BUFFERS_DIR, id, { fsp = fs.promises } = {}) {
  try { return { told: JSON.parse(await fsp.readFile(path.join(BUFFERS_DIR, id + '.json'), 'utf-8')).told }; } catch { return null; }
}

/** The wrapper's self-reported CAPABILITIES (2.364.1). The caps marker lives
 *  in the wrapper SIDECAR (<BUFFERS_DIR>/<id>.json — the file chat-wrapper.js
 *  itself writes at boot), looked up through the same collision-aware
 *  resolver as every other sidecar read. NEVER read it from data/session-meta:
 *  that is the SERVER's record and carries no caps — the 2.361.1 gate did
 *  exactly that, so every wrapper tested "old", every >1MB paste was refused
 *  for two releases, and the refusal text sent users to Terminate+Resume
 *  sessions that were already new (owner: three restarts + an update for
 *  nothing). STATELESS by design — callers must not cache a negative verdict
 *  (a wrapper resuming a huge transcript may not have written its sidecar yet).
 *  Returns { frameFile, peerMessage, inputQueue, responseStyle, permissionRules, caps, reason: 'ok'|'no-caps'|'no-sidecar', startedAt, pid }.
 *  permissionRules (owner ruling 10): the RUNNING wrapper serves the READ-ONLY
 *  `read-permission-rules` stdin verb. Same two-gate rule again — the harness
 *  caps row (`permissionRules.liveVerb`) says this KIND of agent answers over
 *  the session, this says THIS process does; a wrapper spawned before the verb
 *  existed would drop the frame without a word (2.361.1/2.364.1).
 *  responseStyle (2.369.58): the RUNNING wrapper serves the `set-response-style`
 *  stdin verb (codex: thread/settings/update). Same two-gate rule as inputQueue —
 *  the harness caps row says the KIND of agent can do it live, this says THIS
 *  process can.
 *  inputQueue (2026-09-06): the RUNNING wrapper publishes `queue_changed` and
 *  serves the `queue-op` stdin verb. backend-caps says what the HARNESS can do;
 *  this says what THIS process can do — a codex session spawned before the
 *  queue/steer release wears the harness capability but would drop the frame
 *  silently (the 2.361.1/2.364.1 skew class), so both gates must pass.
 *  queueResync (2026-09-09): the RUNNING wrapper serves `queue-resync` — it
 *  will re-state its queue on demand, including an EMPTY one. Needed because a
 *  queue publication is a stdout record and stdout is a RING in every wrapper
 *  that owns a queue (800KB, head-dropped): a server that restarts rebuilds a
 *  normalizer that has never seen one, so its `queue: []` is a GUESS. Same
 *  per-PROCESS skew law — an older codex wrapper drops the frame silently and
 *  an older ACP wrapper answers it with a VISIBLE "unknown stdin verb" error
 *  card, so a session whose wrapper does not advert this is never asked.
 *  queueVerbs (verb table, design-harness-features §2.1): WHICH queue verbs
 *  this process serves. A wrapper that adverts `inputQueue` but no list is a
 *  2.369.55-or-older build — it serves exactly LEGACY_QUEUE_VERBS, so the new
 *  verbs are refused for it with a reason while remove/steer keep working
 *  (the skew rule again: an old process must never be asked for a verb it
 *  would drop, and must never lose the verbs it does serve). */
// What a wrapper that adverts `inputQueue` WITHOUT a verb list serves: the
// three verbs that existed before the verb table (2.369.55 and older). The
// list itself lives in the PURE module — the CLIENT applies the same mapping
// to a verb-less in-band publication, and two hand-kept copies of "what an old
// wrapper serves" is how the two ends came to disagree (round-2 verifier).
const { LEGACY_QUEUE_VERBS } = require('../backend-caps.js');
const { JUMP_LEVELS } = require('../channel-groups.js');   // B-60a0 U2: the hub's ONE list of a jump's levels

/** The longest text a queue `edit` may carry. The WRAPPER's own limit (it
 *  publishes `text` — i.e. offers the edit control at all — only for items at
 *  or under this, `QUEUE_EDIT_MAX_CHARS` in data/bin/codex-chat-wrapper.js,
 *  parity-pinned by scripts/test-queue-steer.mjs), mirrored here because the
 *  queue-op frame goes to the wrapper over RAW PTY STDIN with no frame-file
 *  bypass: an unbounded `text` is the shredding class the bypass exists to
 *  prevent (kb-bugfix-invariants, the 79928a2b/c1206711 line). A wrapper that
 *  never offered the control cannot be handed a megabyte through it. */
const QUEUE_EDIT_MAX_CHARS = 20000;

/** …and the transport ceiling for ANY queue-op frame: the pty-stdin write path
 *  is only safe below the same 64KiB the `input` case uses to decide it needs
 *  the frame file. JSON escaping can multiply a string by six (control chars →
 *  \uXXXX), so the char cap above does not imply this one — both are checked,
 *  and neither is silent. */
const QUEUE_OP_MAX_BYTES = 64 * 1024;

/** notificationSteer (B-d963): the RUNNING wrapper folds a kind:'notification'
 *  peer frame INTO a running turn (turn/steer) instead of queueing it as a
 *  billed turn of its own. There is no separate advert for it: the notification
 *  steer and the verb table shipped in ONE release (2.369.63), so a process
 *  that wrote an EXPLICIT `queueVerbs` list naming 'steer' serves it, and a
 *  verb-less advert (the legacy three are only this module's DEFAULT for such
 *  a process, not something it said) does not — it QUEUES. Never guessed yes:
 *  no sidecar = false here; the attach payload's `notificationSteerOf` keeps
 *  "unknown" (null) apart for a remote wrapper.
 *  EXPLICIT BEATS DERIVED (lane agy-peer-wake): a process that writes
 *  `caps.notificationSteer` as a BOOLEAN is taken at its word — the agy wrapper
 *  serves 'steer' for the person's own queued message (a stop + a new billed
 *  turn) and says `notificationSteer: false`, so its verb list can never make
 *  a mid-turn notification look free. A sidecar without the field (every codex
 *  build) keeps the derived rule above. */
/** THE CAPS a wrapper's side file states (its meta object, or null: no side file) — the one parse both roads below answer by */
function capsOfMeta(m) {
  if (!m) return { frameFile: false, peerMessage: false, peerThere: false, peerAsk: null, inputQueue: false, queueVerbs: [], jumpLevels: [], notificationSteer: false, queueResync: false, responseStyle: false, permissionRules: false, caps: null, reason: 'no-sidecar', startedAt: null, pid: null };
  const caps = (m && m.caps && typeof m.caps === 'object') ? m.caps : null;
  const inputQueue = !!(caps && caps.inputQueue);
  const queueVerbs = Array.isArray(caps && caps.queueVerbs)
    ? caps.queueVerbs.map((v) => String(v))
    : (inputQueue ? LEGACY_QUEUE_VERBS.slice() : []);
  const notificationSteer = caps && typeof caps.notificationSteer === 'boolean' ? caps.notificationSteer
    : !!(caps && Array.isArray(caps.queueVerbs) && caps.queueVerbs.map((v) => String(v)).includes('steer'));
  // B-60a0 U2 (主开发 r12997): THE LEVELS of a peer's jump THIS running wrapper serves — stated by the process itself, never derived from
  // its harness or a version: absent (every wrapper before U2) = none, so the hub serves it as before; a word the hub's list lacks is dropped
  const jumpLevels = Array.isArray(caps && caps.jumpLevels) ? [...new Set(caps.jumpLevels.map((v) => String(v)).filter((v) => JUMP_LEVELS.includes(v)))] : [];
  // r10645: the peer ask's word is STATED (true | false) or not (null) — a word a wrapper never had says nothing about what it does
  return { frameFile: !!(caps && caps.frameFile), peerMessage: !!(caps && caps.peerMessage), peerThere: !!(caps && caps.peerThere), peerAsk: caps && typeof caps.peerAsk === 'boolean' ? caps.peerAsk : null, inputQueue, queueVerbs, jumpLevels, notificationSteer, queueResync: !!(caps && caps.queueResync), responseStyle: !!(caps && caps.responseStyle), permissionRules: !!(caps && caps.permissionRules), caps, reason: caps ? 'ok' : 'no-caps', startedAt: (m && m.startedAt) || null, pid: (m && m.pid) || null };
}

/** (f) (lane hub-loop-stalls, 主开发 r6052 / r6367 / r6410): A WRAPPER's CAPS, HELD IN MEMORY, ANSWER WHAT THE RELEASE's READ OF ITS SIDE
 *  FILE WOULD ANSWER AT EVERY ASK. Every wrapper sets meta.caps at the top of its script; ONE writes them again later in the same process
 *  (the census, by reading data/bin: chat-wrapper.js proveState — at the CLI's first state word the claude wrapper adds the steer pair to
 *  queueVerbs, writes its side file at once and then publishes queue_changed carrying `verbs`; codex-chat-wrapper, acp-wrapper and
 *  agy-wrapper never write caps after their start). The thirteen synchronous callers (a delivery's routing — one of them over EVERY
 *  session —, the permission rules, the pool, a person's send, ws-handler) read them HERE: from the copy when one is held, NEVER a second
 *  await in a judgement. THE COPY: dropped and PRIMED whenever a session gets a pty (session-stdout setupSessionPty: a spawn, a restore, a
 *  re-attach — every road by which a session gets a new wrapper process passes there), read off the loop (resolveWrapperFilesAsync,
 *  fs.promises) and TAKEN only when the side file names a LIVE wrapper process by its pid AND its start (pidStart, the boot id, a
 *  *-wrapper.js command line; a birth that starts a NEW wrapper also refuses the identity last taken for that session — the previous
 *  process still ending); RENEWED when the stream's own publication of the verbs differs from the copy's (noteAdvertVerbs, from the claude
 *  consumer's queue_changed — the file is written before it); DROPPED with the session's files (removeWrapperFiles). NO JUDGEMENT CHANGES
 *  (r6367 (1)): an ask before the copy lands reads the file ONCE, as the release did — never «missing» for a file that is there — counted,
 *  and said in the journal by name (once per birth). r6428 / r6444: THERE IS NO «REMOTE» KIND OF COPY — EVERY chat road's wrapper runs on
 *  THIS hub (ws-create: «the wrapper, always local»: a machine reached by ssh runs its keeper as the wrapper's child, a dialled device's
 *  attach client too, the device agent's attach relays a local dtach) and writes this hub's side file; every conversation is primed the same
 *  way, its file's wrapper judged alive by pid and start on THIS machine. THE BOUND IS A SAFETY NET, not a road: a file that never names a
 *  live local wrapper expires it, said, and each ask reads the file as the release did — never a held «no side file»; a wrapper whose first
 *  write came later than the bound is primed again by its own verbs record (noteAdvertVerbs). ONE KEY: the
 *  session's id (the activeSessions key = _webuiId = setupSessionPty's id), the id every caller asks with. */
const CAPS_PRIME_EVERY_MS = 200;
const CAPS_PRIME_BOUND_MS = 10000;
const heldCaps = new Map();   // session id → { dir, caps, ident }
const capsPriming = new Map();   // session id → the latest prime's token (a newer prime overtakes an older one)
const capsPrimeArgs = new Map();   // session id → the last prime's arguments (a renewal primes again with them)
const capsRetired = new Map();   // session id → the identity a new wrapper's birth refuses (the previous process)
const capsGap = { reads: 0, said: new WeakSet() };   // said: once per BIRTH (a renewal keeps its birth)
const capsBirth = new Map();   // session id → the birth its prime belongs to (the gap's journal line, once)
const copyOfCaps = (c) => ({ ...c, queueVerbs: c.queueVerbs.slice(), jumpLevels: (c.jumpLevels || []).slice(), caps: c.caps == null ? c.caps : structuredClone(c.caps) });   // r6444 (4): each ask its OWN copy, the caps object too
/** r6410 (a): THE SIDE FILE's PROCESS, LIVE, BY ITS PID AND ITS START — /proc/<pid>/stat's start (field 22) equals the file's pidStart
 *  ('l' + it, src/proc-identity.js startToken's form), not a zombie, the same boot (pidBoot), its command line a *-wrapper.js. A file with
 *  no start of its own (an older wrapper, a box with no procfs) is never taken: each ask reads it, as the release did. → { pid, start } | null */
async function liveWrapperOf(m, { procDir, fsp }) {
  const pid = Number(m && m.pid), start = m && typeof m.pidStart === 'string' ? m.pidStart : '';
  if (!Number.isInteger(pid) || pid <= 1 || !start.startsWith('l')) return null;
  try {
    const st = await fsp.readFile(path.join(procDir, String(pid), 'stat'), 'utf-8');
    const rest = st.slice(st.lastIndexOf(')') + 2).split(' ');
    if (/[ZXx]/.test(rest[0]) || 'l' + rest[19] !== start) return null;
    if (m.pidBoot) { const boot = String(await fsp.readFile(path.join(procDir, 'sys', 'kernel', 'random', 'boot_id'), 'utf-8')).trim(); if (boot && boot !== String(m.pidBoot)) return null; }
    return /-wrapper\.js/.test(await fsp.readFile(path.join(procDir, String(pid), 'cmdline'), 'utf-8')) ? { pid, start } : null;
  } catch { return null; }
}
const sameIdent = (a, b) => !!a && !!b && a.pid === b.pid && a.start === b.start;
function primeWrapperCaps(BUFFERS_DIR, id, sockPath, opts = {}) {
  const { newWrapper = false, renew = false, procDir = '/proc', fsp = fs.promises, everyMs = CAPS_PRIME_EVERY_MS, boundMs = CAPS_PRIME_BOUND_MS, now = Date.now, log = (l) => console.warn(l), t0: t0In = null, birth: birthIn = null, onHeld = null } = opts;
  const key = String(id), dir = path.resolve(String(BUFFERS_DIR));
  const before = heldCaps.get(key);
  // a NEW wrapper's birth refuses the identity last taken (the previous process, maybe still ending); a renewal keeps what is refused
  // r6444 (3): a re-attach (a heal) while a NEW wrapper's prime is still in flight keeps that prime's refusal until a copy is taken
  if (newWrapper) { const old = (before && before.ident) || (capsRetired.get(key) || null); if (old) capsRetired.set(key, old); } else if (!renew && !capsPriming.has(key)) capsRetired.delete(key);
  heldCaps.delete(key);   // in THIS turn: no judgement after this pty's birth reads the previous process's copy
  // r6428: a renewal of a prime still in flight keeps its bound (t0) and its birth (the gap said once); a held copy renewed starts afresh
  const t0 = Number.isFinite(t0In) ? t0In : now(), birth = birthIn || {};
  capsPrimeArgs.set(key, { BUFFERS_DIR, sockPath, t0, opts: { ...opts, newWrapper: false, renew: true, birth, t0: null } });
  capsBirth.set(key, birth);
  const tok = {}; capsPriming.set(key, tok);
  const mine = () => capsPriming.get(key) === tok;
  // `onHeld`: who asked before that file stood is told once its word is here (undelivered-door actsHeard); a renewal carries it on, so one whose first write comes behind the bound is heard by its own publication
  const tell = (caps) => { if (typeof onHeld === 'function') try { onHeld(caps); } catch (e) { log(`[caps] ${key}: its wrapper's word was heard and could not be told (${(e && e.code) || 'an error with no code'})`); } };
  return (async () => {
    for (;;) {
      let m = null;
      try { const wf = await resolveWrapperFilesAsync(BUFFERS_DIR, key, sockPath, { procDir, fsp }); m = JSON.parse(await fsp.readFile(wf.sidecar, 'utf-8')); } catch { m = null; }
      if (!mine()) return null;
      const ident = m ? await liveWrapperOf(m, { procDir, fsp }) : null;
      if (!mine()) return null;
      const retired = capsRetired.get(key);
      if (ident && !sameIdent(ident, retired)) {
        heldCaps.set(key, { dir, caps: capsOfMeta(m), ident });
        capsPriming.delete(key); capsRetired.delete(key); tell(copyOfCaps(heldCaps.get(key).caps));
        return copyOfCaps(heldCaps.get(key).caps);
      }
      if (now() - t0 >= boundMs) { capsPriming.delete(key); log(`[caps] ${key}: its wrapper's caps were not held within ${boundMs} ms (${!m ? 'no side file' : ident ? 'its side file is still the previous process\'s' : 'its side file names no live wrapper process by its pid and start'}) — each ask reads the file, as the release did`); if (m && !ident) tell(capsOfMeta(m)); return null; }
      await new Promise((r) => { const t = setTimeout(r, everyMs); if (t.unref) t.unref(); });
      if (!mine()) return null;
    }
  })();
}
/** r6410: THE ADVERT MOVED — the stream's own publication of a wrapper's verbs (the claude consumer's queue_changed `verbs`, written to the
 *  side file before it). A difference from the held verbs drops the copy and primes again; a prime still in flight starts again (its read
 *  may predate the write; it keeps its bound, so a busy queue in the first ms restarts it but never past CAPS_PRIME_BOUND_MS). The gap rule
 *  stands: an ask before the new copy lands reads the file once. r6444 (2a): a prime that GAVE UP at its bound (a first write later than
 *  it, a loaded box) is started again by this record — the wrapper's own words that it runs. → the renewal's promise when it renewed, else false */
function noteAdvertVerbs(id, verbs, jumps) {   // `jumps` (r18712): the levels a jump is served at, where that wrapper says them in the same record (they come late: chat-wrapper advertJump)
  const key = String(id), h = heldCaps.get(key), args = capsPrimeArgs.get(key);
  if (!Array.isArray(verbs) || !args) return false;
  if (h && JSON.stringify(verbs.map(String)) === JSON.stringify(h.caps.queueVerbs) && (!Array.isArray(jumps) || JSON.stringify(jumps.map(String)) === JSON.stringify(h.caps.jumpLevels || []))) return false;
  if (!h && !capsPriming.has(key)) return primeWrapperCaps(args.BUFFERS_DIR, key, args.sockPath, { ...args.opts });   // r6444 (2a): primed again, a fresh bound
  return primeWrapperCaps(args.BUFFERS_DIR, key, args.sockPath, h ? args.opts : { ...args.opts, t0: args.t0 });   // the renewal's promise (truthy)
}
/** r10645 R6: THE HELD COPY ALONE — a caller that may say nothing when no copy is held (the strip's typed-only sentence) reads HERE: never
 *  the side file, never on the loop. → a copy | null */
function heldWrapperCaps(BUFFERS_DIR, id) { const h = heldCaps.get(String(id)); return h && h.dir === path.resolve(String(BUFFERS_DIR)) ? copyOfCaps(h.caps) : null; }
function dropWrapperCaps(id) { const k = String(id); heldCaps.delete(k); capsPriming.delete(k); capsPrimeArgs.delete(k); capsRetired.delete(k); capsBirth.delete(k); }
function wrapperCaps(BUFFERS_DIR, id, sockPath, opts) {
  const key = String(id);
  if (!opts) { const h = heldCaps.get(key); if (h && h.dir === path.resolve(String(BUFFERS_DIR))) return copyOfCaps(h.caps); }
  // the release's own read: no copy held (the few ms after a pty's birth; a wrapper whose file named no live process; a suite's own folder)
  if (!opts) { const tok = capsPriming.get(key), birth = capsBirth.get(key); if (tok) { capsGap.reads++; if (birth && !capsGap.said.has(birth)) { capsGap.said.add(birth); console.log(`[caps] ${key}: asked before its wrapper's caps were held — read from its side file, as the release did`); } } }
  const { sidecar } = resolveWrapperFiles(BUFFERS_DIR, id, sockPath, opts);
  let m;
  try { m = JSON.parse(fs.readFileSync(sidecar, 'utf-8')); } catch { return capsOfMeta(null); }
  return capsOfMeta(m);
}

/** The attach payload's answer to "does THIS session's wrapper steer
 *  notifications" (B-d963): true / false / null = unknown. Local sidecar first;
 *  a REMOTE wrapper's sidecar lives on its own machine, so its in-band
 *  publication decides — a named verb list is the proof either way, a
 *  publication with NO list is a pre-verb-table build (false), and a wrapper
 *  never heard from is unknown (the strip then shows no hint). */
function notificationSteerOf(wc, { inBand = null, published = false } = {}) {
  if (wc && wc.inputQueue) return !!wc.notificationSteer;
  if (Array.isArray(inBand)) return inBand.map((v) => String(v)).includes('steer');
  return published ? false : null;
}

/** THE ONE LIST of the files a chat wrapper keeps beside its session's buffer (lane human-cli r5): the age sweep's
 *  pattern (AGED_WRAPPER_FILE) and every end path — a kill (ws-handler endSession), the wrapper's exit teardown
 *  (session-stdout), a duplicate retired at boot (boot-restore retireDuplicate) — read THIS, never a list of their own
 *  (round 4 added `.receipts` to two of the three end paths by hand and missed the third). */
const WRAPPER_FILE_KINDS = ['buf', 'json', 'img', 'receipts', 'settings', 'head', 'head.1', 'over', 'over.1', 'told'];   // over = the lines that left the ring of an ACP or Antigravity wrapper, written by the wrapper itself (row B-333c: src/said-journal.js createNumbers, 0600), and its older copy   // head = B-54e3's KEPT HEAD of an ACP journal (src/server/journal-head.js, 0600) and its rotated copy   // img = the copies' kept pictures (lane claude-steer-inject r5): a folder; settings = B-e7c0's merged settings file (0600); told = the journal of an interactive conversation's wrapper (row B-1c52, 0600)
/** B-54e3: a head this process keeps is forgotten by its queue and the store writer before its file goes (none kept: nothing asked) */
function forgetHead(f) { try { require('./journal-head.js').forgetFile(f); } catch { } }
/** row B-333c (主开发 r19476): THE LINES OF AN ACP AGENT AND OF ANTIGRAVITY STAND IN THESE FILES ALONE, so they are kept by the conversation before the files go (src/server/own-lines-store.js; of any other program: nothing, asked of the side file). → { failed }: not now.
 *  `of`: the session, for a wrapper on another machine, whose side file is not here */
async function keepLines(BUFFERS_DIR, id, of = null) { try { return await require('./own-lines-store.js').keepWindow(BUFFERS_DIR, id, { of }); } catch (e) { console.warn(`[own-lines] ${id}: not kept (${(e && e.code) || 'an error'})`); return { failed: 'error' }; } }
/** …for a sweep, which has others to ask behind it: as late as the line of keeps lets one be, it is «not yet» */
const soonKept = (BUFFERS_DIR, id) => require('./own-lines-store.js').soon(keepLines(BUFFERS_DIR, id));
/** A session's wrapper files go with it, every kind OFF THE LOOP (B-574d, 主开发 r15669 (4): the buffer and the side file too — a file or a
 *  folder alike), ONE AFTER ANOTHER (r15881 (2): seven at once took every thread of the process's shared pool on a disk that stands, and
 *  every other file call of the hub waited behind one end); one already gone is no error, one that stays is said by its code (the age sweep
 *  takes it). `back()`: does a conversation run under this id again? The keep may take its time, so it is asked behind it and before each file, with nothing awaited between the answer and the removal: the files are the living one's then.
 *  → a promise that never rejects: a caller that needs them gone waits for it (a move's judge, bounded), an end does not. */
async function removeWrapperFiles(BUFFERS_DIR, id, { keepBuf = false, of = null, back = () => false } = {}) {
  dropWrapperCaps(id);   // (f): the held caps go with the session's files
  if ((await keepLines(BUFFERS_DIR, id, of)).failed) return;   // row B-333c: what its agent said stands nowhere else: the files stay for the age sweep, which asks again
  if (back()) return;
  const stays = [];
  const files = WRAPPER_FILE_KINDS.map((k) => {
    if (keepBuf && k === 'buf') return null;   // r7308 (lane card-door-in-chat): the exit tomb could not read its tail whole — the buffer IS the evidence; the age sweep takes it
    const f = path.join(BUFFERS_DIR, `${id}.${k}`);
    if (k === 'head') forgetHead(f);   // B-54e3: the store writer forgets the head at the end's own turn, before any file goes — no append still pending writes it back
    return [k, f];
  });
  for (const [k, f] of files.filter(Boolean)) {
    if (back()) break;
    await fs.promises.rm(f, { recursive: true, force: true }).catch((e) => { stays.push(`.${k} ${(e && e.code) || 'error'}`); });
  }
  if (stays.length) console.warn(`[session] ${id}: its wrapper's files could not all be removed (${stays.join(', ')}) — the age sweep takes them`);
}

/** ONE FILE AN ENDED CONVERSATION LEAVES GOES THROUGH THE STORE WRITER's REMOVAL DOOR (B-574d, 主开发 r15711: its socket's file, its live
 *  record, its attach config): never on the hub's loop, in the order asked (ONE lane, one at a time), and FINISHED AT A STOP — what is
 *  still asked then is removed inside the exit's bound. «Not there» is no error; any other answer is said by its code. A writer with no
 *  thread hands it to the process's own pool, one at a time and in the order ASKED there too (r15881 (2): two unlinks side by side could
 *  take the record before the socket's file): each waits for every one asked before it, whatever the order of the writer's ANSWERS — at the
 *  moment its thread dies the writer answers the one that thread had in its hands LAST. A stop does not finish those.
 *  → {removed, why}, never a rejection: an end waits as long as it chooses. `what` null: its caller says it */
let ownLane = Promise.resolve();   // fulfilled once every removal asked so far is answered
function removeOffLoop(file, what) {
  let asked; try { asked = Promise.resolve(require('../store-writer.js').storeWriter().removeAfter(file)); } catch (e) { asked = Promise.resolve({ removed: false, why: (e && (e.code || e.name)) || 'error' }); }
  const before = ownLane, own = () => before.then(() => fs.promises.unlink(file)).then(() => ({ removed: true, why: null }), (e) => ({ removed: false, why: e && e.code === 'ENOENT' ? 'absent' : (e && e.code) || 'error' }));
  const mine = asked.then((r) => (r.why === 'no writer thread' ? own() : r));
  ownLane = before.then(() => mine);
  return mine.then((r) => { if (what && !r.removed && r.why !== 'absent') console.warn(`[session] ${what} could not be removed (${r.why})`); return r; });
}

/** ONE FOLDER's AGED FILES, OFF THE LOOP (r15331 (3), fs.promises only): a folder of thousands of files on slow storage was one held
 *  turn of the main thread. `keeps(name)` = this name is none of the sweep's, or its owner lives. It is asked TWICE: before the file is
 *  looked at, and again AFTER that look, with nothing awaited between the answer and the removal — the main thread serves others while
 *  the disk answers, and a conversation that came back meanwhile keeps its files. The one window left is the removal's own await.
 *  A file untouched since `cutoff` that nobody keeps goes; one that cannot be looked at or removed stays for the next start.
 *  → the count removed */
async function sweepAgedFiles(dir, { cutoff, keeps = () => false, remove = (fp) => fs.promises.unlink(fp) } = {}) {
  let swept = 0, names;
  try { names = await fs.promises.readdir(dir); } catch { return 0; }
  for (const fn of names) {
    if (keeps(fn)) continue;
    const fp = path.join(dir, fn);
    try {
      const st = await fs.promises.stat(fp);
      if (st.mtimeMs > cutoff || keeps(fn)) continue;
      await remove(fp, fn); swept++;
    } catch { }
  }
  return swept;
}

/** THE AGE SWEEP OF THE WRAPPERS' FILES (2.89.1's law; moved here out of server.js's boot by ci358-reds round 2 so a
 *  leg drives the code the hub runs): <id>.buf, <id>.json, and <id>.json.<pid>.tmp / <id>.buf.<pid>.tmp — the temps a wrapper
 *  renames over its sidecar (ci358-reds item 7) and over its buffer (every chat wrapper since B-54e3), left behind when the wrapper is
 *  killed between its write and its rename.
 *  A file is unlinked only when untouched since `cutoff` AND its id is not live: a dead wrapper's files stop being
 *  written, so age is race-free by construction. → a promise of the count unlinked (off the loop: sweepAgedFiles). */
const AGED_WRAPPER_FILE = new RegExp(`^(.+)\\.(${[...WRAPPER_FILE_KINDS.map((k) => k.replace(/\./g, '\\.')), '(?:json|buf|told)\\.\\d+\\.tmp', 'told\\.ask-[\\w-]+'].join('|')})$`); // THE ONE LIST's kinds (lane human-cli r5) + the json.<pid>.tmp (and buf.<pid>.tmp, B-54e3) a wrapper killed between its sidecar temp and the rename leaves (ci358-reds item 7)
async function sweepAgedWrapperFiles(BUFFERS_DIR, { cutoff, isActive = () => false } = {}) {
  const asked = new Map();   // row B-333c: a window whose end no hub saw (the machine was restarted): its lines are kept now, whatever its age, once a sweep; its files go by theirs, and stay all of them where that failed
  let names = []; try { names = await fs.promises.readdir(BUFFERS_DIR); } catch { /* none: the sweep below says nothing either */ }
  for (const fn of names) { const id = fn.endsWith('.json') ? fn.slice(0, -5) : null; if (id && !isActive(id)) { asked.set(id, soonKept(BUFFERS_DIR, id)); await asked.get(id); } }   // (one whose disk gives no answer holds up none of the others: its files stay)
  return sweepAgedFiles(BUFFERS_DIR, {
    cutoff,
    keeps: (fn) => { const m = AGED_WRAPPER_FILE.exec(fn); return !m || isActive(m[1]); },   // recently written → possibly a live-but-unadopted session: the cutoff's half
    remove: async (f, fn) => {
      const [, id, kind] = AGED_WRAPPER_FILE.exec(fn);
      if (!asked.has(id)) asked.set(id, soonKept(BUFFERS_DIR, id));
      if ((await asked.get(id)).failed) throw Object.assign(new Error('its lines are not kept yet'), { code: 'EOWNLINES' });
      if (isActive(id)) throw Object.assign(new Error('it came back'), { code: 'EBUSY' });
      if (kind === 'head') forgetHead(f);   // B-54e3 (a head no live session keeps: nothing pending; forgotten all the same)
      return kind === 'img' ? fs.promises.rm(f, { recursive: true, force: true }) : fs.promises.unlink(f);
    },
  });
}

/** r11724 (主开发, U1's must): A CONFIRMED FACT IS BELIEVED ONLY FOR THE CLI THAT GAVE IT. `confirmed` = what a «confirmed» record stated
 *  ({id, pid, start, at}: its CLI's number and start); `side` = the wrapper's side file NOW. True only where the record names the wrapper's
 *  child now, by number AND start, both read — a record of an older CLI (a restart's, a replay's) proves nothing about the living one. PURE */
function confirmedNow(confirmed, side, id = null) {
  if (!confirmed || typeof confirmed !== 'object' || !side || typeof side !== 'object') return false;
  if (id != null && confirmed.id !== id) return false;
  const pid = Number(confirmed.pid), start = typeof confirmed.start === 'string' ? confirmed.start : '';
  // r11870 C2: NEVER TRUE OF A CLI THAT IS GONE — the side file keeps naming its child after that child's exit (cliEnd beside it)
  if (side.cliEnd && typeof side.cliEnd === 'object' && Number(side.cliEnd.pid) === pid) return false;
  return Number.isInteger(pid) && pid > 0 && !!start && Number(side.childPid) === pid && side.childStart === start;
}

module.exports = { confirmedNow, resolveWrapperFiles, resolveWrapperFilesAsync, readSidecarFacts, SIDECAR_FACTS_MS, wrapperCaps, heldWrapperCaps, capsOfMeta, primeWrapperCaps, noteAdvertVerbs, dropWrapperCaps, capsGapReads: () => capsGap.reads, CAPS_PRIME_EVERY_MS, CAPS_PRIME_BOUND_MS, notificationSteerOf, sweepAgedWrapperFiles, sweepAgedFiles, LEGACY_QUEUE_VERBS, QUEUE_EDIT_MAX_CHARS, QUEUE_OP_MAX_BYTES, WRAPPER_FILE_KINDS, AGED_WRAPPER_FILE, removeWrapperFiles, removeOffLoop };
module.exports.toldOf = toldOf;
