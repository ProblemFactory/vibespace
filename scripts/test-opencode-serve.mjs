#!/usr/bin/env node
// S9 (B-03f2) — OpenCode serve-mode STORE facts (docs/design-harness-plugins.md
// §2.4): src/opencode-serve.js against scripts/dev/mock-opencode-serve.mjs (a
// node http mock of the 1.18.29 API subset we use) —
//   ① the client (list/get/messages/first-message/fork; 404 + timeout + refused → OpencodeServeError)
//   ② messagesToAcpRecords: the documented part→record mapping, rendered by the REAL AcpMessageManager
//   ③ facts.discover: entry shape, live marking, first-user-message names, 10s cache, negative cache,
//      a HUNG serve resolves within 2s with the last good list; readConversation/forkSession are LOUD
//   ④ the locator/keeper: record reuse (no spawn), spawn + boot wait + record + OpenAPI caps probe,
//      client() never waits past its budget, crash loop → parked, stop() kills + clears the record, no CLI
//   ⑤ the serve-backed reader + the harness descriptor store contract (installed singleton, journal for live)
//   ⑥ capsOf('opencode').fork flips ONLY through setVerifiedCap (the OpenAPI evidence)
//   ⑦ wiring pins (cli-env install + broadcast, server.js hook, createReader dispatch, transcript-service
//      prepare, ws-create fork-before-spawn, app.js caps merge + live update, arch/ci/docs registration)
// Run: node scripts/test-opencode-serve.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { heldEnds, armEnds } from './lib/held-ends.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const MOCK = path.join(REPO, 'scripts/dev/mock-opencode-serve.mjs');
const { startMockServe, createMockState } = await import(MOCK);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 500) : '')); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
// lane claude-md-diet (B-23e7): the per-file / per-incident index lines moved out of CLAUDE.md into the kb INDEX heads
const indexHead = (f) => ((t) => (t.split(/^## INDEX\b.*$/m)[1] || '').split(/^## /m)[0])(read(f));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const serve = require(path.join(REPO, 'src/opencode-serve.js'));
const { AcpMessageManager } = require(path.join(REPO, 'src/acp-message-manager.js'));
const { capsOf, BACKEND_CAPS, setVerifiedCap } = require(path.join(REPO, 'src/backend-caps.js'));
const children = new Set();   // the HANDLES of what this suite spawned (B-a2fc): never a number kept past its exit
const { endOwn, endRest } = heldEnds((n, e) => ok(n, false, e));
armEnds(() => { for (const c of children) endOwn(c, 'a stand-in serve'); });
const pidAlive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

console.log('— ① client over the mock serve');
{
  const mock = await startMockServe();
  const c = new serve.OpencodeServeClient(mock.url);
  ok('health() reads /global/health', (await c.health()).healthy === true);
  const all = await c.listAllSessions();
  ok('listAllSessions rung 1 = the DIRECTORY-LESS listing (verified 1.18.29: store-wide, boots no instance), rung 2 = scope=project for REAL worktrees only', all.length === 4 && gateOf(mock.state.requests.includes('GET /session?limit=500')) && gateOf(mock.state.requests.some((r) => r.startsWith('GET /project'))) && verdictOf(mock.state.requests.includes('GET /session?limit=500&directory=%2Fwork%2Falpha&scope=project')), mock.state.requests);
  ok('…and NEVER bootstraps "/" or the vcs-less catch-all project (2.369.42: directory=/ every 10s against a serve whose only project WAS "/")', !mock.state.requests.some((r) => r.includes('directory=%2F&scope=project')) && verdictOf(c.skippedWorktrees.includes('/')), { skipped: c.skippedWorktrees, reqs: mock.state.requests.filter((r) => r.includes('scope=project')) });
  ok('bootstrappableWorktree: a vcs-backed project dir yes; "/", $HOME, tmpdir, the vcs-less "global" row, a relative path, "" — no', serve.bootstrappableWorktree({ worktree: '/work/alpha', vcs: 'git' }) === true && serve.bootstrappableWorktree({ worktree: '/', vcs: 'git' }) === false && serve.bootstrappableWorktree({ worktree: os.homedir(), vcs: 'git' }) === false && serve.bootstrappableWorktree({ worktree: os.tmpdir(), vcs: 'git' }) === false && serve.bootstrappableWorktree({ worktree: '/work/alpha' }) === false && serve.bootstrappableWorktree({ worktree: 'work/alpha', vcs: 'git' }) === false && serve.bootstrappableWorktree({}) === false && serve.bootstrappableWorktree(null) === false);
  ok('unsafeWorktreeReason names "/" and $HOME (the 2.369.42 leftover shapes) and clears a real dir', gateOf(/WHOLE filesystem/.test(serve.unsafeWorktreeReason('/') || '')) && gateOf(/home directory/.test(serve.unsafeWorktreeReason(os.homedir()) || '')) && serve.unsafeWorktreeReason('/work/alpha') === null && serve.unsafeWorktreeReason('') === null && serve.unsafeWorktreeReason(null) === null);
  ok('a bare directory filter is an EXACT match (verified 1.18.29: `directory=/` lists nothing — the bug the live run caught)', (await c.listSessions({ directory: '/' })).length === 0 && (await c.listSessions({ directory: '/work/alpha' })).length === 2);
  ok('disposeInstance = POST /instance/dispose?directory=', (await c.disposeInstance('/work/alpha')) === true && verdictOf(mock.state.disposed.includes('/work/alpha')));
  ok('currentProject = GET /project/current (the serve\'s OWN project — what the boot self-heal probes)', (await c.currentProject()).worktree === '/work/alpha');
  ok('getSession', (await c.getSession('ses_a2')).title === 'Fix the flaky test');
  const msgs = await c.listMessages('ses_a1');
  ok('listMessages returns the v1 [{info, parts}] list', gateOf(Array.isArray(msgs)) && msgs.length === 5 && msgs[0].info.role === 'user' && verdictOf(Array.isArray(msgs[0].parts)));
  const tail = await c.listMessages('ses_a1', { limit: 2 });
  ok('v1 limit = the NEWEST N (so naming must not use it)', tail.length === 2 && tail[1].info.id === 'msg_u3');
  const reqBefore = mock.state.requests.length;
  const first = await c.firstUserMessage('ses_a1');
  ok('firstUserMessage reads the v1 list (oldest-first) → the first NON-SYNTHETIC user text', first?.id === 'msg_u1' && first.text === 'please read README.md and fix the typo' && verdictOf(mock.state.requests.slice(reqBefore).includes('GET /session/ses_a1/message')), first);
  ok('THE 2.369.42 RULE: naming NEVER touches the v2 per-session family (every /api/session/{id}/… route boots an OpenCode instance that indexes the session\'s whole directory tree — measured)', !mock.state.requests.some((r) => /^GET \/api\/session\/[^/?]+\//.test(r)) && mock.state.instances.size === 0, { reqs: mock.state.requests.filter((r) => r.includes('/api/session')), instances: [...mock.state.instances] });
  ok('…null when the session has no user message yet', (await c.firstUserMessage('ses_g1')) === null);
  let eBig = null; try { await c.firstUserMessage('ses_a1', { maxBytes: 64 }); } catch (e) { eBig = e; }
  ok('the naming read is BYTE-CAPPED (six unbounded whole-conversation fetches into this process = an OOM): over the cap → code too-large, never a giant string', eBig?.code === 'too-large' && verdictOf(/exceeded 64 bytes/.test(eBig.message)), eBig?.message);
  let e404 = null; try { await c.getSession('ses_nope'); } catch (e) { e404 = e; }
  ok('404 → OpencodeServeError {status:404} carrying the server message', e404 instanceof serve.OpencodeServeError && e404.status === 404 && verdictOf(/Session not found/.test(e404.message)), e404?.message);
  const forked = await c.fork('ses_a2', { directory: '/work/alpha/sub' });
  ok('fork → POST /session/:id/fork?directory= → the new Session', forked.id === 'ses_a2_fork1' && gateOf(/fork #1/.test(forked.title)) && verdictOf(mock.state.requests.includes('POST /session/ses_a2/fork?directory=%2Fwork%2Falpha%2Fsub')));
  mock.state.hang = true;
  const t0 = Date.now(); let et = null; try { await c.listSessions({ timeoutMs: 300 }); } catch (e) { et = e; }
  // the budget's own word (lane wall-clock-ratchet-down: `< 1500 ms` judged the machine): the 300 ms abort answered
  ok(`a hung serve → code timeout at the budget (${Date.now() - t0} ms)`, et?.code === 'timeout' && verdictOf(/timed out after 300ms/.test(et?.message || '')), et?.message);
  mock.state.hang = false;
  const dead = new serve.OpencodeServeClient('http://127.0.0.1:1');
  let ec = null; try { await dead.health({ timeoutMs: 500 }); } catch (e) { ec = e; }
  ok('connection refused → OpencodeServeError (never a bare fetch error)', ec instanceof serve.OpencodeServeError && ec.code !== 'timeout', ec?.code);
  await mock.close();
}

console.log('— ② acp-events synthesis + the real normalizer');
{
  const st = createMockState();
  const session = st.sessions.find((s) => s.id === 'ses_a1');
  const recs = serve.messagesToAcpRecords(st.messages.ses_a1, session);
  ok('every record is {ts, type:acp, kind}', verdictOf(recs.every((r) => typeof r.ts === 'string' && r.type === 'acp' && typeof r.kind === 'string')));
  ok('session record: how serve, model provider/id, mode = agent, cwd = directory', recs[0].kind === 'session' && recs[0].how === 'serve' && recs[0].model === 'opencode/big-pickle' && recs[0].mode === 'build' && recs[0].cwd === '/work/alpha' && recs[0].sessionId === 'ses_a1', recs[0]);
  const users = recs.filter((r) => r.kind === 'user');
  ok('user messages → user records keyed by message id; non-synthetic text + a [file:] line; synthetic text dropped', users.length === 3 && users[0].msgId === 'msg_u1' && users[0].content[0].text === 'please read README.md and fix the typo\n[file: shot.png]' && users[2].content[0].text === 'try again', users.map((u) => u.content[0].text));
  const ups = recs.filter((r) => r.kind === 'update').map((r) => r.update);
  const thought = ups.find((u) => u.sessionUpdate === 'agent_thought_chunk');
  ok('reasoning part → agent_thought_chunk', gateOf(thought) && thought.content.text === 'I should look at the file first.' && thought.messageId === 'prt_r1');
  const texts = ups.filter((u) => u.sessionUpdate === 'agent_message_chunk');
  ok('text parts → agent_message_chunk per part (messageId = part id)', texts.length === 2 && texts[0].content.text === 'Found the typo, fixing it now.' && texts[0].messageId === 'prt_x1' && texts[1].content.text === 'Done.');
  const readCall = ups.find((u) => u.sessionUpdate === 'tool_call' && u.toolCallId === 'call_read_1');
  const readDone = ups.find((u) => u.sessionUpdate === 'tool_call_update' && u.toolCallId === 'call_read_1');
  ok('completed tool part → tool_call (kind read, rawInput, locations) + tool_call_update completed with the output', gateOf(readCall) && readCall.kind === 'read' && readCall.status === 'in_progress' && readCall.rawInput.filePath === '/work/alpha/README.md' && readCall.rawInput.tool === 'read' && readCall.locations[0].path === '/work/alpha/README.md' && readCall.title === 'README.md' && gateOf(readDone) && readDone.status === 'completed' && readDone.content[0].content.text === '# Alpha\nTeh project', { readCall, readDone });
  const editDone = ups.find((u) => u.sessionUpdate === 'tool_call_update' && u.toolCallId === 'call_edit_1');
  ok('errored edit part → tool_call_update failed with the error text + an Edit diff (oldString/newString)', gateOf(editDone) && editDone.status === 'failed' && editDone.content[0].content.text === 'permission denied' && editDone.content[1].type === 'diff' && editDone.content[1].oldText === 'Teh' && editDone.content[1].newText === 'The' && editDone.rawOutput === 'permission denied', editDone);
  const task = ups.find((u) => u.sessionUpdate === 'tool_call' && u.toolCallId === 'prt_t3');
  ok('subtask part → a completed tool_call kind other titled Task: <description>', gateOf(task) && task.kind === 'other' && task.status === 'completed' && task.title === 'Task: typo sweep' && task.rawInput.agent === 'explore' && task.rawInput.model === 'opencode/big-pickle');
  const bash = ups.find((u) => u.sessionUpdate === 'tool_call' && u.toolCallId === 'call_bash_1');
  ok('a RUNNING tool part → tool_call in_progress and NO tool_call_update', gateOf(bash) && bash.kind === 'execute' && bash.status === 'in_progress' && bash.rawInput.command === 'npm test' && !ups.some((u) => u.sessionUpdate === 'tool_call_update' && u.toolCallId === 'call_bash_1'));
  ok('compaction part → notice', verdictOf(recs.some((r) => r.kind === 'notice' && r.noticeKind === 'compaction' && r.text === 'Context compacted (automatic)')));
  const ends = recs.filter((r) => r.kind === 'prompt_end');
  ok('assistant end → prompt_end: completed = end_turn, MessageAbortedError = cancelled; a trailing user message gets none', ends.length === 2 && ends[0].promptId === 'msg_a1' && ends[0].stopReason === 'end_turn' && ends[1].promptId === 'msg_a2' && ends[1].stopReason === 'cancelled', ends);
  const cfg = recs.find((r) => r.kind === 'config');
  const cfgIdx = recs.indexOf(cfg), a2Idx = recs.findIndex((r) => r.kind === 'update' && r.update.toolCallId === 'call_bash_1');
  ok('a model/agent switch between assistant messages → config record BEFORE that message', gateOf(cfg) && cfg.model === 'deepseek/deepseek-v4' && cfg.mode === 'plan' && cfgIdx < a2Idx && recs.filter((r) => r.kind === 'config').length === 1);
  ok('step-start/step-finish are not rendered', !ups.some((u) => /step/.test(u.sessionUpdate)) && !recs.some((r) => /step/.test(r.kind)));
  ok('tool id → ACP kind map', serve.acpKindOfTool('read') === 'read' && serve.acpKindOfTool('grep') === 'search' && serve.acpKindOfTool('write') === 'edit' && serve.acpKindOfTool('bash') === 'execute' && serve.acpKindOfTool('webfetch') === 'fetch' && serve.acpKindOfTool('todowrite') === 'think' && serve.acpKindOfTool('mcp_github_search') === 'other' && serve.acpStatusOfState('running') === 'in_progress' && serve.acpStatusOfState('error') === 'failed');
  ok('sessionTitle: the "New session - <date>" placeholder names nothing, a real title does', serve.sessionTitle(session) === '' && serve.sessionTitle(st.sessions[1]) === 'Fix the flaky test');
  ok('an empty conversation → just the session record; garbage input never throws', serve.messagesToAcpRecords([], session).length === 1 && serve.messagesToAcpRecords(null, null).length === 1 && serve.messagesToAcpRecords([{ info: null, parts: null }, { info: { role: 'assistant' }, parts: [{ type: 'tool' }, null, 7] }], {}).length >= 1);
  // the REAL normalizer renders the synthesized stream
  const mm = new AcpMessageManager('ses_a1');
  const msgs = mm.convertHistory(recs);
  const u = msgs.filter((m) => m.role === 'user');
  ok('normalizer: 3 user bubbles in order', u.length === 3 && gateOf(u[0].content[0].text.startsWith('please read README.md')) && u[2].content[0].text === 'try again');
  ok('normalizer: assistant text cards + a thinking block', gateOf(msgs.some((m) => m.role === 'assistant' && m.content[0].type === 'text' && m.content[0].text === 'Found the typo, fixing it now.')) && verdictOf(msgs.some((m) => m.role === 'assistant' && m.content[0].type === 'thinking' && /look at the file/.test(m.content[0].text))));
  const rc = msgs.find((m) => m.role === 'tool' && m.toolCallId === 'call_read_1');
  ok('normalizer: Read card complete with output, fold read', gateOf(rc) && rc.toolName === 'Read' && rc.status === 'complete' && rc.collapseKind === 'read' && gateOf(/Teh project/.test(rc.content[0].output)) && rc.content[0].input.file_path === '/work/alpha/README.md', rc);
  const ec = msgs.find((m) => m.role === 'tool' && m.toolCallId === 'call_edit_1');
  ok('normalizer: Edit card = error status with old/new strings', gateOf(ec) && ec.toolName === 'Edit' && ec.status === 'error' && ec.content[0].input.old_string === 'Teh' && ec.content[0].input.new_string === 'The', ec);
  ok('normalizer: Task card completed, the Bash card of the message that was stopped over with it, Interrupted marker, compaction notice', gateOf(msgs.some((m) => m.role === 'tool' && m.toolCallId === 'prt_t3' && m.status === 'complete')) && gateOf(msgs.some((m) => m.role === 'tool' && m.toolCallId === 'call_bash_1' && m.status === 'error' && m.content[0].type === 'tool_call')) && gateOf(msgs.some((m) => m.role === 'system' && m.status === 'interrupted')) && verdictOf(msgs.some((m) => m.role === 'system' && /Context compacted/.test(m.content[0].text))));
  const stt = mm.status();
  ok('normalizer status: the LAST model/mode (config record) — deepseek/deepseek-v4, plan', stt.model === 'deepseek/deepseek-v4' && stt.permissionMode === 'plan', stt);
  ok('turnMap: one entry per user turn', mm.turnMap().filter((t) => t.role === 'user').length === 3);
  ok('ids are content-derived (a second rebuild reproduces them)', new AcpMessageManager('ses_a1').convertHistory(recs).map((m) => m.id).join() === msgs.map((m) => m.id).join());
}

console.log('— ③ facts.discover / readConversation / forkSession');
{
  const mock = await startMockServe();
  let now = 1_000_000; const clock = () => now;
  let invalidated = 0;
  const fakeLocator = (client, extra = {}) => ({ client: async () => client, ensure: async () => client, state: () => ({ installed: true, ready: !!client, parked: false, lastError: null, caps: { fork: true }, version: '1.18.29', crashes: 0, ...extra }), invalidate: () => { invalidated++; }, stop() { }, command: () => '/usr/bin/opencode' });
  const client = new serve.OpencodeServeClient(mock.url);
  const facts = serve.createFacts(fakeLocator(client), { now: clock });
  const active = new Map([['w1', { backend: 'opencode', backendSessionId: 'ses_a2', name: 'my live one', mode: 'chat' }], ['w2', { backend: 'claude', claudeSessionId: 'x' }]]);
  const e1 = await facts.discover({ activeSessions: active });
  ok('entries: backend/backendSessionId/sessionId/sessionKey/cwd/startedAt/status/name', e1.length === 4 && verdictOf(e1.every((e) => e.backend === 'opencode' && e.sessionId === e.backendSessionId && e.sessionKey === 'opencode:' + e.backendSessionId && typeof e.cwd === 'string' && typeof e.startedAt === 'number' && ['live', 'stopped'].includes(e.status) && typeof e.name === 'string')), e1[0]);
  const live = e1.find((e) => e.backendSessionId === 'ses_a2');
  ok('a session held by a LIVE opencode webui session is live with its webui id/name/mode', gateOf(live) && live.status === 'live' && live.webuiId === 'w1' && live.webuiName === 'my live one' && live.webuiMode === 'chat' && e1.filter((e) => e.status === 'live').length === 1, live);
  ok('a child session (parentID) is a subagent with parentThreadId; roots are primary', e1.find((e) => e.backendSessionId === 'ses_child').agentKind === 'subagent' && e1.find((e) => e.backendSessionId === 'ses_child').parentThreadId === 'ses_a2' && e1.find((e) => e.backendSessionId === 'ses_a1').agentKind === 'primary');
  ok('sorted by updated time desc; cwd = directory', e1.map((e) => e.backendSessionId).join() === 'ses_g1,ses_a2,ses_child,ses_a1' && e1[0].cwd === '/tmp/x');
  ok('before the first-message lookup lands: the OpenCode title names a session, the placeholder names nothing', e1.find((e) => e.backendSessionId === 'ses_a1').name === '' && e1.find((e) => e.backendSessionId === 'ses_a2').name === 'Fix the flaky test');
  await sleep(200);
  const reqCount = mock.state.requests.length;
  const e2 = await facts.discover({ activeSessions: new Map() });
  ok('a second discover inside 10s is served from the cache (zero requests)', mock.state.requests.length === reqCount && e2.length === 4);
  ok('names = nameFromText(first user message) via the v1 list; a session without one keeps the title fallback', e2.find((e) => e.backendSessionId === 'ses_a1').name === 'please read README.md and fix the typo' && e2.find((e) => e.backendSessionId === 'ses_a2').name === 'Fix the flaky test in ci' && e2.find((e) => e.backendSessionId === 'ses_g1').name === '' && verdictOf(mock.state.requests.includes('GET /session/ses_a1/message')), e2.map((e) => e.name));
  ok('a WHOLE discovery tick (list + names) bootstraps ZERO OpenCode instances — the 2.369.42 regression gate', mock.state.instances.size === 0 && !mock.state.requests.some((r) => /^GET \/api\/session\/[^/?]+\//.test(r)) && !mock.state.requests.some((r) => r.includes('directory=%2F&scope=project')), { instances: [...mock.state.instances], v2: mock.state.requests.filter((r) => r.includes('/api/session/')) });
  now += 11000; mock.state.fail = true;
  const e3 = await facts.discover({ activeSessions: new Map() });
  ok('a failing refresh keeps the LAST GOOD list (silent in the poll)', e3.length === 4 && verdictOf(/HTTP 500/.test(facts.state().lastError || '')), facts.state().lastError);
  const rc = mock.state.requests.length; now += 5000;
  await facts.discover({});
  ok('negative cache: no request for 10s after a failure', mock.state.requests.length === rc);
  now += 6000; mock.state.fail = false; mock.state.hang = true;
  const t0 = Date.now(); const e4 = await facts.discover({}); const dt = Date.now() - t0;
  // the poll's own budget answered (lane wall-clock-ratchet-down: `dt < 2000` judged the machine): the list request
  // timed out on the client's timer and the last good list came back with that error said
  ok(`a HUNG serve: discover resolves with the last good list (${dt}ms) — the poll never stalls`, e4.length === 4 && verdictOf(/timed out after \d+ms/.test(facts.state().lastError || '')), facts.state().lastError);
  mock.state.hang = false;
  now += 11000;
  const conv = await facts.readConversation('ses_a1');
  ok('readConversation → {session, messages, records}', conv.session.id === 'ses_a1' && conv.messages.length === 5 && conv.records.length > 10 && conv.records[0].kind === 'session');
  let e404 = null; try { await facts.readConversation('ses_nope'); } catch (e) { e404 = e; }
  ok('a missing conversation is LOUD (user action) with the status', e404 instanceof serve.OpencodeServeError && e404.status === 404 && verdictOf(/could not be read/.test(e404.message)), e404?.message);
  const f = await facts.forkSession('ses_a1', { cwd: '/work/alpha' });
  ok('forkSession → POST fork with the directory → the new session; the list cache is invalidated', f.id === 'ses_a1_fork1' && gateOf(mock.state.requests.includes('POST /session/ses_a1/fork?directory=%2Fwork%2Falpha')) && verdictOf((await facts.discover({})).some((e) => e.backendSessionId === 'ses_a1_fork1')));
  ok('…and DISPOSES the instance for that directory afterwards (fork is the one call that hands a directory to a mutating endpoint)', gateOf(mock.state.disposed.includes('/work/alpha')) && verdictOf(mock.state.requests.includes('POST /instance/dispose?directory=%2Fwork%2Falpha')), mock.state.disposed);
  // ── readConfig: the READ-ONLY permission-rule source (owner ruling 10) ──
  // THE ROUTE LAW, re-measured on a real 1.18.29 serve (2026-09-07, /proc):
  // v1 `GET /config` left it at threads 15, inotify fds 0, RSS flat across
  // four calls; minutes later on the SAME process the v2 twin
  // `GET /api/permission/saved` took it to threads 37, inotify fds 2, RSS
  // 345→507 MB. The mock models both, so reaching for the obvious-looking
  // route turns this suite red instead of turning the fleet slow.
  {
    const before = mock.state.requests.length;
    const cfg = await facts.readConfig();
    ok('readConfig reads the v1 GET /config (the permission block, verbatim)',
      cfg?.permission?.edit === 'allow' && cfg.permission.bash['git push*'] === 'deny' && verdictOf(mock.state.requests.slice(before).some((r) => r.startsWith('GET /config'))), mock.state.requests.slice(before));
    ok('…and boots ZERO OpenCode instances — the v2 `/api/permission/saved` twin is never called (measured: it takes one serve from 13→37 threads, 0→2 inotify fds, 345→507 MB)',
      mock.state.instances.size === 0 && !mock.state.requests.some((r) => r.includes('/api/permission')), { instances: [...mock.state.instances], perm: mock.state.requests.filter((r) => r.includes('permission')) });
    const n2 = mock.state.requests.length;
    await facts.readConfig();
    ok('a second read inside the cache window is free (a config does not change between two clicks)', mock.state.requests.length === n2);
    mock.state.fail = true; facts.invalidate();
    let ec = null; try { await facts.readConfig(); } catch (e) { ec = e; }
    ok('a FAILING read is LOUD (user action) — never a silent "this agent has no rules"', ec instanceof serve.OpencodeServeError && verdictOf(/config could not be read/.test(ec.message)), ec?.message);
    mock.state.fail = false;
    const cfg2 = await facts.readConfig();
    ok('…and it is NOT negative-cached: the next click after fixing the serve gets the real answer', cfg2?.permission?.edit === 'allow');
    // NEGATIVE CONTROL: the mock really does model the instance boot, so the
    // zero above is a measurement and not a mock that cannot answer.
    await client.request('GET', '/api/permission/saved');
    ok('NEGATIVE CONTROL: calling the v2 twin on the same mock DOES boot an instance (so the assert above is not vacuous)', mock.state.instances.size === 1, [...mock.state.instances]);
    mock.state.instances.clear();
    const src = read('src/opencode-serve.js');
    // COMMENTS are stripped first: the v2 routes are NAMED in the prose on
    // purpose (the next reader has to know which route the measurement
    // rejected), so a raw grep would pin the warning instead of the code.
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');
    ok('the module\'s CODE contains no `/api/` route string at all (the v2 family is named only in comments), and its config call is a GET — never the `/config` PATCH write twin (ruling 10 is read-only)',
      !/['"`]\/api\//.test(code) && gateOf(/\/api\//.test(src)) && gateOf(/this\.request\('GET', '\/config'/.test(code)) && !/request\('(PATCH|POST|PUT|DELETE)', ?'\/config/.test(code),
      (code.match(/['"`]\/api\/[^'"`]*/g) || []).join(' | '));
  }
  const facts2 = serve.createFacts(fakeLocator(client, { caps: { fork: false }, version: '1.10.0' }), { now: clock });
  let ef = null; try { await facts2.forkSession('ses_a1'); } catch (e) { ef = e; }
  ok('forkSession is REFUSED (code unsupported) when the serve OpenAPI has no fork endpoint', ef?.code === 'unsupported' && gateOf(/no session fork endpoint/.test(ef.message)) && verdictOf(/1\.10\.0/.test(ef.message)), ef?.message);
  const facts3 = serve.createFacts({ client: async () => null, ensure: async () => null, state: () => ({ installed: false, parked: false }), invalidate() { }, stop() { }, command: () => null }, { now: clock });
  ok('no CLI → discover [] silently', (await facts3.discover({})).length === 0);
  let eu = null; try { await facts3.readConversation('ses_a1'); } catch (e) { eu = e; }
  ok('…but a user action says WHY (not installed, how to fix)', gateOf(/not installed/.test(eu?.message)) && verdictOf(/OPENCODE_CMD/.test(eu?.message)), eu?.message);
  const facts4 = serve.createFacts({ client: async () => null, ensure: async () => null, state: () => ({ installed: true, parked: true, crashes: 5, lastError: 'opencode serve exited (code 3)' }), invalidate() { }, stop() { }, command: () => '/x' }, { now: clock });
  let ep = null; try { await facts4.forkSession('ses_a1'); } catch (e) { ep = e; }
  ok('a PARKED keeper: discover [] silently, fork says parked after N crashes', (await facts4.discover({})).length === 0 && verdictOf(/parked after 5 crashes/.test(ep?.message)), ep?.message);
  await mock.close();
}

console.log('— ④ locator / keeper');
{
  const spawnOpts = [];
  const spawnMock = (cmd, args, opts) => { spawnOpts.push({ cmd, args, ...opts }); const ch = spawn(process.execPath, [MOCK, ...args], { ...opts, stdio: 'ignore', detached: false, env: { ...process.env, ...(opts.env || {}) } }); children.add(ch); return ch; };
  // reuse a recorded, healthy instance — no spawn
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-loc-'));
  const mock = await startMockServe();
  fs.writeFileSync(path.join(dir, 'opencode-serve.json'), JSON.stringify({ port: mock.port, pid: process.pid, startedAt: Date.now() }));
  let spawns = 0, capsSeen = null;
  const loc = serve.createServeLocator({ dataDir: dir, command: '/usr/bin/opencode', log: null, spawnImpl: () => { spawns++; throw new Error('must not spawn'); }, onCaps: (c) => { capsSeen = c; } });
  const c1 = await loc.client({ budgetMs: 3000 });
  ok('a recorded instance that answers /global/health is REUSED (no spawn)', !!c1 && loc.state().source === 'reused' && spawns === 0 && loc.state().port === mock.port && loc.state().ready === true, loc.state());
  ok('…and its OpenAPI is probed once: fork verdict true (1.18.29 carries POST /session/{sessionID}/fork); version from /global/health', capsSeen?.fork === true && loc.state().caps.fork === true && loc.state().version === '1.18.29' && loc.state().capsProbed === true);
  ok('stop() on a reused instance never kills a process it did not spawn', verdictOf((loc.stop(), pidAlive(process.pid))));
  await mock.close();
  // dead record → spawn a fresh one (mock child), wait for health, write the record, probe caps (no fork this time)
  const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-loc-'));
  fs.writeFileSync(path.join(dir2, 'opencode-serve.json'), JSON.stringify({ port: 1, pid: 999999999, startedAt: 1 }));
  let caps2 = null;
  const loc2 = serve.createServeLocator({ dataDir: dir2, command: () => 'opencode', log: null, spawnImpl: spawnMock, env: () => ({ MOCK_OPENCODE_NO_FORK: '1', MOCK_OPENCODE_BOOT_DELAY_MS: '400' }), bootTimeoutMs: 15000, onCaps: (c) => { caps2 = c; } });
  const t0 = Date.now();
  const c2 = await loc2.client({ budgetMs: 100 });
  // (lane wall-clock-ratchet-down: the old `< 1000 ms` judged the machine — null IS the budget: the boot answers
  // healthy after 400 ms, so a client() that waited for it would have returned the client; ensure() below adopts the
  // SAME spawn, so the boot went on)
  ok(`client({budgetMs}) NEVER waits past its budget while the serve boots (returns null, boot continues — ${Date.now() - t0} ms)`, c2 === null);
  const c3 = await loc2.ensure();
  ok('a dead record → spawn `<cmd> serve --port <free> --hostname 127.0.0.1` → adopted once healthy', !!c3 && loc2.state().source === 'spawned' && loc2.state().pid > 0 && (await c3.health()).healthy === true, loc2.state());
  // THE 2.369.42 SPAWN-CWD RULE — OpenCode resolves its default project from
  // the cwd (git walk UP, else the '/' catch-all) and indexes that tree
  const wantCwd = path.join(dir2, 'opencode-serve', 'cwd');
  ok('the serve is spawned from ITS OWN data/opencode-serve/cwd — never the server process cwd/$HOME (2.369.42 ran with cwd=$HOME ⇒ project "/")', spawnOpts.length === 1 && spawnOpts[0].cwd === wantCwd && loc2.state().cwd === wantCwd && spawnOpts[0].cwd !== os.homedir(), spawnOpts[0]);
  ok('…and that directory is EMPTY and its own throwaway git repo (a plain dir inside a checkout resolves the WHOLE checkout — measured; a fake .git does not stop the walk)', gateOf(fs.existsSync(path.join(wantCwd, '.git'))) && fs.readdirSync(wantCwd).filter((f) => f !== '.git').length === 0 && loc2.state().cwdIsolated === true && verdictOf(fs.existsSync(path.join(dir2, 'opencode-serve', 'README.txt'))));
  const rec = JSON.parse(fs.readFileSync(path.join(dir2, 'opencode-serve.json'), 'utf8'));
  ok('data/opencode-serve.json = {port, pid, startedAt, command, cwd}', rec.port === loc2.state().port && rec.pid === loc2.state().pid && rec.startedAt > 0 && rec.command === 'opencode' && rec.cwd === wantCwd, rec);
  ok('an OpenAPI WITHOUT the fork path → fork verdict false', caps2?.fork === false && loc2.state().caps.fork === false);
  ok('the record\'s stale tmp file is not left behind (atomic write)', !fs.readdirSync(dir2).some((f) => f.endsWith('.tmp')));
  const pid2 = loc2.state().pid;
  loc2.stop();
  let gone = false; for (let i = 0; i < 40 && !gone; i++) { await sleep(50); gone = !pidAlive(pid2); }
  ok('stop() kills the spawned serve and clears the record', gateOf(gone) && !fs.existsSync(path.join(dir2, 'opencode-serve.json')) && loc2.state().ready === false);
  ok('after stop(), client() stays null (no respawn)', (await loc2.client({ budgetMs: 200 })) === null);
  // crash loop → backoff → parked
  const dir3 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-loc-'));
  const warned = [];
  const loc3 = serve.createServeLocator({ dataDir: dir3, command: 'opencode', log: { warn: (m) => warned.push(m), error: (m) => warned.push(m), log() { } }, spawnImpl: spawnMock, env: () => ({ MOCK_OPENCODE_CRASH: '1' }), bootTimeoutMs: 3000, backoffBaseMs: 5, maxCrashes: 3 });
  const c4 = await loc3.ensure();
  let parked = false; for (let i = 0; i < 100 && !parked; i++) { await sleep(50); parked = loc3.state().parked; }
  ok('a serve that exits at once: respawn with backoff, PARKED after maxCrashes', c4 === null && gateOf(parked) && loc3.state().crashes >= 3 && gateOf(/exited/.test(loc3.state().lastError)) && gateOf(warned.some((m) => /respawn in \d+ms/.test(m))) && verdictOf(warned.some((m) => /PARKED after/.test(m))), { state: loc3.state(), warned });
  ok('parked → client() null; a user action through the facts says parked', (await loc3.client({ budgetMs: 200 })) === null && verdictOf(await serve.createFacts(loc3).forkSession('x').then(() => false, (e) => /parked after 3 crashes/.test(e.message))));
  ok('the crash loop leaves no record behind', !fs.existsSync(path.join(dir3, 'opencode-serve.json')));
  // no CLI → nothing to start
  const dir4 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-loc-'));
  const loc4 = serve.createServeLocator({ dataDir: dir4, command: null, log: null, spawnImpl: () => { throw new Error('must not spawn'); } });
  ok('no opencode CLI → client() null with the reason, never a spawn', (await loc4.client()) === null && gateOf(/not installed/.test(loc4.state().lastError)) && loc4.state().installed === false);
  // autostart off (smoke harnesses): reuse a recorded instance, never spawn
  const dir5 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-loc-'));
  let spawns5 = 0;
  const loc5 = serve.createServeLocator({ dataDir: dir5, command: '/usr/bin/opencode', log: null, autostart: false, spawnImpl: () => { spawns5++; throw new Error('must not spawn'); } });
  ok('autostart:false → no spawn, the reason names the PLUGIN (the switch since 2026-09-07)', (await loc5.client()) === null && spawns5 === 0 && gateOf(/background service is off/.test(loc5.state().lastError)) && gateOf(/⚙ → Plugins/.test(loc5.state().lastError)) && loc5.state().autostart === false);
  const mock5 = await startMockServe();
  fs.writeFileSync(path.join(dir5, 'opencode-serve.json'), JSON.stringify({ port: mock5.port, pid: process.pid, startedAt: Date.now() }));
  ok('…but a recorded live instance is still reused', !!(await loc5.client({ budgetMs: 3000 })) && loc5.state().source === 'reused' && spawns5 === 0);
  await mock5.close();
  // autostart may be a FUNCTION (the live setting): flipping it takes effect without a restart
  const dir5b = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-loc-'));
  let allow = false;
  const loc5b = serve.createServeLocator({ dataDir: dir5b, command: 'opencode', log: null, autostart: () => allow, spawnImpl: spawnMock, env: () => ({}), bootTimeoutMs: 15000 });
  ok('autostart accepts a FUNCTION (the plugin record, read live): false → no spawn and the reason names the plugin', (await loc5b.client()) === null && loc5b.state().autostart === false && verdictOf(/OpenCode background service is off\. Turn it on in ⚙ → Plugins/.test(loc5b.state().lastError)));
  allow = true;
  ok('…enabling the plugin lets the very next ensure() start it (no restart)', !!(await loc5b.ensure()) && loc5b.state().source === 'spawned' && loc5b.state().autostart === true, loc5b.state());
  loc5b.stop();

  // ── boot SELF-HEAL of a 2.369.42 leftover: a recorded serve whose own
  //    project worktree is '/' (or $HOME) is stopped and replaced, no manual step
  const dir6 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-loc-'));
  const leftover = spawn(process.execPath, [MOCK, 'serve', '--port', '0'], { stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, MOCK_OPENCODE_WORKTREE: '/' } });
  children.add(leftover);
  const leftoverUrl = await new Promise((r) => { let b = ''; leftover.stdout.on('data', (d) => { b += d; const m = /listening on (\S+)/.exec(b); if (m) r(m[1]); }); });
  const leftoverPort = Number(new URL(leftoverUrl).port);
  // B-0bd4 U1: the record carries the leftover's BIRTH (a record with none is never signalled — the leg after this one); no cwd, as a pre-2.369.50 record
  const PIo = require(path.join(REPO, 'src/proc-identity.js'));
  fs.writeFileSync(path.join(dir6, 'opencode-serve.json'), JSON.stringify({ port: leftoverPort, pid: leftover.pid, start: PIo.startToken(leftover.pid), bootId: PIo.bootToken(), startedAt: Date.now(), command: 'opencode' }));
  const warned6 = [];
  const loc6 = serve.createServeLocator({ dataDir: dir6, command: 'opencode', log: { warn: (m) => warned6.push(m), error: (m) => warned6.push(m), log() { } }, spawnImpl: spawnMock, env: () => ({}), bootTimeoutMs: 15000 });
  const c6 = await loc6.ensure();
  ok('BOOT SELF-HEAL: a recorded serve whose GET /project/current worktree is "/" is NOT adopted — it is SIGTERMed and a fresh one spawns from the isolated cwd', !!c6 && loc6.state().source === 'spawned' && loc6.state().port !== leftoverPort && loc6.state().cwd === path.join(dir6, 'opencode-serve', 'cwd') && verdictOf(warned6.some((m) => /replacing the recorded serve/.test(m) && /WHOLE filesystem/.test(m))), { st: loc6.state(), warned6 });
  let dead6 = false; for (let i = 0; i < 40 && !dead6; i++) { await sleep(50); dead6 = !pidAlive(leftover.pid); }
  ok('…and the leftover process is actually gone', verdictOf(dead6));
  loc6.stop();
  // B-0bd4 U1: THE SAME LEFTOVER WITH NO RECORDED BIRTH is never signalled: no second serve is started beside it — the start PARKS by
  // name («NOT stopped … if it still runs, end it on that machine»), the record kept; the suite ends its own spawn by its handle
  {
    const dir7 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-loc-'));
    const left7 = spawn(process.execPath, [MOCK, 'serve', '--port', '0'], { stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, MOCK_OPENCODE_WORKTREE: '/' } });
    children.add(left7);
    const url7 = await new Promise((r) => { let b = ''; left7.stdout.on('data', (d) => { b += d; const m = /listening on (\S+)/.exec(b); if (m) r(m[1]); }); });
    fs.writeFileSync(path.join(dir7, 'opencode-serve.json'), JSON.stringify({ port: Number(new URL(url7).port), pid: left7.pid, startedAt: Date.now(), command: 'opencode' }));   // no birth
    const warned7 = [], spawned7 = [];
    const loc7 = serve.createServeLocator({ dataDir: dir7, command: 'opencode', log: { warn: (m) => warned7.push(m), error: (m) => warned7.push(m), log() { } }, spawnImpl: (...a) => { spawned7.push(a); return spawnMock(...a); }, env: () => ({}), bootTimeoutMs: 15000 });
    const c7 = await loc7.ensure();
    await sleep(300);
    const st7 = loc7.state();
    ok('a recorded serve with NO birth is never signalled: no second serve starts beside it — parked by name, the record kept, the process lives',
      !c7 && spawned7.length === 0 && st7.parked === true && gateOf(/was NOT stopped: its record holds no birth, or its start could not be read — VibeSpace will NOT start a second serve over it; if it still runs, end it on that machine/.test(String(st7.lastError || ''))) && gateOf(pidAlive(left7.pid)) && verdictOf(fs.existsSync(path.join(dir7, 'opencode-serve.json'))),
      { c7: !!c7, spawned: spawned7.length, parked: st7.parked, lastError: st7.lastError, alive: pidAlive(left7.pid) });
    loc7.stop();
    endOwn(left7, 'the leftover with no recorded birth');
  }
  // a HEALTHY record whose worktree is safe is still reused (no churn), and a probe failure never churns
  const dir7 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-loc-'));
  const mock7 = await startMockServe({ state: createMockState({ currentWorktree: '/work/alpha' }) });
  fs.writeFileSync(path.join(dir7, 'opencode-serve.json'), JSON.stringify({ port: mock7.port, pid: process.pid, startedAt: Date.now() }));
  let spawns7 = 0;
  const loc7 = serve.createServeLocator({ dataDir: dir7, command: 'opencode', log: null, spawnImpl: () => { spawns7++; throw new Error('must not spawn'); } });
  ok('a recorded serve with a SAFE project worktree is reused unchanged (the self-heal never churns a healthy instance)', !!(await loc7.client({ budgetMs: 3000 })) && loc7.state().source === 'reused' && spawns7 === 0);
  loc7.stop(); await mock7.close();

  // ── the RUNAWAY guard: sustained CPU / RSS blowout stops + parks + notifies
  const dir8 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-loc-'));
  const mock8 = await startMockServe();
  // B-0bd4 U1: the record names a REAL process with its BIRTH (a record with none is never signalled — the leg after this one); killPid stays
  // a stand-in, so the process lives to be ended by its own handle at the end
  const PI8 = require(path.join(REPO, 'src/proc-identity.js'));
  const run8 = spawn('sleep', ['300'], { stdio: 'ignore' }); children.add(run8);
  for (let i = 0; i < 40 && !PI8.startToken(run8.pid); i++) await sleep(25);
  fs.writeFileSync(path.join(dir8, 'opencode-serve.json'), JSON.stringify({ port: mock8.port, pid: run8.pid, start: PI8.startToken(run8.pid), bootId: PI8.bootToken(), startedAt: Date.now(), asks: 'person' /* of this release: one of a release before is replaced while nobody uses it (test-opencode-serve-word) */, cwd: path.join(dir8, 'opencode-serve', 'cwd') }));
  let t8 = 1_000_000, proc8 = { cpuTicks: 0, memBytes: 300 * 2 ** 20, memMetric: 'pss', rssBytes: 320 * 2 ** 20 }, killed8 = 0;
  const tele8 = [], errs8 = [], states8 = [];
  const loc8 = serve.createServeLocator({
    dataDir: dir8, command: 'opencode', log: { warn() { }, log() { }, error: (m) => errs8.push(m) },
    spawnImpl: () => { throw new Error('must not spawn'); }, now: () => t8, guardSampleMs: 0,
    readProc: () => proc8, telemetry: (ev) => tele8.push(ev), onState: (s) => states8.push(s),
    killPid: () => { killed8++; },
  });
  await loc8.client({ budgetMs: 3000 });
  const tick = (dtMs, cpuPct, rssMb) => { t8 += dtMs; proc8 = { cpuTicks: proc8.cpuTicks + (cpuPct * dtMs / 1000), memBytes: (rssMb ?? 300) * 2 ** 20, memMetric: 'pss', rssBytes: ((rssMb ?? 300) + 20) * 2 ** 20 }; loc8._sampleGuard(); };
  tick(60000, 0); tick(60000, 20);
  ok('the guard samples /proc without parking a calm serve (20% CPU, 300 MB)', !loc8.state().parked && Math.abs(loc8.state().cpuPct - 20) < 1 && loc8.state().memBytes === 300 * 2 ** 20 && loc8.state().memMetric === 'pss' && loc8.state().rssBytes === 320 * 2 ** 20, loc8.state());
  for (let i = 0; i < 5; i++) tick(60000, 165);          // the sustain clock starts at the FIRST hot sample: 4 minutes elapsed
  ok('165% CPU for 4 minutes is NOT yet a runaway (the bound is SUSTAINED, not a spike)', !loc8.state().parked, loc8.state());
  tick(60000, 165);                                       // …the 5-minute mark
  const st8 = loc8.state();
  ok('>150% CPU sustained ≥5 min → the serve is STOPPED and the locator is parked:runaway with the numbers in the reason', st8.parked === true && st8.parkedKind === 'runaway' && gateOf(/165% CPU sustained for 5 min/.test(st8.lastError)) && st8.ready === false && killed8 === 1 && !fs.existsSync(path.join(dir8, 'opencode-serve.json')), st8);
  ok('…telemetry fires ONCE as opencode-serve-runaway with the detail, and the console says WHY + what to turn off', tele8.length === 1 && tele8[0].name === 'opencode-serve-runaway' && gateOf(/165% CPU/.test(tele8[0].detail)) && verdictOf(errs8.some((m) => /RUNAWAY/.test(m) && /"OpenCode background service" plugin/.test(m))), { tele8, errs8 });
  ok('…the parked state is PUSHED (onState) so the harness reason reaches open clients', verdictOf(states8.some((s) => s.parked && s.parkedKind === 'runaway')));
  ok('a parked runaway refuses to restart inside the cooldown; the store reason names the runaway (no silent failure)', (await loc8.client({ budgetMs: 200 })) === null && gateOf(/RUNAWAY/.test(serve.createFacts(loc8).reasonUnavailable())) && verdictOf(/not restart for up to an hour/i.test(serve.createFacts(loc8).reasonUnavailable())), serve.createFacts(loc8).reasonUnavailable());
  tick(30 * 60000, 0);
  ok('…still refuses 30 min later (at most ONE respawn per hour)', (await loc8.client({ budgetMs: 200 })) === null && loc8.state().parked === true);
  t8 += 31 * 60000;
  ok('…and after the hour it tries exactly once more (the record is gone, so it takes the spawn rung)', (await loc8.client({ budgetMs: 500 })) === null && loc8.state().parked === false && verdictOf(/must not spawn/.test(loc8.state().lastError || '')), loc8.state());
  loc8.stop(); await mock8.close();
  endOwn(run8, 'the process the runaway record names');
  // B-0bd4 U1: THE SAME RUNAWAY WITH NO RECORDED BIRTH is never signalled: parked by name «NOT stopped», its record KEPT, no second serve
  {
    const dir9 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-loc-'));
    const mock9 = await startMockServe();
    fs.writeFileSync(path.join(dir9, 'opencode-serve.json'), JSON.stringify({ port: mock9.port, pid: 999000002, startedAt: Date.now(), cwd: path.join(dir9, 'opencode-serve', 'cwd') }));
    let t9 = 1_000_000, p9 = { cpuTicks: 0, memBytes: 300 * 2 ** 20, memMetric: 'pss', rssBytes: 320 * 2 ** 20 }, killed9 = 0;
    const loc9 = serve.createServeLocator({ dataDir: dir9, command: 'opencode', log: { warn() { }, log() { }, error() { } }, spawnImpl: () => { throw new Error('must not spawn'); }, now: () => t9, guardSampleMs: 0, readProc: () => p9, killPid: () => { killed9++; } });
    await loc9.client({ budgetMs: 3000 });
    for (let i = 0; i < 7; i++) { t9 += 60000; p9 = { cpuTicks: p9.cpuTicks + 165 * 60, memBytes: 300 * 2 ** 20, memMetric: 'pss', rssBytes: 320 * 2 ** 20 }; loc9._sampleGuard(); }
    const st9 = loc9.state();
    ok('a runaway whose record holds NO birth is never signalled: parked by name «NOT stopped», its record kept (no second serve beside it)',
      st9.parked === true && st9.parkedKind === 'runaway' && killed9 === 0 && gateOf(/was NOT stopped: its record holds no birth/.test(String(st9.lastError || ''))) && verdictOf(fs.existsSync(path.join(dir9, 'opencode-serve.json'))), st9);
    loc9.stop(); await mock9.close();
  }
  // the RSS bound trips at once (no sustain window)
  const dir9 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-loc-'));
  const mock9 = await startMockServe();
  fs.writeFileSync(path.join(dir9, 'opencode-serve.json'), JSON.stringify({ port: mock9.port, pid: 999000002, startedAt: Date.now(), cwd: path.join(dir9, 'opencode-serve', 'cwd') }));
  let t9 = 5_000_000; const tele9 = [];
  // 2026-09-25: the serve is the ONE keeper that still STOPS for a resource (a headless service the product runs for
  // itself — the owner's ruling separates it from an app a person uses), on the HONEST metric: a footprint (PSS)
  // over the bound; a summed-RSS-only reading is recorded and never judged
  let proc9 = { cpuTicks: 0, memBytes: 5.0 * 2 ** 30, memMetric: 'rss', rssBytes: 5.0 * 2 ** 30 };
  const loc9 = serve.createServeLocator({ dataDir: dir9, command: 'opencode', log: null, spawnImpl: () => { throw new Error('nope'); }, now: () => t9, guardSampleMs: 0, readProc: () => proc9, telemetry: (ev) => tele9.push(ev) });
  await loc9.client({ budgetMs: 3000 });
  t9 += 60000; loc9._sampleGuard();
  ok('a SUMMED-RSS-only reading of 5.0 GB is recorded but NOT judged — the serve runs on (the metric the Chrome incident lied with)', !loc9.state().parked && loc9.state().memMetric === 'rss' && tele9.length === 0, loc9.state());
  proc9 = { cpuTicks: 0, memBytes: 5.0 * 2 ** 30, memMetric: 'pss', rssBytes: 5.3 * 2 ** 30 };
  t9 += 60000; loc9._sampleGuard();
  ok('a FOOTPRINT (PSS) past the bound STOPS the headless serve on the FIRST sample (the owner\'s instance sat at 5.0 GB) — no sustain window, `why` names the metric', gateOf(loc9.state().parked) && loc9.state().parkedKind === 'runaway' && gateOf(/memory \(PSS\) 5\.0 GB \(limit 2\.0 GB\)/.test(loc9.state().lastError)) && tele9.length === 1 && tele9[0].value === 5120, loc9.state());
  ok('an unreadable /proc (a reused instance on another machine, a vanished pid) never parks anything', verdictOf((() => { const l = serve.createServeLocator({ dataDir: dir9, command: 'opencode', log: null, guardSampleMs: 0, readProc: () => null }); l._sampleGuard(); const s = l.state(); l.stop(); return !s.parked && s.cpuPct === null; })()));
  loc9.stop(); await mock9.close();
  for (const d of [dir, dir2, dir3, dir4, dir5, dir5b, dir6, dir7, dir8, dir9]) fs.rmSync(d, { recursive: true, force: true });
}

// THE PORT TAKEN IN THE GAP (主开发 r7172, lane bl-ci — test-opencode-serve@UTC red once at the B-1747 second dry, leg ④'s
// «a dead record → spawn … adopted once healthy»): the locator (freePort) closes the port it probed before it spawns, and the
// stand-in listens on it after its boot delay; on a machine running many suites another process held it in between, the
// stand-in's listen failed unhandled and it exited 1 («opencode serve exited (code 1)»). PLACED here: the spawn hands the port
// to a holder of this suite's own BEFORE the stand-in starts, and lets it go only when the stand-in has said what it met (a fact,
// never a clock). The stand-in listens again and says so; RED (today's stand-in: ONE try, MOCK_OPENCODE_LISTEN_TRIES=1): the same
// placed stall ends the serve and the locator adopts nothing.
console.log('— ④b a port taken in the gap');
async function takenGap(tries) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-gap-')), said = [];
  const scene = { held: false, released: false, spawns: 0 };
  const spawnHeld = (cmd, args, opts) => {
    scene.spawns++;
    const port = Number(args[args.indexOf('--port') + 1]);
    const holder = net.createServer();
    holder.once('listening', () => { scene.held = true; });
    holder.on('connection', (s) => s.destroy());   // the locator's health probe may reach the holder: refused at once, so close() ends
    holder.once('error', (e) => { said.push(`(the holder could not take port ${port}: ${e.code})`); });
    holder.listen(port, '127.0.0.1');   // an IP literal: bound in this very call, before the stand-in exists
    let going = false;
    const release = () => { if (going) return; going = true; holder.close(() => { scene.released = true; }); };
    const ch = spawn(process.execPath, [MOCK, ...args], { ...opts, stdio: ['ignore', 'ignore', 'pipe'], detached: false, env: { ...process.env, ...(opts.env || {}) } });
    ch.stderr.on('data', (d) => { said.push(String(d)); if (/is taken|failed/.test(said.join(''))) release(); });
    ch.once('exit', release);
    setTimeout(release, 6000).unref();   // a bound, never the scene's premise
    children.add(ch);
    return ch;
  };
  const loc = serve.createServeLocator({ dataDir: dir, command: () => 'opencode', log: null, spawnImpl: spawnHeld, env: () => (tries ? { MOCK_OPENCODE_LISTEN_TRIES: String(tries) } : {}), bootTimeoutMs: 8000 });
  const c = await loc.ensure().catch(() => null);
  const healthy = !!c && (await c.health().catch(() => ({}))).healthy === true;
  const st = loc.state();
  loc.stop();
  return { healthy, source: st.source, lastError: st.lastError, ...scene, said: said.join('').trim() };
}
// THE PREMISE IS FORMED OR THE SCENE LEAVES BY NAME (主开发 r7478 — test-opencode-serve@UTC red once in run 16b8080f2-20261202043025-both:
// «(the holder could not take port 41781: EADDRINUSE)» — another process took the port before the holder): a scene whose holder lost
// the race is formed again on a fresh port, at most four tries, each said; one never formed is a NAMED skip the gate counts — never
// a red on a lost race, never a pass
async function formedGap(tries, run = takenGap) {   // `run`: the scene (a seam for the control below)
  const lost = [];
  for (let i = 1; i <= 4; i++) { const r = await run(tries); if (r.held) return { ...r, attempts: i, lost }; lost.push(r.said); }
  return { unformed: true, attempts: 4, lost };
}
const unformedSkip = (what, r) => console.log(`  – ④b ${what} SKIPPED: its premise did not form in ${r.attempts} tries — the holder lost every port race (${r.lost.join(' · ').slice(0, 300)})`);
{
  const gap = await formedGap(null);
  if (gap.unformed) unformedSkip('a port taken in the gap (held by the spawn, placed)', gap);
  else ok(`a port taken in the gap (held by the spawn, placed; formed at try ${gap.attempts}): the stand-in listens again, SAYS SO, and the locator adopts it healthy`, gateOf(gap.held) && gateOf(gap.released) && gateOf(gap.healthy) && gap.source === 'spawned' && verdictOf(/port \d+ is taken \(EADDRINUSE\) — listening again in 100 ms \(try 2 of 50\)/.test(gap.said)), gap);
  const red = await formedGap(1);
  if (red.unformed) unformedSkip('its RED (today\'s stand-in, one try)', red);
  else ok(`RED (today's stand-in, one try; formed at try ${red.attempts}): the same placed stall ends the serve — the locator adopts nothing, the exit and its cause said`, gateOf(red.held) && !red.healthy && gateOf(/exited \(code 1\)/.test(String(red.lastError))) && verdictOf(/listen on port \d+ failed \(EADDRINUSE\) after 1 of 1 tries/.test(red.said)), red);
  // CONTROL (r7478): the loop itself, over a scene whose holder LOSES every race and one that wins at its second try — unformed is said by
  // name with the holder's own error (never judged, never a red); a scene formed late is judged as formed
  const lose = async () => ({ held: false, said: '(the holder could not take port 4242: EADDRINUSE)' });
  let k = 0; const lateWin = async () => (++k < 2 ? lose() : { held: true, said: '' });
  const never = await formedGap(null, lose), late = await formedGap(null, lateWin);
  ok(`CONTROL: a scene whose holder loses every port race is UNFORMED after ${never.attempts} tries, each loss said (${never.lost.length}); one that wins at its second try is formed at try ${late.attempts}`,
    never.unformed === true && never.attempts === 4 && never.lost.length === 4 && never.lost.every((l) => /could not take port \d+: EADDRINUSE/.test(l)) && !late.unformed && late.attempts === 2 && late.lost.length === 1, { never, late });
}

console.log('— ⑤ serve-backed reader + the harness store contract');
{
  const mock = await startMockServe();
  const locator = { client: async () => new serve.OpencodeServeClient(mock.url), ensure: async () => new serve.OpencodeServeClient(mock.url), state: () => ({ installed: true, ready: true, parked: false, caps: { fork: true }, version: '1.18.29' }), invalidate() { }, stop() { }, command: () => '/x' };
  const facts = serve.install({ locator });
  const h = require(path.join(REPO, 'src/harnesses/opencode.js'));
  ok('descriptor store: discover/createReader/forkSession/no forkChain/locate(null)/SessionMessages', typeof h.store.discover === 'function' && typeof h.store.createReader === 'function' && typeof h.store.forkSession === 'function' && !('forkChain' in h.store) && h.store.locate('ses_a1', '/x') === null);
  const entries = await h.store.discover({ activeSessions: new Map() });
  ok('descriptor discover reads the INSTALLED facts (4 entries)', entries.length === 4 && verdictOf(entries.every((e) => e.backend === 'opencode')));
  const rd = h.store.createReader({ backend: 'opencode', backendSessionId: 'ses_a1', cwd: '/work/alpha', buffer: '' }, undefined, { buffersDir: os.tmpdir(), live: false });
  ok('the STOPPED (synthetic) shape: a serve-backed reader, empty until prepare()', rd instanceof serve.OpencodeServeSessionMessages && rd.source === 'serve' && rd.total === 0 && rd.chatStatus() === null);
  await rd.prepare();
  ok('prepare(): raw/tail/slice/chatStatus/taskState rebuilt from the serve', rd.total > 10 && rd.raw()[0].kind === 'session' && rd.tail(1)[0].kind === 'user' && rd.slice(0, 1)[0].how === 'serve' && rd.chatStatus()?.model === 'deepseek/deepseek-v4' && rd.chatStatus().permissionMode === 'plan' && rd.taskState().todos.length === 0 && rd.isStreaming === false, rd.chatStatus());
  const journal = JSON.stringify({ ts: 'x', type: 'acp', kind: 'user', msgId: 'live1', content: [{ type: 'text', text: 'from the journal' }] }) + '\n';
  const liveRd = h.store.createReader({ backend: 'opencode', backendSessionId: 'ses_a1', buffer: journal }, 'w1', { buffersDir: os.tmpdir(), live: true });
  await liveRd.prepare();
  ok('a LIVE session reads its wrapper journal, never the serve (prepare is a no-op)', liveRd.source === 'journal' && liveRd.total === 1 && liveRd.raw()[0].msgId === 'live1');
  const liveEmpty = h.store.createReader({ backend: 'opencode', backendSessionId: 'ses_a1', buffer: '' }, 'w1', { buffersDir: os.tmpdir(), live: true });
  await liveEmpty.prepare();
  ok('a live session with an EMPTY journal (just spawned, replay pending) stays on the journal — the wrapper\'s session/load replay must not be doubled by a serve read', liveEmpty.source === 'journal' && liveEmpty.total === 0);
  ok('forkSession through the descriptor', (await h.store.forkSession('ses_a2', { cwd: '/work/alpha/sub' })).id === 'ses_a2_fork1');
  ok('unavailableReason/serveState are exposed for user-action errors', typeof h.store.unavailableReason() === 'string' && h.store.serveState().ready === true);
  await mock.close(); facts.invalidate();
  const rd2 = h.store.createReader({ backend: 'opencode', backendSessionId: 'ses_a1', buffer: '' }, undefined, { live: false });
  let er = null; try { await rd2.prepare(); } catch (e) { er = e; }
  ok('serve down while a user opens a stopped conversation → prepare() throws (LOUD, reaches the route error)', er instanceof serve.OpencodeServeError && verdictOf(/could not be read/.test(er.message)), er?.message);
  serve.uninstall();
  let en = null; try { await h.store.forkSession('ses_a1'); } catch (e) { en = e; }
  ok('uninstalled (no cli-env wiring, e.g. a bare require): discover [] silently, fork says not configured', (await h.store.discover({})).length === 0 && verdictOf(/not configured/.test(en?.message)));
}

console.log('— ⑥ caps verdict');
{
  const h = require(path.join(REPO, 'src/harnesses/opencode.js'));
  // The source pin asserts what the opencode ROW DECLARES, not the byte layout
  // of one line (the bd2289f2 lesson, repeated): the §2.13 caps收口 appended
  // forkAtMessage/review/renameWriteback to that same line, and an adjacency
  // regex went red on the reflow while every fact it meant to pin was still
  // true. Row-scoped, so a `fork: true` anywhere ELSE in the file cannot
  // satisfy it either.
  const capsSrc = read('src/backend-caps.js');
  const rowOf = (src, id) => { const i = src.indexOf(`\n  ${id}: {`); if (i < 0) return ''; const e = src.indexOf('\n  },', i); return e < 0 ? '' : src.slice(i, e); };
  const ocRow = rowOf(capsSrc, 'opencode');
  ok('shipped verdict: capsOf(opencode).fork is false until the serve OpenAPI proves it (row-scoped source pin, layout-independent)',
    capsOf('opencode').fork === false && gateOf(/\bfork: false\b/.test(ocRow)) && verdictOf(/streamProtocol: 'acp-events'/.test(ocRow)), ocRow.slice(0, 200));
  ok('…NEGATIVE CONTROL: the row extractor is bounded and the pin catches a flipped declaration (a `fork: true` planted in the row fails; the claude row is a different row)',
    gateOf(/\bfork: true\b/.test(ocRow.replace('fork: false', 'fork: true'))) && !/streamProtocol: 'acp-events'/.test(rowOf(capsSrc, 'claude')) && rowOf(capsSrc, 'nosuch') === '');
  ok('setVerifiedCap flips the SAME row object the descriptor holds', setVerifiedCap('opencode', 'fork', true) === true && capsOf('opencode').fork === true && h.caps === capsOf('opencode') && h.caps.fork === true && BACKEND_CAPS.opencode.fork === true);
  ok('setVerifiedCap refuses an unknown backend or key (returns false, no row grows)', setVerifiedCap('gemini', 'fork', true) === false && setVerifiedCap('claude', 'nope', 1) === false && !('nope' in BACKEND_CAPS.claude));
  setVerifiedCap('opencode', 'fork', false);
}

console.log('— ⑦ wiring pins');
{
  const ce = read('src/server/cli-env.js');
  ok('cli-env installs the locator ONCE: data dir, resolved opencode command, agentEnv, stopOnExit, caps verdict + harness-caps-updated broadcast', gateOf(/const opencodeServeModule = require\('\.\.\/opencode-serve'\);/.test(ce)) && gateOf(/opencodeServeModule\.install\(\{/.test(ce)) && gateOf(/command: \(\) => ACP_COMMANDS\.opencode \|\| null/.test(ce)) && gateOf(/env: \(\) => require\('\.\.\/ws-handler'\)\.agentEnv\(\)/.test(ce)) && gateOf(/stopOnExit: true/.test(ce)) && gateOf(/setVerifiedCap\('opencode', 'fork', !!caps\.fork\)/.test(ce)) && gateOf(/type: 'harness-caps-updated', backend: 'opencode', caps: \{ fork: !!caps\.fork \}/.test(ce)) && verdictOf(/dataDir: path\.join\(rootDir, 'data'\)/.test(ce)));
  ok('autostart is DECIDED ONCE in the shared module (env override > the plugin record) and cli-env only wires the plugin half through a function, so enabling takes effect without a restart', gateOf(/opencodeServeModule\.decideAutostart\(\{/.test(ce)) && gateOf(/pluginWantsUp: .*getPlugins\(\)\?\.wantsServiceUp\?\.\(opencodeServeModule\.SERVICE_PLUGIN_ID\)/.test(ce)) && gateOf(/autostart: opencodeServeAutostart,/.test(ce)) && !/process\.env\.VIBESPACE_SKIP_AGENT_HOOKS/.test(ce) && !/getSetting\(/.test(ce));
  ok('the REMOVED setting is gone everywhere (schema, docs table, readers) — a stored value is ignored silently, no migration', !/opencodeServeAutostart/.test(read('src/lib/settings-schema.js')) && !/\| `agents\.opencodeServeAutostart`/.test(read('docs/settings.md')) && !/opencodeServeAutostart/.test(read('src/opencode-serve.js')) && !/opencodeServeAutostart/.test(read('server.js')));
  ok('cli-env feeds the guard: telemetry record + the parked/runaway state PUSHED as harness-store-updated, and harnessAvailability carries storeReason', gateOf(/telemetry: \(ev\) => \{ try \{ getTelemetry\(\)\?\.record\(\{ kind: 'event', \.\.\.ev \}\); \} catch \{ \} \}/.test(ce)) && gateOf(/type: 'harness-store-updated', backend: 'opencode', parked: !!st\.parked/.test(ce)) && gateOf(/const failed = storeFailureReason\(h\);\n\s*if \(failed\) row\.storeReason = failed;/.test(ce)) && verdictOf(/if \(!s \|\| !s\.parked\) return null;/.test(ce)));
  ok('server.js passes the lazy telemetry + plugins getters (both singletons are defined BELOW the cli-env create — the lost-binding class)', verdictOf(/getTelemetry: \(\) => \{ try \{ return telemetry; \} catch \{ return null; \} \}, getPlugins: \(\) => \{ try \{ return plugins; \} catch \{ return null; \} \}/.test(read('server.js'))));
  ok('app.js surfaces a parked/runaway harness store: BACKEND_META.storeReason from /api/home AND a toast on the live harness-store-updated push (no silent failure)', gateOf(/msg\.type !== 'harness-store-updated'/.test(read('src/lib/app.js'))) && gateOf(/BACKEND_META\[msg\.backend\]\.storeReason = msg\.reason \|\| null;/.test(read('src/lib/app.js'))) && gateOf(/showToast\(`\$\{BACKEND_META\[msg\.backend\]\.label \|\| msg\.backend\}: \$\{msg\.reason\}`, \{ type: 'error' \}\)/.test(read('src/lib/app.js'))) && verdictOf(/BACKEND_META\[h\.id\]\.storeReason = h\.storeReason \|\| null;/.test(read('src/lib/app.js'))));
  // 2026-09-13: the /proc sample is cli-identity.procSample (ONE reader shared
  // with the desktop-app keeper) and the five bounds live in src/keeper-limits.js
  // (the ONE constants home every keeper reads) — the pin follows the numbers.
  ok('the runaway guard is REAL in the shipped module: /proc sampling (cli-identity.procSample, memory = PSS via smaps_rollup), the ONE verdict (src/runaway-guard.js), the CPU/memory bounds from keeper-limits, the once-an-hour respawn floor, and telemetry opencode-serve-runaway', gateOf(/cliIdentity\.procSample\(pid, \{ memory: true \}\)/.test(read('src/opencode-serve.js'))) && gateOf(/RG\.resourceVerdict\(/.test(read('src/opencode-serve.js'))) && gateOf(/\/stat`/.test(read('src/cli-identity.js'))) && gateOf(/smaps_rollup/.test(read('src/cli-identity.js'))) && gateOf(/require\('\.\/keeper-limits'\)/.test(read('src/opencode-serve.js'))) && gateOf(/GUARD_CPU_PCT = 150/.test(read('src/keeper-limits.js'))) && gateOf(/GUARD_MEM_BYTES = 2 \* 1024 \* 1024 \* 1024/.test(read('src/keeper-limits.js'))) && gateOf(/RUNAWAY_COOLDOWN_MS = 60 \* 60 \* 1000/.test(read('src/keeper-limits.js'))) && verdictOf(/name: 'opencode-serve-runaway'/.test(read('src/opencode-serve.js'))));
  ok('the discovery path may NEVER call the instance-booting v2 per-session family (2.369.42) — the module contains no such request', !/\/api\/session\/\$\{encodeURIComponent\(id\)\}/.test(read('src/opencode-serve.js')) && verdictOf(/THE NAMING LOOKUP MUST STAY ON THE v1 ROUTE/.test(read('src/opencode-serve.js'))));
  ok('the serve is spawned from the isolated data/opencode-serve/cwd, never os.homedir() as the default', gateOf(/cwd: state\.cwd \|\| cwd \|\| os\.homedir\(\)/.test(read('src/opencode-serve.js'))) && verdictOf(/function serveCwdPath\(dataDir\) \{ return path\.join\(dataDir, 'opencode-serve', 'cwd'\); \}/.test(read('src/opencode-serve.js'))));
  ok('harnessAvailability carries the verified caps for ACP harnesses only', verdictOf(/\.\.\.\(h\.acp \? \{ caps: \{ fork: !!capsOf\(h\.id\)\.fork \} \} : \{\}\)/.test(ce)));
  ok('server.js hands the broadcaster to cli-env (no new line — the size ratchet)', gateOf(/refreshHarnessModels: \(\.\.\.a\) => refreshHarnessModels\(\.\.\.a\), broadcast: \(m\) => bcastAll\(m\)/.test(read('server.js'))) && read('server.js').split('\n').length - 1 <= 2100);
  const mw = read('src/server/mounts-plugins-wiring.js');
  ok('createSessionMessages dispatches store.createReader WITH the live fact (activeSessions membership) — and, B-54e3 the kept head (主开发 r14502), the ring word and a whole reader\'s head words — SessionMessages stays the fallback', gateOf(/typeof h\?\.store\?\.createReader === 'function'/.test(mw)) && gateOf(/for \(const s of activeSessions\.values\(\)\) if \(s === session\) \{ live = true; break; \}/.test(mw)) && gateOf(/h\.store\.createReader\(session, sessionId, \{ buffersDir: BUFFERS_DIR, live, ringOnly, \.\.\.require\('\.\/journal-head\.js'\)\.readerWords\(h\.store, session, sessionId, \{ buffersDir: BUFFERS_DIR, ringOnly, active: \(id\) => activeSessions\.has\(id\) \}\) \}\)/.test(mw)) && verdictOf(/h\?\.store\?\.SessionMessages\) return new h\.store\.SessionMessages/.test(mw)));
  const ts = read('src/transcript-service.js');
  ok('transcript-service awaits sm.prepare() on all three reader sites (view/status/taskState)', (ts.match(/if \(typeof sm\.prepare === 'function'(?: && !sm\.prepareIsOwn)?\) await sm\.prepare\(\);/g) || []).length === 3);
  const rt = (read('src/routes/sessions.js').split("\n  router.get('/api/session-messages', async (req, res) => {\n")[1] || '').split('\n  router.')[0];   // the route's own text, as long as it is, to the next route
  ok('/api/session-messages catches a reader refusal and ANSWERS (404 unknown conversation / 502 unreachable store) — an uncaught async throw was a hung request (the HTTP probe caught it)', verdictOf(/^[\s\S]*?\n    try \{[\s\S]*\n    \} catch \(e\) \{\n[\s\S]*\n      res\.status\(\[404, 409\]\.includes\(e\?\.status\) \? e\.status : 502\)\.json\(\{ error: e\?\.message \|\| String\(e\), code: e\?\.code \|\| 'transcript-error' \}\)/.test(rt)));
  const wc = read('src/ws-create.js');
  const mint = wc.indexOf("typeof harnessOf(backend).store?.forkSession === 'function'"), build = wc.indexOf('const sessionSpec = adapter.buildSessionArgs({');
  ok('ws-create mints the store fork BEFORE buildSessionArgs, resumes the forked id, refuses loudly on failure', mint > 0 && build > mint && gateOf(/require\('\.\/harnesses'\)/.test(wc)) && gateOf(/data\.fork && data\.resume && data\.resumeId && !data\.hostId/.test(wc)) && gateOf(/data\.resumeId = forked\.id;/.test(wc)) && gateOf(/code: 'fork-failed', message: `Fork failed: \$\{e\.message\}`/.test(wc)) && verdictOf(/forkSession\(data\.resumeId, \{ cwd \}\)/.test(wc)));
  const app = read('src/lib/app.js');
  ok('app.js merges verified caps from /api/home and the live harness-caps-updated broadcast (then re-renders the sidebar)', gateOf(/if \(h\.caps && BACKEND_META\[h\.id\]\?\.caps\) Object\.assign\(BACKEND_META\[h\.id\]\.caps, h\.caps\);/.test(app)) && gateOf(/msg\.type !== 'harness-caps-updated'/.test(app)) && gateOf(/Object\.assign\(BACKEND_META\[msg\.backend\]\.caps, msg\.caps\);/.test(app)) && verdictOf(/this\.sidebar\?\._render\?\.\(\);/.test(app)));
  ok('the sidebar Fork row + fork command gate on META caps (no id list)', verdictOf(/when: \(c\) => !!backendFeatureCaps\(c\.s\.backend \|\| 'claude'\)\.fork/.test(read('src/lib/session-card.js'))));
  ok('backend-caps exports setVerifiedCap (PURE setter, in-place row mutation)', gateOf(/function setVerifiedCap\(backend, key, value\)/.test(read('src/backend-caps.js'))) && verdictOf(/module\.exports = \{[^}]*\bsetVerifiedCap\b[^}]*\};/.test(read('src/backend-caps.js'))));
  ok('test-architecture places src/opencode-serve.js in SHARED; ci.mjs runs this suite', gateOf(/SHARED = new Set\(\[[\s\S]*?'src\/opencode-serve\.js'[\s\S]*?\]\);/.test(read('scripts/test-architecture.mjs'))) && verdictOf(/'test-opencode-serve'/.test(read('scripts/ci.mjs'))));
  const oc = read('src/opencode-serve.js');
  ok('opencode-serve talks to 127.0.0.1 only, never a vendor host, never a secret in argv', gateOf(/http:\/\/127\.0\.0\.1:\$\{port\}/.test(oc)) && gateOf(/'--hostname', '127\.0\.0\.1'/.test(oc)) && !/api\.anthropic\.com|api\.openai\.com|Bearer sk-/.test(oc) && !/OPENCODE_SERVER_PASSWORD.*args/.test(oc));
  ok('the record is written atomically through the device\'s one door (B-574d: one sync of its temp, then its name) and the serve is spawned detached with ignored stdio under the caller env, with its word', gateOf(/DFILE\.writeDurable\(\{ file, tmp: /.test(oc)) && gateOf(/stdio: 'ignore', detached: true/.test(oc)) && verdictOf(/const e0 = env\(\) \|\| \{\}/.test(oc) && /env: \{ \.\.\.e0, \[OWN_WORD\.names\[0\]\]: word, /.test(oc)));
  ok('docs: kb-file-structure essay + design S9 row + its INDEX-head line', gateOf(/src\/opencode-serve\.js — /.test(read('docs/kb-file-structure.md'))) && gateOf(/\| S9 ✅/.test(read('docs/design-harness-plugins.md'))) && verdictOf(/opencode-serve\.js — /.test(indexHead('docs/kb-file-structure.md'))));
  ok('the manual live script exists', verdictOf(fs.existsSync(path.join(REPO, 'scripts/dev/opencode-serve-live.mjs'))));
}


// ── ⑨ verifier round on the runaway fix (2.369.50 follow-ups) ──
{
  // (a) a deterministic naming refusal (too-large / 404) is PERMANENT — never re-asked every 60s
  let calls = 0; let t9 = 5_000_000; const clock9 = () => t9;
  const c9 = {
    async listAllSessions() { return [{ id: 'ses_big', title: 'Big one', time: { created: 1, updated: 2 }, directory: '/w/big', version: '1.18.29' }]; },
    async firstUserMessage() { calls++; throw new serve.OpencodeServeError('GET /session/ses_big/message response exceeded 1048576 bytes', { code: 'too-large' }); },
    async listMessages() { return []; },
  };
  const loc9 = { client: async () => c9, ensure: async () => c9, state: () => ({ installed: true, ready: true, parked: false, autostart: true, caps: { fork: false } }), invalidate() { }, stop() { }, command: () => '/x/opencode' };
  const f9 = serve.createFacts(loc9, { now: clock9 });
  await f9.discover({ activeSessions: new Map() }); await new Promise((r) => setTimeout(r, 30));
  const c1 = calls;
  t9 += serve.LIST_CACHE_MS + 61_000; await f9.discover({ activeSessions: new Map() }); await new Promise((r) => setTimeout(r, 30));
  t9 += serve.LIST_CACHE_MS + 61_000; await f9.discover({ activeSessions: new Map() }); await new Promise((r) => setTimeout(r, 30));
  ok('a too-large naming refusal is terminal: ONE firstUserMessage call, never re-requested after NAME_RETRY_MS (the forever-poke pattern on a cheaper route)', c1 === 1 && calls === 1, { c1, calls });
  // (b) ensureServeCwd trusts a REPO, not a bare .git entry (a died git init / a backup without .git contents)
  const dd = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-cwd-'));
  const cwd9 = serve.serveCwdPath(dd); fs.mkdirSync(cwd9, { recursive: true }); fs.mkdirSync(path.join(cwd9, '.git'));
  const r9 = await serve.ensureServeCwd(dd, {});
  ok('a bare .git entry is re-initialised into a real repo (HEAD exists) so OpenCode\'s upward walk stops there', r9.isolated === true && verdictOf(fs.existsSync(path.join(cwd9, '.git', 'HEAD'))), r9);
  fs.rmSync(dd, { recursive: true, force: true });
  const src9 = fs.readFileSync(path.join(REPO, 'src/opencode-serve.js'), 'utf8');
  ok('the reuse-safety cwd shortcut only applies when OUR cwd is a VERIFIED repo (state.cwdIsolated === true)', verdictOf(/state\.cwdIsolated === true && state\.cwd && rec\.cwd/.test(src9)));
  const ce9 = fs.readFileSync(path.join(REPO, 'src/server/cli-env.js'), 'utf8');
  // NARROWED (2026-09-07 follow-up): "unavailable" is not "broken". The old
  // `!ready && autostart === false` half became TRUE for every default-off
  // instance once the service turned into an opt-in plugin, and app.js toasts
  // a red error for every reason /api/home carries. Only a PARK is a failure;
  // the deliberately-off case rides `row.service` + the passive sidebar row.
  const { storeFailureReason: sfr9 } = require(path.join(REPO, 'src/server/cli-env.js'));
  ok('harnessAvailability reports a store reason only when the store actually FAILED (parked/runaway) — a reused healthy serve is never called "not running", and neither is a service that is simply off', gateOf(/if \(!s \|\| !s\.parked\) return null;/.test(ce9)) && !/autostart === false/.test(ce9)
    && sfr9({ store: { serveState: () => ({ parked: true }), unavailableReason: () => 'parked after 5 crashes' } }) === 'parked after 5 crashes'
    && sfr9({ store: { serveState: () => ({ ready: false, autostart: false }), unavailableReason: () => 'off' } }) === null);
}
// ── B-460d's REMAINDER, THE OpenCode SERVE (lane login-request-card, 主开发 r1362 (2)): the serve STARTS below the hub — the ONE
// start verdict, composed by the ONE composer, in front of its spawn — so every terminal and every turn it runs inherits it. A
// STAND-IN `opencode` (this suite's mock serve behind a script): UNPROVEN ON THE REAL PROGRAM (none on the box or the test machines).
console.log('— B-460d: the OpenCode serve starts below the hub (a stand-in program — unproven on the real program)');
{
  const SPRI = require(path.join(REPO, 'src/server/spawn-priority.js')), LINE = require(path.join(REPO, 'src/spawn/line.js'));
  const pri = SPRI.priorityFor({});
  ok('SETUP: this machine has a nice program (the hub\'s own look) — the step can be read back (Linux by premise: the step is read back from /proc)', !!pri.priority && process.platform === 'linux', { pri, platform: process.platform });
  const dirN = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-nice-')), standin = path.join(dirN, 'opencode');
  fs.writeFileSync(standin, `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(MOCK)} "$@"\n`, { mode: 0o755 });
  const spawned = [];
  const spawnReal = (cmd, args, opts) => { spawned.push({ cmd, args }); const ch = spawn(cmd, args, { ...opts, stdio: 'ignore', detached: false }); children.add(ch); return ch; };
  const prefix = () => ({ argv: LINE.priorityArgv(pri.priority), fact: pri.fact });
  const locN = serve.createServeLocator({ dataDir: dirN, command: standin, log: null, spawnImpl: spawnReal, env: () => ({ ...process.env, MOCK_OPENCODE_NO_FORK: '1' }), bootTimeoutMs: 15000, startPrefix: prefix });
  const cN = await locN.ensure();
  const pidN = locN.state().pid, want = Math.min(19, os.getPriority() + 5);
  const niceOf = (pid) => { try { return Number(fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' ')[16]); } catch { return null; } };
  const gotNice = niceOf(pidN), factN = locN.state().cpuNice;
  ok('THE SERVE STARTS BELOW THE HUB: its spawn is `<the hub\'s nice> -n 5 <opencode> serve …` and the serve\'s own process runs at the hub\'s niceness + 5 (read back from /proc — everything it starts inherits it); a serve this process started states {by: 5}',
    !!cN && spawned.length === 1 && spawned[0].cmd === (pri.priority && pri.priority.nice) && JSON.stringify(spawned[0].args.slice(0, 4)) === JSON.stringify(['-n', '5', standin, 'serve']) && gotNice === want && gateOf(factN) && factN.by === 5,
    { spawned, gotNice, want, factN });
  // THE SERVE TERMINAL'S FACT, END TO END (the round's should, lens 3): ws-create's OWN ocServeFact — its source text, run — over
  // this serve's REAL facts (createFacts over this locator); RED: the same expression with the facts' key renamed reads null
  const WSC0 = read('src/ws-create.js'), OCF_A = 'const ocServeFact = () => ', i1 = WSC0.indexOf(OCF_A), OCF = i1 < 0 ? '' : WSC0.slice(i1 + OCF_A.length, WSC0.indexOf(';\n', i1));
  const ocFactOver = (factsObj, expr = OCF) => { try { return new Function('SPRI', 'require', `return (() => ${expr})();`)(SPRI, (m) => (m === './opencode-serve' ? { facts: () => factsObj } : require(m))); } catch (e) { return { threw: e.message }; } };
  const FN = serve.createFacts(locN, { log: null });
  const termFact = ocFactOver(FN), termNone = ocFactOver(null);
  ok('THE SERVE TERMINAL\'S FACT, END TO END: ws-create\'s own ocServeFact (its source, run) over this serve\'s real facts states {by: 5}; no serve installed ⇒ null', !!OCF && JSON.stringify(termFact) === '{"by":5}' && termNone === null, { OCF: OCF.slice(0, 120), termFact, termNone });
  const termCut = OCF ? ocFactOver(FN, anchored(OCF, '?.locator?.', '?.loc?.', 'the facts key renamed')) : 'no expression';
  ok('RED CONTROL (the facts\' key renamed, in a copy of the expression): the serve terminal\'s fact reads null — the leg above is red on it', termCut === null, termCut);
  locN.stop();
  // the person's setting governs it: off ⇒ the release's argv and the fact «off»
  const dirF = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-nice-')), captF = [];
  const off = () => { const p = SPRI.priorityFor({ serverSetting: (k) => (k === SPRI.SETTING ? false : undefined) }); return { argv: LINE.priorityArgv(p.priority), fact: p.fact }; };
  const locF = serve.createServeLocator({ dataDir: dirF, command: 'opencode', log: null, spawnImpl: (cmd, args) => { captF.push({ cmd, args }); throw new Error('captured'); }, startPrefix: off });
  await locF.ensure().catch(() => null);
  // THE DEVICE with NO start handed (an older hub, the setting off, a machine with no program): the release's argv, byte for byte;
  // nothing claimed — B-460d's last part (r4369): its install hands the start the hub LAST sent (`startPrefix: () => ocStart`)
  const dirD = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-nice-')), captD = [];
  const locD = serve.createServeLocator({ dataDir: dirD, command: 'opencode', log: null, spawnImpl: (cmd, args) => { captD.push({ cmd, args }); throw new Error('captured'); } });
  await locD.ensure().catch(() => null);
  const REL = (a) => JSON.stringify((a || []).map((x, i) => (i === 2 ? '<port>' : x)));
  const AGD = read('src/agentd/agentd.js'), i0 = AGD.indexOf('ocFacts = oc.install({'), block = i0 < 0 ? '' : AGD.slice(i0, AGD.indexOf('});', i0));
  ok('THE DEVICE\'S CALL with no start handed: the spawn is the release\'s, byte for byte (`opencode serve --port <p> --hostname 127.0.0.1 --log-level WARN`) and nothing is claimed; the setting OFF on the hub gives the same argv',
    captD.length >= 1 && captD[0].cmd === 'opencode' && REL(captD[0].args) === JSON.stringify(['serve', '--port', '<port>', '--hostname', '127.0.0.1', '--log-level', 'WARN']) && locD.state().cpuNice === null
      && captF.length >= 1 && captF[0].cmd === 'opencode' && REL(captF[0].args) === REL(captD[0].args),
    { captD, captF });
  // B-460d's last part (主开发 r4369): A PAIRED MACHINE's SERVE STARTS BELOW ITS AGENT by the ONE verdict its conversations take —
  // the hub composes it (opencode-access serveStartFor: devicePriorityFor fed THAT machine's hello, line.js priorityArgv), hands it
  // with the op (hosts.opencodeOp → the client's `start`), and the device takes it only as its OWN program (nice-program serveStartOf)
  {
    const NP = require(path.join(REPO, 'src/nice-program.js')), OA = require(path.join(REPO, 'src/server/opencode-access.js'));
    const ON = (k) => (k === SPRI.SETTING ? true : undefined), OFF = (k) => (k === SPRI.SETTING ? false : undefined);
    const NICE = '/usr/bin/nice', HELLO = { nicePath: NICE, platform: 'linux' }, MACH = { id: 'h-box', deviceId: 'd-box', name: 'Box' };
    const quiet = { warn() { } };
    const st = OA.serveStartFor({ serverSetting: ON, hello: HELLO, machine: MACH });
    const none = [OA.serveStartFor({ serverSetting: OFF, hello: HELLO, machine: MACH }), OA.serveStartFor({ serverSetting: ON, hello: { platform: 'linux' }, machine: MACH }), OA.serveStartFor({ serverSetting: ON, hello: { nicePath: NICE, platform: 'win32' }, machine: MACH }), OA.serveStartFor({ hello: HELLO, machine: MACH })];
    ok('B-460d last part: THE HUB\'s COMPOSITION for a paired machine — the ONE verdict (devicePriorityFor, fed its hello nicePath) composed by priorityArgv → [<its nice>, -n, 5] with the fact {by: 5}; the setting off, an agent that states no program, a Windows agent, no setting reader ⇒ none (the release\'s start)',
      !!st && JSON.stringify(st.argv) === JSON.stringify([NICE, '-n', '5']) && gateOf(st.fact) && st.fact.by === 5 && verdictOf(none.every((x) => x === null)), { st, none });
    const took = NP.serveStartOf(st, NICE);
    const refused = [NP.serveStartOf(st, '/bin/nice'), NP.serveStartOf({ argv: ['/tmp/nice', '-n', '5'] }, '/tmp/x'), NP.serveStartOf({ argv: [NICE, '-n', '0'] }, NICE), NP.serveStartOf({ argv: [NICE, '-n', '20'] }, NICE), NP.serveStartOf({ argv: [NICE, '-n', 5] }, NICE), NP.serveStartOf({ argv: [NICE, '-n', '5', 'x'] }, NICE), NP.serveStartOf({ argv: [NICE, '-n', '5x'] }, NICE), NP.serveStartOf(null, NICE), NP.serveStartOf(st, null),
      NP.serveStartOf({ argv: [NICE, '-n', '-5'] }, NICE), NP.serveStartOf({ argv: [NICE, '-n', '05'] }, NICE), NP.serveStartOf({}, NICE), NP.serveStartOf({ fact: { by: 5 } }, NICE), NP.serveStartOf(st, '')];   // r4422 (2): a negative step, a leading zero, no argv, an empty program on the device
    ok('B-460d last part: THE DEVICE TAKES IT ONLY AS ITS OWN PROGRAM (serveStartOf): the hub\'s composition → the same argv and a fact built from its step; another program, a step of 0 / 20 / −5 / «05» / a number / «5x», more words, an object with no argv, none handed, a machine with no program or an empty one ⇒ none',
      !!took && JSON.stringify(took.argv) === JSON.stringify(st.argv) && took.fact.by === 5 && verdictOf(refused.every((x) => x === null)), { took, refused: refused.map((x) => x === null) });
    // the device's serve, started with what it took: below its agent (the step in front), the fact said
    const dirP = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-nice-')), captP = [];
    const locP = serve.createServeLocator({ dataDir: dirP, command: 'opencode', log: null, spawnImpl: (cmd, args) => { captP.push({ cmd, args }); throw new Error('captured'); }, startPrefix: () => took });
    await locP.ensure().catch(() => null);
    fs.rmSync(dirP, { recursive: true, force: true });
    ok('B-460d last part: the device\'s serve started with that start runs BELOW its agent: `<its nice> -n 5 opencode serve …`',
      captP.length >= 1 && captP[0].cmd === NICE && JSON.stringify(captP[0].args.slice(0, 4)) === JSON.stringify(['-n', '5', 'opencode', 'serve']), captP[0]);
    // THE ROAD: opencode-access hands a startOf to hosts.opencodeOp; the rung hands its answer to the client; the client sends it
    const OPN = require(path.join(REPO, 'src/opencode-remote.js')).OPENCODE_OP_NAMES.find((n) => !OA.LOCAL_ONLY_OPS.has(n));
    let gotOpts = null;
    const layer = OA.create({ hosts: { opencodeOp: async (h, op, params, opts) => { gotOpts = opts; return {}; } }, serverSetting: ON, log: quiet });
    await layer.call('h-box', OPN, {}).catch(() => null);
    const viaLayer = gotOpts && typeof gotOpts.startOf === 'function' ? gotOpts.startOf(HELLO, MACH) : null;
    const { HostManager } = require(path.join(REPO, 'src/hosts.js'));
    let seen = null;
    const dm = { helloInfo: () => HELLO, opencodeServe: async (op, params, opts) => { seen = opts; return { ok: true } } };
    const fakeHosts = { get: () => ({ id: 'h-box', transport: 'dial' }), dataPlaneOn: () => false, deviceBounded: async () => dm };
    await HostManager.prototype.opencodeOp.call(fakeHosts, 'h-box', OPN, {}, { startOf: (hello, machine) => OA.serveStartFor({ serverSetting: ON, hello, machine }) });
    const seenStart = seen && seen.start;
    seen = null; await HostManager.prototype.opencodeOp.call(fakeHosts, 'h-box', OPN, {}, {});
    const seenNone = seen && !('start' in seen);
    const { DeviceManager } = require(path.join(REPO, 'src/agentd/client.js'));
    const sent = [];
    const fakeDm = { connect: async () => ({ info: { capabilities: ['opencode-serve'] } }), _request: async (m) => { sent.push(m); return { result: { ok: 1 } }; } };
    await DeviceManager.prototype.opencodeServe.call(fakeDm, OPN, {}, { start: st });
    await DeviceManager.prototype.opencodeServe.call(fakeDm, OPN, {});
    ok('B-460d last part: THE ROAD — the access layer hands hosts.opencodeOp a startOf (the verdict for THAT machine); the device rung hands its answer (read from the link\'s hello) to the client as `start`, and none when there is none; the client sends `start` beside the op only when handed one',
      !!viaLayer && JSON.stringify(viaLayer.argv) === JSON.stringify(st.argv) && !!seenStart && JSON.stringify(seenStart.argv) === JSON.stringify(st.argv) && gateOf(seenNone)
        && sent.length === 2 && sent[0].op === 'opencode-serve' && JSON.stringify(sent[0].start) === JSON.stringify(st) && !('start' in sent[1]), { viaLayer, seenStart, seenNone, sent: sent.map((m) => Object.keys(m)) });
    // THE DEVICE's HANDLER (src/agentd/agentd.js, by its text: the daemon is not booted here): each op takes the hub's start NOW,
    // and the ONE install reads it at each serve start
    const H0 = AGD.indexOf("if (msg.op === 'opencode-serve') {"), HB = H0 < 0 ? '' : AGD.slice(H0, AGD.indexOf('return;\n      }', H0));
    const handled = (src) => { const t = src.indexOf('ocStart = serveStartOf(msg.start, niceProgram());'), i = src.indexOf('if (!ocFacts) {'); return t >= 0 && i > t; };
    const installed = (blk) => blk.includes('startPrefix: () => ocStart,');
    ok('B-460d last part: THE DEVICE\'s HANDLER takes the hub\'s start at EACH op (`ocStart = serveStartOf(msg.start, niceProgram())`, before its one install) and the install reads it at each serve start (`startPrefix: () => ocStart`); nicePath of its hello and the check are ONE look (niceProgram)',
      gateOf(handled(HB)) && gateOf(installed(block)) && verdictOf(AGD.includes("const { niceProgram, serveStartOf } = require('../nice-program.js');")), { handled: handled(HB), installed: installed(block) });
    // a copy of the shared check with its OWN-PROGRAM test cut: it takes a foreign program — the device would run what it was handed
    const { mutantCopies: MCN } = await import(path.join(REPO, 'scripts/mutant-copy.mjs'));
    const MN = MCN('nice-start-any', REPO), NSRC = read('src/nice-program.js');
    const NPX = MN.load('src/nice-program.js', anchored(NSRC, ' || a[0] !== nicePath ||', ' ||', 'the own-program check cut'), 'nice-start-any');
    const evil = { argv: ['/tmp/evil', '-n', '5'] };
    // r4422 (3): THE HANDLER RUN, not only read — its own text (the `opencode-serve` op's body) run over stand-ins of the modules
    // it requires: the NEW handler, and AN OLDER AGENT's (the same text without this unit's two takes — the release's handler)
    const HBODY = HB.slice(HB.indexOf('{') + 1);
    const TAKE = "ocStart = serveStartOf(msg.start, niceProgram());", PREFIX = 'startPrefix: () => ocStart,';
    const runHandler = async (body, msg) => {
      const installs = [], ops = []; let reply = null, done = null; const settled = new Promise((r) => { done = r; });
      const req = (m) => (/opencode-serve\.js$/.test(m) ? { install: (o) => { installs.push(o); return { facts: 'device' }; } } : /opencode-remote\.js$/.test(m) ? { runOpencodeOp: async (f, a, p) => { ops.push({ f, a, p }); return { ok: true }; } } : /opencode-two\.js$/.test(m) ? { reader: () => null } : require(m));
      const fn = new Function('msg', 'mux', 'require', 'log', 'path', 'process', 'serveStartOf', 'niceProgram', `let ocFacts = null; let ocStart = null;\n${body}\nreturn { start: () => ocStart };`);
      const st = fn(msg, { control: (m) => { reply = m; done(); } }, req, () => { }, path, process, NP.serveStartOf, () => NICE);
      await Promise.race([settled, new Promise((r) => setTimeout(r, 5000))]);
      return { installs, ops, reply, start: st.start() };
    };
    const MSG = { op: 'opencode-serve', id: 7, action: OPN, params: { a: 1 }, start: st };
    const NEW = await runHandler(HBODY, MSG), NEW0 = await runHandler(HBODY, { ...MSG, start: undefined });
    const OLDB = HBODY.replace(TAKE, '').replace(PREFIX, ''), OLD = await runHandler(OLDB, MSG);
    ok('B-460d last part (r4422 (3)): THE HANDLER RUN — the new one takes the handed start (its one install reads it: `<nice> -n 5`), and an op with none hands the release\'s start; AN OLDER AGENT\'s handler (this unit\'s two takes cut) run against the new field IGNORES it: its install gets no prefix, the op runs with its action and params only, and it answers as before',
      gateOf(HBODY.includes(TAKE)) && gateOf(HBODY.includes(PREFIX)) && !OLDB.includes('msg.start')
        && NEW.installs.length === 1 && typeof NEW.installs[0].startPrefix === 'function' && JSON.stringify((NEW.installs[0].startPrefix() || {}).argv) === JSON.stringify(st.argv) && gateOf(NEW.reply) && NEW.reply.op === 'opencode-serve-result' && NEW.reply.id === 7
        && NEW0.installs.length === 1 && NEW0.installs[0].startPrefix() === null
        && OLD.installs.length === 1 && OLD.installs[0].startPrefix === undefined && OLD.ops.length === 1 && OLD.ops[0].a === OPN && JSON.stringify(OLD.ops[0].p) === JSON.stringify({ a: 1 }) && gateOf(OLD.reply) && OLD.reply.op === 'opencode-serve-result' && gateOf(OLD.reply.result) && OLD.reply.result.ok === true,
      { new: NEW.installs.map((o) => typeof o.startPrefix), none: NEW0.installs.map((o) => o.startPrefix && o.startPrefix()), old: OLD.installs.map((o) => typeof o.startPrefix), oldOps: OLD.ops.map((o) => [o.a, o.p]), oldReply: OLD.reply && OLD.reply.op });
    ok('B-460d last part RED CONTROLS: a handler that never takes the op\'s start, and an install that hands no prefix, read false; a copy of serveStartOf with its own-program test cut TAKES a foreign program (the tree\'s refuses it)',
      !handled(HB.replace('ocStart = serveStartOf(msg.start, niceProgram());', '')) && !installed(block.replace('startPrefix: () => ocStart,', ''))
        && NP.serveStartOf(evil, NICE) === null && !!NPX && NPX.serveStartOf(evil, NICE) !== null, { copy: !!NPX });
  }
  // a serve ADOPTED from another life (the record road) claims nothing — it keeps whatever it started with
  const dirR = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-nice-')), mockR = await startMockServe();
  fs.writeFileSync(path.join(dirR, 'opencode-serve.json'), JSON.stringify({ port: mockR.port, pid: process.pid, startedAt: Date.now() }));
  const locR = serve.createServeLocator({ dataDir: dirR, command: '/usr/bin/opencode', log: null, spawnImpl: () => { throw new Error('must not spawn'); }, startPrefix: prefix });
  const cR = await locR.client({ budgetMs: 3000 });
  ok('a serve REUSED from the record (another life started it) claims nothing — never re-prioritised (B-460d (4))', !!cR && locR.state().source === 'reused' && locR.state().cpuNice === null, locR.state().cpuNice);
  locR.stop(); await mockR.close();
  // the round's should (lens 3): the leg above could not go red (that locator never started, so it held no start's fact). A locator
  // that STARTED once — its start's fact {by: 5} taken, its spawn refused — and then ADOPTS from the record claims nothing
  const reAdopt = async (S) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-nice-')), m = await startMockServe(), capt = [];
    try {
      const loc = S.createServeLocator({ dataDir: d, command: 'opencode', log: null, maxCrashes: 5, spawnImpl: (cmd, args) => { capt.push({ cmd, args }); throw new Error('captured'); }, startPrefix: prefix });
      await loc.ensure().catch(() => null);
      fs.writeFileSync(path.join(d, 'opencode-serve.json'), JSON.stringify({ port: m.port, pid: process.pid, startedAt: Date.now() }));
      const c = await loc.client({ budgetMs: 3000 });
      const st = loc.state(); loc.stop();
      return { started: capt.length, client: !!c, source: st.source, cpuNice: st.cpuNice };
    } finally { await m.close(); fs.rmSync(d, { recursive: true, force: true }); }
  };
  const claimsNothing = (r) => r.started >= 1 && r.client && r.source === 'reused' && r.cpuNice === null;
  const RA = await reAdopt(serve);
  ok('A LOCATOR THAT STARTED ONCE, THEN ADOPTS FROM THE RECORD, claims nothing: its start\'s fact is never handed to a serve another life started', verdictOf(claimsNothing(RA)), RA);
  // the terminal's fact: a serve terminal states the serve's fact (ws-create); the hub hands the ONE verdict (cli-env)
  const WSC = read('src/ws-create.js'), CLI = read('src/server/cli-env.js');
  ok('THE WIRING: a serve terminal\'s fact is the serve\'s (ws-create ocServeFact over the locator\'s state — no longer null); the hub hands the serve the ONE verdict read at each start, composed by the ONE composer (cli-env)',
    gateOf(WSC.includes('session._cpuNice = ocPty ? ocServeFact() : (')) && gateOf(WSC.includes("SPRI.factOf(require('./opencode-serve').facts()?.locator?.state?.()?.cpuNice)"))
      && gateOf(CLI.includes("const pri = require('./spawn-priority.js').priorityFor({ serverSetting });")) && !CLI.includes('readSettings()[k]') && verdictOf(CLI.includes("return { argv: require('../spawn/line.js').priorityArgv(pri.priority), fact: pri.fact };")));   // stale-pins: kept (a deliberate absence check: no second settings reader)
  // RED: a copy whose spawn drops the prefix (the release's spawn) — the serve starts at the hub's own priority
  const { mutantCopies } = await import(path.join(REPO, 'scripts/mutant-copy.mjs'));
  const MO = mutantCopies('opencode-serve-nice', REPO), OSRC = read('src/opencode-serve.js');
  const NEEDLE = 'child = spawnImpl(preArgv.length ? preArgv[0] : cmd, preArgv.length ? [...preArgv.slice(1), cmd, ...serveArgs] : serveArgs, {';
  const SM = MO.load('src/opencode-serve.js', anchored(OSRC, NEEDLE, 'child = spawnImpl(cmd, serveArgs, {', 'the serve\'s prefix dropped'), 'serve-prefix-dropped');
  const captM = [], dirM = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-nice-'));
  if (SM) { const locM = SM.createServeLocator({ dataDir: dirM, command: 'opencode', log: null, spawnImpl: (cmd, args) => { captM.push({ cmd, args }); throw new Error('captured'); }, startPrefix: prefix }); await locM.ensure().catch(() => null); }
  // the round's should (lens 3): the control RE-RUNS the start's own check over both — the tree's spawn and the copy's
  const lowered = (c, prog) => !!c && c.cmd === (pri.priority && pri.priority.nice) && JSON.stringify((c.args || []).slice(0, 4)) === JSON.stringify(['-n', '5', prog, 'serve']);
  const captT = [], dirT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oc-nice-'));
  { const locT = serve.createServeLocator({ dataDir: dirT, command: 'opencode', log: null, spawnImpl: (cmd, args) => { captT.push({ cmd, args }); throw new Error('captured'); }, startPrefix: prefix }); await locT.ensure().catch(() => null); }
  fs.rmSync(dirT, { recursive: true, force: true });
  ok('RED CONTROL: a copy whose spawn drops the prefix starts the serve at the hub\'s own priority — the start\'s check, re-run: green on the tree\'s spawn, RED on the copy\'s', !!SM && gateOf(lowered(captT[0], 'opencode')) && captM.length >= 1 && !lowered(captM[0], 'opencode') && captM[0].cmd === 'opencode', { captT, captM });
  // and the adopt's guard: a copy without it hands the reused serve that start's fact
  const GUARD = "state.cpuNice = source === 'spawned' ? (state.startFact || null) : null;";
  const SG = MO.load('src/opencode-serve.js', anchored(OSRC, GUARD, 'state.cpuNice = state.startFact || null;', 'the adopt guard cut'), 'serve-adopt-guard-cut');
  const RAX = SG ? await reAdopt(SG) : null;
  ok('RED CONTROL (the adopt\'s guard cut, in a copy): the serve another life started is told {by: 5} — the re-adopt leg above is red on it', !!RAX && !claimsNothing(RAX) && gateOf(RAX.cpuNice) && RAX.cpuNice.by === 5, RAX);
  for (const x of [() => fs.rmSync(dirN, { recursive: true, force: true }), () => fs.rmSync(dirF, { recursive: true, force: true }), () => fs.rmSync(dirD, { recursive: true, force: true }), () => fs.rmSync(dirR, { recursive: true, force: true }), () => fs.rmSync(dirM, { recursive: true, force: true })]) { try { x(); } catch { } }
}
{ const rest = await endRest([...children].map((c) => [c, 'a stand-in serve'])); ok('nothing this suite started runs on past it: each by its own handle, ended and read again', rest.ok, rest); }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
