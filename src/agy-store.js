'use strict';
// THE ANTIGRAVITY STORE, READ — PURE (lane agy-subagent-cards, 2026-10-21; the owner, in an Antigravity conversation:
// «使用子代理的时候怎么没有子代理卡片查看细节» / «子代理细节不在你设计的harness框架里吗？»). agy keeps every conversation ON DISK under
// the account's HOME root, <HOME>/.gemini/antigravity-cli/ (MEASURED on the owner's store 2026-10-21, agy 1.4.x — shapes only):
//   conversations/<id>.db       SQLite, table steps(idx, step_type, status, metadata, render_info, step_payload …): the
//                               blobs are protobuf wire format (field names unknown — pbTree below reads what is legible)
//   brain/<id>/.system_generated/logs/transcript.jsonl   ONE legible JSON line per step {step_index, source, type, status,
//                               created_at, content?, thinking?, tool_calls?[{name,args}], truncated_fields?} (append-once;
//                               transcript_full.jsonl = the same untruncated)
//   brain/<parent>/.system_generated/subagents/<sub>.json  {conversationId, subagentDescriptor{typeName, role}, state,
//                               spawnStepIndex (NOT unique — two subs of one call batch shared 187), workspaceUris}
//   brain/<recipient>/.system_generated/messages/<id>.json {id, sender, recipient, timestamp, renderDetails{messageTitle},
//                               content, sourceMetadata.tool{conversationId, stepIndex, toolCall{name, argumentsJson}}} — a
//                               message lives in its RECIPIENT's dir: the parent's TASK for a sub in brain/<sub>/…
//                               (invoke_subagent, stepIndex = the parent's spawning step — UNIQUE per sub), the sub's ANSWER
//                               (send_message) in brain/<parent>/…
// The invoke_subagent tool's own output is only «Created the following subagent: {conversationId, …}» — agy's subagents
// run ASYNC; the answer arrives minutes later as a message, and the sub's state stays SUBAGENT_STATE_ALIVE after it.
// This module PARSES those shapes (text / bytes in, plain rows out — no fs, no sqlite): the machine that holds the store
// does the I/O (data/bin/agy-wrapper.js tails it; the hub's helper door reads a finished sub's transcript), both through
// THESE functions. THE TOKEN LAW: the login file (antigravity-oauth-token) is never a store read — storeReadable refuses
// its name anywhere in a path, and no path this module builds can name it (test-vault-law's control).

const { decodeScalar, normalizeAgyToolArgs } = require('./agy-tool-args.js'); // lane agy-card-details: THE one arg normalizer (JSON-scalar decode + canonical aliases), shared with the wrapper
const TOKEN_FILE = 'antigravity-oauth-token';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isId = (s) => typeof s === 'string' && UUID.test(s);
const SG = '.system_generated';
const ID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const SUMMARIES = 'conversation_summaries.db'; // the store's INDEX: one row per conversation (title, last write, workspace) — never a transcript
const READABLE = [
  new RegExp(`^${SUMMARIES.replace('.', '\\.')}$`),
  new RegExp(`^conversations/${ID}\\.db$`),
  new RegExp(`^brain/${ID}/\\${SG}/(subagents|messages)$`),
  new RegExp(`^brain/${ID}/\\${SG}/(subagents|messages)/[\\w.-]{1,80}\\.json$`),
  new RegExp(`^brain/${ID}/\\${SG}/logs/transcript(_full)?\\.jsonl$`),
];
/** May the store reader open `rel` (a path RELATIVE to <HOME>/.gemini/antigravity-cli)? Only the store's own shapes
 *  above; never the login file, by its name anywhere in the path; never a `..`. */
function storeReadable(rel) {
  const p = String(rel == null ? '' : rel);
  if (!p || p.includes(TOKEN_FILE) || p.split(/[\\/]/).some((seg) => seg === '..' || seg === '.')) return false;
  return READABLE.some((re) => re.test(p));
}
/** A conversation's store paths, relative to the root ('/'-joined; null for an id that is not a conversation id). */
function storePaths(id) {
  if (!isId(id)) return null;
  return {
    db: `conversations/${id}.db`,
    subagents: `brain/${id}/${SG}/subagents`,
    messages: `brain/${id}/${SG}/messages`,
    transcript: `brain/${id}/${SG}/logs/transcript.jsonl`,
    transcriptFull: `brain/${id}/${SG}/logs/transcript_full.jsonl`,
  };
}

const str = (v) => (typeof v === 'string' ? v : '');
const clip = (s, n) => { const t = str(s); return t.length > n ? t.slice(0, n) + '…' : t; };
/** THE ONE RULE OF WHOSE ROW IT IS (主开发 r15139 / r15150, report fb-17e12f6c47): THE LIST hides an index row — a sub-agent's, no conversation
 *  of its own — when its depth is above nought OR its agent is «self», and for nothing else. «self» is the vendor's own word for the built-in
 *  clone of the calling agent and a workflow's default worker, whose row (REPORTED, not measured here) says depth 0 and no parent. Two rows STAY,
 *  each a thing nobody measured, since hiding one would lose a person's conversation: any OTHER agent's name (a person can start with a named
 *  agent), and depth 0 with a PARENT named (a conversation branched in the vendor's own window may name its source). `subAgentRow` over a row,
 *  `summarySql` in the statement (the list is cut at 500: a sub-agent cut after it pushed a conversation out); the mover has its own rule of a
 *  row that names a parent and asks `selfRow` here. The agent's name is asked for only where THIS index has the column (`COLUMNS_SQL` first: an
 *  older program's index reads as before). */
const SELF_AGENT = 'self';
const selfRow = (row) => !!row && row.agent_name === SELF_AGENT;
const subAgentRow = (row) => !!row && (Number(row.nesting_depth) > 0 || selfRow(row));
const OWN_ROW = { nesting_depth: 'COALESCE(nesting_depth, 0) <= 0', agent_name: `COALESCE(agent_name, '') <> '${SELF_AGENT}'` };   // the same rule, a clause a column: an empty cell (NULL) hides nothing
const COLUMNS_SQL = 'PRAGMA table_info(conversation_summaries)';
const ruleColumns = (table) => Object.keys(OWN_ROW).filter((c) => c === 'nesting_depth' || (table || []).some((x) => x && x.name === c));   // table = COLUMNS_SQL's rows
/** What a conversation's ROW in a list needs, never its content (`table` = COLUMNS_SQL's rows). */
const summarySql = (table) => `SELECT conversation_id, title, last_modified_time, workspace_uris, ${ruleColumns(table).join(', ')} FROM conversation_summaries WHERE ${ruleColumns(table).map((c) => OWN_ROW[c]).join(' AND ')} ORDER BY last_modified_time DESC LIMIT 500`;
/** …and one row's own cells for the mover: the rule's, and the parent it names. */
const ruleSql = (table) => `SELECT parent_conversation_id, ${ruleColumns(table).join(', ')} FROM conversation_summaries WHERE conversation_id = ?`;
/** One index row → {id, title, at (ms), cwd} | null (PURE): a sub-agent's row is never a conversation of its own;
 *  `last_modified_time` is agy's `2026-10-30 08:58:46.926677824+00:00` (nanoseconds, a space); `workspace_uris` a
 *  JSON array of file:// URIs — the first one is the conversation's folder. */
function summaryRowOf(row) {
  if (!row || !isId(row.conversation_id) || subAgentRow(row)) return null;
  const at = Date.parse(str(row.last_modified_time).trim().replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1'));
  let cwd = '';
  try { const u = (JSON.parse(str(row.workspace_uris)) || [])[0]; if (typeof u === 'string' && u.startsWith('file://')) cwd = decodeURIComponent(new URL(u).pathname); } catch { cwd = ''; }
  return { id: row.conversation_id, title: clip(str(row.title).replace(/\s+/g, ' ').trim(), 200), at: Number.isFinite(at) ? at : null, cwd };
}
const parseJson = (t, f = null) => { try { return JSON.parse(t); } catch { return f; } };
const timeOf = (iso) => { const n = Date.parse(str(iso)); return Number.isFinite(n) ? n : null; };

// ── THE WIRE READER (the db's blobs) ──
/** Protobuf bytes → [{f, wt, v}]: v = a Number (varint), a Uint8Array (length-delimited) or null (fixed32/64, skipped).
 *  Throws on a malformed buffer (a blob that is not a message). */
function pbFields(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  const out = [];
  let i = 0;
  const varint = () => {
    let v = 0, mul = 1;
    for (let n = 0; n < 10; n++) {
      if (i >= b.length) throw new Error('pb: truncated varint');
      const x = b[i++];
      v += (x & 0x7f) * mul; mul *= 128;
      if (!(x & 0x80)) return v;
    }
    throw new Error('pb: varint too long');
  };
  while (i < b.length) {
    const key = varint(), f = Math.floor(key / 8), wt = key % 8;
    if (f < 1) throw new Error('pb: field 0');
    if (wt === 0) out.push({ f, wt, v: varint() });
    else if (wt === 2) { const n = varint(); if (i + n > b.length) throw new Error('pb: length past the end'); out.push({ f, wt, v: b.subarray(i, i + n) }); i += n; }
    else if (wt === 1 || wt === 5) { i += wt === 1 ? 8 : 4; if (i > b.length) throw new Error('pb: fixed past the end'); out.push({ f, wt, v: null }); }
    else throw new Error(`pb: wire type ${wt}`);
  }
  return out;
}
const UTF8 = typeof TextDecoder === 'function' ? new TextDecoder('utf-8', { fatal: true }) : null;
/** A length-delimited value as TEXT, or null: valid UTF-8, no control byte but \t \n \r, and never STARTING with one (a
 *  nested message's tag byte — render_info's summary {1: "…"} reads "\n\"…" as a string otherwise; measured). */
function legible(u8) {
  if (!UTF8 || !u8.length) return null;
  let s;
  try { s = UTF8.decode(u8); } catch { return null; }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s) || /^[\t\n\r]/.test(s)) return null;
  return s;
}
/** The legible TREE: [{f, kind: 'varint'|'str'|'msg'|'bytes'|'fixed', v, kids?}] — a length-delimited value is a string
 *  when legible, else a nested message when it parses, else bytes. */
function pbTree(bytes, depth = 0) {
  return pbFields(bytes).map(({ f, wt, v }) => {
    if (wt === 0) return { f, kind: 'varint', v };
    if (wt !== 2) return { f, kind: 'fixed', v: null };
    const s = legible(v);
    if (s !== null) return { f, kind: 'str', v: s };
    if (depth < 16) { try { return { f, kind: 'msg', v: null, kids: pbTree(v, depth + 1) }; } catch { /* bytes */ } }
    return { f, kind: 'bytes', v: v.length };
  });
}
/** Every node at a dotted field path ('20.7' = field 20's field 7), in order. */
function pbAll(tree, dotted) {
  let level = Array.isArray(tree) ? tree : [];
  const steps = String(dotted).split('.').map(Number);
  for (let k = 0; k < steps.length; k++) {
    const hits = level.filter((n) => n.f === steps[k]);
    if (k === steps.length - 1) return hits;
    level = hits.flatMap((n) => n.kids || []);
  }
  return [];
}
const pbStr = (tree, dotted) => { const n = pbAll(tree, dotted).find((x) => x.kind === 'str'); return n ? n.v : ''; };
const pbNum = (tree, dotted) => { const n = pbAll(tree, dotted).find((x) => x.kind === 'varint'); return n ? n.v : null; };
/** Every legible string of a blob with its field path — what the report calls «legible». */
function pbStrings(bytes) {
  const out = [];
  const walk = (nodes, pre) => { for (const n of nodes) { const p = pre ? `${pre}.${n.f}` : String(n.f); if (n.kind === 'str') out.push({ path: p, text: n.v }); else if (n.kids) walk(n.kids, p); } };
  try { walk(pbTree(bytes), ''); } catch { /* not a message */ }
  return out;
}

// the db's step_type / status integers (MEASURED: a 231-step parent + a 23-step sub, cross-read against the same steps'
// transcript lines): 14 USER_INPUT · 15 PLANNER_RESPONSE · 23 CHECKPOINT · 101 SYSTEM_MESSAGE · 132 GENERIC (a tool's
// result); status 3 DONE · 5 DONE (every step before the first CHECKPOINT — the transcript says DONE) · 7 ERROR. The db row
// is UPDATED in place (a background command the transcript froze as RUNNING reads DONE there).
const DB_STEP_TYPES = Object.freeze({ 14: 'USER_INPUT', 15: 'PLANNER_RESPONSE', 23: 'CHECKPOINT', 101: 'SYSTEM_MESSAGE', 132: 'GENERIC' });
const DB_STATUS = Object.freeze({ 3: 'DONE', 5: 'DONE', 7: 'ERROR' });
const SOURCE_OF = Object.freeze({ USER_INPUT: 'USER_EXPLICIT', PLANNER_RESPONSE: 'MODEL', GENERIC: 'MODEL', CHECKPOINT: 'SYSTEM', SYSTEM_MESSAGE: 'SYSTEM' });
/** A db steps row {idx, step_type, status, metadata, render_info, step_payload} → the transcript-shaped step (the same
 *  shape transcriptStepOf answers) + the render words only the db carries (verb «Ran», summary, terminal command). The
 *  field paths are the measured ones: payload 5 = metadata (5.1 = created {1 s, 2 ns}), 20 = a planner response
 *  {1 text, 3 thinking, 7 tool call {1 id, 2 name, 3 argsJson}}, 114 = a message {1 text}, 140.2 = a tool result
 *  {1 output}; render_info {5 verb, 6 icon, 7 category, 9.1 summary, 10.3 terminal {1 command, 3 exit code}}. */
function dbStepOf(row) {
  const r = row || {};
  const tree = (b) => { try { return b ? pbTree(b) : []; } catch { return []; } };
  const pay = tree(r.step_payload), meta = tree(r.metadata), ren = tree(r.render_info);
  const type = DB_STEP_TYPES[Number(r.step_type)] || `STEP_TYPE_${Number(r.step_type)}`;
  const sec = pbNum(meta, '1.1') ?? pbNum(pay, '5.1.1'), ns = pbNum(meta, '1.2') ?? pbNum(pay, '5.1.2') ?? 0;
  const calls = pbAll(pay, '20.7').map((n) => ({ name: pbStr(n.kids || [], '2'), args: parseJson(pbStr(n.kids || [], '3'), {}) || {} })).filter((c) => c.name);
  const text = type === 'GENERIC' ? pbStr(pay, '140.2.1') : (pbStr(pay, '20.1') || pbStr(pay, '20.8') || pbStr(pay, '114.1'));
  return {
    idx: Number(r.idx), source: SOURCE_OF[type] || 'MODEL', type, status: DB_STATUS[Number(r.status)] || `STATUS_${Number(r.status)}`,
    at: sec != null ? sec * 1000 + Math.floor(ns / 1e6) : null,
    content: type === 'USER_INPUT' ? wordsSent(text) : text, thinking: pbStr(pay, '20.3'), toolCalls: calls,
    verb: pbStr(ren, '5') || pbStr(pay, '140.2.3.5'), summary: pbStr(ren, '9.1') || pbStr(pay, '140.2.3.9.1'),
    command: pbStr(ren, '10.3.1'), exitCode: pbNum(ren, '10.3.3'),
  };
}

// ── THE TRANSCRIPT (legible) ──
/** THE WORDS THAT WERE SENT, OUT OF THE SHELL THAT agy PUTS ROUND THEM (row B-333c; 主开发 r20277, r20278; seen with agy 1.6.7 in January 2027): `<USER_REQUEST>` round the words, and behind it what it tells its model beside them, `<ADDITIONAL_METADATA>` and, where a setting was changed, `<USER_SETTINGS_CHANGE>`.
 *  None of that is anybody's words; left on, no message of ours was known again in its step, and each stood twice. The end of the words is the LAST `</USER_REQUEST>` with nothing but such blocks behind it, for somebody may have written one into them. A step that agy cut short has no end. One with no shell (an older agy) is as it was. PURE */
const REQUEST = '</USER_REQUEST>';
function onlyBeside(t) { for (let s = t.trim(); s;) { const m = /^<([A-Z][A-Z0-9_]*)>/.exec(s), end = m ? s.indexOf(`</${m[1]}>`) : -1; if (!m) return false; if (end < 0) return true; s = s.slice(end + m[1].length + 3).trim(); } return true; }
function wordsSent(content) {
  const t = str(content), m = /^\s*<USER_REQUEST>\n?/.exec(t); if (!m) return t; const s = t.slice(m[0].length);
  for (let i = s.lastIndexOf(REQUEST); i >= 0; i = i ? s.lastIndexOf(REQUEST, i - 1) : -1) if (onlyBeside(s.slice(i + REQUEST.length))) return s.slice(0, i).replace(/\n$/, '');
  return s;
}
/** One transcript.jsonl line (text or parsed) → the step, or null. */
function transcriptStepOf(line) {
  const r = typeof line === 'string' ? parseJson(line) : line;
  if (!r || typeof r !== 'object' || !Number.isFinite(Number(r.step_index))) return null;
  return {
    idx: Number(r.step_index), source: str(r.source), type: str(r.type), status: str(r.status), at: timeOf(r.created_at),
    content: r.type === 'USER_INPUT' ? wordsSent(r.content) : str(r.content), thinking: str(r.thinking),
    toolCalls: (Array.isArray(r.tool_calls) ? r.tool_calls : []).filter((c) => c && c.name).map((c) => ({ name: String(c.name), args: c.args && typeof c.args === 'object' ? c.args : {} })),
    error: r.error ? clip(typeof r.error === 'string' ? r.error : JSON.stringify(r.error), 400) : '',
    truncated: Array.isArray(r.truncated_fields) ? r.truncated_fields.map(String) : [],
  };
}
/** A tool result's text without agy's «Created At: …\nCompleted At: …\n» head. */
function resultBody(text) { return str(text).replace(/^Created At: [^\n]*\n(?:Completed At: [^\n]*\n)?/, ''); }
/** «[Message] timestamp=… sender=<id> priority=… content=<text>» (a delivered message inside a SYSTEM_MESSAGE) → parts. */
function deliveredMessageOf(text) {
  const m = /\[Message\] timestamp=(\S+) sender=(\S+) priority=(\S+) content=([\s\S]*)$/.exec(str(text));
  if (!m) return null;
  return { at: timeOf(m[1]), sender: m[2], content: m[4].replace(/\n*<\/SYSTEM_MESSAGE>\s*$/, '') };
}

/** THE ONE tool → ACP kind mapping (the wrapper's tool rows and a sub's timeline). */
function kindOfTool(name) {
  const n = String(name || '').toLowerCase();
  if (/command|shell|terminal/.test(n)) return 'execute';
  if (/write|edit|replace|create|patch/.test(n)) return 'edit';
  if (/view|read|list|grep|find|search|glob/.test(n)) return /search|grep|find|glob/.test(n) ? 'search' : 'read';
  if (/fetch|browser|url|web/.test(n)) return 'fetch';
  return 'other';
}
const clipArgs = (args, n = 400) => Object.fromEntries(Object.entries(args || {}).slice(0, 12).map(([k, v]) => [k, typeof v === 'string' ? clip(v, n) : v]));
const WRITE_TOOLS = /^(write_file|write_to_file|edit_file|replace_file_content|multi_replace_file_content|create_file)$/;
const pathArg = (a) => str(decodeScalar(a && (a.Path || a.TargetFile || a.AbsolutePath || a.path || a.file_path))); // lane agy-card-details: the store road's value is a JSON-encoded string — a quoted path broke the artifacts reader

/** WHICH CALL A RESULT IS OF. agy's transcript names none: a planner's answer has its calls, and each GENERIC step behind it is the result of the next one, in the calls' order (1.5.25's measured shape). But a call may have NO result: a person stops the turn, and the next line is what they
 *  typed (seen in real transcripts, mostly with the planner's step DONE, 主开发 r19974). Such a call is over with its turn: carried on, it took the next turn's first result, and every tool's card behind it had the name and the arguments of the one before.
 *  (That a result came BEHIND what they typed, while a tool still ran, was looked for in real transcripts on 2027-01-01 and not seen: 主开发 r20076. Seen one day, a result in front of the next planner's answer would be that tool's.) `pending`: the calls with no result yet, in
 *  order, the reader's own; `calls`: what stands there for this step's (none: the calls themselves) → a GENERIC step's call, or null. THE ONE PLACE that pairs them, for a chat's older steps, its helpers' starts and a helper's own view */
function callFor(pending, step, calls = null) {
  if (step.type === 'PLANNER_RESPONSE') pending.push(...(calls || step.toolCalls || [])); else if (step.type === 'USER_INPUT') pending.length = 0; else if (step.type === 'GENERIC') return pending.shift() || null;
  return null;
}

/** A sub's step → the ACP journal records its virtual session draws (the SAME records the parent's chat reads, so the
 *  view is the ACP normalizer's). `st` carries the open tool calls across steps ({pending: []}); `ctx` = {subId,
 *  parentId, parentName, max, maxSide}: the journal's budget — a message's text clips at `max`, a tool's output / a
 *  thought at `maxSide` (1500), an argument at 400 (the full text stays in the store; measured: 23 steps ≈ 26 KB). */
function stepRecords(step, st, ctx = {}) {
  if (!step) return [];
  const sub = String(ctx.subId || 'sub'), max = Number(ctx.max) || 4000, side = Math.min(max, Number(ctx.maxSide) || 1500); // side = a tool's output, a thought
  const id = `${sub}:${step.idx}`;
  const out = [];
  const upd = (u) => out.push({ type: 'acp', kind: 'update', update: u });
  const open = st.pending || (st.pending = []);
  if (step.type === 'SYSTEM_MESSAGE' || step.type === 'USER_INPUT') {
    if (step.type === 'USER_INPUT') { for (const toolCallId of open) upd({ sessionUpdate: 'tool_call_update', toolCallId, status: 'failed' }); callFor(open, step); }   // (its card is there already: it never ended)
    const d = step.type === 'SYSTEM_MESSAGE' ? deliveredMessageOf(step.content) : null;
    if (d) {
      const from = d.sender === ctx.parentId ? (ctx.parentName || 'Parent Agent') : `${d.sender.slice(0, 8)}`;
      out.push({ type: 'acp', kind: 'user', msgId: id, peer: { name: from, kind: 'peer', body: clip(d.content, max) }, content: [{ type: 'text', text: clip(d.content, max) }] });
    } else if (step.type === 'USER_INPUT') out.push({ type: 'acp', kind: 'user', msgId: id, content: [{ type: 'text', text: clip(step.content, max) }], replay: true });   // read from agy's store: its id, not one VibeSpace sent
    else out.push({ type: 'acp', kind: 'notice', level: 'info', text: clip(step.content, Math.min(max, 600)), noticeKind: 'agy-system' });
    return out;
  }
  if (step.type === 'PLANNER_RESPONSE') {
    if (step.thinking) upd({ sessionUpdate: 'agent_thought_chunk', messageId: `${id}:t`, content: { type: 'text', text: clip(step.thinking, side) } });
    if (step.content) upd({ sessionUpdate: 'agent_message_chunk', messageId: id, content: { type: 'text', text: clip(step.content, max) } });
    callFor(open, step, step.toolCalls.map((c, k) => `${id}:${k}`));
    step.toolCalls.forEach((c, k) => {
      const toolCallId = `${id}:${k}`;
      upd({ sessionUpdate: 'tool_call', toolCallId, title: c.name, kind: kindOfTool(c.name), status: 'in_progress', rawInput: clipArgs(normalizeAgyToolArgs(c.args)) }); // lane agy-card-details: ONE card shape (Path→file_path, StartLine→offset, CommandLine→command, toolSummary→summary)
    });
    return out;
  }
  if (step.type === 'GENERIC') {
    const toolCallId = callFor(open, step);
    const status = step.status === 'ERROR' ? 'failed' : step.status === 'RUNNING' ? 'in_progress' : 'completed';
    const body = resultBody(step.content) || step.error;
    const content = body ? [{ type: 'content', content: { type: 'text', text: clip(body, side) } }] : undefined;
    if (toolCallId) upd({ sessionUpdate: 'tool_call_update', toolCallId, status, ...(content ? { content } : {}) });
    else upd({ sessionUpdate: 'tool_call', toolCallId: id, title: step.verb || 'result', kind: 'other', status, ...(content ? { content } : {}) });
    return out;
  }
  if (step.type === 'CHECKPOINT') return out;
  if (step.content) out.push({ type: 'acp', kind: 'notice', level: 'info', text: `${step.type}: ${clip(step.content, 300)}`, noticeKind: 'agy-system' });
  return out;
}
/** THE SENTINEL an ended sub's unfinished tool card carries (lane agy-card-details, gap 5): a sub killed / stopped
 *  mid-step left tool calls with no result — they spun «运行中» for ever. The renderer (src/lib/helper-ask.js
 *  isSubTerminated) turns this exact text into the localized «terminated with the subagent». */
const SUB_TERMINATED = '@@agy-subagent-terminated@@';
/** The closing records for a sub that ENDED with tool calls still open (`st.pending`): each is a `tool_call_update`
 *  status 'failed' carrying the sentinel — never left in_progress. Empties `st.pending`. */
function closePendingRecords(st) {
  const ids = st && Array.isArray(st.pending) ? st.pending.splice(0) : [];
  return ids.map((toolCallId) => ({ type: 'acp', kind: 'update', update: { sessionUpdate: 'tool_call_update', toolCallId, status: 'failed', content: [{ type: 'content', content: { type: 'text', text: SUB_TERMINATED } }] } }));
}
/** The files a step's tool calls WROTE (paths) — the card's list and the helper door's artifacts. */
function writesOf(step) { return (step && step.toolCalls || []).filter((c) => WRITE_TOOLS.test(c.name)).map((c) => pathArg(c.args)).filter(Boolean); }
/** A transcript line as the ACP records the artifacts reader understands (a write = a `diff` block naming its path). */
function artifactRecordsOf(line) {
  const step = transcriptStepOf(line);
  if (!step) return [];
  return step.toolCalls.map((c, k) => ({ c, k })).filter(({ c }) => WRITE_TOOLS.test(c.name) && pathArg(c.args)).map(({ c, k }) => {
    const a = normalizeAgyToolArgs(c.args); // lane agy-card-details: decode the store's JSON-encoded args (the path + the content)
    const newText = typeof a.Content === 'string' ? a.Content : typeof a.ReplacementContent === 'string' ? a.ReplacementContent : typeof a.Replacement === 'string' ? a.Replacement : '';
    const edit = !/^write|^create/.test(c.name);
    // the id names the step, the call AND the path: two subs' writes at the same step index never fold into one row
    return { type: 'acp', kind: 'update', update: { sessionUpdate: 'tool_call', toolCallId: `${step.idx}:${k}:${pathArg(a)}`, title: c.name, kind: 'edit', status: 'completed', content: [{ type: 'diff', path: pathArg(a), oldText: edit ? '' : null, newText }] } };
  });
}

// ── THE CONVERSATION'S OWN HISTORY (lane agy-harness-fixes, bug 1) ──
// The wrapper's journal is an 800 KB ring (agy-wrapper MAX_BUFFER): a long conversation's early steps fall out of it, and
// the history the hub rebuilds stopped there («没有更早的消息» with only the tail). agy keeps EVERY step from 0 in its own
// transcript.jsonl; the steps BEFORE the ring's first one are drawn from it, as the records the LIVE journal writes for
// them (the wrapper's keys: `<conversation>:<step_index>` for a message and a tool row — the stream's step_index IS the
// transcript's, measured by lane agy-card-details — so an invoke_subagent row links its card exactly as a live one).
const VS_CONTEXT = /^<vibespace-context>\n[\s\S]*?\n<\/vibespace-context>\n/;
const isNudge = (t) => /^<vibespace-reminder>/.test(str(t));
/** A USER_INPUT step's text as the person typed it (the wrapper's own task-context prefix stripped); '' = not the
 *  person's (the stop-time nudge — the live journal never shows it either). */
function userTextOf(step) { const t = str(step && step.content); return isNudge(t) ? '' : t.replace(VS_CONTEXT, ''); }
/** IS THIS STEP THAT MESSAGE, by its words (for a wrapper that did not say which step a message became)? What another agent sent stands under the line that the wrapper writes over it (`peer`); a step that agy cut short (`truncated_fields`) is known by how it begins; `short`: the words as the wrapper's list of waiting messages has another agent's, their first 120 characters in one line. PURE */
function saysIt(step, words, { peer = false, short = false } = {}) {
  const t = userTextOf(step), said = (peer ? (/^[^\n]*:\n([\s\S]*)$/.exec(t) || [])[1] || '' : t).trim();
  if (short) { const s = said.replace(/\s+/g, ' '); return !!s && (s.length > 120 ? `${s.slice(0, 119)}…` : s) === words; }
  return !!said && !!words && (said === words || (step.truncated.includes('content') && said.length > 200 && words.startsWith(said.slice(0, 200))));
}
/** WHEN THE CONVERSATION WAS LAST ASKED SOMETHING, as agy's own transcript keeps it (主开发 r15169 (c)): its newest USER_INPUT step with words of
 *  its own (agy's stop-time nudge has none) → that step's instant (ms) | null (none in these lines). Only a line that names the type is
 *  parsed: a long turn's tool lines cost nothing. PURE. */
function lastUserInputAt(lines) {
  for (let i = (Array.isArray(lines) ? lines.length : 0) - 1; i >= 0; i--) {
    if (!String(lines[i]).includes('USER_INPUT')) continue;
    const st = transcriptStepOf(lines[i]);
    if (st && st.type === 'USER_INPUT' && userTextOf(st).trim()) return st.at || null;
  }
  return null;
}
/** Steps (transcriptStepOf) → the ACP journal records the live wrapper writes for them: a USER_INPUT = the user's
 *  bubble, a delivered [Message] = a peer bubble, a PLANNER_RESPONSE's text = the agent message (its thinking and its
 *  tool calls are not journaled live — the calls become rows at their GENERIC step, the stream's tool step), a GENERIC
 *  = the tool row + its result; anything else draws nothing. Every record carries its step's `ts`. `max` clips a
 *  message, `maxSide` a tool's output (the live journal's 20 000). `callOf`: of some steps alone, each result's call as it was paired over all of them (`callFor`). */
function conversationRecords(steps, { convId, max = 100000, maxSide = 20000, callOf = null } = {}) {
  const out = [], pending = [];
  for (const step of steps || []) {
    if (!step) continue;
    const key = `${convId}:${step.idx}`, ts = step.at ? new Date(step.at).toISOString() : null, its = callOf ? callOf.get(step) || null : callFor(pending, step);
    if (step.type === 'USER_INPUT') { const text = userTextOf(step); if (text) out.push({ ts, type: 'acp', kind: 'user', msgId: key, content: [{ type: 'text', text: clip(text, max) }], peer: null, replay: true, conv: convId }); continue; }
    if (step.type === 'SYSTEM_MESSAGE') {
      const d = deliveredMessageOf(step.content);
      if (d) out.push({ ts, type: 'acp', kind: 'user', msgId: key, peer: { name: d.sender.slice(0, 8), kind: 'peer', body: clip(d.content, max) }, content: [{ type: 'text', text: clip(d.content, max) }] });
      continue;
    }
    if (step.type === 'PLANNER_RESPONSE') {
      if (step.content) out.push({ ts, type: 'acp', kind: 'update', sessionId: convId, update: { sessionUpdate: 'agent_message_chunk', messageId: key, content: { type: 'text', text: clip(step.content, max) } } });
      continue;
    }
    if (step.type === 'GENERIC') {
      const c = its || { name: step.verb || 'tool', args: {} };
      const status = step.status === 'ERROR' ? 'failed' : step.status === 'RUNNING' ? 'in_progress' : 'completed';
      const body = resultBody(step.content) || step.error;
      out.push({ ts, type: 'acp', kind: 'update', sessionId: convId, update: { sessionUpdate: 'tool_call', toolCallId: key, title: c.name, kind: kindOfTool(c.name), status: 'in_progress', rawInput: clipArgs(normalizeAgyToolArgs(c.args), max) } });
      out.push({ ts, type: 'acp', kind: 'update', sessionId: convId, update: { sessionUpdate: 'tool_call_update', toolCallId: key, status, ...(body ? { content: [{ type: 'content', content: { type: 'text', text: clip(body, maxSide) } }] } : {}) } });
    }
  }
  return out;
}
/** The ring's first step: the lowest `<convId>:<n>` a message / tool row of `records` names (Infinity = none), and how
 *  many of the person's bubbles stand before that row (their USER_INPUT steps are already in the ring). */
function ringStart(records, convId) {
  const re = new RegExp(`^${String(convId).replace(/[^0-9a-fA-F-]/g, '')}:(\\d{1,7})$`);
  let first = Infinity, firstAt = -1;
  (records || []).forEach((r, i) => {
    const u = r && r.kind === 'update' && r.update;
    const m = u && re.exec(String(u.messageId || u.toolCallId || ''));
    if (!m) return;
    first = Math.min(first, Number(m[1]));
    if (firstAt < 0) firstAt = i;
  });
  const head = firstAt < 0 ? (records || []) : records.slice(0, firstAt);
  return { first, leadUsers: head.filter((r) => r && r.kind === 'user' && !r.peer).length };
}
/** THE SPLICE: `records` (the ring) with the transcript's steps that come BEFORE it prepended — none when the ring holds
 *  the conversation's start. The cut: the ring's first step, or (the ring opens with the person's own bubbles) the first
 *  of those bubbles' USER_INPUT steps. → {records, prepended (records added), cut (the first step NOT prepended)}. */
/** THE CUT a splice prepends below (the first step NOT prepended): the ring's first step, or — the ring opens with the person's
 *  own bubbles — the first of those bubbles' USER_INPUT steps (-1: fewer kept than the ring shows). B-299b A1 r5: the warm's
 *  spawn scan reads the SAME cut — never a row the history does not draw. */
function spliceCut(records, steps, convId) {
  const { first, leadUsers } = ringStart(Array.isArray(records) ? records : [], convId);
  if (!leadUsers) return first;
  const users = (Array.isArray(steps) ? steps : []).filter((s) => s && s.idx < first && s.type === 'USER_INPUT' && userTextOf(s)).sort((a, b) => a.idx - b.idx);
  return users.length >= leadUsers ? users[users.length - leadUsers].idx : -1;
}
function historySplice(records, steps, convId) {
  const list = Array.isArray(records) ? records : [];
  if (!isId(convId) || !Array.isArray(steps) || !steps.length) return { records: list, prepended: 0, cut: 0 };
  const cut = spliceCut(list, steps, convId);   // ≤ the ring's first step
  const add = conversationRecords(steps.filter((s) => s && s.idx < cut).sort((a, b) => a.idx - b.idx), { convId });
  return add.length ? { records: add.concat(list), prepended: add.length, cut } : { records: list, prepended: 0, cut: 0 };
}

// ── B-2063 (主开发 r9720 law 3, r9724): THE RELEASE'S DOUBLED LINE, READ BACK ──
// A wrapper older than B-2063 journaled NO row for an agy 1.5.25 start (its step is of type «subagent», not «tool»): only
// «Antigravity started 1 subagent: <type> (<role>)», said at the start's first update AND again at its DONE. The history reads
// them back with the kept transcript's starts that no row names (its planner call's TypeName and Role): each start's FIRST line
// anchors the first such start of its type and role not yet placed (its card goes right after it), its SECOND line is folded —
// never drawn; the journal keeps both. A line marked `once` (B-2063's wrapper: said only where no card can be made) is never
// folded nor anchored; a line naming several subagents is not measured: kept as it is. PURE.
// r9901 (6): a turn's END (prompt_end) closes every open start — one stopped before its DONE said its line ONCE, and the next turn's
// start of the same type and role is then anchored by its own first line. The limit, said: inside ONE turn a start whose DONE never
// came (not measured: the measured starts run one after another) shifts the pairing — each card still opens its own sub, but it may
// land after its start's second line.
const STARTED_ONE_RE = /^Antigravity started 1 subagent: (.+?)(?: \((.*)\))?$/;
/** A journal record → {typeName, role} when it is the release's line of ONE start, else null. */
function startedNoticeOf(r) {
  if (!r || r.kind !== 'notice' || r.noticeKind !== 'subagents' || r.once) return null;
  const m = STARTED_ONE_RE.exec(str(r.text));
  return m ? { typeName: m[1], role: m[2] || '' } : null;
}
/** (records, the starts no row names [{toolCallId, typeName, role, …}] in step order) → {anchors: Map(record index → start),
 *  folded: Set(record index)} — a line is a start's first when no line of its type and role is open, its second (folded) when one is. */
function noticeSpawnsOf(records, spawns) {
  const anchors = new Map(), folded = new Set(), open = new Set(), used = new Set();
  (Array.isArray(records) ? records : []).forEach((r, i) => {
    if (r && r.kind === 'prompt_end') { open.clear(); return; }
    const n = startedNoticeOf(r);
    if (!n) return;
    const k = `${n.typeName}\u0000${n.role}`;
    if (open.has(k)) { open.delete(k); folded.add(i); return; }
    open.add(k);
    const sp = (Array.isArray(spawns) ? spawns : []).find((x) => x && !used.has(x.toolCallId) && str(x.typeName) === n.typeName && str(x.role) === n.role);
    if (sp) { used.add(sp.toolCallId); anchors.set(i, sp); }
  });
  return { anchors, folded };
}

// ── THE SUBAGENT ROWS ──
/** subagents/<id>.json → {id, typeName, role, state, alive, spawnStep, workspaces} | null. */
function subagentRowOf(j) {
  if (!j || typeof j !== 'object' || !isId(j.conversationId)) return null;
  const d = j.subagentDescriptor || {};
  const state = str(j.state) || 'SUBAGENT_STATE_UNSPECIFIED';
  return { id: j.conversationId, typeName: str(d.typeName), role: str(d.role), state, alive: state === 'SUBAGENT_STATE_ALIVE', spawnStep: Number.isFinite(Number(j.spawnStepIndex)) ? Number(j.spawnStepIndex) : null, workspaces: (Array.isArray(j.workspaceUris) ? j.workspaceUris : []).map(String).slice(0, 8) };
}
/** messages/<id>.json → {id, sender, recipient, at, title, content, conv, step, tool, args} | null. */
function messageRowOf(j) {
  if (!j || typeof j !== 'object' || !isId(j.id)) return null;
  const t = (j.sourceMetadata && j.sourceMetadata.tool) || {};
  const call = t.toolCall || {};
  return { id: j.id, sender: str(j.sender), recipient: str(j.recipient), at: timeOf(j.timestamp), title: str(j.renderDetails && j.renderDetails.messageTitle), content: str(j.content), conv: str(t.conversationId), step: Number.isFinite(Number(t.stepIndex)) ? Number(t.stepIndex) : null, tool: str(call.name), args: parseJson(str(call.argumentsJson), {}) || {} };
}
/** The parent's TASK for a sub (read from the SUB's messages): invoke_subagent from the parent; `step` (the parent's
 *  spawning step) when known — the one link that is unique per sub. The earliest when several. */
function taskOf(messages, { parentId, subId, step = null } = {}) {
  const hits = (messages || []).filter((m) => m && m.recipient === subId && m.sender === parentId && m.tool === 'invoke_subagent' && (step == null || m.step === step));
  return hits.sort((a, b) => (a.at || 0) - (b.at || 0))[0] || null;
}
/** The sub's ANSWERS (read from the PARENT's messages): what it sent its parent, oldest first. */
function answersOf(messages, { parentId, subId } = {}) {
  return (messages || []).filter((m) => m && m.sender === subId && (!parentId || m.recipient === parentId)).sort((a, b) => (a.at || 0) - (b.at || 0));
}
/** «Created the following subagent: {"conversationId": …}» (the invoke_subagent tool's own output) → the sub's id. */
function createdSubagentOf(text) {
  const m = /Created the following subagent:\s*(\{[\s\S]*?\n\})/.exec(str(text)) || /"conversationId":\s*"([0-9a-f-]{36})"/i.exec(str(text));
  if (!m) return null;
  const j = m[1].startsWith('{') ? parseJson(m[1]) : { conversationId: m[1] };
  return j && isId(j.conversationId) ? j.conversationId : null;
}
/** The ids a stream's subagent_info names, if any field carries one (its shape is unmeasured; never a guess beyond
 *  an id-shaped value under an id-ish key). */
function subagentInfoIds(info) {
  const list = Array.isArray(info) ? info : (info && Array.isArray(info.subagents) ? info.subagents : []);
  return list.map((x) => x && (x.conversation_id || x.conversationId || x.id)).filter(isId);
}
/** Is the sub still WORKING? Its last step is a final planner response (DONE, no tool call) ⇒ idle — it has answered or
 *  stopped; a sub with no step yet is working (just spawned). */
function subPhaseOf(lastStep) {
  if (!lastStep) return 'working';
  return lastStep.type === 'PLANNER_RESPONSE' && lastStep.status !== 'RUNNING' && !lastStep.toolCalls.length ? 'idle' : 'working';
}
/** A stopped sub's LAST PROGRESS for its parent card (lane agy-card-details gap 5): the last planner prose, else the
 *  last tool's own words (toolSummary / toolAction / name) — a killed research sub that only ever read files still
 *  says what it was last doing, never a bare «它没有发回答复». */
function lastProgressOf(lastStep) {
  if (!lastStep) return '';
  if (typeof lastStep.content === 'string' && lastStep.content.trim()) return clip(lastStep.content, 2000);
  const tcs = Array.isArray(lastStep.toolCalls) ? lastStep.toolCalls : [];
  const tc = tcs[tcs.length - 1];
  if (tc) { const a = normalizeAgyToolArgs(tc.args); return clip(str(a.summary || a.title || tc.name), 300); }
  return '';
}
/** THE CARD the parent conversation shows for one subagent (the journal's `subagent` record). */
function cardOf({ toolCallId, row, task, prompt = '', answer, lastStep, startedAt = null, steps = 0, files = [], now = 0, ended = false } = {}) {
  const st = row ? row.state : 'SUBAGENT_STATE_UNSPECIFIED';
  const phase = subPhaseOf(lastStep);
  let status = 'running';
  if (row && !row.alive && st !== 'SUBAGENT_STATE_UNSPECIFIED') status = /FAIL|ERROR/.test(st) ? 'failed' : /KILL|CANCEL|STOP|ABORT/.test(st) ? 'stopped' : 'completed';
  else if (ended || phase === 'idle') status = 'completed';
  const start = startedAt || (task && task.at) || null;
  const end = status === 'running' ? null : ((lastStep && lastStep.at) || now || null);
  return {
    toolCallId: toolCallId || null, subId: row ? row.id : null,
    role: row ? clip(row.role, 200) : '', typeName: row ? clip(row.typeName, 80) : '', state: st,
    spawnStep: task && task.step != null ? task.step : (row ? row.spawnStep : null),
    task: task ? clip(task.content, 6000) : clip(str(prompt), 6000), taskTitle: task ? clip(task.title, 200) : '',   // r9901 (4): no task in the store (1.5.25) ⇒ the prompt the start was given
    status, startedAt: start, endedAt: end, elapsedMs: start && end ? Math.max(0, end - start) : null,
    result: answer ? clip(answer.content, 20000) : '', lastText: answer ? '' : lastProgressOf(lastStep), steps, files: (files || []).slice(-20),
  };
}

// ── ALREADY RAN (the cards' addendum, 2026-10-22): an invoke_subagent row the journal holds with NO card — a sub that ran
// under a wrapper older than the cards (dtach keeps a running wrapper's code across an update). The hub draws it from the
// store anyway (src/agy-backfill.js), the SAME card and sub steps the wrapper's tail builds, read whole at once. ──
/** The journal's invoke_subagent rows that no `subagent` record names: [{toolCallId, parentId, step, ts}] — the
 *  wrapper's row key is `<conversation>:<step>`, the parent's spawning step its sub's TASK names. */
function unlinkedSpawns(records) {
  const carded = new Set(), out = [];
  for (const r of records || []) if (r && r.kind === 'subagent' && r.toolCallId) carded.add(String(r.toolCallId));
  for (const r of records || []) {
    const u = r && r.kind === 'update' && r.update;
    if (!u || u.sessionUpdate !== 'tool_call' || u.title !== 'invoke_subagent' || carded.has(String(u.toolCallId))) continue;
    const m = /^([0-9a-f-]{36}):(\d{1,6})$/i.exec(String(u.toolCallId || ''));
    const asked = u.rawInput && typeof u.rawInput.Prompt === 'string' ? u.rawInput.Prompt : null;   // B-2063 follow of 3437 (r9982): the start's prompt, on its own record
    if (m && isId(m[1]) && !out.some((x) => x.toolCallId === u.toolCallId)) out.push({ toolCallId: u.toolCallId, parentId: m[1], step: Number(m[2]), ts: r.ts || null, ...(asked != null ? { prompt: asked } : {}) });
  }
  return out;
}
/** The sub a parent's invoke_subagent STEP created, BY ID: the step's own output in the parent transcript names it
 *  («Created the following subagent: {conversationId}» — createdSubagentOf). The link the stream-vs-transcript index
 *  drift cannot break (lane agy-card-details gap 4; MEASURED on the owner's store: the stream toolCallId said :24/:25,
 *  the transcript's GENERIC result sat at step 24/25, the sub rows' spawnStepIndex BOTH said 27 — only the output's own
 *  id is sure, and it is unique per call). null when the step named none (an older agy, another store). */
function subIdForStep(read, parentId, step) {
  const pp = read && storePaths(parentId);
  if (!pp || !Number.isFinite(Number(step))) return null;
  const lines = read.allLines(pp.transcript) || [];
  for (const line of lines) { const s = transcriptStepOf(line); if (s && s.idx === Number(step) && s.type === 'GENERIC') { const id = createdSubagentOf(s.content); if (id) return id; } }
  return null;
}
/** ONE sub read whole from the store — what the wrapper's adopt + tail journal step by step, at once. `read` = the
 *  machine's gated reader (src/agy-store-fs.js: rows / allLines; a `dbRows` only where a db may be opened — never the
 *  hub's main thread, so the hub draws a sub with no transcript as its card alone); → {subId, card, subs, final} | null
 *  (no sub of `parentId` whose task names `step` — another login's store, an older agy). `subs` = the `sub` records' bodies. */
function snapshotOf(read, { parentId, toolCallId, step, now = 0, max = 4000, maxSteps = 4000, subId = null, prompt = null } = {}) {
  const pp = read && storePaths(parentId);
  if (!pp || !Number.isFinite(Number(step))) return null;
  let row = null, task = null;
  const byId = (isId(subId) && subId) || subIdForStep(read, parentId, Number(step)); // lane agy-card-details gap 4: the invoke_subagent output names the sub (link by ID, never the stream step alone); lane agy-harness-fixes: a sub id the conversation's cached transcript already named skips the parent transcript's whole read
  if (byId) { const r = subagentRowOf(parseJson(read.read(`${pp.subagents}/${byId}.json`))); if (r) { row = r; task = taskOf(read.rows(storePaths(r.id).messages, messageRowOf), { parentId, subId: r.id }); } }
  if (!row) for (const r of read.rows(pp.subagents, subagentRowOf)) {
    const t = taskOf(read.rows(storePaths(r.id).messages, messageRowOf), { parentId, subId: r.id, step: Number(step) });
    if (t) { row = r; task = t; break; }
  }
  if (!row) return null;
  const sp = storePaths(row.id), lines = read.allLines(sp.transcript);
  const steps = lines ? lines.map(transcriptStepOf) : (read.dbRows ? read.dbRows(sp.db, -1).map(dbStepOf) : []);
  // B-2063 (the K7 read): a sub whose store holds NO task from this parent (its messages name another, or none) still gets its card —
  // as the wrapper's own adopt road always allowed (task null); before, `task.title` threw and the history drew no card at all
  const named = /^Message from (.{1,60})$/.exec((task && task.title) || '');
  const st = { pending: [] }, subs = [], files = [];
  let last = null, n = 0;
  for (const s of steps.slice(0, maxSteps)) {
    if (!s || (last && s.idx <= last.idx)) continue;
    n++; last = s;
    for (const p of writesOf(s)) if (!files.includes(p)) files.push(p);
    for (const rec of stepRecords(s, st, { subId: row.id, parentId, parentName: named ? named[1] : null, max })) subs.push({ subId: row.id, toolCallId, rec });
  }
  const final = !row.alive || subPhaseOf(last) === 'idle';
  const terminated = !row.alive && /KILL|CANCEL|STOP|ABORT|FAIL|ERROR/i.test(String(row.state || '')); // lane agy-card-details gap 5: killed / stopped-with-parent / failed only — NOT an answered sub (agy leaves it ALIVE)
  if (terminated) for (const rec of closePendingRecords(st)) subs.push({ subId: row.id, toolCallId, rec }); // lane agy-card-details gap 5: an ended sub never leaves a tool card «运行中»
  const answers = final ? answersOf(read.rows(pp.messages, messageRowOf), { parentId, subId: row.id }) : [];
  // r9982 (2): the prompt the start's own record holds (the ask's) — the parent's transcript read only when there is none
  const card = cardOf({ toolCallId, row, task, prompt: task ? '' : typeof prompt === 'string' ? prompt : spawnPromptOf(read, parentId, Number(step)), answer: answers[answers.length - 1] || null, lastStep: last, startedAt: task ? task.at : null, steps: n, files, now });
  return { subId: row.id, card, subs, final };
}
/** B-2063 (r9901 (4)): the Prompt the parent's planner gave the invoke_subagent call whose GENERIC step is `step` — the transcript's own
 *  pairing (each call → the next GENERIC, in the calls' order: 1.5.25's measured shape, as agy-backfill keptSpawns pairs them); '' when none
 *  (another shape, a call named otherwise, no transcript). Read only for a sub whose store holds no task AND whose start's own record
 *  names no prompt (r9982 (2)). It STOPS AT THE STEP: the gate's 512 KB reads one after another, scanned as they come, at most 16
 *  (the 8 MB bound the whole read had) — a step past the one asked ends it too. */
function spawnPromptOf(read, parentId, step) {
  const pp = read && storePaths(parentId);
  if (!pp || !Number.isFinite(step)) return '';
  const pending = [];
  let off = 0, at = -1;
  for (let k = 0; k < 16; k++) {
    const t = read.lines(pp.transcript, off);
    if (!t || !t.lines.length || t.next <= off) return '';
    for (const line of t.lines) {
      const s = transcriptStepOf(line);
      if (!s || s.idx <= at) continue;   // (a step that is told twice is one: src/agy-backfill.js reads it so too)
      at = s.idx; const c = callFor(pending, s); if (s.type !== 'GENERIC') continue;
      if (s.idx === step) return c && c.name === 'invoke_subagent' && typeof c.args.Prompt === 'string' ? c.args.Prompt : '';
      if (s.idx > step) return '';
    }
    off = t.next;
  }
  return '';
}

module.exports = { startedNoticeOf, noticeSpawnsOf,
  TOKEN_FILE, isId, storeReadable, storePaths, SUMMARIES, COLUMNS_SQL, summarySql, ruleSql, selfRow, summaryRowOf,
  pbFields, pbTree, pbAll, pbStrings, dbStepOf, DB_STEP_TYPES, DB_STATUS,
  wordsSent, transcriptStepOf, resultBody, deliveredMessageOf, kindOfTool, stepRecords, writesOf, artifactRecordsOf,
  subagentRowOf, messageRowOf, taskOf, answersOf, createdSubagentOf, subagentInfoIds, subPhaseOf, cardOf,
  unlinkedSpawns, snapshotOf, subIdForStep, closePendingRecords, SUB_TERMINATED,
  callFor, saysIt, spawnPromptOf, conversationRecords, ringStart, spliceCut, historySplice, userTextOf, lastUserInputAt,
  decodeScalar, normalizeAgyToolArgs,
};
