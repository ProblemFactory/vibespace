'use strict';
// src/transcript-search.js — E5 unit 1 (lane bl-chat-c; 主开发 r9257 / r9267, the ten lines §2 / §4 / §6): THE SEARCH OP's WALK, INERT —
// no route and no page asks it yet (the route's page ask is the unit's second commit). HUB ONLY: src/adapters/codex.js requires it by a
// computed path inside the transcript pool's lane 'search' (src/safe-fs.js LANES: one worker of its own), so the device bundle never
// carries it (ruling (1): a conversation on a paired machine keeps today's search). It reads nothing itself: its caller hands the
// folds' line index and a counted reader of the file (src/read-exact.js).
// ONE STEP of an ask (searchStep): the file's LINE INDEX walked BACKWARDS from the ask's cursor (else the end of its whole lines), newest
// first. Per line:
//   · a line longer than LINE_BOUND (handed by the caller: src/transcript-folds.js, 64 MiB) is NEVER READ — named in `notSearched` with
//     its span and why ('line-bound'); the lines around it are searched;
//   · its raw text, lowercased, is PRE-FILTERED on the query's two spellings (src/card-search-text.js needlesOf: the lowercase query, and
//     the same as a JSON string holds it — a quote, a backslash, a line end inside a string); a line longer than the read window is
//     pre-filtered window by window, never decoded whole;
//   · a CANDIDATE is parsed and judged on the CARD TEXT of the cards it makes: the real converter (src/normalizers.js, as the window's
//     conversion feeds it) is fed the records those cards depend on — its message's run from the run's start (the ids' `.n`), the call a
//     result answers (the card the result writes), the result of a call it makes (a result replaces a call's input in the card's text),
//     the records after it until its cards are FROZEN as the whole leaves them (a text record of one message REPLACES a streaming card's
//     text: src/message-manager.js, the stream rule) — and each card the line MINTED or CHANGED is read, as the whole leaves it, through
//     the window's own extractor (src/card-search-text.js, the converter's form): a hit is such a card whose text holds the query. Its id
//     is the card's own (`<prefix>:<recordKey>[.n]`, src/message-window.js _nextId), its line the card's own (srcLine: the record that
//     minted it). One card is answered once an ask (`seen`); a card whose words span the ask's edge may come again in the next ask (the
//     page keeps the first, by id).
// THE BOUNDS OF AN ASK (the hub's driver, codex.js transcriptSearchAsync, carries them from step to step): SEARCH_BYTES read, SEARCH_HITS
// hits, SEARCH_MS of time, and what it HOLDS — SEARCH_HELD, counted: the read window (SEARCH_CHUNK), the context window (CTX_CHUNK), a
// candidate's lines at PER_BYTE bytes a byte (the line's text and its parse) and the hits' previews. A candidate whose lines pass it is
// not judged and SAID ('held-bound'); a run's start, a result's call or a call's result past PAIR_BYTES of lines is SAID ('context-far') —
// never «no match». (One thing is not said: past RUN_GAP_BYTES of lines that are part of no message a run is taken to begin, and a hit behind them
// may wear the id of its message's first part: it lands on that one where it is drawn, else by its own line.) No read passes the ask's bytes: a line whose reads would is walked again by the next ask (the ask's very first line,
// alone past them, is SAID: 'ask-bound'); a line whose cards would pass the ask's hits goes to the next ask whole.
// THE QUERY IS NEVER WRITTEN TO A LOG LINE: the one line a step may write names how many lines were not searched and why.
const { createMessageManager } = require('./normalizers');
const SEAM = require('./history-seam.js');
const CT = require('./card-search-text.js');
const HP = require('./history-pass.js');   // its conversion's inputs (withInputs) and a record's line riding non-enumerable (withLine)
const { SHORT } = require('./transcript-folds.js');

const MiB = 1048576;
const SEARCH_BYTES = 64 * MiB;   // an ask's bytes read: the walk's, the long lines' windows, a candidate's and its context's
const SEARCH_HITS = 50;          // an ask's hits (a line whose cards would pass it waits for the next ask)
const SEARCH_MS = 10000;         // an ask's time (the driver's): past it the ask answers what it covered, `more` naming the rest
const SEARCH_HELD = 64 * MiB;    // what an ask HOLDS, counted (the pool's 64 MiB a lane: the windows, a candidate's lines, the previews)
const SEARCH_CHUNK = 4 * MiB;    // the walk's read window (one read, reused for the step)
const CTX_CHUNK = 1 * MiB;       // the context's read window (a run's start, a call, a result)
const RUN_GAP_BYTES = 4 * MiB;   // how much that is no part of any message may stand between two parts of one (a call's results): past it the message is taken to begin behind it
const PAIR_BYTES = 8 * MiB;      // how far a candidate's context is looked for, in bytes of lines, back and forward
const PER_BYTE = 4;              // a held line counted at four bytes a byte: its text (UTF-16, a code unit a byte at most) and its parse
const PREVIEW_MAX = 160;         // a hit's preview: card text around the match, at most this many characters
const STEP = Object.freeze({ bytes: 8 * MiB, ms: 200 });   // one call of the op: the driver asks again (a newer ask supersedes between steps)

const isSub = (r) => !!(r && (r.parent_tool_use_id || r.isSidechain));   // a sub-agent's record: never a card of the conversation (the pass's rule)
const itemOf = (r) => (r && r.type === 'response_item' && r.payload && typeof r.payload === 'object' ? r.payload : null);
/** the calls a record makes: a message's tool_use ids, or a response item's call id (an item `…_call`) */
function callsOf(r) { const out = SEAM.toolUseIdsOf(r), p = itemOf(r); if (p && typeof p.call_id === 'string' && /_call$/.test(String(p.type || ''))) out.push(p.call_id); return out; }
/** the calls a record answers: a message's tool_result ids, or a response item's output's call id (an item `…_output`) */
function answersOf(r) { const out = SEAM.toolResultIdsOf(r), p = itemOf(r); if (p && typeof p.call_id === 'string' && /_output$/.test(String(p.type || ''))) out.push(p.call_id); return out; }
/** a line's record: an object, or null (blank, broken, not an object) */
function recordOf(text) { const t = String(text || '').trim(); if (!t) return null; try { const r = JSON.parse(t); return r && typeof r === 'object' && !Array.isArray(r) ? r : null; } catch { return null; } }
const shortRead = (what, pos, want, got) => Object.assign(new Error(`a short read of the transcript (${what}: ${got} of ${want} bytes at ${pos}) — not searched; it changed while it was read`), { code: SHORT });
const atMost = (asked, cap) => (Number(asked) > 0 ? Math.min(cap, Number(asked)) : cap);   // a caller may ask LESS, never more

/** what a hit is answered once by (`seen`): its card's name and the line that card is read from */
const placeKey = (h) => `${h.id}@${h.line}`;
/** ONE STEP of a search ask. `ent` the folds' line index ({ offsets, totalLines, size }), `whole` its whole lines, `lineBound` the line
 *  bound, `read(buf, off, n, pos)` → the count read (the counted reader), `notRead(line, bytes)` the walk's stand-in record for a line
 *  past the bound (codex.js notReadRecord: fed in its place where the records after a candidate are fed, as the walk feeds it), `file`
 *  the file's identity (returned as is), `name` the file's name (the one log line). q: { query, cursor (the line the walk begins below; null = `whole`), bytes / found / seen (the ask's so
 *  far), prefix, threadId, sent, hideEmptyHooks, step {bytes, ms}, maxBytes, maxHits, chunk (a caller may hand these smaller) }.
 *  → { hits, notSearched, top, cursor, bytes, held, done, file } — `cursor`: the lines below it are not walked yet; `done`: the ask ends */
function searchStep({ backend = 'claude', q = {}, ent, whole, lineBound, read, notRead = null, file = null, name = '', now = () => Date.now() } = {}) {
  const N = CT.needlesOf(q.query);
  const top = q.cursor == null ? whole : Math.max(0, Math.min(whole, Math.floor(Number(q.cursor)) || 0));
  const out = { hits: [], notSearched: [], top, cursor: top, bytes: Math.max(0, Number(q.bytes) || 0), held: 0, done: false, ...(file ? { file } : {}) };
  if (!N.q) { out.done = true; return out; }
  const askBytes = atMost(q.maxBytes, SEARCH_BYTES), askHits = atMost(q.maxHits, SEARCH_HITS), chunk = atMost(q.chunk, SEARCH_CHUNK);
  const step = { bytes: q.step && Number(q.step.bytes) > 0 ? Number(q.step.bytes) : STEP.bytes, ms: q.step && Number(q.step.ms) > 0 ? Number(q.step.ms) : STEP.ms };
  const found0 = Math.max(0, Number(q.found) || 0), seen = new Set(Array.isArray(q.seen) ? q.seen.map(String) : []);
  const inputs = { sent: Array.isArray(q.sent) ? q.sent : [], hideEmptyHooks: q.hideEmptyHooks !== false };
  const t0 = now();
  let spent = 0;
  const endOf = (j) => (j + 1 < ent.totalLines ? ent.offsets[j + 1] : ent.size);
  const lenOf = (j) => endOf(j) - ent.offsets[j];
  const W = { buf: Buffer.allocUnsafe(Math.max(1, Math.min(chunk, ent.size))), lo: 0, hi: 0 };   // the walk's window
  const C = { buf: null, lo: 0, hi: 0 };                                                      // the context's (at its first use)
  const ASK = { askBound: true };   // thrown by a read that would pass the ask's bytes: the line waits for the next ask, read whole there
  const room = () => askBytes - out.bytes;
  const take = (n) => { out.bytes += n; spent += n; };
  const readAt = (buf, n, pos, what) => { if (n > room()) throw ASK; const got = read(buf, 0, n, pos); take(Math.max(0, got)); if (got !== n) throw shortRead(what, pos, n, got); };
  const holdOf = (lines) => W.buf.length + (C.buf ? C.buf.length : 0) + PER_BYTE * lines + 2 * PREVIEW_MAX * (found0 + out.hits.length + 1);
  const inside = (X, j) => !!X.buf && ent.offsets[j] >= X.lo && endOf(j) <= X.hi;
  /** the first line start at or past `pos` among lines 0..j (line j's own start at the latest): the walk's window BEGINS AT A LINE, so
   *  the window below it ends where it began — no byte of the walk is read twice */
  const startFrom = (pos, j) => { let lo = 0, hi = j; while (lo < hi) { const m = (lo + hi) >> 1; if (ent.offsets[m] >= pos) hi = m; else lo = m + 1; } return ent.offsets[lo]; };
  /** line j's text through a window X of `size` bytes — read, when the line is not inside it, so it ENDS at the line's end (the walk,
   *  going down) or holds the line in its middle (a context line: the lines on both sides of a candidate in one read) */
  function viaWindow(X, size, j, centered) {
    const a = ent.offsets[j], b = endOf(j);
    if (!inside(X, j)) {
      if (!X.buf) X.buf = Buffer.allocUnsafe(Math.max(1, Math.min(size, ent.size)));
      const len = Math.min(X.buf.length, Math.max(b - a, Math.floor(room() / 2)));   // never past half the ask's bytes left (room for a candidate's context), the line itself at least (readAt says ASK past the bytes)
      const lo = centered ? Math.max(0, Math.min(a - Math.floor((len - (b - a)) / 2), ent.size - len)) : startFrom(Math.max(0, b - len), j), hi = centered ? Math.min(ent.size, lo + len) : b;
      readAt(X.buf, hi - lo, lo, `line ${j}`);
      X.lo = lo; X.hi = hi;
    }
    return X.buf.toString('utf8', a - X.lo, b - X.lo);
  }
  /** line j read alone (a line longer than its window) */
  function alone(j) { const a = ent.offsets[j], n = lenOf(j), buf = Buffer.allocUnsafe(n); readAt(buf, n, a, `line ${j}`); return buf.toString('utf8'); }
  /** a context line's text — from the walk's window when it is inside it, else the context's own — or undefined past the line bound
   *  (never read) */
  const ctxText = (j) => { const n = lenOf(j); return n > lineBound ? undefined : inside(W, j) ? W.buf.toString('utf8', ent.offsets[j] - W.lo, endOf(j) - W.lo) : n <= CTX_CHUNK ? viaWindow(C, CTX_CHUNK, j, true) : alone(j); };
  /** THE LONG LINE's pre-filter: window by window (each decoded alone), the windows overlapping by a needle's longest UTF-8 spelling */
  function longHas(a, b) {
    const ov = 4 * Math.max(...N.raw.map((x) => x.length)) + 4;
    try {
      for (let p = a; ;) {
        const e = Math.min(b, p + Math.min(W.buf.length, Math.max(1, room())));
        readAt(W.buf, e - p, p, 'a long line');
        const s = W.buf.toString('utf8', 0, e - p).toLowerCase();
        if (N.raw.some((x) => s.includes(x))) return true;
        if (e >= b) return false;
        p = Math.max(p + 1, e - ov);
      }
    } finally { W.lo = 0; W.hi = 0; }   // the window held a piece of a line: the next line reads its own
  }
  /** a span not searched, by why (adjacent lines of one why are one span) */
  function said(j, why, bytes) {
    const last = out.notSearched[out.notSearched.length - 1];
    if (last && last.why === why && last.from === j + 1) { last.from = j; if (bytes != null) last.bytes = (last.bytes || 0) + bytes; }
    else out.notSearched.push({ from: j, to: j + 1, why, ...(bytes != null ? { bytes } : {}) });
  }

  /** THE CANDIDATE AT LINE L judged on its cards' text → { hits } | { why } */
  function judge(L, text) {
    let held = lenOf(L);
    if (holdOf(held) > SEARCH_HELD) return { why: 'held-bound' };
    const own = recordOf(text != null ? text : alone(L));
    if (!own || isSub(own)) return { hits: [] };   // a blank or broken line, a sub-agent's record: no card on either road
    const ctx = new Map([[L, own]]);
    const keep = (j, r) => { if (ctx.has(j)) return true; const n = lenOf(j); if (holdOf(held + n) > SEARCH_HELD) return false; held += n; ctx.set(j, r); return true; };
    /** the parts of the message `key` above line `at` (its record kept), kept, back to the message's start → true, or a why. They need not touch
     *  (src/history-seam.js): what is no part of any message is passed over, up to a part of another one (主开发 r16099) */
    function runBack(at, key) {
      if (!key) return true;
      const idWord = JSON.stringify(key.slice(2));
      for (let j = at - 1, scanned = 0, bare = 0; j >= 0; j--) {
        if (scanned > PAIR_BYTES) return 'context-far';
        scanned += lenOf(j); bare += lenOf(j);
        if (bare > RUN_GAP_BYTES) return true;
        const t = ctxText(j);
        if (t === undefined || !(t.includes(idWord) || t.includes('"role":"assistant"'))) continue;   // no part of a message (one past the line bound is its stand-in)
        const r = recordOf(t), k = r && !isSub(r) ? SEAM.runKeyOf(r) : null;
        if (k && k !== key) return true;
        if (k && !keep(j, r)) return 'held-bound';
        if (k) bare = 0;
      }
      return true;
    }
    /** the line of the record (looked for back from `from`, or forward) whose `test(record)` names `id`: its line, -1 (none in the file
     *  that way), or a why */
    function lookFor(id, from, forward, test) {
      const word = JSON.stringify(id);
      for (let j = from, scanned = 0; forward ? j < whole : j >= 0; j += forward ? 1 : -1) {
        if (scanned > PAIR_BYTES) return 'context-far';
        const t = ctxText(j); scanned += lenOf(j);
        if (t === undefined || !t.includes(word)) continue;
        const r = recordOf(t);
        if (r && !isSub(r) && test(r).includes(id)) return keep(j, r) ? j : 'held-bound';
      }
      return -1;
    }
    let why = runBack(L, SEAM.runKeyOf(own));
    if (why !== true) return { why };
    const start = Math.min(...ctx.keys());
    for (const id of answersOf(own)) {   // the card a result writes is its call's: the call, and its run from the run's start
      const c = lookFor(id, start - 1, false, callsOf);
      if (typeof c === 'string') return { why: c };
      if (c >= 0 && (why = runBack(c, SEAM.runKeyOf(ctx.get(c)))) !== true) return { why };
    }
    for (const id of callsOf(own)) {     // a call's card as the whole leaves it: its result (a result replaces the call's input)
      const r = lookFor(id, L + 1, true, answersOf);
      if (typeof r === 'string') return { why: r };
    }
    // THE FEED: the converter's own per-record step, in file order, under the conversion's inputs — the records before L, then L (the
    // cards it MINTED or CHANGED: `touched`), then the records after it until those cards are FROZEN as the whole leaves them (a text
    // record of the same message writes INTO a streaming card — src/message-manager.js, the stream rule: its text REPLACED — until a
    // person's card stands after it: its WORDS are whole then, and a search reads no more; that it is closed later is src/history-pass.js rangeIn's matter), then the results of the calls it made
    const mm = createMessageManager(backend, q.prefix || 'gap', q.threadId ? { threadId: q.threadId } : undefined);
    mm._live = false;
    const form = CT.formOf(mm), textOf = (m) => { try { return CT.cardSearchText(m, form); } catch { return ''; } };
    const mintedAt = new Map();   // a card's minting line, for a card that carries none of its own
    const feed = (j, r) => {
      try { mm._feedRecord(HP.withLine(r, j), false); } catch { }   // a record that throws is skipped, never the rest (convertHistory's isolation)
      for (const m of mm.messages) if (!mintedAt.has(m.id)) mintedAt.set(m.id, j);
    };
    let touched = new Set();
    const frozen = () => {
      const ms = mm.messages; let last = -1;
      for (let i = ms.length - 1; i >= 0; i--) if (touched.has(ms[i].id)) { last = i; break; }
      if (last < 0 || !ms.some((m) => touched.has(m.id) && m.status === 'streaming')) return true;
      for (let i = last + 1; i < ms.length; i++) if (ms[i].role === 'user' && !(mm._afloat || []).includes(ms[i])) return true;
      return false;
    };
    why = HP.withInputs(inputs, () => {
      const lines = [...ctx.keys()].sort((x, y) => x - y), upTo = lines.filter((j) => j <= L);
      for (const [i, j] of upTo.entries()) {
        // 主开发 r16182: a text part writes INTO its message's open text card; what the whole reads between the two (a person's words, a call's
        // result) closes that card: fed here too, until it is closed
        const key = SEAM.runKeyOf(ctx.get(j));
        if (key && i && SEAM.runKeyOf(ctx.get(upTo[i - 1])) === key) for (let b = upTo[i - 1] + 1; b < j && (mm._lastPlaced() || {}).status === 'streaming'; b++) {
          const n = lenOf(b), r = n > lineBound ? notRead && notRead(b, n) : recordOf(ctxText(b));
          if (!r || isSub(r)) continue;
          if (n <= lineBound && !keep(b, r)) return 'held-bound';
          feed(b, r);
        }
        if (j < L) feed(j, ctx.get(j));
      }
      const was = new Map(mm.messages.map((m) => [m.id, textOf(m)]));
      feed(L, ctx.get(L));
      touched = new Set(mm.messages.filter((m) => !was.has(m.id) || was.get(m.id) !== textOf(m)).map((m) => m.id));
      let k = L + 1;
      for (let scanned = 0; !frozen() && k < whole; k++) {
        if (scanned > PAIR_BYTES) return 'context-far';
        let r = ctx.get(k);
        if (!r) {
          const n = lenOf(k);
          if (n > lineBound) { if (notRead) feed(k, notRead(k, n)); continue; }   // never read: the walk's stand-in in its place
          r = recordOf(ctxText(k)); scanned += n;
          if (!r || isSub(r)) continue;
          if (!keep(k, r)) return 'held-bound';
        }
        feed(k, r);
      }
      for (const j of lines) if (j >= k) feed(j, ctx.get(j));   // a call's result past the stream
      return true;
    });
    if (why !== true) return { why };
    out.held = Math.max(out.held, holdOf(held));
    const hits = [];
    for (const m of mm.messages.filter((x) => touched.has(x.id)).reverse()) {   // the newest card first
      const text = textOf(m), at = text.toLowerCase().indexOf(N.q);
      if (at < 0) continue;
      hits.push({ id: m.id, line: Number.isFinite(m.srcLine) ? m.srcLine : mintedAt.has(m.id) ? mintedAt.get(m.id) : L, ts: Number(m.ts) || 0, role: m.role || null, preview: CT.previewAt(text, at, N.q.length, PREVIEW_MAX) });
    }
    return { hits };
  }

  // THE WALK, newest first
  let k = top;
  out.held = Math.max(out.held, holdOf(0));
  const bytes0 = out.bytes;
  while (k > 0) {
    if (out.bytes >= askBytes) { out.done = true; break; }                // the ask's bytes (its hits: below, at the line that would pass them)
    const j = k - 1, n = lenOf(j);
    if (now() - t0 >= step.ms || (spent >= step.bytes && !inside(W, j))) break;   // this step's: the driver asks again — its BYTES at its window's edge (a line the window holds is walked now, never read again by the next step's window)
    if (n > lineBound) { said(j, 'line-bound', n); k = j; continue; }   // NEVER READ: its length is the index's
    try {
      let text = null, cand;
      if (n <= W.buf.length) { text = viaWindow(W, chunk, j, false); const low = text.toLowerCase(); cand = N.raw.some((x) => low.includes(x)); }
      else cand = longHas(ent.offsets[j], endOf(j));
      if (cand) {
        const r = judge(j, text);
        if (r.why) said(j, r.why, n);
        else {
          const fresh = r.hits.filter((h) => !seen.has(placeKey(h)));   // 主开发 r16180: one name at two lines is two places, both answered
          if (fresh.length && found0 + out.hits.length > 0 && found0 + out.hits.length + fresh.length > askHits) { out.done = true; break; }   // the ask's hits: this line's cards go to the next ask whole (so an ask that ends at the file's start says `more` false)
          for (const h of fresh) { seen.add(placeKey(h)); out.hits.push(h); }
        }
      }
    } catch (e) {
      if (e !== ASK) throw e;
      // the ask's bytes reached inside this line: it is walked again by the next ask — unless it is the ask's FIRST line (an ask that
      // began with nothing read, whose one line and its context pass the bytes alone): then it is SAID, and the walk goes on below it
      if (!(bytes0 === 0 && j === top - 1)) { out.done = true; break; }
      said(j, 'ask-bound', n);
    }
    k = j;
  }
  if (k <= 0) out.done = true;
  out.cursor = k;
  if (out.notSearched.length) console.warn(`[transcript-search] ${out.notSearched.reduce((x, s) => x + (s.to - s.from), 0)} line(s) of ${name || 'a transcript'} not searched (${[...new Set(out.notSearched.map((s) => s.why))].join(', ')})`);   // never the query
  return out;
}

module.exports = { searchStep, placeKey, callsOf, answersOf, SEARCH_BYTES, SEARCH_HITS, SEARCH_MS, SEARCH_HELD, SEARCH_CHUNK, CTX_CHUNK, PAIR_BYTES, PER_BYTE, PREVIEW_MAX, STEP };
