'use strict';
// A SUBAGENT THAT ALREADY RAN (lane agy-subagent-cards, its addendum 2026-10-22 — the owner asked when the trace showed
// it): a sub that ran under a wrapper OLDER than the cards left only its invoke_subagent row in the journal — no
// `subagent` record, no `sub` steps — and a conversation's running wrapper stays that old code until the conversation
// restarts (dtach survives the update's server restart). MEASURED on the fixture: re-attach / the restored history drew
// a plain row, no card, no sub-<id> timeline. The hub now draws them from the account's store anyway: the SAME card and
// sub steps the wrapper's tail journals (agy-store snapshotOf, read through the ONE gate agy-store-fs), placed
//   · on the history it rebuilds (AgySessionMessages — the first attach after a restart, the update's own included):
//     the card right after its row, the sub's steps as its virtual session's buffer (sub-<id>);
//   · at each turn end of a conversation an OLD wrapper still serves (the descriptor's store.afterTurn → acp-events):
//     a row ≥ 60 s old with no card (a new wrapper's look ends by then — never two writers of one card).
// Never written to the wrapper's journal (the wrapper owns it): kept on the session (`_agyCards`); a finished sub is
// never read again, a working one at most every 5 s; a sub this store does not know stays a row (no error).
// OFF THE HUB'S LOOP (B-299b A1, lane bl-loop-a — single holds of 8 to 11 s: every gated read + the step parse ran on the main
// thread, at every attach and turn end, for up to 64 spawns): the store is read by the hub's «agy-cards» worker
// (src/agy-cards.js through src/agy-cards-worker.js) — ONE worker, one call at a time; a call waits for its turn in main on
// its own clock (CARDS_QUEUE_MS) and runs on another (CARDS_RUN_MS), so a queue after a restart kills nothing. The cards read
// are kept per account and row (the row's key names its conversation) for EVERY reader of that conversation — a live session,
// View History's reader, the history page's — and asked CARD_CHUNK rows a call, so each answer lands when it is read; a row
// being read is joined, never asked twice. The warm (the descriptor's store.warmTranscript, awaited before a rebuild and before
// a history read) asks for every unlinked spawn — the kept transcript's and the ring's, the newest first. The turn end (afterTurn)
// routes its records when the worker answers. A spawn the store answered «not found» for is asked again when the parent's subagents
// listing moved (each file's name, mtime and size), when the kept transcript learned the row's sub id, or after NOT_FOUND_MS (a
// sub's own messages are in no listing); a read that FAILED is never kept as «not found», and an empty answer never drops a card
// already read.
// NOBODY WAITS FOR A CARD BEFORE THE HISTORY (row B-512b, 主开发 r19448; a chat answered its page after 32 ms and sent its history after 8066,
// the hub's loop free): the cards are no part of the conversation's own record, so its history goes out with those that are kept, and a
// start whose card is still being read SAYS SO in its row (withCards: a `subagent_reading` record behind it, never journaled). The list that
// was drawn is then given each card in that very row, as it comes (`lateCards`, asked by whoever drew it: src/normalizers.js helperCardsLate):
// nothing is added at the end, nothing moves. An answer that comes once and has no list of its own (the search of a stopped conversation)
// is the one that waits (CARDS_ONCE_WAIT_MS).
// node builtins + the PURE agy-store + the SHARED gate and ACP reader (a descriptor reads it — never ORCH).
const fs = require('fs');
const os = require('os');
const path = require('path');
const AS = require('./agy-store');
const { storeReader, snapshotsOf } = require('./agy-store-fs');
const { TOOL: ASK_TOOL } = require('./harnesses/antigravity-hook');   // PURE: the name of its question tool
const { agySlashCommand } = require('./harnesses/antigravity-slash');   // PURE: a line the wrapper refuses never reaches agy
const { AcpSessionMessages, parseAcpBufferRecords } = require('./acp-message-manager');
const { numberOf } = require('./said-journal');
const SP = require('./sent-provenance');   // PURE: what VibeSpace itself sent
let _pool = null; // the hub's «agy-cards» worker: ONE, serial (a lane's two clocks); no worker ⇒ no read at all — never the loop's
const CARDS_RUN_MS = 60000;    // a call's RUN, counted from its send — past it the worker is wedged (it respawns; the call is asked again later)
const CARDS_QUEUE_MS = 600000; // a call's WAIT for its turn, in main: after a restart every open conversation asks at once
const cardsPool = () => {
  if (_pool) return _pool;
  // a bundle that ships no such worker (the device agent's: §107 keeps it out) reads its OWN store in place, on its own loop, as
  // the release read it there — never the hub's (the hub's checkout always has the script)
  if (!fs.existsSync(path.join(__dirname, 'agy-cards-worker.js'))) return (_pool = { inPlace: true, call: async (op, x) => snapshotsOf(x) });
  const { SafeFs } = require('./hub-pool').hubPool(path.join(__dirname, 'agy-cards-worker.js'));   // r2660 (B): never in the device bundle
  return (_pool = new SafeFs({ workerPath: path.join(__dirname, 'agy-cards-worker.js'), name: 'agy-cards', poolSize: 1,
    serial: { busy: { message: 'the subagent cards are still being read', code: 'agy_cards_busy' } } }));   // B-3b03: no pool runs an op inline — its belt is gone
};
const CARD_CHUNK = 8;          // rows a call: each answer lands when it is read (a long queue's partial progress is kept)
const CARDS_ONCE_WAIT_MS = 60000; // an answer that comes once (a search) waits this long for them; a history never does
const CARDS_ONCE_LIVE_MS = 10000; // …and this long of a conversation that runs, as before
const CARDS_RETRY_MS = 30000;  // a drawn list whose call failed is asked for ONCE more this much later (an idle conversation has no turn end)
const NOT_FOUND_MS = 60000;    // a «not found» stands at most this long, whatever its signal says
const CARD_CACHE_MAX = 256;    // rows kept for every reader (a live session also holds its own: the bound drops only what none reads)

const REREAD_MS = 5000;        // a working sub's store, at most this often
const HISTORY_MAX_BYTES = 16 * 1024 * 1024; // the transcript read budget per conversation (lane agy-harness-fixes)
const HISTORY_CACHE_MAX = 8;   // conversations whose read transcript is kept (codex-thread-read's cache pattern)
const PARSE_SLICE_MS = 8;      // the transcript's lines are parsed in slices this long — the loop runs between them
const LIVE_AFTER_MS = 60000;   // a live row's grace: the new wrapper's own look (AGY_WEBUI_SUB_LOOK_MS) ends first
const MAX_SPAWNS = 64;         // per session (acp-subagents MAX_SUBS)

/** The store's HOME for a session: its named Google account's root (<data>/agy-subs/<id>), what was set aside of one that was removed (`kept:<id>`: src/agy-aside.js), or this machine's login;
 *  null = none here (another machine's conversation, an account whose root is gone — never another login's store). */
function homeOf(session, { dataDir = null, stat = true } = {}) { // stat false (B-299b A1: the worker's road): the root is not asked on the main thread — a gone root reads nothing there
  if (!session || (session.host && session.host !== 'local')) return null;
  const id = accountOf(session);
  if (id == null || id === '') return os.homedir();
  const it = typeof id === 'string' && /^(kept:)?(agy-[0-9a-f]{6,32})$/.exec(id); if (!it) return null;
  const dir = path.join(dataDir || path.join(__dirname, '..', 'data'), it[1] ? 'agy-kept' : 'agy-subs', it[2]);
  if (!stat) return dir;
  try { return fs.statSync(dir).isDirectory() ? dir : null; } catch { return null; }
}

// THE KEPT CARDS (B-299b A1 r2): `${account}\0${toolCallId}` → {toolCallId, subId, card, subs, final, readAt, neg} — one per row
// for every reader of the conversation; a live session holds its own references too (session._agyCards). What a session was
// SHOWN — the card's form, the sub steps fed — is its own (session._agySeen: toolCallId → {sig, fed}).
const cardCache = new Map(), cardsInflight = new Map();
const cardsFailed = new Set();   // the rows whose last call failed: nothing is known of them yet, so they are «being read» still (row B-512b)
const cardKey = (session, id) => `${accountOf(session) || ''}\0${id}`;
const memoOf = (session) => session._agyCards || (session._agyCards = new Map());
const seenOf = (session) => session._agySeen || (session._agySeen = new Map());
const sigOf = (e) => `${JSON.stringify({ ...e.card, elapsedMs: null, endedAt: null })}|${e.subs.length}`;
function putShared(k, e) { cardCache.delete(k); cardCache.set(k, e); while (cardCache.size > CARD_CACHE_MAX) cardCache.delete(cardCache.keys().next().value); }
function putCard(session, id, e) { memoOf(session).set(id, e); putShared(cardKey(session, id), e); }
function cardOf(session, id) {
  if (!homeOf(session, { stat: false })) return null;   // r5 (its gate): another machine's conversation — never a card this machine's store read (the cache is keyed by account + row)
  const k = cardKey(session, id), own = session._agyCards && session._agyCards.get(id);
  let e = cardCache.get(k);
  if (!e && own) { e = own; putShared(k, e); }
  if (e && own !== e) memoOf(session).set(id, e);
  return e || null;
}
/** The KEPT cards of `spawns` (agy-store unlinkedSpawns) — [{toolCallId, subId, card, subs, final}] for the rows whose sub was
 *  found, read by an earlier refreshAsync for ANY reader of the conversation. SYNC, NO READ (B-299b A1). */
function refresh(session, spawns) {
  if (!session || !Array.isArray(spawns) || !spawns.length) return [];
  const out = [];
  for (const sp of spawns.slice(-MAX_SPAWNS)) { const e = cardOf(session, sp.toolCallId); if (e && e.card) out.push(e); }
  return out;
}
/** One call of the worker for `chunk` (≤ CARD_CHUNK rows of one store): its answers kept. → false when the call failed. Never
 *  rejects. A FOUND snapshot whose reads failed somewhere (the gate's onError: a sub's steps or the parent's answer missing) never
 *  replaces a card already read, and alone it is kept NOT final — asked again (B-299b A1 r3). */
async function askCards(session, chunk, { home, now, log, pool }) {
  let got = [];
  try {
    got = await pool().call('agySnapshots', { home, now, asks: chunk.map((sp) => { const was = cardOf(session, sp.toolCallId); return { parentId: sp.parentId, toolCallId: sp.toolCallId, step: sp.step, subId: createdSub(sp.parentId, sp.step), ...(typeof sp.prompt === 'string' ? { prompt: sp.prompt } : {}), notFoundOn: was && !was.card && was.neg && now - was.neg.at < NOT_FOUND_MS ? was.neg.sig : null }; }) }, { timeoutMs: CARDS_RUN_MS, waitMs: CARDS_QUEUE_MS });
  } catch (e) { try { (typeof log === 'function' ? log : console.warn)(`[agy] the subagent cards could not be read from the store: ${(e && e.message) || e}`); } catch { } return false; }
  const by = new Map((Array.isArray(got) ? got : []).map((g) => [g && g.toolCallId, g]));
  for (const sp of chunk) {
    const g = by.get(sp.toolCallId);
    if (!g) continue;
    const was = cardOf(session, sp.toolCallId), snap = g.snap;
    if (!snap) {
      if (was && was.card) { was.readAt = now; continue; } // an empty answer never drops a card already read (a read that failed once)
      const neg = g.skipped ? (was && was.neg) || null : (g.clean === true && typeof g.sig === 'string' ? { sig: g.sig, at: now } : null); // a FAILED read is never kept as «not found»
      putCard(session, sp.toolCallId, { toolCallId: sp.toolCallId, subId: null, card: null, subs: [], final: false, readAt: now, neg });
      continue;
    }
    if (g.clean === false && was && was.card) { was.readAt = now; continue; } // a read failed inside it: the card already read stands
    putCard(session, sp.toolCallId, { toolCallId: sp.toolCallId, subId: snap.subId, card: { type: 'acp', kind: 'subagent', ...snap.card, home, ts: sp.ts || null }, subs: snap.subs.map((x) => ({ type: 'acp', kind: 'sub', ...x, ts: sp.ts || null })), final: snap.final && g.clean !== false, readAt: now, neg: null });
  }
  return true;
}
/** The cards of `spawns` from the store, read by the «agy-cards» worker (B-299b A1), CARD_CHUNK rows a call — a row already
 *  being read (any reader's ask) is joined, never asked twice. A finished sub is never read again, a working one at most every
 *  REREAD_MS, a «not found» one as the header says. → a promise of the kept entries in `spawns`' order (never rejects). */
async function refreshAsync(session, spawns, { dataDir = null, now = Date.now(), log, pool = cardsPool, stats = null } = {}) {
  if (!session || !Array.isArray(spawns) || !spawns.length) return [];
  const memo = memoOf(session);
  if (dataDir && !memo.dataDir) memo.dataDir = dataDir;
  const list = spawns.slice(-MAX_SPAWNS), want = [], waits = [];
  for (const sp of list) {
    const k = cardKey(session, sp.toolCallId), was = cardOf(session, sp.toolCallId);
    if (cardsInflight.has(k)) waits.push(cardsInflight.get(k));
    else if (!(was && (was.final || now - was.readAt < REREAD_MS))) want.push(sp);
  }
  const home = want.length ? homeOf(session, { dataDir: dataDir || memo.dataDir, stat: false }) : null;
  if (home) for (let end = want.length; end > 0; end -= CARD_CHUNK) {   // the newest first: they stand on the last screen
    const chunk = want.slice(Math.max(0, end - CARD_CHUNK), end), keys = chunk.map((sp) => cardKey(session, sp.toolCallId));
    const p = askCards(session, chunk, { home, now, log, pool }).then((ok) => { if (!ok && stats) stats.failed = (stats.failed || 0) + 1; return ok; });
    for (const k of keys) cardsInflight.set(k, p);
    const done = (ok) => { if (cardsFailed.size > CARD_CACHE_MAX) cardsFailed.clear(); for (const k of keys) { if (cardsInflight.get(k) === p) cardsInflight.delete(k); if (ok === true) cardsFailed.delete(k); else cardsFailed.add(k); } };
    p.then(done, done);
    waits.push(p);
  }
  await Promise.all(waits);
  return refresh(session, list);
}
/** The records `session` was not shown yet for `spawns`' kept cards: a card whose form changed + the sub steps not yet fed. */
function lateOf(session, spawns) {
  const seen = seenOf(session), late = [];
  for (const e of refresh(session, spawns)) {
    const was = seen.get(e.toolCallId) || { sig: '', fed: 0 }, sig = sigOf(e);
    if (was.sig !== sig) late.push({ ...e.card });
    for (const r of e.subs.slice(was.fed || 0)) late.push(r);
    seen.set(e.toolCallId, { sig, fed: Math.max(was.fed || 0, e.subs.length) });
  }
  return late;
}
/** The conversation's invoke_subagent rows no card names — the kept transcript's (its steps scanned ONCE, then only the new
 *  ones: conversationRecords' own pairing of a call with its GENERIC step) and the ring's (only its lines that name one) —
 *  WITHOUT building the history's records (B-299b A1 r2: the rebuild builds them once, after). In step order. */
function spawnsOf(session) {
  const out = new Map(), carded = new Set(), buf = String(session.buffer || '');
  if (buf.includes('invoke_subagent')) {
    const recs = parseAcpBufferRecords(buf.split('\n').filter((l) => l.includes('invoke_subagent') || l.includes('"kind":"subagent"')).join('\n'));
    for (const r of recs) if (r && r.kind === 'subagent' && r.toolCallId) carded.add(String(r.toolCallId));
    for (const sp of AS.unlinkedSpawns(recs)) out.set(sp.toolCallId, sp);
  }
  const e = historyOf(session), conv = convIdOf(session);
  const kept = e && conv ? keptSpawns(e, conv) : [];
  if (kept.length) {
    // r5 (its gate): only the kept spawns the history DRAWS — below the splice's cut over the ring (agy-store spliceCut); a step at
    // or past it is the ring's, or drawn by nobody (the ring opens with the person's bubbles). The cut reads the ring's lines that
    // name this conversation or a person's bubble — the same records ringStart reads, in order (bounded by the ring)
    const ringLines = buf ? buf.split('\n').filter((l) => l.includes(conv) || l.includes('"kind":"user"')).join('\n') : '';
    const cut = AS.spliceCut(ringLines ? parseAcpBufferRecords(ringLines) : [], e.steps, conv);
    for (const sp of kept) if (sp.step < cut && !out.has(sp.toolCallId) && !carded.has(sp.toolCallId)) out.set(sp.toolCallId, sp);
    // B-2063 (r9720 law 3): a 1.5.25 start the RING drew (at or past the cut) under a wrapper older than B-2063 has NO row there — only
    // the release's doubled line; its card is read too, and the history places it after that line (withCards)
    if (buf.includes('"noticeKind":"subagents"')) {
      const lines = parseAcpBufferRecords(buf.split('\n').filter((l) => l.includes('"noticeKind":"subagents"') || l.includes('"kind":"prompt_end"')).join('\n'));   // r9901 (6): a turn's end closes the pairing
      const rowless = kept.filter((sp) => sp.step >= cut && !out.has(sp.toolCallId) && !carded.has(sp.toolCallId) && !buf.includes(`"toolCallId":"${sp.toolCallId}"`));
      for (const sp of AS.noticeSpawnsOf(lines, rowless).anchors.values()) out.set(sp.toolCallId, sp);
    }
  }
  return [...out.values()].sort((a, b) => a.step - b.step);
}
function keptSpawns(e, conv) {
  let s = e.spawnScan;
  if (!s || s.steps !== e.steps || s.conv !== conv || s.n > e.steps.length) s = e.spawnScan = { steps: e.steps, conv, n: 0, pending: [], list: [] };
  for (; s.n < e.steps.length; s.n++) {
    const st = e.steps[s.n];
    if (!st) continue;
    const its = AS.callFor(s.pending, st); if (st.type !== 'GENERIC') continue;
    const c = its || { name: st.verb || 'tool' };
    if (c.name === 'invoke_subagent') s.list.push({ toolCallId: `${conv}:${st.idx}`, parentId: conv, step: st.idx, ts: st.at ? new Date(st.at).toISOString() : null,
      typeName: String((c.args && c.args.TypeName) || ''), role: String((c.args && c.args.Role) || ''),   // B-2063: what the release's line names
      ...(c.args && typeof c.args.Prompt === 'string' ? { prompt: c.args.Prompt } : {}) });   // its follow of 3437 (r9982): the start's own prompt, handed in the card's ask
  }
  return s.list;
}
/** THE ASK (B-299b A1; row B-512b): the cards of every unlinked spawn of the conversation are asked for, off the loop. → a promise that they
 *  are read (never rejects): NO ROAD THAT SENDS A HISTORY WAITS FOR IT — what is not kept by then is drawn as «being read» (withCards) and
 *  comes to that very row when it is (lateCards). `waitMs`: an answer that comes once waits, that long at most. A live conversation whose
 *  history is drawn already is the turn end's (afterTurn). `spawns`: a whole read's own starts, in place of the ring's (E8 unit 8a). */
async function warmCards(session, { spawns: asked = null, waitMs = null, ...opts } = {}) {
  try {
    if (!session || session._historyLoaded) return;
    const spawns = asked || spawnsOf(session);
    if (!spawns.length) return;
    const read = refreshAsync(session, spawns, opts);
    if (waitMs == null) { await read; return; }
    let timer = null;
    await Promise.race([read, new Promise((r) => { timer = setTimeout(r, waitMs); })]);
    clearTimeout(timer); // the bound is REF'D (an answer awaits it): an unref'd timer as the only handle ends a process mid-await (exit 13)
  } catch { }
}
/** Was the store read by this process itself (a bundle with no such worker)? Then it is read already, and its few turns are waited for */
const readInPlace = () => !!(_pool && _pool.inPlace);

const isLive = (session) => typeof session._acpLate === 'function';
/** a live row younger than LIVE_AFTER_MS is its wrapper's own to card (never two writers of one card), or the turn end's */
const youngRow = (session, sp, now) => { const t = Date.parse(sp.ts || ''); return isLive(session) && Number.isFinite(t) && now - t < LIVE_AFTER_MS; };
/** Is the card of this start still to be read (a call for it is out, the last one failed, or answered without a read it could go by)? → true ·
 *  'known': something is known of it already, its card or that the store had none, and it is only looked at again: its row says nothing of that */
function stillRead(session, id) {
  if (!homeOf(session, { stat: false })) return false;   // another machine's: nothing is read here, whatever bears that id
  const k = cardKey(session, id), e = cardOf(session, id), known = !!(e && (e.card || e.neg));
  return cardsInflight.has(k) ? (known ? 'known' : true) : !(e && e.card) && (cardsFailed.has(k) || !!(e && !e.neg));
}
/** What a drawn list is told of one start: its card and the steps not fed yet, all `past` (row B-512b): of a helper that ran before the list was
 *  drawn, so its steps are no news on its card, and what it wrote is no birth (acp-events routeLate). `list` false: a window's own rows, which
 *  the conversation's list may not have — the card that one was shown stays as it is; the steps go where a card opens them, an open timeline too.
 *  A HELPER WHOSE STEPS ITS OWN WRAPPER WRITES IS GIVEN NONE HERE (`wrappers`): what the conversation holds of it would stand twice, and what the
 *  store knows ahead of that wrapper it writes itself in a moment (a View History of a conversation that runs asks for the cards of all its starts) */
function lateRecords(session, e, list) {
  const seen = seenOf(session), was = seen.get(e.toolCallId), fed = (was && was.fed) || 0, card = { ...e.card, past: true }, live = isLive(session), theirs = live && !fed && wrappers(session, e);
  if (!live) seedSubs(session, e);
  seen.set(e.toolCallId, { sig: list ? sigOf(e) : (was && was.sig) || '', fed: theirs ? 0 : Math.max(fed, e.subs.length) });
  return live && !theirs ? [card, ...e.subs.slice(fed).map((r) => ({ ...r, past: true }))] : [card];
}
/** …does the wrapper of this live conversation write that helper's steps? They came here (this road, which counts what it feeds, fed none), its ring names the helper, or its start is a moment old */
const wrappers = (session, e) => youngRow(session, e.card, Date.now()) || !!(session.subagentBuffers && (session.subagentBuffers.get(e.subId) || []).length) || String(session.buffer || '').includes(`"subId":"${e.subId}"`);
/** THE CARDS OF A WINDOW's OWN ROWS (row B-512b; the descriptor's store.cardsFor): the starts it names by their calls are asked for (kept, being
 *  read, or anew) → the records of those rows alone, each with the word that its card is being read, for a list that waits for them (lateCards) */
async function cardsFor(session, calls, opts = {}) {
  const ids = [...new Set((Array.isArray(calls) ? calls : []).slice(0, MAX_SPAWNS).map(String))].map((id) => /^([0-9a-f-]{36}):(\d{1,6})$/i.exec(id)).filter((m) => m && AS.isId(m[1]));
  if (!ids.length) return [];
  const conv = convIdOf(session);
  if (conv) await warmHistory(conv, { session });   // a start's time and what it was asked stand in the conversation's own transcript
  const e = historyOf(session), known = new Map([...(e && conv ? keptSpawns(e, conv) : []), ...spawnsOf(session)].map((sp) => [sp.toolCallId, sp]));
  const starts = ids.map((m) => known.get(m[0]) || { toolCallId: m[0], parentId: m[1], step: Number(m[2]), ts: null });
  refreshAsync(session, starts, opts);
  return starts.flatMap((sp) => [rowOfStart(sp, sp.ts), { ts: sp.ts, type: 'acp', kind: 'subagent_reading', toolCallId: sp.toolCallId, reading: true, start: sp }]);
}
/** THE CARDS BEHIND THE HISTORY (row B-512b; the descriptor's store.lateCards). `awaited()` = the starts a drawn list still waits for
 *  (AcpMessageManager cardsAwaited), null when nobody shows that list any more; `route(records)` = its late road. Each is told as the call that
 *  reads it answers: the card, or that there is none («not found»: the mark goes). A call that FAILED, before the list was drawn or after, is
 *  made ONCE more, CARDS_RETRY_MS later, and the row says «being read» until then; after that the mark goes too. What came by another road
 *  meanwhile (the wrapper's own card, a turn's end) is awaited no more, so it is never drawn a second time. → is anything awaited? Never throws. */
function lateCards(session, { awaited, route, list = true, retryMs = CARDS_RETRY_MS, ...opts } = {}) {
  const first = (session && awaited()) || [];
  if (!first.length) return false;
  const tell = (starts, last) => {
    const open = new Set((awaited() || []).map((sp) => sp.toolCallId)), recs = [], again = [];
    for (const sp of starts) {
      if (!open.has(sp.toolCallId)) continue;
      const e = cardOf(session, sp.toolCallId);
      if (e && e.card) recs.push(...lateRecords(session, e, list));
      else if (last || (e && e.neg && !cardsFailed.has(cardKey(session, sp.toolCallId)))) { cardsFailed.delete(cardKey(session, sp.toolCallId)); recs.push({ type: 'acp', kind: 'subagent_reading', toolCallId: sp.toolCallId, reading: false }); }
      else again.push(sp);
    }
    if (recs.length) route(recs);
    return again;
  };
  const byCall = new Map();
  for (const sp of first) { const p = cardsInflight.get(cardKey(session, sp.toolCallId)) || null; if (byCall.has(p)) byCall.get(p).push(sp); else byCall.set(p, [sp]); }
  for (const [call, starts] of byCall) {
    Promise.resolve(call).then(() => {
      const again = tell(starts, false);
      if (!again.length) return;
      const t = setTimeout(() => { if ((awaited() || []).length) refreshAsync(session, again, opts).then(() => tell(again, true)).catch(() => { }); }, retryMs);
      if (t.unref) t.unref();
    }).catch(() => { });
  }
  return true;
}

/** The sub's steps as its virtual session's buffer (what acp-subagents feed / seed keep), unless a longer one is there. */
function seedSubs(session, e) {
  if (!e.subId || !e.subs.length) return;
  if (!session.subagentBuffers) session.subagentBuffers = new Map();
  const have = session.subagentBuffers.get(e.subId);
  if (!have || have.length < e.subs.length) session.subagentBuffers.set(e.subId, e.subs.map((r) => ({ ...r.rec, ts: r.ts || null })));
}

/** A HELPER's OWN STEPS OUT OF A WHOLE READ (E8 unit 8a, 主开发 r15393 (5): counted in the head): every `sub` record of the head and the ring, by
 *  its helper — the newest MAX_SPAWNS helpers, KEPT_STEPS each (acp-subagents' own bounds), unless a longer list is there. */
const KEPT_STEPS = 4000;
function seedKept(session, records) {
  const by = new Map();
  for (const r of records) if (r && r.kind === 'sub' && r.subId && r.rec && typeof r.rec === 'object') { const l = by.get(r.subId); if (l) l.push(r); else by.set(r.subId, [r]); }
  for (const [subId, subs] of [...by].slice(-MAX_SPAWNS)) seedSubs(session, { subId, subs: subs.slice(-KEPT_STEPS) });
}

/** The starts of `records` no card names: their card-less rows, and the starts only a line names. B-2063 (主开发 r9720 law 3, r9724): THE
 *  RELEASE's DOUBLED LINE — the kept transcript's starts that no row of these records names, read back by agy-store noticeSpawnsOf: the card
 *  right after each start's first line, its second line folded (the journal untouched) */
function startsOf(session, records) {
  const spawns = AS.unlinkedSpawns(records);
  const e0 = historyOf(session), conv0 = convIdOf(session);
  const named = new Set(); for (const r of records) { const id = r && ((r.kind === 'update' && r.update && r.update.toolCallId) || ((r.kind === 'subagent' || r.kind === 'sub') && r.toolCallId)); if (id) named.add(String(id)); }
  const rowless = e0 && conv0 ? keptSpawns(e0, conv0).filter((sp) => !named.has(sp.toolCallId)) : [];
  const byLine = rowless.length ? AS.noticeSpawnsOf(records, rowless) : { anchors: new Map(), folded: new Set() };
  return { spawns, byLine };
}
/** E8 unit 8a: the warm before a whole read looks at the RING and the steps before it; a start whose row or line stands in the kept HEAD is seen
 *  here, over the joined records, and asked now; nobody waits for the answer (row B-512b), its card comes as the others do. One the warm asked
 *  (kept, or still being read) is not asked for a second time. */
function askUnseen(session, records) {
  const { spawns, byLine } = startsOf(session, records);
  const unseen = [...spawns, ...byLine.anchors.values()].filter((sp) => !cardOf(session, sp.toolCallId) && !cardsInflight.has(cardKey(session, sp.toolCallId)));
  if (unseen.length) warmCards(session, { spawns: unseen });
}

/** THE HISTORY: the journal's records with each card-less invoke_subagent row's KEPT card placed right after it, and behind the row of a start
 *  whose card is still being read the word that it is (`quiet`: it is only looked at again, and its row says nothing): `start` = what a later ask of it needs. */
function withCards(session, records) {
  const { spawns, byLine } = startsOf(session, records);
  if (!spawns.length && !byLine.anchors.size && !byLine.folded.size) return records;
  const starts = new Map([...spawns, ...byLine.anchors.values()].map((sp) => [sp.toolCallId, sp]));
  const got = new Map(refresh(session, [...starts.values()]).map((e) => [e.toolCallId, e]));
  const out = [], seen = seenOf(session), now = Date.now();
  const reading = (id, ts) => { const sp = starts.get(id), still = sp && stillRead(session, id); if (still && !youngRow(session, sp, now)) out.push({ ts, type: 'acp', kind: 'subagent_reading', toolCallId: id, reading: true, ...(still === 'known' ? { quiet: true } : {}), start: sp }); };
  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    if (byLine.folded.has(i)) continue;   // a start's second line: never drawn
    out.push(r);
    const byNotice = byLine.anchors.get(i), en = byNotice && got.get(byNotice.toolCallId);
    if (en) {
      out.push({ ...en.card, ts: r.ts || en.card.ts }); seedSubs(session, en); got.delete(byNotice.toolCallId);
      const was = seen.get(en.toolCallId); seen.set(en.toolCallId, { sig: sigOf(en), fed: Math.max((was && was.fed) || 0, en.subs.length) });
      reading(byNotice.toolCallId, r.ts);
      continue;
    }
    // …a start that only its line names, and no card of it (yet): the row that a wrapper of today writes for it. It stands there whether the card is
    // still read or was not found, so the places below it are the same at every reading, and the card that comes has its row
    if (byNotice) { out.push(rowOfStart(byNotice, r.ts)); reading(byNotice.toolCallId, r.ts); continue; }
    const u = r && r.kind === 'update' && r.update;
    if (!u || u.sessionUpdate !== 'tool_call' || !starts.has(u.toolCallId)) continue;
    const e = got.get(u.toolCallId);
    if (e) {
      out.push({ ...e.card, ts: r.ts || e.card.ts }); seedSubs(session, e); got.delete(u.toolCallId);
      const was = seen.get(e.toolCallId); seen.set(e.toolCallId, { sig: sigOf(e), fed: Math.max((was && was.fed) || 0, e.subs.length) });
    }
    reading(u.toolCallId, r.ts);
  }
  return out;
}
/** …that row, as today's wrapper journals a start */
const rowOfStart = (sp, ts) => ({ ts, type: 'acp', kind: 'update', sessionId: sp.parentId, update: { sessionUpdate: 'tool_call', toolCallId: sp.toolCallId, title: 'invoke_subagent', kind: 'other', status: 'completed',
  rawInput: { ...(sp.role ? { Role: sp.role } : {}), ...(sp.typeName ? { TypeName: sp.typeName } : {}), ...(sp.prompt ? { Prompt: sp.prompt } : {}) } } });

/** THE TURN END of a conversation an old wrapper still serves: the records to route as if journaled — a card that
 *  changed + the sub's steps not yet fed (`sub` records). Only rows ≥ 60 s old with no card of their own. → a PROMISE
 *  (B-299b A1: the store is read by the worker; acp-events routes the records when it answers). */
async function afterTurn(session, { dataDir = null, now = Date.now(), log, pool } = {}) {
  const buf = String((session && session.buffer) || '');
  if (!buf.includes('invoke_subagent')) return [];
  const recs = parseAcpBufferRecords(buf.split('\n').filter((l) => l.includes('invoke_subagent') || l.includes('"kind":"subagent"')).join('\n'));
  const spawns = AS.unlinkedSpawns(recs).filter((sp) => { const t = Date.parse(sp.ts || ''); return !Number.isFinite(t) || now - t >= LIVE_AFTER_MS; });
  if (!spawns.length) return [];
  await refreshAsync(session, spawns, { dataDir, now, log, ...(pool ? { pool } : {}) });
  return lateOf(session, spawns);
}

// ── THE CONVERSATION'S OWN HISTORY (lane agy-harness-fixes, bug 1 — the owner: a long agy conversation said «没有更早的
// 消息» a few hundred messages back) ──
// The journal is an 800 KB ring, so the history the hub rebuilt began mid-conversation. agy's transcript.jsonl holds
// every step from 0: the WARM (the descriptor's store.warmTranscript, awaited before the attach's rebuild and the history
// page's read) reads it ONCE through the gate's ASYNC read, parses it in slices, and keeps the steps per conversation
// (bounded: its newest HISTORY_MAX_BYTES, HISTORY_CACHE_MAX conversations); a later warm reads only the lines agy appended
// since. The reader (AgySessionMessages) never reads the disk for it — it splices the KEPT steps that come
// before the kept head's first one, or the ring's (agy-store historySplice). Only agy has this store: the base ACP reader is unchanged.
const historyCache = new Map();    // conversation id → {home, account, next, size, steps, created, capped, ms, bytes, at}
const historyInflight = new Map();
/** WHOSE LOGIN HOLDS A CONVERSATION THAT NOBODY RUNS. Whoever reads its history has no window that says it, and was sent to this machine's own login: a stopped conversation under a named account was «no messages yet», or VibeSpace's own lines alone. Asked before each such read, as a
 *  resume asks (src/agy-discover.js `holdersOf`): conversation → its account, null: this machine's own login. A home that could not be read changes nothing */
const heldBy = new Map(), HELD_MOST = 500;
async function findHolder(id, dataDir) {
  let h = null; try { h = await require('./agy-discover').holdersOf(id, dataDir || undefined); } catch { /* as it was known */ } if (!h) return; if (!h.holders.length && !h.unread.length && h.kept.length) h.holders = h.kept;   // (no account has it, and VibeSpace set it aside)
  let one = h.holders.includes(null) ? null : h.holders[0]; if (h.holders.length > 1) for (const a of h.holders) { const home = homeOf({ _accountId: a }, { dataDir, stat: false }); if (home && await storeReader(home).linesFrom(AS.storePaths(id).transcript, 0, 0)) { one = a; break; } }   // (a move that broke off between its two steps: the one that has the words)
  if (h.holders.length) { heldBy.delete(id); heldBy.set(id, one); if (heldBy.size > HELD_MOST) heldBy.delete(heldBy.keys().next().value); } else if (!h.unread.length && !h.keptUnread) heldBy.delete(id);
}
/** …a window's own, or, of a reader that says none at all, the one that holds it */
const accountOf = (session) => (!session ? null : '_accountId' in session ? session._accountId || null : heldBy.get(convIdOf(session)) || null);
const convIdOf = (session) => { const id = session && (session.backendSessionId || session.claudeSessionId); return AS.isId(id) ? id : null; };
const yieldTurn = () => new Promise((r) => setImmediate(r));
// B-299b (the history warm, MEASURED: 30 conversations warmed at once — a restart — held the loop 608 ms, 10 held 181 ms): each warm
// yields after its PARSE_SLICE_MS slice, but N warms' yields land in the SAME loop turn, so their slices ran back to back. ONE warm
// reads and parses at a time across conversations: the longest hold is one slice (+ one chunk's split) again, whatever N.
// 主开发 r839: the store reader's read (agy-store-fs linesFrom — fs.promises realpath / open / read) has NO deadline of its own, so a warm
// whose read never returns would hold every later warm behind it: the queue's HEAD is bounded — the next warm starts when the head has
// not settled in WARM_HEAD_MS (said once a process); the late one still ends (or not) on its own.
let WARM_HEAD_MS = 10000, _warmLateSaid = false;
let _warmTail = Promise.resolve();
function oneWarm(fn) {
  let release = null;
  const released = new Promise((r) => { release = r; }), prev = _warmTail;
  _warmTail = released;
  return prev.then(() => {
    const timer = setTimeout(() => {
      if (!_warmLateSaid) { _warmLateSaid = true; console.warn(`[agy] a conversation's history warm has not settled in ${WARM_HEAD_MS / 1000} s (its store read is not answering) — the next warms go on without waiting for it (said once)`); }
      release();
    }, WARM_HEAD_MS);
    if (timer.unref) timer.unref();
    const p = Promise.resolve().then(fn);
    p.then(() => { clearTimeout(timer); release(); }, () => { clearTimeout(timer); release(); });
    return p;
  });
}
/** tests only: the queue head's bound */
function _setWarmHeadMsForTest(ms) { WARM_HEAD_MS = ms; _warmLateSaid = false; }
/** The sub a step of a conversation's kept transcript created («Created the following subagent: …»), or null. */
function createdSub(convId, step) { const e = historyCache.get(convId); return (e && e.created.get(Number(step))) || null; }
function pruneHistory() {
  if (historyCache.size <= HISTORY_CACHE_MAX) return;
  const aged = [...historyCache.entries()].sort((a, b) => a[1].at - b[1].at);
  for (const [id] of aged.slice(0, historyCache.size - HISTORY_CACHE_MAX)) historyCache.delete(id);
}
/** THE WARM: `id` = the agy conversation, `session` = whose account root holds it (none ⇒ nobody runs it: the account that holds it is looked for).
 *  → true when its steps are kept (now or already). Never throws; a remote conversation / another machine ⇒ false. */
function warmHistory(id, { session = null, dataDir = null, remote = false, log, maxBytes = HISTORY_MAX_BYTES } = {}) {
  if (remote || !AS.isId(id) || (session && session.host && session.host !== 'local')) return Promise.resolve(false);
  const on = historyInflight.get(id); if (on) return session ? on : Promise.all([on, findHolder(id, dataDir)]).then(([r]) => r);   // (a window's own read is on its way: whose it is has to be known here all the same)
  const read = () => oneWarm(async () => {
    const t0 = Date.now(), who = session || { backendSessionId: id };
    const home = homeOf(who, { dataDir });
    if (!home) return false;
    const reader = storeReader(home, { log });
    const rel = AS.storePaths(id).transcript;
    const was = historyCache.get(id);
    let same = !!(was && was.home === home);
    let got = await reader.linesFrom(rel, same ? was.next : 0, maxBytes, { tail: true });
    if (got && same && got.size < was.next) { same = false; got = await reader.linesFrom(rel, 0, maxBytes, { tail: true }); } // rewritten: read again
    if (!got) { historyCache.delete(id); return false; }
    // E8 unit 8a (主开发 r15393 (4)): THE NEWEST `maxBytes` OF THE TRANSCRIPT, never its first — so the steps kept always reach the file's end and
    // meet the head or the ring that begins there: what a longer conversation lacks stands before the first step drawn, never in its middle.
    // More than the budget appended since the last read: those kept go too (a hole would stand between them and the new ones)
    const on = same && got.start === was.next;
    let steps = on ? was.steps : [], bytes = on ? was.bytes : 0, capped = on ? was.capped : got.start > 0;
    const created = same ? was.created : new Map();
    let last = steps.length ? steps[steps.length - 1].idx : -1, mark = Date.now();
    for (let i = 0; i < got.lines.length; i++) {
      if ((i & 63) === 63 && Date.now() - mark > PARSE_SLICE_MS) { await yieldTurn(); mark = Date.now(); }
      const st = AS.transcriptStepOf(got.lines[i]);
      if (!st || st.idx <= last) continue;
      st.thinking = ''; // not journaled live — never drawn from here
      st.bytes = Buffer.byteLength(got.lines[i]) + 1; // what the line takes of the budget
      steps.push(st); bytes += st.bytes; last = st.idx;
      if (st.type === 'GENERIC') { const sub = AS.createdSubagentOf(st.content); if (sub) created.set(st.idx, sub); }
    }
    // the oldest go past the budget, and a cut history never opens on a tool's result, whose call went with them (主开发 r15469: nor does it jump to the
    // next message of the person — a turn longer than the budget would leave the last short question alone)
    let drop = 0;
    while (bytes > maxBytes && drop < steps.length) bytes -= steps[drop++].bytes || 0;
    if (drop || (capped && !on)) {
      capped = true;
      while (drop < steps.length && steps[drop].type === 'GENERIC') bytes -= steps[drop++].bytes || 0;
      steps = steps.slice(drop);
    }
    historyCache.set(id, { home, account: accountOf(who), next: got.next, size: got.size, steps, created, capped, ms: Date.now() - t0, bytes, at: Date.now() });
    pruneHistory();
    return true;
  });
  const p = (session ? read() : findHolder(id, dataDir).then(read)).catch(() => false).finally(() => historyInflight.delete(id));   // (who holds it is asked outside of that one line: a home that gives no answer keeps no other conversation waiting)
  historyInflight.set(id, p);
  return p;
}
/** The kept steps of a conversation — {steps, ms, bytes, capped} or null (never warmed, another account's). */
function historyOf(session) {
  const id = convIdOf(session), e = id && historyCache.get(id);
  return e && e.account === accountOf(session) ? e : null;
}
/** the step of conversation `conv` a record names, or NaN */
const stepIn = (conv) => (r) => { const u = r && r.kind === 'update' && r.update, id = u ? String(u.messageId || u.toolCallId || '') : ''; return id.startsWith(`${conv}:`) ? Number(id.slice(conv.length + 1)) : NaN; };
const idOf = (r) => (r && r.msgId ? String(r.msgId) : '');
const itemsOf = (r) => (r && r.kind === 'queue_changed' && Array.isArray(r.items) ? r.items : []);
const lists = (items, id) => !!id && items.some((x) => idOf(x) === id);
/** the messages a record says LEFT the wait: taken out, put back into the input box (a Stop, an exit), not written. A later listing says one waits again */
const leftBy = (r) => (!r ? [] : r.kind === 'not_written' ? [idOf(r)] : r.kind === 'queue_op_result' && r.op === 'remove' && r.ok !== false ? [String(r.msg_id || '')]
  : r.kind === 'queue_dropped' && Array.isArray(r.items) ? r.items.map(idOf) : []);
/** A HOLE INSIDE THE JOINED RECORDS IS FILLED (E8 unit 8a). The head and the ring of a hub life that began after a crash do not meet: what the
 *  hub's ring held past the head is in neither (its bound is 1 200 000 characters, the wrapper's file 800 000), and a later life's cuts leave that
 *  hole in the head. Before the head was kept the transcript drew those steps (all that stood before the ring); it does again. A HOLE = two
 *  steps the records name with an ANSWER of the transcript between them that no record names (every answer the wrapper heard is named
 *  `<conversation>:<step>`; a row alone proves nothing — an older wrapper named no row for a helper's start). All the transcript has there is put in at
 *  its place, but the step of a message whose bubble the records hold (`placesOf`).
 *  A BUBBLE THAT WAITED (主开发 r15469): the wrapper records a message as it ARRIVES; agy's own step for it comes after the running turn, so its bubble
 *  can stand steps before the hole that holds its step. So the bubbles looked at are those between the two named steps and those that waited when
 *  the hole opened: arrived since the last start or end of a prompt, or still named by the last listing — never the whole history. Where the
 *  record that landed one is in the hole, its landing is put at its step, by its own id, as the wrapper said it there (un-listed, «written»): never
 *  a second bubble, never one «Queued» for good. A turn that began inside the hole was «written» there too: said again right before its end (without
 *  that word a Stop's «Interrupted» is not drawn: src/acp-message-manager.js `_writtenPromptId`).
 *  A message that LEFT the wait before the hole (taken out, put back into the input box by a Stop, not written) waits no more, though its words are sent
 *  again there; one the wrapper lists again does (主开发 r15545).
 *  NOT KNOWN HERE: a waiting message TAKEN BACK inside the hole (no kept record says so: `landDropped` draws it as sent, though the kept steps hold none of
 *  its words) · one whose own record is the
 *  last the head holds, its first listing in the hole: nothing says it waited, so its bubble stands where it was typed, not at its step · which turn took a
 *  message landed here: its «written» carries no promptId, the drawing forgets the turn it had, and a turn stopped after it, with no bubble there, says no
 *  «Interrupted» (the drawing is shared with the other agents of its protocol).
 *  THE BOUND of «its history has no hole»: once agy's transcript has outgrown the HISTORY_MAX_BYTES kept, the steps of a hole in the head are no longer
 *  among the kept ones; nothing is owed and the list is returned as it stands — the messages that waited there are landed by the records alone (`landDropped`)
 *  Nothing to fill ⇒ the same list. PURE over the kept steps
 *  `how` (row B-333c, src/agy-record-source.js): the same over ALL the lines VibeSpace has of a conversation, for its record: `kept`: the steps, all of them · `lost(from, to)`: what may be missing between these two places of the list, by the lines' own numbers: 'any' (two windows
 *  meet there, or lines are missing), 'answers' (a wrapper that numbered nothing: as above), null (nothing) · the places in front of the first named step and, `over`, behind the last one are filled too · `stepOf`: message → the step that its wrapper said · `mask`: what the lines had
 *  done to their words · `left`: the steps that are ours without a line's word (a question's own call) are written there · `half`: the texts that stay cut · `begins`: the first line of each window. Where a window ends, what belongs to it is laid in front of that line (`edges` of `fill`), and nothing waits over it. What a tool was handed is told by its `tool_call` alone: an end whose beginning is missing names no step */
function fillHoles(session, records, how = null) {
  const e = how ? how.kept : historyOf(session), conv = convIdOf(session);
  if (!e || !e.steps.length) return records;
  const begun = how && new Set(records.filter((r) => r && r.kind === 'update' && r.update && r.update.sessionUpdate === 'tool_call').map((r) => r.update.toolCallId)), plain = stepIn(conv), stepOf = how ? (r) => (r && r.kind === 'update' && r.update && r.update.sessionUpdate === 'tool_call_update' && !begun.has(r.update.toolCallId) ? NaN : plain(r)) : plain;
  let at = records.map(stepOf); const named = new Set(at);
  const owed = e.steps.filter((s) => s.type === 'PLANNER_RESPONSE' && s.content && !named.has(s.idx)).map((s) => s.idx);
  if (!owed.length && !how) return records;
  // THE KEPT STEPS BEGIN INSIDE A HOLE (agy's transcript outgrew what is kept of it): a message whose own step is gone is landed at that hole by the records
  // first (`landDropped`), or it would stand below its own answer
  const told = new Set(records.filter((r) => r && (r.kind === 'written' || r.kind === 'not_written')).map((r) => String(r.promptId || '')));   // as the records came: a turn a landing below names is still one that began in the hole
  const cut = at.findIndex((n) => n >= e.steps[0].idx), above = at.slice(0, Math.max(0, cut)).reduce((m, n) => (n > m ? n : m), -1);
  if (!how && above >= 0 && above + 1 < e.steps[0].idx && owed[0] < at[cut]) { records = landDropped(session, records, cut); at = records.map(stepOf); }
  // the kept steps, walked once and in order (each stands above the one before it); `calls` = the calls whose row is not met yet: a row's call stands in an
  // earlier step (conversationRecords' own pairing), and only a hole's steps are drawn — all of them, for one hole, held the loop 200 ms (r15469 (e))
  let k = 0; const calls = [], callOf = new Map();
  const gapOf = (above, below) => {
    const gap = [];
    for (; k < e.steps.length && e.steps[k].idx < below; k++) {
      const s = e.steps[k], call = AS.callFor(calls, s);
      if (s.idx > above && !named.has(s.idx)) { gap.push(s); if (call) callOf.set(s, call); }
    }
    return gap;
  };
  const recsOf = (s) => AS.conversationRecords([s], { convId: conv, callOf });
  const out = [], waits = new Map(), met = new Map();   // waits: the bubbles that wait where `out` ends, id (or the record, when it has none) → record · met: every bubble above, by its id
  let listed = [], filled = false;     // the last listing there; a hole stands above
  const mine = new Set(how ? how.stepOf.values() : []);   // the steps of our own messages, as their wrapper said them
  let says = false;   // «written» was said above: a bubble lands there from now on, for good; before that (an older wrapper's part) where a listing drops it — the drawing's own switch (src/acp-message-manager.js `_writtenRoad`)
  const put = (r) => {
    if (how && how.begins.has(r)) { waits.clear(); listed = []; }   // (its program is gone: what it held was not sent, or it was landed above)
    if (filled && says && r && r.kind === 'prompt_end' && r.promptId && !told.has(String(r.promptId))) out.push({ ts: r.ts || null, type: 'acp', kind: 'written', queueId: null, msgId: null, promptId: r.promptId });
    out.push(r);
    if (!r) return;
    for (const id of leftBy(r)) waits.delete(id);
    if (r.kind === 'user') { waits.set(idOf(r) || r, r); met.set(idOf(r), r); }
    else if (r.kind === 'queue_changed') { listed = itemsOf(r); for (const id of listed.map(idOf)) if (id && !waits.has(id) && met.has(id)) waits.set(id, met.get(id)); }   // listed again: it waits again
    else if (r.kind === 'written') { says = true; waits.delete(idOf(r)); if (idOf(r)) listed = listed.filter((x) => idOf(x) !== idOf(r)); }   // (the listing without it may be in the hole: what is put in there names it no more)
    else if (r.kind === 'not_written') says = true;
    else if (r.kind === 'prompt_start' || r.kind === 'prompt_end') for (const k of [...waits.keys()]) if (k === idOf(r) || !lists(listed, k)) waits.delete(k);
  };
  const fill = (gap, between, tail = false) => {   // gap: the steps no record names there · between: the records there
    filled = true;
    if (how) gap = withoutAsks(gap, between, callOf, how);
    const kept = new Map(), edges = how ? between.flatMap((r, i) => (how.begins.has(r) || r.kind === 'turn_over' ? [i] : [])) : [], places = placesOf(gap, between, { waiting: [...waits.values()], listed, says: says || (!!how && between.some((r) => r.kind === 'written' || r.kind === 'not_written')), how, tail, edges, kept }), before = new Map(), from = new Map();   // before: a record → the last step that stands before it · from: …and the first one that stands right there, and no higher
    // what waited as its window went is none of what somebody typed behind another message that no line of ours says: it was not sent, or it stands in front of that
    const typed = (s) => s.type === 'USER_INPUT' && AS.userTextOf(s) && !places.has(s.idx) && !mine.has(s.idx) && !kept.has(s.idx);
    for (let again = true; again;) { again = false; for (const e of edges) if (between[e].kind === 'turn_over') { const end = secondOf(between[e]), x = gap.find((s) => typed(s) && (s.at && end !== null ? s.at > end : !between.slice(0, e).some((r) => r.kind === 'lines_missing'))); const next = between[e + 1], y = Math.min(x ? x.idx : Infinity, ...[...places].filter(([, p]) => p.u > e).map(([n]) => n), ...(secondOf(next) !== null ? gap.filter((s) => s.at && s.at >= secondOf(next)).slice(0, 1).map((s) => s.idx) : [])); for (const [n, p] of [...places]) if (n >= y && p.u < e && !mine.has(n)) { places.delete(n); again = true; } } }
    for (const p of places.values()) if (p.before) before.set(p.before, Math.max(p.step, before.get(p.before) ?? -1));
    if (how) for (const r of between) if (!(stepOf(r) >= 0) && plain(r) >= 0) before.set(r, plain(r) + 1);   // (a tool's end whose beginning is missing: behind that, and so behind all that stands in front of it)
    if (how) for (const r of between) if (r.kind === 'seen' && Number.isInteger(r.step) && !places.has(r.step) && !mine.has(r.step)) { const at1 = between.find((x) => x.kind === 'prompt_start' && x.promptId === r.promptId) || r; before.set(at1, r.step + 1); from.set(at1, r.step); }   // (a message whose own line is missing: in front of the turn that it began)
    let g = 0;
    const upTo = (idx) => {
      for (; g < gap.length && gap[g].idx < idx; g++) {
        const p = places.get(gap[g].idx), ts = gap[g].at ? new Date(gap[g].at).toISOString() : null;
        if (!p) { if (!mine.has(gap[g].idx)) out.push(...recsOf(gap[g])); continue; }   // (`mine`: a message of ours, whose bubble stands above already)
        if (p.lands && lists(listed, p.id)) put({ ts, type: 'acp', kind: 'queue_changed', items: listed.filter((x) => idOf(x) !== p.id) });
        if (p.lands && says) put({ ts, type: 'acp', kind: 'written', queueId: null, msgId: p.id, promptId: null });
        waits.delete(p.id || p.bubble);
      }
    };
    // a turn that ended here and began in the hole (its «written» told nowhere): the steps no later bubble holds back stand before its end, or a Stop's
    // «Interrupted» would stand above that turn's last replies. An older wrapper tells no turn's «written»: nothing is known of its ends
    const ends = says ? between.findIndex((r) => r && r.kind === 'prompt_end' && r.promptId && !told.has(String(r.promptId))) : -1, later = (i) => Math.min(Infinity, ...between.slice(i).filter((x) => before.has(x)).map((x) => from.get(x) ?? before.get(x)), ...(how ? [...places.values()].filter((p) => p.u >= i).map((p) => p.step) : []));   // (and no message before it was typed)
    /** WHERE LINES ARE MISSING (`how`) what agy has stands right there, and not behind what was said after it; AT A WINDOW's END (`edges`) what its program did still stands in front of it, and what was typed elsewhere afterwards behind it. agy's steps have a time, in whole seconds, and so has each line of ours; where one
     *  has none, one turn is taken, up to the next message that no line of ours says. → the step that stands behind */
    const idxAt = (j) => (j < gap.length ? gap[j].idx : Infinity), timed = (r) => !!r && secondOf(r) !== null && gap.slice(g).every((s) => s.at), since = (r, more = 0) => { const t = secondOf(r) + more, j = gap.findIndex((s, k) => k >= g && s.at >= t); return idxAt(j < 0 ? gap.length : j); };
    const strange = (k) => { let j = k; while (j < gap.length && !typed(gap[j])) j++; return j; };
    const upAt = (i, r) => { const to = later(i); if (!between.slice(i).some((x) => x.kind === 'lines_missing') && !edges.some((e) => e >= i)) return to; if (timed(r)) return Math.min(to, since(r, 1000)); const own = gap.findIndex((s, k) => k >= g && s.type === 'USER_INPUT' && places.has(s.idx)); return Math.min(to, idxAt(strange((own >= 0 ? own : strange(g)) + 1))); };
    between.forEach((r, i) => {
      if (i === ends && !(how && between.slice(0, i).some((x) => x.kind === 'lines_missing'))) upTo(how ? upAt(i + 1, r) : later(i + 1));   // (else what its turn had stands there already, where the lines are missing)
      if (how && r.kind === 'lines_missing') { put(r); upTo(upAt(i + 1, between[i + 1])); return; }
      if (edges.includes(i) && (r.kind === 'turn_over' || !timed(r))) upTo(Math.min(later(i), idxAt(strange(g))));
      else if (how && timed(r)) upTo(Math.min(later(i), since(r)));   // (said in an earlier second than this line)
      if (before.has(r)) upTo(before.get(r));
      put(r);
    });
    upTo(Infinity);
  };
  const known = new Set(how ? [...mine, ...how.hidden] : []), any = (s) => s.type === 'GENERIC' || (s.type === 'PLANNER_RESPONSE' && s.content) || (s.type === 'USER_INPUT' && AS.userTextOf(s) && !known.has(s.idx)); let q = 0;
  const owes = (top, n, to) => { const what = how.lost(from, to); if (!what) return false; while (q < e.steps.length && e.steps[q].idx <= top) q++; for (let j = q; j < e.steps.length && e.steps[j].idx < n; j++) { const s = e.steps[j]; if (!named.has(s.idx) && (what === 'any' ? any(s) : s.type === 'PLANNER_RESPONSE' && s.content)) return true; } return false; };
  let top = how ? -1 : null, from = 0, p = 0;   // the highest step met, the first record after the last named one, the next owed answer
  for (let i = 0; i < records.length; i++) {
    const n = at[i];
    if (!(n >= 0)) continue;
    if (top !== null && n > top) {
      while (p < owed.length && owed[p] <= top) p++;
      if (how ? owes(top, n, i) : p < owed.length && owed[p] < n) { fill(gapOf(top, n), records.slice(from, i)); from = i; }
    }
    if (how && n <= top && how.lost(from, i)) continue;   // (an older tool ends behind a place without lines: what is missing in there is asked for where a newer step is named)
    if (top === null || n > top) top = n;
    while (from <= i) put(records[from++]);
  }
  if (how && how.over && owes(top, Infinity, records.length)) { fill(gapOf(top, Infinity), records.slice(from), true); from = records.length; }
  while (from < records.length) put(records[from++]);
  return out;
}
/** the second in which a line of ours was said, for agy's steps have whole ones → ms | null */
const secondOf = (r) => { const t = Date.parse((r && r.ts) || ''); return Number.isFinite(t) ? Math.floor(t / 1000) * 1000 : null; };
/** a question of agy's own stands in our lines as a card, and in its transcript as a tool's call: of the steps of such a place as many of those are ours as questions stand there. So is what VibeSpace asked for by itself (`hidden`), which our lines show as nothing */
function withoutAsks(gap, between, callOf, { left, hidden, begins }) {
  const asks = gap.filter((s) => s.type === 'GENERIC' && !hidden.has(s.idx) && (callOf.get(s) || {}).name === ASK_TOOL), ours = new Set(), nobody = new Set(between.filter((r) => r && r.kind === 'permission_resolved' && r.outcome === 'cancelled').map((r) => r.requestId));   // (a question that a Stop took back has no result there)
  const its = [...new Map(between.filter((r) => r && r.kind === 'permission_request' && r.askId && !nobody.has(r.requestId)).map((r) => [String(r.askId), r])).values()];
  if (asks.every((s) => s.at) && its.every((r) => secondOf(r) !== null)) for (const r of its) { const s = asks.find((x) => !ours.has(x) && x.at >= secondOf(r)); if (s) ours.add(s); }
  else {   // (no time to go by: those that stand above the lines that are missing are the first ones, those below it the last)
    const k = between.findIndex((r) => r && (r.kind === 'lines_missing' || r.kind === 'turn_over' || begins.has(r))), above = its.filter((r) => k < 0 || between.indexOf(r) < k).length, below = its.length - above; for (const s of [...asks.slice(0, above), ...(below ? asks.slice(-below) : [])]) ours.add(s);
  }
  return gap.filter((s) => { const not = hidden.has(s.idx) || ours.has(s); if (not) left.add(s.idx); return !not; });
}
/** WHOSE BUBBLE THE RECORDS HOLD, of a hole's steps → Map(step → {step, id, bubble, before, lands}). `before` = the record the steps up to this one stand
 *  before (null: the bubble waits where it arrived, and its landing moves it); `lands` = the record that landed it is not kept.
 *  A bubble's step is the one with ITS WORDS: an edited message's are the listing's (the wrapper records no second bubble); a peer's stand under the line
 *  the wrapper writes over them (which names the sender); a step agy cut short (`truncated_fields`) is known by how it begins. A person's bubble whose
 *  words no step has takes the last step after those known — never one a listing says still waits, nor a slash command the wrapper refused */
function placesOf(gap, between, { waiting, listed, says, how = null, tail = false, edges = [], kept = new Map() }) {
  const asked = gap.filter((s) => s.type === 'USER_INPUT' && AS.userTextOf(s)), edited = new Map(), places = new Map();
  for (const items of [listed, ...between.map(itemsOf)]) for (const x of items) if (x && x.msgId && typeof x.text === 'string') edited.set(String(x.msgId), x.text);
  const wordsOf = (r) => ((!r.peer && edited.get(idOf(r))) || (Array.isArray(r.content) ? r.content : []).filter((b) => b && b.type === 'text').map((b) => b.text).join('\n')).trim();
  const isOf = (s, r) => AS.saysIt(s, wordsOf(r), { peer: !!r.peer }) || (!!how && AS.saysIt({ ...s, content: how.mask(s.content) }, wordsOf(r), { peer: !!r.peer }));
  /** what the records between say of a bubble from its place on: the record that landed it, whether its «written» is kept, whether a listing named it,
   *  whether the last one still does (`on`), whether it left the wait and was not listed again (`gone`: no step of the hole is its own) */
  const fateOf = (id, u) => {
    let on = u < 0 && lists(listed, id), queued = on, by = null, written = false, gone = false, holed = false;
    if (id) for (const x of between.slice(u + 1, edges.find((e) => e > u))) {   // (a later window says nothing of it)
      if (how && x && x.kind === 'lines_missing') holed = true;
      if (leftBy(x).includes(id)) { gone = true; by = null; }
      else if (x && x.kind === 'queue_changed') { const now = lists(itemsOf(x), id); if (!says && on && !now && !holed) by = by || x; on = now; queued = queued || now; gone = gone && !now; }
      else if (x && (x.kind === 'prompt_start' || x.kind === 'written') && idOf(x) === id) { by = by || x; written = written || x.kind === 'written'; }
    }
    return { by, queued, on, gone, lands: !!id && (says ? !written : !by) };
  };
  const take = (b, step) => places.set(step, { step, u: b.u, id: b.id, bubble: b.r, lands: b.lands, before: b.u < 0 || (how && b.queued) ? b.by : b.queued && !b.by ? null : b.r });
  const bubbles = [...waiting.map((r) => ({ r, u: -1 })), ...between.map((r, u) => ({ r, u }))].filter((b) => b.r && b.r.kind === 'user' && !agySlashCommand(wordsOf(b.r)))
    .map((b) => ({ ...b, id: idOf(b.r), ...fateOf(idOf(b.r), b.u) })).filter((b) => !b.gone).sort((a, b) => a.on - b.on);   // of two with the same words: first the one that landed, then the one a listing still names
  const left = [], sooner = (s, r) => !!s.at && secondOf(r) !== null && s.at < secondOf(r);   // (the same words, and said before this one was typed)
  const own = new Map(how ? bubbles.map((b) => [b, how.stepOf.get(b.id)]).filter(([, n]) => n !== undefined) : []); for (const [b, n] of own) { const k = asked.findIndex((s) => s.idx === n); if (k >= 0) asked.splice(k, 1); take(b, n); }   // (its wrapper said which step it is; also one that this transcript does not reach stands behind what it has)
  /** what was listed in front of a message goes in front of it: a step with the words of one whose own line is missing is that one's (`kept`: step → its id) */
  const has = new Set(bubbles.map((b) => b.id)), held = new Set(), ahead = (b) => { const its = b.u < 0 && lists(listed, b.id) ? listed : between.slice(b.u + 1).map(itemsOf).find((l) => lists(l, b.id)) || []; return its.slice(0, its.findIndex((x) => idOf(x) === b.id)).filter((x) => !has.has(idOf(x)) && !held.has(idOf(x)) && (typeof x.text === 'string' || (x.kind === 'peer' && x.preview))); };
  const itsStep = (x) => {   // (the one that its turn's own line says; else the first with its words that is no older than its turn's beginning, or than itself)
    const r = between.find((y) => (y.kind === 'prompt_start' || y.kind === 'written') && idOf(y) === idOf(x)), seen = r && between.find((y) => y.kind === 'seen' && y.promptId === r.promptId), t = (r && secondOf(r)) ?? (Number(x.ts) ? Math.floor(Number(x.ts) / 1000) * 1000 : null);
    return seen ? asked.findIndex((s) => s.idx === seen.step) : asked.findIndex((s) => AS.saysIt(s, typeof x.text === 'string' ? x.text.trim() : x.preview, { peer: x.kind === 'peer', short: typeof x.text !== 'string' }) && !(s.at && t !== null && s.at < t));
  };
  for (const b of bubbles) { if (own.has(b)) continue; if (how) for (const x of ahead(b)) { held.add(idOf(x)); const n = itsStep(x); if (n >= 0) kept.set(asked.splice(n, 1)[0].idx, idOf(x)); } const k = asked.findIndex((s) => isOf(s, b.r) && !(how && sooner(s, b.r))); if (k < 0) left.push(b); else take(b, asked.splice(k, 1)[0].idx); }
  const last = Math.max(-1, ...places.keys());
  const sure = (b) => !how || !(tail || between.slice(b.u + 1).some((x) => x && (x.kind === 'prompt_end' || x.kind === 'user')));   // (between two windows somebody may have typed elsewhere: of a message whose words no step has the step is known only where its own answer stands right behind it)
  for (const b of left.reverse()) if (sure(b) && b.u >= 0 && !b.r.peer && !(b.queued && !b.by) && asked.length && asked[asked.length - 1].idx > last) take(b, asked.pop().idx);
  return places;
}

/** A MESSAGE THAT WAITED AND WHOSE LANDING NO RECORD KEEPS (主开发 r15545): agy's record of a hole's steps is gone (its transcript outgrew the
 *  HISTORY_MAX_BYTES kept) or was not read, `fillHoles` fills nothing, and the messages that waited there stayed «Queued» at the bottom at every whole read.
 *  The records kept say it all the same, by the wrapper's own order (data/bin/agy-wrapper.js: taken off the list, its prompt_start, «written»; nothing else
 *  runs between, a leaving is a record of its own). One a kept listing named has LANDED when another prompt starts or ends and, before that,
 *    · a listing named it no more — its landing stands right after that one (a list made between two turns), or in the hole (made inside a later turn);
 *    · or a prompt started that never waited itself (`queueId` null): the wrapper takes such a one with its queue empty, so an older listing is stale;
 *    · or its own prompt_start is kept, its «written» not — right after it.
 *  Taken off the list inside the very turn that listed it, it did not run: it was taken back. THE HOLE's place is known by an end whose start and «written»
 *  are told nowhere: the widest jump of the step numbers above that end, since the last listing, start or end; the end's prompt is «written» there too (a
 *  Stop's «Interrupted» is drawn). A person's own input step is named by no record, so a turn's first answer is a jump of two as well: a hole holds the input
 *  step of the turn that began in it and stands behind that one, so of two equal ones THE LATER is taken.
 *  `cut` = that place, known: the hole the kept steps begin in (`fillHoles`). What landed in that hole alone is said then: before the last step named above
 *  it, the message's own step may be a kept one (`fillHoles` lands it there); past it, or a turn's end, `fillHoles` and the pass over the whole list say it.
 *  One whose landing or leaving is kept further down, or that a listing names again there (a line put back while nothing ran), is left to that record; the end
 *  of the list is LIVE: nothing is said until the next prompt. An older wrapper's part, with no «written» above: the drawing lands a bubble where a listing
 *  drops it, so none is said here.
 *  NOT KNOWN HERE: one taken back, or put back into the input box by a Stop, inside the hole and in a later turn — drawn as sent, also where the hole was
 *  filled and no kept step holds its words (`how`, for a record: there every step is known, and one that none of them is was not sent: `landed`) · a hole no wider than a jump of agy's silent steps (a system message, a checkpoint) in the same stretch: it lands
 *  there, inside the same turn or the one before · a hole that ends between an emptied listing and the start of another message that had waited: the older
 *  one stands below the later, before the next prompt · the wrapper of .448 to .451 lists nothing right after a start: a line put back while nothing ran,
 *  with another typed after it, is drawn as sent until its own turn's records. Nothing lost ⇒ the same list. PURE */
function landDropped(session, records, cut = -1, how = null) {
  const stepOf = stepIn(convIdOf(session)), last = new Map(), told = new Set(), taken = new Map();   // last: the last word of a bubble's fate, id → its place · taken: a prompt told of → its message, when that one never waited
  records.forEach((r, i) => {
    if (r && (r.kind === 'written' || r.kind === 'not_written')) told.add(String(r.promptId || ''));
    if (r && (r.kind === 'prompt_start' || r.kind === 'not_written') && r.promptId) taken.set(r.promptId, r.queueId === null ? idOf(r) : '');
    for (const id of r && r.kind === 'written' ? [idOf(r)] : [...leftBy(r), ...itemsOf(r).map(idOf)]) last.set(id, i);
  });
  const put = new Map(), add = (i, side, rec) => { if (!put.has(i)) put.set(i, { before: [], after: [] }); put.get(i)[side].push({ ts: records[i].ts || null, type: 'acp', ...rec }); };
  const waits = new Map(), met = new Map(), begun = new Set();   // waits: the bubbles a listing named, in its order, id → {at: where it landed, hole} · met: every bubble above, id → its place in the list · begun: the prompts whose start is kept
  let says = false, wrote = null, list = { items: [], turn: null }, top = -1, above = -1, jump = null, sid = null;   // above: the last record above the cut that names a step
  const land = (id, at) => {
    waits.delete(id);
    if (at.items && lists(at.items, id)) add(at.i, at.side, { kind: 'queue_changed', items: at.items = at.items.filter((x) => idOf(x) !== id) });
    if (says) add(at.i, at.side, { kind: 'written', queueId: null, msgId: id, promptId: at.turn });
  };
  for (let i = 0; i < records.length; i++) {
    const r = records[i], n = stepOf(r);
    if (!r) continue;
    if (n >= 0 && i < cut) above = i;
    if (n > top) { const by = i === cut ? Infinity : n - top; if (top >= 0 && by >= (jump ? jump.by : 2)) jump = { by, i }; top = n; }
    leftBy(r).forEach((id) => waits.delete(id));
    const open = () => [...waits].filter(([id]) => !(last.get(id) > i) && !(how && !how.landed.has(id))), ahead = (own) => ({ i: met.get(own) ?? i, side: 'before', turn: wrote, items: list.items });   // ahead: before the message of a prompt that was taken with the queue empty
    if (r.kind === 'user') { if (idOf(r)) met.set(idOf(r), i); }
    else if (r.kind === 'written') { says = true; wrote = r.promptId || null; waits.delete(idOf(r)); }
    else if (r.kind === 'not_written') says = true;
    else if (r.kind === 'session' && r.how !== 'confirmed') { if (sid && sid === r.sessionId) waits.clear(); sid = r.sessionId || null; }   // another process: what the dead one held was not sent (src/acp-message-manager.js `_processSession`)
    else if (r.kind === 'queue_changed') {
      const items = itemsOf(r), turn = r.turn_id || null;
      const there = !turn ? { i, side: 'after', turn: wrote } : taken.has(turn) && !begun.has(turn) ? ahead(taken.get(turn)) : { i: jump ? jump.i : i, side: 'before', turn, items: list.items };   // that turn's prompt still in its waits: it was taken after them
      for (const [id, w] of open()) {
        if (lists(items, id) || w.at) continue;
        if (!says) waits.delete(id);   // the drawing lands it there
        else if (turn && turn === list.turn) { waits.delete(id); add(i, 'before', { kind: 'queue_op_result', op: 'remove', id: null, ok: true, msg_id: id }); }
        else w.at = w.hole || there;
      }
      for (const id of items.map(idOf)) if (met.has(id)) { waits.delete(id); waits.set(id, {}); }
      list = { items, turn }; jump = null;
    } else if (r.kind === 'prompt_start') {
      const own = idOf(r), empty = r.queueId === null && list.turn !== r.promptId ? ahead(own) : null;
      for (const [id, w] of open()) {
        if (id === own) w.at = { i, side: 'after', turn: r.promptId || null, items: list.items };
        else if (w.at || empty) land(id, w.at || w.hole || empty);
      }
      begun.add(r.promptId); jump = null;
    } else if (r.kind === 'prompt_end') {
      if (says && r.promptId && !begun.has(r.promptId) && !told.has(String(r.promptId))) {
        const hole = { i: jump ? jump.i : i, side: 'before', turn: r.promptId, items: list.items };
        if (list.turn !== r.promptId) for (const [, w] of open()) if (!w.hole) w.hole = hole;
        if (cut < 0) add(i, 'before', { kind: 'written', queueId: null, msgId: null, promptId: r.promptId });   // (at a cut `fillHoles` says it, below the steps it puts in)
      }
      for (const [id, w] of open()) if (w.at) land(id, w.at);
      jump = null;
    } else if (how && r.kind === 'turn_over') for (const [id, w] of open()) if (w.at) land(id, w.at);   // (its window went inside its turn: that began)
  }
  if (cut >= 0) for (const i of [...put.keys()]) if (i > cut || i <= above) put.delete(i);
  return put.size ? records.flatMap((r, i) => { const p = put.get(i); return p ? [...p.before, r, ...p.after] : [r]; }) : records;
}

/** THE HISTORY, WHOLE: the records (the ring's; the kept head's and the ring's) with the conversation's earlier steps (kept by the warm)
 *  before them. The steps reach the file's end, so between them and the records nothing is missing; a conversation past the read budget begins
 *  at the first step drawn, and that is SAID (主开发 r15393 (4)) — once a conversation, by its id. `say` null = a read that is not the whole one (the
 *  ring alone where a head is kept, a head that could not be read): it begins later than the history does, so it says nothing (r15469) */
const SHORT_SAID_MAX = 512, shortSaid = new Set();
function withHistory(session, records, { say = (l) => console.warn(l) } = {}) {
  const e = historyOf(session), conv = convIdOf(session);
  if (!e) return records;
  e.at = Date.now();
  const got = AS.historySplice(records, e.steps, conv);
  if (say && e.capped && !shortSaid.has(conv)) {
    const own = got.prepended ? null : AS.ringStart(got.records, conv), first = own ? own.first : e.steps[0].idx;
    if (Number.isFinite(first) && first > (own ? own.leadUsers : 0)) {   // not a conversation whose records begin at its first message
      shortSaid.add(conv); if (shortSaid.size > SHORT_SAID_MAX) shortSaid.delete(shortSaid.values().next().value);
      try { say(`[agy] ${conv}: its history is drawn from step ${first} on — agy's own record of it is longer than what is kept of it here (at most its newest ${HISTORY_MAX_BYTES / 1048576} MB), and what stands before that step is not drawn (said once)`); } catch { }
    }
  }
  return got.records;
}

/** WHERE THE BASE READER SAID THAT LINES ARE MISSING, OR THAT OLDER ONES ARE NOT SHOWN (`lines_missing`: src/ring-read.js inOrder), and agy's own record has what stood there (`fillHoles`, `withHistory`): nothing is missing, and the word goes. It stays where that
 *  record does not reach so far back, or not so far down (it was not read again yet), or has an answer or a tool's step there that was not put in (`fillHoles` takes a step alone for no hole; where lines are missing it may be one). Older ones that are in no part of it are said above all that is drawn. PURE over the kept steps */
function filledWords(session, records, how = null) {
  const e = how ? how.kept : historyOf(session); if (!e || !e.steps.length || !records.some((r) => r && r.kind === 'lines_missing')) return records;
  const at = records.map(stepIn(convIdOf(session))), named = new Set(at), from = e.steps[0].idx, to = e.steps[e.steps.length - 1].idx, last = how && how.over ? to : Infinity; if (how) for (const n of how.left) named.add(n); let above = -1, older = null;
  /** the next step below this place that is a newer one than all above it, of any line, or (`ours`) of one that the wrapper wrote: what was put in has no number. (An older tool may end right behind it) */
  const next = (i, top, ours = false) => { for (let j = i + 1; j < at.length; j++) if (at[j] > top && (!ours || records[j].n)) return at[j]; return ours ? last : Infinity; }, beside = (i, by) => { for (let j = i + by; j >= 0 && j < at.length; j += by) if (at[j] >= 0) return at[j]; return -1; };
  const kept = records.filter((r, i) => {
    if (at[i] > above) above = at[i]; if (!r || r.kind !== 'lines_missing') return true;
    if (above + 1 < from && !(above < 0 && !e.capped)) return true;   // (the kept steps begin behind that place, or inside it)
    if (r.past && e.capped) { older = older || r; return false; }
    if (how && (how.half.has(beside(i, -1)) || how.half.has(beside(i, 1)))) return true;   // (a text beside it stays half)
    const below = next(i, above); return to < next(i, above, true) || e.steps.some((s) => s.idx > above && s.idx < below && ((s.type === 'PLANNER_RESPONSE' && s.content) || s.type === 'GENERIC') && !named.has(s.idx));
  });
  return older ? [older, ...kept] : kept;
}

/** The antigravity conversation's reader (the descriptor's store.SessionMessages): the ACP journal reader whose records
 *  begin at the conversation's first step (the kept transcript before the ring — lane agy-harness-fixes) and carry the
 *  cards of subs that already ran.
 *  THE KEPT HEAD (E8 unit 8a, 主开发 r15393): a live conversation's whole read is the ACP one — its kept head, the held cuts, the ring, off the
 *  loop (`wholeRead`, src/server/journal-head.js wholeText) — with the same two things over the JOINED records: the steps before the head's first
 *  one, and the cards no record names. A card the ring's own warm could not see (its row stands in the head) is asked here; a helper's own steps
 *  stand in the head as any record of the wrapper's does (counted in its bound) and are put where its card opens them. */
class AgySessionMessages extends AcpSessionMessages {
  constructor(session, sessionId, o = {}) { super(session, sessionId, o); if (this.prepareIsOwn && typeof o.ownJoin === 'function') this.prepare = () => this._oursFirst(o.ownJoin); }
  get programsOwn() { return true; }   // row B-333c: it has a record of its own; where that gives nothing, the lines VibeSpace kept are all there is, and it is said
  /** ROW B-333c (主开发 r20277): A CONVERSATION THAT HAS NO WINDOW: the lines VibeSpace kept of it come first, and agy's transcript gives what none of them has, by the very rule that its record is made by (`ownJoin`: src/agy-record-source.js join). Before, the transcript was read alone wherever there was one: it calls every message the user's,
   *  so what a team's lead had sent stood there as the person's, and a skipped tool, a question, a notice, a Stop were gone. None of ours: agy's list, as ever */
  async _oursFirst(join) {
    const h = historyOf(this._session), steps = h ? h.steps : []; if (this._all || !(await this._ownLines(!steps.length)) || !steps.length) return; h.at = Date.now();
    const conv = convIdOf(this._session), ours = this._all, r = await join(ours, { conv, over: true, bare: new Set(ours.some((x) => !numberOf(x)) ? [null] : []), sent: SP.rowsFor(conv), steps: async (give) => { for (let i = 0; i < steps.length; i++) { give({ ...steps[i] }); if ((i & 1023) === 1023) await yieldTurn(); } } }); if (this._all !== ours) return;
    await yieldTurn(); this._all = r.records; if (h.capped && !(r.records.some((x) => x && x.kind === 'session' && x.how === 'new'))) this.fromStart = false;
    askUnseen(this._session, this._all); await yieldTurn(); try { this._all = withCards(this._session, this._all); } catch { /* the plain journal */ }
  }
  get programsName() { return 'Antigravity'; }
  _ensureParsed() {
    if (this._all) return;
    super._ensureParsed();
    if (this._ringOnly) return;   // B-54e3 (主开发 r14465): the ring alone — no kept steps, no helper cards (a shown attach reads those again by the warm)
    try { this._all = withHistory(this._session, this._all, this.rawAsync ? { say: null } : {}); } catch { /* the ring alone */ }   // rawAsync: a head is kept, and this is not its read
    try { this._all = withCards(this._session, this._all); } catch { /* the plain journal */ }
  }
  /** Each pass over the joined records in a turn of the loop of its own (主开发 r15469 (e), r15545; read on a head of 32 MiB, a ring and 16 MB of transcript: a pass
   *  holds it 38 ms at most where the turns are usual, 191 where they are the shortest, 93 000 steps; in one turn they held it 640). Each takes this._all as it
   *  stands THEN: a raw() meanwhile folded the live tail into it */
  async _wholeAsync(wholeRead) {
    // no list: none of its asks wants this read any more (主开发 r15617 (c)). It ends here: the next ask reads anew on this same reader, and passes going on would run over that read's list
    if (!(await super._wholeAsync(wholeRead))) return null;   // a head that could not be read: the ring, and «not loaded» by the reader's word — the kept steps before it all the same
    await yieldTurn(); try { this._all = fillHoles(this._session, this._all); } catch { /* the head and the ring */ }
    await yieldTurn(); try { this._all = landDropped(this._session, this._all); } catch { /* the same */ }
    await yieldTurn(); try { this._all = withHistory(this._session, this._all, this.notLoaded ? { say: null } : {}); } catch { /* the same */ }
    await yieldTurn(); try { askUnseen(this._session, this._all); } catch { /* the cards kept so far */ }
    await yieldTurn(); try { this._all = withCards(this._session, this._all); } catch { /* the plain journal */ }
    await yieldTurn(); try { this._all = filledWords(this._session, this._all); } catch { /* the words as they were laid */ }
    this._helpersOwed = !this.notLoaded;
    return this._all;
  }
  /** the rebuild's turn: the live tail folded by the base reader, then the helpers' steps out of the WHOLE list (never out of a list the tail is not in) */
  raw() {
    const all = super.raw();
    if (this._helpersOwed) { this._helpersOwed = false; try { seedKept(this._session, all); } catch { /* a helper's card opens what its live steps gave */ } }
    return all;
  }
}

/** DID THE STOPPED MESSAGE REACH THE CONVERSATION (主开发 r15169 (c); the descriptor's `resume.stopReached`)? Read from the conversation's OWN
 *  transcript, in the root of the account it was moved to: the last thing it was asked is no older than the turn the limit stopped
 *  (`since`, ms; agy keeps whole seconds, so the start is taken to its second). ONE bounded read of the file's end, off the loop.
 *  → true | false (what it was last asked is older: the stopped message is not in it) | null (no such file, refused, or nothing asked in
 *  the part read). Only true lets a continue go. */
const STOP_TAIL_BYTES = 8 * 1024 * 1024;
async function stopReached({ id, accountId = null, since = 0 } = {}, { dataDir = null } = {}) {
  if (!AS.isId(id) || !(Number(since) > 0)) return null;
  const home = homeOf({ _accountId: accountId }, { dataDir, stat: false });
  if (!home) return null;
  const reader = storeReader(home), rel = AS.storePaths(id).transcript;
  const file = await reader.linesFrom(rel, 0, 0);   // its size alone
  const got = file ? await reader.linesFrom(rel, Math.max(0, file.size - STOP_TAIL_BYTES), STOP_TAIL_BYTES) : null;
  const at = got ? AS.lastUserInputAt(got.lines) : null;
  return at == null ? null : at >= Math.floor(Number(since) / 1000) * 1000;
}

module.exports = { homeOf, stopReached, STOP_TAIL_BYTES, refresh, refreshAsync, warmCards, lateCards, cardsFor, readInPlace, withCards, rowOfStart, afterTurn, spawnsOf, AgySessionMessages, REREAD_MS, LIVE_AFTER_MS, MAX_SPAWNS,
  CARD_CHUNK, CARDS_ONCE_WAIT_MS, CARDS_ONCE_LIVE_MS, CARDS_RETRY_MS, NOT_FOUND_MS, CARDS_RUN_MS, CARDS_QUEUE_MS, CARD_CACHE_MAX,
  warmHistory, historyOf, withHistory, fillHoles, filledWords, landDropped, HISTORY_MAX_BYTES, HISTORY_CACHE_MAX, _setWarmHeadMsForTest, _historyCache: historyCache, _cardCache: cardCache, _cardsInflight: cardsInflight, _cardsFailed: cardsFailed, _cardsPool: cardsPool };
