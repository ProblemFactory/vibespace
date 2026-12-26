'use strict';
/**
 * A RAW-API PROPOSAL REACHES THE USER WHERE THEY LOOK (B-2198 part 2, docs/design-channel-raw-api.md §7).
 *
 * ORCH beside src/server/channel-api.js (whose exports it builds on, never its state): ONE record per proposal
 * (`records()` = the orchestrator's owner view + the frozen headers / body sha256 / tier / shape) drawn as ONE card
 * in the agent's chat (at its call row), in the Outbox (one row per proposal) and as ONE For-you item (origin
 * `channels`, Approve / Reject). `sync()` — on every `channel-api-updated` and once a minute — keeps the three
 * together: a pending proposal files its item; a decided one answers it with the outcome (PURE src/channel-api-card.js
 * words) and hands the drafting conversation its receipt on its next turn (the outbox receipts' ladder: delivered
 * without a wake, else stashed); a pending one past 24 h is EXPIRED, one whose account was removed or whose tier was
 * withdrawn is WITHDRAWN by name — both through the orchestrator's own reject (nothing ran, the audit line says who).
 * lane inline-receipts-compose-api: a decided proposal whose CLI is WAITING on it (`api … --wait` / `api wait <id>`, each
 * poll a `collect`) is read INLINE — the outbox's receiptRoad says so, and the receipt message is never filed; a CLI that
 * stops polling before the decision leaves it to the message road (the one-shot fallback after the window).
 */
const fs = require('fs');
const path = require('path');
const C = require('../channel-api-card.js');
const F = require('../channel-api.js');
const W = require('../api-call-words.js');
const G = require('../channel-api-group.js');   // r5809: one For-you item a card of many (forYouOfCard)
const P = require('../channel-policy.js');   // receiptRoad + COLLECT_WINDOW_MS — the outbox's one verdict on a receipt's road

const INBOX_KEY = 'channels';          // the channels engine's For-you key (src/server/channels-engine.js INBOX_KEY)
const SWEEP_EVERY_MS = 60 * 1000;

function create({ dataDir, api, userTodos = null, deliver = null, names = null, now = () => Date.now(), log = console, timer = true, collectWindowMs = P.COLLECT_WINDOW_MS, grantsUnread = () => false, writer = null } = {}) {
  if (!dataDir) throw new Error('channel-api-cards: dataDir is required');
  const A = () => (typeof api === 'function' ? api() : api);
  const dir = path.join(dataDir, 'channels');
  const stateFile = path.join(dir, 'api-cards.json');
  const state = (() => { try { const j = JSON.parse(fs.readFileSync(stateFile, 'utf8')); return { items: j.items || {}, cards: j.cards || {} }; } catch { return { items: {}, cards: {} }; } })();
  // B-574d slice «channels-small-stores» (lane nl-journals, 主开发 r4939): THE STORE WRITER (src/store-writer.js — its own thread does
  // the temp, the write, the SYNC and the rename, off the hub's loop). Every save here is a SWEEP's (the minute timer, an API change), the
  // receipts' clearer or an agent CLI's inline read — never a person's press: the bytes made AT the write (the newest state, a burst one
  // write); a write that fails is the writer's (said by it, kept owed, written again). Nothing is handed when nothing changed (the
  // callers' own `dirty` / `n`). A suite may hand its own writer (`writer`).
  const SW = () => writer || require('../store-writer.js').storeWriter();
  function save() { try { SW().dirty(stateFile, { name: 'channel-api-cards.write', makeDir: true, produce: () => JSON.stringify(state) }); } catch (e) { log.warn('[channel-api-cards] the state write was not handed to the store writer:', e && e.message); } }
  // r5729 (lane hub-loop-stalls, the owner's incident — measured by the coordinator on real data): THE FROZEN FACTS FROM THE ORCHESTRATOR's
  // MEMORY (its frozenFactsOf: the headers, the body's sha256, size and kind, each made once a frozen request). The release READ AND PARSED
  // the orchestrator's whole file (its writer's owed bytes first, r4939) at every records() — every sync, every listing — and hashed every
  // body again: the bodies inside it are megabytes. The memory is the newest state too (what r4939's owed bytes were for)
  const frozenFacts = (a) => (a && typeof a.frozenFactsOf === 'function' ? (id) => { try { return a.frozenFactsOf(id); } catch { return null; } } : () => null);
  const ctxOf = (p) => ({ kind: p.principal.kind, id: p.convNow || p.principal.id, name: p.principal.name, ...(p.copyOf && !p.convNow ? { forkOf: p.copyOf } : {}), groups: p.principal.groups || [], inheritedGroups: p.principal.inheritedGroups === null ? null : (p.principal.inheritedGroups || []), ...(p.principal.groupsUnreadable === true ? { groupsUnreadable: true } : {}), ...require('./groups-hold.js').fact() });   // row B-f7b2: + whose copy it is · a RECORDED principal carries the hold too (主开发 05:42Z (3)); today's one reader (liveness) returns before it while held, so the spread is inert there — kept so every principal built here hands the fact (the census reads it per site)
  /** The call's chat NAMED from what the channel store knows (card grammar ②) — and the conversation it opens; else nothing (the card shows the id chip). */
  const objectOf = (p) => {
    const o = W.wordsOf(p).object;
    if (!o || o.kind !== 'chat' || !o.id || typeof names !== 'function') return {};
    let n = null;
    try { n = names(p.cred, o.id); } catch {}
    return n ? { objectName: String(n), objectConv: { adapterId: p.cred, convId: o.id } } : {};
  };

  /** THE RECORDS — one per proposal the owner view holds (newest first); every surface draws from these. */
  function records() {
    const a = A();
    if (!a || typeof a.ownerView !== 'function') return [];
    const v = a.ownerView(), fz = frozenFacts(a);
    return (v.proposals || []).map((p) => {
      const f = fz(p.id);
      const cred = (v.creds || []).find((c) => c.id === p.cred);
      const g = cred && p.principal ? (cred.grants || []).find((x) => x.principal && x.principal.id === (p.convNow || p.principal.id)) : null;   // row B-8e40: its access stands under the id it has now
      return {
        ...p, headers: f ? f.headers || {} : {}, bodySha: f ? f.bodySha || null : null,
        tier: g ? g.tier : null, shape: p.offersAlways ? F.shapeOf({ method: p.method, host: p.host, path: p.path }) : null,
        todoId: (state.items[p.id] || {}).todoId || null, receipt: (state.items[p.id] || {}).receipt || null, ...objectOf(p),
      };
    });
  }
  /** null while the proposal's principal still holds API access to a live credential; else the reason it ended. */
  function liveness(a, credIds, mountsHeld = false) {
    return (p) => {
      // B-f276 family unit 2 (the census's MS1): a mount's lent client is UNKNOWN while mounts.json is held — never «removed»
      if (!credIds.has(p.cred)) return mountsHeld && String(p.cred || '').startsWith('mount:') ? null : 'the account was removed';
      let mine = null;
      if (p.convUnsaid) return null;   // row B-8e40: whose it is now is not known, or not shown: a card never ENDS on it
      if (require('./groups-hold.js').held() || (p.principal && p.principal.groupsUnreadable === true)) return null;   // Task Groups held unread, or the card filed while they were: its tier is unknown — a card never ENDS on it («withdrawn» would be false)
      { let gu = true; try { gu = grantsUnread() === true; } catch { gu = true; } if (gu) return null; }   // r3059 wall: the grants unread — the tier is unknown, a card never ENDS on it («withdrawn» would be false)
      try { mine = a.creds(ctxOf(p)); } catch { return null; }   // an unreadable tier decides nothing
      return mine && mine.ok && !(mine.creds || []).some((c) => c.id === p.cred) ? 'API access to this account was withdrawn' : null;
    };
  }
  async function receiptFor(p, st) {
    // r11877 S4: the message says the owed word while the card's line is not on disk (the orchestrator's own word, by proposal id)
    const a = A(), owed = !!(a && typeof a.lineOwedOf === 'function' && a.lineOwedOf(p.id));
    const text = C.receiptText(p, { owed });
    if (!text || !p.conv || !deliver) return;
    // row B-8e40: told to the conversation that asked, by the id it has now. Not known just now: owed still, asked again at the next pass (the orchestrator says when the list reads), as long as any receipt is
    // (24 h). Not shown: nothing is sent on a guess; the card says how it ended, and its journal line why nobody was told
    if (p.convUnsaid === 'unread') return;
    if (p.convUnsaid) { st.receipt = { at: now(), how: 'kept', fate: C.fateOf(p) }; log.warn(`[channel-api-cards] ${p.id}: how it ended was told to nobody — which conversation asked for it is not shown by the ids VibeSpace keeps`); return; }
    // asked again at each step, not of the records this pass began with: a change may have landed in a wait since
    // (a hold that began meanwhile: not known again, so it is told to nobody yet and stays owed, as above)
    const nowOf = () => (a && typeof a.askerOf === 'function' && a.askerOf(p.id)) || {}, w0 = nowOf(); if (w0.unread) return;
    let to = w0.id || p.convNow || p.conv;
    let r = null;
    if (typeof deliver.deliverToConversation === 'function') {
      try { r = await deliver.deliverToConversation(to, text, { kind: 'notification', noWake: true, spendReason: 'channel-receipt', fromName: 'Channels · API' }); } catch (e) { r = { ok: false, reason: (e && e.message) || String(e) }; }
    }
    if (!(r && r.ok) && typeof deliver.stashFor === 'function') {
      const w1 = nowOf(); if (w1.unread) return;   // nothing went out
      to = w1.id || to;
      try { const st0 = deliver.stashFor(to, { source: 'channel-receipt', kind: 'notification', fromName: 'Channels · API', text, ref: p.id }); r = { ok: true, stashed: true, ...(st0 && st0.stored === false && (st0.taken || st0.kept) ? { notOnDisk: true } : {}) }; if (r.notOnDisk) log.warn(`[channel-api-cards] ${p.id}: the receipt ${st0.why}`); }   // r3919 (the class): TAKEN while the list is unread — the record carries the mark, as the Outbox's receipt does
      catch (e) { r = { ok: false, reason: (e && e.message) || String(e) }; }
    }
    st.receipt = { at: now(), ...(to !== p.conv ? { to } : {}), how: r && r.ok ? (r.stashed ? 'stashed' : 'delivered') : 'undelivered', fate: C.fateOf(p), ...(r && r.notOnDisk ? { notOnDisk: true } : {}) };
  }
  // r4023 (small): AN API receipt's mark has NO END after a restart that lost its entry (no «lost» like the Outbox's): nothing draws this
  // record's receipt today (no page, no CLI) — named here, not built; the day a drawer reads it, it gets the Outbox's end
  // r3919 / r3988 (A) ONE CLEARER: a receipt's mark leaves only on the stash's own word that its entry is IN THE FILE (stashOnDisk: a write
  // that LANDED holding it) — asked when the list reads again and when a write lands after none did; a lift whose write failed clears nothing
  const clearMarks = () => { try {
    if (!deliver || typeof deliver.stashOnDisk !== 'function') return;
    const marked = Object.entries(state.items).filter(([, st]) => st && st.receipt && st.receipt.notOnDisk);
    if (!marked.length) return;
    const byId = new Map(records().map((r) => [r.id, r]));   // ONE read of the records (never one a receipt)
    let n = 0;
    for (const [id, st] of marked) { const p = byId.get(id); if (p && p.conv && deliver.stashOnDisk(st.receipt.to || p.conv, id)) { delete st.receipt.notOnDisk; n++; } }
    if (n) save();
  } catch (e) { log.warn(`[channel-api-cards] the receipts' marks: ${(e && e.message) || e}`); } };
  try { if (deliver && typeof deliver.onStashLift === 'function') deliver.onStashLift(clearMarks); } catch { }
  try { if (deliver && typeof deliver.onStashLanded === 'function') deliver.onStashLanded(clearMarks); } catch { }

  // ── lane inline-receipts-compose-api: THE CLI READS IT INLINE (the owner: a command that performs an action answers
  // with its outcome; a message carries only what the actor could not learn from its own command) ──────────────────
  const waiting = new Map();   // proposal id → until when a CLI waits on it (each `collect` poll renews it)
  const fallbacks = new Map();   // proposal id → the one-shot sync that hands a held receipt to the message road
  /** A decided proposal's receipt is HELD while its CLI waits (receiptRoad `collecting` ⇒ inline); the fallback re-asks
   *  once the window would end — a CLI that stopped polling leaves it to the message road. */
  function heldInline(p) {
    const until = waiting.get(p.id) || 0;
    if (P.receiptRoad({ draftedBy: p.principal, kind: 'api' }, { collecting: until > now() }).road !== 'inline') return false;
    if (!fallbacks.has(p.id)) {
      const t = setTimeout(() => { fallbacks.delete(p.id); sync(); }, Math.max(0, until - now()) + 50);
      if (t.unref) t.unref();
      fallbacks.set(p.id, t);
    }
    return true;
  }
  /** THE COLLECT DOOR (GET /api/agent/channels/api/proposals/:id?collect=1 — the route asked the orchestrator first that
   *  the proposal is the caller's own): pending ⇒ the CLI waits (the hold renews); decided ⇒ read inline now, the card's
   *  words with it (`messaged` = the message road took it already). Serialized behind the sync. */
  function collect(id) {
    const r = chain.then(() => {
      const k = String(id || '');
      const p = records().find((x) => x.id === k);
      if (!p) return {};
      if (p.status === 'pending' || p.status === 'running') { waiting.set(k, now() + collectWindowMs); return { collecting: true }; }
      const st = state.items[k] || (state.items[k] = { at: p.at });
      const how = st.receipt ? st.receipt.how : null;
      if (!how) { st.receipt = { at: now(), how: 'inline', fate: C.fateOf(p) }; save(); }
      waiting.delete(k);
      const t = fallbacks.get(k); if (t) { clearTimeout(t); fallbacks.delete(k); }
      return { collected: !how || how === 'inline', messaged: how === 'delivered' || how === 'stashed', receiptText: C.receiptText(p, { inline: true }) };
    });
    chain = r.catch(() => {});
    return r;
  }

  /** row B-60d4: AN ITEM FILED BEFORE A CUT WAS SAID gets its card again, once — the one in the store has a line that ends early and
   *  nothing that says so. `st.whole` = looked at (an item this version files is right from the start); For you held unread: looked at
   *  once it reads. → did the link state change */
  function redrawCut(p, st) {
    if (st.whole || !todos('get') || !todos('setCard') || (todos('isHeldUnread') && userTodos.isHeldUnread())) return false;
    const it = userTodos.get(st.todoId), want = C.forYouOf(p).card, drawn = (c) => JSON.stringify([c.tech, c.cut]);
    try { if (it && it.status === 'open' && it.card && drawn(it.card) !== drawn(want)) userTodos.setCard(st.todoId, want); }
    catch (e) { log.warn(`[channel-api-cards] ${p.id}: its For-you item could not be drawn again (${(e && e.code) || 'an error'}) — tried again at the next pass`); return false; }
    st.whole = true;
    return true;
  }

  const todos = (fn) => !!userTodos && typeof userTodos[fn] === 'function';
  let stopped = false, chain = Promise.resolve();
  async function doSync() {
    const a = A();
    if (stopped || !a || typeof a.ownerView !== 'function') return;
    if (typeof a.isHeldUnread === 'function' && a.isHeldUnread()) return;   // r3005: the proposals are UNREAD — the cards file, close and drop nothing until they read
    let recs = records();
    const view = a.ownerView() || {}, credIds = new Set((view.creds || []).map((c) => c.id));
    const ends = C.sweepVerdicts(recs, { now: now(), live: liveness(a, credIds, !!view.mountsHeld) });
    // S-channels (主开发 r12121): reject is async now — a sweep's ending (expired, withdrawn) awaits nothing, its mark and hand land in THIS
    // turn as before (records() below reads them); a refusal comes back as a rejected promise, said as the throw was
    for (const v of ends) { const said = (e) => log.warn(`[channel-api-cards] ${v.id} was not ${v.by}: ${(e && e.message) || e}`); try { const r = a.reject(v.id, { by: v.by, reason: v.reason }); if (r && typeof r.catch === 'function') r.catch(said); } catch (e) { said(e); } }
    if (ends.length) recs = records();
    let dirty = ends.length > 0;
    // 主开发 r5809's should — ONE FOR-YOU ITEM A CARD: the waiting calls of one conversation and account that make a card of MANY (two or
    // more) are ONE pointer item (G.forYouOfCard: its door opens the account's API access, where the card waits); a card of one keeps
    // the call's own item. A call's own item filed before its card grew is closed with that fact (it moved onto the card), and filed
    // again (reopened) if the card shrinks back to it
    const cards = new Map(G.cardsOf(recs, { now: now() }).filter((m) => !G.drawsAlone(m)).map((m) => [m.key, m]));
    const onCard = new Set([...cards.values()].flatMap((m) => m.lines.map((l) => l.id)));
    for (const p of recs) {
      const st = state.items[p.id] || (state.items[p.id] = { at: p.at });
      if (p.status === 'pending') {
        if (onCard.has(String(p.id))) {
          if (st.todoId && !st.moved && todos('resolveAnswered')) {
            try { userTodos.resolveAnswered([st.todoId], 'channel-api', { apiOutcome: { key: G.WORDS.moved, params: {} } }); st.moved = true; dirty = true; }
            catch (e) { log.warn(`[channel-api-cards] ${p.id}: its own item did not move onto the card (${(e && e.message) || e})`); }
          }
          continue;
        }
        if (st.todoId && !st.moved && redrawCut(p, st)) dirty = true;
        if ((st.todoId && !st.moved) || !todos('add')) continue;
        try { const it = userTodos.add(INBOX_KEY, { ...C.forYouOf(p), origin: 'channels' }); st.todoId = (it && it.id) || null; st.whole = true; delete st.moved; dirty = true; }
        catch (e) { log.warn(`[channel-api-cards] ${p.id}: the For-you item was not filed (${(e && e.message) || e}) — the chat and the Outbox still show it`); }
        continue;
      }
      if (p.status === 'running') continue;
      if (st.moved) { delete st.moved; st.answered = true; dirty = true; }   // its own item says it moved onto the card; the card's item ends below
      if (st.todoId && !st.answered && userTodos && typeof userTodos.resolveAnswered === 'function') {
        try { userTodos.resolveAnswered([st.todoId], 'channel-api', C.resolvedFactOf(p)); st.answered = true; dirty = true; }
        catch (e) { log.warn(`[channel-api-cards] ${p.id}: its For-you item did not end (${(e && e.code) || 'an error'}) — tried again at the next pass`); }   // row B-46db: never marked as told (the list may be held unread)
      }
      if (!st.receipt && now() - (p.decidedAt || p.at || 0) < C.TTL_MS && heldInline(p)) continue;   // its CLI is reading it inline
      if (!st.receipt && now() - (p.decidedAt || p.at || 0) < C.TTL_MS) { await receiptFor(p, st); dirty = true; }
      else if (!st.receipt) { st.receipt = { at: now(), how: 'too-old', fate: C.fateOf(p) }; dirty = true; }
    }
    const held = new Set(recs.map((p) => p.id));
    for (const id of Object.keys(state.items)) if (!held.has(id)) { delete state.items[id]; dirty = true; }
    // the cards' items: filed again only when what they say changed (the count, the classes, the names); ended by THIS producer once
    // the card is no card of many (each call then has its own item, or none waits)
    for (const m of cards.values()) {
      const cs = state.cards[m.key] || (state.cards[m.key] = {});
      const sig = JSON.stringify([m.lines.length, m.counts, m.who, m.credLabel]), ids = m.lines.map((l) => l.id);
      if (JSON.stringify(cs.ids || []) !== JSON.stringify(ids)) { cs.ids = ids; dirty = true; }   // its calls: the facts its end is judged on
      if ((cs.todoId && cs.sig === sig) || !todos('add')) continue;
      try { const it = userTodos.add(INBOX_KEY, { ...G.forYouOfCard(m), origin: 'channels' }); cs.todoId = (it && it.id) || null; cs.sig = sig; dirty = true; }
      catch (e) { log.warn(`[channel-api-cards] the For-you item of a card (${m.lines.length} calls) was not filed (${(e && e.message) || e}) — the chat and the API access still show it`); }
    }
    for (const [k, cs] of Object.entries(state.cards)) {
      if (cards.has(k)) continue;
      // its item ends only on a fact about ITS calls (one decided, expired or withdrawn; the card back to one): a list that names none of
      // them (a torn record set aside — the view empty) drops the link row only, as a call's own row is dropped: a person's item is never
      // closed on a list the hub cannot read as itself
      const known = Array.isArray(cs.ids) && cs.ids.some((id) => held.has(id));
      if (known && cs.todoId && todos('resolveAnswered')) { try { userTodos.resolveAnswered([cs.todoId], 'channel-api'); } catch (e) { log.warn(`[channel-api-cards] a card's item did not end (${(e && e.message) || e}) — kept, ended at the next pass`); continue; } }
      delete state.cards[k]; dirty = true;
    }
    if (dirty) save();
  }
  /** Serialized: a sweep's own reject broadcasts again, which queues one more pass behind this one. */
  function sync() { chain = chain.then(doSync).catch((e) => log.warn(`[channel-api-cards] sync failed: ${(e && e.message) || e}`)); return chain; }
  const onUpdate = (msg) => { if (msg && msg.type === 'channel-api-updated') sync(); };
  const tick = timer ? setInterval(sync, SWEEP_EVERY_MS) : null;
  if (tick && tick.unref) tick.unref();
  if (timer) setTimeout(sync, 0);
  return { records, sync, onUpdate, collect, stop: () => { stopped = true; if (tick) clearInterval(tick); for (const t of fallbacks.values()) clearTimeout(t); fallbacks.clear(); } };
}

module.exports = { create, INBOX_KEY };
