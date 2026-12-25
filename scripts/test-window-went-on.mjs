#!/usr/bin/env node
// A WINDOW WHOSE PROGRAM WENT ON IN ANOTHER CONVERSATION (row B-8c35, 主开发 r17056, r17151; lane lg-store-writes). A /clear in a chat, or a plan accepted with a fresh start, begins a new conversation in the same
// process; the window keeps the id it had. A restart that the pool made then resumed that id: the person was put back into the conversation they had left. And a press on the newer one found no window that runs it.
//   · one reader (src/window-conversation.js): what the program said last, else its own lock file by number and start, else the id the window holds
//   · after a start of the hub, before the program says a word: one look at the lock files, the nearest live program under the window's wrapper, whose file says that it changed
//   · the pool's restart, on both roads, at its turn in the hub's line, at the page's own question and from a person's hand in the pool's row: nothing asked, ended or counted, and one line says what to do
//   · the create door: a press on either of the two conversations hands back the window that runs there; one that holds the id itself goes first
//   · the session list: the newer one runs, in the hub's walk, in the page's join and at each of its doors, and the hub tells its pages at the clear's own line
// The worlds: scripts/pool-never-bill-world.mjs (the real engine, accounts, guard and line), the real create door, a scratch folder of lock files, the real walk of the list over a machine's own facts, the page's own join and doors, the real reader of a chat's lines. Run: node scripts/test-window-went-on.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { noProcessPid } from './lib/no-process.mjs';   // a stand-in's process number no process can hold
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { require, REPO, ck, fail, pass, quietSync, LIVE, ENG_REL, engMod, engText, M, holder, cold, conv, target, countOfKey, until, page, pageSaysYes } from './pool-never-bill-world.mjs';

const W = { ...require(path.join(REPO, 'src/window-conversation.js')), lookAtLocks: require(path.join(REPO, 'src/claude-lock-capture.js')).lookAtLocks }, E = (from, to, why, name) => M.load(ENG_REL, anchored(engText, from, to, why), name), json = JSON.stringify;

console.log('which conversation a window runs');
{ const s = { claudeSessionId: 'c-old', backendSessionId: 'c-old', mode: 'chat' }, now = (more) => { const r = W.runsNow({ ...s, ...more }); return `${r.id} ${r.by} ${W.wentOnIn({ ...s, ...more })}`; };
  const r = { held: now({}), said: now({ _cliSaidId: 'c-new', _lockSaidId: 'c-older' }), lock: now({ _lockSaidId: 'c-new' }), same: now({ _cliSaidId: 'c-old', _lockSaidId: 'c-new' }), fork: now({ _cliSaidId: 'c-new', _forkRequested: true }).split(' ')[2], codex: W.runsNow({ backendSessionId: 't-1' }).id, none: W.wentOnIn({ _cliSaidId: 'c-new' }), nobody: json(W.runsNow(null)) };
  ck('what its program said last goes first, then its lock, then the id the window holds; only another id than that one is «went on»', r.held === 'c-old held null' && r.said === 'c-new said c-new' && r.lock === 'c-new lock c-new' && r.same === 'c-old said null', r);
  ck('…a fork that waits shows its source\'s id and went nowhere; a window with no id yet neither; another harness has the id it holds', r.fork === 'null' && r.none === null && r.codex === 't-1' && r.nobody === '{"id":null,"by":"held"}', r); }

console.log('one look at the lock files after a start of the hub');
{ const dir = scratchDir('went-on'), locks = path.join(dir, 'locks'); fs.mkdirSync(locks, { recursive: true }); const T0 = Date.now() - 60e3;
  // wrapper 10 → its program 100 → a program of a tool of that one, 300; the wrapper 20 → 200, whose number belonged to another program when the file was written; 30 → 400, whose file is torn
  const parent = { 100: 10, 300: 100, 200: 20, 400: 30, 500: 400, 600: 60, 700: 70 }, start = { 100: '71', 300: '72', 200: '99', 400: '74', 500: '75', 600: '76', 700: '77' };   // …and 70 → 700, an older program's: its file has no word of a change
  const lock = (pid, sessionId, procStart, startedAt = T0 + 1000, more = { sessionSince: T0 + 2000 }) => fs.writeFileSync(path.join(locks, pid + '.json'), json({ pid, sessionId, procStart, startedAt, cwd: '/w', ...more }));
  lock(100, 'c-new', '71'); lock(300, 'c-tool', '72'); lock(200, 'c-gone', '73'); fs.writeFileSync(path.join(locks, '400.json'), '{"pid": 400, "sess'); lock(500, 'c-tool-2', '75'); lock(600, 'c-early', '76', T0 - 9e6); lock(700, 'c-began', '77', undefined, {});
  const side = (id) => path.join(dir, id + '.json'); for (const [id, pid] of [['a', 10], ['b', 20], ['c', 30], ['t', 10], ['r', 10], ['said', 10], ['old', 60], ['began', 70]]) fs.writeFileSync(side(id), json({ pid }));
  const chat = (more = {}) => ({ claudeSessionId: 'c-old', backendSessionId: 'c-old', backend: 'claude', mode: 'chat', createdAt: T0, ...more }), of = async (sessions, more = {}, look = W.lookAtLocks) => { const n = await look(sessions, { sessionsDir: locks, sidecarOf: side, readPpid: (p) => parent[p] ?? null, procStartOf: (p) => start[p] ?? null, isCli: (p) => p === 400, ...more }); return { n, ...Object.fromEntries(sessions.map(([id, s]) => [id, s._lockSaidId || null])) }; };
  const r = await of([['a', chat()], ['b', chat()], ['c', chat()], ['none', chat()], ['old', chat()], ['t', chat({ mode: 'terminal' })], ['r', chat({ host: 'h1' })], ['said', chat({ _cliSaidId: 'c-old' })]]);
  ck('a restored chat\'s lock says which conversation its program runs: the nearest program under its wrapper, not one that a tool of it started', r.a === 'c-new', r);
  ck('…a file whose number is another program\'s by now, one that is torn, one from before the window and a window with no record say nothing', r.b === null && r.c === null && r.old === null && r.none === null, r);
  ck('…and a terminal, a chat on a paired machine and one whose program has spoken are not asked', r.t === null && r.r === null && r.said === null && r.n === 1, r);
  const LOCK = 'src/claude-lock-capture.js', older = () => [['began', chat()]], o = await of(older()), ox = await of(older(), {}, M.load(LOCK, anchored(fs.readFileSync(path.join(REPO, LOCK), 'utf8'), 'l.sessionId === said && l.sessionSince', 'l.sessionId === said', 'any other id'), 'went-on-lock-any-id').lookAtLocks);
  ck('…another id in a file that does not say since when is no answer: an older program states the one it began with', o.began === null && o.n === 0, o);
  ck('RED (a look that takes any other id; loaded, run): a chat that went nowhere «went on»', ox.began === 'c-began', ox);
  const late = chat(), slow = { ...fs.promises, readFile: async (...a) => { late._cliSaidId = 'c-old'; return fs.promises.readFile(...a); } }, l = await of([['a', late]], { fsp: slow }), gone = await of([['a', chat()]], { sessionsDir: path.join(dir, 'nowhere') });
  ck('…nor does the look stand against a word that came while it read, and a folder that is not there is no answer', l.a === null && l.n === 0 && gone.n === 0, { l, gone }); }

console.log('the pool\'s restart');
const D2 = { D: LIVE, Q: LIVE }; let n = 0; const holds = (w, tag) => { w.am.poolMemberOfSession = () => ({ id: w.id[tag], held: true, origin: 'stamp' }); };
/** one restart of the pool's own, of a process that holds another account than the pool moved it to (`reads`: of one that reads its moved link by itself); the person's /clear comes `when`:
 *  before it, while it stands in the hub's line, once its page was asked, or never */
const once = async (eng, { by = 'page', when = 'before', reads = false } = {}) => {
  const pg = by === 'page' ? page() : null, w = cold(eng, { scene: D2, road: { maxStarts: 1 } }), sid = 'sess-went-' + (++n), s = conv(w, sid, { page: pg }), road = holder.road; if (!pg) s.clients = new Map(); s._cliSaidId = 'c-' + sid; if (!reads) holds(w, 'Q');
  const clear = () => { s._cliSaidId = 'c-new-' + sid; }; if (when === 'before') clear();
  let open = null; if (when === 'line') { const shut = new Promise((go) => { open = go; }); road.line.submit({ target: 'claude:c-other', by: 'pool-restart', payload: { cwd: '', actBy: 'pool-restart', run: () => shut.then(() => ({ ok: true })) } }); }
  const out = quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); if (open) { clear(); open(); } if (when === 'asked') clear();
  const yes = pg ? quietSync(() => pageSaysYes(w, pg)) : null; if (!pg) await until(() => road.reopened.length || !s._heldRestartAskedAt, 2000);
  const said = w.notices.filter((x) => /-waitsWentOn-/.test(x.key)).map((x) => x.text);
  return { asked: out.affected.length, sent: pg ? pg.sent.length : null, yes, ended: road.ended.length, why: out.waits.map((x) => x.why).join(), count: countOfKey(w, w.id.D), stamp: !!s._heldRestartAskedAt, carry: w.eng._crossPlacementOwed.has('c-' + sid), said };
};
const WORDS = (r) => r.said.length === 1 && r.said[0].includes('its window went on in a new conversation (after a /clear, for example), and a restart would bring back the one before it. To move it, end it, then open the new conversation from the session list.');
const quiet = (r) => r.ended === 0 && r.count === 0 && !r.stamp && !r.carry && WORDS(r);
{ const pg = await once(engMod), hub = await once(engMod, { by: 'hub' }), same = await once(engMod, { when: 'never' }), sameHub = await once(engMod, { by: 'hub', when: 'never' });
  ck('of a window that went on, the pool asks no page and ends nothing, counts nothing, and its line says what to do', quiet(pg) && quiet(hub) && pg.sent === 0 && pg.why === 'went-on' && hub.why === 'went-on', { pg, hub });
  const link = await once(engMod, { reads: true });
  ck('…and of one that reads its moved link by itself the line says that nothing need be done', link.sent === 0 && link.why === 'went-on' && link.count === 0 && !link.stamp && link.said.length === 1 && link.said[0].includes('was not restarted now, and it need not be'), link);
  ck('…one whose program speaks for the very conversation it holds is restarted as before', same.sent === 1 && same.yes === true && same.count === 1 && !same.said.length && sameHub.ended === 1 && sameHub.count === 1 && !sameHub.said.length, { same, sameHub });
  const DOOR = '    if (wentOnIn(s)) { out.waits.push(', a = await once(E(DOOR, '    if (false) { out.waits.push(', 'the door that does not look', 'went-on-door-blind'));
  ck('RED (an engine copy whose door does not look; loaded, run): its page is asked to end it, for the conversation the person left', a.sent === 1 && a.asked === 1, a);
  const line = await once(engMod, { by: 'hub', when: 'line' }), b = await once(E("  if (wentOnIn(s)) { try { s._heldRestartAskedAt = 0; }", '  if (false) { try { s._heldRestartAskedAt = 0; }', 'the turn that does not look', 'went-on-turn-blind'), { by: 'hub', when: 'line' });
  ck('…a /clear while the restart stands in the hub\'s line: at its turn nothing is ended or counted', quiet(line) && line.asked === 1, line);
  ck('RED (an engine copy whose turn does not look; loaded, run): it is ended, and counted', b.ended === 1 && b.count === 1, b);
  const asked = await once(engMod, { when: 'asked' }), c = await once(E('  if (wentOnIn(s)) { if (r.drop) r.drop(); return false; }', '', 'the page\'s question that does not look', 'went-on-question-blind'), { when: 'asked' });
  ck('…a /clear after its page was asked: the page is told no, nothing is counted, and the line says so', quiet(asked) && asked.sent === 1 && asked.yes === false, asked);
  ck('RED (an engine copy whose answer does not look; loaded, run): the page has its yes', c.yes === true && c.count === 1, c); }
{ const hand = (eng, reads = false) => { const w = cold(eng, { scene: D2 }), a = 'sess-went-' + (++n), b = 'sess-went-' + (++n); if (reads) w.am.setPoolTarget(w.P, w.id.Q); else holds(w, 'Q'); conv(w, a)._cliSaidId = 'c-new-' + a; conv(w, b)._cliSaidId = 'c-' + b; const list = quietSync(() => w.eng.claimColdRestarts([...target(a), ...target(b)])); return { left: list.map((t) => (t.serverId === b ? 'b' : 'a')).join(), stamp: !!w.sessions.get(a)._heldRestartAskedAt, said: w.notices.filter((x) => /-waitsWentOn-/.test(x.key)).map((x) => x.text) }; };
  const r = hand(engMod), x = hand(E('if (!wentOnIn(s)) return true;', 'return true;', 'a hand-out that does not look', 'went-on-hand-out-blind'));
  ck('a person moves the pool in its own row: the page is handed the other conversation alone, and the line of this one says why', r.left === 'b' && !r.stamp && WORDS(r), r);
  ck('RED (an engine copy that hands out both; loaded, run): the page would bring back the one the person left', x.left === 'a,b' && !x.said.length, x);
  const moved = hand(engMod, true), y = hand(E("restartWait(s._accountId, { ...t, to: t.to || accounts.poolCurrent(s._accountId) || null }, s, 'waitsWentOn', 'went-on')", "restartWait(s._accountId, t, s, 'waitsWentOn', 'went-on')", 'a line that does not know where to', 'went-on-hand-out-nowhere'), true);
  ck('…and so where its process reads a link by itself: that one still names the account from before, so the line says how to move it', moved.left === 'b' && WORDS(moved), moved);
  ck('RED (an engine copy whose line does not know where the person moved the pool; loaded, run): it says that nothing need be done', y.said.length === 1 && y.said[0].includes('it need not be'), y); }

console.log('the create door');
{ const REL = 'src/ws-create.js', text = fs.readFileSync(path.join(REPO, REL), 'utf8');
  const door = async (WC, live, resumeId, more = {}, hosts = undefined) => { const sent = [], h = WC.createWsCreateHandler({ ctx: { activeSessions: new Map(live), adapterRegistry: { get: () => ({}) }, hosts }, noConvoRef: { map: new Map() }, crashLoopRef: { map: new Map() } }); try { await h({ send: (x) => sent.push(JSON.parse(x)) }, { backend: 'claude', resume: true, resumeId, reqId: 'r1', ...more }, new Map()); } catch { /* a create past the door needs more than this scene has */ } const m = sent.find((x) => x.code === 'resume-already-live'); return m ? m.existingId : null; };
  const win = (held, said, more = {}) => ({ backend: 'claude', claudeSessionId: held, backendSessionId: held, _cliSaidId: said, host: null, name: held, cwd: '/w', mode: 'chat', ...more });
  const roads = async (WC) => ({ newer: await door(WC, [['w-1', win('c-old', 'c-new')]], 'c-new'), older: await door(WC, [['w-1', win('c-old', 'c-new')]], 'c-old'), lock: await door(WC, [['w-1', win('c-old', null, { _lockSaidId: 'c-new' })]], 'c-new'),
    own: await door(WC, [['w-1', win('c-old', 'c-new')], ['w-2', win('c-new', 'c-new')]], 'c-new'), other: await door(WC, [['w-1', win('c-old', 'c-new')]], 'c-third'), there: await door(WC, [['w-1', win('c-old', 'c-new')]], 'c-new', { hostId: 'h1' }),
    unsure: await door(WC, [['w-1', win('c-old', 'c-new', { host: 'h1' })]], 'c-new', {}, { held: () => true, unreadWords: () => 'the list is not read' }), away: await door(WC, [['w-1', win('c-old', 'c-new', { host: 'h1' })]], 'c-new') });
  const r = await quietDoor(() => roads(require(path.join(REPO, REL)))), x = await quietDoor(() => roads(M.load(REL, anchored(text, 'if (liveId !== data.resumeId && runsNow(es).id !== data.resumeId) continue;', 'if (liveId !== data.resumeId) continue;', 'the held id alone'), 'went-on-create-held-alone')));
  ck('a press on the newer conversation hands back the window that runs it, and so does one on the older, whose name the window carries', r.newer === 'w-1' && r.older === 'w-1' && r.lock === 'w-1', r);
  ck('…a window that holds the id itself goes first; a third conversation, and the same id on another machine, pass the door', r.own === 'w-2' && r.other === null && r.there === null && r.away === null, r);
  ck('…and where nobody can say which machine a conversation is on, the window on another one that runs it is met, as one that holds it is (row B-8dd4)', r.unsure === 'w-1', r);
  ck('RED (a create door that knows the held id alone; loaded, run): the newer conversation passes, and a second program would write it', x.newer === null && x.lock === null && x.older === 'w-1', x); }
console.log('the session list');
{ const REL = 'src/session-store.js', read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), [OLD, NEW, THIRD] = [1, 2, 3].map(() => crypto.randomUUID()), PID = 4190007;
  // the hub's own walk, over what a machine tells of itself: three transcripts of one folder and the lock of the one program, which names the newer conversation
  const walk = async (SS, win) => { SS.useTmuxReader(async () => ''); const rows = await SS.discoverClaudeSessions({ activeSessions: new Map([['w-1', { claudeSessionId: OLD, _childPid: PID, ...win }]]), webuiPids: new Set([PID]), devSnap: { jsonls: [OLD, NEW, THIRD].map((x, i) => ({ projDir: '-srv-went-on', file: x + '.jsonl', mtimeMs: 1e6 + i, tailIds: [] })), locks: [{ pid: PID, sessionId: NEW, cwd: '/srv/went-on', startedAt: 1 }] } }); return [OLD, NEW, THIRD].map((x) => (rows.find((r) => r.sessionId === x) || {}).status).join(' '); };
  const SS = require(path.join(REPO, REL)), r = { said: await walk(SS, { _cliSaidId: NEW }), lock: await walk(SS, { _lockSaidId: NEW }), same: await walk(SS, { _cliSaidId: OLD }), fork: await walk(SS, { _cliSaidId: NEW, _forkRequested: true }) };
  ck('the hub\'s list: the conversation that a window went on in runs, and so does the one it holds; one that nobody runs is stopped', r.said === 'live live stopped' && r.lock === 'live live stopped' && r.same === 'live stopped stopped' && r.fork === 'live stopped stopped', r);
  const x = await walk(M.load(REL, anchored(read(REL), 'const wentOnTo = new Set([...activeSessions.values()].map(wentOnIn).filter(Boolean));', 'const wentOnTo = new Set();', 'the held id alone'), 'went-on-list-held-alone'), { _cliSaidId: NEW });
  ck('RED (a list that knows the held id alone; loaded, run): the one that runs is «stopped»', x === 'live stopped stopped', x);

  // the page's join of that list with the live windows, and its doors
  const SB = read('src/lib/sidebar.js'), END = '\n    this._allSessions = unified;\n  }\n', keyOf = (s) => `${s.backend || 'claude'}:${s.backendSessionId || s.sessionId}`;
  const join = (text, web, listed = 'stopped') => { const a = text.indexOf('  _merge() {'), m = new Function('getSessionKey', 'liveSessionFacts', 'accountBound', 'isSignInRow', `return new (class {\n${text.slice(a, text.indexOf(END, a) + END.length)}\n})();`)(keyOf, () => ({}), () => false, () => false);
    m._systemSessions = ['c-new', 'c-old'].map((x) => ({ backend: 'claude', sessionId: x, backendSessionId: x, sessionKey: 'claude:' + x, name: x, status: listed, cwd: '/w' })); m._webuiSessions = web; m._merge(); return m._allSessions; };
  const win = (id, held, runs) => ({ id, backend: 'claude', backendSessionId: held, claudeSessionId: held, name: 'window ' + id, cwd: '/w', mode: 'chat', ...(runs ? { runs } : {}) }), told = (rows) => rows.map((s) => `${s.sessionId} ${s.status} ${s.webuiId || '-'} ${s.runsIn || '-'}`).join(' · ');
  const went = join(SB, [win('w-1', 'c-old', 'c-new')]), j = { went: told(went), own: told(join(SB, [win('w-1', 'c-old', 'c-new'), win('w-2', 'c-new')])), plain: told(join(SB, [win('w-1', 'c-old')])), away: told(join(SB, [win('w-1', 'c-old', 'c-new')], 'external')) };
  ck('the page: the newer one\'s row runs, in that window, which stays the older one\'s alone; a window that holds the newer one itself goes first', j.went === 'c-new live - w-1 · c-old live w-1 -' && j.own === 'c-new live w-2 - · c-old live w-1 -' && j.plain === 'c-new stopped - - · c-old live w-1 -' && j.away === 'c-new external - w-1 · c-old external w-1 -', j);
  const jr = told(join(anchored(SB, "if (ws.runs && !ws.early?.fork) ranIn.set(", 'if (false) ranIn.set(', 'a join by the held id alone'), [win('w-1', 'c-old', 'c-new')]));
  ck('RED (a join by the held id alone; lifted, run): its row says «stopped», and offers a resume beside the program that runs', jr === 'c-new stopped - - · c-old live w-1 -', jr);
  const doors = new Function('showToast', 't', 'i18nParams', read('src/lib/resume-pacer.js').replace(/^import .*$/gm, '').replace(/^export /gm, '') + '\nreturn { enterRow, resumeGroup, windowOf };')(() => { }, (x) => x, () => ({}));
  const press = (fn, rows) => { const got = [], app = { sidebar: { _allSessions: rows }, attachSession: (id, name, cwd, o) => got.push(`window ${id} ${name} ${o.backendSessionId}`), resumeSession: (id) => { got.push('resume ' + id); return Promise.resolve(); }, attachTmuxSession: () => got.push('tmux') }; fn(app); return got.join(); };
  const NEWER = went[0], p = { row: press((app) => doors.enterRow(app, NEWER, 'c-new'), went), group: press((app) => doors.resumeGroup(app, [NEWER]), went), older: press((app) => doors.enterRow(app, went[1], 'c-old'), went), unknown: press((app) => doors.enterRow(app, { ...NEWER, runsIn: undefined }, 'c-new'), went), end: doors.windowOf(NEWER), none: doors.windowOf({ sessionId: 'c-x' }) };
  ck('a press on either row opens that window, under the name and the id it goes by; with no window known the hub\'s own door is asked', p.row === 'window w-1 window w-1 c-old' && p.group === p.row && p.older === p.row && p.unknown === 'resume c-new' && p.end === 'w-1' && p.none === null, p);

  // every other place of the page that opens a conversation or ends one: its own lines, lifted and pressed for the newer one's row
  const between = (rel, a, b, how) => { const x = how(read(rel)), i = x.indexOf(a), k = x.indexOf(b, i); if (i < 0 || k < 0) throw new Error('not found: ' + rel + ' ' + a); return x.slice(i, k + b.length); };
  const run = (names, body, vals) => new Function(...names, body)(...vals), of = { enterRow: doors.enterRow, windowOf: doors.windowOf }, S = { ...NEWER, status: 'live' };
  const ends = (app, how, rows) => { const bar = 'src/lib/sidebar-workbench.js', mark = between(bar, '// was the same lie as dropping the mark entirely', 'else skipped++;', how), list = []; let skipped = 0; for (const s of rows) skipped += run(['s', 'windowOf', 'termList'], 'let skipped = 0; ' + mark + ' return skipped;', [s, of.windowOf, list]);
    run(['termList', 'windowOf'], 'return function () { ' + between(bar, '      const ended1 = new Set();', 'this.app.killPid(s.pid, s.host, s.pidStart);\n      }', how) + ' };', [list, of.windowOf]).call({ app }); if (skipped) app.attachSession('skipped ' + skipped); };
  const pressed = (how) => { const each = (fn) => { const got = [], app = { sidebar: { _allSessions: went, getCustomName: () => '' }, sessions: new Map(), attachSession: (id) => got.push('window ' + id), resumeSession: (id) => got.push('resume ' + id), killSession: (id) => got.push('end ' + id), killPid: () => got.push('pid') }; try { fn(app); } catch (e) { got.push(e.message); } return got.join(); };
    return {
      palette: each((app) => run(['app', 'close', 'enterRow', 'windowOf'], between('src/lib/session-palette.js', '  const activate = (s) => {', '\n  };', how) + '\nreturn activate;', [app, () => { }, of.enterRow, of.windowOf])(S)),
      folder: each((app) => run(['s', 'agentOpts', 'customName', 'dispName', 'enterRow'], 'return function () { const ' + between('src/lib/file-explorer-ops.js', 'action: () => {\n            if (s.status ===', '\n          }', how).replace('action:', 'go =') + '; go(); };', [S, {}, '', 'c-new', of.enterRow]).call({ app })),
      peer: each((app) => run(['track', 'showToast', 't', 'enterRow'], 'return new (class { ' + between('src/lib/chat-renderers.js', '  _jumpToPeer(name) {', '\n  }\n', how) + ' })();', [() => { }, (x) => app.killSession('nothing: ' + x), (x) => x, of.enterRow])._jumpToPeer.call({ app, _resolvePeerSession: () => S }, 'c-new')),
      link: each((app) => run(['pressPlan', 'sessionRowOf', 'agentOptsOf', 'enterRow', 'windowOf', 't', 'showToast', 'showContextMenu', 'copyText'], how(read('src/lib/internal-link-ui.js')).replace(/^import .*$/gm, '').replace(/^export /gm, '') + '\nreturn pressLink;', [require(path.join(REPO, 'src/internal-link.js')).pressPlan, () => S, () => ({}), of.enterRow, of.windowOf, (x) => x, () => { }, () => { }, () => { }])(app, 'conversation', 'claude:c-new', {}, { toast: () => { } })),
      foryou: each((app) => run(['s', 'app', 'item', 'enterRow', 'displayName', 'landOnFiling', 'showToast', 't'], between('src/lib/user-todos-actions.js', '    if (s.webuiId) {\n      // goToWindow', "running outside VibeSpace'), { type: 'error' });", how), [S, app, {}, of.enterRow, () => 'c-new', () => { }, () => { }, (x) => x])),
      menu: each((app) => run(['enterRow'], between('src/lib/session-card.js', "tr('Focus window'), run: ", '...c.agentOpts }))', how).replace("tr('Focus window'), run: ", 'return ') + ';', [of.enterRow])({ s: S, app, displayName: 'c-new', agentOpts: {} })),
      ends: each((app) => ends(app, how, went)), alone: each((app) => ends(app, how, [S])),
      billing: each((app) => { const when = run(['backendFeatureCaps'], 'return ' + between('src/lib/session-card.js', "command: 'session.switchBilling', when: ", '.accounts', how).replace("command: 'session.switchBilling', when: ", '') + ';', [() => ({ accounts: true })]); if (when({ s: S })) app.attachSession('offered'); if (!when({ s: went[1] })) app.attachSession('gone'); }),
    }; };
  const asIs = (x) => x, blind = (x) => { const y = x.replaceAll('.runsIn', '.noWindow').replaceAll('windowOf(s)', 's.webuiId').replaceAll('windowOf(row)', 'row?.webuiId'); if (y === x) throw new Error('nothing to blind'); return y; };
  const d = pressed(asIs), dx = pressed(blind);
  ck('and so do the Ctrl+K list, a folder\'s menu, a name in a card, a link, a For you item and the row\'s own menu; the batch bar ends that window once for both rows', ['palette', 'folder', 'peer', 'link', 'foryou', 'menu'].every((k) => d[k] === 'window w-1') && d.ends === 'end w-1' && d.alone === 'end w-1', d);
  ck('…and the switch of the billing, which would start the window again in the older one, is on that one\'s row alone', d.billing === '', d);
  ck('RED (the same lines, which know the held id alone; lifted, pressed): none of them opens it', dx.alone === 'window skipped 1' && dx.billing === 'window offered' && Object.values(dx).every((v) => !v.includes('window w-1')), dx); }

console.log('the hub tells its pages at the clear\'s own line, else at the newer conversation\'s first');
{ const REL = 'src/server/stdout/claude-stream-json.js', stub = () => { };
  const lines = (CL, ids, more = {}) => { let feed = null, n = 0; const told = [], s = { backend: 'claude', mode: 'chat', name: 'work', cwd: '/w', claudeSessionId: 'c-old', backendSessionId: 'c-old', buffer: '', clients: new Map(), _normalizer: { processLive: stub, listeners: [] }, ...more };
    quietSync(() => { CL.create({ activeSessions: new Map([['w-1', s]]), CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: '/nonexistent', checkClaudeGoalStatus: stub, noteModelSeen: stub, sbSeenFirst: () => true, hosts: null, usageHistory: null,
      engine: new Proxy({ _vsuPending: new Map(), modelsMatch: () => false, resolveUsageKey: () => '__g__', usageEstimator: { noteLive: stub } }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? stub : undefined) }) })
      .attach(s, 'w-1', { onData: (cb) => { feed = cb; }, onExit: stub, write: stub, kill: stub, resize: stub, pid: noProcessPid() }, { feedLive: stub, broadcastToSession: stub, broadcastActiveSessions: () => { n++; }, readSessionMeta: () => ({}), writeSessionMeta: () => Promise.resolve(true), patchSessionMeta: () => Promise.resolve(true), updateSessionTodos: stub, applyTaskToolUpdate: stub, emitTaskListTodos: stub });
      for (const id of ids) { n = 0; feed(json(typeof id === 'object' ? id : { type: 'user', session_id: id, uuid: crypto.randomUUID(), message: { role: 'user', content: [{ type: 'text', text: 'a word' }] } }) + '\n'); told.push(n); } }); return { told: told.join(' '), held: s.claudeSessionId, runs: W.wentOnIn(s) }; };
  const CL = require(path.join(REPO, REL)), r = lines(CL, ['c-old', 'c-new', 'c-new', 'c-old']), fork = lines(CL, ['c-copy', 'c-copy'], { _resumeSpawn: true });
  ck('once at that line, and once when it comes back, never at each line; the window keeps the id it holds', r.told === '0 1 0 1' && r.held === 'c-old' && lines(CL, ['c-old', 'c-new']).runs === 'c-new', r);
  ck('…and a resume that the program itself answers with a copy takes that id, told once as before', fork.told === '1 0' && fork.held === 'c-copy' && fork.runs === null, fork);
  const CLEAR = { type: 'conversation_reset', session_id: 'c-old', new_conversation_id: 'c-new', trigger: 'clear', uuid: crypto.randomUUID() }, at = lines(CL, ['c-old', CLEAR]), on = lines(CL, ['c-old', CLEAR, 'c-new']);
  ck('a clear says it itself: the window went on at that very line, before the new conversation has one of its own, and it is told once', at.runs === 'c-new' && at.told === '0 1' && at.held === 'c-old' && on.told === '0 1 0', { at, on });
  const deaf = lines(M.load(REL, anchored(fs.readFileSync(path.join(REPO, REL), 'utf8'), "if (msg.type === 'conversation_reset' && typeof msg.new_conversation_id === 'string' && msg.new_conversation_id) {", 'if (false) {', 'the clear\'s own line unread'), 'went-on-clear-unread'), ['c-old', CLEAR]);
  const HOOK = { type: 'system', subtype: 'hook_response', session_id: 'c-old', hook_event: 'SessionEnd', uuid: crypto.randomUUID() }, INIT = { type: 'system', subtype: 'init', session_id: 'c-old', uuid: crypto.randomUUID() }, late = lines(CL, ['c-old', CLEAR, HOOK]), back = lines(CL, ['c-old', CLEAR, HOOK, INIT]);
  ck('…a late line of the conversation it left changes nothing, and a turn that begins there does', late.runs === 'c-new' && late.told === '0 1 0' && back.runs === null && back.told === '0 1 0 1', { late, back });
  const lateX = lines(M.load(REL, anchored(fs.readFileSync(path.join(REPO, REL), 'utf8'), " && !(msg.session_id === leftBy.get(session) && !(msg.type === 'system' && msg.subtype === 'init'))", '', 'any late line counts'), 'went-on-late-line'), ['c-old', CLEAR, HOOK]);
  ck('RED (a hub that takes any late line; loaded, run): the hook\'s end of the old one brings the window back to it', lateX.runs === null, lateX);
  ck('RED (a hub that does not read that line; loaded, run): a chat left alone right after its clear still runs the old one', deaf.runs === null && deaf.told === '0 0', deaf);
  const x = lines(M.load(REL, anchored(fs.readFileSync(path.join(REPO, REL), 'utf8'), 'if (idTaken || wentOnIn(session) !== ranOn) {', 'if (idTaken) {', 'a change nobody is told of'), 'went-on-untold'), ['c-old', 'c-new']);
  ck('RED (a hub that tells an id it takes alone; loaded, run): the pages hear nothing until something else changes', x.told === '0 0', x); }
async function quietDoor(fn) { const o = console.log, w = console.warn, e = console.error; console.log = console.warn = console.error = () => { }; try { return await fn(); } finally { console.log = o; console.warn = w; console.error = e; } }
console.log(fail ? `FAILED: ${fail}` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
