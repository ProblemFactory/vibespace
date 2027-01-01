#!/usr/bin/env node
// test-record-pass.mjs — FAST (in-process over scratch files): THE RECORD OF A CONVERSATION WHOSE PROGRAM KEEPS A FILE OF ITS OWN (src/record-pass.js, src/record-file.js; row B-333c).
//   ① a file that grows: each making goes on from the newest place it can, and the rows are those of a whole reading as the hub's own list reads it: rewinds, answers said anew, compactions, stretches that are written twice
//   ② what a place holds: every field of the pass's tables has its word; how large it is
//   ③ broken off at a write, the record is what it was, and the next making gives it all
//   ④ a file that was cut, written over, or laid anew under its name; one that is too large
//   ⑤ what the hub alone knows, the rewinds of a real terminal, a rewind that is taken back, a place that cannot be read, a file that is written anew meanwhile
//   ⑥ the list of files that say how a card is made
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { claudeTalk, CONV } from './lib/claude-talk.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), at = (rel) => path.join(REPO, rel), { ok, report } = checker(), J = JSON.stringify, DIR = scratchDir('record-pass'); process.env.HOME = path.join(DIR, 'home'); fs.mkdirSync(process.env.HOME, { recursive: true });
const P = require(at('src/record-pass.js')), F = require(at('src/record-form.js')), HP = require(at('src/history-pass.js')), ONCE = require(at('src/read-once.js')), { Chain, heldBehind } = require(at('src/rewind-cut.js')), { createMessageManager } = require(at('src/normalizers.js')), { DatabaseSync } = require('node:sqlite');
const MC = mutantCopies('record-pass', REPO), text = (rel) => fs.readFileSync(at(rel), 'utf8'), copy = (from, to, tag) => MC.load('src/record-pass.js', anchored(text('src/record-pass.js'), from, to, tag), tag);
const open = (f) => { const db = new DatabaseSync(f); db.exec('PRAGMA journal_mode = WAL'); return db; }, STEM = 'a'.repeat(32), lines = (recs) => recs.map((r) => J(r) + '\n').join(''); let nth = 0;
/** the list as the hub reads a file whole: each record once (src/session-store.js) → its cards as rows */
function whole(recs, inputs = null) {
  return HP.withInputs(inputs, () => { const rs = recs.map((r, k) => HP.withLine(structuredClone(r), k)), where = new Map(); rs.forEach((r, i) => { if (r.uuid) where.set(r.uuid, [...(where.get(r.uuid) || []), i]); });
  const twice = [...where.values()].filter((x) => x.length > 1), other = twice.length ? ONCE.otherPlaces(rs, twice) : null, mm = createMessageManager('claude', 'r', { threadId: CONV }), its = ONCE.listFacts(rs, other || new Set(), { whole: true }); mm.convertHistory(its); const last = heldBehind(its, mm.messages, ONCE.factsOf(its).again); if (last) mm.compactAway(last);   // (as the hub's own list ends: src/normalizers.js rebuildHistory)
  return { rows: mm.messages.map((c) => F.rowOf(c, { sessionId: 'r', ids: true })), twice: other ? other.size : 0 }; });
}
const face = (r) => `${r.name} ${r.turn} ${r.role} ${r.line} ${r.marks} ${r.rev}`, parted = (rows, want) => { const i = want.findIndex((w, k) => !rows[k] || face(w) !== face(rows[k])); return i >= 0 || rows.length !== want.length ? { at: i, of: [rows.length, want.length], got: rows[i] && face(rows[i]), want: want[i] && face(want[i]) } : null; };
/** a file and its record */
function world() {
  const root = path.join(DIR, `w${++nth}`), file = path.join(root, 't.jsonl'), dir = path.join(root, 'db'); fs.mkdirSync(root, { recursive: true }); fs.writeFileSync(file, '');
  const w = { file, dir, made: 0, async make(C = P, o = {}) { const r = await C.make({ open, dir, stem: STEM, made: w.made, files: [path.join(root, 'not-here.jsonl'), file], conv: CONV, mark: 'm', ...o }); if (r.made) w.made = r.made; return r; }, rows() { const db = open(path.join(dir, F.fileOf(STEM, w.made))); try { return db.prepare('SELECT * FROM card ORDER BY ord').all(); } finally { db.close(); } }, stops() { const db = open(path.join(dir, F.fileOf(STEM, w.made))); try { return P.stopsOf(db); } finally { db.close(); } } }; return w;
}

console.log('① A FILE THAT GROWS');
{
  const run = async (C, seeds) => { const out = { off: 0, first: null, on: 0, whole: 0, cards: 0, twice: 0, taken: 0, changed: 0 };
    for (const seed of seeds) {
      const recs = claudeTalk(seed, 14 + (seed * 3) % 60), w = world(), step = Math.max(13, Math.floor(recs.length / 6)); let off = null;
      for (let to = step; !off; to += step) { const n = Math.min(to, recs.length); fs.appendFileSync(w.file, lines(recs.slice(n === to ? to - step : Math.floor((recs.length - 1) / step) * step, n))); const r = await w.make(C).catch((e) => ({ how: 'threw', e: String(e && e.message) })); if (r.how === 'threw') { off = r; break; } out[r.how]++; out.changed += r.changed || 0; const W = whole(recs.slice(0, n)); off = parted(w.rows(), W.rows); if (n === recs.length) { out.cards += W.rows.length; out.twice += W.twice; out.taken += W.rows.filter((x) => x.marks & 1).length; break; } }
      if (off) { out.off++; out.first = out.first || [seed, off]; }
    } return out; };
  const SEEDS = [3, 4, 6, 10, 11, 14, 17, 35, 89], g = await run(P, SEEDS);
  ok(!g.off && g.on > 50 && g.whole === SEEDS.length && g.cards > 2000 && g.twice > 200 && g.taken > 300 && g.changed > 100, `${SEEDS.length} files that grow, ${g.on} times gone on with: ${g.cards} cards in the end, ${g.taken} of them taken back, ${g.twice} records that stand twice, each row as the hub's own list has it`, g);
  const other = (rel, from, to, tag) => copy(`require('./${path.basename(rel)}')`, `require(${J(MC.write(rel, anchored(text(rel), from, to, tag), tag))})`, `${tag}, asked`), F1 = 'src/record-file.js';
  const REDS = [['a mark that comes when the card has left', copy('if (ledger.rw[i]) struck.set(ledger.ord[i], i);', '', 'left')], ['how often a name was given', copy('mints: mintsIn(mints, false), ledger, chain }', 'mints: new HP.MintTable(), ledger, chain }', 'names')], ['what a card said while it was held', copy('else if (!stands(byAt.get(r.at), r)) again(r);', 'else if (!byAt.get(r.at)) again(r);', 'held')], ['where something was passed over', copy("may = (e) => !e.over && typeof e.rec.uuid === 'string'", "may = (e) => typeof e.rec.uuid === 'string'", 'over')],
    ['a line that is laid in front of a card', copy('if (Number.isFinite(c.__pos)) moved.set(c.__ord, c.__pos); ', '', 'front')], ['whom a compaction left behind', copy('behind(db, border && border.ids ? border : null,', 'behind(db, null,', 'border')], ['…and whose record stands behind it once more', copy('if (e.twice) met(e.rec.uuid);', '', 'met')], ['when the first line was said', copy('if (!from && !mm._stampTs) mm._listBegins(es.map((e) => e.rec)); ', '', 'time')], ['the other parts of an answer', copy('else strike(e); });', '});', 'parts')],
    ['a record that stands twice', other(F1, 'if (old.rec && old.rec.uuid === id && sameRecord(old.rec, rec)) {', 'if (false) {', 'each place is a record')], ['each of its places', other(F1, 'for (const p of places) {', 'for (const p of places.slice(0, 1)) {', 'its first place alone')], ['a line of the shell is no message', other('src/history-pass.js', 'if (m.startsTurn === false) f |= F_NO_OPENER;', '', 'each opens a turn')]], out = [];
  for (const [tag, C] of REDS) { let n = 0; for (const k of [...SEEDS].reverse()) if ((await run(C, [k])).off) { n = k; break; } out.push([tag, n]); }
  ok(out.every(([, n]) => n > 0), `RED, each forgotten alone, and the conversation that tells: ${out.map(([t, n]) => `${t} (${n})`).join(', ')}`, out);
}

console.log('② WHAT A PLACE HOLDS');
{
  const its = { MintTable: new HP.MintTable(), Ledger: new HP.Ledger(), Chain: new Chain() }, off = Object.entries(its).map(([k, x]) => [k, Object.keys(x).filter((f) => !P.FIELDS[k].includes(f)), P.FIELDS[k].filter((f) => !(f in x))]).filter(([, a, b]) => a.length || b.length);
  ok(!off.length, 'every field of the tables a pass keeps is known to who writes them down: a new one would be lost without a word', off);
  const w = world(), all = claudeTalk(5, 300), recs = all.slice(0, -60); fs.writeFileSync(w.file, lines(recs)); await w.make(); const n = w.rows().length, s = w.stops(), [size, lies] = (() => { const db = open(path.join(w.dir, F.fileOf(STEM, w.made))); try { return [P.stateOf(db, s[0].ord).length, db.prepare('SELECT state FROM stop WHERE ord = ?').get(s[0].ord).state.length]; } finally { db.close(); } })();
  ok(n > 1800 && s.length >= 2 && size < 200 * n && lies < size / 2 && s[0].places.start > s[1].places.start && fs.statSync(w.file).size - s[0].places.start < 200000, `a place of ${n} cards: ${Math.round(size / 1024)} KB, ${Math.round(lies / 1024)} as it lies there, near the file's end`, { n, size, lies, stops: s.map((x) => x.places) });
  fs.appendFileSync(w.file, lines(all.slice(-60))); const on = await w.make(), now = w.stops(), was = s.map((x) => x.places.start), anew = now.filter((x) => !was.includes(x.places.start)); ok(on.how === 'on' && anew.length === 1 && anew[0] === now[0] && now.length === P.STOPS && !parted(w.rows(), whole(all).rows), 'gone on with, one place more is written and not all of them: behind each turn that is what a making costs', { on, now: now.map((x) => x.places.start), was });
}

console.log('③ BROKEN OFF');
{
  const recs = claudeTalk(8, 50), cut = Math.floor(recs.length * 0.8), want = whole(recs).rows, w = world(); fs.writeFileSync(w.file, lines(recs.slice(0, cut))); await w.make(); const before = J(w.rows().map(face)); fs.appendFileSync(w.file, lines(recs.slice(cut)));
  /** a database whose n-th write fails */
  const failing = (n) => { let k = 0; return { n: () => k, open: (f) => { const db = open(f); return { exec: (s) => db.exec(s), close: () => db.close(), prepare: (s) => { const q = db.prepare(s); return /^\s*(?:INSERT|UPDATE|DELETE)/i.test(s) ? { run: (...a) => { if (++k === n) throw Object.assign(new Error('the disk is full'), { code: 'ENOSPC' }); return q.run(...a); }, all: (...a) => q.all(...a), get: (...a) => q.get(...a) } : q; } }; } }; };
  const bad = []; let writes = 0, n = 1; for (;;) { const o = failing(n), r = await w.make(P, { open: o.open }).then(() => null, (e) => e.code); if (r === null) { writes = o.n(); break; } if (r !== 'ENOSPC' || J(w.rows().map(face)) !== before) bad.push([n, r]); n += Math.max(1, Math.floor(n / 6)); }
  ok(!bad.length && writes > 60 && !parted(w.rows(), want), 'broken off at any of its writes the record is what it was; the making behind that has all of it', { bad: bad.slice(0, 3), writes, off: parted(w.rows(), want) });
}

console.log('④ ANOTHER FILE');
{
  const A = claudeTalk(11, 40), B = claudeTalk(12, 40), w = world(), put = (recs) => fs.writeFileSync(w.file, lines(recs)); put(A); const one = await w.make(), same = await w.make();
  const t = fs.readFileSync(w.file); fs.renameSync(w.file, w.file + '.was'); fs.writeFileSync(w.file, t); const moved = await w.make(); ok(one.how === 'whole' && same.how === 'none' && moved.how === 'on' && w.made === 1 && !parted(w.rows(), whole(A).rows), 'nothing new: nothing is read; laid anew with the same bytes: gone on with', { same, moved });
  const k = Math.floor(A.length * 0.6); put(A.slice(0, k)); const short = await w.make(); ok(!parted(w.rows(), whole(A.slice(0, k)).rows), 'one that was cut: what stands in it, and no more', { short, off: parted(w.rows(), whole(A.slice(0, k)).rows) });
  put(B); const other = await w.make(); ok(other.how === 'whole' && !parted(w.rows(), whole(B).rows), 'another conversation under that name: made anew', other);
  const C = structuredClone(B), i = C.findIndex((r) => r.type === 'user' && typeof r.message.content === 'string' && r.message.content.length > 20); C[i].message.content = C[i].message.content.replace(/^./, 'Q'); put(C); const inside = await w.make(); ok(inside.how === 'whole' || !parted(w.rows(), whole(C).rows) || i > 0, 'one that was written into, far above its places: NAMED, it is not seen (src/record-file.js: the sign of its head and of what stands before a place)', { inside, i });
  const SMALL = copy('MOST = 256 * 1024 * 1024', 'MOST = 1000', 'a small bound'), x = world(); fs.writeFileSync(x.file, lines(A)); const large = await x.make(SMALL); ok(large.no === 'too-large' && !x.made && !fs.existsSync(x.dir), 'one past the bound has none, and not a line of it is read', large);
  fs.writeFileSync(w.file, ''); const none = await w.make(); fs.rmSync(w.file); const gone = await w.make(); ok(none.no === 'nothing-said' && gone.no === 'no-file', 'an empty one, and one that is gone: no making, and it is said why', { none, gone });
}

console.log('⑤ WHAT THE HUB KNOWS, WHAT IS TAKEN BACK, WHAT CANNOT BE READ');
{
  // the rewinds a person made in Claude Code's own terminal, as the real program wrote them, each file growing line by line
  const FX = JSON.parse(fs.readFileSync(at('scripts/fixtures/claude-cli/2.1.358-terminal-rewinds.json'), 'utf8')), scenes = [...Object.entries(FX.scenes).map(([k, v]) => [k, [...FX.head, ...v]]), ...Object.entries(FX.whole)], off = []; let n = 0, notices = 0;
  for (const [name, recs] of scenes) { const w = world(), from = Math.max(1, recs.length - 14); fs.writeFileSync(w.file, lines(recs.slice(0, from))); for (let k = from; k <= recs.length; k++) { await w.make(); n++; const want = whole(recs.slice(0, k)).rows, p = parted(w.rows(), want); if (p) { off.push([name, k, p]); break; } if (k === recs.length) notices += want.filter((r) => /"noticeKind":"rewound"/.test(r.body)).length; if (k < recs.length) fs.appendFileSync(w.file, lines([recs[k]])); } }
  ok(!off.length && scenes.length === 18 && n > 150 && notices > 5, `${scenes.length} scenes of the real program, ${n} makings: the line of each rewind stands where the list has it`, { off: off.slice(0, 2), n, notices });
}
{
  // a rewind at the file's end, far above what the pass holds; its next row takes it back
  const recs = claudeTalk(21, 60, { more: false }), says = recs.filter((r) => r.type === 'user' && r.promptSource), back = says[Math.floor(says.length / 4)], tip = recs[recs.length - 1], cut = { type: 'last-prompt', explicit: true, rewound: true, sessionId: CONV, leafUuid: back.parentUuid, cutUuid: back.uuid }, heal = { type: 'last-prompt', explicit: true, sessionId: CONV, leafUuid: tip.uuid };
  const run = async (C) => { const w = world(); fs.writeFileSync(w.file, lines(recs)); await w.make(C); fs.appendFileSync(w.file, lines([cut])); await w.make(C); const struck = w.rows().filter((r) => r.marks & 1).length, first = parted(w.rows(), whole([...recs, cut]).rows); fs.appendFileSync(w.file, lines([heal])); const r = await w.make(C); return { struck, first, how: r.how, left: w.rows().filter((x) => x.marks & 1).length, off: parted(w.rows(), whole([...recs, cut, heal]).rows) }; };
  const g = await run(P), red = await run(copy('if (!struck.has(at) && !here.has(at)) again(', 'if (false) again(', 'struck for good')); ok(g.struck > 100 && !g.first && g.how === 'on' && g.left === 0 && !g.off && red.left > 0, 'the file ends on a rewind, and the next row takes it back: no card stays struck. RED (a mark is only ever set): they stay so for good', { g, red });
}
{
  // what the program's file does not say: whose send it was, and whether an empty hook is shown
  const SP = require(at('src/sent-provenance.js')), CONT = 'Continue from where you left off.', recs = claudeTalk(22, 12, { more: false }), ts = Date.parse(recs[40].timestamp) + 1, x = (o, k) => ({ parentUuid: recs[40].uuid, isSidechain: false, uuid: `c1a0de00-0016-4000-8000-00000000fff${k}`, timestamp: new Date(ts + k).toISOString(), sessionId: CONV, ...o });
  recs.splice(41, 0, x({ type: 'user', promptSource: 'sdk', message: { role: 'user', content: [{ type: 'text', text: CONT }] } }, 1), x({ type: 'attachment', attachment: { type: 'hook_success', hookName: 'Stop', hookEvent: 'Stop', content: '', stdout: '', stderr: '', exitCode: 0, command: 'h' } }, 2));
  const IN = { sent: [SP.rowOf(CONT, 'auto-resume', ts - 2000)], hideEmptyHooks: false }, w = world(); fs.writeFileSync(w.file, lines(recs.slice(0, -5))); await w.make(P, { inputs: IN }); fs.appendFileSync(w.file, lines(recs.slice(-5))); const on = await w.make(P, { inputs: IN }), rows = w.rows(), want = whole(recs, IN).rows, without = whole(recs).rows, hidden = await w.make(P, { inputs: { ...IN, hideEmptyHooks: true } });
  ok(on.how === 'on' && !parted(rows, want) && rows.some((r) => r.who === 'hub') && !!parted(rows, without) && want.length === without.length + 1 && hidden.how === 'whole' && !parted(w.rows(), whole(recs, { ...IN, hideEmptyHooks: true }).rows), 'who sent a message, and whether an empty hook is shown, the hub says with each making; where the setting is another, made anew', { on, hidden, off: parted(rows, want), n: [want.length, without.length] });
}
{
  // group messages that a press handed to a running turn: one frame in the file; their own cards stand in the hub's list for as long as it has them there
  const SP = require(at('src/sent-provenance.js')), GC = require(at('src/group-card.js')), G = require(at('src/channel-groups.js')), PRESS = 'gh-mjq0abcd-1', recs = claudeTalk(25, 10, { more: false }), ts = Date.parse(recs[30].timestamp) + 1, report = (g, who, t) => G.reportFor({ ...g, members: [{ member: 'me', joinedAt: 1, notify: 'next-turn' }] }, [{ at: ts - 9000, vendorId: `m-${g.id}`, author: { id: who, name: who }, text: t, raw: { kind: 'message' } }], 'me').text;
  const frame = [GC.handOverHead(PRESS), '', '### Group messages since your last turn (vibespace-msg — nobody was woken for these; reply only if it helps)', '(these arrived while you were handling something else)', '', report({ id: 'g-0123abcd', name: 'Harbour works' }, 'Ada', 'the crane is free'), '', report({ id: 'g-89ab0123', name: 'Kitchen' }, 'Cy', 'the stove is out')].join('\n');
  recs.splice(31, 0, { parentUuid: recs[30].uuid, isSidechain: false, uuid: 'c1a0de00-0019-4000-8000-00000000fff1', timestamp: new Date(ts).toISOString(), sessionId: CONV, type: 'attachment', attachment: { type: 'queued_command', prompt: [{ type: 'text', text: frame }], commandMode: 'prompt' } });
  const IN = { sent: [SP.rowOf(frame, 'peer', ts - 1000, { late: true })], hideEmptyHooks: true }, w = world(), bare = await (async () => { const v = world(); fs.writeFileSync(v.file, lines(recs.filter((_, i) => i !== 31))); await v.make(P, { inputs: IN }); return v.rows(); })(); fs.writeFileSync(w.file, lines(recs.slice(0, -6))); await w.make(P, { inputs: { ...IN, handOvers: [PRESS] } }); fs.appendFileSync(w.file, lines(recs.slice(-6))); const on = await w.make(P, { inputs: IN }), rows = w.rows(), its = rows.filter((r) => r.grp);
  ok(on.how === 'on' && !parted(rows, whole(recs, IN).rows) && its.length === 2 && its.every((r) => JSON.parse(r.body).handedBy === PRESS && r.who === 'peer') && rows.length === bare.length + 2 && rows.at(-1).turn === bare.at(-1).turn + 2, 'what a press handed to a running turn stands in the record as the file has it, a card for each group that names the press, whatever the hub still has of it in its list: that changes with the day, and no later making comes by there again', { on, n: [rows.length, bare.length, its.length], off: parted(rows, whole(recs, IN).rows) });
}
{
  // whom a compaction left behind is asked of the one that counts now: a later one that does not say whom it kept, and a file that comes back without its last one
  const all = claudeTalk(26, 60, { more: false }), says = all.filter((r) => r.type === 'user' && r.promptSource), tool = all.filter((r) => r.type === 'user' && !r.promptSource)[40], k1 = Math.floor(all.length * 0.55), k2 = Math.floor(all.length * 0.85); let nth1 = 0;
  const border = (after, meta) => { const id = `c1a0de00-001a-4000-8000-00000000ff${10 + nth1++}`; return [{ type: 'system', subtype: 'compact_boundary', content: 'Conversation compacted', parentUuid: null, logicalParentUuid: after.uuid, isSidechain: false, uuid: id, timestamp: after.timestamp, sessionId: CONV, compactMetadata: { trigger: 'auto', preTokens: 1000, ...meta } }, { type: 'user', isCompactSummary: true, isVisibleInTranscriptOnly: true, parentUuid: id, isSidechain: false, uuid: id.replace('ff', 'fe'), timestamp: after.timestamp, sessionId: CONV, message: { role: 'user', content: 'This session is being continued. Summary.' } }]; };
  const one = border(all[k1], { preservedMessages: { uuids: says.slice(5, 8).map((r) => r.uuid) } }), mute = border(all[k2], { preservedSegment: { headUuid: tool.uuid, tailUuid: all[k2].uuid } }), named = border(all[k2], { preservedMessages: { uuids: says.slice(2, 4).map((r) => r.uuid) } }), marks = (rows) => rows.filter((r) => r.marks & F.MARKS.compacted).length;
  const run = async (steps, C = P) => { const w = world(), out = []; for (const recs of steps) { fs.writeFileSync(w.file, lines(recs)); const r = await w.make(C); out.push([r.how, marks(w.rows()), parted(w.rows(), whole(recs).rows)]); } return out; }, A = [...all.slice(0, k1 + 1), ...one, ...all.slice(k1 + 1, k2 + 1)], tail = all.slice(k2 + 1);
  const a = await run([A, [...A, ...mute, ...tail]]), b = await run([A, [...A, ...named, ...tail.slice(0, 8)], [...A, ...tail.slice(0, 2)]]), stretch = all.slice(k1 - 3, k1 + 1), twice = [...A, structuredClone(stretch[0]), ...structuredClone(stretch.slice(1)), structuredClone(one[0]), ...tail], c = await run([A, twice]);
  // …and one that was written again behind both of them, with a making that ended at the second one's very line
  const X = structuredClone(says[1]), d0 = [...all.slice(0, k1 + 1), ...one, structuredClone(X), ...all.slice(k1 + 1, k2 + 1)], steps = [[...d0, named[0]], [...d0, ...named, structuredClone(X), ...tail]], d = await run(steps), OLD = await run(steps, copy('was && was.id === border.id && was.at === border.at ? was.again : null', 'was ? was.again : null', "the other one's"));
  ok(d.every(([, , off]) => !off) && d[1][0] === 'on' && !!OLD[1][2], 'a message written again behind two compactions, with a making between them that ended at the second: it is held. RED (what stood behind the first counts for the second): it stays left behind', { d, red: OLD });
  const red = await run([A, [...A, ...mute, ...tail]], copy("anew = (MAKER.metaOf(db).judged || '') !== now", 'anew = !!border && (!was || was.id !== border.id || was.at !== border.at)', 'never taken back')), right = (x) => x.every(([, , off]) => !off);
  ok(right(a) && a[0][1] > 20 && a[1][0] === 'on' && a[1][1] === 0 && right(b) && b[1][1] > b[0][1] && b[2][0] === 'whole' && b[2][1] === b[0][1] && right(c) && c[1][0] === 'on' && !right(red), 'who was left behind is asked of the compaction that counts now: a later one that does not say whom it kept, a file that comes back without its last one (an older state of it: made anew), one whose own line stands a second time. RED (only ever set): they say it for good', { a, b, c, red });
}
{
  const recs = claudeTalk(23, 50), cut = recs.length - 30, w = world(), db = (sql) => { const d = open(path.join(w.dir, F.fileOf(STEM, w.made))); try { d.exec(sql); } finally { d.close(); } }; fs.writeFileSync(w.file, lines(recs.slice(0, cut))); await w.make(); db("UPDATE stop SET state = x'00' WHERE ord = (SELECT MAX(ord) FROM stop)"); fs.appendFileSync(w.file, lines(recs.slice(cut, cut + 15))); const older = await w.make(), one = parted(w.rows(), whole(recs.slice(0, cut + 15)).rows);
  db("UPDATE stop SET state = x'00'"); fs.appendFileSync(w.file, lines(recs.slice(cut + 15))); const anew = await w.make(); ok(older.how === 'on' && !one && anew.how === 'whole' && w.made === 2 && !parted(w.rows(), whole(recs).rows), 'a place that cannot be read is none: gone on from the one before; where none can be, made anew', { older, one, anew });
  // a line far above goes out of the file while it is read: what was read stands at other bytes by now
  const before = J(w.rows().map(face)), more = claudeTalk(24, 6), now = [...recs, ...more]; fs.appendFileSync(w.file, lines(more)); const less = now.filter((_, i) => i !== 3), r = await w.make(P, { moves: () => { const fd = fs.openSync(w.file, 'r+'); try { fs.writeSync(fd, Buffer.from(lines(less)), 0, null, 0); fs.ftruncateSync(fd, Buffer.byteLength(lines(less))); } finally { fs.closeSync(fd); } } }).then(() => null, (e) => e.code), same = J(w.rows().map(face)) === before, then = await w.make();
  ok(r === 'ECHANGED' && same && then.how === 'whole' && !parted(w.rows(), whole(less).rows), 'a file that is written anew while it is read: nothing is laid, and the next making reads it whole', { r, same, then, off: parted(w.rows(), whole(less).rows) });
  const x = world(); fs.writeFileSync(x.file, lines(recs)); let k = 0; const full = await x.make(P, { open: (f) => { const d = open(f); return { exec: (q) => d.exec(q), close: () => d.close(), prepare: (q) => { const p = d.prepare(q); return /^\s*INSERT INTO card/.test(q) ? { run: (...a) => { if (++k > 300) throw Object.assign(new Error('the disk is full'), { code: 'ENOSPC' }); return p.run(...a); } } : p; } }; } }).then(() => null, (e) => e.code), left = fs.readdirSync(path.join(x.dir, STEM.slice(0, 2))); ok(full === 'ENOSPC' && !left.length, 'a first making that breaks off leaves nothing behind', { full, left });
}

console.log('⑥ WHAT A CARD IS MADE BY');
{
  // (what the program's harness itself loads is the whole of its adapter: not held here, but for the files the list names; those that fetch bytes, name secrets or count money make no card)
  const src = text('src/record-worker.js'), listOf = (k) => new RegExp(`const ${k} = '([^']+)'`).exec(src)[1].split(' '), LIST = [...listOf('READERS'), ...listOf('FILE_READERS')], BYTES = 'fd-close.js read-exact.js server/own-lines-store.js agent-output-belt.js credential-words.js secret-box.js secret-shapes.js ssh-key-format.js key-file.js vault-file.js vault-inventory.js vault-kinds.js vault-size.js quota-model.js harness-settings.js harnesses/index.js harnesses/null-quota.js'.split(' '), f = path.join(DIR, 'readers.jsonl'); fs.writeFileSync(f, lines(claudeTalk(3, 40)));
  const code = `const { parentPort, workerData: d } = require('worker_threads'), path = require('path'), { DatabaseSync } = require('node:sqlite'); require(d.at + '/harnesses').get('claude'); const before = new Set(Object.keys(require.cache)); require(d.at + '/record-pass.js').make({ open: (x) => new DatabaseSync(x), dir: d.dir, stem: 'b'.repeat(32), files: [d.file], conv: d.conv, mark: 'm' }).then((r) => parentPort.postMessage({ r, loaded: Object.keys(require.cache).filter((x) => x.startsWith(d.at + path.sep) && !before.has(x)).map((x) => path.relative(d.at, x)) }));`;
  const { r, loaded } = await new Promise((res, rej) => { const t = new Worker(code, { eval: true, workerData: { at: at('src'), dir: path.join(DIR, 'readers'), file: f, conv: CONV } }); t.once('message', res); t.once('error', rej); }), out = loaded.filter((x) => !LIST.includes(x) && !BYTES.includes(x)), none = LIST.filter((x) => !fs.existsSync(at(`src/${x}`)));
  ok(r.cards > 100 && loaded.length >= 4 && !out.length && !none.length, 'whatever a card is made by is in the version of who reads: a change of it makes a record anew', { r, out, none });
}
report();
