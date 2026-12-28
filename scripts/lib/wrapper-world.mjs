// THE FOUR CHAT WRAPPERS OVER A STAND-IN PROGRAM EACH (row B-f955): the REAL data/bin wrappers, started as the hub starts them, over one program that speaks as Claude Code, Codex, an agent of the Agent Client Protocol
// or Antigravity does, and does what a file in its folder says. What each wrapper writes to the disk is counted in its own process. The world of test-wrapper-disk and test-wrapper-ends.
import { anchored, scratch } from '../scratch.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url), J = JSON.stringify;
export const REPO = path.resolve(new URL('../..', import.meta.url).pathname), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const wrapperWorld = (name) => {
const HOME = scratch(name); fs.mkdirSync(HOME, { recursive: true });
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), text = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } }, json = (f) => { try { return JSON.parse(text(f)); } catch { return null; } };
const until = async (is, what, ms = 30000) => { for (const by = Date.now() + ms; Date.now() < by; await sleep(5)) { const v = is(); if (v) return v; } throw new Error(`${what} never came`); };
const SJ = require(path.join(REPO, 'src/said-journal.js')), { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const WR = { cc: 'data/bin/chat-wrapper.js', cx: 'data/bin/codex-chat-wrapper.js', acp: 'data/bin/acp-wrapper.js', agy: 'data/bin/agy-wrapper.js' }, KINDS = Object.keys(WR), WRITERS = KINDS.slice(1), SRC = Object.fromEntries(KINDS.map((k) => [k, read(WR[k])])), SJ_SRC = read('src/said-journal.js');

// ── the program each wrapper runs: it answers what it is asked, and does what the file `do` in its folder says: { fill } older lines of 4 KB, { work: n } tools of 1 KB one behind the other every 200 ms, { write: n } pieces
//    of an answer, one every 10 ms, then its end unless { open }, a tool behind them where { tool }, its own end where { dies }. What it has written stands in `said` ──
const PIECES = Array.from({ length: 400 }, (_, i) => `w${i} `), upTo = (n) => PIECES.slice(0, n).join('');
const STAND = path.join(HOME, 'stand-in.cjs');
fs.writeFileSync(STAND, `#!${process.execPath}
const fs = require('fs'), K = process.env.STAND_KIND, D = process.env.STAND_DIR, PIECES = ${J(PIECES)}, KB = 'k'.repeat(1000), FOUR = 'f'.repeat(4000);
if (process.argv.includes('--version')) { console.log('1.5.32'); process.exit(0); }
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n'), C = 'c0000000-0000-4000-8000-000000000001'; let b = '', prompt = null, turn = null, n = 0, it = 0;
const up = (u) => out({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'ses', update: u } }), step = (s) => out({ event: 'step_update', step_update: { conversation_id: C, ...s } }), item = (when, i) => out({ method: 'item/' + when, params: { threadId: 'th', turnId: turn || 't0', item: i } });
const DO = {
  cc: { whole: (t) => out({ type: 'assistant', message: { id: 'm' + (++it), role: 'assistant', content: [{ type: 'text', text: t }] } }), tool: () => { const id = 'tu' + (++it); out({ type: 'assistant', message: { id: 'm' + it, role: 'assistant', content: [{ type: 'tool_use', id, name: 'Bash', input: { command: 'ls' } }] } }); out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: KB }] } }); if (it % 5 === 0) out({ type: 'result', subtype: 'success', is_error: false, result: 'done', session_id: 's' }); } },
  cx: { whole: (t) => item('completed', { type: 'agentMessage', id: 'i' + (++it), text: t }), tool: () => { const c = { type: 'commandExecution', id: 'i' + (++it), command: 'ls', cwd: '/', status: 'inProgress' }; item('started', c); item('completed', { ...c, status: 'completed', exitCode: 0, aggregatedOutput: KB }); }, piece: (id, t) => out({ method: 'item/agentMessage/delta', params: { threadId: 'th', turnId: turn || 't0', itemId: id, delta: t } }), end: (id, t) => item('completed', { type: 'agentMessage', id, text: t }) },
  acp: { whole: (t) => up({ sessionUpdate: 'agent_message_chunk', messageId: 'o' + (++it), content: { type: 'text', text: t } }), tool: () => { const toolCallId = 't' + (++it); up({ sessionUpdate: 'tool_call', toolCallId, title: 'ls', kind: 'execute', status: 'pending' }); up({ sessionUpdate: 'tool_call_update', toolCallId, status: 'completed', content: [{ type: 'content', content: { type: 'text', text: KB } }] }); }, piece: (id, t) => up({ sessionUpdate: 'agent_message_chunk', messageId: id, content: { type: 'text', text: t } }), end: () => { } },
  agy: { whole: (t) => step({ step_index: ++it, state: 'DONE', step_type: 'agent_response', text_delta: t }), tool: () => { const i = ++it, tool_info = { name: 'run_command', parameters: { CommandLine: 'ls' } }; step({ step_index: i, state: 'ACTIVE', step_type: 'tool', tool_name: 'run_command', tool_info }); step({ step_index: i, state: 'DONE', step_type: 'tool', tool_name: 'run_command', tool_info: { ...tool_info, output: KB } }); }, piece: (id, t) => step({ step_index: 9000 + Number(id.slice(1)), state: 'ACTIVE', step_type: 'agent_response', text_delta: t }), end: (id) => step({ step_index: 9000 + Number(id.slice(1)), state: 'DONE', step_type: 'agent_response' }) },
}[K];
const over = (how) => { if (K === 'acp' && prompt !== null) out({ jsonrpc: '2.0', id: prompt, result: { stopReason: how === 'stop' ? 'cancelled' : 'end_turn' } }); if (K === 'cx' && turn) out({ method: 'turn/completed', params: { threadId: 'th', turn: { id: turn, status: how === 'stop' ? 'interrupted' : 'completed' } } }); prompt = turn = null; };
let job = null; const note = (o) => { fs.writeFileSync(D + '/said.t', JSON.stringify(o)); fs.renameSync(D + '/said.t', D + '/said'); };
setInterval(() => {
  if (job) return; let o = null; try { o = JSON.parse(fs.readFileSync(D + '/do', 'utf8')); fs.unlinkSync(D + '/do'); } catch { return; }
  if (o.end) { over('end'); note({ did: 'end' }); return; }
  const t0 = Date.now(); let k = 0; const end = (x) => { clearInterval(job); job = null; note({ did: Object.keys(o)[0], ...x }); };
  if (o.fill) { for (let i = 0; i < o.fill; i++) DO.whole('old ' + i + ' ' + FOUR); note({ did: 'fill' }); return; }
  if (o.work) job = setInterval(() => { if (k >= o.work) end({}); else { DO.tool(); k++; } }, 200);
  if (o.write) { const id = 'a' + (++n); job = setInterval(() => { const due = Math.min(o.write, Math.floor((Date.now() - t0) / 10)); while (k < due) DO.piece(id, PIECES[k++]); if (o.tool && k >= o.write) DO.tool(); if (k >= o.write) { if (!o.open) DO.end(id, PIECES.slice(0, k).join('')); end({ n: k }); if (o.dies) setTimeout(() => process.exit(0), 50); } else note({ n: k, at: Date.now() }); }, 10); }
}, 5);
process.stdin.on('end', () => process.exit(0));
process.stdin.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\\n')) >= 0) { let m = null; try { m = JSON.parse(b.slice(0, i)); } catch { } b = b.slice(i + 1); if (!m) continue;
  if (K === 'cc') { if (m.type === 'control_request') { out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id, response: {} } }); if (m.request && m.request.subtype === 'interrupt') out({ type: 'result', subtype: 'error_during_execution', is_error: true, result: '', session_id: 's' }); } else if (m.type === 'user') { out({ type: 'system', subtype: 'init', session_id: 's', cwd: D, tools: [], model: 'm' }); note({ did: 'turn' }); } }
  if (K === 'acp') { const say = (result) => out({ jsonrpc: '2.0', id: m.id, result }); if (m.method === 'initialize') say({ protocolVersion: 1, agentCapabilities: {} }); else if (m.method === 'session/new') say({ sessionId: 'ses' }); else if (m.method === 'session/prompt') { prompt = m.id; note({ did: 'turn' }); } else if (m.method === 'session/cancel') over('stop'); else if (m.id !== undefined && m.method) say({}); }
  if (K === 'cx' && m.id !== undefined && m.method) { if (m.method === 'turn/start') turn = 'turn-' + m.id; out({ id: m.id, result: m.method === 'thread/start' ? { thread: { id: 'th' } } : m.method === 'turn/start' ? { turn: { id: turn } } : {} }); if (m.method === 'turn/start') { out({ method: 'turn/started', params: { threadId: 'th', turn: { id: turn, status: 'inProgress' } } }); note({ did: 'turn' }); } if (m.method === 'turn/interrupt') over('stop'); }
  if (K === 'agy') note({ did: 'turn' }); } });
if (K === 'agy') out({ event: 'init', conversation_id: C, init: { cwd: D, tools: [], permission_mode: 'own' } });
`, { mode: 0o755 });

// ── what a wrapper writes, counted in the process itself: by kind of file, its bytes and its syncs, told ten times a second ──
const COUNT = path.join(HOME, 'count.cjs');
fs.writeFileSync(COUNT, `const fs = require('fs'); if (/-wrapper\\.js$/.test(process.argv[1] || '')) {
const N = { whole: 0, behind: 0, side: 0, other: 0, syncs: 0, renames: 0 }, where = new Map(), o = fs.openSync, w = fs.writeSync, wf = fs.writeFileSync, af = fs.appendFileSync, rn = fs.renameSync, sz = (x) => (typeof x === 'string' ? Buffer.byteLength(x) : x && x.length) || 0;
const kind = (p) => (/\\.buf\\.\\d+\\.tmp$/.test(String(p)) ? 'whole' : /\\.buf$/.test(String(p)) ? 'behind' : /w\\.json/.test(String(p)) ? 'side' : 'other');
fs.openSync = (p, ...a) => { const fd = o(p, ...a); where.set(fd, kind(p)); return fd; }; fs.writeSync = (fd, x, ...a) => { const n = w(fd, x, ...a); N[where.get(fd) || 'other'] += n; return n; };
fs.writeFileSync = (p, x, ...a) => { N[typeof p === 'number' ? where.get(p) || 'other' : kind(p)] += sz(x); return wf(p, x, ...a); }; fs.appendFileSync = (p, x, ...a) => { N[kind(p)] += sz(x); return af(p, x, ...a); };
for (const s of ['fsyncSync', 'fdatasyncSync']) { const f = fs[s]; fs[s] = (fd) => { N.syncs++; return f(fd); }; }
const F = process.env.STAND_DIR + '/count'; setInterval(() => { wf(F + '.t', JSON.stringify(N)); rn(F + '.t', F); }, 20).unref(); }
`);

// ── a tree that is the repo's but for the files named ──
let trees = 0; const tree = (files) => { const d = path.join(HOME, `tree-${++trees}`); fs.mkdirSync(path.join(d, 'data', 'bin'), { recursive: true }); for (const k of KINDS) fs.writeFileSync(path.join(d, WR[k]), files[WR[k]] || SRC[k]); if (!files['src/said-journal.js']) fs.symlinkSync(path.join(REPO, 'src'), path.join(d, 'src'));
  else { fs.mkdirSync(path.join(d, 'src')); for (const e of fs.readdirSync(path.join(REPO, 'src'))) if (e !== 'said-journal.js') fs.symlinkSync(path.join(REPO, 'src', e), path.join(d, 'src', e)); fs.writeFileSync(path.join(d, 'src', 'said-journal.js'), files['src/said-journal.js']); } return d; };
let nth = 0;
/** one wrapper over the stand-in, ready: its session is made */
const start = async (kind, root = REPO, env = {}) => {
  const d = path.join(HOME, `s${++nth}`), buf = path.join(d, 'w.buf'); fs.mkdirSync(d);
  const w = spawn(process.execPath, ['--require', COUNT, path.join(root, WR[kind]), buf, path.join(d, 'w.json'), ...(kind === 'agy' ? [STAND] : [process.execPath, STAND])], { stdio: ['pipe', 'pipe', 'ignore'],
    env: { ...process.env, HOME: d, STAND_KIND: kind, STAND_DIR: d, ACP_WEBUI_CWD: d, ACP_WEBUI_BACKEND: 'opencode', AGY_WEBUI_CWD: d, AGY_WEBUI_BACKEND: 'antigravity', AGY_WEBUI_AUTH_GRACE_MS: '20000', CODEX_WEBUI_CWD: d, CLAUDE_WEBUI_SESSION_ID: '', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_API: '', VIBESPACE_SESSION_TOKEN: '', ...env } });
  let got = ''; w.stdout.on('data', (x) => { got += x; }); w.stdin.on('error', () => { });
  const gone = new Promise((r) => w.on('close', r)), said = () => json(path.join(d, 'said')) || {};
  const c = { d, buf, gone, said, out: () => got, count: () => json(path.join(d, 'count')) || {}, kill: (sig) => { w.kill(sig); return gone; }, send: (o) => w.stdin.write(J(o) + '\n'), end: () => { w.kill('SIGKILL'); return gone; },
    ask: (o) => { try { fs.unlinkSync(path.join(d, 'said')); } catch { } fs.writeFileSync(path.join(d, 'do.t'), J(o)); fs.renameSync(path.join(d, 'do.t'), path.join(d, 'do')); }, did: (what) => until(() => said().did === what, `${kind}: ${what}`),
    turn: async () => { try { fs.unlinkSync(path.join(d, 'said')); } catch { } c.send(kind === 'cc' ? { type: 'user', message: { role: 'user', content: 'go on' }, webui_msg_id: 'm1', uuid: '00000000-0000-4000-8000-000000000001' } : { type: 'chat-input', msgId: 'm1', text: 'go on' }); await c.did('turn'); } };
  await until(() => { const m = json(path.join(d, 'w.json')); return m && (kind === 'cc' ? m.childPid : kind === 'cx' ? m.threadId : m.sessionId); }, `${kind}: its session`); return c;
};
const BACKEND = { cc: 'claude', cx: 'codex', acp: 'opencode', agy: 'antigravity' };
/** what a hub that starts now draws from this file: the text of the answer that began last */
const drawn = (kind, bytes) => { const mm = createMessageManager(BACKEND[kind], 'x'); mm.convertHistory(bytes.split('\n').flatMap((l) => { try { return l ? [JSON.parse(l)] : []; } catch { return []; } })); const all = mm.messages.filter((m) => m.role === 'assistant' && m.content?.[0]?.type === 'text' && /^w0 /.test(m.content[0].text)); return all.length ? all.at(-1).content[0].text : ''; };
const lettersOf = (kind, bytes) => bytes.split('\n').filter((l) => (kind === 'cx' ? l.includes('"agent_message_delta"') : l.includes('"agent_message_chunk"') && l.includes('"text":"w')));
return { HOME, SJ, SJ_SRC, SRC, WR, BACKEND, KINDS, WRITERS, PIECES, upTo, text, json, until, tree, start, drawn, lettersOf };
};
