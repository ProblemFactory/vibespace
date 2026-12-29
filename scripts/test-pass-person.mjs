#!/usr/bin/env node
// test-pass-person — row B-f8f8, step 3 (主开发 r18220 (4) (7)), lane hub-loop-stalls: WHAT A PERSON DOES WHILE A POOL'S MOVE IS OUT. One of three: moved out of test-pass-known word for word on 12-28 (it read
// fourteen seconds by itself), as test-pass-changed was; the worlds are the same (scripts/lib/pass-world.mjs).
//   ⑨ a turn that a person began while the move was out is not cut by the restart that follows it; and the cost's log is told the instant of the move
//   ⑩ a person holds the conversation on the account it is just leaving, or on the one it is on its way to
//   ⑫ a press of a person waits five seconds for its files, all its waits together
//   ⑬ a decision that was left owed is settled by the next one made, and by its pool's end
// Every account, sign-in, link and reading is made up; a held disk is a promise in the leg's hand.
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, read, sleep, until, quietly, scene } from './lib/payer-world.mjs';   // the world of the who-pays suites
import { engineOf, ENGINE, engText, NEVER } from './lib/looks-world.mjs';   // …with the hub's three keepers awake
import { engineWith, disk, gate, told, talk, three, leaving, passDiskBack } from './lib/pass-world.mjs';   // …and a conversation in it, its disk in the leg's hand
import { diskAnswered } from './lib/disk-answers.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify;
const MU = mutantCopies('pass-person', REPO);

console.log('⑨ A TURN THAT A PERSON BEGAN MEANWHILE, AND THE COST\'S LOG');
{
  // a pool that cannot switch in place; it was edited while the move was out, so the restart waits for its pass; meanwhile a person's message runs
  const writes = async (E, edited = true, writesNow = true) => {
    const { w, open, to, other } = await leaving(E, false), was = console.log, during = [], after = []; let kept = 0; if (edited) quietly(() => w.am.updatePool(w.P, { priority: [w.all[to], w.all[other]] })); if (!edited) quietly(() => w.eng.noteTurnStopped(w.s)); if (writesNow) await w.begins();   // (the harness says that the turn before it has ended)
    console.log = (...a) => { const l = a.join(' '); if (l.startsWith(`[pool] restart ${w.P}/${w.sid}: `)) { if (/ a turn (?:runs|began) /.test(l)) kept++; else (w.s._isStreaming ? during : after).push(l); } was(...a); };
    open(); await w.landed(); await w.quiet3(); await sleep(20); const runs = { during: during.length, kept }; w.over(); w.eng.maybePoolAutoSwitch(w.s, { stop: true }); await w.quiet3(); await until(() => after.length > 0, E === ENGINE ? 400 : 12); console.log = was; return { ...runs, after: after.length };
  };
  const g = await writes(ENGINE), x = await writes(engineWith('const inTurn = late ? list.filter(', 'const inTurn = false ? list.filter(', 'nobody asks whether a turn runs'));
  ok(J(g) === J({ during: 0, kept: 1, after: 1 }), 'a person\'s message runs when the restart that waited for the pool\'s own pass comes: that turn is not cut, the restart is asked when it is over', g);
  ok(x.during > 0, 'RED CONTROL (it is asked all the same): the answer the person waits for is cut', x);
  const GIVES = 'if (turns && inTurnOf(s) && turnMark(s) !== turns.get(t.serverId)) {', CUT = engineWith(GIVES, 'if (false) {', 'the landing asks nobody');
  const d = await writes(ENGINE, false), dx = await writes(CUT, false), r = await writes(ENGINE, false, false);
  ok(J(d) === J({ during: 0, kept: 1, after: 1 }), 'the pool was not touched, the move alone took long: at its landing a turn runs that began after it was decided. It is not cut either', d);
  ok(dx.during > 0, 'RED CONTROL (the landing asks nobody): the answer the person waits for is cut', dx);
  ok(r.kept === 0 && r.after + r.during > 0, 'nobody wrote: the restart is asked at the landing, as ever', r);
  // the restart that a refused sign-in asks for, at its own landing: `turn`: 'its own' = the turn in which it was refused still runs, 'another' = the person wrote again meanwhile
  const refused = async (E, turn) => {
    const w = await three({ E, hot: false }); quietly(() => w.am.setPoolTarget(w.P, w.id.B)); await sleep(3); const was = console.log; let asked = 0, kept = 0; const open = w.hold(); await w.begins();
    quietly(() => w.eng.notePoolAuthFailure(w.s, w.sid, { status: 403, message: 'API Error: 403 permission_error' })); await w.asked(); if (turn === 'another') { w.over(); quietly(() => w.eng.noteTurnStopped(w.s)); await w.begins(); }
    console.log = (...a) => { const l = a.join(' '); if (l.startsWith(`[pool] restart ${w.P}/${w.sid}: `)) { if (/ a turn began /.test(l)) kept++; else if (w.s._isStreaming) asked++; } was(...a); };
    open(); await w.landed(); await until(() => !w.am.linkMoving(w.P)); await sleep(10); console.log = was; return { asked, kept };
  };
  const a = await refused(ENGINE, 'another'), ax = await refused(CUT, 'another'), o = await refused(ENGINE, 'its own');
  ok(J(a) === J({ asked: 0, kept: 1 }) && ax.asked > 0, 'a refused sign-in moves its conversation: a turn begun while that was out is not cut; RED CONTROL (the landing asks nobody): it is', { a, ax });
  ok(o.asked > 0 && o.kept === 0, 'the turn in which the sign-in was refused is restarted as ever', o);
  // THE CENSUS: whoever asks for a restart at a landing says which turn each was in as it was decided, and one that is asked again where its wait lifts, which it was in as that began (主开发 r18879); the others ask in their own step
  const asks = engText.split('\n').filter((l) => /(?:^|[^\w.])sendColdRestart\(poolId, /.test(l) && !/^\s*(?:\/\/|\*)|^function /.test(l)), LANDS = asks.filter((l) => /\bturns\b/.test(l)).length;
  ok(LANDS === 6 && asks.length === 9, 'five of the engine\'s nine asks for a restart stand at a landing, a sixth where a wait lifts, and each hands on the turns it had seen', { LANDS, all: asks.length });
  // …and they are taken at the decision: once in each function that moves and restarts, before its first move, and in nothing that is handed on as a landing
  const TAKES = ['placeUnplaced', 'holdRemoved', 'memberRemoved', 'notePoolAuthFailure', 'noteSignInRefused'], early = (src, fn) => { const i = src.indexOf(`\nfunction ${fn}(`), b = src.slice(i, src.indexOf('\n}\n', i)), at = b.indexOf('turns = turnsNow('), mv = b.search(/(?<!function )\bmoveLink\(/), line = b.slice(b.lastIndexOf('\n', at) + 1, at); return i > 0 && at > 0 && mv > at && b.split('turnsNow(').length === 2 && !/=>|landed/.test(line); };
  const late = (fn) => { const i = engText.indexOf(`\nfunction ${fn}(`), x = /(?:, |const )turns = (turnsNow\([^)]*\))/g; x.lastIndex = i; const t = x.exec(engText), left = engText.slice(0, t.index) + (t[0].startsWith('const') ? 'void 0' : '') + engText.slice(t.index + t[0].length), m = left.indexOf('moveLink(', i), n = left.indexOf('\n', m) + 1; return left.slice(0, n) + `const turns = ${t[1]};\n` + left.slice(n); };
  ok(TAKES.every((fn) => early(engText, fn)), 'the turns are taken before the move, never in what runs at its landing', TAKES.filter((fn) => !early(engText, fn)));
  ok(TAKES.every((fn) => !early(late(fn), fn)), 'RED CONTROL (taken behind the move, one function after another): each is seen', TAKES.filter((fn) => early(late(fn), fn)));
}
{
  // who paid: the log of the conversations' accounts says the instant of the rename, as the slot record does
  const log = async (E) => { const at = []; const { w, open } = await leaving(E, true, { recordUsageAttribution: (m, o) => { at.push(o && o.at); } }); await sleep(3); open(); await w.landed(); const row = w.am.slotTransitions.all().filter((r) => r.sessionId === w.sid && r.why !== 'spawn').pop(); return { said: at.length, same: at.length > 0 && at.every((t) => t === row.at) }; };
  const g = await log(ENGINE), x = await log(engineWith('accountId: poolId }, { at }); } catch { }\n        const toName', 'accountId: poolId }); } catch { }\n        const toName', 'the instant is not handed on'));
  ok(g.same, 'the cost\'s own log is told the instant of the rename, the one the record says', g); ok(x.said > 0 && !x.same, 'RED CONTROL (it is not handed on): the log says when the hub heard of it', x);
  const wrote = [], sid = 'sess-made-up', UA = require(path.join(REPO, 'src/server/usage-attribution.js')).create({ activeSessions: new Map(), accounts: { get: () => null, held: () => null }, usageHistory: { recordAttribution: (r) => { wrote.push(r.ts); } } }), from = Date.now();
  UA.recordUsageAttribution({ claudeSessionId: sid, accountId: 'sub-one' }, { at: 1234 }); UA.recordUsageAttribution({ claudeSessionId: sid, accountId: 'sub-two' });
  ok(wrote[0] === 1234 && wrote[1] >= from, '…and writes that one down; told none, its own', wrote);
  // the hub wrote a line of its own between the rename and the landing: by its time the older one would stand for good
  const UA_REL = 'src/server/usage-attribution.js', later = (Mod) => { const rows = [], U = Mod.create({ activeSessions: new Map(), accounts: { get: () => null, held: () => null }, usageHistory: { recordAttribution: (r) => { rows.push(r); } } }), renamed = Date.now() - 5000; U.recordUsageAttribution({ claudeSessionId: sid + '-2', accountId: 'sub-old' }); U.recordUsageAttribution({ claudeSessionId: sid + '-2', accountId: 'sub-new' }, { at: renamed }); return [...rows].sort((a, b) => a.ts - b.ts).pop().acct; };
  const last = later(require(path.join(REPO, UA_REL))), old = later(MU.load(UA_REL, anchored(read(UA_REL), 'Math.max(at, was ? was.ts + 1 : 0)', 'at', 'the rename alone'), 'the-rename-alone'));
  ok(last === 'sub-new', 'a line was written between the rename and its landing: the landing\'s stands behind it, so the conversation\'s account is the one it moved to', last); ok(old === 'sub-old', 'RED CONTROL (dated by the rename alone): by time the older account stays in force, for good', old);
}

console.log('⑩ A PERSON HOLDS THE CONVERSATION WHILE ITS LINK MOVES');
{
  const holds = async (E, m) => { const w = await talk({ E }), open = w.hold(); quietly(() => w.am.updatePool(w.P, { hot: true })); w.am.moveLink(w.P, w.sid, w.id.A, { why: 'per-session-switch' }); await w.asked(); const r = quietly(() => w.eng.setConversationPin(w.sid, w.id[m])), then = { placed: r.placed, pending: !!r.pending }; open(); await quietly(() => w.eng.whenMoved(r)); await w.landed(); return { then, placed: r.placed, on: w.on(), rows: w.rows() }; };
  const g = await holds(ENGINE, 'B'), a = await holds(ENGINE, 'A');
  ok(J(g) === J({ then: { placed: false, pending: true }, placed: true, on: 'B', rows: ['B>A per-session-switch', 'A>B pin'] }), 'on the account it is just leaving: never «already there», the link comes back behind the move, and «placed» is said then', g);
  ok(J(a) === J({ then: { placed: false, pending: true }, placed: true, on: 'A', rows: ['B>A per-session-switch'] }), 'on the one it is on its way to: «placed» is said where that lands, and it is one move', a);
  const x = await holds(engineOf(anchored(anchored(engText, 'current = goesTo(poolId, sid) || servedMemberOf(s && s._webuiId', 'current = servedMemberOf(s && s._webuiId', 'where it goes'), '(payerUnknownNow(s) || moves)) d.to', 'payerUnknownNow(s)) d.to', 'what moves'), 'held-by-the-link'), 'B');
  ok(x.then.placed && x.on === 'A', 'RED CONTROL (judged by what the link still says): «placed» at once, and the older move takes the conversation away', x);
}

console.log('⑫ ONE PRESS, FIVE SECONDS');
{
  const FIFTY = ['const PRESS_WAITS_MS = 5e3;', 'const PRESS_WAITS_MS = 50;', 'fifty milliseconds'];
  /** what `fn` answers, and how long each of its waits was allowed to be */
  const timed = async (fn) => {
    const waits = [], real = global.setTimeout; global.setTimeout = Object.assign(function (f, ms, ...a) { if (/ withinMs /.test(new Error().stack)) waits.push(ms); return real.call(this, f, ms, ...a); }, real);
    let value; try { value = await quietly(fn); } finally { global.setTimeout = real; } return { value, waits: waits.map((ms) => (ms === 50 ? 'whole' : ms < 5 ? 'none left' : ms)) };
  };
  const presses = async (E) => {
    const w = await talk({ E }), open = w.hold(); w.am.moveLink(w.P, w.sid, w.id.A, { why: 'per-session-switch' }); await w.asked();
    const { value, waits } = await timed(() => w.eng.beforeAutoResumeFire(w.sid, w.s, { personAsked: true })); open(); await w.landed(); return { goes: value, waits };
  };
  const g = await presses(engineWith(...FIFTY)), x = await presses(engineOf(anchored(anchored(engText, ...FIFTY), 'finally { left = Math.max(0, left - (performance.now() - at)); }', 'finally { }', 'nothing is taken off'), 'each-wait-its-own'));
  ok(g.goes === true && g.waits.length >= 2 && g.waits[0] === 'whole' && g.waits.slice(1).every((v) => v === 'none left'), 'a person presses Continue while the link moves over a disk that does not answer: the first wait takes the whole allowance, those behind it have none, and it goes', g);
  ok(x.waits.length >= 2 && x.waits.every((v) => v === 'whole'), 'RED CONTROL (each wait its own five seconds): the person waits for every one of them', x);
  // one press for the whole pool, two conversations, a disk that does not answer
  const all = async (E) => {
    const w = await talk({ E }), two = await scene('own', { w: w.W }), g = gate(); quietly(() => w.am.updatePool(w.P, { hot: true })); for (const p of [w.own, two.own]) disk.hold.set(p, g);
    const { value, waits } = await timed(() => w.eng.pinAll(w.P, w.id.A)); for (const p of [w.own, two.own]) disk.hold.delete(p); g.open(); await until(() => !w.am.linkMoving(w.P, two.sid)); await w.landed(); return { waits, not: value.waits, moving: value.moving, now: value.now, told: w.notices.join(' '), on: [w.on(), w.name(path.basename(fs.readlinkSync(two.own)))].join() };
  };
  const m = await all(engineWith(...FIFTY)), o = await all(engineOf(anchored(anchored(engText, ...FIFTY), 'await whenMoved(r, waited);', 'await whenMoved(r);', 'one after another'), 'five-seconds-a-conversation'));
  ok(J(m.waits) === J(['whole', 'none left']) && J(m.not) === '{}' && m.moving === 2 && m.now === 0 && m.on === 'A,A' && /2 are still on their way there\./.test(m.told) && !/wait until/.test(m.told), '«Pin all» over such a disk: one allowance for them all; the answer and the notice say of both that they are still on their way, never that they wait for the account, and both land', m);
  ok(J(o.waits) === J(['whole', 'whole']), 'RED CONTROL (each conversation its own): five seconds a conversation', o);
}

console.log('⑬ WHAT WAS LEFT OWED IS SETTLED');
{
  const LEFT = ['setImmediate(() => poolRound(() => payPass(poolId)).then(', 'setImmediate(() => Promise.resolve({ ran: false }).then(', 'its files never answer'], owedOf = async (E) => { const w = await talk({ E }); await w.spent(); await w.begins(); w.quiet.set('link', NEVER); const how = await w.stops(); return { w, how, still: w.eng._passOwed.get(w.P).done }; }, ends = async (p) => { await diskAnswered(); return Promise.race([p, new Promise((r) => { setImmediate(() => r('never')); })]); };
  const next = async (E) => { const { w, how, still } = await owedOf(E); w.quiet.delete('link'); await w.begins(); const p = w.stops(); await w.landed(); return { how, again: !!p, on: w.on(), still: await ends(still), left: w.eng._passOwed.size }; };
  const g = await next(engineWith(...LEFT)), x = await next(engineOf(anchored(anchored(engText, ...LEFT), ' else passMade(poolId, only);', '', 'nobody settles it'), 'owed-for-good'));
  ok(g.how === false && !g.again && g.on === 'A' && g.still === true && g.left === 0, 'a decision whose files never answered is left out; the next turn\'s end is decided in its step, and with it what was owed: whoever waited hears it', g);
  ok(x.again && x.still === 'never' && x.left === 1, 'RED CONTROL (nobody settles it): the turn that was decided waits for the one that is owed', x);
  const gone = async (E) => { const { w, still } = await owedOf(E); quietly(() => w.am.remove(w.P)); await quietly(() => w.eng._poolPass()); return { still: await ends(still), left: w.eng._passOwed.size }; };
  const p = await gone(engineWith(...LEFT)), y = await gone(engineOf(anchored(anchored(engText, ...LEFT), "    if (swept.ran) for (const id of [..._passOwed.keys()])", '    if (false) for (const id of [..._passOwed.keys()])', 'a pool that is gone'), 'owed-of-nobody'));
  ok(p.still === true && p.left === 0, 'its pool is gone: the next round of thirty seconds settles it', p); ok(y.still === 'never' && y.left === 1, 'RED CONTROL (it asks for the pools there are): whoever waited waits for good', y);
}

passDiskBack();
report();
