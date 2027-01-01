#!/usr/bin/env node
// test-record-state.mjs — FAST (PURE): WHERE THE MAKER OF A CONVERSATION's RECORD GOES ON (src/record-state.js; row B-333c). A normalizer that stopped at a turn's end and one that was laid back there give the same cards from then on.
//   ① every field of a normalizer has its word: by what it holds after a long conversation, and by every place in its two files that writes one
//   ② made-up conversations, stopped at every turn's end, and going on from stop to stop: the rows are those of a whole reading, each by its name, its turn and its digest
//   ③ what the state no longer knows is asked of the record: a name given before, a call whose result comes hundreds of cards later; an open question answered long after
import './scratch.mjs';
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { talk } from './lib/acp-talk.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const REL = 'src/record-state.js', S = require(path.join(REPO, REL)), F = require(path.join(REPO, 'src/record-form.js')), { AcpMessageManager } = require(path.join(REPO, 'src/acp-message-manager.js'));
const MC = mutantCopies('record-state', REPO), copy = (from, to, tag) => MC.load(REL, anchored(read(REL), from, to, tag), tag), SID = 'r';

const rowOf = (c) => F.rowOf(c, { sessionId: SID }), face = (r) => `${r.name} ${r.turn} ${r.rev}`, whole = (recs) => { const mm = new AcpMessageManager(SID); mm.convertHistory(recs); return mm.messages.map(rowOf); };
/** as the maker does it: the rows that stand, a state (null: the beginning) and the records behind it → the rows then, and the state at the last turn's end among them */
function goOn({ rows, state, base }, recs, { C = S, last = true, each = null } = {}) {
  const mm = new AcpMessageManager(SID), above = rows.slice(0, base), names = new Set(above.map((r) => r.name)), has = (n) => names.has(n), ends = recs.reduce((k, r, i) => (r.kind === 'prompt_end' ? i : k), -1); let at = new Map(), stop = null, laid = 0;
  if (state) at = C.layBack(mm, JSON.parse(state), { has }); else mm._leftRows = { findId: () => -1 };
  const place = () => { let ord = base; for (const c of mm.messages) if (!at.has(c)) at.set(c, null); for (const c of mm.messages) if (at.get(c) === null || at.get(c) >= base) at.set(c, ord++); };
  for (const [i, r] of recs.entries()) {
    for (const id of C.wants(mm, r)) { const ord = above.findIndex((x) => x.native === id); if (ord >= 0) { C.layCard(mm, F.cardOf(above[ord], { sessionId: SID }), at, ord); laid++; } }
    mm._feedRecord(r, false);
    if (last && r.kind === 'prompt_end' && (each || i > ends - 9) && C.mayStop(mm)) { place(); stop = { i: i + 1, state: J(C.stateOf(mm, { ordOf: (c) => at.get(c) })), rows: snap() }; if (each) each(stop); }
  }
  function snap() { const out = above.slice(); for (const c of mm.messages) out[at.get(c)] = rowOf(c); return out; }
  mm._finishHistory(); place();
  return { rows: snap(), stop, laid };
}
const NONE = { rows: [], state: null, base: 0 };
/** where two readings part → null | the first place and both faces */
const parted = (a, b) => { const x = a.map(face), y = b.map(face), i = x.findIndex((f, k) => f !== y[k]); return i >= 0 || x.length !== y.length ? { at: i, of: [x.length, y.length], got: x[i], want: y[i] } : null; };
/** one conversation: stopped at every turn's end once, and gone on with from each; and in portions, each from the stop of the one before → the first difference */
function runs(recs, C = S) {
  const want = whole(recs), out = { stops: 0, first: null, size: 0 };
  goOn(NONE, recs, { C, each: (s) => { out.stops++; if (!out.first) out.first = parted(goOn({ rows: s.rows, state: s.state, base: s.rows.length }, recs.slice(s.i), { C, last: false }).rows, want); } });
  let from = 0, had = NONE, rows = [];
  for (let to = 37; from < recs.length && !out.first; to += 37) { const g = goOn(had, recs.slice(from, to), { C }); rows = g.rows; if (g.stop) { from += g.stop.i; had = { rows: g.stop.rows, state: g.stop.state, base: g.stop.rows.length }; } if (to >= recs.length + 37) break; }
  return { ...out, first: out.first || parted(rows, want) };
}

console.log('① EVERY FIELD HAS ITS WORD');
{
  const words = S.WORDS.AcpMessageManager, mm = new AcpMessageManager(SID); mm.convertHistory(talk(7, 60)); mm.injectPeerCard({ fromName: 'Ada', text: 'the tide is in' });
  const cls = read('src/acp-message-manager.js'), own = cls.slice(cls.indexOf('class AcpMessageManager'), cls.indexOf('class AcpSessionMessages')), written = (t) => [...t.matchAll(/this\.([A-Za-z_]\w*)\s*(?:=[^=>]|\+=|-=|\+\+|--)/g)].map((m) => m[1]);
  const lacks = [...new Set([...Object.keys(mm), ...written(own), ...written(read('src/message-window.js'))])].filter((k) => !words.has(k));
  ok(!lacks.length && words.size > 60, `each of the ${words.size} fields that the reader and its list hold, or write, is in the table`, lacks);
  mm._newThing = 1; ok(Object.keys(mm).filter((k) => !words.has(k)).join() === '_newThing', 'RED (a field of tomorrow): named', null);
}

console.log('② FROM ANY STOP');
{
  const got = [1, 2, 3, 4, 5, 6].map((seed) => runs(talk(seed, 30))), stops = got.reduce((n, g) => n + g.stops, 0);
  ok(got.every((g) => !g.first) && stops > 100, `six conversations, stopped at ${stops} ends of turns: whoever goes on from there gives the rows of a whole reading, also from stop to stop in portions`, got.find((g) => g.first));
  const LONG = talk(11, 400), w = whole(LONG), at = LONG.map((r, i) => [r, i]).filter(([r]) => r.kind === 'prompt_end').map(([, i]) => i), far = at[Math.floor(at.length * 0.9)], a = goOn(NONE, LONG.slice(0, far + 1));
  const rest = goOn({ rows: a.stop.rows, state: a.stop.state, base: a.stop.rows.length }, LONG.slice(a.stop.i), { last: false });
  ok(!parted(rest.rows, w) && w.length > 1000 && a.stop.state.length < 400000, `one of ${w.length} cards: the state near its end is ${Math.round(a.stop.state.length / 1024)} KiB`, { parted: parted(rest.rows, w), size: a.stop.state.length });
  const early = goOn(NONE, LONG.slice(0, at[150] + 1)).stop.state.length; ok(a.stop.state.length < 2 * early, '…and does not grow with the conversation', { early, late: a.stop.state.length });
}

console.log('③ WHAT IT NO LONGER KNOWS');
{
  // the same words in turn 3 and four hundred turns later; a result behind three hundred cards; a question that is answered at the very end
  const T = talk(21, 330), n = (k) => `abcdefgh.${10000 + k}`, ts = '2027-01-02T00:00:00.000Z', first = T.findIndex((r) => r.kind === 'prompt_end'), GO = { type: 'acp', kind: 'user', content: [{ type: 'text', text: 'carry on, please' }] };
  const call = { ts: T[first].ts, type: 'acp', kind: 'update', update: { sessionUpdate: 'tool_call', toolCallId: 'far', kind: 'execute', title: 'far', status: 'completed', rawInput: { command: 'far' }, rawOutput: 'begun' } }, ask = { ts: T[first].ts, type: 'acp', kind: 'permission_request', requestId: 'q-far', toolCall: { toolCallId: 'asked', kind: 'execute', title: 'ask', rawInput: { command: 'rm' } }, options: [{ optionId: 'y', name: 'Allow', kind: 'allow_once' }] };
  const recs = [...T.slice(0, first), { ...GO, ts, msgId: undefined }, call, ask, ...T.slice(first), { ...GO, ts, n: n(1) }, { ts, type: 'acp', kind: 'prompt_start', promptId: 'z', n: n(2) }, { ts, type: 'acp', kind: 'update', update: { sessionUpdate: 'tool_call_update', toolCallId: 'far', status: 'completed', rawOutput: 'all of it' }, n: n(3) }, { ts, type: 'acp', kind: 'permission_resolved', requestId: 'q-far', outcome: 'selected', optionId: 'y', n: n(4) }, { ts, type: 'acp', kind: 'prompt_end', promptId: 'z', stopReason: 'end_turn', n: n(5) }];
  const cut = recs.length - 5, want = whole(recs), go = (C) => { const a = goOn(NONE, recs.slice(0, cut), { C }); return { ...goOn({ rows: a.stop.rows, state: a.stop.state, base: a.stop.rows.length }, recs.slice(a.stop.i), { C, last: false }), kept: JSON.parse(a.stop.state).cards.length }; };
  const g = go(S), named = want.filter((r) => r.body.includes('carry on, please')).map((r) => r.name);
  ok(!parted(g.rows, want) && g.laid === 1 && named.length === 2 && named[1] === `${named[0]}.1` && want.length > 700, 'the same words again have the next name, a late result finds its card, and a question from the beginning takes its answer', { parted: parted(g.rows, want), laid: g.laid, named });
  const NAMES = go(copy("(has(String(id).startsWith(pre) ? String(id).slice(pre.length) : String(id)) ? 0 : -1)", '-1', 'no name is asked for')), BLIND = go(copy('return [...new Set(R.speaksOf(rec).filter(', 'return [...new Set([].filter(', 'nothing is wanted')), CLOSED = go(copy('i >= from || goes(c)', 'i >= from', 'the newest alone'));
  ok(NAMES.rows.filter((r) => r.name === named[0]).length === 2, 'RED (a name given before is not asked for): two cards have one name', null);
  ok(BLIND.rows.length === want.length + 1, 'RED (the card is not asked for): the late result is a card of its own', { n: BLIND.rows.length, want: want.length });
  ok(!!parted(CLOSED.rows, want) && CLOSED.kept < g.kept, 'RED (the newest cards alone go with a state): the question stands open for good', parted(CLOSED.rows, want));
}
report();
