'use strict';
/**
 * server/load-line.js — THE LOAD LINE's QUEUE (主开发 r6974; the verdict is PURE src/load-line.js — read its head first).
 *
 * The attach (src/ws-handler.js) enters here in its pending window, before its first whole-tail read of a conversation whose history
 * is not loaded, and leaves at «rebuild settled» or at any exit (one try / finally). `enter` answers a TICKET once the ask may go on:
 *   · a slot taken (the conversation was not in the making and fewer than the bound are) — the asker loads it;
 *   · a pass (its history is loaded, or the line is off: the release's road) — nothing is held;
 *   · null — the asker left while it waited (its socket closed, a newer attach of its window owns it): it reads nothing.
 * A second asker of a conversation in the making JOINS it and waits: when the loader leaves after its rebuild the joiners pass (loaded);
 * when the loader leaves before loading, the first joiner takes the slot over — the slot stays the conversation's. While an ask waits
 * it is acked at the attach's own cadence; never after it leaves. A slot past SLOT_DEADLINE_MS is let go of (journal line), never held
 * silently. Every wait here is a promise; nothing blocks the loop; no file is touched.
 *
 * ONE SEAM (rollback, and every leg's red control): VIBESPACE_LOAD_LINE — read once at load; setLoadLineBound(n | Infinity) in-process.
 */
const LL = require('../load-line.js');

let bound = LL.boundOf(process.env.VIBESPACE_LOAD_LINE);
let deadlineMs = LL.SLOT_DEADLINE_MS;
let ackMs = require('../attach-read.js').ATTACH_ACK_MS;   // THE attach's one clock — the same constant, never a copy (r7109 (4)); settable for the legs
let now = () => Date.now();
let journal = (line) => { try { console.warn(line); } catch { } };
{ const said = LL.seamWords(process.env.VIBESPACE_LOAD_LINE); if (said) journal(said); }   // r7039 (2): a malformed seam is SAID once at the start

const slots = new Map();      // key → { key, since, waitedMs, loader: ticket, joiners: [entry], timer, letGo: bool }
const waiting = [];           // entries waiting for a slot: { key, bulk, seq, at, sock, wanted, loaded, ack, timer, resolve }
let seq = 0;
const st = { admitted: 0, joined: 0, passed: 0, left: 0, letGo: 0, peak: 0, handedOver: 0 };
const loadingAcks = new Set();   // r7039 (d): slot tickets acking from their admission until the rebuild's own progress acks

const counted = () => { let n = 0; for (const s of slots.values()) if (!s.letGo) n++; return n; };
const notePeak = () => { const n = counted(); if (n > st.peak) st.peak = n; };

function stopAck(e) { if (e && e.timer) { clearInterval(e.timer); e.timer = null; } }
function settle(e, ticket) { stopAck(e); try { e.resolve(ticket); } catch { } }
const isWanted = (e) => { try { return typeof e.wanted === 'function' ? !!e.wanted() : true; } catch { return false; } };
const isLoaded = (e) => { try { return typeof e.loaded === 'function' ? !!e.loaded() : false; } catch { return false; } };

function passTicket(key) { st.passed++; return { key, kind: 'pass', leave() { } }; }

function takeSlot(e) {
  const t = now();
  const ticket = { key: e.key, kind: 'slot', left: false, acking: null, leave() { leave(ticket); },
    /** r7039 (d): from the admission the window is told at the attach's cadence — the warm and a remote fetch can be long */
    ackWhileLoading(fn) { if (ticket.left || ticket.acking || typeof fn !== 'function') return; ticket.acking = setInterval(() => { try { fn(); } catch { } }, ackMs); if (ticket.acking.unref) ticket.acking.unref(); loadingAcks.add(ticket); },
    /** …until the rebuild's own progress acks take over (or the ticket leaves) */
    quiet() { if (ticket.acking) { clearInterval(ticket.acking); ticket.acking = null; } loadingAcks.delete(ticket); } };
  const slot = { key: e.key, since: t, waitedMs: Math.max(0, t - (e.at || t)), loader: ticket, joiners: [], timer: null, letGo: false };
  slot.timer = setTimeout(() => letGo(slot), deadlineMs);
  if (slot.timer && slot.timer.unref) slot.timer.unref();
  slots.set(e.key, slot);
  st.admitted++; notePeak();
  settle(e, ticket);
  return ticket;
}

function letGo(slot) {
  if (slots.get(slot.key) !== slot || slot.letGo) return;
  slot.letGo = true; st.letGo++;
  journal(LL.letGoWords({ key: slot.key, waitedMs: slot.waitedMs, heldMs: now() - slot.since, deadlineMs, waiting: waiting.length }));
  pump();
}

/** A slot's loader leaves (its rebuild settled, or it exits): its joiners pass when the history is loaded now; otherwise the first
 *  joiner still wanted takes the slot over (the conversation keeps it); with none, the slot is free and the next waiter goes. */
function leave(ticket) {
  if (!ticket || ticket.left) return;
  ticket.left = true;
  if (typeof ticket.quiet === 'function') ticket.quiet();
  const slot = slots.get(ticket.key);
  if (!slot || slot.loader !== ticket) return;
  if (slot.timer) { clearTimeout(slot.timer); slot.timer = null; }
  slots.delete(ticket.key);
  const joiners = slot.joiners.splice(0);
  let heir = null;
  for (const j of joiners) {
    if (!isWanted(j)) { st.left++; settle(j, null); continue; }
    if (isLoaded(j)) { settle(j, passTicket(j.key)); continue; }
    if (!heir) { heir = j; continue; }
    waiting.push(j);   // after the heir, they join it again at the pump below
  }
  if (heir) { st.handedOver++; takeSlot(heir); }
  pump();
}

/** Free slots go to waiters: a person's first, then a bulk resume's; each is asked again (wanted, loaded, held) at its turn. */
function pump() {
  for (;;) {
    const i = LL.nextWaiter(waiting);
    if (i < 0) return;
    const e = waiting[i];
    if (!isWanted(e)) { waiting.splice(i, 1); st.left++; settle(e, null); continue; }
    const v = LL.admitVerdict({ bound, inMaking: counted(), held: slots.has(e.key), loaded: isLoaded(e) });
    if (v === 'pass') { waiting.splice(i, 1); settle(e, passTicket(e.key)); continue; }
    if (v === 'join') { waiting.splice(i, 1); slots.get(e.key).joiners.push(e); st.joined++; continue; }
    if (v === 'take') { waiting.splice(i, 1); takeSlot(e); continue; }
    return;   // 'wait': no slot free
  }
}

/** THE ENTRY. `key` = the conversation (the hub's session id); `bulk` = the first attach of a paced «Resume all»'s conversation;
 *  `sock` = the asking socket (its waiters leave when it closes); `wanted()` = still worth reading (its socket open, its window not
 *  owned by a newer attach); `loaded()` = its history loaded now; `ack()` = the attach's queued ack, sent every ackMs while it waits.
 *  → Promise<ticket | null> */
function enter(key, { bulk = false, sock = null, wanted = null, loaded = null, ack = null } = {}) {
  const k = String(key);
  return new Promise((resolve) => {
    const e = { key: k, bulk: !!bulk, seq: ++seq, at: now(), sock, wanted, loaded, ack, timer: null, resolve };
    const v = LL.admitVerdict({ bound, inMaking: counted(), held: slots.has(k), loaded: isLoaded(e) });
    if (v === 'pass') return settle(e, passTicket(k));
    if (!isWanted(e)) { st.left++; return settle(e, null); }
    if (v === 'take' && !waiting.length) return void takeSlot(e);
    if (typeof ack === 'function') { e.timer = setInterval(() => { try { ack(); } catch { } }, ackMs); if (e.timer.unref) e.timer.unref(); }
    if (v === 'join') { slots.get(k).joiners.push(e); st.joined++; return; }
    waiting.push(e);
    pump();
  });
}

/** A socket closed: its waiters (in the line or joined to a slot) leave in this turn, unread. A loader is not touched here — its own
 *  attach sees its socket gone and leaves through its finally. */
function dropSocket(sock) {
  if (!sock) return 0;
  let n = 0;
  for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].sock === sock) { const [e] = waiting.splice(i, 1); st.left++; n++; settle(e, null); }
  for (const s of slots.values()) for (let i = s.joiners.length - 1; i >= 0; i--) if (s.joiners[i].sock === sock) { const [e] = s.joiners.splice(i, 1); st.left++; n++; settle(e, null); }
  if (n) pump();
  return n;
}

/** r7039 (c): a NEWER attach of a window arrived on this socket — the older waiters it supersedes (their `wanted` false now) leave at
 *  once, unread, their acks stopped; never waiting for the pump to reach them. */
function dropUnwanted(sock) {
  if (!sock) return 0;
  let n = 0;
  for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].sock === sock && !isWanted(waiting[i])) { const [e] = waiting.splice(i, 1); st.left++; n++; settle(e, null); }
  for (const s of slots.values()) for (let i = s.joiners.length - 1; i >= 0; i--) if (s.joiners[i].sock === sock && !isWanted(s.joiners[i])) { const [e] = s.joiners.splice(i, 1); st.left++; n++; settle(e, null); }
  if (n) pump();
  return n;
}

const ackTimers = () => waiting.filter((e) => e.timer).length + [...slots.values()].reduce((m, s) => m + s.joiners.filter((e) => e.timer).length, 0);
const stats = () => ({ ...st, bound, inMaking: counted(), slots: slots.size, waiting: waiting.length, joined: [...slots.values()].reduce((m, s) => m + s.joiners.length, 0), ackTimers: ackTimers(), loadingAcks: loadingAcks.size, deadlineMs, ackMs });
/** THE SEAM: n ≥ 1, or Infinity (no bound — the release's road). The legs' red control; a rollback without a release. */
function setLoadLineBound(n) { bound = n === Infinity ? Infinity : (Number.isInteger(n) && n >= 1 ? n : LL.BOUND_DEFAULT); pump(); return bound; }
/** For the legs: the deadline, the ack cadence, the clock and the journal (in-process only). Nothing reads a setting. */
function setLoadLineTimes(o = {}) {
  if (Number.isFinite(o.deadlineMs) && o.deadlineMs > 0) deadlineMs = o.deadlineMs;
  if (Number.isFinite(o.ackMs) && o.ackMs > 0) ackMs = o.ackMs;
  if (typeof o.now === 'function') now = o.now;
  if (typeof o.journal === 'function') journal = o.journal;
}
/** For the legs: a clean line (no slot, no waiter, the counts at 0). */
function resetLoadLine() {
  for (const s of slots.values()) if (s.timer) clearTimeout(s.timer);
  for (const e of waiting) stopAck(e);
  for (const t of [...loadingAcks]) t.quiet();
  slots.clear(); waiting.length = 0; seq = 0;
  for (const k of Object.keys(st)) st[k] = 0;
}

module.exports = { enter, dropSocket, dropUnwanted, stats, setLoadLineBound, setLoadLineTimes, resetLoadLine };
