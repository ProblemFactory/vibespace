#!/usr/bin/env node
// THE STAND-IN FOR THE INTERACTIVE CLAUDE CODE IS HELD TO ITS RECORDINGS (row B-1c52: the third mode, Chat (interactive)). Everything the
// mode builds on is tested against scripts/lib/fake-interactive-claude.mjs, so what that program paints, calls and writes must be what the
// real one did. The recordings (scripts/fixtures/interactive-screens/) were made by the coordinator with Claude Code 2.1.358, in a made-up
// world with a loopback model. Every scene is played here on the stand-in, in a real terminal of 240 by 400, the screen read by the headless
// xterm; no program of a vendor is started, nothing leaves this machine.
//   ① each recorded scene: the rows and the cursor at every screen, the record's word, the calls and the words to the terminal (behind the
//     last screen too), the conversation's file, how it ended; and nothing the stand-in only assumes was needed for it. On a machine so slow that
//     the row about the effort is gone before a screen fills, too: that screen has one row more at its top, and no other row may differ
//   ② the recordings themselves: every recorded screen is one their printed bytes pass through; the stand-in prints no kind of sequence they do not hold
//   ③ older and newer than the recordings: an untaught row, a renamed label, an untaught option above the first, a yes that is not taken, silence
//   ④ what no recording shows is refused by name; what is only assumed is played and named
//   ⑤ RED: a recording with one thing changed, a line of every kind, differs from itself; stand-ins that each break one thing the mode stands on
//     are caught by ①
//   ⑥ the runner's own judgements, PURE: when a real program may start, which step ends it
//   ⑦ data/bin/interactive-call.mjs: the answer of the door is printed, and nothing else ever is
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { anchored, scratchDir, endScratchAtExit } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { COLS, ROWS, openBench } from './lib/interactive-bench.mjs';
import { differences, readTimeline, sequencesOf } from './lib/interactive-timeline.mjs';
import { FIXTURES, MORE, REAL_SWITCH, RECORDED, halves, judgeLine, mayStart, playScene, readArgs } from './interactive-scenes.mjs';
const require = createRequire(import.meta.url), { Terminal } = require('@xterm/headless');
const { ok, report } = checker({ whole: true }), ROOT = scratchDir('interactive-fake'); endScratchAtExit(ROOT);
const PACE = 0.1;   // the stand-in's own waits (its dialog after 330 ms, its chords of three seconds) run ten times as fast
const T0 = Date.now(), parts = [], part = (n) => parts.push(`${n} ${Date.now() - T0}`), left = (l) => (l.length ? l.join('\n      ') : '');

// ── ① ──
console.log('① every recorded scene of the first lot, played on the stand-in');
/** widths was typed while the row about the effort stood (it goes ten seconds behind the start). Where a slow machine loses that row in the middle of the typing, the row of the box is drawn anew in one go, and the blanks that each wide sign had left behind it stand together in one place: so it stays there */
const FAULTS = { widths: { effortGoes: 1e6 } };
const all = Object.keys(RECORDED), names = all.filter((n) => !MORE.includes(n)), printed = new Map(), waiting = [...names], leaning = [], text = (n) => fs.readFileSync(path.join(FIXTURES, `${n}.txt`), 'utf8');
async function player() {
  for (let name; (name = waiting.shift());) {
    const began = Date.now(), p = await playScene(name, { root: path.join(ROOT, name), pace: PACE, faults: FAULTS[name] }); printed.set(name, p.bytes);
    ok(p.faults.length === 0, `${name}: it plays to its end (${Date.now() - began} ms)`, left(p.faults));
    ok(p.recorded !== null && p.differs.length === 0, `${name}: ${p.recorded ? `${p.recorded.screens.length} screens, ${p.recorded.screens.reduce((n, s) => n + s.calls.length, 0)} calls${p.recorded.verdicts.length ? `, ${p.recorded.verdicts.length} points of the walk` : ''} as recorded` : 'no recording'}`, left(p.differs));
    if (p.assumed.length) leaning.push(`${name}: ${p.assumed.join(', ')}`);
  }
}
await Promise.all(Array.from({ length: 4 }, player));
part('①'); ok(leaning.length === 0, 'no recorded scene leans on something the stand-in only assumes', left(leaning));
ok(all.length === fs.readdirSync(FIXTURES).filter((f) => f.endsWith('.txt')).length, `every recording has its scene (${all.length}; ${MORE.length} of them are played by test-interactive-more)`);
const fileOf = (name) => { const dir = path.join(ROOT, name, 'cfg', 'projects'); return fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.jsonl')).flatMap((f) => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))); };
{ const rows = fileOf(path.join('rewind', 'world')), said = (t) => rows.find((r) => r.type === 'user' && r.message.content === t) || {}, two = said('second words'), on = said('fourth, another way'), next = rows[rows.indexOf(on) + 1] || {};
  ok(!!on.uuid && on.parentUuid === two.parentUuid && JSON.stringify([two.turnPosition, on.turnPosition]) === '[{"promptIndex":2,"turnIndex":2},{"promptIndex":2,"turnIndex":2}]' && next.type === 'last-prompt' && next.explicit === true && /^0{8}-/.test(next.leafUuid) && rows.filter((r) => r.explicit).length === 1, 'a rewind in its file, as measured: the next message hangs on the row before the one taken back, with its number, one row of zeros behind it', JSON.stringify([two, on, next]).slice(0, 700)); }

// ── ① on a slow machine ── the row about the effort goes ten seconds behind the start, wherever a scene stands by then (a hosted run of 2.369.463 needed two
// seconds where that clock runs ten times as fast: it was gone before the text taller than the screen stood)
const TIMELINE = new URL('./lib/interactive-timeline.mjs', import.meta.url), EFFORT = /^effort: /, lastOf = (t) => t.screens[t.screens.length - 1], unread = path.join(ROOT, 'timeline-red.mjs');
fs.writeFileSync(unread, anchored(fs.readFileSync(TIMELINE, 'utf8'), 'return more ? steadyRows(rows.slice(1), cursor.y - 1) : steadyRows(rows, cursor.y);', 'return steadyRows(rows, cursor.y);', 'the row more is not known')); const RED = await import(pathToFileURL(unread).href);
{ const p = await playScene('box', { root: path.join(ROOT, 'box-slow'), pace: PACE, faults: { effortGoes: 100 } }), s = lastOf(p.played), r = lastOf(p.recorded), why = RED.differences(p.recorded, p.played);
  ok(p.faults.length === 0 && s.rows.length === ROWS && !s.rows.some((x) => EFFORT.test(x)) && r.rows.length === ROWS && r.rows.some((x) => EFFORT.test(x)) && s.rows[1] === r.rows[0], 'box, the row about the effort gone before the tall text: its full screen has one row more at the top', left([...p.faults, JSON.stringify([s.rows.length, s.rows.slice(0, 2), r.rows.slice(0, 1)])]));
  ok(p.differs.length === 0, '…and it is as recorded', left(p.differs)); ok(why.some((l) => /^after-tall: row 0 is "row 55 of the text", recorded "row 56 of the text"$/.test(l)) && why.some((l) => /^after-tall: the cursor stands at/.test(l)), 'RED: a comparison that does not know it takes every row for another one', left(why)); }
{ const pair = (turn, back = false) => { const a = readTimeline(text('box')), b = readTimeline(text('box')), s = lastOf(b), i = s.rows.findIndex((x) => EFFORT.test(x)); s.rows.splice(i, 1); s.rows.unshift('row 55 of the text'); turn(s); return back ? differences(b, a) : differences(a, b); };
  ok(pair(() => { }).length === 0 && pair(() => { }, true).length === 0, 'the same of a planted pair, whichever of the two still has the row');
  ok(pair((s) => { s.rows.shift(); s.cursor.y--; }).length === 0, 'gone while the full screen stands: nothing comes in at the top, and that is no difference either');
  for (const [what, turn] of [['a row missing in the middle', (s) => { s.rows.splice(200, 1); s.cursor.y--; }], ['a row missing in the middle, the screen full', (s) => { s.rows.splice(200, 1); s.rows.unshift('row 54 of the text'); }], ['two rows missing at the top', (s) => { s.rows.splice(0, 2); s.cursor.y -= 2; }], ['a row missing at the top, the screen full', (s) => { s.rows.splice(1, 1); s.rows.push('$'); }],
    ['two rows more at the top', (s) => { s.rows.unshift('row 54 of the text'); s.rows.pop(); }], ['the cursor a row off', (s) => { s.cursor.y--; }], ['the row about the mode gone too', (s) => { s.rows.splice(s.rows.indexOf('manual mode on'), 1); s.rows.unshift('row 54 of the text'); }]]) ok(pair(turn).length > 0 && pair(turn, true).length > 0, `RED: beside it ${what}: it differs`); }

// ── ② ──
console.log('② the recordings against themselves');
const known = new Set(), without = all.filter((n) => !fs.existsSync(path.join(FIXTURES, `${n}.pty`)));
ok(!without.length, 'every recording has its printed bytes', without.join());
for (const name of all.filter((n) => !without.includes(n))) {
  const bytes = fs.readFileSync(path.join(FIXTURES, `${name}.pty`), 'utf8'), want = readTimeline(text(name)).screens; for (const s of sequencesOf(bytes)) known.add(s);
  if (!want.length) { ok(sequencesOf(bytes).size > 0, `${name}: no screen was recorded, its bytes give their sequences alone`); continue; }
  const term = new Terminal({ cols: COLS, rows: ROWS, scrollback: 0, allowProposedApi: true }), b = term.buffer.active; for (const n of [133, 7501]) term.parser.registerOscHandler(n, () => true);
  let k = 0; const row = (y) => b.getLine(b.viewportY + y).translateToString(true);
  const stands = (s) => b.cursorX === s.cursor.x && b.cursorY === s.cursor.y && s.rows.every((r, y) => row(y) === r) && (s.rows.length >= ROWS || row(s.rows.length) === '');
  // a frame ends where the cursor is set: behind a column, or behind the rows it goes up or down from there (an erased row goes up too: no end)
  for (const piece of bytes.match(/[\s\S]*?(?:\x1b\[\d+G|(?<!\x1b\[2K)\x1b\[\d+[AB])|[\s\S]+$/g) || []) term.write(piece, () => { while (k < want.length && stands(want[k])) k++; });   // asked behind each piece, before the next one is read
  await new Promise((done) => term.write('', done));
  ok(k === want.length, `${name}: its bytes pass through its ${want.length} screens`, want[k] && `not through ${want[k].name}`); term.dispose();
}
const strange = [...printed].flatMap(([name, bytes]) => [...sequencesOf(bytes)].filter((s) => !known.has(s)).map((s) => `${name}: ${s}`));
part('②'); ok(strange.length === 0, `the stand-in prints no kind of sequence the recordings do not hold (they hold ${known.size})`, strange.join(', '));

// ── ③ ④ ── one scene of our own: a permission, whatever the faults make of it
const ASK = { model: ({ n }) => (n === 1 ? [{ tool: 'Bash', input: { command: 'touch q.txt && echo ran-q', description: 'Make it' } }] : null) };
async function asked(name, faults, drive, scene = ASK) {
  const root = path.join(ROOT, name); fs.mkdirSync(root, { recursive: true });
  const a = await openBench({ root, scene, knobs: { pace: PACE, faults } });
  try { await a.ready(); await drive(a); } finally { await a.end(); const side = a.side() || {}; a.unmeasured = side.unmeasured || ['no word of it']; a.assumed = side.assumed || []; }
  return a;
}
const permission = async (a) => { await a.ask('go'); await a.until(() => a.has(/^4\. No$|^5\. No$/), 'the dialog'); await a.rest(); };
const rowBefore = (a, re) => { const s = a.screen(), i = s.findIndex((r) => re.test(r)); return i > 0 ? s[i - 1] : null; };
console.log('③ older and newer than the recordings');
await Promise.all([
  asked('untaught-row', { after: { '2. No': 'nothing', '4. No': 'A row nobody was taught' } }, async (a) => { await permission(a); ok(a.has(/^A row nobody was taught$/) && a.dialog(), 'an untaught row stands in the dialog, the Select row below it'); }),
  asked('renamed', { rename: { Yes: 'Allow once' } }, async (a) => { await permission(a); ok(a.has(/^1\. Allow once$/) && !a.has(/^1\. Yes$/), 'a renamed label stands in its place'); await a.type('1'); a.key('enter'); await a.until(() => /ran-q/.test(a.last()), 'it still answers'); ok(/ran-q/.test(a.last()), 'its number still answers'); }),
  asked('untaught-first', { first: { 'Permission Required: Bash command': 'Yes, and never ask again' } }, async (a) => { await permission(a); ok(a.has(/^1\. Yes, and never ask again$/) && a.has(/^2\. Yes$/) && a.has(/^Select with numbers \[1-5\]/), 'an untaught option above the first moves every number'); await a.type('1'); a.key('enter'); await a.rest(); ok(!/ran-q/.test(a.last()) && a.has(/^UNMEASURED: the untaught option$/), 'who presses the old number of the yes gets the other option'); }),
  asked('yes-not-taken', { ignoreYes: true }, async (a) => { await permission(a); await a.type('1'); a.key('enter'); await a.rest(); ok(a.dialog() && a.asked().length === 1, 'a yes the program does not take: the dialog stays, nothing runs'); }),
  asked('opens-while-typing', { openAt: 5 }, async (a) => { a.write('hello '); a.write('world'); await a.rest(); ok(a.dialog() && a.has(/^How is it going so far\?$/), 'a list that opens in the middle of the typing'); }),
  // one picture in two pieces, cut behind the very row that the scene waits for: a busy machine did it at the 2.369.469 candidate, and the screen was taken without its last rows
  playScene('guard', { root: path.join(ROOT, 'in-two'), pace: PACE, faults: { inTwo: ['You can answer in a moment', 60], dialogLate: 10 } }).then((p) => ok(!p.faults.length && !p.differs.length, 'a picture that comes in two pieces is taken when it is whole: the scene «guard» is as recorded', left([...p.faults, ...p.differs]))),
  playScene('late', { root: path.join(ROOT, 'cut-anywhere'), pace: PACE, faults: { chunk: 3 } }).then((p) => ok(!p.faults.length && !p.differs.length, 'printed three bytes at a time, the scene «late» is as recorded', left([...p.faults, ...p.differs]))),
  asked('read-out', { effortGoes: 4000 }, async (a) => { a.write('one two'); await a.rest(); a.write('\x1b\x7f'); await a.rest(); await a.sleep(700); const stands = a.has(/^two$/); a.write('x'); await a.rest(); ok(stands && !a.has(/^two$/) && !a.has(/^effort: /) && a.has(/^\$\u00a0 one x$/), 'the letters an Alt key reads out below the box stand there until the next key, also where the row about the effort goes meanwhile', a.screen().slice(-4)); }),
  asked('one-write', { together: true }, async (a) => { a.write('go\r'); await a.rest(); ok(a.asked().length === 0 && a.came('UserPromptSubmit').length === 0, 'letters and Enter that arrive as one are a paste: nothing is sent'); }),
  asked('said-late', { lateDisplay: 2000 }, async (a) => { await a.ask('go'); await a.until(() => a.came('Stop').length, 'the turn is over'); await a.rest(); const order = a.calls.map((c) => c.ev); ok(order.includes('Stop') && order.lastIndexOf('MessageDisplay') > order.lastIndexOf('Stop'), 'the call with the words of an answer can come behind the end of its turn'); }, { model: () => null }),
  (async () => { const root = path.join(ROOT, 'silent'); fs.mkdirSync(root); const a = await openBench({ root, scene: ASK, knobs: { pace: PACE, faults: { silentFrom: 4 } } }); await a.until(() => a.came('SessionStart').length, 'the first call'); a.write('go'); a.key('enter'); await a.until(() => a.asked().length === 1, 'asked behind a dead screen'); ok(!a.has(/^you: go$/) && a.asked().length === 1, 'a program that prints nothing more goes on working'); await a.end(); })(),
]);
await asked('leaves-in-one-turn', {}, async (a) => {
  a.onCall('PermissionRequest', () => a.HOLD); await permission(a); a.signalProgram('SIGHUP');
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400);   // this side stands still meanwhile: the end of the held call and the next call are both there when it looks again
  await a.gone(); const at = (kind, re) => a.seen.findIndex((e) => e.kind === kind && re.test(e.text || e.ev)), closed = at('end', /^PermissionRequest /), last = at('call', /^SessionEnd$/);
  ok(closed >= 0 && last > closed, 'who leaves closes the call it still holds first, also where both arrive in one turn of the loop', JSON.stringify([closed, last]));
});
console.log('④ refused by name');
await Promise.all([
  asked('sent-between', {}, async (a) => { await a.ask('go'); await a.type('while it steps'); a.key('enter'); await a.until(() => a.came('UserPromptSubmit').length === 2, 'it waits'); a.release('words'); await a.until(a.dialog, 'the dialog'); await a.rest(); await a.type('1'); a.key('enter'); await a.until(() => a.came('Stop').length, 'the end'); await a.rest(); a.shown = a.screen().filter((r) => r === 'you: while it steps').length; },
    { model: ({ n }) => (n === 1 ? [{ hold: 'words' }, { text: 'I make it.' }, { tool: 'Bash', input: { command: 'touch q.txt && echo ran-q', description: 'Make it' } }] : null) }).then((a) => {
    const rows = fileOf('sent-between'), i = rows.findIndex((r) => r.operation === 'remove'), [gone, result, taken] = rows.slice(i, i + 3);
    ok(i > 0 && a.asked().length === 2 && /while it steps/.test(a.last()) && result.message.content[0].type === 'tool_result' && taken.attachment.type === 'queued_command' && taken.attachment.prompt === 'while it steps' && taken.parentUuid === result.uuid && !rows.some((r) => r.operation === 'dequeue') && a.shown === 1, 'a message sent while a turn runs goes into its next step, its rows as measured', JSON.stringify([a.asked().length, a.shown, gone, result, taken]).slice(0, 700));
    ok(!a.assumed.length && !a.unmeasured.length && !a.asked().at(-1).body.messages.flatMap((m) => m.content).some((c) => c.text === 'while it steps'), '… never letter for letter alone: words of the program stand round it for the model', [...a.assumed, ...a.unmeasured].join()); }),
  asked('no-such-command', {}, async (a) => { await a.type('/frobnicate'); a.key('enter'); await a.rest(); }).then((a) => ok(a.unmeasured.join() === 'the command /frobnicate', 'a command no recording shows', a.unmeasured.join())),
  asked('assumed', {}, async (a) => { await a.ask('go'); await a.until(a.dialog, 'the dialog'); await a.type('1'); a.key('enter'); await a.until(() => a.asked().length > 1, 'the model is told'); await a.rest(); }, { model: ({ n }) => (n === 1 ? [{ tool: 'Bash', input: { command: 'make q', description: 'Make it' } }] : null) }).then((a) => ok(a.assumed.join() === 'a command whose words this stand-in cannot say' && !a.unmeasured.length, 'a thing that is only assumed is played, and named', [...a.assumed, ...a.unmeasured].join())),
  asked('no-such-tool', {}, async (a) => { await a.ask('go'); await a.until(() => a.has(/^UNMEASURED/), 'said on its screen'); await a.rest(); }, { model: ({ n }) => (n === 1 ? [{ tool: 'WebSearch', input: { query: 'x' } }] : null) }).then((a) => ok(a.unmeasured.some((u) => /WebSearch/.test(u)), 'a tool no recording shows', a.unmeasured.join())),
]);

part('③ ④');

// ── ⑤ ──
console.log('⑤ RED: one thing changed is one difference, and a stand-in with one fault is caught');
const first = (re, to) => (s) => { const n = s.replace(re, to); if (n === s) throw new Error(`nothing to change: ${re}`); return n; }, held = (n, turn) => differences(readTimeline(text(n)), readTimeline(turn(text(n))));
ok(all.every((n) => held(n, (s) => s).length === 0), 'every recording agrees with itself');
for (const [n, what, turn] of [
  ['dialogs', 'a letter of a row', first(/^\|1\. Yes$/m, '|1. Yes.')], ['dialogs', 'a row more', first(/^\|1\. Yes$/m, '|1. Yes\n|')], ['late', 'the cursor', first(/cursor=(\d+),/, 'cursor=239,')], ['late', 'the record’s word', first(/^record \S+/m, 'record made-up')],
  ['late', 'a call left out', first(/^call PermissionRequest .*\n/m, '')], ['late', 'a word left out', first(/^word 7501.*\n/m, '')], ['late', 'a row of the conversation’s file', first(/^file assistant tool_use\n/m, '')], ['ends-term', 'a call behind the last screen', first(/^call SessionEnd .*\n/m, '')], ['ends-term', 'how it ended', first(/^exit .*$/m, 'exit {"code":0,"signal":0}')],
  ['late', 'a screen by another name', first(/^screen after-N /m, 'screen after-M ')], ['late', 'two words in another order', first(/^(word 133 C\n)(word 133 D\n)/m, '$2$1')], ['walk', 'a point of the walk', first(/^verdict OK /m, 'verdict RED ')], ['walk', 'a word the record never says', (s) => s.replace(/^record waiting.*$/gm, 'record busy')],
  ['ends-term', 'the end told before the held call is closed', first(/^(end PermissionRequest.*\n)((?:.*\n)*?)(call SessionEnd.*\n)/m, '$3$2$1')],
]) { let d; try { d = held(n, turn); } catch (e) { d = { length: 0, why: e.message }; } ok(d.length > 0, `${what}: ${n} differs`, d.why || 'unseen'); }
await Promise.all([['dialogs', { digitAnswers: true }, 'a digit answers without Enter', false], ['keys', { enterSaysYes: true }, 'Enter alone says yes', false], ['trust', { noSelectRow: true }, 'a dialog without its last row', false], ['late', { rename: { 'manual mode on': 'manual mode' } }, 'a renamed row', true]].map(async ([scene, faults, what, alone]) => {
  const p = await playScene(scene, { root: path.join(ROOT, `red-${scene}`), pace: PACE, faults, enough: !alone }); ok(alone ? p.differs.length > 0 && !p.faults.length : p.faults.length + p.differs.length > 0, `${what}: ${scene} is not as recorded${alone ? ', and the comparison alone says so' : ''}`, left(p.faults) || 'the fault went unseen');
}));

part('⑤');

// ── ⑥ ──
console.log('⑥ when a real program may start, and which step ends it');
const at = '/opt/made/claude', sure = REAL_SWITCH, none = {};
ok(/only with/.test(readArgs(['late', `--program=${at}`], none).refuse || ''), 'a program by its path alone is refused');
ok(/needs --program/.test(readArgs(['late', sure], none).refuse || ''), 'the long word alone is refused');
ok(/VS_NO_REAL_CLI/.test(readArgs(['late', `--program=${at}`, sure], { VS_NO_REAL_CLI: '1' }).refuse || ''), 'both, where no real program is to run: refused');
const plain = (p) => p !== '/etc/claude-code';   // a machine without such rules, its tools where they are
ok(readArgs(['late', `--program=${at}`, sure], none, plain).program === at && readArgs(['late'], none).program === null, 'both together name the program; without them there is none');
ok(/pace/.test(readArgs(['late', '--pace=fast'], none).refuse || ''), 'a pace that is no number is refused');
ok(['late', '--programme=/x'].every((_, i, l) => readArgs(l, none).refuse) && /no such scene/.test(readArgs(['lates'], none).refuse || ''), 'a word it does not know is refused, never passed over');
const PORT = names.length + 1024, line = (addr, port, family = 'AF_INET') => `7 10:00:00.000001 connect(3, {sa_family=${family}, sin_port=htons(${port}), sin_addr=inet_addr("${addr}")}, 16) = -1 EINPROGRESS (Operation now in progress)`;
ok(judgeLine(line('127.0.0.1', PORT), PORT) === null && judgeLine(line('192.0.2.7', 0), PORT) === null, 'our own door is no step outside, nor is a port of 0');
ok(judgeLine(line('127.0.0.1', PORT + 1), [PORT, PORT + 1]) === null && judgeLine(line('127.0.0.1', PORT), [PORT, PORT + 1]) === null && !!(judgeLine(line('127.0.0.1', PORT + 2), [PORT, PORT + 1]) || {}).outside && !!(judgeLine(line('192.0.2.7', PORT), [PORT, PORT + 1]) || {}).outside, '…nor is a second one of ours; any other is');
ok(/192\.0\.2\.7 port 443/.test((judgeLine(line('192.0.2.7', 443), PORT) || {}).outside || '') && !!(judgeLine(line('127.0.0.1', PORT + 1), PORT) || {}).outside && !!(judgeLine(line('127.0.0.53', 53), PORT) || {}).outside, 'any other address ends the run, on this machine too');
ok(!!(judgeLine('7 10:00:00.1 execve("/usr/bin/curl", ["curl", "x"], 0x7ffd /* 3 vars */) = 0', PORT) || {}).outside && judgeLine('7 10:00:00.1 execve("/x/bin/curl", ["curl"], 0x7ffd /* 3 vars */) = -1 ENOENT (No such file or directory)', PORT) === null && /started/.test(judgeLine('7 10:00:00.1 execve("/bin/sh", ["sh"], 0x7ffd /* 3 vars */) = 0', PORT).note), 'the start of a program that could take one ends it');
const unix = (at, end = '0') => judgeLine(`7 10:00:00.1 connect(3, {sa_family=AF_UNIX, sun_path="${at}"}, 12) = ${end}`, PORT, '/made/run') || {};
ok(/the socket \/run\/made of this machine/.test(unix('/run/made').outside || '') && !!unix('/made/run/../x.sock').outside && /unix:/.test(unix('/made/run/x.sock').note || '') && /unix:/.test(unix('/run/made', '-1 ENOENT (No such file or directory)').note || ''), 'a socket of this machine that was reached ends it; one of the made-up world, or one that is not there, is said');
ok(!!(judgeLine('7 10:00:00.1 sendto(5, "x", 1, 0, {sa_family=AF_INET, sin_port=htons(0), sin_addr=inet_addr("192.0.2.7")}, 16) = 1', PORT) || {}).outside, 'something SENT to port 0 is a step');
ok(!!(judgeLine('7 10:00:00.1 execveat(4, "/usr/bin/ssh", ["ssh"], 0x7ffd /* 3 vars */, 0) = 0', PORT) || {}).outside && !!(judgeLine('7 10:00:00.1 execve("/usr/bin/ssh", ["ssh", " = -1 E"], 0x7ffd /* 3 vars */) = 0', PORT) || {}).outside, 'the second way to start a program, and a start whose words look like a failure');
const inTwo = (a, b, between = '8 10:00:00.2 execve("/bin/sh", ["sh"], 0x7ffd /* 3 vars */) = 0') => { const h = halves(1); return [`7 10:00:00.1 ${a} <unfinished ...>`, between, `7 10:00:00.3 <... it resumed>${b}`].map(h.line).filter((l) => l !== null).concat(h.late(true)).map((l) => judgeLine(l, PORT)).filter((v) => v && v.outside).length; };
const CURL = 'execve("/made/curl", ["curl"], 0x7ffd /* 3 vars */', SOCK = 'connect(3, {sa_family=AF_UNIX, sun_path="/run/made"}, 12';
ok(inTwo(CURL, ') = -1 ENOENT (No such file or directory)') === 0 && inTwo(SOCK, ') = -1 ENOENT (No such file or directory)') === 0 && inTwo(CURL, ') = 0') === 1 && inTwo(SOCK, ') = 0') === 1, 'a start or a socket the trace writes in two halves is judged by both');
{ const h = halves(0), near = h.line('7 10:00:00.1 connect(3, {sa_family=AF_INET, sin_port=htons(443), sin_addr=inet_addr("192.0.2.7")}, 16 <unfinished ...>'), half = h.line(`7 10:00:00.2 ${CURL} <unfinished ...>`), first2 = h.late().length, then = h.late(); ok(!!(judgeLine(near, PORT) || {}).outside && half === null && first2 === 0 && then.length === 1 && !!(judgeLine(then[0], PORT) || {}).outside, 'a step to an address ends it at its first half; a half that stays alone is judged as it stands some looks later'); }
ok(inTwo('sendmmsg(5, ', '[{msg_hdr={msg_name={sa_family=AF_INET, sin_port=htons(443), sin_addr=inet_addr("192.0.2.7")}, msg_namelen=16}, msg_len=9}], 1, 0) = 1') === 1, 'a call that names its address only in its second half');
const oddly = (l) => /./.test((judgeLine(`7 10:00:00.1 ${l}`, PORT, '/made/run') || {}).outside || '');
ok(oddly('execveat(4, "", ["curl"], 0x7ffd /* 3 vars */, AT_EMPTY_PATH) = 0') && oddly('execve("/proc/self/fd/4", ["curl"], 0x7ffd /* 3 vars */) = 0') && !oddly('execve("/proc/7/exe", ["x"], 0x7ffd /* 3 vars */) = 0'), 'a program started without its name ends it; the program that starts itself does not');
ok(oddly('sendto(5, "x execve(", 9, 0, {sa_family=AF_INET, sin_port=htons(443), sin_addr=inet_addr("192.0.2.7")}, 16) = 9') && oddly('connect(3, {sa_family=0x28, sa_data="xx"}, 16) = 0') && oddly('sendmmsg(5, [{msg_hdr={msg_name={sa_family=AF_UNIX, sun_path="/made/run/a"}}}, {msg_hdr={msg_name={sa_family=AF_UNIX, sun_path="/run/b"}}}], 2, 0) = 2'), 'words that look like a start, a kind of address nobody knows, two addresses in one call');
ok(/only with/.test(mayStart(at, false, none, () => false)) && /VS_NO_REAL_CLI/.test(mayStart(at, true, { VS_NO_REAL_CLI: '1' }, plain)) && /rules of its own/.test(mayStart(at, true, none, () => true)) && /without its tracer/.test(mayStart(at, true, none, (p) => plain(p) && !/strace/.test(p))) && mayStart(at, true, none, plain) === null, 'who plays a scene is asked the same again; a machine with rules of its own for the program, or without the tracer, refuses');
{ const root = path.join(ROOT, 'kinds'); fs.mkdirSync(root); let at = null; const silentOne = ({ env }) => { at = env.ANTHROPIC_BASE_URL; return { write() { }, screen: () => [], cursor: () => ({ x: 0, y: 0 }), alive: () => false, unread: () => 0, last: () => 0, agrees: () => true, kill() { }, close() { } }; };
  const a = await openBench({ root, scene: { model: ({ n }) => [{ hold: 'on' }, { text: ['one ', { wait: 5 }, 'two'] }, { tool: 'Bash', input: { command: `echo ${n}` } }] }, knobs: { pace: PACE }, terminal: silentOne }); a.release('on');
  const post = (more) => fetch(`${at}/v1/messages`, { method: 'POST', body: JSON.stringify({ model: 'made', tools: [1, 2, 3], messages: [{ role: 'user', content: 'x' }], ...more }) }).then(async (r) => [r.headers.get('content-type'), await r.text()]), [whole, stream] = [await post({}), await post({ stream: true })], j = whole[0] === 'application/json' ? JSON.parse(whole[1]) : {}; await a.end();
  ok(JSON.stringify([(j.content || []).map((c) => c.text || c.input), j.stop_reason]) === '[["one two",{"command":"echo 1"}],"tool_use"]' && stream[0] === 'text/event-stream' && /^event: message_start$/m.test(stream[1]) && !a.faults.length, 'the stand-in for the model answers in the kind it was asked in: a request that wants no stream gets the same words and the same command as one message', [whole, stream[0], a.faults]); }
ok(await openBench({ root: path.join(ROOT, 'no-word'), scene: ASK, launch: () => { throw new Error('asked to start'); } }).then(() => false, (e) => /only by who says so|VS_NO_REAL_CLI/.test(e.message)), 'the bench itself takes no other program from who does not say so');
ok(await playScene('late', { root: path.join(ROOT, 'no-word'), program: at }).then(() => false, (e) => /only with/.test(e.message)) && !fs.existsSync(path.join(ROOT, 'no-word')), 'playScene with a program and without the word starts nothing');
ok(judgeLine(line('192.0.2.7', 443), PORT, null, () => null) === null, 'RED: with no reader of addresses the same step passes');

part('⑥');

// ── ⑦ ──
console.log('⑦ one call to our door and back');
const CALL = path.join(FIXTURES, '..', '..', '..', 'data', 'bin', 'interactive-call.mjs'), seen = [];
const door = http.createServer((req, res) => { const got = []; req.on('data', (c) => got.push(c)); req.on('end', () => { seen.push({ url: req.url, auth: req.headers.authorization, body: Buffer.concat(got).toString() }); if (req.url === '/call/Stop') { req.socket.destroy(); return; } if (req.headers.authorization !== 'Bearer made-token') { res.writeHead(401); res.end('{"no":1}'); return; } res.end(req.url === '/call/PermissionRequest' ? '{"answer":"yes"}' : ''); }); });
await new Promise((r) => door.listen(0, '127.0.0.1', r)); const ours = `http://127.0.0.1:${door.address().port}`;
const call = (event, env) => new Promise((done) => { const c = spawn(process.execPath, [CALL, event], { env: { PATH: '/usr/bin:/bin', ...env }, stdio: ['pipe', 'pipe', 'pipe'] }); let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; }); c.stdin.on('error', () => { }); c.on('close', (code) => done({ out, err, code })); c.stdin.end('{"made":"up"}'); });
const token = (v) => ({ VIBESPACE_INTERACTIVE_DOOR: ours, VIBESPACE_INTERACTIVE_TOKEN: v }), silent = (r) => r.out === '' && r.err === '' && r.code === 0;
const [answered, empty, refused, broken, ...bad] = await Promise.all([call('PermissionRequest', token('made-token')), call('SessionStart', token('made-token')), call('PermissionRequest', token('another')), call('Stop', token('made-token')),
  ...[['PermissionRequest', token('two\nlines')], ['PermissionRequest', { ...token('made-token'), VIBESPACE_INTERACTIVE_DOOR: `http://127.0.0.1:${65536 + names.length}` }], ['PermissionRequest', { ...token('made-token'), VIBESPACE_INTERACTIVE_DOOR: 'http://192.0.2.7:80' }], ['Permission/../x', token('made-token')], ['PermissionRequest', {}]].map(([e, v]) => call(e, v))]); door.close();
ok(answered.out === '{"answer":"yes"}' && answered.code === 0 && seen.some((s) => s.url === '/call/PermissionRequest' && s.body === '{"made":"up"}' && s.auth === 'Bearer made-token'), 'the call goes to the door as it came, the answer of the door is printed as it came', JSON.stringify(answered));
ok(silent(empty) && silent(refused) && silent(broken), 'no answer, a refused token, a door that breaks off: nothing printed, the end is 0', JSON.stringify([empty, refused, broken]));
ok(bad.every(silent) && seen.length === 4, 'a token of two lines, a port there is none of, another machine, a name with a road in it, no door at all: nothing printed, nobody asked', JSON.stringify(bad));

console.log(`  (ends of the parts, ms: ${parts.join(' · ')} · all ${Date.now() - T0})`);
report();
