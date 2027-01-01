#!/usr/bin/env node
// A QUESTION THAT WAITS, OVER A START OF THE HUB (src/server/main-asks.js, src/server/history-release.js drawUnopened, src/server/boot-restore.js asksLook). Nobody has opened the conversation since.
//   ① one that was younger than its minute as the last hub went is told to the person at its minute, with no page open; one that was answered while no hub ran leaves For you; by all four programs
//   ② a live question that comes before the list is drawn closes nothing of what still waits
//   ④ one that has gone out of a ring that was cut is not over by that: it stands until its program's word, or until nothing is left that could stand still for it; a helper's too
//   ③ one whose program is gone is closed, once no road brings its conversation back; one that may come back stands
// FAST, in process: the real list, store of For you, ring reader and keeper of questions. RED CONTROLS: copies with ONE edit.
import { anchored, scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), { ok, report } = checker(), J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROOT = scratch('asks-over-a-start'), M = mutantCopies('asks-over-a-start', REPO), KEEPER = 'src/server/main-asks.js', read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const NM = require('../src/normalizers.js'), HR = require('../src/server/history-release.js'), { harnessOf } = require('../src/harnesses/index.js'), { UserTodoManager } = require('../src/user-todos.js'), AT = (ms) => new Date(Date.now() + ms).toISOString();
fs.mkdirSync(ROOT, { recursive: true });
// the hub's own maker of a reader, by its text (src/server/mounts-plugins-wiring.js is the whole hub)
const WIRING = read('src/server/mounts-plugins-wiring.js'), MAKER = WIRING.slice(WIRING.indexOf('function createSessionMessages('), WIRING.indexOf('\n}\n', WIRING.indexOf('function createSessionMessages(')) + 2);
const makerOver = (act) => new Function('require', 'activeSessions', 'BUFFERS_DIR', 'CodexSessionMessages', 'SessionMessages', 'PERMISSION_MODES', `${MAKER}\nreturn createSessionMessages;`)((m) => require(path.join(REPO, 'src/server', m)), act, ROOT, require('../src/codex-session-store.js').CodexSessionMessages, require('../src/session-store.js').SessionMessages, []);
const FORMS = [   // the three forms in which a question is said (Antigravity's wrapper asks in the third too, a terminal in none)
  ['claude', { call: [{ type: 'assistant', uuid: 'u1', timestamp: AT(-90e3), message: { id: 'm1', role: 'assistant', content: [{ type: 'tool_use', id: 'T1', name: 'Bash', input: { command: 'make' } }] } }], ask: (id) => ({ type: 'control_request', request_id: id, request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'make' }, tool_use_id: 'T1' } }), over: (id) => ({ type: 'control_response', response: { subtype: 'success', request_id: id, response: { behavior: 'allow' } } }), rid: 'R1', word: (i) => ({ type: 'assistant', uuid: 'w' + i, timestamp: AT(-60e3), message: { id: 'w' + i, role: 'assistant', content: [{ type: 'text', text: 'R1, 901: a word ' + i }] } }) }],
  ['codex', { call: [{ timestamp: AT(-90e3), type: 'event_msg', payload: { type: 'task_started', turn_id: 't1' } }], ask: (id) => ({ timestamp: AT(-80e3), type: 'server_request', payload: { id, method: 'item/commandExecution/requestApproval', params: { itemId: 'i1', command: 'make', cwd: '/' } } }), over: (id) => ({ timestamp: AT(-10e3), type: 'server_request_resolved', payload: { id, decision: 'accept', answers: null } }), rid: '901', word: (i) => ({ timestamp: AT(-60e3), type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'R1, 901: a word ' + i }] } }) }],
  ['opencode', { call: [{ type: 'acp', kind: 'prompt_start', promptId: 'p1', ts: AT(-90e3) }], ask: (id) => ({ type: 'acp', kind: 'permission_request', requestId: id, sessionId: 's', ts: AT(-80e3), toolCall: { toolCallId: 't1', title: 'make', kind: 'execute' }, options: [{ optionId: 'a', name: 'Allow', kind: 'allow_once' }] }), over: (id) => ({ type: 'acp', kind: 'permission_resolved', requestId: id, optionId: 'a', ts: AT(-10e3) }), rid: 'R1', word: (i) => ({ type: 'acp', kind: 'update', ts: AT(-60e3), update: { sessionUpdate: 'agent_message_chunk', messageId: 'w' + i, content: { type: 'text', text: 'R1, 901: a word ' + i } } }) }],
], SAYS = Object.fromEntries(FORMS); SAYS.antigravity = SAYS.opencode;
let n = 0;
const world = ({ keeper = require('../' + KEEPER) } = {}) => {
  const dir = path.join(ROOT, 'w' + (++n)); fs.mkdirSync(dir); const act = new Map(), meta = new Map(), todos = new UserTodoManager({ dataDir: dir, onChange() { } }), key = (s) => `${s.backend}:${s.claudeSessionId}`;
  HR.wire({ activeSessions: act, createSessionMessages: makerOver(act), harnessOf, rebuildHistory: NM.rebuildHistory, serverSetting: () => undefined, hosts: null });
  keeper.install({ userTodos: todos, sessionKeyFor: key, activeSessions: act, log: { log() { }, warn() { } }, readAskedAt: (s) => meta.get(s.sockName) || null, persistAskedAt: (s, m) => { meta.set(s.sockName, m); } });
  const back = (backend, lines, asked) => { const id = `sess-${n}-17933000000${10 + act.size}`, s = { mode: 'chat', backend, name: 'a chat', claudeSessionId: 'conv-' + id, backendSessionId: 'conv-' + id, _webuiId: id, sockName: 'cw-' + id, cwd: dir, buffer: lines.map((x) => J(x) + '\n').join(''), clients: new Map() }; s._normalizer = NM.createMessageManager(backend, id); meta.set(s.sockName, asked); act.set(id, s); return s; };
  const open = (s) => todos.forSession(key(s)).filter((i) => i.status === 'open' && i.action).map((i) => i.action.requestId).sort().join();
  const file = (s, rid) => todos.add(key(s), { text: 'x ' + rid, origin: 'agent', by: 'agent', kind: 'action', urgency: 'high', action: { type: 'main-ask', requestId: rid, sessionId: s._webuiId } });
  return { act, meta, todos, back, open, file, keeper };
};

console.log('① nobody has opened it');
for (const backend of Object.keys(SAYS)) {
  const S = SAYS[backend], w = world(), still = w.back(backend, [...S.call, S.ask('R1')], { R1: Date.now() - 70e3 }), over = w.back(backend, [...S.call, S.ask('R2'), S.over('R2')], { R2: Date.now() - 70e3 }); w.file(over, 'R2'); const before = [w.open(still), w.open(over)];
  const drew = [await HR.drawUnopened(still, still._webuiId), await HR.drawUnopened(over, over._webuiId)]; await sleep(5); const after = [w.open(still), w.open(over)];
  ok(J(before) === J(['', 'R2']) && J(drew) === '[true,true]' && J(after) === J(['R1', '']) && still._historyLoaded !== true && still._historyNotLoaded === 'not_shown', `${backend}: one that waits is told of at its minute, one that was answered meanwhile leaves For you; its first page still reads it whole`, { before, drew, after });
  ok(await HR.drawUnopened(still, still._webuiId) === false, `${backend}: drawn once`);
}

console.log('② a live one before the list is drawn');
{
  const S = SAYS.codex, late = async (keeper) => { const w = world({ keeper }), s = w.back('codex', [...S.call, S.ask('R1')], { R1: Date.now() - 5e3 }); w.file(s, 'R1'); s.buffer += J(S.ask('R9')) + '\n'; NM.feedLive(s, S.ask('R9')); await sleep(5); const mid = [w.open(s), Object.keys(w.meta.get(s.sockName)).sort().join()]; await HR.drawUnopened(s, s._webuiId); await sleep(5); return [mid, w.open(s)]; };
  const g = await late(require('../' + KEEPER)); ok(J(g) === J([['R1,R9', 'R1,R9'], 'R1,R9']), 'the first one stands in For you and keeps its hour, and once the list is drawn too', g);
  const r = await late(M.load(KEEPER, anchored(read(KEEPER), 'const unread = notReadYet(session, live);', 'const unread = new Map();', 'closes-what-is-unread'), 'closes-what-is-unread')); ok(r[0][0] === 'R9' && r[0][1] === 'R9', 'RED CONTROL (whatever is not in the list is over): its item is closed while its agent still waits', r);
}

console.log('④ a ring that was cut behind it');
{
  const HELPERS = 'src/server/helper-asks.js';
  const cut = async (backend, { keeper, helper = false, rid = 'R1' } = {}) => {
    const w = world({ keeper }), s = w.back(backend, [1, 2, 3].map(SAYS[backend].word), helper ? null : { [rid]: Date.now() - 70e3 }), clocks = () => Object.keys((helper ? s._helperAskedAt : w.meta.get(s.sockName)) || {}).join(), K = helper || w.keeper; s._isStreaming = true;
    if (helper) { s._helperAskedAt = { [rid]: Date.now() - 70e3 }; helper.install({ userTodos: w.todos, sessionKeyFor: (x) => `${x.backend}:${x.claudeSessionId}`, activeSessions: w.act, log: { log() { }, warn() { } }, persistAskedAt() { } }); w.todos.add(`${s.backend}:${s.claudeSessionId}`, { text: 'x ' + rid, origin: 'agent', by: 'agent', kind: 'action', urgency: 'high', action: { type: 'helper-ask', requestId: rid, sessionId: s._webuiId } }); } else w.file(s, rid);
    await HR.drawUnopened(s, s._webuiId); K.sync(s); await sleep(5); const waits = [w.open(s), clocks()]; s._isStreaming = false; s._turnState = 'idle'; K.sync(s); await sleep(5); return [...waits, w.open(s), clocks()].join('|');
  };
  const r = {}; for (const b of Object.keys(SAYS)) r[b] = await cut(b, { rid: SAYS[b].rid }); r.helper = await cut('claude', { helper: require('../' + HELPERS) });
  ok(Object.keys(r).length === 5 && Object.entries(r).every(([b, x]) => { const id = (SAYS[b] || {}).rid || 'R1'; return x === `${id}|${id}||`; }), 'its asking is no more in the ring: its item and its hour stand while its turn does, and are gone with that turn; a helper\'s too', r);
  // what the wrapper's own file says: a helper at work behind a turn that is over, its list gone out of the ring too; a step that was left out in that turn and waits still; a question whose number the ring has in another thing
  const fileSays = async (kept, { keeper, over = require('../' + KEEPER), helper = false, rid = 'R1', backend = 'claude', runs = false, more = [] } = {}) => {
    const w = world({ keeper: keeper || over }), s = w.back(backend, [...[1, 2].map(SAYS[backend].word), ...more], helper ? null : { [rid]: Date.now() - 70e3 }), was = new Map([[rid, 1]]); s._isStreaming = runs; s._turnState = runs ? 'running' : 'idle'; s._nowKept = { helpers: null, asks: [], left: [], ...kept }; await HR.drawUnopened(s, s._webuiId); over.settledOf(s, was, new Map(), { helper }); const first = was.size; s._nowKept = { helpers: 0, asks: [], left: [] }; over.settledOf(s, was, new Map(), { helper }); return `${first}${was.size}`;
  };
  const NUM = { rid: '901', backend: 'codex', runs: true, more: [{ timestamp: AT(-60e3), type: 'response_item', payload: { type: 'function_call_output', call_id: 'c9', output: 'x', made_up: { id: 901 } } }] }, say = async (over) => [await fileSays({ helpers: 1 }, { helper: true, over }), await fileSays({ left: ['R1'] }, { backend: 'antigravity', over }), await fileSays({ asks: ['901'] }, { ...NUM, over })];
  const f1 = await say(), noList = await say(M.load(KEEPER, anchored(read(KEEPER), ' ?? kept.helpers, mayWait', ', mayWait', 'list-alone'), 'list-alone')), noFile = await say(M.load(KEEPER, anchored(read(KEEPER), '(!open.has(rid) && (', '((', 'ring-alone'), 'ring-alone'));
  ok(J(f1) === J(['10', '10', '10']) && J(noList) === J(['00', '10', '10']) && J(noFile) === J(['10', '00', '00']), 'what its wrapper\'s own file says stands open waits, its turn over or not; once it does not, it is over. RED CONTROLS (the list of helpers alone; the ring alone)', { f1, noList, noFile });
  const was = 'if (drawn) { settledOf(session, was, live); lookAgain(session, was, sync); }', red = { main: await cut('claude', { keeper: M.load(KEEPER, anchored(read(KEEPER), was, 'if (drawn) was.clear();', 'not-there-is-over'), 'not-there-is-over') }), helper: await cut('claude', { helper: M.load(HELPERS, anchored(read(HELPERS), 'OVER.settledOf(session, was, live, { helper: true });', 'was.clear();', 'helpers-not-there-is-over'), 'helpers-not-there-is-over') }) };
  ok(J(red) === J({ main: '|||', helper: '|||' }), 'RED CONTROL (what the list does not have is over): its item is closed while its program waits', red);
  require('../' + HELPERS).install({ log: { log() { }, warn() { } } });
}

console.log('③ whose program is gone');
{
  const w = world(), a = w.back('claude', [], null), b = w.back('claude', [], null), c = w.back('claude', [], null); for (const s of [a, b, c]) w.file(s, 'R-' + s._webuiId.slice(-2)); const roads = new Set([b._webuiId]); w.act.delete(a._webuiId); w.act.delete(b._webuiId);
  const closed = w.keeper.sweep((id) => !w.act.has(id) && !roads.has(id)); ok(closed === 1 && w.open(a) === '' && w.open(b) !== '' && w.open(c) !== '', 'it ended while no hub ran: its question is closed; one that may come back, and one that runs, keep theirs', { closed });
  const B = read('src/server/boot-restore.js'); ok(/askRuns\(session, id\); asksLook\(session, id\);/.test(B) && /main-asks'\)\.sweep\(\(id\) => !activeSessions\.has\(id\) && [^\n]*!roadOf\(id\)\)/.test(read('server.js')), 'a start looks at each chat that had one, and sweeps once every road back is known');
}
try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report('test-asks-over-a-start');
process.exit(process.exitCode || 0);
