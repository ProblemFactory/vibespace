#!/usr/bin/env node
// test-record-reader.mjs — FAST (in-process, node:sqlite over a scratch file): WHAT A WINDOW ASKS OF A CONVERSATION's RECORD (src/record-reader.js; row B-333c).
//   the newest screen, a page anywhere, the map of the turns, a search: card by card what the list of a whole reading gives, by the same names and places; and none of it costs more in a long conversation than what it brings
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { talk } from './lib/acp-talk.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, REL = 'src/record-reader.js';
const R = require(path.join(REPO, REL)), M = require(path.join(REPO, 'src/record-maker.js')), F = require(path.join(REPO, 'src/record-form.js')), { AcpRecordReader } = require(path.join(REPO, 'src/acp-message-manager.js')), { DatabaseSync } = require('node:sqlite'), MC = mutantCopies('record-reader', REPO), copy = (from, to, tag) => MC.load(REL, anchored(fs.readFileSync(path.join(REPO, REL), 'utf8'), from, to, tag), tag), DIR = scratchDir('record-reader');
let nth = 0; const made = (recs) => { const db = new DatabaseSync(path.join(DIR, `${++nth}.db`)); M.begin(db, {}); M.lay(db, recs, { newReader: (sid) => new AcpRecordReader(sid), endsTurn: (r) => r.kind === 'prompt_end', placeOf: (r) => ({ n: r.n }), src: 1, all: true }); return db; };
/** a card with its keys in one order, and without what is not said */
const plain = (c) => F.plain(Object.fromEntries(Object.entries(c).filter(([k, v]) => v != null && k !== 'rev' && !k.startsWith('_')))), sameAs = (a, b) => a.length === b.length && a.every((c, i) => plain(c) === plain(b[i]));
const T = talk(3, 260), S = { sessionId: 'view-1' }, mm = new AcpRecordReader('view-1'); mm.convertHistory(T); const db = made(T), n = mm.total;

const got = R.newest(db, S), want = mm.tailWindow(); ok(n > 600 && got.total === n && got.messages.length >= 50 && sameAs(got.messages, want) && J(got.facts.status) === J(mm.status()), `the newest screen of ${n} cards: the ${got.messages.length} that every opening shows, and what is said over the chat`, { got: got.messages.length, want: want.length });
const floor = R.newest(db, { ...S, opts: { minText: 0 } }), wantF = mm.tailWindow({ minText: 0 }); ok(floor.messages.length === 50 && sameAs(floor.messages, wantF), 'a window that nobody looks at is given the shorter one', floor.messages.length);
const at = [[0, 50], [17, 50], [n - 60, 50], [n - 10, 50], [n + 5, 50], [499, 3], [0, 100000]], off = at.filter(([a, b]) => !sameAs(R.page(db, { ...S, offset: a, limit: b }).messages, mm.slice(a, b))); ok(!off.length && R.page(db, { ...S, offset: '30', limit: '7' }).messages.length === 7 && !R.page(db, { ...S, offset: -3, limit: 'x' }).messages.length, 'a page from any place is the list\'s own, at both its ends too', off);
const tm = R.turns(db, S), wt = mm.turnMap(); ok(J(tm.turns) === J(wt) && tm.turns.length > 200 && tm.total === n, `the map: ${wt.length} turns, each at its place with its first words`, { i: tm.turns.findIndex((t, i) => J(t) !== J(wt[i])), n: tm.turns.length });
const words = ['question 7', 'GO ON', 'piece', 'xxxxxxxx', 'no such words', ''], offS = words.filter((q) => J(R.search(db, { ...S, q }).matches) !== J(mm.search(q))); ok(!offS.length && R.search(db, { ...S, q: 'piece' }).matches.length > 100, 'a search finds the same cards at the same places, whatever its letters; none for no words', offS.map((q) => [q, R.search(db, { ...S, q }).matches.length, mm.search(q).length]));
const PART = copy('posOf: (i) => from + i,', 'posOf: (i) => i,', 'places in a part'); ok(J(PART.search(db, { ...S, q: 'piece' }).matches) !== J(mm.search('piece')), 'RED (a place in a part): the jump lands elsewhere', null);

// THE HUB'S OWN CARDS among them: as a history that is read whole lays them, each by its time; the list, its pages, its map and its search count them
{
  const N = require(path.join(REPO, 'src/normalizers.js')), when = (i) => Date.parse(T[i].ts), CARDS = [{ type: 'browser_session', session: 'bs-00000001', phase: 'start', at: when(40) + 1 }, { type: 'browser_session', session: 'bs-00000001', phase: 'end', at: when(400) + 1 }, { type: 'browser_session', session: 'bs-00000002', phase: 'start', at: when(401) }, { type: 'browser_session', session: 'bs-00000003', phase: 'start', at: when(T.length - 1) + 5000 }, { type: 'browser_session', session: 'bs-00000000', phase: 'start', at: when(0) - 5000 }];
  const whole = new AcpRecordReader('view-1'); await N.convertWithCards(whole, T, CARDS.map((c) => ({ ...c })), {}); const some = whole.total - n;
  const d2 = made(T), due = CARDS.slice().sort((x, y) => N.cardPlaceAt(x) - N.cardPlaceAt(y)), at2 = R.places(d2, { at: due.map((c) => N.cardPlaceAt(c)) }), laid = due.map((c, i) => { const card = N.placeAnyCard(new AcpRecordReader('view-1'), { ...c }); return card && { before: at2.before[i], card: { ...card, turnIndex: at2.turns[i] } }; }).filter(Boolean), W = { ...S, laid };
  const all = R.page(d2, { ...W, offset: 0, limit: 100000 }).messages, spots = [[0, 1], [0, 50], [30, 50], [whole.total - 3, 50], [299, 7]], bad = spots.filter(([a1, b1]) => !sameAs(R.page(d2, { ...W, offset: a1, limit: b1 }).messages, whole.slice(a1, b1)));
  ok(some === laid.length && some >= 4 && sameAs(all, whole.messages) && !bad.length && sameAs(R.newest(d2, W).messages, whole.tailWindow()) && R.newest(d2, W).total === whole.total, `${some} cards of the hub's own stand among the ${n}, each at the place that a whole reading gives it, on every page`, { some, laid: laid.length, i: all.findIndex((c, i) => plain(c) !== plain(whole.messages[i] || {})), bad });
  ok(J(R.turns(d2, W).turns) === J(whole.turnMap()) && J(R.search(d2, { ...W, q: 'piece' }).matches) === J(whole.search('piece')), 'the map and the search count them too', { i: R.turns(d2, W).turns.findIndex((t, i) => J(t) !== J(whole.turnMap()[i])) }); d2.close();
}

// what an answer reads: rows, not the conversation
const reads = (fn) => { let rows = 0; const spy = new Proxy(db, { get: (t, p) => (p === 'prepare' ? (sql) => { const s = t.prepare(sql); return { get: (...x) => { rows++; return s.get(...x); }, all: (...x) => { const r = s.all(...x); rows += r.length; return r; }, iterate: (...x) => s.iterate(...x) }; } : typeof t[p] === 'function' ? t[p].bind(t) : t[p]) }); fn(spy); return rows; };
const a = reads((d) => R.newest(d, S)), b = reads((d) => R.page(d, { ...S, offset: 100, limit: 50 })); ok(a <= 410 && b <= 60, 'the newest screen reads four hundred rows at the most, a page its own', { a, b }); db.close();
report();
