#!/usr/bin/env node
// THE HUB'S HALF OF AN INTERACTIVE CONVERSATION BY ITSELF (src/server/interactive-session.js; row B-1c52: the third mode, Chat
// (interactive)). Its wrapper, its journal and its pages are this suite, so that each of them can fail in the way it does once a year.
//   ① a screen that came torn; one the wrapper named and nobody got; a page on whose socket others write too
//   ② a disk that does not answer, at a read and at a write; a wrapper that says nothing to «hello»
//   ③ a line that is left out while the terminal is broken is not given up; another wrapper than the one that was heard; a reader that throws
//     while lines are looked for screens are let go, and one whole one is asked for; a line longer than any may be; what is held, without its words
//   ④ the terminal that does not stand yet; the files of big frames
//   ⑤ RED: a half that does not measure a screen; one that does not ask whose lines these are; one that keeps every screen while it looks for lines
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, endScratchAtExit, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { screenLine } from './lib/interactive-wrapped.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), HUB = require('../src/server/interactive-session.js');
const { ok, report } = checker({ whole: true }), ROOT = scratchDir('interactive-half'); endScratchAtExit(ROOT);
const J = JSON.stringify, wait = (ms) => new Promise((r) => setTimeout(r, ms)), awake = setInterval(() => { }, 500);   // the half's own timers keep no process
const until = async (f, looks = 1000) => { for (let i = 0; i < looks; i++) { const v = f(); if (v) return v; await wait(5); } return null; };

/** one half; what it writes and tells is kept, its waits are short. `up` = does its terminal take anything */
function half({ make = HUB.create, look = true, ...more } = {}) {
  const T = { up: true, wrote: [], log: [], told: [], got: [] };
  T.h = make({ sessionId: 'made', journal: path.join(ROOT, 'none.journal'), read: async () => Buffer.alloc(0), write: (t) => { if (!T.up) return false; T.wrote.push(...t.split('\n').filter(Boolean).map((l) => JSON.parse(l))); return true; }, log: (l) => T.log.push(l), told: (o) => T.told.push(o), slowMs: 20, keysMs: 40, diskMs: 30, helloMs: 20, ...more });
  T.page = { bufferedAmount: 0, send: (t) => T.got.push(JSON.parse(t).frame) }; T.n = (type) => T.wrote.filter((o) => o.type === type).length; T.words = () => T.told.filter((o) => o.type === 'word').map((o) => o.n).join(); T.revs = () => T.got.map((f) => f.rev ?? f.type).join();
  if (look) { T.h.joined(); T.h.look(T.page); } return T;
}
const whole = (rev, n = 0) => screenLine('snapshot', { n, rev, rows: [`row ${rev}`], cursor: { x: 0, y: 0 }, paste: false }), change = (rev, n = 0) => screenLine('rows', { n, rev, from: rev - 1, up: 0, len: 1, set: [[0, `row ${rev}`]], cursor: { x: 0, y: 0 } });
const line = (n, type = 'word', more = {}) => `${J({ n, type, osc: 1, text: `w${n}`, ...more })}\r\n`, FACTS = (pid) => ({ version: 1, pid, birth: 'b', boot: 'c' }), now = (n, pid = 7) => `${J({ type: 'now', id: 'x', n, first: 1, facts: FACTS(pid), held: [], playing: null })}\r\n`;

console.log('① a screen');
/** a whole screen, then a change that lost a letter on the way, then the next */
async function torn(make, looks) { const T = half({ make }); T.h.feed(whole(1)); await T.h.settled(); const n = T.n('snapshot'); T.h.feed(change(2).replace('row 2', 'ro 2')); await T.h.settled(); T.got2 = T.got.length; T.again = !!(await until(() => T.n('snapshot') > n, looks)); T.h.feed(change(3)); T.h.feed(whole(4)); await T.h.settled(); T.h.leave(T.page); return T; }
{ const T = await torn(HUB.create); ok(T.got2 === 1 && T.again && T.revs() === '1,4' && T.log.join().includes('came torn') && !T.log.join().includes('ro 2'), 'one that lost letters on the way is shown to nobody; a whole one is asked for, and the changes in between are passed over', [T.revs(), T.again, T.log]); }
{ const T = half(); T.h.feed(whole(4)); T.h.feed(`${J({ type: 'upto', n: 0, rev: 4 })}\r\n`); await T.h.settled(); await wait(100); const same = T.n('snapshot'); T.h.feed(`${J({ type: 'upto', n: 0, rev: 5 })}\r\n`); ok(same === 1 && !!(await until(() => T.n('snapshot') > 1)), 'the wrapper names a newer screen than the last one that came: a whole one is asked for', T.wrote.map((o) => o.type)); T.h.leave(T.page); }
{ const T = half(); T.h.feed(whole(1)); await T.h.settled(); T.page.bufferedAmount = 200 * 1024; T.h.feed(change(2)); await T.h.settled(); T.page.bufferedAmount = 100 * 1024; await wait(120); const early = T.n('snapshot'); T.page.bufferedAmount = 20 * 1024; const then = !!(await until(() => T.n('snapshot') > 1)); T.h.feed(whole(3)); await T.h.settled(); ok(early === 1 && then && T.revs() === '1,3', 'a page that was slow and has read, but on whose socket something always waits, gets its whole screen', [early, then, T.revs()]); T.h.leave(T.page); }

{ const T = half(); for (const l of [whole(1), whole(1), whole(2), change(3), change(5), change(6)]) T.h.feed(l); await T.h.settled(); const n = T.n('snapshot'), got = T.revs(); const again = !!(await until(() => T.n('snapshot') > n)); T.h.feed(whole(6)); T.h.feed(change(7)); await T.h.settled(); ok(got === '1,2,3' && again && T.revs() === '1,2,3,6,7', 'a page gets a whole screen of another number than its own, and a change only for the screen it has', [got, again, T.revs()]); T.h.leave(T.page); }

console.log('② nothing is waited for without an end');
{ const T = half({ read: () => new Promise(() => { }) }); T.h.feed(line(1)); T.h.feed(line(3)); const q = await until(() => T.wrote.find((o) => o.type === 'again')); T.h.feed(`${J({ type: 'again', id: q && q.id, lines: [JSON.parse(line(2))] })}\r\n`); await T.h.settled();
  ok(!!q && q.from === 2 && q.to === 2 && T.words() === '1,2,3' && T.log.some((l) => /could not be read: ETIMEDOUT/.test(l)), 'a journal on a disk that does not answer: the wrapper itself is asked for the line that was left out', [q, T.words(), T.log]); }
{ const own = fs.promises.writeFile, T = half(); fs.promises.writeFile = () => new Promise(() => { }); let big, small; try { big = T.h.answer(1, { text: 'x'.repeat(40000) }); small = T.h.keys('k', { id: 'k1' }); big = await big; } finally { fs.promises.writeFile = own; } await small;
  ok(big === false && T.wrote.filter((o) => o.type !== 'snapshot').map((o) => o.type).join() === 'keys', 'a disk that takes no file: the big frame is not said, and what stood behind it goes on', [big, T.wrote.map((o) => o.type)]); }
{ const T = half(); T.h.hello(); const many = !!(await until(() => T.n('hello') >= 3)); T.h.feed(now(0)); await T.h.settled(); const n = T.n('hello'); await wait(250); ok(many && T.n('hello') === n, 'a «hello» nobody answers is said again, and not any more once it is answered', [many, n, T.n('hello')]); T.h.hello(); T.h.parted(); const m = T.n('hello'); await wait(120); ok(T.n('hello') === m, 'nor while its terminal is broken', [m, T.n('hello')]); T.h.leave(T.page); }

{ const T = half(), r = await T.h.play([{ stands: [], write: [], then: [{ nowhere: 'x', how: 'is' }], ms: 50 }], 'p-q'); ok(r.type === 'silent' && T.wrote.some((o) => o.type === 'halt' && o.id === 'p-q'), 'a plan nobody waits for any more is called off', [r, T.wrote.map((o) => o.type)]); T.h.leave(T.page); }

console.log('③ no line is lost, none told twice');
/** the next question for lines behind the first `k` of them, answered with these */
async function answers(T, k, ns) { const q = await until(() => T.wrote.filter((o) => o.type === 'again')[k]); T.h.feed(`${J({ type: 'again', id: q && q.id, lines: ns.map((n) => JSON.parse(line(n))) })}\r\n`); return q ? [q.from, q.to].join('-') : 'nobody asks'; }
{ const T = half(); T.h.feed(line(1)); T.h.feed(line(8)); const asked = [await answers(T, 0, [2, 3]), await answers(T, 1, [6, 7]), await answers(T, 2, [])]; await T.h.settled(); ok(J(asked) === J(['2-7', '4-7', '4-5']) && T.words() === '1,2,3,6,7,8' && T.told.filter((o) => o.type === 'missing').map((o) => [o.from, o.to].join('-')).join() === '4-5', 'a wrapper that says so many lines at a time is asked until nothing new comes; what it does not have is named', [asked, T.words(), T.told.filter((o) => o.type === 'missing')]); T.h.leave(T.page); }
{ const T = half(); T.h.feed(line(1)); T.h.feed(line(4)); await until(() => T.n('again')); T.h.parted(); T.h.joined(); T.h.hello(); T.h.feed(now(4)); const asked = await answers(T, 1, [2, 3, 4]); await T.h.settled(); ok(asked === '2-4' && T.words() === '1,2,3,4' && T.h.state().lost === 0, 'its terminal breaks and the next one stands before the answer: nothing is given up, it is asked again', [asked, T.words(), T.h.state().lost]); T.h.leave(T.page); }
{ const T = half({ read: async () => { await wait(10); return Buffer.alloc(0); } }); T.h.feed(line(1)); T.h.feed(line(4)); T.h.parted(); T.up = false; await T.h.settled(); const then = T.words(); T.up = true; T.h.joined(); T.h.hello(); T.h.feed(now(4)); const q = await until(() => T.wrote.find((o) => o.type === 'again')); T.h.feed(`${J({ type: 'again', id: q && q.id, lines: [2, 3, 4].map((n) => JSON.parse(line(n))) })}\r\n`); await T.h.settled();
  ok(then === '1' && T.words() === '1,2,3,4' && !T.told.some((o) => o.type === 'missing') && T.h.state().lost === 0, 'its terminal breaks while a line is looked for: it is not given up, but asked for over the next one', [then, T.words(), T.h.state().lost]); T.h.leave(T.page); }
const KEPT = Buffer.from(Array.from({ length: 10 }, (_, i) => line(i + 1).replace('\r', '')).join(''));
/** the wrapper is no more, and its journal is read only at the `k`th try */
async function last(k) { let n = 0; const T = half({ read: async () => { if (++n < k) throw Object.assign(new Error('made'), { code: 'EIO' }); return KEPT; } }); await T.h.gone(); return T; }
{ const T = await last(3), U = await last(9), miss = U.told.find((o) => o.type === 'missing'); ok(T.words() === '1,2,3,4,5,6,7,8,9,10' && T.revs() === 'ended' && !!miss && miss.from === 1 && miss.to === null && U.revs() === 'ended', 'the wrapper is no more and the disk is slow: its journal is tried again; where it cannot be read at all, that is told', [T.words(), miss, U.revs()]); }
/** a new hub that has heard wrapper 7 up to line 5; the one that answers is `pid`, its screen comes before its answer */
async function met(pid, make) { const T = half({ make, heard: 5, who: '7/b/c', read: async () => KEPT }); T.h.hello(); T.h.feed(whole(2, 9)); T.h.feed(line(10)); await T.h.settled(); T.before = [T.got.length, T.words()]; T.h.feed(now(10, pid)); T.h.feed(whole(3, 10)); await T.h.settled(); T.h.leave(T.page); return T; }
{ const own = await met(7, HUB.create), other = await met(8, HUB.create); ok(J(own.before) === '[0,""]' && own.words() === '6,7,8,9,10' && own.revs() === '3', 'a new hub: nothing is told or shown until the wrapper has said which one it is; then what the hub before had not heard', [own.before, own.words(), own.revs()]);
  ok(other.words() === '1,2,3,4,5,6,7,8,9,10' && other.h.state().who === '8/b/c' && other.log.some((l) => /another wrapper/.test(l)), 'another wrapper stands there: its lines are told from its first one', [other.words(), other.h.state().who, other.log]); }
{ const T = half(); for (const o of [{ type: 'hello', id: 'h1' }, { type: 'snapshot' }, { type: 'away' }]) T.h.feed(`${J(o)}\r\n`); T.h.feed(line(1)); await T.h.settled(); const own = [...T.log]; T.h.feed(`${J({ n: 2, type: 'made-up' })}\r\n`); await T.h.settled(); ok(own.length === 0 && T.words() === '1' && T.log.length === 1, 'its own frames, given back by a terminal whose wrapper does not stand yet, are no word of the wrapper; what nobody knows is said', [own, T.words(), T.log]); }
{ const T = half({ told: (o) => { if (o.n === 1) throw new Error('w1'); T.told.push(o); } }); T.h.feed(line(1)); T.h.feed(line(2)); await T.h.settled(); ok(T.words() === '2' && T.log.length === 1 && /reader/.test(T.log[0]) && !/w1/.test(T.log[0]), 'a line whose reader throws counts as told, the next one comes, and the log names the place, not the words', [T.words(), T.log]); }

/** nine lines are looked for on a slow disk while the program prints: forty screens come meanwhile */
async function busy(make) {
  let open = null; const T = half({ make, diskMs: 5000, slowMs: 1000, read: () => new Promise((r) => { open = () => r(KEPT); }) }); T.h.feed(whole(1)); await T.h.settled(); const n = T.n('snapshot'); T.h.feed(line(10)); await until(() => open);
  for (let r = 2; r <= 40; r++) T.h.feed(change(r)); T.h.feed(line(11)); open(); await T.h.settled(); T.asked = T.n('snapshot') - n; T.h.feed(whole(41, 11)); T.h.feed(change(42, 11)); await T.h.settled(); T.h.leave(T.page); return T;
}
{ const T = await busy(HUB.create); ok(T.words() === '1,2,3,4,5,6,7,8,9,10,11' && T.asked === 1 && T.revs() === '1,41,42', 'screens that come while lines are looked for are let go, none is kept; behind the lines one whole screen is asked for, at once', [T.words(), T.asked, T.revs()]); }
{ const T = half({ look: false }); T.h.joined(); T.h.feed(line(1)); T.h.feed('{"n":2,"type":"word","osc":1,"text":"'); for (let i = 0; i < 10; i++) T.h.feed('x'.repeat(1024 * 1024)); T.h.feed('"}\r\n'); T.h.feed(line(3)); const asked = await answers(T, 0, [2]); await T.h.settled(); ok(asked === '2-2' && T.words() === '1,2,3' && T.log.filter((l) => /too long/.test(l)).length === 1 && !T.log.join().includes('xx'), 'a line longer than any may be is not kept: it is asked for again like a lost one', [asked, T.words(), T.log]); }
{ const T = half(), call = { id: 1, name: 'Ask', at: 5, until: 9 }; T.h.hello(); T.h.feed(`${J({ ...JSON.parse(now(0)), held: [{ ...call, body: { a: 'made words' } }] })}\r\n`); await T.h.settled(); const s = T.h.state().now, o = T.told.find((x) => x.type === 'now'); ok(o.held[0].body.a === 'made words' && J(s.held) === J([call]) && s.facts.pid === 7 && s.playing === null, 'what is held is told with its words; what this half keeps of it is which calls, not what stands in them', [s, o]); T.h.leave(T.page); }

console.log('④ its terminal, and the files');
{ const T = half({ look: false }); T.h.look(T.page); const first = [T.revs(), T.wrote.length]; T.h.joined(); T.h.hello(); T.h.feed(now(0)); T.h.feed(whole(1)); await T.h.settled(); ok(J(first) === '["away",0]' && T.revs() === 'away,1' && T.n('snapshot') === 1, 'who looks before its terminal stands is told so at once, and gets the screen when it does', [first, T.revs()]); T.h.leave(T.page); }
{ const dir = path.join(ROOT, 'files'); fs.mkdirSync(dir); const files = () => fs.readdirSync(dir), T = half({ look: false, journal: path.join(dir, 'one.journal'), diskMs: 5000 }), text = 'x'.repeat(40000); T.h.joined(); const went = await T.h.answer(7, { text }), f = T.wrote.pop();
  ok(went === true && f.type === 'file' && f.call === 7 && f.name.startsWith('one.journal.ask-') && files().join() === f.name && JSON.parse(fs.readFileSync(path.join(dir, f.name), 'utf8')).body.text === text && (fs.statSync(path.join(dir, f.name)).mode & 0o777) === 0o600, 'a frame too big for a terminal goes by a file of the person’s alone, which says whose answer it is', [went, f, files()]);
  const p = T.h.play([{ stands: [], write: [], then: [{ nowhere: text.slice(0, 20000), how: 'is' }, { nowhere: `y${text.slice(1, 20000)}`, how: 'is' }], ms: 50 }], 'p-big'); await until(() => T.wrote.some((o) => o.type === 'file')); const g = T.wrote.pop(); ok(g.type === 'file' && g.id === 'p-big', 'and whose plan', g); T.h.feed(line(1, 'refused', { id: 'p-big', asked: 'file', code: 'no-file', why: 'made' })); const r = await p; ok(r.type === 'refused' && r.code === 'no-file', 'a plan whose file the wrapper did not find: who waits for it hears so', r);
  T.up = false; const no = await T.h.answer(8, { text }); await until(() => files().length === 2); ok(no === false && files().length === 2, 'where no terminal takes it, its file does not stay', [no, files().length]); T.h.look(T.page); await T.h.gone(); await until(() => !files().length); ok(files().length === 0 && T.revs() === 'ended', 'the wrapper is no more: no file nobody will read stays', files()); }

console.log('⑤ RED');
{ const MC = mutantCopies('interactive-half', REPO), src = fs.readFileSync(path.join(REPO, 'src/server/interactive-session.js'), 'utf8');
  const A = MC.load('src/server/interactive-session.js', anchored(src, "if (l.length - s[0].length !== Number(s[4])) { log('a screen of the wrapper came torn'); astray(); return; } ", '', 'no screen is measured'), 'unmeasured'), T = await torn(A.create, 20); ok(T.got2 === 2 && !T.log.length, 'RED: a half that does not measure hands a torn screen on', [T.got2, T.log]);
  const B = MC.load('src/server/interactive-session.js', anchored(src, 'if (o.n < last || (who && is && is !== who)) {', 'if (o.n < last) {', 'nobody asks whose lines these are'), 'anybody'), other = await met(8, B.create); ok(other.words() === '6,7,8,9,10', 'RED: a half that does not ask who it is loses the first lines of another wrapper', other.words());
  const C = MC.load('src/server/interactive-session.js', anchored(src, 'if (catching) { skipped = true; return; } ', '', 'every screen is kept'), 'keeps'), many = await busy(C.create); ok(many.got.length === 42, 'RED: a half that keeps the screens while it looks for lines sends each of them afterwards', many.revs()); }
clearInterval(awake); report();
