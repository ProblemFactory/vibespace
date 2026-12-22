#!/usr/bin/env node
// test-stated-picks.mjs — WHAT A PERSON OR AN AUTOMATION STATED WHEN A CONVERSATION WAS OPENED LIVES WITH THE CONVERSATION (主开发 r15027 /
// r15029, lane lg-providers; the owner: «resume on the model I picked»). The defect: the model, the effort, the permission mode and the
// name a create stated were kept with the RUN and ended with it — a conversation opened by the automation verb on a model, an effort and a
// name came back as «Session N», on no effort and on the instance's own permission.
// THE RIG (scripts/live-run-world.mjs + the REAL user-state store), all in this process, nothing spawned: the real page's create and resume,
// the real create, ws handler, Claude stream parser, conversation-ops and hub reopen, the real persistence router over a scratch folder.
// The instance's defaults are others than every pick (sonnet, max, bypassPermissions). Each scene: a conversation is opened, gets its own
// id from the CLI's first record, ends, and comes back through BOTH resume roads (the page's, the hub's); its argument list is read.
//   ① stated ⇒ saved ⇒ commanded, the alias as itself; an automation's open the same · ② a form's untouched prefill, an instance default:
//   never saved · ③ the last hand change wins: a press before the id, after it, a typed `/model` once the CLI's echo names it, a permission
//   once the CLI confirms it, a plan the person approved · ④ a fallback, a step down, the hub's own switch never touches the pick · ⑤ once,
//   into empty fields; a store held unread keeps it owed · ⑥ a picked model that is not served: the resume starts, says so, keeps the pick ·
//   ⑦ the name's roads · ⑧ a terminal conversation, codex, a record from before the rule · ⑨ the census of the doors.
//   RED beside each: the same scene over a copy of the product with that one step taken out.
// Run: node scripts/test-stated-picks.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { REPO, J, tick, loadLifecycle } from './layout-dup-world.mjs';
import { runWorld, quiet, until } from './live-run-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const say = console.log.bind(console), cry = console.error.bind(console);
const { ok, report } = checker({ log: say, err: cry });
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
process.env.HOME = scratchHome('spicks-home');
delete process.env.CODEX_HOME; delete process.env.CLAUDE_CONFIG_DIR;
const M = mutantCopies('stated-picks', REPO);
const W = runWorld('spicks');
const { CWD, creator, wsDoor, flag, startOf, page } = W;
const SP_REL = 'src/stated-picks.js', SP = require(path.join(REPO, SP_REL)), SPSRC = read(SP_REL);
const OPS_REL = 'src/server/conversation-ops.js', OPS = require(path.join(REPO, OPS_REL));
const CL_REL = 'src/server/stdout/claude-stream-json.js', WC_REL = 'src/ws-create.js', WH_REL = 'src/ws-handler.js', IR_REL = 'src/server/inbox-reopen.js';
const SPEC = require(path.join(REPO, 'src/conversation-spec.js')), BR = require(path.join(REPO, 'src/server/boot-restore.js'));
const FORM = await import(path.join(REPO, 'src/lib/new-session-model.js'));
// the page's module with ITS OWN two rules (the rig stands every other import in): what a resume asks for is resumeSpawnPick's and namedModel's answer
const PAGESRC = ['../resume-continuity.js', '../model-providers.js'].reduce((t, f) => anchored(t, `from '${f}'`, `from "${f}"`, 'the page keeps its own rule'), read('src/lib/session-lifecycle.js'));
const install = await loadLifecycle(PAGESRC);
const INST = { model: 'sonnet', effort: 'max', permission: 'bypassPermissions' };   // the instance's own defaults: none of them a pick below
const PICK = { model: 'opus', effort: 'low', permission: 'plan' }, NAME = 'Given name';
const same = (a, b) => J(a) === J(b);
let seq = 0;
const CID = () => `ab5eed00-0000-4000-8000-${String(++seq).padStart(12, '0')}`;

/** the real persistence router over a folder of its own; its writer lands each write at its call */
const PREL = 'src/routes/persistence.js';
const landing = () => { const put = (f, o) => { const b = o.produce(), parts = Array.isArray(b) ? b : [b]; fs.writeFileSync(f + '.t', parts.map((x) => (Buffer.isBuffer(x) ? x : Buffer.from(String(x)))).reduce((a, x) => Buffer.concat([a, x]), Buffer.alloc(0))); fs.renameSync(f + '.t', f); if (o.onWritten) o.onWritten(true, null); };
  return { dirty: put, durable(f, o) { if (o && typeof o.produce === 'function') put(f, o); if (o && typeof o.answer === 'function') o.answer(true); return Promise.resolve(true); }, flush: () => Promise.resolve(true), flushSync() { }, stop() { } }; };
function store(dir = scratchDir('spicks-state')) {
  delete require.cache[require.resolve(path.join(REPO, PREL))];
  const P = require(path.join(REPO, PREL));
  P.setup({ writer: landing(), dataDir: dir, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => [], getMounts: () => [], getTasks: () => null, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { } });
  return P.router;
}
/** ONE HUB: the create, the ws door, the parser and the store over one map. `over` = a changed copy of one of them, `accounts` a stand-in's */
function world({ create, handler, parser, ops = OPS, reopen, rule = null, accounts = null, save = null } = {}) {
  const active = new Map(), R = store(), notices = [], kept = [];
  const settings = { harnessDeclares: (b, k) => ['defaultModel', 'defaultEffort'].includes(k), harnessSetting: (b, k) => ({ defaultModel: INST.model, defaultEffort: INST.effort })[k] };
  const H = creator(active, create, { ...settings, serverNotice: (...a) => { notices.push(a); return 1; }, ...(accounts ? { accounts } : {}) });
  const door = wsDoor(active, handler);
  const w = { active, R, H, door, notices, kept, save: save || ((rows) => R.savePicks(rows)) };
  const deps = { activeSessions: active, getSessionKey: (s) => { const id = s.backendSessionId || s.claudeSessionId; return id ? `${s.backend || 'claude'}:${id}` : null; }, savePicks: (rows) => w.save(rows), pickSettings: settings, keepPicks: (s, p) => { kept.push(JSON.parse(J(p))); }, tasks: null };
  OPS.provide(deps);
  const mine = ops === OPS ? OPS : ops.opsOver(() => deps);
  w.notify = () => { mine.settleBirthGroups(); };   // what server.js's session list asks at each notify
  w.state = () => R.readUserStatePending();
  w.saved = (key) => ({ ...((w.state().sessionConfigs || {})[key] || {}) });
  w.nameOf = (key) => (w.state().customNames || {})[key] || null;
  const stub = () => { };
  const CL = (parser || require(path.join(REPO, CL_REL))).create({ activeSessions: active, CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result', 'control_response']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: '/nonexistent', checkClaudeGoalStatus: stub,
    noteModelSeen: stub, sbSeenFirst: () => true, hosts: null, usageHistory: null, engine: new Proxy({ _vsuPending: new Map(), modelsMatch: () => false, resolveUsageKey: () => '__g__', usageEstimator: { noteLive: stub } }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? stub : undefined) }) });
  /** the CLI's side of a run: its records go through the real parser; what the hub writes to it is kept */
  w.cli = (run) => {
    const wrote = [], pty = { data: null, onData(cb) { pty.data = cb; }, onExit: stub, write: (t) => { wrote.push(String(t)); }, kill: stub, resize: stub, pid: noProcessPid(8) };
    run.session._normalizer ||= { processLive: stub, listeners: [] }; run.session.buffer = run.session.buffer || '';
    CL.attach(run.session, run.id, pty, { feedLive: stub, broadcastActiveSessions: () => w.notify(), readSessionMeta: () => ({}), writeSessionMeta: () => Promise.resolve(true), updateSessionTodos: stub, applyTaskToolUpdate: stub, emitTaskListTodos: stub, broadcastToSession: stub });
    run.session.pty = pty;
    return { wrote, feed: (...recs) => quiet(async () => { for (const r of recs) pty.data(J(r) + '\n'); await tick(0); }) };
  };
  w.init = (cid, o = {}) => ({ type: 'system', subtype: 'init', session_id: cid, uuid: CID(), cwd: CWD, model: 'claude-opus-5-5', permissionMode: o.permissionMode || 'plan', tools: [], ...o });
  w.echo = (cid, words) => ({ type: 'user', session_id: cid, uuid: CID(), message: { role: 'user', content: `<local-command-stdout>Set model to ${words}</local-command-stdout>` } });
  /** the page's own form and create; `rows` = what the form showed, `touched` = the rows the person changed */
  w.form = (rows = PICK, touched = ['model', 'effort', 'permission'], o = {}) => ({ ...FORM.createPlan({ backend: 'claude', cwd: CWD, name: NAME, accountId: 'subscription', ...rows, ...o,
    untouched: FORM.untouchedRows(Object.fromEntries(['model', 'effort', 'permission'].map((k) => [k, { value: rows[k], stated: touched.includes(k) ? rows[k] : undefined }]))) }).payload });
  w.page = () => { const P = page(install, door, [], { app: { _getBackendSessionDefaults: () => ({ ...INST }) }, sidebar: { getSessionConfig: (s) => w.saved(`${s.backend || 'claude'}:${s.backendSessionId || s.sessionId}`), getCustomName: () => null } }); OPS.provide(deps); return P; };   // (a page stand-in brings a hub of its own, which hands the ops ITS list: this world's again)
  w.pageCreate = async (args) => { const P = w.page(); await quiet(() => P.app.createSession(args)); return P.creates[0] || null; };
  /** a conversation opened by `frame` → its run, the CLI's side of it, its key; the id lands with the CLI's first record */
  w.open = async (frame, { id = true, before = null } = {}) => {
    const run = await H.create(frame); if (!run.session) return { run, none: startOf(run).none };
    const cid = CID(), key = `${run.session.backend}:${cid}`, cli = w.cli(run), c = { run, cid, key, cli };
    if (before) await before(c);
    if (id) await cli.feed(w.init(cid, { permissionMode: frame.permissionMode }));
    return c;
  };
  w.send = (m) => quiet(async () => { door.send(m); await tick(5); });
  /** it ends, and comes back through each road → {page, hub}: what the new run was started with */
  const REOPEN = (reopen || require(path.join(REPO, IR_REL)));
  w.resumed = async (c, { row = 'its first message', keptMeta = null } = {}) => {
    active.delete(c.run.id);
    const facts = (x) => { const s = startOf(x); return s.none ? s : { model: flag(x, '--model'), effort: s.effort, permission: s.permission, name: s.name, given: s.given }; };
    const real = BR.keptRecordOf; BR.keptRecordOf = async (k) => (k === c.key && keptMeta ? { meta: keptMeta } : null);
    try {
      const P = w.page(), shown = w.nameOf(c.key) || row; await quiet(() => P.app.resumeSession(c.cid, CWD, shown, { mode: 'chat', backend: 'claude', backendSessionId: c.cid }));
      await until(() => P.creates.length > 0, 2000);
      const a = P.creates[0] ? await H.create(P.creates[0]) : null; const viaPage = facts(a); if (a && a.id) active.delete(a.id);
      let sp = null;
      const road = REOPEN.create({ activeSessions: active, discover: async () => ({ cwd: CWD, name: row }), readUserState: () => w.state(), defaultsFor: () => ({ permission: INST.permission, extraArgs: '' }), log() { }, keptOf: (k) => BR.keptRecordOf(k),
        getOpenConversation: () => async (spec, by, o) => { sp = await H.handle(o.ws, spec, o.attachedSessions); } });
      const done = await quiet(() => road.reopen({ sessionKey: c.key, cwd: CWD })); const s = done && done.sessionId ? active.get(done.sessionId) : null;
      const viaHub = facts({ session: s, sp, errs: [String((done && done.why) || 'no answer')] }); if (done && done.sessionId) active.delete(done.sessionId);
      return { page: viaPage, hub: viaHub };
    } finally { BR.keptRecordOf = real; }
  };
  if (rule) Object.assign(SP, rule); else Object.assign(SP, REAL_RULE);
  return w;
}
const REAL_RULE = { ...SP };
const ruleWith = (from, to, why) => M.load(SP_REL, anchored(SPSRC, from, to, why), why.replace(/[^a-z]+/gi, '-').slice(0, 24));
const back = (o = {}) => ({ ...PICK, name: NAME, given: true, ...o });
const both = (r, want) => same(r.page, want) && same(r.hub, want);
const RELEASE = ruleWith('const owes = (s) => !!(s && ', 'const owes = (s) => !!(false && s && ', 'the release nothing lands');

say('— ① STATED ⇒ SAVED ⇒ COMMANDED, the alias as itself, through both resume roads');
{
  const run = async (o) => { const w = world(o), c = await w.open(await w.pageCreate(w.form())); return { c: c.key, saved: c.key ? w.saved(c.key) : c.none, name: w.nameOf(c.key), out: await w.resumed(c) }; };
  const g = await run();
  ok(same(g.saved, PICK) && g.name === NAME, 'the New Session form, three rows picked and a name: all four are the conversation\'s own once it has its id — «opus» as «opus»', g);
  ok(both(g.out, back()), '…and both roads start it on them, under its name', g.out);
  const r = await run({ rule: RELEASE });
  ok(same(r.saved, {}) && r.out.page.model === null && r.out.page.permission === INST.permission && r.out.hub.effort === null && r.out.hub.name !== NAME, 'RED, the release (nothing lands): no model, no effort, the instance\'s bypassPermissions, the name lost', r);
  const auto = async (o) => { const w = world(o), c = await w.open({ type: 'create', ...SPEC.wireOf({ backend: 'claude', mode: 'chat', cwd: CWD, name: NAME, model: PICK.model, effort: PICK.effort, permissionMode: PICK.permission }), reqId: 'auto-1' }); return { saved: w.saved(c.key), out: await w.resumed(c) }; };
  const a = await auto();
  ok(same(a.saved, PICK) && both(a.out, back()), 'a conversation an AUTOMATION opened (the defect as seen): the same', a);
  const HINT = "  if (s.permissionMode !== undefined) hint.permission = 'chosen';", mute = M.load('src/conversation-spec.js', anchored(read('src/conversation-spec.js'), HINT, '', 'the open says no permission'), 'spec-mute');
  ok(!('permission' in ((mute.wireOf({ permissionMode: 'plan', model: 'opus' }) || {}).spawnOriginHint || {})) && SPEC.wireOf({ permissionMode: 'plan' }).spawnOriginHint.permission === 'chosen', 'RED, a frame that does not say its permission was stated: the hub could not tell it from a filled default');
}

say('— ② A DEFAULT IS NEVER SAVED: not stated ⇒ not commanded');
{
  const run = async (rows, touched, o, frameOf = (f) => f) => { const w = world(o), c = await w.open(frameOf(await w.pageCreate(w.form(rows, touched)))); return { saved: w.saved(c.key), out: await w.resumed(c) }; };
  const g = await run(INST, []);
  ok(same(g.saved, {}) && g.out.page.model === null && g.out.hub.model === null && g.out.hub.effort === null, 'a form nobody touched (its prefill sent as ever): nothing saved, no model and no effort commanded at the resume', g);
  const one = await run({ ...INST, effort: 'low' }, ['effort']);
  ok(same(one.saved, { effort: 'low' }), '…one row picked: that one alone', one.saved);
  const again = await run(INST, ['model']);
  ok(same(again.saved, { model: INST.model }), '…a row the person set to the very default is a pick', again.saved);
  const moved = FORM.untouchedRows({ model: { value: 'opus', stated: 'haiku' }, effort: { value: '', stated: 'high' }, permission: { value: 'plan', stated: 'plan' } });
  ok(same(moved, ['model', 'effort']), 'a row that a redraw, another harness or the model\'s own levels moved off the person\'s value is no pick any more', moved);
  const r = await run(INST, [], { rule: ruleWith('(left ? !left.includes(k) : ', '(left ? true : ', 'every row counts') });
  ok(r.saved.model === INST.model && r.out.page.model === INST.model, 'RED, a hub that reads no «untouched»: the default is saved as a pick and commanded', r);
  const oldPage = (f) => { const { untouched: _u, permission: _p, ...hint } = f.spawnOriginHint || {}; return { ...f, spawnOriginHint: hint }; };
  const o1 = await run(INST, [], {}, oldPage), o2 = await run({ ...INST, model: 'opus' }, [], {}, oldPage);
  ok(same(o1.saved, {}) && same(o2.saved, { model: 'opus' }), 'a page from before this rule (it names no untouched rows): only a value that is not the instance\'s own default', { o1: o1.saved, o2: o2.saved });
  const silent = await (async () => { const w = world(), c = await w.open({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'q1' }); return { started: startOf(c.run), saved: w.saved(c.key), name: w.nameOf(c.key) }; })();
  ok(same(silent.saved, {}) && silent.name === null, 'a create that states nothing: nothing saved, no name either («Session N» is nobody\'s word)', silent);
}

say('— ③ THE LAST HAND CHANGE WINS');
{
  const LINE = "if (s1 && data.model && model) require('./server/conversation-ops.js').handPick(s1, { model }); }", deaf = () => M.load(WH_REL, anchored(read(WH_REL), LINE, '}', 'a press the hub does not keep'), 'no-hand');
  const press = async (when, o = {}) => { const w = world(o), pick = (c) => w.send({ type: 'set-model', sessionId: c.run.id, model: 'haiku', reqId: 'p1' });
    const c = await w.open(await w.pageCreate(w.form()), when === 'before' ? { before: pick } : {}); if (when === 'after') await pick(c); return { saved: w.saved(c.key), out: await w.resumed(c) }; };
  for (const when of ['before', 'after']) {
    const g = await press(when), r = await press(when, { handler: deaf() });
    ok(g.saved.model === 'haiku' && both(g.out, back({ model: 'haiku' })), `another model pressed in the status bar ${when} the conversation has its id: that one, at both roads`, g);
    ok(r.saved.model === PICK.model, `RED, a hub that keeps no press (${when} the id): the first pick stands over the later one`, r.saved);
  }
  { const w = world(), c = await w.open(await w.pageCreate(w.form())); await w.send({ type: 'set-effort', sessionId: c.run.id, effort: 'high' }); ok(w.saved(c.key).effort === 'high' && w.saved(c.key).model === PICK.model, 'an effort pressed: saved over the first one, the other picks as they were', w.saved(c.key)); }
  // a typed /model
  const typed = async (words, echoes, o = {}) => { const w = world(o), c = await w.open(await w.pageCreate(w.form())); const { createUserInputSender } = require(path.join(REPO, 'src/server/user-input.js'));
    const sender = createUserInputSender({ activeSessions: w.active, adapterRegistry: W.registry, BUFFERS_DIR: W.BUF, broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty: () => null, ptyQuietSince: () => false, writeSessionInput: () => { }, framesDir: scratchDir('spicks-frames') });
    if (o.locked) c.run.session._modelLocked = true;
    await quiet(async () => { try { await sender.send(c.run.id, words); } catch { } }); const word = c.run.session._typedModel ?? null;
    await c.cli.feed(...echoes.map((e) => w.echo(c.cid, e))); return { word, saved: w.saved(c.key).model }; };
  const t1 = await typed('/model haiku', ['`haiku (claude-haiku-4-5)`']);
  ok(t1.word === 'haiku' && t1.saved === 'haiku', 'a `/model` the person typed, the CLI\'s echo names it: it is the pick, as typed', t1);
  const t2 = await typed('/model haiku', ['`claude-sonnet-5-6`']), t3 = await typed('/model haiku', []), t4 = await typed('/model haiku', ['`haiku (claude-haiku-4-5)`'], { locked: true });
  ok(t2.saved === PICK.model && t3.saved === PICK.model && t4.saved === PICK.model, '…never before the CLI took it, for an echo that names another model, or under a lock', { t2, t3, t4 });
  const rAny = await typed('/model haiku', ['`claude-sonnet-5-6`'], { rule: ruleWith('return !!(w && echo && (echo.alias === w || echo.id === w)); }', 'return !!(w && echo); }', 'any echo answers') });
  ok(rAny.saved === 'haiku', 'RED, any echo taken as the answer: a word the CLI did not take is saved', rAny);
  // a permission
  const perm = async (answer, o = {}) => { const w = world(o), c = await w.open(await w.pageCreate(w.form())); await w.send({ type: 'set-permission-mode', sessionId: c.run.id, mode: 'acceptEdits' });
    const asked = c.cli.wrote.map((x) => { try { return JSON.parse(x); } catch { return null; } }).find((m) => m && m.request_id), mid = w.saved(c.key).permission;
    await c.cli.feed({ type: 'control_response', response: { subtype: answer, request_id: asked && asked.request_id, ...(answer === 'success' ? {} : { error: 'refused' }) } }); return { asked: !!asked, mid, saved: w.saved(c.key).permission, out: await w.resumed(c) }; };
  const p1 = await perm('success'), p2 = await perm('error');
  ok(!!p1.asked && p1.mid === PICK.permission && p1.saved === 'acceptEdits' && both(p1.out, back({ permission: 'acceptEdits' })), 'a permission mode set on the running conversation: saved when the CLI confirms it, not before', p1);
  ok(!!p2.asked && p2.saved === PICK.permission, '…one the CLI refused is not', p2);
  const CONF = "try { require('../conversation-ops.js').handPick(session, { permission: pend.mode }); } catch { }", p3 = await perm('success', { parser: M.load(CL_REL, anchored(read(CL_REL), CONF, '', 'a confirmation nobody keeps'), 'no-confirm') });
  ok(p3.saved === PICK.permission, 'RED, a confirmation nobody keeps: the next run is on the mode the person left', p3.saved);
  // a plan the person approved, and the modes the CLI moves to by itself
  const LEFT = "if (session._permissionMode === 'plan') { try {", modes = async (start, seen, o = {}) => { const w = world(o), c = await w.open(await w.pageCreate(w.form({ ...PICK, permission: start }))); for (const m of seen) await c.cli.feed(w.init(c.cid, { permissionMode: m })); return w.saved(c.key).permission; };
  const m1 = await modes('plan', ['acceptEdits']), m2 = await modes('default', ['plan', 'default']), m3 = await modes('default', ['acceptEdits']);
  ok(m1 === 'acceptEdits' && m2 === 'default' && m3 === 'default', 'a plan the person approved: «plan» gives way to the mode the CLI went on in; any other mode the CLI moves to is nobody\'s pick', { m1, m2, m3 });
  const m4 = await modes('plan', ['acceptEdits'], { parser: M.load(CL_REL, anchored(read(CL_REL), LEFT, 'if (false) { try {', 'the plan is kept'), 'plan-kept') });
  ok(m4 === 'plan', 'RED, an approval nobody keeps: the next run is back in «plan»', m4);
  // A RESTART (r15096: a pick saved since the run began stands): what THE HUB saved off the run is no such pick — the run's note takes it
  const again = async (steps, o = {}) => { const w = world(o), c = await w.open(await w.pageCreate(w.form({ ...PICK, permission: 'default' }))); await steps(w, c); const saved = w.saved(c.key).permission;
    await w.send({ type: 'kill', sessionId: c.run.id }); await until(() => !w.active.has(c.run.id), 2000);
    const P = w.page(); await quiet(() => P.app.resumeSession(c.cid, CWD, NAME, { mode: 'chat', backend: 'claude', backendSessionId: c.cid, excludeWebuiId: c.run.id })); const s = startOf(P.creates[0] ? await w.H.create(P.creates[0]) : null); return { saved, out: s.none || s.permission }; };
  const moves = (w, c) => c.cli.feed(w.init(c.cid, { permissionMode: 'acceptEdits' })), gear = (w, c) => { w.R.savePicks([{ key: c.key, config: { permission: 'plan' }, over: ['permission'] }]); };   // the CLI by itself; the person, under the conversation's gear
  const menu = async (w, c) => { await w.send({ type: 'set-permission-mode', sessionId: c.run.id, mode: 'bypassPermissions' }); const m = c.cli.wrote.map((x) => { try { return JSON.parse(x); } catch { return null; } }).find((x) => x && x.request_id); await c.cli.feed({ type: 'control_response', response: { subtype: 'success', request_id: m && m.request_id } }); };
  const a1 = await again(moves), a2 = await again(gear), a3 = await again(async (w, c) => { await gear(w, c); await menu(w, c); }), a4 = await again(async (w, c) => { await menu(w, c); await moves(w, c); });
  ok(same(a1, { saved: 'default', out: 'acceptEdits' }) && same(a4, { saved: 'bypassPermissions', out: 'acceptEdits' }), 'a restart of a run the CLI itself moved to another mode: the run\'s, over the one the hub saved (at the conversation\'s own id, at a confirmation)', { a1, a4 });
  ok(same(a2, { saved: 'plan', out: 'plan' }) && same(a3, { saved: 'bypassPermissions', out: 'bypassPermissions' }), '…a mode the person saved under the gear while it ran stands; one set in the chat after that is saved too, so the two agree', { a2, a3 });
  const NOTE = 's._savedAtStart = savedByHub(s._savedAtStart, ownIdOf(s), rows[i].config); ', r1 = await again(moves, { ops: M.load(OPS_REL, anchored(read(OPS_REL), NOTE, '', 'a landing the run does not note'), 'no-note') });
  ok(r1.out === 'default', 'RED, a landing the run does not note: the hub\'s own save reads as a pick made since', r1);
}

say('— ④ A FALLBACK, A STEP DOWN, THE HUB\'S OWN SWITCH never touches the pick');
{
  const down = async (o = {}) => { const w = world(o), c = await w.open(await w.pageCreate(w.form()));
    await c.cli.feed({ type: 'system', subtype: 'model_refusal_fallback', session_id: c.cid, uuid: CID(), original_model: 'claude-opus-5-5', fallback_model: 'claude-sonnet-5-6' },
      w.echo(c.cid, '`sonnet (claude-sonnet-5-6)`'), w.init(c.cid, { model: 'claude-sonnet-5-6', permissionMode: PICK.permission }),
      { type: 'assistant', session_id: c.cid, uuid: CID(), message: { id: 'msg_1', role: 'assistant', model: 'claude-sonnet-5-6', content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 1, output_tokens: 1 } } });
    w.notify(); return { saved: w.saved(c.key), out: await w.resumed(c) }; };
  const g = await down();
  ok(same(g.saved, PICK) && both(g.out, back()), 'the CLI fell back, the hub\'s switch echoed, the turn was served by another model: the pick stands, and the resume commands it', g);
  const AT = 'if (session._typedModel && !recordIsLate?.(session, msg)) {';
  const r = await down({ parser: M.load(CL_REL, anchored(read(CL_REL), AT, "{ const e = parseSetModelEcho(uText, { envelope: 'required' }); if (e) require('../conversation-ops.js').handPick(session, { model: e.alias }); } " + AT, 'every echo is a pick'), 'echo-pick') });
  ok(r.saved.model === 'sonnet' && r.out.page.model === 'sonnet', 'RED, a hub that takes every echo for a hand: the fallback becomes the pick', r);
}

say('— ⑤ ONCE, INTO EMPTY FIELDS; a store that cannot be read keeps it owed');
{
  const clear = (w, key, f) => { const st = w.state(), cfg = { ...(st.sessionConfigs || {}) }; cfg[key] = f({ ...(cfg[key] || {}) }); w.put({ sessionConfigs: cfg }); };
  const putOn = (w) => { w.put = (st) => { const l = w.R.stack.find((x) => x.route && x.route.path === '/api/user-state' && x.route.methods.patch); const res = { status() { return res; }, json() { return res; } }; l.route.stack[0].handle({ body: JSON.parse(J(st)), query: {}, params: {}, headers: {} }, res, () => { }); }; return w; };
  const twice = async (o) => { const w = putOn(world(o)), c = await w.open(await w.pageCreate(w.form())); await quiet(async () => { clear(w, c.key, ({ model: _m, ...rest }) => rest); await tick(5); w.notify(); w.notify(); }); return { saved: w.saved(c.key), last: w.kept[w.kept.length - 1] }; };
  const g = await twice();
  ok(g.saved.model === undefined && g.saved.effort === PICK.effort && same(g.last, { saved: true }), 'a pick the person took away afterwards is not put back (the record says it landed)', g);
  const MARK = 'keepPicks(s, { ...PICKS.SAVED }); });', r = await twice({ ops: M.load(OPS_REL, anchored(read(OPS_REL), MARK, '});', 'never marked landed'), 'no-mark') });
  ok(r.saved.model === PICK.model, 'RED, a landing that is not marked: the pick comes back at the next notify', r);
  const full = async () => { const w = putOn(world()); const frame = await w.pageCreate(w.form()); const run = await w.H.create(frame), cid = CID(), key = 'claude:' + cid; await quiet(async () => w.put({ sessionConfigs: { [key]: { model: 'haiku', autoResume: true } }, customNames: { [key]: 'Renamed' } }));
    await tick(5); const cli = w.cli(run); await cli.feed(w.init(cid)); return { saved: w.saved(key), name: w.nameOf(key) }; };
  const f = await full();
  ok(f.saved.model === 'haiku' && f.saved.autoResume === true && f.saved.effort === PICK.effort && f.name === 'Renamed', 'a field that already holds a value stands; the empty ones are filled; every other setting is kept', f);
  let refuse = true;
  const held = async (o) => { refuse = true; const w = world({ ...o }); const real = w.save; w.save = (rows) => (refuse ? null : real(rows)); const c = await w.open(await w.pageCreate(w.form())); const owed = JSON.parse(J(c.run.session._picks)); refuse = false; w.notify(); return { owed, saved: w.saved(c.key) }; };
  const h = await held(), hr = await held({ ops: M.load(OPS_REL, anchored(read(OPS_REL), '    if (n === null) return 0;', '', 'a held store counts as landed'), 'held-landed') });
  ok(same(h.owed, { ...PICK, name: NAME }) && same(h.saved, PICK), 'the list held unread at the landing: still owed, and saved at the next notify', h);
  ok(same(hr.saved, {}), 'RED, a held list counted as landed: the picks are lost', hr);
  const dir = scratchDir('spicks-held'); fs.mkdirSync(path.join(dir, 'user-state.json'));   // a list that is there and cannot be read
  const answer = await quiet(async () => { try { return store(dir).savePicks([{ key: 'claude:x', config: { model: 'opus' }, name: '' }]); } catch (e) { return 'threw ' + (e && (e.code || e.message)); } });
  ok(answer === null, 'the store\'s own answer for a list it could not read is «ask again»', answer);
}

say('— ⑥ A PICKED MODEL THAT IS NOT SERVED: the resume starts, says so, and keeps the pick');
{
  const serving = { providerModelFor: (id, backend, model) => (id !== 'sub-a1' ? null : model === 'served' ? { ok: true, model: 'vendor-served-1' } : !model ? { ok: true, model: 'vendor-default' } : { ok: false, code: 'model-not-served', message: `Vendor does not serve ${model}` }), providerRecordOf: () => ({ label: 'Vendor' }) };
  const base = { _state: { accounts: [], defaultAccountId: 'sub-a1' }, resolveForSpawn: (id) => (id === 'subscription' ? null : { ...W.ACCOUNTS['sub-a1'].spawn }), get: (id) => ({ ...W.ACCOUNTS['sub-a1'].rec, id }), poolMembership: () => [], poolCurrent: () => null };
  const run = async (o = {}) => { const w = world({ accounts: { ...base, ...serving }, ...o }), cid = CID(), frame = (m, x = {}) => ({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'r9', accountId: 'sub-a1', model: m, spawnOriginHint: { model: 'chosen', untouched: [] }, ...x });
    const again = await w.H.create(frame('retired-model', { resume: true, resumeId: cid, sessionName: NAME })), fresh = await w.H.create(frame('retired-model'));
    const alias = await w.open(frame('served')); return { again: startOf(again).none || flag(again, '--model'), said: w.notices.map((n) => n[1]), fresh: startOf(fresh).none || flag(fresh, '--model'), alias: { runs: flag(alias.run, '--model'), saved: w.saved(alias.key).model } }; };
  const g = await run();
  ok(g.again === 'vendor-default' && g.said.some((x) => /retired-model/.test(x) && /vendor-default/.test(x) && /Vendor/.test(x) && /The pick is kept/.test(x)), 'a resume whose saved model the provider does not serve starts on the provider\'s own default and names both', g);
  ok(/does not serve/.test(String(g.fresh)), '…a NEW conversation\'s pick is refused by name, as before: the person is there to pick another', g.fresh);
  ok(g.alias.runs === 'vendor-served-1' && g.alias.saved === 'served', '…a pick the provider answers with a row of its own is commanded as that row and saved AS PICKED', g.alias);
  const HERE = 'data.resume && data.resumeId && !data.fork)) return r; const own = ', r = await run({ create: M.load(WC_REL, anchored(read(WC_REL), HERE, 'false)) return r; const own = ', 'a resume is refused'), 'resume-refused') });
  ok(/does not serve/.test(String(r.again)), 'RED, the release: the resume itself is refused', r.again);
  const AS = 'mode: sessionMode, model: data._pickedAs, ', r2 = await run({ create: M.load(WC_REL, anchored(read(WC_REL), AS, 'mode: sessionMode, model: data.model, ', 'the command is saved'), 'saves-command') });
  ok(r2.alias.saved === 'vendor-served-1', 'RED, the command saved for the pick: the provider\'s row, which another account does not know', r2.alias);
}

say('— ⑦ THE NAME\'S ROADS');
{
  const w = world(), c = await w.open(await w.pageCreate(w.form()), { before: async (x) => { await quiet(async () => OPS.renameSession({ activeSessions: w.active, setCustomName: () => false, writeSessionMeta: () => Promise.resolve(true), readSessionMeta: () => ({}), broadcastActiveSessions() { }, getSessionKey: () => null }, { sessionId: x.run.id, name: 'Renamed early' })); } });
  ok(w.nameOf(c.key) === 'Renamed early', 'a rename before the conversation has its id is the name that lands', w.nameOf(c.key));
  const lost = async (kept, o) => { const x = world(o), run = await x.open({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'q2' }); return x.resumed(run, { keptMeta: kept, row: '' }); };
  const GIVEN = { name: 'Given before', nameExplicit: true }, NOBODY = { name: 'Session 7', nameExplicit: false };
  const g = await lost(GIVEN), n = await lost(NOBODY);
  ok(g.hub.name === 'Given before' && g.hub.given === true, 'nothing saved, the conversation\'s kept record holds a name somebody gave: the hub\'s reopen keeps it, given', g);
  ok(n.hub.name === 'Session 7' && n.hub.given === false, '…one the hub made up is kept too, and stays nobody\'s word', n.hub);
  const RUNG = "(kept && kept.nameExplicit === true ? keptName : '') || ", x1 = world({ reopen: M.load(IR_REL, anchored(read(IR_REL), RUNG, '', 'the reopen reads no kept name'), 'no-kept') }), c1 = await x1.open({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'q3' });
  const r1 = await x1.resumed(c1, { keptMeta: GIVEN, row: 'its first message' }), x2 = world(), c2 = await x2.open({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'q4' }), g2 = await x2.resumed(c2, { keptMeta: GIVEN, row: 'its first message' });
  ok(g2.hub.name === 'Given before' && r1.hub.name === 'its first message', 'the kept name goes before the row\'s first message (RED, a reopen that does not read it: the first message is its name)', { g2: g2.hub, r1: r1.hub });
  const TAKE = "if (kept && typeof kept.name === 'string' && kept.name.trim()) { data.sessionName", r = await lost(NOBODY, { create: M.load(WC_REL, anchored(read(WC_REL), TAKE, "if (false) { data.sessionName", 'the create asks no record'), 'no-kept-create') });
  ok(r.hub.name !== 'Session 7', 'RED, a create that asks no record: the conversation is renamed by its own resume', r.hub);
}

say('— ⑧ A TERMINAL, CODEX, A RECORD FROM BEFORE THE RULE');
{
  const term = async (o) => { const w = world(o), run = await w.H.create(await w.pageCreate(w.form(PICK, undefined, { tui: true }))); if (!run.session) return startOf(run); const cid = CID(); run.session.claudeSessionId = cid; run.session.backendSessionId = cid; w.notify(); return { mode: run.session.mode, saved: w.saved('claude:' + cid), name: w.nameOf('claude:' + cid) }; };
  const t = await term();
  ok(t.mode === 'terminal' && same(t.saved, {}) && t.name === NAME, 'a TERMINAL conversation saves its name alone (what is changed inside it is not heard)', t);
  const both2 = M.load(SP_REL, anchored(anchored(SPSRC, "  if (mode === 'chat') {", '  if (true) {', 'every mode owes'), "  if (s.mode === 'chat') {", '  if (true) {', 'every mode lands'), 'every-mode'), tr = await term({ rule: both2 });
  ok(tr.saved.model === PICK.model, 'RED, a rule that reads no mode: a terminal\'s start picks are saved', tr);
  { const w = world(), run = await w.H.create({ type: 'create', backend: 'codex', mode: 'chat', cwd: CWD, reqId: 'cx', model: 'gpt-x', effort: 'low', permissionMode: 'read-only', sessionName: NAME, accountId: 'subscription', spawnOriginHint: { model: 'chosen', effort: 'chosen', permission: 'chosen', untouched: [] } });
    ok(!!run.session && same(run.session._picks, { permission: 'read-only', name: NAME }), 'CODEX: the model and the effort are read back off its own record (a typed change included), so they are not saved here; the permission and the name are', run.session ? run.session._picks : startOf(run)); }
  const older = async (s, rule) => { const w = world({ rule }), cid = CID(); w.active.set('old-1', { mode: 'chat', backend: 'claude', claudeSessionId: cid, backendSessionId: cid, name: 'Session 4', _nameExplicit: true, _picks: null, _modelOrigin: 'chosen', _spawnModel: 'opus', _effortOrigin: 'chosen', _effort: 'low', _permissionMode: 'plan', ...s }); w.notify(); return { saved: w.saved('claude:' + cid), name: w.nameOf('claude:' + cid), kept: w.kept[w.kept.length - 1] }; };
  const o1 = await older({}), o2 = await older({ _resumeSpawn: true }), o3 = await older({ _spawnModel: INST.model, _effort: INST.effort }), o4 = await older({ _metaUnread: { sock: 'cw-1' } }), o5 = await older({ _modelOrigin: 'instance', _effortOrigin: 'harness' });
  ok(same(o1.saved, { model: 'opus', effort: 'low' }) && o1.name === null && same(o1.kept, { saved: true }), 'a LIVE conversation from before this rule: the model and the effort it was born with, once — never its name or its permission', o1);
  ok([o2, o3, o5].every((x) => same(x.saved, {})) && same(o4.saved, {}) && o4.kept === undefined, '…nothing for a resume (it proves no birth), a value that is the instance\'s own default, one nobody chose, a record not read yet', { o2, o3, o4, o5 });
  const r = await older({ _spawnModel: INST.model, _effort: INST.effort }, ruleWith('if (model && model !== word(d.model) && ', 'if (model && ', 'the old default counts'));
  ok(r.saved.model === INST.model, 'RED, an older record\'s default taken for a pick', r.saved);
  const line = (read('src/server/boot-restore.js').match(/^    _picks: (.*?), \/\/ /m) || [])[1], hydrate = line ? new Function('meta', `return (${line});`) : () => 'no line';
  ok(same(hydrate({ picks: { model: 'opus' } }), { model: 'opus' }) && same(hydrate({ picks: { saved: true }, resumeSpawn: true }), { saved: true }) && same(hydrate({ resumeSpawn: true }), { saved: true }) && hydrate({}) === null, 'a hub restart brings back what a record still owes, or that it landed; an older resume owes nothing; an older birth is asked once', line);
}

say('— ⑨ THE CENSUS: who may change a saved pick');
{
  const files = ['src', 'src/server', 'src/server/stdout', 'src/routes'].flatMap((d) => fs.readdirSync(path.join(REPO, d)).filter((f) => f.endsWith('.js')).map((f) => d + '/' + f));
  const calls = (t) => (t.match(/\.handPick\(/g) || []).length, count = (texts) => Object.fromEntries(Object.entries(texts).map(([f, t]) => [f, calls(t)]).filter(([, n]) => n > 0));
  const texts = Object.fromEntries(files.map((f) => [f, read(f)])), want = { 'src/ws-handler.js': 2, 'src/server/stdout/acp-events.js': 1, 'src/server/stdout/claude-stream-json.js': 3, 'src/server/stdout/codex-events.js': 1 };
  const got = count(texts), sorted = (o) => J(Object.entries(o).sort());
  ok(sorted(got) === sorted(want), 'every door that changes a saved pick is a hand\'s: the model and effort presses, a confirmed permission (three harnesses), an approved plan, a typed `/model`', got);
  ok(sorted(count({ ...texts, 'src/server/usage-pool-engine.js': texts['src/server/usage-pool-engine.js'] + '\nX.handPick(s, { model });' })) !== sorted(want), 'RED, a pool move that changed the pick would be a new row here');
  const writers = files.filter((f) => /\bsavePicks\(/.test(read(f)) && f !== PREL);
  ok(same(writers, ['src/server/mounts-plugins-wiring.js']), 'ONE road to the store: conversation-ops, through the one seam', writers);
}
report();
