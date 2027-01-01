// A STAND-IN `claude` FOR THE SUITES THAT DRIVE A TEAM WITH REAL PRESSES (row B-5418, lane bl-design): test-team-page-chrome and test-team-rooms-chrome put it behind the real wrapper, and data/bin's commands are run in its name.
//   · an id of its own, or the one it goes on (`--resume`); one line a start in <dir>/starts.log; its sign-in at the hub in <dir>/env-<id>.json
//   · its record beside the program's own (~/.claude/projects), from the first word that is said to it on, as the program does: one that was never spoken to leaves none
//   · THE INBOX that the program registers once it runs (~/.claude/sessions/<pid>.json, a served socket, a key beside it): without it nobody's message reaches it, a task of its lead's neither
//   · what comes by the inbox is written down as the program does it, as another one's words and not the person's (scripts/fixtures/message-origin, `mo-peer-group`)
//   · a word is answered at once; one that names LONG-TASK is thought about (by the vendor's own stream, where the hub asked for it) until <dir>/end-<id> is there, which it takes away; one that names TABLE-TASK is answered with a list and a table, one that names ESSAY-TASK at a length no room takes; one that names SAY-TASK with words that are marked for the person (src/to-user.js)
//   · what its member's program asks it for («STANDS STILL UNTIL THIS IS ANSWERED») is worked on likewise, until <dir>/end-<id> is there. The mode it is put into is the one it names as its turns begin
//   · one that names STEP-TASK wants to run a command first and waits for the person's yes (`can_use_tool`), one that names CHOICE-TASK asks them by the program's own tool: the answer goes into its record in the program's words, and it goes on
export const FINE = 'I looked. Nothing stands in the way.', DONE = 'The long one is done.', TABLE = ['Two things first:', '', '- the pumps', '- the crane', '', '| berth | free |', '| --- | --- |', '| north | yes |', '', 'That is all of it.'].join('\n'), ESSAY = 'An account of the quay. ', TIDE = 'The tide turns at nine.';
const J = JSON.stringify;
/** @param {{dir: string, sid: string}} o  `sid`: a fixture id's first 24 characters → the program's text */
export const teamStandIn = ({ dir, sid }) => `#!${process.execPath}
const fs = require('fs'), path = require('path'), net = require('net'), crypto = require('crypto'), args = process.argv.slice(2), DIR = ${J(dir)};
if (args.includes('--version')) { console.log('2.1.281 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]\\n  --include-partial-messages  each piece as it comes'); process.exit(0); }
const at = args.indexOf('--resume'), had = at >= 0 ? args[at + 1] : null, SID = had || ${J(sid)} + process.pid.toString(16).padStart(12, '0');
fs.appendFileSync(DIR + '/starts.log', JSON.stringify({ sid: SID, resumed: !!had }) + '\\n');
fs.writeFileSync(DIR + '/env-' + SID + '.json', JSON.stringify({ api: process.env.VIBESPACE_API, token: process.env.VIBESPACE_SESSION_TOKEN }), { mode: 0o600 });
const mine = path.join(process.env.HOME, '.claude'), kept = path.join(mine, 'projects', process.cwd().replace(/[/._]/g, '-')), usage = { input_tokens: 1, output_tokens: 1 }; let n = 0, mode = args.includes('--permission-mode') ? args[args.indexOf('--permission-mode') + 1] : 'default';
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
const keep = (o) => { fs.mkdirSync(kept, { recursive: true }); fs.appendFileSync(path.join(kept, SID + '.jsonl'), JSON.stringify({ uuid: 'r-' + process.pid + '-' + ++n, timestamp: new Date().toISOString(), sessionId: SID, cwd: process.cwd(), ...o }) + '\\n'); };
/** the program says it at its start and again as each turn begins: that is when the hub has a turn opened */
const init = () => out({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5', cwd: process.cwd(), tools: ['Bash'], mcp_servers: [], permissionMode: mode, claude_code_version: '2.1.281', apiKeySource: 'none' }); init();
/** a reader of lines: each that is JSON goes to \`fn\` */
const lines = (fn) => { let buf = ''; return (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); let m = null; try { m = JSON.parse(line); } catch { } if (m) fn(m); } }; };
process.stdin.on('end', () => process.exit(0)); process.stdin.on('data', lines((m) => { if (m.type === 'control_request' && m.request && m.request.subtype === 'set_permission_mode') mode = m.request.mode; if (m.type === 'control_request') out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id } }); else if (m.type === 'control_response') heard(m.response || {}); else if (m.type === 'user') take(m); }));
{
  const key = crypto.randomBytes(16).toString('hex'), sock = DIR + '/in-' + process.pid + '.sock', reg = path.join(mine, 'sessions'), st = fs.readFileSync('/proc/self/stat', 'utf8'), procStart = st.slice(st.lastIndexOf(')') + 2).split(' ')[19];
  net.createServer((c) => { let known = false; c.on('error', () => { }); c.on('data', lines((m) => { if (m.type === 'auth') known = m.token === key; else if (m.type === 'user' && known) take(m, true); })); }).listen(sock, () => {
    fs.mkdirSync(reg, { recursive: true }); fs.writeFileSync(path.join(reg, process.pid + '.' + crypto.createHash('sha256').update(key).digest('hex').slice(0, 16) + '.key'), key, { mode: 0o600 });
    fs.writeFileSync(path.join(reg, process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: SID, cwd: process.cwd(), messagingSocketPath: sock, procStart, startedAt: Date.now() }));
  });
}
function say(words, last) {
  const message = { id: 'msg_' + process.pid + '_' + n, type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: words }], stop_reason: last ? 'end_turn' : null, usage };
  out({ type: 'assistant', message, session_id: SID, uuid: 'a-' + process.pid + '-' + n }); keep({ type: 'assistant', message });
  if (last) { out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 5, num_turns: 1, result: words, session_id: SID, total_cost_usd: 0, usage }); turn('idle'); }
}
/** the program's own word on its turn, as the real one says it at both ends: nothing else tells the hub of a turn that a message of the inbox began */
function turn(state) {
  out({ type: 'system', subtype: 'session_state_changed', state, uuid: 's-' + process.pid + '-' + ++n, session_id: SID });
  if (state === 'running') out({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', resetsAt: Math.floor(Date.now() / 1000) + 7200, rateLimitType: 'five_hour' }, uuid: 'l-' + process.pid + '-' + n, session_id: SID });   // …and what it says of its account at the beginning of an answer: the next turn nobody typed on that account waits for it (src/server/spend-guard.js, one at a time)
}
/** a step that waits for the person */
const waits = new Map();
function step(name, input) {
  const id = 'tu-' + process.pid + '-' + ++n, message = { id: 'msg_' + id, type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id, name, input }], stop_reason: 'tool_use', usage };
  out({ type: 'assistant', message, session_id: SID, uuid: 'a-' + id }); keep({ type: 'assistant', message }); waits.set('rq-' + id, { id, name }); turn('requires_action'); out({ type: 'control_request', request_id: 'rq-' + id, request: { subtype: 'can_use_tool', tool_name: name, input, tool_use_id: id } });
}
function heard(r) {
  const w = waits.get(r.request_id), a = r.response || {}; if (!w) return; waits.delete(r.request_id); const yes = a.behavior === 'allow', given = yes && w.name === 'AskUserQuestion' ? Object.entries((a.updatedInput || {}).answers || {}) : [];
  const words = !yes ? 'The user did not want to proceed with this tool use.' : given.length ? 'User has answered your questions: ' + given.map(([q, x]) => '"' + q + '"="' + x + '"').join(', ') + '. You can now continue with what the user answered in mind.' : 'gone', message = { role: 'user', content: [{ type: 'tool_result', tool_use_id: w.id, content: words, ...(yes ? {} : { is_error: true }) }] };
  turn('running'); out({ type: 'user', message, session_id: SID, uuid: 'u-' + w.id }); keep({ type: 'user', message }); say(!yes ? 'Then I leave it.' : given.length ? 'So it is ' + given.map((x) => x[1]).join(', ') + '.' : 'The old charts are gone.', true);
}
const wordsOf = (c) => (Array.isArray(c) ? c.map((b) => (b && b.text) || '').join('\\n') : String(c));
function take(m, peer = false) {
  const asked = JSON.stringify(m.message); init(); turn('running'); keep(peer ? { type: 'user', isMeta: true, origin: { kind: 'peer', from: 'unknown' }, promptSource: 'system', turnOrigin: 'peer', message: { role: 'user', content: 'Another Claude session sent a message:\\n' + wordsOf(m.message.content) + '\\n\\nThis came from another Claude session — not typed by your user, but very likely working on their behalf.' } } : { type: 'user', message: m.message }); if (asked.includes('STEP-TASK')) return step('Bash', { command: 'rm -r old-charts' }); if (asked.includes('CHOICE-TASK')) return step('AskUserQuestion', { questions: [{ question: 'Which quay?', header: 'Quay', multiSelect: false, options: [{ label: 'North', description: 'deep' }, { label: 'South', description: 'near' }] }] }); if (asked.includes('TABLE-TASK')) return say(${J(TABLE)}, true); if (asked.includes('ESSAY-TASK')) return say(${J(ESSAY)}.repeat(1000), true); if (asked.includes('SAY-TASK')) return say(${J(`<!-- to-user -->\n\n${TIDE}`)}, true); if (!asked.includes('LONG-TASK') && !asked.includes('STANDS STILL UNTIL THIS IS ANSWERED')) return say('I looked. **Nothing** stands in the way.', true); say('I am at it.', false); if (args.includes('--include-partial-messages')) for (const event of [{ type: 'message_start', message: { id: 'msg_think_' + n } }, { type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '' } }]) out({ type: 'stream_event', event, parent_tool_use_id: null, session_id: SID });
  const end = DIR + '/end-' + SID, look = setInterval(() => { if (!fs.existsSync(end)) return; clearInterval(look); fs.unlinkSync(end); say(${J(DONE)}, true); }, 100);
}
`;
