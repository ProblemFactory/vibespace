// ONE HUB OVER THE COMPUTER MADE OF WORDS (./standing-world.mjs), for the two suites of what a terminal's program goes on with (row B-0848): scripts/test-window-goes-on.mjs and scripts/test-window-goes-on-left-out.mjs.
// The real Task Group store with its real routes, the real conversation ops and the real routes of an agent's hook; no program is started and no file of anybody is read.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { clock, machine, cid, headersOf, HOME } from './standing-world.mjs';

const require = createRequire(import.meta.url), J = JSON.stringify;
const W = require('../../src/window-standing.js'), SW = require('../../src/server/window-standing.js'), TGW = require('../../src/server/task-groups-wiring.js'), STATED = require('../../src/stated-picks.js'), MEMBER = require('../../src/task-membership.js');
const { TaskGroupManager } = require('../../src/task-groups.js'), { setupAgentRoutes } = require('../../src/agent-routes.js');
export const quiet = (() => { const one = () => { }; return { log: one, warn: one, error: one }; })();
export const quietly = async (fn) => { const { log, warn } = console; console.log = console.warn = () => { }; try { return await fn(); } finally { console.log = log; console.warn = warn; } };
export const idOf = (s) => s.claudeSessionId || s.backendSessionId || null, keyOf = (s, id) => (idOf(s) ? `${s.backend || 'claude'}:${idOf(s)}` : `webui:${id}`);
export const GROUPS = ['Harbour', 'Lighthouse', 'Quay'], objective = (g) => `the standing words of ${g}`;

/** what the standing asks of a store of the grants, as the hub's own wiring hands it over, on a disk that takes no time: these suites run by a clock of their own, so what was asked for has landed (or was refused) as it
 *  is answered. A write that is on its way for longer: test-window-goes-on-left-out, «the disk takes its time»; the landing that asks the window again, over the store's real thread: test-window-goes-on ⑪; the store's own answers: scripts/test-grants-landing.mjs ③ ⑦ */
export const outsOf = (grants, nameOf) => { const a = SW.alongIn(grants, nameOf), lands = (ask) => (...x) => { ask(...x); try { grants().landNow?.(); } catch { } return ask(...x); }; return { along: lands(a), stillOwed: lands(a.still), owedYet: lands(a.all), leaves: a.leaves, fullRow: a.row, owes: a.owes }; };
/** whose groups' standing words a text tells */
export const told = (text) => GROUPS.filter((g) => String(text).includes(objective(g)));
export const NOT_CARRIED = 'That one was put in the Task Group "Quay"; this one is not in it. The user can add it there.', STATED_THERE = { name: 'The pier' };

/** whose record a window's facts go to: its own world's. What a group's store says once it is on the disk can come as the next world stands already, and each world has a window of the same name */
const RECORDS = new WeakMap();
/** the hub starts anew: the window from its record alone (boot-restore's own two rules), and one that asks which has heard no call yet */
export const hubAgain = (w, id) => { const s = w.active.get(id), m = JSON.parse(J(w.records.get(s.sockName))), t = { ...s, _nobody: null, _birthBind: null, _nextWaits: false, claudeSessionId: m.claudeSessionId || null, backendSessionId: m.backendSessionId || null, _begunId: m.begunId || null, _letGoThreads: m.letGoThreads || null, _letGoAt: m.letGoAt || null, _frontThere: m.frontThere === true, name: m.name || s.name, _picks: m.picks || { saved: true }, _groupSeenAt: null, _groupSnap: null, _ctxSig: null, ...('savedAtStart' in m ? { _savedAtStart: m.savedAtStart } : {}) };
  Object.assign(t, MEMBER.startBack(t, m), W.standingBack(t, m), { _startGave: STATED.startGaveOf(m.startGave) }); RECORDS.set(t, RECORDS.get(s)); w.active.set(id, t); w.hubOn(); return t; };

/** what is made in here takes its timers from the made-up clock (a paired machine's ladder takes its own as it is made) */
const onClock = (clk, fn) => { const { setTimeout: st, clearTimeout: ct } = globalThis; globalThis.setTimeout = (f, ms) => ({ n: clk.later(f, ms), unref() { } }); globalThis.clearTimeout = (t) => { if (t) clk.drop(t.n); }; try { return fn(); } finally { globalThis.setTimeout = st; globalThis.clearTimeout = ct; } };

/** the worlds of one suite, each in a folder of its own under `ROOT` → { world, cleared, nobody } */
export function worldsIn(ROOT) {
  /** One hub over one computer: the store and its routes, the ops, the hook's routes, and the one that asks which conversation a window runs. One world at a time: the ops and `current()` are the hub's own.
   *  `locks` (scripts/test-codex-goes-on.mjs): (its clock) → who answers for a Codex terminal there · `far` (scripts/test-window-goes-on-there.mjs): the made-up computer is a PAIRED MACHINE's, `skew` ms ahead of the hub's own clock, and its agent is asked: { skew, deviceOf(host), OPS: a changed copy of the ops } */
  function world(tag, { AR = setupAgentRoutes, HUBS = SW, WIRE = TGW, O = null, settings = {}, carries = false, outs = {}, births = true, far = null, locks = null } = {}) {
    const dataDir = path.join(ROOT, tag, 'data'), cwd = path.join(ROOT, tag, 'folder'); fs.mkdirSync(dataDir, { recursive: true }); fs.mkdirSync(cwd, { recursive: true });
    const clk = clock(Date.now()), skew = (far && far.skew) || 0, there = () => clk.now() + skew, pc = machine(far ? { now: there } : clk, { births }), active = new Map(), records = new Map(), routes = {}, asks = []; let state = { sessionConfigs: {}, customNames: {} }, pid = 1000;
    const put = (m) => (p, h) => { routes[`${m} ${p}`] = h; }, app = { get: put('GET'), post: put('POST'), patch: put('PATCH'), delete: put('DELETE'), put() { }, use() { } };
    const tg = new TaskGroupManager({ dataDir, homeDir: path.join(ROOT, tag, 'home'), ...WIRE.memberNames(active, keyOf), onChange() { } });
    const mount = () => WIRE.mountRoutes({ app, tasks: tg, taskFanout: { mark: () => ({}) }, activeSessions: active, sameToken: (a, b) => a === b, serverSetting: () => undefined, sessionStatusKey: keyOf, spendGuard: null });
    const own = {}, { convOps: mounted } = mount(), convOps = far ? onClock(clk, () => (far.OPS || mounted).forDeps(own)) : O || mounted;   // (the hub's shared ops were made as their file was read, with the computer's own timers: a ladder of theirs would never step here)
    const keepAt = (sock, facts) => { records.set(sock, { ...(records.get(sock) || {}), ...JSON.parse(J(facts)) }); }, keep = (s, facts) => (RECORDS.get(s) || keepAt)(s.sockName, facts);
    let shut = false; const savePicks = (rows) => { if (shut) return null; let n = 0; for (const { key, ...row } of rows) { const next = STATED.picksInto(state, key, row); if (next) { state = { ...state, ...next }; n++; } } return n; };
    const carrySaved = (from, to, how) => { if (shut) return null; const r = STATED.savedInto(state, from, to, how); if (r) state = { ...state, ...r.state }; return r ? { n: r.n, config: r.config } : { n: null, config: {} }; };
    const parts = { carrySaved: carries ? carrySaved : null, tasks: tg, activeSessions: active, getSessionKey: (s) => (idOf(s) ? keyOf(s) : null), membersLanded() { }, listChanged() { if (far && outs.broadcast) outs.broadcast(); }, deviceOf: (h) => (far ? far.deviceOf(h) : null), keepBegun: (s) => keep(s, { begunId: s._begunId }), keepStart: keep, keepPicks: (s, picks) => keep(s, { picks }), savePicks, picksLanded: async () => true, userState: () => { if (shut) throw Object.assign(new Error('the list is held'), { code: 'store_unread' }); return state; } }; mounted.provide(parts); if (O) O.provide(parts); Object.assign(own, parts);
    const rigOf = () => ({ activeSessions: active, buffersDir: HOME, ops: convOps, patchMeta: keepAt, sessionsDir: `${HOME}/sessions`, projectsDir: `${HOME}/projects`, procDir: `${HOME}/proc`, fsp: pc.fsp, hung: () => false,
      sidecar: async (id) => ({ pid: active.get(id)?.wrapper }), isClaude: pc.isClaude, now: clk.now, later: clk.later, drop: clk.drop, log: quiet, ...(locks ? { locks: locks(clk, HUBS) } : {}) });
    const hubOn = () => SW.install(HUBS.create({ ...rigOf(), moves: () => true, ...outs, kept: outs.kept || (() => false) }));
    const deliver = { stashEntries: (c) => { asks.push(c); return []; } };
    AR({ app, activeSessions: active, tasks: tg, deliver, sessionStatusKey: keyOf, serverSetting: (k) => settings[k], scheduleCtxSync() { }, remoteCtxBaseFor: () => null,
      sessionStatus: { snapshot: () => ({}), get: () => null, consumeNotice: () => null, consumeNotices: () => [], pendingNotices: () => [], rekey() { }, clear: () => null, setByUser: () => null, setByAgent: () => ({ state: 'working' }), history: () => [] },
      SessionStatusManager: { renderNotice: () => '', renderNotices: () => '' }, userTodos: { rekey() { }, forSession: () => [], resolveByAgent: () => null, add: () => ({ id: 'x', text: 'q' }) } });
    const gid = Object.fromEntries(GROUPS.map((g) => [g, tg.create({ title: g, objective: objective(g) }).id]));
    /** a terminal as its create leaves it, its first conversation known and begun there; `gave`: the name its form stated; `fresh`: its program has just started, and its lock alone names the first one · `mode: 'chat'` (scripts/test-cleared-chat.mjs): a chat */
    const open = (id, { into = ['Harbour', 'Lighthouse'], gave = null, name = 'Session 1', account = null, saved = {}, fresh = false, host = null, mode = 'terminal', backend = 'claude', runs = cid(id) } = {}) => {
      const wrapper = ++pid, program = ++pid, w = pc.put(wrapper, 1), p = { ...pc.put(program, wrapper), file: 'c1' }, shell = { ...pc.put(++pid, program), file: 'b0' }, born = clk.now() - 60000, own = fresh ? null : runs, groups = into.map((g) => gid[g]), owes = groups.length ? { groupId: groups[0], groupIds: groups, by: null } : null;
      const s = { backend, mode, host, ...(host ? { _agentdSession: true } : {}), sockName: 'cw-' + id, name: gave && gave.name ? gave.name : name, _nameExplicit: name !== 'Session 1' || !!(gave && gave.name), createdAt: born, cwd, agentToken: 'vsst_' + id, claudeSessionId: backend === 'claude' ? own : null, backendSessionId: own, _begunId: own, _begunNot: null, _letGoThreads: null, _nobody: null,
        _initialGroupId: groups[0] || null, _initialGroupIds: groups, _birthBind: owes, _startGave: gave, _picks: gave ? { ...gave } : { saved: true }, _nextWaits: false, _accountId: account, clients: new Map(), wrapper, program, chain: [shell, p, { ...w, file: 'd0' }] };
      if (backend === 'claude') pc.lock(program, runs, { startedAt: born + skew }); if (own && backend === 'claude') pc.talk(own, { at: born + skew + 2000, changed: born + skew + 9000 }); active.set(id, s); RECORDS.set(s, keepAt); state = { ...state, ...saved };
      keep(s, { webuiSessionId: id, backend, createdAt: born, claudeSessionId: s.claudeSessionId, backendSessionId: own, begunId: own, taskIds: groups, startGave: gave, startOwes: owes }); convOps.settleBirthGroups(); return s;
    };
    const press = (route, req = {}) => new Promise((resolve, reject) => {
      let code = 200; const res = { status: (c) => { code = c; return res; }, json: (o) => { resolve({ code, out: o }); return res; }, setHeader: () => res }, h = routes[route]; if (!h) { reject(new Error('no route ' + route)); return; }
      try { const r = h({ headers: {}, query: {}, params: {}, body: {}, path: route.split(' ')[1], get: () => undefined, ...req }, res); if (r && typeof r.catch === 'function') r.catch(reject); } catch (e) { reject(e); }
    });
    /** a hook's call of the window's own program (or of `chain`), answered by the real route */
    const hook = async (what, id, names, source = '', { chain, more = {}, body } = {}) => { const s = active.get(id); return (await press(what, { headers: { authorization: 'Bearer ' + s.agentToken, ...headersOf(names, source, chain || s.chain), ...more }, ...(body ? { body } : {}) })).out; };
    const start = async (id, names, source, o) => (await hook('GET /api/agent/task-context', id, names, source, o)).context, prompt = async (id, names, o) => (await hook('GET /api/agent/prompt-context', id, names, '', o)).context;
    /** what a clear does on this computer: the program's own lock names the next one, and its file is there `file` ms later (null: not yet) */
    const clears = (id, x = cid('next')) => { pc.lock(active.get(id).program, x, { since: there() }); return x; };
    const prefix = locks ? 'codex' : 'claude', listed = (c) => GROUPS.filter((g) => (tg.get(gid[g]).sessions || []).includes(`${prefix}:` + c)), ofWindow = (id) => { const s = active.get(id); return { sessionKey: keyOf(s, id), cwd: s.cwd, hostId: null, initialGroupId: s._initialGroupId, initialGroupIds: s._initialGroupIds }; };
    hubOn(); return { app, reads: rigOf, clk, there, pc, active, parts, records, asks, tg, gid, ops: convOps, press, hook, start, prompt, open, clears, listed, ofWindow, hubOn, cwd, holds: (on) => { shut = on; }, state: () => state, saved: (c) => [(state.sessionConfigs[`${prefix}:${c}`] || {}).account || null, state.customNames[`${prefix}:${c}`] || null] };
  }
  /** a window whose first conversation was put in a third group by hand, cleared: the next one's start call, its file, its first two prompts */
  const cleared = async (tag, o = {}) => {
    const w = world(tag, o), s = w.open('sess-1', { gave: STATED_THERE }), A = idOf(s); w.tg.bind(w.gid.Quay, 'claude:' + A); const first = await w.start('sess-1', A, 'startup');
    await w.clk.pass(60000); const X = w.clears('sess-1'); w.asks.length = 0; const at = await w.start('sess-1', X, 'clear'), r = { at: told(at), carried: at.includes(NOT_CARRIED), asked: w.asks.length, held: idOf(s) }; w.pc.talk(X, { at: w.clk.now() + 20 }); await w.clk.pass(50);
    Object.assign(r, { own: idOf(s) === X, before: w.listed(X), named: w.saved(X) }); const one = await w.prompt('sess-1', X), two = await w.prompt('sess-1', X);
    return { w, s, A, X, first, ...r, one: { told: told(one), carried: one.includes(NOT_CARRIED) }, two: { told: told(two), carried: two.includes(NOT_CARRIED) }, after: w.listed(X), saved: w.saved(X) };
  };
  /** nobody, by the real calls: the older conversation `O` runs in the window for good */
  const nobody = async (tag, o = {}) => {
    const w = world(tag, o), s = w.open('sess-1'), A = idOf(s); await w.start('sess-1', A, 'startup'); await w.clk.pass(60000); const O = cid('old'); w.pc.talk(O, { at: w.clk.now() - 9 * 86400000 });
    const at = await w.start('sess-1', O, 'resume'); await w.clk.pass(20); w.pc.lock(s.program, O, { since: w.clk.now() }); await w.clk.pass(40); return { w, s, A, O, at };
  };
  return { world, cleared, nobody };
}
