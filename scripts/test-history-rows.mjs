#!/usr/bin/env node
// E8 cut (ii), the pure half of unit 13 (主开发 r15606; row B-54e3; lane lg-vault-file) — THE ROWS OF THE CARDS THAT LEFT
// (src/history-rows.js): one row a card in typed columns, its place = the card's position; one walk over rows, owed cards and list; the cut
// a rewind makes over them; the mark an older page gets back. In-process: made-up histories against the tree's own cut (src/rewind-cut.js)
// over the untrimmed list, a made-up transcript through the real normalizer and the real older-page reader. No server, no browser, no
// vendor call, no child of its own but `git ls-files`.
//   §1 THE TWIN: the same cut asked of the whole list and of rows + owed cards + list, at several floors, over some thousand made-up
//      cuts: the same cards taken back, the same numbers, the same marks, the same first record; a card owed is asked itself, never its older
//      row; and what of the cut lies above the list, by place and by line, for the pages that show such cards. RED: copies of the module, each less by one fact
//   §2 WHAT A REWIND READS OF A CARD is what a row holds: read off the tree's own readers by a spy, never a list kept here; the plan
//      (src/rewind-door.js) over rows says what it says over the cards, but for the words; and the plan of a list whose head left, with the rows beside
//      it, counts what the whole list's counts and names the same newest message
//   §3 THE MARK STAYS WITH THE ROW: an older page that ends before the rewind's own record draws the message unmarked; the row gives the
//      mark back, whichever came first, the rewind or the leaving; a message the hub drew itself, which the file has under another id and
//      another uuid, gets it by where it stands; some thousand made-up pages against what the file itself says: never a wrong mark, never a
//      missing one unsaid; and it says which row is a card's, never that of a card on another line. RED: rows that lose the mark, a page read by names alone, copies less by one rule
//   §4 a card owed stands in its row's place and answers for it, may go from it, and is written anew into it; the file's line at a position
//   §5 what cannot be held is refused, a role the table does not know among it; staged rows are nobody's until they are shown; every id comes back as it was, never by a hash alone
//   §6 75 000 ROWS: the longest turn of the loop, stated and held; the bytes a row costs. CONTROL: a step that stands still is over it
//   §7 three files of the product load it: the step that lets cards go, the walk that writes the rows of what stands above a list, and the hub's half that lays them
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { trackedFiles } from './tracked-files.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const J = (x) => JSON.stringify(x);
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const mod = (rel) => require(path.join(REPO, rel));
const H = mod('src/history-rows.js');
const RC = mod('src/rewind-cut.js'), RD = mod('src/rewind-door.js'), RO = mod('src/rewind-ops.js');
const uuidOf = (n) => `ca4d0000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`;

// ═══ §1 THE TWIN ═══
console.log('— §1 a cut over rows, owed cards and list is the cut over the whole list');
/** a generator with a seed: the same histories every run */
function random(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const COMPACTED = 'This session is being continued from a previous conversation that ran out of context.';   // how a compaction's summary begins (src/assistant-note.js)
/** a made-up history of `n` cards: several cards of one record, batches, notices, messages of somebody else, compactions' summaries, marks already there; its last
 *  `above` cards and the rest of their record said above the list's begin, each record at a time of its own */
function history(rnd, n, above = 0) {
  const pick = (l) => l[Math.floor(rnd() * l.length)], list = [];
  let rec = 0, uuid = null;
  for (let i = 0; i < n; i++) {
    if (!uuid || rnd() < 0.7) uuid = rnd() < 0.08 ? `odd ${rec++}` : uuidOf(rec++);
    const role = pick(['user', 'user', 'assistant', 'assistant', 'tool', 'system']), bare = rnd() < 0.08;
    const c = { id: bare ? `x${i}` : `S:${role[0]}:${i}`, role, uuid: role === 'tool' || rnd() < 0.05 ? null : uuid, srcLine: rnd() < 0.6 ? i * 2 : null, content: [{ type: 'text', text: 'word ' + i }] };
    if (role === 'system' && rnd() < 0.6) c.noticeKind = pick(['rewound', 'jump']);
    if (role === 'user') Object.assign(c, pick([{}, {}, {}, { startsTurn: true }, { startsTurn: false }, { originKind: 'peer-message' }, { originKind: 'peer-message', uuid: null }, { synthetic: true }, { midTurn: true }, { queueState: 'removed' }, { queueState: 'stopped' }, { queueState: 'unconfirmed' }, { summary: true }, { synthetic: true, content: [{ type: 'text', text: COMPACTED }] }, { summary: true, typed: true }]));
    if (rnd() < 0.07) c.rewound = pick(['rollback', 'superseded']);
    list.push(c);
  }
  for (let i = 0; i + 1 < n; i++) if (list[i].role === 'user' && list[i + 1].uuid && rnd() < 0.3) list[i].batchOf = list[i + 1].uuid;
  let k = n - above;
  while (above && k > 0 && list[k].uuid && list[k].uuid === list[k - 1].uuid) k--;
  for (let i = k, ts = 0; i < n; i++) { if (i === k || !list[i].uuid || list[i].uuid !== list[i - 1].uuid) ts = 1 + Math.floor(rnd() * 1000); Object.assign(list[i], { saidAbove: true, ts }); }
  return list;
}
const bareOf = (list, ...fields) => list.map((m) => ({ ...m, ...Object.fromEntries(fields.map((f) => [f, undefined])) }));   // the same cards, less a fact
const copyOf = (list) => list.map((m) => ({ ...m }));
/** the same history with its first `floor` cards gone: rows, the cards owed among them, the list. An owed card's row is OLDER than the card:
 *  what it says now came to it after it left */
const OLDER = { uuid: null, batchOf: null, rewound: null, midTurn: false, queueState: null };
function trimmed(M, list, floor, owes = () => false) {
  const cards = copyOf(list), rows = new M.HistoryRows({ lead: 'S:' }), owed = new Map();
  for (let i = 0; i < floor; i++) { const o = owes(i); if (!rows.stage(o ? { ...cards[i], ...OLDER } : cards[i], cards[i].srcLine, { owed: o })) throw new Error('not held: ' + J(cards[i])); if (o) owed.set(cards[i].id, cards[i]); }
  rows.commit();
  return { rows, owed, cards, held: new M.Held(rows, cards.slice(floor), owed) };
}
const marksOf = (held) => { const out = []; held.walk((m) => { out.push(m.rewound || null); }); return out; };
const firstOf = (at, m) => ({ at, uuid: m.batchOf || m.uuid || null, line: Number.isFinite(m.srcLine) ? m.srcLine : null });
/** what one cut says and does over the whole list and over the trimmed one: → what differs, by name */
function twin(M, list, cut, floor, owes) {
  const T = copyOf(list), c = RC.cutOf(T, cut), at = new Map(T.map((m, i) => [m.id, i])), byId = new Map(T.map((m) => [m.id, m]));
  const gone = c.ids.map((id) => at.get(id)).filter((i) => i < floor), row = gone.length ? Math.min(...gone) : -1, end = Math.max(...gone, -1) + 1, lineAt = (i) => { const m = T.slice(i).find((x) => Number.isFinite(x.srcLine)); return m ? m.srcLine : null; };
  const above = row < 0 ? null : { at: row, line: lineAt(row), to: end, toLine: lineAt(end) };   // what a page is told of the cards that left: where it shows them still, they are struck by this, and by no more than went
  const want = { placed: c.placed, already: c.already, row, above, taken: c.ids.length, prompts: c.ids.filter((id) => RC.isPersonPrompt(byId.get(id))).length, turns: c.ids.filter((id) => RC.startsATurn(byId.get(id))).length, first: c.ids.length ? firstOf(at.get(c.ids[0]), byId.get(c.ids[0])) : null };
  const before = J(T.map((m) => m.rewound || null));
  RO.applyRewound(T, c.ids, 'rollback');
  const t = trimmed(M, list, floor, owes), asked = M.cutOver(t.held, cut), untouched = J(marksOf(t.held)) === before;
  const did = M.cutOver(t.held, cut, { strike: 'rollback' }), of = (o) => ({ placed: o.placed, already: o.already, row: o.row, above: t.held.above(o), taken: o.taken, prompts: o.prompts, turns: o.turns, first: o.first });
  const out = [];
  if (J(of(asked)) !== J(want)) out.push(`asked ${J(of(asked))}, the whole list says ${J(want)}`);
  if (!untouched) out.push('a cut only asked left a mark');
  if (J(did) !== J(asked)) out.push(`struck ${J(did)}, asked ${J(asked)}`);
  if (J(marksOf(t.held)) !== J(T.map((m) => m.rewound || null))) out.push('the marks differ');
  if (J(did.ids) !== J(c.ids.filter((id) => at.get(id) >= floor || t.owed.has(id)))) out.push('the cards named differ');
  if ([...t.owed.values()].some((m) => (m.rewound || null) !== (T[at.get(m.id)].rewound || null))) out.push('an owed card wears another mark');
  return out;
}
/** every history, at three floors, every anchor both roads, with and without a bound → { asked, wrong } */
function twins(M, seeds) {
  let asked = 0; const wrong = [], seen = { already: 0, batch: 0, unplaced: 0, taken: 0, made: 0, above: 0, kept: 0, summary: 0 };
  for (let s = 1; s <= seeds; s++) {
    const rnd = random(s), n = 14, list = history(rnd, n, s % 3 ? 0 : 1 + (s % 5)), top = list.findIndex((m) => m.saidAbove), most = top < 0 ? n : top, uuids = [...new Set(list.map((m) => m.uuid).filter(Boolean))];
    const cuts = [{ leafUuid: null }, { targetUuid: uuidOf(0xffff) }, { leafUuid: 'nobody' }, {}, { targetUuid: '' }, ...uuids.map((u) => ({ targetUuid: u })), ...uuids.map((u) => ({ leafUuid: u })),
      ...uuids.map((u, i) => ({ leafUuid: u, madeUuid: uuids[(i * 5 + s) % uuids.length] })), { leafUuid: 'nobody', madeUuid: uuids[s % uuids.length] }, { leafUuid: uuids[0], madeUuid: 'nobody' }];   // the row of a cut its answer made already
    for (const floor of [0, Math.min(most, 1 + Math.floor(rnd() * (n - 1))), most]) for (const cut0 of cuts) {
      const cut = rnd() < 0.3 ? { ...cut0, untilId: list[Math.floor(rnd() * n)].id } : cut0, salt = Math.floor(rnd() * 5);
      const w = twin(M, list, cut, floor, (i) => (i + salt) % 5 === 0), c = RC.cutOf(list, cut);
      asked++; seen.already += c.already ? 1 : 0; seen.unplaced += c.placed ? 0 : 1; seen.taken += c.ids.length;
      if (cut.madeUuid && J(RC.cutOf(list, { ...cut, madeUuid: null })) !== J(c)) seen.made++;
      if (cut.targetUuid && c.ids.length && list[list.findIndex((m) => m.id === c.ids[0])].batchOf === cut.targetUuid) seen.batch++;
      if (top >= 0 && J(RC.cutOf(bareOf(list, 'saidAbove'), cut).ids) !== J(c.ids)) seen.above++;
      if (J(RC.cutOf(bareOf(list, 'summary', 'synthetic'), cut).ids) !== J(c.ids)) seen.kept++;
      if (cut.targetUuid && list.some((m) => m.uuid === cut.targetUuid && RC.isSummary(m) && c.ids.includes(m.id))) seen.summary++;
      if (w.length) wrong.push({ s, floor, cut, w });
    }
  }
  return { asked, wrong, seen };
}
{
  const r = twins(H, 60);
  ok(r.wrong.length === 0, `${r.asked} cuts over 60 made-up histories, at the start, inside and at the end of what left: the same cards taken back, the same first record, numbers and marks as over the whole list`, r.wrong.slice(0, 2));
  ok(r.asked > 2000 && r.seen.already > 50 && r.seen.batch > 20 && r.seen.unplaced > 100 && r.seen.taken > 5000 && r.seen.made > 100 && r.seen.above > 100 && r.seen.kept > 100 && r.seen.summary > 20, 'the histories hold every road: a cut made twice, a batch, an anchor nobody holds, a row that would go above what its answer took back, messages said above the list\'s begin, a compaction\'s summary that stands and one gone back to', r.seen);
  const M = mutantCopies('history-rows', REPO), text = src('src/history-rows.js');
  const REDS = [
    ['a row that loses its mark', 'this.marks[i] = card.rewound ? markOf(card.rewound) : 0;', 'this.marks[i] = 0;'],
    ['a row that forgets that no turn began with it', '    if (card.startsTurn === false) f |= NO_OPENER;\n', ''],
    ['a row that forgets its batch', "    if (card.batchOf) { f |= BATCH; (side || (side = {})).batchOf = card.batchOf; }\n", ''],
    ['a cut that takes what the hub drew behind the last message kept', '    while (from > 0 && ofNoRecord(at(from))) from++;\n', ''],
    ['a cut that goes above the message its answer took back already', '  if (isText(madeUuid)) from = Math.max(from, find({ uuid: madeUuid }));\n', ''],
    ['a cut that takes a compaction\'s summary', ' || (isSummary(m) && !(isText(targetUuid) && m.uuid === targetUuid))) return;', ') return;'],
    ['a cut that leaves the very summary it goes back to', ' || (isSummary(m) && !(isText(targetUuid) && m.uuid === targetUuid))) return;', ' || isSummary(m)) return;'],
    ['a row that forgets that it is a summary', '    if (isSummary(card)) f |= SUMMARY;\n', ''],
    ['a cut in the list\'s order, whenever a message was said', '  if (!above.length) return null;\n', '  return null;\n'],
    ['a cut that calls the list\'s first one its first row', 'if (i < held.rows.n) { if (out.row < 0) out.row = i; out.rowEnd = i + 1; }', '{ if (out.row < 0) out.row = i; out.rowEnd = i + 1; }'],
    ['a cut told to go on to the floor, whatever its own end was', 'to: this.rows.place(c.rowEnd), toLine: this.lineFrom(c.rowEnd) }', 'to: this.rows.place(this.rows.n), toLine: this.lineFrom(this.rows.n) }'],   // stale-pins: kept — the red copy's own text
    ['a first row that says no line where the card itself had none', '? { at: this.rows.place(c.row), line: this.lineFrom(c.row),', '? { at: this.rows.place(c.row), line: this.at(c.row).srcLine,'],
    ['an owed card left unmarked beside its row', '    if (m) m.rewound = kindOf(markOf(kind));\n', '    if (m && i >= this.rows.n) m.rewound = kindOf(markOf(kind));\n'],
    ['a search that asks the older row and not the card owed', 'const i = last ? n - 1 - k : k, own = card && flags[i] & OWED ? card(i) : null;', 'const i = last ? n - 1 - k : k, own = null;'],
  ];
  for (const [what, from, to] of REDS) {
    const bad = twins(M.load('src/history-rows.js', anchored(text, from, to, what), what.replace(/\W+/g, '-')), 12);
    ok(bad.wrong.length > 0, `CONTROL: ${what} is red against the whole list (${bad.wrong.length} of ${bad.asked} cuts)`, bad.seen);
  }
}

{ // EVERY FACT OF A ROW HAS A BIT OF ITS OWN, AND THE COLUMN HAS ROOM FOR IT (主开发 r18609): two units of one night each took «the last free one», and a merge keeps both words of such a line
  const bitsOf = (text) => {
    const line = (text.match(/^const LED = 1, [^;]+;/m) || [''])[0], all = [...line.matchAll(/([A-Z_]+) = (\d+)/g)].map(([, name, n]) => [name, Number(n)]), had = new Set();
    const wide = { Uint8Array: 8, Uint16Array: 16, Uint32Array: 31 }[(text.match(/\['flags', (\w+)\]/) || [])[1]] || 0;   // (the sign of a bit operation is no fact's)
    return { n: all.length, bad: all.filter(([, n]) => { const twice = had.has(n); had.add(n); return twice || !Number.isInteger(Math.log2(n)) || n >= 2 ** wide; }).map(([name]) => name) };
  };
  const text = src('src/history-rows.js'), real = bitsOf(text), as = (n) => bitsOf(text.replace(/CLEAR_LINE = \d+/, `CLEAR_LINE = ${n}`)).bad, planted = [as(32768), as(3), bitsOf(text.replace("['flags', Uint32Array]", "['flags', Uint16Array]")).bad];   // stale-pins: kept — the red copy's own text
  ok(real.n >= 18 && real.bad.length === 0 && J(planted.slice(0, 2)) === '[["CLEAR_LINE"],["CLEAR_LINE"]]' && planted[2].length > 0, `the ${real.n} facts of a row are ${real.n} different bits, and the column holds each; CONTROL: one given twice, one of two bits, a column too narrow are named`, { real, planted });
}

{ // THE LINE OF A CHAT THAT WAS CLEARED (row B-8656; 主开发 r18604) says which conversation stood before this one. It is none of this one's: no rewind takes it back, also not one that takes all from the first card on (back to
  // the very first message, or to one above all that this view holds)
  const M = mutantCopies('clear-line', REPO), text = src('src/history-rows.js'), said = (id, say, k) => ({ id, role: 'system', noticeKind: 'harness-informational', ts: k, content: [{ type: 'harness_informational', text: 'word', ...(say ? { say } : {}) }] });
  const card = (k, role) => ({ id: `S:${role[0]}:${k}`, role, uuid: uuidOf(0xa00 + k), srcLine: k, ts: 10 + k, content: [{ type: 'text', text: 'word' }] });
  const list = [said('S:u:clear', 'cleared', 1), said('S:u:else', null, 2), card(0, 'user'), card(1, 'assistant'), card(2, 'user'), card(3, 'assistant')], cut = { leafUuid: null };
  const went = (C) => C.cutOf(copyOf(list), cut).ids, over = (H2) => [0, 1, 2, 4, 6].flatMap((floor) => twin(H2, list, cut, floor, () => false)), all = J(list.map((m) => m.id)), rest = J(list.slice(1).map((m) => m.id));
  const OLD = M.load('src/rewind-cut.js', anchored(src('src/rewind-cut.js'), " || isClearLine(m) || (isSummary(m) && !(targetUuid", " || (isSummary(m) && !(targetUuid", 'a cut that takes the line'), 'takes-the-line'), got = [went(RC), went(OLD)];
  ok(J(got[0]) === rest && J(got[1]) === all, 'a rewind that takes all from the first card on leaves the line of a clear standing, and no other line of the hub\'s; RED: it is struck and counted with them', got);
  // the plan asks of a question what the cut would take: the line stands behind it in the list, or among the rows
  const before = [card(4, 'user'), card(5, 'assistant'), ...list], caps = require(path.join(REPO, 'src/backend-caps.js')).capsOf('claude').checkpoints, plan = (Door, floor, H2 = H) => { const t = floor ? trimmed(H2, before, floor) : null, p = Door.rewindPlanOf(caps, floor ? before.slice(floor) : before, before[0].id, { live: true, ...(t ? { rows: t.rows } : {}) }); return p.ok ? p.count : p.reason; };
  const PLAIN = M.load('src/rewind-door.js', anchored(src('src/rewind-door.js'), "|| isClearLine(m) || (goes ?", '|| (goes ?', 'a plan that counts the line'), 'a-plan-that-counts-the-line'), DULL = M.load('src/history-rows.js', anchored(text, 'isSummary(m) || isClearLine(m)) continue;', 'isSummary(m)) continue;', 'rows that count the line'), 'rows-that-count-the-line');   // stale-pins: kept — the red copy's own text
  const plans = [plan(RD, 0), plan(RD, 2), plan(RD, 4)], counts = [plan(PLAIN, 0), plan(PLAIN, 2), plan(RD, 4, DULL)];
  ok(J(plans) === '[7,7,7]' && J(counts) === '[8,8,8]', 'and the question that is asked before counts what the cut takes, the line in the list or among the rows; RED, each alone: one more', { plans, counts });
  const bad = [['a cut over the rows that takes it', "|| isClearLine(m) || (isSummary(m) && !(isText", "|| (isSummary(m) && !(isText"], ['a row that forgets it', "    if (isClearLine(card)) f |= CLEAR_LINE;\n", '']].map(([what, from, to]) => over(M.load('src/history-rows.js', anchored(text, from, to, what), what.replace(/\W+/g, '-'))).length);
  ok(over(H).length === 0 && bad.every((n) => n > 0), 'the same where its card has left the list: its row says what it is; RED, each alone (the cut over the rows takes it; the row forgets it)', { over: over(H).slice(0, 2), bad });
}

{ // BY HAND (round 688), for the two copies could make one mistake and still agree: THE BOUND IS A PLACE, what stood when the request went out, while the cut goes in the order things were said.
  // Drawn: a question and its answer, then a question and an answer from above the list's begin, then a message sent after the press on the older question
  const card = (k, role, more) => ({ id: `S:${role[0]}:${k}`, role, uuid: uuidOf(0x900 + k), content: [{ type: 'text', text: 'word' }], ...more });
  const drawn = [card(0, 'user', { ts: 500 }), card(1, 'assistant', { ts: 600 }), card(2, 'user', { ts: 100, saidAbove: true }), card(3, 'assistant', { ts: 200, saidAbove: true }), card(4, 'user', { ts: 700 })];
  const cut = { targetUuid: drawn[2].uuid, untilId: drawn[3].id }, WANT = ['S:u:2', 'S:a:3', 'S:u:0', 'S:a:1'], list = (M) => M.cutOf(copyOf(drawn), cut).ids, rows = (M) => M.cutOver(trimmed(M, drawn, 0).held, cut).ids;
  ok(J(list(RC)) === J(WANT) && J(rows(H)) === J(WANT), 'a rewind to a message from above: what stood at the request goes, the newer talk above it too, and the message sent after it stands, in the list and in the rows', [list(RC), rows(H)]);
  const M = mutantCopies('history-rows-bound', REPO);
  const byList = M.load('src/rewind-cut.js', anchored(src('src/rewind-cut.js'), 'stand.findIndex((m) => m && m.id === untilId) : -1, stood = u >= 0 ? new Set(stand.slice(0, u + 1)) : null;', 'list.findIndex((m) => m && m.id === untilId) : -1, stood = u >= 0 ? new Set(list.slice(0, u + 1)) : null;', 'the bound in the said order'), 'bound-said');
  const byRows = M.load('src/history-rows.js', anchored(src('src/history-rows.js'), 'if (u < 0 || order[k] <= u) {', 'if (u < 0 || k <= order.indexOf(u)) {', 'the rows\' bound in the said order'), 'rows-bound-said');
  ok(J(list(byList)) === J(WANT.slice(0, 2)) && J(rows(byRows)) === J(WANT.slice(0, 2)), 'CONTROL: the bound read in the order things were said, the same mistake in both: the newer talk is left standing', [list(byList), rows(byRows)]);
}

// ═══ §2 WHAT A REWIND READS OF A CARD ═══
console.log('— §2 what a rewind reads of a card is what its row holds');
const GETTERS = Object.getOwnPropertyNames(H.Row.prototype).filter((k) => k !== 'constructor' && !k.startsWith('_'));
{
  const read = new Set(), spied = (list, into = read) => list.map((m) => new Proxy(m, { get(t, k) { if (typeof k === 'string') into.add(k); return t[k]; } }));
  const caps = mod('src/backend-caps.js').capsOf('claude').checkpoints;
  ok(!!caps && caps.granularity === 'message', 'the row of the harness whose cards may leave asks by the record\'s uuid', caps);
  let plans = 0, points = 0; const off = [];
  for (let s = 101; s <= 130; s++) {
    const list = history(random(s), 16); if (s % 3 === 0) for (const m of list.slice(0, 5)) m.beforeClear = true;   // (row B-8656: some begin with cards of the conversation before a clear)
    const T = spied(copyOf(list));
    for (const u of new Set(list.map((m) => m.uuid).filter(Boolean))) { RC.cutOf(T, { targetUuid: u, untilId: 'none' }); RC.cutOf(T, { leafUuid: u }); RO.rewoundByRecord(T, { uuid: u, messageId: 'm-1' }); }
    // the plan, over the cards and over rows + list: the same but for the words
    const t = trimmed(H, list, 10, (i) => i % 4 === 0), mixed = [];
    for (let i = 0; i < t.held.length; i++) { const m = t.held.at(i); mixed.push(t.held.cardAt(i) ? m : Object.fromEntries(GETTERS.map((k) => [k, m[k]]))); }
    for (const [i, m] of list.entries()) {
      const state = { live: true }, a = RD.rewindPlanOf(caps, T, m.id, state), b = RD.rewindPlanOf(caps, mixed, m.id, state);
      plans++; points += a.ok ? 1 : 0;
      const words = a.ok && t.held.cardAt(i) ? a.prefillText === b.prefillText && !!a.prefillText : !a.ok || b.prefillText === '';
      if (J({ ...a, prefillText: null }) !== J({ ...b, prefillText: null }) || !words) off.push({ s, i, a, b });
      RD.rewindPlanOf({ ...caps, granularity: 'turn' }, T, m.id, state);   // the other granularity: read by the spy alone
    }
    RO.rewoundByTurns(T, 2);
    RO.applyRewound(T, list.map((m) => m.id));
  }
  ok(off.length === 0 && points > 30, `the plan of a press says the same over rows as over the cards (${plans} asked, ${points} of them a point), but for the words of a card that left: a row has none`, off.slice(0, 1));
  // …and as the hub asks it: the list whose head left, with the rows beside it (`state.rows`)
  const besides = (Rows, Door, seeds) => {
    const out = { asked: 0, points: 0, above: 0, older: 0, shown: [0, 0, 0], quoted: [0, 0, 0], off: [] }, bare = (p) => J({ ...p, ids: null, prefillText: null, newestLeft: undefined });
    const words = (m) => (m.role === 'user' && !m.noticeKind && !m.originKind && !m.synthetic && m.queueState !== 'removed' && m.queueState !== 'stopped' ? (m.queueState === 'unconfirmed' ? '' : m.content[0].text || '') : null);   // whose words a confirm quotes, as the hub's own reading of a user row, in this suite's cards
    for (let s = 201; s <= 200 + seeds; s++) {
      const rnd = random(s), n = 16, list = history(rnd, n, s % 2 ? 0 : 1 + (s % 5)), top = list.findIndex((m) => m.saidAbove), most = top < 0 ? n - 1 : top;
      list.forEach((m, k) => { if ((k * 7 + s) % 6 === 0 && (m.role === 'user' || m.role === 'assistant')) m.content = [m.role === 'user' ? { type: 'image' } : { type: 'thinking', thinking: 'how many' }]; });   // a picture alone, a step without words
      for (const floor of [Math.min(most, 1 + Math.floor(rnd() * (n - 2))), most]) {
        const t = trimmed(Rows, list, floor), rest = t.cards.slice(floor);
        for (const [i, m] of list.entries()) {
          const a = RD.rewindPlanOf(caps, list, m.id, { live: true }), b = Door.rewindPlanOf(caps, rest, m.id, { live: true, rows: t.rows });
          out.asked++; out.points += a.ok ? 1 : 0; out.above += a.above ? 1 : 0; out.older += a.ok && !rest.some((x) => x.uuid === a.lastSeenUuid) ? 1 : 0;
          const ids = !a.ok || J(b.ids) === J(a.ids.filter((id) => rest.some((x) => x.id === id))), told = !a.ok || b.prefillText === (i < floor ? '' : a.prefillText);
          if (bare(a) !== bare(b) || !ids || !told) out.off.push({ s, floor, i, a, b });
          // a page that names no message, and the newest card it has shown: that one may have left, and the newest message with it
          const seen = list[(i * 5 + s) % n].id, says = { live: true, pageLastSeenUuid: null, pageShownTo: seen }, p = RD.rewindPlanOf(caps, list, m.id, says), q = Door.rewindPlanOf(caps, rest, m.id, { ...says, rows: t.rows });
          if (a.ok) out.shown[!p.ok ? 0 : rest.some((x) => x.id === seen) ? 1 : 2]++;
          if (p.ok !== q.ok || p.reason !== q.reason) out.off.push({ s, floor, i, seen, p: p.reason, q: q.reason });
          // the newest that goes, for the confirm: quoted from the list, or said to have left it, or there is none
          if (!a.ok || !b.ok) continue;
          const N = RD.newestGoingOf(list, a.ids, a.targetMsgId, words), here = Door.newestGoingOf(rest, b.ids, b.targetMsgId, words, String, b.newestLeft), left = here === undefined && b.newestLeft === true;
          out.quoted[here ? 0 : left ? 1 : 2]++;
          if (N ? (here ? here.text !== N.text : !left || rest.some((x) => x.content[0].text === N.text)) : !!here || left) out.off.push({ s, floor, i, newest: N, here, left });
        }
      }
    }
    return out;
  };
  const beside = besides(H, RD, 80);
  ok(beside.off.length === 0 && beside.points > 100 && beside.above > 10 && beside.older > 20 && Math.min(...beside.shown, ...beside.quoted) > 20, `the plan of a press on a list whose head left, asked of every card with the rows beside it, says the same as over the whole list: the counts, the newest message the agent read, what is drawn above; its ids are the list's alone (${beside.asked} asked, ${beside.points} of them a point, ${beside.older} whose newest message had left); so is the answer to a page that names the newest card it has shown and no message (refused ${beside.shown[0]}, taken ${beside.shown[1]}, taken by a card that had left ${beside.shown[2]}), and the newest that goes, which the confirm quotes from the list (${beside.quoted[0]}), or says to have left it (${beside.quoted[1]})`, { ...beside, off: beside.off.slice(0, 1) });
  const PM = mutantCopies('history-rows-plan', REPO), rowsBy = (what, from, to) => PM.load('src/history-rows.js', anchored(src('src/history-rows.js'), from, to, what), what.replace(/\W+/g, '-')), doorBy = (what, from, to) => PM.load('src/rewind-door.js', anchored(src('src/rewind-door.js'), from, to, what), what.replace(/\W+/g, '-'));
  const PLANS = [
    ['rows that count a message taken back once more', (w) => [rowsBy(w, "if (this.marks[m._i] || m.noticeKind === 'rewound' || isSummary(m) || isClearLine(m)) continue;", "if (m.noticeKind === 'rewound' || isSummary(m) || isClearLine(m)) continue;"), RD]],
    ['rows that count a compaction\'s summary', (w) => [rowsBy(w, "|| m.noticeKind === 'rewound' || isSummary(m) || isClearLine(m)) continue;", "|| m.noticeKind === 'rewound' || isClearLine(m)) continue;"), RD]],
    ['a newest message that never reached the agent', (w) => [rowsBy(w, "=== 'user' && wasRead(m) && !isSummary(m)) return m._i;", "=== 'user' && m.uuid && !isSummary(m)) return m._i;"), RD]],
    ['a card a page has shown looked for in the list alone', (w) => [H, doorBy(w, 'return i >= 0 ? above + i : rows ? rows.findId(id) : -1; };', 'return i >= 0 ? above + i : -1; };')]],
    ['the newest message\'s place looked for in the list alone', (w) => [H, doorBy(w, 'return i >= 0 ? above + i : rows ? rows.newestReadAt() : -1; }', 'return i >= 0 ? above + i : -1; }')]],
    ['a newest that left never said', (w) => [H, doorBy(w, '...(left && left.last && left.last.id', '...(false && left.last.id')]],
    ['one from above the list\'s begin quoted for it', (w) => [H, doorBy(w, 'if (newestLeft !== undefined && m && m.saidAbove === true) break;', '')]],
    ['one without words said to have some', (w) => [H, doorBy(w, '{ newestLeft: left.last._said }', '{ newestLeft: true }')]],
    ['a step of the agent without words taken for the newest', (w) => [rowsBy(w, "role === 'assistant' && m._said) last = m._i;", "role === 'assistant') last = m._i;"), RD]],
    ['the pressed message itself told as the newest that left', (w) => [H, doorBy(w, 'left.last && left.last.id !== target.id ?', 'left.last ?')]],
    ['a plan that names no message where the list holds none', (w) => [H, doorBy(w, ' || rows.newestRead()))', '))')]],
    ['a plan that takes what was said above the list\'s begin along with a row', (w) => [H, doorBy(w, 'let i = goes ? 0 : at < 0 ? early : at;', 'let i = goes || at < 0 ? 0 : at;')]],
    ['a plan that forgets the rows behind a message said above the list\'s begin', (w) => [H, doorBy(w, ' : at < early ? rows.goesFrom(0) : null;', ' : null;')]],
  ];
  for (const [what, copies] of PLANS) { const bad = besides(...copies(what), 40); ok(bad.off.length > 0, `CONTROL: ${what} is red against the whole list (${bad.off.length} of ${bad.asked} plans)`, { ...bad, off: null }); }
  { // BY HAND: a message of which nobody knows whether it arrived (row B-4f35), the newest of what left: a press names the one before it as the last one read, and quotes no words of it
    const LIST = [{ id: 'S:u:0', role: 'user', uuid: uuidOf(1), srcLine: 0, content: [{ type: 'text', text: 'word 0' }] }, { id: 'S:u:1', role: 'user', uuid: uuidOf(2), srcLine: 2, queueState: 'unconfirmed', content: [{ type: 'text', text: 'word 1' }] }];
    const of = (M) => { const { rows } = trimmed(M, LIST, 2); return J([rows.newestRead(), rows.goesFrom(0).last.id, rows.goesFrom(0).last._said]); };
    const say = [of(H), of(rowsBy('a marked one forgotten', ' if (unsure) f |= UNSURE;', '')), of(rowsBy('a marked one quoted', 'if (!unsure && (', 'if ((')), of(rowsBy('a column of sixteen bits', "['flags', Uint32Array]", "['flags', Uint16Array]"))];
    ok(J([RC.lastSeenIdOf(LIST), 'S:u:1', false]) === say[0] && say[0] === J([uuidOf(1), 'S:u:1', false]), 'the newest that left is one of which nobody knows whether it arrived: the one before it is the last one read, as in the list, and no words of it are quoted', say);
    ok(say[1] === J([uuidOf(2), 'S:u:1', false]) && say[2] === J([uuidOf(1), 'S:u:1', true]), 'CONTROL: a row that forgets it names it as read; one that keeps its words has them quoted', say);
    ok(say[3] === say[1], 'CONTROL: so does a column of sixteen bits, where the fact is the seventeenth: it is lost without a word', say);
  }
  const lacks = [...read].filter((k) => !GETTERS.includes(k)).sort();
  ok(J(lacks) === J(['content', 'turnId']), `every field the tree's own readers of a rewind read of a card is a row's (${[...read].sort().join(', ')}) but two: its words, and the turn's id of a harness whose cards never leave`, lacks);
  const more = new Set(), Wider = mutantCopies('history-rows-fact', REPO).load('src/rewind-cut.js', anchored(src('src/rewind-cut.js'), '&& !msg.afloat && !msg.midTurn', '&& !msg.turnStart && !msg.afloat && !msg.midTurn', 'one fact more'), 'one-fact-more');
  for (let s = 7; s < 13; s++) for (const m of spied(history(random(s), 16), more)) Wider.isPersonPrompt(m);
  ok(J([...more].filter((k) => !GETTERS.includes(k))) === J(['turnStart']), 'CONTROL: a person rule that reads one fact more of a card is found by the same reading: a row has no such fact', [...more]);
  const points2 = RD.POINT_FIELDS.filter((k) => !GETTERS.includes(k));
  ok(J(points2) === J(['turnId']), 'the fields a rewind\'s point is judged by (src/rewind-door.js POINT_FIELDS) are a row\'s, but the turn\'s id', points2);
}

// ═══ §3 THE MARK STAYS WITH THE ROW ═══
console.log('— §3 a message taken back keeps its mark in its row, and an older page gets it back');
const ROOT = scratch('history-rows');
fs.mkdirSync(ROOT, { recursive: true });
const CX = mod('src/adapters/codex.js');
CX.readJsonlLineRangeAsync = async (fp, from, to) => CX.readJsonlLineRange(fp, from, to);   // the reader worker's own function, in this process (before the service takes its name)
const TS = mod('src/transcript-service.js'), SS = mod('src/session-store.js'), N = mod('src/normalizers.js');
{
  const SID = 'ca4d0000-0000-4000-8000-0000000a0002', at = (n) => new Date(Date.UTC(2026, 11, 9, 12) + n * 1000).toISOString();
  const F = (n, rec) => ({ parentUuid: null, isSidechain: false, sessionId: SID, uuid: uuidOf(n), timestamp: at(n), ...rec });
  const L = (n, rec) => ({ session_id: SID, uuid: uuidOf(n), timestamp: at(n), ...rec });
  const user = (content) => ({ type: 'user', message: { role: 'user', content }, promptSource: 'sdk' });
  const says = (mid, content) => ({ type: 'assistant', message: { id: mid, type: 'message', role: 'assistant', model: 'claude-opus-5-5', content } });
  const REC = [user('what is in the shed?'), says('msg_a', [{ type: 'text', text: 'A lantern.' }]), user('take this back'), says('msg_b', [{ type: 'text', text: 'Taken.' }]),
    says('msg_c', [{ type: 'tool_use', id: 'toolu_hr1', name: 'Bash', input: { command: 'ls shed' } }]), { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_hr1', content: 'lantern' }] } }];
  const CUT = 2, fp = path.join(ROOT, 'taken-back.jsonl');
  fs.writeFileSync(fp, [...REC.map((r, i) => F(i, r)), { type: 'last-prompt', rewound: true, cutUuid: uuidOf(CUT), sessionId: SID }, F(20, user('and the stove?'))].map(J).join('\n') + '\n');
  const svc = TS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SS.SessionMessages(s, undefined, {}), hosts: null });
  const page = async (to) => (await svc.gapSlabAt({ backend: 'claude', sessionId: SID, cwd: '/tmp' }, fp, 0, to, { prefix: 'S' })).messages;
  const live = (rewind) => { const mm = N.createMessageManager('claude', 'S'); mm.onOp(() => {}); REC.forEach((r, i) => mm.processLive(L(i, r))); if (rewind) mm.processLive({ type: 'control_response', response: { subtype: 'success', request_id: 'vsr-1', response: { rewound: true, targetMessageUuid: uuidOf(CUT) } } }); return mm; };
  const leave = (M, cards) => { const rows = new M.HistoryRows({ lead: 'S:' }); for (const c of cards) if (!rows.stage(c)) throw new Error('not held: ' + J(c)); rows.commit(); return rows; };
  const says2 = ({ marked, unsure }) => ({ marked, unsure });   // an answer's two lists; its third word, which row is a card's, is asked on its own
  const only = (M, rows) => new M.Held(rows, []), wears = (cards) => cards.map((m) => m.rewound || null), WANT = [null, null, 'rollback', 'rollback', 'rollback'];
  const whole = wears(await page(REC.length + 2)).slice(0, 5), short = await page(REC.length), bare = wears(short);
  ok(J(whole) === J(WANT) && J(bare) === J([null, null, null, null, null]) && short[4].role === 'tool' && !short[4].uuid, 'the older page that holds the rewind\'s record draws the message, its answer and its call taken back; the page that ends before that record draws them as if they stood', { whole, bare });
  const cards = live(true).messages.filter((m) => m.noticeKind !== 'rewound');
  ok(J(wears(cards)) === J(WANT), 'live: the same three were taken back', wears(cards));
  // the rewind first, then the leaving
  const rows = only(H, leave(H, cards)), done = H.strikePage(rows, short);
  ok(J(wears(short)) === J(WANT) && J(says2(done)) === J({ marked: short.slice(2).map((m) => m.id), unsure: [] }) && J(short.map((m) => done.at.get(m))) === J([0, 1, 2, 3, 4]) && H.strikePage(rows, short).marked.length === 0, 'the rows of cards already taken back give the page its marks, once: by the record\'s uuid, and a tool\'s call by its own id', { wears: wears(short), done });
  // the leaving first, then the rewind
  const later = leave(H, live(false).messages), held = only(H, later), page2 = await page(REC.length), none = H.strikePage(held, page2);
  const c = H.cutOver(held, { targetUuid: uuidOf(CUT) }, { strike: 'rollback' });
  H.strikePage(held, page2);
  ok(J(says2(none)) === J({ marked: [], unsure: [] }) && none.at.size === 5 && c.taken === 3 && J(c.first) === J({ at: 2, uuid: uuidOf(CUT), line: null }) && c.ids.length === 0 && J(wears(page2)) === J(WANT), 'a rewind that comes when the cards have left marks their rows, and the page reads it there; the first card taken back is named by its record, its line not learnt', { c, wears: wears(page2) });
  // a card whose id was renamed since it left; a card that has nothing to do with it
  const renamed = [{ ...page2[2], id: 'S:u:another', rewound: null }, { ...page2[0], rewound: null }, { id: 'S:u:nobody', uuid: uuidOf(77), role: 'user' }];
  const said = H.strikePage(held, renamed);
  ok(J(says2(said)) === J({ marked: ['S:u:another'], unsure: [] }) && J(renamed.map((m) => said.at.get(m) ?? null)) === J([2, 0, null]) && !renamed[1].rewound && !renamed[2].rewound, 'a card renamed since is known by its record\'s uuid; what still stands gets no mark, nor what stands beside it', { said, wears: renamed.map((m) => [m.id, m.rewound]) });
  // TWO PLACES OF THE FILE ARE TWO CARDS: a program started again writes a stretch once more, ids and all. A row that says its line is no card's of another line
  const lined = (Mod, line) => { const x = new Mod.HistoryRows({ lead: 'S:' }), m = { id: 'S:u:1', role: 'user', uuid: uuidOf(1), rewound: 'rollback' }; x.stage(m, 10); x.stage({ ...m, id: 'S:u:2', uuid: uuidOf(2) }); x.commit(); const pg = [{ ...m, srcLine: line, rewound: null }, { ...m, id: 'S:u:2', uuid: uuidOf(2), srcLine: 41, rewound: null }], out = Mod.strikePage(only(Mod, x), pg); return pg.map((c) => out.at.get(c) ?? null); };
  const M = mutantCopies('history-rows-mark', REPO), Lineless = M.load('src/history-rows.js', anchored(src('src/history-rows.js'), 'rows.lines[i] >= 0 && Number.isFinite(e.m.srcLine) && e.m.srcLine !== rows.lines[i];', 'false;', 'a card known whatever its line'), 'lineless');
  ok(J([lined(H, 10), lined(H, 40), lined(Lineless, 40)]) === J([[0, 1], [null, 1], [0, 1]]), 'a card of the same name and record on another line is not the row\'s; one whose row says no line is known by its names; CONTROL: a copy that asks for no line takes the one for the other', [lined(H, 10), lined(H, 40), lined(Lineless, 40)]);
  // A CARD THE HUB DREW ITSELF, whose record is known and stands elsewhere: it was above the message that was taken back, its record is below it. The page finds its row by the record's line and
  // says what the row says; and it speaks of itself alone: a card beside its record that no row is known for (line 13) is judged by the cards that stood around that line
  const apart = (Mod, record = 14) => {
    const x = new Mod.HistoryRows({ lead: 'S:' }), c = (k, role, more = {}) => ({ id: `S:${role[0]}:${k}`, role, uuid: uuidOf(k), ...more }), back = { rewound: 'rollback' };
    x.stage(c(10, 'user'), 10); x.stage({ id: 'S:h:mine', role: 'user' }, null, record === null ? {} : { record }); x.stage(c(12, 'user', back), 12); x.stage(c(15, 'assistant', back), 15); x.commit();
    const pg = [[10, 'user'], [12, 'user'], [13, 'user'], [14, 'user'], [15, 'assistant']].map(([k, role]) => c(k, role, { srcLine: k })), out = Mod.strikePage(only(Mod, x), pg);
    return [wears(pg), pg.map((m) => out.at.get(m) ?? null), out.unsure.length];
  };
  const Speaks = M.load('src/history-rows.js', anchored(src('src/history-rows.js'), '(e.at >= 0 && !e.apart && !alone(held.at(e.at)))', '(e.at >= 0 && !alone(held.at(e.at)))', 'a card that stands elsewhere asked of its neighbours'), 'apart-speaks');
  const BACK = 'rollback', beside = [apart(H), apart(H, null), apart(Speaks)];
  ok(J(beside) === J([[[null, BACK, BACK, null, BACK], [0, 2, null, 1, 3], 0], [[null, BACK, BACK, BACK, BACK], [0, 2, null, null, 3], 0], [[null, BACK, null, null, BACK], [0, 2, null, 1, 3], 1]]), 'a message the hub drew above the cut, its record below it, stands on the older page: its row is found by the line of its record; one whose record nobody knows is judged by where it stands, and goes with the rest; RED (it speaks for what stands beside its record): the card next to it cannot be told', beside);
  const Lost = M.load('src/history-rows.js', anchored(src('src/history-rows.js'), 'this.marks[i] = card.rewound ? markOf(card.rewound) : 0;', 'this.marks[i] = 0;', 'the mark not kept in the row'), 'no-mark');
  const page3 = await page(REC.length);
  Lost.strikePage(only(Lost, leave(Lost, cards)), page3);
  // A CARD TOLD LIVE WEARS THE STREAM's STAND-IN for a uuid, which names no record: its own id says which card of the file it is. Two records' own uuids that differ are two cards all the same
  const told = (Mod, uuid) => { const x = new Mod.HistoryRows({ lead: 'S:' }), m = { id: 'S:m:msg_1', role: 'assistant' }; x.stage({ ...m, uuid, rewound: 'rollback' }, 10); x.commit(); const pg = [{ ...m, uuid: uuidOf(5), srcLine: 10 }]; return [Mod.strikePage(only(Mod, x), pg).at.get(pg[0]) ?? null, pg[0].rewound || null]; };
  const STAND_IN = '00000000-0000-4000-8000-000000000001', Named = M.load('src/history-rows.js', anchored(src('src/history-rows.js'), '!anchorable(uuid) || !anchorable(e.m.uuid) || uuid === e.m.uuid', '!uuid || !e.m.uuid || uuid === e.m.uuid', 'a stand-in taken for a record\'s uuid'), 'stand-in'), three = [told(H, STAND_IN), told(H, uuidOf(6)), told(Named, STAND_IN)];
  ok(J(three) === J([[0, 'rollback'], [null, null], [null, null]]), 'a card told live, whose uuid is the stream\'s stand-in, is known by its id and gets its mark; one whose record is another\'s is not; RED (the stand-in taken for a record\'s uuid): it is no card of the page', three);
  ok(J(wears(page3)) === J([null, null, null, null, null]), 'CONTROL: with rows that do not keep the mark the page that ends before the rewind\'s record says that the message stands', wears(page3));

  // WHAT THE HUB DREW ITSELF: a message delivered to the agent, one sent into its running turn. The file has the record, under another id and another uuid
  const MAIL = (n) => `Message from session "Lantern desk" (via vibespace-msg): lantern ${n} is lit`, by = (n) => ({ origin: { kind: 'peer', from: 'unknown', msg_id: `pm-${n}` } });
  const put = (n) => (mm) => mm.injectPeerCard({ fromName: 'Lantern desk', text: `lantern ${n} is lit`, kind: 'peer', msgId: `pm-${n}` });
  const DAY = [
    [user('what is in the shed?')], [says('msg_p', [{ type: 'text', text: 'A lantern.' }])], [{ ...user(MAIL(1)), ...by(1), isMeta: true }, put(1)],
    [user('sweep it')], [says('msg_q', [{ type: 'text', text: 'Looking.' }])],
    [{ type: 'attachment', attachment: { type: 'queued_command', prompt: [{ type: 'text', text: 'and the stove' }], source_uuid: uuidOf(90), commandMode: 'prompt' } },
      { type: 'user', message: { role: 'user', content: 'and the stove' }, _fromWebui: true, msgId: 'w-2', timestamp: at(35) }, { type: 'input_handover', state: 'handed', msg_ids: ['w-2'] }, { type: 'input_handover', state: 'landed', msg_ids: ['w-2'] }],
    [{ ...user(MAIL(2)), ...by(2), isMeta: true }, put(2)], [says('msg_r', [{ type: 'text', text: 'Swept.' }])]];
  const fp2 = path.join(ROOT, 'drawn-here.jsonl'), at0 = 30;
  fs.writeFileSync(fp2, [...DAY.map(([rec], i) => F(at0 + i, rec)), { type: 'last-prompt', rewound: true, cutUuid: uuidOf(at0 + 3), sessionId: SID }].map(J).join('\n') + '\n');
  const mm = N.createMessageManager('claude', 'S'); mm.onOp(() => {});
  DAY.forEach(([rec, ...here], i) => { for (const x of here.length ? here : [L(at0 + i, rec)]) if (typeof x === 'function') x(mm); else mm.processLive(x); });
  const drawn = async () => (await svc.gapSlabAt({ backend: 'claude', sessionId: SID, cwd: '/tmp' }, fp2, 0, DAY.length, { prefix: 'S' })).messages;
  const mine = only(H, leave(H, mm.messages)), day = await drawn(), OURS = [2, 5, 6], ALL = [null, null, null, 'rollback', 'rollback', 'rollback', 'rollback', 'rollback'];
  const strange = OURS.every((i) => day[i] && mine.find({ id: day[i].id }) < 0 && mine.find({ uuid: day[i].uuid }) < 0);
  ok(day.length === 8 && mine.length === 8 && strange, 'the page draws the two delivered messages and the one sent into the running turn under ids and uuids no row has', { page: day.map((m) => [m.id, m.uuid]), rows: mm.messages.map((m) => [m.id, m.uuid]) });
  H.cutOver(mine, { targetUuid: uuidOf(at0 + 3) }, { strike: 'rollback' });
  const got = H.strikePage(mine, day);
  ok(J(wears(day)) === J(ALL) && got.unsure.length === 0, 'where they stand says it: the one delivered before the message taken back stands, the two after it are taken back', { wears: wears(day), got });
  const ByName = M.load('src/history-rows.js', anchored(src('src/history-rows.js'), 'if (word !== undefined && !(word && isSummary(e.m))) put(e, word); else if', 'if', 'a page read by names alone'), 'names-alone'), day2 = await drawn();
  const byNames = only(ByName, leave(ByName, mm.messages));
  ByName.cutOver(byNames, { targetUuid: uuidOf(at0 + 3) }, { strike: 'rollback' });
  ByName.strikePage(byNames, day2);
  ok(J(wears(day2)) === J(ALL.map((k, i) => (OURS.includes(i) ? null : k))), 'CONTROL: read by ids and uuids alone, the page says of those two that they stand', wears(day2));

  // the edges, by hand: → what a page of `cards` wears over `rows` ([id, uuid, mark, more])
  const card = ([id, uuid, rewound, more]) => ({ id, role: 'user', uuid, rewound, ...more }), bareCard = ([id, uuid, , more]) => ({ id, role: 'user', uuid, ...(more && (more.noticeKind || more.summary) ? more : {}), ...(more && more.itself ? { rewound: more.itself } : {}) });   // `itself`: marked by the page's own records
  const over = (Mod, list, cards) => { const h = only(Mod, leave(Mod, list.map(card))), pg = cards.map(bareCard), out = Mod.strikePage(h, pg); return [wears(pg), out.unsure]; };
  const U = uuidOf, R = 'rollback', S = null, a = ['S:a', U(1), S], aR = ['S:a', U(1), R], b = ['S:b', U(2), S], bR = ['S:b', U(2), R], itself = (c, kind = R) => [c[0], c[1], S, { itself: kind }], ours = ['S:s1', S, S], oursR = ['S:s2', S, R], p = ['S:p', U(8)], q = ['S:q', U(9)], NOTE = ['S:n', S, S, { role: 'system', noticeKind: 'rewound' }], SUM = ['S:sum', U(6), S, { summary: true }];
  const EDGES = {
    'the rows between: before the cut': [[a, ours, bR], [a, p, bR], [[S, S, R], []]],
    'the rows between: behind the last one kept': [[a, oursR, bR], [a, p, bR], [[S, R, R], []]],
    'the rows between disagree': [[a, ours, oursR, bR], [a, p, q, bR], [[S, S, S, R], ['S:p', 'S:q']]],
    'no row between': [[a, bR], [a, p, bR], [[S, S, R], ['S:p']]],
    'only an earlier member of a batch between': [[a, ['S:h:b', U(3), R, { batchOf: U(2) }], bR], [a, p, bR], [[S, S, R], ['S:p']]],
    'neighbours no rewind can make': [[aR, b], [a, p, b], [[R, S, S], ['S:p']]],
    'behind one taken back, but a row between stands': [[a, bR, ours, ['S:c', U(4), R]], [a, b, p, ['S:c', U(4)]], [[S, R, S, R], ['S:p']]],
    'the page begins with it, the rows before say it': [[a, oursR, bR], [p, bR], [[R, R], []]],
    'it begins with it, the row before stands': [[a, ours, bR], [p, bR], [[S, R], ['S:p']]],
    'it begins with it, behind an earlier rewind': [[aR, NOTE, b], [p, b], [[S, S], []]],
    'it begins with it, at the start of the conversation': [[bR], [p, bR], [[S, R], ['S:p']]],
    'the page ends with it, taken back': [[a, bR, oursR], [b, p], [[R, R], []]],
    'it ends with it, the next record was taken back': [[a, ours, b, ['S:c', U(4), R]], [a, b, p], [[S, S, S], ['S:p']]],
    'it ends with it, the next record stands': [[a, b, ['S:c', U(4), S], ['S:d', U(5), R]], [a, b, p], [[S, S, S], []]],
    'a notice on the page between': [[aR, oursR, NOTE, b], [a, NOTE, p, b], [[R, S, S, S], []]],
    'between two rewinds': [[aR, NOTE, bR], [a, p, NOTE, q, b], [[R, R, S, S, R], ['S:q']]],
    'only cards nobody knows on the page': [[aR], [p], [[S], ['S:p']]],
    'a message replaced says nothing of the next': [[['S:a', U(1), 'superseded'], b], [a, p], [['superseded', S], ['S:p']]],
    'between the press and the answer': [[a, bR, ours, NOTE, ['S:c', U(4), S]], [a, b, NOTE, p, ['S:c', U(4)]], [[S, R, S, S, S], []]],
    'between the press and the answer, the page ends with it': [[a, bR, ours, NOTE, ['S:c', U(4), S]], [a, b, NOTE, p], [[S, R, S, S], ['S:p']]],
    'a cut that ends on the page, its notice not drawn': [[aR, NOTE, bR], [itself(a), p, b], [[R, S, R], ['S:p']]],
    'such a cut, up to the next one that speaks': [[aR, NOTE, b, ours, ['S:c', U(4), R]], [itself(a), p, b, q, ['S:c', U(4)]], [[R, S, S, S, R], ['S:p']]],
    'such a cut, the page ends behind it': [[aR, NOTE, bR], [itself(a), itself(q), p], [[R, R, S], ['S:p']]],
    'a cut that ends on the page, its notice drawn': [[aR, NOTE, b], [itself(a), NOTE, p, b], [[R, S, S, S], []]],
    'a message the page knows as replaced ends no cut': [[['S:a', U(1), 'superseded'], b], [itself(a, 'superseded'), p, b], [['superseded', S, S], []]],
    'two cards of one record': [[a, ['S:b', U(1), R]], [a, ['S:b', U(1)]], [[S, R], []]],
    'the same id over another record': [[['S:c', U(4), R], ours, b], [['S:c', U(7)], b], [[S, S], []]],   // (U(1) has the form of the stream's stand-in, which names no record)
    'a compaction\'s summary stands inside a cut and says nothing of the one before it': [[a, SUM, bR], [a, p, SUM, b], [[S, S, S, R], ['S:p']]],
    'nor of the one behind it': [[aR, SUM, bR], [a, SUM, p, b], [[R, S, R, R], []]],
    'a summary no row knows, in the middle of a cut': [[aR, bR], [a, SUM, b], [[R, S, R], ['S:sum']]],
    'a summary no row knows, between two that stand': [[a, b, ['S:c', U(4), R]], [a, SUM, b, ['S:c', U(4)]], [[S, S, S, R], []]],
    'a record stamped late, under its other id': [[a, ['S:h:x', U(5), R]], [a, ['S:u:x', U(5)]], [[S, R], []]],
  };
  const off = (Mod) => Object.entries(EDGES).map(([k, [list, cards, want]]) => ({ k, got: over(Mod, list, cards), want })).filter((x) => J(x.got) !== J(x.want));
  ok(off(H).length === 0, `${Object.keys(EDGES).length} edges by hand: ${Object.keys(EDGES).join(' · ')}`, off(H));
  const SUMS = /summary|behind it/, ENDS = /^a cut that ends on the page, its notice not drawn$|^such a cut, the page ends behind it$/;   // (the made-up days of below hold too few such ends to judge the last of these by)
  for (const [what, from, to, which] of [['a compaction\'s summary that speaks for its neighbours', '!!c.batchOf || isSummary(c) || isClearLine(c);', '!!c.batchOf || isClearLine(c);', SUMS], ['a summary marked by what stands beside it', ' && !(word && isSummary(e.m))', '', SUMS],
    ['a cut that ends on the page, unsaid', "else if (back && !m.rewound) { page.push({ m: null, at: -1, cut: true, unseen: true }); back = false; }", '', ENDS]]) {
    const bad = off(M.load('src/history-rows.js', anchored(src('src/history-rows.js'), from, to, what), what.replace(/\W+/g, '-')));
    ok(bad.length > 0 && bad.every((x) => which.test(x.k)), `CONTROL: ${what} is red by hand (${bad.map((x) => x.k).join(' · ')})`, bad);
  }

  // the same page asked twice: what could not be said the first time is not said the second, from the marks the first time put
  const twice = (Mod) => { const h = only(Mod, leave(Mod, [aR, ['S:c', U(4), S]].map(card))), pg = [a, p, ['S:c', U(4)]].map(bareCard), x = Mod.strikePage(h, pg), y = Mod.strikePage(h, pg); return [x.marked, x.unsure, y.marked, y.unsure]; };
  const Border = M.load('src/history-rows.js', anchored(src('src/history-rows.js'), 'run.length && !(L && L.unseen) && (', 'run.length && (', 'an end nobody saw, believed as a notice'), 'unseen-as-a-notice');
  ok(J(twice(H)) === J([['S:a'], ['S:p'], [], ['S:p']]) && J(twice(Border)) === J([['S:a'], ['S:p'], [], []]), 'a page asked twice says the same twice; CONTROL: an end nobody saw, believed as a drawn notice is, calls the unsure one standing', { real: twice(H), border: twice(Border) });

  // A MADE-UP DAY, twice: the file's records in their order, and the same day as a hub drew it (its own messages at another place, cards the file has not,
  // a batch's earlier members, a replaced message). Every cut is the tree's own `cutOf`, over the file, over the hub's cards, over the page
  const V = (n) => uuidOf(0x10000 + n);
  function madeUp(rnd, n) {
    const pick = (l) => l[Math.floor(rnd() * l.length)], items = [], file = [];
    const step = (list, it, side) => {
      if (it.cut) { const c = RC.cutOf(list, side === 'hub' ? { targetUuid: it.to } : it.cut), ids = RO.applyRewound(list, c.ids, 'rollback'); if (!c.already && (ids.length || !c.placed)) list.push({ k: it.k, id: `S:${side === 'hub' ? 'h' : 'u'}:n${it.k}`, role: 'system', noticeKind: 'rewound' }); return; }
      const strange = it.ours && side !== 'hub', id = it.id || (it.ours ? (strange ? `S:u:p${it.k}` : `S:s${it.k}`) : side === 'page' && it.k % 9 === 0 ? `S:u:again${it.k}` : `S:u:${it.k}`);
      list.push({ k: it.k, ours: !!it.ours, id, role: it.role, uuid: it.uuid || (it.ours ? (strange ? V(it.k) : null) : uuidOf(it.k)), ...(it.ours ? { originKind: 'peer-message' } : {}), ...(it.more || {}) });
    };
    for (let k = 0; k < n; k++) {
      const points = file.filter((m) => m.role === 'user' && !m.ours && !m.rewound && !m.summary), it = { k, at: k };
      if (rnd() < 0.17 && points.length) {
        // the CLI's answer to the hub names the message taken back; its row in the file names that one, or only the last record kept (null: none)
        const to = pick(points), kept = file.slice(0, file.indexOf(to)).filter((m) => !m.rewound && !m.noticeKind).pop();
        it.to = to.uuid; it.cut = rnd() < 0.6 ? { targetUuid: to.uuid } : { leafUuid: kept ? kept.uuid : null };
      } else Object.assign(it, { ours: rnd() < 0.35, role: pick(['user', 'user', 'assistant']) }, k % 5 === 2 ? { role: 'user', ours: false, more: { summary: true } } : {});   // …and a compaction now and then: its summary stands, whatever goes
      items.push(it); step(file, it, 'file');
    }
    const more = [];
    for (const it of items) {
      if (it.ours) it.at += (rnd() - 0.5) * 6;
      if (!it.cut && !it.ours && !it.more && it.role === 'user' && rnd() < 0.3) more.push({ k: -1, at: it.at - 0.01, id: `S:h:b${it.k}`, role: 'user', uuid: V(100 + it.k), more: { batchOf: uuidOf(it.k) } });
      if (rnd() < 0.1) more.push({ k: -1, at: rnd() * n, id: `S:s9${it.k}`, ours: true, role: 'user' });
      if (rnd() < 0.1) more.push({ k: -1, at: rnd() * n, id: `S:m:g${it.k}`, role: 'assistant', uuid: V(200 + it.k), more: { rewound: 'superseded' } });
    }
    const hub = [];
    for (const it of [...items, ...more].sort((x, y) => x.at - y.at)) step(hub, it, 'hub');
    return { items, file, hub, page: (x, y) => { const pg = []; for (const it of items.slice(x, y)) step(pg, it, 'page'); return pg; } };
  }
  /** every day, at three floors, two pages each, judged by the file → how many cards were judged, and which wrongly */
  function days(M, seeds) {
    const out = { pages: 0, ours: 0, back: 0, unsure: 0, wrong: [], unsaid: [] };
    for (let s = 1; s <= seeds; s++) {
      const rnd = random(5000 + s), n = 18, d = madeUp(rnd, n), truth = new Map(d.file.map((m) => [m.k, m.rewound || null]));
      for (const floor of [d.hub.length, Math.floor(d.hub.length * 0.7), Math.floor(rnd() * d.hub.length)]) {
        const held = new M.Held(leave(M, d.hub.slice(0, floor)), copyOf(d.hub.slice(floor))), next = held.list.find((m) => m.k >= 0 && !m.ours && !m.noticeKind), last = next ? next.k : n;   // an older page ends before the first record of the list
        for (let g = 0; g < 2 && last > 0; g++) {
          const x = Math.floor(rnd() * last), y = Math.min(last, x + 4 + Math.floor(rnd() * 14)), pg = d.page(x, y), said = new Set(M.strikePage(held, pg).unsure);
          out.pages++;
          for (const m of pg) {
            if (m.noticeKind) continue;
            const is = m.rewound || null, want = truth.get(m.k);
            if (m.ours) { out.ours++; if (want) out.back++; if (said.has(m.id)) out.unsure++; }
            if (is && is !== want) out.wrong.push({ s, floor, x, y, k: m.k, is, want });
            if (!is && want && !said.has(m.id)) out.unsaid.push({ s, floor, x, y, k: m.k, want });
          }
        }
      }
    }
    return out;
  }
  const real = days(H, 300), few = ({ wrong: w, unsaid: u, ...rest }) => ({ ...rest, wrong: w.length, unsaid: u.length, first: [w[0], u[0]] });
  ok(real.wrong.length === 0 && real.unsaid.length === 0, `${real.pages} pages of 300 made-up days against what the file itself says: no card wears a mark it has not, none that was taken back stands unsaid`, few(real));
  ok(real.ours > 1000 && real.back > 200 && real.unsure < real.ours / 2, `…and where they stand answers for most of what the hub drew itself: ${real.ours} such cards, ${real.back} of them taken back, ${real.unsure} said to be unsure`, few(real));
  const RULES = [
    ['a rewind\'s notice that is no border', "cut: m.noticeKind === 'rewound' };", 'cut: false };'],
    ['a replaced message that speaks for its neighbours', "alone = (c) => c.rewound === 'superseded' || !!c.batchOf || isSummary(c) || isClearLine(c);", 'alone = (c) => !!c.batchOf || isSummary(c) || isClearLine(c);'],
    ['a batch\'s earlier member that speaks for its neighbours', "alone = (c) => c.rewound === 'superseded' || !!c.batchOf || isSummary(c) || isClearLine(c);", "alone = (c) => c.rewound === 'superseded' || isSummary(c) || isClearLine(c);"],
    ['the next card\'s mark believed whichever it is', 'if (after === null) says.add(null);', 'if (after !== undefined) says.add(after);'],
  ];
  for (const [what, from, to] of RULES) {
    const bad = days(M.load('src/history-rows.js', anchored(src('src/history-rows.js'), from, to, what), what.replace(/\W+/g, '-')), 300);
    ok(bad.wrong.length + bad.unsaid.length > 0, `CONTROL: ${what} is red against the file (${bad.wrong.length} wrong marks, ${bad.unsaid.length} missing and unsaid)`, few(bad));
  }
}

// ═══ §4 A CARD OWED, AND THE LINE AT A POSITION ═══
console.log('— §4 a card owed stands in its row\'s place; the file\'s line at a position');
{
  const list = Array.from({ length: 8 }, (_, i) => ({ id: `S:c${i}`, role: i % 2 ? 'assistant' : 'user', uuid: uuidOf(i), srcLine: [null, 3, null, null, 9, null, 14, null][i] })), names = (h) => { const out = []; h.walk((m) => { out.push(m.id); }); return out; };
  const t = trimmed(H, list, 5, (i) => i === 2);
  ok(J(names(t.held)) === J(list.map((m) => m.id)) && t.held.at(2) === t.cards[2] && t.held.cardAt(1) === null && t.held.at(1).role === 'assistant' && t.held.at(6) === t.cards[6] && t.held.at(8) === null, 'by position: rows, the owed card itself in its place, then the list', names(t.held));
  const back = []; t.held.walk((m, i) => { back.push(i); }, { from: 1, to: 6, back: true });
  ok(J(back) === J([5, 4, 3, 2, 1]) && t.held.walk((m) => m.role === 'user', { from: 1 }) === 2 && t.held.walk(() => false) === -1, 'the one walk goes both ways, inside its bounds, and stops where it is told', back);
  ok(t.held.lineFrom(0) === 3 && t.held.lineFrom(2) === 9 && t.held.lineFrom(5) === 14 && t.held.lineFrom(7) === null, 'the line at a position is its own, or that of the next card that has one, across the floor; with none after it nothing says where it stands', [0, 2, 5, 7].map((i) => t.held.lineFrom(i)));
  const shorter = trimmed(H, list, 4, (i) => i === 2);
  ok(shorter.held.lineFrom(2) === 9 && shorter.rows.lines[3] === -1, 'where no row after it has a line, the list\'s next card says it', shorter.held.lineFrom(2));
  shorter.cards[2].srcLine = 5;
  ok(shorter.held.lineFrom(2) === 5 && shorter.held.lineFrom(0) === 3 && shorter.rows.lines[2] === -1, 'a line a card learnt while it was owed counts at once: the card is asked, not its row', shorter.held.lineFrom(2));
  // the owed card enters the list again at its end: the whole list does the same with splice and push
  const T = copyOf(list), moved = T.splice(2, 1)[0]; T.push(moved);
  const card = t.held.cardAt(2);
  ok(t.rows.drop(2) && t.owed.delete(card.id) && t.held.list.push(card) === 4 && J(names(t.held)) === J(T.map((m) => m.id)) && t.rows.n === 4 && t.held.find({ uuid: uuidOf(4) }) === 3 && t.held.lineFrom(2) === 9, 'a card owed that goes to the end leaves no hole: every position after it is one less, as in the whole list', names(t.held));
  const u = trimmed(H, list, 5, (i) => i === 2);
  const late = Object.assign(u.cards[2], { id: 'S:c2-renamed', uuid: uuidOf(40), batchOf: uuidOf(41), midTurn: true, queueState: 'removed', srcLine: 6, rewound: 'superseded' });
  const seen = [u.held.find({ id: 'S:c2' }), u.held.find({ id: late.id }), u.held.find({ uuid: uuidOf(40) }), u.held.find({ uuid: uuidOf(40), standing: true }), u.held.markAt(2), u.held.strike(2)];
  ok(J(seen) === J([-1, 2, 2, -1, 'superseded', false]) && u.rows.idOf(2) === 'S:c2' && u.rows.uuidOf(2) === null, 'what changes on a card while it is owed is seen: its new id, its record\'s id come late, its mark; its row is older', seen);
  u.rows.stage(u.held.list[0]);
  const waits = u.rows.settle(2, late);
  u.rows.unstage();
  u.rows.flags[2] |= 131072 | 32768;   // a compaction and a clear came while it was owed (COMPACTED, BEFORE): its row was told, its card was not
  const settled = u.rows.settle(2, late) && u.owed.delete('S:c2'), row = u.held.at(2);
  ok(settled && row.compacted === true && row.beforeClear === true, 'what a compaction and a clear said to its row stands after that', [settled, row.compacted, row.beforeClear]);
  ok(waits === false && settled && u.held.cardAt(2) === null && J([row.id, row.uuid, row.batchOf, row.midTurn, row.queueState, row.srcLine, row.rewound, row.role]) === J([late.id, uuidOf(40), uuidOf(41), true, 'removed', 6, 'superseded', 'user']) && u.rows.struck === 1,
    'a card owed no longer is written anew into its row, all of it; never while staged rows wait', [row.id, row.uuid, row.batchOf, row.midTurn, row.queueState, row.srcLine, row.rewound, u.rows.struck]);
  ok(J(names(u.held)) === J(list.map((m, i) => (i === 2 ? late.id : m.id))) && u.held.find({ id: late.id }) === 2 && !u.rows.settle(2, late) && !u.rows.settle(1, u.cards[1]), 'the rows beside it are as they were; a row that is not owed is never settled', names(u.held));
}

// ═══ §5 WHAT CANNOT BE HELD, WHAT IS NOT SHOWN YET ═══
console.log('— §5 what cannot be held is refused; staged rows are nobody\'s; every id comes back as it was');
{
  const rows = new H.HistoryRows({ lead: 'S:' }), base = { role: 'user', uuid: uuidOf(1) };
  const no = [null, {}, { ...base, id: '' }, { ...base, id: 7 }, { ...base, id: 'S:u:1', afloat: true }, { ...base, id: 'S:u:1', saidAbove: true, ts: 1 }, { ...base, id: 'S:u:' + 'x'.repeat(H.ID_MAX) }, { ...base, id: 'S:u:\ud800' }, { ...base, id: 'S:u:1', role: 'narrator' }].map((c) => rows.stage(c));
  ok(no.every((x) => x === false) && rows.written === 0 && rows.used === 0, 'no id, an id too long or one that would not come back the same, a message nobody read yet, one said above the list\'s begin (the rows stand in the order things were said), a role the table does not know: each is refused, nothing is written', no);
  {
    const x = new H.HistoryRows(), was = { id: 'S:u:1', role: 'user' }, bare = { id: 'S:u:2' };
    const held = [x.stage(was, 1, { owed: true }), x.stage(bare), x.commit()], refused = x.settle(0, { ...was, role: 'narrator', srcLine: 5 });
    ok(J(held) === J([true, true, 2]) && refused === false && x.isOwed(0) && x.lines[0] === 1 && new H.Row(x, 0).role === 'user' && new H.Row(x, 1).role === undefined, 'an owed card that says such a role is not written anew, its row stands; a card with no role at all is held as one', { held, refused });
    const Mute = mutantCopies('history-rows-role', REPO).load('src/history-rows.js', anchored(src('src/history-rows.js'), '!id || card.afloat || card.saidAbove || !ROLES.includes(card.role)', '!id || card.afloat || card.saidAbove', 'a role taken as nothing'), 'role-as-nothing'), y = new Mute.HistoryRows();
    ok(y.stage({ ...was, role: 'narrator' }) === true && new Mute.Row(y, 0).role === undefined, 'CONTROL: without the rule the card is held and its role is gone, unsaid');
  }
  const ids = ['S:u:one', 'x12', 'S:', 'S:u:une lanterne — 灯', 's9'], uuids = [uuidOf(5), uuidOf(6).toUpperCase(), 'a record', null, '00000000-0000-0000-0000-000000000000'];
  ids.forEach((id, i) => rows.stage({ id, role: 'assistant', uuid: uuids[i], ...(i === 2 ? { batchOf: uuidOf(5) } : {}) }, i * 7));
  ok(rows.n === 0 && rows.written === 5 && rows.findUuid(uuids[0]) === -1 && rows.findId('x12') === -1, 'staged rows are nobody\'s: not found, not counted');
  rows.unstage();
  ok(rows.written === 0 && rows.used === 0 && rows.side.size === 0, 'taken back, they leave nothing');
  ids.forEach((id, i) => rows.stage({ id, role: 'assistant', uuid: uuids[i], ...(i === 2 ? { batchOf: uuidOf(5) } : {}) }, i * 7));
  ok(rows.commit() === 5 && J(ids.map((_, i) => [rows.idOf(i), rows.uuidOf(i), rows.lines[i]])) === J(ids.map((id, i) => [id, uuids[i], i * 7])), 'every id, uuid and line comes back as it was: with the view\'s head and without, beyond ASCII, a uuid in capitals, a word that is no uuid', ids.map((_, i) => [rows.idOf(i), rows.uuidOf(i)]));
  ok(ids.every((id, i) => rows.findId(id) === i) && uuids.every((u, i) => rows.findUuid(u) === (u ? i : -1)) && rows.findUuid(uuids[1].toLowerCase()) === -1, 'each is found by its id and by its record\'s uuid, exactly, never by another spelling');
  {
    const x = new H.HistoryRows({ lead: 'S:' }), when = 1797508800123.5;   // a card's moment may have a fraction
    x.stage({ id: 'S:u:1', role: 'user', uuid: uuidOf(1), ts: when }, 3); x.stage({ id: 'S:u:2', role: 'user' }); x.commit();
    const card = x.card('S:u:1'), at = [card.id, card.ts, card.srcLine, x.card('S:u:2').ts, x.card('S:u:3')];
    ok(J(at) === J(['S:u:1', when, 3, null, null]), 'one card asked by its id: its own row, with its moment to the digit; one of no moment says none, one nobody has is null', at);
  }
  // a second trim over the first, one that is called off, and one that stands
  const words = rows.used, more = [{ id: 'S:u:later', role: 'user', uuid: 'odd too' }, { id: 'S:u:last', role: 'user', uuid: uuidOf(9), rewound: 'rollback' }];
  more.forEach((c) => rows.stage(c));
  const kept = [rows.drop(0), rows.n, rows.findId('S:u:later'), rows.struck];
  rows.unstage();
  ok(J(kept) === J([false, 5, -1, 0]) && rows.written === 5 && rows.used === words && rows.side.size === 2 && ids.every((id, i) => rows.idOf(i) === id && rows.uuidOf(i) === uuids[i]), 'no row goes while staged ones wait; a second trim that is called off leaves the first as it was', { kept, side: rows.side.size });
  more.forEach((c) => rows.stage(c));
  ok(rows.commit() === 7 && rows.struck === 1 && rows.findId('S:u:last') === 6 && rows.uuidOf(5) === 'odd too' && rows.idOf(4) === 's9', 'one that stands goes on behind it', [rows.n, rows.struck]);
  // two ids of one hash
  const TWO = ['S:costarring', 'S:liquid'], both = (M) => { const x = new M.HistoryRows({ lead: 'S:' }); TWO.forEach((id) => x.stage({ id, role: 'user' })); x.commit(); return TWO.map((id) => x.findId(id)); };
  const Hash = mutantCopies('history-rows-hash', REPO).load('src/history-rows.js', anchored(src('src/history-rows.js'), 'this.idHash[i] === h && this.idOf(i) === id', 'this.idHash[i] === h', 'an id known by its hash alone'), 'hash-alone');
  ok(J(both(H)) === J([0, 1]) && J(both(Hash)) === J([0, 0]), 'an id is never known by its hash alone; CONTROL: a search that trusts the hash takes one of two for the other', { real: both(H), hash: both(Hash) });
  ok(rows.drop(1) && rows.side.size === 2 && rows.findId('S:u:une lanterne — 灯') === 2 && new H.Row(rows, 1).batchOf === uuidOf(5) && rows.uuidOf(1) === 'a record', 'a row that goes takes its own words with it and nobody else\'s');
}

// ═══ §6 75 000 ROWS ═══
console.log('— §6 75 000 rows: the longest turn of the loop');
{
  const MANY = 75000, SLICE = 4096, PARTS = 2;
  // NO STEP IS JUDGED BY A CLOCK ALONE: how long it takes says as much of the machine as of the code (25.1, 25.4 and 25.5 ms against a bound of 25, each on a full
  // machine, 2026-12-24). THE MEASURE is one piece of like work, read beside it in the same round: all the rows written in ONE turn, which is what the slices are for. HALF of it:
  // the longest step took 0.31 of it (17.6 of 56.7 ms, the suite alone, 2026-12-24), and the 25 ms it was held to before were 0.44 of it there
  // a turn's HOLD = its wall time less the time this thread stood ready and was given no CPU (a busy machine's, never the code's)
  let fd = -1; try { fd = fs.openSync('/proc/thread-self/schedstat', 'r'); } catch { /* no such file: the wall time alone */ }
  const buf = Buffer.alloc(96), waited = () => { if (fd < 0) return 0; try { return Number(buf.toString('latin1', 0, fs.readSync(fd, buf, 0, 96, 0)).split(' ')[1]) / 1e6; } catch { return 0; } };
  const hold = (fn) => { const w = waited(), t = performance.now(), out = fn(); return { ms: Math.max(0, performance.now() - t - (waited() - w)), out }; };
  const idOf = (i) => `${(Math.imul(i + 1, 0x9e3779b1) >>> 0).toString(16).padStart(8, '0')}-0000-4000-8000-${i.toString(16).padStart(12, '0')}`;   // as spread as the CLI's own
  const cards = Array.from({ length: MANY }, (_, i) => { const role = i % 9 === 0 ? 'user' : i % 3 === 0 ? 'tool' : 'assistant'; return { id: role === 'user' ? `S:u:${idOf(i)}` : role === 'tool' ? `S:t:toolu_01${String(i).padStart(22, 'A')}` : `S:m:msg_01${String(i).padStart(22, 'B')}.0`, role, uuid: role === 'tool' ? null : idOf(i) }; });
  const owes = (i) => i % 1000 === 500;   // the cards a long day still waits for
  const best = {}, note = (k, ms) => { best[k] = Math.min(k in best ? best[k] : Infinity, ms); };
  let bytes = 0, right = true, piece = Infinity;
  for (let round = 0; round < 3; round++) {   // the best of three: what the code costs, not what the machine was doing
    const rows = new H.HistoryRows({ lead: 'S:' }), owed = new Map(cards.filter((_, i) => owes(i)).map((c) => [c.id, { ...c }]));
    const whole = new H.HistoryRows({ lead: 'S:' }); piece = Math.min(piece, hold(() => { for (let i = 0; i < MANY; i++) whole.stage(cards[i], i, { owed: owes(i) }); }).ms);
    let slice = 0;
    for (let a = 0; a < MANY; a += SLICE) slice = Math.max(slice, hold(() => { for (let i = a; i < Math.min(MANY, a + SLICE); i++) rows.stage(cards[i], i, { owed: owes(i) }); }).ms);
    note(`writing them, ${SLICE} a turn`, slice);
    note('showing them', hold(() => rows.commit()).ms);
    const held = new H.Held(rows, [], owed), cut = { targetUuid: idOf(9) };
    const asked = hold(() => H.cutOver(held, cut)), struck = hold(() => H.cutOver(held, cut, { strike: 'rollback' }));
    note('asking for a cut of nearly all', asked.ms); note('making it', struck.ms);
    const page = cards.slice(MANY - 200).map((m, i) => ({ ...m, ...(i % 10 === 5 ? { id: `S:p${i}`, uuid: uuidOf(i) } : {}) })), marked = hold(() => H.strikePage(held, page));
    note('marking a page of 200', marked.ms);
    note('looking for a record nobody has', hold(() => held.find({ uuid: uuidOf(7) })).ms); note('…and for a card', hold(() => held.find({ id: 'S:u:nobody' })).ms);
    const goes = hold(() => rows.goesFrom(0)), of = whole.commit() && hold(() => whole.goesFrom(9)); note('counting what a press takes', of.ms); note('finding one card by its id', hold(() => rows.card(cards[MANY - 1].id)).ms);
    right = right && goes.out.count === 9 && of.out.count === MANY - 9;
    note('one row that goes', hold(() => rows.drop(10)).ms);
    right = right && asked.out.taken === MANY - 9 && struck.out.taken === MANY - 9 && struck.out.ids.length === owed.size && owed.size === 75 && marked.out.marked.length === 200 && !marked.out.unsure.length && rows.n === MANY - 1;
    bytes = rows.bytes() / MANY;
  }
  if (fd >= 0) fs.closeSync(fd);
  const longest = Object.entries(best).sort((a, b) => b[1] - a[1])[0], most = piece / PARTS;
  ok(right, `${MANY} rows: all but nine are taken back, the 75 cards owed among them; a page of 200 is marked whole, twenty of them by where they stand; one row goes`);
  ok(Object.values(best).every((ms) => ms <= most), `the longest turn of the loop is ${longest[1].toFixed(1)} ms (${longest[0]}), held to half of what the rows take written in one turn (${piece.toFixed(1)} ms): ${Object.entries(best).map(([k, ms]) => `${k} ${ms.toFixed(1)}`).join(' · ')}`, best);
  const stop = Math.ceil(most * 1.5) + 5, still = hold(() => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, stop)).ms;
  ok(still > most, `CONTROL: a step that stands still for ${stop} ms is over it by the same measure (${still.toFixed(1)} ms)`);
  ok(H.ROW_BYTES === 44 && bytes < 120, `a row costs ${bytes.toFixed(0)} bytes, its id and the room to grow in it (${H.ROW_BYTES} in columns)`, bytes);
}

// ═══ §7 WHO LOADS IT ═══
console.log('— §7 who loads it: the step that lets cards go, and the two halves of the rows above a list');
{
  const PRODUCT = trackedFiles(REPO, 'src', 'server.js', 'data/bin').filter((f) => /\.(m?js|cjs)$/.test(f) || /^data\/bin\/[^.]+$/.test(f));
  const loads = (t) => t.split('\n').some((l) => /\b(?:require|import|from)\b/.test(l) && /\/history-rows(?:\.js)?['"`)]/.test(l));
  const users = PRODUCT.filter((f) => f !== 'src/history-rows.js' && loads(src(f)));
  ok(J(users.sort()) === J(['src/server/history-floor.js', 'src/server/short-load.js', 'src/walk-rows.js']) && PRODUCT.length > 300 && loads("const H = require('./history-rows.js');") && loads("import H from '../src/history-rows.js'"), `src/server/history-floor.js, src/server/short-load.js and src/walk-rows.js alone load src/history-rows.js (${PRODUCT.length} files read; the two spellings of a load are caught by the same reading): the manager and the pass, which a paired machine's agent carries too, and the doors ask the rows themselves`, users);
}
report();
