'use strict';
// THE STAND-IN CLAUDE CLI THAT REWINDS (row B-437e unit 2, lane card-door-in-chat) — what scripts/test-claude-rewind-standin.mjs
// proves scripts/lib/claude-rewind-legs.mjs on, so the one fenced run of the real program (scripts/test-claude-rewind-cli.mjs)
// carries legs that were seen green AND seen red. It is NOT a measurement of the vendor's program: it FOLLOWS the recording of the
// real one's run (scripts/fixtures/claude-cli/2.1.354-rewind-run.json; the suite's §3 holds the two beside each other), and what that
// run did not show is written from the two captures read off the program's bytes (2.1.322-rewind-conversation.json, -rewind-files.json).
//   · it keeps a conversation, sends it whole to $ANTHROPIC_BASE_URL/v1/messages on every turn (the shape the mock reads), writes
//     its transcript under $HOME/.claude/projects a little after the fact (LATE_MS: a reader may find a turn over and its rows not
//     there yet; the rows before a request stand when it is answered), runs the mock's Read and Edit, and asks before an Edit over stdio;
//   · `rewind_conversation` cuts before the target, writes the `last-prompt` row with `rewound`, answers the recorded fields; while a
//     turn runs it refuses `turn_running`. An ordinary `last-prompt` row follows the first reply, and the first one after a rewind;
//   · `rewind_files` answers only when it was started with CLAUDE_CODE_ENABLE_SDK_FILE_CHECKPOINTING=true, else the CLI's words: a dry
//     run says a refusal inside its answer, a press by an error reply;
//   · its stream says a message's `command_lifecycle`, and the state before and after a permission ask, where the recording's stream does. The
//     recording keeps kinds alone: the fields are those of fixtures/claude-cli/2.1.312-stamped.jsonl, and `requires_action` that of
//     fixtures/helper-ask-2.1.281/parent-stream.ndjson;
//   · an address off the loopback goes to the proxy it is told of (https by CONNECT, http by its whole address); told of none, nowhere.
// $STAND_IN_BREAK names ONE fault, the red control of one leg (a fault this file does not know ends it at its start, by name):
//   keeps-turns     answers «rewound» and keeps the conversation            prefill-renamed  the answer's prefillText under another name
//   no-row          writes no transcript row for the rewind                cuts-a-running-turn  rewinds while a turn runs
//   dry-run-writes  a dry run puts the file back                           press-writes-nothing  a press says done, the bytes stay
//   files-always-on answers rewind_files without the switch                asks-outside     one request to an address off the loopback
//   stays-busy      refuses a rewind as running after the turn has ended   outlives         ends neither with its input nor at a SIGTERM
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto');
const FAULTS = ['keeps-turns', 'prefill-renamed', 'no-row', 'cuts-a-running-turn', 'dry-run-writes', 'press-writes-nothing', 'files-always-on', 'asks-outside', 'stays-busy', 'outlives'];
const FAULT = process.env.STAND_IN_BREAK || '';
if (FAULT && !FAULTS.includes(FAULT)) { process.stderr.write(`stand-in: no such fault «${FAULT}»\n`); process.exit(64); }
const VERSION = '2.1.354';
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log(`${VERSION} (Claude Code)`); process.exit(0); }
const after = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
const SID = after('--session-id') || after('--resume') || crypto.randomUUID();
const MODEL = after('--model') || 'stand-in';
const CWD = process.cwd(), HOME = process.env.HOME;
const SWITCHED = process.env.CLAUDE_CODE_ENABLE_SDK_FILE_CHECKPOINTING === 'true' || FAULT === 'files-always-on';
const LOG = path.join(HOME, '.claude', 'projects', CWD.replace(/[/._]/g, '-'), SID + '.jsonl');
fs.mkdirSync(path.dirname(LOG), { recursive: true });
const out = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const LATE_MS = 400; let late = '';   // well after the turn's end on any machine: a scene that reads the transcript without waiting for it is red everywhere, not on a quick machine alone
const flush = () => { if (late) fs.appendFileSync(LOG, late); late = ''; };
const stateIs = (state) => out({ type: 'system', subtype: 'session_state_changed', state, session_id: SID, uuid: crypto.randomUUID() });
const row = (o) => { if (!late) setTimeout(flush, LATE_MS); late += JSON.stringify({ ...o, sessionId: SID }) + '\n'; };
/** every record of the conversation as it stands: { uuid, role, content, person, words } */
let talk = [];
const newestAsk = () => talk.findLast((m) => m.person) || null;
/** the ordinary `last-prompt` row is owed: at the start, and again once a rewind was done */
let tipOwed = true;
/** what a file held when a person's message began: message uuid → Map(path → bytes, or null where there was no file) */
const kept = new Map();
let busy = false, asked = 0;
const waiting = [], permits = new Map();

/** one streamed request to the messages API → { text, tool }. An address off the loopback is asked of $HTTP_PROXY. */
function askModel(messages) {
  const base = new URL(process.env.ANTHROPIC_BASE_URL);
  const body = JSON.stringify({ model: MODEL, stream: true, max_tokens: 100, tools: ['Bash', 'Read', 'Edit'].map((name) => ({ name, input_schema: { type: 'object' } })), messages });
  return post(base.origin + '/v1/messages', body).then((raw) => {
    let text = '', tool = null, json = '';
    for (const l of raw.split('\n')) {
      if (!l.startsWith('data: ')) continue;
      let d = null; try { d = JSON.parse(l.slice(6)); } catch { continue; }
      if (d.type === 'content_block_start' && d.content_block.type === 'tool_use') { tool = { id: d.content_block.id, name: d.content_block.name }; json = ''; }
      if (d.type === 'content_block_delta' && d.delta.type === 'text_delta') text += d.delta.text;
      if (d.type === 'content_block_delta' && d.delta.type === 'input_json_delta') json += d.delta.partial_json;
    }
    if (tool) tool.input = JSON.parse(json || '{}');
    return { text, tool };
  });
}
function post(url, body) {
  const u = new URL(url), near = u.hostname === '127.0.0.1' || u.hostname === 'localhost';
  const secure = u.protocol === 'https:', told = secure ? process.env.HTTPS_PROXY || process.env.https_proxy : process.env.HTTP_PROXY || process.env.http_proxy;
  if (!near && !told) return Promise.resolve('');
  const via = near ? null : new URL(told);
  return new Promise((resolve) => {
    if (via && secure) {   // a tunnel is asked for by name; the suite's proxy refuses it, and nothing more is sent
      const door = http.request({ host: via.hostname, port: via.port, method: 'CONNECT', path: `${u.hostname}:${u.port || 443}` });
      door.on('connect', (res, sock) => { sock.destroy(); resolve(''); }); door.on('response', (res) => { res.resume(); resolve(''); }); door.on('error', () => resolve('')); door.end();
      return;
    }
    const req = http.request({ host: via ? via.hostname : u.hostname, port: via ? via.port : u.port, path: via ? url : u.pathname, method: 'POST', headers: { host: u.host, 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) } }, (res) => {
      let raw = ''; res.setEncoding('utf8'); res.on('data', (d) => { raw += d; }); res.on('end', () => resolve(raw));
    });
    req.on('error', () => resolve(''));
    req.end(body);
  });
}
const allowed = (tool) => new Promise((resolve) => {
  const id = 'ask-' + (++asked); permits.set(id, (yes) => { stateIs('running'); resolve(yes); });
  stateIs('requires_action');
  out({ type: 'control_request', request_id: id, request: { subtype: 'can_use_tool', tool_name: tool.name, input: tool.input, tool_use_id: tool.id } });
});
async function runTool(tool, person) {
  if (tool.name === 'Read') return fs.readFileSync(tool.input.file_path, 'utf8');
  if (tool.name !== 'Edit') return 'no such tool here';
  if (!(await allowed(tool))) return 'refused';
  const f = tool.input.file_path, was = fs.existsSync(f) ? fs.readFileSync(f) : null;
  if (SWITCHED && !kept.get(person).has(f)) { kept.get(person).set(f, was); row({ type: 'file-history-delta', messageId: person }); }
  fs.writeFileSync(f, String(was).replace(tool.input.old_string, tool.input.new_string));
  return 'edited';
}
async function turn(frame) {
  busy = true;
  const person = frame.uuid || crypto.randomUUID();
  const content = Array.isArray(frame.message.content) ? frame.message.content : [{ type: 'text', text: String(frame.message.content) }];
  const life = (state) => { if (frame.uuid) out({ type: 'command_lifecycle', command_uuid: frame.uuid, state, session_id: SID, uuid: crypto.randomUUID() }); };
  stateIs('running'); life('queued'); life('started');
  out({ type: 'system', subtype: 'init', session_id: SID, model: MODEL, cwd: CWD, tools: ['Bash', 'Read', 'Edit'], permissionMode: 'default', claude_code_version: VERSION, apiKeySource: 'ANTHROPIC_API_KEY', uuid: crypto.randomUUID() });
  talk.push({ uuid: person, role: 'user', content, person: true, words: content.map((b) => b.text || '').join('') });
  row({ type: 'user', uuid: person, message: { role: 'user', content }, timestamp: new Date().toISOString() });
  if (SWITCHED) { kept.set(person, new Map()); row({ type: 'file-history-snapshot', messageId: person, snapshot: {}, isSnapshotUpdate: false }); }
  if (FAULT === 'asks-outside') await post('http://vs-stand-in-outside.invalid/hello', '{}');
  let words = '';
  for (;;) {
    const said = await askModel(talk.map((m) => ({ role: m.role, content: m.content })));
    const blocks = [...(said.text ? [{ type: 'text', text: said.text }] : []), ...(said.tool ? [{ type: 'tool_use', id: said.tool.id, name: said.tool.name, input: said.tool.input }] : [])];
    const uuid = crypto.randomUUID();
    const message = { id: 'msg_' + uuid.slice(0, 8), type: 'message', role: 'assistant', model: MODEL, content: blocks, stop_reason: said.tool ? 'tool_use' : 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } };
    talk.push({ uuid, role: 'assistant', content: blocks });
    row({ type: 'assistant', uuid, message, timestamp: new Date().toISOString() });
    out({ type: 'assistant', uuid, session_id: SID, message, parent_tool_use_id: null });
    if (!said.tool) { words = said.text; break; }
    const result = [{ type: 'tool_result', tool_use_id: said.tool.id, content: await runTool(said.tool, person) }];
    const back = crypto.randomUUID();
    talk.push({ uuid: back, role: 'user', content: result });
    row({ type: 'user', uuid: back, message: { role: 'user', content: result }, timestamp: new Date().toISOString() });
    out({ type: 'user', uuid: back, session_id: SID, message: { role: 'user', content: result }, parent_tool_use_id: null });
  }
  out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 5, duration_api_ms: 5, num_turns: 1, result: words, session_id: SID, total_cost_usd: 0, usage: { input_tokens: 1, output_tokens: 1 }, uuid: crypto.randomUUID() });
  life('completed');
  if (tipOwed) { tipOwed = false; row({ type: 'last-prompt', lastPrompt: newestAsk().words, leafUuid: talk.at(-1).uuid }); }
  busy = false;
  if (waiting.length) { turn(waiting.shift()); return; }
  stateIs('idle');
}
const refused = (reason, error) => ({ rewound: false, prefillText: null, precedingAssistantUuid: null, error, reason });
function rewindTalk(r) {
  if ((busy && FAULT !== 'cuts-a-running-turn') || FAULT === 'stays-busy') return refused('turn_running', 'turn running');
  const at = talk.findIndex((m) => m.uuid === r.target_message_uuid);
  if (at < 0) return refused('target_not_found', 'target not found');
  const newest = newestAsk();
  if (r.last_seen_user_message_uuid && newest && newest.uuid !== r.last_seen_user_message_uuid) return refused('unseen_later_turn', 'unseen later turn');
  const target = talk[at], stays = talk.slice(0, at), gone = talk.slice(at), before = stays.findLast((m) => m.role === 'assistant') || null, ids = (list) => list.map((m) => m.uuid);
  if (FAULT !== 'keeps-turns') talk = stays;
  tipOwed = true;
  if (FAULT !== 'no-row') row({ type: 'last-prompt', lastPrompt: newest.words, leafUuid: stays.length ? stays.at(-1).uuid : null, explicit: true, rewound: true, cutUuid: target.uuid });
  return { rewound: true, targetMessageUuid: target.uuid, ...(FAULT === 'prefill-renamed' ? { prefill: target.words } : { prefillText: target.words }), precedingAssistantUuid: before && before.uuid,
    removedUserMessageUuids: ids(gone.filter((m) => m.person)), firstRemovedUuids: ids(gone), lastKeptUuids: ids(stays) };
}
/** → { body } | { error } */
function rewindFiles(r) {
  const no = (error) => (r.dry_run ? { body: { canRewind: false, error } } : { error });
  if (!SWITCHED) return no('File rewinding is not enabled.');
  const at = talk.findIndex((m) => m.uuid === r.user_message_id);
  if (at < 0 || !kept.has(r.user_message_id)) return no('No file checkpoint found for this message.');
  const first = new Map();
  for (const m of talk.slice(at)) for (const [f, was] of kept.get(m.uuid) || []) if (!first.has(f)) first.set(f, was);
  const moved = [...first].filter(([f, was]) => !fs.existsSync(f) || was === null || !fs.readFileSync(f).equals(was));
  if (!r.dry_run || FAULT === 'dry-run-writes') if (FAULT !== 'press-writes-nothing') for (const [f, was] of moved) { if (was === null) fs.rmSync(f, { force: true }); else fs.writeFileSync(f, was); }
  return { body: r.dry_run ? { canRewind: true, filesChanged: moved.map(([f]) => f), insertions: moved.length, deletions: moved.length } : { canRewind: true, skippedLinks: 0 } };
}
function answer(id, a) {
  out({ type: 'control_response', response: a.error ? { subtype: 'error', request_id: id, error: a.error } : { subtype: 'success', request_id: id, response: a.body } });
}
let buf = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => {
  buf += d; let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const l = buf.slice(0, i); buf = buf.slice(i + 1);
    let m = null; try { m = JSON.parse(l); } catch { continue; }
    if (m.type === 'user') { if (busy) waiting.push(m); else turn(m); continue; }
    if (m.type === 'control_response') { const p = permits.get(m.response && m.response.request_id); if (p) p((m.response.response || {}).behavior === 'allow'); continue; }
    if (m.type !== 'control_request' || !m.request) continue;
    flush();
    if (m.request.subtype === 'rewind_conversation') answer(m.request_id, { body: rewindTalk(m.request) });
    else if (m.request.subtype === 'rewind_files') answer(m.request_id, rewindFiles(m.request));
    else answer(m.request_id, { body: {} });
  }
});
if (FAULT === 'outlives') { process.on('SIGTERM', () => { }); setInterval(() => { }, 1000); }
else process.stdin.on('end', () => { flush(); process.exit(0); });
