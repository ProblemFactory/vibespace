#!/usr/bin/env node
// test-restart-carry.mjs — A RESTART OF A RUNNING CONVERSATION CARRIES THE RUN's OWN VALUES (主开发 r15027, lane lg-providers).
// The defect: wherever the hub or a page ended a run to start the same conversation again, the create took the conversation's saved
// settings and, for the permission, the INSTANCE default — a run a person had on «plan», under an instance default of
// bypassPermissions, came back on bypassPermissions.
// THE RIG (scripts/live-run-world.mjs), all in this process, nothing spawned: the REAL page doors (src/lib/session-lifecycle.js over scripts/layout-dup-world.mjs;
// chat-view's and manage-agents' own method text), the REAL end (src/ws-handler.js's kill over a stand-in socket), the REAL create
// (src/ws-create.js with the production adapter registry, a stand-in pty and a stand-in accounts store), all over ONE map of live
// sessions. Each door: a run is created with values of its own; the door is pressed on a page whose instance defaults are WIDER
// (bypassPermissions, effort max); the page's create frame goes to the hub; the argument list of the new run is read.
//   ① the page's doors: restart in place, the billing switch, the pool's restart, the pool's move, the sign-in card's re-send, the
//      permission restart (its own mode stands), the respawn after an exit by itself (session-stdout's own teardown)
//   ② the hub's own restart of a pool's conversation (usage-pool-engine hubStart → server/inbox-reopen.js → the create)
//   ③ NOT KNOWN takes the narrower road: the saved one, else the harness's strictest mode that still runs; NONE STATED stays none
//   ④ codex: the mode a person set on a running conversation is what the restart carries (its wrapper's confirmation adopted)
//   ⑤ A SAVED PICK THAT CHANGED SINCE THE RUN BEGAN STANDS (r15096): for the permission, the effort and the account — changed since,
//      unchanged, not known; the pool's own restart on a page, a billing switch and back, a hub restarted while the run went on
//   ⑥ the PURE rule's rows (src/resume-continuity.js) and the census of the doors that end a run to start it again
//   ⑦ THE NEWEST ACT WINS (r15131): the sign-in card's login; a move the person pressed for this conversation over an account saved before;
//      the pool's line and its model only on the pool's account; a picked account that is signed out; the page's asked-again create; a stale id
//   RED beside each: the page's frame naming no run (the release), the end not noted, the hub's reopen naming no run, the create not
//   laying the run over, the instance default filled as «saved», codex's confirmation not adopted, the rule without the compare (83ddc1287),
//   the form of daa03e563 for each of ⑦.
// Run: node scripts/test-restart-carry.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { REPO, J, loadLifecycle } from './layout-dup-world.mjs';
import { runWorld, quiet, until } from './live-run-world.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const say = console.log.bind(console), cry = console.error.bind(console);   // the suite's own lines; the hub's journal and the page's words are kept out of them (doors run side by side)
const { ok, report } = checker({ log: say, err: cry });
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
process.env.HOME = scratchHome('rcarry-home');   // the person's own ~/.claude and ~/.codex are never read
delete process.env.CODEX_HOME; delete process.env.CLAUDE_CONFIG_DIR;
const M = mutantCopies('restart-carry', REPO);
const { BUF, CWD, ACCOUNTS, SUB, POOL, DEFAULTS, creator, flag, startOf, wsDoor, page: pageIn } = runWorld('rcarry');

// ── a page whose instance defaults are wider, on the real resume door; its create frames are kept, never answered ───────────────────
const CV = read('src/lib/chat-view.js'), MA = read('src/lib/manage-agents.js'), SL = read('src/lib/session-lifecycle.js');
const methodText = (src, head) => { const i = src.indexOf('\n  ' + head), j = src.indexOf('\n  }', i); if (i < 0 || j < 0) throw new Error('no method «' + head + '»'); return src.slice(i + 1, j + 4); };
const methods = (src, heads) => new Function('showToast', 't', `return ({\n${heads.map((h) => methodText(src, h)).join(',\n')}\n})`)(() => { }, (s) => s);
const CHAT = methods(CV, ['_restartWithPermission(mode) {', '_afterLiveCli(then) {', '_resendWaiting(at) {']);
const AGENTS = methods(MA, ['_poolColdRestart(sess, poolId) {']);
const page = (install, door, rows, cfg = {}) => pageIn(install, door, rows, { cfg, app: { _poolColdRestart: AGENTS._poolColdRestart } });
const switchLine = (SL.match(/^\s+(const finish = \(\) => this\.resumeSession\(backendSessionId, cwd, name, \{ mode, backend, backendSessionId, accountId: acctVal, [^\n]*\}\);)$/m) || [])[1] || null;   // the billing switch's own tail, run as written
const switchTail = switchLine ? new Function('v', `with (v) { return function () { ${switchLine} finish(); }; }`) : null;
let seq = 0;
const CID = () => `ab5eed00-0000-4000-8000-${String(++seq).padStart(12, '0')}`;
const RUN = { permission: 'plan', effort: 'low', account: 'sub-a1', name: 'Given name' };   // what every ending run below had; nothing of it is saved with the conversation
const frameOf = (cid, o = {}) => ({ type: 'create', mode: 'chat', backend: 'claude', cwd: CWD, resume: true, resumeId: cid, reqId: 'r' + cid.slice(-4), permissionMode: RUN.permission, effort: RUN.effort, accountId: RUN.account, sessionName: RUN.name, ...o });

/** THE DOORS OF A PAGE: each ends the run (through the page's own kill) and starts the conversation again */
const viewOn = (P, run, cid, extra = {}) => Object.assign(Object.create(CHAT), { sessionId: run.id, app: P.app, ws: P.app.ws, winInfo: { id: 'win-none', name: 'Chat', _openSpec: { cwd: CWD, backendSessionId: cid } },
  _getSessionIds: () => ({ backend: 'claude', backendSessionId: cid, cwd: CWD }), _persistSessionConfig() { }, _ownsWindow: () => true, _waitingText: '', ...extra });
const DOORS = {
  'a restart in place': { press: (P, run) => P.app.restartConversationInPlace({ webuiId: run.id }) },
  'the billing switch': { press: (P, run, cid) => { P.app.killSession(run.id, cid);
    switchTail({ mode: 'chat', backend: 'claude', backendSessionId: cid, cwd: CWD, name: RUN.name, acctVal: 'sub-b2', hostId: undefined, winBounds: undefined, live: { webuiId: run.id }, persistOnSuccess: () => { }, at: null }).call(P.app); }, want: { account: 'sub-b2' } },
  'the pool\'s restart on a page': { press: (P, run, cid) => { P.app._poolColdRestart({ backend: 'claude', backendSessionId: cid, serverId: run.id, cwd: CWD, name: RUN.name, mode: 'chat' }, 'pool-p1'); }, first: { accountId: 'pool-p1' }, ran: { account: 'pool-p1' } },   // it names the pool the run is on (every list of the hub's holds that pool's own conversations)
  'the pool\'s move at a limit': { press: async (P, run, cid, door) => { await quiet(() => door.send({ type: 'kill', sessionId: run.id })); P.app._poolBoundRestart({ backend: 'claude', backendSessionId: cid, webuiId: run.id, restartOn: 'sub-b2' }); }, want: { account: 'sub-b2' } },   // the hub ended it (the move), the page starts it again
  'the sign-in card\'s re-send': { press: (P, run, cid) => { viewOn(P, run, cid, { _signinLive: true, _waitingText: 'hello' })._resendWaiting(null); }, first: { accountId: 'subscription' }, ran: { account: null }, want: { account: 'sub-b2' } },   // a run with NO account (this machine's own login, signed out): the login signed in on the card is the default account now (r15131)
  'a permission restart (its own mode stands)': { press: (P, run, cid) => { viewOn(P, run, cid)._restartWithPermission('acceptEdits'); }, want: { permission: 'acceptEdits' }, red: { permission: 'acceptEdits' } },
};
async function pressed(install, name, { creatorMod, door: doorMod, press = DOORS[name].press, first = DOORS[name].first || {}, cfg = {} } = {}) {
  const active = new Map(), H = creator(active, creatorMod), door = wsDoor(active, doorMod), cid = CID();
  const run = await H.create(frameOf(cid, first));
  if (!run.session) return { run, out: { none: 'the first run: ' + startOf(run).none } };
  const P = page(install, door, [{ status: 'live', webuiId: run.id, sessionId: cid, backendSessionId: cid, backend: 'claude', cwd: CWD, name: run.session.name, webuiMode: 'chat' }], cfg);
  await press(P, run, cid, door);
  await until(() => P.creates.length > 0 && !active.has(run.id));
  const frame = P.creates[0] || null;
  const again = frame ? await H.create(frame) : null;
  return { run, frame, again, kills: P.kills, stillLive: active.has(run.id), out: startOf(again) };
}
const wantOf = (o = {}) => ({ permission: RUN.permission, effort: RUN.effort, account: RUN.account, name: RUN.name, given: true, ...o });
const same = (a, b) => J(a) === J(b);

/** the real create over a changed compare of the rule (r15096); `tip` = the rule with none, as first read at 83ddc1287: the run's value, always */
const MOVED = '  const moved = (k) => !!r && !!now && (then ? now[k] !== then[k] : k !== \'permission\' && !!now[k]);', TAKES = "const { restartCarry, restartLine, savedAtStart } = require('./resume-continuity');";
const ruleBy = (from, to, tag) => M.load('src/ws-create.js', anchored(read('src/ws-create.js'), TAKES, `const { restartCarry, restartLine, savedAtStart } = require(${J(M.write('src/resume-continuity.js', anchored(read('src/resume-continuity.js'), from, to, tag), tag))});`, 'the create reads that rule'), tag);
const createBy = (rule, tag) => ruleBy(MOVED, rule, tag);
const tip = createBy('  const moved = () => false;', 'no-compare');
const OPUS = 'claude-opus-4-1', SON = 'claude-sonnet-4-5';   // a model a pool chose for its own account; the one saved with the conversation
const stays = ruleBy("  if (pools && pools.account !== lands) {", '  if (false) {', 'model-stays');   // daa03e563: the pool's model wherever it lands

say('— ① THE PAGE\'S DOORS: a run on «plan» under an instance default of bypassPermissions comes back on «plan»');
const load = (src) => loadLifecycle(src, { real: ['../resume-continuity.js', '../model-providers.js', './stopped-why.js'] });   // the page's own reading of a saved effort and account, and its own word on a model's name: a stand-in's drops every one
const install = await load();
const NAMED = '      restartOf: excludeWebuiId ? { run: excludeWebuiId, states: ';
const unnamed = await load(anchored(SL, NAMED, '      restartOf: false && excludeWebuiId ? { run: excludeWebuiId, states: ', 'the release: the frame names no run'));
ok(!!switchTail, 'setup: the billing switch\'s own tail is found in src/lib/session-lifecycle.js (it is run as written)');
{
  const names = Object.keys(DOORS);
  const got = await Promise.all(names.map((n) => pressed(install, n))), red = await Promise.all(names.map((n) => pressed(unnamed, n)));
  names.forEach((n, k) => {
    const g = got[k], r = red[k], ran = wantOf(DOORS[n].ran), want = { ...ran, ...DOORS[n].want };
    ok(!g.stillLive && same(startOf(g.run), ran) && same(g.out, want), `${n}: the ended run's permission, effort, account and name${DOORS[n].want ? ' (what the press chose stands)' : ''}`, { got: g.out, want, first: startOf(g.run), frame: g.frame });
    ok(r.out.permission === (DOORS[n].red || { permission: DEFAULTS.permission }).permission && r.out.effort !== RUN.effort, `…RED, the release's frame (it names no run): ${n} comes back ${DOORS[n].red ? 'on its stated mode, without the run\'s effort' : 'on the instance\'s bypassPermissions'}`, r.out);
  });
  const f = got[0].frame || {};
  ok(f.permissionMode === undefined && !f.effort && !!f.restartOf && f.restartOf.run === got[0].run.id && same(f.restartOf.states, []), '…the frame itself: it names the run it ended and states no permission and no effort of the instance', f);
}
{
  // the end not noted (the kill's own line cut out): the run is not known — the narrower road, never the run's «plan»
  const NOTE = '      ConversationOps.noteRun(activeSessions, data.sessionId, session);';
  const deaf = M.load('src/ws-handler.js', anchored(read('src/ws-handler.js'), NOTE, '      void 0;', 'the end notes nothing'), 'no-note');
  const r = await pressed(install, 'a restart in place', { door: deaf });
  ok(r.out.permission === 'default' && r.out.permission !== RUN.permission, 'RED, an end that notes nothing: the run\'s «plan» is lost (it comes back on the strictest mode that still runs)', r.out);
  // the create that lays nothing over: the frame states no permission, so none is commanded
  const LAY = '          if (carry) { Object.assign(data, carry.data); ';
  const flat = M.load('src/ws-create.js', anchored(read('src/ws-create.js'), LAY, '          if (carry) { ', 'the create lays nothing over'), 'no-lay');
  const r2 = await pressed(install, 'a restart in place', { creatorMod: flat });
  ok(r2.out.permission === null && r2.out.effort === null, 'RED, a create that lays nothing over: neither the run\'s permission nor its effort is commanded', r2.out);
}
{
  // THE RESPAWN AFTER AN EXIT BY ITSELF: session-stdout's own teardown notes the run, the page starts it again
  const SS_REL = 'src/server/session-stdout.js';
  const respawn = async (SSm) => {
    const active = new Map(), H = creator(active), cid = CID(), run = await H.create(frameOf(cid));
    if (!run.session) return { none: startOf(run).none };
    const frames = [];
    const eng = SSm.create({ rootDir: scratchDir('rcarry-ss'), BUFFERS_DIR: BUF, META_DIR: scratchDir('rcarry-meta'), DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: '', CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: active, engine: {},
      checkClaudeGoalStatus() { }, broadcastToSession: (s, i, m) => { frames.push(m); }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (x) => x, agentEnv: () => process.env, sbSeenFirst() { },
      getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => null, getTelemetry: () => null, getNoConvoRef: () => null, getDeliver: () => null, getPages: () => null, getPermissionRules: () => null });
    let exitCb = null;
    run.session.buffer = run.session.buffer || '';
    await quiet(async () => {
      eng.setupSessionPty(run.session, run.id, { pid: noProcessPid(7), onData() { }, onExit(cb) { exitCb = cb; }, write() { }, resize() { }, kill() { } }, { cleanupOnExit: true });
      exitCb({ exitCode: 1 }); await until(() => frames.some((f) => f && f.type === 'exited') && !active.has(run.id), 4000);
    });
    const P = page(install, wsDoor(active), []);
    P.app._respawnAfterExit({ backend: 'claude', backendSessionId: cid, serverId: run.id, cwd: CWD, name: RUN.name, mode: 'chat' });
    return { out: startOf(P.creates[0] ? await H.create(P.creates[0]) : null), exited: frames.some((f) => f && f.type === 'exited'), gone: !active.has(run.id) };
  };
  const g = await respawn(require(path.join(REPO, SS_REL)));
  ok(!!g.exited && !!g.gone && same(g.out, wantOf()), 'the respawn after an exit by itself: the ended run\'s permission, effort, account and name', g);
  const src = read(SS_REL), LINE = '    noteRun(activeSessions, id, session);';
  const r = await respawn(M.load(SS_REL, anchored(src, LINE, '    void 0;', 'an exit that notes nothing', { count: 2 }), 'exit-no-note'));
  ok(!!r.gone && !!r.out && r.out.permission === 'default', 'RED, a teardown that notes nothing: the run\'s «plan» is lost', r);
}

say('— ② THE HUB\'S OWN RESTART of a pool\'s conversation no page can restart');
{
  const E = await import('./pool-never-bill-world.mjs');
  const IR_REL = 'src/server/inbox-reopen.js', IR = require(path.join(REPO, IR_REL));
  const hubRestart = async (ENG, WSH, { cfg = {}, then = null, creatorMod, row = {}, fallback = null } = {}) => {   // `fallback` = its record of the move onto the fallback (r15186); `row` = what the engine's own row adds (r15131); r15096: `cfg` = what is saved with the conversation as the hub restarts it, `then` = as its run began
    const w = E.cold(ENG), sid = 'sess-carry-1', s = E.conv(w, sid), cid = CID();
    Object.assign(s, { claudeSessionId: cid, _permissionMode: RUN.permission, _effort: RUN.effort, _effortOrigin: 'chosen', name: RUN.name, _nameExplicit: true, _savedAtStart: then && { id: cid, ...then }, ...(fallback ? { _poolFallback: fallback } : {}) });
    ACCOUNTS[w.P] = POOL(w.P);
    const H = creator(w.sessions, creatorMod); let sp = null;
    const road = IR.create({ activeSessions: w.sessions, discover: async () => ({ cwd: CWD, name: 'listed name' }), readUserState: () => ({ sessionConfigs: { ['claude:' + cid]: cfg } }), defaultsFor: () => ({ permission: DEFAULTS.permission, extraArgs: '' }), log() { },
      getOpenConversation: () => async (spec, by, o) => { sp = await H.handle(o.ws, spec, o.attachedSessions); } });
    let done = null;
    const door = wsDoor(w.sessions, WSH);   // its end is the hub's one end body (a Terminate's), the real one: that body notes the run
    E.holder.road.end = async (t) => { door.send({ type: 'kill', sessionId: t.sessionId, backendSessionId: t.backendSessionId }); return { ok: true }; };
    E.holder.road.reopen = async (item, o) => { done = await road.reopen(item, o); return done; };
    await quiet(async () => { w.eng.sendColdRestart(w.P, [{ serverId: sid, backend: 'claude', backendSessionId: cid, cwd: CWD, name: RUN.name, host: null, ...row }]); await until(() => done !== null, 5000); });
    const n = done && done.sessionId ? w.sessions.get(done.sessionId) : null;
    if (n) await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));   // the pool's next pass: it says the line it owes the resumed conversation
    return { done, pool: w.P, model: flag({ sp }, '--model'), said: w.notices.filter((x) => /^pool-restart-.*-restarted-/.test(x.key)).length, out: startOf({ session: n, sp, errs: [String((done && done.why) || 'no answer')] }) };
  };
  const g = await hubRestart(E.engMod);
  ok(same(g.out, wantOf({ account: g.pool })), 'the hub\'s restart: the run\'s permission, effort, pool and name', g);
  const REOPEN = "road.reopen({ sessionKey: key, cwd: t.cwd || '', restartOf: t.serverId, ";
  const r = await hubRestart(M.load(E.ENG_REL, anchored(E.engText, REOPEN, "road.reopen({ sessionKey: key, cwd: t.cwd || '', ", 'the release: the reopen names no run'), 'hub-unnamed'));
  ok(r.out.permission === DEFAULTS.permission && r.out.account !== r.pool, 'RED, the release\'s reopen (it names no run): the conversation comes back on the instance\'s bypassPermissions, on the default account', r);
  const NOTED = '      ConversationOps.noteRun(activeSessions, data.sessionId, session);';
  const r2 = await hubRestart(E.engMod, M.load('src/ws-handler.js', anchored(read('src/ws-handler.js'), NOTED, '      void 0;', 'the end the hub asks notes nothing'), 'hub-no-note'));
  ok(r2.out.permission === 'default', 'RED, a restart that reads nothing off the run before its end: «plan» is lost', r2);
  const PICKS = { permission: 'acceptEdits', effort: 'high', account: 'sub-b2' }, NOTHING = { permission: '', effort: '', account: '' };   // r15096
  const p = await hubRestart(E.engMod, undefined, { cfg: PICKS, then: NOTHING }), q = await hubRestart(E.engMod, undefined, { cfg: PICKS, then: PICKS }), pr = await hubRestart(E.engMod, undefined, { cfg: PICKS, then: NOTHING, creatorMod: tip });
  ok(same(p.out, wantOf(PICKS)), 'the hub\'s restart, the three saved for the next start while it ran: the saved ones stand', p);
  ok(same(q.out, wantOf({ account: q.pool })), '…the same three saved before the run began: the run\'s own', q);
  ok(same(pr.out, wantOf({ account: pr.pool })), 'RED, the rule without the compare (83ddc1287): the hub\'s restart loses the three picks', pr);
  // r15131: THE POOL'S LINE AND ITS MODEL go with the pool's account alone; a move the person pressed for this conversation states the pool
  const PICKED = { cfg: { account: 'sub-b2', model: SON }, then: NOTHING, row: { model: OPUS } };
  const NOLINE = M.load(E.ENG_REL, anchored(E.engText, 'if (owed.poolId && s2._accountId !== owed.poolId) {', 'if (false) {', 'the line is said wherever it came back'), 'hub-line-anywhere');
  const lp = await hubRestart(E.engMod, undefined, { row: { model: OPUS } }), la = await hubRestart(E.engMod, undefined, PICKED), lr = await hubRestart(NOLINE, undefined, { ...PICKED, creatorMod: stays }), lo = await hubRestart(E.engMod, undefined, { ...PICKED, row: { model: OPUS, own: true } });
  ok(lp.out.account === lp.pool && lp.model === OPUS && lp.said === 1, 'the hub\'s restart lands on the pool: its line is said once, the model the pool chose is started', lp);
  ok(la.out.account === 'sub-b2' && la.model === SON && la.said === 0, 'it comes back on the account picked while it ran: the pool\'s «was restarted on …» is not said, and the model is the saved one, not the pool\'s', la);
  ok(lr.out.account === 'sub-b2' && lr.model === OPUS && lr.said === 1, 'RED, the form of daa03e563: on the picked account, told it was restarted on the pool\'s member, and on the pool\'s model', lr);
  ok(lo.out.account === lo.pool && lo.model === OPUS && lo.said === 1, 'the same with the row the engine marks as the person\'s own move of this conversation: the pool, over the account saved before the press', lo);
  const lk = await hubRestart(E.engMod, undefined, { ...PICKED, row: { model: OPUS, modelKept: true } });
  ok(lk.out.account === 'sub-b2' && lk.model === OPUS && lk.said === 0, 'a move back from the fallback, by the hub, onto the account picked while it ran: the model the conversation had before the fallback (r15159)', lk);
  const lm = await hubRestart(E.engMod, undefined, { cfg: { account: 'pv-mirror' }, then: NOTHING, row: { model: OPUS, modelKept: true } });
  ok(lm.out.account === lm.pool && lm.model === OPUS, '…and where the picked provider does not serve that model: the pool, by the hub\'s road too', lm);
  const ln = await hubRestart(E.engMod, undefined, { cfg: { model: 'claude-haiku-4-5' }, row: { model: OPUS, modelKept: true }, fallback: { savedModel: SON } });
  ok(ln.out.account === ln.pool && ln.model === 'claude-haiku-4-5', '…another model picked since the fallback began: that one, by the hub\'s road too (r15186)', ln);
}

say('— ③ NOT KNOWN takes the narrower road; NONE STATED stays none');
{
  const frame = async (inst, cfg = {}) => { const active = new Map(), P = page(inst, wsDoor(active), [], cfg), cid = CID(); P.app._respawnAfterExit({ backend: 'claude', backendSessionId: cid, serverId: 'sess-never-noted', cwd: CWD, name: 'Chat', mode: 'chat' }); return startOf(P.creates[0] ? await creator(active).create(P.creates[0]) : null); };
  const none = await frame(install), saved = await frame(install, { permission: 'acceptEdits' });
  ok(none.permission === 'default' && none.effort === null, 'a run the hub does not know (it restarted in between), nothing saved: «default», the strictest mode that still runs; no effort of the instance', none);
  ok(saved.permission === 'acceptEdits', '…with a saved pick: the person\'s saved one', saved);
  const FILL = '    const sessionPermission = permission !== undefined || restartOf ? permission : defaults.permission;';
  const filled = await load(anchored(SL, FILL, '    const sessionPermission = permission !== undefined ? permission : defaults.permission;', 'the page fills the instance default'));
  const r = await frame(filled);
  ok(r.permission === DEFAULTS.permission, 'RED, a page that fills the instance\'s default into a restart: the hub takes it as the saved one, and the unknown run comes back on bypassPermissions', r);
  // `run(what, mod)`: a run is made, ended, and started again by a create that names it
  const run = async (what, mod) => { const active = new Map(), cid = CID(), door = wsDoor(active), a = await creator(active).create(frameOf(cid, what)); if (!a.session) return { first: startOf(a), out: startOf(a) };
    a.session._effort = what.effort || null;   // (a first start of codex takes the instance's effort: this run had none)
    await quiet(() => door.send({ type: 'kill', sessionId: a.id }));
    return { first: startOf(a), out: startOf(await creator(active, mod).create(frameOf(cid, { ...what, accountId: undefined, sessionName: undefined, restartOf: { run: a.id, states: [] } }))) }; };
  const b = await run({ permissionMode: undefined, effort: undefined });
  ok(b.first.permission === null && same(b.out, wantOf({ permission: null, effort: null })), 'a run started with NO permission stated: the next one states none either', b);
  const EFF = "if (carry && picks.effort.origin === 'instance'";
  const eager = M.load('src/ws-create.js', anchored(read('src/ws-create.js'), EFF, "if (false && picks.effort.origin === 'instance'", 'the create takes the instance effort'), 'inst-effort');
  const cx = { backend: 'codex', permissionMode: 'default', effort: undefined, accountId: 'subscription' };   // codex: its effort is read back off the conversation, which recorded none here
  const c = await run(cx), rc = await run(cx, eager);
  ok(c.out.permission === 'default' && c.out.effort === null, 'a codex run with no effort, whose conversation recorded none: no effort of the instance', c);
  ok(rc.out.effort === DEFAULTS.effort, 'RED, a create that lets the instance\'s effort into a restart: the run comes back on «max»', rc);
}

say('— ④ CODEX: the mode set on a running conversation is what its restart carries');
{
  const EV_REL = 'src/server/stdout/codex-events.js';
  const codex = async (EV) => {
    const active = new Map(), H = creator(active), door = wsDoor(active), cid = CID();
    const run = await H.create(frameOf(cid, { backend: 'codex', permissionMode: 'yolo', accountId: 'subscription' }));
    if (!run.session) return { none: startOf(run).none };
    let data = null; const wrote = [];
    EV.create({ engine: {}, deliverRef: null, permissionRulesRef: null }).attach(run.session, run.id, { onData: (f) => { data = f; }, onExit() { }, write() { } }, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta: (n, m) => { wrote.push(m); return Promise.resolve(true); }, updateSessionTodos() { } });
    run.session.pty = { write: (t) => wrote.push(String(t)), kill() { }, pid: noProcessPid(9) }; run.session.sockName = run.session.sockName || 'cw-x';
    await quiet(async () => {
      await door.send({ type: 'set-permission-mode', sessionId: run.id, mode: 'default' });
      data(J({ type: 'wrapper_meta', payload: { threadId: cid, permissionMode: 'default' } }) + '\n');
    });
    const confirmed = run.session._permissionMode;
    await quiet(async () => { data(J({ type: 'wrapper_meta', payload: { threadId: cid, permissionMode: 'safe-yolo' } }) + '\n'); });   // a mode nobody asked for (a degraded start's own word): no person's change
    const after = run.session._permissionMode, disk = wrote.filter((x) => x && typeof x === 'object').map((x) => x.permissionMode);
    await quiet(() => door.send({ type: 'kill', sessionId: run.id }));
    return { confirmed, after, disk, out: startOf(await H.create(frameOf(cid, { backend: 'codex', permissionMode: undefined, effort: undefined, accountId: undefined, sessionName: undefined, restartOf: { run: run.id, states: [] } }))) };
  };
  const g = await codex(require(path.join(REPO, EV_REL)));
  ok(g.confirmed === 'default' && g.after === 'default' && Array.isArray(g.disk) && g.disk.includes('default') && !!g.out && g.out.permission === 'default', 'set to «default» on a codex started on «yolo», the wrapper\'s record confirms it: the hub\'s copy and its record follow, the restart is on «default»; a mode nobody asked for changes nothing', g);
  const ADOPT = "confirmsMode(session, payload.permissionMode)) {";
  const r = await codex(M.load(EV_REL, anchored(read(EV_REL), ADOPT, "confirmsMode(session, payload.permissionMode) && false) {", 'the confirmation is not read'), 'no-adopt'));
  ok(r.confirmed === 'yolo' && !!r.out && r.out.permission === 'yolo', 'RED, the release (the confirmation is not read): the restart is on the START\'s «yolo», wider than the person set', r);
}

say('— ⑤ A SAVED PICK THAT CHANGED SINCE THE RUN BEGAN STANDS (r15096); one that did not gives way to the run\'s value');
{
  // `was` = saved with the conversation as the run began (so it started on it); `ran` = what the run is on as it ends; `now` = saved since
  const WAS = { permission: 'bypassPermissions', effort: 'low', account: 'sub-a1' }, RAN = { permission: 'acceptEdits', effort: 'medium', account: 'pool-p1' }, NOW = { permission: 'plan', effort: 'high', account: 'sub-b2' };
  const FIELD = { permission: '_permissionMode', effort: '_effort', account: '_accountId' }, KEYS = Object.keys(FIELD);
  const of = (o) => (o.none ? o : Object.fromEntries(KEYS.map((k) => [k, o[k]])));
  const rowOf = (run, cid) => [{ status: 'live', webuiId: run.id, sessionId: cid, backendSessionId: cid, backend: 'claude', cwd: CWD, name: RUN.name, webuiMode: 'chat' }];
  /** a conversation of a person: started by the page's own resume on what is saved then; each `restart` is a press on a page of its own */
  const life = async ({ inst = install, creatorMod, saved = WAS, over = {} } = {}) => {
    const active = new Map(), door = wsDoor(active), cid = CID(), cfg = { ...saved }, H = creator(active, creatorMod, over);
    const L = { cid, cfg, active, run: null, frame: null,
      take: async (P) => { await until(() => P.creates.length > 0 && !(L.run && active.has(L.run.id))); L.frame = P.creates[0] || null; L.run = L.frame ? await H.create(L.frame) : null; return of(startOf(L.run)); },
      open: async () => { const P = page(inst, door, [], cfg); P.app.resumeSession(cid, CWD, RUN.name, { mode: 'chat', backend: 'claude', backendSessionId: cid }); return L.take(P); },
      restart: async (press = DOORS['a restart in place'].press) => { const P = page(inst, door, rowOf(L.run, cid), cfg); await press(P, L.run, cid, door); return L.take(P); },
      runsOn: (o) => { for (const [k, v] of Object.entries(o)) L.run.session[FIELD[k]] = v; }, save: (o) => { Object.assign(cfg, o); } };
    L.first = await L.open();
    return L;
  };
  const eager = createBy('  const moved = (k) => !!now && !!now[k];', 'saved-first'), sure = createBy('  const moved = (k) => !!r && !!now && !!then && now[k] !== then[k];', 'unknown-is-same');
  const changed = async (k, mod) => { const L = await life({ creatorMod: mod }); L.save({ [k]: NOW[k] }); return { first: L.first, out: await L.restart() }; };
  const unchanged = async (k, mod) => { const L = await life({ creatorMod: mod }); L.runsOn({ [k]: RAN[k] }); return { first: L.first, out: await L.restart() }; };
  const unknown = async (k, mod, now = NOW[k]) => { const L = await life({ creatorMod: mod }); L.runsOn({ [k]: RAN[k] }); L.run.session._savedAtStart = null; L.cfg[k] = now; return { first: L.first, out: await L.restart() }; };
  const older = createBy('  const moved = (k) => !!r && !!now && (then ? now[k] !== then[k] : !!now[k]);', 'saved-over-unknown');   // daa03e563's compare
  // r15210: a pick TAKEN AWAY while it ran is a change too: the harness's strictest mode, no effort, the instance's own account — never what ran
  const away = async (k, mod) => { const L = await life({ creatorMod: mod }); L.save({ [k]: '' }); return { first: L.first, out: await L.restart() }; };
  const kept = createBy('  const moved = (k) => !!r && !!now && !!now[k] && (then ? now[k] !== then[k] : k !== \'permission\');', 'away-is-same'), NONE = { permission: 'default', effort: null, account: 'sub-b2' };
  for (const k of KEYS) {
    const mode = k === 'permission';   // r15131: its saved one never goes over the run's own while what was saved then is not known
    const [c, u, n, none, cr, ur, nr] = await Promise.all([changed(k), unchanged(k), unknown(k, undefined, mode ? WAS[k] : NOW[k]), unknown(k, undefined, ''), changed(k, tip), unchanged(k, eager), unknown(k, mode ? older : sure, mode ? WAS[k] : NOW[k])]);
    ok(same(c.first, WAS) && same(c.out, { ...WAS, [k]: NOW[k] }), k === 'permission' ? 'THE SCENE: a run on bypassPermissions, «plan» saved for the next start while it runs, Restart in place ⇒ «plan»' : `${k}: the pick saved while it runs lands at Restart in place`, c);
    ok(cr.out[k] === WAS[k], `…RED, the rule without the compare (83ddc1287): the run's own ${k} goes over the pick`, cr.out);
    ok(same(u.out, { ...WAS, [k]: RAN[k] }), `${k}: nothing saved since the run began ⇒ what it ran on as it ended${k === 'permission' ? ' (a mode the CLI took by itself carries)' : ''}`, u);
    ok(ur.out[k] === WAS[k], '…RED, a rule that lets any saved pick stand: the restart is on what was saved before', ur.out);
    ok(same(n.out, { ...WAS, [k]: mode ? RAN[k] : NOW[k] }) && same(none.out, { ...WAS, [k]: RAN[k] }), mode ? 'permission: what was saved then is NOT KNOWN (a record from before), bypassPermissions saved, the run on a narrower mode ⇒ the RUN\'s own, never the saved one over it' : `${k}: what was saved then is NOT KNOWN (a record from before) ⇒ the saved one where one is stated, else the run's`, { n, none });
    ok(nr.out[k] === (mode ? WAS[k] : RAN[k]), mode ? '…RED, the compare of daa03e563: the restart is WIDER than what ran (the saved bypassPermissions)' : '…RED, a rule that takes «not known» for «unchanged»: the saved pick is lost', nr.out);
    const [a, ar] = await Promise.all([away(k), away(k, kept)]);
    ok(same(a.first, WAS) && same(a.out, { ...WAS, [k]: NONE[k] }), `${k}: the saved one taken away while it ran ⇒ ${mode ? 'the mode that asks first' : k === 'effort' ? 'no effort is commanded' : 'the instance\'s own account'}`, a);
    ok(ar.out[k] === WAS[k], '…RED, a rule that reads an empty one as «nothing changed»: the restart is on what was taken away', ar.out);
  }
  // the account's own doors: the pool's restart on a page is no press; a billing switch saves its account once the start is confirmed
  const STATES = "((accountId !== undefined && !unattended) || statesAccount) && 'account'", SAID = 'account: (accountId !== undefined && !unattended ? accountId : savedCfg.account) || \'\'';
  const POOLED = { ...WAS, account: 'pool-p1' };
  const poolLife = async (inst, now) => { const L = await life({ inst, saved: POOLED }); if (now) L.save({ account: now }); return L.restart((P, run, cid) => DOORS['the pool\'s restart on a page'].press(P, run, cid)); };
  const [pk, pn, pr] = await Promise.all([poolLife(install, 'sub-b2'), poolLife(install, null), poolLife(await load(anchored(SL, STATES, "accountId !== undefined && 'account'", 'the pool counts as a press')), 'sub-b2')]);
  ok(pk.account === 'sub-b2' && pn.account === 'pool-p1', 'the pool\'s own restart on a page: an account picked while it ran stands, else the pool', { pk, pn });
  ok(pr.account === 'pool-p1', 'RED, a page that states the pool\'s account as a press: the pick made while it ran is lost', pr);
  const switched = async (inst, ...picks) => { const L = await life({ inst }); const to = await L.restart(DOORS['the billing switch'].press); for (const p of picks) L.save({ account: p }); return { to: to.account, then: (await L.restart()).account }; };
  const before = await load(anchored(SL, SAID, "account: savedCfg.account || ''", 'the switch says what was saved before it'));
  const [sw, bk, br] = await Promise.all([switched(install, 'sub-b2'), switched(install, 'sub-b2', 'sub-a1'), switched(before, 'sub-b2', 'sub-a1')]);
  ok(same(sw, { to: 'sub-b2', then: 'sub-b2' }) && same(bk, { to: 'sub-b2', then: 'sub-a1' }), 'a billing switch (its account is saved once the start is confirmed): a restart stays there; the OLD account picked again for the next start lands', { sw, bk });
  ok(same(br, { to: 'sub-b2', then: 'sub-b2' }), 'RED, a page that says what was saved BEFORE the switch: the old account picked again reads as no change', br);

  // THE RECORD KEEPS IT: the hub restarted while the run went on — the record the create wrote, read back by boot-restore's own reader
  const BR = read('src/server/boot-restore.js'), KEPT = "    _savedAtStart: meta.savedAtStart && typeof meta.savedAtStart === 'object' ? meta.savedAtStart : null,";
  const readerOf = (src) => new Function('os', 'poolPinFromMeta', 'restoreMarks', 'BUILD_VERSION', 'restoredForkSource', `${(src.match(/\nfunction sessionFromMeta\(meta, transportFacts\) \{[\s\S]*?\n\}\n/) || [''])[0]}\nreturn sessionFromMeta;`)(os, () => null, () => ({}), '0', () => null);
  const rebooted = async (src, picks = {}) => {
    const metas = [], L = await life({ over: { writeSessionMeta: (n, m) => { metas.push(JSON.parse(J(m))); return Promise.resolve(true); } } }), meta = metas.find((m) => 'savedAtStart' in m) || {};
    const was = L.run.session, back = readerOf(src)({ ...meta, permissionMode: RAN.permission, effort: RAN.effort }, { sockName: was.sockName, name: was.name, backend: 'claude', backendSessionId: L.cid, mode: 'chat', pty: was.pty });
    L.active.set(L.run.id, back); L.run.session = back; L.save(picks);
    return { kept: same(meta.savedAtStart, { id: L.cid, ...WAS }), out: await L.restart() };
  };
  const [rb, rp, rr] = await Promise.all([rebooted(BR), rebooted(BR, { permission: NOW.permission }), rebooted(anchored(BR, KEPT, '', 'the record is not read back'))]);
  ok(rb.kept && same(rb.out, { ...WAS, permission: RAN.permission, effort: RAN.effort }) && same(rp.out, { ...WAS, permission: NOW.permission, effort: RAN.effort }), 'a hub restarted while the run went on: the record says what was saved as it began — nothing saved since ⇒ the run\'s mode and effort, a pick made since ⇒ the pick', { rb, rp });
  ok(rr.out.effort === WAS.effort && rr.out.permission === RAN.permission, 'RED, a hub that does not read it back: the run\'s own effort is lost to the pick from before it (its mode is not: r15131)', rr);

  say('— ⑦ THE NEWEST ACT WINS (r15131); a carried value says where it came from; a restart asked again is still that restart');
  const CARD = methods(anchored(CV, 'excludeWebuiId: ended, statesAccount: true', 'excludeWebuiId: ended', 'the card states no account'), ['_resendWaiting(at) {']);
  const DEAF = methods(anchored(MA, '...(sess.own === true ? { statesAccount: true } : {}), ', '', 'the page does not read whose press it was'), ['_poolColdRestart(sess, poolId) {']);
  const WC = read('src/ws-create.js'), LAID = 'if (carry && carry.effortOrigin) picks.effort.origin', CAN = 'canStart: data.hostId ? null : canStart, serves })', AGAIN = ' restartOf, savedPicks,   // r15131: a restart asked again is still that restart';
  const hintFirst = M.load('src/ws-create.js', anchored(WC, LAID, "if (carry && carry.effortOrigin && picks.effort.origin === 'chosen') picks.effort.origin", 'the page\'s hint speaks first'), 'hint-first');
  const neverAsked = M.load('src/ws-create.js', anchored(WC, CAN, 'canStart: null, serves })', 'the picked account is not asked'), 'never-asked');
  const oneId = M.load('src/ws-handler.js', anchored(read('src/ws-handler.js'), 'ConversationOps.noteRun(activeSessions, requestedKillId, es); ', '', 'the id the page sent is not noted'), 'one-id');
  // a pool's restart of a conversation of its own, on a page: `row` = what the engine's row adds; saved with the conversation since its run began: an account (and a model)
  const byPool = async (row, { account = 'sub-b2', model, agents = AGENTS, creatorMod, over } = {}) => {
    const L = await life({ saved: POOLED, creatorMod, over }), press = (more, who = AGENTS) => (P, run, cid) => { who._poolColdRestart.call(P.app, { backend: 'claude', backendSessionId: cid, serverId: run.id, cwd: CWD, name: RUN.name, mode: 'chat', ...more }, 'pool-p1'); };
    L.save({ account, ...(model ? { model } : {}) });
    const first = await L.restart(press(row, agents)), on = flag(L.run, '--model');
    return { on: first.account || first.none, model: on, then: row.own ? (await L.restart(press({}))).account : undefined };
  };
  const pressedOut = async () => { const L = await life({ saved: POOLED }); L.save({ account: 'sub-out' }); return L.restart(); };
  /** the account picked while it ran is signed out as the pool restarts it by itself, and signed in LATER: where does the next Restart a person presses land? (r15159) */
  const signedLater = async (creatorMod) => {
    const id = `sub-late-${++seq}`, who = SUB(id, 'Late Max'); let inNow = false;
    ACCOUNTS[id] = { rec: who.rec, get spawn() { if (!inNow) throw new Error('subscription not logged in: Late Max'); return who.spawn; } };
    const L = await life({ saved: POOLED, creatorMod }); L.save({ account: id });
    const first = (await L.restart((P, run, cid) => DOORS['the pool\'s restart on a page'].press(P, run, cid))).account; inNow = true;
    const then = (await L.restart()).account, after = (await L.restart()).account;
    return { first, then: then === id ? 'the pick' : then, after: after === id ? 'the pick' : after };
  };
  const PUTOFF = "  if (from.account === 'stands-in') out.savedPicks = ", KEPT_MODEL = ', ...(sess.modelKept === true ? { modelKept: true } : {})';
  const applied = ruleBy(PUTOFF, "  if (false) out.savedPicks = ", 'pick-applied'), POOLS = methods(anchored(MA, KEPT_MODEL, '', 'the page takes a move back\'s model for the pool\'s'), ['_poolColdRestart(sess, poolId) {']);
  /** the hub answers the restart's create «that folder is gone»; the person confirms; the page's second create goes to the hub */
  globalThis.__rcarryYes = () => Promise.resolve(true);
  const folderGone = async (src) => {
    const inst = await load(anchored(src, "          showConfirmDialog({\n            title: t('Working directory is gone'),", "          globalThis.__rcarryYes({\n            title: t('Working directory is gone'),", 'the person confirms'));
    const active = new Map(), H = creator(active), cid = CID(), run = await H.create(frameOf(cid)), P = page(inst, wsDoor(active), rowOf(run, cid)), ask = P.app.ws.request; let answer = null;
    P.app.ws.request = (m, cb) => { if (m && m.type === 'create') answer = cb; return ask(m); };
    DOORS['a restart in place'].press(P, run);
    await until(() => P.creates.length === 1 && !active.has(run.id));
    await quiet(async () => { answer({ type: 'error', code: 'cwd-missing', reqId: P.creates[0].reqId, cwd: CWD, message: 'gone' }); await until(() => P.creates.length === 2); });
    return { recreate: !!P.creates[1] && P.creates[1].recreateCwd === true, out: startOf(P.creates[1] ? await H.create(P.creates[1]) : null) };
  };
  const staleId = async (WSH) => {
    const active = new Map(), H = creator(active), door = wsDoor(active, WSH), cid = CID(), run = await H.create(frameOf(cid));
    await quiet(async () => { door.send({ type: 'kill', sessionId: 'sess-before-1', backendSessionId: cid }); await until(() => !active.has(run.id)); });
    return { ended: !active.has(run.id), out: startOf(await H.create(frameOf(cid, { permissionMode: undefined, effort: undefined, accountId: undefined, sessionName: undefined, restartOf: { run: 'sess-before-1', states: [] } }))) };
  };
  const PLACE = 'a restart in place', originOf = (x) => (x.again && x.again.session ? x.again.session._effortOrigin : null);
  const [wall, own, deaf, md, mo, mn, mr, so, sp, sr, ef, er, fg, fr, st, sx] = await Promise.all([
    pressed(install, 'the sign-in card\'s re-send', { press: (P, run, cid) => { viewOn(P, run, cid, { _signinLive: true, _waitingText: 'hello', _resendWaiting: CARD._resendWaiting })._resendWaiting(null); } }),
    byPool({ own: true }), byPool({ own: true }, { agents: DEAF }), byPool({ model: OPUS }, { model: SON }), byPool({ model: OPUS, own: true }, { model: SON }), byPool({ model: OPUS }), byPool({ model: OPUS }, { model: SON, creatorMod: stays }),
    byPool({}, { account: 'sub-out' }), pressedOut(), byPool({}, { account: 'sub-out', creatorMod: neverAsked }), pressed(install, PLACE), pressed(install, PLACE, { creatorMod: hintFirst }),
    folderGone(SL), folderGone(anchored(SL, AGAIN, '', 'the create asked again forgets the run', { count: 3 })), staleId(), staleId(oneId)]);
  ok(wall.out.account === null && wall.out.permission === RUN.permission, 'RED, a sign-in card that states no account: a run with none comes back on the signed-out login it just left, the same wall at each press', wall.out);
  ok(own.on === 'pool-p1' && own.then === 'pool-p1', 'the person moved THIS conversation (its pin, «Move now», its card\'s Allow): the pool, over an account saved before the press — and the pool\'s next restart by itself stays there', own);
  ok(deaf.on === 'sub-b2', 'RED, a page that does not read the mark: the older saved account takes the move back', deaf);
  ok(md.on === 'sub-b2' && md.model === SON && mn.on === 'sub-b2' && mn.model === null, 'a pool\'s restart that names a model, the conversation back on the account picked for it: the saved model, none commanded where none is saved — never the pool\'s', { md, mn });
  ok(mo.on === 'pool-p1' && mo.model === OPUS, '…landed on the pool: the model the pool chose', mo);
  ok(mr.on === 'sub-b2' && mr.model === OPUS, 'RED, a create that keeps the pool\'s model wherever it lands: another provider\'s model on the picked account', mr);
  ok(so.on === 'pool-p1', 'the pool\'s restart, nobody pressing, onto a picked account that is signed out: that account is asked first, the pool stands — the conversation goes on', so);
  ok(/not logged in/.test(String(sp.none || '')), '…a restart the person presses goes to the account picked, refused by name as their own Resume is', sp);
  ok(/not logged in/.test(String(sr.on || '')), 'RED, a create that never asks: nobody pressed, and the conversation is ended for good', sr);
  const [sl, sa, bm, bp] = await Promise.all([signedLater(), signedLater(applied), byPool({ model: OPUS, modelKept: true }, { model: SON }), byPool({ model: OPUS, modelKept: true }, { model: SON, agents: POOLS })]);
  ok(sl.first === 'pool-p1' && sl.then === 'the pick' && sl.after === 'the pick', '…that login signed in later: the next Restart a person presses lands on the account picked, and it stays there', sl);
  ok(sa.first === 'pool-p1' && sa.then === 'pool-p1', 'RED (c661091de), a start that stood in notes the pick as applied: the Restart after the sign-in stays on the pool, the pick is lost', sa);
  ok(bm.on === 'sub-b2' && bm.model === OPUS, 'a move BACK from the fallback names the model the conversation had before it: that model, on the picked account too', bm);
  ok(bp.on === 'sub-b2' && bp.model === SON, 'RED, a page that takes it for the pool\'s own choice: it gives way to the saved model', bp);
  // (r15159, its own readers) «can it start one» is that start's own answer; where the conversation went is said; a run not known
  const LAPSED = ".some((m) => (accounts.serveStateOf(m.id) || {}).state !== 'lapsed')", HELD = '!canStart(now.account, held)', TOLD = 'if (data._pickPutOff && !data.keeperSid) {';
  const signedIn = M.load('src/ws-create.js', anchored(WC, LAPSED, '.length > 0', 'a pool can start with any member signed in'), 'any-signed-in'), anyModel = ruleBy(HELD, "!canStart(now.account, '')", 'any-model'), silent = M.load('src/ws-create.js', anchored(WC, TOLD, 'if (false) {', 'the stand-in is not said'), 'stand-in-silent');
  const heard = async (account, creatorMod) => { const said = [], x = await byPool({}, { account, creatorMod, over: { serverNotice: (key, words, o) => { said.push({ key, words, o }); return 1; } } }); return { on: x.on, said: said.filter((n) => /^pick-put-off-/.test(n.key)) }; };
  const BACK = { model: OPUS, modelKept: true };
  const [lp, lr, kp, kr, hs, hn, hr] = await Promise.all([byPool({}, { account: 'pool-p9' }), byPool({}, { account: 'pool-p9', creatorMod: signedIn }), byPool(BACK, { account: 'pv-mirror' }), byPool(BACK, { account: 'pv-mirror', creatorMod: anyModel }), heard('sub-out'), heard('sub-b2'), heard('sub-out', silent)]);
  ok(lp.on === 'pool-p1', 'a picked pool whose signed-in members\' subscriptions all ended cannot start one: the run\'s pool stands, nobody pressing', lp);
  ok(/inactive subscription/.test(String(lr.on || '')), 'RED, a pool asked only for a member signed in: the start is refused, the conversation is ended for good', lr);
  ok(kp.on === 'pool-p1' && kp.model === OPUS, 'a move back whose picked provider does not serve the conversation\'s own model: the pool stands, on that model', kp);
  ok(/does not serve the model/.test(String(kr.on || '')), 'RED, a rule that asks the provider for any model: refused, the conversation is ended for good', kr);
  ok(hs.on === 'pool-p1' && hs.said.length === 1 && hs.said[0].key.endsWith(':sub-out') && hs.said[0].words.includes(RUN.name) && hs.said[0].words.includes('Old Max') && hs.said[0].o.i18n.params.account === 'Old Max' && hn.said.length === 0, 'a stand-in is SAID, once, by the conversation\'s name and the account\'s; a restart that went to the pick says nothing', { hs, hn });
  ok(hr.on === 'pool-p1' && hr.said.length === 0, 'RED, the form before: the conversation stays off the account picked for it and no one is told', hr);
  // 主开发 r15186: A MODEL PICKED SINCE THE FALLBACK BEGAN stands over the one from before it (`at` = saved as the fallback began, null = its record does not say)
  const HAI = 'claude-haiku-4-5', SINCE = 'const since = ask.modelKept === true && r && ', firstWins = ruleBy(SINCE, 'const since = false && ', 'first-model-wins'), anyRow = M.load('src/ws-create.js', anchored(WC, "require('./model-family.js').loginModel(model)", 'true', 'a pool is taken to serve any word'), 'any-word');
  const backOn = async (at, saved, creatorMod, account) => {
    const L = await life({ saved: { ...POOLED, model: SON }, creatorMod });
    L.run.session._poolFallback = { poolId: 'pool-p1', provider: 'pv-mirror', fromModel: OPUS, toModel: 'mirror-1', at: 1, by: 'pool', ...(at === null ? {} : { savedModel: at }) }; L.save({ model: saved, ...(account ? { account } : {}) });
    const x = await L.restart((P, run, cid) => { AGENTS._poolColdRestart.call(P.app, { backend: 'claude', backendSessionId: cid, serverId: run.id, cwd: CWD, name: RUN.name, mode: 'chat', ...BACK }, 'pool-p1'); });
    return `${x.account || x.none} ${flag(L.run, '--model')}`;
  };
  const [sn, sm, su, sv, sb, s1, s2] = await Promise.all([backOn(SON, HAI), backOn(SON, SON), backOn(null, HAI), backOn(SON, 'mirror-1'), backOn(SON, HAI, undefined, 'sub-b2'), backOn(SON, HAI, firstWins), backOn(SON, 'mirror-1', anyRow)]);
  ok(sn === `pool-p1 ${HAI}` && sb === `sub-b2 ${HAI}`, 'a move back, another model picked for the conversation since the fallback began: the picked one, not the one from before it — on the account picked meanwhile too', { sn, sb });
  ok(sm === `pool-p1 ${OPUS}` && su === `pool-p1 ${OPUS}`, '…nothing picked since, or a record that does not say what was saved then: the one from before the fallback', { sm, su });
  ok(sv === `pool-p1 ${OPUS}`, '…picked among the provider\'s own rows, which no login can be commanded with: the one from before the fallback', sv);
  ok(s1 === `pool-p1 ${OPUS}`, 'RED, a rule that never asks what was picked since: the older model takes the pick\'s place', s1);
  ok(s2 === 'pool-p1 mirror-1', 'RED, a create that takes any word for a login\'s: the login is started on the provider\'s own row', s2);
  ok(ef.out.effort === RUN.effort && originOf(ef) === ef.run.session._effortOrigin && originOf(ef) === 'chosen' && ef.frame.spawnOriginHint.effort !== 'chosen', 'the run\'s effort keeps the origin it had, through the page\'s own frame (its hint speaks of what the page resolved: nothing)', { was: ef.run.session._effortOrigin, now: originOf(ef), hint: ef.frame.spawnOriginHint });
  ok(er.out.effort === RUN.effort && originOf(er) === er.frame.spawnOriginHint.effort, 'RED, the test read after the hint: the same effort, said to be the agent\'s own config\'s', { now: originOf(er) });
  ok(fg.recreate && same(fg.out, wantOf()), 'a restart refused for a missing folder, then confirmed: still that restart — the run\'s permission, effort, account and name', fg);
  ok(fr.recreate && fr.out.permission === DEFAULTS.permission, 'RED, a second create that forgets the run it was asked for: the instance\'s bypassPermissions', fr);
  ok(st.ended && same(st.out, wantOf()), 'an end that names an id from before a hub restart: noted under that id too, the restart that names it carries the run\'s values', st);
  ok(sx.ended && sx.out.permission === 'default', 'RED, noted under the hub\'s own id alone: the run is not known to the restart', sx);
}

say('— ⑥ THE PURE RULE\'s rows, and the census of the doors');
{
  const RC_REL = 'src/resume-continuity.js', RC = require(path.join(REPO, RC_REL));
  const s = { backend: 'claude', claudeSessionId: 'c-1', _permissionMode: 'plan', _effort: 'low', _effortOrigin: 'conversation', _accountId: null, name: 'Session 3', _nameExplicit: false };
  const rows = (R) => { const run = R.runValuesOf(s), D = (o = {}) => ({ backend: 'claude', resumeId: 'c-1', restartOf: { run: 'w-1', states: [] }, ...o }), o = { strictest: 'default', accounts: true };
    const K = (then, now, over = {}, states = []) => R.restartCarry(D({ restartOf: { run: 'w-1', states }, savedPicks: now, permissionMode: now.permission, effort: now.effort, accountId: now.account }), { ...run, saved: { permission: '', effort: '', account: '', ...then } }, { ...o, ...over });
    return {
      'no restart ⇒ null': R.restartCarry(D({ restartOf: undefined }), run, o) === null,
      'a run on the machine\'s own login says so (silence means the instance\'s default account)': R.restartCarry(D(), run, o).data.accountId === 'subscription',
      'a harness with no accounts is told none': !('accountId' in R.restartCarry(D(), run, { strictest: '', accounts: false }).data),
      'the run\'s effort keeps the origin it had': R.restartCarry(D(), run, o).effortOrigin === 'conversation',
      'the hub\'s own «Session 3» is carried, never made a given name — also when the page hands the same word back': [undefined, 'Session 3'].every((n) => { const c = R.restartCarry(D({ sessionName: n }), run, o); return c.data.sessionName === 'Session 3' && c.nameExplicit === false; }),
      'the spawn log says the model where the pool\'s own was given back, and only there': [{ modelOf: { account: 'p-1', saved: 'm-1' } }, {}].map((x) => / model=m-1\(saved\)$/.test(R.restartLine('claude', 'c-1', R.restartCarry(D({ accountId: 'a-2', model: 'm-2', restartOf: { run: 'w-1', states: ['account'], ...x } }), run, o)))).join() === 'true,false',
      '…and a person\'s saved name beats it': R.restartCarry(D({ sessionName: 'Mine' }), run, o).from.name === 'saved',
      'a run of ANOTHER conversation or harness gives nothing (the narrower road)': [D({ resumeId: 'c-2' }), D({ backend: 'codex' })].every((d) => R.restartCarry(d, run, o).data.permissionMode === 'default'),
      'a harness that declares no strictest mode: nothing is stated': R.restartCarry(D(), null, { strictest: '', accounts: true }).data.permissionMode === undefined,
      'a run with no permission stated: none is stated again': R.restartCarry(D({ permissionMode: 'bypassPermissions' }), R.runValuesOf({ ...s, _permissionMode: null }), o).data.permissionMode === undefined,
      'a record the hub could not read is no run': R.runValuesOf({ ...s, _metaUnread: { sock: 'cw-1' } }) === null,
      'a word outside the three states states nothing': R.restartCarry(D({ restartOf: { run: 'w-1', states: ['model', 'name'] } }), run, o).data.permissionMode === 'plan',
      // r15096: `K(then, now)` = the restart of a run that began with `then` saved, `now` saved as it ends
      'a pick TAKEN AWAY since: the strictest mode, and neither the run\'s effort nor its account': ((c) => c.data.permissionMode === 'default' && !('effort' in c.data) && !('accountId' in c.data))(K({ id: 'c-1', permission: 'plan', effort: 'low', account: 'a-1' }, {})),
      'a clear inside the run made another conversation, for which nothing was saved: a pick stated now stands': K({ id: 'c-0', permission: 'acceptEdits', effort: '', account: '' }, { permission: 'acceptEdits' }).from.permission === 'picked',
      '…and with nothing saved for it, the run\'s': K({ id: 'c-0', permission: 'acceptEdits', effort: 'high', account: 'a-1' }, {}).data.permissionMode === 'plan',
      'a conversation held in one account\'s own store: the run\'s account, whatever is saved': K({ id: 'c-1' }, { account: 'a-2' }, { bound: true }).from.account === 'run' && K({ id: 'c-1' }, { account: 'a-2' }).data.accountId === 'a-2',
      'what the press chose stands over a pick changed since': ((c) => c.from.permission === 'stated' && !('permissionMode' in c.data))(K({ id: 'c-1' }, { permission: 'acceptEdits' }, {}, ['permission'])),
      'a door that says nothing saved (an older page): the run\'s own': R.restartCarry(D({ permissionMode: 'acceptEdits' }), { ...run, saved: { id: 'c-1', permission: 'plan', effort: '', account: '' } }, o).data.permissionMode === 'plan',
      'as a run begins: a new conversation and a fork have nothing saved; a held one attached to, and a door that did not say, are not known': [[{}, ''], [{ resume: true, resumeId: 'c-1', fork: true, savedPicks: { permission: 'plan' } }, ''], [{ resume: true, resumeId: 'c-1', keeperSid: 'k', savedPicks: { permission: 'plan' } }, null], [{ resume: true, resumeId: 'c-1' }, null], [{ resume: true, resumeId: 'c-1', savedPicks: { permission: ' plan ', effort: 7 } }, 'plan']].every(([d, want]) => { const x = R.savedAtStart(d); return want === null ? x === null : !!x && x.permission === want && x.effort === '' && x.account === ''; }),
      // r15131
      'what was saved then not known: the run\'s own permission, the saved effort and account': ((c) => c.from.permission === 'run' && c.data.permissionMode === 'plan' && c.from.effort === 'picked' && c.data.accountId === 'a-2')(R.restartCarry(D({ savedPicks: { permission: 'bypassPermissions', effort: 'high', account: 'a-2' }, permissionMode: 'bypassPermissions', effort: 'high', accountId: 'a-2' }), run, o)),
      'an effort whose origin its record does not say is the conversation\'s own; none laid, none said': [{ _effortOrigin: null }, { _effort: null }].map((x) => String(R.restartCarry(D(), R.runValuesOf({ ...s, ...x }), o).effortOrigin)).join() === 'conversation,null',
      'a picked account is asked whether it can start only where nobody pressed; it gives way only when it cannot': [[{ alone: true }, false], [{ alone: true }, true], [{}, false]].map(([ask, can]) => { const asked = [], c = R.restartCarry(D({ restartOf: { run: 'w-1', states: [], ...ask }, savedPicks: { account: 'a-2' }, accountId: 'a-2' }), { ...run, saved: { id: 'c-1', permission: '', effort: '', account: '' } }, { ...o, canStart: (x) => { asked.push(x); return can; } }); return `${c.from.account} ${c.data.accountId} [${asked}]`; }).join(' | ') === 'stands-in subscription [a-2] | picked a-2 [a-2] | picked a-2 []',
      'a pool\'s model stays where the create lands on that pool, the run known or not': [run, null].every((r) => !('model' in R.restartCarry(D({ accountId: 'p-1', model: 'm-2', restartOf: { run: 'w-1', states: r ? ['account'] : [], modelOf: { account: 'p-1', saved: 'm-1' } } }), r, o).data)),
      // r15186
      'a login can be commanded with Claude Code\'s own words alone, never a provider\'s row': ((f) => ['claude-opus-4-1', 'claude-sonnet-4-5[1m]', 'sonnet', 'opus[1m]'].every(f) && !['anthropic/claude-opus-4', 'claude-opus-4@20250514', 'us.anthropic.claude-opus-4-v1:0', 'mirror-1', 'gpt-5', '', null].some(f))(require(path.join(REPO, 'src/model-family.js')).loginModel),
      // r15159, its own readers: a run not known, nobody pressing
      'a run not known, nobody pressing: the account saved with the conversation, over the pool the door names; one that cannot start: the pool, and the pick noted as not applied': [true, false].map((can) => { const c = R.restartCarry(D({ accountId: 'p-1', restartOf: { run: 'w-1', states: [], alone: true }, savedPicks: { permission: 'plan', account: 'a-2' } }), null, { ...o, canStart: () => can }); return `${c.from.account} ${c.data.accountId} ${c.data.savedPicks ? `[${c.data.savedPicks.permission},${c.data.savedPicks.account}]` : '-'} ${c.putOff || '-'}`; }).join(' | ') === 'saved a-2 - - | stands-in undefined [plan,] a-2',
      '…a restart the person pressed, or a conversation held in one account\'s own store: the account its door names': [[{}, {}], [{ alone: true }, { bound: true }]].every(([ask, more]) => { const c = R.restartCarry(D({ accountId: 'p-1', restartOf: { run: 'w-1', states: [], ...ask }, savedPicks: { account: 'a-2' } }), null, { ...o, ...more, canStart: () => true }); return !('accountId' in c.data) && c.from.account === 'saved'; }),
      'the picked account is asked for the model that start is held to: a locked one, a move back\'s own; never the pool\'s, never one that gives way': [{ modelLock: true }, { restartOf: { modelKept: true } }, { restartOf: { modelOf: { account: 'p-1', saved: 'm-1' } } }, { modelLock: true, restartOf: { modelOf: { account: 'p-1', saved: 'm-1' } } }, {}].map((x) => { const got = []; R.restartCarry(D({ accountId: 'p-1', model: 'm-2', ...x, restartOf: { run: 'w-1', states: [], alone: true, ...(x.restartOf || {}) }, savedPicks: { account: 'a-2' } }), { ...run, saved: { id: 'c-1', permission: '', effort: '', account: '' } }, { ...o, canStart: (a, m) => { got.push(m); return true; } }); return got.join() || '∅'; }).join() === 'm-2,m-2,∅,m-1,∅',
    }; };
  const good = rows(RC);
  for (const [name, yes] of Object.entries(good)) ok(yes === true, name);
  const LAW = '  const r = run && run.backend === (data.backend || \'claude\') && run.ids.includes(data.resumeId) ? run : null;';
  const any = rows(M.load(RC_REL, anchored(read(RC_REL), LAW, '  const r = run || null;', 'any run is taken'), 'any-run'));
  ok(any['a run of ANOTHER conversation or harness gives nothing (the narrower road)'] === false, 'RED, a rule that takes any run named: another conversation\'s «plan» is laid over this one');
  const STATED = "  else if (r && !moved('permission')) { out.permissionMode = r.permission || undefined; from.permission = 'run'; }";
  const fills = rows(M.load(RC_REL, anchored(read(RC_REL), STATED, "  else if (r && !moved('permission')) { out.permissionMode = r.permission || strictest || undefined; from.permission = 'run'; }", 'none stated is filled'), 'fills'));
  ok(fills['a run with no permission stated: none is stated again'] === false, 'RED, a rule that fills a mode where the run stated none');
  const H = require(path.join(REPO, 'src/harnesses/index.js'));
  const strict = H.ids().map((id) => [id, H.get(id).spawn && H.get(id).spawn.strictestPermission]).filter(([, v]) => v).map((x) => x.join(' ')).sort();   // every registered harness, none listed here
  ok(same(strict, ['claude default', 'codex default']), 'the harnesses\' declared strictest mode that still runs: two declare one, the others none', strict);

  // THE CENSUS: every place of src/lib that ends a run. A door that starts the conversation again NAMES the run it ended
  // (excludeWebuiId, which the resume hands on as restartOf); a new one is a row here
  const KILLS = [['chat-view.js', '_afterLiveCli(then) {', 'again'], ['chat-view.js', '_restartWithPermission(mode) {', 'again'], ['manage-agents.js', '_poolColdRestart(sess, poolId) {', 'again'], ['session-lifecycle.js', 'restartConversationInPlace(sessLike = {}) {', 'again'],
    ['session-lifecycle.js', 'showBillingSwitcher(winId, anchor) {', 'again'], ['session-lifecycle.js', 'terminate', 'ends', 2], ['chat-view.js', 'the cancelled resume', 'ends'], ['setup-flows.js', 'a setup terminal', 'ends', 2], ['sidebar-workbench.js', 'terminate and archive', 'ends']];
  const files = [...new Set(KILLS.map(([f]) => f))], text = Object.fromEntries(files.map((f) => [f, read('src/lib/' + f)]));
  const calls = (t) => (t.match(/\.killSession(?:\?\.)?\(/g) || []).length;
  const elsewhere = fs.readdirSync(path.join(REPO, 'src/lib')).filter((f) => f.endsWith('.js') && !files.includes(f) && calls(read('src/lib/' + f)) > 0);
  const counted = files.map((f) => [f, calls(text[f]), KILLS.filter(([g]) => g === f).reduce((n, r) => n + (r[3] || 1), 0)]);
  ok(elsewhere.length === 0 && counted.every(([, n, m]) => n === m), 'every place of the page that ends a run is a row of this census', { elsewhere, counted });
  const start = (f, head) => (head === '_afterLiveCli(then) {' ? methodText(text[f], '_resendWaiting(at) {') : methodText(text[f], head));
  const named = (t) => /\.resumeSession\([\s\S]*?excludeWebuiId\b/.test(t);
  const missing = KILLS.filter(([f, h, kind]) => kind === 'again' && !named(start(f, h))).map((r) => r.slice(0, 2));
  ok(missing.length === 0, 'each door that starts the conversation again names the run it ended', missing);
  ok(!named(methodText(text['manage-agents.js'], '_poolColdRestart(sess, poolId) {').replace('excludeWebuiId: sess.serverId, ', '')), 'RED, the pool\'s restart without the run\'s name: the census finds it');
}
report();
