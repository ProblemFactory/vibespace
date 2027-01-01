#!/usr/bin/env node
// WHO ENDS IN THE MIDDLE OF AN ANSWER, AND WHAT THE WRAPPER'S FILE HAS THEN (row B-f955, the wrappers' half, 主开发 r18792 / r18805, lane card-door-in-chat; src/said-journal.js createPieces). For an open card that file is the only
// copy that anybody reads afterwards, so the pieces of an answer stay in it; they are joined for a tenth of a second, and whatever ends sends what is held first. The REAL wrappers of Codex, of the Agent Client Protocol
// and of Antigravity over a stand-in program each (scripts/lib/wrapper-world.mjs), and the hub's own managers over what is left.
//   ① THE PROGRAM, THE TURN (a Stop) AND THE WRAPPER BY SIGTERM: the file has every piece that was held. RED: not sent at the signal. A CONVERSATION WHOSE FILES WERE TAKEN AWAY before that signal gets none again. RED: sent all the same.
//      A PROGRAM THAT REFUSES THE CONVERSATION and speaks while it is being ended (Codex). RED: not sent before the wrapper goes
//   ② A HUB THAT READS IT WHILE IT IS WRITTEN, AND A SIGKILL, at moments by lot: what was said is in the file, and it is a beginning of the answer. RED: the pieces said and not put behind the file
//   ③ THE ORDER: a line that comes behind a piece stands behind it, a hub's fence too. RED: not sent first
//   ④ Claude's: A LINE CHANGED IN ITS PLACE (a held message that is edited) has the whole file written before the edit is said. RED: the append alone
//   ⑤ CODEX'S FILE READ ANEW IS ORDERED BY TIME: a held piece has the time of its last letters, no later than the whole answer that sends it. RED: the time at which it goes out, and the end of the answer is a second card
//   ⑥ BETWEEN TURNS THE FILE IS LET GO, and one that was taken away under a wrapper that goes on is there again at its next line, whole. RED: it holds on to the file that is gone
// ③ ⑤ and ⑥ run in the FAST part twin scripts/test-wrapper-ends-order.mjs (this file, WRAPPER_ENDS_PART=order; 主开发 r19419, lane bl-ci). Guarded in place, no line moved.
// Run: node scripts/test-wrapper-ends.mjs
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { wrapperWorld, REPO, sleep } from './lib/wrapper-world.mjs';
import { checker } from './lib/check.mjs';

const { ok, report } = checker({ whole: true }), J = JSON.stringify, W = wrapperWorld('wrapper-ends'), { SJ_SRC, SRC, WR, KINDS, WRITERS, PIECES, upTo, text, until, tree, start, texts, drawn, lettersOf } = W;
const ORDER = process.env.WRAPPER_ENDS_PART === 'order', mine = (n) => (ORDER ? '③⑤⑥' : '①②④').includes(n);
// the pieces are held until something else sends them (a hold of a minute): what is missing then is a piece that nobody sent
const HOLD = anchored(SJ_SRC, 'const PIECE_MS = 100;', 'const PIECE_MS = 60000;', 'a long hold');

try {
  if (mine('①')) {
  console.log('① THE PROGRAM, THE TURN AND THE WRAPPER BY A SIGNAL');
    const long = tree({ 'src/said-journal.js': HOLD }), cut = (k, from, to) => anchored(SRC[k], from, to, 'the signal');
    const reds = { cx: tree({ 'src/said-journal.js': HOLD, [WR.cx]: cut('cx', 'if (recorded && PIECES) PIECES.now();', '') }), acp: tree({ 'src/said-journal.js': HOLD, [WR.acp]: cut('acp', 'if (PIECES && fs.existsSync(bufferFile)) PIECES.now();', '') }) };
    const N = 60, life = async (kind, root, how) => {
      const c = await start(kind, root); await c.turn(); const ends = how === 'dies' ? { write: N, open: true, dies: true } : { write: N, open: true }; c.ask(ends); if (how !== 'dies') await c.heard(N);
      if (how === 'dies') await c.gone; if (how === 'term') await c.kill('SIGTERM');
      if (how === 'stop') { c.send({ type: 'interrupt' }); await until(() => /"prompt_end"|"turn_aborted"/.test(text(c.buf)), `${kind}: the turn's end`); }
      const f = text(c.buf), has = drawn(kind, f); await c.end(); return { has: has.length, whole: has === upTo(N), lines: lettersOf(kind, f).length };
    };
    const HOW = ['term', 'stop', 'dies'], all = await Promise.all(WRITERS.flatMap((k) => HOW.map((h) => life(k, long, h)))), T = WRITERS.map((k, i) => [k, ...HOW.map((h, j) => ({ how: h, ...all[i * HOW.length + j] }))]);
    // (a program that is gone may have left its last words in the pipe: node says that it ended before they are read. They come behind those that were held, whole, and are a line more)
    ok(all.every((r, i) => r.whole && (r.lines === 2 || (HOW[i % HOW.length] === 'dies' && r.lines === 3))), 'the wrapper by SIGTERM, a Stop, and the program itself: the file has every piece that was held, as one line', T);
    const r = await Promise.all([life('cx', reds.cx, 'term'), life('acp', reds.acp, 'term')]);
    ok(r.every((x) => !x.whole && x.has === upTo(1).length), 'RED (not sent at the signal), Codex and ACP: only the first piece is there', r);
    // the conversation was ended by its hub: its files are gone in the tick of that end, and the signal comes a moment later. The file is let go behind each line here, so that whoever writes one makes a new file
    const LET_GO = anchored(HOLD, 'runs = null, ends = false;', 'runs = () => false, ends = false;', 'let go behind each line'), GONE = { cx: ['if (recorded && PIECES) PIECES.now();', 'if (PIECES) PIECES.now();'], acp: ['if (PIECES && fs.existsSync(bufferFile)) PIECES.now();', 'if (PIECES) PIECES.now();'] };
    const gone = async (kind, root) => { const c = await start(kind, root); await c.turn(); c.ask({ write: 40, open: true }); await c.heard(40); const had = drawn(kind, text(c.buf)); fs.rmSync(path.join(c.d, 'w.json')); fs.rmSync(c.buf); await c.kill('SIGTERM'); return { kind, had: had === upTo(1), again: fs.existsSync(c.buf) }; };
    const torn = await Promise.all(Object.keys(GONE).flatMap((k) => [gone(k, tree({ 'src/said-journal.js': LET_GO })), gone(k, tree({ 'src/said-journal.js': LET_GO, [WR[k]]: cut(k, ...GONE[k]) }))]));
    ok(torn.every((x, i) => x.had && x.again === !!(i % 2)), 'its files taken away while a piece is held, then the signal, Codex and ACP: no file is made anew; RED (sent all the same): it is there again', torn);
    const late = async (root) => { const c = await start('cx', root, { STAND_LATE: '1' }); await c.gone; return lettersOf('cx', text(c.buf)).map((l) => JSON.parse(l).payload.delta).join(''); };
    const [said, lost] = await Promise.all([late(long), late(tree({ 'src/said-journal.js': HOLD, [WR.cx]: cut('cx', 'const then = () => { if (PIECES) PIECES.now(); ended(); };', 'const then = ended;') }))]);
    ok(said === upTo(10) && lost === upTo(1), 'a conversation that Codex refuses: what it says while it is being ended is in the file; RED (not sent): its first piece alone', { said, lost });
  }

  if (mine('②')) {
  console.log('② A HUB THAT READS IT WHILE IT IS WRITTEN, AND A SIGKILL');
    let seed = 20261228; const lot = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 16) % n; };   // (a number of its own, so a fault comes back the same)
    const mid = async (kind, root) => {
      const c = await start(kind, root), at = 20 + lot(80), rows = [], look = (when) => { const said = drawn(kind, c.out()), has = drawn(kind, text(c.buf)); rows.push({ when, said: said.length, has: has.length, fine: has.startsWith(said) && PIECES.join('').startsWith(has) }); }; await c.turn(); c.ask({ write: 150, open: true }); await until(() => c.said().n >= at, `${kind}: ${at} pieces`); await until(() => drawn(kind, c.out()).length > 20, `${kind}: more than its first piece`);
      for (let i = 0; i < 6; i++) { look('reads it'); await sleep(lot(60)); } await c.kill('SIGKILL'); look('killed'); return { kind, at, rows };
    };
    const APPEND = { cx: ['  if (JOURNAL) { JOURNAL.add(`${line}\\n`); JOURNAL.flush(); }   // B-cd4b: in the file', '  if (JOURNAL && !line.includes(\'_delta"\')) { JOURNAL.add(`${line}\\n`); JOURNAL.flush(); }   // B-cd4b: in the file'], acp: ['  if (JOURNAL) { JOURNAL.add(`${line}\\n`); JOURNAL.flush(); }   // B-54e3: in the file', '  if (JOURNAL && !line.includes(\'_chunk"\')) { JOURNAL.add(`${line}\\n`); JOURNAL.flush(); }   // B-54e3: in the file'] };
    const m = await Promise.all([...WRITERS, ...WRITERS].map((k) => mid(k))), rows = m.flatMap((x) => x.rows), red = await Promise.all(Object.keys(APPEND).map((k) => mid(k, tree({ [WR[k]]: anchored(SRC[k], ...APPEND[k], 'a piece not put behind the file') }))));
    ok(red.every((x) => x.rows.some((y) => !y.fine)), 'RED, Codex and ACP: what a page was told is not in the file', red);
    ok(rows.every((x) => x.fine && x.said > 20) && m.every((x) => x.rows.at(-1).has > 40), 'what any page was told is in the file at that moment, and it is a beginning of the answer', m);
  }

  if (mine('③')) {
  console.log('③ THE ORDER');
    const W2 = { cx: ['function writeRecord(record) { if (PIECES) PIECES.now(); putRecord(record); }', 'function writeRecord(record) { putRecord(record); }'], acp: ['function writeRecord(rec) { if (PIECES) PIECES.now(); putRecord(rec); }', 'function writeRecord(rec) { putRecord(rec); }'], agy: ['function writeRecord(rec) { if (PIECES) PIECES.now(); putRecord(rec); }', 'function writeRecord(rec) { putRecord(rec); }'] };
    const life = async (kind, root) => { const c = await start(kind, root); await c.turn(); c.ask({ write: 30, open: true, tool: true }); await c.did('write'); await until(() => text(c.buf).includes('kkkk'), `${kind}: the tool`); const L = text(c.buf).split('\n'), pieces = lettersOf(kind, L.join('\n')), last = L.lastIndexOf(pieces.at(-1)), tool = L.findIndex((l) => l.includes('kkkk')); await c.end(); return { pieces: pieces.length, behind: tool > last, all: drawn(kind, L.join('\n')) === upTo(30) }; };
    const good = await Promise.all(WRITERS.map((k) => life(k, tree({ 'src/said-journal.js': HOLD })))), red = await Promise.all(WRITERS.map((k) => life(k, tree({ 'src/said-journal.js': HOLD, [WR[k]]: anchored(SRC[k], ...W2[k], 'the line first') }))));
    ok(good.every((x) => x.pieces === 2 && x.behind && x.all), 'a tool behind the pieces: they stand in front of it, all of them', good);
    ok(red.every((x) => !x.all), 'RED (another line does not send them first): they are not there when the tool is', red);
    // a hub that starts asks where its own reading ends: what is held then was said before that line
    const fence = async (kind, root) => { const c = await start(kind, root); await c.turn(); c.ask({ write: 30, open: true }); await c.heard(30); c.send({ type: 'webui_fence', id: 'here' }); await until(() => text(c.buf).includes('"_fence"'), `${kind}: the fence`); const f = text(c.buf); await c.end(); return { kind, before: drawn(kind, f.slice(0, f.indexOf('{"type":"_fence"'))) === upTo(30) }; };
    const fences = await Promise.all(WRITERS.flatMap((k) => [fence(k, tree({ 'src/said-journal.js': HOLD })), fence(k, tree({ 'src/said-journal.js': HOLD, [WR[k]]: anchored(SRC[k], 'function sayFence(id) {\n  if (PIECES) PIECES.now();\n', 'function sayFence(id) {\n', 'the fence first') }))]));
    ok(fences.every((x, i) => x.before === !(i % 2)), 'a hub\'s fence asked for while pieces are held: they stand in front of it; RED (the fence first): they do not', fences);
  }

  if (mine('④')) {
  console.log('④ A LINE CHANGED IN ITS PLACE');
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

  if (mine('⑤')) {
  console.log('⑤ CODEX\'S FILE READ ANEW IS ORDERED BY TIME');
    // the wrapper's clock goes on at each look, so two lines never have one time by luck; the whole answer is what sends the held piece
    const life = async (root, two) => { const c = await start('cx', root, { STAND_CLOCK: '1' }); await c.turn(); c.ask({ write: 30, two }); await c.heard(30); await until(() => (text(c.buf).match(/"output_text"/g) || []).length === (two ? 2 : 1), 'the whole answers'); const f = text(c.buf); await c.end(); return { held: lettersOf('cx', f).length, cards: texts('cx', f) }; };
    const now = tree({ 'src/said-journal.js': HOLD }), late = tree({ 'src/said-journal.js': HOLD, [WR.cx]: anchored(SRC.cx, 'timestamp: came,', 'timestamp: now(),', 'the time at which it goes out') }), [one, both, r1, r2] = await Promise.all([life(now), life(now, true), life(late), life(late, true)]), second = upTo(30).replaceAll('w', 'v');
    ok(one.held === 2 && J(one.cards) === J([upTo(30)]), 'an answer whose end is held when the whole of it comes: one card, whole', one);
    ok(J(both.cards) === J([upTo(30), second]), 'two answers side by side, both held: a card each, whole', both);
    ok(r1.cards.length === 2 && r2.cards.length > 2, 'RED (the time at which it goes out): the end of the answer is a card of its own behind it', { r1, r2 });
  }

  if (mine('⑥')) {
  console.log('⑥ BETWEEN TURNS THE FILE IS LET GO');
    const over = (kind, c) => until(() => { const f = text(c.buf); return kind === 'cx' ? f.includes('"task_complete"') : kind === 'cc' ? f.includes('"type":"result"') : f.includes('"prompt_end"'); }, `${kind}: the turn's end`);
    const life = async (kind, root) => {
      const c = await start(kind, root); await c.turn(); if (kind === 'agy') { c.send({ type: 'interrupt' }); } else if (kind === 'cc') { c.ask({ work: 5 }); } else { c.ask({ write: 5 }); await c.did('write'); c.ask({ end: true }); } await over(kind, c); if (kind === 'cc') { await c.did('work'); c.ask({ helper: true }); await until(() => text(c.buf).includes('of a helper'), 'cc: a helper\'s line'); }
      const holds = () => { try { return fs.readdirSync(`/proc/${c.pid}/fd`).filter((n) => { try { return fs.readlinkSync(`/proc/${c.pid}/fd/${n}`).startsWith(c.buf); } catch { return false; } }).length; } catch { return null; } };   // (its own child's; none where a system has no such list)
      let held = holds(); for (const by = Date.now() + 1500; held && Date.now() < by; held = holds()) await sleep(20);
      const was = text(c.buf); fs.rmSync(c.buf); c.send({ type: 'webui_fence', id: 'again' }); const again = await until(() => text(c.buf).includes('"_fence"') || (c.out().includes('"_fence"') && 'none'), `${kind}: the next line`), f = text(c.buf); await c.end(); return { kind, held, again: again === true, whole: was.length > 200 && f.startsWith(was) };
    };
    const HOLDS = anchored(SJ_SRC, 'rest(turnRuns) { runs = turnRuns;', 'rest(turnRuns) { return; runs = turnRuns;', 'it holds on'), g = await Promise.all(KINDS.map((k) => life(k, REPO))), r = await Promise.all([...KINDS.map((k) => life(k, tree({ 'src/said-journal.js': HOLDS }))), life('cc', tree({ [WR.cc]: anchored(SRC.cc, "if (msg && msg.type === 'result') JOURNAL?.rest?.(() => turnBusy);", "if (msg && msg.type === 'result') JOURNAL?.rest?.(() => turnBusy || meta.streaming);", 'a helper\'s line is a turn') }))]);
    ok(g.every((x) => x.again && x.whole && !x.held), 'a file that is taken away behind a turn\'s end: at the next line it is there again, with everything the wrapper holds; until then nobody holds it open, also where a helper of Claude\'s works on', g);
    ok(r.every((x) => x.again === false && x.held !== 0), 'RED (it holds on to the file; a line of Claude\'s helper behind the turn is taken for a turn): the next line goes into the one that is gone', r);
  }
  if (!ORDER) console.log('— ③ ⑤ ⑥ run in the fast part twin test-wrapper-ends-order');
} catch (e) { ok(false, 'the suite threw: ' + ((e && e.stack) || e)); }
report();
