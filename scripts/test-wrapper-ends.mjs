#!/usr/bin/env node
// WHO ENDS IN THE MIDDLE OF AN ANSWER, AND WHAT THE WRAPPER'S FILE HAS THEN (row B-f955, the wrappers' half, 主开发 r18792 / r18805, lane card-door-in-chat; src/said-journal.js createPieces). For an open card that file is the only
// copy that anybody reads afterwards, so the pieces of an answer stay in it; they are joined for a tenth of a second, and whatever ends sends what is held first. The REAL wrappers of Codex, of the Agent Client Protocol
// and of Antigravity over a stand-in program each (scripts/lib/wrapper-world.mjs), and the hub's own managers over what is left.
//   ① THE PROGRAM, THE TURN (a Stop) AND THE WRAPPER BY SIGTERM: the file has every piece that was held. RED: not sent at the signal
//   ② A HUB THAT READS IT WHILE IT IS WRITTEN, AND A SIGKILL, at moments by lot: what was said is in the file, and it is a beginning of the answer. RED: the pieces said and not put behind the file
//   ③ THE ORDER: a line that comes behind a piece stands behind it. RED: not sent first
//   ④ Claude's: A LINE CHANGED IN ITS PLACE (a held message that is edited) has the whole file written before the edit is said. RED: the append alone
// Run: node scripts/test-wrapper-ends.mjs
import { anchored } from './scratch.mjs';
import { wrapperWorld, REPO, sleep } from './lib/wrapper-world.mjs';
import { checker } from './lib/check.mjs';

const { ok, report } = checker({ whole: true }), J = JSON.stringify, W = wrapperWorld('wrapper-ends'), { SJ_SRC, SRC, WR, WRITERS, PIECES, upTo, text, until, tree, start, drawn, lettersOf } = W;

try {
  console.log('① THE PROGRAM, THE TURN AND THE WRAPPER BY A SIGNAL');
  {
    // the pieces are held until something else sends them (a hold of a minute), so what is missing at an end is a piece that nobody sent
    const HOLD = anchored(SJ_SRC, 'const PIECE_MS = 100;', 'const PIECE_MS = 60000;', 'a long hold'), long = tree({ 'src/said-journal.js': HOLD });
    const cut = (k, from, to, what) => anchored(SRC[k], from, to, what), NOW = 'if (PIECES) PIECES.now();';
    const reds = { cx: tree({ 'src/said-journal.js': HOLD, [WR.cx]: cut('cx', `{ pad: true });\n    ${NOW}`, '{ pad: true });', 'the signal') }), acp: tree({ 'src/said-journal.js': HOLD, [WR.acp]: cut('acp', `try { ${NOW} } catch { } process.exit(128 + n);`, 'process.exit(128 + n);', 'the signal') }) };
    const N = 60, life = async (kind, root, how) => {
      const c = await start(kind, root); await c.turn(); const ends = how === 'dies' ? { write: N, open: true, dies: true } : { write: N, open: true }; c.ask(ends); await until(() => c.said().n === N, `${kind}: the pieces`); await sleep(how === 'dies' ? 0 : 700);   // (the wrapper has read them: they are held for a minute)

      if (how === 'dies') await c.gone; if (how === 'term') await c.kill('SIGTERM');
      if (how === 'stop') { c.send({ type: 'interrupt' }); await until(() => /"prompt_end"|"turn_aborted"/.test(text(c.buf)), `${kind}: the turn's end`); }
      const f = text(c.buf), has = drawn(kind, f); await c.end(); return { has: has.length, whole: has === upTo(N), lines: lettersOf(kind, f).length };
    };
    const HOW = ['term', 'stop', 'dies'], all = await Promise.all(WRITERS.flatMap((k) => HOW.map((h) => life(k, long, h)))), T = WRITERS.map((k, i) => [k, ...HOW.map((h, j) => ({ how: h, ...all[i * HOW.length + j] }))]);
    ok(all.every((r) => r.whole && r.lines === 2), 'the wrapper by SIGTERM, a Stop, and the program itself: the file has every piece that was held, as one line', T);
    const r = await Promise.all([life('cx', reds.cx, 'term'), life('acp', reds.acp, 'term')]);
    ok(r.every((x) => !x.whole && x.has === upTo(1).length), 'RED (not sent at the signal), Codex and ACP: only the first piece is there', r);
  }

  console.log('② A HUB THAT READS IT WHILE IT IS WRITTEN, AND A SIGKILL');
  {
    let seed = 20261228; const lot = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 16) % n; };   // (a number of its own, so a fault comes back the same)
    const mid = async (kind, root) => {
      const c = await start(kind, root), at = 20 + lot(80), rows = [], look = (when) => { const said = drawn(kind, c.out()), has = drawn(kind, text(c.buf)); rows.push({ when, said: said.length, has: has.length, fine: has.startsWith(said) && PIECES.join('').startsWith(has) }); }; await c.turn(); c.ask({ write: 150, open: true }); await until(() => c.said().n >= at, `${kind}: ${at} pieces`);
      for (let i = 0; i < 6; i++) { look('reads it'); await sleep(lot(60)); } await c.kill('SIGKILL'); look('killed'); return { kind, at, rows };
    };
    const APPEND = { cx: ['  if (JOURNAL) { JOURNAL.add(`${line}\\n`); JOURNAL.flush(); }   // B-cd4b: in the file', '  if (JOURNAL && !line.includes(\'_delta"\')) { JOURNAL.add(`${line}\\n`); JOURNAL.flush(); }   // B-cd4b: in the file'], acp: ['  if (JOURNAL) { JOURNAL.add(`${line}\\n`); JOURNAL.flush(); }   // B-54e3: in the file', '  if (JOURNAL && !line.includes(\'_chunk"\')) { JOURNAL.add(`${line}\\n`); JOURNAL.flush(); }   // B-54e3: in the file'] };
    const m = await Promise.all([...WRITERS, ...WRITERS].map((k) => mid(k))), rows = m.flatMap((x) => x.rows), red = await Promise.all(Object.keys(APPEND).map((k) => mid(k, tree({ [WR[k]]: anchored(SRC[k], ...APPEND[k], 'a piece not put behind the file') }))));
    ok(red.every((x) => x.rows.some((y) => !y.fine)), 'RED, Codex and ACP: what a page was told is not in the file', red);
    ok(rows.every((x) => x.fine && x.said > 20) && m.every((x) => x.rows.at(-1).has > 40), 'what any page was told is in the file at that moment, and it is a beginning of the answer', m);
  }

  console.log('③ THE ORDER');
  {
    const HOLD = anchored(SJ_SRC, 'const PIECE_MS = 100;', 'const PIECE_MS = 60000;', 'a long hold'), W2 = { cx: ['function writeRecord(record) { if (PIECES) PIECES.now(); putRecord(record); }', 'function writeRecord(record) { putRecord(record); }'], acp: ['function writeRecord(rec) { if (PIECES) PIECES.now(); putRecord(rec); }', 'function writeRecord(rec) { putRecord(rec); }'], agy: ['function writeRecord(rec) { if (PIECES) PIECES.now(); putRecord(rec); }', 'function writeRecord(rec) { putRecord(rec); }'] };
    const life = async (kind, root) => { const c = await start(kind, root); await c.turn(); c.ask({ write: 30, open: true, tool: true }); await c.did('write'); await until(() => text(c.buf).includes('kkkk'), `${kind}: the tool`); const L = text(c.buf).split('\n'), pieces = lettersOf(kind, L.join('\n')), last = L.lastIndexOf(pieces.at(-1)), tool = L.findIndex((l) => l.includes('kkkk')); await c.end(); return { pieces: pieces.length, behind: tool > last, all: drawn(kind, L.join('\n')) === upTo(30) }; };
    const good = await Promise.all(WRITERS.map((k) => life(k, tree({ 'src/said-journal.js': HOLD })))), red = await Promise.all(WRITERS.map((k) => life(k, tree({ 'src/said-journal.js': HOLD, [WR[k]]: anchored(SRC[k], ...W2[k], 'the line first') }))));
    ok(good.every((x) => x.pieces === 2 && x.behind && x.all), 'a tool behind the pieces: they stand in front of it, all of them', good);
    ok(red.every((x) => !x.all), 'RED (another line does not send them first): they are not there when the tool is', red);
  }

  console.log('④ A LINE CHANGED IN ITS PLACE');
  {
    const life = async (root) => {
      const c = await start('cc', root), say = (id, t) => c.send({ type: 'user', message: { role: 'user', content: t }, webui_msg_id: id, uuid: `00000000-0000-4000-8000-0000000000${id.slice(1)}` }); await c.turn(); say('m21', 'paint the door green');
      await until(() => text(c.buf).includes('paint the door green'), 'the held message'); const id = await until(() => { for (const l of c.out().split('\n').reverse()) { try { const r = JSON.parse(l); if (r.type === 'queue_changed' && r.items && r.items.length) return r.items.at(-1).id; } catch { } } return null; }, 'its row');
      const n0 = (c.out().match(/"queue_changed"/g) || []).length; c.send({ type: 'queue-op', op: 'edit', id, text: 'paint the door blue' }); await until(() => (c.out().match(/"queue_changed"/g) || []).length > n0, 'the edit\'s word'); const f = text(c.buf); await c.end();
      return { blue: f.includes('paint the door blue') && f.split('\n').some((l) => l.includes('"webui_copy"') && l.includes('blue')), green: f.split('\n').some((l) => l.includes('"webui_copy"') && l.includes('green')) };
    };
    const g = await life(REPO), r = await life(tree({ [WR.cc]: anchored(SRC.cc, 'if (must && (!stood || ringEdited))', 'if (must && !stood)', 'the append alone') }));
    ok(g.blue && !g.green, 'a held message that is edited: its new words are in the file when the list with them is said, and the old ones are gone', g);
    ok(r.green && !r.blue, 'RED (the append alone): the list is said and the file has the old words', r);
  }
} catch (e) { ok(false, 'the suite threw: ' + ((e && e.stack) || e)); }
report();
