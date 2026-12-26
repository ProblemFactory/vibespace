#!/usr/bin/env node
// test-team-worker-mode — A WORKER OF A READY-MADE TEAM COMES BACK IN THE MODE OF THE LINE THE PERSON CONFIRMED LAST, NEVER IN THAT OF ITS OPENING (row B-5418, 主开发 r16842 M1,
// lane bl-design). The mode it is opened in is the line's: its lead can name none, so it is nobody's pick and nothing is kept of it. One hub in this process, and every step is the
// product's own: the automation engine over a real vault and a real Task Group store, the open and the resume verb, the frame of the open, the create (scripts/live-run-world.mjs), the
// CLI's first record through its parser, the owed picks and their landing in the real user-state store, the resume line and its reader of a kept record, the reopen and the page's Resume.
// Stood in for: the program itself, its end and the record kept of it (its meta as the hub writes it, with the facts of an end beside it, in a map), the spend guard, the folder's own settings
// (what a line reads there now), and the two questions the create asks of the kept records.
//   ① opened under the wider mode, the narrower confirmed: brought back by the key, by a wake and by a reply, it starts in the narrower · ② what a person's plain Resume filled in is no pick
//   ③ a mode a person picked by hand stays · ④ its own record says that a team opened it, and a fork's does not
// Run: node scripts/test-team-worker-mode.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { REPO, J, tick, loadLifecycle } from './layout-dup-world.mjs';
import { runWorld, quiet, until } from './live-run-world.mjs';
import { keysWorld } from './automation-keys-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), at = (f) => require(path.join(REPO, f)), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const say = console.log.bind(console), cry = console.error.bind(console), { ok, report } = checker({ log: say, err: cry }), same = (a, b) => J(a) === J(b);
process.env.HOME = scratchHome('tmode-home');
delete process.env.CODEX_HOME; delete process.env.CLAUDE_CONFIG_DIR;
const OF = 'src/server/conversation-ops.js', EF = 'src/server/automation-engine.js', WF = 'src/ws-create.js', PF = 'src/routes/persistence.js';
const OPS = at(OF), ENG = at(EF), IR = at('src/server/inbox-reopen.js'), RL = at('src/server/resume-line.js'), BR = at('src/server/boot-restore.js'), RC = at('src/resume-continuity.js'), { openedAs, harnessRowOf } = at('src/resume-line.js');
const TF = at('src/server/team-facts.js'), TL = at('src/team-line.js'), TK = at('src/team-key.js'), SM = at('src/saved-mode.js'), { TaskGroupManager } = at('src/task-groups.js'), { capsOf } = at('src/backend-caps.js');
const M = mutantCopies('team-worker-mode', REPO), without = (f, from, to, name) => M.load(f, anchored(text(f), from, to, name), name);
const W = runWorld('tmode'), ROOT = fs.realpathSync(scratchDir('tmode-proj')), { mkWorld, caller } = keysWorld({ dir: scratchDir('tmode-keys'), now: Date.UTC(2026, 11, 23, 9, 0) });
const NONE = 'bypassPermissions', SKIP = '--dangerously-skip-permissions', WIDER = 'acceptEdits', NARROWER = 'default';   // the first two: what this instance starts with where nobody says otherwise
const need = (r, what) => { if (!r || !r.ok) throw new Error(`${what}: ${r && r.code} ${r && r.why}`); return r; };
const install = await loadLifecycle(['../resume-continuity.js', '../model-providers.js', '../saved-mode.js'].reduce((t, f) => anchored(t, `from '${f}'`, `from "${f}"`, 'the page keeps its own rule'), text('src/lib/session-lifecycle.js')));
/** the real user-state store over a folder of its own; its writer lands each write at its call */
function store(dir) {
  const put = (f, o) => { const b = o.produce(), parts = Array.isArray(b) ? b : [b]; fs.writeFileSync(f + '.t', Buffer.concat(parts.map((x) => (Buffer.isBuffer(x) ? x : Buffer.from(String(x)))))); fs.renameSync(f + '.t', f); if (o.onWritten) o.onWritten(true, null); };
  const writer = { dirty: put, durable(f, o) { if (o && typeof o.produce === 'function') put(f, o); if (o && typeof o.answer === 'function') o.answer(true); return Promise.resolve(true); }, flush: () => Promise.resolve(true), flushSync() { }, stop() { } };
  delete require.cache[require.resolve(path.join(REPO, PF))];
  const P = at(PF); P.setup({ writer, dataDir: dir, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => [], getMounts: () => [], getTasks: () => null, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { } });
  return P.router;
}
let made = 0, cids = 0, now = null;   // `now`: the hub whose kept records the create asks
BR.keptRecordOf = async (key) => (now && now.kept.get(key)) || null;
BR.keptRunOf = async (backend, id, named) => RC.keptRunValues(((now && now.kept.get(`${backend}:${id}`)) || {}).meta, { id: named.run, at: Number(named.at) || 0 });
const rule = (mode) => ({ agent: 'claude', how: 'read', folder: ROOT, mode, layer: null, off: null, layers: [], own: [] });

/** ONE HUB WITH A TEAM: conv-1 leads it, and its key's line is confirmed in the wider mode. `O`, `E`, `I`, `create`: a changed copy of the verbs, the engine, the hub's own reopen, the create */
async function hub({ O = OPS, E = ENG, I = IR, create } = {}) {
  const n = ++made, w = await mkWorld(`w${n}`), tg = new TaskGroupManager({ dataDir: w.dir, homeDir: path.join(w.dir, 'home') }), T = tg.create({ title: 'Harbour works' }).id, LEADS = tg.makeLeadPlace(T).id; tg.setLead(LEADS, 'claude:conv-1');
  const active = new Map(), kept = new Map(), starts = [], line = { mode: WIDER }, R = store(scratchDir(`tmode-state-${n}`)), H = W.creator(active, create), stub = () => { };
  const saved = (cid) => ({ ...((R.readUserStatePending().sessionConfigs || {})[`claude:${cid}`] || {}) }), liveOf = (cid) => [...active].find(([, s]) => s.claudeSessionId === cid) || [];
  const keptNow = (key) => (liveOf(key.slice(7)).length ? null : kept.get(key) || null);   // THE RECORD OF AN END GOES ONCE ITS CONVERSATION RUNS AGAIN: the hub's next look at the list deletes it (src/server/boot-restore.js stoppedSessions)
  let engine = null;
  const deps = { activeSessions: active, WS_OPEN: 1, tasks: tg, getSessionKey: (s) => { const id = s.claudeSessionId || s.backendSessionId; return id ? `${s.backend || 'claude'}:${id}` : null; }, spendGuard: { authorize: () => ({ ok: true, hold: 'h' }), note: stub, release: stub },
    handleCreate: async (ws, frame, attached) => { const sp = await H.handle(ws, frame, attached); if (sp) starts.push(sp.args); },
    endSession: async (d, o) => { o.reply({ type: 'killed', sessionId: d.sessionId, ok: active.delete(d.sessionId) }); },
    keepEnded: async (sock, meta, endedBy) => { kept.set(`claude:${meta.claudeSessionId}`, { sockFile: sock, meta: JSON.parse(J({ ...meta, stopReason: 'ended', stoppedAt: w.now(), endedBy, endFacts: { goalStated: true, goalStatus: null, queueRead: true, queueCount: 0 } })) }); return sock; },
    savePicks: (rows) => R.savePicks(rows), picksLanded: () => R.picksLanded(), keepPicks: stub, onSessionList: () => engine.openedLive(active) };
  OPS.provide(deps); const ops = O.opsOver(() => deps);
  const road = I.create({ getOpenConversation: () => ops.openConversation, activeSessions: active, discover: async (key) => ({ cwd: ROOT, sessionKey: key, name: 'a job' }), readUserState: () => R.readUserStatePending(), defaultsFor: () => ({ permission: NONE, extraArgs: SKIP }), log: stub,
    teamStart: (id, facts) => engine.teamStart(id, facts), keptOf: async (key) => keptNow(key) });
  const verbs = O.automationVerbs({ activeSessions: active, ops, waitMs: 0, resumeLine: RL.createResumeLine({ start: RL.startThrough(road), log: stub }), resumeFactsOf: RL.factsReaderOver({ buffersDir: w.dir, road: { kept: async (key) => keptNow(key) }, readJson: async () => null }),
    resumeRowOf: () => harnessRowOf(capsOf('claude')), listedRow: async () => ({ answered: true, row: { cwd: ROOT } }), isArchived: () => false, savedModeOf: (key) => SM.savedMode(saved(key.slice(7))) || null, deadOf: (t) => ({ conversationId: t, sessionKey: `claude:${t}`, name: 'a job', groups: [T] }) });
  engine = E.create({ dataDir: w.dir, vault: w.vault, userTodos: w.userTodos, now: w.now, log: stub, verbs, teams: TF.over(() => tg), liveSessions: () => active, openFacts: { teamLine: async (rows, agent, folder) => TL.planVerdict(rows, { ...rule(line.mode), agent, folder }) } });
  const key = need(engine.mint({ name: 'The team\'s', scopes: TK.TEAM_VERBS.slice(), limits: { cwdRoots: [ROOT], accounts: 'any', models: 'any', modes: ['chat'], running: 5 }, plan: [rule(WIDER)], team: T }), 'the team\'s key').key.id;
  need(engine.grant(key, [`group:${LEADS}`], { door: 'team' }), 'given to the lead\'s place'); tg.setTeamKey(LEADS, key); w.tick(1000);
  const CL = at('src/server/stdout/claude-stream-json.js').create({ activeSessions: active, CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result', 'control_response']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: '/nonexistent', checkClaudeGoalStatus: stub, noteModelSeen: stub, sbSeenFirst: () => true, hosts: null, usageHistory: null,
    engine: new Proxy({ _vsuPending: new Map(), modelsMatch: () => false, resolveUsageKey: () => '__g__', usageEstimator: { noteLive: stub } }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? stub : undefined) }) });
  /** the program's first record of a run: its conversation's id and the mode it says it is in, through the hub's own parser */
  const begins = async (id, cid, mode) => {
    const s = active.get(id), pty = { onData(cb) { pty.data = cb; }, onExit: stub, write: stub, kill: stub, resize: stub, pid: noProcessPid(8) }; s._normalizer ||= { processLive: stub, listeners: [] }; s.buffer = s.buffer || '';
    CL.attach(s, id, pty, { feedLive: stub, broadcastActiveSessions: () => ops.settleBirthGroups(), readSessionMeta: () => ({}), writeSessionMeta: () => Promise.resolve(true), updateSessionTodos: stub, applyTaskToolUpdate: stub, emitTaskListTodos: stub, broadcastToSession: stub });
    s.pty = pty; await quiet(async () => { pty.data(J({ type: 'system', subtype: 'init', session_id: cid, uuid: `0000aaaa-0000-4000-8000-${String(++cids).padStart(12, '0')}`, cwd: ROOT, model: 'claude-opus-5-5', permissionMode: mode, tools: [] }) + '\n'); await tick(0); ops.settleBirthGroups(); await tick(0); });
  };
  const modeOf = (args) => `${W.flag({ sp: { args } }, '--permission-mode')}${args.includes(SKIP) ? ' and no question at all' : ''}`, lead = () => caller({ conversationId: 'conv-1', sessionKey: 'claude:conv-1', groups: tg.memberIds({ sessionKey: 'claude:conv-1' }) });
  /** the page's own frame of a Resume, filled with the instance's settings */
  const framed = async (cid) => { const P = W.page(install, W.wsDoor(active), [], { app: { _getBackendSessionDefaults: () => ({ model: 'sonnet', effort: 'max', permission: NONE }) }, sidebar: { getSessionConfig: () => saved(cid), getCustomName: () => null } }); OPS.provide(deps); await quiet(() => P.app.resumeSession(cid, ROOT, 'a job', { mode: 'chat', backend: 'claude', backendSessionId: cid })); await until(() => P.creates.length > 0, 2000); return P.creates[0] || null; };
  const x = { now: w.now, kept, saved, line, engine, ops, session: (cid) => liveOf(cid)[1], mark: (cid) => (((kept.get(`claude:${cid}`) || {}).meta || {}).openedMode || {}).ofTeam === true,
    /** what the settings of the folder hold now, and the person confirms it for the team */
    confirm: (mode) => { line.mode = mode; need(engine.edit(key, { plan: [rule(mode)] }, { door: 'team', base: engine.teamKeys().find((k) => k.id === key).stamp }), 'the line confirmed anew'); },
    /** a key opens a conversation → { cid, began }; it ends by its opener's word, as a lead ends a worker */
    open: async (who = lead(), want = key, more = {}) => { const from = starts.length, r = await quiet(() => engine.use({ caller: who, verb: 'conversations.open', args: { cwd: ROOT, name: 'a job', ...more }, want })); need(r, 'the opening'); const cid = `ab5eed00-0000-4000-8000-${String(++cids).padStart(12, '0')}`, began = modeOf(starts[from]); await begins(r.result.sessionId, cid, began); return { cid, began }; },
    end: async (cid) => { const [id] = liveOf(cid); need(await quiet(() => ops.endConversation({ webuiId: id }, { kind: 'automation', key, subject: 'session:conv-1', cid: 'conv-1' })), 'the end'); },
    /** the three ways a hub starts it again: its lead's resume with the key, a wake (the very call of src/server/delivery-wake.js, a restart of the run that ended), a person's reply in For you */
    roads: { key: (cid) => engine.use({ caller: lead(), verb: 'conversations.resume', args: { target: cid }, want: key }), reply: (cid) => road.reopen({ sessionKey: `claude:${cid}`, cwd: ROOT, sessionName: 'a job' }, { by: 'human:me' }),
      wake: (cid) => { const f = RL.keptFacts(kept.get(`claude:${cid}`)); return road.reopen({ sessionKey: `claude:${cid}`, cwd: f.cwd || '', restartOf: f.run.id, restartAt: f.run.at || 0, accountJudged: true }, { by: 'system:deliveries', accountId: null }); } },
    /** by each road, one after the other → the mode it started in, or why nothing started */
    back: async (cid) => { const out = {}; for (const name of ['key', 'wake', 'reply']) { const from = starts.length, r = await quiet(() => x.roads[name](cid)); if (starts.length === from) { out[name] = `nothing: ${r && r.code}`; continue; } out[name] = modeOf(starts[from]); await begins(liveOf(cid)[0], cid, out[name].split(' ')[0]); await x.end(cid); } return out; },
    /** a person presses Resume in its window: the page's own frame, filled with the instance's settings */
    press: async (cid) => { const f = await framed(cid), r = f ? await H.create(f) : null; if (!r || !r.id) return `nothing: ${r && r.errs}`; const mode = W.flag(r, '--permission-mode'); await begins(r.id, cid, mode); return mode; },
    /** …and forks it → does the fork's own record say that a team's key opened it? */
    fork: async (cid) => { const { savedPicks: _, restartOf: __, ...f } = (await framed(cid)) || {}, r = await H.create({ ...f, fork: true }); return r.session ? !!(r.session._openedMode || {}).ofTeam : `nothing: ${r.errs}`; } };
  now = x; return x;
}
const all = (mode) => ({ key: mode, wake: mode, reply: mode });
const unsaid = () => without(OF, '{ birthBy, modeNamed, ...', '{ birthBy, ...', 'nobody-says-that-no-mode-was-named');

say('① opened under the wider mode, the narrower one confirmed since');
{
  const story = async (o) => { const x = await hub(o), { cid, began } = await x.open(), kept = x.saved(cid); await x.end(cid); x.line.mode = NARROWER; const moved = await x.back(cid); x.confirm(NARROWER); return { began, kept, moved, back: await x.back(cid), after: x.saved(cid) }; };
  const g = await story(), red = await story({ O: unsaid() });
  ok(g.began === WIDER && same(g.kept, {}), 'its lead opens it, and it starts in the mode of its line: nobody picked that, so nothing is saved with the conversation', g);
  ok(same(g.moved, all('nothing: plan_moved')), 'the folder holds another mode now, and the person has not confirmed it: by no road does it start', g.moved);
  ok(same(g.back, all(NARROWER)) && same(g.after, {}), 'the person confirms the narrower one: brought back by the key, by a wake and by a reply, it starts in that one, and nothing is saved of it either', g);
  ok(same(red.kept, { permission: WIDER }) && same(red.back, all(WIDER)), 'RED (the opening says that it named its mode): the opening\'s mode is saved as a pick, and all three roads start it in the wider one', red);
}

say('② a person\'s plain Resume in between');
{
  const story = async (o) => { const x = await hub(o), { cid } = await x.open(); await x.end(cid); x.confirm(NARROWER); const theirs = await x.press(cid), kept = x.saved(cid); await x.end(cid); return { theirs, kept, back: await x.back(cid) }; };
  const g = await story(), red = await story({ E: without(EF, "const pick = typeof saved === 'string' ? saved.trim() : ''", "const pick = (typeof saved === 'string' && saved.trim()) || String(arguments[1].ranIn || '')", 'the-mode-it-ran-in-is-a-pick') });
  ok(g.theirs === NONE && same(g.kept, {}), 'the person\'s own Resume fills in what the instance is set to, and that is no pick', g);
  ok(same(g.back, all(NARROWER)), '…so whoever of the hub brings it back next goes by the line again', g.back);
  ok(red.theirs === NONE && red.back.key === NONE, 'RED (the mode it ran in is taken for the person\'s hand): its lead brings it back with no question at all', red);
}

say('③ a mode a person picked for it');
{
  const story = async (o, pick = (x, s) => x.ops.handPick(s, { permission: NARROWER })) => { const x = await hub(o), { cid } = await x.open(); await quiet(() => pick(x, x.session(cid))); const kept = x.saved(cid); await x.end(cid); return { kept, back: await x.back(cid) }; };
  const g = await story(), red = await story({ E: without(EF, 'return { ok: true, mode: hand || l.mode, byHand: !!hand };', 'return { ok: true, mode: l.mode, byHand: false };', 'the-hand-is-not-heard') });
  ok(g.kept.permission === NARROWER && same(g.back, all(NARROWER)), 'a mode picked by hand in its window is the person\'s: saved, and it stays by every road, where its line is the wider one', g);
  ok(same(red.back, all(WIDER)), 'RED (the hand is not heard): the line goes over the person\'s own pick', red);
  const RF = 'src/server/inbox-reopen.js', pressed = (x, s) => x.ops.modePressed(s, { mode: 'plan', ts: Date.now(), person: true }), bare = () => without(OF, 'function layPlan(plan, data) { data.permissionMode = PLAN; ', 'function layPlan(plan, data) { ', 'the-create-lays-no-plan');
  const p = await story({}, pressed), q = await story({ O: bare() }, pressed), qr = await story({ O: bare(), I: without(RF, "saved: require('../saved-mode.js').savedMode(saved) || null", 'saved: (saved && saved.permission) || null', 'reads-past-that-function') }, pressed);
  ok(!!SM.planOf(p.kept) && !SM.modeBeneath(p.kept) && same(p.back, all('plan')), 'a plan pressed there stands beside no saved mode (row B-4e07): by the key, by a wake and by a reply it comes back in the plan, for its team\'s start asks by the one function for a saved mode too', p);
  ok(same(q.back, all('plan')) && same(qr.back, { key: 'plan', wake: WIDER, reply: WIDER }), '…and the start was judged in the plan before the create lays it there. RED (the saved mode read past that function): a wake and a reply are judged in the line\'s mode', { q, qr });
}

say('④ its own record says that a team opened it');
{
  const story = async (o) => { const x = await hub(o), { cid } = await x.open(); await x.end(cid); const marks = [x.mark(cid)]; await x.back(cid); marks.push(x.mark(cid));
    const own = need(x.engine.mint({ name: 'my own', scopes: ['conversations.open'], limits: { cwdRoots: [ROOT], accounts: 'any', permissionModes: [WIDER], models: 'any', modes: ['chat'] } }), 'an ordinary key').key.id; need(x.engine.grant(own, ['session:conv-2'], { reach: 'instance' }), 'given to conv-2');
    const o2 = await x.open(caller({ conversationId: 'conv-2', sessionKey: 'claude:conv-2', groups: [] }), own, { permission: WIDER }); await x.end(o2.cid); marks.push(x.mark(o2.cid)); return marks; };
  const g = await story(), red = await story({ create: without(WF, ', ofTeam: !!ws && ws._ofTeam === true', '', 'the-create-hears-no-team') }), forked = async (o) => { const x = await hub(o), { cid } = await x.open(); await x.end(cid); return x.fork(cid); };
  const fk = [await forked(), await forked({ create: without(WF, 'ws._ofTeam === true, fork: !!data.fork }', 'ws._ofTeam === true }', 'a-fork-is-one-of-them') })];
  ok(same(fk, [false, true]), 'a person forks it: that is another conversation, and none of the team\'s (RED, the create does not say that it is a fork: it bears the mark)', fk);
  ok(same(g, [true, true, false]), 'from its opening on, and after it was brought back three times; one that an ordinary key opened bears no such mark', g);
  ok(same(red, [false, false, false]), 'RED (the create does not write it down): while the keys\' file cannot be read nobody knows it for a worker', red);
  const prior = { named: WIDER, is: null, ofTeam: true }, mark = (o) => openedAs(o).ofTeam === true;
  ok(same([mark({ named: WIDER, ofTeam: true }), mark({ again: true, prior }), mark({ named: 'plan', again: true, prior }), mark({ again: true, prior, fork: true }), mark({ again: true, prior: { ...prior, ofTeam: 'yes' } }), mark({ again: true })], [true, true, true, false, false, false]), 'the rule: the opening says it and every start of the same conversation keeps it; a fork of it is another conversation, and a record that says it otherwise says nothing');
}
report();
