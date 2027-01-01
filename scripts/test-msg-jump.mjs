#!/usr/bin/env node
// B-60a0 U1 (主开发 r12130 / r12131, lane bl-jobs): A MESSAGE THAT JUMPS THE QUEUE — THE HUB's PART. Gate row `test-msg-jump`, fast.
// The sender's level (`vibespace-msg send <agent> --jump gap|now|kill`) is judged in full BEFORE anything is posted, and again
// at the delivery ladder's door; a jump is a wake in every count and pace; a machine paired to this hub is refused (no «yet»); an idle
// target is served as the wake it is; a busy target is served only where its harness takes the message into its running turn
// (the gap, through the CLI's own inbox) — every other level waits for a wrapper that serves it (U2 / U3), refused with words.
//   §1 THE ROUTE over the REAL agent routes, the REAL groups engine and the REAL ladder (stand-in sessions, a stand-in CLI inbox,
//      a stand-in spend authorizer, a stand-in machines index)
//   §2 THE LADDER's DOOR: its verdict, and its second judgement where every delivery passes
//   §3 THE ENGINE: a paced jump is never parked as a plain wake; a stopped target's jump is said «owed»
//   §4 THE CLI against a stub server: the level's closed list, the body, the reply line
//   §6 THE HUB BEGAN IN THE MIDDLE OF A TURN: each of the four programs, by its wrapper's own file; not known is not idle; the real wrapper of Codex stops
// Every product line with its RED: a mutant copy (scripts/mutant-copy.mjs) with that one line taken out, read by the same leg.
import { scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFile, spawn } from 'node:child_process';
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
const F = 'f0f0f0f0-7777-4000-8000-000000000007';   // phi — a far session the hub holds a LOCAL record of (`host`)
const Z = 'abababab-8888-4000-8000-000000000008';   // zeta — in the roster, its Task Groups unread, running nowhere
let worlds = 0;
/** ONE WORLD: the routes, the engine and the ladder — the real modules, or a red copy of one of them */
function world({ AR = AR0, DELIVER = D0, GE = GE0, routeDeliver = (d) => d, engineAs = (e) => e, wrap = {}, alsoInbox = [], onAuthorize = null, withHold = false, common = [] } = {}) {   // common: the Task Groups alpha and delta are both of (row B-96a4: as the roster lists them); r13239: alsoInbox (a wrapped conversation that ALSO has a CLI inbox), onAuthorize (a move begun inside the spend gate)
  const dataDir = path.join(ROOT, 'w' + (++worlds));
  fs.mkdirSync(dataDir, { recursive: true });
  const store = createChannelStore({ dir: path.join(dataDir, 'channels') });
  const roster = [
    { cid: A, name: 'alpha', groups: ['tg1', ...common], reachability: null },
    { cid: B, name: 'beta', groups: ['tg1'], reachability: null },
    { cid: C, name: 'gamma', groups: ['tg1'], reachability: null },
    { cid: D, name: 'delta', groups: ['tg2', ...common], reachability: 'messageable' },
    { cid: E, name: 'epsilon', groups: ['tg1'], reachability: null },
    { cid: F, name: 'phi', groups: ['tg1'], reachability: null },      // a FAR session the hub holds a local record of (its `host`)
    { cid: Z, name: 'zeta', groups: [], reachability: 'messageable' }, // in the roster, its Task Groups not read; runs nowhere: STOPPED
  ];
  const backend = { [A]: 'claude', [B]: 'claude', [C]: 'antigravity', [D]: 'claude' };
  const sessions = new Map();
  for (const r of roster) if (backend[r.cid]) sessions.set('w-' + r.cid.slice(-4), { claudeSessionId: r.cid, name: r.name, mode: 'chat', backend: backend[r.cid], cwd: '/tmp', agentToken: 'vsst_' + r.cid.slice(-4), _isStreaming: false, _turnStateSeen: true });
  sessions.set('w-far', { claudeSessionId: F, name: 'phi', mode: 'chat', backend: 'claude', cwd: '/tmp', host: 'h-far', _isStreaming: false, _turnStateSeen: true });
  // B-60a0 U2: a conversation RUN BY A WRAPPER this hub holds (`wrap`: cid → { backend, caps }) — its side file states the caps (as the
  // wrapper writes them), its stand-in pty takes the rpc rung's frames
  const frames = [], spends = [];
  for (const [cid, o] of Object.entries(wrap)) {
    for (const [wid, s] of sessions) {
      if (s.claudeSessionId !== cid) continue;
      s.backend = o.backend; s.pty = { write: (l) => frames.push(JSON.parse(String(l))) };
      fs.mkdirSync(path.join(dataDir, 'session-buffers'), { recursive: true });
      fs.writeFileSync(path.join(dataDir, 'session-buffers', wid + '.json'), JSON.stringify({ pid: process.pid, startedAt: Date.now(), mode: 'chat', backend: o.backend, caps: o.caps }));
    }
  }
  const auths = [], posts = [], parked = [], releases = [];
  const deliver = DELIVER.create({
    dataDir, activeSessions: sessions, serverSetting: () => undefined,
    peerMsg: { findPeer: (cid) => ((!wrap[cid] || alsoInbox.includes(cid)) && [...sessions.values()].some((x) => x.claudeSessionId === cid) ? { name: cid, socketPath: '/dev/null' } : null), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text }); return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) },   // U2: a wrapped conversation has no CLI inbox (the rpc rung serves it)
    emitPeerCard: () => { },
    authorizeSpend: (req) => { auths.push({ reason: req.reason, cid: req.cid }); if (typeof onAuthorize === 'function') onAuthorize(sessions, req); return { ok: true, identity: { key: 'slot-1' }, ...(withHold ? { hold: { n: auths.length } } : {}) }; },   // withHold: the authorization HOLDS a slot, so a hold given back is seen (releaseSpend)
    noteSpend: (c) => { spends.push(c); }, releaseSpend: () => { releases.push(1); },
    getHosts: () => ({}), getConvIndex: () => ({ ownerHost: (cid) => (cid === E ? 'h-paired' : null) }),
  });
  const spy = Object.assign(Object.create(deliver), { parkOwedWake: (...a) => { parked.push(a[0]); return deliver.parkOwedWake(...a); } });
  let t = Date.UTC(2026, 11, 14, 10, 0, 0);
  const eng = GE.create({ store, deliver: spy, broadcast: () => { }, now: () => (t += 1000), roster: () => roster, groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } });
  const engRoute = engineAs(eng);
  const jm = { ready: true, jobByToken: (tok) => (tok === 'jbt_owned' ? { id: 'j1', owner: { conversation: { id: A } } } : null), jobs: new Map() };
  const routes = {};
  const app = { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; }, put() { }, delete() { }, use() { } };
  AR.setupAgentRoutes({
    app, activeSessions: sessions,
    tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => null },
    sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() { } }, SessionStatusManager: { renderNotices: () => '' },
    userTodos: {}, sessionStatusKey: (s) => 'claude:' + s.claudeSessionId, serverSetting: () => undefined,
    integrationEnabled: () => true, scheduleCtxSync() { }, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jm, deliver: routeDeliver(deliver),
    getGroups: () => engRoute,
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
  const moving = (cid, on = true) => { for (const s of sessions.values()) if (s.claudeSessionId === cid) s._moveHold = on; };   // r13239: a move in flight (the rung's own exclusion)
  let n = 0;
  const send = (to, jump, token) => call('/api/agent/msg/send', { to, text: `a jump ${++n}`, ...(jump === undefined ? {} : { jump }) }, token);
  return { call, send, busy, stop, moving, posts, auths, parked, deliver, eng, store, frames, spends, releases, sessions, roster };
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
const REACH_FROM = "if ((jump !== 'gap' || jv.outcome === 'jump') && !jv.stopped && !ge.sharesGroup(myCid, tgt.cid)) return res.status(403)";   // r13016 (1): the fence follows what the level does
const leg3 = async (w) => ({ now: await w.send('delta', 'now'), gap: await w.send('delta', 'gap'), job: await w.send('delta', 'kill', 'jbt_owned') });
{
  const g = await leg3(world());
  ok(g.now.status === 403 && g.now.body.code === 'jump-reach', '(3) «now» to a reachable conversation in NO shared Task Group ⇒ 403 jump-reach', g.now);
  ok(g.gap.status === 200 && g.gap.body.jump && g.gap.body.jump.outcome === 'ran', '(3) CONTROL: «gap» to the same conversation is the wake\'s reach — served (idle: it ran)', g.gap);
  ok(g.job.status === 403 && g.job.body.code === 'jump-reach', '(3) a JOB token reaches what its owner reaches, never more: «kill» refused the same way', g.job);
  const x = await leg3(world({ AR: red(ROUTES, REACH_FROM, "if (false) return res.status(403)", 'no-reach') }));
  ok(x.now.status !== 403, '(3) RED: without the Task-Group fence a «now» crosses unrelated groups', x.now);
  // row B-96a4: the one Task Group both are of is ARCHIVED: it joins nobody, so neither stops the other; living, it does (the control)
  const shelved = [require(path.join(REPO, 'src/grant-model.js')).markOut('tg9')], lives = await leg3(world({ common: ['tg9'] })), shut = await leg3(world({ common: shelved })), RAW = await leg3(world({ common: shelved, GE: red(ENGINE, 'return GM.sharesGroup(a.groups, b.groupsIn || b.groups);', 'return (a.groups || []).some((g) => (b.groups || []).includes(g));', 'raw-lists') }));
  ok(lives.now.status === 200 && lives.job.body.code === 'jump-paced' && shut.now.status === 403 && shut.now.body.code === 'jump-reach' && shut.job.status === 403 && shut.gap.status === 200, '(3) one Task Group in common, ARCHIVED: «now» and «kill» are refused as between strangers, and a plain word still goes; living: the first is served, and the next in the same moment waits for its pace alone', { lives: [lives.now.status, lives.job.status, lives.job.body.code], shut: [shut.now, shut.job.status, shut.gap.status] });
  ok(RAW.now.status === 200, '(3) RED (the two lists as they are): one conversation of an archived Task Group stops the other', RAW.now);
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
  ok(g.r.status === 409 && g.r.body.code === 'jump-unserved' && g.posts === 0 && g.auths === 0 && /send it without --jump and it goes the way this conversation takes any message/.test(g.r.body.error) && !/waits for that turn's end/.test(g.r.body.error), '(6) a BUSY claude target at «now» ⇒ 409 jump-unserved — no wrapper serves it yet; nothing posted, nothing authorized; its words true for every harness (r12158 S3)', g);
  const x = await leg6(world({ DELIVER: red(LADDER, UNSERVED_FROM, "    return { ok: true, outcome: 'idle' }; return { ok: false, code: 'jump-unserved', why:", 'serves-all') }));
  ok(x.r.status === 200 && x.posts === 1, '(6) RED: a ladder that serves every level sends a «now» as a plain wake into the running turn', x);
}
{
  const w = world();
  w.busy(C, true);
  const r = await w.send('gamma', 'gap');
  ok(r.status === 409 && r.body.code === 'jump-unserved', '(7) a BUSY Antigravity target at «gap» ⇒ jump-unserved (its harness takes no message into a running turn; U3 serves it)', r);
}
const FAR_RULE = 'const far = s ? !!s.host : !!ownerHostOf(cid),';
const leg8 = async (w) => { const r = await w.send('epsilon', 'gap'); return { r, posts: w.posts.length }; };
{
  const g = await leg8(world());
  ok(g.r.status === 409 && g.r.body.code === 'jump-unserved' && /another machine of this hub \(one paired to it, or one it reaches by ssh\), and a «gap» jump does not reach that machine — nothing was sent; send it without --jump$/.test(g.r.body.error) && g.posts === 0, '(8) a conversation on a machine PAIRED to this hub ⇒ 409 jump-unserved, REFUSED in words that say only what is true (r12134: this hub\'s own conversation; r14768: no «yet» — no level rides that road)', g);
  const x = await leg8(world({ DELIVER: red(LADDER, FAR_RULE, 'const far = false,', 'crosses') }));
  ok(!(x.r.status === 409 && /another machine of this hub/.test(String(x.r.body.error))), '(8) RED: a ladder that never asks where it runs posts the jump toward that machine as a plain wake', x);
}
const leg8b = async (w) => { const r = await w.send('phi', 'gap'); return { r, posts: w.posts.length }; };
{
  const g = await leg8b(world());
  ok(g.r.status === 409 && g.r.body.code === 'jump-unserved' && /another machine of this hub/.test(g.r.body.error) && g.posts === 0, '(8b) ONE RULE for another machine (r12158 S2): a LOCAL record of a far session (its host) is refused the same', g);
  const x = await leg8b(world({ DELIVER: red(LADDER, FAR_RULE, 'const far = !s && !!ownerHostOf(cid),', 'far-local-passes') }));
  ok(x.r.status === 200, '(8b) RED: the claim-only rule lets a local record of a far session pass as if local', x);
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
const DOOR_FROM = "      if (!jv.ok) return doorRefusal;";   // U2: the door spans its verdict and its own fence
const leg11 = async (w) => { w.busy(B, true); const r = await w.deliver.deliverToConversation(B, 'the report', { kind: 'peer', spendReason: 'peer-message', jump: 'now' }); return { r, auths: w.auths.length, posts: w.posts.length }; };
{
  const g = await leg11(world());
  ok(g.r.ok === false && g.r.refused === 'jump' && g.r.code === 'jump-door' && !/nothing was sent/.test(g.r.reason) && g.auths === 0 && g.posts === 0, '(11) a turn that began between the route and the ladder: refused AT THE DOOR with its own code and words (r12158 M1), nothing authorized, nothing delivered', g);
  const x = await leg11(world({ DELIVER: red(LADDER, DOOR_FROM, "      if (false) return doorRefusal;", 'no-door') }));
  ok(x.r.ok === true && x.posts === 1, '(11) RED: a ladder without its door delivers the «now» as a plain message into the running turn', x);
}
{
  const w = world();
  const v = (cid, lv) => { const r = w.deliver.jumpVerdict(cid, lv); return r.ok ? r.outcome : r.code; };
  const z = 'ffffffff-6666-4000-8000-000000000006';   // runs nowhere: a stopped conversation
  const seen = { idle: v(B, 'kill'), stopped: v(z, 'now'), bad: v(B, 'soon') };
  ok(seen.idle === 'idle' && seen.stopped === 'idle' && seen.bad === 'bad-jump', '(12) the verdict: an idle or STOPPED target is served as a wake (its resume owed), an unknown level refused', seen);
}

{ // row B-1c52: a conversation of the third mode (Chat (interactive)): its program has an inbox, and a message put into it would start a turn nobody typed there
  const sent = async (more) => { const w = world(), s = [...w.sessions.values()].find((x) => x.claudeSessionId === B); Object.assign(s, more); w.busy(B, true); const v = w.deliver.jumpVerdict(B, 'gap'), r = await w.deliver.deliverToConversation(B, 'the report', { kind: 'peer', spendReason: 'peer-message' }); return { jump: v.ok ? v.outcome : v.code, why: v.why || '', ok: r.ok, reason: r.reason || '', posts: w.posts.length, auths: w.auths.length }; };
  const third = await sent({ mode: 'terminal', form: 'interactive' }), plain = await sent({});
  ok(third.ok === false && /takes no message mid-session/.test(third.reason) && third.posts === 0, '(12b) a message to an interactive conversation is posted into no inbox: it waits, and the sender is told that it runs and takes none', third);
  ok(third.jump === 'jump-unserved' && /Chat \(interactive\)/.test(third.why) && /nothing was sent/.test(third.why), '(12b) a jump is refused before anything is posted, by words of its own', third);
  ok(plain.ok === true && plain.posts === 1 && plain.jump === 'into-turn', '(12b) CONTROL: the same conversation without that form gets both', plain);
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

const AUDIT_FROM = "spendWhy: (r && r.why) || null, ...(jump ? { jump } : {}) };";
const leg17 = async (w) => { await w.send('beta', 'gap'); return w.store.auditTail({ limit: 50 }).filter((a) => a.kind === 'group-wake' && a.member === B); };
{
  const g = await leg17(world());
  ok(g.length === 1 && g[0].jump === 'gap' && g[0].ok === true, '(17) the group-wake audit names the jump\'s level: who jumped whom at which level is read there (r12134)', g);
  const x = await leg17(world({ GE: red(ENGINE, AUDIT_FROM, "spendWhy: (r && r.why) || null };", 'no-audit-level') }));
  ok(x.length === 1 && x[0].jump === undefined, '(17) RED: an engine without the field writes the wake with no level', x);
}

console.log('§1b THE FOLLOW (r12158)');
// (18) M1 — the door's refusal AFTER the post speaks its own words (the target's turn begins between the route's look and the door)
const DOOR_WORDS_FROM = "      if (!jv.ok) return doorRefusal;";   // U2: the door's refusal is one object (doorRefusal); its red speaks the route's words there
const between = (w) => (d) => Object.assign(Object.create(d), { jumpVerdict: (cid, lv) => { const v = d.jumpVerdict(cid, lv); w.busy(cid, true); return v; } });
const leg18 = async (mods = {}) => { let w = null; w = world({ ...mods, routeDeliver: (d) => between({ busy: (cid, on) => w.busy(cid, on) })(d) }); const r = await w.send('beta', 'now'); return { r, text: JSON.stringify(r.body), again: await (async () => { w.busy(B, true); return w.send('beta', 'gap'); })() }; };
let msgOfDoor = null;
{
  const g = await leg18();
  msgOfDoor = g.r.body;
  ok(g.r.status === 200 && g.r.body.jump && g.r.body.jump.outcome === 'refused' && g.r.body.jump.code === 'jump-door' && !/nothing was sent/.test(g.text) && !/send it (again|without)/.test(g.text) && /is posted and reaches it on its next turn/.test(g.text),
    '(18) M1: the target\'s turn began between the route and the door — the reply says the message IS posted (its next turn, nothing billed), never «nothing was sent», never «send it again»', g.r.body);
  ok(g.again.status === 200, '(25d) THE SLOT: the door\'s refusal gave the slot back ONCE — the next jump to it is not paced', g.again);
  const x = await leg18({ DELIVER: red(LADDER, DOOR_WORDS_FROM, "      if (!jv.ok) return { ok: false, lane: 'message', kind, refused: 'jump', code: jv.code, reason: jv.why };", 'door-route-words') });
  ok(/nothing was sent/.test(x.text), '(18) RED: this tip\'s door spoke the route\'s «nothing was sent; send it without --jump» for a posted message', x.r.body);
}
// (19) M2 — a muted target: its outcome said by its code (the leg reads the PRINTED line below, §4)
let mutedAnswer = null;
{
  const w = world();
  const first = await w.send('beta', undefined);
  await w.call('/api/agent/msg/group', { op: 'notify', group: first.body.group.id, notify: 'mute' }, 'vsst_' + B.slice(-4));
  const r = await w.send('beta', 'gap');
  mutedAnswer = r.body;
  ok(r.status === 200 && r.body.jump && r.body.jump.outcome === 'not-woken' && r.body.jump.code === 'mute' && r.body.jump.handed === false, '(19) M2: a MUTED target — not-woken, its code «mute», NOT handed the message', r.body.jump);
}
// (20) S1 — a STOPPED target is judged before the Task-Group fence: served as the wake it is (its resume owed), never refused with untrue words
const ORDER_FROM = "      if ((jump !== 'gap' || jv.outcome === 'jump') && !jv.stopped && !ge.sharesGroup(myCid, tgt.cid))";
const leg20 = async (w) => { const a = await w.send('zeta', 'now'); const b = await w.send('zeta', 'gap'); return { a, b }; };
{
  const g = await leg20(world());
  ok(g.a.status === 200 && g.a.body.jump && g.a.body.jump.outcome === 'owed' && !/only a conversation in one of its Task Groups/.test(JSON.stringify(g.a.body)), '(20) S1 (r12327 (6): its resume OWED, pinned): «now» to a STOPPED target whose Task Groups the roster has not read — served as the wake it is, never «only a conversation in one of its Task Groups»', g.a.body);
  ok(g.b.status === 429, '(25c) THE SLOT: a stopped target\'s owed resume KEEPS its slot — the next jump to it is paced', g.b);
  const x = await leg20(world({ AR: red(ROUTES, ORDER_FROM, "      if ((jump !== 'gap' || jv.outcome === 'jump') && !ge.sharesGroup(myCid, tgt.cid))", 'fence-first') }));
  ok(x.a.status === 403, '(20) RED: the fence asked before the stopped case refuses it with untrue words', x.a);
}
// (21) S4 as ruled cannot arise: the await's road never wakes a MUTED asker (channel-groups awaitVerdict answers «muted»), so a muted
// target holding an open await on the sender is woken by nobody — the reply's «not woken» is the truth; read here, no product line
{
  const w = world();
  const ask = await w.call('/api/agent/msg/send', { to: 'alpha', text: 'tell me when it is done', await: true }, 'vsst_' + B.slice(-4));
  await w.call('/api/agent/msg/group', { op: 'notify', group: ask.body.group && ask.body.group.id, notify: 'mute' }, 'vsst_' + B.slice(-4));
  const before = w.posts.filter((x) => x.cid === B).length;
  const r = await w.send('beta', 'gap');
  ok(r.status === 200 && r.body.jump && r.body.jump.outcome === 'not-woken' && r.body.jump.code === 'mute' && w.posts.filter((x) => x.cid === B).length === before, '(21) a MUTED target holding an open await on this sender: its await does not wake it either — «not woken», and nothing reached it', { jump: r.body.jump, woke: w.posts.filter((x) => x.cid === B).length - before });
}
// (22) S6 — the wrapped pacer carries EVERY field of the pacer it wraps
const PACER_FROM = "pacer(m)), pacer);   // r12158 S6: every field of the pacer it wraps";
const leg22 = async (mods = {}) => {
  let seen = null;
  const w = world({ ...mods, engineAs: (e) => Object.assign(Object.create(e), { pacerFor: (c) => Object.assign(e.pacerFor(c), { probe: 'carried' }), sendToAgent: (o) => { seen = o.mayWake; return e.sendToAgent(o); } }) });
  await w.send('beta', 'gap');
  return { probe: seen && seen.probe, refund: !!(seen && typeof seen.refund === 'function') };
};
{
  const g = await leg22();
  ok(g.probe === 'carried' && g.refund === true, '(22) S6: the pacer handed to the post carries every field of the pacer (a field it may grow, and refund)', g);
  const x = await leg22({ AR: red(ROUTES, PACER_FROM, "pacer(m)), { refund: pacer.refund });", 'one-field') });
  ok(x.probe === undefined, '(22) RED: this tip\'s wrapper carried refund alone', x);
}
// (23) S7 — a wake that ends before the ladder still answers the jump's outcome with its code
const GONE_FROM = "    if (!g) return { ok: false, reason: 'group gone', ...(jump ? { jump: { level: jump, outcome: 'refused', code: 'group-gone' } } : {}) };   // r12158 S7";
{
  const r = await world().eng.wake('g-0000dead', B, { at: 1, author: { id: A } }, 'mention', null, { jump: 'gap' });
  ok(!!r.jump && r.jump.outcome === 'refused' && r.jump.code === 'group-gone', '(23) S7: a wake that ends before the ladder (its group gone) answers the jump with its code', r);
  const W = world({ GE: red(ENGINE, GONE_FROM, "    if (!g) return { ok: false, reason: 'group gone' };", 'no-early-jump') });
  const x = await W.eng.wake('g-0000dead', B, { at: 1, author: { id: A } }, 'mention', null, { jump: 'gap' });
  ok(!x.jump, '(23) RED: without it the early end answers no jump at all', x);
}
// (25) THE SLOT on every return: an ended target and a throw give nothing away and take nothing
{
  const w = world();
  const ledger = () => JSON.stringify(w.store.pace.live());
  await w.send('delta', undefined);   // the pair exists: an ended member of it is refused BY NAME before any slot
  w.roster.splice(w.roster.findIndex((r) => r.cid === D), 1); await w.eng.onConversationEnded(D, { why: 'archived' });   // (it runs no more: who runs has not ended)
  const l0 = ledger();
  const ended = await w.send('delta', 'gap');
  ok(ended.status >= 400 && ledger() === l0, '(25a) THE SLOT: an ENDED target is refused by name; a slot the route reserved for it is handed back (attempted:false) — the pace ledger as before (r12327 (7))', { status: ended.status, code: ended.body.code });
  let threw = false;
  const t = world({ engineAs: (e) => Object.assign(Object.create(e), { sendToAgent: (o) => { if (!threw) { threw = true; throw new Error('the engine threw'); } return e.sendToAgent(o); } }) });
  const thrown = await t.send('beta', 'gap');
  const next = await t.send('beta', 'gap');
  ok(thrown.status === 500 && next.status === 200, '(25b) THE SLOT: a send that THREW gives its reserved slot back — the next jump to it is not paced', { thrown: thrown.status, next: next.status });
}
// (26) a JOB token whose owner shares the target's Task Group may send «now» (the positive control beside (3)'s refusal)
{
  const w = world();
  await w.send('beta', undefined);   // the owner's pair exists (a job never creates one)
  const r = await w.send('beta', 'now', 'jbt_owned');
  ok(r.status === 200 && r.body.jump && r.body.jump.level === 'now', '(26) a JOB token whose owner shares the group sends «now» — served as the wake it is (idle)', r.body);
}
// (27) «A LEVEL NEVER ARRIVES FROM ELSEWHERE» (r12131 (a)): no caller of the post, the send to an agent or the ladder hands a level but
// the send route (the engine's own threading and the ladder's door are the road itself)
const levelCallers = (files) => {
  const out = [];
  for (const [rel, text] of Object.entries(files)) {
    if (rel === 'src/server/groups-engine.js' || rel === 'src/server/conversation-deliver.js') continue;
    text.split('\n').forEach((l, i) => { if (/(sendToAgent|\.post|deliverToConversation|\bwake)\(/.test(l) && /\bjump\b/.test(l) && !/^\s*(\/\/|\*)/.test(l)) out.push(`${rel}:${i + 1}`); });
  }
  return out;
};
{
  const walk = (d) => fs.readdirSync(path.join(REPO, d), { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? walk(path.join(d, x.name)) : x.name.endsWith('.js') ? [path.join(d, x.name)] : []));
  const files = Object.fromEntries([...walk('src'), 'server.js'].map((f) => [f, SRC(f)]));
  const got = levelCallers(files);
  ok(got.length === 1 && got[0].startsWith('src/agent-routes.js:'), '(27) THE CENSUS: one caller hands a level — the send route — and no channel, automation key, linked instance or person\'s post', got);
  const planted = levelCallers({ ...files, 'src/routes/channels.js': files['src/routes/channels.js'] + "\nawait ge.post({ group: gid, text, jump: 'kill' });\n" });
  ok(planted.length === 2 && planted.some((x) => x.startsWith('src/routes/channels.js:')), '(27) RED: a person\'s post planted with a level is caught by name', planted);
}
// (24) THE DIFFERENTIAL: a send with NO level is the base's, byte for byte (the reply, the audit record, the pace ledger) — judged
// EVERYWHERE against the base's OBSERVED bytes kept in scripts/fixtures/msg-jump-plain-send.json (r12327 (5): hosted CI's checkout is
// shallow, so the base is never readable there); where the base IS readable, its own sends must equal those bytes (the fixture is the
// base's, never the tip's copied in)
{
  const BASE = 'a828c4f55f78358ac470c20dc0666230eeb1af8b';
  const FIXTURE = 'scripts/fixtures/msg-jump-plain-send.json';
  const fx = JSON.parse(fs.readFileSync(path.join(REPO, FIXTURE), 'utf8'));
  const scene = async (w) => {
    const plain = await w.call('/api/agent/msg/send', { to: 'beta', text: 'a plain wake', wake: true });
    const c = await w.call('/api/agent/msg/group', { op: 'create', name: 'crew', members: ['beta', 'gamma'], quiet: true });
    const post = await w.call('/api/agent/msg/send', { to: c.body.group && c.body.group.id, text: 'to the crew', wake: true });
    const norm = (x) => JSON.stringify(x).replace(/g-[0-9a-f]{8}/g, 'G').replace(/"at":\d+/g, '"at":0').replace(/"(retryAt|retryInMs|since|ts)":\d+/g, '"$1":0').replace(/\bsent in 2\d s\b/g, 'sent in 30 s');   // clock readings: a window's remaining ms differs by the call's own instant, and so do its seconds in words (the kept text's 30; a full machine reads a few less: B-b610)
    const strip = (r) => { const { waiting, ...rest } = r.body || {}; return { status: r.status, body: rest }; };
    return { reply: norm([strip(plain), strip(post)]), audit: norm(w.store.auditTail({ limit: 200 }).map((a) => { const { groupId, ...rest } = a; return rest; })), pace: norm(w.store.pace.live()).replace(/\d{10,}/g, 'T') };
  };
  const at = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i >= a.length && a.length === b.length ? null : { got: a.slice(Math.max(0, i - 80), i + 120), kept: b.slice(Math.max(0, i - 80), i + 120) }; };
  const same = (x, y) => x.reply === y.reply && x.audit === y.audit && x.pace === y.pace;
  const where = (x, y) => ({ reply: at(x.reply, y.reply), audit: at(x.audit, y.audit), pace: at(x.pace, y.pace) });
  const kept = fx.base === BASE && [fx.reply, fx.audit, fx.pace].every((v) => typeof v === 'string' && v.length > 100);
  const tip = await scene(world());
  ok(kept && same(tip, fx), `(24) THE DIFFERENTIAL: a plain wake to an agent and a group post, with no level, are the base's — the send's answer (its wall-clock waiting words aside), the audit records and the pace ledger equal the base ${BASE.slice(0, 9)}'s observed bytes kept in ${FIXTURE}`, { kept, ...where(tip, fx) });
  const gained = { ...tip, reply: tip.reply.replace('"posted":true', '"posted":true,"jump":null') };
  ok(gained.reply !== tip.reply && !same(gained, fx), '(24) RED: a level-less answer that gains ONE field (a «jump»: null) is caught at its window', where(gained, fx).reply);
  const show = (f) => { try { return require('node:child_process').execFileSync('git', ['show', `${BASE}:${f}`], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
  const b = { AR: show(ROUTES), D: show(LADDER), G: show(ENGINE) };
  if (!b.AR || !b.D || !b.G) console.log(`  - SKIP (24b) the fixture is the base's: the base ${BASE.slice(0, 9)} is not in this clone (a shallow checkout) — (24) above judged the tip against the kept bytes alone`);
  else {
    const base = await scene(world({ AR: M.load(ROUTES, b.AR, 'base-routes'), DELIVER: M.load(LADDER, b.D, 'base-ladder'), GE: M.load(ENGINE, b.G, 'base-engine') }));
    ok(same(base, fx), `(24b) THE FIXTURE IS THE BASE's: the base ${BASE.slice(0, 9)}'s own routes, ladder and engine (loaded as copies from git) send the same bytes as ${FIXTURE} — never the tip's copied in`, where(base, fx));
  }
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
  reply = mutedAnswer;
  const muted = await run(['send', 'beta', 'are you there', '--jump', 'gap']);
  const mutedLine = (muted.out.split('\n').find((l) => l.includes('jump (')) || '');
  ok(/beta has muted this conversation and does not read it — no wake was sent/.test(mutedLine) && !/next turn/.test(mutedLine), '(19) M2: the PRINTED line of the muted scene (the route\'s own answer) — «has muted … does not read it», never «on its next turn»', muted.out);
  const NOTWOKEN_FROM = "  'not-woken': (n, j) => (j.code === 'mute' ? `${n} has muted this conversation and does not read it — no wake was sent` : `${n} was not woken${j.code ? ` (${j.code})` : ''} — ${j.handed ? `it reaches ${n} on its next turn` : 'no wake was sent, and it is not handed this message'}`),   // r12327 (3): no «(null)»";
  const oldCli = M.write('data/bin/vibespace-msg', editAnchor(SRC('data/bin/vibespace-msg'), NOTWOKEN_FROM, "  'not-woken': (n) => `${n}'s notify mode takes no wake — it reaches ${n} on its next turn`,", 'data/bin/vibespace-msg'), 'cli-old-not-woken');
  const xm = await run(['send', 'beta', 'are you there?', '--jump', 'gap'], oldCli);
  ok(/on its next turn/.test(xm.out), '(19) RED: this tip\'s words promised a muted member «its next turn»', xm.out);
  reply = { posted: true, group: { id: 'g-00000001', name: 'alpha & beta', pair: true }, woke: [], refused: [], nextTurn: [], queued: [], intoTurn: [], jump: { level: 'gap', outcome: 'refused', code: 'group-gone' } };
  const gone = await run(['send', 'beta', 'gone?', '--jump', 'gap']);
  const goneLine = (gone.out.split('\n').find((l) => l.includes('jump (')) || '');
  ok(/its group is gone — the message reaches nobody there, and no next turn carries it/.test(goneLine) && !/reaches beta on its next turn/.test(goneLine), '(28) r12327 (2): a GONE group gets its own sentence — no next turn promised', goneLine);
  const REFUSED_FROM = "    : j.code === 'group-gone' ? `its group is gone — the message reaches nobody there, and no next turn carries it` : `not woken (${j.code || 'refused'}) — the message is posted and reaches ${n} on its next turn`),";
  const oldRef = M.write('data/bin/vibespace-msg', editAnchor(SRC('data/bin/vibespace-msg'), REFUSED_FROM, "    : `not woken (${j.code || 'refused'}) — the message is posted and reaches ${n} on its next turn`),", 'data/bin/vibespace-msg'), 'cli-gone-next-turn');
  const xg = await run(['send', 'beta', 'gone??', '--jump', 'gap'], oldRef);
  ok(/reaches beta on its next turn/.test(xg.out), '(28) RED: this tip promised a gone group\'s member its next turn', xg.out);
  reply = { ...reply, jump: { level: 'gap', outcome: 'not-woken', handed: false } };
  const nocode = await run(['send', 'beta', 'no code', '--jump', 'gap']);
  const ncLine = (nocode.out.split('\n').find((l) => l.includes('jump (')) || '');
  ok(/beta was not woken — no wake was sent/.test(ncLine) && !/\((null|undefined)\)/.test(ncLine), '(29) r12327 (3): a not-woken with NO code prints no «(null)»', ncLine);
  const xn = await run(['send', 'beta', 'no code?', '--jump', 'gap'], oldCli);
  ok(/\((null|undefined)\)|next turn/.test(xn.out.split('\n').find((l) => l.includes('jump (')) || ''), '(29) RED: this tip\'s words print a bare code slot', xn.out);
  // (30) r12330: THE PRINTED USAGE READ AGAINST THE ROUTE's THREE CASES — an OUTSIDER's «now» (no shared Task Group) to a busy, an
  // idle and a stopped target: refused (not served), refused (who may), served as a plain wake (stopped). The usage must say both facts
  // apart; its red is the sentence as it stood at 1fa1b3a62 («to an idle or stopped target any level is posted»)
  const usageAgrees = (text, cases) => {
    const t = String(text).replace(/\s+/g, ' ');
    const saysWho = /now and kill, and a gap where the target's agent stops its running turn for it, only from a conversation in one of the target's Task Groups, unless the target is stopped/.test(t);   // r13016 (1)
    const saysIdleAnyPosted = /To an idle or stopped target any level is posted/.test(t);
    return cases.busy === 'refused' && cases.idle === 'refused' && cases.stopped === 'served' && saysWho && !saysIdleAnyPosted;
  };
  const W30 = world();
  W30.busy(D, true);
  const busyR = await W30.send('delta', 'now'); W30.busy(D, false);
  const idleR = await W30.send('delta', 'now');
  const stopR = await W30.send('zeta', 'now');
  const cases = { busy: busyR.status >= 400 ? 'refused' : 'served', idle: idleR.status >= 400 ? 'refused' : 'served', stopped: stopR.status === 200 && stopR.body.jump && stopR.body.jump.outcome === 'owed' ? 'served' : 'refused' };
  const usage = await run(['--help']);
  ok(usageAgrees(usage.out, cases), '(30) r12330: the printed usage says WHAT IS SERVED and WHO MAY SEND THEM apart — true to the route: an outsider\'s now refused for a busy and an IDLE target, served as a plain wake for a STOPPED one', { cases, codes: [busyR.body.code, idleR.body.code] });
  const OLD_WHO = "          an older wrapper still running does not serve, any other agent kind. To an idle or stopped target a level does\n";   // U2: the usage as it stands (its words since the tier follow, r14314 / r14319)
  const oldUsageCli = M.write('data/bin/vibespace-msg', editAnchor(SRC('data/bin/vibespace-msg'), OLD_WHO, "          an older wrapper still running does not serve, any other agent kind. To an idle or stopped target any level is posted and\n", 'data/bin/vibespace-msg'), 'cli-old-usage');
  const oldUsage = await run(['--help'], oldUsageCli);
  ok(!usageAgrees(oldUsage.out, cases), '(30) RED: the sentence as it stood at 1fa1b3a62 says an idle target takes any level — the route refuses the outsider\'s now there', oldUsage.out.slice(0, 200));
  // A8 (B-60a0 U2): «handed» — the target's running agent took the level — said by the level's own road; the door's fence's refusal
  // r13239 (5): what the hub knows AT THE WRITE — the level handed; what the agent does if the turn still runs; at once if it has ended
  for (const [lv, re] of [['gap', /jump \(gap\): handed to gamma's agent at level gap — if its turn is still running when the agent takes it, that turn stops at the close of its current step \(nothing in flight cut\) and the message runs first, or right after the turn if it ends before that step closes; if the turn has already ended, the message runs at once/],
    ['now', /jump \(now\): handed to gamma's agent at level now — if its turn is still running when the agent takes it, that turn is stopped \(what it did stays\) and the message runs first; if the turn has already ended, the message runs at once/],
    ['kill', /jump \(kill\): handed to gamma's agent at level kill, the last resort — if its turn is still running when the agent takes it, its CLI process is ended \(what the turn did stays\) and the message runs first on a new process; if the turn has already ended, the message runs at once/]]) {
    reply = { posted: true, group: { id: 'g-00000003', name: 'alpha & gamma', pair: true }, woke: ['gamma'], refused: [], nextTurn: [], queued: [], intoTurn: [], jump: { level: lv, outcome: 'handed' } };   // r13239 (4): the route's reply for a handed target
    const h = await run(['send', 'gamma', 'look', '--jump', lv]);
    ok(re.test(h.out) && !/delivered/.test(h.out) && !/waiting \(not billed yet\)/.test(h.out), `A8 U2: «handed» at ${lv} is said by its road, never «delivered» nor «waiting»; it says what happens on either side of the turn's end (r13239 (5))`, h.out);
  }
  const HANDED_FROM = "  handed: (n, j) => (j.level === 'gap' ?";
  const noHanded = M.write('data/bin/vibespace-msg', editAnchor(SRC('data/bin/vibespace-msg'), HANDED_FROM, "  handedGone: (n, j) => (j.level === 'gap' ?", 'data/bin/vibespace-msg'), 'cli-no-handed');
  const hx = await run(['send', 'gamma', 'look', '--jump', 'kill'], noHanded);
  ok(!/handed to gamma's agent/.test(hx.out), 'A8 RED: a CLI without the word says no «handed» line (U1\'s printer)', hx.out);
  reply = { posted: true, group: { id: 'g-00000004', name: 'alpha & delta', pair: true }, woke: [], refused: [], nextTurn: [], queued: [], intoTurn: [], jump: { level: 'now', outcome: 'refused', code: 'jump-door-reach' } };
  const dr = await run(['send', 'delta', 'stop it', '--jump', 'now']);
  ok(/its turn had begun, and a jump that stops a running turn is served only to a conversation in one of its Task Groups — the message IS posted and reaches delta on its next turn; nothing was billed/.test(dr.out), 'A8 U2: the door\'s fence refusal (jump-door-reach) says the message IS posted, nothing billed', dr.out);
  reply = msgOfDoor;
  const door = await run(['send', 'beta', 'the door', '--jump', 'now']);
  ok(/the message IS posted and reaches beta on its next turn; nothing was billed/.test(door.out) && !/nothing was sent/.test(door.out), '(18) M1: the PRINTED line of the door\'s refusal says the message IS posted — never «nothing was sent»', door.out);
}
srv.close();

console.log('§5 U2 THE CONTRACT (主开发 r12997): a busy target served only where its RUNNING wrapper adverts the level; the frame; the door\'s own fence');
const ADV = { peerMessage: true, notificationSteer: false, inputQueue: true, queueVerbs: ['remove', 'steer', 'reorder', 'edit'], jumpLevels: ['gap', 'now', 'kill'] };
const OLDW = { peerMessage: true, notificationSteer: false, inputQueue: true, queueVerbs: ['remove', 'steer', 'reorder', 'edit'] };
// A1 THE ADVERT WORD, read by wrapperCaps' parse (capsOfMeta): the process's own list; none when absent; an unknown word dropped
{
  const WF = 'src/server/wrapper-files.js', WF0 = require(path.join(REPO, WF));
  const of = (mod, caps) => mod.capsOfMeta(caps === null ? null : { caps }).jumpLevels;
  const a = of(WF0, { jumpLevels: ['gap', 'now', 'kill'] }), b = of(WF0, { peerMessage: true }), c = of(WF0, { jumpLevels: ['now', 'soon', 3, 'now'] }), d = of(WF0, null);
  ok(JSON.stringify([a, b, c, d]) === JSON.stringify([['gap', 'now', 'kill'], [], ['now'], []]), 'A1 the advert word: the list the process states; none when absent (every wrapper before U2) or no side file; an unknown word dropped, each once', [a, b, c, d]);
  const W1 = SRC(WF);
  const LINE = W1.split('\n').find((l) => l.startsWith('  const jumpLevels = Array.isArray(caps && caps.jumpLevels)')) + '\n';
  const none = M.load(WF, editAnchor(W1, LINE, '  const jumpLevels = [];\n', WF), 'wf-no-word');
  ok(JSON.stringify(of(none, { jumpLevels: ['gap'] })) === '[]', 'A1 RED: a parse without the word serves no level to any wrapper');
  const loose = M.load(WF, editAnchor(W1, '.filter((v) => JUMP_LEVELS.includes(v))', '', WF), 'wf-loose');
  ok(of(loose, { jumpLevels: ['soon'] }).includes('soon'), 'A1 RED: a parse without the hub\'s list passes a word it does not know');
}
// A2 THE VERDICT FOLLOWS THE ADVERT · A4 THE FRAME · A7 THE MONEY
const leg51 = async (caps, mods = {}, cid = C, name = 'gamma', backend = 'antigravity', level = 'now') => {
  const w = world({ ...mods, wrap: { [cid]: { backend, caps } } }); w.busy(cid, true);
  const r = await w.send(name, level);
  return { w, r, frames: w.frames.slice(), posts: w.posts.length, auths: w.auths.length, spends: w.spends.length, notes: w.spends.slice() };
};
{
  const g = await leg51(ADV);
  ok(g.r.status === 200 && g.r.body.jump && g.r.body.jump.outcome === 'handed' && g.frames.length === 1 && g.frames[0].jump === 'now' && g.posts === 0 && g.auths === 1, 'A2 a busy Antigravity target whose RUNNING wrapper adverts «now»: served — the frame written with the level, the outcome «handed», one authorization', { status: g.r.status, jump: g.r.body.jump, frames: g.frames.map((f) => ({ jump: f.jump, jumpId: f.jumpId })) });
  ok(typeof g.frames[0].jumpId === 'string' && g.frames[0].jumpId.includes(g.r.body.group.id), 'A4 the frame carries the posted record\'s own id (jumpId)', g.frames[0] && g.frames[0].jumpId);
  ok(g.notes.length === 1 && typeof g.notes[0].reservation === 'string' && g.w.deliver.settleRpcDelivery(C, { ok: true, mode: 'queued' }) === 'queued' && g.w.spends.length === 1, 'A7 nothing charged at the write: its ONE note is the frame\'s RESERVATION (owed until a turn carries it, src/server/queued-wakes.js), its «queued» answer settles as such', { notes: g.notes.map((n) => ({ reservation: n.reservation || null, reason: n.reason })) });
  const o = await leg51(OLDW);
  ok(o.r.status === 409 && o.r.body.code === 'jump-unserved' && o.frames.length === 0 && o.posts === 0, 'A2 the same target whose wrapper adverts NOTHING (every wrapper before U2): refused as before, nothing posted', { status: o.r.status, code: o.r.body.code });
  const x = await leg51(OLDW, { DELIVER: red(LADDER, "    if (rpc && (rpc.wc.jumpLevels || []).includes(level)) return { ok: true, outcome: 'jump' };", "    if (rpc && ['gap', 'now', 'kill'].includes(level)) return { ok: true, outcome: 'jump' };", 'verdict-by-harness') });
  ok(x.r.status === 200 && x.frames.length === 1, 'A2 RED: a verdict that reads the harness row instead of the running process\'s advert serves the old wrapper', { status: x.r.status });
  const p = world({ wrap: { [C]: { backend: 'antigravity', caps: ADV } } });
  const pr = await p.call('/api/agent/msg/send', { to: 'gamma', text: 'a plain wake', wake: true });
  ok(pr.status === 200 && p.frames.length === 1 && !('jump' in p.frames[0]) && !('jumpId' in p.frames[0]), 'A4 a send with NO level writes today\'s frame: no jump key at all', p.frames[0]);
  const FRAME_FROM = '...(jumpServed ? { jump: jumpServed, jumpId: opts.jumpId != null ? String(opts.jumpId).slice(0, 80) : null } : {})';
  const pxw = world({ wrap: { [C]: { backend: 'antigravity', caps: ADV } }, DELIVER: red(LADDER, FRAME_FROM, 'jump: jumpServed, jumpId: opts.jumpId != null ? String(opts.jumpId).slice(0, 80) : null', 'frame-null-jump') });
  await pxw.call('/api/agent/msg/send', { to: 'gamma', text: 'a plain wake', wake: true });
  ok(pxw.frames.length === 1 && 'jump' in pxw.frames[0], 'A4 RED: a frame that always names the level gains «jump»: null on a plain send');
  const xm = await leg51(ADV, { DELIVER: red(LADDER, '          else if (rpc.s._isStreaming === true) {', '          else if (rpc.s._isStreaming === true && !jumpServed) {', 'jump-charged-now') });
  ok(xm.notes.length === 1 && !xm.notes[0].reservation, 'A7 RED: a copy that charges the jump\'s frame at its write charges a turn that has not run (a note with no reservation)', { notes: xm.notes.map((n) => ({ reservation: n.reservation || null })) });
}
// A3 NEVER BY A HARNESS's NAME: a codex wrapper adverting «now» is served the same way
{
  const cx = await leg51({ peerMessage: true, queueVerbs: ['remove', 'steer', 'steer-all'], jumpLevels: ['now'] }, {}, C, 'gamma', 'codex', 'now');
  const ck = await leg51({ peerMessage: true, queueVerbs: ['remove', 'steer', 'steer-all'], jumpLevels: ['now'] }, {}, C, 'gamma', 'codex', 'kill');
  ok(cx.r.status === 200 && cx.r.body.jump && cx.r.body.jump.outcome === 'handed' && cx.frames.length === 1 && ck.r.status === 409 && ck.r.body.code === 'jump-unserved', 'A3 another harness\'s wrapper (codex) adverting «now» is served at now and refused at kill — by its advert, never its name', { now: cx.r.status, kill: [ck.r.status, ck.r.body.code] });
  const L = SRC(LADDER), body = L.slice(L.indexOf('  function jumpVerdict(cid, level) {'), L.indexOf('\n  }\n', L.indexOf('  function jumpVerdict(cid, level) {')));
  ok(body.length > 200 && !/antigravity|codex|claude|opencode|shell|\bagy\b/i.test(body), 'A3 jumpVerdict names no harness');
  const byName = await leg51({ peerMessage: true, queueVerbs: ['remove', 'steer', 'steer-all'], jumpLevels: ['now'] }, { DELIVER: red(LADDER, "    if (rpc && (rpc.wc.jumpLevels || []).includes(level)) return", "    if (rpc && rpc.s.backend === 'antigravity' && (rpc.wc.jumpLevels || []).includes(level)) return", 'verdict-by-name') }, C, 'gamma', 'codex', 'now');
  ok(byName.r.status === 409, 'A3 RED: a verdict that asks the harness\'s name refuses the codex wrapper that adverts the level', { status: byName.r.status });
}
// A5 THE DOOR's OWN FENCE (主开发 r12159 (1)): stopped at the route (its fence skipped), busy at the door
{
  const stoppedAtRoute = (d) => Object.assign(Object.create(d), { jumpVerdict: () => ({ ok: true, outcome: 'idle', stopped: true }) });
  const scene = async (cid, name, mods = {}) => { const w = world({ ...mods, wrap: { [cid]: { backend: 'antigravity', caps: ADV } }, routeDeliver: stoppedAtRoute }); w.busy(cid, true); const r = await w.send(name, 'now'); return { r, frames: w.frames.length, auths: w.auths.length }; };
  const out = await scene(D, 'delta'), inn = await scene(C, 'gamma');
  ok(out.r.status === 200 && out.r.body.jump && out.r.body.jump.outcome === 'refused' && out.r.body.jump.code === 'jump-door-reach' && out.frames === 0 && out.auths === 0, 'A5 a sender in NO shared Task Group: the acting level refused AT THE DOOR (jump-door-reach), nothing held, no frame', { jump: out.r.body.jump, frames: out.frames });
  ok(inn.r.status === 200 && inn.r.body.jump && inn.r.body.jump.outcome === 'handed' && inn.frames === 1, 'A5 the same scene from a sender in its Task Group: served', inn.r.body.jump);
  const LINE = SRC(LADDER).split('\n').find((l) => l.includes("code: 'jump-door-reach'")) + '\n';
  const x = await scene(D, 'delta', { DELIVER: red(LADDER, LINE, '', 'door-serves') });
  ok(x.frames === 1, 'A5 RED: a door that does not ask serves a «now» to a sender whose fence was skipped', { frames: x.frames });
}
// A5b–d 主开发 r13016 (1): THE FENCE FOLLOWS WHAT THE LEVEL DOES AT THAT TARGET — where the running wrapper serves the level by its own road,
// the gap too stops the running turn: asked of the shared Task Group at the route and at the door; a gap taken INTO the turn stays open
{
  const ROUTE_FROM = "      if ((jump !== 'gap' || jv.outcome === 'jump') && !jv.stopped && !ge.sharesGroup(myCid, tgt.cid))";
  const routeGap = async (mods = {}) => { const w = world({ ...mods, wrap: { [D]: { backend: 'antigravity', caps: ADV } } }); w.busy(D, true); const r = await w.send('delta', 'gap'); return { r, posts: w.posts.length, frames: w.frames.length }; };
  const g = await routeGap();
  ok(g.r.status === 403 && g.r.body.code === 'jump-reach' && g.frames === 0 && g.posts === 0 && !/a «gap» jump or a plain wake may/.test(g.r.body.error), 'A5b a GAP from outside the target\'s Task Groups to a busy target whose wrapper serves it (it stops the turn there): refused at the ROUTE, nothing posted', { status: g.r.status, body: g.r.body });
  const x = await routeGap({ AR: red(ROUTES, ROUTE_FROM, "      if (jump !== 'gap' && !jv.stopped && !ge.sharesGroup(myCid, tgt.cid))", 'route-gap-unfenced') });
  ok(x.r.status === 200, 'A5b RED: a route that fences only now and kill lets the outsider\'s gap through to the post (only the door then stands: A5c)', { status: x.r.status, frames: x.frames });
  const stoppedAtRoute = (d) => Object.assign(Object.create(d), { jumpVerdict: () => ({ ok: true, outcome: 'idle', stopped: true }) });
  const doorGap = async (mods = {}) => { const w = world({ ...mods, wrap: { [D]: { backend: 'antigravity', caps: ADV } }, routeDeliver: stoppedAtRoute }); w.busy(D, true); const r = await w.send('delta', 'gap'); return { r, frames: w.frames.length, auths: w.auths.length }; };
  const d = await doorGap();
  ok(d.r.status === 200 && d.r.body.jump && d.r.body.jump.outcome === 'refused' && d.r.body.jump.code === 'jump-door-reach' && d.frames === 0 && d.auths === 0, 'A5c the same gap with its route fence skipped (stopped there, busy at the door): refused AT THE DOOR — posted for the next turn, nothing held', d.r.body.jump);
  const dx = await doorGap({ DELIVER: red(LADDER, "        if (opts.jumpShared !== true) return {", "        if (String(opts.jump) !== 'gap' && opts.jumpShared !== true) return {", 'door-gap-unfenced') });
  ok(dx.frames === 1, 'A5c RED: a door that asks only now and kill serves the outsider\'s gap', { frames: dx.frames });
  const inTurn = async (mods = {}) => { const w = world(mods); w.busy(D, true); const r = await w.send('delta', 'gap'); return { r, posts: w.posts.length }; };
  const it = await inTurn();
  ok(it.r.status === 200 && it.r.body.jump && it.r.body.jump.outcome === 'into-turn' && it.posts === 1, 'A5d the same outsider\'s gap to a busy target whose harness takes it INTO its running turn (its CLI inbox): served, nothing stopped', it.r.body.jump);
  const itx = await inTurn({ AR: red(ROUTES, ROUTE_FROM, '      if (true && !jv.stopped && !ge.sharesGroup(myCid, tgt.cid))', 'route-fences-every-gap') });
  ok(itx.r.status === 403, 'A5d RED: a route that fences every gap refuses the one that stops nothing', { status: itx.r.status });
}
// A6 ANOTHER MACHINE STAYS UNSERVED (U1's S2) for every harness but a Claude chat (A10), whatever the advert says
{
  const g = await leg51(ADV, {}, F, 'phi');
  ok(g.r.status === 409 && g.r.body.code === 'jump-unserved' && /another machine of this hub/.test(g.r.body.error) && g.frames.length === 0, 'A6 a local record of a FAR session adverting «now»: still refused (no level rides the road to another machine)', { status: g.r.status, code: g.r.body.code });
  const x = await leg51(ADV, { DELIVER: red(LADDER, FAR_RULE, 'const far = false,', 'advert-over-far') }, F, 'phi');
  ok(!(x.r.status === 409 && /another machine of this hub/.test(String(x.r.body.error || ''))) && x.r.status !== 200, 'A6 RED: a verdict without the far rule no longer says the far session runs on another machine (the rung\'s own predicate, r13239 (2), still keeps the frame off it: refused by other words)', { status: x.r.status, code: x.r.body.code, error: String(x.r.body.error || '').slice(0, 80) });
}
// A10 A CLAUDE CHAT ON ANOTHER MACHINE TAKES «now» (r18712), where its wrapper adverts it; and a jump of which nobody can say whether it ran is never given again: its sender is told, whether it runs just then or not (r18753), and decides. What else rode in that frame goes to the next report
{
  const far = (mods = {}) => { const w = world({ ...mods, wrap: { [F]: { backend: 'claude', caps: { jumpLevels: ['now'] } } } }); w.busy(F, true); return w; };
  const G0 = require(path.join(REPO, 'src/channel-groups.js')), CW = await import(new URL('../src/lib/channel-words.js', import.meta.url).href), plain = (s, p = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => String(p[k]));
  /** `gone`: the sender runs no more as the fate is known · `more`: two lines wait for that member already, the person's among them, and ride in the jump's frame */
  const unknown = async (mods = {}, { gone = false, more = false } = {}) => {
    const w = far(mods), first = more ? await w.send('phi') : null; if (more) await w.eng.post({ group: first.body.group.id, from: 'user', text: 'a line of the person' });
    const r = await w.send('phi', 'now'), g = r.body.group && r.body.group.id;
    w.deliver.settleRpcDelivery(F, { ok: true, mode: 'queued', did: 'asked' }); if (gone) w.stop(A); w.deliver.noteHandedBack(F, w.frames[0] && w.frames[0].text, 'the connection dropped', true); await new Promise((d) => setTimeout(d, 30));
    const row = w.store.groups.live().groups[g] || {}, q = ((row.members || []).find((m) => m.member === F) || {}).queued || [], rec = { at: q.length ? q[0].upTo : 0, author: { id: A }, vendorId: 'the jump' }, stands = () => (G0.deliveryOf(w.store.groups.live().groups[g], rec).find((x) => x.member === F) || {});
    const next = w.eng.reportsForTurn(F), was = stands(), lines = (t) => ['a jump 1', 'a line of the person', 'a jump 2'].filter((x) => String(t || '').includes(x)).join(' + '); if (more) await w.eng.commitReports(F, next.marks);
    return { r, frames: w.frames.length, posts: w.posts.length, again: w.deliver.stashCount(F), told: w.deliver.stashCount(A), q, rode: lines(w.frames[0] && w.frames[0].text), next: lines(next.text), then: lines(w.eng.reportsForTurn(F).text), stands: `${was.state} ${was.maybe} ${stands().state}`, says: CW.deliveryRowText(was, { t: plain }), takes: (G = G0) => JSON.stringify(G.takeBackVerdict(w.store.groups.live().groups[g], F, rec)) };
  };
  const g = await unknown();
  ok(g.r.status === 200 && g.r.body.jump && g.r.body.jump.outcome === 'handed' && g.frames === 1 && g.posts === 0, 'A10 a busy Claude chat on another machine whose wrapper adverts «now»: ONE frame into its wrapper', { status: g.r.status, jump: g.r.body.jump, frames: g.frames });
  ok(g.again === 0 && g.told === 1 && g.q.length === 1 && g.q[0].state === 'dropped' && g.q[0].maybe === true, 'A10 nobody can say whether it ran: its words wait for no turn of the receiver\'s, its row says so, and its sender hears it on the next turn', { again: g.again, told: g.told, q: g.q });
  const x = await unknown({ DELIVER: red(LADDER, SRC(LADDER).split('\n').find((l) => l.startsWith('    try { stashFor(from, {')) + '\n', '', 'untold') });
  ok(x.told === 0, 'A10 RED (nobody told): the sender goes on as if it had been read', { told: x.told });
  const s = await unknown({}, { gone: true }), sx = await unknown({ DELIVER: red(LADDER, '    try { stashFor(from, {', '    if (localSessionFor(from)) try { stashFor(from, {', 'told-at-work') }, { gone: true });
  ok(s.told === 1 && s.again === 0 && sx.told === 0 && sx.again === 0, 'A10 a sender that does not run at that moment (a restart of the box ends both at once) finds it at its next turn · RED (told only while it runs): the words are nowhere, and nobody hears of it', { green: s.told, red: sx.told });
  ok(g.stands === 'undeliverable true undeliverable' && g.says === 'Not known whether phi read it: it was lost sight of on the way. It is not sent again by itself', 'A10 the row under that message says that it is not known whether it was read', { stands: g.stands, says: g.says });
  const CG = 'src/channel-groups.js', takesRed = red(CG, 'inOne(wasOut) || row.maybe === true ? {', 'inOne(wasOut) ? {', 'taken-as-unread');
  ok(g.takes() === '{"do":"mark","maybe":true}' && g.takes(takesRed) === '{"do":"mark"}', 'A10 its sender takes it back: said that it may have been read · RED: «taken back», as if nobody had read it', { green: g.takes(), red: g.takes(takesRed) });
  const m = await unknown({}, { more: true }), mx = await unknown({ GE: red(ENGINE, 'if (G.othersAgain(m, q)) again = m.member; ', '', 'others-lost') }, { more: true });
  ok(m.rode === 'a jump 1 + a line of the person + a jump 2' && m.next === 'a jump 1 + a line of the person' && m.then === '' && m.stands === 'undeliverable true undeliverable' && m.told === 1 && mx.rode === m.rode && mx.next === '', 'A10 what else rode in that frame, the person\'s own line among it, is in the next report, once, and the jump itself is not · RED: they are nowhere', { green: [m.rode, m.next, m.then, m.stands], red: [mx.rode, mx.next] });
}
// A9 A LEVEL IN A FRAME COMES FROM ONE ROAD: no frame writer but the ladder's rpc rung carries «jump»
{
  const walk = (dir) => fs.readdirSync(path.join(REPO, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.js$/.test(e.name) ? [`${dir}/${e.name}`] : []));
  const writers = (files) => files.filter(([, text]) => text.split('\n').some((l) => l.includes("type: 'peer-message'") && /\bjump\b/.test(l))).map(([f]) => f);
  const all = [...walk('src'), 'server.js'].filter((f) => fs.existsSync(path.join(REPO, f))).map((f) => [f, SRC(f)]);
  const w0 = writers(all);
  ok(JSON.stringify(w0) === JSON.stringify(['src/server/conversation-deliver.js']), 'A9 the one frame writer that carries a level is the ladder\'s rpc rung', w0);
  const planted = writers([...all, ['src/channels/planted.js', "  pty.write(JSON.stringify({ type: 'peer-message', text, jump: 'now' }));"]]);
  ok(planted.includes('src/channels/planted.js'), 'A9 RED: a planted writer that hands a level is caught by name', planted);
}
// F1–F5 主开发 r13239: THE ROUND's FOLLOW — the door's two lines with legs, one predicate, the write's own try, the sender's answer
{
  const red2 = (file, pairs, tag) => M.load(file, pairs.reduce((s, [a, b]) => editAnchor(s, a, b, file), SRC(file)), tag);
  // F1 (2) ONE PREDICATE: a move in flight is the rung's exclusion, so it is the verdict's — refused at the route, nothing posted
  const moved = async (mods = {}) => { const w = world({ ...mods, wrap: { [C]: { backend: 'antigravity', caps: ADV } } }); w.busy(C, true); w.moving(C); const r = await w.send('gamma', 'now'); return { r, frames: w.frames.length, posts: w.posts.length, auths: w.auths.length }; };
  const m1 = await moved();
  ok(m1.r.status === 409 && m1.r.body.code === 'jump-unserved' && m1.frames === 0 && m1.posts === 0 && m1.auths === 0, 'F1 (2) a target whose move is in flight: the verdict asks the rung\'s own predicate — refused at the ROUTE (nothing posted, nothing held), never served there and refused at the door', { status: m1.r.status, code: m1.r.body.code });
  const m1x = await moved({ DELIVER: red(LADDER, "    const rpc = findRpcPeer(cid);\n    if (rpc && (rpc.wc.jumpLevels || []).includes(level)) return { ok: true, outcome: 'jump' };", "    if (capsOf(s.backend).peerDelivery === 'rpc-queue' && s.mode === 'chat' && s.pty) return { ok: true, outcome: 'jump' };", 'verdict-own-predicate') });
  ok(m1x.r.status === 200 && !!m1x.r.body.jump && m1x.r.body.jump.outcome === 'refused' && m1x.frames === 0, 'F1 RED: a verdict with a predicate of its own judges the moving target served at the route, and the door then refuses what was posted', { status: m1x.r.status, jump: m1x.r.body.jump });
  // F2 (1) the door's line AFTER the rpc rung: a move begun inside the spend gate (after both verdicts, before the rung)
  const midMove = async (mods = {}) => { const w = world({ ...mods, wrap: { [C]: { backend: 'antigravity', caps: ADV } }, withHold: true, onAuthorize: (ss, req) => { if (req.cid === C) for (const s of ss.values()) if (s.claudeSessionId === C) s._moveHold = true; } }); w.busy(C, true); const r = await w.send('gamma', 'now'); return { r, frames: w.frames.length, posts: w.posts.length, auths: w.auths.length, releases: w.releases.length }; };
  const f2 = await midMove();
  ok(f2.r.status === 200 && !!f2.r.body.jump && f2.r.body.jump.outcome === 'refused' && f2.r.body.jump.code === 'jump-door' && f2.frames === 0 && f2.posts === 0 && f2.auths === 1 && f2.releases === 1, 'F2 (1) a served jump the rpc rung did not take (a move begun inside the spend gate): ONE refusal by the door\'s own words, the hold given back ONCE, no frame, nothing posted to an inbox — never a plain message in its place', { jump: f2.r.body.jump, frames: f2.frames, posts: f2.posts, auths: f2.auths, releases: f2.releases });
  const f2x = await midMove({ DELIVER: red(LADDER, '      if (jumpServed) return doorRefusal;\n', '', 'served-jump-falls-on') });
  ok(!(f2x.r.body.jump && f2x.r.body.jump.code === 'jump-door'), 'F2 RED: without the line the served jump falls to the plain road (never the door\'s words)', { jump: f2x.r.body.jump, posts: f2x.posts });
  // F3 (1) the first rung's skip: a served jump never goes to the CLI inbox the same conversation also has
  const both = async (mods = {}) => { const w = world({ ...mods, wrap: { [C]: { backend: 'antigravity', caps: ADV } }, alsoInbox: [C] }); w.busy(C, true); const r = await w.send('gamma', 'now'); return { r, frames: w.frames.slice(), posts: w.posts.length }; };
  const f3 = await both();
  ok(f3.r.status === 200 && f3.frames.length === 1 && f3.frames[0].jump === 'now' && f3.posts === 0 && f3.r.body.jump.outcome === 'handed', 'F3 (1) a wrapped conversation that ALSO has a CLI inbox: the served jump goes only to the wrapper that serves it — one frame with its level, nothing posted to the inbox', { frames: f3.frames.length, posts: f3.posts, jump: f3.r.body.jump });
  const f3x = await both({ DELIVER: red(LADDER, 'const look = noWake || jumpServed ? null : lookPeer(cid);', 'const look = noWake ? null : lookPeer(cid);', 'jump-to-inbox') });
  ok(f3x.posts === 1 && f3x.frames.length === 0, 'F3 RED: without the skip the jump is posted to the inbox as a plain message, its level lost', { posts: f3x.posts, frames: f3x.frames.length });
  // F4 (3) THE TRY HOLDS THE WRITE ALONE: a throw in what follows a WRITTEN frame never hands the message on again
  const SR = require(path.join(REPO, 'src/server/sent-record.js')), noteFor0 = SR.noteFor;
  const thrown = async (mods = {}) => { SR.noteFor = () => { throw new Error('planted: the sent record fails after the write'); }; try { const w = world({ ...mods, wrap: { [C]: { backend: 'antigravity', caps: ADV } } }); w.busy(C, true); const r = await w.send('gamma', 'now'); return { r, frames: w.frames.length, posts: w.posts.length }; } finally { SR.noteFor = noteFor0; } };
  const f4 = await thrown();
  ok(f4.r.status === 200 && f4.frames === 1 && f4.posts === 0 && !!f4.r.body.jump && f4.r.body.jump.outcome === 'handed', 'F4 (3) the sent record throws AFTER the frame was written: one frame, the jump said handed — no refusal and no second road for the same message', { frames: f4.frames, posts: f4.posts, jump: f4.r.body.jump });
  const L4 = SRC(LADDER), AW = L4.split('\n').find((l) => l.startsWith('          const afterWrite = ')) || '';
  const f4x = await thrown({ DELIVER: red2(LADDER, [
    ["          written = true;\n        } catch (e) { log('[deliver] rpc-queue write failed (falling through): ' + e.message); }\n        if (written) {\n" + AW + '\n', "          written = true;\n        if (written) {\n          const afterWrite = (what, fn) => fn();\n"],
    ["          return { ok: true, lane: 'rpc-queue', kind, steered: steersIntoRunningTurn, peerName: rpc.s.name || null, ...(jumpServed ? { jumpHanded: jumpServed } : {}) };\n        }\n      }\n", "          return { ok: true, lane: 'rpc-queue', kind, steered: steersIntoRunningTurn, peerName: rpc.s.name || null, ...(jumpServed ? { jumpHanded: jumpServed } : {}) };\n        }\n        } catch (e) { log('[deliver] rpc-queue write failed (falling through): ' + e.message); }\n      }\n"],
  ], 'notes-in-the-write-try') });
  ok(!!AW && f4x.frames === 1 && !!f4x.r.body.jump && f4x.r.body.jump.outcome === 'refused', 'F4 RED: the base\'s shape (the notes inside the write\'s try) falls through after the frame was written — the jump said refused while its frame stands: two deliveries of one message', { frames: f4x.frames, jump: f4x.r.body.jump });
  // F5 (4) THE SENDER's ANSWER SAYS ONE THING: a handed target (its wrapper streaming) is listed as woke, never as waiting too
  const said = async (mods = {}) => { const w = world({ ...mods, wrap: { [C]: { backend: 'antigravity', caps: ADV } } }); w.busy(C, true); const r = await w.send('gamma', 'now'); return { r }; };
  const f5 = await said(), names = (xs) => (xs || []).map((x) => (typeof x === 'string' ? x : x && x.name));
  ok(f5.r.status === 200 && f5.r.body.jump.outcome === 'handed' && !names(f5.r.body.queued).includes('gamma') && names(f5.r.body.woke).includes('gamma'), 'F5 (4) a jump handed to a streaming wrapper: said handed and woke, never listed as waiting behind its turn as well', { queued: f5.r.body.queued, woke: f5.r.body.woke, jump: f5.r.body.jump });
  const HANDED_LINE = SRC(ENGINE).split('\n').find((l) => l.startsWith('    if (r && r.ok && r.queued && r.jumpHanded) {')) || '';
  const f5x = await said({ GE: red(ENGINE, HANDED_LINE + '\n', '', 'handed-listed-waiting') });
  ok(!!HANDED_LINE && names(f5x.r.body.queued).includes('gamma') && f5x.r.body.jump.outcome === 'handed', 'F5 RED: without the line the answer lists the handed target under waiting as well', { queued: f5x.r.body.queued });
}

console.log('§6 THE HUB BEGAN IN THE MIDDLE OF A TURN (主开发 r19887): what it does not know is not «idle», and what the wrapper\'s own file says is known');
{
  const TSF = 'src/turn-state.js', TS0 = require(path.join(REPO, TSF)), WRAP = 'data/bin/codex-chat-wrapper.js', BOTH = { peerMessage: true, jumpLevels: ['now', 'kill'] }, RUNS = `${JSON.stringify({ type: 'system', subtype: 'session_state_changed', state: 'running' })}\n`;
  /** a conversation as a start of the hub gives it back: its turn by its ring and by its wrapper's side file, `null` where that could not be read */
  const back = (w, cid, ring, side, TS) => { for (const s of w.sessions.values()) if (s.claudeSessionId === cid) { delete s._turnStateSeen; Object.assign(s, TS.restoredStreaming(ring, TS.sideTurn(side))); } };
  // THE REAL WRAPPER OF CODEX, over a program that says a message, ends it, and goes on with a command: its side file there, and what the level does to that turn. `first`: the wrapper that runs since before this
  const PROGRAM = path.join(ROOT, 'codex.cjs'); fs.writeFileSync(PROGRAM, `const fs = require('fs'), LOG = process.argv[2], rows = []; let b = ''; const put = (o) => process.stdout.write(JSON.stringify(o) + '\\n'), n = (method, p) => put({ method, params: { threadId: 'th', turnId: 'tu', ...p } });
process.stdin.on('end', () => process.exit(0)); process.stdin.setEncoding('utf8'); process.stdin.on('data', (x) => { b += x; let i; while ((i = b.indexOf('\\n')) >= 0) { const m = JSON.parse(b.slice(0, i)); b = b.slice(i + 1); if (!m.method || !('id' in m)) continue; fs.appendFileSync(LOG, m.method + '\\n'); const say = (result) => put({ id: m.id, result }), p = m.params || {};
  if (m.method === 'initialize') say({ userAgent: 'codex_cli_rs/0.177.3' }); else if (m.method === 'thread/start') say({ thread: { id: 'th' } });
  else if (m.method === 'turn/start') { say({ turn: { id: 'tu' } }); setTimeout(() => { n('turn/started', { turn: { id: 'tu' } }); n('item/agentMessage/delta', { itemId: 'a1', delta: 'I look' }); n('item/completed', { item: { type: 'agentMessage', id: 'a1', text: 'I look', phase: 'commentary' } }); n('item/started', { item: { type: 'commandExecution', id: 'c1', command: 'sleep 99', cwd: '/w', status: 'inProgress' } }); }, 60); }
  else if (m.method === 'thread/queue/add') { rows.push({ id: 'q' + m.id, input: p.input, clientUserMessageId: p.clientUserMessageId }); say({ queuedSubmission: rows[rows.length - 1] }); } else if (m.method === 'thread/queue/list') say({ data: rows, nextCursor: null });
  else if (m.method === 'turn/interrupt') { say({}); n('turn/completed', { turn: { id: 'tu', status: 'interrupted' } }); } else say({}); } });\n`);
  let nth = 0; const runs = async (file) => {
    const d = path.join(ROOT, `cx${++nth}`), side = path.join(d, 's.json'), log = path.join(d, 'asked'), HOME = path.join(d, 'home'); fs.mkdirSync(HOME, { recursive: true }); fs.writeFileSync(log, '');
    const p = spawn(process.execPath, [file, path.join(d, 's.buf'), side, process.execPath, PROGRAM, log], { stdio: ['pipe', 'pipe', 'ignore'], env: { PATH: process.env.PATH, HOME, VIBESPACE_SKIP_AGENT_HOOKS: '1', CODEX_WEBUI_CWD: d } }); let out = ''; p.stdin.on('error', () => { }); p.stdout.on('data', (x) => { out += x; }); const over = new Promise((r) => p.on('close', r));
    const until = async (what) => { for (let i = 0; i < 600; i++) { let v = null; try { v = what(); } catch { /* (being written) */ } if (v) return v; await new Promise((r) => setTimeout(r, 20)); } return null; }, read = () => JSON.parse(fs.readFileSync(side, 'utf8')), asked = () => fs.readFileSync(log, 'utf8').split('\n');
    p.stdin.write(JSON.stringify({ type: 'chat-input', text: 'go', msgId: 'm1' }) + '\n'); await until(() => out.includes('sleep 99')); await new Promise((r) => setTimeout(r, 260));   // (its file is written a fifth of a second behind a change)
    return { side: await until(read), gets: (frame) => p.stdin.write(JSON.stringify(frame) + '\n'), stopped: () => until(() => asked().includes('turn/interrupt')), waits: () => until(() => asked().includes('thread/queue/add')), asked, ends: async () => { p.stdin.end(); p.kill('SIGKILL'); await over; } };
  };
  const OLD = M.write(WRAP, editAnchor(SRC(WRAP), '    return;   // (a message that is over ends no turn:', '    meta.streaming = false; scheduleMeta(); return;   // (a message that is over ends no turn:', WRAP), 'of-before'), [now, before] = await Promise.all([runs(path.join(REPO, WRAP)), runs(OLD)]);
  ok(now.side.streaming === true && now.side.activeTurnId === 'tu' && before.side.streaming === false && before.side.activeTurnId === 'tu', 'the side file of Codex\'s wrapper in the middle of a turn, behind a message that is over: its turn runs. RED (the wrapper of before): it says that none does, beside the name of the one that runs', [now, before].map((x) => [x.side.streaming, x.side.activeTurnId]));
  // each of the four, in the middle of its turn, behind a start of the hub · `side`: its wrapper's file, Codex's the one of before, as it runs for weeks yet
  const FOUR = [['Claude Code', 'claude', { jumpLevels: ['now', 'kill'] }, { streaming: true }, RUNS], ['Codex', 'codex', BOTH, before.side, ''], ['OpenCode', 'opencode', { peerMessage: true }, { streaming: true, activePromptId: 'p1' }, ''], ['Antigravity', 'antigravity', ADV, { streaming: true, activePromptId: 'p1' }, '']];
  const asks = async ([, backend, caps, side, ring], level, { DELIVER, TS = TS0, unread = false } = {}) => { const w = world({ ...(DELIVER ? { DELIVER } : {}), wrap: { [C]: { backend, caps } }, alsoInbox: backend === 'claude' ? [C] : [] }); back(w, C, unread ? '' : ring, unread ? null : side, TS); const r = await w.send('gamma', level); return { said: r.status === 200 ? r.body.jump.outcome : r.body.code, error: r.body.error || '', frame: w.frames[0] || null, posts: w.posts.length, w }; };
  const all = async (o) => { const out = []; for (const x of FOUR) for (const lv of ['now', 'kill']) { const r = await asks(x, lv, o); out.push(`${x[0]} ${lv}: ${r.said} ${r.frame ? r.frame.jump || 'no level' : 'nothing written'}`); } return out; };
  const WANT = ['Claude Code now: handed now', 'Claude Code kill: handed kill', 'Codex now: handed now', 'Codex kill: handed kill', 'OpenCode now: jump-unserved nothing written', 'OpenCode kill: jump-unserved nothing written', 'Antigravity now: handed now', 'Antigravity kill: handed kill'];
  const got = await all(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b); ok(same(got, WANT), 'the hub began in the middle of a turn, and somebody jumps in: the level reaches the wrapper that serves it, and where none does the sender reads that nothing was sent', got);
  const asItIs = await all({ TS: red(TSF, "  for (const k of ['activeTurnId', 'activePromptId']) if (Object.hasOwn(side, k)) return !!side[k];\n", '', 'streaming-as-it-is') }); ok(asItIs[2] === 'Codex now: ran no level' && asItIs[3] === 'Codex kill: ran no level', 'RED (`streaming` taken as it stands, 2.369.468): Codex is told as idle, its message goes without the level and waits behind the turn, and the sender reads that no turn ran', asItIs.slice(2, 4));
  // nobody could read that file: not known, and not taken for idle
  const DROPS = red(LADDER, "const busy = busyOf(cid); if (busy === false) return { ok: true, outcome: 'idle' };", "const busy = busyOf(cid); if (busy !== true) return { ok: true, outcome: 'idle' };", 'not-known-is-idle'), blind = await all({ unread: true }), drops = await all({ unread: true, DELIVER: DROPS });
  ok(same(blind, WANT) && drops.every((x) => / (?:no level|nothing written)$/.test(x)) && drops[2] === 'Codex now: ran no level', 'nobody can say whether its turn runs: the level goes to the wrapper, which looks for itself. RED (not known is idle): every one of them goes without its level, and Codex is told as one at rest', { blind, drops });
  const oc = await asks(FOUR[2], 'now', { unread: true }); ok(/whether its turn is running is not known here/.test(oc.error) && /nothing was stopped/.test(oc.error) && oc.posts === 0, 'and the refusal says that it is not known, and that nothing was stopped', oc.error);
  const gap = async (DELIVER) => { const w = world(DELIVER ? { DELIVER } : {}); back(w, B, '', null, TS0); return (await w.send('beta', 'gap')).body.jump; }, g1 = await gap(), g2 = await gap(DROPS); ok(g1.outcome === 'handed' && g1.code === 'inbox', 'a gap into Claude\'s own inbox, of which nobody can say whether it works: said as handed, for whichever it is', [g1, g2]);
  // at rest it is known, as ever: a wake, its level unused, also for one who may only write to it
  const rest = []; for (const [, backend, caps, side] of [FOUR[1], FOUR[3]]) { const w = world({ wrap: { [C]: { backend, caps } } }); back(w, C, '', Object.hasOwn(side, 'activeTurnId') ? { streaming: false, activeTurnId: null } : { streaming: false, activePromptId: null }, TS0); const r = await w.send('gamma', 'now'); rest.push(r.body.jump.outcome, 'jump' in w.frames[0]); } ok(same(rest, ['ran', false, 'ran', false]), 'one at rest behind a start of the hub: the wake it is, without a level', rest);
  // …to its end: the frame as the hub wrote it goes into that wrapper, and the turn is stopped; the frame of before only waits
  const goes = (await asks(FOUR[1], 'now')).frame, went = (await asks(FOUR[1], 'now', { unread: true, DELIVER: DROPS })).frame, late = await runs(OLD); before.gets(goes); late.gets(went);
  const [hit, missed] = await Promise.all([before.stopped(), late.waits()]); ok(hit === true && missed === true && !late.asked().includes('turn/interrupt'), 'the level stops the turn that runs in the wrapper of before. RED (without its level): the same message only takes its place behind that turn', { hit, missed, asked: late.asked() });
  await Promise.all([now.ends(), before.ends(), late.ends()]);
  // an error in the middle of a turn, which the program tries again, is no end of it: the REAL reader of Codex's stream
  const CEV = 'src/server/stdout/codex-events.js', reads = (CE) => { const s = { backend: 'codex', backendSessionId: 'th-1', mode: 'chat' }, all = new Proxy({}, { get: () => () => undefined }); let feed = null; CE.create({ engine: all, deliverRef: all, permissionRulesRef: null }).attach(s, 'w-1', { onData: (f) => { feed = f; }, onExit() { }, write() { } }, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } });
    return [{ type: 'task_started', turn_id: 't1' }, { type: 'task_failed', error: 'x', in_turn: 't1', will_retry: true }, { type: 'task_failed', error: 'x', in_turn: 't1', will_retry: false }, { type: 'task_failed', error: 'x', turn_id: 't1' }].map((payload) => { feed(JSON.stringify({ timestamp: new Date().toISOString(), type: 'event_msg', payload }) + '\n'); return s._isStreaming; }); };
  const mid = reads(require(path.join(REPO, CEV))), ends = reads(red(CEV, "(evType === 'task_failed' && payload.willRetry !== true && payload.will_retry !== true && !(payload.in_turn && !payload.turn_id))", "evType === 'task_failed'", 'any-error-is-an-end'));
  ok(same(mid, [true, true, true, false]) && same(ends, [true, false, false, false]), 'an error in the middle of a turn leaves it running, and its own failed end ends it. RED (any error is an end): the rest of that turn is told as idle', { mid, ends });
  ok(/    wrapperStreaming = sideTurn\(wrapperMeta\);/.test(SRC('src/server/boot-restore.js')) && /return \{ streaming: sideTurn\(sc\), mtimeMs:/.test(SRC('src/server/wrapper-files.js')), 'a start of the hub and an opened chat read the side file by the same rule');
}
for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 1, label: 'red copies: ' })) ok(c.pass === true, c.name, c.detail);
report();
