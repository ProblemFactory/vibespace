#!/usr/bin/env node
// WHAT A CHAT WRITES TO THE DISK WHILE IT WORKS (row B-f955, the wrappers' half, 主开发 r18792 / r18805, lane card-door-in-chat; src/said-journal.js). Each line a wrapper says stood behind its file before it was said, and
// yet the whole file, half a megabyte and more, was written anew every second or two, and the small side file synced at each piece of an answer. Now the lines stand where they are put, a text's pieces of a tenth of a
// second are one line, and the side file is written where it changed. The four REAL wrappers over a stand-in program each (scripts/lib/wrapper-world.mjs); no agent program, no hub, nothing of anybody's.
//   ① THE RULE, pure: when the whole file is due, and how pieces are joined
//   ② THE FIGURES: bytes and synced writes a second of each wrapper, at rest, at work and while it writes an answer, before (the same wrappers with the rule taken out) and now
// Who ends in the middle of an answer, and what the file has then: test-wrapper-ends. Run: node scripts/test-wrapper-disk.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { wrapperWorld, REPO, sleep } from './lib/wrapper-world.mjs';
import { checker } from './lib/check.mjs';

const { ok, report } = checker({ whole: true }), J = JSON.stringify, W = wrapperWorld('wrapper-disk'), { HOME, SJ, SJ_SRC, SRC, WR, BACKEND, KINDS, WRITERS, upTo, text, tree, start, drawn, lettersOf } = W;

// ── as it was: the whole file at each timer, each piece a line, the side file at each ask ──
const WAS_SJ = anchored(anchored(SJ_SRC, 'stands() { return armed && since + pending.length < REWRITE_AFTER; }', 'stands() { return false; }', 'the timer at each line'), 'module.exports = { create, createPieces,', 'module.exports = { create,', 'each piece a line');
const was = { 'src/said-journal.js': WAS_SJ, [WR.cc]: anchored(anchored(SRC.cc, 'if (text === metaText) return null;', '', 'the side file at each ask'), 'if (must && (!stood || ringEdited))', 'if (must)', 'the whole file for a turn\'s end'), [WR.cx]: anchored(anchored(SRC.cx, 'if (text === metaText) return;', '', 'the side file at each ask'), 'if (!meta.streaming) { meta.streaming = true; scheduleMeta(); }', 'meta.streaming = true; scheduleMeta();', 'at each piece'), [WR.acp]: anchored(SRC.acp, 'if (text === metaText) return;', '', 'the side file at each ask'), [WR.agy]: anchored(SRC.agy, 'if (text === metaText) return;', '', 'the side file at each ask') };

try {
  console.log('① THE RULE');
  {
    const f = path.join(HOME, 'rule.buf'); let ring = '', full = 0; const fake = { openSync: fs.openSync, writeSync: (...a) => { if (fake.fails) throw Object.assign(new Error('full'), { code: 'ENOSPC' }); return fs.writeSync(...a); } }, j = SJ.create({ file: f, fs: fake, rewrite: () => { fs.writeFileSync(f, ring); full++; j.rewritten(); } }), put = (t) => { ring += t; j.add(t); return j.flush(); };
    const first = j.stands(); put('a\n'); const one = j.stands(); put('b'.repeat(SJ.REWRITE_AFTER) + '\n'); const much = j.stands(); fs.writeFileSync(f, ring); j.rewritten(); const again = j.stands(); fake.fails = true; const failed = put('c\n'), behindIt = j.stands(); j.close();
    ok(first === false && one && !much && again && failed === false && !behindIt && full === 1, 'no whole file is due while what was said stands behind the last one; it is before the first, once 256 KB stand behind it, and where an append failed', { first, one, much, again, failed, behindIt, full });
    let clock = 0, due = []; const real = [globalThis.setTimeout, globalThis.clearTimeout]; globalThis.setTimeout = (fn, ms) => { due.push({ fn, at: clock + ms }); return due.length; };
    const pass = (ms) => { for (const to = clock + ms; ;) { const t = due.sort((a, b) => a.at - b.at)[0]; if (!t || t.at > to) { clock = to; return; } due.shift(); clock = t.at; t.fn(); } };
    const play = (alone, steps) => { clock = 0; due = []; const lines = [], p = SJ.createPieces({ write: (r) => lines.push(`${clock}:${r}`), alone }); for (const [ms, key, t] of steps) { pass(ms); if (key === 'now') { p.now(); lines.push(`${clock}:${t}`); } else p.add(key, t, (x) => `${key}=${x}`); } pass(1000); return lines.join(' '); };
    const joined = play(false, [[0, 'a', '1'], [10, 'a', '2'], [10, 'a', '3'], [90, 'a', '4'], [300, 'a', '5']]), two = play(false, [[0, 'a', '1'], [1, 'b', '2'], [1, 'a', '3'], [1, 'b', '4']]), one1 = play(true, [[0, 'a', '1'], [1, 'b', '2'], [1, 'a', '3'], [1, 'b', '4']]), line = play(true, [[0, 'a', '1'], [1, 'a', '2'], [1, 'now', 'LINE'], [1, 'a', '3']]);
    const poured = play(false, [[0, 'a', '1'], [1, 'a', '2'], [1, 'a', '3'.repeat(SJ.PIECES_MOST)], [1, 'a', '4']]).split(' ').map((l) => l.slice(0, 12)).join(' ');
    [globalThis.setTimeout, globalThis.clearTimeout] = real;
    ok(joined === '0:a=1 100:a=23 200:a=4 410:a=5' && two === '0:a=1 100:b=24 100:a=3' && one1 === '0:a=1 2:b=2 3:a=3 100:b=4' && line === '0:a=1 2:a=2 2:LINE 100:a=3' && poured === '0:a=1 2:a=23333333 100:a=4', 'the first piece at once, what comes in a tenth of a second behind it as one; two texts side by side each its own, or in their order where the order says something; and whoever asks has what is held in front of its own line; a text that is poured out goes at 64 KB', { joined, two, one1, line, poured });
  }

  console.log('② THE FIGURES (bytes and synced writes a second)');
  {
    const REST = 500, WORK = 7, WRITE = 160;
    const one = async (kind, root) => {
      const c = await start(kind, root), rows = {}, over = async (name, run) => { await sleep(60); const a = c.count(), t0 = Date.now(); await run(); await sleep(60); const b = c.count(), s = (Date.now() - t0) / 1000; rows[name] = { whole: Math.round((b.whole - a.whole) / s), behind: Math.round((b.behind - a.behind) / s), side: Math.round((b.side - a.side) / s), syncs: Math.round(10 * (b.syncs - a.syncs) / s) / 10 }; };
      const calm = async () => { for (let was = '', at = Date.now(); ;) { const N = c.count(), sum = J([N.whole, N.behind, N.side]); if (sum !== was) { was = sum; at = Date.now(); } else if (Date.now() - at >= (kind === 'cc' ? 2200 : 1200)) return; await sleep(50); } };   // (nothing is on its way to the disk any more: its timer is two seconds there, one here)
      c.ask({ fill: 220 }); await c.did('fill'); await calm();   // a ring that is full, as after some hours
      await over('rest', () => sleep(REST)); await c.turn(); await calm();
      await over('work', async () => { c.ask({ work: WORK }); await c.did('work'); });
      if (kind !== 'cc') { await calm(); await over('write', async () => { c.ask({ write: WRITE }); await c.did('write'); }); }
      let has = null; if (kind !== 'cc') for (const by = Date.now() + 5000; ; await sleep(50)) { has = drawn(kind, text(c.buf)); if (has === upTo(WRITE) || Date.now() > by) break; }   // (a disk that is slow to sync holds the wrapper of before)
      const lines = lettersOf(kind, text(c.buf)).length; await c.end(); return { ...rows, has, lines };
    };
    const old = tree(was), all = await Promise.all(KINDS.flatMap((k) => [one(k, old), one(k, REPO)])), T = Object.fromEntries(KINDS.map((k, i) => [k, { before: all[2 * i], now: all[2 * i + 1] }])), kb = (n) => (n / 1024).toFixed(1);
    for (const k of KINDS) for (const s of ['rest', 'work', 'write']) if (T[k].now[s]) { const f = (r) => `whole ${kb(r.whole)} + behind it ${kb(r.behind)} + side file ${kb(r.side)} KB/s, ${r.syncs} synced/s`; console.log(`  ${BACKEND[k].padEnd(11)} ${s.padEnd(5)} before: ${f(T[k].before[s])} · now: ${f(T[k].now[s])}`); }
    const sum = (r) => r.whole + r.behind + r.side;
    ok(KINDS.every((k) => sum(T[k].now.rest) === 0 && T[k].now.rest.syncs === 0), 'a chat at rest writes nothing', KINDS.map((k) => [k, T[k].now.rest]));
    ok(KINDS.every((k) => T[k].now.work.whole === 0 && T[k].before.work.whole > 100 * 1024 && T[k].now.work.behind > 1000), 'one that works writes its lines and no whole file; before, more than 100 KB a second', KINDS.map((k) => [k, T[k].before.work.whole, T[k].now.work]));
    ok(WRITERS.every((k) => T[k].now.write.whole === 0 && T[k].before.write.whole > 100 * 1024 && T[k].now.write.behind * 2 < T[k].before.write.behind && T[k].now.lines < 40 && T[k].now.has === upTo(WRITE) && T[k].before.has === upTo(WRITE)), 'one that writes an answer the same; its hundred pieces a second are some ten lines, and the answer drawn from the file is whole, before and now', WRITERS.map((k) => [k, T[k].before.write, T[k].now.write, T[k].now.lines, T[k].now.has.length]));
    ok(T.cx.before.write.syncs > 0.4 && T.cx.now.write.syncs === 0, 'and Codex\'s side file, which was synced again and again meanwhile (up to five times a second, as fast as the disk lets it), is not touched', [T.cx.before.write, T.cx.now.write]);
  }

} catch (e) { ok(false, 'the suite threw: ' + ((e && e.stack) || e)); }
report();
