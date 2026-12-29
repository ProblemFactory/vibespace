// stated-picks-world.mjs — THE ONE WORLD of test-stated-picks's two suites (the ten-second rule of a fast row, 主开发 r14146 / r16791 S4 /
// r16813; lane lg-providers, 2026-12-23): test-stated-picks (①–⑧, ⑩) and test-stated-picks-whose (⑨) import it (test-saved-follows too, row B-ea64; test-cleared-picks, row B-560b; test-cleared-chat-picks, row B-8656). Every line below is
// test-stated-picks's own setup, moved word for word: the real page's create and resume, the real create, ws handler, parser,
// conversation-ops and hub reopen, the real persistence router over a scratch folder, and the instance's defaults, none of them a pick.
// The rig under it is scripts/live-run-world.mjs. Each suite builds its own scratch folders and copies at its load, in its own process.
// NOT a test-*.mjs on purpose: the tier census would demand a tier.
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { REPO, J, tick, loadLifecycle } from './layout-dup-world.mjs';
import { runWorld, quiet, until } from './live-run-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
export const require = createRequire(import.meta.url);
export const say = console.log.bind(console), cry = console.error.bind(console);
export const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
process.env.HOME = scratchHome('spicks-home');
delete process.env.CODEX_HOME; delete process.env.CLAUDE_CONFIG_DIR;
export const M = mutantCopies(path.basename(process.argv[1] || 'stated-picks', '.mjs').replace(/^test-/, ''), REPO);
export const W = runWorld('spicks');
export const { CWD, creator, wsDoor, flag, startOf, page } = W;
export const SP_REL = 'src/stated-picks.js', SP = require(path.join(REPO, SP_REL)), SPSRC = read(SP_REL);
export const OPS_REL = 'src/server/conversation-ops.js', OPS = require(path.join(REPO, OPS_REL));
export const CL_REL = 'src/server/stdout/claude-stream-json.js', CX_REL = 'src/server/stdout/codex-events.js', AC_REL = 'src/server/stdout/acp-events.js', WC_REL = 'src/ws-create.js', WH_REL = 'src/ws-handler.js', IR_REL = 'src/server/inbox-reopen.js';
/** THE MODE THAT IS SAVED, by the product's own rule (row B-4e07); a changed copy of that rule (its file), and of what reads it: the store, the rule of what is owed. `OVER_MODE` = the red of all of them: a plan is written over the mode, as it was before that rule */
export const SM_REL = 'src/saved-mode.js', SM = require(path.join(REPO, SM_REL)), tagged = (why) => why.replace(/[^a-z]+/gi, '-').slice(0, 24), byMode = (rel, asked, from, to, why) => M.load(rel, anchored(read(rel), `require('${asked}')`, `require(${J(M.write(SM_REL, anchored(read(SM_REL), from, to, why), tagged(why)))})`, why), tagged(why));
export const OVER_MODE = ["next.plan = over.length && !word(next.permission) ? { ...is, over: Math.max(...over) } : is;\n    return { row: next, at };", "return { row: named(next, PLAN, act.hand ? PLAN : ''), at: act.at };", 'a plan is written over the mode'];
export const SPEC = require(path.join(REPO, 'src/conversation-spec.js')), BR = require(path.join(REPO, 'src/server/boot-restore.js'));
export const FORM = await import(path.join(REPO, 'src/lib/new-session-model.js'));
// the page's module with ITS OWN four rules (the rig stands every other import in): what a resume asks for is resumeSpawnPick's and namedModel's answer, the mode it starts in savedMode's, and who pays for it resumeAccountOf's
export const PAGESRC = ['../resume-continuity.js', '../model-providers.js', './stopped-why.js', '../saved-mode.js'].reduce((t, f) => anchored(t, `from '${f}'`, `from "${f}"`, 'the page keeps its own rule'), read('src/lib/session-lifecycle.js'));
export const install = await loadLifecycle(PAGESRC);
export const INST = { model: 'sonnet', effort: 'max', permission: 'bypassPermissions' };   // the instance's own defaults: none of them a pick below
export const PICK = { model: 'opus', effort: 'low', permission: 'plan' }, NAME = 'Given name';
export const same = (a, b) => J(a) === J(b);
let seq = 0;
export const CID = () => `ab5eed00-0000-4000-8000-${String(++seq).padStart(12, '0')}`;

/** the program's reader, which asks the operations of the world it is in (a changed copy of them) */
let hearing = null; export const hearsOps = () => (hearing ||= M.load(CL_REL, read(CL_REL).split("require('../conversation-ops.js')").join("(globalThis.vsOpsAsked || require('../conversation-ops.js'))"), 'its-reader-asks-the-copy'));
/** the real persistence router over a folder of its own; its writer lands each write at its call */
export const PREL = 'src/routes/persistence.js', storeByMode = (from, to, why) => byMode(PREL, '../saved-mode.js', from, to, why);
export const landing = () => { const put = (f, o) => { const b = o.produce(), parts = Array.isArray(b) ? b : [b]; fs.writeFileSync(f + '.t', parts.map((x) => (Buffer.isBuffer(x) ? x : Buffer.from(String(x)))).reduce((a, x) => Buffer.concat([a, x]), Buffer.alloc(0))); fs.renameSync(f + '.t', f); if (o.onWritten) o.onWritten(true, null); };
  return { dirty: put, durable(f, o) { if (o && typeof o.produce === 'function') put(f, o); if (o && typeof o.answer === 'function') o.answer(true); return Promise.resolve(true); }, flush: () => Promise.resolve(true), flushSync() { }, stop() { } }; };
export const LIFT = (read('src/server/mounts-plugins-wiring.js').match(/^if \(typeof persistenceRouter\.onUserStateLift === 'function'\).*$/m) || [''])[0];   // the hub's own line, run as written: what is settled as the held list lifts
/** `active` = the hub's one map of live windows, `changed` = a changed copy of the router, made for this one store; `more` = what one suite alone hands it (row B-f2a0: the list of the changed ids, a page that listens) */
export function store(dir = scratchDir('spicks-state'), active = new Map(), changed = null, more = {}) {
  delete require.cache[require.resolve(path.join(REPO, PREL))];
  const P = changed || require(path.join(REPO, PREL));
  P.setup({ writer: landing(), dataDir: dir, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: active, auth: null, getHosts: () => [], getMounts: () => [], getTasks: () => null, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { }, ...more });
  return P.router;
}
/** ONE HUB: the create, the ws door, the parser and the store over one map. `w.extraArgs` = the instance's «Default extra args», as the page and the hub's own reopen send them (none unless a suite sets it). `over` = a changed copy of one of them, `accounts` a stand-in's, `held` = the settings' readers while they cannot be read, `persistence` a copy of the store's router, `late` = is this record from before the hub was there, `disk` = a store that was made already, over the map it was made with ({ R, active }) */
export function world({ create, handler, parser, ops = OPS, reopen, rule = null, accounts = null, save = null, page: pageOf = install, dir, lift = true, held = null, persistence = null, late = null, disk = null } = {}) {
  const active = disk ? disk.active : new Map(), R = disk ? disk.R : store(dir, active, persistence), notices = [], kept = [];
  const settings = { harnessDeclares: (b, k) => ['defaultModel', 'defaultEffort'].includes(k), harnessSetting: (b, k) => ({ defaultModel: INST.model, defaultEffort: INST.effort })[k] };
  const H = creator(active, create, { ...(held || settings), serverNotice: (...a) => { notices.push(a); return 1; }, ...(accounts ? { accounts } : {}) });
  const door = wsDoor(active, handler);
  const w = { active, R, H, door, notices, kept, told: [], save: save || ((rows) => R.savePicks(rows)) };
  const deps = { activeSessions: active, getSessionKey: (s) => { const id = s.backendSessionId || s.claudeSessionId; return id ? `${s.backend || 'claude'}:${id}` : null; }, savePicks: (rows) => w.save(rows), picksLanded: () => (w.landed ? w.landed() : R.picksLanded()), keepPicks: (s, p) => { kept.push(JSON.parse(J(p))); }, tasks: null, listChanged: () => w.notify(), keepBegun() { } };   // (an answer that lands is heard at the list's one notify, as in the hub: row B-16eb)
  OPS.provide(deps);
  const mine = w.ops = ops === OPS ? OPS : ops.opsOver(() => deps); globalThis.vsOpsAsked = ops === OPS ? null : mine;   // (a changed copy, which a reader that asks it does: `hearsOps`)
  w.provide = (part) => { Object.assign(deps, part); OPS.provide(deps); };   // …a road one suite alone needs (test-saved-follows)
  w.notify = () => { mine.settleBirthGroups(); };   // what server.js's session list asks at each notify
  if (lift) new Function('persistenceRouter', 'require', LIFT)(R, () => ({ settlePicks: () => mine.settlePicks() }));
  w.state = () => R.readUserStatePending();
  w.saved = (key) => ({ ...((w.state().sessionConfigs || {})[key] || {}) });
  w.says = (key) => SM.asValue(w.saved(key));   // …as a settings file has it: the mode it starts in as one value, a plan that stands beside the saved one first
  w.nameOf = (key) => (w.state().customNames || {})[key] || null;
  const stub = () => { };
  const CL = (parser || require(path.join(REPO, CL_REL))).create({ activeSessions: active, CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result', 'control_response']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: '/nonexistent', checkClaudeGoalStatus: stub,
    noteModelSeen: stub, sbSeenFirst: () => true, hosts: null, usageHistory: null, engine: new Proxy({ _vsuPending: new Map(), modelsMatch: () => false, resolveUsageKey: () => '__g__', usageEstimator: { noteLive: stub }, ...(late ? { recordIsLate: late } : {}) }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? stub : undefined) }) });
  /** what a reader writes into the record of a run, field by field, as its file has it */
  const records = (s, wrote) => (_n, rec) => { const keeps = s._rec ||= {}; for (const [k, v] of Object.entries(rec || {})) if (v === undefined) delete keeps[k]; else keeps[k] = JSON.parse(J(v)); return wrote(); };
  /** the CLI's side of a run: its records go through the real parser; what the hub writes to it is kept */
  w.cli = (run) => {
    const wrote = [], pty = { data: null, onData(cb) { pty.data = cb; }, onExit: stub, write: (t) => { wrote.push(String(t)); }, kill: stub, resize: stub, pid: noProcessPid(8) };
    run.session._normalizer ||= { processLive: stub, listeners: [] }; run.session.buffer = run.session.buffer || '';
    CL.attach(run.session, run.id, pty, { feedLive: stub, broadcastActiveSessions: () => w.notify(), readSessionMeta: () => ({}), writeSessionMeta: records(run.session, () => w.disk || Promise.resolve(!w.badDisk)), updateSessionTodos: stub, applyTaskToolUpdate: stub, emitTaskListTodos: stub, broadcastToSession: (s, sid, m) => { w.told.push(m); } });
    run.session.pty = pty;
    return { wrote, feed: (...recs) => quiet(async () => { for (const r of recs) pty.data(J(r) + '\n'); await tick(0); }) };
  };
  w.init = (cid, o = {}) => ({ type: 'system', subtype: 'init', session_id: cid, uuid: CID(), cwd: CWD, model: 'claude-opus-5-5', permissionMode: o.permissionMode || 'plan', tools: [], ...o });
  w.status = (cid, mode) => ({ type: 'system', subtype: 'status', status: null, permissionMode: mode, session_id: cid, uuid: CID() });   // the CLI's bare word of its mode, no message with it
  w.echo = (cid, words) => ({ type: 'user', session_id: cid, uuid: CID(), message: { role: 'user', content: `<local-command-stdout>Set model to ${words}</local-command-stdout>` } });
  w.end = (cid) => ({ type: 'result', subtype: 'success', session_id: cid, uuid: CID(), is_error: false, num_turns: 0, result: '' });
  /** codex's and an ACP agent's side of a run: their own readers of the wrapper's records */
  w.drive = (s, id, PROTO) => { let data = null; const pty = { onData(cb) { data = cb; }, onExit: stub, write: stub, kill: stub, resize: stub, pid: noProcessPid(8) };
    PROTO.create({ engine: {}, noteHarnessModels: stub, deliverRef: null, permissionRulesRef: null }).attach(s, id, pty, { feedLive: stub, broadcastToSession: stub, broadcastActiveSessions: () => w.notify(), readSessionMeta: () => ({}), writeSessionMeta: records(s, () => Promise.resolve(true)), updateSessionTodos: stub });
    s.pty = pty; return (...recs) => quiet(async () => { for (const r of recs) data(J(r) + '\n'); await tick(0); w.notify(); }); };
  /** a run of another harness, as the hub holds one: its record says nothing is owed */
  w.live = (id, backend, o = {}) => { const s = { mode: 'chat', backend, backendSessionId: null, claudeSessionId: null, name: 'Session 4', buffer: '', clients: new Map(), forkedFrom: [], _picks: { saved: true }, ...o }; active.set(id, s); return s; };
  /** the page's own form and create; `rows` = what the form showed, `touched` = the rows the person changed */
  w.form = (rows = PICK, touched = ['model', 'effort', 'permission', 'account'], o = {}) => ({ ...FORM.createPlan({ backend: 'claude', cwd: CWD, name: NAME, accountId: '', ...rows, ...o,
    untouched: FORM.untouchedRows(Object.fromEntries(['model', 'effort', 'permission', 'account'].map((k) => { const value = k === 'account' ? o.accountId || '' : rows[k]; return [k, { value, stated: touched.includes(k) ? value : undefined }]; }))) }).payload });
  /** (`words`: what this page says of its own about the mode, as src/lib/sidebar-state.js does: `heard`, it has no word of its own on the way; `ended`, since when the plan had stood that somebody has just ended there; `own`: the number of its last save about that conversation that is on its way, '' = none, left out: a page from before row B-d14f) */
  w.words = null; w.page = () => { const P = page(pageOf, door, [], { app: { _getBackendSessionDefaults: () => ({ ...INST, ...(w.extraArgs ? { extraArgs: w.extraArgs } : {}) }) }, sidebar: { getSessionConfig: (s) => w.saved(`${s.backend || 'claude'}:${s.backendSessionId || s.sessionId}`), getCustomName: () => null, ...(w.words ? { modeHeard: () => w.words.heard === true, planEnded: () => w.words.ended || 0, savesOnTheirWay: () => w.words.own } : {}) } }); OPS.provide(deps); return P; };   // (a page stand-in brings a hub of its own, which hands the ops ITS list: this world's again)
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
  w.resumed = async (c, { row = 'its first message', keptMeta = null, payer = false } = {}) => {
    active.delete(c.run.id);
    const facts = (x) => { const s = startOf(x); return s.none ? s : { model: flag(x, '--model'), effort: s.effort, permission: s.permission, name: s.name, given: s.given, ...(payer ? { account: s.account } : {}) }; };
    const real = BR.keptRecordOf; BR.keptRecordOf = async (k) => (k === c.key && keptMeta ? { meta: keptMeta } : null);
    try {
      const P = w.page(), shown = w.nameOf(c.key) || row; await quiet(() => P.app.resumeSession(c.cid, CWD, shown, { mode: 'chat', backend: 'claude', backendSessionId: c.cid }));
      await until(() => P.creates.length > 0, 2000);
      const a = P.creates[0] ? await H.create(P.creates[0]) : null; const viaPage = facts(a); if (a && a.id) active.delete(a.id);
      let sp = null;
      const road = REOPEN.create({ activeSessions: active, discover: async () => ({ cwd: CWD, name: row }), readUserState: () => w.state(), defaultsFor: () => ({ permission: INST.permission, extraArgs: w.extraArgs || '' }), log() { }, keptOf: (k) => BR.keptRecordOf(k),
        getOpenConversation: () => async (spec, by, o) => { sp = await H.handle(o.ws, spec, o.attachedSessions); } });
      const done = await quiet(() => road.reopen({ sessionKey: c.key, cwd: CWD })); const s = done && done.sessionId ? active.get(done.sessionId) : null;
      w.sps = { page: a && a.sp, hub: sp };   // what each of the two was started with, whole (test-hand-mode)
      const viaHub = facts({ session: s, sp, errs: [String((done && done.why) || 'no answer')] }); if (done && done.sessionId) active.delete(done.sessionId);
      return { page: viaPage, hub: viaHub };
    } finally { BR.keptRecordOf = real; }
  };
  if (rule) Object.assign(SP, rule); else Object.assign(SP, REAL_RULE);
  return w;
}
export const REAL_RULE = { ...SP };
export const ruleWith = (from, to, why) => M.load(SP_REL, anchored(SPSRC, from, to, why), why.replace(/[^a-z]+/gi, '-').slice(0, 24));
export const back = (o = {}) => ({ ...PICK, name: NAME, given: true, ...o });
export const both = (r, want) => same(r.page, want) && same(r.hub, want);
export const RELEASE = ruleWith('const owes = (s) => !!(s && ', 'const owes = (s) => !!(false && s && ', 'the release nothing lands');

