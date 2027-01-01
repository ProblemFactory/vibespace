#!/usr/bin/env node
// Chat wrapper — runs inside dtach, spawns claude with --output-format stream-json.
// Reads structured JSON lines from stdout, writes to buffer file.
// Survives server restarts (dtach keeps this process alive).
// Usage: node chat-wrapper.js <buffer-file> <meta-file> <command> [args...]
//
// The buffer file contains JSON lines — each line is a complete JSON object
// from claude's stream-json output. Server reads this on attach to recover
// message history. New lines are also teed to stdout (dtach PTY) so the
// server can read them in real-time via the attached PTY.
//
// REMOTE MODE (2.124.0, env VIBESPACE_REMOTE_SID set by the server for remote
// chat sessions): the child is `ssh … vibespace-remote-keeper run <sid>
// __VS_OFFSET__ -- claude …` — claude itself runs DETACHED on the host under
// the keeper (buffer file + unix-socket stdin), so an ssh drop kills only the
// pipe. This wrapper then RECONNECTS with backoff, substituting the byte
// offset it has consumed into __VS_OFFSET__ — the keeper replays exactly the
// missed bytes. Input typed while disconnected is queued and flushed after
// reconnect. The session truly ends only when the keeper's
// {"type":"_remote_exit","code":N} sentinel arrives (claude exited remotely).
//
// THE PROMPT QUEUE IS OURS (2.369.354, lane claude-wrapper-queue — the owner,
// 2026-10-25: «可以 按照你推荐来»). A user frame that arrives while a turn runs is
// HELD here (promptQueue — never written to the CLI's stdin), published as
// `queue_changed` (the strip: remove / reorder / edit), and forwarded ONE per
// turn end, in order. Stop drops what is held: per-item `queue_op_result
// {reason:'stopped'}` → ONE `queue_dropped` (the person's words go back into
// the composer, src/queue-putback.js) → the emptied `queue_changed` → THEN the
// interrupt reaches the CLI. Why: measured on 2.1.308 with a local mock API,
// the CLI RUNS a frame it queued itself right after `control_request
// interrupt` (+27 ms) — a queue the harness owns cannot be stopped by
// VibeSpace, so VibeSpace holds what it must be able to drop (the 2026-09-07
// law «Stop means stop»).
//
// …AND THE PERSON MAY HAND A MESSAGE TO THE RUNNING TURN (2.369.361, lane
// claude-steer-inject — the owner, 2026-10-27, ruling «A»: «Enter 立即送入，
// Alt+Enter 排队»). MEASURED on 2.1.308 (the R0 recording, a local mock API;
// re-measured row by row on 2.1.312 on 2026-10-27 — every row the same):
// a user frame written to the CLI's stdin while a turn runs a tool is taken
// INTO THAT TURN with the next tool result — the CLI appends «The user sent a
// new message while you were working: <text>» to the tool_result the model
// reads (two frames = two reminders, an image rides as its own block) and says
// NOTHING on stdout about it; a frame that arrives when the turn has no tool
// result left runs as a turn of its own right after the result. So a frame the
// server stamps `webui_steer` (plain Enter on a Claude conversation — the
// CLI's own default) is HANDED OVER at once: written to the CLI, never held,
// never editable again, and witnessed — `input_handover {state}`: 'handed'
// (written), 'landed' (a tool result after the write, then the model spoke —
// it rode that request), 'own-turn' (the turn ended first: the CLI runs it as
// a turn of its own, the gate waits for that turn before the next held frame);
// 'unconfirmed' (its link died and nobody can say whether it arrived: sayDoubts);
// what Stop meant for each is Stop's own record (below). An unstamped frame (Alt+Enter, every frame VibeSpace types,
// a slash command — the CLI never takes a command into a turn) is HELD exactly
// as above; `steer` / `steer-all` hand a held row over later (the ⚡).
// STOP WITH A HANDED FRAME THE CLI HAS NOT TAKEN IN: measured, the CLI RUNS it
// as a new turn +11 ms after the interrupt — and its uuid controls
// (`cancel_queued`, `cancel_async_message`) do not act outside -p. This
// wrapper answers that follow-up turn's `init` with a SECOND interrupt on the
// line (6/6 measured: no request reaches the model; the frame stays in the
// conversation as «[Request interrupted by user]» and the model reads it with
// the next message) — it stays with the turn, nothing runs after Stop, and the
// put-back record names it (`keptIds`) so the toast says so.
//
// THE DOOR NEEDS PROOF, STOP IS A WINDOW, ONE RECORD SAYS EACH FRAME'S FATE
// (acceptance r2). The hand-over trusts the CLI's STATE WORDS
// (`session_state_changed`, 2.1.257+ with CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS):
// only they tell "the turn ended and the CLI now runs what it holds" from "it
// went idle". A CLI that never says one (an older build on a host, the switch
// unset) left this process waiting for a turn it never saw — every later held
// frame stuck for the life of the wrapper. So the door is ADVERTISED ('steer' /
// 'steer-all' in the sidecar caps and every queue_changed) only from the FIRST
// state word this process reads, and a stamped frame that arrives before it is
// held like any other (the real CLI says 'running' before its first init, so a
// session proves itself the moment its first turn starts). Stop opens a WINDOW
// that lasts until the CLI settles (its 'idle' after the interrupted result; the
// result itself on a CLI without state words): a frame that arrives inside it is
// HELD as a plain queued send and runs when the window closes, in order — never
// handed to a turn being stopped (measured: a frame 15–22 ms after Stop became a
// SECOND follow-up turn, answered) — and EVERY turn the CLI starts inside it for
// frames it held at Stop is interrupted on its init line IN THE SAME TICK (the
// CLI's request leaves ~12 ms after that line, a second interrupt is acked in
// 8–14 ms: 25 ms late was answered; on 2.1.312 the request leaves 12–17 ms
// after the init, the second interrupt ends it in 10–19 ms and no guarded
// follow-up sent one). The window CLOSES ON THE CLI'S WORDS (acceptance r4):
// the CLI runs its UserPromptSubmit hook between the interrupted result and
// the follow-up's init — the product's own hook waits on the hub up to 3 s, so
// r2's 2 s clock answered a turn after Stop — and it says the hook's phase
// (the adapter's CLAUDE_CODE_EMIT_USER_PROMPT_SUBMIT_HOOK_EVENTS): no clock
// counts while a hook runs, and a clock is only the BACKSTOP for «neither
// word comes» — 30 s where the CLI owes a turn, 2 s where it owes nothing —
// with one log line saying which. Never an interrupt inside the hook: that
// drops the frame the CLI held from the conversation (measured). Stop's ONE
// `queue_dropped` says what happened to EACH frame: `items` (held here — back in
// the box), `keptIds` (handed — a frame riding a tool result the model has
// not answered yet too, r4 — still held by the CLI: they stay in the
// conversation as «[Request interrupted by user]»), `landedIds` (the model had
// read them already); a frame whose OWN turn Stop ended is a stopped turn, in
// none of them.

const fs = require('fs');
const path = require('path');
// B-15ac (lane lg-store-writes): the ONE close of a written file — src/fd-close.js, required at the start as kept-copies.js is (the
// build this wrapper shipped with); a tree without it: the SAME words inline (test-fd-close-census ⑤ pins the two spellings equal)
let FC = null; try { FC = require(path.join(__dirname, '..', '..', 'src', 'fd-close.js')); } catch { FC = null; }
const closeWritten = FC ? FC.closeWritten : (fd, where, say) => { if (fd === null || fd === undefined) return null; try { fs.closeSync(fd); } catch (e) { try { say(`${where}: the file could not be closed (${(e && e.code) || 'error'}) — what was written may not be on disk`); } catch { } } return null; };
const renameSynced = FC && FC.renameSynced ? FC.renameSynced : (tmp, final, bytes, { mode, where, say, sync = true } = {}) => { const b = Buffer.isBuffer(bytes) ? bytes : Buffer.from(String(bytes)); let fd = fs.openSync(tmp, 'w', mode === undefined ? 0o666 : mode), failed = null; try { for (let o = 0; o < b.length;) { const n = fs.writeSync(fd, b, o, b.length - o); if (!(n > 0)) throw Object.assign(new Error('a short write'), { code: 'ESHORT' }); o += n; } if (sync) { try { fs.fsyncSync(fd); } catch (e) { if (!['EINVAL', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].includes(e && e.code)) throw e; try { if (typeof say === 'function') say(`${where}: its file system does not do a sync (${e.code}) — its new bytes took their name unsynced`); } catch { } } } } catch (e) { failed = e; } try { fs.closeSync(fd); } catch (e) { if (!failed) failed = e; } fd = null; if (failed) { try { fs.unlinkSync(tmp); } catch { } throw failed; } try { fs.renameSync(tmp, final); } catch (e) { try { fs.unlinkSync(tmp); } catch { } throw e; } };   // B-bcb8 unit B: src/fd-close.js renameSynced, the same words inline (test-fd-close-census ⑥)
const { spawn } = require('child_process');
const os = require('os');
const { randomUUID } = require('crypto');

const logFile = path.join(path.dirname(process.argv[2] || '/tmp/chat-wrapper'), 'chat-wrapper.log');
// Rotate at 5MB (shared by all sessions' wrappers, grew without bound)
function log(msg) {
  try {
    try { if (fs.statSync(logFile).size > 5242880) fs.renameSync(logFile, logFile + '.old'); } catch {}
    fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${msg}\n`);
  } catch {}
}

const bufferFile = process.argv[2];
const metaFile = process.argv[3];
const cmd = process.argv[4];
const args = process.argv.slice(5);

const REMOTE_SID = process.env.VIBESPACE_REMOTE_SID || '';
// The DIAL/agentd-attach bridge honors the SAME contract as the keeper (raw
// bytes + __VS_OFFSET__ + _remote_exit sentinel), but its sessions don't
// always carry VIBESPACE_REMOTE_SID. A LITERAL __VS_OFFSET__ reaching the
// attach child is ALWAYS a bug (offset=NaN → zero data relayed → blank chat,
// real owner report). Enable the offset machinery whenever the placeholder
// is present, not only for REMOTE_SID.
const OFFSET_MODE = !!REMOTE_SID || process.argv.slice(5).some(a => a.includes('__VS_OFFSET__'));
let remoteOffset = 0;        // bytes of the REMOTE buffer consumed (byte-exact)
let lastChildError = null;   // last stderr line / spawn error of the transport child (UI tooltip)
let remoteExited = null;     // set when the keeper's _remote_exit sentinel arrives
let remoteExitSignal = null; // the sentinel's `signal` (B-3052 r2): the CLI's signal death ON THE HOST
let remoteMayRun = null;     // B-0bd4 U2: {pid, why} from the keeper's _remote_mayrun mark — the CLI MAY still run on the host
let reconnectAttempts = 0;
let reconnectTimer = null;
const inputQueue = [];       // stdin lines that arrived while the pipe was down

log(`Starting: cmd=${cmd} args=${JSON.stringify(args.slice(0, 5))}... cwd=${process.cwd()}${REMOTE_SID ? ` remoteSid=${REMOTE_SID}` : ''}`);

if (!bufferFile || !cmd) {
  log('Missing arguments');
  process.exit(1);
}

// What a person typed behind the program's own separator (a bare `--`) is text for it, and so would be every flag behind that (row B-4b24). Only where this line is Claude Code's own: a remote one is the transport's
// (`ssh … -- <script>`), its `--` belongs to that, and a flag of ours in front of it would be read by ssh; the program's flags ride inside the script
const typedText = OFFSET_MODE ? [] : args.splice(require(path.join(__dirname, '..', '..', 'src', 'harnesses', 'claude-transport.js')).flagsEnd(args));
// Ensure stream-json flags are in args — the claude harness's ONE spelling
// (src/harnesses/claude-transport.js; the remote spawn reads the same list via
// the adapter's chatTransportArgs())
for (const fl of require(path.join(__dirname, '..', '..', 'src', 'harnesses', 'claude-transport.js')).CHAT_TRANSPORT_ARGS) {
  if (!args.includes(fl[0])) args.push(...fl);
}
args.push(...typedText);

// Write initial metadata
try { fs.mkdirSync(path.dirname(metaFile), { recursive: true }); } catch {}
// caps: protocol features THIS wrapper process understands — the server must
// gate new stdin protocols on them (2.361.1, the c1206711 lost-image incident:
// a 2.360.0 server sent _frame_file pointers to a pre-2.360.0 wrapper, which
// forwarded them verbatim to claude = message silently dropped). Wrappers are
// LONG-LIVED: sessions spawned before an update run old code forever.
// inputQueue / queueVerbs / queueResync (2.369.354): THIS process owns the
// mid-turn queue (see the head of this file) — it publishes `queue_changed`,
// serves `queue-op` (splices on a local array: remove / reorder / edit, and
// since 2.369.361 steer / steer-all = hand a held row to the running turn) and
// `queue-resync` (state the queue again, out loud — a rebuilt server's
// `queue: []` is a guess). 'steer' in the list IS the hand-over door's advert
// (lane claude-steer-inject): a process that names it also honours a frame's
// `webui_steer` stamp; a .354 process names no steer and holds every frame, so
// the composer draws «Enter queues» alone there. The server gates every queue frame on THIS advert
// (wrapperCaps), never on the harness row alone: a claude session spawned
// before 2.369.354 runs an older wrapper that would forward a `queue-op` line
// to the CLI verbatim. The advert starts as the .354 three and gains the steer
// pair at the CLI's first state word (proveState — the head of this file says
// why): until then this process holds every frame, exactly like a .354 one.
const CLAUDE_QUEUE_VERBS = ['remove', 'steer', 'steer-all', 'reorder', 'edit'];
const CLAUDE_HOLD_VERBS = ['remove', 'reorder', 'edit'];
// receipts (lane human-cli r2/r3): this wrapper acks a frame BY ITS ID, writes that ack into its RECEIPTS file when the frame
// asks (`webui_receipt` — the person's CLI never stays attached; never the replay buffer) and refuses a TORN line with `_stdin_nack`
const meta = { pid: process.pid, startedAt: Date.now(), mode: 'chat', tasks: {}, todos: [], caps: { frameFile: true, inputQueue: true, queueVerbs: CLAUDE_HOLD_VERBS, queueResync: true }, queue: [] };
meta.caps.receipts = true;   // lane human-cli: the receipts road (an ack by id, a torn line's nack — <id>.receipts beside the buffer)
meta.caps.undeliveredActs = 1;   // B-5a4d root unit 3 (r4664): this process ends a «not delivered» record by the person's Send again (resent) or Dismiss (dismissed)
// THE SAID JOURNAL (row B-cd4b, the wrapper's hold — 主开发 r1132; src/said-journal.js says the law): every line this wrapper SAYS is
// APPENDED to the file before it is said (one write per input), between the timer's whole rewrites — a hub that restarts, or a kill
// of this process, never beats it. A tree without the module keeps the timer alone, and adverts no fence. Set BEFORE the boot write of the sidecar (below): its caps say the fence from the first write.
let SJ = null; try { SJ = require(path.join(__dirname, '..', '..', 'src', 'said-journal.js')); } catch { SJ = null; }
const JOURNAL = SJ ? SJ.create({ file: bufferFile, rewrite: () => persistNow(), say: log }) : null;
if (JOURNAL) meta.caps.fence = SJ.FENCE_VERSION;   // a restoring hub asks this wrapper's fence (session-stdout's gate)
// THE REPLY LETTER BY LETTER (row B-f955, unit two, 主开发 r18932 / r18936; src/claude-letters.js says the law): a chat whose start asked for them (the hub's
// argument) has the program say each piece of its text too. They end here: joined, and said to the hub as a line of our own that is in no file and in no ring
let CL = null; try { CL = require(path.join(__dirname, '..', '..', 'src', 'claude-letters.js')); } catch { CL = null; }
const LETTERS = CL && SJ && SJ.createPieces ? CL.createReader({ pieces: SJ.createPieces({ write: (rec) => { landWithLetters(rec.id); tell(rec); }, alone: true }), tell: (rec) => tell(rec) }) : null;
// ON HOLD (src/program-hold.js says the laws): what this program begins by itself waits. The hub goes by the advert: a wrapper without it is never sent the frame. The word a wrapper is started with is ours alone, the program gets none of it
let PH = null; try { PH = require(path.join(__dirname, '..', '..', 'src', 'program-hold.js')); } catch { PH = null; }
if (PH) meta.caps.hold = PH.HOLD_VERSION;
const HOLD_AT_START = PH ? PH.holdOf(process.env.VIBESPACE_HOLD || '') : null;
delete process.env.VIBESPACE_HOLD;
// THE CONVERSATION'S FACTS, KEPT WHERE THEY ARE BORN (lane conversation-facts, majordomo piece 2 — 主开发's ruling, road A):
// this process reads every record from the CLI's first line and outlives every hub restart, so it keeps what a restarted hub
// cannot read back — OBSERVATIONS only (it never updates; the hub judges them at read time): whether it saw the CLI's first
// line, the CLI's version as stated (or that it stated none), the last background set SEEN, the names of the tools used, the
// wakeup mark the records state, the last record's time (src/conversation-facts.js factsStep: memory only, per record). They
// ride the sidecar writes this file
// already makes: a CHANGE of the set or the mark through scheduleMeta (the debounced write task_started takes), the record
// time with whatever write comes next — or, when nothing wrote for a minute, ONE write then (never a write per record).
// A failed write is persistMeta's (caught, logged at boot only): it never stops this process. `caps.facts` = the shape
// version: the hub reads a sidecar without it as a wrapper older than this record (unknown, never guessed).
const FACTS_FLUSH_MS = 60 * 1000;
let CF = null;
try { CF = require(path.join(__dirname, '..', '..', 'src', 'conversation-facts.js')); meta.facts = CF.factsFresh(); meta.caps.facts = CF.FACTS_VERSION; } catch { CF = null; }
// ITS OWN BIRTH beside its pid (B-03af — the record its child gets at spawn, B-5ee1, for itself): startToken's form (the
// kernel's start ticks) + the boot id. A restarted hub proves it adopts THIS process in one clock (proc-identity tokenVerdict),
// never through a wall clock. The ONE require of proc-identity here (EAGER: the module this build shipped); a failed read
// leaves a birth-less record, which the hub judges as an older wrapper's. On a machine with no procfs no birth is taken (its
// token would be a `ps` here, and one the hub's boot never reads by a program — round w57qbqw4n).
let PI = null;
try { PI = require(path.join(__dirname, '..', '..', 'src', 'proc-identity.js')); if (PI.hasProc()) { meta.pidStart = PI.startToken(process.pid); meta.pidBoot = PI.bootToken(); } } catch { delete meta.pidStart; delete meta.pidBoot; }   // no procfs (macOS): no birth taken — the hub could not prove it without a program
// B-60a0 U3 (主开发 r13948 / r13950): A PEER's MESSAGE THAT JUMPS THE QUEUE — the restart's list (the ONE builder, beside the adapter's
// fork flags: src/harnesses/claude-transport.js claudeRestartArgs) and the one kill road (src/jump-kill.js), required at the start.
// The advert (caps.jumpLevels) names only what THIS process serves: «now» with the kill road's module (its agent line is spelled there),
// «kill» with the restart's builder too; a REMOTE session's CLI runs on its device — no level here, and none rides that road: the hub's door refuses it (r14768).
let RA = null, RCWD = null, RML = null, RSM = null; try { ({ claudeRestartArgs: RA, claudeRestartCwd: RCWD, claudeModeLost: RML, claudeSpawnMode: RSM } = require(path.join(__dirname, '..', '..', 'src', 'harnesses', 'claude-transport.js'))); } catch { RA = null; RCWD = null; RML = null; RSM = null; }   // r13973 J1: the restart's list AND its folder; r13983 N7: what of the mode did not come back
let JK = null; try { JK = require(path.join(__dirname, '..', '..', 'src', 'jump-kill.js')); } catch { JK = null; }
const JUMP_SERVED = OFFSET_MODE || REMOTE_SID || !JK || typeof JK.jumpHead !== 'function' ? [] : (typeof RA === 'function' && typeof RCWD === 'function' && typeof JK.killWithDescendants === 'function' ? ['now', 'kill'] : ['now']);
if (JUMP_SERVED.length) meta.caps.jumpLevels = JUMP_SERVED;
// …BUT «NOW» REACHES A CLAUDE ON ANOTHER MACHINE (r18712; JUMP OVER A LINK, below). It is served, and said in the advert, once two facts are here: the attach that stands is the
// device agent's own (never the ssh keeper's), and that program has named a message it took (initNames: 2.1.307 and later), for its word is the only proof that the message arrived
const JUMP_THERE = OFFSET_MODE && !!JK && typeof JK.jumpHead === 'function', AGENT_STANDS = /^\[agentd-attach\] attached\b/m;
let byAgent = false;
const jumpLevels = () => (!JUMP_THERE ? JUMP_SERVED : byAgent && initNamesSeen ? ['now'] : []);
let factsFlush = null;
function noteFacts(msg) {
  if (!CF || !meta.facts) return;
  let changed = false;
  try { changed = CF.factsStep(meta.facts, msg, Date.now()); } catch { return; }
  if (changed) { scheduleMeta(); return; }
  if (!factsFlush) { factsFlush = setTimeout(() => { factsFlush = null; if (!metaTimer) persistMeta(); }, FACTS_FLUSH_MS); factsFlush.unref?.(); }
}
let metaTimer = null, metaText = '';   // metaText: the side file as this process wrote it last

// replaced, never rewritten in place (ci358-reds item 7): a hub read between writeFileSync's truncate and its bytes saw an
// EMPTY sidecar (wrapperCaps 'no-sidecar') — the temp file is renamed over it, a reader sees the old record or the new
function persistMeta() {
  metaTimer = null;
  const text = JSON.stringify(meta); if (text === metaText) return null;   // nothing in it changed: nothing written, nothing synced (row B-f955)
  const tmp = `${metaFile}.${process.pid}.tmp`;
  try { renameSynced(tmp, metaFile, text, { where: 'the session meta sidecar', say: log }); metaText = text; return null; } catch (e) { try { fs.unlinkSync(tmp); } catch {} return e; }   // B-bcb8 unit B: synced before its name
}

function scheduleMeta() {
  if (!metaTimer) metaTimer = setTimeout(persistMeta, 500);
}

{ const e = persistMeta(); if (e) log(`meta write failed: ${e.message}`); } // the boot write is replaced too (ci358-reds round 2)

// Ensure buffer directory exists and start with empty buffer
try { fs.mkdirSync(path.dirname(bufferFile), { recursive: true }); } catch {}

// Buffer: stores complete JSON lines for history recovery
let buffer = '';
const MAX_BUFFER = 500000; // 500KB — JSON lines are larger than raw PTY
let writeTimer = null, ringEdited = false;   // ringEdited: a line of the ring was changed in its place, so the file is not the ring's lines any more (replaceCopyLine)
let lineBufB = Buffer.alloc(0); // accumulator for partial lines (Buffer — byte-exact offsets)

// A HANDED FRAME's RECORD, KEYED BY ITS CONVERSATION (row B-5a4d, its root — 主开发 r2852; the roads page; r3160's unit 1 and r3200's
// unit 2). A wrapper that dies mid-turn wrote no settle for a frame it had HANDED to the CLI; every road to a next wrapper mints a new hub
// id and the exit teardown removes this id's files, so nothing of the frame was left to draw. Each handed frame has ONE RECORD in
// `<buffers>/handed/<conversation id>.json` (0600 — a person's words, as the buffer; never a wrapper file kind), named by the id the CLI
// resumes by (`--resume`, then the CLI's own `session_id` at its init — the record moves with it; before any id is known, the hub's own
// id names it until the announcement). A FORK (`--fork-session`) is a new conversation: it starts under the hub's id and takes NO record
// of its parent (no merge at its announcement). The record: its copy RESOLVED at the hand-over (long text inline — the kept files go with
// this wrapper's folder at the exit; a PICTURE by the name of its file, THE PICTURES OF THE RECORDS below), THE IDENTITY OF THE CLI IT
// WAS HANDED TO (pid, birth, boot), its state (handed · landed · own-turn · kept · undelivered; an unknown word reads as handed), when.
// record() writes every hand-over verdict into it (noteHandWord). EACH WRITE READS THE FILE, MERGES BY THE RECORD's OWN ID WITH STATES
// THAT ONLY MOVE FORWARD, bounds it by count AND by bytes (the file never passes its own read bound), renames a temp into place; this
// wrapper's records in memory are trimmed to what was written (no lock file). THE RESIDUAL: two writers inside one read–rename window
// can drop each other's newest change until the next write of the one that lost it — or for good if it dies first.
//   AT ITS CLI's EXIT (settleOnExit) it settles what it handed to THAT child (pid AND birth) — that exit is the proof of «gone».
//   AT ITS START (settleLeftRecords, unit 2) it judges what a killed wrapper left handed: each record by ITS OWN recorded CLI, BEFORE the
//   transcript's stat — alive ⇒ left (it could still take it), no identity ⇒ unknown (left, said), known gone ⇒ judged by the transcript.
// Both settles read the transcript's tail ONCE (4 MB; a 2 s bound from before the stat): found by the CLI's own fields ⇒ landed /
// own-turn; proven absent ⇒ undelivered; else left, said. The hub's history read draws them (src/handed-records.js).
const HANDED_DIR = bufferFile ? path.join(path.dirname(String(bufferFile)), 'handed') : null;
const HUB_ID = bufferFile ? path.basename(String(bufferFile)).replace(/\.buf$/, '') : '';
const HANDED_MAX = 50;                   // records a conversation keeps: the oldest FINISHED go first; an unfinished one only with a journal line
const HANDED_FILE_MAX = 8 * 1024 * 1024; // its file's bound — the read refuses past it, so every WRITE keeps under it (by bytes, said)
const RECORD_COPY_MAX = 2 * 1024 * 1024; // one record's resolved copy: past it a picture that got no second name stays out (the words kept), said
const PICTURE_YOUNG_MS = 60000;          // a picture given its name beside the records within this long stays, whatever they say: the record that will name it may be on its way
const DEAD_TAIL_MAX = 4 * 1024 * 1024;   // the transcript's tail read
const LAST_WORDS_MS = 1500;              // how long its last words are waited for, where a helper of it holds its output: then the file is asked without them
const DEAD_READ_MS = 2000;               // that read's bound, from before its stat: past it nothing is settled, said once
const RANK = { handed: 0, unconfirmed: 0.5, named: 0.7, undelivered: 1, landed: 2, 'own-turn': 2, kept: 2, resent: 2, dismissed: 2 };   // `unconfirmed`: sayDoubts; `named`: …and that program has named it since: open as a handed one. r3282: what the CLI or the person said (landed / own-turn / kept) beats a proven absence
const FINISHED = new Set(['landed', 'own-turn', 'kept', 'resent', 'dismissed']);   // unit 3: the person's two acts end a record too
const IS_FORK = args.slice(0, args.length - typedText.length).includes('--fork-session');   // a requested fork: a new conversation — it takes none of its parent's records
let convId = IS_FORK ? null : (argSettings(args, '--resume')[0] || null);   // the conversation's id (the CLI's); the CLI's init may move it
let convSaid = false;                    // has the CLI that runs named its conversation: the first name moves the records, a later one leaves them (leaveRecords)
let idSaid = null;                       // …and the id its lines bore before it did (its state word and `command_lifecycle`, which come before its first turn): the hub goes by that one, and so does this wrapper where the program ends there (settleOnExit)
let HR = new Map();                      // THIS wrapper's records: msgId → { msgId, cliUuid, copy, cli: {pid, start, boot} | null, state, at, settledAt, via }
const hrSaid = new Set();
let FG = null; try { FG = require(path.join(__dirname, '..', '..', 'src', 'fixture-guard.js')); } catch { FG = null; }
const projectDirOf = (cwd) => (FG && FG.encodeCwd ? FG.encodeCwd(cwd) : String(cwd || '').replace(/[/._]/g, '-'));   // the tree's ONE rule (session-store cwdToProjectDir, restated in fixture-guard)
const safeName = (id) => String(id || '').replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 160);
const recordsFileOf = (name) => (HANDED_DIR && name ? path.join(HANDED_DIR, safeName(name) + '.json') : null);
const recordsName = () => convId || (HUB_ID ? 'hub-' + HUB_ID : '');
const sayOnce = (key, words) => { if (hrSaid.has(key)) return; hrSaid.add(key); log(`handed records: ${words}`); };
const knownState = (st) => Object.prototype.hasOwnProperty.call(RANK, st);
/** The records' file → { kind: 'none' | 'ok' | 'refused' | 'torn', map } — the four replies of its read (a failed read is never «none»). */
function readRecordsFile(file) {
  let size = 0;
  try { size = fs.statSync(file).size; } catch (e) { return e && e.code === 'ENOENT' ? { kind: 'none', map: new Map() } : { kind: 'refused', map: new Map(), why: (e && e.code) || 'read' }; }
  if (size > HANDED_FILE_MAX) return { kind: 'refused', map: new Map(), why: `${size} bytes, past ${HANDED_FILE_MAX}` };
  let text = '';
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return { kind: 'refused', map: new Map(), why: (e && e.code) || 'read' }; }
  let j = null; try { j = JSON.parse(text); } catch { j = null; }
  if (!j || typeof j !== 'object' || !Array.isArray(j.frames)) return { kind: 'torn', map: new Map() };
  const m = new Map();
  for (const r of j.frames) {
    if (!r || typeof r.msgId !== 'string' || !r.msgId) continue;
    if (!knownState(r.state)) sayOnce('state:' + r.state, `a record in ${path.basename(file)} says «${String(r.state).slice(0, 40)}», a word this build does not know — read as handed`);
    m.set(r.msgId, r);
  }
  return { kind: 'ok', map: m };
}
const rankOf = (r) => (r && knownState(r.state) ? RANK[r.state] : 0);   // an unknown word: handed
/** THE MERGE: by the record's own id; a state only moves forward (the higher rank wins; an equal one keeps what is there, but for a record that is still
 *  open and was changed since by the wrapper that carries it: `rev`, counted up by an edit of its words and by a clear it crossed; that one takes the place
 *  of an end by a clear too: the program came back to this conversation, and the message with it). */
const laterWord = (r, was) => (rankOf(r) === rankOf(was) || (was.state === 'dismissed' && was.via === 'clear')) && !FINISHED.has(r.state) && (Number(r.rev) || 0) > (Number(was.rev) || 0);
function mergeRecords(into, from) { for (const [id, r] of from) { const was = into.get(id); if (!was || rankOf(r) > rankOf(was) || laterWord(r, was)) into.set(id, r); } return into; }
/** WHERE A RECORD STANDS, kept beside it (a record is made anew at many places, and this is none of its words): msgId → { home: the conversation whose file
 *  has it, none = the one that runs · open: the other files it still stands open in · crossed, rev: written with it · here: it was handed to the program
 *  behind the clear, so this conversation's transcript can prove its fate · leave: only its last write is left }.
 *  Empty where nothing was cleared and nothing edited (row B-3a40, leaveRecords). */
const PLACES = new Map();
const placeOf = (id) => PLACES.get(id) || {}, setPlace = (id, more) => PLACES.set(id, { ...placeOf(id), ...more });
const homeOf = (id) => placeOf(id).home || recordsName(), openOf = (id) => (placeOf(id).open || []).filter((n) => n !== homeOf(id)), revOf = (id) => placeOf(id).rev || Number((HR.get(id) || {}).rev) || 0;
const asWritten = (r) => { const p = placeOf(r.msgId); return p.rev ? { ...r, crossed: p.crossed === true, rev: p.rev } : r; };
/** the program gets that message NOW: the conversation it is in tells what becomes of it, whatever was cleared before */
const reachesHere = (id) => { if (PLACES.has(id)) setPlace(id, { here: true, crossed: !!placeOf(id).home, rev: revOf(id) + 1 }); };
/** What this wrapper has for ONE file: the records that stand with that conversation, and those that still stand open in it, `crossed` whatever came since
 *  (`ended`: the ones that end there now) → has it taken them; null: there are none. */
function writeOne(name, ended = new Set()) {
  const mine = new Map();
  for (const [id, r] of HR) {
    if (homeOf(id) === name) mine.set(id, asWritten(r));
    else if (openOf(id).includes(name)) mine.set(id, ended.has(id) ? { ...asWritten(r), state: 'dismissed', settledAt: Date.now(), via: 'clear' } : { ...asWritten(r), crossed: true });
  }
  return mine.size ? writeFileOf(name, mine) : null;
}
/** Write this wrapper's records, each into the file of the conversation it stands with → has the running one's file taken them. FIRST the files a record still
 *  stands open in, and they say `crossed` of it; then its own; and it ends in the others only behind that. So a wrapper killed anywhere between them leaves no
 *  file that takes its own transcript's silence for a proof («Not confirmed» in each, never «Not delivered»). `told`: [the file a clear has just written, has
 *  it taken it] (leaveRecords): not written once more, unless it took nothing. */
function writeRecords(told = null) {
  if (!HR.size) return false;
  const now = recordsName(), ids = [...HR.keys()], wrote = new Map(told ? [told] : []);
  for (const name of new Set([...ids.flatMap(openOf), now, ...ids.map(homeOf)])) { const took = wrote.get(name) || writeOne(name); if (took !== null) wrote.set(name, took); }
  const over = new Set(ids.filter((id) => wrote.get(homeOf(id)) && openOf(id).length));
  for (const name of new Set([...over].flatMap(openOf))) if (writeOne(name, over)) for (const id of over) setPlace(id, { open: openOf(id).filter((n) => n !== name) });
  for (const id of PLACES.keys()) {
    const p = placeOf(id), r = HR.get(id);
    if (r && !(p.home && wrote.get(p.home) && !openOf(id).length && (p.leave || FINISHED.has(r.state)))) continue;
    HR.delete(id); PLACES.delete(id);   // the one that was left has its last word
  }
  return wrote.has(now) ? wrote.get(now) : ![...wrote.values()].includes(false);
}
/** …into one conversation's file: read it, merge (forward only), bound by count and by bytes, temp + rename. */
function writeFileOf(name, mine) {
  const file = recordsFileOf(name);
  if (!file) return false;
  try { fs.mkdirSync(HANDED_DIR, { recursive: true, mode: 0o700 }); } catch { }
  holdPictures(picturesDirOf(name), KEPT_DIR, mine.values());
  const got = readRecordsFile(file);
  if (got.kind === 'refused') { sayOnce('refused:' + file, `${path.basename(file)} could not be read (${got.why}) — nothing is written over it`); return false; }
  if (got.kind === 'torn') {
    try { fs.copyFileSync(file, file + '-torn', fs.constants.COPYFILE_EXCL); sayOnce('torn:' + file, `${path.basename(file)} was torn — kept aside as ${path.basename(file)}-torn; a new file starts`); }
    catch (e) { sayOnce('torn:' + file, `${path.basename(file)} is torn and ${e && e.code === 'EEXIST' ? 'a torn copy is already kept aside' : 'could not be kept aside'} — nothing is written over it`); return false; }
  }
  const all = mergeRecords(new Map(got.kind === 'ok' ? got.map : []), mine), own = (id) => mine.has(id) && homeOf(id) === name;
  // r3330: a record whose words ALONE pass the file's bound loses its words FIRST (its head stays: id, state, times, its CLI); the
  // others are dropped below only if the file is still over the bound — never a small frame dropped to make room for one huge one
  for (const r of [...all.values()]) {
    if (!r.copy || Buffer.byteLength(JSON.stringify({ v: 1, conv: name, frames: [r] })) <= HANDED_FILE_MAX) continue;
    const head = { ...r, copy: null, copyGone: `past the file's bound (${HANDED_FILE_MAX} bytes)` };
    all.set(r.msgId, head); if (own(r.msgId)) HR.set(r.msgId, head);
    log(`handed records: ${r.msgId}: one record alone passes ${HANDED_FILE_MAX} bytes — its words are not kept, its head is (nothing of it is drawn: the journal is where it is said)`);
  }
  const dropped = [], out = [];
  const order = () => [...all.values()].sort((x, y) => (x.settledAt || x.at || 0) - (y.settledAt || y.at || 0));
  const drop = () => { const list = order(); const victim = list.find((r) => FINISHED.has(r.state)) || list[0]; all.delete(victim.msgId); out.push(victim); if (!FINISHED.has(victim.state)) dropped.push(`${victim.msgId} (${victim.state})`); };
  while (all.size > HANDED_MAX) drop();
  let text = JSON.stringify({ v: 1, conv: name, frames: [...all.values()] });
  while (Buffer.byteLength(text) > HANDED_FILE_MAX && all.size > 1) { drop(); text = JSON.stringify({ v: 1, conv: name, frames: [...all.values()] }); }
  if (dropped.length) log(`handed records: past ${HANDED_MAX} records or ${HANDED_FILE_MAX} bytes — ${dropped.length} record(s) not finished left ${path.basename(file)}: ${dropped.join(', ')}`);
  if (Buffer.byteLength(text) > HANDED_FILE_MAX) { sayOnce('big:' + file, `one record alone passes ${HANDED_FILE_MAX} bytes — not written`); return false; }
  const tmp = `${file}.${process.pid}.tmp`;
  try { renameSynced(tmp, file, text, { mode: 0o600, where: 'the handed records', say: log }); }   // B-bcb8 unit B: synced before its name
  catch (e) { try { fs.unlinkSync(tmp); } catch { } sayOnce('write:' + file, `write of ${path.basename(file)} failed (${(e && e.code) || (e && e.message)})`); return false; }
  for (const id of mine.keys()) if (!all.has(id) && own(id)) HR.delete(id);   // this wrapper's memory: what was written, never more
  sweepPictures(file, picturesDirOf(name), [...all.values()], out);
  return true;
}
/** THE PICTURES OF THE RECORDS (row B-3a40, 主开发 r18376). A person's photo is often larger than a record may be, and this run's kept files go with
 *  its folder at the exit: the card then said «Picture no longer kept» while the bytes had lain there. So THE RECORD NAMES THE FILE, and in the step that
 *  writes the record the file gets a SECOND NAME beside it, `<buffers>/handed/<conversation>.img/<sha>.<ext>`: a hard link (no byte is written; one
 *  sync, as the record has), a copy where the folder takes no link. The name is given BEFORE the record is written, and the record names only what lies
 *  there, at its length; a picture that got neither is kept as before (inline up to RECORD_COPY_MAX, else its words alone, said).
 *  WHO TAKES IT AWAY. The write that finishes a record, for what that very write still says: a picture a finished record names and no unfinished one goes.
 *  Never by a list from before, never for being named by nobody (another wrapper of this conversation may be about to write that record: the hub's sweep
 *  takes those, src/server/handed-sweep.js), and never while it is young (PICTURE_YOUNG_MS: looked at again then). At most KC.CAP_BYTES a conversation,
 *  the oldest first. Read by the hub alone, by this name and length (src/handed-records.js). */
const picturesDirOf = (name) => (HANDED_DIR && name ? KC.keptDirOf(HANDED_DIR, safeName(name)) : null);
const refsOf = (r) => { if (!r || typeof r.copy !== 'string' || !r.copy.includes('"type":"kept"')) return []; try { return JSON.parse(r.copy).message.content.map((b) => (b && b.type === 'image' ? KC.refOfBlock(b) : null)).filter((x) => KC.refOk(x)); } catch { return []; } };
const liesThere = (dir, ref) => { try { const st = fs.lstatSync(path.join(dir, KC.nameOf(ref))); return st.isFile() && st.size === ref.bytes; } catch { return false; } };
/** the file of `ref` in `from` gets its name in `dir` too → does it lie there now, whole (no: `unnamedWhy` says why) */
let unnamedWhy = '';
function nameBeside(ref, from, dir) {
  unnamedWhy = 'it did not stay there';
  const name = KC.nameOf(ref), to = path.join(dir, name), src = path.join(from, name);
  try {
    if (!liesThere(dir, ref)) {
      if (!liesThere(from, ref)) { unnamedWhy = 'its kept file could not be found whole'; return false; }
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      try { fs.unlinkSync(to); } catch { }   // another length under this name: none of ours
      try { fs.linkSync(src, to); syncPicture(to); }
      catch (e) {
        if (!(e && e.code === 'EEXIST')) {   // (there already: another wrapper gave the same name)
          try { fs.unlinkSync(to); } catch { }   // a link whose bytes could not be synced is no second name
          renameSynced(`${to}.${process.pid}.tmp`, to, fs.readFileSync(src), { mode: 0o600, where: 'a picture of the handed records', say: log });
        }
      }
    }
    const now = new Date(); fs.utimesSync(to, now, now);   // young from here on, for every wrapper's sweep
  } catch (e) { unnamedWhy = (e && e.code) || 'an error with no code'; sayOnce('picture:' + ((e && e.code) || 'error'), `a picture got no name beside the records (${(e && e.code) || (e && e.message)})`); }
  return liesThere(dir, ref);
}
/** its bytes on the disk before a record names it (B-bcb8 unit B's law, for a file that is written already); a sync that FAILS is no second name */
function syncPicture(file) {
  const fd = fs.openSync(file, 'r');
  try { fs.fsyncSync(fd); } catch (e) { if (!(FC && FC.syncUnsupportedLands(e, 'a picture of the handed records', log))) throw e; } finally { closeWritten(fd, 'a picture of the handed records', log); }
}
/** before a write: what this wrapper's own unfinished records name lies in their folder (the conversation's id moved; another writer lost it) — but one that
 *  went for the folder's bound → is there none that got no name there */
const evictedPictures = new Set();
function holdPictures(dir, from, recs = HR.values()) { let all = true; if (dir && from) for (const r of recs) if (!FINISHED.has(r.state)) for (const ref of refsOf(r)) if (!liesThere(dir, ref) && !evictedPictures.has(KC.nameOf(ref)) && !nameBeside(ref, from, dir)) all = false; return all; }
const lookAgain = new Set();
function sweepPictures(file, dir, frames, out = []) {
  const over = new Set(), keep = new Set(); let young = false;
  for (const r of [...frames, ...[...HR.values()].filter((x) => picturesDirOf(homeOf(x.msgId)) === dir)]) for (const ref of refsOf(r)) (FINISHED.has(r.state) ? over : keep).add(KC.nameOf(ref));
  for (const r of out) for (const ref of refsOf(r)) over.add(KC.nameOf(ref));
  for (const n of over) {
    if (keep.has(n)) continue;
    try { if (Date.now() - fs.lstatSync(path.join(dir, n)).mtimeMs < PICTURE_YOUNG_MS) young = true; else fs.unlinkSync(path.join(dir, n)); } catch { }
  }
  if (!young || lookAgain.has(file)) return;
  lookAgain.add(file);   // once more when it is no longer young, by what the file says THEN
  const t = setTimeout(() => { lookAgain.delete(file); const got = readRecordsFile(file); if (got.kind === 'ok') sweepPictures(file, dir, [...got.map.values()]); }, PICTURE_YOUNG_MS + 1000);
  if (t.unref) t.unref();
}
/** THE ID MOVES (r3160 (a)(1)): the CLI announced its conversation id — this wrapper's records go to that id's file, MERGED with what the
 *  earlier name's file holds (a dead wrapper's records under the earlier id travel with them); a FORK merges nothing of its parent. */
function noteConvId(id, { cleared = false } = {}) {
  const next = typeof id === 'string' && id ? id : null;
  if (!next) return;
  const another = cleared || convSaid;
  convSaid = true; idSaid = null;
  if (next === convId) return;
  if (another) { leaveRecords(next); return; }
  const was = recordsName(), wasDir = picturesDirOf(was);
  convId = next;
  const old = recordsFileOf(was);
  if (!IS_FORK && old && was !== recordsName()) { const got = readRecordsFile(old); if (got.kind === 'ok') mergeRecords(HR, got.map); }
  const moved = holdPictures(picturesDirOf(recordsName()), wasDir);   // the pictures they name travel with them
  if (writeRecords() && old && was === 'hub-' + HUB_ID) { try { if (moved) fs.rmSync(wasDir, { recursive: true, force: true }); fs.unlinkSync(old); } catch { } }   // this wrapper's own provisional file, and its pictures' folder (where one found no room, the hub's sweep takes it)
}
/** THE PROGRAM GOES ON WITH ANOTHER CONVERSATION (row B-3a40, 主开发 r18376: «the words of the old conversation stay with the old one»): a clear, a plan
 *  accepted with a fresh start (`conversation_reset`), or a later id of the same program. What was handed in the one that is left STAYS with it, in its
 *  file, with its pictures: opened from the list it draws them, and the window of the next one never does. Only a message still on its way into the living
 *  program goes along, handed or held here, or one of which nobody knows whether it came (`doubts`, B-4f35), for its fate is told here. EACH RECORD STANDS WITH ONE CONVERSATION (PLACES). The file of the one that is left is
 *  told FIRST: what goes along stands open there, marked `crossed` (neither transcript's silence proves anything of it). Then its picture is named beside the
 *  next one (a sync, or a copy, of each: a wrapper killed meanwhile has told of the clear there), it is written there, and it ends in the file of the
 *  one before once that write stood. Where its picture finds no room beside the next one it stays with the one before, words and picture, and its fate is told
 *  there. What a file did not take is tried again at every later write and at this wrapper's end. */
const passedBy = (d) => d.said && d.passed === true;   // a marked one that a later message has overtaken never came, as that program's order tells: it is no more on its way, and stays with the conversation it was sent in, whose window offers «Dismiss»
const onTheirWay = () => new Set([...startingCopies.map((msgId) => ({ msgId })), ...handed, ...promptQueue, writingJump, jumpAwait, jumpAct && jumpAct.entry, jumpRestart && jumpRestart.entry].filter(Boolean).map((x) => x.msgId).concat([...doubts.values()].filter((d) => !passedBy(d)).map((d) => d.id)));
let alongOwed = null;   // B-e4c4: who went along at a clear, by name. It is said right behind the line that says the clear (processLine)
function leaveRecords(next) {
  const left = recordsName(), from = picturesDirOf(left), to = picturesDirOf(next), going = onTheirWay(), along = [];
  handedDue = false;   // what a Stop still owed the one that is left goes with this write of its file
  for (const [id, r] of HR) {
    const p = placeOf(id), goes = going.has(id) && !FINISHED.has(r.state);
    if (p.leave) continue;
    if (!goes && !p.home) { setPlace(id, { home: left, leave: true }); continue; }
    if (!p.home) along.push(id);   // (one that stood with an earlier one goes on standing there)
    setPlace(id, { crossed: true, here: false, leave: !goes, rev: revOf(id) + 1, ...(p.home ? {} : { open: [...openOf(id), left] }) });
  }
  convId = next;
  const told = [left, writeOne(left)];
  for (const id of along) {
    if (refsOf(HR.get(id)).every((ref) => nameBeside(ref, from, to) || !liesThere(from, ref))) continue;
    setPlace(id, { home: left });
    log(`handed records: ${id} stays with ${left}: its picture found no room beside ${next}`);
  }
  writeRecords(told);
  for (const d of [...doubts.values()]) if (passedBy(d)) { doubts.delete(d.id); settleCopies([d.id]); }   // its record has all of it; a copy left open would be laid at the buffer's end again, in the next conversation
  alongOwed = [...going].filter((id) => id && homeOf(id) === recordsName() && !FINISHED.has((HR.get(id) || {}).state));   // (not one that stands with the conversation before: this one has no record to end)
}
const cliNow = () => (!OFFSET_MODE && meta.childPid ? { pid: Number(meta.childPid), start: String(meta.childStart || ''), boot: String(meta.childBoot || '') } : null);
/** The copy as the record keeps it: its kept long text RESOLVED inline (it goes with this wrapper's folder at the exit), each picture by the name of
 *  its file, which has its second name beside the records by then (nameBeside). One that got none: inline, and past RECORD_COPY_MAX, or where its file is
 *  not there whole, a reference without its name (the words kept), said with the cause. → { copy, note } */
function keptCopyOf(line, id = null) {
  let rec = null; try { rec = JSON.parse(line); } catch { return { copy: line, note: null }; }
  const content = rec && rec.message && Array.isArray(rec.message.content) ? rec.message.content : null;
  if (!content || !content.some((b) => KC.isKeptBlock(b))) return { copy: line, note: null };
  const dir = picturesDirOf(homeOf(id)), beside = new Set(), why = new Map(), refIn = (b) => { const ref = KC.refOfBlock(b); return ref && KC.refOk(ref) ? ref : null; };
  for (const b of content) { const ref = b && b.type === 'image' && dir ? refIn(b) : null; if (ref && nameBeside(ref, KEPT_DIR, dir)) beside.add(KC.nameOf(ref)); else if (ref) why.set(KC.nameOf(ref), unnamedWhy); }
  for (const n of beside) evictedPictures.delete(n);   // sent again: it is needed again
  const evicted = beside.size ? KC.capDir(dir) : [];
  if (evicted.length) { for (const n of evicted) { if (beside.delete(n)) why.set(n, `past ${KC.CAP_BYTES / 1048576} MB of its conversation`); evictedPictures.add(n); } log(`handed records: the pictures beside ${path.basename(dir, '.img')} passed ${KC.CAP_BYTES / 1048576} MB — the oldest ${evicted.length} went (their cards draw «no longer kept»)`); }
  const named = (b) => { const ref = b && b.type === 'image' ? refIn(b) : null; return !!ref && beside.has(KC.nameOf(ref)); };
  const unread = new Set(), lost = (b) => { const ref = b && b.type === 'image' && !named(b) ? refIn(b) : null; return !!ref && (unread.has(KC.nameOf(ref)) || !liesThere(KEPT_DIR, ref)); };   // neither named nor to be had
  const read = (only) => { const m = new Map(); for (const b of content) { const ref = refIn(b); if (!ref || named(b) || lost(b) || (only && b.type !== only)) continue; try { m.set(KC.nameOf(ref), fs.readFileSync(path.join(KEPT_DIR, KC.nameOf(ref)))); } catch { unread.add(KC.nameOf(ref)); } } return m; };
  const kept = (map) => { const all = KC.resolveRecord(rec, map, log); return JSON.stringify({ ...all, message: { ...all.message, content: all.message.content.map((b, i) => (named(content[i]) ? content[i] : b)) } }); };
  const inline = kept(read(null)), fits = Buffer.byteLength(inline) <= RECORD_COPY_MAX, out = content.filter((b) => (fits ? lost(b) : b && b.type === 'image' && !named(b)));
  if (!out.length) return { copy: inline, note: null };
  const causes = [...new Set(out.map((b) => (refIn(b) && why.get(KC.nameOf(refIn(b)))) || 'not kept'))].join(', ');
  return { copy: fits ? inline : kept(read('text')), note: `${out.length} picture(s) got no name beside the records (${causes})${fits ? '' : ' and cannot stand in one, for its bound'} — the words are kept, the picture(s) not` };
}
/** B-5a4d root unit 3 (r4664): the record of ONE message — this wrapper's own, else the conversation's file (a record a dead wrapper
 *  settled «not delivered» at its exit is in the file, never in this wrapper's memory) → { rec, why } (rec null: `why` names it). */
function recordOfMsg(id) {
  if (HR.has(id) && homeOf(id) === recordsName()) return { rec: HR.get(id), why: null };
  const file = recordsFileOf(recordsName());
  if (!file) return { rec: null, why: 'no-records' };
  const got = readRecordsFile(file);
  if (got.kind === 'refused' || got.kind === 'torn') return { rec: null, why: 'unreadable' };
  return got.map.has(id) ? { rec: { ...got.map.get(id) }, why: null } : { rec: null, why: 'gone' };
}
const ACT_REFUSAL = {
  'no-records': 'this conversation keeps no record of handed messages here',
  unreadable: 'its record could not be read',
  gone: 'no record of that message is kept any more',
  'already-resent': 'it was already sent again',
  dismissed: 'it was removed',
  'not-undelivered': 'it is not a message proven not delivered',
  'in-flight': 'it is still being handed to the agent running now',
  'not-a-message': 'that is not a message of yours',
  'not-written': 'its record could not be written — press again',
};
const actRefused = (op, reason, fields) => { record('queue_op_result', { op, ok: false, reason, detail: ACT_REFUSAL[reason] || reason, ...fields }); log(`handed records: ${op} refused (${reason})`); return null; };
const endedWhy = (st) => (st === 'resent' ? 'already-resent' : st === 'dismissed' ? 'dismissed' : 'not-undelivered');
/** SEND AGAIN (unit 3): a person's frame stamped `webui_resend_of` (src/server/undelivered-door.js, on the person's own send road). The
 *  old record must still say «not delivered», else the frame is DROPPED and refused by name — a second press, a second window, a
 *  record ended meanwhile: the words reach the CLI once. ONE WRITE ends the old record as `resent` AND carries this message's own
 *  record, `handed`, before anything is handed on: a kill after the write leaves the new one to the next wrapper, which settles it
 *  «not delivered» (its words drawn again with their acts) — never «resent» in the file and the words nowhere. → the stamped line | null */
function resendGate(line, o) {
  const old = String(o.webui_resend_of), msgId = typeof o.webui_msg_id === 'string' ? o.webui_msg_id : '';
  const fields = { msg_id: msgId, resend_of: old };
  if (!HANDED_DIR) return actRefused('resend', 'no-records', fields);
  if (!msgId || msgId === old || !isPersonFrame(o) || !opensTurn(o)) return actRefused('resend', 'not-a-message', fields);
  const { rec: was, why } = recordOfMsg(old);
  if (!was) return actRefused('resend', why, fields);
  if (was.state !== 'undelivered') return actRefused('resend', endedWhy(was.state), fields);
  delete o.webui_resend_of; line = JSON.stringify(o);   // the stamp is the wrapper's and the door's alone: never handed on to the CLI (r4682)
  const st = stampFrame(line, o);
  const { copy, note } = keptCopyOf(copyLineOf(o, msgId, new Date().toISOString(), st.uuid));
  if (note) log(`handed records: ${msgId}: ${note}`);
  HR.set(old, { ...was, state: 'resent', settledAt: Date.now(), via: 'resend', resentAs: msgId });
  HR.set(msgId, { msgId, cliUuid: st.uuid, copy, cli: cliNow(), state: 'handed', at: Date.now(), settledAt: 0, via: 'resend' });
  if (!writeRecords()) { HR.set(old, was); HR.delete(msgId); return actRefused('resend', 'not-written', fields); }
  record('input_handover', { state: 'resent', msg_ids: [old], resent_as: msgId, via: 'resend' });   // in the file already: said now
  return st.line;
}
/** A SEND AGAIN TAKEN BACK (unit 3's cure, r4682 M1): resendGate wrote the new message's record `handed` before submitUser held it; a
 *  held frame that leaves the queue WITHOUT reaching the CLI (the Stop's put-back, the person's removal) ends that record in the same road,
 *  in the file before the queue's own word — else the CLI's exit would settle it «not delivered» and offer Send again on words the person
 *  took back (a typed message taken back has no record at all). Ended `dismissed` (finished: never drawn, never settled again). */
function endTakenBack(ids, via) {
  let changed = false;
  for (const id of ids) { const r = id && HR.get(id); if (r && r.state === 'handed') { HR.set(id, { ...r, state: 'dismissed', settledAt: Date.now(), via }); changed = true; } }
  // r5202 (2.369.421's law 6: nothing between a person's Stop and its interrupt waits on a disk): on the Stop's road (dropHeldForStop runs with
  // handedAfterStop) the write is OWED — the hotfix's own handedDue, made after the interrupt went to the CLI (at the batch's end); the
  // removal's road writes at once
  if (changed) { if (handedAfterStop) handedDue = true; else if (!writeRecords()) log(`handed records: ${ids.join(', ')} taken back (${via}) — its record could not be written now (this wrapper carries it: the next records write takes it)`); }
  return changed;
}
/** DISMISS (unit 3; the WIP b193779a4's form, never lined): the person removes a message proven not delivered (or one whose fate is
 *  unknown — «Not confirmed» — unless this wrapper's own CLI is the one it is being handed to). The end state into the file FIRST, then
 *  said; a write that fails is refused by name, nothing said as done. */
function dismissUndelivered(msgId) {
  const id = String(msgId || '');
  const fields = { msg_id: id };
  if (!HANDED_DIR) return actRefused('dismiss', 'no-records', fields);
  const { rec: was, why } = id ? recordOfMsg(id) : { rec: null, why: 'gone' };
  if (!was) return actRefused('dismiss', why, fields);
  const open = was.state === 'handed' || was.state === 'unconfirmed' || was.state === 'named' || !knownState(was.state);
  if (was.state !== 'undelivered' && !open) return actRefused('dismiss', endedWhy(was.state), fields);
  const mine = cliNow();
  if (open && was.cli && mine && Number(was.cli.pid) === mine.pid && String(was.cli.start || '') === mine.start) return actRefused('dismiss', 'in-flight', fields);
  HR.set(id, { ...was, state: 'dismissed', settledAt: Date.now(), via: 'dismiss' });
  if (!writeRecords()) { HR.set(id, was); return actRefused('dismiss', 'not-written', fields); }
  record('input_handover', { state: 'dismissed', msg_ids: [id], via: 'dismiss' });   // in the file already: said now
  if (doubts.delete(id)) settleCopies([id]);   // B-4f35
  return true;
}
/** THE ONE WRITER OF A VERDICT (record() calls it for every hand-over word this wrapper says). */
function noteHandWord(type, f) {
  if (!HANDED_DIR) return;
  const ends = [];
  let changed = false;
  if (type === 'input_handover') {
    for (const id of Array.isArray(f.msg_ids) ? f.msg_ids : []) {
      if (!id) continue;
      if (f.state === 'handed' && f.via === 'link') { ends.push([String(id), 'named']); continue; }   // B-4f35 (cameAfterAll)
      if (f.state === 'handed') {
        const c = copies.get(String(id));
        let copy = null, note = null;
        reachesHere(String(id));
        if (c && c.line) ({ copy, note } = keptCopyOf(c.line, String(id)));
        else note = 'a hand-over with no copy line — recorded with no copy (nothing can be drawn of it)';
        if (note) log(`handed records: ${String(id)}: ${note}`);
        HR.set(String(id), { msgId: String(id), cliUuid: (c && c.cliUuid) || null, copy, cli: cliNow(), state: 'handed', at: Date.now(), settledAt: 0, via: f.via || '' });
        changed = true;
      } else if (knownState(f.state)) ends.push([String(id), f.state]);
    }
  } else if (type === 'queue_dropped') {
    for (const id of Array.isArray(f.keptIds) ? f.keptIds : []) if (!OFFSET_MODE || nameSaid(id)) ends.push([String(id), 'kept']);   // B-4f35: one on another machine that its program has not named may be nowhere: its record stays open
    for (const id of Array.isArray(f.landedIds) ? f.landedIds : []) ends.push([String(id), 'landed']);
    if (f.by === 'unread' || f.by === 'exit') for (const it of Array.isArray(f.items) ? f.items : []) if (it && it.msgId) ends.push([String(it.msgId), 'dismissed']);   // B-4f35: back in the box: never told again as «not delivered»
  }
  for (const [id, st] of ends) { const r = HR.get(id); if (r && RANK[st] > rankOf(r)) { r.state = st; r.settledAt = Date.now(); r.via = f.via || r.via; changed = true; } }
  if (changed) { if (handedAfterStop) handedDue = true; else writeRecords(); }   // r5172: on a Stop's road, owed to the batch's end
}
// THE TAIL IS READ IN A CHILD OF ITS OWN (unit 2's gate): a home that does not answer holds an fs call in this process's thread pool for
// good, and a process exit waits for that pool — so a read here, however bounded, would hold the wrapper's exit. The child streams the
// tail; at the bound it is killed and this process goes on (and exits) whatever the child is stuck in. A script of builtins only; it
// OPENS first (where a home that does not answer holds it) and reads only a REGULAR file — a pipe or a device proves no absence.
const TAIL_JS = "const fs = require('fs'); const [f, m] = process.argv.slice(1); const say = (o) => process.stdout.write(JSON.stringify(o) + '\\n'); (function () { let fd = -1, st = null; try { fd = fs.openSync(f, 'r'); st = fs.fstatSync(fd); } catch (e) { say({ err: (e && e.code) || 'open' }); return; } if (!st.isFile()) { say({ err: 'not a regular file' }); return; } const from = Math.max(0, st.size - Number(m)); say({ from }); if (st.size > 0) fs.createReadStream(f, { fd, start: from, end: st.size - 1 }).pipe(process.stdout); })();";
function tailViaChild(file) {
  return new Promise((resolve, reject) => {
    let c = null;
    try { c = spawn(process.execPath, ['-e', TAIL_JS, file, String(DEAD_TAIL_MAX)], { stdio: ['ignore', 'pipe', 'ignore'], env: {} }); } catch (e) { reject(e); return; }   // r3282: a reader of builtins needs no env (none of the account's names)
    const parts = []; let done = false;
    const timer = setTimeout(() => { if (done) return; done = true; try { c.kill('SIGKILL'); } catch { } reject(Object.assign(new Error(`not read in ${DEAD_READ_MS / 1000} s`), { code: 'BOUND' })); }, DEAD_READ_MS);
    c.stdout.on('data', (d) => parts.push(d));
    c.on('error', (e) => { if (done) return; done = true; clearTimeout(timer); reject(e); });
    c.on('close', () => {
      if (done) return; done = true; clearTimeout(timer);
      const all = Buffer.concat(parts), nl = all.indexOf(10);
      let head = null; try { head = JSON.parse(all.slice(0, nl < 0 ? all.length : nl).toString('utf8')); } catch { head = null; }
      if (!head) { reject(Object.assign(new Error('the reader said nothing'), { code: 'NO-READ' })); return; }
      if (head.err) { reject(Object.assign(new Error(head.err), { code: head.err })); return; }
      let t = nl < 0 ? '' : all.slice(nl + 1).toString('utf8');
      if (head.from > 0) t = t.slice(t.indexOf('\n') + 1);
      resolve({ tail: t, from: Number(head.from) || 0 });
    });
  });
}
/** ONE bounded read of the conversation's transcript tail (in its child) and the CLI's own fields → { where: Map msgId → 'steered' | 'own', from, first } */
async function readTailFor(stamped) {
  const file = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'projects', projectDirOf(process.cwd()), convId + '.jsonl');
  const { tail, from } = await tailViaChild(file);
  const where = new Map();
  let first = from === 0 ? 0 : null;
  // r3282 (a compaction): the CLI is read to APPEND its compaction (a compact_boundary record, or a summary record WITH a time — a title
  // summary line carries none and is no compaction, r3330; the records before it stay in
  // the file) — not verified for every version, so a compaction at or after a send proves no absence for it (left, said)
  let compactAt = 0;
  for (const line of tail.split('\n')) {
    if (first === null && line.includes('"timestamp"')) { try { const r = JSON.parse(line); if (r && typeof r.timestamp === 'string' && Date.parse(r.timestamp)) first = Date.parse(r.timestamp); } catch { } }
    if (line.includes('"compact_boundary"') || line.includes('"type":"summary"')) { try { const r = JSON.parse(line); if (r && r.type === 'system' && r.subtype === 'compact_boundary') compactAt = Math.max(compactAt, Date.parse(r.timestamp) || Infinity); else if (r && r.type === 'summary' && Date.parse(r.timestamp)) compactAt = Math.max(compactAt, Date.parse(r.timestamp)); } catch { } }   // r3330: a title summary line (no time) is no compaction
    for (const d of stamped) {
      if (where.has(d.msgId) || !line.includes(d.cliUuid)) continue;
      let r = null; try { r = JSON.parse(line); } catch { continue; }
      if (!r || typeof r !== 'object') continue;
      if (r.attachment && r.attachment.source_uuid === d.cliUuid) where.set(d.msgId, 'steered');
      else if (r.type === 'user' && (r.uuid === d.cliUuid || (Array.isArray(r.mergedSendUuids) && r.mergedSendUuids.includes(d.cliUuid)))) where.set(d.msgId, 'own');
    }
  }
  return { where, from, first, compactAt };
}
/** The verdicts of records whose CLI is KNOWN gone, by one transcript read; said once in the journal → then the words, via `via` */
async function settleGone(open, via, label) {
  if (!open.length) return;
  const steered = [], own = [], lost = [], left = [], why = [];
  const stamped = open.filter((r) => r.cliUuid);
  if (stamped.length < open.length) { left.push(...open.filter((r) => !r.cliUuid).map((r) => r.msgId)); why.push(`${open.length - stamped.length} with no stamp`); }
  if (!convId) { left.push(...stamped.map((r) => r.msgId)); why.push('no conversation id was announced'); }
  else if (stamped.length) {
    try {
      const { where, from, first, compactAt } = await readTailFor(stamped);
      let unproven = 0, compacted = 0, crossed = 0;
      for (const d of stamped) {
        const w = where.get(d.msgId);
        if (w === 'steered') steered.push(d.msgId);
        else if (w === 'own') own.push(d.msgId);
        else if (compactAt && !(d.at && compactAt < d.at)) { left.push(d.msgId); compacted++; }
        else if (asWritten(d).crossed && !placeOf(d.msgId).here) { left.push(d.msgId); crossed++; }   // B-3a40: on its way as the conversation was cleared — the other one may have it
        else if (from === 0 || (first !== null && d.at && first < d.at)) lost.push(d.msgId);
        else { left.push(d.msgId); unproven++; }
      }
      if (unproven) why.push(`${unproven} the last ${DEAD_TAIL_MAX} bytes of the transcript cannot prove either way`);
      if (compacted) why.push(`${compacted} the transcript was compacted at or after the send — its absence proves nothing`);
      if (crossed) why.push(`${crossed} on the way as the conversation was cleared — this transcript's silence proves nothing: the other conversation may have it`);
    } catch (e) { left.push(...stamped.map((r) => r.msgId)); why.push(e && e.code === 'BOUND' ? `the transcript was ${e.message}` : `the transcript was not read (${(e && e.code) || (e && e.message)})`); }
  }
  if (steered.length) record('input_handover', { state: 'landed', msg_ids: steered, via });
  if (own.length) record('input_handover', { state: 'own-turn', msg_ids: own, via });
  if (lost.length) record('input_handover', { state: 'undelivered', msg_ids: lost, via });
  log(`${label}: ${open.length} frame(s) — ${steered.length} steered, ${own.length} ran as a turn of their own, ${lost.length} not delivered, ${left.length} left as they were${why.length ? ` (${why.join('; ')})` : ''}`);
}
/** WHAT NO TURN BEGAN WITH, as its program ends (rows B-fea9 and B-2f5a, ONE RULE: 主开发 r19154): the message that was to open a turn, one typed beside another agent's whose own was still to come, and what was handed over behind them (behindOpener). No first word was said, so nobody read it:
 *  its words go back into the box, in front of what waited behind it (openerBack). BUT ONE THAT STANDS IN THE CONVERSATION'S OWN FILE WAS READ: the program writes a message down behind its hooks, a moment before that word, and may end between the
 *  two. It stays in the chat. What that file cannot prove either way goes back. (One that was sent again has a record of its own, judged by settleGone) */
async function standsInFile() {
  if (OFFSET_MODE || !convId) return;
  const rows = ownTurn.concat(unbegun() ? openers : []).filter((x) => x.line && !x.gone).map((x) => ({ x, o: lineOf(x.line) })).filter(({ o }) => isPersons(o) && !isCommandFrame(o) && o.uuid && !HR.has(o.webui_msg_id)).map(({ x, o }) => ({ msgId: o.webui_msg_id, cliUuid: o.uuid, read: () => { x.gone = true; } }))
    .concat(behindIt.map((h) => ({ msgId: h.msgId, cliUuid: uuidOf(h.msgId) || (HR.get(h.msgId) || {}).cliUuid, read: () => { handed.splice(handed.indexOf(h), 1); } })).filter((r) => r.cliUuid));
  if (!rows.length) return;
  const { where } = await readTailFor(rows);
  for (const { msgId, read } of rows) if (where.has(msgId)) { read(); record('input_handover', { state: where.get(msgId) === 'steered' ? 'landed' : 'own-turn', msg_ids: [msgId], via: 'exit' }); }
}
/** …AND WHAT WAS HANDED OVER BEHIND IT (主开发 r19208): a second message typed with plain Enter while the first one's hook runs goes to the program at once. It takes its input in order, so where the opener's turn never began it has read none of those either
 *  (the opener itself may stand in that file: then they alone go back). `behindIt`: those of the program that has ended */
let behindIt = [];
const behindOpener = () => (OFFSET_MODE || !unbegun() ? [] : handed.filter((h) => h.msgId && (HR.get(h.msgId) || { state: 'handed' }).state === 'handed'));
/** AT THE CLI's EXIT: settle what this wrapper handed to THAT child (pid AND birth). Never holds the exit past the bound. `ended`: by itself, so what was handed over behind a turn that never began is judged with its opener (standsInFile) */
async function settleOnExit(ended = false) {
  if (idSaid) noteConvId(idSaid);   // a chat that ends before its first turn has named it
  if (ended) behindIt = behindOpener();
  const behind = new Set(behindIt.map((h) => h.msgId));
  const childPid = Number(meta.childPid) || 0, childStart = String(meta.childStart || '');
  const open = [...HR.values()].filter((r) => (r.state === 'handed' || !knownState(r.state)) && !placeOf(r.msgId).leave && !behind.has(r.msgId) && r.cli && childPid > 1 && Number(r.cli.pid) === childPid && String(r.cli.start || '') === childStart);
  await settleGone(open, 'exit', "handed at the CLI's exit");
}
/** AT THE START (unit 2): what a killed wrapper of this conversation left handed — each record judged by ITS OWN CLI, liveness FIRST. */
async function settleLeftRecords() {
  if (IS_FORK || !convId || REMOTE_SID || OFFSET_MODE) return;
  const file = recordsFileOf(convId);
  const got = file ? readRecordsFile(file) : { kind: 'none', map: new Map() };
  if (got.kind === 'refused') { sayOnce('refused-left:' + file, `${path.basename(file)} could not be read (${got.why}) — the frames it holds are unknown; nothing is written over it`); return; }
  if (got.kind !== 'ok') return;
  const mine = Number(meta.childPid) || 0;
  const mineStart = String(meta.childStart || '');
  const open = [...got.map.values()].filter((r) => (r.state === 'handed' || !knownState(r.state)) && !(r.cli && Number(r.cli.pid) === mine && mine > 1 && String(r.cli.start || '') === mineStart));
  if (!open.length) return;
  const gone = [], alive = [], unknown = [];
  // THE CLI IT WAS HANDED TO, from ITS record — before any transcript stat; ONE look for all of them (r3282: off a procfs one bounded
  // listing, and a birth that could not be READ is unknown, never gone)
  const asked = open.map((r) => ({ pid: r.cli ? Number(r.cli.pid) : 0, token: r.cli ? r.cli.start : '', bootId: r.cli ? r.cli.boot : '' }));
  let vs = null; try { vs = PI && PI.tokenVerdicts ? await PI.tokenVerdicts(asked) : null; } catch { vs = null; }
  open.forEach((r, i) => {
    const v = vs ? vs[i] : 'unknown';
    if (v === 'gone' || v === 'pid-recycled' || v === 'zombie') gone.push(r); else if (v === 'same') alive.push(r); else unknown.push(r);
  });
  for (const r of open) if (!HR.has(r.msgId)) HR.set(r.msgId, { ...r });   // this wrapper now carries them: its verdicts are written into them
  if (alive.length || unknown.length) log(`handed records at this start: ${alive.length} left — the CLI ${alive.length === 1 ? 'it was' : 'they were'} handed to still runs; ${unknown.length} left — ${unknown.length === 1 ? 'its record names' : 'their records name'} no CLI this machine can judge (unknown, never «gone»)`);
  await settleGone(gone.map((r) => HR.get(r.msgId)), 'successor', 'handed records at this start');
}

// r4563 + r4578 (主开发's rulings — A BUFFER IS NOT A DURABLE RECORD): the buffer file asks NO sync on any road — the timer's (where
// the journal does not stand: schedulePersist), the exit's and the durable one's (persistNow: the queue's records, a turn's state, the journal's rewrite: the
// next whole write renames an unsynced ring over it anyhow, and a conversation comes back from its transcript). The durable road
// keeps its ORDER: the write, the judged close and the rename before the line is said. Every road's write and close are judged
function persistBuffer() {
  writeTimer = null;
  // B-5a4d (its reader): tmp + rename, as the sidecar — a hub that restarts reads this file once, and a person's CLI follows it by
  // its path: a reader sees the whole old file or the whole new one, never a truncated one mid-write (write-through made it often)
  const tmp = `${bufferFile}.${process.pid}.tmp`;
  try { renameSynced(tmp, bufferFile, buffer, { where: 'the chat buffer', say: log, sync: false }); ringEdited = false; if (JOURNAL) JOURNAL.rewritten(); }   // the journal's descriptor named the file the rename replaced; B-bcb8 unit B: the one helper, NO sync (a buffer — r4563 / r4578), its write and close judged
  catch (e) { try { fs.unlinkSync(tmp); } catch {} if (!persistBuffer.said) { persistBuffer.said = true; log(`history buffer write failed: ${e.message}`); } }
}

/** the whole file, soon: where a line of the ring was `edited` in its place, or the journal does not stand (src/said-journal.js `stands`: a line that was appended is in the file already; row B-f955) */
function schedulePersist(edited = false) {
  if (!edited && !ringEdited && JOURNAL?.stands?.()) return;   // (an older src/said-journal.js, in the middle of an update, knows no such word: its timer writes)
  if (!writeTimer) writeTimer = setTimeout(persistBuffer, Date.now() - lastReceiptAt < FOLLOWED_MS ? 250 : 2000);   // a person's CLI follows the buffer (it asked for a receipt lately): its replies land in 250 ms
}
/** THE RECEIPTS ROAD (lane human-cli r3): a receipt is the WRITER's, never a replayed record — the buffer is what a
 *  conversation replays to a person. The ack a frame asked for (`webui_receipt`: the person's CLI never stays attached)
 *  and a torn line's nack go to <id>.receipts beside the buffer (the last 50, rewritten whole; removed when this wrapper
 *  exits) — the CLI follows that file (src/local-index.js receiptsFileOf spells the same name). */
const receiptsFile = bufferFile ? String(bufferFile).replace(/\.buf$/, '') + '.receipts' : null;
const receiptLines = [];
var lastReceiptAt = 0;            // var: schedulePersist may run before this line (a record at boot) — undefined reads as «not followed»
const FOLLOWED_MS = 120000;       // a receipt asked for in the last 2 min = a person's CLI is following this buffer
function writeReceipt(rec, owed = false) {
  if (!receiptsFile) return;
  if (rec.type === '_stdin_ack') lastReceiptAt = Date.now();   // r4: only an ack a frame ASKED for opens the 250 ms window (a person's CLI follows) — a torn line's nack alone never does
  receiptLines.push(JSON.stringify(rec));
  if (receiptLines.length > 50) receiptLines.shift();
  // r5457 (2): a Stop line's receipt takes its stamp and its place in the ring NOW, in the line's order (a record of the same batch arms
  // the 250 ms window as at the release); only the file's write is owed to the batch's end (law 6)
  if (owed) stopOwed.push(writeReceiptsFile); else writeReceiptsFile();
}
function writeReceiptsFile() { try { fs.writeFileSync(receiptsFile, receiptLines.join('\n') + '\n'); } catch {} }
/** The ring (keep the last MAX_BUFFER chars, aligned to a line). THE KEPT FILE OUTLIVES THE FRAME IT SERVES (acceptance r6:
 *  a 522 KB output burst trimmed a HELD frame's copy line and its picture 6 s after they were written — a restart in the gap
 *  drew nothing): the copy line of a frame the CLI has not yet witnessed is PINNED (written again at the head), and the ring
 *  deletes no kept file — a file goes when its frame's witness record landed or the frame was dropped (settleCopy). */
function trimBuffer() {
  if (buffer.length <= MAX_BUFFER) return;
  const trimStart = buffer.indexOf('\n', buffer.length - MAX_BUFFER);
  if (trimStart <= 0) return;
  const gone = buffer.slice(0, trimStart + 1);
  buffer = buffer.substring(trimStart + 1);
  if (!gone.includes('"webui_copy"')) return;
  for (const l of KC.pinnedLines(gone, buffer, [...copies].filter(([id, c]) => !c.settled && !recordDraws(id)).map(([, c]) => c.line))) buffer += l + '\n';
}
process.on('exit', () => { if (receiptLines.length) { try { fs.unlinkSync(receiptsFile); } catch {} } });

let child = null;
let childDead = true;
let childExit = null;        // {code, signal} of the LAST child exit (the wrapper-signal record says what it knew)

// r14953 (item 5), cured by 主开发 r14967 (round 399, C1–C4): A HELD LINE IS NEVER DROPPED UNSAID — the input that waits (a kill's
// restart, a remote reconnect) holds at most HELD_MAX lines; past it the NEW line is refused, never an older one, and SAID by its kind;
// a line with no CLI input left to take it (no restart, no remote: the CLI has ended, or its input is gone) is said the same way, its
// cause «exit». A person's message: the put-back (queue_dropped — its words back into the input box, its bubble's chip «removed»), the
// messages refused together in ONE record a cause (one toast); a jump's own frame: its words back to its sender (jumpBack, its code
// true: «held» or «ended»); a control request: its own control_response, an error in plain words, by its request_id; any other line
// (VibeSpace's own frame, an answer to the CLI's ask): its kind in the log line. Whoever sent it, the frame whose forwarding opened the
// turn takes that opening back (C1); a frame handed into a running turn opened none, and that turn runs on
const HELD_MAX = 200;
// THE LINES THAT ARE TO OPEN THE TURN WAITED FOR (`awaitingStart`), the newest last (r14967 C1; a list since B-4f35: a goal set behind a message is a second one). Each { line, gone: it went on a link of which nobody can
// say what arrived }. One is taken back while that turn has said nothing (takeOpeningBack); at its first word, whatever word that is, they are let go of, and BEGUN stands for it till its end (a compaction says no running word); it stands first where a line goes into a turn that runs (noteOpener: a goal does)
const BEGUN = { line: null, gone: false }; let openers = [];
let writingJump = null;    // r14967 C2: the jump entry whose frame is being written now (the drain's, an idle process's wake)
function heldJumpOf(line) {
  const at = (e) => (e && e.line === line ? e : null);
  return promptQueue.find((q) => q.jump && q.line === line) || at(writingJump) || at(jumpAwait) || (jumpAct && at(jumpAct.entry)) || (jumpRestart && at(jumpRestart.entry)) || null;
}
const refusedRows = { held: [], exit: [], unread: [] };
const lostActs = { held: 0, exit: 0, unread: 0 };   // B-4f35: what is no message (an answer to the agent's own ask, a goal, a command) and did not reach the agent of another machine: counted, and said in the same record
let endOwed = null;   // B-4f35: a line that went whole but for its own end (sayCut)
// B-4f35 (主开发 r16949): WHAT THIS ATTACH WAS GIVEN, and which of it the program on that machine took. A program there can live and take nothing more
// (its input closed): its machine says after which byte of this attach (`input lost after byte N`, src/agentd/attach-cli.js), the attach ends, and
// every line that ends past that byte is said by its kind, its cause «unread»: a person's words go back into the box. One that lives and does not
// read holds the link: its lines wait here, no more than HELD_MAX of them, as while a link is down; past it the new line is refused, same cause.
//   at: the bytes given · rows: the lines that left this wrapper, each with its last byte (FED_KEEP: more than the link, the attach and the pipes
//   between can hold; the newest line always stays) · wait: lines that have not left it · stood: it said that it attached · again: the lines whose
//   write failed, queued for the next attach (a write of several lines fails whole, the ones before that byte with it) · said: that byte, once said ·
//   why: the cause its lines are said with · took: how many bytes of it went on the link, once the attach has said so · holds: it is given nothing yet (holdFeed) ·
//   askedBound: the time that a Stop gives its last word (askLast) · id: what it is called on that machine · arrived: how much of it came as far as that
//   machine, once asked (null) · asks: the names of the ones before it that it was to ask for and has no answer to yet (oldFeeds) · silent: what came later went first,
//   for the attach that asked for it said nothing (countLate)
// AT ITS END AN ATTACH SAYS HOW MUCH OF ITS INPUT WENT ON THE LINK (TOOK; none where it never opened): the lines wholly past that wait for the next one.
// WHERE THE PROGRAM IS OVER, what it did not take is said by the wrapper's own end (finalize), its cause «exit», as a conversation of this machine has it.
const FED_KEEP = 1024 * 1024;
const INPUT_LOST = /^\[agentd-attach\] input lost after byte (\d+)(?: \((\S+)\))?$/m, TOOK = /^\[agentd-attach\] took (\d+) bytes of its input$/m;
const INPUT_OF = require('crypto').randomBytes(6).toString('hex'); let feedSeq = 0;
const freshFeed = () => ({ at: 0, wait: 0, lostAfter: null, code: '', said: null, why: 'unread', took: null, stood: false, holds: null, heard: false, rows: [], again: [], askedBound: null, id: `${INPUT_OF}-${++feedSeq}`, arrived: null, asks: new Set(), silent: false });
let feed = freshFeed();
function noteFed(f, line, end, size) {
  f.rows.push({ line, end, size, at: Date.now() }); if (doubts.size) { const o = lineOf(line) || {}, d = doubts.get(o.webui_msg_id); if (o.uuid) for (const x of doubts.values()) if (x !== d && x.said && !x.passed) (x.behind || (x.behind = new Set())).add(o.uuid); if (d && d.row) d.row.phase = 'handed'; if (d) sure(d); }   // it goes on another link: what it rode there it rides no more. What goes behind a marked one is written down with it (noteNames)
  if (jumpAwait && jumpAwait.line === line) { jumpAwait.unsure = jumpAwait.began = jumpAwait.taken = jumpAwait.passed = false; jumpAwait.idles = 0; }   // r18712: it goes on this link: what a turn on the older one said of it is over
  while (f.rows.length > 1 && end - f.rows[0].end > FED_KEEP) f.rows.shift();   // by what LEFT this wrapper: a wide line that still waits here says nothing of the ones before it
}
/** the attach has ended: the lines its program never took are said by their kind; what waited behind a turn that never began goes on, or, where that
 *  program's input is closed for good, comes back with them. The wait for the next attach is short again after a person's message: its output is owed.
 *  `last`: the wrapper's own end, nothing goes on */
function sayUnread(f, why = 'unread', last = false) {
  if (f.lostAfter === null) return;
  const rows = f.rows.filter((r) => r.end > f.lostAfter); f.rows = [];
  for (const r of f.again.splice(0)) { const i = inputQueue.indexOf(r.line); if (i < 0) continue; inputQueue.splice(i, 1); if (r.end > f.lostAfter) rows.push(r); }   // a line it took is not sent again
  log(`the program on that machine took the input up to byte ${f.lostAfter} of ${f.at}: ${rows.length} line(s) did not reach it`);
  f.said = f.lostAfter; f.lostAfter = null; f.why = why;
  for (const r of rows) notTaken(f, r.line, r.end, last);
  for (const d of doubts.values()) if (d.of === f) sure(d);   // what it did take
  if (last || why !== 'unread') return;
  if (refusedRows.unread.length) { reconnectAttempts = 0; if (f.code !== 'input-full') takeHeldBack('unread'); }
  goOn();
}
/** ONE LINE THAT PROGRAM DID NOT TAKE. Where its own end alone was turned away because too much waits there (`input-full`), the line itself
 *  waits there and will run: the next attach is given that end first (as in sayCut). Any other is said by its kind */
function notTaken(f, line, end, last = false) {
  if (f.code === 'input-full' && !last && f.why === 'unread' && (line === '' || end - f.said === 1)) { if (line !== '') endOwed = line; inputQueue.unshift(''); return; }
  refuseLine(line, f.why);
}
/** …at the end of an attach whose program's last line has not come. «over»: that program has ended all the same (the link went first): said as the end it is, with what waited behind it */
function lostThere(f) { if (f.code !== 'over') { sayUnread(f); return; } sayUnread(f, 'exit'); takeHeldBack('exit'); }
/** a line that opened a turn came back: a Stop's window that waited for that turn is given its bound (it had none while the turn stood), and what is held goes on */
function goOn() { armBound(); drainPromptQueue(); }
/** the messages still held behind one that cannot arrive: none of them can. They come back in the same record, after what was given, the oldest first; which
 *  of them come is a Stop's rule (dropHeldForStop): all but VibeSpace's own */
function takeHeldBack(why) {
  const back = promptQueue.filter((q) => !q.origin && !q.jump);
  if (!back.length) return;
  for (const q of back) {
    promptQueue.splice(promptQueue.indexOf(q), 1);
    record('queue_op_result', { op: 'remove', id: q.id, ok: true, msg_id: q.msgId, reason: why });
    refusedRows[why].push({ id: q.id, msgId: q.msgId, ts: q.ts, text: q.text, attachments: q.attachments });
  }
  endTakenBack(back.map((q) => q.msgId), why); settleCopies(back.map((q) => q.msgId));
  publishQueue();
  if (!refusedFlush) refusedFlush = setImmediate(flushRefused);
}
/** of these lines the ones that went by that count, in their order: with one that lacks nothing but its own end. Whether they ARRIVED is asked with the next attach (oldFeeds) */
const went = (rows, n) => rows.filter((r) => r.end - r.size < n && r.end - n <= 1).sort((a, b) => a.end - b.end), pastOf = (rows, n) => rows.filter((r) => r.end - n > 1 || r.end - r.size >= n);
/** …and what never went on the link is given to the next one, before what came later (what that program is known not to have taken is said, above).
 *  A line the link's end cut in two arrived nowhere whole: it is said, and what waited behind it goes on. One that went is not sent again where its write failed.
 *  One that lacks nothing but its own end went: said, it would come back AND run, since whatever comes next ends it. The next attach gives that end first */
function giveAgain(f, took) {
  f.took = took;
  if (f.lostAfter !== null || f.said !== null) return;
  const cut = (r) => r.end > took && r.end - r.size < took, whole = (r) => r.end - r.size >= took, failed = f.again.splice(0);
  const rows = f.rows.concat(failed.filter(outOfLine)).filter(whole), torn = f.rows.concat(failed).filter(cut);
  f.rows = went(f.rows.concat(failed), took);
  const past = goAgain(f, rows);
  if (past.goes) log(`${took} bytes of that attach's input went on the link: ${past.goes} line(s) past them wait for the next one`);
  if (past.back.length) backAtStop(past.back);
  for (const r of torn) sayCut(r.line, r.end - took);
}
/** a line whose write failed waits in the line as well: taken out of it → was it there? */
const outOfLine = (r) => { const i = inputQueue.indexOf(r.line); if (i >= 0) inputQueue.splice(i, 1); return i >= 0; };
/** WHAT GOES AGAIN IS A MESSAGE, NOT EVERY LINE (主开发 r18329). `rows`: what that machine does not have, whole. The ones that go again stand first in the line then, in their order. The others:
 *    a person's message, behind a Stop  back into the box: it was stopped, and given again it would run first. The Stop itself goes, all the same
 *    an Allow, behind a Stop            taken off: the later word stands (src/server/press-road.js, law 2)
 *    a rewind, of messages or of files  now or not at all (src/server/input-road.js closedNow): answered as failed, so the rewind door is free again
 *    a line of VibeSpace's own          that nobody pressed, behind a Stop or a word of the person's (goesOn): the person has gone on. One journal line. Alone it goes again (主开发 r18349): nobody
 *                                       else tries a continue anew, its asker let go of it as it was sent. A jump's message goes before what was typed behind it: a turn was stopped for it (r18712). Not one that is told of already (jumpUnsure)
 *    the interrupt of a jump            never: flushQueue
 *  Any other goes again: a mode, a command, an answer, an Allow with no Stop behind it. Where that program is over, every line waits for the wrapper's end, which says it by its kind (finalize).
 *  One that is refused may have opened the turn. What waits in the line behind it opens it now, and with nothing there what is held goes on (goOn)
 *  → { goes: how many · back: the messages for the box · stopped } */
function goAgain(f, rows) {
  const goes = [], back = [], late = [], over = remoteExited !== null || !!remoteMayRun;
  let stopped = !over && inputQueue.some(isStop);
  let moved = false; const typed = () => inputQueue.concat(promptQueue.map((q) => q.line)).some((l) => goesOn(lineOf(l)));
  for (const { line } of rows.slice().sort((a, b) => b.end - a.end)) {
    const o = lineOf(line);
    if (isStop(line)) stopped = !over;
    if (stopped && isPersons(o)) back.unshift(line); else if (!over && ((stopped && isAllow(o)) || isRewind(o) || (isNobodys(o) && (stopped || !(jumpAwait && jumpAwait.line === line) && (isJumps(o) || moved || typed()))))) late.unshift(line); else goes.unshift(line);
    moved = moved || goesOn(o);
  }
  inputQueue.unshift(...goes);
  for (const line of late) refuseLine(line, 'unread');
  const next = late.length && !turnBusy && !cliOwesTurn ? inputQueue.find((l) => opensTurn(lineOf(l))) : null;
  if (next) { turnBusy = awaitingStart = true; openers = [{ line: next, gone: false }]; }
  if (next) begins = false;   // B-2f5a
  if (late.length) goOn();
  if (back.length) log(`${back.length} message(s) behind a Stop go back into the input box`);
  return { goes: goes.length, back, stopped };
}
/** …and an attach that ended with no byte and no word from there (an ssh that never reached that machine) took nothing of what it was given: asked as the next one starts,
 *  when all it had to say was read. Since holdFeed that is an attach from before this conversation's machine ever said that word, or one that lived in silence for SILENT_MS: it MAY
 *  have taken a line and its word been lost, and that line runs twice (the handbook's limit) */
function neverStood(f) { if (!f.stood && f.took === null && f.lostAfter === null && f.said === null) giveAgain(f, 0); }
function sayCut(line, left) {
  const why = remoteExited === null ? 'unread' : 'exit';
  if (left === 1 && why === 'unread') { endOwed = line; inputQueue.unshift(''); return; }   // its end alone is owed: the next attach's first bytes
  refuseLine(line, why); if (why === 'unread') goOn();
}
/** WHAT WENT ON A LINK THAT DIED MAY NOT HAVE ARRIVED (row B-4816, 主开发 r18297). An attach that ends says how much of its input went on its own link; only the
 *  machine at the far end knows how much came. So each attach has a name (`VIBESPACE_INPUT_NAMES`: its own, then those it asks for), and the next one asks that
 *  machine for the ones before it: its answer comes before the word that this attach stands, and nothing is given to it before that word (holdFeed). To ask closes: nothing
 *  of an older link is taken there any more, so the count is the last one, and what lies past it is given again and cannot run twice.
 *    past `arrived`     goes again, first and in its order (countArrived). A line cut in two arrived nowhere whole: it is said, as ever (sayCut)
 *    past `taken`       is there and waits for the program: it is neither given again nor given back. It is asked for once more at the next attach
 *    past it, and a code: that program will never take it: said by its kind, as what an attach of its own did not hand on (sayUnread), at once or later (the same line
 *                       comes from the attach that stands then); where it is «over», at the wrapper's own end
 *  Kept here: the attaches that hold a line that may not be there, OLD_FEEDS of them; one that was given nothing needs no name. One that has to go for a newer one, and one that
 *  machine does not know (its agent has started since, or is an older one; the ssh keeper): NOT KNOWN, and what it was given counts as gone, as before this row. No attach is given
 *  input while an older one has no answer (openFeed), so there is one at most to be counted, and all that waits here is younger than it */
const OLD_FEEDS = 4, EARLIER = /^\[agentd-attach\] earlier input ([\w-]{1,64}): (\d+) bytes arrived, (\d+) taken(?: \((\S+)\))?$/;
let oldFeeds = [];
const notKnown = (f, why) => { oldFeeds = oldFeeds.filter((x) => x !== f); if (f.lostAfter !== null) { sayUnread(f, 'exit'); return; } inDoubt(f); log(`input ${f.id}: ${why}: what it was given counts as gone`); };
function askNext(f) {
  if (f.said !== null || f.lostAfter !== null || oldFeeds.includes(f)) return;
  if (!attachSaid || !f.stood) { inDoubt(f); return; }   // the keeper of an older VibeSpace: nobody there to ask
  if (!f.rows.length && !f.again.length && !f.wait && !askedRows.some((r) => r.of === f)) return;
  oldFeeds.push(f);
  if (oldFeeds.length > OLD_FEEDS) notKnown(oldFeeds[0], `more than ${OLD_FEEDS} links before this one still hold a line`);
}
/** WHAT NOBODY CAN VOUCH FOR IS SAID (row B-4f35, 主开发 r18408). Where no count can be had of a link that died (`notKnown`: an agent that started anew or is an older one, the ssh keeper; one that
 *  never says a word), a person's message that went on it and that no record of the program answers is marked «Not confirmed» (`input_handover` unconfirmed, `via: 'link'`). It is never given
 *  again by us: it may have run. ANSWERED: that program named its stamp (noteNames).
 *  READ AS THE LINK ENDS (noteUnsure), not when it is known that there is no count: by then what the program said meanwhile may have been read (the ssh keeper gives its output before its word). The guess
 *  by which a message handed into a turn is «Steered» (a tool result after it, then the model spoke), and a turn that begins, answer it only where it is known to have arrived: one that never
 *  did would be said read. So such a message is in doubt from then on (`doubts`), and no guess is made of it; what answers it takes it out: its program names it, that machine counts it,
 *  it goes on another link, or it comes back.
 *  Said DOUBT_MS after a link stands again (armDoubts): what the program said meanwhile is read first. With a record of its own (HR), so it is drawn after a Resume and after a restart of the hub too.
 *  AND NOTHING WAITS FOR IT ANY LONGER (doubtsSaid): the turn it was to open would hold every later message, a Stop's window behind it for good.
 *  At this wrapper's end the same for what went and was never answered (`via: 'exit'`): the words of an ended conversation */
const DOUBT_MS = 2000, NAMES_KEEP = 256, cliNamed = new Set(), doubts = new Map();   // doubts: msgId → { id, uuid, line, at, of: the attach it went on, while that one's count may come (null: none will), row: its place in `handed` | null, opens: its turn has not begun, kept: a Stop had it, said, behind: the stamps of what went after its mark, passed: a turn of one of them has begun }
let doubtsDue = null;
const uuidOf = (id) => { const c = copies.get(id); return (c && c.cliUuid) || ''; }, nameSaid = (id) => cliNamed.has(uuidOf(id));
const unsure = (h) => doubts.has(h.msgId), rides = (h) => h.phase === 'riding' && !unsure(h), uncounted = () => [...doubts.values()].filter((d) => !d.of);
/** a line that is to open a turn goes: a turn that begins from here on may be its own, and says nothing of one in doubt before it. Where a turn runs and none is waited for, that one stands in the list too: what becomes of this line ends it not */
function noteOpener(line) { openers = (awaitingStart ? openers : turnBusy ? [BEGUN] : []).concat({ line, gone: false, at: Date.now() }); for (const d of uncounted()) d.opens = false; }
/** …of one that went on a link that nobody could count it is known after all that it came */
function cameThere(line) { for (const x of openers) if (x.line === line) x.gone = false; if (jumpAwait && jumpAwait.line === line) jumpAwait.unsure = false; }
/** …is it one of them? `ended`: that program is over: one it had named and never took is as open as any other */
function unanswered(r, ended = false) {
  const o = lineOf(r.line);
  if (!isPersons(o) || doubts.has(o.webui_msg_id)) return null;
  const id = o.webui_msg_id, uuid = typeof o.uuid === 'string' ? o.uuid : '', named = cliNamed.has(uuid);
  const row = handed.find((h) => h.msgId === id) || null, opens = awaitingStart && openers.some((x) => x.line === r.line);
  const kept = !named && [stopping && stopping.kept, stopping && stopping.riding, unreadKept].some((ids) => ids && ids.includes(id));
  return (row || opens || kept) && (!named || ended) ? { id, uuid, line: r.line, at: r.at || Date.now(), of: null, row, opens, kept, said: false } : null;
}
function noteUnsure(f) { for (const d of f.rows.map((r) => unanswered(r))) if (d) { d.of = f; doubts.set(d.id, d); } }
/** it is there, or it goes on another link: the rules of `handed` hold for it again. Where the turn it was handed into is over meanwhile, its own is owed */
function sure(d) { doubts.delete(d.id); if (unreadKept.includes(d.id)) settleCopies([d.id]); if (d.row && handed.includes(d.row) && !turnBusy && !stopping) { cliOwesTurn = true; armBound(); } }
/** no count will come of that link: what it carried and that program has not named is gone as far as anybody knows, whoever wrote it */
function inDoubt(f, silent = false) {
  noteUnsure(f);   // (one that a Stop asked that attach about, answered after its end: staysThere)
  for (const x of openers) if (f.rows.some((r) => r.line === x.line) && !cliNamed.has((lineOf(x.line) || {}).uuid)) x.gone = true;
  if (JUMP_THERE && jumpAwait && !jumpAwait.taken && f.rows.some((r) => r.line === jumpAwait.line)) jumpAwait.unsure = true;   // r18712: a jump's message, told as such (jumpUnsure). Not one that program said to have (`taken`)
  for (const d of doubts.values()) {
    if (d.of !== f || !f.rows.some((r) => r.line === d.line)) continue;
    d.of = null;
    if (d.opens && !(awaitingStart && openers.some((x) => x.line === d.line))) { if (d.uuid && initNamesSeen) d.opens = false; else { doubts.delete(d.id); continue; } }   // a turn began. A program that names its messages did not name this one: it was another's. Of one that does not nobody can tell: taken for its own
    const at = d.row ? handed.indexOf(d.row) : -1; if (at >= 0) handed.splice(at, 1);
    const had = d.kept; d.kept = takeKept(d.id);
    if (at < 0 && !d.kept && (d.row || had)) doubts.delete(d.id);   // settled meanwhile
    if (openers.length > 1) d.opens = false;   // a turn that begins may be the other one's
  }
  armDoubts(silent ? DOUBT_MS : undefined);
}
/** a Stop that counted this message among what the program holds counts it no more → did one? */
function takeKept(id) {
  let was = false;
  for (const ids of stopping ? [stopping.kept, stopping.riding] : []) { const at = (ids || []).indexOf(id); if (at >= 0) { ids.splice(at, 1); stopping.held = Math.max(0, stopping.held - 1); was = true; } }
  const ui = unreadKept.indexOf(id); if (ui >= 0) { unreadKept.splice(ui, 1); was = true; }
  return was;
}
/** DOUBT_MS after a link stands; one that never says a word is waited for as long as one that is silent (SILENT_MS). While none is there it waits for the next */
function armDoubts(ms = feed.stood ? DOUBT_MS : SILENT_MS) {
  clearTimeout(doubtsDue);
  doubtsDue = openers.some((x) => x.gone) || (jumpAwait && (jumpAwait.unsure || jumpAwait.passed)) || uncounted().some((d) => !d.said) ? setTimeout(doubtsSaid, ms) : null;
}
/** a marked message is drawn by its record once its copy has left the buffer: that copy is not laid at the end again (trimBuffer). Its files stay as they are: while the copy stands there it is the copy that is drawn, and those
 *  words are the ones to be sent again by hand */
const recordDraws = (id) => !!(HR.get(id) || {}).copy && !!(doubts.get(id) || {}).said;
function sayDoubts(via = 'link') {
  clearTimeout(doubtsDue); doubtsDue = null;
  const due = uncounted().filter((d) => !d.said);
  if (!due.length) return;
  for (const d of due) { d.said = true; if (HANDED_DIR && !HR.has(d.id)) keepDoubt(d, via); }
  log(`${due.length} message(s) went on a link of which nobody can say what arrived, and the program has not named them: ${due.map((d) => d.id).join(', ')}`);
  record('input_handover', { state: 'unconfirmed', msg_ids: due.map((d) => d.id), via });
}
/** …and the turn that they were to open is waited for no longer, where nothing else is to open it: over, as for a message that came back (saysIdle). Should it begin after all, it is a turn like any other.
 *  While that program's hook on a prompt runs, a turn is about to begin: that one names what it is of */
function doubtsSaid() {
  if (promptHooks.size) { armDoubts(); return; }
  sayDoubts();
  if (jumpAwait && (jumpAwait.unsure || jumpAwait.passed)) { if (!jumpAwait.unsure && jumpAwait.idles < 2 && turnBusy) jumpAwait.passed = false; else jumpUnsure(); }   // (another turn has begun since: its end is the second one, jumpNamed)
  const over = awaitingStart && openers.length > 0 && openers.every((x) => x.gone);
  openers = openers.filter((x) => !x.gone); for (const d of uncounted()) d.line = '';   // (a picture may stand in them)
  if (over) turnBusy = awaitingStart = false;
  if (cliOwesTurn && !handed.length) cliOwesTurn = false;
  if (over && handed.some((h) => !unsure(h)) && !stopping) cliOwesTurn = true;   // one handed over behind it starts the next
  if (over && !cliOwesTurn) saysIdle();
  goOn();
}
/** the record of one that had opened a turn: a message handed into one has its own already */
function keepDoubt(d, via) {
  const c = copies.get(d.id), line = c ? c.line : copyLineOf(lineOf(d.line), d.id, new Date(d.at).toISOString(), d.uuid || null), { copy, note } = keptCopyOf(line, d.id);
  if (note) log(`handed records: ${d.id}: ${note}`);
  if (!c) KC.dropFiles(KEPT_DIR, unnamedNow(KC.namesToDrop(line, [...copies.values()].filter((x) => !x.settled).map((x) => x.line))));
  HR.set(d.id, { msgId: d.id, cliUuid: d.uuid || null, copy, cli: null, state: 'handed', at: d.at, settledAt: 0, via });
}
/** …and one that waits there after all is drawn by its copy again: back at the buffer's end, where it has left it meanwhile (the file may still hold it further up: written whole, soon) */
function layAgain(id) { const c = copies.get(id); if (c && !c.settled && !buffer.includes(c.line + '\n')) { ringEdited = true; laid(c.line); schedulePersist(); } }
/** THE PROGRAM NAMES A MESSAGE: it has it. By the stamp: a word on its queue (`command_lifecycle`, an interrupt's answer), the names a turn says of itself (`user_message_uuids`), a record of the message itself. One that
 *  cannot be named (a command bears no stamp; a CLI before 2.1.307 writes no names) is answered as a turn begins or ends that names nobody, where nothing else was given since; and at the word that a compaction runs: that one begins no turn of a message */
function noteNames(msg) {
  const init = msg.type === 'system' && msg.subtype === 'init', still = msg.type === 'control_response' && msg.response && msg.response.response ? msg.response.response.still_queued : null, queue = msg.type === 'command_lifecycle' || Array.isArray(still);
  const carried = msg.type === 'attachment', begins = init || msg.type === 'result', compacts = msg.type === 'system' && msg.subtype === 'status' && msg.status === 'compacting', open = doubts.size > 0 || openers.some((x) => x.gone);
  const says = queue ? still || [msg.command_uuid] : carried ? [msg.attachment && msg.attachment.source_uuid] : msg.type === 'user' ? (open ? [msg.uuid] : []) : Array.isArray(msg.user_message_uuids) ? msg.user_message_uuids : [];
  for (const u of says) if (typeof u === 'string' && u) { cliNamed.delete(u); cliNamed.add(u); }
  while (cliNamed.size > NAMES_KEEP) cliNamed.delete(cliNamed.values().next().value);
  if (!open) return;
  if (init && awaitingStart && handed.length && says.length && !openers.some((x) => x === BEGUN || says.includes((lineOf(x.line) || {}).uuid))) {   // not the turn that was waited for: that of a message handed over behind it. It joins no turn
    const ran = handed.filter((h) => says.includes(uuidOf(h.msgId))), ids = ran.map((h) => h.msgId);
    for (const h of ran) handed.splice(handed.indexOf(h), 1);
    if (ids.length) { record('input_handover', { state: 'own-turn', msg_ids: ids }); settleCopies(ids); }
  }
  for (const d of [...doubts.values()]) {
    if (d.of) { if (d.uuid && says.includes(d.uuid)) sure(d); continue; }
    if (d.uuid && says.includes(d.uuid)) { cameAfterAll(d, carried || (queue && (msg.state === 'started' || msg.state === 'completed') && turnBusy && !awaitingStart) ? 'joined' : queue ? 'waits' : 'runs'); continue; }
    if (init && d.behind && says.some((u) => d.behind.has(u))) { d.passed = true; d.behind = null; }   // that program takes its input in its order: one that went behind this one has its turn, and this one was not named
    if (d.opens && begins && !says.length && (!d.uuid || !initNamesSeen) && !handed.length) cameAfterAll(d, 'runs');
    else if (d.opens && compacts && !d.uuid) cameAfterAll(d, 'runs');
    else if (begins) d.opens = false;   // a turn that is not its own: the next one says nothing of it either
  }
}
/** IT CAME AFTER ALL: the mark goes. `runs`: a turn of its own · `joined`: into the turn that runs, «Steered» · `waits`: that program has it and has not taken it: handed again, by the rules of `handed`,
 *  and where no turn runs it owes it one. One that a Stop had kept is that again, and one that is named as waiting while a Stop's window stands is among what that Stop kept: its turn is stopped too */
function cameAfterAll(d, how) {
  doubts.delete(d.id); cameThere(d.line);
  const stops = how === 'waits' && !!stopping && (!!d.row || d.kept); if (stops) { stopping.kept.push(d.id); stopping.held++; d.kept = true; }
  if (how === 'waits' && !d.kept && !turnBusy && !stopping) { cliOwesTurn = true; armBound(); }
  if (how === 'waits') layAgain(d.id);
  if (d.kept && how !== 'runs') { if (!stops) unreadKept.push(d.id); }   // (else: as that window closes, settleStopCopies)
  else if (d.row && how === 'waits') handed.push(Object.assign(d.row, { phase: 'handed' }));
  else if (how !== 'waits') settleCopies([d.id]);   // one that waits there for a turn of its own: at that turn's init (startingCopies)
  const state = how === 'runs' ? 'own-turn' : d.kept ? 'kept' : !d.row ? 'own-turn' : how === 'waits' ? 'handed' : 'landed';
  if (d.said || state === 'kept' || (d.row && state !== 'handed')) record('input_handover', { state, msg_ids: [d.id], via: 'link' });
}
/** the kinds a line is asked for (read once, `lineOf`): a person's own message, by its id and with no origin; a Stop, a person's or VibeSpace's own; an answer that says yes; a rewind; a line that nobody pressed */
const lineOf = (line) => { try { return JSON.parse(line); } catch { return null; } };
const isPersons = (o) => !!o && o.type === 'user' && typeof o.webui_msg_id === 'string' && !!o.webui_msg_id && !(typeof o.webui_origin === 'string' && o.webui_origin);
const isStop = (line) => { if (line.length > 4096 || !line.includes('"interrupt"')) return false; const o = lineOf(line); return !!o && o.type === 'control_request' && !!o.request && o.request.subtype === 'interrupt' && !isAsk(o); };   // (a jump's own is no Stop: askStop)
const isAllow = (o) => !!o && o.type === 'control_response' && !!o.response && !!o.response.response && o.response.response.behavior === 'allow';
const isRewind = (o) => !!o && o.type === 'control_request' && !!o.request && /^rewind_/.test(String(o.request.subtype));
const isJumps = (o) => !!o && o.type === 'user' && o.webui_origin === 'jump' && !!o.uuid;   // a jump's message on its way over a link (its goal's clearing bears no stamp)
const isNobodys = (o) => !!o && o.type === 'user' && !!o.webui_origin && o.webui_pressed !== true;
/** …and one with which the person goes on: a message, a command, a goal, a pressed continue, a rewind. Not an answer, a mode or a model: those say nothing of what is to run (and of a request nothing says who made it) */
const goesOn = (o) => isRewind(o) || (!!o && o.type === 'user' && !isNobodys(o));
/** the end alone of this line was to go first (sayCut), and now the line itself goes: again, or back */
function dropEnd(line) { if (endOwed !== line) return; endOwed = null; const i = inputQueue.indexOf(''); if (i >= 0) inputQueue.splice(i, 1); }
/** so much of that attach's input came to that machine: what did not is given again before what came later, by its kind (goAgain) */
function countArrived(f, arrived) {
  f.arrived = arrived;
  const rows = f.rows.concat(f.again.splice(0).filter(outOfLine)).sort((a, b) => a.end - b.end);
  f.took = arrived; f.rows = went(rows, arrived);
  const past = pastOf(rows, arrived), bare = rows.find((r) => r.end - arrived === 1 && r.size > 1), whole = (r) => r.end - r.size >= arrived;
  for (const r of past) dropEnd(r.line);
  const { goes, back, stopped } = goAgain(f, past.filter(whole)), torn = past.find((r) => !whole(r));
  if (past.length) log(`input ${f.id}: ${arrived} of ${f.at} bytes arrived on that machine: ${goes} line(s) go again${torn ? ', one was cut in two' : ''}`);
  if (torn && stopped && isPersons(lineOf(torn.line))) back.unshift(torn.line); else if (torn) sayCut(torn.line, torn.end - arrived);
  if (bare && endOwed !== bare.line) sayCut(bare.line, 1);
  if (back.length) backAtStop(back);
  for (const d of doubts.values()) if (d.of === f && f.rows.some((r) => r.line === d.line)) sure(d);   // (one that goes again stays in doubt till it does)
  lastWord(f, arrived);   // B-fd49: where a Stop still asks for that attach's last word, this is a better one
}
/** …and that count behind the silence for which this attach was given what waits (openFeed): what did not arrive cannot go in its place any more. It is said by its kind, a person's message is back in the box */
function countLate(f, arrived) {
  const past = pastOf(f.rows, arrived);
  f.arrived = f.took = arrived; f.rows = went(f.rows, arrived);
  log(`input ${f.id}: that machine answers late: ${arrived} of ${f.at} bytes arrived there, ${past.length} line(s) did not`);
  for (const r of past) { dropEnd(r.line); if (r.line) refuseLine(r.line, 'unread'); else if (!feed.at) sendChild(r.line); }   // (an end alone: whatever was given since has ended that line)
  for (const r of f.rows) { cameThere(r.line); const d = doubts.size ? doubts.get((lineOf(r.line) || {}).webui_msg_id) : null; if (d) cameAfterAll(d, 'waits'); }
  if (past.length) goOn();
}
/** that machine's answer about one of them, and its later word (`code`) that what waited there will never be taken */
function arrivedThere(name, arrived, taken, code) {
  const f = oldFeeds.find((x) => x.id === name);
  if (!f) return;
  feed.asks.delete(name);
  if (f.arrived === null) (f.silent ? countLate : countArrived)(f, arrived);
  f.rows = f.rows.filter((r) => Math.min(r.end, arrived) > taken);
  if (code) { f.lostAfter = taken; f.code = code; for (const r of f.rows) dropEnd(r.line); }
  if (code === 'over') return;
  if (code || !f.rows.length) oldFeeds = oldFeeds.filter((x) => x !== f);
  if (code) sayUnread(f);
}
let refusedFlush = null, openedBack = false;   // `openedBack`: one of them had opened a turn
/** r14967 C4: the person's messages refused since the last flush — ONE queue_dropped a cause (one toast), at the loop's next turn or at
 *  the wrapper's end (finalize), whichever comes first. Where one of them had opened a turn and nothing runs or goes on in its place, that turn is over */
function flushRefused() {
  if (refusedFlush) { clearImmediate(refusedFlush); refusedFlush = null; }
  for (const why of ['held', 'exit', 'unread']) {
    const rows = refusedRows[why].splice(0, refusedRows[why].length);
    const acts = lostActs[why]; lostActs[why] = 0;
    if (rows.length || acts) record('queue_dropped', { ...(why === 'exit' && rows.length ? LEFT.ends(rows) : droppedRecordFor(rows, { dropId: `${process.pid}-${++dropSeq}`, turnId: null })), by: why, ...(acts ? { acts } : {}) });
  }
  noteLeft();   // their record is kept
  const over = openedBack && !turnBusy && !cliOwesTurn && !(stopping && stopping.held); openedBack = false;
  if (over) saysIdle();
}
/** A TURN WHOSE OPENING MESSAGE CAME BACK is over, and no CLI says so: the state word is said here (row B-a134). A hub that heard one from this
 *  conversation takes a turn for over at that word alone; one that heard none is not told one its CLI does not say. NOT where the CLI's own last word is a
 *  busy one: a helper of an earlier turn still works, or asks for a permission, and the CLI says its idle itself when that is over. One that has said no word yet, as behind a jump's kill (null), is not busy: the word is said, so this asks
 *  for the two busy ones and never for «idle». `webui_unsent`: nothing
 *  of that turn reached the CLI, so it left nothing running */
function saysIdle() { if (stateProven && cliState !== 'running' && cliState !== 'requires_action') record('system', { subtype: 'session_state_changed', state: 'idle', session_id: convId, webui_unsent: true }); }
/** a line that was to open the turn is taken back before the CLI began it: with the last of them the opening goes → did it? */
function takeOpeningBack(line) {
  const at = awaitingStart ? openers.findIndex((x) => x.line === line) : -1;
  if (at < 0) return false;
  openers.splice(at, 1);
  if (openers.length) return false;
  turnBusy = false; awaitingStart = false;
  return true;
}
/** a person's message that goes back into the box without having reached the CLI, as far as is known here: its copy settled and its kept files gone
 *  (as at a Stop's drop); a hand-over its accepted write counted ends, and its record with it (`via`: what gave the message back). A Stop that counted it
 *  among what the CLI holds counts it no more: that Stop's window would wait for a turn that never comes, and the message would be said read once it is
 *  over → its row for the put-back */
function neverReached(o, via) {
  const mid = o.webui_msg_id;
  doubts.delete(mid);
  const si = startingCopies.indexOf(mid); if (si >= 0) startingCopies.splice(si, 1);
  const hi = handed.findIndex((h) => h.msgId === mid); if (hi >= 0) handed.splice(hi, 1);
  takeKept(mid);
  if (via === 'stop' || via === 'held') endTakenBack([mid], via);   // «unread» and «exit»: that record's own word ends it (noteHandWord)
  settleCopies([mid]);
  return { id: '', msgId: mid, ts: Date.now(), text: frameText(o), attachments: frameAttachments(o) };
}
/** a message's WHOLE text: its record has a long one in it, the history's line only its head and the name of a file, read back here before that file goes with the message (settleCopies) */
const wordsOf = (id) => lineOf((HR.get(id) || {}).copy || '') || lineOf(keptCopyOf((copies.get(id) || {}).line || '', id).copy);
/** a turn is to begin with a line of ours, and has not said its first word. Not where one runs already and a line went into it (BEGUN: a goal that is set or cleared meanwhile) */
const unbegun = () => awaitingStart && !openers.includes(BEGUN) && openers.some((x) => x.line && !x.gone);
/** the person's own among them, as rows for the box (read once each: a line may hold pictures). Not a command that was typed: it may be what ended the program */
const openerRow = (x) => { if (x.row === undefined) { const o = lineOf(x.line); x.row = isPersons(o) && !isCommandFrame(o) ? { id: '', msgId: o.webui_msg_id, ts: x.at || null, text: frameText(o), attachments: frameAttachments(o) } : null; } return x.row; };
/** THE PROGRAM ENDED BEFORE ITS TURN'S FIRST WORD (主开发 r18857): the hooks on a prompt run before that word, and the program writes the message down behind them. So nobody read it, and no file has it. A person's words go
 *  into the same record as those that waited behind it, in front of them. One that was sent again has a record of its own, which has told what became of it */
function openerBack() {
  if (idSaid) noteConvId(idSaid);   // where nothing was asked within the bound
  const behind = (behindIt.length ? behindIt : behindOpener()).filter((h) => handed.includes(h)), of = ownTurn.splice(0).concat(unbegun() ? openers.splice(0) : []);
  if (convId) {
    unreadBack(of, 'exit');   // in the order of typing
    for (const h of behind) { const o = wordsOf(h.msgId); if (o) { refusedRows.exit.push(neverReached({ ...o, webui_msg_id: h.msgId }, 'exit')); log(`…nor ${h.msgId}, handed over behind it: back into the input box`); } }
    return;
  }
  // a program that never named its conversation, in no line of its own (row B-fea9): nobody can resume it, so there is no box. Its card says that it was not delivered
  const ids = of.filter((x) => x.line && !x.gone).map(openerRow).filter(Boolean).map((r) => r.msgId).concat(behind.map((h) => h.msgId));
  if (ids.length) record('input_handover', { state: 'undelivered', msg_ids: ids, via: 'exit' });
}
function unreadBack(list, why) {
  for (const x of list) {
    const o = x.line && !x.gone ? lineOf(x.line) : null, r = isPersons(o) ? HR.get(o.webui_msg_id) : null;
    if (!isPersons(o) || (why === 'exit' && isCommandFrame(o)) || (r && r.state !== 'handed')) continue;
    refusedRows[why].push(neverReached(o, why));
    log(`the CLI ended before it had read the person's message ${o.webui_msg_id}: it goes back into the input box`);
  }
}
/** THE PROGRAM NEVER READ THEM (row B-2f5a, above): what the cut turn was opened with, `names`: the stamps its own word gives (null: a program that writes none, so all of `lines`; none at all of one that does: nothing that bears a stamp is ours, but a command, which it may not name). A person's words go back into
 *  the box, their pictures with them out of the message's own card (src/server/draft-pictures.js), the bubble marked as one that had begun when the Stop cut it off; so does a message that this Stop counted among what
 *  the program holds. Another agent's goes back to the hub (jumpBack), a goal's clearing gives the goal its place again; a line of VibeSpace's own that carries nobody's words ends here */
function neverChecked(names, lines, entry, prompts = [], began = startedThere) {
  const mine = (o) => !names || !o.uuid || names.includes(o.uuid) || (!names.length && isCommandFrame(o)), rows = [], given = new Set(), known = new Set(); let bare = 0;
  const back = (o) => {
    const id = o.webui_msg_id, r = HR.get(id); if (given.has(id)) return; given.add(id);
    if (r && rankOf(r) < RANK.undelivered) r.state = 'handed';   // a record that is open under any mark («Not confirmed» too) ends here (endTakenBack)
    rows.push({ ...neverReached(o, 'stop'), started: true });
  };
  for (const line of lines) {
    const o = lineOf(line); if (!o || !mine(o)) continue;
    known.add(o.uuid); if (!o.uuid) bare++;
    const e = entry && entry.line === line ? entry : heldJumpOf(line);
    if (isPersons(o)) back(o);
    else if (e && e.jump) { if (e === jumpAwait) jumpAwait = null; jumpBack(e, 'a Stop dropped it before it ran', 'stop'); }
    else if (e && e.goalWas) restoreGoal(e);
    else if (o.webui_origin) log(`a line of VibeSpace's own (${o.webui_origin}) was stopped before its prompt was checked: it carries nobody's words`);
    else log('a goal that was typed was stopped before its prompt was checked: it stands in the bar, and the program may not have it');
  }
  for (const id of new Set([...(stopping ? (stopping.kept || []).concat(stopping.riding || []) : []), ...handed.map((h) => h.msgId)])) {   // …handed over before the Stop: the program had begun their turn
    if (!id || !(names || []).includes(uuidOf(id))) continue;
    known.add(uuidOf(id)); if (given.has(id)) continue;
    const o = wordsOf(id); if (o) back({ ...o, webui_msg_id: id });
  }
  for (const u of (names || []).filter((x) => !known.has(x))) {   // …one that went on a link that died, and that nothing waits for any longer (sayDoubts): its record has the words
    const r = [...HR.values()].find((x) => x.cliUuid === u && x.copy), o = r && wordsOf(r.msgId); if (o) { known.add(u); back({ ...o, webui_msg_id: r.msgId }); }
  }
  const others = (names || []).filter((x) => !known.has(x)).length - bare;   // (a line of ours with no stamp may be named by one the program gave it)
  const beside = began.filter((u) => !known.has(u) && !(names || []).includes(u) && !lines.some((l) => l.includes(u))).length;   // …of which the program said «started», and no line of ours is it
  if (others > 0 || !known.size) record('prompt_cut', { n: Math.max(1, others, beside), ...(prompts.length ? { prompts } : {}), read: promptsRead });   // it came by the program's own inbox: the hub, which posted it, gives it back (src/server/conversation-deliver.js notePromptCut)
  if (!rows.length) return;
  record('queue_dropped', droppedRecordFor(rows, { dropId: `${process.pid}-${++dropSeq}`, turnId: null }));
  log(`stopped before its prompt was checked: ${rows.map((r) => r.msgId).join(', ')} never read, back in the input box`);
}
/** A STOP BEFORE THE PROGRAM HAS TAKEN THE MESSAGE UP (row B-2f5a, recorded): it would be answered and stop nothing. So it waits for that word (`started`, a hook that begins, the first word), a matter of
 *  milliseconds. EARLY_STOP_MS for a program that says none of them, counted from the first thing it says; EARLY_SILENT_MS where it says nothing at all: one that is only starting reads neither line yet. The hub's second
 *  step, two seconds behind a Stop that was heard, ends the program: it waits meanwhile (`meta.stopWaits`, src/adapters/claude-code.js postInterrupt).
 *  OVER A LINK it goes at once: its place behind the message is what says, once a link has died, what goes again and what comes back into the box (goAgain, staysThere), and the hub has no second step there. Where the
 *  program swallows it, its answer says so, and it goes once more at the word, as here (noteBegins: `again`) */
const EARLY_STOP_MS = 500, EARLY_SILENT_MS = 10000;
function holdEarlyStop(line, again = false) {
  if (begins || !unbegun() || (OFFSET_MODE && !again)) return false;
  const prior = earlyStop;
  if (prior) { if (prior.id) record('control_response', { response: { subtype: 'success', request_id: prior.id }, webui_note: 'folded into the one interrupt that waits for the turn to begin' }); }
  earlyStop = { line, id: (lineOf(line) || {}).request_id || null, bound: prior ? prior.bound : null, heard: !!(prior && prior.heard) };
  if (prior) return true;   // …within the first one's bound: a second press is no reason to wait longer
  meta.stopWaits = true; scheduleMeta();
  earlyClock();
  log('a Stop before the CLI has taken the message up: it waits for that word (written now it would stop nothing)');
  return true;
}
function earlyClock() {
  if (!earlyStop) return;
  clearTimeout(earlyStop.bound);
  earlyStop.bound = setTimeout(() => earlyGoes('no word that the turn has begun'), earlyStop.heard ? EARLY_STOP_MS : EARLY_SILENT_MS);
  if (earlyStop.bound.unref) earlyStop.bound.unref();
}
function dropEarly() { clearTimeout(earlyStop.bound); earlyStop = null; delete meta.stopWaits; meta.stopWentAt = Date.now(); scheduleMeta(); }
function earlyGoes(why) {
  if (!earlyStop) return;
  const { line } = earlyStop; dropEarly();
  stopGoes(line);
  log(`the Stop goes now (${why})`);
}
/** …and its turn is over with none of these words: there is nothing left to stop, and what comes next is not to be stopped for it */
function earlyOver() {
  const { id } = earlyStop; dropEarly();
  if (id) record('control_response', { response: { subtype: 'success', request_id: id }, webui_note: 'the turn it was for had ended' });
  log('the Stop that waited is answered: its turn ended before it began');
}
/** an interrupt goes to the program: until its turn says its first word or its end, a hook that is cancelled was cancelled by it */
function stopGoes(line) { stopOut = true; return sendChild(line); }
/** what the program says while a turn is to begin: has it taken the message up? */
function noteBegins(msg) {
  if (!awaitingStart) return;
  if (msg.type === 'command_lifecycle' && msg.state === 'started') { begins = true; earlyGoes('the CLI has taken the message up'); return; }
  // an interrupt that came too early all the same: answered, and the message still listed. It stopped nothing: once more, at the word
  const r = msg.type === 'control_response' && msg.response && msg.response.response, still = r && Array.isArray(r.still_queued) ? r.still_queued : [];
  if (stopOut && !begins && stopping && unbegun() && still.some((u) => openers.some((x) => (lineOf(x.line) || {}).uuid === u))) { stopOut = false; holdEarlyStop(JSON.stringify({ type: 'control_request', request_id: `vs-stop-again-${process.pid}-${++handSeq}`, request: { subtype: 'interrupt' } }), true); }
  if (earlyStop && !earlyStop.heard && msg.type !== 'control_response') { earlyStop.heard = true; earlyClock(); }
}
/** STOP, WHILE THE LINK TO ITS MACHINE IS DOWN (row B-a134): the person's messages that wait for it (inputQueue, and what an attach that ended without
 *  a word had been given: neverStood) go back into the box with the held ones, each at the place where it was typed; an Allow, and a line of VibeSpace's
 *  own that nobody pressed, are taken off, as in goAgain (主开发 r18329, r18359): it would begin a billed turn only to be stopped. Everything else that waits stays,
 *  the end that a line on that machine still lacks (endOwed) too. Where one of them had opened the turn, no CLI will say that turn's end: it is said
 *  here, as the CLI says a stopped one's: its `result`, then the state word (dropHeldForStop) */
function takeWaitingBack() {
  if (feed.heard && remoteExited === null) neverStood(feed);   // …not before its last words: they may say that it took the line
  const rows = [], stays = [];
  let opened = false;
  for (const line of inputQueue.splice(0, inputQueue.length)) {
    let o = null; try { o = JSON.parse(line); } catch { }
    if (!isPersons(o)) { if ((isAllow(o) || isNobodys(o)) && remoteExited === null && !feed.again.some((r) => r.line === line)) { opened = takeOpeningBack(line) || opened; refuseLine(line, 'unread'); } else stays.push(line); continue; }   // (of one whose write failed it is not known yet whether it went)
    const at = feed.again.findIndex((r) => r.line === line), failed = at < 0 ? null : feed.again.splice(at, 1)[0];   // in the box now: what the attach still says of its bytes is not for this one
    const known = feed.lostAfter !== null ? feed.lostAfter : feed.took;
    if (failed && known === null && !feed.heard) { askLast(feed, { ...failed, id: o.webui_msg_id }); continue; }   // B-fd49: whether it went is not known yet
    if (failed && staysThere(feed, failed, known, feed.lostAfter !== null && feed.code !== 'input-full')) continue;   // …but one that program took, by its own count, is there: neither given back nor sent again (sayUnread)
    opened = takeOpeningBack(line) || opened;
    const copy = copies.get(o.webui_msg_id);
    rows.push({ ...neverReached(o, 'stop'), n: copy && copy.n || 0 });   // none: typed while nothing ran, before all that is held
  }
  inputQueue.push(...stays);
  if (rows.length) owedOnStop(() => log(`interrupt: ${rows.length} message(s) that waited for the link go back into the input box`));
  return { rows, opened };
}
/** A STOP BEHIND A MESSAGE WHOSE WRITE FAILED (row B-fd49). A write of several lines fails whole, the ones that went on the link with it, and only that attach's last word says which went. Given back
 *  at once, such a message was in the box and ran there too. So it waits for that word, ASK_MS at most: neither in the box nor given to the next attach. The Stop itself goes at once. No word in that
 *  time, or that attach's end without one: it comes back, as ever. Counted from the first Stop: a second one finds it here already */
const ASK_MS = DEAD_READ_MS + 500, askedRows = [];   // the lines that are asked for, each with its attach (`of`), the oldest first
function askLast(f, row) {
  askedRows.push({ ...row, of: f });
  if (!f.askedBound) f.askedBound = setTimeout(() => lastWord(f, null), ASK_MS);
  owedOnStop(() => log(`interrupt: a message whose write failed waits for that attach's last word, ${ASK_MS} ms at most`));
}
/** THE ONE JUDGE OF A LINE WHOSE WRITE FAILED, so many bytes of its attach gone (`null`: it said none): is it that program's? What went whole is. One that lacks nothing but its own end is too (giveAgain).
 *  IT DOES NOT ONLY JUDGE: it gives that owed end its place, first into the next attach (`endOwed`, sayCut), where that one was given nothing yet; so a line is asked about ONCE. One that was given
 *  something has ended the line: the agent there puts a line end before the first word of another link (src/agentd/attach-roads.js; an older agent joins the two lines). `closed`: that program takes
 *  nothing more, so its end cannot follow */
function staysThere(f, r, went, closed) {
  if (went === null || r.end - went > 1 || (r.end > went && closed)) return false;
  if (f.lostAfter === null && f.said === null) f.rows.push(r);   // B-4816: it went; that it arrived is asked with the next attach
  if (r.end > went && (f === feed || !feed.at)) { endOwed = r.line; inputQueue.unshift(''); if (f !== feed) flushQueue(); }
  return true;
}
/** …that word. What went stays there, the Stop's own to end: one handed into the turn that ran is named among the kept ones now, and not before (dropHeldForStop), unless it was read meanwhile.
 *  What did not go comes back */
function lastWord(f, went, closed = false) {
  const mine = askedRows.filter((r) => r.of === f), back = [], keptIds = [];
  if (!mine.length) return;
  clearTimeout(f.askedBound); f.askedBound = null;
  for (const r of mine) {
    askedRows.splice(askedRows.indexOf(r), 1);
    if (!staysThere(f, r, went, closed)) { back.push(r.line); continue; }
    log('…that message went on the link: it stays with the Stop');
    if ([stopping && stopping.kept, stopping && stopping.riding, unreadKept].some((ids) => ids && ids.includes(r.id))) keptIds.push(r.id);
  }
  if (!back.length && !keptIds.length) return;
  if (back.length) log(`…${back.length} message(s) did not go${went === null ? ', as far as is known' : ''}: back into the input box`);
  backAtStop(back, keptIds);
}
/** a person's messages that a Stop gives back later than in its own moment, and the ones it is known by now to have kept */
function backAtStop(back, keptIds = []) {
  const opened = back.filter(takeOpeningBack).length > 0;
  record('queue_dropped', { ...droppedRecordFor(back.map((l) => neverReached(JSON.parse(l), 'stop')), { dropId: `${process.pid}-${++dropSeq}`, turnId: null }), ...(keptIds.length ? { kept: keptIds.length, keptIds } : {}) });
  if (opened) endUnsent();
  goOn();
}
/** that turn is over, and no CLI will say so: both words, as endKilledTurn */
function endUnsent() {
  record('result', { subtype: 'error_during_execution', is_error: true, session_id: convId });
  saysIdle();
}
function refuseLine(line, why) {
  if (line === '' && endOwed !== null) { line = endOwed; endOwed = null; }   // B-4f35: the end of a line that went but for it was not taken either: that line never ran
  let o = null; try { o = JSON.parse(line); } catch { o = null; }
  const kind = o && typeof o.type === 'string' ? o.type : 'unreadable';
  const cause = why === 'held' ? `the held input is at its bound of ${HELD_MAX}` : why === 'unread' ? 'the agent did not take it in' : 'the CLI has ended';
  const origin = o && typeof o.webui_origin === 'string' ? o.webui_origin : '';
  if (takeOpeningBack(line) && why !== 'exit') { openedBack = true; if (!refusedFlush) refusedFlush = setImmediate(flushRefused); }   // C1; the CLI's own end is the end of its turn
  if (kind === 'user' && origin === 'jump') {
    const entry = heldJumpOf(line);
    if (entry) {
      if (entry === jumpAwait) jumpAwait = null;
      jumpBack(entry, why === 'held' ? 'the agent could not hold it while it restarted or reconnected' : why === 'unread' ? 'the agent did not take it in' : 'its CLI ended before it was written', why === 'exit' ? 'ended' : why === 'unread' ? 'link' : 'held');   // C2; r18712: `link`
      log(`input refused (${cause}): a jump's message — its words back to its sender`);
      return;
    }
  } else if (isPersons(o)) {
    const mid = o.webui_msg_id;
    refusedRows[why === 'held' || why === 'unread' ? why : 'exit'].push(neverReached(o, why));
    if (!refusedFlush) refusedFlush = setImmediate(flushRefused);
    log(`input refused (${cause}): the person's message ${mid} put back into the input box`);
    return;
  } else if (JUMP_THERE && isAsk(o)) { askLost(line, why); return; }
  else if (kind === 'control_request' && typeof o.request_id === 'string' && o.request_id) {
    record('control_response', { response: { subtype: 'error', request_id: o.request_id, error: why === 'held' ? 'Not sent: the agent was restarting or reconnecting and could not hold this request.' : why === 'unread' ? 'Not sent: the agent did not take it in.' : 'Not sent: the agent has ended.' } });   // C4: plain words
    log(`input refused (${cause}): the control request ${o.request_id} answered as failed`);
    return;
  }
  const act = OFFSET_MODE && (kind === 'control_response' || (kind === 'user' && !origin));   // B-4f35: an answer, or words that carry no id (a goal, a command); the hub's own clear of a goal names its origin
  if (act) { lostActs[why === 'held' || why === 'unread' ? why : 'exit']++; if (!refusedFlush) refusedFlush = setImmediate(flushRefused); }
  log(`input refused (${cause}): a ${origin ? origin + ' ' : ''}${kind} line not written — ${act ? 'counted for the person' : 'said here only'}`);
}
/** a line that cannot go now waits for the CLI, or the attach, that takes it: HELD_MAX of them */
function waits(line) {
  if (inputQueue.length >= HELD_MAX) { refuseLine(line, 'held'); return false; }   // r14953 (item 5): the NEW line refused and said — an older held line is never dropped
  inputQueue.push(line);
  log(`queued input while disconnected (${inputQueue.length} pending)`);
  return true;
}
function flushQueue() {
  if (feed.holds || !inputQueue.length) return;
  log(`flushing ${inputQueue.length} queued input line(s)`);
  for (const l of inputQueue.splice(0, inputQueue.length)) if (JUMP_THERE && isAskLine(l)) askLost(l); else sendChild(l);
}
/** → whether it TOOK the line: written, or held for the CLI that takes it (r14967 C1) — a refused line was said by its kind */
function sendChild(line) { // line WITHOUT trailing \n
  if (OFFSET_MODE && remoteExited !== null && inputQueue.length < HELD_MAX) { inputQueue.push(line); return true; }   // B-4f35: that program's last line is here, nobody there takes one any more: it waits for this wrapper's own end (finalize)
  if (child && !childDead && child.stdin && child.stdin.writable && !jumpRestart) {   // r13983 N4: through a kill's restart every line waits, written after the stored settings
    const f = feed;
    if (f.holds) return waits(line);   // B-4f35: that link does not stand yet
    if (OFFSET_MODE && f.wait >= HELD_MAX) { refuseLine(line, f.stood ? 'unread' : 'held'); return false; }   // B-4f35: the program there does not read (or the link is not up yet), and this many lines wait here already
    const size = OFFSET_MODE ? Buffer.byteLength(line) + 1 : 0, end = f.at += size; f.wait++;
    // 主开发 r8121: the write's OWN callback says a failed write (an input already gone: EPIPE) — remote, the line goes back to the queue
    // the reconnect flushes; through a kill's restart, to the held list for the new CLI; at the bound, refused «held»; local, refused
    // «exit», said by its kind (r14967 C3). Never the wrapper's own end with a stack
    try { child.stdin.write(line + '\n', (err) => {
      f.wait--;
      if (f.said !== null) { if (end > f.said) { notTaken(f, line, end); if (f.why === 'unread') goOn(); } return; }   // B-4f35: that machine has said where its input stopped
      if (OFFSET_MODE && f.took !== null && f.lostAfter === null && end - size < f.took) { if (end - f.took <= 1) f.rows.push({ line, end, size }); if (end > f.took) sayCut(line, end - f.took); return; }   // …or how much of it went: this line went, or was cut in two
      if (!err) { if (OFFSET_MODE) { if (f.took !== null && f.lostAfter === null) inputQueue.push(line); else noteFed(f, line, end, size); } return; }
      const waits = (OFFSET_MODE || jumpRestart) && !shuttingDown;
      const requeue = waits && inputQueue.length < HELD_MAX;
      log(`child input: ${(err && (err.code || err.message)) || err} — ${requeue ? (jumpRestart ? 'the line waits for the new CLI' : 'the line is queued for the reconnect') : shuttingDown ? 'left to the wrapper\'s end' : 'refused, said by its kind'}`);
      if (requeue) { inputQueue.push(line); if (OFFSET_MODE) f.again.push({ line, end, size }); }
      else if (!shuttingDown) refuseLine(line, waits ? 'held' : 'exit');
    }); return true; } catch {}
  }
  if (OFFSET_MODE || jumpRestart) { // queue while the pipe is down — flushed after reconnect (r13973 J3: and through a kill's restart — flushed into the NEW CLI)
    return waits(line);
  }
  refuseLine(line, 'exit');   // r14953 (item 5)'s sibling: the CLI has ended or its input is gone (no restart, no remote) — said by its kind
  return false;
}

// ── THE PROMPT QUEUE (2.369.354 — the head of this file says why) ──
// A record THIS wrapper says: a top-level JSON line into the history buffer AND
// onto stdout, exactly like a CLI line (the server's claude consumer passes it
// to the normalizer; the put-back door reads `queue_dropped` at its gate).
// B-5a4d (the coordinator's law 2026-11-20, the stores' own): WHAT THE NEXT LIFE NEEDS TO DRAW A PERSON'S HELD MESSAGE IS ON DISK
// BEFORE THE PAGE IS TOLD. A hub that restarts reads this file ONCE (src/server/boot-restore.js) and a held copy never rides stdout
// (recordPersonFrame), so the queue's own records — a hold, an edit, a removal, a hand-over, a drain, Stop's drop — are written
// THROUGH (the copy beside them with them) before they are said. Since the said journal every line is appended before that, theirs too;
// the whole file is written first where that append fails, or where a copy was changed in its place (onDisk; row B-f955).
const DURABLE_RECORDS = new Set(['queue_changed', 'queued_input', 'queue_op_result', 'queue_dropped', 'input_handover', 'queue_settle', 'rewind_out']);
function persistNow() {
  if (writeTimer) { clearTimeout(writeTimer); writeTimer = null; }
  persistBuffer();
}
// ONE WRITE PER INPUT (its readers): a chunk of the CLI's stdout, or a chunk of stdin, is handled whole — every interrupt it owes
// the CLI goes out INSIDE it, as before — then the file is written ONCE if a line in it changes what the conversation is, and only
// then are its lines said upward, in their order. On disk before said; never N full rewrites before a Stop reaches the CLI, nor one
// between an interrupted result and the follow-up's init that is interrupted in the same tick.
// r5172 (主开发; test-claude-steer-chrome §A ③'s hosted red): THE STOP REACHES THE CLI FIRST. While a Stop's drop runs (handedAfterStop),
// the handed records' synced write is owed (handedDue) and made at the batch's end — after the interrupt went to the CLI and before any
// line of the batch is said, so «on disk before it is said» and «the name only after one sync» both stand; a person's Stop no longer
// waits for a disk's sync (placed: the Stop's fsync held, the tool's result carried the handed frame to the model before the Stop)
let batchDepth = 0, batchOut = [], durableDue = false, handedAfterStop = false, handedDue = false, stopOwed = [];
// law 6 (r5357, the stop-first follow): the OTHER file calls a Stop's road makes — the drop's own log line (a stat and an append), the
// unlink of the dropped frames' kept files, a receipt the Stop line asked for — are OWED (stopOwed) the same way: made at the batch's
// end, after the interrupt went to the CLI and before any line of the batch is said; outside a Stop's road each is made at once
const owedOnStop = (f) => { if (handedAfterStop) stopOwed.push(f); else f(); };
/** what joined the ring is in the file: the journal's append. Where that fails (or there is none) the whole file is written, at once for a line that changes what the conversation is (`must`), by the timer for any other;
 *  such a line also carries a copy that was changed in its place */
function onDisk(must = false) {
  const stood = !!JOURNAL && JOURNAL.flush() && JOURNAL.armed;   // a journal that was refused an append says «nothing is pending» too
  if (must && (!stood || ringEdited)) { trimBuffer(); persistNow(); } else if (!stood) schedulePersist();
}
/** a line that is never said and that the next life draws from (a held message's copy, a frame's body, an answer to a permission): behind the file like any other */
function laid(line) {
  buffer += line + '\n';
  if (JOURNAL) JOURNAL.add(line + '\n');
  if (!batchDepth) onDisk();
}
/** a line of letters, for the hub that listens now and for nobody after it: in no file. `lettersHeard`: that hub knows such a line. The one that started this program does, or it had not asked for them; the next one says so
 *  with its fence, and to one that does not (VibeSpace put back to an earlier version while this chat runs) each would be a record of a kind it does not know, ten a second */
let lettersHeard = true;
function tell(rec) { if (!lettersHeard) return; const line = JSON.stringify(rec); if (batchDepth) batchOut.push(line); else { try { process.stdout.write(line + '\n'); } catch {} } }
function say(line) { if (batchDepth) batchOut.push(line); else { onDisk(); try { process.stdout.write(line + '\n'); } catch {} } }   // B-cd4b: on disk (the journal's append) before it is said
function beginBatch() { batchDepth++; }
function endBatch() {
  if (--batchDepth > 0) return;
  // r5172 / law 6: WHAT A STOP's ROAD OWES THE DISK, after its interrupt, before a line is said — EACH IN ITS OWN GUARD: a throw never skips
  // the rest, the durable write or the saying, and the records' mark (handedDue: the Stop's drop set it, or a taken-back Send again on its
  // road) is cleared only once its write RETURNED, so a throw keeps it owed for the next batch's end. A write that fails is said as before
  if (handedDue) { let wrote = false; try { writeRecords(); wrote = true; } catch (e) { log(`handed records: the owed write threw (${(e && e.message) || e}) — still owed, the next batch's end writes it`); } if (wrote) handedDue = false; }
  for (const f of stopOwed.splice(0)) { try { f(); } catch (e) { log(`a Stop's owed file call threw (${(e && e.message) || e})`); } }
  const must = durableDue; durableDue = false;
  onDisk(must);   // B-cd4b: the input's lines in the file (ONE append) before any of them is said
  const out = batchOut; batchOut = [];
  if (out.length) { try { process.stdout.write(out.join('\n') + '\n'); } catch {} }
}
/** the line just appended changes what the conversation is: in the file before it is said (at the batch's end, or now) */
function durable() { if (batchDepth) durableDue = true; else onDisk(true); }
function record(type, fields = {}) {
  if (type === 'input_handover' || type === 'queue_dropped') noteHandWord(type, fields);   // B-5a4d's root: the verdict into its record, on disk before it is said
  const line = JSON.stringify({ type, ...fields });
  buffer += line + '\n';
  if (JOURNAL) JOURNAL.add(line + '\n');   // B-cd4b: a said line — in the file before it is said
  if (DURABLE_RECORDS.has(type)) durable(); else schedulePersist();
  say(line);
}

// THE FENCE (row B-cd4b — src/said-journal.js; the hub's half is src/server/session-stdout.js setupSessionPty `fence`): a restoring hub,
// once its attach is connected, asks `webui_fence`; the answer is in the file AT ITS PLACE before it is said, so the hub reads what was
// said between its catch-up and its connect (dtach dropped it) and nothing its live stream also brings. It rides the ring for
// FENCE_KEEP_MS — a whole rewrite in that window keeps it at its place — then leaves it; every reader ignores the record
// (src/message-manager.js KNOWN_IGNORED_RECORD_TYPES).
const FENCE_KEEP_MS = 10000;
function sayFence(id, letters) {
  lettersHeard = letters === true;
  const line = SJ.fenceLine(id);
  buffer += line + '\n';
  JOURNAL.add(line + '\n');
  say(line);
  const sofar = LETTERS?.soFar(); if (sofar) tell(sofar);   // a hub that starts in the middle of a text: no file has its beginning (row B-f955)
  const makes = LETTERS?.makes?.(); if (makes) tell(makes);   // …or of a thought, or of what a tool is handed (row B-5418)
  const t = setTimeout(() => { const at = buffer.indexOf(line + '\n'); if (at < 0) return; buffer = buffer.slice(0, at) + buffer.slice(at + line.length + 1); schedulePersist(true); }, FENCE_KEEP_MS);
  if (t && t.unref) t.unref();
}

// THE TURN GATE — the predicate that decides held vs forwarded (every number measured on 2.1.308, a local mock; the rows
// re-measured on 2.1.312, 2026-10-27, unchanged):
//   · OPENED by the wrapper itself the moment it writes a user frame to the CLI — a second frame one millisecond later
//     is held: there is no echo to race (in stream-json the CLI never echoes a prompt on stdout);
//   · OPENED by the CLI's own turn start — a top-level `system/init` said while the CLI's last state word is 'running'
//     or 'requires_action' (every turn has an init — a typed prompt, a local slash command, and the turn the CLI starts
//     by itself for a background task's notification, which has ONLY an init: the session never went idle). A STATE word
//     alone opens nothing: after the turn's result a BACKGROUND helper's permission ask says 'requires_action' (and its
//     work 'running') — no turn is running then, and the CLI takes a new prompt. An init said while idle or before any
//     state (the real CLI says nothing before its first input, fresh or resumed — measured; a stand-in may) opens
//     nothing either: a gate it opened would never close;
//   · CLOSED by the turn's top-level `result`, or 'idle'. NOT by 'idle' alone: while a BACKGROUND AGENT works the
//     session stays 'running' past the turn's result (idle comes only when that agent ends, 12 s later in the probe)
//     and the CLI takes a new prompt at once (+114 ms) — holding until idle would keep the person waiting behind
//     background work. Every user frame ends in `result` (then `idle` when nothing runs in the background);
//   · an 'idle' that arrives AFTER we wrote a frame and BEFORE that frame's turn started belongs to the turn before it
//     (`awaitingStart`): the drain writes the next frame on a result, and that turn's idle follows 1–2 ms later. A
//     `result` always ends the turn in flight (it comes before its idle, and the drain fires on it).
// A frame whose `message.content` is neither a string nor an array never opens it: the CLI ignores that frame without
// a word (no running, no result), and a gate it opened would never close.
let turnBusy = false;
let awaitingStart = false;
/** A MESSAGE THAT OPENS A TURN IS NOT READ BEFORE ITS PROMPT WAS CHECKED (row B-2f5a, 主开发 r18778). Recorded on 2.1.335 and 2.1.358 (scripts/fixtures/claude-cli/2.1.358-prompt-interrupt.json): the program says that it
 *  took it (`command_lifecycle` queued, started), runs the hooks on a prompt, and only then writes the turn's first word (its init). An interrupt read while such a hook runs cancels it (`hook_response` cancelled); the
 *  init still comes AND NAMES THE MESSAGE, the turn's result says `prompt_check: …`, and the message is in no record and in no later request: LOST. So neither «started» nor the init that names it proves that it was
 *  read. The proof against it: a hook cancelled while an interrupt of ours was out (one that runs into its own time limit is cancelled too, and its turn goes on), or the result's own word. What was lost goes
 *  back (neverChecked): a person's words into the box, as at a Stop, another agent's to that one's road.
 *    `stopOut`: an interrupt went out, and the turn it is for has not said its first word or its end since · `hookCut`: …and a hook on its prompt was cancelled · `opening`: what the turn that has just begun was opened
 *    with ({ lines, entry }), kept until the model speaks or the turn ends, for the result's word · `openEntry`: the queue's row that opens it, if one does · `begins`: the program has said that it took the message up
 *  AN INTERRUPT READ BEFORE «started» STOPS NOTHING: it is answered with success, the message listed as still queued, and the turn runs to its end. So a Stop pressed that early waits for the word (holdEarlyStop). */
let stopOut = false, hookCut = false, opening = null, openEntry = null, begins = false, earlyStop = null;
/** WHICH PROMPTS OUR OWN HOOK WAS ASKED ABOUT (主开发 r19275, r19360): it says so on its stderr by a digest of the words, and the program hands that on in the hook's answer, also of a hook that a Stop has ended. Another agent's
 *  message comes by the program's own inbox and no word of the program names it: this does. `asked`: since a turn last said its first word or ended · `read`: what the model has spoken behind since the program last rested, so what a cut
 *  that names nothing is not about. A PROMPT THAT A RUNNING TURN TAKES IN and whose hook a Stop reaches is NOT lost (recorded on 2.1.358): that turn ends, and the message has a turn of its own at once, with its hook run anew */
let promptsAsked = [], promptsRead = [];
const PROMPT_NAMED = /^vibespace-hook: prompt ([0-9a-f]{24})$/m, PROMPTS_KEPT = 20;
const spokenBehind = () => { promptsRead = promptsRead.concat((opening && opening.prompts) || [], promptsAsked.splice(0)).slice(-PROMPTS_KEPT); };
/** WRITTEN WHILE THE HOOK ON ANOTHER ONE'S PROMPT RAN (another agent's message, by the program's own inbox): the first word of that turn does not name them, so their own turn is still to come, and may be stopped in ITS hook
 *  (r18895). The program rests: nothing is to come. Nor of one that the turn which runs has taken in at a step of its own (r18857's follow): the program says so, by its stamp. «Started» says it
 *  within a turn that runs alone: where one is waited for, it is the word of a turn of its own, whichever line of ours the wait is for (as noteNames and jumpNamed have it). The record of the message (`attachment`) is known of one that
 *  was handed over; that the queue's two words, `started` and `completed`, come of one typed in another prompt's hook rests on no recording */
let ownTurn = [];
/** THE MESSAGES THAT THE PROGRAM HAS SAID «STARTED» OF since a turn last said its first word or ended (主开发 r19399, recorded on 2.1.358). Two of other agents that waited for a running turn to end are ONE prompt: both are started, the hook runs once over the two, and one turn answers both. So a Stop there cuts two */
let startedThere = [];
function joined(msg) {
  const u = msg.type === 'attachment' ? msg.attachment && msg.attachment.source_uuid : msg.type === 'command_lifecycle' && (msg.state === 'completed' || (msg.state === 'started' && turnBusy && !awaitingStart)) ? msg.command_uuid : '';
  if (typeof u === 'string' && u) ownTurn = ownTurn.filter((x) => !x.line.includes(u));
}
function notNamed(line, names) {
  if (!names || names.some((u) => line.includes(u))) return false;   // (looked for before it is read: a line may hold pictures)
  const o = lineOf(line); return !!o && !!o.uuid && (names.length > 0 || !isCommandFrame(o));
}
const PROMPT_CHECK = /^prompt_check:/;
let cliState = null;     // the CLI's last session_state_changed word ('running' | 'requires_action' | 'idle'), null = none yet
const opensTurn = (o) => !!(o && o.type === 'user' && o.message && (typeof o.message.content === 'string' || Array.isArray(o.message.content)));
const promptQueue = [];  // [{id, ts, line (the WHOLE stdin frame — images included), msgId, origin, text, preview, attachments, buffered}]
let queueSeq = 0;
let typedNo = 0;         // B-a134: the place at which each message behind the turn was typed (`n`), for a Stop's put-back: on its row while it is held, on its copy once it is handed over; a command has no copy
let dropSeq = 0;         // the put-back record's id: `${pid}-${n}` — the server's idempotency key
const QUEUE_EDIT_MAX_CHARS = 20000;   // = codex/acp: a longer text offers no edit control (the server refuses a longer edit)
// THE HAND-OVER (2.369.361 — the head of this file says why): frames given to the CLI while a turn runs
const handed = [];          // [{id, msgId, ts, phase: 'handed' | 'riding'}] — written, not yet witnessed taken in
let landedThisTurn = [];    // msgIds witnessed INTO the turn now running (the model read them): Stop's record names them
let cliOwesTurn = false;    // the turn ended before the CLI took handed frames in: it runs them as a turn of its own next
let stateProven = false;    // this CLI has said a state word: the door is advertised and a stamp is honoured (r2)
let stopping = null;        // THE STOP WINDOW: {held, follows} from the person's Stop until the CLI settles (r2)
// A STOP HOLDS UNTIL THE PERSON SPEAKS AGAIN (row B-fcd6, 主开发 r5807 — the fenced recording of 2.1.332: once the window had settled,
// a background task's notification started a turn nobody typed, and that turn answered the words the person had stopped). From a
// Stop (every interrupt this wrapper is handed) until the person's next OWN frame reaches the CLI, every turn the CLI begins BY
// ITSELF — no frame of ours opened it (`awaitingStart` unset at its init): a held frame's follow-up after the window, a background
// task's notification, a scheduled wake — is interrupted on its init line, in that tick, and said ONCE on its own result
// (`webui_stop_hold`: what woke it, and — when its request had already left — that fact as it is). No clock ends the hold, no
// idle, no settle, no CLI restart: only the person (endStopHold). A Stop does not end background tasks (r5807's second law): their
// END no longer starts a turn — the notice stays in the conversation and goes with the person's next message.
let stopHold = null;        // { at } while a Stop holds — null once the person spoke
const holdWake = [];        // the background tasks whose end the CLI announced while the hold stood: [{ description, status }]
const taskWords = new Map(); // a background task's own words by its task id / tool_use_id — kept past the result that clears meta.tasks (50 at most)
let holdRun = null;         // the turn the hold interrupted, judged at its result: { n, by, tasks, answered }
let holdTurns = 0;          // the turns this hold interrupted (its log's count)
let unreadKept = [];        // msgIds a Stop kept: unread until a request that carried them is answered (r5807's third law)
let turnAnswered = false;   // the model spoke in the turn now running (a non-<synthetic> assistant record): the third law's witness
let boundTimer = null;      // the BACKSTOP on cliOwesTurn / stopping (r4): armed at the CLI's last word, never while a turn or a prompt hook runs
// THE WINDOW CLOSES ON THE CLI'S WORDS (acceptance r4) — the follow-up's prompt hook / init (interrupted) or idle (settled);
// a clock is only the backstop for «neither ever comes», and which one depends on what the CLI owes:
const SETTLE_BOUND_MS = 2000;     // owes NOTHING (a Stop with no frame held by the CLI): no follow-up, so no prompt hook can run —
                                  // no idle in 2 s means a background task keeps the session 'running'
const OWED_BACKSTOP_MS = 30000;   // owes a TURN (a frame the CLI holds: its own turn, a Stop's follow-up): the CLI runs the
                                  // UserPromptSubmit hook BEFORE that turn's init — the product's hook (data/bin/vibespace-hook.mjs)
                                  // aborts its fetch at 3 s and the CLI kills it at its registered `timeout: 10` s — so 30 s is
                                  // above every hook budget the product installs, and it is PAUSED while the CLI says a prompt hook runs
const promptHooks = new Set();    // the UserPromptSubmit hooks the CLI said started and has not said ended (hook_id)
// EVERY WINDOW HAS A NAMED END (acceptance r5): the pause a prompt hook buys is bounded too — a hook_started with no
// hook_response (a lost line, the two out of order) pinned the window for ever (a frame stayed held 48 s, a second Stop did
// not free it). The CLI itself answers every hook it starts — `success`, or `cancelled` at the hook's own timeout — so the
// bound is that timeout plus a margin. MEASURED, `hook_started` names no command — {hook_id, hook_name: 'UserPromptSubmit',
// hook_event} on 2.1.312 (2.1.308 says nothing) — so the bound is TWO FACTS, never one (acceptance r6 → r7): WHICH hooks
// the CLI loads (promptHookCensus: the user / project / local / managed settings, the managed drop-ins, a `--settings` /
// `--managed-settings` in the CLI's own arguments — each hook bounded by ITS registered timeout, the CLI's 600 s default
// when it names none; the product's own hook, data/bin/vibespace-hook.mjs run by node from THIS install's path, is told
// by that identity and by the `timeout: 10` it registers, never by its file name alone) AND HOW MANY the CLI said started
// (r6 dropped the count: a hook the census cannot see beside the product's got 15 s, the window closed at +45 s and the
// frame the CLI held at Stop was answered — a billed turn). More hooks started than the census names ⇒ the extra one is
// not attributable ⇒ the user bound (fail closed). So is a session whose CLI loads settings this machine cannot read: a
// REMOTE session (VIBESPACE_REMOTE_SID — the CLI runs on the device and loads ITS files), an enabled plugin or a
// `--plugin-dir` (their hooks are their own), a file that cannot be read. A bound that fires says «the prompt hook never
// answered» and the window falls to its backstop.
const PROMPT_HOOK_MARGIN_MS = 5000;
const PRODUCT_PROMPT_HOOK_MS = 10000 + PROMPT_HOOK_MARGIN_MS;
const OWN_PROMPT_HOOK_MS = 600000 + PROMPT_HOOK_MARGIN_MS;
const CLI_HOOK_DEFAULT_MS = 600000;
/** The product's own hook, by identity: a node binary running THIS install's data/bin/vibespace-hook.mjs, nothing else. */
function isProductHook(command) {
  const own = typeof __dirname === 'string' ? path.join(__dirname, 'vibespace-hook.mjs') : '';
  const m = /^\s*(?:"([^"]+)"|(\S+))\s+(\S+)\s*$/.exec(String(command || ''));
  return !!(own && m && /^node(?:js)?(?:\.exe)?$/.test(path.basename(m[1] || m[2])) && m[3] === own);
}
/** A settings value the CLI takes from its arguments, in front of the place where its flags end: inline JSON or a file (relative to the CLI's cwd). */
function argSettings(argv, flag) {
  const out = [], { flags } = require(path.join(__dirname, '..', '..', 'src', 'harnesses', 'claude-transport.js')).flagWords(argv);
  for (let i = 0; i < flags.length; i++) {
    const a = String(flags[i]), v = a === flag ? flags[++i] : (a.startsWith(flag + '=') ? a.slice(flag.length + 1) : null);
    if (v != null) out.push(String(v));
  }
  return out;
}
function promptHookCensus() {
  if (process.env.VIBESPACE_REMOTE_SID) return { hooks: [], unknown: "a remote session — its CLI loads the device's settings, which this machine cannot read" };
  const user = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
  const managed = process.platform === 'darwin' ? '/Library/Application Support/ClaudeCode' : (process.platform === 'win32' ? 'C:\\Program Files\\ClaudeCode' : '/etc/claude-code');
  const cliArgs = process.argv.slice(5);
  const of = argSettings(cliArgs, '--setting-sources').pop(), reads = (s) => of === undefined || of.split(',').map((x) => x.trim()).includes(s);   // (a start that names them reads no others)
  const sources = [...(reads('user') ? [path.join(user, 'settings.json')] : []), ...(reads('project') ? [path.join(process.cwd(), '.claude', 'settings.json')] : []), ...(reads('local') ? [path.join(process.cwd(), '.claude', 'settings.local.json')] : []), path.join(managed, 'managed-settings.json')];
  let dropIns = [];
  try { dropIns = fs.readdirSync(path.join(managed, 'managed-settings.d')).filter((n) => n.endsWith('.json')).sort().map((n) => path.join(managed, 'managed-settings.d', n)); } catch (e) { if (e && e.code !== 'ENOENT') return { hooks: [], unknown: `${path.join(managed, 'managed-settings.d')} unreadable` }; }
  sources.push(...dropIns, ...argSettings(cliArgs, '--settings'), ...argSettings(cliArgs, '--managed-settings'));
  if (argSettings(cliArgs, '--plugin-dir').length) return { hooks: [], unknown: 'a --plugin-dir in the CLI\'s arguments (its hooks are its own)' };
  const byCommand = new Map(); // the CLI runs one command once, whichever files name it
  const seen = new Set();
  let unknown = '';
  for (const src of sources) {
    let j = null;
    const inline = /^\s*\{/.test(src);
    const f = inline ? null : path.resolve(process.cwd(), src);
    if (f) { let real = f; try { real = fs.realpathSync(f); } catch { } if (seen.has(real)) continue; seen.add(real); }
    try { j = JSON.parse(inline ? src : fs.readFileSync(f, 'utf8')); } catch (e) { if (inline || (e && e.code !== 'ENOENT') || sources.indexOf(src) >= 4) unknown = unknown || `${inline ? 'an inline --settings' : f} unreadable`; continue; }
    if (j && j.enabledPlugins && typeof j.enabledPlugins === 'object' && Object.values(j.enabledPlugins).some(Boolean)) unknown = unknown || `a plugin is enabled in ${f || 'an inline --settings'}`;
    const groups = j && j.hooks && Array.isArray(j.hooks.UserPromptSubmit) ? j.hooks.UserPromptSubmit : [];
    for (const g of groups) for (const h of (g && Array.isArray(g.hooks) ? g.hooks : [])) {
      const command = h && typeof h.command === 'string' ? h.command : JSON.stringify(h);
      const ms = h && Number(h.timeout) > 0 ? Number(h.timeout) * 1000 : CLI_HOOK_DEFAULT_MS;
      const was = byCommand.get(command);
      byCommand.set(command, { product: isProductHook(h && h.command), ms: Math.max(ms, was ? was.ms : 0) });
    }
  }
  return { hooks: [...byCommand.values()], unknown };
}
/** The bound for `started` UserPromptSubmit hooks the CLI said started in this pause — both facts. */
function promptHookBound(started = 1) {
  const c = promptHookCensus();
  if (c.unknown) return { ms: OWN_PROMPT_HOOK_MS, why: `a hook the wrapper cannot attribute (${c.unknown}): the CLI's 600 s default + 5 s` };
  if (started > c.hooks.length) return { ms: OWN_PROMPT_HOOK_MS, why: `${started} hook(s) said started and the settings the wrapper reads name ${c.hooks.length}: the one it cannot see gets the CLI's 600 s default + 5 s` };
  const ms = Math.max(...c.hooks.map((h) => h.ms)) + PROMPT_HOOK_MARGIN_MS;
  if (c.hooks.every((h) => h.product)) return { ms, why: `the product's hook — every UserPromptSubmit hook the CLI loads is data/bin/vibespace-hook.mjs: its registered ${(ms - PROMPT_HOOK_MARGIN_MS) / 1000} s timeout + 5 s` };
  return { ms, why: `a hook that is not the product's: its timeout ${(ms - PROMPT_HOOK_MARGIN_MS) / 1000} s + 5 s` };
}
let hookTimer = null;             // the bound on the prompt-hook pause (armed while promptHooks is non-empty)
let hookBoundMs = 0;
let hooksStarted = 0;             // how many UserPromptSubmit hooks the CLI said started since its last init (r7: the count is a fact)
const answeredHooks = new Set();  // hook_ids whose hook_response came BEFORE their hook_started (never a pin)
let boundUntil = null;            // when the armed backstop fires (epoch ms) — what a held frame's chip counts down to
let settleSaid = '';              // the last `queue_settle` the wrapper said (said on a change only)
const copies = new Map();         // msgId → {line, ts, cliUuid}: the history-buffer copy of a mid-turn frame (an edit rewrites it)
let handSeq = 0;
const startingCopies = [];        // msgIds of copied or recorded frames written to start a turn of their own: their init is the witness
const queueVerbs = () => (stateProven ? CLAUDE_QUEUE_VERBS : CLAUDE_HOLD_VERBS);

const frameBlocks = (o) => {
  const c = o && o.message ? o.message.content : null;
  return typeof c === 'string' ? [{ type: 'text', text: c }] : (Array.isArray(c) ? c : []);
};
/** The FULL text of a held frame (its text blocks) — what the edit control opens and what Stop puts back. */
const frameText = (o) => frameBlocks(o).filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('\n');
function framePreview(o) {
  const parts = [];
  for (const b of frameBlocks(o)) {
    if (b && b.type === 'text' && b.text) parts.push(String(b.text));
    else if (b && typeof b.type === 'string') parts.push(`[${b.type}]`);
  }
  const t = parts.join(' ').replace(/\s+/g, ' ').trim();
  return t.length > 120 ? t.slice(0, 119) + '…' : t;
}
/** A slash command never joins a running turn (the CLI runs a command between turns) — it is held, stamped or not. */
const isCommandFrame = (o) => /^\s*\//.test(frameText(o));
/** Attachments are NAMED on a put-back (descriptors), never restored — the draft is a string. */
const frameAttachments = (o) => frameBlocks(o).filter((b) => b && typeof b.type === 'string' && b.type !== 'text')
  .map((b) => ({ type: b.type, mime: (b.source && typeof b.source.media_type === 'string' && b.source.media_type) || null, name: (typeof b.title === 'string' && b.title) || null }));

/** STOP PUTS THE DROPPED QUEUE BACK (lane stop-refills-composer, owner 2026-10-24) — the `queue_dropped` record's payload.
 *  The BYTE-IDENTICAL inline twin of src/queue-putback.js droppedRecordFor:
 *  test-queue-putback pins this text to that one and drives both on one fixture. */
function droppedRecordFor(rows, { dropId, turnId } = {}) {
  const ITEM_MAX = 1000000, TOTAL_MAX = 5000000;
  const items = []; let total = 0, omitted = 0;
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!r || typeof r !== 'object') continue;
    const full = typeof r.text === 'string' ? r.text : '';
    let text = full.length > ITEM_MAX ? full.slice(0, ITEM_MAX) : full;
    if (text.length < full.length && /[\uD800-\uDBFF]$/.test(text)) text = text.slice(0, -1);
    if (total + text.length > TOTAL_MAX) { omitted++; continue; }
    total += text.length;
    const attachments = (Array.isArray(r.attachments) ? r.attachments : []).filter((a) => a && typeof a.type === 'string' && a.type).slice(0, 32)
      .map((a) => ({ type: a.type.slice(0, 32), mime: typeof a.mime === 'string' && a.mime ? a.mime.slice(0, 100) : null, name: typeof a.name === 'string' && a.name ? a.name.slice(0, 200) : null }));
    items.push({ id: String(r.id || ''), msgId: String(r.msgId || ''), ts: Number.isFinite(r.ts) ? r.ts : null, text, cut: text.length < full.length, attachments, ...(r.started === true ? { started: true } : {}) });
  }
  return { dropId: String(dropId || ''), by: 'stop', turnId: typeof turnId === 'string' && turnId ? turnId : null, items, omitted };
}

/** …AND THE FILE SAYS THE PERSON'S WORDS THAT WAIT, whole, as the record this wrapper writes at the program's end (`left`: src/waits-as-typed.js `leftIn`, 主开发 r18857): what is held, and in front of it the message that
 *  opens a turn which has not said its first word, or whose own turn is still to come (ownTurn). (Not that one over a link: the program there lives on, and may read it. Not one sent again: its own record tells of it.) A program on this machine may outlive its wrapper
 *  by the turn it is in, and read it all the same: then the words stand in the box, and in the conversation */
const leftRows = () => [...refusedRows.held, ...refusedRows.exit, ...refusedRows.unread, ...(OFFSET_MODE ? [] : ownTurn.concat(unbegun() ? openers : []).filter((x) => x.line && !x.gone).map(openerRow).filter((r) => r && !HR.has(r.msgId))), ...(convId ? [] : behindOpener().map((h) => ({ h, o: wordsOf(h.msgId) })).filter((x) => x.o).map(({ h, o }) => ({ id: '', msgId: h.msgId, ts: h.ts, text: frameText(o), attachments: frameAttachments(o) }))),   // (a new chat's: their record has no name yet that anybody asks for)
  ...promptQueue.filter((q) => !q.origin && !q.jump && !HR.has(q.msgId)).map((q) => ({ id: q.id, msgId: q.msgId, ts: q.ts, text: q.text, attachments: q.attachments }))];
let leftLast = [];
const inBatch = () => batchDepth > 0, going = (now) => (inBatch() ? leftLast.filter((x) => !now.some((r) => r.msgId === x.msgId)) : []);   // said by the file, and gone since: the record that carries them is said, and not kept yet
const LEFT = require(path.join(__dirname, '..', '..', 'src', 'waits-as-typed.js')).leftIn(meta, { rows: () => { const now = leftRows(); return going(now).concat(now); } });
const sameRow = (a, b) => a.msgId === b.msgId && a.text === b.text, sameRows = (a, b) => a.length === b.length && a.every((r, i) => sameRow(r, b[i]));
/** in the file the moment it changes, for this process may be ended from outside the next: behind each piece of input and of the program's output, so behind a Stop's interrupt, which waits for no disk. WORDS THAT COME IN are
 *  written before the list that names them is said (endBatch comes next). WORDS THAT GO stay in the file, whoever writes it, until the record that carries them is kept (endBatch, flushRefused): a process that is ended between
 *  the two leaves them twice, never nowhere */
function noteLeft() {
  try {
    const now = leftRows(); if (sameRows(now, leftLast) || shuttingDown) return;
    if (inBatch() && now.every((r) => leftLast.some((x) => sameRow(x, r)))) return;
    leftLast = going(now).concat(now); clearTimeout(metaTimer); if (persistMeta()) scheduleMeta();   // what waits
  } catch (e) { log(`what waits could not be written down (${(e && e.code) || 'an error'})`); }
}

/** THE WHOLE QUEUE, on every change (the strip and the bubble chips read it — the acp/agy/codex wire). `kind` 'system'
 *  = a frame VibeSpace typed (auto-resume's continue, a dispatch's /compact — `webui_origin` on the frame): never
 *  editable, never put back. claude has no turn id on its stream: `turn_id` is null. */
function publishQueue() {
  const items = (JUMP_THERE && jumpAwait ? [jumpAwait, ...promptQueue] : promptQueue).map((q) => ({   // r18712: one that went over a link is listed until that program names it: the hub takes one that left the list for read
    id: q.id,
    msgId: q.msgId,
    preview: q.preview,
    ...(!q.origin && q.text && q.text.length <= QUEUE_EDIT_MAX_CHARS ? { text: q.text } : {}),
    ts: q.ts,
    kind: q.jump ? 'peer' : q.origin ? 'system' : 'user',   // B-60a0 U3: a peer's waiting jump is the peer's — the hub binds its reservation to it
    from: q.jump ? q.jump.fromName : null,
    // a row VibeSpace typed, or a command, never joins a running turn — the strip draws no ⚡ on it (steerHeld says why)
    ...(q.origin || /^\s*\//.test(q.text || '') ? { steerable: false } : {}),
    // r18753: a jump's row says whether its message is still here (`waits`: true — it did not run, whatever ends this wrapper: src/server/queued-wakes.js knownNotRun). One that has gone over the link
    // is no longer this wrapper's to take back: `sent`, and the strip leaves its «Remove» off
    ...(q.jump ? { waits: q !== jumpAwait, ...(q === jumpAwait ? { sent: true } : {}) } : {}),
  }));
  meta.queue = items;
  scheduleMeta();
  // `verbs` rides every publication — the in-band twin of the sidecar advert.
  record('queue_changed', { items, turn_id: null, verbs: queueVerbs(), ...(JUMP_THERE ? { jumps: meta.caps.jumpLevels || [] } : {}) });
}
/** r18712: the level's advert, once (jumpLevels): on disk, then published, as proveState has it */
function advertJump() {
  if (!JUMP_THERE || meta.caps.jumpLevels || !jumpLevels().length) return;
  meta.caps.jumpLevels = jumpLevels();
  if (metaTimer) { clearTimeout(metaTimer); metaTimer = null; }
  persistMeta();
  publishQueue();
}

/** THE PROOF (acceptance r2): the CLI's first state word — from here on the hand-over door is advertised (the sidecar
 *  NOW, not in 500 ms: the server gates a ⚡ on it) and a `webui_steer` stamp is honoured. Never revoked. */
function proveState() {
  stateProven = true;
  meta.caps.queueVerbs = CLAUDE_QUEUE_VERBS;
  if (metaTimer) { clearTimeout(metaTimer); metaTimer = null; }
  persistMeta();
  publishQueue();
  log('the CLI says its turn state — the hand-over door is advertised');
}

/** A frame goes to the CLI: the gate opens (when the frame can open a turn) and a frame-file body joins the history
 *  buffer here — at the moment it really reaches the CLI, so a frame Stop dropped never reads as a sent one. */
function forwardUser(line, o, buffered) {
  if (opensTurn(o)) noteOpener(line);   // r14967 C1: this frame opened the turn — a refusal of it takes the opening back
  if (opensTurn(o)) { if (!awaitingStart) { begins = promptHooks.size > 0; hookCut = stopOut = false; } turnBusy = true; awaitingStart = true; }
  if (opensTurn(o) && /^\s*\/add-dir\b/.test(frameText(o))) relayed.addDirs++;   // B-60a0 U3 (r13950 (2)): a folder added here is not carried to a new process — its notice says so
  if (stopHold && personSpoke(o)) endStopHold("the person's message reached the CLI");
  if (writes(o)) personWrites(o);   // on hold: one that waited here since before it ends it as it goes
  const mid = o && typeof o.webui_msg_id === 'string' ? o.webui_msg_id : '';
  if (mid && (copies.has(mid) || HR.has(mid))) { noteWritten(mid); startingCopies.push(mid); } // its own turn's user record is its witness (the init); a «Send again» pressed while nothing runs has a record and no copy (B-3a40)
  if (!sendChild(line)) return false;   // r14967 C1: refused (said by its kind) — no history line for it
  if (mid && placeOf(mid).crossed) { reachesHere(mid); writeRecords(); }   // B-3a40: a «Send again» that waited through a clear runs as a turn of its own
  if (buffered) laid(line);
  return true;
}

/** B-fcd6 (r5807's fifth law): THE HOLD ENDS AT THE PERSON'S NEXT OWN FRAME and at nothing else — a frame that opens a turn, carries a
 *  message id and no origin (a frame VibeSpace wrote names its origin: it neither ends the hold nor is held by it — the CLI did not
 *  begin it); a slash command the person typed is theirs too. */
function personSpoke(o) {
  if (!opensTurn(o)) return false;
  if (o.webui_pressed === true) return true;   // r5988 (e): a press that sends a frame (a pressed continue) is the person's, whatever its origin
  return isPersons(o);
}
/** The hold starts (or stands) at a Stop: `stop` says who stopped the turn — 'person' (the page's Stop, the person's own CLI), or
 *  'fallback' (the pool's own stop on a model fallback). A person's Stop over a product's one makes it the person's. */
function noteStopBy(by) {
  const stop = by === 'fallback-stop' ? 'fallback' : 'person';
  if (!stopHold) stopHold = { at: Date.now(), stop };
  else if (stop === 'person') stopHold.stop = 'person';
}
const stopWord = () => (stopHold && stopHold.stop === 'fallback' ? { stop: 'fallback' } : {});
function endStopHold(why) {
  if (!stopHold) return;
  stopHold = null; holdWake.length = 0;
  log(`the Stop's hold ended: ${why} (${holdTurns} turn(s) the CLI began by itself were interrupted while it stood)`);
  holdTurns = 0;
}
/** THE HOLD's INTERRUPT (B-fcd6, r5807's first law): a turn the CLI began by itself while a Stop holds — on THIS init line, in THIS
 *  tick (its request leaves ~12 ms after the init: the window's own measure), and what woke it is kept for its result: a background
 *  task's end the CLI announced since, else the stamped frames its init names (a frame it still held), else nothing it names. */
function holdTurn(msg) {
  if (!deliverHeldInterrupt('on a turn the CLI began by itself')) sendChild(JSON.stringify({ type: 'control_request', request_id: `vs-stop-hold-${process.pid}-${++handSeq}`, request: { subtype: 'interrupt' } }));
  holdTurns++;
  const names = Array.isArray(msg.user_message_uuids) ? msg.user_message_uuids.filter((u) => typeof u === 'string' && u) : [];
  const tasks = holdWake.splice(0, holdWake.length).slice(0, 3);
  const by = tasks.length ? 'task' : names.length ? 'held' : 'cli';
  holdRun = { n: holdTurns, by, tasks, answered: false, ...stopWord() };
  log(`the Stop's hold: the CLI began turn ${holdTurns} by itself (${by === 'task' ? `a background task ended: ${tasks.map((t) => t.description || '?').join(', ')}` : by === 'held' ? `${names.length} frame(s) it still held` : 'it named nothing'}) — interrupted on its init`);
}

/** ON HOLD (src/program-hold.js): NOT the Stop's hold above, which begins with an interrupt, drops the queue, has no hour and says «stopped by you». This one is the hub's word. The turn that runs goes to its end; each turn that the
 *  CLI begins by itself from then on is interrupted on its init line, in that tick, as the Stop's hold has it, and its result says so (`webui_hold_cut`: what began it, and what it cost where its request had left).
 *  A GOAL HAS NO SUCH LINE: the CLI's own Stop hook refuses each end and the SAME turn goes on, with no result, no idle and no init. So it is met at that word («Stop hook feedback», with the goal's words): the work of the turn is done
 *  there. The turn is interrupted, the goal cleared behind its result (a command written into a running turn waits for its end), and its words stand here and in the side file until it is given back.
 *  RECORDED on 2.1.358 (scripts/stream-scenes.mjs), all of it: the interrupt at either line comes before the request; the words of a timer and the notice of a helper stay in the conversation, the next request holds them. A word that is not read so
 *  leaves the turn running, which is paid, and loses nothing.
 *  WHAT IS OURS IN THE QUEUE WAITS (drainPromptQueue asks holdGoesFirst); the person's rows go, and end the hold. THE GOAL COMES BACK (`goalDue`) at the hub's word or behind the person's message, never before it: setting it begins a turn. */
const TIMERS = PH ? PH.createTimers() : null;
let timersFired = [], cutRun = null, goalClear = false, goalDue = false, sawResult = false;   // `timersFired`: said since a turn last began · `cutRun`: the turn that was cut, judged at its result
const HOLD = PH ? PH.createHold({
  say: (f) => record('webui_hold', { ...f, ...(sawResult && !stateProven ? { cuts: false } : {}) }),   // `cuts: false`: this CLI says no state word, so a turn of its own is told from no other, and none is cut
  keep: (f) => { if (f) meta.hold = f; else delete meta.hold; clearTimeout(metaTimer); const e = persistMeta(); if (e) { scheduleMeta(); log(`the hold could not be written down (${e.code || 'an error'}): asked again`); } },
}) : null;
const onHold = () => !!HOLD && HOLD.stands();
const holdFrameOf = (text) => ({ type: 'user', message: { role: 'user', content: [{ type: 'text', text }] }, webui_origin: 'hold' });
const cutNow = () => sendChild(JSON.stringify({ type: 'control_request', request_id: `vs-hold-${process.pid}-${++handSeq}`, request: { subtype: 'interrupt' } }));
/** the hub's frame */
function takeHold(o) {
  const want = HOLD && PH.holdOf(o);
  if (!want) { log('a hold that is not whole: nothing is held for it'); return; }
  if (want.on) { goalDue = false; HOLD.begin(want, 'hub'); return; }
  if (HOLD.lift(want.id)) goalDue = true;
  drainPromptQueue();
}
/** the person writes: that ends it, and a goal that is aside comes back behind their message, unless they name one themselves */
function personWrites(o = null) {
  if (!HOLD) return;
  if (HOLD.person()) log('on hold no longer: the person writes');
  if (o && /^\s*\/goal\b/.test(frameText(o))) { HOLD.drop(); goalClear = false; }
  if (HOLD.goal()) goalDue = true;
}
const writes = (o) => opensTurn(o) && isPersons(o) && !o.webui_pressed;   // (a press for this conversation sends a frame too: it goes, and the hold stands)
/** a turn the CLI began by itself, on its init: the interrupt first, then the disk */
function cutTurn() {
  cutNow();
  const timers = timersFired, tasks = holdWake.splice(0, holdWake.length).slice(0, 3), by = timers.length ? 'timer' : tasks.length ? 'helper' : opening && opening.began.length ? 'message' : 'other';
  cutRun = { id: HOLD.id(), by, tasks, timers, answered: false };
  HOLD.cut(by, timers);
  log(`on hold: the CLI began a turn by itself (${by}) — interrupted on its init`);
}
const goalNow = () => (meta.goal && meta.goalStatus === 'active' ? meta.goal : HOLD.goal()), flat = (t) => String(t).replace(/\s+/g, ' ').trim();
/** the CLI's own word that the goal refuses this end → the goal's words · '' = one whose words nobody can tell · null: no such word. Recorded (2.1.358): «Stop hook feedback:», then `[the goal]: why`, and the record says `goal_not_met`. A Stop hook of
 *  the person's, and our reminder, bear `hook_feedback` alone: they are left alone. A CLI from before those two fields is read by the words, for a goal that this process knows. One it was not told of (set before it, by the conversation that is taken
 *  up) stands in the line itself, where that can be read in one way only: a goal cut short would be another goal */
function goalRefusesEnd(msg) {
  if (msg.type !== 'user' || !turnBusy || cutRun || stopping) return null;
  const text = frameText(msg); if (!/^\s*Stop hook feedback:/.test(text) || (msg.hook_feedback && msg.goal_not_met !== true)) return null;
  const why = text.replace(/^\s*Stop hook feedback:\s*/, ''), known = goalNow(); if (known && flat(why).startsWith(`[${flat(known).slice(0, 200)}`)) return known;
  if (msg.goal_not_met !== true) return null;
  const parts = why.split(']: '); return parts.length === 2 && parts[0][0] === '[' && !/(?:…|\.\.\.)$/.test(parts[0]) ? parts[0].slice(1) : '';
}
function setGoalAside(words) {
  if (!words) { HOLD.runsOn({ unknown: true }); return; }   // …as does this one
  if (words.length > PH.GOAL_MAX) { HOLD.aside(words); return; }   // it runs on, and that is said
  cutNow();
  cutRun = { id: HOLD.id(), by: 'goal', tasks: [], timers: [], answered: false };
  goalClear = true; goalDue = false;
  meta.goal = words; meta.goalStatus = 'paused';
  HOLD.cut('goal'); HOLD.aside(words);
  log('on hold: the goal refused an end of its turn — interrupted there, and set aside');
}
/** …and given back: a turn of its own begins with it */
function giveGoalBack() {
  const words = HOLD.goal(), f = holdFrameOf(`/goal ${words}`);
  if (!forwardUser(JSON.stringify(f), f, false)) return;   // (it stays aside, and due)
  goalDue = false;
  Object.assign(meta, { goal: words, goalStatus: 'active', goalSetAt: Date.now() }); scheduleMeta();
  HOLD.back();
  log('the goal that was set aside is set again');
}
/** no turn runs: what the hold has to do before the queue does → true: something of it went, or what waits goes on waiting */
function holdGoesFirst() {
  if (goalClear) { const f = holdFrameOf('/goal clear'); if (forwardUser(JSON.stringify(f), f, false)) goalClear = false; return true; }
  const theirs = promptQueue.findIndex((q) => !q.origin);
  if (theirs < 0 && goalDue && !stopHold && HOLD.goal()) { giveGoalBack(); return true; }
  if (!HOLD.waits()) return false;
  const at = theirs >= 0 ? theirs : promptQueue.findIndex((q) => (lineOf(q.line) || {}).webui_pressed === true);
  if (at > 0) promptQueue.unshift(...promptQueue.splice(at, 1));
  return at < 0;
}

/** A MID-TURN FRAME THE PERSON SENT IS A RECORD OF THE CONVERSATION (acceptance r2). The CLI says nothing of it on stdout
 *  and its transcript keeps it only as an attachment (taken in) or not at all (held here, or still waiting in the CLI),
 *  so after a server restart its bubble — and the chip the records below stamp on it — was gone. ONE copy goes into the
 *  HISTORY BUFFER only (never stdout: the live view drew the bubble at send), shaped as the server's own record of a
 *  sent message (`_fromWebui` + `msgId`) and marked `webui_copy`: src/server/session-store.js keeps it through a restart,
 *  src/message-manager.js draws it once (the same msgId is the same bubble; the CLI's own later record claims it).
 *  It replaces a frame-file body's raw line (returns true): one record per frame.
 *  THE COPY IS A REFERENCE (acceptance r5, r6): its pictures — and a text block over 8 KB — are KEPT FILES beside this
 *  buffer (`<id>.img/<sha>.<ext>`; the frame file itself is unlinked once read), named by sha and extension ONLY
 *  (`source: {type:'kept', sha, ext, media_type, bytes}` — the folder is the session's own, never in the record:
 *  src/kept-copies.js, the ONE place that names, writes and reads them): never inline bytes, never a words-only cut; the
 *  line is ~233 B + ~135 B per picture. The restore reads the files back off the loop (boot-restore → kept-copies preload);
 *  a file that is gone draws a placeholder that SAYS so; one that could not be written is `unkept`. A file goes when the
 *  CLI witnessed its frame or the frame was dropped (settleCopy), the session's kept bytes are capped (the oldest go), and
 *  the session's sweeps take the folder. */
const KC = require(path.join(__dirname, '..', '..', 'src', 'kept-copies.js')); // the ONE place that names / writes / reads kept files
const KEPT_DIR = KC.keptDirOfBuffer(bufferFile);
/** THE HAND-OVER ORDER (acceptance r6): a copy says WHEN its frame reached the CLI — `handNo` 0 while it is held, the n-th
 *  frame written to the CLI once it is (handOver / a drain / a ⚡) — the buffer's own record of the order. The hub never
 *  keys a claim on it (a rewrite of this line never reaches the hub, r7): a batch is claimed by the stamps the CLI's init
 *  names, and a still-held copy — never named — claims nothing (the normalizer, src/message-manager.js, r8). */
let handOrder = 0;
function copyLineOf(o, msgId, ts, cliUuid, handNo = 0) {
  const content = frameBlocks(o).map((b) => KC.keepBlock(b, KEPT_DIR, log));
  return JSON.stringify({ type: 'user', message: { role: 'user', content }, msgId, cliUuid, handNo, _fromWebui: true, webui_copy: true, timestamp: ts });
}
function recordPersonFrame(o, msgId, cliUuid) {
  const ts = new Date().toISOString();
  const line = copyLineOf(o, msgId, ts, cliUuid);
  laid(line);
  copies.set(msgId, { line, ts, cliUuid, handNo: 0, settled: false });
  // only a SETTLED copy leaves the map (a pending one is pinned in the ring and its files are kept)
  if (copies.size > 64) for (const [k, c] of copies) { if (copies.size <= 64) break; if (c.settled) copies.delete(k); }
  const evicted = KC.capDir(KEPT_DIR);
  if (evicted.length) log(`the kept pictures passed ${KC.CAP_BYTES / 1048576} MB — the oldest ${evicted.length} file(s) evicted (their copies draw «no longer kept»)`);
  return true;
}
/** Replace a copy's line in the buffer (an edit, a hand-over number). */
function replaceCopyLine(msgId, next) {
  const c = copies.get(msgId);
  if (!c || c.line === next) return;
  const at = buffer.lastIndexOf(c.line + '\n');
  if (at >= 0) { buffer = buffer.slice(0, at) + next + '\n' + buffer.slice(at + c.line.length + 1); ringEdited = true; schedulePersist(true); }
  else laid(next);
  c.line = next;
}
/** The frame of `msgId` was just written to the CLI: its copy gets the next hand-over number. */
function noteWritten(msgId) {
  const c = msgId && copies.get(msgId);
  if (!c || c.handNo) return;
  c.handNo = ++handOrder;
  let rec = null; try { rec = JSON.parse(c.line); } catch { return; }
  rec.handNo = c.handNo;
  replaceCopyLine(msgId, JSON.stringify(rec));
}
/** r5457 (1): THE NAMES ARE FIXED AT THE DROP AND FILTERED AGAIN WHEN THE UNLINK RUNS — a kept file that a copy still unsettled names
 *  at that moment stays. On a Stop's road the unlink waits for the batch's end, and a later line of the same chunk may hold a frame with
 *  the same picture or long text: its keeper found the file there and wrote nothing, so removing it would leave that copy naming a
 *  missing file (a placeholder after a restart). Outside a Stop's road the unlink runs at once and the second filter changes nothing. */
function unnamedNow(names) { if (!names.length) return names; const named = new Set([...copies.values()].filter((x) => !x.settled).flatMap((x) => KC.namesIn(x.line))); return names.filter((n) => !named.has(n)); }
/** The CLI WITNESSED the frame (its own record of it landed: taken in, its own turn, a follow-up) or it was DROPPED (put
 *  back, removed): its kept files go — a restart then draws the picture from the CLI's own record (claimedContent fills a
 *  gone picture), or the placeholder for a dropped one. A file another pending copy still names stays. */
function settleCopy(msgId) {
  const c = msgId && copies.get(msgId);
  if (!c || c.settled) return;
  c.settled = true;
  const names = KC.namesToDrop(c.line, [...copies.values()].filter((x) => !x.settled).map((x) => x.line));
  owedOnStop(() => KC.dropFiles(KEPT_DIR, unnamedNow(names)));   // law 6: on a Stop's road the unlink is owed to the batch's end (filtered again then: r5457 (1))
}
const settleCopies = (ids) => { for (const id of ids || []) settleCopy(id); };
/** THE WITNESS (acceptance r4): the uuid a person's mid-turn frame carries to the CLI — the CLI keeps it as the uuid of its
 *  own user record of those words (a turn they ran as, a held frame drained, a kept frame's interrupted follow-up) and as
 *  the `source_uuid` of the `queued_command` attachment a frame taken in at a tool result becomes (measured on 2.1.312).
 *  The copy names it (`cliUuid`), so the normalizer claims the copy by THAT record, at any distance — never by its words.
 *  A frame that already carries a uuid keeps it; the stamp is spliced in front of the first key (never re-serialized — a Send again is the one
 *  frame re-encoded first, ON PURPOSE, its pictures with it (row B-1e68): resendGate drops its `webui_resend_of` stamp; a person's one press). */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function stampFrame(line, o) {
  if (o && typeof o.uuid === 'string' && UUID_RE.test(o.uuid)) return { line, uuid: o.uuid };
  const uuid = randomUUID();
  if (o) o.uuid = uuid;
  const t = String(line).trimStart();
  // a frame that opens a turn has a `message` key, so the object is never empty: the stamp is its new first key
  return { line: t.startsWith('{') ? `{"uuid":${JSON.stringify(uuid)},${t.slice(1)}` : line, uuid };
}
/** Say a person's frame's stamp (B-437e) — only when the frame can reach the CLI: its pipe takes input, or the offset mode
 *  queues it for the reconnect. A frame the wrapper must drop («dropped input») gets no uuid, so no door names it. */
function sayStamp(msgId, uuid) {
  if ((child && !childDead && child.stdin && child.stdin.writable) || OFFSET_MODE) record('frame_stamp', { msg_id: msgId, cli_uuid: uuid });
}
/** A frame the PERSON sent (B-437e): a turn-opening frame with a message id, not somebody else's (no origin), not a slash
 *  command — the frames whose CLI record uuid «Rewind to here» names. */
function isPersonFrame(o) {
  return isPersons(o) && !isCommandFrame(o);
}
/** An EDITED held frame: its copy says the latest words (one record of the message, never the original beside it). */
function rewriteCopy(msgId, o) {
  const c = copies.get(msgId);
  if (!c) return;
  replaceCopyLine(msgId, copyLineOf(o, msgId, c.ts, c.cliUuid, c.handNo));
}

/** A frame goes to the CLI WHILE A TURN RUNS: never held, never editable again — witnessed into the turn (processLine). */
function handOver(line, { buffered = false, msgId = '', id = null, via = 'enter' } = {}) {
  if (stopHold) endStopHold("the person's message was handed to the turn");   // only the person's frames are handed (submitUser / the ⚡)
  personWrites();
  noteWritten(msgId);
  if (!sendChild(line)) return;   // r14967 C1: refused (said by its kind, put back) — never counted handed, never a history line
  if (buffered) laid(line);
  handed.push({ id: id || `h${++handSeq}-${process.pid}`, msgId, ts: Date.now(), phase: 'handed' });
  record('input_handover', { state: 'handed', msg_ids: msgId ? [msgId] : [], via });
  log(`handed a frame to the running turn (${via}, ${handed.length} not yet taken in)`);
}
/** Resolve every handed frame at once (taken in / its own turn / kept by Stop) — one record for the lot. */
function settleHanded(state) {
  const open = handed.filter(unsure);   // B-4f35 (noteUnsure): nobody knows yet that it is there
  if (handed.length === open.length) return [];
  const ids = handed.splice(0, handed.length, ...open).filter((h) => !open.includes(h)).map((h) => h.msgId).filter(Boolean);
  record('input_handover', { state, msg_ids: ids });
  settleCopies(ids); // taken in with the last request, or its own turn's record: the CLI holds the frame now
  return ids;
}

/** the frames that rode the request which is answered now are in the conversation: the model speaks */
function landRiders() {
  const landed = handed.filter(rides);
  for (const h of landed) handed.splice(handed.indexOf(h), 1);
  const ids = landed.map((h) => h.msgId).filter(Boolean);
  landedThisTurn.push(...ids);
  record('input_handover', { state: 'landed', msg_ids: ids });
  settleCopies(ids);
}
/** …WITH THE FIRST LETTERS OF THAT ANSWER (主开发 r19071; row B-f955), where a chat without letters lands them with its first whole record: else the answer grew above the question for as long as its first text was written. The one thing a
 *  piece moves here. `rodeBehind`: the message that was being written as the tool's result came; it was asked for without them */
let rodeBehind = null;
function landWithLetters(id) { if (id !== rodeBehind && handed.some(rides)) landRiders(); }

/** The BACKSTOP on every "until the CLI says so" flag (acceptance r2, re-derived r4): the window closes on the CLI's
 *  WORDS — never on a clock the product's own prompt hook can outrun (r2's 2 s, started at the interrupted result, ran
 *  out inside a 2.5–3 s hook: the follow-up went uninterrupted and was answered after Stop; an owed turn's hook let a held
 *  frame drain into the turn the CLI was starting). So: no clock while a turn runs or a prompt hook runs; where the CLI
 *  owes a turn, OWED_BACKSTOP_MS (above every hook budget the product installs); where it owes nothing, SETTLE_BOUND_MS
 *  (no prompt hook can run). ONE log line says which, and why. */
const cliOwes = () => cliOwesTurn || !!(stopping && stopping.held > 0);
function armBound() {
  clearTimeout(boundTimer); boundTimer = null; boundUntil = null;
  if (turnBusy || promptHooks.size || !(cliOwesTurn || stopping)) { saySettle(); return; }
  const ms = cliOwes() ? OWED_BACKSTOP_MS : SETTLE_BOUND_MS;
  boundTimer = setTimeout(onBound, ms);
  if (ms === OWED_BACKSTOP_MS) boundUntil = Date.now() + ms;
  saySettle();
}
function onBound() {
  boundTimer = null; boundUntil = null;
  if (turnBusy || promptHooks.size) return;
  const owed = cliOwes(), ms = owed ? OWED_BACKSTOP_MS : SETTLE_BOUND_MS;
  const what = [];
  if (cliOwesTurn) { cliOwesTurn = false; what.push(`the turn owed for ${settleHanded('own-turn').length} handed frame(s)`); }
  if (stopping) { what.push(`the Stop window (${stopping.held} frame(s) the CLI held, ${stopping.follows} follow-up turn(s) interrupted)`); settleStopCopies('the window closed on its backstop'); deliverHeldInterrupt('the window closed on its backstop'); stopping = null; }
  if (what.length) log(owed
    ? `backstop: no prompt hook, no follow-up turn and no idle ${ms} ms after the CLI's last word (above the product's prompt-hook budget: 3 s fetch, 10 s CLI timeout) — disarmed ${what.join(' + ')}`
    : `bound: the CLI owes nothing and said no idle ${ms} ms after its last result (a background task keeps it running) — closed ${what.join(' + ')}`);
  // THE BACKSTOP SPEAKS (acceptance r5, the deadline-card law): the frames held behind the window were drawn «held — the turn
  // is settling» with the seconds left; now the record says the turn never answered and they go
  if (owed && promptQueue.length) { record('queue_settle', { state: 'backstop', ms, msg_ids: promptQueue.map((q) => q.msgId).filter(Boolean) }); settleSaid = 'settled'; }
  drainPromptQueue();
  saySettle();
}
/** What the person's held frames say while a window the CLI OWES a turn is open (acceptance r5): `queue_settle` settling
 *  (with `until` = the backstop's deadline, null while a prompt hook pauses it), settled when the window closes. Said on a
 *  change only; nothing when no frame is held (no chip to say it on). */
function saySettle() {
  const open = !!(stopping || cliOwesTurn) && cliOwes() && promptQueue.length > 0;
  const until = open ? boundUntil : null;
  const key = open ? 'settling:' + until : 'settled';
  if (key === settleSaid || (!settleSaid && key === 'settled')) return;
  settleSaid = key;
  record('queue_settle', open ? { state: 'settling', until, ms: OWED_BACKSTOP_MS, why: stopping ? 'stop' : 'handover', ...(until === null && promptHooks.size ? { hook: true } : {}) } : { state: 'settled' });
}
/** The prompt-hook pause's own bound (acceptance r5; which hooks the CLI loads AND how many it said started, r7) — armed
 *  when the first hook starts, widened when a later one (or a later census) says longer; never narrowed while one runs. */
function armHookBound() {
  if (!promptHooks.size) { clearTimeout(hookTimer); hookTimer = null; hookBoundMs = 0; return; }
  const b = promptHookBound(hooksStarted);
  if (hookTimer && b.ms <= hookBoundMs) return;
  clearTimeout(hookTimer);
  hookBoundMs = b.ms;
  hookTimer = setTimeout(() => {
    hookTimer = null;
    if (!promptHooks.size) return;
    const n = promptHooks.size; hookBoundMs = 0;
    promptHooks.clear(); hooksStarted = 0;
    log(`the prompt hook never answered: ${n} UserPromptSubmit hook(s) said started and no hook_response in ${b.ms / 1000} s (${b.why}) — the window falls to its backstop`);
    armBound();
  }, b.ms);
}
function clearPromptHooks() { promptHooks.clear(); hooksStarted = 0; armHookBound(); }
/** A SECOND STOP INSIDE THE WINDOW IS HELD (acceptance r5): written raw while the follow-up's prompt hook runs it makes the
 *  CLI cancel the hook AND drop the frame it held (measured, both trees) — while the record says «kept». The CLI's turn is
 *  already stopped (its interrupted result came); what is left is the follow-up the window interrupts on its init anyway.
 *  So the person's interrupt is kept here and delivered as THE ONE interrupt on that init — or, when the window closes with
 *  no follow-up, to the settled CLI (which answers it; nothing runs). */
function holdSecondStop(line) {
  // the window is open and the CLI's turn already ended (its interrupted result came): what is left is the follow-up
  if (!stopping || turnBusy) return false;
  const prior = stopping.heldInterrupt;
  handedAfterStop = true;   // r5172: the second Stop's road the same — its records' synced write is owed to the batch's end
  try { dropHeldForStop(); } finally { handedAfterStop = false; }
  stopping.heldInterrupt = line;
  // EVERY REQUEST GETS ITS RESPONSE (r6): a Stop folded into the newer one is answered here — the CLI answers the one delivered
  if (prior) { let rid = null; try { rid = JSON.parse(prior).request_id; } catch { } if (rid) record('control_response', { response: { subtype: 'success', request_id: rid }, webui_note: 'folded into the one interrupt on the follow-up init' }); }
  log(`a second Stop inside the window: held (${promptHooks.size ? "the follow-up's prompt hook runs — written now it would drop the kept frame" : 'delivered on the follow-up init or when the window closes'})`);
  return true;
}
function deliverHeldInterrupt(why) {
  if (!stopping || !stopping.heldInterrupt) return false;
  const line = stopping.heldInterrupt; stopping.heldInterrupt = null;
  stopGoes(line);
  log(`the second Stop held in the window delivered (${why})`);
  return true;
}
/** WHAT A FOLLOW-UP'S INIT SAYS ABOUT THE STAMPED FRAMES IT TOOK (B-fcd6). The init of a turn that took a stamped frame
 *  names its uuid in `user_message_uuids`; the init of a turn that took NONE leaves the field OUT, never an empty list
 *  (the real 2.1.308 / 2.1.312 recordings, scripts/fixtures/claude-cli/<v>-stamped.jsonl and 2.1.312-frames.jsonl — a
 *  background-agent notification turn among them; the CLI's own init writer spreads the list it has, so an absent list
 *  is no key at all — test-record-shape reads that writer). So an init without the field is a judgment, «this turn took
 *  none of them» (a background task-notification follow-up), ONLY where this CLI is known to write the names: THIS
 *  PROCESS has already read an init that named a frame (`initNamesSeen` — since B-437e every person frame is stamped, so
 *  a session's first turn is the witness). No witness ⇒ null, «cannot say»: every rider stays kept, as before (a CLI
 *  before 2.1.307, a build that stopped writing the field, a stand-in that never names — the wrong «kept» costs a
 *  repeated message, a wrong «landed» tells the person the agent read words it never saw). The midturn-order r4 rule
 *  read every omission as unknown and left a rider the model HAD read drawn «Unread when stopped».
 *  THE SHAPE ONCE UNRECORDED, NOW RECORDED (主开发 10:59Z named it; B-fcd6's one fenced row recorded it, 2026-11-28 — the real 2.1.332,
 *  scripts/fixtures/claude-cli/2.1.332-stop-rider-notification.json): a Stop with a rider the CLI still holds AND a background
 *  notification is NOT merged into one follow-up there. The rider's own follow-up comes first (its init NAMES it: kept, by this
 *  rule); then, once the window has settled at the CLI's idle, the CLI begins a turn BY ITSELF for the notification (its init names
 *  nothing) — and that turn's request carried the rider as its last unanswered words and was answered. That turn is the Stop's
 *  hold's now (stopHold, above: interrupted on its init, said once — 主开发 r5807). On that version the CLI also SAYS what it holds
 *  (its interrupts' still_queued, its command lifecycle — noteCliQueueWords). Measured on 2.1.332 only. */
let initNamesSeen = false;
function initNames(msg, seen) {
  if (Array.isArray(msg.user_message_uuids)) return msg.user_message_uuids.map(String);
  return seen ? [] : null;
}
/** Every init this process reads: one that names a frame is the witness that this CLI writes the names. */
function noteInitNames(msg) {
  if (Array.isArray(msg.user_message_uuids) && msg.user_message_uuids.length) initNamesSeen = true;
}
/** …and every record the CLI writes on stdout INSIDE the Stop window that carries a rider's stamp — a user record's own uuid,
 *  an attachment's source_uuid (a queued_command: never seen on stdout so far) — says the CLI still held that rider: it is named,
 *  so kept, whatever an init omitted (主开发 11:12Z, the row's condition (1)). The judgment itself stays at the settle. */
function noteWindowRecord(msg) {
  for (const u of [msg.uuid, msg.attachment && msg.attachment.source_uuid]) if (typeof u === 'string' && u) stopping.named.add(u);
}
/** …and what the CLI SAYS it still holds (B-fcd6, 主开发 r5807's fourth law — the fenced recording of 2.1.332): every interrupt's answer
 *  lists `still_queued` (at the person's Stop: the rider; at the follow-up's: none), and `command_lifecycle` names a frame's stamp as
 *  it is queued and started. Inside the window a frame so named is still the CLI's — kept, whatever an init omits. A CLI that says
 *  neither is judged as before (`cliSaid` stays unset, and the settle says so). */
function noteCliQueueWords(msg) {
  const q = msg.type === 'control_response' && msg.response && msg.response.response ? msg.response.response.still_queued : null;
  const ids = Array.isArray(q) ? q : msg.type === 'command_lifecycle' && (msg.state === 'queued' || msg.state === 'started') ? [msg.command_uuid] : [];
  if (Array.isArray(q)) stopping.cliSaid = true;
  for (const u of ids) if (typeof u === 'string' && u) { stopping.named.add(u); stopping.cliSaid = true; }
}
/** A follow-up the Stop window interrupted on its init: remember who it named (every follow-up's, judged once at the settle). */
function noteFollowUpNames(msg) {
  const names = initNames(msg, initNamesSeen);
  if (!names) return;
  stopping.namesSaid = true;
  for (const u of names) stopping.named.add(u);
}
/** A frame that RODE the tool result at Stop counted as held (the CLI may still hold it — r4); a window that closes with
 *  no follow-up turn proves the turn's last request took it: it is the turn's, as read — and the record says so. */
// lane midturn-order r4 (m15): with follow-up turns, the riders are judged ONCE, here, when the window settles — against
// EVERY uuid any follow-up's init named (`stopping.named`; the CLI may split what it held into several follow-ups, each
// naming its own frames): a rider NO follow-up named went into the request built after its tool result (the model read
// it) — landed; a rider some follow-up named was still the CLI's — kept. A CLI whose inits cannot name (before 2.1.307)
// leaves every rider kept, as before; once this CLI has named a frame, an init without the field named none (B-fcd6, initNames above).
function landRiding(why) {
  if (!stopping || !stopping.riding || !stopping.riding.length) return;
  let read = stopping.riding.filter((id) => !doubts.has(id));   // B-4f35: one that may be nowhere rode nothing
  if (!read.length) return;
  if (stopping.follows) {
    if (!stopping.namesSaid) return;
    read = read.filter((id) => { const c = copies.get(id); return !!(c && c.cliUuid && !stopping.named.has(c.cliUuid)); });
    if (!read.length) return;
  }
  if (!stopping.follows) { read = read.filter((id) => { const c = copies.get(id); return !(c && c.cliUuid && stopping.named.has(c.cliUuid)); }); if (!read.length) return; }   // r5807: one the CLI said it still holds is kept
  record('input_handover', { state: 'landed', msg_ids: read });
  settleCopies(read);
  log(`the frame(s) that rode the last tool result went with the turn's last request — landed (${why}${stopping.follows ? `; no follow-up of ${stopping.follows} named them` : ''})`);
  stopping.riding = stopping.riding.filter((id) => !read.includes(id));
}
/** EVERY FRAME A STOP TOUCHED SETTLES ONCE (acceptance r7) — each by name: KEPT (the follow-up's interrupted record holds
 *  it), RIDING with no follow-up (landed — landRiding), RIDING with a follow-up the window interrupted (the CLI still held
 *  it: that turn took it). r6 settled only `kept`, so a riding frame whose follow-up came was never settled — its copy
 *  re-pinned at the buffer's end on every trim, its kept files never dropped. */
function settleStopCopies(why) {
  landRiding(why);
  const isSure = (id) => !doubts.has(id), kept = (stopping.kept || []).filter(isSure), rode = (stopping.riding || []).filter(isSure);   // B-4f35: one that may be nowhere was read by no turn
  settleCopies(kept); settleCopies(rode);
  if (kept.length || rode.length) log(`the Stop's frames settled (${why}): kept [${kept.join(', ')}]${rode.length ? `, riding into the interrupted follow-up [${rode.join(', ')}]` : ''}`);
  // r5807's third law: a frame a Stop kept is unread only while no request that carried it was answered — a follow-up of this window
  // that still reached the model (B-28b1's facts) read what it carried: said read now; the rest wait for the next answered turn
  const unread = kept.concat(rode).filter(Boolean);
  if (unread.length && stopping.lateFollow) record('input_handover', { state: 'landed', msg_ids: unread, via: 'after-stop' });
  unreadKept.push(...(stopping.kept || []).concat(stopping.riding || []).filter((id) => id && !unreadKept.includes(id) && !(stopping.lateFollow && isSure(id))));
  if (unread.length) log(`the Stop's frames: ${stopping.cliSaid ? "judged on the CLI's own words (its interrupts' still-queued lists, its command lifecycle)" : "the CLI said nothing of what it holds — judged on the inits, as before"}`);
  stopping.kept = []; stopping.riding = [];
}

/** A user frame from the server: forwarded when no turn runs; while one runs, HANDED OVER when the person's door says so
 *  (`webui_steer` — plain Enter on a Claude conversation) AND this CLI has proven its state words AND no Stop is
 *  settling, else HELD (published + `queued_input` for its bubble) — a stamp is a request, never a bypass of the gate. */
function submitUser(line, o, { buffered = false } = {}) {
  if (o && typeof o.webui_resend_of === 'string' && o.webui_resend_of) { const gated = resendGate(line, o); if (gated === null) return; line = gated; }   // unit 3: Send again (above)
  // THE PERSON'S FRAME CARRIES ITS STAMP WHATEVER THE TURN (B-437e — rewind in place): the CLI keeps a frame's uuid as
  // the uuid of its own user record of those words (measured on 2.1.312 — a mid-turn frame, a held frame drained into a
  // turn of its own), and that record uuid is what `rewind_conversation` names. Only a MID-TURN frame used to be stamped,
  // so a message sent while idle had no uuid on the page until a reload — no «Rewind to here» on the message a person
  // most often takes back. `frame_stamp {msg_id, cli_uuid}` says it (stdout AND the buffer) as the frame REACHES the CLI
  // (sent now, handed over, or a held one at its drain — one put back or removed never did). The field is NOT `uuid`: a
  // top-level uuid is a record's own key in the restart merge (src/session-store.js). Every line of the base below stays
  // byte for byte (suites pin them); the stamp lines sit beside them.
  if (writes(o)) personWrites(o);   // on hold: their words end it as they come, also where they wait for a turn's end
  if (jumpRestart && opensTurn(o)) { holdFrame(line, o, buffered); return; }   // r13983 N5: THE LAST DOOR — through a kill's restart a turn's frame is held, whatever the ended CLI's last records said
  if (!(turnBusy || cliOwesTurn || stopping) && opensTurn(o) && isPersonFrame(o)) { const st = stampFrame(line, o); line = st.line; sayStamp(o.webui_msg_id, st.uuid); } // said as the next line sends it
  if (!(turnBusy || cliOwesTurn || stopping) || !opensTurn(o)) { forwardUser(line, o, buffered); return; }
  holdFrame(line, o, buffered);
}
/** A turn's frame HELD behind the running turn (the .354 queue) — or, through a kill's restart, behind the jump's message (r13983 N5) */
function holdFrame(line, o, buffered) {
  const msgId = typeof o.webui_msg_id === 'string' ? o.webui_msg_id : '';
  const origin = typeof o.webui_origin === 'string' && o.webui_origin ? o.webui_origin : null;
  // the person's words are a record of the conversation the moment they reach us — before any chip names them (a slash
  // command is not: the CLI records the command it runs in a shape of its own)
  if (!origin && msgId && !isCommandFrame(o)) {
    const st = stampFrame(line, o);
    line = st.line;
    if (recordPersonFrame(o, msgId, st.uuid)) buffered = false;
  }
  const n = ++typedNo, copy = copies.get(msgId);
  if (copy) copy.n = n;
  const stamped = isPersonFrame(o) && typeof o.uuid === 'string' ? o.uuid : null; // the stamp the block above put on it (B-437e)
  if (stamped && o.webui_steer === true && !origin && !isCommandFrame(o) && stateProven && !stopping && !jumpRestart && !jumpFirst()) sayStamp(msgId, stamped); // said as the next line hands it over
  if (o.webui_steer === true && !origin && !isCommandFrame(o) && stateProven && !stopping && !jumpRestart && !jumpFirst()) { handOver(line, { buffered, msgId, via: 'enter' }); return; }   // r13973 J3: never into a CLI a kill ended
  promptQueue.push({ id: `q${++queueSeq}-${process.pid}`, ts: Date.now(), line, msgId, origin, text: frameText(o), preview: framePreview(o), attachments: frameAttachments(o), buffered, n });
  publishQueue();
  record('queued_input', { msg_id: msgId, turn_id: null });
  if (stamped) promptQueue[promptQueue.length - 1].stamp = stamped; // said at its drain, when it reaches the CLI (B-437e)
  if (settleSaid.startsWith('settling')) settleSaid = ''; // a new chip: the settle state is said again for it
  saySettle();
  log(`held a mid-turn frame (${promptQueue.length} held${origin ? ', ' + origin : ''})`);
}

/** The turn ended: ONE held frame goes, the next waits for the end of the turn it starts (order = the strip's order). */
function drainPromptQueue() {
  if (JUMP_THERE && jumpAwait && promptQueue.length && promptQueue[0].jump) return;   // r18712: one over a link at a time, till it is known what became of the one before
  if (HOLD && !(turnBusy || cliOwesTurn || stopping || jumpRestart) && holdGoesFirst()) return;
  if (turnBusy || cliOwesTurn || stopping || jumpRestart || !promptQueue.length) return;   // B-60a0 U3: never into a CLI a kill ended — the restart drains
  const next = promptQueue.shift();
  if (JUMP_THERE && next.jump) jumpAwait = next;
  publishQueue();
  if (next.jump) { clearTimeout(metaTimer); persistMeta(); }   // r18753: and on disk before it goes, or a list from there would still call it «not sent»
  let o = null; try { o = JSON.parse(next.line); } catch {}
  writingJump = next.jump ? next : null;   // r14967 C2: a refusal of the jump's frame finds its entry
  openEntry = next.jump || next.goalWas ? next : null;   // B-2f5a
  let took = false;
  try { took = forwardUser(next.line, o, next.buffered); } finally { writingJump = null; }
  if (!took) { log(`a held frame refused at its drain (${promptQueue.length} still held) — said by its kind; the next one drains now`); drainPromptQueue(); return; }   // r14967 C1: no turn opened — none waits behind it
  if (next.jump) { jumpWritten(next); jumpAwait = next; }   // B-60a0 U3: the jump's message is the CLI's now — its act ends; r13983 N6: kept until the CLI's next init
  if (next.goalWas && next.forJump) armGoalBound(next.forJump);   // r13973 J8: the message waits behind the clearing — bounded
  if (next.stamp) sayStamp(next.msgId, next.stamp); // B-437e: it reached the CLI now
  log(`drained a held frame at the turn end (${promptQueue.length} still held)`);
}

/** STOP MEANS STOP (the 2026-09-07 law) AND PUTS IT BACK (2026-10-24): every held frame is dropped — its own
 *  `queue_op_result {reason:'stopped'}` FIRST (the normalizer clears a chip that left the queue without a result as
 *  "it ran"), then ONE `queue_dropped` that says what happened to EACH frame of this turn (none ⇒ no record), then the
 *  emptied `queue_changed` — all BEFORE the interrupt reaches the CLI, so nothing held can run after it. And the STOP
 *  WINDOW opens (acceptance r2): until the CLI settles, every frame is held and every turn it starts for a frame it
 *  still holds is interrupted on its init (processLine). */
function dropHeldForStop({ keep = false } = {}) {   // B-60a0 U3: `keep` = a jump's «now» — the window opens, the held queue stays
  // EACH handed frame's fate, as the wrapper witnessed it: one the model already read (`riding` — the tool result took it
  // in — or landed) stays in the conversation as read; one the CLI still holds would RUN after the interrupt (measured),
  // so it is KEPT — the turn the CLI starts for it is interrupted on its init. Neither is put back: they are the turn's.
  // A frame that RODE a tool result (`riding`: written before that tool_result line, the model has not spoken since) is
  // NOT landed yet (acceptance r4): written just before the line, it may have missed that request — the CLI then still
  // holds it and runs it after the interrupt. Only the model's next record proves it was read, so at Stop it counts as
  // HELD (the follow-up is interrupted); a window that closes with no follow-up settles it as landed afterwards
  // (landRiding). The window is the model's time to its first record after the tool result, plus the pipe's latency —
  // longer on an ssh keeper session.
  const waited = OFFSET_MODE && !keep ? takeWaitingBack() : { rows: [], opened: false };   // B-a134
  const handedIds = handed.map((h) => h.msgId).filter(Boolean), keptIds = handedIds.filter((id) => !askedRows.some((r) => r.id === id));   // B-fd49: one still asked for is named once it is known that it went (lastWord)
  const riding = handed.filter((h) => h.phase === 'riding').map((h) => h.msgId).filter(Boolean);
  const landedIds = landedThisTurn.slice();
  const held = handed.length + (stopping ? stopping.held : 0);
  const live = turnBusy || cliOwesTurn || !!stopping;
  handed.length = 0; landedThisTurn = []; cliOwesTurn = false;
  if (live) { stopping = { held, follows: stopping ? stopping.follows : 0, riding: (stopping ? stopping.riding || [] : []).concat(riding), heldInterrupt: stopping ? stopping.heldInterrupt || null : null, named: stopping && stopping.named ? stopping.named : new Set(), namesSaid: !!(stopping && stopping.namesSaid), kept: (stopping ? stopping.kept || [] : []).concat(handedIds.filter((x) => !riding.includes(x))), followRun: stopping ? stopping.followRun || null : null }; armBound(); }   // B-28b1: a second Stop inside the follow-up keeps its mark — it is still judged at its result
  const dropped = keep ? [] : promptQueue.splice(0, promptQueue.length);
  endTakenBack(dropped.map((q) => q.msgId), 'stop');   // unit 3's cure: a held Send again put back — its record ends here
  settleCopies(dropped.map((q) => q.msgId)); // put back (or VibeSpace's own): never run — its kept files go
  for (const q of dropped) record('queue_op_result', { op: 'remove', id: q.id, ok: true, msg_id: q.msgId, reason: 'stopped' });
  for (const q of dropped) { if (q.jump) jumpBack(q, 'a Stop dropped it before it ran', 'stop'); else if (q.goalWas) restoreGoal(q); }   // B-60a0 U3: a peer's waiting jump — its words back to the hub (the next turn), never the person's composer
  const putBack = dropped.filter((q) => !q.origin);
  for (const r of waited.rows) { const at = putBack.findIndex((q) => q.n > r.n); putBack.splice(at < 0 ? putBack.length : at, 0, r); }   // B-a134: a held one may be older than one that was handed over while the link was down
  if (putBack.length || keptIds.length || landedIds.length) {
    record('queue_dropped', {
      ...droppedRecordFor(putBack.map((q) => ({ id: q.id, msgId: q.msgId, ts: q.ts, text: q.text, attachments: q.attachments })), { dropId: `${process.pid}-${++dropSeq}`, turnId: null }),
      ...(keep ? { by: 'jump' } : {}),   // B-60a0 U3: the turn a jump stopped — nothing put back, the handed frames' fate as a Stop says it
      ...(keptIds.length ? { kept: keptIds.length, keptIds } : {}),
      ...(landedIds.length ? { landed: landedIds.length, landedIds } : {}),
    });
  }
  if (dropped.length) publishQueue();
  const dropWords = `interrupt: dropped ${dropped.length} held frame(s) (put back=${putBack.length}); handed: ${handedIds.length} kept (${riding.length} of them riding a tool result), ${landedIds.length} landed${live ? ' — the Stop window is open' : ''}`;
  owedOnStop(() => log(dropWords));   // law 6: the drop's own log line (a stat and an append) is owed to the batch's end
  if (waited.opened) endUnsent();
  saySettle();
}
/** THE STOP THAT CAME LATE (B-28b1 — the same row as B-1c04; the coordinator's ruling 2026-11-18: «TELL, DO NOT PRETEND»). The
 *  follow-up the window interrupted on its init still reached the model when the CLI read that second interrupt after its
 *  request had left (about 12 ms after the init, measured on 2.1.312; a loaded machine loses that race — hosted runners: the
 *  stop settled at +57..66 ms and the follow-up reached the mock model). The CLI's own records say so: an assistant record of
 *  that turn before its result (the model answered; a `<synthetic>` record sent nothing — the processLine mark skips it), or
 *  tokens in its result's OWN `usage` — that turn's main-thread calls only (recorded on 2.1.312: a background agent's calls
 *  land in model_usage_since_last_result, never in `usage`; a follow-up that sent nothing says 0/0), on every CLI version. A
 *  request the CLI aborted before the model's first event leaves neither (the heavy suite's mock counts that one).
 *  → null, or the fact the follow-up's result carries: { follow, how: 'answered' | 'billed', cut (false: it ran to its end), tokens? } */
function stopLateOf(result, run) {
  const sum = (o, keys) => keys.reduce((a, k) => { const v = Number(o && o[k]); return a + (Number.isFinite(v) && v > 0 ? v : 0); }, 0);
  const tokens = sum(result && result.usage, ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens']);
  if (!run.answered && !(tokens > 0)) return null;
  return { follow: run.n, how: run.answered ? 'answered' : 'billed', cut: !(result && result.subtype === 'success'), ...(tokens > 0 ? { tokens } : {}) };
}
/** The Stop window closes: the CLI settled (its idle — or its result, where it says no state word). */
function settleStop(why) {
  if (!stopping) return;
  settleStopCopies(why); // the follow-up's interrupted record holds the kept frames (and a riding one it took)
  deliverHeldInterrupt(`the window settled: ${why}`);
  log(`stop settled (${why}): ${stopping.held} frame(s) the CLI held at Stop, ${stopping.follows} follow-up turn(s) interrupted`);
  stopping = null;
  armBound();
}

/** Why a held row may NOT be handed over (null = it may): a command only runs between turns; a row VibeSpace typed is
 *  never the person's to push into the turn; a Stop that has not settled takes nothing in; a CLI that never said a
 *  state word cannot be trusted to run what it was handed (acceptance r2). */
// ── B-60a0 U3 (主开发 r13948 / r13950): A PEER's MESSAGE THAT JUMPS THE QUEUE — CLAUDE's CHAT WRAPPER ──
// The hub's chat-jump rung (src/server/conversation-deliver.js) writes ONE `peer-message` frame with `jump` + `jumpId` into THIS process
// — a peer's only, at a level this process adverts (caps.jumpLevels), while the conversation's turn runs. The «gap» stays Claude's own
// CLI inbox (taken into the running turn at its next step); this process serves the two levels that STOP the turn:
//   now   the protocol's interrupt (its own request id), as a person's Stop reaches the CLI — with the Stop WINDOW (a frame the CLI still
//         holds is interrupted on its follow-up's init) — but the held queue is KEPT and NO Stop hold is opened (a jump is not the
//         person's Stop): the message runs FIRST when the window settles, then the held frames in their order;
//   kill  the CLI process ended at once by THIS process's handle, what it started by identity (src/jump-kill.js, the one kill road);
//         this process STAYS and starts a NEW CLI on the SAME conversation through its ordinary start (startChild), its list made by
//         the adapter's builder (claudeRestartArgs — held equal to the hub's own resume road by a parity leg); the killed turn ends in
//         every reader (endKilledTurn); the message is the new CLI's first frame.
// The message enters the CLI as a user frame: `<head>\n<text>` when this jump stopped a turn (jump-kill.js jumpHead: the agent's line),
// the text alone otherwise; it carries `webui_origin` (the CLI strips it): never the person's, so it never ends a Stop's hold. An
// idle process runs it as the wake it is, its level unused. The receiver's ONE notice is `jump_notice` (U2's facts + `cli`; the page
// words it, src/lib/notice-words.js jumpNoticeWords). The answer is the rpc lane's own `peer_result` {ok, mode, jump:{level, did}} —
// its mode settles the money (the hub's reservation: carried when the frame's turn starts, returned when it is handed back); a jump
// that leaves unwritten (a person's Stop or remove, a stop that never came, the CLI's end) hands its words back — `peer_result` ok:false
// + its text, no mode (the hub's hand-back: its slot returned, the words on the next turn) — with ONE `jump_result` {did:'lost', why}.
const CLI_NAME = 'Claude Code';   // the notice names the CLI by its display name — data the page words, never an id it compares
const JUMP_STOP_BOUND_MS = Math.max(50, Number(process.env.CLAUDE_WEBUI_JUMP_STOP_MS) || 10000);   // an interrupt the CLI never answers (it answers in ms, measured)
let jumpSeq = 0;
let jumpAct = null;       // a «now» acting: { entry, at, ended, bound } — until its message reaches the CLI (or goes back)
let jumpList = null;      // the restart's list for the ONE startChild call that uses it (restartAfterJump)
let jumpCwd = null;       // r13973 J1: …and its folder (claudeRestartCwd: where the CLI said it runs)
let jumpFresh = null;     // r13973 J7: the restart's new handle until its spawn's own word (the 'spawn' event) — or its error
let cliCwd = null;        // r13973 J1: the folder the CLI SAID it runs in (its main init's cwd — a worktree start's tree)
let jumpRestart = null;   // a «kill»'s restart in flight: { old (the ended CLI's handle), entry, kill (the kill road's answer) }
let jumpAwait = null;     // r13983 N6: the jump drained into the CLI, until the CLI's next main init (an end before it hands the message back, said)
const jumpReplaced = new WeakSet();   // the handles a kill replaced: a late chunk of their output is never read as the new CLI's
// r13950 (2): WHAT WAS RELAYED INTO THE CLI SINCE ITS START, AS THE CLI ACCEPTED IT — the hub's model / permission-mode / flag-settings
// frames pass through this process on their way to the CLI; each is kept by its request id and TAKEN only when the CLI answers it
// success (a refused mode — bypass on a session not started bypass-capable — never reaches a restart). A restart carries them: the model
// and the mode as the start's own flags (claudeRestartArgs `now`), the flag settings (effort, ultracode, the fallback policy) as ONE
// apply_flag_settings frame to the new CLI before its first message. A folder the person added by /add-dir is not carried: the notice
// says so by name.
const relayed = { now: {}, flags: null, addDirs: 0 };
// r13983 N7: THE MODE AS THE PERSON HAD IT — the start's own (its argv; with none, the CLI's first word of it), then each mode the person
// set that the CLI accepted; never a mode the CLI entered by itself (its init says that one — the restart carries it, the notice names it)
let personMode = null;
const relayAsked = new Map();   // request id → { kind, value } — at most 32
function noteRelayAsk(o) {
  const r = o && o.request, id = o && typeof o.request_id === 'string' ? o.request_id : '';
  if (!id || !r || typeof r !== 'object') return;
  if (r.subtype === 'set_model') relayAsked.set(id, { kind: 'model', value: typeof r.model === 'string' ? r.model : null });
  else if (r.subtype === 'set_permission_mode' && typeof r.mode === 'string' && r.mode) relayAsked.set(id, { kind: 'permissionMode', value: r.mode });
  else if (r.subtype === 'apply_flag_settings' && r.settings && typeof r.settings === 'object' && !Array.isArray(r.settings)) relayAsked.set(id, { kind: 'flags', value: r.settings });
  else return;
  while (relayAsked.size > 32) relayAsked.delete(relayAsked.keys().next().value);
}
function noteRelayAnswer(msg) {
  const resp = msg && msg.response;
  const id = resp && typeof resp.request_id === 'string' ? resp.request_id : '';
  const ask = id ? relayAsked.get(id) : null;
  if (!ask) return;
  relayAsked.delete(id);
  if (resp.subtype !== 'success') return;
  if (ask.kind === 'flags') relayed.flags = { ...(relayed.flags || {}), ...ask.value };
  else relayed.now[ask.kind] = ask.value;
  if (ask.kind === 'permissionMode') personMode = ask.value;   // r13983 N7: the person's own, accepted
}
// r13948 fence 3: THE CLI's OPEN ASKS — a permission card, a question, a helper's ask is a control_request the CLI writes and the hub
// answers on stdin (control_response) or the CLI withdraws (control_cancel_request). A CLI a kill ended answers none of them: each still
// open is withdrawn on its behalf (endKilledTurn), so every card and its For-you item ends.
const openAsks = new Set();
const jumpFrameOf = (entry, head) => { const j = entry.jump; return JSON.stringify({ ...(j.uuid ? { uuid: j.uuid } : {}), type: 'user', message: { role: 'user', content: [{ type: 'text', text: head ? `${JK.jumpHead(j.level, j.sender)}\n${j.peerText}` : j.peerText }] }, webui_origin: 'jump' }); };
/** THE FRAME → `peer_result`, as every frame of the rpc lane, with what it did: ran (no turn of its own to stop: an idle process runs it
 *  now; a stop or a restart already under way, or the CLI's own turn for what it holds: it runs FIRST once one can) · stopped · killed. */
function takeJumpFrame(msg) {
  const text = String(msg.text || '');
  if (!text.trim()) return;
  const fromName = msg.fromName ? String(msg.fromName).slice(0, 200) : null;
  const peerKind = msg.kind === 'notification' ? 'notification' : 'peer';
  const level = msg.jump == null ? null : String(msg.jump).slice(0, 12);
  const back = (reason) => record('peer_result', { ok: false, mode: 'undelivered', reason, text, fromName, peerKind });
  // a jump rides only a peer's frame, at a level this process serves — any other is refused, its words back (never a plain message here)
  if (level === null) { back("this agent takes another session's message through its CLI inbox — a frame written here carries a jump"); return; }
  if (peerKind !== 'peer' || !jumpLevels().includes(level)) { back(`this agent's wrapper serves no «${level}» jump`); return; }
  if (JUMP_THERE && !shuttingDown && (!child || childDead || !feed.stood || feed.holds || remoteExited !== null || remoteMayRun)) { back('the connection to its machine is down'); return; }   // r18712: a stop given to a link that is down would come late
  if ((childDead && !jumpRestart) || shuttingDown) { back('its CLI has ended'); return; }
  const sender = fromName || 'another session';
  const jumpId = typeof msg.jumpId === 'string' && msg.jumpId ? msg.jumpId.slice(0, 80) : null;
  const asks = level === 'kill' && msg.asks && typeof msg.asks === 'object' ? msg.asks : null;   // r13987 road (a): the hub's own ask rules, as DATA (the builder judges them)
  const entry = { id: `q${++queueSeq}-${process.pid}`, ts: Date.now(), line: '', msgId: '', origin: 'jump', text: '', preview: `[jump · ${level}] ${text.replace(/\s+/g, ' ').trim()}`.slice(0, 120), attachments: [], buffered: false,
    jump: { level, jumpId, sender, fromName, peerText: text, peerKind, n: ++jumpSeq, asks, ...(JUMP_THERE ? { uuid: randomUUID() } : {}) } };   // `uuid`: the stamp by which a program on another machine names it (r18712)
  entry.line = jumpFrameOf(entry, false);
  const answer = (mode, jump) => record('peer_result', { ok: true, mode, jump: { level, ...jump } });
  if (JUMP_THERE && !turnBusy && !cliOwesTurn && !stopping && !jumpAct) { placeJump(entry); answer('queued', { did: 'ran' }); drainPromptQueue(); return; }   // r18712: …over a link it goes by the queue, so what becomes of it is followed
  if (!turnBusy && !cliOwesTurn && !stopping && !jumpRestart && !jumpAct) {   // no turn runs: the wake it is, its level unused
    let o = null; try { o = JSON.parse(entry.line); } catch { }
    writingJump = openEntry = entry;   // r14967 C2: a refusal of its frame finds its entry (its words back, its code true); B-2f5a: and so does a Stop in the hook on it
    try { forwardUser(entry.line, o, false); } finally { writingJump = null; }
    if (entry.handedBack) openEntry = null;
    if (!entry.handedBack) answer('turn', { did: 'ran' });   // r14967 C2: a refused frame went back — never «ran»
    return;
  }
  if (!turnBusy || stopping || cliOwesTurn || jumpRestart || jumpAct) {   // no turn of its own to stop now: FIRST once one can
    placeJump(entry);
    answer('queued', { did: 'ran' });
    return;
  }
  if (level === 'kill' && !convId) { back('its conversation has no id yet (its CLI has not said its first word) — a new process could not resume it'); return; }
  if (level === 'kill' && !RCWD({ startArgs: args, announced: cliCwd, launch: process.cwd() })) { back('its conversation runs in a git worktree whose folder its CLI has not named yet — a new process could not start where it lives'); return; }   // r13973 J1
  if (level === 'kill' && !RA(args, convId, relayed.now, asks)) { back('its permission mode changed since its start and the jump carried no ask rules for the new one — a new process could not start as the person set it'); return; }   // r13987 road (a), its second fence
  // B-2f5a (主开发 r18778 (a)): THE TURN HAS NOT SAID ITS FIRST WORD. Stopped now, the message it is opened with is lost. So the jump waits for that word, at the queue's head, JUMP_STOP_BOUND_MS at most (behind the refusals: those are known now)
  if (unbegun()) { placeJump(entry, true); jumpAct = { entry, at: Date.now(), ended: false, bound: null, opens: true }; awaitStopWord(); answer('queued', { did: 'waits' }); log(`jump ${level}: the running turn has not begun yet: it waits for its first word`); return; }
  placeJump(entry, true);
  if (level === 'kill') { const k = actKill(entry); answer('queued', { did: 'killed', kill: { listed: k.listed, ended: k.ended, noList: k.noList, cut: k.cut } }); }
  else if (JUMP_THERE) { askStop(entry); if (!entry.handedBack) answer('queued', { did: 'asked' }); }
  else { actNow(entry); answer('queued', { did: 'stopped' }); }
}
/** a jump waits at the queue's head: behind the jumps already there (`first`: before them — the one that acts runs first) */
function placeJump(entry, first = false) {
  let at = 0;
  if (!first) while (at < promptQueue.length && (promptQueue[at].jump || promptQueue[at].goalWas)) at++;
  promptQueue.splice(at, 0, entry);
  publishQueue();
}
/** r13950 (2) / fence 2: A RUNNING GOAL IS NOT CONTINUED — the CLI's own goal loop would carry on after the jump's turn (its Stop hook
 *  keeps a turn going while the goal is unmet): `/goal clear` reaches the CLI right BEFORE the message, the wrapper's record of the goal
 *  is cleared, and the notice says so. A person's Stop or remove of that line before it ran puts the record back (restoreGoal). → the
 *  notice's `back` list */
function goalStopForJump(entry) {
  if (!meta.goal || meta.goalStatus !== 'active') return [];
  const was = { goal: meta.goal, goalStatus: meta.goalStatus, goalSetAt: meta.goalSetAt || null };
  meta.goal = null; meta.goalStatus = null; meta.goalSetAt = null;
  scheduleMeta();
  const frame = { type: 'user', message: { role: 'user', content: [{ type: 'text', text: '/goal clear' }] }, webui_origin: 'jump' };
  const g = { id: `q${++queueSeq}-${process.pid}`, ts: Date.now(), line: JSON.stringify(frame), msgId: '', origin: 'jump', text: '', preview: '/goal clear', attachments: [], buffered: false, goalWas: was, forJump: entry };   // r13973 J8: the message behind it
  promptQueue.splice(Math.max(0, promptQueue.indexOf(entry)), 0, g);
  log("jump: the running goal is cleared before the message (the CLI's goal loop would carry on after it)");
  return ['goal'];
}
function restoreGoal(q) {
  if (!q || !q.goalWas || meta.goal) return;
  meta.goal = q.goalWas.goal; meta.goalStatus = q.goalWas.goalStatus; meta.goalSetAt = q.goalWas.goalSetAt;
  scheduleMeta();
}
/** THE RECEIVER's NOTICE — U2's facts and words (the page words the same facts in its own language: src/lib/notice-words.js
 *  jumpNoticeWords), `cli` naming this harness; `back` = what did not survive the stop, each by name (r13950 (2)). */
const jumpNoticeText = (j) => (JK && typeof JK.jumpNoticeText === 'function' ? JK.jumpNoticeText(j) : '');   // B-60a0 U4: the words ONCE, in src/jump-kill.js (Codex's wrapper says them too)
/** r13973 J6: THE ONE MORE LINE when a jump the receiver was told about did not run — by its code (the page words the same code in its
 *  own language: src/lib/notice-words.js jumpNoticeWords `lost`); the words then ride the conversation's next turn (the hub's hand-back) */
const JUMP_LOST = (JK && JK.JUMP_LOST) || {};   // r13989: the words ONCE, in src/jump-kill.js — the hub's own hand-back says the same line
const jumpLostText = (j) => (JK && typeof JK.jumpLostText === 'function' ? JK.jumpLostText(j) : '');
/** r13983 N3 (a): A RESULT THAT SAYS IT WAS INTERRUPTED — the real CLI names it (2.1.312: terminal_reason aborted_tools / aborted_streaming);
 *  a CLI that names no reason ends an interrupted turn as error_during_execution with no words of its own (measured on 2.1.312: `result`
 *  absent). The CLI's own end already in the pipe when the interrupt left (a wall's, a turn that finished) says neither. */
const saysInterrupted = (m) => (typeof m.terminal_reason === 'string' ? m.terminal_reason.startsWith('aborted') : m.subtype === 'error_during_execution' && typeof m.result !== 'string');
function sayJump(entry, { noList = false, back = [] } = {}) {
  entry.told = true;   // r13973 J6: the receiver was told it runs now — if it then does not, the page says so too
  const j = { level: entry.jump.level, sender: entry.jump.sender, cliName: CLI_NAME, ...(noList ? { noList: true } : {}), ...(back.length ? { back } : {}) };
  record('jump_notice', { jump: j, text: jumpNoticeText(j) });
  durable();   // the notice changes what the conversation is: in the file before it is said (as the queue's own records)
}
/** JUMP OVER A LINK (row B-60a0, 主开发 r18712): «now» for a Claude on another machine. Here the interrupt is read in the tick it is written in; there it may come late, or never. The laws:
 *    the turn is stopped once that program SAYS SO: it answers an interrupt before it ends the turn (recorded: 2.1.312, 2.1.332). Until then nothing is said and no Stop window opens; what is
 *      typed meanwhile is held, or it would be read behind the interrupt, before this message. From that answer on it is a «now» as here (actNow)
 *    it is meant for the turn that runs as it is written, and Claude's interrupt can name none. So it is NEVER GIVEN AGAIN (flushQueue, isStop), and where no answer comes in time the link it
 *      went on is ended: the next attach asks that machine for it, and to ask closes (B-4816): what had not arrived never will. An agent before 2.369.463 closes nothing: a limit
 *    a turn that ends by itself first was not stopped: the message runs as the wake it is, behind the interrupt in the same stream
 *    the message goes again where that machine counts that it did not come (goAgain); where nobody can say, it is never given again and its sender is told so (jumpUnsure) */
const isAsk = (o) => !!o && o.type === 'control_request' && /^vs-jump-\d/.test(String(o.request_id)) && !!o.request && o.request.subtype === 'interrupt';
const isAskLine = (l) => l.length <= 4096 && l.includes('"interrupt"') && isAsk(lineOf(l));   // (looked at before it is read, as isStop: a waiting line may hold pictures)
const asking = () => (jumpAct && jumpAct.there) || null, jumpFirst = () => !!asking() || !!(jumpAct && jumpAct.opens);   // `jumpFirst`: what is typed meanwhile runs behind it
function askStop(entry) {
  const id = `vs-jump-${process.pid}-${++handSeq}`, line = JSON.stringify({ type: 'control_request', request_id: id, request: { subtype: 'interrupt' } });
  jumpAct = { entry, at: Date.now(), ended: false, bound: null, there: { id, line, feed, cut: false } };
  awaitStopWord();
  log('jump now: the program on that machine is asked to stop its running turn');
  sendChild(line);
}
/** the turn it waited for has said its first word (`opens`): the level acts on it, in that step. (Not one that a person's Stop cut there: that Stop gave the jump back) */
function firstWordCame() {
  const { entry } = jumpAct; clearTimeout(jumpAct.bound); jumpAct = null;
  if (entry.jump.level === 'kill') {
    if (!convId || !RCWD({ startArgs: args, announced: cliCwd, launch: process.cwd() }) || !RA(args, convId, relayed.now, entry.jump.asks)) { jumpBack(entry, 'a new process could not take the conversation as the person set it', 'ended'); return; }
    actKill(entry);
  } else if (JUMP_THERE) askStop(entry); else actNow(entry);
}
/** its answer has this long, and so has the end of the turn behind it: from the asking, or from the moment a link stands again. While none stands there is nothing to wait for */
function awaitStopWord(stands = true) {
  const act = jumpAct;
  if (!act || (act.there && !act.there.id)) return;
  clearTimeout(act.bound); act.bound = null;
  if (!stands) return;
  if (act.opens) { act.bound = setTimeout(() => { if (jumpAct !== act || shuttingDown) return; beginBatch(); try { jumpBack(act.entry, `the turn before it had not begun within ${JUMP_STOP_BOUND_MS} ms`, 'bound'); } finally { endBatch(); } }, JUMP_STOP_BOUND_MS); if (act.bound.unref) act.bound.unref(); return; }
  if (!act.there) { act.bound = setTimeout(() => jumpStopBound(act.entry), JUMP_STOP_BOUND_MS); return; }
  act.bound = setTimeout(() => {
    if (jumpAct !== act || shuttingDown) return;
    if (act.there.feed === feed && !act.there.cut && child && !childDead) { act.there.cut = true; act.bound = null; log(`jump now: no answer within ${JUMP_STOP_BOUND_MS} ms — this link is ended, so that the interrupt cannot arrive later`); child.kill('SIGTERM'); return; }
    beginBatch();
    try { jumpBack(act.entry, `the running turn did not stop within ${JUMP_STOP_BOUND_MS} ms of the interrupt`, 'bound'); } finally { endBatch(); }
  }, JUMP_STOP_BOUND_MS);
  if (act.bound.unref) act.bound.unref();
}
/** the answer (or the end of a turn that says it was interrupted): that turn is stopped, and the rest is a «now» as here. An interrupt that program refuses stops nothing. Where the turn it was meant for
 *  had ended by itself, its answer says nothing: a turn that it stopped instead says so at its own end */
function stopWordCame(msg) {
  const act = jumpAct; clearTimeout(act.bound);
  if (msg.type === 'control_response' && msg.response.subtype !== 'success') { jumpBack(act.entry, 'the program on that machine refused to stop its turn', 'bound'); return; }
  if (msg.type === 'control_response' && act.ended) { act.there.id = ''; return; }
  actNow(act.entry, true);
}
/** the interrupt did not come to that machine, and is not given again: the turn goes on, the message takes the ordinary way, and one line says so */
function askLost(line, why) {
  const act = jumpAct;
  log('jump now: the interrupt did not arrive on that machine: it is not given again');
  if (!act || !act.there || act.there.line !== line) return;
  jumpBack(act.entry, why === 'exit' ? 'its CLI ended before the stop arrived' : 'the connection to its machine dropped before the stop arrived', why === 'exit' ? 'ended' : 'link');
}
/** NOBODY CAN SAY WHETHER IT RAN (r18712 (a), as r18408 has it for a person's message): the link it went on died, no machine counted it, and that program did not name it; or a turn of that program is over that may have
 *  taken it in, and no word says so. Never given again */
function jumpUnsure() {
  const { jump: j } = jumpAwait, { peerText: text, fromName, peerKind } = j, why = 'the program on that machine did not say whether it ran';
  jumpAwait.handedBack = true; jumpAwait = null;
  record('peer_result', { ok: false, maybe: true, reason: why, text, fromName, peerKind });
  record('jump_result', { jumpId: j.jumpId, level: j.level, did: 'unknown', why, at: Date.now() });
  const n = { level: j.level, sender: j.sender, cliName: CLI_NAME, unsure: true };
  record('jump_notice', { jump: n, text: JK.jumpUnsureText(n) }); durable();
  publishQueue();
}
/** what that program says of a message that went over a link. IT RAN: its turn's first word names it (one whose prompt was never checked is back by then: neverChecked), or its queue's word says that it ended, or began within a turn that runs. IT DID NOT: its queue's word says that it left there unrun, each word
 *  with its own answer (UNRUN); the words come back. IT HAS IT (`queued`): no proof that it ran. A program takes what stands in its queue into the turn that runs, and no recording shows a word about that; one still in its
 *  queue begins a turn of its own as that one ends. So a turn that is over with it not named leaves a doubt, and the doubt has an end (r18753): nothing begins soon after, or the next turn is over too without a word of it:
 *  nobody can say (doubtsSaid) */
const UNRUN = new Map([['cancelled', ['a Stop dropped it before it ran', 'stop']], ['discarded', ['the program on that machine dropped it from its queue', 'removed']], ['refused', ['the program on that machine refused it', 'refused']]]);
function jumpNamed(msg) {
  const q = jumpAwait, uuid = q.jump.uuid, sys = msg.type === 'system' ? msg.subtype : '', of = msg.type === 'command_lifecycle' && msg.command_uuid === uuid ? msg.state : '';
  if ((sys === 'init' && Array.isArray(msg.user_message_uuids) && msg.user_message_uuids.includes(uuid)) || (of === 'started' && turnBusy && !awaitingStart) || of === 'completed') { jumpAwait = null; publishQueue(); return; }
  if (of === 'started') { q.taken = true; q.unsure = false; return; }   // B-2f5a: its own turn is to begin: not before its prompt was checked
  if (UNRUN.has(of)) {
    for (const x of openers) if (x.line === q.line) x.gone = true;   // the turn that it was to open is waited for no longer
    jumpAwait = null; jumpBack(q, ...UNRUN.get(of)); armDoubts(); return;
  }
  if (of === 'queued') { q.taken = q.began = true; q.unsure = false; return; }
  if (sys === 'init') q.began = !inputQueue.includes(q.line);
  else if (sys === 'session_state_changed' && msg.state === 'idle' && q.began && (q.idles = (q.idles || 0) + 1) <= 2) { q.passed = true; armDoubts(); }
}

/** NOW: the Stop's road to the CLI — the window opens (the held queue kept), the interrupt goes out in this tick; no hold. `asked`: over a link it went out before, and is answered (askStop) */
function actNow(entry, asked = false) {
  entry.line = jumpFrameOf(entry, true);
  const back = goalStopForJump(entry);
  handedAfterStop = true;   // r5172: the interrupt reaches the CLI first — the handed records' synced write is owed to the batch's end
  try { dropHeldForStop({ keep: true }); } finally { handedAfterStop = false; }
  if (!asked) sendChild(JSON.stringify({ type: 'control_request', request_id: `vs-jump-${process.pid}-${++handSeq}`, request: { subtype: 'interrupt' } }));
  jumpAct = { entry, at: Date.now(), ended: false, bound: setTimeout(() => jumpStopBound(entry), JUMP_STOP_BOUND_MS) };
  if (jumpAct.bound.unref) jumpAct.bound.unref();
  sayJump(entry, { back });
  publishQueue();
  log(`jump now: the running turn is interrupted — the message runs first when the CLI settles (${promptQueue.length - 1} other frame(s) held behind it)`);
}
/** fence 3: the CLI never answered the interrupt (its turn never ended) — the message goes back, said; nothing waits for ever. A turn
 *  that ended is the Stop window's to settle (its own bounds), and the message runs first after it. */
function jumpStopBound(entry) {
  if (!jumpAct || jumpAct.entry !== entry || jumpAct.ended) return;
  log(`jump now: the running turn did not end within ${JUMP_STOP_BOUND_MS} ms of the interrupt — the message goes back (it rides the conversation's next turn)`);
  beginBatch();
  try { jumpBack(entry, `the running turn did not stop within ${JUMP_STOP_BOUND_MS} ms of the interrupt`, 'bound'); } finally { endBatch(); }
}
/** KILL: the one kill road — what the CLI started listed first, the CLI ended by this process's handle, the listed ones by identity. */
function actKill(entry) {
  entry.line = jumpFrameOf(entry, true);
  const back = goalStopForJump(entry);
  if (relayed.addDirs > 0) back.push('add-dir');
  if (typeof RML === 'function' && RML(args, RA(args, convId, relayed.now, entry.jump.asks), personMode)) back.push('mode');   // r13983 N7: the mode did not come back as the person had it
  const old = child;
  jumpRestart = { old, entry, kill: null, at: Date.now() };
  jumpReplaced.add(old);
  const k = JK.killWithDescendants(old, { PI, log });
  jumpRestart.kill = k;
  try { old.stdin.destroy(); } catch { }
  log(`jump kill: the CLI ended by its handle (${k.killed ? 'signalled' : 'it had already ended'}); ${k.noList ? 'no process list on this machine: only the CLI process' : `${k.listed} it started listed, ${k.ended} ended by identity${k.stale ? `, ${k.stale} gone or another process now` : ''}${k.unknown ? `, ${k.unknown} not judged` : ''}${k.refused ? `, ${k.refused} not ours` : ''}${k.cut ? ', the list cut at its bound' : ''}`} — a new CLI starts on the same conversation, the message first`);
  sayJump(entry, { noList: !!k.noList, back });
  publishQueue();
  return k;
}
/** The ended CLI's exit: its pipes are read to their end first (its last records are the killed turn's), never waited on for ever. */
function jumpCloseThen(old, code, sig) {
  let went = false;
  const go = () => { if (went) return; went = true; restartHeldThen(() => restartAfterJump(code, sig)); };
  old.once('close', go);
  const t = setTimeout(go, 1000); if (t.unref) t.unref();   // a pipe a process the list missed holds open
}
/** A SUITE's HOLD (r13973 J3's legs, placed by fact, never a clock): with $CLAUDE_WEBUI_JUMP_RESTART_HOLD naming a file, the restart
 *  waits until that file exists (polled every 20 ms, 60 s at most) — what arrives meanwhile meets the restart's window. Unset: at once. */
function restartHeldThen(fn) {
  const f = process.env.CLAUDE_WEBUI_JUMP_RESTART_HOLD || '';
  if (!f) { fn(); return; }
  const until = Date.now() + 60000;
  const poll = () => { if (fs.existsSync(f) || Date.now() > until || shuttingDown) fn(); else { const t2 = setTimeout(poll, 20); if (t2.unref) t2.unref(); } };
  poll();
}
/** fence 1 + 5 + r13950 (3): ONE new CLI, through the ordinary start, after the old one ended — its identity on disk at once, said. */
function restartAfterJump(code, sig) {
  const bound = new Promise((r) => { const t = setTimeout(r, DEAD_READ_MS + 500); if (t.unref) t.unref(); });
  Promise.race([settleOnExit().catch((e) => log(`handed at the jump's kill: not settled (${e && e.message})`)), bound]).finally(() => {
    if (shuttingDown) return;
    let endNow = false;
    beginBatch();
    try {
      endKilledTurn();
      lineBufB = Buffer.alloc(0);   // the ended CLI's cut last line is never the new CLI's first
      const list = typeof RA === 'function' ? RA(args, convId, relayed.now, jumpRestart && jumpRestart.entry ? jumpRestart.entry.jump.asks : null) : null;   // r13987 road (a): its ask rules by its own mode
      const cwd = typeof RCWD === 'function' ? RCWD({ startArgs: args, announced: cliCwd, launch: process.cwd() }) : null;   // r13973 J1: where the CLI said it runs
      let started = false;
      if (list && cwd) { jumpList = list; jumpCwd = cwd; try { started = startChild() === true; } finally { jumpList = null; jumpCwd = null; } }   // the ordinary start, this list and folder for this one call
      if (!started) { endNow = true; restartFailed(list && cwd ? 'its spawn failed' : 'no restart list or folder'); }
      else {
        // r13973 J7: THE SPAWN's OWN WORD FIRST — the record, the identity and the drain wait for it; its error ends as at any end
        const fresh = child;
        jumpFresh = fresh;
        fresh.once('spawn', () => restartSpawned(fresh));
      }
    } finally { endBatch(); }
    if (endNow) finalize(code, sig);
  });
}
/** r13973 J7: the new CLI is up — its identity on disk at once and said, the gate opened, the relayed settings first, the message first. */
function restartSpawned(fresh) {
  if (jumpFresh !== fresh || shuttingDown) return;
  jumpFresh = null;
  beginBatch();
  try {
    openGateAfterKill();
    if (metaTimer) { clearTimeout(metaTimer); metaTimer = null; }
    persistMeta();   // r13950 (3): the new CLI's number and birth are what every reader of the side file reads from now on
    record('jump_restart', { at: Date.now() });   // the hub moves its own record of the CLI's identity (src/server/stdout/claude-stream-json.js)
    durable();
    jumpRestart = null;
    // r13983 N4: THE WINDOW's ORDER — the stored settings FIRST, then every line that waited through the restart in its order (a setting
    // relayed meanwhile is the newer word and lands after the stored one), then the message (a goal's clear right before it), then the held
    if (relayed.flags) sendChild(JSON.stringify({ type: 'control_request', request_id: `vs-jump-flags-${process.pid}-${++handSeq}`, request: { subtype: 'apply_flag_settings', settings: relayed.flags } }));
    for (const l of inputQueue.splice(0, inputQueue.length)) sendChild(l);
    drainPromptQueue();
  } finally { endBatch(); }
}
/** r13973 J7: no new CLI — the waiting jumps go back (said), and the wrapper ends as at any end of its CLI (the caller's finalize). */
function restartFailed(why) {
  log(`jump kill: no new CLI could start on the conversation (${why}) — this wrapper ends as at any end of its CLI`);
  jumpFresh = null;
  for (const q of promptQueue.slice()) if (q.jump) jumpBack(q, `its CLI could not start again after the kill (${why})`, 'ended');
  jumpRestart = null;
}
/** fence 3: THE KILLED TURN ENDS IN EVERY READER — its CLI can no longer say so. Each ask it left open is withdrawn on its behalf (the
 *  CLI's own control_cancel_request: the hub ends the card and its For-you item); each helper it ran ended with it (task_notification
 *  'killed': its view closes); its turn's end — `result` error_during_execution, then 'idle' — what every reader already reads for an
 *  interrupted turn; each marked `webui_jump`. The turn gate: nothing runs, nothing owed (its handed frames were settled by its exit). */
function endKilledTurn() {
  LETTERS?.ended();
  const mark = { level: 'kill' };
  TIMERS?.clear(); timersFired = []; cutRun = null;   // its timers lived in it alone
  for (const id of openAsks) record('control_cancel_request', { request_id: id, webui_jump: mark });
  openAsks.clear();
  for (const [tuid, task] of Object.entries(meta.tasks)) {
    if (!task || task.status !== 'running') continue;
    record('system', { subtype: 'task_notification', task_id: task.id || null, tool_use_id: tuid, status: 'killed', summary: "ended with its CLI process (a jump's kill)", session_id: convId, webui_jump: mark });
    delete meta.tasks[tuid];
  }
  // B-939e: every task of that program's ended with it, also one the table above does not hold — its list is empty now. A word of ours is no line
  // of the CLI's: the facts hear it here. Its own uuid: the hub hands its facts a record once, by that name, and a second kill's would pass for the first's
  const none = { subtype: 'background_tasks_changed', tasks: [], uuid: randomUUID(), session_id: convId, webui_jump: mark };
  record('system', none);
  noteFacts({ type: 'system', ...none });
  // r13973 J2: NO money fact (no cost, no turn count, no duration — the one cost fold reads a total, and a made-up nought would close a
  // segment); a deliberate stop by its mark (webui_jump — the hub's reader reads it as one: src/server/stdout/claude-stream-json.js)
  if (turnBusy || cliOwesTurn || stopping || awaitingStart) record('result', { subtype: 'error_during_execution', is_error: true, session_id: convId, webui_jump: mark });
  if (stateProven) record('system', { subtype: 'session_state_changed', state: 'idle', session_id: convId, webui_jump: mark });
  meta.streaming = false; scheduleMeta();
  durable();
  JOURNAL?.rest?.(() => turnBusy);   // …as at any turn's end
}
/** r13973 J3: THE TURN GATE STAYS SHUT THROUGH THE RESTART — a person's frame is held (the jump's message runs first), a hand-over is
 *  refused (notSteerable: 'restarting'), a line for the CLI waits for the new one (sendChild) — and opens at the new CLI's spawn: nothing
 *  runs, nothing owed (the frames handed to the ended CLI were settled by its exit) */
function openGateAfterKill() {
  if (stopping) settleStop("its CLI was ended by a jump's kill");   // the Stop window's own settle (its frames, its held interrupt)
  turnBusy = false; awaitingStart = false; cliOwesTurn = false; handed.length = 0; landedThisTurn = []; cliState = null;
  if (earlyStop) dropEarly();   // B-2f5a: nothing of the ended CLI's turn is waited for
  stopOut = hookCut = begins = false; opening = openEntry = null; startedThere = []; promptsAsked = []; promptsRead = [];
  if (ownTurn.length) { unreadBack(ownTurn.splice(0), 'held'); if (!refusedFlush) refusedFlush = setImmediate(flushRefused); }   // typed beside another one's message: the program that had them is over, and the new one never hears of them
  clearTimeout(boundTimer); boundTimer = null; boundUntil = null;
}
/** The jump's message reached the CLI: its act ends. */
function jumpWritten(entry) {
  if (jumpAct && jumpAct.entry === entry) { clearTimeout(jumpAct.bound); jumpAct = null; }
  if (entry.goalBound) { clearTimeout(entry.goalBound); entry.goalBound = null; }
}
/** r13973 J8: THE GOAL's CLEARING HAS A BOUND — the message waits behind it no longer than the jump's own named bound, then goes back. */
function armGoalBound(entry) {
  if (!entry || !entry.jump || entry.goalBound) return;
  entry.goalWaits = OFFSET_MODE && (!feed.stood || !!feed.holds || !child || childDead);   // r18753: while no link stands there is nothing to wait for (goalBounds)
  if (entry.goalWaits) return;
  entry.goalBound = setTimeout(() => {
    entry.goalBound = null;
    if (!promptQueue.includes(entry)) return;
    log(`jump: the running goal's clearing did not end within ${JUMP_STOP_BOUND_MS} ms — the message goes back (it rides the conversation's next turn)`);
    beginBatch();
    try { jumpBack(entry, `the running goal's clearing did not end within ${JUMP_STOP_BOUND_MS} ms`, 'goal'); } finally { endBatch(); }
  }, JUMP_STOP_BOUND_MS);
  if (entry.goalBound.unref) entry.goalBound.unref();
}
/** …it stands still as the link drops, and runs anew from the moment that one stands again */
function goalBounds(stands) {
  for (const q of promptQueue) {
    if (!stands && q.goalBound) { clearTimeout(q.goalBound); q.goalBound = null; q.goalWaits = true; } else if (stands && q.goalWaits) armGoalBound(q);
  }
}
/** A jump that leaves unwritten: its words back to the hub (no mode: about an earlier frame — the hub's hand-back returns its slot and
 *  the words ride the next turn), said once by `jump_result`. */
function jumpBack(entry, why, code = 'ended') {
  const i = promptQueue.indexOf(entry);
  if (i >= 0) { promptQueue.splice(i, 1); publishQueue(); }
  const j = entry.jump;
  if (jumpAct && jumpAct.entry === entry) { if (jumpAct.there) entry.told = true; clearTimeout(jumpAct.bound); jumpAct = null; }   // r18712: `there`: a stop that was asked for over a link: what became of it is said, whichever way it ends
  if (entry.goalBound) { clearTimeout(entry.goalBound); entry.goalBound = null; }
  if (entry.handedBack) return;
  entry.handedBack = true;
  const { peerText: text, fromName, peerKind } = j;
  record('peer_result', { ok: false, reason: String(why), text, fromName, peerKind });
  record('jump_result', { jumpId: j.jumpId, level: j.level, did: 'lost', why: String(why), at: Date.now() });
  // r13973 J6: the receiver was told the message runs now — ONE more line says it did not (by its code)
  if (entry.told) { const n = { level: j.level, sender: j.sender, cliName: CLI_NAME, lost: Object.prototype.hasOwnProperty.call(JUMP_LOST, code) ? code : 'ended' }; record('jump_notice', { jump: n, text: jumpLostText(n) }); durable(); }
  if (JUMP_THERE && i < 0) publishQueue();   // r18712: it was listed until now
}

const NOT_STEERABLE = {
  command: 'a command runs between turns — it runs when this turn ends',
  origin: "VibeSpace's own message runs between turns — it runs when this turn ends",
  stopping: 'the turn is being stopped — it runs as soon as the stop settles',
  waits: 'a message of another agent goes first — it runs behind that one',
  restarting: 'the agent is starting again — it runs as soon as it is up',   // r13973 J3
  unproven: 'this agent has not shown it can take a message into a running turn — it runs when this turn ends',
};
function notSteerable(entry, o) {
  if (entry.origin) return 'origin';
  if (!opensTurn(o) || isCommandFrame(o)) return 'command';
  if (stopping || asking()) return 'stopping';
  if (jumpFirst()) return 'waits';   // B-2f5a: nothing is being stopped yet
  if (jumpRestart) return 'restarting';   // r13973 J3: a kill's restart in flight — nothing is handed to the CLI it ended
  if (!stateProven) return 'unproven';
  return null;
}

/** Hand ONE held row over (the ⚡ / «inject all»): while a turn runs it joins that turn like an Enter frame; with no turn
 *  running it is a plain send (it starts the turn — never lost). notSteerable() refuses the rest, each saying why. */
function steerHeld(entry, op) {
  let o = null; try { o = JSON.parse(entry.line); } catch {}
  const why = notSteerable(entry, o);
  if (why) {
    record('queue_op_result', { op, id: entry.id, ok: false, reason: 'not-steerable', why, detail: NOT_STEERABLE[why], msg_id: entry.msgId });
    return false;
  }
  promptQueue.splice(promptQueue.indexOf(entry), 1);
  record('queue_op_result', { op, id: entry.id, ok: true, msg_id: entry.msgId });
  if (entry.stamp) sayStamp(entry.msgId, entry.stamp); // B-437e: a held frame reaches the CLI here too (⚡ steer / steer-all)
  if (turnBusy || cliOwesTurn) handOver(entry.line, { buffered: entry.buffered, msgId: entry.msgId, id: entry.id, via: 'steer' });
  else forwardUser(entry.line, o, entry.buffered);
  return true;
}

/** queue-op stdin verb — remove / reorder / edit / steer / steer-all (CLAUDE_QUEUE_VERBS): splices on the local array.
 *  The adapter and the ws layer refuse run-now / run-all before a frame is built; the arm below REPORTS one that reaches
 *  us anyway (never a silent drop). `afterId` null = the front of the queue (the codex vocabulary verbatim). */
function handleQueueOp(msg) {
  const op = String(msg?.op || '');
  const id = String(msg?.id || '');
  if (!CLAUDE_QUEUE_VERBS.includes(op)) {
    record('queue_op_result', {
      op, id, ok: false,
      reason: /^run-/.test(op) ? 'not-startable' : 'unknown-op',
      detail: /^run-/.test(op) ? 'a held message starts as soon as the current turn ends' : `this agent has no queue action "${op}"`,
    });
    return;
  }
  if (op === 'steer-all') {
    // in queue order, each its own frame (images ride with their own words); a command stays held and says why
    for (const entry of promptQueue.slice()) steerHeld(entry, op);
    publishQueue();
    return;
  }
  const idx = promptQueue.findIndex((q) => q.id === id);
  if (idx < 0) { record('queue_op_result', { op, id, ok: false, reason: 'gone', detail: 'it is no longer queued' }); publishQueue(); return; }
  if (op === 'steer') { if (steerHeld(promptQueue[idx], op)) publishQueue(); return; }
  if (op === 'reorder') {
    const afterId = msg?.afterId === null || msg?.afterId === undefined ? null : String(msg.afterId);
    const [moved] = promptQueue.splice(idx, 1);
    if (afterId === null) promptQueue.unshift(moved);
    else {
      const at = promptQueue.findIndex((q) => q.id === afterId);
      if (at < 0) {
        promptQueue.splice(idx, 0, moved);
        record('queue_op_result', { op, id, ok: false, reason: 'anchor-gone', detail: 'the message it was dropped after is no longer queued', msg_id: moved.msgId });
        publishQueue();
        return;
      }
      promptQueue.splice(at + 1, 0, moved);
    }
    record('queue_op_result', { op, id, ok: true, msg_id: moved.msgId });
    publishQueue();
    return;
  }
  if (op === 'edit') {
    const entry = promptQueue[idx];
    if (entry.origin) { record('queue_op_result', { op, id, ok: false, reason: 'not-editable', detail: 'it is a VibeSpace bookkeeping message, not yours to rewrite', msg_id: entry.msgId }); return; }
    const text = typeof msg?.text === 'string' ? msg.text : '';
    if (!text.trim()) { record('queue_op_result', { op, id, ok: false, reason: 'empty-text', detail: 'an edited message needs some text — remove it instead', msg_id: entry.msgId }); return; }
    let o = null; try { o = JSON.parse(entry.line); } catch {}
    if (!opensTurn(o)) { record('queue_op_result', { op, id, ok: false, reason: 'not-editable', detail: 'the held frame could not be read back', msg_id: entry.msgId }); return; }
    // BY EXCLUSION (the codex / acp rule): the first text block takes the new words, every other block (an image, a
    // document) stays where it is — a whitelist would delete a content type this file does not know yet.
    if (typeof o.message.content === 'string') o.message.content = text;
    else {
      const out = []; let replaced = false;
      for (const b of o.message.content) {
        if (b && b.type === 'text') { if (!replaced) { replaced = true; out.push({ ...b, text }); } continue; }
        out.push(b);
      }
      if (!replaced) out.push({ type: 'text', text });
      o.message.content = out;
    }
    entry.line = JSON.stringify(o);
    entry.text = frameText(o); entry.preview = framePreview(o);
    rewriteCopy(entry.msgId, o);
    { const hr = HR.get(entry.msgId), c = copies.get(entry.msgId); if (hr && hr.state === 'handed' && c) { const { copy, note } = keptCopyOf(c.line, entry.msgId); if (note) log(`handed records: ${entry.msgId}: ${note}`); hr.copy = copy; setPlace(entry.msgId, { rev: revOf(entry.msgId) + 1 }); writeRecords(); } }   // unit 3: a held Send again EDITED — its record keeps the latest words
    record('queue_op_result', { op, id, ok: true, msg_id: entry.msgId });
    publishQueue();
    return;
  }
  const [dropped] = promptQueue.splice(idx, 1);
  if (dropped.jump) jumpBack(dropped, 'the person removed it from the queue', 'removed');   // B-60a0 U3: its words back to the hub (the next turn)
  else if (dropped.goalWas) restoreGoal(dropped);
  endTakenBack([dropped.msgId], 'remove');   // unit 3's cure: a held Send again removed — its record ends here
  record('queue_op_result', { op, id, ok: true, msg_id: dropped.msgId });
  settleCopy(dropped.msgId); // removed: it never runs — its kept files go
  publishQueue();
}

function processLine(line) {
  if (!line) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    log(`Non-JSON line: ${line.substring(0, 100)}`);
    return;
  }
  // row B-f955: the pieces of a text end here, in front of every reader below: none of them ever counts one (landWithLetters: what the first of an answer says of the person's message in it). A status «requesting» in front of each request comes with them alone (the program holds it back otherwise)
  if (msg.type === 'stream_event') { LETTERS?.event(msg); return; }
  LETTERS?.record(msg);
  if (msg.type === 'system' && msg.subtype === 'status' && msg.status === 'requesting') return;

  // Keeper sentinel: claude exited ON THE HOST — the session is really over.
  // Not teed/buffered (it's transport metadata, not conversation content).
  if (msg.type === '_remote_exit') {
    remoteExited = msg.code ?? 0;
    // B-3052 r2: the keeper/daemon waiter now ADDS the signal node gave it
    // (`code` stays `code ?? 0` for every older reader). A sentinel without it
    // (an older writer on the host) records null — never invented.
    remoteExitSignal = (typeof msg.signal === 'string' && msg.signal) || null;
    log(`remote session exited on host with code ${remoteExited} signal ${remoteExitSignal}`);
    return;
  }
  // B-0bd4 U2 (主开发 r7574 (b)): THE KEEPER's MAY-RUN MARK — the CLI's process on the host may still live (its record holds no birth,
  // or its birth could not be read now): the keeper signalled nothing, wrote nothing ended, and ends this attach. It is NOT an exit:
  // this wrapper never attaches again (the keeper would only say it again) and records no exit code of the CLI; it ends with the
  // state in its final meta (remote.state 'may-run', the pid and why) for the hub to list the conversation in. Said only to a
  // reader whose command line carried `--caps mayrun`. Transport metadata, not conversation content: not teed, not buffered
  if (msg.type === '_remote_mayrun') {
    remoteMayRun = { pid: Number.isSafeInteger(msg.pid) && msg.pid > 0 ? msg.pid : null, why: msg.why === 'unread' ? 'unread' : 'no-birth' };
    log(`remote session may still run on the host (pid ${remoteMayRun.pid}, ${remoteMayRun.why}) — not ended; not attached again`);
    giveAgain(feed, 0);   // B-4f35: the keeper that says so has nobody to hand an input to and reads none: what this attach was given is said at the end (finalize)
    return;
  }
  noteFacts(msg);   // the conversation's facts (memory only — see the head of this file)
  if (TIMERS) { TIMERS.see(msg); const t = TIMERS.fired(msg); if (t) timersFired.push(t); }   // on hold: whose words a timer's turn would bring is known from the call that set it alone
  // B-60a0 U3: the CLI's open asks (a kill withdraws them) and the relays it accepted (a restart carries them)
  if (msg.type === 'control_request' && typeof msg.request_id === 'string' && msg.request_id) { openAsks.add(msg.request_id); while (openAsks.size > 200) openAsks.delete(openAsks.values().next().value); }
  else if (msg.type === 'control_cancel_request' && typeof msg.request_id === 'string') openAsks.delete(msg.request_id);
  else if (msg.type === 'control_response') noteRelayAnswer(msg);

  // THE PROMPT HOOK'S PHASE (acceptance r4): the adapter spawns the CLI with CLAUDE_CODE_EMIT_USER_PROMPT_SUBMIT_HOOK_EVENTS,
  // so it says when a UserPromptSubmit hook starts and ends — the ONE word before a turn's init that says "a turn is
  // starting" (2.1.312: after an interrupted result the follow-up's hook starts ~10 ms later; the product's own hook then
  // waits on the hub for up to 3 s before the init). These lines are the wrapper's instrumentation, never the chat's: not
  // teed, not buffered. While one runs NO backstop counts — the window stays open until the init it precedes (interrupted
  // there) or the idle. The follow-up is NOT interrupted here: measured on 2.1.312, an interrupt during the hook makes the
  // CLI cancel it AND DROP the frame it held from the conversation (no user record, the next request lacks it) — the kept
  // frame «stays with the turn» only when the init is what is interrupted.
  if (msg.type === 'system' && msg.hook_event === 'UserPromptSubmit' && !msg.parent_tool_use_id
      && (msg.subtype === 'hook_started' || msg.subtype === 'hook_progress' || msg.subtype === 'hook_response')) {
    const hid = String(msg.hook_id || '');
    if (msg.subtype === 'hook_started') {
      if (awaitingStart) { begins = true; earlyGoes('a hook on its prompt runs'); }   // B-2f5a
      if (answeredHooks.delete(hid)) return; // its response already came (out of order): it runs no more
      promptHooks.add(hid); hooksStarted++;
      clearTimeout(boundTimer); boundTimer = null; boundUntil = null;
      armHookBound();
      saySettle();
      if (stopping && stopping.held > 0 && !turnBusy) log(`the CLI is running a follow-up turn's prompt hook for what it held at Stop — the window waits for its init`);
    } else if (msg.subtype === 'hook_response') {
      const of = typeof msg.stderr === 'string' && PROMPT_NAMED.exec(msg.stderr); if (of) promptsAsked = promptsAsked.concat(of[1]).slice(-PROMPTS_KEPT);
      if (msg.outcome === 'cancelled' && stopOut) hookCut = true;   // B-2f5a: that prompt was never checked: judged at the turn's first word, which says whose it was
      if (!promptHooks.delete(hid)) { answeredHooks.add(hid); if (answeredHooks.size > 16) answeredHooks.delete(answeredHooks.values().next().value); }
      // lane report-mark-on-ack: a turn the hub's context did not reach SAYS why here — the product hook's stderr line (measured
      // on 2.1.321: never in the model's context) or the CLI's cancel; the hub composes what it staged again next turn
      const noCtx = typeof msg.stderr === 'string' ? (msg.stderr.match(/vibespace-hook: no hub context this turn — ([^\n]{1,240})/) || [])[1] : null;
      if (noCtx || msg.outcome === 'cancelled') log(`this turn carries no hub context: ${noCtx || 'the CLI cancelled the prompt hook (a Stop, or its timeout)'} — what the hub composed for it is composed again next turn`);
      armHookBound();
      armBound();
    }
    return;
  }

  // B-fcd6 (r5807's second law): a background task that ends while a Stop holds — its end will try to start a turn; that turn is said by it,
  // in the task's OWN words (its task_started's description: meta.tasks forgets a command task at every result, a stopped turn's too)
  if (msg.type === 'system' && msg.subtype === 'task_started' && !msg.parent_tool_use_id && typeof msg.description === 'string') {
    for (const k of [msg.task_id, msg.tool_use_id]) if (typeof k === 'string' && k) taskWords.set(k, msg.description.slice(0, 120));
    while (taskWords.size > 50) taskWords.delete(taskWords.keys().next().value);
  }
  const wait = CF && typeof CF.helperWaitOf === 'function' ? CF.helperWaitOf(msg) : null;   // row B-939e: a helper that waits for its own helpers has not ended
  if ((stopHold || onHold()) && msg.type === 'system' && msg.subtype === 'task_notification' && !msg.parent_tool_use_id && holdWake.length < 10 && !(wait && wait.waits)) {   // …and its word starts no turn
    const t = (msg.tool_use_id && meta.tasks[msg.tool_use_id]) || null;
    const words = taskWords.get(String(msg.task_id || '')) || taskWords.get(String(msg.tool_use_id || '')) || (t && t.description) || '';
    holdWake.push({ description: String(words).slice(0, 120), status: typeof msg.status === 'string' ? msg.status.slice(0, 20) : '' });
  }
  // Track tasks: system.task_started / task_progress / task_notification
  if (msg.type === 'system' && msg.tool_use_id) {
    if (msg.subtype === 'task_started') {
      meta.tasks[msg.tool_use_id] = {
        id: msg.task_id, type: msg.task_type === 'local_agent' ? 'agent' : 'command',
        description: msg.description || '', status: 'running', startedAt: Date.now(),
      };
      scheduleMeta();
    } else if (msg.subtype === 'task_progress') {
      const t = meta.tasks[msg.tool_use_id];
      if (t) {
        if (msg.description) t.description = msg.description;
        if (msg.last_tool_name) t.lastTool = msg.last_tool_name;
        scheduleMeta();
      }
    } else if (msg.subtype === 'task_notification') {
      // Remove completed tasks entirely — don't accumulate in meta
      const t = wait && wait.waits ? meta.tasks[msg.tool_use_id] : null;
      if (t) t.waits = true; else delete meta.tasks[msg.tool_use_id];
      scheduleMeta();
    }
  }
  // …and what ends that wait names the task, not always its call: it runs again, or it has ended (B-939e)
  if (wait && !wait.waits) {
    for (const [call, t] of Object.entries(meta.tasks)) {
      if (!t || !t.waits || String(t.id) !== wait.task) continue;
      if (wait.status === 'running' && (!wait.call || wait.call === call)) delete t.waits; else delete meta.tasks[call];
      scheduleMeta();
    }
  }

  // THE TURN GATE (the prompt queue above): a turn starts at the CLI's init / running, ends at its result / idle — never
  // a helper's record (parent_tool_use_id), and never an idle that belongs to the turn before a frame we just wrote
  let turnEnded = false;
  if (!msg.parent_tool_use_id && !msg.isSidechain) {
    if (msg.type === 'system' && msg.subtype === 'session_state_changed' && typeof msg.state === 'string') {
      cliState = msg.state;
      if (!stateProven) proveState();
    }
    const busyWord = cliState === 'running' || cliState === 'requires_action';
    const starts = msg.type === 'system' && msg.subtype === 'init' && busyWord;
    if (!convSaid && typeof msg.session_id === 'string' && msg.session_id) idSaid = msg.session_id;
    if (msg.type === 'system' && msg.subtype === 'init') noteInitNames(msg); // B-fcd6: the witness that this CLI names the frames a turn took
    if (msg.type === 'system' && msg.subtype === 'init' && typeof msg.session_id === 'string') noteConvId(msg.session_id);   // B-5a4d's root: the record follows the CLI's id
    if (msg.type === 'system' && msg.subtype === 'init') { if (typeof msg.cwd === 'string' && msg.cwd) cliCwd = msg.cwd; if (typeof msg.permissionMode === 'string' && msg.permissionMode) relayed.now.permissionMode = msg.permissionMode; }   // r13973 J1 / J4: where the CLI runs and the mode it runs in, by its own word
    if (msg.type === 'system' && msg.subtype === 'init') { if (personMode === null) personMode = (typeof RSM === 'function' && RSM(args)) || (typeof msg.permissionMode === 'string' ? msg.permissionMode : null); if (jumpAwait && !JUMP_THERE) jumpAwait = null; }   // r13983 N7: the person's start mode; N6: the drained jump is the CLI's now
    if (ownTurn.length) joined(msg);
    if (msg.type === 'command_lifecycle' && msg.state === 'started' && typeof msg.command_uuid === 'string' && msg.command_uuid) startedThere.push(msg.command_uuid);
    noteBegins(msg);   // B-2f5a, down to the end of `if (over)`: before anything below takes this turn's first word for a proof
    const first = msg.type === 'system' && msg.subtype === 'init', cut = first && hookCut, over = msg.type === 'result' || (msg.type === 'system' && msg.subtype === 'session_state_changed' && msg.state === 'idle');
    if (first) {
      const names = initNames(msg, initNamesSeen), waited = ownTurn.concat(openers.filter((x) => x.line)), lines = waited.map((x) => x.line), entry = openEntry; openEntry = null; ownTurn = waited.filter((x) => notNamed(x.line, names));
      if (earlyStop && stopping && stopping.held > 0) { stopping.heldInterrupt = earlyStop.line; dropEarly(); } else earlyGoes('the turn has begun');   // (a window that interrupts this very line has one interrupt: that one)
      const prompts = promptsAsked.splice(0);
      opening = cut ? null : { lines, entry, names, prompts, began: startedThere }; stopOut = hookCut = false; begins = true;
      if (cut) neverChecked(names, lines, entry, prompts);
      startedThere = [];
    } else if (msg.type === 'assistant') { spokenBehind(); opening = null; }
    if (msg.type === 'result' && opening && Array.isArray(msg.errors) && PROMPT_CHECK.test(String(msg.errors[0]))) neverChecked(opening.names, opening.lines, opening.entry, opening.prompts, opening.began);   // no hook said it: the result does
    if (over) {
      if (hookCut && awaitingStart && !openers.includes(BEGUN)) { hookCut = false; neverChecked(null, openers.map((x) => x.line).filter(Boolean), openEntry, promptsAsked); openEntry = null; openers = []; if (msg.type !== 'result') awaitingStart = false; }   // it ended with no first word: none of these is waited for any longer. (Not a turn that runs, whose own hook was cut on what it took in, though a goal set in it is waited for: round 1007)
      if (msg.type === 'result' || !awaitingStart) { opening = null; stopOut = hookCut = false; if (earlyStop) earlyOver(); }
      startedThere = [];
      promptsAsked = [];
      if (msg.type !== 'result') { ownTurn = []; promptsRead = []; }
    }
    if (OFFSET_MODE) noteNames(msg);
    if (JUMP_THERE && initNamesSeen) advertJump();
    if (JUMP_THERE && jumpAwait) jumpNamed(msg);
    if (asking() && ((msg.type === 'control_response' && msg.response && msg.response.request_id === asking().id) || (msg.type === 'result' && saysInterrupted(msg)))) stopWordCame(msg);   // r18712: before this line's own part in the window that opens now
    if (awaitingStart && (msg.type === 'assistant' || msg.type === 'result' || (msg.type === 'system' && (msg.subtype === 'init' || (msg.subtype === 'status' && msg.status === 'compacting'))))) openers = [BEGUN];   // B-4f35: its first word
    if (stopping && (msg.type === 'user' || msg.type === 'attachment')) noteWindowRecord(msg); // B-fcd6: a record carrying a rider's stamp keeps it
    if (stopping && (msg.type === 'control_response' || msg.type === 'command_lifecycle')) noteCliQueueWords(msg); // r5807: what the CLI SAYS it still holds
    const idle = msg.type === 'system' && msg.subtype === 'session_state_changed' && msg.state === 'idle';
    // THE WITNESS (2.369.361): a handed frame rides the request the CLI builds after a tool result (not one Stop
    // rejected), and the model speaking after it is that request answered
    if (handed.length) {
      if (msg.type === 'user' && !stopping && Array.isArray(msg.message?.content) && msg.message.content.some((b) => b && b.type === 'tool_result')) {
        for (const h of handed) if (h.phase === 'handed' && !unsure(h)) h.phase = 'riding';
        rodeBehind = LETTERS ? LETTERS.of() : null;
      } else if (msg.type === 'assistant' && !(rodeBehind && msg.message?.id === rodeBehind) && handed.some(rides)) landRiders();   // (a tool may end while its message is still being written: the rest of that one is no answer to it)
    }
    // B-28b1: the follow-up interrupted on its init SPOKE — its request had left before the CLI read the second interrupt
    if (msg.type === 'assistant' && stopping && stopping.followRun && msg.message?.model !== '<synthetic>') stopping.followRun.answered = true;   // a <synthetic> record sent nothing
    if (msg.type === 'assistant' && msg.message?.model !== '<synthetic>') { turnAnswered = true; if (holdRun) holdRun.answered = true; }   // B-fcd6 (r5807)
    if (cutRun && msg.type === 'assistant' && msg.message?.model !== '<synthetic>') cutRun.answered = true;
    if (onHold()) { const words = goalRefusesEnd(msg); if (words !== null) setGoalAside(words); }   // on hold: the one end that a goal's turn comes to
    if (starts) {
      const opened = awaitingStart;   // B-fcd6: a frame of ours opened this turn — the hold never interrupts it
      if (holdRun) { log(`the Stop's hold: turn ${holdRun.n} ended with no result record — its word is not carried onto the next turn`); holdRun = null; }   // r5988 (c)
      if (cutRun) { log('on hold: a turn that was cut ended with no result record: its word is not carried onto the next one'); cutRun = null; }
      turnBusy = true; awaitingStart = false; turnAnswered = false;
      clearTimeout(boundTimer); boundTimer = null; boundUntil = null;
      clearPromptHooks(); // the turn started: no prompt hook of its own still runs (a lost hook_response never pins the clock)
      settleCopies(startingCopies.splice(0, startingCopies.length, ...startingCopies.filter((id) => doubts.has(id))).filter((id) => !doubts.has(id))); // a drained frame's own turn wrote its user record (not that of one in doubt, B-4f35)
      if (cut) log('the turn that begins was stopped in the hook on its prompt: it ends by itself');   // B-2f5a
      else if (stopping && stopping.held > 0) {
        // A TURN THE CLI STARTS INSIDE THE STOP WINDOW for frames it held at Stop — EVERY one (it may split them into
        // several): a second interrupt on THIS line, IN THIS TICK. Its request leaves ~12 ms after this init (measured);
        // a timer or an await here lets it through (a 25 ms-late copy was answered — scripts/test-claude-steer-chrome §0).
        // A second Stop the person sent inside the window IS that interrupt (its request id, answered by the CLI).
        if (!deliverHeldInterrupt('on the follow-up init')) sendChild(JSON.stringify({ type: 'control_request', request_id: `vs-stop-follow-${process.pid}-${++handSeq}`, request: { subtype: 'interrupt' } }));
        stopping.follows++;
        stopping.followRun = { n: stopping.follows, answered: false };   // B-28b1: judged at its result (stopLateOf)
        log(`interrupt: the CLI started follow-up turn ${stopping.follows} for what it held at Stop — interrupted on its init`);
        // WHO THE FOLLOW-UP CARRIES IS SAID BY ITS INIT (lane midturn-order r3–r4, m15; measured: `user_message_uuids` names every
        // stamped frame the turn consumed, 2.1.307 on). Every follow-up's names are REMEMBERED — the CLI may split what it held
        // into several follow-ups — and the riders are judged once, when the window settles (landRiding): never at an init,
        // where a frame the next follow-up will name would be called read
        noteFollowUpNames(msg); // B-fcd6: a CLI that writes the names says «none» by leaving the field out
      } else if (onHold() && !opened && !cliOwesTurn) {
        cutTurn();   // on hold: on THIS line, as below. Where a Stop's hold stands too, this one counts it, and nobody reads that they stopped it
      } else if (stopHold && !opened && !cliOwesTurn) {
        // THE HOLD (B-fcd6, r5807): the CLI began this turn by itself after the person's Stop — the window has settled (a background
        // task's notification, a frame it still held, a wake of its own): interrupted on THIS line, said on its result
        holdTurn(msg);
      } else if (cliOwesTurn) {
        // the CLI's own turn for what it was still holding: theirs now — a Stop in it stops a TURN, it keeps no message
        cliOwesTurn = false;
        settleHanded('own-turn');
        personWrites();   // on hold: handed over before it, and run now: their words, as those that waited here
        // the deadline-card law (r6): the window that held frames behind it ENDED at this init — say so, no countdown
        if (promptQueue.length) { record('queue_settle', { state: 'running', why: 'handover' }); settleSaid = 'running'; }
      }
      timersFired = [];
    } else if (msg.type === 'result' || (idle && !awaitingStart)) {
      turnBusy = false; awaitingStart = false; turnEnded = true;
      if (jumpAct) jumpAct.ended = true;   // B-60a0 U3: the turn a «now» interrupted ended — the window settles what follows
      // r13983 N3 (a): …and the result that SAYS it was interrupted is the jump's stop (the hub's reader marks it for the pool) — never the
      // CLI's own end already in the pipe (a wall's: the pool reads it as the wall it is)
      if (jumpAct && msg.type === 'result' && !jumpAct.marked && saysInterrupted(msg)) { jumpAct.marked = true; msg.webui_jump = { level: 'now' }; line = JSON.stringify(msg); }
      if (msg.type === 'result') {
        // B-28b1 (TELL, DO NOT PRETEND): the follow-up the window interrupted on its init ended. If it still reached the model,
        // the fact rides ITS OWN result record (a second client and a reload read the same line) and the page says it once,
        // in that Stop's line. Nothing is sent, held or dropped because of it: a frame held behind the window waits for the
        // settle as before.
        if (stopping && stopping.followRun) {
          const late = stopLateOf(msg, stopping.followRun);
          stopping.followRun = null;
          // B-fcd6 (r5807's first law): said once, by what it carried — ONLY when it was not late (主开发 r5988 M2): a follow-up whose
          // request had already gone is said by its late fact alone, and its frames are read (the chip says so)
          if (!late) { msg.webui_stop_hold = { by: 'held', ...stopWord() }; line = JSON.stringify(msg); }
          if (late) stopping.lateFollow = true;   // the third law: what this follow-up carried reached the model — read
          if (late) {
            msg.webui_stop_late = late; line = JSON.stringify(msg);
            log(`stop late: follow-up turn ${late.follow} reached the model before the CLI read the second interrupt (${late.how}${late.tokens ? `, ${late.tokens} tokens` : ''}, ${late.cut ? 'cut off' : 'ran to its end'}) — recorded on its result, said once`);
          }
        }
        // THE HOLD's TURN ENDED (B-fcd6, r5807): said ONCE on its own result — what woke it, and, when its request had already left before
        // the CLI read the interrupt, that fact as it is (B-28b1's facts: the CLI's own tokens for that turn, or its answer)
        if (holdRun) {
          const late = stopLateOf(msg, holdRun);
          msg.webui_stop_hold = { by: holdRun.by, ...(holdRun.tasks.length ? { tasks: holdRun.tasks } : {}), ...(holdRun.stop ? { stop: holdRun.stop } : {}), ...(late ? { late: { how: late.how, cut: late.cut, ...(late.tokens ? { tokens: late.tokens } : {}) } } : {}) };
          line = JSON.stringify(msg);
          if (late) log(`the Stop's hold: turn ${holdRun.n} reached the model before the CLI read the interrupt (${late.how}${late.tokens ? `, ${late.tokens} tokens` : ''}) — said on its result`);
          holdRun = null;
        }
        sawResult = true;
        // ON HOLD: the turn that was cut is over. What began it, and what it cost where its request had left first, ride its own result, so no page takes it for a Stop. (A goal's turn had done its work and paid for it: only an answer
        // behind the interrupt says that one more request had left)
        if (cutRun) {
          const late = cutRun.by === 'goal' && !cutRun.answered ? null : stopLateOf(msg, { n: 0, answered: cutRun.answered });
          if (late) HOLD.paid();
          msg.webui_hold_cut = { id: cutRun.id, by: cutRun.by, ...(cutRun.tasks.length ? { tasks: cutRun.tasks } : {}), ...(cutRun.timers.length ? { timers: cutRun.timers } : {}), ...(late ? { late: { how: late.how, cut: late.cut, ...(late.tokens && cutRun.by !== 'goal' ? { tokens: late.tokens } : {}) } } : {}) };
          line = JSON.stringify(msg); cutRun = null;
        }
        // r5807's third law: the first turn after a Stop whose request the model read (its own tokens, or its answer) carried every frame
        // the Stop kept — they stay in the CLI's conversation — so they are said read, once (never sent again: nothing re-sends them)
        const read = unreadKept.filter((id) => !doubts.has(id));   // B-4f35: one that may be nowhere was not read
        if (read.length && !stopping && (turnAnswered || stopLateOf(msg, { n: 0, answered: false }))) record('input_handover', { state: 'landed', msg_ids: read.map((id) => unreadKept.splice(unreadKept.indexOf(id), 1)[0]), via: 'after-stop' });
        turnAnswered = false;   // the witness is this turn's own (a CLI that says no state word starts no turn by its init)
        // a frame that rode this turn's last request is in the conversation as read, whatever the model said after
        const rode = handed.filter(rides);
        if (rode.length) { for (const h of rode) handed.splice(handed.indexOf(h), 1); record('input_handover', { state: 'landed', msg_ids: rode.map((h) => h.msgId).filter(Boolean) }); settleCopies(rode.map((h) => h.msgId)); }
        // the turn ended before the CLI took these in: it runs them as a turn of its own next (measured), and no held
        // frame may cut in before that turn
        if (handed.some((h) => !unsure(h)) && !stopping) cliOwesTurn = true;
        landedThisTurn = [];
        // a CLI that says no state word settles a Stop at its result (the base's inference — it was handed nothing)
        if (stopping && !stateProven) settleStop('result');
      } else if (cliOwesTurn) {
        // …unless the CLI went idle instead: it holds nothing — they went into the conversation with the last request
        cliOwesTurn = false;
        settleHanded('landed');
      }
      if (idle) settleStop('idle');
      armBound();
    }
  }

  // Track streaming state. Local-command echoes ("<local-command-stdout>...")
  // are user records with no turn behind them — not a streaming start.
  if (msg.type === 'user') {
    const uText = typeof msg.message?.content === 'string'
      ? msg.message.content
      : (Array.isArray(msg.message?.content) ? msg.message.content.map(b => b.text || '').join('') : '');
    if (!/^<local-command-/.test(uText.trim())) { meta.streaming = true; scheduleMeta(); }
  }
  if (msg.type === 'result' || (msg.type === 'system' && msg.subtype === 'compact_boundary')) {
    if (msg.type === 'result' || !(stateProven && (cliState === 'running' || cliState === 'requires_action'))) meta.streaming = false;   // (a compaction in the middle of a turn ends none: its program says that it runs on)
    for (const [id, t] of Object.entries(meta.tasks)) {
      if (t.type === 'command') delete meta.tasks[id];
    }
    scheduleMeta();

    // Goals are handled NATIVELY by the CLI since /goal gained
    // supportsNonInteractive (2.1.1xx): the Stop hook drives continuation
    // and met-detection. The old wrapper-side auto-continue simulation
    // (and its iteration cap) is gone — see the set-goal stdin handler.
  }

  // Track goal state from CLI /goal (goal_status attachment). As of 2.1.170
  // these are JSONL-only (not emitted on stream-json stdout) — the server
  // tails the JSONL instead — but keep this in case the CLI starts emitting.
  if (msg.type === 'attachment' && msg.attachment?.type === 'goal_status') {
    const a = msg.attachment;
    if (a.met) { meta.goal = null; meta.goalStatus = 'complete'; }
    else if (a.condition) { meta.goal = a.condition; meta.goalStatus = 'active'; }
    if (a.durationMs) meta.goalElapsed = a.durationMs;
    if (a.tokens) meta.goalTokensUsed = a.tokens;
    scheduleMeta();
  }

  // A CLEAR (row B-8656; a plan accepted with a fresh start is one too): the next conversation has neither the goal nor the steps of the one before it. A goal
  // the CLI carries on is written in the new transcript, and the hub reads it there
  if (msg.type === 'conversation_reset' && HOLD) { HOLD.drop(); goalDue = goalClear = false; }   // …nor one that is aside
  if (msg.type === 'conversation_reset') { Object.assign(meta, { goal: null, goalStatus: null, goalSetAt: null, goalElapsed: 0, goalTokensUsed: 0, todos: [], clearedAt: Date.now() }); scheduleMeta(); }
  // …and the handed records stay with the one it leaves (row B-3a40), which the line itself names where this program had said no word before it
  if (msg.type === 'conversation_reset' && typeof msg.new_conversation_id === 'string' && msg.new_conversation_id) { if (!convId && msg.session_id !== msg.new_conversation_id) noteConvId(msg.session_id); noteConvId(msg.new_conversation_id, { cleared: true }); }

  // Track todos: TodoWrite tool_use in assistant messages
  if (msg.type === 'assistant' && msg.message?.content) {
    const blocks = Array.isArray(msg.message.content) ? msg.message.content : [];
    for (const b of blocks) {
      if (b.type === 'tool_use' && b.name === 'TodoWrite' && b.input?.todos) {
        meta.todos = b.input.todos;
        scheduleMeta();
      }
    }
  }

  // Append to buffer and tee to stdout. B-5a4d (the coordinator's law 2026-11-20 08:14Z): A LINE THAT CHANGES WHAT THE CONVERSATION
  // IS is in the file before it is said — a turn that STARTED (its init, a state word), a turn that ENDED (its result, a compaction's
  // boundary): a hub that restarts in the timer's window drew a turn with no end (the page «still working») or a running turn as
  // idle (a state word lost; a text-only turn sends nothing that says it runs until its end). Every line is appended before it is said
  // (B-cd4b); for these the whole file is written instead where that append fails, for a line that only fills a turn the timer does it.
  buffer += line + '\n';
  if (JOURNAL) JOURNAL.add(line + '\n');   // B-cd4b: EVERY line the CLI says is in the file before it is said (a permission ask among them)
  if (msg && msg.type === 'result') JOURNAL?.rest?.(() => turnBusy);   // the file is let go between turns (row B-f955); a helper's lines behind a result are no turn
  if (msg && (msg.type === 'result' || (msg.type === 'system' && (msg.subtype === 'init' || msg.subtype === 'session_state_changed' || msg.subtype === 'compact_boundary')))) durable();
  say(line);
  if (alongOwed) { const ids = alongOwed; alongOwed = null; if (ids.length) record('input_handover', { state: 'along', msg_ids: ids }); }
  // …and only THEN the next held frame: the turn end is on the wire before the queue that follows it (not while the CLI
  // still owes a turn for frames handed to the one that just ended — drainPromptQueue waits for that turn)
  if (turnEnded) drainPromptQueue();
  if (jumpAct && jumpAct.opens && turnBusy && !unbegun()) firstWordCame();   // B-2f5a (a)
}

/** THE LINK STANDS: said to the hub (its chip clears; a rewind may be written again, src/server/input-road.js linkDown) and kept in the meta. At the
 *  transport's first byte, and already when it says on stderr that its attach stands (src/agentd/attach-cli.js, the keeper): a program that is idle
 *  sends no byte. Only for the transport that runs: what a dead one still had in its pipe says nothing of the next → is it that one? The count of
 *  tries ends at a byte alone, so a link that attaches and drops again keeps its longer waits.
 *  WHILE IT DOES NOT STAND that is said at every try, and again each minute (`sayLinkDown`): one try can hang for long (behind the update of that
 *  machine's agent, a far shell that does not answer), and the hub goes by the age of the word. Said again, so that no single word decides: one that
 *  is said into a bridge that is gone nobody reads. Only once a transport of this wrapper has said that it attached: before that it cannot know that
 *  the link stands. And LINK_AGAIN_MAX times in one try, no more: a keeper of an older VibeSpace put back there says nothing, and then the age of the
 *  word has to decide again. */
const ATTACH_STANDS = /^\[(?:agentd-attach|keeper)\] attached\b/m;
const LINK_AGAIN_MS = 60000, LINK_AGAIN_MAX = 15;
let attachSaid = false, linkAgain = null;
function linkStands(from) {
  const first = from === child && !feed.stood;
  if (from === child) feed.stood = true;   // B-4f35: what is read after its end says so too (neverStood)
  if (first) armDoubts();
  if (from !== child || childDead) return false;
  if (meta.remote?.state !== 'connected') {
    meta.remote = { state: 'connected', at: Date.now() };
    scheduleMeta();
    // rides the same PTY line channel as claude output, filtered out before the normalizer
    try { process.stdout.write(JSON.stringify({ type: '_remote_state', state: 'connected' }) + '\n'); } catch {}
  }
  return true;
}

/** NOTHING IS HANDED OVER BEFORE THE LINK STANDS (B-4f35, 主开发 r17161 / r17162). What is given to a link that goes before the word that it stands may have
 *  arrived or not: given again it could run twice. So once a machine has said that word in this conversation (attachSaid), a new attach is given
 *  nothing until it has said it too, or sent a first byte: the lines wait in the queue, under its bound. Where it was never heard (a first start, the
 *  keeper of an older VibeSpace) they go at once, as ever.
 *  ONE THAT LIVES AND SAYS NOTHING is such a keeper, put back there in the middle of a conversation: its idle program sends no byte before it is given
 *  a line, and the lines would wait for good. After SILENT_MS it is given them. ssh ends a dead link by itself before that, its alive word unanswered
 *  as often as this command's own options say (src/hosts.js SSH_BASE_OPTS: 15 s, 4 times: 60 to 75 s after the last byte); one word more is the margin */
const sshNumber = (name, usual) => { const a = args.find((x) => x.startsWith(name + '=')); return (a && Number(a.slice(name.length + 1))) || usual; };
const SILENT_MS = sshNumber('ServerAliveInterval', 15) * (sshNumber('ServerAliveCountMax', 4) + 2) * 1000;
function holdFeed() {
  log(`this attach is given nothing until it says that it stands, or for ${SILENT_MS / 1000} s`);
  feed.holds = setTimeout(() => { log(`it has said nothing for ${SILENT_MS / 1000} s: taken for one of an older VibeSpace, given what waits`); openFeed(true); }, SILENT_MS);
}
function openFeed(silent = false) {
  if (!feed.holds || !(feed.stood || silent) || childDead || feed.took !== null || feed.lostAfter !== null || remoteExited !== null || remoteMayRun) return;
  clearTimeout(feed.holds); feed.holds = null;
  for (const f of oldFeeds.filter((x) => feed.asks.has(x.id))) { if (!silent) { notKnown(f, 'that machine does not know it'); continue; } f.silent = true; inDoubt(f, true); log(`input ${f.id}: no reply about it: what waits goes, and what did not arrive is said once that is known`); }   // B-4816: no answer before this one is given anything
  feed.asks.clear();
  flushQueue();
  awaitStopWord(); goalBounds(true);
}

function sayLinkDown(again = LINK_AGAIN_MAX) {
  meta.remote = { state: 'reconnecting', attempts: reconnectAttempts, at: Date.now(), lastError: lastChildError || null, holds: 1 };   // holds: a line given meanwhile is kept till the way stands (holdFeed, neverStood): src/server/input-road.js linkHolds
  scheduleMeta();
  try { process.stdout.write(JSON.stringify({ type: '_remote_state', state: 'reconnecting', attempts: reconnectAttempts, lastError: lastChildError || null, holds: 1 }) + '\n'); } catch {}
  clearTimeout(linkAgain);
  if (again > 0) linkAgain = setTimeout(() => { if (attachSaid && meta.remote?.state === 'reconnecting' && !shuttingDown) sayLinkDown(again - 1); }, LINK_AGAIN_MS);
}

function startChild() {
  reconnectTimer = null;
  if (!OFFSET_MODE) initNamesSeen = false;   // B-fcd6 (its reader): a freshly spawned CLI proves its own names (an offset reconnect is the same keeper's CLI)
  if (!OFFSET_MODE) { convSaid = false; idSaid = null; }   // B-3a40: …and names its conversation anew
  // Remote reconnect: substitute the consumed-bytes offset so the keeper
  // replays exactly what we missed (__VS_OFFSET__ rides inside the ssh
  // inner-command string).
  if (OFFSET_MODE) { neverStood(feed); askNext(feed); }
  const next = freshFeed(); next.asks = new Set(oldFeeds.map((f) => f.id));   // B-4816: its name and those it asks for go with it
  const env = OFFSET_MODE ? { ...process.env, VIBESPACE_INPUT_NAMES: [next.id, ...next.asks].join(' ') } : process.env;
  const spawnArgs = OFFSET_MODE ? args.map(a => a.split('__VS_OFFSET__').join(String(remoteOffset))) : (jumpList || args);   // B-60a0 U3: a jump's restart list — the same spawn, cwd, env and pipes
  try {
    child = spawn(cmd, spawnArgs, {
      cwd: jumpCwd || process.cwd(),   // r13973 J1: a kill's restart starts where the CLI said it runs
      env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  } catch (err) {
    log(`Failed to spawn: ${err.message}\ncmd=${cmd}\nargs=${JSON.stringify(spawnArgs)}`);
    if (OFFSET_MODE) { scheduleReconnect(); return; }
    if (jumpList) return false;   // B-60a0 U3: a restart that could not spawn — its caller hands the jump back and ends as at any end
    process.exit(1);
  }
  childDead = false;
  clearTimeout(feed.holds);
  const fed = feed = next;   // B-4f35: an attach counts its own bytes
  if (attachSaid) holdFeed();
  armDoubts();
  const me = child;   // B-60a0 U3: THIS start's handle — a kill's replaced one is told apart from the next
  // 主开发 r8121: the child's input has its error listener from the spawn — an input stream's error with no listener ended the whole
  // wrapper with 1 (and a stack), where the child's own end was meant; the write's callback (sendChild) says it
  child.stdin.on('error', () => { });
  child.on('close', () => { fed.heard = true; lastWord(fed, null); });   // B-a134: ended, and all it had to say was read
  clearPromptHooks();
  log(`Spawned child PID=${child.pid}${REMOTE_SID ? ` offset=${remoteOffset} attempt=${reconnectAttempts}` : ''}`);
  meta.childPid = child.pid;
  // its BIRTH beside the pid, same write (B-5ee1): the server's interrupt signals meta.childPid only while this names it;
  // a birth is a record, never a reason for the wrapper to die at spawn — a failed read leaves a birth-less (legacy) record
  // B-0bd4 U1: a birth the kernel could not give NOW (a full file table, a refused read) is SAID beside the empty one (childBirth:
  // 'unread') — that record is never signalled, by name, and never given a birth later from a weaker check
  try { const born = child.pid && PI ? PI.startTokenOf(child.pid) : { token: '', unread: false }; meta.childStart = born.token; meta.childBoot = PI ? PI.bootToken() : ''; if (born.unread) meta.childBirth = 'unread'; else delete meta.childBirth; } catch { meta.childStart = ''; meta.childBoot = ''; }
  scheduleMeta();

  // Child stdout → parse JSON lines → buffer + tee to our stdout (dtach PTY).
  // Buffer-based splitting: offsets must be BYTE-exact across reconnects, and
  // a chunk boundary may split a multibyte char — only complete lines decode.
  child.stdout.on('data', (chunk) => {
    if (me !== child && jumpReplaced.has(me)) { log(`a late ${chunk.length}-byte chunk of the CLI a jump ended — not read as the new CLI's`); return; }
    beginBatch();
    try {
    if (OFFSET_MODE) {
      remoteOffset += chunk.length;
      if (linkStands(me)) reconnectAttempts = 0;
    }
    lineBufB = lineBufB.length ? Buffer.concat([lineBufB, chunk]) : chunk;
    let idx;
    while ((idx = lineBufB.indexOf(10)) !== -1) {
      const line = lineBufB.subarray(0, idx).toString('utf8').trim();
      lineBufB = lineBufB.subarray(idx + 1);
      processLine(line);
    }
    if (feed.asks.size) setImmediate(() => { if (me === child) openFeed(); }); else openFeed();   // …and only then: its last line may be among them. B-4816: what that machine knows of the links before this one was written first, on the other pipe: read by the end of this turn
    // Trim buffer if too large (keep last MAX_BUFFER chars, aligned to line boundary)
    trimBuffer();
    schedulePersist();
    } finally { noteLeft(); endBatch(); noteLeft(); }
  });

  // Child stderr → log + kept as the LAST ERROR the UI can show. "host
  // reconnecting (9)…" with no reason is undiagnosable (real userL report:
  // the actual cause — connect timeout to a changed address — was only
  // visible by rerunning the ssh by hand); the last stderr line rides
  // meta.remote.lastError → _remote_state → the status-bar chip tooltip.
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => {
    const t = chunk.trim(), lines = t.split('\n'), last = lines.filter((l) => !TOOK.test(l) && !EARLIER.test(l)).pop() || '';
    if (OFFSET_MODE && me === child) for (const m of lines.map((l) => EARLIER.exec(l))) if (m) arrivedThere(m[1], Number(m[2]), Number(m[3]), m[4] || '');   // B-4816: before the word that this attach stands
    const words = OFFSET_MODE ? [INPUT_LOST.exec(chunk), TOOK.exec(chunk)] : [], [gone, took] = me === child ? words : [];
    if (gone) { feed.lostAfter = Number(gone[1]); feed.code = gone[2] || ''; if (childDead && remoteExited === null) lostThere(feed); }   // B-4f35: its last words may be read after its end
    if (took) giveAgain(feed, Number(took[1]));
    if (words[0]) lastWord(fed, Number(words[0][1]), words[0][2] !== 'input-full'); else if (words[1]) lastWord(fed, Number(words[1][1]));   // B-fd49: also where the next attach has begun
    if (me === child && AGENT_STANDS.test(chunk)) { byAgent = true; advertJump(); }
    if (OFFSET_MODE && ATTACH_STANDS.test(chunk)) { attachSaid = true; lastChildError = null; linkStands(me); }   // what the last try said is over
    openFeed();
    if (last && !ATTACH_STANDS.test(last)) lastChildError = last.slice(0, 200);
    log(`[stderr] ${t}`);
  });

  // (code, signal): node passes BOTH — a CLI killed by a signal is `code null`
  // and only the second argument says which signal (B-3052: the 2026-09-24
  // three-session death left "code null" and nothing else).
  child.on('exit', (exitCode, signal) => {
    childDead = true;
    childExit = { code: exitCode ?? null, signal: signal || null };
    log(`Child exited with code ${exitCode} signal ${signal || null}`);
    if (jumpRestart && jumpRestart.old === me && !shuttingDown) { jumpCloseThen(me, exitCode, signal); return; }   // B-60a0 U3: a jump's kill — the wrapper stays, a new CLI starts
    if (!lastChildError && exitCode) lastChildError = `transport exited with code ${exitCode}`;
    // B-0bd4 U2 (r7574 (b)): the keeper's MAY-RUN mark came before this end — no reconnect and no exit code of the CLI: the state is
    // said on the stream and kept in the final meta, then this wrapper ends (the hub lists the conversation in that state)
    if (OFFSET_MODE && remoteExited === null && remoteMayRun && !shuttingDown) { endMayRun(); return; }
    // Remote + the session did NOT end on the host + we weren't told to die:
    // this was a transport (ssh) death — reconnect, never finalize.
    if (OFFSET_MODE && remoteExited === null && !shuttingDown) {
      meta.remote = { state: 'reconnecting', attempts: reconnectAttempts + 1, at: Date.now(), lastError: lastChildError || null, holds: 1 };
      meta.streaming = meta.streaming || false; // keep whatever the stream last said
      scheduleMeta();
      if (me === child) lostThere(feed);   // B-4f35
      scheduleReconnect();
      return;
    }
    // On the sentinel path the CLI's code AND signal come from the host; the
    // transport's own (code, signal) describe only the ssh/attach process.
    // B-5a4d's root: what this wrapper handed to THAT child is settled first (bounded: the exit is never held past it)
    const code = remoteExited !== null ? remoteExited : exitCode, sig = remoteExited !== null ? remoteExitSignal : signal;
    const bound = new Promise((r) => { const t = setTimeout(r, DEAD_READ_MS + 500); if (t.unref) t.unref(); });
    const heard = OFFSET_MODE || unbegun() || ownTurn.length ? new Promise((r) => me.once('close', r)) : null;   // B-4f35: which of its input went is among its last words, read after its end; r19154: and so is whether a turn began
    const over = OFFSET_MODE || !heard ? heard : Promise.race([heard, new Promise((r) => { const t = setTimeout(r, LAST_WORDS_MS); if (t.unref) t.unref(); })]);
    Promise.race([Promise.resolve(over).then(() => settleOnExit(true)).catch((e) => log(`handed at the CLI's exit: not settled (${e && e.message})`)).then(standsInFile).catch((e) => log(`which messages were read at the CLI's exit: not known by its file (${(e && e.code) || (e && e.message)})`)), bound]).finally(() => finalize(code, sig));
  });

  child.on('error', (err) => {
    // r13973 J5: a handle a kill REPLACED never ends the wrapper over the CLI that replaced it
    if (jumpReplaced.has(me)) { log(`the CLI a jump ended said an error (${(err && err.code) || 'error'}) — not this wrapper's end`); return; }
    // r13973 J7: the restart's new CLI could not start — its jumps go back, said, and the wrapper ends as at any end of its CLI
    if (me === jumpFresh) { lastChildError = String((err && err.message) || err).slice(0, 200); childDead = true; beginBatch(); try { restartFailed(`its spawn failed: ${(err && err.code) || 'error'}`); } finally { endBatch(); } finalize(null, null); return; }
    childDead = true;
    lastChildError = String(err.message || err).slice(0, 200);
    log(`Child error: ${err.message}`);
    if (OFFSET_MODE && remoteExited === null && remoteMayRun && !shuttingDown) { endMayRun(); return; }
    if (OFFSET_MODE && remoteExited === null && !shuttingDown) { scheduleReconnect(); return; }
    if (jumpAwait) { const q = jumpAwait; jumpAwait = null; jumpBack(q, 'its CLI could not start', 'ended'); }   // r13983 N6
    for (const q of promptQueue.slice()) if (q.jump) jumpBack(q, 'its CLI could not start', 'ended');   // B-60a0 U3: a waiting jump's words go back first
    process.exit(1);
  });

  // Flush anything typed while we were disconnected
  if (inputQueue.length && !jumpList) {   // r13983 N4: a kill's restart flushes at its spawn's word, after the stored settings (restartSpawned)
    flushQueue();
  }
  return true;
}

/** B-0bd4 U2 (主开发 r7574 (b)): the end of a wrapper whose CLI MAY still run on the host — neither «ended» nor live. The state goes on
 *  the stream (`_remote_state` 'may-run' with the pid and why: the hub's chip and row) and in the FINAL meta (`remote`: the hub's
 *  teardown reads it, and keeps the conversation listed in that state); the CLI's exit code stays unknown (null). What was handed
 *  to the transport is settled first, bounded, as at every end. */
function endMayRun() {
  meta.remote = { state: 'may-run', pid: remoteMayRun.pid, why: remoteMayRun.why, at: Date.now() };
  try { process.stdout.write(JSON.stringify({ type: '_remote_state', state: 'may-run', pid: remoteMayRun.pid, why: remoteMayRun.why }) + '\n'); } catch {}
  log(`ending: the remote CLI may still run (pid ${remoteMayRun.pid}, ${remoteMayRun.why}) — its exit code unknown`);
  const bound = new Promise((r) => { const t = setTimeout(r, DEAD_READ_MS + 500); if (t.unref) t.unref(); });
  Promise.race([settleOnExit().catch((e) => log(`handed at the may-run end: not settled (${e && e.message})`)), bound]).finally(() => finalize(null, null));
}

function scheduleReconnect() {
  if (reconnectTimer || shuttingDown) return;
  noteUnsure(feed);
  awaitStopWord(false); goalBounds(false);   // r18712
  clearTimeout(doubtsDue); doubtsDue = null;   // B-4f35: no link stands: said once one does (armDoubts)
  reconnectAttempts++;
  const delay = [1000, 2000, 5000, 10000, 30000][Math.min(4, reconnectAttempts - 1)];
  log(`reconnect #${reconnectAttempts} in ${delay}ms (offset=${remoteOffset})`);
  sayLinkDown();
  reconnectTimer = setTimeout(startChild, delay);
}

let shuttingDown = false;
function finalize(exitCode, signal) {
  // B-4f35: what the program on that machine is known not to have taken, what waited here for the next attach, and every message held behind a turn: said by their kind, the person's words back in the box.
  // One that may still run there (endMayRun) is not said to have ended: its cause is «unread»
  inputQueue.unshift(...askedRows.splice(0).map((r) => r.line));   // B-fd49: those that still wait for their attach's last word
  const given = OFFSET_MODE ? oldFeeds.concat(feed).flatMap((f) => f.rows) : [], mayRun = !!remoteMayRun && remoteExited === null;
  if (!OFFSET_MODE) openerBack();
  if (OFFSET_MODE) { const why = remoteMayRun && remoteExited === null ? 'unread' : 'exit'; for (const f of oldFeeds.splice(0).concat(feed)) sayUnread(f, why, true); for (const l of inputQueue.splice(0, inputQueue.length)) refuseLine(l, why); takeHeldBack(why); }
  else takeHeldBack('exit');   // …and on this machine: a message that waits behind a turn never ran
  if (JUMP_THERE && jumpAwait && (mayRun || jumpAwait.began)) jumpUnsure();   // r18712: that program may still run, and take it; r18753: or a turn of its own may have taken it in
  if (jumpAwait) { const q = jumpAwait; jumpAwait = null; jumpBack(q, 'its CLI ended before it ran', 'ended'); }   // r13983 N6: drained, but the CLI never began its turn
  for (const q of promptQueue.slice()) if (q.jump) jumpBack(q, 'its CLI ended before it ran', 'ended');   // B-60a0 U3: a waiting jump's words go back
  flushRefused();   // r14967 C4: the messages refused meanwhile, said ONCE before the end (the loop's next turn never comes)
  if (OFFSET_MODE) {   // …and those that went and that no word answered (a command may be what ended it). Of a program that may still run it is not said that it ended
    sayDoubts();
    for (const d of doubts.values()) if (d.of) doubts.delete(d.id);   // looked at anew
    for (const d of given.map((r) => (isCommandFrame(lineOf(r.line)) ? null : unanswered(r, !mayRun)))) if (d) doubts.set(d.id, d);
    sayDoubts(mayRun ? 'link' : 'exit');
  }
  if (PLACES.size || [...HR.values()].some((r) => !FINISHED.has(r.state))) writeRecords();   // B-3a40, once more before this run's own files go: what a file did not take, a picture that found no room
  shuttingDown = true;
  // Flush any remaining partial line
  const rest = lineBufB.toString('utf8').trim();
  LETTERS?.ended();
  if (rest) {
    try {
      if (JSON.parse(rest)?.type === 'stream_event') throw new Error('a piece of a text');   // (row B-f955: it ends here, whole or not)
      buffer += rest + '\n';
      if (JOURNAL) { JOURNAL.add(rest + '\n'); JOURNAL.flush(); }   // B-cd4b: on disk before it is said
      try { process.stdout.write(rest + '\n'); } catch {}
    } catch {}
  }
  if (writeTimer) { clearTimeout(writeTimer); }
  persistBuffer();
  if (JOURNAL) JOURNAL.close();   // the last whole rewrite closed it, or (it failed) this does: once
  meta.streaming = false;
  // Mark all running tasks as unknown (process died — can't know real state)
  for (const t of Object.values(meta.tasks)) {
    if (t.status === 'running') t.status = 'unknown';
  }
  if (metaTimer) clearTimeout(metaTimer);
  // Post-mortem breadcrumb (2.207.0): keep the FINAL meta (with the child's
  // exit code) instead of unlinking — the server reads it at teardown for
  // the lifecycle log/telemetry, then unlinks it itself. A crash-looping
  // claude previously left zero process-level evidence.
  meta.childExitCode = exitCode ?? null;
  meta.childExitSignal = signal || null;   // B-3052: which signal ended the child (null = it exited by itself)
  persistMeta();
  process.exit(exitCode ?? 0);
}

// WRAPPER SIGNAL RECORD (B-3052). A wrapper killed by SIGTERM/SIGHUP/SIGINT
// used to die with the default action: no log line, no childExitCode in the
// meta — and the server's teardown then printed an "exited" line with no code
// at all (the 2026-09-24 incident: three sessions in 40 ms, actor unknown).
// The handler is a RECORD, not a rescue: everything below is SYNCHRONOUS
// (appendFileSync/openSync/writeSync — no awaits, no timers, no stream
// writes), the child is handed nothing (no forwarding, no new kill — what it
// receives is what the default action handed it), and the wrapper still dies
// — with 128+signo, the status a shell reports for a signal death, so nothing
// that reads the exit status changes. SIGKILL is uncatchable: that case stays
// "unfinalized" on the server line.
//
// THE RECORD NEVER CREATES A FILE (B-3052 r2). The server's kill path
// SIGTERMs the dtach master and unlinks <id>.json + <id>.buf in the SAME
// tick; the master's death hangs up the pty and THIS handler runs a few ms
// later (SIGHUP). A writeFileSync here re-created both files as orphans, one
// pair per Terminate. So: the meta is written only into a file that still
// exists ('r+', never 'w'), and a pending buffer write goes into an existing
// .buf, or creates one only while the meta still exists (a wrapper signalled
// within 2 s of its first output keeps its tail).
// r4: a META is overwritten in ONE write at offset 0, padded with spaces to the
// old length (JSON.parse ignores trailing whitespace) and never truncated — a
// reader never sees the empty or half-written file an ftruncate-then-write
// left readable between two syscalls (measured torn on the FUSE workspace).
// A buffer (`pad` off) may legitimately shrink and keeps the truncating form.
function overwriteIfPresent(file, data, { pad = false } = {}) {
  let fd;
  try { fd = fs.openSync(file, 'r+'); } catch { return false; }
  try {
    let b = Buffer.from(data);
    if (pad) {
      const old = fs.fstatSync(fd).size;
      if (b.length < old) b = Buffer.concat([b, Buffer.alloc(old - b.length, 0x20)]);
    } else fs.ftruncateSync(fd, 0);
    fs.writeSync(fd, b, 0, b.length, 0);
  } finally { fd = closeWritten(fd, `${path.basename(file)} (rewritten in place)`, log); }   // B-15ac: a failed close SAID in this wrapper's log, the number forgotten
  return true;
}
const WRAPPER_SIGNO = { SIGHUP: 1, SIGINT: 2, SIGTERM: 15 };
function onWrapperSignal(sig) {
  try {
    if (metaTimer) { clearTimeout(metaTimer); metaTimer = null; }
    // THE RECORD FIRST (r4): the meta is written before the buffer flush and
    // before the log line — the server's teardown is racing this handler (the
    // dtach master's death EOFs its attach client and SIGHUPs us at once), and
    // on the FUSE workspace a log append alone is ~3.5 ms, an 800 KB buffer
    // flush up to ~200 ms. The record lands first, everything else after.
    meta.wrapperSignal = sig;
    meta.wrapperSignalAt = Date.now();
    if (childDead && childExit) {
      if (meta.childExitCode === undefined) meta.childExitCode = childExit.code;
      if (meta.childExitSignal === undefined) meta.childExitSignal = childExit.signal;
    }
    const recorded = overwriteIfPresent(metaFile, JSON.stringify(meta), { pad: true });
    if (writeTimer) {
      clearTimeout(writeTimer); writeTimer = null;
      if (!overwriteIfPresent(bufferFile, buffer) && fs.existsSync(metaFile)) persistBuffer();
    }
    log(`wrapper received ${sig} (child pid ${child ? child.pid : null}, childDead=${childDead})`);
    if (!recorded) log(`wrapper record skipped: ${path.basename(metaFile)} is gone (the server tore the session down first)`);
  } catch {}
  process.exit(128 + WRAPPER_SIGNO[sig]);
}
for (const sig of Object.keys(WRAPPER_SIGNO)) process.on(sig, () => onWrapperSignal(sig));

// stdin (from dtach PTY) → child stdin
// Server writes lines via dtach PTY. Each line is either:
// - A raw JSON object (already formatted as stream-json input) → pass through
// - Plain text → wrap as {"type":"user","content":"..."}
// THE ONE PARSE (lane human-cli r2 — two writers on one socket, the hub's bridge and the person's CLI, interleave their
// frames at dtach's 8-byte packets: measured 11 of 12 trials, and the plain-text branch below sent the shreds to Claude
// as a billed turn nobody typed). A line that LOOKS LIKE a frame or a piece of one — it starts with `{`, ends with `}`,
// or holds a `"key":` — and does not parse is NEVER a user message: refused with `_stdin_nack` (+ a warning the chat
// shows: both senders are told) — the codex and ACP wrappers' rule since 2.360.0. Only a line with no JSON in it is
// still taken as typed text.
const looksLikeFrame = (line) => line[0] === '{' || line.endsWith('}') || /"[\w-]+"\s*:/.test(line);
/** The ack: the pipe is alive (the server's broken-pty detector) AND, for a frame, WHICH frame — `msg_id` = its
 *  webui_msg_id / request_id. A frame that asked for a receipt gets the same record in its receipts file. */
function ackLine(id, receipt, stop = false) {
  const ack = { type: '_stdin_ack', timestamp: Date.now(), ...(id ? { msg_id: String(id) } : {}) };
  if (receipt) writeReceipt(ack, stop);   // law 6: a Stop line's receipt file write is owed to the batch's end (its stamp and ring place now, r5457 (2))
  say(JSON.stringify(ack));
}
function nackTorn(line) {
  log(`stdin line unparseable (${line.length} bytes, starts ${JSON.stringify(line.slice(0, 48).replace(/\s+/g, ' '))}) — refused, NOT sent to claude`);
  const nack = { type: '_stdin_nack', timestamp: Date.now(), reason: 'torn', bytes: line.length };
  writeReceipt(nack);                                                        // the sender's receipt — never a replayed record
  say(JSON.stringify(nack));       // the pipe is alive (the server's detector)
  record('system', { subtype: 'informational', level: 'warning', webui_torn: true, content: `Your message did not reach Claude: the input line was corrupted in transit (${line.length} bytes, unparseable) — please send it again.`, webui_says: { code: 'line-torn', to: 'Claude', bytes: String(line.length) } });
}
let stdinLineBuf = '';
try {
  if (process.stdin.isTTY) { process.stdin.setRawMode(true); say(JSON.stringify({ type: '_stdin_ack', timestamp: Date.now(), reads: true })); }   // «it reads»: the hub writes nothing before this word (src/server/input-road.js starts)
  process.stdin.resume();
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (data) => {
    beginBatch();
    try {
    stdinLineBuf += data;
    let nlIdx;
    while ((nlIdx = stdinLineBuf.indexOf('\n')) !== -1) {
      let line = stdinLineBuf.substring(0, nlIdx).replace(/\r/g, '').trim();
      stdinLineBuf = stdinLineBuf.substring(nlIdx + 1);
      if (!line) continue;
      let parsed = null;
      try { parsed = JSON.parse(line); } catch { parsed = null; }
      if (!parsed || typeof parsed !== 'object') {
        if (looksLikeFrame(line)) { nackTorn(line); continue; }
        ackLine(null, false);
        // Plain text — wrap as stream-json user message
        const wrapped = { type: 'user', message: { role: 'user', content: [{ type: 'text', text: line }] } };
        submitUser(JSON.stringify(wrapped), wrapped);
        continue;
      }
      // Immediately ack on stdout so the server knows stdin is alive — before claude processes the message, so it works
      // even when the model takes 30+ seconds to respond. A receipt's key is the CLI's ask, never Claude's: stripped.
      if (parsed.type === 'webui_fence') { if (JOURNAL) sayFence(parsed.id, parsed.letters); continue; }   // B-cd4b: a restoring hub's fence — never acked, never the CLI's
      const receipt = parsed.webui_receipt === true;
      if (receipt) { delete parsed.webui_receipt; line = JSON.stringify(parsed); }
      ackLine(parsed.webui_msg_id || parsed.request_id || null, receipt, parsed.type === 'control_request' && !!parsed.request && parsed.request.subtype === 'interrupt');
      try {
        // Permission answers (control_response) exist ONLY on this stdin path —
        // the buffer file tees child STDOUT, so without recording them here a
        // server restart rebuilds history as request-without-answer and an
        // APPROVED still-running tool resurrects its Allow/Deny overlay on
        // every attach until the tool_result lands. Append to the buffer so
        // restart-rebuilt history keeps the resolution.
        if (parsed.type === 'control_response') {
          if (parsed.response && typeof parsed.response.request_id === 'string') openAsks.delete(parsed.response.request_id);   // B-60a0 U3: answered — not open
          laid(line);
          durable();   // B-5a4d: an answered permission changes what the conversation is — in the file before anything follows it
        }
        // Large-frame FILE BYPASS (2.360.0, the 79928a2b 38MB poisoning): a
        // multi-MB single line does NOT survive the pty/dtach stdin channel
        // (mid-line bytes AND the newline get dropped, shredded frames then
        // glue together and get wrapped as text into the transcript). Big
        // frames ride the filesystem; stdin carries only this pointer line.
        if (parsed.type === '_frame_file' && typeof parsed.path === 'string') {
          try {
            const body = fs.readFileSync(parsed.path, 'utf8').trim();
            const frame = JSON.parse(body); // must be ONE valid frame — never forward shreds
            // the WHOLE frame (its images) is what a mid-turn hold keeps; recorded into the buffer when it reaches the CLI
            submitUser(body, frame, { buffered: true });
          } catch (e) {
            log('frame-file failed (' + e.message + ') — dropped, NOT wrapped as text');
            const why = String((e && e.code) || 'not one valid frame');   // (a parser's own message may quote the person's words)
            record('system', { subtype: 'informational', level: 'warning', content: `Your message did not reach Claude: its frame file could not be delivered (${why}) — please send it again.`, webui_says: { code: 'frame-lost', to: 'Claude', why } });
          }
          try { fs.unlinkSync(parsed.path); } catch {}
          continue;
        }
        // THE QUEUE'S OWN VERBS (2.369.354) — never forwarded to the CLI
        if (parsed.type === 'queue-op') { handleQueueOp(parsed); continue; }
        if (parsed.type === 'hold') { takeHold(parsed); continue; }   // the hub's word that this conversation is on hold, or no longer (src/program-hold.js)
        if (parsed.type === 'queue-resync') { publishQueue(); continue; }
        if (parsed.type === 'undelivered-dismiss') { dismissUndelivered(parsed.msg_id); continue; }   // unit 3: the person's Dismiss — never the CLI's
        // Stop: what is held is dropped (and put back) BEFORE the interrupt reaches the CLI — then the interrupt goes
        // through as it always did (the server's 2 s SIGINT fallback is unchanged); a handed frame stays with the turn
        // B-fcd6 (主开发 r5988 (a)): WHO stopped the turn — the product's own stop (the pool's, on a model fallback the person's setting
        // forbids) names itself on the interrupt; the name is kept for the hold's words and taken off the line before the CLI reads it
        let stopBy = null;
        if (parsed.type === 'control_request' && parsed.request && parsed.request.subtype === 'interrupt' && typeof parsed.webui_origin === 'string') { stopBy = parsed.webui_origin.slice(0, 40); delete parsed.webui_origin; line = JSON.stringify(parsed); }
        if (parsed.type === 'control_request' && parsed.request && parsed.request.subtype === 'interrupt' && stopHold) noteStopBy(stopBy);   // a Stop while the hold stands (the window's second one too): who stopped it
        if (parsed.type === 'control_request' && parsed.request && parsed.request.subtype === 'interrupt' && holdSecondStop(line)) continue;
        // r5172: what makes «nothing held runs after it» is MEMORY (the held frames spliced out, the window opened) and stays before the
        // interrupt; the interrupt goes to the CLI NEXT; the handed records' synced write is owed to the batch's end (endBatch)
        if (parsed.type === 'control_request' && parsed.request && parsed.request.subtype === 'interrupt') {
          handedAfterStop = true;
          try { dropHeldForStop(); } finally { handedAfterStop = false; }
          if (!holdEarlyStop(line)) stopGoes(line);   // B-2f5a
          noteStopBy(stopBy);   // B-fcd6 (r5807): the hold — memory, in the interrupt's own tick (no line of the CLI is read before it); it ends only at the person's next frame
          continue;
        }
        // Handle goal commands from WebUI
        if (parsed.type === 'set-goal') {
          // Forward to the CLI's NATIVE /goal (dispatched as a command in
          // stream-json since supportsNonInteractive). Setting a goal starts a
          // model turn immediately; the Stop hook then drives continuation and
          // met-detection (goal_status attachments land in the JSONL — the
          // server tails it after each result to sync state).
          // on hold: the person's newer word about the goal stands, and one that is aside is dropped, said. A goal they set is their word to this conversation, so it ends the hold too. THE HUB's OWN CLEAR IS NO SUCH WORD: it reads in
          // the conversation's file that a goal is over, and clearing one to set it aside may read the same there; taken for one, the goal would be lost
          if (HOLD && parsed.webui_origin && HOLD.goal()) { log('a goal clear of the hub\'s own while one is set aside: it stays aside'); continue; }
          if (HOLD) { if (parsed.goal && !parsed.webui_origin) personWrites(); HOLD.drop(); goalDue = goalClear = false; }
          meta.goal = parsed.goal || null;
          meta.goalStatus = meta.goal ? 'active' : null;
          meta.goalSetAt = meta.goal ? Date.now() : null;
          scheduleMeta();
          const cmdText = meta.goal ? `/goal ${meta.goal}` : '/goal clear';
          // straight to the CLI, as before (a goal set MID-TURN still rides the CLI's own queue) — and it opens the gate
          const goalFrame = { type: 'user', message: { role: 'user', content: [{ type: 'text', text: cmdText }] }, ...(typeof parsed.webui_origin === 'string' && parsed.webui_origin ? { webui_origin: parsed.webui_origin.slice(0, 40) } : {}) };   // B-4f35: whose it is stands on it, as on a jump's own clear: one that does not arrive is no act of the person's
          // B-fcd6 (主开发 r5988 M1): only a goal the PERSON set or cleared ends the hold — the hub's own clear names its origin
          // (src/server/goal-sync.js, when it first reads a met goal): it leaves the hold standing, and while the hold stands it does
          // not reach the CLI at all (the CLI cleared natively; its '/goal clear' would arm the gate, and the next turn the CLI began by
          // itself would pass as ours) — the wrapper's meta, its one purpose, is written above
          const hubGoal = typeof parsed.webui_origin === 'string' && !!parsed.webui_origin;
          if (stopHold && hubGoal) { log(`a goal ${meta.goal ? 'set' : 'clear'} of the hub's own (${parsed.webui_origin.slice(0, 40)}) while a Stop holds: the meta written, the CLI not asked, the hold stands`); continue; }
          if (onHold() && hubGoal) { log('a goal clear of the hub\'s own while on hold: the meta written, the CLI not asked'); continue; }   // …nor while the conversation is on hold, for the same reason
          if (stopHold) endStopHold('the person set a goal');   // B-fcd6: the page's goal door is the person's act
          // r13973 J3: a kill's restart in flight — the goal waits for the new CLI, after the jump's message (never the ended CLI's input)
          if (jumpRestart) { promptQueue.push({ id: `q${++queueSeq}-${process.pid}`, ts: Date.now(), line: JSON.stringify(goalFrame), msgId: '', origin: 'goal', text: '', preview: cmdText, attachments: [], buffered: false }); publishQueue(); log('a goal set while a jump restarts the CLI — held for the new one'); continue; }
          forwardUser(JSON.stringify(goalFrame), goalFrame, false);
          log(`Goal ${meta.goal ? 'set (native): ' + meta.goal.substring(0, 80) : 'cleared (native)'}`);
          continue;
        }
        // B-60a0 U3: a peer's message that jumps the queue (the hub's chat-jump rung) — never the CLI's
        if (parsed.type === 'peer-message') { takeJumpFrame(parsed); continue; }
        // A user frame: forwarded, or HELD while a turn runs (the prompt queue). Anything else passes through as-is.
        if (parsed.type === 'user') { submitUser(line, parsed); continue; }
        // B-437e: OUR rewind request (vsr-), said as it reaches the CLI — the hub's «one at a time» mark is read back from
        // this buffer after a hub restart (src/server/rewind-requests.js rewindOut); a dropped frame is never said
        if (parsed.type === 'control_request' && /^vsr-/.test(String(parsed.request_id || '')) && ((child && !childDead && child.stdin && child.stdin.writable) || OFFSET_MODE)) record('rewind_out', { request_id: String(parsed.request_id), at: Date.now() });
        if (parsed.type === 'control_request') noteRelayAsk(parsed);   // B-60a0 U3 (r13950 (2)): a relay kept until the CLI answers it
        sendChild(line);
      } catch (e) {
        log(`stdin frame not handled (${e && e.message}) — a parsed frame is never re-sent as text`);
      }
    }
    } finally { noteLeft(); endBatch(); noteLeft(); }
  });
} catch (err) {
  log(`stdin setup failed: ${err.message}`);
}

// on hold from its start: in the side file and said before the program lives, whose first turn may be one of its own. A goal that is aside is nobody's but ours: the program of this run was never told of it
if (HOLD && HOLD_AT_START && HOLD_AT_START.on) { HOLD.begin(HOLD_AT_START, 'start'); if (HOLD.goal()) Object.assign(meta, { goal: HOLD.goal(), goalStatus: 'paused' }); }
startChild();
publishQueue();   // the BASELINE (an empty queue, said once at boot — the acp wrapper's rule)
settleLeftRecords().catch((e) => log(`handed records at this start: not judged (${e && e.message})`));   // B-5a4d's root, unit 2: what a killed wrapper left handed, after the baseline

process.on('uncaughtException', (err) => { log(`Uncaught: ${err.message}\n${err.stack}`); });
