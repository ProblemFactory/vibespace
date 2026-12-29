#!/usr/bin/env node
// test-unpressed-start.mjs — A START THAT NOBODY PRESSED ENDS NO PROGRAM (row B-de11, 主开发 r16793, r18011; lane bl-design). Before a conversation is brought back, its machine is swept for another program that writes it:
// a person's press ends that program. An automation's own start (a key's `conversations.resume`) looks instead, on this machine, on a paired one and on one by ssh: whoever writes it lives on, and the start is
// refused by name, by the word `still_runs_there`. Where that look was not answered to its end, a person's start goes on with its warning, and an automation's asks for another moment.
// The REAL create, its three starts, the sweep's own runner and the hub's reopen; the machine is a stand-in with one program on it, which does what the text it is handed does. Nothing is spawned but sh, over the few lines of ⑦.
// So is the start that a page makes by itself after an unexpected end (①), however late it comes: its frame is the page's own (src/lib/session-lifecycle.js over scripts/live-run-world.mjs). And a start for what was sent to
// an ended conversation (a wake): it stays owed, and whoever sent it hears where it waits (⑤ ⑥; its conversation's change of id, an archive, the bill: scripts/test-wake-follows-conversation.mjs ⑩).
// (the text itself, over living programs: scripts/test-writer-sweep.mjs; the words the agent hears of it: scripts/test-conversation-resume.mjs)
// Run: node scripts/test-unpressed-start.mjs
import { anchored, scratchDir, scratchHome } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, J } from './layout-dup-world.mjs';
import { runWorld, quiet, until } from './live-run-world.mjs';
import { AGENTS, page as pageOf, load as loadPage, SL } from './restart-carry-world.mjs';   // the page's own doors that start a conversation again, and its two files' text
import { sweepLanding, spellWatch, parkSettled } from './lib/park-landing.mjs';   // the park's landing after each fired timer, one text for every suite of the deliverer
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), say = console.log.bind(console), cry = console.error.bind(console);
process.env.HOME = scratchHome('unpressed-home'); delete process.env.CLAUDE_CONFIG_DIR; delete process.env.CODEX_HOME;
const { pathToFileURL } = await import('node:url');
const { ok, report } = checker({ log: say, err: cry }), M = mutantCopies('unpressed-start', REPO), W = runWorld('unpressed'), { CWD } = W, DIR = scratchDir('unpressed-cfg');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), load = (f) => require(path.join(REPO, f)), same = (a, b) => J(a) === J(b);
/** that page, with its frames' own word for «nobody pressed this» (src/lib/late-focus.js): the stand-in there drops it, and each of its starts would read as a press */
const ITS_WORD = /^export (const itselfWord = .*)$/m.exec(read('src/lib/late-focus.js'))[1], pageBy = (text) => loadPage(`${anchored(text, 'asksByItself, itselfWord, owesAsk', 'asksByItself, owesAsk', 'the stand-in for that word')}\n${ITS_WORD}\n`), PAGE = await pageBy(SL);
const WC = 'src/ws-create.js', WSF = 'src/writer-sweep.js', LNF = 'src/spawn/line.js', IRF = 'src/server/inbox-reopen.js', WS = load(WSF), LN = load(LNF), IR = load(IRF);
let nth = 0; const CID = () => `ab5eed00-0000-4000-8000-${String(++nth).padStart(12, '0')}`;

const PID = '4321', LOOKS = 'kill() { [ "$1" = -0 ]';   // the words by which the sweep's text only looks
/** A MACHINE WITH ONE PROGRAM ON IT that writes the conversation asked for, and that VibeSpace did not start. A sweep ends it and names it; a look names it. `runs: false` = none is there · `cut` = the answer stops before its
 *  end, at that machine's own bound: it comes to whoever waits longer than that (as the client of a machine's agent does: src/agentd/client.js) · `mute` = the link breaks · `says` = the answer in place of that program's
 *  · `mark` = the run of VibeSpace's own that this program was started by, and outlived (the text judges it by its environment: scripts/test-writer-sweep.mjs, over living ones): a look that names that run ends it */
const machine = ({ runs = true, cut = false, mute = false, says = null, mark = null } = {}) => {
  const m = { lives: runs, sweeps: 0, looks: 0 };
  m.link = { helloInfo: () => ({ nicePath: '/usr/bin/nice', platform: 'linux' }), runCmd: async (_sh, a, o = {}) => {
    const text = String((a || [])[1] || ''); if (!text.includes('SWEPT:')) return { stdout: '' };
    if (mute) throw new Error('the link is gone');
    const look = text.startsWith(LOOKS), its = look && mark !== null && text.includes(`\nENDS='${mark}'\n`), names = says !== null ? says : m.lives ? `${its ? `ENDED:${PID}\n` : ''}SWEPT:${PID}\n` : ''; if (look) m.looks++; else m.sweeps++;
    if (says === null && (its || !look)) m.lives = false;
    if (cut && !(o.waitMs > o.timeoutMs)) throw new Error('no answer within its bound');
    return { timedOut: cut, stdout: names + (!cut && text.trimEnd().endsWith(`echo ${WS.SWEEP_END}`) ? `${WS.SWEEP_END}\n` : '') };
  } };
  return m;
};
const ROADS = { 'this machine': null, 'the laptop': { id: 'm-paired', name: 'the laptop', deviceId: 'm-paired', transport: 'dial' }, 'the big box': { id: 'm-ssh', name: 'the big box' } }, NAMES = Object.keys(ROADS), AFAR = NAMES.slice(1);
const KEY = { by: 'automation:k-1', byKey: true };
/** One conversation that has ended, on that machine (`on`), asked for by each of `asks`, all at once: a key or a reply through the hub's own reopen, or a page's press of Resume (`press`; `claims` = what its frame says of itself; `frame` = the whole frame, as a page made it) · `before` = what stands of it by then · `found` = the answer to the look for a run of VibeSpace's own there · `agentless` = this machine's own agent did not come up: only a plain shell is left · `fails` = it came up and answers no more: 'link' it is not reached, 'run' it does not run what it is handed, 'no' it refuses by name, 'none' it does (what a plain shell is asked is counted all the same) · `holds` = the answer to the look for a terminal that a paired machine holds · `teamStart` = it is a worker of a team, started under that team's line → { m, starts, says: [each one's answer], shells: how often a plain shell looked } */
async function bring(name, asks, { on = {}, create, reopen = IR, before = null, found = null, agentless = false, fails = null, holds = null, teamStart = null, accounts = null } = {}) {
  const host = ROADS[name], m = machine(on), active = new Map(), id = CID(); let starts = 0, shells = 0; if (before) before(id, active);
  const broken = () => Object.assign(new Error('no answer'), fails === 'no' ? { code: 'hub_act_denied' } : {}), over = agentless || fails ? { execFileAsync: async (c, a, o) => { shells++; const r = await m.link.runCmd(c, a, { timeoutMs: o.timeout, waitMs: o.timeout + 1 }); if (r.timedOut) throw Object.assign(new Error('Command failed'), { killed: true, signal: 'SIGTERM', stdout: r.stdout }); return r.stdout; } } : {};   // (cut at its bound it throws, with what came by then, as node's own does)
  const hosts = new Proxy({ get: (x) => (host && x === host.id ? host : null), list: () => (host ? [host] : []), held: () => false, findKeeperFor: async () => found, deviceBounded: async () => { if (agentless) throw new Error('its agent is not up'); if (fails === 'link' || fails === 'no') throw broken(); return fails === 'run' ? { ...m.link, runCmd: async () => { throw broken(); } } : m.link; }, connectedDevice: () => (agentless ? null : m.link), sshArgs: () => ['-o', 'BatchMode=yes', 'u@stand-in'], sshEnv: () => ({}) },
    { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? () => undefined : undefined) });
  const H = W.creator(active, create, { hosts, accounts, integrationEnabled: () => false, dialBridge: { ensure: async () => 41235, ...(holds ? { holds: { find: async () => holds } } : {}) }, agentdRemote: { lockedWhy: () => null, agentdDir: DIR, attachBundle: '/a/attach.js', ensureAgentdOnHost: async () => true }, ...over });
  const handle = async (ws, frame, att) => { if (await H.handle(ws, frame, att)) starts++; };
  const road = reopen.create({ activeSessions: active, discover: async () => ({ cwd: CWD, name: 'Its work', ...(host ? { hostId: host.id } : {}) }), keptOf: async () => null, log() { }, teamStart, getOpenConversation: () => async (spec, _by, o) => handle(o.ws, spec, o.attachedSessions) });
  const one = async (who) => {
    if (!who.press) { const r = await road.reopen({ sessionKey: `claude:${id}`, cwd: CWD }, who); return { ok: r.ok === true, code: r.code || null, why: r.why || '', told: null, look: r.look === true }; }
    const sent = []; await handle({ readyState: 1, _actBy: 'human:me', send: (t) => sent.push(JSON.parse(t)) }, who.frame ? { ...await who.frame(id), reqId: 'r1' } : { type: 'create', reqId: 'r1', backend: 'claude', mode: 'chat', cwd: CWD, resume: true, resumeId: id, ...(host ? { hostId: host.id } : {}), ...who.claims }, new Set());
    const no = sent.find((x) => x.type === 'error'), made = sent.find((x) => x.type === 'created') || {}; return { ok: !no && !!made.sessionId, code: no ? no.code || null : null, why: no ? String(no.message) : '', told: made.warning ? String(made.warning) : null, ended: made.swept ? made.swept.pids : null };
  };
  const says = await quiet(() => Promise.all(asks.map(one)));
  return { m, starts, says, shells };
}
const PRESS = { press: true };
/** …for one asker, in one line each: what was answered, whether that program lives, how many started */
const line = async (name, who, o) => { const r = await bring(name, [who], o), a = r.says[0]; return { ...a, lives: r.m.lives, starts: r.starts, sweeps: r.m.sweeps, looks: r.m.looks, shells: r.shells }; };
const each = async (who, o, names = NAMES) => Object.fromEntries(await names.reduce(async (all, n) => [...await all, [n, await line(n, who, o)]], Promise.resolve([])));
const every = (got, f) => Object.entries(got).every(([n, x]) => f(x, n));
/** a copy of the create whose three starts go by a changed copy of a file that each of them reads */
const createBy = (rel, asks, from, to, why) => {
  const tag = why.replace(/[^a-z]+/gi, '-'), at = M.write(rel, anchored(read(rel), from, to, why), tag); let index = read('src/spawn/index.js');
  for (const f of ['local', 'ssh', 'dial']) index = anchored(index, `require('./${f}')`, `require(${J(M.write(`src/spawn/${f}.js`, anchored(read(`src/spawn/${f}.js`), asks, `require(${J(at)})`, `${f}: ${why}`), `${f}-${tag}`))})`, `${f}: ${why}`);
  return M.load(WC, anchored(read(WC), "require('./spawn')", `require(${J(M.write('src/spawn/index.js', index, `starts-${tag}`))})`, why), `create-${tag}`);
};
/** …and one of whose three starts one is changed itself */
const startBy = (f, from, to, why) => { const rel = `src/spawn/${f}.js`, tag = why.replace(/[^a-z]+/gi, '-'); return M.load(WC, anchored(read(WC), "require('./spawn')", `require(${J(M.write('src/spawn/index.js', anchored(read('src/spawn/index.js'), `require('./${f}')`, `require(${J(M.write(rel, anchored(read(rel), from, to, why), tag))})`, why), `one-${tag}`))})`, why), `one-create-${tag}`); };

say('— ① A PROGRAM THAT VIBESPACE DOES NOT KNOW WRITES IT: an automation leaves it alive, a person\'s press ends it');
{
  const key = await each(KEY), WORDS = (n) => `a program that VibeSpace does not know runs this conversation on ${n} (process ${PID}), so nothing was ended and nothing started`;
  ok(every(key, (x, n) => !x.ok && x.code === 'still_runs_there' && x.why === WORDS(n) && x.lives && x.starts === 0 && x.looks === 1 && x.sweeps === 0), 'an automation\'s own resume, on this machine, on a paired one and on one by ssh: that program lives on, nothing starts, and the answer names it by its machine and its number', key);
  const ENDS = M.load(WC, anchored(read(WC), "sweepOpts: typedHere || require('./resume-line.js').endsNone(ws) || afterExit ?", 'sweepOpts: typedHere || afterExit ?', 'it sweeps as a press does'), 'key-ends'), red = await each(KEY, { create: ENDS });
  ok(every(red, (x) => x.ok && !x.lives && x.starts === 1 && x.sweeps === 1), 'RED, it sweeps as a person\'s press does: on each of the three that program is ended, with nobody asked, and the automation\'s chat starts in its place', red);
  const press = await each(PRESS), claims = await each({ press: true, claims: { _byKey: true } }), NOW = (x) => x.ok && !x.lives && x.starts === 1 && x.sweeps === 1 && x.looks === 0 && same(x.ended, [PID]);
  ok(every(press, NOW) && every(claims, NOW), '…a person\'s press of Resume ends it and says so, as before; also where its frame calls itself an automation\'s: that mark is the hub\'s own, never a field of a message', { press, claims });
  const none = await each(KEY, { on: { runs: false } });
  ok(every(none, (x) => x.ok && x.starts === 1 && x.looks === 1 && x.sweeps === 0), '…and where no other program writes it, the automation\'s start is as it was', none);
  // the restart after an unexpected end: the hub asks a page, whose frame says that it comes by itself, and what for. (Only this machine's chats are restarted so)
  const UX = load('src/server/unexpected-exit.js'), HERE = ['this machine'], DEAD = 'sess-died', QUIET = { log() { }, warn() { } };
  const died = (id, _active, o = {}) => { UX.install({ activeSessions: new Map(), clients: () => [{ readyState: 1, send() { } }], sessionKeyFor: () => null, log: QUIET, ...o }); UX.onExit({ mode: 'chat', backend: 'claude', claudeSessionId: id, backendSessionId: id, name: 'Its work', cwd: CWD, clients: new Map() }, DEAD, { code: 1 }, { midTurn: true }); if (!UX.asked(id)) throw new Error('NOT FORMED: a page was to be asked for that restart'); };
  /** a page of `inst` that makes one of its own starts of that conversation: → that page, with its frames as they went out (P.creates), how each was handed to the socket, and its answers */
  const onPage = (act, id, inst = PAGE) => { const P = pageOf(inst, W.wsDoor(new Map()), []); P.handed = []; P.app.killSession = (sid) => setImmediate(() => P.app.ws._told({ type: 'exited', sessionId: sid })); P.app.ws.request = (m, cb, o) => { if (m && m.type === 'create') { P.creates.push(JSON.parse(J(m))); P.handed.push({ cb, again: !!(o && o.resend) }); } return () => { }; }; act(P.app, { backend: 'claude', backendSessionId: id, serverId: DEAD, cwd: CWD, name: 'Its work', mode: 'chat' }); return P; };
  const frameBy = (act, inst) => ({ press: true, frame: async (id) => { const P = onPage(act, id, inst); await until(() => P.creates.length > 0); if (P.creates.length !== 1) throw new Error(`NOT FORMED: ${P.creates.length} frames of a page that was to send one`); return P.creates[0]; } });
  const RESPAWN = (app, s) => app._respawnAfterExit(s), BACK = frameBy(RESPAWN), MOVE = frameBy((app, s) => AGENTS._poolColdRestart.call(app, s, 'pool-p1')), EARLIER = { press: true, claims: { byItself: true } };   // …asked for by the hub · the pool's own restart · a page of the release before, whose frame says no more than this
  const again = await line(HERE[0], BACK, { before: died }), alone = await line(HERE[0], BACK, { before: died, on: { runs: false } }), unseen = await line(HERE[0], BACK, { before: died, on: { mute: true } }), earlier = await line(HERE[0], EARLIER, { before: died }), moved = await line(HERE[0], MOVE, { accounts: W.accounts });
  const LEFT = (x) => !x.ok && x.code === 'resume-writer-unproven' && x.why.startsWith(`Not resumed: pid ${PID} on this machine`) && x.lives && x.starts === 0 && x.sweeps === 0 && x.looks === 1, TOOK = (x) => x.ok && !x.lives && x.starts === 1 && x.sweeps === 1;
  ok(LEFT(again) && LEFT(earlier) && alone.ok && alone.starts === 1 && unseen.ok && unseen.starts === 1, 'a chat ended unexpectedly, and somebody runs its conversation by hand since: the restart that a page makes by itself ends nobody, and its window says who runs it (also from a page of the release before); where nobody does, or nobody could look, it starts', { again, earlier, alone, unseen });
  const REST = M.load(WC, anchored(read(WC), 'endsNone(ws) || afterExit ?', 'endsNone(ws) ?', 'the restart sweeps'), 'restart-sweeps'), swept = await line(HERE[0], BACK, { before: died, create: REST });
  ok(TOOK(swept) && TOOK(moved), 'RED, that restart sweeps as a press does: the program is ended with nobody asked. (A move to another account of the pool also comes by itself, and ends the run that it moves, as before)', { swept, moved });
  // …HOWEVER LATE IT COMES (主开发 r18161). The page slept, or its socket was down: by then the hub has given that restart up, and told the person to go on by hand; or the hub was started again, and never heard of it
  const GAVE_UP = (id) => { died(id, null, { landMs: 0 }); UX.tick(); if (UX.asked(id)) throw new Error('NOT FORMED: the hub was to have given it up'); }, ANEW = (id) => { died(id); UX.install(); };
  const late = [await line(HERE[0], BACK, { before: GAVE_UP }), await line(HERE[0], BACK, { before: ANEW })], MEMORY = M.load(WC, anchored(read(WC), '(data.afterExit === true || ', '(', 'the frame is not read'), 'by-memory-alone'), lateRed = [await line(HERE[0], BACK, { before: GAVE_UP, create: MEMORY }), await line(HERE[0], BACK, { before: ANEW, create: MEMORY })];
  const UNSAID = await pageBy(anchored(SL, '      afterExit: (byItself && afterExit) || undefined,', '', 'the page does not say it')), unsaid = await line(HERE[0], frameBy(RESPAWN, UNSAID), { before: ANEW });
  ok(late.every(LEFT) && lateRed.every(TOOK) && TOOK(unsaid), 'that restart comes after the hub gave it up, or to the next run of the hub: its own frame says what it is, and it ends nobody (RED twice: the hub goes by its memory of having asked, or the page does not say it, and whoever went on by hand is ended)', { late, lateRed, unsaid });
  // …and so does the frame that goes out again: over a socket that came back (the very same one, src/lib/ws.js), and at the unlock of a vault that it waited for
  const KEEPS = "import { onVaultFacts, vaultFacts } from './vault-unlock.js';", opened = async (from, to) => { const inst = await pageBy((from ? anchored : (t) => t)(SL.replace(new RegExp(`^${KEEPS.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}.*$`, 'm'), 'const onVaultFacts = (fn) => { globalThis.__unpressedVault = fn; return () => { }; }, vaultFacts = () => null;').replace(/^import \{ inTurn \} from '\.\/resume-pacer\.js';.*$/m, 'const inTurn = (fn) => fn();'), from, to, 'the wait forgets it')), id = CID(), P = onPage(RESPAWN, id, inst);
    P.handed[0].cb({ type: 'error', reqId: P.creates[0].reqId, code: 'vault_locked', cwd: CWD, message: 'its folder waits for the vault' }); const waits = P.creates.length; if (typeof globalThis.__unpressedVault !== 'function') throw new Error('NOT FORMED: that window was to wait for the unlock'); globalThis.__unpressedVault({ state: 'unlocked' }); await until(() => P.creates.length > 1); delete globalThis.__unpressedVault;
    return { again: P.handed[0].again, waits, says: P.creates.map((f) => [f.byItself, f.afterExit]), names: P.creates.map((f) => (f.restartOf || {}).run) }; };
  globalThis.__uiRows = { claude: { resumeResend: load('src/harnesses/claude.js').ui.resumeResend } };   // (whether its resume is sent again: the agent's own row, which the made-up page has none of)
  const unlocked = await opened(), forgets = await opened('const { onCreateResult: _r, onCreateEnd: _e, syncId: _s, winBounds: _w, recreateCwd: _c, ...asked } = createArgs;', 'const { onCreateResult: _r, onCreateEnd: _e, syncId: _s, winBounds: _w, recreateCwd: _c, afterExit: _x, ...asked } = createArgs;');
  delete globalThis.__uiRows;
  ok(unlocked.again && unlocked.waits === 1 && same(unlocked.says, [[true, true], [true, true]]) && same(unlocked.names, [DEAD, DEAD]) && same(forgets.says, [[true, true], [true, null]]), '…the page sends the same frame again where its socket came back, and the one it makes at the unlock says it too (RED: that one is a start by itself and no more)', { unlocked, forgets });
  // a person presses Resume while that restart is on its way: the press goes into its window. Refused beside that program, it is asked for once more, as the press it is
  const joined = async (inst, press = true) => { const id = CID(), P = onPage(RESPAWN, id, inst), win = P.app._pendingResumeWin('claude', id); if (!win) throw new Error('NOT FORMED: no window of a start on its way'); if (press) P.app.resumeSession(id, CWD, 'Its work', { mode: 'chat', backend: 'claude', backendSessionId: id });
    const one = P.creates.length; P.handed[0].cb({ type: 'error', reqId: P.creates[0].reqId, code: 'resume-writer-unproven', message: 'Not resumed' }); await until(() => P.creates.length > 1, press ? 3000 : 60); const f = P.creates[1] || null; return { one, n: P.creates.length, f: f && [f.byItself, f.afterExit, (f.restartOf || {}).run, (f.restartOf || {}).alone], x: f && await line(HERE[0], { press: true, frame: () => f }, {}) }; };
  const JOIN = "if (msg.code === 'resume-writer-unproven' && byItself && winInfo._joinedByPress && resumeId && !fork) {", met = await joined(PAGE), unmet = await joined(PAGE, false), metRed = await joined(await pageBy(anchored(SL, JOIN, 'if (false) {', 'the press takes that answer')));
  ok(met.one === 1 && met.n === 2 && same(met.f, [null, null, DEAD, null]) && TOOK(met.x) && unmet.n === 1 && metRed.one === 1 && metRed.n === 1, 'a person\'s press that joined it goes on as a press: asked anew, it ends that program; with nobody\'s press nothing is asked again (RED: the press takes the answer of a start that nobody pressed)', { met, unmet, metRed });
  // WHAT THE ENDED RUN ITSELF LEFT BEHIND is nobody's (主开发 r18161): its program lives on with nobody to talk to it, and bears that run's mark. That one goes, and the chat comes back
  const ITS = { mark: DEAD }, left = await line(HERE[0], BACK, { before: died, on: ITS }), other = await line(HERE[0], BACK, { before: died, on: { mark: 'sess-other' } }), byKey = await line(HERE[0], KEY, { on: ITS }), byOld = await line(HERE[0], EARLIER, { before: died, on: ITS });
  ok(left.ok && !left.lives && left.starts === 1 && left.looks === 1 && left.sweeps === 0 && same(left.ended, [PID]) && LEFT(other) && LEFT(byOld) && !byKey.ok && byKey.lives && byKey.starts === 0, 'the program that the ended run left behind is ended by that restart, which says so, and the chat comes back; one that another run started lives on; so does each where the start does not name that run (a key\'s, a page of the release before)', { left, other, byOld, byKey });
  const RUNS = (id, active) => { died(id); active.set(DEAD, { backend: 'claude', mode: 'chat', claudeSessionId: CID(), backendSessionId: CID(), name: 'Goes on' }); }, still = await line(HERE[0], BACK, { before: RUNS, on: ITS });
  const NAMELESS = M.load(WC, anchored(read(WC), '...(itsRun && !activeSessions.has(itsRun) ? { ends: itsRun } : {})', '', 'nobody names that run'), 'run-unnamed'), ANY = M.load(WC, anchored(read(WC), 'itsRun && !activeSessions.has(itsRun) ?', 'itsRun ?', 'a run that lives'), 'run-that-lives'), orphan = await line(HERE[0], BACK, { before: died, on: ITS, create: NAMELESS }), livesRed = await line(HERE[0], BACK, { before: RUNS, on: ITS, create: ANY });
  ok(LEFT(orphan) && LEFT(still) && livesRed.ok && !livesRed.lives, 'RED, that restart does not name the ended run: its own program refuses it, and the chat stays down until somebody presses. A run that lives still, as another conversation, is no ended one: nothing bearing its mark is touched (RED: it is)', { orphan, still, livesRed }); UX.install();
  // this machine's own agent did not come up at the boot: a plain shell looks
  const bare = await line(HERE[0], KEY, { agentless: true }), bareNone = await line(HERE[0], KEY, { agentless: true, on: { runs: false } }), barePress = await line(HERE[0], PRESS, { agentless: true });
  const DEAF = startBy('local', 'sweepWriters(lookBy(hosts, sweepOpts(null).look || c.empty, c.execFileAsync), null,', 'sweepWriters(hosts, null,', 'nobody looks'), deafKey = await line(HERE[0], KEY, { agentless: true, create: DEAF, on: { runs: false } });
  ok(!bare.ok && bare.code === 'still_runs_there' && bare.lives && bare.looks === 1 && bareNone.ok && bareNone.starts === 1 && barePress.ok && barePress.lives && barePress.sweeps === 0 && !deafKey.ok && deafKey.code === 'store_unread', 'this machine without its own agent: a plain shell looks for an automation, and a person\'s start is as ever, with no sweep (RED: nobody looks, and no automation resumes anything here until the next start of VibeSpace)', { bare, bareNone, barePress, deafKey });
  // …cut at its bound: whom it had ended by then is told all the same
  const CUT = { mark: DEAD, cut: true }, cutShell = await line(HERE[0], BACK, { before: died, agentless: true, on: CUT }), UNHEARD = startBy('local', 'if (e && e.signal) return { stdout: e.stdout, signal: e.signal }; throw e;', 'throw e;', 'what came by then is dropped'), cutRed = await line(HERE[0], BACK, { before: died, agentless: true, on: CUT, create: UNHEARD }); UX.install();
  ok(cutShell.ok && !cutShell.lives && same(cutShell.ended, [PID]) && cutRed.ok && !cutRed.lives && cutRed.ended === null, '…and where that shell was cut at its bound after it had ended what the run left behind, the page is told whom (RED: what came by then is dropped, and nobody hears of that end)', { cutShell, cutRed });
  // …or it came up, and answers no more: it is not reached, or it does not run what it is handed. The same plain shell looks. Not behind an answer that was cut, nor behind a refusal by name
  const gone = async (create) => { const out = {}; for (const fails of ['link', 'run']) out[fails] = [await line(HERE[0], KEY, { fails, create }), await line(HERE[0], KEY, { fails, create, on: { runs: false } })]; return out; }, GONE = (x) => Object.values(x).every(([runs, none]) => !runs.ok && runs.code === 'still_runs_there' && runs.lives && runs.shells === 1 && none.ok && none.starts === 1 && none.shells === 1);
  const cutHere = await line(HERE[0], KEY, { fails: 'none', on: { cut: true, says: '' } }), denied = await line(HERE[0], KEY, { fails: 'no' }), gonePress = await line(HERE[0], PRESS, { fails: 'link' }), went = await gone();
  ok(GONE(went) && !cutHere.ok && cutHere.code === 'store_unread' && cutHere.shells === 0 && !denied.ok && denied.shells === 0 && denied.starts === 0 && gonePress.ok && gonePress.lives && gonePress.shells === 0, 'its agent came up at the boot and answers no more: the plain shell looks then too; nobody is asked behind an answer that was cut, or behind a refusal by name; a person\'s start is as ever', { went, cutHere, denied, gonePress });
  const SILENT = startBy('local', 'if (refusedByName(e)) throw e; return then(); });', 'throw e; });', 'an agent that answers no more'), ASKS = startBy('local', 'if (refusedByName(e)) throw e; return then(); });', 'return then(); });', 'behind a refusal by name'), wentRed = await gone(SILENT), deniedRed = await line(HERE[0], KEY, { fails: 'no', create: ASKS, on: { runs: false } });
  ok(Object.values(wentRed).every((l) => l.every((x) => !x.ok && x.code === 'store_unread' && x.shells === 0)) && deniedRed.ok && deniedRed.shells === 1, 'RED twice: nobody looks until that agent answers again, and no automation resumes anything here; or a refusal by name is walked round by another road', { wentRed, deniedRed });
}

say('— ② ONE THAT NOBODY COULD JUDGE, and a sweep\'s answer for a person');
{
  const on = { says: `UNPROVEN:${PID}\n` }, key = await each(KEY, { on }), press = await each(PRESS, { on });
  ok(every(key, (x, n) => !x.ok && x.code === 'still_runs_there' && x.starts === 0 && x.why === `process ${PID} on ${n} may still write this conversation, and VibeSpace cannot tell, so nothing was ended and nothing started`), 'a record names a process and nobody can tell whether it is still that one: the automation hears just that', key);
  ok(every(press, (x) => !x.ok && x.code === 'resume-writer-unproven' && x.starts === 0 && x.why.includes('press Resume again')), '…and a person keeps the words that say what to do there', press);
  // …so does a terminal of this conversation that the machine itself holds, and that nobody could judge: the look for it goes before the sweep
  const HELD = { 'the laptop': { holds: { mayWrite: PID } }, 'the big box': { found: { all: [], terminals: { live: [], lost: [], unread: ['h-7'], noid: [], pids: { 'h-7': PID } } } } }, by = async (who, create = {}) => Object.fromEntries(await Promise.all(AFAR.map(async (n) => [n, await line(n, who, { ...HELD[n], create: create[n] })])));
  const SAID = (x, n) => !x.ok && x.code === 'still_runs_there' && x.starts === 0 && x.looks === 0 && x.why === `process ${PID} on ${n} may still write this conversation, and VibeSpace cannot tell, so nothing was ended and nothing started`, WAKES = { by: 'system:deliveries', endsNone: true, still: () => null };
  const heldKey = await by(KEY), heldWake = await by(WAKES), heldPress = await by(PRESS), FOR_A_PERSON = { 'the laptop': startBy('dial', 'strangerRefusal(ws, sweepBlock({ unproven: [k.mayWrite], look: data._typedHere }, at.machine))', 'sweepBlock({ unproven: [k.mayWrite], look: data._typedHere }, at.machine)', 'a person\'s words on a dial link'), 'the big box': createBy(LNF, "require('./line.js')", 'strangerRefusal(creator, sweepBlock({ unproven: [t.pids[dim]], look: data._typedHere }, at.machine))', 'sweepBlock({ unproven: [t.pids[dim]], look: data._typedHere }, at.machine)', 'a person\'s words by ssh') }, heldRed = await by(KEY, FOR_A_PERSON);
  ok(every(heldKey, SAID) && every(heldWake, SAID) && every(heldPress, (x) => !x.ok && x.code === 'resume-writer-unproven' && x.starts === 0 && x.why.includes('press Resume again')), 'a terminal that a machine holds, and that could not be judged: an automation hears its own words and a wake its code, by which it stays owed; a person hears the person\'s', { heldKey, heldWake, heldPress });
  ok(every(heldRed, (x) => !x.ok && x.code === null && x.why.includes('press Resume again')), 'RED, the words of a person for whoever asks: the automation is told to end that program and press again, and a wake has no code to wait by', heldRed);
}

say('— ③ A LOOK THAT WAS NOT ANSWERED TO ITS END is never «nobody writes there»');
{
  const cut = { runs: true, cut: true, says: '' }, key = await each(KEY, { on: cut }), press = await each(PRESS, { on: cut }), AGAIN = (x, n) => !x.ok && x.code === 'store_unread' && x.starts === 0 && x.why === `whether another program runs this conversation on ${n} could not be looked at just now, so nothing was ended and nothing started: ask again in a moment`;
  const WARNED = (x, n) => x.ok && x.starts === 1 && (AFAR.includes(n) ? String(x.told).startsWith(`Couldn’t verify no other process is writing this conversation on ${n}`) : x.told === null);   // (on this machine the hub's journal alone says it, as ever)
  ok(every(key, AGAIN), 'the answer was cut before its end: an automation starts nothing, and is told to ask again in a moment', key);
  ok(every(press, WARNED), '…a person\'s start goes on, with the warning in its window on another machine', press);
  const UNREAD = createBy(WSF, "require('../writer-sweep')", "if (new RegExp(`^${SWEEP_END}$`, 'm').test(String(out || '')) || sweepBlock(r)", 'if (true || sweepBlock(r)', 'its end is not asked for'), keyRed = await each(KEY, { on: cut, create: UNREAD }), pressRed = await each(PRESS, { on: cut, create: UNREAD }, AFAR);
  ok(every(keyRed, (x) => x.ok && x.starts === 1) && every(pressRed, (x) => x.ok && x.told === null), 'RED, the end of the answer is not asked for: half an answer is taken for «nobody writes there», and both start beside that program without a word', { keyRed, pressRed });
  const mute = await each(KEY, { on: { mute: true } }), mutePress = await each(PRESS, { on: { mute: true } });
  ok(every(mute, AGAIN) && every(mutePress, WARNED), 'the link broke: the same two answers', { mute, mutePress });
  const BLIND = createBy(LNF, "require('./line.js')", '(endsNone(creator) && require(', '(false && require(', 'it goes on unlooked'), blind = await each(KEY, { on: { mute: true }, create: BLIND });
  ok(every(blind, (x) => x.ok && x.starts === 1), 'RED, an automation goes on as a person does: it starts on each of the three though nobody could look, and the warning stands in a window that nobody reads', blind);
  // the look for a run of VibeSpace's own comes first, and can be the one that is not answered
  const SILENT = { found: { error: 'no answer' } }, first = await each(KEY, SILENT, AFAR), firstRed = await each(KEY, { ...SILENT, reopen: M.load(IRF, anchored(read(IRF), '(err.look === true || err.code === MUTE)', '(err.look === true)', 'the first look is not named'), 'first-look') }, AFAR);
  ok(every(first, (x) => !x.ok && x.code === 'store_unread' && x.look && x.starts === 0 && x.looks === 0) && every(firstRed, (x) => !x.ok && x.code === null), 'the look for a run of VibeSpace\'s own, which goes before it, had no answer: the same word for an automation (RED: a refusal with no word to go by)', { first, firstRed });
  // whose turn it is behind a cut, and behind a shell that never started
  const bySsh = async (by, answer, look = true) => { let asked = 0; const said = await quiet(() => by.sweepWriters({ deviceBounded: async () => ({ runCmd: async () => answer }), get: () => ({ id: 'm-ssh' }), sshArgs: () => [], sshEnv: () => ({}) }, 'm-ssh', CID(), { shq: (v) => `'${v}'`, sweep: () => 'true', look, rc: load('src/remote-command.js'), execFileAsync: async () => { asked++; return `${WS.SWEEP_END}\n`; } }).then((r) => `heard${r.swept.length ? ` with ${r.swept}` : ''}`, () => 'unheard')); return `${said}, ssh asked ${asked}`; };
  const DEAD = { stdout: '', code: 1 }, LATE = { stdout: '', timedOut: true }, ONCE = M.load(WSF, anchored(read(WSF), '!!(r && (r.timedOut || r.signal))', 'true', 'one is as good as cut'), 'as-good-as-cut'), roads = [await bySsh(WS, DEAD), await bySsh(WS, LATE), await bySsh(ONCE, DEAD)];
  ok(same(roads, ['heard, ssh asked 1', 'unheard, ssh asked 0', 'unheard, ssh asked 0']), 'a machine by ssh whose agent started no shell: ssh is asked; one whose answer was cut at its bound is not asked twice (RED: the first is taken for the second, and nobody looks)', roads);
  const HALF = { stdout: `SWEPT:${PID}\n`, timedOut: true }, FOR_ALL = M.load(WSF, anchored(read(WSF), '(look && e.cut)', 'e.cut', 'a press is cut short too'), 'press-cut-short'), FORGOT = M.load(WSF, anchored(read(WSF), "const before = e.swept || [],", 'const before = [],', 'the first road is forgotten'), 'first-road-forgotten'), sweeps = [await bySsh(WS, HALF, false), await bySsh(FOR_ALL, HALF, false), await bySsh(FORGOT, HALF, false)];
  ok(same(sweeps, [`heard with ${PID}, ssh asked 1`, 'unheard, ssh asked 0', 'heard, ssh asked 1']), '…a person\'s press gets that second road, as it always did, and whom the first had ended by then is told with it (RED twice: it goes on unswept; that end is told to nobody)', sweeps);
  // what came before the cut counts
  const half = { cut: true, says: `SWEPT:${PID}\n` }, named = await each(KEY, { on: half }), ended = await each(PRESS, { on: { cut: true } }, AFAR);
  ok(every(named, (x) => x.code === 'still_runs_there' && x.why.includes(PID) && x.starts === 0) && every(ended, (x, n) => WARNED(x, n) && !x.lives && same(x.ended, [PID])), '…a program that was named before the cut refuses the automation by its name, and one that a person\'s press had ended by then is told beside the warning', { named, ended });
  const HASTY = createBy(WSF, "require('../writer-sweep')", ' waitMs: timeoutMs + 5000,', '', 'it gives up with that machine'), hasty = await each(KEY, { on: half, create: HASTY }), hastyPress = await each(PRESS, { on: { cut: true }, create: HASTY }, AFAR);
  ok(every(hasty, (x) => x.code === 'store_unread') && every(hastyPress, (x) => x.ok && !x.lives && x.ended === null), 'RED, the hub waits no longer than that machine may take: what it named by then reaches nobody, and a program that was ended is told to nobody', { hasty, hastyPress });
}

say('— ④ A PERSON WHO ASKS FOR IT IN THE SAME MOMENT, a machine that lets nobody look, a program without a sweep');
{
  const REPLY = { by: 'human:me' }, both = async (reopen) => { const r = await bring('the laptop', [KEY, REPLY], { on: { cut: true, says: '' }, ...(reopen ? { reopen } : {}) }); return { key: r.says[0].code, reply: r.says[1].ok ? 'goes on' : r.says[1].code, starts: r.starts }; };
  const met = await both(), metRed = await both(M.load(IRF, anchored(read(IRF), ", require('../resume-line.js').LOOK_UNREAD].includes(r.code) || ", '].includes(r.code) || ', 'the reply takes that answer'), 'takes-that-answer'));
  ok(same(met, { key: 'store_unread', reply: 'goes on', starts: 1 }) && same(metRed, { key: 'store_unread', reply: 'store_unread', starts: 0 }), 'a person\'s reply that met the automation\'s start on its way asks for itself, and goes on as a person\'s does (RED: it takes the refusal that was the automation\'s)', { met, metRed });
  // …and the other way round: a wake that met a person's reply, which one that nobody could judge refuses for good: asked by itself it stays owed
  const WAKES = { by: 'system:deliveries', endsNone: true, still: () => null }, meets = async (reopen) => { const r = await bring('the laptop', [REPLY, WAKES], { on: { says: `UNPROVEN:${PID}\n` }, ...(reopen ? { reopen } : {}) }); return [...r.says.map((x) => x.code), r.m.looks]; };
  const wake = await meets(), wakeRed = await meets(M.load(IRF, anchored(read(IRF), ' || (endsNone && !r.ok && !r.code && r.created !== true)', '', 'the wake takes that answer'), 'wake-takes-that-answer'));
  ok(same(wake, [null, 'still_runs_there', 1]) && same(wakeRed, [null, null, 0]), 'a wake that met a person\'s reply on its way asks for itself behind that refusal, and has a code to wait by (RED: it takes the person\'s, which has none, and is over)', { wake, wakeRed });
  // what is saved for that conversation could not be read: no look at all, and the same code for a key; a person reads the sentence
  const UNREAD = { createWsCreateHandler: () => async (ws, f) => { ws.send(J({ type: 'error', reqId: f.reqId, code: 'store_unread', message: 'what is saved for it could not be read' })); } }, lists = async (reopen) => (await bring('this machine', [KEY], { create: UNREAD, ...(reopen ? { reopen } : {}) })).says[0], saved = await lists(), savedRed = await lists(M.load(IRF, anchored(read(IRF), 'if (err && byKey && err.code === require(\'../resume-line.js\').LOOK_UNREAD)', 'if (false)', 'its code is left out'), 'its-code-left-out'));
  ok(!saved.ok && saved.code === 'store_unread' && !saved.look && saved.why === 'what is saved for it could not be read' && savedRed.code === null, 'a list of VibeSpace\'s own that could not be read: a key hears that code too, and that it was no look (RED: a refusal with no word to go by)', { saved, savedRed });
  const HOST = ROADS['the laptop'], MARK = { _byKey: true }, denied = LN.lookUnheard(MARK, { backend: 'claude' }, HOST, Object.assign(new Error('no'), { code: 'hub_act_denied' })), gone = LN.lookUnheard(MARK, { backend: 'claude' }, HOST, new Error('no'));
  ok(!!denied && denied.code !== 'store_unread' && !/in a moment/.test(denied.message) && denied.hostId === HOST.id && !!gone && gone.code === 'store_unread', 'a machine whose own list lets nobody look is told by that name, and never as one to ask again in a moment', { denied, gone });
  const bare = ['claude', 'opencode'].map((backend) => [backend, load('src/resume-store.js').hasWriterSweep(backend), LN.lookUnheard(MARK, { backend }, HOST, new Error('no')) !== null]);
  ok(same(bare, [['claude', true, true], ['opencode', false, false]]) && LN.lookUnheard({}, { backend: 'claude' }, HOST, new Error('no')) === null, '…and an agent program that brings no sweep has nothing to look with: it is started as ever, and so is a person\'s', bare);
}

say('— ⑤ A START FOR WHAT WAS SENT TO AN ENDED CONVERSATION (a wake): it ends nobody either');
{
  const WAKE = { by: 'system:deliveries', endsNone: true, still: () => null }, wake = await each(WAKE), cut = await each(WAKE, { on: { cut: true, says: '' } });
  ok(every(wake, (x, n) => !x.ok && x.code === 'still_runs_there' && x.why.includes(`on ${n} (process ${PID})`) && x.lives && x.starts === 0 && x.looks === 1 && x.sweeps === 0) && every(cut, (x) => !x.ok && x.code === 'store_unread' && x.look && x.starts === 0), 'a program that VibeSpace does not know runs it: on each of the three it lives on and nothing starts; nor where the look was cut before its end', { wake, cut });
  const UNSAID = M.load(IRF, anchored(read(IRF), '_endsNone: endsNone, frames,', 'frames,', 'the reopen does not say it'), 'wake-unsaid'), red = await each(WAKE, { reopen: UNSAID });
  ok(every(red, (x) => x.ok && !x.lives && x.starts === 1), 'RED, the reopen does not hand that on: on each of the three that program is ended for a message', red);
  const REPLY = { by: 'human:me' }, met = await bring('the laptop', [WAKE, REPLY]);
  ok(met.says[0].code === 'still_runs_there' && met.says[1].ok && met.starts === 1 && !met.m.lives, '…a person\'s reply that met it on its way asks for itself, and is a person\'s press', met.says);
  // a member of a team goes on as a key's run whoever starts it: that mark alone says nothing of who asks
  const TEAM = { teamStart: async () => ({ ok: true, mode: 'default' }) }, HERE = ['this machine'], ofTeam = async (o) => [(await each(REPLY, { ...TEAM, ...o }, HERE))[HERE[0]], (await each(WAKE, { ...TEAM, ...o }, HERE))[HERE[0]]];
  const BYMARK = M.load(IRF, anchored(read(IRF), '_endsNone: endsNone, frames,', '...(endsNone ? { _endsNone: true } : {}), frames,', 'the mark of a key\'s run answers for a reply'), 'reply-as-a-key'), t = await ofTeam(), tRed = await ofTeam({ reopen: BYMARK });
  ok(t[0].ok && !t[0].lives && t[0].starts === 1 && t[1].code === 'still_runs_there' && t[1].lives && t[1].starts === 0, 'a member of a team: a person\'s reply to it is a person\'s press, a wake ends nobody', t);
  ok(!tRed[0].ok && tRed[0].lives && tRed[0].starts === 0, 'RED (it is read by the mark of a key\'s run): a person\'s reply to a member is refused as an automation\'s start', tRed);
  // the wakes' own road: it asks for such a start, gives its claim on the words back, and stays owed
  const DWF = 'src/server/delivery-wake.js', road = async (by, no) => {
    const claims = [], asked = [], o = by.create({ resumeLine: load('src/server/resume-line.js').createResumeLine({ start: (e) => e.payload.run(e), log() { } }), getStashHandover: () => ({ heldWhyOfWake: () => null, claimForWake: () => { claims.push('claimed'); return { ok: true }; }, releaseWake: () => { claims.push('given back'); } }), log() { },
      seams: { keyOf: (c) => ({ sessionKey: 'claude:' + c }), factsOf: async () => ({ goal: 'none', timerMark: null, queue: 0, mode: 'chat', cwd: '/w', hostId: null, kept: true, stopReason: 'dead-socket-at-boot', stoppedAt: 5 }), isArchived: () => false, rowOf: () => ({ headless: true, resumeContinues: 'goal' }), reopen: async (_i, how) => { asked.push(how.endsNone); return { ok: false, ...no }; } },
      spendGuard: { authorize: () => ({ ok: true }) }, identityOf: () => ({ key: 'slot-1', name: 'Personal' }), quotaVerdictFor: () => ({ usable: true }), usageCacheKeyFor: () => 'k-1' });
    const r = await o.onEndedWake(CID(), { id: 'e-1', producer: 'jobs', spendReason: 'job-notification', meta: { jobId: 'jb-1', jobName: 'nightly' } });
    return [r.outcome, r.code || 'no word', r.outside || 'not outside', claims.join(), asked.join()].join(' · ');
  };
  const NO = [{ code: 'still_runs_there', why: 'it runs there' }, { code: 'store_unread', look: true, why: 'nobody could look' }, { code: 'store_unread', why: 'its saved settings cannot be read yet' }], says = [], ENDED = M.load(DWF, anchored(read(DWF), 'if (r && r.ok === false && (r.code === STILL_RUNS || r.look === true)) {', 'if (false) {', 'that wake is over'), 'wake-over');
  for (const by of [load(DWF), ENDED]) for (const no of NO) says.push(await road(by, no));
  const OVER = 'failed · no word · not outside · claimed,given back · true';
  ok(same(says, ['held · still_runs_there · still_runs_there · claimed,given back · true', 'held · store_unread · look_unheard · claimed,given back · true', OVER, OVER, OVER, OVER]), 'the wake that meets either stays owed, and its claim on the words is given back; the word of the second is also said of a list of VibeSpace\'s own, which is no look (RED: it is over, and nothing asks again)', says);
}

say('— ⑥ …AND WHAT WAS SENT WAITS: asked again at a slowing pace, told on its row and to each agent whose message it is');
{
  const DV = 'src/server/conversation-deliver.js', real = load(DV), WHY = `a program that VibeSpace does not know runs this conversation on the laptop (process ${PID}), so nothing was ended and nothing started`;
  const { waitingWords } = await import(pathToFileURL(path.join(REPO, 'src/lib/wake-grant-rows.js')).href), T0 = 1_800_000_000_000, OLD = CID(), FROM = CID(), LATER = CID(), AWAY = CID(), HOST = { id: 'm-paired', name: 'the laptop', transport: 'dial' };
  /** THE PARK OF THE MESSAGES FOR AN ENDED CONVERSATION, by its own clock, whose start is refused so each time (`word`: how, by the number of the refusal; an object = another answer of that start) until `D.stands` is false. Its messages come from agents and lie in
   *  their group: nothing waits under the ended conversation's own name. `far` = it is a paired machine's, whose word «it ended here» is no longer fresh · `dir`, `now` = the next run of the hub over the same files */
  const desk = (tag, by = real, { word = () => 'still_runs_there', dir = scratchDir(`unpressed-${tag}`), now = T0 } = {}) => {
    const k = { now, timers: [] }, at = [], logs = [], spells = spellWatch(logs), live = new Map(), D = { at, dir, stands: true, far: false, start: now };
    D.runs = (cid, name) => live.set(`sess-${cid.slice(-3)}`, { backend: 'claude', mode: 'chat', claudeSessionId: cid, backendSessionId: cid, name }); D.runs(FROM, 'Pier');
    const E = D.E = by.create({ dataDir: dir, activeSessions: live, serverSetting: () => undefined, log: (...a) => { logs.push(a.join(' ')); }, renderBatch: load('src/agent-routes.js').renderMsgStash, getHosts: () => (D.far ? { get: () => HOST, list: () => [HOST], held: () => false } : null), getConvIndex: () => ({ ownerHost: (cid) => (D.far && cid === OLD ? HOST.id : null) }), emitPeerCard: () => true, authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: 'h1' } }), noteSpend() { }, releaseSpend() { },
      peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: true }), postChannelEvent: async () => ({ ok: false }) },
      retryClock: { now: () => k.now, setTimeout: (fn, ms) => { const t = { at: k.now + Math.max(0, ms), fn }; k.timers.push(t); return t; }, clearTimeout: (t) => { const i = k.timers.indexOf(t); if (i >= 0) k.timers.splice(i, 1); } } });
    const view = load('src/server/stash-handover.js').create({ activeSessions: live, getDeliver: () => E, renderMsgStash: load('src/agent-routes.js').renderMsgStash, renderNotifStash: () => '', debounceMs: 5, log: { log() { }, warn() { } }, now: () => k.now, dataDir: dir });
    const turns = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
    D.pass = async (min) => { const end = k.now + min * 60000; for (let fired = 0; ; fired++) { if (fired > 2000) throw new Error('the park re-arms its clock without end'); const t = k.timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!t) break; k.timers.splice(k.timers.indexOf(t), 1); k.now = Math.max(k.now, t.at); t.fn(); await sweepLanding(E, path.join(dir, 'msg-retry.json'), spells, { what: 'the paces of ⑥' }); await turns(6); } k.now = end; return D; };
    E.registerEndedWake(async () => { at.push(Math.round((k.now - D.start) / 60000)); const w = word(at.length); return D.stands ? (typeof w === 'object' ? w : { ok: false, outcome: 'held', code: 'the start\'s own', outside: w, why: WHY }) : { ok: true, outcome: 'delivered', sessionId: 'sess-8' }; });
    D.send = (from, name = 'Pier') => E.parkEndedWake(OLD, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: `${name} · crew`, sender: from, reason: 'a message with a wake', meta: { gid: 'g-1', at: k.now, why: 'wake', memberName: 'Old' } });
    D.told = (cid) => E.stashPeek(cid).map((x) => x.text); D.owed = () => E.endedEntries(OLD).length; D.row = () => { const w = view.waitingAll()[OLD]; return w ? waitingWords(w) : 'nothing'; };
    D.stop = async () => { await parkSettled(E, path.join(dir, 'msg-retry.json')); await E.whenRetryOnDisk({ timeoutMs: 30000 }); E.closeRetries(); return { dir, now: k.now }; };
    return D;
  };
  const gapsOf = (D) => D.at.map((m, i) => m - (i ? D.at[i - 1] : 0)).slice(1), cut = (from, to, why) => M.load(DV, anchored(read(DV), from, to, why), why.replace(/[^a-z]+/gi, '-'));
  const TAIL = 'Your message is kept for its next turn. VibeSpace looks again by itself from time to time.', HEAD = 'The conversation your message was to wake (Old) was not started:', RUNS = `${HEAD} a program that VibeSpace does not know runs it, or may, and a wake ends no program. ${TAIL}`, UNSEEN = `${HEAD} whether another program runs it could not be looked at just now. ${TAIL}`;
  const ROW = 'not resumed for what was sent to it: a program that VibeSpace does not know runs it, or may — VibeSpace looks again by itself';

  const ends = desk('ends'); ends.send(FROM); await ends.pass(60); const hour = [ends.at.length, ...gapsOf(ends)], rowThen = ends.row(), toldThen = ends.told(FROM); ends.stands = false; await ends.pass(31);
  ok(hour[0] === 4 && hour[1] >= 5 && hour[2] >= 15 && hour[3] >= 30 && ends.at.length === 5 && ends.owed() === 0 && ends.row() === 'nothing', 'asked again after five minutes, fifteen, then thirty; that program has ended: the next of them starts it', { hour, at: ends.at, row: ends.row() });
  ok(same(toldThen, [RUNS]) && rowThen === ROW, 'the agent whose message it is hears once where it waits, on its own next turn, and the conversation\'s row says why nothing started it, though nothing waits under its own name', { toldThen, rowThen });
  // …a look that nobody answered is said as that; and where a later start meets no such program, but an open terminal, the row says it no more
  const dim = desk('dim', real, { word: () => 'look_unheard' }); dim.send(FROM); await dim.pass(1);
  const IN_A_WINDOW = { ok: false, outcome: 'held', code: 'in-terminal', why: 'an open terminal may be running it' }, turned = async (tag, by) => { const D = desk(tag, by, { word: (n) => (n === 1 ? 'still_runs_there' : IN_A_WINDOW) }); D.send(FROM); await D.pass(1); const was = D.row(); await D.pass(9); return [was, D.at.length, D.row(), D.owed()]; };
  const turn = await turned('turn'), turnRed = await turned('turn-red', cut("if (e.outside && !(r && (r.outside || r.outcome === 'again'))) delete e.outside;", '', 'its row says it on'));
  ok(dim.row() === 'not resumed for what was sent to it: whether another program runs it could not be looked at — VibeSpace looks again by itself' && same(turn, [ROW, 2, 'nothing', 1]) && same(turnRed, [ROW, 2, ROW, 1]), 'its row says a look that nobody answered as that; a later start that met an open terminal in its place takes the sentence of the unknown program away (RED: the row goes on naming a program that is gone)', { dim: dim.row(), turn, turnRed });
  // row B-5418: whether it is a member of a team cannot be told now: that is no end of the wake either, and its row says it; each minute it is asked again
  const UNREAD = { ok: false, outcome: 'held', code: 'held', team: true, why: 'the Task Groups are not read yet' }, dimly = async (tag, by) => { const D = desk(tag, by, { word: () => UNREAD }); D.send(FROM); await D.pass(3); const was = [D.row(), D.owed(), D.at.length > 2]; D.stands = false; await D.pass(2); return [...was, D.row(), D.owed()]; };
  const team = await dimly('team'), teamRed = await dimly('team-red', cut(' : r.team ? { team: true } : [', ' : [', 'nobody says why it waits'));
  ok(same(team, ['not resumed for what was sent to it: VibeSpace cannot tell yet what it may do in its team — VibeSpace looks again by itself', 1, true, 'nothing', 0]) && same(teamRed, ['nothing', 1, true, 'nothing', 0]), 'whether it is a member of a team is not known now: its row says so while it is asked again, and no more once it has started (RED: it waits, and nobody can see why)', { team, teamRed });
  const back = desk('back'); back.send(FROM); await back.pass(60); back.runs(OLD, 'Old'); await back.pass(2);
  ok(back.at.length === 4 && back.owed() === 0 && back.row() === 'nothing', 'a person brought it back meanwhile: its next turn carries the words within the minute, and nothing more is asked', { at: back.at, owed: back.owed() });
  const rush = desk('rush', cut('{ terminal: true } : r.outside ? tookByStart(e, r) :', '{ terminal: true } : r.outside ? {} :', 'a whole start each minute')); rush.send(FROM); await rush.pass(60);
  const stays = desk('stays', cut('if (w.outside) return !localSessionFor(cid); if (w.away)', 'if (w.outside) return true; if (w.away)', 'its return is not seen')); stays.send(FROM); await stays.pass(60); stays.runs(OLD, 'Old'); await stays.pass(2);
  ok(rush.at.length > 16 && stays.owed() === 1, 'RED twice: a whole start each minute; the words wait on for up to half an hour though the conversation is back', { rush: rush.at.length, stays: stays.owed() });

  // a paired machine's word that it ended is fresh for ten minutes; behind them it may run, for all that anybody knows
  const farOff = async (tag, by) => { const D = desk(tag, by); D.send(FROM); await D.pass(1); D.far = true; await D.pass(59); const r = { asked: D.at.length, owed: D.owed(), row: D.row() }; D.stands = false; await D.pass(31); return { ...r, then: D.at.length }; };
  const far = await farOff('far'), farRed = await farOff('far-red', cut('(ends.some((x) => x.outside) ? !!localSessionFor(cid) : runs || liveForWake(cid))', 'liveForWake(cid)', 'it may run there'));
  ok(same(far, { asked: 4, owed: 1, row: ROW, then: 5 }) && farRed.asked === 1 && farRed.owed === 0, 'on a paired machine it stays owed behind those ten minutes too (RED: it is over as «it runs», in silence, and nobody carries the words)', { far, farRed });

  // the next run of the hub
  const over = async (tag, by) => { const A = desk(tag, by); A.send(FROM); await A.pass(7); const asked = A.at.length, B = desk(tag, by, await A.stop()), row = B.row(); await B.pass(3); const soon = B.at.length; await B.pass(60); return { asked, row, soon, on: B.at.length > 0, told: B.told(FROM) }; };
  const next = await over('next'), nextRed = await over('next-red', cut('e.outside = String(r.outside);', "Object.defineProperty(e, 'outside', { value: String(r.outside), configurable: true, writable: true });", 'in memory alone'));
  ok(next.asked === 2 && next.row === ROW && next.soon === 0 && next.on && same(next.told, [RUNS]) && nextRed.row === 'nothing', 'a restart of VibeSpace keeps the row\'s reason, the pace, and who was told (RED: the reason in memory alone, the row says nothing)', { next, nextRed });

  // each agent, once a cause
  const crew = async (tag, by) => { const D = desk(tag, by, { word: (n) => (n === 2 ? 'look_unheard' : 'still_runs_there') }); D.send(FROM); D.send(AWAY, 'Quill'); await D.pass(10); D.runs(LATER, 'Reed'); D.send(LATER, 'Reed'); const atOnce = D.told(LATER); D.runs(AWAY, 'Quill'); await D.pass(80); return { asked: D.at.length, first: D.told(FROM), atOnce, later: D.told(LATER), away: D.told(AWAY) }; };
  const all = await crew('crew'), dumb = await crew('dumb', cut('if (r.outside) outsideSaid(e, r); handRetry();', 'handRetry();', 'nobody is told')), chatty = await crew('chatty', cut('(x) => !(told[x] || []).includes(e.outside)', '() => true', 'told at each refusal')), deaf = await crew('deaf', cut('      if (same.outside) tellOutside(same);', '      ', 'who joins is not told'));
  ok(all.asked === 5 && same(all.first, [RUNS, UNSEEN]) && same(all.atOnce, [UNSEEN]) && same(all.later, [UNSEEN, RUNS]) && same(all.away, [RUNS]), 'who sent it hears each cause once; one whose message joins it hears at once; one that did not run then hears at the next refusal', all);
  ok(dumb.first.length + dumb.later.length + dumb.away.length === 0 && chatty.first.length > all.first.length && deaf.atOnce.length === 0, 'RED three times: nobody is told; the same word again at each refusal; who joins learns nothing', { dumb, chatty: chatty.first.length, deaf: deaf.atOnce });
}

say('— ⑦ WHAT ONLY NAMES A CODEX RESUME ON ITS COMMAND LINE writes nothing, and refuses no automation\'s start');
{
  // the lines of the sweep's own text that pick by the command line, run by sh over each of these; the kill replaced by a word
  const { execFileSync } = await import('node:child_process'), ID = '0a1b2c3d-0000-4000-8000-00000000000c', shq = (v) => `'${String(v).replace(/'/g, `'\\''`)}'`, text = load('src/harnesses/codex.js').store.writerSweep(ID, shq, {});
  const legs = (text.match(/^ {2}case "\$args" in \*"CODEX_WEBUI_RESUME_ID=[\s\S]*?^ {2}case "\$args" in \*codex\*resume\*.*$/m) || [''])[0], SKIPS = (legs.match(/^ {2}case "\$\{args%% \*\}" in .*$/m) || [''])[0];
  const named = (lines, body = legs) => { const got = execFileSync('sh', ['-c', `RID=${shq(ID)}\nvs_codex_kill() { echo "$1"; }\nn=0\nfor args in ${lines.map(shq).join(' ')}; do n=$((n+1)); for pid in "$n"; do\n${body}\ndone; done`], { encoding: 'utf8', timeout: 30000 }).split('\n').filter(Boolean).map(Number); return lines.filter((_l, i) => got.includes(i + 1)); };
  // as ps shows them: what an agent's own tool shell runs when it asks for this very resume from a folder named after codex, a codex that a shell was handed on its line, and the server of a tmux or a screen that was opened with it
  const SHELLS = [`/bin/bash -lc cd /srv/codex-work && vibespace-api call conversations.resume --conversation ${ID}`, `sh -c codex resume ${ID}`, `/usr/bin/zsh -c codex resume ${ID}; exec zsh`, `-bash -c codex resume ${ID}`], SERVERS = [`tmux new -s work codex resume ${ID}`, `/usr/bin/tmux new-session -d codex resume ${ID}`, `SCREEN -S work codex resume ${ID}`, `/usr/bin/screen -dmS work codex resume ${ID}`];
  const RUNS = [`codex resume ${ID}`, `/usr/local/bin/codex resume ${ID}`, `node /usr/lib/node_modules/@openai/codex/bin/codex.js resume ${ID}`, `dtach -c /s codex resume ${ID}`, `sh -lc CODEX_WEBUI_RESUME_ID=${ID} codex-chat-wrapper`], all = [...SHELLS, ...SERVERS, ...RUNS];
  const picks = named(all), noSkip = named(all, anchored(legs, SKIPS, '', 'nobody is skipped')), shellsAlone = named(all, anchored(legs, SKIPS, SKIPS.replace('|tmux|screen|SCREEN|*/tmux|*/screen|*/SCREEN', ''), 'the shells alone'));
  ok(SKIPS.length > 0 && same(picks, RUNS), 'a shell, a tmux or a screen whose line only names a codex resume is no writer; a codex, what holds one, and the wrapper\'s own mark are', picks);
  ok(same(noSkip, all) && same(shellsAlone, [...SERVERS, ...RUNS]), 'RED twice: each of them refuses an automation\'s start for as long as it runs, and a person\'s press ends it (nobody is skipped); the shells alone are: the tmux goes, with every window in it', { noSkip, shellsAlone });
}
report();
