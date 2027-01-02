#!/usr/bin/env node
// test-restart-kept-run.mjs — A CONVERSATION THAT IS STARTED AGAIN COMES BACK WITH WHAT ITS RUN HAD, ALSO OVER A RESTART OF THE HUB, ALSO AT A
// DELIVERY'S START; AND A KEY'S RUN GOES ON AS A KEY'S (主开发 r16359, lane bl-design). The release: the hub knew an ended run in memory alone, so a hub
// restarted between the end and the new start gave the narrower road (or a saved mode WIDER than the run was on); a delivery's start named no run at all, so
// it came back on the instance's own mode with the instance's own extra arguments — also where an automation key had opened it without either.
// THE RIG is scripts/restart-carry-world.mjs's (the REAL page doors, the REAL end, the REAL create with a stand-in pty; nothing spawned) with the REAL
// boot-restore over scratch folders beside it: `hubOn(F)` = one hub's time over an instance's folders F; a second one over the same folders is the hub
// after its restart: another live map, another boot-restore, no memory of a run.
//   ① the kept record of an end says what the live run said, by each road that keeps one; a page's restart over the hub's restart
//   ② taken for THAT run alone: another run's, another start's, an older one, one that cannot be read ⇒ the narrower road, said in the journal
//   ③ who started it: a key's opening and a key's resume, a person's; what a restart then lays of the instance's extra arguments
//   ④ a delivery's start: the ended run named, the judged account stated
//   ④b its run still stands on another machine: a start that names the very account that run's own record says goes into it (row B-8604)
//   ⑤ the PURE rows · ⑥ what its start still owes its Task Groups (row B-16eb)
//   RED beside each, by a changed copy of the one line it stands on.
// Run: node scripts/test-restart-kept-run.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { NONE_FAKE } from './lib/probe-walk-fakes.mjs';
import { say, cry, REPO, J, quiet, until, read, M, CWD, DEFAULTS, creator, startOf, wsDoor, page, CID, RUN, frameOf, DOORS, wantOf, same, install, rowOf } from './restart-carry-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { ok, report } = checker({ log: say, err: cry });
const at = (f) => path.join(REPO, f);
const BR = require(at('src/server/boot-restore.js')), RC = require(at('src/resume-continuity.js')), OPS = require(at('src/server/conversation-ops.js')), RL = require(at('src/server/resume-line.js'));
const IR = require(at('src/server/inbox-reopen.js')), DW = require(at('src/server/delivery-wake.js'));
const SKIP = '--dangerously-skip-permissions';   // the instance's own extra argument here: it goes before any mode
/** the journal's restart lines (every other line of the hub stays out): the world's `quiet` puts its own silence over console.log, so it is read here */
const journal = []; Object.defineProperty(console, 'log', { configurable: true, set() { }, get: () => (...a) => { const l = a.join(' '); if (l.startsWith('[session] restart ')) journal.push(l); } });
const lastLine = () => journal[journal.length - 1] || '';
// the page waits 400 ms between the end and its new start (src/lib/session-lifecycle.js restartConversationInPlace); no leg judges that wait and seventeen restarts would sleep it: here it is the next turn. Each scene waits for the facts instead (`restarted`: the run gone, its record on disk)
const realTimeout = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => realTimeout(f, ms === 400 ? 1 : ms, ...a);

// ── one hub's time over an instance's folders ───────────────────────────────────────────────────────────────────────────────────────────────
const folders = () => { const root = scratchDir('kept-run'), F = { root, meta: path.join(root, 'meta'), buf: path.join(root, 'buf'), sock: path.join(root, 'sock') }; for (const d of [F.meta, F.buf, F.sock]) fs.mkdirSync(d, { recursive: true }); return F; };
/** `opened` = the automation engine's answer to «did a key open it» (true / false / null: its rows cannot be read), every ask kept */
function hubOn(F, { creatorMod, opened = false, BRm = BR, over = {}, records = {} } = {}) {   // `over`: parts of the create's context a scene brings; `records`: how its start reads and writes the live records
  const active = new Map(), metas = new Map(), asked = [];
  const api = BRm.create({ rootDir: F.root, PORT: 0, BUFFERS_DIR: F.buf, META_DIR: F.meta, SOCKETS_DIR: F.sock, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '', activeSessions: active, sessionCounterRef: { value: 0 },
    attachToDtach() { }, setupSessionPty() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, deleteSessionMeta() { }, broadcastToSession() { }, broadcastActiveSessions() { }, refreshWebuiPids() { }, sbNoteServerOp() { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note() { }, ...records });
  const H = creator(active, creatorMod, { writeSessionMeta: (n, m) => { metas.set(n, JSON.parse(J(m))); return Promise.resolve(true); }, ...over }), door = wsDoor(active);
  OPS.provide({ keepEnded: api.keepEnded, endFactsBefore: api.endFactsBefore, keyOpened: (q) => { asked.push(q); return opened; } });   // what server.js hands it, this hub's
  return { F, active, metas, asked, api, H, door };
}
const keyOf = (cid) => 'claude:' + cid;
/** A scene's own setting-up, waited for as long as a full machine may take (an end looks its processes over on timers, and at load 65 one took more than the six seconds of `until`); else it says what was not there */
const formed = async (facts) => { const t0 = Date.now(); if (!(await until(() => Object.values(facts()).every(Boolean), 30000))) throw new Error(`the scene does not form in ${Date.now() - t0} ms: ${J(facts())}`); };
/** a person's Terminate (or a restart's own end) of a run, and its kept record on disk */
const endOf = async (hub, x) => {
  fs.writeFileSync(path.join(hub.F.buf, x.id + '.json'), J({ mode: 'chat', goal: null }));   // its wrapper's own file: no goal is stated
  await quiet(() => hub.door.send({ type: 'kill', sessionId: x.id }));
  await formed(() => ({ ended: !hub.active.has(x.id), record: fs.existsSync(fileOf(hub, x)) }));
};
const fileOf = (hub, x) => path.join(hub.F.meta, x.session.sockName + '.json.stopped');
const start = async (hub, o = {}, cid = CID()) => { const x = await hub.H.create(frameOf(cid, o)); if (!x.session) throw new Error('the scene does not form: ' + x.errs.join(' | ')); return { ...x, cid }; };
/** the page's «restart in place» of the run `x`: the page ends it at `hub`, its create frame is handed to `next` (the hub after its restart; the same hub: no restart) */
async function restarted(hub, x, next, { cfg = {}, args = '', lists = [] } = {}) {
  fs.writeFileSync(path.join(hub.F.buf, x.id + '.json'), J({ mode: 'chat', goal: null }));
  const P = page(install, hub.door, rowOf(x, x.cid), cfg);
  if (args) P.app._getBackendSessionDefaults = () => ({ ...DEFAULTS, extraArgs: args });
  if (lists.length) P.app.sidebar._getSessionTasks = () => lists.map((g) => ({ id: g }));   // the groups the page's list has it in
  await DOORS['a restart in place'].press(P, x, x.cid);
  await formed(() => ({ asked: P.creates.length > 0, ended: !hub.active.has(x.id), record: hub === next || fs.existsSync(fileOf(hub, x)) }));
  return { frame: P.creates[0], go: async (h = typeof next === 'function' ? next() : next) => { const y = await h.H.create(P.creates[0]); return { ...y, cid: x.cid, out: startOf(y), args: (y.sp && y.sp.args) || [], line: lastLine() }; } };
}
const over = async (x, hub, next, o) => (await restarted(hub, x, next, o)).go();

const WC = read('src/ws-create.js'), ASKS = "if (restarts && !ended) { const k = await require('./server/boot-restore.js').keptRunOf(backend, String(data.resumeId), data.restartOf);";
const memoryOnly = M.load('src/ws-create.js', anchored(WC, ASKS, "if (false) { const k = await require('./server/boot-restore.js').keptRunOf(backend, String(data.resumeId), data.restartOf);", 'the release: an ended run is known in memory alone'), 'memory-only');
const anyRun = M.load('src/ws-create.js', anchored(WC, ASKS, "if (restarts && !ended) { const e = await require('./server/boot-restore.js').keptRecordOf(`${backend}:${data.resumeId}`), k = require('./resume-continuity.js').keptRunValues(e && e.meta, { id: e && e.meta.webuiSessionId, at: e && e.meta.createdAt });", 'the conversation\'s record is taken, whichever run it is of'), 'any-run');

say('— ① THE KEPT RECORD OF AN END says what the live run said; a page\'s restart over the hub\'s restart');
{
  // each record an end leaves, as it is read back: a person's Terminate through its own door; for an exit by itself the keeper session-stdout's teardown calls, by hand; for a dead socket the boot's copy, written here (test-exited-by-itself and test-dead-socket-keeps-chat-meta drive those two producers)
  const NAMED = { permissionMode: 'plan', effort: 'low', accountId: 'sub-a1', sessionName: 'Given name', savedPicks: { permission: 'plan', effort: 'low', account: 'sub-a1' } };
  const roads = {
    'a person\'s Terminate': async (hub, x) => endOf(hub, x),
    'an exit by itself': async (hub, x) => { hub.active.delete(x.id); await quiet(() => BR.keepExitedAfterError(x.session.sockName, x.session, x.id, null, { by: 'itself', at: Date.now(), code: 1 })); },
    'the boot\'s copy of a dead socket\'s own record': async (hub, x) => { hub.active.delete(x.id); fs.writeFileSync(fileOf(hub, x), J({ ...hub.metas.get(x.session.sockName), status: 'stopped', stoppedAt: Date.now(), stopReason: BR.STOP_DEAD_SOCKET })); },
  };
  const noFacts = M.load('src/server/boot-restore.js', anchored(read('src/server/boot-restore.js'), "    ...require('../resume-continuity.js').keptRunFacts(s),", '    ', 'the release: an end\'s record holds no value of the run'), 'no-facts');
  for (const [name, end] of Object.entries(roads)) {
    const F = folders(), hub = hubOn(F), x = await start(hub, NAMED), had = RC.runValuesOf(x.session);
    await end(hub, x);
    hubOn(F);   // the hub, restarted
    const k = await BR.keptRunOf('claude', x.cid, { run: x.id }), k2 = await BR.keptRunOf('claude', x.cid, { run: x.id, at: x.session.createdAt });
    ok(!!had && had.byKey === false && !!had.saved && had.saved.permission === 'plan' && same(k.run, had) && same(k2.run, had), `${name}: the record read after the hub's restart is the note the live run gave (its mode, effort, account, name, what was saved then, who started it)`, { k, had });
  }
  const s = { ...(await start(hubOn(folders()), NAMED)).session };
  const bare = RC.keptRunValues(noFacts.keptMetaOfSession(s, 'sess-1-5'), { id: 'sess-1-5', at: s.createdAt });
  ok(bare.run === null && /does not say what it ran with/.test(bare.why), 'RED, a record that holds none of it (the release\'s): it says nothing of the run, by name', bare);

  const scene = async (o = {}, cfg = {}, ran = null, creatorMod) => { const F = folders(), hub = hubOn(F), x = await start(hub, o); if (ran) x.session._permissionMode = ran; const r = await restarted(hub, x, () => hubOn(F, { creatorMod }), { cfg }); return r.go(); };
  const g = await scene(), r = await scene({}, {}, null, memoryOnly);
  ok(same(g.out, wantOf()) && /; the run it names: its kept record$/.test(g.line), 'a page restarts a conversation, the hub restarts before its create arrives: the ended run\'s permission, effort, account and name; the journal says where they came from', { out: g.out, line: g.line });
  ok(r.out.permission === 'default' && r.out.effort === null, 'RED, a hub that asks its memory alone: «default», no effort', r.out);
  // WIDER than it ran: «allow all» saved before it began, the run narrowed since (the chat's own chip saves nothing)
  const WIDE = { permission: 'bypassPermissions' }, ASKED = { permissionMode: 'bypassPermissions', savedPicks: WIDE };
  const n = await scene(ASKED, WIDE, 'acceptEdits'), nr = await scene(ASKED, WIDE, 'acceptEdits', memoryOnly);
  ok(n.out.permission === 'acceptEdits', 'a run narrowed while it ran, «allow all» saved from before it began, the hub restarted in between: the mode it was on', n.out);
  ok(nr.out.permission === 'bypassPermissions', 'RED, a hub that asks its memory alone: it comes back WIDER than it ran', nr.out);
  // WHAT ITS CONVERSATION WAS OPENED WITH goes on from the run the restart names (the page starts anew as the run ends, its record on the way to the disk still: here that record says nothing of it)
  const LATE = 'return (k && k.meta && k.meta.openedMode) || null;', CARRIED = '(carry && carry.opened) || await openedModeOf(', late = anchored(WC, LATE, 'return null;', 'the record has not landed'), OPENED = { named: '', is: 'plan' };
  const opened = async (creatorMod) => { const hub = hubOn(folders(), { creatorMod }), x = await start(hub); x.session._permissionMode = 'plan'; x.session._openedMode = OPENED; const y = await over(x, hub, hub); return [y.out.permission, y.session && y.session._openedMode]; };
  const o1 = await opened(M.load('src/ws-create.js', late, 'record-late')), oRed = await opened(M.load('src/ws-create.js', anchored(late, CARRIED, 'await openedModeOf(', 'the run it names is not asked'), 'record-late-alone'));
  ok(same(o1, ['plan', OPENED]), 'a conversation opened with no mode named, in the word its program has for that: its restart names that word, and it stays what it was opened with (a key\'s resume is judged by it)', o1);
  ok(same(oRed, ['plan', { named: 'plan', is: null }]), 'RED, the kept record alone is asked: the word the restart carries passes for a mode somebody named, and the key that opened it is refused', oRed);
}

say('— ② TAKEN FOR THAT RUN ALONE; anything else is the narrower road, said in the journal');
{
  // `B` = the conversation's later run, on «allow all»: its record is the one kept; the restart names the earlier run
  const later = async (creatorMod) => {
    const F = folders(), hub = hubOn(F), a = await start(hub), r = await restarted(hub, a, () => hubOn(F, { creatorMod }));
    const b = await start(hub, { permissionMode: 'bypassPermissions', effort: 'max' }, a.cid); await endOf(hub, b);
    return { ...(await r.go()), kept: (await hub.api.keptRecordOf(keyOf(a.cid))).meta.webuiSessionId === b.id };
  };
  const g = await later(), r = await later(anyRun);
  ok(g.kept && g.out.permission === 'default' && g.out.effort === null && /; the run it names: not known \(the record kept is another run's\)$/.test(g.line), 'the record kept is a LATER run\'s, on «allow all»: nothing of it is taken, the journal says so', { out: g.out, line: g.line });
  ok(r.kept && r.out.permission === 'bypassPermissions', 'RED, a create that takes the conversation\'s record whichever run it is of: the later run\'s «allow all»', r.out);
  /** the record of the named run changed on disk before the hub's restart (or the frame's own word of its start) */
  const changed = async (edit, frame = (f) => f) => { const F = folders(), hub = hubOn(F), x = await start(hub), q = await restarted(hub, x, null), f = fileOf(hub, x), t = edit(fs.readFileSync(f, 'utf8')); fs.writeFileSync(f, t); const y = await hubOn(F).H.create(frame(q.frame, x)); return { out: startOf(y), line: lastLine() }; };
  const known = (x) => (/; the run it names: (.*)$/.exec(x.line) || [])[1];
  const older = await changed((t) => { const m = JSON.parse(t); delete m.permissionMode; return J(m); }), broken = await changed((t) => t.slice(0, 40)), other = await changed((t) => t, (f, x) => ({ ...f, restartOf: { ...f.restartOf, at: x.session.createdAt + 1 } })), right = await changed((t) => t, (f, x) => ({ ...f, restartOf: { ...f.restartOf, at: x.session.createdAt } }));
  ok(same(right.out, wantOf()) && known(right) === 'its kept record', 'the control: the same record, its own start named: taken', right);
  ok([older, broken, other].every((x) => x.out.permission === 'default' && x.out.effort === null), 'a record from before this rule, one that cannot be read, one of another start: the strictest mode that still runs, no effort', { older, broken, other });
  ok(known(older) === 'not known (its record does not say what it ran with)' && known(broken) === 'not known (its record could not be read (SyntaxError))' && known(other) === 'not known (the record kept has another start)', '…each by its own words in the journal (an unread record is never «none kept»)', [older.line, broken.line, other.line]);
  // the LATER run's record, its text saying the earlier run's id and start: the socket it is kept under is asked too
  const BRS = read('src/server/boot-restore.js'), SOCKET = "  if (k && k.sockFile !== sock) return { run: null, why: 'the record kept is another run\\'s' };\n";
  const misfiled = async (BRm = BR) => {
    const F = folders(), hub = hubOn(F), a = await start(hub); await endOf(hub, a);
    const b = await start(hub, { permissionMode: 'bypassPermissions' }, a.cid); await endOf(hub, b);
    const f = fileOf(hub, b), m = JSON.parse(fs.readFileSync(f, 'utf8')); fs.writeFileSync(f, J({ ...m, webuiSessionId: a.id, createdAt: a.session.createdAt }));
    hubOn(F, { BRm }); return BRm.keptRunOf('claude', a.cid, { run: a.id });
  };
  const sk = await misfiled(), skRed = await misfiled(M.load('src/server/boot-restore.js', anchored(BRS, SOCKET, '', 'the socket is not asked'), 'socket-unread'));
  ok(sk.run === null && sk.why === 'the record kept is another run\'s', 'a record under another run\'s socket that says this run\'s id and start: not taken', sk);
  ok(!!skRed.run && skRed.run.permission === 'bypassPermissions', 'RED, a reader that asks the id and the start alone: the other run\'s «allow all»', skRed);
  // a record whose read fails: the why is the error's code, else its own name, never its words (they may name a folder)
  const whyOf = async (src, e) => (await new Function('liveKeptRecordOf', 'liveKeptUnreadOf', 'require', `${/\nasync function keptRunOf\([\s\S]*?\n\}\n/.exec(src)[0]}\nreturn keptRunOf;`)(async () => { throw e; }, () => false, require)('claude', 'c-1', { run: 'sess-1-1' })).why;
  const FAILS = [Object.assign(new Error('EIO: /made/up/folder'), { code: 'EIO' }), new TypeError('of /made/up/folder'), null], whys = async (src) => { const out = []; for (const e of FAILS) out.push(await whyOf(src, e)); return out; };
  const said = await whys(BRS), saidRed = await whys(anchored(BRS, "return { run: null, why: `its record could not be read (${(e && (e.code || e.name))", "return { run: null, why: `its record could not be read (${(e && (e.code || e.message))", 'the error\'s own words'));
  ok(same(said, ['EIO', 'TypeError', 'an error'].map((x) => `its record could not be read (${x})`)), 'a record whose read fails: the journal gets its code, else the error\'s own name', said);
  ok(/made\/up/.test(saidRed[1]), 'RED, the error\'s own words: a folder\'s name in the journal', saidRed);
}

say('— ③ WHO STARTED IT: a key\'s run goes on without the instance\'s extra arguments, a person\'s with them');
{
  const AUTO = { kind: 'automation', key: 'ak1', keyName: 'dispatch', subject: 'session:c0ffee', cid: 'c0ffee', sessionKey: 'claude:c0ffee' };
  /** a key's own opening, through the op its verb runs (conversations.open): the session it made */
  const openedByKey = async (hub) => {
    let made = null; const before = new Set(hub.active.keys());
    const ops = OPS.forDeps({ handleCreate: (ws, f, a) => (made = hub.H.handle(ws, f, a)), spendGuard: { authorize: () => ({ ok: true, hold: 'h' }), note() { }, release() { } }, activeSessions: hub.active, getSessionKey: (s) => keyOf(s.claudeSessionId), WS_OPEN: 1 });
    const r = await quiet(() => ops.openConversation({ backend: 'claude', mode: 'chat', cwd: CWD, permissionMode: 'acceptEdits', name: 'Key worker' }, AUTO));   // (not the strictest mode: that one could come from the narrower road too)
    const sp = await made, [id, session] = [...hub.active.entries()].find(([k]) => !before.has(k)) || [];   // (it answers at «created»; the create goes on to its record)
    if (!session) throw new Error('the scene does not form: ' + J(r));
    const cid = CID(); session.claudeSessionId = session.backendSessionId = cid;   // its CLI's first word
    return { id, session, sp, cid };
  };
  /** a resume through the line's own start (a key's conversations.resume, or a person's For-you reply), the instance's extra arguments among the defaults */
  const resumed = async (hub, cid, { payload = {}, mod = IR, item = null, cfg = {}, o = {}, renamed = '' } = {}) => {
    let sp = null, frame = null, made = null;   // (`made`: the create's own object, as its road left it)
    const road = mod.create({ activeSessions: hub.active, discover: async () => ({ cwd: CWD, name: 'listed name', ...(item && item.hostId ? { hostId: item.hostId } : {}) }), readUserState: () => ({ sessionConfigs: { [keyOf(cid)]: cfg }, customNames: renamed ? { [keyOf(cid)]: renamed } : {} }), defaultsFor: () => ({ permission: DEFAULTS.permission, extraArgs: SKIP }), log() { },
      getOpenConversation: () => async (spec, by, x) => { frame = JSON.parse(J(spec)); made = spec; sp = await hub.H.handle(x.ws, spec, x.attachedSessions); } });
    const a = await quiet(() => (item ? road.reopen(item, o) : RL.startThrough(road)({ target: keyOf(cid), payload: { cwd: CWD, ...payload } })));
    const session = a && a.sessionId ? hub.active.get(a.sessionId) : null;
    if (item && a && a.ok === false && a.code) return { refusedAs: a, frame };   // (refused by name: the delivery hands that on to its waiting row)
    if (!session) throw new Error('the scene does not form: ' + J(a));
    return { id: a.sessionId, session, sp, cid, frame, made, args: (sp && sp.args) || [], out: startOf({ session, sp, errs: [] }), line: lastLine() };
  };
  const has = (y) => y.args.includes(SKIP), said = (y) => (/ extra-args=∅\(([^)]*)\)/.exec(y.line) || [])[1] || null;
  const DROPS = '  if (data.extraArgs && byKey !== false) {', noDrop = M.write('src/resume-continuity.js', anchored(read('src/resume-continuity.js'), DROPS, '  if (false) {', 'the release: the instance\'s arguments go over every run'), 'args-stay');
  const argsStay = M.load('src/ws-create.js', anchored(WC, "const { restartCarry, restartLine, savedAtStart } = require('./resume-continuity');", `const { restartCarry, restartLine, savedAtStart } = require(${J(noDrop)});`, 'the create reads that rule'), 'args-stay');

  const hub = hubOn(folders()), k = await openedByKey(hub), kr = await over(k, hub, hub, { args: SKIP }), kr2 = await over(kr, hub, hub, { args: SKIP });
  ok(k.session._startedByKey === true && !k.sp.args.includes(SKIP) && startOf(k).permission === 'acceptEdits', 'setup: a key opens a conversation on «accept edits»; none of the instance\'s arguments are on it', { by: k.session._startedByKey, args: k.sp.args });
  ok(kr.out.permission === 'acceptEdits' && !has(kr) && said(kr) === 'a key started it' && kr.session._startedByKey === true, 'its restart on a page whose instance skips every question: «accept edits» still, none of the instance\'s arguments, said; the new run is a key\'s too', { out: kr.out, args: kr.args, line: kr.line });
  ok(!has(kr2) && kr2.session._startedByKey === true, '…and so is the one after it', { args: kr2.args });
  const h2 = hubOn(folders(), { creatorMod: argsStay }), k2 = await openedByKey(h2), rr = await over(k2, h2, h2, { args: SKIP });
  ok(has(rr) && rr.out.permission === 'acceptEdits', 'RED, a rule that leaves the instance\'s arguments: a conversation a key opened to be asked before a command comes back with «skip every question»', rr.args);
  const h3 = hubOn(folders()), p = await start(h3), pr = await over(p, h3, h3, { args: SKIP });
  ok(p.session._startedByKey === false && has(pr) && said(pr) === null && pr.session._startedByKey === false, 'a person\'s run keeps them, and nothing is said of them', { args: pr.args, line: pr.line });

  // a RESUME: a key's own says so on its creator, a person's does not (the creator is this side's object: no frame can say it)
  const h4 = hubOn(folders()), q = await start(h4); await endOf(h4, q);
  const byKey = await resumed(h4, q.cid, { payload: { byKey: true } }); await endOf(h4, byKey);
  const byPerson = await resumed(h4, q.cid); await endOf(h4, byPerson);
  // …and one that turns out, as it is spawned, to attach to a process that runs already on a paired machine: whoever pressed, who started THAT is not known
  // (主开发 r16687: over ssh the chat's; over a paired machine's own link the chat's, and the terminal's whose program its holder kept)
  const adopts = (src, roads) => { const m = [...src.matchAll(/\n +session\.keeperSid = (\w+) \|\| id;[^\n]*\n +if \((\w+)\) session\._startedByKey = null;/g)]; return m.length === roads && m.every((x) => x[1] === x[2]) && src.split('session.keeperSid = ').length === roads + 1; };
  const SSH = read('src/spawn/ssh.js'), DIAL = read('src/spawn/dial.js'), took = [adopts(SSH, 1), adopts(DIAL, 2)], notTerm = adopts(anchored(DIAL, /\n +if \(heldSid\) session\._startedByKey = null;[^\n]*/, '', 'the held terminal\'s word not taken back'), 2);
  ok(same(took, [true, true]) && notTerm === false, 'every road to another machine takes the word back where it attaches to a process that runs there: one over ssh, two over a paired machine\'s link; RED (a copy without the terminal\'s line)', { took, notTerm });
  const claims = await h4.H.create(frameOf(q.cid, { _byKey: true, _startedByKey: true, byKey: true }));
  ok(byKey.session._startedByKey === true && byPerson.session._startedByKey === false && !!claims.session && claims.session._startedByKey === false, 'a resume by a key is a key\'s run, one by a person is not, and a frame that says it of itself is not believed', [byKey, byPerson, claims].map((x) => x.session && x.session._startedByKey));

  // THE WIRING: what the hub hands this road is the automation engine's own answer (the object its wiring file provides, taken out of it and asked)
  const WIRES = read('src/server/mounts-plugins-wiring.js'), given = (src) => { const m = /\nrequire\('\.\/conversation-ops\.js'\)\.provide\((\{ keyNameOf: .*? \})\);/.exec(src), q = []; const o = m ? new Function('automation', `return ${m[1]};`)({ keyNameOf: () => 'k', keyOpened: (x) => { q.push(x); return true; } }) : {}; return { answer: typeof o.keyOpened === 'function' ? o.keyOpened({ webuiId: 'w-1' }) : 'not handed', q }; };
  const wired = given(WIRES), unwired = given(anchored(WIRES, ', keyOpened: (q) => automation.keyOpened(q) }', ' }', 'the list is not handed'));
  ok(same(wired, { answer: true, q: [{ webuiId: 'w-1' }] }), 'the hub hands this road the keys\' own list of what they opened, the question as it was asked', wired);
  ok(unwired.answer === 'not handed', 'RED, a wiring without it: nothing to ask', unwired);

  // THE RECORD'S SECOND WRITE (a Codex conversation learns its thread: the whole record is written again): who started it and what was saved then ride it
  const second = (src) => {
    const from = src.indexOf('          const adoptCodexThread = (threadId, matched) => {'), body = src.slice(from, src.indexOf('\n          };\n', from) + 14), writes = [];
    const s = { backend: 'codex', mode: 'terminal', createdAt: 1, name: 'one', _startedByKey: true, _savedAtStart: { id: 't-1', permission: '', effort: '', account: '' } };
    new Function('session', 'id', 'sockName', 'sessionMode', 'activeSessions', 'writeSessionMeta', 'readSessionMeta', 'broadcastActiveSessions', 'require', 'console', 'CALLED', `${body}\nreturn adoptCodexThread;`)(s, 'w-1', 'cw-1', 'terminal', new Map([['w-1', s]]), (n, rec) => writes.push(rec), () => ({}), () => { }, () => ({ adoptFor() { }, current: () => ({ firstId() { }, follows() { } }) }), { log() { } }, require(path.resolve('src/server/called.js')))('t-1', null);
    return writes.length === 1 ? { key: writes[0].startedByKey, saved: writes[0].savedAtStart } : { writes: writes.length };
  };
  const ROWS = "                startedByKey: typeof session._startedByKey === 'boolean' ? session._startedByKey : undefined,\n                savedAtStart: session._savedAtStart || null, beforePlan: session._beforePlan || undefined,\n";
  const w2 = second(WC), w2Red = second(anchored(WC, ROWS, '', 'the second write without the two'));
  ok(w2.key === true && !!w2.saved && w2.saved.id === 't-1', 'the record written a second time, whole, says both too', w2);
  ok(w2Red.key === undefined && w2Red.saved === undefined, 'RED, a second write that names neither: both are gone from the record it restates', w2Red);

  // NOT KNOWN: a run from before this rule. The key's own opened rows are asked, by the run and by its conversation; not readable ⇒ none, said
  const old = async (opened) => { const h = hubOn(folders(), { opened }), x = await start(h); x.session._startedByKey = null; const y = await over(x, h, h, { args: SKIP }); return { has: has(y), said: said(y), then: y.session._startedByKey, asked: same(h.asked, [{ webuiId: x.id, conversationId: x.cid }]), out: y.out.permission }; };
  const [yes, no, unread] = [await old(true), await old(false), await old(null)];
  ok(yes.asked && !yes.has && yes.said === 'a key started it' && yes.then === true && no.asked && no.has && no.said === null && no.then === false, 'a run whose note does not say who started it: the keys\' own list of what they opened answers, asked for that run and its conversation', { yes, no });
  ok(unread.asked && !unread.has && unread.said === 'who started it is not known' && unread.then === null && unread.out === 'plan', '…where that list cannot be read: none of the instance\'s arguments, said; the rest of the run as it was', unread);

  say('— ④ A DELIVERY\'S START names the run that ended and states the account its gate judged');
  /** a job's result for a conversation a person ended, its job allowed to wake it: the REAL start (src/server/delivery-wake.js) over the REAL record, reopen and create */
  const delivered = async (h, cid, { mod = DW, line = RL, cfg = {}, since = {}, reopener = IR, renamed = '', stops = false } = {}) => {   // `stops`: its answer is asked for where nothing was opened · `since`: saved with the conversation between the gate's read and the reopen's
    let got = null; const judged = [], facts = line.factsReaderOver({ buffersDir: h.F.buf, road: { kept: (key) => h.api.keptRecordOf(key) }, readJson: async (f) => JSON.parse(await fs.promises.readFile(f, 'utf8')) });
    const orch = mod.create({ resumeLine: RL.createResumeLine({ start: (e) => e.payload.run(e), log() { } }), getStashHandover: () => ({ claimForWake: () => ({ ok: true }), releaseWake() { }, heldWhyOfWake: () => null }), log() { }, sleep: () => Promise.resolve(),
      seams: { keyOf: (c) => ({ sessionKey: keyOf(c) }), factsOf: facts, isArchived: () => false, rowOf: () => ({ headless: true, resumeContinues: 'nothing' }), configAccountOf: () => cfg.account || null, heldAccountOf: () => null, inboxOf: () => ({ gone: true }),
        reopen: async (item, o) => { got = await resumed(h, cid, { item, o, cfg: { ...cfg, ...since }, renamed, mod: reopener }); return got.refusedAs || { ok: true, sessionId: got.id }; } },
      spendGuard: { authorize: (x) => { judged.push(x.session._accountId || null); return { ok: true }; } }, identityOf: () => ({ key: 'slot-1', name: 'Personal' }), quotaVerdictFor: () => ({ usable: true }), usageCacheKeyFor: () => 'k-1', jobGrantOf: () => ({ granted: true, by: { kind: 'person' } }) });
    const a = await quiet(() => orch.onEndedWake(cid, { id: 'w-1', producer: 'jobs', spendReason: 'job-notification', meta: { jobId: 'jb-1', jobName: 'nightly report', wake: 'result' } }));
    if (!got) { if (stops) return { id: null, answer: a, judged }; throw new Error('the scene does not form: ' + J(a)); }
    return { ...got, answer: a, judged, restartOf: got.frame.restartOf };
  };
  const NAMES = 'const ran = facts && facts.run && facts.run.id ? {', unnamed = M.load('src/server/delivery-wake.js', anchored(read('src/server/delivery-wake.js'), NAMES, 'const ran = false ? {', 'the release: a delivery\'s start names no run'), 'unnamed');
  const wake = async (o, { byKeyRun = false, mod, line, again = false, creatorMod, renamed, edit, since, reopener, opened } = {}) => { const F = folders(); let h = hubOn(F, { creatorMod, opened }); const x = byKeyRun ? await openedByKey(h) : await start(h, o); await endOf(h, x); if (edit) { const f = fileOf(h, x), m = JSON.parse(fs.readFileSync(f, 'utf8')); edit(m); fs.writeFileSync(f, J(m)); } if (again) h = hubOn(F, { opened, creatorMod }); return { x, h, d: await delivered(h, x.cid, { mod, line, renamed, since, reopener }) }; };
  const g = await wake({}), after = await wake({}, { again: true }), r = await wake({}, { mod: unnamed });
  ok(same(g.d.out, wantOf()) && same(g.d.restartOf, { run: g.x.id, at: g.x.session.createdAt, states: ['account'], alone: true }) && same(g.d.judged, [RUN.account]), 'a delivery starts an ended conversation again: the run\'s permission, effort and name, on the account its gate judged; its create names the run and its start', { out: g.d.out, restartOf: g.d.restartOf, judged: g.d.judged });
  ok(same(after.d.out, wantOf()) && /its kept record$/.test(after.d.line), '…the same after the hub\'s restart, off the kept record', { out: after.d.out, line: after.d.line });
  ok(r.d.out.permission === DEFAULTS.permission && r.d.args.includes(SKIP), 'RED, the release\'s start (it names no run): a conversation on «plan» is started by a delivery on the instance\'s bypassPermissions', r.d.out);
  const key = await wake(null, { byKeyRun: true, again: true }), keyRed = await wake(null, { byKeyRun: true, mod: unnamed });
  ok(key.d.out.permission === 'acceptEdits' && !key.d.args.includes(SKIP) && key.d.session._startedByKey === true, 'what a key opened on «accept edits» and ended, its job allowed to wake it: the delivery starts it on «accept edits», without the instance\'s arguments', { out: key.d.out, args: key.d.args });
  ok(keyRed.d.out.permission === DEFAULTS.permission && keyRed.d.args.includes(SKIP), 'RED, the release\'s start: the key\'s own two steps bring it back in «skip every question»', keyRed.d.args);
  // renamed since it ended: a conversation that is not running is renamed in the saved list alone, its run and its record keep the older name
  const RENAMED = 'const renamed = !!r && ask.nameSaved === true &&', oldName = M.write('src/resume-continuity.js', anchored(read('src/resume-continuity.js'), RENAMED, 'const renamed = false &&', 'the run\'s own name goes over every other'), 'old-name');
  const names = M.load('src/ws-create.js', anchored(WC, "const { restartCarry, restartLine, savedAtStart } = require('./resume-continuity');", `const { restartCarry, restartLine, savedAtStart } = require(${J(oldName)});`, 'the create reads that rule'), 'old-name');
  const nameOf = (y) => `${y.session.name} ${y.session._nameExplicit}`, GIVEN = { sessionName: 'Given name' };
  const same1 = await wake(GIVEN, { again: true }), later1 = await wake(GIVEN, { again: true, renamed: 'Its new name' }), later2 = await wake(GIVEN, { renamed: 'Its new name' }), redName = await wake(GIVEN, { renamed: 'Its new name', creatorMod: names });
  ok(nameOf(same1.d) === 'Given name true' && nameOf(later1.d) === 'Its new name true' && nameOf(later2.d) === 'Its new name true' && later1.d.out.permission === RUN.permission, 'a name a person gave the conversation after it ended stands, over the restart of the hub and without one; with none, the run\'s own; the rest is the run\'s', [same1, later1, later2].map((x) => nameOf(x.d)));
  ok(nameOf(redName.d) === 'Given name true', 'RED, the run\'s own name laid over it: the delivery\'s start takes the person\'s rename back', nameOf(redName.d));
  // a record that does not say which run it is of (an old one, copied at a boot): the start still names one, which nothing knows
  const NAMELESS = "{ id: 'sess-' + String(k.sockFile || '').replace(/^cw-/, '').replace(/\\.orphan$/, ''), at: 0 },", noId = (m) => { delete m.webuiSessionId; }, lineRed = M.load('src/server/resume-line.js', anchored(read('src/server/resume-line.js'), NAMELESS, 'null,', 'such a record names no run'), 'nameless');
  const nameless = await wake({}, { again: true, edit: noId, opened: null }), aPersons = await wake({}, { again: true, edit: noId }), namelessRed = await wake({}, { again: true, edit: noId, line: lineRed });
  ok(nameless.d.out.permission === 'default' && !nameless.d.args.includes(SKIP) && /; the run it names: not known \(its record does not say which run it is of\)$/.test(nameless.d.line), 'a record that does not say which run it is of: the narrower road, said; and none of the instance\'s arguments, where the keys\' list of what they opened cannot be read', { out: nameless.d.out, has: nameless.d.args.includes(SKIP), line: nameless.d.line });
  ok(aPersons.d.out.permission === 'default' && aPersons.d.args.includes(SKIP), '…where that list says no key opened it, it is a person\'s run: the instance\'s arguments stay, as at every start of a person\'s', { out: aPersons.d.out, has: aPersons.d.args.includes(SKIP) });
  // …but where that very record says that its start left out those that name a mode (row B-4492, 主开发 r17192): that word is a fact, whoever's run it was
  const saysLeft = (m) => { noId(m); m.argsLeftOut = true; }, UNREADLEFT = M.load('src/ws-create.js', anchored(WC, 'argsLeft = k.argsLeft === true;', 'argsLeft = false;', 'that word is not read'), 'left-unread'), leftOut = await wake({}, { again: true, edit: saysLeft }), leftRed = await wake({}, { again: true, edit: saysLeft, creatorMod: UNREADLEFT });
  ok(leftOut.d.out.permission === 'default' && !leftOut.d.args.includes(SKIP) && leftRed.d.args.includes(SKIP), 'such a record that says its start left the argument out which names a mode: it stays out, and the start asks first — RED, that word not read: nothing is asked', { left: leftOut.d.args.includes(SKIP), red: leftRed.d.args.includes(SKIP) });
  ok(namelessRed.d.out.permission === DEFAULTS.permission && namelessRed.d.args.includes(SKIP), 'RED, such a start names no run: the instance\'s bypassPermissions and its «skip every question»', namelessRed.d.out);
  // the machine's own login: the gate judged NO account, so none may be billed but that one (silence at the create means the instance's default account)
  const STATED = "if (loginSaid) out.accountId = 'subscription'; ", ruled = (from, to, tag) => { const f = M.write('src/resume-continuity.js', anchored(read('src/resume-continuity.js'), from, to, tag), tag); return M.load('src/ws-create.js', anchored(WC, "const { restartCarry, restartLine, savedAtStart } = require('./resume-continuity');", `const { restartCarry, restartLine, savedAtStart } = require(${J(f)});`, 'the create reads that rule'), tag); };
  const silent = ruled(STATED, '', 'login-unsaid');
  const own = await wake({ accountId: 'subscription' }), ownRed = await wake({ accountId: 'subscription' }, { creatorMod: silent });
  ok(own.x.session._accountId == null && same(own.d.judged, [null]) && own.d.out.account === null, 'a run on this machine\'s own login: the gate judged that one, the start is on it', { judged: own.d.judged, out: own.d.out });
  ok(same(ownRed.d.judged, [null]) && ownRed.d.out.account === 'sub-b2', 'RED, the judged login not said: the start is on the instance\'s default account, which nobody judged', ownRed.d.out);
  // r16410 C2: that login is the rule's word and no person's. The create says so to the roads to a paired machine (test-session-spawn-line drives them); a judged account, a page's restart and a frame that says it of itself do not
  const MARK = "          data._loginSaid = !!(carry && carry.loginSaid);", unmarked = M.load('src/ws-create.js', anchored(anchored(WC, MARK, '', 'the create does not say it'), ' delete data._loginSaid;', '', 'nor takes a frame\'s word off'), 'login-unmarked');
  const claimed = async (mod) => { const h = hubOn(folders(), { creatorMod: mod }), f = frameOf(CID(), { accountId: 'subscription', _loginSaid: true }); await quiet(() => h.H.handle({ readyState: 1, send() { } }, f)); return f._loginSaid; };
  const ownNo = await wake({ accountId: 'subscription' }, { creatorMod: unmarked }), marks = [own.d.made._loginSaid, g.d.made._loginSaid, await claimed()];
  ok(same(marks, [true, false, false]), 'the create of such a start says that nobody named its account; one on a judged account does not, and a frame is not believed', marks);
  ok(ownNo.d.made._loginSaid === undefined && (await claimed(unmarked)) === true, 'RED, a create that does not set it: nothing is said, and a frame\'s own word stands', ownNo.d.made._loginSaid);
  // r16410 C3: AN ACCOUNT SAVED BETWEEN THE GATE'S READ AND THE REOPEN'S: the start stays on the login the gate judged; the pick is put off, not lost (the next restart lands on it)
  const PICK = { account: 'sub-b2' }, READS = "(it.accountJudged === true ? '' : str(c.account))", readsAgain = M.write('src/inbox-reopen.js', anchored(read('src/inbox-reopen.js'), READS, 'str(c.account)', 'the saved pick is read again'), 'pick-read-again');
  const reopenerRed = M.load('src/server/inbox-reopen.js', anchored(read('src/server/inbox-reopen.js'), "require('../inbox-reopen.js')", `require(${J(readsAgain)})`, 'the reopen over it'), 'pick-read-again');
  const NOTES = ' if (passed) out.savedPicks = { ...now, account: before };', lost = ruled(NOTES, '', 'pick-lost');
  const between = async (o = {}, login = 'subscription') => { const w = await wake({ accountId: login }, { since: PICK, ...o }), next = await over({ ...w.d, cid: w.x.cid }, w.h, w.h, { cfg: PICK }); return { judged: w.d.judged, on: w.d.out.account, next: next.out.account }; };
  const late = await between(), lateRed = await between({ reopener: reopenerRed }), lostRed = await between({ creatorMod: lost });
  ok(same(late, { judged: [null], on: null, next: 'sub-b2' }), 'an account saved a moment after the gate judged this machine\'s own login: the start is on that login, the next restart on the pick', late);
  ok(same(lateRed.judged, [null]) && lateRed.on === 'sub-b2', 'RED, a reopen that reads the saved pick again: the start bills an account nobody judged', lateRed);
  ok(lostRed.on === null && lostRed.next === null, 'RED, a start that notes the pick as one it knew: every later restart stays on the login, the pick is lost', lostRed);
  // row B-4e07: …and so where the gate judged an account by its name
  const seat = await between({}, 'sub-a1'), seatRed = await between({ creatorMod: ruled("(loginSaid || ((payer || back) && now.account !== data.accountId))", 'loginSaid', 'a named one is not asked') }, 'sub-a1');
  ok(same(seat, { judged: ['sub-a1'], on: 'sub-a1', next: 'sub-b2' }) && seatRed.on === 'sub-a1' && seatRed.next === 'sub-a1', 'an account saved a moment after the gate judged another one by its name: the start is on the judged one, the next restart on the pick (RED, that start notes the pick as one it knew: it is lost)', { seat, seatRed });

  // row B-4e07, THE TWO WORDS ON WHO PAYS: a delivery starts a conversation that had ended, and pays as a pressed Resume of its card does, by the account saved with it, also where that one only came along from an earlier id. A restart goes on with a run, and pays by the run
  const PAYER = 'const accountId = stated ? String(stated) : meta && meta.accountId ? String(meta.accountId) : null;', byRun = M.load('src/server/delivery-wake.js', anchored(read('src/server/delivery-wake.js'), PAYER, 'const accountId = meta && meta.accountId ? String(meta.accountId) : stated ? String(stated) : null;', 'a delivery pays by the run that ended'), 'pays-by-the-run');
  const cameOnly = async () => { const h = hubOn(folders()), x = await start(h, { accountId: 'sub-a1' }); x.session._savedAtStart = { id: x.cid, permission: '', effort: '', account: 'sub-b2' }; return { h, x }; }, WITH = { cfg: { account: 'sub-b2' } };
  const wokenOn = async (o = {}) => { const { h, x } = await cameOnly(); await endOf(h, x); const d = await delivered(h, x.cid, { ...WITH, ...o }); return `${d.judged} ${d.out.account}`; }, goesOnBy = async () => { const { h, x } = await cameOnly(); return (await over(x, h, h, WITH)).out.account; };
  const laws = { delivery: await wokenOn(), restart: await goesOnBy() }, lawsRed = await wokenOn({ mod: byRun });
  ok(same(laws, { delivery: 'sub-b2 sub-b2', restart: 'sub-a1' }) && lawsRed === 'sub-a1 sub-a1', 'a run on one account whose conversation has another one saved, which only came along: a delivery is judged and starts on the saved one, a restart that nobody pressed goes on by the run\'s (RED, a delivery that pays by the run which ended)', { laws, lawsRed });

  say('— ④b ITS RUN STILL STANDS ON ANOTHER MACHINE, every window of it gone with this hub\'s restart (row B-8604, 主开发 r16968): a start that names the very account that run\'s own record says goes into it');
  // the REAL create and its two roads to a machine, the hub's REAL look there (src/hosts.js, its script run by sh over a scratch home: the run's record names a program that lives, this one), the REAL kept record. Only the machine's link and the accounts are stand-ins
  const { HostManager } = require(at('src/hosts.js')), { birthToken } = require(at('src/proc-identity.js')), cp = require('node:child_process');
  const took8 = [], on8 = { how: 'host-held', sends: undefined }, asLogin = async (f) => { on8.how = 'host-login'; try { return await f(); } finally { on8.how = 'host-held'; } };
  const PAIRED = { id: 'dial-b1', name: 'the box', deviceId: 'b1', transport: 'dial' }, BYSSH = { id: 'ssh-b1', name: 'the box' }, SEAT = (id) => ({ id, name: `Seat ${id}`, type: 'subscription' });
  const seats = { _state: { accounts: [SEAT('sub-r1'), SEAT('sub-r2')], defaultAccountId: 'sub-r2' }, get: (id) => (/^sub-(?:r[12]|b1)$/.test(id || '') ? SEAT(id) : null), poolMembership: () => [], poolMembers: () => [], poolCurrent: () => null, serveStateOf: () => null, providerModelFor: () => null,
    evaluateOnHost: () => ({ usable: true, how: on8.how }),   // each account's sign-in is kept on that machine; `on8`, a scene's: the account IS that machine's own login (`host-login`), none of its own is kept there
    resolveForSpawn: (id) => (took8.push(id || 'the default'), id === 'subscription' ? null : { ...SEAT(id || 'sub-r2'), kind: 'subscription', remoteCreds: { dirName: 'subs/' + (id || 'sub-r2'), envVar: 'CLAUDE_SECURESTORAGE_CONFIG_DIR' }, localEnv: {}, secret: null }) };
  const THERE8 = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^VIBESPACE_.*_ROOT$/.test(k)));   // what a login there hands on: none of this run's own agent folders, by which the look tells its own agent's runs
  /** that machine, as this hub reaches it: `home` = where its runs' records lie; every look is counted, and its script is run once for the same words over the same records (`heard`) */
  const machineOf = (h) => { const home = scratchDir('kept-run-box'), dir = scratchDir('kept-run-agentd'), box = { h, home, dir, looks: 0, heard: new Map() };
    const hosts = { get: (id) => (id === h.id ? h : null), held: () => false, conversationOwner: () => h.id, connectedDevice: () => null, device: async () => null, deviceBounded: async () => ({ runCmd: async (_sh, a) => ({ stdout: /__VS_SWEEP_END__\n$/.test(String(a && a[1])) ? '__VS_SWEEP_END__\n' : '' }) }), accountsStatus: async () => ({}), sshArgs: () => ['u@box'], sshEnv: () => ({}), invalidateDiscovery: () => { },
      findKeeperFor: (id, conv, o) => { box.looks++; return HostManager.prototype.findKeeperFor.call({ get: () => h, _hostShell: async (_h, cmd) => { if (!box.heard.has(cmd)) box.heard.set(cmd, await new Promise((res, rej) => { cp.execFile('sh', ['-c', cmd], { env: { ...THERE8, HOME: home }, timeout: 20000 }, (e, out) => (e ? rej(e) : res(String(out)))); })); return box.heard.get(cmd); } }, id, conv, o); } };
    box.over = { hosts: new Proxy(hosts, { get: (t, k) => (k in t ? t[k] : () => undefined) }), accounts: seats, integrationEnabled: () => false, serverSetting: (k) => (k === 'accounts.shipSubscriptionToRemote' ? on8.sends : undefined), dialBridge: { ensure: async () => 41236, close() { } }, agentdRemote: { lockedWhy: () => null, ensureAgentdOnHost: async () => true, agentdDir: dir, attachBundle: '/a/attach.js' } };
    return box; };
  /** THIS HUB'S OWN MACHINE GOES DOWN, and every window with it: the REAL start of the hub finds a socket nobody holds (its probes are answered as the tools print it) beside the live record, and keeps that record its own way → its file */
  const down = async (F, hub, x) => {
    const sock = x.session.sockName, live = path.join(F.meta, sock + '.json'), bin = scratchDir('kept-run-bin'), was = process.env.PATH, of = (s) => path.join(F.meta, s + '.json');
    for (const b of ['fuser', 'pgrep']) fs.writeFileSync(path.join(bin, b), NONE_FAKE, { mode: 0o755 });
    fs.writeFileSync(live, J(hub.metas.get(sock))); fs.writeFileSync(path.join(F.sock, sock), '');
    const next = hubOn(F, { records: { readSessionMeta: (s) => { try { return JSON.parse(fs.readFileSync(of(s), 'utf8')); } catch { return {}; } }, writeSessionMeta: (s, m) => fs.writeFileSync(of(s), J(m)), deleteSessionMeta: (s) => { fs.rmSync(of(s), { force: true }); } } });
    process.env.PATH = `${bin}:${was}`; try { await quiet(async () => { await next.api.probeSockets(); next.api.restoreSessions(); }); } finally { process.env.PATH = was; }
    const kept = fs.readdirSync(F.meta).filter((f) => f.startsWith(sock));   // (this run's own: the record of an end in an earlier section may land here late, for the hub made last keeps it)
    if (!same(kept, [sock + '.json.orphan']) || next.active.size) throw new Error('the scene does not form: ' + J({ kept, back: next.active.size }));
    return live + '.orphan';
  };
  /** a chat resumed on that machine on `account`; then this hub ends with every window of it, and that run goes on: its record there, its record here as `ends` leaves it. `told`: that machine's own record says whose login the
   *  run is on, by its start line (主开发 r16850); else the line is of the form an older hub wrote, which does not say, and this hub's record is all there is */
  const standing = async (h, account, ends = down, { told = false } = {}) => {
    const box = machineOf(h), F = folders(), hub = hubOn(F, { over: box.over }), x = await start(hub, { accountId: account, hostId: h.id }), cfg = JSON.parse(fs.readFileSync(path.join(box.dir, `session-${x.id}.json`), 'utf8')), store = path.join(box.home, '.vibespace/agentd/state/sessions');
    if (!cfg.spawn) throw new Error('the scene does not form: no program was started there');
    const line = J({ childPid: process.pid, cmd: [cfg.spawn.cmd, ...cfg.spawn.args], startTime: birthToken(process.pid) }), MARK = "VIBESPACE_HANDED='"; if (line.split(MARK).length !== 2) throw new Error('the scene does not form: the start line hands its names on once');
    fs.mkdirSync(store, { recursive: true }); fs.writeFileSync(path.join(store, x.id + '.json'), told ? line : line.replace(MARK, "VIBESPACE_BEFORE='")); box.heard.clear();
    fs.writeFileSync(path.join(F.buf, x.id + '.json'), J({ mode: 'chat', goal: null }));
    const file = await ends(F, hub, x); return { box, F, hub, x, cid: x.cid, file, kept: file ? fs.readFileSync(file, 'utf8') : '' };
  };
  /** the hub after its restart: another one over the same folders, that record on disk (`edit`: one of another kind; it answers bytes of its own, or null: none is there) */
  const later = (w, { edit = null, creatorMod, stays = false } = {}) => { w.box.looks = 0; if (stays) { w.hub.active.clear(); return w.hub; }   // (`stays`: this hub goes on, every window of an earlier start gone again)
    if (w.file) { const m = JSON.parse(w.kept), t = edit ? edit(m) : undefined; if (t === null) fs.rmSync(w.file, { force: true }); else fs.writeFileSync(w.file, typeof t === 'string' ? t : J(m)); } return hubOn(w.F, { over: w.box.over, creatorMod }); };
  /** what came of a start, in a line: into that run or not; whose account and which mode the window tells; what a restart of it would know; how often that machine was looked over */
  const cameOf = (w, hub, id, err) => { const s = id && hub.active.get(id); if (!s) return `${err || 'nothing'} · looks ${w.box.looks}`;
    const v = RC.runValuesOf(s) || {}, m = hub.metas.get(s.sockName) || {}; return `${s.keeperSid === w.x.id ? 'into it' : 'a start of its own'} · ${s._accountId || (s._authAtSpawn === 'remote-global' && s._valuesNotKnown !== true ? 'its login' : 'nobody')} · ${RC.modeNotRead(s) ? 'mode not known' : s._permissionMode} · a restart knows ${v.accountId || 'nobody'}${v.accountOnly === true ? ' alone' : ''} · kept ${m.accountId || '-'} ${m.valuesNotKnown} · looks ${w.box.looks}${s._argsLeftOut === true ? ` · started without them, which a restart ${v.argsLeft === true ? 'knows' : 'does not know'} and its record ${m.argsLeftOut === true ? 'keeps' : 'does not keep'}` : ''}`; };
  /** …a press on a page (`hostId` left out: the create finds the machine by itself); a reply in For you; a delivery */
  const press = async (w, data, o) => { const hub = later(w, o), sent = []; await quiet(() => hub.H.handle({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, frameOf(w.cid, { hostId: w.box.h.id, ...data }))); return cameOf(w, hub, [...hub.active.keys()][0], (sent.find((m) => m.type === 'error') || {}).code); };
  const reply = async (w, saved, o) => { const hub = later(w, o); let sock = null; const road = IR.create({ activeSessions: hub.active, discover: async () => ({ cwd: CWD, name: 'listed name', hostId: w.box.h.id }), readUserState: () => ({ sessionConfigs: { [keyOf(w.cid)]: { account: saved } } }), defaultsFor: () => ({}), log() { }, getOpenConversation: () => async (spec, by, x) => { sock = x.ws; await hub.H.handle(x.ws, spec, x.attachedSessions); } });
    const a = await quiet(() => road.reopen({ sessionKey: keyOf(w.cid) }, { by: 'human:owner' })); return cameOf(w, hub, a.ok ? a.sessionId : null, a.code || a.why) + (sock && sock._headless === true ? '' : ' · NOT a start nobody pressed'); };
  const woken = async (w, saved, o) => { const hub = later(w, o), d = await delivered(hub, w.cid, { cfg: { account: saved }, stops: true }); return cameOf(w, hub, d.id, `${d.answer.outcome} ${d.answer.code}`); };
  const INTO = (is, looks = 1) => (is === 'subscription' ? `into it · its login · mode not known · a restart knows subscription alone · kept - own-login · looks ${looks}` : `into it · ${is} · mode not known · a restart knows ${is} alone · kept ${is} true · looks ${looks}`), NO8 = 'held-running · looks 1', OWN8 = 'subscription';
  const scenes = {}; for (const [road, h] of [['a paired machine', PAIRED], ['by ssh', BYSSH]]) for (const is of ['sub-r1', OWN8]) scenes[`${road}, ${is}`] = await standing(h, is);
  for (const [name, w] of Object.entries(scenes)) {
    const is = name.endsWith(OWN8) ? OWN8 : 'sub-r1', not = is === OWN8 ? 'sub-r1' : OWN8;
    const two = { 'a Resume on a page': await press(w, { accountId: is }), 'a reply in For you': await reply(w, is) }, others = [await press(w, { accountId: not }), await reply(w, not), await press(w, { accountId: 'sub-r2' })], waits = await woken(w, is);
    ok(Object.values(two).every((s) => s === INTO(is)), `${name}: each start on the account it runs on goes into that run, by a page's Resume and by a reply in For you: the window tells who pays, never this start's mode, and its record keeps both`, two);
    ok(waits === 'refused ended_unknown · looks 0', `${name}: …a delivery starts nothing there, as before this row: how its last window ended is not known to this hub, and that machine is not even asked`, waits);
    ok(others.every((s) => s === NO8), `${name}: …a start that names another account is refused by name, as before, nothing started`, others);
  }
  const w8 = scenes['a paired machine, sub-r1'], l8 = scenes['by ssh, subscription'];
  // A DELIVERY starts a conversation again only where its record tells an end it may follow (④): here a person ended it, that end never reached the machine, and its job is allowed to wake it. It is judged on the account
  // of the saved pick: another one than that run's is refused under the code its waiting row says
  const ended8 = {}; for (const [name, h, is, not] of [['a paired machine', PAIRED, 'sub-r1', 'sub-r2'], ['by ssh', BYSSH, OWN8, 'sub-r1']]) {
    const w = ended8[name] = await standing(h, is, async (F, hub, x) => { await endOf(hub, x); return fileOf(hub, x); }), goes = await woken(w, is), no = await woken(w, not);
    ok(goes === INTO(is) && no === 'failed held-running · looks 1', `${name}: a delivery judged to be paid by the account that run is on goes into it, one judged on another is refused by name`, { goes, no });
  }
  const found = [await press(w8, { accountId: 'sub-r1', hostId: undefined }), await press(l8, { accountId: OWN8, hostId: undefined }), await press(w8, { accountId: OWN8, hostId: undefined })];
  ok(same(found, [INTO('sub-r1'), INTO(OWN8), NO8]), 'a Resume that names no machine: the create finds the machine and the run, judges it by the same word, and that machine is looked over once', found);
  // …nor an account either: it goes into the run, and the window says who pays, by the same record
  const BARE8 = { accountId: undefined, hostId: undefined }, bareIn = [await press(w8, BARE8), await press(l8, BARE8)], bareRed = await press(w8, BARE8, { creatorMod: M.load('src/ws-create.js', anchored(WC, ' data._paysThere = met.pays;', '', 'who pays is not handed on'), 'pays-dropped') });
  ok(same(bareIn, [INTO('sub-r1'), INTO(OWN8)]) && bareRed === 'into it · nobody · mode not known · a restart knows nobody · kept - true · looks 1', '…nor an account: it goes into that run, and the window says who pays. RED, the word the create heard not handed on: the window names nobody', { bareIn, bareRed });
  // …AND THAT ITS START LEFT OUT the instance's arguments that name a mode, where that same record says so (row B-4492, 主开发 r17225): its Restart leaves them out too, also before that program has named its mode
  const LEFT8 = { edit: (m) => { m.argsLeftOut = true; } }, WITHOUT8 = ' · started without them, which a restart knows and its record keeps', left8 = [await press(w8, BARE8, LEFT8), await press(l8, BARE8, LEFT8), await press(w8, { accountId: 'sub-r1' }, LEFT8), await press(w8, { accountId: undefined, heldSid: w8.x.id }, LEFT8), await press(l8, { accountId: undefined, heldSid: l8.x.id }, LEFT8)];
  const nameless8 = await press(w8, BARE8, { edit: (m) => { m.argsLeftOut = true; delete m.webuiSessionId; } }), ASKS9 = "if (data.keeperSid && await require('./server/conversation-ops.js').startLeft(", leftRed8 = await press(w8, BARE8, { ...LEFT8, creatorMod: M.load('src/ws-create.js', anchored(WC, ASKS9, ASKS9.replace('data.keeperSid', 'false'), 'that word is not asked for'), 'left-dropped') });
  ok(same(left8, ['sub-r1', OWN8, 'sub-r1', 'sub-r1', OWN8].map((is) => INTO(is) + WITHOUT8)) && nameless8 === 'into it · nobody · mode not known · a restart knows nobody alone · kept - true · looks 1' + WITHOUT8, 'a run that was started without the arguments that name a mode: its window knows it by that run\'s own record, on a paired machine as by ssh, met by a resume or by the way back; a record that names no run says that one word, and not who pays', { left8, nameless8 });
  ok(leftRed8 === INTO('sub-r1'), 'RED, that word not asked for: the window does not hold it, and a Restart before that program has named its mode has nothing to leave the instance\'s arguments out by', leftRed8);
  const heardLeft8 = []; for (const s of [{ ...w8.x.session, _argsLeftOut: true }, w8.x.session]) heardLeft8.push(await OPS.startLeft(new Map([[w8.x.id, s]]), w8.x.id, { backend: 'claude', conversationId: w8.cid }));
  ok(same(heardLeft8, [true, false]), 'a run this hub still holds, or its note of it, says the same', heardLeft8);
  // …its window alone closed while this hub goes on (its link's program ended): this hub's own note of that run says whose it is. No record is kept of such an end on another machine ⇒ not known to a later start of the hub, asked
  const shut = await standing(PAIRED, 'sub-r1', async (F, hub, x) => { OPS.noteRun(hub.active, x.id, x.session); hub.active.delete(x.id); return null; }), HERE = { stays: true };
  const four8 = [await press(shut, { accountId: 'sub-r1' }, HERE), await reply(shut, 'sub-r1', HERE), await press(shut, { accountId: OWN8 }, HERE), await press(shut, { accountId: 'sub-r1' })];
  ok(same(four8, [INTO('sub-r1'), INTO('sub-r1'), NO8, NO8]), 'its window closed by itself while the hub goes on: the hub\'s own note says the same of the run; after a restart of the hub nothing does, and the start is refused by name', four8);
  // NOT KNOWN ⇒ asked, as before: a record of an older hub, of a window that had gone into that run itself, of another run, a torn one, and none
  const UNKNOWN8 = { 'an older record': (m) => { delete m.permissionMode; }, 'a window that had gone into it': (m) => { m.valuesNotKnown = true; }, '…knowing that machine\'s own login': (m) => { m.accountId = null; m.valuesNotKnown = 'own-login'; }, 'another run\'s': (m) => { m.webuiSessionId = 'sess-9-9'; }, 'another start\'s': (m) => { m.createdAt = 1; }, 'a torn one': () => '{"webuiSessionId":', 'none': () => null };
  const unknown8 = {}; for (const [name, edit] of Object.entries(UNKNOWN8)) unknown8[name] = [await press(w8, { accountId: 'sub-r1' }, { edit }), await press(l8, { accountId: OWN8 }, { edit })];
  ok(Object.values(unknown8).flat().every((s) => s === NO8), 'where the record does not say who pays for that very run, the start is refused by name, never taken for the same account', unknown8);
  // …AN ACCOUNT THAT WAS THAT MACHINE'S OWN LOGIN AS THE RUN BEGAN (主开发 r17014): the record names it, and the program reads that machine's sign-in file, so whoever signs in there since pays and this hub hears nothing of it ⇒ not known,
  // by each of the hub's three words for that run, whether it is that machine's login still or keeps a sign-in of its own there by now. Nor by a record that names an account and not how it billed
  const linked8 = await asLogin(async () => ({ 'a paired machine': await standing(PAIRED, 'sub-r1'), 'by ssh': await standing(BYSSH, 'sub-r1'), 'its end by a person': await standing(BYSSH, 'sub-r1', async (F, hub, x) => { await endOf(hub, x); return fileOf(hub, x); }) })), says8 = Object.values(linked8).map((w) => { const m = JSON.parse(w.kept); return `${m.accountId} ${m.billingHow}`; });
  const noted8 = await asLogin(() => standing(PAIRED, 'sub-r1', async (F, hub, x) => { OPS.noteRun(hub.active, x.id, x.session); hub.active.delete(x.id); return null; })), ON8 = { accountId: 'sub-r1' }, asks8 = {}, goes8 = {};
  for (const [name, w, o] of [...Object.entries(linked8), ['the note of this hub', noted8, HERE]]) { asks8[name] = [await asLogin(() => press(w, ON8, o)), await asLogin(() => reply(w, 'sub-r1', o)), await press(w, ON8, o)]; goes8[name] = [await press(w, { accountId: OWN8 }, o), await reply(w, OWN8, o)]; }
  const how8 = (m) => { delete m.billingHow; }, bare8 = [await press(w8, ON8, { edit: how8 }), await press(l8, { accountId: OWN8 }, { edit: how8 })];
  ok(says8.every((s) => s === 'sub-r1 host-login') && Object.values(asks8).flat().every((s) => s === NO8), 'a run whose account was that machine\'s own login as it began: a start that names that account is refused by name, by a page and by a reply in For you, for the login there may be another one\'s by now', { says8, asks8 });
  ok(Object.keys(goes8).length === 4 && Object.values(goes8).flat().every((s) => s === INTO(OWN8)), '…and one that names that machine\'s own login goes in: that is the login it runs on, whoever is signed in there', goes8);
  ok(same(bare8, [NO8, INTO(OWN8)]), 'a record that names an account and does not say how its run billed: refused; one that names none is that machine\'s own login, as before', bare8);
  const rcBy8 = M.write('src/resume-continuity.js', anchored(read('src/resume-continuity.js'), "|| run.billingHow === 'host-login' ? 'subscription' : run.billingHow ? run.accountId : ''", "? 'subscription' : run.accountId", 'how the run billed is not asked'), 'how-unasked'), opsHow8 = M.write('src/server/conversation-ops.js', anchored(read('src/server/conversation-ops.js'), "require('../resume-continuity.js')", `require(${J(rcBy8)})`, 'the word over it'), 'how-unasked');
  const unasked9 = { creatorMod: M.load('src/ws-create.js', anchored(WC, "require('./server/conversation-ops.js').runPays(", `require(${J(opsHow8)}).runPays(`, 'the create over it'), 'how-unasked') }, redHow8 = [await press(linked8['a paired machine'], ON8, unasked9), await reply(linked8['by ssh'], 'sub-r1', unasked9)];
  ok(same(redHow8, [INTO('sub-r1'), INTO('sub-r1')]), 'RED, how it billed not asked: the window names an account the program there may have left, and a reply in For you starts a turn on it', redHow8);
  // a record that is there and cannot be read: refused in the same words, and the journal says which it was, by the fault's code alone
  const heard8 = async (put, w = w8, o = {}) => { later(w, o); if (put) { fs.rmSync(w.file, { force: true }); put(w.file); } const lines = [], was = console.warn; console.warn = (...a) => { const l = a.join(' '); if (l.startsWith('[session] whose account')) lines.push(l); }; try { return [await OPS.runPays(new Map(), w.x.id, { backend: 'claude', conversationId: w.cid }), ...lines]; } finally { console.warn = was; fs.rmSync(w.file, { recursive: true, force: true }); } };
  const unread9 = [await heard8((f) => fs.mkdirSync(f)), await heard8((f) => fs.writeFileSync(f, '{"webuiSessionId":')), await heard8(() => { })], LINE8 = (code) => `[session] whose account the run ${w8.x.id} is on is not known here: what a start of this hub kept of it could not be read (${code})`;
  const w9 = ended8['a paired machine'], torn9 = await heard8(null, w9, { edit: () => '{"webuiSessionId":' });
  ok(same(unread9, [['', LINE8('EISDIR')], ['', LINE8('SyntaxError')], ['']]) && same(torn9, ['', `[session] whose account the run ${w9.x.id} is on is not known here: its record could not be read (SyntaxError)`]), 'a record that is there and cannot be read is said in the journal by its fault\'s code, a torn one too, whether a start of this hub kept it or the end of its window; where there is none, nothing is', { unread9, torn9 });
  // a start that went into a run began no program: what this start would have done with the person's own settings file is not said of it, on either road
  const dialBy9 = M.write('src/spawn/dial.js', anchored(read('src/spawn/dial.js'), 'dialKeeperSid = data.keeperSid = run.sid;', 'dialKeeperSid = run.sid;', 'the create is not told that it went in'), 'into-untold'), indexBy9 = M.write('src/spawn/index.js', anchored(read('src/spawn/index.js'), "require('./dial')", `require(${J(dialBy9)})`, 'the roads over it'), 'into-untold');
  const told8 = async (w, creatorMod) => { const keys = []; w.box.over.serverNotice = (key) => { keys.push(String(key).replace(/-sess-.*$/, '')); return 1; }; try { return [(await press(w, { ...ON8, extraArgs: '--settings /home/u/own.json' }, { creatorMod })).split(' · ')[0], ...keys.filter((k) => k.startsWith('settings-file-'))]; } finally { delete w.box.over.serverNotice; } };
  const quiet9 = [await told8(w8), await told8(scenes['by ssh, sub-r1'])], redTold9 = await told8(w8, M.load('src/ws-create.js', anchored(WC, "require('./spawn')", `require(${J(indexBy9)})`, 'the create over them'), 'into-untold'));
  ok(same(quiet9, [['into it'], ['into it']]) && same(redTold9, ['into it', 'settings-file-billingUnread']), 'a start that went into a run says nothing of a settings file set aside, on a paired machine as by ssh. RED, the create of a paired one not told that it went in: it says so, of a program it never started', { quiet9, redTold9 });
  // A CONVERSATION WITH NO ACCOUNT SAVED THAT LAST RAN ON ONE WHICH WAS REMOVED SINCE gives way to the default (row B-a2bc), here, where no sign-in is sent to another machine, its machine's own login; that is said once a program of this start runs there: never of a start that went into the run
  // still standing there (its window says who pays), nor of one that was refused. → what came of a Resume that names the removed one, then what was said of it
  const GONE9 = 'sub-r9', gone9 = async (w, creatorMod, hosts = w.box.over.hosts) => { const said = [], was = { ...w.box.over };
    Object.assign(w.box.over, { hosts, accounts: { ...seats, resolveForSpawn: (id) => { if (id === GONE9) throw new Error('unknown account: ' + id); return seats.resolveForSpawn(id); } }, serverNotice: (key, text, o) => { if (String(key).startsWith('resume-acct-gone-')) { const p = (o && o.i18n && o.i18n.params) || {}, key9 = o && o.i18n && o.i18n.key; said.push([RC.RAN_GONE, RC.RAN_GONE_ON].includes(key9) && text === key9.replace(/\{(\w+)\}/g, (m, k) => p[k]) ? p.account || 'its machine\'s own login' : text); } return 1; } });
    try { return [(await press(w, { accountId: GONE9, savedPicks: { permission: '', effort: '', account: '' } }, { creatorMod })).split(' · ').slice(0, 2).join(' · '), ...said]; } finally { delete w.box.over.serverNotice; Object.assign(w.box.over, was); } };
  const empty9 = (h) => ({ box: machineOf(h), F: folders(), cid: CID(), x: { id: 'sess-0-0' }, file: null, kept: '' }), mute9 = (w) => new Proxy(w.box.over.hosts, { get: (t, k) => (k === 'findKeeperFor' ? async () => ({ error: true, reason: 'no answer' }) : t[k]) });
  const three9 = async (h, mod) => { const stands = scenes[h === PAIRED ? 'a paired machine, sub-r1' : 'by ssh, sub-r1'], none = empty9(h), dumb = empty9(h); return [await gone9(stands, mod), await gone9(none, mod), await gone9(dumb, mod, mute9(dumb))]; };
  const GIVES9 = [['into it · sub-r1'], ['a start of its own · its login', 'its machine\'s own login'], ['keeper-probe-failed · looks 0']], gives9 = [await three9(PAIRED), await three9(BYSSH)];
  ok(gives9.every((x) => same(x, GIVES9)), 'a Resume of a conversation whose last account was removed, none saved: where nothing of it runs there it starts on that machine\'s own login, and that is said; one that goes into the run there says nothing of the kind, nor one that is refused; on a paired machine as by ssh', gives9);
  // …where sign-ins may be sent to other machines (the setting) it is the default that is asked, by its own rules: a paired machine, whose road sends none, refuses it by its name
  on8.sends = true; const dark9 = await gone9(empty9(PAIRED)), asis9 = await gone9(empty9(PAIRED), M.load('src/ws-create.js', anchored(WC, "require('./server/fork-start.js').removedNow(data.accountId, backend, accounts) && ", 'false && ', 'a removed one is nobody\'s to notice'), 'gone-as-was')); on8.sends = undefined;
  ok(same(dark9, ['paired_login · looks 0']) && same(asis9, GIVES9[1]), '…with the setting on that sends sign-ins to other machines, the default account is what it starts on, or, on a paired machine, is refused by. RED, as it was: that machine\'s own login pays, past the default', { dark9, asis9 });
  const always9 = await three9(PAIRED, M.load('src/ws-create.js', anchored(WC, 'if (ranGone && !data.keeperSid) {', 'if (ranGone) {', 'said of a run it went into'), 'gone-of-a-run')), early9 = await three9(BYSSH, M.load('src/ws-create.js', anchored(WC, 'ranGone = String(data.accountId); data.accountId = null; }', "serverNotice?.('resume-acct-gone-early', 'said before the start'); data.accountId = null; }", 'said before the start'), 'gone-early'));
  ok(same(always9, [[...GIVES9[0], 'Seat sub-r1'], GIVES9[1], GIVES9[2]]) && early9.every((x) => x[1] === 'said before the start'), 'RED, said whatever came of it: a chat that went into a run still standing there is told as of a start on its account. RED, said before the start, as the release: one that was refused is told so too', { always9, early9 });
  // BACK INTO THAT RUN BY A PRESS THAT NAMES IT, or by a resume that names no account (主开发 r17050): the window says who pays, by the same record, and the page's Restart of that window, nothing saved with the conversation, stays on it.
  // → what came of the one, then of the other, and which account that Restart asked this hub for. The page ends the run first: here this hub's note of it, as its own end writes it. A Restart that names no account asks for this hub's
  // default one: where sign-ins may be sent to other machines (the setting, on in the paired scenes) that is what it is started on or refused by; else (by ssh here) it starts on that machine's own login
  const backAnd = async (w, way = { heldSid: w.x.id }, o) => { const hub = later(w, o), sent = [], codeOf = () => (sent.filter((m) => m.type === 'error').pop() || {}).code, go = (data) => quiet(() => hub.H.handle({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, frameOf(w.cid, { hostId: w.box.h.id, accountId: undefined, ...data })));
    await go(way); const id = [...hub.active.keys()][0], went = cameOf(w, hub, id, codeOf()); if (!id) return [went];
    OPS.noteRun(hub.active, id, hub.active.get(id)); hub.active.delete(id); took8.length = w.box.looks = 0; on8.sends = w.box.h === PAIRED; await go({ endHeld: true, permissionMode: undefined, effort: undefined, restartOf: { run: id, states: [] } });
    on8.sends = undefined; return [went, cameOf(w, hub, [...hub.active.keys()][0], codeOf()).split(' · ').slice(0, 2).join(' · '), [...new Set(took8)].join()]; };
  const STAYS8 = (is) => [INTO(is), `a start of its own · ${is === OWN8 ? 'its login' : is}`, is], LOST8 = ['into it · nobody · mode not known · a restart knows nobody · kept - true · looks 1', 'paired_login · looks 0', 'the default'], MOVED8 = [LOST8[0], 'a start of its own · its login', 'the default'], PLAIN8 = {};
  const back8 = {}; for (const [name, w, is] of [...Object.entries(scenes).map(([n, w]) => [n, w, n.endsWith(OWN8) ? OWN8 : 'sub-r1']), ...['a paired machine', 'by ssh'].map((n) => [`${n}, its login as it began`, linked8[n], OWN8])]) back8[name] = [is, await backAnd(w), await backAnd(w, PLAIN8)];
  ok(Object.keys(back8).length === 6 && Object.values(back8).every(([is, ...ways]) => ways.every((x) => same(x, STAYS8(is)))), 'back into that run by its way back, or by a resume that names no account: the window says who pays, by that run\'s own record (an account; that machine\'s own login; an account that was just that login as the run began), and a Restart of it stays there', back8);
  const lost8 = [await backAnd(w8, undefined, { edit: () => null }), await backAnd(w8, undefined, { edit: how8 })], moved8 = await backAnd(scenes['by ssh, sub-r1'], undefined, { edit: () => null });
  ok(lost8.every((x) => same(x, LOST8)) && same(moved8, MOVED8), '…where no record says it, or not how that run billed, that stays not known: the window names nobody, and with nothing saved a Restart asks for this hub\'s default account, as any Resume: refused by its name where it has no sign-in to use there, or, where none is sent to other machines, that machine\'s own login', { lost8, moved8 });
  // RED: asked only of a start that names an account, as it was; the login a run began on told as not known
  const lineAsk8 = M.write('src/spawn/line.js', anchored(read('src/spawn/line.js'), "!k.part && typeof runPays === 'function'", "!k.part && !goesInto(data) && typeof runPays === 'function'", 'the way back does not ask'), 'way-unasked'), dialAsk8 = M.write('src/spawn/dial.js', anchored(read('src/spawn/dial.js'), "require('./line.js')", `require(${J(lineAsk8)})`, 'the paired road over it'), 'way-unasked');
  const indexAsk8 = M.write('src/spawn/index.js', anchored(read('src/spawn/index.js'), "require('./dial')", `require(${J(dialAsk8)})`, 'the roads over it'), 'way-unasked'), unaskedWay8 = { creatorMod: M.load('src/ws-create.js', anchored(WC, "require('./spawn')", `require(${J(indexAsk8)})`, 'the create over them'), 'way-unasked') };
  const pw8 = [w8, scenes['a paired machine, subscription'], linked8['a paired machine']], redWay8 = []; for (const w of pw8) redWay8.push(await backAnd(w, undefined, unaskedWay8), await backAnd(w, PLAIN8, unaskedWay8));
  ok(redWay8.length === 6 && redWay8.every((x) => same(x, LOST8)), 'RED, who pays asked only of a start that names an account: each of the three windows names nobody, and its Restart asks for this hub\'s default account and not for the one that run was on', redWay8);
  const rcOwn8 = M.write('src/resume-continuity.js', anchored(read('src/resume-continuity.js'), "!run.accountId || run.billingHow === 'host-login' ? 'subscription' : run.billingHow ? run.accountId : ''", "!run.accountId ? 'subscription' : run.billingHow && run.billingHow !== 'host-login' ? run.accountId : ''", 'the login it began on told as not known'), 'login-unsaid'), opsOwn8 = M.write('src/server/conversation-ops.js', anchored(read('src/server/conversation-ops.js'), "require('../resume-continuity.js')", `require(${J(rcOwn8)})`, 'the word over it'), 'login-unsaid');
  const redOwn8 = await backAnd(linked8['a paired machine'], undefined, { creatorMod: M.load('src/ws-create.js', anchored(WC, "require('./server/conversation-ops.js').runPays(", `require(${J(opsOwn8)}).runPays(`, 'the create over it'), 'login-unsaid') });
  ok(same(redOwn8, LOST8), 'RED, the login a run began on told as not known: its window names nobody, and its Restart asks for this hub\'s default account', redOwn8);
  // THAT MACHINE'S OWN RECORD OF THE RUN SAYS WHOSE LOGIN IT IS ON (主开发 r16850): asked first, and enough where this hub kept nothing, or something else; the record of this hub is asked where it does not say (all of the above)
  const spoke8 = {}, spoken = {}; for (const [name, h, is, not] of [['a paired machine', PAIRED, 'sub-b1', OWN8], ['by ssh', BYSSH, OWN8, 'sub-b1']]) {
    const w = await standing(h, is, down, { told: true }), none = { edit: () => null }, wrong = { edit: (m) => { m.accountId = not === OWN8 ? null : not; if (not === OWN8) delete m.billingHow; else m.billingHow = 'host-held'; } }; spoken[name] = [w, wrong];
    spoke8[name] = [await press(w, { accountId: is }, none), await reply(w, is, none), await press(w, { accountId: is }, wrong), await press(w, { accountId: not }, wrong), await press(w, { accountId: not }, none)];
    ok(same(spoke8[name], [INTO(is), INTO(is), INTO(is), NO8, NO8]), `${name}: the machine's own record says it: gone into with no record kept here, and over one that says another account; a start on that other account is refused, whatever the record here says`, spoke8[name]);
  }
  const lineBy16 = M.write('src/spawn/line.js', anchored(read('src/spawn/line.js'), ' && !saidThere(runFor(k, data))', '', "this hub's record asked first"), 'hub-first'), sshBy16 = M.write('src/spawn/ssh.js', anchored(read('src/spawn/ssh.js'), "require('./line.js')", `require(${J(lineBy16)})`, 'the ssh road over it'), 'hub-first'), indexBy16 = M.write('src/spawn/index.js', anchored(read('src/spawn/index.js'), "require('./ssh')", `require(${J(sshBy16)})`, 'the roads over it'), 'hub-first');
  const [w16, wrong16] = spoken['by ssh'], red16 = await press(w16, { accountId: 'sub-b1' }, { ...wrong16, creatorMod: M.load('src/ws-create.js', anchored(WC, "require('./spawn')", `require(${J(indexBy16)})`, 'the create over them'), 'hub-first') });
  ok(red16 === INTO('sub-b1'), "RED, this hub's record asked first and laid over that machine's word: a start on the account the record here names goes into a run that the machine says is on its own login", red16);
  // …AND WHAT ITS START LEFT OUT IS ASKED FOR BY ITSELF (row B-4492): where that machine says who pays, this hub's record is not asked for that, and the window that goes in still knows it
  const PAYS9 = "const runPays = (sid) => require('./server/conversation-ops.js')", WITH9 = anchored(anchored(WC, PAYS9, "const runPays = (sid) => (data._opened = true, require('./server/conversation-ops.js'))", 'who pays is asked here'), ASKS9, ASKS9.replace('data.keeperSid', 'data._opened'), '…and the word on the way of it');
  const told9 = spoken['a paired machine'][0], leftThere9 = await press(told9, { accountId: undefined }, LEFT8), leftThereRed9 = await press(told9, { accountId: undefined }, { ...LEFT8, creatorMod: M.load('src/ws-create.js', WITH9, 'on-the-way-told') });
  ok(leftThere9 === INTO('sub-b1') + WITHOUT8, "that machine's own record says who pays: the word that its start left the instance's arguments out is asked for all the same, and the window knows it", leftThere9);
  ok(leftThereRed9 === INTO('sub-b1'), 'RED, that word heard on the way of who pays (a copy): lost where that machine says it, and a Restart takes the instance\'s arguments again', leftThereRed9);
  // AN ACCOUNT THIS HUB HAS NOT, named by that machine's record: the run is another hub's, on a machine that both reach. Nobody is told as who pays, and a Restart goes as one of a run nobody knows. One that was here and is removed since
  // (this hub's own record of the run names it) is told as before, and a list that is not read just now takes nothing away
  const wa = spoken['a paired machine'][0], gone8 = { ...seats, get: (id) => (id === 'sub-b1' ? null : seats.get(id)) }, over8 = async (accounts, f) => { const was = wa.box.over.accounts; wa.box.over.accounts = accounts; try { return await f(); } finally { wa.box.over.accounts = was; } }, NONE8 = { edit: () => null };
  const alien8 = await over8(gone8, async () => [await backAnd(wa, undefined, NONE8), await backAnd(wa, PLAIN8, NONE8)]), removed8 = await over8(gone8, () => press(wa, { accountId: undefined })), dim8 = await over8({ ...gone8, held: () => ({ code: 'unread' }) }, () => press(wa, { accountId: undefined }, NONE8));
  const alienRed = await over8(gone8, () => backAnd(wa, PLAIN8, { ...NONE8, creatorMod: M.load('src/ws-create.js', anchored(WC, ' && !(accounts?.get?.(payer)', ' && false && !(accounts?.get?.(payer)', 'an account of another hub taken as one of here'), 'alien-kept') }));
  ok(alien8.every((x) => same(x, LOST8)) && removed8 === INTO('sub-b1') && dim8 === INTO('sub-b1'), 'a run on an account this hub has not (another hub\'s, on a machine both reach): the window names nobody, and with nothing saved its Restart asks for this hub\'s default account; one removed here since, and one while the accounts list is not read, is told as that machine says it', { alien8, removed8, dim8 });
  ok(same(alienRed, [INTO('sub-b1'), ...LOST8.slice(1)]), 'RED, that account taken as one of here: the window tells it as who pays (its Restart goes on this hub\'s default account all the same, as one whose account was removed: row B-a2bc)', alienRed);
  // a run that its card names (`keeperSid`), entered with no look and no account: this hub's own record of that run says who pays (主开发 r17050)
  const CARD8 = (w) => ({ accountId: undefined, keeperSid: w.x.id, keeperKind: 'agentd' }), byCard8 = [await press(w8, CARD8(w8)), await press(l8, CARD8(l8)), await press(w8, CARD8(w8), { edit: () => null })];
  const cardRed8 = await press(w8, CARD8(w8), { creatorMod: M.load('src/ws-create.js', anchored(WC, 'if (data.keeperSid && !data._wentInto) data._paysThere = await runPays(data.keeperSid);', '', 'the record not asked for a run a card named'), 'card-unasked') });
  ok(same(byCard8, [INTO('sub-r1', 0), INTO(OWN8, 0), 'into it · nobody · mode not known · a restart knows nobody · kept - true · looks 0']) && cardRed8 === byCard8[2], 'a run entered by its card, with no look: the window says who pays by this hub\'s record of that run, and that nobody knows where there is none. RED, the record not asked: nobody, though it says it', { byCard8, cardRed8 });
  // a frame names the run and says of itself whose that is: not believed
  const SAYS8 = { accountId: OWN8, keeperSid: w8.x.id, _paysThere: OWN8, _wentInto: true }, said8 = await press(w8, SAYS8), heeded = await press(w8, SAYS8, { creatorMod: M.load('src/ws-create.js', anchored(WC, 'delete data._wentInto; delete data._endsRun; delete data._loginSaid; delete data._paysThere;', 'delete data._endsRun; delete data._loginSaid;', 'a frame\'s own words stand'), 'frame-believed') });
  ok(said8 === NO8 && heeded.startsWith('into it · its login · '), 'a frame that names the run and says of itself whose that is: not believed. RED, its words left standing: the window opens on that machine\'s own login, over a run that an account pays', { said8, heeded });
  // RED: the record a start of the hub keeps of such a run is not asked for (this commit's own first form)
  const opsBy8 = M.write('src/server/conversation-ops.js', anchored(read('src/server/conversation-ops.js'), ' || said(await BOOT.leftRunOf(id))', '', 'the orphan not asked for'), 'orphan-unread'), unasked8 = { creatorMod: M.load('src/ws-create.js', anchored(WC, "require('./server/conversation-ops.js').runPays(", `require(${J(opsBy8)}).runPays(`, 'the create over it'), 'orphan-unread') };
  const unread8 = [await press(w8, { accountId: 'sub-r1' }, unasked8), await reply(l8, OWN8, unasked8), await press(ended8['a paired machine'], { accountId: 'sub-r1' }, unasked8)]; ok(same(unread8, [NO8, NO8, INTO('sub-r1')]), 'RED, the record this hub\'s own start kept not asked for: after its machine went down no start knows whose that run is, and a reply in For you stops', unread8);
  // RED: the run compared with the pick that is saved with the conversation, for every road reads the pick from there
  const lineBy8 = M.write('src/spawn/line.js', anchored(read('src/spawn/line.js'), '(await runPays(runFor(k, data).sid)) || \'\'', 'data.accountId', 'the start compared with its own pick'), 'by-the-pick'), dialBy8 = M.write('src/spawn/dial.js', anchored(read('src/spawn/dial.js'), "require('./line.js')", `require(${J(lineBy8)})`, 'the paired road over it'), 'by-the-pick');
  const indexBy8 = M.write('src/spawn/index.js', anchored(read('src/spawn/index.js'), "require('./dial')", `require(${J(dialBy8)})`, 'the roads over it'), 'by-the-pick'), pickBy8 = M.load('src/ws-create.js', anchored(WC, "require('./spawn')", `require(${J(indexBy8)})`, 'the create over them'), 'by-the-pick');
  const red8 = await reply(w8, OWN8, { creatorMod: pickBy8 }); ok(red8 === INTO(OWN8), 'RED, the start compared with the pick saved with the conversation: a reply in For you opens a window that names that machine\'s own login, on a run that an account pays', red8);
  const twice8 = await press(w8, { accountId: 'sub-r1', hostId: undefined }, { creatorMod: M.load('src/ws-create.js', anchored(WC, 'data.keeperSid && data._paysThere !== data.accountId) {', 'data.keeperSid) {', 'the run found is let go again'), 'found-let-go') }); ok(twice8 === INTO('sub-r1', 2), 'RED, the run the create found let go again: that machine is looked over twice', twice8);
}

say('— ⑤ THE PURE ROWS');
{
  const RC_REL = 'src/resume-continuity.js', src = read(RC_REL);
  const run = { backend: 'claude', claudeSessionId: 'c-1', backendSessionId: 'c-1', _permissionMode: null, _effort: 'low', _accountId: null, name: 'Session 3', _startedByKey: true, _poolFallback: { savedModel: '' } };
  const rec = (o = {}) => ({ webuiSessionId: 'sess-7-1000', createdAt: 1005, backend: 'claude', claudeSessionId: 'c-1', backendSessionId: 'c-1', name: 'Session 3', accountId: null, ...RC.keptRunFacts(run), ...o }), OF = { id: 'sess-7-1000', at: 1005 };
  const rows = (R) => ({
    'its id and its start: taken, a run that named no mode as that': same(R.keptRunValues(rec(), OF).run, R.runValuesOf(run)) && R.keptRunValues(rec(), OF).run.permission === null,
    'no start named by the one who asks: the one its id was given with is not after the record\'s': !!R.keptRunValues(rec(), { id: OF.id }).run && R.keptRunValues(rec({ createdAt: 999 }), { id: OF.id }).run === null,
    'another id': R.keptRunValues(rec({ webuiSessionId: 'sess-8-1000' }), OF).run === null,
    'no id, said as that': /which run it is of/.test(R.keptRunValues(rec({ webuiSessionId: undefined }), OF).why || ''),
    'another start': [1006, null].every((createdAt) => R.keptRunValues(rec({ createdAt }), OF).run === null),
    'no start named, an id that says none': R.keptRunValues(rec({ webuiSessionId: 'web-1' }), { id: 'web-1' }).run === null,
    'one that does not say what it ran with': R.keptRunValues((({ permissionMode, ...m }) => m)(rec()), OF).run === null,
    'none, or not a record': [null, undefined, 'x'].every((m) => R.keptRunValues(m, OF).run === null),
  });
  for (const [name, yes] of Object.entries(rows(RC))) ok(yes === true, `keptRunValues: ${name}`);
  const red = (from, to, tag, row) => { const got = rows(M.load(RC_REL, anchored(src, from, to, tag), tag)); ok(got[row] === false && Object.entries(got).filter(([, v]) => v !== true).length === 1, `RED, a reader without that look: ${row}`, got); };
  red("  if (meta.webuiSessionId !== id) return { run: null, why: 'the record kept is another run\\'s' };", '', 'id-unread', 'another id');
  red("  if (!meta.webuiSessionId) return no('its record does not say which run it is of');\n", '', 'no-id-unsaid', 'no id, said as that');
  red('(at ? made !== at : !minted || made < minted)', '(at ? false : !minted || made < minted)', 'start-unread', 'another start');
  red('!minted || made < minted)', '!minted)', 'mint-unread', 'no start named by the one who asks: the one its id was given with is not after the record\'s');
  red('!minted || made < minted)', 'made < minted)', 'no-mint-taken', 'no start named, an id that says none');
  red("  if (!('permissionMode' in meta)) return no('its record does not say what it ran with');", '', 'older-taken', 'one that does not say what it ran with');
  ok(same(RC.keptRunFacts({ ...run, _metaUnread: { sock: 'cw-1' } }), {}), 'a run whose own record the hub could not read: its end keeps no value of it');
  // …AND NO FIELD OF IT AT ALL, NEVER AN EMPTY ONE (主开发 r16630 (5), r16636 (a)): the unit of a key's resume wrote the same fact as one field that is always there. With both lines, a run whose own
  // record could not be read keeps it at null, and each reader of a kept record takes «none was named» for «not known»: the restart nobody pressed, and the resume by a key
  const BREL = 'src/server/boot-restore.js', LREL = 'src/server/resume-line.js', SPREAD = "    ...require('../resume-continuity.js').keptRunFacts(s),";
  const ended = { backend: 'claude', claudeSessionId: 'c-1', backendSessionId: 'c-1', mode: 'chat', createdAt: OF.at }, unread = { ...ended, _metaUnread: { sock: 'cw-7-1000' } };
  const told = (s, B = BR, L = RL) => { const meta = B.keptMetaOfSession(s, OF.id), k = RC.keptRunValues(meta, OF); return { field: 'permissionMode' in meta, restart: k.run ? k.run.permission : k.why, resume: L.keptFacts({ meta }).permission }; };
  const alwaysThere = M.load(BREL, anchored(read(BREL), SPREAD, `    permissionMode: s._permissionMode || null,\n${SPREAD}`, 'one field always there'), 'field-always'), NOT_SAID = 'its record does not say what it ran with';
  ok(same([told(unread), told(unread, alwaysThere)], [{ field: false, restart: NOT_SAID, resume: null }, { field: true, restart: null, resume: '' }]),
    'its record has no field for the mode, and each reader of a kept record says «not known»: a restart\'s, and the one a key\'s resume is judged by. RED, one field always there beside what a run that was read gives: both take it that none was named', [told(unread), told(unread, alwaysThere)]);
  // THE SAME RECORD, TWO QUESTIONS (主开发 r16636 (b)): a run that brought its conversation back with no mode named, and ended before its program said one. A restart asks what that START named: none, and it names
  // none again, so the program does what it did for that run. A key's resume must be able to say which mode it will run in: nobody read it, so that is not known, never «none was named»
  const back = { ...ended, _openedMode: { named: null, is: null, unsaid: true } }, first = { ...ended, _openedMode: { named: '', is: null } }, UNSAID = ' && !(m.openedMode && m.openedMode.unsaid)';
  const oneWord = M.load(LREL, anchored(read(LREL), UNSAID, '', 'unsaid read as none'), 'unsaid-is-none');
  ok(same([told(back), told(first)].map((t) => [t.restart, t.resume]), [[null, null], [null, '']]) && told(back, BR, oneWord).resume === '',
    'a run brought back with no mode named whose program had not said one: a restart names none again, a key\'s resume says «not known»; an opening that named none is «none» for both. RED, a reader that takes the first for the second: the key\'s judge would read a mode nobody read', [told(back), told(first), told(back, BR, oneWord)]);
  const SAID = (ask, o = {}, d = {}) => { const c = RC.restartCarry({ backend: 'claude', resumeId: 'c-1', restartOf: { run: 'w-1', states: ['account'], alone: true, ...ask }, ...d }, null, { accounts: true, ...o }); return `${c.loginSaid} ${c.data.accountId || '-'}`; };
  ok(same([SAID({}), SAID({}, {}, { accountId: 'sub-a1' }), SAID({ alone: undefined }), SAID({ states: [] }), SAID({}, { bound: true }), SAID({}, { accounts: false })], ['true subscription', 'false -', 'false -', 'false -', 'false -', 'false -']),
    'this machine\'s own login is laid, and said to be nobody\'s pick, only where nobody pressed, the account is stated and none is named; never for a conversation that lives in one account\'s store, never where the harness has no accounts');
  const A = (byKey, opened, extraArgs = SKIP) => { const c = RC.restartCarry({ backend: 'claude', resumeId: 'c-1', extraArgs, restartOf: { run: 'w-1', states: [] } }, byKey === undefined ? null : { ...RC.runValuesOf(run), byKey }, { strictest: 'default', accounts: true, ...(opened === undefined ? {} : { keyOpened: () => opened }) }); return `${'extraArgs' in c.data ? 'none' : 'kept'} ${c.byKey} ${c.from.args || '-'}`; };
  ok(same([A(true), A(false), A(false, true), A(null, true), A(null, false), A(null, null), A(null), A(undefined, false), A(undefined, null), A(true, undefined, '')], ['none true key', 'kept false -', 'kept false -', 'none true key', 'kept false -', 'none null not-known', 'none null not-known', 'kept false -', 'none null not-known', 'kept true -']),
    'who started it: the run\'s note first, then the keys\' list, else not known; the arguments go only where it is no key\'s (none to go: nothing said)');
}
say('— ⑥ WHAT ITS START STILL OWES ITS TASK GROUPS goes on with a restart (row B-16eb)');
{
  const TWO = ['T-251223-one', 'T-251223-two'], LAYS = '          if (carry && carry.owes) Object.assign(session, startGoesOn({ ...carry.owes, groups: [...new Set([...carry.owes.groups, ...spawnGroups])] }));', BREL = 'src/server/boot-restore.js', FACTS = "    ...require('../resume-continuity.js').keptRunFacts(s),";
  /** a conversation begun in a window opened into two groups, restarted by a page before they had it; `twice`: over a restart of the hub, by its kept record. `lists`: the groups the page's list has it in already, `owed`: what its start still owes then, `known`: what is known of whose conversation it is */
  const goes = async ({ twice = false, creatorMod, settled = false, lists = [], owed = null, known = null } = {}) => {
    const F = folders(), hub = hubOn(F, { creatorMod }), cid = CID(), first = await hub.H.create({ ...frameOf(cid), resume: undefined, resumeId: undefined, taskIds: TWO });
    if (!first.session) throw new Error('the scene does not form: ' + first.errs.join(' | '));
    const s = first.session; s.claudeSessionId = s.backendSessionId = cid; if (settled) s._birthBind = null; if (owed) s._birthBind = { groupId: owed[0], groupIds: owed, by: null }; if (known) Object.assign(s, known(cid));
    const r = await restarted(hub, { ...first, cid }, twice ? () => hubOn(F, { creatorMod }) : hub, { lists }), y = await r.go(), t = y.session, own = { asked: s._startAskedAt || s.createdAt, began: s.createdAt };
    const meta = [...hub.metas.values()].filter((m) => m.webuiSessionId === y.id).pop() || null; const then = (t._birthBind || {}).start;
    return { named: !!(r.frame.taskIds || r.frame.taskId), owes: t._birthBind && t._birthBind.groupIds, start: !!then && then.began === own.began && (twice || then.asked === own.asked), not: (t._begunNot || {}).why || null, own: t._begunId === cid, groups: [...(t._initialGroupIds || [])].sort(), meta: twice ? null : meta && (meta.startOwes || {}).groupIds };
  };
  const want = { named: false, owes: TWO, start: true, not: null, own: false, groups: TWO, meta: TWO };
  const now = await goes(), again = await goes({ twice: true }), settled = await goes({ settled: true });
  ok(same(now, want), 'a page\'s restart names no group where none lists the conversation; what the start of the run it names still owes goes on with the new one, with that start\'s own times, and stands in its record', now);
  ok(same({ ...again, meta: TWO }, want), '…over a restart of the hub too, off that run\'s kept record', again);
  ok(settled.owes === null && settled.not === 'resumed' && settled.groups.length === 0, '…and a start that owes nothing any more leaves a plain resume (CONTROL)', settled);
  /** …and by the record alone, as the copy `B` of its writer leaves it: what it holds for a restart over the hub's (how many groups are owed, whose the conversation is known to be) */
  const kept = async (B = BR, known = () => ({})) => {
    const cid = CID(), x = await hubOn(folders()).H.create({ ...frameOf(cid), resume: undefined, resumeId: undefined, taskIds: TWO }), s = x.session; s.claudeSessionId = s.backendSessionId = cid; Object.assign(s, known(cid));
    const k = RC.keptRunValues(JSON.parse(J(B.keptMetaOfSession(s, x.id))), { id: x.id, at: s.createdAt }).run, o = k && k.owes; return k ? o && [o.mark.groupIds.length, (o.begunNot || {}).why || null, o.begunId === cid] : 'no run';
  }, recordWith = (more, why, tag) => M.load(BREL, anchored(read(BREL), FACTS, `${FACTS} ${more}`, why), tag);
  const red = await goes({ creatorMod: M.load('src/ws-create.js', anchored(WC, LAYS, '          ', 'the debt ends with its window'), 'owes-nothing') }), told = await kept(), untold = await kept(recordWith('startOwes: undefined,', 'the kept record says nothing of it', 'kept-owes-nothing'));
  ok(red.owes === null && red.not === 'resumed' && same(told, [2, null, false]) && untold === null, 'RED (the debt ends with its window; the kept record says nothing of it): the restarted conversation is a plain resume, in none of the groups it was started in', { red, told, untold });
  // …a person put it in ONE of them by hand meanwhile, or in a third: the page's restart names that group, and the other is owed still
  const NAMES = M.load('src/ws-create.js', anchored(WC, LAYS, LAYS.replace('if (carry && carry.owes)', 'if (carry && carry.owes && !spawnGroups.length)'), 'a group the frame names takes the place of the debt'), 'named-instead');
  const byHand = { lists: [TWO[0]], owed: [TWO[1]] }, third = { lists: ['T-251223-three'] };
  const one = await goes(byHand), oneOver = await goes({ ...byHand, twice: true }), other = await goes(third), oneRed = await goes({ ...byHand, creatorMod: NAMES }), otherRed = await goes({ ...third, creatorMod: NAMES });
  ok(same(one, { ...want, named: true, owes: [TWO[1]], meta: [TWO[1]] }) && same({ ...oneOver, meta: [TWO[1]] }, one) && same(other, { ...want, named: true, groups: [...TWO, 'T-251223-three'].sort() }), 'a restart of a conversation a group lists already names that group: what is owed to the others stands, over a restart of the hub too', { one, oneOver, other });
  ok(!(oneRed.owes || []).includes(TWO[1]) && !(otherRed.owes || []).includes(TWO[0]) && oneRed.not === 'resumed', 'RED (a group the frame names takes the place of the debt): the other group is owed nothing any more', { oneRed, otherRed });
  // …and what is known of whose conversation it is goes along: an older one brought back in the window stays that, one proven its own is not asked again
  const OLDER = { known: (c) => ({ _begunNot: { id: c, is: 'older', why: 'before', groups: [] } }) }, PROVEN = { known: (c) => ({ _begunId: c }) };
  const DROPS = M.load('src/ws-create.js', anchored(WC, LAYS, LAYS.replace(' }));', ' }), { _begunNot: null, _begunId: null });'), 'the debt goes on, whose it is does not'), 'whose-it-is-lost'), KEPT = recordWith('begunNot: undefined, begunId: undefined,', 'the kept record does not say whose it is', 'kept-not-whose');
  const whose = async (o) => { const a = await goes({ ...OLDER, ...o }), b = await goes({ ...PROVEN, ...o }); return [a.owes && a.owes.length, a.not, a.own, b.owes && b.owes.length, b.not, b.own]; }, KNOWN = [2, 'before', false, 2, null, true], LOST = [2, null, false, 2, null, false];
  const live = await whose({}), later = await whose({ twice: true }), liveRed = await whose({ creatorMod: DROPS }), record = [...await kept(BR, OLDER.known), ...await kept(BR, PROVEN.known)], recordRed = [...await kept(KEPT, OLDER.known), ...await kept(KEPT, PROVEN.known)];
  ok(same(live, KNOWN) && same(later, KNOWN) && same(liveRed, LOST) && same(record, KNOWN) && same(recordRed, LOST), 'what is known of whose conversation it is goes on with the debt, live and over a restart of the hub (RED, either road drops it: an older one would be asked again, and count meanwhile)', { live, later, liveRed, record, recordRed });
  // …THE RAW COPY OF ITS LIVE RECORD, all that is left of a run where the hub's own machine went down (boot-restore copies it; a delivery's start asks it): no end wrote anything into that one, so each value is read as the create and the hub's own patches left it
  const inTwo = async (cid) => { const hub = hubOn(folders()), x = await hub.H.create({ ...frameOf(cid), resume: undefined, resumeId: undefined, taskIds: TWO }); if (!x.session) throw new Error('the scene does not form: ' + x.errs.join(' | ')); return { hub, x }; };
  const cidR = CID(), { hub: hubR, x: xR } = await inTwo(cidR), RCREL = 'src/resume-continuity.js', LIVE = { ...hubR.metas.get(xR.session.sockName), claudeSessionId: cidR, backendSessionId: cidR }, BORN = LIVE.createdAt;
  hubR.active.delete(xR.id); fs.writeFileSync(fileOf(hubR, xR), J({ ...LIVE, status: 'stopped', stoppedAt: Date.now(), stopReason: BR.STOP_DEAD_SOCKET })); hubOn(hubR.F);
  const copied = await BR.keptRunOf('claude', cidR, { run: xR.id }), owesThere = (copied.run || {}).owes;
  ok(same(owesThere, { mark: { groupId: TWO[0], groupIds: TWO, by: null, start: { asked: BORN, began: BORN, chat: true } }, begunNot: null, begunId: null, groups: TWO }), 'the raw copy of its live record says it too, with that start\'s own times: what a delivery\'s start is handed after this hub\'s own machine went down', { owesThere, why: copied.why });
  const AS = { chat: {}, paired: { mode: 'terminal', host: 'h1', openedThere: BORN + 5 }, next: { mode: 'terminal', startOwes: { ...LIVE.startOwes, follows: 'claude:c-before' }, letGoAt: BORN + 7 }, older: { begunNot: { id: cidR, is: 'older', why: 'before', groups: [] } }, proven: { begunId: cidR }, apart: { startOwes: { ...LIVE.startOwes, groupId: TWO[1], groupIds: [TWO[1]] } }, one: { taskId: TWO[0], taskIds: undefined, startOwes: { ...LIVE.startOwes, groupId: TWO[1], groupIds: [TWO[1]] } } };
  const readBy = (mod) => Object.fromEntries(Object.entries(AS).map(([n, more]) => [n, J((mod.keptRunValues(JSON.parse(J({ ...LIVE, ...more })), { id: xR.id, at: BORN }).run || {}).owes || null)])), whole = readBy(RC), startIn = (n) => ((JSON.parse(whole[n]) || {}).mark || {}).start;
  ok(same(startIn('paired'), { asked: BORN, began: BORN + 5, chat: false }) && same(startIn('next'), { asked: BORN, began: BORN, chat: false, letGo: BORN + 7 }), '…a paired machine\'s terminal by the time that machine gave, one whose thread was let go with that moment', { paired: startIn('paired'), next: startIn('next') });
  const FIELDS = { 'mode: meta.mode,': 'chat', 'host: meta.host,': 'paired', 'createdAt: meta.createdAt,': 'chat', '_birthBind: meta.startOwes,': 'chat', '_begunNot: meta.begunNot,': 'older', '_begunId: meta.begunId,': 'proven', '_openedThere: meta.openedThere,': 'paired', '_letGoAt: meta.letGoAt,': 'next', '_initialGroupId: meta.taskId,': 'one', '_initialGroupIds: meta.taskIds ': 'apart' };
  const unheard = Object.entries(FIELDS).filter(([piece, scene], i) => { const cut = readBy(M.load(RCREL, anchored(read(RCREL), piece, piece.replace(/meta\.\w+/, 'undefined'), 'not read off the record: ' + piece), 'raw-without-' + i)); return cut[scene] === whole[scene]; }).map(([piece]) => piece);
  ok(unheard.length === 0, 'RED, each of the ten values in turn not read off that record: its own scene here answers another thing', { unheard });
  // …A FORK THAT STILL WAITS FOR ITS FIRST MESSAGE shows its SOURCE's id: what its start owes its groups is no debt of the source, whoever starts that one again and names the fork's run
  const cidS = CID(), { hub: hubF, x: xF } = await inTwo(cidS), forkOf = (own) => ({ _forkRequested: true, _forkSourceId: cidS, claudeSessionId: own || cidS, backendSessionId: own || cidS });
  const noteOf = (mod, own = null) => quiet(() => { const s = { ...xF.session, ...forkOf(own) }, id = own || cidS, live = mod.runOf(new Map([[xF.id, s]]), xF.id), ended = new Map(); mod.noteRun(ended, xF.id, s); const run = mod.runOf(ended, xF.id), c = RC.restartCarry({ backend: 'claude', resumeId: id, restartOf: { run: xF.id, states: [] } }, run, { strictest: 'default', accounts: true }); return [!!live.owes, !!run.owes, !!c.owes, c.from.permission]; });
  const OPSREL = 'src/server/conversation-ops.js', waits = await noteOf(OPS), ownOne = await noteOf(OPS, CID()), waitsRed = await noteOf(M.load(OPSREL, anchored(read(OPSREL), 'return v && v.owes && liveForkPending(session) ? { ...v, owes: null } : v;', 'return v;', 'the fork\'s debt under its source\'s id'), 'the-forks-debt'));
  Object.assign(xF.session, forkOf(null)); await quiet(() => OPS.noteRun(hubF.active, xF.id, xF.session)); hubF.active.delete(xF.id);
  const again2 = await hubF.H.create({ ...frameOf(cidS), restartOf: { run: xF.id, states: [] } }), got = again2.session ? [again2.session._birthBind, (again2.session._begunNot || {}).why || null, (again2.session._initialGroupIds || []).length] : again2.errs;
  ok(same(waits, [false, false, false, 'run']) && same(got, [null, 'resumed', 0]) && same(ownOne, [true, true, true, 'run']), 'a fork that still waits shows its source\'s id: its note carries no debt, live or ended, and a start of the source that names that run is a plain resume; one that has its own id carries it (CONTROL)', { waits, got, ownOne });
  ok(same(waitsRed, [true, true, true, 'run']), 'RED (the note of a waiting fork as it is): the source would be bound to the groups the fork was opened in', waitsRed);
}
report();
