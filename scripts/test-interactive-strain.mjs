#!/usr/bin/env node
// THE WRAPPER OF AN INTERACTIVE CONVERSATION ON A BAD DAY (data/bin/interactive-wrapper.js with src/server/interactive-session.js; row
// B-1c52: the third mode, Chat (interactive)). The program behind it is a small script (scripts/lib/interactive-strained.mjs) that prints, waits
// and calls on a key. No program of a vendor is started. What it does in the middle of a look is test-interactive-looks's part.
//   ① a program that prints without a pause: its screen is seen, a plan ends in its own time, a person's key still goes in; the same while
//     nobody looks at the screen: a plan plays to its end, and that of a flood, of which always something lies unread, stops because nobody can say
//     what stands; a key goes in, none on a screen of before; who begins to look then gets a screen, and one who is gone again holds nothing up
//   ② a hub that stands still while the program calls: nothing stops, nothing is lost below the bounds, and past them the lost lines are named
//   ③ the screen a key was pressed on: replaced a moment ago it goes in, replaced long ago it does not; who looked away and looks again
//   ④ the wrapper itself stands still (its machine slept): a plan whose words came meanwhile is done, a key on the old screen is not
//     pressed, nor is a plan's because a call has ended meanwhile; a call and the end of the one before it keep their order
//   ⑤ its journal taken away while it runs, or not to be written for a while; a big frame whose file is not there
//   ⑥ RED: a wrapper whose clock alone ends the time of a step; ① without its cures: no look while something is unread, no time that goes on while the
//     program is stopped, nothing that is read to its end for who begins to look. Each copy says by a file when what the wrapper would do there was due and it did not
//     do it, and how it stood then: no scene waits to see that nothing comes, for a machine that has no time makes every such wait too long
import fs from 'node:fs';
import path from 'node:path';
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { AT_ONCE, badDay, inGroups } from './lib/interactive-strained.mjs';
const T0 = Date.now(), J = JSON.stringify, { ok, report } = checker({ whole: true }), { world, waits, wrote, says, hears, slept, patient, hasty, caught, SLOWLY, LESS, SOONER, full } = badDay('interactive-strain', ok), HALF = ['waiting > MB', 'waiting > 524288', 'half of it lies unread'];
/** what a copy wrote down at the moment it left out what was due (a file that is there may be empty for an instant) */
const fact = async (a, what) => { let f; await a.until(() => { try { f = JSON.parse(fs.readFileSync(`${a.t.journal}.fact`, 'utf8')); return true; } catch { return false; } }, what); return f; };

console.log(`① to ⑥, ${AT_ONCE} at a time`);
await inGroups([
  () => world('flood', async (a) => {
    a.write('f'); await a.until(() => a.t.shown().rows.some((x) => /^flood \d/.test(x)), 'its first rows'); const was = a.t.shown().rev; await a.until(() => a.t.shown().rev > was + 3, 'more of them'); ok(a.t.shown().rev > was + 3, 'the screen of a flood is seen while it runs', [was, a.t.shown().rev]); const r = await a.t.session.play(waits('never', [], 300)), k = await a.key('s'); await a.until(() => a.has(/^stopped$/), 'it stops');
    ok(r.state === 'stopped' && ['unread', 'then'].includes(r.why) && k.type === 'pressed', `megabytes without a pause: the plan ends (${r.why}), and a key goes in`, [r.state, r.why, k]); await a.until(() => a.t.session.keys('l').then((x) => x.type === 'pressed'), 'a key'); await a.until(() => a.has(/^line \d+$/), 'it goes on'); ok(a.has(/^line \d+$/), 'and behind it everything is as before');
  }, patient),
  () => world('rewrites', async (a) => {
    const log = () => fs.readFileSync(path.join(a.ROOT, 'interactive-wrapper.log'), 'utf8').split('\n').filter((l) => /could not be rewritten/.test(l)), stands = `${a.t.journal}.${JSON.parse(fs.readFileSync(a.t.meta, 'utf8')).pid}.tmp`; fs.mkdirSync(stands);   // where the new file would be written stands a folder
    a.write('m'); await a.until(() => a.came('Note').length === 30, 'all of them'); await a.sleep(2300); const lacks = !wrote(a.t.journal, 30); fs.rmdirSync(stands); for (const end = Date.now() + 8000; Date.now() < end && !wrote(a.t.journal, 30);) await a.sleep(20);
    const lines = fs.readFileSync(a.t.journal, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((o) => o.type === 'call').map((o) => o.body.i); ok(lacks && J(lines) === J(Array.from({ length: 30 }, (_, i) => i + 1)) && log().length === 1, 'a journal that cannot be written for a while: the calls are heard all the same, it is tried again until it stands, whole, and the log says it once', [lacks, lines, log()]);
  }),
  () => world('dense', async (a) => {
    a.write('d'); await a.until(() => a.has(/^dense \d{2}$/), 'it prints'); const r = await a.t.session.play(waits('never', [], 300)), k = await a.key('s'); await a.until(() => a.has(/^stopped$/), 'it stops');
    ok(r.state === 'stopped' && ['unread', 'then'].includes(r.why) && k.type === 'pressed', `a row every millisecond: a plan whose words never come ends in its time (${r.why}), and a key goes in`, [r.state, r.why, k]);
  }, patient),
  () => world('unwatched', async (a) => {
    a.t.leaves(); const r = await a.t.session.play(waits('line 1', ['l'], 4000)); ok(r.state === 'done' && r.wrote === 1, 'nobody looks at the screen: a plan plays to its end all the same', r);
  }, patient),
  () => world('opens', async (a) => {
    a.t.leaves(); a.write('f'); await full(a); a.t.looks(); await a.until(() => a.t.shown(), 'a whole screen'); const rows = (a.t.shown() || { rows: [] }).rows; a.t.leaves(); a.t.looks(); a.t.leaves(); const k = await a.key('s'); a.t.looks(); await a.until(() => a.has(/^stopped$/), 'it stops');
    ok(rows.some((x) => /^x+$/.test(x)) && k.type === 'pressed' && a.has(/^stopped$/), 'who begins to look in the middle of it gets a whole screen; one who is gone again in the same moment holds nothing up: the program goes on, and reads its key', [rows.length, k]);
  }, caught('opens', ...SLOWLY, LESS)),
  () => world('red-opens', async (a) => { a.t.leaves(); a.write('f'); await full(a); a.t.looks(); const n = await fact(a, 'the program is let go on'); ok(n > 0, `RED: nothing is owed to who begins to look: the program is let go on while a screen is wanted and ${n} pieces lie unread (the wrapper waits until none does)`, n); }, caught('red-opens', ...SLOWLY, HALF, ['wantsSnapshot = true; owed ||= now();', 'wantsSnapshot = true;', 'nothing is owed'],
    // (it goes on reading when the screen is wanted, however late that word comes; and let go on below 65536 letters, there lie fifteen pieces at the least)
    ['still = () => ', "still = () => (fs.existsSync(`${journalFile}.full`) && !wantsSnapshot && !fs.existsSync(`${journalFile}.fact`)) || ", 'it stands still until a screen is wanted, too'],
    ['{ paused = false; child.resume(); }', "{ paused = false; if (wantsSnapshot && !fs.existsSync(`${journalFile}.fact`)) fs.writeFileSync(`${journalFile}.fact`, String(unread)); child.resume(); }", 'how much lay unread as it was let go on'])),
  () => world('behind', async (a) => {
    const old = a.t.shown().rev; a.t.leaves(); a.write('f'); await full(a); const from = Date.now(), q = await a.t.session.play(waits('never', [], 300)), ms = Date.now() - from, was = await a.key('l', old), k = await a.key('s');
    ok(q.state === 'stopped' && q.why === 'unread' && q.step === 1 && q.wrote === 0 && was.code === 'old-screen' && k.type === 'pressed', `nobody looks, and always something lies unread: a plan ends by the word for it (${q.why}, ${ms} ms), a key on the screen of before does not go in, and one that names none does`, [q, was, k]);
  }, caught('behind', ...SLOWLY, SOONER)),
  () => world('red-behind', async (a) => { a.t.leaves(); a.write('f'); await full(a); void a.t.session.play(waits('never', [], 300)); void a.key('s'); const f = await fact(a, 'a second of its own time is over'); ok(J(f) === J([['play', 'keys'], false]), 'RED: no look is taken while something is unread: a second later the plan has not begun, and the key stands behind it', f); }, caught('red-behind', ...SLOWLY,
    ['if (!unread || vain === null) round();', "if (!unread) round(); else if (inbox.length > 1 && run() - o.from > READ_MS && !fs.existsSync(`${journalFile}.fact`)) fs.writeFileSync(`${journalFile}.fact`, JSON.stringify([inbox.map((x) => x.ask.type), !!playing]));", 'no look for the first'])),
  () => world('red-run', async (a) => { a.t.leaves(); a.write('f'); await full(a); void a.t.session.play(waits('never', [], 300)); const [own, right] = await fact(a, 'the end of the plan is due'); ok(right > 1200 && own <= 1200, `RED: the time it ran is not asked while the program is stopped: the plan was to end after ${right} ms of it, and by this one's clock ${own} were over`, [own, right]); }, caught('red-run', ...SLOWLY, ['FLOOD_MS = 3000', 'FLOOD_MS = 1200', 'a while of its own'],
    // (two clocks: its own, which is not asked as a piece is read, and beside it the wrapper's, which is asked wherever that one is and there too; so it is never behind)
    ['const run = () => { const t = now(); ran +=', 'const RIGHT = { ran: 0, at: now(), from: 0 }, asked2 = () => { const t = now(); RIGHT.ran += Math.min(t - RIGHT.at, 100); RIGHT.at = t; }; const run = () => { asked2(); const t = now(); ran +=', 'the clock of the wrapper beside its own'], ['24); run(); unread--;', '24); asked2(); unread--;', 'not asked'], ['else vain ??= run(); then(); };', 'else if (vain === null) { vain = run(); RIGHT.from = RIGHT.ran; } then(); };', 'since when each look is vain'],
    ["if (vain !== null && run() - vain > FLOOD_MS && W.overdue(playing, now() - FLOOD_MS)) breakOff('unread');", "const own = vain === null ? 0 : run() - vain, right = RIGHT.ran - RIGHT.from; if (vain !== null && right > FLOOD_MS && own <= FLOOD_MS && W.overdue(playing, now() - FLOOD_MS) && !fs.existsSync(`${journalFile}.fact`)) fs.writeFileSync(`${journalFile}.fact`, JSON.stringify([own, right].map(Math.round))); if (vain !== null && own > FLOOD_MS && W.overdue(playing, now() - FLOOD_MS)) breakOff('unread');", 'when the end is due by the one and not by the other'])),
  () => world('away', async (a) => {
    a.t.still(true); a.t.raw(`\n${J({ type: 'keys', id: 'm1', bytes: 'ml' })}\n`); for (const end = Date.now() + 15000; Date.now() < end && !wrote(a.t.journal, 30);) await a.sleep(50); ok(wrote(a.t.journal, 30), 'a hub that stands still stops nobody'); a.t.leaves(); await a.sleep(3300); a.t.still(false); await a.until(() => a.came('Note').length === 30, 'all of them'); a.t.looks(); await a.until(() => a.t.shown(), 'a whole screen');
    const k = await a.key('l', a.t.shown().rev); ok(k.type === 'pressed', 'who looked away while a change of the screen waited for the hub, and looks again: a key on the new screen goes in', k);
  }),
  () => world('order', async (a) => {
    let looked = false, end = 0, last = 0; const at = (f) => a.t.told.findLastIndex(f);
    for (let k = 0; k < 3 && !looked; k++) { a.write('c'); await a.until(() => a.came('Ask').length === k + 1, 'the held call'); a.stop('SIGSTOP'); await a.sleep(2200); looked = a.came('Last').length === k; a.stop('SIGCONT'); await a.until(() => a.came('Last').length === k + 1, 'the next call'); end = at((o) => o.type === 'call-end' && o.by === 'program'); last = at((o) => o.type === 'call' && o.name === 'Last'); }
    ok(looked && end > 0 && last > end, 'a held call that was broken off, and the next one, found together: their order stays', [looked, end, last]);
  }),
  () => world('slept-key', async (a) => {
    const old = a.t.shown().rev; a.write('p'); await hears(a, 'got', 'the program has the letter'); a.stop('SIGSTOP'); await a.sleep(3600); await hears(a, 'went', 'it has printed'); const p = a.key('l', old); await a.sleep(50); a.stop('SIGCONT'); const k = await p, had = { got: says(a, 'got'), printed: says(a, 'went') }; await a.until(() => a.has(/^printed$/), 'its row');
    ok(had.got && had.printed && k.code === 'old-screen' && !a.has(/^line/), 'a key pressed on the screen of before is not pressed on the one that came meanwhile', { answer: k, program: had, was: old, stands: a.t.shown() && { rev: a.t.shown().rev, rows: a.t.screen().slice(-4) } });
  }),
  () => world('title', async (a) => {
    const old = a.t.shown().rev; a.write('t'); await a.until(() => a.lines('pressed').length === 1, 'it is pressed'); await a.sleep(3500); const one = await a.key('l', old); await a.until(() => a.has(/^line 1$/), 'its row'); const two = await a.key('l', old);
    ok(a.t.shown().rev > old && one.type === 'pressed' && two.type === 'pressed', 'a program that says a word and changes no letter: the screen stands on, and two keys in one go are both pressed on it', [one, two]);
  }),
  () => world('seen', async (a) => {
    const first = a.t.shown().rev; a.write('l'); await a.until(() => a.has(/^line 1$/), 'another screen'); const soon = await a.key('l', first); await a.until(() => a.has(/^line 2$/), 'its row'); await a.sleep(3300);
    const now = a.t.shown().rev, late = await a.key('l', first), right = await a.key('l', now); await a.until(() => a.has(/^line 3$/), 'its row'); await a.sleep(200); ok(soon.type === 'pressed' && now > first && late.code === 'old-screen' && right.type === 'pressed' && !a.has(/^line 4$/), 'a key on the screen of a moment ago goes in; on one that was replaced long ago it does not; on the one that stands it does, however long that stands', [soon, late, right]);
  }),
  () => world('calls', async (a) => {
    let looked = false, r = null; for (let k = 1; k < 4 && !looked; k++) { a.write('w'); await a.until(() => a.came('Short').length === k, 'the held call'); const n = a.lines('play').length, p = a.t.session.play([{ stands: [{ calls: 0 }, { nowhere: `other ${k}`, how: 'is' }], write: ['l'], then: [{ row: { end: 1 }, begins: 'line' }], ms: 3000 }]); await a.until(() => a.lines('play').length > n, 'it plays'); a.stop('SIGSTOP'); await a.sleep(2800); await hears(a, `other${k}`, 'it has printed'); looked = a.lines('play').length === n + 1; a.stop('SIGCONT'); r = await p; }
    ok(looked && r.state === 'stopped' && r.why === 'stands' && r.wrote === 0 && a.lines('call-end').every((o) => o.by === 'time') && !a.has(/^line/), 'a call whose time ended while the wrapper stood still: the plan that waited for it meets the screen that stands now', [looked, r, a.lines('call-end')]);
  }),
  () => world('slept', async (a) => {
    await slept(a); ok(a.r.state === 'done', 'its words came while the wrapper stood still, longer than the step may take: they are read before the time is over', a.r);
  }),
  () => world('red', async (a) => { await slept(a); ok(a.r.state === 'stopped' && a.r.why === 'then', 'RED: a wrapper whose clock alone ends the time stops the plan whose words are there', a.r); }, { wrapper: hasty }),
  () => world('still', async (a) => {
    a.t.still(true); a.t.raw(`\n${J({ type: 'keys', id: 'm1', bytes: 'm' })}\n`); for (const end = Date.now() + 15000; Date.now() < end && !wrote(a.t.journal, 30);) await a.sleep(50); const none = a.came('Note').length, all = wrote(a.t.journal, 30); a.t.still(false);
    await a.until(() => a.came('Note').length === 30, 'all of them'); ok(all && none < 30 && J(a.came('Note').map((c) => c.body.i)) === J(Array.from({ length: 30 }, (_, i) => i + 1)) && !a.lines('missing').length, 'six megabytes for a hub that stands still: the program goes on, and every call is there when it moves again', [all, none, a.came('Note').length]);
    a.t.leaves(); await a.t.session.settled(); await a.sleep(200); a.t.still(true); for (const [k, to] of [['m2', 60], ['m3', 90]]) { a.t.raw(`\n${J({ type: 'keys', id: k, bytes: 'm' })}\n`); for (const end = Date.now() + 15000; Date.now() < end && !wrote(a.t.journal, to);) await a.sleep(50); }
    ok(wrote(a.t.journal, 90), 'it goes on past every bound'); a.t.still(false);   // nobody looks, so no screen says up to which number it has come: the wrapper itself does
    await a.until(() => a.came('Note').some((c) => c.body.i === 90), 'the last one'); await a.t.session.settled(); const is = a.came('Note').slice(30).map((c) => c.body.i), miss = a.lines('missing').reduce((n, o) => n + o.to - o.from + 1, 0);
    ok(is.every((x, k) => !k || x > is[k - 1]) && is.length + miss >= 60, `twelve more: ${is.length} are there, once and in order, the last one too, the lost lines are named (${miss})`, [is, miss]); const k = await a.key('l'); ok(k.type === 'pressed', 'and a key goes in', k);
  }, { loses: true }),
  () => world('taken', async (a) => {
    fs.unlinkSync(a.t.journal); a.write('m'); await a.until(() => a.came('Note').length === 30, 'all of them'); await a.until(() => a.has(/^made 30$/), 'its row'); await a.sleep(100); const files = fs.readdirSync(path.dirname(a.t.journal)).filter((f) => f.startsWith(path.basename(a.t.journal)));
    ok(!files.length && /taken away/.test(fs.readFileSync(path.join(a.ROOT, 'interactive-wrapper.log'), 'utf8')), 'a journal that was taken away is not made again, and what the program calls is still heard', files);
    a.t.raw(`\n${J({ type: 'file', name: `${path.basename(a.t.journal)}.ask-none`, id: 'p9' })}\n${J({ type: 'file', name: `${path.basename(a.t.journal)}.ask-none`, call: 5 })}\n${J({ type: 'file', name: 'another.file', id: 'p8' })}\n`); await a.until(() => a.lines('refused').length === 3, 'three refusals'); ok(J(a.lines('refused').map((o) => [o.id ?? o.call, o.code])) === J([['p9', 'no-file'], [5, 'no-file'], ['p8', 'no-file']]), 'a big frame whose file is not there is refused, and it is said whose it was', a.lines('refused'));
  }),
]);
console.log(`  (${Date.now() - T0} ms)`);
report();
