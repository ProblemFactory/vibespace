#!/usr/bin/env node
// B-60a0 U1 (主开发 r12130 / r12131, lane bl-jobs): A MESSAGE THAT JUMPS THE QUEUE — THE HUB's PART. Gate row `test-msg-jump`, fast.
// The sender's level (`vibespace-msg send <agent> --jump gap|now|kill`) is judged in full BEFORE anything is posted, and again
// at the delivery ladder's door; a jump is a wake in every count and pace; a machine paired to this hub is not served yet; an idle
// target is served as the wake it is; a busy target is served only where its harness takes the message into its running turn
// (the gap, through the CLI's own inbox) — every other level waits for a wrapper that serves it (U2 / U3), refused with words.
//   §1 THE ROUTE over the REAL agent routes, the REAL groups engine and the REAL ladder (stand-in sessions, a stand-in CLI inbox,
//      a stand-in spend authorizer, a stand-in machines index)
//   §2 THE LADDER's DOOR: its verdict, and its second judgement where every delivery passes
//   §3 THE ENGINE: a paced jump is never parked as a plain wake; a stopped target's jump is said «owed»
//   §4 THE CLI against a stub server: the level's closed list, the body, the reply line
// Every product line with its RED: a mutant copy (scripts/mutant-copy.mjs) with that one line taken out, read by the same leg.
import { scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker({ whole: true });
const ROOT = scratch('msg-jump');
const cleanup = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });

/** a red control's product edit, its anchor judged BY NAME: anything but exactly one match is this suite's own red row */
function editAnchor(text, from, to, file) {
  const n = String(text).split(from).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(from).slice(0, 120)} — found ${n} times, one meant: the red copy is not the edit it names`);
  return String(text).replace(from, to);
}
const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
const M = mutantCopies('msg-jump', REPO);
const SRC = (f) => fs.readFileSync(path.join(REPO, f), 'utf-8');
const AR0 = require(path.join(REPO, 'src/agent-routes.js'));
const D0 = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const GE0 = require(path.join(REPO, 'src/server/groups-engine.js'));
const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));

const A = 'aaaaaaaa-1111-4000-8000-000000000001';   // alpha — the sender (claude)
const B = 'bbbbbbbb-2222-4000-8000-000000000002';   // beta — a claude target (its CLI's own inbox)
const C = 'cccccccc-3333-4000-8000-000000000003';   // gamma — an Antigravity target (no input into a running turn)
const D = 'dddddddd-4444-4000-8000-000000000004';   // delta — reachable, but in no Task Group of alpha's
const E = 'eeeeeeee-5555-4000-8000-000000000005';   // epsilon — runs on a machine paired to this hub (no local session)
let worlds = 0;
/** ONE WORLD: the routes, the engine and the ladder — the real modules, or a red copy of one of them */
function world({ AR = AR0, DELIVER = D0, GE = GE0 } = {}) {
  const dataDir = path.join(ROOT, 'w' + (++worlds));
  fs.mkdirSync(dataDir, { recursive: true });
  const store = createChannelStore({ dir: path.join(dataDir, 'channels') });
  const roster = [
    { cid: A, name: 'alpha', groups: ['tg1'], reachability: null },
    { cid: B, name: 'beta', groups: ['tg1'], reachability: null },
    { cid: C, name: 'gamma', groups: ['tg1'], reachability: null },
    { cid: D, name: 'delta', groups: ['tg2'], reachability: 'messageable' },
    { cid: E, name: 'epsilon', groups: ['tg1'], reachability: null },
  ];
  const backend = { [A]: 'claude', [B]: 'claude', [C]: 'antigravity', [D]: 'claude' };
  const sessions = new Map();
  for (const r of roster) if (backend[r.cid]) sessions.set('w-' + r.cid.slice(-4), { claudeSessionId: r.cid, name: r.name, mode: 'chat', backend: backend[r.cid], cwd: '/tmp', agentToken: 'vsst_' + r.cid.slice(-4), _isStreaming: false, _turnStateSeen: true });
  const auths = [], posts = [], parked = [];
  const deliver = DELIVER.create({
    dataDir, activeSessions: sessions, serverSetting: () => undefined,
    peerMsg: { findPeer: (cid) => ([...sessions.values()].some((x) => x.claudeSessionId === cid) ? { name: cid, socketPath: '/dev/null' } : null), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text }); return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) },
    emitPeerCard: () => { },
    authorizeSpend: (req) => { auths.push({ reason: req.reason, cid: req.cid }); return { ok: true, identity: { key: 'slot-1' } }; },
    noteSpend: () => { }, releaseSpend: () => { },
    getHosts: () => ({}), getConvIndex: () => ({ ownerHost: (cid) => (cid === E ? 'h-paired' : null) }),
  });
  const spy = Object.assign(Object.create(deliver), { parkOwedWake: (...a) => { parked.push(a[0]); return deliver.parkOwedWake(...a); } });
  let t = Date.UTC(2026, 11, 14, 10, 0, 0);
  const eng = GE.create({ store, deliver: spy, broadcast: () => { }, now: () => (t += 1000), roster: () => roster, groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } });
  const jm = { ready: true, jobByToken: (tok) => (tok === 'jbt_owned' ? { id: 'j1', owner: { conversation: { id: A } } } : null), jobs: new Map() };
  const routes = {};
  const app = { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; }, put() { }, delete() { }, use() { } };
  AR.setupAgentRoutes({
    app, activeSessions: sessions,
    tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => null },
    sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() { } }, SessionStatusManager: { renderNotices: () => '' },
    userTodos: {}, sessionStatusKey: (s) => 'claude:' + s.claudeSessionId, serverSetting: () => undefined,
    integrationEnabled: () => true, scheduleCtxSync() { }, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jm, deliver,
    getGroups: () => eng,
  });
  const call = (p, body, token = 'vsst_' + A.slice(-4)) => new Promise((resolve) => {
    let status = 200;
    const res = { status(s) { status = s; return this; }, json(o) { resolve({ status, body: o }); } };
    const h = routes['POST ' + p];
    if (!h) return resolve({ status: 0, body: { error: 'no route ' + p } });
    h({ headers: { authorization: 'Bearer ' + token }, body: body || {}, query: {} }, res);
  });
  const busy = (cid, on) => { for (const s of sessions.values()) if (s.claudeSessionId === cid) s._isStreaming = on; };
  const stop = (cid) => { for (const [k, s] of [...sessions]) if (s.claudeSessionId === cid) sessions.delete(k); };
  let n = 0;
  const send = (to, jump, token) => call('/api/agent/msg/send', { to, text: `a jump ${++n}`, ...(jump === undefined ? {} : { jump }) }, token);
  return { call, send, busy, stop, posts, auths, parked, deliver, eng, store };
}
/** a red copy of ONE product module, the named line taken out */
const red = (file, from, to, tag) => M.load(file, editAnchor(SRC(file), from, to, file), tag);
const ROUTES = 'src/agent-routes.js', LADDER = 'src/server/conversation-deliver.js', ENGINE = 'src/server/groups-engine.js';

console.log('§1 THE ROUTE — judged in full before anything is posted');
// (1) the closed list
const LIST_LINE = "  if (jump !== null && !GROUPS_MODEL.JUMP_LEVELS.includes(jump)) return res.status(400).json({ error: `a jump's level is one of ${GROUPS_MODEL.JUMP_LEVELS.join(', ')} — nothing was sent`, code: 'bad-jump' });\n";
const leg1 = async (w) => { const r = await w.send('beta', 'soon'); return { r, posts: w.posts.length, auths: w.auths.length }; };
{
  const g = await leg1(world());
  ok(g.r.status === 400 && g.r.body.code === 'bad-jump' && g.posts === 0 && g.auths === 0, '(1) a level outside gap / now / kill ⇒ 400 bad-jump, NOTHING posted, nobody woken', g);
  const x = await leg1(world({ AR: red(ROUTES, LIST_LINE, '', 'no-list') }));
  ok(!(x.r.status === 400 && x.r.body.code === 'bad-jump'), '(1) RED: the route without its closed list does not answer bad-jump itself', x);
}
// (2) a group target
const GROUP_LINE = "      if (tgt.kind === 'group') return res.status(400).json({ error: 'a jump names ONE agent — a group post takes no level; nothing was sent', code: 'jump-group' });\n";
const leg2 = async (w) => {
  const c = await w.call('/api/agent/msg/group', { op: 'create', name: 'crew', members: ['beta'], quiet: true });
  const before = w.posts.length;
  const r = await w.call('/api/agent/msg/send', { to: c.body.group && c.body.group.id, text: 'to the crew', jump: 'gap' });
  return { r, posted: w.posts.length - before };
};
{
  const g = await leg2(world());
  ok(g.r.status === 400 && g.r.body.code === 'jump-group' && g.posted === 0, '(2) a jump into a GROUP ⇒ 400 jump-group (a jump names one agent), nothing posted', g);
  const x = await leg2(world({ AR: red(ROUTES, GROUP_LINE, '', 'no-group-fence') }));
  ok(x.r.status === 200, '(2) RED: without the fence the group post goes out (its level silently dropped)', x);
}
// (3) who may: now / kill ask a shared Task Group; gap the wake's reach
const REACH_FROM = "if (jump !== 'gap' && !ge.sharesGroup(myCid, tgt.cid)) return res.status(403)";
const leg3 = async (w) => ({ now: await w.send('delta', 'now'), gap: await w.send('delta', 'gap'), job: await w.send('delta', 'kill', 'jbt_owned') });
{
  const g = await leg3(world());
  ok(g.now.status === 403 && g.now.body.code === 'jump-reach', '(3) «now» to a reachable conversation in NO shared Task Group ⇒ 403 jump-reach', g.now);
  ok(g.gap.status === 200 && g.gap.body.jump && g.gap.body.jump.outcome === 'ran', '(3) CONTROL: «gap» to the same conversation is the wake\'s reach — served (idle: it ran)', g.gap);
  ok(g.job.status === 403 && g.job.body.code === 'jump-reach', '(3) a JOB token reaches what its owner reaches, never more: «kill» refused the same way', g.job);
  const x = await leg3(world({ AR: red(ROUTES, REACH_FROM, "if (false) return res.status(403)", 'no-reach') }));
  ok(x.now.status !== 403, '(3) RED: without the Task-Group fence a «now» crosses unrelated groups', x.now);
}
// (4)-(8) the ladder's verdict through the route
{
  const w = world();
  let r = await w.send('beta', 'now');
  ok(r.status === 200 && r.body.jump && r.body.jump.level === 'now' && r.body.jump.outcome === 'ran' && w.auths.length === 1 && w.auths[0].reason === 'peer-message' && w.posts.length === 1,
    '(4) an IDLE target is SERVED as the wake it is (its level unused): one post, one authorization as peer-message (r12131 (c))', { r, auths: w.auths });
  w.busy(B, true);
  r = await w.send('beta', 'gap');
  ok(r.status === 429 && r.body.code === 'jump-paced', '(9a) a second jump within the target\'s 30 s floor ⇒ 429 jump-paced (a jump is a wake in every pace)', r);
}
{
  const w = world();
  w.busy(B, true);
  const r = await w.send('beta', 'gap');
  ok(r.status === 200 && r.body.jump && r.body.jump.outcome === 'into-turn' && w.posts.length === 1 && w.auths.length === 1,
    '(5) a BUSY claude target at «gap» ⇒ into its running turn by the CLI\'s own inbox (read at its next step; nothing cut)', { r, posts: w.posts.length });
}
const UNSERVED_FROM = "    return { ok: false, code: 'jump-unserved', why:";
const leg6 = async (w) => { w.busy(B, true); const r = await w.send('beta', 'now'); return { r, posts: w.posts.length, auths: w.auths.length }; };
{
  const g = await leg6(world());
  ok(g.r.status === 409 && g.r.body.code === 'jump-unserved' && g.posts === 0 && g.auths === 0, '(6) a BUSY claude target at «now» ⇒ 409 jump-unserved — no wrapper serves it yet; nothing posted, nothing authorized', g);
  const x = await leg6(world({ DELIVER: red(LADDER, UNSERVED_FROM, "    return { ok: true, outcome: 'idle' }; return { ok: false, code: 'jump-unserved', why:", 'serves-all') }));
  ok(x.r.status === 200 && x.posts === 1, '(6) RED: a ladder that serves every level sends a «now» as a plain wake into the running turn', x);
}
{
  const w = world();
  w.busy(C, true);
  const r = await w.send('gamma', 'gap');
  ok(r.status === 409 && r.body.code === 'jump-unserved', '(7) a BUSY Antigravity target at «gap» ⇒ jump-unserved (its harness takes no message into a running turn; U3 serves it)', r);
}
const PAIRED_FROM = "    if (!s) return ownerHostOf(cid) ? {";
const leg8 = async (w) => { const r = await w.send('epsilon', 'gap'); return { r, posts: w.posts.length }; };
{
  const g = await leg8(world());
  ok(g.r.status === 409 && g.r.body.code === 'jump-unserved' && /a machine paired to this hub, and a jump does not reach that machine yet/.test(g.r.body.error) && g.posts === 0, '(8) a conversation on a machine PAIRED to this hub ⇒ 409 jump-unserved, NOT SERVED YET (r12134: this hub\'s own conversation; U5 carries a level there)', g);
  const x = await leg8(world({ DELIVER: red(LADDER, PAIRED_FROM, "    if (!s) return false ? {", 'crosses') }));
  ok(!(x.r.status === 409 && /paired to this hub/.test(String(x.r.body.error))), '(8) RED: a ladder that never asks where it runs posts the jump toward that machine as a plain wake', x);
}
// (9) the pace — reserved before the post, handed to its one wake; (10) handed back when no wake was tried
const PACE_FROM = "      if (typeof mayWake === 'function') {\n        const paceAnswer = mayWake(tgt.cid);";
const leg9 = async (w) => { const a = await w.send('beta', 'gap'); const p0 = w.posts.length; const b = await w.send('beta', 'gap'); return { a, b, posted2: w.posts.length - p0 }; };
{
  const g = await leg9(world());
  ok(g.a.status === 200 && g.b.status === 429 && g.b.body.code === 'jump-paced' && g.posted2 === 0, '(9) the pace BEFORE the post: a second jump inside the floor ⇒ 429, nothing posted (never parked as a plain wake)', g);
  const x = await leg9(world({ AR: red(ROUTES, PACE_FROM, "      if (false) {\n        const paceAnswer = mayWake(tgt.cid);", 'no-pace') }));
  ok(x.b.status === 200 && x.b.body.jump && x.b.body.jump.code === 'paced', '(9) RED: without the route\'s pace the second jump is POSTED and its wake refused after it', x.b);
}
const REFUND_LINE = "    if (jumpSlot && !jumpSlot.taken) jumpSlot.refund();   // B-60a0: no wake was tried (a refusal before the post's wake) — the slot goes back\n";
const leg10 = async (w) => {
  const first = await w.send('beta', undefined);   // the pair group, plain
  const gid = first.body.group && first.body.group.id;
  await w.call('/api/agent/msg/group', { op: 'notify', group: gid, notify: 'mute' }, 'vsst_' + B.slice(-4));
  const muted = await w.send('beta', 'gap');
  await w.call('/api/agent/msg/group', { op: 'notify', group: gid, notify: 'next-turn' }, 'vsst_' + B.slice(-4));
  const again = await w.send('beta', 'gap');
  return { muted, again };
};
{
  const g = await leg10(world());
  ok(g.muted.status === 200 && g.muted.body.jump && g.muted.body.jump.outcome === 'not-woken', '(10) a target whose notify mode takes no wake: the jump is said not-woken', g.muted);
  ok(g.again.status === 200, '(10) …and its reserved slot went BACK: the next jump to it is not paced', g.again);
  const x = await leg10(world({ AR: red(ROUTES, REFUND_LINE, '', 'no-refund') }));
  ok(x.again.status === 429, '(10) RED: without the hand-back the untried wake floors the next jump', x.again);
}

console.log('§2 THE LADDER\'s DOOR — judged again where every delivery passes, before the spend gate holds anything');
const DOOR_FROM = "    if (opts.jump != null) { const jv = jumpVerdict(cid, String(opts.jump));";
const leg11 = async (w) => { w.busy(B, true); const r = await w.deliver.deliverToConversation(B, 'the report', { kind: 'peer', spendReason: 'peer-message', jump: 'now' }); return { r, auths: w.auths.length, posts: w.posts.length }; };
{
  const g = await leg11(world());
  ok(g.r.ok === false && g.r.refused === 'jump' && g.r.code === 'jump-unserved' && g.auths === 0 && g.posts === 0, '(11) a turn that began between the route and the ladder: refused AT THE DOOR, nothing authorized, nothing posted', g);
  const x = await leg11(world({ DELIVER: red(LADDER, DOOR_FROM, "    if (false) { const jv = jumpVerdict(cid, String(opts.jump));", 'no-door') }));
  ok(x.r.ok === true && x.posts === 1, '(11) RED: a ladder without its door delivers the «now» as a plain message into the running turn', x);
}
{
  const w = world();
  const v = (cid, lv) => { const r = w.deliver.jumpVerdict(cid, lv); return r.ok ? r.outcome : r.code; };
  const z = 'ffffffff-6666-4000-8000-000000000006';   // runs nowhere: a stopped conversation
  const seen = { idle: v(B, 'kill'), stopped: v(z, 'now'), bad: v(B, 'soon') };
  ok(seen.idle === 'idle' && seen.stopped === 'idle' && seen.bad === 'bad-jump', '(12) the verdict: an idle or STOPPED target is served as a wake (its resume owed), an unknown level refused', seen);
}

console.log('§3 THE ENGINE — the one target\'s outcome, from the ladder\'s own answer');
const GUARD_FROM = "      if (pace !== true && jump && m === jumpFor) {";
const leg13 = async (w) => {
  const paced = Object.assign(() => ({ rule: 'floor', retryInMs: 5000 }), { refund() { } });
  const r = await w.eng.sendToAgent({ from: A, to: B, text: 'held?', jump: 'gap', mayWake: paced });
  return { jump: r.jump || null, parked: w.parked.length };
};
{
  const g = await leg13(world());
  ok(!!g.jump && g.jump.outcome === 'refused' && g.jump.code === 'paced' && g.parked === 0, '(13) a pace that refuses the jump\'s own target is never PARKED as a plain wake', g);
  const x = await leg13(world({ GE: red(ENGINE, GUARD_FROM, "      if (false) {", 'parks') }));
  ok(x.parked === 1, '(13) RED: an engine without its guard parks the jump as a plain wake (its level lost)', x);
}
const OWED_FROM = "        if (owe && owe.parked && jumped && jump && m === jumpFor) jumped = { level: jump, outcome: 'owed' };";
const leg14 = async (w) => { await w.send('beta', undefined); w.stop(B); const r = await w.eng.sendToAgent({ from: A, to: B, text: 'for a stopped one', jump: 'gap' }); return r.jump || null; };
{
  const j = await leg14(world());
  ok(!!j && j.outcome === 'owed', '(14) a STOPPED target: the jump is served as the wake it is — its resume OWED, said «owed» (never «refused»)', j);
  const x = await leg14(world({ GE: red(ENGINE, OWED_FROM, "        if (false) jumped = null;", 'no-owed') }));
  ok(!(x && x.outcome === 'owed'), '(14) RED: an engine without the line says the owed resume «refused»', x);
}

const AUDIT_FROM = "spendWhy: (r && r.why) || null, ...(jump ? { jump } : {}) }); } catch { }";
const leg17 = async (w) => { await w.send('beta', 'gap'); return w.store.auditTail({ limit: 50 }).filter((a) => a.kind === 'group-wake' && a.member === B); };
{
  const g = await leg17(world());
  ok(g.length === 1 && g[0].jump === 'gap' && g[0].ok === true, '(17) the group-wake audit names the jump\'s level: who jumped whom at which level is read there (r12134)', g);
  const x = await leg17(world({ GE: red(ENGINE, AUDIT_FROM, "spendWhy: (r && r.why) || null }); } catch { }", 'no-audit-level') }));
  ok(x.length === 1 && x[0].jump === undefined, '(17) RED: an engine without the field writes the wake with no level', x);
}

console.log('§4 THE CLI against a stub server');
const CLI = path.join(REPO, 'data/bin/vibespace-msg');
let reply = null;
const bodies = [];
const srv = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    if (req.method === 'POST' && new URL(req.url, 'http://x').pathname === '/api/agent/msg/send') bodies.push(body ? JSON.parse(body) : null);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(reply || { posted: true, group: { id: 'g-00000001', name: 'alpha & beta', pair: true }, woke: [], refused: [], nextTurn: [], queued: [], intoTurn: [] }));
  });
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const API = `http://127.0.0.1:${srv.address().port}`;
const run = (args, cli = CLI) => new Promise((resolve) => {
  execFile(process.execPath, [cli, ...args], { encoding: 'utf-8', env: { PATH: process.env.PATH, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: 'vsst_cli' }, timeout: 15000 },
    (err, stdout, stderr) => resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, out: stdout || '', err: stderr || '' }));
});
const CLI_LIST_FROM = "      if (!JUMP_LEVELS.includes(flags.jump)) {";
{
  let b0 = bodies.length;
  const bare = await run(['send', 'beta', 'hello', '--jump']);
  ok(bare.code === 1 && /--jump takes a level — gap, now, kill/.test(bare.err) && bodies.length === b0, '(15) a BARE --jump ⇒ exit 1, the levels said, NOTHING sent', bare);
  b0 = bodies.length;
  const odd = await run(['send', 'beta', 'hello', '--jump', 'soon']);
  ok(odd.code === 1 && bodies.length === b0, '(15) an unknown level ⇒ exit 1, nothing sent', odd);
  const redCli = M.write('data/bin/vibespace-msg', editAnchor(SRC('data/bin/vibespace-msg'), CLI_LIST_FROM, '      if (false) {', 'data/bin/vibespace-msg'), 'cli-no-list');
  b0 = bodies.length;
  const x = await run(['send', 'beta', 'hello', '--jump', 'soon'], redCli);
  ok(bodies.length === b0 + 1, '(15) RED: a CLI without its closed list sends the unknown level on', x);
  reply = { posted: true, group: { id: 'g-00000001', name: 'alpha & beta', pair: true }, woke: ['beta'], refused: [], nextTurn: [], queued: [], intoTurn: ['beta'], jump: { level: 'gap', outcome: 'into-turn' } };
  const sent = await run(['send', 'beta', 'hello', '--jump', 'gap']);
  const b = bodies[bodies.length - 1] || {};
  ok(sent.code === 0 && b.jump === 'gap' && b.wake === true, '(16) --jump gap ⇒ the body carries the level and a WAKE (a jump is always a wake)', b);
  ok(/jump \(gap\): handed into beta's running turn/.test(sent.out) && !/delivered/.test(sent.out), '(16) the reply says what the jump DID — into the running turn — never «delivered»', sent.out);
  reply = { ...reply, woke: [], intoTurn: [], queued: [{ name: 'beta', since: null }], jump: { level: 'now', outcome: 'waits' } };
  const waits = await run(['send', 'beta', 'hello again', '--jump', 'now']);
  ok(/jump \(now\): beta's turn began first — it waits behind that turn/.test(waits.out) && !/delivered/.test(waits.out), '(16) a jump whose target\'s turn began first is said WAITING, its level not used', waits.out);
}
srv.close();
for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 1, label: 'red copies: ' })) ok(c.pass === true, c.name, c.detail);
report();
