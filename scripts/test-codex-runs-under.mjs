#!/usr/bin/env node
// WHAT A CODEX MESSAGE RUNS UNDER: the permission mode, the model, the effort and the response style that stood when it came in
// (data/bin/codex-chat-wrapper.js `standing`). The REAL wrapper over a stand-in app-server that notes every request, and a stand-in hub whose
// context answer is held until the suite lets it go. Every scene is placed: the wrapper has said that it read each line before anything moves on.
//   ① a message and a pick behind it in one piece of input, the conversation still loading, and while its context goes in: both ways round
//   ② the model, the effort and the style, picked and not   ③ another conversation's message, and one that jumps
//   ④ a second message behind the pick is no second start, a third stands behind it, and one behind a goal waits for the goal's turn; a goal
//   behind a message waits for the message's; the stop nudge gives way
//   ⑤ what the turn's record says, and what the page shows for the next one
// A red copy for each part.
import { anchored, scratch } from './scratch.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url);
const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
const REL = 'data/bin/codex-chat-wrapper.js', SRC = fs.readFileSync(path.join(REPO, REL), 'utf8'), M = mutantCopies('codex-runs-under', REPO), REAL = path.join(REPO, REL);
const redOf = (tag, ...edits) => M.write(REL, edits.reduce((src, [from, to]) => anchored(src, from, to, tag), SRC), tag);
const dir = scratch('codex-runs-under'); fs.mkdirSync(dir, { recursive: true });

// the program: it notes each request; its first answer waits for the file `go`; a turn it begins runs on until the file `end` is there
const PROGRAM = path.join(dir, 'program.cjs');
fs.writeFileSync(PROGRAM, `const fs = require('fs'), D = process.argv[2]; let b = '', n = 0, turn = null, rows = [], refuse = Number(process.env.REFUSE_MODE) || 0, clears = 0;
const set = { model: 'm-a', effort: 'low', personality: process.env.ITS_STYLE || null, approvalPolicy: null };
const put = (o) => process.stdout.write(JSON.stringify(o) + '\\n'), take = (p) => { for (const k of Object.keys(set)) if (p[k] !== undefined) set[k] = p[k]; };
const when = (file, then) => { const t = setInterval(() => { if (!fs.existsSync(D + '/' + file)) return; clearInterval(t); then(); }, 5); };
process.stdin.setEncoding('utf8');
process.stdin.on('end', () => process.exit(0));
setInterval(() => { if (!turn || !fs.existsSync(D + '/end')) return; fs.unlinkSync(D + '/end'); const id = turn; turn = null; put({ method: 'turn/completed', params: { threadId: 'th-under', turn: { id, status: 'completed' } } }); }, 5);
process.stdin.on('data', (x) => { b += x; let i; while ((i = b.indexOf('\\n')) >= 0) { const line = b.slice(0, i); b = b.slice(i + 1); let m; try { m = JSON.parse(line); } catch { continue; }
  if (m.id === undefined || !m.method) continue;
  fs.appendFileSync(D + '/in', line + '\\n');
  const say = (result) => put({ id: m.id, result }), p = m.params || {};
  if (m.method === 'thread/start' || m.method === 'thread/fork') { const t = setInterval(() => { if (!fs.existsSync(D + '/go')) return; clearInterval(t); const said = process.env.EFFORT_SAID; say({ thread: { id: 'th-under' }, model: 'm-a', ...(said ? {} : { reasoningEffort: 'low' }) }); if (said === 'later') put({ method: 'thread/settings/updated', params: { threadId: 'th-under', threadSettings: { ...set } } }); }, 5); continue; }
  if (m.method === 'turn/start') { const start = () => { if (process.env.SAYS_OLD) put({ method: 'thread/settings/updated', params: { threadId: 'th-under', threadSettings: { ...set } } }); take(p); if (!turn) { turn = 'turn-' + (++n); say({ turn: { id: turn } }); const begins = () => put({ method: 'turn/started', params: { threadId: 'th-under', turn: { id: turn } } }); if (process.env.BEGINS_LATER) setTimeout(begins, 50); else begins(); } else say({ turn: { id: turn } }); }; if (process.env.NUDGE_HELD && /reminder/.test(p.input[0].text)) when('back', start); else start(); continue; }
  if (m.method === 'thread/goal/set') { say({}); if (p.status === 'active') { const t = setInterval(() => { if (!fs.existsSync(D + '/goal') || turn) return; clearInterval(t); turn = 'turn-' + (++n); put({ method: 'turn/started', params: { threadId: 'th-under', turn: { id: turn } } }); }, 5); } continue; }
  if (m.method === 'thread/revert') { when('back', () => say({ thread: { id: 'th-under', path: '/x.jsonl' } })); continue; }
  if (m.method === 'thread/settings/update' && (p.sandboxPolicy ? refuse && refuse-- : process.env.STYLE_KEPT && p.personality === null && ++clears === 2)) { put({ id: m.id, error: { code: -32600, message: 'not now' } }); continue; }
  if (m.method === 'thread/settings/update' && p.sandboxPolicy && process.env.MODE_HELD) continue;
  if (m.method === 'thread/settings/update') { take(p); say({}); put({ method: 'thread/settings/updated', params: { threadId: 'th-under', threadSettings: { ...set } } }); continue; }
  if (m.method === 'thread/queue/add') { rows.push({ id: 'q-' + m.id, input: p.input, clientUserMessageId: p.clientUserMessageId }); say({ queuedSubmission: rows.at(-1) }); continue; }
  if (m.method === 'thread/queue/list') { say({ data: rows, nextCursor: null }); continue; }
  say({});
} });
`);
// the hub: a turn's context is asked for before the turn; the answer waits until the scene lets it go. At a turn's end it is asked whether the agent
// is to be reminded: as the scene says, and as late as it says
const asked = new Map();   // the session's word → { n, held: the answers that wait, open, nudge, ends: the answers at a turn's end that wait }
const hub = http.createServer((req, res) => {
  const a = asked.get(String(req.headers.authorization || '').replace('Bearer ', '')), end = () => { res.setHeader('content-type', 'application/json'); res.end('{}'); };
  if (a && a.nudge && /stop-check/.test(req.url)) { const say = () => res.end(JSON.stringify({ block: true, reason: 'say it' })); if (a.nudge === 'late') a.ends.push(say); else say(); return; }
  if (!a || !/prompt-context/.test(req.url)) { end(); return; }
  a.n++; if (a.open) end(); else a.held.push(end);
});
await new Promise((r) => hub.listen(0, '127.0.0.1', r));
const HUB = `http://127.0.0.1:${hub.address().port}`;

const wordOf = ({ method, params: p }) => {
  const mode = p.sandboxPolicy ? ` ${p.sandboxPolicy.type}` : '', rest = ['model', 'effort', 'personality'].filter((k) => p[k] !== undefined).map((k) => ` ${k} ${p[k]}`).join('');
  return method === 'turn/start' ? `start ${/reminder/.test(p.input[0].text) ? 'the nudge' : p.input[0].text}:${mode}${rest}` : method === 'thread/settings/update' ? `told:${mode}${rest}` : method === 'thread/queue/add' ? `add ${p.input[0].text}` : method === 'thread/goal/set' ? 'goal' : null;
};
let nth = 0, free = 8;   // eight at a time: a wrapper, its program and the suite are a hundred processes otherwise
const line = [];
/** one wrapper, and `play` over it; `loads`: its conversation is still loading when `play` begins */
const scene = async (file, { mode = 'default', loads = false, env = {} }, play) => {
  if (free) free--; else await new Promise((r) => line.push(r));
  const d = path.join(dir, `s${++nth}`), word = `scene-${nth}`; fs.mkdirSync(d);
  const a = { n: 0, held: [], open: loads, nudge: '', ends: [] }; asked.set(word, a);
  if (!loads) fs.writeFileSync(path.join(d, 'go'), '');
  const w = spawn(process.execPath, [file, path.join(d, 'w.buf'), path.join(d, 'w.json'), process.execPath, PROGRAM, d], { stdio: ['pipe', 'pipe', 'ignore'],
    env: { ...process.env, CODEX_WEBUI_CWD: d, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_API: HUB, VIBESPACE_SESSION_TOKEN: word, VIBESPACE_REMOTE_SID: '', CODEX_WEBUI_RESUME_ID: '', CODEX_WEBUI_FORK: '', CODEX_WEBUI_TOOLS_PICK: '', CODEX_WEBUI_PERMISSION_MODE: mode, CODEX_WEBUI_MODEL: '', CODEX_WEBUI_EFFORT: '', CODEX_WEBUI_PERSONALITY: '', ...env } });
  let out = ''; w.stdout.on('data', (x) => { out += x; }); w.stdin.on('error', () => { });
  const gone = new Promise((r) => w.on('exit', r));
  const s = {
    recs: () => out.split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean),
    got: () => { try { return fs.readFileSync(path.join(d, 'in'), 'utf8').split('\n').filter(Boolean).map((l) => wordOf(JSON.parse(l))).filter(Boolean); } catch { return []; } },
    events: (type) => s.recs().filter((r) => r.type === 'event_msg' && r.payload && r.payload.type === type).map((r) => r.payload),
    until: async (is) => { for (let i = 0; i < 1500; i++) { if (is()) return; await new Promise((r) => setTimeout(r, 10)); } throw new Error('it never came; so far: ' + JSON.stringify(s.got())); },
    /** what must not come: a copy's scene goes on as it comes, the real one's once there was time for it */
    orNever: async (is, ms = 1500) => { for (const by = Date.now() + ms; !is() && Date.now() < by;) await new Promise((r) => setTimeout(r, 10)); },
    /** the lines in ONE piece of input → once the wrapper has said that it read each */
    piece: async (...frames) => { const had = s.recs().filter((r) => r.type === '_stdin_ack').length; w.stdin.write(frames.map((f) => JSON.stringify(f) + '\n').join('')); await s.until(() => s.recs().filter((r) => r.type === '_stdin_ack').length === had + frames.length); },
    /** the wrapper has read on, and the program all that it was asked before */
    readOn: async () => { const named = () => fs.readFileSync(path.join(d, 'in'), 'utf8').split('thread/name/set').length, had = named(); await s.piece({ type: 'set-thread-name', name: 'here' }); await s.until(() => named() > had); }, goalBegins: () => fs.writeFileSync(path.join(d, 'goal'), ''), taken: () => fs.writeFileSync(path.join(d, 'back'), ''),
    logged: (what, n = 1) => s.until(() => { try { return fs.readFileSync(path.join(d, 'codex-chat-wrapper.log'), 'utf8').split(what).length > n; } catch { return false; } }),
    turnEnds: async () => { const had = s.events('task_complete').length; fs.writeFileSync(path.join(d, 'end'), ''); await s.until(() => s.events('task_complete').length > had); }, hub: a, began: (n) => s.until(() => s.events('task_started').length >= n),
    contextAsked: (n) => s.until(() => a.n >= n), contextGoes: () => { a.open = true; for (const end of a.held.splice(0)) end(); }, loaded: () => fs.writeFileSync(path.join(d, 'go'), ''),
    status: () => { const mm = new CodexMessageManager(word); for (const r of s.recs()) if (r.type !== '_stdin_ack') mm.processLive(r); return { shows: mm.status().permissionMode, turn: s.recs().filter((r) => r.type === 'turn_context').map((r) => r.payload.sandbox_policy.type).join() }; },
  };
  try { await s.until(() => (loads ? fs.existsSync(path.join(d, 'in')) && /thread\/(?:start|fork)/.test(fs.readFileSync(path.join(d, 'in'), 'utf8')) : s.events('queue_changed').length > 0)); return await play(s); } catch (e) { return `threw: ${e.message}`; } finally { w.kill('SIGKILL'); await gone; if (line.length) line.shift()(); else free++; }
};
const m1 = { type: 'chat-input', msgId: 'm1', text: 'one' }, m2 = { type: 'chat-input', msgId: 'm2', text: 'two' }, m3 = { type: 'chat-input', msgId: 'm3', text: 'three' }, mode = (m) => ({ type: 'set-permission-mode', mode: m }), peer = { type: 'peer-message', text: 'theirs', fromName: 'other', kind: 'peer' };
const WIDE = 'dangerFullAccess', NARROW = 'readOnly', AS_IT_IS = ' model m-a effort low';
/** the pieces go in while the conversation loads, or while the first one's context is on its way; → what the program was asked, once `n` of it stand and both have read on */
const loading = (file, from, n, ...frames) => loadingAs(file, from, n, {}, ...frames), loadingAs = (file, from, n, env, ...frames) => scene(file, { mode: from, loads: true, env }, async (s) => { await s.piece(...frames); s.loaded(); await s.until(() => s.got().length >= n && s.events('task_started').length > 0); const said = s.status(); await s.readOn(); return { got: s.got(), ...said }; });
const during = (file, from, n, frames, env = {}, asks = 1) => scene(file, { mode: from, env }, async (s) => { await s.piece(...frames); await s.contextAsked(asks); await s.until(() => s.events('command_applied').length >= frames.filter((f) => f.type === 'set-response-style').length && s.events('thread_settings_applied').length >= frames.filter((f) => f.type === 'set-effort').length); const waits = [...new Set(s.events('queued_input').map((q) => q.msg_id))]; s.contextGoes(); await s.until(() => s.got().length >= n && s.events('task_started').length > 0); await s.readOn(); return { got: s.got(), waits, back: s.events('queue_dropped').flatMap((q) => q.items.map((i) => i.text)) }; });
/** a pick while nothing runs; a message behind a goal and a pick, the goal's turn beginning later than its answer */
const idle = (file, from, to) => scene(file, { mode: from }, async (s) => { await s.piece(mode(to)); await s.readOn(); return { got: s.got() }; });
const behindGoal = (file) => scene(file, { mode: 'yolo' }, async (s) => { s.contextGoes(); await s.piece({ type: 'set-goal', goal: 'g' }); await s.until(() => s.got().includes('goal')); await s.piece(mode('read-only'), m1); await s.readOn(); const early = s.got(); s.goalBegins(); await s.until(() => s.got().length > 2); return { got: s.got(), early }; });
/** a goal behind a model that was picked, and a message behind the goal; a goal behind a message whose context is on its way */
const goalOfOld = (file) => scene(file, { mode: 'yolo' }, async (s) => { s.contextGoes(); await s.piece({ type: 'set-model', model: 'm-b' }, { type: 'set-goal', goal: 'g' }); await s.until(() => s.got().includes('goal')); await s.piece(m1); await s.readOn(); const early = s.got(); s.goalBegins(); await s.until(() => s.got().length > 1); return { got: s.got(), early }; });
const goalAfter = (file) => scene(file, { mode: 'yolo' }, async (s) => { await s.piece(m1, { type: 'set-goal', goal: 'g' }); await s.contextAsked(1); await s.readOn(); const early = s.got(); s.contextGoes(); await s.until(() => s.got().length > 1); return { got: s.got(), early }; });
/** a goal, and what is typed before its turn has begun, all of it in one piece */
const dueGoal = (file, env, ...frames) => scene(file, { mode: env.CODEX_WEBUI_EFFORT ? 'default' : 'yolo', env }, async (s) => { s.contextGoes(); await s.piece({ type: 'set-goal', goal: 'g' }); await s.until(() => s.got().includes('goal')); await s.piece(...frames); await s.readOn(); const early = s.got(); s.goalBegins(); await s.until(() => s.got().some((g) => / one/.test(g))); return { got: s.got(), early }; });
/** a message and a goal typed while a take-back is out, the message's context on its way once that is over */
const behindTakeBack = (file) => scene(file, { mode: 'yolo' }, async (s) => { s.contextGoes(); await s.piece(m2); await s.began(1); await s.turnEnds(); s.hub.open = false; const had = s.hub.n; await s.piece({ type: 'rewind-thread', requestId: 'r1', beforeTurnId: 'turn-1' }); await s.until(() => s.events('rewind_out').length > 0); await s.piece(m1, { type: 'set-goal', goal: 'g' }); s.taken(); await s.contextAsked(had + 1); await s.readOn(); const early = s.got(); s.contextGoes(); await s.until(() => s.got().length > 2); return { got: s.got(), early }; });
/** …and a Stop once that is over, the message's context still on its way */
const stopBehindTakeBack = (file) => scene(file, { mode: 'yolo' }, async (s) => { s.contextGoes(); await s.piece(m2); await s.began(1); await s.turnEnds(); s.hub.open = false; const had = s.hub.n; await s.piece({ type: 'rewind-thread', requestId: 'r1', beforeTurnId: 'turn-1' }); await s.until(() => s.events('rewind_out').length > 0); await s.piece(m1, { type: 'set-goal', goal: 'g' }); s.taken(); await s.contextAsked(had + 1); await s.piece({ type: 'interrupt' }); await s.readOn(); s.contextGoes(); await s.until(() => s.got().length > 1 && (s.got().includes('goal') || s.events('goal_cleared').length > 0)); return { got: s.got().map((g) => g.split(':')[0]) }; });
/** a goal asked for while a narrower mode is told and not answered: its turn may run under the one before; a message typed under the narrower one */
const modeHeld = (file) => scene(file, { mode: 'yolo', env: { MODE_HELD: '1' } }, async (s) => { s.contextGoes(); await s.piece(mode('read-only'), { type: 'set-goal', goal: 'g' }); await s.until(() => s.got().includes('goal')); await s.piece(m1); await s.readOn(); const early = s.got(); s.goalBegins(); await s.until(() => s.got().some((g) => / one/.test(g))); return { got: s.got(), early }; });
/** a turn that ends under a wider pick: the nudge goes under that one, and a narrower one is picked before the program has answered it, a message behind it.
 *  `late`: the hub says so once a message has begun the next turn */
const nudged = (file) => scene(file, { mode: 'read-only', env: { NUDGE_HELD: '1' } }, async (s) => { s.contextGoes(); await s.piece(m1); await s.began(1); s.hub.nudge = 'now'; await s.piece(mode('yolo')); await s.turnEnds(); await s.until(() => s.got().length > 1); await s.piece(mode('read-only'), m2); await s.readOn(); const early = s.got(); s.taken(); await s.until(() => s.got().length > 3 || s.got().includes(`start two: ${NARROW}${AS_IT_IS}`)); return { got: s.got(), early }; });
const nudgedLate = (file) => scene(file, {}, async (s) => { s.contextGoes(); s.hub.nudge = 'late'; await s.piece(m1); await s.began(1); await s.turnEnds(); await s.until(() => s.hub.ends.length > 0); await s.piece(m2); await s.began(2); s.hub.ends.shift()(); await s.orNever(() => s.got().length > 2, file === REAL ? 1500 : 8000); await s.readOn(); return { got: s.got().map((g) => g.split(':')[0]) }; });
const nudgedSame = (file) => scene(file, {}, async (s) => { s.contextGoes(); await s.piece(m1); await s.began(1); s.hub.open = false; s.hub.nudge = 'now'; await s.turnEnds(); await s.contextAsked(2); await s.piece(m2); await s.readOn(); s.contextGoes(); await s.until(() => s.got().some((g) => / two/.test(g))); await s.readOn(); return { got: s.got().map((g) => g.split(':')[0]) }; });
/** …and one that jumps */
const nudgedJump = (file) => scene(file, {}, async (s) => { s.contextGoes(); await s.piece(m1); await s.began(1); s.hub.open = false; s.hub.nudge = 'now'; await s.turnEnds(); await s.contextAsked(2); await s.piece({ ...peer, jump: 'now', jumpId: 'j1' }); await s.readOn(); s.contextGoes(); await s.until(() => s.got().some((g) => / theirs/.test(g))); await s.readOn(); return { got: s.got().map((g) => g.split(':')[0]) }; });
/** …and one with the same settings typed while the nudge's start is out */
const nudgeOut = (file) => scene(file, { env: { NUDGE_HELD: '1' } }, async (s) => { s.contextGoes(); await s.piece(m1); await s.began(1); s.hub.nudge = 'now'; await s.turnEnds(); await s.until(() => s.got().length > 1); await s.piece(m2); await s.readOn(); s.taken(); await s.until(() => s.got().some((g) => / two/.test(g))); return { got: s.got().map((g) => g.split(':')[0]) }; });
/** a narrower mode the program refuses while a turn runs, and that turn's end */
const refused = (file) => scene(file, { mode: 'yolo', env: { REFUSE_MODE: '1' } }, async (s) => { s.contextGoes(); await s.piece(m1); await s.began(1); await s.piece(mode('read-only')); await s.readOn(); await s.turnEnds(); await s.readOn(); return { got: s.got() }; });
/** two narrower ones, one behind the other, and the program takes neither; the first is picked again */
const neither = (file) => scene(file, { mode: 'yolo', env: { REFUSE_MODE: '2' } }, async (s) => { await s.piece(mode('default'), mode('read-only')); await s.logged('was not taken for the turns', 2); await s.piece(mode('default')); await s.readOn(); return { got: s.got() }; });
/** a fork begun with a style: as its first message's turn is asked for the program still says that the thread has none; a second message */
const saysOld = (file) => scene(file, { env: { ...forked, SAYS_OLD: '1' } }, async (s) => { s.contextGoes(); await s.piece(m1); await s.began(1); await s.turnEnds(); await s.piece(m2); await s.until(() => s.got().some((g) => / two/.test(g))); return { got: s.got() }; });
/** a style taken away behind a message that came in with it, and what is told of that behind its start refused; a second message */
const styleKept = (file) => scene(file, { env: { CODEX_WEBUI_PERSONALITY: 'pragmatic', STYLE_KEPT: '1' } }, async (s) => { await s.piece(m1, { type: 'set-response-style', style: '' }); await s.contextAsked(1); await s.until(() => s.events('command_applied').length > 0); s.contextGoes(); await s.logged('the personality picked behind a message was not taken'); await s.began(1); await s.turnEnds(); await s.piece(m2); await s.until(() => s.got().some((g) => / two/.test(g))); return { got: s.got() }; });
/** a thread that has a style of its own, which the program says as it answers an effort, a message's context being on its way */
const itsStyle = (file) => scene(file, { env: { ITS_STYLE: 'friendly' } }, async (s) => { await s.piece(m1, { type: 'set-effort', effort: 'high' }); await s.contextAsked(1); await s.until(() => s.events('thread_settings_applied').length > 1); s.contextGoes(); await s.began(1); await s.readOn(); return { got: s.got() }; });
const is = (x, want) => JSON.stringify(x.got) === JSON.stringify(want), any = (x, want) => JSON.stringify([...(x.got || [])].sort()) === JSON.stringify([...want].sort()), show = (x) => JSON.stringify(x);

const LATE = ['      approvalPolicy: as.permission.approvalPolicy,\n      sandboxPolicy: as.permission.sandboxPolicy,\n', '      approvalPolicy: currentPermission.approvalPolicy,\n      sandboxPolicy: currentPermission.sandboxPolicy,\n'];
const STYLE_SOON = "    personality = want;   // at once: what is typed right behind it carries it (`standing`)\n";
const picks = [m1, { type: 'set-model', model: 'm-b' }, { type: 'set-effort', effort: 'high' }, { type: 'set-response-style', style: 'friendly' }];
const back = [{ type: 'set-effort', effort: 'high' }, { type: 'set-effort', effort: '' }, m1], later = [m1, { type: 'set-effort', effort: 'high' }];
const picked = { CODEX_WEBUI_EFFORT: 'medium', CODEX_WEBUI_PERSONALITY: 'pragmatic' }, forked = { CODEX_WEBUI_RESUME_ID: 'th-old', CODEX_WEBUI_FORK: '1', CODEX_WEBUI_PERSONALITY: 'friendly', EFFORT_SAID: 'later' };
const [lW, lWr, lN, dW, dWr, dN, dNr, dNt, dNw, idN, idR, idW, all, allM, allE, allS, none, noneR, clears, clearsR, unsaid, unsaidR, soon, soonR, pW, pWr, jW, jWr, two, twoR, twoP, twoPr, three, threeR, goal, goalR, same, stop, said, typed, typedR, model, modelR, after, afterR, nudge, nudgeR, late, lateR, again, againR, apart, apartR, stopR, spawned, spawnedR, since1, since1R, behind, behindR, meets, meetsR, out, outR, held, heldR, stays, staysR, fork, forkR, jumps, jumpsR, both, bothR, old, oldR, kept, keptR, itsOwn, itsOwnR] = await Promise.all([
  loading(REAL, 'read-only', 1, m1, mode('yolo')), loading(redOf('read-late', ['? ALONE : standing(under);', '? ALONE : standing();']), 'read-only', 1, m1, mode('yolo')), loading(REAL, 'yolo', 3, m1, mode('read-only')),
  during(REAL, 'read-only', 1, [m1, mode('yolo')]), during(redOf('start-late', LATE), 'read-only', 1, [m1, mode('yolo')]), during(REAL, 'yolo', 3, [m1, mode('read-only')]), during(redOf('start-late-n', LATE), 'yolo', 3, [m1, mode('read-only')]),
  during(redOf('not-told', ['    tellSince(as);\n', '']), 'yolo', 2, [m1, mode('read-only')]), during(redOf('told-wider', [' || !noWider(want, had)) return;', ') return;']), 'read-only', 3, [m1, mode('yolo')]),
  idle(REAL, 'yolo', 'read-only'), idle(redOf('not-at-once', ['  currentPermission = resolvePermissionMode(permissionMode);\n  tellMode();\n', '  currentPermission = resolvePermissionMode(permissionMode);\n']), 'yolo', 'read-only'), idle(REAL, 'read-only', 'yolo'),
  during(REAL, 'default', 6, picks, picked), during(redOf('model-late', ['model: as.model || undefined,', 'model: meta.model || undefined,']), 'default', 6, picks, picked),
  during(redOf('effort-late', ["level = as.effort || (as.threadEffort !== threadEffort || as.effort !== effort ? as.threadEffort : '');", 'level = effort;']), 'default', 6, picks, picked),
  during(redOf('style-late', ['...(named ? { personality: as.personality || null } : {}),', '...(personality ? { personality } : {}),']), 'default', 6, picks, picked),
  during(REAL, 'default', 6, picks, { EFFORT_SAID: 'later' }), during(redOf('unnamed', ["(as.threadEffort !== threadEffort || as.effort !== effort ? as.threadEffort : '')", "''"]), 'default', 7, picks, { EFFORT_SAID: 'later' }),
  during(REAL, 'default', 3, back), during(redOf('clear-late', ['effortSaid === null ? threadEffort : effortSaid', 'threadEffort']), 'default', 3, back),
  during(REAL, 'default', 4, later, { EFFORT_SAID: 'never' }), during(redOf('no-name', ['  else if (as.effort !== effort) request(', '  else if (false) request(']), 'default', 3, later, { EFFORT_SAID: 'never' }),
  during(REAL, 'default', 2, [{ type: 'set-response-style', style: 'friendly' }, m1]), during(redOf('style-behind', [STYLE_SOON, ''], ['styleAsked(want); stylesPicked++;', 'styleAsked(want);'], ['    if (!stylesOut) personality = want;', '    stylesPicked++; personality = want;']), 'default', 3, [{ type: 'set-response-style', style: 'friendly' }, m1]),
  loading(REAL, 'read-only', 1, peer, mode('yolo')), loading(redOf('peer-late', ["const as = standing(under);   // as a person's message", "const as = standing();   // as a person's message"]), 'read-only', 1, peer, mode('yolo')),
  loading(REAL, 'read-only', 1, { ...peer, jump: 'now', jumpId: 'j1' }, mode('yolo')), loading(redOf('jump-late', ['answered: false, as: standing(under) };', 'answered: false, as: standing() };']), 'read-only', 1, { ...peer, jump: 'now', jumpId: 'j1' }, mode('yolo')),
  during(REAL, 'yolo', 4, [m1, mode('read-only'), m2]), during(redOf('two-starts', ['    while (lineBefore(msg) || startOtherwise(as)) if (!(await heldByTakeBack(', '    while (lineBefore(msg)) if (!(await heldByTakeBack(']), 'yolo', 4, [m1, mode('read-only'), m2], {}, 2),
  during(REAL, 'yolo', 4, [m1, mode('read-only'), peer]), during(redOf('two-starts-peer', ['      while (lineBefore(msg) || startOtherwise(as)) await peerHeldByTakeBack(', '      while (lineBefore(msg)) await peerHeldByTakeBack(']), 'yolo', 4, [m1, mode('read-only'), peer], {}, 2),
  during(REAL, 'yolo', 4, [m1, mode('read-only'), m2, mode('yolo'), m3]), during(redOf('no-place', ['else frame.linkTurn = linkLast = gate();   // a Stop the link', 'else if (as && !linkRead) frame.linkTurn = gate(); else frame.linkTurn = linkLast = gate();   // a Stop the link']), 'yolo', 4, [m1, mode('read-only'), m2, mode('yolo'), m3], {}, 2),
  behindGoal(REAL), behindGoal(redOf('answer-is-begin', ['Date.now() < beginDueBy && differs(dueTurn, as) ?', 'false ?'])),
  during(REAL, 'yolo', 2, [m1, m2], {}, 2), during(REAL, 'yolo', 3, [m1, mode('read-only'), m2, { type: 'interrupt' }]),
  loading(redOf('not-said-again', ['    if (otherwise(turnUnder || threadUnder(), standing())) recordWrapperMeta();   // …and what stands for the next one is said again behind it\n', '']), 'read-only', 1, m1, mode('yolo')),
  loading(REAL, 'default', 1, { type: 'chat-input', msgId: 'c1', text: '/model m-b' }, m1), loading(redOf('waits-twice', ["  if (own) { const held = msg.type === 'chat-input'", "  { const held = msg.type === 'chat-input'"]), 'default', 1, { type: 'chat-input', msgId: 'c1', text: '/model m-b' }, m1),
  goalOfOld(REAL), goalOfOld(redOf('model-picked', ['...(threadModel === null ? {} : { model: threadModel })', ''])), goalAfter(REAL), goalAfter(redOf('goal-first', ['(alone && startOtherwise(alone))', 'false'])),
  nudged(REAL), nudged(redOf('nudge-under', ["\n    }, as);\n    if (id) record(", "\n    });\n    if (id) record("], ['as.alone || s.apart ||', 'as.alone ||'])), nudgedLate(REAL), nudgedLate(redOf('nudge-into', ['const first = () => linkRead || linkLast || meta.activeTurnId || startOtherwise(ALONE);', 'const first = () => linkRead || linkLast;'])),
  refused(REAL), refused(redOf('refused-once', ["    tellMode();   // where it was not taken: a goal's next turn is to have it; behind the line above, for that turn may have begun without it\n", ''])),
  loadingAs(REAL, 'yolo', 3, { BEGINS_LATER: '1' }, m1, mode('read-only')), loadingAs(redOf('answer-first', ['turnUnder = answered || (activeTurnOwned ? startUnder : null);', 'turnUnder = turnStartsInFlight > 0 ? startUnder : null;']), 'yolo', 3, { BEGINS_LATER: '1' }, m1, mode('read-only')),
  during(redOf('not-given-back', ['function stopPressed() { heldBack(); ', 'function stopPressed() { ']), 'yolo', 4, [m1, mode('read-only'), m2, { type: 'interrupt' }]),
  dueGoal(REAL, { CODEX_WEBUI_EFFORT: 'high' }, m1), dueGoal(redOf('effort-picked', [", effort: '', personality: threadStyle,", ',']), { CODEX_WEBUI_EFFORT: 'high' }, m1),
  dueGoal(REAL, {}, m1, mode('read-only')), dueGoal(redOf('told-since', [' || (s.theirs && (otherwise(threadUnder(), as) || (s.was && !samePolicy(s.was, as.permission))));', ';']), {}, m1, mode('read-only')),
  behindTakeBack(REAL), behindTakeBack(redOf('no-place-back', ['    if (revertOut && !msg.linkTurn) msg.linkTurn = linkLast = gate();   // …it stands in the line from here on, until its turn is asked for\n', ''])),
  nudgedSame(REAL), nudgedSame(redOf('nudge-meets', ['  if (goes && !goes()) return false;\n', ''])), nudgeOut(REAL), nudgeOut(redOf('nudge-joined', ['as.alone || s.apart ||', 'as.alone ||'])),
  modeHeld(REAL), modeHeld(redOf('told-is-taken', [' || (s.was && !samePolicy(s.was, as.permission))', ''])), stopBehindTakeBack(REAL), stopBehindTakeBack(redOf('stop-later', ["      if (by === 'stop' && stopIf && !stopIf()) { stop = null; continue; }\n", ''])),
  loadingAs(REAL, 'default', 1, forked, m1), loadingAs(redOf('fork-style', ['const told = personality === threadStyle;', 'const told = true;']), 'default', 1, forked, m1),
  nudgedJump(REAL), nudgedJump(redOf('nudge-first', ["      log('stop nudge: starting one bookkeeping turn');\n", "      own.apart = true; log('stop nudge: starting one bookkeeping turn');\n"])), neither(REAL), neither(redOf('first-of-two', ['threadPolicy = modeOut || had;', 'threadPolicy = had;'])),
  saysOld(REAL), saysOld(redOf('old-word', ["if (!stylesOut && (typeof s.personality === 'string'", "if ((typeof s.personality === 'string'"])), styleKept(REAL), styleKept(redOf('not-cleared', ['(as.personality || threadStyle !== personality || as.styles !== stylesPicked)', '(as.personality || as.styles !== stylesPicked)'])), itsStyle(REAL), itsStyle(redOf('word-is-a-pick', ['|| as.styles !== stylesPicked);', '|| as.personality !== personality);'])),
]);
hub.close(); hub.closeAllConnections();

console.log('① the permission mode, a message and a pick behind it in one piece of input');
ok(is(lW, [`start one: ${NARROW}${AS_IT_IS}`]) && is(dW, [`start one: ${NARROW}${AS_IT_IS}`]), 'a narrow one, and a wide one picked behind it: the message runs narrow, while its conversation loads and while its context goes in; nothing wider is told to the program for it', show([lW, dW]));
const first = [`told: ${NARROW}`, `start one: ${WIDE}${AS_IT_IS}`, `told: ${NARROW}`];
ok(is(lN, first) && is(dN, first), 'a wide one, and a narrow one picked behind it: the message runs as it was typed, and the program is told the narrow one as it is picked and again behind that start, for what it begins by itself', show([lN, dN]));
ok(is(lWr, [`start one: ${WIDE}${AS_IT_IS}`]) && is(dWr, [`start one: ${WIDE}${AS_IT_IS}`]) && is(dNr, [`told: ${NARROW}`, `start one: ${NARROW}${AS_IT_IS}`, `told: ${NARROW}`]), 'RED: read after the wait, or at the start itself: the message runs under what was picked behind it', show([lWr, dWr, dNr]));
ok(is(dNt, first.slice(0, 2)), 'RED: not told again: what the program begins by itself would go on under the wide one', show(dNt));
ok(is(dNw, [`told: ${WIDE}`, `start one: ${NARROW}${AS_IT_IS}`, `told: ${WIDE}`]), 'RED: a wider one told as well: it is on its way while that turn begins', show(dNw));
ok(is(idN, [`told: ${NARROW}`]) && is(idW, []) && is(idR, []), 'picked while nothing runs, a narrower one is told at once too, a wider one is not; RED (told with the next start alone): nothing is told', show([idN, idW, idR]));

console.log('② the model, the effort and the style');
const own = ['told: effort high', 'told: personality friendly'], since = ['told: model m-b', 'told: effort high', 'told: personality friendly'], workspace = 'start one: workspaceWrite';
ok(is(all, [...own, `${workspace} model m-a effort medium personality pragmatic`, ...since]), 'picked behind a message they are for what comes behind it: its start names what stood, and the program is told the rest again behind that', show(all));
ok(is(allM, [...own, `${workspace} model m-b effort medium personality pragmatic`, ...since]) && is(allE, [...own, `${workspace} model m-a effort high personality pragmatic`, ...since]) && is(allS, [...own, `${workspace} model m-a effort medium personality friendly`, ...since]), 'RED: each of the three read at the start: the message runs by the one picked behind it', show([allM, allE, allS]));
ok(is(none, [...own, `${workspace} model m-a effort low personality null`, ...since]), 'a message that came in with no effort and no style picked runs at what the thread had, though the thread has another by then', show(none));
ok(is(noneR, [...own, 'told: effort null', `${workspace} model m-a personality null`, ...since]), 'RED: that effort not named: it runs at the default, which is not what the thread had', show(noneR));
const lowered = ['told: effort high', 'told: effort null', `${workspace} model m-a`];
ok(is(clears, lowered) && is(clearsR, [...lowered.slice(0, 2), `${workspace} model m-a effort low`]), 'the effort put back to the default right before a message holds for it; RED (the thread\'s read as it was before that is answered): the message runs at the old one, and so does all behind it', show([clears, clearsR]));
ok(is(unsaid, ['told: effort high', 'told: effort null', `${workspace} model m-a`, 'told: effort high']) && is(unsaidR, ['told: effort high', `${workspace} model m-a`, 'told: effort high']), 'one that came in at a default the program never named runs at the default, though one was picked behind it; RED (not put back for it): it runs at that', show([unsaid, unsaidR]));
ok(is(typed, [`${workspace} model m-b effort low`]), 'a model picked by a command that was typed (/model) holds for what is typed right behind it, while the conversation loads', show(typed));
ok(is(typedR, [`${workspace}${AS_IT_IS}`, 'told: model m-b']), 'RED (the command waits for the load once more): the message is read before it', show(typedR));
ok(is(soon, ['told: personality friendly', `${workspace}${AS_IT_IS} personality friendly`]), 'a style picked right before a message holds for it', show(soon));
ok(is(soonR, ['told: personality friendly', `${workspace}${AS_IT_IS} personality null`, 'told: personality friendly']), 'RED: taken once the program has answered, the message runs without it', show(soonR));
const friendly = (x) => (x.got || []).length === 1 && x.got[0].startsWith(workspace) && x.got[0].endsWith(' personality friendly');
ok(friendly(fork) && (forkR.got || []).length === 1 && !/personality/.test(forkR.got[0]), 'one a fork was begun with goes with its first message, though the program has said by then that the thread has none; RED (that word taken for a pick): it is lost', show([fork, forkR]));
const styles = (x) => (x.got || []).filter((g) => g.startsWith('start')).map((g) => (/ personality (\S+)$/.exec(g) || [])[1] || 'none');
ok(show(styles(old)) === '["friendly","friendly"]' && styles(oldR).length === 2 && styles(oldR)[1] !== 'friendly', 'nor is it lost to what the program says of the thread while that start is out; RED (heard then): the second message runs without it', show([old, oldR]));
ok(show(styles(kept)) === '["pragmatic","null"]' && show(styles(keptR)) === '["pragmatic","none"]', 'one that was taken away, which the program did not take behind the message before: the next message takes it away; RED (named only where one was picked since): it runs with it', show([kept, keptR]));
ok(!(itsOwn.got || ['personality']).some((g) => /personality/.test(g)) && (itsOwnR.got || []).some((g) => /^start one.* personality null$/.test(g)), 'one the thread has of its own, which the program says while a message is on its way, is no pick: the message takes it from nobody; RED (taken for one picked since): its turn runs without it', show([itsOwn, itsOwnR]));

console.log('③ another conversation\'s message, and one that jumps');
ok(is(pW, [`start theirs: ${NARROW}${AS_IT_IS}`]) && is(jW, [`start theirs: ${NARROW}${AS_IT_IS}`]), 'they run under what stood when they came in as well', show([pW, jW]));
ok(is(pWr, [`start theirs: ${WIDE}${AS_IT_IS}`]) && is(jWr, [`start theirs: ${WIDE}${AS_IT_IS}`]), 'RED: read after the wait', show([pWr, jWr]));

console.log('④ a second message behind the pick');
ok(is(two, [...first, 'add two']) && show(two.waits) === '["m2"]' && is(twoP, [...first, 'add theirs']), 'it is no second start, which would go into the turn of the first: it waits, and says so, until that one is answered, and stands behind it once the program knows of the pick', show([two, twoP]));
ok(any(twoR, [...first, `start two: ${NARROW}${AS_IT_IS}`]) && any(twoPr, [...first, `start theirs: ${NARROW}${AS_IT_IS}`]), 'RED: not held, it goes out as a second start', show([twoR, twoPr]));
ok(is(three, [...first.slice(0, 2), 'add two', 'add three']) && show(three.waits) === '["m2","m3"]', 'a third that came in under what the first did stands behind the second', show(three));
ok(!is(threeR, three.got) && (threeR.got || []).includes(`start three: ${WIDE}${AS_IT_IS}`), 'RED: the one that waits has no place in the line: the third goes before it', show(threeR));
ok(show(goal.early) === show(['goal', `told: ${NARROW}`]) && is(goal, ['goal', `told: ${NARROW}`, 'add one']), 'a message behind a goal and a pick waits until the goal\'s own turn has begun, though the goal is answered', show(goal));
ok((goalR.got || []).includes(`start one: ${NARROW}${AS_IT_IS}`), 'RED: judged at that answer, it goes out as a second start', show(goalR));
ok(is(model, ['goal', 'add one']) && show(model.early) === show(['goal']) && (modelR.got || []).includes(`start one: ${WIDE} model m-b effort low`), 'so does one behind a goal that runs by the model the program was told, another being picked before the goal; RED (taken for the one picked): a second start', show([model, modelR]));
ok(is(spawned, ['goal', 'add one']) && show(spawned.early) === show(['goal']) && (spawnedR.got || []).some((g) => g.startsWith('start one')), 'and one that came in with an effort the program was never told, for the goal runs at its own; RED (taken for told): a second start', show([spawned, spawnedR]));
ok(is(since1, ['goal', `told: ${NARROW}`, 'add one']) && (since1R.got || []).includes(`start one: ${WIDE}${AS_IT_IS}`), 'and one that came in under what the goal was asked for under, where the program was told something else since: the goal\'s turn may run by either; RED: a second start', show([since1, since1R]));
ok(is(behind, [`start two: ${WIDE}${AS_IT_IS}`, `start one: ${WIDE}${AS_IT_IS}`, 'goal']) && behind.early.length === 1 && (behindR.early || []).includes('goal'), 'a goal behind a message that waits for a rewind waits for that message\'s start; RED (the message given no place in the line): the goal goes first', show([behind, behindR]));
ok(is(after, [`start one: ${WIDE}${AS_IT_IS}`, 'goal']) && show(after.early) === '[]' && show(afterR.early) === '["goal"]', 'a goal behind a message whose context is on its way waits for that message\'s start; RED (sent at once): the message would enter the goal\'s turn', show([after, afterR]));
ok(is(nudge, [`start one: ${NARROW}${AS_IT_IS}`, `start the nudge: ${WIDE}${AS_IT_IS}`, `told: ${NARROW}`, 'add two']) && show(nudge.early) === show(nudge.got.slice(0, 3)), 'a message behind the stop nudge and a narrower pick waits until the nudge\'s turn has begun', show(nudge));
ok((nudgeR.got || []).includes(`start two: ${NARROW}${AS_IT_IS}`), 'RED (the nudge\'s start taken for one of the program\'s own): the message goes out as a second start', show(nudgeR));
ok(is(late, ['start one', 'start two']) && is(lateR, ['start one', 'start two', 'start the nudge']), 'the nudge goes into no turn: where one has begun by the time the hub answers there is none; RED (not asked): it goes into the message\'s', show([late, lateR]));
ok(is(meets, ['start one', 'start two']) && any(meetsR, ['start one', 'start the nudge', 'start two']), 'nor where a message with the same settings came while its context was on its way; RED (not asked again): it goes before the message', show([meets, meetsR]));
ok(is(jumps, ['start one', 'start theirs']) && (jumpsR.got || []).includes('start the nudge'), 'nor does it go before one that jumps, typed there; RED (its start said to be a turn of its own before that): it does', show([jumps, jumpsR]));
ok(is(out, ['start one', 'start the nudge', 'add two']) && is(outR, ['start one', 'start the nudge', 'start two']), 'and no message goes into its turn: one with the same settings, typed while its start is out, waits for its begin; RED: a second start', show([out, outR]));
ok(is(held, [`told: ${NARROW}`, 'goal', 'add one']) && held.early.length === 2 && (heldR.got || []).includes(`start one: ${NARROW}${AS_IT_IS}`), 'a goal asked for while a narrower mode is told and not answered: its turn may run under the one before, so a message typed under the narrower one waits for its begin; RED (told taken for answered): a second start', show([held, heldR]));
ok(is(stays, ['start two', 'start one', 'goal']) && is(staysR, ['start two', 'start one']), 'a goal that waited for a rewind and now waits for the message before it is dropped by no Stop; RED: it is', show([stays, staysR]));
ok(any(same, [`start one: ${WIDE}${AS_IT_IS}`, `start two: ${WIDE}${AS_IT_IS}`]), 'two messages with nothing picked between them go as they always did', show(same));
ok(is(stop, first) && show(stop.back) === '["two"]', 'a Stop gives the one that waits back into the box', show(stop));
ok(is(stopR, [...first, 'add two']), 'RED (not given back): it goes on behind the Stop', show(stopR));
ok(is(again, [`start one: ${WIDE}${AS_IT_IS}`, `told: ${NARROW}`, `told: ${NARROW}`]) && is(againR, again.got.slice(0, 2)), 'a narrower mode the program did not take is told again as the turn ends; RED: it is not', show([again, againR]));
ok(is(both, ['told: workspaceWrite', `told: ${NARROW}`, 'told: workspaceWrite']) && is(bothR, both.got.slice(0, 2)), 'two narrower ones, neither of them taken: the thread still has the wide one, so the first is told as it is picked again; RED (the thread taken to have the first): it is not', show([both, bothR]));

console.log('⑤ what is said of it');
ok(lW.turn === NARROW && lW.shows === 'yolo', 'the turn\'s own record names what it runs under, and the page shows the pick for the next message', show(lW));
ok(said.turn === NARROW && said.shows === 'never', 'RED: not said again behind that record, the page shows the turn\'s', show(said));
ok(lN.turn === WIDE && apart.turn === WIDE && apartR.turn === NARROW, 'so does the record of a turn begun wide, a narrower one told since, also where the program answers first and says the begin later; RED (that answer not kept): it names the narrower one', show([lN, apart, apartR]));
report();
