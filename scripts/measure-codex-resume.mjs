#!/usr/bin/env node
// THE CODEX RESUME MEASUREMENT (r12881 / 主开发 r12883, r12897 list A; lane lg-providers) — a MAINTAINER tool, never part of a gate and
// never run by the server; 主开发's to run, ALONE ON THE BOX. It answers what the tree does not know: how long the vendor program needs
// to answer a thread/resume of a history of a given size, whether it answers at all, how large its reply is, and what `excludeTurns`
// does to it. Its table decides whether data/bin/codex-chat-wrapper.js asks excludeTurns (EXCLUDE_TURNS_FROM): only where, at the
// measured version, the param is ACCEPTED, the reply with it still holds EVERY FIELD THE WRAPPER READS, and the reply SHRINKS.
//
//   node scripts/measure-codex-resume.mjs --out <table.json> [--codex <bin>] [--sizes 10,100,400,825] [--shapes tools,msg]
//
// ZERO VENDOR CALLS, by construction (the rules of scripts/measure-codex-protocol.mjs, less its sudo rung):
//  · the vendor program runs ONLY inside an EMPTY network namespace with its OWN pid namespace, ended with its handle by the kernel —
//    `unshare -rn --pid --fork --kill-child`, else `bwrap --unshare-net --unshare-pid --die-with-parent` (a resolver on TEST-NET-1);
//    NEITHER works ⇒ REFUSED by name (A1);
//  · its environment is a SHORT LIST, never the starter's own: PATH, HOME, CODEX_HOME, LANG, TMPDIR (the scratch), RUST_LOG (A7); HOME
//    and CODEX_HOME empty (no sign-in);
//  · strace in its seccomp-filter form (`--seccomp-bpf -f`: only the three traced calls stop — the times are not bent, A4), probed once
//    inside the runner; refused there ⇒ UNTRACED, said `traced: false` (the empty namespace is the proof; the trace is a belt). A
//    traced internet-family call that SUCCEEDED aborts the run before anything is written.
// THE BOX (A1, A3): never two vendor programs at once; each run ends by its stdin first, then its handle's exit awaited (bounded), then
// SIGKILL by the handle and its exit awaited again — and then NO DESCENDANT the run listed while it lived may still stand, or the measure
// STOPS BY NAME and starts no further run. Memory fences: under 24 GiB available before a size ⇒ stop with the rows it has; the last
// size's peak scaled by the sizes' ratio above half of what is available ⇒ stop («the next size is projected at N GiB»); under 16 GiB
// available WHILE a run lives ⇒ that run is ended at once by its handle and the measure stops (its row says so). Peak memory is the
// largest high-water mark among EVERY descendant of the handle (A2: bwrap, its inner process, strace, the Node launcher, the native
// program), with the command name that held it. The made history files live under a scratch folder of the measure's OWN, removed at
// its end (also on a failure); the table goes to --out (never the tree by default).
// ITS OWN READER (A5): a reply line above 64 MB is NOT parsed: while the resume ask is the only ask standing, it is that ask's answer —
// its bytes recorded, `parsed: false`, its fields and turns «not read at this size». A smaller line is parsed.
// THE MADE HISTORY (A6) — codex's own layout (CODEX_HOME/sessions/YYYY/MM/DD/rollout-<ts>-<uuid>.jsonl): one session_meta line, then
// turns repeated to the stated size. Each record's shape, and where it comes from:
//   session_meta, turn_context, event_msg task_started / token_count / task_complete, response_item message / reasoning /
//   function_call / function_call_output — the tree's fixture scripts/fixtures/codex-native-fork/rollout-2026-09-05T11-32-05-01a072d7-
//   92f1-7c20-987b-a96af83c2e76.jsonl (codex 0.153.4), fields kept to the ones a turn needs;
//   the person's message as response_item role «user» (the fixture's message shape, its role from knowledge, not measured).
//   compaction lines (`compacted`): the tree holds NO measured shape — not made; the table's note says «compaction lines: not measured».
// TWO SHAPES, each its own set of rows (主开发 r12916 R4): «tools» — a turn's bulk in its reasoning blob and its tool's output; «msg» — its
// bulk in the assistant's own message text (and one agent_message event, the fixture's event shape), the tool output short.
// The table proves the made history is READ AS TURNS: it records the turns MADE and, where the reply is parsed, the turns it CARRIES and
// their bytes; at the SMALLEST size of each shape, a reply carrying NO turns STOPS the measure by name («this version did not read the
// made history as turns»; r12916 R4: the turn count alone — a small reply beside a large file is a fact, not a fault).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync, execFileSync } from 'node:child_process';

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const OUT = opt('--out');
if (!OUT) { console.error('REFUSED: name the table\'s file with --out (the measure writes nothing into the tree by itself)'); process.exit(2); }
const SIZES_MB = (opt('--sizes') || '10,100,400,825').split(',').map(Number).filter((n) => n > 0).sort((a, b) => a - b);
const SHAPES = (opt('--shapes') || 'tools,msg').split(',').filter((x) => x === 'tools' || x === 'msg');
const MIN_AVAILABLE_GIB = 24, RUN_FLOOR_GIB = 16, PARSE_MAX_BYTES = 64 * 1048576, END_BOUND_MS = 10000;
// the fields the wrapper's reply reader takes (data/bin/codex-chat-wrapper.js updateMetaFromThread)
const READ_FIELDS = ['thread.id', 'thread.name', 'thread.source', 'thread.model', 'thread.modelProvider', 'thread.cwd', 'thread.agentPath', 'model', 'modelProvider', 'cwd', 'approvalPolicy', 'reasoningEffort', 'agentPath'];

const availGiB = () => { try { const m = /^MemAvailable:\s+(\d+) kB/m.exec(fs.readFileSync('/proc/meminfo', 'utf8')); return m ? Number(m[1]) / 1048576 : 0; } catch { return 0; } };
if (availGiB() < MIN_AVAILABLE_GIB) { console.error(`REFUSED: ${availGiB().toFixed(1)} GiB available, the measure needs ${MIN_AVAILABLE_GIB} GiB`); process.exit(2); }
let bin = opt('--codex');
if (!bin) { try { bin = execFileSync('sh', ['-c', 'command -v codex'], { encoding: 'utf8' }).trim(); } catch { } }
if (!bin) { console.error('REFUSED: no codex on PATH (pass --codex <bin>)'); process.exit(2); }

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-codex-resume-measure-'));
const cleanup = () => { try { fs.rmSync(scratch, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const HOME_DIR = path.join(scratch, 'home'), CODEX_HOME = path.join(scratch, 'codex-home'), TMP_DIR = path.join(scratch, 'tmp');
for (const d of [HOME_DIR, CODEX_HOME, TMP_DIR]) fs.mkdirSync(d, { recursive: true });
const env = { PATH: process.env.PATH || '/usr/bin:/bin', HOME: HOME_DIR, CODEX_HOME, LANG: 'C.UTF-8', TMPDIR: TMP_DIR, RUST_LOG: 'error' };   // A7: the short list

function noNetRunner() {   // A1: a pid namespace too, ended with its handle by the kernel; no sudo rung
  const UNSHARE = ['unshare', '-rn', '--pid', '--fork', '--kill-child', '--'];
  if (spawnSync(UNSHARE[0], [...UNSHARE.slice(1), 'true'], { env }).status === 0) return UNSHARE;
  const resolv = path.join(scratch, 'resolv.conf');
  fs.writeFileSync(resolv, 'nameserver 192.0.2.1\n');
  const BWRAP = ['bwrap', '--dev-bind', '/', '/', '--ro-bind', resolv, '/etc/resolv.conf', '--unshare-net', '--unshare-pid', '--die-with-parent', '--'];
  if (spawnSync(BWRAP[0], [...BWRAP.slice(1), 'true'], { env }).status === 0) return BWRAP;
  return null;
}
const NONET = noNetRunner();
if (!NONET) { console.error('REFUSED: no network-less runner here (unshare -rn --pid and bwrap --unshare-net --unshare-pid both refused) — never run with network'); process.exit(2); }
const version = (execFileSync(NONET[0], [...NONET.slice(1), bin, '--version'], { encoding: 'utf8', env, timeout: 60000 }).match(/(\d+\.\d+\.\d+)/) || [])[1] || null;
const straceBin = spawnSync('sh', ['-c', 'command -v strace'], { env }).stdout?.toString().trim() || '';
const STRACE = straceBin && spawnSync(NONET[0], [...NONET.slice(1), straceBin, '--seccomp-bpf', '-f', '-qq', '-e', 'trace=connect,sendto,sendmsg', '-o', path.join(scratch, 'probe.log'), 'true'], { env }).status === 0 ? straceBin : '';   // A4

/** the made history of ~`mb` MB in a shape → { threadId, file, bytes, turnsMade } (shapes: see the head) */
function makeHistory(mb, shape) {
  const threadId = crypto.randomUUID(), day = path.join(CODEX_HOME, 'sessions', '2026', '12', '12');
  fs.mkdirSync(day, { recursive: true });
  const file = path.join(day, `rollout-2026-12-12T10-00-00-${threadId}.jsonl`);
  const fd = fs.openSync(file, 'w');
  const ts = () => new Date().toISOString();
  const line = (type, payload) => JSON.stringify({ timestamp: ts(), type, payload }) + '\n';
  let bytes = 0, turnsMade = 0;
  const put = (s) => { fs.writeSync(fd, s); bytes += Buffer.byteLength(s); };
  put(line('session_meta', { id: threadId, session_id: threadId, timestamp: ts(), cwd: scratch, originator: 'vibespace-measure', cli_version: version || '0.0.0', source: 'vscode', model_provider: 'openai' }));
  const inMsg = shape === 'msg';
  const blob = crypto.randomBytes(6 * 1024).toString('base64'), output = 'o'.repeat(inMsg ? 64 : 24 * 1024), said = inMsg ? 'a'.repeat(24 * 1024) : '';
  while (bytes < mb * 1048576) {
    const turn = crypto.randomUUID(), call = `call_${turnsMade}`, meta = { turn_id: turn };
    put(line('event_msg', { type: 'task_started', turn_id: turn, started_at: Math.floor(Date.now() / 1000), model_context_window: 272000, collaboration_mode_kind: 'default' }));
    put(line('turn_context', { turn_id: turn, cwd: scratch, workspace_roots: [scratch], current_date: '2026-12-12', approval_policy: 'never', sandbox_policy: { type: 'read-only' }, model: 'gpt-measure', effort: 'medium', summary: 'auto' }));
    put(line('response_item', { type: 'message', id: `msg_${turnsMade}`, role: 'user', content: [{ type: 'input_text', text: `turn ${turnsMade}: look at the files and report` }], internal_chat_message_metadata_passthrough: meta }));
    put(line('response_item', { type: 'reasoning', id: `rs_${turnsMade}`, summary: [], encrypted_content: blob, internal_chat_message_metadata_passthrough: meta }));
    put(line('response_item', { type: 'function_call', id: `fc_${turnsMade}`, name: 'shell', arguments: JSON.stringify({ command: ['ls', '-la'] }), call_id: call, internal_chat_message_metadata_passthrough: meta }));
    put(line('response_item', { type: 'function_call_output', id: `fco_${turnsMade}`, call_id: call, output, internal_chat_message_metadata_passthrough: meta }));
    put(line('response_item', { type: 'message', id: `amsg_${turnsMade}`, role: 'assistant', content: [{ type: 'output_text', text: `turn ${turnsMade}: done ${said}` }], internal_chat_message_metadata_passthrough: meta }));
    if (inMsg) put(line('event_msg', { type: 'agent_message', message: `turn ${turnsMade}: done ${said}` }));
    put(line('event_msg', { type: 'token_count', info: null, rate_limits: null }));
    put(line('event_msg', { type: 'task_complete', turn_id: turn, last_agent_message: `turn ${turnsMade}: done` }));
    turnsMade++;
  }
  fs.closeSync(fd);
  return { threadId, file, bytes, turnsMade };
}

/** every descendant pid of `root` (its children's children, …) */
function descendants(root) {
  const out = [], stack = [root];
  while (stack.length) {
    const p = stack.pop();
    let kids = [];
    try { for (const t of fs.readdirSync(`/proc/${p}/task`)) { try { kids.push(...fs.readFileSync(`/proc/${p}/task/${t}/children`, 'utf8').trim().split(/\s+/).filter(Boolean).map(Number)); } catch { } } } catch { }
    for (const k of kids) { out.push(k); stack.push(k); }
  }
  return out;
}
const startOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ').pop().split(' ')[19]; } catch { return null; } };

class StopMeasure extends Error { }
let inetOk = 0, inet = 0;
/** one vendor program inside the namespace: initialize, then ONE thread/resume → the facts */
async function resumeOnce(h, excludeTurns) {
  const traceLog = path.join(scratch, `strace-${crypto.randomUUID()}.log`);
  const inner = STRACE ? [STRACE, '--seccomp-bpf', '-f', '-qq', '-e', 'trace=connect,sendto,sendmsg', '-o', traceLog, bin, 'app-server'] : [bin, 'app-server'];
  const child = spawn(NONET[0], [...NONET.slice(1), ...inner], { env, cwd: scratch, stdio: ['pipe', 'pipe', 'pipe'] });
  const childExit = new Promise((res) => child.on('exit', () => res(true)));
  const seen = new Map();   // pid → its start (every descendant the run listed while it lived)
  let peakKb = 0, peakBy = null, floorHit = null;
  const sample = () => {
    for (const pid of [child.pid, ...descendants(child.pid)]) {
      if (!seen.has(pid)) seen.set(pid, startOf(pid));
      try { const st = fs.readFileSync(`/proc/${pid}/status`, 'utf8'); const m = /^VmHWM:\s+(\d+) kB/m.exec(st); if (m && Number(m[1]) > peakKb) { peakKb = Number(m[1]); peakBy = (/^Name:\s+(.+)$/m.exec(st) || [])[1] || null; } } catch { }
    }
    const a = availGiB();
    if (a < RUN_FLOOR_GIB && !floorHit) { floorHit = a; try { child.kill('SIGKILL'); } catch { } }   // A3: ended at once by its handle
  };
  const sampler = setInterval(sample, 250);
  const parts = []; let partsLen = 0; const waiters = new Map(); let nextId = 1;
  child.stdout.on('data', (chunk) => {   // A5: one join a line; a line over 64 MB is never turned into a string
    let start = 0, i;
    while ((i = chunk.indexOf(10, start)) !== -1) {
      const piece = chunk.subarray(start, i), len = partsLen + piece.length; start = i + 1;
      if (len > PARSE_MAX_BYTES) {
        parts.length = 0; partsLen = 0;
        if (waiters.size === 1) { const [id, w] = [...waiters][0]; waiters.delete(id); w({ big: true, _bytes: len }); }   // the resume ask, the only one standing
        continue;
      }
      const whole = parts.length ? Buffer.concat([...parts, piece], len) : piece; parts.length = 0; partsLen = 0;
      let m = null; try { m = JSON.parse(whole.toString('utf8')); } catch { m = null; }
      if (m && m.id != null && waiters.has(m.id)) { const w = waiters.get(m.id); waiters.delete(m.id); w({ ...m, _bytes: len }); }
    }
    if (start < chunk.length) { const rest = chunk.subarray(start); parts.push(rest); partsLen += rest.length; }
  });
  child.stderr.on('data', () => { });
  const ask = (method, params, ms) => new Promise((res) => {
    const id = nextId++; const t = setTimeout(() => { waiters.delete(id); res({ timeout: true }); }, ms);
    waiters.set(id, (m) => { clearTimeout(t); res(m); });
    childExit.then(() => { if (waiters.has(id)) { waiters.delete(id); clearTimeout(t); res({ exited: true }); } });
    try { child.stdin.write(JSON.stringify({ id, method, params }) + '\n'); } catch { }
  });
  const init = await ask('initialize', { clientInfo: { name: 'vibespace-measure', version: '0' }, capabilities: { experimentalApi: true } }, 60000);
  try { child.stdin.write(JSON.stringify({ method: 'initialized' }) + '\n'); } catch { }
  const t0 = Date.now();
  const r = await ask('thread/resume', { threadId: h.threadId, cwd: scratch, ...(excludeTurns ? { excludeTurns: true } : {}) }, 60 * 60000);   // the measure's own bound: one hour
  const ms = Date.now() - t0;
  sample(); clearInterval(sampler);
  // A1: THE END — stdin first, the handle's exit awaited (bounded), then SIGKILL by the handle and its exit awaited again
  try { child.stdin.end(); } catch { }
  const gone = (p) => Promise.race([p, new Promise((res) => setTimeout(() => res(false), END_BOUND_MS))]);
  if (!(await gone(childExit))) { try { child.kill('SIGKILL'); } catch { } await gone(childExit); }
  await new Promise((res) => setTimeout(res, 300));
  const standing = [...seen].filter(([pid, start]) => start !== null && startOf(pid) === start).map(([pid]) => pid);
  if (standing.length) throw new StopMeasure(`a process of the run still stands after its end (pid ${standing.join(', ')}) — no further run is started`);
  if (STRACE && fs.existsSync(traceLog)) for (const l of fs.readFileSync(traceLog, 'utf8').split('\n')) { if (/AF_INET/.test(l) && /connect\(|sendto\(|sendmsg\(/.test(l)) { inet++; if (/= \d+$/.test(l.trim()) && !/= -1/.test(l)) inetOk++; } }
  if (floorHit !== null) throw Object.assign(new StopMeasure(`available memory fell to ${floorHit.toFixed(1)} GiB while the vendor program ran (floor ${RUN_FLOOR_GIB} GiB) — that run was ended by its handle`), { partial: { excludeTurns, ms, endedAtFloor: true } });
  const get = (o, p) => p.split('.').reduce((x, k) => (x && typeof x === 'object' ? x[k] : undefined), o);
  const result = r.result || null, parsed = !r.big;
  const turns = parsed && result && result.thread && Array.isArray(result.thread.turns) ? result.thread.turns : null;
  return {
    excludeTurns, ms, answered: !!result || !!r.big, parsed, timeout: !!r.timeout, exited: !!r.exited,
    error: r.error ? { code: r.error.code, message: String(r.error.message).slice(0, 300) } : null,
    replyBytes: r._bytes || null,
    turnsCarried: parsed ? (turns ? turns.length : 0) : 'not read at this size',
    turnsBytes: parsed ? (turns ? Buffer.byteLength(JSON.stringify(turns)) : 0) : 'not read at this size',
    fields: parsed && result ? READ_FIELDS.filter((p) => get(result, p) !== undefined) : 'not read at this size',
    peakMemMiB: Math.round(peakKb / 1024), peakHeldBy: peakBy,
    userAgent: init && init.result ? (init.result.userAgent || init.result.user_agent || null) : null,
  };
}

const rows = [];
let stopped = null;
try {
  for (const shape of SHAPES) {
    let last = null;
    for (const mb of SIZES_MB) {
      const a = availGiB();
      if (a < MIN_AVAILABLE_GIB) throw new StopMeasure(`${a.toFixed(1)} GiB available before the ${shape} ${mb} MB size (needs ${MIN_AVAILABLE_GIB} GiB)`);
      if (last) {
        const projected = (last.peakMiB / 1024) * (mb / last.mb);
        if (projected > a / 2) throw new StopMeasure(`the next size is projected at ${projected.toFixed(1)} GiB (the ${shape} ${last.mb} MB size peaked at ${(last.peakMiB / 1024).toFixed(1)} GiB) — over half of the ${a.toFixed(1)} GiB available`);
      }
      const h = makeHistory(mb, shape);
      let without, withEx;
      try {
        without = await resumeOnce(h, false);
        withEx = await resumeOnce(h, true);
      } catch (e) {
        if (e instanceof StopMeasure) rows.push({ shape, mb, historyBytes: h.bytes, turnsMade: h.turnsMade, without: without || null, stoppedHere: e.message, ...(e.partial ? { endedAtFloor: e.partial } : {}) });   // A3: the row says so
        throw e;
      } finally { try { fs.rmSync(h.file, { force: true }); } catch { } }
      if (inetOk > 0) { console.error(`ABORT: ${inetOk} internet-family call(s) SUCCEEDED inside the namespace — nothing written`); process.exit(1); }
      rows.push({ shape, mb, historyBytes: h.bytes, turnsMade: h.turnsMade, without, withExcludeTurns: withEx });
      console.log(`${shape} ${mb} MB history (${h.turnsMade} turns made): without excludeTurns ${without.answered ? `answered in ${without.ms} ms, ${without.replyBytes} B, ${without.turnsCarried} turns` : `NOT answered (${without.error ? without.error.message : without.timeout ? 'timeout' : without.exited ? 'the program ended' : '?'})`}, peak ${without.peakMemMiB} MiB (${without.peakHeldBy}) · with it ${withEx.answered ? `answered in ${withEx.ms} ms, ${withEx.replyBytes} B` : `NOT answered (${withEx.error ? withEx.error.message : withEx.timeout ? 'timeout' : withEx.exited ? 'the program ended' : '?'})`}, peak ${withEx.peakMemMiB} MiB (${withEx.peakHeldBy})`);
      if (mb === SIZES_MB[0] && without.parsed && !(without.turnsCarried > 0)) throw new StopMeasure(`this version did not read the made history as turns (${shape}: ${without.turnsCarried} turns carried of ${h.turnsMade} made)`);
      last = { mb, peakMiB: Math.max(without.peakMemMiB, withEx.peakMemMiB) };
    }
  }
} catch (e) {
  if (!(e instanceof StopMeasure)) throw e;
  stopped = e.message;
  console.error(`STOPPED: ${stopped}`);
}
// THE VERDICT (r12916 R4): over the rows whose WITHOUT reply was parsed — accepted, every field it holds kept by the WITH reply, smaller;
// a row whose WITHOUT reply was too large to parse is said «not read at this size» and fails nothing where its WITH reply was read and
// holds every field the parsed rows' replies held
const knownFields = [...new Set(rows.flatMap((r) => (r.without && Array.isArray(r.without.fields) ? r.without.fields : [])))];
for (const r of rows) {
  if (!r.withExcludeTurns) continue;
  const w = r.without, x = r.withExcludeTurns;
  const keeps = Array.isArray(w.fields) ? (Array.isArray(x.fields) && w.fields.every((f) => x.fields.includes(f))) : (Array.isArray(x.fields) && knownFields.length > 0 && knownFields.every((f) => x.fields.includes(f)));
  r.verdict = { accepted: x.answered && !x.error, keepsEveryReadField: keeps, shrinks: Number.isFinite(w.replyBytes) && Number.isFinite(x.replyBytes) && x.replyBytes < w.replyBytes, withoutRead: Array.isArray(w.fields) ? true : 'not read at this size' };
}
const verdictAll = !stopped && rows.length === SIZES_MB.length * SHAPES.length && rows.every((r) => r.verdict && r.verdict.accepted && r.verdict.keepsEveryReadField === true && r.verdict.shrinks);
const table = {
  _note: 'MEASURED by scripts/measure-codex-resume.mjs — never edited by hand. One row per made history size: thread/resume without and with excludeTurns inside an empty network and pid namespace, an empty CODEX_HOME, no sign-in, a short environment. `excludeTurnsUsable` is the wrapper\'s floor fact (主开发 r12883): accepted, every read field kept, the reply smaller — at every size. Compaction lines: not measured (the tree holds no measured shape).',
  codexVersion: version, measuredAt: new Date().toISOString().slice(0, 10), runner: NONET[0], traced: !!STRACE, network: { inet, inetOk }, shapes: SHAPES, sizesMb: SIZES_MB,
  readFields: READ_FIELDS, rows, stopped, excludeTurnsUsable: verdictAll,
};
fs.writeFileSync(OUT, JSON.stringify(table, null, 1) + '\n');
console.log(`written ${OUT} — excludeTurns usable at ${version}: ${verdictAll}${stopped ? ` (STOPPED: ${stopped})` : ''}`);
