#!/usr/bin/env node
// test-acp-whole-read — ONE CLOCK OVER A WHOLE READ (lane hub-loop-stalls, 主开发 r15604 / r15617). The whole history of a conversation
// whose ACP store keeps a head (OpenCode, any harness on src/harnesses/acp.js) is that head's pages and its output ring
// (src/server/journal-head.js wholeText), parsed on the hub's loop in slices of 20 ms (src/acp-message-manager.js _wholeAsync). The slices'
// clock was begun anew at each page, and a page mostly parses in less than a slice, so it never came due and the whole head ran in ONE turn
// of the loop. Now one clock runs over the whole read, every record goes straight into the one list, and a turn of the loop stands before
// the first record (the turn that brought the text joined it) and after the last. Antigravity's store keeps no head today: its ring is
// parsed where it is asked, and no leg here is about it.
// NO TIME IS JUDGED: the clock the product reads is a COUNTED one, a millisecond a record parsed, and the loop is watched by a beat of its
// own (setImmediate), which runs once a turn, before the reader's next slice. A slice is 20 ms, so 20 records.
//   ① THE BOUND: forty pages of 15 records and a ring of 15 — no turn parses more than a slice; the turn that answers has parsed nothing;
//      every record once, in order. REDS: the release's clock a page (all of it in one turn); no turn before the first record (the join's
//      cost and a slice together); no turn after the last (the answer's turn has a slice behind it).
//   ② NOBODY SEES THE LIST BEING BUILT: at each new turn the reader holds no list, and a synchronous raw() at one answers the ring alone, a
//      list of its own that never grows. RED: the list handed over while it is built. A page asked through the history service at a turn
//      joins the read. RED: no joining, a second read of the same conversation.
//   ③ WHAT ARRIVES LIVE DURING THE READ LANDS AFTER IT, IN ITS ORDER, ONCE: three records written at each turn, the ring trimmed twice (in the
//      middle, once past what the read had taken; then at the first turn and at the last), over a real kept head; then the real rebuild with
//      one more record while it converts. REDS: the snapshot taken at the read's end (what came during it is lost) and none at all (the ring
//      is drawn twice). The ring cut past what a read keeps for its fold: the reader says «not loaded». RED: a hole said nowhere.
//   ④ A READ NOBODY WANTS ANY MORE ENDS CLEANLY: the socket gone, the conversation ended, or another one in its place while the read stands
//      at a turn (its first, one in its middle, its last; once over a real kept head) — nothing more parsed, no list, its count and its kept
//      cuts given back at once, and the next ask reads anew, whole; a status ask casts no word. REDS: the word not asked, at any turn, at the
//      first, at the last; a status ask's word heard; the dropped read remembered; its count kept. A throw at a turn gives the count back
//      once. REDS: never, twice. A second ask of the same reader joins the read and keeps it alive when the first is gone. REDS: only the
//      first ask's word heard; no joining.
// Run: node scripts/test-acp-whole-read.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const ACPM = require(path.join(REPO, 'src/acp-message-manager.js'));
const HD = require(path.join(REPO, 'src/server/journal-head.js'));
const NORM = require(path.join(REPO, 'src/normalizers.js'));
const TS = require(path.join(REPO, 'src/transcript-service.js'));
const { readOffLoop } = require(path.join(REPO, 'src/attach-read.js'));
const { ok, report } = checker();

const ROOT = scratch('acp-whole-read');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const dirOf = (tag) => { const d = path.join(ROOT, tag); fs.mkdirSync(d, { recursive: true }); return d; };

// a red = the reader's own file with ONE edit (outside the tree, its requires the original's)
const MC = mutantCopies('acp-whole-read', REPO);
const SRC = fs.readFileSync(path.join(REPO, 'src/acp-message-manager.js'), 'utf8');
const red = (from, to, tag) => MC.load('src/acp-message-manager.js', anchored(SRC, from, to, tag), tag);

// ── the records: a reply each, numbered from 1 ──
const SLICE = 20;                 // the product's slice, in ms: here in records
const PAGES = 40, PER = 15;       // each page under a slice — the shape the clock a page never saw
const HEAD = PAGES * PER, ALL = HEAD + PER;
const SID = 'a1b2c3d4-e5f6-4a7b-8c9d-0123456789ab', T0 = Date.UTC(2026, 11, 22, 12, 0, 0);
const recOf = (n) => ({ ts: new Date(T0 + n * 1000).toISOString(), type: 'acp', kind: 'update', sessionId: SID, update: { sessionUpdate: 'agent_message_chunk', messageId: 'm-' + n, content: { type: 'text', text: `rec ${n}.` } } });
const range = (a, b) => { let t = ''; for (let n = a; n <= b; n++) t += JSON.stringify(recOf(n)) + '\n'; return t; };
const numbersOf = (list) => (list || []).map((r) => Number((/rec (\d+)\./.exec(JSON.stringify(r)) || [])[1]));
const upTo = (n, from = 1) => Array.from({ length: n - from + 1 }, (_, i) => from + i);
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const said = (a) => `${a.length} records${a.length ? `, ${a[0]} to ${a[a.length - 1]}` : ''}`;
const PARTS = Array.from({ length: PAGES }, (_, p) => range(p * PER + 1, (p + 1) * PER)), RING = range(HEAD + 1, ALL);
const taken = () => ({ parts: PARTS, ring: RING, snapshot: RING });   // what src/server/journal-head.js wholeText hands the reader
const chatOf = (ring = RING) => ({ backend: 'opencode', mode: 'chat', buffer: ring });
const turn = () => new Promise((r) => setImmediate(r));

/** ONE SCENE UNDER THE COUNTED CLOCK: `run(C)` while a beat stands in every turn of the loop, in front of the reader's next slice; each record
 *  parsed moves the clock by one. `atTurn(C)` acts at the beat. → C: runs (the ms between two beats), longest, parsed, out */
async function counted(run, atTurn = null) {
  const C = { ms: 0, parsed: 0, runs: [], mark: 0, on: true, err: null, answerTurn: 0 };
  const parse = JSON.parse;
  JSON.parse = function (...a) { C.ms++; C.parsed++; return parse.apply(this, a); };
  Object.defineProperty(performance, 'now', { configurable: true, writable: true, value: () => C.ms });
  const beat = () => {
    if (!C.on) return;
    C.runs.push(C.ms - C.mark);
    if (atTurn) { try { atTurn(C); } catch (e) { C.err = C.err || e; } }
    C.mark = C.ms; setImmediate(beat);
  };
  setImmediate(beat);
  try { C.out = await run(C); } finally { C.on = false; JSON.parse = parse; delete performance.now; }
  if (C.err) throw C.err;
  C.longest = Math.max(C.answerTurn, ...C.runs);
  return C;
}

// ── ① THE BOUND ──
{
  const JOIN = SLICE - 1;   // the join of the parts costs the turn that brings them just under a slice
  const read = async (M) => {
    const C = await counted(async (c) => {
      const r = new M.AcpSessionMessages(chatOf(), 'whole-bound', { wholeRead: async () => { await turn(); c.ms += JOIN; return taken(); } });
      const list = await r.rawAsync();
      c.answerTurn = c.ms - c.mark;   // what the turn that answers had parsed before it answered
      return { numbers: numbersOf(list), notLoaded: r.notLoaded || null };
    });
    return { longest: C.longest, answerTurn: C.answerTurn, turns: C.runs.filter((n) => n > 0).length, numbers: C.out.numbers, notLoaded: C.out.notLoaded };
  };
  const words = (r) => `the longest turn ${r.longest} records, the answer's own ${r.answerTurn}, ${r.turns} turns with work, ${said(r.numbers)}`;
  const B = await read(ACPM);
  ok(B.longest <= SLICE && B.answerTurn === 0 && same(B.numbers, upTo(ALL)) && B.notLoaded === null,
    `① a whole read of ${PAGES} pages of ${PER} records and a ring: no turn of the loop parses more than a slice of ${SLICE}, the turn that answers has parsed nothing, every record once and in order (${words(B)})`, words(B));
  const direct = numbersOf(ACPM.parseAcpBufferRecords(PARTS.join('') + RING));
  ok(same(B.numbers, direct), `① …the same records as one parse of the whole text (${said(direct)})`, said(direct));
  const page = await read(red('parseInto(all, text, clock, wanted)', 'parseInto(all, text, sliceClock(), wanted)', 'whole-page-clock'));
  ok(page.longest >= ALL && same(page.numbers, upTo(ALL)), `① RED (the release's clock, begun anew at each page): the whole head in one turn (${words(page)})`, words(page));
  const first = await read(red("clock = sliceClock();\n      await clock.turn(); if (!wanted()) return this._drop();\n", 'clock = sliceClock();\n', 'whole-no-first-turn'));
  ok(first.longest > SLICE, `① RED (no turn before the first record): the join's cost and a slice in one turn (${words(first)})`, words(first));
  const last = await read(red('await clock.turn(); if (!wanted()) return this._drop();\n      this._wants = null;', 'this._wants = null;', 'whole-no-last-turn'));
  ok(last.answerTurn > 0, `① RED (no turn after the last record): the turn that answers has parsed ${last.answerTurn} records before it (${words(last)})`, words(last));
}

// ── ② NOBODY SEES THE LIST BEING BUILT ──
{
  const look = async (M) => {
    const S = { turns: 0, half: [], mid: null, midN: 0 };
    const C = await counted(async (c) => {
      const r = c.reader = new M.AcpSessionMessages(chatOf(), 'whole-half', { wholeRead: async () => taken() });
      const list = await r.rawAsync(); c.done = true;
      return { whole: numbersOf(list), after: numbersOf(r.raw()), own: list !== S.mid, notLoaded: r.notLoaded || null };
    }, (c) => {
      if (!c.reader || !c.parsed || c.done || S.mid) return;
      S.turns++;
      const u = c.reader.unfolded(); if (u !== null) S.half.push(u.length);
      if (c.parsed >= ALL / 2) { S.mid = c.reader.raw(); S.midN = S.mid.length; }   // a synchronous door in the middle of the read (a status, a list's row)
    });
    return { turns: S.turns, half: S.half, midN: S.midN, midAfter: S.mid ? S.mid.length : -1, mid: numbersOf(S.mid), ...C.out };
  };
  const words = (r) => JSON.stringify({ turns: r.turns, half: r.half.slice(0, 4), midN: r.midN, midAfter: r.midAfter, whole: said(r.whole), after: said(r.after), own: r.own, notLoaded: r.notLoaded });
  const L = await look(ACPM);
  ok(L.turns >= 10 && L.half.length === 0, `② at each of the ${L.turns} turns looked at the reader holds no list`, words(L));
  ok(same(L.mid, upTo(ALL, HEAD + 1)) && L.midAfter === L.midN && L.own && same(L.whole, upTo(ALL)) && same(L.after, upTo(ALL)) && L.notLoaded === null,
    `② a synchronous raw() at a turn answers the ring alone (${said(L.mid)}), a list of its own that never grows; the read then answers whole (${said(L.whole)})`, words(L));
  const H = await look(red('all = [], clock = sliceClock();', 'all = (this._all = []), clock = sliceClock();', 'whole-half-list'));
  ok(H.half.length > 0 && H.midAfter > H.midN, `② RED (the list handed over while it is built): a half-made list met at ${H.half.length} turns, and the one handed out grew from ${H.midN} to ${H.midAfter}`, words(H));

  // a page of the history, asked while the read of the same conversation stands at a turn
  const TSRC = fs.readFileSync(path.join(REPO, 'src/transcript-service.js'), 'utf8');
  const noFlight = MC.load('src/transcript-service.js', anchored(TSRC, '    const flying = flights.get(fk);', '    const flying = null;   // RED: no flight', 'whole-no-flight'), 'whole-no-flight');
  const pages = async (T) => {
    let reads = 0, second = null; const at = [];
    const svc = T.createTranscriptService({ activeSessions: new Map(), hosts: null, createSessionMessages: () => new ACPM.AcpSessionMessages(chatOf(), 'whole-page', { wholeRead: async () => { reads++; return taken(); } }) });
    const C = await counted(async (c) => {
      const ask = () => svc.page({ backend: 'opencode', sessionId: 'whole-page', cwd: '/srv/stand-in' }, { offset: 0, limit: 5 }).then((v) => { at.push(c.parsed); return v; });
      c.ask = ask;
      const a = await ask(), b = second ? await second : null;
      return [a, b].map((v) => (v ? { total: v.total, first: numbersOf(v.messages)[0], notLoaded: v.notLoaded || null } : null));
    }, (c) => { if (c.ask && !second && c.parsed >= ALL / 2) second = c.ask(); });
    return { reads, at, out: C.out };
  };
  const whole = NORM.createMessageManager('opencode', 'whole-direct', {}); await whole.convertHistoryAsync(ACPM.parseAcpBufferRecords(PARTS.join('') + RING));
  const P = await pages(TS), PR = await pages(noFlight);
  ok(P.reads === 1 && P.at.length === 2 && P.at.every((n) => n >= ALL) && P.out.every((v) => v && v.total === whole.total && v.first === 1 && v.notLoaded === null),
    `② a page asked while the read stands at a turn joins it: one read, both answered with the whole history (${whole.total} cards) and neither before its last record`, JSON.stringify(P));
  ok(PR.reads === 2, `② RED (no joining): the same conversation read ${PR.reads} times at once`, JSON.stringify(PR));
}

// ── ③ WHAT ARRIVES LIVE DURING THE READ ──
{
  const syncWriter = () => ({ dirty(file, o) { const p = o.produce(); if (p && p.append) { fs.appendFileSync(file, p.append, { mode: o.mode }); o.onWritten(true, null); } }, durable: async () => true, forget() { } });
  // `trim(at)` → how many of the ring's first records are cut at this turn (0: none); `at` = { turn (1: before the first record), last (after the last) }
  const live = async (M, tag, trim = () => 0) => {
    const sid = `sess-${tag}`, dir = dirOf(tag), opts = { buffersDir: dir, writer: syncWriter(), log() { } };
    const s = { ...chatOf(''), _normalizer: NORM.createMessageManager('opencode', sid, {}) };
    HD.keepCut(s, sid, range(1, 60), opts); HD.keepCut(s, sid, range(61, 120), opts); await s._headChain;   // the head: 120 records on disk
    s.buffer = range(121, 150);
    let n = 150, turns = 0; const cuts = [];
    const write = () => { n++; s.buffer += JSON.stringify(recOf(n)) + '\n'; NORM.feedLive(s, recOf(n)); };   // the stream: the ring and the live cards, as src/server/stdout/acp-events.js feeds both
    const trimRing = (k) => { let c = 0; for (let i = 0; i < k; i++) c = s.buffer.indexOf('\n', c) + 1; cuts.push(k); HD.keepCut(s, sid, s.buffer.slice(0, c), opts); s.buffer = s.buffer.slice(c); };
    const C = await counted(async (c) => {
      const r = new M.AcpSessionMessages(s, sid, { buffersDir: dir, wholeRead: async () => { const got = await HD.wholeText(s, sid, { buffersDir: dir }); c.reading = true; c.base = c.parsed; return got; } });
      await r.rawAsync(); c.reading = false;
      const during = n, records = r.raw(), numbers = numbersOf(records);
      const rebuilt = NORM.rebuildHistory(s, sid, records, {}); write(); await rebuilt;   // one more while it converts
      return { during, numbers, notLoaded: r.notLoaded || null, cards: numbersOf(s._normalizer.messages).filter((x) => x > 0), loaded: s._historyLoaded === true, count: s._wholeReads || 0, kept: s._cutsWhileRead || null };
    }, (c) => {
      if (!c.reading) return;
      turns++;
      for (let i = 0; i < 3; i++) write();
      const k = trim({ turn: turns, last: c.parsed - c.base === 150 });
      if (k) trimRing(k);
    });
    return { turns, cuts, ...C.out };
  };
  const words = (r) => JSON.stringify({ turns: r.turns, cuts: r.cuts, during: r.during, read: said(r.numbers), cards: said(r.cards), notLoaded: r.notLoaded, loaded: r.loaded, count: r.count });
  const clean = (r) => r.turns >= 6 && r.during > 150 && same(r.numbers, upTo(r.during)) && same(r.cards, upTo(r.during + 1)) && r.notLoaded === null && r.loaded && r.count === 0 && r.kept === null;
  const A = await live(ACPM, 'whole-live'), T = await live(ACPM, 'whole-live-trim', ({ turn: t }) => (t === 3 || t === 6 ? 20 : 0));   // the second goes past the 30 records the read had taken
  const E = await live(ACPM, 'whole-live-ends', ({ turn: t, last }) => (t === 1 ? 20 : last ? 15 : 0));   // before the first record; after the last, past the 30
  ok(clean(A), `③ ${A.during - 150} records written over the read's ${A.turns} turns land after it, in their order, once — in the read and in the rebuilt cards, with the one written while it converts (${said(A.cards)})`, words(A));
  ok(T.cuts.length === 2 && clean(T), `③ …and with the ring trimmed twice during the read, once past what it had taken (${said(T.cards)})`, words(T));
  ok(E.cuts.length === 2 && clean(E), `③ …and with the ring trimmed at the read's first turn and at its last (${said(E.cards)})`, words(E));
  const lost = await live(red('this._snapRing = got.snapshot;', "this._snapRing = String(s.buffer || '');", 'whole-late-snapshot'), 'whole-live-lost');
  ok(same(lost.numbers, upTo(150)) && lost.during > 150, `③ RED (the snapshot taken at the read's end): the ${lost.during - 150} records of its turns are in no history (${said(lost.numbers)})`, words(lost));
  const twice = await live(red('this._snapRing = got.snapshot;', "this._snapRing = '';", 'whole-no-snapshot'), 'whole-live-twice');
  ok(twice.numbers.length > twice.during, `③ RED (no snapshot): the ring is drawn twice (${twice.numbers.length} records for ${twice.during})`, words(twice));

  // the cuts a read keeps for its fold have a bound (journal-head RING_BOUND, the oldest let go): past it while the read stands at a turn, the
  // tail is not known — the reader says so, the page asks again; never a history with a hole that calls itself loaded
  const past = async (M, tag) => {
    const sid = `sess-${tag}`, dir = dirOf(tag), opts = { buffersDir: dir, writer: syncWriter(), log() { } }, s = chatOf(range(1, 150));
    const long = (n) => { const r = recOf(n); r.update.content.text += 'x'.repeat(Math.ceil(HD.RING_BOUND * 0.6)); return JSON.stringify(r) + '\n'; };
    let cut = false;
    const C = await counted(async (c) => {
      const r = new M.AcpSessionMessages(s, sid, { buffersDir: dir, wholeRead: async () => { const got = await HD.wholeText(s, sid, { buffersDir: dir }); c.reading = true; return got; } });
      await r.rawAsync(); c.reading = false;
      const numbers = numbersOf(r.raw());
      return { numbers, says: [r.notLoaded || null, r.notLoadedWhy || null], count: s._wholeReads || 0, kept: s._cutsWhileRead || null };
    }, (c) => {
      if (!c.reading || cut || c.parsed < 60) return;
      cut = true;
      for (const n of [151, 152]) { HD.keepCut(s, sid, s.buffer + long(n), opts); s.buffer = ''; }   // two cuts, together past the bound: the first is let go
      s.buffer = range(153, 155);
    });
    return { cut, ...C.out };
  };
  const pastWords = (r) => JSON.stringify({ ...r, numbers: said(r.numbers) });
  const Q = await past(ACPM, 'whole-past-bound');
  ok(Q.cut && Q.says[0] === 'transcript_reader_restarting' && Q.says[1] === 'ring-moved' && Q.count === 0 && Q.kept === null, '③ the ring cut past what a read keeps while it stands at a turn: the reader says «not loaded» by its own word, its count given back', pastWords(Q));
  const QR = await past(red("if (tail === null) { this.notLoaded = 'transcript_reader_restarting'; this.notLoadedWhy = 'ring-moved'; return; }", 'if (tail === null) return;', 'whole-past-silent'), 'whole-past-silent');
  ok(QR.says[0] === null && !same(QR.numbers, upTo(155)), `③ RED (the word left out): a history with a hole calls itself loaded (${said(QR.numbers)})`, pastWords(QR));
}

// ── ④ A READ NOBODY WANTS ANY MORE ──
{
  const syncWriter = { dirty(file, o) { const p = o.produce(); if (p && p.append) { fs.appendFileSync(file, p.append, { mode: o.mode }); o.onWritten(true, null); } }, durable: async () => true, forget() { } };
  const OPEN = 1, CLOSED = 3;
  // through the attach's own door (src/attach-read.js), with the word the attach hands it (src/ws-handler.js: the socket open, this session still the conversation's)
  // `at`: the beat it goes at — in the middle, the first after the text came (nothing parsed), the last (every record parsed, the answer not given);
  // `real`: the text by the hub's own road over a kept head on disk; `status`: a status ask of the same reader in that beat
  const gone = async (M, how, tag, { at = 'middle', real = false, status = false } = {}) => {
    const sid = `sess-${tag}`, dir = dirOf(tag), s = chatOf(real ? '' : RING), sessions = new Map([[sid, s]]), ws = { readyState: OPEN }, opts = { buffersDir: dir, writer: syncWriter, log() { } };
    let reads = 0, goneAt = -1;
    if (real) { HD.keepCut(s, sid, range(1, 300), opts); HD.keepCut(s, sid, range(301, HEAD), opts); await s._headChain; s.buffer = RING; }
    const C = await counted(async (c) => {
      const r = c.reader = new M.AcpSessionMessages(s, sid, { buffersDir: dir, wholeRead: async () => { reads++; const got = real ? await HD.wholeText(s, sid, { buffersDir: dir }) : taken(); if (!c.brought) { c.brought = true; c.parsed = 0; } return got; } });
      await readOffLoop(r, { label: sid, wanted: () => ws.readyState === OPEN && sessions.get(sid) === s });
      const o = { goneAt, after: c.parsed - goneAt, list: r.unfolded() !== null, count: s._wholeReads || 0, kept: s._cutsWhileRead || null };
      c.done = true;
      const late = r.raw(); o.late = late.length; o.why = [r.notLoaded || null, r.notLoadedWhy || null];   // a synchronous door after the drop
      ws.readyState = OPEN; sessions.set(sid, s);
      await readOffLoop(r, { label: sid, wanted: () => ws.readyState === OPEN && sessions.get(sid) === s });   // the conversation asked again
      o.again = numbersOf(r.raw()); o.againSays = r.notLoaded || null; o.reads = reads; o.countAfter = s._wholeReads || 0;
      return o;
    }, (c) => {
      if (c.done || goneAt >= 0 || !c.brought || c.parsed < { first: 0, middle: ALL / 4, last: ALL }[at]) return;
      goneAt = c.parsed;
      HD.keepCut(s, sid, range(HEAD + 1, HEAD + 5), opts); s.buffer = range(HEAD + 6, ALL);   // a trim while it reads: kept for its fold
      if (!(s._cutsWhileRead && s._cutsWhileRead.length === 1)) throw new Error('the scene did not form: the trim was not kept for the read');
      if (status) c.reader.rawAsync({ statusOnly: true });
      if (how === 'the socket gone') ws.readyState = CLOSED;
      else if (how === 'the conversation ended') sessions.delete(sid);
      else sessions.set(sid, chatOf());
    });
    return C.out;
  };
  const words = (r) => JSON.stringify({ ...r, again: said(r.again) });
  const AT = { first: [0, 0], middle: [ALL / 4, ALL - 1], last: [ALL, ALL] };   // how many records stand parsed at each of the three beats
  for (const [how, tag, o] of [
    ['the socket gone', 'whole-gone', { status: true }], ['the conversation ended', 'whole-ended', {}], ['another session in its place', 'whole-replaced', {}],
    ['the socket gone', 'whole-gone-first', { at: 'first' }], ['the socket gone', 'whole-gone-last', { at: 'last' }], ['the socket gone', 'whole-gone-real', { real: true }],
  ]) {
    const G = await gone(ACPM, how, tag, o), at = o.at || 'middle';
    const where = `${{ first: 'at the first turn, before a record', middle: 'at a turn in its middle', last: 'at its last turn, before the answer' }[at]}${o.real ? ', the text from a kept head on disk' : ''}${o.status ? ', a status ask beside it casting no word' : ''}`;
    ok(G.goneAt >= AT[at][0] && G.goneAt <= AT[at][1] && G.after === 0 && !G.list && G.count === 0 && G.kept === null, `④ ${how} while the read stands ${where}: it ends there — nothing more parsed past ${G.goneAt} records, no list, its count and its kept cuts given back`, words(G));
    ok(G.late === PER - 5 && G.why[0] === 'transcript_reader_restarting' && G.why[1] === 'dropped' && G.reads === 2 && same(G.again, upTo(ALL)) && G.againSays === null && G.countAfter === 0,
      `④ …a synchronous raw() after it says «not loaded», never the ring in silence; the next ask reads anew, whole (${said(G.again)})`, words(G));
  }
  const deaf = await gone(red('wanted = () => this._wants.some((w) => !w || w());', 'wanted = () => true;', 'whole-deaf'), 'the socket gone', 'whole-gone-deaf');
  ok(deaf.after > SLICE && deaf.list && deaf.count === 1, `④ RED (the word not asked): ${deaf.after} records more parsed for a socket that is gone, and the read's count stands`, words(deaf));
  const memo = await gone(red('foldDone(this._session); this._rawAsync = null; this._wants = [];', 'foldDone(this._session); this._wants = [];', 'whole-drop-kept'), 'the socket gone', 'whole-gone-memo');
  ok(memo.reads === 1 && !same(memo.again, upTo(ALL)), `④ RED (the dropped read remembered): the next ask is answered by it (${said(memo.again)})`, words(memo));
  const held = await gone(red('foldDone(this._session); this._rawAsync = null; this._wants = [];', 'this._rawAsync = null; this._wants = [];', 'whole-drop-count'), 'the socket gone', 'whole-gone-count');
  ok(held.count === 1 && Array.isArray(held.kept), '④ RED (the count not given back): every later trim of the ring is still kept for a read that ended', words(held));
  const deafFirst = await gone(red('await clock.turn(); if (!wanted()) return this._drop();\n      for (', 'await clock.turn();\n      for (', 'whole-deaf-first'), 'the socket gone', 'whole-deaf-first', { at: 'first' });
  ok(deafFirst.after > 0, `④ RED (the word not asked at the first turn): ${deafFirst.after} records parsed for a socket that is gone`, words(deafFirst));
  const deafLast = await gone(red('if (!wanted()) return this._drop();\n      this._wants = null;', 'this._wants = null;', 'whole-deaf-last'), 'the socket gone', 'whole-deaf-last', { at: 'last' });
  ok(deafLast.list && deafLast.count === 1, '④ RED (the word not asked at the last turn): the list handed to nobody, the count standing', words(deafLast));
  const voiced = await gone(red('if (this._wants && !(o && o.statusOnly))', 'if (this._wants)', 'whole-status-word'), 'the socket gone', 'whole-status-word', { status: true });
  ok(voiced.after > SLICE && voiced.list, `④ RED (a status ask casting a word): it keeps the read alive for nobody, ${voiced.after} records more`, words(voiced));

  // a throw at a turn: the read answers the ring and says «not loaded», its count given back ONCE — another page's read of the same conversation
  // is counted beside it, and the cuts it waits for hang on that count
  const thrown = async (M) => {
    const s = chatOf(); let planted = false;
    new M.AcpSessionMessages(s, 'whole-beside', { wholeRead: () => new Promise(() => { }) }).rawAsync();   // the other page's read: its text still on the way
    const r = new M.AcpSessionMessages(s, 'whole-throw', { wholeRead: async () => taken() });
    const C = await counted(async () => { const list = await r.rawAsync({ wanted: () => { if (planted) throw new Error('planted'); return true; } }); return { numbers: numbersOf(list), says: [r.notLoaded || null, r.notLoadedWhy || null], count: s._wholeReads || 0 }; },
      (c) => { if (c.parsed >= ALL / 4) planted = true; });
    return { planted, ...C.out };
  };
  const thrownWords = (r) => JSON.stringify({ ...r, numbers: said(r.numbers) });
  const X = await thrown(ACPM);
  ok(X.planted && same(X.numbers, upTo(ALL, HEAD + 1)) && X.says[0] === 'transcript_reader_restarting' && X.count === 1, '④ a throw at a turn: the ring alone, said «not loaded», and its count given back once (the other read\'s stands)', thrownWords(X));
  const never = await thrown(red('foldDone(s); this._wants = null;', 'this._wants = null;', 'whole-throw-never')), twiceBack = await thrown(red('foldDone(s); this._wants = null;', 'foldDone(s); foldDone(s); this._wants = null;', 'whole-throw-twice'));
  ok(never.count === 2 && twiceBack.count === 0, `④ RED (the count not given back at a throw, or given back twice): ${never.count} and ${twiceBack.count} where one read is still on its way`, `${thrownWords(never)} ${thrownWords(twiceBack)}`);

  // a second ask of the same reader joins the read; the first's page is gone in that turn
  const joined = async (M) => {
    let reads = 0, firstGone = false, p2 = null;
    const r = new M.AcpSessionMessages(chatOf(), 'whole-join', { wholeRead: async () => { reads++; return taken(); } });
    const C = await counted(async (c) => {
      const p1 = r.rawAsync({ wanted: () => !firstGone }); c.asked = true;
      const a = await p1, b = p2 ? await p2 : null;
      return { reads, one: p1 === p2, sameList: a !== null && a === b, a: a ? a.length : null, b: b ? b.length : null };
    }, (c) => { if (c.asked && !p2 && c.parsed >= ALL / 2) { p2 = r.rawAsync({ wanted: () => true }); firstGone = true; } });
    return C.out;
  };
  const J = await joined(ACPM);
  ok(J.reads === 1 && J.one && J.sameList && J.b === ALL, `④ a second ask at a turn joins the read in the making and keeps it when the first is gone: one read, one list (${J.b} records)`, JSON.stringify(J));
  const J1 = await joined(red('if (this._wants && !(o && o.statusOnly))', 'if (this._wants && !this._wants.length && !(o && o.statusOnly))', 'whole-first-word'));
  ok(J1.b === null, '④ RED (only the first ask heard): the read ends under the second, which gets no list', JSON.stringify(J1));
  const J2 = await joined(red('this._rawAsync = this._rawAsync || this._wholeAsync(wholeRead, o)', 'this._rawAsync = this._wholeAsync(wholeRead, o)', 'whole-no-join'));
  ok(J2.reads === 2 && !J2.one, `④ RED (no joining): ${J2.reads} reads of one conversation at once, two lists`, JSON.stringify(J2));
}

report();
