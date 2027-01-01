// WHAT A CONVERSATION DOES NOW, ASKED BEHIND THE WHOLE ROAD (row B-5418, 主开发 r19864; scripts/test-states-by-program.mjs): the product's own, from a program's line to the word that a page shows. Stood in for: the program, the terminal line it speaks through, the engines of accounts and usage.
//   hubOf(dir)                     → { open(backend, more) → a chat as the hub holds it: { s, hears(line), word(), ends() } }: the REAL reader of its stream (src/server/stdout), its REAL list, the REAL hub's reading and the REAL verdict · `hub`, `tick()`: …and what it tells the pages that look, at the times a test says
//   walk(chat, records)            hands it one record after the other and asks the word behind each → [[what was said, the word], …], equal words behind each other once
//   played(wrapper, agent, …)      a REAL wrapper over a program that says a script (PLAYER): what it hands the hub, in its order
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('../..', import.meta.url).pathname), need = (f) => require(path.join(REPO, f));

/** `mod(file)`: the module in its place (a red copy), else the product's own */
export function hubOf(dir, { mod = need } = {}) {
  const NOW = need('src/conv-now.js'), HUB = mod('src/server/conv-now.js'), N = need('src/normalizers.js'), { turnOf } = need('src/server/turn-facts.js'), said = [];
  const anyOf = (own) => new Proxy(own, { get: (t, k) => (k in t ? t[k] : () => undefined), has: () => true }), all = new Map(), B = path.join(dir, 'buffers'), M = path.join(dir, 'meta'); fs.mkdirSync(B, { recursive: true }); fs.mkdirSync(M, { recursive: true });
  const so = mod('src/server/session-stdout.js').create({ rootDir: dir, BUFFERS_DIR: B, META_DIR: M, DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: path.join(dir, 'none'), CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result', '_stdin_ack', 'tool_progress', 'set_in_progress_tool_use_ids', 'compact_progress', 'tombstone']), _seenStreamTypes: new Set(), activeSessions: all,
    engine: anyOf({ _vsuPending: new Map(), modelsMatch: () => false, recordIsLate: () => false, rerouteAnnouncedBy: () => null, resolveUsageKey: () => '__global__', liveCostKeyFor: () => '__global__', sessionModelFor: () => null, usageEstimator: { noteLive() { } } }),
    checkClaudeGoalStatus() { }, broadcastToSession: (s, id, m) => said.push(m), broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, sbSeenFirst: () => true, getDeviceMgr: () => null, getHosts: () => null,
    getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }), getDeliver: () => ({ stashFor() { } }), getBrain: () => anyOf({}) });
  const due = [], hub = HUB.create({ sessions: () => all, keyOf: (s) => s.key, later: (f) => { due.push(f); return null; } }); let nth = 0;
  return { said, hub, tick: () => { for (const f of due.splice(0)) f(); }, open(backend, more = {}) {
    const id = `w-${++nth}`, line = { onData(f) { line.data = f; }, onExit(f) { line.exit = f; } }, s = { mode: 'chat', backend, key: `${backend}:${id}`, name: id, cwd: dir, sockName: `cw-${id}`, buffer: '', createdAt: Date.now(), backendSessionId: null, claudeSessionId: null, _normalizer: N.createMessageManager(backend, id), ...more }; all.set(id, s); so.setupSessionPty(s, id, line);
    return { s, id, hears: (r) => line.data(typeof r === 'string' ? r : JSON.stringify(r) + '\n'), ends: () => line.exit?.({ exitCode: 0 }), word: (facts = {}) => NOW.doesOf({ status: all.has(id) ? 'live' : 'stopped', turn: turnOf(s), hub: hub.read(id, s), ...facts }).does };
  } };
}

/** `name(record)` → what a record is called in the table, or '' : it is not worth a line of its own */
export function walk(chat, records, name) { const out = []; for (const r of records) { chat.hears(r); const w = chat.word(), n = name(r), was = out[out.length - 1]; if (!was || was[1] !== w) out.push([n, w]); else if (n && !was[0]) was[0] = n; } return out; }

/** A PROGRAM THAT SAYS WHAT IT IS HANDED, line for line: `SCRIPT` = a list of lines; { wait: 'answer' } stands until the hub's side answered what was asked last, { tell: line } says that answer again: «%ANSWER%» in it. PROTOCOL 'codex' (app-server) or 'acp' (OpenCode): each has the few answers without which its wrapper asks nothing of it */
const PLAYER = `const S = JSON.parse(process.env.SCRIPT), P = process.env.PROTOCOL; let b = '', turn = null, hold = null, i = 0, got = null; const put = (o) => process.stdout.write(JSON.stringify(P === 'acp' ? { jsonrpc: '2.0', ...o } : o) + '\\n');
const on = () => { while (i < S.length) { const l = S[i++]; if (l.wait) { hold = on; return; } if (l.over) { put({ id: turn, result: l.over }); continue; } if (l.tell) { put(JSON.parse(JSON.stringify(l.tell).split('%ANSWER%').join(JSON.stringify(JSON.stringify(got)).slice(1, -1)))); continue; } put(l); } };
process.stdin.on('end', () => process.exit(0)); process.stdin.setEncoding('utf8'); process.stdin.on('data', (x) => { b += x; let n; while ((n = b.indexOf('\\n')) >= 0) { const m = JSON.parse(b.slice(0, n)); b = b.slice(n + 1); const is = m.method || ''; if (!is) { const h = hold; if (process.env.HEARD && 'id' in m) require('fs').appendFileSync(process.env.HEARD, JSON.stringify(m.result ?? m.error) + '\\n'); if (h && 'id' in m) { hold = null; got = m.result === undefined ? null : m.result; setImmediate(h); } continue; } if (!('id' in m)) continue;
  if (P === 'acp') { if (is === 'initialize') put({ id: m.id, result: { protocolVersion: 1, agentCapabilities: {}, agentInfo: { name: 'stand-in', version: '1.19.6' } } }); else if (is === 'session/new') put({ id: m.id, result: { sessionId: 'ses' } }); else if (is === 'session/prompt') { turn = m.id; on(); } else put({ id: m.id, result: {} }); continue; }
  if (is === 'initialize') put({ id: m.id, result: { userAgent: 'codex_cli_rs/0.177.3 (stand-in)' } }); else if (/^thread\\/(start|resume)$/.test(is)) put({ id: m.id, result: { thread: { id: 'th' } } }); else if (is === 'turn/start') { put({ id: m.id, result: { turn: { id: 'tu' } } }); on(); } else if (is === 'thread/goal/get') put({ id: m.id, result: { goal: null } }); else if (is === 'thread/queue/list') put({ id: m.id, result: { data: [] } }); else put({ id: m.id, result: {} }); } });`;
/** → every record the wrapper handed the hub, in its order: `answers(record)` → what a person presses on it, or null · `until(record)`: the last one · `program`: another stand-in than the player, as its command, and what it `says` is typed to it · `side(file)`: wait till the wrapper's own file says that too; it stands in `.side` of the answer. `.heard`: what the player was answered, in its own form */
export async function played(rel, { dir, protocol, script, answers = () => null, until, env = {}, program = null, says = 'go', side = null }) {
  fs.mkdirSync(dir, { recursive: true }); const file = path.join(dir, 'player.cjs'); fs.writeFileSync(file, PLAYER); const out = [], HOME = path.join(dir, 'home'); fs.mkdirSync(HOME, { recursive: true });
  const w = spawn(process.execPath, [rel, path.join(dir, 'w.buf'), path.join(dir, 'w.json'), ...(program || [process.execPath, file])], { stdio: ['pipe', 'pipe', 'pipe'], env: { PATH: process.env.PATH, HOME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_API: '', VIBESPACE_SESSION_TOKEN: '', PROTOCOL: protocol, SCRIPT: JSON.stringify(script || []), HEARD: path.join(dir, 'heard'), ...env } });
  let b = '', err = '', over = null; const gone = new Promise((r) => w.on('close', r)), end = new Promise((r) => { over = r; }); w.stdin.on('error', () => { }); w.stderr.on('data', (x) => { err += x; }); const send = (o) => w.stdin.write(JSON.stringify(o) + '\n');
  w.stdout.setEncoding('utf8'); w.stdout.on('data', (x) => { b += x; let n; while ((n = b.indexOf('\n')) >= 0) { let r = null; try { r = JSON.parse(b.slice(0, n)); } catch { /* (a line of the terminal's) */ } b = b.slice(n + 1); if (!r || r.type === '_stdin_ack') continue; out.push(r); const a = answers(r); if (a) send(a); if (until(r)) over(true); } });
  const late = setTimeout(() => over(false), 60000); send({ type: 'chat-input', text: says, msgId: 'm1' }); const ok = await Promise.race([end, gone.then(() => false)]); clearTimeout(late); const own = () => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'w.json'), 'utf8')); } catch { return null; } };
  let stands = !side; for (let i = 0; i < 1500 && !stands; i++) { stands = !!(out.side = own()) && !!side(out.side); if (!stands) await new Promise((r) => setTimeout(r, 20)); }
  try { out.heard = fs.readFileSync(path.join(dir, 'heard'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { out.heard = []; }
  await new Promise((r) => setTimeout(r, 30)); w.kill('SIGKILL'); await gone; const at = () => `«${path.basename(dir)}», its records: ${out.slice(-16).map((r) => `${r.kind || r.payload?.type || r.type}${r.kind === 'helpers' ? ` ${r.on}` : ''}${r.stopReason ? ` ${r.stopReason}` : ''}`).join(' ')}`;
  if (!ok) throw new Error(`the play did not come to its end in 60 s: ${at()} · ${JSON.stringify(out.slice(-2)).slice(0, 400)} ${err.slice(-300)}`);
  if (!stands) throw new Error(`the play came to its end, and its side file never to what was waited for, in 30 s: ${at()} · the file: ${JSON.stringify(out.side).slice(0, 500)}`);
  return out;
}
