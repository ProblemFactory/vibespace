#!/usr/bin/env node
// WHICH CONVERSATION IS THIS WINDOW, NOW (row B-0848, step one). A person can clear, branch or bring back a conversation inside a terminal that runs Claude: its program goes on with
// another one while the window stays, and the hub went on telling, reaching and granting the one of the start.
// THE LAW: a window is told, reached, shown and granted as the conversation its own program runs now, or as nobody; never as one it has left. The rule is src/window-standing.js (pure), the
// one that asks and writes is src/server/window-standing.js. Here, over a computer made of words (scripts/lib/standing-world.mjs), nothing started and nothing read of anybody:
//   ① the pure rule: a call, whose it is, a lock, a head, a beginning · ② a clear · ③ one brought back, and back again · ④ a branch · ⑤ whose call it is · ⑥ the six ends of a question that
//   is still open · ⑦ a start of the hub · ⑧ a new version's clear · ⑨ the one gate · ⑩ nothing is posted into a terminal that is nobody · ⑪ a start of a conversation an open terminal runs is
//   refused by name · ⑫ «Restart» of such a window · ⑬ what the page says · ⑭ THE CENSUSES: every writer into a terminal's input, every reader of a window's token, the hook's two copies
// What an agent and the Task Groups meet, by the real routes and the real store: scripts/test-window-goes-on.mjs. Beside each, a copy of the product without that rule, red for it.
// Run: node scripts/test-window-standing.mjs
import { anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { clock, machine, turn, cid, headersOf, CWD, HOME } from './lib/standing-world.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url);
const { ok, report } = checker({ whole: true });
const J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), same = (a, b) => J(a) === J(b);
const W = require('../src/window-standing.js'), SW = require('../src/server/window-standing.js'), OPS = require('../src/server/conversation-ops.js');
const MC = mutantCopies('window-standing', REPO), HUB = 'src/server/window-standing.js', RULE = 'src/window-standing.js';
const hubWith = (a, b, tag) => MC.load(HUB, anchored(read(HUB), a, b, tag), tag), ruleWith = (a, b, tag) => MC.load(RULE, anchored(read(RULE), a, b, tag), tag);
/** the hub's one over a copy of the pure rule */
const hubOver = (a, b, tag) => hubWith("require('../window-standing.js')", `require(${J(MC.write(RULE, anchored(read(RULE), a, b, tag), tag))})`, tag + '-hub');
const quiet = (() => { const lines = []; const one = (...a) => { lines.push(a.join(' ')); }; return { log: one, warn: one, error: one, lines }; })();

/** One hub over one computer. `open` a terminal as a create leaves it once its first id is known; `says` the hook's call of a window's own program, heard and answered as a route does */
function world({ HUBS = SW, births = true, kept = () => false, deps = {} } = {}) {
  const clk = clock(), pc = machine(clk, { births }), active = new Map(), records = new Map(), saved = [], notices = [], left = [], heard = { lists: 0, cuts: 0 }; let pid = 1000;
  const parts = { activeSessions: active, savePicks: (rows) => { saved.push(...JSON.parse(J(rows))); return rows.length; }, keepStart: (s, p) => { records.set(s.sockName, { ...records.get(s.sockName), ...JSON.parse(J(p)) }); }, tasks: null };
  const one = HUBS.create({ activeSessions: active, buffersDir: HOME, ops: OPS.forDeps(parts), patchMeta: (sock, p) => { records.set(sock, { ...records.get(sock), ...JSON.parse(J(p)) }); }, broadcast: () => { heard.lists++; }, cut: () => { heard.cuts++; },
    notice: (key, text, o) => { notices.push({ key, text, params: o.i18n.params }); }, moves: (id, was) => { left.push([id, was]); return true; }, kept,
    sessionsDir: `${HOME}/sessions`, projectsDir: `${HOME}/projects`, procDir: `${HOME}/proc`, fsp: pc.fsp, hung: () => false, sidecar: async (id) => ({ pid: active.get(id)?.wrapper }), isClaude: pc.isClaude, now: clk.now, later: clk.later, drop: clk.drop, log: quiet, ...deps });
  const open = (id, { shows = cid(id), born = clk.now() - 60000, groups = [], gave = null, name = 'Harbour', more = {} } = {}) => {
    const wrapper = ++pid, program = ++pid, w = pc.put(wrapper, 1), p = { ...pc.put(program, wrapper), file: 'c1' };
    const s = { backend: 'claude', mode: 'terminal', host: null, sockName: 'cw-' + id, name, _nameExplicit: true, createdAt: born, cwd: CWD, agentToken: 'vsst_' + id, claudeSessionId: shows, backendSessionId: shows, _begunId: shows, _begunNot: null, _letGoThreads: null, _nobody: null,
      _initialGroupId: groups[0] || null, _initialGroupIds: groups, _birthBind: null, _startGave: gave, _picks: { saved: true }, _nextWaits: false, _accountId: 'acct-1', _artifacts: [{ path: 'a' }], _goal: 'the pier', _preambleSeen: true, wrapper, program, chain: null, ...more };
    pc.lock(program, shows, { startedAt: born }); pc.talk(shows, { at: born + 2000, changed: born + 9000 }); active.set(id, s);
    const shell = pc.put(++pid, program); s.chain = [{ ...shell, file: 'b0' }, p, { ...w, file: 'd0' }]; return s;
  };
  /** the call of a hook → { waited: it was not answered in the same turn, as: what the route answers }; `moves`: what happens on the computer while the call is heard */
  const says = async (id, names, source = '', { chain = active.get(id).chain, whole = true, headers = null } = {}) => {
    const s = active.get(id), req = { headers: headers || headersOf(names, source, chain, { whole }), path: source ? '/api/agent/task-context' : '/api/agent/prompt-context', body: {} }; let as = null;
    const route = () => { if (!one.heard(req, {}, route, s, id)) as = one.answers(req, s); }; route(); const at = as; await turn(); return { waited: at === null, as, req };
  };
  const ids = (id) => { const s = active.get(id); return [s.claudeSessionId, s.backendSessionId]; };
  return { clk, pc, active, records, saved, notices, left, heard, one, open, says, ids, at: (id) => W.standsAt(active.get(id)), meta: (id) => records.get('cw-' + id) || {} };
}
/** what a clear does on the computer: the lock first, the hook's call, then the file */
const clears = (w, id, x = cid('next')) => { const s = w.active.get(id); w.pc.lock(s.program, x, { since: w.clk.now() }); return x; };

console.log('— ① THE RULE ITSELF');
{
  const A = cid('a'), X = cid('x'), at = 1_800_000_000_000, p = [{ pid: 12, start: '5', file: 'b0' }, { pid: 11, start: '4', file: 'c1' }, { pid: 10, start: '3', file: 'd0' }], lk = (pid, start) => ({ pid, procStart: start, sessionId: A });
  const call = W.callOf(headersOf(A, 'clear', p));
  ok(same(call, { id: A, source: 'clear', parents: p, whole: true }) && W.callOf({}) === null && W.callOf(headersOf('../../etc', 'clear', p)) === null && W.callOf(headersOf(A, 'CLEAR;', [])).source === '' && W.callOf(headersOf(A, '', [])).whole === false,
    'a call names a conversation by an id and nothing else, and an older hook, which hands nothing on, makes no call');
  const own = (locks, o = {}) => W.whoseCall({ parents: p, whole: true, ...o }, { wrapperPid: 10, locks: new Map(locks) });
  ok(same(own([[11, lk(11, '4')]]), { is: 'own', witness: { pid: 11, start: '4' } }) && own([[12, lk(12, '5')], [11, lk(11, '4')]]).is === 'other' && own([]).is === 'unread' && own([[11, lk(11, '9')]]).is === 'unread' && own([[11, lk(11, '4')]], { parents: p.slice(0, 2) }).is === 'other'
    && own([[11, lk(11, '4')]], { parents: p.slice(0, 2), whole: false }).is === 'unread' && W.whoseCall({ parents: p.map((x) => ({ ...x, file: 'c1' })), whole: true }, { wrapperPid: 10, locks: new Map([[11, lk(11, '4')]]) }).is === 'other',
  'whose call it is: the writer of the lock nearest the window\'s wrapper; a program inside it, by its own lock or by the program file it runs, and one from outside the window are another\'s; a number taken over by another process tells nothing');
  const TORN = { pid: 11, unreadable: true }, me = { pid: 11, start: '4' }, ask = (locks, o, source = '', by = W) => by.whoseCall({ parents: p, whole: true, source }, { wrapperPid: 10, locks: new Map(locks), ...o }).is;
  ok(same([ask([[12, lk(12, '5')], [11, TORN]]), ask([[11, TORN]]), ask([[12, lk(12, '5')], [11, TORN]], { known: me }), ask([[11, TORN]], { known: me })], ['unread', 'unread', 'other', 'own']) && ruleWith('own < 0 || inside.map(torn).lastIndexOf(true) > own', 'own < 0', 'torn-is-none').whoseCall({ parents: p, whole: true }, { wrapperPid: 10, locks: new Map([[12, lk(12, '5')], [11, TORN]]) }).witness.pid === 12,
    'the nearest lock is there and cannot be read: no answer, and never a reason to judge the one below it; the window\'s program known from before answers for itself. RED beside it: the program below is taken for the window\'s', null);
  ok(same([ask([[11, lk(11, '4')]], { known: me }, 'startup'), ask([[11, lk(11, '4')]], {}, 'startup'), ask([[11, lk(11, '4')]], { known: me }, 'clear')], ['other', 'own', 'own']), 'a START of a program while the window\'s known one lives is another program\'s: a living one that goes on says a clear, a resume or a compaction', null);
  const says = W.lockSays({ pid: 11, procStart: '4', sessionId: X, sessionSince: at, startedAt: at - 9, cwd: CWD, version: '9' }, { pid: 11, start: '4' });
  ok(says.id === X && says.at === at && says.first === false && W.lockSays({ pid: 11, procStart: '4', sessionId: X, startedAt: at - 9 }, { pid: 11, start: '4' }).first === true && W.lockSays({ pid: 11, procStart: '4', sessionId: X, startedAt: at - 9 }, { pid: 11, start: '4' }).at === at - 9 && W.lockSays({ pid: 11, procStart: '3', sessionId: X }, { pid: 11, start: '4' }) === null && W.lockSays(null, { pid: 11, start: '4' }) === null,
    'a lock says the conversation and the moment its program went on with it, else the start of the program, and that it is its first one; the lock of another process is no answer');
  const line = (o) => JSON.stringify(o) + '\n', dated = line({ timestamp: new Date(at).toISOString(), forkedFrom: { sessionId: A } });
  ok(same(W.headOf(line({ type: 'mode' }) + dated), { parent: A, at }) && same(W.headOf(line({ type: 'mode' }) + dated.slice(0, -4)), { parent: null, at: 0 }) && same(W.headOf('{torn'), { parent: null, at: 0 }), 'the head of a file is its first dated record, whole: a line still being written is none');
  const b = (o) => W.beganHere({ held: false, head: { parent: null, at }, moment: at, was: A, ...o });
  ok(b({}).own === 'clear' && b({ head: { parent: null, at: at - W.GRACE_MS - 1 } }).not === 'older' && b({ held: true }).not === 'held' && b({ held: null }).wait === 'no-answer' && b({ head: null }).wait === 'no-file' && b({ head: { parent: null, at: 0 } }).wait === 'no-file'
    && b({ moment: 0 }).not === 'older' && b({ head: { parent: X, at } }).not === 'older' && b({ head: { parent: A, at }, born: at, heardAt: at - 5 }).own === 'branch' && b({ head: { parent: A, at }, born: at - 9, heardAt: at - 5 }).not === 'branch' && b({ head: { parent: A, at }, born: null, heardAt: at }).not === 'branch',
  'what proves a beginning: never held by the hub; no parent and no earlier than the moment the program went on; or the parent this window held, and a file born after that one was last heard here. All else is not it, or not yet known');
  ok(ruleWith('return moment > 0 && head.at >= moment - GRACE_MS ?', 'return moment > 0 ?', 'no-date').beganHere({ held: false, head: { parent: null, at: 5 }, moment: at, was: A }).own === 'clear', 'RED: without the date an old conversation of the person reads as begun here');
  // (row B-1222) one that is not proven the window's own, and comes from one its program ran
  const RAN = cid('ran'), N = { was: A, ran: ['webui:sess-0', RAN] }, too = (o = {}, n = N) => W.leftWithToo(n, X, { held: false, from: A, ...o }), ALL = [A, 'webui:sess-0', RAN], WT = cid('waits');
  ok(same([too(), too({ from: RAN }), too({ from: WT, owed: [WT] }), too({ from: null, came: 'clear' }), too({}, { was: A })], [ALL, ALL, [...ALL, WT], ALL, [A]])
    && same([too({ from: WT }), too({ from: X }), too({ from: null }), too({ from: WT, came: 'clear' }), too({ held: true }), too({ held: null }), too({ done: [X] })], Array(7).fill(null)),
  'left out with the ones of this window: made from the one it held, from one that ran in between, from one that waits here, or begun by a clear as its program\'s own call says; never made from another one, held by the hub or not known to be, or done once already');
  ok(ruleWith('(leftWith(n).includes(from) || owed.includes(from))', 'from === n.was', 'of-the-one-held-alone').leftWithToo(N, X, { held: false, from: RAN }) === null, 'RED: asked of the one it held alone, a branch of one that ran in between is left out of nothing');
  // …and never one that shows it was not made here: by the word of its program's own call, or, where none is remembered, by its file's birth, held against the moment the window began to run the one it was made of
  const T = 1e9, born = (ago, more = {}, R = W) => R.leftWithToo(N, X, { held: false, from: A, since: T, born: T - ago, ...more }), MIN = W.GRACE_MS;
  ok(same([too({ came: 'resume' }), too({ from: RAN, came: 'resume' }), born(MIN + 1), born(MIN + 1, { came: 'startup' }), born(-5, { came: 'resume' })], Array(5).fill(null)) && same([born(MIN), born(-5), born(0, { born: null }), born(MIN + 1, { came: 'fork' }), too({ came: 'fork' })], Array(5).fill(ALL)),
    'one that was only brought back, by the call that says so or by a birth older than the window\'s time with the one it was made of: nothing; the word of the call goes before the birth, and with neither it is left out');
  const noWord = ruleWith("came === 'resume' || (came", 'false || (came', 'word-not-read'), noBirth = ruleWith('born !== null && born < since - GRACE_MS', 'false', 'birth-not-read');
  ok(same(noWord.leftWithToo(N, X, { held: false, from: A, came: 'resume' }), ALL) && same(born(MIN + 1, {}, noBirth), ALL), 'RED twice (the word is not read; the birth is not read): an old branch that was only brought back is left out with the window\'s own');
  const S = { createdAt: 5, _letGoAt: 90 };
  ok(same([W.ranSince(S, { was: A, before: { at: 40 }, since: 70 }, A), W.ranSince(S, { was: A, before: { at: null }, since: 70 }, A), W.ranSince(S, { was: A, since: 70 }, A), W.ranSince(S, { was: A, ran: [RAN], since: 70 }, RAN), W.ranSince(S, { was: A, ran: [RAN], since: 0 }, RAN), W.ranSince(S, { was: A, since: 70 }, WT)], [40, 5, 5, 70, 5, 5]),
    'since when the window ran it: the one before since the let-go before it, one brought back on the way since the window is nobody, and any other, or where that is not known, since the window began');
  const back = W.standingBack({ backend: 'claude', mode: 'terminal' }, { outDone: [X, 7, '../x', ...Array.from({ length: W.RAN_MAX }, (_, i) => cid('n' + i))] }), kinds = W.outOwedBack([{ id: X, kind: W.UNPROVEN }, { id: A, kind: 'branch' }, { id: RAN, kind: 'else' }]).map((o) => o.kind);
  ok(back._outDone.length === W.RAN_MAX && !back._outDone.includes(X) && same(W.standingBack({ backend: 'claude', mode: 'terminal' }, { outDone: [X, 7, '../x'] })._outDone, [X]) && [{ outDone: 'x' }, {}, null].every((m) => W.standingBack({ backend: 'claude', mode: 'terminal' }, m)._outDone === null) && same(kinds, ['unproven', 'branch', 'clear']), 'the record keeps which were done, and that a note is of one not proven', { back, kinds });
}

console.log('— ② A CLEAR');
{
  const w = world(), s = w.open('sess-1', { groups: ['g-1'], gave: { name: 'Harbour' } }), A = s.claudeSessionId;
  const first = await w.says('sess-1', A, 'startup');
  ok(!first.waited && first.as === 'own' && w.at('sess-1') === null, 'a call that names the conversation of the window waits for nothing');
  await w.clk.pass(60000);
  const X = clears(w, 'sess-1'), r = await w.says('sess-1', X, 'clear');
  ok(r.waited && r.as === 'start' && w.at('sess-1') === 'checking' && same(w.ids('sess-1'), [null, null]) && s._nobody.left === true && s._nobody.named === X && same(s._letGoThreads, [A]),
    'at its own start call: the lock names another, so the one before is let go inside that call; the next one has no file yet, so nothing is its id, and the call is told what the start of a conversation is told', s._nobody);
  ok(same([w.meta('sess-1').claudeSessionId, w.meta('sess-1').nobody.was, w.meta('sess-1').letGoThreads], [null, A, [A]]) && same(w.left, [['sess-1', A]]) && w.heard.cuts === 1, '…its record says so at once, what stood under the window\'s name went to the one that was left, and what was open without a token is judged again');
  ok(s._goal === null && s._artifacts === null && s._accountId === 'acct-1' && s._initialGroupId === 'g-1' && same(w.saved, [{ key: `claude:${A}`, config: { account: 'acct-1', accountRan: 'acct-1' }, name: 'Harbour', began: s.createdAt }]) && s.name === 'Session' && s._nameExplicit === false,
    'what was the conversation\'s is gone from the window, what is the run\'s and the window\'s stays; what the one that was left ran on is in its own saved settings, as VibeSpace\'s own word (row B-a2bc), and its name with it', [w.saved, s.name]);
  const numbered = async (id) => { const z = world(), t = z.open(id, { gave: { name: 'Harbour' } }); await z.says(id, t.claudeSessionId, 'startup'); await z.says(id, clears(z, id), 'clear'); return [z.at(id), t.name, t._nameExplicit]; };
  ok(same(await numbered('sess-7-1700000000000'), ['checking', 'Session 7', false]), '…and the name is the plain one a new window gets, by the window\'s own number');
  s._preambleSeen = true; w.pc.talk(X, { at: w.clk.now() + 20 }); await w.clk.pass(50);
  ok(w.at('sess-1') === null && same(w.ids('sess-1'), [X, X]) && s._begunId === X && s._nextWaits === true && s._nobody === null && s._preambleSeen === true && s.name === 'Harbour' && same(s._picks, { name: 'Harbour' }) && s._bornHere === true && s._forkSourceId === null,
    'its file is there: it is the window\'s own next conversation at the first look, unseen by the person; what the start gave is owed to it, and nothing is asked twice', [w.at('sess-1'), s._picks, s.name]);
  ok(w.meta('sess-1').nobody === null && w.meta('sess-1').begunId === X && w.meta('sess-1').nextWaits === true && w.clk.waiting() === 0, '…its record too, and no clock is left running');
  const again = await w.says('sess-1', X, ''); ok(!again.waited && again.as === 'own', 'its next call is its own again');

  // an empty one in between leaves nothing
  await w.clk.pass(9000); w.saved.length = 0; w.left.length = 0;
  const Y = clears(w, 'sess-1'); await w.says('sess-1', Y, 'clear'); w.pc.talk(Y, { at: w.clk.now() }); await w.clk.pass(50);
  ok(s.claudeSessionId === Y && same(s._letGoThreads, [X, A]) && w.saved.length === 0 && w.left.length === 0 && s._letGoOlder === false, 'cleared again before a word was said: the empty one has no settings and nothing under the window\'s name, and whose place in the groups the next one takes is asked of the last that was spoken to', s._letGoThreads);

  // compaction
  const c = await w.says('sess-1', Y, 'compact'); ok(!c.waited && c.as === 'own' && s.claudeSessionId === Y, 'a compaction names the same conversation: nothing is asked');

  // WHOSE SAVED SETTINGS IT TAKES ALONG AT ITS FIRST WORD (row B-ea64): the last conversation somebody spoke to that this program was started on, however often the window was cleared or left it and came home
  const OPENED = (K, why = 'resumed') => ({ _begunId: null, _begunNot: { id: K, is: 'older', why, groups: [] } });
  const takes = async (more, { HUBS, home = false, times = 1 } = {}) => {
    const z = world({ HUBS }), K = cid('kept'), t = z.open('sess-3', { shows: K, more: more(K) }), goes = async (to, how) => { z.pc.lock(t.program, to, { since: z.clk.now() }); await z.says('sess-3', to, how); if (how === 'clear') z.pc.talk(to, { at: z.clk.now() + 20 }); await z.clk.pass(5000); };
    await z.says('sess-3', K, 'startup'); await z.clk.pass(60000); if (home) { const O = cid('old'); z.pc.talk(O, { at: 5 }); await goes(O, 'resume'); await goes(K, 'resume'); } for (let i = 0; i < times; i++) await goes(cid('next'), 'clear');
    const note = z.meta('sess-3').savedAtStart || {}; return note.id === t.claudeSessionId && note.id !== K ? (note.takes === K ? 'its' : note.takes || 'none') : 'not its own'; };
  const whose = [await takes(() => ({})), await takes(OPENED), await takes((K) => ({ ...OPENED(K, 'before'), _savedAtStart: { id: K, permission: 'plan', effort: '', account: '' } })), await takes(OPENED, { home: true }), await takes(OPENED, { times: 2 }), await takes((K) => OPENED(K, 'before'))];
  ok(same(whose, ['its', 'its', 'its', 'its', 'its', 'none']), 'one begun here, one the window was opened again with, one a restart went on with, the same after an older one was looked at inside, and past an empty one in between; not one that was only brought back inside the program: it ran on nothing of that one\'s', whose);
  const deaf = [await takes(OPENED, { HUBS: hubWith("word !== 'older' || note || (LC().begunNotOf(s) || {}).why === 'resumed' ? was : null", "word !== 'older' ? was : null", 'an-older-one-gives-none') }), await takes(OPENED, { home: true, HUBS: hubWith("why: n.resumed ? 'resumed' : 'before'", "why: 'before'", 'home-as-an-older-one') })];
  ok(same(deaf, ['none', 'none']), 'RED (it goes by who is older than the window; the way home forgets how it was opened): the next one comes back on the defaults', deaf);

  // the call that cannot be proven after all
  const unproven = async (HUBS) => {
    const z = world({ HUBS }), t = z.open('sess-2', { shows: cid('b') }); await z.says('sess-2', t.claudeSessionId, ''); const O = clears(z, 'sess-2'), told = await z.says('sess-2', O, 'clear');
    t._toolsIntroSeen = true; t._preambleSeen = true; t._groupSeenAt = new Map([['g-1', 1]]); t._listCuts = 2; z.pc.talk(O, { at: z.clk.now() - 86400000 }); await z.clk.pass(50);
    return { as: told.as, at: z.at('sess-2'), why: t._nobody && t._nobody.why, seen: [!!t._toolsIntroSeen, !!t._preambleSeen, t._groupSeenAt.size, t._listCuts], kept: z.meta('sess-2').seenMarks };
  };
  const taken = { as: 'start', at: 'went-on', why: 'older', seen: [false, false, 0, null], kept: null }, un = await unproven(), unCount = await unproven(hubWith("'_sigStale', '_listCuts',", "'_sigStale',", 'keeps-a-count')), unRed = await unproven(hubWith('else delete n.fresh;\n    untell(id, s); keepMeta', 'else delete n.fresh;\n    keepMeta', 'keeps-marks'));
  ok(same(un, taken), 'told as a start on the two facts alone and not proven after it: what was marked as told is taken back, so its own window is told all of it', un);
  ok(unRed.why === 'older' && same(unRed.seen, [true, true, 1, 2]), 'RED (what it was told stays marked): the window of its own it is opened in is not told the tools nor the groups', unRed);
  ok(same(unCount.seen, [false, false, 0, 2]), 'RED (the count of the answers without room for a list not among the marks): it goes on in the next conversation', unCount);
  const red = async (HUBS) => { const v = world({ HUBS }), u = v.open('sess-3'); await v.says('sess-3', u.claudeSessionId, ''); const Q = clears(v, 'sess-3'), a = await v.says('sess-3', Q, 'clear'); return { v, u, a, Q }; };
  const lazy = await red(hubWith("    const r = await within(look(id, s), W.CALL_MS); if (!stands(id, s)) return; spoke(); if (!r) return;", '    const r = null; if (!r) return;', 'no-look'));
  ok(lazy.a.as === 'checking' && lazy.u._nobody.left === false, 'RED: without the look inside the call the next conversation\'s own start is told «try again»');
  const early = await red(hubOver("  if (!head) return { wait: 'no-file' };", "  if (!head) return { own: 'clear' };", 'no-head'));
  ok(early.u.claudeSessionId === early.Q, 'RED: a hub that asks for no file takes an id on a word of the lock alone');

  // cleared once more while the file of the one before is still being read
  const twice = async (HUBS) => {
    const z = world({ HUBS }), t = z.open('sess-5'); await z.says('sess-5', t.claudeSessionId, ''); const one = clears(z, 'sess-5', cid('one')), open = z.pc.fsp.open; let go = null; z.pc.talk(one, { at: z.clk.now() });
    z.pc.fsp.open = async (fp) => { if (fp.includes(one)) await new Promise((r) => { go = r; }); return open(fp); }; await z.says('sess-5', one, 'clear');
    const two = clears(z, 'sess-5', cid('two')); z.pc.talk(two, { at: z.clk.now() }); await z.says('sess-5', two, 'clear'); z.pc.fsp.open = open; const waited = !!go; if (go) go(); await turn(); await z.clk.pass(50); return { waited, runs: t.claudeSessionId === two ? 'two' : t.claudeSessionId === one ? 'one' : t.claudeSessionId };
  };
  const latest = await twice(), stale = await twice(hubWith(': k.turn !== turn ? {', ': false ? {', 'whose-turn'));
  ok(same(latest, { waited: true, runs: 'two' }), 'cleared once more while the first one\'s file is being read: a look that began before the second call writes nothing after it, and the window is the second one\'s', latest);
  ok(stale.waited && stale.runs === 'one', 'RED (a look does not ask whether it is still its turn): the window takes the first one, which its program has left', stale);
}

console.log('— ③ ONE BROUGHT BACK, AND BACK AGAIN');
{
  const w = world(), s = w.open('sess-1'), A = s.claudeSessionId, X = cid('old'); await w.says('sess-1', A, ''); w.pc.talk(X, { at: w.clk.now() - 9 * 86400000 });
  const r = await w.says('sess-1', X, 'resume');   // at that call its program's lock still names the one before
  ok(r.waited && r.as === 'checking' && s._nobody.left === false && same(w.ids('sess-1'), [null, null]) && W.mayRunIds(s).length === 2 && s._letGoThreads === null, 'a call names another and the lock does not yet: nobody, and the one before is not let go: it may still run here', s._nobody);
  await w.clk.pass(20); w.pc.lock(s.program, X, { since: w.clk.now() }); await w.clk.pass(40);
  ok(w.at('sess-1') === 'went-on' && s._nobody.named === X && s._nobody.why === 'older' && same(s._letGoThreads, [A]) && same(w.ids('sess-1'), [null, null]) && same(W.mayRunIds(s), [X]) && w.clk.waiting() === 0,
    'at the first look the lock names it, an older one of the person: the window is nobody, it is never taken as the window\'s own, and the question is closed', s._nobody);
  const later = await w.says('sess-1', X, ''); ok(later.waited && later.as === 'went-on' && w.clk.waiting() === 0, 'its next prompt asks nothing anew: what is judged for good stays so');
  await w.clk.pass(5000); w.pc.lock(s.program, A, { since: w.clk.now() }); const b = await w.says('sess-1', A, 'resume');
  ok(b.as === 'own' && same(w.ids('sess-1'), [A, A]) && s._nobody === null && s._letGoThreads === null && s._begunId === A && s.name === 'Harbour' && w.meta('sess-1').nobody === null, 'back to the one it was opened for: it is that one\'s window again, by its name and its beginning, at the first call that names it', [w.ids('sess-1'), s.name]);
  // …unless another window holds it by now
  const v = world(), t = v.open('sess-1'), B = t.claudeSessionId; await v.says('sess-1', B, ''); v.pc.talk(X, { at: 5 }); v.pc.lock(t.program, X, { since: v.clk.now() }); await v.says('sess-1', X, 'resume');
  v.open('sess-9', { shows: B }); v.pc.lock(t.program, B, { since: v.clk.now() }); const h = await v.says('sess-1', B, 'resume');
  ok(h.as !== 'own' && t._nobody && same(v.ids('sess-1'), [null, null]) && v.active.get('sess-9').claudeSessionId === B, 'the same, while another window has it open: that one keeps it, one conversation in one window');
  const M = hubWith("    for (const [wid, o] of activeSessions) if (wid !== id && o && [o.claudeSessionId, o.backendSessionId].includes(x) && !LC().liveForkPending(o)) return false;   // (a fork that waits for its first message shows this id and is another one)\n", '', 'takes-back'), m = world({ HUBS: M }), q = m.open('sess-1'), C = q.claudeSessionId;
  await m.says('sess-1', C, ''); m.pc.talk(X, { at: 5 }); m.pc.lock(q.program, X, { since: m.clk.now() }); await m.says('sess-1', X, 'resume'); m.open('sess-9', { shows: C }); m.pc.lock(q.program, C, { since: m.clk.now() }); await m.says('sess-1', C, 'resume');
  ok(q.claudeSessionId === C, 'RED: a hub that does not ask who else has it gives one conversation two windows');
  // one that another window holds
  const o = world(), a = o.open('sess-1'), H = o.open('sess-2', { shows: cid('h') }).claudeSessionId; await o.says('sess-1', a.claudeSessionId, ''); o.pc.lock(a.program, H, { since: o.clk.now() }); await o.says('sess-1', H, 'resume');
  ok(a._nobody.why === 'held' && o.active.get('sess-2').claudeSessionId === H, 'one that another window holds: that window keeps it, this one says where it is');
  // …or that a chat runs after its own /clear (row B-8c35): the chat goes by the one before it, and the new one has just begun, so its date alone would prove it this window's
  const beside8 = async (HUBS) => { const z = world({ HUBS }), a = z.open('sess-1'), N = cid('n'); z.open('sess-2', { more: { mode: 'chat', _cliSaidId: N } }); await z.says('sess-1', a.claudeSessionId, ''); z.pc.talk(N, { at: z.clk.now() }); await z.clk.pass(9000); z.pc.lock(a.program, N, { since: z.clk.now() }); await z.says('sess-1', N, 'resume'); return [a.claudeSessionId === N, a._nobody && a._nobody.why]; };
  const runs8 = await beside8(), taken8 = await beside8(hubWith('o.backendSessionId, wentOnIn(o)].includes(x)', 'o.backendSessionId].includes(x)', 'goes-by-what-is-held'));
  ok(same(runs8, [false, 'held']) && same(taken8, [true, null]), 'one that a chat went on in by its own /clear, seconds ago: it runs there, so this window is nobody and says where it is. RED beside it: a hub that goes by what a window holds gives it to the terminal, and one conversation has two windows', { runs8, taken8 });
  // …and at a start of the hub, when that chat has said nothing yet: its own lock tells which one it runs, so that is read before the terminals are asked
  const start8 = async (looked) => { const z = world(), a = z.open('sess-1'), N = cid('n'), at = z.clk.now(), c = z.open('sess-2', { more: { mode: 'chat', ...(looked ? { _lockSaidId: N } : {}) } }); z.pc.talk(N, { at }); z.pc.lock(a.program, N, { since: at + 9000 }); z.pc.lock(c.program, N, { since: at }); await Promise.all([z.one.askAll(), z.clk.pass(60000)]); return [a.claudeSessionId === N, a._nobody && a._nobody.why]; };
  const told8 = await start8(true), early8 = await start8(false); ok(same(told8, [false, 'held']) && same(early8, [true, null]), '…after a start of the hub too, once that chat\'s own lock is read. RED beside it: asked before that, the terminal takes it', { told8, early8 });
  // the way back as a computer does it: at the call that names it, the lock still names the older one
  const homeward = async (HUBS) => {
    const z = world({ HUBS }), t = z.open('sess-1'), K = t.claudeSessionId; await z.says('sess-1', K, ''); z.pc.talk(X, { at: 5 }); z.pc.lock(t.program, X, { since: z.clk.now() }); await z.says('sess-1', X, 'resume'); await z.clk.pass(5000);
    const b = await z.says('sess-1', K, 'resume'), may = W.mayRunIds(t), shut = !!W.windowMayRun(z.active, K) && !!W.windowMayRun(z.active, X); await z.clk.pass(20); z.pc.lock(t.program, K, { since: z.clk.now() }); await z.clk.pass(40); return { as: b.as, may: may.length, shut, home: t.claudeSessionId === K, clocks: z.clk.waiting() };
  };
  const home = await homeward(), adrift = await homeward(hubWith('const early = !last && (past || (!!n.heard && n.heard !== says.id)), on', "const early = asks().to === 'back' && !last && (past || (!!n.heard && n.heard !== says.id)), on", 'judged-at-once'));
  ok(same(home, { as: 'checking', may: 2, shut: true, home: true, clocks: 0 }), 'back to it, while the lock still names the older one: nothing is judged on that, neither of the two is started elsewhere meanwhile, and at the first look it is that one\'s window again', home);
  ok(adrift.home === false && adrift.clocks === 0, 'RED (what the lock names is judged though the call named another): the question is closed on the older one, and the window stays nobody though its own conversation runs in it', adrift);
  // …and what was filed under the window's name is found again: an approval, a page, a job of a window that was cleared once stand under the name of THAT going-on (W.windowScope, W.windowSince), here and in the record
  const refiled = async (HUBS, reads = false) => {
    const z = world({ HUBS }), t = z.open('sess-1'), files = () => [W.windowScope(t, 'sess-1'), W.windowSince(t), t._letGoOlder]; await z.says('sess-1', t.claudeSessionId, ''); await z.clk.pass(60000); const N = clears(z, 'sess-1'); await z.says('sess-1', N, 'clear'); z.pc.talk(N, { at: z.clk.now() }); await z.clk.pass(60000); t._nextWaits = false; const was = files();   // (spoken to)
    z.pc.talk(X, { at: 5 }); z.pc.lock(t.program, X, { since: z.clk.now() }); await z.says('sess-1', X, 'resume'); await z.clk.pass(5000); const away = files(); if (reads) Object.assign(t, W.standingBack(t, JSON.parse(J(z.meta('sess-1'))))); z.pc.lock(t.program, N, { since: z.clk.now() }); await z.says('sess-1', N, 'resume');
    return { home: t.claudeSessionId === N, moved: !same(away, was), files: same(files(), was), record: same([z.meta('sess-1').letGoAt, z.meta('sess-1').letGoOlder], was.slice(1)) }; };
  const found = { home: true, moved: true, files: true, record: true }, refound = [await refiled(), await refiled(SW, true)], astray = await refiled(hubWith('if (n.before) { s._letGoAt = n.before.at; s._letGoOlder = n.before.older; }', '', 'the-way-home-is-a-new-one'));
  ok(refound.every((r) => same(r, found)) && astray.home && !astray.files, 'a window cleared once, then away from its conversation and home: what that one had filed under the window\'s name is found again, a start of the hub in between too. RED beside it: it is asked for under the name of the last let-go, where nothing was filed', { refound, astray });
  // …and a fork of it that waits for its first message shows its id, and is another one
  const beside = async (HUBS) => { const z = world({ HUBS }), t = z.open('sess-1'), K = t.claudeSessionId; await z.says('sess-1', K, ''); z.open('sess-9', { shows: K, more: { _forkRequested: true, _forkSourceId: K } }); z.pc.talk(X, { at: 5 }); z.pc.lock(t.program, X, { since: z.clk.now() }); await z.says('sess-1', X, 'resume'); z.pc.lock(t.program, K, { since: z.clk.now() }); await z.says('sess-1', K, 'resume'); return t.claudeSessionId === K; };
  ok(await beside() === true && await beside(hubWith(' && !LC().liveForkPending(o)) return false;', ') return false;', 'a-fork-holds-it')) === false, 'a fork of it that waits for its first message holds nothing: the way back is open. RED beside it: a hub that counts that fork as another window of it');
}

console.log('— ④ A BRANCH');
{
  const branch = async (o = {}) => { const w = world(o), s = w.open('sess-1'), A = s.claudeSessionId; await w.says('sess-1', A, ''); await w.clk.pass(60000); const X = cid('br'); w.pc.talk(X, { at: w.clk.now(), parent: A }); const r = await w.says('sess-1', X, 'fork'); await w.clk.pass(14); w.pc.lock(s.program, X, { since: w.clk.now() }); await w.clk.pass(40); return { w, s, A, X, r }; };
  const g = await branch();
  ok(g.r.as === 'checking' && same(g.w.ids('sess-1'), [g.X, g.X]) && g.s._bornHere === false && g.s._forkSourceId === g.A && same(g.s.forkedFrom, [g.A]) && same(g.s._letGoThreads, [g.A]), 'made here, of the conversation this window held: its own at the first look, and it knows its parent', g.s._nobody);
  const n = await branch({ births: false });
  ok(n.w.at('sess-1') === 'went-on' && n.s._nobody.why === 'branch' && same(n.w.ids('sess-1'), [null, null]), 'on a home that keeps no births nothing tells it from one made elsewhere: nobody, and the page has the ways on');
  // away from it and home again before a word: it waits for its first word still, and is owed the same
  const roams = async (o = {}) => { const { w, s, A, X } = await branch(o), goes = async (to) => { w.pc.lock(s.program, to, { since: w.clk.now() }); await w.says('sess-1', to, 'resume'); await w.clk.pass(5000); }, at = () => [s.claudeSessionId === X, s._nextWaits, { [A]: 'the one before', [X]: 'its own' }[(s._savedAtStart || {}).takes] || null], first = at(); await goes(A); const away = [s.claudeSessionId, s._nextWaits]; if (o.reads) Object.assign(s, o.reads(W.standingBack(s, JSON.parse(JSON.stringify(w.meta('sess-1')))))); await goes(X); return [first, away, at(), w.meta('sess-1').nextWaits]; };
  const home = await roams(), lost = await roams({ HUBS: hubWith('s._nextWaits = n.waits === true;', '', 'home-as-spoken-to') });
  ok(same(home, [[true, true, 'the one before'], [null, false], [true, true, 'its own'], true]), 'left for the one before it and come back to, all before a word: it waits for its first word still; how it is to run is its own by then, for a branch holds what was said (row B-69d0; scripts/test-window-goes-on.mjs lays it), so it takes nothing more', home);
  ok(same(lost[2], [true, false, 'its own']), 'RED (the way home does not say that it waits): its first word pays nothing', lost);
  const read = await roams({ reads: (b) => b }), drops = await roams({ reads: (b) => ({ ...b, _nobody: { ...b._nobody, waits: false } }) });
  ok(same(read, home) && same(drops[2], [true, false, 'its own']), '…and the same where the hub is started again while it is away: the record says that it waits (RED: one that drops it pays nothing)', { read, drops });
}

console.log('— ⑤ WHOSE CALL IT IS');
{
  const w = world(), s = w.open('sess-1'), A = s.claudeSessionId, X = cid('in'), [shell, program, wrapper] = s.chain; await w.says('sess-1', A, '');
  const inner = { ...w.pc.put(2001, shell.pid), file: 'c1' }, r = await w.says('sess-1', X, 'startup', { chain: [inner, shell, program, wrapper] });
  ok(r.as === 'other' && s.claudeSessionId === A && s._nobody === null, 'a Claude started inside it, before it has a lock of its own: the program file tells; the window is untouched and nothing is rung');
  w.pc.put(2100, 1); const out = await w.says('sess-1', X, 'startup', { chain: [{ ...w.pc.put(2101, 2100), file: 'c1' }, { pid: 2100, start: '210000', file: 'e0' }] });
  ok(out.as === 'other' && s.claudeSessionId === A, 'a helper in the background that kept the window\'s token is another\'s too');
  const none = await w.says('sess-1', X, 'clear', { headers: headersOf(X, 'clear', []) }), lied = await w.says('sess-1', X, 'clear', { chain: [{ ...shell, start: '1' }, program, wrapper] });
  ok(none.as === 'own' && lied.as === 'other' && s.claudeSessionId === A && s._nobody === null && quiet.lines.some((l) => l.includes("could not be placed among this computer's processes")), 'nothing handed on: the answer of before, and one line in the journal; numbers that hold no more: another\'s, and the window, whose lock names what it holds, stays as it is');
  // a launcher started the program again: its witness is new, and the same looks judge what it names
  w.pc.gone(program.pid); const p2 = { ...w.pc.put(program.pid + 50, wrapper.pid), file: 'c1' }, Y = cid('new'); w.pc.lock(p2.pid, Y); w.pc.talk(Y, { at: w.clk.now() }); await w.clk.pass(10);
  const l = await w.says('sess-1', Y, 'startup', { chain: [p2, wrapper] }); ok(l.as === 'own' && s.claudeSessionId === Y && same(s._letGoThreads, [A]), 'a launcher that starts the program again: the nearest lock below the wrapper is the new witness, and its new conversation is proven by its start');
  const f = world(), t = f.open('sess-1', { more: { claudeSessionId: null, backendSessionId: null } }), before = await f.says('sess-1', cid('first'), 'startup');
  ok(!before.waited && before.as === 'own' && t._nobody === null, 'before a window has its first id no call is weighed: its own start is what adopts it');
  // a call that names another one and cannot be placed is another's to whoever answers it, and the window is asked all the same
  const placed = async (HUBS, bad = true) => {
    const z = world({ HUBS }), t = z.open('sess-1'); await z.says('sess-1', t.claudeSessionId, ''); const N = clears(z, 'sess-1'), read1 = z.pc.fsp.readFile, chain = bad ? [{ ...t.chain[0], start: '1' }, ...t.chain.slice(1)] : t.chain; let go = null;
    if (!bad) z.pc.fsp.readFile = async (fp) => { if (fp === z.pc.proc(t.chain[0].pid)) await new Promise((r) => { go = r; }); return read1(fp); };
    const r = await z.says('sess-1', N, 'clear', { chain }); if (!bad) { await z.clk.pass(W.CALL_MS); z.pc.fsp.readFile = read1; } const as = bad ? r.as : z.one.answers(r.req, t); if (go) go(); await turn(); const at = z.at('sess-1'); z.pc.talk(N, { at: z.clk.now() }); await z.clk.pass(50); return { as, at, own: t.claudeSessionId === N };
  };
  const sure = { as: 'other', at: 'checking', own: true }, number = await placed(), late = await placed(SW, false), asOwn = await placed(hubWith("      if (!W.nobodyOf(s)) how.set(req, 'other');", '', 'as-the-window'));
  ok(same(number, sure) && same(late, sure), 'a clear whose own call could not be placed (a number that holds no more; a computer that read it too late): that call is answered as another\'s, its program\'s lock tells, and the next one is the window\'s own at the first look', { number, late });
  ok(asOwn.as === 'own', 'RED (answered as the window\'s own): the next conversation is told, and takes, what is the one before\'s', asOwn);
  // …such a call of a branch, while the lock still names the one it was made from: that look is no word of the one before, and the next one tells
  const badly = (t) => ({ chain: [{ ...t.chain[0], start: '1' }, ...t.chain.slice(1)] }), branched = async (HUBS) => { const z = world({ HUBS }), t = z.open('sess-1'), K = t.claudeSessionId, N = cid('br'); await z.says('sess-1', K, ''); await z.clk.pass(60000); z.pc.talk(N, { at: z.clk.now(), parent: K }); await z.clk.pass(5); const r = await z.says('sess-1', N, 'fork', badly(t)); await z.clk.pass(14); z.pc.lock(t.program, N, { since: z.clk.now() }); await z.clk.pass(1100); return { as: r.as, own: t.claudeSessionId === N, why: t._nobody && t._nobody.why }; };
  const made = await branched(), older = await branched(hubWith('askNow(id, s, { hears: false })', 'askNow(id, s)', 'a-look-is-a-word'));
  ok(same(made, { as: 'other', own: true, why: null }) && same(older, { as: 'other', own: false, why: 'branch' }), 'a branch whose own call could not be placed: the window\'s own at the second look. RED beside it: a hub that takes the first look for a word of the one before judges the branch older than it, for good', { made, older });
  // …and one in a window that is nobody already: it is told why, as ever
  const lone = async (HUBS) => { const z = world({ HUBS }), t = z.open('sess-1'), O = cid('o'); await z.says('sess-1', t.claudeSessionId, ''); z.pc.talk(O, { at: 5 }); z.pc.lock(t.program, O, { since: z.clk.now() }); await z.says('sess-1', O, 'resume'); await z.clk.pass(60); return (await z.says('sess-1', O, '', badly(t))).as; };
  const why = [await lone(), await lone(hubWith("if (!W.nobodyOf(s)) how.set(req, 'other');", "how.set(req, 'other');", 'told-nothing'))]; ok(same(why, ['went-on', 'other']), 'a prompt that could not be placed in a window that is nobody: answered with the sentence of such a window. RED beside it: a hub that answers it as another\'s says nothing', why);
  // …and the window's own lock cannot be read whole while a program inside it, with a lock of its own, calls: at that call, at a start of the hub, and before a start's sweep. No answer, and that one is never judged in its place
  const TEARS = [[(z, t) => z.pc.refuse(z.pc.lockFile(t.program)), 'refused'], [(z, t) => z.pc.tear(t.program), 'torn']], within = (z, t, N) => { const p = { ...z.pc.put(2001, t.chain[0].pid), file: 'c9' }; z.pc.lock(2001, N); z.pc.talk(N, { at: z.clk.now() }); return p; };
  const inner2 = async (HUBS, tears, { knows = true } = {}) => { const z = world({ HUBS }), t = z.open('sess-1'), K = t.claudeSessionId, N = cid('in'); if (knows) await z.says('sess-1', K, ''); const p = within(z, t, N); tears(z, t); const r = await z.says('sess-1', N, 'startup', { chain: [p, ...t.chain] }); return { as: r.as, held: t.claudeSessionId === K }; };
  const NOT = { as: 'other', held: true }, IGNORES = ['own < 0 || inside.map(torn).lastIndexOf(true) > own', 'own < 0', 'torn-is-none-2'], calls = []; for (const [tears] of TEARS) for (const knows of [true, false]) calls.push(await inner2(SW, tears, { knows })); const taken2 = await inner2(hubOver(...IGNORES), TEARS[1][0], { knows: false });
  ok(calls.every((r) => same(r, NOT)) && taken2.held === false, 'a program inside it calls while the window\'s own lock cannot be read, its program known from before or not: the call is another\'s, and the window stays as it is. RED beside it: a hub that judges the next lock down takes that one for the window\'s', { calls, taken2 });
  const starts = async (HUBS, tears) => { const z = world({ HUBS }), t = z.open('sess-1'), K = t.claudeSessionId; within(z, t, cid('in')); tears(z, t); const q = z.one.askAll(); await z.clk.pass(60000); const r = await q, whole = await z.one.askPrograms(); return [t.claudeSessionId === K, r.none, whole, z.one.witnesses().map((w) => w.pid)]; }, NEXT = hubWith('torn = { pid: Number(pid), unreadable: true };', 'torn = null;', 'the-next-one-down');
  const asks = []; for (const [tears] of TEARS) asks.push(await starts(SW, tears)); const down = await starts(NEXT, TEARS[1][0]);
  ok(asks.every((r) => same(r, [true, 1, false, []])) && same([down[0], down[2], down[3]], [false, true, [2001]]), '…at a start of the hub: that terminal is «not known», and the window stays as it was; and before a start\'s sweep: the programs of the open terminals are not known whole, so the sweep ends none. RED beside it, twice: the window is taken for the inner one\'s, and the sweep is handed that one in place of the window\'s own', { asks, down });
  // …the storage of the locks hangs: nothing more is asked about their processes either, for that question is a read on the hub's loop, of what may stand on the same storage
  const hangs = async (HUBS) => { let on = false; const asked = [], z = world({ HUBS, deps: { hung: () => on, isClaude: (pid) => { if (on) asked.push(pid); return true; } } }), t = z.open('sess-1'); await z.says('sess-1', t.claudeSessionId, ''); on = true; await z.says('sess-1', cid('n'), 'clear'); await z.clk.pass(60000); await z.one.askPrograms(); return asked.length; };
  const quietly2 = [await hangs(SW), await hangs(hubWith("if (l && l.hung) return { is: 'unread' }; ", '', 'asks-beside-a-hang'))]; ok(quietly2[0] === 0 && quietly2[1] > 0, 'the storage of the locks hangs: the hub reads nothing more of their programs. RED beside it: it asks what each of them is, on its loop', quietly2);
  // …and a clear that is heard in such a moment is nobody's answer: never another program's, or its window would stay the one before until its next call
  const heardIn = async (HUBS) => { let on = false; const z = world({ HUBS, deps: { hung: () => on } }), t = z.open('sess-1'), x = clears(z, 'sess-1'); z.pc.lock(t.program, t.claudeSessionId); await z.says('sess-1', t.claudeSessionId, ''); await z.clk.pass(60000); z.pc.lock(t.program, x, { since: z.clk.now() }); on = true; const { as } = await z.says('sess-1', x, 'clear'); z.pc.talk(x, { at: z.clk.now() + 20 }); on = false; await z.clk.pass(3000); return [as, t.claudeSessionId === x]; };
  const passes = [await heardIn(SW), await heardIn(hubWith("if (l && l.hung) return { is: 'unread' }; const by = wroteBy(l, p);", "const by = l && l.hung ? 'torn' : wroteBy(l, p);", 'a-shell-passes-for-a-program'))];
  ok(same(passes, [['other', true], ['other', false]]), 'a clear is heard while that storage hangs: its window is asked again as soon as it answers, and is the next one\'s own. RED beside it: the shell between the hook and its program counts as a program inside, and the window stays the conversation it has left', passes);
  // …a program that is started inside it (one whose file is not the window's program's, and which has written no lock yet), while the window's own lives
  const begins = async (HUBS) => { const z = world({ HUBS }), t = z.open('sess-1'), K = t.claudeSessionId; await z.says('sess-1', K, ''); const r = await z.says('sess-1', cid('in'), 'startup', { chain: [{ ...z.pc.put(2001, t.chain[0].pid), file: 'c9' }, ...t.chain] }); return { as: r.as, held: t.claudeSessionId === K }; };
  const begun = await begins(), taken3 = await begins(hubWith(', known: await alive(of(s).witness) });', ' });', 'forgets-its-program'));
  ok(same(begun, NOT) && same(taken3, { as: 'checking', held: false }), 'a program of another build started inside it, before it has a lock: a start is never the window\'s own program\'s while that one lives. RED beside it: a hub that does not hand on what it knows makes the window nobody for it', { begun, taken3 });
  // A LOCK WITH NO STAMP OF ITS WRITER (an older build), and a program that keeps none: nothing here can prove what it runs. The answer of before, never a terminal that hears nothing; and no sweep ends such a program
  const silent = async (how, HUBS) => { const z = world({ HUBS }), t = z.open('sess-1'), K = t.claudeSessionId, N = cid('n'); if (how === 'no stamp') z.pc.lock(t.program, N, { stamp: false }); else z.pc.files.delete(z.pc.lockFile(t.program)); const r = await z.says('sess-1', N, 'clear'); await z.clk.pass(61000); return [r.as, t.claudeSessionId === K, await z.one.askNow('sess-1', t), await z.one.askPrograms(), same(z.one.witnesses().map((w) => w.pid), how === 'no stamp' ? [t.program] : [])]; };
  const quietly = [await silent('no stamp'), await silent('no lock')], deafTo = await silent('no stamp', hubWith("      if (w && !W.nobodyOf(s) && await within(witnessOf(id, s), W.CALL_MS) === null) return;", '', 'mute-for-good')), ended2 = await silent('no stamp', hubWith("k.mute = found && found.by === 'mute' ? found.at : null;", 'k.mute = null;', 'mute-unsaid'));
  ok(quietly.every((r) => same(r, ['own', true, 'none', true, true])), 'its lock carries no stamp, or there is none: its calls are answered as before, for good, and a start\'s sweep is handed the program that can be found', quietly);
  ok(deafTo[0] === 'other' && ended2[4] === false, 'RED twice: such a terminal is told nothing for as long as it lives; and the sweep before a start is not handed its program', { deafTo, ended2 });
}

console.log('— ⑥ THE SIX ENDS OF A QUESTION THAT IS STILL OPEN');
{
  const asked = async (o) => { const w = world(o), s = w.open('sess-1'), A = s.claudeSessionId, X = cid('q'); await w.says('sess-1', A, ''); w.saved.length = 0; await w.says('sess-1', X, 'resume'); return { w, s, A, X }; };
  { const { w, s, A } = await asked(); await w.clk.pass(60000); ok(same(w.ids('sess-1'), [A, A]) && s._nobody === null, 'the call named another, the lock names the one before to the last look: it never went on, and the window is that one\'s'); }
  { const { w, s, A } = await asked(); w.pc.gone(s.program); await w.clk.pass(15000); const open = w.at('sess-1'); await w.clk.pass(45000);
    ok(open === 'checking' && w.at('sess-1') === 'unknown' && s._nobody.was === A && s._nobody.left === false && w.clk.waiting() === 0, 'no answer by the sixth look: nobody can tell; the one before is not let go, for it may still run here, and no clock goes on', s._nobody);
    w.pc.put(s.program, s.wrapper); w.pc.lock(s.program, A); const b = await w.says('sess-1', A, ''); ok(b.as === 'own', '…and the next message asks again'); }
  { const { w, s, A } = await asked(); w.one.ended('sess-1', s); ok(s._nobody.left && same(s._letGoThreads, [A]) && w.saved.some((r) => r.key === `claude:${A}`) && w.clk.waiting() === 0, 'the window ends: the one not proven left is let go first, with what it ran on'); }
  { const { w, s } = await asked(); w.active.delete('sess-1'); await w.clk.pass(60000); ok(s.claudeSessionId === null && s._letGoThreads === null, 'the window is off the list: the looks stop and write nothing'); }
  { const { w, s, A, X } = await asked(); const b = W.standingBack(s, { ...w.meta('sess-1') }); ok(b._nobody.was === A && b._nobody.named === X && b._nobody.gives === A && b._nobody.left === false, 'a restart of the hub in between: the record holds it, and the start asks by the same chain');
    const lost = W.standingBack({ ...s, claudeSessionId: null, backendSessionId: null, _nobody: null }, { begunId: A }); ok(lost._nobody && lost._nobody.why === 'record' && W.standingBack({ ...s, _nobody: null }, {})._nobody === null, 'a record that lost it fails closed: a window that once held a conversation is never «before its first»', lost);
    // what its program ran on the way (what a person left one of them out of goes along: test-window-goes-on-left-out)
    const [O, P] = [cid('o'), cid('p')], n = { was: A, named: null }, ran = () => W.leftWith(n); for (const x of [O, O, A, P, X]) W.runsNow(n, x); const many = { was: A, named: null }; for (let i = 0; i < 40; i++) W.runsNow(many, cid('m'));
    const kept = W.standingBack({ backend: 'claude', mode: 'terminal' }, { nobody: { ...n, left: true, why: 'left-out', ran: [...n.ran, 'x', 7] } })._nobody;
    ok(same(ran(), [A, O, P]) && n.named === X && same(kept.ran, [O, P]) && kept.why === 'left-out' && W.leftWith(many).length === 17, 'every one its program ran on the way is kept with it, once each and never its own, sixteen at the most; the record holds them', { ran: ran(), kept }); }
  // A RESTART'S WINDOW HAS NO MINUTE: its program may keep its first lock long after it began (a sign-in, an update on the way), and nobody types into it to ask again. It is asked on, twice a minute, as any new window is watched for its first id
  const late = async (HUBS) => { const w = world({ HUBS }), s = w.open('sess-1'), X = s.claudeSessionId; Object.assign(s, { claudeSessionId: null, backendSessionId: null, _begunId: null, _nobody: W.nobodyYet([cid('before')], w.clk.now()) }); w.pc.files.delete(w.pc.lockFile(s.program)); w.one.rings('sess-1', s);
    await w.clk.pass(200000); const open = [w.at('sess-1'), s._nobody.why, w.clk.waiting()]; w.pc.lock(s.program, X); w.pc.talk(X, { at: w.clk.now() }); await w.clk.pass(W.FIRST_MS + 1000); const own = [w.ids('sess-1'), w.at('sess-1'), w.clk.waiting()]; w.active.delete('sess-1'); await w.clk.pass(W.FIRST_MS + 1000); return { open, own: same(own, [[X, X], null, 0]), waits: w.clk.waiting() }; };
  const far = await late(), stops = await late(hubWith('(on && !W.firstWaits(n))', 'on', 'one-minute'));
  ok(same(far, { open: ['unknown', 'no-program', 1], own: true, waits: 0 }), 'a window that a Restart began and whose program is known only after minutes: nobody till then, and its own within the half minute after, with no call and no word typed', far);
  ok(stops.own === false && stops.open[2] === 0, 'RED (its looks end with the sixth): nobody asks it again, and it stays nobody', stops);
}

console.log('— ⑦ A START OF THE HUB ASKS EVERY OPEN TERMINAL ONCE');
{
  const w = world(), same1 = w.open('sess-1'), cleared = w.open('sess-2'), old = w.open('sess-3', { name: 'Pier' }), branched = w.open('sess-4', { name: 'Lighthouse' }), chat = w.open('sess-5', { more: { mode: 'chat' } }), far = w.open('sess-6', { more: { host: 'h1' } });
  const was = [cleared, old, branched].map((s) => s.claudeSessionId), X = cid('c'), O = cid('o'), B = cid('b'); w.pc.lock(cleared.program, X, { since: w.clk.now() - 5000 }); w.pc.talk(X, { at: w.clk.now() - 4990 }); w.pc.lock(old.program, O, { since: w.clk.now() - 5000 }); w.pc.talk(O, { at: 9 });
  w.pc.lock(branched.program, B, { since: w.clk.now() - 5000 }); w.pc.talk(B, { at: w.clk.now() - 5000, parent: was[2] });
  const p = w.one.askAll(); await w.clk.pass(60000); const r = await p;
  ok(same1.claudeSessionId && same1._nobody === null && cleared.claudeSessionId === X && old._nobody.why === 'older' && branched._nobody.why === 'branch' && chat._nobody === null && far._nobody === null && same(r, { all: 4, same: 1, went: 3, left: 2, none: 0 }),
    'as before: untouched · cleared before the update: its own next · an older one, and one branched before anybody listened: nobody · a chat and another machine\'s terminal are not asked', r);
  ok(w.notices.length === 1 && w.notices[0].key === 'windows-went-on' && w.notices[0].params.names === 'Pier, Lighthouse' && /“Terminate and open”/.test(w.notices[0].text) && /“Restart”/.test(w.notices[0].text), 'ONE notice for the person: it names those windows and the two ways on, never one a window', w.notices);
  const v = world(), t = v.open('sess-1'); await Promise.all([v.one.askAll(), v.clk.pass(60000)]); ok(v.notices.length === 0 && t._nobody === null, 'nothing went on: no notice');
  // one for which what a person left the one before out of is not written yet: it opens nowhere, so the notice, which names a press that opens it, does not name it
  const owed = async (HUBS) => { const z = world({ HUBS, deps: { along: () => 'vault_locked' } }), a = z.open('sess-1', { name: 'Pier' }), b = z.open('sess-2', { name: 'Quay' }), N2 = cid('n'); z.pc.lock(a.program, N2, { since: z.clk.now() }); z.pc.talk(N2, { at: z.clk.now() }); z.pc.talk(O, { at: 9 }); z.pc.lock(b.program, O, { since: z.clk.now() }); const ask = z.one.askAll(); await z.clk.pass(60000); await ask; return [a._nobody.why, W.standingShown(a, z.clk.now()).out, z.notices.map((n) => n.params.names)]; };
  const unnamed = await owed(), named = await owed(hubWith('const told = left.filter(', 'const told = left; left.filter(', 'names-them-all')); ok(same(unnamed, ['left-out', 'locked', ['Quay']]) && same(named[2], ['Pier, Quay']), 'a terminal whose next conversation opens nowhere yet is not among them: its own bar says why. RED beside it: the notice sends the person to a press that is not there', { unnamed, named });
  const unread = world({ kept: () => null }), u = unread.open('sess-1'), N = cid('n'); unread.pc.lock(u.program, N, { since: unread.clk.now() }); unread.pc.talk(N, { at: unread.clk.now() }); const q = unread.one.askAll(); await unread.clk.pass(60000); await q;
  ok(u._nobody && u._nobody.why === 'no-answer' && u.claudeSessionId === null, 'while the kept records are not read, «never held» is not known: it is never taken as the window\'s own on that');
}

console.log('— ⑧ A NEW VERSION\'S CLEAR');
{
  const opens = (w) => async (id, spoken = false) => { const s = w.open(id); await w.says(id, s.claudeSessionId, ''); const X = clears(w, id); await w.says(id, X, 'clear'); if (spoken) { await w.clk.pass(300); await w.says(id, X, ''); } await w.clk.pass(60000); return s; }, w = world(), open = opens(w);
  const a = await open('sess-1'), b = await open('sess-2');
  ok(a._nobody.why === 'no-file' && a._nobody.fresh === true && b._nobody.fresh === true && w.notices.length === 1 && w.notices[0].params.v === '9.9.1' && quiet.lines.filter((l) => l.includes('a clear was not proven')).length >= 2, 'a clear that could not be proven: ONE notice a version, a line in the journal each time', w.notices);
  ok(W.standingShown(a, w.clk.now()).fresh === true && W.standingShown(a, w.clk.now()).is === 'other', 'and the page is told that nothing but the proof is missing');
  const spoken = await open('sess-3', true), quietly = await opens(world({ HUBS: hubWith('if (k.by.id !== call.id) k.by = ', 'k.by = ', 'the-last-call') }))('sess-3', true);
  ok(spoken._nobody.fresh === true && quietly._nobody.why === 'no-file' && !quietly._nobody.fresh, 'a prompt while it is still being asked changes nothing of that: how a conversation began is said by its first call. RED beside it: the last call decides, and an unproven clear goes by without a word', [spoken._nobody, quietly._nobody]);
}

console.log('— ⑨ THE ONE GATE');
{
  const w = world(), s = w.open('sess-1'), A = s.claudeSessionId; w.open('sess-2'); await w.says('sess-1', A, ''); const X = cid('x'); w.pc.talk(X, { at: 5 }); w.pc.lock(s.program, X, { since: w.clk.now() }); await w.says('sess-1', X, 'resume');
  const ask = (p, o = {}) => { let out = 'on'; w.one.gate({ path: p, headers: {}, body: {}, ...o }, { status: (c) => ({ json: (b) => { out = [c, b.code]; } }) }, () => { }); return out; }, bearer = (t) => ({ headers: { authorization: 'Bearer ' + t } });
  ok(same(ask('/api/agent/status', bearer('vsst_sess-1')), [409, 'window_went_on']) && same(ask('/api/jobs', { body: { token: 'vsst_sess-1' } }), [409, 'window_went_on']) && same(ask('/any/path/at/all', bearer('vsst_sess-1')), [409, 'window_went_on']),
    'a terminal that is nobody has no tool of ours, whichever path is asked, by the header or by the body');
  ok(ask('/api/agent/status', bearer('vsst_sess-2')) === 'on' && ask('/api/agent/status') === 'on' && ask('/api/agent/status', bearer('vsst_other')) === 'on' && W.OPEN_PATHS.every((p) => ask(p, bearer('vsst_sess-1')) === 'on') && W.OPEN_PATHS.length === 6, 'every other window, a page and a stranger pass; six paths stay open and answer such a window by themselves');
  s._nobody = null; ok(ask('/api/agent/status', bearer('vsst_sess-1')) === 'on', 'a window again: nothing is in the way');
}

console.log('— ⑩ NOTHING IS POSTED INTO A TERMINAL THAT IS NOBODY');
{
  const w = world(), s = w.open('sess-1'), A = s.claudeSessionId, X = cid('x'); SW.install(w.one); await w.says('sess-1', A, '');
  const raw = { findPeer: (id, dir, probe, o = {}) => ({ id, but: o.but ? [...o.but] : null }), lookupPeer: (id, dir, probe, o = {}) => ({ peer: { id }, but: o.but ? [...o.but] : null }), other: 7 }, holders = new Set(), G = SW.inboxes(raw, { sessions: w.active, holds: (c) => holders.has(c) });
  ok(G.findPeer(A).but === null && G.other === 7 && SW.inboxes(null, {}) === null, 'its own conversation: the lookup as it was');
  await w.says('sess-1', X, 'resume'); ok(G.findPeer(A) === null && G.findPeer(X) === null && G.lookupPeer(A).peer === null && G.findPeer(cid('z')) !== null, 'while it is asked: neither the one before nor the one named has an inbox there, though the program answers under one of the two names');
  w.pc.talk(X, { at: 5 }); w.pc.lock(s.program, X, { since: w.clk.now() }); await w.clk.pass(60); ok(G.findPeer(X) === null && G.findPeer(A) !== null, 'it runs the older one for good: that one has no inbox there; the one that was left is asked of whoever holds it');
  holders.add(X); ok(same(G.findPeer(X).but, [s.program]), 'another window holds it: every inbox but this terminal\'s program'); SW.install(null);
  // …by the lookup itself: two programs name one conversation in the registry, and the newer one is that terminal's
  const PEER = 'src/peer-messaging.js', PM = require('../' + PEER), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-standing-reg-')), K = cid('two'), probe = { hasProc: true, starttime: (pid) => pid * 10, alive: () => true, isSocket: () => true };
  for (const [pid, startedAt] of [[4101, 5], [4102, 9]]) fs.writeFileSync(path.join(dir, `${pid}.json`), J({ pid, sessionId: K, procStart: String(pid * 10), startedAt, messagingSocketPath: `/s/${pid}` }));
  const at = (P, but) => { const o = but ? { but: new Set(but) } : {}, r = P.lookupPeer(K, dir, probe, o); return [(r.peer || {}).pid || null, r.candidates, (P.findPeer(K, dir, probe, o) || {}).pid || null]; }, all = MC.load(PEER, anchored(read(PEER), ' || (but && but.has(rec.pid))', '', 'every-record'), 'every-record');
  const seen = [at(PM), at(PM, [4102]), at(PM, [4101, 4102])], red10 = at(all, [4102]); fs.rmSync(dir, { recursive: true, force: true });
  ok(same(seen, [[4102, 2, 4102], [4101, 1, 4101], [null, 0, null]]) && same(red10, [4102, 2, 4102]), 'the registry\'s lookup passes that program\'s record over, though it is the newest that names the conversation; no other left: no inbox (RED: the words go into that terminal)', { seen, red10 });
}

console.log('— ⑪ A START OF A CONVERSATION THAT AN OPEN TERMINAL RUNS IS REFUSED BY NAME');
{
  const w = world(), s = w.open('sess-1', { name: 'Pier' }), A = s.claudeSessionId, X = cid('x'); await w.says('sess-1', A, '');
  ok(W.windowMayRun(w.active, A) === null, 'a window that holds it as its own is not this rule\'s: the release answers that it is live');
  await w.says('sess-1', X, 'resume'); const may = W.windowMayRun(w.active, A), r = W.refusedBy(may, A, 'Harbour'), x = W.refusedBy(W.windowMayRun(w.active, X), X, 'Old');
  ok(r.code === 'resume-in-terminal' && r.maybe === true && r.inId === 'sess-1' && r.i18n.params.window === 'Pier' && x.maybe === false && /“Old” runs in the terminal “Pier”/.test(x.message) && !/Pier|sess-1/.test(r.unnamed + x.unnamed), 'both are held: the one it may still run and the one it was heard to name, each in its own words; what a credential is handed names no window', [r, x]);
  ok(W.windowMayRun(w.active, A, { but: 'sess-1' }) === null && same(w.one.witnesses().map((v) => [v.pid, v.may]), [[s.program, [A, X]]]), 'and the sweep before a start knows the program: it is never signalled');
  w.pc.lock(s.program, X, { since: w.clk.now() }); w.pc.talk(X, { at: 5 }); await w.clk.pass(60); ok(W.windowMayRun(w.active, A) === null && W.windowMayRun(w.active, X) !== null, 'once it is proven left, the one before starts anywhere');
  // the programs a start's sweep passes over: one that rang never among them
  const n = world(), q = n.open('sess-1', { name: 'Pier' }), pids = () => n.one.witnesses().map((v) => v.pid), before = pids(), whole = await n.one.askPrograms(), asked = pids(); n.pc.gone(q.program); const again = n.pc.put(q.program + 50, q.wrapper); n.pc.lock(again.pid, q.claudeSessionId); await n.one.askPrograms(); const anew = pids();
  const none = async () => { n.pc.files.delete(n.pc.lockFile(again.pid)); n.pc.gone(again.pid); return n.one.askNow('sess-1', q); }, keepsNone = await none(); n.pc.fsp.readdir = async () => { throw Object.assign(new Error('no answer'), { code: 'EIO' }); };
  ok(same([before, whole, asked, anew], [[], true, [q.program], [again.pid]]) && await n.one.askPrograms() === false, 'before a start\'s sweep the program of every open terminal is looked for: one whose hooks never called, and one that was started again; where that cannot be read, that is said, and the sweep ends none (scripts/test-window-goes-on.mjs ⑨)', { before, whole, asked, anew });
  ok(keepsNone === 'none' && await n.one.askNow('sess-1', q) === 'unread' && q._nobody === null, 'a terminal whose program keeps no lock can tell nothing, and that is not «no answer now»: a restart the pool asks for waits for the second alone', keepsNone);
}

console.log('— ⑫ «RESTART» OF SUCH A WINDOW');
{
  const asked = { model: 'opus', effort: '', permissionMode: 'plan', sessionName: 'Harbour', taskId: 'g-1', taskIds: ['g-1'], cwd: CWD, reqId: 'r', cols: 120, extraArgs: '--verbose', accountId: 'acct-1' }, as = W.startAs(asked);
  const GROUPED = { taskId: 'g-1', taskIds: ['g-1'] };
  ok(same(as, { model: 'opus', permissionMode: 'plan', extraArgs: '--verbose', accountId: 'acct-1', ...GROUPED, sessionName: 'Harbour' }) && same(W.startAs({ ...asked, resume: true, resumeId: 'x' }), { model: 'opus', permissionMode: 'plan', extraArgs: '--verbose', accountId: 'acct-1', ...GROUPED }),
    'how a window was started is kept as its create asked it; one that brought a conversation back keeps no name, for that is that one\'s; the groups are the window\'s start\'s, whichever it was: a Restart has them as the next one of a clear does', as);
  const COPIED = W.startAs({ ...asked, resume: true, resumeId: 'x', fork: true });
  ok(same(COPIED, { ...as, copy: true }) && W.startAsRan(COPIED, { ...asked, fork: true }).copy === true && !('copy' in W.startOver(COPIED)), 'one that began as a copy says so for as long as it stands (whose the rights under its name are: test-window-goes-on-there ⑪), and a Restart of it begins none', COPIED);
  ok(same(W.startAsNew(as, true), { model: 'opus', permissionMode: 'plan', accountId: 'acct-1', ...GROUPED }) && W.startAsNew(as, false) === as && W.startOver(as).effort === undefined && 'effort' in W.startOver(as) && !('cwd' in W.startOver(as)), 'nor the arguments that would bring one back; and laid over a new create the absent ones are absent');
  // WHAT THE NEXT ONE IS TOLD OF THE ONE BEFORE IT: what it ran (its first conversation is left out where any of those was), and which one it comes after, for the groups that one was taken out of
  const [K, N, Q, Q2] = ['k', 'n', 'q', 'r'].map(cid), was = (o) => W.startAsNow({ backend: 'claude', mode: 'terminal', host: null, _letGoThreads: [Q], ...o }), nobody = (o) => ({ _nobody: W.nobodyKept({ since: 1, ...o }) });
  const heirs = [{ claudeSessionId: K }, nobody({ was: K }), nobody({ was: K, waits: true }), nobody({ was: K, named: N, left: true, ran: [Q, 'webui:sess-7', 'not an id at all!'] }), { ...nobody({ was: K, waits: true }), _letGoThreads: null, _birthBind: { groupId: 'g-1', groupIds: ['g-1'], follows: `claude:${Q2}` } }, { ...nobody({ was: K, older: true }), _letGoThreads: null }].map(was).map((r) => [r.ran, r.after]);
  ok(same(heirs, [[[K], `claude:${Q}`], [[K], `claude:${K}`], [[K], `claude:${Q}`], [[Q, 'webui:sess-7', N, K], `claude:${Q}`], [[K], `claude:${Q2}`], [[K], undefined]]), 'a Restart names every conversation that ran there, and the one its first comes after: the one it held, or, where nobody had spoken to that one, the one before it, whose place in the groups of the start that one was to take', heirs);
  const pinned = W.startAsNow({ backend: 'claude', mode: 'terminal', host: null, _startAs: as, _accountId: 'pool-1', _poolPin: { memberId: 'acct-2', at: 5 } }); ok(same(W.startOver(pinned).poolPin, { memberId: 'acct-2', at: 5, poolId: 'pool-1' }) && W.startOver(as).poolPin === undefined, 'the member of a pool that a person pinned that terminal to goes along with its Restart, as with a clear', pinned);
  // …WHICH ONE A START'S OWN TYPED ARGUMENTS BRING BACK: by its whole id, the last one of its folder, or any
  const typed = [['--resume', K], [`--resume=${K}`, '--model', 'opus'], ['-r', K, '--resume', N], ['--resume'], ['--resume', 'the pier'], ['--continue'], ['-pc'], ['--resume', K, '-c'], []].map((a) => W.typedBack(a)).map((r) => [r.ids, r.last, r.any]);
  ok(same(typed, [[[K], false, false], [[K], false, false], [[K, N], false, false], [[], false, true], [[], false, true], [[], true, false], [[], true, false], [[K], true, false], [[], false, true]]), 'typed arguments that bring one back: each whole id by itself, the last one of the start\'s own folder, or any (a list to pick from, a name)', typed);
  const apart = [['--resume', K, '--', '--resume', N, '-c'], ['--resume', K.toUpperCase()]].map((a) => W.typedBack(a)).map((r) => [r.ids, r.last, r.any]); ok(same(apart, [[[K], false, false], [[K], false, false]]), 'what stands behind the program\'s own separator is text, no flag, and an id is one however it is typed, in capitals too', apart);
  // ONE THAT AN EARLIER RELEASE OPENED: its record holds no such note. It is made of what its run is known to have; of what nobody knows, the narrower road (by the real create: scripts/test-saved-follows.mjs ⑤)
  const PAGE = { model: 'sonnet', permissionMode: 'bypassPermissions', effort: 'max', extraArgs: '--verbose', accountId: 'acct-9', autoResume: true, spawnOriginHint: { model: 'harness' } }, LAST = cid('l'), term = (o) => ({ backend: 'claude', mode: 'terminal', host: null, _initialGroupId: 'g-1', _initialGroupIds: ['g-1'], _letGoThreads: [LAST], ...o });
  const kn = W.startAsNow(term({ _permissionMode: 'plan', _effort: 'low', _accountId: 'acct-1', _startedByKey: false, _autoResume: false, _toolPick: { deny: ['WebFetch'] } })), un = W.startAsNow(term({ _valuesNotKnown: true })), over = (x, o = {}) => W.startOver(x, { page: PAGE, strictest: 'default', ...o }), of = (r) => [r.permissionMode, r.effort, r.model, r.accountId, r.extraArgs, r.autoResume, r.taskIds, r.tools];
  ok(kn.run === 'known' && kn.byKey === false && kn.after === `claude:${LAST}` && same(of(over(kn, { byPerson: true })), ['plan', 'low', 'sonnet', 'acct-1', '--verbose', false, ['g-1'], { deny: ['WebFetch'] }]) && over(kn).extraArgs === undefined && same(over(kn).spawnOriginHint, { model: 'harness', effort: 'conversation' }),
    'opened before there was such a note: its mode, its effort, its account, its tools, its groups and the switch for going on by itself, as its run has them; a model the hub does not hold is the page\'s, and the instance\'s arguments go along only where a person is known to have started it', { kn });
  const ofModel = [{ _spawnModel: 'opus' }, { _spawnModel: 'opus', _pickedModel: 'haiku', _modelOrigin: 'hand' }].map((o) => W.startAsNow(term({ _permissionMode: 'plan', ...o }))); ok(same(ofModel.map((x) => [over(x).model, over(x).spawnOriginHint.model]), [['opus', 'conversation'], ['haiku', 'hand']]), '…and the model it was started with, or the one picked there since, where its record has one: never the page\'s', ofModel);
  ok(un.run === 'not-known' && same(of(over(un)), ['default', null, 'sonnet', null, null, false, ['g-1'], null]) && same(of(over(W.START_NOT_KNOWN)), ['default', null, 'sonnet', null, null, false, null, null]), 'nothing is known of its run, or of the window: the strictest mode, no going on by itself, none of the instance\'s arguments; the rest is a new session\'s own', { un });
  ok(W.startAsNow({ ...term({}), host: 'h1' }) === null && W.startAsNow({ ...term({}), mode: 'chat' }) === null && W.startAsNow(term({ _startAs: { model: 'opus' }, _letGoOlder: true })).after === undefined && same(W.startAsNow(term({ _startAs: { model: 'opus' } })), { model: 'opus', after: `claude:${LAST}`, ran: [] }), 'a chat, or another machine\'s terminal, makes no such note; and one that was only brought back inside is nobody the next one comes after', null);
}

console.log('— ⑬ WHAT THE PAGE SAYS');
{
  const V = await import('../src/lib/window-standing-view.js'), A = cid('a'), X = cid('x'), row = (o) => ({ backend: 'claude', status: 'live', ...o });
  const st = (o) => ({ is: 'other', named: X, why: 'older', was: null, late: true, ...o });
  ok(V.standingWords(null) === null && V.standingWords(st({ is: 'asking', late: false })) === null && V.standingWords(st({ is: 'asking' })).presses.length === 0, 'asked for less than a second: nothing is drawn; then one line with no press');
  const o = V.standingWords(st(), { name: 'Pier' }), h = V.standingWords(st({ why: 'held' }), { name: 'Pier', at: { id: 'sess-2', name: 'Pier window' } }), f = V.standingWords(st({ fresh: true })), u = V.standingWords(st({ is: 'unknown', why: 'no-program', was: A }));
  ok(same([o.kind, h.kind, f.kind, u.kind], ['other', 'held', 'fresh', 'unknown']) && same(o.presses, ['open', 'restart']) && same(h.presses, ['go', 'restart']) && same(f.presses, ['restart']) && same(u.presses, ['restart']) && /terminated for that, and what its program is doing now ends/.test(o.text) && /program was not found/.test(u.text),
    'four kinds, each with its ways on, and the act is said before the press', [o, h, f, u]);
  const outs = ['list', 'locked', 'unread', 'full'].map((out) => V.standingWords(st({ why: 'left-out', out, ...(out === 'full' ? { full: { kind: 'Browser', name: 'Shopping' } } : {}) }), { name: 'Pier' })), SAYS = [/could not save that for this one yet/, /Unlock the vault/, /cannot read right now/, /out of “Browser · Shopping”, and the list of who is left out there is full.*Take an entry off that list/];
  ok(outs.every((x, i) => x.kind === 'left-out' && same(x.presses, ['restart']) && /“Pier”/.test(x.text) && (i === 1 ? /Unlock… at the top of the page\): VibeSpace saves it then/ : /tries again at your next message/).test(x.text) && SAYS.every((re, j) => re.test(x.text) === (i === j))), 'what a person left the one before out of could not be saved for this one: said so, each of the four reasons in its own words, and no press opens it in a window of its own, where it would be left out of nothing', outs);
  // …one that is not proven this window's own either (row B-1222): nothing comes on here once that is saved, and the bar promises nothing of the kind
  const bare = ['list', 'locked', 'unread', 'full'].map((out) => [out, V.standingWords(st({ why: 'branch', out, unproven: true, ...(out === 'full' ? { full: { kind: 'Browser', name: 'Shopping' } } : {}) }), { name: 'Pier' })]);
  ok(bare.every(([why, x]) => x.kind === 'left-out' && same(x.presses, ['restart']) && x.text === `This terminal now runs “Pier”, not the conversation it was opened for. Groups, messages and VibeSpace's tools are off here. ${W.leftOutRefusal({ id: X, name: 'Pier', why, full: { kind: 'Browser', name: 'Shopping' } }).message}` && !/Until/.test(x.text)), 'and one that is not proven to have begun there: what is off here stays off, and why it is opened nowhere yet, each reason in the words of that refusal', bare);
  const soon = V.standingWords(st({ is: 'asking', late: false, out: 'locked' }), { name: 'Pier' }), asksOn = V.standingWords(st({ is: 'asking', out: 'locked', was: A })), SOON = "if (st.out && !st.was && !at) return", red = (await import(pathToFileURL(MC.write('src/lib/window-standing-view.js', anchored(read('src/lib/window-standing-view.js'), SOON, "if (st.is === 'other' && st.out && !at) return", 'said when it is over'), 'said-late')).href)).standingWords(st({ is: 'asking', out: 'locked' }), { name: 'Pier' });
  ok(same(soon, outs[1]) && asksOn.kind === 'asking' && red.kind === 'asking', '…and at once, while the hub still asks: it knows that at its first look (RED: «Checking…» for a minute, and nobody is told to unlock)', { soon, red });
  const term = row({ webuiId: 'sess-1', webuiName: 'Harbour', backendSessionId: 'sess-1', standing: st() }), maybe = row({ webuiId: 'sess-3', webuiName: 'Quay', standing: st({ is: 'unknown', named: null, was: A }) }), rows = [term, maybe];
  ok(V.insideOf(rows, { id: X, name: 'Pier' }).terminal === 'sess-1' && V.insideOf(rows, { id: X }).maybe === false && V.insideOf(rows, { id: A }).maybe === true && V.insideOf(rows, { id: A, except: 'sess-3' }) === null && V.insideOf(rows, { id: cid('z') }) === null, 'where a conversation runs, or may, by what the rows say');
  const shut = [{ ...term, standing: st({ why: 'left-out', out: 'locked' }) }], insideShut = V.insideOf(shut, { id: X, name: 'Pier' }), rowShut = V.rowWords({ backend: 'claude', status: 'stopped', backendSessionId: X }, shut, { name: 'Pier' });
  ok(insideShut.out === true && insideShut.text === W.leftOutRefusal({ id: X, name: 'Pier', why: 'locked' }).message && rowShut.kind === 'left-out' && rowShut.press === undefined && rowShut.text === insideShut.text, 'one that opens nowhere yet: the page says what the hub would, and its row has no press', { insideShut, rowShut });
  const REFUSES = ['locked', 'unread', 'list', 'full'].map((why) => W.leftOutRefusal({ id: X, name: 'Pier', why, full: { kind: 'Browser', name: 'Shopping' } })), inFull = V.insideOf([{ ...term, standing: st({ why: 'left-out', out: 'full', full: { kind: 'Browser', name: 'Shopping' } }) }], { id: X, name: 'Pier' }); ok(new Set(REFUSES.map((r) => r.message)).size === 4 && /“Browser · Shopping”.*full\. Take an entry off that list/.test(REFUSES[3].message) && inFull.text === REFUSES[3].message && REFUSES.every((r) => !/Shopping|Browser/.test(r.unnamed)) && REFUSES.every((r) => r.code === 'resume-left-out' && /^“Pier” cannot be opened yet/.test(r.message) && !/Pier/.test(r.unnamed)) && same(W.WAITS_FOR_WINDOW, ['resume-in-terminal', 'resume-left-out']), 'the hub\'s own refusal of such a start: one code, four reasons with the way out of each, and no name in what a credential is handed', REFUSES);
  // WHICH LIST IS FULL is said by the word its window goes by and the name a person sees there; no name, that word alone; neither, that the write failed. A record from before the names held the inner id: read as neither, and written anew at the next look
  const which = (full) => W.leftOutRefusal({ id: X, name: 'Pier', why: 'full', full }), saysOf = (r) => [(/out of ([^,]+), and the list/.exec(r.message) || [])[1] || null, r.i18n.words || null], bar = V.standingWords(st({ why: 'left-out', out: 'full', full: { kind: 'Storage', name: '' } }), { name: 'Pier' }).text;
  const kept = W.outOwedBack([{ id: X, kind: 'clear', after: [A], why: 'full', row: 'bp-wide' }, { id: A, kind: 'clear', after: [], why: 'full', full: { kind: 'Browser', name: 'Shopping', id: 'bp-wide' } }]);
  ok(same([which({ kind: 'Browser', name: 'Shopping' }), which({ kind: 'Storage', name: '' }), which(null)].map(saysOf), [['“Browser · Shopping”', ['kind']], ['“Storage”', ['row']], [null, null]]) && /out of “Storage”, and the list/.test(bar) && which(null).message === W.leftOutRefusal({ id: X, name: 'Pier' }).message && same(kept.map((o) => o.full || null), [null, { kind: 'Browser', name: 'Shopping' }]) && !J(kept).includes('bp-wide'), 'which list is full: the word its window goes by, said in the reader\'s language, and the name a person sees there; no inner id is ever read or kept', { kept, bar });
  const WROTE = { permission: 'plan', effort: '', account: 'subscription' }; ok(same([{ id: X, spoken: true, saved: { ...WROTE, tools: { deny: ['WebFetch'] }, id: A, takes: A } }, { id: X, spoken: 'yes', saved: true }].map((o) => W.owedMarks(W.outOwedBack([o])[0])), [{ spoken: true, saved: WROTE }, {}]) && same(W.owedMarks(null), {}), 'what is known of one that is owed is read back from the record: somebody has spoken to it, and the mode, the effort and the account saved with it by the hub, these three alone; any other word there is none', null);
  // WHOSE SETTINGS IT TAKES, AND THOSE AS IT BEGAN (row B-69d0): kept beside each other, on what waits and on a window that is nobody; never a power or a pinned member; and what is one hub's memory alone never goes into the record
  const STOOD = { at: 7, saved: { permission: 'plan', tools: { deny: ['WebFetch'] } } }, POWER = { at: 7, saved: { ...STOOD.saved, groupManager: true, poolPin: { memberId: 'sub-m' } } }, OWES = { id: X, kind: 'clear', after: [A], why: 'locked', gives: A, stood: STOOD, saved: WROTE }, { saved: _s, ...NOTYET } = OWES;
  ok(same(W.owedMarks(W.outOwedBack([{ ...OWES, stood: POWER }])[0]), { gives: A, stood: STOOD, saved: WROTE }) && !('stood' in W.owedMarks({ ...OWES, gives: null })) && !('stood' in W.owedMarks({ ...OWES, stood: { at: 7 } })) && same(W.nobodyKept({ gives: A, stood: POWER }).stood, STOOD) && !('stood' in W.nobodyKept({ stood: STOOD })), '…read back with it, and never without whose they are', W.outOwedBack([OWES]));
  ok(same(W.outOwedKept([{ ...OWES, landing: true }, OWES]), [NOTYET, OWES]) && W.outOwedKept(null) === null, 'what the record takes of one that waits: that its settings are saved once the list is on disk, not before', W.outOwedKept([{ ...OWES, landing: true }]));
  // …HOW THE WINDOW WAS OPENED stands beside whose settings are taken; a record from before that word says it by the giver, which nothing moved then
  const opened = (raw) => W.nobodyKept({ was: A, named: X, older: true, ...raw }).resumed === true;
  ok(same([opened({ resumed: true, gives: X }), opened({ gives: A }), opened({ gives: X }), opened({}), opened({ older: false, gives: A })], [true, true, false, false, false]), 'opened with the one before it: by its own word, whoever gives by now, and in an older record by the giver', W.nobodyKept({ was: A, named: X, older: true, gives: A }));
  const stopped = (id) => ({ backend: 'claude', status: 'stopped', backendSessionId: id }), L = row({ webuiId: 'sess-4', wentOn: { was: A, hand: ['Lighthouse'] }, letGo: [cid('e'), A] });
  ok(V.rowWords(stopped(X), rows, { name: 'Pier' }).kind === 'runs' && V.rowWords(stopped(A), rows, {}).kind === 'may-run' && V.rowWords(stopped(A), [L], {}).kind === 'left' && /not in “Lighthouse”/.test(V.rowWords(stopped(A), [L], {}).text) && !/Lighthouse/.test(V.rowWords(stopped(L.letGo[0]), [L], {}).text) && V.rowWords(stopped(cid('n')), [L], {}) === null && V.rowWords({ ...stopped(X), backend: 'codex' }, rows, {}) === null,
    'the list says it at each of the three: the one it runs, the one it may run, the one it has left, with the groups the next one is not in');
  // A TERMINAL OF A PAIRED MACHINE (row B-8656) says the same to a card of its own machine; a copy of that conversation on another one, or on this computer, is run by nobody there
  const on = (host, o) => ({ ...o, host }), far = [...rows, L].map((r) => on('m1', r)), at = (host) => [X, A].map((id) => (V.rowWords(on(host, stopped(id)), far, { name: 'Pier' }) || {}).kind || null), left = (host) => (V.rowWords(on(host, stopped(L.letGo[0])), far, {}) || {}).kind || null, inside = (hostId) => (V.insideOf(far, { id: X, hostId }) || {}).terminal || null;
  const EVERY = (await import(pathToFileURL(MC.write('src/lib/window-standing-view.js', anchored(read('src/lib/window-standing-view.js'), '(hostId === undefined || onOf(w) === (hostId || null)) && ', '', 'any machine'), 'any-machine')).href)).insideOf(far, { id: X, hostId: null });
  ok(same([at('m1'), at('m2'), at(null)], [['runs', 'may-run'], [null, null], [null, null]]) && same([left('m1'), left('m2'), left(null)], ['left', null, null]) && same([inside('m1'), inside(undefined), inside(null), inside('m2')], ['sess-1', 'sess-1', null, null]) && !!EVERY && V.rowWords(on('m1', term), far, { name: 'Pier' }).kind === V.rowWords(term, rows, { name: 'Pier' }).kind,
    'a terminal of a paired machine: its own row and a card of that machine say what those of this computer would; a copy on this computer or on another machine stays free to open (RED: a page that does not look at the machine refuses it)', { m1: at('m1'), m2: at('m2'), here: at(null), left: [left('m1'), left('m2'), left(null)], every: !!EVERY });
}

console.log('— ⑭ THE CENSUSES');
{
  const hub = ['server.js', ...fs.readdirSync(path.join(REPO, 'src'), { recursive: true }).map((f) => 'src/' + f).filter((f) => f.endsWith('.js') && !f.startsWith('src/lib/'))].sort(), strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
  // EVERY PLACE THAT WRITES INTO A PROGRAM'S INPUT, or hands words to its own inbox: how many of its file, the words in the code that keep a terminal out (all of them stand there), and what it does while such a
  // window is nobody and while the conversation before is not proven left. One road alone reaches a terminal that runs Claude: a person's own keys. A new writer is red until it has its row
  const CHAT = 'a chat\'s own frame: a terminal is turned away before it', CODEX = 'a word of Codex\'s own wrapper: no terminal that runs Claude has one', OWN = 'the program of a sign-in, which VibeSpace started for that and which runs no conversation';
  const NOT = "session.mode !== 'chat'", IS = "session.mode === 'chat'";
  const INPUT = [
    ['src/ws-handler.js', 8, [`if (${IS}) { try { ws.send(JSON.stringify({ type: 'error', code: 'not-a-terminal'`, `if (!session?.pty || ${NOT}) { refuse('This action needs a live chat session.'); break; }`, `if (session?.pty && ${IS} && served) {`, `if (!session?.pty || ${NOT}) { refuse('This action needs a live chat session.', 'not-live'); break; }`, `if (session?.pty && ${IS} && capsOf(session.backend).review`, "if (session?.mode === 'chat') {"],
      'ONE of the eight is a person\'s own keys, by the page that shows the terminal: they go to its program, whichever conversation it runs; nothing of the hub\'s is among them. The others are a chat\'s own frames'],
    ['src/server/conversation-deliver.js', 4, ["if (s.mode !== 'chat' || !s.pty || s.host) continue;", 'const wc = wid ? wrapperCaps('], 'a chat\'s own wrapper alone is found; the ask for its queue goes to one whose file says it has one: a terminal writes none'],
    ['server.js', 1, ["if (!ad || s.mode !== 'chat' ||"], 'the go-on after a limit: chats alone'],
    ['src/server/user-input.js', 1, [`if (!(session.pty && ${IS})) return { ok: false, code: 'not_chat'`], CHAT], ['src/server/session-stdout.js', 3, ['const held = session._bridgeHeldInputs;', 'const askFence = () => {'], 'what the one before wrote (a chat\'s message), given again to a new line to the same program; and the fence a chat\'s wrapper answers'],
    ['src/server/input-road.js', 3, [`if (!session || ${NOT} ||`], CHAT], ['src/server/permission-answer.js', 1, ['const why = unreachable(session, road);\n  if (why) return'], CHAT], ['src/server/press-road.js', 3, [`if (!session || ${NOT} || !adapter) return;`, `if (!session || ${NOT} || !mode || !adapter) return;`, `if (!session || ${NOT}) return;`], CHAT],
    ['src/server/conversation-ops.js', 1, [`capsOf(session.backend).renameWriteback && ${IS}`], CHAT], ['src/server/harness-config-sync.js', 1, ["sess.mode !== 'chat' || !sess.pty) continue;"], CHAT], ['src/server/jobs-wiring.js', 1, ["if (!s.pty || s.mode !== 'chat' ||"], CHAT], ['src/server/permission-rules.js', 1, [`if (!session?.pty || ${NOT}) {`], CHAT],
    ['src/server/undelivered-door.js', 1, [`if (!session || !session.pty || ${NOT}) return refused('not-live');`], CHAT], ['src/server/rewind-requests.js', 1, [`if (${NOT}) return no('not-offered');`], CHAT], ['src/server/rewind-files-door.js', 1, ["if (!hear(session)) return { sent: false, answer: null, why: 'stopped' };"], 'asked where the conversation can be heard alone: a terminal\'s output is no list of messages'],
    ['src/server/goal-sync.js', 1, ["if (session.pty) { try { session.pty.write(JSON.stringify({ type: 'set-goal', goal: null, webui_origin: 'goal-sync' })"], 'a chat\'s own wrapper is told that a goal is met: the reader of a chat\'s output alone calls it'],
    ['src/server/usage-pool-engine.js', 5, [`!cliUsageRung(session.backend) || ${NOT} || session.host) return resolve(null);`, `!session._lockedModel || !session.pty || ${NOT}) return;`, `if (session._fallbackStopFired || ${NOT} || !session.pty) return;`, "type: 'codex-reset-credit',", "type: 'codex-reset-credit-go',"], `three are ${CHAT}; two are ${CODEX}`],
    ['src/harnesses/codex-quota.js', 1, ["type: 'codex-read-limits'"], CODEX], ['src/server/claude-signin.js', 2, ['const p = m.pty;'], OWN], ['src/server/oat-mint.js', 2, ['const p = m.pty;'], OWN],
  ];
  const WRITES = /\b\w*[pP]ty\w*\??\.write\(/g, count = (t, re) => (strip(t).match(re) || []).length;
  const census = (text = read, files = hub) => { const bad = []; for (const f of files) { const n = count(text(f), WRITES), r = INPUT.find((x) => x[0] === f); if (n !== (r ? r[1] : 0)) bad.push(`${f}: ${n} of ${r ? r[1] : 'no row'}`); if (r) for (const g of r[2]) if (!text(f).includes(g)) bad.push(`${f}: gone «${g.slice(0, 60)}»`); } return bad; };
  const now = census(); ok(same(now, []) && INPUT.every((r) => hub.includes(r[0]) && r[3]), `THE HUB TYPES NOTHING INTO A TERMINAL THAT RUNS CLAUDE, for the conversation it runs or for the one before: ${INPUT.reduce((n, r) => n + r[1], 0)} writers in ${INPUT.length} files, each with what keeps a terminal out`, now);
  const PLANT = "\nfunction goesOn(s) { s.pty.write('go on\\n'); }\n", at = (f, how) => census((x) => (x === f ? how(read(x)) : read(x)));
  ok(at('src/server/inbox-reopen.js', (t) => t + PLANT).length === 1 && at('server.js', (t) => t + PLANT).length === 1 && at('server.js', (t) => t.replace("if (!ad || s.mode !== 'chat' ||", 'if (!ad ||')).length === 1 && at('server.js', (t) => `${t}\n// s.pty.write(1)\n`).length === 0, 'RED: a new writer, in a file with no row or beside the ones that have it; and one whose own bar against a terminal is gone. A comment is none');
  // …and the other way in: a program's own inbox
  const D = strip(read('src/server/conversation-deliver.js')), INBOX = hub.filter((f) => f !== 'src/peer-messaging.js' && count(read(f), /\bpostToPeer\(/g) > 0), first = '.inboxes(peerMsg,';
  ok(same(INBOX, ['src/server/conversation-deliver.js']) && count(D, /\bpeerMsg\.postToPeer\(/g) === 2 && D.includes(first) && D.indexOf(first) < D.search(/peerMsg\.(?:findPeer|lookupPeer)\(/), 'words for a program\'s own inbox go by one file, whose every lookup goes through the one that hands out none for a terminal that is nobody (⑩): laid before the first of them', INBOX);
  // the token of a window's agent is read in one place
  const SPELLS = /replace\(\/\^Bearer\\s\+\/i, ''\)/g, OTHER_TOKEN = ['src/claude-oat-probe.js'], readers = hub.filter((f) => f !== RULE && count(read(f), SPELLS) > 0);
  ok(same(readers, OTHER_TOKEN) && count("x.replace(/^Bearer\\s+/i, '')", SPELLS) === 1, 'the token a window\'s agent hands is read by one function; a file that spells its own is red (one reads another kind: a program\'s own login, at its measure)', readers);
  // the hook of an agent program: what it hands on, in its two copies (the file the instance ships, the text a machine's copy is written from)
  const OF = ['data/bin/vibespace-hook.mjs', 'src/server/agent-tool-generators.js'], whose = OF.map((f) => { const t = read(f), a = t.indexOf('async function whose(input) {'); return a < 0 ? f : t.slice(a, t.indexOf('\n}', a) + 2); });
  const handsOn = async (text, input, { ppid = 30, unread = 0, platform = 'linux' } = {}) => {
    const files = { readFileSync: (f) => { const pid = Number(f.split('/')[2]); if (pid === unread) throw new Error('not there'); return `${pid} (a) b (c) S ${{ 30: 20, 20: 10, 10: 1, 1: 0 }[pid]} ${Array(17).fill(0).join(' ')} ${pid}7 0\n`; }, statSync: (f) => { const pid = Number(f.split('/')[2]); if (pid === 1) throw new Error('refused'); return { dev: 0x10302n, ino: BigInt(pid) }; } };
    const out = await new Function('process', 'files', `return ${text.replace("await import('node:fs')", 'files')}`)({ ppid, platform }, files)(input); return W.callOf(Object.fromEntries(Object.entries(out).map(([k, v]) => [k.toLowerCase(), v])));
  };
  const K = cid('k'), up = (pid) => ({ pid, start: `${pid}7`, file: pid === 1 ? '' : `00010302${pid.toString(16)}` }), full = await handsOn(whose[0], { session_id: K, source: 'clear' });
  ok(whose[0] === whose[1] && same(full, { id: K, source: 'clear', parents: [30, 20, 10, 1].map(up), whole: true }), 'both copies of the hook hand on one thing: the conversation\'s id, why a session started, the processes above it with their start and the file each runs, up to the first', full);
  const torn = await handsOn(whose[0], { session_id: K }, { unread: 10 }), other = await handsOn(whose[0], { session_id: K, source: 'Clear it' }, { platform: 'darwin' });
  ok(same(torn, { id: K, source: '', parents: [], whole: false }) && same(other, torn) && await handsOn(whose[0], { session_id: '../../etc' }) === null && await handsOn(whose[0], {}) === null, 'what cannot be read is left out, and a call that names no conversation says nothing', { torn, other });
  const calls = OF.map((f) => (read(f).match(/headers: \{ \.\.\.\(await whose\(input\)\), Authorization/g) || []).length), bare = OF.map((f) => (read(f).match(/fetch\(api \+ [^\n]*Authorization/g) || []).length);
  ok(same(calls, bare) && calls[0] >= 3 && calls[0] === calls[1], 'every call the hook makes with its window\'s token hands that on', { calls, bare });
  // THE NAME OF A WINDOW (`webui:<id>`): every place of the hub that makes one, how many of its file, and why it is right once that window has gone on with another conversation: its name stands for nothing made before. A new one is red until it has its word
  const NO_ID = 'only while the conversation there has no id of its own (a create, a fork that waits)', GIVEN = 'beside its own id, for its status, its cards and its notices: what stood there went to the one that was left at the let-go, or goes before the next call and the next act there', ASKED = 'behind goneOn, windowScope or windowNames', LISTS = 'an entry of a Task Group for a window with no id yet: moved to the id that comes, or dropped for a conversation that was there before';
  const NAMED = [['server.js', 1, NO_ID], ['src/agent-routes.js', 8, `${NO_ID}; else ${GIVEN}`], ['src/agent-routes/status.js', 6, GIVEN], ['src/automation-keys.js', 2, NO_ID], ['src/claude-lock-capture.js', 1, NO_ID], ['src/exit-proxy.js', 2, NO_ID], ['src/grant-model.js', 2, `${NO_ID}; the list of both names says to a page who of those given a thing is running, and lets nobody in`],
    ['src/outbox-chip.js', 1, 'the names the writer of a draft can have, for a mark on a page; none is written under a window\'s'], ['src/routes/browser.js', 1, NO_ID], ['src/routes/sign-in-notice.js', 1, ASKED], ['src/routes/user-todos-reply.js', 1, GIVEN], ['src/server/browser-key.js', 1, NO_ID], ['src/server/conversation-facts.js', 2, NO_ID], ['src/server/conversation-ops.js', 5, `${LISTS}; and ${NO_ID}`],
    ['src/server/hub-act-ask.js', 1, NO_ID], ['src/server/mounts-plugins-wiring.js', 2, `${ASKED}; and ${NO_ID}`], ['src/server/task-groups-wiring.js', 7, LISTS], ['src/server/team-facts.js', 1, `${LISTS}; asked beside its own id`], ['src/server/team-wiring.js', 1, `${LISTS}; whoever has no id yet leads nothing`], ['src/server/usage-pool-engine.js', 6, `${NO_ID}; one names a pool, no window`], ['src/server/window-standing.js', 3, 'the let-go itself: what stands under the name is given to the one that is left, and a person\'s narrower word there goes along; and a copy whose own conversation is known late, of a window that went on never'],
    ['src/server/vault-run-door.js', 3, `${NO_ID}, by the scope the asker and the list of windows both have from windowScope`], ['src/server/window-targets-engine.js', 2, NO_ID], ['src/task-membership.js', 1, LISTS], ['src/window-reach.js', 2, `${NO_ID}; and windowNames, none once it has gone on`],
    ['src/ws-create.js', 1, 'the window that a Restart ended: is anything left out under its name, the one that is begun is left out there too']];
  const MAKES = /`webui:\$\{|['"]webui:['"]\s*\+/g, named = (text = read) => hub.map((f) => [f, count(text(f), MAKES), (NAMED.find((x) => x[0] === f) || [])[1] || 0]).filter(([, n, r]) => n !== r).map(([f, n, r]) => `${f}: ${n} of ${r}`), wrong = named();
  const READER = '\nconst has = (id) => rows.some((r) => r.key === `webui:${id}`);\n', OTHER_WAY = "\nconst has2 = (id) => rows.has('webui:' + id);\n", plant = (f, more) => named((x) => (x === f ? read(x) + more : read(x)));
  ok(same(wrong, []) && NAMED.every((r) => hub.includes(r[0]) && r[2]), `the name of a window is made in ${NAMED.length} files, ${NAMED.reduce((n, r) => n + r[1], 0)} times, each with why it is right for one that has gone on`, wrong);
  ok(plant('src/server/inbox-reopen.js', READER).length === 1 && plant('src/exit-proxy.js', OTHER_WAY).length === 1 && plant('src/exit-proxy.js', '\n// `webui:${id}`\n').length === 0, 'RED: a new reader of it, in a file with no row or beside the ones that have one, by either spelling. A comment is none');
}

console.log('— ⑮ WHERE THE HUB HOLDS IT');
{
  // the one gate stands right behind the body's reader (a token can come in the body) and before every route of ours
  const S = read('server.js'), GATE = "app.use((req, res, next) => require('./src/server/window-standing.js').current().gate(req, res, next));", BODY = ': jsonBody(req, res, next)));';
  const placed = (t) => { const l = t.split('\n'), gate = l.findIndex((x) => x.startsWith(GATE)), body = l.findIndex((x) => x.startsWith('app.use(') && x.includes(BODY)), route = l.findIndex((x) => /^\s*(?:app\.(?:get|post|put|patch|delete)\(['"]\/api\/|setupAgentRoutes\()/.test(x)); return [body > 0 && gate === body + 1, route > gate, l.filter((x) => x.startsWith(GATE)).length]; };
  const LINE = S.split('\n').find((x) => x.startsWith(GATE)), reader = S.split('\n').find((x) => x.startsWith('app.use(') && x.includes(BODY)), swapped = S.replace(LINE, () => '').replace(reader, () => `${LINE}\n${reader}`), late = S.replace(LINE, () => `app.get('/api/x', () => { });\n${LINE}`);
  ok(same(placed(S), [true, true, 1]) && placed(swapped)[0] === false && same(placed(late).slice(0, 2), [false, false]), 'the gate is mounted once, right behind the reader of the body and before any route of ours (RED: before that reader a token in a body is not seen; behind a route that one is open)', placed(S));
  // a start of the hub: a window's standing is read from its record before it is in the list, on each of the three roads that bring a terminal back, and every one is asked once, a late one by itself
  const B = read('src/server/boot-restore.js'), order = (t) => [...t.matchAll(/Object\.assign\(session, standingBack\(session, meta\)|activeSessions\.set\(id, session\)/g)].map((m) => (m[0].startsWith('Object') ? 'read' : 'listed')).join(), LATE = B.slice(B.indexOf('function lateArms('), B.indexOf('\n  }', B.indexOf('function lateArms('))), after = B.indexOf('  finished = true;'), FIRST8 = (B.slice(after, after + 500).match(/\n  (lookFirst\(.*?\.then\(\(\) => askStanding\(\)\);)/) || [])[1], from8 = B.indexOf('let locksLooked = '), LOOKS8 = B.slice(from8, B.indexOf('\n};\n', from8) + 4), LATE8 = (LATE.match(/\n    (locksLooked\.then\(\(\) => askStanding\(id\)\);)/) || [])[1];
  // …behind the look at the restored chats' locks (row B-8c35), and all the same where that look gets no answer: the line itself, over a look that answers late and one that never does; and one that comes back late meanwhile
  const asks8 = async (look, line = FIRST8, own8 = LATE8) => { const seen = []; new Function('lookAtRestoredLocks', 'activeSessions', 'setTimeout', 'askStanding', LOOKS8 + '\n' + line + "\nconst id = 'late'; " + own8)(() => look.then(() => { seen.push('the chats'); }), new Map(), (f, ms) => { setTimeout(f, ms / 20); }, (id) => { seen.push(id || 'the terminals'); }); await new Promise((r) => setTimeout(r, 160)); return seen.join(); };
  const soon8 = await asks8(new Promise((r) => setTimeout(r, 20))), never8 = await asks8(new Promise(() => { })), red8 = await asks8(new Promise((r) => setTimeout(r, 20)), 'lookAtRestoredLocks([...activeSessions]); askStanding();'), redL = await asks8(new Promise((r) => setTimeout(r, 20)), FIRST8, 'askStanding(id);');
  ok(soon8 === 'the chats,the terminals,late' && never8 === 'the terminals,late' && red8 === 'the terminals,late,the chats' && redL === 'late,the chats,the terminals', 'which conversation each restored chat runs is read first, then the terminals are asked, and behind it one that comes back meanwhile too; a look that never answers holds them up two seconds. RED beside it: both at once, or the late one at once, and it is judged before that is known', { soon8, never8, red8, redL });
  ok(order(B) === 'read,listed,read,listed,read,listed' && order(B.replace('Object.assign(session, standingBack(session, meta)', 'Object.assign(session, ({})')) !== order(B) && LATE8 && after > 0 && FIRST8 && (B.match(/\baskStanding\(/g) || []).length === 2, 'a start of the hub reads each terminal\'s standing from its record before anybody can see it, on all three roads; then every one is asked, and one that comes back late by itself', { order: order(B), first: !!FIRST8 });
  // a start's sweep is handed the programs of the open terminals of this computer
  const C = read('src/ws-create.js'); ok(C.includes("const sweepOpts = (hostId) => ({ ...writerSweepOpts(backend, activeSessions, hostId, { ends: data.endHeld }), ...(hostId ? {} : { protectPids: STANDING.current().witnesses() }) });") && (C.match(/writerSweepOpts\(/g) || []).length === 1, 'every sweep of a start is handed the programs of the open terminals: it ends none of them');
}
report();
