#!/usr/bin/env node
// THE WRAPPER OF AN INTERACTIVE CONVERSATION ON A BAD DAY (data/bin/interactive-wrapper.js with src/server/interactive-session.js; row
// B-1c52: the third mode, Chat (interactive)). The program behind it is a small script of this suite that prints, waits and calls on a
// key. No program of a vendor is started.
//   ① a program that prints without a pause: its screen is seen, a plan ends in its own time, a person's key still goes in; the same while
//     nobody looks at the screen: a plan plays to its end, and that of a flood stops because nobody can say what stands
//   ② a hub that stands still while the program calls: nothing stops, nothing is lost below the bounds, and past them the lost lines are named
//   ③ the screen a key was pressed on: replaced a moment ago it goes in, replaced long ago it does not; who looked away and looks again
//   ④ the wrapper itself stands still (its machine slept): a plan whose words came meanwhile is done, a key on the old screen is not
//     pressed, nor is a plan's because a call has ended meanwhile, nor either where it stands still in the middle of a look at its terminal (first try of a
//     hosted run, 12-28: a key of the screen of before went in), nor between two pieces of what was printed meanwhile, nor where every look is old before
//     it is over; a hub that reads nothing makes no old screen young; a call and the end of the one before it keep their order
//   ⑤ its journal taken away while it runs, or not to be written for a while; a big frame whose file is not there
//   ⑥ RED: a wrapper whose clock alone ends the time of a step
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, endScratchAtExit, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { openBench } from './lib/interactive-bench.mjs';
import { WRAPPER, wrapped } from './lib/interactive-wrapped.mjs';
const require = createRequire(import.meta.url), HUB = require('../src/server/interactive-session.js'), { ok, report } = checker({ whole: true }), ROOT = scratchDir('interactive-strain'); endScratchAtExit(ROOT); const T0 = Date.now(), J = JSON.stringify;

const program = path.join(ROOT, 'program.mjs'); fs.writeFileSync(program, `import http from 'node:http'; import fs from 'node:fs';
const door = process.argv[2], T = process.env.VIBESPACE_INTERACTIVE_TOKEN, say = (l) => process.stdout.write(l + '\\r\\n'); process.stdin.setRawMode(true); let made = 0, timer = null, flood = false;
const call = (name, o, done = () => {}) => { const body = JSON.stringify(o), q = http.request(door + '/call/' + name, { method: 'POST', headers: { authorization: 'Bearer ' + T, 'content-length': Buffer.byteLength(body) } }, (s) => { s.resume(); s.on('end', done); }); q.on('error', () => {}); q.end(body); return q; };
const noted = (o) => new Promise((r) => call('Note', o, r)), CHUNK = ('x'.repeat(100) + '\\r\\n').repeat(640), SLOW = ('\\x1b[2J\\x1b[H' + 'x'.repeat(240) + '\\r\\n').repeat(16);   // (what clears 400 rows again and again is read more slowly than it is printed)
const DO = {
  l: () => say('line ' + ++made), p: () => setTimeout(() => say('printed'), 1500), t: () => process.stdout.write('\\x1b]0;made title\\x07'), w: () => { const n = ++made; call('Short', {}); setTimeout(() => say('other ' + n), 2000); },
  d: () => { timer = setInterval(() => say('dense ' + ++made), 1); }, f: () => { flood = true; const go = () => { if (!flood) return; process.stdout.write(CHUNK + 'flood ' + ++made + '\\r\\n'); setImmediate(go); }; go(); }, s: () => { clearInterval(timer); flood = false; say('stopped'); },
  h: () => { flood = true; const go = () => { if (!flood) return; process.stdout.write(SLOW); setImmediate(go); }; go(); },
  m: async () => { for (let i = 0; i < 30; i++) await noted({ i: ++made, text: 'x'.repeat(200 * 1024) }); say('made ' + made); },
  g: () => { const t = setInterval(() => { if (!fs.existsSync('go')) return; clearInterval(t); say('printed'); fs.writeFileSync('went', ''); }, 10); }, o: () => call('Ask', {}),   // it prints when it is told to by a file, whatever its terminal does
  b: () => { const t = setInterval(() => { if (!fs.existsSync('go')) return; clearInterval(t); say(('y'.repeat(230) + '\\r\\n').repeat(40) + 'other'); fs.writeFileSync('went', ''); }, 10); }, z: () => {}, x: () => { fs.writeFileSync('armed', ''); const t = setInterval(() => { if (!fs.existsSync('go')) return; clearInterval(t); say('bye'); process.exit(0); }, 10); },
  v: () => { say(('y'.repeat(230) + '\\r\\n').repeat(440)); setTimeout(() => say('other'), 500); },   // …b: nine thousand letters: a terminal holds them (some twelve), and gives them in three pieces; v: far more than one holds
  n: async () => { for (let i = 0; i < 30; i++) await noted({ i: ++made, text: 'x'.repeat(200 * 1024) }); },   // as m, and not a letter of it on the screen
  c: async () => { await Promise.all([noted({}), noted({})]); const q = call('Ask', {}); setTimeout(() => { q.destroy(); call('Last', {}); }, 1500); },
};
process.stdin.on('data', (d) => { for (const c of String(d)) if (DO[c]) DO[c](); }); say('ready');
`);
const CALLS = { Note: { hold: 0 }, Last: { hold: 0 }, Ask: { hold: 60000 }, Short: { hold: 1500 } };
async function world(name, drive, how = {}) {
  const root = path.join(ROOT, name); fs.mkdirSync(root, { recursive: true });
  const a = await openBench({ root, scene: { events: ['SessionStart'] }, knobs: {}, terminal: wrapped({ program, calls: CALLS, ...how }) }); a.t = a.terminal; for (const name of ['Ask', 'Short']) a.onCall(name, () => a.HOLD); a.lines = (type) => a.t.told.filter((o) => o.type === type);
  /** a person's key on the screen \`seen\` */
  a.key = (bytes, seen) => a.t.session.keys(bytes, { seen }); a.stop = (s) => a.t.kill(s);
  try { await a.until(() => a.has(/^ready$/), 'the program is there'); await drive(a); } catch (e) { a.faults.push(`${name} broke: ${e.stack}`); } finally { await a.end(); }
  ok(a.faults.length === 0, `${name}: nothing went wrong beside it`, a.faults); return a;
}
const waits = (is, write, ms) => [{ stands: write.length ? [{ row: { end: 1 }, is: 'ready' }] : [], write, then: [{ row: { end: 1 }, is }], ms }];
const wrote = (file, last) => { try { return fs.readFileSync(file, 'latin1').includes(`{"i":${last},`); } catch { return false; } };
/** a plan is under way, its words come while the wrapper stands still, longer than its step may take → how it ends */
const slept = async (a) => { const p = a.t.session.play(waits('printed', ['p'], 1400)); await a.until(() => a.lines('play').length, 'it plays'); await a.sleep(100); a.stop('SIGSTOP'); await a.sleep(2400); a.stop('SIGCONT'); a.r = await p; };

/** the program prints while the wrapper stands still in the middle of a look (behind the look, before it is noted), `ms` long. Nothing here goes by a clock but that: files say who goes on when */
const within = async (a, ms) => { const { PROJ, t: { journal } } = a, is = (f) => fs.existsSync(f); await a.until(() => is(`${journal}.caught.in`), 'it stands still'); fs.writeFileSync(path.join(PROJ, 'go'), ''); await a.until(() => is(path.join(PROJ, 'went')), 'the program has printed'); await a.sleep(ms); };
const slow = (a, on) => (on ? fs.writeFileSync(`${a.t.journal}.slow`, '') : fs.unlinkSync(`${a.t.journal}.slow`)), holds = (a, when) => fs.writeFileSync(`${a.t.journal}.caught`, when), letsGo = (a) => fs.unlinkSync(`${a.t.journal}.caught`);
const armed = async (a, by = 'g') => { const old = a.t.shown().rev; a.write(by); await a.until(() => a.lines('pressed').length === 1, 'it is pressed'); return old; };
const LATER = {
  /** …while nobody asks anything; then the key comes */
  key: async (a) => { const old = await armed(a); holds(a, 'any'); await within(a, 3200); const p = a.key('l', old); await a.sleep(50); letsGo(a); a.k = await p; },
  /** …in the look the key itself waits for */
  own: async (a) => { const old = await armed(a); holds(a, 'asked'); const p = a.key('l', old); await within(a, 3200); letsGo(a); a.k = await p; },
  /** …in the look of a plan, behind the end of the call it waited for */
  plan: async (a) => { await armed(a); a.write('o'); await a.until(() => a.came('Ask').length, 'its call'); const p = a.t.session.play([{ stands: [], write: [], then: [{ calls: 0 }], ms: 60000 }, { stands: [{ row: { end: 1 }, is: 'ready' }], write: ['l'], then: [{ row: { end: 1 }, is: 'line 1' }], ms: 300 }]); await a.until(() => a.lines('play').length, 'it plays'); holds(a, 'plays'); a.came('Ask')[0].letGo(); await within(a, 400); letsGo(a); a.r = await p; },
  /** …the same, and what it printed comes in many pieces, its question in the last one */
  pieces: async (a) => { await armed(a, 'b'); a.write('o'); await a.until(() => a.came('Ask').length, 'its call'); const p = a.t.session.play([{ stands: [], write: [], then: [{ calls: 0 }], ms: 60000 }, { stands: [{ nowhere: 'other', how: 'is' }], write: ['l'], then: [{ row: { end: 1 }, begins: 'line' }], ms: 300 }]); await a.until(() => a.lines('play').length, 'it plays'); holds(a, 'plays'); a.came('Ask')[0].letGo(); await within(a, 400); letsGo(a); a.r = await p; },
  /** …while the hub reads nothing and much waits for it: the change of the screen is not told, and the key comes a while behind the standstill */
  untold: async (a) => { const old = a.t.shown().rev, answer = () => a.t.told.find((o) => o.id === 'k9' && ['pressed', 'refused'].includes(o.type)); a.t.still(true); a.t.raw(`\n${J({ type: 'keys', id: 'm1', bytes: 'gn' })}\n`); for (const end = Date.now() + 15000; Date.now() < end && !wrote(a.t.journal, 30);) await a.sleep(50); holds(a, 'any'); await within(a, 3200); letsGo(a); await a.until(() => fs.existsSync(`${a.t.journal}.owed`), 'the change is held back'); a.t.raw(`\n${J({ type: 'keys', id: 'k9', bytes: 'l', seen: old })}\n`); await a.until(() => fs.readFileSync(a.t.journal, 'utf8').includes('"k9"'), 'it is judged'); a.t.still(false); await a.until(answer, 'the answer'); a.k = answer(); },
  /** its program ends, and every look is old before it is over: no look is left that could judge its last words */
  bye: async (a) => { const { PROJ } = a, p = a.t.session.play(waits('bye', ['x'], 20000)); await a.until(() => fs.existsSync(path.join(PROJ, 'armed')), 'it is pressed'); slow(a, true); fs.writeFileSync(path.join(PROJ, 'go'), ''); a.r = await p; },
  /** it prints more than a terminal holds, stops for a moment, and asks */
  full: async (a) => { a.r = await a.t.session.play([...waits('ready', ['v'], 9000).map((s) => ({ ...s, then: [{ nowhere: 'ready', how: 'is' }] })), { stands: [{ nowhere: 'other', how: 'is' }], write: ['l'], then: [{ row: { end: 1 }, begins: 'line' }], ms: 300 }]); },
  /** four keys of a page in a flood, one behind the other as its door sends them, all pressed on the screen of now */
  four: async (a) => { a.write('f'); await a.until(() => a.t.shown().rows.some((x) => /^flood \d/.test(x)), 'its first rows'); await a.sleep(1000); const seen = a.t.shown().rev; a.k = []; for (let i = 0; i < 4; i++) a.k.push(await a.key('z', seen)); await a.key('s'); await a.until(() => a.has(/^stopped$/), 'it stops'); },
  /** every look takes longer than a look may be old (a machine that has no time for it): a key, then a plan; then it has time again */
  slow: async (a) => { slow(a, true); a.k = await a.key('z', a.t.shown().rev); a.r = await a.t.session.play(waits('line 1', ['l'], 60000)); slow(a, false); await a.t.session.settled(); a.k2 = await a.key('l', a.t.shown().rev); await a.until(() => a.has(/^line \d$/), 'its row'); },
};
/** a hub that waits long for its wrapper: what ends a plan here is the wrapper */
const patient = { hub: (o) => HUB.create({ ...o, keysMs: 20000 }) };
const STALE = 'if (stale() && !W.failed(playing, view(), held.size, readTo)) {', SRC = path.join(path.dirname(WRAPPER), '..', '..', 'src'), place = (w, name) => anchored(w, `require('${name}')`, `require(${J(require.resolve(name))})`, `where ${name} stands`), hasty = path.join(ROOT, 'hasty-wrapper.js'); let code = fs.readFileSync(WRAPPER, 'utf8');
code = anchored(code, "const SRC = path.join(__dirname, '..', '..', 'src')", `const SRC = ${J(SRC)}`, 'its folder'); code = anchored(code, 'v = W.look(p, view(), held.size, now(), readTo);', 'v = W.look(p, view(), held.size, now());', 'the clock alone');
code = anchored(code, 'playTimer = setTimeout(() => afterLook(play), ms);', 'playTimer = setTimeout(play, ms);', 'nothing is read first'); code = anchored(code, STALE, 'if (false) {', 'nor again'); fs.writeFileSync(hasty, place(place(code, 'node-pty'), '@xterm/headless'));
/** a copy of the wrapper that can be held in the middle of a look, where its suite says so; `edits` = one rule taken away */
const caught = (name, ...edits) => {
  const file = path.join(ROOT, `${name}-wrapper.js`), look = 'setImmediate(() => { const quiet = came'; let w = anchored(fs.readFileSync(WRAPPER, 'utf8'), "const SRC = path.join(__dirname, '..', '..', 'src')", `const SRC = ${J(SRC)}`, 'its folder');
  w = anchored(w, look, look.replace('{ const quiet', "{ const f = `${journalFile}.caught`, wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); if (fs.existsSync(`${journalFile}.slow`)) wait(300); let when = ''; try { when = fs.readFileSync(f, 'utf8'); } catch { } if (when && !fs.existsSync(`${f}.in`) && (when === 'any' || (when === 'asked' ? inbox.length && asked >= inbox[0].at : playing && !held.size))) { fs.writeFileSync(`${f}.in`, ''); while (fs.existsSync(f)) wait(10); } const quiet"), 'held in a look');
  for (const [from, to, why] of edits) w = anchored(w, from, to, why); fs.writeFileSync(file, place(place(w, 'node-pty'), '@xterm/headless')); return { ...patient, wrapper: file };
};
/** …it says by a file that a change is held back */
const OWED = ["if (!all && process.stdout.writableLength > 65536) { owed ||= now();", "if (!all && process.stdout.writableLength > 65536) { owed ||= now(); fs.writeFileSync(`${journalFile}.owed`, '');", 'a change is held back'];
/** a machine with little time: a piece is on the screen before the next one is asked for · fewer looks before it is said that there is no time for one · a longer silence behind a flood */
const LITTLE = ['try { term.write(bytes, read); }', 'try { term.write(bytes, read); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3); }', 'one piece after the other'];
const LONGER = ['FULL_MS = 200', 'FULL_MS = 2000', 'a longer silence'], FEWER = [['READ_MS = 1000,', 'READ_MS = 300,', 'a shorter second'], ['again++ < 10', 'again++ < 3', 'three looks']];

console.log('① to ⑥ side by side');
await Promise.all([
  world('dense', async (a) => {
    a.write('d'); await a.until(() => a.has(/^dense \d{2}$/), 'it prints'); const r = await a.t.session.play(waits('never', [], 300)), k = await a.key('s'); await a.until(() => a.has(/^stopped$/), 'it stops');
    ok(r.state === 'stopped' && ['unread', 'then'].includes(r.why) && k.type === 'pressed', `a row every millisecond: a plan whose words never come ends in its time (${r.why}), and a key goes in`, [r.state, r.why, k]);
  }, patient),
  world('flood', async (a) => {
    a.write('f'); await a.until(() => a.t.shown().rows.some((x) => /^flood \d/.test(x)), 'its first rows'); const was = a.t.shown().rev; await a.until(() => a.t.shown().rev > was + 3, 'more of them'); ok(a.t.shown().rev > was + 3, 'the screen of a flood is seen while it runs', [was, a.t.shown().rev]); const r = await a.t.session.play(waits('never', [], 300)), k = await a.key('s'); await a.until(() => a.has(/^stopped$/), 'it stops');
    ok(r.state === 'stopped' && ['unread', 'then'].includes(r.why) && k.type === 'pressed', `megabytes without a pause: the plan ends (${r.why}), and a key goes in`, [r.state, r.why, k]); await a.until(() => a.t.session.keys('l').then((x) => x.type === 'pressed'), 'a key'); await a.until(() => a.has(/^line \d+$/), 'it goes on'); ok(a.has(/^line \d+$/), 'and behind it everything is as before');
  }, patient),
  world('unwatched', async (a) => {
    a.t.leaves(); const r = await a.t.session.play(waits('line 1', ['l'], 4000)); ok(r.state === 'done' && r.wrote === 1, 'nobody looks at the screen: a plan plays to its end all the same', r);
    a.write('h'); await a.sleep(300); const from = Date.now(), q = await a.t.session.play(waits('never', [], 300)), ms = Date.now() - from, k = await a.key('s'); ok(q.state === 'stopped' && ['unread', 'then'].includes(q.why) && q.step === 1 && q.wrote === 0 && k.type === 'pressed', `nobody looks, and the program prints faster than it is read: its plan ends (${q.why}, ${ms} ms; «then» where all was read for a moment, and it was not there), and a key goes in`, [q, k]);
  }, patient),
  world('still', async (a) => {
    a.t.still(true); a.t.raw(`\n${J({ type: 'keys', id: 'm1', bytes: 'm' })}\n`); for (const end = Date.now() + 15000; Date.now() < end && !wrote(a.t.journal, 30);) await a.sleep(50); const none = a.came('Note').length, all = wrote(a.t.journal, 30); a.t.still(false);
    await a.until(() => a.came('Note').length === 30, 'all of them'); ok(all && none < 30 && J(a.came('Note').map((c) => c.body.i)) === J(Array.from({ length: 30 }, (_, i) => i + 1)) && !a.lines('missing').length, 'six megabytes for a hub that stands still: the program goes on, and every call is there when it moves again', [all, none, a.came('Note').length]);
    a.t.leaves(); await a.t.session.settled(); await a.sleep(200); a.t.still(true); for (const [k, to] of [['m2', 60], ['m3', 90]]) { a.t.raw(`\n${J({ type: 'keys', id: k, bytes: 'm' })}\n`); for (const end = Date.now() + 15000; Date.now() < end && !wrote(a.t.journal, to);) await a.sleep(50); }
    ok(wrote(a.t.journal, 90), 'it goes on past every bound'); a.t.still(false);   // nobody looks, so no screen says up to which number it has come: the wrapper itself does
    await a.until(() => a.came('Note').some((c) => c.body.i === 90), 'the last one'); await a.t.session.settled(); const is = a.came('Note').slice(30).map((c) => c.body.i), miss = a.lines('missing').reduce((n, o) => n + o.to - o.from + 1, 0);
    ok(is.every((x, k) => !k || x > is[k - 1]) && is.length + miss >= 60, `twelve more: ${is.length} are there, once and in order, the last one too, the lost lines are named (${miss})`, [is, miss]); const k = await a.key('l'); ok(k.type === 'pressed', 'and a key goes in', k);
  }, { loses: true }),
  world('seen', async (a) => {
    const first = a.t.shown().rev; a.write('l'); await a.until(() => a.has(/^line 1$/), 'another screen'); const soon = await a.key('l', first); await a.until(() => a.has(/^line 2$/), 'its row'); await a.sleep(3300);
    const now = a.t.shown().rev, late = await a.key('l', first), right = await a.key('l', now); await a.until(() => a.has(/^line 3$/), 'its row'); await a.sleep(200); ok(soon.type === 'pressed' && now > first && late.code === 'old-screen' && right.type === 'pressed' && !a.has(/^line 4$/), 'a key on the screen of a moment ago goes in; on one that was replaced long ago it does not; on the one that stands it does, however long that stands', [soon, late, right]);
  }),
  world('title', async (a) => {
    const old = a.t.shown().rev; a.write('t'); await a.until(() => a.lines('pressed').length === 1, 'it is pressed'); await a.sleep(3500); const one = await a.key('l', old); await a.until(() => a.has(/^line 1$/), 'its row'); const two = await a.key('l', old);
    ok(a.t.shown().rev > old && one.type === 'pressed' && two.type === 'pressed', 'a program that says a word and changes no letter: the screen stands on, and two keys in one go are both pressed on it', [one, two]);
  }),
  world('away', async (a) => {
    a.t.still(true); a.t.raw(`\n${J({ type: 'keys', id: 'm1', bytes: 'ml' })}\n`); for (const end = Date.now() + 15000; Date.now() < end && !wrote(a.t.journal, 30);) await a.sleep(50); ok(wrote(a.t.journal, 30), 'a hub that stands still stops nobody'); a.t.leaves(); await a.sleep(3300); a.t.still(false); await a.until(() => a.came('Note').length === 30, 'all of them'); a.t.looks(); await a.until(() => a.t.shown(), 'a whole screen');
    const k = await a.key('l', a.t.shown().rev); ok(k.type === 'pressed', 'who looked away while a change of the screen waited for the hub, and looks again: a key on the new screen goes in', k);
  }),
  world('slept', async (a) => {
    await slept(a); ok(a.r.state === 'done', 'its words came while the wrapper stood still, longer than the step may take: they are read before the time is over', a.r);
  }),
  world('slept-key', async (a) => {
    const old = a.t.shown().rev; a.write('p'); await a.until(() => a.lines('pressed').length === 1, 'it is pressed'); a.stop('SIGSTOP'); await a.sleep(3600); const p = a.key('l', old); await a.sleep(50); a.stop('SIGCONT'); const k = await p; ok(k.code === 'old-screen', 'a key pressed on the screen of before is not pressed on the one that came meanwhile', k);
  }),
  world('order', async (a) => {
    let looked = false, end = 0, last = 0; const at = (f) => a.t.told.findLastIndex(f);
    for (let k = 0; k < 3 && !looked; k++) { a.write('c'); await a.until(() => a.came('Ask').length === k + 1, 'the held call'); a.stop('SIGSTOP'); await a.sleep(2200); looked = a.came('Last').length === k; a.stop('SIGCONT'); await a.until(() => a.came('Last').length === k + 1, 'the next call'); end = at((o) => o.type === 'call-end' && o.by === 'program'); last = at((o) => o.type === 'call' && o.name === 'Last'); }
    ok(looked && end > 0 && last > end, 'a held call that was broken off, and the next one, found together: their order stays', [looked, end, last]);
  }),
  world('calls', async (a) => {
    let looked = false, r = null; for (let k = 1; k < 4 && !looked; k++) { a.write('w'); await a.until(() => a.came('Short').length === k, 'the held call'); const n = a.lines('play').length, p = a.t.session.play([{ stands: [{ calls: 0 }, { nowhere: `other ${k}`, how: 'is' }], write: ['l'], then: [{ row: { end: 1 }, begins: 'line' }], ms: 3000 }]); await a.until(() => a.lines('play').length > n, 'it plays'); a.stop('SIGSTOP'); await a.sleep(2800); looked = a.lines('play').length === n + 1; a.stop('SIGCONT'); r = await p; }
    ok(looked && r.state === 'stopped' && r.why === 'stands' && r.wrote === 0 && a.lines('call-end').every((o) => o.by === 'time') && !a.has(/^line/), 'a call whose time ended while the wrapper stood still: the plan that waited for it meets the screen that stands now', [looked, r, a.lines('call-end')]);
  }),
  world('taken', async (a) => {
    fs.unlinkSync(a.t.journal); a.write('m'); await a.until(() => a.came('Note').length === 30, 'all of them'); await a.until(() => a.has(/^made 30$/), 'its row'); await a.sleep(100); const files = fs.readdirSync(path.dirname(a.t.journal)).filter((f) => f.startsWith(path.basename(a.t.journal)));
    ok(!files.length && /taken away/.test(fs.readFileSync(path.join(a.ROOT, 'interactive-wrapper.log'), 'utf8')), 'a journal that was taken away is not made again, and what the program calls is still heard', files);
    a.t.raw(`\n${J({ type: 'file', name: `${path.basename(a.t.journal)}.ask-none`, id: 'p9' })}\n${J({ type: 'file', name: `${path.basename(a.t.journal)}.ask-none`, call: 5 })}\n${J({ type: 'file', name: 'another.file', id: 'p8' })}\n`); await a.until(() => a.lines('refused').length === 3, 'three refusals'); ok(J(a.lines('refused').map((o) => [o.id ?? o.call, o.code])) === J([['p9', 'no-file'], [5, 'no-file'], ['p8', 'no-file']]), 'a big frame whose file is not there is refused, and it is said whose it was', a.lines('refused'));
  }),
  world('rewrites', async (a) => {
    const log = () => fs.readFileSync(path.join(a.ROOT, 'interactive-wrapper.log'), 'utf8').split('\n').filter((l) => /could not be rewritten/.test(l)), stands = `${a.t.journal}.${JSON.parse(fs.readFileSync(a.t.meta, 'utf8')).pid}.tmp`; fs.mkdirSync(stands);   // where the new file would be written stands a folder
    a.write('m'); await a.until(() => a.came('Note').length === 30, 'all of them'); await a.sleep(2300); const lacks = !wrote(a.t.journal, 30); fs.rmdirSync(stands); for (const end = Date.now() + 8000; Date.now() < end && !wrote(a.t.journal, 30);) await a.sleep(20);
    const lines = fs.readFileSync(a.t.journal, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((o) => o.type === 'call').map((o) => o.body.i); ok(lacks && J(lines) === J(Array.from({ length: 30 }, (_, i) => i + 1)) && log().length === 1, 'a journal that cannot be written for a while: the calls are heard all the same, it is tried again until it stands, whole, and the log says it once', [lacks, lines, log()]);
  }),
  world('caught', async (a) => { await LATER.key(a); ok(a.k.code === 'old-screen', 'it stood still in the middle of a look, and the program printed meanwhile: what it had looked at before is not taken for the screen of now, and the key of before does not go in', a.k); }, caught('caught')),
  world('caught-own', async (a) => { await LATER.own(a); ok(a.k.code === 'old-screen', 'the same in the look the key itself waited for: a look that has grown old is taken again', a.k); }, caught('caught-own')),
  world('caught-plan', async (a) => { await LATER.plan(a); ok(a.r.state === 'stopped' && a.r.why === 'stands' && a.r.wrote === 0, 'and in the look of a plan: it looks again, one row differs, nothing is pressed', a.r); }, caught('caught-plan')),
  world('red-caught', async (a) => { await LATER.key(a); ok(a.k.type === 'pressed', 'RED: a look noted by the clock at its end: the screen of before was there «a moment ago», and its key goes in', a.k); }, caught('red-caught', ['readTo = Math.max(readTo, asked)', 'readTo = now()', 'the clock at the end of a look'])),
  world('red-own', async (a) => { await LATER.own(a); ok(a.k.type === 'pressed', 'RED: an old look is as good as a new one: the key goes in on a screen nobody has looked at', a.k); }, caught('red-own', ['readTo < at || stale()', 'readTo < at', 'an old look for a key'])),
  world('red-plan', async (a) => { await LATER.plan(a); ok(a.r.wrote === 1, 'RED: …and the plan presses on it', a.r); }, caught('red-plan', [STALE, 'if (false) {', 'an old look for a plan'])),
  world('pieces', async (a) => { await LATER.pieces(a); ok(a.r.state === 'stopped' && a.r.why === 'stands' && a.r.step === 2 && a.r.wrote === 0, 'what it printed meanwhile comes in many pieces: the plan judges nothing before the last one is read', a.r); }, caught('pieces', LITTLE)),
  world('red-pieces', async (a) => { await LATER.pieces(a); ok(a.r.wrote === 1, 'RED: all that was read is all there is: the plan presses between two pieces', a.r); }, caught('red-pieces', LITTLE, ['shownTo = before; lookForMarks();', 'shownTo = readTo = Math.max(readTo, before); clear = true; lookForMarks(); if (playing) play();', 'a look by what was read'])),
  world('untold', async (a) => { await LATER.untold(a); ok(a.k.code === 'old-screen', 'the hub reads nothing, so it has not heard that the screen was replaced long ago: a key of that screen does not go in', a.k); }, caught('untold', OWED)),
  world('red-untold', async (a) => { await LATER.untold(a); ok(a.k.type === 'pressed', 'RED: the age of a change counted from when it was first held back: the key goes in', a.k); }, caught('red-untold', OWED, ['(now() - (changing ? stoodTo : clear ? now() : Math.max(readTo, shownTo)) < OLD_MS || (clear && !W.changeOf(told, { rev: told.rev + 1, ...view() })))', '!(owed && now() - owed > OLD_MS)', 'counted from when it was held back'])),
  world('slow', async (a) => { await LATER.slow(a); ok(a.k.code === 'old-screen' && a.r.state === 'stopped' && a.r.why === 'unread' && a.r.wrote === 0 && a.k2.type === 'pressed', 'every look is old before it is over: neither a key nor a plan goes in, each is told so; and once there is time again a key does', [a.k, a.r, a.k2]); }, caught('slow', ...FEWER)),
  world('red-slow', async (a) => { await LATER.slow(a); ok(a.k.type === 'pressed' && a.r.wrote === 1, 'RED: after some old looks it presses all the same', [a.k, a.r]); }, caught('red-slow', ...FEWER, ["      if (ask.type === 'keys') {", '      if (false) {', 'a key goes in after its second'], ["if (again++ < 3) lookIn(0); else breakOff('unread'); return; }", 'if (again++ < 3) { lookIn(0); return; } }', 'after so many an old look is good enough'])),
  world('bye', async (a) => { await LATER.bye(a); ok(a.r.state === 'done' && a.r.wrote === 1, 'a plan that ends its program: its last words are judged before it is said that it ended', a.r); }, caught('bye')),
  world('red-bye', async (a) => { await LATER.bye(a); ok(a.r.state === 'stopped' && a.r.why === 'ended', 'RED: …it is said to have been cut off', a.r); }, caught('red-bye', ['if (playing) { clear = true; readTo = now(); play(); } if (playing)', 'if (playing)', 'the last words are not judged'])),
  world('full', async (a) => { await LATER.full(a); ok(a.r.state === 'stopped' && a.r.step === 2 && a.r.why === 'stands' && a.r.wrote === 1, 'it printed more than a terminal holds: whoever is stopped by that goes on a moment later, and the plan waits for it', a.r); }, caught('full', LONGER)),
  world('red-full', async (a) => { await LATER.full(a); ok(a.r.wrote === 2, 'RED: a short silence is the end of it: the plan presses before the question is there', a.r); }, caught('red-full', LONGER, ['heap >= FULL ? FULL_MS : QUIET_MS', 'QUIET_MS', 'the same silence behind a flood'])),
  world('four', async (a) => { await LATER.four(a); ok(a.k.every((k) => k.type === 'pressed'), 'four keys in a flood, one behind the other: none waits for a pause that does not come', a.k); }, patient),
  world('red-four', async (a) => { await LATER.four(a); ok(a.k.some((k) => k.code === 'old-screen'), 'RED: each waits a second of its own, and the last ones are too late', a.k); }, caught('red-four', ['run() - vain >= FLOW_MS', 'run() - inbox[0].from >= READ_MS', 'a second for each'])),
  world('red', async (a) => { await slept(a); ok(a.r.state === 'stopped' && a.r.why === 'then', 'RED: a wrapper whose clock alone ends the time stops the plan whose words are there', a.r); }, { wrapper: hasty }),
]);
console.log(`  (${Date.now() - T0} ms)`);
report();
