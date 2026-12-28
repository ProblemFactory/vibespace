#!/usr/bin/env node
// test-team-acts — WHAT AN AGENT DOES IN ITS TEAM, AND IN WHICH MODE A MEMBER COMES BACK WHEN NOBODY PRESSED (row B-5418, 主开发 r18278 / r18288, lane bl-design; src/server/team-acts.js).
// One hub in this process, every step the product's own: the Task Group store, the verbs that open, end, archive, bring back and rename (src/server/conversation-ops.js), the create, the page socket's own
// switches (src/ws-handler.js hubPress), Claude's first record through its parser, the picks in the real user-state store, the resume line, the hub's reopen.
// Stood in for: the program itself, its end and the record kept of it, the spend guard, the facts of the list, the machine's answer about Codex's sandbox.
//   ① an opening: what it starts with, and that its place and its words are one write · ② who may, how many, where, by which limits, each refused by name with nothing started · ③ asked again behind each wait
//   ④ brought back by its lead, by a wake, by a reply: never in more than its lead may now · ⑤ which word about its mode is the later one (a table) · ⑥ an end and an archive have the gates they always had
//   ⑦ what is changed of a member, running and stopped · ⑧ who is told what · ⑨ what is known of an account and of an effort
//   ⑩ its lead may do less from now on: who is put under it at once, and who is only named · ⑪ a person brings a member back from its own window
//   ⑫ what the person is asked for before a member starts in a folder: the folder, and the settings it brings along · ⑬ asked again behind every wait: at its turn in the line, between the parts of a change, by the program that took it or not
//   ⑭ a conversation is of one team alone, from its very start
// Run: node scripts/test-team-acts.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { REPO, J, tick } from './layout-dup-world.mjs';
import { runWorld, quiet } from './live-run-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), at = (f) => require(path.join(REPO, f)), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const say = console.log.bind(console), cry = console.error.bind(console), { ok, report } = checker({ log: say, err: cry }), same = (a, b) => J(a) === J(b);
process.env.HOME = scratchHome('tacts-home');
delete process.env.CODEX_HOME; delete process.env.CLAUDE_CONFIG_DIR;
const AF = 'src/server/team-acts.js', OF = 'src/server/conversation-ops.js', IF = 'src/server/inbox-reopen.js', PF = 'src/routes/persistence.js', SF = 'src/task-groups.js';
const TA = at(AF), OPS = at(OF), IR = at(IF), RL = at('src/server/resume-line.js'), BR = at('src/server/boot-restore.js'), RC = at('src/resume-continuity.js'), SM = at('src/saved-mode.js'), { TaskGroupManager } = at(SF);
const COL = at('src/server/conversation-facts.js'), CF = at('src/conversation-facts.js'), { harnessRowOf } = at('src/resume-line.js'), { capsOf } = at('src/backend-caps.js');
const M = mutantCopies('team-acts', REPO), without = (f, from, to, name) => M.load(f, anchored(text(f), from, to, name), name);
const W = runWorld('tacts'), ROOT = fs.realpathSync(scratchDir('tacts-proj')), SUB = path.join(ROOT, 'web'), AWAY = fs.realpathSync(scratchDir('tacts-away')), LEAD = 'claude:c-lead'; fs.mkdirSync(SUB);
const need = (r, what) => { if (!r || !r.ok) throw new Error(`${what}: ${r && r.code} ${r && r.why}`); return r; }, codeOf = (r) => (r && r.ok ? 'done' : (r && r.code) || 'no answer');
/** the real user-state store over a folder of its own; its writer lands each write at its call */
function store(dir) {
  const put = (f, o) => { const b = o.produce(), parts = Array.isArray(b) ? b : [b]; fs.writeFileSync(f + '.t', Buffer.concat(parts.map((x) => (Buffer.isBuffer(x) ? x : Buffer.from(String(x)))))); fs.renameSync(f + '.t', f); if (o.onWritten) o.onWritten(true, null); };
  const writer = { dirty: put, durable(f, o) { if (o && typeof o.produce === 'function') put(f, o); if (o && typeof o.answer === 'function') o.answer(true); return Promise.resolve(true); }, flush: () => Promise.resolve(true), flushSync() { }, stop() { } };
  delete require.cache[require.resolve(path.join(REPO, PF))];
  const P = at(PF); P.setup({ writer, dataDir: dir, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => [], getMounts: () => [], getTasks: () => null, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { } });
  return P.router;
}
const idle = () => { const st = CF.factsFresh(); CF.factsStep(st, { type: 'system', subtype: 'init', claude_code_version: CF.LEVEL_MEASURED_TO }, 1); return st; };
const KEEPS = { ...capsOf('claude'), sidecarFacts: { background: true, timers: true, lastRecordAt: true } };
let made = 0, cids = 0, now = null;   // `now`: the hub whose kept records the create asks
BR.keptRecordOf = async (key) => (now && now.kept.get(key)) || null;
BR.keptRunOf = async (backend, id, named) => RC.keptRunValues(((now && now.kept.get(`${backend}:${id}`)) || {}).meta, { id: named.run, at: Number(named.at) || 0 });

/** ONE HUB WITH A TEAM, led by a chat that runs in Claude's Auto. `A`, `O`, `I`, `TG`: a changed copy of the acts, the verbs, the reopen, the store */
async function hub({ A = TA, O = OPS, I = IR, TG = TaskGroupManager, C = undefined, mode = 'auto', limits = null } = {}) {
  const n = ++made, dir = scratchDir(`tacts-w${n}`), tg = new TG({ dataDir: dir, homeDir: path.join(dir, 'home') }), T = tg.createTeam({ title: 'Harbour works' }, limits ? { limits } : {}).id; tg.bind(T, LEAD); tg.setTeamLead(T, LEAD);
  const active = new Map(), kept = new Map(), starts = [], charged = [], asks = [], archived = [], pressed = [], R = store(scratchDir(`tacts-state-${n}`)), H = W.creator(active, C), stub = () => { };
  const pty = () => ({ onData(cb) { this.data = cb; }, onExit: stub, write: (l) => pressed.push(String(l).trim()), kill: stub, resize: stub, pid: noProcessPid(8) });
  const lead = { backend: 'claude', mode: 'chat', claudeSessionId: 'c-lead', backendSessionId: 'c-lead', name: 'The lead', cwd: ROOT, sockName: 'cw-lead', createdAt: 1, clients: new Map(), _permissionMode: mode, _convFacts: idle(), pty: pty() }; active.set('w-lead', lead);
  const saved = (key) => ({ ...((R.readUserStatePending().sessionConfigs || {})[key] || {}) }), keyOf = (s) => { const id = s.backendSessionId || s.claudeSessionId; return id ? `${s.backend || 'claude'}:${id}` : null; }, liveOf = (key) => [...active].find(([, s]) => keyOf(s) === key) || [];
  const keptNow = (key) => (liveOf(key).length ? null : kept.get(key) || null);   // THE RECORD OF AN END GOES ONCE ITS CONVERSATION RUNS AGAIN (src/server/boot-restore.js stoppedSessions)
  const press = (W.wsDoor(active), OPS.provide({}).hubPress);
  const deps = { activeSessions: active, WS_OPEN: 1, tasks: tg, getSessionKey: keyOf, spendGuard: { authorize: (q) => { charged.push(q.identity || q.by || J(q)); return { ok: true, hold: 'h' }; }, note: stub, release: stub },
    handleCreate: async (ws, frame, attached) => { if (x.gate) await x.gate(frame); const sp = await H.handle(ws, frame, attached); if (sp) starts.push({ ...sp, frame }); },
    endSession: async (d, o) => { o.reply({ type: 'killed', sessionId: d.sessionId, ok: active.delete(d.sessionId) }); },
    keepEnded: async (sock, meta, endedBy) => { kept.set(`${meta.backend || 'claude'}:${meta.backendSessionId || meta.claudeSessionId}`, { sockFile: sock, meta: JSON.parse(J({ ...meta, stopReason: 'ended', stoppedAt: Date.now(), endedBy, endFacts: { goalStated: true, goalStatus: null, queueRead: true, queueCount: 0 } })) }); return sock; },
    teamStart: (key, facts) => x.acts.atStart(key, facts), modeWasSet: () => { x.heard++; }, userState: () => { if (x.shut) throw Object.assign(new Error('held'), { code: 'store_unread' }); return R.readUserStatePending(); }, savePicks: (rows) => R.savePicks(rows), picksLanded: () => R.picksLanded(), keepPicks: stub, rename: (d) => { const s = active.get(d.webuiId); s.name = d.name; return { ok: true, name: d.name }; } };
  OPS.provide(deps); const ops = O.opsOver(() => deps), listFacts = COL.create({ activeSessions: active, capsOf: () => KEEPS, keyOf, turnOf: (s) => s._turn || 'idle', turnKnown: (s) => s.mode === 'chat', heldOf: () => 0, asksOf: () => [], goalOf: () => 'none', continueOf: () => ({ armed: false }), jobsOf: () => ({ running: 0, schedules: 0, nextFireAt: null, items: [] }), handoverOf: () => false, browserOf: () => null, desktopOf: () => ({ desktop: null, window: false }) });
  const road = I.create({ getOpenConversation: () => ops.openConversation, activeSessions: active, discover: async (key) => ({ cwd: ROOT, sessionKey: key, name: 'a job' }), readUserState: () => R.readUserStatePending(), defaultsFor: () => ({ permission: 'bypassPermissions', extraArgs: '--dangerously-skip-permissions' }), log: stub,
    teamStart: (key, facts) => x.acts.atStart(key, facts), keptOf: async (key) => keptNow(key) });
  const facts = RL.factsReaderOver({ buffersDir: dir, road: { kept: async (key) => keptNow(key) }, readJson: async () => null });
  const queue = RL.createResumeLine({ start: RL.startThrough(road), log: stub }), verbs = O.automationVerbs({ activeSessions: active, ops, waitMs: 0, listFacts, resumeLine: queue, resumeFactsOf: facts, resumeRowOf: () => harnessRowOf(capsOf('claude')), listedRow: async () => ({ answered: true, row: { cwd: ROOT } }), isArchived: (key) => archived.includes(key),
    savedModeOf: (key) => SM.savedMode(saved(key)) || null, asksOf: () => asks.map((id) => ({ id })), archive: (key) => { archived.push(key); tg.unbind(T, key); return { ok: true, already: false }; }, deadOf: (t) => ({ conversationId: t.slice(t.indexOf(':') + 1), sessionKey: t, name: 'a job', groups: [T] }) });
  const x = { deps, tg, T, lead, active, kept, starts, charged, asks, archived, pressed, saved, ops, press, queue, heard: 0, shut: false, onPress: null, looks: 0, gate: null, line: null, read: [], wants: [], meanwhile: null, led: () => tg.ledOf(T), row: (key) => tg.ledOf(T).members.find((m) => m.key === key) || null, facts: { chat: true, model: null, rows: null, takesOf: () => null, fixedOf: () => null, accountId: null, accountType: () => 'subscription' },
    caller: (key = LEAD, more = {}) => ({ sessionKey: key, conversationId: key.slice(key.indexOf(':') + 1), name: 'somebody', groups: [T], askedAt: Date.now(), ...more }),
    /** this hub is the one that the shared verbs and the create ask from here on: a suite with several has one after the other */
    here: () => { now = x; OPS.provide(deps); return x; },
    /** the program's first record: its conversation has an id, by the hub's own parser where it is Claude's */
    begins: async (id, mode) => { x.here(); const s = active.get(id), cid = `ab5eed00-0000-4000-8000-${String(++cids).padStart(12, '0')}`, line = pty(); s._convFacts = idle();
      if (s.backend !== 'claude') { s.backendSessionId ||= s._resumeId || cid; s.pty = line; await quiet(async () => { ops.settleBirthGroups(); await tick(0); }); return keyOf(s); }
      s._normalizer ||= { processLive: stub, listeners: [] }; s.buffer = s.buffer || ''; CL.attach(s, id, line, { feedLive: stub, broadcastActiveSessions: () => ops.settleBirthGroups(), readSessionMeta: () => ({}), writeSessionMeta: () => Promise.resolve(true), updateSessionTodos: stub, applyTaskToolUpdate: stub, emitTaskListTodos: stub, broadcastToSession: stub });
      s.pty = line; const was = s._resumeId || s.claudeSessionId || null; await quiet(async () => { line.data(J({ type: 'system', subtype: 'init', session_id: was || cid, uuid: `0000aaaa-0000-4000-8000-${String(++cids).padStart(12, '0')}`, cwd: s.cwd, model: 'claude-opus-5-5', permissionMode: mode, tools: [] }) + '\n'); await tick(0); ops.settleBirthGroups(); await tick(0); }); s._convFacts = idle(); return keyOf(s); },
    /** a create of a page's socket, with the proof of a person → the last word that page heard */
    page: async (frame, ws = {}) => { x.here(); const sent = []; await quiet(() => deps.handleCreate({ readyState: 1, _personPage: true, send: (t) => sent.push(JSON.parse(t)), ...ws }, { type: 'create', reqId: 'p1', ...frame }, new Set())); return sent.filter((m) => m.type === 'created' || m.type === 'error').map((m) => m.code || m.message || m.type).pop() || null; },
    /** its lead (or `who`) opens a member → { r, key }: the answer, and the conversation that began */
    open: async (args = {}, who = x.caller()) => { x.here(); const r = await quiet(() => x.acts.open({ name: 'a job', for: 'the web page', cwd: ROOT, ...args }, who)); if (!r.ok) return { r, key: null }; const key = await x.begins(r.sessionId, x.modeAt(starts.length - 1).split(' ')[0]); return { r, key }; },
    modeAt: (i) => { const sp = starts[i]; if (!sp) return 'nothing'; if (sp.frame.backend === 'codex') return `${sp.env.CODEX_WEBUI_PERMISSION_MODE}${sp.frame.tools ? ' ' + J(sp.frame.tools) : ''}`; const a = sp.args; return `${a[a.indexOf('--permission-mode') + 1]}${a.includes('--dangerously-skip-permissions') ? ' and no question at all' : ''}`; },
    endedBy: async (key, by) => { x.here(); need(await quiet(() => ops.endConversation({ webuiId: liveOf(key)[0] }, by)), 'the end'); await tick(2); },
    end: (key) => x.endedBy(key, { kind: 'team', team: T, cid: 'c-lead', sessionKey: LEAD, name: 'The lead' }), person: (key) => x.endedBy(key, { kind: 'human', actBy: 'human:me' }), session: (key) => liveOf(key)[1],
    /** the three roads by which a hub starts it again: its lead's resume, a wake (the very call of src/server/delivery-wake.js), a person's reply in For you */
    roads: { lead: (key) => x.acts.resume({ member: key }, x.caller()), reply: (key) => road.reopen({ sessionKey: key, cwd: ROOT, sessionName: 'a job' }, { by: 'human:me' }),
      wake: (key) => { const f = RL.keptFacts(kept.get(key)); return road.reopen({ sessionKey: key, cwd: f.cwd || '', restartOf: f.run.id, restartAt: f.run.at || 0, accountJudged: true }, { by: 'system:deliveries', accountId: null }); } },
    /** by each road, one after the other → the mode it started in, or why nothing started */
    back: async (key, names = ['lead', 'wake', 'reply']) => { x.here(); const out = {}; for (const name of names) { const from = starts.length, r = await quiet(() => x.roads[name](key)); if (starts.length === from) { out[name] = `nothing: ${codeOf(r)}`; continue; } out[name] = x.modeAt(from); const [id] = liveOf(key); if (!id) { out[name] += ' (not it)'; continue; } await x.begins(id, out[name].split(' ')[0]); await x.end(key); } return out; } };
  const CL = at('src/server/stdout/claude-stream-json.js').create({ activeSessions: active, CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result', 'control_response']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: '/nonexistent', checkClaudeGoalStatus: stub, noteModelSeen: stub, sbSeenFirst: () => true, hosts: null, usageHistory: null,
    engine: new Proxy({ _vsuPending: new Map(), modelsMatch: () => false, resolveUsageKey: () => '__g__', usageEstimator: { noteLive: stub } }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? stub : undefined) }) });
  x.acts = A.create({ tasks: () => tg, verbs, sessions: () => active, keyOf, agentFacts: (agent) => (['claude', 'codex'].includes(agent) ? x.facts : null), realpath: async (p) => { x.looks++; if (x.look) await x.look(p); try { return fs.realpathSync(p); } catch { return null; } }, fence: async () => true, kept: facts,
    picks: (key) => { const c = saved(key); return { mode: SM.savedMode(c) || null, byHand: SM.byHandOf(c), tools: c.tools || null, beneath: SM.modeBeneath(c) || null }; }, nameOf: (key) => ((R.readUserStatePending().customNames || {})[key]) || null, rowOf: (id) => listFacts.rowOf(id), press: async (f, o) => { const r = await (x.door || press)(f, o); if (x.onPress) x.onPress(f); return r; }, tookMs: 30, log: stub,
    lineOf: async (agent, folder) => { x.read.push([agent, folder]); if (x.meanwhile) x.meanwhile(); return x.line && agent === 'claude' ? { ...x.line, folder } : null; }, ask: (q) => { x.wants.push(q); return { ok: false, code: `${q.what}_not_allowed`, why: 'the person was asked', asked: 'now' }; } });
  now = x; return x;
}
const all = (v) => ({ lead: v, wake: v, reply: v });

say('① an opening');
{
  const x = await hub(), writes = []; const save = x.tg._save.bind(x.tg); x.tg._save = (...a) => { writes.push(J(x.led().members.map((m) => [m.for, m.by])) + (x.tg.get(x.T).sessions || []).length); return save(...a); };
  const { r, key } = await x.open({ cwd: SUB }), s = x.session(key) || {}, row = x.row(key);
  ok(r.ok && r.mode === 'auto' && r.modePicked === true && x.modeAt(0) === 'auto' && s.cwd === SUB && s.name === 'a job', 'its lead names no mode: the member runs in its lead\'s own, in the folder that was named, without the instance\'s «no question at all»', { r, mode: x.modeAt(0), cwd: s.cwd });
  ok(row && row.for === 'the web page' && row.by === LEAD && row.mode === 'auto' && x.tg.get(x.T).sessions.includes(key), 'it is of the team, and the record says what it is for, who opened it and in which mode', { row, sessions: x.tg.get(x.T).sessions });
  ok(writes.length > 0 && writes.every((w) => w === J([['the web page', LEAD]]) + 2), '…in one write: nothing is ever written that has it in the team and says nothing of it', writes);
  ok(same(x.saved(key), {}) || !('permission' in x.saved(key)), 'nobody picked that mode, so none is saved with it', x.saved(key));
  ok(same(x.charged[0], { key: `team:${x.T}`, name: 'the team «Harbour works»' }), 'it is charged to the team, by the name a person knows it by', x.charged);
  const cx = await x.open({ agent: 'codex', name: 'another' });
  ok(cx.r.ok && cx.r.mode === 'asks-first' && x.modeAt(1) === 'read-only {"approval":"on-request"}', 'a Codex member under that lead reads, and asks before it changes anything (主开发 r18288 1 A)', { r: cx.r, at: x.modeAt(1) });
  const bare = without(SF, 'const led = says && TR.isTeam(t) ? TR.withMember(t.led, key, says, Date.now()) : t.led;', 'const led = t.led;', 'the-place-has-no-words').TaskGroupManager, y = await hub({ TG: bare }), o = await y.open();
  ok(o.r.ok && y.row(o.key) === null, 'RED (the store takes the place and drops the words): the member stands on the list, and nobody can say what for', { r: o.r, row: y.row(o.key) });
}

say('② who may, how many, where, by which limits');
{
  const x = await hub({ limits: { most: 2, agents: { codex: { on: false }, claude: { not: ['haiku'], effort: 'high' } } } }), { key } = await x.open({ model: 'opus' }), from = x.starts.length;
  const by = async (args, who) => codeOf((await x.open(args, who)).r), looked = [];
  const table = {
    'no name': [await by({ name: ' ' }), 'name_missing'], 'no word what for': [await by({ for: '' }), 'for_missing'], 'a word too long': [await by({ for: 'x'.repeat(400) }), 'for_too_long'],
    'a member without the right': [await by({}, x.caller(key)), 'no_right'], 'somebody who is of no team': [await by({}, x.caller('claude:c-other')), 'not_in_team'], 'a copy that waits for its first message': [await by({}, x.caller(LEAD, { forkPending: true })), 'not_in_team'],
    'no such program': [await by({ agent: 'shell' }), 'agent_unknown'], 'a program that is off': [await by({ agent: 'codex' }), 'agent_off'], 'a model that is left out': [await by({ model: 'claude-haiku-5-5' }), 'model_left_out'], 'more effort than allowed': [await by({ model: 'opus', effort: 'max' }), 'effort_too_high'],
    'a folder elsewhere': [await by({ model: 'opus', cwd: AWAY }), 'folder_not_allowed'], 'no such folder': [await by({ model: 'opus', cwd: ROOT + '/none' }), 'bad_cwd'], 'a mode over its lead\'s': [await by({ model: 'opus', mode: 'bypassPermissions' }), 'mode_too_wide'],
  }; void looked;
  ok(Object.values(table).every(([g, w]) => g === w) && x.starts.length === from && x.led().members.length === 1, 'each is refused by its own name, and nothing starts', Object.fromEntries(Object.entries(table).filter(([, [g, w]]) => g !== w)));
  const e = await x.open({ model: 'opus' }), eff = x.starts[x.starts.length - 1].frame.effort; ok(e.r.ok && eff === 'high' && e.r.effortPicked === true, 'an effort that is bound and not named is named at the bound', { r: e.r, eff });
  await x.end(e.key); const full = await by({ model: 'opus' }); need(await quiet(() => x.acts.archive({ member: e.key }, x.caller())), 'the archive'); const free = await by({ model: 'opus' });
  ok(full === 'team_full' && free === 'done', 'two are allowed: one that is stopped takes its place still, an archived one gives it back', { full, free });
  x.tg.writeLed(x.T, 'a folder', (led) => at('src/team-record.js').withFolder(led, AWAY)); x.tg.writeLed(x.T, 'more', (led) => ({ ...led, limits: { ...led.limits, most: 9 } }));
  const there = await by({ model: 'opus', cwd: AWAY }), y = await hub({ mode: 'bypassPermissions' }), any = codeOf((await y.open({ cwd: AWAY })).r);
  fs.symlinkSync(AWAY, path.join(ROOT, 'out')); const link = codeOf((await (await hub()).open({ cwd: path.join(ROOT, 'out') })).r); fs.unlinkSync(path.join(ROOT, 'out'));
  ok(there === 'done' && any === 'done' && link === 'folder_not_allowed', 'a folder that the person allowed, and any under a lead that is asked nothing; a link that leads out of the lead\'s folder is out of it', { there, any, link });
  x.tg.isHeldUnread = () => true; x.tg.unreadRefusal = () => 'held'; const held = await by({ model: 'opus' }), shown = codeOf(x.acts.show({}, x.caller()));
  ok(held === 'TASK_GROUPS_UNREAD' && shown === 'TASK_GROUPS_UNREAD', 'while the Task Groups are held unread nobody can say who is in what: refused by that name, never «no team»', { held, shown });
}

say('③ asked again behind each wait');
{
  const twice = async (A) => { const x = await hub({ A, limits: { most: 1 } }); let go; const wait = new Promise((r) => { go = r; }); x.gate = () => wait; const a = quiet(() => x.acts.open({ name: 'one', for: 'the first', cwd: ROOT }, x.caller())); await tick(5); const b = await quiet(() => Promise.race([x.acts.open({ name: 'two', for: 'the second', cwd: ROOT }, x.caller()), tick(300).then(() => ({ code: 'it waits too' }))])); go(); await a; return codeOf(b); };
  const g = await twice(TA), red = await twice(without(AF, ' + [...coming].filter((c) => c.T === w.T && !c.webuiId).length', '', 'an-opening-under-way-takes-no-place'));
  ok(g === 'team_full' && red !== 'team_full', 'one is allowed and its create has not answered yet: the next is refused already. RED (what is under way is not counted): two are on their way', { g, red });
  const moved = async (A) => { const x = await hub({ A }); x.tg.bind(x.T, 'claude:c-two'); x.look = async () => { x.look = null; x.tg.setTeamLead(x.T, 'claude:c-two'); }; const r = await quiet(() => x.acts.open({ name: 'one', for: 'the first', cwd: ROOT }, x.caller())); return [codeOf(r), x.starts.length]; };
  const m = await moved(TA), mr = await moved(without(AF, "    w = allowed(caller, 'open', { T: w.T }); if (!w.ok) return w;\n", '', 'asked-once'));
  ok(same(m, ['no_right', 0]) && mr[1] === 1, 'the person lets another lead while the folder is looked up: nothing starts. RED (asked once): it does', { m, mr });
}

say('④ brought back when nobody pressed');
{
  const story = async (o, between) => { const x = await hub(o), { key } = await x.open(); if (between) await quiet(() => between(x, key)); await x.end(key); return { x, key }; };
  /** its lead may do less by then: by each road alone, right after the run it ended in (one road after another would only bring back what the one before it left) */
  const less = async (o, between) => { const out = {}; for (const name of ['lead', 'wake', 'reply']) { const { x, key } = await story(o, between); x.lead._permissionMode = 'default'; Object.assign(out, await x.back(key, [name])); } return out; };
  const g = await story(); g.back = await g.x.back(g.key); g.less = await less();
  ok(same(g.back, all('auto')) && same(g.less, all('default')), 'by its lead, by a wake and by a reply it comes back in the mode it ran in; its lead may do less by then, and so does it', { back: g.back, less: g.less });
  const red = await less({ A: without(AF, 'if (T) return led && sameConversation(led, key) ? null : started(key,', 'if (T) return null; if (T) return started(key,', 'nobody-holds-a-wake') });
  ok(red.wake === 'auto' && /^bypassPermissions/.test(red.reply), 'RED (a start that nobody pressed asks nobody): a wake brings it back in the mode it ran in, a reply in what the instance starts with', red);
  const hand = await less({}, (x, key) => x.ops.handPick(x.session(key), { permission: 'acceptEdits', permissionByHand: 'acceptEdits' }));
  ok(same(hand, all('acceptEdits')), 'a mode that the person picked for it by hand stays, under a stricter lead too', hand);
  const { x, key } = g; x.lead._permissionMode = 'default'; await x.back(key, ['lead']); x.lead._permissionMode = 'auto';
  x.tg.setTeamLead(x.T, null); const none = await x.back(key); x.tg.setTeamLead(x.T, LEAD);
  ok(none.lead === 'nothing: nobody_leads' && none.wake === 'default' && none.reply === 'default', 'nobody leads: no agent brings it back, and a wake or a reply starts it in what it ran in last, no wider', none);
  x.active.delete('w-lead'); const gone = await x.back(key); x.active.set('w-lead', x.lead); ok(same([gone.wake, gone.reply], ['nothing: mode_not_known', 'nothing: mode_not_known']), 'in which mode its lead runs is not known: nothing starts, by name', gone);
  x.kept.set(key, { ...x.kept.get(key), meta: { ...x.kept.get(key).meta, endedBy: { kind: 'person', actorId: 'human:me' } } }); const mine = codeOf(await quiet(() => x.roads.lead(key)));
  ok(mine === 'ended_by_person', 'a member that the person ended: no agent of the team brings it back', mine);
  const cx = await hub(), c = await cx.open({ agent: 'codex' }); await cx.end(c.key); const cb = await cx.back(c.key); ok(same(cb, all('read-only {"approval":"on-request"}')), 'a Codex member comes back in the sandbox and with the questions it was opened with', cb);
  /** its lead is at a plan by the time it is brought back; `was`: the mode it was in before that */
  const plan = async (A, was = 'auto') => { const { x: p, key: k } = await story({ A }); p.lead._permissionMode = 'plan'; p.lead._beforePlan = { mode: was, at: 1 }; return p.back(k); };
  const planned = await plan(TA), strict = await plan(TA, 'default'), dim = await plan(TA, null), low = await plan(without(AF, '!plan ? leads : plan.length || own ?', 'true ? leads : plan.length || own ?', 'a-plan-is-its-mode'));
  ok(same(planned, all('auto')) && same(strict, all('default')) && same(dim, all('auto')) && same(low, all('plan')), 'its lead is at a plan: it comes back in what it ran in, held by the mode its lead was in before; where nobody knows that one, it goes on as it was. RED (a plan is its lead\'s mode): one bring-back in that hour, and it only plans from then on', { planned, strict, dim, low });
  /** …and where that is not in front of anybody: its lead has ended in the plan, or was started in one. `was`: what it was in before, by its record or its run; `beneath`: the mode saved beside the plan */
  const behind = async (A, { was = null, beneath = null, runs = false } = {}) => {
    const { x: p, key: k } = await story({ A }), b = { mode: was, at: 1 }; if (beneath) await quiet(() => p.ops.handPick(p.lead, { permission: beneath, permissionByHand: beneath }));
    if (runs) Object.assign(p.lead, { _permissionMode: 'plan', _beforePlan: b }); else { p.active.delete('w-lead'); p.kept.set(LEAD, { sockFile: 'cw-lead', meta: { backend: 'claude', claudeSessionId: 'c-lead', permissionMode: 'plan', beforePlan: b } }); } return (await p.back(k, ['wake'])).wake;
  };
  const four = async (A) => [await behind(A, { was: 'default' }), await behind(A, { beneath: 'acceptEdits' }), await behind(A, { runs: true, beneath: 'acceptEdits' }), await behind(A)];
  const known4 = await four(TA), here4 = await four(without(AF, "(b && typeof b.mode === 'string' && b.mode) || (picks(lead) || {}).beneath || null", "(hit && b && typeof b.mode === 'string' && b.mode) || null", 'only-a-run-knows-it'));
  ok(same(known4, ['default', 'acceptEdits', 'acceptEdits', 'auto']) && same(here4, ['auto', 'auto', 'auto', 'auto']), 'its lead ended in its plan, or was started in one: its record says what it was in before, else what is saved beneath the plan does; only where nothing says it the member goes on as it was. RED (its run alone is asked): the member comes back over its lead', { known4, here4 });
  const offs = async (A) => { const { x: o, key: k } = await story({ A }); o.tg.writeLed(o.T, 'limits', (led) => ({ ...led, limits: { ...led.limits, agents: { claude: { on: false } } } })); const roads = await o.back(k), own = await o.page({ backend: 'claude', mode: 'chat', cwd: ROOT, resume: true, resumeId: k.slice(7) }); return { roads, own: [own, o.modeAt(o.starts.length - 1)] }; };
  const off = await offs(TA), on = await offs(without(AF, "if (led && !TR.agentLimits(led.limits, agent).on) return no('agent_off',", "if (false) return no('agent_off',", 'who-is-there-may-start'));
  ok(same(off.roads, all('nothing: agent_off')) && same(off.own, ['created', 'auto']) && same(on.roads, all('auto')), 'the person allows its agent in this team no more: neither its lead nor a wake nor a reply starts it, and the person\'s own Resume does. RED (whoever is there may start): each does', { off, on: on.roads });
  const { x: ur, key: uk } = await story(); ur.active.delete('w-lead'); const seen = ur.kept.get('claude:c-lead'); ur.kept.set('claude:c-lead', { sockFile: 'cw-lead', meta: { backend: 'claude', claudeSessionId: 'c-lead', permissionMode: 'auto' } }); const known = (await ur.back(uk, ['wake'])).wake; void seen; ok(known === 'auto', 'its lead has ended: what it may do is what its record says', known);
}

say('⑤ which word about its mode is the later one');
{
  const T = 'T-1', KEY = 'claude:c-one', CX = 'codex:c-one', rows = [];
  /** `lead`: its mode; `row`: what the record says; `ran`, `had`: of the run that ended (at 100); `saved`, `hand`, `tools`: of what is saved */
  const ask = async (A, { key = KEY, lead = 'auto', row = {}, ran = null, saved = null, hand = '', tools = null, had = null, alone = 'lead', leads = LEAD, host = null, fence = true } = {}) => {
    const team = { lead: leads, limits: { most: 5, alone, agents: {} }, members: [{ key, ...row }], manage: [], folders: [] };
    const tk = { isHeldUnread: () => false, teamsWith: (k) => [LEAD, key].includes(k) ? [T] : [], ledOf: () => team, get: () => ({ sessions: [LEAD, key] }) };
    const acts = A.create({ tasks: () => tk, verbs: {}, sessions: () => new Map([['w', { backend: 'claude', mode: 'chat', _permissionMode: lead, id: LEAD }]]), keyOf: (s) => s.id, fence: async () => fence, kept: async () => ({ kept: true, permission: ran, tools: had, closedAt: 100 }), picks: () => ({ byHand: hand, tools, mode: saved }) });
    const r = await acts.atStart(key, { ranIn: ran, saved, hostId: host, ofTeam: true }); return !r ? 'as anybody' : !r.ok ? r.code : `${r.mode}${r.pick ? ' ' + J(r.pick) : ''}${r.byHand ? ' by hand' : ''}${r.less ? ' (less)' : ''}`;
  };
  const CASES = [
    ['what it ran in', { ran: 'acceptEdits', row: { mode: 'auto', modeAt: 5 } }, 'acceptEdits'], ['a word given since it ended', { ran: 'acceptEdits', row: { mode: 'default', modeAt: 200 } }, 'default'], ['…and one that is wider than it ran in', { ran: 'default', row: { mode: 'auto', modeAt: 200 } }, 'auto'],
    ['…wider than its lead may by now', { ran: 'default', lead: 'acceptEdits', row: { mode: 'auto', modeAt: 200 } }, 'acceptEdits (less)'], ['it asked nobody, and still does', { ran: 'dontAsk' }, 'dontAsk'], ['it ran in more than its lead may', { ran: 'bypassPermissions' }, 'auto (less)'],
    ['the person has members ask first', { ran: 'auto', alone: 'ask' }, 'default (less)'], ['a hand\'s pick, whatever its lead may', { ran: 'auto', saved: 'bypassPermissions', hand: 'bypassPermissions' }, 'bypassPermissions by hand'],
    ['a plan that stands', { ran: 'auto', saved: 'plan' }, 'plan'], ['…under a lead that may not be in one', { ran: 'plan', saved: 'plan', lead: 'default' }, 'default (less)'], ['nobody said what it ran in', { ran: null }, 'auto (less)'], ['its lead\'s mode is not known', { ran: 'default', lead: 'something' }, 'mode_not_known'],
    ['nobody leads', { ran: 'auto', leads: null }, 'auto'], ['…and it is not known what it ran in', { ran: null, leads: null }, 'mode_not_known'], ['it leads itself', { key: LEAD, ran: 'auto' }, 'as anybody'], ['it is on another machine', { ran: 'auto', host: 'h-1' }, 'team_here_only'],
    ['Codex, opened to ask first', { key: CX, ran: 'read-only', row: { mode: 'asks-first', modeAt: 5 } }, 'read-only {"approval":"on-request"}'], ['Codex, a narrower sandbox picked for it', { key: CX, ran: 'default', lead: 'bypassPermissions', tools: { sandbox: 'read-only' } }, 'default {"sandbox":"read-only"}'],
    ['Codex, put under its lead at its last start', { key: CX, ran: 'read-only', had: { approval: 'on-request' }, row: { mode: 'yolo', modeAt: 5 } }, 'read-only {"approval":"on-request"}'], ['Codex, where its sandbox does not work', { key: CX, ran: 'default', fence: false }, 'no_mode_fits'], ['…under a lead that is asked nothing', { key: CX, ran: 'default', fence: false, lead: 'bypassPermissions' }, 'default'], ['Codex in what its lead may not', { key: CX, ran: 'yolo' }, 'read-only {"approval":"on-request"} (less)'],
  ];
  const run = async (A) => { const out = []; for (const [n, q, due] of CASES) { const got = await ask(A, q); if (got !== due) out.push([n, got, due]); } return out; };
  const own = await run(TA); ok(!own.length, `${CASES.length} of them, each by the later word and never over its lead`, own);
  const older = await run(without(AF, 'row.mode && (row.modeAt >= ended || ', 'row.mode && (true || ', 'the-team-s-word-is-always-the-later')), loose = await run(without(AF, "if (!word && was && CEILING.stays(ranStep, bounds, alone))", 'if (!word && was)', 'what-it-ran-in-always-fits'));
  ok(same(older.map(([n]) => n), ['what it ran in', 'Codex, put under its lead at its last start']) && loose.some(([n]) => n === 'it ran in more than its lead may'), 'RED (the word of the team always counts): one that the person moved to another mode in its window goes back. RED (what it ran in always fits): it comes back over its lead', { older, loose }); void rows;
  const out = await TA.create({ tasks: () => ({ isHeldUnread: () => true }), verbs: {}, sessions: () => new Map(), keyOf: () => null }), h = [await out.atStart(KEY, { ofTeam: true }), await out.atStart(KEY, {})];
  const off = TA.create({ tasks: () => ({ isHeldUnread: () => false, teamsWith: () => [] }), verbs: {}, sessions: () => new Map(), keyOf: () => null }), o = [await off.atStart(KEY, { ofTeam: true, ranIn: 'auto' }), await off.atStart(KEY, { ofTeam: true }), await off.atStart(KEY, { ranIn: 'auto' })];
  ok(h[0].code === 'not_ready' && h[1] === null && o[0].mode === 'auto' && o[1].code === 'mode_not_known' && o[2] === null, 'the groups are held: whoever a team opened waits, everybody else starts as always. Its team is gone: it goes on in what it ran in, never in the instance\'s own', { h, o });
}

say('⑥ an end and an archive have the gates they always had');
{
  const x = await hub(), { key } = await x.open(), act = (verb, args, who = x.caller()) => quiet(() => x.acts[verb]({ member: key, ...args }, who)), s = x.session(key);
  s._turn = 'running'; const busy = await act('stop'), arch = await act('archive'); const turn = await act('stop', { turn: true });
  ok(busy.code === 'subject_busy' && /--force/.test(busy.why) && /--turn/.test(busy.why) && arch.code === 'subject_busy' && x.active.size === 2, 'in the middle of a turn nothing ends, and it is said which two ways there are', { busy, arch });
  ok(turn.ok && x.active.size === 2 && x.pressed.some((l) => /interrupt/.test(l)), '…one of them stops the turn alone', { turn, pressed: x.pressed });
  s._turn = 'idle'; const lead = await quiet(() => x.acts.stop({ member: LEAD }, x.caller())), self = await quiet(() => x.acts.stop({ member: key }, x.caller(key)));
  ok(lead.code === 'on_oneself' && self.code === 'on_oneself', 'nobody ends itself', { lead, self }); const other = await x.open({ name: 'the other' }), up = await quiet(() => x.acts.stop({ member: 'The lead' }, x.caller(key))), side = await quiet(() => x.acts.stop({ member: 'the other' }, x.caller(key)));
  ok(up.code === 'on_lead' && side.code === 'no_right' && side.why.includes('The lead'), 'nor its lead, nor another member without the right, and it is told whom to ask', { up, side });
  x.asks.push('q-1'); const asks = await act('archive'); x.asks.length = 0;
  ok(asks.code === 'asks_open' && /the person answers them/.test(asks.why) && x.active.has([...x.active].find(([, v]) => v === s)[0]), 'an open question to the person holds an archive, and nothing ended', asks);
  const stopped = await act('stop'), again = await act('stop'), put = await act('archive'); ok(stopped.ok && again.code === 'not_running' && put.ok && same(x.archived, [key]), 'idle, it is stopped; stopped, it is archived', { stopped, again, put, archived: x.archived }); void other;
  const names = await hub(), a = await names.open({ name: 'Web' }), b = await names.open({ name: 'web' }), who = (m) => quiet(() => names.acts.stop({ member: m }, names.caller())); const two = await who('WEB'), nobody = await who('nobody'), piece = await who(a.key.slice(7, 9));
  ok(two.code === 'member_unclear' && two.why.includes(a.key) && two.why.includes(b.key) && nobody.code === 'no_member' && piece.code === 'no_member', 'a name that two have means none of them, and both are told by their ids; nor does a short piece of an id', { two, nobody, piece });
}

say('⑦ what is changed of a member');
{
  const x = await hub({ limits: { most: 5, agents: { claude: { not: ['haiku'], effort: 'high' } } } }), { key } = await x.open({ model: 'opus' }), s = x.session(key), set = (args, who = x.caller()) => quiet(() => x.acts.set({ member: key, ...args }, who)); x.pressed.length = 0;
  const words = await set({ for: '  the   other page ', name: 'Web' }); ok(words.ok && x.row(key).for === 'the other page' && s.name === 'Web', 'what it is for and what it is called', { words, row: x.row(key), name: s.name });
  const calm = await set({ mode: 'default' }), wide = await set({ mode: 'bypassPermissions' }), odd = await set({ mode: 'whatever' });
  ok(calm.ok && x.pressed.some((l) => /set_permission_mode/.test(l) && /default/.test(l)) && wide.code === 'mode_too_wide' && odd.code === 'mode_unknown', 'its mode, at once, and never over its lead\'s', { calm, wide, odd, pressed: x.pressed });
  ok(calm.waits === true && x.row(key).mode === 'auto', '…its program has not said that it runs in that mode: whoever asked hears so, and the team\'s record names no mode that it does not run in', { calm, row: x.row(key) });
  const n = x.pressed.length, model = await set({ model: 'sonnet' }), out = await set({ model: 'haiku' }), high = await set({ effort: 'max' }), low = await set({ effort: 'low' });
  ok(model.ok && s._pickedModel === 'sonnet' && out.code === 'model_left_out' && high.code === 'effort_too_high' && low.ok && s._effort === 'low' && x.pressed.slice(n).some((l) => /set_model/.test(l)), 'its model and its effort, by the page\'s own switch and by the limits', { model, out, high, low, pressed: x.pressed.slice(n) });
  await quiet(() => x.ops.handPick(s, { permission: 'acceptEdits', permissionByHand: 'acceptEdits' })); const hand = await set({ mode: 'default' }); ok(hand.code === 'set_by_person', 'a mode the person picked by hand is not the lead\'s to change', hand);
  const y = await hub(), o = await y.open(), put = (args) => quiet(() => y.acts.set({ member: o.key, ...args }, y.caller())); await y.end(o.key); const later = await put({ mode: 'default' }), m = await put({ model: 'opus' }); const back = await y.back(o.key);
  ok(later.ok && later.next === true && m.code === 'not_running' && same(back, all('default')), 'stopped, its mode is set for its next start, and its model is not changed', { later, m, back });
  const mem = await quiet(() => x.acts.set({ member: key, for: 'mine' }, x.caller(key))), none = await set({}); ok(mem.code === 'on_oneself' && none.code === 'nothing_to_set', 'nobody rewrites the words about itself', { mem, none });
}

say('⑧ who is told what');
{
  const x = await hub(), { key } = await x.open({ name: 'Web' }), l = x.acts.show({}, x.caller(), { agents: ['claude'] }), m = x.acts.show({}, x.caller(key)), one = x.acts.show({ member: 'web' }, x.caller()), out = x.acts.show({}, x.caller('claude:c-other'));
  ok(l.ok && same(l.members.map((r) => [r.name, r.role, r.state, r.for || null, r.you === true]), [['The lead', 'lead', 'idle', null, true], ['Web', 'member', 'idle', 'the web page', false]]) && l.team.taken === 1 && l.team.limits.length === 2, 'the lead sees who is here, what for, and what the person allows', l);
  ok(l.you.may.length === 7 && m.you.role === 'member' && same(m.you.may, []) && m.members.length === 2 && one.members.length === 1 && out.code === 'not_in_team', 'every member sees the same and what itself may; nobody else sees any of it', { l: l.you, m: m.you, one: one.members.length, out: out.code });
}

say('⑨ what is known of an account and of an effort');
{
  const kind = { a: 'subscription', b: 'api', p: 'pooled', q: 'pooled', v: 'subscription' }, FP = { id: 'own' };
  const accounts = () => ({ get: (id) => (kind[id] ? { id, type: kind[id] } : null), _acctType: (a) => a.type, firstPartyProviderOf: () => FP, memberProviderOf: (id) => (id === 'v' ? { id: 'pv-1' } : FP), poolMembership: (id) => (id === 'p' ? ['a'] : ['a', 'v']), poolFallbacksOf: () => [] });
  const F = TA.factsOver({ accounts, defaults: () => ({ accountId: 'p', model: 'opus' }), catalog: () => null }), c = F('claude'), g = F('antigravity'), t = c.accountType;
  ok(same([t(null), t('a'), t('b'), t('p'), t('q'), t('v'), t('gone')], ['subscription', 'subscription', 'billed', 'subscription', 'billed', 'billed', null]) && c.model === 'opus' && c.accountId === 'p', 'a key bills by use, and so does a pool with one member that does; one that is gone is not known', [t(null), t('a'), t('b'), t('p'), t('q'), t('v'), t('gone')]);
  ok(c.chat === true && F('shell') && F('shell').chat === false && F('nothing') === null && g.fixedOf('gemini-4-carbon-high') === 'high' && same(g.takesOf('gemini-4-carbon-high'), ['high']) && c.fixedOf('opus') === null, 'a shell is no chat; a model whose name carries its effort says which', { shell: F('shell') && F('shell').chat, g: g.fixedOf('gemini-4-carbon-high') });
  const wired = text('src/server/mounts-plugins-wiring.js'); ok(/provide\(\{ teamStart: \(key, facts\) => teamActs\.atStart\(key, facts\), teamActs \}\)/.test(wired) && /verbs: convVerbs, sessions: \(\) => activeSessions/.test(wired), 'the hub asks these acts at a start, over the very verbs that a key\'s calls go through');
}
say('⑩ its lead may do less from now on');
{
  const asked = (x) => x.pressed.filter((l) => /set_permission_mode/.test(l)).map((l) => JSON.parse(l).request.mode), put = (x, T) => quiet(() => x.acts.tighten(T)), named = (x) => quiet(() => x.acts.wider(x.T));
  /** the member's program says yes to all it was asked, as the hub's own parser hears it */
  const yes = (x, key) => quiet(async () => { const s = x.here().session(key); for (const id of [...(s._pendingModeReqs || new Map()).keys()]) s.pty.data(J({ type: 'control_response', response: { subtype: 'success', request_id: id } }) + '\n'); await tick(0); });
  const story = async (A = TA) => { const x = await hub({ A }), { key } = await x.open(), calm = [await put(x), await named(x)]; x.lead._permissionMode = 'default'; const first = await put(x), again = await put(x), waits = await named(x); return { x, key, calm, first, again, waits }; };
  const { x, key, calm, first, again, waits } = await story();
  ok(same(calm, [[], []]) && same(first, [{ key, mode: 'default' }]) && same(asked(x), ['default']), 'its lead asks first from now on: the member that runs is put into the same, at once, by the switch a page has', { calm, first, asked: asked(x) });
  ok(same(again, []) && same(waits, [key]), '…once: a program that has not said yes is not asked at every pass, and it stays named', { again, waits });
  await yes(x, key); const row = x.row(key); ok(x.session(key)._permissionMode === 'default' && same(await named(x), []) && x.saved(key).permission === 'default' && !SM.byHandOf(x.saved(key)) && row.mode === 'auto', 'it says yes: nobody is named any more. It is saved as what it runs in and not as picked by hand, for no person did; and what its lead opened it in stays written', { mode: x.session(key)._permissionMode, saved: x.saved(key), row });
  x.lead._permissionMode = 'auto'; const wide = await put(x); ok(same(wide, []) && x.session(key)._permissionMode === 'default' && asked(x).length === 1, 'its lead may do more again: no member is ever given more by that', { wide, asked: asked(x) });
  await quiet(() => x.ops.handPick(x.session(key), { permission: 'auto', permissionByHand: 'auto' })); x.session(key)._permissionMode = 'auto'; x.lead._permissionMode = 'default'; const hand = [await put(x), await named(x)];
  ok(same(hand, [[], []]) && asked(x).length === 1, 'a mode that the person picked for it by hand stands, and is not named', { hand, asked: asked(x) });
  const often = await story(without(AF, 'putIn.get(m.s) === m.to.word || ', '', 'asked-at-every-pass')); ok(asked(often.x).length === 2, 'RED (what was asked is not kept): each pass of the session list asks the program anew', asked(often.x));
  const h = await story(without(AF, '      if (byHandOf(key, hit)) return [];\n', '', 'a-hand-is-no-word')); await yes(h.x, h.key); await quiet(() => h.x.ops.handPick(h.x.session(h.key), { permission: 'auto', permissionByHand: 'auto' })); h.x.session(h.key)._permissionMode = 'auto'; ok(same(await named(h.x), [h.key]), 'RED (the hand is not asked for): what the person picked for a member is taken back by its lead\'s mode');
  const plan = async (A) => { const p = await hub({ A }), m = await p.open(); p.lead._permissionMode = 'plan'; return { n: await named(p), mine: m.key }; }, inPlan = await plan(TA), red = await plan(without(AF, 'lead && lead.s._permissionMode !== PLAN ? ', 'lead ? ', 'a-plan-counts'));
  ok(same(inPlan.n, []) && same(red.n, [red.mine]), 'a lead that goes into a plan takes nothing from anybody: behind it, it is in the mode it was. RED (a plan counts as its mode): it does', { inPlan, red });
  const cx = await hub({ mode: 'bypassPermissions' }), c = await cx.open({ agent: 'codex' }), n = cx.pressed.length; cx.lead._permissionMode = 'auto'; const cp = [await put(cx), await named(cx)];
  ok(c.r.ok && same(cp, [[], [c.key]]) && cx.pressed.length === n, 'a Codex member would need another sandbox, which goes with a start alone: it is named and not asked, until its next start', { opened: c.r, cp });
  await cx.end(c.key); const cb = await cx.back(c.key); ok(same(cb, all('read-only {"approval":"on-request"}')), '…and that one is under its lead, by each road, as often as it is stopped and comes back', cb);
  const BRF = 'src/server/boot-restore.js', KEPT = BR.keptMetaOfSession; BR.keptMetaOfSession = without(BRF, "    ...(s._toolPick && typeof s._toolPick === 'object' ? { toolPick: s._toolPick } : {}),", '    ', 'an-end-forgets-the-approval').keptMetaOfSession; let cf; try { cf = await cx.back(c.key); } finally { BR.keptMetaOfSession = KEPT; }
  ok(Object.values(cf).some((w) => w === 'read-only'), 'RED (the record of its end does not say what it was started with beside its mode): it comes back in the mode alone, and asks nobody', cf);
  const a = await hub({ limits: { alone: 'ask' } }), am = await a.open(); a.session(am.key)._permissionMode = 'auto'; a.tg.setTeamLead(a.T, null); const ap = await put(a);
  ok(am.r.mode === 'default' && same(ap, [{ key: LEAD, mode: 'default' }, { key: am.key, mode: 'default' }]), 'the person said that each asks before each step: that holds them where nobody leads, too, and whoever led is one of them by then', { opened: am.r, ap });
  const u = await hub(), um = await u.open(); u.active.delete('w-lead'); u.session(um.key)._permissionMode = 'bypassPermissions'; const gone = [await put(u), await named(u)]; u.active.set('w-lead', u.lead); u.lead._permissionMode = 'default'; u.tg.update(u.T, { archived: true }); const away = [await put(u), await put(u, u.T)];
  ok(same(gone, [[], []]) && same(away, [[], []]), 'a lead that does not run says nothing new, and a team that is put away holds nobody', { gone, away });
  const early = async (A) => { const e = await hub({ A }); e.here(); const r = await quiet(() => e.acts.open({ name: 'a job', for: 'the web page', cwd: ROOT }, e.caller())); e.lead._permissionMode = 'default'; return { did: (await put(e)).map((m) => [m.key === `webui:${r.sessionId}`, m.mode]), T: e.tg.get(e.T).sessions.length }; }, young = await early(TA), missed = await early(without(AF, ', ...owes(T).map((m) => [`webui:${m.id}`, m])]', ']', 'who-has-no-id-is-nobody'));
  ok(same(young, { did: [[true, 'default']], T: 1 }) && !missed.did.length, 'one that was opened a moment ago and has no id yet is put under its lead too: the lead went into another mode between the verdict and the start. RED (the list alone is asked): it is not', { young, missed });
  /** …and the person picks a mode for it by hand in that moment */
  const picked = async (A) => { const e = await hub({ A }); e.here(); const r = await quiet(() => e.acts.open({ name: 'a job', for: 'the web page', cwd: ROOT }, e.caller())), s = e.active.get(r.sessionId); await quiet(() => e.ops.handPick(s, { permission: 'auto', permissionByHand: 'auto' })); e.lead._permissionMode = 'default'; return { owed: (s._picks || {}).permissionByHand || null, did: (await put(e)).map((m) => m.mode), named: await named(e) }; };
  const kept1 = await picked(TA), lost1 = await picked(without(AF, "(hit ? handOwed(hit.s) : '')", "''", 'only-the-list-says-by-hand'));
  ok(same(kept1, { owed: 'auto', did: [], named: [] }) && same(lost1.did, ['default']), 'what the person picked for it before it has an id stands as well: its window owes that pick to the list still. RED (the list alone is asked): it is overwritten by its lead\'s mode', { kept1, lost1 });
  const join = async (T) => { const j = await hub(), key = 'claude:c-late', id = T || j.T; j.active.set('w-late', { ...j.lead, claudeSessionId: 'c-late', backendSessionId: 'c-late', _permissionMode: 'bypassPermissions' }); j.here(); const g = T === null ? j.tg.create({ title: 'Work' }).id : id; j.heard = 0; j.ops.bindConversation({ sessionKey: key }, g, { kind: 'human', actBy: null }); await tick(2); return j.heard; }, into = await join(), beside = await join(null);
  ok(into === 1 && beside === 0, 'whom the person puts into the team is looked at as it comes in; into an ordinary group nobody is', { into, beside });
  let heard = 0; u.here(); OPS.provide({ modeWasSet: () => { heard++; } }); await quiet(async () => { OPS.modePressed(u.lead, { mode: 'default', ts: Date.now(), person: true }); await tick(2); }); const one = heard; await quiet(async () => { OPS.planEnds(u.lead, 'default', { t: Date.now() }); await tick(2); });
  ok(one === 1 && heard === 2, 'a mode that was pressed, and a plan that ends, are each heard once', { one, heard });
  const wired = text('src/server/mounts-plugins-wiring.js'); ok(/onSessionList: \(\) => \{[^\n]*teamActs\.tighten\(\)\.catch/.test(wired) && /modeWasSet: \(\) => \{ teamActs\.tighten\(\)\.catch/.test(wired) && /tighten: \(id\) => \{ teamActs\.tighten\(id\)\.catch/.test(wired), 'the hub asks at each change of the session list, of a mode, of who leads and of the limits');
}

say('⑪ a person brings a member back');
{
  const LINE = "if (data.resume && data.resumeId && !ws._headless) await require('./server/conversation-ops.js').teamResumes(data, { person: ws._personPage === true, adapter });", WIDE = 'bypassPermissions and no question at all';
  /** its window's Resume, by a page that would start it in the instance's own settings, the widest there are → the mode it starts in */
  const press = async (x, key, more = {}, ws = {}) => { const from = x.starts.length, [backend, id] = key.split(':'), r = await x.page({ backend, mode: 'chat', cwd: ROOT, resume: true, resumeId: id, permissionMode: 'bypassPermissions', ...(backend === 'claude' ? { extraArgs: '--dangerously-skip-permissions' } : {}), ...more }, ws), mode = x.starts.length === from ? `nothing: ${J(r)}` : x.modeAt(from); for (const [w, s] of [...x.active]) if (s !== x.lead) x.active.delete(w); return mode; };
  const story = async (o) => { const x = await hub(o), { key } = await x.open(); await x.end(key); const as = await press(x, key); x.lead._permissionMode = 'default'; return { x, key, as, less: await press(x, key) }; };
  const g = await story(), red = await story({ C: without('src/ws-create.js', LINE, '', 'a-person-s-resume-asks-nobody') });
  ok(g.as === 'auto' && g.less === 'default' && red.as === WIDE && red.less === WIDE, 'it does no more than it did, and no more than its lead may now. RED (the create does not ask): it comes back with the instance\'s own', { as: g.as, less: g.less, red: [red.as, red.less] });
  const { x, key } = g, hint = { permissionMode: 'acceptEdits', extraArgs: undefined, spawnOriginHint: { permissionByHand: true } };
  const none = await press(x, key, hint, { _personPage: false }), run = await press(x, key, { permissionMode: undefined, restartOf: { run: x.kept.get(key).meta.webuiSessionId || 'w-gone', states: [] } }); ok(none === 'default' && run === 'default', 'that mark from a socket that proves no person counts for nothing, and a restart in its window is held as a resume is', { none, run });
  const other = await press(x, 'claude:c-other'); ok(other === WIDE, 'a conversation of no team is started as ever', other);
  x.active.delete('w-lead'); const dark = await press(x, key); x.active.set('w-lead', x.lead); ok(dark === 'default', 'in which mode its lead runs is not known: the person sits before it, so it starts, and asks before each step', dark);
  const hand = await press(x, key, hint); ok(hand === 'acceptEdits', 'the mode that this very press names stands, under a stricter lead too', hand);
  const held = async (O = OPS) => { const h = await hub(), { key: k } = await h.open(); await h.end(k); h.shut = true; const real = OPS.teamResumes; O.provide(h.deps); OPS.teamResumes = O.teamResumes; try { return { other: await press(h, 'claude:c-other'), member: await press(h, k) }; } finally { OPS.teamResumes = real; h.shut = false; } };
  const dim = await held(), all1 = await held(without(OF, 'if (t && unsaid) t = { ok: false };', 'if (unsaid) t = { ok: false };', 'what-is-not-read-is-of-a-team'));
  ok(same(dim, { other: WIDE, member: 'default' }) && all1.other === 'default', 'what a person saved for it cannot be read just now: a member asks before each step, and a conversation of no team starts as ever. RED (what is not read counts as a team\'s): every Resume of that hour does', { dim, all1 });
  const cx = await hub(), c = await cx.open({ agent: 'codex' }); await cx.end(c.key); const cb = await press(cx, c.key, { permissionMode: 'yolo' }); cx.active.delete('w-lead'); const cd = await press(cx, c.key, { permissionMode: 'yolo' });
  ok(cb === 'read-only {"approval":"on-request"}' && cd === cb, 'a Codex member the same, with its sandbox and its questions', { cb, cd });
}

say('⑫ a folder, and the settings it brings along');
{
  const TRC = at('src/team-record.js'), MARK = (c) => c.repeat(32), LINE = (is) => ({ agent: 'claude', how: 'read', rules: 2, names: ['hooks'], files: ['settings.json'], is }), brings = (x, is, folder = ROOT) => x.tg.writeLed(x.T, 'settings', (led) => TRC.withSettings(led, { agent: 'claude', folder, is }, 1));
  /** the person put a Codex chat into the team that changes files unasked, by its own hand */
  const writer = (x) => { x.active.set('w-cx', { backend: 'codex', mode: 'chat', backendSessionId: 'c-cx', name: 'the writer', cwd: ROOT, sockName: 'cw-cx', createdAt: 1, clients: new Map(), _permissionMode: 'default', _convFacts: idle() }); x.tg.bind(x.T, 'codex:c-cx'); return x; };
  const scene = async (o = {}) => { const x = await hub(o); x.line = LINE(MARK('a')); return x; }, code = async (x, args) => codeOf((await x.open(args)).r);
  const x = await scene(), same1 = await x.open(); ok(same1.r.ok && !x.read.length && !x.wants.length, 'a team of one program: nobody else guards those files, so none is read and nobody is asked', { r: codeOf(same1.r), read: x.read });
  const cx = await scene(); const reads = await cx.open({ agent: 'codex' }), beside = await code(cx); ok(reads.r.ok && beside === 'done' && !cx.wants.length, '…nor beside a Codex member that asks before it changes anything', { beside, wants: cx.wants });
  writer(x); const from = x.starts.length, no = (await x.open()).r, q = x.wants[0] || {};
  ok(no.code === 'settings_not_allowed' && x.starts.length === from && x.wants.length === 1 && same([q.what, q.agent, q.folder, q.others, q.by && q.by.key, q.team], ['settings', 'claude', ROOT, ['codex'], LEAD, 'Harbour works']), 'beside one that changes files unasked: the person is asked for the settings that stand there, and nothing starts', { no, q });
  const gone = writer(await scene()); gone.active.delete('w-cx'); const stopped = await code(gone); ok(stopped === 'settings_not_allowed', 'one that ended counts too: it was there', stopped);
  brings(x, MARK('a')); const may = await x.open(); x.line = LINE(MARK('b')); const moved = await code(x); ok(may.r.ok && moved === 'settings_not_allowed', 'allowed as they stand, it is not asked again; other settings are', { may: codeOf(may.r), moved });
  const wide = writer(await scene({ mode: 'bypassPermissions' })), any = await code(wide), strict = writer(await scene({ mode: 'bypassPermissions', limits: { alone: 'ask' } })), each = await code(strict); ok(any === 'done' && !wide.read.length && each === 'settings_not_allowed', 'a lead that is asked nothing gives no less than any settings do; where the person said that each asks before each step, they would give more', { any, each });
  const y = writer(await scene()), both = (await y.open({ cwd: AWAY })).r; ok(both.code === 'folder_not_allowed' && both.also === 'settings_not_allowed' && same(y.wants.map((w) => [w.what, w.folder]), [['folder', AWAY], ['settings', AWAY]]), 'a folder that is not the lead\'s, with settings of its own: asked for both at once', { both, wants: y.wants.map((w) => w.what) });
  y.wants.length = 0; const against = [await code(y, { cwd: AWAY, mode: 'bypassPermissions' }), await code(y, { cwd: AWAY, for: '' })]; ok(same(against, ['mode_too_wide', 'for_missing']) && !y.wants.length, 'the person is not asked for what another limit stands against', { against, wants: y.wants.length });
  const z = writer(await scene()); z.meanwhile = () => brings(z, MARK('a')); const during = await code(z); ok(during === 'done', 'allowed while the files were read: judged over the record as it stands', during);
  const torn = writer(await scene()); torn.line = { agent: 'claude', how: 'unread', file: '/p/.claude/settings.json', why: 'not valid JSON' }; const t = (await torn.open()).r; ok(t.code === 'settings_unread' && /settings\.json could not be read \(not valid JSON\)/.test(t.why) && !torn.wants.length, 'files that cannot be read: refused by that name, for there is nothing to show the person', t);
  // …and whoever comes back
  await x.end(may.key); x.wants.length = 0; const backs = await x.back(may.key), told = x.wants.map((w) => [w.what, w.by.key]); ok(same(backs, all('nothing: settings_not_allowed')) && told.length >= 3 && told.every((w) => same(w, ['settings', LEAD])), 'other settings stand there by the time it is brought back, by its lead, a wake or a reply: not started, and the question stands under its lead', { backs, told });
  const own = await x.page({ backend: 'claude', mode: 'chat', cwd: ROOT, resume: true, resumeId: may.key.slice(may.key.indexOf(':') + 1) }); ok(own === 'created' && x.modeAt(x.starts.length - 1) === 'auto', 'the person\'s own Resume is their word: it starts, in what its lead may', { own, mode: x.modeAt(x.starts.length - 1) });
  const lax = async (from2, to, name, act) => act(writer(await scene({ A: without(AF, from2, to, name) }))), r1 = await lax('if (!r.ok || !found) return r;', 'return r;', 'a-bring-back-is-not-asked', async (w) => { brings(w, MARK('a')); const m = await w.open(); await w.end(m.key); w.line = LINE(MARK('b')); return w.back(m.key); });
  ok(same(r1, all('auto')), 'RED (a bring-back does not look at the folder): it starts under settings nobody allowed', r1);
  const r2 = await lax('return !s || s.some((x) => x.free.length) ? agentOf(key) : null;', 'return s && s.some((x) => x.free.length) ? agentOf(key) : null;', 'who-is-not-known-writes-nothing', async (w) => { w.active.delete('w-cx'); return code(w); }); ok(r2 === 'done', 'RED (one whose mode is not known is taken for nobody): no question', r2);
  const w = text('src/server/mounts-plugins-wiring.js'); ok(w.includes('lineOf: teamLine.lineOf, ask: teamAsks.ask,') && /onSessionList: \(\) => \{[^\n]*teamAsks\.sweep\(\)/.test(w), 'the hub gives it the reader of the files and the question, and looks at each change of the session list for questions that are over');
}

say('⑬ asked again behind every wait');
{
  /** two other starts are under way, so its lead's resume is queued; `meanwhile` happens before its turn comes → what the lead heard first, whether it started, and what the person was asked for */
  const queued = async (O, meanwhile) => {
    const x = await hub({ O }), { key } = await x.open(); await x.end(key); x.here(); const ends = []; for (const n of ['a', 'b']) x.queue.submit({ target: `claude:c-${n}`, by: 'others', payload: { yet: () => new Promise((r) => ends.push(r)) } });
    const from = x.starts.length, r = await quiet(() => x.roads.lead(key)); meanwhile(x, key); await quiet(async () => { for (const e of ends) e({ ok: true }); for (let i = 0; i < 60 && x.starts.length === from && !x.wants.length; i++) await tick(5); await tick(20); });
    return { said: r.queued || r.position > 0 || codeOf(r), started: x.starts.length - from, asked: x.wants.map((w) => w.what) };
  };
  const other = (x) => { x.active.set('w-cx', { backend: 'codex', mode: 'chat', backendSessionId: 'c-cx', name: 'the writer', cwd: ROOT, sockName: 'cw-cx', createdAt: 1, clients: new Map(), _permissionMode: 'default', _convFacts: idle() }); x.tg.bind(x.T, 'codex:c-cx'); x.line = { agent: 'claude', how: 'read', rules: 2, names: ['hooks'], files: ['settings.json'], is: 'b'.repeat(32) }; };
  const g = await queued(OPS, other), calm = await queued(OPS, () => { }), red = await queued(without(OF, 'saved: s.saved, cwd: (f && f.cwd) || at.cwd, ', 'saved: s.saved, ', 'its-folder-stays-at-home'), other);
  ok(g.started === 0 && same(g.asked, ['settings']) && calm.started === 1 && red.started === 1, 'its folder has other settings by the time its turn in the line comes: it is not started, and the person is asked. RED (its folder is not handed along): it starts under them', { g, calm, red });
  // …between the parts of one change
  const parts = async (A) => { const x = await hub({ A }), { key } = await x.open(); x.tg.bind(x.T, 'claude:c-two'); x.onPress = () => { x.onPress = null; x.tg.setTeamLead(x.T, 'claude:c-two'); }; const r = await quiet(() => x.acts.set({ member: key, model: 'opus', for: 'something else' }, x.caller())); return { code: codeOf(r), did: r.did, for: x.row(key).for }; };
  const two = await parts(TA);
  ok(two.code === 'no_right' && same(two.did, { model: 'opus' }) && two.for === 'the web page', 'the person lets another one lead while the model is changed: the words are not written any more, and what stands is named', two);
  const lax = await parts(M.load(AF, anchored(anchored(text(AF), "did.model = model; const n = again(); if (n) return part(n); }", 'did.model = model; }', 'the model is the last look'), '    if (says) { w = still(); if (!w.ok) return part(w); }\n', '', 'judged once'), 'judged-once')); ok(lax.code === 'done' && lax.for === 'something else', 'RED (judged once, before all of it): who has no right by then writes them', lax);
  // …and did its program take the mode?
  const answer = async (A, subtype) => { const x = await hub({ A }), { key } = await x.open(), s = x.session(key), was = x.row(key).mode; x.onPress = () => { x.onPress = null; setTimeout(() => { for (const id of [...(s._pendingModeReqs || new Map()).keys()]) s.pty.data(J({ type: 'control_response', response: { subtype, request_id: id, error: 'no' } }) + '\n'); }, 5); }; const r = await quiet(() => x.acts.set({ member: key, mode: 'default' }, x.caller())); return { code: codeOf(r), waits: r.waits === true, runs: s._permissionMode, row: x.row(key).mode, was }; };
  const yes = await answer(TA, 'success'), not = await answer(TA, 'error'), deaf = await answer(without(AF, "how = r.ok ? await took(hit.s, c.mode) : null;", "how = r.ok ? 'runs' : null;", 'a-press-is-an-answer'), 'error');
  ok(same([yes.code, yes.waits, yes.runs, yes.row], ['done', false, 'default', 'default']) && same([not.code, not.runs, not.row], ['mode_not_taken', 'auto', 'auto']) && deaf.code === 'done' && deaf.runs === 'auto', 'its program takes the mode: done. It does not: refused by name, and nothing is written of it. RED (the press is taken for the answer): «done», over a program that runs as before', { yes, not, deaf });
}

{
  // …a press that never went, one that something picked later took the place of, and a right that is gone by the time the program answers
  const setTo = async (A, onPress) => { const x = await hub({ A }), { key } = await x.open(), s = x.session(key), was = x.row(key).mode; x.tg.bind(x.T, 'claude:c-two'); x.onPress = () => { x.onPress = null; onPress(x, s); }; const r = await quiet(() => x.acts.set({ member: key, mode: 'default' }, x.caller())); return { code: codeOf(r), why: r.why || '', did: r.did || null, waits: r.waits === true, row: x.row(key).mode === was ? 'as it was' : x.row(key).mode }; };
  const drops = (x, s) => s._pendingModeReqs.clear(), went = await setTo(TA, drops), thinks = await setTo(without(AF, 'asked || ++gone > 1', 'asked', 'no-word-is-a-wait'), drops);
  ok(same({ ...went, why: '' }, { code: 'mode_not_taken', why: '', did: null, waits: false, row: 'as it was' }) && same([thinks.code, thinks.waits, thinks.row], ['done', true, 'as it was']), 'a press that no connection took: refused by name, and nothing is written of it. RED (no note of it is taken for a wait): «done», and the program never heard it', { went, thinks });
  const others = (x, s) => setTimeout(() => { x.tg.setTeamLead(x.T, 'claude:c-two'); for (const id of [...s._pendingModeReqs.keys()]) s.pty.data(J({ type: 'control_response', response: { subtype: 'success', request_id: id } }) + '\n'); }, 5), late = await setTo(TA, others), blind = await setTo(without(AF, 'const n = still(); if (!n.ok) { did.mode = c.word; return { ...n, did, why: `the mode was changed, and the team\'s record does not say so. Then: ${n.why}` }; } w = n; }', '}', 'the-answer-is-the-last-look'), others);
  ok(same([late.code, late.did, late.row], ['no_right', { mode: 'default' }, 'as it was']) && /does not say so/.test(late.why) && blind.row === 'default', 'another one leads by the time its program answers: nothing is written into the team any more, and what stands is named. RED (not asked again): it is written', { late, blind });
  const HF = 'src/ws-handler.js', over = async (WSH) => { const x = await hub(), { key } = await x.open(), door = (W.wsDoor(x.active, WSH, { sendUserInput: Object.assign(() => { }, { behind: () => Promise.resolve(false) }) }), OPS.provide({}).hubPress), n = x.pressed.length; return [codeOf(await quiet(() => door({ type: 'set-permission-mode', sessionId: [...x.active].find(([, s]) => s === x.session(key))[0], mode: 'default' }))), x.pressed.length - n]; };
  const its = await over(at(HF)), lies = await over(without(HF, "if (!went) return no('not_changed',", "if (!went) return mode ? { ok: true } : no('not_changed',", 'what-was-dropped-is-done')); ok(same(its, ['not_changed', 0]) && same(lies, ['done', 0]), 'something picked after it went first: it is not sent, and that is the answer. RED: «done»', { its, lies });
}

{
  // …a mode the person has picked and that is still on its way: behind a long message, or not answered by the program yet. And what was judged before a wait of its own
  const IN = 'src/server/input-road.js', PRESS = at('src/server/press-road.js'), claude = W.registry.get('claude');
  const early = async (A, how) => { const x = await hub({ A }), { key } = await x.open(), s = x.session(key); let went = null;
    if (how === 'behind') went = at(IN).handWaits(s, 'default'); else await quiet(() => PRESS.pressMode(s, [...x.active].find(([, v]) => v === s)[0], claude, 'default', 'w1', { person: true }));
    const n = x.pressed.length, r = await quiet(() => x.acts.set({ member: key, mode: 'plan' }, x.caller())); x.lead._permissionMode = 'default';
    const all = [codeOf(r), await quiet(() => x.acts.tighten(x.T)), x.pressed.length - n]; went?.(); return all; };
  const LOOKS = "(hit ? handOnItsWay(hit.s) : '') || ", none = without(AF, LOOKS, '', 'only-what-is-saved'), both = [await early(TA, 'behind'), await early(TA, 'asked')], reds = [await early(none, 'behind'), await early(none, 'asked')];
  ok(both.every((b) => same(b, ['set_by_person', [], 0])), 'the person has just picked a mode for it, and it waits behind a message or for the program\'s word: it counts from the press on. Its lead sets none over it, and nothing is lowered', both);
  ok(reds.every((b) => b[2] > 0), 'RED (what is saved alone is asked): the lead\'s goes after it, and the person\'s own is gone without a word', reds);
  /** the hub's own sender (src/server/user-input.js), a message of 70 000 characters whose file is being written, and a mode picked behind it → what counts as the person's while it waits, whether it went, what counts a step later */
  const UF = 'src/server/user-input.js', behind = async (U, person) => { const s = { backend: 'claude', mode: 'chat', socketPath: '/nowhere', pty: { write() { } }, clients: new Map(), _wrapperFrameFile: true, _permissionMode: 'default' };
    const send = U.createUserInputSender({ activeSessions: new Map([['w-1', s]]), adapterRegistry: W.registry, BUFFERS_DIR: null, broadcastToSession() { }, feedLive() { }, log() { }, framesDir: scratchDir(`tacts-frames-${++made}`) });
    const big = send.landing('w-1', 'x'.repeat(70000), { msgId: 'm-1' }), pick = send.behind('w-1', { mode: 'auto', person }), waits = at(IN).handOnItsWay(s); await big; const went = await pick; await tick(5); return [!!big, waits, went, at(IN).handOnItsWay(s)]; };
  const hand = await behind(at(UF), true), nobodys = await behind(at(UF), false), unsaid = await behind(without(UF, 'mode && person ? handWaits(session, mode) : null', 'null', 'a-hand-that-waits-is-no-word'), true);
  ok(same(hand, [true, 'auto', true, '']) && same(nobodys, [true, '', true, '']) && same(unsaid, [true, '', true, '']) && /mode: data\.mode, by: data\.by, nth, person: ws\._personPage === true \}/.test(text('src/ws-handler.js')), 'the hub\'s own sender notes it as the pick comes in, for a person\'s page alone, and it is gone with the pick. RED (not noted): it is nobody\'s while it waits', { hand, nobodys, unsaid });
  const wait = async (A, meanwhile, args = { mode: 'acceptEdits' }) => { const x = await hub({ A }), { key } = await x.open(); x.tg.bind(x.T, 'claude:c-two'); x.door = (W.wsDoor(x.active, undefined, { sendUserInput: Object.assign(() => { }, { behind: async () => { meanwhile(x, x.session(key)); return true; } }) }), OPS.provide({}).hubPress);
    x.here(); const n = x.pressed.length, r = await quiet(() => x.acts.set({ member: key, ...args }, x.caller())); return [codeOf(r), x.pressed.length - n, x.row(key).mode]; };
  const lower = (x) => { x.lead._permissionMode = 'default'; }, picks = (x, s) => { at(IN).handWaits(s, 'default'); }, leads = (x) => { x.tg.setTeamLead(x.T, 'claude:c-two'); }, calm = await wait(TA, () => { });
  const now3 = [await wait(TA, lower), await wait(TA, picks), await wait(TA, leads), await wait(TA, leads, { model: 'opus' })], deaf = without(AF, 'mode: c.mode }, { holds })', 'mode: c.mode })', 'what-was-judged-before-the-wait'), lax = [await wait(deaf, lower), await wait(deaf, picks), await wait(deaf, leads)];
  ok(calm[0] === 'done' && calm[1] === 1 && same(now3.map((w) => w[1]), [0, 0, 0, 0]) && now3[1][0] === 'set_by_person' && now3[2][0] === 'no_right' && now3[3][0] === 'no_right' && now3[0][0] !== 'done', 'it waited behind a message, and by then its lead may do less, or the person picked one there, or another one leads: nothing is sent', { calm, now3 });
  ok(lax.every((w) => w[1] === 1), 'RED (what was judged before the wait stands): each is sent', lax);
}

say('⑭ of one team alone');
{
  const start = (x, taskIds) => x.page({ backend: 'claude', mode: 'chat', cwd: ROOT, taskIds }), two = (x) => x.tg.createTeam({ title: 'Quay works' }).id;
  const x = await hub(), Q = two(x), W = x.tg.create({ title: 'Work' }).id, both = [await start(x, [x.T, Q]), x.starts.length], fine = [await start(x, [x.T, W]), x.starts.length]; ok(same(both, ['in_other_team', 0]) && same(fine, ['created', 1]), 'a start that names two teams starts nothing, by name; one team and an ordinary group are no two teams', { both, fine });
  /** a chat that was started in the team has no id yet, and is put into another one: by the person, or in the list alone, as a store that was written elsewhere has it */
  const late = async (O) => {
    const h = await hub({ O }), q = two(h); await start(h, [h.T]); const [id, s] = [...h.active].find(([i]) => i !== 'w-lead'); h.here(); let press = 'done'; try { h.ops.bindConversation({ sessionKey: `webui:${id}` }, q, { kind: 'human', actBy: null }); } catch (e) { press = e.code; }
    if (press !== 'done') h.tg.bind(q, `webui:${id}`); const key = await h.begins(id, 'auto'); return { press, of: h.tg.groupsForSession({ sessionKey: key, cwd: null, hostId: null, initialGroupId: s._initialGroupId, initialGroupIds: s._initialGroupIds }).map((t) => t.title).sort(), on: h.tg.teamsWith(key).map((t) => h.tg.get(t).title) };
  };
  const l = await late(OPS), red = await late(without(OF, "if (e.code === 'in_other_team') {", 'if (false) {', 'a-start-that-came-too-late')), lax = await late(without(OF, 'if (team && start === undefined) for (const [id, s] of', 'if (false) for (const [id, s] of', 'what-is-owed-is-not-asked'));
  ok(l.press === 'in_other_team' && lax.press === 'done', 'its start owes it to that team: the person is told so, as with one that is on its list. RED (what is owed is not asked): it is put into both', { l, lax });
  ok(same(l.of, ['Quay works']) && same(l.on, ['Quay works']) && same(red.of, ['Harbour works', 'Quay works']), 'it is on another team\'s list by the time its id comes: it is of that one alone. RED (the start that came too late counts on): two teams reach it, and the page shows one', { l, red });
}

report();
