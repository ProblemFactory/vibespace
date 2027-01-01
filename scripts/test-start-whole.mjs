#!/usr/bin/env node
// WHAT EVERYBODY SEES OF A CONVERSATION IS THE SAME BEHIND A START OF THE HUB, field by field (row B-5418). A real hub in a tree of its own, and a stand-in for each program (Claude Code, Codex, OpenCode, Antigravity) in the middle of a turn: a text that is over, and a command that
// runs on; and beside it one that stands still for a yes. A page that has just come takes the whole row of the list and the whole answer to its attach; the hub is ended (killed, and in order), the programs go on, another hub starts, and a new page takes both again.
// EVERY FIELD IS HELD AGAINST ITSELF. What may differ stands in MAY with its reason; a new field is compared without anybody having to think of it.
// HEAVY: a server and four programs (stand-ins; no program of a vendor is started). RED CONTROLS: the comparison itself.
import { freePorts, vncEnv } from './scratch.mjs';
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { standInsOnly, pathWithout } from './lib/standin-reach.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, step = 100) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await sleep(step); } };
const { ok, report } = checker({ whole: true }), WS = require('ws');

// ── what may differ, and why ──
const MAY = {
  row: {
    browserLive: 'the browsers of this machine are looked at anew, in the turn behind the restore', auth: 'which sign-in its process holds is read off it some seconds behind a start',
    'browserFact.own.kept': 'of a browser that was never opened nothing is kept: told by nothing, or by zeros once its keeper has looked', 'browserFact.digest': 'the same, in one word',
  },
  attached: {
    attachId: 'the name of this very attach', normEpoch: 'the name of the list, made with it', opSeq: 'the count of what this hub has sent', cutSeq: 'the same', slab: 'the page of messages: compared by its cards (below)', inList: 'the name of the list', taken: 'what this hub life took', takenReachMs: 'how long this hub life is', residentMark: 'when this hub read the file', streamingSays: 'which sentence stands over the box: said anew with the next word of the program', streamingLabel: 'the same',
    messages: 'their ids are this list\'s: compared by what they say (below)', turnMap: 'by those ids', totalCount: 'the same count as those', 'draftPictures.life': 'the name of this hub life',
  },
};

// ── the programs: one stand-in, which speaks as each of the four ──
const root = mintRoot('start-whole'), REAL = ['claude', 'codex', 'gemini', 'agy', 'opencode'], PATH = [path.join(root, 'bin'), pathWithout(REAL)].join(':');
/** a home whose login shells say the same search path behind whatever the machine's own profile lays: none of its programs is in reach */
const homeOf = (name) => { const HOME = path.join(root, name); fs.mkdirSync(HOME, { recursive: true }); for (const f of ['.profile', '.bash_profile', '.zprofile', '.zlogin']) fs.writeFileSync(path.join(HOME, f), `export PATH='${PATH}'\n`); for (const d of ['.claude/projects', '.claude/sessions', '.codex', '.config', '.vibespace', 'proj', '.gemini']) fs.mkdirSync(path.join(HOME, d), { recursive: true }); return HOME; };
const STAND = path.join(root, 'stand.cjs'), C = 'c0000000-0000-4000-8000-000000000001', CL = 'f01d0000-0000-4000-8000-0000000000a1', CX = '019b0000-0000-7000-8000-0000000000a1';
fs.writeFileSync(STAND, `#!${process.execPath}
const fs = require('fs'), K = process.env.STAND_KIND, args = process.argv.slice(2), out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
if (args.includes('--version') || args.includes('version')) { console.log(({ cc: '2.1.358 (Claude Code)', cx: 'codex-cli 0.150.0', acp: '1.5.32', agy: '1.0.16' })[K]); process.exit(0); }
if (args.includes('--help')) { console.log('usage'); process.exit(0); }
const CL = ${J(CL.slice(0, -12))} + String(process.pid).padStart(12, '0'), CX = ${J(CX.slice(0, -12))} + String(process.pid).padStart(12, '0'), SES = 'ses-' + process.pid, CO = ${J(C.slice(0, -12))} + String(process.pid).padStart(12, '0');
let b = '', on = false; const at = () => new Date().toISOString(), path = require('path'), HOME = process.env.HOME, file = (f, ...rows) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.appendFileSync(f, rows.map((r) => JSON.stringify(r) + '\\n').join('')); };
// what Claude Code and Codex keep of a conversation themselves: the person's words stand there
const kept = { cc: (text) => file(path.join(HOME, '.claude/projects', process.cwd().replace(/[^a-zA-Z0-9]/g, '-'), CL + '.jsonl'), { type: 'user', uuid: 'e1', timestamp: at(), sessionId: CL, cwd: process.cwd(), message: { role: 'user', content: text } }),
  cx: (text) => file(path.join(HOME, '.codex/sessions', at().slice(0, 10).replace(/-/g, '/'), 'rollout-' + at().slice(0, 19).replace(/:/g, '-') + '-' + CX + '.jsonl'), { timestamp: at(), type: 'session_meta', payload: { id: CX, cwd: process.cwd(), cli_version: '0.150.0' } }, { timestamp: at(), type: 'event_msg', payload: { type: 'user_message', message: text } }) }[K];
const say = {
  cc: () => { const sid = CL; out({ type: 'system', subtype: 'init', session_id: sid, uuid: 'i1', model: 'claude-opus-5-6', cwd: process.cwd(), tools: ['Bash'], permissionMode: 'default', claude_code_version: '2.1.358' }); out({ type: 'system', subtype: 'session_state_changed', state: 'running', uuid: 's1', session_id: sid }); out({ type: 'assistant', uuid: 'a1', timestamp: at(), session_id: sid, message: { id: 'm1', type: 'message', role: 'assistant', model: 'claude-opus-5-6', content: [{ type: 'text', text: 'the first part is done' }], usage: { input_tokens: 9, output_tokens: 4 } } }); out({ type: 'assistant', uuid: 'a2', timestamp: at(), session_id: sid, message: { id: 'm2', type: 'message', role: 'assistant', model: 'claude-opus-5-6', content: [{ type: 'tool_use', id: 'T1', name: 'Bash', input: { command: 'make' } }], usage: { input_tokens: 9, output_tokens: 4 } } }); },
  cx: () => { const t = { threadId: CX, turnId: 'turn-1' }, item = (when, i) => out({ method: 'item/' + when, params: { ...t, item: i } }); out({ method: 'turn/started', params: { threadId: t.threadId, turn: { id: 'turn-1', status: 'inProgress' } } }); item('completed', { type: 'agentMessage', id: 'i1', text: 'the first part is done' }); item('started', { type: 'commandExecution', id: 'i2', command: 'make', cwd: '/', status: 'inProgress' }); },
  acp: () => { const up = (u) => out({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: SES, update: u } }); up({ sessionUpdate: 'agent_message_chunk', messageId: 'o1', content: { type: 'text', text: 'the first part is done' } }); up({ sessionUpdate: 'tool_call', toolCallId: 't1', title: 'make', kind: 'execute', status: 'in_progress' }); },
  agy: () => { const step = (s) => out({ event: 'step_update', step_update: { conversation_id: CO, ...s } }); step({ step_index: 1, state: 'DONE', step_type: 'agent_response', text_delta: 'the first part is done' }); step({ step_index: 2, state: 'ACTIVE', step_type: 'tool_call', tool_info: { name: 'run_command', parameters: { CommandLine: 'make' } } }); },
}[K];
const asks = { cc: () => { out({ type: 'control_request', request_id: 'R1', request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'make' }, tool_use_id: 'T1' } }); out({ type: 'system', subtype: 'session_state_changed', state: 'requires_action', uuid: 's2', session_id: CL }); },
  cx: () => out({ id: 901, method: 'item/commandExecution/requestApproval', params: { threadId: CX, turnId: 'turn-1', itemId: 'i2', command: 'make', cwd: '/' } }),
  acp: () => out({ jsonrpc: '2.0', id: 901, method: 'session/request_permission', params: { sessionId: SES, toolCall: { toolCallId: 't1', title: 'make', kind: 'execute' }, options: [{ optionId: 'a', name: 'Allow', kind: 'allow_once' }, { optionId: 'r', name: 'Reject', kind: 'reject_once' }] } }) }[K];
const begins = (text, whole) => { if (on) return; on = true; kept?.(text); setTimeout(() => { say(); if (/ask me first/.test(whole)) asks?.(); }, 50); };
process.stdin.on('end', () => process.exit(0));
process.stdin.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\\n')) >= 0) { let m = null; try { m = JSON.parse(b.slice(0, i)); } catch { } b = b.slice(i + 1); if (!m) continue;
  if (K === 'cc') { if (m.type === 'control_request') out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id, response: {} } }); else if (m.type === 'user') begins(/ask me first/.test(JSON.stringify(m)) ? 'build it, ask me first' : 'build it', JSON.stringify(m)); }
  if (K === 'cx' && m.id !== undefined && m.method) { out({ id: m.id, result: m.method === 'thread/start' ? { thread: { id: CX }, model: 'gpt-5.6', approvalPolicy: 'on-request', sandbox: { type: 'workspaceWrite' } } : m.method === 'turn/start' ? { turn: { id: 'turn-1' } } : {} }); if (m.method === 'turn/start') begins(/ask me first/.test(JSON.stringify(m)) ? 'build it, ask me first' : 'build it', JSON.stringify(m)); }
  if (K === 'acp' && m.id !== undefined && m.method) { if (m.method === 'session/prompt') { begins('', JSON.stringify(m)); continue; } out({ jsonrpc: '2.0', id: m.id, result: m.method === 'initialize' ? { protocolVersion: 1, agentCapabilities: {} } : m.method === 'session/new' ? { sessionId: SES } : {} }); }
  if (K === 'agy') begins('', JSON.stringify(m)); } });
if (K === 'agy') out({ event: 'init', conversation_id: CO, init: { cwd: process.cwd(), tools: [], permission_mode: 'own' } });
`, { mode: 0o755 });
const BIN = path.join(root, 'bin'), lay = (at, k) => { fs.mkdirSync(BIN, { recursive: true }); fs.writeFileSync(at, `#!/bin/sh\nSTAND_KIND=${k} exec '${process.execPath}' '${STAND}' "$@"\n`, { mode: 0o755 }); return at; };
const CMDS = { CLAUDE_CMD: lay(path.join(BIN, 'claude'), 'cc'), CODEX_CMD: lay(path.join(BIN, 'codex'), 'cx'), OPENCODE_CMD: lay(path.join(BIN, 'opencode'), 'acp'), ANTIGRAVITY_CMD: lay(path.join(BIN, 'agy'), 'agy') }, CHATS = ['claude', 'codex', 'opencode', 'antigravity', 'claude asks', 'codex asks', 'opencode asks'], PROGRAMS = { claude: 'Claude Code', codex: 'Codex', opencode: 'OpenCode', antigravity: 'Antigravity' };

// NO PROGRAM OF THIS MACHINE IS IN REACH: looked at before anything is started, on the path that is handed on and on the one that each login shell here says for itself
const env = { ...strippedEnv(), ...(await vncEnv()), ...CMDS, PATH, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' };
standInsOnly({ names: ['claude', 'codex', 'gemini', 'agy', 'opencode'], searchPath: env.PATH, roots: [root] });
{ const HOME = homeOf('home-asked'), says = ['/bin/bash', '/bin/dash', '/usr/bin/zsh', '/bin/sh'].filter((f) => fs.existsSync(f)).map((sh) => (/^VS=(.+)$/m.exec(execFileSync(sh, ['-lc', 'printf "\\nVS=%s\\n" "$PATH"'], { env: { ...env, HOME }, encoding: 'utf8', timeout: 9000 })) || [])[1] || '');
  if (!says.length || says.some((p) => !p)) throw new Error('the search path of a login shell here was not read: nothing was started'); standInsOnly({ names: REAL, searchPath: [PATH, ...says], roots: [root] }); }

// ── a hub over a tree of its own ──
const treeOf = (name, edit = null) => {
  const wt = path.join(root, name); execSync(`git worktree add --detach ${wt} HEAD`, { cwd: REPO, stdio: ['ignore', 'ignore', 'pipe'] });
  for (const f of ['src', 'public', 'server.js', 'package.json', path.join('data', 'bin'), 'docs']) { fs.rmSync(path.join(wt, f), { recursive: true, force: true }); fs.cpSync(path.join(REPO, f), path.join(wt, f), { recursive: true }); } fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(wt, 'node_modules')); edit?.(wt); return wt;
};
let logs = 0;
const hubOn = async (tree, port, HOME) => { const h = startHub({ root, tree, port, env: { ...env, HOME }, log: `hub-${++logs}` }); if (!await h.ready({ ms: 90000 })) { ok(false, 'the hub answers', h.log().slice(-3000)); report(); process.exit(1); } hubNow = h; return h; };
let hubNow = null;   // the hub that was started last, for its own words where a page finds nobody
const page = async (port) => { const ws = new WS(`ws://127.0.0.1:${port}/ws`), frames = []; ws.on('message', (d) => { try { frames.push(JSON.parse(d)); } catch { } }); await new Promise((res, rej) => { ws.on('open', res); ws.on('error', (e) => rej(new Error(`a page finds no hub at ${port}: ${e.message}\nthe last hub says:\n${hubNow ? hubNow.log().slice(-2500) : 'none was started'}`))); }); return { ws, frames, say: (m) => ws.send(J(m)), got: (f, ms = 20000) => until(() => frames.find(f), ms) }; };
const rowsOf = (p) => { const f = [...p.frames].reverse().find((x) => x.type === 'active-sessions'); return (f && f.sessions) || []; };
/** what a page that has just come sees of each: its row, and its answer */
const seen = async (port, ids) => { const p = await page(port), o = {}; await p.got((f) => f.type === 'active-sessions'); for (const id of ids) { p.say({ type: 'attach', sessionId: id }); const a = await p.got((f) => f.type === 'attached' && f.sessionId === id); o[id] = { attached: a || null }; } await sleep(1500); for (const id of ids) o[id].row = rowsOf(p).find((r) => r.id === id) || null; p.ws.close(); return o; };
// (the line that names the model as a chat begins is drawn as it begins: no list that is read anew has it, whatever it is read anew for)
const says = (a) => ((a && a.messages) || []).filter((m) => !(m.role === 'system' && /"system_info"/.test(J(m.content)))).map((m) => [m.role, m.toolCallId || null, J(m.content).replace(/"id":"[^"]*"/g, '').slice(0, 300), m.permission ? m.permission.requestId : null]);
const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** (`msgIndex`: a place in that very list, which begins behind the line that names the model where it is read anew) */
const V = (v) => J(v).replace(/"msgIndex":\d+,/g, '');
/** every field of both, one in another too, by its path */
const differs = (was, now, may, at = '') => [...new Set([...Object.keys(was || {}), ...Object.keys(now || {})])].flatMap((k) => { const p = at + k, a = (was || {})[k] ?? null, b = (now || {})[k] ?? null; return Object.hasOwn(may, p) || V(a) === V(b) ? [] : isMap(a) && isMap(b) ? differs(a, b, may, p + '.') : [`${p}: ${J(a).slice(0, 200)} → ${J(b).slice(0, 200)}`]; });

/** One scene: a hub, its end by `signal`, and the next one. THE TWO SCENES RUN BESIDE EACH OTHER UNDER ONE ROOT, so each ends its own hubs alone: an end of everything under the root takes the other scene's hub too, and its next page is refused. What is left ends with the suite (mintRoot) */
const scene = async (tree, signal) => {
  const HOME = homeOf('home-' + path.basename(tree)), CWD = path.join(HOME, 'proj'), [port] = await freePorts(1), h = await hubOn(tree, port, HOME), p = await page(port), ids = {};
  for (const what of CHATS) { const backend = what.split(' ')[0]; p.say({ type: 'create', reqId: 'q-' + what, backend, mode: 'chat', cwd: CWD, name: 'a chat of ' + what, cols: 80, rows: 24 }); const f = await p.got((x) => x.reqId === 'q-' + what && /^(created|error)$/.test(x.type)); if (f && f.sessionId && f.type === 'created') ids[what] = f.sessionId; else ok(false, `${PROGRAMS[backend]}: a chat opens over the stand-in`, f || h.log().slice(-1500)); }
  for (const [what, id] of Object.entries(ids)) { p.say({ type: 'attach', sessionId: id }); await p.got((f) => f.type === 'attached' && f.sessionId === id); p.say({ type: 'chat-input', sessionId: id, text: / asks$/.test(what) ? 'build it, ask me first' : 'build it' }); }
  await until(() => Object.values(ids).every((id) => /^(running|waiting)$/.test((rowsOf(p).find((r) => r.id === id) || {}).turn) && p.frames.some((f) => f.sessionId === id && /make/.test(J(f)))), 25000); await sleep(2500);
  const before = await seen(port, Object.values(ids)); p.ws.close(); await sleep(300); h.stop({ signal, hubOnly: true, ...(signal === 'SIGKILL' ? { graceMs: 0 } : {}) }); await sleep(500);
  const h2 = await hubOn(tree, port, HOME), q = await page(port); await until(() => Object.values(ids).every((id) => rowsOf(q).some((r) => r.id === id)), 30000); await sleep(4000); q.ws.close(); const after = await seen(port, Object.values(ids));
  for (const id of Object.values(ids)) { const w = await page(port); w.say({ type: 'kill', sessionId: id }); await sleep(200); w.ws.close(); } h2.stop({ hubOnly: true }); return { ids, before, after, log: h2.log().slice(-2500) };
};

const SIGNALS = ['SIGKILL', 'SIGTERM'], trees = SIGNALS.map((s) => treeOf(s.toLowerCase())), scenes = await Promise.all(SIGNALS.map((s, i) => scene(trees[i], s)));
for (const [i, s] of scenes.entries()) {
  console.log(i ? '② a hub that ends in order' : '① a hub that is killed');
  for (const [what, id] of Object.entries(s.ids)) {
    const b = s.before[id], a = s.after[id], asks = / asks$/.test(what), name = PROGRAMS[what.split(' ')[0]] + (asks ? ', which waits for a yes' : ''), waits = ((b.attached || {}).pendingAsks || []).length; ok(b.row && b.attached && b.row.turn !== 'idle' && b.attached.isStreaming === true && (!asks || waits === 1), `${name}: in the middle of its turn before`, b.row && { turn: b.row.turn, streaming: b.attached && b.attached.isStreaming, asks: (b.attached || {}).pendingAsks });
    const r = differs(b.row, a.row, MAY.row), t = differs(b.attached, a.attached, MAY.attached); ok(a.row && !r.length, `${name}: its row in the list, ${Object.keys(b.row || {}).length} fields, is the same`, r); ok(a.attached && !t.length, `${name}: the answer to a page that opens it, ${Object.keys(b.attached || {}).length} fields, is the same`, t);
    ok(J(says(b.attached)) === J(says(a.attached)), `${name}: and so is what it says`, { before: says(b.attached), after: says(a.attached) });
  }
}
ok(J(differs({ a: 1, n: { x: 1, y: 2 } }, { a: 1, n: { x: 1, y: 3 }, more: 0 }, {})) === J(['n.y: 2 → 3', 'more: null → 0']) && !differs({ n: { y: 2 } }, { n: { y: 3 } }, { 'n.y': 'why' }).length, 'RED CONTROL: a field that a start changes is named, also one that nobody has thought of, and one inside another');
report('test-start-whole');
process.exit(process.exitCode || 0);
