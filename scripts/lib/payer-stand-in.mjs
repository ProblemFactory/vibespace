// A STAND-IN `claude` THAT WRITES DOWN WHAT IT RUNS ON (row B-6631): the team suites' own (team-stand-in.mjs), and beside it one line a start and one a turn in `log`: the sign-in folder it was given and where that leads, the address, the model, and whether
// its sign-in can be read just then. NO VALUE OF A KEY IS EVER WRITTEN: that there is one, and no more. Used by scripts/test-agents-money-hub.mjs, where that line is the proof of who pays, never what the hub says of itself.
//   · a fork has an id of its own, as the program gives it
//   · a turn that names WALL-TASK is answered as an account at its limit answers
//   · in a terminal it is a line that is answered, no more: each line that is typed is a turn; it says who it is where the program does (~/.claude/sessions/<pid>.json), so the hub knows its conversation
import { anchored } from '../scratch.mjs';
import { teamStandIn } from './team-stand-in.mjs';
const J = JSON.stringify;
/** @param {{dir: string, sid: string, log: string}} o  → the program's text */
export function payerStandIn({ dir, sid, log }) {
  const note = `
const NOTE = (() => {
  const fs = require('fs'), path = require('path'), A = process.argv.slice(2), E = process.env, of = (k) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : null; }, dir = E.CLAUDE_SECURESTORAGE_CONFIG_DIR || E.CLAUDE_CONFIG_DIR || path.join(E.HOME, '.claude');
  const signIn = () => { try { return !!JSON.parse(fs.readFileSync(path.join(dir, '.credentials.json'), 'utf8')).claudeAiOauth; } catch { return false; } }, leads = () => { try { return fs.realpathSync(dir); } catch { return null; } };
  return (what, more) => fs.appendFileSync(${J(log)}, JSON.stringify({ what, t: Date.now(), pid: process.pid, webui: E.CLAUDE_WEBUI_SESSION_ID || null, from: of('--resume'), fork: A.includes('--fork-session'), form: A.includes('stream-json') ? 'chat' : 'terminal', on: { dir, leads: leads(), base: E.ANTHROPIC_BASE_URL || null, keyed: !!(E.ANTHROPIC_AUTH_TOKEN || E.ANTHROPIC_API_KEY), model: of('--model') }, signIn: signIn(), ...more }) + '\\n');
})();
`, terminal = `if (!args.includes('stream-json')) {
  const proj = path.join(process.env.HOME, '.claude', 'projects', process.cwd().replace(/[/._]/g, '-')); fs.mkdirSync(proj, { recursive: true }); { const reg = path.join(process.env.HOME, '.claude', 'sessions'), st = fs.readFileSync('/proc/self/stat', 'utf8'); fs.mkdirSync(reg, { recursive: true }); fs.writeFileSync(path.join(reg, process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: SID, cwd: process.cwd(), procStart: st.slice(st.lastIndexOf(')') + 2).split(' ')[19], startedAt: Date.now() })); }
  NOTE('start', { sid: SID }); process.stdout.write('ready ' + SID + '\\r\\n'); let typed = '';
  process.stdin.on('data', (d) => { typed += d; let i; while ((i = typed.search(/[\\r\\n]/)) >= 0) { const said = typed.slice(0, i).trim(); typed = typed.slice(i + 1); if (!said) continue; NOTE('turn', { sid: SID, said: said.slice(0, 400) });
    for (const [type, message] of [['user', { role: 'user', content: said }], ['assistant', { id: 'msg_t_' + process.pid + '_' + Date.now(), type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'ack' }], usage: { input_tokens: 1, output_tokens: 1 } }]]) fs.appendFileSync(path.join(proj, SID + '.jsonl'), JSON.stringify({ type, message, uuid: type + '-' + process.pid + '-' + Date.now(), timestamp: new Date().toISOString(), sessionId: SID, cwd: process.cwd() }) + '\\n');
    process.stdout.write('ack\\r\\n'); } }); process.stdin.on('end', () => process.exit(0)); return;
}
`;
  let text = teamStandIn({ dir, sid }); const put = (from, to, why) => { text = anchored(text, from, to, why); };
  put('\nconst fs = require(', `${note}const fs = require(`, 'what it runs on is written down');
  put('SID = had || ', "SID = had && !args.includes('--fork-session') ? had : ", 'a fork has an id of its own');
  put("fs.appendFileSync(DIR + '/starts.log'", `${terminal}NOTE('start', { sid: SID }); fs.appendFileSync(DIR + '/starts.log'`, 'each start');
  put('const asked = JSON.stringify(m.message);', "const asked = JSON.stringify(m.message); NOTE('turn', { sid: SID, peer, said: wordsOf(m.message.content).slice(0, 400) });", 'each turn');
  put("if (asked.includes('STEP-TASK'))", "if (asked.includes('WALL-TASK')) return wall(); if (asked.includes('STEP-TASK'))", 'an account at its limit');
  return text + `function wall() {
  const words = "You've hit your session limit", message = { id: 'msg_wall_' + process.pid + '_' + ++n, type: 'message', role: 'assistant', model: '<synthetic>', content: [{ type: 'text', text: words }], usage: { input_tokens: 0, output_tokens: 0 } };
  out({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', resetsAt: Math.floor(Date.now() / 1000) + 7200, isUsingOverage: false }, uuid: 'w-' + process.pid + '-' + n, session_id: SID });
  out({ type: 'assistant', isApiErrorMessage: true, error: 'rate_limit', message, session_id: SID, uuid: 'wa-' + process.pid + '-' + n }); keep({ type: 'assistant', isApiErrorMessage: true, error: 'rate_limit', message });
  out({ type: 'result', subtype: 'success', is_error: true, result: words, api_error_status: 429, duration_ms: 1, num_turns: 1, session_id: SID, total_cost_usd: 0, usage: { input_tokens: 0, output_tokens: 0 } }); turn('idle');
}
`;
}
