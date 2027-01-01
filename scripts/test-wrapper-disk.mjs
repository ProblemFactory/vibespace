#!/usr/bin/env node
// WHAT A CHAT WRITES TO THE DISK WHILE IT WORKS (row B-f955, the wrappers' half, 主开发 r18792 / r18805, lane card-door-in-chat; src/said-journal.js). Each line a wrapper says stood behind its file before it was said, and
// yet the whole file, half a megabyte and more, was written anew every second or two, and the small side file synced at each piece of an answer. Now the lines stand where they are put, a text's pieces of a tenth of a
// second are one line, and the side file is written where it changed. The four REAL wrappers over a stand-in program each (scripts/lib/wrapper-world.mjs); no agent program, no hub, nothing of anybody's.
//   ① THE RULE, pure: when the whole file is due, when the file is let go and what an append does that finds another one or none, how pieces are joined and which time they have
//   ② A FILE THAT IS POURED FULL stays within its ring and 256 KB. RED: never written whole. THE FIGURES: bytes and synced writes a second of each wrapper, at rest, at work and while it writes an answer, before (the same wrappers with the rule taken out) and now
// While an answer is written, before and now, is measured in the FAST part twin scripts/test-wrapper-disk-answers.mjs (this file, WRAPPER_DISK_PART=answers; 主开发 r19419, lane bl-ci): a chat of its own there, poured full as here
// Who ends in the middle of an answer, and what the file has then: test-wrapper-ends. Run: node scripts/test-wrapper-disk.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { wrapperWorld, REPO, sleep } from './lib/wrapper-world.mjs';
import { checker } from './lib/check.mjs';

const { ok, report } = checker({ whole: true }), J = JSON.stringify, W = wrapperWorld('wrapper-disk'), { HOME, SJ, SJ_SRC, SRC, WR, BACKEND, KINDS, WRITERS, upTo, text, tree, start, drawn, lettersOf } = W;

const ANSWERS = process.env.WRAPPER_DISK_PART === 'answers';
// ── as it was: the whole file at each timer, each piece a line, the side file at each ask. The journal of then knows none of the three words, so these are also the wrappers beside an older one, in the middle of an update ──
const WAS_SJ = anchored(anchored(anchored(SJ_SRC, 'stands() { return armed', 'stoodOnce() { return armed', 'the timer at each line'), 'rest(turnRuns) {', 'restOnce(turnRuns) {', 'never let go'), 'module.exports = { create, createPieces,', 'module.exports = { create,', 'each piece a line');
const was = { 'src/said-journal.js': WAS_SJ, [WR.cc]: anchored(anchored(SRC.cc, 'if (text === metaText) return null;', '', 'the side file at each ask'), 'if (must && (!stood || ringEdited))', 'if (must)', 'the whole file for a turn\'s end'), [WR.cx]: anchored(anchored(SRC.cx, 'if (text === metaText) return;', '', 'the side file at each ask'), 'if (!meta.streaming && meta.activeTurnId) { meta.streaming = true; scheduleMeta(); }', 'meta.streaming = true; scheduleMeta();', 'at each piece'), [WR.acp]: anchored(SRC.acp, 'if (text === metaText) return;', '', 'the side file at each ask'), [WR.agy]: anchored(SRC.agy, 'if (text === metaText) return;', '', 'the side file at each ask') };

try {
  if (!ANSWERS) {
  console.log('① THE RULE');
    const f = path.join(HOME, 'rule.buf'); let ring = '', full = 0; const fake = { openSync: fs.openSync, writeSync: (...a) => { if (fake.fails) throw Object.assign(new Error('full'), { code: 'ENOSPC' }); return fs.writeSync(...a); } }, j = SJ.create({ file: f, fs: fake, rewrite: () => { fs.writeFileSync(f, ring); full++; j.rewritten(); } }), put = (t) => { ring += t; j.add(t); return j.flush(); };
    const first = j.stands(); put('a\n'); const one = j.stands(); put('b'.repeat(SJ.REWRITE_AFTER) + '\n'); const much = j.stands(); fs.writeFileSync(f, ring); j.rewritten(); const again = j.stands(); fake.fails = true; const failed = put('c\n'), behindIt = j.stands(); j.close();
    ok(first === false && one && !much && again && failed === false && !behindIt && full === 1, 'no whole file is due while what was said stands behind the last one; it is before the first, once 256 KB stand behind it, and where an append failed', { first, one, much, again, failed, behindIt, full });
    // let go between turns: nobody holds it then, and a line that finds it gone, or another one under its name, has it written whole
    const g = path.join(HOME, 'let-go.buf'), opens = [], holds = () => { try { fs.fstatSync(opens.at(-1)); return true; } catch { return false; } }, seen = []; let r2 = '', wholes = 0, turn = false;
    const k = SJ.create({ file: g, fs: { openSync: (...a) => { opens.push(fs.openSync(...a)); return opens.at(-1); }, writeSync: fs.writeSync }, rewrite: () => { fs.writeFileSync(g, r2); wholes++; k.rewritten(); } }), line2 = (t) => { r2 += t; k.add(t); const on = k.flush(); seen.push(`${t.trim()}:${on ? '' : 'refused '}${holds() ? 'held' : 'let go'}, ${wholes} whole${text(g) === r2 ? '' : ', NOT the ring'}`); };
    line2('a\n'); line2('b\n'); k.rest(() => turn); const atEnd = holds(); line2('c\n'); fs.rmSync(g); line2('d\n'); line2('e\n'); fs.writeFileSync(g + '.x', 'x'); fs.renameSync(g + '.x', g); line2('f\n'); turn = true; line2('g\n'); line2('h\n');
    k.add('i\n'); r2 += 'i\n'; k.rest(() => turn); const waits = holds(); k.flush(); const behind = holds(); line2('j\n'); fs.closeSync(opens.at(-1)); k.rest(() => false); const n1 = wholes, is = text(g) === r2; k.close();
    ok(J(seen) === J(['a:let go, 1 whole', 'b:held, 1 whole', 'c:let go, 1 whole', 'd:let go, 2 whole', 'e:let go, 2 whole', 'f:let go, 3 whole', 'g:held, 3 whole', 'h:held, 3 whole', 'j:held, 3 whole']) && !atEnd && waits && !behind && n1 === 4 && is, 'at a turn\'s end the file is let go, behind what was still to come, and by each line until a turn runs; one that is gone or is another is written whole at once, and so it is where the close is refused (a network folder says there that a write did not land)', { seen, atEnd, waits, behind, n1, is });
    let clock = 0, due = []; const real = [globalThis.setTimeout, globalThis.clearTimeout]; globalThis.setTimeout = (fn, ms) => { due.push({ fn, at: clock + ms }); return due.length; };
    const pass = (ms) => { for (const to = clock + ms; ;) { const t = due.sort((a, b) => a.at - b.at)[0]; if (!t || t.at > to) { clock = to; return; } due.shift(); clock = t.at; t.fn(); } };
    const play = (alone, steps) => { clock = 0; due = []; const lines = [], p = SJ.createPieces({ write: (r) => lines.push(`${clock}:${r}`), alone }); for (const [ms, key, t] of steps) { pass(ms); if (key === 'now') { p.now(); lines.push(`${clock}:${t}`); } else p.add(key, t, (x) => `${key}=${x}`); } pass(1000); return lines.join(' '); };
    const joined = play(false, [[0, 'a', '1'], [10, 'a', '2'], [10, 'a', '3'], [90, 'a', '4'], [300, 'a', '5']]), two = play(false, [[0, 'a', '1'], [1, 'b', '2'], [1, 'a', '3'], [1, 'b', '4']]), one1 = play(true, [[0, 'a', '1'], [1, 'b', '2'], [1, 'a', '3'], [1, 'b', '4']]), line = play(true, [[0, 'a', '1'], [1, 'a', '2'], [1, 'now', 'LINE'], [1, 'a', '3']]);
    const poured = play(false, [[0, 'a', '1'], [1, 'a', '2'], [1, 'a', '3'.repeat(SJ.PIECES_MOST)], [1, 'a', '4']]).split(' ').map((l) => l.slice(0, 12)).join(' ');
    clock = 0; due = []; const times = [], q = SJ.createPieces({ write: (r) => times.push(r), clock: () => clock }), came = (ms, key) => { pass(ms); q.add(key, '-', (x, at) => `${key}${x}${at}`); };
    came(0, 'a'); came(10, 'b'); came(10, 'a'); came(10, 'b'); pass(5); q.now(); [globalThis.setTimeout, globalThis.clearTimeout] = real;
    ok(times.join(' ') === 'a-0 b--30 a-20', 'a piece has the time at which its last letters came, whenever it goes out', times);
    ok(joined === '0:a=1 100:a=23 200:a=4 410:a=5' && two === '0:a=1 100:b=24 100:a=3' && one1 === '0:a=1 2:b=2 3:a=3 100:b=4' && line === '0:a=1 2:a=2 2:LINE 100:a=3' && poured === '0:a=1 2:a=23333333 100:a=4', 'the first piece at once, what comes in a tenth of a second behind it as one; two texts side by side each its own, or in their order where the order says something; and whoever asks has what is held in front of its own line; a text that is poured out goes at 64 KB', { joined, two, one1, line, poured });
  }

  console.log('② THE FIGURES (bytes and synced writes a second)');
  {
    const REST = 500, WORK = 7, WRITE = 160;
    const RING = Object.fromEntries(KINDS.map((k) => [k, SRC[k].includes('NUMBERS.cut(') ? SJ.RING_MOST : Number(/const MAX_BUFFER = (\d+);/.exec(SRC[k])[1])])), most = (k) => RING[k] + SJ.REWRITE_AFTER;   // (a ring whose lines have numbers is cut a hundred thousand characters at a time)
    /** `parts`: what this one chat does: at rest and at work here, an answer written in the part twin (Claude's in pieces is a chat of its own: its wrapper's timer is two seconds, and each part waits for it) */
    const one = async (kind, root, much = false, parts = ANSWERS ? ['full', 'write'] : ['rest', 'work']) => {
      const c = await start(kind, root), rows = {}, over = async (name, run) => { await sleep(60); const a = c.count(), t0 = Date.now(); await run(); await sleep(60); const b = c.count(), s = (Date.now() - t0) / 1000; rows[name] = { whole: Math.round((b.whole - a.whole) / s), behind: Math.round((b.behind - a.behind) / s), side: Math.round((b.side - a.side) / s), syncs: Math.round(10 * (b.syncs - a.syncs) / s) / 10 }; };
      const calm = async () => { for (let was = '', at = Date.now(), by = at + 60000; ;) { const N = c.count(), sum = J([N.whole, N.behind, N.side]); if (sum !== was) { was = sum; at = Date.now(); } else if (Date.now() - at >= (kind === 'cc' ? 2200 : 1200) && (much || text(c.buf).length <= most(kind) || Date.now() > by)) return; await sleep(50); } };   // (nothing is on its way to the disk any more: its timer is two seconds there, one here; a crowded machine's comes later, and a file that holds more than it may says that its whole write is still owed)
      const full = much || parts.includes('work') || parts.includes('full'); if (full) { c.ask({ fill: 300 }); await c.did('fill'); await calm(); } const size = text(c.buf).length; if (much) { await c.end(); return size; }   // a ring that is full, as after some hours, and 256 KB more
      for (let i = 0; full && i < 9 && text(c.buf).length > RING[kind]; i++) { c.ask({ fill: 9 }); await c.did('fill'); await calm(); }   // (a machine that took more than the timer's second for it may have a good part of those behind the whole file: its next one is not to fall into the figures)
      if (parts.includes('rest')) await over('rest', () => sleep(REST)); await c.turn(); await calm();
      if (parts.includes('work')) await over('work', async () => { c.ask({ work: WORK }); await c.did('work'); });
      if (parts.includes('write')) { if (parts.includes('work')) await calm(); await over('write', async () => { c.ask({ write: WRITE }); await c.did('write'); }); }
      let has = null; if (parts.includes('write')) for (const by = Date.now() + 5000; ; await sleep(50)) { has = drawn(kind, text(c.buf)); if (has === upTo(WRITE) || Date.now() > by) break; }   // (a disk that is slow to sync holds the wrapper of before)
      const lines = lettersOf(kind, text(c.buf)).length; await c.end(); return { ...rows, has, lines, size };
    };
    const HERE = ANSWERS ? WRITERS : KINDS, old = tree(was), never = tree({ 'src/said-journal.js': anchored(SJ_SRC, 'const REWRITE_AFTER = 256 * 1024;', 'const REWRITE_AFTER = 1e9;', 'never whole again') }), writing = ANSWERS && Promise.all([one('cc', REPO, false, ['write']), one('cc', tree({ [WR.cc]: anchored(SRC.cc, "if (msg.type === 'stream_event') { LETTERS?.event(msg); return; }", "if (msg.type === 'stream_event') LETTERS?.event(msg);", 'the pieces go on') }), false, ['write'])]), poured = !ANSWERS && Promise.all(KINDS.map((k) => one(k, never, true))), all = await Promise.all(HERE.flatMap((k) => [one(k, old), one(k, REPO)])), T = Object.fromEntries(HERE.map((k, i) => [k, { before: all[2 * i], now: all[2 * i + 1] }])), kb = (n) => (n / 1024).toFixed(1);
    for (const k of HERE) for (const s of ['rest', 'work', 'write']) if (T[k].now[s]) { const f = (r) => `whole ${kb(r.whole)} + behind it ${kb(r.behind)} + side file ${kb(r.side)} KB/s, ${r.syncs} synced/s`; console.log(`  ${BACKEND[k].padEnd(11)} ${s.padEnd(5)} before: ${f(T[k].before[s])} · now: ${f(T[k].now[s])}`); }
    const sum = (r) => r.whole + r.behind + r.side, grew = await poured;
    if (!ANSWERS) {
    ok(KINDS.every((k, i) => T[k].now.size <= most(k) && T[k].now.size > RING[k] / 2 && grew[i] > most(k)), 'more than a megabyte poured into each: its file holds the ring and 256 KB at most; RED (never written whole again): it holds all of it', KINDS.map((k, i) => [k, T[k].now.size, most(k), grew[i]]));
    ok(KINDS.every((k) => sum(T[k].now.rest) === 0 && T[k].now.rest.syncs === 0), 'a chat at rest writes nothing', KINDS.map((k) => [k, T[k].now.rest]));
    ok(KINDS.every((k) => T[k].now.work.whole === 0 && T[k].before.work.whole > 100 * 1024 && T[k].now.work.behind > 1000), 'one that works writes its lines and no whole file; before, more than 100 KB a second', KINDS.map((k) => [k, T[k].before.work.whole, T[k].now.work]));
    console.log('— an answer that is written is measured in the fast part twin test-wrapper-disk-answers');
    } else {
    ok(WRITERS.every((k) => T[k].now.write.whole === 0 && T[k].before.write.whole > 100 * 1024 && T[k].now.write.behind * 2 < T[k].before.write.behind && T[k].now.lines < 40 && T[k].now.has === upTo(WRITE) && T[k].before.has === upTo(WRITE)), 'one that writes an answer the same; its hundred pieces a second are some ten lines, and the answer drawn from the file is whole, before and now', WRITERS.map((k) => [k, T[k].before.write, T[k].now.write, T[k].now.lines, T[k].now.has.length]));
    const [quiet, loud] = await writing; ok(quiet.write.whole === 0 && quiet.write.behind < 4096 && quiet.has === upTo(WRITE) && loud.write.behind > 4 * quiet.write.behind, 'Claude, whose pieces are kept nowhere: the one record of the answer goes behind the file, and no whole write. RED (the pieces go on): each of them stands there', { now: quiet.write, pieces: loud.write });
    ok(T.cx.before.write.syncs > 0.4 && T.cx.now.write.syncs === 0, 'and Codex\'s side file, which was synced again and again meanwhile (up to five times a second, as fast as the disk lets it), is not touched', [T.cx.before.write, T.cx.now.write]);
    }
  }

} catch (e) { ok(false, 'the suite threw: ' + ((e && e.stack) || e)); }
report();
