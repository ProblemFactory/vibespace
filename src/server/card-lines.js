'use strict';
/**
 * card-lines.js — E7 STEP THREE «A LIVE CARD LEARNS ITS LINE» (memo 3 §E7 laws 2–4; 主开发 r10696 / r10702; lane bl-chat-a). ORCH.
 *
 * A card the hub made from the live stream (or rebuilt from the transcript's tail) carries no file line: the slab's cards do (the
 * converter hands each record its line), the live ones never did. Here a live card LEARNS its line from the transcript itself:
 *  · WHEN (r10702 (a)): at the TURN's END (the parse's `result`, and the device feed's twin) and AT NEED (a jump that meets a card
 *    with no line asks once, inside its own wait — routes/sessions.js `lines=1`). Never on a timer.
 *  · HOW (主开发's law 1): the fold worker reads the keys of the lines past the resident's stamp (src/transcript-folds.js keysAt) and a
 *    line is placed ONLY when the record at it carries that very key, READ BACK by a parse — u: its top-level uuid; t: a tool_use
 *    block with that id; m: its message's id AND the card's own block (type, length, head). No order of the vendor's records is
 *    assumed: a key two lines carry, or none, places nothing.
 *  · NOTHING ON THE LOOP (主开发's law 2): the walk and the parse run in the fold worker; the hub keeps a line on a card it already holds
 *    and no more (no column, no number of its own: the next walk starts past the highest line its cards hold, else at the stamp).
 *  · THE MARK (law 1): the stamp's inode is the file the resident was read from — a file that is not it (an adopted fork, a replaced
 *    file) places nothing. A PAIRED MACHINE's conversation places nothing (its road is closed since step one: the index road stays,
 *    said in kb-api.md); a harness whose cards carry no record uuid (CARD_UUID false) places nothing.
 *  · LAW 3, THE RE-KEY: a card keyed by its own bytes' hash (a typed prompt, `h:`) whose record lands is re-keyed to the record's
 *    key — the id a slab of the file gives it (`<prefix>:u:<uuid>`). A card whose answer a person still owes (a pending permission or
 *    ask) is left WHOLE, re-keyed at the first landing after it settles (r10702 (b): no alias, never two ids for one card).
 *  · ONE OP A LANDING (主开发's law 4): `{op: 'lines', lines: {id: line}, rekeys: [{from, to}]}` through the conversation's normalizer —
 *    every page of the conversation gets it (the op ring); kb-api.md.
 * LAW 4, THE CARD KINDS: `kindOf` classes every card's key — FILE-BACKED (m:, u:, t:, a frame-stamped h:) or HUB-ONLY (s<seq>, an h:
 * with no record uuid, the fixed ids of the hub's own makers) — and test-card-lines holds every minting site to a row.
 */
const KEYS_MAX = 256;   // one landing's ask (src/transcript-folds.js KEYS_MAX): the newest cards first
const HEAD = 64;        // an m: card's block head, read back against its record's block
const HUB_ONLY = /^s\d+$/;   // message-window _nextId's s-fallback (transcript-service HUB_ONLY's twin, without the .n)

/** a card id's record part without its prefix and its .n (`<prefix>:<recordKey>[.n]`) */
function keyPartOf(id) {
  const s = String(id == null ? '' : id), i = s.indexOf(':');
  return i < 0 ? '' : s.slice(i + 1).replace(/\.\d+$/, '');
}
const anchorable = (u) => { try { return require('../history-at.js').anchorable(u); } catch { return false; } };
/** an m: card's block, the way the record's own block is read back (text or thinking: its type, its length, its head) */
function blockOf(m) {
  const b = m && Array.isArray(m.content) ? m.content[0] : null;
  const text = b && typeof b.text === 'string' ? b.text : null;
  return b && (b.type === 'text' || b.type === 'thinking') && text !== null ? { type: b.type, len: text.length, head: text.slice(0, HEAD) } : null;
}
/** LAW 4 (PURE): the card's kind by its key → 'file' | 'hub' */
function kindOf(m) {
  const rk = keyPartOf(m && m.id);
  if (!rk || HUB_ONLY.test(rk)) return 'hub';
  if (/^[mut]:/.test(rk)) return 'file';
  if (rk.startsWith('h:') && anchorable(m.uuid)) return 'file';   // a typed prompt the wrapper stamped with its record's uuid
  return 'hub';
}
/** the ask of one card with no line (PURE) → {k, v, b?, rekey?} | null */
function askOf(m) {
  if (!m || Number.isFinite(m.srcLine) || kindOf(m) !== 'file') return null;
  const rk = keyPartOf(m.id);
  if (rk.startsWith('m:')) { const b = blockOf(m); return b ? { k: 'm', v: rk.slice(2), b } : null; }
  if (rk.startsWith('u:')) return { k: 'u', v: rk.slice(2) };
  if (rk.startsWith('t:')) return { k: 't', v: rk.slice(2) };
  return { k: 'u', v: m.uuid, rekey: true };   // h: with its record's uuid (kindOf said so)
}
/** the ids whose answer a person still owes (left whole: no line, no re-key until they settle) */
function owedIds(mm) {
  const out = new Set();
  try { for (const a of (typeof mm.pendingAsks === 'function' ? mm.pendingAsks() : [])) if (a && a.msgId) out.add(a.msgId); } catch { }
  for (const m of mm.messages || []) if (m && m.permission && typeof m.permission === 'object' && !m.permission.resolved) out.add(m.id);   // an ask still open (message-manager: `resolved` set when it settles)
  for (const m of (mm._afloat || [])) if (m && m.id) out.add(m.id);   // a person's message the agent has not read yet
  return out;
}

/** THE RE-KEY of one card in the normalizer's own maps (law 3): its id moves in every Map and Set the normalizer and its window
 *  keep (by key, or by value) — never two ids for one card. → true when moved */
function rekeyCard(mm, from, to) {
  if (!mm || !from || !to || from === to || (mm.messageIndex && mm.messageIndex.has(to))) return false;
  const card = mm.messageIndex && mm.messageIndex.get(from);
  if (!card) return false;
  const move = (x) => {
    if (x instanceof Map) {
      if (x.has(from)) { const v = x.get(from); x.delete(from); x.set(to, v); }
      for (const [k, v] of x) if (v === from) x.set(k, to);
    } else if (x instanceof Set) { if (x.has(from)) { x.delete(from); x.add(to); } }
  };
  for (const k of Object.keys(mm)) { const v = mm[k]; if (v instanceof Map || v instanceof Set) move(v); }
  card.id = to;
  return true;
}

/** ONE PLACING of a live conversation's cards (async; the walk and the parse in the fold worker). `ids`: at need, the cards a jump
 *  meets (else every card with no line, newest first). → { placed, rekeyed, said } — `said` names why nothing was placed */
async function place(session, { ids = null, prefix = null } = {}) {
  const mm = session && session._normalizer;
  if (!mm || !Array.isArray(mm.messages)) return { placed: 0, rekeyed: 0, said: 'no-cards' };
  if (session.host) return { placed: 0, rekeyed: 0, said: 'paired-machine' };
  let cardUuid = false;
  try { cardUuid = require('../harnesses').get(session.backend || 'claude')?.Normalizer?.CARD_UUID === true; } catch { cardUuid = false; }
  if (!cardUuid) return { placed: 0, rekeyed: 0, said: 'harness' };
  const stamp = session._residentStart && Number.isFinite(session._residentStart.byte) && session._residentStart.ino != null ? session._residentStart : null;
  const bsid = session.backendSessionId || session.claudeSessionId || null;
  if (!stamp || !bsid) return { placed: 0, rekeyed: 0, said: 'no-stamp' };
  const fp = require('../session-store.js').knownPathOf(bsid, session.cwd || '');
  if (!fp) return { placed: 0, rekeyed: 0, said: 'no-file' };
  const owed = owedIds(mm), want = ids ? new Set(ids) : null, asks = [];
  let top = -1;
  for (const m of mm.messages) if (m && Number.isFinite(m.srcLine) && m.srcLine > top) top = m.srcLine;
  for (let i = mm.messages.length - 1; i >= 0 && asks.length < KEYS_MAX; i--) {
    const m = mm.messages[i];
    if (!m || owed.has(m.id) || (want && !want.has(m.id))) continue;
    const a = askOf(m);
    if (a) asks.push({ ...a, id: m.id });
  }
  if (!asks.length) return { placed: 0, rekeyed: 0, said: 'nothing-to-place' };
  // the walk's start: past the highest line a card holds (a turn's end), else the stamp — at need from the stamp (a card the earlier
  // walks could not place may lie anywhere in the resident)
  const q = { kind: 'keysAt', ino: stamp.ino, keys: asks.map(({ k, v, b }) => (b ? { k, v, b } : { k, v })) };
  if (!want && top >= 0) q.from = top + 1; else q.fromByte = stamp.byte;
  let ans = null;
  try { ans = await require('../adapters/codex.js').transcriptFoldsAsync(fp, 'claude', q); } catch { ans = null; }
  if (!ans) return { placed: 0, rekeyed: 0, said: 'not-read' };
  if (ans.moved) return { placed: 0, rekeyed: 0, said: 'file-moved' };
  const pre = prefix || mm.sessionId || null, lines = {}, rekeys = [];
  for (const [i, line] of Object.entries(ans.lines || {})) {
    const a = asks[Number(i)], card = a && mm.messageIndex && mm.messageIndex.get(a.id);
    if (!card || Number.isFinite(card.srcLine) || owedIds(mm).has(card.id) || !Number.isInteger(line)) continue;   // it moved, settled or was placed meanwhile
    card.srcLine = line;
    let id = card.id;
    if (a.rekey && pre) { const to = `${pre}:u:${a.v}`; if (rekeyCard(mm, id, to)) { rekeys.push({ from: id, to }); id = to; } }
    lines[id] = line;
  }
  const placed = Object.keys(lines).length;
  if (placed && typeof mm._emit === 'function') mm._emit({ op: 'lines', lines, ...(rekeys.length ? { rekeys } : {}) });
  return { placed, rekeyed: rekeys.length, said: placed ? null : 'none-held', lines, rekeys };
}

/** THE TURN's END (the parse's `result`, the device feed's twin): one placing, fire-and-forget — never awaited by the stream */
const inFlight = new WeakSet();
function turnEnded(session) {
  if (!session || inFlight.has(session)) return;
  inFlight.add(session);
  place(session).catch(() => null).finally(() => inFlight.delete(session));
}

module.exports = { place, turnEnded, askOf, kindOf, keyPartOf, blockOf, rekeyCard, owedIds, KEYS_MAX, HEAD };
