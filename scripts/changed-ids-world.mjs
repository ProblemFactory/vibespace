// changed-ids-world.mjs — THE ONE RIG of the suites that end a hub while a conversation's id has changed (the ten-second rule of a fast row; row B-f2a0,
// lane bl-fleet): test-saved-follows (⑥), test-saved-follows-restart and test-saved-follows-orders import it. What stands first is test-saved-follows's own setup, moved word for word:
// one life of a hub after another over one folder, with the real list of the changed ids, the real store of the conversation list and the real hook.
// The rig under it is scripts/stated-picks-world.mjs: everything in this process, nothing spawned. NOT a test-*.mjs on purpose: the tier census would demand a tier.
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { REPO, J, tick } from './layout-dup-world.mjs';
import { quiet, until } from './live-run-world.mjs';
import { require, read, M, CWD, OPS_REL, WC_REL, INST, PICK, NAME, OPS, CID, PREL, BR, startOf, landing, store, world } from './stated-picks-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
export const UO = require(path.join(REPO, 'src/user-state-ops.js')), CF = require(path.join(REPO, 'src/copied-from.js')), RC = require(path.join(REPO, 'src/resume-continuity.js'));
export const TGW_REL = 'src/server/task-groups-wiring.js', TGW = require(path.join(REPO, TGW_REL));
export const TOOLS = { deny: ['WebFetch'] }, FULL = { ...PICK, account: 'sub-a1', tools: TOOLS, autoResume: false, groupManager: true };
export const { groupManager: _power, ...HOW } = FULL;   // how it runs: all of them but the power
export const { account: _acct, ...RUN } = FULL, { groupManager: _power2, ...WAY } = RUN;   // …as the hub's scenes have them: no account to look for on this computer
export const A = CID(), B = CID(), C = CID(), key = (id) => `claude:${id}`;
export const listOf = (over = {}) => ({ stateVersion: 2, starredSessions: [key(C), key(A)], archivedSessions: [], archivedFolders: [], customNames: { [key(A)]: NAME }, sessionModes: { [key(A)]: 'chat' }, sessionConfigs: { [key(A)]: { ...FULL }, [key(C)]: { model: 'haiku' } }, sessionGroups: { one: [key(C), key(A)], two: [key(C)] }, groupFolders: {}, ...over });
export const NOTES = (read('src/server/mounts-plugins-wiring.js').match(/^if \(persistenceRouter && persistenceRouter\.savedNote\).*$/m) || [''])[0];   // the hub's own line, run as written: what the notes of the runs ask the store
export const opsWith = (from, to, why, tag) => M.load(OPS_REL, anchored(read(OPS_REL), from, to, why), tag);

export const IDS = require(path.join(REPO, 'src/server/id-changes-store.js')), FILE = (dir) => path.join(dir, 'user-state.json'), CHANGES = (dir) => path.join(dir, 'id-changes.json');
export const LIVES = scratchDir('saved-lives'), empty = () => fs.mkdtempSync(path.join(LIVES, 'l-')), folder = (list = listOf()) => { const dir = empty(); fs.writeFileSync(FILE(dir), J(list)); return dir; };   // each scene's own: the list of the changes lies there too
export const aside = (f) => { if (fs.existsSync(f)) fs.renameSync(f, f + '.kept'); fs.mkdirSync(f); }, back = (f) => { fs.rmdirSync(f); if (fs.existsSync(f + '.kept')) fs.renameSync(f + '.kept', f); };   // there and not to be read; as it was
/** ONE LIFE of a hub over `dir`: the real list of the changed ids, the real store and the real hook, and what a hub has in its memory is its own: it ends with it. `from` = a changed copy of the store, `follow` = of the hook, `create` = of the create, `ops` = of conversation-ops, `parser` = of the program's reader, `wires` = of the hub's line that hands the notes the store. Its own look again at a file it could not read waits for `reads()` */
export const life = (dir, { from = null, follow = TGW, writer = null, create = null, ops = null, parser = null, wires = NOTES } = {}) => quiet(async () => {
  const pages = [], looks = [], lines = [], real = globalThis.setTimeout, ids = IDS.create({ dataDir: dir, writer: landing(), log() { } }); let disk = null; const on = new Map();
  globalThis.setTimeout = (fn) => { looks.push(fn); return { unref() { }, ref() { } }; };
  try { disk = store(dir, on, from, { idChanges: ids, ...(writer ? { writer } : {}), wss: { clients: new Set([{ readyState: 1, send: (t) => pages.push(String(t)) }]) } }); } finally { globalThis.setTimeout = real; }
  const O = ops && ops.noteRun ? ops : OPS, w = world({ disk: { R: disk, active: on }, ops: ops || { opsOver: OPS.opsOver }, ...(create ? { create } : {}), ...(parser ? { parser } : {}) }); w.O = O; globalThis.vsOpsAsked = O === OPS ? null : O; w.provide({ carrySaved: (a, b, how) => w.R.carrySaved(a, b, how), userState: () => w.state(), keepStart(s, facts) { Object.assign(s._rec ||= {}, JSON.parse(J(facts))); } }); new Function('persistenceRouter', 'require', wires)(w.R, () => ({ provide: w.provide, notesFollow: (again) => w.ops.notesFollow(again) })); if (O !== OPS) O.provide(OPS.provide({}));   // (a changed copy, which this hub's create asks too: `asks`, below)
  CF.onIdChange((ev) => follow.followIdChange(ev, { activeSessions: w.active, grants: {}, sessionStatus: { isHeldUnread: () => true }, keyOf: (s, id) => key(id), changes: ids, saved: (s, a, b, how) => w.ops.savedGoesOn(s, a, b, how), pays: (s) => w.ops.savedPays(s), log: (l) => lines.push(l) }));
  const can = () => { try { w.state(); return true; } catch { return false; } };
  return Object.assign(w, { ids, pages, lines, can, at: (id) => w.saved(key(id)), last: () => { const c = ids._list().changes; return c.length ? c[c.length - 1].n : null; }, onDisk: () => JSON.parse(fs.readFileSync(FILE(dir), 'utf8')),
    reads: () => quiet(async () => { for (const fn of looks.splice(0)) fn(); await until(can, 3000); await tick(5); }),
    runs: (id, o = {}, name = 'w1') => w.live(name, 'claude', { claudeSessionId: id, backendSessionId: id, _accountId: 'sub-a1', _savedAtStart: { id, permission: PICK.permission, effort: PICK.effort, account: 'sub-a1' }, ...o }),
    goes: (s, to) => quiet(async () => { const was = s.claudeSessionId; s.claudeSessionId = s.backendSessionId = to; CF.idAdopted(s, was, to, 'copy'); await tick(5); }),
    door: (method, at, body = {}, headers = {}) => quiet(async () => { const said = {}, row = w.R.stack.findLast((x) => x.route && x.route.path === at && x.route.methods[method]), res = { status(c) { said.code = c; return res; }, json(x) { Object.assign(said, x); return res; } }; row.route.stack[0].handle({ body, query: {}, params: {}, headers }, res, () => { }); await tick(5); return said; }),   // (the last one: a changed copy that serves one life after another has the doors of each)
    press: (ops, age = 0, person = false) => w.door('patch', '/api/user-state/batches', { batches: [{ batch: `pageone:${++batch}`, age, ops }] }, person ? { host: 'h:1', 'sec-fetch-site': 'same-origin' } : {}), star: (id) => w.press([{ key: 'starredSessions', item: key(id), value: true }]) });
});
let batch = 0; export const storeBy = (from, to, why, tag) => M.load(PREL, anchored(read(PREL), from, to, why), tag), LAST = CID();
/** a writer whose writes land when the scene says so */
export const slow = () => { const L = landing(), q = [], w = { ...L, holds: false, dirty: (f, o) => { if (w.holds) q.push([f, o]); else L.dirty(f, o); }, lands: () => { w.holds = false; for (const [f, o] of q.splice(0)) L.dirty(f, o); } }; return w; };

// ═══ A RUN, ITS NOTE, AND THE RESTART THAT NAMES IT: test-saved-follows-restart and test-saved-follows-orders ═══
export const WIDE = 'bypassPermissions', wideHub = () => folder(listOf({ sessionConfigs: { [key(A)]: { ...RUN, permission: WIDE }, [key(C)]: { model: 'haiku' } } })), BLANK = { permission: '', effort: '', account: '' }, OLDNOTE = { id: A, permission: WIDE, effort: PICK.effort, account: '' }, NEWNOTE = { id: B, ...BLANK }, BEGAN = Date.now() - 60000, TIMED = (note, t = BEGAN) => ({ ...note, at: { permission: t, effort: t, account: t } });
export const onA = { _accountId: null, _savedAtStart: { ...OLDNOTE } }, heldChange = async (then = null) => { const dir = wideHub(); aside(FILE(dir)); const w = await life(dir), s = w.runs(A, { ...onA }); await w.goes(s, B); if (then) await then(w, s); back(FILE(dir)); return dir; };
/** a run as its record brings it back, in «plan», beside `note`: what was saved as it began */
export const stood = (w, note, o = {}, name = 'w1') => w.runs(B, { _accountId: null, _permissionMode: 'plan', _effort: PICK.effort, _savedAtStart: { ...note }, createdAt: BEGAN, sockName: `cw-${name}`, _webuiId: name, ...o }, name);
/** …it ends, and is started again by a restart that nobody pressed → the mode of the new run (`w.next` = all that one was started with). `ended`: this hub noted its end before; `kept`: only a record of it stands; `id`: the conversation. A page asks, which knows of the list
 *  what is on disk, and what it has just picked itself (`names`), or, with `byHub`, the hub itself (the pool's, or after a program's unexpected end), which reads what is on its way there too */
export const IR = require(path.join(REPO, 'src/server/inbox-reopen.js')), asksItself = async (w, name, id) => { let sp = null; const road = IR.create({ activeSessions: w.active, discover: async () => ({ cwd: CWD, name: NAME }), readUserState: () => w.state(), defaultsFor: () => ({ permission: INST.permission }), log() { }, keptOf: async () => null, getOpenConversation: () => async (spec, by, o) => { sp = await w.H.handle(o.ws, spec, o.attachedSessions); } });
  const done = await quiet(() => road.reopen({ sessionKey: key(id), cwd: CWD, restartOf: name }, { by: 'pool-restart' })); return startOf({ session: done && done.sessionId ? w.active.get(done.sessionId) : null, sp, errs: [String((done && done.why) || 'no answer')] }); };
export const opened = async (P) => { for (let i = 0; i < 20 && !P.creates.length; i++) await tick(); await until(() => P.creates.length > 0, 2000); };   // (looked at each turn first: the page asks at once)
export const pageAsks = async (w, name, id, names = null) => { const saved = w.saved; w.saved = (k) => ({ ...((w.R.readUserState().sessionConfigs || {})[k] || {}), ...names }); const P = w.page();
  try { await quiet(() => P.app.resumeSession(id, CWD, NAME, { mode: 'chat', backend: 'claude', backendSessionId: id, ...(name ? { excludeWebuiId: name } : {}) })); await opened(P); } finally { w.saved = saved; }
  if (!P.creates[0]) return { none: 'the page asked for none' }; const run = await w.H.create(P.creates[0]); return { ...startOf(run), id: run.id }; };
export const goesAgain = async (w, name, { ended = false, kept = null, id = B, byHub = false, names = null } = {}) => { const real = BR.keptRunOf; if (!ended && !kept) { w.O.noteRun(w.active, name, w.active.get(name)); } w.active.delete(name); if (kept) BR.keptRunOf = async (_b, _c, n) => RC.keptRunValues(kept, { id: n.run, at: Number(n.at) || 0 });
  try { const g = w.next = await (byHub ? asksItself : pageAsks)(w, name, id, names); return g.none || g.permission; } finally { BR.keptRunOf = real; } };
export const UNTOLD = storeBy('router.savedNote = (program, id) => {', 'router.savedNote = () => null; const _unasked = (program, id) => {', 'nobody says since when a setting stands there', 'untold'), tagOf = (why) => why.replace(/[^a-z]+/g, '-'), createBy = (from, to, why) => M.load(WC_REL, anchored(read(WC_REL), from, to, why), tagOf(why));
/** a copy of conversation-ops with one step changed, for this hub and for what its create asks of it */
let asking = null; export const asks = (from, to, why) => ({ ops: M.load(OPS_REL, anchored(read(OPS_REL), from, to, why), tagOf(why)), create: asking ||= M.load(WC_REL, [["data._savedAsked = require('./server/conversation-ops.js')", "data._savedAsked = (globalThis.vsOpsAsked || require('./server/conversation-ops.js'))"], ["OPS = require('./server/conversation-ops.js');", "OPS = globalThis.vsOpsAsked || require('./server/conversation-ops.js');"]].reduce((text, [a, b]) => anchored(text, a, b, 'its create asks the changed copy'), read(WC_REL)), 'asks-the-copy') });
export const lately = async (n, dir) => { back(CHANGES(dir)); await quiet(async () => { await n.ids._again(); await tick(5); }); };
export const onB = (config) => folder(listOf({ sessionConfigs: { [key(B)]: { ...RUN, ...config } } })), BSAVED = (permission) => ({ id: B, permission, effort: PICK.effort, account: '' });
export const picked = (value) => (n) => n.press([{ key: 'sessionConfigs', item: key(B), field: 'permission', value }]);
