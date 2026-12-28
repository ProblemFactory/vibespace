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
const SJ = require(path.join(REPO, 'src/said-journal.js')), { createMessageManager } = require(path.join(REPO, 'src/normalizers.js')), { CodexSessionMessages } = require(path.join(REPO, 'src/codex-session-store.js'));
const WR = { cc: 'data/bin/chat-wrapper.js', cx: 'data/bin/codex-chat-wrapper.js', acp: 'data/bin/acp-wrapper.js', agy: 'data/bin/agy-wrapper.js' }, KINDS = Object.keys(WR), WRITERS = KINDS.slice(1), SRC = Object.fromEntries(KINDS.map((k) => [k, read(WR[k])])), SJ_SRC = read('src/said-journal.js');

// ── the program each wrapper runs: it answers what it is asked, and does what the file `do` in its folder says: { fill } older lines of 4 KB, { work: n } tools of 1 KB one behind the other every 200 ms, { write: n } pieces
//    of an answer, one every 10 ms, then its end unless { open }, a tool behind them where { tool }, those of a second answer (v0 v1 …) between them where { two }, its own end where { dies }. What it has written stands in `said`,
//    with all its bytes (`wrote`). Under STAND_LATE Codex refuses the conversation, and says ten pieces more once its input is closed ──
const PIECES = Array.from({ length: 400 }, (_, i) => `w${i} `), upTo = (n) => PIECES.slice(0, n).join('');
const STAND = path.join(HOME, 'stand-in.cjs');
fs.writeFileSync(STAND, `#!${process.execPath}
const fs = require('fs'), K = process.env.STAND_KIND, D = process.env.STAND_DIR, PIECES = ${J(PIECES)}, KB = 'k'.repeat(1000), FOUR = 'f'.repeat(4000);
if (process.argv.includes('--version')) { console.log('1.5.32'); process.exit(0); }
let wrote = 0; const out = (o) => { const s = JSON.stringify(o) + '\\n'; wrote += Buffer.byteLength(s); process.stdout.write(s); }, LATE = !!process.env.STAND_LATE, C = 'c0000000-0000-4000-8000-000000000001'; let b = '', prompt = null, turn = null, n = 0, it = 0, writes = null;   // writes: the answer whose pieces Claude's stand-in says as its own stream does
const up = (u) => out({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'ses', update: u } }), step = (s) => out({ event: 'step_update', step_update: { conversation_id: C, ...s } }), item = (when, i) => out({ method: 'item/' + when, params: { threadId: 'th', turnId: turn || 't0', item: i } });
const DO = {
  cc: { whole: (t) => out({ type: 'assistant', message: { id: 'm' + (++it), role: 'assistant', content: [{ type: 'text', text: t }] } }), tool: () => { const id = 'tu' + (++it); out({ type: 'assistant', message: { id: 'm' + it, role: 'assistant', content: [{ type: 'tool_use', id, name: 'Bash', input: { command: 'ls' } }] } }); out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: KB }] } }); if (it % 5 === 0) out({ type: 'result', subtype: 'success', is_error: false, result: 'done', session_id: 's' }); },
    piece: (id, t) => { const M = 'msg_' + id, ev = (event) => out({ type: 'stream_event', event, parent_tool_use_id: null, session_id: 's' }); if (writes !== id) { writes = id; out({ type: 'system', subtype: 'status', status: 'requesting', session_id: 's' }); ev({ type: 'message_start', message: { id: M, role: 'assistant', content: [] } }); ev({ type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }); } ev({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: t } }); },
    end: (id, t) => { out({ type: 'assistant', message: { id: 'msg_' + id, role: 'assistant', content: [{ type: 'text', text: t }] } }); for (const event of [{ type: 'content_block_stop', index: 0 }, { type: 'message_stop' }]) out({ type: 'stream_event', event, parent_tool_use_id: null, session_id: 's' }); } },
  cx: { whole: (t) => item('completed', { type: 'agentMessage', id: 'i' + (++it), text: t }), tool: () => { const c = { type: 'commandExecution', id: 'i' + (++it), command: 'ls', cwd: '/', status: 'inProgress' }; item('started', c); item('completed', { ...c, status: 'completed', exitCode: 0, aggregatedOutput: KB }); }, piece: (id, t) => out({ method: 'item/agentMessage/delta', params: { threadId: 'th', turnId: turn || 't0', itemId: id, delta: t } }), end: (id, t) => item('completed', { type: 'agentMessage', id, text: t }) },
  acp: { whole: (t) => up({ sessionUpdate: 'agent_message_chunk', messageId: 'o' + (++it), content: { type: 'text', text: t } }), tool: () => { const toolCallId = 't' + (++it); up({ sessionUpdate: 'tool_call', toolCallId, title: 'ls', kind: 'execute', status: 'pending' }); up({ sessionUpdate: 'tool_call_update', toolCallId, status: 'completed', content: [{ type: 'content', content: { type: 'text', text: KB } }] }); }, piece: (id, t) => up({ sessionUpdate: 'agent_message_chunk', messageId: id, content: { type: 'text', text: t } }), end: () => { } },
  agy: { whole: (t) => step({ step_index: ++it, state: 'DONE', step_type: 'agent_response', text_delta: t }), tool: () => { const i = ++it, tool_info = { name: 'run_command', parameters: { CommandLine: 'ls' } }; step({ step_index: i, state: 'ACTIVE', step_type: 'tool', tool_name: 'run_command', tool_info }); step({ step_index: i, state: 'DONE', step_type: 'tool', tool_name: 'run_command', tool_info: { ...tool_info, output: KB } }); }, piece: (id, t) => step({ step_index: 9000 + Number(id.slice(1)), state: 'ACTIVE', step_type: 'agent_response', text_delta: t }), end: (id) => step({ step_index: 9000 + Number(id.slice(1)), state: 'DONE', step_type: 'agent_response' }) },
}[K];
const over = (how) => { if (K === 'acp' && prompt !== null) out({ jsonrpc: '2.0', id: prompt, result: { stopReason: how === 'stop' ? 'cancelled' : 'end_turn' } }); if (K === 'cx' && turn) out({ method: 'turn/completed', params: { threadId: 'th', turn: { id: turn, status: how === 'stop' ? 'interrupted' : 'completed' } } }); prompt = turn = null; };
let job = null; const note = (o) => { fs.writeFileSync(D + '/said.t', JSON.stringify({ ...o, wrote })); fs.renameSync(D + '/said.t', D + '/said'); };
setInterval(() => {
  if (job) return; let o = null; try { o = JSON.parse(fs.readFileSync(D + '/do', 'utf8')); fs.unlinkSync(D + '/do'); } catch { return; }
  if (o.end) { over('end'); note({ did: 'end' }); return; }
  if (o.helper) { out({ type: 'user', parent_tool_use_id: 'tu_h', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'tu_x', content: 'of a helper' }] }, session_id: 's' }); note({ did: 'helper' }); return; }   // (Claude's: a line of a helper that works on behind the turn)
  const t0 = Date.now(); let k = 0; const end = (x) => { clearInterval(job); job = null; note({ did: Object.keys(o)[0], ...x }); };
  if (o.fill) { for (let i = 0; i < o.fill; i++) DO.whole('old ' + i + ' ' + FOUR); note({ did: 'fill' }); return; }
  if (o.work) job = setInterval(() => { if (k >= o.work) end({}); else { DO.tool(); k++; } }, 200);
  if (o.write) { const id = 'a' + (++n), id2 = o.two ? 'a' + (++n) : null, second = PIECES.map((p) => p.replace('w', 'v')); job = setInterval(() => { const due = Math.min(o.write, Math.floor((Date.now() - t0) / 10)); while (k < due) { DO.piece(id, PIECES[k]); if (id2) DO.piece(id2, second[k]); k++; } if (o.tool && k >= o.write) DO.tool(); if (k >= o.write) { if (!o.open) { DO.end(id, PIECES.slice(0, k).join('')); if (id2) DO.end(id2, second.slice(0, k).join('')); } end({ n: k }); if (o.dies) setTimeout(() => process.exit(0), 50); } else note({ n: k, at: Date.now() }); }, 10); }
}, 5);
process.stdin.on('end', () => { if (!LATE) process.exit(0); for (let i = 0; i < 10; i++) DO.piece('a1', PIECES[i]); setTimeout(() => process.exit(0), 50); }); if (LATE) process.on('SIGTERM', () => { });
process.stdin.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\\n')) >= 0) { let m = null; try { m = JSON.parse(b.slice(0, i)); } catch { } b = b.slice(i + 1); if (!m) continue;
  if (K === 'cc') { if (m.type === 'control_request') { out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id, response: {} } }); if (m.request && m.request.subtype === 'interrupt') out({ type: 'result', subtype: 'error_during_execution', is_error: true, result: '', session_id: 's' }); } else if (m.type === 'user') { out({ type: 'system', subtype: 'init', session_id: 's', cwd: D, tools: [], model: 'm' }); note({ did: 'turn' }); } }
  if (K === 'acp') { const say = (result) => out({ jsonrpc: '2.0', id: m.id, result }); if (m.method === 'initialize') say({ protocolVersion: 1, agentCapabilities: {} }); else if (m.method === 'session/new') say({ sessionId: 'ses' }); else if (m.method === 'session/prompt') { prompt = m.id; note({ did: 'turn' }); } else if (m.method === 'session/cancel') over('stop'); else if (m.id !== undefined && m.method) say({}); }
  if (K === 'cx' && m.id !== undefined && m.method) { if (m.method === 'turn/start') turn = 'turn-' + m.id; if (LATE && m.method === 'thread/start') { out({ id: m.id, error: { code: -32000, message: 'no such conversation' } }); continue; } out({ id: m.id, result: m.method === 'thread/start' ? { thread: { id: 'th' } } : m.method === 'turn/start' ? { turn: { id: turn } } : {} }); if (m.method === 'turn/start') { out({ method: 'turn/started', params: { threadId: 'th', turn: { id: turn, status: 'inProgress' } } }); note({ did: 'turn' }); } if (m.method === 'turn/interrupt') over('stop'); }
  if (K === 'agy') note({ did: 'turn' }); } });
if (K === 'agy') out({ event: 'init', conversation_id: C, init: { cwd: D, tools: [], permission_mode: 'own' } });
`, { mode: 0o755 });

// ── what a wrapper writes, counted in the process itself: by kind of file, its bytes and its syncs, and the bytes it has read of its program. Under STAND_CLOCK its clock goes on by a millisecond at each look, as if every
//    two looks were one apart: what is read of a time is then never by luck the same ──
const COUNT = path.join(HOME, 'count.cjs');
fs.writeFileSync(COUNT, `const fs = require('fs'); if (/-wrapper\\.js$/.test(process.argv[1] || '')) {
const N = { whole: 0, behind: 0, side: 0, other: 0, syncs: 0, read: 0 }, cp = require('child_process'), sp = cp.spawn, where = new Map(), o = fs.openSync, w = fs.writeSync, wf = fs.writeFileSync, af = fs.appendFileSync, rn = fs.renameSync, sz = (x) => (typeof x === 'string' ? Buffer.byteLength(x) : x && x.length) || 0;
const kind = (p) => (/\\.buf\\.\\d+\\.tmp$/.test(String(p)) ? 'whole' : /\\.buf$/.test(String(p)) ? 'behind' : /w\\.json/.test(String(p)) ? 'side' : 'other');
fs.openSync = (p, ...a) => { const fd = o(p, ...a); where.set(fd, kind(p)); return fd; }; fs.writeSync = (fd, x, ...a) => { const n = w(fd, x, ...a); N[where.get(fd) || 'other'] += n; return n; };
fs.writeFileSync = (p, x, ...a) => { N[typeof p === 'number' ? where.get(p) || 'other' : kind(p)] += sz(x); return wf(p, x, ...a); }; fs.appendFileSync = (p, x, ...a) => { N[kind(p)] += sz(x); return af(p, x, ...a); };
for (const s of ['fsyncSync', 'fdatasyncSync']) { const f = fs[s]; fs[s] = (fd) => { N.syncs++; return f(fd); }; }
cp.spawn = (...a) => { const c = sp(...a); if (c.stdout) c.stdout.on('data', (x) => { N.read += sz(x); }); return c; };
if (process.env.STAND_CLOCK) { const R = Date; let on = 0; const look = () => R.now() + (on += 1); globalThis.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(look()); } static now() { return look(); } }; }
const F = process.env.STAND_DIR + '/count'; setInterval(() => { wf(F + '.t', JSON.stringify(N)); rn(F + '.t', F); }, 20).unref(); }
`);

// ── a tree that is the repo's but for the files named ──
let trees = 0; const tree = (files) => { const d = path.join(HOME, `tree-${++trees}`); fs.mkdirSync(path.join(d, 'data', 'bin'), { recursive: true }); for (const k of KINDS) fs.writeFileSync(path.join(d, WR[k]), files[WR[k]] || SRC[k]); if (!files['src/said-journal.js']) fs.symlinkSync(path.join(REPO, 'src'), path.join(d, 'src'));
  else { fs.mkdirSync(path.join(d, 'src')); for (const e of fs.readdirSync(path.join(REPO, 'src'))) if (e !== 'said-journal.js') fs.symlinkSync(path.join(REPO, 'src', e), path.join(d, 'src', e)); fs.writeFileSync(path.join(d, 'src', 'said-journal.js'), files['src/said-journal.js']); } return d; };
let nth = 0; const kids = new Set(); process.on('exit', () => { for (const w of kids) if (w.exitCode === null && w.signalCode === null) { try { w.kill('SIGKILL'); } catch { } } });   // this suite's own wrappers, by their handles, also where a scene threw; a stand-in ends with its input
/** one wrapper over the stand-in, ready: its session is made */
const start = async (kind, root = REPO, env = {}) => {
  const d = path.join(HOME, `s${++nth}`), buf = path.join(d, 'w.buf'); fs.mkdirSync(d);
  const w = spawn(process.execPath, ['--require', COUNT, path.join(root, WR[kind]), buf, path.join(d, 'w.json'), ...(kind === 'agy' ? [STAND] : [process.execPath, STAND])], { stdio: ['pipe', 'pipe', 'ignore'],
    env: { ...process.env, HOME: d, STAND_KIND: kind, STAND_DIR: d, ACP_WEBUI_CWD: d, ACP_WEBUI_BACKEND: 'opencode', AGY_WEBUI_CWD: d, AGY_WEBUI_BACKEND: 'antigravity', AGY_WEBUI_AUTH_GRACE_MS: '20000', CODEX_WEBUI_CWD: d, CLAUDE_WEBUI_SESSION_ID: '', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_API: '', VIBESPACE_SESSION_TOKEN: '', ...env } });
  kids.add(w); let got = ''; w.stdout.on('data', (x) => { got += x; }); w.stdin.on('error', () => { });
  const gone = new Promise((r) => w.on('close', r)), said = () => json(path.join(d, 'said')) || {};
  const c = { d, buf, pid: w.pid, gone, said, out: () => got, count: () => json(path.join(d, 'count')) || {}, kill: (sig) => { w.kill(sig); return gone; }, send: (o) => w.stdin.write(J(o) + '\n'), end: () => { w.kill('SIGKILL'); return gone; },
    ask: (o) => { try { fs.unlinkSync(path.join(d, 'said')); } catch { } fs.writeFileSync(path.join(d, 'do.t'), J(o)); fs.renameSync(path.join(d, 'do.t'), path.join(d, 'do')); }, did: (what) => until(() => said().did === what, `${kind}: ${what}`),
    heard: (n) => until(() => { const s = said(); return s.n === n && (c.count().read || 0) >= s.wrote; }, `${kind}: the pieces, read`),   // (what the program wrote was read, and what is written of it was written: a chunk is worked off in the turn that brings it)
    turn: async () => { try { fs.unlinkSync(path.join(d, 'said')); } catch { } c.send(kind === 'cc' ? { type: 'user', message: { role: 'user', content: 'go on' }, webui_msg_id: 'm1', uuid: '00000000-0000-4000-8000-000000000001' } : { type: 'chat-input', msgId: 'm1', text: 'go on' }); await c.did('turn'); } };
  if (!env.STAND_LATE) await until(() => { const m = json(path.join(d, 'w.json')); return m && (kind === 'cc' ? m.childPid : kind === 'cx' ? m.threadId : m.sessionId); }, `${kind}: its session`); return c;
};
const BACKEND = { cc: 'claude', cx: 'codex', acp: 'opencode', agy: 'antigravity' };
/** the texts a hub that starts now draws from this file, by the road each program's file takes there: Codex's is ordered by TIME first (CodexSessionMessages, mergeCodexRecords), the others' stand as they lie */
const texts = (kind, bytes) => { const mm = createMessageManager(BACKEND[kind], 'x'); mm.convertHistory(kind === 'cx' ? new CodexSessionMessages({ buffer: bytes }, 'x', { ringOnly: true }).raw() : bytes.split('\n').flatMap((l) => { try { return l ? [JSON.parse(l)] : []; } catch { return []; } })); return mm.messages.filter((m) => m.role === 'assistant' && m.content?.[0]?.type === 'text').map((m) => m.content[0].text); };
/** …and of them the answer that began last */
const drawn = (kind, bytes) => texts(kind, bytes).filter((t) => t.startsWith('w0 ')).at(-1) || '';
const lettersOf = (kind, bytes) => bytes.split('\n').filter((l) => (kind === 'cx' ? l.includes('"agent_message_delta"') : l.includes('"agent_message_chunk"') && l.includes('"text":"w')));
return { HOME, SJ, SJ_SRC, SRC, WR, BACKEND, KINDS, WRITERS, PIECES, upTo, text, json, until, tree, start, texts, drawn, lettersOf };
};
