#!/usr/bin/env node
// scripts/test-turn-carry.mjs — CONFIRM, THEN MARK (lane report-mark-on-ack, 2026-11-09). HEAVY: a real http hub in-process
// (the REAL groups engine + delivery ladder + the REAL prompt-context route and its confirm door), the REAL product hook
// (data/bin/vibespace-hook.mjs) spawned the way the CLI spawns it, and the REAL chat-wrapper over the stand-in CLI
// (scripts/fixtures/claude-stand-in-cli.cjs with STAND_IN_PROMPT_HOOK_CMD = that hook — the 2.1.321 hook phase, measured).
// The owner, 2026-11-09: «我看它不是回你了吗？» … «没送进你上下文，那不是你的问题吗？自己看一看。» — a peer's reply was stamped
// «read by» a conversation whose turn never carried it. MEASURED (claude 2.1.321, a loopback mock): the hook gives up its fetch
// at 3 s; a hub that answers later (its main loop stalled) was answered into a closed socket while the route moved the marks —
// the socket looks alive at route time, so only the caller's confirm can tell. A Stop during the hook SIGTERMs it.
//   ① a turn that carries the reply: the hook confirms, THEN the marker moves and the card is drawn
//   ② the hub's loop stalled 4 s when the hook connects: the hook prints nothing and says why on stderr; nothing moves; the
//      journal says «[inject] not carried … waited 4.0 s»; the next turn carries the reply under «sent again»
//   ③ a confirm the hub reads only after a stall still lands (the hook writes it and exits — the turn never waits on it)
//   ④ a Stop during the hook (the CLI's SIGTERM, measured): nothing moves; the next turn carries it
//   ⑤ the hub down: the hook says so, nothing was staged, the next turn carries it
//   ⑤b its stdout closed (acceptance r1, law C): exit 0 and one «no hub context» line naming EPIPE — never a crash
//   ⑤c its answer never taken (acceptance r2, item 4): at its 8 s limit, one line, exit 0
//   ⑨ the two stashes between the stage and the confirm, on the REAL ladder and jobs engine: claims, a live arrival, the cap, two routes, a dropped answer
//   ⑥ RED CONTROL mark-on-send (the confirm switch off, the base's law): the stall LOSES the reply — the incident
//   ⑪ row B-5d2f: a helper of a Codex terminal runs the same hook with the same token, and takes nothing of what waits. Red: the hook of before
//   ⑦ the REAL chat-wrapper + the stand-in running the REAL hook: the turn carries the reply; under a stall the wrapper's
//      log says «this turn carries no hub context: the hub did not answer within 3 s» and the next turn carries it
//   ⑧ the three wrappers that call prompt-context themselves confirm only after their own write (source pins)
//   ⑩ B-ea39 (主开发 r10055 / r10064, Road A): a turn NOBODY TYPED carries what waits — the REAL agy and acp wrappers over their
//      stand-ins ask with ?turn=peer on a peer's frame; the REAL route composes only the waiting stores (the message stash, the
//      job notices, the group reports; the retry park rides the stash's drain) under the same confirm and «sent again» line; a
//      hand-over's or a stash-wake's frame repeats nothing (the claim door); nothing waiting ⇒ empty, the release's text byte for byte; the
//      stop-check nudge asks nothing; a peer ask reads no status notice and moves no mark. Reds: the release's guard (both
//      wrappers), a route copy calling the full composer, a route copy whose drain takes a claimed entry
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { stopWrapper } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));
const GE = require(path.join(REPO, 'src/server/groups-engine.js'));
const G = require(path.join(REPO, 'src/channel-groups.js'));
const DELIVER = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const TC = require(path.join(REPO, 'src/turn-carry.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const ad = new ClaudeCodeAdapter({ buffersDir: os.tmpdir() });
const HOOK = path.join(REPO, 'data/bin/vibespace-hook.mjs');
const WRAPPER = path.join(REPO, 'data/bin/chat-wrapper.js');
const STAND_IN = path.join(REPO, 'scripts/fixtures/claude-stand-in-cli.cjs');
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-turn-carry-'));
const atExit = [];
const cleanup = () => { for (const f of atExit.splice(0)) { try { f(); } catch { } } try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 15000) => { const end = Date.now() + ms; while (Date.now() < end) { if (f()) return true; await sleep(40); } return false; };
const A = 'aaaaaaaa-1111-4000-8000-0000000000a1', B = 'bbbbbbbb-2222-4000-8000-0000000000b2';
const stall = (ms) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };

/** the hub: the REAL engine + ladder + routes behind a REAL node http server (GET + POST with a JSON body) */
async function hub(name, { AR = require(path.join(REPO, 'src/agent-routes.js')) } = {}) {
  const dataDir = path.join(ROOT, name); fs.mkdirSync(dataDir, { recursive: true });
  const store = createChannelStore({ dir: path.join(dataDir, 'channels') });
  const sessions = new Map();
  const roster = [{ cid: A, name: 'alpha', groups: ['tg1'], reachability: null }, { cid: B, name: 'beta', groups: ['tg1'], reachability: null }];
  for (const r of roster) sessions.set('w-' + r.cid.slice(0, 4), { claudeSessionId: r.cid, name: r.name, mode: 'chat', agentToken: 'vsst_' + r.name, cwd: ROOT, _toolsIntroSeen: true, _mgrIntroSeen: true, _userInputAt: Date.now() });   // (the person typed: a chat's prompt that nobody typed and the hub did not send is the program's own)
  const cards = [];
  const deliver = DELIVER.create({ dataDir, activeSessions: sessions, serverSetting: () => undefined,
    peerMsg: { findPeer: (cid) => ({ name: cid, socketPath: '/dev/null' }), postToPeer: async () => ({ ok: true }), postChannelEvent: async () => ({ ok: false }) },
    emitPeerCard: (cid, c) => cards.push({ cid, ...c }), authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' } }), noteSpend: () => {}, releaseSpend: () => {} });
  const eng = GE.create({ store, deliver, broadcast: () => {}, roster: () => roster, groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} } });
  const routes = {};
  const app = { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; }, put() {}, delete() {}, use() {} };
  AR.setupAgentRoutes({ app, activeSessions: sessions,
    tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '' },
    sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() {}, dropNotices() {} }, SessionStatusManager: { renderNotices: () => '', renderNotice: () => '' },
    userTodos: {}, sessionStatusKey: (s) => 'claude:' + s.claudeSessionId, serverSetting: (k) => (k === 'agents.perTurnToolReminder' ? true : undefined),
    integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: null, getGroups: () => eng });
  const journal = [];
  const box = { stallOn: new Map(), delayMs: 0, conn: 0 };
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const h = routes[req.method + ' ' + u.pathname];
    if (!h) { res.writeHead(404); res.end('{}'); return; }
    let raw = ''; req.on('data', (d) => { raw += d; });
    req.on('end', () => {
      let body = {}; try { body = raw ? JSON.parse(raw) : {}; } catch { }
      const run = () => {
        const l = console.log, w = console.warn; console.log = (...a) => journal.push(a.join(' ')); console.warn = console.log;
        try { h({ headers: req.headers, query: Object.fromEntries(u.searchParams), body }, { status(c) { res.statusCode = c; return this; }, json(o) { try { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); } catch { } } }); }
        finally { console.log = l; console.warn = w; }
      };
      if (box.delayMs && req.method === 'GET') setTimeout(run, box.delayMs); else run();
    });
  });
  srv.on('connection', () => { const n = ++box.conn; const ms = box.stallOn.get(n); if (ms) { box.stallOn.delete(n); stall(ms); } });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  atExit.push(() => { try { srv.close(); } catch { } try { deliver.flush(); } catch { } try { store.close(); } catch { } });
  const pair = await eng.sendToAgent({ from: A, to: B, text: `the reply for beta (${name})` });
  return { srv, port: srv.address().port, eng, cards, journal, box, sessions, gid: pair.group.id, at: pair.message.at, text: `the reply for beta (${name})`,
    marker() { return G.memberOf(eng.get(pair.group.id), B).reportedUpTo; },
    close() { try { srv.close(); } catch { } try { deliver.flush(); } catch { } try { store.close(); } catch { } } };
}
/** the product hook as the CLI spawns it: stdin = the UserPromptSubmit input; what it PRINTS is what the turn carries */
function hookRun(port, { killAfterMs = 0, script = HOOK, input = {} } = {}) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const c = spawn(process.execPath, [script], { env: { PATH: process.env.PATH, VIBESPACE_API: `http://127.0.0.1:${port}`, VIBESPACE_SESSION_TOKEN: 'vsst_beta' }, stdio: ['pipe', 'pipe', 'pipe'] });
    atExit.push(() => { try { c.kill('SIGKILL'); } catch { } });
    let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    if (killAfterMs) setTimeout(() => { try { c.kill('SIGTERM'); } catch { } }, killAfterMs);   // the CLI's own answer to a Stop (measured)
    c.on('close', (code, signal) => { let ctx = ''; try { ctx = JSON.parse(out).hookSpecificOutput.additionalContext || ''; } catch { } resolve({ ms: Date.now() - t0, code, signal, ctx, err }); });
    c.stdin.end(JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: B, prompt: 'the next turn', transcript_path: '', cwd: ROOT, ...input }));
  });
}

console.log('① a turn that carries the reply: the hook confirms, THEN the marker moves');
{
  const h = await hub('carried');
  const r = await hookRun(h.port);
  await until(() => h.marker() !== null, 3000);
  ok(gateOf(r.ctx.includes(h.text)) && r.code === 0 && !r.err, 'the hook printed the reply (what the CLI attaches) and said nothing on stderr', r);
  ok(h.marker() === h.at && h.cards.filter((c) => c.group && c.group.id === h.gid).length === 1, 'its confirm arrived: the marker moved to the reply and ONE card was drawn — the sender reads «read by beta»', { marker: h.marker(), at: h.at, cards: h.cards.length });
  const r2 = await hookRun(h.port);
  ok(!r2.ctx.includes(h.text) && !r2.ctx.includes('sent again'), 'the next turn: nothing repeated');
  h.close();
}

console.log('② the hub\'s main loop stalled 4 s while the hook waits: nothing moves, the next turn carries it');
{
  const h = await hub('stalled');
  h.box.stallOn.set(1, 4000);
  const r = await hookRun(h.port);
  await sleep(200);
  ok(!r.ctx && verdictOf(/vibespace-hook: no hub context this turn — the hub did not answer within 3 s/.test(r.err)), 'the hook gave up at 3 s: it printed NOTHING (the turn carries no hub context) and said why on stderr', r);
  ok(h.marker() === null && h.cards.length === 0, 'the route ran after the stall and STAGED the report — the marker did not move, no card was drawn (the sender still reads «waiting»)', { marker: h.marker(), cards: h.cards.length });
  const r2 = await hookRun(h.port);
  await until(() => h.marker() !== null, 3000);
  ok(gateOf(r2.ctx.startsWith(TC.AGAIN_LINE)) && verdictOf(r2.ctx.includes(h.text)), 'the next turn carries the reply, under «sent again — the previous turn did not confirm it»', r2.ctx.slice(0, 300));
  ok(gateOf(h.journal.some((l) => /^\[inject\] not carried: claude:bbbbbbbb-2222-4000-8000-0000000000b2 — the person turn's UserPromptSubmit answer \(\d+ B: group-report\) was not confirmed before the next call; its request had waited 4\.\d s for the hub — the caller gives up at 3 s/.test(l))) && !h.journal.some((l) => l.includes(h.text)),
    'the hub journal COUNTS the drop: «[inject] not carried», the turn kind, how long the request waited, the riders — never the content', h.journal.filter((l) => /inject/.test(l)));
  ok(h.marker() === h.at && h.cards.length === 1, '…and that turn\'s confirm moved the marker, the card drawn once');
  h.close();
}

console.log('③ a confirm the hub reads only after a stall still lands');
{
  const h = await hub('late-confirm');
  h.box.stallOn.set(2, 2000);   // the second connection is the hook's confirm
  const r = await hookRun(h.port);
  ok(gateOf(r.ctx.includes(h.text)) && r.code === 0, 'the hook printed the reply and exited (it never waits on the confirm\'s answer)', { ms: r.ms });
  await until(() => h.marker() !== null, 4000);
  ok(h.marker() === h.at && h.cards.length === 1, 'the confirm, written before the hook exited, is read after the stall — the marker moved, the card drawn');
  h.close();
}

console.log('④ a Stop during the hook (the CLI SIGTERMs it, measured on 2.1.321)');
{
  const h = await hub('stopped');
  h.box.delayMs = 1200;   // a slow route: the hook is still waiting when the Stop lands
  const r = await hookRun(h.port, { killAfterMs: 400 });
  await sleep(1500);
  ok(!r.ctx && r.signal === 'SIGTERM', 'the hook was killed before it got the answer — it printed nothing', r);
  ok(h.marker() === null && h.cards.length === 0, 'the route answered a dead hook: STAGED, nothing moved');
  h.box.delayMs = 0;
  const r2 = await hookRun(h.port);
  await until(() => h.marker() !== null, 3000);
  ok(gateOf(r2.ctx.startsWith(TC.AGAIN_LINE)) && gateOf(r2.ctx.includes(h.text)) && h.marker() === h.at, 'the next turn carries it (under «sent again»), and its confirm moves the marker');
  h.close();
}

console.log('⑤ the hub down (a restart): nothing staged, the next turn carries it');
{
  const h = await hub('down');
  const port = h.port;
  await new Promise((r) => h.srv.close(r));
  const r = await hookRun(port);
  ok(!r.ctx && verdictOf(/no hub context this turn — the hub is unreachable \(ECONNREFUSED\)/.test(r.err)), 'the hook says the hub is unreachable (stderr) and prints nothing', r.err);
  ok(h.marker() === null, 'nothing was composed, nothing moved');
}

console.log('⑤b a closed stdout (acceptance r1, law C): the hook says why — never a crash');
{
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ success: true, context: 'CTX-closed', delivery: 'dl_' + 'c'.repeat(24) })); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const closedRun = (hookPath) => new Promise((resolve) => {
    const c = spawn(process.execPath, [hookPath], { env: { PATH: process.env.PATH, VIBESPACE_API: `http://127.0.0.1:${srv.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_beta' }, stdio: ['pipe', 'pipe', 'pipe'] });
    atExit.push(() => { try { c.kill('SIGKILL'); } catch { } });
    c.stdout.destroy();   // the CLI's end of the pipe is gone
    let err = ''; c.stderr.on('data', (d) => { err += d; });
    c.on('close', (code) => resolve({ code, err }));
    c.stdin.end(JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: B, prompt: 'p' }));
  });
  const r = await closedRun(HOOK);
  ok(r.code === 0 && verdictOf(/^vibespace-hook: no hub context this turn — its answer could not be written to the CLI \(EPIPE\)\n$/.test(r.err)), 'the hook with its stdout closed: exit 0 and ONE line naming why (EPIPE) — the line the chat wrapper logs', r);
  // RED CONTROL: the r1 hook (no error listener on stdout) crashes on the same pipe
  const MUTH = mutantCopies('turn-carry-hook', REPO);
  const hsrc = fs.readFileSync(HOOK, 'utf8');
  const NEEDLE = "        process.stdout.on('error', () => { });\n";
  if (hsrc.split(NEEDLE).length !== 2) throw new Error('mutation anchor missing: the hook\'s stdout error listener');
  const old = path.join(ROOT, 'hook-no-listener.mjs'); fs.writeFileSync(old, hsrc.replace(NEEDLE, ''));
  const ro = await closedRun(old);
  ok(ro.code !== 0 && gateOf(/EPIPE/.test(ro.err)) && !/no hub context this turn/.test(ro.err), 'RED CONTROL the hook without its stdout listener (r1): an unhandled EPIPE, a non-zero exit, no line', { code: ro.code, lines: ro.err.split('\n').length });
  void MUTH;
  srv.close();
}

console.log('⑤c the hook\'s own 8 s exit (acceptance r2, item 4): a pipe nobody drains, an answer larger than its buffer — said');
{
  const big = 'x'.repeat(300 * 1024);
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ success: true, context: big, delivery: 'dl_' + 'd'.repeat(24) })); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const t0 = Date.now();
  const res = await new Promise((resolve) => {
    const c = spawn(process.execPath, [HOOK], { env: { PATH: process.env.PATH, VIBESPACE_API: `http://127.0.0.1:${srv.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_beta' }, stdio: ['pipe', 'pipe', 'pipe'] });
    atExit.push(() => { try { c.kill('SIGKILL'); } catch { } });
    c.stdout.pause();   // nobody drains it: the write never completes
    let err = ''; c.stderr.on('data', (d) => { err += d; });
    c.on('close', (code) => resolve({ code, err }));
    c.stdin.end(JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: B, prompt: 'p' }));
  });
  srv.close();
  ok(res.code === 0 && gateOf(/^vibespace-hook: no hub context this turn — the hook stopped at its 8 s limit \(the CLI did not take its answer\)\n$/.test(res.err)) && Date.now() - t0 >= 7500, 'the hook whose answer the CLI never takes: at its 8 s limit, exit 0 and ONE line naming why — like the other four cases', { code: res.code, err: res.err, ms: Date.now() - t0 });
}

console.log('⑨ the two stashes between the stage and the confirm — the REAL delivery ladder and the REAL jobs engine (acceptance r2, the unverified items)');
{
  const { JobManager } = require(path.join(REPO, 'src/jobs.js'));
  const dataDir = path.join(ROOT, 'stash9'); fs.mkdirSync(path.join(dataDir, 'jobs'), { recursive: true });
  const sessions = new Map([['w-b9', { claudeSessionId: B, name: 'beta', mode: 'chat', backend: 'claude', agentToken: 'vsst_beta9', cwd: ROOT, _toolsIntroSeen: true, _mgrIntroSeen: true }]]);
  const cards = [];
  const deliver = DELIVER.create({ dataDir, activeSessions: sessions, serverSetting: () => undefined,
    peerMsg: { findPeer: (cid) => ({ name: cid, socketPath: '/dev/null' }), postToPeer: async () => ({ ok: true }), postChannelEvent: async () => ({ ok: false }) },
    emitPeerCard: (cid, c) => cards.push({ cid, ...c }), authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' } }), noteSpend: () => {}, releaseSpend: () => {} });
  const jm = new JobManager({ dataDir: path.join(dataDir, 'jobs'), broadcast: () => {}, notifyUser: () => {}, log: () => {} });
  jm.init(); for (const t of jm._timers || []) clearInterval(t); jm._timers = [];
  atExit.push(() => { try { deliver.flush(); } catch { } });
  const AR = require(path.join(REPO, 'src/agent-routes.js'));
  const routes = {};
  AR.setupAgentRoutes({ app: { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; }, put() {}, delete() {}, use() {} }, activeSessions: sessions,
    tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '' },
    sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() {}, dropNotices() {} }, SessionStatusManager: { renderNotices: () => '', renderNotice: () => '' },
    userTodos: {}, sessionStatusKey: (s) => 'claude:' + s.claudeSessionId, serverSetting: () => undefined,
    integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jm, deliver, getGroups: () => null });
  const ask = (route) => { let out = null; const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { routes['GET ' + route]({ headers: { authorization: 'Bearer vsst_beta9', 'x-vibespace-confirm': '1' }, query: {}, body: {} }, { json: (o) => { out = o; }, status: () => ({ json: (o) => { out = o; } }) }); } finally { console.log = l; console.warn = w; } return out || {}; };
  const confirm = (delivery) => { let code = 200, out = null; const res = { json: (o) => { out = o; }, status: (c) => { code = c; return res; } }; routes['POST ' + TC.CONFIRM_ROUTE]({ headers: { authorization: 'Bearer vsst_beta9' }, query: {}, body: { delivery } }, res); return { ...(out || {}), status: code }; };
  const P = '/api/agent/prompt-context', T = '/api/agent/task-context';
  const stash = (t) => deliver.stashFor(B, { source: 'agent', kind: 'peer', fromName: 'alpha', text: t });
  const cardsOf = (t) => cards.filter((c) => String(c.text || '').includes(t)).length;
  const inStash = (t) => deliver.stashEntries(B).filter((e) => String(e.text || '').includes(t));
  // S1 — a hand-over claim and a live arrival between the stage and the confirm
  stash('STASH-ONE'); stash('STASH-TWO');
  const a1 = ask(P);
  const claimed = deliver.stashEntries(B).filter((e) => /STASH-(ONE|TWO)/.test(e.text || ''));
  ok(gateOf(a1.context.includes('STASH-ONE')) && gateOf(a1.context.includes('STASH-TWO')) && claimed.length === 2 && gateOf(claimed.every((e) => e.ho === 'carry')) && deliver.stashEntries(B).filter((e) => !e.ho).length === 0 && cardsOf('STASH-ONE') === 0,
    'S1 staged: both entries told, CLAIMED meanwhile (a hand-over sees nothing it may take), no card yet', claimed.map((e) => e.ho));
  stash('STASH-THREE');   // a live delivery landing in the window
  const c1 = confirm(a1.delivery);
  const a2 = ask(P); confirm(a2.delivery);
  ok(c1.status === 200 && cardsOf('STASH-ONE') === 1 && cardsOf('STASH-TWO') === 1 && !inStash('STASH-ONE').length && gateOf(a2.context.includes('STASH-THREE')) && !a2.context.includes('STASH-ONE') && cardsOf('STASH-THREE') === 1,
    'S1 confirmed: exactly the two told are taken (one card each); the one that landed in the window waits and rides the next turn (one card)', { cards: cards.map((c) => c.text) });
  // S2 — the stash cap passes a staged entry by
  stash('STASH-FOUR');
  const b1 = ask(P);
  for (let i = 0; i < 40; i++) stash(`FILL-${i}`);   // over the cap of 30
  const survived = inStash('STASH-FOUR').length === 1;
  confirm(b1.delivery);
  ok(gateOf(survived) && cardsOf('STASH-FOUR') === 1 && !inStash('STASH-FOUR').length, 'S2 the cap evicts the OLDEST unclaimed entries: the staged one, claimed, survives 40 arrivals and is taken by its confirm (one card)');
  for (let n = 0; n < 4; n++) { const d = ask(P); if (d.delivery) confirm(d.delivery); }   // drain the fill
  // S3 — both routes stage the same entry: one card, whichever confirms first
  stash('STASH-FIVE');
  const d1 = ask(P), d2 = ask(T);
  const k1 = confirm(d1.delivery), k2 = confirm(d2.delivery);
  ok(gateOf(d1.context.includes('STASH-FIVE')) && gateOf(d2.context.includes('STASH-FIVE')) && k1.status === 200 && k2.status === 200 && cardsOf('STASH-FIVE') === 1, 'S3 the prompt and SessionStart both carried it and both confirmed: ONE card (a confirm that takes nothing draws nothing)', { cards: cardsOf('STASH-FIVE') });
  // S4 — an answer never confirmed: its claim is released, the next answer takes the entry again
  stash('STASH-SIX');
  const e1 = ask(P);
  const e2 = ask(P);   // e1 dropped
  confirm(e2.delivery);
  ok(gateOf(e1.context.includes('STASH-SIX')) && gateOf(e2.context.startsWith(TC.AGAIN_LINE)) && gateOf(e2.context.includes('STASH-SIX')) && cardsOf('STASH-SIX') === 1 && confirm(e1.delivery).status === 409, 'S4 a dropped answer releases its claim: the next answer carries the entry again under «sent again» and its confirm draws ONE card; the dropped id is refused (409)');
  // J — the jobs stash on the REAL engine: claimed while staged, one card across both routes
  const notif = (t) => { const q = jm.pendingNotifs.get(B) || []; q.push({ jobId: 'jb-nightly', jobName: 'nightly', text: t, ts: Date.now(), urgency: 'low' }); jm.pendingNotifs.set(B, q); };
  notif('NIGHTLY-ONE');
  const j1 = ask(P);
  const held = (jm.pendingNotifs.get(B) || []).find((n) => n.text === 'NIGHTLY-ONE');
  ok(gateOf(j1.context.includes('NIGHTLY-ONE')) && gateOf(held) && held.ho === 'carry', 'J staged: the job notification is told and CLAIMED in the jobs engine meanwhile');
  confirm(j1.delivery);
  ok(!(jm.pendingNotifs.get(B) || []).some((n) => n.text === 'NIGHTLY-ONE') && cardsOf('NIGHTLY-ONE') === 1, 'J confirmed: drained from the engine, one card');
  notif('NIGHTLY-TWO');
  const jp = ask(P), jt = ask(T);
  confirm(jp.delivery); confirm(jt.delivery);
  ok(gateOf(jp.context.includes('NIGHTLY-TWO')) && gateOf(jt.context.includes('NIGHTLY-TWO')) && cardsOf('NIGHTLY-TWO') === 1, 'J both routes carried it and both confirmed: ONE card');
}

console.log('⑥ RED CONTROL: mark-on-send (the confirm switch off — the base\'s law) loses the reply under the same stall');
{
  const MUT = mutantCopies('turn-carry', REPO);
  const src = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8');
  const NEEDLE = "turn: turnIsUserInitiated(s, req) ? 'person' : 'machine', confirm: TC.confirmable(req)";
  if (src.split(NEEDLE).length !== 2) throw new Error('mutation anchor missing: the prompt route\'s confirm switch');
  const ARm = MUT.load('src/agent-routes.js', editAnchor(src, NEEDLE, "turn: turnIsUserInitiated(s, req) ? 'person' : 'machine', confirm: false", "src/agent-routes.js"), 'mark-on-send');
  const h = await hub('red', { AR: ARm });
  h.box.stallOn.set(1, 4000);
  const r = await hookRun(h.port);
  await sleep(200);
  const r2 = await hookRun(h.port);
  ok(!r.ctx && h.marker() === h.at && h.cards.length === 1 && !r2.ctx.includes(h.text), 'CONTROL the stalled turn carried nothing, yet the marker moved and the card was drawn («read by»), and the next turn lacks the reply — LOST (the incident)', { first: !!r.ctx, marker: h.marker(), next: r2.ctx.slice(0, 120) });
  h.close();
}

console.log('⑪ a helper of a Codex terminal (row B-5d2f): its prompt runs the same hook with the same token, and takes nothing');
{
  const HELPER = { input: { agent_id: 'cccccccc-3333-4000-8000-0000000000c3', agent_type: 'worker', prompt: 'the task of the helper' } }, terminal = (h) => { Object.assign(h.sessions.get('w-' + B.slice(0, 4)), { backend: 'codex', mode: 'terminal', backendSessionId: B }); return h; };
  const h = terminal(await hub('helper')), helper = await hookRun(h.port, HELPER);
  ok(helper.code === 0 && helper.ctx === '' && !helper.err && h.marker() === null && h.cards.length === 0, 'the helper\'s prompt is answered nothing, no marker moves, no card says «read»', { helper, marker: h.marker() });
  const own = await hookRun(h.port); await until(() => h.marker() !== null, 3000);
  ok(own.ctx.includes(h.text) && h.marker() === h.at, 'the conversation\'s own next prompt carries the reply', { ctx: own.ctx.slice(0, 200), marker: h.marker() });
  h.close();
  const copy = mutantCopies('turn-carry-helper', REPO).write('data/bin/vibespace-hook.mjs', editAnchor(fs.readFileSync(HOOK, 'utf8'), '    if (input.agent_id) return process.exit(0);\n', '', 'data/bin/vibespace-hook.mjs'), 'helper-asks');
  const r = terminal(await hub('helper-red')), took = await hookRun(r.port, { ...HELPER, script: copy }); await until(() => r.marker() !== null, 3000); const after = await hookRun(r.port);
  ok(took.ctx.includes(r.text) && r.marker() === r.at && after.code === 0 && !after.err && !after.ctx.includes(r.text), 'RED (the hook of before): the helper is handed the reply, it counts as read, and the conversation never sees it', { took: took.ctx.slice(0, 160), marker: r.marker(), after: after.ctx.slice(0, 160) });
  r.close();
}

console.log('⑦ the REAL chat-wrapper over the stand-in CLI running the REAL hook (the 2.1.321 hook phase)');
{
  const h = await hub('wrapper');
  const dir = fs.mkdtempSync(path.join(ROOT, 'w-'));
  const dlv = path.join(dir, 'delivered.jsonl');
  const w = spawn(process.execPath, [WRAPPER, path.join(dir, 's.buf'), path.join(dir, 's.json'), process.execPath, STAND_IN], { stdio: ['pipe', 'pipe', 'pipe'],
    env: { PATH: process.env.PATH, HOME: dir, VIBESPACE_API: `http://127.0.0.1:${h.port}`, VIBESPACE_SESSION_TOKEN: 'vsst_beta', CLAUDE_CODE_EMIT_USER_PROMPT_SUBMIT_HOOK_EVENTS: '1', STAND_IN_PROMPT_HOOK_CMD: `"${process.execPath}" "${HOOK}"`, STAND_IN_DELIVERED: dlv, STAND_IN_LONG_MS: '200' } });
  atExit.push(() => { try { w.kill('SIGKILL'); } catch { } });
  w.stdout.on('data', () => {}); w.stderr.on('data', () => {});
  const delivered = () => (fs.existsSync(dlv) ? fs.readFileSync(dlv, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  const wlog = () => { try { return fs.readFileSync(path.join(dir, 'chat-wrapper.log'), 'utf8'); } catch { return ''; } };
  await until(() => fs.existsSync(path.join(dir, 's.json')), 8000);
  // a turn under a 4 s stall: no context, said in the wrapper's log; nothing moves
  h.box.stallOn.set(h.box.conn + 1, 4000);
  w.stdin.write(ad.formatChatInput('first turn', 'm-1').stdinPayload + '\n');
  await until(() => delivered().some((d) => d.how === 'turn' && d.text === 'first turn'), 15000);
  await sleep(300);
  ok(!delivered().some((d) => d.how === 'context') && h.marker() === null, 'the stalled turn ran WITHOUT hub context (the stand-in attached nothing) — and nothing moved', delivered());
  ok(verdictOf(/this turn carries no hub context: the hub did not answer within 3 s — what the hub composed for it is composed again next turn/.test(wlog())), "the wrapper's log says why (the hook's stderr, which never reaches the model)", wlog().split('\n').filter((l) => /hub context/.test(l)));
  w.stdin.write(ad.formatChatInput('second turn', 'm-2').stdinPayload + '\n');
  await until(() => delivered().some((d) => d.how === 'turn' && d.text === 'second turn'), 15000);
  await until(() => h.marker() !== null, 4000);
  const ctx = delivered().filter((d) => d.how === 'context').map((d) => d.text);
  ok(ctx.length === 1 && gateOf(ctx[0].startsWith(TC.AGAIN_LINE)) && verdictOf(ctx[0].includes(h.text)), 'the next turn CARRIES the reply (the stand-in attached the hook\'s additionalContext), under «sent again»', ctx.map((c) => c.slice(0, 160)));
  ok(h.marker() === h.at && h.cards.length === 1, '…the hook confirmed it: the marker moved, the card drawn once');
  await stopWrapper(w, { dir });
  h.close();
}

console.log('⑧ the three wrappers that call prompt-context themselves confirm after their own write (ruling 2)');
{
  const rd = (f) => fs.readFileSync(path.join(REPO, 'data/bin', f), 'utf8');
  const codex = rd('codex-chat-wrapper.js'), acp = rd('acp-wrapper.js'), agy = rd('agy-wrapper.js');
  const sends = (s) => /'\/api\/agent\/prompt-context'(?: \+ \(turn \? '\?turn=' \+ turn : ''\))?, \{[^}]*'X-VibeSpace-Confirm': '1'/.test(s.replace(/\n\s*/g, ' '));   // B-ea39: agy and acp name a peer turn's ask (?turn=peer)
  ok(verdictOf([codex, acp, agy].every(sends)), 'each asks with X-VibeSpace-Confirm (the hub stages its marks)');
  ok(codex.indexOf("contextCarried(data.delivery)") > codex.indexOf("await request('thread/inject_items'") && codex.indexOf("await request('thread/inject_items'") > 0,
    'codex-chat: confirmed only after thread/inject_items answered (the thread holds it)');
  const ia = acp.indexOf("const pr = request('session/prompt'"), ic = acp.indexOf('if (writable && carriedId) contextCarried(carriedId);'), ix = acp.indexOf('if (mine.cancelled) { peerBack(mine, \'stopped before it was delivered\'); endPrompt(mine, \'cancelled\', null, opts); return false; }');
  ok(ia > 0 && ic > ia && ix > 0 && ix < ia && verdictOf(/carriedId = ctxDelivery; ctxDelivery = null;/.test(acp)), 'acp: the turn\'s own id, confirmed only once its prompt is written to the agent — a prompt Stopped before dispatch confirms nothing');
  const gw = agy.indexOf("child.stdin.write(JSON.stringify({ event: 'user', message: { content: body } }) + '\\n');"), gc = agy.indexOf('if (carriedId) contextCarried(carriedId);');
  ok(gw > 0 && gc > gw && verdictOf(/carriedId = ctxDelivery; ctxDelivery = null;/.test(agy)), 'agy: the turn\'s own id, confirmed only after its text (which carries the context) is on the agent\'s stdin');
  ok(verdictOf([codex, acp, agy].every((s) => /fetch\(api \+ '\/api\/agent\/prompt-context\/carried', \{ method: 'POST'/.test(s))), 'each returns it to the confirm door (/api/agent/prompt-context/carried)');
}

console.log('⑩ B-ea39 (主开发 r10055 / r10064, Road A): a turn NOBODY TYPED carries what waits — the REAL agy and acp wrappers\' peer ask over their stand-ins, the REAL ladder, jobs engine, groups engine, hand-over and prompt-context route');
{
  const AR = require(path.join(REPO, 'src/agent-routes.js'));
  const SH = require(path.join(REPO, 'src/server/stash-handover.js'));
  const { JobManager } = require(path.join(REPO, 'src/jobs.js'));
  const JMOD = require(path.join(REPO, 'src/job-model.js'));
  const D = path.join(ROOT, 'ea39'), BUF = path.join(D, 'session-buffers');
  fs.mkdirSync(BUF, { recursive: true }); fs.mkdirSync(path.join(D, 'jobs'), { recursive: true });
  const AGY = path.join(REPO, 'data/bin/agy-wrapper.js'), AGY_STUB = path.join(REPO, 'scripts/fixtures/antigravity-agy');
  const ACP = path.join(REPO, 'data/bin/acp-wrapper.js'), ACP_MOCK = path.join(REPO, 'scripts/dev/mock-acp-agent.mjs');
  // THE RELEASE'S GUARD (b7a8539bc: a peer turn asked nothing) — a COPY of each wrapper beside a src link (its requires resolve)
  fs.mkdirSync(path.join(D, 'rel', 'data', 'bin'), { recursive: true });
  fs.symlinkSync(path.join(REPO, 'src'), path.join(D, 'rel', 'src'));
  const AGY_REL = path.join(D, 'rel', 'data', 'bin', 'agy-wrapper.js'), ACP_REL = path.join(D, 'rel', 'data', 'bin', 'acp-wrapper.js');
  fs.writeFileSync(AGY_REL, editAnchor(fs.readFileSync(AGY, 'utf8'), "  if (!opts.nudge) { const ctx = await fetchContextPrefix(opts.peer ? 'peer' : '');", "  if (!opts.nudge && !opts.peer) { const ctx = await fetchContextPrefix();", 'data/bin/agy-wrapper.js'));
  fs.writeFileSync(ACP_REL, editAnchor(fs.readFileSync(ACP, 'utf8'), "  if (!opts.nudge) {\n    const ctx = await fetchContextPrefix(opts.peer ? 'peer' : '');", "  if (!opts.nudge && !opts.peer) {\n    const ctx = await fetchContextPrefix();", 'data/bin/acp-wrapper.js'));
  // the route's copies: the judging line OFF (every producer composes, as at the release — r10064 (d)'s red) and the stash drain
  // that takes a CLAIMED entry too (⑩b's red: the claim door gone)
  const MUT = mutantCopies('turn-carry-ea39', REPO);
  const arSrc = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8');
  const ARfull = MUT.load('src/agent-routes.js', editAnchor(arSrc, "function peerAskOf(req) { return !!(req && req.query) && req.query.turn === 'peer'; }", 'function peerAskOf(req) { return false; }', 'src/agent-routes.js'), 'full-composer');
  const ARopen = MUT.load('src/agent-routes.js', editAnchor(arSrc, "deliver.stashEntries(cid).filter((e) => e && typeof e === 'object' && !e.ho)", "deliver.stashEntries(cid).filter((e) => e && typeof e === 'object')", 'src/agent-routes.js'), 'claim-door-open');
  // THE RELEASE's ROUTE (r10176: ⑩f's red must be able to fail — the judge set to false IS the typed road): this file's route with B-ea39's
  // 18 hunks UNDONE by name, each [B-ea39's text, the release's text] (git diff -U0 b7a8539bc, the undo checked equal to the release's file
  // when written). Each is an anchor: a later edit of one of these lines updates this table (a stale one is a red row naming it).
  const B_EA39_HUNKS = [["/** THE PEER ASK (B-ea39, 主开发 r10064 Road A) — the ONE place prompt-context judges which road an ask takes. A wrapper that\n *  fetches the context itself because its harness declares no hook (data/bin/agy-wrapper.js, data/bin/acp-wrapper.js) asks\n *  with ?turn=peer for a turn nobody typed: a peer's frame, a delivered notification. That answer composes ONLY what waits\n *  for the next turn — the message stash, the job notices, the retry park, the group reports (the four the strip counts:\n *  stash-handover summaryFor) — under the same caps and the same confirm, the repeat line included. Nothing else is\n *  composed, consumed or staged for it: no per-turn reminder or extra, no preamble, no status notice, no task-context\n *  delta or mark, no intro, no jobs update, no cwd notice — those ride the next typed turn exactly as before. Nothing\n *  waiting ⇒ an empty answer (the wrapper adds no prefix: the turn's text is the release's), but for whoever may speak to the person in\n *  a team: the one line on how, which every turn that nobody typed has (src/team-told.js reminder). Its unconfirmed answer is its\n *  OWN route's (turn-carry law B: 'PeerTurn'), so it never drops a typed turn's unconfirmed one. Any other value of the\n *  parameter, or none, is the typed road, as before. */\nfunction peerAskOf(req) { return !!(req && req.query) && req.query.turn === 'peer'; }\n", ""], ["    const waitingOnly = peerAskOf(req);   // B-ea39: the peer ask, judged here once — every producer below that is not a waiting store asks it (the Context read too)\n", ""], ["    if (readTurnSigs(req, res, promptContextRoute, s, !waitingOnly && ctxInjectionOn() ? tasks.groupsForSession({ sessionKey: key, cwd: s.cwd, hostId: s.host || null, initialGroupId: s._initialGroupId, initialGroupIds: s._initialGroupIds }).filter((g) => toldOf(g, key)) : [])) return;\n", "    if (readTurnSigs(req, res, promptContextRoute, s, ctxInjectionOn() ? tasks.groupsForSession({ sessionKey: key, cwd: s.cwd, hostId: s.host || null, initialGroupId: s._initialGroupId, initialGroupIds: s._initialGroupIds }).filter((g) => g.injectContext !== false) : [])) return;\n"], ["    const carry = openCarry(s, { owner: key, route: waitingOnly ? 'PeerTurn' : 'UserPromptSubmit', turn: turnIsUserInitiated(s, req) ? 'person' : 'machine', confirm: TC.confirmable(req), sent: TC.sentAt(req), store: carryOutstanding });\n", "    const carry = openCarry(s, { owner: key, route: 'UserPromptSubmit', turn: turnIsUserInitiated(s, req) ? 'person' : 'machine', confirm: TC.confirmable(req), sent: TC.sentAt(req), store: carryOutstanding });\n"], ["    if (s._cwdRecreated && !waitingOnly) {\n", "    if (s._cwdRecreated) {\n"], ["    const injectGroups = !waitingOnly && ctxInjectionOn() ? groups.filter((g) => toldOf(g, key)) : []; // P6: per-group context toggle (B-ea39: none for a peer ask — no delta, no mark, no backlog nudge)\n", "    const injectGroups = ctxInjectionOn() ? groups.filter((g) => g.injectContext !== false) : []; // P6: per-group context toggle\n"], ["    // B-ea39 (r10176): a peer ask reserves NOTHING for a part it never sends — the extra block, the pending preamble, the rescue line\n    const extraBlock = waitingOnly ? '' : (() => { const x = customExtra('agents.perTurnExtra', 500); return x ? `<vibespace-reminder>${x}</vibespace-reminder>` : ''; })();\n", "    const extraBlock = (() => { const x = customExtra('agents.perTurnExtra', 500); return x ? `<vibespace-reminder>${x}</vibespace-reminder>` : ''; })();\n"], ["    const rescueReserve = () => (waitingOnly || parts.some((p) => p.includes('persisted-output')) ? 0 : B(rescueLine) + 2);\n", "    const rescueReserve = () => (parts.some((p) => p.includes('persisted-output')) ? 0 : B(rescueLine) + 2);\n"], ["    const heldLine = !waitingOnly && typeof tasks.unreadHookLine === 'function' ? tasks.unreadHookLine() : null;   // THE STORE HELD UNREAD (lane bl-windows): its room HELD like a tail producer's — every fit below counts it\n", "    const heldLine = typeof tasks.unreadHookLine === 'function' ? tasks.unreadHookLine() : null;   // THE STORE HELD UNREAD (lane bl-windows): its room HELD like a tail producer's — every fit below counts it\n"], ["    const committed = () => B(parts.join('\\n\\n')) + (waitingOnly ? 0 : pendingPreambleBytes(s)) + (extraBlock ? B(extraBlock) + 2 : 0) + rescueReserve() + tailHeld;\n", "    const committed = () => B(parts.join('\\n\\n')) + pendingPreambleBytes(s) + (extraBlock ? B(extraBlock) + 2 : 0) + rescueReserve() + tailHeld;\n"], ["    } else if (!s._toolsIntroSeen && !waitingOnly) {\n", "    } else if (!s._toolsIntroSeen) {\n"], ["    if (!s._mgrIntroSeen && isManagerSession(key) && !waitingOnly) {\n", "    if (!s._mgrIntroSeen && isManagerSession(key)) {\n"], ["      if (jm && jm.ready) caller = jobsCaller(s, id);   // the job notices' drain below reads it on every ask\n      if (caller && !waitingOnly) {   // B-ea39: the jobs update is no waiting store — a peer ask leaves it, and its marker, to the next typed turn (a caller exists only past the gate above)\n", "      if (jm && jm.ready) {\n        caller = jobsCaller(s, id);\n"], ["    if (!waitingOnly) try {   // B-ea39: a peer ask reads, drops and consumes no status notice\n", "    try {\n"], ["    if (!waitingOnly && parts.length && !parts.some((p) => p.includes('persisted-output')) && Buffer.byteLength(parts.join('\\n\\n'), 'utf-8') > 8000) {\n", "    if (parts.length && !parts.some((p) => p.includes('persisted-output')) && Buffer.byteLength(parts.join('\\n\\n'), 'utf-8') > 8000) {\n"], ["    const outParts = waitingOnly ? parts : withPreamble(s, parts, carry.stage);   // B-ea39: no preamble on a peer ask (nor the extra, the reminder, the held-store line below)\n", "    const outParts = withPreamble(s, parts, carry.stage);\n"], ["    if (outParts.length && extraBlock) outParts.unshift(extraBlock);   // (empty on a peer ask)\n", "    if (outParts.length && extraBlock) outParts.unshift(extraBlock);\n"], ["    if (!outParts.length && !waitingOnly) {\n", "    if (!outParts.length) {\n"],
    // row B-0848's two: a next conversation of a terminal is paid at a prompt somebody typed, never at a peer ask, so both ask B-ea39's judge
    ['if (!peerAskOf(req) && standing()', 'if (standing()'], ['place = waitingOnly ? null : teamPlace(', 'place = teamPlace('], ['(!place || place.page) && (waitingOnly || (', '(!place || place.page) && (('] /* row B-5418: its place in a team is told at a turn that carries more than what waits */, ['    if (!waitingOnly) { if (s._nextWaits)', '    { if (s._nextWaits)'],
    // …step two of it: which of its messages a window went on with; and row B-5418: that the last one's mark was not heard
    ['const onAgain = !waitingOnly && standing()', 'const onAgain = standing()'], ['if (s._markUnheard && !waitingOnly) {', 'if (s._markUnheard) {']];
  const relSrc = B_EA39_HUNKS.reduce((s, [mine, rel]) => editAnchor(s, mine, rel, 'src/agent-routes.js (the release copy)'), arSrc);   // each hunk judged by name (none of the release's texts holds a $-pattern)
  ok(!/waitingOnly|peerAskOf|PeerTurn/.test(relSrc), '⑩ the release copy holds none of B-ea39 (every hunk undone)');
  const ARrel = MUT.load('src/agent-routes.js', relSrc, 'release');
  // ⑩f's red: B-ea39's route with the jobs update's gate read BACKWARDS (a typed turn loses its jobs update) · ⑩p's red: today's reserve
  // (ad0bb4d96: a peer ask still counts the pending preamble against the waiting stores)
  const ARflip = MUT.load('src/agent-routes.js', editAnchor(arSrc, '      if (caller && !waitingOnly) {', '      if (caller && waitingOnly) {', 'src/agent-routes.js'), 'jobs-gate-backwards');
  const ARreserve = MUT.load('src/agent-routes.js', editAnchor(arSrc, ' + (waitingOnly ? 0 : pendingPreambleBytes(s)) + ', ' + pendingPreambleBytes(s) + ', 'src/agent-routes.js'), 'preamble-reserved');
  const env0 = { ...process.env };
  for (const k of Object.keys(env0)) if (/^VIBESPACE_|^ACP_WEBUI_|^AGY_|^CLAUDE_CODE_|^CLAUDE_WEBUI_/.test(k)) delete env0[k];
  const CID = 'ea39ea39-1111-4222-8333-000000000001', RCID = 'ea39ea39-1111-4222-8333-000000000002';    // agy: the cure · the release's guard
  const XCID = 'ea39ea39-1111-4222-8333-000000000003', XRCID = 'ea39ea39-1111-4222-8333-000000000004';  // acp: the cure · the release's guard
  const WID = 'sess-ea1-1000', RWID = 'sess-ea2-1000', XWID = 'sess-ea3-1000', XRWID = 'sess-ea4-1000';
  const kids = {};
  const mk = (backend, cid, wid, name) => ({ backend, mode: 'chat', backendSessionId: cid, claudeSessionId: null, name, host: null, buffer: '', socketPath: path.join(D, 'cw-' + wid), agentToken: 'vsst_' + wid.replace(/-/g, '_'), cwd: D, _toolsIntroSeen: true, _mgrIntroSeen: true, pty: { write: (x) => { kids[wid].stdin.write(x); } } });
  const sessions = new Map([[WID, mk('antigravity', CID, WID, 'agy')], [RWID, mk('antigravity', RCID, RWID, 'agy-release')], [XWID, mk('opencode', XCID, XWID, 'acp')], [XRWID, mk('opencode', XRCID, XRWID, 'acp-release')]]);
  const S = sessions.get(WID), RS = sessions.get(RWID);
  const cards = [];
  const L = DELIVER.create({ dataDir: D, activeSessions: sessions, getHosts: () => null, getConvIndex: () => null, serverSetting: () => false,
    peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false, reason: 'unused' }), postChannelEvent: async () => ({ ok: false }) },
    emitPeerCard: (cid, c) => { cards.push({ cid, ...c }); return true; }, authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1', name: 'A' }, hold: { id: 'h' } }), noteSpend: () => {}, releaseSpend: () => {}, log: () => {} });
  const jm = new JobManager({ dataDir: path.join(D, 'jobs'), broadcast: () => {}, notifyUser: () => {}, log: () => {} });
  jm.init(); for (const t of jm._timers || []) clearInterval(t); jm._timers = [];
  const store = createChannelStore({ dir: path.join(D, 'channels') });
  const roster = [{ cid: A, name: 'alpha', groups: ['tg1'], reachability: null }, ...[[CID, 'agy'], [RCID, 'agy-release'], [XCID, 'acp'], [XRCID, 'acp-release']].map(([cid, name]) => ({ cid, name, groups: ['tg1'], reachability: null }))];
  const eng = GE.create({ store, deliver: L, broadcast: () => {}, roster: () => roster, groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} } });
  const wire = (ARx) => {
    const r = {};
    ARx.setupAgentRoutes({ app: { get: (p, h) => { r['GET ' + p] = h; }, post: (p, h) => { r['POST ' + p] = h; }, put() {}, delete() {}, use() {} }, activeSessions: sessions,
      tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '' },
      sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() {}, dropNotices() {} }, SessionStatusManager: { renderNotices: () => '', renderNotice: () => '' },
      userTodos: {}, sessionStatusKey: (s) => 'agy:' + (s.backendSessionId || s.claudeSessionId), serverSetting: (k) => (k === 'agents.perTurnToolReminder' ? true : undefined),
      integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jm, deliver: L, getGroups: () => eng });
    return r;
  };
  const box = { routes: wire(AR), dropConfirm: 0, nudge: null };
  const routesOpen = wire(ARopen);
  const asks = [], said = [];
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const send = (o) => { try { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); } catch { } };
    if (req.method === 'GET' && u.pathname === '/api/agent/stop-check') {   // the stop-time nudge: ONCE, to its conversation's first stop-check after the line it waits for (an earlier turn's late check never takes it)
      const n = box.nudge, tok = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      if (n && tok === n.tok && lines(n.wid).some((l) => l.endsWith(n.after))) { box.nudge = null; send({ block: true, reason: n.reason }); } else send({ block: false });
      return;
    }
    const h = box.routes[req.method + ' ' + u.pathname];
    if (!h) { res.writeHead(404); res.end('{}'); return; }
    let raw = ''; req.on('data', (d) => { raw += d; });
    req.on('end', () => {
      let body = {}; try { body = raw ? JSON.parse(raw) : {}; } catch { }
      if (req.method === 'POST' && box.dropConfirm > 0) { box.dropConfirm--; said.push('a confirm dropped'); res.destroy(); return; }   // the confirm never reaches the door
      const tok = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      const l = console.log, w = console.warn; console.log = (...a) => said.push(a.join(' ')); console.warn = console.log;
      try { h({ headers: req.headers, query: Object.fromEntries(u.searchParams), body }, { status(c) { res.statusCode = c; return this; }, json(o) { if (req.method === 'GET') asks.push({ tok, turn: u.searchParams.get('turn'), context: String((o && o.context) || ''), delivery: (o && o.delivery) || null }); send(o); } }); }
      finally { console.log = l; console.warn = w; }
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const api = `http://127.0.0.1:${srv.address().port}`;
  const stubLog = (wid) => path.join(D, wid + '.stub.log'), mockLog = (wid) => path.join(D, wid + '.mock.log');
  const jsonl = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }); } catch { return []; } };
  // what agy READ, turn by turn (the stand-in logs every stdin line) · what the ACP agent was sent (session/prompt's blocks)
  const lines = (wid) => jsonl(stubLog(wid)).filter((x) => x.stdin).map((x) => { try { const m = JSON.parse(x.stdin); return m && m.message ? m.message.content : null; } catch { return null; } }).filter((t) => typeof t === 'string');
  const prompts = (wid) => jsonl(mockLog(wid)).filter((c) => c.method === 'session/prompt').map((c) => ((c.params && c.params.prompt) || []).map((b) => b.text));
  const spawnKid = (wid, args, env) => { const c = spawn(process.execPath, args, { env: { ...env0, HOME: D, VIBESPACE_API: api, VIBESPACE_SESSION_TOKEN: sessions.get(wid).agentToken, ...env }, stdio: ['pipe', 'pipe', 'pipe'] }); c.stderr.on('data', () => {}); kids[wid] = c; atExit.push(() => { try { c.kill('SIGKILL'); } catch { } }); return c; };
  const startAgy = (wrapper, wid, cid) => spawnKid(wid, [wrapper, path.join(BUF, wid + '.buf'), path.join(BUF, wid + '.json'), AGY_STUB], { AGY_WEBUI_CWD: D, AGY_WEBUI_BACKEND: 'antigravity', AGY_WEBUI_RESUME_ID: cid, AGY_WEBUI_AUTH_GRACE_MS: '400', AGY_STUB_LOG: stubLog(wid) });
  const startAcp = (wrapper, wid) => { const c = spawnKid(wid, [wrapper, path.join(BUF, wid + '.buf'), path.join(BUF, wid + '.json'), process.execPath, ACP_MOCK], { ACP_WEBUI_CWD: D, ACP_WEBUI_BACKEND: 'opencode', MOCK_ACP_LOG: mockLog(wid) }); c.out = ''; c.stdout.setEncoding('utf8'); c.stdout.on('data', (d) => { c.out += d; }); return c; };
  startAgy(AGY, WID, CID); startAgy(AGY_REL, RWID, RCID);
  // the REAL consumer over each agy wrapper's stdout (its session record, its turn state, the ladder's settle)
  const C = require(path.join(REPO, 'src/server/stdout/acp-events.js')).create({ engine: { noteTurnEnd: () => { } }, noteHarnessModels: () => { }, deliverRef: L, permissionRulesRef: null });
  const noop = () => { };
  for (const [s, wid] of [[S, WID], [RS, RWID]]) C.attach(s, wid, { onData: (cb) => { kids[wid].stdout.setEncoding('utf8'); kids[wid].stdout.on('data', cb); } }, { feedLive: noop, broadcastToSession: noop, broadcastActiveSessions: noop, readSessionMeta: () => null, writeSessionMeta: noop, updateSessionTodos: noop });
  const notif = (cid, t) => { const q = jm.pendingNotifs.get(cid) || []; q.push({ jobId: 'jb-ea39', jobName: 'nightly', text: t, ts: Date.now(), urgency: 'low' }); jm.pendingNotifs.set(cid, q); };
  const inStash = (cid, t) => L.stashEntries(cid).filter((e) => String(e.text || '').includes(t)).length;
  const inJobs = (cid, t) => (jm.pendingNotifs.get(cid) || []).filter((n) => n.text === t).length;
  const cardsOf = (t) => cards.filter((c) => String(c.text || '').includes(t)).length;
  const marker = (gid, cid) => G.memberOf(eng.get(gid), cid).reportedUpTo;
  const count = (s, t) => s.split(t).length - 1;
  // THREE THAT WAIT, one in each store a peer turn now carries: the message stash, the job notices, the group reports
  const three = async (cid, tag) => {
    L.stashFor(cid, { source: 'agent', kind: 'peer', fromName: 'alpha', text: `MSG-${tag}` });
    notif(cid, `JOB-${tag}`);
    const p = await eng.sendToAgent({ from: A, to: cid, text: `GROUP-${tag}` });
    return { gid: p.group.id, at: p.message.at };
  };
  const idle = () => until(() => S._isStreaming === false && RS._isStreaming === false, 10000);
  const ready = await until(() => L.peerReachable(CID) === true && L.peerReachable(RCID) === true, 15000);
  ok(gateOf(ready), '⑩ the two agy wrappers are up and reachable on the ladder\'s live lane (their sidecars advert the peer message)', { cid: L.peerReachable(CID), rel: L.peerReachable(RCID) });

  // ⑩a THREE WAITING ENTRIES ride a peer's turn and leave at its confirm — RED: the release's guard, the three stay
  const ga = await three(CID, 'A'), gr = await three(RCID, 'R');
  const n0 = lines(WID).length, r0 = lines(RWID).length;
  const d1 = await L.deliverToConversation(CID, 'PEER-A', { fromName: 'alpha', cardText: 'PEER-A' });
  const d1r = await L.deliverToConversation(RCID, 'PEER-R', { fromName: 'alpha', cardText: 'PEER-R' });
  await until(() => lines(WID).length > n0 && lines(RWID).length > r0, 15000);
  await until(() => !inStash(CID, 'MSG-A') && !inJobs(CID, 'JOB-A') && marker(ga.gid, CID) === ga.at, 5000);
  await idle();
  const la = lines(WID)[n0] || '', lr = lines(RWID)[r0] || '';
  const askA = asks.filter((q) => q.tok === S.agentToken);
  ok(d1.ok === true && d1.lane === 'rpc-queue' && gateOf(la.startsWith('<vibespace-context>\n')) && gateOf(['MSG-A', 'JOB-A', 'GROUP-A'].every((t) => count(la, t) === 1)) && verdictOf(la.endsWith('\n</vibespace-context>\nMessage from alpha:\nPEER-A')),
    '⑩a a peer\'s frame through the REAL ladder opens a turn whose text carries the three that waited — the message stash, the job notice, the group report — ahead of the frame', la.slice(0, 600));
  ok(askA.length === 1 && askA[0].turn === 'peer' && gateOf(!!askA[0].delivery) && !inStash(CID, 'MSG-A') && !inJobs(CID, 'JOB-A') && marker(ga.gid, CID) === ga.at && cardsOf('MSG-A') === 1 && cardsOf('JOB-A') === 1,
    '⑩a …asked as the PEER ASK (?turn=peer) and confirmed after the write: the three LEFT their stores — the entry and the notice taken (one card each), the group marker moved to the message', { asks: askA.map((q) => [q.turn, !!q.delivery]), cards: cards.map((c) => c.text) });
  ok(d1r.ok === true && lr === 'Message from alpha:\nPEER-R' && !asks.some((q) => q.tok === RS.agentToken) && inStash(RCID, 'MSG-R') === 1 && inJobs(RCID, 'JOB-R') === 1 && marker(gr.gid, RCID) === null,
    '⑩a RED CONTROL the release\'s guard (a copy of the wrapper): the same frame\'s turn asked nothing — its text is the frame alone, and the three STAY', { lr, stash: inStash(RCID, 'MSG-R'), jobs: inJobs(RCID, 'JOB-R'), marker: marker(gr.gid, RCID) });

  // ⑩c A CONFIRM THAT NEVER REACHES THE DOOR: nothing moves; the next peer turn composes them AGAIN under the «sent again» line
  const gc = await three(CID, 'C');
  box.dropConfirm = 1;
  const n1 = lines(WID).length;
  await L.deliverToConversation(CID, 'PEER-C1', { fromName: 'alpha' });
  await until(() => lines(WID).length > n1 && said.includes('a confirm dropped'), 15000);
  await idle();
  const c1 = lines(WID)[n1] || '';
  const heldAll = inStash(CID, 'MSG-C') === 1 && inJobs(CID, 'JOB-C') === 1 && marker(gc.gid, CID) === ga.at;
  ok(gateOf(['MSG-C', 'JOB-C', 'GROUP-C'].every((t) => c1.includes(t))) && verdictOf(heldAll),
    '⑩c the turn carried the three, its confirm was lost on the way: NOTHING moved — all three still wait (no card)', { stash: inStash(CID, 'MSG-C'), jobs: inJobs(CID, 'JOB-C'), marker: marker(gc.gid, CID), cards: cardsOf('MSG-C') });
  await L.deliverToConversation(CID, 'PEER-C2', { fromName: 'alpha' });
  await until(() => lines(WID).length > n1 + 1, 15000);
  await until(() => !inStash(CID, 'MSG-C') && !inJobs(CID, 'JOB-C') && marker(gc.gid, CID) === gc.at, 5000);
  await idle();
  const c2 = lines(WID)[n1 + 1] || '';
  ok(gateOf(c2.startsWith('<vibespace-context>\n' + TC.AGAIN_LINE + '\n\n')) && gateOf(['MSG-C', 'JOB-C', 'GROUP-C'].every((t) => count(c2, t) === 1)) && c2.endsWith('Message from alpha:\nPEER-C2') && cardsOf('MSG-C') === 1 && cardsOf('JOB-C') === 1 && marker(gc.gid, CID) === gc.at,
    '⑩c …the next peer turn composes the three AGAIN under «sent again — the previous turn did not confirm it», and its confirm takes them ONCE (one card each, the marker moved)', c2.slice(0, 400));
  ok(verdictOf(said.some((l) => /^\[inject\] not carried: agy:ea39ea39-1111-4222-8333-000000000001 — the \w+ turn's PeerTurn answer \(\d+ B: [a-z, -]+\) was not confirmed before the next call/.test(l))),
    '⑩c …and the hub\'s journal said the lost one by name (the PeerTurn answer, never its words)', said.filter((l) => /not carried/.test(l)));

  // ⑩b A HAND-OVER'S FRAME AND A STASH-WAKE'S FRAME REPEAT NOTHING. The REAL hand-over claims what it carries before it posts and,
  // on the live lane, drains it as soon as the frame is written — before the frame's own turn asks. The stash-wake (the ladder's
  // owed wake, producer 'stash-wake') claims its entry at render and drains it at its LANDING — where the landing waits on the post,
  // after the frame's turn asked: there the claim door decides. Its own two calls are made here on the REAL ladder (conversation-deliver.js
  // registerOwedWake('stash-wake'): render → claimStash 'owed:<id>', landed → drainStash), in the order where the door decides: the
  // landing AFTER the frame's turn asked (a post that waits for its answer — the stash-wake's own comment measures one in its 150-ms
  // grace). Through the park on THIS live lane that order never forms: the retry round posts 30 s past the conversation's last post
  // (RETRY_FLOOR_MS) and books the landing right after the write returns, before the turn asks (measured: both wakes in one frame,
  // no drain saw either entry).
  // RED: a route copy whose drain takes a claimed entry too (the words twice)
  const sh = SH.create({ activeSessions: sessions, getDeliver: () => L, getJobs: () => jm, getGroups: () => eng, renderMsgStash: AR.renderMsgStash, renderNotifStash: JMOD.renderNotifStash, log: { log() {}, info() {}, warn() {}, error() {} }, dataDir: D });
  const handed = async (tag) => {
    L.stashFor(CID, { source: 'agent', kind: 'peer', fromName: 'alpha', text: `HO-${tag}-ONE` });
    L.stashFor(CID, { source: 'agent', kind: 'peer', fromName: 'alpha', text: `HO-${tag}-TWO` });
    const n = lines(WID).length, k = asks.length;
    const hr = await sh.handOver(WID);
    await until(() => lines(WID).length > n, 15000);
    await idle();
    return { hr, line: lines(WID)[n] || '', ask: asks.slice(k).find((q) => q.tok === S.agentToken) || null };
  };
  const hb = await handed('B');
  ok(hb.hr && hb.hr.ok === true && gateOf(!!hb.ask && hb.ask.turn === 'peer' && hb.ask.context === '') && !hb.line.includes('<vibespace-context>') && count(hb.line, 'HO-B-ONE') === 1 && count(hb.line, 'HO-B-TWO') === 1 && !inStash(CID, 'HO-B-'),
    '⑩b the hand-over\'s frame opens a turn that asks (the peer ask) and is answered EMPTY: its entries are its own — each word ONCE, in the frame; the hand-over drained them', { hr: hb.hr, ask: hb.ask, line: hb.line.slice(0, 300) });
  const owedWake = async (tag) => {
    L.stashFor(CID, { source: 'agent', kind: 'notification', fromName: 'Channels', text: `RECEIPT-${tag}` });
    const ent = L.stashEntries(CID).find((e) => e && e.text === `RECEIPT-${tag}`);
    const n = lines(WID).length, k = asks.length;
    const release = L.claimStash(CID, [ent], `owed:ea39-${tag}`);   // the render: the frame CLAIMS its entry
    const posted = await L.deliverToConversation(CID, `VibeSpace held this wake for the wake pace:\n\n${ent.text}`, { kind: 'notification', fromName: 'Channels', cardText: ent.text });
    await until(() => lines(WID).length > n, 15000);
    await idle();
    L.drainStash(CID, new Set([ent]));   // the landing (after the frame's own turn asked and was written)
    if (typeof release === 'function') release();
    return { posted, claimed: !!ent, line: lines(WID)[n] || '', ask: asks.slice(k).find((q) => q.tok === S.agentToken) || null };
  };
  const ow = await owedWake('B');
  ok(gateOf(ow.claimed && !!ow.posted && ow.posted.ok === true) && gateOf(!!ow.ask && ow.ask.turn === 'peer' && ow.ask.context === '') && count(ow.line, 'RECEIPT-B') === 1 && !inStash(CID, 'RECEIPT-B'),
    '⑩b the stash-wake\'s frame (its entry CLAIMED until the landing) opens a turn that asks and is answered EMPTY — the receipt\'s words ONCE, in the frame; drained at the landing', { posted: ow.posted, ask: ow.ask, line: ow.line.slice(0, 300) });
  box.routes = routesOpen;
  const owr = await owedWake('X');
  box.routes = wire(AR);   // the product's route again (a fresh wiring of the same module: nothing of the copy's is left in flight)
  ok(gateOf(!!owr.ask && owr.ask.context.includes('RECEIPT-X')) && count(owr.line, 'RECEIPT-X') === 2,
    '⑩b RED CONTROL the claim door OPEN (a route copy whose drain takes a claimed entry): the stash-wake\'s own turn repeats the receipt — twice in one turn', { line: owr.line.slice(0, 400) });
  await until(() => !L.stashEntries(CID).length, 5000);

  // ⑩d NOTHING WAITING ⇒ the peer ask answers EMPTY and the turn's text is the release's, byte for byte
  const n3 = lines(WID).length, r3 = lines(RWID).length, k3 = asks.length;
  await L.deliverToConversation(CID, 'PEER-D', { fromName: 'alpha' });
  await L.deliverToConversation(RCID, 'PEER-D', { fromName: 'alpha' });
  await until(() => lines(WID).length > n3 && lines(RWID).length > r3, 15000);
  await idle();
  const dd = asks.slice(k3).filter((q) => q.tok === S.agentToken);
  ok(lines(WID)[n3] === lines(RWID)[r3] && lines(WID)[n3] === 'Message from alpha:\nPEER-D' && dd.length === 1 && dd[0].turn === 'peer' && dd[0].context === '' && !dd[0].delivery,
    '⑩d nothing waiting: the peer ask was answered EMPTY (no delivery to confirm) and the turn\'s text is the release copy\'s, byte for byte', { cured: lines(WID)[n3], release: lines(RWID)[r3], asks: dd });

  // ⑩n THE STOP-CHECK NUDGE ASKS NOTHING (r10064 (c)): its turn's text is the reminder alone; what waits stays for a later turn
  const n4 = lines(WID).length, k4 = asks.length;
  box.nudge = { tok: S.agentToken, wid: WID, after: '\nPEER-N', reason: 'NUDGE-EA39' };
  await L.deliverToConversation(CID, 'PEER-N', { fromName: 'alpha' });
  await until(() => lines(WID).length > n4, 15000);
  L.stashFor(CID, { source: 'agent', kind: 'peer', fromName: 'alpha', text: 'MSG-N' });   // after the peer turn's ask: only the nudge's turn could take it
  await until(() => lines(WID).length > n4 + 1, 15000);
  await idle();
  ok(lines(WID)[n4 + 1] === '<vibespace-reminder>NUDGE-EA39</vibespace-reminder>' && asks.slice(k4).filter((q) => q.tok === S.agentToken).length === 1 && inStash(CID, 'MSG-N') === 1,
    '⑩n the stop-check nudge\'s turn asked nothing — its text is the reminder alone, and the entry that arrived before it still waits', { lines: lines(WID).slice(n4), asks: asks.slice(k4).map((q) => q.turn) });

  // ⑩x THE TWIN (r10064 (b)): the acp wrapper's peer turn carries what waits the same way — RED: its release guard, the entry stays
  startAcp(ACP, XWID); startAcp(ACP_REL, XRWID);
  const acpUp = await until(() => [XWID, XRWID].every((w) => /"kind":"session"/.test(kids[w].out)), 15000);   // its session record: the wrapper holds a session id
  L.stashFor(XCID, { source: 'agent', kind: 'peer', fromName: 'alpha', text: 'MSG-X' });
  L.stashFor(XRCID, { source: 'agent', kind: 'peer', fromName: 'alpha', text: 'MSG-XR' });
  const frame = (t) => JSON.stringify({ type: 'peer-message', text: t, fromName: 'alpha', cardText: t, kind: 'peer' }) + '\n';
  kids[XWID].stdin.write(frame('PEER-X')); kids[XRWID].stdin.write(frame('PEER-XR'));
  await until(() => prompts(XWID).length >= 1 && prompts(XRWID).length >= 1, 15000);
  await until(() => !inStash(XCID, 'MSG-X'), 5000);
  const px = prompts(XWID)[0] || [], pxr = prompts(XRWID)[0] || [];
  ok(gateOf(acpUp) && px.length === 2 && gateOf(px[0].startsWith('<vibespace-context>\n') && count(px[0], 'MSG-X') === 1) && px[1] === 'Message from alpha:\nPEER-X' && !inStash(XCID, 'MSG-X') && cardsOf('MSG-X') === 1,
    '⑩x the acp wrapper (its harness declares no hook either): a peer\'s turn carries the waiting entry in a context block ahead of the frame, and the entry leaves at the confirm (one card)', { px, stash: inStash(XCID, 'MSG-X') });
  ok(pxr.length === 1 && pxr[0] === 'Message from alpha:\nPEER-XR' && inStash(XRCID, 'MSG-XR') === 1,
    '⑩x RED CONTROL the acp wrapper\'s release guard (a copy): the frame alone, the entry STAYS', { pxr, stash: inStash(XRCID, 'MSG-XR') });

  // ⑩e–g THE ROUTE ITSELF (in-process, the REAL route over the same ladder): what a peer ask composes, consumes and stages
  const notices = new Map(), nCalls = { drop: 0, consume: 0 };
  let bare = false;   // ⑩g2: no group, no preamble — a typed turn's answer is the per-turn reminder alone
  const E = { preamble: 'PREAMBLE-E', groups: true };   // ⑩p: a preamble as large as the cap, and no group
  const sessE = new Map();
  const wireE = (ARx, { jobs = null } = {}) => {
    const r = {};
    ARx.setupAgentRoutes({ app: { get: (p, h) => { r['GET ' + p] = h; }, post: (p, h) => { r['POST ' + p] = h; }, put() {}, delete() {}, use() {} }, activeSessions: sessE,
      tasks: { groupsForSession: () => (bare || !E.groups ? [] : [{ id: 'tg-e', title: 'E', injectContext: true }]), contextSignature: () => 'sig-e', contentAtOf: () => 1000, renderContext: () => '<vibespace-task-context>GROUP-CONTEXT-E</vibespace-task-context>', snapshotForDiff: () => ({ at: 1000 }), _persistRescueLine: () => '', backlogNudgeFor: () => '' },
      sessionStatus: { pendingNotices: (k) => notices.get(k) || [], consumeNotices: (k, n) => { nCalls.consume++; const q = notices.get(k) || []; notices.set(k, q.slice(n || q.length)); return []; }, dropNotices: (k, pred) => { nCalls.drop++; notices.set(k, (notices.get(k) || []).filter((x) => !pred(x))); }, get: () => null, rekey() {} },
      SessionStatusManager: { renderNotice: (n) => `NOTICE ${n.text}`, renderNotices: (ns) => ns.map((n) => `<vibespace-status-notice>${n.text}</vibespace-status-notice>`).join('\n') },
      userTodos: {}, sessionStatusKey: (s) => 'claude:' + s.claudeSessionId, serverSetting: (k) => (k === 'agents.perTurnToolReminder' ? true : k === 'agents.injectPreamble' && !bare ? E.preamble : undefined),
      integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jobs, deliver: L, getGroups: () => null });
    return r;
  };
  const RE = wireE(AR), REfull = wireE(ARfull), REreserve = wireE(ARreserve);
  // a JOBS CALLER PRESENT (r10176): an engine that answers this conversation's jobs update — the typed road's jobs block runs whole
  const JOBS = { ready: true, updatesFor: () => ({ text: '<vibespace-jobs-update>JOBS-UPDATE-E</vibespace-jobs-update>', plain: '<vibespace-jobs-update>JOBS-UPDATE-E</vibespace-jobs-update>', lastTs: 4242 }), peekNotifs: () => [] };
  const REj = wireE(AR, { jobs: JOBS }), RErel = wireE(ARrel, { jobs: JOBS }), REflip = wireE(ARflip, { jobs: JOBS });
  let eSeq = 0;
  /** a conversation with everything a TYPED turn carries pending (a status notice, the recreated cwd, a group never told, the
   *  preamble, the tools intro) and — `waiting` — one stash entry (its time fixed: two twins render the same bytes) */
  const twin = (waiting, { owed = true } = {}) => {
    const n = ++eSeq, cid = `ea39e000-1111-4222-8333-${String(n).padStart(12, '0')}`, wid = `w-e${n}`;
    const s = { claudeSessionId: cid, name: 'e' + n, mode: 'chat', agentToken: `vsst_e${n}`, cwd: D, _cwdRecreated: owed, _toolsIntroSeen: !owed, _mgrIntroSeen: true };
    sessE.set(wid, s);
    notices.set('claude:' + cid, owed ? [{ kind: 'status-override', text: 'NOTICE-E', at: 1 }] : []);
    if (waiting) L.stashFor(cid, { source: 'agent', kind: 'peer', fromName: 'alpha', text: 'MSG-E', ts: 1765000000000 });
    return { s, cid, tok: s.agentToken };
  };
  const askIn = (r, tok, query = {}) => { let out = null; const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { r['GET /api/agent/prompt-context']({ headers: { authorization: 'Bearer ' + tok, 'x-vibespace-confirm': '1' }, query, body: {} }, { json: (o) => { out = o; }, status: () => ({ json: (o) => { out = o; } }) }); } finally { console.log = l; console.warn = w; } return out || {}; };
  const confirmIn = (r, tok, delivery) => { let code = 200; const res = { json: () => {}, status: (c) => { code = c; return res; } }; r['POST ' + TC.CONFIRM_ROUTE]({ headers: { authorization: 'Bearer ' + tok }, query: {}, body: { delivery } }, res); return code; };
  const TYPED_ONLY = ['NOTICE-E', 'PREAMBLE-E', 'GROUP-CONTEXT-E', 'did NOT exist'];
  // ⑩e
  const e = twin(true), d0 = { ...nCalls };
  const pe = askIn(RE, e.tok, { turn: 'peer' });
  const kindsE = (TC.pendingOf(e.s, 'PeerTurn') || {}).kinds || null;
  const consumedAtAsk = nCalls.drop !== d0.drop || nCalls.consume !== d0.consume;
  const ce = confirmIn(RE, e.tok, pe.delivery);
  ok(gateOf(String(pe.context || '').includes('MSG-E')) && TYPED_ONLY.every((t) => !String(pe.context).includes(t)) && JSON.stringify(kindsE) === '["msg-stash"]' && !TC.pendingOf(e.s),
    '⑩e the peer ask composes the waiting entry and NOTHING a typed turn carries (no status notice, no preamble, no task context, no cwd notice) — its one delivery (route PeerTurn) stages the msg-stash rider alone', { context: String(pe.context || '').slice(0, 300), kinds: kindsE });
  ok(ce === 200 && !consumedAtAsk && nCalls.drop === d0.drop && nCalls.consume === d0.consume && (notices.get('claude:' + e.cid) || []).length === 1 && e.s._cwdRecreated === true && e.s._toolsIntroSeen === false && !(e.s._groupSeenAt && 'tg-e' in e.s._groupSeenAt) && e.s._preambleSeen === undefined && !inStash(e.cid, 'MSG-E'),
    '⑩e …and at its confirm the entry is taken while NO status notice was read, dropped or consumed and NO mark moved (the group unseen, the preamble untold, the cwd notice and the tools intro still owed)', { calls: nCalls, notices: notices.get('claude:' + e.cid), marks: { cwd: e.s._cwdRecreated, tools: e.s._toolsIntroSeen, seen: e.s._groupSeenAt, pre: e.s._preambleSeen } });
  const er = twin(true), r0c = { ...nCalls };
  const per = askIn(REfull, er.tok, { turn: 'peer' });
  confirmIn(REfull, er.tok, per.delivery);
  ok(TYPED_ONLY.every((t) => String(per.context || '').includes(t)) && nCalls.drop > r0c.drop && (notices.get('claude:' + er.cid) || []).length === 0 && !!(er.s._groupSeenAt && 'tg-e' in er.s._groupSeenAt),
    '⑩e RED CONTROL a copy that calls the full composer for the peer ask: the status notice is CONSUMED, the task-context mark moved, the preamble and the cwd notice ride a turn nobody typed', { context: String(per.context || '').slice(0, 300), calls: nCalls });
  // ⑩f a TYPED turn's context is the RELEASE's byte for byte — against the release's own route (B-ea39 undone), a jobs caller present —
  // riders and marks alike; an unknown value of the parameter is the typed road. RED: B-ea39's route with the jobs gate read backwards
  const f1 = twin(true), f2 = twin(true), f3 = twin(true), f4 = twin(true), f5 = twin(true);
  const tf = askIn(REj, f1.tok), trel = askIn(RErel, f2.tok), tunk = askIn(REj, f3.tok, { turn: 'PEER' }), tunk2 = askIn(REj, f4.tok, { turn: ['peer', 'peer'] }), tflip = askIn(REflip, f5.tok);
  confirmIn(REj, f1.tok, tf.delivery); confirmIn(RErel, f2.tok, trel.delivery);
  const kindsOf = (x) => JSON.stringify(((TC.pendingOf(x.s) || {}).kinds) || null);
  ok(gateOf(TYPED_ONLY.every((t) => String(tf.context).includes(t)) && String(tf.context).includes('MSG-E') && String(tf.context).includes('JOBS-UPDATE-E')) && tf.context === trel.context && tf.context === tunk.context && tf.context === tunk2.context && f1.s._jobsEventsSeenTs === 4242 && f2.s._jobsEventsSeenTs === 4242 && kindsOf(f3) === kindsOf(f4),
    '⑩f a typed turn\'s context is byte for byte the RELEASE route\'s (B-ea39 undone), a jobs caller present (its update rides, its marker moves at the confirm on both), riders alike — and ?turn=PEER or a repeated parameter is the typed road', { typed: String(tf.context).slice(0, 200), same: [tf.context === trel.context, tf.context === tunk.context, tf.context === tunk2.context], marks: [f1.s._jobsEventsSeenTs, f2.s._jobsEventsSeenTs] });
  ok(!String(tflip.context).includes('JOBS-UPDATE-E') && tflip.context !== trel.context,
    '⑩f RED CONTROL B-ea39\'s route with the jobs gate read backwards: the typed turn loses its jobs update — the release comparison sees it', { flip: String(tflip.context).slice(0, 160) });
  // ⑩g the parameter set, nothing waiting ⇒ an EMPTY answer (no delivery, nothing read)
  const g1 = twin(false), g0 = { ...nCalls };
  const pg = askIn(RE, g1.tok, { turn: 'peer' });
  ok(pg.success === true && pg.context === '' && !('delivery' in pg) && !TC.pendingOf(g1.s, 'PeerTurn') && nCalls.drop === g0.drop && nCalls.consume === g0.consume && (notices.get('claude:' + g1.cid) || []).length === 1,
    '⑩g a peer ask with nothing waiting answers EMPTY — no delivery, the status notice not read, everything a typed turn carries still owed', pg);
  bare = true;
  const g2 = twin(false, { owed: false }), g3 = twin(false, { owed: false });
  const tg2 = askIn(RE, g2.tok), pg3 = askIn(RE, g3.tok, { turn: 'peer' });
  bare = false;
  ok(gateOf(/^<vibespace-reminder>[\s\S]+<\/vibespace-reminder>$/.test(String(tg2.context))) && pg3.context === '' && !('delivery' in pg3),
    '⑩g …and where a typed turn would get the per-turn reminder alone (nothing else owed), the peer ask still answers EMPTY: no reminder rides a turn nobody typed', { typed: String(tg2.context).slice(0, 160), peer: pg3.context });

  // ⑩p A PREAMBLE AS LARGE AS THE CAP (r10176: a conversation notices alone drive never has a typed turn to tell it): the peer ask reserves
  // NOTHING for it — a full stash rides up to its own caps. RED: today's reserve (ad0bb4d96) — nothing rides. Then a TYPED turn tells the
  // preamble whole, once; the stash's rest rides the turn after it
  E.preamble = '预'.repeat(3000); E.groups = false;   // 9 000 B of standing instructions, no group
  const full = (s) => { for (let i = 1; i <= 8; i++) L.stashFor(s.cid, { source: 'agent', kind: 'peer', fromName: 'alpha', text: `FULL-${i} ` + 'x'.repeat(390), ts: 1765000000000 + i * 1000 }); };
  const pz = twin(false, { owed: false }), pr = twin(false, { owed: false });
  full(pz); full(pr);
  const ppz = askIn(RE, pz.tok, { turn: 'peer' }), ppr = askIn(REreserve, pr.tok, { turn: 'peer' });
  const shownP = [1, 2, 3, 4, 5, 6, 7, 8].filter((i) => String(ppz.context || '').includes(`FULL-${i} `));
  ok(gateOf(shownP.join() === '3,4,5,6,7,8') && gateOf(/\(2 older message\(s\) held for your next turn\)/.test(String(ppz.context))) && !String(ppz.context).includes('预') && JSON.stringify(((TC.pendingOf(pz.s, 'PeerTurn') || {}).kinds) || null) === '["msg-stash"]',
    '⑩p a pending preamble as large as the cap, a full stash (8), a peer ask: the stash rides up to its OWN caps — the newest 6, the 2 older said held — and no room went to the preamble it never sends', { shown: shownP, bytes: Buffer.byteLength(String(ppz.context || '')) });
  ok(!String(ppr.context || '').includes('FULL-8 '),
    '⑩p RED CONTROL today\'s reserve (ad0bb4d96: the peer ask counts the pending preamble): the newest entry does not fit — nothing of the stash rides', { red: String(ppr.context || '').slice(0, 120) });
  confirmIn(RE, pz.tok, ppz.delivery);
  const ty1 = askIn(RE, pz.tok); confirmIn(RE, pz.tok, ty1.delivery);
  const ty2 = askIn(RE, pz.tok); confirmIn(RE, pz.tok, ty2.delivery);
  ok(gateOf(String(ty1.context || '').includes(E.preamble)) && gateOf(String(ty1.context).startsWith('<vibespace-user-instructions>')) && !String(ty2.context || '').includes('预') && gateOf(String(ty2.context || '').includes('FULL-1 ') && String(ty2.context).includes('FULL-2 ')),
    '⑩p …the TYPED turn after those peer turns tells the preamble WHOLE (all 9 000 B of it), and ONCE: the typed turn after it carries the stash\'s rest, not the preamble again', { ty1: Buffer.byteLength(String(ty1.context || '')), ty2: String(ty2.context || '').slice(0, 120) });
  E.preamble = 'PREAMBLE-E'; E.groups = true;

  for (const w of [WID, RWID, XWID, XRWID]) { try { kids[w].kill('SIGTERM'); } catch { } }
  await until(() => [WID, RWID, XWID, XRWID].every((w) => kids[w].exitCode !== null || kids[w].signalCode !== null), 5000);
  try { srv.close(); } catch { } try { L.flush(); } catch { } try { store.close(); } catch { }
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
