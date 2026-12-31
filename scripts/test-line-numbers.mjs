#!/usr/bin/env node
// test-line-numbers.mjs — FAST (in-process + the real ACP and Antigravity wrappers over stand-ins; no real CLI, no hub): EVERY LINE AN AGENT's WRAPPER SAYS HAS A NUMBER, AND WHAT ITS RING LETS GO STANDS IN A FILE
// (row B-333c; 主开发 r19475, r19478; lane lg-vault-file). What such an agent says is in no file but its wrapper's: 800 000 characters of it, and what fell out while no hub listened, or before the hub had it on disk, was nowhere.
//   ① THE FORMAT, which never changes: the number is the record's last field, counted in the order the lines are said; the file of what left the ring, its two names, its mode; a write that is refused, one that breaks off
//   ② THE REAL WRAPPERS: more than their ring holds is said, nobody listens, the wrapper is killed: every line stands in its files, once, and the stream's lines are the files'
//   ③ THE HUB's WHOLE READ: killed with lines in memory alone, attached again without a fence, a head that holds a stretch the ring has too: each line once and none missing, at its place among the hub's own; what did not come is counted, and said once with its reason
//     …where lines are missing, or older ones are not read, a line of the chat says so at their place; a file that is there and cannot be read is «not loaded»
//     …a line longer than the ring keeps, a hub that takes the older file away, lines in hand that no file has any more, a page that goes away in the middle
//   ④ beside an older wrapper, whose lines have no number, everything is as it was; a message keeps its id over a replay by another run
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { wrapperWorld, REPO } from './lib/wrapper-world.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url), { ok, report } = checker({ whole: true }), J = JSON.stringify, W = wrapperWorld('line-numbers'), { HOME, SJ, SJ_SRC, text, tree, start } = W;
const RING = require(path.join(REPO, 'src/ring-read.js')), HD = require(path.join(REPO, 'src/server/journal-head.js')), ACPM = require(path.join(REPO, 'src/acp-message-manager.js')), WF = require(path.join(REPO, 'src/server/wrapper-files.js'));
const MC = mutantCopies('line-numbers', REPO), copy = (rel, from, to, tag) => MC.load(rel, anchored(fs.readFileSync(path.join(REPO, rel), 'utf8'), from, to, tag), tag);
const lines = (t) => t.split('\n').filter(Boolean), numbers = (t) => lines(t).map((l) => SJ.numberIn(l)).filter(Boolean).map((x) => x.n), upTo = (n) => Array.from({ length: n }, (_, i) => i + 1), each = (ns) => [...new Set(ns)].sort((a, b) => a - b);
const rec = (i, pad = 460) => ({ ts: new Date(Date.UTC(2026, 11, 29) + i * 1000).toISOString(), type: 'acp', kind: 'update', update: { sessionUpdate: 'agent_message_chunk', messageId: `m-${i}`, content: { type: 'text', text: `line ${i} ${'x'.repeat(pad)}` } } });

try {
  console.log('① THE FORMAT');
  /** `n` lines said through a ring of a module's → what stands where; `faults(k)` = true: the k-th write of the file is refused, a number: it breaks off behind so many bytes, 0: it writes nothing and says so; `rename`: in the place of the system's */
  const say = (S, n, { faults = () => false, rename = fs.renameSync, stat = fs.statSync, ...o } = {}) => {
    const file = path.join(HOME, `say-${++say.nth}.buf`), told = []; let writes = 0;
    const N = S.createNumbers({ file, say: (l) => told.push(l), fs: { ...fs, openSync: fs.openSync, renameSync: rename, statSync: stat, unlinkSync: fs.unlinkSync, writeSync: (fd, b, off, len) => { const f = faults(++writes); if (f === 0) return 0; if (f === true) throw Object.assign(new Error('full'), { code: 'ENOSPC' }); if (f) { fs.writeSync(fd, b, off, f); throw Object.assign(new Error('full'), { code: 'ENOSPC' }); } return fs.writeSync(fd, b, off, len); } }, ...o, ...(o.gone ? { gone: (w) => o.gone(w, all.length) } : {}) });
    let ring = '', most = 0, gone = 0; const all = [];
    for (let i = 1; i <= n; i++) { const l = N.put(J(rec(i))); all.push(l); ring = N.cut(ring + l + '\n'); most = Math.max(most, ring.length); if (i > 2000 && ring.length < 799000) gone++; }
    return { all, ring, most, gone, writes, told, run: N.run, over: text(file.replace(/\.buf$/, '.over')), older: text(file.replace(/\.buf$/, '.over.1')), file };
  };
  say.nth = 0;
  {
    const a = say(SJ, 3), r = lines(a.ring).map((l) => JSON.parse(l)), one = SJ.numberIn(a.all[0]);
    ok(/^[a-z0-9]{8}$/.test(a.run) && J(r.map((x) => x.n)) === J([1, 2, 3].map((n) => `${a.run}.${n}`)) && a.all.every((l) => /,"n":"[a-z0-9]{8}\.\d+"\}$/.test(l)) && J(r.map(({ n, ...x }) => x)) === J([1, 2, 3].map((i) => rec(i))), 'each record is as it was, with one field more, its last: its run and its number, from 1', { first: a.all[0].slice(-40) });
    ok(one.run === a.run && one.n === 1 && J(RING.numberOf(r[1])) === J(SJ.numberOf(r[1])) && RING.numberOf(r[1]).n === 2, 'read off the line and off the record alike, by the wrapper\'s module and by the hub\'s reader', one);
    const none = [J(rec(1)), J({ type: 'acp', kind: 'x', d: { n: 'abcdefgh.5' } }), '{"type":"_fence","id":"a"}', J({ type: 'acp', n: '5' }), 'a line'].map((l) => SJ.numberIn(l));
    ok(none.every((x) => x === null) && [null, {}, { n: 5 }, { n: 'abcdefgh.05' }, { n: 'ABCDEFGH.5' }].every((x) => SJ.numberOf(x) === null && RING.numberOf(x) === null), 'an older wrapper\'s record, one that quotes such a field, the fence, any other line: none', none);
    ok(say(SJ, 1).run !== say(SJ, 1).run, 'each wrapper process draws a run of its own', null);
  }
  {
    const g = say(SJ, 4000), over = numbers(g.over), ring = numbers(g.ring), late = g.gone === 0 && g.most <= SJ.RING_MOST + 700;
    ok(J([...over, ...ring]) === J(upTo(4000)) && late && g.older === '' && !g.told.length, `four thousand lines: those that left the ring stand in the file beside it (${over.length}), the others in the ring, none twice and none in neither; the ring holds between 800 000 and 900 000 characters`, { over: over.length, ring: ring.length, most: g.most, gone: g.gone });
    ok(g.writes > 5 && g.writes < 25 && (fs.statSync(g.file.replace(/\.buf$/, '.over')).mode & 0o777) === 0o600, 'one write for a hundred thousand characters, into a file that is the person\'s alone', { writes: g.writes });
    const each1 = say(MC.load('src/said-journal.js', anchored(SJ_SRC, 'RING_MOST = 900000,', 'RING_MOST = 800000,', 'at each line'), 'at-each-line'), 4000);
    ok(each1.writes > 1000, 'RED (no portion): a write at each line', { writes: each1.writes });
    // both files full: what stands there stays, and it is said once
    const why = [], filled = (S, w = []) => { const x = say(S, 6000, { rotate: 300000, gone: (code, at) => w.push([code, at]) }), stand = [...numbers(x.older), ...numbers(x.over)]; return { ...x, stand, ringed: numbers(x.ring), at: (w[0] || [])[1] }; }, full = filled(SJ, why), room = say(SJ, 4000, { rotate: 1200000 });
    ok(full.older.length > 200000 && full.older.length <= 301000 && J(full.stand) === J(upTo(full.stand.length)) && full.ringed.at(-1) === 6000 && full.ringed[0] > full.stand.length + 1 && why.length === 1 && why[0][0] === 'full' && full.told.filter((l) => /and no more/.test(l)).length === 1, 'past its bound the file is moved to its older name, once; when both are full nothing more is kept, what they hold stays, from the first line on, and that is said once', { older: full.older.length, over: full.over.length, stand: full.stand.length, ring: [full.ringed[0], full.ringed.at(-1)], why });
    ok(full.at > 1500 && full.stand.length >= full.at && full.stand.length < full.at + 400, '…and what had been said by the moment it was said is kept to the last line, what the ring held of it too', { at: full.at, stand: full.stand.length });
    const SHORT = filled(MC.load('src/said-journal.js', anchored(SJ_SRC, 'if (full && firstOf(text) > until) return true;', 'if (full) return true;', 'at once'), 'at-once'), []);
    ok(SHORT.stand.length < SHORT.at - 1000, 'RED (nothing more from that moment on): a thousand lines that stand above it in the chat are not kept', { at: SHORT.at, stand: SHORT.stand.length });
    ok(room.older.length > 1000000 && J([...numbers(room.older), ...numbers(room.over), ...numbers(room.ring)]) === J(upTo(4000)), '…and as long as the second one has room every line is there', { older: room.older.length, over: room.over.length });
    const ROLLS = say(MC.load('src/said-journal.js', anchored(SJ_SRC, "if (older || size + b.length > 2 * rotate) {", 'if (false) {', 'rolled on and on'), 'rolled'), 4000, { rotate: 300000 });
    ok(numbers(ROLLS.older)[0] > 1, 'RED (moved again and again): the beginning is written over', { first: numbers(ROLLS.older)[0] });
    const f = path.join(HOME, 'earlier.buf'); for (const x of ['.over', '.over.1']) fs.writeFileSync(f.replace(/\.buf$/, x), 'an earlier life\n'); SJ.createNumbers({ file: f });
    ok(!fs.existsSync(f.replace(/\.buf$/, '.over')) && !fs.existsSync(f.replace(/\.buf$/, '.over.1')), 'a file of that name from before the wrapper is none of its run, and goes', null);
    ok(['w.over', 'w.over.1'].every((x) => WF.AGED_WRAPPER_FILE.test(x)) && WF.WRAPPER_FILE_KINDS.includes('over') && WF.WRAPPER_FILE_KINDS.includes('over.1'), 'both go with the window\'s other files, at its end and by age', WF.WRAPPER_FILE_KINDS);
  }
  {
    // the disk is full for three portions, then not; and once it takes a part of a write
    const full = say(SJ, 4000, { faults: (k) => k >= 2 && k <= 4 }), said = [...numbers(full.over), ...numbers(full.ring)];
    ok(J(said) === J(upTo(4000)) && full.most > 1150000 && full.most < 1400000 && full.told.length === 1 && /ENOSPC/.test(full.told[0]), 'a write that is refused: the ring keeps the lines and tries again a portion later, and nothing is lost; the log says it once', { most: full.most, told: full.told });
    const broke = say(SJ, 4000, { faults: (k) => (k === 3 ? 100 : false) }), whole = lines(broke.over).filter((l) => { try { JSON.parse(l); return true; } catch { return false; } }), had = each([...whole.map((l) => SJ.numberIn(l).n), ...numbers(broke.ring)]);
    ok(J(had) === J(upTo(4000)) && lines(broke.over).length > whole.length, 'a write that breaks off in a line: what is written next begins on a line of its own, and every line is there', { broken: lines(broke.over).length - whole.length, had: had.length });
    const glued = say(MC.load('src/said-journal.js', anchored(SJ_SRC, "(torn ? '\\n' : '') + text", 'text', 'glued'), 'glued'), 4000, { faults: (k) => (k === 3 ? 100 : false) }), g2 = each([...lines(glued.over).filter((l) => { try { JSON.parse(l); return true; } catch { return false; } }).map((l) => SJ.numberIn(l).n), ...numbers(glued.ring)]);
    ok(g2.length < 4000, 'RED (written on behind it): the line it meets is lost', { had: g2.length });
    const refused = [], never = say(SJ, 12000, { faults: () => true, gone: (w) => refused.push(w) }), lost = 12000 - numbers(never.ring).length;
    const nothing = say(SJ, 4000, { faults: (k) => (k === 3 ? 0 : false) });
    ok(J(each([...numbers(nothing.over), ...numbers(nothing.ring)])) === J(upTo(4000)) && /EIO/.test(nothing.told[0]), 'a write that answers with no byte written is refused like any other, and does not turn on the spot', { told: nothing.told });
    ok(never.most > 4 * 1048576 && never.most < 4 * 1048576 + 200000 && lost > 0 && never.told.some((l) => /lost/.test(l)) && refused.join() === 'refused', 'a file that takes nothing at all: past four MiB the ring lets go all the same, and says so, in the chat once', { most: never.most, lost, told: never.told });
  }

  {
    // past its bound the file is to move, and it was taken away meanwhile; or its folder lets no name be changed
    let k = 0; const taken = () => { k = 0; return (a, b) => { if (++k === 1) { fs.unlinkSync(a); throw Object.assign(new Error('gone'), { code: 'ENOENT' }); } fs.renameSync(a, b); }; }, never = () => { throw Object.assign(new Error('no'), { code: 'EACCES' }); };
    const t = say(SJ, 4000, { rotate: 1100000, rename: taken() }), r = say(SJ, 4000, { rotate: 1100000, rename: never }), behind = numbers(t.older + t.over + t.ring);
    ok(!t.told.length && behind.length > 1300 && J(behind) === J(upTo(4000).slice(-behind.length)), 'the file is gone as it is to be moved: a new one begins, and every line from there on is kept', { kept: behind.length, told: t.told });
    ok(!r.told.length && r.older === '' && J([...numbers(r.over), ...numbers(r.ring)]) === J(upTo(4000)), 'it cannot be moved: the lines go on behind what stands there', { over: r.over.length, told: r.told });
    const WAS = MC.load('src/said-journal.js', anchored(SJ_SRC, "try { fs.renameSync(over, `${over}.1`); size = 0; moved = true; } catch (e) { if (e && e.code === 'ENOENT') size = 0; }", 'fs.renameSync(over, `${over}.1`); size = 0; moved = true;', 'the move fails the write'), 'move-or-nothing'), w = say(WAS, 4000, { rotate: 300000, rename: never });
    ok(!r.told.length && r.most <= SJ.RING_MOST + 700 && w.told.length > 0 && w.most > 1100000, 'RED (a move that fails is a write that fails): portion after portion is refused, and the ring grows past its bound', { told: w.told, most: [r.most, w.most] });
  }

  {
    // a hub has read the older file and takes it away: there is room again, for as long as it goes on so. A look that fails says nothing of the file
    const taking = (S, o = {}) => { const has = [], why = [], x = say(S, 6000, { rotate: 300000, gone: (w) => why.push(w), rename: (a, b) => { fs.renameSync(a, b); has.push(text(b)); if (!o.leaves) fs.unlinkSync(b); }, ...o }); return { n: [...numbers(has.join('')), ...numbers(x.over), ...numbers(x.ring)], why, older: numbers(x.older), moves: has.length }; };
    const t = taking(SJ), KEEPS = taking(MC.load('src/said-journal.js', anchored(SJ_SRC, "if (e && e.code === 'ENOENT') older = false; }", '}', 'never looked again'), 'never-looked')), blind = taking(SJ, { leaves: true, stat: () => { throw Object.assign(new Error('no'), { code: 'EACCES' }); } });
    ok(J(t.n) === J(upTo(6000)) && !t.why.length && t.moves > 3, 'the older file is read and taken away each time: the wrapper is never full, and every line is had', { moves: t.moves, why: t.why, n: t.n.length });
    ok(KEEPS.why.join() === 'full' && KEEPS.n.length < 5000, 'RED (it goes by its memory alone): it says that it is full, and more than a thousand lines are nowhere', { why: KEEPS.why, n: KEEPS.n.length });
    ok(blind.why.join() === 'full' && blind.moves === 1 && blind.older[0] === 1, 'the look is refused: the file counts as there, and nothing is moved over it', { why: blind.why, moves: blind.moves, first: blind.older[0] });
    // the folder of both is away for a moment, as the second move is due: every word about it is ENOENT, and then both files are there again
    const away = (S) => { let moves = 0, back = false; const gone = () => { throw Object.assign(new Error('no folder'), { code: 'ENOENT' }); }; return taking(S, { leaves: true, stat: (p) => { if (moves === 1 && !back) gone(); return fs.statSync(p); }, rename: (a, b) => { if (moves === 1 && !back) { back = true; gone(); } fs.renameSync(a, b); moves++; } }); };
    const back = away(SJ), BYMEMORY = away(MC.load('src/said-journal.js', anchored(anchored(SJ_SRC, 'let older = moved; try {', 'if (moved) try {', 'by memory'), "older = true; } catch (e) { if (e && e.code === 'ENOENT') older = false; }", "} catch (e) { if (e && e.code === 'ENOENT') moved = false; } const older = moved;", 'by memory'), 'by-memory'));
    ok(back.older[0] === 1 && back.why.join() === 'full', 'the folder is away for a moment as a file is to be moved, and is back with both: the one that holds the beginning stands, and the wrapper says that it is full', { first: back.older[0], why: back.why });
    ok(BYMEMORY.older[0] > 1, 'RED (looked at only where memory says that one was moved): a file is laid over it, and the beginning of the run is nowhere', { first: BYMEMORY.older[0], why: BYMEMORY.why });
  }

  console.log('② THE REAL WRAPPERS');
  {
    /** a wrapper whose program says 300 texts of 4 KB while nobody reads what it says, then it is killed → what stands in its files */
    const life = async (kind, root) => { const c = await start(kind, root); await c.turn(); c.ask({ fill: 300 }); await c.did('fill'); await W.until(() => lines(c.out()).filter((l) => l.includes('"text":"old 299 ')).length === 1, `${kind}: the last text said`); if (root) await W.until(() => text(c.buf).length < 1100000, `${kind}: its ring written whole`); await c.end(); const of = (x) => text(c.buf.replace(/\.buf$/, x)); return { buf: of('.buf'), over: of('.over'), side: JSON.parse(of('.json') || '{}'), out: c.out() }; };
    const NONE = tree({ 'src/said-journal.js': anchored(SJ_SRC, ', createNumbers, numberIn,', ', numberIn,', 'a module of before') });
    const got = await Promise.all(['acp', 'agy'].flatMap((k) => [life(k), life(k, NONE)]));
    for (const [i, kind] of ['acp', 'agy'].entries()) {
      const g = got[2 * i], old = got[2 * i + 1], files = [...lines(g.over), ...lines(g.buf)], ns = numbers(files.join('\n')), top = Math.max(...ns), stream = lines(g.out).filter((l) => SJ.numberIn(l)), oldTexts = (t) => lines(t).filter((l) => l.includes('"text":"old ')).length;
      ok(top > 300 && J(each(ns)) === J(upTo(top)) && lines(g.over).length > 20, `${kind}: its ${top} lines stand in its two files, from the first to the last (those behind the ring's last whole write in both)`, { top, over: lines(g.over).length, buf: lines(g.buf).length });
      ok(stream.length >= 300 && stream.every((l) => files.includes(l)) && J(numbers(stream.join('\n'))) === J(upTo(stream.length)), `${kind}: what goes out on its stream is the very lines of the files, in their order`, { stream: stream.length });
      ok(g.side.run === SJ.numberIn(lines(g.buf)[0]).run && old.side.pid && !('run' in old.side), `${kind}: its side file names the run (an older wrapper's names none)`, { run: g.side.run });
      ok(old.over === '' && oldTexts(old.buf) < 300 && oldTexts(old.buf) > 100, `${kind}, RED (a module of before): what left the ring is nowhere`, { left: oldTexts(old.buf) });
    }
  }

  console.log('③ THE HUB\'S WHOLE READ');
  const N = SJ.createNumbers({ file: null }), ALL = upTo(500).map((i) => N.put(J(rec(i, 60)))), part = (a, b) => ALL.slice(a - 1, b).map((l) => l + '\n').join('');
  let nth = 0;
  /** one conversation: its files, what the hub's ring has → the numbers a whole read hands on; `log` = the journal's lines */
  const readBack = async (files, ring, M = ACPM, H = HD) => {
    const dir = path.join(HOME, `hub-${++nth}`), sid = `sess-${nth}-1`; fs.mkdirSync(dir); for (const [k, t] of Object.entries(files)) { if (t === null) fs.mkdirSync(path.join(dir, sid + k)); else fs.writeFileSync(path.join(dir, sid + k), t); }
    const session = { backend: 'opencode', buffer: ring, clients: new Map() }, log = [], was = console.warn; console.warn = (...a) => { log.push(a.join(' ')); };
    try {
      const read = async () => { const sm = new M.AcpSessionMessages(session, sid, { buffersDir: dir, wholeRead: () => H.wholeText(session, sid, { buffersDir: dir }) }); await sm.rawAsync(); return [sm.raw().map((r) => (RING.numberOf(r) || {}).n || (r.kind === 'lines_missing' ? `${r.past ? 'past' : 'gone'} ${r.lines}` : r.kind)), sm.notLoaded || null]; };
      const [ns, no] = await read(), again = (await read())[0];
      return { ns, no, same: J(again) === J(ns), log: log.filter((l) => /part of its history is missing/.test(l)) };
    } finally { console.warn = was; }
  };
  const seen = (ns) => ns.filter((n) => typeof n === 'number'), WHOLE = J(upTo(500));
  const UNREAD = copy('src/acp-message-manager.js', 'await RING.inOrder(all, { more: got.more && ((gaps) => got.more(gaps, wanted)), whole: got.whole !== false, clock, word })', '{ records: all, lost: 0 }', 'as-joined');
  {
    // killed: its head ends at 100, what it had in memory up to 400 is gone, and its ring is the wrapper's file as the new life reads it
    const files = { '.head': part(1, 100), '.over': part(1, 390), '.buf': part(391, 500) }, g = await readBack(files, part(391, 500)), red = await readBack(files, part(391, 500), UNREAD);
    ok(J(g.ns) === WHOLE && g.no === null && !g.log.length && g.same, 'a hub that was killed: what it had in memory alone comes from the file of what left the wrapper\'s ring', { n: g.ns.length, log: g.log });
    ok(red.ns.length === 210, 'RED (joined as they stand): 290 lines are in no history, and nobody says so', { n: red.ns.length });
    const first = await readBack({ '.over': part(1, 390), '.buf': part(391, 500) }, part(391, 500));
    ok(J(first.ns) === WHOLE, '…and where no head was ever kept, from the first line on', { n: first.ns.length });
    // the last line so far is longer than what the ring keeps (a picture in a tool's result): it stays in the ring, so a hub that begins now has a number to go by
    const giant = async (S) => { const file = path.join(HOME, `giant-${++nth}.buf`), G = S.createNumbers({ file }); let ring = ''; for (let i = 1; i <= 40; i++) ring = G.cut(ring + G.put(J(rec(i, i === 40 ? 1200000 : 60))) + '\n'); const g = await readBack({ '.over': text(file.replace(/\.buf$/, '.over')), '.buf': ring }, ring); return { ring: numbers(ring), ns: g.ns, log: g.log }; };
    const big = await giant(SJ), EMPTY = await giant(MC.load('src/said-journal.js', anchored(SJ_SRC, "if (i === ring.length - 1) i = ring.lastIndexOf('\\n', i - 1);", '', 'the last line goes too'), 'last-goes'));
    ok(J(big.ring) === '[40]' && J(big.ns) === J(upTo(40)) && !big.log.length, 'a last line of more than a million characters stays in the ring, and the next hub draws all forty', { ring: big.ring, n: big.ns.length });
    ok(!EMPTY.ring.length && !EMPTY.ns.length && !EMPTY.log.length, 'RED (it leaves the ring like the others): the ring is empty, nothing is drawn, and nobody says so', { ring: EMPTY.ring, n: EMPTY.ns.length });
    // attached again with no fence: dtach let 41 lines go, which stand in the wrapper's own ring
    // …and between them stand two lines of the hub's own: one from before the first of those, and the person's next message as it was sent, behind the last (its record by the agent is line 242)
    const own = (kind, i) => ({ ts: new Date(Date.UTC(2026, 11, 29) + i * 1000).toISOString(), type: 'acp', kind }), ringOf = part(1, 200) + [own('early', 200.5), own('sent', 241.5)].map((r) => J(r) + '\n').join('') + part(242, 500);
    const gap = await readBack({ '.buf': part(1, 500) }, ringOf), places = (ns) => [ns.indexOf('early'), ns.indexOf(201), ns.indexOf(241), ns.indexOf('sent'), ns.indexOf(242)].join();
    ok(J(seen(gap.ns)) === WHOLE && places(gap.ns) === '200,201,241,242,243', 'lines nobody heard at an attach come from the wrapper\'s file, right behind the line they followed: the end of an answer stands above the message that was sent after it', { n: gap.ns.length, places: places(gap.ns) });
    const inHand = async (R, list, { all = ALL, ...o } = {}) => { const asked = [], g = await R.inOrder(list.map((l) => (typeof l === 'string' ? JSON.parse(l) : l)), { more: async (gs) => { asked.push(...gs.map((x) => `${x.from}-${x.to}`)); return new Map(all.map((l) => JSON.parse(l)).map((r) => [r.n, r])); }, ...o }); return { ns: g.records.map((r) => (RING.numberOf(r) || {}).n || r.kind), asked, lost: g.lost }; };
    const AT = MC.load('src/ring-read.js', anchored(fs.readFileSync(path.join(REPO, 'src/ring-read.js'), 'utf8'), 'to: it.n - 1, behind, at });', 'to: it.n - 1, behind: at, at });', 'in front of the next line'), 'in-front-of-the-next'), red3 = await inHand(AT, lines(ringOf));
    ok(places(red3.ns) === '200,202,242,201,243', 'RED (laid in front of the next line that has a number): it stands under that message', { places: places(red3.ns) });
    const B = SJ.createNumbers({ file: null }), two = [ALL[0], ALL[1], ALL[2], B.put(J(rec(1))), B.put(J(rec(2))), ALL[1], ALL[2], ALL[3]], runs = await inHand(RING, two), late = await inHand(RING, ALL.slice(49, 60), { whole: false });
    ok(J(runs.ns) === J([1, 2, 3, 1, 2, 4]) && !runs.asked.length && J(late.ns) === J(upTo(60).slice(49)) && !late.asked.length && (await inHand(RING, ALL.slice(49, 60))).asked[0] === '1-49', 'each run counts for itself, wherever its lines stand; a read that begins inside a run asks for nothing before its first line', { runs, late: late.asked });
    // a stretch twice: the head's end is not found in the ring, for another hub wrote it on
    const twice = await readBack({ '.head': part(1, 100) + part(61, 120), '.buf': part(101, 500) }, part(101, 500)), red2 = await readBack({ '.head': part(1, 100) + part(61, 120), '.buf': part(101, 500) }, part(101, 500), UNREAD);
    ok(J(twice.ns) === WHOLE && red2.ns.length > 500, 'a stretch that stands in the head twice, and in the ring again: each line once; RED: drawn twice', { n: twice.ns.length, red: red2.ns.length });
    // a head with a hole that has the missing stretch further down, and no file has it any more: it is in hand
    const DOWN = [...ALL.slice(0, 100), ...ALL.slice(300, 400), ...ALL.slice(149, 300), ...ALL.slice(400)], RIGHT = J([...upTo(100), ...upTo(500).slice(149)]), TOLD = J([...upTo(100), 'gone 49', ...upTo(500).slice(149)]), hand = await inHand(RING, DOWN, { all: [] }), both = await inHand(RING, DOWN), hub = await readBack({ '.head': part(1, 100) + part(301, 400) + part(150, 300), '.buf': part(401, 500) }, part(401, 500));
    const LETS = await inHand(MC.load('src/ring-read.js', anchored(fs.readFileSync(path.join(REPO, 'src/ring-read.js'), 'utf8'), 'if (gaps.length && !inHand.has(list[i].n)) inHand.set(list[i].n, list[i]);', '', 'let go'), 'let-go'), DOWN, { all: [] });
    ok(J(hand.ns) === RIGHT && hand.lost === 49 && J(both.ns) === WHOLE && both.lost === 0 && J(hub.ns) === TOLD && /: 49 line\(s\)/.test(hub.log[0] || ''), 'lines that came behind a higher one and fill a gap: laid at their place where no file brings them, and only the others are lost', { n: hand.ns.length, lost: hand.lost, log: hub.log });
    ok(LETS.lost === 200 && LETS.ns.length === 300, 'RED (let go for their number): two hundred are called lost, a hundred and fifty-one of them in hand', { n: LETS.ns.length, lost: LETS.lost });
    // a page that goes away while the files are read: what was not looked for is not lost, and a true loss is said afterwards
    const leaves = async (M) => {
      const sid = `sess-${++nth}-1`, dir = path.join(HOME, `hub-${nth}`); fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, `${sid}.over`), part(1, 390)); fs.writeFileSync(path.join(dir, `${sid}.buf`), part(391, 500));
      const session = { backend: 'opencode', buffer: part(391, 500), clients: new Map() }, log = [], was = console.warn; let here = true; console.warn = (...a) => { log.push(a.join(' ')); };
      const reader = (goes) => new M.AcpSessionMessages(session, sid, { buffersDir: dir, wholeRead: async () => { const g = await HD.wholeText(session, sid, { buffersDir: dir }); return { ...g, more: (gaps, w) => { if (goes) here = false; return g.more(gaps, w); } }; } });
      try { await reader(true).rawAsync({ wanted: () => here }); const first = log.length; here = true; fs.unlinkSync(path.join(dir, `${sid}.over`)); await reader(false).rawAsync({ wanted: () => here }); return [first, log.filter((l) => /390 line\(s\).*none of its files/.test(l)).length]; } finally { console.warn = was; }
    };
    const left = await leaves(ACPM), CALLS = await leaves(copy('src/acp-message-manager.js', 'if (run.lost && got.lost && wanted()) got.lost(run.lost);', 'if (run.lost && got.lost) got.lost(run.lost);', 'said all the same'));
    ok(J(left) === '[0,1]' && CALLS[0] === 1 && CALLS[1] < 2, 'a page that went away while the files were read: no loss is said, and the true one behind it is; RED (said all the same): 390 lines that stand in the files are called lost, and the true loss is not said', { left, red: CALLS });
    // nowhere: the disk was full
    const hole = await readBack({ '.over': part(1, 150), '.buf': part(301, 500) }, part(301, 500));
    ok(J(hole.ns) === J([...upTo(150), 'gone 150', ...upTo(500).slice(300)]) && hole.no === null && hole.log.length === 1 && /: 150 line\(s\)/.test(hole.log[0]) && !/line 151/.test(hole.log[0]), 'what is in none of its files: the others in their order, at its place a line that says how many, and the journal says it once', { log: hole.log, no: hole.no });
    // a line leaves the ring's file for the other one between the two reads: read in this order it is met twice, never missed
    const moved = await readBack({ '.head': part(1, 50), '.over': part(1, 300), '.buf': part(200, 500) }, part(400, 500));
    ok(J(moved.ns) === WHOLE, 'one that stands in both of them is taken once', { n: moved.ns.length });
    const cannot = await readBack({ '.head': part(1, 100), '.over': null, '.buf': part(391, 500) }, part(391, 500));
    ok(cannot.ns.length === 210 && cannot.no === 'transcript_reader_restarting' && !cannot.ns.some((n) => typeof n === 'string') && cannot.log.length === 1 && /: 290 line\(s\) its agent said could not be read \(EISDIR\)/.test(cannot.log[0]), 'a file that is there and cannot be read costs its own lines and no others, and they are not called missing: the window says that not all is loaded, over the rest, and asks again; the journal says why', { n: cannot.ns.length, no: cannot.no, log: cannot.log });
    const SMALL = copy('src/server/journal-head.js', 'const READ_MAX = 32 * 1024 * 1024;', 'const READ_MAX = 40000;', 'a small read'), past = await readBack({ '.over': part(1, 390), '.buf': part(391, 500) }, part(391, 500), ACPM, SMALL), n1 = 500 - seen(past.ns).length;
    ok(n1 > 0 && J(past.ns) === J([`past ${n1}`, ...upTo(500).slice(n1)]) && past.no === null && past.log.length === 1 && past.log[0].includes(`: ${n1} older one(s) stand in its files, past what one opening reads`) && !/none of its files/.test(past.log[0]), 'more than one opening reads: the newest come, a line above them says how many older ones stand there, and the journal does not call them lost', { n: past.ns.length, log: past.log });
  }
  {
    // WHAT A PERSON SEES OF IT: a line of the chat at that place, in the page's language, and no bubble goes on across it. One answer, said in pieces: its middle is nowhere
    const P = SJ.createNumbers({ file: null }), said = upTo(9).map((i) => P.put(J({ ...rec(i, 0), update: { sessionUpdate: 'agent_message_chunk', messageId: 'one', content: { type: 'text', text: `piece ${i}. ` } } })) + '\n'), of = (a, b) => said.slice(a - 1, b).join('');
    const drawn = async (files, ring, M = ACPM) => {
      const sid = `sess-${++nth}-1`, dir = path.join(HOME, `hub-${nth}`), session = { backend: 'opencode', buffer: ring, clients: new Map() }, was = console.warn; fs.mkdirSync(dir); for (const [k, t] of Object.entries(files)) { if (t === null) fs.mkdirSync(path.join(dir, sid + k)); else fs.writeFileSync(path.join(dir, sid + k), t); } console.warn = () => { };
      try { const sm = new M.AcpSessionMessages(session, sid, { buffersDir: dir, wholeRead: () => HD.wholeText(session, sid, { buffersDir: dir }) }); await sm.rawAsync(); const mm = new M.AcpMessageManager('s-1'); mm.convertHistory(sm.raw()); return { cards: mm.messages.map((m) => [m.content[0].says ? `${m.content[0].says.code} ${m.content[0].says.n}` : m.content[0].text.trim(), m.ts]), says: mm.messages.map((m) => m.content[0]).filter((c) => c.says), no: sm.notLoaded || null }; } finally { console.warn = was; }
    };
    const faces = (d) => J(d.cards.map(([t]) => t)), FILES = { '.over': of(1, 3), '.buf': of(7, 9) }, g = await drawn(FILES, of(7, 9)), top = await drawn({ '.buf': of(4, 9) }, of(4, 9)), NOBODY = await drawn(FILES, of(7, 9), copy('src/acp-message-manager.js', '!== false, clock, word });', '!== false, clock });', 'nobody is told')), ACROSS = await drawn(FILES, of(7, 9), copy('src/acp-message-manager.js', "if (!(n > 0)) return;\n    this._closeStreams('', emit);", 'if (!(n > 0)) return;', 'one bubble'));
    ok(faces(g) === J(['piece 1. piece 2. piece 3.', 'own-lines-missing 3', 'piece 7. piece 8. piece 9.']) && g.no === null && g.cards[1][1] === g.cards[0][1] + 2000 && faces(top) === J(['own-lines-missing 3', 'piece 4. piece 5. piece 6. piece 7. piece 8. piece 9.']), 'three pieces of an answer are nowhere: a line that says how many stands between what was said before them and behind them, at the time of the last one before; and above the first where the beginning is missing', { g: g.cards, top: top.cards });
    ok(faces(NOBODY) === J(['piece 1. piece 2. piece 3. piece 7. piece 8. piece 9.']), 'RED (nobody is told): one answer with a hole in it, which reads as if it were whole', NOBODY.cards);
    ok(ACROSS.cards[0][0].endsWith('piece 9.'), 'RED (the bubble goes on): what was said behind the hole stands above the line that names it', ACROSS.cards);
    const LOADED = await drawn({ '.over': null, '.buf': of(7, 9) }, of(7, 9), copy('src/acp-message-manager.js', 'if (run.lost && unread()) {', 'if (false) {', 'a file that is there')), GONE = await drawn({ '.over': null, '.buf': of(7, 9) }, of(7, 9), copy('src/acp-message-manager.js', '(past || !unread() ? {', '(true ? {', 'called missing')), waits = await drawn({ '.over': null, '.buf': of(7, 9) }, of(7, 9));
    ok(waits.no !== null && faces(waits) === J(['piece 7. piece 8. piece 9.']) && LOADED.no === null && faces(LOADED) === faces(waits) && faces(GONE).includes('own-lines-missing 6'), 'a file of them cannot be read now: not loaded, and none called missing; RED, each alone: six pieces fewer and no word of it; called missing, and «no file has them»', { waits: [waits.no, waits.cards], loaded: LOADED.no, gone: GONE.cards });
    // a read that began inside the run, for the kept head is longer than one read takes: its first number says how many stand above it
    { const word = (lines, past) => ({ kind: 'lines_missing', lines, ...(past ? { past: true } : {}) }), list = [7, 8, 11].map((n) => ({ ts: n, n: `abcdefgh.${n}` })), show = async (O, whole) => (await O.inOrder(list, { whole, word })).records.map((r) => (r.kind ? `${r.past ? '^' : ''}[${r.lines}]` : r.n.slice(9))).join(' '), SILENT = copy('src/ring-read.js', 'const above = ', 'const above = null && ', 'nobody is told of those above') , g1 = await show(RING, false), g2 = await show(RING, true), r1 = await show(SILENT, false);
      ok(g1 === '^[6] 7 8 [2] 11' && g2 === '[6] 7 8 [2] 11' && r1 === '7 8 [2] 11', 'a read that began inside the run says how many older ones stand above; one that was whole calls them missing. RED (nobody is told): the conversation seems to begin there', { g1, g2, r1 }); }
    const { wrapperWords } = await import(path.join(REPO, 'src/lib/notice-words.js')), [zh, ja] = await Promise.all(['zh', 'ja'].map(async (l) => (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default)), tOf = (table) => (k, v) => ((table ? table[k] : k) ?? `!!${k}`).replace(/\{(\w+)\}/g, (x, name) => v?.[name] ?? x);
    const words = ['own-lines-missing', 'own-lines-past'].map((code) => [null, zh, ja].map((t) => wrapperWords({ code, n: '41' }, tOf(t), null, 'opencode'))), mm = new ACPM.AcpMessageManager('s-2'); mm.convertHistory([{ ts: 1, type: 'acp', kind: 'lines_missing', lines: 41 }, { ts: 1, type: 'acp', kind: 'lines_missing', lines: 41, past: true }]);
    ok(words.every((w) => w.every((x) => x && x.includes('41') && !x.includes('!!')) && new Set(w).size === 3) && !words.flatMap((w) => w.slice(1)).some((w) => /[a-z]{3,}/i.test(w.replace('VibeSpace', ''))) && J(mm.messages.map((m) => m.content[0].text)) === J(words.map((w) => w[0])), `in the page's language: «${words[0][1]}» «${words[1][1]}»; in English the record's own text`, { words, text: mm.messages.map((m) => m.content[0].text) });
  }
  {
    // WHAT IT COSTS: a hole near the end of a long run is found without reading the run; a stretch that a broken write left twice, its first copy torn, is read whole
    const M = SJ.createNumbers({ file: null }), LONG = upTo(6000).map((i) => M.put(J(rec(i))) + '\n'), dir = path.join(HOME, 'cost'), sid = 'sess-9-9', over = path.join(dir, `${sid}.over`); fs.mkdirSync(dir);
    const ask = async (H, text0, from, to) => {
      fs.writeFileSync(over, text0); let read = 0; const open = fs.promises.open;
      fs.promises.open = async (...a) => { const h = await open(...a), was = h.read.bind(h); h.read = async (...b) => { const r = await was(...b); read += r.bytesRead; return r; }; return h; };
      try { const got = await H.missing({}, sid, [{ run: M.run, from, to }], { buffersDir: dir }); return { n: got.size, read }; } finally { fs.promises.open = open; }
    };
    const size = LONG.join('').length, near = await ask(HD, LONG.join(''), 5900, 5920), first = await ask(HD, LONG.join(''), 3, 5), ALLREAD = copy('src/server/journal-head.js', '{ from: one, wanted }', '{ wanted }', 'from the first byte'), red4 = await ask(ALLREAD, LONG.join(''), 5900, 5920);
    ok(near.n === 21 && near.read < size / 2 && first.n === 3 && red4.n === 21 && red4.read >= size, 'a few lines near the end of a long run: its last pages are read; the first ones are found too; RED: the whole file for them', { size, near, first, red: red4 });
    const torn = LONG.slice(0, 5000).join('') + LONG[5000].slice(0, 300) + '\n' + LONG.slice(3000).join(''), again = await ask(HD, torn, 2990, 5990);
    ok(again.n === 3001, 'a stretch written twice, the first time torn: every line asked for comes', again);
  }

  console.log('④ BESIDE AN OLDER WRAPPER, AND OVER A REPLAY');
  {
    const own = ['acp', 'agy'].map((k) => [k, (fs.readFileSync(path.join(REPO, `data/bin/${k}-wrapper.js`), 'utf8').match(/\b(?:record|writeRecord|putRecord)\([^\n]*?[{,]\s*n\s*[:,}][^\n]*/g) || [])]);
    ok(own.every(([, l]) => !l.length), 'no record of the two wrappers names an `n` of its own: the number is laid behind it', own);
    const plain = upTo(300).map((i) => J(rec(i, 60)) + '\n'), g = await readBack({ '.head': plain.slice(0, 200).join(''), '.buf': plain.slice(100).join('') }, plain.slice(100).join(''));
    ok(g.ns.length === 300 && g.ns.every((k) => k === 'update') && !g.log.length, 'lines without a number are joined by their bytes, as ever, and nothing is asked or said of them', { n: g.ns.length });
    const user = { ts: 1, type: 'acp', kind: 'user', text: 'go on' }, key = (r, M = ACPM) => M.AcpMessageManager.recordKey(r), EVERY = copy('src/acp-message-manager.js', 'const { ts, n, ...stable } = record || {};', 'const { ts, ...stable } = record || {};', 'the number in the id');
    const ids = [user, { ...user, n: 'abcdefgh.7' }, { ...user, ts: 9, replay: true, n: 'zzzzzzzz.1' }].map((r) => key(r)), red = [user, { ...user, n: 'abcdefgh.7' }].map((r) => key(r, EVERY));
    ok(new Set(ids).size === 1 && new Set(red).size === 2, 'a person\'s message read back by another run is the same card as before; RED (the number taken for a part of what it says): another one', { ids, red });
  }
} catch (e) { ok(false, 'the suite threw', String((e && e.stack) || e).split('\n').slice(0, 5).join(' | ')); }
report();
