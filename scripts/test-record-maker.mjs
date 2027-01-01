#!/usr/bin/env node
// test-record-maker.mjs — FAST (in-process, node:sqlite over scratch files): THE ROWS OF A CONVERSATION's RECORD ARE LAID (src/record-maker.js; row B-333c).
//   ① made at once and made in portions, each from the newest stop: the rows of a whole reading, and its turns
//   ② it breaks off at any write: the file stands one step earlier, whole, and the next making goes on from there
//   ③ the end of the source was written anew: from an older stop; a result that comes late is added to a card that was read again whole
//   ④ the cards of what the agent made, which are no lines of its
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { talk } from './lib/acp-talk.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify;
const REL = 'src/record-maker.js', M = require(path.join(REPO, REL)), F = require(path.join(REPO, 'src/record-form.js')), { AcpRecordReader: AcpMessageManager, AcpMessageManager: LiveReader } = require(path.join(REPO, 'src/acp-message-manager.js')), OWN_LINES = require(path.join(REPO, 'src/own-lines.js')), { DatabaseSync } = require('node:sqlite');
const MC = mutantCopies('record-maker', REPO), copy = (from, to, tag) => MC.load(REL, anchored(fs.readFileSync(path.join(REPO, REL), 'utf8'), from, to, tag), tag), DIR = scratchDir('record-maker');
const HOW = { newReader: (sid) => new AcpMessageManager(sid), endsTurn: (r) => r.kind === 'prompt_end', placeOf: (r) => ({ n: r.n }), src: 1 };
let nth = 0; const open = (file = path.join(DIR, `${++nth}.db`)) => { const db = new DatabaseSync(file); db.exec('PRAGMA journal_mode = WAL'); return Object.assign(db, { file }); }, made = (C = M) => { const db = open(); C.begin(db, { conv: 'ses' }); return db; };
const whole = (recs) => { const mm = new AcpMessageManager('r'); mm.convertHistory(recs); return mm.messages.map((c) => F.rowOf(c, { sessionId: 'r' })); }, face = (r) => `${r.name} ${r.turn} ${r.rev} ${r.marks} ${r.fat} ${r.body.length}`;
const rows = (db) => db.prepare('SELECT * FROM card ORDER BY ord').all(), parted = (db, recs) => { const a = rows(db), b = whole(recs), i = b.findIndex((r, k) => !a[k] || face(r) !== face(a[k]) || a[k].ord !== k + 1); return i >= 0 || a.length !== b.length ? { at: i, of: [a.length, b.length], got: a[i] && face(a[i]), want: b[i] && face(b[i]) } : null; };
const behind = (recs, n) => { const i = recs.findIndex((r) => r.n === n); return recs.slice(i + 1); };
/** as its owner does it: from the newest stop, what stands behind it up to now */
const goOn = (db, recs, { C = M, stop = 0, ...how } = {}) => { const from = C.stopsOf(db)[stop] || null; return C.lay(db, from ? behind(recs, from.places.n) : recs, { ...HOW, from, ...how }); };

console.log('① AT ONCE, AND IN PORTIONS');
{
  const T = talk(3, 120), a = made(), g = M.lay(a, T, HOW); ok(!parted(a, T) && g.cards > 300 && g.stops === M.STOPS && M.metaOf(a).cards === g.cards && M.metaOf(a).form === F.FORM, `${g.cards} cards at once, each at its place, with the ${M.STOPS} newest stops`, { g, parted: parted(a, T) });
  const b = made(); let steps = 0, off = null, changed = 0; for (let to = 23; !off && steps < 200; to += 23) { const r = goOn(b, T.slice(0, to)); changed += r.changed; steps++; off = parted(b, T.slice(0, to)); if (to >= T.length) break; }
  ok(!off && steps > 20 && changed > 0, `the same in ${steps} portions of 23 lines, right after each of them, with ${changed} changes of a card above the place`, off);
  const turns = b.prepare('SELECT * FROM turn ORDER BY n').all(), want = whole(T), firsts = new Map(); want.forEach((r, i) => { if (!firsts.has(r.turn)) firsts.set(r.turn, i + 1); });
  ok(J(turns.map((t) => [t.n, t.first])) === J([...firsts]) && J(turns) === J(a.prepare('SELECT * FROM turn ORDER BY n').all()) && turns.some((t) => /^question \d+$/.test(t.words)), 'its turns: where each begins, when, and its first words; the same by either road', turns.slice(0, 3));
  // the lines as the wrapper writes them, and as VibeSpace keeps them once the window is gone: the pieces of one text joined
  const joined = (() => { const j = OWN_LINES.joiner(), out = []; for (const r of T) out.push(...j.take(r).map((x) => x.rec)); return [...out, ...j.rest().map((x) => x.rec)]; })(), k = made(), half = joined.findIndex((r) => r.n === M.stopsOf(a)[2].places.n); M.lay(k, joined, HOW); const same = J(rows(k).map(face)) === J(rows(a).map(face));
  const mixed = made(); M.lay(mixed, T.slice(0, T.findIndex((r) => r.n === joined[half].n) + 1), HOW); M.lay(mixed, behind(joined, M.stopsOf(mixed)[0].places.n), { ...HOW, from: M.stopsOf(mixed)[0] });
  const names = (C) => { const x = new C('r'), y = new C('r'); x.convertHistory(T); y.convertHistory(joined); return x.messages.every((m, i) => m.id === y.messages[i].id); };
  ok(joined.length < T.length - 20 && same && J(rows(mixed).map(face)) === J(rows(a).map(face)) && rows(a).every((r) => /^abcdefgh\.\d+(\.\d+)?$/.test(r.name)), 'read from the lines that are kept of it, or from a stop on: the same rows, each named by the line that opened it', { joined: joined.length, of: T.length, same });
  ok(names(AcpMessageManager) && !names(LiveReader), 'RED (named by what the line says): the first piece of an answer is another name than the whole of it', null); k.close(); mixed.close();
  const mm = new AcpMessageManager('r'); mm.convertHistory(T); const facts = Object.fromEntries(b.prepare('SELECT k, v FROM facts').all().map((r) => [r.k, JSON.parse(r.v)])); ok(J(facts.status) === J(mm.status()) && J(facts.todos) === J(mm.taskState().todos) && facts.till === Date.parse(T[T.length - 1].ts), 'and what is said over the chat, and when its last line was said', facts);
  const BLIND = copy('if (ord <= base && FORM.revOf(c, { all }) === was.get(c)) continue;', 'if (ord <= base) continue;', 'above is above'), c = made(BLIND); let red = null; for (let to = 23; !red && to < T.length + 23; to += 23) { goOn(c, T.slice(0, to), { C: BLIND }); red = parted(c, T.slice(0, to)); }
  ok(!!red, 'RED (nothing above the place is changed): a question that was answered stands open', red); a.close(); b.close(); c.close();
}

console.log('② IT BREAKS OFF');
{
  const T = talk(5, 40), half = 90, a = made(); goOn(a, T.slice(0, half)); const before = J(rows(a).map(face)), stops = J(M.stopsOf(a)); let k = 0, seen = 0, bad = null;
  /** the k-th write of a making is its last */
  const failing = (db, at) => new Proxy(db, { get: (t, p) => { const v = Reflect.get(t, p, t); if (p === 'prepare') return (sql) => { const s = t.prepare(sql); return /^(INSERT|UPDATE|DELETE)/.test(sql) ? { run: (...x) => { if (++seen === at) throw Object.assign(new Error('the disk is full'), { code: 'SQLITE_FULL' }); return s.run(...x); }, get: (...x) => s.get(...x), all: (...x) => s.all(...x) } : s; }; return typeof v === 'function' ? v.bind(t) : v; } });
  for (k = 1; k < 400 && !bad; k++) { seen = 0; let threw = null; try { goOn(failing(a, k), T.slice(0, half + 40)); } catch (e) { threw = e.code; } if (threw === null) break; if (threw !== 'SQLITE_FULL' || J(rows(a).map(face)) !== before || J(M.stopsOf(a)) !== stops) bad = { k, threw }; }
  ok(!bad && k > 20 && !parted(a, T.slice(0, half + 40)), `at each of its ${k - 1} writes: the file is what it was, and the next making goes on`, { bad, k, parted: parted(a, T.slice(0, half + 40)) });
  // the process is gone in the middle: what a second opening of the file finds
  const b = made(); goOn(b, T.slice(0, half)); b.exec('BEGIN IMMEDIATE'); b.exec('DELETE FROM card WHERE ord > 3'); fs.copyFileSync(b.file, `${b.file}.x`); fs.copyFileSync(`${b.file}-wal`, `${b.file}.x-wal`); const x = open(`${b.file}.x`);
  ok(J(rows(x).map(face)) === before && (goOn(x, T), !parted(x, T)), 'a process that is gone in the middle of a making: the file opens as it stood', null); b.exec('ROLLBACK'); a.close(); b.close(); x.close();
}

console.log('③ GONE BACK INTO, AND ADDED TO');
{
  const T = talk(9, 60), a = made(); goOn(a, T); const st = M.stopsOf(a), old = st[3], i = T.findIndex((r) => r.n === old.places.n), anew = [...T.slice(0, i + 1), ...talk(77, 8, 'later').slice(1).map((r, k) => ({ ...r, n: `zzzzzzzz.${k + 1}` }))];
  const again = new AcpMessageManager('r'); again.convertHistory(T.slice(0, i + 1)); M.lay(a, anew.slice(i + 1), { ...HOW, from: old, whole: (name) => again.messageIndex.get(`r:${name}`) }); ok(!parted(a, anew) && M.stopsOf(a).every((s) => s.ord <= rows(a).length) && M.stopsOf(a).length === M.STOPS, 'its last turns were written anew: from the stop before them, and nothing of the others stands, nor what they had said of a card above it', parted(a, anew)); a.close();
  const OWN = copy('was = new Map([...at].map(([c, ord]) => [c, (stands.get(ord) || {}).rev]));', 'was = new Map([...at].map(([c]) => [c, FORM.revOf(c)]));', 'as the state has it'), o = made(OWN); goOn(o, T, { C: OWN }); OWN.lay(o, anew.slice(i + 1), { ...HOW, from: OWN.stopsOf(o)[3], whole: (name) => again.messageIndex.get(`r:${name}`) }); ok(!!parted(o, anew), 'RED (compared with the state it was laid back from): a tool that still runs has the result of a line that is gone', parted(o, anew)); o.close();
  const ts = '2027-01-02T00:00:00.000Z', up = (n, u) => ({ ts, type: 'acp', kind: 'update', update: u, n: `yyyyyyyy.${n}` }), LONG = 'x'.repeat(9000), call = up(1, { sessionUpdate: 'tool_call', toolCallId: 'far', kind: 'edit', title: 'far', status: 'completed', rawInput: { file_path: '/w/a', old_string: LONG, new_string: 'n' } }), end = { ts, type: 'acp', kind: 'prompt_end', promptId: 'e', stopReason: 'end_turn', n: 'yyyyyyyy.2' };
  const L = [call, end, ...talk(13, 90)], late = [...L, up(3, { sessionUpdate: 'tool_call_update', toolCallId: 'far', status: 'failed', rawOutput: 'it was not there' }), { ...end, n: 'yyyyyyyy.4' }], reads = [];
  const add = (C, how) => { const db = made(C); goOn(db, L, { C }); const r = goOn(db, late, { C, ...how }); const p = parted(db, late); db.close(); return { r, p }; };
  const g = add(M, { whole: (name) => { reads.push(name); return new AcpMessageManager('r').convertHistory([call])[0]; } }), KEPT = add(M, {});
  ok(!g.p && g.r.laid === 1 && reads.length === 1, 'a result comes two hundred cards behind its call, whose row is cut: the call is read again, and the card says both', { g, reads }); ok(!!KEPT.p, 'RED (the row as it is kept): it is another card than a whole reading gives', KEPT.p);
}

console.log('④ WHAT THE AGENT MADE');
{
  // files written and written again, turns apart: each has its card behind the line that made it first, and that card says the last of it
  const N = require(path.join(REPO, 'src/normalizers.js')), artifactsOf = require(path.join(REPO, 'src/harnesses')).get('opencode').artifactsOf, T = []; let k = 0;
  for (const r of talk(23, 110)) { T.push(r); if (r.kind === 'prompt_end' && T.length % 3 === 0) { k++; T.push({ ts: r.ts, type: 'acp', kind: 'update', update: { sessionUpdate: 'tool_call', toolCallId: `w-${k}`, kind: 'edit', title: 'write', status: 'completed', content: [{ type: 'diff', path: `/w/page-${k % 9}.html`, oldText: k > 9 ? 'was' : null, newText: `text ${k}` }] } }, { ts: r.ts, type: 'acp', kind: 'prompt_end', promptId: `w-${k}`, stopReason: 'end_turn' }); } }
  T.forEach((r, i) => { T[i] = { ...r, n: `abcdefgh.${i + 1}` }; }); const makes = { artifactsOf, cwd: '/w' }, want = async (recs) => { const mm = new AcpMessageManager('r'); await N.convertWithCards(mm, recs, [], { artifacts: { artifactsOf, cwd: '/w', host: '' } }); return mm.messages.map((c) => F.rowOf(c, { sessionId: 'r' })); };
  const same = async (db, recs) => { const a = rows(db), b = await want(recs), i = b.findIndex((r, j) => !a[j] || face(r) !== face(a[j])); return i >= 0 || a.length !== b.length ? { at: i, of: [a.length, b.length], got: a[i] && face(a[i]), want: b[i] && face(b[i]) } : null; };
  const a = made(); M.lay(a, T, { ...HOW, makes }); const cards = rows(a).filter((r) => r.kind === 'artifact'), off = await same(a, T); const run = async (C) => { const b = made(C); let bad = null, to = 0; for (to = 31; !bad && to < T.length + 31; to += 31) { try { goOn(b, T.slice(0, to), { C, makes }); bad = await same(b, T.slice(0, to)); } catch (e) { bad = { threw: e.message }; } } b.close(); return bad; };
  const parts = await run(M), TWICE = await run(copy('if (mm.messageIndex.has(id)) return; const r = named.get(', 'if (true) return; const r = named.get(', 'the cards in hand alone')), FORGETS = await run(copy('...(made ? { made: made.rows() } : {})', '', 'no rows in the stop'));
  ok(!off && cards.length === 9 && !parts, `${cards.length} cards of what it made, as a chat that is read whole draws them, at once and in portions`, { off, parts, n: cards.length }); ok(!!TWICE && !!FORGETS, 'RED, each alone: the card that stands far above is drawn a second time; what was made before the place is made anew', { TWICE, FORGETS }); a.close();
}
report();
