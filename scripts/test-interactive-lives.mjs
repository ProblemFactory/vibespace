#!/usr/bin/env node
// AN INTERACTIVE CONVERSATION OUTLIVES THE HUB (data/bin/interactive-wrapper.js kept by a real dtach, by the product's own two command
// lines; src/server/interactive-session.js; row B-1c52: the third mode, Chat (interactive)). The hub's client is ended hard, as a crash
// would, and a new hub comes. The program behind it is the stand-in for Claude Code; no program of a vendor is started.
//   ① in the middle of a long reply: the new hub has the screen of a conversation nobody left, letter for letter
//   ② in the middle of a plan: it plays on to its end, and the new hub hears how it ended
//   ③ a question that came while nobody was there: heard, and answered
//   ④ the window that attaches has another size, and changes it: the program's own terminal stays as it is, asked of the program itself
//   ⑤ the program ends: the wrapper, dtach and its socket are gone
//   ⑥ RED: a hub that does not know dtach's first letters does not hear the wrapper's answer to its hello, and shows no screen
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, endRootedProcesses, endScratchAtExit, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { openBench } from './lib/interactive-bench.mjs';
import { besides, cleaner } from './lib/interactive-timeline.mjs';
import { wrapped } from './lib/interactive-wrapped.mjs';
const require = createRequire(import.meta.url), W = require('../src/interactive-words.js'), REPO = path.resolve(new URL('..', import.meta.url).pathname);
const DTACH = (process.env.PATH || '').split(path.delimiter).map((d) => path.join(d, 'dtach')).find((f) => fs.existsSync(f)); if (!DTACH) { console.log('SKIP: no dtach on this machine'); process.exit(0); }
const { ok, report } = checker({ whole: true }), ROOT = scratchDir('ix-lives'); endScratchAtExit(ROOT); process.on('exit', () => endRootedProcesses(ROOT));
const BOX = '$\u00a0 ', points = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => `- point ${from + i}\n`);
const scene = { model: ({ u }) => { const m = /go (\w)$/.exec(u); return m ? [{ tool: 'Bash', input: { command: `touch t${m[1]}.txt && echo ran-${m[1]}`, description: 'Make it' } }] : /long$/.test(u) ? [{ text: [...points(1, 260), { hold: 'more' }, ...points(261, 520)] }] : null; } };
async function world(name, drive, how = {}) {
  const root = path.join(ROOT, name); fs.mkdirSync(root, { recursive: true });
  const a = await openBench({ root, scene, knobs: { pace: 0.1 }, terminal: wrapped({ kept: DTACH, ...how }) }); a.t = a.terminal; a.root = root;
  /** the program has nothing left to do: by its own side file, for nobody listens to the wrapper */
  a.quiet = async (asked) => { for (const end = Date.now() + 15000; Date.now() < end; await a.sleep(20)) { const s = a.side(); if (a.asked().length >= asked && s && !s.timers && !s.requests && !s.hooks) return true; } a.faults.push('the program did not come to rest while nobody listened'); return false; };
  try { await drive(a); } catch (e) { a.faults.push(`${name} broke: ${e.stack}`); } finally { await a.end(); }
  ok(a.faults.length === 0, `${name}: nothing went wrong beside it`, a.faults); return a;
}
const seenBy = (a) => ({ rows: a.screen().map(cleaner(a.root)), cursor: a.cursor() });

console.log('① to ⑤ one conversation, its hub ended three times');
const never = await world('never', async (a) => { await a.ready(); await a.ask('long'); await a.until(() => a.has(/point 260$/), 'the first half'); a.release('more'); await a.until(() => a.has(/point 520$/), 'all of it'); await a.rest(); a.end1 = seenBy(a); });
await world('left', async (a) => {
  await a.ready(); ok(a.t.facts().size.cols === W.COLS && a.t.facts().size.rows === W.ROWS, 'the program’s terminal has our size, whatever the window of the hub'); const pid = a.t.facts().pid;
  await a.ask('long'); await a.until(() => a.has(/point 200$/), 'the first half comes'); let heard = a.t.cut(); a.release('more'); await a.quiet(1); await a.t.back(heard); await a.until(() => a.has(/point 520$/), 'the end of the reply'); await a.rest();
  // (the row about the effort goes ten seconds behind the start: of two full screens one may still have it, and one row less at its top. First try of a hosted run, 01-01)
  const now1 = seenBy(a), mine = besides(now1, never.end1).rows, whole = besides(never.end1, now1).rows; ok(mine.length >= W.ROWS - 1 && JSON.stringify(mine) === JSON.stringify(whole), `the hub ends in the middle of a long reply: the new one has the same ${mine.length} rows`, mine.map((r, i) => (r === whole[i] ? null : `${i}: ${JSON.stringify(r)} / ${JSON.stringify(whole[i])}`)).filter(Boolean).slice(0, 10));
  const ns = a.t.told.map((o) => (o.type === 'now' || o.type === 'again' ? 0 : o.n)).filter(Boolean); ok(ns.every((n, i) => n === i + 1) && a.came('Stop').length === 1 && a.t.told.filter((o) => o.type === 'now').pop().facts.pid === pid, 'no kept line is lost, none told twice, and it is the same program', [ns.filter((n, i) => n !== i + 1).slice(0, 5), a.came('Stop').length]);

  const steps = [{ stands: [{ row: { up: 0 }, is: '$' }], write: Array.from('slowly typed'), gap: 60, then: [{ typed: 'slowly typed', head: BOX }], ms: 4000 }, { stands: [{ typed: 'slowly typed', head: BOX }], write: ['\r'], then: [{ row: { up: 0 }, is: '$' }], ms: 4000 }];
  const asked = a.asked().length; a.t.session.play(steps, 'p-left'); await a.until(() => a.has(/^\$\s+slow/), 'its first letters'); heard = a.t.cut(); await a.quiet(asked + 1); await a.t.back(heard); await a.until(() => a.t.told.some((o) => o.type === 'play' && o.id === 'p-left' && o.state !== 'begun'), 'how the plan ended'); await a.rest();
  ok(a.t.told.some((o) => o.type === 'play' && o.id === 'p-left' && o.state === 'done') && a.last().endsWith('slowly typed'), 'a plan whose hub ended plays on to its end, and the new hub hears of it', a.t.told.filter((o) => o.type === 'play'));

  a.onCall('PermissionRequest', () => a.HOLD); await a.type('go Q'); await a.rest(); a.t.session.keys('\r'); await a.until(() => a.asked().length === asked + 2, 'the model is asked'); heard = a.t.cut();
  for (const end = Date.now() + 8000; Date.now() < end && !((a.side() || {}).hooks === 1);) await a.sleep(20); await a.t.back(heard); await a.until(() => a.dialog() && a.came('PermissionRequest').length === 1, 'the question'); await a.rest();
  const now = a.t.told.filter((o) => o.type === 'now').pop(); ok(now.held.length === 1 && now.held[0].name === 'PermissionRequest', 'a question nobody was there for: the new hub hears of it, and that it is still held', now); a.came('PermissionRequest')[0].reply(a.allow()); await a.until(() => a.has(/^ran-Q$/), 'the result'); await a.rest(); ok(a.has(/^ran-Q$/), 'its answer reaches the program');

  ok(fs.existsSync(a.t.sock), 'dtach’s socket stands'); a.write('/exit'); await a.rest(); a.write('\r'); const ended = await a.gone(8000), exit = a.t.told.find((o) => o.type === 'exit'); for (const end = Date.now() + 3000; Date.now() < end && fs.existsSync(a.t.sock);) await a.sleep(20);
  ok(ended && !!exit && exit.code === 0 && !fs.existsSync(a.t.sock), 'the program ends: its code is told, and dtach and its socket are gone', [ended, exit, fs.existsSync(a.t.sock)]);
});

console.log('④ its size, asked of the program');
const sized = path.join(ROOT, 'sized.mjs'); fs.writeFileSync(sized, "const say = (w) => console.log(`${w} ${process.stdout.columns}x${process.stdout.rows}`); say('begins'); process.stdout.on('resize', () => say('resized')); process.stdin.setRawMode(true); process.stdin.on('data', (d) => say(`got ${String(d)}`));\n");
await world('sized', async (a) => {
  await a.until(() => a.has(/^begins /), 'its first row'); a.t.resize(60, 10); await a.sleep(200); a.write('x'); await a.until(() => a.has(/^got x /), 'a letter'); const heard = a.t.cut(); await a.t.back(heard); await a.until(() => a.has(/^got x /), 'its screen again'); a.t.resize(70, 20); await a.sleep(200); a.write('y'); await a.until(() => a.has(/^got y /), 'another'); const own = `${W.COLS}x${W.ROWS}`;
  ok(a.screen().join('|') === `begins ${own}|got x ${own}|got y ${own}`, 'behind dtach too the program has our size, whoever attaches with what window, and is told of no other', a.screen());
}, { program: sized });

console.log('⑥ red');
const src = fs.readFileSync(path.join(REPO, 'src/server/interactive-session.js'), 'utf8'), red = mutantCopies('interactive-lives', REPO).load('src/server/interactive-session.js', anchored(src, "    if (l[0] === '\\x1b') l = l.replace(DTACH, '');", '', 'dtach’s letters are not known'), 'glued');
const root = path.join(ROOT, 'red'); fs.mkdirSync(root, { recursive: true }); let came = ''; const b = await openBench({ root, scene, knobs: { pace: 0.1 }, terminal: wrapped({ kept: DTACH, hub: (o) => { const h = red.create({ ...o, helloMs: 60000 }), feed = h.feed; h.feed = (t) => { came += t; return feed(t); }; return h; } }) }), T = b.terminal;   // (it says its hello once: the second one would be heard. What the wrapper says by itself, a second after its last line, is over before the new hub comes)
try { for (const end = Date.now() + 8000; Date.now() < end && !b.came('SessionStart').length;) await b.sleep(20); const were = T.told.filter((o) => o.type === 'now').length; const heard = T.cut(); await b.sleep(1300); came = ''; await T.back(heard); for (const end = Date.now() + 8000; Date.now() < end && !/"type":"snapshot"[^\n]*\n/.test(came);) await b.sleep(20); await b.sleep(100); const after = T.told.filter((o) => o.type === 'now').length; ok(were > 0 && /\x1b\[J\{"type":"now"/.test(came) && /"type":"snapshot"/.test(came) && after === were && !T.shown(), 'RED: the answer to its hello stands behind dtach’s first letters and is not heard; whose screen comes behind it is not known, and it is not shown', [were, after, !!T.shown(), came.slice(0, 60)]); } finally { await b.end(); }
report();
