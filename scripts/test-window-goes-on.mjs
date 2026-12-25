#!/usr/bin/env node
// A TERMINAL'S PROGRAM GOES ON WITH ANOTHER CONVERSATION: WHAT ITS AGENT IS TOLD, WHAT THE TASK GROUPS HOLD, AND WHAT EVERY ROAD OF A START ANSWERS (row B-0848, step one).
// The rule and the one that asks and writes: scripts/test-window-standing.mjs. Here the same computer made of words (scripts/lib/standing-world.mjs) stands under the real Task Group store with
// its real routes, the real conversation ops and the real routes of an agent's hook; no program is started and no file of anybody is read:
//   ① a clear in a window started into two groups: told at its start what the window's start gave, a member at its first prompt, and told once that a group its forerunner was put in by hand is
//   not its own · ② cleared again before a word · ③ what the one that is left comes back on · ④ a start hook of over a second · ⑤ a branch · ⑥ an older one brought back, and the way home ·
//   ⑦ a program inside the window's own · ⑧ what holds with no token · ⑨ a start of a conversation that an open terminal runs, one road a line · ⑩ over a restart of the hub ·
//   ⑪ what a person left one out of, in the real store of the grants
// Beside a rule, a copy of the product without it, red for it.
// Run: node scripts/test-window-goes-on.mjs
import { anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { clock, machine, turn, cid, headersOf, HOME } from './lib/standing-world.mjs';
import { sweepLanding, spellWatch } from './lib/park-landing.mjs';   // the park's landing after each fired timer, one text for every suite of the deliverer

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-goes-on-'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const { ok, report } = checker({ whole: true });
const J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), same = (a, b) => J(a) === J(b);
const W = require('../src/window-standing.js'), SW = require('../src/server/window-standing.js'), OPS = require('../src/server/conversation-ops.js'), TGW = require('../src/server/task-groups-wiring.js'), STATED = require('../src/stated-picks.js'), MEMBER = require('../src/task-membership.js');
const { TaskGroupManager } = require('../src/task-groups.js'), { setupAgentRoutes } = require('../src/agent-routes.js');
const MC = mutantCopies('window-goes-on', REPO), cutOf = (f, a, b, tag) => MC.load(f, anchored(read(f), a, b, tag), tag);
const quiet = (() => { const one = () => { }; return { log: one, warn: one, error: one }; })();
const quietly = async (fn) => { const { log, warn } = console; console.log = console.warn = () => { }; try { return await fn(); } finally { console.log = log; console.warn = warn; } };
const idOf = (s) => s.claudeSessionId || s.backendSessionId || null, keyOf = (s, id) => (idOf(s) ? `claude:${idOf(s)}` : `webui:${id}`);
const GROUPS = ['Harbour', 'Lighthouse', 'Quay'], objective = (g) => `the standing words of ${g}`;

/** One hub over one computer: the store and its routes, the ops, the hook's routes, and the one that asks which conversation a window runs. One world at a time: the ops and `current()` are the hub's own */
function world(tag, { AR = setupAgentRoutes, HUBS = SW, WIRE = TGW, settings = {}, carries = false, along } = {}) {
  const dataDir = path.join(ROOT, tag, 'data'), cwd = path.join(ROOT, tag, 'folder'); fs.mkdirSync(dataDir, { recursive: true }); fs.mkdirSync(cwd, { recursive: true });
  const clk = clock(Date.now()), pc = machine(clk), active = new Map(), records = new Map(), routes = {}, asks = []; let state = { sessionConfigs: {}, customNames: {} }, pid = 1000;
  const put = (m) => (p, h) => { routes[`${m} ${p}`] = h; }, app = { get: put('GET'), post: put('POST'), patch: put('PATCH'), delete: put('DELETE'), put() { }, use() { } };
  const tg = new TaskGroupManager({ dataDir, homeDir: path.join(ROOT, tag, 'home'), ...WIRE.memberNames(active, keyOf), onChange() { } });
  const { convOps } = WIRE.mountRoutes({ app, tasks: tg, taskFanout: { mark: () => ({}) }, activeSessions: active, sameToken: (a, b) => a === b, serverSetting: () => undefined, sessionStatusKey: keyOf, spendGuard: null });
  const keepAt = (sock, facts) => { records.set(sock, { ...(records.get(sock) || {}), ...JSON.parse(J(facts)) }); }, keep = (s, facts) => keepAt(s.sockName, facts);
  const savePicks = (rows) => { let n = 0; for (const { key, ...row } of rows) { const next = STATED.picksInto(state, key, row); if (next) { state = { ...state, ...next }; n++; } } return n; };
  const carrySaved = (from, to, how) => { const r = STATED.savedInto(state, from, to, how); if (r) state = { ...state, ...r.state }; return r ? { n: r.n, config: r.config } : { n: null, config: {} }; };
  const parts = { carrySaved: carries ? carrySaved : null, tasks: tg, activeSessions: active, getSessionKey: (s) => (idOf(s) ? keyOf(s) : null), membersLanded() { }, listChanged() { }, deviceOf: () => null, keepBegun: (s) => keep(s, { begunId: s._begunId }), keepStart: keep, keepPicks: (s, picks) => keep(s, { picks }), savePicks, picksLanded: async () => true }; convOps.provide(parts);
  const hubOn = () => SW.install(HUBS.create({ activeSessions: active, buffersDir: HOME, ops: convOps, patchMeta: keepAt, moves: () => true, along, kept: () => false, sessionsDir: `${HOME}/sessions`, projectsDir: `${HOME}/projects`, procDir: `${HOME}/proc`, fsp: pc.fsp, hung: () => false,
    sidecar: async (id) => ({ pid: active.get(id)?.wrapper }), now: clk.now, later: clk.later, drop: clk.drop, log: quiet }));
  const deliver = { stashEntries: (c) => { asks.push(c); return []; } };
  AR({ app, activeSessions: active, tasks: tg, deliver, sessionStatusKey: keyOf, serverSetting: (k) => settings[k], scheduleCtxSync() { }, remoteCtxBaseFor: () => null,
    sessionStatus: { snapshot: () => ({}), get: () => null, consumeNotice: () => null, consumeNotices: () => [], pendingNotices: () => [], rekey() { }, clear: () => null, setByUser: () => null, setByAgent: () => ({ state: 'working' }), history: () => [] },
    SessionStatusManager: { renderNotice: () => '', renderNotices: () => '' }, userTodos: { rekey() { }, forSession: () => [], resolveByAgent: () => null, add: () => ({ id: 'x', text: 'q' }) } });
  const gid = Object.fromEntries(GROUPS.map((g) => [g, tg.create({ title: g, objective: objective(g) }).id]));
  /** a terminal as its create leaves it, its first conversation known and begun there; `gave`: the name its form stated */
  const open = (id, { into = ['Harbour', 'Lighthouse'], gave = null, name = 'Session 1', account = null, saved = {} } = {}) => {
    const wrapper = ++pid, program = ++pid, w = pc.put(wrapper, 1), p = { ...pc.put(program, wrapper), file: 'c1' }, shell = { ...pc.put(++pid, program), file: 'b0' }, born = clk.now() - 60000, own = cid(id), groups = into.map((g) => gid[g]), owes = groups.length ? { groupId: groups[0], groupIds: groups, by: null } : null;
    const s = { backend: 'claude', mode: 'terminal', host: null, sockName: 'cw-' + id, name: gave && gave.name ? gave.name : name, _nameExplicit: name !== 'Session 1' || !!(gave && gave.name), createdAt: born, cwd, agentToken: 'vsst_' + id, claudeSessionId: own, backendSessionId: own, _begunId: own, _begunNot: null, _letGoThreads: null, _nobody: null,
      _initialGroupId: groups[0] || null, _initialGroupIds: groups, _birthBind: owes, _startGave: gave, _picks: gave ? { ...gave } : { saved: true }, _nextWaits: false, _accountId: account, clients: new Map(), wrapper, program, chain: [shell, p, { ...w, file: 'd0' }] };
    pc.lock(program, own, { startedAt: born }); pc.talk(own, { at: born + 2000, changed: born + 9000 }); active.set(id, s); state = { ...state, ...saved };
    keep(s, { webuiSessionId: id, backend: 'claude', createdAt: born, claudeSessionId: own, backendSessionId: own, begunId: own, taskIds: groups, startGave: gave, startOwes: owes }); convOps.settleBirthGroups(); return s;
  };
  const press = (route, req = {}) => new Promise((resolve, reject) => {
    let code = 200; const res = { status: (c) => { code = c; return res; }, json: (o) => { resolve({ code, out: o }); return res; }, setHeader: () => res }, h = routes[route]; if (!h) { reject(new Error('no route ' + route)); return; }
    try { const r = h({ headers: {}, query: {}, params: {}, body: {}, path: route.split(' ')[1], get: () => undefined, ...req }, res); if (r && typeof r.catch === 'function') r.catch(reject); } catch (e) { reject(e); }
  });
  /** a hook's call of the window's own program (or of `chain`), answered by the real route */
  const hook = async (what, id, names, source = '', { chain, more = {}, body } = {}) => { const s = active.get(id); return (await press(what, { headers: { authorization: 'Bearer ' + s.agentToken, ...headersOf(names, source, chain || s.chain), ...more }, ...(body ? { body } : {}) })).out; };
  const start = async (id, names, source, o) => (await hook('GET /api/agent/task-context', id, names, source, o)).context, prompt = async (id, names, o) => (await hook('GET /api/agent/prompt-context', id, names, '', o)).context;
  /** what a clear does on this computer: the program's own lock names the next one, and its file is there `file` ms later (null: not yet) */
  const clears = (id, x = cid('next')) => { pc.lock(active.get(id).program, x, { since: clk.now() }); return x; };
  const listed = (c) => GROUPS.filter((g) => (tg.get(gid[g]).sessions || []).includes('claude:' + c)), ofWindow = (id) => { const s = active.get(id); return { sessionKey: keyOf(s, id), cwd: s.cwd, hostId: null, initialGroupId: s._initialGroupId, initialGroupIds: s._initialGroupIds }; };
  hubOn(); return { clk, pc, active, parts, records, asks, tg, gid, ops: convOps, press, hook, start, prompt, open, clears, listed, ofWindow, hubOn, cwd, state: () => state, saved: (c) => [(state.sessionConfigs['claude:' + c] || {}).account || null, state.customNames['claude:' + c] || null] };
}
/** whose groups' standing words a text tells */
const told = (text) => GROUPS.filter((g) => String(text).includes(objective(g)));
const NOT_CARRIED = 'That one was put in the Task Group "Quay"; this one is not in it. The user can add it there.', STATED_THERE = { name: 'The pier' };

console.log('— ① A CLEAR IN A WINDOW STARTED INTO TWO GROUPS');
/** a window whose first conversation was put in a third group by hand, cleared: the next one's start call, its file, its first two prompts */
const cleared = async (tag, o = {}) => {
  const w = world(tag, o), s = w.open('sess-1', { gave: STATED_THERE }), A = idOf(s); w.tg.bind(w.gid.Quay, 'claude:' + A); const first = await w.start('sess-1', A, 'startup');
  await w.clk.pass(60000); const X = w.clears('sess-1'); w.asks.length = 0; const at = await w.start('sess-1', X, 'clear'), r = { at: told(at), carried: at.includes(NOT_CARRIED), asked: w.asks.length, held: idOf(s) }; w.pc.talk(X, { at: w.clk.now() + 20 }); await w.clk.pass(50);
  Object.assign(r, { own: idOf(s) === X, before: w.listed(X), named: w.saved(X) }); const one = await w.prompt('sess-1', X), two = await w.prompt('sess-1', X);
  return { w, s, A, X, first, ...r, one: { told: told(one), carried: one.includes(NOT_CARRIED) }, two: { told: told(two), carried: two.includes(NOT_CARRIED) }, after: w.listed(X), saved: w.saved(X) };
};
{
  const c = await cleared('clear');
  ok(same(told(c.first), GROUPS) && same(c.w.listed(c.A), GROUPS) && same(c.w.saved(c.A), [null, 'The pier']), 'the first conversation: in the two groups of the window\'s start and in the one it was put in by hand, under the name its form stated', { told: told(c.first), listed: c.w.listed(c.A), saved: c.w.saved(c.A) });
  ok(same(c.at, ['Harbour', 'Lighthouse']) && c.held === null && c.asked === 0 && c.carried === false, 'the next one\'s start call: told the groups of the window\'s start, though the window has no id yet; what waits for a conversation is asked of nobody', { at: c.at, held: c.held, asked: c.asked });
  ok(c.own && same(c.before, []) && same(c.named, [null, null]), 'its file is there: the window\'s own, and before a word is said to it, it is in no group and has no settings', { own: c.own, before: c.before, named: c.named });
  ok(same(c.after, ['Harbour', 'Lighthouse']) && same(c.saved, [null, 'The pier']) && c.s._nextWaits === false && c.s._birthBind === null, 'its first prompt: a member of both groups, under the name of the window\'s start, before that call is answered', { after: c.after, saved: c.saved });
  ok(same(STATED.startGaveOf({ account: 'acct-1', name: 'The pier' }), { name: 'The pier' }) && STATED.startGaveOf({ account: 'acct-1' }) === null, 'of what its form stated the next conversation is owed the name alone: the account was picked for the first one');
  ok(same([c.one.told, c.two.told], [[], []]) && c.one.carried === true && c.two.carried === false, '…told once, there, that the group its forerunner was put in by hand is not its own; the groups it heard of at its start are not told again', { one: c.one, two: c.two });
  ok(same([...new Set(c.w.asks)], [c.X]) && same(c.w.listed(c.A), GROUPS), 'what waits is asked for by its own id alone; the one that was left keeps its groups', { asks: [...new Set(c.w.asks)], listed: c.w.listed(c.A) });
  const unpaid = await cleared('clear-red', { AR: cutOf('src/agent-routes.js', "firstOfNext.add(req); require('./server/conversation-ops.js').firstPrompt(id, s);", 'firstOfNext.add(req);', 'never-paid').setupAgentRoutes });
  ok(same(unpaid.after, []) && same(unpaid.saved, [null, null]), 'RED (nothing is paid at the first prompt): it works on in no group, under no name', { after: unpaid.after, saved: unpaid.saved });
  const each = await cleared('clear-red-2', { AR: cutOf('src/agent-routes.js', 'if (firstOfNext.has(req)) {', 'if (true) {', 'at-every-prompt').setupAgentRoutes });
  ok(each.two.carried === true, 'RED (not bound to the first prompt): it is told of that group at each', each.two);
}

console.log('— ② CLEARED AGAIN BEFORE A WORD');
{
  const w = world('twice'), s = w.open('sess-1', { gave: STATED_THERE }), A = idOf(s); w.tg.bind(w.gid.Quay, 'claude:' + A); await w.start('sess-1', A, 'startup'); await w.clk.pass(60000);
  const next = async () => { const x = w.clears('sess-1'), t = await w.start('sess-1', x, 'clear'); w.pc.talk(x, { at: w.clk.now() + 20 }); await w.clk.pass(3000); return [x, told(t)]; };
  const [X, tX] = await next(), [Y, tY] = await next(), p = await w.prompt('sess-1', Y);
  ok(same(w.listed(X), []) && same(w.saved(X), [null, null]) && same([tX, tY], [['Harbour', 'Lighthouse'], ['Harbour', 'Lighthouse']]), 'the empty one in between is in no group and has no settings; both were told what the window\'s start gave', { listed: w.listed(X), saved: w.saved(X), tX, tY });
  ok(idOf(s) === Y && same(w.listed(Y), ['Harbour', 'Lighthouse']) && same(w.saved(Y), [null, 'The pier']) && p.includes(NOT_CARRIED), 'the one that is spoken to has all of it, and is told of the group of the last one that was', { listed: w.listed(Y), saved: w.saved(Y) });
  // its window ends before a word is said to it: the same as cleared again
  const ends = async (tag, O = OPS) => { const v = world(tag), t = v.open('sess-1', { gave: STATED_THERE }); await v.start('sess-1', idOf(t), 'startup'); await v.clk.pass(60000); const x = v.clears('sess-1'); await v.start('sess-1', x, 'clear'); v.pc.talk(x, { at: v.clk.now() + 20 }); await v.clk.pass(3000);
    const waits = t._nextWaits; O.noteRun(v.active, 'sess-1', t); v.active.delete('sess-1'); await quietly(async () => O.opsOver(() => v.parts).settlePicks()); return [waits, v.saved(x)]; };
  const over = await ends('ends-waiting'), named = await ends('ends-waiting-red', cutOf('src/server/conversation-ops.js', '  if (session._nextWaits) { session._picks = { ...PICKS.SAVED }; return null; }', '', 'an-end-pays'));
  ok(same(over, [true, [null, null]]) && same(named, [true, [null, 'The pier']]), 'its window ends before a word: left empty too, under no name. RED beside it: a hub that saves what such a window owed gives an empty conversation the name', { over, named });
}

console.log('— ③ WHAT THE ONE THAT IS LEFT COMES BACK ON');
{
  const leaves = async (tag, saved = null, o = {}) => { const w = world(tag, o), s = w.open('sess-1', { account: 'acct-2', name: 'Given by hand' }), A = idOf(s); if (saved) w.state().sessionConfigs['claude:' + A] = saved; await w.start('sess-1', A, 'startup'); await w.clk.pass(60000); await w.start('sess-1', w.clears('sess-1'), 'clear'); return w.saved(A); };
  const now = await leaves('left'), picked = await leaves('left-saved', { account: 'acct-9' }), red = await leaves('left-red', null, { HUBS: cutOf('src/server/window-standing.js', "    if (!unspoken) each('what it ran on', () => ops.savePicksLeft(id, s, was));", '', 'nothing-written') });
  ok(same(now, ['acct-2', 'Given by hand']), 'the account it ran on and the name it was given are in its own saved settings, where every road of a resume reads them', now);
  ok(same(picked, ['acct-9', 'Given by hand']), 'an account a person saved for it stands', picked);
  ok(same(red, [null, null]), 'RED (nothing is written as it is left): it comes back on the default account, under no name', red);
  // …and WHAT ITS START STILL OWED IT where the list took nothing yet (a branch's mode, and what narrows its tools): to that one, before its window goes on, and at every end of a window that is nobody and was not proven to have left it
  const OWED = { permission: 'plan', permissionByHand: 'plan', tools: { deny: ['WebFetch'] } }, REST = { saved: true }, STANDING = 'src/server/window-standing.js', OPSF = 'src/server/conversation-ops.js';
  const owing = async (tag, end = null, { HUBS, O = OPS } = {}) => { const w = world(tag, HUBS ? { HUBS } : {}), s = w.open('sess-1'), A = idOf(s); await w.start('sess-1', A, 'startup'); await w.clk.pass(60000); s._picks = { ...OWED }; let was = null;
    if (!end) await w.start('sess-1', w.clears('sess-1'), 'clear');
    else { await w.start('sess-1', cid('elsewhere'), 'resume'); was = s._nobody && [s._nobody.was === A, s._nobody.left]; await quietly(async () => { for (const step of end) step === 'noted' ? O.noteRun(w.active, 'sess-1', s) : SW.current().ended('sess-1', s); w.active.delete('sess-1'); O.opsOver(() => w.parts).settlePicks(); }); }
    const { permission, permissionByHand, tools } = w.state().sessionConfigs['claude:' + A] || {}; return { was, at: { permission, permissionByHand, tools }, owes: { ...s._picks }, record: (w.records.get('cw-sess-1') || {}).picks }; };
  const on = await owing('owed-on'), onRed = await owing('owed-on-red', null, { HUBS: cutOf(STANDING, "    if (!unspoken && !ending) each('what its start still owed it', () => ops.owedLeft(id, s, was));", '', 'owed-let-go') });
  const byEnd = await owing('owed-end', ['noted', 'let go']), endRed = await owing('owed-end-red', ['noted', 'let go'], { O: cutOf(OPSF, 'const held = heldAs(session); if', 'const held = session; if', 'nobody-owes') }), late = await owing('owed-late', ['let go', 'noted']);
  ok(same(on.at, OWED) && same([on.owes, on.record], [REST, REST]) && same(onRed.at, {}), 'its start still owed it a mode and its tools: they are saved with it as its program goes on, and the window owes them no more (RED, not handed over: a Resume of it would start wider)', { on, onRed });
  ok(same([byEnd.was, byEnd.at], [[true, false], OWED]) && same(endRed.at, {}) && same(late.at, {}), '…and as such a window ends before it was proven left, noted first and let go then (RED twice: read by the ids it has not, and let go before the note: both lost)', { byEnd, endRed, late });
  // …landed while the window shows no conversation, it is the hub's own word all the same: noted for a Restart of that one, should its program come back to it. And where nobody knows whose conversation it is, what is not saved is said under the window's name, which has not ended
  const lands = async (tag, O = OPS, begun = true) => { const w = world(tag), s = w.open('sess-1'), A = idOf(s), lines = [], { log, warn } = console; let held = true; await w.start('sess-1', A, 'startup'); await w.clk.pass(60000); Object.assign(s, { _picks: { ...OWED }, _savedAtStart: { id: null, permission: '', effort: '', account: '' }, ...(begun ? {} : { _begunId: null }) });
    await w.start('sess-1', cid('elsewhere'), 'resume'); const ops = O.opsOver(() => ({ ...w.parts, savePicks: (rows) => (held ? null : w.parts.savePicks(rows)) })); console.log = () => { }; console.warn = (m) => lines.push(String(m));
    try { ops.owedLeft('sess-1', s, A); held = false; ops.settlePicks(); } finally { console.log = log; console.warn = warn; } const n = s._savedAtStart || {}; return { note: [n.id === A, n.permission], at: (w.state().sessionConfigs['claude:' + A] || {}).permission, lines: lines.filter((l) => l.startsWith('[picks]')) }; };
  const known = await lands('owed-noted'), deaf = await lands('owed-noted-red', cutOf(OPSF, 'if (lands && lands.config.permission) s._savedAtStart = ', 'if (false) s._savedAtStart = ', 'lands-unsaid')), asks = await lands('owed-asks', OPS, false);
  ok(same([known.note, known.at, known.lines], [[true, 'plan'], 'plan', []]) && same([deaf.note, deaf.at], [[false, ''], 'plan']), '…and that mode, which the hub saved itself, is no pick made since this run began (RED, not noted: a Restart of it would take it for one, and lay the instance\'s arguments over it again)', { known, deaf });
  ok(asks.at === undefined && same(asks.lines, ['[picks] sess-1: what was stated for this window is not saved with the conversation it shows (cannot-tell): permission, tools']), '…where nobody knows whose conversation it is, nothing is saved with it, and that is said once, by the window\'s name', asks);
  // A PERSON'S SWITCH FOR «go on by itself after a limit» (r17369): a no is still a no after a clear, live and in the record a hub's restart reads, and so is a yes; and a Restart of a window that is nobody begins the new conversation with that word as it stood last, not as the create knew it
  const switched = async (tag, word, o = {}) => { const w = world(tag, o), s = w.open('sess-1'), A = idOf(s); await w.start('sess-1', A, 'startup'); await w.clk.pass(60000); if (word !== undefined) { s._autoResume = word; w.records.set('cw-sess-1', { ...w.records.get('cw-sess-1'), autoResume: word }); }
    const x = w.clears('sess-1'); await w.start('sess-1', x, 'clear'); w.pc.talk(x, { at: w.clk.now() + 20 }); await w.clk.pass(3000); return [idOf(s) === x, s._autoResume, (w.records.get('cw-sess-1') || {}).autoResume]; };
  const WIPES = { HUBS: cutOf(STANDING, "next === 'empty' || next === 'ended', patch = {}", "next === 'empty' || next === 'ended' || next === 'carried', patch = {}", 'the-switch-goes') }, no = await switched('auto-no', false), yes = await switched('auto-yes', true), never = await switched('auto-none'), lost = await switched('auto-no-red', false, WIPES), lostYes = await switched('auto-yes-red', true, WIPES);
  ok(same([no, yes, never], [[true, false, false], [true, true, true], [true, undefined, undefined]]), 'the next conversation of a clear goes on by itself, or does not, as the person switched it for the window; where nobody did, by the instance\'s own setting', { no, yes, never });
  ok(same([lost, lostYes], [[true, false, null], [true, false, null]]), 'RED, the word goes with the one that is left: the record says nothing, and from the hub\'s next start the instance\'s own yes stands in place of that no', { lost, lostYes });
  const run = (as, sw) => { const m = new Map([['sess-9', { backend: 'claude', mode: 'terminal', _startAs: as, ...(sw === undefined ? {} : { _autoResume: sw }) }]]), live = OPS.startAsOf(m, 'sess-9'); OPS.noteRun(m, 'sess-9', m.get('sess-9')); m.delete('sess-9'); const over = OPS.startAsOf(m, 'sess-9'); return [live && live.autoResume, over && over.autoResume, over && W.startOver(over).autoResume]; };
  ok(same([run({ model: 'opus' }, false), run({ autoResume: true }, false), run({ autoResume: false }), run({ model: 'opus' })], [[false, false, false], [false, false, false], [false, false, false], [undefined, undefined, undefined]]), 'a Restart of it while it is nobody: the switch as it stood last, over what its create said', null);
  const SO = read('src/server/session-stdout.js').split('\n'), lets = SO.map((l, i) => (l.includes("require('./window-standing.js').current().ended(id, session)") ? SO[i - 1].includes('noteRun(activeSessions, id, session') : null)).filter((x) => x !== null), WS = read('src/ws-handler.js');
  ok(same(lets, [true, true]) && WS.indexOf('ConversationOps.noteRun(activeSessions, data.sessionId, session);') > 0 && WS.indexOf('ConversationOps.noteRun(activeSessions, data.sessionId, session);') < WS.indexOf(".current().ended(data.sessionId, session)"), 'every road that ends a window keeps that order', lets);
  // …and the next one of a window that was opened AGAIN with a conversation: what was saved with that one, from the first word on (row B-ea64), so that a Resume of it keeps them
  const RAN = { permission: 'plan', effort: 'high' }, goesOn = async (tag, o = {}) => { const w = world(tag, { carries: true, ...o }), s = w.open('sess-1', { into: [] }), A = idOf(s); Object.assign(s, { _begunId: null, _begunNot: { id: A, is: 'older', why: 'resumed', groups: [] } }); w.state().sessionConfigs['claude:' + A] = { ...RAN };
    await w.start('sess-1', A, 'resume'); await w.clk.pass(60000); const X = w.clears('sess-1'); await w.start('sess-1', X, 'clear'); w.pc.talk(X, { at: w.clk.now() + 20 }); await w.clk.pass(50); const at = () => ({ ...w.state().sessionConfigs['claude:' + X] }), before = at(); await w.prompt('sess-1', X); return [before, at(), { ...w.state().sessionConfigs['claude:' + A] }]; };
  const again = await goesOn('opened-again'), none = await goesOn('opened-again-red', { HUBS: cutOf('src/server/window-standing.js', "word !== 'older' || note || (LC().begunNotOf(s) || {}).why === 'resumed' ? was : null", "word !== 'older' ? was : null", 'forgets-a-resume') });
  ok(same(again, [{}, RAN, RAN]), 'a conversation opened again with its saved settings, then a clear: the next one has them from its first word on, and the one before keeps its own', again);
  ok(same(none, [{}, {}, RAN]), 'RED (the one it was opened with counts as one that was only brought back): the next one comes back on the defaults', none);
}

console.log('— ④ A START HOOK OF OVER A SECOND');
{
  // the file of a cleared conversation is there once its last start hook has ended: later than the first three looks
  const slow = async (tag, o = {}) => { const w = world(tag, o), s = w.open('sess-1'), A = idOf(s); await w.start('sess-1', A, 'startup'); await w.clk.pass(60000); const X = w.clears('sess-1'), first = await w.start('sess-1', X, 'clear'), t = told(first); await w.clk.pass(1020); const still = W.standsAt(s); w.pc.talk(X, { at: w.clk.now() }); await w.clk.pass(900); const between = W.standsAt(s), p = await w.prompt('sess-1', X); return { t, still, between, own: idOf(s) === X, listed: w.listed(X), told: told(p), checking: [first, p].map((x) => x.includes(W.SENTENCE.checking.text)) }; };
  const now = await slow('slow'), red = await slow('slow-red', { HUBS: cutOf('src/server/window-standing.js', '    const r = await within(look(id, s), W.CALL_MS); if (!r || !stands(id, s)) return;', '    const r = null; if (!r) return;', 'no-look-in-the-call') });
  ok(same(now, { t: ['Harbour', 'Lighthouse'], still: 'checking', between: 'checking', own: true, listed: ['Harbour', 'Lighthouse'], told: [], checking: [false, false] }), 'a prompt before the next look: that call looks itself, so it is answered as the window\'s own conversation, a member of its groups, and nothing it heard at its start is told again', now);
  ok(red.own === false && same(red.t, []) && same(red.listed, []) && same(red.checking, [true, false]), 'RED (a call asks and does not look): its start hears «try again» (said once) and none of its groups, and its first prompt runs in no group', red);
  // …and one that is not proven after its start call was told: what was marked as told is taken back, so the conversation the window goes back to hears all of it
  const w = world('unproven'), s = w.open('sess-1'), A = idOf(s); await w.start('sess-1', A, 'startup'); const O = w.clears('sess-1'), t = told(await w.start('sess-1', O, 'clear')); w.pc.talk(O, { at: w.clk.now() - 86400000 }); await w.clk.pass(50); const at = W.standsAt(s);
  w.pc.lock(s.program, A, { since: w.clk.now() }); const p = await w.prompt('sess-1', A);
  ok(same(t, ['Harbour', 'Lighthouse']) && at === 'went-on' && same(w.listed(O), []) && idOf(s) === A && same(told(p), ['Harbour', 'Lighthouse']), 'told as a start and older after all: it is in no group, and the window\'s own conversation, back in it, is told its groups whole', { t, at, listed: w.listed(O), told: told(p) });
  // …and one whose own start call could not be placed among the computer's processes: nothing of the window's is told to it or taken by it, and its first prompt has all of it
  const lost = async (tag, o = {}) => { const w = world(tag, o), s = w.open('sess-1'), A = idOf(s); await w.start('sess-1', A, 'startup'); await w.clk.pass(60000); w.asks.length = 0; const X = w.clears('sess-1'), t = await w.start('sess-1', X, 'clear', { chain: [{ ...s.chain[0], start: '1' }, ...s.chain.slice(1)] }), asks = w.asks.length; w.pc.talk(X, { at: w.clk.now() + 20 }); await w.clk.pass(50); const p = await w.prompt('sess-1', X); return { told: told(t), tools: t.includes('vibespace-status'), asks, own: idOf(s) === X, first: told(p), listed: w.listed(X) }; };
  const nowLost = await lost('unplaced'), redLost = await lost('unplaced-red', { HUBS: cutOf('src/server/window-standing.js', "      if (!W.nobodyOf(s)) how.set(req, 'other');", '      return;', 'as-the-window') });
  ok(same(nowLost, { told: [], tools: true, asks: 0, own: true, first: ['Harbour', 'Lighthouse'], listed: ['Harbour', 'Lighthouse'] }), 'a clear whose own start call could not be placed: taught our tools, told no group and handed nothing that waits; its program\'s lock tells, and its first prompt is told what the window\'s start gave', nowLost);
  ok(same(redLost.told, ['Harbour', 'Lighthouse']) && redLost.asks > 0, 'RED (answered as the conversation before it): it is told that one\'s groups as its own, and what waits for that one is asked for', redLost);
  // VibeSpace's integration switched off while the terminal is open: nothing is told, and what the start gave is still its own
  const off = async (tag, o = {}) => { const settings = {}, w = world(tag, { ...o, settings }), s = w.open('sess-1', { gave: STATED_THERE }); await w.start('sess-1', idOf(s), 'startup'); await w.clk.pass(60000); const X = w.clears('sess-1'); await w.start('sess-1', X, 'clear'); w.pc.talk(X, { at: w.clk.now() + 20 }); await w.clk.pass(50); settings['agents.vibespaceIntegration'] = false; const p = await w.prompt('sess-1', X); return { p, listed: w.listed(X), saved: w.saved(X) }; };
  const nowOff = await off('switched-off'), redOff = await off('switched-off-red', { AR: cutOf('src/agent-routes.js', "if (s0._nextWaits && !peerAskOf(req) && standing().answers(req, s0) === 'own') require('./server/conversation-ops.js').firstPrompt(id0, s0);", '', 'off-and-unpaid').setupAgentRoutes });
  ok(same(nowOff, { p: '', listed: ['Harbour', 'Lighthouse'], saved: [null, 'The pier'] }) && same(redOff.listed, []), 'the switch goes off between a clear and its first prompt: that prompt is told nothing, and the conversation is in its groups, under its name, all the same. RED beside it: nothing is paid', { nowOff, redOff });
}

console.log('— ⑤ A BRANCH');
{
  const w = world('branch'), s = w.open('sess-1', { gave: STATED_THERE }), A = idOf(s); w.tg.bind(w.gid.Quay, 'claude:' + A); await w.start('sess-1', A, 'startup'); await w.clk.pass(60000); await w.prompt('sess-1', A); const X = cid('branch'); w.pc.talk(X, { at: w.clk.now(), parent: A });
  const t = await w.start('sess-1', X, 'fork'); await w.clk.pass(14); w.pc.lock(s.program, X, { since: w.clk.now() }); await w.clk.pass(40); const own = idOf(s) === X, before = w.listed(X), p = await w.prompt('sess-1', X);
  ok(t.includes(W.SENTENCE.checking.text) && same(told(t), []) && own && same(before, []), 'its start call comes before its program\'s lock names it: «checking», nothing else; it is the window\'s own at the first look', { t, own, before });
  ok(same(w.listed(X), ['Harbour', 'Lighthouse']) && same(told(p), ['Harbour', 'Lighthouse']) && p.includes(NOT_CARRIED) && same(s.forkedFrom, [A]) && same(w.listed(A), GROUPS), 'its first prompt pays it and tells it all a start tells, and what is not its own', { listed: w.listed(X), told: told(p) });
}

console.log('— ⑥ AN OLDER ONE BROUGHT BACK, AND THE WAY HOME');
/** nobody, by the real calls: the older conversation `O` runs in the window for good */
const nobody = async (tag, o = {}) => {
  const w = world(tag, o), s = w.open('sess-1'), A = idOf(s); await w.start('sess-1', A, 'startup'); await w.clk.pass(60000); const O = cid('old'); w.pc.talk(O, { at: w.clk.now() - 9 * 86400000 });
  const at = await w.start('sess-1', O, 'resume'); await w.clk.pass(20); w.pc.lock(s.program, O, { since: w.clk.now() }); await w.clk.pass(40); return { w, s, A, O, at };
};
{
  const { w, s, A, O, at } = await nobody('older'), WENT = W.SENTENCE['went-on'].text; w.asks.length = 0;
  const p1 = await w.prompt('sess-1', O), p2 = await w.prompt('sess-1', O), again = await w.start('sess-1', O, 'compact'), p3 = await w.prompt('sess-1', O);
  ok(at.includes(W.SENTENCE.checking.text) && p1.includes(WENT) && p2 === '' && again.includes(WENT) && p3 === '' && same([p1, again].map(told), [[], []]) && w.asks.length === 0, 'told why its tools are off: once at a prompt, and at every session start, for a compaction drops it; nothing of a group, and what waits is asked of nobody', { p1, p2, again, p3 });
  const stop = await w.hook('GET /api/agent/stop-check', 'sess-1', O), carried = await w.hook('POST /api/agent/prompt-context/carried', 'sess-1', O, '', { body: { delivery: 'one' } });
  const gate = (p) => { let out = 'on'; SW.current().gate({ path: p, headers: { authorization: 'Bearer ' + s.agentToken }, body: {} }, { status: (c) => ({ json: (b) => { out = `${c} ${b.code}`; } }) }, () => { }); return out; };
  ok(stop.block === false && stop.why === 'not-this-window' && same(carried.carried, []) && gate('/api/agent/session-status') === '409 window_went_on' && gate('/api/agent/task-context') === 'on', 'it is never held at its stop for a status it cannot give, it confirms nothing of another\'s, and every tool of ours answers that the terminal went on', { stop, carried, gate: gate('/api/agent/session-status') });
  // in no group: not by the window's start, not by a folder, not by a press on its row
  const byFolder = async (x) => { x.w.tg.create({ title: 'By folder', objective: 'x', ctx: [{ path: x.w.cwd, tags: ['discover'] }] }); const a = x.w.ofWindow('sess-1'), r = x.w.tg.membershipRead(a); if (r) await r; return x.w.tg.groupsForSession(a).map((g) => g.title); };
  const bind = await w.press('POST /api/tasks/:id/bind', { params: { id: w.gid.Quay }, body: { sessionKey: 'webui:sess-1', webuiId: 'sess-1', press: true } }), of = await byFolder({ w });
  ok(same(of, []) && bind.code === 409 && bind.out.code === 'window_nobody' && same(w.listed(O), []) && same(w.listed(A), ['Harbour', 'Lighthouse']), 'the window is in no group while it is nobody, and a press that would add it is refused by name; the one it left keeps its own', { of, bind, listed: w.listed(O) });
  const red = await byFolder(await nobody('older-red', { WIRE: cutOf('src/server/task-groups-wiring.js', "!!(activeSessions.get(key.slice('webui:'.length)) || {})._nobody", 'false', 'never-nobody') }));
  ok(same(red, ['By folder']), 'RED (the store does not ask): the folder it stands in puts it in a group, and whoever that group lets in with it', red);
}
{
  const { w, s, A } = await nobody('home'); await w.clk.pass(9000); w.pc.lock(s.program, A, { since: w.clk.now() }); const p = await w.prompt('sess-1', A), next = await w.prompt('sess-1', A);
  ok(idOf(s) === A && same(told(p), ['Harbour', 'Lighthouse']) && same(told(next), []) && same(w.listed(A), ['Harbour', 'Lighthouse']) && w.ops.settleBirthGroups() === 0, 'back to the conversation it was opened for: it is that one\'s window again at the first prompt, which tells it its groups once', { told: told(p), next: told(next) });
}

console.log('— ⑦ A PROGRAM INSIDE THE WINDOW\'S OWN');
{
  const inside = async (tag, o = {}) => { const w = world(tag, o), s = w.open('sess-1'), A = idOf(s); await w.prompt('sess-1', A); s._groupSeenAt = null; s._groupSnap = null; s._ctxSig = null; w.asks.length = 0; const inner = { ...w.pc.put(2001, s.chain[0].pid), file: 'c1' }, chain = [inner, ...s.chain], N = cid('inner');
    const at = await w.start('sess-1', N, 'startup', { chain }), p = await w.prompt('sess-1', N, { chain }), stop = await w.hook('GET /api/agent/stop-check', 'sess-1', N, '', { chain }); return { tools: at.includes('vibespace-status'), told: [told(at), told(p)], p: p === '', stop: stop.why, asks: w.asks.length, marked: !!s._toolsIntroSeen || !!s._groupSeenAt, own: idOf(s) === A && s._nobody === null, listed: w.listed(N) }; };
  const now = await inside('inside'), red = await inside('inside-red', { AR: cutOf('src/agent-routes.js', "    if (who === 'other') return res.json({ success: true, context: '' });\n    if (who !== 'own') {", "    if (who !== 'own' && who !== 'other') {", 'whoever-asks').setupAgentRoutes });
  ok(same(now, { tools: true, told: [[], []], p: true, stop: 'not-this-window', asks: 0, marked: false, own: true, listed: [] }), 'one that a person or an agent started inside the terminal: taught our tools, told nothing of the window\'s groups, and nothing that waits for the window is taken by it', now);
  ok(same(red.told[1], ['Harbour', 'Lighthouse']), 'RED (its prompt answered as the window\'s): it is told the groups, and the window\'s own conversation never is', red);
}

console.log('— ⑧ WHAT HOLDS WITH NO TOKEN');
{
  const X = require('../src/exit-reach.js'), R = require('../src/window-reach.js'), all = { mode: 'everyone', who: [], except: [] }, access = { use: all, run: all, hub: { mode: 'default' } }, ctx = { conversationKeys: ['claude:c-1'], groupIds: [] };
  const share = R.grant(R.emptyRecord('w-1'), { kind: 'everyone', id: R.EVERYONE_ID }).record, own = R.openerGrant(R.emptyRecord('w-1'), { key: 'webui:sess-1' }).record;
  ok(X.exitVerdict(access, 'use', ctx).ok === true && X.exitVerdict(access, 'use', { ...ctx, nobody: true }).code === 'not_granted' && X.exitVerdict(access, 'run', { ...ctx, nobody: true }).ok === false, 'a machine open to every agent: a window that is nobody has no way out through it');
  ok(R.reachFor(share, ctx).level === 'exposed' && R.reachFor(share, { ...ctx, nobody: true }).level === 'hidden' && R.reachFor(own, { conversationKeys: ['webui:sess-1'], nobody: true }).level === 'hidden', 'an app window shown to every agent, and one the window\'s own agent had opened: neither is reached');
  const FACT = '...(s._nobody ? { nobody: true } : {})'; ok(['src/exit-proxy.js', 'src/server/window-targets-engine.js'].every((f) => read(f).split(FACT).length === 2), 'both that judge without a token hand that fact on');
  // what stands under the name of the window answers for nothing made before the going-on
  const w = world('names'), s = w.open('sess-1'); await w.start('sess-1', idOf(s), 'startup'); const was = [W.windowSince(s), W.windowScope(s, 'sess-1'), W.windowNames(s, 'sess-1')]; await w.clk.pass(60000); const N = w.clears('sess-1'); await w.start('sess-1', N, 'clear'); w.pc.talk(N, { at: w.clk.now() + 20 }); const went = w.clk.now(); await w.clk.pass(50);
  ok(same(was, [s.createdAt, 'sess-1', ['webui:sess-1']]) && W.windowSince(s) === went && W.windowScope(s, 'sess-1') === `sess-1.${went}` && same(W.windowNames(s, 'sess-1'), []), 'a job, an approval, a page and a grant made before it are found by the conversation that made them; the window\'s name is that of what runs here since', { was, now: [W.windowSince(s), W.windowScope(s, 'sess-1')] });
}

console.log('— ⑨ A START OF A CONVERSATION THAT AN OPEN TERMINAL RUNS, ONE ROAD A LINE');
{
  const { w, s, A, O } = await nobody('roads'), code = 'resume-in-terminal'; s.name = 'Pier window';
  // the hub's door, which every road below comes to
  const WC = require('../src/ws-create.js'), door = async (id) => { const sent = []; await quietly(async () => { try { await WC.createWsCreateHandler({ ctx: { activeSessions: w.active, adapterRegistry: { get: () => ({}) } }, noConvoRef: { map: new Map() }, crashLoopRef: { map: new Map() } })({ send: (m) => sent.push(JSON.parse(m)) }, { backend: 'claude', resume: true, resumeId: id, sessionName: 'Old', reqId: 'r1' }, new Map()); } catch { /* a create past the door needs more than this scene has */ } }); return sent[0] || {}; };
  const at = await door(O); w.active.set('sess-9', { backend: 'claude', mode: 'chat', name: 'Its chat', claudeSessionId: O, backendSessionId: O }); const held = await door(O); w.active.delete('sess-9');
  const src = read('src/ws-create.js'), refuses = src.indexOf('ws.send(JSON.stringify({ type: \'error\', reqId: data.reqId, ...WINDOWS.refusedBy(may, data.resumeId, data.sessionName) }))');
  ok(at.code === code && at.reqId === 'r1' && at.inId === 'sess-1' && /“Old” runs in the terminal “Pier window”/.test(at.message) && refuses > 0 && refuses < src.indexOf('resumesInFlight.set(flightKey'), 'THE CREATE: refused by its code, with the words and the window, before anything is ended or started', at);
  ok(held.code === 'resume-already-live' && held.existingId === 'sess-9', '…and one that another window holds is handed that window, as ever', held);
  // the sweep in front of a start: a terminal nobody had asked yet
  const { writerSweep } = require('../src/harnesses/index.js').harnessOf('claude').store, sweep = writerSweep(O, (x) => `'${x}'`, { protectPids: SW.current().witnesses() }), bare = writerSweep(O, (x) => `'${x}'`, {});
  ok(sweep.includes(` ${s.program}:${s.program}00 `) && sweep.indexOf('in-terminal') < sweep.indexOf('kill -TERM') && !bare.includes('in-terminal'), 'THE SWEEP BEFORE A START is handed the program of every open terminal, by its number and its start, and passes it over (run on real programs: scripts/test-writer-sweep.mjs)', sweep.slice(0, 300));
  // an automation's key, and a reply from For you
  const again = (sock, reqId) => sock.send(J({ ...at, reqId })), auto = await OPS.forDeps({ handleCreate: async (sock, d) => again(sock, d.reqId), activeSessions: new Map(), spendGuard: { authorize: () => ({ ok: true }), note() { }, release() { } } }).openConversation({ backend: 'claude', mode: 'chat', cwd: ROOT }, { kind: 'automation', key: 'ak1', subject: 'session:c0ffee' });
  const reply = await require('../src/server/inbox-reopen.js').create({ getOpenConversation: () => async (_d, _by, o) => again(o.ws), activeSessions: new Map(), discover: async () => ({ cwd: ROOT }), log() { }, keptOf: async () => null }).reopen({ sessionKey: 'claude:' + O }, { by: null });
  ok(auto.code === code && !J(auto).includes('Pier window') && /\['permission_not_allowed', 'resume-in-terminal', /.test(read('src/server/conversation-ops.js')), 'AN AUTOMATION\'S KEY: the code, and no window\'s name; its resume carries the same code', auto);
  ok(reply.ok === false && reply.code === code && !reply.why.includes('Pier window') && reply.i18n.params.window === 'Pier window', 'A REPLY FROM FOR YOU: not started, and the person is told which terminal it is', reply);
  // a wake: the words wait and the start stays owed, with no try of its own
  const DW = require('../src/server/delivery-wake.js'), RL = require('../src/server/resume-line.js'), claims = [], tries = []; const orch = DW.create({ resumeLine: RL.createResumeLine({ start: (e) => e.payload.run(e), log() { } }), getStashHandover: () => ({ heldWhyOfWake: () => null, claimForWake: () => { claims.push('claimed'); return { ok: true }; }, releaseWake: () => { claims.push('given back'); } }), log() { },
    seams: { keyOf: (c) => ({ sessionKey: 'claude:' + c }), factsOf: async () => ({ goal: 'none', timerMark: null, queue: 0, mode: 'chat', cwd: '/w', hostId: null, kept: true, stopReason: 'dead-socket-at-boot', stoppedAt: 5 }), isArchived: () => false, rowOf: () => ({ headless: true, resumeContinues: 'goal' }), reopen: async (i) => { tries.push(i.sessionKey); return reply; } },
    spendGuard: { authorize: () => ({ ok: true }) }, identityOf: () => ({ key: 'slot-1', name: 'Personal' }), quotaVerdictFor: () => ({ usable: true }), usageCacheKeyFor: () => 'k-1' });
  const wake = await orch.onEndedWake(O, { id: 'e-1', producer: 'jobs', spendReason: 'job-notification', meta: { jobId: 'jb-1', jobName: 'nightly' } });
  ok(wake.outcome === 'held' && wake.code === 'in-terminal' && same(claims, ['claimed', 'given back']) && tries.length === 1, 'A WAKE that meets the refusal: held, one try, its claim on the words given back', { wake, claims, tries });
  // …and the deliverer in front of it: nothing is posted, nothing is asked for, until that terminal has left it
  const c = { now: 1_800_000_000_000, timers: [] }, posts = [], woken = [], logs = [], spellOpen = spellWatch(logs), dir = path.join(ROOT, 'roads-deliver'); fs.mkdirSync(dir, { recursive: true });
  const D = require('../src/server/conversation-deliver.js').create({ dataDir: dir, activeSessions: w.active, serverSetting: () => undefined, log: (...a) => { logs.push(a.join(' ')); }, renderBatch: require('../src/agent-routes.js').renderMsgStash, getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true, authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: 'h1' } }), noteSpend() { }, releaseSpend() { },
    peerMsg: { findPeer: (x) => (w.active.has('sess-1') ? { name: x, pid: s.program, socketPath: '/dev/null' } : null), postToPeer: async (p) => { posts.push(p.name); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    retryClock: { now: () => c.now, setTimeout: (fn, ms) => { const t = { at: c.now + Math.max(0, ms), fn }; c.timers.push(t); return t; }, clearTimeout: (t) => { const i = c.timers.indexOf(t); if (i >= 0) c.timers.splice(i, 1); } } });
  const landed = async () => { await sweepLanding(D, path.join(dir, 'msg-retry.json'), spellOpen, { what: 'a road of ⑨' }); await turn(6); };   // the next clock is armed once the sweep has ended
  const later = async (ms) => { const end = c.now + ms; for (;;) { const t = c.timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!t) break; c.timers.splice(c.timers.indexOf(t), 1); c.now = Math.max(c.now, t.at); t.fn(); await landed(); } c.now = end; };
  D.registerEndedWake(async (x) => { woken.push(x); return { ok: true, outcome: 'delivered', sessionId: 'sess-8' }; });
  const said = await D.deliverToConversation(O, 'a line for it', { kind: 'peer', fromName: 'another agent' }); D.stashFor(O, { source: 'agent', kind: 'notification', fromName: 'Background Work', text: 'the result' });
  const owed = D.parkEndedWake(O, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work', reason: 'done', meta: { jobId: 'jb-1', jobName: 'nightly', wake: 'result' } }); await later(200000); const e = (D.endedEntries(O) || [])[0] || {}, waiting = [woken.length, posts.length, !!(e.waitsHeld && e.waitsHeld.terminal), D.stashCount(O)];
  w.active.delete('sess-1'); await later(61000);
  ok(said.ok === false && said.notRunning === true && said.inTerminal === true && owed.parked === true && same(waiting, [0, 0, true, 1]), 'A MESSAGE AND A JOB\'S RESULT for it: nothing goes into that terminal and no start is asked for, minute after minute; the words are kept', { said, owed, waiting });
  ok(same(woken, [O]) && posts.length === 0, '…the terminal has ended: the start it was owed goes, once', woken);
}
{
  // THE START ON THIS MACHINE, by its own ladder: the sweep's machine answers by the text it is handed, and no program is started or signalled
  const LADDER = 'src/spawn/local.js', starts = async (tag, { reads = true, by = require('../src/spawn/local.js'), says = null } = {}) => {
    const v = world(tag), t = v.open('sess-1', { name: 'Pier window' }), sent = [], ran = [], session = { backend: 'claude' }; if (!reads) v.pc.fsp.readdir = async () => { throw Object.assign(new Error('no answer'), { code: 'EIO' }); };
    const sweepOpts = () => ({ ...require('../src/resume-store.js').writerSweepOpts('claude', v.active, null), protectPids: SW.current().witnesses() }), device = { runCmd: async (sh, args) => { ran.push(args[1]); return { stdout: says ? says(t) : args[1].includes('terminals-unread') ? 'REFUSED:4242:terminals-unread\n' : 'SWEPT:4242\n' }; } };
    const out = await quietly(() => by.chat({ ctx: { hosts: { deviceBounded: async () => device }, activeSessions: v.active }, data: { resume: true, resumeId: cid('start'), sessionName: 'Old', reqId: 'r2' }, backend: 'claude', SP: {}, sessionMode: 'chat', session, spawnAccount: null, sweepOpts, usageEnvPairs: [], ws: { send: (m) => sent.push(JSON.parse(m)) }, id: 'sess-5', spawnCmd: 'claude', spawnArgs: [], spawnEnvPairs: [], spawnCwd: '/w' }));
    return { starts: !!out, code: sent[0] ? sent[0].code : null, ended: session._resumeSwept ? session._resumeSwept.pids : [], knows: ran.length === 1 && ran[0].includes(` ${t.program}:${t.program}00 `), sent };
  }, of = ({ starts: a, code, ended, knows }) => [a, code, ended, knows];
  const known = await starts('ladder'), unread = await starts('ladder-unread', { reads: false }), red = await starts('ladder-red', { reads: false, by: cutOf(LADDER, ', ...(known ? {} : { protectPids: null }) });', ' });', 'sweeps-unknowing') }), inside = await starts('ladder-inside', { says: (t) => `REFUSED:${t.program}:in-terminal\n` });
  ok(same(of(known), [true, null, ['4242'], true]), 'THE START ON THIS MACHINE: the program of an open terminal whose hooks never called is looked for first and handed to the sweep; another writer is ended as ever, and the start goes on', known);
  ok(same(of(inside), [false, 'resume-in-terminal', [], true]) && inside.sent[0].inId === 'sess-1' && inside.sent[0].reqId === 'r2' && /“Old” runs in the terminal “Pier window”/.test(inside.sent[0].message), '…one that runs in an open terminal is left running, and the start is refused in the words of that terminal', inside);
  ok(same(of(unread), [false, 'resume-writer-unproven', [], false]) && unread.sent[0].i18n.params.pid === '4242', '…where the programs of the open terminals cannot be read the sweep ends none: one that runs this conversation refuses the start, by its number', unread);
  ok(same(of(red), [true, null, ['4242'], false]), 'RED (the sweep is not told that it does not know them): that program is ended, and a second one starts on its conversation', red);
}
{
  // THE PAGE: the question before anything is closed or ended, and the two ways on
  const heard = { said: [], yes: true, asked: [], hub: null }, UTILS = "import { fetchJson, showConfirmDialog, showToast, stripCwdHostLabel } from './utils.js';", VIEW = 'src/lib/window-standing-view.js';
  globalThis.vsGoesOnPage = { fetchJson: async (u) => { heard.asked.push(u); return heard.hub; }, showConfirmDialog: async () => heard.yes, showToast: (m) => { heard.said.push(m); }, stripCwdHostLabel: (x) => x };
  const V = await import(pathToFileURL(MC.write(VIEW, anchored(read(VIEW), UTILS, 'const { fetchJson, showConfirmDialog, showToast, stripCwdHostLabel } = globalThis.vsGoesOnPage;', 'its page'), 'a-page')).href);
  const A = cid('a'), O = cid('o'), term = { backend: 'claude', status: 'live', webuiId: 'sess-1', webuiName: 'Pier window', webuiMode: 'terminal', cwd: '/w', standing: { is: 'other', named: O, why: 'older', was: null, late: true } }, unsure = { ...term, webuiId: 'sess-2', webuiName: 'Quay window', standing: { is: 'unknown', named: null, why: 'no-program', was: A, late: true } }, old = { backend: 'claude', status: 'stopped', sessionId: O, backendSessionId: O, name: 'Old', cwd: '/old' };
  const press = async (act, { ends = true, yes = true, hub = null, view = V } = {}) => {
    Object.assign(heard, { said: [], yes, asked: [], hub }); const o = { ended: [], opened: [], begun: [] }; let on = null; class App { } view.installWindowStanding(App);
    const p = Object.assign(new App(), { sidebar: { _allSessions: [term, unsure, old], _standRows: V.standRowsOf([term, unsure, old]), getCustomName: () => null }, sessions: new Map([['w-1', { sessionId: 'sess-1' }]]), wm: { windows: new Map([['w-1', {}]]) }, _openStartNow: () => 0, _reopenWin: (id) => ({ id, place: 'there' }), ws: { onGlobal: (f) => { on = f; }, offGlobal() { } },
      endConversation: (id) => { o.ended.push(id); on({ type: 'killed', sessionId: id, ok: ends }); }, resumeSession: (id, cwd, name, more) => { o.opened.push([id, cwd, name, more.fromWin || null, more.standingAsked]); }, createSession: (x) => { o.begun.push(x); } });
    o.answer = await act(p); for (let i = 0; i < 80 && (yes && !o.opened.length && !o.begun.length && !heard.said.some((m) => /not (?:terminated|opened)/.test(m))); i++) await new Promise((r) => setTimeout(r, 10)); return { ...o, said: heard.said.length, words: heard.said.slice(), asked: heard.asked.length };
  };
  const yes = await press((p) => p._terminalHolds({ id: O, name: 'Old' })), no = await press((p) => p._terminalHolds({ id: O, name: 'Old' }), { yes: false }), kept = await press((p) => p._terminalHolds({ id: O, name: 'Old' }), { ends: false }), mute = await press((p) => p._terminalHolds({ id: O, quiet: true }), { yes: false }), free = await press((p) => p._terminalHolds({ id: cid('z') }), { yes: false });
  ok(/“Old” runs in the terminal “Pier window”/.test(yes.answer) && same(yes.ended, ['sess-1']) && same(yes.opened, [[O, '/old', 'Old', 'w-1', true]]), 'A PRESS ON THE PAGE: said with its way on; the person agrees: that terminal ends, and the conversation opens in its place', yes);
  ok(same([no.ended, no.opened, mute.ended, mute.said, free.answer], [[], [], [], 0, '']) && kept.ended.length === 1 && kept.opened.length === 0 && kept.said === 1, '…not agreed, or asked by the page itself: nothing is ended; the terminal did not end: nothing is opened, and that is said; one no terminal runs is held by nothing', { no, kept, mute, free });
  const back = await press((p) => p._terminalHolds({ id: A, name: 'Harbour' }), { hub: { is: 'nobody', id: null, standing: { is: 'other', named: O, was: null } } }), may = await press((p) => p._terminalHolds({ id: A, name: 'Harbour' }), { hub: { is: 'nobody', id: null, standing: unsure.standing } });
  ok(/may still run this conversation/.test(back.answer) && back.asked === 1 && same(back.ended, []) && back.opened.length === 1 && same(may.ended, ['sess-2']) && may.opened.length === 1, 'one it may run: the hub looks once more first; that terminal has left it by now: it opens, and nothing is ended', { back, may });
  const anew = await press((p) => p._standingPress('sess-1', 'restart')), stays = await press((p) => p._standingPress('sess-1', 'restart'), { ends: false });
  ok(same(anew.ended, ['sess-1']) && same(anew.begun.map((x) => [x.startsOver, x.mode, x.winBounds, x.resume, x.resumeId]), [['sess-1', 'terminal', 'there', undefined, undefined]]) && stays.begun.length === 0, '«Restart» of such a terminal: it ends, and a new conversation begins in its place; it did not end: nothing begins', { anew, stays });
  // …pressed twice, and a restart that nobody pressed
  const pair = await press((p) => { p._standingPress('sess-1', 'restart'); return p._standingPress('sess-1', 'restart'); }), again = await press((p) => { p._terminalHolds({ id: O, name: 'Old' }); return p._standingPress('sess-1', 'open'); });
  const bare = await import(pathToFileURL(MC.write(VIEW, anchored(anchored(read(VIEW), UTILS, 'const { fetchJson, showConfirmDialog, showToast, stripCwdHostLabel } = globalThis.vsGoesOnPage;', 'its page'), "if (!on.has(webuiId)) { on.add(webuiId); return ''; }", "return '';", 'every-press'), 'b-page')).href), both = await press((p) => { p._standingPress('sess-1', 'restart'); return p._standingPress('sess-1', 'restart'); }, { view: bare });
  ok(same(pair.ended, ['sess-1']) && pair.begun.length === 1 && same(again.ended, ['sess-1']) && again.opened.length === 1 && same([pair, again, both].map((x) => x.words.filter((m) => /“Pier window” is being terminated already/.test(m)).length), [1, 1, 0]) && both.ended.length === 2, 'pressed twice, or by both of its ways: that terminal is ended once and one conversation follows; the second press is told that it is being terminated already. RED beside it: a page that heeds each press ends it twice', { pair, again, both });
  const row = { backend: 'claude', status: 'live', webuiId: 'sess-3', webuiMode: 'terminal' }, back1 = async (quiet, hub) => (await press((p) => p._restartId(row, A, { exact: true, quiet }), { yes: false, hub })).answer;
  ok(same([await back1(true, null), await back1(false, null), await back1(true, { is: 'none', id: A, standing: null }), await back1(true, { is: 'own', id: A, standing: null }), await back1(true, { is: 'nobody', id: null, standing: {} })], [null, A, A, A, null]), 'before a program is ended to be started again by an id: no answer now stops the pool\'s own restart, asked again at its next decision, and not a person\'s; one that keeps no lock is restarted as before');
  const one = await (await import('../src/lib/resume-pacer.js')).resumeAndWait({ resumeSession: () => ({ row: null, desk: null, terminalHolds: 'why' }), _pendingResumeWin: () => null }, { sessionId: O, cwd: '/w', name: 'Old', opts: {} });
  ok(one.how === 'refused' && one.msg.code === 'resume-in-terminal' && one.msg.error === 'why', '«RESUME ALL» counts it among those not resumed, with the reason', one);
}

console.log('— ⑩ OVER A RESTART OF THE HUB');
{
  /** the hub starts anew: the window from its record alone (boot-restore's own two rules), and one that asks which has heard no call yet */
  const again = (w, id) => { const s = w.active.get(id), m = JSON.parse(J(w.records.get(s.sockName))), t = { ...s, _nobody: null, _birthBind: null, _nextWaits: false, claudeSessionId: m.claudeSessionId || null, backendSessionId: m.backendSessionId || null, _begunId: m.begunId || null, _letGoThreads: m.letGoThreads || null, _letGoAt: m.letGoAt || null, name: m.name || s.name, _picks: m.picks || { saved: true }, _groupSeenAt: null, _groupSnap: null, _ctxSig: null };
    Object.assign(t, MEMBER.startBack(t, m), W.standingBack(t, m), { _startGave: STATED.startGaveOf(m.startGave) }); w.active.set(id, t); w.hubOn(); return t; };
  const w = world('restart'), s = w.open('sess-1', { gave: STATED_THERE }), A = idOf(s); await w.start('sess-1', A, 'startup'); await w.clk.pass(60000); const X = w.clears('sess-1'); await w.start('sess-1', X, 'clear'); w.pc.talk(X, { at: w.clk.now() + 20 }); await w.clk.pass(50);
  const t = again(w, 'sess-1'); w.ops.settleBirthGroups(); const before = [idOf(t) === X, t._nextWaits, w.listed(X).length]; await w.prompt('sess-1', X);
  ok(same(before, [true, true, 0]) && same(w.listed(X), ['Harbour', 'Lighthouse']) && same(w.saved(X), [null, 'The pier']), 'between a clear and the first word: what is owed waits for that word still, and is paid at it', { before, listed: w.listed(X), saved: w.saved(X) });
  const n = await nobody('restart-nobody'), u = again(n.w, 'sess-1'), p = await n.w.prompt('sess-1', n.O); await turn();
  ok(W.standsAt(u) === 'went-on' && u._nobody.named === n.O && p.includes(W.SENTENCE['went-on'].text) && same(n.w.tg.groupsForSession(n.w.ofWindow('sess-1')), []) && W.windowMayRun(n.w.active, n.O) !== null, 'a window that was nobody is nobody still: in no group, its agent told why, and the conversation it runs is not started beside it', { at: W.standsAt(u), p });
}

console.log('— ⑪ WHAT A PERSON LEFT ONE OUT OF GOES ALONG, A GRANT DOES NOT');
{
  // the hub's own store of the grants over a folder of its own: a profile for everybody but one, a profile for that one alone, a channel's notice taken off it, and an entry of the vault for everybody but it
  const GS = require('../src/server/grants-store.js'), GM = require('../src/grant-model.js'), VU = require('../src/server/vault-use-grants.js'), crypto = require('node:crypto');
  const WIDE = ['browser-profile', 'bp-wide'], OWN = ['browser-profile', 'bp-own'], NEWS = ['channel-watch', 'conversation:mail-1/c-1'], ENTRY = 'apikey:k9#main', conv = (key) => ({ kind: 'conversation', key }), ALL = { kind: 'everyone' };
  const book = (tag, A, { G = GS, vault = false } = {}) => {
    const dataDir = path.join(ROOT, tag, 'grants'), file = path.join(dataDir, 'grants.json'), v = { open: true, state: () => (v.open ? 'unlocked' : 'locked'), macOf: (label, body) => (v.open ? crypto.createHmac('sha256', 'a key of this suite').update(`${label}\n${body}`).digest('hex') : null) };
    fs.mkdirSync(dataDir, { recursive: true }); const b = { v, file, dataDir, log: [], now: null, open() { b.now = G.create({ dataDir, log: (l) => b.log.push(l) }); b.uses = VU.create({ grants: () => b.now, vault: v, dataDir }); b.now.markedBy?.('vault-use', b.uses.leaveOutMore); } }; b.open();
    b.laid = b.now.setMany([{ door: WIDE[0], resource: WIDE[1], to: [ALL], except: [conv(A)] }, { door: OWN[0], resource: OWN[1], to: [conv(A)], except: [] }, { door: NEWS[0], resource: NEWS[1], to: [], except: [], blocks: [{ key: `agent:${A}`, at: 5, by: 'user' }] }], 'user').ok && (!vault || b.uses.setRow(ENTRY, { to: [{ ...ALL, hosts: ['api.example.com'] }], except: [conv(A)] }, { reauthed: true }).ok);
    /** what conversation `c` has: the wide profile · the one of A alone · may it take that notice up again · the vault's entry */
    b.has = (c) => { const f = { conversationKeys: [c] }, at = (d) => { const r = GM.admits(b.now.rowsFor(...d), f); return r.ok ? 'in' : r.code; }; return [at(WIDE), at(OWN), !(b.now.rowsFor(...NEWS)[0]?.blocks || []).some((x) => x.key === `agent:${c}`), ...(vault ? [(b.uses.verdictFor(ENTRY, f, { hosts: ['api.example.com'], destinationKnown: true }) || {}).code || 'in'] : [])]; };
    b.onDisk = (c) => { try { return fs.readFileSync(file, 'utf8').includes(c); } catch { return false; } };
    return b;
  };
  const OUT = ['excepted', 'not_granted', false], STANDING = 'src/server/window-standing.js';
  /** a window whose first conversation is in that book, `how` its program goes on, and what stood when its next one's id was given out */
  const goes = async (tag, how, { HUBS, G, vault = false, before = null } = {}) => {
    let w = null, s = null, b = null; const moments = []; const along = (id, left, x) => { const r = SW.alongIn(() => b.now)(id, left, x); moments.push([idOf(s), W.nobodyOf(s) !== null, b.onDisk(x)]); return r; };
    w = world(tag, { along, ...(HUBS ? { HUBS } : {}) }); s = w.open('sess-1'); const A = idOf(s); b = book(tag, A, { G, vault }); await w.start('sess-1', A, 'startup'); await w.clk.pass(60000); await w.prompt('sess-1', A); if (before) await before(b, w, A);
    const next = async (mode = how) => { const c = idOf(s), x = cid('next'); if (mode === 'branch') { w.pc.talk(x, { at: w.clk.now(), parent: c }); await w.start('sess-1', x, 'fork'); await w.clk.pass(14); w.pc.lock(s.program, x, { since: w.clk.now() }); await w.clk.pass(40); } else { w.pc.lock(s.program, x, { since: w.clk.now() }); await w.start('sess-1', x, 'clear'); w.pc.talk(x, { at: w.clk.now() + 20 }); await w.clk.pass(3000); } return x; };
    const X = await quietly(() => next()); return { w, s, b, A, X, next, moments, own: idOf(s) === X };
  };
  for (const how of ['clear', 'branch']) {
    const g = await goes(`out-${how}`, how), r = await goes(`out-${how}-red`, how, { HUBS: cutOf(STANDING, '    if (!along(id, W.leftWith(n), x)) return false;', '', 'asked-of-nobody-' + how) });
    ok(g.b.laid && g.own && same(g.b.has(g.X), OUT) && same(g.moments, [[null, true, true]]), `a ${how}: the next one is left out of what everybody else may use, has none of the grants of the one before, and may not take up the notice a person took off that one; written on the disk while the window showed no id yet`, { has: g.b.has(g.X), moments: g.moments });
    ok(same(g.b.has(g.A), ['excepted', 'in', false]) && g.b.now.whoMayUse(...OWN).to.length === 1, `…and the one before keeps all it had, a ${how} later`, g.b.has(g.A));
    ok(r.own && same(r.b.has(r.X), ['in', 'not_granted', true]), `RED (the store is not asked at a ${how}): it may use what a person had left it out of`, r.b.has(r.X));
    const Y = await quietly(() => g.next('clear')); ok(idOf(g.s) === Y && same(g.b.has(Y), OUT), '…and so on: the one after that is left out as well', g.b.has(Y));
  }
  // an older one, left out itself, was brought back in between: what is begun after it is left out where that one was
  const via = await goes('out-via', 'clear', { before: async (b, w, A) => { const O = cid('old'); b.now.set(WIDE[0], WIDE[1], { to: [ALL], except: [conv(O)], removeExcept: [`conversation:${A}`] }, 'user'); w.pc.talk(O, { at: w.clk.now() - 9 * 86400000 }); await w.start('sess-1', O, 'resume'); await w.clk.pass(20); w.pc.lock(w.active.get('sess-1').program, O, { since: w.clk.now() }); await w.clk.pass(9000); await w.prompt('sess-1', O); } });
  ok(via.own && same(via.b.has(via.A)[0], 'in') && same(via.b.has(via.X), OUT), 'begun after an older one that a person had left out: left out as that one is, though the window\'s own one was not', { A: via.b.has(via.A), X: via.b.has(via.X) });
  // THE LIST HELD: it cannot be written, or not be read. The window is nobody until it can, whatever its program says; then the next call makes it the window's own, left out from its first moment
  const HOLDS = { 'not written': [(b) => { fs.renameSync(b.dataDir, b.dataDir + '-away'); fs.writeFileSync(b.dataDir, 'a file where the folder was'); }, (b) => { fs.rmSync(b.dataDir); fs.renameSync(b.dataDir + '-away', b.dataDir); }], 'not read': [(b) => { b.kept = fs.readFileSync(b.file); fs.writeFileSync(b.file, '{ torn'); b.open(); }, (b) => { fs.writeFileSync(b.file, b.kept); b.open(); }] };
  for (const [name, [holds, lifts]] of Object.entries(HOLDS)) {
    const g = await goes('held-' + name.replace(' ', '-'), 'clear', { before: holds }), said = await quietly(() => g.w.prompt('sess-1', g.X)); await quietly(() => g.w.clk.pass(61000)); const at = [idOf(g.s), W.standsAt(g.s), (W.nobodyOf(g.s) || {}).why, W.standingShown(g.s, g.w.clk.now()).is];
    lifts(g.b); await g.w.prompt('sess-1', g.X); const has = g.b.has(g.X);
    ok(!g.own && same(at, [null, 'went-on', 'left-out', 'other']) && told(said).length === 0 && idOf(g.s) === g.X && same(has, OUT), `the list could ${name}: the window is nobody, and no door opens to its program; at the first prompt after it can, it is the window's own, and left out`, { at, has, own: g.own });
  }
  const loose = await goes('held-red', 'clear', { before: HOLDS['not written'][0], HUBS: cutOf(STANDING, 'if (!along(id, W.leftWith(n), x)) return false;', 'along(id, W.leftWith(n), x);', 'goes-on-unwritten') }); HOLDS['not written'][1](loose.b);
  ok(loose.own && same(loose.b.has(loose.X), ['in', 'not_granted', true]), 'RED (the answer is not heard): it is the window\'s own all the same, and may use what a person had left it out of', loose.b.has(loose.X));
  // THE VAULT'S OWN ROWS carry its mark over every member and over who is left out: the vault writes them, marks them anew, and while it is locked nothing is written and the window waits
  const vk = await goes('vault', 'clear', { vault: true }), other = cid('other');
  ok(vk.b.laid && vk.own && same([vk.b.has(vk.X)[3], vk.b.has(vk.A)[3], vk.b.has(other)[3]], ['excepted', 'excepted', 'in']), 'an entry of the vault for everybody but that one: the next one is left out too, and the entry is everybody else\'s as before', { X: vk.b.has(vk.X), other: vk.b.has(other) });
  const lk = await goes('vault-locked', 'clear', { vault: true, before: (b) => { b.v.open = false; } }), shut = [idOf(lk.s), lk.b.now.rowsFor('vault-use', ENTRY)[0].except.length]; lk.b.v.open = true; await lk.w.prompt('sess-1', lk.X);
  ok(same(shut, [null, 1]) && idOf(lk.s) === lk.X && same([lk.b.has(lk.X)[3], lk.b.has(other)[3]], ['excepted', 'in']), '…a locked vault: nobody until it is unlocked, and left out then', { shut, X: lk.b.has(lk.X) });
  const plain = await goes('vault-red', 'clear', { vault: true, G: cutOf('src/server/grants-store.js', "      if (m.marked) marked.push({ door: r.door, resource: r.resource, except: m.row.except });\n      else changes.push(", '      changes.push(', 'over-the-marks') });
  ok(plain.own && plain.b.has(other)[3] !== 'in', 'RED (written past the vault): its marks no longer hold, and the entry is nobody\'s any more', plain.b.has(other));
}
SW.install(null); delete globalThis.vsGoesOnPage;
report();
