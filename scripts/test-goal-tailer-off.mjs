#!/usr/bin/env node
// THE GOAL CHECK AND THE WORKFLOW TAILER ASK THE DISK OFF THE HUB'S LOOP (B-54e3, the hub that stood still with its disk; 主开发 r15710, H3).
// Both read the Claude CLI's own tree: the check at every turn's end of a conversation with a goal, twice; the tailer at every change of a
// running workflow's files. The REAL modules over made-up transcripts in scratch folders; every red a patched copy. (The tailer's race with
// the run folder, half lines, a dead session: test-workflow-usage-tailer; the refused watch: test-watch-door.)
//   ① THE TURN: one call at a time whoever asks, call by call; a refused call ends its turn; a place that does not answer is said once
//   ② WHERE THE TRANSCRIPT IS: the same answers as the lookup on the loop; the path found before is asked ahead of the walk — RED
//   ③ THE GOAL CHECK: no synchronous call; on a disk that stands the loop goes on, one look is out a conversation and one call in the hub
//     — RED; what was written after the read is taken by the look asked meanwhile — RED, also when the first read is refused — RED
//   ④ WHAT MOVED WHILE THE FILE WAS READ: a goal set, set again or resumed, another conversation, a session that ended — RED each; what a
//     press outranked is not taken by the look after it, nor another goal's record while a goal stands by a press alone — RED each
//   ⑤ THE TAILER: no synchronous call; one look out, once more for what came meanwhile — RED; the pool told after each look — RED; a long file a step at a time — RED; a line
//     longer than a step; a conversation that ended takes nothing more — RED; it is not idle while its look is out — RED
//   ⑥ A STRETCH OF THE TRANSCRIPT WRITTEN TWICE (row B-72d1): an older goal's record that stands last says nothing new, the newer one in the 64 KB
//     read or above them, a turn behind the stretch or none, met by this hub or not — RED each; a machine's clock set back is no such stretch — RED; nor in the list a window's
//     goal is taken from, nor at the door that gives an attached conversation its goal — RED each
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const ROOT = scratch('goal-tailer-off'), HOME = path.join(ROOT, 'home'), PROJECTS = path.join(HOME, '.claude', 'projects');
fs.mkdirSync(PROJECTS, { recursive: true });
process.env.HOME = HOME;   // never the machine's own
const at = (rel) => path.join(REPO, rel), text = (rel) => fs.readFileSync(at(rel), 'utf8');
const GOAL = 'src/server/goal-sync.js', TAILER = 'src/workflow-usage-tailer.js', STORE = 'src/session-store.js', TURN = 'src/disk-turn.js';
const M = mutantCopies('goal-tailer-off', REPO);
const red = (rel, from, to, tag) => M.load(rel, anchored(text(rel), from, to, tag), tag);
const { diskTurn } = require(at(TURN)), S = require(at(STORE)), G = require(at(GOAL)), W = require(at(TAILER));
const turns = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
const until = async (f) => { for (let i = 0; i < 4000 && !f(); i++) await new Promise((r) => setTimeout(r, 5)); return !!f(); };   // a wait for a fact, never judged by its length

// ── every synchronous call on the CLI's tree, counted while a scene acts
const SEEN = { on: false, sync: [] };
for (const name of Object.keys(fs).filter((k) => k.endsWith('Sync') && typeof fs[k] === 'function')) {
  const real = fs[name];
  fs[name] = Object.assign(function (p, ...a) { if (SEEN.on && typeof p === 'string' && p.startsWith(PROJECTS)) SEEN.sync.push(`${name} ${path.basename(p)}`); return real.call(this, p, ...a); }, real);
}
const counted = async (act) => { SEEN.on = true; SEEN.sync = []; try { await act(); } finally { SEEN.on = false; } return SEEN.sync; };

// ── fs.promises as a module is handed it: each call by name, how many are out at once; `hold(word)` has every call of that name wait from
// then on («» = every call) → {there: one waits, go}
const REAL = { ...fs.promises };
const disk = () => {
  const d = { calls: [], now: 0, most: 0, refuse: null, reads: [] }, gates = new Set();
  const through = async (word, fn) => {
    d.calls.push(word); d.now++; d.most = Math.max(d.most, d.now);
    try { for (const g of [...gates]) if (word.startsWith(g.word)) { g.n++; await g.open; } if (d.refuse && d.refuse(word)) throw Object.assign(new Error('EIO: the suite\'s placed refusal'), { code: 'EIO' }); return await fn(); } finally { d.now--; }
  };
  const handle = (fh, name) => ({ stat: () => through('fstat ' + name, () => fh.stat()), read: (b, o, l, p) => through('read ' + name, () => { d.reads.push(l); return fh.read(b, o, l, p); }), close: () => through('close ' + name, () => fh.close()) });
  d.fsp = {}; for (const k of ['access', 'readdir', 'stat']) d.fsp[k] = (p, ...a) => through(`${k} ${path.basename(p)}`, () => REAL[k](p, ...a));
  d.fsp.open = (p, ...a) => through('open ' + path.basename(p), async () => handle(await REAL.open(p, ...a), path.basename(p)));
  d.hold = (word = '') => { const g = { word, n: 0 }; let open; g.open = new Promise((r) => { open = r; }); gates.add(g); return { there: () => g.n > 0, go: () => { gates.delete(g); open(); } }; };
  d.did = (word) => d.calls.filter((x) => x.startsWith(word)).length;
  return d;
};

console.log('① the turn');
{
  const said = []; let clock = 0;
  const call = diskTurn('the made-up folder', { sayMs: 10000, log: (m) => said.push(m), now: () => clock });
  const order = [], gate = []; let out = 0, most = 0;
  const one = (k, wait) => call(async () => { out++; most = Math.max(most, out); order.push(k); try { if (wait) await new Promise((r) => gate.push(r)); if (k === 'bad') throw new Error('EIO'); return k; } finally { out--; } });
  const a = one('a', true), b = one('bad').then(() => 'answered', (e) => e.message), c = one('c');
  await turns(5);
  const stood = order.join();
  clock = 9999; const d = one('d'); const early = said.length;
  clock = 10000; const e = one('e'), f = one('f');
  await turns(5); const late = said.length;
  gate.shift()();
  const got = [await a, await b, await c, await d, await e, await f];
  ok(stood === 'a' && order.join() === 'a,bad,c,d,e,f' && most === 1, 'six calls asked at once: one is out, each begins when the one before has answered, in the order asked', { stood, order, most });
  ok(got.join() === 'a,EIO,c,d,e,f', 'a refused call is its asker\'s; the turn goes on', got);
  ok(early === 0 && late === 1 && said.length === 2 && /has not answered for 10 s/.test(said[0]) && /answers again/.test(said[1]), 'a place that does not answer: said at the first ask past ten seconds, once whoever asks, and once when it answers', said);
}

// ── a conversation: its folder under the CLI's tree, its transcript, a session of the hub
let nth = 0;
const uuid = (n) => `7c0e0b8e-1111-4222-8333-${String(n).padStart(12, '0')}`;
const slug = (cwd) => cwd.replace(/[^a-zA-Z0-9]/g, '-');
const goalLine = (n, att) => JSON.stringify({ type: 'attachment', uuid: uuid(900000 + n), attachment: { type: 'goal_status', ...att } }) + '\n';
const talk = (bytes) => (JSON.stringify({ type: 'assistant', message: { content: 'made up '.repeat(120) } }) + '\n').repeat(Math.ceil(bytes / 1000));
const conv = (goal, body = '') => {
  const sid = uuid(++nth), cwd = `/opt/demo/goal${nth}`, dir = path.join(PROJECTS, slug(cwd)), file = path.join(dir, sid + '.jsonl'), id = 'ui-' + nth, wrote = [];
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, body);
  return { sid, cwd, dir, file, id, wrote, add: (t) => fs.appendFileSync(file, t), s: { claudeSessionId: sid, cwd, host: '', _goal: goal, _goalStatus: goal ? 'active' : null, _lastGoalStatusUuid: null, pty: { write: (t) => wrote.push(JSON.parse(t)) } } };
};
/** a goal check over its own disk → {check, d, told, live} */
const syncOf = (mod = G, more = {}) => {
  const d = disk(), told = [], live = new Map(), call = diskTurn('the made-up folder', { log: () => { } });
  const g = mod.create({ hosts: null, broadcastToSession: (s, id, m) => told.push(m), findPath: (a, b, o) => S.findSessionJsonlPathAsync(a, b, { ...o, fsp: d.fsp }), activeSessions: live, call, fsp: d.fsp, ...more });
  return { d, told, live, check: (c) => { live.set(c.id, c.s); return g.checkClaudeGoalStatus(c.s, c.id); } };
};
/** what ws-handler's set-goal door does to the session */
const press = (c, goal) => { if (c.s._goal && c.s._goal !== goal) c.s._prevGoal = c.s._goal; c.s._goal = goal; c.s._goalStatus = goal ? 'active' : null; c.s._goalElapsed = 0; c.s._lastGoalStatusUuid = null; };
const met = (n, condition = 'A') => goalLine(n, { met: true, condition, reason: 'it holds', durationMs: 700 });
const facts = (c) => ({ goal: c.s._goal, status: c.s._goalStatus, wrote: c.wrote.length });

console.log('② where the transcript is');
{
  const own = conv('A', 'x\n'), moved = conv('A', 'x\n'), none = uuid(777);
  const say = async (id, cwd, o) => [S.findSessionJsonlPath(id, cwd), await S.findSessionJsonlPathAsync(id, cwd, o)];
  const rows = [await say(own.sid, own.cwd), await say(moved.sid, '/opt/demo/elsewhere'), await say(moved.sid, ''), await say(none, own.cwd)];
  ok(rows.every(([a, b]) => a === b) && rows[0][0] === own.file && rows[1][0] === moved.file && rows[2][0] === moved.file && rows[3][0] === null, 'its own folder, another folder, no folder given, nowhere: the two lookups answer the same', rows);
  // the hub's copies of a paired machine's transcripts, on a made-up disk (that folder is the checkout's own: nothing is written there)
  const there = path.join('data', 'remote-jsonl', 'h2', none + '.jsonl'), fsp = { access: async (p) => { if (!p.endsWith(there)) throw new Error('ENOENT'); }, readdir: async (p) => { if (p.endsWith(path.join('data', 'remote-jsonl'))) return ['h1', 'h2']; throw new Error('ENOENT'); } };
  const far = await S.findSessionJsonlPathAsync(none, '/opt/demo/there', { fsp });
  ok(typeof far === 'string' && far.endsWith(there), 'a paired machine\'s transcript is found among the hub\'s copies; a tree that does not list ends nothing', far);
  const twice = async (mod) => {
    const c = conv('A', met(1)), x = syncOf(mod); c.s.cwd = '/opt/demo/elsewhere';
    await x.check(c); const first = x.d.did('readdir'); await x.check(c);
    return { first, then: x.d.did('readdir') - first, goal: c.s._goal };
  };
  const k1 = await twice(G), k2 = await twice(red(GOAL, 'known: L.fp }', 'known: null }', 'path-not-kept'));
  ok(k1.goal === null && k1.first === 1 && k1.then === 0, 'a conversation under another folder: the folders are walked at its first check, not at the next', k1);
  ok(k2.goal === null && k2.then === 1, 'RED (the path found is not kept): walked at each', k2);
}

console.log('③ the goal check');
{
  const c = conv('A', talk(3000) + met(2)), x = syncOf();
  const sync = await counted(() => x.check(c));
  const wrote = c.wrote[0] || {};
  ok(sync.length === 0 && c.s._goal === null && c.s._goalStatus === 'complete' && c.s._prevGoal === 'A' && c.s._goalElapsed === 700 && x.told.length === 1 && x.told[0].statusMsg === 'Goal met: A\nit holds' && wrote.type === 'set-goal' && wrote.goal === null && wrote.webui_origin === 'goal-sync',
    'a goal met: said to the conversation\'s windows, the wrapper told by the hub\'s own name, no synchronous call on the CLI\'s tree', { sync, ...facts(c), told: x.told, wrote });
  const seen = await counted(async () => { fs.statSync(c.file); });
  ok(seen.length === 1, 'CONTROL: a synchronous call there is seen', seen);
  await x.check(c); ok(x.told.length === 1 && c.wrote.length === 1, 'the same record again: nothing said twice');
  c.s._goal = null; c.add(goalLine(3, { condition: 'B', sentinel: true })); await x.check(c);
  ok(c.s._goal === 'B' && x.told.length === 2 && x.told[1].statusMsg === 'Goal set: B', 'a goal set natively in the CLI: taken as the active one', facts(c));

  const long = conv('A', met(4) + talk(70000)), y = syncOf(); await y.check(long);
  const tail = conv('A', talk(200000) + met(5) + talk(20000)), z = syncOf(); await z.check(tail);
  ok(long.s._goal === 'A' && tail.s._goal === null && Math.max(...z.d.reads) === G.TAIL, 'a long transcript is read by its last 64 KB alone: a record in it is taken, one before it is not', { long: facts(long), tail: facts(tail), reads: z.d.reads });

  const stand = async (mod) => {
    const k = conv('A', talk(500)), v = syncOf(mod), all = v.d.hold();
    const p = v.check(k); await turns(50); const during = { calls: v.d.calls.length, ...facts(k) };
    const read = v.d.hold('close '); all.go(); await until(read.there);   // the first read is home, its close waits
    k.add(met(6)); const q = v.check(k); await turns(5); read.go();
    await Promise.all([p, q]);
    return { during, reads: v.d.did('read '), most: v.d.most, ...facts(k) };
  };
  const s1 = await stand(G), s2 = await stand(red(GOAL, 'if (L.out) { L.again = true; return L.out; }', 'if (L.out) return L.out;', 'not-looked-again'));
  ok(s1.during.calls === 1 && s1.during.goal === 'A' && s1.goal === null && s1.reads === 2 && s1.most === 1, 'a disk that stands under the check: fifty turns of the loop go by with one call out; the re-check asked meanwhile looks once more and takes what was written after the read', s1);
  ok(s2.goal === 'A' && s2.reads === 1, 'RED (an ask while a look is out is dropped): the goal met after the read is not seen', s2);

  const crowd = async (call) => {
    const v = syncOf(G, call ? { call } : {}), all = Array.from({ length: 12 }, (_, i) => conv('A', met(20 + i))), g = v.d.hold();
    const ps = all.map((k) => v.check(k)); await turns(20); const out = v.d.now; g.go(); await Promise.all(ps);
    return { out, met: all.filter((k) => k.s._goal === null).length };
  };
  const m1 = await crowd(null), m2 = await crowd((fn) => fn());
  ok(m1.out === 1 && m1.met === 12, 'twelve conversations end a turn on a disk that stands: one call of the hub is out; each has its answer after', m1);
  ok(m2.out === 12, 'RED (no turn): twelve are', m2);
  const hosts = { n: 0, fetchSessionJsonl: async () => { hosts.n++; } }, far = conv('A', met(40)), w = syncOf(G, { hosts }); far.s.host = 'h1';
  await w.check(far); await w.check(far);
  ok(hosts.n === 1 && far.s._goal === null, 'a paired machine\'s conversation: its transcript is asked for once in thirty seconds, as before, the copy that is here is read', { asked: hosts.n, ...facts(far) });
  const bad = conv('A', met(41)), u = syncOf(); u.d.refuse = (word) => word.startsWith('read '); await u.check(bad); const unread = facts(bad); u.d.refuse = null; await u.check(bad);
  ok(unread.goal === 'A' && unread.wrote === 0 && bad.s._goal === null, 'a transcript that could not be read decides nothing; the next check reads it', { unread, then: facts(bad) });
  const refused = async (mod) => {
    const k = conv('A', met(42)), v = syncOf(mod), g = v.d.hold('open '), p = v.check(k); await until(g.there);
    const q = v.check(k); let n = 0; v.d.refuse = (word) => word.startsWith('read ') && n++ === 0; g.go(); await Promise.all([p, q]);
    return { reads: v.d.did('read '), ...facts(k) };
  };
  const f1 = await refused(G), f2 = await refused(red(GOAL, 'try { await look(session, id, L); } catch {}', 'await look(session, id, L).catch((e) => { L.again = false; });', 'the-first-ends-all'));
  ok(f1.goal === null && f1.reads === 2, 'the first look\'s read is refused with the re-check folded into it: the re-check looks all the same, the goal is seen met', f1);
  ok(f2.goal === 'A' && f2.reads === 1, 'RED (a look that failed ends what was asked meanwhile): a goal that is met stays «active»', f2);
}

console.log('④ what moved while the file was read');
{
  const during = async (mod, move, goal = 'A') => {
    const c = conv(goal, met(50)), x = syncOf(mod), g = x.d.hold(), p = x.check(c);
    await until(g.there); move(c, x); g.go(); await p;
    return { ...facts(c), told: x.told.length, c, x };
  };
  const brief = ({ goal, status, wrote, told }) => ({ goal, status, wrote, told });
  const CURSOR = 'session._lastGoalStatusUuid !== cursor || session._goal !== goal', OUTRANKED = `  if (${CURSOR}) { if (others) L.heard.add(latest.uuid); return; }   // outranked by a press\n`,
    BEFORES = "  if (L.byPress && session._goal && others && (a.met || words(a.condition) === words(session._prevGoal))) { L.heard.add(latest.uuid); return; }   // the goal before's\n", OLD = ' || L.heard.has(latest.uuid)',
    NOCHECK = M.load(GOAL, anchored(anchored(text(GOAL), OUTRANKED, '', 'answer-of-before'), BEFORES, '', 'answer-of-before'), 'answer-of-before');
  const b1 = await during(G, (c) => press(c, 'B')), b2 = await during(NOCHECK, (c) => press(c, 'B'));
  ok(b1.goal === 'B' && b1.status === 'active' && b1.wrote === 0 && b1.told === 0, 'the person sets another goal while the file is read: «met» of the goal before clears nothing', brief(b1));
  ok(b2.goal === null && b2.wrote === 1, 'RED (the answer taken as it comes): the goal just set is cleared, in the CLI too', brief(b2));
  b1.c.add(goalLine(51, { condition: 'B', sentinel: true }) + met(52, 'B')); await b1.x.check(b1.c);
  ok(b1.c.s._goal === null && b1.x.told.length === 1 && /Goal met: B/.test(b1.x.told[0].statusMsg), 'the next check judges the new goal by its own record', facts(b1.c));
  const same = (c) => press(c, 'A'), a1 = await during(G, same), a2 = await during(red(GOAL, '  if (session._lastGoalStatusUuid == null) session._lastGoalStatusUuid = `look-${++marks}`;\n', '', 'no-mark'), same);
  ok(a1.goal === 'A' && a1.wrote === 0, 'the SAME words set again meanwhile: a new goal all the same', brief(a1));
  ok(a2.goal === null && a2.wrote === 1, 'RED (no mark left where no record was taken yet): the press is not seen', brief(a2));
  // 主开发 r16036 (round 529): THE LOOK ASKED AGAIN reads the same tail before the CLI has written the new goal's own record
  const again = async (mod, body, goal) => {
    const c = conv('A', body), x = syncOf(mod), g = x.d.hold('close '), p = x.check(c);
    await until(g.there); press(c, goal); const q = x.check(c); g.go(); await Promise.all([p, q]);   // the file was read, the person sets the goal, the two-second check folds in
    return { ...facts(c), reads: x.d.did('read '), told: x.told.length, c, x };
  };
  const TODAY = M.load(GOAL, anchored(anchored(text(GOAL), OLD, '', 'today'), BEFORES, '', 'today'), 'today');
  const r1 = await again(G, met(53), 'B'), r2 = await again(TODAY, met(53), 'B');
  ok(r1.goal === 'B' && r1.wrote === 0 && r1.told === 0 && r1.reads === 2, 'a press while the first look is out, the re-check looking again at once: «met» of the goal before clears nothing', brief(r1));
  ok(r2.goal === null && r2.wrote === 1, 'RED (what a press outranked is not remembered): the second look clears the goal just set, in the CLI too', brief(r2));
  r1.c.add(goalLine(54, { condition: 'B ', sentinel: true })); await r1.x.check(r1.c); r1.c.add(met(55, 'B ')); await r1.x.check(r1.c);
  ok(r1.c.s._goal === null && /Goal met: B/.test(r1.x.told[r1.x.told.length - 1].statusMsg), 'the new goal\'s own records are taken as they come', facts(r1.c));
  const going = goalLine(56, { condition: 'A', sentinel: true });
  const n1 = await again(G, going, null), n2 = await again(red(GOAL, OLD, '', 'outranked-not-kept'), going, null);
  ok(n1.goal === null && n1.told === 0, 'the person clears the goal while its record is read: the look after it does not bring it back', brief(n1));
  ok(n2.goal === 'A', 'RED (the outranked record not kept by its id): the goal is back on the page', brief(n2));
  // … and with no look out: the check two seconds after the turn that met A, the goal set in between
  const late = async (mod, body, goal = 'B') => { const c = conv('A', body), x = syncOf(mod); press(c, goal); await x.check(c); return { ...facts(c), told: x.told.length, c, x }; };
  const NOBEFORE = red(GOAL, BEFORES, '', 'the-goal-befores');
  const t1 = await late(G, met(57)), t2 = await late(NOBEFORE, met(57)), t3 = await late(G, going), t4 = await late(NOBEFORE, going);
  ok(t1.goal === 'B' && t1.wrote === 0 && t3.goal === 'B' && t3.told === 0, 'a goal stands by a press, its own record not written yet: neither «met» nor «active» of the goal before is about it', { met: brief(t1), active: brief(t3) });
  ok(t2.goal === null && t2.wrote === 1 && t4.goal === 'A', 'RED (taken as the newest record): the goal just set is cleared; or the one before is back', { met: brief(t2), active: brief(t4) });
  t1.c.add(goalLine(58, { condition: 'C', sentinel: true })); await t1.x.check(t1.c); const native = t1.c.s._goal; t1.c.add(met(59, 'D')); await t1.x.check(t1.c);
  ok(native === 'C' && t1.c.s._goal === null, 'a goal set in the CLI itself is taken over the pressed one, and from then on the newest record decides, whatever its words', { native, then: facts(t1.c) });
  const twice = async (mod) => { const c = conv('A', met(60)), x = syncOf(mod); await x.check(c); const first = c.s._goal; press(c, 'A'); await x.check(c); return { first, ...facts(c) }; };
  const w1 = await twice(G), w2 = await twice(red(GOAL, OLD, '', 'taken-not-kept'));
  ok(w1.first === null && w1.goal === 'A' && w1.wrote === 1, 'a goal that was met, the same words set again: the record taken before is not taken a second time', w1);
  ok(w2.goal === null && w2.wrote === 2, 'RED (the record taken not kept past the press): the goal is cleared again', w2);
  const c1 = await during(G, (c) => press(c, null)); ok(c1.goal === null && c1.status === null && c1.told === 0, 'the person clears the goal meanwhile: not told «met» for it', brief(c1));
  const STANDS = red(GOAL, '!stands(session, id) || session.claudeSessionId !== conv', 'false', 'nobody-asked');
  const gone = (c, x) => { x.live.delete(c.id); }, other = (c) => { c.s.claudeSessionId = uuid(888); }, taken = (c, x) => { x.live.set(c.id, { ...c.s }); };
  const rows = [], reds = []; for (const move of [gone, taken, other]) { rows.push(brief(await during(G, move))); reds.push(brief(await during(STANDS, move))); }
  ok(rows.every((r) => r.goal === 'A' && r.wrote === 0 && r.told === 0), 'the session ended, another one stands under its id, another conversation under it: nothing is said or written', rows);
  ok(reds.every((r) => r.wrote === 1 && r.told === 1), 'RED (not asked again): each is told of a goal that is not its own', reds);
}

console.log('⑤ the workflow tailer');
{
  const usage = (n, pad = 0) => JSON.stringify({ type: 'assistant', requestId: 'r' + n, message: { id: 'm' + n, usage: { input_tokens: n }, content: 'x'.repeat(pad) } }) + '\n';
  const run = (name, body) => { const dir = path.join(PROJECTS, 'run-' + name); fs.mkdirSync(dir, { recursive: true }); if (body !== undefined) fs.writeFileSync(path.join(dir, 'agent-a.jsonl'), body); return dir; };
  const LONG = 1 << 30;   // no timer of the tailer's own acts in a scene
  const tailerOf = (dir, more = {}, mod = W) => { const d = disk(), noted = [], drains = []; const t = mod.createWorkflowTailer({ dir, onRecord: (r) => noted.push(r.requestId), onDrain: (n) => drains.push(n), waitMs: LONG, pollMs: LONG, debounceMs: LONG, call: diskTurn('the made-up folder', { log: () => { } }), fsp: d.fsp, ...more }); return { t, d, noted, drains }; };
  const armed = (x) => until(() => x.t.armed());

  { const dir = run('sync', usage(1) + usage(2)); let x = null;
    const sync = await counted(async () => { x = tailerOf(dir); await armed(x); await x.t.drain(); });
    ok(sync.length === 0 && x.noted.join() === 'r1,r2' && x.drains.join() === '2', 'a run\'s records are noted, each once, no synchronous call on the CLI\'s tree', { sync, noted: x.noted, drains: x.drains }); x.t.stop(); }

  const meanwhile = async (name, mod) => {
    const dir = run(name, usage(1)), x = tailerOf(dir, {}, mod); await armed(x); await x.t.drain();
    const all = x.d.hold(); fs.appendFileSync(path.join(dir, 'agent-a.jsonl'), usage(2)); const from = x.d.did('readdir'), p = x.t.drain();
    await turns(50); const out = x.d.now;
    const read = x.d.hold('close '); all.go(); await until(read.there);   // the second record is read, its file's close waits
    fs.appendFileSync(path.join(dir, 'agent-a.jsonl'), usage(3)); for (let i = 0; i < 5; i++) x.t.drain(); read.go();
    await p; x.t.stop(); return { out, looks: x.d.did('readdir') - from, most: x.d.most, noted: x.noted.join() };
  };
  const n1 = await meanwhile('while'), n2 = await meanwhile('while-red', red(TAILER, 'if (st.out) st.again = true; else st.out = pass();', 'if (!st.out) st.out = pass();', 'no-look-again'));
  ok(n1.out === 1 && n1.most === 1 && n1.looks === 2 && n1.noted === 'r1,r2,r3', 'a disk that stands under a look: one call is out however often it is asked; once it answers, one more look takes what came meanwhile', n1);
  ok(n2.looks === 1 && n2.noted === 'r1,r2', 'RED (what asks meanwhile is dropped): it waits for the next change or the poll', n2);

  // 主开发 r16036 (b): a run that keeps writing on a slow disk keeps the looks going — the pool is told after each that took something
  const busy = async (name, mod) => {
    const dir = run(name, usage(1)), x = tailerOf(dir, {}, mod); await armed(x); await x.t.drain();
    const from = x.drains.length, told = []; let g = x.d.hold('readdir'), p = x.t.drain();
    for (let i = 0; i < 3; i++) {
      await until(g.there); told.push(x.drains.length - from);
      fs.appendFileSync(path.join(dir, 'agent-a.jsonl'), usage(10 + i)); if (i < 2) x.t.drain();   // asked again while this look is out
      const held = g; g = i < 2 ? x.d.hold('readdir') : null; held.go();
    }
    await p; x.t.stop(); return { told, end: x.drains.length - from, noted: x.noted.join() };
  };
  const AT_THE_END = M.load(TAILER, anchored(anchored(text(TAILER), /      if \(n\) \{ try \{ onDrain\(n\); \} catch \{ \} \}[^\n]*\n/, '', 'told-at-the-end'), '    return noted;\n  };\n  const drain', '    if (noted) { try { onDrain(noted); } catch { } }\n    return noted;\n  };\n  const drain', 'told-at-the-end'), 'told-at-the-end');
  const y1 = await busy('busy'), y2 = await busy('busy-red', AT_THE_END);
  ok(y1.told.join() === '0,1,2' && y1.end === 3 && y1.noted === 'r1,r10,r11,r12', 'three looks in one chain, each asked for during the one before: the pool is told after the first, not after the last', y1);
  ok(y2.told.join() === '0,0,0' && y2.end === 1, 'RED (told when the chain ends): nothing is said while the run keeps writing', y2);

  const body = Array.from({ length: 30 }, (_, i) => usage(100 + i, 100000)).join('');   // 3 MB
  const l1 = tailerOf(run('long', body)); await armed(l1); await l1.t.drain(); l1.t.stop();
  const l2 = tailerOf(run('long-red', body), {}, red(TAILER, 'const STEP = 1024 * 1024;', 'const STEP = 8 * 1024 * 1024;', 'one-stretch')); await armed(l2); await l2.t.drain(); l2.t.stop();
  ok(l1.noted.length === 30 && new Set(l1.noted).size === 30 && l1.d.reads.length >= 3 && Math.max(...l1.d.reads) === W.STEP, 'a file of 3 MB is taken a megabyte at a time, every record once', { records: l1.noted.length, reads: l1.d.reads });
  ok(l2.noted.length === 30 && l2.d.reads.length === 1 && l2.d.reads[0] > 2 * W.STEP, 'RED (eight megabytes a step, as it was): parsed in one stretch', l2.d.reads);
  const wide = tailerOf(run('wide', usage(1) + usage(2, 2 * W.STEP) + usage(3))); await armed(wide); await wide.t.drain(); wide.t.stop();
  ok(wide.noted.join() === 'r1,r2,r3', 'a line longer than a step is read whole, and what stands behind it', { noted: wide.noted, reads: wide.d.reads });

  const ends = async (name, mod) => {
    const x = tailerOf(run(name, usage(1)), {}, mod), g = x.d.hold('read ');
    await until(g.there); x.t.stop(); g.go(); await until(() => x.d.did('close') === 1); await turns(20);
    return { noted: x.noted, closed: x.d.did('close') };
  };
  const e1 = await ends('ends'), e2 = await ends('ends-red', red(TAILER, '        if (st.stopped) return;   // the conversation went while its file was read: the ledger\'s scan has the spend\n', '', 'noted-after-the-end'));
  ok(e1.noted.length === 0 && e1.closed === 1, 'the conversation ends while a file is read: nothing of it is noted after, its file is closed', e1);
  ok(e2.noted.length === 1, 'RED: noted for a conversation that is gone', e2);

  const idle = async (name, mod) => {
    const x = tailerOf(run(name, usage(1)), { pollMs: 5, idleMs: 40 }, mod), g = x.d.hold('readdir');
    await until(g.there); let polls = 0; const beat = setInterval(() => { polls++; }, 5); await until(() => polls >= 40 || x.t._state.stopped); clearInterval(beat);
    const during = x.t._state.stopped; g.go(); await until(() => x.t._state.stopped); return { during, after: x.t._state.stopped, noted: x.noted.length };
  };
  const i1 = await idle('idle'), i2 = await idle('idle-red', red(TAILER, '(!st.out && Date.now() - st.lastGrowth > idleMs)', '(Date.now() - st.lastGrowth > idleMs)', 'idle-while-out'));
  ok(!i1.during && i1.noted === 1 && i1.after, 'a run is not idle while its look is out: it is given up only once the disk answered and nothing grew', i1);
  ok(i2.during, 'RED: given up while the disk stood', i2);

  { const dir = run('refused', usage(1)); fs.writeFileSync(path.join(dir, 'agent-b.jsonl'), usage(2)); const x = tailerOf(dir);
    x.d.refuse = (word) => word === 'read agent-a.jsonl'; await armed(x); await x.t.drain(); const first = x.noted.join(); x.d.refuse = null; await x.t.drain(); x.t.stop();
    ok(first === 'r2' && x.noted.join() === 'r2,r1' && x.d.did('open') === x.d.did('close'), 'a file that could not be read keeps no other one back and is read at the next look; each one opened is closed', { first, noted: x.noted }); }
}
console.log('⑥ a stretch of the transcript written twice');
{
  // one second each: a goal A set and met, a goal B set; then the program goes on behind a compaction, and writes the stretch up to A's end again, times and all
  const T0 = Date.UTC(2026, 11, 23, 6), when = (k) => new Date(T0 + k * 1000).toISOString();
  const timed = (k, n, rec) => ({ uuid: uuid(700000 + n), timestamp: when(k), ...rec }), said = (k, n, pad = '') => timed(k, n, { type: 'assistant', message: { id: `msg_m${n}`, role: 'assistant', content: [{ type: 'text', text: `made up ${n}. ${pad}` }] } });
  const goalAt = (k, n, att) => timed(k, n, { type: 'attachment', attachment: { type: 'goal_status', ...att } }), lines = (rs) => rs.map((x) => JSON.stringify(x) + '\n').join('');
  const A = [said(1, 1), goalAt(2, 2, { condition: 'A', sentinel: true }), said(3, 3), goalAt(4, 4, { met: true, condition: 'A', reason: 'it holds' }), said(5, 5)], B = [goalAt(10, 6, { condition: 'B', sentinel: true }), said(11, 7)];
  const compacted = timed(20, 8, { type: 'system', subtype: 'compact_boundary', content: 'Conversation compacted' }), after = [said(21, 9), said(22, 10)];
  /** B runs, taken by its own record; then the stretch again and a turn behind it. `long` = the stretch is longer than what is read: B's record stands above it */
  const twice = async (mod, long = false) => {
    const more = long ? Array.from({ length: 90 }, (_, i) => said(1, 100 + i, 'words '.repeat(180))) : [], c = conv('B', lines([...more, ...A, ...B])), x = syncOf(mod);
    await x.check(c); const first = { goal: c.s._goal, taken: c.s._lastGoalStatusUuid === B[0].uuid, told: x.told.length };
    c.add(lines([compacted, ...more, ...A, ...after])); await x.check(c);
    const text = fs.readFileSync(c.file, 'utf8'), read = text.slice(-G.TAIL);
    return { premise: first.taken && first.goal === 'B' && read.includes(B[0].uuid) !== long && read.includes(A[3].uuid), ...facts(c), told: x.told.length - first.told };
  };
  const still = (x) => x.premise && x.goal === 'B' && x.status === 'active' && x.wrote === 0 && x.told === 0, cleared = (x) => x.premise && x.goal === null && x.wrote === 1;
  const LINE = ['{ again }).goal, latest =', '{ again }).goal && records.findLastIndex(GOAL.goal), latest ='], HEARD = "  if (latest && timeOf(latest) && timeOf(latest) < known && records.some((rec, i) => i > at && timeOf(rec) >= known)) return null;\n";
  const OLDER = /  if \(others && timeOf\(latest\) && timeOf\(latest\) < L\.at\) \{[^\n]*\n/, without = (tag, ...edits) => M.load(GOAL, edits.reduce((src, [from, to]) => anchored(src, from, to, tag), text(GOAL)), tag);
  const w1 = await twice(G), w2 = await twice(without('as-released', LINE, [HEARD, ''], [OLDER, '']));
  ok(still(w1), 'a goal runs, and the stretch in which the one before was met is written again behind it: nothing is cleared, nothing said', w1);
  ok(cleared(w2), 'RED (as released, the last goal record by its line): the goal that runs is cleared, in the CLI too', w2);
  // …and a hub started since, which has heard no record of this conversation: the person had set B while A ran
  const begun = (c) => { delete c.s._lastGoalStatusUuid; return c; };   // a session given back at a hub's start holds no cursor (a press leaves null there)
  const fresh = async (mod) => { const c = begun(conv('B', lines([...A.slice(0, 3), ...B, compacted, ...A.slice(0, 3), ...after]))), x = syncOf(mod); await x.check(c); return { ...facts(c), told: x.told.length }; };
  const n1 = await fresh(G), n2 = await fresh(red(GOAL, ...LINE, 'the-last-line'));
  ok(n1.goal === 'B' && n1.told === 0, 'the hub has started since and has heard no goal record yet: the newest one of the file is the one that is taken', n1);
  ok(n2.goal === 'A' && n2.told === 1, 'RED (the last one by its line): the goal the person had replaced is back, and said to be set', n2);
  const l1 = await twice(G, true), l2 = await twice(without('nothing-heard-before', [HEARD, ''], [OLDER, '']), true);
  ok(still(l1), 'the same where the stretch is longer than the 64 KB that are read, so the goal\'s own record stands above them', l1);
  ok(cleared(l2), 'RED (the time of the record taken before not asked): the goal that runs is cleared', l2);
  // …and that stretch is the file's end (the person's own compaction ended the turn): no record as new as the goal's own stands behind it, the boundary above what is read. A's end was heard of before
  const atEnd = async (mod, { hub = 'the same', upTo = A.length, over = false } = {}) => {
    const more = Array.from({ length: 90 }, (_, i) => said(1, 300 + i, 'words '.repeat(180))), later = hub === 'a later one', c = later ? begun(conv('B', lines([...A, ...B]))) : conv('A', lines(A)), x = syncOf(mod);
    await x.check(c); const met1 = later || (c.s._goal === null && c.wrote.length === 1); if (!later) { c.add(lines(B)); await x.check(c); } const runs = c.s._goal === 'B' && c.s._lastGoalStatusUuid === B[0].uuid;
    if (over) { c.add(lines([goalAt(12, 11, { met: true, condition: 'B' })])); await x.check(c); } const ended = !over || c.s._goal === null, told = x.told.length, wrote = c.wrote.length;
    c.add(lines([compacted, ...more, ...A.slice(0, upTo)])); await x.check(c);
    const read = fs.readFileSync(c.file, 'utf8').slice(-G.TAIL);
    return { premise: met1 && runs && ended && !read.includes(compacted.uuid) && !read.includes(B[0].uuid) && read.includes(A[1].uuid) && read.includes(A[3].uuid) === upTo > 3, ...facts(c), told: x.told.length - told, wrote: c.wrote.length - wrote };
  };
  const e1 = await atEnd(G), e2 = await atEnd(without('heard-of-before', [' || L.heard.has(latest.uuid)', ''], [OLDER, '']));
  ok(still(e1), 'the same where that stretch is the last thing in the file: a record heard of before is nothing new', e1);
  ok(cleared(e2), 'RED (its id not kept): the goal that runs is cleared, in the CLI too', e2);
  // …and one this hub never took: it began while B ran, so it knows A's end by nothing but its time; or A was set and met inside one turn, and the look saw its end alone
  const unmet = without('taken-though-older', [OLDER, '']), h1 = await atEnd(G, { hub: 'a later one' }), h2 = await atEnd(unmet, { hub: 'a later one' });
  ok(still(h1), 'the same in a hub started since, which has taken the running goal\'s record and no other: the end of the goal before is older than that one', h1);
  ok(cleared(h2), 'RED (an older record of another goal taken where it was not heard of): the goal that runs is cleared, in the CLI too', h2);
  const b1 = await atEnd(G, { upTo: 3 }), b2 = await atEnd(unmet, { upTo: 3 });
  ok(still(b1), 'the stretch ends behind the first record of the goal before, set and met inside one turn, so that record was never the newest of a look: nothing new', b1);
  ok(b2.premise && b2.goal === 'A' && b2.told === 1, 'RED (the same): the goal before is back in its place, and said to be set', b2);
  const o1 = await atEnd(G, { upTo: 3, over: true }), o2 = await atEnd(without('only-where-one-stands', ['if (others && timeOf(latest)', 'if (session._goal && others && timeOf(latest)']), { upTo: 3, over: true });
  ok(o1.premise && o1.goal === null && o1.told === 0, 'the running goal was met too, and no goal stands: the first one does not come back', o1);
  ok(o2.premise && o2.goal === 'A', 'RED (asked only while a goal stands): it does', o2);
  // the clock of a machine was set back between the goal and its end: the later line is the newer one, as ever
  const back = async (mod) => { const c = conv('B', lines([said(1, 20), goalAt(100, 21, { condition: 'B', sentinel: true })])), x = syncOf(mod); await x.check(c); c.add(lines([goalAt(50, 22, { met: true, condition: 'B' }), said(51, 23)])); await x.check(c); return facts(c); };
  const c1 = await back(G), c2 = await back(red(GOAL, 'let again = false;', 'let again = true;', 'always-by-time'));
  ok(c1.goal === null && c1.wrote === 1, 'a machine\'s clock set back between the goal and its end is no such stretch: the later line is taken', c1);
  ok(c2.goal === 'B', 'RED (by time alone): the goal stays «active» until that clock has caught up', c2);
  // a list that begins behind that stretch's first place holds it behind what was written later (src/read-once.js): the goal a window that opens takes from it
  const { listFacts, factsOf } = require(at('src/read-once.js')), MANAGER = 'src/message-manager.js', records = [said(9, 30), ...B, compacted, ...A, ...after];
  const goalOf = async (mod, recs) => { const list = listFacts(recs, new Set()), mm = new mod.MessageManager('ui-list'); await mm.convertHistoryAsync(list); return { above: (factsOf(list).above || new Set()).size, goal: mm.goalState() && mm.goalState().condition }; };
  const g1 = await goalOf(require(at(MANAGER)), records), g2 = await goalOf(red(MANAGER, "      if (above && this._goalState && !this._goalState.above) return;\n", '', 'the-last-of-the-list'), records), g3 = await goalOf(require(at(MANAGER)), [said(9, 30), compacted, ...A, ...after]);
  ok(g1.above === A.length && g1.goal === 'B' && g3.goal === 'A', 'a list that holds the stretch behind the goal that runs: its goal is that one; where the list knows no other, the stretch\'s last', { g1, g3 });
  ok(g2.goal === 'A', 'RED (the last goal record of the list): the goal of the stretch', g2);
  // …and the attach that asks that list, where neither the hub nor the program's wrapper knows a goal: src/ws-handler.js's own lines
  const DOOR = 'src/ws-handler.js', given = async (src, recs) => { const from = src.indexOf('              if (!session._goal) {\n                const wMeta'), to = src.indexOf('              // THE ATTACH SLAB is a TEXT window'), mm = new (require(at(MANAGER)).MessageManager)('ui-door'); await mm.convertHistoryAsync(listFacts(recs, new Set())); const s = { backend: 'claude', _normalizer: mm }; new Function('session', 'sm', 'require', src.slice(from, to))(s, { wrapperMeta: () => ({}) }, createRequire(at(DOOR))); return { held: from > 0 && to > from && mm.goalState().condition, goal: s._goal || null }; };
  const old = [said(9, 30), compacted, ...A.slice(0, 3), ...after], d1 = await given(text(DOOR), old), d2 = await given(text(DOOR), [said(9, 30), ...B]), d3 = await given(anchored(text(DOOR), 'if (gs?.condition && !gs.above) {', 'if (gs?.condition) {', 'above-taken'), old);   // stale-pins: kept — the red copy's own text
  ok(d1.held === 'A' && d1.goal === null && d2.goal === 'B', 'an attached conversation of which neither the hub nor the program knows a goal: a goal the list knows from above it alone is an old one; one said in the list is taken, as before', { d1, d2 });
  ok(d3.goal === 'A', 'RED (taken all the same): a goal of long ago is shown as running', d3);
}
console.log('⑦ a goal that is cleared is not met');
{
  // recorded, 2.1.358: the program's answer to `/goal clear` is a record with `met` AND `sentinel`; one that is met has a reason and no sentinel
  const cleared = (n, condition = 'A') => goalLine(n, { met: true, sentinel: true, condition }), again = (n) => goalLine(n, { met: false, sentinel: true, condition: 'A' });
  const look = async (mod, { goal = 'A', held = null, then = null } = {}) => { const c = conv(goal, cleared(50)), x = syncOf(mod, { heldNow: () => held }); await x.check(c); if (then) { c.add(then); await x.check(c); } return { ...facts(c), told: x.told.map((m) => [m.goal, m.goalStatus, m.statusMsg || null]) }; };
  const BRANCH = '  if (a.met && a.sentinel) {', AS_MET = red(GOAL, BRANCH, '  if (false) {', 'cleared-as-met'), NO_HOLD = red(GOAL, 'if (prevGoal && asideOf(session, prevGoal)) {', 'if (false) {', 'aside-unknown'), aside = { id: 'h', goal: { words: 'A', at: 1 } };
  const one = await look(G), was = await look(AS_MET);
  ok(one.goal === null && one.status === null && one.wrote === 1 && JSON.stringify(one.told) === '[[null,null,"Goal cleared"]]', 'the program cleared it by itself: it is gone, and that is what is said', one);
  ok(was.told.some(([, , m]) => /^Goal met/.test(m || '')), 'RED read by `met` alone: «Goal met»', was);
  const mine = await look(G, { goal: null }), told = await look(AS_MET, { goal: null }); ok(mine.told.length === 0 && mine.wrote === 0, 'the user cleared it: said as they pressed, and not once more', mine); ok(told.told.length === 1, 'RED it is told as met behind their press', told);
  const rests = await look(G, { held: aside }), lost = await look(NO_HOLD, { held: aside }); ok(rests.goal === 'A' && rests.status === 'paused' && rests.wrote === 0 && JSON.stringify(rests.told) === '[["A","paused",null]]', 'a hold of its team set it aside: it rests, and nobody is told that it is gone', rests); ok(lost.goal === null, 'RED the hold unread: it is gone from the page', lost);
  const back = await look(G, { held: aside, then: again(60) }); ok(back.goal === 'A' && back.status === 'active' && back.told.at(-1)[1] === 'active', '…and as the hold ends and sets it again it is active, and that is told', back);
}

report();
