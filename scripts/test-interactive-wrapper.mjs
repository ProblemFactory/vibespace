#!/usr/bin/env node
// THE WRAPPER OF AN INTERACTIVE CONVERSATION, AND THE HUB'S HALF OF IT (data/bin/interactive-wrapper.js, src/server/interactive-session.js; row
// B-1c52: the third mode, Chat (interactive)). The stand-in for Claude Code runs behind the real wrapper, and what is judged is what a hub
// hears. No program of a vendor is started.
//   ① every recorded scene of the first lot (the second: test-interactive-more-wrapped) plays through the wrapper as recorded: its screens put together from a snapshot and changes, its calls, its words
//   ② nobody listens for a while, then a new hub comes: the same screen, no call and no end of a plan lost, from the journal or, where that
//     cannot be read, from the wrapper itself; so it is where the first hub read the wrapper's first words late
//   ③ a plan: typed and sent while the answer still comes; stopped where one letter differs, nothing pressed to clean up; halted
//   ④ the size is ours; keys only when no plan plays; a frame nobody knows is refused by its name; no row and no key in its log; a row the start asked
//     for is told once; an Esc and the next key lie far enough apart to be two keys
//   ⑤ the end of the program, in the middle of a plan too, and of the wrapper, which takes its program with it
//   ⑥ RED: a hub that does not fetch the lines it missed
// The door for the calls and the journal are test-interactive-calls' part.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, endScratchAtExit, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { openBench } from './lib/interactive-bench.mjs';
import { cleaner, readTimeline } from './lib/interactive-timeline.mjs';
import { wrapped } from './lib/interactive-wrapped.mjs';
import { FIXTURES, MORE, RECORDED, playScene } from './interactive-scenes.mjs';
import { SIGNS } from './interactive-scenes/widths.mjs';
const require = createRequire(import.meta.url), W = require('../src/interactive-words.js');
const { ok, report } = checker({ whole: true }), ROOT = scratchDir('interactive-wrapper'); endScratchAtExit(ROOT);
const PACE = 0.1, T0 = Date.now(), parts = [], part = (n) => parts.push(`${n} ${Date.now() - T0}`), left = (l) => (l.length ? l.join('\n      ') : '');
const BOX = '$\u00a0 ';   // what the program sets before the first letter of its box

console.log('① every recorded scene of the first lot through the wrapper');
const NOT = { widths: 'the recording’s terminal counted other cells than the program, ours counts as the program does: below', calls: 'the door of the wrapper refuses no call that has the token, nor breaks one off', 'ends-hup': 'a signal to the program itself', 'ends-term': 'the same' };
const names = Object.keys(RECORDED).filter((n) => !NOT[n] && !MORE.includes(n)), waiting = [...names];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let name; (name = waiting.shift());) {
    const began = Date.now(), p = await playScene(name, { root: path.join(ROOT, name), pace: PACE, terminal: wrapped() });
    ok(!p.faults.length && !p.differs.length, `${name}: ${p.played.screens.length} screens as recorded (${Date.now() - began} ms)`, left([...p.faults, ...p.differs]));
  }
}));
{ const p = await playScene('widths', { root: path.join(ROOT, 'widths'), pace: PACE, terminal: wrapped() }), typed = `${BOX}Z${SIGNS.map((s) => `${s}Z`).join('')}`.normalize('NFC'), row = p.played.screens[0].rows.find((r) => r.startsWith(BOX)); ok(!p.faults.length && row === typed, 'widths: every sign stands in the row as it was typed, none cut and no blank between', left([...p.faults, row, typed])); }
part('①'); for (const [n, why] of Object.entries(NOT)) console.log(`  · ${n} is played on the bench’s own terminal alone: ${why}`);

/** one conversation of our own behind the wrapper; nothing goes wrong beside it */
async function world(name, scene, drive, { faults = null, ...how } = {}) {
  const root = path.join(ROOT, name); fs.mkdirSync(root, { recursive: true });
  const a = await openBench({ root, scene, knobs: { pace: PACE, ...(faults ? { faults } : {}) }, terminal: wrapped(how) }); a.t = a.terminal; a.log = () => fs.readFileSync(path.join(root, 'interactive-wrapper.log'), 'utf8');
  try { await drive(a); } catch (e) { a.faults.push(`${name} broke: ${e.stack}`); } finally { await a.end(); }
  ok(a.faults.length === 0, `${name}: nothing went wrong beside it`, left(a.faults)); return a;
}
const ASK = { model: ({ u }) => { const m = /go (\w)$/.exec(u); return m ? [{ tool: 'Bash', input: { command: `touch t${m[1]}.txt && echo ran-${m[1]}`, description: 'Make it' } }] : null; } };
const saying = (text) => [{ stands: [{ cursor: { end: 0 } }, { row: { up: 0 }, is: '$' }], write: [`\x1b[200~${text}\x1b[201~`], then: [{ typed: text, head: BOX }], ms: 4000 }, { stands: [{ typed: text, head: BOX }], write: ['\r'], then: [{ row: { up: 0 }, is: '$' }], ms: 4000 }];

console.log('② nobody listens, then a new hub');
/** «go Y» is typed; from then on nobody reads what the wrapper says; its question comes; a new hub that has heard as much as the old one */
async function unheard(a) {
  a.onCall('PermissionRequest', () => a.HOLD); await a.ready(); a.write('go Y'); await a.rest(); const heard = a.t.session.state().heard; a.t.deaf(true); a.t.raw(`\n${JSON.stringify({ type: 'keys', id: 'lost', bytes: '\r' })}\n`);
  await a.until(() => a.asked().length === 1, 'the model is asked'); for (const end = Date.now() + 5000; Date.now() < end && !((a.side() || {}).hooks === 1);) await a.sleep(5); await a.sleep(300);
  a.unheard = a.came('PermissionRequest').length; a.t.deaf(false); const greeted = a.greeted = a.t.told.filter((o) => o.type === 'now').length; a.t.again(heard); await a.until(() => a.t.told.filter((o) => o.type === 'now').length > greeted, 'the wrapper’s answer to a new hub'); a.now = a.t.told.filter((o) => o.type === 'now').pop();
}
/** a call that begins a moment behind the last letter and is heard late: whoever judges by the bytes alone is at rest before it is known (first try of a whole run, 12-28: the scene «late» at load 63, behind a No in the terminal, as here). `hold` = who lets it through, and when */
const lateHub = (hold, name = 'Interrupt') => (o) => create({ ...o, told: (f) => (f.type === 'call' && f.name === name ? hold(() => o.told(f)) : o.told(f)) });
const refusesOne = (name, how, hold, judge) => world(name, ASK, async (a) => {
  a.onCall('PermissionRequest', () => a.HOLD); await a.ready(); await a.ask('go N'); await a.until(() => a.dialog() && a.came('PermissionRequest').length === 1, 'the dialog, and its call'); await a.rest();
  await a.type('4'); a.key('enter'); await a.until(() => !a.dialog(), 'the answer'); await a.rest();   // the program closes the call it held itself: that one has no answer, and is counted as none
  judge(a.came('Interrupt').length); await a.until(() => a.came('Interrupt').length, 'its call');
}, { ...how, hub: lateHub(hold), faults: { callLate: 60 } });
/** …and the first call of all, which goes by a command (first try of a hosted run, 12-30: the picture of a start stood in front of it) */
const firstOne = (name, how, hold, judge) => world(name, { events: ['SessionStart'] }, async (a) => { await a.until(() => a.has(/^\$/), 'its box'); await a.rest(); judge(a.came('SessionStart').length); await a.until(() => a.came('SessionStart').length, 'its call'); }, { ...how, hub: lateHub(hold, 'SessionStart') });
const { create } = require('../src/server/interactive-session.js'), blind = (o) => create({ ...o, read: () => Promise.reject(Object.assign(new Error('made'), { code: 'EIO' })) });
await Promise.all([
  world('away', ASK, async (a) => {
    await unheard(a); ok(a.unheard === 0, 'nobody hears of the question'); await a.until(() => a.dialog() && a.came('PermissionRequest').length === 1, 'the question'); await a.rest();
    const want = readTimeline(fs.readFileSync(path.join(FIXTURES, 'calls.txt'), 'utf8')).screens.find((s) => s.name === 'dialog-Y'), mine = a.screen().map(cleaner(path.join(ROOT, 'away')));
    ok(!!want && JSON.stringify(mine.slice(mine.indexOf('you: go Y'))) === JSON.stringify(want.rows.slice(want.rows.indexOf('you: go Y'))), 'the new hub has the call from the journal and the same screen', JSON.stringify([mine, want && want.rows]).slice(0, 900));
    ok(a.now.held.length === 1 && a.now.held[0].name === 'PermissionRequest' && a.now.held[0].body.tool_name === 'Bash' && a.now.facts.pid === a.t.told[0].pid, 'and is told which calls are still held, what stands in them, and whose they are', JSON.stringify(a.now));
    a.came('PermissionRequest')[0].reply(a.allow()); await a.until(() => a.came('Stop').length, 'its answer still reaches the program'); await a.rest(); ok(a.has(/^ran-Y$/), 'and its yes still reaches the program');
  }),
  world('behind', ASK, async (a) => { await a.ready(); await a.until(() => a.t.session.state().looking === 2, 'the word of the second page is read'); const looks = a.t.session.state().looking; ok(looks === 2, '…and the second page looks from its first word on, also where a screen was asked for before that word was read', looks); await unheard(a); await a.until(() => a.came('PermissionRequest').length === 1, 'the question'); ok(a.greeted === 1 && a.now.held.length === 1, 'a hub that stood still as the program began greets its wrapper too, and so does the next one', [a.greeted, a.now]); }, { behind: 700 }),
  world('unread', ASK, async (a) => { await unheard(a); await a.until(() => a.came('PermissionRequest').length === 1, 'the question'); ok(a.t.told.filter((o) => o.type === 'missing').length === 0 && a.t.heard.some((l) => /could not be read/.test(l)), 'a journal nobody can read: the wrapper itself says its lines once more', JSON.stringify(a.t.heard)); }, { hub: blind, loses: true }),   // (and at the end, when the wrapper is no more, nobody can say what it said last)
]);

await Promise.all([refusesOne('rests', {}, (go) => { setTimeout(go, 150); }, (n) => ok(n === 1, 'at rest means: every call that has its answer is heard here too', String(n))), firstOne('first', {}, (go) => { setTimeout(go, 150); }, (n) => ok(n === 1, '…the first one too, which goes by a command', String(n)))]);
console.log('③ a plan');
await Promise.all([
  world('sends', { model: ({ n }) => (n === 1 ? [{ text: ['first words\n', { hold: 'more' }, 'last words'] }] : null) }, async (a) => {
    await a.ready(); const r = await a.t.session.play(saying('hello there')); ok(r.state === 'done' && r.wrote === 2, 'typed, read back and sent', JSON.stringify(r)); await a.until(() => a.has(/first words/), 'the answer comes');
    const q = await a.t.session.play(saying('and this')); await a.until(() => a.has(/^you: and this$/), 'its row in the queue'); ok(q.state === 'done' && q.wrote === 2, 'the same while the answer still comes: it waits in the program’s queue', JSON.stringify(q)); a.release('more'); await a.until(() => /and this$/.test(a.last()), 'asked behind the turn'); await a.rest();
  }),
  world('stops', ASK, async (a) => {
    await a.ready(); const steps = saying('hello'), before = a.screen(); steps[1].stands = [{ typed: 'hallo', head: BOX }]; const r = await a.t.session.play(steps); await a.rest();
    ok(r.state === 'stopped' && r.step === 2 && r.why === 'stands' && r.wrote === 1 && r.stood.rows.includes(`${BOX}hello`) && a.asked().length === 0 && a.has(/hello$/), 'one letter differs: it stops at that step, says what stood, and presses nothing', JSON.stringify([r, before.length]).slice(0, 500));
    const log = a.log(); ok(/stopped at step 2/.test(log) && !/hello|hallo|Claude|\$\u00a0/.test(log) && !a.t.heard.some((l) => /hello/.test(l)), 'its log says where it stopped, and not a letter of the screen', log.slice(-600));
    const s = await a.t.session.play(saying('again')); ok(s.state === 'stopped' && s.step === 1 && s.wrote === 0, 'a box that is not empty takes no plan', JSON.stringify(s).slice(0, 300));
  }),
  world('halts', { model: () => [{ hold: 'never' }] }, async (a) => {
    await a.ready(); const slow = { stands: [{ row: { up: 0 }, is: '$' }], write: ['x'], then: [{ row: { up: 0 }, is: 'what never stands' }], ms: 60000 }, p = a.t.session.play([slow], 'p-one'); await a.until(() => a.has(/x$/), 'its letter stands');
    const other = await a.t.session.play([slow]), keys = await a.t.session.keys('y'); ok(other.code === 'playing' && keys.code === 'playing' && /p-one/.test(keys.why), 'while it plays there is no second one, and no keys', JSON.stringify([other, keys]));
    a.t.session.halt('p-one'); const r = await p; ok(r.state === 'halted' && r.step === 1 && r.wrote === 1, 'halted: no further letter', JSON.stringify(r)); const after = await a.t.session.keys('y'); ok(after.type === 'pressed' && after.count === 1 && !('bytes' in after), 'then a person’s keys go in, and what they were is not said', JSON.stringify(after));
  }),
]);
part('② ③');

console.log('④ its size, and what it does not know');
const sized = path.join(ROOT, 'sized.mjs'); fs.writeFileSync(sized, "const say = (w) => console.log(`${w} ${process.stdout.columns}x${process.stdout.rows}`); say('begins'); process.stdout.on('resize', () => say('resized')); process.stdin.setRawMode(true); process.stdin.on('data', (d) => say(`got ${JSON.stringify(String(d))}`));\n");
await Promise.all([
  world('size', { events: ['SessionStart'] }, async (a) => {
    await a.until(() => a.has(/^begins /), 'its first row'); a.t.resize(60, 10); await a.sleep(100); a.write('x'); await a.until(() => a.has(/^got "x" /), 'a letter'); const rows = a.screen();
    ok(rows.join('|') === 'begins 240x400|got "x" 240x400' && a.t.facts().size.cols === 240, 'the window of who looks has another size: the program’s stays, and it is told of none', JSON.stringify(rows));
  }, { program: sized }),
  world('refuses', ASK, async (a) => {
    await a.ready(); const long = 'word '.repeat(40).trim(); await a.type(long); await a.rest(); ok(a.has(new RegExp(`${long}$`)), 'a row of 200 letters is one row');
    a.t.raw(`\n${JSON.stringify({ type: 'resize', id: 'r1', cols: 80 })}\n${JSON.stringify({ type: 'input', id: 'r2', data: 'x' })}\nx\n`); await a.until(() => a.t.told.filter((o) => o.type === 'refused').length === 3, 'three refusals');
    const no = a.t.told.filter((o) => o.type === 'refused'); ok(no.map((o) => `${o.asked} ${o.code}`).join() === 'resize unknown-frame,input unknown-frame, no-frame' && a.has(new RegExp(`${long}$`)), 'a frame nobody knows, and letters that are none, are refused by name, and nothing is typed', JSON.stringify(no));
    ok(JSON.stringify(a.t.facts().caps) === JSON.stringify(W.CAPS), 'it says itself what it can do', JSON.stringify(a.t.facts().caps));
  }),
]);

/** a program that prints the start line behind other rows, and of each piece it reads what it was and how long after the one before */
const paced = path.join(ROOT, 'paced.mjs'); fs.writeFileSync(paced, "console.log('first\\n[Made Mode: on via env]\\nthird'); let last = 0; process.stdin.setRawMode(true); process.stdin.on('data', (d) => { const at = performance.now(); console.log(`got ${JSON.stringify(String(d))} ${Math.round(at - last)}`); last = at; });\n");
/** an Esc and a letter right behind it, five times: how far apart did they come (0 = in one piece) */
async function escapes(a) {
  const out = []; await a.until(() => a.has(/^third$/), 'its rows');
  for (let i = 0; i < 5; i++) { const n = a.screen().length; a.write('\x1b'); a.write('y'); await a.until(() => a.screen().slice(n).some((r) => /y" \d+$/.test(r)), 'the letter'); const r = a.screen().slice(n).find((x) => /y" \d+$/.test(x)), m = /^got "y" (\d+)$/.exec(r); out.push(m ? Number(m[1]) : 0); }
  return out;
}
const MARKS = [{ name: 'form', begins: '[Made Mode: on via ' }, { name: 'other', begins: 'never' }];
await Promise.all([
  world('apart', { events: ['SessionStart'] }, async (a) => {
    const far = await escapes(a), marks = a.t.told.filter((o) => o.type === 'mark'); ok(marks.length === 1 && marks[0].name === 'form' && Object.keys(marks[0]).sort().join() === 'n,name,type', 'a row the start asked for is told by its name, once, and not a letter of it', JSON.stringify(marks));
    ok(Math.min(...far) >= 80, 'an Esc and the next key are two keys for the program: it reads them 80 ms apart', JSON.stringify(far)); ok(Math.min(...far) < 900, '…and the next one waits for that alone, not for the second a key may wait for a screen', JSON.stringify(far)); const n = a.t.told.filter((o) => o.type === 'pressed').length; ok(n === 10, 'and each is answered', String(n));
  }, { program: paced, more: { marks: MARKS, apart: { after: '\x1b', ms: 100 } } }),
  world('red-apart', { events: ['SessionStart'] }, async (a) => { const far = await escapes(a); ok(Math.min(...far) < 80 && !a.t.told.some((o) => o.type === 'mark'), 'RED: without that word of the start they come together, and are one key; no row is told either', JSON.stringify(far)); }, { program: paced }),
]);

console.log('⑤ the end');
/** does this process still run? One that nobody has asked for its end yet does not */
const runs = (pid) => { try { return !/^[ZX]/.test(fs.readFileSync(`/proc/${pid}/stat`, 'latin1').replace(/^.*\) /s, '')); } catch { return false; } };
const breaks = path.join(ROOT, 'breaks.mjs'); fs.writeFileSync(breaks, "console.log('begins'); process.stdin.setRawMode(true); process.stdin.on('data', () => process.exit(3));\n");
const ending = path.join(ROOT, 'ending.mjs'); fs.writeFileSync(ending, 'console.log("last words"); setTimeout(() => process.exit(7), 100);\n');
await Promise.all([
  world('ends', ASK, async (a) => {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready(); await a.ask('go E'); await a.until(a.dialog, 'the dialog'); await a.rest(); const p = a.t.session.play([{ stands: [], write: [], then: [{ calls: 0 }, { row: { up: 0 }, is: 'never' }], ms: 60000 }]);
    await a.until(() => a.t.told.some((o) => o.type === 'play'), 'it plays'); const { pid } = a.t.facts(); ok(pid > 1, 'the program’s number is told'); a.t.kill('SIGTERM'); const r = await Promise.race([p, a.sleep(8000)]), gone = await a.gone(); ok(gone && !!r && r.type === 'exit' && a.t.session.state().over, 'a wrapper that is ended: who waits for its plan hears that it is over', JSON.stringify([gone, r]));
    for (const end = Date.now() + 5000; Date.now() < end && runs(pid);) await a.sleep(10); ok(gone && !runs(pid), 'and its program is gone with it');
    const meta = JSON.parse(fs.readFileSync(a.t.meta, 'utf8')); ok(meta.wrapperSignal === 'SIGTERM' && meta.childPid === pid && meta.caps.interactive === W.PROTOCOL, 'its record says who ended it and whom it had started', JSON.stringify(meta));
  }),
  world('swept', ASK, async (a) => {   // whoever ends a conversation takes its files away, and the hangup comes a moment later
    await a.ready(); const files = () => fs.readdirSync(path.dirname(a.t.meta)).filter((f) => /^wrapper\./.test(f)); ok(files().length === 2, 'its record and its journal stand', files().join()); for (const f of files()) fs.unlinkSync(path.join(path.dirname(a.t.meta), f)); a.t.kill('SIGHUP'); const gone = await a.gone(); ok(gone && files().length === 0, 'files taken away before the hangup are not made again', files().join());
  }),
  world('breaks', { events: ['SessionStart'] }, async (a) => {
    await a.until(() => a.has(/^begins$/), 'its first row'); const r = await a.t.session.play([{ stands: [{ row: { end: 1 }, is: 'begins' }], write: ['q'], then: [{ row: { end: 1 }, is: 'never' }], ms: 60000 }]), gone = await a.gone(); await a.t.session.settled(); const at = (f) => a.t.told.findIndex(f), exit = at((o) => o.type === 'exit');
    ok(r.state === 'stopped' && r.why === 'ended' && r.step === 1 && r.wrote === 1 && gone && exit > at((o) => o.type === 'play' && o.state === 'stopped') && a.t.told[exit].code === 3, 'the program ends in the middle of a plan: the plan stops for that, at its step, and then the end is told', JSON.stringify([r, gone, a.t.told.slice(-3)]));
  }, { program: breaks }),
  world('exit', { events: ['SessionStart'] }, async (a) => { const gone = await a.gone(); await a.t.session.settled(); const exit = a.t.told.find((o) => o.type === 'exit'); ok(gone && !!exit && exit.code === 7 && a.has(/^last words$/), 'the program ends: its code is told behind its last row', JSON.stringify([gone, exit, a.screen()])); }, { program: ending }),
]);
part('④ ⑤');

console.log('⑥ RED');
await Promise.all([[refusesOne, 'red-rest', 'a call that has its answer'], [firstOne, 'red-first', 'the first one']].map(([leg, name, what]) => { let go = null, judged = false;   // no clock: the leg itself lets the call through, once it has judged
  return leg(name, { trusting: true }, (f) => { if (judged) f(); else go = f; }, (n) => { ok(n === 0, `RED: judged by the bytes alone it is at rest while ${what} is not heard`, String(n)); judged = true; if (go) go(); }); }));
const HUB = path.join(ROOT, 'hub.cjs'), hubSrc = fs.readFileSync(require.resolve('../src/server/interactive-session.js'), 'utf8').replace("require('../interactive-words.js')", `require(${JSON.stringify(require.resolve('../src/interactive-words.js'))})`);
fs.writeFileSync(HUB, anchored(hubSrc, 'if (n <= last || (alive && !here)) return;', 'if (n <= Infinity) return;', 'the missed lines are not fetched'));
await world('red-hub', ASK, async (a) => { await unheard(a); await a.until(a.dialog, 'its screen'); ok(a.now.held.length === 1 && a.came('PermissionRequest').length === 0, 'a hub that does not fetch what it missed has the screen, and never hears of the question', JSON.stringify([a.now, a.came('PermissionRequest').length])); }, { hub: require(HUB).create, loses: true });

console.log(`  (ends of the parts, ms: ${parts.join(' · ')} · all ${Date.now() - T0})`);
report();
