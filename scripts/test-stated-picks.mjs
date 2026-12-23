#!/usr/bin/env node
// test-stated-picks.mjs — WHAT A PERSON OR AN AUTOMATION STATED WHEN A CONVERSATION WAS OPENED LIVES WITH THE CONVERSATION (主开发 r15027 /
// r15029 / r15159, lane lg-providers; the owner: «resume on the model I picked»). The defect: the model, the effort, the permission mode and the
// name a create stated were kept with the RUN and ended with it — a conversation opened by the automation verb on a model, an effort and a
// name came back as «Session N», on no effort and on the instance's own permission.
// THE RIG (scripts/live-run-world.mjs + the REAL user-state store), all in this process, nothing spawned: the real page's create and resume,
// the real create, ws handler, Claude stream parser, conversation-ops and hub reopen, the real persistence router over a scratch folder.
// The instance's defaults are others than every pick (sonnet, max, bypassPermissions). Each scene: a conversation is opened, gets its own
// id from the CLI's first record, ends, and comes back through BOTH resume roads (the page's, the hub's); its argument list is read.
//   ① stated ⇒ saved ⇒ commanded, the alias as itself; an automation's open the same · ② a form's untouched prefill, an instance default:
//   never saved, a row set to «Default» is · ③ the last hand change wins: a press before the id, after it, a typed `/model` once the CLI's echo names it, a permission
//   once the CLI (Claude, Codex, an ACP agent) confirms it, a plan the person allowed · ④ the CLI's own fallback and a switch's echo never touch the pick · ⑤ once,
//   into empty fields; a store held unread keeps it owed, a later change too · ⑥ a PICKED model that is not served: the resume starts, says so, keeps the pick ·
//   ⑦ the name's roads · ⑧ a terminal conversation, codex, a fork, a record from before the rule · ⑨ whose conversation it is · ⑩ the census of the doors.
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
const CL_REL = 'src/server/stdout/claude-stream-json.js', CX_REL = 'src/server/stdout/codex-events.js', AC_REL = 'src/server/stdout/acp-events.js', WC_REL = 'src/ws-create.js', WH_REL = 'src/ws-handler.js', IR_REL = 'src/server/inbox-reopen.js';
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
const LIFT = (read('src/server/mounts-plugins-wiring.js').match(/^if \(typeof persistenceRouter\.onUserStateLift === 'function'\).*$/m) || [''])[0];   // the hub's own line, run as written: what is settled as the held list lifts
function store(dir = scratchDir('spicks-state')) {
  delete require.cache[require.resolve(path.join(REPO, PREL))];
  const P = require(path.join(REPO, PREL));
  P.setup({ writer: landing(), dataDir: dir, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => [], getMounts: () => [], getTasks: () => null, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { } });
  return P.router;
}
/** ONE HUB: the create, the ws door, the parser and the store over one map. `over` = a changed copy of one of them, `accounts` a stand-in's, `held` = the settings' readers while they cannot be read */
function world({ create, handler, parser, ops = OPS, reopen, rule = null, accounts = null, save = null, page: pageOf = install, dir, lift = true, held = null } = {}) {
  const active = new Map(), R = store(dir), notices = [], kept = [];
  const settings = { harnessDeclares: (b, k) => ['defaultModel', 'defaultEffort'].includes(k), harnessSetting: (b, k) => ({ defaultModel: INST.model, defaultEffort: INST.effort })[k] };
  const H = creator(active, create, { ...(held || settings), serverNotice: (...a) => { notices.push(a); return 1; }, ...(accounts ? { accounts } : {}) });
  const door = wsDoor(active, handler);
  const w = { active, R, H, door, notices, kept, told: [], save: save || ((rows) => R.savePicks(rows)) };
  const deps = { activeSessions: active, getSessionKey: (s) => { const id = s.backendSessionId || s.claudeSessionId; return id ? `${s.backend || 'claude'}:${id}` : null; }, savePicks: (rows) => w.save(rows), picksLanded: () => (w.landed ? w.landed() : R.picksLanded()), keepPicks: (s, p) => { kept.push(JSON.parse(J(p))); }, tasks: null, listChanged: () => w.notify() };   // (an answer that lands is heard at the list's one notify, as in the hub: row B-16eb)
  OPS.provide(deps);
  const mine = w.ops = ops === OPS ? OPS : ops.opsOver(() => deps);
  w.notify = () => { mine.settleBirthGroups(); };   // what server.js's session list asks at each notify
  if (lift) new Function('persistenceRouter', 'require', LIFT)(R, () => ({ settlePicks: () => mine.settlePicks() }));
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
    CL.attach(run.session, run.id, pty, { feedLive: stub, broadcastActiveSessions: () => w.notify(), readSessionMeta: () => ({}), writeSessionMeta: () => w.disk || Promise.resolve(!w.badDisk), updateSessionTodos: stub, applyTaskToolUpdate: stub, emitTaskListTodos: stub, broadcastToSession: (s, sid, m) => { w.told.push(m); } });
    run.session.pty = pty;
    return { wrote, feed: (...recs) => quiet(async () => { for (const r of recs) pty.data(J(r) + '\n'); await tick(0); }) };
  };
  w.init = (cid, o = {}) => ({ type: 'system', subtype: 'init', session_id: cid, uuid: CID(), cwd: CWD, model: 'claude-opus-5-5', permissionMode: o.permissionMode || 'plan', tools: [], ...o });
  w.status = (cid, mode) => ({ type: 'system', subtype: 'status', status: null, permissionMode: mode, session_id: cid, uuid: CID() });   // the CLI's bare word of its mode, no message with it
  w.echo = (cid, words) => ({ type: 'user', session_id: cid, uuid: CID(), message: { role: 'user', content: `<local-command-stdout>Set model to ${words}</local-command-stdout>` } });
  w.end = (cid) => ({ type: 'result', subtype: 'success', session_id: cid, uuid: CID(), is_error: false, num_turns: 0, result: '' });
  /** codex's and an ACP agent's side of a run: their own readers of the wrapper's records */
  w.drive = (s, id, PROTO) => { let data = null; const stub = () => { }, pty = { onData(cb) { data = cb; }, onExit: stub, write: stub, kill: stub, resize: stub, pid: noProcessPid(8) };
    PROTO.create({ engine: {}, noteHarnessModels: stub, deliverRef: null, permissionRulesRef: null }).attach(s, id, pty, { feedLive: stub, broadcastToSession: stub, broadcastActiveSessions: () => w.notify(), readSessionMeta: () => ({}), writeSessionMeta: () => Promise.resolve(true), updateSessionTodos: stub });
    s.pty = pty; return (...recs) => quiet(async () => { for (const r of recs) data(J(r) + '\n'); await tick(0); w.notify(); }); };
  /** a run of another harness, as the hub holds one: its record says nothing is owed */
  w.live = (id, backend, o = {}) => { const s = { mode: 'chat', backend, backendSessionId: null, claudeSessionId: null, name: 'Session 4', buffer: '', clients: new Map(), forkedFrom: [], _picks: { saved: true }, ...o }; active.set(id, s); return s; };
  /** the page's own form and create; `rows` = what the form showed, `touched` = the rows the person changed */
  w.form = (rows = PICK, touched = ['model', 'effort', 'permission'], o = {}) => ({ ...FORM.createPlan({ backend: 'claude', cwd: CWD, name: NAME, accountId: 'subscription', ...rows, ...o,
    untouched: FORM.untouchedRows(Object.fromEntries(['model', 'effort', 'permission'].map((k) => [k, { value: rows[k], stated: touched.includes(k) ? rows[k] : undefined }]))) }).payload });
  w.page = () => { const P = page(pageOf, door, [], { app: { _getBackendSessionDefaults: () => ({ ...INST }) }, sidebar: { getSessionConfig: (s) => w.saved(`${s.backend || 'claude'}:${s.backendSessionId || s.sessionId}`), getCustomName: () => null } }); OPS.provide(deps); return P; };   // (a page stand-in brings a hub of its own, which hands the ops ITS list: this world's again)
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

say('— ② A DEFAULT IS NEVER SAVED: not stated ⇒ not commanded; «Default» chosen by hand is a pick');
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
  // r15159: the permission row set to «Default» by hand (an empty value) is stated: saved as the harness's ask-first mode
  const dflt = async (o = {}, touched = ['model', 'effort', 'permission']) => { const w = world(o), c = await w.open(await w.pageCreate(w.form({ ...PICK, permission: '' }, touched))); return { saved: w.saved(c.key).permission, out: await w.resumed(c) }; };
  const d1 = await dflt(), d2 = await dflt({}, ['model', 'effort']);
  ok(d1.saved === 'default' && both(d1.out, back({ permission: 'default' })), 'the permission row set to «Default» by hand: saved as the mode that asks first, commanded at both roads — never the instance\'s wider one', d1);
  ok(d2.saved === undefined, '…the same row as the form opened it, untouched: nothing saved', d2.saved);
  const SAYS = "if (Array.isArray(untouched) ? !untouched.includes('permission') : !!permission) createMsg", d3 = await dflt({ page: await loadLifecycle(anchored(PAGESRC, SAYS, "if (permission && !createMsg.spawnOriginHint.untouched.includes('permission')) createMsg", 'an empty row says nothing')) }), d4 = await dflt({ rule: ruleWith('word(permission) || word(askFirst)', 'word(permission)', 'no ask first word') });
  ok(d3.saved === undefined && d3.out.page.permission === INST.permission && d4.saved === undefined, 'RED, a page that states only a filled row, a hub that saves only a word: the next run is on the instance\'s bypassPermissions', { d3, d4: d4.saved });
  const HS = require(path.join(REPO, 'src/harnesses/index.js')), ask = Object.fromEntries(HS.chatHarnessIds().map((id) => [id, REAL_RULE.birthPicks({ stated: { permission: true }, askFirst: (HS.get(id).spawn || {}).strictestPermission || '' }).permission || null]));
  ok(same(Object.entries(ask).filter(([, v]) => v).map((x) => x.join(' ')).sort(), ['claude default', 'codex default']) && Object.values(ask).filter((v) => v === null).length === HS.chatHarnessIds().length - 2, 'a stated «Default», by harness: two name an ask-first mode; OpenCode and Antigravity name none, so nothing can be saved for it (a named limit)', ask);
  // r15542: THE SETTINGS CANNOT BE READ — the hub starts such a conversation on the strict word (src/settings-held-strict.js: Antigravity's is Plan): the hub's word, not a pick
  const STRICT = require(path.join(REPO, 'src/settings-held-strict.js')).strictValues(), HELDMARK = Symbol.for('vibespace.settings-held');
  const heldStart = async (permissionMode, create) => { const w = world({ create, held: { serverSetting: (k) => (k === HELDMARK ? { kind: 'damaged' } : STRICT[k]), harnessDeclares: (b, k) => k === 'defaultPermissionMode', harnessSetting: (b, k) => STRICT[`${b}.${k}`] } });
    const run = await w.H.create({ type: 'create', backend: 'antigravity', mode: 'chat', cwd: CWD, reqId: 'h1', permissionMode, sessionName: NAME, accountId: 'subscription', spawnOriginHint: { permission: 'chosen', untouched: ['model', 'effort'] } });
    return run.session ? { runs: run.session._permissionMode, picks: run.session._picks } : startOf(run); };
  const h1 = await heldStart(''), h2 = await heldStart('plan'), h3 = await heldStart('', M.load(WC_REL, anchored(read(WC_REL), 'permission: data._modeAsked, askFirst', 'permission: data.permissionMode, askFirst', 'the strict word is saved'), 'saves-strict'));
  ok(same(h1, { runs: 'plan', picks: { name: NAME } }) && same(h2, { runs: 'plan', picks: { permission: 'plan', name: NAME } }), 'the settings cannot be read, an Antigravity conversation set to «Default»: it starts in Plan, the hub\'s strict word, and Plan is not saved as its pick; one the person set to Plan is', { h1, h2 });
  ok(same(h3, { runs: 'plan', picks: { permission: 'plan', name: NAME } }), 'RED, a create that saves the mode it starts on: Plan would stay the conversation\'s own for good, though nobody picked it', h3);
  // the form's own list, by its lines in src/lib/app.js: a field the person changed carries what it was set to
  const APP = read('src/lib/app.js'), lift = (re, what) => { const m = APP.match(re); if (!m) throw new Error('not in src/lib/app.js: ' + what); return m[1]; };
  const listOf = new Function('document', 'untouchedRows', `return ${lift(/untouched: (untouchedRows\(.+\)),   \/\/ 主开发 r15027/, 'the list Create sends')};`), hears = new Function('permissionSel', lift(/^\s+(permissionSel\.onchange = .+;)$/m, 'what a change of the row leaves'));
  const els = { 'input-model': { value: 'sonnet', dataset: {} }, 'input-effort': { value: 'max', dataset: {} }, 'input-permission': { value: '', dataset: {} } }, PF = els['input-permission'], list = () => listOf({ getElementById: (id) => els[id] || null }, FORM.untouchedRows);
  hears(PF); const f0 = list(); PF.onchange(); const f1 = list(); PF.value = 'plan'; const f2 = list(); PF.onchange(); const f3 = list();
  ok(same(f0, ['model', 'effort', 'permission']) && same(f1, ['model', 'effort']) && same(f2, f0) && same(f3, f1), 'the form as it opened names all three rows; a row changed by hand («Default» too) leaves the list; moved off that value by anything else, it is back on it', { f0, f1, f2, f3 });
}

say('— ③ THE LAST HAND CHANGE WINS');
{
  const LINE = "require('./server/conversation-ops.js').handPick(s1, { model }); }", deaf = () => M.load(WH_REL, anchored(read(WH_REL), LINE, '}', 'a press the hub does not keep'), 'no-hand');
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
    if (o.locked) c.run.session._modelLocked = true; if (o.running) c.run.session._isStreaming = true;
    await quiet(async () => { try { await sender.send(c.run.id, words); } catch { } }); const word = c.run.session._typedModel ?? null;
    for (const e of echoes) { if (e === 'END') await c.cli.feed(w.end(c.cid)); else if (e.startsWith('PRESS ')) await w.send({ type: 'set-model', sessionId: c.run.id, model: e.slice(6), reqId: 'p2' }); else await c.cli.feed(w.echo(c.cid, e)); } return { word, saved: w.saved(c.key).model }; };
  const t1 = await typed('/model haiku', ['`haiku (claude-haiku-4-5)`']);
  ok(t1.word && t1.word.word === 'haiku' && t1.saved === 'haiku', 'a `/model` the person typed, the CLI\'s echo names it: it is the pick, as typed', t1);
  const t2 = await typed('/model haiku', ['`claude-sonnet-5-6`']), t3 = await typed('/model haiku', []), t4 = await typed('/model haiku', ['`haiku (claude-haiku-4-5)`'], { locked: true });
  ok(t2.saved === PICK.model && t3.saved === PICK.model && t4.saved === PICK.model, '…never before the CLI took it, for an echo that names another model, or under a lock', { t2, t3, t4 });
  const rAny = await typed('/model haiku', ['`claude-sonnet-5-6`'], { rule: ruleWith('return !!(w && echo && (echo.alias === w || echo.id === w)); }', 'return !!(w && echo); }', 'any echo answers') });
  ok(rAny.saved === 'haiku', 'RED, any echo taken as the answer: a word the CLI did not take is saved', rAny);
  const HAIKU = '`haiku (claude-haiku-4-5)`', t5 = await typed('/model haiku', ['END', HAIKU]), t6 = await typed('/model haiku', ['END', HAIKU], { running: true }), t7 = await typed('/model haiku', ['PRESS sonnet', HAIKU]), t8 = await typed('/model haiku', ['END', 'END', HAIKU], { running: true });
  ok(t5.saved === PICK.model && t8.saved === PICK.model && t7.saved === 'sonnet', 'a word the CLI did not answer by the end of its own turn, or before another model was pressed, is over: a later echo of that model answers nobody', { t5, t7, t8 });
  ok(t6.saved === 'haiku', '…typed while a turn ran, it waits for that turn\'s end and is answered in its own', t6);
  const rEnd = await typed('/model haiku', ['END', HAIKU], { parser: M.load(CL_REL, anchored(read(CL_REL), "if (msg.type === 'result' && session._typedModel && ", "if (false && ", 'the word outlives its turn'), 'typed-for-ever') });
  ok(rEnd.saved === 'haiku', 'RED, a word kept past its turn: a switch nobody typed is saved as the pick', rEnd);
  // a permission
  const perm = async (answer, o = {}) => { const w = world(o), c = await w.open(await w.pageCreate(w.form())); await w.send({ type: 'set-permission-mode', sessionId: c.run.id, mode: 'acceptEdits' });
    const asked = c.cli.wrote.map((x) => { try { return JSON.parse(x); } catch { return null; } }).find((m) => m && m.request_id), mid = w.saved(c.key).permission;
    await c.cli.feed({ type: 'control_response', response: { subtype: answer, request_id: asked && asked.request_id, ...(answer === 'success' ? {} : { error: 'refused' }) } }); return { asked: !!asked, mid, saved: w.saved(c.key).permission, out: await w.resumed(c) }; };
  const p1 = await perm('success'), p2 = await perm('error');
  ok(!!p1.asked && p1.mid === PICK.permission && p1.saved === 'acceptEdits' && both(p1.out, back({ permission: 'acceptEdits' })), 'a permission mode set on the running conversation: saved when the CLI confirms it, not before', p1);
  ok(!!p2.asked && p2.saved === PICK.permission, '…one the CLI refused is not', p2);
  const CONF = "try { require('../conversation-ops.js').handPick(session, { permission: pend.mode }); } catch { }", p3 = await perm('success', { parser: M.load(CL_REL, anchored(read(CL_REL), CONF, '', 'a confirmation nobody keeps'), 'no-confirm') });
  ok(p3.saved === PICK.permission, 'RED, a confirmation nobody keeps: the next run is on the mode the person left', p3.saved);
  // …and the two other readers: their wrapper's record names the mode it runs in, with no id of the ask
  const other = async (backend, { old = 0, asks = true } = {}, o = {}) => { const w = world(o), id = backend + '-1', cid = CID(), key = `${backend}:${cid}`, mode = backend === 'codex' ? 'read-only' : 'plan', s = w.live(id, backend, { backendSessionId: cid, _permissionMode: 'default' });
    const feed = w.drive(s, id, o.proto || require(path.join(REPO, backend === 'codex' ? CX_REL : AC_REL)));
    if (asks) await w.send({ type: 'set-permission-mode', sessionId: id, mode }); if (old) [...s._pendingModeReqs.values()].at(-1).ts -= old;
    const mid = w.saved(key).permission ?? null; await feed(backend === 'codex' ? { type: 'wrapper_meta', payload: { threadId: cid, permissionMode: mode } } : { type: 'acp', kind: 'config', ts: Date.now(), mode });
    return { mid, saved: w.saved(key).permission ?? null }; };
  for (const [b, P, CUT, MODE] of [['codex', CX_REL, "require('../conversation-ops.js').handPick(session, { permission: payload.permissionMode });", 'read-only'], ['opencode', AC_REL, "require('../conversation-ops.js').handPick(session, { permission: m });", 'plan']]) {
    const g = await other(b), late = await other(b, { old: 121000 }), own = await other(b, { asks: false });
    ok(g.mid === null && g.saved === MODE && late.saved === null && own.saved === null, `${b}: a mode set on the running conversation is saved when its wrapper's record names it, not before; an ask two minutes old, or none, is no pick`, { g, late, own });
    const r1 = await other(b, {}, { proto: M.load(P, anchored(read(P), CUT, '', 'a confirmation nobody keeps'), b + '-deaf') }), r2 = await other(b, { old: 121000 }, { rule: ruleWith(' && now - Number(a.ts) <= MODE_ASK_MS);', ');', 'an old ask counts') });
    ok(r1.saved === null && r2.saved === MODE, `RED, ${b}: a confirmation nobody keeps; an ask that never ends`, { r1, r2 });
  }
  // a plan the person ALLOWED in this run, and the modes the CLI moves to by itself
  const LEFT = "if (session._permissionMode === 'plan' && session._planAllowed) { try {", PLAN = { id: 'm-plan', permission: { requestId: 'plan-1', toolName: 'ExitPlanMode', input: { plan: 'x' } } };
  const modes = async (start, seen, o = {}) => { const w = world(o), c = await w.open(await w.pageCreate(w.form({ ...PICK, permission: start }))), s = c.run.session;
    for (const m of seen) { if (m.startsWith('SAYS ')) { await c.cli.feed(w.status(c.cid, m.slice(5))); continue; } if (m === 'HELPER') { s._normalizer = { ...s._normalizer, messages: [PLAN], helperAskById: (rid) => (rid === 'plan-h' ? { ask: { requestId: 'plan-h', toolName: 'ExitPlanMode', input: { plan: 'y' } }, card: null } : null) }; await w.send({ type: 'permission-response', sessionId: c.run.id, requestId: 'plan-h', approved: true }); continue; }
      if (m !== 'ALLOW' && m !== 'DENY') { await c.cli.feed(w.init(c.cid, { permissionMode: m })); continue; } s._normalizer = { ...s._normalizer, messages: [PLAN] }; await w.send({ type: 'permission-response', sessionId: c.run.id, requestId: 'plan-1', approved: m === 'ALLOW' }); }
    return w.saved(c.key).permission; };
  const m1 = await modes('plan', ['ALLOW', 'acceptEdits']), m2 = await modes('default', ['plan', 'default']), m3 = await modes('default', ['acceptEdits']), m5 = await modes('plan', ['acceptEdits']), m6 = await modes('plan', ['DENY', 'acceptEdits']);
  ok(m1 === 'acceptEdits' && m2 === 'default' && m3 === 'default', 'a plan the person allowed: «plan» gives way to the mode the CLI went on in; any other mode the CLI moves to is nobody\'s pick', { m1, m2, m3 });
  ok(m5 === 'plan' && m6 === 'plan', '…«plan» left with no allow of this run, or after a refusal: the strict side stays saved', { m5, m6 });
  const m4 = await modes('plan', ['ALLOW', 'acceptEdits'], { parser: M.load(CL_REL, anchored(read(CL_REL), LEFT, 'if (false) { try {', 'the plan is kept'), 'plan-kept') }), m7 = await modes('plan', ['acceptEdits'], { parser: M.load(CL_REL, anchored(read(CL_REL), LEFT, "if (session._permissionMode === 'plan') { try {", 'any leaving counts'), 'plan-any') });
  ok(m4 === 'plan' && m7 === 'acceptEdits', 'RED, an approval nobody keeps: the next run is back in «plan»; a leaving nobody allowed that counts: the next run is wider than the person set', { m4, m7 });
  // …the CLI says the mode it goes on in at once, by a bare status word; an allow is spent by the next message
  const m8 = await modes('plan', ['ALLOW', 'SAYS acceptEdits']), m9 = await modes('plan', ['ALLOW', 'plan', 'acceptEdits']);
  ok(m8 === 'acceptEdits' && m9 === 'plan', 'the turn ends on the allowed plan, no message after it: the CLI\'s bare word of its mode is heard; an allow the next message found still in «plan» is over', { m8, m9 });
  const BARE = "(msg.subtype === 'init' || (msg.subtype === 'status' && (session._permissionMode === 'plan' || session._modeAccepted?.mode === msg.permissionMode || (session._planAllowed && msg.permissionMode !== 'plan'))))", SPENT = "if (msg.type === 'system' && msg.subtype === 'init' && !msg.parent_tool_use_id) session._planAllowed = false;";
  const m10 = await modes('plan', ['ALLOW', 'SAYS acceptEdits'], { parser: M.load(CL_REL, anchored(read(CL_REL), BARE, "msg.subtype === 'init'", 'the bare word is not read'), 'no-bare-mode') }), m11 = await modes('plan', ['ALLOW', 'plan', 'acceptEdits'], { parser: M.load(CL_REL, anchored(read(CL_REL), SPENT, '', 'an allow is never over'), 'allow-for-ever') });
  ok(m10 === 'plan' && m11 === 'acceptEdits', 'RED, a hub that reads the mode off an init alone: the next run is back in «plan»; an allow that is never spent: a later leaving counts as allowed', { m10, m11 });
  /** the id of the last question the hub wrote to the CLI: what a press waits on */
  const lastAsk = (c) => c.cli.wrote.map((x) => { try { return JSON.parse(x); } catch { return null; } }).filter((x) => x && x.request_id).pop()?.request_id;
  // …and the pages hear it (主开发 r15788): an init reaches them as a record of its own, the bare word as none — a badge that went on saying «plan»
  // over an agent that edits. `bad` = the disk did not take the record
  const heard = async (start, seen, o = {}, bad = false) => { const w = world(o), c = await w.open(await w.pageCreate(w.form({ ...PICK, permission: start }))); w.badDisk = bad; w.told.length = 0;
    for (const m of seen) await c.cli.feed(m.startsWith('SAYS ') ? w.status(c.cid, m.slice(5)) : w.init(c.cid, { permissionMode: m })); await tick(2);
    return w.told.filter((m) => m.type === 'permission-mode-ack').map((m) => `${m.ok} ${m.mode}${m.persisted === false && m.error === NOT_SAVED ? ', not on disk' : ''}`).join(' | '); };
  const NOT_SAVED = require(path.join(REPO, 'src/server/press-road.js')).notSaved(false).error, h1 = await heard('plan', ['SAYS acceptEdits', 'SAYS acceptEdits', 'acceptEdits']), h2 = await heard('plan', ['SAYS acceptEdits'], {}, true), h3 = await heard('plan', ['acceptEdits']), h4 = await heard('default', ['SAYS plan', 'SAYS default']);
  ok(h1 === 'true acceptEdits' && h2 === 'true acceptEdits, not on disk', 'the CLI leaves «plan» by its bare word: every page hears the yes of a confirmed press, once, after the disk; a record the disk did not take says so', { h1, h2 });
  ok(h3 === '' && h4 === '', '…an init is told by its own record, no second word; an agent that enters «plan» by itself and leaves it: the badge stays on the mode that was set', { h3, h4 });
  const h5 = await heard('plan', ['SAYS acceptEdits'], { parser: M.load(CL_REL, anchored(read(CL_REL), "if (msg.subtype === 'status') { const now", 'if (false) { const now', 'no page is told'), 'no-page-told') });
  ok(h5 === '', 'RED, no page is told: the hub is on acceptEdits and every badge says «plan» until the next message', h5);
  // …and never an older yes behind a newer init (主开发 r15807; a confirmed press's too, r15824): it waits for the disk, the init's record for nothing. `then` = the init that
  // comes while the disk is slow, `press` = the mode came by a press → what the pages heard before the disk answered / after
  const slow = async (then, o = {}, press = false) => { const w = world(o), c = await w.open(await w.pageCreate(w.form({ ...PICK, permission: 'plan' }))), said = () => w.told.filter((m) => m.type === 'permission-mode-ack').map((m) => `${m.ok} ${m.mode}`).join() || 'nothing'; let lands; w.told.length = 0;
    if (press) await w.send({ type: 'set-permission-mode', sessionId: c.run.id, mode: 'acceptEdits' }); w.disk = new Promise((res) => { lands = res; });
    await c.cli.feed(press ? { type: 'control_response', response: { subtype: 'success', request_id: lastAsk(c) } } : w.status(c.cid, 'acceptEdits')); const before = said(); w.disk = null; if (then) await c.cli.feed(w.init(c.cid, { permissionMode: then })); lands(true); await tick(2); return `${before} / ${said()}`; };
  const h6 = await slow(null), h7 = await slow('default'), h8 = await slow('default', { parser: M.load(CL_REL, anchored(read(CL_REL), 'if (session._permissionMode === now) broadcastToSession', 'broadcastToSession', 'a yes that asks nothing again'), 'older-yes') });
  ok(h6 === 'nothing / true acceptEdits' && h7 === 'nothing / nothing' && h8 === h6, 'a slow disk: the yes comes after it, and not at all once an init moved the run on; RED (it asks nothing again): each badge says the older mode over the newer one', { h6, h7, h8 });
  const h9 = await slow(null, {}, true), h10 = await slow('default', {}, true), h11 = await slow('default', { parser: M.load(CL_REL, anchored(read(CL_REL), 'if (!ok || session._permissionMode === pend.mode) broadcastToSession', 'broadcastToSession', 'a confirmed press asks nothing again'), 'older-press') }, true);
  ok(h9 === h6 && h10 === h7 && h11 === h6, '…the yes of a confirmed press the same, with its red', { h9, h10, h11 });
  // …A HELPER's plan allowed is not the conversation's own (r15210), though a card of its own waits beside it
  const ANYPLAN = M.write('src/server/helper-asks.js', anchored(read('src/server/helper-asks.js'), ' && String(m.permission.requestId) === rid && PLAN_TOOLS', ' && PLAN_TOOLS', 'any plan card counts'), 'any-plan-card');
  const m12 = await modes('plan', ['HELPER', 'SAYS acceptEdits']), m13 = await modes('plan', ['HELPER', 'SAYS acceptEdits'], { handler: M.load(WH_REL, anchored(read(WH_REL), "require('./server/helper-asks').answerFrame(data,", `require(${J(ANYPLAN)}).answerFrame(data,`, 'the door asks that rule'), 'door-any-plan') });
  ok(m12 === 'plan' && m13 === 'acceptEdits', 'a helper\'s plan allowed beside the conversation\'s own waiting card: «plan» stays saved; RED, any plan card counts for the answer: the next run is wider than the person set', { m12, m13 });
  // …THE BARE WORD ON ENTERING «plan» (r15210): the agent plans by itself inside a turn, nobody looks. The run is still on its own mode: its
  // ExitPlanMode is answered at the door, and a restart in that window starts in that mode
  const inTurn = async (o = {}) => { const w = world(o), c = await w.open(await w.pageCreate(w.form({ ...PICK, permission: 'bypassPermissions' })));
    await c.cli.feed(w.status(c.cid, 'plan'), { type: 'control_request', request_id: 'own-plan', request: { subtype: 'can_use_tool', tool_name: 'ExitPlanMode', tool_use_id: 'toolu_own_plan', input: { plan: 'x' } } });
    const said = c.cli.wrote.map((x) => { try { return JSON.parse(x); } catch { return null; } }).find((x) => x && x.type === 'control_response' && x.response && x.response.request_id === 'own-plan');
    return `${said ? said.response.response.behavior : 'a card'}, ${c.run.session._permissionMode}, saved ${w.saved(c.key).permission}`; };
  const plans = await inTurn(), plansRed = await inTurn({ parser: M.load(CL_REL, anchored(read(CL_REL), BARE, "(msg.subtype === 'init' || msg.subtype === 'status')", 'every bare word is taken'), 'every-bare-mode') });
  ok(plans === 'allow, bypassPermissions, saved bypassPermissions', 'a run on bypassPermissions whose agent enters «plan» inside a turn: its ExitPlanMode is answered at the door, the run stays on its mode', plans);
  ok(plansRed === 'a card, plan, saved bypassPermissions', 'RED, a hub that takes the bare word on entering too (019a665c3): it stops at a card nobody sees, and a restart then would start in «plan»', plansRed);
  // «plan» SET IN THE CHAT, then allowed: back in the mode the run was in, the pick from before the plan stands again — that mode is nobody's pick
  const planned = async (rows, touched, { first = null, to, early = false, late = false } = {}, o = {}) => { const w = world(o), c = await w.open(await w.pageCreate(w.form(rows, touched))), s = c.run.session; if (first) await c.cli.feed(w.init(c.cid, { permissionMode: first }));
    await w.send({ type: 'set-permission-mode', sessionId: c.run.id, mode: 'plan' }); const m = c.cli.wrote.map((x) => { try { return JSON.parse(x); } catch { return null; } }).filter((x) => x && x.request_id).pop(); if (early) await c.cli.feed(w.status(c.cid, 'plan'));
    const allow = async () => { s._normalizer = { ...s._normalizer, messages: [PLAN] }; await w.send({ type: 'permission-response', sessionId: c.run.id, requestId: 'plan-1', approved: true }); }; if (late) await allow();   // (before the CLI answers the press)
    await c.cli.feed({ type: 'control_response', response: { subtype: 'success', request_id: m && m.request_id } }); const mid = w.saved(c.key).permission; if (!late) await allow(); await c.cli.feed(w.status(c.cid, to)); return `${mid} ${w.saved(c.key).permission || 'none'}`; };
  const WIDE = 'bypassPermissions', EDITS = { ...PICK, permission: 'acceptEdits' }, FIRST = { to: WIDE };
  const q1 = await planned(INST, [], FIRST), q2 = await planned(INST, [], { ...FIRST, early: true }), q3 = await planned(EDITS, ['permission'], { to: 'acceptEdits' }), q4 = await planned(EDITS, ['permission'], { first: 'default', to: 'default' }), q5 = await planned(INST, [], { to: 'acceptEdits' });
  ok(q1 === 'plan none' && q2 === q1, 'a run on a mode nobody picked, «plan» set in the chat and the plan allowed: the CLI is back in that mode and nothing stays saved — also where it says «plan» before it answers the switch', { q1, q2 });
  ok(q3 === 'plan acceptEdits' && q4 === 'plan acceptEdits' && q5 === 'plan acceptEdits', '…a permission picked before the plan stands again, also where the CLI had left it by itself; a mode other than the one before the plan is saved', { q3, q4, q5 });
  const q6 = await planned(INST, [], FIRST, { parser: M.load(CL_REL, anchored(read(CL_REL), 'was && was.mode === msg.permissionMode ? was.saved : msg.permissionMode', 'msg.permissionMode', 'the mode it goes back to is a pick'), 'plan-to-pick') });
  ok(q6 === `plan ${WIDE}`, 'RED, the mode it goes back to taken for a pick: the instance\'s bypassPermissions is saved with the conversation, and nobody chose it', q6);
  // …«plan» pressed, and the plan allowed before the CLI answers that press (主开发 r15807): the allow is the newer act, the press's yes does not take it
  const LATE = { to: 'acceptEdits', late: true }, q7 = await planned(EDITS, ['permission'], LATE), q8 = await planned(EDITS, ['permission'], LATE, { parser: M.load(CL_REL, anchored(read(CL_REL), 'if (!(session._planAllowed >= pend.ts)) session._planAllowed = false;', 'session._planAllowed = false;', 'every confirmed press takes the allow'), 'press-takes-allow') });
  ok(q7 === 'plan acceptEdits' && q8 === 'plan plan', 'the press is confirmed after the plan was allowed: the pick from before stands again; RED (every confirmed press takes the allow): the next run starts in «plan», which the person had left', { q7, q8 });
  // …AN OLDER ALLOW IS NOT ONE OF THE «plan» THE RUN IS IN NOW (主开发 r15824): the program said its word before it confirmed the press; an accepted card switched
  // the run to «plan» after the allow, and «plan» is the saved pick (no other is replaced at a leaving). A later leaving of it, no new card: the saved pick stands. `acts` = the person's and the program's, in order → the pick
  const older = async (acts, o = {}, start = 'default') => { const w = world(o), c = await w.open(await w.pageCreate(w.form({ ...PICK, permission: start }))), s = c.run.session;
    s._normalizer = { ...s._normalizer, messages: [PLAN, ...['plan', 'acceptEdits'].map((mode) => ({ id: `m-to-${mode}`, permission: { requestId: `to-${mode}`, toolName: 'Edit', input: { file_path: 'a.txt' }, suggestions: [{ type: 'setMode', mode, destination: 'session' }] } }))] };
    for (const a of acts) { if (a === 'PRESS') await w.send({ type: 'set-permission-mode', sessionId: c.run.id, mode: 'plan' }); else if (a === 'YES') await c.cli.feed({ type: 'control_response', response: { subtype: 'success', request_id: lastAsk(c) } });
      else if (a === 'ALLOW') await w.send({ type: 'permission-response', sessionId: c.run.id, requestId: 'plan-1', approved: true }); else if (a.startsWith('to-')) await w.send({ type: 'permission-response', sessionId: c.run.id, requestId: a, approved: true, always: true }); else await c.cli.feed(w.status(c.cid, a)); }
    return w.saved(c.key).permission; };
  const BEHIND = ['PRESS', 'ALLOW', 'acceptEdits', 'YES', 'dontAsk'], SWITCHED = ['to-acceptEdits', 'acceptEdits', 'ALLOW', 'to-plan', 'plan', 'dontAsk'], stays = (from, to, tag) => ({ parser: M.load(CL_REL, anchored(read(CL_REL), from, to, tag), tag) });
  const u1 = await older(BEHIND), u2 = await older(SWITCHED, {}, 'plan'), u3 = await older(BEHIND, stays('!pressedNow(session, msg.permissionMode)', '!session._pendingModeReqs?.size', 'any-press-keeps-the-allow')), u4 = await older(SWITCHED, stays("if (msg.permissionMode === 'plan') session._planAllowed = false;", '', 'the-older-allow-stands'), 'plan');
  ok(u1 === 'plan' && u2 === 'plan', 'back in «plan» after the plan was allowed (its press confirmed late, or by an accepted card), then left with no new allow: the saved pick is not touched', { u1, u2 });
  ok(u3 === 'dontAsk' && u4 === 'dontAsk', 'RED (the older allow stands): a mode nobody chose becomes the pick the next run starts on', { u3, u4 });
  // A RESTART (r15096: a pick saved since the run began stands): what THE HUB saved off the run is no such pick — the run's note takes it
  const again = async (steps, o = {}) => { const w = world(o), c = await w.open(await w.pageCreate(w.form({ ...PICK, permission: 'default' }))); await steps(w, c); const saved = w.saved(c.key).permission;
    await w.send({ type: 'kill', sessionId: c.run.id }); await until(() => !w.active.has(c.run.id), 2000);
    const P = w.page(); await quiet(() => P.app.resumeSession(c.cid, CWD, NAME, { mode: 'chat', backend: 'claude', backendSessionId: c.cid, excludeWebuiId: c.run.id })); const s = startOf(P.creates[0] ? await w.H.create(P.creates[0]) : null); return { saved, out: s.none || s.permission }; };
  const moves = (w, c) => c.cli.feed(w.init(c.cid, { permissionMode: 'acceptEdits' })), gear = (w, c) => { w.R.savePicks([{ key: c.key, config: { permission: 'plan' }, over: ['permission'] }]); };   // the CLI by itself; the person, under the conversation's gear
  const menu = async (w, c) => { await w.send({ type: 'set-permission-mode', sessionId: c.run.id, mode: 'bypassPermissions' }); const m = c.cli.wrote.map((x) => { try { return JSON.parse(x); } catch { return null; } }).find((x) => x && x.request_id); await c.cli.feed({ type: 'control_response', response: { subtype: 'success', request_id: m && m.request_id } }); };
  const a1 = await again(moves), a2 = await again(gear), a3 = await again(async (w, c) => { await gear(w, c); await menu(w, c); }), a4 = await again(async (w, c) => { await menu(w, c); await moves(w, c); });
  ok(same(a1, { saved: 'default', out: 'acceptEdits' }) && same(a4, { saved: 'bypassPermissions', out: 'acceptEdits' }), 'a restart of a run the CLI itself moved to another mode: the run\'s, over the one the hub saved (at the conversation\'s own id, at a confirmation)', { a1, a4 });
  ok(same(a2, { saved: 'plan', out: 'plan' }) && same(a3, { saved: 'bypassPermissions', out: 'bypassPermissions' }), '…a mode the person saved under the gear while it ran stands; one set in the chat after that is saved too, so the two agree', { a2, a3 });
  const NOTE = 'noteSaved(s, rows[i]); ', r1 = await again(moves, { ops: M.load(OPS_REL, anchored(read(OPS_REL), NOTE, '', 'a landing the run does not note'), 'no-note') });
  ok(r1.out === 'default', 'RED, a landing the run does not note: the hub\'s own save reads as a pick made since', r1);
  // THE SWITCH ON A CARD THE PERSON ACCEPTED (主开发 r15793): «Always Allow» where the card's update switches the mode. The word that names THAT mode is
  // the run's: the hub's copy, every page, the next restart; the saved pick stays. Any other word is not → the mode · what the pages heard · saved, next
  const EDIT = { id: 'm-edit', permission: { requestId: 'edit-1', toolName: 'Edit', input: { file_path: 'a.txt' }, suggestions: [{ type: 'setMode', mode: 'acceptEdits', destination: 'session' }] } }, YES = { approved: true, always: true };
  const card = async (press, word, o = {}, meanwhile = null) => { let at = ''; const r = await again(async (w, c) => { const s = c.run.session; w.told.length = 0; s._normalizer = { ...s._normalizer, messages: [EDIT] };
    if (press) await w.send({ type: 'permission-response', sessionId: c.run.id, requestId: 'edit-1', ...press }); if (meanwhile) await c.cli.feed(...meanwhile(w, c)); if (word) await c.cli.feed(w.status(c.cid, word)); await tick(2);
    at = `${s._permissionMode} · ${w.told.filter((m) => m.type === 'permission-mode-ack').map((m) => `${m.ok} ${m.mode}`).join() || 'no word'}`; }, o); return `${at} · ${r.saved}, ${r.out}`; };
  const TAKEN = 'acceptEdits · true acceptEdits · default, acceptEdits', NOT = 'default · no word · default, default';
  const k1 = await card(YES, 'acceptEdits'), k2 = await card(null, 'acceptEdits'), k3 = await card(YES, 'dontAsk'), k4 = await card({ approved: false }, 'acceptEdits'), k5 = await card({ approved: true }, 'acceptEdits'), k6 = await card(YES, null);
  ok(k1 === TAKEN, 'the switch accepted, then the CLI\'s bare word of that mode: the hub\'s copy moves, every page hears the yes, a restart goes on in it, the saved pick stays', k1);
  ok([k2, k3, k4, k5].every((x) => x === NOT), '…the word alone, a word of another mode, a Deny, a plain Allow that carries no switch: nothing is taken', { k2, k3, k4, k5 });
  ok(k6 === NOT, '…a restart after the answer and before the word starts on the saved pick', k6);
  const ACT = 'session._modeAccepted?.mode === msg.permissionMode || (', reads = (to, as) => ({ parser: M.load(CL_REL, anchored(read(CL_REL), ACT, to + ' || (', 'the rule of the accepted switch'), as) });
  const kr = [await card(YES, 'acceptEdits', reads('false', 'no-accepted-switch')), await card(null, 'acceptEdits', reads('true', 'every-word-is-taken')), await card(YES, 'dontAsk', reads('session._modeAccepted', 'any-mode-after-a-switch'))];
  ok(kr[0] === NOT && kr[1] === TAKEN && kr[2] === 'dontAsk · true dontAsk · default, dontAsk', 'RED: the release (the agent edits unasked, each badge says every change is asked); a word nobody stands behind is taken; an accepted switch stands behind any mode', kr);
  // …what ends it, and whose word it is not (主开发 r15807): the next message's init says the mode itself; a helper's record names the same mode, for itself
  const next = (w, c) => [w.init(c.cid, { permissionMode: 'default' })], helper = (w, c) => [{ ...w.status(c.cid, 'acceptEdits'), parent_tool_use_id: 'toolu_helper' }, { ...w.status(c.cid, 'acceptEdits'), isSidechain: true }];
  const k7 = await card(YES, 'acceptEdits', {}, next), k8 = await card(YES, null, {}, helper), k9 = await card(YES, 'acceptEdits', {}, helper);
  ok(k7 === NOT && k8 === NOT && k9 === TAKEN, 'an init between the answer and the word ends the note; a helper\'s record that names the accepted mode is not the run\'s word, and the run\'s own is taken after it', { k7, k8, k9 });
  const cut = (from, tag) => ({ parser: M.load(CL_REL, anchored(read(CL_REL), from, '', tag), tag) });
  const kn = [await card(YES, 'acceptEdits', cut("if (msg.type === 'system' && msg.subtype === 'init' && !msg.parent_tool_use_id) session._modeAccepted = null;", 'a-switch-is-never-over'), next), await card(YES, null, cut(" && !msg.parent_tool_use_id && !msg.isSidechain && typeof msg.permissionMode === 'string'", 'whoever-says-it'), helper)];
  ok(kn[0] === TAKEN && kn[1] === TAKEN, 'RED: a note no init ends (a word of a turn before it moves the run); a helper\'s word taken for the run\'s', kn);
}

say('— ④ THE CLI\'S OWN FALLBACK AND A SWITCH\'S ECHO never touch the pick (a limit\'s step down, a pool\'s move: the census, ⑨)');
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
  const MARK = 'noteSaved(s, rows[i]); keepLanded(s); return; }', r = await twice({ ops: M.load(OPS_REL, anchored(read(OPS_REL), MARK, 'noteSaved(s, rows[i]); return; }', 'never marked landed'), 'no-mark') });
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
  // r15159: a hand change AFTER the picks landed, that the store cannot take (held unread, or the write threw): owed, and landed over the pick before
  const late = async (o = {}, fail = () => null, between = null) => { let bad = false; const w = world(o), real = w.save; w.save = (rows) => (bad ? fail() : real(rows)); const c = await w.open(await w.pageCreate(w.form())), s = c.run.session;
    bad = true; await quiet(async () => { w.ops.handPick(s, { model: 'haiku' }); w.ops.handPick(s, { permission: 'acceptEdits' }, { leaving: 'plan' }); w.notify(); }); const owed = JSON.parse(J(s._picks)), mid = w.saved(c.key);
    bad = false; if (between) between(w, c); w.notify(); await tick(0); return { owed, mid, saved: w.saved(c.key), last: w.kept[w.kept.length - 1] }; };
  const l1 = await late(), l2 = await late({}, () => { throw new Error('no space left'); }), l3 = await late({}, undefined, (w, c) => { w.R.savePicks([{ key: c.key, config: { permission: 'bypassPermissions' }, over: ['permission'] }]); });
  ok([l1, l2].every((x) => same(x.mid, PICK) && x.owed.model === 'haiku' && same(x.saved, { ...PICK, model: 'haiku', permission: 'acceptEdits' }) && same(x.last, { saved: true })), 'a model pressed and a plan left while the store takes nothing: owed in the record, then saved over the picks before', { l1, l2 });
  ok(l3.saved.permission === 'bypassPermissions' && l3.saved.model === 'haiku', '…a plan left replaces a saved «plan» alone: another mode saved in between stands', l3.saved);
  const lr = await late({ ops: M.load(OPS_REL, anchored(read(OPS_REL), '    if (n === null) { keepPicks(s, PICKS.lateChange(config, { leaving })); return false; }', '    if (n === null) return false;', 'a change the store refused is dropped'), 'late-dropped') });
  ok(lr.saved.model === PICK.model, 'RED, a change the store could not take is dropped: the pick before it comes back', lr.saved);
  // r15210: WHAT IS OWED IS SETTLED IN THE LIFT'S OWN TURN — a save the person makes after the lift is the later act, and stands
  let lifts = 0; const lifted = async (o = {}) => { const dir = scratchDir(`spicks-lift-${++lifts}`), F = path.join(dir, 'user-state.json'), cid = CID(), key = 'claude:' + cid; fs.mkdirSync(F);
    const w = putOn(world({ ...o, dir })), s = w.live('lift-1', 'claude', { claudeSessionId: cid, backendSessionId: cid }), T = globalThis.setTimeout;
    globalThis.setTimeout = (f, ms, ...a) => T(f, ms === 1000 ? 1 : ms, ...a);   // (the hold's first read again, a second away, comes at once)
    try { quiet(() => { w.ops.handPick(s, { model: 'haiku' }); }); } finally { globalThis.setTimeout = T; }
    const owed = s._picks.model; fs.rmdirSync(F); fs.writeFileSync(F, J({ stateVersion: 2, sessionConfigs: { [key]: { model: 'opus' } } }));
    const at = () => { try { return w.saved(key).model; } catch { return undefined; } }; await until(() => at() !== undefined); const first = at();
    await quiet(async () => { w.put({ sessionConfigs: { [key]: { model: 'sonnet' } } }); await tick(5); w.notify(); w.notify(); }); return `${owed} ${first} ${at()}`; };
  const f1 = await lifted(), f2 = await lifted({ lift: false });
  ok(f1 === 'haiku haiku sonnet', 'a model pressed while the list was held unread lands as the list is read, before anything else is saved; the model saved after that stands', f1);
  ok(f2 === 'haiku opus haiku', 'RED, a lift that settles nothing: at the next notify the older press goes over the later save', f2);
  // r15210: A CONVERSATION WHOSE OWN RECORD THE HUB COULD NOT READ YET: nothing of it lands and its record is not written, until that record is read
  const unread = async (o = {}) => { const w = world(o), cid = CID(), key = 'claude:' + cid, s = w.live('unread-1', 'claude', { claudeSessionId: cid, backendSessionId: cid, _metaUnread: { sock: 'cw-1' }, _effort: 'high', _picks: { model: 'opus', over: ['model'] } });
    await quiet(async () => { w.R.savePicks([{ key, config: { model: 'sonnet' } }]); w.notify(); w.ops.handPick(s, { effort: 'high' }); await tick(0); }); const mid = `${w.saved(key).model} ${w.kept.length}`;
    s._metaUnread = null; await quiet(async () => { w.notify(); await tick(0); }); const g = w.saved(key); return `${mid}, ${g.model} ${g.effort} ${J(w.kept[w.kept.length - 1] || null)}`; };
  const TAKES = 'if (!s || s._metaUnread || !PICKS.owes(s)) continue;', WRITES = "if (!s._metaUnread && typeof D().keepPicks === 'function')", READ = 'opus high {"saved":true}';
  await tick(5);   // (the hub's module is one: what the scene before still waits to hear of its own list is written in ITS world)
  const [y1, y2, y3] = [await unread(), await unread({ ops: M.load(OPS_REL, anchored(read(OPS_REL), TAKES, 'if (!s || !PICKS.owes(s)) continue;', 'an unread record lands'), 'unread-lands') }), await unread({ ops: M.load(OPS_REL, anchored(read(OPS_REL), WRITES, "if (typeof D().keepPicks === 'function')", 'an unread record is written'), 'unread-written') })];
  ok(y1 === `sonnet 0, ${READ}`, 'a record still unread at the landing: nothing is saved off it and nothing is written into it; once it is read, both picks land and the record says so', y1);
  ok(y2.startsWith('opus 0') && y3 === `sonnet 1, ${READ}`, 'RED, a landing off a record nobody read; a write into it', { y2, y3 });
  // a pick TAKEN AWAY, and a rename, while the store takes nothing: owed too
  const taken = async (o = {}) => { let bad = false; const w = world(o), real = w.save, say2 = (n) => { if (bad) throw Object.assign(new Error('held'), { code: 'store_unread' }); return w.R.setCustomName(n.key, n.name); }; w.save = (rows) => (bad ? null : real(rows));
    const c = await w.open(await w.pageCreate(w.form())), s = c.run.session, rename = (name) => (o.ops || OPS).renameSession({ activeSessions: w.active, setCustomName: (key, n) => say2({ key, name: n }), writeSessionMeta: () => Promise.resolve(true), readSessionMeta: () => ({}), broadcastActiveSessions() { }, getSessionKey: () => c.key }, { webuiId: c.run.id, name });
    bad = true; await quiet(async () => { w.ops.handPick(s, { effort: '' }); rename('Renamed late'); }); const mid = `${w.saved(c.key).effort} ${w.nameOf(c.key)}`; bad = false; await quiet(async () => w.notify()); return { mid, effort: w.saved(c.key).effort || null, model: w.saved(c.key).model, name: w.nameOf(c.key) }; };
  const renamed = async (o = {}) => { const w = world(o), c = await w.open(await w.pageCreate(w.form())); await quiet(async () => { (o.ops || OPS).renameSession({ activeSessions: w.active, setCustomName: () => { throw Object.assign(new Error('held'), { code: 'store_unread' }); }, writeSessionMeta: () => Promise.resolve(true), readSessionMeta: () => ({}), broadcastActiveSessions() { }, getSessionKey: () => c.key }, { webuiId: c.run.id, name: 'Renamed alone' }); w.notify(); }); return w.nameOf(c.key); };
  const n1 = await taken(), n2 = await renamed();
  ok(n1.mid === `${PICK.effort} ${NAME}` && n1.effort === null && n1.model === PICK.model && n1.name === 'Renamed late' && n2 === 'Renamed alone', 'an effort set to automatic and a rename while the store takes nothing: both owed, then the saved effort goes and the new name stands; the other picks as they were', { n1, n2 });
  const n3 = await taken({ rule: ruleWith("word(s._effort) : over.includes('effort')", "word(s._effort) : false", 'a removal is not owed') }), n4 = await renamed({ ops: M.load(OPS_REL, anchored(read(OPS_REL), "if (!PICKS.owes(session) || PICKS.asksWhose(session) && session.mode !== 'chat') session._picks = PICKS.lateChange({ name: trimmedName });", '', 'a rename the list refused is dropped'), 'rename-dropped') });
  ok(n3.effort === PICK.effort && n4 === NAME, 'RED, a removal that is not owed and a rename that is dropped: the old effort is asked for again, the old name comes back', { n3, n4 });
  // A RUN THAT ENDS WHILE IT OWES: what it owed lands, and before a later run's own change
  const gone = async (o = {}, then = null) => { let bad = false; const w = world(o), real = w.save, O = o.ops || OPS; w.save = (rows) => (bad ? null : real(rows)); const c = await w.open(await w.pageCreate(w.form())), s = c.run.session;
    bad = true; await quiet(async () => w.ops.handPick(s, { model: 'haiku' })); if (o.ops) { O.noteRun(w.active, c.run.id, s); O.noteRun(w.active, c.run.id, s); w.active.delete(c.run.id); } else { await w.send({ type: 'kill', sessionId: c.run.id }); await until(() => !w.active.has(c.run.id), 2000); }
    const mid = w.saved(c.key).model; let s2 = null; if (then) { s2 = w.live('later-1', 'claude', { claudeSessionId: c.cid, backendSessionId: c.cid, _savedAtStart: { id: c.cid, permission: 'plan', effort: 'low', account: '' } }); await quiet(async () => w.ops.handPick(s2, then)); }
    bad = false; await quiet(async () => { w.notify(); w.notify(); }); return `${mid} ${w.saved(c.key).model}`; };
  const g1 = await gone(), g2 = await gone({}, { model: 'sonnet' }), g3 = await gone({ ops: M.load(OPS_REL, read(OPS_REL), 'as-it-is', { same: true }) }), g4 = await gone({ ops: M.load(OPS_REL, anchored(read(OPS_REL), 'if (!PICKS.owes(session) || !v.ids.length ||', 'if (true ||', 'what it owed ends with the run'), 'owed-dies') });
  ok(g1 === `${PICK.model} haiku` && g3 === g1 && g2 === `${PICK.model} sonnet`, 'a model pressed while the store takes nothing, the run ended before it does: saved once it does; a later run\'s own change stands over it', { g1, g2, g3 });
  ok(g4 === `${PICK.model} ${PICK.model}`, 'RED, what a run owed ends with it: the press is lost', g4);
  // THE RECORD says «landed» only once the list is on disk
  const disk = async (o = {}) => { const asks = []; const w = world(o); w.landed = () => new Promise((r) => { asks.push(r); }); const c = await w.open(await w.pageCreate(w.form())); const says = () => w.kept.filter((k) => k.saved === true).length, out = [`${w.saved(c.key).model} ${says()}`];
    await quiet(async () => { w.notify(); asks.shift()?.(false); await tick(0); }); out.push(says()); await quiet(async () => { w.notify(); await tick(0); asks.shift()?.(true); await tick(0); }); out.push(says()); return `${out.join(' ')} ${asks.length}`; };
  const d1 = await disk(), d2 = await disk({ ops: M.load(OPS_REL, anchored(read(OPS_REL), "if (typeof landed !== 'function') { mark(); return; }", 'mark(); return;', 'marked at once'), 'marked-at-once') });
  ok(d1 === `${PICK.model} 0 0 1 0`, 'the picks are in the list at once, the session\'s record says so only when the list is on disk: not at a write that failed, asked again at the next notify', d1);
  ok(d2.startsWith(`${PICK.model} 1 `), 'RED, a record marked at once: the hub ending before the write loses them, and the record says they landed', d2);
  ok(await world().R.picksLanded() === true, '…and the store\'s own answer, with nothing to write, is «on disk»');
  // the record's half: what src/server/boot-restore.js writes for it
  const KEEP = (read('src/server/boot-restore.js').match(/provide\(\{ keepPicks: (\(s, picks\) => \{[\s\S]*?\n\}) \}\);/) || [])[1], wrote = [], keep = new Function('patchSessionMeta', `return (${KEEP});`)((...a) => { wrote.push(a); return Promise.resolve(true); }), NOTED = { id: 'x', permission: 'plan', effort: '', account: '' };
  keep({ sockName: 'cw-1', _webuiId: 'sess-1', _savedAtStart: NOTED }, { saved: true }); keep({ sockName: 'cw-2' }, { model: 'opus' }); keep({}, { saved: true });
  ok(same(wrote, [['cw-1', { picks: { saved: true }, savedAtStart: NOTED }, { owner: 'sess-1', durable: true }], ['cw-2', { picks: { model: 'opus' } }, { owner: null, durable: true }]]), 'the record: what is owed (or that it landed) with what was saved as the run began, a durable patch of those two fields; a run with no record writes none', wrote);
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
  // r15159: only a PICK of the person gives way: a model Codex's own record gave back, one a pool chose for its own account, a locked one are refused by name
  const CXS = require(path.join(REPO, 'src/harnesses/index.js')).get('codex').store, own0 = CXS.lastTurnModel;
  const nobodys = async (o = {}) => { const w = world({ accounts: { ...base, ...serving }, ...o }), ask = async (x) => { const n = w.notices.length, s = startOf(await w.H.create({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'r10', accountId: 'sub-a1', resume: true, resumeId: CID(), sessionName: NAME, spawnOriginHint: { model: 'chosen', untouched: [] }, ...x })); return { none: String(s.none || ''), said: w.notices.length - n }; };
    CXS.lastTurnModel = async () => 'retired-model';
    try { return { codex: await ask({ backend: 'codex', spawnOriginHint: { untouched: [] } }), pool: await ask({ model: 'retired-model', restartOf: { run: 'gone', states: [], modelOf: { account: 'sub-a1', saved: '' } } }), lock: await ask({ model: 'retired-model', modelLock: true, lockModel: 'retired-model' }) }; } finally { CXS.lastTurnModel = own0; } };
  const n1 = await nobodys(), n2 = await nobodys({ create: M.load(WC_REL, anchored(read(WC_REL), "r.code === 'model-not-served' && pickedHere && ", "r.code === 'model-not-served' && ", 'every model gives way'), 'any-gives-way') });
  ok(Object.values(n1).every((x) => /does not serve/.test(x.none) && x.said === 0), 'a model nobody picked for this start (Codex\'s own record, a pool\'s choice) and a locked one: refused by name, as in the release, and no word about a pick', n1);
  ok(Object.values(n2).every((x) => !/does not serve/.test(x.none)) && n2.pool.said === 1, 'RED, a hub where every such model gives way: it starts on another model and calls it «the model picked for this conversation»', n2);
}

say('— ⑦ THE NAME\'S ROADS');
{
  const w = world(), c = await w.open(await w.pageCreate(w.form()), { before: async (x) => { await quiet(async () => OPS.renameSession({ activeSessions: w.active, setCustomName: () => false, writeSessionMeta: () => Promise.resolve(true), readSessionMeta: () => ({}), broadcastActiveSessions() { }, getSessionKey: () => null }, { webuiId: x.run.id, name: 'Renamed early' })); } });
  ok(w.nameOf(c.key) === 'Renamed early', 'a rename before the conversation has its id is the name that lands', w.nameOf(c.key));
  const named = async (name, o) => { const x = world(o), k = await x.open(await x.pageCreate(x.form(PICK, undefined, { name }))); return { runs: k.run.session.name, saved: x.nameOf(k.key) }; }, FOLDER = path.basename(CWD);
  const e1 = await named(''), e2 = await named('N\u202eice ' + 'x'.repeat(80)), e3 = await named('', { rule: ruleWith("name: !(left && left.includes('name'))", 'name: true', 'a blank name counts') });
  ok(e1.runs === FOLDER && e1.saved === null, 'the form\'s name left blank: the run is called by its folder, as before, and no name is saved with the conversation', e1);
  ok([...String(e2.saved)].length === 60 && e2.saved.startsWith('Nice x'), '…a very long one is saved as the rename verb would take it: 60 characters, the hidden ones dropped', e2);
  ok(e3.saved === FOLDER, 'RED, a hub that reads no blank name: the folder\'s name is saved as if the person had given it', e3);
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

say('— ⑧ A TERMINAL, CODEX, A FORK, A RECORD FROM BEFORE THE RULE');
{
  const term = async (o) => { const w = world(o), run = await w.H.create(await w.pageCreate(w.form(PICK, undefined, { tui: true }))); if (!run.session) return startOf(run); const cid = CID(); run.session.claudeSessionId = cid; run.session.backendSessionId = cid; w.notify(); await until(() => !!w.nameOf('claude:' + cid), 3000); return { mode: run.session.mode, saved: w.saved('claude:' + cid), name: w.nameOf('claude:' + cid) }; };
  const t = await term();
  ok(t.mode === 'terminal' && same(t.saved, {}) && t.name === NAME, 'a TERMINAL conversation saves its name alone (what is changed inside it is not heard)', t);
  const both2 = M.load(SP_REL, anchored(anchored(SPSRC, "  if (mode === 'chat') {", '  if (true) {', 'every mode owes'), "  if (s.mode === 'chat' && pays === 'all') {", '  if (true) {', 'every mode lands'), 'every-mode'), tr = await term({ rule: both2 });
  ok(tr.saved.model === PICK.model, 'RED, a rule that reads no mode: a terminal\'s start picks are saved', tr);
  { const w = world(), run = await w.H.create({ type: 'create', backend: 'codex', mode: 'chat', cwd: CWD, reqId: 'cx', model: 'gpt-x', effort: 'low', permissionMode: 'read-only', sessionName: NAME, accountId: 'subscription', spawnOriginHint: { model: 'chosen', effort: 'chosen', permission: 'chosen', untouched: [] } });
    ok(!!run.session && same(run.session._picks, { permission: 'read-only', name: NAME }), 'CODEX: the model and the effort are read back off its own record (a typed change included), so they are not saved here; the permission and the name are', run.session ? run.session._picks : startOf(run)); }
  const line = (read('src/server/boot-restore.js').match(/^    _picks: (.*?), \/\/ /m) || [])[1], hydrate = line ? new Function('meta', `return (${line});`) : () => 'no line';
  ok(same(hydrate({ picks: { model: 'opus' } }), { model: 'opus' }) && same(hydrate({ picks: { saved: true } }), { saved: true }) && same(hydrate({}), { saved: true }), 'a hub restart brings back what a record still owes, or that it landed; a record from before this rule owes nothing', line);
  const older = async (_picks) => { const w = world(), cid = CID(), key = 'claude:' + cid, s = w.live('old-1', 'claude', { claudeSessionId: cid, backendSessionId: cid, _nameExplicit: true, _picks, _modelOrigin: 'chosen', _spawnModel: INST.model, _effortOrigin: 'chosen', _effort: INST.effort, _permissionMode: 'plan' }); s.pty = { write() { } };
    w.notify(); const first = w.saved(key), name = w.nameOf(key); await w.send({ type: 'set-model', sessionId: 'old-1', model: 'haiku', reqId: 'p3' }); return { first, name, then: w.saved(key) }; };
  const o1 = await older(hydrate({})), r = await older({ model: INST.model, effort: INST.effort });
  ok(same(o1.first, {}) && o1.name === null && same(o1.then, { model: 'haiku' }), 'a conversation running at the update: nothing it was born with is saved (that form said «chosen» for a row nobody touched), only what is changed after it', o1);
  ok(r.first.model === INST.model, 'RED, such a record taken to owe what it was born with: the instance\'s default is saved as a pick', r.first);
  const fork = async (o) => { const w = world(o), SRC = CID(), OWN = CID(), s = w.live('fk-1', 'codex', { backendSessionId: SRC, _forkRequested: true, _forkSourceId: SRC, _picks: { permission: 'read-only', name: NAME } }), feed = w.drive(s, 'fk-1', require(path.join(REPO, CX_REL)));
    w.notify(); const src = w.saved('codex:' + SRC).permission ?? null; await feed({ type: 'wrapper_meta', payload: { threadId: OWN } }); return { src, flag: s._forkRequested, own: w.saved('codex:' + OWN).permission ?? null, name: w.nameOf('codex:' + OWN) }; };
  const k1 = await fork(), k2 = await fork({ ops: M.load(OPS_REL, anchored(read(OPS_REL), "s.claudeSessionId) || require('../claude-lock-capture.js').liveForkPending(s)) return null;", 's.claudeSessionId) || s._forkRequested) return null;', 'the raw flag'), 'raw-fork') });
  ok(same(k1, { src: null, flag: true, own: 'read-only', name: NAME }), 'a CODEX FORK: nothing lands on the conversation it was made from; its own picks land once its own id is known, though its fork flag stays set for life', k1);
  ok(k2.own === null, 'RED, a hub that asks the raw flag: a codex fork\'s picks never land', k2);
}

say('— ⑨ WHOSE CONVERSATION: what a start stated is for the one it begins, never for an older one that comes back in its window (row B-4480)');
{
  const SST = require(path.join(REPO, 'src/session-store.js')), asked = SST.transcriptBegunSince, at = Date.now;
  const ANY = () => ruleWith("|| word === 'own') return 'all';", "|| true) return 'all';", 'whosever it is'), few = async () => { for (let i = 0; i < 8; i++) await tick(0); };
  // a terminal of this computer: whether its conversation began there is a stand-in's answer here (the real reading of the transcript: test-older-conversation-start ⑫)
  const SAYS = { own: () => true, older: () => false, 'not now': () => null, never: (because) => { because('no-birth'); return null; } };
  const terminal = async (answers, o = {}, { ends = false, renames = null, restart = null } = {}) => { let n = 0; SST.transcriptBegunSince = async (_id, _cwd, _since, { because }) => SAYS[answers[Math.min(n++, answers.length - 1)]](because);
    try {
      const w = world(o), run = await w.H.create(await w.pageCreate(w.form(PICK, undefined, { tui: true }))); if (!run.session) return startOf(run);
      let s = run.session; const cid = CID(), key = 'claude:' + cid, names = []; s.claudeSessionId = s.backendSessionId = cid;
      for (let i = 0; i < answers.length; i++) { Date.now = () => at() + i * 5000; await quiet(async () => { w.notify(); await few(); }); names.push(w.nameOf(key));
        if (restart && i === 0) w.active.set(run.id, s = { ...s, _begunId: null, _begunNot: null, _picks: restart({ picks: JSON.parse(J(s._picks)) }) });   // (a new hub: the session anew, from its record)
        if (renames && i === 0) await quiet(async () => (o.ops || OPS).renameSession({ activeSessions: w.active, setCustomName: () => { throw Object.assign(new Error('held'), { code: 'store_unread' }); }, writeSessionMeta: () => Promise.resolve(true), readSessionMeta: () => ({}), broadcastActiveSessions() { }, getSessionKey: () => key }, { webuiId: run.id, name: renames })); }
      if (ends) await quiet(async () => { (o.ops || OPS).noteRun(w.active, run.id, s); w.active.delete(run.id); w.notify(); await few(); });
      w.active.delete(run.id);   // (its clock ends with it: no later leg hears it)
      return { names, owes: SP.owes(s), saved: w.saved(key), ...(ends ? { after: w.nameOf(key) } : {}) };
    } finally { SST.transcriptBegunSince = asked; Date.now = at; } };
  const T = { own: await terminal(['own']), older: await terminal(['older']), waits: await terminal(['not now']), thenOwn: await terminal(['not now', 'own']), thenOlder: await terminal(['not now', 'older']), never: await terminal(['never']) }, tRed = await terminal(['older'], { rule: ANY() });
  ok(same(T.own, { names: [NAME], owes: false, saved: {} }), 'a TERMINAL and the conversation its start began: the name given at the start is that conversation\'s', T.own);
  ok(same(T.older, { names: [null], owes: false, saved: {} }), '…an OLDER one, brought back in it before the hub had read its first id: nothing is written to it, not even the name, and nothing is owed any more', T.older);
  ok(same(T.waits, { names: [null], owes: true, saved: {} }) && same(T.thenOwn, { names: [null, NAME], owes: false, saved: {} }) && same(T.thenOlder, { names: [null, null], owes: false, saved: {} }), '…not known now: it waits, and is asked again; then as above', { waits: T.waits, own: T.thenOwn, older: T.thenOlder });
  ok(same(T.never, { names: [NAME], owes: false, saved: {} }), '…where nothing can ever tell: the name alone', T.never);
  ok(same(tRed.names, [NAME]), 'RED, a writer that does not ask whose it is: the older conversation takes the name', tRed);
  const chat = { mode: 'chat', _effort: PICK.effort, _picks: { ...PICK, name: NAME } }, lands = (word) => REAL_RULE.landingOf(chat, REAL_RULE.paysOf(chat, word));
  ok(same(lands('own'), { config: PICK, name: NAME, over: [], leaving: '' }) && same(lands('cannot'), { config: {}, name: NAME, over: [], leaving: '' }) && ['older', 'asking', 'none'].every((x) => lands(x) === null), 'THE RULE for a chat\'s four picks: all of them to its own; where nothing can tell the name, and no permission mode, no model, no effort; none to an older one, none while it is asked', { own: lands('own'), cannot: lands('cannot') });
  // a chat whose start holds a flag of the program's own that brings a conversation back
  const DEAF = () => M.load(WC_REL, anchored(read(WC_REL), " broughtBack: !data.fork && typeof adapter?.bringsBack === 'function' && adapter.bringsBack(extraArgs),", '', 'the flags are not read for the picks'), 'picks-deaf');
  const started = async (extraArgs, o = {}, press = null) => { const w = world(o), c = await w.open(await w.pageCreate(w.form(PICK, undefined, { extraArgs })), { before: press ? async ({ run }) => { await quiet(async () => { w.ops.handPick(run.session, press); }); } : null }); if (c.none) return c;
    await quiet(async () => w.notify()); return { flag: c.run.sp.args.includes('--resume'), saved: w.saved(c.key), name: w.nameOf(c.key), owes: SP.owes(c.run.session), back: press ? null : await w.resumed(c) }; };
  const BACK = '--resume ' + CID(), y = await started(BACK), y0 = await started(''), yRed = await started(BACK, { create: DEAF(), rule: ANY() });
  ok(y.flag === true && same(y.saved, {}) && y.name === null && y.owes === false && [y.back.page, y.back.hub].every((x) => x.model !== PICK.model && x.effort !== PICK.effort && x.permission !== PICK.permission && x.name !== NAME), 'a CHAT started with a typed flag that brings an older conversation back: the hub saves none of the new window\'s picks with that one, and it comes back later, by both roads, on none of them', y);
  ok(y0.flag === false && same(y0.saved, PICK) && y0.name === NAME && both(y0.back, back()), '…the same start without the flag: the conversation it begins has them all, and a resume runs what was picked', y0);
  ok(yRed.flag === true && same(yRed.saved, PICK) && yRed.back.page.permission === PICK.permission, 'RED, neither the create nor the writer asks: the older conversation comes back in the permission mode picked for the new window', yRed);
  const h = await started(BACK, {}, { permission: 'acceptEdits' }), hRed = await started(BACK, { create: DEAF() }, { permission: 'acceptEdits' });
  ok(same(h.saved, { permission: 'acceptEdits' }) && h.name === null, '…what a person presses in that window before it shows its id is meant for the conversation they brought back: that one press is saved, and nothing of the start', h);
  ok(same(hRed.saved, {}), 'RED, the create does not read the flag: the press goes with the start\'s picks', hRed);
  // a conversation opened by a resume, whose hand change the store could not take: still owed, and saved
  const pressed = async (o = {}) => { let bad = true; const w = world(o), real = w.save, cid = CID(); w.save = (rows) => (bad ? null : real(rows)); const s = w.live('back-1', 'claude', { claudeSessionId: cid, backendSessionId: cid, _begunNot: { id: cid, is: 'older', why: 'resumed', groups: [] } });
    await quiet(async () => { w.ops.handPick(s, { model: 'haiku' }); w.notify(); }); bad = false; await quiet(async () => w.notify()); return w.saved('claude:' + cid).model || null; };
  const p1 = await pressed(), p2 = await pressed({ rule: ruleWith('if (Array.isArray(p.over) || !Object', 'if (!Object', 'a press is a start\'s pick') });
  ok(p1 === 'haiku' && p2 === null, 'a model pressed in a RESUMED conversation while the store takes nothing is saved once it does, though its start began none of it (RED: taken for a start\'s pick, it is lost)', { p1, p2 });
  // a name typed by hand for what a terminal shows, while that is still being asked and the list of names takes nothing
  const HAND = 'Named by hand', m1 = await terminal(['not now', 'older'], {}, { renames: HAND }), m2 = await terminal(['not now', 'older'], { ops: M.load(OPS_REL, anchored(read(OPS_REL), " || PICKS.asksWhose(session) && session.mode !== 'chat') session._picks", ') session._picks', 'a rename goes with the start'), 'rename-with-start') }, { renames: HAND });
  ok(same(m1.names, [null, HAND]) && same(m2.names, [null, null]), 'a terminal renamed by hand while it is being asked and the list takes nothing: that name is for the conversation it shows, and lands though that is an older one (RED: it goes with the start\'s, and is lost)', { m1, m2 });
  // a run that ended while it still owed: asked no more
  const e1 = await terminal(['not now'], {}, { ends: true }), e2 = await terminal(['not now'], { ops: M.load(OPS_REL, anchored(read(OPS_REL), "whose = word === 'asking' ? 'cannot' : word;", 'whose = word;', 'an ended run is asked for ever'), 'ended-asked') }, { ends: true });
  ok(e1.names[0] === null && e1.after === NAME && same(e1.saved, {}) && e2.after === null, 'a terminal that ends while it is being asked: nobody asks after an end, so as where nothing can tell, the name alone (RED: it is owed for ever)', { e1, e2 });
  const idAt = (ms, n) => { const x = Math.floor(ms).toString(16).padStart(12, '0'); return `${x.slice(0, 8)}-${x.slice(8)}-7000-8000-${String(n).padStart(12, '0')}`; };
  const over = async (ms) => { const w = world(), id = idAt(ms, 1), s = w.live('cx-end', 'codex', { mode: 'terminal', backendSessionId: id, createdAt: at() - 60000, _picks: { name: NAME } }); await quiet(async () => { OPS.noteRun(w.active, 'cx-end', s); w.active.delete('cx-end'); w.notify(); await few(); }); return w.nameOf('codex:' + id); };
  const q = [await over(at() - 86400000), await over(at() - 30000)];
  ok(q[0] === null && q[1] === NAME, '…and a Codex terminal that ends before its pick landed, its id saying when its thread began: an older one takes nothing, its own the name', q);
  // S1 (主开发 r16791): A PICK THAT IS LET GO IS SAID, one journal line a window, the kinds alone
  const hears = async (fn) => { const said = [], own = Object.getOwnPropertyDescriptor(console, 'warn'); Object.defineProperty(console, 'warn', { configurable: true, get: () => (...a) => { said.push(a.join(' ').replace(/sess-\d+-\d+/, 'w')); }, set() { } });   // (quiet() sets its own: this one stands)
    try { await fn(); } finally { Object.defineProperty(console, 'warn', own); } return said.filter((l) => /^\[(picks|conversations)\]/.test(l)); };
  const shown = (o, s, end = false) => hears(async () => { const w = world(o), cid = CID(), x = w.live('w', 'claude', { claudeSessionId: cid, backendSessionId: cid, createdAt: at(), _effort: PICK.effort, _picks: { ...PICK, name: NAME }, ...s(cid) }); if (end) { (o.ops || OPS).noteRun(w.active, 'w', x); w.active.delete('w'); } w.notify(); await few(); w.notify(); });
  const GO = (code, kinds) => [`[picks] w: what was stated for this window is not saved with the conversation it shows (${code}): ${kinds}`], KINDS = 'model, effort, permission', never = (cid) => ({ _begunNot: { id: cid, is: 'cannot', why: 'no-birth', groups: [] } });
  const four = async (o) => ({ older: await hears(() => terminal(['older'], o)), back: await hears(() => started(BACK, o)), cannot: await shown(o, never), ended: await shown(o, () => ({ mode: 'terminal' }), true), own: await hears(() => terminal(['own'], o)) });
  const S = await four({}), sRed = await four({ ops: M.load(OPS_REL, anchored(read(OPS_REL), 'if (kinds.length) console.warn(PICKS.droppedLine(id, code, kinds));', '', 'a pick let go is not said'), 'drop-mute'), create: M.load(WC_REL, anchored(read(WC_REL), "if (held.letGo) console.warn(STATED.droppedLine(id, 'brought-back', held.letGo));", '', 'the create says nothing'), 'drop-mute-create') });
  ok(same(S, { older: GO('older', 'name'), back: GO('brought-back', KINDS + ', name'), cannot: GO('cannot-tell', KINDS), ended: GO('ended', KINDS), own: [] }), 'a pick let go is said once a window, by its code and its kinds, never a value: an older conversation, a typed flag that brings one back, where nothing can tell, a run that ended while it was asked (the last two on states made by hand: today a chat\'s start is answered at once and a terminal owes its name alone); nothing where all of them land', S);
  ok(Object.values(sRed).every((l) => l.length === 0), 'RED, neither the writer nor the create says it: the picks are gone without a word', sRed);
  const NOW = '[conversations] w: whether its conversation began in it is not known now; ', n1 = await hears(() => terminal(['not now'])), n2 = await hears(() => terminal(['not now'], { ops: M.load(OPS_REL, anchored(anchored(read(OPS_REL), 's._startedByKey !== false && ', '', 'a key, whoever opened it'), "[waits && 'the Task Groups it was started in,", "['the Task Groups it was started in,", '…and groups where there are none'), 'key-always') }));
  ok(same(n1, [NOW + 'what was stated for this window (name) is not saved until it is']) && /Task Groups .* a key that opened it/.test(n2[0]), 'a window a person opened, in no group, that waits for its name alone: the journal says that and speaks of no group and no key (RED: it speaks of both)', { n1, n2 });
  const n3 = await hears(async () => { SST.transcriptBegunSince = async () => null; try { const w = world(), cid = CID(); w.live('w', 'claude', { mode: 'terminal', claudeSessionId: cid, backendSessionId: cid, createdAt: at(), _startedByKey: null, _picks: { name: NAME }, _birthBind: { groupId: 'g', groupIds: ['g'] } }); w.notify(); await few(); w.active.delete('w'); } finally { SST.transcriptBegunSince = asked; } });
  ok(same(n3, [NOW + 'the Task Groups it was started in, or put in before it showed its id, count it meanwhile, and what was stated for this window (name) is not saved until it is, and a key that opened it, if one did, does not reach it until it is']), '…one that waits for all three, whether a key opened it not known: each is said, and none as more than is known', n3);
  // a start that is refused opened no window: nothing is said of its picks
  const NOREC = { harnessDeclares: () => false, harnessSetting: () => '', writeSessionMeta: Object.assign(() => Promise.resolve(true), { first: Object.assign(async () => ({ ok: false, code: 'EIO' }), { boundMs: 9000 }), dropFirst() { } }) }, EARLY = () => M.load(WC_REL, anchored(read(WC_REL), 'dropped: (kinds) => { held.letGo = kinds; },', "dropped: (kinds) => console.warn(STATED.droppedLine(id, 'brought-back', kinds)),", 'said before the window stands'), 'drop-early');
  let z = null; const z1 = await hears(async () => { z = await started(BACK, { held: NOREC }); }), z2 = await hears(() => started(BACK, { held: NOREC, create: EARLY() }));
  ok(!!(z && z.none) && same(z1, []) && same(z2, GO('brought-back', KINDS + ', name')), 'a start with such a flag that is refused (its record is not saved): no window opened, and nothing is said of its picks (RED, said while it is still being built: a line about a window that never was)', { z: z && z.none, z1, z2 });
  // S3: three scenes of the wait
  const hyd = (f) => new Function('meta', `return (${f((read('src/server/boot-restore.js').match(/^    _picks: (.*?), \/\/ /m) || [])[1])});`), RESTARTS = hyd((l) => l), LOSES = hyd(() => '{ saved: true }');
  const r1 = await terminal(['not now', 'own'], {}, { restart: RESTARTS }), r2 = await terminal(['not now', 'older'], {}, { restart: RESTARTS }), r3 = await terminal(['not now', 'own'], {}, { restart: LOSES });
  ok(same(r1.names, [null, NAME]) && r1.owes === false && same(r2.names, [null, null]) && r2.owes === false && same(r3.names, [null, null]), 'the hub restarts while a terminal\'s name waits: its record still owes it, the new hub asks again, and it lands with its own or goes with an older one (RED, a record that forgets it: the name is lost)', { r1, r2, r3 });
  const moved = async (next, o = {}) => { let give = null; const A = CID(), B = CID(), w = world(o), s = w.live('mv', 'claude', { mode: 'terminal', claudeSessionId: A, backendSessionId: A, createdAt: at(), _picks: { name: NAME } });
    SST.transcriptBegunSince = (id) => (id === A ? new Promise((r) => { give = r; }) : Promise.resolve(next));
    try { await quiet(async () => { w.notify(); await few(); s.claudeSessionId = s.backendSessionId = B; give(true); await few(); w.notify(); await few(); }); return { first: w.nameOf('claude:' + A), next: w.nameOf('claude:' + B) }; } finally { SST.transcriptBegunSince = asked; } };
  const v1 = await moved(false), v2 = await moved(true), v3 = await moved(false, { ops: M.load(OPS_REL, anchored(anchored(read(OPS_REL), '      if (addressableId(s) !== cid) { ask.again = 1; return null; }', '', 'the answer is taken for whatever is shown'), '        s._begunId = cid;', '        s._begunId = addressableId(s);', '…and kept under it'), 'answer-of-another') });
  ok(same(v1, { first: null, next: null }) && same(v2, { first: null, next: NAME }) && same(v3, { first: null, next: NAME }), 'the window shows another conversation between the ask and its answer: that answer is of the first one alone, the one shown now is asked about itself, and the name goes by that (RED, the answer taken for the one shown: an older one takes the name)', { v1, v2, v3 });
  const closes = async (o = {}, noted = false) => { let asks = 0; const T = globalThis.setTimeout, waiting = [], w = world(o), cid = CID(), s = w.live('cl', 'claude', { mode: 'terminal', claudeSessionId: cid, backendSessionId: cid, createdAt: at(), _picks: { name: NAME } });
    SST.transcriptBegunSince = async () => { asks++; return null; }; globalThis.setTimeout = (f, ms, ...a) => { if (!(ms >= 1000)) return T(f, ms, ...a); waiting.push(f); return { unref() { } }; };
    try { await quiet(async () => { w.notify(); await few(); if (noted) (o.ops || OPS).noteRun(w.active, 'cl', s); w.active.delete('cl'); w.notify(); await few(); for (let i = 0; i < 3 && waiting.length; i++) { waiting.shift()(); await few(); } }); return `${asks} ${waiting.length} ${w.nameOf('claude:' + cid)}`; } finally { SST.transcriptBegunSince = asked; globalThis.setTimeout = T; } };
  const k1 = await closes(), k2 = await closes({}, true), k3 = await closes({ ops: M.load(OPS_REL, anchored(read(OPS_REL), 'if (live && live.get(id) !== s) endedAsking(id, s); else if (live && addressableId(s)', 'if (live && addressableId(s)', 'the clock asks for a closed window'), 'clock-after-close') });
  ok(k1 === '1 0 null' && k2 === `1 0 ${NAME}` && k3 === '2 0 null', 'a window closed while a name alone keeps its clock: that clock ends with it, nobody is asked again, and a run whose end is noted has its name as where nothing can tell (RED, a clock that does not look: one ask for a window that is gone)', { k1, k2, k3 });
}

say('— ⑩ THE CENSUS: who may change a saved pick');
{
  const files = ['src', 'src/server', 'src/server/stdout', 'src/routes', 'src/agent-routes', 'src/adapters', 'src/harnesses'].flatMap((d) => fs.readdirSync(path.join(REPO, d)).filter((f) => f.endsWith('.js')).map((f) => d + '/' + f));
  const calls = (t) => (t.match(/\.handPick\(/g) || []).length, count = (texts) => Object.fromEntries(Object.entries(texts).map(([f, t]) => [f, calls(t)]).filter(([, n]) => n > 0));
  const texts = Object.fromEntries(files.map((f) => [f, read(f)])), want = { 'src/ws-handler.js': 2, 'src/server/stdout/acp-events.js': 1, 'src/server/stdout/claude-stream-json.js': 3, 'src/server/stdout/codex-events.js': 1 };
  const got = count(texts), sorted = (o) => J(Object.entries(o).sort());
  ok(sorted(got) === sorted(want), 'every door that changes a saved pick is a hand\'s: the model and effort presses, a confirmed permission (three harnesses), an approved plan, a typed `/model`', got);
  ok(sorted(count({ ...texts, 'src/server/usage-pool-engine.js': texts['src/server/usage-pool-engine.js'] + '\nX.handPick(s, { model });' })) !== sorted(want), 'CONTROL, the count: one more call of it anywhere is a new row here');
  const writers = files.filter((f) => /\bsavePicks\(/.test(read(f)) && f !== PREL);
  ok(same(writers, ['src/server/mounts-plugins-wiring.js']), 'ONE road to the store: conversation-ops, through the one seam', writers);
}
report();
