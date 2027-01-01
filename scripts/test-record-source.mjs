#!/usr/bin/env node
// test-record-source.mjs — FAST (in-process over scratch files, one worker thread): WHAT A CONVERSATION's RECORD IS MADE OF (src/record-source.js), AND ONE WHOLE MAKING (src/record-maker.js `make`, src/record-worker.js; row B-333c).
//   ① while a window runs it: its lines wherever they stand by then, each once; made on from the newest stop, the rows are those of a whole reading
//      …and lines that leave the ring for the older file while they are read are in one of the two
//   ② the window ends, and its lines move into what VibeSpace keeps, what is a secret taken out: made anew of them, the same rows by the same names; asked again, nothing is read
//   ③ the next run says it all again: until it has, the record is as it was; then it is made anew beside it, and what the first run lost is there
//   ④ a tool that stands open for hundreds of calls, and ends; lines that are in no file; an older wrapper's, that has no numbers; another version of the reader; a making that was broken off; a late result for a card whose row is cut
//   ⑤ the thread itself, and the list of files that say how a card is made
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { talk } from './lib/acp-talk.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, DIR = scratchDir('record-source'); process.env.HOME = path.join(DIR, 'home'); fs.mkdirSync(process.env.HOME, { recursive: true });
const M = require(path.join(REPO, 'src/record-maker.js')), S = require(path.join(REPO, 'src/record-source.js')), F = require(path.join(REPO, 'src/record-form.js')), OWN = require(path.join(REPO, 'src/own-lines.js')), ST = require(path.join(REPO, 'src/server/own-lines-store.js')), { AcpRecordReader } = require(path.join(REPO, 'src/acp-message-manager.js')), { DatabaseSync } = require('node:sqlite');
const MC = mutantCopies('record-source', REPO), copy = (rel, from, to, tag) => MC.load(rel, anchored(fs.readFileSync(path.join(REPO, rel), 'utf8'), from, to, tag), tag);
const open = (f) => { const db = new DatabaseSync(f); db.exec('PRAGMA journal_mode = WAL'); return db; }, newReader = (sid) => new AcpRecordReader(sid);
let nth = 0;
/** one conversation: its data folder, its window's files, its records */
function world(program = 'opencode', conv = 'ses') {
  const root = path.join(DIR, `w${++nth}`), data = path.join(root, 'data'), buffersDir = path.join(data, 'session-buffers'), dir = path.join(root, 'records'); fs.mkdirSync(buffersDir, { recursive: true });
  const w = { data, buffersDir, dir, made: 0, window: 'sess-1-1', stem: F.stemOf({ program, conv }), where: () => ({ dataDir: data, buffersDir, program, conv, window: w.window }) };
  w.put = (kind, recs, id = 'sess-1-1') => fs.writeFileSync(path.join(buffersDir, `${id}.${kind}`), recs.map((r) => J(r) + '\n').join('')); w.add = (recs, id = 'sess-1-1') => fs.appendFileSync(path.join(buffersDir, `${id}.buf`), recs.map((r) => J(r) + '\n').join(''));
  w.side = (id = 'sess-1-1') => fs.writeFileSync(path.join(buffersDir, `${id}.json`), J({ pid: 1, mode: 'chat', backend: program, sessionId: conv, cwd: '/w', sessionName: 'a talk' })); w.side();
  w.make = async ({ C = M, mark = 'a', ...o } = {}) => { const r = await C.make({ open, dir, stem: w.stem, made: w.made, where: w.where(), newReader, mark, ...o }); if (r.made) w.made = r.made; return r; };
  w.file = (n = w.made) => path.join(dir, F.fileOf(w.stem, n)); w.rows = (n) => { const db = open(w.file(n)); try { return db.prepare('SELECT * FROM card ORDER BY ord').all(); } finally { db.close(); } };
  w.ends = async (id = 'sess-1-1') => { const r = await ST.keepWindow(buffersDir, id); if (r.kept) for (const f of fs.readdirSync(buffersDir)) if (f.startsWith(`${id}.`)) fs.unlinkSync(path.join(buffersDir, f)); w.window = null; return r; };
  return w;
}
const face = (r) => `${r.name} ${r.turn} ${r.rev} ${r.marks} ${r.fat}`, whole = (recs, all = false) => { const mm = newReader('r'); mm.convertHistory(recs); return mm.messages.map((c) => F.rowOf(c, { sessionId: 'r', all })); };
const parted = (rows, recs, all = false) => { const b = whole(recs, all), i = b.findIndex((r, k) => !rows[k] || face(r) !== face(rows[k])); return i >= 0 || rows.length !== b.length ? { at: i, of: [rows.length, b.length], got: rows[i] && face(rows[i]), want: b[i] && face(b[i]) } : null; };
const renamed = (recs, run, from = 1) => recs.map((r, i) => ({ ...r, n: `${run}.${from + i}` })), text = (t) => ({ type: 'text', text: t });
/** …and what its program says when the conversation is brought back: the messages and the answers, and the tools as they ended */
const again = (recs, run) => { const out = []; for (const r of recs) { if (r.kind === 'user') out.push({ ts: r.ts, type: 'acp', kind: 'update', replay: true, update: { sessionUpdate: 'user_message_chunk', messageId: `u-${out.length}`, content: r.content[0] } }); else if (r.kind === 'update' && /^(agent_message_chunk|agent_thought_chunk|tool_call)/.test(r.update.sessionUpdate)) out.push({ ...r, replay: true }); } return renamed(out, run); };
const begins = (run, n, how = 'load') => ({ ts: '2027-01-01T00:00:00.000Z', type: 'acp', kind: 'session', sessionId: 'ses', how, n: `${run}.${n}` });

console.log('① WHILE A WINDOW RUNS IT');
{
  const w = world(), T = talk(3, 60), at = (a, b) => T.slice(a, b), hows = []; let off = null;
  const none = await w.make(); ok(none.no === 'nothing-said' || none.no === 'no-numbers', 'nothing was said yet: there is no record, and it is said why', none);
  // the wrapper's files as they grow: the ring lets go of lines, which stand in `.over` then, and `.over` becomes `.over.1`
  for (let to = 17; !off && to < T.length + 17; to += 17) {
    const end = Math.min(to, T.length), ring = Math.max(0, end - 40), old = Math.floor(ring / 2);
    w.put('over.1', at(0, old)); w.put('over', at(old, ring + 3 > end ? end : ring + 3)); w.put('buf', at(ring, end)); hows.push((await w.make()).how); off = parted(w.rows(), T.slice(0, end));
  }
  ok(!off && hows[0] === 'whole' && hows.filter((h) => h === 'on').length > 10 && w.made === 1, `after each of ${hows.length} looks the rows are those of a whole reading; once from the beginning, then on from the newest stop, in one file`, { off, hows: hows.join() });
  const same = await w.make(); ok(same.how === 'on' || same.how === 'none', 'asked again with nothing new: nothing changes', same); ok(!parted(w.rows(), T), '…and the rows are the same', null);
  fs.appendFileSync(path.join(w.buffersDir, 'sess-1-1.buf'), '{"ts":"2027-01-01T00:00:00.000Z","type":"acp","kind":"us'); await w.make(); ok(!parted(w.rows(), T), 'a line that is still being written is none yet', null); fs.writeFileSync(path.join(w.buffersDir, 'sess-1-1.buf'), at(T.length - 40, T.length).map((r) => J(r) + '\n').join(''));
  w.put('over', at(20, T.length - 30)); const all = (await S.read(w.where())).records, BOTH = (await copy('src/record-source.js', 'const x = await some(f, kept.last, before, false);', 'const x = await some(f, kept.last, Infinity, false);', 'each file for itself').read(w.where())).records; ok(!parted(whole(all), T) && !!parted(whole(BOTH), T), 'lines that stand in two of its files are read once. RED (each file for itself): twice', { all: all.length, both: BOTH.length });
  // the wrapper cuts its ring while the files are read, after each look into one of them: a line leaves the one for the other
  {
    const u = world(), N = T.length, lay = (cut) => { u.put('over.1', at(0, 20)); u.put('over', at(20, cut)); u.put('buf', at(cut, N)); }, real = ST.pagesOf, torn = async (C) => { let bad = 0, looks = 0; for (let k = 0; ; k++) { lay(N - 60); let n = 0; ST.pagesOf = async function* (f, o) { try { yield* real(f, o); } finally { if (n++ === k) lay(N - 12); } }; try { const r = (await C.read(u.where())).records; if (r.some((x) => x.kind === 'lines_missing') || r.filter((x) => x.n).length !== N) bad++; } finally { ST.pagesOf = real; } looks = n; if (k >= looks) break; } return { bad, looks }; };
    const g = await torn(S), OLD = await torn(copy('src/record-source.js', 'for (const f of [...r.files].reverse()) { const x = await some(f, kept.last, before, false); parts.unshift(x.out); before = Math.min(before, x.first); if (before <= kept.last + 1) break; }', 'let last = kept.last; for (const f of r.files) { const x = await some(f, last, before, false); parts.push(x.out); last = Math.max(last, x.last); }', 'the older file first'));
    ok(g.bad === 0 && g.looks > 3 && OLD.bad > 0, 'the ring is cut between two looks into its files, whichever they are: no line is called missing. RED (the older file first): one that left the one for the other is in neither', { g, red: OLD });
  }
  // a long file: what stands behind a place near its end is read from there and not from its beginning; and what was not read is not taken as read
  {
    const u = world(), LONG = talk(31, 700).map((r) => (r.kind === 'update' && r.update.content && r.update.content.text ? { ...r, update: { ...r.update, content: { ...r.update.content, text: `${r.update.content.text} ${'long '.repeat(400)}` } } } : r)), N = LONG.length, real = ST.pagesOf, seen = []; u.put('buf', LONG.slice(0, N - 30)); await u.make(); const size = fs.statSync(path.join(u.buffersDir, 'sess-1-1.buf')).size; u.add(LONG.slice(N - 30));
    ST.pagesOf = (f, o) => { seen.push((o && o.from) || 0); return real(f, o); }; let on = null; try { on = await u.make(); } finally { ST.pagesOf = real; }
    ok(size > 3 * 1024 * 1024 && on.how === 'on' && seen.some((x) => x > size - 2 * 1024 * 1024) && !parted(u.rows(), LONG), 'of a long file only its end is read again, and nothing is missing', { size, seen, on, off: parted(u.rows(), LONG) });
    // the ring shrinks between the look at its end and the reading: this making has not all of it, and the next one is not told that nothing is new
    const run = async (C) => { const v = world(), T1 = talk(33, 40); v.put('buf', T1.slice(0, 60)); await v.make({ C }); v.put('buf', T1); let n = 0; ST.pagesOf = async function* (f, o) { n++; for await (const page of real(f, o)) yield n > 1 && /\.buf$/.test(f) ? page.slice(0, -5) : page; }; try { await v.make({ C }); } finally { ST.pagesOf = real; } const short = !!parted(v.rows(), T1), then = await v.make({ C }); return { short, how: then.how, off: parted(v.rows(), T1), n }; };
    const g = await run(M), LOOK = await run(copy('src/record-maker.js', "require('./record-source.js')", `require(${J(MC.write('src/record-source.js', anchored(fs.readFileSync(path.join(REPO, 'src/record-source.js'), 'utf8'), 'upto: last.to ? reach(its, last, after) : till', 'upto: till', 'as it was seen'), 'as it was seen'))})`, 'as it was seen'));
    ok(g.short && !g.off && LOOK.short && !!LOOK.off, 'a making that met less than the look before it saw goes on from what it has laid. RED (how far it reaches is what was seen): the lines stay away until the next one comes', { g, red: LOOK });
  }
  const mode = fs.statSync(w.file()).mode & 0o777; ok(mode === 0o600 && (fs.statSync(path.dirname(w.file())).mode & 0o777) === 0o700, 'readable by its person alone', mode.toString(8));
  console.log('② THE WINDOW ENDS');
  const before = w.rows().map(face), r = await w.ends(), kept = await w.make(), after = w.rows().map(face); ok(r.kept && !fs.readdirSync(w.buffersDir).length && w.made === 2 && kept.how === 'whole' && kept.raw === false && J(after) === J(before), 'its lines are what VibeSpace keeps by now, the pieces of one text joined: made anew of them, the same rows by the same names', { kept, n: after.length });
  { const real = ST.pagesOf; let n = 0, r2 = null; ST.pagesOf = (...a) => { n++; return real(...a); }; try { r2 = await w.make(); } finally { ST.pagesOf = real; } ok(r2.how === 'none' && n === 0, 'asked again it is known that nothing is new, and not a line is read', { r2, n }); }
  // a secret that was said while the window ran: the file that is kept has it taken out, and so has the record behind it
  {
    const HOT = ['sk-', 'ant-'].join('') + 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4', run = async (C, CM = M) => { const u = world(), its = renamed([...talk(7, 3), { ts: '2027-01-01T00:00:00.000Z', type: 'acp', kind: 'update', update: { sessionUpdate: 'agent_message_chunk', messageId: 'hot', content: text(`the key is ${HOT} and that is all`) } }, { ts: '2027-01-01T00:00:01.000Z', type: 'acp', kind: 'prompt_end', promptId: 'h', stopReason: 'end_turn' }], 'abcdefgh'); u.put('buf', its); const live = await u.make({ C: CM }), had = u.rows().some((x) => x.body.includes(HOT)); await u.ends(); const over = await u.make({ C: CM }); return { raw: live.raw, had, left: u.rows().some((x) => x.body.includes(HOT)), how: over.how }; };
    const g = await run(null), BYNAME = copy('src/record-maker.js', "require('./record-source.js')", `require(${J(MC.write('src/record-source.js', anchored(fs.readFileSync(path.join(REPO, 'src/record-source.js'), 'utf8'), "(r.files ? `${r.run}:${LIVE}${r.full ? ':full' : ''}` : `${r.run}:${r.to || r.lines}:${r.size}:${r.laid}${r.shapes ? ':shapes' : ''}`)", 'r.run', 'by its name'), 'by its name'))})`, 'a run by its name');
    const red = await run(null, BYNAME); ok(g.raw === true && g.had && !g.left && g.how === 'whole' && red.left, 'a secret that was said stands in the record while the window runs, as in the chat, and is gone from it once the lines are kept. RED (a run is called by its name): it stays in clear', { g, red });
  }
  // judged while the vault was closed: its own values may stand there in clear, so the record of it is one that goes at the next opening; judged again, made anew
  {
    const u = world(); u.put('buf', talk(7, 3)); await u.ends(); const f = (await ST.runsOf(ST.dirOf(u.data, 'opencode', 'ses')))[0].file, lines = fs.readFileSync(f, 'utf8').trimEnd().split('\n'), foot = JSON.parse(lines.pop()); fs.writeFileSync(f, [...lines, J({ ...foot, shapes: true })].join('\n') + '\n'); const shut = await u.make(); fs.writeFileSync(f, [...lines, J({ ...foot, laid: (foot.laid || 0) + 1 })].join('\n') + '\n'); const over = await u.make();
    ok(shut.how === 'whole' && shut.raw === true && over.how === 'whole' && over.raw === false, 'a run that was kept while the vault was closed: its record is not a clean one until it was judged again, and is made anew then', { shut, over });
  }
  console.log('③ THE NEXT RUN');
  w.window = 'sess-1-2'; w.side('sess-1-2'); const M0 = w.made, R = again(T, 'bcdefghi'); w.add(R.slice(0, 50), 'sess-1-2'); const EARLY = copy('src/record-source.js', 'if (await begun(had ? [had.file, ...files] : files, end.run)) runs.push(', 'if (true) runs.push(', 'from its first line'), keys = [J((await S.read(w.where())).key), J((await EARLY.read(w.where())).key)], mid = await w.make(), was = w.rows(M0).map(face); ok(w.made === M0 && J(was) === J(before) && mid.how !== 'whole', 'while the program still says it all again the record is what it was', mid); ok(!keys[0].includes('bcdefghi') && keys[1].includes('bcdefghi'), 'RED (a run counts from its first line on): it is made anew in the middle of that, of a part', keys);
  w.add(R.slice(50), 'sess-1-2'); const more = [begins('bcdefghi', R.length + 1), ...renamed(talk(8, 6, 'later').slice(1), 'bcdefghi', R.length + 2)]; w.add(more, 'sess-1-2'); const anew = await w.make();
  const keptRun = (await ST.runsOf(ST.dirOf(w.data, 'opencode', 'ses')))[0], lines = fs.readFileSync(keptRun.file, 'utf8').trimEnd().split('\n').map((l) => JSON.parse(l)), want = OWN.chain(OWN.holed([...lines, ...R, ...more]));
  ok(anew.how === 'whole' && w.made === M0 + 1 && !parted(w.rows(), want) && J(w.rows(M0).map(face)) === J(before), 'then it is made anew under the next number, each thing once, and the one before stands untouched until its owner takes it away', { anew, off: parted(w.rows(), want) });
  const next = renamed(talk(9, 3, 'and').slice(1), 'bcdefghi', R.length + 1 + more.length); w.add(next, 'sess-1-2'); const on = await w.make(); ok(on.how === 'on' && w.made === M0 + 1 && !parted(w.rows(), [...want, ...next]), 'and goes on from there', { on, off: parted(w.rows(), [...want, ...next]) });
}

console.log('④ WHAT IS MISSING, WHAT HAS NO NUMBER, WHAT IS CUT');
{
  // a call that a stopped turn left open; more calls than the state's table holds; its end; and two turns more, each with a making of its own
  const ts = '2027-01-02T00:00:00.000Z', up = (u) => ({ ts, type: 'acp', kind: 'update', update: u }), turn = (k, its) => [{ ts, type: 'acp', kind: 'user', msgId: `t-${k}`, content: [text(`turn ${k}`)] }, { ts, type: 'acp', kind: 'prompt_start', promptId: `p-${k}` }, ...its, { ts, type: 'acp', kind: 'prompt_end', promptId: `p-${k}`, stopReason: 'end_turn' }], call = (id) => [up({ sessionUpdate: 'tool_call', toolCallId: id, kind: 'execute', title: id, status: 'in_progress', rawInput: { command: id } }), up({ sessionUpdate: 'tool_call_update', toolCallId: id, status: 'completed', rawOutput: 'ok' })];
  const steps = [[{ ts, type: 'acp', kind: 'session', sessionId: 'ses', how: 'new' }, ...turn(0, call('far').slice(0, 1))], ...[1, 2, 3].map((k) => turn(k, Array.from({ length: 100 }, (_, i) => call(`c-${k}-${i}`)).flat())), turn(4, [up({ sessionUpdate: 'tool_call_update', toolCallId: 'far', status: 'completed', rawOutput: 'at last' })]), turn(5, call('x')), turn(6, call('y'))];
  const run = async (C) => { const w = world(), all = []; let off = null; for (const st of steps) { const its = renamed(st, 'abcdefgh', all.length + 1); all.push(...its); w.add(its); await w.make({ C }); off = off || parted(w.rows(), all); } const far = w.rows().find((r) => r.native === 'far'); return { off, says: far.body.includes('at last'), n: w.rows().length }; };
  const g = await run(M), LOST = await run(copy('src/record-maker.js', "require('./record-state.js')", `require(${J(MC.write('src/record-state.js', anchored(fs.readFileSync(path.join(REPO, 'src/record-state.js'), 'utf8'), 'if (c.toolCallId && !mm.toolCards.has(c.toolCallId)) mm.toolCards', 'if (false) mm.toolCards', 'its card has no name'), 'its card has no name'))})`, 'a state whose card has no name'));
  ok(!g.off && g.says && LOST.off && !LOST.says, 'a tool that stood open for three hundred calls ends, and two turns later its card still says what it gave back. RED (the state lets its name go): it goes back to «running»', { g, red: LOST });
}
{
  const w = world(), T = talk(5, 30), hole = T.filter((r, i) => i < 40 || i > 46); w.put('buf', hole); await w.make(); const rows = w.rows(), gap = rows.filter((r) => /own-lines-missing/.test(r.body));
  ok(gap.length === 1 && gap[0].name === `${T[40].n}` && !parted(rows, OWN.holed(hole).map((r) => (r.kind === 'lines_missing' ? { ...r, n: T[40].n } : r))), 'lines that are in no file: the record says it at their place, by the first number that is missing', gap.map((r) => r.name));
  const more = renamed(talk(6, 4, 'x').slice(1), 'abcdefgh', T.length + 5); w.add(more); await w.make(); const g2 = w.rows().filter((r) => /own-lines-missing/.test(r.body)); ok(g2.length === 2 && g2[1].name === `abcdefgh.${T.length + 1}`, '…also where they are missing behind the place it goes on from', g2.map((r) => r.name));
}
{
  const w = world(), T = talk(11, 12).map(({ n, ...r }) => r); w.put('buf', T); const live = await w.make(); ok(live.no === 'no-numbers' && !w.made, 'an older wrapper that still runs: no record, and the conversation opens as before', live);
  await w.ends(); const r = await w.make(), rows = w.rows(); ok(r.how === 'whole' && rows.length > 20 && rows.every((x) => /^[0-9a-z]{8}\.\d+(\.\d+)?$/.test(x.name)) && new Set(rows.map((x) => x.name)).size === rows.length, 'what is kept of it once it is over has a record, its lines counted from the file that nobody writes again', { r, n: rows.length });
  const same = await w.make(); ok(same.how !== 'whole' && J(w.rows().map(face)) === J(rows.map(face)), '…the same each time', same);
}
{
  const w = world(), T = talk(13, 30); w.put('buf', T); await w.make(); const a = w.rows().map(face), r = await w.make({ mark: 'b' }); ok(r.how === 'whole' && w.made === 2 && J(w.rows().map(face)) === J(a), 'another version of the reader: made anew beside it', r);
  fs.writeFileSync(w.file(3), 'half a file'); fs.writeFileSync(`${w.file(3)}-wal`, 'x'); const c = await w.make({ mark: 'c' }); ok(c.made === 3 && J(w.rows().map(face)) === J(a), 'what a making that was broken off left under the next number is nobody\'s: written over', c);
  fs.writeFileSync(w.file(3), 'no database'); for (const x of ['-wal', '-shm']) fs.rmSync(w.file(3) + x, { force: true }); const d = await w.make({ mark: 'c' }); ok(d.made === 4 && J(w.rows().map(face)) === J(a), 'and a record that is no database any more is made anew', d);
}
{
  const ts = '2027-01-02T00:00:00.000Z', up = (u) => ({ ts, type: 'acp', kind: 'update', update: u }), LONG = 'x'.repeat(9000), first = [{ ts, type: 'acp', kind: 'session', sessionId: 'ses', how: 'new' }, { ts, type: 'acp', kind: 'user', msgId: 'm0', content: [text('begin')] }, { ts, type: 'acp', kind: 'permission_request', requestId: 'far-q', toolCall: { toolCallId: 'far', kind: 'edit', title: 'far', rawInput: { file_path: '/w/a', old_string: LONG, new_string: 'n' } }, options: [{ optionId: 'y', name: 'Allow', kind: 'allow_once' }] }, { ts, type: 'acp', kind: 'permission_resolved', requestId: 'far-q', outcome: 'selected', optionId: 'y' }, up({ sessionUpdate: 'tool_call', toolCallId: 'far', kind: 'edit', title: 'far', status: 'completed', rawInput: { file_path: '/w/a', old_string: LONG, new_string: 'n' } }), { ts, type: 'acp', kind: 'prompt_end', promptId: 'e', stopReason: 'end_turn' }];
  const run = async (C, S1 = null) => { const w = world(), T = renamed([...first, ...talk(17, 90).slice(1)], 'abcdefgh'); w.put('buf', T); await w.make({ C }); const late = renamed([up({ sessionUpdate: 'tool_call_update', toolCallId: 'far', status: 'failed', rawOutput: 'it was not there' }), { ts, type: 'acp', kind: 'prompt_end', promptId: 'f', stopReason: 'end_turn' }], 'abcdefgh', T.length + 1); w.add(late); const r = await w.make({ C }); return { r, off: parted(w.rows(), [...T, ...late]) }; };
  const g = await run(M), KEPT = await run(copy('src/record-maker.js', "if (!has.has(row.native)) throw", 'if (false) throw', 'as it is kept'));
  ok(!g.off && g.r.how === 'on' && g.r.changed === 1, 'a result that comes two hundred cards behind its call, whose row is cut: the call\'s own lines are read again, its answered question with them, and the card says all of it', g); ok(!!KEPT.off, 'RED (added to the row as it is kept): it is another card than a whole reading gives', KEPT.off);
}

console.log('⑤ THE THREAD');
{
  const w = world(), T = talk(21, 20); w.put('buf', T); const th = new Worker(path.join(REPO, 'src/record-worker.js')), ask = (m) => new Promise((res, rej) => { th.once('message', res); th.once('error', rej); th.postMessage(m); });
  const its = { program: 'opencode', conv: 'ses', mark: 'a', where: w.where() }, o = await ask({ id: 1, op: 'open', dir: w.dir }), a = await ask({ id: 2, op: 'make', ...its }), b = await ask({ id: 3, op: 'nothing' }), c = await ask({ id: 4, op: 'make', ...its }); await th.terminate(); w.made = a.made || 0;
  ok(o.ok && a.ok && a.made === 1 && a.how === 'whole' && !parted(w.rows(), T, true) && w.rows().every((r) => r.fat === 0) && b.ok === false && typeof b.code === 'string' && c.ok && c.how !== 'whole', 'a thread of its own makes it; an act that fails says its code, and the thread goes on', { o, a, b, c }); let threw = false; try { require(path.join(REPO, 'src/record-worker.js')); } catch { threw = true; } ok(threw, 'and it runs nowhere else', null);
  // …what it calls the version of who reads: every file that reading loads, in a thread that has loaded nothing else
  const LIST = /const READERS = '([^']+)'\.split\(' '\)/.exec(fs.readFileSync(path.join(REPO, 'src/record-worker.js'), 'utf8'))[1].split(' '), BYTES = ['fd-close.js', 'read-exact.js', 'read-once.js', 'server/own-lines-store.js'], lines = talk(3, 40);
  const code = `const { parentPort, workerData: d } = require('worker_threads'), path = require('path'), { AcpRecordReader } = require(d.at + '/acp-message-manager.js'), mm = new AcpRecordReader('r'); mm.convertHistory(d.lines); require(d.at + '/record-maker.js'); const A = require(d.at + '/harnesses/artifacts-of.js'); for (const r of d.lines) A.acp(r); parentPort.postMessage(Object.keys(require.cache).filter((f) => f.startsWith(d.at + path.sep)).map((f) => path.relative(d.at, f)));`;
  const loaded = await new Promise((res, rej) => { const t = new Worker(code, { eval: true, workerData: { at: path.join(REPO, 'src'), lines } }); t.once('message', res); t.once('error', rej); }), out = loaded.filter((f) => !LIST.includes(f) && !BYTES.includes(f)), none = LIST.filter((f) => !fs.existsSync(path.join(REPO, 'src', f)));
  ok(loaded.length > 30 && !out.length && !none.length, 'whatever a card is made by is in the version of who reads: a change of it makes a record anew', { out, none });
}
report();
