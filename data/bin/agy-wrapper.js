#!/usr/bin/env node
// ANTIGRAVITY CLI CHAT WRAPPER (lane antigravity-harness, design q-053 re-cut for `agy`; the owner 2026-10-20 「如果有
// antigravity cli 就别搞 gemini cli 了」). It runs inside dtach exactly like acp-wrapper.js and speaks the SAME journal
// ('acp-events' records, shapes documented at the top of data/bin/acp-wrapper.js) — so the normalizer
// (src/acp-message-manager.js), the stdout consumer (src/server/stdout/acp-events.js), the queue strip and the
// artifacts reader are the proven ACP ones. What differs is the AGENT side: agy is NOT ACP. It is ONE
//   agy --input-format stream-json --output-format stream-json [--model M] [--effort E] [--mode X |
//       --dangerously-skip-permissions] [--conversation <id>]
// process per conversation (measured on agy 1.4.3 --help + the headless docs, scripts/fixtures/antigravity-cli-1.4.3.json):
//   in : one line per user turn {"event":"user","message":{"content":"…"}} — TEXT ONLY (another block type ⇒ ERROR,
//        exit 1); a turn's `result` must arrive before the next line; closing stdin ends the session (exit 0).
//   out: {"event":"init","conversation_id","init":{cwd,tools,permission_mode,model?,agent?}} once;
//        {"event":"step_update","step_update":{conversation_id,step_index,state ACTIVE|DONE,step_type user_input|
//        agent_response|tool|checkpoint,text_delta?,tool_name?,tool_info?{name,parameters,output,error{type,message}},
//        subagent_info?,usage?,duration_seconds?}}; {"event":"result","result":{conversation_id,status SUCCESS|ERROR|
//        CANCELED|INTERRUPTED|INVALID|WAITING|RUNNING,response,error?,num_turns,usage{…}}} per turn.
//   A SLASH COMMAND agy answers itself (/model, /usage …) or a control_request in the stream ends the session (exit 2)
//   ⇒ a chat-input, or a queued message's rewrite, whose first word is one of agy's OWN commands (the closed list in
//   src/harnesses/antigravity-slash.js) is REFUSED HERE and never reaches agy; any other line — one that starts with a
//   path (the composer's upload puts the file's path first) or another "/…" — is text and is sent. There is no cancel
//   and no model switch in the stream ⇒ Stop, set-model / set-effort / set-mode RESTART the process on the same
//   conversation (--conversation).
//   stderr carries diagnostics: an unauthenticated agy prints its OAuth URL and then WAITS 60 s reading a pasted code on
//   ITS STDIN (measured) — our next user line would be read as that code — so the URL line kills the child at once and
//   is said as the auth-required refusal; a tool that needed approval is SOFT-DENIED (the run continues) and its stderr
//   notice becomes the permission card 「agy skipped <tool>」 whose "Allow and retry" restarts agy on the same
//   conversation with --dangerously-skip-permissions for ONE turn and asks it to retry (a run has no per-tool grant;
//   the card says so); an `AGY_ERROR: {...}` line becomes an error notice.
//   argv: <bufferFile> <sidecarMetaFile> <agyCommand> [extra agy args…] — <agyCommand> is ONE executable, agy itself by its
//         absolute path (src/spawn/line.js builds this line; the session's names ride the env, never these words);
//         anything else is refused BY NAME before a spawn (commandRefusal below)
//   env:  AGY_WEBUI_CWD, AGY_WEBUI_MODEL, AGY_WEBUI_EFFORT, AGY_WEBUI_MODE ('' | accept-edits | auto | plan |
//         bypassPermissions), AGY_WEBUI_RESUME_ID (a conversation id), AGY_WEBUI_SESSION_NAME, AGY_WEBUI_BACKEND
//         ('antigravity'), AGY_WEBUI_MODE_RULE (row B-4492: the program's row and order of modes, and the instance's own arguments), VIBESPACE_API / VIBESPACE_SESSION_TOKEN (the task-context prefix + the stop-time nudge),
//         AGY_WEBUI_SANDBOX_WORDS / AGY_WEBUI_SANDBOX_FACT (the sandbox card: the CLI's own failing words, the machine check's answer),
//         AGY_WEBUI_MODE_ORDER (row B-b79a: the order of its modes, «a < b = c < d», from the least leave to the most: its capability row's `modeOrder`).
// Program-use billing law: agy runs its OWN login; this wrapper never holds a vendor secret, never calls a vendor API.
'use strict';
const fs = require('fs');
const path = require('path');
// B-bcb8 unit B: src/fd-close.js (renameSynced — a record synced before its name), required at the start as the other wrappers do;
// a tree without it: the SAME words inline (test-fd-close-census ⑥ pins the two spellings equal)
let FC = null; try { FC = require(path.join(__dirname, '..', '..', 'src', 'fd-close.js')); } catch { FC = null; }
// ITS OWN BIRTH AND ITS CHILD'S, beside each pid (row B-b2d3's births follow, lane nl-starts, 主开发 r5032 / r5367 — chat-wrapper's form,
// B-03af / B-5ee1): proc-identity's startToken (the kernel's start ticks) + the boot id, in the write that already carries the pid — no new
// write. Taken only where /proc exists (no program is started for it); a failed require or read leaves the birth-less record, which the hub
// judges UNKNOWN and never signals. A child's birth is written WITH its pid at each spawn ('' when unread), never left from an older child.
let PI = null; try { PI = require(path.join(__dirname, '..', '..', 'src', 'proc-identity.js')); if (!PI.hasProc()) PI = null; } catch { PI = null; }
const birthOf = (pid) => { try { const r = PI && pid ? PI.startTokenOf(pid) : null; return r && r.token ? { start: r.token, boot: PI.bootToken() } : (r && r.unread ? { start: '', boot: '', unread: true } : null); } catch { return null; } };   // B-0bd4 U1: a birth the kernel could not give NOW is said (unread), never guessed
const renameSynced = FC && FC.renameSynced ? FC.renameSynced : (tmp, final, bytes, { mode, where, say, sync = true } = {}) => { const b = Buffer.isBuffer(bytes) ? bytes : Buffer.from(String(bytes)); let fd = fs.openSync(tmp, 'w', mode === undefined ? 0o666 : mode), failed = null; try { for (let o = 0; o < b.length;) { const n = fs.writeSync(fd, b, o, b.length - o); if (!(n > 0)) throw Object.assign(new Error('a short write'), { code: 'ESHORT' }); o += n; } if (sync) { try { fs.fsyncSync(fd); } catch (e) { if (!['EINVAL', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].includes(e && e.code)) throw e; try { if (typeof say === 'function') say(`${where}: its file system does not do a sync (${e.code}) — its new bytes took their name unsynced`); } catch { } } } } catch (e) { failed = e; } try { fs.closeSync(fd); } catch (e) { if (!failed) failed = e; } fd = null; if (failed) { try { fs.unlinkSync(tmp); } catch { } throw failed; } try { fs.renameSync(tmp, final); } catch (e) { try { fs.unlinkSync(tmp); } catch { } throw e; } };   // B-bcb8 unit B: src/fd-close.js renameSynced, the same words inline (test-fd-close-census ⑥)
const { spawn, execFile } = require('child_process');
// agy's own slash commands: the ONE closed list, PURE (no require), read beside src/ as chat-wrapper.js reads claude-transport.js
const { agySlashCommand } = require(path.join(__dirname, '..', '..', 'src', 'harnesses', 'antigravity-slash.js'));
// row B-4492: which of the start's arguments name a mode, and when they give way (PURE); a tree without it: they stand, as before
let MA = null; try { MA = require(path.join(__dirname, '..', '..', 'src', 'mode-args.js')); } catch { MA = null; }
// WHAT WAITS RUNS AS IT WAS TYPED: the rule and this program's row, one for every wrapper whose messages wait (row B-b79a). '' = agy's own setting, the mode saved there, which nobody here reads
const WT = require(path.join(__dirname, '..', '..', 'src', 'waits-as-typed.js'));
const WAITS = WT.ruleOf(WT.WAITS.agy, WT.byName(process.env.AGY_WEBUI_MODE_ORDER || '', { whole: true }));

const bufferFile = process.argv[2];
const metaFile = process.argv[3];
const cmd = process.argv[4];
const extraArgs = process.argv.slice(5); // the settings row's extra args (appended to every agy start)
const logFile = path.join(path.dirname(bufferFile || '/tmp/agy-wrapper'), 'agy-wrapper.log');
const HARNESS = process.env.AGY_WEBUI_BACKEND || 'antigravity';
const baseCwd = process.env.AGY_WEBUI_CWD || process.cwd();
const resumeId = process.env.AGY_WEBUI_RESUME_ID || '';
const sessionName = process.env.AGY_WEBUI_SESSION_NAME || '';
const MAX_BUFFER = 800000;
// our permission modes onto agy's: '' = no flag, agy's own setting (the mode saved there; with none saved, since 1.5.7 Auto where
// available, before it request-review), the three --mode values, and bypass
const MODES = Object.freeze(['', 'accept-edits', 'auto', 'plan', 'bypassPermissions']);
const EFFORTS = Object.freeze(['', 'low', 'medium', 'high', 'xhigh', 'max']);
// lane agy-harness-fixes (bug 4): + 'steer' — agy takes no input mid-turn, so a steer stops the running turn (a restart on
// the same conversation; what it did stays) and runs the steered message first. 'steer-all' stays refused.
const QUEUE_VERBS = ['remove', 'steer', 'reorder', 'edit'];
// B-60a0 U2 (主开发 r12985 / r12997): THE LEVELS THIS PROCESS SERVES for a peer's message that jumps the queue — «gap» (the running
// turn stopped at a step's close, the message first), «now» (stopped at once by the press's own road, the queue KEPT), «kill» (the CLI
// ended by its handle, what it started by identity: src/jump-kill.js, the one kill road). The hub serves a level on a busy conversation
// only where THIS advert names it (src/server/conversation-deliver.js jumpVerdict); an older wrapper names none and is served as before
const JUMP_LEVELS_SERVED = Object.freeze(['gap', 'now', 'kill']);
const JK = require(path.join(__dirname, '..', '..', 'src', 'jump-kill.js'));
// THE AUTH GATE: an unauthenticated agy prints its OAuth URL at once and then reads a pasted code on its STDIN, so a
// user line written before that URL shows would be swallowed as the code. The first line waits until agy has said
// anything on stdout (init) or AUTH_GRACE_MS passed with no sign-in request on stderr.
const AUTH_GRACE_MS = Number(process.env.AGY_WEBUI_AUTH_GRACE_MS || 2000);

function log(msg) {
  try {
    try { if (fs.statSync(logFile).size > 5242880) fs.renameSync(logFile, logFile + '.old'); } catch { }
    fs.appendFileSync(logFile, `[${new Date().toISOString()}] [${HARNESS}] ${msg}\n`);
  } catch { }
}
const now = () => new Date().toISOString();
const safeJsonParse = (t, f = null) => { try { return JSON.parse(t); } catch { return f; } };
const asArray = (v) => (Array.isArray(v) ? v : []);
const clip = (v, n = 4000) => { const s = typeof v === 'string' ? v : JSON.stringify(v ?? null); return s && s.length > n ? s.slice(0, n) + '…' : s; };
if (!bufferFile || !metaFile || !cmd) { log('Missing required arguments (bufferFile, metaFile, agy command)'); process.exit(1); }
// THE EXECUTABLE (lane antigravity-spawn-argv, 2026-10-21): this wrapper puts agy's flags FIRST, so argv[4] must BE agy.
// The owner's 2.369.334 hub handed `/usr/bin/env K=V … agy` here. `env --input-format …` exited 125 with its usage, and
// the session said only «exit code 125 — see agy-wrapper.log». A command that is not an absolute executable, or is a
// launcher, is now refused by name: the sentence is the session's error line, and nothing is spawned.
function commandRefusal(c) {
  const unresolved = `agy-wrapper: the command is not an executable: ${c} — the hub's Antigravity path is unresolved; reinstall agy or set ANTIGRAVITY_CMD`;
  if (!path.isAbsolute(c)) return unresolved;
  if (path.basename(c) === 'env') return `agy-wrapper: the command is ${c}, a launcher, not agy — the hub put an env prefix where the executable goes (agy's flags would land in front of it); update VibeSpace`;
  try { if (!fs.statSync(c).isFile()) return unresolved; fs.accessSync(c, fs.constants.X_OK); } catch { return unresolved; }
  return null;
}

const state = {
  model: process.env.AGY_WEBUI_MODEL || '',
  effort: EFFORTS.includes(process.env.AGY_WEBUI_EFFORT || '') ? (process.env.AGY_WEBUI_EFFORT || '') : '',
  mode: MODES.includes(process.env.AGY_WEBUI_MODE || '') ? (process.env.AGY_WEBUI_MODE || '') : '',
};
const meta = {
  // r11718 U1 (the memo's unit 6): THIS wrapper ends only after its CLI — said in its first record; a side file without it is «not proven»
  endsAfterChild: true,
  helpersOn: 0,   // row B-5418: how many of its helpers work now (noteSubsOpen)
  subsOpen: 0,   // r11718 U2 (L1): the sub-agents its tail still follows (noteSubsOpen) — the move's «no turn» reading; missing = «not proven»
  pid: process.pid, startedAt: Date.now(), mode: 'chat', backend: HARNESS, cwd: baseCwd,
  sessionId: resumeId || null, sessionName: sessionName || null, streaming: false, activePromptId: null,
  model: state.model, agentMode: state.mode, effort: state.effort, configOptions: [], modes: null, availableCommands: [], todos: [], usage: null, pendingRequests: {},
  acp: { agentInfo: { name: 'agy', title: 'Antigravity CLI', version: null }, capabilities: { loadSession: true }, protocolVersion: null, authMethods: [] },
  // the same advert as acp-wrapper (frameFile, the wrapper-owned queue + its verbs, the read-only rules verb,
  // queue-resync) — every verb below is served by THIS file. peerMessage (lane agy-peer-wake): the 'peer-message' frame
  // is served below (idle ⇒ a turn, busy ⇒ queued after it) and answered honestly on `peer_result`, so the delivery
  // ladder's live rung may write it (backend-caps peerDelivery 'rpc-queue'). notificationSteer:false — 'steer' here is
  // a STOP + a new billed turn, never codex's free fold into the running turn: said explicitly, so the verb list above
  // can never make a mid-turn notification look free (src/server/wrapper-files.js wrapperCaps: explicit beats derived).
  // receipts (lane human-cli r4): the receipts road below — the person's CLI sends here only while it can be told a torn line
  // peerAsk (主开发 r10175 (4)): this wrapper makes the PEER ASK (B-ea39 — a turn it did not get typed asks the hub for what waits:
  // fetchContextPrefix('peer')), so its conversation's notices ride the next turn of any origin; an older wrapper (no word) — typed turns only
  // modeFrom (row B-b79a): from when on a mode picked holds, by the process that keeps it
  caps: { frameFile: true, peerMessage: true, notificationSteer: false, inputQueue: true, queueVerbs: QUEUE_VERBS, permissionRules: true, queueResync: true, receipts: true, peerAsk: true, jumpLevels: JUMP_LEVELS_SERVED, modeFrom: WAITS.modeFrom },
  queue: [],
};
{ const b = birthOf(process.pid); if (b) { meta.pidStart = b.start; meta.pidBoot = b.boot; if (b.unread) meta.pidBirth = 'unread'; } }   // its own birth, in its first record

let buffer = '', writeTimer = null, metaTimer = null;
// THE SAID JOURNAL (row B-54e3, 主开发 r15182 (2); src/said-journal.js says the law — the claude, codex and ACP wrappers' form): every record
// this wrapper SAYS is APPENDED to the file before it is said, between the timer's whole rewrites. agy's own transcript holds the
// conversation's words, never this wrapper's records: a skipped tool's card with its «Allow once and retry», a notice, the lines a Stop
// puts back into the box — said while no hub was attached and not yet in the file, they were drawn nowhere. A tree without the module
// keeps the timer alone, and adverts no fence.
let SJ = null; try { SJ = require(path.join(__dirname, '..', '..', 'src', 'said-journal.js')); } catch { SJ = null; }
const JOURNAL = SJ ? SJ.create({ file: bufferFile, rewrite: () => { if (writeTimer) { clearTimeout(writeTimer); } persistBuffer(); }, say: log }) : null;
const NUMBERS = SJ && SJ.createNumbers ? SJ.createNumbers({ file: bufferFile, say: log, gone: (why) => setImmediate(() => { notice('info', why === 'full' ? 'This conversation has grown past what VibeSpace keeps of one run (64 MB). What was said up to here is kept; what comes after stands in this window alone.' : 'The disk took nothing for a while: some of what was said here is not kept.', 'own-lines', { says: { code: why === 'full' ? 'own-lines-full' : 'own-lines-part' } }); if (why === 'full') NUMBERS.ends(); }) }) : null;   // row B-333c: every record is numbered (its field `n`, a name no kind of record may use), and what the ring lets go stands in a file beside it
if (NUMBERS) meta.run = NUMBERS.run;
if (JOURNAL) meta.caps.fence = SJ.FENCE_VERSION;   // a restoring hub asks this wrapper's fence (session-stdout's gate); a wrapper without the word is never asked
// THE FENCE (the hub's half is src/server/session-stdout.js setupSessionPty `fence`): the answer to a restoring hub's `webui_fence` is in
// the file AT ITS PLACE before it is said; it rides the ring for FENCE_KEEP_MS, then leaves it (the reader takes `acp` records alone).
const FENCE_KEEP_MS = 10000;
function sayFence(id) {
  if (PIECES) PIECES.now();
  const line = SJ.fenceLine(id);
  buffer += `${line}\n`;
  JOURNAL.add(`${line}\n`); JOURNAL.flush();
  try { process.stdout.write(`${line}\n`); } catch { }
  const t = setTimeout(() => { const at = buffer.indexOf(`${line}\n`); if (at < 0) return; buffer = buffer.slice(0, at) + buffer.slice(at + line.length + 1); schedulePersist(true); }, FENCE_KEEP_MS);
  if (t && t.unref) t.unref();
}
// r4578 (主开发's ruling — a buffer is not a durable record): the buffer file asks no sync on any road
function persistBuffer() {
  writeTimer = null;
  // tmp + rename, as the other chat wrappers': a restarting hub that read this file between an in-place write's truncate and its bytes
  // restored an EMPTY or half ring; the journal's descriptor named the file the rename replaced (`rewritten`)
  const tmp = `${bufferFile}.${process.pid}.tmp`;
  try {
    fs.mkdirSync(path.dirname(bufferFile), { recursive: true });
    renameSynced(tmp, bufferFile, buffer, { where: 'the Antigravity buffer', say: log, sync: false });
    if (JOURNAL) JOURNAL.rewritten();
  } catch { try { fs.unlinkSync(tmp); } catch { } }
}
// THE SIDECAR IS REPLACED, NEVER REWRITTEN IN PLACE (ci358-reds item 7, the .358 mirror's fast red): writeFileSync truncates
// it first, and a hub read in that instant (src/server/wrapper-files.js wrapperCaps) found it EMPTY — 'no-sidecar' — so the
// ladder said a LIVE session had «no live inbox … on any reachable machine». The bytes go to a temp file beside it, renamed
// over it: a reader sees the old record or the new one, whole.
let metaText = '';   // the side file as this process wrote it last
function persistMeta() { metaTimer = null; const text = JSON.stringify(meta); if (text === metaText) return; /* nothing in it changed: nothing written, nothing synced (row B-f955) */ const tmp = `${metaFile}.${process.pid}.tmp`; try { fs.mkdirSync(path.dirname(metaFile), { recursive: true }); renameSynced(tmp, metaFile, text, { where: 'the session meta sidecar', say: log }); metaText = text; } catch { try { fs.unlinkSync(tmp); } catch { } } }   // B-bcb8 unit B: synced before its name
/** the whole file, soon: where a line of the ring was `edited`, or the journal does not stand (src/said-journal.js `stands`: a line that was appended is in the file already) */
function schedulePersist(edited = false) { if (!edited && JOURNAL?.stands?.()) return; if (!writeTimer) writeTimer = setTimeout(persistBuffer, Date.now() - lastReceiptAt < FOLLOWED_MS ? 250 : 1000); }   // a person's CLI follows the buffer (it asked for a receipt lately): its replies land in 250 ms
/** THE RECEIPTS ROAD (lane human-cli r3; r4: this fourth chat wrapper too — ONE grammar across chat-wrapper / codex / acp /
 *  agy): a receipt is the WRITER's, never a replayed record — the buffer is what a conversation replays to a person. The
 *  ack a frame asked for (`webui_receipt`: the person's CLI never stays attached) and a torn line's nack go to
 *  <id>.receipts beside the buffer (the last 50, rewritten whole; removed when this wrapper exits) — the CLI follows that
 *  file (src/local-index.js receiptsFileOf spells the same name). */
const receiptsFile = bufferFile ? String(bufferFile).replace(/\.buf$/, '') + '.receipts' : null;
const receiptLines = [];
var lastReceiptAt = 0;            // var: schedulePersist may run before this line (a record at boot) — undefined reads as «not followed»
const FOLLOWED_MS = 120000;       // a receipt asked for in the last 2 min = a person's CLI is following this buffer
function writeReceipt(rec) {
  if (!receiptsFile) return;
  if (rec.type === '_stdin_ack') lastReceiptAt = Date.now();   // r4: only an ack a frame ASKED for opens the 250 ms window (a person's CLI follows) — a torn line's nack alone never does
  receiptLines.push(JSON.stringify(rec));
  if (receiptLines.length > 50) receiptLines.shift();
  try { fs.writeFileSync(receiptsFile, receiptLines.join('\n') + '\n'); } catch { }
}
process.on('exit', () => { if (receiptLines.length) { try { fs.unlinkSync(receiptsFile); } catch { } } });
function rejectStdinLine(line) {
  const nack = { type: '_stdin_nack', timestamp: Date.now(), reason: 'torn', bytes: line.length };   // the sender's receipt (lane human-cli r4): its own road, never the replay buffer
  writeReceipt(nack);
  try { process.stdout.write(JSON.stringify(nack) + '\n'); } catch { }
  notice('error', `Your message did not reach Antigravity: the input line was corrupted in transit (${line.length} bytes, unparseable) — please send it again.`, 'lost-input', { webui_torn: true, says: { code: 'line-torn', to: 'Antigravity', bytes: String(line.length) } });
}
function scheduleMeta() { if (!metaTimer) metaTimer = setTimeout(persistMeta, 200); }
/** 主开发 r11875: the side file written AT ONCE (its own atomic write) — only where a turn opens and where a line is queued (a move's reading reads them) */
function writeMetaNow() { if (metaTimer) clearTimeout(metaTimer); persistMeta(); }
const PIECES = SJ && SJ.createPieces ? SJ.createPieces({ write: putRecord, alone: true, clock: now }) : null;   // a text that grows, joined for a tenth of a second (row B-f955)
/** a line of its own: what is held of a text goes first, so the order stays the program's */
function writeRecord(rec) { if (PIECES) PIECES.now(); putRecord(rec); }
function putRecord(rec) {
  const line = NUMBERS ? NUMBERS.put(JSON.stringify(rec)) : JSON.stringify(rec);
  buffer += line + '\n';
  if (JOURNAL) { JOURNAL.add(line + '\n'); JOURNAL.flush(); }   // B-54e3: in the file (the said journal's append) before it is said
  if (rec.kind === 'prompt_end') JOURNAL?.rest?.(() => meta.streaming);   // the file is let go between turns (row B-f955)
  if (NUMBERS) buffer = NUMBERS.cut(buffer);
  else if (buffer.length > MAX_BUFFER) { const i = buffer.indexOf('\n', buffer.length - MAX_BUFFER); if (i > 0) buffer = buffer.slice(i + 1); }
  try { process.stdout.write(line + '\n'); } catch { }
  schedulePersist();
}
function record(kind, fields = {}) { writeRecord({ ts: now(), type: 'acp', kind, ...fields }); }
/** `extra.says`: the same as a code with its facts, for a page in another language (src/acp-message-manager.js SAID, src/lib/notice-words.js); `text` stays the English sentence, for a page that does not know the code */
function notice(level, text, noticeKind = null, extra = null) { record('notice', { level, text, noticeKind, ...(extra || {}) }); log(`${level}: ${text}`); }
/** THE SERVED MODEL of the running process (lane agy-wall-signal r3): the slug agy's own `init` named — a set-model restarts
 *  the process (after a running turn), so this is what the CURRENT turn runs on; the hub files a usage wall under its group. */
const servedModel = () => (meta.agy && typeof meta.agy.model === 'string' && meta.agy.model) || null;
const servedField = () => (servedModel() ? { servedModel: servedModel() } : {});

const modeValues = () => ['accept-edits', 'auto', 'plan', 'bypassPermissions'];
const modesOf = () => ({ availableModes: modeValues().map((id) => ({ id, name: id })), currentModeId: state.mode || null });
/** THE MODE THE CLI NAMED at its start (B-2063 A, lane bl-ci): the running process's own word (its init's `permission_mode`), beside the mode
 *  picked here (state.mode, '' = none) and never in its place — the page shows it where none is picked. null = that process named none. */
const modeNamed = () => (meta.agy && meta.agy.permissionMode) || null;
/** THE MODE THE RUNNING PROCESS IS IN, where another one was picked since (row B-b79a): the turn that runs goes on in it, and the hub's own tools go no further for that turn (src/mode-reach.js);
 *  a retry that a person allowed once runs with every tool approved */
const modeRuns = () => { const m = runs && (runs.once ? 'bypassPermissions' : runs.mode); return runs && m !== state.mode ? m || modeNamed() || '' : ''; };
let runsSaid = '';
function configSnapshot() {
  runsSaid = modeRuns();
  return { configOptions: [], modes: modesOf(), models: [], modeValues: modeValues(), model: state.model, mode: state.mode, modeNamed: modeNamed(), modeRuns: runsSaid, effort: state.effort };
}
// THE CONVERSATION'S MODE IS A SIDECAR FACT, NEVER A JOURNAL LINE (lane agy-harness-fixes-2, the owner 2026-10-25): the
// mode + its values rode only the journal's `session` / `config` records — the FIRST lines the MAX_BUFFER ring cuts — and
// the hub deletes this session's sidecar (<wid>.json) when the session ends, while a Resume is a NEW session on the same
// conversation started with the client's per-conversation pick or nothing (a mode picked in the chat's chip is saved
// nowhere else). So the mode lives outside the ring twice: meta.modes / meta.agentMode in this session's sidecar (at start
// and at every change — chatStatus reads them when the ring has cut the records), and ONE small file per conversation
// beside the buffers, <buffers>/agy-conversation-modes/<conversation>.json {mode, at}: a wrapper that RESUMES a
// conversation with NO stated mode runs in that one (a stated mode wins, and is what the file says from then on).
const CONV_MODES_DIR = path.join(path.dirname(bufferFile || '/tmp/agy-wrapper'), 'agy-conversation-modes');
const convModeFile = (id) => (typeof id === 'string' && /^[\w-]{1,128}$/.test(id) ? path.join(CONV_MODES_DIR, id + '.json') : null);
function conversationMode(id) {
  const f = convModeFile(id);
  if (!f) return null;
  const j = safeJsonParse((() => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } })());
  return j && typeof j.mode === 'string' && MODES.includes(j.mode) ? j.mode : null;
}
function recordConversationMode() {
  const f = convModeFile(meta.sessionId);
  if (!f) return;
  const tmp = `${f}.${process.pid}.tmp`;
  // B-bcb8 slice 3 (lane bl-scratch, 主开发 r5680): the mode synced before it takes its name (the wrapper's door, as its meta sidecar); a
  // failed sync is a failed write — the mode recorded before stands, said in the wrapper's log; one the file system does not do lands, said
  try { fs.mkdirSync(CONV_MODES_DIR, { recursive: true, mode: 0o700 }); renameSynced(tmp, f, JSON.stringify({ mode: state.mode, at: Date.now() }), { mode: 0o600, where: "the conversation's mode", say: log }); }
  catch (e) { try { fs.unlinkSync(tmp); } catch { } log(`the conversation's mode was not recorded: ${e.message}`); }
}
function noteModes() { meta.agentMode = state.mode; meta.modes = modesOf(); scheduleMeta(); recordConversationMode(); }

// ── WHAT A MESSAGE RUNS UNDER (row B-b79a) ──
// agy takes a model, an effort and a mode only AS IT STARTS, so a pick is a restart between two turns. A message that waits (the queue is this
// wrapper's own: promptQueue) runs later than it was typed. So every prompt keeps a copy of what stood as it was read (`opts.as`), and it is
// written only to a process that was started for it (VibeSpace's own reminder at a stop, which nobody typed, keeps none: it takes what stands as it begins):
//   · `state` = what stands: the person's pick (the window's chip, the `config` records, the conversation's own mode). `runs` = what the living
//     process was started with. A process is started for the first message that waits, or for what stands where none does (startChild);
//   · before a message leaves the queue, and once more after its last wait, `fits(needOf(its opts))` must hold; else agy is restarted for it and
//     the message stays at the head. Nothing waits any more: the same test for what stands (drainPromptQueue);
//   · A NARROWER MODE HOLDS FOR WHAT WAITS TOO, from the next turn on. The turn that runs keeps its own: a restart would end it. Which mode is
//     narrower is `WAITS.modeFor`; the instance's own arguments that name another mode (row B-4492) stay out of its start where the mode a hand picked then, or the one it picked since, is stricter than they are
//     (a message for which no mode was picked runs in that one then: without them the program would begin in a setting of its own, which nobody here reads);
//   · «Allow once and retry» (`opts.retry`) is ONE turn on a process with every tool approved (`once`): nothing else ever runs there, a second press gets a process of its own (`spent`), and the
//     retry runs nowhere else — unless a narrower mode was picked since the press: then it runs in that one. Pressed where no mode was picked, it is taken back by any pick but the widest: nobody knows how that one stands to the program's own setting, and all of them are less than every tool.
const KEYS = ['model', 'effort', 'mode'];
let runs = null;
/** what stands, as a message keeps it: `hand` = the mode, where a person's hand picked it here (argsBy) */
const stands = () => ({ ...state, hand: handMode === state.mode ? handMode : '' });
/** what a prompt's process must have been started with (none: what stands) */
function needOf(opts) {
  const as = opts?.as || stands(), { by, ...words } = argsBy(as.hand), mode = WAITS.modeFor(as.mode, state.mode) || by || '';
  return { model: as.model, effort: as.effort, mode, once: !!opts?.retry && mode === as.mode && mode !== 'bypassPermissions' && (!!mode || !state.mode || state.mode === 'bypassPermissions'), ...words };
}
const fits = (need) => !!runs && [...KEYS, 'left'].every((k) => runs[k] === need[k]) && runs.once === need.once && !runs.spent;
/** does it run under something else than what stands now? (the strip's word) */
const asSent = (q) => { const need = needOf(q.opts); return !q.opts?.nudge && KEYS.some((k) => need[k] !== state[k]); };
/** …and another one than it was sent in: a narrower one that was picked since */
const narrowed = (q) => !!q.opts?.as && needOf(q.opts).mode !== q.opts.as.mode;
const asSentIds = () => promptQueue.filter(asSent).map((q) => `${q.id} ${needOf(q.opts).mode}`).join();
let listedAsSent = '';

// THE SANDBOX CARD (lane lg-providers, 主开发 r5749 unit two / r5751 / r6246 / r6248): a command the CLI's OWN sandbox failed — its
// own words (the harness's declared `sandbox.failWords`, AGY_WEBUI_SANDBOX_WORDS) in a step's error, or in the head of an output
// that says «Command failed to run:» (the REAL shape, measured on CLI 1.5.20: a DONE step with no error object — 主开发 r6378), or on
// stderr — becomes ONE card a conversation (a mark beside the conversation's mode record, temp + rename and synced through the
// wrappers' one door, so a resume does not say it again), never a silent tool death. Words after «Command output:» are the print of
// a command that RAN: never a card. The card says ONLY what is known, each with where it comes from (r6248): the CLI's Settings page's own sentence on its
// automatic mode (docs/kb-features.md quotes it, with the page's title and the day it was read) and that the page does not say what
// the other modes do; the coordinator's measured runs on such a machine (r6378 / r6384: the default mode failed the first command and
// the agent's own second ask ran; «Allow everything, never ask» ran it at once, its plain cost said beside it); another harness;
// and, for whoever runs the machine, the machine check's answer (AGY_WEBUI_SANDBOX_FACT: the hub's src/machine-probes.js
// nestedProcFact for the machine this runs on — none yet ⇒ «no answer yet»; a refused FIRST step, «userns-closed», is said as the
// step refused, never as the machine's fault nor the CLI's own).
const SANDBOX_WORDS = String(process.env.AGY_WEBUI_SANDBOX_WORDS || '').trim();
let sandboxSaid = false;
// THE SAME SENTENCES as src/lib/notice-words.js sandboxCardWords (the page words the card in its reader's language from the record's
// `sandbox`; this English text is the record's own, and a suite holds the two equal) — 主开发 r6384: the measured recipe named
function sandboxCheckWords(fact) {
  if (!fact || typeof fact !== 'object' || !fact.state) return 'The machine check has no answer yet.';
  const why = String(fact.why || '').slice(0, 300);
  if (fact.state === 'refused') return `The machine check: a user namespace is granted here, but a nested process namespace cannot mount its own /proc (${why}).`;
  if (fact.state === 'userns-closed') return `The machine check's first step was refused: ${why}; its nested /proc step was not tried.`;
  if (fact.state === 'ok') return 'The machine check: a nested process namespace mounts its own /proc here, so this failure is not the one it checks.';
  if (fact.state === 'n/a') return `The machine check does not apply here (${why}).`;
  if (fact.state === 'no-check') return `No machine check is possible on this machine: ${why}.`;   // r6325 (2b): an ssh-only machine, an agent too old
  return `The machine check could not tell (${why}).`;
}
function sandboxCardWords(fact) {
  return [`Antigravity could not run that command: its command sandbox failed on this machine («${SANDBOX_WORDS.slice(0, 200)}»).`,
    'What is known: the CLI\'s Settings page says its automatic mode «runs terminal commands inside the terminal sandbox by default», and does not say what its other modes do.',
    'In a measured run on a machine like this one, the CLI\'s default mode failed the first command, and the agent\'s own second ask ran.',
    'In a measured run on such a machine, the mode “Allow everything, never ask” ran the command at once — every tool is then approved without asking, with this account\'s rights.',
    'Another harness can do the command work here.',
    'For whoever runs this machine:',
    sandboxCheckWords(fact)].join(' ');
}
function sandboxFailed(text) {
  if (!SANDBOX_WORDS || sandboxSaid || !String(text || '').toLowerCase().includes(SANDBOX_WORDS.toLowerCase())) return false;
  sandboxSaid = true;
  const f = convModeFile(meta.sessionId), mark = f ? f.replace(/\.json$/, '.sandbox.json') : null;
  if (mark) {
    try { if (fs.existsSync(mark)) return true; } catch { }
    const tmp = `${mark}.${process.pid}.tmp`;   // r6246 (E): temp + rename — synced, through the wrappers' one door (src/fd-close.js renameSynced)
    try { fs.mkdirSync(CONV_MODES_DIR, { recursive: true, mode: 0o700 }); renameSynced(tmp, mark, JSON.stringify({ at: Date.now() }), { mode: 0o600, where: "the sandbox card's mark", say: log }); }
    catch (e) { try { fs.unlinkSync(tmp); } catch { } log(`the sandbox card's mark was not kept: ${e.message}`); }
  }
  const fact = safeJsonParse(process.env.AGY_WEBUI_SANDBOX_FACT || '', null);
  notice('error', sandboxCardWords(fact), 'sandbox-refused', { sandbox: { words: SANDBOX_WORDS, fact: fact && typeof fact === 'object' ? { state: String(fact.state || ''), why: String(fact.why || '') } : null } });
  return true;
}
/** r6378 (b): a command tool's output up to «Command output:» (the CLI's own head: its times and whether the command ran) — read on
 *  a BOUNDED slice (r6411: the measured head is two time lines and the head line, well under a kilobyte). */
const COMMAND_HEAD_MAX = 1024;
function commandHead(raw) { const s = String(raw || '').slice(0, COMMAND_HEAD_MAX), m = /(^|\n)Command output:/.exec(s); return m ? s.slice(0, m.index) : s; }
// r6378 (d): THE CLI's OWN SENTENCE when the mode a person asked is not available (measured, CLI 1.5.20, on stderr before its init:
// «warning: --mode auto is not available for this account; continuing in the default mode.») — said to the person ONCE a conversation,
// quoted, and nothing else changes: no mode is rewritten, no default touched. A mark beside the conversation's mode record, synced.
// B-2063: since 1.5.19 the warning for a missing terminal sandbox carries its REASON (scripts/fixtures/antigravity-changes-1.6.1.json
// `autoUnavailable`), in words not established — so none is guessed: a line that BEGINS as the measured one, about a mode THIS process
// was handed (modesSentOf), is quoted whole, up to MODE_WARNING_MAX; about any other mode or flag it is only logged. The measured
// sentence itself is quoted whoever set the mode (a person's own launcher adds its flags where this process cannot see them)
const MODE_UNAVAILABLE_RE = /^warning: --mode ([\w-]+)\b.+$/;
const MODE_MEASURED_RE = /^warning: --mode \S+ is not available for this account; continuing in the default mode\.$/;
const MODE_WARNING_MAX = 600;
const modesSentOf = new WeakMap();   // a CLI process → the --mode values on its own command line (the settings row's extra args too)
const modesIn = (args) => args.flatMap((a, i) => (a === '--mode' ? [args[i + 1]] : a.startsWith('--mode=') ? [a.slice(7)] : []));
let modeWarnSaid = false, modeWarnMarkOwed = false;
const modeWarnMark = (id) => { const f = convModeFile(id); return f ? f.replace(/\.json$/, '.mode-unavailable.json') : null; };
function keepModeWarnMark(id) {
  const mark = modeWarnMark(id);
  if (!mark) return;
  const tmp = `${mark}.${process.pid}.tmp`;
  try { fs.mkdirSync(CONV_MODES_DIR, { recursive: true, mode: 0o700 }); renameSynced(tmp, mark, JSON.stringify({ at: Date.now() }), { mode: 0o600, where: "the mode warning's mark", say: log }); }
  catch (e) { try { fs.unlinkSync(tmp); } catch { } log(`the mode warning's mark was not kept: ${e.message}`); }
}
/** true = the line IS that warning (said now, or said already): no other stderr reader takes it. */
function modeUnavailable(line, from) {
  const m = MODE_UNAVAILABLE_RE.exec(String(line || '').trim());
  if (!m || !(MODE_MEASURED_RE.test(m[0]) || (modesSentOf.get(from) || []).includes(m[1]))) return false;
  if (modeWarnSaid) return true;
  modeWarnSaid = true;
  const id = meta.sessionId || resumeId || '', mark = id ? modeWarnMark(id) : null;
  if (mark) { try { if (fs.existsSync(mark)) return true; } catch { } keepModeWarnMark(id); }
  else modeWarnMarkOwed = true;   // a NEW conversation: its id comes with the CLI's init, after this line
  notice('info', `Antigravity says: «${clip(m[0], MODE_WARNING_MAX)}»`, 'mode-unavailable', { mode: m[1], says: { code: 'agy-says', words: clip(m[0], MODE_WARNING_MAX) } });
  return true;
}

// ── the agy child ──
let child = null, shuttingDown = false, restarting = false, sessionRecorded = false, authFailed = false, childSpokeAt = 0, childStartedAt = 0;
// B-bba6: the process whose OWN exit is being handled while its last stderr words drain (a new process waits for it), and
// how long that drain may hold the exit (a grandchild of agy can keep the pipe open)
let childEnding = null;
const ERR_TAIL_MS = Number(process.env.AGY_WEBUI_ERR_TAIL_MS) > 0 ? Number(process.env.AGY_WEBUI_ERR_TAIL_MS) : 500;   // (the env: a suite's seam)
// r11718 U1 (the memo's unit 6): THE WRAPPER ENDS ONLY AFTER ITS CLI. On this wrapper's own signal the CLI's input is closed, SIGTERM
// follows at END_TERM_MS, SIGKILL at END_KILL_MS, and this wrapper exits ONLY at the CLI's exit (as restartChild already waits): it is
// never gone while its CLI lives. The hub's end gives it its bound (the descriptor's wrapperEndBoundMs) before any harder signal
const END_TERM_MS = 500;
const END_KILL_MS = Number(process.env.AGY_WEBUI_END_KILL_MS) > 0 ? Math.min(Number(process.env.AGY_WEBUI_END_KILL_MS), 5000) : 5000;   // (the env: a suite's seam) — never past the built 5 s (r11870 C3: a larger inherited value would let the hub's hard signal reach this wrapper before its own reaches the CLI)
const askedOf = new WeakMap();   // a CLI process → the conversation id it was STARTED with (--conversation): its init must name it to be «confirmed»
/** Resolves when a user line may be written to agy (see AUTH_GATE): agy spoke, or the grace passed with no sign-in request. */
function authGate() {
  return new Promise((resolve) => {
    const tick = () => {
      if (authFailed || !child) return resolve(false);
      if (childSpokeAt || Date.now() - childStartedAt >= AUTH_GRACE_MS) return resolve(true);
      setTimeout(tick, 50);
    };
    tick();
  });
}
let markReady = null, markReadyFailed = null, markReadyDone = false;
const readyPromise = new Promise((res, rej) => { markReady = res; markReadyFailed = rej; });
readyPromise.catch(() => { });

/** A STRICTER MODE THAT A PERSON PRESSED HERE HOLDS OVER THE INSTANCE'S OWN ARGUMENTS (row B-4492, 主开发 r16957 (a)): agy is started anew at a press, with them behind the mode → { words, left }: the arguments of its next
 *  start, and the ones that named another mode and stay out of it ('' = none). Only stricter, only what is the instance's (`own`): one typed for this conversation stands */
const modeRule = (() => { const said = process.env.AGY_WEBUI_MODE_RULE; delete process.env.AGY_WEBUI_MODE_RULE; try { const r = JSON.parse(said || 'null'); return MA && r && r.row && Array.isArray(r.own) ? r : null; } catch { return null; } })();   // (read once, for this wrapper alone: agy and what it runs are handed none of it)
let handMode = '';
/** …for a pick of a hand as a message was sent (`hand`), else for the one that stands; `by`: that pick, where they gave way to it */
const argsBy = (hand) => { for (const by of [hand, handMode === state.mode ? handMode : '']) { const r = modeRule && by && MA.givesWay({ row: modeRule.row, order: modeRule.order, words: extraArgs, own: modeRule.own, hand: by }); if (r) return { ...r, by }; } return { words: extraArgs, left: '' }; };
const argsNow = () => argsBy('');

function childArgs(run) {   // `run`: what this process is started with (needOf)
  // --print-timeout 0 = "wait until the turn completes" (the 1.4.3 binary's default; its docs page still says 5 m) —
  // pinned, so a default that flips back can never cut a long turn short (our own turn bounds are the ceiling)
  const a = ['--input-format', 'stream-json', '--output-format', 'stream-json', '--print-timeout', '0'];
  if (run.model) a.push('--model', run.model);
  if (run.effort) a.push('--effort', run.effort);
  if (run.mode === 'bypassPermissions' || run.once) a.push('--dangerously-skip-permissions');
  else if (run.mode) a.push('--mode', run.mode);
  if (meta.sessionId) a.push('--conversation', meta.sessionId);
  return a.concat(run.words);
}

function startChild() {
  runs = needOf(promptQueue[0]?.opts);   // B-b79a: for the first message that waits, else for what stands
  const args = childArgs(runs);
  try { child = spawn(cmd, args, { cwd: baseCwd, env: { ...process.env, VIBESPACE_AGY_ASK: askDoor }, stdio: ['pipe', 'pipe', 'pipe'] }); }
  catch (err) { notice('error', `Could not start Antigravity (${cmd}): ${err.message}`, 'spawn-failed'); finalizeExit(1); return; }
  const mine = child;
  allApprovedOf.set(child, args.includes('--dangerously-skip-permissions'));   // r11401: a late line of THIS process is judged by it
  modesSentOf.set(child, modesIn(args));
  askedOf.set(child, meta.sessionId || null);   // r11718 U1: the id this CLI was asked to open
  delete meta.confirmed;   // r11724 (a): a confirmed fact is THIS CLI's alone — every new start drops the last one's word until its own init comes
  meta.childPid = child.pid;
  { const b = birthOf(child.pid); meta.childStart = b ? b.start : ''; meta.childBoot = b ? b.boot : ''; if (b && b.unread) meta.childBirth = 'unread'; else delete meta.childBirth; }   // its child's birth, with the pid
  scheduleMeta();
  log(`spawned ${cmd} ${args.join(' ')} pid=${child.pid}`);
  childSpokeAt = 0; childStartedAt = Date.now();
  let outBuf = Buffer.alloc(0), errBuf = '';
  child.stdout.on('data', (chunk) => {
    outBuf = outBuf.length ? Buffer.concat([outBuf, chunk]) : chunk;
    let i;
    while ((i = outBuf.indexOf(10)) !== -1) { const line = outBuf.subarray(0, i).toString('utf8').trim(); outBuf = outBuf.subarray(i + 1); if (line) { if (!childSpokeAt) childSpokeAt = Date.now(); handleEvent(line, mine); } }
  });
  // B-882d (主开发 r7701 (5)): the turn's RESULT is on STDOUT — the end is judged only after BOTH streams ended (the exit can come before
  // either is read out on a held loop); agy's LAST stdout line may carry no newline: the pipe's end hands it on, as stderr's does
  let outEnded = false;
  child.stdout.on('end', () => { outEnded = true; const rest = outBuf.toString('utf8').trim(); outBuf = Buffer.alloc(0); if (rest) { if (!childSpokeAt) childSpokeAt = Date.now(); handleEvent(rest, mine); } toolsOver(mine); endOfOutput(mine); });
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => {
    errBuf += chunk;
    let i;
    while ((i = errBuf.indexOf('\n')) !== -1) { const line = errBuf.slice(0, i).replace(/\r/g, ''); errBuf = errBuf.slice(i + 1); if (line.trim()) handleStderr(line, mine); }
  });
  // B-bba6: agy's LAST stderr words may carry no newline (an error, a sign-in or a soft-deny line written as it ends) — the
  // pipe's end says what is left, so no line stays only in the buffer
  let errEnded = false;
  const flushErr = () => { const rest = errBuf.replace(/\r/g, ''); errBuf = ''; if (rest.trim()) handleStderr(rest, mine, { ending: true }); };
  child.stderr.on('end', () => { errEnded = true; log('agy stderr ended'); flushErr(); });
  child.stdin.on('error', (err) => log(`agy stdin: ${(err && (err.code || err.message)) || err}`));   // a write that meets a process already gone (EPIPE) is its exit's to say, never a crash
  child.on('error', (err) => { notice('error', `Antigravity process error: ${err.message}`, 'child-error'); });
  setImmediate(drainPromptQueue); // what queued behind a restart runs on the new process
  if ([...subs.values()].some((x) => !x.done)) armSubTail(); // a sub still working when agy restarted
  // A process that ended BY ITSELF (never a restart's): its turn, its subs, its words, then this wrapper ends
  const childExited = (code, signal) => {
    subsAtExit();
    const cur = activePrompt;
    // B-882d: the last turn that ENDED ended in agy's own ERROR (turnErrorEnd), and agy then ended BY ITSELF with an exit code of its own
    // (not 0, not 2 — which has words of its own — and no signal: an outside kill is no vendor's answer) before a turn after it heard
    // anything (none open, or the next one — a line queued during the error turn — open with nothing read back yet). Judged BEFORE that
    // open turn is ended below. The fact (the meta the hub's teardown reads) and a notice the page words itself; nothing restarts it here
    const afterError = !!turnErrorEnd && (!cur || !cur.heard) && !shuttingDown && !authFailed && !signal && code != null && code !== 0 && code !== 2;
    const said = afterError ? String(turnErrorEnd.error || 'an error').slice(0, 300) : null;
    if (cur) endPrompt(cur, 'error', { message: `Antigravity exited (${signal || code})`, says: { code: 'agy-exited', exit: String(signal || code) } }, cur.opts || {});
    sayWaitingAtExit(cur, `Antigravity exited (${signal || code}) before it was delivered`);   // every prompt still in its wait (r10015)
    if (afterError) {
      meta.endedAfterError = { error: said, code, at: Date.now() };
      notice('error', `Antigravity stopped after the vendor's error («${said}»). Resume it to continue.`, 'agent-exited-after-error', { afterError: { error: said, code } });
    } else if (!shuttingDown && !authFailed) {
      if (code === 2) notice('error', 'Antigravity ended this session (exit 2): its stream refused a message it does not take in a running session (a slash command or a control message). Resume the conversation to continue.', 'agent-exited', { says: { code: 'agy-refused-a-line' } });
      else if (!markReadyDone || code) notice('error', `Antigravity exited (${signal ? 'signal ' + signal : 'exit code ' + code}) — see agy-wrapper.log. Resume the conversation to continue.`, 'agent-exited', signal ? {} : { says: { code: 'agy-ended', exit: String(code) } });
    }
    finalizeExit(authFailed ? 1 : (ownSignal ? 0 : (code ?? 0)), shuttingDown ? null : { code, signal });   // r11724: on this wrapper's OWN signal road its exit code stays nought (the CLI's own end is in cliEnd)   // 主开发 r9208 (1): an end AFTER this wrapper's own signal (the handler below closed agy's input) is no end by itself — no pair (finalizeExit records the signal)
  };
  child.on('exit', (code, signal) => {
    cancelAsks('the agent ended'); for (const c of askConns) c.destroy();   // (a hook of its own that stands on behind it would ask for nobody)
    // r11718 U1: the CLI's OWN exit and its moment, kept on EVERY end (its own, a restart's, this wrapper's signal)
    meta.cliEnd = { pid: mine.pid, code: Number.isInteger(code) ? code : null, signal: signal || null, at: Date.now() }; scheduleMeta();
    if (mine !== child) return; // an old child after a restart
    child = null;
    if (restarting) return;   // the restart path starts the next one
    // B-bba6: from here this wrapper ENDS with its process — nothing starts another (a switch pending at a crash used to spawn
    // one just before the exit); 'exit' can come BEFORE the stderr pipe's end — the last words are read first (a sign-in
    // line decides the exit's own words), at most ERR_TAIL_MS
    childEnding = mine;
    if (errEnded && outEnded) { childExited(code, signal); return; }
    log(`agy exited (${signal || code}) — its last ${!outEnded ? (!errEnded ? 'stdout and stderr' : 'stdout') : 'stderr'} words are read first (at most ${ERR_TAIL_MS} ms)`);
    let once = false, t = null;
    const go = () => { if (once) return; once = true; clearTimeout(t); flushErr(); childExited(code, signal); };
    const both = () => { if (errEnded && outEnded) go(); };
    t = setTimeout(go, ERR_TAIL_MS);
    mine.stderr.once('end', both);
    mine.stdout.once('end', both);
  });
}

/** Restart agy on the same conversation (a model / effort / mode switch, or Stop): the new process is started for what waits first (startChild). `now`: a person's
 *  Stop (law 6, 主开发 r5494) — the old process's stdin is CLOSED at once: end() reaches the kernel only at the loop's next
 *  turn, so a disk call held after it (this wrapper's log append is synchronous) would hold the EOF too. */
function restartChild(why, now = false, { kill = null } = {}) {
  if (restarting) return;   // the restart in flight reads what is needed when it starts the next process
  if (!child) { if (!childEnding) startChild(); return; }   // B-bba6: a process still saying its last words ends this wrapper
  restarting = true;
  const old = child;
  endBubbles('restart', old);   // B-f3d9 W3: every bubble the old process left open ends at its restart (Stop, Steer, a switch)
  if (!turnOpenOn.has(old)) lateErrorOf.set(old, servedModel());   // B-bba6: replaced after its own turn ended — its late error is said once, under ITS model
  if (!turnOpenOn.has(old)) lateSkipOf.set(old, { said: new Set(), allApproved: !!allApprovedOf.get(old), turn: lastTurn });   // r11401: …and its late SKIP, once a line
  old.once('exit', () => { restarting = false; toolsOver(old); subsOfBefore(); if (!shuttingDown) startChild(); });
  // B-60a0 U2: A JUMP's «kill» — THE ONE KILL ROAD (src/jump-kill.js): what the CLI started listed first, the CLI ended by this handle with
  // no grace, the listed ones by identity; never a group, never a bare number. No stdin close, no TERM first: the last resort waits for nothing
  if (kill) {
    kill.result = JK.killWithDescendants(old, { PI, log });
    try { old.stdin.destroy(); } catch { }
    const k = kill.result;
    log(`restart (${why}) on conversation ${meta.sessionId || '(new)'} — the CLI ended by its handle (${k.killed ? 'signalled' : 'had already ended'}); ${k.noList ? 'no process list on this machine: only the CLI process' : `${k.listed} it started listed, ${k.ended} ended by identity, ${k.stale} no longer theirs, ${k.unknown || 0} not judged (identity unreadable, not signalled), ${k.refused} not ours${k.cut ? ', the list read only in part' : ''}`}`);
    return;
  }
  try { if (now) old.stdin.destroy(); else old.stdin.end(); } catch { }
  setTimeout(() => { try { old.kill('SIGTERM'); } catch { } }, 300).unref();
  setTimeout(() => { try { old.kill('SIGKILL'); } catch { } }, 5000).unref();
  log(`restart (${why}) on conversation ${meta.sessionId || '(new)'}`);
}

// ── SUBAGENT CARDS (lane agy-subagent-cards, 2026-10-21 — the owner: «使用子代理的时候怎么没有子代理卡片查看细节») ──
// agy's invoke_subagent runs ASYNC (MEASURED on the owner's store, 2026-10-21): the tool's own output is only «Created
// the following subagent: {conversationId …}»; the sub works in its OWN conversation (its own db + brain dir under THIS
// HOME root), answers its parent with send_message minutes later, and its state stays SUBAGENT_STATE_ALIVE after it.
// The stream says only tool_info + one subagent_info — so THIS process, on the machine that holds the store, reads it
// (src/agy-store.js parses; every read goes through src/agy-store-fs.js — agy-store's verdict, then no link past the
// store root — so it can never open the login file, nor anything a link planted in the store points at):
//   · the invoke_subagent row becomes THE CARD — a `subagent` record {toolCallId, subId, role, typeName, task, state,
//     spawnStep, status, startedAt, endedAt, elapsedMs, result, steps, files}, re-sent whenever it changes;
//   · the sub's own steps ride `sub` records {subId, toolCallId, rec: <an ACP record>} — its virtual session
//     sub-<subId>, drawn by the ACP normalizer (src/server/stdout/acp-events.js routes them);
//   · THE TAIL runs every 2 s ONLY while a spawn looks for its sub (≤ 60 s) or a sub works — never otherwise; a sub
//     whose last step is a final planner response (it answered), or that left ALIVE, ends its card. A parent
//     send_message to a known sub wakes it again.
// The link from the row to the sub: the stream's own output / subagent_info when they name it, else the store — the
// parent's TASK in the sub's messages names the parent's spawning step (unique per sub; spawnStepIndex is not).
// An agy whose store shows no subagent (an older build, another HOME) ⇒ no card and no error: the row stays a row.
// B-2063 (主开发 r9720 / r9724 — the owner: «gemini启动的这些subagent能点进去看细节吗»): agy 1.5.25 sends a start as ONE step of
// step_type «subagent» that names invoke_subagent (subagent_info at ACTIVE: type_name, role, initial_prompt; at DONE also the
// sub's conversation_id, log_uri, workspace_uris) and NO «tool» step (scripts/fixtures/antigravity-stream-1.5.25-subagents.ndjson,
// one measured turn). That step IS the spawn row, as the tool step is in the older shape: one row a start, opened at its first
// update, closed at DONE, its sub linked by the id the stream names (kept on the spawn, so a later tick adopts it when the store's
// row lands late), else by the store as before. A step naming SEVERAL subagents is not measured: one row a step, its first named
// id. THE LINE «Antigravity started …» is said ONCE a start and only where no card can be made: a subagent step that names no
// invoke_subagent (at its first update), or a 1.5.25 start whose look ended with no sub linked (marked `once`: the hub's history
// folds only the release's doubled line — src/agy-backfill.js).
const AS = require(path.join(__dirname, '..', '..', 'src', 'agy-store.js'));
const FRAME_ID = require(path.join(__dirname, '..', '..', 'src', 'agy-frame-id.js'));   // W2 (r10251): a peer's / notification's frame id — its prefix, one constant
let frameSeq = 0;
const SUB_TAIL_MS = Math.max(200, Number(process.env.AGY_WEBUI_SUB_TAIL_MS) || 2000);
const SPAWN_LOOK_MS = Math.max(1000, Number(process.env.AGY_WEBUI_SUB_LOOK_MS) || 60000);
// B-0f7b: how long the tail keeps reading a sub that is over (idle / no longer alive) for its ANSWER — the parent's message
// store may get it after the tick that first saw the sub over (the order a real agy writes them is not measured)
const SUB_ANSWER_WAIT_MS = Math.max(200, Number(process.env.AGY_WEBUI_SUB_ANSWER_WAIT_MS) || 30000);
const SUB_MAX = 4000;          // a timeline text's clip in the journal (the full text stays in the store)
const subs = new Map();        // subId → {toolCallId, row, task, prompt, answer, startedAt, offset, lastIdx, st, steps, last, files, done, card}
const spawns = new Map();      // the invoke_subagent row's toolCallId → {step, at, subId, info?, named?, said?, lineSaid?, prompt?}
/** B-2063: the line of a start no card carries — the subagents a subagent_info names, by type and role (the release's words). */
// r9901 (3): a start whose step names NO subagent (no subagent_info: not measured) still gets its line where no card can be made
const startedLine = (started) => !started.length ? 'Antigravity started a subagent (the stream gave no name)' : `Antigravity started ${started.length} subagent${started.length === 1 ? '' : 's'}: ${started.map((x) => `${(x && x.type_name) || 'agent'}${x && x.role ? ' (' + x.role + ')' : ''}`).join(', ').slice(0, 400)}`;
// B-2063 (r9724 (6)): THE STEP TYPES the handler draws nothing for, MEASURED (1.5.25, the fixture above): user_input (the person's
// own line echoed, no text), system_message (a sub's completion reaching the parent: the card says it), error_message (it carried
// no text) — silent. Any OTHER type the handler does not name is said ONCE a process in this log (its type, its step), never on the page
// B-f3d9 W3 (主开发 r9903 / r13999): THE CHECKPOINT IS SILENT BY NAME — a CLI bookkeeping step, NEVER MEASURED in a stream: its only
// sources are this file's header (:13-14, the headless docs' list) and the store's own step types (src/agy-store.js «23 CHECKPOINT»,
// whose transcript draws none). Nothing in the tree records 1.4.3's types as a closed set (scripts/fixtures/antigravity-cli-1.4.3.json
// samples three types from three conversations, no whole turn)
const SILENT_STEPS = new Set(['user_input', 'system_message', 'error_message', 'checkpoint']);
const unseenSteps = new Set();
// B-f3d9 W3 (r9903: «an unknown type is ONE record a type a process, WITH A COUNT, never a record a step» — the journal is bounded
// (MAX_BUFFER) and a flood would push the written records out): each agy process's steps of a type this table does not name are
// COUNTED here, and ONE `step_unknown` record a type is written when that process's OUTPUT is read to its end (endOfOutput, r14040 A1) or at this wrapper's
// end) — {stepType, count, firstStep, pid}; the page draws none (journal-only). The log line at the first sight stays (once a wrapper)
const unknownOf = new Map();   // an agy process → Map(step type → {count, firstStep})
function countUnknownStep(from, s) {
  const type = clip(String(s.step_type), 60);
  if (!unknownOf.has(from)) unknownOf.set(from, new Map());
  const m = unknownOf.get(from);
  const row = m.get(type);
  if (row) row.count++;
  else m.set(type, { count: 1, firstStep: Number.isInteger(s.step_index) ? s.step_index : null });
}
/** The process's ONE record a type (W3) — `of` one process, or every one still counted (this wrapper's own end). */
function sayUnknownSteps(of = undefined) {
  for (const [proc, m] of [...unknownOf]) {
    if (of !== undefined && proc !== of) continue;
    unknownOf.delete(proc);
    for (const [stepType, r] of m) record('step_unknown', { sessionId: meta.sessionId, stepType, count: r.count, firstStep: r.firstStep, pid: proc && proc.pid ? proc.pid : null });
  }
}
// B-f3d9 W3 (r9903: «the reply text: its end said only for a bubble that was opened, after the done step's own last chunk; every open
// bubble is ended at a stop or a restart»): each agy step's text is its OWN bubble (messageId `${conversation}:${step}`), and the page
// closed a text stream only at a tool, a kind switch or the turn's end — so a reply that ended before a wait (the measured turn: step 4's
// text, then the subagents' wait until step 5's system message) stood in its streaming frame (its pictures not drawn) for the whole
// wait, and a stretch agy runs by itself (no prompt_end) kept it so until the person's next line. ONE `message_end` {messageId, how} a
// bubble that DREW TEXT: after its DONE (or ERROR) step's own last chunk ('done' / 'error'); at a restart (Stop, Steer, a switch:
// 'restart'), once its process's output is read to its end ('exit', endOfOutput) and at a turn's end ('turn-end') for one still open. A step with no text (the capture's
// lone DONE steps 1 and 8) opened none and ends none. The page closes THAT bubble alone (src/acp-message-manager.js _processMessageEnd)
// A BUBBLE BELONGS TO THE PROCESS THAT OPENED IT (round 324 A2, 主开发 r14040): its owner is kept as FIRST SET — a late chunk of a
// replaced process never takes over the entry a newer process opened under the same id (whether agy reuses a step number after
// a restart is NOT MEASURED), so the old process's end never ends the newer one's bubble
const openBubbles = new Map();   // messageId → the agy process whose text opened it
function endBubbles(how, of = undefined) {
  for (const [messageId, proc] of [...openBubbles]) {
    if (of !== undefined && proc !== of) continue;
    openBubbles.delete(messageId);
    record('message_end', { sessionId: meta.sessionId, messageId, how });
  }
}
/** THE PROCESS's END, ONCE ITS OUTPUT IS READ TO ITS END (round 324 A1, 主开发 r14040): its open bubbles end ('exit') and its unknown
 *  types are said — at its stdout's OWN END, never at its exit event: an exit can come before the pipe is read out (the exit handler
 *  waits for the pipe's end itself), and the lines read after it re-opened the bubble (the page drew the reply's tail as a SECOND
 *  bubble, a second end followed) and gave an unknown type a second record with its count split. Called by each process's stdout
 *  'end', after its last line is handled; a pipe that never ends (a grandchild holding it) is ended by this wrapper's own end */
function endOfOutput(proc) { endBubbles('exit', proc); sayUnknownSteps(proc); }
let subTimer = null;
/** THE ONE GATE every store read passes (the token law): src/agy-store-fs.js — agy-store's verdict on the RELATIVE path,
 *  then no link anywhere past the store root and O_NOFOLLOW (the hub's reader of a sub that already ran opens files
 *  through the same gate). The store = this agy's HOME (the account's root). */
let storeGate = null;
const store = () => storeGate || (storeGate = require(path.join(__dirname, '..', '..', 'src', 'agy-store-fs.js')).storeReader(process.env.HOME || require('os').homedir(), { log }));
const storeRead = (rel) => store().read(rel);
const storeRows = (rel, of) => store().rows(rel, of);
/** The complete lines appended to a store file since `offset` (≤ 512 KB a tick): {lines, next} | null (no such file). */
const storeLines = (rel, offset) => store().lines(rel, offset);
let sqliteMod;
/** The db's step rows after `afterIdx` (read-only, at the path the gate answers) — the timeline when this agy writes no
 *  transcript. */
function storeDbRows(rel, afterIdx) {
  const abs = store().path(rel, 'db');
  if (!abs) return [];
  if (sqliteMod === undefined) {
    const emit = process.emitWarning; // node:sqlite announces itself as experimental once — noise in this log
    process.emitWarning = function (w, ...rest) { if (/SQLite is an experimental feature/.test(String((w && w.message) || w))) return; return emit.call(this, w, ...rest); };
    try { sqliteMod = require('node:sqlite'); } catch { sqliteMod = null; } finally { process.emitWarning = emit; }
  }
  if (!sqliteMod) return [];
  let db = null;
  try { db = new sqliteMod.DatabaseSync(abs, { readOnly: true }); return db.prepare('SELECT idx, step_type, status, metadata, render_info, step_payload FROM steps WHERE idx > ? ORDER BY idx LIMIT 200').all(afterIdx); }
  catch (e) { log(`store db unreadable (${rel}): ${e.message}`); return []; }
  finally { try { db?.close(); } catch { } }
}
function emitCard(sub, now = Date.now()) {
  const card = AS.cardOf({ toolCallId: sub.toolCallId, row: sub.row, task: sub.task, prompt: sub.prompt, answer: sub.answer, lastStep: sub.last, startedAt: sub.startedAt, steps: sub.steps, files: sub.files, now, ended: sub.ended });
  const key = JSON.stringify({ ...card, steps: null, elapsedMs: null, endedAt: null }); // a step alone never re-sends the card (its task / answer are the journal's largest texts)
  if (key === sub.cardKey) return card;
  sub.cardKey = key; sub.card = card;
  record('subagent', { ...card, home: process.env.HOME || null }); // home = the store's account root (the hub's helper door reads the sub's transcript there)
  return card;
}
function addStep(sub, step) {
  if (!step || step.idx <= sub.lastIdx) return;
  sub.lastIdx = step.idx; sub.steps++; sub.last = step; sub.before = false;
  for (const p of AS.writesOf(step)) if (!sub.files.includes(p)) sub.files.push(p);
  const parentName = sub.task && /^Message from (.{1,60})$/.exec(sub.task.title || '') ? /^Message from (.{1,60})$/.exec(sub.task.title)[1] : null;
  for (const rec of AS.stepRecords(step, sub.st, { subId: sub.row.id, parentId: meta.sessionId, parentName, max: SUB_MAX })) record('sub', { subId: sub.row.id, toolCallId: sub.toolCallId, rec });
}
function adoptSub(toolCallId, subId) {
  const parent = meta.sessionId;
  if (!AS.isId(parent) || !AS.isId(subId) || subs.has(subId)) return false;
  const row = AS.subagentRowOf(safeJsonParse(storeRead(`${AS.storePaths(parent).subagents}/${subId}.json`)));
  if (!row) return false;   // not (yet) this conversation's subagent — looked for again next tick
  const sp = spawns.get(toolCallId);
  const task = AS.taskOf(storeRows(AS.storePaths(subId).messages, AS.messageRowOf), { parentId: parent, subId });
  if (sp) sp.subId = subId;
  // r9901 (4): the prompt the stream named at the start rides the sub — its card's task when the store holds none (1.5.25 keeps no messages)
  const sub = { toolCallId, row, task, prompt: (sp && sp.prompt) || '', answer: null, startedAt: (task && task.at) || (sp && sp.at) || Date.now(), offset: 0, lastIdx: -1, st: { pending: [] }, steps: 0, last: null, files: [], done: false, ended: false, cardKey: null, card: null };
  subs.set(subId, sub);
  log(`subagent ${subId} ← ${toolCallId} (${row.typeName || '?'})`);
  emitCard(sub);
  return true;
}
/** Each unlinked spawn looks for its sub in the store: the sub whose TASK names this row's step. */
function linkSpawns() {
  const parent = meta.sessionId;
  const open = [...spawns.entries()].filter(([, s]) => !s.subId && Date.now() - s.at < SPAWN_LOOK_MS);
  if (!open.length || !AS.isId(parent)) return;
  // lane agy-card-details gap 4: link by the SUB's ID — the spawn's own step output names it («Created the following
  // subagent: {id}», AS.subIdForStep over the parent transcript). The stream sends NO tool_call_update for an
  // invoke_subagent row (measured on the owner's journal), so this, not the step number, is the sure link, and the
  // stream-vs-transcript index drift cannot break it; the step-match below stays as the fallback.
  for (const [key, s] of open) { if (!s.subId && s.named && !subs.has(s.named)) adoptSub(key, s.named); }   // B-2063: the id the stream itself named, its store row landed late
  for (const [key, s] of open) { if (s.subId) continue; const id = AS.subIdForStep(store(), parent, s.step); if (id && !subs.has(id)) adoptSub(key, id); }
  for (const row of storeRows(AS.storePaths(parent).subagents, AS.subagentRowOf)) {
    if (subs.has(row.id)) continue;
    const task = AS.taskOf(storeRows(AS.storePaths(row.id).messages, AS.messageRowOf), { parentId: parent, subId: row.id });
    const hit = task && open.find(([, s]) => !s.subId && s.step === task.step);
    if (hit) adoptSub(hit[0], row.id);
  }
}
function tailSub(sub, parentMessages = null) {   // parentMessages: the tick's ONE read of the parent's message store (B-0f7b)
  const p = AS.storePaths(sub.row.id);
  const t = storeLines(p.transcript, sub.offset);
  if (t) { sub.offset = t.next; for (const line of t.lines) addStep(sub, AS.transcriptStepOf(line)); }
  else for (const r of storeDbRows(p.db, sub.lastIdx)) addStep(sub, AS.dbStepOf(r));
  const row = AS.subagentRowOf(safeJsonParse(storeRead(`${AS.storePaths(meta.sessionId).subagents}/${sub.row.id}.json`)));
  if (row) sub.row = row;
  const over = !sub.row.alive || AS.subPhaseOf(sub.last) === 'idle';
  if (!over) sub.overAt = 0;
  if (over) {
    const answers = AS.answersOf(parentMessages ? parentMessages() : storeRows(AS.storePaths(meta.sessionId).messages, AS.messageRowOf), { parentId: meta.sessionId, subId: sub.row.id })
      .filter((a) => !sub.wokeAt || !(a && a.at) || a.at > sub.wokeAt);   // B-0f7b: a sub the parent woke again answers anew — never its last round's words
    if (answers.length) sub.answer = answers[answers.length - 1];
    const stopped = !sub.row.alive && /KILL|CANCEL|STOP|ABORT|FAIL|ERROR/i.test(String(sub.row.state || ''));
    if (stopped) closeOpen(sub); // lane agy-card-details gap 5: an ended sub never leaves a tool card «运行中»
    // B-0f7b: an ended sub with NO answer read yet keeps its tail — the answer may land after this tick — until it is read
    // or SUB_ANSWER_WAIT_MS passes (a sub that was stopped writes none: it is done at once)
    if (!sub.overAt) sub.overAt = Date.now();
    if (!sub.answer && !stopped && Date.now() - sub.overAt < SUB_ANSWER_WAIT_MS) { emitCard(sub); return; }
    sub.done = true;
  }
  emitCard(sub);
}
function subTick() {
  try {
    linkSpawns();
    // B-0f7b: the parent's message store read at most ONCE a tick, for every sub that asks it (a waiting sub asks each tick)
    let msgs = null; const parentMessages = () => msgs || (msgs = storeRows(AS.storePaths(meta.sessionId).messages, AS.messageRowOf));
    for (const sub of subs.values()) if (!sub.done) tailSub(sub, parentMessages);
  } catch (e) { log(`subagent tail: ${e.message}`); }
  // B-2063 (r9724 (3)): a 1.5.25 start whose look ENDED with no sub linked carries no card: its line, ONCE (the «tool» shape: as before)
  for (const sp of spawns.values()) if (sp.said && !sp.subId && !sp.lineSaid && Date.now() - sp.at >= SPAWN_LOOK_MS) { sp.lineSaid = true; notice('info', sp.said, 'subagents', { once: true }); }
  const looking = [...spawns.values()].some((s) => (!s.subId && Date.now() - s.at < SPAWN_LOOK_MS) || (s.said && !s.subId && !s.lineSaid));   // B-2063: a line still owed keeps the tick
  if (!looking && ![...subs.values()].some((s) => !s.done)) stopSubTail();
  noteSubsOpen();
  sayWaitIfChanged();   // B-f3d9 W4: a sub's end, or a look that ran out — the wait's facts moved
  jumpCheck('sub');   // B-60a0 U2: a waiting gap acts once the running turn's last sub card has ended (its end is read only from the store)
}
/** r11718 U2 (L1): THE SUB-AGENTS' FACT the move's «no turn» reading reads off the side file — how many of this conversation's
 *  sub-agents the tail still follows (a spawn still looked for, a sub not done); 0 when none. Written at boot (a reader then knows
 *  this wrapper states it: a side file without it is «not proven») and whenever the count changes. */
function noteSubsOpen() {
  const n = [...spawns.values()].filter((s) => !s.subId && Date.now() - s.at < SPAWN_LOOK_MS).length + [...subs.values()].filter((s) => !s.done).length;
  if (meta.subsOpen !== n) { meta.subsOpen = n; scheduleMeta(); }
  // row B-5418: …and how many WORK (not one that is over and whose answer is waited for, nor a start that is looked for yet): said whole each time it is another, and kept for a hub that starts anew
  const on = [...subs.values()].filter((s) => !s.done && !s.overAt && !s.before).length; if (meta.helpersOn !== on) { meta.helpersOn = on; scheduleMeta(); record('helpers', { on }); }
}
/** …and a helper works in the process that started it: of one that was ended nothing says that they work on, until a step of theirs comes behind it (addStep). What it was about to do ended with that process, which may have written on for some seconds after the Stop:
 *  read once more, and a tool with no result by then is closed (it would turn for ever) */
function subsOfBefore() { for (const sub of subs.values()) if (!sub.done) { try { tailSub(sub); } catch { } closeOpen(sub); sub.before = true; } noteSubsOpen(); }
const closeOpen = (sub) => { for (const rec of AS.closePendingRecords(sub.st)) record('sub', { subId: sub.row.id, toolCallId: sub.toolCallId, rec }); };
function armSubTail() {
  if (subTimer || !child) return;
  subTimer = setInterval(subTick, SUB_TAIL_MS);
  log(`subagent tail on (every ${SUB_TAIL_MS} ms)`);
  setImmediate(subTick);
}
function stopSubTail() { if (subTimer) { clearInterval(subTimer); subTimer = null; log('subagent tail off'); } }
/** agy ended (not a restart): one last read; a sub still working is said as stopped with its conversation's process. */
function subsAtExit() {
  stopSubTail();
  // B-2063 (r9901 (2)): a start still owing its line is LINKED first, one last time — the id its DONE named (its store row may have landed
  // after the last tick), else the transcript's own GENERIC step — and its line below is said only when that made no card
  try { for (const [key, sp] of spawns) if (sp.said && !sp.subId && !sp.lineSaid) { const id = (sp.named && !subs.has(sp.named) && sp.named) || AS.subIdForStep(store(), meta.sessionId, sp.step); if (id && !subs.has(id)) adoptSub(key, id); } } catch (e) { log(`subagent link at exit: ${e.message}`); }
  // B-2063: a 1.5.25 start agy left with no sub linked carries no card — its line, once, before the process is gone
  for (const sp of spawns.values()) if (sp.said && !sp.subId && !sp.lineSaid) { sp.lineSaid = true; notice('info', sp.said, 'subagents', { once: true }); }
  if (!subs.size) return;
  try { for (const sub of subs.values()) if (!sub.done) tailSub(sub); } catch { }
  // B-0f7b: a sub already ENDED and only waiting for its answer is completed, as it was — never re-stamped stopped with agy
  for (const sub of subs.values()) if (!sub.done && sub.overAt) { sub.done = true; emitCard(sub); }
  for (const sub of subs.values()) if (!sub.done) { closeOpen(sub); sub.done = true; sub.ended = true; sub.row = { ...sub.row, alive: false, state: 'SUBAGENT_STATE_STOPPED_WITH_PARENT' }; emitCard(sub); }
}
/** The stream's invoke_subagent row: remember it, link it now when the stream names the sub, else let the tail look. */
function noteSpawn(key, step, ti) {
  if (!spawns.has(key)) spawns.set(key, { step: Number(step), at: Date.now(), subId: null, turn: activePrompt && activePrompt.dispatched ? activePrompt.id : null });   // B-60a0 U2: the turn it was started in
  const named = AS.createdSubagentOf(typeof ti?.output === 'string' ? ti.output : '');
  if (named) adoptSub(key, named);
  armSubTail();
  noteSubsOpen();
  sayWaitIfChanged();   // B-f3d9 W4: a start — the wait's facts moved
}
/** A parent send_message to a sub it started wakes that sub's card and tail again. */
function noteSendTo(recipient) {
  const sub = subs.get(String(recipient || ''));
  if (!sub || !sub.done || sub.ended) return;
  sub.done = false; sub.answer = null; sub.last = null;
  sub.overAt = 0; sub.wokeAt = Date.now();   // B-0f7b: a new round waits for a NEW answer (its own end, its own bound)
  emitCard(sub);
  armSubTail();
  noteSubsOpen();
}

// ── agy → journal ──
const toolSeen = new Map(); // step key → recorded tool_call
const lateTools = new Map();   // a tool that a process began after it was asked to stop, and that has no result yet → that process
/** …ends with that process: the turn's other tools ended at the Stop, before this one came, and nobody writes its result any more (its card turned for good). Asked behind the process's last words and as it is gone, whichever comes first: a command it left
 *  behind may hold the pipe, and a line may lie in the pipe still. A result that comes after all is written as any. Not a start of a helper that has its card: that one says how it stands */
function toolsOver(old) {
  for (const [key, from] of [...lateTools]) { if (from !== old) continue; lateTools.delete(key); if ((spawns.get(key) || {}).subId) continue; record('update', { sessionId: meta.sessionId, update: { sessionUpdate: 'tool_call_update', toolCallId: key, status: 'failed', endedWhy: 'task-stopped' } }); }
}
const kindOfTool = AS.kindOfTool; // THE ONE tool → ACP kind mapping (src/agy-store.js): a sub's timeline draws the same kinds
function adoptConversation(id, how) {
  if (!id || typeof id !== 'string') return;
  if (meta.sessionId === id && sessionRecorded) return;
  meta.sessionId = id; sessionRecorded = true; scheduleMeta();
  if (modeWarnMarkOwed) { modeWarnMarkOwed = false; keepModeWarnMark(id); }   // r6378 (d): the warning said before the id was known
  recordConversationMode();   // a NEW conversation's mode (or a resumed one's) is its own from here — the Resume reads it
  record('session', { sessionId: id, cwd: baseCwd, how, sessionName: sessionName || null, agentInfo: meta.acp.agentInfo, capabilities: meta.acp.capabilities, protocolVersion: null, authMethods: [], ...configSnapshot() });
}
/** A STOPPED CHILD (lane agy-harness-fixes-2, bug 5): Steer, Stop and every switch restart agy — the old process is asked
 *  to stop (stdin closed, SIGTERM after 300 ms) and says `result ERROR "interrupted"` / "context canceled" on its way
 *  out, while `restarting` holds or after the next process took over. A process that was asked to stop is never an
 *  error: its result neither raises «Antigravity: interrupted» nor ends the turn now running on the new process. */
const stoppedChild = (from) => !!from && from !== childEnding && (from !== child || restarting);
/** A LATE ERROR OF A REPLACED PROCESS (B-bba6): a process replaced AFTER its own turn ended (a switch made during the turn, a
 *  rule or the retry's return applied at its end) can still write that turn's AGY_ERROR line — stderr lags stdout — while
 *  the restart holds or after the next process took over. It is said ONCE, under the model THAT process served (kept here:
 *  a line read after the next one's init must not be filed under the new model).
 *  A process stopped in the MIDDLE of a turn (Stop, Steer: its turn is still open) says nothing, as above; nor does an
 *  interruption it reports on its way out. */
const turnOpenOn = new WeakSet();     // the processes a dispatched turn is still open on (no result read from them yet)
// B-882d (主开发 r7552): A PROCESS THAT ENDS BY ITSELF AFTER AN ERROR ENDED ITS TURN (the vendor said NOT_FOUND, then agy exited 3 a
// second later) says so — the turn's error text (agy's AGY_ERROR line of THIS turn, else the result's error) and the exit's code go
// in the meta (`endedAfterError`, read by the hub's teardown: a kept record of its own) and in a notice the page words itself
let lastAgyError = null;     // the AGY_ERROR text read during the turn now open (or the last one) — reset at each prompt's start
let turnErrorEnd = null;     // the last turn's end when it was an ERROR ({ error, at }); a turn that ends otherwise clears it
const lateErrorOf = new WeakMap();    // a replaced process → the model it served, while its one late error may still be said
// r11401 (THE LAW: A SKIP THAT NEEDED APPROVAL IS ALWAYS SAID, ONCE): a process replaced after its own turn ended can still write that
// turn's soft-deny line — stderr lags stdout, and a switch made during the turn restarts agy AT its end (endPrompt → restartChild).
// It is said ONCE a line, beside its late error: each has its own guard, so an error and a skip of one process are two true things
// and neither hides the other. It is judged by what THAT process was started with (a switch made since moves nothing) and by its
// own last turn. No card: its «retry» would re-ask a step of a turn the person may already have followed with another. A process
// STOPPED in the middle of its turn says nothing, as before: only one replaced after its own turn ended is marked (as for the error)
const lateSkipOf = new WeakMap();     // a replaced process → { said: its skip lines told, allApproved, turn } while its late skips may be said
const allApprovedOf = new WeakMap();  // a process → it was started with every tool approved (--dangerously-skip-permissions)
const agyErrorText = (line) => { const m = /^AGY_ERROR:\s*(\{.*\})\s*$/.exec(String(line).trim()); if (!m) return null; const j = safeJsonParse(m[1], {}); return String(j.short_error || j.message || m[1].slice(0, 300)); };
function lateError(line, from) {
  const skip = lateSkipOf.get(from);
  if (skip && !agyErrorText(line)) { lateSkip(line, skip); return; }   // r11401: a late SKIP is said too, under its own once-guard
  if (!lateErrorOf.has(from)) return;
  const said = agyErrorText(line);
  if (!said || /interrupt|cancel/i.test(said)) return;
  const served = lateErrorOf.get(from);
  lateErrorOf.delete(from);
  notice('error', `Antigravity: ${said}`, 'agy-error', served ? { servedModel: served } : {});
}
/** r11401: one late line of a process replaced after its own turn — a skip that needed approval is told, once a line, in the
 *  form the «as it ended» notice has, with the words true for it (it was restarted, it did not end by itself); never a card */
function lateSkip(line, skip) {
  if (!SOFT_DENY_RE.test(line)) return;
  const nothing = NO_OUTPUT_RE.test(line) ? noOutputSkippedNothing(skip) : null;   // judged by THAT process's start and its own last turn
  if (nothing) { log(`no late skip said: ${nothing}`); return; }
  const words = line.trim();
  if (skip.said.has(words)) return;   // once a line: the same line written twice is one skip
  skip.said.add(words);
  notice('error', `Antigravity skipped a step that needs approval in the turn before its restart: ${clip(words, 300)}`, 'soft-deny-late');
}
function handleEvent(line, from = null) {
  const ev = safeJsonParse(line);
  if (!ev || typeof ev !== 'object' || typeof ev.event !== 'string') { log(`agy stdout non-event: ${clip(line, 200)}`); return; }
  if (activePrompt && ev.event !== 'init' && !stoppedChild(from)) activePrompt.heard = true;   // B-882d: the open turn heard agy back
  if (ev.event === 'init') {
    const init = ev.init || {};
    const namedBefore = modeNamed(), recorded = sessionRecorded;
    // set on EVERY init, as the model below: an init that names no mode must not leave the previous process's as this one's
    meta.agy = { ...(meta.agy || {}), permissionMode: typeof init.permission_mode === 'string' && init.permission_mode ? init.permission_mode.slice(0, 80) : null };
    if (Array.isArray(init.tools)) meta.agy = { ...(meta.agy || {}), tools: init.tools.map(String).slice(0, 200) };
    // the slug agy NAMES (lane agy-status-bar-facts) — set on EVERY init (lane agy-wall-signal r4): a set-model to Default restarts
    // agy, and an init that names none must not leave the PREVIOUS process's model as this one's (the wall's servedModel)
    meta.agy = { ...(meta.agy || {}), model: typeof init.model === 'string' && init.model ? init.model.slice(0, 200) : null };
    scheduleMeta();   // the init's facts are WRITTEN by the init (ckpt61 hosted red): a restart's adoptConversation returns early (the same conversation) and the spawn's own write fires 200 ms after the spawn — an init later than that (a node start on a loaded runner) left the meta naming the OLD process's model
    adoptConversation(ev.conversation_id, resumeId && ev.conversation_id === resumeId ? 'load' : (resumeId ? 'new' : 'new'));
    // a new conversation's `session` record (just above) says the named mode; a resumed or restarted one's stands from before this init
    if (recorded && modeNamed() !== namedBefore) record('config', { ...configSnapshot(), source: 'init' });
    if (recorded && modeRuns() !== runsSaid) record('config', { ...configSnapshot(), source: 'mode-runs' });
    // r11718 U1: «CONFIRMED» — THIS CLI's own init names the id it was STARTED with (a restart after a move lands where it was asked);
    // another id, or none, stays 'new': never written at this wrapper's boot, only from the CLI's own word
    const asked = askedOf.get(from);
    if (asked && from && from === child && ev.conversation_id === asked) {
      // r11724 (b): it names ITS CLI by number AND start (as the side file names the child) and carries its OWN moment: a reader believes it
      // only where they equal the wrapper's child NOW (src/server/wrapper-files.js confirmedNow) — a replayed record proves nothing
      const at = Date.now();
      meta.confirmed = { id: asked, pid: from.pid, start: meta.childStart || '', at };   // written by the init's OWN write above (the same tick) — no write of its own (⑦c's control)
      record('session', { sessionId: asked, cwd: baseCwd, how: 'confirmed', pid: from.pid, start: meta.childStart || '', at });
    } else if (from && from === child && meta.confirmed) {
      // r11870 C4: ONE CLI, TWO INITS — a later init of the SAME process naming another id drops the record (whether agy ever inits twice
      // in one process is not measured); written by the init's own write above
      delete meta.confirmed;   // r11870 C4
    }
    return;
  }
  if (ev.event === 'step_update') {
    const s = ev.step_update || {};
    if (s.conversation_id && !sessionRecorded) adoptConversation(s.conversation_id, resumeId ? 'load' : 'new');
    const sid = meta.sessionId;
    const key = `${s.conversation_id || sid}:${s.step_index}`;
    const closes = !stoppedChild(from) && noteStep(s, key);   // B-60a0 U2: the open-step ledger (a stopped process's steps are no turn's)
    if (ASK.isAskStep(s)) askStep(s, key, from);
    else if (s.step_type === 'agent_response') {
      if (typeof s.text_delta === 'string' && s.text_delta) { const say = (text, came) => ({ ts: came, type: 'acp', kind: 'update', sessionId: sid, update: { sessionUpdate: 'agent_message_chunk', messageId: key, content: { type: 'text', text } } }); if (PIECES) PIECES.add(`${sid}\n${key}`, s.text_delta, say); else writeRecord(say(s.text_delta, now())); if (!openBubbles.has(key)) openBubbles.set(key, from); }   // A2: the owner as first set
      // W3: the bubble's END rides its DONE (or ERROR) step AFTER that step's own last chunk (the capture's steps 4, 6 and 12 carry
      // their final text on the DONE line), and only for a bubble that drew text
      if ((s.state === 'DONE' || s.state === 'ERROR') && openBubbles.has(key)) { openBubbles.delete(key); record('message_end', { sessionId: sid, messageId: key, how: s.state === 'DONE' ? 'done' : 'error' }); }
    } else if (s.step_type === 'tool') {
      const ti = s.tool_info || {};
      const name = s.tool_name || ti.name || 'tool';
      if (!stoppedChild(from) && lastTurn && !lastTurn.tools.has(key)) lastTurn.tools.set(key, false); // bug 4: this turn's tool steps
      if (!toolSeen.has(key)) {
        toolSeen.set(key, true); if (stoppedChild(from)) lateTools.set(key, from);
        record('update', { sessionId: sid, update: { sessionUpdate: 'tool_call', toolCallId: key, title: name, kind: kindOfTool(name), status: 'in_progress', rawInput: ti.parameters != null ? AS.normalizeAgyToolArgs(ti.parameters) : null } }); // lane agy-card-details: ONE card shape (the same normalizer the store uses)
      }
      if (name === 'invoke_subagent') noteSpawn(key, s.step_index, ti);   // THE CARD (above): the row looks for its sub
      else if (name === 'send_message' && ti.parameters && typeof ti.parameters === 'object') noteSendTo(ti.parameters.Recipient);
      if (s.state === 'DONE' || s.state === 'ERROR') {   // r6378 (c): a step the CLI ends in state ERROR (a permission refused, measured) closes as FAILED — never «in progress» for good
        const err = ti.error && (ti.error.message || ti.error.type) ? `${ti.error.type ? ti.error.type + ': ' : ''}${ti.error.message || ''}` : '';
        const raw = typeof ti.output === 'string' ? ti.output : (ti.output != null ? JSON.stringify(ti.output) : '');
        // r6378 (b): the command tool's OWN head line says whether its command ran (measured, CLI 1.5.20): «Command failed to run: …» —
        // it never ran — against «Command exited with code N.», after which «Command output:» holds the command's own print
        const isCommand = name === 'run_command';   // r6411 (1): the head-line rule is the COMMAND tool's alone (a file view quoting the line is no failure)
        const head = isCommand ? commandHead(raw) : '', failedToRun = isCommand && /^Command failed to run:/m.test(head);
        const failed = !!err || failedToRun || s.state === 'ERROR';
        const out = err || raw;
        if (err || failedToRun) sandboxFailed([err, failedToRun ? head : ''].filter(Boolean).join('\n'));   // r5751 / r6378: the CLI's sandbox words in a step's error OR in the head of an output that says «Command failed to run:» ⇒ the card, once a conversation — never words after «Command output:» of a command that ran
        if (lastTurn && lastTurn.tools.has(key)) lastTurn.tools.set(key, !failed); lateTools.delete(key);
        record('update', { sessionId: sid, update: { sessionUpdate: 'tool_call_update', toolCallId: key, status: failed ? 'failed' : 'completed', ...(out ? { content: [{ type: 'content', content: { type: 'text', text: clip(out, 20000) } }] } : {}) } });
      }
    } else if (Array.isArray(s.subagent_info?.subagents) || Array.isArray(s.subagent_info) || (s.tool_name === 'invoke_subagent' && s.step_type !== 'tool')) {
      // r9901 (3): a step naming invoke_subagent with NO subagent_info (not measured) is a start too — its row, and its line where no card
      // can be made (law 2), never only a log line
      const started = s.subagent_info ? asArray(s.subagent_info?.subagents || s.subagent_info) : [];
      // B-2063 (r9720 (1)): a step that NAMES invoke_subagent (1.5.25: step_type «subagent», no «tool» step) IS the spawn row — one a
      // step (several entries in one step: not measured — its FIRST named id alone is linked, below), opened here, closed at DONE below
      if (s.tool_name === 'invoke_subagent' && !spawns.has(key)) {
        const first = started[0] || {};
        if (!stoppedChild(from) && lastTurn && !lastTurn.tools.has(key)) lastTurn.tools.set(key, false);
        toolSeen.set(key, true); if (stoppedChild(from)) lateTools.set(key, from);
        record('update', { sessionId: sid, update: { sessionUpdate: 'tool_call', toolCallId: key, title: 'invoke_subagent', kind: kindOfTool('invoke_subagent'), status: 'in_progress', rawInput: AS.normalizeAgyToolArgs({ TypeName: first.type_name || '', Role: first.role || '', ...(typeof first.initial_prompt === 'string' && first.initial_prompt ? { Prompt: first.initial_prompt } : {}) }) } });
        noteSpawn(key, s.step_index, null);
        Object.assign(spawns.get(key), { info: true, said: startedLine(started), prompt: typeof first.initial_prompt === 'string' ? first.initial_prompt.slice(0, 6000) : '' });   // the line said ONCE if its look ends with no sub linked (subTick)
      }
      // r9720 (2): THE LINE only where no row will carry a card, ONCE a start — at its first update (the release said it again at DONE)
      if (!toolSeen.has(key)) {
        toolSeen.set(key, true);
        if (!spawns.has(key)) notice('info', startedLine(started), 'subagents', { once: true });
      }
      // the row's own end: the stream's DONE for an invoke_subagent step rides THIS update, never a tool step (measured:
      // the owner's journal had no tool_call_update for either row — they spun for ever); the card says the rest
      if (s.state === 'DONE' && lastTurn && lastTurn.tools.has(key)) lastTurn.tools.set(key, true);
      if (s.state === 'DONE' && spawns.has(key) && !spawns.get(key).closed) { spawns.get(key).closed = true; lateTools.delete(key); record('update', { sessionId: sid, update: { sessionUpdate: 'tool_call_update', toolCallId: key, status: 'completed' } }); }
      // r9724 (2) / r9901 (1): ONE row a step — a 1.5.25 step naming several subagents (not measured) links its FIRST named id only; the
      // others named in it get no card on this row and no line of their own. A start of the «tool» shape is linked as before (the release's road)
      const ids = AS.subagentInfoIds(s.subagent_info);
      for (const subId of spawns.has(key) && spawns.get(key).info ? ids.slice(0, 1) : ids) {
        const k = spawns.has(key) ? key : [...spawns.keys()].reverse().find((x) => !spawns.get(x).subId);
        if (!k) continue;
        if (!adoptSub(k, subId) && !spawns.get(k).subId && !spawns.get(k).named) spawns.get(k).named = subId;   // B-2063: its store row may land after this update — the tail adopts it by this id
      }
      if (spawns.size) armSubTail();
    } else if (s.step_type === 'user_input') {
      noteEcho(s, from);   // W2 (r9903 / r10251): a witness «seen», tied by order — never «read»
    } else if (s.step_type === 'error_message') {
      noteErrorStep(s, key);   // W2 (r10251): ONE record per error step (the stream gives no words); the page words it, no notice here
    } else if (!SILENT_STEPS.has(String(s.step_type))) {
      countUnknownStep(from, s);   // W3: counted a process; its ONE record a type at that process's end (sayUnknownSteps)
      if (!unseenSteps.has(String(s.step_type))) {
        unseenSteps.add(String(s.step_type));
        log(`agy step type not drawn: ${clip(String(s.step_type), 60)} (step ${s.step_index}, state ${clip(String(s.state || ''), 20)}) — said once a process`);   // B-2063 (r9724 (6)): never silent, never on the page
      }
    }
    // B-f3d9 (主开发 r9903 / r13999): A NUMBER IS FILED UNDER WHAT IT COUNTS — a step's usage counts ONE model call (the 1.5.25 capture:
    // each agent_response step's own tokens), never the conversation's running total, which only a result writes into meta.usage (the
    // attach's odometer, src/acp-message-manager.js sidecarTotals); it stood there mid-turn and the bar's total read one call's tokens
    if (s.usage && typeof s.usage === 'object') { meta.stepUsage = { ...s.usage, step: Number.isInteger(s.step_index) ? s.step_index : null, at: Date.now() }; scheduleMeta(); }
    if (closes) jumpCheck('close', { kind: closes, step: Number.isInteger(s.step_index) ? s.step_index : null });   // B-60a0 U2: a waiting gap acts AT this close, after the step's own records
    return;
  }
  if (ev.event === 'result') {
    const r = ev.result || {};
    if (r.conversation_id && !sessionRecorded) adoptConversation(r.conversation_id, resumeId ? 'load' : 'new');
    if (stoppedChild(from)) {   // a process asked to stop: its turn already ended by the Stop — its usage still filed as before, nothing closed
      if (from) turnOpenOn.delete(from);
      if (r.usage && typeof r.usage === 'object') { meta.usage = { ...r.usage, at: Date.now() }; scheduleMeta(); noteTurnUsage(r); }
      log(`the stopped agy's result ignored (it was asked to stop): ${clip(r.status || '', 40)}${r.error ? ' — ' + clip(r.error, 200) : ''}`); return;
    }
    const st = String(r.status || 'SUCCESS');
    // W2 (主开发 r9903 / r10251): A RESULT's MATCH, BY ORDER — the stream's result names no turn: the first result on a process after
    // the write of the ONE open written prompt closes THAT prompt (written to this process, the conversation its own). Anything else is
    // UNMATCHED: said by name, it closes NOTHING (a prompt still in its waits goes on and is written); its usage is given to no turn.
    // W2's follow (主开发 r10383 (2)): WAITING / RUNNING are judged like any status — NO vendor sentence names them not final (the
    // CLI's bare status list only: scripts/fixtures/antigravity-cli-1.4.3.json) and no run measured either, so the release's behaviour
    // stands: a matched one ENDS the turn, with its words (left open, the spinner and every pushed line would wait for a Stop)
    const p = activePrompt;
    const unmatched = !p || !p.dispatched ? 'no-written-prompt'
      : p.writtenOn !== from ? 'another-process'
      : r.conversation_id && meta.sessionId && String(r.conversation_id) !== String(meta.sessionId) ? 'another-conversation' : null;
    // the tiny follow (主开发 r10468 (2)): a result naming ANOTHER conversation carries THAT conversation's total — neither the figure given
    // to no turn nor the total kept for the next turn takes it, nor the sidecar's own (older than W2; no measured road reaches it)
    const foreign = unmatched === 'another-conversation';
    if (r.usage && typeof r.usage === 'object') { if (!foreign) { meta.usage = { ...r.usage, at: Date.now() }; scheduleMeta(); } noteTurnUsage(r, { unattributed: !!unmatched, foreign }); }
    if (unmatched) {
      record('result_unmatched', { status: st, conversation: r.conversation_id ? String(r.conversation_id) : null, why: unmatched });
      log(`a result that closed no turn (${unmatched}): ${clip(st, 40)}${r.error ? ' — ' + clip(r.error, 200) : ''}`);
      if (st !== 'SUCCESS') notice('error', `Antigravity: ${r.error || st} (a result that closed no turn)`, 'agent-error');
      return;
    }
    if (from) turnOpenOn.delete(from);   // W2's follow (r10383 (3)): the turn is marked closed on its process only by a result that MATCHED it
    const stop = st === 'SUCCESS' ? 'end_turn' : (st === 'CANCELED' || st === 'INTERRUPTED') ? 'cancelled' : 'error';
    const errWords = stop === 'error' ? String(lastAgyError || r.error || st).slice(0, 300) : null;   // B-882d: read BEFORE the end (the next queued prompt resets them)
    endPrompt(activePrompt, stop, stop === 'error' ? { message: String(r.error || st), status: st } : null, activePrompt.opts || {});
    if (errWords) turnErrorEnd = { error: errWords, at: Date.now() };   // agy's own ERROR ended the turn
    return;
  }
  log(`agy event ignored: ${clip(ev.event, 60)}`);
}

// ── THE TURN'S USAGE → ONE `usage` RECORD (lane agy-status-bar-facts, 2026-10-21) ──
// The owner: «agy 的 chatview 缺少很多信息啊 什么 context 啊，cache rate … 下面都没有了». agy's `result.usage` is the
// conversation's RUNNING total (measured — src/agy-turn-usage.js says how); the status bar needs the turn's own spend and
// the LIVE CONTEXT, which only agy's own transcript holds per model call. So at each result: the tail of THIS
// conversation's transcript (read-only, ≤ 4 MiB, through the gate below) + the total → one journal record
//   {type:'acp', kind:'usage', sessionId, total, turn, last, model, modelFrom, durationSeconds}
// that the ACP normalizer turns into the usage meta (src/acp-message-manager.js _processUsage). The sidecar keeps its copy
// (meta.usage) as before. No transcript (another agy, a link, a missing file) ⇒ `last` null: the bar keeps what it had
// and never draws a context from a sum.
let TU = null;
try { TU = require(path.join(__dirname, '..', '..', 'src', 'agy-turn-usage.js')); } catch { TU = null; }
const CONV_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TRANSCRIPT_TAIL = 4 * 1024 * 1024;
let lastTotal = null, usageChain = Promise.resolve();
/** THE GATE: the tail of <HOME>/.gemini/antigravity-cli/brain/<conversation>/.system_generated/logs/transcript.jsonl —
 *  a uuid conversation id only, the file's realpath INSIDE the store root (no link out), opened O_NOFOLLOW, a regular
 *  file. Nothing else in agy's store is ever opened here (its login file least of all). null = not readable. */
async function transcriptTail(conv) {
  if (!process.env.HOME || !CONV_ID_RE.test(String(conv || ''))) return null;
  const store = path.join(process.env.HOME, '.gemini', 'antigravity-cli');
  const fp = path.join(store, 'brain', String(conv), '.system_generated', 'logs', 'transcript.jsonl');
  let fh = null;
  try {
    const [rs, rf] = await Promise.all([fs.promises.realpath(store), fs.promises.realpath(fp)]);
    if (!rf.startsWith(rs + path.sep)) return null;
    fh = await fs.promises.open(fp, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
    const st = await fh.stat();
    if (!st.isFile()) return null;
    const len = Math.min(st.size, TRANSCRIPT_TAIL);
    const b = Buffer.alloc(len);
    await fh.read(b, 0, len, st.size - len);
    return b.toString('utf8');
  } catch { return null; } finally { try { await fh?.close(); } catch { } }
}
/** One finished turn's `usage` record (serialized: two quick results never interleave their reads). */
function noteTurnUsage(r, { unattributed = false, foreign = false } = {}) {
  if (!TU) return;
  const named = meta.agy && meta.agy.model, asked = runs && runs.model;   // of the process that ran this turn: the next message may restart agy before the read below ends (B-b79a)
  usageChain = usageChain.then(async () => {
    // r10468 (2): another conversation's total — NO figure (the bar says its tokens are not counted here), the kept total UNMOVED
    if (foreign) { record('usage', { sessionId: meta.sessionId, total: lastTotal, last: null, turn: null, durationSeconds: null, unattributed: { foreign: true } }); return; }
    const text = await transcriptTail(r.conversation_id || meta.sessionId);
    const prev = lastTotal;
    const u = TU.turnUsage({ usage: r.usage, prev, transcript: text == null ? null : TU.transcriptTurn(text), model: named || asked || null, modelFrom: named ? 'agy' : 'asked', durationSeconds: r.duration_seconds });
    if (!u) return;
    lastTotal = u.total;   // an unmatched result's spend moves the base too: the next turn never takes it
    // W2 (r10251): NOTHING LOST — the running total counts it once; only the per-turn row is absent, and the record SAYS so (`unattributed`
    // carries the spend no turn takes, when it is known) — the page says the absence where it shows a turn's figure
    // W2's follow (主开发 r10383 (1), THE MUST): what is given to no turn is the MOVE OF THE RUNNING TOTAL, never a transcript turn —
    // u.turn is the transcript's turn whenever one exists (always, in production): a stray result after a 545k-token turn said 545k twice
    if (unattributed) { const d = TU.deltaOf(u.total, prev); record('usage', { sessionId: meta.sessionId, ...u, turn: null, durationSeconds: null, unattributed: d ? { ...d, calls: null } : {} }); }
    else record('usage', { sessionId: meta.sessionId, ...u });
  }).catch((e) => log(`usage record failed: ${e.message}`));
}

// the measured stderr lines (agy 1.4.3, an unauthenticated run) + the docs' soft-deny / AGY_ERROR shapes
const AUTH_URL_RE = /^\s*https:\/\/accounts\.google\.com\/o\/oauth2\/auth\?/;
const AUTH_HEAD_RE = /Authentication required|paste the authorization code|You are not logged into Antigravity|Please sign in/i;
const SOFT_DENY_RE = /permissions\.allow|dangerously-skip-permissions|soft-denied|requires approval|needs approval|not allowed without approval/i;
// jetski's line when a turn printed no text (lane agy-harness-fixes-2, bug 4): «jetski: no output produced — a tool required
// the "command" permission that headless mode cannot prompt for…» — its GUESS at why, said too after a nudge turn that only
// ran tools, every one of them completed. Nothing was skipped when nothing could be: the conversation runs with every tool
// approved (bypass, or the retry's one turn), or the turn was VibeSpace's stop-check nudge and each of its tool steps
// completed. A tool step left without completion, outside bypass, is a real skip: the card still comes.
const NO_OUTPUT_RE = /^\s*jetski: no output produced\b/i;
function noOutputSkippedNothing(facts = null) {   // r11401: `facts` = a replaced process's own ({ allApproved, turn }); none = the live process
  if (facts ? facts.allApproved : !!runs && (runs.mode === 'bypassPermissions' || runs.once)) return 'every tool is approved';
  const t = facts ? facts.turn : lastTurn;
  if (t && t.opts?.nudge && t.tools.size && [...t.tools.values()].every(Boolean)) return `the stop-check nudge turn completed its ${t.tools.size} tool step${t.tools.size === 1 ? '' : 's'}`;
  return null;
}
let authUrl = null;
function handleStderr(line, from = null, { ending: endingIn = false } = {}) {
  const ending = endingIn || (!!from && from === childEnding);   // B-bba6 cure: a WHOLE line read after its process exited is an ending's too
  log(`[stderr] ${clip(line, 2000)}`);
  if (stoppedChild(from)) { lateError(line, from); return; }   // bug 5: a process asked to stop says nothing to the chat (logged above) — B-bba6: but a late error of one replaced after its turn, once; r11401: and its late skip, once a line
  if (modeUnavailable(line, from || child)) return;   // r6378 (d): the CLI's own warning about its mode, once a conversation — its reason may name a sandbox or an approval, and no command failed and no step was skipped
  sandboxFailed(line);   // r5751: the same words said on stderr
  if (AUTH_URL_RE.test(line)) authUrl = line.trim();
  if (AUTH_URL_RE.test(line) || AUTH_HEAD_RE.test(line)) {
    if (authFailed) return;
    authFailed = true;
    // agy now WAITS 60 s reading a pasted code on its stdin — never feed it our next turn; end it now, say why
    notice('error', accountRoot
      ? 'This Google account (Antigravity) is not signed in — it asked for a Google sign-in, which a chat cannot answer. Sign it in: Agents → Antigravity CLI → the account\'s ⋯ → Sign in again; then resume this conversation.'
      : 'Antigravity is not signed in for this login — it asked for a Google sign-in, which a chat cannot answer. Sign in once in a terminal (an Antigravity terminal session, or `agy` in any terminal on this machine), then resume this conversation.', 'auth-required', { says: { code: 'agy-signed-out', of: accountRoot ? 'account' : 'login' } });
    // which measured shape: a pipe start refuses at once; a character-device start prints the link and waits for a code.
    // The link itself (client id, PKCE challenge, state) is never journaled.
    record('auth_required', { how: (authUrl || /visit the URL|authorization code/i.test(line)) ? 'link-wait' : 'refusal' });
    try { child?.kill('SIGTERM'); } catch { }
    return;
  }
  const m = /^AGY_ERROR:\s*(\{.*\})\s*$/.exec(line.trim());
  if (m) { const j = safeJsonParse(m[1], {}); const w = String(j.short_error || j.message || m[1].slice(0, 300)).slice(0, 300); if (activePrompt) lastAgyError = w; else if (turnErrorEnd) turnErrorEnd.error = w; notice('error', `Antigravity: ${j.short_error || j.message || m[1].slice(0, 300)}`, 'agy-error', servedField()); return; }
  const nothing = NO_OUTPUT_RE.test(line) ? noOutputSkippedNothing() : null;
  if (nothing) { log(`no soft-deny card: ${nothing}`); return; }
  if (/denied by pre-tool hook/i.test(line)) return;   // (our own «no», with what the person answered in it, or another hook's: no step that waits for a yes)
  // B-bba6: a skip said as agy ENDS gets no card — its «allow and retry» would need the process this wrapper ends with
  if (SOFT_DENY_RE.test(line)) { if (ending) notice('error', `Antigravity skipped a step that needs approval as it ended: ${clip(line.trim(), 300)}`, 'soft-deny-ended'); else softDenyCard(line); }
}

// ── SOFT-DENY → the permission card 「agy skipped <tool>」 ──
// agy's stream never asks: a tool that needs approval is SKIPPED, the run carries on, and a stderr notice names it and
// how to allow it. The card is the harness-neutral permission card (no new client, no fake protocol — it says agy
// already skipped). Its doors:
//   · "Allow <rule> and retry" — only on a NAMED ACCOUNT (its HOME root carries VibeSpace's mark) when the notice names
//     a rule `action(target)`: the rule is added to THAT account's own settings.json permissions.allow (never the
//     person's global file, never through a link), agy restarts on the same conversation and the turn is re-sent;
//   · "Allow once and retry" — agy restarts with --dangerously-skip-permissions for ONE turn (a run has no per-tool
//     grant; the card says so) and is asked to retry; the turn after is back on the conversation's own mode;
//   · "Keep skipped" changes nothing.
const ACCOUNT_MARK = '.vibespace-agy-account';
const homeDir = process.env.HOME || '';
const accountRoot = (() => { try { return homeDir && fs.lstatSync(path.join(homeDir, ACCOUNT_MARK)).isFile() ? homeDir : null; } catch { return null; } })();
let denySeq = 0;
const pendingDenies = new Map();
function toolOfDeny(line) {
  // jetski's «a tool required the "command" permission…» names the tool in quotes; the verb after «tool» is never one
  // (lane agy-harness-fixes-2, bug 3: the card said «agy skipped required»)
  const m = /required the [“"'`]([\w.:-]+)[”"'`] permission/i.exec(line) || /\b([a-z][a-z0-9]*(?:_[a-z0-9]+)+)\b/.exec(line) || /\b(?:tool|command)\s+(?!required\b)[“"'`]?([\w.:-]+)/i.exec(line);
  return m ? m[1] : null;
}
/** The rule the notice names, quoted: `"command(rm)"`, `'write_file(src/)'` … (the docs' action(target) syntax). */
function ruleOfDeny(line) {
  const m = /[“"'`]([a-z][a-z_]*\([^()“”"'`\n]{1,200}\))[”"'`]/.exec(line);
  return m ? m[1] : null;
}
/** Where a rule may be written: the account root's OWN settings.json — every step a real dir / file, never a link. */
function ruleFile() {
  if (!accountRoot) return { ok: false, why: "this conversation runs on the machine's own Antigravity login, whose settings are your own file — VibeSpace never writes it" };
  const dirs = [path.join(accountRoot, '.gemini'), path.join(accountRoot, '.gemini', 'antigravity-cli')];
  for (const d of dirs) { try { if (!fs.lstatSync(d).isDirectory()) return { ok: false, why: `${d} is not the account's own directory` }; } catch { return { ok: false, why: `${d} is missing` }; } }
  const fp = path.join(dirs[1], 'settings.json');
  let st = null; try { st = fs.lstatSync(fp); } catch { st = null; }
  if (st && !st.isFile()) return { ok: false, why: "this account's settings.json is a link, not its own file — VibeSpace writes rules only into the account's own" };
  return { ok: true, fp };
}
function addAllowRule(rule) {
  const f = ruleFile();
  if (!f.ok) return f;
  let j = {};
  try { const raw = fs.readFileSync(f.fp, 'utf8'); j = raw.trim() ? JSON.parse(raw) : {}; }
  catch (e) { if (e.code !== 'ENOENT') return { ok: false, why: `this account's settings.json could not be read as JSON (${e.message})` }; }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return { ok: false, why: "this account's settings.json is not a JSON object" };
  const perms = j.permissions && typeof j.permissions === 'object' && !Array.isArray(j.permissions) ? j.permissions : (j.permissions = {});
  const allow = Array.isArray(perms.allow) ? perms.allow : (perms.allow = []);
  if (!allow.includes(rule)) allow.push(rule);
  const tmp = `${f.fp}.vs-${process.pid}.tmp`;
  // B-bcb8 unit A (lane lg-store-writes, 主开发 r1366): the account's settings are the PERSON's file — its bytes SYNCED before they
  // take its name; a failed sync is a failed write (nothing renamed, the file as it was, the reason returned). Same bytes as before:
  // an older wrapper and this one write and read the same file
  try {
    const b = Buffer.from(JSON.stringify(j, null, 2) + '\n'), fd = fs.openSync(tmp, 'w', 0o600);
    let err = null;
    try { for (let o = 0; o < b.length;) { const n = fs.writeSync(fd, b, o, b.length - o); if (!(n > 0)) throw Object.assign(new Error('a short write'), { code: 'ESHORT' }); o += n; } fs.fsyncSync(fd); } catch (e) { err = e; }
    try { fs.closeSync(fd); } catch (e) { if (!err) err = e; }
    if (err) throw err;
    fs.renameSync(tmp, f.fp);
  }
  catch (e) { try { fs.unlinkSync(tmp); } catch { } return { ok: false, why: `writing it failed (${e.message})` }; }
  return { ok: true, fp: f.fp };
}
function softDenyCard(line) {
  const tool = toolOfDeny(line) || 'a tool';
  const rule = ruleOfDeny(line);
  const canRule = !!rule && ruleFile().ok;
  const requestId = `agy-deny-${++denySeq}-${process.pid}`;
  const toolCall = {
    toolCallId: requestId, title: `agy skipped ${tool}: it needs approval`, kind: kindOfTool(tool), status: 'pending',
    rawInput: {
      tool, notice: line.trim().slice(0, 600),
      ...(canRule ? { allowRule: `adds ${rule} to this Google account's own Antigravity settings (permissions.allow), restarts Antigravity on this conversation and sends the turn again` } : {}),
      allowOnce: 'restarts Antigravity on this conversation with EVERY tool approved for one turn (its runs have no per-tool grant) and asks it to retry; the turn after is back on this conversation\'s mode',
    },
  };
  const options = [
    ...(canRule ? [{ optionId: 'rule', name: `Allow ${rule} and retry`, kind: 'allow_always' }] : []),
    { optionId: 'retry', name: 'Allow once and retry', kind: 'allow_once' },
    { optionId: 'skip', name: 'Keep skipped', kind: 'reject_once' },
  ];
  pendingDenies.set(requestId, { tool, rule: canRule ? rule : null });
  meta.pendingRequests = { ...(meta.pendingRequests || {}), [requestId]: { id: requestId, method: 'soft-deny', toolCallId: requestId, options, last: true } };   // `last`: of the newest turn (src/harnesses/antigravity.js `kept`: the hub's next start tells no older one as a question that waits)
  record('permission_request', { requestId, sessionId: meta.sessionId, toolCall, options, skipped: { tool: tool === 'a tool' ? '' : tool, ...(canRule ? { rule } : {}) } });   // `skipped`: what the page words the card by (src/lib/notice-words.js skippedToolWords)
  scheduleMeta();
}
function resolveSoftDeny(msg) {
  const key = String(msg.requestId ?? '');
  if (asks.has(key)) { answerAsk(msg, key); return; }   // its question, not a step that it left out
  const d = pendingDenies.get(key);
  if (!d) { log(`an answer to a card that is not open: ${msg.requestId} (a question of its own, or the card of a skipped tool, takes an answer while this process lives)`); notice('error', 'Not sent: this question is over. It was answered elsewhere, or the agent went on.', 'stale', { says: { code: 'acp-ask-late' } }); return; }
  pendingDenies.delete(key);
  if (meta.pendingRequests) delete meta.pendingRequests[key];
  const pick = msg.abort ? 'skip' : msg.optionId === 'rule' && d.rule ? 'rule' : msg.optionId === 'retry' || (!msg.optionId && msg.approved) ? 'retry' : 'skip';
  record('permission_resolved', { requestId: key, outcome: 'selected', optionId: pick, optionKind: pick === 'rule' ? 'allow_always' : pick === 'retry' ? 'allow_once' : 'reject_once' });
  scheduleMeta();
  if (pick === 'skip') return;
  const later = !!(activePrompt || promptQueue.length), then = later ? ' It begins once what runs or waits now is done.' : '', tool = d.tool === 'a tool' ? '' : d.tool;   // (it goes behind what waits)
  if (pick === 'rule') {
    const w = addAllowRule(d.rule);
    if (!w.ok) { notice('error', `${d.rule} was NOT added: ${w.why}. Nothing was retried — send the turn again, or switch this conversation to “Allow everything, never ask”.`, 'soft-deny-rule-failed'); return; }
    notice('info', `Allowed ${d.rule} for this Google account (its own Antigravity settings) — Antigravity restarts on this conversation and retries ${d.tool}.${then}`, 'soft-deny-rule', { says: { code: 'agy-rule', rule: d.rule, tool, later } });
    // agy reads its settings when it starts: the retry runs on a restarted process (queued behind the restart)
    if (activePrompt) pendingRestart = pendingRestart || `rule ${d.rule}`; else restartChild(`rule ${d.rule}`);
    runPrompt(`The user allowed ${d.tool} (the rule ${d.rule} is now in your settings), which you skipped because it needed approval — retry the step that needed it.`, { silentQueue: true }).catch((e) => log('retry failed: ' + e.message));
    return;
  }
  notice('info', `Allowed once — Antigravity restarts on this conversation with every tool approved for one turn and retries ${d.tool}.${then}`, 'soft-deny-retry', { says: { code: 'agy-once', tool, later } });
  runPrompt(`The user allowed ${d.tool}, which you skipped because it needed approval — retry the step that needed it.`, { retry: true, silentQueue: true }).catch((e) => log('retry failed: ' + e.message));
}

// ── IT ASKS, AND IT WAITS FOR THE PERSON (r19884; src/agy-ask.js says the whole of it) ──
// agy's question tool comes back empty in a stream, and it goes on as if somebody had chosen. Our hook in front of that tool (data/bin/vibespace-agy-ask.mjs) stands still instead and knocks here, at a socket of this wrapper's own,
// never at the hub: a start of the hub changes nothing. The question is the card that every ACP agent's question is (`askForm` of acp-wrapper.js: the same record, answered by the same frame); the answer goes back as the reason why the tool
// itself did not run. agy takes no step meanwhile. ITS ENDS: the person's answer or their Cancel · Stop, a steer, a restart, the end of agy or of this wrapper: cancelled, and the card says so; agy hears NOTHING till it is gone, or it would
// take one more step · the hook ends by itself first (its bound): agy is told to end its turn, the card stays, and the answer goes as a message.
// THE FOLDER: 0700, of a name that nobody guesses, made with this process; a wrapper lives for weeks and who sweeps a temp folder does not know it, so it is looked at as each turn begins and made again under the same name.
const ASK = require(path.join(__dirname, '..', '..', 'src', 'agy-ask.js')), FORM = require(path.join(__dirname, '..', '..', 'src', 'acp-form.js')), net = require('net');
const ASK_INPUT_MAX = 2 * 1024 * 1024, ASK_HELLO_MS = 10000;
const askDir = (() => { const name = `vs-agyq-${require('crypto').randomBytes(6).toString('hex')}`, own = path.join(require('os').tmpdir(), name); return Buffer.byteLength(own) <= 90 ? own : path.join('/tmp', name); })(), askDoor = path.join(askDir, 'ask');   // (a socket's path has 107 bytes)
const asks = new Map();      // requestId → { conn, form, ask, nth, step, late }
const askConns = new Set();  // every hook that stands here
let askServer = null, askSeq = 0, askSteps = [];   // `askSteps`: the steps of this turn that were held here ({ step }), till the stream says them over
function askDoorStands() {
  try {
    let d = null; try { d = fs.lstatSync(askDir); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    if (d && !(d.isDirectory() && (typeof process.getuid !== 'function' || d.uid === process.getuid()) && !(d.mode & 0o077))) throw Object.assign(new Error('its folder is somebody else\'s'), { code: 'ENOTOURS' });
    if (d && askServer) { try { if (fs.lstatSync(askDoor).isSocket()) return; } catch { /* gone: made again */ } }
    if (!d) fs.mkdirSync(askDir, { mode: 0o700 });
    if (askServer) { try { askServer.close(); } catch { } }   // (first: its close takes the name away; who stands there already stays)
    const srv = net.createServer(askHeard); srv.on('error', (e) => { log(`the door of its questions: ${(e && e.code) || 'an error'}`); if (askServer === srv) askServer = null; });
    srv.listen(askDoor); srv.unref(); askServer = srv;
  } catch (e) { log(`no door for its questions (${(e && e.code) || 'an error'}): its question tool is told that nobody can be asked`); }
}
function askDoorCloses() { for (const c of askConns) { try { c.destroy(); } catch { } } try { askServer?.close(); } catch { } askServer = null; try { fs.unlinkSync(askDoor); } catch { } try { fs.rmdirSync(askDir); } catch { } }
const askSays = (conn, o) => { try { conn.write(JSON.stringify(o) + '\n'); } catch { /* it went away: its end says so */ } };
function askHeard(conn) {
  let b = '', here = null; askConns.add(conn); conn.setEncoding('utf8'); const t = setTimeout(() => { if (!here) conn.destroy(); }, ASK_HELLO_MS);
  conn.on('error', () => { }); conn.on('close', () => { clearTimeout(t); askConns.delete(conn); askLost(conn); });
  conn.on('data', (x) => {
    b += x; if (b.length > ASK_INPUT_MAX) { conn.destroy(); return; }
    for (let i; (i = b.indexOf('\n')) >= 0;) { const m = safeJsonParse(b.slice(0, i)); b = b.slice(i + 1); if (!m || typeof m !== 'object') { conn.destroy(); return; } if (m.own && !here) { here = m.own; askSays(conn, !foreign(m.own) && ASK.ownCall(m.own.toolCall) ? { own: true } : { allow: true }); } else if (m.ask && !here) { here = m.ask; askPerson(conn, m.ask); } else if (m.late) { const p = askOf(conn); if (p) p.late = true; } }
  });
}
const askOf = (conn) => [...asks.values()].find((p) => p.conn === conn) || null;
/** another agy, which this conversation's agent started in a command of its own, has our name in its environment too: it goes on in its own stream, as if we were not there */
const foreign = (input) => { const root = input.rootConversationId || input.conversationId || ''; return !!root && !!meta.sessionId && root !== meta.sessionId; };
function askPerson(conn, input) {
  const call = input.toolCall && typeof input.toolCall === 'object' ? input.toolCall : {};
  if ((call.name && call.name !== ASK.TOOL) || foreign(input)) { askSays(conn, { allow: true }); return; }
  if (shuttingDown || restarting || (activePrompt && activePrompt.cancelled)) return;   // it is on its way out: no card, and no word that it would act on
  const form = ASK.formOf(call.args), key = `agy-ask-${++askSeq}-${process.pid}`, step = { step: Number.isInteger(input.stepIdx) ? input.stepIdx : null };
  const ask = { requestId: key, sessionId: meta.sessionId, toolCall: null, askId: `ask-${Date.now().toString(36)}-${key}`, message: form.message, questions: form.questions, options: [] };
  const helper = !!input.conversationId && !!meta.sessionId && input.conversationId !== meta.sessionId;   // (one of its helpers asks: it may work on behind the turn)
  asks.set(key, { conn, form, ask, nth: 1, step, helper, late: false }); askSteps.push(step); askNoted(key);
  if (form.odd) notice('info', 'Antigravity asked you something in a form that VibeSpace does not know. Below is what it sent, word for word: answer it in your own words.', 'ask-odd', { says: { code: 'agy-ask-odd' } });
  record('permission_request', ask); writeMetaNow();   // (a hub that starts now reads from the file that it stands still)
}
const askNoted = (key, last = true) => { meta.pendingRequests = { ...(meta.pendingRequests || {}), [key]: { id: key, method: 'ask-question', toolCallId: null, options: [], ...(last ? { last: true } : {}) } }; };   // (`last`: of the newest turn, as a step that was left out)
function askOver(key, outcome, more = {}) { const p = asks.get(key); asks.delete(key); if (meta.pendingRequests) delete meta.pendingRequests[key]; record('permission_resolved', { requestId: key, outcome, optionId: null, optionKind: null, ...more }); scheduleMeta(); return p; }
/** the person's word on it. What they answered goes to the model in the questions' own words; an empty answer sends nothing, and the card asks again (as an ACP agent's form does: `resolveForm`) */
function answerAsk(msg, key) {
  const p = asks.get(key);
  if (!msg.approved) { askOver(key, 'declined'); if (!p.late) askSays(p.conn, { reason: ASK.closed() }); return; }
  const r = FORM.contentOf(p.form, msg.answers);
  if (r.wrong.length || !Object.keys(r.content).length) {
    notice('error', 'Not sent: nothing was answered. Pick or type an answer first.', 'ask-again', { says: { code: 'acp-ask-empty' } });
    const nth = p.nth + 1, again = `${p.ask.requestId}.${nth}`; asks.delete(key); asks.set(again, { ...p, nth }); const { last } = (meta.pendingRequests || {})[key] || {}; delete meta.pendingRequests[key]; askNoted(again, last === true); record('permission_request', { ...p.ask, requestId: again }); scheduleMeta(); return;
  }
  askOver(key, 'answered', { answers: r.said });
  if (!p.late) { askSays(p.conn, { reason: ASK.answered(p.form, r.said) }); return; }
  runPrompt(ASK.later(p.form, r.said), { silentQueue: true }).catch((e) => log('the late answer was not sent: ' + ((e && e.code) || 'an error')));
}
/** …nobody's any more: its turn was stopped, or its program is over. agy is told nothing (above); `all`: also those whose hook had ended by itself */
function cancelAsks(reason, { all = false } = {}) { for (const [key, p] of [...asks]) if (all || !p.late) askOver(key, 'cancelled', { reason }); }
/** THE END OF A TURN. Where agy goes away with it (Stop, a steer, a restart), as above. Where it lives on, a hook that stands here stands on, for up to seven days: a helper's question keeps its card, for the helper works on behind the turn, and any other is closed with a word to the model, for nobody could answer it any more */
function askTurnOver() {
  if (!child || restarting || pendingRestart || childEnding || shuttingDown) { cancelAsks('the turn is over'); return; }
  for (const [key, p] of [...asks]) if (!p.late && !p.helper) { askOver(key, 'cancelled', { reason: 'the turn is over' }); askSays(p.conn, { reason: ASK.closed() }); }
}
/** a hook that went away with no answer and no word of it: agy let it go (a shorter bound in the file, a kill), and runs its tool, empty */
function askLost(conn) {
  const [key, p] = [...asks].find(([, x]) => x.conn === conn) || []; if (!p || p.late) return; askOver(key, 'cancelled', { reason: 'the agent went on' });
  askSteps = askSteps.filter((x) => x !== p.step); askSteps.push({ step: p.step.step, said: true }); askMissed(p.form.questions.map((q) => q.question).join(' · '));
}
/** THE NET: it asked, and nobody held it (an older agy, hooks that are off, a file by hand): the chat says what it asked and that it went on. Never nothing */
function askMissed(what) {
  const asked = String(what || '').slice(0, 600); let there = false; try { there = fs.readFileSync(path.join(process.env.HOME || '', '.gemini', 'config', 'hooks.json'), 'utf8').includes(ASK.SCRIPT); } catch { there = false; }
  notice('info', `Antigravity asked you ${asked ? `“${asked}”` : 'something'} and went on without your answer. To tell it your answer, send a message.${there ? '' : ' To make it wait for you from now on, install the VibeSpace integration under Manage agents.'}`, 'ask-missed', { says: { code: 'agy-ask-missed', ...(asked ? { what: asked } : {}), ...(there ? {} : { hook: 'none' }) } });
}
const askStepsOver = new Set();
/** a step of its question tool in the stream: one that our hook held is on its card already, and its end is the hook's «no»: nothing is drawn of it */
function askStep(s, key, from) {
  if ((s.state !== 'DONE' && s.state !== 'ERROR') || stoppedChild(from) || askStepsOver.has(key)) return; askStepsOver.add(key);
  const at = askSteps.findIndex((x) => x.step !== null && x.step === s.step_index), i = at >= 0 ? at : askSteps.length ? 0 : -1; if (i >= 0) { askSteps.splice(i, 1); return; }
  askMissed(ASK.askedIn(s));
}

// ── turns ──
let promptSeq = 0, activePrompt = null, nudgeTurnActive = false, stopEpoch = 0, stopCheckAbort = null, queueSeq = 0;
let lastTurn = null; // the last DISPATCHED prompt + its tool steps (key → completed) — kept past its result (bug 4: stderr lags stdout)
const promptQueue = [];
// lane report-mark-on-ack: the hub moves an injection's marks (a group message «read by», a delta seen, a notice
// consumed) only when the turn CARRIED it — this wrapper returns the answer's delivery id once its own write put it there
let ctxDelivery = null;
function contextCarried(d) {
  const api = process.env.VIBESPACE_API, token = process.env.VIBESPACE_SESSION_TOKEN;
  if (!d || !api || !token) return;
  fetch(api + '/api/agent/prompt-context/carried', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ delivery: d }), signal: AbortSignal.timeout(10000) })
    .catch((e) => log(`prompt-context confirm not sent: ${e.message} — the hub composes it again next turn`));
}
const CTX_WAIT_MS = Number(process.env.AGY_WEBUI_CTX_WAIT_MS) > 0 ? Number(process.env.AGY_WEBUI_CTX_WAIT_MS) : 3000;   // the context fetch's bound (the env: a suite's seam)
async function fetchContextPrefix(turn = '') {   // turn 'peer' = the peer ask (B-ea39): only what waits for the next turn
  const api = process.env.VIBESPACE_API, token = process.env.VIBESPACE_SESSION_TOKEN;
  ctxDelivery = null;
  if (!api || !token) return '';
  try {
    const res = await fetch(api + '/api/agent/prompt-context' + (turn ? '?turn=' + turn : ''), { headers: { Authorization: 'Bearer ' + token, 'X-VibeSpace-Confirm': '1' }, signal: AbortSignal.timeout(CTX_WAIT_MS) });
    if (!res.ok) return '';
    const d = await res.json();
    ctxDelivery = d && typeof d.delivery === 'string' && d.context ? d.delivery : null;
    return d && typeof d.context === 'string' ? d.context : '';
  } catch (e) { log(`prompt-context skipped: ${e.message}`); return ''; }
}
async function maybeStopNudge() {
  const api = process.env.VIBESPACE_API, token = process.env.VIBESPACE_SESSION_TOKEN;
  if (!api || !token || !meta.sessionId) return;
  const epoch = stopEpoch, ac = new AbortController();
  stopCheckAbort = ac;
  const to = setTimeout(() => { try { ac.abort(new Error('stop-check timed out after 2500ms')); } catch { } }, 2500);
  try {
    const res = await fetch(api + '/api/agent/stop-check', { headers: { Authorization: 'Bearer ' + token }, signal: ac.signal });
    if (!res.ok) return;
    const d = await res.json();
    if (!d || !d.block || !d.reason || epoch !== stopEpoch) return;
    nudgeTurnActive = true;
    await runPrompt('<vibespace-reminder>' + d.reason + '</vibespace-reminder>', { nudge: true, silentQueue: true });
  } catch (e) { nudgeTurnActive = false; log('stop nudge skipped: ' + (e && e.message ? e.message : e)); }
  finally { clearTimeout(to); if (stopCheckAbort === ac) stopCheckAbort = null; }
}
const preview = (t) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > 120 ? s.slice(0, 119) + '…' : s; };
/** STOP PUTS THE DROPPED QUEUE BACK (lane stop-refills-composer, owner 2026-10-24) — the `queue_dropped` record's payload.
 *  The BYTE-IDENTICAL inline twin of src/queue-putback.js droppedRecordFor (the record of this wrapper's end is written with that one: LEFT):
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
let dropSeq = 0;                  // the put-back record's id: `${pid}-${n}` — the server's idempotency key
/** is it the person's own? (a peer's frame, a nudge, a retry: their own ladder takes them back) */
const theirs = (q) => !q.opts?.peer && !q.opts?.nudge && !q.opts?.retry && !q.opts?.silentQueue && typeof q.text === 'string';
const droppedRow = (q) => ({ id: q.id, msgId: q.opts?.msgId || '', ts: q.ts || null, text: q.text, attachments: [] });
/** all that waits with this wrapper, the oldest first (a prompt still in its waits counts; Stop's own put-back took its own) */
let goesBack = null;   // a prompt steered over in its waits, between its end and its place behind the steering message
const waiting = () => [...(activePrompt && !activePrompt.dispatched && !activePrompt.left && activePrompt.cancelled !== 'stop' ? [activePrompt] : []), ...(goesBack ? [goesBack] : []), ...promptQueue];
/** …AND THE FILE SAYS THE PERSON'S WORDS AMONG THEM, whole, as the record this wrapper writes at its end (`left`: src/waits-as-typed.js `leftIn`) */
let ended = false;
const LEFT = WT.leftIn(meta, { rows: () => (ended ? [] : waiting().filter(theirs).map(droppedRow)) });

// B-f3d9 W1 (主开发 r9903): WRITTEN AND NOT WRITTEN, BY NAME. «written» {queueId, msgId, promptId} is recorded at the ONE write to
// agy's input — WRITTEN, not delivered: the write hands the line to a pipe; whether agy read it this wrapper cannot know. An entry
// that leaves any other way — queued, or a prompt still in its waits — records «not_written» with its why from ONE CLOSED LIST.
// It is THE leaving record; queue_op_result / queue_dropped / peer_result stay its companions. queueId null = it never waited in
// the queue; msgId null = none was given (a peer frame, a nudge, a retry) — never ''.
// W2 (主开发 r10283): the list is read from ONE place — the seven this wrapper MAKES; a reader reads eight there (the eighth an older record's)
const NOT_WRITTEN = require(path.join(__dirname, '..', '..', 'src', 'agy-not-written.js')).NOT_WRITTEN_MADE;
/** The leaving record of a queue entry {id, opts} or a prompt {id, opts, …} (promptId = a prompt's own id), ONCE an entry. */
function leave(entry, why, { promptId = null } = {}) {
  if (!entry || entry.left) return;
  if (!NOT_WRITTEN.includes(why)) { log(`BUG: not_written «${why}» is not in the closed list — said as it is`); }
  entry.left = why;
  record('not_written', { queueId: (promptId ? entry.opts?.qid : entry.id) || null, msgId: entry.opts?.msgId || null, promptId, why });
  jumpLeft(entry, why);   // B-60a0 U2: a waiting gap that leaves unwritten is said once
}
/** W1's follow (主开发 r9985 (2)): THE LAW FOR A PERSON's LINE that leaves unwritten. «removed»: the person took it out — nothing owed.
 *  «stop»: Stop's own put-back (queue_dropped, the input box), as before. «exit»: the exit's own put-back (queue_dropped by 'exit'), as
 *  before. Every other why — steered-over, not-signed-in, not-running, exit-while-sending — puts the line BACK
 *  INTO THE QUEUE UNDER ITS OWN ID, at the head (a steer's: behind the steering message, the active one by then); its leaving record is
 *  said once, its «written» when it is written. At an exit the queue goes back by the exit's put-back. One message, one delivery; a
 *  person's typed words are never lost in silence. A peer's / a nudge's / a retry's words keep their own roads (peerBack, the ladder). */
function requeuePerson(mine, { why = null, after = null } = {}) {
  const o = mine && mine.opts;
  goesBack = null;
  if (!o || o.peer || o.nudge || o.retry || o.silentQueue || typeof mine.text !== 'string' || !mine.text) return null;
  const entry = { id: o.qid || `q${++queueSeq}-${process.pid}`, ts: Date.now(), text: mine.text, opts: { ...o } };
  if (why) entry.left = why;   // r10015 (R2): its leaving was said once — no later road (the exit) says it again
  // «at the head» is in truth SECOND when endPrompt's own drain already made the next entry active; a steered-over line goes right
  // BEHIND the message that steered it when that one still waits in the queue (r10015 (R5): the restart road drains nothing)
  const at = after ? promptQueue.findIndex((q) => q.id === after) + 1 : 0;
  promptQueue.splice(at, 0, entry);
  publishQueue();
  return entry;
}
/** r10015 (a): THE ONE SETTER of a prompt's cancel mark — its rank written once: a Stop is never replaced by anything (a steer after
 *  a Stop left the Stop's line in the box AND wrote it). Every cause that marks a prompt calls this; nothing else writes the mark. */
const CANCEL_RANK = Object.freeze({ steer: 1, stop: 2 });
function markCancelled(p, why) {
  if (!p || !CANCEL_RANK[why]) return;
  if ((CANCEL_RANK[p.cancelled] || 0) < CANCEL_RANK[why]) p.cancelled = why;
}
/** The prompt still in its waits (the context fetch, the sign-in gate): the exit says it (W2: under the order only the active one — a result ends none) */
const waitingPrompts = new Set();
/** W2 (主开发 r9903 / r10251): THE ECHO, NO GATE — agy's own input step after a write (measured, agy 1.5.25: step 0, DONE, no text, no id:
 *  scripts/fixtures/antigravity-stream-1.5.25-subagents.ndjson) is a witness «seen» {promptId, tiedBy: 'order'}: the first such step on the
 *  process the ONE open written prompt went to. Nothing waits on it; no page reads it in this unit; never «read» — it says agy took an
 *  input into its steps, not that the model read it. One with no open write on its process is logged as an unmatched echo. */
function noteEcho(s, from) {
  if (String(s.state || '') !== 'DONE') return;
  const p = activePrompt;
  if (p && p.dispatched && p.writtenOn === from && !p.seen) { p.seen = true; record('seen', { promptId: p.id, tiedBy: 'order', step: Number.isInteger(s.step_index) ? s.step_index : null }); return; }
  log(`an input step with no open write on its process (an unmatched echo): step ${s.step_index}`);
}
/** W2 (r10251): ONE record per error step of agy's stream — {sessionId, step, promptId, at}; the stream gives no words (measured, 1.5.25),
 *  so the record carries none; the page words it (lane bl-chat-c); this wrapper sends no notice for it. */
const errorSteps = new Set();
function noteErrorStep(s, key) {
  if (errorSteps.has(key)) return;
  errorSteps.add(key);
  const p = activePrompt && activePrompt.dispatched ? activePrompt : null;
  record('step_error', { sessionId: meta.sessionId, step: Number.isInteger(s.step_index) ? s.step_index : null, promptId: p ? p.id : null, at: Date.now() });
}
/** THE EXIT SAYS EVERY PROMPT IN ITS WAIT (r10015) — the active one not yet written (W2, 主开发 r10283: under the order no other one
 *  waits — a result ends none): its handler never answers now. Each is said ONCE, its words in ONE place: a Stop's in the box (Stop's
 *  own put-back took them at the press); else the exit's own put-back (finalizeExit); a peer's handed back. TWO ROADS call it — agy's
 *  own exit, and finalizeExit: this wrapper's signal ends it 500 ms on even when agy has not exited (a restarted agy that stalls before
 *  its first word), and that road said nothing */
function sayWaitingAtExit(cur, reason) {
  for (const w of new Set([...(cur && !cur.dispatched ? [cur] : []), ...waitingPrompts])) {
    waitingPrompts.delete(w);
    if (w.left || w.dispatched) continue;
    if (w.cancelled === 'stop') leave(w, 'stop', { promptId: w.id });   // Stop's own put-back holds a person's words
    else { leave(w, 'exit-while-sending', { promptId: w.id }); requeuePerson(w, { why: 'exit-while-sending' }); }   // the exit's own put-back (finalizeExit)
    w.handed = true; peerBack(w, reason);
  }
}
// B-f3d9 W4 (主开发 r9903 W4 / r14068 / r14074): THE WAIT's FACTS FROM THIS WRAPPER's OWN WITNESS, in the queue record — `waitsFor`
// {turnSince, started, working} while a turn of its own runs, else null: turnSince = the running prompt's start (its prompt_start),
// started = the subagent starts the stream showed in that turn (the spawn rows, `turn`), working = the subagents still working by the
// TAIL's own verdict (subCardsOpen: a linked sub not done, or a spawn still looked for — never the store's ALIVE, which a finished
// sub keeps). SAID AGAIN when one of them changes while an entry waits (a turn starts with entries queued, a start, a sub's end, a
// look that ran out), so a page that attaches late or reads a cut journal still has the wait (src/acp-message-manager.js reads it).
// NOT MEASURED: how long a real sub works; whether agy ever ends a sub its store does not say ended. The count of system messages
// stays out (主开发 r14014). An older wrapper writes no `waitsFor`: the page keeps its own reading
let waitSaid = '';   // the facts the last queue_changed carried ('' = none)
function waitsFor() {
  const mine = activePrompt;
  if (!mine || !mine.dispatched || !Number.isFinite(mine.since)) return null;
  let started = 0;
  for (const sp of spawns.values()) if (sp.turn === mine.id) started++;
  return { turnSince: mine.since, started, working: subCardsOpen(mine.id) };
}
const waitSig = (w) => (w ? `${w.turnSince}|${w.started}|${w.working}` : '');
function sayWaitIfChanged() { if (promptQueue.length && waitSig(waitsFor()) !== waitSaid) publishQueue(true); }
/** `later`: no message came or went, or the one that did is on its way (its own write of the file follows, runPrompt); else the file is written at once: what waits is in it */
function publishQueue(later = false) {
  const items = promptQueue.map((q) => ({ id: q.id, msgId: q.opts?.msgId || '', preview: preview(q.text), ...(theirs(q) && q.text && q.text.length <= 20000 ? { text: q.text } : {}), ts: q.ts || null, kind: q.opts?.peer ? 'peer' : theirs(q) ? 'user' : 'system', from: q.opts?.peerFrom || null, ...WAITS.listed({ mode: needOf(q.opts).mode, otherwise: asSent(q), narrowed: narrowed(q) }) }));   // B-b79a: it waits, and the strip's word where it runs under another thing than stands now
  listedAsSent = asSentIds();
  meta.queue = items; if (later) scheduleMeta(); else writeMetaNow();
  const wait = waitsFor(); waitSaid = waitSig(wait);   // B-f3d9 W4: the wait's facts ride the list
  record('queue_changed', { items, turn_id: meta.activePromptId || null, verbs: QUEUE_VERBS, fresh: true, waitsFor: wait, mode_from: WAITS.modeFrom });   // fresh: the wrapper's own queue, stated as it is now (lane queued-is-not-woke round 4)
}
function drainPromptQueue() {
  if (activePrompt || restarting || !child || !child.stdin?.writable || authFailed || shuttingDown) return;   // W2 (r10177 should): no lap on the not-running road either — agy's input closed while its process still stands   // r10015 (R1): never a lap of put-backs
  if (!fits(needOf(promptQueue[0]?.opts))) { restartChild(promptQueue.length ? 'for what the next message was sent in' : 'for what stands'); return; }   // B-b79a
  if (!promptQueue.length) return;
  const next = promptQueue.shift();
  publishQueue(true);
  // W1: the prompt carries the id the listing held, on a FRESH options object (the entry's own is left as it was). r9985 (1): a drained
  // entry that is not written hands a peer's words back ONCE (never again when its exit already did), and a rejection is caught
  runPrompt(next.text, { ...(next.opts || {}), qid: next.id }).then((ran) => { if (!ran.mode && !ran.handed) peerBack(next, ran.reason); }).catch((e) => { log('queued prompt failed: ' + e.message); peerBack(next, e.message); });
}
/** A PEER message this wrapper took and will NOT deliver goes back to the delivery ladder with its words (lane
 *  agy-peer-wake: never a silent drop) — `peer_result {ok:false, text}` and NO mode: it is about an EARLIER frame, which
 *  the hub's settle must not mistake for an answer about the frame it wrote last (conversation-deliver
 *  settleRpcDelivery); acp-events re-stashes the words for the conversation's next turn. A person's / nudge entry: no-op. */
function peerBack(q, reason) {
  if (q && q.opts?.peer && q.opts.peerText) record('peer_result', { ok: false, reason: String(reason || 'not delivered'), text: q.opts.peerText, fromName: q.opts.peerFrom || null, peerKind: q.opts.peerKind || null });
}
// ── B-60a0 U2 (主开发 r12985 / r12997 / r13004): A PEER's MESSAGE THAT JUMPS THE QUEUE ──
// Antigravity takes no message into a running turn (steerJoinsTurn:false), so every level that acts STOPS the running turn and runs
// the message first, as a new turn — what that turn already did stays, and the rest of it is not run again (the steer's own road):
//   gap   at a step's CLOSE — the first close after which no step of the turn and no sub card of the turn is open; at once where
//         nothing is open (the stream shows no thinking: what runs between one close and the next step is not seen)
//   now   at once, by the press's own close (stdin destroyed at once, TERM at 300 ms, KILL at 5 s, by the handle «old»); the queue KEPT
//   kill  at once, by the one kill road (src/jump-kill.js: what the CLI started listed first, the CLI ended by its handle, the listed
//         ones by identity — never a group, never a bare number); agy then starts again on the same conversation, the message first
// An idle wrapper (no turn running) runs the message as the wake it is, its level unused.
// THE OPEN-STEP LEDGER: the running turn's steps the stream opened (ACTIVE) and has not closed (DONE / ERROR). Every kind the one
// recorded 1.5.25 turn shows — user_input, agent_response (a text block: ACTIVE with its deltas, then DONE), tool, subagent,
// system_message, error_message — closes with a DONE (scripts/fixtures/antigravity-stream-1.5.25-subagents.ndjson). NOT MARKED by the
// stream: thinking (it has no kind for it) and a sub-agent's END (its start step closes at once — it runs on inside the CLI process,
// r13264 — and its end is read only from agy's store: the cards above). A spawn row still looked for in the store holds a gap at most SPAWN_LOOK_MS; one
// the store never shows is unmarked and not waited for.
const openSteps = new Map();     // key → { kind, since }
const closedSteps = new Set();   // a key the stream closed in this turn (a late ACTIVE never opens it again)
const STEP_KINDS = new Set(['user_input', 'agent_response', 'tool', 'subagent', 'system_message', 'error_message', 'checkpoint']);
/** → the kind of the step this update CLOSES (DONE / ERROR), else null; an ACTIVE opens its step once. */
function noteStep(s, key) {
  const st = String(s.state || ''), kind = STEP_KINDS.has(String(s.step_type)) ? String(s.step_type) : 'step';
  if (st === 'ACTIVE') { if (!openSteps.has(key) && !closedSteps.has(key)) openSteps.set(key, { kind, since: Date.now() }); return null; }
  if (st === 'DONE' || st === 'ERROR') { openSteps.delete(key); closedSteps.add(key); return kind; }
  return null;
}
/** How many sub cards of turn `turnId` are still open: a linked sub not done, or a spawn row still looked for in the store. */
function subCardsOpen(turnId) {
  if (!turnId) return 0;
  let n = 0;
  for (const sp of spawns.values()) {
    if (sp.turn !== turnId) continue;
    if (sp.subId) { const sub = subs.get(sp.subId); if (sub && !sub.done) n++; } else if (Date.now() - sp.at < SPAWN_LOOK_MS) n++;
  }
  return n;
}
let waitingGaps = [];   // the «gap» jumps waiting for the running turn's close: { entry, level, jumpId, sender, since }
/** the agent's line before the message (English: what an agent reads, r12997 (4)) */
const jumpHead = JK.jumpHead;   // B-60a0 U3: ONE spelling (src/jump-kill.js) — the Claude chat wrapper and the hub's sent record read it too
/** THE RECEIVER's NOTICE (主开发 r12997 / r13004 — the owner's eyes at U2's line): the sentence of its level, then the clauses that are
 *  true. The page words the same facts in its own language (`jump` on the record: src/lib/notice-words.js jumpNoticeWords); this
 *  English text is the same sentence. r13264 (MEASURED, CLI 1.5.32): a sub-agent of the stopped turn does not go on — it runs inside
 *  the CLI process and ends with it, and the next start does not take it up — so the notice says nothing of sub-agents. */
function jumpNoticeText(j) {
  const s = j.sender;
  const head = j.level === 'gap' ? `Jumped — ${s} asked for the next gap: the running turn was stopped as its step closed (what it already did stays), and the message runs now.`
    : j.level === 'now' ? `Jumped — ${s} stopped the running turn: what it already did stays, and the message runs now.`
      : `Jumped — ${s} ended the Antigravity process (the last resort): what it already did stays, and the message runs now on a new process of the same conversation.`;
  const parts = [head];
  if (j.once) parts.push('Nothing was open, so it stopped at once — Antigravity\'s stream does not show thinking.');
  if (j.noList) parts.push('Its child processes could not be listed on this machine — only the Antigravity process was ended.');
  return parts.join(' ');
}
/** a jump waits in the queue's head part: behind the jumps already there (`first`: before them — the one that acts runs first) */
function placeJump(entry, first = false) {
  let at = 0;
  if (!first) while (at < promptQueue.length && promptQueue[at].opts?.jump) at++;
  promptQueue.splice(at, 0, entry);
  publishQueue();   // r11875: a line queued is in the side file at once
}
/** THE ACT: the running turn stopped by the level's road, the acting message FIRST with the agent's line, the receiver's notice.
 *  `served`: the waiting gaps this stop also serves (each said once by its own jump_result). → { did, kill? } | null (nothing to stop) */
function actJump(pj, how, { closed = null, served = [] } = {}) {
  const mine = activePrompt;
  if (!mine || !mine.dispatched || restarting || !promptQueue.includes(pj.entry)) return null;
  const i = promptQueue.indexOf(pj.entry);
  if (i > 0) { promptQueue.splice(i, 1); promptQueue.unshift(pj.entry); }
  pj.entry.text = `${jumpHead(pj.level, pj.sender)}\n${pj.entry.text}`;
  publishQueue(true);   // no write before the stop: the same messages wait
  const kill = pj.level === 'kill' ? {} : null;
  stopRunningTurn('jump', pj.entry.id, { now: pj.level === 'now', kill });
  const k = kill && kill.result ? kill.result : null;
  const j = { level: pj.level, sender: pj.sender, once: how === 'once', noList: !!(k && k.noList) };
  notice('info', jumpNoticeText(j), 'jump', { jump: j });
  const did = pj.level === 'kill' ? 'killed' : 'stopped';
  for (const g of how === 'close' || how === 'sub' ? [pj, ...served] : served) record('jump_result', { jumpId: g.jumpId, level: g.level, did, at: Date.now(), ...(closed ? { step: closed } : {}) });
  return { did, ...(k ? { kill: k } : {}) };
}
/** A waiting gap acts at the first close (or sub card's end) after which nothing of the running turn is open. */
function jumpCheck(how, closed = null) {
  if (!waitingGaps.length) return;
  const mine = activePrompt;
  if (!mine || !mine.dispatched || restarting || openSteps.size || subCardsOpen(mine.id)) return;
  const live = waitingGaps.filter((g) => promptQueue.includes(g.entry));
  waitingGaps = [];
  if (live.length) actJump(live[0], how, { closed, served: live.slice(1) });
}
/** The running turn ENDED with gaps still waiting (its own result, an error, a person's Steer): they run right after it, nothing more
 *  stopped — each said once. (A Stop's clear and the exit say theirs through `leave`, first.) */
function gapsRanAfter() {
  const live = waitingGaps.filter((g) => promptQueue.includes(g.entry));
  waitingGaps = [];
  for (const g of live) record('jump_result', { jumpId: g.jumpId, level: g.level, did: 'ran-after', at: Date.now() });
}
/** A waiting gap's entry left the queue unwritten (a Stop, a person's remove, the exit): its message did not jump — said once. */
function jumpLeft(entry, why) {
  const i = waitingGaps.findIndex((g) => g.entry === entry);
  if (i < 0) return;
  const [g] = waitingGaps.splice(i, 1);
  record('jump_result', { jumpId: g.jumpId, level: g.level, did: 'lost', why: String(why), at: Date.now() });
}
/** THE JUMP FRAME (the hub's rpc rung: a 'peer-message' with `jump` and `jumpId`, only to a wrapper whose advert names the level).
 *  Answers on `peer_result` as every peer frame does (its mode settles the money) with what it did: ran (no turn was running: the
 *  level unused) · waits (a gap, its open step named) · stopped · killed. */
async function takeJump(level, { text, fromName, peerKind, frameId, jumpId }) {
  const sender = fromName || 'another session';
  const body = `Message from ${sender}:\n${text}`;
  const opts = { peer: true, silentQueue: true, peerText: text, peerFrom: fromName, peerKind, msgId: frameId, jump: level, jumpId, as: stands() };
  const answer = (mode, jump) => record('peer_result', { ok: true, mode, jump: { level, ...jump } });
  const mine = activePrompt;
  if (!mine || !mine.dispatched || restarting || !child) {
    if (!mine && !restarting && child && !shuttingDown) {   // idle: a turn now, as any peer frame — the level unused
      const ran = await runPrompt(body, opts);
      if (ran.mode) answer(ran.mode, { did: 'ran' });
      else if (!ran.handed) record('peer_result', { ok: false, mode: 'undelivered', reason: ran.reason, text, fromName, peerKind });
      return;
    }
    // no turn of its own is running (a restart in flight, a prompt still in its waits, no process): the message runs FIRST once one can
    const entry = { id: `q${++queueSeq}-${process.pid}`, ts: Date.now(), text: body, opts };
    placeJump(entry);   // r13239 (7): BEHIND the jumps already queued — a second «now» in a restart's flight never runs before the first
    if (mine && !mine.dispatched) stopRunningTurn('jump', entry.id);   // a prompt in its waits goes back BEHIND it, its words kept (requeuePerson)
    else if (!child && !restarting && !shuttingDown && !childEnding) startChild();
    answer('queued', { did: 'ran' });
    return;
  }
  const entry = { id: `q${++queueSeq}-${process.pid}`, ts: Date.now(), text: body, opts };
  const pj = { entry, level, jumpId, sender, since: Date.now() };
  if (level === 'gap') {
    placeJump(entry);
    const open = [...openSteps.values()].sort((a, b) => a.since - b.since), subsN = subCardsOpen(mine.id);
    if (waitingGaps.length || open.length || subsN) {
      waitingGaps.push(pj);
      answer('queued', { did: 'waits', step: open[0] ? { kind: open[0].kind, since: open[0].since } : { kind: 'sub-agent', since: null } });
      return;
    }
    actJump(pj, 'once');
    answer('queued', { did: 'stopped' });
    return;
  }
  placeJump(entry, true);
  const served = waitingGaps.filter((g) => promptQueue.includes(g.entry));   // a waiting gap is served by this stop too
  waitingGaps = [];
  const r = actJump(pj, level, { served });
  answer('queued', { did: level === 'kill' ? 'killed' : 'stopped', ...(r && r.kill ? { kill: { listed: r.kill.listed, ended: r.kill.ended, noList: r.kill.noList, cut: r.kill.cut } } : {}) });
}
/** THE STEER's stop (lane agy-harness-fixes, bug 4): ends the RUNNING turn and KEEPS the queue (the steered message at
 *  its head) — agy's stream has no cancel, so a dispatched turn's process is restarted on the same conversation (what
 *  the turn did stays) and the new process drains the queue first (startChild); a turn not yet dispatched is dropped by
 *  runPrompt itself and the queue drains after it. The restart starts BEFORE the turn ends: `restarting` holds
 *  endPrompt's own drain, so nothing queued is written to the old process. → true when a dispatched turn was stopped
 *  (the caller says so); an idle wrapper just drains. (Stop is another verb: it clears the queue — the owner's law.) */
function stopRunningTurn(why, steeredBy = null, { now = false, kill = null } = {}) {
  const mine = activePrompt;
  if (!mine) { drainPromptQueue(); return false; }
  markCancelled(mine, why === 'steer' || why === 'jump' ? 'steer' : 'stop');   // r10015 (a): through the ONE setter — a Stop already there stays. B-60a0 U2: a jump keeps the queue as a steer does
  if (steeredBy && !mine.steeredBy) mine.steeredBy = steeredBy;
  if (!mine.dispatched) return false;
  restartChild(why, now, { kill });   // B-60a0 U2: «now» = the press's own close (stdin destroyed at once); «kill» = the one kill road
  endPrompt(mine, 'cancelled', null, mine.opts || {});
  return true;
}
function endPrompt(mine, stopReason, error, opts) {
  askTurnOver();
  endBubbles('turn-end');   // B-f3d9 W3: a bubble still open when its turn ends (no DONE came) ends before the turn's own end record
  record('prompt_end', { promptId: mine.id, stopReason, error: error || null, ...(stopReason === 'error' ? servedField() : {}) });
  turnErrorEnd = null;   // B-882d: any end clears it — only agy's own ERROR result sets it again (the result road, after this)
  if (activePrompt === mine) activePrompt = null;
  meta.streaming = false; meta.activePromptId = null; scheduleMeta();
  openSteps.clear(); closedSteps.clear();   // B-60a0 U2: no turn, no open step
  if (waitingGaps.length && !childEnding && !shuttingDown) gapsRanAfter();   // B-60a0 U2: the turn ended before its gap came
  if (nudgeTurnActive && opts.nudge) nudgeTurnActive = false;
  else if (stopReason === 'end_turn' && !opts.nudge && !nudgeTurnActive) maybeStopNudge().catch(() => { });
  if (pendingRestart && !activePrompt) { const why = pendingRestart; pendingRestart = null; restartChild(why); return; }
  drainPromptQueue();
}
/** → what became of the text: {mode:'queued'} (it runs after the running turn / once a restart is up), {mode:'turn'}
 *  (written to agy — the turn is open), or {mode:null, reason} (it never reached agy: Stop before it was written, not
 *  signed in, not running). The peer frame answers from this (lane agy-peer-wake); a person's line ignores it. */
async function runPrompt(text, opts = {}) {
  if (!opts.as && !opts.nudge) opts.as = stands();   // B-b79a: what stands as it is read
  // r11718 U2 (L1): ONCE THIS WRAPPER ENDS (its signal: the CLI's input closed, endAfterChild) NO PROMPT IS WRITTEN TO ITS CLI — it is
  // queued, and the end puts it back (finalizeExit: a person's line into the box by «exit», a peer's words back to its sender); before
  // this unit a prompt taken in that window was written to the closed input and lost
  if (activePrompt || restarting || !child || shuttingDown) {
    promptQueue.push({ id: `q${++queueSeq}-${process.pid}`, ts: Date.now(), text, opts });
    publishQueue();   // r11875: a line queued is in the side file at once
    if (!opts.silentQueue) record('queued_input', { msg_id: opts.msgId || '', turn_id: meta.activePromptId || null });
    if (!child && !restarting && !shuttingDown && !childEnding) startChild();
    return { mode: 'queued' };
  }
  /** to the head of the queue, and a process started for it (B-b79a) */
  const first = (why) => {
    promptQueue.unshift({ id: opts.qid || `q${++queueSeq}-${process.pid}`, ts: Date.now(), text, opts });   // W1: put back under the SAME queue id
    publishQueue();
    restartChild(why);
    return { mode: 'queued' };
  };
  // THE ONE-TURN BYPASS INVARIANT: only the retry turn ever runs on a process started with the retry's bypass, and
  // the retry never runs without it, unless a narrower mode was picked since the press (`needOf`) — checked at dispatch, so a reorder / remove / Stop cannot leak it to a user turn
  if (!fits(needOf(opts))) return first(opts.retry ? 'allow and retry' : 'for what the message was sent in');
  const promptId = `p${++promptSeq}-${process.pid}`;
  const mine = { id: promptId, cancelled: false, dispatched: false, opts, text }; // text: Stop puts an UNDISPATCHED prompt back into the composer (lane stop-refills-composer)
  waitingPrompts.add(mine);
  activePrompt = mine;
  askDoorStands(); askSteps = [];
  lastAgyError = null;   // B-882d: this turn's own error words only
  meta.streaming = true; meta.activePromptId = promptId; writeMetaNow();   // r11875: a turn opened is in the side file at once
  let body = text;
  let carriedId = null;
  // B-ea39 (主开发 r10055 / r10064): a turn of ANY origin carries what waits for the next turn, under the same confirm — a
  // peer's frame or a delivered notification by the PEER ASK (the waiting stores only; nothing waiting ⇒ no prefix, the text
  // as before). The stop-check nudge asks nothing. A hand-over's or a stash-wake's frame repeats nothing: it claimed its own
  // entries before it was posted, and the drains pass a claimed entry by (agent-routes.js drainStashUnderCap).
  if (!opts.nudge) { const ctx = await fetchContextPrefix(opts.peer ? 'peer' : ''); carriedId = ctxDelivery; ctxDelivery = null; if (ctx) body = '<vibespace-context>\n' + ctx + '\n</vibespace-context>\n' + body; }
  const stopped = { mode: null, reason: 'stopped before it reached Antigravity' };
  // W1: after EACH wait the prompt checks it may still be written (the release wrote a line after its own prompt_end, no turn open).
  // W2 (主开发 r10283, line 4 (A)): under the order NOTHING but the exit ends a prompt in its waits — a result never does, and a Stop or
  // a steer in the wait finds it still the active one (cancelled(), below) — and the exit marks it left first (said exit-while-sending,
  // or stop when a Stop had marked it). So the check reads that one mark. It comes BEFORE the cancel check (r9985 (3)): a prompt the
  // exit already ended is never ended a second time (a second prompt_end could clear a LIVE turn's state)
  const gone = () => {
    if (!mine.left) return null;
    waitingPrompts.delete(mine);
    return { mode: null, reason: `not written: ${mine.left}`, left: mine.left, handed: !!mine.handed };
  };
  const cancelled = () => {   // a Stop or a steer landed in the wait and the prompt is still the active one
    waitingPrompts.delete(mine);
    if (mine.cancelled === 'steer') goesBack = mine;   // B-b79a: endPrompt's own drain writes the file for the steering message: this one still waits
    endPrompt(mine, 'cancelled', null, opts);
    const why = mine.cancelled === 'steer' ? 'steered-over' : 'stop';
    leave(mine, why, { promptId });
    // behind the steering message (R5), said once (R2) — THEN DRAINED (主开发 r15604): endPrompt's own drain ran before the line was back, so
    // with the steering message taken out in the wait the line stood alone in the queue, «Queued», and nothing ran it until the next message
    if (why === 'steered-over') { requeuePerson(mine, { why, after: mine.steeredBy }); drainPromptQueue(); }
    return { ...stopped, left: why };
  };
  { const g = gone(); if (g) return g; }
  if (mine.cancelled) return cancelled();
  const authed = await authGate();
  { const g = gone(); if (g) return g; }
  if (mine.cancelled) return cancelled();
  waitingPrompts.delete(mine);
  if (!authed || !child?.stdin?.writable) {
    const why = !authed && authFailed ? 'not-signed-in' : 'not-running';
    const words = why === 'not-signed-in' ? 'Antigravity is not signed in' : 'Antigravity is not running';
    endPrompt(mine, 'error', { message: words, says: { code: why === 'not-signed-in' ? 'agy-not-signed-in' : 'agy-not-running' } }, opts);
    leave(mine, why, { promptId });
    requeuePerson(mine, { why });   // it waits under its own id (said once, R2): the next process drains it, or the exit's own put-back takes it back
    return { mode: null, reason: words, left: why };
  }
  // B-b79a: a narrower mode was picked in the wait. It has not begun: back to the head, nothing said of it, and a process for that mode
  if (!fits(needOf(opts))) { activePrompt = null; meta.streaming = false; meta.activePromptId = null; return first('a narrower mode, picked before the message began'); }
  const ids = { queueId: opts.qid || null, msgId: opts.msgId || null, promptId };
  mine.since = Date.now();   // B-f3d9 W4: the turn's start, the wait's T (waitsFor)
  record('prompt_start', { promptId, blocks: 1, queueId: ids.queueId, msgId: ids.msgId, ...(opts.nudge ? { begunBy: 'reminder' } : {}) });
  mine.dispatched = true;
  mine.tools = new Map(); lastTurn = mine; for (const p of Object.values(meta.pendingRequests || {})) delete p.last;
  openSteps.clear(); closedSteps.clear();   // B-60a0 U2: the ledger is THIS turn's
  turnOpenOn.add(child);
  sayWaitIfChanged();   // B-f3d9 W4: a turn starts with entries still queued — they wait on THIS turn now
  mine.writtenOn = child;   // W2: the process its result must come from
  if (runs.once) runs.spent = true;   // B-b79a: approved for this one turn
  child.stdin.write(JSON.stringify({ event: 'user', message: { content: body } }) + '\n');
  writeMetaNow();   // B-b79a: it waits no more
  record('written', ids);   // W1: WRITTEN — handed to agy's input pipe (never «delivered»: whether agy read it is not known here)
  if (carriedId) contextCarried(carriedId);   // lane report-mark-on-ack: the turn's text carries the context
  return { mode: 'turn' };
}

// ── stdin verbs (the AcpAdapter's frames) ──
let pendingRestart = null;
// THE COMPOSER'S PICTURES (lane agy-harness-fixes, bug 3 — the owner could not send a pasted image.png): agy's stream
// takes text only, but agy reads a picture from disk (read_file — the composer's upload road, test-agy-attach-chrome).
// Each base64 image block is written ONCE (named by its content hash) under <cwd>/.vibespace-uploads/ (0700, a `*`
// .gitignore so a repo never sees it) and its absolute path goes FIRST in the text — exactly as the upload puts a file's
// path — so a picture alone is a message too. Only a picture that could not be written is said as not sent. The
// picture's bytes never reach the journal, the log or argv.
const UPLOAD_DIR = '.vibespace-uploads';
// lane chat-attachments-persist (road b): a conversation whose cwd is TEMPORARY (os.tmpdir() / /tmp / /var/tmp) keeps its
// pictures with the conversation instead — <data>/chat-attachments/<conversation>/files/ (this wrapper runs on the hub:
// data/bin/ → data/), the same folder the upload road uses; any other cwd keeps today's <cwd>/.vibespace-uploads/.
const CONV_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(process.env.CLAUDE_WEBUI_SESSION_ID || '') && !String(process.env.CLAUDE_WEBUI_SESSION_ID).includes('..') ? process.env.CLAUDE_WEBUI_SESSION_ID : '';
const TEMP_ROOTS = [...new Set([require('os').tmpdir(), '/tmp', '/var/tmp'].map((p) => path.resolve(p)))];
const underTempRoot = (p) => { const r = path.resolve(p); return TEMP_ROOTS.some((t) => r === t || r.startsWith(t + path.sep)); };
const pictureDir = () => (CONV_ID && underTempRoot(baseCwd) ? path.join(__dirname, '..', 'chat-attachments', CONV_ID, 'files') : path.join(baseCwd, UPLOAD_DIR));
const PICTURE_MAX = 20 * 1024 * 1024;
const PICTURE_EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/bmp': 'bmp', 'image/heic': 'heic', 'image/heif': 'heif', 'image/tiff': 'tiff' };
const quotePath = (p) => (/[\s'"$`\\()]/.test(p) ? `'${p.replace(/'/g, "'\\''")}'` : p); // the composer's _insertUploadedPaths quoting
function savePicture(b) {
  const src = b && b.source;
  if (!src || (src.type && src.type !== 'base64') || typeof src.data !== 'string') throw new Error('not a base64 picture');
  const mt = String(src.media_type || '').toLowerCase(), ext = Object.prototype.hasOwnProperty.call(PICTURE_EXT, mt) ? PICTURE_EXT[mt] : null;   // an OWN entry only («constructor» names no type)
  if (!ext) throw new Error(`a ${mt || 'typeless'} picture`);
  const bytes = Buffer.from(src.data, 'base64');
  if (!bytes.length) throw new Error('an empty picture');
  if (bytes.length > PICTURE_MAX) throw new Error(`a picture over ${PICTURE_MAX / 1048576} MB`);
  const dir = pictureDir();   // lane chat-attachments-persist: a temporary cwd ⇒ kept with the conversation
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (CONV_ID && dir.endsWith(path.join(CONV_ID, 'files'))) {   // the link beside the files: whose they are (the hub fills the transcript id while it lists the conversation)
    const link = path.join(path.dirname(dir), 'conversation.json');
    if (!fs.existsSync(link)) { const t = path.join(path.dirname(link), `.conversation.json.${process.pid}-${require('crypto').randomBytes(4).toString('hex')}.vs-tmp`); try { renameSynced(t, link, JSON.stringify({ v: 1, conv: CONV_ID, backend: 'antigravity', tx: null }), { mode: 0o600, where: "the pictures' link", say: log }); } catch { try { fs.unlinkSync(t); } catch { } } }   // B-bcb8 slice 3: the link synced before its name (the door); a failed write leaves none, the next picture writes it again
  }
  try { fs.writeFileSync(path.join(dir, '.gitignore'), '*\n', { flag: 'wx' }); } catch { }
  const fp = path.join(dir, `pasted-${require('crypto').createHash('sha256').update(bytes).digest('hex').slice(0, 16)}.${ext}`);
  if (!fs.existsSync(fp)) {   // lane chat-attachments-persist: a temp file LINKED to its name (never a half-written picture; EEXIST = the same bytes)
    const tmp = path.join(dir, `.${path.basename(fp)}.${process.pid}-${require('crypto').randomBytes(4).toString('hex')}.vs-tmp`);
    fs.writeFileSync(tmp, bytes, { mode: 0o600 });
    try { fs.linkSync(tmp, fp); } catch (e) { if (!e || e.code !== 'EEXIST') throw e; } finally { try { fs.unlinkSync(tmp); } catch { } }
  }
  return fp;
}
/** A chat-input → {text, images, failed}: `text` = the pictures' paths first, then the typed text (the last text block,
 *  as before); `failed` = why each picture that could not be written was not. */
function normalizeChatInput(raw) {
  let text = typeof raw === 'string' ? raw : '';
  let images = 0;
  const paths = [], failed = [];
  const parsed = safeJsonParse(text);
  if (parsed?.type === 'user' && parsed.message) {
    text = '';
    for (const b of asArray(parsed.message.content)) {
      if (b.type === 'text' && b.text) text = b.text;
      if (b.type === 'image') { images++; try { const fp = quotePath(savePicture(b)); if (!paths.includes(fp)) paths.push(fp); } catch (e) { failed.push(e && e.message ? e.message : String(e)); } }
    }
  }
  if (paths.length) text = paths.join(' ') + (text ? ' ' + text : '');
  return { text, images, failed };
}
function loadFrameFile(msg) {
  const fp = typeof msg.path === 'string' ? msg.path : '';
  let body = null, err = null;
  try { body = fs.readFileSync(fp, 'utf8').trim(); } catch (e) { err = 'read failed: ' + e.message; }
  try { if (fp) fs.unlinkSync(fp); } catch { }
  let payload = null;
  if (!err) { payload = safeJsonParse(body); if (!payload || typeof payload !== 'object') err = 'not ONE valid JSON frame'; else if (payload.type === '_frame_file') err = 'nested _frame_file pointer refused'; }
  if (err) { notice('error', `Your message did not reach Antigravity: its frame file could not be delivered (${err}) — please send it again.`, 'lost-input', { says: { code: 'frame-lost', to: 'Antigravity', why: err } }); return null; }
  return payload;
}
/** THE SLASH REFUSAL: agy answers its own slash commands (/model, /usage, /credits …) outside the stream and ENDS the
 *  session (exit 2) when one arrives on stdin — so it never leaves this wrapper. ONLY a command on agy's closed list is
 *  one (lane agy-slash-guard-paths: the guard read the first CHARACTER, so `/home/…/x.zip 这里是…` — every message with an
 *  attachment — was refused as «/home»); a path or any other "/…" is text and goes to agy unchanged. Two doors: a line typed
 *  (here), and a queued message rewritten into a command (handleQueueOp's 'edit', which refuses the rewrite and keeps the message). */
function slashRefused(text) {
  const word = agySlashCommand(text);
  if (!word) return false;
  notice('error', `${word} was not sent: Antigravity answers its slash commands itself and would end this conversation if one arrived in its stream. Use the model / effort / mode menus here, or run ${word} in an Antigravity terminal session.`, 'slash-refused', { says: { code: 'agy-slash', word } });
  return true;
}
function applySetting(key, value, label, byHand = false) {
  const v = String(value == null ? '' : value);
  const allowed = key === 'mode' ? MODES : key === 'effort' ? EFFORTS : null;
  if (allowed && !allowed.includes(v)) { notice('error', `Antigravity has no ${label} "${v}" (${allowed.filter(Boolean).join(', ')}) — not applied.`, 'unsupported', key === 'mode' ? { modeRefused: v } : null); return; }
  const had = argsNow().left, stood = state[key] === v; state[key] = v;
  if (key === 'mode') handMode = byHand === true || handMode === v ? v : '';   // (the same mode set once more by nobody's hand leaves the pick as it is, as the saved one: src/stated-picks.js picksInto)
  const left = argsNow().left;   // (a mode that stood already, pressed by hand now: the arguments beside it give way)
  if (stood && left === had) { if (key === 'mode' && byHand === true) record('config', { ...configSnapshot(), source: 'set_mode' }); return; }   // nothing starts anew; a person's press is answered all the same, for by that record the hub saves the mode as picked by hand
  meta.model = state.model; meta.agentMode = state.mode; meta.effort = state.effort; scheduleMeta();
  if (key === 'mode') noteModes();
  record('config', { ...configSnapshot(), source: 'set_' + key });
  const words = `${label} → ${v || 'Antigravity default'} — Antigravity restarts its process on the same conversation to apply it${key === 'mode' && left ? `, without the default extra args that name another mode (${left})` : ''}`;
  // B-b79a: while something runs or waits it is read when the next message begins, or when nothing waits any more (drainPromptQueue)
  const line = waiting(), begun = !!activePrompt?.dispatched;   // (a message still on its way has not begun: it waits, and a narrower mode holds for it)
  const waits = line.length ? `a message that already waits runs in the ${key} it was sent in${key === 'mode' ? ', or in a narrower one' : ''}` : '';   // …and the process that is started now is started for that one
  const behind = waits && needOf(line[0].opts)[key] !== v, when = behind ? `after what waits: ${waits}` : [begun && 'after the running turn', waits].filter(Boolean).join('; ');   // `behind`: the first that waits keeps what it was sent in, so the process it runs on is not started for this pick
  notice('info', `${words}${when && ` (${when})`}.`, 'command_applied', { pick: { what: key, value: v, running: begun, waits: !!waits, ...(key === 'mode' && left ? { left } : {}) } });   // …and the same as facts, for a page in another language (src/acp-message-manager.js saysOfNotice)
  if (!activePrompt) restartChild(`${key} ${v}`);
  if (promptQueue.length && asSentIds() !== listedAsSent) publishQueue(true);
}
async function handleInput(msg) {
  if (!msg || typeof msg !== 'object') return;
  await readyPromise;
  switch (msg.type) {
    case 'chat-input': {
      const n = normalizeChatInput(msg.text || '');
      if (n.failed.length) { notice('error', `${n.failed.length} attached picture${n.failed.length === 1 ? ' was' : 's were'} not sent to Antigravity (${n.failed[0]}); any other part of the message was sent.`, 'unsupported'); log(`pictures not written: ${n.failed.join('; ')}`); }
      if (!n.text) return;
      record('user', { msgId: msg.msgId || '', content: [{ type: 'text', text: n.text }], peer: null });
      if (slashRefused(n.text)) return;
      await runPrompt(n.text, { msgId: msg.msgId || '' });
      return;
    }
    case 'interrupt': {
      // LAW 6 (主开发 r5494): THE FORWARD FIRST — a dispatched turn's process is told before any record, queue write or log line
      // of this Stop (restartChild's `now`: its stdin closed at once); what the Stop says comes after, as the steer's stop does it
      const fwd = activePrompt && activePrompt.dispatched ? activePrompt : null;
      if (fwd) { markCancelled(fwd, 'stop'); restartChild('stop', true); }
      stopEpoch++;
      if (stopCheckAbort) { try { stopCheckAbort.abort(new Error('interrupted by Stop')); } catch { } }
      const dropped = promptQueue.splice(0, promptQueue.length);
      for (const q of dropped) leave(q, 'stop');   // W1: THE leaving record first; the per-item results below are its companions
      for (const q of dropped) record('queue_op_result', { op: 'remove', id: q.id, ok: true, msg_id: q.opts?.msgId || '', reason: 'stopped' });
      // STOP PUTS THE DROPPED QUEUE BACK (owner 2026-10-24, lane stop-refills-composer — acp-wrapper's twin): ONE record of
      // the person's rows between the results and the emptied republish; an UNDISPATCHED active prompt (Stop inside the
      // context-prefix / sign-in await) is the oldest row; peer / nudge / retry rows go back through their own ladder.
      // W2 (主开发 r10177): a SECOND Stop inside one held wait never puts the same line back again — the mark the first Stop set (read
      // before this press marks it, below) says it is already in the box
      const putBack = [...(activePrompt && !activePrompt.dispatched && activePrompt.cancelled !== 'stop' && theirs(activePrompt) ? [activePrompt] : []), ...dropped.filter(theirs)];
      if (putBack.length) record('queue_dropped', droppedRecordFor(putBack.map(droppedRow), { dropId: `${process.pid}-${++dropSeq}`, turnId: meta.activePromptId || null }));
      if (activePrompt) markCancelled(activePrompt, 'stop');   // before the file is written: its words are in the box now
      if (dropped.length) publishQueue();
      for (const q of dropped) { peerBack(q, 'dropped by Stop before it was delivered'); if (q.opts?.nudge) nudgeTurnActive = false; }
      // STOP CLEARS THE QUEUE (the owner's law, 2026-09-07 — codex-chat-wrapper / acp-wrapper) and PUTS IT BACK (2026-10-24,
      // the queue_dropped record above): the client's ONE toast says how many came back into the composer, so the count
      // agy-harness-fixes (bug 4) added to the Stop line — «send again what should still run» — is retired (no longer true)
      if (fwd) {
        // no cancel in agy's stream: the process is restarted on the same conversation (what it already did is kept) — that
        // restart was started above, FIRST; `restarting` holds endPrompt's own drain, so nothing is written to the old process
        endPrompt(fwd, 'cancelled', null, fwd.opts || {});
        notice('info', 'Stopped — Antigravity has no cancel in its stream, so its process was restarted on the same conversation; what the turn already did stays.', 'stop-restart', { says: { code: 'agy-stopped' } });
        return;
      }
      if (activePrompt) writeMetaNow();   // not yet dispatched (a Stop inside its context-prefix / sign-in await): runPrompt ends it
      return;
    }
    case 'read-permission-rules':
      record('permission_rules', { ok: false, requestId: typeof msg.requestId === 'string' ? msg.requestId : '', reason: 'unsupported-by-protocol', detail: "Antigravity's stream has no config-read method — its rules live in ~/.gemini/antigravity-cli/settings.json (permissions.allow).", mode: state.mode || null, modes: modeValues() });
      return;
    case 'queue-op': return handleQueueOp(msg);
    case 'queue-resync': publishQueue(); return;
    case 'permission-response': resolveSoftDeny(msg); return;
    case 'set-model': applySetting('model', msg.model, 'Model'); return;
    case 'set-effort': applySetting('effort', msg.effort, 'Effort'); return;
    case 'set-mode':
    case 'set-permission-mode': applySetting('mode', msg.mode === 'default' ? '' : msg.mode, 'Mode', msg.byHand === true); return;
    case 'peer-message': {
      // THE LIVE LANE (lane agy-peer-wake — backend-caps peerDelivery 'rpc-queue'): another session's message, or a
      // VibeSpace notification, written by the delivery ladder. Idle ⇒ it opens a turn at once (the wake: a billed turn);
      // busy, or while agy restarts ⇒ it waits in THIS queue and runs after (a turn of its own). The answer is what
      // really happened, in write order: ok:true + mode 'turn' | 'queued' (a notification that waits also says
      // steer:'unsupported' — agy takes nothing into a running turn, its steer verb is a stop + a new turn), or ok:false
      // + mode 'undelivered' + its words when it never reached agy (Stop first, not signed in, not running) — the hub
      // re-stashes them. A frame with no text is nothing (no record, no turn).
      const text = String(msg.text || '');
      if (!text.trim()) return;
      const fromName = msg.fromName ? String(msg.fromName) : null;
      const peerKind = msg.kind === 'notification' ? 'notification' : 'peer';
      // B-60a0 U2: a JUMP rides only a peer's frame, at a level this process serves — any other is refused (its words go back, never
      // a plain message in its place)
      const jump = msg.jump == null ? null : String(msg.jump);
      if (jump !== null && (peerKind !== 'peer' || !JUMP_LEVELS_SERVED.includes(jump))) { record('peer_result', { ok: false, mode: 'undelivered', reason: `this wrapper serves no «${jump.slice(0, 12)}» jump`, text, fromName, peerKind }); return; }
      try {
        const frameId = `${FRAME_ID.PEER_FRAME_ID_PREFIX}${process.pid}-${++frameSeq}`;   // W2 (r10251): ONE id — its user record, its queue item, its «written» / «not_written»
        record('user', { msgId: frameId, content: [{ type: 'text', text }], peer: { name: fromName, body: typeof msg.cardText === 'string' && msg.cardText.trim() ? msg.cardText : null, kind: peerKind } });
        if (jump) { await takeJump(jump, { text, fromName, peerKind, frameId, jumpId: typeof msg.jumpId === 'string' && msg.jumpId ? msg.jumpId.slice(0, 80) : null }); return; }
        const ran = await runPrompt(`Message from ${fromName || 'another session'}:\n${text}`, { peer: true, silentQueue: true, peerText: text, peerFrom: fromName, peerKind, msgId: frameId });
        if (ran.mode) record('peer_result', { ok: true, mode: ran.mode, ...(peerKind === 'notification' && ran.mode === 'queued' ? { steer: 'unsupported' } : {}) });
        else if (!ran.handed) record('peer_result', { ok: false, mode: 'undelivered', reason: ran.reason, text, fromName, peerKind });   // r10015: never a second hand-back (its exit may have handed it back already)
      } catch (e) { record('peer_result', { ok: false, mode: 'undelivered', reason: e.message, text, fromName, peerKind }); }
      return;
    }
    default:
      notice('error', `Unknown stdin verb "${msg.type}" — ignored (the Antigravity wrapper serves chat-input/interrupt/queue-op/queue-resync/permission-response/set-model/set-effort/set-mode/set-permission-mode/peer-message/read-permission-rules/_frame_file).`, 'unknown-verb');
  }
}
function handleQueueOp(msg) {
  const op = String(msg?.op || ''), id = String(msg?.id || '');
  if (!QUEUE_VERBS.includes(op)) { record('queue_op_result', { op, id, ok: false, reason: /^steer/.test(op) ? 'not-steerable' : /^run-/.test(op) ? 'not-startable' : 'unknown-op', detail: /^steer/.test(op) ? 'Antigravity steers one message at a time — steer the one to run next' : `this agent has no queue action "${op}"` }); return; }
  const idx = promptQueue.findIndex((q) => q.id === id);
  if (idx < 0) { record('queue_op_result', { op, id, ok: false, reason: 'gone', detail: 'it is no longer queued' }); publishQueue(); return; }
  if (op === 'steer') {
    // THE STEER (lane agy-harness-fixes, bug 4): to the HEAD of the queue, then the running turn stops (agy takes no input
    // mid-turn — the restart keeps the conversation and what the turn did) and the new process runs it first
    const [moved] = promptQueue.splice(idx, 1);
    promptQueue.unshift(moved);
    record('queue_op_result', { op, id, ok: true, msg_id: moved.opts?.msgId || '' }); publishQueue(true);   // no write before the stop: the same messages wait
    // its words (B-f3d9's last piece, 主开发 r10886): what a steer does on this harness, true for whoever reads it — an older page
    // could still steer a peer's frame, so the message is «the steered message», never «your message»
    if (stopRunningTurn('steer', moved.id)) notice('info', 'Steered — Antigravity takes no new message mid-turn, so the running turn was stopped (what it already did stays) and the steered message runs now on the same conversation.', 'steer-restart', { says: { code: 'agy-steered' } });
    return;
  }
  if (op === 'reorder') {
    const afterId = msg?.afterId == null ? null : String(msg.afterId);
    const [moved] = promptQueue.splice(idx, 1);
    if (afterId === null) promptQueue.unshift(moved);
    else { const at = promptQueue.findIndex((q) => q.id === afterId); if (at < 0) { promptQueue.splice(idx, 0, moved); record('queue_op_result', { op, id, ok: false, reason: 'anchor-gone', detail: 'the message it was dropped after is no longer queued', msg_id: moved.opts?.msgId || '' }); publishQueue(); return; } promptQueue.splice(at + 1, 0, moved); }
    record('queue_op_result', { op, id, ok: true, msg_id: moved.opts?.msgId || '' }); publishQueue(); return;
  }
  if (op === 'edit') {
    const entry = promptQueue[idx];
    if (entry.opts?.peer || entry.opts?.nudge) { record('queue_op_result', { op, id, ok: false, reason: 'not-editable', detail: entry.opts?.peer ? 'it was sent by another agent — you can remove it, but not rewrite it' : 'it is a VibeSpace bookkeeping message, not yours to rewrite', msg_id: entry.opts?.msgId || '' }); return; }
    const text = typeof msg?.text === 'string' ? msg.text : '';
    if (!text.trim()) { record('queue_op_result', { op, id, ok: false, reason: 'empty-text', detail: 'an edited message needs some text — remove it instead', msg_id: entry.opts?.msgId || '' }); return; }
    const word = agySlashCommand(text);   // B-2063: THE SLASH REFUSAL's other door — a rewrite into a command would end the conversation at its turn; the message stays queued as it was
    if (word) { record('queue_op_result', { op, id, ok: false, reason: 'slash-refused', detail: `${word} is a command Antigravity answers itself, and it would end this conversation — the message stays queued as it was`, msg_id: entry.opts?.msgId || '' }); return; }
    entry.text = text;
    record('queue_op_result', { op, id, ok: true, msg_id: entry.opts?.msgId || '' }); publishQueue(); return;
  }
  const [dropped] = promptQueue.splice(idx, 1);
  leave(dropped, 'removed');
  peerBack(dropped, 'removed from the queue before it was delivered');
  if (dropped.opts?.nudge) nudgeTurnActive = false;
  record('queue_op_result', { op, id, ok: true, msg_id: dropped.opts?.msgId || '' }); publishQueue();
}

let ownSignal = null;   // B-882d's wider gap (主开发 r9208 (1)): THIS wrapper's own signal {sig, at} — its holder killed (SIGHUP), a stop (SIGTERM / SIGINT)
function finalizeExit(code, childEnd = null) {   // childEnd: the CHILD's own exit {code, signal} (its 'exit' event) — B-882d's wider gap
  shuttingDown = true;
  cancelAsks('the conversation ended', { all: true }); askDoorCloses();
  sayWaitingAtExit(activePrompt, 'the session ended before it was delivered');   // this wrapper's own end: agy's exit may never come first
  const dying = promptQueue.splice(0, promptQueue.length);
  for (const q of dying) { leave(q, 'exit'); peerBack(q, 'Antigravity ended before it was delivered'); } // the queue dies with this process: its peers' words go back
  // B-bba6 cure: a PERSON's line still queued (typed while agy's last words were read, after its exit) comes back into the box — the
  // put-back road Stop uses (src/server/queue-putback.js writes the draft), marked by: 'exit' so the toast says the conversation ended
  const own = dying.filter(theirs);
  ended = true;
  if (own.length) record('queue_dropped', LEFT.ends(own.map(droppedRow)));   // …and it stays in the side file (`left`)
  if (dying.length) publishQueue();   // r10015 (R4): the queue is said EMPTY at the exit (after its put-back, the order Stop keeps) — the last listing never names a line that is gone
  endBubbles('exit'); sayUnknownSteps();   // B-f3d9 W3: this wrapper's own end — what no process end said yet (a CLI that never exited before it)
  meta.streaming = false; meta.activePromptId = null;
  // B-882d's wider gap (主开发 r9147 (3)): the pair the hub reads in the last record (src/exit-facts.js), as chat-wrapper writes it — the child's
  // own exit code and the signal that ended it (null = it exited by itself); none when no child ended (a spawn that failed, a refused start,
  // this wrapper's own signal)
  if (childEnd) { meta.childExitCode = Number.isInteger(childEnd.code) ? childEnd.code : null; meta.childExitSignal = childEnd.signal || null; }
  // r9208 (1): …and the wrapper's OWN signal, as chat-wrapper records it (`wrapperSignal`): src/exit-facts.js reads it as the wrapper's fate — the row
  // says the signal, never «exit code 0» for an agy that only ended on the input this wrapper closed
  if (ownSignal) { meta.wrapperSignal = ownSignal.sig; meta.wrapperSignalAt = ownSignal.at; }
  if (PIECES) PIECES.now();
  if (writeTimer) clearTimeout(writeTimer);
  if (metaTimer) clearTimeout(metaTimer);
  persistBuffer(); persistMeta();
  log(`session ended code=${code}`);
  process.exit(code ?? 0);
}
// r11718 U1 (the memo's unit 6): THIS WRAPPER's OWN SIGNAL ends its CLI first — input closed, SIGTERM at END_TERM_MS, SIGKILL at
// END_KILL_MS — and the wrapper exits ONLY at the CLI's exit: its 'exit' handler (startChild) says the last words and ends it; a CLI
// caught in a restart (no next start while shutting down) has no such road, so this one ends the wrapper then, after the words' tail.
// No CLI living (never started, already gone): nothing to wait for. Before this unit the wrapper exited 500 ms after the signal
// without waiting, and a CLI that ignored SIGTERM outlived it.
let endArmed = false;
function endAfterChild() {
  if (endArmed) return;
  endArmed = true;
  const cli = child || childEnding;
  const alive = (p) => !!p && p.exitCode === null && p.signalCode === null;
  // r11870 C1: a CLI that already EXITED BY ITSELF and whose last words still drain (childEnding: the tail's wait) — the signal changes
  // nothing: the tail ends the wrapper (childExited: the open turn ended, the last lines said, a peer's words handed back), its own fallback after it
  if (!alive(cli) && childEnding) { setTimeout(finalizeExit, ERR_TAIL_MS + 100, 0); return; }
  if (!alive(cli)) { finalizeExit(0); return; }
  try { cli.stdin.end(); } catch { }
  const term = setTimeout(() => { try { if (alive(cli)) cli.kill('SIGTERM'); } catch { } }, END_TERM_MS);
  const hard = setTimeout(() => { try { if (alive(cli)) cli.kill('SIGKILL'); } catch { } }, END_KILL_MS);
  cli.once('exit', () => { clearTimeout(term); clearTimeout(hard); setTimeout(() => finalizeExit(0), ERR_TAIL_MS + 100); });
}
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { shuttingDown = true; if (!ownSignal) ownSignal = { sig, at: Date.now() }; endAfterChild(); });

function boot() {
  // a RESUMED conversation started with no stated mode runs in its OWN mode (THE CONVERSATION'S MODE above) — never
  // silently in agy's default (the owner's bypass conversation resumed without --dangerously-skip-permissions)
  const own = resumeId && !state.mode ? conversationMode(resumeId) : null;
  if (own) state.mode = own;
  noteModes();
  persistMeta();
  const refused = commandRefusal(cmd);
  if (refused) { notice('error', refused, 'spawn-failed'); finalizeExit(1); return; }
  // THE VERSION LAW: agy updates itself in the background, so every spawn records the version it ran (the record-shape
  // fixture is pinned per version — a drift flood means it updated). `--version` makes no network call (measured).
  execFile(cmd, ['--version'], { timeout: 5000 }, (err, stdout) => {
    const m = err ? null : /^\s*([\w.+-]{1,40})\s*$/.exec(String(stdout || ''));
    const v = m ? m[1] : null;
    meta.acp.agentInfo = { ...meta.acp.agentInfo, version: v }; scheduleMeta();
    record('agent_version', { version: v, ...(err ? { error: String(err.message || err).slice(0, 200) } : {}) });
  });
  askDoorStands();
  startChild();
  if (process.stdin.isTTY) { process.stdin.setRawMode(true); try { process.stdout.write(JSON.stringify({ type: '_stdin_ack', timestamp: Date.now(), reads: true }) + '\n'); } catch { } }   // «it reads»: the hub writes nothing before this word (src/server/input-road.js starts)
  process.stdin.setEncoding('utf8');
  process.stdin.resume();
  let stdinBuf = '';
  process.stdin.on('data', (chunk) => {
    stdinBuf += chunk;
    let idx;
    while ((idx = stdinBuf.indexOf('\n')) !== -1) {
      const line = stdinBuf.slice(0, idx).replace(/\r/g, '').trim();
      stdinBuf = stdinBuf.slice(idx + 1);
      if (!line) continue;
      // the ack: "the pipe is alive" (also for a line that is not valid) — naming its frame's msgId; a frame that asks for a
      // RECEIPT (`webui_receipt`, the person's CLI) gets it in its receipts file, never the replay buffer (lane human-cli r4)
      let msg = safeJsonParse(line);
      if (msg && typeof msg === 'object' && msg.type === 'webui_fence') { if (JOURNAL) sayFence(msg.id); continue; }   // B-54e3: a restoring hub's fence — never acked (the other chat wrappers' rule), never agy's
      const receipt = !!(msg && typeof msg === 'object' && msg.webui_receipt === true);
      if (receipt) delete msg.webui_receipt;
      const ack = { type: '_stdin_ack', timestamp: Date.now(), ...(msg && typeof msg === 'object' && (msg.msgId || msg.webui_msg_id) ? { msg_id: String(msg.msgId || msg.webui_msg_id) } : {}) };
      if (receipt) writeReceipt(ack);
      try { process.stdout.write(JSON.stringify(ack) + '\n'); } catch { }
      if (!msg || typeof msg !== 'object') { rejectStdinLine(line); continue; }
      if (msg.type === '_frame_file') { msg = loadFrameFile(msg); if (!msg) continue; }
      handleInput(msg).catch((err) => { notice('error', err.message, 'handler-error'); });
    }
  });
  // a RESUMED conversation is known before agy says anything; a new one is adopted from agy's first event
  if (resumeId) adoptConversation(resumeId, 'load');
  else record('config', { ...configSnapshot(), source: 'spawn' });
  if (own) notice('info', `Resumed in this conversation's own mode: ${own} (no mode was asked for this start).`, 'mode-resumed', { says: { code: 'agy-own-mode', mode: own } });
  markReadyDone = true;
  markReady?.();
}
boot();
