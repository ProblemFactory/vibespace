// THE WRAPPER OF AN INTERACTIVE CONVERSATION ON A BAD DAY: WHAT THREE SUITES SHARE (row B-1c52: test-interactive-strain, a program that floods and a hub or a wrapper
// that stands still; test-interactive-looks, a wrapper held in the middle of a look at its terminal; test-interactive-road, the rows its start asked for). The program behind it is a small script that prints, waits and
// calls on a key; `caught` = a copy of the wrapper that can be held, with one rule taken away for a red. No program of a vendor is started.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, endScratchAtExit, scratchDir } from '../scratch.mjs';
import { openBench } from './interactive-bench.mjs';
import { WRAPPER, wrapped } from './interactive-wrapped.mjs';
const require = createRequire(import.meta.url), HUB = require('../../src/server/interactive-session.js'), J = JSON.stringify;
/** so many scenes at a time, in their order (the longest stand first): each is two processes that may work without a pause, and a hub's half. More than the machine has processors for would try the machine and not the wrapper: eight at the most, three on four processors */
export const AT_ONCE = Math.max(2, Math.min(8, os.availableParallelism() - 1));
export async function inGroups(scenes, at = AT_ONCE) { const waiting = [...scenes]; await Promise.all(Array.from({ length: at }, async () => { for (let go; (go = waiting.shift());) await go(); })); }
/** the parts, over a scratch folder of the suite `tag`; `ok` = its checker */
export function badDay(tag, ok) {
const ROOT = scratchDir(tag); endScratchAtExit(ROOT);
const program = path.join(ROOT, 'program.mjs'); fs.writeFileSync(program, `import http from 'node:http'; import fs from 'node:fs';
const door = process.argv[2], T = process.env.VIBESPACE_INTERACTIVE_TOKEN, say = (l) => process.stdout.write(l + '\\r\\n'); process.stdin.setRawMode(true); const done = (f) => fs.writeFileSync(f, ''); let made = 0, timer = null, flood = false;
const call = (name, o, done = () => {}) => { const body = JSON.stringify(o), q = http.request(door + '/call/' + name, { method: 'POST', headers: { authorization: 'Bearer ' + T, 'content-length': Buffer.byteLength(body) } }, (s) => { s.resume(); s.on('end', done); }); q.on('error', () => {}); q.end(body); return q; };
const noted = (o) => new Promise((r) => call('Note', o, r)), CHUNK = ('x'.repeat(100) + '\\r\\n').repeat(640);
const DO = {
  l: () => say('line ' + ++made), p: () => { done('got'); setTimeout(() => { say('printed'); done('went'); }, 1500); }, t: () => process.stdout.write('\\x1b]0;made title\\x07'), w: () => { const n = ++made; call('Short', {}); setTimeout(() => { say('other ' + n); done('other' + n); }, 2000); },
  d: () => { timer = setInterval(() => say('dense ' + ++made), 1); }, f: () => { flood = true; const go = () => { if (!flood) return; process.stdout.write(CHUNK + 'flood ' + ++made + '\\r\\n'); setImmediate(go); }; go(); }, s: () => { clearInterval(timer); flood = false; say('stopped'); },
  m: async () => { for (let i = 0; i < 30; i++) await noted({ i: ++made, text: 'x'.repeat(200 * 1024) }); say('made ' + made); },
  g: () => { const t = setInterval(() => { if (!fs.existsSync('go')) return; clearInterval(t); say('printed'); fs.writeFileSync('went', ''); }, 10); }, o: () => call('Ask', {}),   // it prints when it is told to by a file, whatever its terminal does
  b: () => { const t = setInterval(() => { if (!fs.existsSync('go')) return; clearInterval(t); say(('y'.repeat(230) + '\\r\\n').repeat(40) + 'other'); fs.writeFileSync('went', ''); }, 10); }, z: () => {}, x: () => { fs.writeFileSync('armed', ''); const t = setInterval(() => { if (!fs.existsSync('go')) return; clearInterval(t); say('bye'); process.exit(0); }, 10); },
  v: () => { say(('y'.repeat(230) + '\\r\\n').repeat(440) + 'flooded'); const t = setInterval(() => { if (!fs.existsSync('go')) return; clearInterval(t); say('tail'); setTimeout(() => say('other'), 2000); }, 10); },
  u: () => { const Y = ('y'.repeat(230) + '\\r\\n').repeat(440), next = [['on', Y + 'flooded'], ['go', 'tail'], ['ask', 'other']]; say(Y + 'half'); const t = setInterval(() => { if (!fs.existsSync(next[0][0])) return; say(next.shift()[1]); if (!next.length) clearInterval(t); }, 10); },   // two floods with a pause between them, a small piece, its question: each when a file says so (the wrapper looks again for a plan after a second at the latest, so the question waits for two) · b: nine thousand letters: a terminal holds them (some twelve), and gives them in three pieces; v: far more than one holds; once all of that is read, a small piece, and a while later its question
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
/** WHAT THE PROGRAM SAYS BY A FILE: 'got' = it has the letter, 'went' = it has printed. «pressed» is said when a key is handed over, and a worker thread of node-pty writes it a moment later: a wrapper that is stopped at that word has given its program nothing */
const says = (a, f) => fs.existsSync(path.join(a.PROJ, f)), hears = (a, f, what) => a.until(() => says(a, f), what);
/** a plan is under way, its words come while the wrapper stands still, longer than its step may take → how it ends */
const slept = async (a) => { const p = a.t.session.play(waits('printed', ['p'], 1400)); await hears(a, 'got', 'the program has the letter'); a.stop('SIGSTOP'); await a.sleep(2400); await hears(a, 'went', 'it has printed'); a.stop('SIGCONT'); a.r = await p; };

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
  /** it prints more than a terminal holds, a moment later a last small piece of it, stops for a while, and asks. The much itself is read in one go (LONGER), till a file says that all of it is read, its last line end too */
  full: async (a) => { const p = a.t.session.play([...waits('ready', ['v'], 9000).map((s) => ({ ...s, then: [{ nowhere: 'ready', how: 'is' }] })), { stands: [{ nowhere: 'other', how: 'is' }], write: ['l'], then: [{ row: { end: 1 }, begins: 'line' }], ms: 300 }]); await a.until(() => { const s = a.t.shown(), at = s ? s.rows.lastIndexOf('flooded') : -1; return at >= 0 && s.cursor.y > at; }, 'all of it is read'); fs.writeFileSync(`${a.t.journal}.whole`, ''); fs.writeFileSync(path.join(a.PROJ, 'go'), ''); a.r = await p; },
  /** …the same, and the much has a pause in the middle, as one has that this wrapper is slow to draw: what comes behind that pause is no end of it */
  halves: async (a) => { const { PROJ, t: { journal } } = a, file = (f) => fs.writeFileSync(path.join(PROJ, f), ''), stands = (row) => a.until(() => { const s = a.t.shown(), at = s ? s.rows.lastIndexOf(row) : -1; return at >= 0 && s.cursor.y > at; }, `«${row}» is read`), p = a.t.session.play([...waits('ready', ['u'], 9000).map((s) => ({ ...s, then: [{ nowhere: 'ready', how: 'is' }, { nowhere: 'half', how: 'is' }] })), { stands: [{ nowhere: 'other', how: 'is' }], write: ['l'], then: [{ row: { end: 1 }, begins: 'line' }], ms: 300 }]);
    await stands('half'); fs.writeFileSync(`${journal}.pause`, ''); file('on'); await stands('flooded'); fs.writeFileSync(`${journal}.whole`, ''); file('go'); await a.until(() => a.t.shown()?.rows.includes('tail'), 'its last piece'); await Promise.race([p, a.sleep(2000)]); file('ask'); a.r = await p; },
  /** a row the start asked for goes just as the hub says hello for the second time (it had no answer to the first one in time), and nobody has looked for that row since */
  row: async (a) => { const { journal } = a.t, its = () => a.lines('line').filter((l) => l.name === 'made'), looks = () => { try { return fs.statSync(`${journal}.looked`).size; } catch { return 0; } }, hello = async () => { const n = a.lines('now').length; a.t.session.hello(); await a.until(() => a.lines('now').length > n, 'its answer to a hello'); };
    a.write('l'); await a.until(() => its().some((l) => l.text === 'line 1'), 'its row is told'); fs.writeFileSync(`${journal}.wait`, ''); a.write('l'); await a.until(() => a.has(/^line 2$/), 'another row stands there'); await hello(); const n = looks(); fs.unlinkSync(`${journal}.wait`); await a.until(() => looks() > n, 'it looked for the row'); await hello(); a.k = its().at(-1).text; },
  /** …and the word of it is lost on the way */
  lost: async (a) => { a.write('l'); await a.until(() => a.lines('line').some((l) => l.name === 'made' && l.text === 'line 1'), 'its row is told'); a.k = a.lines('line').at(-1).text; },
  /** four keys of a page in a flood, one behind the other as its door sends them, all pressed on the screen of now */
  four: async (a) => { a.write('f'); await a.until(() => a.t.shown().rows.some((x) => /^flood \d/.test(x)), 'its first rows'); await a.sleep(1000); const seen = a.t.shown().rev; a.k = []; for (let i = 0; i < 4; i++) a.k.push(await a.key('z', seen)); await a.key('s'); await a.until(() => a.has(/^stopped$/), 'it stops'); },
  /** every look takes longer than a look may be old (a machine that has no time for it): a key, then a plan; then it has time again */
  slow: async (a) => { slow(a, true); a.k = await a.key('z', a.t.shown().rev); a.kn = await a.t.session.keys('z', { now: true }); a.r = await a.t.session.play(waits('line 1', ['l'], 60000)); slow(a, false); await a.t.session.settled(); a.k2 = await a.key('l', a.t.shown().rev); await a.until(() => a.has(/^line \d$/), 'its row'); },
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
const LONGER = [['FULL_MS = 200', 'FULL_MS = 5000', 'a longer silence'], ['setTimeout(look, quiet)', 'setTimeout(look, Math.min(quiet, 200))', 'a look that waits wakes as soon as ever: it asks again how long the silence has to be'],
  // …and what comes as one print is read as one: a machine that is slow to draw it reads it with pauses of its own (more than ten milliseconds: a hosted machine, and ours at loads of 63 and 83, 12-29). One of them is taken for the pause before its last piece, and the scene's own small piece for a print of its own
  ['if (came - before > 2 * QUIET_MS) {', 'if (came - before > 2 * QUIET_MS && (fs.existsSync(`${journalFile}.whole`) || (fs.existsSync(`${journalFile}.pause`) && (fs.unlinkSync(`${journalFile}.pause`), true)))) {', 'the flood is read in one go, but for the one pause that a file asks for']],
  ROWS = [['const rest = lineAt + 200 - now();', 'const rest = fs.existsSync(`${journalFile}.wait`) ? 50 : 0;', 'a row is looked for when a file lets it'], ['lineAt = now(); const { rows } = view();', "lineAt = now(); fs.appendFileSync(`${journalFile}.looked`, '.'); const { rows } = view();", 'it says that it looked']], ASKED = { more: { lines: [{ name: 'made', begins: ['line 1'], last: 1 }] } }, FEWER = [['READ_MS = 1000,', 'READ_MS = 300,', 'a shorter second'], ['again++ < 10', 'again++ < 3', 'three looks']];
/** A PROGRAM THAT PRINTS FASTER THAN IT IS READ, on any machine: of its flood nothing is read until so much lies unread that the program is stopped, which a file says (`full`). From then on each piece takes the wrapper 24 ms, none is longer than 4096 letters (where a machine has no time a terminal
 *  gives five times that in one), and between two of them the wrapper hears what the hub says (else, where a moment went by behind each, it read them all first). A megabyte lies there then, and takes it six seconds at the least: so long nothing hangs on whether the program gets its turn. And no look has failed since the last whole one: one that did, as the flood began, would tell the frames that it prints on · less lies there · a plan over its time waits a shorter while */
const SLOWLY = [['const read = () => { run();', 'const read = () => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 24); run();', 'it reads slowly'], ['{ paused = true; child.pause(); }', "{ paused = true; if (!fs.existsSync(`${journalFile}.full`)) { vain = null; fs.writeFileSync(`${journalFile}.full`, ''); } child.pause(); }", 'it says when the program is stopped'],
  ['child.onData((d) => onBytes(Buffer.isBuffer(d) ? d : Buffer.from(d)));', 'child.onData((d) => { const all = Buffer.isBuffer(d) ? d : Buffer.from(d); for (let i = 0; i < all.length; i += 4096) onBytes(all.subarray(i, i + 4096)); });', 'no piece is longer'], ['try { term.write(bytes, read); }', 'try { if (LIES.push([bytes, read]) === 1) next(); }', 'one piece after the other'],
  ['function onBytes(bytes) {', "const LIES = [], still = () => waiting > 8192 && !fs.existsSync(`${journalFile}.full`), next = () => { if (still()) { setTimeout(next, 10); return; } const [bytes, read] = LIES[0]; term.write(bytes, () => { read(); LIES.shift(); if (LIES.length) setImmediate(next); }); };\nfunction onBytes(bytes) {", 'it stands still until the program is stopped']];
const LESS = ['waiting > MB', 'waiting > 262144', 'less lies unread'], SOONER = ['FLOOD_MS = 3000', 'FLOOD_MS = 600', 'a shorter while'], full = (a) => a.until(() => fs.existsSync(`${a.t.journal}.full`), 'so much lies unread that the program is stopped');
return { ROOT, world, waits, wrote, says, hears, slept, LATER, patient, hasty, caught, STALE, OWED, LITTLE, LONGER, ROWS, ASKED, FEWER, SLOWLY, LESS, SOONER, full };
}
