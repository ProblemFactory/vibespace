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
//   ⑤ the PURE rule's rows (src/resume-continuity.js) and the census of the doors that end a run to start it again
//   RED beside each: the page's frame naming no run (the release), the end not noted, the hub's reopen naming no run, the create not
//   laying the run over, the instance default filled as «saved», codex's confirmation not adopted.
// Run: node scripts/test-restart-carry.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { REPO, J, loadLifecycle } from './layout-dup-world.mjs';
import { runWorld, quiet, until } from './live-run-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const say = console.log.bind(console), cry = console.error.bind(console);   // the suite's own lines; the hub's journal and the page's words are kept out of them (doors run side by side)
const { ok, report } = checker({ log: say, err: cry });
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
process.env.HOME = scratchHome('rcarry-home');   // the person's own ~/.claude and ~/.codex are never read
delete process.env.CODEX_HOME; delete process.env.CLAUDE_CONFIG_DIR;
const M = mutantCopies('restart-carry', REPO);
const { BUF, CWD, ACCOUNTS, POOL, DEFAULTS, creator, startOf, wsDoor, page: pageIn } = runWorld('rcarry');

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
  'the pool\'s restart on a page': { press: (P, run, cid) => { P.app._poolColdRestart({ backend: 'claude', backendSessionId: cid, serverId: run.id, cwd: CWD, name: RUN.name, mode: 'chat' }, 'pool-p1'); }, want: { account: 'pool-p1' } },
  'the pool\'s move at a limit': { press: async (P, run, cid, door) => { await quiet(() => door.send({ type: 'kill', sessionId: run.id })); P.app._poolBoundRestart({ backend: 'claude', backendSessionId: cid, webuiId: run.id, restartOn: 'sub-b2' }); }, want: { account: 'sub-b2' } },   // the hub ended it (the move), the page starts it again
  'the sign-in card\'s re-send': { press: (P, run, cid) => { viewOn(P, run, cid, { _signinLive: true, _waitingText: 'hello' })._resendWaiting(null); } },
  'a permission restart (its own mode stands)': { press: (P, run, cid) => { viewOn(P, run, cid)._restartWithPermission('acceptEdits'); }, want: { permission: 'acceptEdits' }, red: { permission: 'acceptEdits' } },
};
async function pressed(install, name, { creatorMod, door: doorMod, first = {}, cfg = {} } = {}) {
  const active = new Map(), H = creator(active, creatorMod), door = wsDoor(active, doorMod), cid = CID();
  const run = await H.create(frameOf(cid, first));
  if (!run.session) return { run, out: { none: 'the first run: ' + startOf(run).none } };
  const P = page(install, door, [{ status: 'live', webuiId: run.id, sessionId: cid, backendSessionId: cid, backend: 'claude', cwd: CWD, name: run.session.name, webuiMode: 'chat' }], cfg);
  await DOORS[name].press(P, run, cid, door);
  await until(() => P.creates.length > 0 && !active.has(run.id));
  const frame = P.creates[0] || null;
  const again = frame ? await H.create(frame) : null;
  return { run, frame, again, kills: P.kills, stillLive: active.has(run.id), out: startOf(again) };
}
const wantOf = (o = {}) => ({ permission: RUN.permission, effort: RUN.effort, account: RUN.account, name: RUN.name, given: true, ...o });
const same = (a, b) => J(a) === J(b);

say('— ① THE PAGE\'S DOORS: a run on «plan» under an instance default of bypassPermissions comes back on «plan»');
const install = await loadLifecycle();
const NAMED = '      restartOf: excludeWebuiId ? { run: excludeWebuiId, states: ';
const unnamed = await loadLifecycle(anchored(SL, NAMED, '      restartOf: false && excludeWebuiId ? { run: excludeWebuiId, states: ', 'the release: the frame names no run'));
ok(!!switchTail, 'setup: the billing switch\'s own tail is found in src/lib/session-lifecycle.js (it is run as written)');
{
  const names = Object.keys(DOORS);
  const got = await Promise.all(names.map((n) => pressed(install, n))), red = await Promise.all(names.map((n) => pressed(unnamed, n)));
  names.forEach((n, k) => {
    const g = got[k], r = red[k], want = wantOf(DOORS[n].want);
    ok(!g.stillLive && same(startOf(g.run), wantOf()) && same(g.out, want), `${n}: the ended run's permission, effort, account and name${DOORS[n].want ? ' (what the press chose stands)' : ''}`, { got: g.out, want, first: startOf(g.run), frame: g.frame });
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
  const hubRestart = async (ENG, WSH) => {
    const w = E.cold(ENG), sid = 'sess-carry-1', s = E.conv(w, sid), cid = CID();
    Object.assign(s, { claudeSessionId: cid, _permissionMode: RUN.permission, _effort: RUN.effort, _effortOrigin: 'chosen', name: RUN.name, _nameExplicit: true });
    ACCOUNTS[w.P] = POOL(w.P);
    const H = creator(w.sessions); let sp = null;
    const road = IR.create({ activeSessions: w.sessions, discover: async () => ({ cwd: CWD, name: 'listed name' }), readUserState: () => ({}), defaultsFor: () => ({ permission: DEFAULTS.permission, extraArgs: '' }), log() { },
      getOpenConversation: () => async (spec, by, o) => { sp = await H.handle(o.ws, spec, o.attachedSessions); } });
    let done = null;
    const door = wsDoor(w.sessions, WSH);   // its end is the hub's one end body (a Terminate's), the real one: that body notes the run
    E.holder.road.end = async (t) => { door.send({ type: 'kill', sessionId: t.sessionId, backendSessionId: t.backendSessionId }); return { ok: true }; };
    E.holder.road.reopen = async (item, o) => { done = await road.reopen(item, o); return done; };
    await quiet(async () => { w.eng.sendColdRestart(w.P, [{ serverId: sid, backend: 'claude', backendSessionId: cid, cwd: CWD, name: RUN.name, host: null }]); await until(() => done !== null, 5000); });
    const n = done && done.sessionId ? w.sessions.get(done.sessionId) : null;
    return { done, pool: w.P, out: startOf({ session: n, sp, errs: [String((done && done.why) || 'no answer')] }) };
  };
  const g = await hubRestart(E.engMod);
  ok(same(g.out, wantOf({ account: g.pool })), 'the hub\'s restart: the run\'s permission, effort, pool and name', g);
  const REOPEN = "road.reopen({ sessionKey: key, cwd: t.cwd || '', restartOf: t.serverId, ";
  const r = await hubRestart(M.load(E.ENG_REL, anchored(E.engText, REOPEN, "road.reopen({ sessionKey: key, cwd: t.cwd || '', ", 'the release: the reopen names no run'), 'hub-unnamed'));
  ok(r.out.permission === DEFAULTS.permission && r.out.account !== r.pool, 'RED, the release\'s reopen (it names no run): the conversation comes back on the instance\'s bypassPermissions, on the default account', r);
  const NOTED = '      ConversationOps.noteRun(activeSessions, data.sessionId, session);';
  const r2 = await hubRestart(E.engMod, M.load('src/ws-handler.js', anchored(read('src/ws-handler.js'), NOTED, '      void 0;', 'the end the hub asks notes nothing'), 'hub-no-note'));
  ok(r2.out.permission === 'default', 'RED, a restart that reads nothing off the run before its end: «plan» is lost', r2);
}

say('— ③ NOT KNOWN takes the narrower road; NONE STATED stays none');
{
  const frame = async (inst, cfg = {}) => { const active = new Map(), P = page(inst, wsDoor(active), [], cfg), cid = CID(); P.app._respawnAfterExit({ backend: 'claude', backendSessionId: cid, serverId: 'sess-never-noted', cwd: CWD, name: 'Chat', mode: 'chat' }); return startOf(P.creates[0] ? await creator(active).create(P.creates[0]) : null); };
  const none = await frame(install), saved = await frame(install, { permission: 'acceptEdits' });
  ok(none.permission === 'default' && none.effort === null, 'a run the hub does not know (it restarted in between), nothing saved: «default», the strictest mode that still runs; no effort of the instance', none);
  ok(saved.permission === 'acceptEdits', '…with a saved pick: the person\'s saved one', saved);
  const FILL = '    const sessionPermission = permission !== undefined || restartOf ? permission : defaults.permission;';
  const filled = await loadLifecycle(anchored(SL, FILL, '    const sessionPermission = permission !== undefined ? permission : defaults.permission;', 'the page fills the instance default'));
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
  const ADOPT = "session._pendingModeReqs?.get('untracked')?.mode === payload.permissionMode) {";
  const r = await codex(M.load(EV_REL, anchored(read(EV_REL), ADOPT, "session._pendingModeReqs?.get('untracked')?.mode === payload.permissionMode && false) {", 'the confirmation is not read'), 'no-adopt'));
  ok(r.confirmed === 'yolo' && !!r.out && r.out.permission === 'yolo', 'RED, the release (the confirmation is not read): the restart is on the START\'s «yolo», wider than the person set', r);
}

say('— ⑤ THE PURE RULE\'s rows, and the census of the doors');
{
  const RC_REL = 'src/resume-continuity.js', RC = require(path.join(REPO, RC_REL));
  const s = { backend: 'claude', claudeSessionId: 'c-1', _permissionMode: 'plan', _effort: 'low', _effortOrigin: 'conversation', _accountId: null, name: 'Session 3', _nameExplicit: false };
  const rows = (R) => { const run = R.runValuesOf(s), D = (o = {}) => ({ backend: 'claude', resumeId: 'c-1', restartOf: { run: 'w-1', states: [] }, ...o }), o = { strictest: 'default', accounts: true };
    return {
      'no restart ⇒ null': R.restartCarry(D({ restartOf: undefined }), run, o) === null,
      'a run on the machine\'s own login says so (silence means the instance\'s default account)': R.restartCarry(D(), run, o).data.accountId === 'subscription',
      'a harness with no accounts is told none': !('accountId' in R.restartCarry(D(), run, { strictest: '', accounts: false }).data),
      'the run\'s effort keeps the origin it had': R.restartCarry(D(), run, o).effortOrigin === 'conversation',
      'the hub\'s own «Session 3» is carried, never made a given name — also when the page hands the same word back': [undefined, 'Session 3'].every((n) => { const c = R.restartCarry(D({ sessionName: n }), run, o); return c.data.sessionName === 'Session 3' && c.nameExplicit === false; }),
      '…and a person\'s saved name beats it': R.restartCarry(D({ sessionName: 'Mine' }), run, o).from.name === 'saved',
      'a run of ANOTHER conversation or harness gives nothing (the narrower road)': [D({ resumeId: 'c-2' }), D({ backend: 'codex' })].every((d) => R.restartCarry(d, run, o).data.permissionMode === 'default'),
      'a harness that declares no strictest mode: nothing is stated': R.restartCarry(D(), null, { strictest: '', accounts: true }).data.permissionMode === undefined,
      'a run with no permission stated: none is stated again': R.restartCarry(D({ permissionMode: 'bypassPermissions' }), R.runValuesOf({ ...s, _permissionMode: null }), o).data.permissionMode === undefined,
      'a record the hub could not read is no run': R.runValuesOf({ ...s, _metaUnread: { sock: 'cw-1' } }) === null,
      'a word outside the three states states nothing': R.restartCarry(D({ restartOf: { run: 'w-1', states: ['model', 'name'] } }), run, o).data.permissionMode === 'plan',
    }; };
  const good = rows(RC);
  for (const [name, yes] of Object.entries(good)) ok(yes === true, name);
  const LAW = '  const r = run && run.backend === (data.backend || \'claude\') && run.ids.includes(data.resumeId) ? run : null;';
  const any = rows(M.load(RC_REL, anchored(read(RC_REL), LAW, '  const r = run || null;', 'any run is taken'), 'any-run'));
  ok(any['a run of ANOTHER conversation or harness gives nothing (the narrower road)'] === false, 'RED, a rule that takes any run named: another conversation\'s «plan» is laid over this one');
  const STATED = "  else if (r) { out.permissionMode = r.permission || undefined; from.permission = 'run'; }";
  const fills = rows(M.load(RC_REL, anchored(read(RC_REL), STATED, "  else if (r) { out.permissionMode = r.permission || strictest || undefined; from.permission = 'run'; }", 'none stated is filled'), 'fills'));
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
