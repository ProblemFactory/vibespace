#!/usr/bin/env node
// test-resume-line.mjs — the manager design's piece 4 (主开发 2026-11-17): THE ONE LINE OF RESUMES NOBODY PRESSED. Every resume nobody
// pressed waits its turn on one line, and at most two start at a time; each next starts when a start before it ENDED (created,
// refused, failed, a throw — any end); one asker's waiting resumes past ten are refused by name with the count; a conversation
// already in line is joined, never started twice. PURE src/resume-line.js + ORCH src/server/resume-line.js, with a stand-in start
// whose end the leg places (never a clock guess). No hub, no CLI, no billed turn.
//   ① ten resumes at once: never more than two in flight, all ten ended — RED CONTROL: the constant patched to ten (a mutant copy)
//   ② the eleventh WAITING resume of one asker is refused by name (line_full) with the count; another asker is not
//   ③ the same conversation twice: joined (one start, both askers hear its end)
//      ③b two askers of one that waits: each brings its own right, asked when the turn comes; the first that still may starts it
//      ③c what could not be read at its turn is no refusal: it rests in line, the next ones pass, and it is asked again; nobody waits for its answer as long as it rests
//   ④ a start that throws or refuses frees its place: the line moves on
//   ⑤ the PURE arithmetic: enqueue / takeStartable / finished / positionOf
//   ⑦ ONE START HAS A BOUND (the cure round's must 4): a start that never answers frees its place at its bound, says ONE named
//      line and answers its asker; a late answer is dropped, said — RED CONTROL: no bound ⇒ the line is dead behind two such starts
//   ⑧ a start that ends refused is logged with its target
//   ⑥ rowDesktopOf: the desktop of the row that shows a conversation in the hub's layouts — {id, name}, the first in the desktops'
//      order, or null (no row: no page makes a window, the hub never picks a desktop)
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';   // a red control's edit fails BY NAME when its anchor moves (RULES: a new red control is anchored)
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

const { ok, counts } = checker();   // B-119d: THE ONE checker (scripts/lib/check.mjs) — a condition is a boolean, a name a string, else it throws
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const L = require(path.join(REPO, 'src/resume-line.js'));
const { createResumeLine, startThrough } = require(path.join(REPO, 'src/server/resume-line.js'));

// a stand-in start whose end the leg places: each start waits on its own gate
const rig = () => {
  const gates = new Map(); let inFlight = 0, most = 0; const started = [];
  const start = (e) => { inFlight++; most = Math.max(most, inFlight); started.push(e.target); return new Promise((res, rej) => gates.set(e.target, { res: (v) => { inFlight--; res(v); }, rej: (x) => { inFlight--; rej(x); } })); };
  return { gates, start, started, most: () => most, inFlight: () => inFlight };
};
const endAll = async (R) => { for (let k = 0; k < 40 && R.gates.size; k++) { for (const [t, g] of [...R.gates]) { R.gates.delete(t); g.res({ ok: true, target: t }); } await tick(1); } };

console.log('— ① TEN AT ONCE: never more than two in flight');
{
  const R = rig(), line = createResumeLine({ start: R.start });
  const subs = Array.from({ length: 10 }, (_, k) => line.submit({ target: 'claude:c' + k, by: 'key-1' }));
  await tick(1);
  const atOnce = R.inFlight(), waiting = line.state().waiting;
  const results = Promise.all(subs.map((s) => s.result));
  await endAll(R);
  const all = await results;
  ok(subs.every((s) => s.ok) && atOnce === 2 && waiting === 8 && R.most() === 2 && all.length === 10 && all.every((r) => r && r.ok), `① ten resumes at once: ${atOnce} started, ${waiting} waiting, never more than ${R.most()} in flight, all ten ended`, { atOnce, waiting, most: R.most() });
  ok(subs[0].position === 0 && subs[1].position === 0 && subs[2].position === 1 && subs[9].position === 8, '① …each answered with its place in line (0 = started now)', subs.map((s) => s.position));
  // RED CONTROL: the constant patched to ten, in a mutant copy of the PURE arithmetic (the ORCH copy beside it requires it)
  const M = mutantCopies('resume-line', REPO);
  const pure = fs.readFileSync(path.join(REPO, 'src/resume-line.js'), 'utf8'), orch = fs.readFileSync(path.join(REPO, 'src/server/resume-line.js'), 'utf8');
  const patched = anchored(pure, 'const MAX_STARTS = 2;', 'const MAX_STARTS = 10;', 'max-starts-ten');
  ok(patched !== pure, '① (the constant patch applied)');
  const pureCopy = M.write('src/resume-line.js', patched, 'max-ten');
  const orchCopy = anchored(orch, "require('../resume-line.js')", `require(${JSON.stringify(pureCopy)})`, 'the resume-line ORCH reads the patched copy');   // the ORCH copy reads the PATCHED arithmetic
  ok(orchCopy !== orch, '① (the ORCH copy rewired to the patched arithmetic)');
  const P = require(M.write('src/server/resume-line.js', orchCopy, 'max-ten'));
  const R2 = rig(), line2 = P.createResumeLine({ start: R2.start });
  for (let k = 0; k < 10; k++) line2.submit({ target: 'claude:d' + k, by: 'key-1' });
  await tick(1);
  ok(R2.most() === 10, `① RED CONTROL: the constant patched to ten — ${R2.most()} creates in flight at once (the storm the line exists to prevent)`);
  await endAll(R2);
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 2, label: '① ' })) ok(!!r.pass, r.name, r.detail);
}

console.log('— ② ONE ASKER\'S ELEVENTH WAITING RESUME is refused by name, with the count');
{
  const R = rig(), line = createResumeLine({ start: R.start });
  const subs = Array.from({ length: 12 }, (_, k) => line.submit({ target: 'codex:e' + k, by: 'key-2' }));   // 2 start, 10 wait
  const eleventh = line.submit({ target: 'codex:e12', by: 'key-2' });
  const other = line.submit({ target: 'codex:f0', by: 'key-3' });
  ok(subs.every((s) => s.ok) && line.state().running === 2 && eleventh.ok === false && eleventh.code === 'line_full' && eleventh.count === 10, `② key-2's eleventh WAITING resume: refused by name — ${eleventh.code}, count ${eleventh.count}`, eleventh);
  ok(other.ok === true && other.position === 11, `② …another asker is not refused (its place: ${other.position})`, other);
  await endAll(R);
}

console.log('— ③ THE SAME CONVERSATION TWICE: joined');
{
  const R = rig(), line = createResumeLine({ start: R.start });
  const a = line.submit({ target: 'claude:same', by: 'key-4' }), b = line.submit({ target: 'claude:same', by: 'key-5' });
  await tick(1);
  ok(!!a.ok && !!b.ok && b.joined === true && R.started.length === 1, `③ the second ask for a conversation in line JOINS it — ${R.started.length} start`, { a: a.position, b });
  await endAll(R);
  const [ra, rb] = await Promise.all([a.result, b.result]);
  ok(!!ra && !!rb && ra === rb && ra.target === 'claude:same', '③ …both askers hear the same end');
}

console.log('— ③b EACH ASKER BRINGS ITS OWN RIGHT');
{
  const M = mutantCopies('resume-line-askers', REPO), OF = 'src/server/resume-line.js', src = fs.readFileSync(path.join(REPO, OF), 'utf8');
  /** one start holds the only place, a second conversation waits, asked for by two keys: `may` = whether each still may when the turn comes */
  const two = async (mod, may) => {
    let free = null; const held = new Promise((r) => { free = r; }), began = [];
    const line = mod.createResumeLine({ maxStarts: 1, log: () => { }, start: mod.startThrough({ reopen: async (s, o) => { began.push(`${s.sessionKey} ${o.by} ${o.judged && o.judged.permission}`); if (began.length === 1) await held; return { ok: true, sessionId: 'sess-1' }; } }) });
    line.submit({ target: 'claude:before', by: 'k0', payload: { actBy: 'k0' } });
    const q = ['a', 'b'].map((n, i) => line.submit({ target: 'claude:x', by: n, payload: { actBy: n, judged: { permission: `mode-${n}` }, yet: async () => (may[i] ? null : { ok: false, code: `gone-${n}`, why: 'taken back' }) } }));
    free(); const [ra, rb] = await Promise.all(q.map((x) => x.result)); return { joined: q[1].joined, one: ra === rb, end: ra.ok ? began[1] : ra.code };
  };
  const first = await two({ createResumeLine, startThrough }, [true, true]), second = await two({ createResumeLine, startThrough }, [false, true]), none = await two({ createResumeLine, startThrough }, [false, false]);
  const red = await two(M.load(OF, anchored(src, '(e.payload.also = e.payload.also || []).push(payload);', '{ }', 'the second asker is not kept'), 'one-right-for-all'), [false, true]);
  ok([first, second, none].every((x) => x.joined && x.one) && first.end === 'claude:x a mode-a' && second.end === 'claude:x b mode-b' && none.end === 'gone-a', '③b two keys ask for one that waits: the first starts it in its own mode; where the first may no more, the second does, in the mode judged for IT; where neither may, nothing starts', { first, second, none });
  ok(red.end === 'gone-a', '③b RED CONTROL: the second asker\'s right dropped at the join: the key that may is told a start that never comes', red);
}

console.log('— ③c WHAT COULD NOT BE READ AT ITS TURN IS NO REFUSAL');
{
  const M = mutantCopies('resume-line-rests', REPO), OF = 'src/server/resume-line.js', src = fs.readFileSync(path.join(REPO, OF), 'utf8'), unread = { ok: false, code: 'store_unread', why: 'a stand-in' }, gone = { ok: false, code: 'gone', why: 'taken back' };
  /** one that waits, asked for by two keys, and another behind it. `says`: turn by turn, what each of the two hears of its right. The time it rests is over when the scene says so */
  const rests = async (mod, says) => {
    const again = [], said = [], began = [], over = [], told = []; let free = null, turn = 0, ended = null; const held = new Promise((r) => { free = r; });
    const line = mod.createResumeLine({ maxStarts: 1, againMs: 3, log: (l) => said.push(l), setTimer: (fn, ms) => { if (ms === 3) { again.push(fn); return null; } const t = setTimeout(fn, ms); t.unref(); return t; }, start: mod.startThrough({ reopen: async (s, o) => { began.push(`${s.sessionKey} ${o.by}`); if (began.length === 1) await held; return { ok: true, sessionId: 'sess-1' }; } }) });
    line.submit({ target: 'claude:before', by: 'k0', payload: { actBy: 'k0' } });
    const q = ['a', 'b'].map((n, i) => line.submit({ target: 'claude:x', by: n, payload: { actBy: n, over: () => over.push(n), yet: async () => says[turn][i] } }));
    const hear = (p) => p.then((r) => { if (!r.rests) { ended = r.ok ? 'started' : r.code; return; } told.push(r.code); hear(line.submit({ target: 'claude:x' }).result); }); hear(q[0].result);   // (who hears that it rests asks to hear the next answer)
    const next = line.submit({ target: 'claude:next', by: 'k1', payload: { actBy: 'k1' } }); free(); await next.result;
    const at = [line.state().running, line.state().waiting, ended, over.join(), told.join()];
    while (!ended && again.length && turn < says.length - 1) { turn++; again.shift()(); for (let i = 0; i < 2000 && !ended && !again.length; i++) await tick(1); }
    return { at, turns: turn + 1, began: began.slice(1).join(), ended, over: over.join(), told: told.length, said: said.filter((l) => /is asked again every/.test(l)).length };
  };
  const real = { createResumeLine, startThrough }, one = await rests(real, [[unread, gone], [unread, gone], [null, gone]]), two = await rests(real, [[gone, unread], [gone, null]]), lost = await rests(real, [[unread, unread], [gone, gone]]);
  const red = await rests(M.load(OF, anchored(src, 'no = no && !L.restsNow(r) ? no : r;', 'no = no || r;', 'the first refusal stands for all'), 'the-first-word'), [[gone, unread], [gone, null]]);
  ok(JSON.stringify(one) === JSON.stringify({ at: [0, 1, null, 'a,b', 'store_unread'], turns: 3, began: 'claude:next k1,claude:x a', ended: 'started', over: 'a,b,a,b,a,b', told: 2, said: 1 }), '③c its turn came and its right could not be read: it rests, the next one passes, who awaits its answer is told so, what its askers hold is free meanwhile, the journal says it once; read again, it starts', one);
  ok(two.ended === 'started' && two.began === 'claude:next k1,claude:x b' && lost.ended === 'gone' && lost.turns === 2 && lost.over === 'a,b,a,b', '③c …also where one asker may no more and the other\'s right is not known yet; and one that has lost it meanwhile ends by that name', { two, lost });
  ok(red.ended === 'gone' && red.turns === 1, '③c RED CONTROL: one asker\'s refusal taken for everybody\'s, the other one is told a start that never comes', red);
  // a start of its own (a delivery's wake) beside it: one that joined while it waited is told at its rest, and the next goes by itself. What such a start answers is its end, whatever it says of itself
  const beside = async (mod) => {
    const again = []; let free = null, first = null, own = null; const held = new Promise((r) => { free = r; }), through = mod.startThrough({}), turns = async (is) => { for (let i = 0; i < 50 && !is(); i++) await tick(0); };
    const line = mod.createResumeLine({ maxStarts: 1, againMs: 3, startBoundMs: 0, log: () => { }, setTimer: (fn) => { again.push(fn); return null; }, start: (e) => (e.payload && e.payload.run ? e.payload.run(e) : through(e)) });
    line.submit({ target: 'claude:before', payload: { run: () => held } }); line.submit({ target: 'claude:x', by: 'a', payload: { yet: async () => unread } }); const early = line.submit({ target: 'claude:x', payload: { run: async () => ({ ok: true }) } }); early.result.then((r) => { first = r; });
    free({ ok: true }); await turns(() => first || again.length); await turns(() => first); const late = line.submit({ target: 'claude:x', payload: { run: async () => ({ ok: true, again: true, rest: 'its hand-over' }) } }); late.result.then((r) => { own = r; }); await turns(() => own);
    return { early: early.joined, told: first && first.rests === true ? first.code : first, late: late.joined, own: own && own.rest ? own.rest : null, rest: again.length, waits: line.state().waiting };
  };
  const bs = await beside(real), bAgain = await beside(M.load(OF, anchored(src, 'if (r && r.ok === false && r.rests === true && !settled) {', 'if (r && (r.rests === true || r.again === true) && !settled) {', 'any answer that says again'), 'any-answer-that-says-again')), bDeaf = await beside(M.load(OF, anchored(src, "if (d) d.resolve({ ok: false, code: r.code, why, rests: true }); ", '', 'nobody is told that it rests'), 'nobody-is-told-that-it-rests'));
  ok(JSON.stringify(bs) === JSON.stringify({ early: true, told: 'store_unread', late: false, own: 'its hand-over', rest: 1, waits: 1 }), '③c a wake that had joined it is told at once that it rests, the next one goes by itself, and its answer is its end; the one that rests stays in line', bs);
  ok(bAgain.own === null && bAgain.rest === 2, '③c RED CONTROL: an answer that says «again» of itself is taken for a rest: the wake that has just resumed it is started once more a minute later', bAgain);
  ok(bDeaf.told === null, '③c RED CONTROL: nobody is told that it rests: the wake that had joined it waits as long as the file cannot be read', bDeaf);
  // its bound was over before its right could be told: that start has ended, and does not go to rest behind its own end
  const past = async (mod) => {
    const timers = [], said = [], over = []; let free = null, say = null, end = null; const held = new Promise((r) => { free = r; }), turns = async (is) => { for (let i = 0; i < 50 && !is(); i++) await tick(0); }, through = mod.startThrough({});
    const line = mod.createResumeLine({ maxStarts: 1, againMs: 3, startBoundMs: 5, log: (l) => said.push(l), setTimer: (fn, ms) => { timers.push({ fn, ms }); return null; }, start: (e) => (e.payload && e.payload.run ? e.payload.run(e) : through(e)) });
    line.submit({ target: 'claude:before', payload: { run: () => held } }); line.submit({ target: 'claude:x', by: 'a', payload: { over: () => over.push('a'), yet: () => new Promise((r) => { say = r; }) } }).result.then((r) => { end = r.code; });
    free({ ok: true }); await turns(() => say); timers[1].fn(); await turns(() => end); say(unread); await turns(() => over.length); return { end, over: over.join(), rests: timers.filter((t) => t.ms === 3).length, said: said.filter((l) => /is asked again every/.test(l)).length, state: [line.state().running, line.state().waiting].join() };
  };
  const ps = await past(real), pRed = await past(M.load(OF, anchored(src, 'r.rests === true && !settled) {', 'r.rests === true) {', 'a rest behind the end'), 'a-rest-behind-the-end'));
  ok(JSON.stringify(ps) === JSON.stringify({ end: 'start_bound', over: 'a', rests: 0, said: 0, state: '0,0' }) && pRed.said === 1 && pRed.rests === 1, '③c past the bound of its start it has ended, and what its asker holds is free once that start has answered (RED: the journal says that it waits in line, and nothing waits there)', { ps, pRed });
}

console.log('— ④ A START THAT THROWS OR REFUSES FREES ITS PLACE');
{
  const R = rig(), line = createResumeLine({ start: R.start, log: () => {} });
  const s = ['x0', 'x1', 'x2', 'x3'].map((t) => line.submit({ target: 'claude:' + t, by: 'key-6' }));
  await tick(1);
  R.gates.get('claude:x0').rej(new Error('the machine is unreachable')); R.gates.delete('claude:x0');
  R.gates.get('claude:x1').res({ ok: false, why: 'no transcript here' }); R.gates.delete('claude:x1');
  await tick(5);
  ok(R.started.join() === 'claude:x0,claude:x1,claude:x2,claude:x3', `④ a thrown start and a refused one each free their place: the next two start (${R.started.join(' ')})`);
  const r0 = await s[0].result;
  ok(!!r0 && r0.ok === false && /unreachable/.test(r0.why), '④ …and the thrown start answers its asker by name', r0);
  await endAll(R);
}

console.log('— ⑤ THE PURE ARITHMETIC');
{
  const line = L.emptyLine();
  L.enqueue(line, { id: 'a', target: 't1', by: 'k' }); L.enqueue(line, { id: 'b', target: 't2', by: 'k' }); L.enqueue(line, { id: 'c', target: 't3', by: 'k' });
  const first = L.takeStartable(line, { maxStarts: 2 }).map((e) => e.id);
  ok(first.join() === 'a,b' && L.positionOf(line, 'c') === 1 && L.positionOf(line, 'a') === 0 && L.positionOf(line, 'zz') === -1, '⑤ two start, the third waits first in line');
  L.finished(line, 'a');
  ok(L.takeStartable(line, { maxStarts: 2 }).map((e) => e.id).join() === 'c' && L.takeStartable(line, { maxStarts: 2 }).length === 0, '⑤ a start that ended frees one place — exactly one more starts');
  // one that rests lets the next ones pass, keeps its place in the count, and may start once it has rested
  const P2 = mutantCopies('resume-line-pure', REPO).load('src/resume-line.js', anchored(fs.readFileSync(path.join(REPO, 'src/resume-line.js'), 'utf8'), 'findIndex((x) => !x.rests && ', 'findIndex((x) => ', 'who rests is taken'), 'who-rests-is-taken');
  const resting = (mod) => { const l = mod.emptyLine(), take = (n) => mod.takeStartable(l, { maxStarts: n }).map((e) => e.id).join(); for (const id of ['p', 'q']) mod.enqueue(l, { id, target: id, by: 'k' }); const r = [take(1)]; mod.putBack(l, 'p'); r.push(l.running.length, take(1), take(9), mod.positionOf(l, 'p')); mod.rested(l, 'p'); r.push(take(9)); return r.join(' '); };
  ok(resting(L) === 'p 0 q  1 p' && resting(P2).startsWith('p 0 q p'), '⑤ one that rests is passed by the next, and starts once it has rested (RED: it is taken while it rests)', { now: resting(L), red: resting(P2) });
  // …and is not taken while a start of its own brings the same conversation back: two of one never run at once. Who stands in line behind it is told the place it has
  const P4 = mutantCopies('resume-line-two', REPO).load('src/resume-line.js', anchored(fs.readFileSync(path.join(REPO, 'src/resume-line.js'), 'utf8'), ' && !line.running.some((e) => e.target === x.target)', '', 'two starts of one conversation'), 'two-starts-of-one'), P5 = mutantCopies('resume-line-place', REPO).load('src/resume-line.js', anchored(fs.readFileSync(path.join(REPO, 'src/resume-line.js'), 'utf8'), '.filter((e) => !e.rests).length + 1', '.length + 1', 'who rests is counted before it'), 'who-rests-is-counted');
  const beside = (mod) => { const l = mod.emptyLine(), take = () => mod.takeStartable(l).map((e) => e.id).join(), into = (id, target, payload = null) => mod.enqueue(l, { id, target, by: null, payload }).position; into('p', 't'); take(); mod.putBack(l, 'p'); const r = [into('w', 't', { run: () => null })]; r.push(take()); mod.rested(l, 'p'); r.push(take()); mod.finished(l, 'w'); r.push(take()); return r.join(' '); };
  ok(beside(L) === '1 w  p' && beside(P4) === '1 w p ' && beside(P5) === '2 w  p', '⑤ one that has rested waits on while a start of its own brings its conversation back, and starts right after it; those that rest before one are not counted in its place (RED: both run at once; RED: it is told «second» with nobody before it)', { now: beside(L), red: beside(P4), counted: beside(P5) });
  // …and one with a start of its own does not join it, while every other asker does
  const joins = (mod) => { const l = mod.emptyLine(), run = () => null, into = (id, payload) => !!mod.enqueue(l, { id, target: 't', by: null, payload }).joined; into('p', null); const r = [into('w', { run })]; mod.takeStartable(l, { maxStarts: 1 }); mod.putBack(l, 'p'); r.push(into('o', { still: run }), into('w', { run }), into('w2', { run })); return r.join(); };
  const P3 = mutantCopies('resume-line-join', REPO).load('src/resume-line.js', anchored(fs.readFileSync(path.join(REPO, 'src/resume-line.js'), 'utf8'), ' && !(own && e.rests)', '', 'a wake waits behind one that rests'), 'a-wake-waits-behind-it');
  ok(joins(L) === 'true,true,false,true' && joins(P3) === 'true,true,true,true', '⑤ a start of its own joins one that waits, not one that rests, and the next of its kind joins that start (RED: it waits behind the one that rests)', { now: joins(L), red: joins(P3) });
  ok([{ ok: false, code: 'store_unread' }, { ok: false, code: 'running_full', rests: true }].every(L.restsNow) && ![null, { ok: true, rests: true }, { ok: false, code: 'running_full' }].some(L.restsNow), '⑤ what rests: not read now, or a refusal that says so itself');
  ok(['store_unread', 'TASK_GROUPS_UNREAD', 'not_ready'].every((code) => L.unreadNow({ ok: false, code })) && ![null, { ok: true }, { ok: false, code: 'mode_not_known' }, { ok: false, code: 'no_mode_fits' }, { ok: false, code: 'key_revoked' }, { ok: false }].some(L.unreadNow) && L.AGAIN_MS === 60000, '⑤ «not read now» is said by three codes, and is asked again a minute later; what nobody knows for good (in which mode a lead runs that has ended) is told to whoever asked, for no later look finds it');
  ok(L.MAX_STARTS === 2 && L.PER_ASKER_MAX === 10 && L.START_BOUND_MS === 180000, '⑤ the constants: two starts at a time, ten waiting per asker, one start bounded at 180 s (twice the create\'s own 90 s)');
}

console.log('— ⑦ ONE START HAS A BOUND');
{
  const run = async (startBoundMs) => {
    const lines = [], gates = new Map(), started = [];
    const start = (e) => { started.push(e.target); return e.target === 'claude:next' ? Promise.resolve({ ok: true, sessionId: 'sess-next' }) : new Promise((res) => gates.set(e.target, res)); };   // the two hang; the third answers at once
    const line = createResumeLine({ start, startBoundMs, log: (l) => lines.push(l) });
    const a = line.submit({ target: 'codex:hang-1', by: 'k' }), b = line.submit({ target: 'codex:hang-2', by: 'k' }), c = line.submit({ target: 'claude:next', by: 'k' });
    await tick(startBoundMs === Infinity ? 120 : 90);
    return { lines, gates, started, line, a, b, c };
  };
  const B = await run(40);
  const ra = await B.a.result;
  ok(B.started.join() === 'codex:hang-1,codex:hang-2,claude:next', `⑦ two starts that never answer: at their bound (40 ms) both places free — the third STARTS (${B.started.join(' ')})`, B.started);
  ok(!!ra && ra.ok === false && /^the start did not answer in 40 ms — its place in line is freed$/.test(ra.why) && B.lines.filter((l) => /^\[resume-line\] codex:hang-1: did not start — the start did not answer in 40 ms/.test(l)).length === 1, '⑦ …its asker is answered with the reason, and ONE named line says it', { ra, lines: B.lines });
  B.gates.get('codex:hang-1')({ ok: true, sessionId: 'sess-late' });
  await tick(5);
  const st = B.line.state();
  ok(B.lines.some((l) => /^\[resume-line\] codex:hang-1: its start answered after its bound — dropped \(it started\)$/.test(l)) && st.running === 0 && st.waiting === 0 && !!((await B.c.result).ok), '⑦ a late answer is dropped and said (the in-flight map below keeps one conversation from starting twice); it frees nothing twice', { lines: B.lines, st });
  const N = await run(Infinity);
  ok(N.started.join() === 'codex:hang-1,codex:hang-2' && N.line.state().waiting === 1, `⑦ RED CONTROL: no bound — two starts that never answer hold both places and the third NEVER starts (${N.started.join(' ')}; waiting ${N.line.state().waiting})`);
}

console.log('— ⑧ A START THAT ENDS REFUSED IS LOGGED WITH ITS TARGET');
{
  const lines = [];
  const line = createResumeLine({ start: () => Promise.resolve({ ok: false, why: 'the vault is locked' }), log: (l) => lines.push(l) });
  const q = line.submit({ target: 'claude:locked', by: 'k' });
  await q.result;
  ok(lines.includes('[resume-line] claude:locked: did not start — the vault is locked'), '⑧ «[resume-line] <target>: did not start — <why>» — a queued resume\'s failing end is never silent', lines);
}

console.log('— ⑥ THE ROW\'S DESKTOP');
{
  const row = (o) => ({ winId: 'w', type: 'chat', ...o });
  const L0 = { desktopMeta: [{ id: 'desk-a', name: 'Desk A' }, { id: 'desk-b', name: 'Desk B' }], desktops: {
    'desk-b': { autoSave: { windows: [row({ openSpec: { action: 'attachSession', serverId: 'sess-1', backend: 'claude', backendSessionId: 'c-1' } }), row({ backend: 'codex', backendSessionId: 'x-9' })] } },
    'desk-a': { autoSave: { windows: [row({ backend: 'claude', backendSessionId: 'c-2' })] } } } };
  ok(JSON.stringify(L.rowDesktopOf(L0, 'claude:c-1')) === '{"id":"desk-b","name":"Desk B"}' && JSON.stringify(L.rowDesktopOf(L0, 'codex:x-9')) === '{"id":"desk-b","name":"Desk B"}', '⑥ a row (by its open spec, or its own fields) ⇒ its desktop, with the name the person gave it');
  ok(L.rowDesktopOf(L0, 'codex:c-1') === null && L.rowDesktopOf(L0, 'claude:nope') === null && L.rowDesktopOf(null, 'claude:c-1') === null && L.rowDesktopOf(L0, 'c-1') === null, '⑥ another harness\'s id, no row, no layouts, no key ⇒ null');
  const L1 = { ...L0, desktops: { ...L0.desktops, 'desk-a': { autoSave: { windows: [row({ backend: 'claude', backendSessionId: 'c-1' })] } } } };
  ok(L.rowDesktopOf(L1, 'claude:c-1').id === 'desk-a', '⑥ rows on two desktops ⇒ the first in the desktops\' own order');
}

console.log(`\n${counts.pass} passed, ${counts.fail} failed`);
process.exit(counts.fail ? 1 : 0);
