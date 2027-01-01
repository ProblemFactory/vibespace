#!/usr/bin/env node
// WHAT A CODEX MESSAGE RUNS UNDER: the permission mode, the model, the effort and the response style that stood when it came in
// (data/bin/codex-chat-wrapper.js `standing`). The REAL wrapper over a stand-in app-server that notes every request, and a stand-in hub whose
// context answer is held until the suite lets it go. Every scene is placed: the wrapper has said that it read each line before anything moves on.
//   ① a message and a pick behind it in one piece of input, the conversation still loading, and while its context goes in: both ways round
//   ② the model, the effort and the style, picked and not   ③ another conversation's message, and one that jumps
//   ④ a second message behind the pick is no second start: it waits with the wrapper (test-codex-waits-its-mode runs those), a third stands behind it, and one behind a goal waits for the goal's turn; a goal
//   behind a message waits for the message's; the stop nudge gives way
//   ⑤ what the turn's record says, and what the page shows for the next one; the model its answer bears   ⑥ what the person is told: each sentence by a
//   code, in the page's own words; a goal that was not changed is no news of a cleared one   ⑦ which mode is no wider than which
//   ⑧ a window that went back into a run whose mode nobody here has read (B-a69b): a message names none, a pick is for what comes behind it, a read-only one is told at once
//   ⑨ the mode that a new thread is told behind its read-only start (row B-f1e6): a goal waits for the answer; refused, it goes in a thread that may only read, which is said; a Stop meanwhile takes it back
// A red copy for each part.
import { anchored, scratch } from './scratch.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url);
const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js')), { CodexSessionMessages } = require(path.join(REPO, 'src/codex-session-store.js')), { wrapperWords } = await import(pathToFileURL(path.join(REPO, 'src/lib/notice-words.js')).href);
const REL = 'data/bin/codex-chat-wrapper.js', SRC = fs.readFileSync(path.join(REPO, REL), 'utf8'), M = mutantCopies('codex-runs-under', REPO), REAL = path.join(REPO, REL);
const redOf = (tag, ...edits) => M.write(REL, edits.reduce((src, [from, to]) => anchored(src, from, to, tag), SRC), tag);
const dir = scratch('codex-runs-under'); fs.mkdirSync(dir, { recursive: true });

// the program: it notes each request; its first answer waits for the file `go`; a turn it begins runs on until the file `end` is there
const PROGRAM = path.join(dir, 'program.cjs');
fs.writeFileSync(PROGRAM, `const fs = require('fs'), D = process.argv[2]; let b = '', n = 0, turn = null, rows = [], refuse = Number(process.env.REFUSE_MODE) || 0, clears = 0, two = !!process.env.TWO_STARTS, behind = !!process.env.REFUSE_BEHIND, opens = false;
const set = { model: 'm-a', effort: 'low', personality: process.env.ITS_STYLE || null, approvalPolicy: null };
const put = (o) => process.stdout.write(JSON.stringify(o) + '\\n'), take = (p) => { for (const k of Object.keys(set)) if (p[k] !== undefined) set[k] = p[k]; };
const when = (file, then) => { const t = setInterval(() => { if (!fs.existsSync(D + '/' + file)) return; clearInterval(t); then(); }, 5); };
process.stdin.setEncoding('utf8');
process.stdin.on('end', () => process.exit(0));
setInterval(() => { if (!turn || !fs.existsSync(D + '/end')) return; fs.unlinkSync(D + '/end'); const id = turn; turn = null; put({ method: 'turn/completed', params: { threadId: 'th-under', turn: { id, status: 'completed' } } }); }, 5);
process.stdin.on('data', (x) => { b += x; let i; while ((i = b.indexOf('\\n')) >= 0) { const line = b.slice(0, i); b = b.slice(i + 1); let m; try { m = JSON.parse(line); } catch { continue; }
  if (m.id === undefined || !m.method) continue;
  const say = (result) => put({ id: m.id, result }), p = m.params || {}, first = opens; opens = m.method === 'thread/start' && p.sandbox === 'read-only';
  if (first && m.method === 'thread/settings/update' && p.sandboxPolicy) { fs.writeFileSync(D + '/opened', JSON.stringify(p)); if (process.env.FIRST_MODE === 'refused') { put({ id: m.id, error: { code: -32600, message: 'not now' } }); continue; } const yes = () => { take(p); say({}); }; if (process.env.FIRST_MODE === 'late') when('mode', yes); else yes(); continue; }   // the mode a new thread is told behind its start (tellFirst): a file of its own, for no scene here is about it, and no word on what else the thread has, which each scene says itself
  fs.appendFileSync(D + '/in', line + '\\n');
  if (m.method === 'initialize' && process.env.INIT_HELD) { when('init', () => say({})); continue; }
  if (m.method === 'thread/start' || m.method === 'thread/fork') { const t = setInterval(() => { if (!fs.existsSync(D + '/go')) return; clearInterval(t); const said = process.env.EFFORT_SAID; say({ thread: { id: 'th-under' }, model: 'm-a', ...(said ? {} : { reasoningEffort: 'low' }) }); if (said === 'later') put({ method: 'thread/settings/updated', params: { threadId: 'th-under', threadSettings: { ...set } } }); }, 5); continue; }
  if (m.method === 'turn/start' && two) { if (two === true) { two = { id: m.id }; continue; } put({ ...two, error: { code: -32600, message: 'not now' } }); two = false; }   // two at once: the first is refused as the second is here
  if (m.method === 'turn/start' && process.env.FIRST_START && !fs.existsSync(D + '/first')) { fs.writeFileSync(D + '/first', ''); if (process.env.FIRST_START === 'refused') put({ id: m.id, error: { code: -32600, message: 'not now' } }); continue; }   // refused; else nobody answers it
  if (m.method === 'thread/name/set' && process.env.NAMES_WHOLE) { say({ thread: { id: 'th-under' }, reasoningEffort: 'high' }); continue; }
  if (m.method === 'turn/start') { if (behind.id) { const no = { error: { code: -32600, message: 'not now' } }; put({ ...behind, ...no }); behind = false; if (process.env.REFUSE_BEHIND === 'both') { put({ id: m.id, ...no }); continue; } } const start = () => { if (process.env.SAYS_OLD) put({ method: 'thread/settings/updated', params: { threadId: 'th-under', threadSettings: { ...set } } }); take(p); if (!turn) { turn = 'turn-' + (++n); say({ turn: { id: turn } }); const begins = () => put({ method: 'turn/started', params: { threadId: 'th-under', turn: { id: turn } } }); if (process.env.BEGINS_LATER) setTimeout(begins, 50); else begins(); } else say({ turn: { id: turn } }); }; if (process.env.NUDGE_HELD && /reminder/.test(p.input[0].text)) when('back', start); else start(); continue; }
  if (m.method === 'thread/settings/update' && p.sandboxPolicy && behind === true) { behind = { id: m.id }; continue; }   // …refused once a start has come behind it
  if (m.method === 'thread/goal/set') { say({}); if (p.status === 'active') { const t = setInterval(() => { if (!fs.existsSync(D + '/goal') || turn) return; clearInterval(t); turn = 'turn-' + (++n); put({ method: 'turn/started', params: { threadId: 'th-under', turn: { id: turn } } }); }, 5); } continue; }
  if (m.method === 'thread/revert') { when('back', () => say({ thread: { id: 'th-under', path: '/x.jsonl' } })); continue; }
  if (m.method === 'thread/settings/update' && (p.sandboxPolicy ? refuse && refuse-- : p.model ? process.env.REFUSE_MODEL : process.env.STYLE_KEPT && p.personality === null && ++clears === 2)) { put({ id: m.id, error: { code: -32600, message: 'not now' } }); continue; }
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
  return method === 'turn/start' ? `start ${/reminder/.test(p.input[0].text) ? 'the nudge' : p.input[0].text}:${mode}${rest}` : method === 'thread/settings/update' ? `told:${mode}${rest}` : method === 'thread/queue/add' ? `add ${p.input[0].text}` : method === 'thread/goal/set' ? 'goal' : method === 'review/start' ? 'review' : null;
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
    env: { ...process.env, CODEX_WEBUI_CWD: d, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_API: HUB, VIBESPACE_SESSION_TOKEN: word, VIBESPACE_REMOTE_SID: '', CODEX_WEBUI_RESUME_ID: '', CODEX_WEBUI_FORK: '', CODEX_WEBUI_FOLDER: '', CODEX_WEBUI_TOOLS_PICK: '', CODEX_WEBUI_PERMISSION_MODE: mode, CODEX_WEBUI_MODEL: '', CODEX_WEBUI_EFFORT: '', CODEX_WEBUI_PERSONALITY: '', ...env } });
  let out = ''; w.stdout.on('data', (x) => { out += x; }); w.stdin.on('error', () => { });
  const gone = new Promise((r) => w.on('exit', r));
  const s = {
    recs: () => out.split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean),
    got: () => { try { return fs.readFileSync(path.join(d, 'in'), 'utf8').split('\n').filter(Boolean).map((l) => wordOf(JSON.parse(l))).filter(Boolean).concat((s.events('queue_changed').at(-1) || { items: [] }).items.filter((r) => r.held).map((r) => `waits ${r.preview}`)); } catch { return []; } },   // …and behind that what waits with the wrapper by now
    dir: d, file: () => { try { return JSON.parse(fs.readFileSync(path.join(d, 'w.json'), 'utf8')); } catch { return {}; } },
    /** what the person is told, by its code */
    told: () => s.events('wrapper_says').map((p) => p.code),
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
    status: () => { const mm = new CodexMessageManager(word); for (const r of s.recs()) if (r.type !== '_stdin_ack') mm.processLive(r); return { shows: mm.status().permissionMode, turn: s.recs().filter((r) => r.type === 'turn_context').map((r) => (r.payload.sandbox_policy ? r.payload.sandbox_policy.type : 'not named')).join() }; },
  };
  try { await s.until(() => (loads ? fs.existsSync(path.join(d, 'in')) && (env.INIT_HELD ? /"initialize"/ : /thread\/(?:start|fork)/).test(fs.readFileSync(path.join(d, 'in'), 'utf8')) : s.events('queue_changed').length > 0)); return await play(s); } catch (e) { return `threw: ${e.message}`; } finally { w.kill('SIGKILL'); await gone; if (line.length) line.shift()(); else free++; }
};
/** two red copies of the row of what the thread was told: a refused word goes on counting where one stands behind it; it takes that one along */
const STILL_COUNTS = [' out.splice(at, 1); else told.lost = true;', ' { if (at === out.length - 1) out.splice(at, 1); } else told.lost = true;'], TAKES_ALL = [' out.splice(at, 1); else told.lost = true;', ' out.splice(at); else told.lost = true;'];
const m1 = { type: 'chat-input', msgId: 'm1', text: 'one' }, m2 = { type: 'chat-input', msgId: 'm2', text: 'two' }, m3 = { type: 'chat-input', msgId: 'm3', text: 'three' }, mode = (m) => ({ type: 'set-permission-mode', mode: m }), peer = { type: 'peer-message', text: 'theirs', fromName: 'other', kind: 'peer' };
const WIDE = 'dangerFullAccess', NARROW = 'readOnly', AS_IT_IS = ' model m-a effort low';
/** the pieces go in while the conversation loads, or while the first one's context is on its way; → what the program was asked, once `n` of it stand and both have read on */
const loading = (file, from, n, ...frames) => loadingAs(file, from, n, {}, ...frames), loadingAs = (file, from, n, env, ...frames) => scene(file, { mode: from, loads: true, env }, async (s) => { await s.piece(...frames); s.loaded(); await s.until(() => s.got().length >= n && s.events('task_started').length > 0); const said = s.status(); await s.readOn(); return { got: s.got(), told: s.told(), ...said }; });
const during = (file, from, n, frames, env = {}, asks = 1) => scene(file, { mode: from, env }, async (s) => { await s.piece(...frames); await s.contextAsked(asks); await s.until(() => s.events('command_applied').length >= frames.filter((f) => f.type === 'set-response-style').length && s.events('thread_settings_applied').length >= frames.filter((f) => f.type === 'set-effort').length); const waits = [...new Set(s.events('queued_input').map((q) => q.msg_id))]; s.contextGoes(); await s.until(() => s.got().length >= n && s.events('task_started').length > 0); await s.readOn(); return { got: s.got(), waits, back: s.events('queue_dropped').flatMap((q) => q.items.map((i) => i.text)) }; });
/** a pick while nothing runs; a message behind a goal and a pick, the goal's turn beginning later than its answer */
const idle = (file, from, to) => scene(file, { mode: from }, async (s) => { await s.piece(mode(to)); await s.readOn(); return { got: s.got() }; });
const behindGoal = (file) => scene(file, { mode: 'yolo' }, async (s) => { s.contextGoes(); await s.piece({ type: 'set-goal', goal: 'g' }); await s.until(() => s.got().includes('goal')); await s.piece(mode('read-only'), m1); await s.readOn(); const early = s.got(); s.goalBegins(); await s.until(() => s.got().length > 2); return { got: s.got(), early }; });
/** a goal behind a model that was picked, and a message behind the goal; a goal behind a message whose context is on its way */
const goalOfOld = (file) => scene(file, { mode: 'yolo' }, async (s) => { s.contextGoes(); await s.piece({ type: 'set-model', model: 'm-b' }, { type: 'set-goal', goal: 'g' }); await s.until(() => s.got().includes('goal')); await s.piece(m1); await s.readOn(); const early = s.got(); s.goalBegins(); await s.until(() => s.got().length > 1); return { got: s.got(), early }; });
const goalAfter = (file, then = { type: 'set-goal', goal: 'g' }) => scene(file, { mode: 'yolo' }, async (s) => { await s.piece(m1, then); await s.contextAsked(1); await s.readOn(); const early = s.got(); s.contextGoes(); await s.until(() => s.got().length > 1); return { got: s.got(), early }; });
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
const nudged = (file) => scene(file, { mode: 'read-only', env: { NUDGE_HELD: '1' } }, async (s) => { s.contextGoes(); await s.piece(m1); await s.began(1); s.hub.nudge = 'now'; await s.piece(mode('yolo')); await s.turnEnds(); await s.until(() => s.got().length > 1); await s.piece(mode('read-only'), m2); await s.readOn(); const early = s.got(); s.taken(); await s.until(() => s.got().length > 3 || s.got().includes(`start two: ${NARROW}${AS_IT_IS}`)); await s.readOn(); return { got: s.got(), early, told: s.told() }; });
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
/** a narrower mode the program refuses twice, at the pick and at the end of the turn that ran: what the person is told, and what the wrapper wrote down */
const refusedTwice = (file) => scene(file, { mode: 'yolo', env: { REFUSE_MODE: '2' } }, async (s) => { s.contextGoes(); await s.piece(m1); await s.began(1); await s.piece(mode('read-only')); await s.logged('begins by itself: -32600'); await s.turnEnds(); await s.logged('begins by itself: -32600', 2); await s.readOn(); return { got: s.got(), told: s.told() }; });
/** the first turn over, one that the program begins by itself: what the wrapper said of both */
const saysOf = (s) => (x, i) => { const p = s.recs().filter((r) => r.type === 'turn_context').at(i).payload; return `${x}: ${p.told ? p.told.sandbox : 'nothing'} ${p.model} ${p.effort}`; };
const ownTurn = async (s) => { await s.turnEnds(); await s.piece({ type: 'set-goal', goal: 'g' }); await s.until(() => s.got().includes('goal')); s.goalBegins(); await s.began(2); return { got: ['one of ours', 'its own'].map(saysOf(s)) }; };
/** two messages at once behind a wider mode and another model, the first refused; and a turn the program begins by itself behind them */
const twoStarts = (file) => scene(file, { env: { TWO_STARTS: '1', CODEX_WEBUI_EFFORT: 'high' } }, async (s) => { s.contextGoes(); await s.piece(mode('yolo'), { type: 'set-model', model: 'm-b' }, m1, m2); await s.began(1); return ownTurn(s); });
/** a narrower mode and a message behind it: the program refuses the mode told once that start is there, and takes the start; the wider one picked again, and a turn of its own */
const refusedBehind = (file) => scene(file, { mode: 'yolo', env: { REFUSE_BEHIND: '1' } }, async (s) => { s.contextGoes(); await s.piece(mode('read-only'), m1); await s.began(1); await s.logged('begins by itself: -32600'); await s.piece(mode('yolo')); return ownTurn(s); });
/** a turn that the program begins by itself under a wide mode; an effort and a narrower mode are picked while it runs, and a reply that says the thread's effort has its record written again: what each record says of its mode */
const writtenAgain = (file) => scene(file, { mode: 'yolo', env: { NAMES_WHOLE: '1' } }, async (s) => { s.contextGoes(); await s.piece({ type: 'set-goal', goal: 'g' }); await s.until(() => s.got().includes('goal')); s.goalBegins(); await s.began(1); await s.piece({ type: 'set-effort', effort: 'high' }, mode('read-only')); await s.until(() => s.events('thread_settings_applied').length > 0 && s.got().includes(`told: ${NARROW}`)); await s.readOn();
  const its = () => s.recs().filter((r) => r.type === 'turn_context').map((r) => r.payload); await s.until(() => its().length > 1); return { got: its().map((p) => `${p.turn_id}: ${p.told.sandbox}, ${p.sandbox_policy.type}`) }; });
/** …and a new name, whose answer says no effort: what each record says of the turn's (row B-34c7) */
const renamed = (file) => scene(file, { mode: 'yolo' }, async (s) => { s.contextGoes(); await s.piece({ type: 'set-goal', goal: 'g' }); await s.until(() => s.got().includes('goal')); s.goalBegins(); await s.began(1); await s.piece({ type: 'set-effort', effort: 'high' }); await s.until(() => s.events('thread_settings_applied').length > 0); await s.readOn(); await s.until(() => s.recs().some((r) => r.type === 'session_meta' && r.payload.session_name === 'here'));   // the wrapper has read the answer: what it says of the turn stands in front of this record
  const its = () => s.recs().filter((r) => r.type === 'turn_context').map((r) => r.payload); return { got: its().map((p) => `${p.turn_id}: ${p.effort}`), next: (s.recs().filter((r) => r.type === 'wrapper_meta').at(-1) || { payload: {} }).payload.effortNext }; });
/** …and the program refuses both: is the mode told again? */
const refusedBoth = (file) => scene(file, { mode: 'yolo', env: { REFUSE_BEHIND: 'both' } }, async (s) => { s.contextGoes(); await s.piece(mode('read-only'), m1); await s.until(() => s.events('task_failed').length > 0); await s.readOn(); return { got: s.got() }; });
/** a message under a wider mode and by another model, a narrower mode and a third model picked before its start leaves: the program refuses the start, then what is told behind it; and a turn it begins by itself */
const refusedInTurn = (file) => scene(file, { mode: 'read-only', env: { FIRST_START: 'refused', REFUSE_MODE: '1', REFUSE_MODEL: '1' } }, async (s) => { await s.piece(mode('yolo'), { type: 'set-model', model: 'm-b' }, m1); await s.contextAsked(1); await s.piece(mode('default'), { type: 'set-model', model: 'm-c' }); s.contextGoes(); await s.logged('begins by itself: -32600'); await s.logged('the model picked behind a message was not taken'); await s.piece({ type: 'set-goal', goal: 'g' }); await s.until(() => s.got().includes('goal')); s.goalBegins(); await s.began(1); return { got: [...s.got(), saysOf(s)('its own', 0)] }; });
/** a narrower mode that is picked a second time before the program has refused it */
const pickedAgain = (file) => scene(file, { mode: 'yolo', env: { REFUSE_MODE: '1' } }, async (s) => { s.contextGoes(); await s.piece(m1); await s.began(1); await s.piece(mode('read-only'), mode('read-only')); await s.logged('begins by itself: -32600'); await s.readOn(); return { got: s.got(), told: s.told() }; });
/** a message whose start the program refuses, or never answers, and one behind it that came in under a narrower mode and waits for that start */
const startFails = (file, how, red = false) => scene(file, { mode: 'yolo', env: { FIRST_START: how } }, async (s) => { await s.piece(m1, mode('read-only'), m2); await s.contextAsked(1); await s.until(() => s.events('queued_input').some((q) => q.msg_id === 'm2')); s.contextGoes(); await s.orNever(() => s.got().some((g) => / two/.test(g)), red ? 1500 : 12000); await s.readOn(); return { got: s.got().filter((g) => /^(?:start|add)/.test(g)).map((g) => g.split(':')[0]) }; });
/** a message, and another model picked behind it: all that the wrapper said of it */
const otherModel = (file) => scene(file, {}, async (s) => { await s.piece(m1, { type: 'set-model', model: 'm-b' }); await s.contextAsked(1); s.contextGoes(); await s.began(1); await s.until(() => s.got().includes('told: model m-b')); await s.readOn(); await s.until(() => s.file().model === 'm-b'); return { got: s.got(), recs: s.recs().filter((r) => r.type !== '_stdin_ack'), dir: s.dir }; });
/** …begun on one model, another one picked and used, then the default again: the next start names no model, and a third one is picked while its context is on its way */
const backToDefault = (file, env = {}) => scene(file, { env: { CODEX_WEBUI_MODEL: 'm-a', ...env } }, async (s) => { s.contextGoes(); await s.piece({ type: 'set-model', model: 'm-b' }, m1); await s.began(1); await s.turnEnds(); s.hub.open = false; const had = s.hub.n; await s.piece({ type: 'set-model', model: '' }, m2); await s.contextAsked(had + 1); await s.piece({ type: 'set-model', model: 'm-c' }); s.contextGoes(); await s.began(2); await s.readOn();
  const ran = s.recs().filter((r) => r.type === 'turn_context').map((r) => r.payload); return { got: s.got(), ran: ['turn-1', 'turn-2'].map((id) => [...new Set(ran.filter((p) => p.turn_id === id).map((p) => p.model))].join()) }; });
/** what a page that is opened, or opened again, shows picked: read from what the wrapper said and from its own file */
const reopened = (Store, x) => { const st = new Store({ buffer: (x.recs || []).map((r) => JSON.stringify(r) + '\n').join(''), backendSessionId: 'th-under' }, 'w', { buffersDir: x.dir || dir }).chatStatus() || {}; return st.model; };
/** …and then an answer in that turn and its count: the model the answer bears, and the one that is shown as picked */
const answerOf = (Manager, recs) => { const mm = new Manager('answer'), at = new Date().toISOString(), n = { input_tokens: 9, output_tokens: 3, total_tokens: 12 };
  for (const r of [...recs, { type: 'response_item', timestamp: at, payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'the answer' }] } }, { type: 'event_msg', timestamp: at, payload: { type: 'token_count', info: { last_token_usage: n, total_token_usage: n } } }]) mm.processLive(r);
  return mm.messages.filter((x) => x.role === 'assistant').map((x) => `${x.meta && x.meta.model}, picked ${mm.status().model}`).join(); };
const is = (x, want) => JSON.stringify(x.got) === JSON.stringify(want), any = (x, want) => JSON.stringify([...(x.got || [])].sort()) === JSON.stringify([...want].sort()), show = (x) => JSON.stringify(x);

const LATE = ['      approvalPolicy: as.permission.approvalPolicy,\n      sandboxPolicy: as.permission.sandboxPolicy,\n', '      approvalPolicy: currentPermission.approvalPolicy,\n      sandboxPolicy: currentPermission.sandboxPolicy,\n'];
const STYLE_SOON = "    personality = want;   // at once: what is typed right behind it carries it (`standing`)\n";
const TWO_STARTS = redOf('two-starts', ['while (lineBefore(frame) || startOtherwise(as)) if (', 'while (lineBefore(frame)) if ('], [' && !startOtherwise(as) && !turnBefore(frame, as);', ' && !turnBefore(frame, as);']);
const picks = [m1, { type: 'set-model', model: 'm-b' }, { type: 'set-effort', effort: 'high' }, { type: 'set-response-style', style: 'friendly' }];
const back = [{ type: 'set-effort', effort: 'high' }, { type: 'set-effort', effort: '' }, m1], later = [m1, { type: 'set-effort', effort: 'high' }];
const picked = { CODEX_WEBUI_EFFORT: 'medium', CODEX_WEBUI_PERSONALITY: 'pragmatic' }, forked = { CODEX_WEBUI_RESUME_ID: 'th-old', CODEX_WEBUI_FORK: '1', CODEX_WEBUI_PERSONALITY: 'friendly', EFFORT_SAID: 'later' };
const [lW, lWr, lN, dW, dWr, dN, dNr, dNt, dNw, idN, idR, idW, all, allM, allE, allS, none, noneR, clears, clearsR, unsaid, unsaidR, soon, soonR, pW, pWr, jW, jWr, two, twoR, twoP, twoPr, three, threeR, goal, goalR, same, stop, said, typed, typedR, model, modelR, after, afterR, nudge, nudgeR, late, lateR, again, againR, apart, apartR, stopR, spawned, spawnedR, since1, since1R, behind, behindR, meets, meetsR, out, outR, held, heldR, stays, staysR, fork, forkR, jumps, jumpsR, both, bothR, old, oldR, kept, keptR, itsOwn, itsOwnR] = await Promise.all([
  loading(REAL, 'read-only', 1, m1, mode('yolo')), loading(redOf('read-late', ['? ALONE : standing(under);', '? ALONE : standing();']), 'read-only', 1, m1, mode('yolo')), loading(REAL, 'yolo', 2, m1, mode('read-only')),
  during(REAL, 'read-only', 1, [m1, mode('yolo')]), during(redOf('start-late', LATE), 'read-only', 1, [m1, mode('yolo')]), during(REAL, 'yolo', 3, [m1, mode('read-only')]), during(redOf('start-late-n', LATE), 'yolo', 3, [m1, mode('read-only')]),
  during(redOf('not-told', ['    tellSince(as);\n', '']), 'yolo', 2, [m1, mode('read-only')]), during(redOf('told-wider', [' || !noWider(want, had)) return;', ') return;']), 'read-only', 3, [m1, mode('yolo')]),
  idle(REAL, 'yolo', 'read-only'), idle(redOf('not-at-once', ['  currentPermission = resolvePermissionMode(permissionMode); modeTold = false;\n  tellMode();\n', '  currentPermission = resolvePermissionMode(permissionMode); modeTold = false;\n']), 'yolo', 'read-only'), idle(REAL, 'read-only', 'yolo'),
  during(REAL, 'default', 6, picks, picked), during(redOf('model-late', ['model: byName || undefined,', 'model: meta.model || undefined,']), 'default', 6, picks, picked),
  during(redOf('effort-late', ["level = as.effort || (levelDoubt || as.threadEffort !== threadEffort || as.effort !== effort ? as.threadEffort : '')", 'level = effort']), 'default', 6, picks, picked),
  during(redOf('style-late', ['...(named ? { personality: as.personality || null } : {}),', '...(personality ? { personality } : {}),']), 'default', 6, picks, picked),
  during(REAL, 'default', 6, picks, { EFFORT_SAID: 'later' }), during(redOf('unnamed', ["(levelDoubt || as.threadEffort !== threadEffort || as.effort !== effort ? as.threadEffort : '')", "''"]), 'default', 7, picks, { EFFORT_SAID: 'later' }),
  during(REAL, 'default', 3, back), during(redOf('clear-late', ["byDefault ? '' : effortSaid === null ? threadEffort : effortSaid", "byDefault ? '' : threadEffort"]), 'default', 3, back),
  during(REAL, 'default', 4, later, { EFFORT_SAID: 'never' }), during(redOf('no-name', ['  else if (levelDoubt || as.effort !== effort || (as.byDefault && effortNamed)) {', '  else if (false) {']), 'default', 3, later, { EFFORT_SAID: 'never' }),
  during(REAL, 'default', 2, [{ type: 'set-response-style', style: 'friendly' }, m1]), during(redOf('style-behind', [STYLE_SOON, ''], ['styleAsked(want); stylesPicked++;', 'styleAsked(want);'], ['      if (pick === stylesPicked) personality = e ? styleTaken : want;', '      stylesPicked++; personality = want;']), 'default', 3, [{ type: 'set-response-style', style: 'friendly' }, m1]),
  loading(REAL, 'read-only', 1, peer, mode('yolo')), loading(redOf('peer-late', ['readIn(() => { as = row.as = cameUnder || standing(under); });', 'readIn(() => { as = row.as = cameUnder || standing(); });']), 'read-only', 1, peer, mode('yolo')),
  loading(REAL, 'read-only', 1, { ...peer, jump: 'now', jumpId: 'j1' }, mode('yolo')), loading(redOf('jump-late', ['answered: false, as: standing(under) };', 'answered: false, as: standing() };']), 'read-only', 1, { ...peer, jump: 'now', jumpId: 'j1' }, mode('yolo')),
  during(REAL, 'yolo', 4, [m1, mode('read-only'), m2]), during(TWO_STARTS, 'yolo', 4, [m1, mode('read-only'), m2], {}, 2),
  during(REAL, 'yolo', 4, [m1, mode('read-only'), peer]), during(TWO_STARTS, 'yolo', 4, [m1, mode('read-only'), peer], {}, 2),
  during(REAL, 'yolo', 4, [m1, mode('read-only'), m2, mode('yolo'), m3]), during(redOf('no-place', [': lineUp(frame).before;   // a Stop the link', ': (as && !linkRead ? (frame.linkTurn = gate()) : lineUp(frame)).before;   // a Stop the link']), 'yolo', 4, [m1, mode('read-only'), m2, mode('yolo'), m3], {}, 2),
  behindGoal(REAL), behindGoal(redOf('answer-is-begin', ['Date.now() < beginDueBy && differs(dueTurn, as) ?', 'false ?'])),
  during(REAL, 'yolo', 2, [m1, m2], {}, 2), during(REAL, 'yolo', 3, [m1, mode('read-only'), m2, { type: 'interrupt' }]),
  loading(redOf('not-said-again', ['    if (otherwise(turnUnder || { ...threadUnder(), permission: itsOwn.permission }, standing())) recordWrapperMeta();   // …and what stands for the next one is said again behind it\n', '']), 'read-only', 1, m1, mode('yolo')),
  loading(REAL, 'default', 1, { type: 'chat-input', msgId: 'c1', text: '/model m-b' }, m1), loading(redOf('waits-twice', ["  if (own) { const held = msg.type === 'chat-input'", "  { const held = msg.type === 'chat-input'"]), 'default', 1, { type: 'chat-input', msgId: 'c1', text: '/model m-b' }, m1),
  goalOfOld(REAL), goalOfOld(redOf('model-picked', ['...(threadModel === null ? {} : { model: threadModel })', ''])), goalAfter(REAL), goalAfter(redOf('goal-first', ['(alone && startOtherwise(alone))', 'false'])),
  nudged(REAL), nudged(redOf('nudge-under', ["\n    }, as);\n    if (id) record(", "\n    });\n    if (id) record("], ['as.alone || s.apart ||', 'as.alone ||'])), nudgedLate(REAL), nudgedLate(redOf('nudge-into', ['const first = () => linkRead || linkLast || meta.activeTurnId || rowsWait() || startOtherwise(ALONE);', 'const first = () => linkRead || linkLast;'])),
  refused(REAL), refused(redOf('refused-once', ["    tellMode();   // where it was not taken: a goal's next turn is to have it; behind the line above, for that turn may have begun without it\n", ''])),
  loadingAs(REAL, 'yolo', 2, { BEGINS_LATER: '1' }, m1, mode('read-only')), loadingAs(redOf('answer-first', ['turnUnder = answered || (activeTurnOwned ? startUnder : null);', 'turnUnder = turnStartsInFlight > 0 ? startUnder : null;']), 'yolo', 2, { BEGINS_LATER: '1' }, m1, mode('read-only')),
  during(redOf('not-given-back', ['function stopPressed() { heldBack(); ', 'function stopPressed() { ']), 'yolo', 4, [m1, mode('read-only'), m2, { type: 'interrupt' }]),
  dueGoal(REAL, { CODEX_WEBUI_EFFORT: 'high' }, m1), dueGoal(redOf('effort-picked', [", effort: '', threadEffort: effortSaid === null ? threadEffort : effortSaid, byDefault: false, personality: threadStyle,", ',']), { CODEX_WEBUI_EFFORT: 'high' }, m1),
  dueGoal(REAL, {}, m1, mode('read-only')), dueGoal(redOf('told-since', [' || (s.theirs && (otherwise(threadUnder(), as) || (s.was && !samePolicy(s.was, as.permission))));', ';']), {}, m1, mode('read-only')),
  behindTakeBack(REAL), behindTakeBack(redOf('no-place-back', ['  if (revertOut && !frame.linkTurn) lineUp(frame);   // …it stands in the line from here on, until its turn is asked for\n', ''])),
  nudgedSame(REAL), nudgedSame(redOf('nudge-meets', ['  if (!go) return false;\n  if (go !== true) input = go;\n', '  if (go && go !== true) input = go;\n'])), nudgeOut(REAL), nudgeOut(redOf('nudge-joined', ['as.alone || s.apart ||', 'as.alone ||'])),
  modeHeld(REAL), modeHeld(redOf('told-is-taken', [' || (s.was && !samePolicy(s.was, as.permission))', ''])), stopBehindTakeBack(REAL), stopBehindTakeBack(redOf('stop-later', ["      if (by === 'stop' && stopIf && !stopIf()) { stop = null; continue; }\n", ''])),
  loadingAs(REAL, 'default', 1, forked, m1), loadingAs(redOf('fork-style', ['const told = personality === threadStyle;', 'const told = true;']), 'default', 1, forked, m1),
  nudgedJump(REAL), nudgedJump(redOf('nudge-first', ["      log('stop nudge: starting one bookkeeping turn');\n", "      own.apart = true; log('stop nudge: starting one bookkeeping turn');\n"])), neither(REAL), neither(redOf('first-of-two', STILL_COUNTS)),
  saysOld(REAL), saysOld(redOf('old-word', ["if (!stylesOut && (typeof s.personality === 'string'", "if ((typeof s.personality === 'string'"])), styleKept(REAL), styleKept(redOf('not-cleared', ['(as.personality || threadStyle !== personality || as.styles !== stylesPicked)', '(as.personality || as.styles !== stylesPicked)'])), itsStyle(REAL), itsStyle(redOf('word-is-a-pick', ['|| as.styles !== stylesPicked);', '|| as.personality !== personality);'])),
]);
const FREED = [' } finally { startsOut.delete(out); out.open(); }', ' } finally { }'], SHORT = [['}, 120000, settle);\n    told.mode = ', '}, 400, settle);\n    told.mode = '], ['const BEGIN_DUE_MS = 5000,', 'const BEGIN_DUE_MS = 300,']];
const X = Object.fromEntries(await Promise.all(Object.entries({
  sentWider: loading(redOf('said-always', ['!noWider(turnUnder.permission, currentPermission)', 'true']), 'read-only', 1, m1, mode('yolo')), twice: refusedTwice(REAL), twiceR: refusedTwice(redOf('said-again', ['!modeTold && !linkRead', '!linkRead'])),
  more: pickedAgain(REAL), moreR: pickedAgain(redOf('that-pick', ['if (samePolicy(want, currentPermission) && !modeTold', 'if (want === currentPermission && !modeTold'])), nudgeR: nudged(redOf('nudge-sent', ['turnUnder && !nudgeTurnActive && !noWider(', 'turnUnder && !noWider('])),
  refused: startFails(REAL, 'refused'), refusedR: startFails(redOf('not-freed', FREED), 'refused', true), silent: startFails(redOf('soon', ...SHORT), 'silent'), silentR: startFails(redOf('soon-not-freed', ...SHORT, FREED), 'silent', true),
  two: twoStarts(REAL), twoR: twoStarts(redOf('first-counts', TAKES_ALL)), told: refusedBehind(REAL), toldR: refusedBehind(redOf('takes-back-all', TAKES_ALL)),
  anew: writtenAgain(REAL), anewR: writtenAgain(redOf('read-anew', ['...(itsOwn.id === turnId ? { permission: itsOwn.permission } : {})', ''])), named: renamed(REAL), namedR: renamed(redOf('by-any-reply', ['if (asString(resp?.reasoningEffort) && threadEffort && ', 'if (threadEffort && '])),
  both: refusedBoth(REAL), bothR: refusedBoth(redOf('gone-word', STILL_COUNTS)), inTurn: refusedInTurn(REAL), inTurnR: refusedInTurn(redOf('gone-start', STILL_COUNTS)),
  review: goalAfter(REAL, { type: 'review-start', target: { type: 'uncommittedChanges' } }), reviewR: goalAfter(redOf('review-first', ['(alone && startOtherwise(alone))', 'false']), { type: 'review-start', target: { type: 'uncommittedChanges' } }), label: otherModel(REAL),
  dflt: backToDefault(REAL), dfltR: backToDefault(redOf('spawned-with', ['under.model || under.on || model', 'under.model || model'])), dfltL: backToDefault(redOf('asked-later', ['under.model || under.on || model', 'under.model || threadModel || model'])),
  dfltB: backToDefault(REAL, { BEGINS_LATER: '1' }), dfltBR: backToDefault(redOf('answered-first', ['startAnswered = { id: startedId, under: { ...as, level, on } };', 'startAnswered = { id: startedId, under: { ...as, level } };']), { BEGINS_LATER: '1' }),
}).map(async ([k, v]) => [k, await v])));
hub.close(); hub.closeAllConnections();

console.log('① the permission mode, a message and a pick behind it in one piece of input');
ok(is(lW, [`start one: ${NARROW}${AS_IT_IS}`]) && is(dW, [`start one: ${NARROW}${AS_IT_IS}`]), 'a narrow one, and a wide one picked behind it: the message runs narrow, while its conversation loads and while its context goes in; nothing wider is told to the program for it', show([lW, dW]));
const first = [`told: ${NARROW}`, `start one: ${WIDE}${AS_IT_IS}`, `told: ${NARROW}`];
ok(is(lN, first.slice(1)) && is(dN, first), 'a wide one, and a narrow one picked behind it: the message runs as it was typed, and the program is told the narrow one as it is picked (where the thread was not opened with it already) and again behind that start, for what it begins by itself', show([lN, dN]));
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
ok(is(two, [...first, 'waits two']) && show(two.waits) === '["m2"]' && is(twoP, [...first, 'waits theirs']), 'it is no second start, which would go into the turn of the first: it waits, and says so, until that one is answered, and from then on for a start of its own', show([two, twoP]));
ok(any(twoR, [...first, `start two: ${NARROW}${AS_IT_IS}`]) && any(twoPr, [...first, `start theirs: ${NARROW}${AS_IT_IS}`]), 'RED: not held, it goes out as a second start', show([twoR, twoPr]));
ok(is(three, [...first.slice(0, 2), 'waits two', 'waits three']) && show(three.waits) === '["m2","m3"]', 'a third that came in under what the first did stands behind the second', show(three));
ok(!is(threeR, three.got) && (threeR.got || []).includes(`start three: ${WIDE}${AS_IT_IS}`), 'RED: the one that waits has no place in the line: the third goes before it', show(threeR));
ok(show(goal.early) === show(['goal', `told: ${NARROW}`]) && is(goal, ['goal', `told: ${NARROW}`, 'waits one']), 'a message behind a goal and a pick waits until the goal\'s own turn has begun, though the goal is answered, and then behind that turn', show(goal));
ok((goalR.got || []).includes(`start one: ${NARROW}${AS_IT_IS}`), 'RED: judged at that answer, it goes out as a second start', show(goalR));
ok(is(model, ['goal', 'waits one']) && show(model.early) === show(['goal']) && (modelR.got || []).includes(`start one: ${WIDE} model m-b effort low`), 'so does one behind a goal that runs by the model the program was told, another being picked before the goal; RED (taken for the one picked): a second start', show([model, modelR]));
ok(is(spawned, ['goal', 'waits one']) && show(spawned.early) === show(['goal']) && (spawnedR.got || []).some((g) => g.startsWith('start one')), 'and one that came in with an effort the program was never told, for the goal runs at its own; RED (taken for told): a second start', show([spawned, spawnedR]));
ok(is(since1, ['goal', `told: ${NARROW}`, 'waits one']) && (since1R.got || []).includes(`start one: ${WIDE}${AS_IT_IS}`), 'and one that came in under what the goal was asked for under, where the program was told something else since: the goal\'s turn may run by either; RED: a second start', show([since1, since1R]));
ok(is(behind, [`start two: ${WIDE}${AS_IT_IS}`, `start one: ${WIDE}${AS_IT_IS}`, 'goal']) && behind.early.length === 1 && (behindR.early || []).includes('goal'), 'a goal behind a message that waits for a rewind waits for that message\'s start; RED (the message given no place in the line): the goal goes first', show([behind, behindR]));
ok(is(after, [`start one: ${WIDE}${AS_IT_IS}`, 'goal']) && show(after.early) === '[]' && show(afterR.early) === '["goal"]', 'a goal behind a message whose context is on its way waits for that message\'s start; RED (sent at once): the message would enter the goal\'s turn', show([after, afterR]));
ok(is(X.review, [`start one: ${WIDE}${AS_IT_IS}`, 'review']) && show(X.review.early) === '[]' && show(X.reviewR.early) === '["review"]', 'so does a review; RED: it goes first', show([X.review, X.reviewR]));
ok(is(X.refused, ['start one', 'start two']) && is(X.silent, ['start one', 'start two']), 'where the start before it is refused, or never answered (its time short here), the one that waits goes on', show([X.refused, X.silent]));
ok(is(X.refusedR, ['start one']) && is(X.silentR, ['start one']), 'RED (that start never let go of): it waits for good', show([X.refusedR, X.silentR]));
ok(is(nudge, [`start one: ${NARROW}${AS_IT_IS}`, `start the nudge: ${WIDE}${AS_IT_IS}`, `told: ${NARROW}`, 'waits two']) && show(nudge.early) === show(nudge.got.slice(0, 3)), 'a message behind the stop nudge and a narrower pick waits until the nudge\'s turn has begun', show(nudge));
ok((nudgeR.got || []).includes(`start two: ${NARROW}${AS_IT_IS}`), 'RED (the nudge\'s start taken for one of the program\'s own): the message goes out as a second start', show(nudgeR));
ok(is(late, ['start one', 'start two']) && is(lateR, ['start one', 'start two', 'start the nudge']), 'the nudge goes into no turn: where one has begun by the time the hub answers there is none; RED (not asked): it goes into the message\'s', show([late, lateR]));
ok(is(meets, ['start one', 'start two']) && any(meetsR, ['start one', 'start the nudge', 'start two']), 'nor where a message with the same settings came while its context was on its way; RED (not asked again): it goes before the message', show([meets, meetsR]));
ok(is(jumps, ['start one', 'start theirs']) && (jumpsR.got || []).includes('start the nudge'), 'nor does it go before one that jumps, typed there; RED (its start said to be a turn of its own before that): it does', show([jumps, jumpsR]));
ok(is(out, ['start one', 'start the nudge', 'add two']) && is(outR, ['start one', 'start the nudge', 'start two']), 'and no message goes into its turn: one with the same settings, typed while its start is out, waits for its begin; RED: a second start', show([out, outR]));
ok(is(held, [`told: ${NARROW}`, 'goal', 'waits one']) && held.early.length === 2 && (heldR.got || []).includes(`start one: ${NARROW}${AS_IT_IS}`), 'a goal asked for while a narrower mode is told and not answered: its turn may run under the one before, so a message typed under the narrower one waits for its begin; RED (told taken for answered): a second start', show([held, heldR]));
ok(is(stays, ['start two', 'start one', 'goal']) && is(staysR, ['start two', 'start one']), 'a goal that waited for a rewind and now waits for the message before it is dropped by no Stop; RED: it is', show([stays, staysR]));
ok(any(same, [`start one: ${WIDE}${AS_IT_IS}`, `start two: ${WIDE}${AS_IT_IS}`]), 'two messages with nothing picked between them go as they always did', show(same));
ok(is(stop, first) && show(stop.back) === '["two"]', 'a Stop gives the one that waits back into the box', show(stop));
ok(is(stopR, [...first, 'waits two']), 'RED (not given back): it goes on behind the Stop', show(stopR));
ok(is(again, [`start one: ${WIDE}${AS_IT_IS}`, `told: ${NARROW}`, `told: ${NARROW}`]) && is(againR, again.got.slice(0, 2)), 'a narrower mode the program did not take is told again as the turn ends; RED: it is not', show([again, againR]));
ok(is(both, ['told: workspaceWrite', `told: ${NARROW}`, 'told: workspaceWrite']) && is(bothR, both.got.slice(0, 2)), 'two narrower ones, neither of them taken: the thread still has the wide one, so the first is told as it is picked again; RED (the thread taken to have the first): it is not', show([both, bothR]));

console.log('⑤ what is said of it');
ok(lW.turn === NARROW && lW.shows === 'yolo', 'the turn\'s own record names what it runs under, and the page shows the pick for the next message', show(lW));
ok(said.turn === NARROW && said.shows === 'never', 'RED: not said again behind that record, the page shows the turn\'s', show(said));
ok(lN.turn === WIDE && apart.turn === WIDE && apartR.turn === NARROW, 'so does the record of a turn begun wide, a narrower one told since, also where the program answers first and says the begin later; RED (that answer not kept): it names the narrower one', show([lN, apart, apartR]));
const MANAGER = 'src/codex-message-manager.js', managerSrc = fs.readFileSync(path.join(REPO, MANAGER), 'utf8');
const oneModel = M.load(MANAGER, anchored(managerSrc, 'model: this._turnModel || this._status.model || null,', 'model: this._status.model || null,', 'one-model'), 'one-model').CodexMessageManager;
const labels = [CodexMessageManager, oneModel].map((C) => answerOf(C, X.label.recs || []));
ok(is(X.label, [`${workspace}${AS_IT_IS}`, 'told: model m-b']) && labels[0] === 'm-a, picked m-b', 'an answer bears the model its turn runs on, though another one was picked behind its message and is said again behind the turn\'s start', show([X.label.got, labels[0]]));
ok(is(X.dflt, ['start one: workspaceWrite model m-b effort low', 'start two: workspaceWrite effort low', 'told: model m-c']) && show(X.dflt.ran) === '["m-b","m-b"]', 'one sent after a pick of the default names no model, so its turn runs on the one the thread had: its record says that one', show(X.dflt));
ok(show(X.dfltR.ran) === '["m-b","m-a"]' && show(X.dfltL.ran) === '["m-b","m-c"]', 'RED: it says the one the conversation was begun with; or (read as the turn begins) the one picked behind the message', show([X.dfltR, X.dfltL]));
ok(show(X.dfltB.ran) === '["m-b","m-b"]' && show(X.dfltBR.ran) === '["m-b","m-a"]', '…also where the program answers that start before it says that its turn began; RED (not kept with the answer): the one the conversation was begun with', show([X.dfltB, X.dfltBR]));
const WIDER = 'one of ours: danger-full-access m-b high', NARROWER = 'one of ours: read-only m-a low';
ok(is(X.two, [WIDER, 'its own: danger-full-access m-b high']) && is(X.twoR, [WIDER, 'its own: workspace-write m-a low']), 'of two messages at once the first is refused: what the second told the thread stands, and a turn the program begins by itself behind them says so, in the mode, the model and the effort; RED (all of it taken back with the first): it is said to run as before both', show([X.two, X.twoR]));
const BEGAN = 'turn-1: danger-full-access, dangerFullAccess';
ok(is(X.anew, [BEGAN, BEGAN]) && is(X.anewR, [BEGAN, 'turn-1: read-only, readOnly']), 'a turn the program began by itself keeps the mode it began under: its record, written again while it runs, names no mode that was told to the thread since; RED (the thread read again): the turn that runs wide is said to run read only, and each tool of the hub refuses it', show([X.anew, X.anewR]));
ok(is(X.named, ['turn-1: low']) && X.named.next === 'high' && is(X.namedR, ['turn-1: low', 'turn-1: high']), 'nor does the effort picked while it runs become its own by a new name for the conversation: it is for what comes next; RED (its record written again by any reply): the turn is said to run at the effort picked behind it', show([X.named, X.namedR]));
const REFUSED = [`told: ${NARROW}`, `start one: ${NARROW}${AS_IT_IS}`];
ok(is(X.both, [...REFUSED, `told: ${NARROW}`]) && is(X.bothR, REFUSED), 'the narrower mode and the message behind it are both refused: the thread stands at the wide one, so the mode is told again at once; RED (the start goes back to the word that was refused): it counts as told, and what the program begins by itself goes on under the wide one', show([X.both, X.bothR]));
const IN_TURN = [`start one: ${WIDE} model m-b effort low`, 'told: workspaceWrite', 'told: model m-c', 'goal'];
ok(is(X.inTurn, [...IN_TURN, 'its own: read-only m-a low']) && /^its own: (?:danger-full-access|workspace-write) m-b low$/.test((X.inTurnR.got || []).at(-1)), 'a message under full access is refused, and then the narrower mode and the model that were told behind it: the thread stands as it did before all three, read only, and a turn the program begins by itself says so; RED (what was told behind the start goes back to the start\'s own word): that turn is said to run on the model of the message that was refused, under its mode or the one told anew behind it', show([X.inTurn, X.inTurnR]));
ok(is(X.told, [NARROWER, 'its own: read-only m-a low']) && is(X.toldR, [NARROWER, 'its own: danger-full-access m-a low']), 'a narrower mode is refused where it was told by itself, and taken with the message behind it: it stands, a wider one picked since or not; RED (taken back all the same): the program\'s own turn is said to run under the wide one', show([X.told, X.toldR]));
ok(labels[1] === 'm-b, picked m-b', 'RED (one model for both, the last one said): the answer bears one it did not run on', show(labels[1]));
const STORE = 'src/codex-session-store.js', MERGE = 'src/codex-merge.js', storeSrc = fs.readFileSync(path.join(REPO, STORE), 'utf8'), storeOf = (from, to, tag) => M.load(STORE, anchored(storeSrc, from, to, tag), tag).CodexSessionMessages;
const chips = [CodexSessionMessages, storeOf('    if (meta?.modelPinned && meta.model) status.model = meta.model;', '', 'last-turns-model')].map((S) => reopened(S, X.label));
ok(chips[0] === 'm-b' && chips[1] === 'm-a', 'a page that is opened again shows the one picked as well, the next message\'s; RED: that of the turn', show(chips));

console.log('⑥ what the person is told');
ok(show(lN.told) === '["runs-as-sent"]' && show(lW.told) === '[]' && show(X.sentWider.told) === '["runs-as-sent"]', 'where the mode was narrowed while a message waited, that it runs in the one it was sent in, once, as its turn begins; not where it was widened; RED (the two not compared): there too', show([lN.told, lW.told, X.sentWider.told]));
ok(show(X.twice.told) === '["mode-not-taken"]' && show(X.twiceR.told) === '["mode-not-taken","mode-not-taken"]', 'a narrower mode the program does not take: once a pick, however often it is refused, and the log names the code alone; RED: each time', show([X.twice, X.twiceR]));
ok(show(X.more.told) === '["mode-not-taken"]' && show(X.moreR.told) === '[]', 'also where the same one is picked again before the answer; RED (held to that very pick): not a word', show([X.more, X.moreR]));
ok(show(nudge.told) === '[]' && show(X.nudgeR.told) === '["runs-as-sent"]', 'of the stop nudge\'s turn, which nobody sent, nothing is said; RED: that it runs in the mode it was sent in', show([nudge.told, X.nudgeR.told]));
const whys = ['stop', 'end', 'full', 'unanswered', 'refused', 'mode', 'waits'], every = [...['runs-as-sent', 'mode-not-taken', 'starts-read-only', 'removed-or-queued', 'removal-unanswered', 'stopped-or-not', 'goal-left-paused', 'goal-not-resumed', 'goal-waits', 'goal-not-paused', 'goal-not-there', 'waits-unanswered', 'row-refused'].map((code) => ({ code })), ...['goal-unchanged', 'review-not-started', 'command-not-run', 'automatic-not-run'].flatMap((code) => whys.map((why) => ({ code, why }))), ...['model', 'effort', 'response-style'].flatMap((what) => whys.map((why) => ({ code: 'pick-not-told', what, why })))];
const worded = every.filter((p) => { const x = CodexMessageManager.wrapperSays(p); const page = x && x.text ? wrapperWords(x.says, (k) => `«${k}»`) || '' : ''; return !page || page.replace(/[«»]/g, '') !== x.text || page.replace(/«[^»]*»/g, '').trim() !== ''; });
ok(worded.length === 0, `each of the ${every.length} sentences has its words in the hub's record and the same ones on the page, each of them asked for in its reader's language`, show(worded));
const SAID = { code: 'goal-unchanged', why: 'refused', detail: 'at most <b>4000</b> characters' }, whole = CodexMessageManager.wrapperSays(SAID), noDetail = CodexMessageManager.wrapperSays({ ...SAID, why: 'stop' });
ok(whole.text === `The goal was not changed. The agent refused it: ${SAID.detail}` && wrapperWords(whole.says, (k, v) => (v ? k.replace('{reason}', v.reason) : k)) === whole.text && !('detail' in noDetail.says) && CodexMessageManager.wrapperSays({ ...SAID, detail: 'x'.repeat(5000) }).text.length < 400, 'a refusal carries the agent\'s own words behind ours, bounded, and no other sentence takes any', show([whole, noDetail]));
const PLAIN = ['anchor-gone', 'busy', 'empty', 'empty-text', 'error', 'gone', 'hold', 'incomplete', 'no-thread', 'not-editable', 'stopped', 'timeout', 'unchanged', 'unknown-op'];   // …of a queue op: a word for the machine beside words of its own (`detail`)
const sent = [...new Set([...SRC.matchAll(/\b(?:says|goalSaid)\('([a-z-]+)'|'queue_op_result', \{[^\n]*?reason: (?:[^'\n,]*\? )?'([^']+)'/g)].map((x) => x[1] || x[2]))].filter((x) => !PLAIN.includes(x)).sort();
ok(show(sent) === show([...new Set(every.map((p) => p.code))].sort()), 'and they are those the wrapper sends', show(sent));
ok([{ code: 'constructor' }, { code: 'goal-unchanged', why: 'toString' }, { code: 'pick-not-told', what: 'valueOf', why: 'end' }, {}, null].every((p) => CodexMessageManager.wrapperSays(p) === null) && wrapperWords({ code: 'something new' }, (k) => k) === null, 'one that is not known is no sentence');
const drawn = (p) => { const mm = new CodexMessageManager('drawn'); mm.processLive({ type: 'event_msg', timestamp: new Date().toISOString(), payload: p }); return mm.messages.map((x) => `${x.noticeKind}: ${x.content[0].text}${x.content[0].says ? ' [' + x.content[0].says.code + ']' : ''}`).join(); };
ok(drawn({ type: 'wrapper_says', code: 'mode-not-taken' }).startsWith('notice: The agent has not taken') && drawn({ type: 'wrapper_says', code: 'mode-not-taken' }).endsWith('[mode-not-taken]') && drawn({ type: 'wrapper_says', code: 'something new' }) === '', 'it is a line of its own in the conversation, with its code', drawn({ type: 'wrapper_says', code: 'mode-not-taken' }));
const saidTwice = (S) => { const st = new S({ buffer: [0, 1].map((n) => JSON.stringify({ type: 'event_msg', timestamp: `2026-12-24T01:00:0${n}.000Z`, payload: { type: 'wrapper_says', code: 'goal-unchanged', why: 'unanswered' } }) + '\n').join(''), backendSessionId: 'th-under' }, 'none', { buffersDir: dir }); st.chatStatus(); return (st._all || []).filter((r) => r.payload && r.payload.type === 'wrapper_says').length; };
const twiceSaid = [CodexSessionMessages, storeOf("require('./codex-merge.js')", `require(${JSON.stringify(M.write(MERGE, anchored(fs.readFileSync(path.join(REPO, MERGE), 'utf8'), "${payload.type === 'wrapper_says' ? ':' + record.timestamp : ''}", '', 'said-once'), 'said-once'))})`, 'said-once')].map(saidTwice);
ok(twiceSaid[0] === 2 && twiceSaid[1] === 1, 'one that is said twice in a turn stands there twice on a page that is opened again as well; RED: once', show(twiceSaid));
ok(drawn({ type: 'queued_input', msg_id: 'm2', turn_id: null }) === 'notice: Queued — runs when its turn comes [queued-alone]' && drawn({ type: 'queued_input', msg_id: 'm2', turn_id: 'turn-1' }) === 'notice: Queued — runs after the current turn [queued-behind]' && ['queued-alone', 'queued-behind'].map((code) => wrapperWords({ code }, (k) => `«${k}»`)).join() === '«Queued — runs when its turn comes»,«Queued — runs after the current turn»', 'a message that waits for no turn is not said to run after one', show([drawn({ type: 'queued_input', msg_id: 'm2', turn_id: null }), drawn({ type: 'queued_input', msg_id: 'm2', turn_id: 'turn-1' })]));
const GOALS = 'src/server/stdout/codex-events.js', goalSrc = fs.readFileSync(path.join(REPO, GOALS), 'utf8');
const toldOf = (mod) => {
  let feed = null; const said = [], s = { backend: 'codex', mode: 'chat', _webuiId: 'w1', sockName: 'sock-1', backendSessionId: 'th-under', buffer: '', _goal: 'a new one' };
  mod.create({ engine: {}, deliverRef: null, permissionRulesRef: null }).attach(s, 'w1', { onData: (cb) => { feed = cb; }, onExit() { }, write() { } }, { feedLive() { }, broadcastToSession: (_s, _id, m) => { if (m.type === 'goal-updated') said.push(`${m.goal}: ${m.statusMsg || '-'}`); }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } });
  for (const p of [{ type: 'goal_updated', goal: { objective: 'the old' }, unchanged: true }, { type: 'goal_cleared', unchanged: true }, { type: 'goal_cleared' }]) feed(JSON.stringify({ type: 'event_msg', timestamp: new Date().toISOString(), payload: p }) + '\n');
  return said;
};
const told = toldOf(M.load(GOALS, goalSrc, 'goal-word', { same: true })), toldR = toldOf(M.load(GOALS, anchored(goalSrc, "...(payload.unchanged ? {} : { statusMsg: 'Goal cleared' })", "statusMsg: 'Goal cleared'", 'goal-cleared'), 'goal-cleared'));
ok(show(told) === show(['the old: -', 'null: -', 'null: Goal cleared']) && toldR[1] === 'null: Goal cleared', 'the hub tells the page the goal that stands and says «Goal cleared» only where one was; RED: where none was cleared too', show([told, toldR]));

console.log('⑦ which mode is no wider than which: the sandbox first, then how seldom it asks');
const cut = (from, to) => { const a = SRC.indexOf(from), b = SRC.indexOf(to, a); if (a < 0 || b < 0) throw new Error('not in the wrapper: ' + from); return SRC.slice(a, b + to.length); };
const ORDER = [cut('const PICK_APPROVALS = ', ';'), cut('const SANDBOX_REACH = ', ';'), cut('const NOT_READ = ', ';'), cut('const noWider = ', ';')].join('\n'), WT = require(path.join(REPO, 'src/waits-as-typed.js')), TABLE = require(path.join(REPO, 'src/codex-permission-table.js'));
const orderOf = (src, table = TABLE) => new Function('CP', 'WT', `const NET_OPEN = false;\n${cut('function permissionRow(', '\n}')}\n${cut('function resolvePermissionMode(mode) {', '\n}')}\n${src}\nreturn { resolvePermissionMode, noWider, NOT_READ };`)(table, WT);
const MODES = ['read-only', 'default', 'safe-yolo', 'yolo'], WAYS = ['untrusted', 'on-request', 'on-failure', 'never'], BOXES = ['readOnly', 'workspaceWrite', 'dangerFullAccess'];
/** each pair the rule gets wrong: the four modes, each no wider than itself and those behind it; and every sandbox with every way to ask */
const wrong = ({ resolvePermissionMode, noWider, NOT_READ }) => { const out = [], as = (box, way) => ({ approvalPolicy: way, sandboxPolicy: { type: box } }), pair = (a, b, want, name) => { if (noWider(a, b) !== want) out.push(name); };
  MODES.forEach((a, i) => MODES.forEach((b, j) => pair(resolvePermissionMode(a), resolvePermissionMode(b), i <= j, `${a} ≤ ${b}`)));
  BOXES.forEach((a, i) => WAYS.forEach((x, k) => BOXES.forEach((b, j) => WAYS.forEach((y, l) => pair(as(a, x), as(b, y), i < j || (i === j && k <= l), `${a} ${x} ≤ ${b} ${y}`)))));
  BOXES.forEach((a, i) => WAYS.forEach((x, k) => { pair(as(a, x), NOT_READ, i === 0, `${a} ${x} ≤ not read`); pair(NOT_READ, as(a, x), i === 2 && k === 3, `not read ≤ ${a} ${x}`); })); pair(NOT_READ, NOT_READ, true, 'not read ≤ itself'); return out; };
const order = wrong(orderOf(ORDER)), noBox = wrong(orderOf(anchored(ORDER, '[WT.halfOf((p) => p.sandboxPolicy?.type, SANDBOX_REACH), ', '[', 'no-box'))), noWay = wrong(orderOf(anchored(ORDER, ', WT.halfOf((p) => p.approvalPolicy, PICK_APPROVALS)]', ']', 'no-way')));
ok(order.length === 0, `every pair of the ${MODES.length} modes, and of ${BOXES.length * WAYS.length} hand-made picks; of one that nobody read, only that a read-only sandbox does no more and that it does no more than the widest`, show(order.slice(0, 6)));
const lone = orderOf(ORDER, null);
ok(MODES.every((a) => MODES.every((b) => lone.noWider(lone.resolvePermissionMode(a), lone.resolvePermissionMode(b)))), 'without the table every mode is its strictest row, and the rule still answers');
ok(!lone.noWider(lone.NOT_READ, lone.resolvePermissionMode('yolo')), '…and nothing is known there of one that nobody read');
ok(noBox.includes('read-only ≤ default') && noWay.includes('safe-yolo ≤ default'), 'RED: without the sandbox read-only counts as wider than the default, for it never asks; without the way to ask safe-yolo counts as no wider', show([noBox.slice(0, 4), noWay.slice(0, 4)]));

console.log('⑧ a run that stood there already, its mode read by nobody here');
{
  const IN_IT = { CODEX_WEBUI_AS_IT_RUNS: '1' }, inIt = (file, n, ...frames) => loadingAs(file, '', n, IN_IT, ...frames);
  // two messages, a pick between them: the second one's start waits for the first one's turn, and goes once that has ended
  const between = (file) => scene(file, { mode: '', loads: true, env: IN_IT }, async (s) => { await s.piece(m1, mode('yolo')); s.loaded(); await s.began(1); await s.turnEnds(); await s.piece(m2); await s.began(2); await s.readOn(); return { got: s.got(), told: s.told() }; });
  // a message and a pick before the program has answered at all: the conversation is taken up after both
  const early = (file) => scene(file, { mode: '', loads: true, env: { ...IN_IT, INIT_HELD: '1' } }, async (s) => { await s.piece(m1, mode('yolo')); fs.writeFileSync(path.join(s.dir, 'init'), ''); s.loaded(); await s.began(1); await s.readOn(); const p = fs.readFileSync(path.join(s.dir, 'in'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((x) => x.method === 'thread/start').params; return { named: `${p.approvalPolicy || 'none'} ${p.sandbox || 'none'}`, got: s.got(), told: s.told() }; });
  const [wide, wideR, two, less, lessR, lessN, some, soon, soonR] = await Promise.all([
    inIt(REAL, 1, m1, mode('yolo')), inIt(redOf('as-ours', ['let currentPermission = asItRuns ? NOT_READ : ', 'let currentPermission = ']), 1, m1, mode('yolo')), between(REAL),
    inIt(REAL, 2, m1, mode('read-only')), inIt(redOf('nothing-known', ['{ least: () => true, most:', '{ least: () => false, most:']), 1, m1, mode('read-only')),
    inIt(redOf('names-nothing', ['if (as.permission === NOT_READ && threadPolicy) as = ', 'if (false) as = ']), 2, m1, mode('read-only')), inIt(REAL, 1, m1, mode('default')),
    early(REAL), early(redOf('taken-up-by-the-pick', ['const picked = intoARun ? NOT_READ : currentPermission;', 'const picked = currentPermission;']))]);
  ok(is(wide, [`start one:${AS_IT_IS}`]) && wide.told.length === 0 && is(some, [`start one:${AS_IT_IS}`]) && some.told.length === 0, 'a message, and another mode picked behind it: it names no mode, so that run goes on as it runs, and nothing is said of a mode nobody knows', show([wide, some]));
  ok(is(wideR, [`start one: workspaceWrite${AS_IT_IS}`]), 'RED (this window\'s mode taken for that run\'s): the message puts it on the run', show(wideR));
  ok(soon.named === 'none none' && is(soon, [`start one:${AS_IT_IS}`]) && soon.told.length === 0, '…nor where both came before the conversation was taken up: it is taken up under no mode of ours', show(soon));
  ok(soonR.named === 'never danger-full-access' && is(soonR, [`start one: ${WIDE}${AS_IT_IS}`]), 'RED (taken up under the pick): the message typed before it runs in it', show(soonR));
  ok(is(two, [`start one:${AS_IT_IS}`, `start two: ${WIDE}${AS_IT_IS}`]), 'the next message carries the pick', show(two));
  ok(is(less, [`told: ${NARROW}`, `start one: ${NARROW}${AS_IT_IS}`]) && less.told.length === 0, 'a read-only one does no more than any: it is told at once, and the message runs in it', show(less));
  ok(is(lessR, [`start one:${AS_IT_IS}`]), 'RED (nothing is known to be narrower): it is not told', show(lessR));
  ok(is(lessN, [`told: ${NARROW}`, `start one:${AS_IT_IS}`, `told: ${NARROW}`]), 'RED (what the thread was told since is not looked at): the message is taken for one that runs wider', show(lessN));
}
{
  const goal = { type: 'set-goal', goal: 'g' }, toldNow = (s) => fs.writeFileSync(path.join(s.dir, 'mode'), '');
  const refused = (file) => scene(file, { env: { FIRST_MODE: 'refused' } }, async (s) => { await s.piece(goal); await s.until(() => s.got().includes('goal')); await s.readOn(); return { got: s.got(), told: s.told() }; });
  const late = (file) => scene(file, { env: { FIRST_MODE: 'late' } }, async (s) => { await s.piece(goal); await s.readOn(); await s.orNever(() => s.got().includes('goal'), file === REAL ? 400 : 5000); const early = s.got(); toldNow(s); await s.until(() => s.got().includes('goal')); return { early, got: s.got(), told: s.told() }; });
  const stopped = (file) => scene(file, { env: { FIRST_MODE: 'late' } }, async (s) => { await s.piece(goal); await s.readOn(); await s.piece({ type: 'interrupt' }); await s.readOn(); toldNow(s); await s.readOn(); await s.orNever(() => s.got().includes('goal'), 400); return { got: s.got() }; });
  const [no, slow, slowR, stop] = await Promise.all([refused(REAL), late(REAL), late(redOf('goal-does-not-wait', ['  if (firstMode) return Promise.race(', '  if (false) return Promise.race('])), stopped(REAL)]);
  ok(is(no, ['goal']) && show(no.told) === show(['starts-read-only']), 'the mode of a new thread is refused: its goal goes in a thread that may only read, and one line says so', show(no));
  ok(show(slow.early) === show([]) && is(slow, ['goal']) && slow.told.length === 0, 'its answer is late: the goal waits for it, and then goes in the picked mode', show(slow));
  ok(show(slowR.early) === show(['goal']), 'RED (it does not wait): the goal runs before the thread has its mode', show(slowR));
  ok(is(stop, []), 'a Stop before that answer: the goal does not go behind it', show(stop));
}
report();
