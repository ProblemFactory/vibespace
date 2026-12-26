// restart-carry-world.mjs — THE ONE WORLD of test-restart-carry's three suites (the ten-second rule of a fast row, 主开发 r14146 / r15318; lane
// lg-providers, 2026-12-22): test-restart-carry (①–④, ⑥), test-restart-carry-picks (⑤) and test-restart-carry-newest (⑦) import it. Every line
// below is test-restart-carry's own setup, moved word for word: the page's doors, a press, the rule's changed copies, and ⑤'s `life` (a
// conversation of a person, started on what is saved then). The rig under it is scripts/live-run-world.mjs. Each suite builds its own scratch
// folders and copies at its load, in its own process. NOT a test-*.mjs on purpose: the tier census would demand a tier.
import { scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { REPO, J, loadLifecycle } from './layout-dup-world.mjs';
import { runWorld, quiet, until } from './live-run-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
export const say = console.log.bind(console), cry = console.error.bind(console);   // the suite's own lines; the hub's journal and the page's words are kept out of them (doors run side by side)
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
process.env.HOME = scratchHome('rcarry-home');   // the person's own ~/.claude and ~/.codex are never read
delete process.env.CODEX_HOME; delete process.env.CLAUDE_CONFIG_DIR;
const M = mutantCopies(path.basename(process.argv[1] || 'restart-carry', '.mjs').replace(/^test-/, ''), REPO);
const { BUF, CWD, ACCOUNTS, SUB, POOL, DEFAULTS, creator, flag, startOf, wsDoor, page: pageIn } = runWorld('rcarry');

// ── a page whose instance defaults are wider, on the real resume door; its create frames are kept, never answered ───────────────────
const CV = read('src/lib/chat-view.js'), MA = read('src/lib/manage-agents.js'), SL = read('src/lib/session-lifecycle.js');
const methodText = (src, head) => { const i = src.indexOf('\n  ' + head), j = src.indexOf('\n  }', i); if (i < 0 || j < 0) throw new Error('no method «' + head + '»'); return src.slice(i + 1, j + 4); };
const methods = (src, heads) => new Function('showToast', 't', `return ({\n${heads.map((h) => methodText(src, h)).join(',\n')}\n})`)(() => { }, (s) => s);
const CHAT = methods(CV, ['_restartWithPermission(mode) {', '_afterLiveCli(then) {', '_resendHeld() {', '_handBack() {', '_resendWaiting(at) {']);   // _resendHeld (row B-34bd): the re-send asks it first; no fork waits here, so it holds nothing
const AGENTS = methods(MA, ['_poolColdRestart(sess, poolId) {']);
const page = (install, door, rows, cfg = {}) => pageIn(install, door, rows, { cfg, app: { _poolColdRestart: AGENTS._poolColdRestart } });
const switchLine = (SL.match(/^\s+(const finish = \(\) => this\.resumeSession\(backendSessionId, cwd, name, \{ mode, backend, backendSessionId, accountId: acctVal, [^\n]*\}\);)$/m) || [])[1] || null;   // the billing switch's own tail, run as written
const switchTail = switchLine ? new Function('v', `with (v) { return function () { ${switchLine} finish(); }; }`) : null;
let seq = 0;
const CID = () => `ab5eed00-0000-4000-8000-${String(++seq).padStart(12, '0')}`;
const RUN = { permission: 'plan', effort: 'low', account: 'sub-a1', name: 'Given name' };   // what every ending run below had; nothing of it is saved with the conversation
const frameOf = (cid, o = {}) => ({ type: 'create', mode: 'chat', backend: 'claude', cwd: CWD, resume: true, resumeId: cid, reqId: 'r' + cid.slice(-4), permissionMode: RUN.permission, effort: RUN.effort, accountId: RUN.account, sessionName: RUN.name, ...o });

/** THE DOORS OF A PAGE: each ends the run (through the page's own kill) and starts the conversation again */
const viewOn = (P, run, cid, extra = {}) => Object.assign(Object.create(CHAT), { sessionId: run.id, app: P.app, ws: P.app.ws, winInfo: { id: 'win-none', name: 'Chat', _openSpec: { cwd: CWD, backendSessionId: cid } },
  _getSessionIds: () => ({ backend: 'claude', backendSessionId: cid, cwd: CWD }), _persistSessionConfig() { }, _ownsWindow: () => true, _waitingText: '', ...extra });
const DOORS = {
  'a restart in place': { press: (P, run) => P.app.restartConversationInPlace({ webuiId: run.id }) },
  'the billing switch': { press: (P, run, cid) => { P.app.killSession(run.id, cid);
    switchTail({ mode: 'chat', backend: 'claude', backendSessionId: cid, cwd: CWD, name: RUN.name, acctVal: 'sub-b2', hostId: undefined, winBounds: undefined, live: { webuiId: run.id }, persistOnSuccess: () => { }, at: null }).call(P.app); }, want: { account: 'sub-b2' } },
  'the pool\'s restart on a page': { press: (P, run, cid) => { P.app._poolColdRestart({ backend: 'claude', backendSessionId: cid, serverId: run.id, cwd: CWD, name: RUN.name, mode: 'chat' }, 'pool-p1'); }, first: { accountId: 'pool-p1' }, ran: { account: 'pool-p1' } },   // it names the pool the run is on (every list of the hub's holds that pool's own conversations)
  'the pool\'s move at a limit': { press: async (P, run, cid, door) => { await quiet(() => door.send({ type: 'kill', sessionId: run.id })); P.app._poolBoundRestart({ backend: 'claude', backendSessionId: cid, webuiId: run.id, restartOn: 'sub-b2' }); }, want: { account: 'sub-b2' } },   // the hub ended it (the move), the page starts it again
  'the sign-in card\'s re-send': { press: (P, run, cid) => { viewOn(P, run, cid, { _signinLive: true, _waitingText: 'hello' })._resendWaiting(null); }, first: { accountId: 'subscription' }, ran: { account: null }, want: { account: 'sub-b2' } },   // a run with NO account (this machine's own login, signed out): the login signed in on the card is the default account now (r15131)
  'a permission restart (its own mode stands)': { press: (P, run, cid) => { viewOn(P, run, cid)._restartWithPermission('acceptEdits'); }, want: { permission: 'acceptEdits' }, red: { permission: 'acceptEdits' } },
};
async function pressed(install, name, { creatorMod, door: doorMod, press = DOORS[name].press, first = DOORS[name].first || {}, cfg = {} } = {}) {
  const active = new Map(), H = creator(active, creatorMod), door = wsDoor(active, doorMod), cid = CID();
  const run = await H.create(frameOf(cid, first));
  if (!run.session) return { run, out: { none: 'the first run: ' + startOf(run).none } };
  const P = page(install, door, [{ status: 'live', webuiId: run.id, sessionId: cid, backendSessionId: cid, backend: 'claude', cwd: CWD, name: run.session.name, webuiMode: 'chat' }], cfg);
  await press(P, run, cid, door);
  await until(() => P.creates.length > 0 && !active.has(run.id));
  const frame = P.creates[0] || null;
  const again = frame ? await H.create(frame) : null;
  return { run, frame, again, kills: P.kills, stillLive: active.has(run.id), out: startOf(again) };
}
const wantOf = (o = {}) => ({ permission: RUN.permission, effort: RUN.effort, account: RUN.account, name: RUN.name, given: true, ...o });
const same = (a, b) => J(a) === J(b);

/** the real create over a changed compare of the rule (r15096); `tip` = the rule with none, as first read at 83ddc1287: the run's value, always */
const MOVED = '  const moved = (k) => !!r && !!now && (then ? now[k] !== then[k] : k !== \'permission\' && !!now[k]);', TAKES = "const { restartCarry, restartLine, savedAtStart } = require('./resume-continuity');";
const ruleBy = (from, to, tag) => M.load('src/ws-create.js', anchored(read('src/ws-create.js'), TAKES, `const { restartCarry, restartLine, savedAtStart } = require(${J(M.write('src/resume-continuity.js', anchored(read('src/resume-continuity.js'), from, to, tag), tag))});`, 'the create reads that rule'), tag);
const createBy = (rule, tag) => ruleBy(MOVED, rule, tag);
const OPUS = 'claude-opus-4-1', SON = 'claude-sonnet-4-5';   // a model a pool chose for its own account; the one saved with the conversation
const load = (src) => loadLifecycle(src, { real: ['../resume-continuity.js', '../model-providers.js', './stopped-why.js', '../saved-mode.js'] });   // the page's own reading of a saved effort and account, and its own word on a model's name: a stand-in's drops every one
const install = await load();

// ── ⑤'s and ⑦'s: a conversation of a person over several restarts ───────────────────────────────────────────────────────────────────
// `was` = saved with the conversation as the run began (so it started on it); `ran` = what the run is on as it ends; `now` = saved since
const WAS = { permission: 'bypassPermissions', effort: 'low', account: 'sub-a1' }, RAN = { permission: 'acceptEdits', effort: 'medium', account: 'pool-p1' }, NOW = { permission: 'plan', effort: 'high', account: 'sub-b2' };
const FIELD = { permission: '_permissionMode', effort: '_effort', account: '_accountId' }, KEYS = Object.keys(FIELD);
const of = (o) => (o.none ? o : Object.fromEntries(KEYS.map((k) => [k, o[k]])));
const rowOf = (run, cid) => [{ status: 'live', webuiId: run.id, sessionId: cid, backendSessionId: cid, backend: 'claude', cwd: CWD, name: RUN.name, webuiMode: 'chat' }];
/** a conversation of a person: started by the page's own resume on what is saved then; each `restart` is a press on a page of its own */
const life = async ({ inst = install, creatorMod, saved = WAS, over = {} } = {}) => {
  const active = new Map(), door = wsDoor(active), cid = CID(), cfg = { ...saved }, H = creator(active, creatorMod, over);
  const L = { cid, cfg, active, run: null, frame: null,
    take: async (P) => { await until(() => P.creates.length > 0 && !(L.run && active.has(L.run.id))); L.frame = P.creates[0] || null; L.run = L.frame ? await H.create(L.frame) : null; return of(startOf(L.run)); },
    open: async () => { const P = page(inst, door, [], cfg); P.app.resumeSession(cid, CWD, RUN.name, { mode: 'chat', backend: 'claude', backendSessionId: cid }); return L.take(P); },
    restart: async (press = DOORS['a restart in place'].press) => { const P = page(inst, door, rowOf(L.run, cid), cfg); await press(P, L.run, cid, door); return L.take(P); },
    runsOn: (o) => { for (const [k, v] of Object.entries(o)) L.run.session[FIELD[k]] = v; }, save: (o) => { Object.assign(cfg, o); } };
  L.first = await L.open();
  return L;
};
const POOLED = { ...WAS, account: 'pool-p1' };

export { REPO, J, quiet, until, noProcessPid, read, M, BUF, CWD, ACCOUNTS, SUB, POOL, DEFAULTS, creator, flag, startOf, wsDoor, CV, MA, SL, methodText, methods, AGENTS, page, switchTail, CID, RUN, frameOf, viewOn, DOORS, pressed,
  wantOf, same, ruleBy, createBy, OPUS, SON, load, install, WAS, RAN, NOW, KEYS, rowOf, life, POOLED };
