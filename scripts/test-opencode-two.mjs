#!/usr/bin/env node
// OPENCODE 2's OWN CONVERSATIONS (主开发 r19496; src/opencode-two.js): where the program is of version 2 there is no service to ask, so it is asked by two commands of its own: `opencode acp` for the list and the fork, `opencode session export … --standalone` for one
// conversation. Nothing is left running, and nothing of the person's folders is started.
//   ① an export as the records of a chat, PURE, drawn by the REAL list of messages  ② the list  ③ one conversation  ④ the fork  ⑤ a program that does not answer  ⑥ the hub's own child  ⑦ the facts behind the page: the list, an opening, a fork, what is not offered  ⑧ the plugin, its card, the offer  ⑨ a machine over ssh
// A stand-in program of this suite's own that speaks as the measured one did (2.7.0, r19497); no real `opencode`, no network. A red copy a rule.
// Run: node scripts/test-opencode-two.mjs
import { anchored, scratch } from './scratch.mjs';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), M = mutantCopies('oc-two', REPO);
const TWO = 'src/opencode-two.js', T = require('../' + TWO), S = require('../src/opencode-serve.js'), redOf = (rel, tag, from, to) => M.load(rel, anchored(read(rel), from, to, tag), tag);
const ROOT = scratch('oc-two'); fs.mkdirSync(ROOT, { recursive: true });
const J = JSON.stringify, same = (a, b) => J(a) === J(b), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (is, ms = 8000) => { for (const by = Date.now() + ms; Date.now() < by;) { const v = await is(); if (v) return v; await sleep(15); } return null; };
const cut = (text, from, to) => { const a = text.indexOf(from), b = text.indexOf(to, a + 1); if (a < 0 || b < 0) throw new Error('not found: ' + from.slice(0, 40)); return text.slice(a, b); };
const T0 = Date.UTC(2026, 11, 29, 6), at = (s) => T0 + s * 1000;

// one conversation as version 2 exports it
const TALK = { info: { id: 'ses_1', projectID: 'p', title: 'Harbour', agent: 'build', model: { providerID: 'made', id: 'one' }, cost: 0, tokens: {}, time: { created: at(0), updated: at(90) }, location: { directory: '/work/alpha' } }, messages: [
  { type: 'user', id: 'msg_1', time: { created: at(1) }, text: 'Look at the harbour', files: [{ data: 'AAAA', mime: 'image/png', source: { type: 'inline' }, name: 'map.png' }] },
  { type: 'synthetic', id: 'msg_1s', time: { created: at(1) }, text: 'told to the model alone' }, { type: 'system', id: 'msg_1t', time: { created: at(1) }, text: 'told to the model alone' },
  { type: 'assistant', id: 'msg_2', time: { created: at(2), completed: at(9) }, agent: 'build', model: { providerID: 'made', id: 'one' }, content: [
    { type: 'reasoning', text: 'Think first' }, { type: 'text', text: 'I look.' },
    { type: 'tool', id: 'call_1', name: 'shell', time: { created: at(3), ran: at(3), completed: at(4) }, state: { status: 'completed', input: { command: 'ls -la' }, content: [{ type: 'text', text: 'two ships' }, { type: 'file', uri: 'data:image/png;base64,AAAA', mime: 'image/png' }] } },
    { type: 'tool', id: 'call_2', name: 'edit', time: { created: at(5), completed: at(6) }, state: { status: 'completed', input: { path: '/work/alpha/a.txt', oldString: 'x', newString: 'y' }, content: 'done' } },
    { type: 'tool', id: 'call_3', name: 'read', time: { created: at(7), completed: at(8) }, state: { status: 'error', input: { path: '/nowhere' }, error: { type: 'x', message: 'no such file' } } }] },
  { type: 'idle', id: 'msg_3', time: { created: at(10) }, outcome: 'succeeded' },
  { type: 'model-switched', id: 'msg_4', time: { created: at(11) }, model: { providerID: 'made', id: 'two' } },
  { type: 'shell', id: 'msg_5', shellID: 's', command: 'false', status: 'exited', exit: 1, output: { output: 'no', cursor: 2, size: 2, truncated: false }, time: { created: at(12), completed: at(13) } },
  { type: 'compaction', id: 'msg_6', status: 'completed', reason: 'auto', summary: 'long', time: { created: at(14) } },
  { type: 'user', id: 'msg_7', time: { created: at(15) }, text: 'And now?' },
  { type: 'assistant', id: 'msg_8', time: { created: at(16) }, agent: 'plan', model: { providerID: 'made', id: 'two' }, content: [{ type: 'text', text: 'Half a' }] },
  { type: 'idle', id: 'msg_9', time: { created: at(17) }, outcome: 'interrupted' },
] };

console.log('① an export as a chat');
{
  const recs = T.exportToAcpRecords(TALK), kinds = recs.map((r) => (r.kind === 'update' ? r.update.sessionUpdate : r.kind)), of = (k) => recs.filter((r) => r.kind === k), up = (k) => recs.filter((r) => r.kind === 'update' && r.update.sessionUpdate === k).map((r) => r.update);
  ok(same(kinds, ['session', 'user', 'agent_thought_chunk', 'agent_message_chunk', 'tool_call', 'tool_call_update', 'tool_call', 'tool_call_update', 'tool_call', 'tool_call_update', 'prompt_end', 'config', 'tool_call', 'tool_call_update', 'notice', 'user', 'config', 'agent_message_chunk', 'prompt_end']), 'each thing the person and the agent did is one record, in order; what the program tells its model by itself is not among them', kinds);
  ok(of('session')[0].model === 'made/one' && of('session')[0].cwd === '/work/alpha' && of('session')[0].mode === 'build' && same(of('config').map((r) => [r.model, r.mode]), [['made/two', 'build'], ['made/two', 'plan']]) && same(of('prompt_end').map((r) => r.stopReason), ['end_turn', 'cancelled']) && recs.every((r) => /^2026-12-29T06:/.test(r.ts)), 'its folder, its model and mode with each change, how each turn ended, and when', { config: of('config'), ends: of('prompt_end') });
  const [ls, edit, look, own] = up('tool_call'), [lsEnd, editEnd, lookEnd, ownEnd] = up('tool_call_update');
  ok(ls.kind === 'execute' && ls.title === 'ls -la' && same(lsEnd.content.map((c) => c.content.type), ['text', 'image']) && edit.kind === 'edit' && same(edit.locations, [{ path: '/work/alpha/a.txt' }]) && same(editEnd.content.at(-1), { type: 'diff', path: '/work/alpha/a.txt', oldText: 'x', newText: 'y' }) && look.kind === 'read' && lookEnd.status === 'failed' && lookEnd.content.at(-1).content.text === 'no such file' && own.title === 'false' && ownEnd.status === 'failed', 'a command, a change of a file, one that failed and one that the person ran: each with its kind, its file and what came of it', { ls, edit, look, own });
  const { AcpMessageManager } = require('../src/acp-message-manager.js'), mm = new AcpMessageManager('view'); mm.convertHistory(recs); const cards = mm.messages.map((m) => [m.role, m.toolName || (m.content?.[0]?.text || '').slice(0, 40)]);
  ok(mm.messages.filter((m) => m.role === 'user').length === 2 && mm.messages.filter((m) => m.role === 'tool').length === 4 && mm.messages.some((m) => m.role === 'assistant' && /I look\./.test(J(m.content))) && !/told to the model alone/.test(J(mm.messages)) && /map\.png/.test(J(mm.messages)), 'the list of messages that draws a chat draws it', cards);
  const open = T.exportToAcpRecords({ info: { id: 's' }, messages: [{ type: 'user', id: 'a', text: 'x', time: { created: at(1) } }, { type: 'assistant', id: 'b', time: { created: at(2) }, content: [{ type: 'text', text: 'on' }] }] }), done = T.exportToAcpRecords({ info: { id: 's' }, messages: [{ type: 'assistant', id: 'b', time: { created: at(2), completed: at(3) }, content: [] }] }), bad = T.exportToAcpRecords({ info: { id: 's' }, messages: [{ type: 'assistant', id: 'b', time: { created: at(2) }, error: { type: 'provider', message: 'no credit' }, content: [] }] });
  const none = T.exportToAcpRecords({ info: { id: 's' }, messages: [{ type: 'user', id: 'a', text: 'x', time: { created: at(1) } }, { type: 'idle', id: 'c', time: { created: at(2) }, outcome: 'failed', error: { type: 'provider', message: 'no login' } }] }), its = T.exportToAcpRecords({ info: { id: 's' }, messages: [{ type: 'assistant', id: 'b', time: { created: at(2) }, error: { type: 'provider', message: 'too long' }, content: [] }, { type: 'idle', id: 'c', time: { created: at(3) }, outcome: 'failed' }] });
  ok(none.at(-1).stopReason === 'error' && none.at(-1).error.message === 'no login' && none.at(-1).promptId === 'a' && its.filter((r) => r.kind === 'prompt_end').length === 1 && its.at(-1).error.message === 'too long', 'a turn that failed before a word of an answer says why, and so does one whose reason stands with its answer', { none: none.at(-1), its: its.at(-1) });
  ok(!open.some((r) => r.kind === 'prompt_end') && done.at(-1).stopReason === 'end_turn' && bad.at(-1).stopReason === 'error' && bad.at(-1).error.message === 'no credit' && T.exportToAcpRecords({}).length === 1 && T.exportToAcpRecords(null).length === 1, 'a turn with no word of its end is as its last answer says: over, failed, or still open; an empty export is an empty chat', { open: open.map((r) => r.kind) });
}

// the program: `calls` gets a line a start; it speaks as measured: a cursor with its last page too, helpers' conversations marked, an id refused by name, gone at once when its stdin closes. MUTE: it reads and says nothing; ROWS: how many conversations
const put = (file, version) => { fs.writeFileSync(file, `#!/usr/bin/env node
const fs = require('fs'), E = process.env, D = E.OC_DIR, args = process.argv.slice(2), TALK = JSON.parse(fs.readFileSync(D + '/talk.json', 'utf8')), n = Number(E.ROWS || 3), put = (o) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...o }) + '\\n');
if (args[0] === '--version') { console.log(${J(version)}); process.exit(0); }
fs.appendFileSync(D + '/calls', JSON.stringify({ args, pid: process.pid }) + '\\n');
if (args[0] === 'serve') { console.error('Invalid value for flag --log-level'); process.exit(1); }
if (args[0] === 'session') { if (E.MUTE) { setInterval(() => { }, 1000); } else if (args[1] === 'export' && args[2] === 'ses_1') { console.error('a word of its own'); process.stdout.write(E.HTML ? '<html>' : JSON.stringify(TALK, null, 2) + '\\n'); } else { console.error('Session not found: ' + args[2]); process.exitCode = 1; } }
if (args[0] === 'acp') { const all = Array.from({ length: n }, (_, i) => ({ sessionId: i ? 'ses_' + (i + 1) : 'ses_1', cwd: '/work/' + (i % 2 ? 'beta' : 'alpha'), title: i ? 'Talk ' + (i + 1) : 'Harbour', updatedAt: new Date(${T0} - i * 60000).toISOString(), ...(i === 2 ? { _meta: { 'opencode/child-session': { id: 'ses_3', parentID: 'ses_1' } } } : {}) }));
  let b = ''; process.stdin.on('end', () => process.exit(0)); process.stdin.on('data', (x) => { b += x; for (let i; (i = b.indexOf('\\n')) >= 0;) { const m = JSON.parse(b.slice(0, i)); b = b.slice(i + 1); if (E.MUTE) continue; fs.appendFileSync(D + '/said', JSON.stringify({ method: m.method, id: m.id, params: m.params, error: m.error }) + '\\n');
    if (m.method === 'initialize') { put({ id: 77, method: 'session/request_permission', params: {} }); process.stdout.write('no line of the protocol\\n'); setTimeout(() => put({ id: m.id, result: { protocolVersion: 1, agentCapabilities: { sessionCapabilities: { list: {}, fork: {} } } } }), 20); }
    else if (m.method === 'session/list') { const from = Number((m.params || {}).cursor || 0), page = all.slice(from, from + 2); put({ id: m.id, result: { sessions: page, nextCursor: String(from + (page.length || 1)) } }); }
    else if (m.method === 'session/fork') { if (m.params.cwd !== '/work/alpha') put({ id: m.id, error: { code: -32603, message: 'Internal service failure', data: { errorName: 'LocationNotFoundError' } } }); else put({ id: m.id, result: { sessionId: 'ses_copy' } }); }
    else if (m.method) put({ id: m.id, error: { code: -32601, message: 'unknown' } }); } }); }
`, { mode: 0o755 }); };
let nth = 0;
const place = (version = 'opencode v2.7.0', more = {}) => {
  const d = path.join(ROOT, `w${++nth}`), file = path.join(d, 'opencode'), lines = (f) => { try { return fs.readFileSync(path.join(d, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } }; fs.mkdirSync(path.join(d, 'data'), { recursive: true }); put(file, version); fs.writeFileSync(path.join(d, 'talk.json'), J(TALK));
  return { d, file, env: { PATH: process.env.PATH, HOME: d, OC_DIR: d, ...more }, calls: () => lines('calls'), said: () => lines('said') };
};
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } }, no = (p) => p.then((v) => ({ v }), (e) => ({ message: e.message, code: e.code, i18n: e.i18n }));
const over = (w) => until(() => w.calls().every((c) => !alive(c.pid)), 5000);

console.log('② the list, ③ one conversation, ④ the fork');
{
  const w = place(), R = T.reader({ command: () => w.file, env: () => w.env, cwd: () => w.d }), rows = await R.list(), gone = await over(w);
  ok(same(rows.map((r) => [r.id, r.title, r.directory, r.parentID]), [['ses_1', 'Harbour', '/work/alpha', null], ['ses_2', 'Talk 2', '/work/beta', null], ['ses_3', 'Talk 3', '/work/alpha', 'ses_1']]) && rows[0].updated === T0, 'the list holds the conversations of every folder over all its pages, a helper\'s with the one it belongs to', rows);
  ok(gone && same(w.calls().map((c) => c.args), [['acp']]) && w.said().filter((s) => s.method === 'session/list').length === 3 && w.said().some((s) => s.id === 77 && s.error && s.error.code === -32601), 'one start of the program, which is gone behind it; the walk ends at a page with nothing new, though that names a next one; what the program asks of us is refused', { calls: w.calls().length, said: w.said().map((s) => s.method) });
  const one = await R.read('ses_1'), miss = await no(R.read('ses_9')), args = w.calls().filter((c) => c.args[0] === 'session').map((c) => c.args);
  ok(one.session.title === 'Harbour' && one.session.model === 'made/one' && one.session.directory === '/work/alpha' && one.records.length === 19 && same(args[0], ['session', 'export', 'ses_1', '--standalone']) && miss.message === 'Session not found: ses_9' && miss.code === 'refused', 'one conversation, by an export that begins no shared service; one that is not there is refused in the program\'s own words', { one: one.records.length, miss, args });
  const html = place(undefined, { HTML: '1' }), odd = await no(T.reader({ command: html.file, env: html.env, cwd: html.d }).read('ses_1')), long = await no(T.reader({ command: w.file, env: w.env, cwd: w.d, bounds: { max: 500 } }).read('ses_1'));
  ok(odd.code === 'shape' && long.code === 'too-long', 'an answer that is no conversation, and one past the bound, are refused by name', { odd, long });
  const part = await T.reader({ command: w.file, env: w.env, cwd: w.d, bounds: { shown: 1500 } }).read('ses_1'), note = part.records[1]; ok(part.records[0].kind === 'session' && note.kind === 'notice' && /its older part is left out \(\d+ of 18 steps\)/.test(note.text) && part.records.length < 19 && same(part.records.at(-1), one.records.at(-1)), 'one too long to be shown whole keeps its newest part, and says at its head what is left out', { n: part.records.length, note: note.text });
  const copy = await R.fork('ses_1', '/work/alpha'), away = await no(R.fork('ses_1', '/work/gone')); ok(same(copy, { id: 'ses_copy' }) && away.message === 'the folder of this conversation is not there any more: /work/gone' && same(w.said().find((s) => s.method === 'session/fork').params, { sessionId: 'ses_1', cwd: '/work/alpha', mcpServers: [] }), 'the fork answers with the copy\'s id; a folder that is gone is refused by its name', { copy, away });
}

console.log('⑤ a program that does not answer, ⑥ the hub\'s own child');
{
  const w = place(undefined, { MUTE: '1' }), R = T.reader({ command: w.file, env: w.env, cwd: w.d, bounds: { list: 400, read: 400 } }), [l, r] = await Promise.all([no(R.list()), no(R.read('ses_1'))]), gone = await over(w), none = await no(T.reader({ command: path.join(w.d, 'nothing'), env: w.env, cwd: w.d }).list());
  ok(l.code === 'timeout' && r.code === 'timeout' && gone && none.code === 'spawn', 'it is asked for so long and no longer, and ended by its own handle; one that is not there is said', { l, r, none });
  const h = place(), CHILD = path.join(REPO, 'src/server/opencode-two-child.js'), B = T.readerBy(([what, ...a]) => new Promise((yes, fail) => execFile(process.execPath, [CHILD, h.file, h.d, what, ...a], { env: h.env, maxBuffer: 1 << 26 }, (e, out) => (e ? fail(e) : yes(out))))), rows = await B.list(), one = await B.read('ses_1'), copy = await B.fork('ses_1', '/work/alpha'), miss = await no(B.read('ses_9'));
  ok(rows.length === 3 && one.records.length === 19 && copy.id === 'ses_copy' && miss.message === 'Session not found: ses_9' && miss.code === 'refused' && (await no(T.readerBy(async () => 'nothing').list())).code === 'no-answer', 'asked through the hub\'s own child it answers the same, its refusals too; no answer is said as one', { rows: rows.length, miss });
}

console.log('⑦ the facts behind the page');
const quiet = { log() { }, warn() { }, error() { } }, execImpl = (cmd, args, o, cb) => { try { fs.mkdirSync(path.join(o.cwd, '.git'), { recursive: true }); fs.writeFileSync(path.join(o.cwd, '.git', 'HEAD'), 'ref: refs/heads/main\n'); cb(null, '', ''); } catch (e) { cb(e); } };
const NOT = 'This is OpenCode 2.7.0. Rolling a conversation back, the questions and terminals of its service, and its permission rules are not to be had from it here.';
const hubOf = (w, { mod = S, on = { is: true }, clock = { ms: 1e6 }, two = null } = {}) => { const told = [], R = two || T.reader({ command: w.file, env: w.env, cwd: w.d }), asked = { list: 0 }, wrap = { ...R, list: () => { asked.list++; return R.list(); } };
  const loc = mod.createServeLocator({ dataDir: path.join(w.d, 'data'), command: w.file, env: () => w.env, autostart: () => on.is, versionOf: (cmd) => mod.versionLineThere(cmd, w.env), execImpl, guardSampleMs: 0, backoffBaseMs: 10, maxCrashes: 2, bootTimeoutMs: 4000, two: wrap, log: quiet }), F = mod.createFacts(loc, { log: quiet, two: wrap, now: () => clock.ms, onChange: (x) => told.push(x.reason) }); return { loc, F, told, asked, on, clock }; };
{
  const w = place(), h = hubOf(w), first = await h.F.discover({ budgetMs: 3000 }), serves = () => w.calls().filter((c) => c.args[0] === 'serve').length;
  ok(same(first.map((x) => [x.backendSessionId, x.name, x.cwd, x.status, x.agentKind]), [['ses_1', 'Harbour', '/work/alpha', 'stopped', 'primary'], ['ses_2', 'Talk 2', '/work/beta', 'stopped', 'primary'], ['ses_3', 'Talk 3', '/work/alpha', 'stopped', 'subagent']]) && serves() === 0 && h.loc.state().crashes === 0 && h.F.state().reads === '2.7.0', 'the list of the page has them, and no service was started for it', { first: first.length, serves: serves() });
  await h.F.discover({}); await h.F.discover({}); const near = h.asked.list; h.clock.ms += 31000; const told0 = h.told.length; w.env.ROWS = '4'; const kept = await h.F.discover({}), quick = kept.length; await until(() => h.told.length > told0); const then = await h.F.discover({});
  ok(near === 1 && quick === 3 && h.asked.list === 2 && then.length === 4 && h.told.length === told0 + 1, 'the program is started for it once in half a minute at the most; whoever asks meanwhile has the list of before at once, and the pages are told when it became another one', { near, quick, then: then.length, told: h.told });
  h.clock.ms += 31000; await h.F.discover({}); await until(() => h.asked.list === 3); await sleep(300); ok(h.told.length === told0 + 1, '…and not where nothing changed', h.told);
  const one = await h.F.readConversation('ses_1'), miss = await no(h.F.readConversation('ses_9')), model = await h.F.sessionModel('ses_1'), fork = await h.F.forkSession('ses_1', { cwd: '/somewhere/else' });
  ok(one.records.length === 19 && /^OpenCode conversation ses_9 could not be read: Session not found/.test(miss.message) && model === 'made/one' && fork.id === 'ses_copy', 'an opening, the model of a Resume and a fork are asked of the program, the fork in the conversation\'s own folder', { miss, model, fork });
  h.clock.ms += 31000; const before = w.calls().length, pair = await Promise.all([h.F.readConversation('ses_1'), h.F.readConversation('ses_1'), h.F.sessionModel('ses_1')]); ok(w.calls().length === before + 1 && pair[0] === pair[1] && pair[2] === 'made/one', 'two who ask for one conversation at once start one program', w.calls().length - before);
  const lost = await no(h.F.sessionModel('ses_9')); ok(/ses_9 could not be read/.test(lost.message), 'a model that could not be had is said to whoever resumes, not taken for none', lost);
  const acts = await Promise.all([h.F.revertTo('ses_1', { messageID: 'm' }), h.F.unrevert('ses_1', {}), h.F.readConfig({}), h.F.forkSession('ses_1', { messageID: 'm' })].map(no)); ok(acts.every((x) => x.message === NOT && x.code === 'unavailable' && x.i18n && x.i18n.key === S.TWO_NOT_WORDS), 'what that program does not offer is refused by name, in the page\'s language', acts[0]);
  h.on.is = false; h.clock.ms += 31000; const calls = w.calls().length; await h.F.discover({}); const off = await no(h.F.readConversation('ses_2')); ok(w.calls().length === calls && /service is off/.test(off.message) && h.F.state().reads === null, 'switched off, nothing of it is started, and an opening says how to turn it on', { off, calls });
}
{
  // a program that gets no answer: the page has its answer in time, and the list comes behind it
  const w = place(), slow = { list: () => new Promise((r) => setTimeout(() => r([{ id: 'ses_1', title: 'Late', directory: '/w', updated: 1, parentID: null }]), 700)), read: async () => { throw new Error('x'); }, fork: async () => null }, h = hubOf(w, { two: slow }), a = await h.F.discover({ budgetMs: 100 }), early = h.told.length === 0; await until(() => h.told.length); const b = await h.F.discover({});
  ok(a.length === 0 && early && b.length === 1, 'a slow program holds no page: the list comes behind the answer', { a: a.length, b: b.length });
}
{
  // a chat of ours writes behind the list, and ends before the next one: that is nobody else's doing. One that moves later is
  const row = (updated) => [{ id: 'ses_1', title: 'Harbour', directory: '/w', updated, parentID: null }], run = async (mod) => { let at_ = 1; const w = place(), h = hubOf(w, { mod, two: { list: async () => row(at_), read: async () => null, fork: async () => null } }), next = async () => { h.clock.ms += 31000; const n = h.told.length; await h.F.discover({}); await until(() => h.told.length > n); return (await h.F.discover({}))[0].status; };
    const mine = { activeSessions: new Map([['sess-1', { backend: 'opencode', backendSessionId: 'ses_1' }]]) }; await h.F.discover({ budgetMs: 3000, ...mine }); const live = (await h.F.discover(mine))[0].status; at_ = 5; const ended = await next(); at_ = 9; const other = await next(); return [live, ended, other]; };
  const a = await run(S), b = await run(redOf('src/opencode-serve.js', 'ours', ' && !(twoNow() && live.heldAt.has(s.id))', '')); ok(same(a, ['live', 'stopped', 'external']) && b[1] === 'external', 'a chat that has just ended here is not said to run elsewhere; one that moves by itself later is. RED: it is, for a minute and a half', { a, b });
}
{
  // THE HUB's WIRING, as src/server/cli-env.js has it, over the REAL starter: where that program keeps its things is told by names that the starter alone does not hand on
  const CS = require('../src/server/child-starter.js'), S0 = CS.createChildStarter({ log: quiet }), CE = read('src/server/cli-env.js'), expr = cut(CE, 'two: ((folder) => ', '\n  log: console,').replace(/^two: /, '').replace(/,$/, ''), w = place(), store = path.join(w.d, 'elsewhere'); let made = 0; const ran = []; fs.mkdirSync(store); fs.renameSync(path.join(w.d, 'talk.json'), path.join(store, 'talk.json'));
  fs.writeFileSync(w.file, fs.readFileSync(w.file, 'utf8').replace("D = E.OC_DIR,", "D = E.XDG_DATA_HOME || '/nowhere',")); const agent = { ...w.env, XDG_DATA_HOME: store, OPENCODE_CONFIG: 'x', SOMETHING_ELSE: 'y' };
  const wired = new Function('require', 'opencodeServeModule', 'path', 'rootDir', 'ACP_COMMANDS', 'cliCmds', '__dirname', `return ${expr};`)((x) => (x === '../ws-handler' ? { agentEnv: () => agent } : x === './child-starter.js' ? { ...CS, childStarter: () => ({ run: (c, a, o) => { ran.push(o); return S0.run(c, a, o); } }) } : require(path.join(REPO, 'src/server', x))), { ensureServeCwd: async () => { made++; return { dir: w.d }; } }, path, w.d, { opencode: w.file }, { spawnPath: () => process.env.PATH }, path.join(REPO, 'src/server'));
  const rows = await wired.list(), one = await wired.read('ses_1'), miss = await no(wired.read('ses_9')); S0.closePipe(); ok(rows.length === 3 && one.records.length === 19 && miss.message === 'Session not found: ses_9' && made === 1 && ran.length === 3 && ran.every((o) => !('session' in o) && !('cwd' in o)), 'the hub\'s own road through its starter reads the store that a chat of its writes, in a folder that is made once and is no part of the start: the starter stands for nobody\'s storage', { rows: rows.length, one: one.records.length, miss, made });
  ok(/two: require\('\.\/\.\.\/opencode-two\.js'\)\.reader\(\{ command: \(\) => process\.env\.OPENCODE_CMD \|\| 'opencode', env: \(\) => process\.env, cwd:/.test(read('src/agentd/agentd.js')), 'a paired machine\'s agent has the same reader, asked in its own process');
}

console.log('⑧ the plugin, its card, the offer');
{
  const P = require('../src/plugins/opencode-serve.js'), w = place(), h = hubOf(w), rec = { enabled: true, desiredUp: true }, v = P.create({ opts: { opencodeServe: { facts: () => h.F, serveEnvOverride: () => null } }, peek: () => rec, rec: () => rec, save() { }, notify() { } }); const early = v.status(), on = await v.statusAsync(); rec.enabled = h.on.is = false; const off = await v.statusAsync();
  ok(!early.running && early.starting && on.running && on.reads === '2.7.0' && !on.starting && on.reason === null && !off.running && off.reads === null && off.ownReader === '2.7.0' && !off.starting, 'switched on it is at work once it has its list, and names the version it asks; switched off, the offer knows which program it speaks of', { on, off });
  const w9 = place(undefined), h9 = hubOf(w9, { two: { list: async () => { throw new Error('opencode did not answer within 20 s'); }, read: async () => null, fork: async () => null } }), v9 = P.create({ opts: { opencodeServe: { facts: () => h9.F, serveEnvOverride: () => null } }, peek: () => ({ enabled: true, desiredUp: true }), rec: () => ({}), save() { }, notify() { } }), sick = await v9.statusAsync();
  ok(!sick.running && !sick.starting && sick.reads === '2.7.0' && sick.reason === 'opencode did not answer within 20 s', 'a program that hands no list is not said to be at work: the status has the reason', sick);
  const UI = read('src/lib/plugins-ui.js'), t = (k, p = {}) => k.replace(/\{(\w+)\}/g, (m, x) => (x in p ? String(p[x]) : m)), doc = { createElement: () => ({ append() { }, setAttribute() { } }) }, body = cut(UI, "          chip = !p.installed ? t('the opencode CLI is not installed')", '\n        } else {\n          // relay (frp)');
  const card = (p) => new Function('t', 'p', 'running', 'document', 'serveRecordWords', 'act', 'api', 'UI_ICONS', `let chip, tone, chipTitle, fact, swDisabled, onSwitch;\n${body}\nreturn { chip, tone, fact: fact && fact.textContent, held: swDisabled };`)(t, p, !!p.running, doc, () => '', () => { }, () => { }, {}), base = { installed: true, enabled: true, envForced: null };
  ok(same(card({ ...base, running: true, reads: '2.7.0' }), { chip: 'asks OpenCode 2.7.0 itself', tone: 'ok', fact: 'VibeSpace asks OpenCode 2.7.0 itself for its stopped conversations. Nothing runs in the background.', held: false }) && card({ ...base, enabled: false }).chip === 'turned off' && same(card({ ...base, reads: '2.7.0', reason: 'too slow' }), { chip: 'OpenCode 2.7.0 did not answer', tone: 'err', fact: 'too slow', held: false }) && card({ ...base, reads: '2.7.0', starting: true }).chip === 'starting…' && card({ ...base, running: true, port: 5 }).chip === 'running on 127.0.0.1:5', 'its card says what it does there; for a service of version 1 it says what it said', card({ ...base, running: true, reads: '2.7.0' }));
  const dialog = async (st) => { let shell = null; const nodes = () => ({ append() { }, focus() { }, textContent: '', onclick: null }); const f = new Function('t', 'escHtml', 'createModalShell', 'document', `return { ${cut(UI, '_harnessServiceDialog(meta, st) {', '\n  },\n  });')}\n  } }`)(t, (x) => x, (o) => { shell = { title: o.title, html: '' }; return { body: { set innerHTML(x) { shell.html = x; }, querySelector: nodes }, close() { } }; }, { createElement: nodes }); void f._harnessServiceDialog({ label: 'OpenCode', id: 'opencode' }, st); return shell; };
  const d2 = await dialog({ ownReader: '2.7.0' }), d1 = await dialog({ ownReader: null }); ok(d2.title === 'List and open stopped OpenCode conversations?' && /Nothing runs in the background/.test(d2.html) && !/Runs a service/.test(d2.html) && d1.title === 'Turn on the OpenCode background service?' && /Runs a service/.test(d1.html) && !/Nothing runs in the background/.test(d1.html), 'the offer speaks of the program that is there', { d2: d2.title, d1: d1.title });
  const dict = async (l) => (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default, both = [await dict('zh'), await dict('ja')]; ok(both.every((x) => x[S.TWO_NOT_WORDS] && x[S.TWO_NOT_WORDS].includes('{version}')), 'the refusal stands in the two other languages');
}

console.log('⑨ a machine over ssh');
{
  const OP = 'data/bin/vibespace-opencode-op', op = read(OP), run = (w, text, o) => new Promise((done) => { const file = path.join(w.d, 'op.cjs'); fs.writeFileSync(file, text); const c = execFile(process.execPath, [file], { env: { ...w.env, OPENCODE_CMD: w.file }, maxBuffer: 1 << 26 }, (e, out, err) => { try { done(JSON.parse(String(out).trim().split('\n').pop())); } catch { done({ e: String(e), err: String(err).slice(0, 300) }); } }); c.stdin.end(J(o)); });
  ok(op.includes(`const TWO_NOT_WORDS = '${S.TWO_NOT_WORDS}';`) && op.includes(cut(read('src/opencode-serve.js'), 'const otherVersion = (line) =>', '\n')), 'the helper has the module\'s own rule and sentence');
  const w = place(), one = await run(w, op, { op: 'read', params: { id: 'ses_1' } }), miss = await run(w, op, { op: 'read', params: { id: 'ses_9' } }), back = await run(w, op, { op: 'revert', params: { id: 'ses_1', messageID: 'm' } }), calls = w.calls().map((c) => c.args.join(' '));
  ok(one.ok && one.result.records === null && one.result.exported.info.id === 'ses_1' && miss.error === 'Session not found: ses_9' && back.error === NOT && same(calls, ['session export ses_1 --standalone', 'session export ses_9 --standalone']), 'over ssh one conversation is had by the same command, a missing one is refused in its words, a roll-back by name; no service is started', { one: one.ok, miss, back, calls });
  const A = require('../src/server/opencode-access.js').create({ hosts: { opencodeOp: async () => one.result }, facts: {} }), drawn = await A.readConversation('host-1', 'ses_1'); ok(drawn.session.title === 'Harbour' && drawn.records.length === 19, 'the hub makes a chat of it, as of its own', { n: drawn.records.length });
  const shared = await run(w, anchored(op, "String(id), '--standalone']", 'String(id)]', 'op-shared'), { op: 'read', params: { id: 'ses_1' } }); ok(shared.ok && w.calls().at(-1).args.join(' ') === 'session export ses_1', 'RED (asked plainly): that machine\'s shared service would be begun', w.calls().at(-1).args);
}

console.log('⑩ red copies');
{
  const w = place(), shared = redOf(TWO, 'shared', "String(id), '--standalone']", 'String(id)]'); await shared.reader({ command: w.file, env: w.env, cwd: w.d }).read('ses_1'); const last = w.calls().at(-1).args; ok(!last.includes('--standalone'), 'RED (its export asked plainly): the account\'s shared service would be begun behind the person\'s back', last);
  const w2 = place(undefined, { ROWS: '5' }), first = redOf(TWO, 'first-page', '    cursor = r.nextCursor;\n', '    break;\n'), few = await first.reader({ command: w2.file, env: w2.env, cwd: w2.d }).list(); ok(few.length === 2, 'RED (the first page alone): two of five', few.length);
  const w4 = place(), endless = redOf(TWO, 'endless', 'if (!fresh || !str(r.nextCursor)', 'if (!str(r.nextCursor)'); await endless.reader({ command: w4.file, env: w4.env, cwd: w4.d }).list(); const asks = w4.said().filter((x) => x.method === 'session/list').length; ok(asks === 200, 'RED (the walk does not look whether a page brought something): asked on and on, to its bound', asks);
  const w3 = place(), hold = redOf('src/opencode-serve.js', 'held', 'if (!byTwo || !cache.list) await (two ?', 'if (true) await (two ?'), h = hubOf(w3, { mod: hold, two: { list: (() => { let n = 0; return () => new Promise((r) => setTimeout(() => r([{ id: 'ses_1', title: `T${++n}`, directory: '/w', updated: 1, parentID: null }]), n ? 400 : 0)); })(), read: async () => null, fork: async () => null } }); await h.F.discover({ budgetMs: 3000 }); h.clock.ms += 31000; const got = await h.F.discover({ budgetMs: 3000 }); ok(got[0].name === 'T2', 'RED (the page waits for each start of the program)', got[0].name);
}

fs.rmSync(ROOT, { recursive: true, force: true });
report();
