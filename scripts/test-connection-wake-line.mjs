#!/usr/bin/env node
// test-connection-wake-line — B-54e3 c3a, M4 and its cure (主开发 r18187), lane hub-loop-stalls: THE GATED WAITERS OF ONE CONNECTION AND THE TURNS OF THEIR ACCOUNTS
// (src/server/connection-engine.js wakeBeside). Beside test-connection-wake, whose ⑪ these legs were in part until it stood at ten seconds. The product's engine over the
// real store in a scratch folder; the reading's answer is given in this process, and THE LADDER IS A STAND-IN that says whose turn it is, records each delivery and bills nothing
// (conversation-deliver whenItsTurn itself: test-spend-looks-turns).
//   ① another turn is out on a waiter's account: it stays on the list on disk until its own comes, and is woken once; a hub that is told to stop in that wait takes nobody off
//   ② three waiters on two accounts: the one whose account is free waits behind nobody; two of one account go one after the other, each behind the turn before it
//   ③ the bound of that wait: past it the wake goes to the ladder, which keeps its words for the lift
//   ④ a person's own press: its result is written and its card closed before anybody waits for one who began to wait after it (主开发 r18241); a card that another request opened in that wait stays
//      a press wakes many: on an account nobody has proven since a sudden end the first goes by the press, the others behind it, each at its turn (主开发 r18702)
//   ⑤ the spend ledger's own write is waited for the same way (B-574d, 主开发 r16329): its waiter still on the list on disk, also where the hub is told to stop
//   ⑥ never delivered twice (r11274 (g)): a leaving that cannot be written delivers nothing and is counted with that cause (⑧ of test-connection-wake until it stood at ten seconds; so is ⑦)
//   ⑦ a leaving whose write is held past its bound: the conversation waits again, and the file holds it (B-8ab4 F6, 主开发 r12573 / r12712)
// Run: node scripts/test-connection-wake-line.mjs
import { anchored, scratch } from './scratch.mjs';   // FIRST of the lib imports
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { ledgerHold } from './lib/ledger-hold.mjs';   // a real guard of its own (the hub's stop is said to it)
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname), CEF = 'src/server/connection-engine.js';
const CS = require('../src/server/connections-store.js'), CE = require('../src/server/connection-engine.js'), SG = require('../src/server/spend-guard.js'), WO = require('../src/write-origin.js');
const { ok, report } = checker(), ROOT = scratch('connection-wake-line'), M = mutantCopies('connection-wake-line', REPO), J = JSON.stringify;
const ENGINE0 = fs.readFileSync(path.join(REPO, CEF), 'utf8'), copyOf = (edits, tag) => M.load(CEF, edits.reduce((t, [from, to]) => anchored(t, from, to, tag), ENGINE0), tag);
const DATA = path.join(ROOT, 'data'); fs.mkdirSync(DATA, { recursive: true });
const DISK = { full: false };   // a disk that takes nothing: the landing answers false, the file keeps what it had
const quiet = { warn() { }, log() { } }, writer = { dirty: (file, o) => { if (DISK.full) return; fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, o.produce()); }, durable: () => Promise.resolve(!DISK.full) };
const store = CS.create({ dataDir: DATA, wss: { clients: new Set() }, writer, log: quiet });
const DECL = Object.freeze({
  label: 'Stand-in gate', command: 'vs-standin-gate',
  verbs: { status: ['standin-state'], signIn: ['standin-enter'], renew: ['standin-refresh'], afterSignIn: [['standin-pull']] },
  statusReading: { signedIn: { fields: ['standin_holder', 'standin_mark'] }, signedOut: { exits: [3] }, account: 'standin_holder' },
  approvalLine: { before: 'vs-standin-gate: kindly confirm the stand-in at', codeWord: 'standinkey' }, approvalHost: 'gate.example.test', env: [],
}), id = (await store.declare(JSON.parse(J(DECL)))).row.id;
const FOUND = { kind: 'path', path: path.join(ROOT, 'vs-standin-gate'), shellPath: '/usr/bin:/bin', via: 'program' };
fs.writeFileSync(FOUND.path, '', { mode: 0o755 });
const run = async () => ({ started: true, code: 0, signal: null, stdout: J({ standin_holder: 'standin-holder', standin_mark: 'standin-1' }), stderr: '', timedOut: false });
const waitOn = (cs) => { for (const c of [...store.get(id).waiters]) store.takeWaiter(id, c); for (const c of cs) store.noteWaiter(id, c); };
const onDisk = () => (((JSON.parse(fs.readFileSync(path.join(DATA, 'connections.json'), 'utf8')).connections || []).find((x) => x.id === id) || {}).waiters || []).join();
// what follows a reading or a lift is promises and synchronous writes alone, so a scene looks after some turns of the loop, not after a time; each RED CONTROL looks through the same window
const turns = async () => { for (let i = 0; i < 30; i++) await new Promise((r) => setImmediate(r)); };
const engine = (mod, L, more = {}) => mod.create({ store, userTodos: { items: [], add: () => ({ id: 'ut1' }), redrawItem: () => ({ ok: false }), idsWhere: () => [], get: () => null, setStatus: () => ({ ok: false }), whenRead: (fn) => fn() }, getDeliver: () => L, getAdmits: () => () => true, serverSetting: (k) => (k === 'connections.cliLogins' ? true : undefined), env: {}, log: quiet, graceMs: 300, ask: async () => FOUND, starter: () => ({ run: () => run() }), childProcess: { spawn: () => { throw new Error('no child is started here'); } }, ...more });
let folders = 0;
/** a reading says signed in while `cs` wait. `on`: which account each is on; `out`: the accounts a turn is out on. A delivery is a turn out on its account until `lift` says it is over.
 *  `shown`: it is a person's own sign-in instead, those are what its button counted — pressed at the door's own mint, in a chain of its own, its program a stand-in that ends well */
async function scene(mod, { cs, on = () => 'x', out = ['x'], shown = null, unproven = null, refuse = () => false, more = {} }) {   // `unproven`: the accounts nobody has proven · `refuse`: whose delivery finds another turn before it
  waitOn(cs);
  const H = ledgerHold(path.join(ROOT, `l${++folders}`)), busy = new Set(out), calls = [], asked = [], stashed = []; let waits = [];
  const L = {
    whenItsTurn: (cid, reason, ms) => { asked.push(`${cid} ${reason}`); const free = () => !busy.has(on(cid)); if (free() || ms <= 0) return Promise.resolve(free()); return new Promise((r) => { waits.push(() => r(free())); }); },
    deliverToConversation: async (cid, text, o) => { calls.push(`${cid} ${o.spendReason}`); if (refuse(cid)) { busy.add(on(cid)); return { ok: false, refused: 'spend', why: 'overage-unproven' }; } if (busy.has(on(cid))) return { ok: false, refused: 'spend', why: 'picture-next' }; busy.add(on(cid)); return { ok: true, lane: 'stand-in' }; },
    stashFor: (cid) => { stashed.push(cid); return { stored: true }; },
    ...(unproven ? { waitsInLine: (cid) => unproven.includes(on(cid)) && busy.has(on(cid)) } : {}),
  };
  const E = engine(mod, L, more);
  if (!shown) await E.read(id, 'person');
  else await new Promise((done, failed) => { setImmediate(() => { (async () => { const pressed = WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } }), r = await E.signIn(id, { pressed, shown }); if (!r.started) throw new Error(`FIXTURE: ${J(r)}`); more.child.emit('close', 0, null); })().then(done, failed); }); });
  await turns(); if (shown) await turns();
  const lift = async (a = 'x') => { busy.delete(a); const w = waits; waits = []; for (const f of w) f(); await turns(); };
  return { H, calls, asked, stashed, lift, gated: async () => { const p = E.wakeGated(id); await turns(); return p && null; }, went: () => calls.map((c) => c.split(' ')[0]).join(), stops: async () => { H.guard.endLandingWaits(); const w = waits; waits = []; for (const f of w) f(); await turns(); }, waiting: () => [...store.get(id).waiters].join(), result: () => store.get(id).lastWake };
}

console.log('① a waiter whose account another turn is out on');
{
  const ONE = { cs: ['conv-a'] }, p = await scene(CE, ONE), early = { onDisk: onDisk(), asked: p.asked[0], went: p.went() }; await p.lift();
  ok(early.onDisk === 'conv-a' && early.asked === 'conv-a connection-approved-auto' && early.went === '' && J(p.calls) === J(['conv-a connection-approved-auto']) && p.waiting() === '' && onDisk() === '', 'it stays on the list on disk until its own turn comes, then it is woken once, by the gated twin', { early, calls: p.calls });
  const q = await scene(CE, ONE); await q.stops();
  ok(q.went() === '' && q.waiting() === 'conv-a' && onDisk() === 'conv-a', 'the hub is told to stop in that wait: nobody is taken off the list — the first reading after its start wakes it', { went: q.went(), waiting: q.waiting() });
  const deaf = copyOf([['        await mayGo(by - Date.now());\n', ''], ['Date.now() >= by || await mayGo(0) ? wakeOne', 'true ? wakeOne']], 'nobody-asks-whose-turn'), x = await scene(deaf, ONE);
  ok(onDisk() === '' && x.went() === 'conv-a' && x.stashed.length === 1, 'RED (nobody asks whose turn it is): the waiter is off the list on disk at once, its wake refused', { went: x.went(), stashed: x.stashed });
  const goesOn = copyOf([["SG.hubEnds() ? stays('not_running') : Date.now()", 'Date.now()'], ["await SG.whenLedgerHasRoom(); if (SG.hubEnds()) return { done: 'stays', why: 'not_running' }; }", 'await SG.whenLedgerHasRoom(); }'], ['Date.now() >= by || await mayGo(0) ? wakeOne', 'true ? wakeOne']], 'taken-at-the-stop'), y = await scene(goesOn, ONE); await y.stops();
  ok(y.waiting() === '', 'RED (a stopping hub that goes on): the waiter is taken off the list while the hub ends', { waiting: y.waiting() });
}

console.log('② three waiters on two accounts');
{
  const THREE = { cs: ['conv-a', 'conv-b', 'conv-c'], on: (c) => (c === 'conv-c' ? 'y' : 'x') };
  const all = async (mod) => { const s = await scene(mod, THREE), o = { first: s.went(), kept: onDisk() }; await s.lift(); o.second = s.went(); o.then = onDisk(); await s.lift(); await s.lift(); o.third = s.went(); o.woken = (s.result() || {}).woken; return o; };
  const g = await all(CE);
  ok(g.first === 'conv-c' && g.kept === 'conv-a,conv-b', 'the one whose account is free is woken at once; the two others stay on the list on disk', g);
  ok(g.second === 'conv-c,conv-a' && g.then === 'conv-b' && g.third === 'conv-c,conv-a,conv-b' && g.woken === 3, 'the turn before them is over: one of the two goes, the other waits for that one\'s turn, and all three are counted as woken', g);
  const x = await all(copyOf([['await Promise.all(list.map(counted));', 'for (const was of list) await counted(was);']], 'one-by-one'));
  ok(x.first === '', 'RED (one after the other): the one whose account is free waits behind the two of the busy one', x);
  const y = await all(copyOf([['Date.now() >= by || await mayGo(0) ? wakeOne', 'true ? wakeOne']], 'both-on-one-look'));
  ok(y.second === 'conv-c,conv-a,conv-b', 'RED (the gate is not asked once more): both of one account are let go on one look', y);
}

console.log('③ the bound');
{
  const was = SG.NEXT_WAIT_MS; SG.NEXT_WAIT_MS = 0; let s; try { s = await scene(CE, { cs: ['conv-a', 'conv-b'] }); } finally { SG.NEXT_WAIT_MS = was; }
  ok(s.went() === 'conv-a,conv-b' && s.stashed.join() === 'conv-a,conv-b' && s.waiting() === '' && (s.result() || {}).nextTurn === 2, 'past the bound each goes to the ladder all the same: refused there, its words are kept for that lift, and it is counted so', { went: s.went(), result: s.result() });
}
console.log('④ the person\'s own press beside one who began to wait after it (主开发 r18241)');
{
  /** conv-a is what the button counted and its account is free; conv-b came later, another turn is out on its account → what the person sees while conv-b still waits, and after */
  const pressed = async (mod, asks = false, sc = {}, lifts = 1) => {   // `sc`: another list, `lifts`: how many turns end one after another
    const items = [], tray = { items, add: (k, it) => { const r = { ...it, id: `ut${items.length + 1}`, status: 'open' }; items.push(r); return r; }, redrawItem: (is, f) => { const it = items.find(is); if (it) Object.assign(it, f); return { ok: !!it }; }, idsWhere: (is) => items.filter(is).map((i) => i.id), get: (i) => items.find((x) => x.id === i) || null, setStatus: (i, st) => { const it = items.find((x) => x.id === i); if (it) it.status = st; return { ok: !!it }; }, whenRead: (fn) => fn() };
    const was = J(store.get(id).lastWake || null), child = Object.assign(new EventEmitter(), { stdout: null, stderr: null, kill() { } });
    const s = await scene(mod, { cs: ['conv-a', 'conv-b'], on: (c) => (c === 'conv-a' ? 'y' : 'x'), shown: ['conv-a'], ...sc, more: { child, userTodos: tray, childProcess: { spawn: () => child } } });
    const says = () => { const lw = store.get(id).lastWake || null; return `${J(lw) === was ? 'no result' : `woken ${lw.woken} later ${lw.later}`}, card ${items.map((i) => i.status).join()}`; }, o = { calls: s.calls.join(), waits: s.waiting(), now: says() };
    if (asks) tray.add('made-up', { ...items[0], action: { ...items[0].action, phase: 'needed' } });   // an agent asks for that connection while conv-b still waits
    if (sc.meanwhile) { await sc.meanwhile(s); o.meanwhile = s.waiting(); }
    const steps = [], told = []; for (let i = 0; i < lifts; i++) { await s.lift(); steps.push(s.went()); told.push(says()); } return { ...o, steps, told, stashed: s.stashed.join(), asked: s.asked.join(), then: says(), all: s.calls.join(), phases: items.map((i) => i.action.phase).join() };
  };
  const g = await pressed(CE), x = await pressed(copyOf([['res.later = later.length; keep(); told(res);', 'res.later = later.length; if (!later.length) { keep(); told(res); }'], ['keep(); told(res, true);', 'keep(); told(res);']], 'the-result-last'));
  ok(g.calls === 'conv-a connection-approved' && g.waits === 'conv-b' && g.now === 'woken 1 later 1, card done', 'its result is written and its card is closed while the later one still waits for its account', g);
  ok(g.then === 'woken 2 later 1, card done' && g.all === 'conv-a connection-approved,conv-b connection-approved-auto', 'that one is woken at its own turn, by the gated twin, and is counted then', g);
  // one press, three wait for that connection, all on one account; nobody has proven it since a sudden end of the hub
  const MANY = { cs: ['conv-a', 'conv-b', 'conv-c'], on: () => 'x', out: [], shown: ['conv-a', 'conv-b', 'conv-c'] };
  const m = await pressed(CE, false, { ...MANY, unproven: ['x'] }, 2), p = await pressed(CE, false, { ...MANY, on: (c) => c, unproven: [] }), mx = await pressed(copyOf([['if (many && d.waitsInLine(c)) behind.push(was); else tally', 'tally']], 'all-at-once'), false, { ...MANY, unproven: ['x'] });
  ok(m.calls === 'conv-a connection-approved' && m.waits === 'conv-b,conv-c' && m.now === 'woken 1 later 2, card done', 'a press that wakes three on an account nobody has proven: the first goes, its result is there, the others stay on the list on disk', m);
  ok(J(m.steps) === J(['conv-a,conv-b', 'conv-a,conv-b,conv-c']) && m.all.endsWith('conv-b connection-approved,conv-c connection-approved') && m.then === 'woken 3 later 2, card done', '…each behind the end of the one before it, still by the person\'s press: no limit on turns nobody typed counts them', m);
  // another turn is let go on that account between its turn and its delivery; and a reading meanwhile, which wakes whoever waits by the gated twin
  let once = true; const r = await pressed(CE, false, { ...MANY, unproven: ['x'], refuse: (cid) => cid === 'conv-b' && once && !(once = false), meanwhile: async (s) => { await s.gated(); } }, 3);
  ok(r.steps[0] === 'conv-a,conv-b' && r.steps.every((w, i) => w.split(',').length === i + 2) && r.steps[2].split(',').sort().join() === 'conv-a,conv-b,conv-b,conv-c' && r.stashed === '' && r.then === 'woken 3 later 2, card done' && r.meanwhile === 'conv-b,conv-c' && !/auto/.test(r.asked), '…one that finds another turn before it at its delivery is back on the list and goes behind that one; a reading in between takes nobody of that press', r);
  const rx = await pressed(copyOf([['.filter((c) => ![...inPress].some((p) => p.id === id && isNow(p.c, p.mark) === c))', '']], 'taken-by-a-reading'), false, { ...MANY, unproven: ['x'], meanwhile: async (s) => { await s.gated(); } }, 0); ok(/conv-b connection-approved-auto/.test(rx.asked), 'RED (a reading takes them): those of the press are asked for as turns nobody pressed', rx);
  // …also where one of them has got another id meanwhile; and each is counted as it ends, not with the last of them
  const renamed = async (mod) => { let on = false; const called = (c) => (on && c === 'conv-b' ? 'conv-b2' : c), was = store.calledNow; store.calledNow = called; try { return await pressed(mod, false, { ...MANY, unproven: ['x'], meanwhile: async (s) => { on = true; store.takeWaiter(id, 'conv-b'); store.noteWaiter(id, 'conv-b2'); await s.gated(); } }, 2); } finally { store.calledNow = was; } };
  const rn = await renamed(CE), rnx = await renamed(copyOf([['isNow(p.c, p.mark) === c)', 'p.c === c)']], 'by-the-id-it-had')); ok(!/auto/.test(rn.asked) && rn.all.includes('conv-b2 connection-approved') && rn.then === 'woken 3 later 2, card done', 'one of them gets another id while it waits: it is still that press\'s, by the id it has now', rn); ok(/conv-b2 connection-approved-auto/.test(rnx.asked), 'RED (by the id it had): a reading takes it as a turn nobody pressed', rnx);
  const mt = await pressed(copyOf([['if (r) { tally(res, r); each(); }', 'if (r) tally(res, r);']], 'told-at-the-end'), false, { ...MANY, unproven: ['x'] }, 2); ok(J(m.told) === J(['woken 2 later 2, card done', 'woken 3 later 2, card done']), 'each of them is counted as it ends', m.told); ok(mt.told[0] === 'woken 1 later 2, card done', 'RED (told at the end): the one that was woken is counted when the last one is', mt.told);

  ok(p.calls === 'conv-a connection-approved,conv-b connection-approved,conv-c connection-approved', '…and all of them at once where there is no such account', p.calls);
  ok(mx.calls === 'conv-a connection-approved,conv-b connection-approved,conv-c connection-approved', 'RED (the press passes the line): three turns at once on that account', mx.calls);
  const a = await pressed(CE, true), ax = await pressed(copyOf([["if (it && it.action && it.action.phase !== 'woken') return;", '']], 'closes-any'), true);
  ok(a.then === 'woken 2 later 1, card done,open' && a.phases.endsWith(',needed'), 'a request that came in that wait has a card of its own: the last word of the press before it leaves it open', a);
  ok(ax.then === 'woken 2 later 1, card done,done', 'RED (the last word closes any card): the new request is closed, and nobody saw it', ax);
  ok(x.now === 'no result, card open' && x.then === 'woken 2 later 1, card done', 'RED (the result comes last): somebody else\'s turn holds the person\'s card open, and nothing says what became of the press', x);
}
console.log('⑤ the spend ledger\'s own write (B-574d, 主开发 r16329): the gated twin waits for it before its waiter leaves the list on disk — a hub that ends in the wait loses no wake');
{
  const until = async (f, ms) => { for (const t0 = Date.now(); !f() && Date.now() - t0 < ms;) await new Promise((r) => setTimeout(r, 5)); };
  /** a reading says signed in while every booked turn is used and the ledger's write is on its way: what a hub KILLED there would find on disk; then `end`.
   *  The stand-in ladder waits for the landing as the hub's does, unless it is told that its caller did */
  const held = async (mod, end) => {
    waitOn(['conv-a']); const H = ledgerHold(path.join(ROOT, `l${++folders}`)), told = [], calls = [], stashed = [], after = () => (store.get(id).lastWake || {}).at;
    const L = { deliverToConversation: async (cid, text, o) => { told.push(o.atLanding); if (o.atLanding !== false) await SG.whenLedgerLands(5000); if (H.free() <= 0) return { ok: false, refused: 'spend', why: 'ledger-unwritten' }; calls.push(`${cid} ${o.spendReason}`); return { ok: true, lane: 'stand-in' }; }, stashFor: (cid) => { stashed.push(cid); return { stored: true }; } };
    H.useUp(); await engine(mod, L).read(id, 'person'); await turns();
    const o = { onDisk: onDisk(), asked: told.length }, was = after(); end(H); await until(() => after() !== was || told.length > o.asked, 1000); await turns();
    Object.assign(o, { calls: calls.join(), told: told.join(), stashed: stashed.length, waits: [...store.get(id).waiters].join(), after: onDisk() }); H.guard.endLandingWaits(); return o;
  };
  const a = await held(CE, (H) => H.land());
  ok(a.onDisk === 'conv-a' && a.asked === 0 && a.calls === 'conv-a connection-approved-auto' && a.told === 'false' && a.waits === '', 'held for the write: the waiter stays on the list on disk (a hub killed there wakes it after its start); the landing takes it off and wakes it once, by the gated twin', a);
  const b = await held(CE, (H) => H.guard.endLandingWaits());
  ok(b.onDisk === 'conv-a' && b.asked === 0 && b.waits === 'conv-a' && b.after === 'conv-a' && b.stashed === 0, 'the hub is told to stop in that wait: nobody is taken off the list — the first reading after its start wakes it', b);
  const c = await held(CE, (H) => H.refuse('ENOSPC'));
  ok(c.asked === 0 && c.told === 'false' && c.stashed === 1 && c.waits === '', 'the write FAILS: as at every hold — its words go to that conversation\'s next turn, at once', c);
  const HELD = 'await SG.whenLedgerHasRoom(); if (SG.hubEnds()) return', GATE = "    if (!isPress(pressed)) { const SG = require('./spend-guard.js'); await SG.whenLedgerHasRoom(); if (SG.hubEnds()) return { done: 'stays', why: 'not_running' }; }\n";
  const x = await held(copyOf([[GATE, ''], ["{ spendReason: 'connection-approved-auto', atLanding: false, owesLift: true }", "{ spendReason: 'connection-approved-auto' }"]], 'waits-with-its-waiter-taken'), (H) => H.land());
  ok(x.onDisk === '' && x.asked === 1, 'RED (the wait inside the delivery): the waiter is off the list on disk while its words are in memory alone — a hub that ends there loses the wake for good', x);
  const y = await held(copyOf([[HELD, 'await SG.whenLedgerHasRoom(); if (false) return']], 'taken-at-the-stop-of-the-write'), (H) => H.guard.endLandingWaits());
  ok(y.waits === '', 'RED (a stopping hub that goes on): it takes the waiter off the list and leaves its words to a stash whose last write may be over', y);
  // the stop has begun and a turn may still be let go: a reading that says signed in arrives in it
  const stopped = async (mod) => { waitOn(['conv-a']); const H = ledgerHold(path.join(ROOT, `l${++folders}`)), calls = []; H.guard.endLandingWaits(); await engine(mod, { deliverToConversation: async (cid) => { calls.push(cid); return { ok: true, lane: 'stand-in' }; }, stashFor: () => ({ stored: true }) }).read(id, 'person'); await turns(); return { free: H.free(), waits: [...store.get(id).waiters].join(), after: onDisk(), calls: calls.join() }; };
  const z = await stopped(CE), zx = await stopped(copyOf([[HELD, 'if (!(await SG.whenLedgerHasRoom()) && SG.hubEnds()) return'], ["SG.hubEnds() ? stays('not_running') : Date.now()", 'Date.now()']], 'the-stop-with-room'));
  ok(z.free > 0 && z.waits === 'conv-a' && z.after === 'conv-a' && z.calls === '', 'the stop has begun while turns may still be let go: nobody is taken off the list either', z);
  ok(zx.waits === '', 'RED (the stop asked only behind a wait that ended): with room left the waiter is taken off the list of a hub that is ending', zx);
}
console.log('⑥ A WAITER IS NEVER DELIVERED TWICE (r11274 (g)): its leaving is written BEFORE the delivery; not written, nothing is delivered, and it is counted with that cause');
{
  const twice = async (mod) => {
    waitOn(['conv-a']); ledgerHold(path.join(ROOT, `l${++folders}`));
    const calls = [], E = engine(mod, { deliverToConversation: async (cid, text, o) => { calls.push(`${cid} ${o.spendReason}`); return { ok: true, lane: 'stand-in' }; }, stashFor: () => ({ stored: true }) }), read = async () => { await E.read(id, 'person'); await turns(); };
    DISK.full = true; try { await read(); } finally { DISK.full = false; }
    const failed = { calls: calls.length, waits: [...store.get(id).waiters].join(), lw: store.get(id).lastWake };
    await read(); const after = calls.length;   // the disk takes again: the next reading (a Check now; the woken conversation's own read would be one)
    await read();
    return { failed, after, calls, waits: [...store.get(id).waiters].join() };
  };
  const s = await twice(CE);
  ok(s.failed.calls === 0 && s.failed.waits === 'conv-a' && !!s.failed.lw && s.failed.lw.stays === 1 && s.failed.lw.unwritten === 1 && s.after === 1 && J(s.calls) === J(['conv-a connection-approved-auto']) && s.waits === '',
    'where its leaving cannot be written nothing is delivered (it still waits, counted «still waiting 1», cause «not written 1»); once the disk takes again the next reading wakes it ONCE; a further reading delivers nothing', s);
  const x = await twice(copyOf([["    if (!left || left.ok !== true) return left && left.why === 'not_waiting' ? { done: 'gone' } : { done: 'stays', why: 'not_written' };", "    if (left && left.why === 'not_waiting') return { done: 'gone' };"]], 'delivered-unwritten'));
  ok(x.calls.length >= 2, 'RED (whatever the store answers, it delivers): the waiter whose leaving was not written is delivered again at the next reading', x);
}
console.log('⑦ a leaving whose write is HELD past its bound (B-8ab4 F6): the waiter is owed again, in memory and on the file');
// B-8ab4 F6 (主开发 r12569 / r12573): A WAITER PUT BACK AT THE BOUND IS OWED AGAIN. The real writer over the stand-in thread HOLDS the
// leaving's write in flight past durable()'s bound (300 ms): takeWaiter answers not_written and puts the conversation back in memory.
// Once every job owed has landed, the FILE holds it, and a store opened again from that file finds it waiting (a restart's read).
// RED: the train's put-back (memory and mirror only): the held job lands the document made without it, and the reopened store has
// no such waiter: the sign-in's approval would never wake it
{
  const SWm = require('../src/store-writer.js');
  const SAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(ROOT, 'f6-stand'));
  const F6 = async (Mod, tag) => {
    const d = path.join(ROOT, 'f6-' + tag), file = path.join(d, 'connections.json');
    fs.mkdirSync(d, { recursive: true });
    const W = SWm.create({ log: quiet, workerPath: SAND.path, durableMs: 300 });
    try {
      // r12624 / r12712: the store's own asks of the writer are counted while noteWaiter and takeWaiter run — its durable() waits and
      // its urgent hand-overs (the test's own W.durable() calls are not the store's and are not counted)
      const noted = { durable: 0, urgent: 0 }, calls = { durable: 0, urgent: 0 }; let into = null;
      const Wc = { ...W, durable: (f, o) => { if (into) into.durable++; return W.durable(f, o); }, dirty: (f, o) => { if (into && o && o.urgent) into.urgent++; return W.dirty(f, o); } };
      const st = Mod.create({ dataDir: d, wss: { clients: new Set() }, writer: Wc, log: quiet });
      const rid = (await st.declare(JSON.parse(J(DECL)))).row.id;
      into = noted; st.noteWaiter(rid, 'conv-f6'); into = null;
      const first = await W.durable(file, { timeoutMs: 10000 });
      SAND.clearApplied('connections.json'); SAND.holdUntil('connections.json');
      into = calls;
      const r = await st.takeWaiter(rid, 'conv-f6');   // the leaving's landing passes the 300 ms bound with its job held in flight
      into = null;
      const held = SAND.applied('connections.json').includes('hold'), mem = st.get(rid).waiters.slice();
      SAND.unhold('connections.json');
      const landed = await W.durable(file, { timeoutMs: 10000 });   // every job owed NOW has landed
      const onDisk = ((JSON.parse(fs.readFileSync(file, 'utf8')).connections || []).find((x) => x.id === rid) || {}).waiters || null;
      const again = Mod.create({ dataDir: d, wss: { clients: new Set() }, writer, log: quiet }).get(rid);
      return { first, r, held, mem, landed, onDisk, reopened: again ? again.waiters : null, noted, calls };
    } finally { SAND.unhold('connections.json'); try { W.stop(); } catch { } }
  };
  const f6 = await F6(CS, 'tree');
  ok(f6.first === true && f6.held && f6.r && f6.r.ok === false && f6.r.why === 'not_written' && f6.mem.includes('conv-f6') && f6.landed === true
    && Array.isArray(f6.onDisk) && f6.onDisk.includes('conv-f6') && Array.isArray(f6.reopened) && f6.reopened.includes('conv-f6'),
    'B-8ab4 F6 (r12573): a leaving held in flight past its bound answers not_written and the conversation waits again — and once both jobs landed the FILE holds it: a store opened again from it finds it waiting (the approval still wakes it after a restart)', f6);
  const CS_SRC = fs.readFileSync(path.join(REPO, 'src/server/connections-store.js'), 'utf8');
  const PUT = 'sync.set(now0.id, mirror(now0)); land({ wait: false }); }';
  const TRAIN = M.load('src/server/connections-store.js', anchored(CS_SRC, PUT, 'sync.set(now0.id, mirror(now0)); }', 'f6-train-putback'), 'f6-train-putback');   // stale-pins: kept — the put-back as the train has it, planted back as the red control
  const f6r = await F6(TRAIN, 'red');
  ok(CS_SRC.includes(PUT) && f6r.held && f6r.r && f6r.r.why === 'not_written' && f6r.mem.includes('conv-f6') && Array.isArray(f6r.onDisk) && !f6r.onDisk.includes('conv-f6') && Array.isArray(f6r.reopened) && !f6r.reopened.includes('conv-f6'),
    'RED CONTROL (B-8ab4 F6, the train\'s put-back — memory and mirror only): the held job lands the document made WITHOUT the conversation; a store opened again from the file has no such waiter', f6r);
  // 主开发 r12624 / r12712: a landing whose promise nothing reads is an act NOBODY waits on — handed by the writer's road for it (urgent,
  // the writer's next write), never through a durable() whose 60 s wait no one reads: the put-back, and beside it noteWaiter (one of the
  // five ruled in). RED: record 4128's form of both (`land();`, awaited by nobody) opens those waits
  ok(f6.calls.durable === 1 && f6.calls.urgent === 1 && f6.noted.durable === 0 && f6.noted.urgent === 1,
    'B-8ab4 F6 (r12624 / r12712): takeWaiter asks durable() once (the leaving, whose answer it reads) and hands the put-back as an urgent act; noteWaiter hands its change as an urgent act and asks no durable()', { calls: f6.calls, noted: f6.noted });
  const NOTE = 'while (r.waiters.length > CM.LIMITS.waiters) r.waiters.shift();\n      sync.set(r.id, mirror(r)); land({ wait: false });';
  const AWAITED = M.load('src/server/connections-store.js', anchored(anchored(CS_SRC, PUT, 'sync.set(now0.id, mirror(now0)); land(); }', 'f6-putback-awaited'), NOTE, 'while (r.waiters.length > CM.LIMITS.waiters) r.waiters.shift();\n      sync.set(r.id, mirror(r)); land();', 'f6-note-awaited'), 'f6-awaited');   // stale-pins: kept — record 4128's put-back and noteWaiter, planted back as the red control
  const f6w = await F6(AWAITED, 'awaited');
  ok(f6w.calls.durable === 2 && f6w.calls.urgent === 0 && f6w.noted.durable === 1 && f6w.noted.urgent === 0 && Array.isArray(f6w.onDisk) && f6w.onDisk.includes('conv-f6'),
    'RED CONTROL (r12624 / r12712): record 4128\'s form (land(), awaited by nobody) opens a SECOND durable() wait at the put-back and one at noteWaiter — the leg sees both (the waiter still reaches the file)', { calls: f6w.calls, noted: f6w.noted });
}
report();
