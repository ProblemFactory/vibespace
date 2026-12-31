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
//   ③½ a tool that the run refused though its conversation may use it (src/older-in-place.js): refused again, never saved with the conversation
//   ④ codex: the mode a person set on a running conversation is what the restart carries (its wrapper's confirmation adopted)
//   ⑤ A SAVED PICK THAT CHANGED SINCE THE RUN BEGAN STANDS is its own suite, test-restart-carry-picks; ⑦ THE NEWEST ACT WINS is test-restart-carry-newest
//      (主开发 r14146 / r15318: a fast row stays under its ten seconds; all three over scripts/restart-carry-world.mjs, moved word for word)
//   ⑥ the PURE rule's rows (src/resume-continuity.js) and the census of the doors that end a run to start it again
//   RED beside each: the page's frame naming no run (the release), the end not noted, the hub's reopen naming no run, the create not
//   laying the run over, the instance default filled as «saved», codex's confirmation not adopted, the rule without the compare (83ddc1287).
// Run: node scripts/test-restart-carry.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { say, cry, REPO, J, quiet, until, noProcessPid, read, M, BUF, CWD, ACCOUNTS, POOL, DEFAULTS, creator, flag, startOf, wsDoor, SL, methodText, page, switchTail, CID, RUN, frameOf, DOORS, pressed, wantOf, same, ruleBy, createBy, OPUS, SON, load, install } from './restart-carry-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { ok, report } = checker({ log: say, err: cry });
const tip = createBy('  const moved = () => false;', 'no-compare');
const stays = ruleBy("  if (pools && pools.account !== lands) {", '  if (false) {', 'model-stays');   // daa03e563: the pool's model wherever it lands

say('— ① THE PAGE\'S DOORS: a run on «plan» under an instance default of bypassPermissions comes back on «plan»');
const NAMED = '      restartOf: restartAs || (excludeWebuiId ? { run: excludeWebuiId, states: ';
const unnamed = await load(anchored(SL, NAMED, '      restartOf: restartAs || (false && excludeWebuiId ? { run: excludeWebuiId, states: ', 'the release: the frame names no run'));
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
  const r = await respawn(M.load(SS_REL, anchored(src, LINE, '    void 0;', 'an exit that notes nothing'), 'exit-no-note'));
  ok(!!r.gone && !!r.out && r.out.permission === 'default', 'RED, a teardown that notes nothing: the run\'s «plan» is lost', r);
}
{
  // THE HUB REFUSES THE RESTART, for an open terminal runs that conversation by now (row B-0848): the person agrees to end that one, and the restart goes on as the same restart
  const refused = async (inst, cfg = {}, press = (P, run) => P.app.restartConversationInPlace({ webuiId: run.id }), meanwhile = () => { }) => {   // `cfg` = what is saved with that conversation, as it was when this run began · `meanwhile` = what happens while the question stands
    const active = new Map(), H = creator(active), door = wsDoor(active), cid = CID(), run = await H.create(frameOf(cid, cfg.permission ? { savedPicks: { ...cfg, account: '' } } : {})), asks = [], answers = []; if (!run.session) return { none: startOf(run).none };
    const P = page(inst, door, [{ status: 'live', webuiId: run.id, sessionId: cid, backendSessionId: cid, backend: 'claude', cwd: CWD, name: run.session.name, webuiMode: 'chat' }], cfg); let threw = null;
    P.app.askOpenInstead = (x) => { asks.push(x); }; P.app.ws.request = (m, cb) => { if (m && m.type === 'create') { P.creates.push(JSON.parse(J(m))); answers.push(cb); } return () => { }; };
    await press(P, run, cid, door); await until(() => P.creates.length > 0 && !active.has(run.id)); P.app.sidebar._allSessions.length = 0;   // (its run has ended)
    const first = P.creates[0] || {}; try { answers[0]({ type: 'error', reqId: first.reqId, code: 'resume-in-terminal', message: 'it runs there', inId: 'sess-77', i18n: { key: 'x', params: { window: 'Pier window' } } }); } catch (e) { threw = String(e && e.message); }
    meanwhile(P); if (asks[0]) asks[0].go({ openAt: null, standingAsked: true }); await until(() => P.creates.length > 1, 2000);
    const then = P.creates[1] || null; return { modes: [first.permissionMode, then && then.permissionMode], owes: (first.restartOf || {}).goOn || null, asked: asks.map((x) => [x.terminal, x.window]), threw, names: [first.restartOf && first.restartOf.run === run.id, !!then && same(then.restartOf, first.restartOf)], out: startOf(then ? await H.create(then) : null) };
  };
  const g = await refused(install), r = await refused(await load(anchored(SL, "...(restartOf ? { excludeWebuiId: restartOf.run, restartAs: restartOf, landed: (restartOf.states || []).includes('account') } : {}),", '', 'the ordinary resume'))), MADE = await load(anchored(SL, 'restartAs: restartOf, ', '', 'a restart made anew'));
  ok(same(g.asked, [['sess-77', 'Pier window']]) && same(g.names, [true, true]) && same(g.out, wantOf()), 'a restart that an open terminal holds up, and the person agrees to end that one: the same restart, with its run\'s permission, effort, account and name', g);
  ok(same(r.names, [true, false]) && !!r.out && r.out.permission !== RUN.permission, 'RED, gone on as an ordinary resume: the run\'s «plan» is lost', r);
  const WIDER = { permission: 'acceptEdits', effort: 'high' }, sv = await refused(install, WIDER), svR = await refused(MADE, WIDER);
  ok(same(sv.names, [true, true]) && same(sv.out, wantOf()) && same(svR.names, [true, false]) && !!svR.out && svR.out.effort === 'high' && RUN.effort !== 'high', '…with a wider mode saved with that conversation: it goes on with what its press stated and no more, so the run\'s own still stand (RED, the page\'s filled-in values go along as if they had been pressed: the saved effort takes the place of the run\'s own; the mode is handed on by no start that did not state one, row B-4e07)', { sv, red: svR });
  // …a Resume that such a terminal holds up, and a stricter mode picked for that conversation while the question stands: it goes by what is saved at the answer (row B-4e07)
  const BACK = async (P, run, cid, door) => { await quiet(() => door.send({ type: 'kill', sessionId: run.id })); P.app.sidebar._allSessions.length = 0; P.app.resumeSession(cid, CWD, 'Back', { mode: 'chat', backend: 'claude', backendSessionId: cid }); }, waits = async (inst) => { const cfg = { ...WIDER }; return (await refused(inst, cfg, BACK, () => { cfg.permission = 'default'; })).modes; };
  const wt = await waits(install), wtr = await waits(await load(anchored(SL, "permission: (restartOf?.states || []).includes('permission') ? permission : undefined,", 'permission,', 'the mode of the first press goes along')));
  ok(same(wt, ['acceptEdits', 'default']) && same(wtr, ['acceptEdits', 'acceptEdits']), 'a Resume that an open terminal holds up, and «Default» picked for that conversation while the page asks: it starts in the mode that is saved then (RED, the mode of the first press goes along: it starts in the wider one)', { wt, wtr });
  const MOVE = async (P, run, cid, door) => { await quiet(() => door.send({ type: 'kill', sessionId: run.id })); P.app._poolBoundRestart({ backend: 'claude', backendSessionId: cid, webuiId: run.id, restartOn: 'sub-b2', goesOn: 'key-1' }); }, mv = await refused(install, {}, MOVE), mvR = await refused(MADE, {}, MOVE);
  ok(same([mv.owes, mv.names, mv.out], ['key-1', [true, true], wantOf({ account: 'sub-b2' })]) && same([mvR.owes, mvR.names], ['key-1', [true, false]]), '…and a move that has ended the run and owes that conversation its one continue: the restart that is asked again still names it (RED, made anew by the page: the key is gone, and nothing goes on)', { mv, red: mvR });
  // …A NEW START WHOSE OWN TYPED ARGUMENTS BRING A CONVERSATION BACK, while a person's narrower word is still owed to one: refused by the hub's door, and started once none is
  const WC_REL = 'src/ws-create.js', STAND = require(path.join(REPO, 'src/server/window-standing.js')), was = STAND.current(), owed = require(path.join(REPO, 'src/window-standing.js')).leftOutRefusal({ id: CID(), why: 'list' });
  const asked = [], typed = async (args, held, mod) => { STAND.install({ ...was, typedHeld: async (list, cwd) => { asked.push([list.join(' '), cwd === CWD]); return held; } }); try { const run = await creator(new Map(), mod).create(frameOf(CID(), { resume: undefined, resumeId: undefined, sessionName: 'Typed', extraArgs: args })); return startOf(run).none || 'started'; } finally { STAND.install(was); } };
  const ways = [await typed('--resume one', owed), await typed('--continue', owed), await typed('--model opus', owed), await typed('--resume one', null)], deaf = await typed('--resume one', owed, M.load(WC_REL, anchored(read(WC_REL), '? await STANDING.current().typedHeld(extraArgs, cwd, data.hostId || null, { backend }) : null', '? null : null', 'the arguments unread'), 'typed-unread'));
  ok(same(ways, [owed.message, owed.message, 'started', 'started']) && deaf === 'started' && same(asked, [['--resume one', true], ['--continue', true], ['--resume one', true]]), 'a start whose typed arguments bring a conversation back waits while one is owed what a person left the one before it out of; other arguments, or nothing owed: it starts; asked with those arguments and the folder of that start (RED, the arguments are not read)', { ways, deaf, asked });
  // …AND A RESTART OF A TERMINAL THAT IS NOBODY hands on what ran there: is any of it left out of something, the new window is nobody from its first moment, in its record too; and the pool member a person pinned that one to is this one's
  const PURE = require(path.join(REPO, 'src/window-standing.js')), CO = require(path.join(REPO, 'src/server/conversation-ops.js')), OF = 'sess-8-1', PINNED = { memberId: 'sub-a1', at: 5 };
  const heir = async (out, mod) => {
    const active = new Map(), saved = [], told = [], rung = [], [K, N, S] = [CID(), CID(), CID()];
    CO.noteRun(active, OF, { backend: 'claude', mode: 'terminal', host: null, name: 'Harbour', claudeSessionId: null, backendSessionId: null, _accountId: 'pool-p1', _poolPin: PINNED, _startAs: { permissionMode: 'plan', accountId: 'pool-p1' }, _letGoThreads: [K], _nobody: PURE.nobodyKept({ was: K, named: N, left: true, since: 1 }) });
    STAND.install({ ...was, begins: (ran) => { told.push(ran); return out ? PURE.nobodyYet(ran, 5) : null; }, rings: (id, s) => { rung.push(active.get(id) === s); } });
    try {
      const run = await creator(active, mod, { writeSessionMeta: (sock, m) => { saved.push(JSON.parse(J(m))); return Promise.resolve(true); } }).create(frameOf(CID(), { resume: undefined, resumeId: undefined, mode: 'terminal', startsOver: OF, ranBefore: [S] })), s = run.session, m = saved[saved.length - 1] || {}, list = [S, N, K, `webui:${OF}`];
      return s ? { ran: same(told, [list]), nobody: s._nobody && [s._nobody.first, same(s._nobody.ran, list)], kept: !!m.nobody && same(m.nobody, s._nobody), rung, pin: [(s._poolPin || {}).memberId, s._picks.poolPin || null, same(m.picks, s._picks)] } : { none: startOf(run).none };
    } finally { STAND.install(was); }
  };
  const PIN_AT = [PINNED.memberId, { ...PINNED, by: 'user', poolId: 'pool-p1' }, true], h1 = await heir(true), h2 = await heir(false), hr = await heir(true, M.load(WC_REL, anchored(read(WC_REL), 'session._nobody = anew ? STANDING.current().begins(over.ran) : null;', 'session._nobody = null;', 'a window like any new one'), 'restart-as-new'));
  ok(same([h1.ran, h1.nobody, h1.kept, h1.rung], [true, [true, true], true, [true]]) && same([h2.ran, h2.nobody, h2.kept], [true, null, false]) && hr.nobody === null, 'what this hub and the page know that ran in that terminal, and its own name, are asked about; one of them left out of something: nobody from its start on, in its record as well, and its program is asked; none: as any new one (RED, nobody is asked)', { h1, h2, red: hr });
  ok(same(h1.pin.map((x) => (x && x.memberId ? { memberId: x.memberId, at: x.at, by: 'user', poolId: x.poolId } : x)), PIN_AT) && same(h1.pin, h2.pin), 'the pool member a person pinned that terminal to goes along, and is saved with its first conversation', h1.pin);
}

say('— ② THE HUB\'S OWN RESTART of a pool\'s conversation no page can restart');
{
  const SKIP = '--dangerously-skip-permissions';
  const E = await import('./pool-never-bill-world.mjs');
  const IR_REL = 'src/server/inbox-reopen.js', IR = require(path.join(REPO, IR_REL)), GUARD = require(path.join(REPO, 'src/server/spend-guard.js'));
  const hubRestart = async (ENG, WSH, { cfg = {}, then = null, creatorMod, row = {}, fallback = null, byKey = null, args = '', called = null } = {}) => {   // `called` = what the road answers to «is it still called so» (row B-0b2c); `byKey` = did a key start the run, `args` = the instance's extra arguments (r16359); `fallback` = its record of the move onto the fallback (r15186); `row` = what the engine's own row adds (r15131); r15096: `cfg` = what is saved with the conversation as the hub restarts it, `then` = as its run began
    const w = E.cold(ENG), sid = 'sess-carry-1', s = E.conv(w, sid), cid = CID();
    Object.assign(s, { claudeSessionId: cid, _permissionMode: RUN.permission, _effort: RUN.effort, _effortOrigin: 'chosen', name: RUN.name, _nameExplicit: true, _startedByKey: byKey, _savedAtStart: then && { id: cid, ...then }, ...(fallback ? { _poolFallback: fallback } : {}) });
    ACCOUNTS[w.P] = POOL(w.P);
    const H = creator(w.sessions, creatorMod); let sp = null;
    const road = IR.create({ activeSessions: w.sessions, discover: async () => ({ cwd: CWD, name: 'listed name' }), readUserState: () => ({ sessionConfigs: { ['claude:' + cid]: cfg } }), defaultsFor: () => ({ permission: DEFAULTS.permission, extraArgs: args }), log() { },
      getOpenConversation: () => async (spec, by, o) => { sp = await H.handle(o.ws, spec, o.attachedSessions); } });
    let done = null;
    const door = wsDoor(w.sessions, WSH);   // its end is the hub's one end body (a Terminate's), the real one: that body notes the run
    E.holder.road.end = async (t) => { door.send({ type: 'kill', sessionId: t.sessionId, backendSessionId: t.backendSessionId }); return { ok: true }; };
    E.holder.road.reopen = async (item, o) => { done = await road.reopen(item, o); return done; };
    let over = null; if (called) { const r = E.holder.road, take = r.line.submit; r.wentOn = called(); r.line = { ...r.line, submit: (x) => { const q = take(x); q.result.then((v) => { over = v; }); return q; } }; }   // (`over`: how its place in the line ended)
    await GUARD.whenLedgerHasRoom();   // (its spend ledger's first write is on disk: until then a restart nobody typed is held)
    await quiet(async () => { w.eng.sendColdRestart(w.P, [{ serverId: sid, backend: 'claude', backendSessionId: cid, cwd: CWD, name: RUN.name, host: null, ...row }]); await until(() => (called ? over : done) !== null, 5000); });
    const n = done && done.sessionId ? w.sessions.get(done.sessionId) : null;
    if (n) await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));   // the pool's next pass: it says the line it owes the resumed conversation
    return { over, starts: !!sp, count: called ? E.countOf(w, sid) : null, done, pool: w.P, skips: !!sp && sp.args.includes(SKIP), byKey: n ? n._startedByKey : undefined, model: flag({ sp }, '--model'), said: w.notices.filter((x) => /^pool-restart-.*-restarted-/.test(x.key)).length, out: startOf({ session: n, sp, errs: [String((done && done.why) || 'no answer')] }) };
  };
  const g = await hubRestart(E.engMod);
  ok(same(g.out, wantOf({ account: g.pool })), 'the hub\'s restart: the run\'s permission, effort, pool and name', g);
  const REOPEN = "road.reopen({ sessionKey: key, cwd: t.cwd || '', restartOf: t.serverId, ";
  const r = await hubRestart(M.load(E.ENG_REL, anchored(E.engText, REOPEN, "road.reopen({ sessionKey: key, cwd: t.cwd || '', ", 'the release: the reopen names no run'), 'hub-unnamed'));
  ok(r.out.permission === DEFAULTS.permission && r.out.account !== r.pool, 'RED, the release\'s reopen (it names no run): the conversation comes back on the instance\'s bypassPermissions, on the default account', r);
  const NOTED = '      ConversationOps.noteRun(activeSessions, data.sessionId, session);';
  const r2 = await hubRestart(E.engMod, M.load('src/ws-handler.js', anchored(read('src/ws-handler.js'), NOTED, '      void 0;', 'the end the hub asks notes nothing'), 'hub-no-note'));
  ok(r2.out.permission === 'default', 'RED, a restart that reads nothing off the run before its end: «plan» is lost', r2);
  // 主开发 r16359: a key that moves the conversation it opened onto another provider's member brings this restart about: none of the instance's extra arguments go over its run
  const kk = await hubRestart(E.engMod, undefined, { byKey: true, args: SKIP }), kp = await hubRestart(E.engMod, undefined, { byKey: false, args: SKIP }), kr = await hubRestart(E.engMod, undefined, { byKey: true, args: SKIP, creatorMod: ruleBy('  if (data.extraArgs && byKey !== false) {', '  if (false) {', 'args-stay') });
  ok(same(kk.out, wantOf({ account: kk.pool })) && !kk.skips && kk.byKey === true && kp.skips && kp.byKey === false, 'the hub\'s restart of a run a key started: without the instance\'s extra arguments, and the new run is a key\'s too; a person\'s run keeps them', { kk, kp });
  ok(kr.skips, 'RED, a rule that leaves them: what a key opened comes back in «skip every question»', kr);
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
  // row B-0b2c: a person may resume it in the seconds of that restart, and it goes on under another id. The road asks the wakes' own question (src/server/delivery-wake.js wentOnOver) after the end, and the reopen once more right before the create; `says` = what the list of those changes answers at the nth ask
  const WAKE = require(path.join(REPO, 'src/server/delivery-wake.js')), NEW = CID(), ITSELF = (l) => l.map((q) => ({ id: q.id, at: q.at })), OTHER = (l) => l.map((q) => ({ id: NEW, at: q.at + 1 })), LATER = (l, n) => (n > 1 ? OTHER : ITSELF)(l), UNREAD = () => null;
  const goesOn = async (says, ENG = E.engMod) => { const x = await hubRestart(ENG, undefined, { called: () => { let n = 0; return WAKE.wentOnOver({ namesNow: (l) => says(l, ++n) }, () => { }); } }); return `${x.starts ? 'started' : 'not started'}, ${x.over.ok ? 'ok' : `${x.over.code || 'no code'}: ${x.over.why}`}, ${x.count} counted`; };
  const on = [await goesOn(ITSELF), await goesOn(OTHER), await goesOn(LATER), await goesOn(UNREAD)];
  ok(same(on, ['started, ok, 1 counted', 'not started, id_changed: it goes on under another id, 0 counted', 'not started, id_changed: it goes on under another id, 0 counted', 'started, ok, 1 counted']), 'a person resumed it while the hub restarted it, and it goes on under another id: the hub starts nothing beside it and counts nothing, also where that comes between its look and the create; where it cannot be asked just then it is restarted, for it was called so at its end', on);
  const engBy = (tag, ...cuts) => M.load(E.ENG_REL, cuts.reduce((t, [from, to]) => anchored(t, from, to, tag), E.engText), tag), LAST = ["{ by: 'pool-restart', still: named });", "{ by: 'pool-restart' });"];
  const onRed = [await goesOn(OTHER, engBy('hub-name-unasked', ['    if (named()) return goneOn();\n', ''], LAST)), await goesOn(LATER, engBy('hub-name-asked-once', LAST)), await goesOn(UNREAD, engBy('hub-name-unread-stops', ["return no && no.code === 'id_changed' ? no : null; };", 'return no; };']))];
  ok(onRed.slice(0, 2).every((x) => x.startsWith('started')) && onRed[2].startsWith('not started'), 'RED, never asked, and RED, asked after the end alone: the earlier id is started beside the one that carries the conversation; RED, not known taken for changed: it stays stopped for nothing', onRed);
  const mute = await goesOn(OTHER, engBy('hub-name-no-code', ["return { ok: false, code: 'id_changed', why: 'it goes on under another id' };", "return { ok: false, why: 'it goes on under another id' };"]));
  ok(mute === 'not started, no code: it goes on under another id, 0 counted', 'RED, its code left out: a key that joined that place in the line hears no name for it', mute);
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

say('— ③½ A TOOL THAT THE RUN REFUSED THOUGH ITS CONVERSATION MAY USE IT stays refused in the next run, and is not saved with the conversation (row B-0848, step two)');
{
  const denies = (x) => { const a = (x.sp && x.sp.args) || [], i = a.indexOf('--disallowedTools'), n = i < 0 ? [] : a.slice(i + 1); return n.slice(0, (n.findIndex((v) => /^--/.test(v)) + 1 || n.length + 1) - 1).flatMap((v) => v.split(',')).sort(); };
  // `over` = the conversation's own pick now; `here` = the refusals a terminal kept as it went on with it (src/older-in-place.js deniedHere)
  const twice = async (mod, { over = { allow: ['WebFetch'], deny: ['Write'] }, here = ['WebFetch', 'WebSearch'] } = {}) => {
    const active = new Map(), cid = CID(), door = wsDoor(active), a = await creator(active).create(frameOf(cid, { tools: { allow: [], deny: ['Write', ...here] } }));
    if (!a.session) return { none: startOf(a).none };
    a.session._toolPick = { ...a.session._toolPick, here };
    await quiet(() => door.send({ type: 'kill', sessionId: a.id }));
    const H = creator(active, mod), sent = [], frame = frameOf(cid, { tools: over, restartOf: { run: a.id, states: [] } });
    const sp = await quiet(() => H.handle({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, JSON.parse(J(frame)))), s = [...active.values()].pop() || {};
    return { first: denies(a), denies: denies({ sp }), pick: s._toolPick || null, told: (sent.find((m) => m.type === 'created') || {}).toolPick };
  };
  const got = await twice();
  ok(same(got.denies, ['WebFetch', 'WebSearch', 'Write']) && same(got.first, got.denies), 'the next run refuses the two as well, and what the conversation refuses itself', got);
  ok(!!got.pick && same(got.pick.here, ['WebFetch', 'WebSearch']), '…and it keeps the word for the run after it', got.pick);
  ok(!!got.told && same(got.told.deny, ['Write']) && got.told.here === undefined, '…while the page is told the conversation\'s own pick alone: the two are not saved with it', got.told);
  // …AND NO PAGE SAYS IT: the word is the hub's own. One that came in a frame would take refusals out of what is saved with the conversation
  const framed = async (mod) => { const H = creator(new Map(), mod), sent = []; await quiet(() => H.handle({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, JSON.parse(J(frameOf(CID(), { tools: { allow: [], deny: ['WebFetch', 'Write'] }, _deniedHere: ['WebFetch'] }))))); return ((sent.find((m) => m.type === 'created') || {}).toolPick || {}).deny || null; };
  const own = await framed(), heeded = await framed(M.load('src/ws-create.js', anchored(read('src/ws-create.js'), ' delete data._deniedHere;', '', 'a frame is heard'), 'frame-heard'));
  ok(!!own && same([...own].sort(), ['WebFetch', 'Write']) && same(heeded, ['Write']), 'a page that says that word in its frame is not heard: every refusal stays (RED, it is: one is gone from what the page saves)', [own, heeded]);
  const wide = await twice(ruleBy('  if (r && r.denied) { const t = ', '  if (false) { const t = ', 'refusals-lost'));
  ok(same(wide.denies, ['Write']), 'RED, a rule that lets the run\'s refusals go: the next run may use both', wide);
  const WORD = 'toolPick: OLDER.ownPick(session._toolPick),';
  const loud = await twice(M.load('src/ws-create.js', anchored(read('src/ws-create.js'), WORD, 'toolPick: session._toolPick,', 'the page is told the run\'s pick'), 'whole-pick'));
  ok(!!loud.told && loud.told.deny.includes('WebSearch'), 'RED, a page that is told the run\'s pick: a window\'s refusals would be saved with a conversation that never had them', loud.told);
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
  const ADOPT = "? ST.confirmsMode(session, payload.permissionMode) : null;";
  const r = await codex(M.load(EV_REL, anchored(read(EV_REL), ADOPT, "? null : null;", 'the confirmation is not read'), 'no-adopt'));
  ok(r.confirmed === 'yolo' && !!r.out && r.out.permission === 'yolo', 'RED, the release (the confirmation is not read): the restart is on the START\'s «yolo», wider than the person set', r);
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
      'the picked account that such a start puts off is named, one that cannot start and one behind this machine\'s own login alike; none where nothing was put off (`off`, row B-4e07)': [[[], false], [['account'], true], [[], true]].map(([states, can]) => R.restartCarry(D({ restartOf: { run: 'w-1', states, alone: true }, savedPicks: { account: 'a-2' }, accountId: states.length ? undefined : 'a-2' }), { ...run, saved: { id: 'c-1', permission: '', effort: '', account: '' } }, { ...o, canStart: () => can }).off).join() === 'a-2,a-2,',
      // row B-4e07: `since` = the note says that an account was picked since that run began
      [ROWS7[0]]: [['a-2', 'a-2', 'a-2', 'a-1'], ['a-2', 'a-2', 'a-3', 'a-1'], ['a-2', 'a-2', null, 'a-1'], ['a-1', 'a-1', 'a-1', 'a-1'], ['', '', 'a-2', ''], ['', 'a-2', 'a-2', ''], ['a-1', 'a-w', null, 'a-1', 'a-w'], ['a-1', 'a-w', 'a-1', 'a-1', 'a-w']].map(([noted, says, listed, pays, was]) => { const c = R.restartCarry(D({ savedPicks: { account: says }, accountId: says || undefined }), { ...run, accountId: pays, saved: { id: 'c-1', permission: '', effort: '', account: noted, since: true, ...(was ? { was } : {}) } }, { ...o, listed }); return `${c.from.account} ${c.data.accountId}`; }).join(' | ') === 'picked a-2 | run a-1 | run a-1 | run a-1 | run subscription | picked a-2 | picked a-w | run a-1',
      [ROWS7[1]]: ((c) => `${c.from.account} ${c.data.accountId} [${(c.data.savedPicks || {}).account}] ${c.off}`)(R.restartCarry(D({ restartOf: { run: 'w-1', states: [], alone: true }, savedPicks: { account: 'a-2' }, accountId: 'a-2' }), { ...run, accountId: 'a-1', saved: { id: 'c-1', permission: '', effort: '', account: 'a-2', since: true } }, { ...o, listed: 'a-2', canStart: () => false })) === 'stands-in a-1 [] a-2',
      [ROWS7[6]]: [['', true], ['a-2', true], [null, true], ['', false], ['', true, '']].map(([listed, since, was]) => { const c = R.restartCarry(D({ savedPicks: { account: '' } }), { ...run, accountId: 'a-1', saved: { id: 'c-1', permission: '', effort: '', account: '', ...(since ? { since } : {}), ...(was === undefined ? {} : { was }) } }, { ...o, listed }); return `${c.from.account} ${c.data.accountId}`; }).join(' | ') === 'none undefined | run a-1 | run a-1 | run a-1 | none undefined',
      [ROWS7[2]]: ((NOTE) => [R.savedMoved(NOTE, 'c-1', 'c-9', { account: 'a-1' }), R.savedMoved({ ...NOTE, id: 'c-9' }, 'c-1', 'c-9', { account: 'a-1' }), R.savedByHub(NOTE, 'c-1', { account: 'a-1' }), R.savedByHub(NOTE, 'c-1', { permission: 'plan' })].map((n) => `${n.id} ${n.account} ${n.since || '-'} ${n.off || '-'}`).join(' | '))({ id: 'c-1', permission: '', effort: '', account: 'a-2', since: true, off: 'a-3' }) === 'c-9 a-1 - - | c-9 a-1 - - | c-1 a-1 - - | c-1 a-2 true a-3',
      ...Object.fromEntries([[3, ['account'], 'a-1', 'a-2', { account: 'a-1', since: true }, 'a-1', 'stated - [] a-1'], [4, [], 'a-2', 'a-2', { account: 'a-2', since: true }, null, 'run a-1 [] a-2'], [5, [], '', undefined, { account: 'a-2', was: '' }, '', 'run a-1 [-] ']].map(([n, states, says, accountId, saved, listed, want]) => [ROWS7[n], ((c) => `${c.from.account} ${c.data.accountId || '-'} [${c.data.savedPicks ? c.data.savedPicks.account : '-'}] ${c.off}`)(R.restartCarry(D({ restartOf: { run: 'w-1', states, alone: true }, savedPicks: { account: says }, accountId }), { ...run, accountId: 'a-1', saved: { id: 'c-1', permission: '', effort: '', ...saved } }, { ...o, listed, canStart: () => true })) === want])),
      'a run not known, nobody pressing: the account saved with the conversation, over the pool the door names; one that cannot start: the pool, and the pick noted as not applied': [true, false].map((can) => { const c = R.restartCarry(D({ accountId: 'p-1', restartOf: { run: 'w-1', states: [], alone: true }, savedPicks: { permission: 'plan', account: 'a-2' } }), null, { ...o, canStart: () => can }); return `${c.from.account} ${c.data.accountId} ${c.data.savedPicks ? `[${c.data.savedPicks.permission},${c.data.savedPicks.account}]` : '-'} ${c.putOff || '-'}`; }).join(' | ') === 'saved a-2 - - | stands-in undefined [plan,] a-2',
      '…a restart the person pressed, or a conversation held in one account\'s own store: the account its door names': [[{}, {}], [{ alone: true }, { bound: true }]].every(([ask, more]) => { const c = R.restartCarry(D({ accountId: 'p-1', restartOf: { run: 'w-1', states: [], ...ask }, savedPicks: { account: 'a-2' } }), null, { ...o, ...more, canStart: () => true }); return !('accountId' in c.data) && c.from.account === 'saved'; }),
      'the picked account is asked for the model that start is held to: a locked one, a move back\'s own; never the pool\'s, never one that gives way': [{ modelLock: true }, { restartOf: { modelKept: true } }, { restartOf: { modelOf: { account: 'p-1', saved: 'm-1' } } }, { modelLock: true, restartOf: { modelOf: { account: 'p-1', saved: 'm-1' } } }, {}].map((x) => { const got = []; R.restartCarry(D({ accountId: 'p-1', model: 'm-2', ...x, restartOf: { run: 'w-1', states: [], alone: true, ...(x.restartOf || {}) }, savedPicks: { account: 'a-2' } }), { ...run, saved: { id: 'c-1', permission: '', effort: '', account: '' } }, { ...o, canStart: (a, m) => { got.push(m); return true; } }); return got.join() || '∅'; }).join() === 'm-2,m-2,∅,m-1,∅',
    }; };
  const ROWS7 = ['an account picked since that run began, the very one of its note too, pays at the next restart: by the list as it reads now; a sender\'s older word, or a list that cannot be read, makes no pick of it, and hides none', 'the very one of the note, picked again and put off: the next run\'s note does not say that it knew of it', 'what the hub saves itself, and what goes along to a new id, is no pick made since and none put off',
    'the one that the run paid by, picked back between a delivery\'s gate, which judged another one, and its start: that start is on the judged one, and the pick is put off', 'the very one of the note picked again, in a hold of the list, where nobody can say so: the run goes on by its own, and the pick is put off', 'an account that had only come along, where nothing was saved, taken away again: the run goes on by its own',
    'an account let go of since that run began, where its note names none, for that start had put it off: the default account of the instance pays; not where a sender alone says that none is saved, nor where the list cannot be read, nor where nobody touched it since'];
  const good = rows(RC);
  for (const [name, yes] of Object.entries(good)) ok(yes === true, name);
  const LAW = '  const r = run && run.backend === (data.backend || \'claude\') && run.ids.includes(data.resumeId) ? run : null;';
  const any = rows(M.load(RC_REL, anchored(read(RC_REL), LAW, '  const r = run || null;', 'any run is taken'), 'any-run'));
  ok(any['a run of ANOTHER conversation or harness gives nothing (the narrower road)'] === false, 'RED, a rule that takes any run named: another conversation\'s «plan» is laid over this one');
  const ruled7 = (why, ...edits) => rows(M.load(RC_REL, edits.reduce((x, [a, b]) => anchored(x, a, b, why), read(RC_REL)), why.replace(/[^a-z]+/g, '-'))), r7 = [ruled7('a sender alone says it', [' && now.account === listed, again', ', again']), ruled7('that one was picked is not asked', ["moved('account') || again", "moved('account')"]), ruled7('one picked again was known', ['before = then && !again && !(passed', 'before = then && !(passed']), ruled7('the note takes it along', ['const { since, off, ...own } = note;', 'const own = note;']), ruled7('the note keeps it', [" if (k === 'account') { delete next.since; delete next.off; }", '']),
    ruled7('asked against the run that ended', ['((payer || back) && now', '(payer && now']), ruled7('one picked back was known', [' && !(passed && back) ?', ' ?']), ruled7('nobody puts it off', ["  if (unread) out.savedPicks = { ...now, account: '' };\n", '']), ruled7('one taken away is a pick', [' && !taken', '']),
    ruled7('one let go of is no news', [" || gone) &&", ') &&']), ruled7('a sender alone says that none is saved', [" && listed === '', taken", ', taken']), ruled7('none saved is one that came along', [" && !!then.account && then.was === ''", " && then.was === ''"])];
  ok(r7.map((x) => ROWS7.map((k) => (x[k] ? '.' : 'x')).join('')).join() === 'x...x..,xx.....,.x.....,..x....,..x....,...x...,...x...,....x..,.....x.,......x,x.....x,......x', 'RED twelve times, each by a copy: a sender\'s older word reads as a pick; the very one picked again is none; put off, it is lost; a note that takes that word along to a new id, or keeps it over what the hub saved; one picked back that a gate had not judged is lost, by what is asked and by what is noted; so is one picked again in a hold; one taken away leaves the run without its account; and one let go of goes on unheard, or is taken for such on a sender\'s word alone, or for one that had come along', r7.map((x) => ROWS7.map((k) => x[k])));
  const STATED = "  else if (r && !moved('permission')) { out.permissionMode = r.permission || undefined; from.permission = 'run'; }";
  const fills = rows(M.load(RC_REL, anchored(read(RC_REL), STATED, "  else if (r && !moved('permission')) { out.permissionMode = r.permission || strictest || undefined; from.permission = 'run'; }", 'none stated is filled'), 'fills'));
  ok(fills['a run with no permission stated: none is stated again'] === false, 'RED, a rule that fills a mode where the run stated none');
  const H = require(path.join(REPO, 'src/harnesses/index.js'));
  const strict = H.ids().map((id) => [id, H.get(id).spawn && H.get(id).spawn.strictestPermission]).filter(([, v]) => v).map((x) => x.join(' ')).sort();   // every registered harness, none listed here
  ok(same(strict, ['claude default', 'codex default']), 'the harnesses\' declared strictest mode that still runs: two declare one, the others none', strict);

  // THE CENSUS: every place of src/lib that ends a run. A door that starts the conversation again NAMES the run it ended
  // (excludeWebuiId, which the resume hands on as restartOf); a new one is a row here
  const KILLS = [['chat-view.js', '_afterLiveCli(then) {', 'again'], ['chat-view.js', '_restartWithPermission(mode) {', 'again'], ['manage-agents.js', '_poolColdRestart(sess, poolId) {', 'again'], ['session-lifecycle.js', 'restartConversationInPlace(sessLike = {}) {', 'again'],
    ['session-lifecycle.js', 'showBillingSwitcher(winId, anchor) {', 'again'], ['session-lifecycle.js', 'terminate', 'ends', 2], ['chat-view.js', 'the cancelled resume', 'ends'], ['setup-flows.js', 'a setup terminal', 'ends', 2], ['folder-ask.js', 'a chat in which nothing was sent, started once more', 'ends'], ['sidebar-workbench.js', 'terminate and archive', 'ends']];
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
