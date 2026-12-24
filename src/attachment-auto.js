'use strict';
/**
 * B-5ab4 step 3 part B, UNIT 2 (lane bl-vault, 主开发 r6653 / r6655; the plan: lane nl-mounts' read.md items 2, 4, 7, 8, 9; the
 * rulings r6592 F1, F2, A1–A9): A CHANNEL MESSAGE's ATTACHMENTS FETCHED BY THEMSELVES. The owner: «附件单文件小于200MB的就自动抓下来，
 * 其它的等我用的时候再抓，一样不删» and «200MB变成可配置的选项，最大无限».
 *
 * PURE (no I/O, no clock — the caller hands `at`): the size's STEPS (r6655: one choice row, Off … No limit, the stored value a
 * number of megabytes with ONE value for no limit), the verdict for one file, the byte bound a by-itself fetch may land, the FINDS
 * written on unit 1's file record (src/channel-files.js: kept / over / gone / removed — r6592 A3: never paid twice), and the
 * queue's bound with its overflow (r6655: nothing the door was handed is silently never fetched — an overflow owes the account's
 * keep pass again from where the dropped entries stand).
 */
const NO_LIMIT = -1;   // the ONE stored value that means «no limit» (a later step added changes no stored setting)
const AUTO_STEPS = Object.freeze([0, 50, 100, 200, 500, 1024, 2048, 5120, 10240, NO_LIMIT]);   // MB; 0 = Off (nothing by itself)
const AUTO_DEFAULT = 200;
const MB = 1024 * 1024;
const QUEUE_MAX = 2000;   // the files one account's queue holds; past it the OLDEST are dropped and the keep pass is owed again

/** The stored setting → MB, or NO_LIMIT. A number no step names still works as itself; anything else reads the default. */
function autoMBOf(v) {
  const n = Number(v);
  if (n === NO_LIMIT) return NO_LIMIT;
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : AUTO_DEFAULT;
}
/** The most bytes a fetch BY ITSELF may land: Infinity under «no limit» (only the disk's floor stops it); 0 = Off. */
function boundOf(v) { const mb = autoMBOf(v); return mb === NO_LIMIT ? Infinity : mb * MB; }
/** A raise: the new setting lands more than the old one (Off → anything, anything → no limit). It starts the keep pass (F2). */
function isRaise(from, to) { return boundOf(to) > boundOf(from); }

/** The finds unit 2 writes on the record (files.mark): `at` the caller's clock. */
const cutFind = (bound, bytes, at) => ({ over: { by: 'cut', bytes, size: bound, at } });
const lengthFind = (bytes, bound, at) => ({ over: { by: 'length', bytes, size: bound, at } });
const goneFind = (status, at) => ({ gone: { status, at } });
/** r7197 MUST 3: a road that is NOT streamed (an adapter that answers the whole body in memory) keeps the release's memory bound for a
 *  fetch by itself AND a person's open, whatever the size — its find says so by its own word, and no raise re-opens it. */
const memoryFind = (bytes, max, at) => ({ over: { by: 'memory', bytes, size: max, at } });
const sizeOf = (o) => { if (!o || o.size === null || o.size === undefined) return Infinity; const n = Number(o.size); return Number.isFinite(n) ? n : Infinity; };   // a size stored under no limit (JSON writes Infinity as null) is no limit — never 0
/**
 * THE VERDICT for one file of a stored message — its vendor-stated size (null when the vendor states none: every Lark file),
 * unit 1's record of it (or null), the setting:
 *   off      — the setting is Off: nothing by itself;
 *   kept     — its bytes are on disk;
 *   gone     — the vendor no longer serves it (remembered: never asked again by itself; a person's press opens it);
 *   removed  — the person's own storage limit removed it (remembered, the same);
 *   over     — found larger than the size, and the size not raised past what it was then (a RAISE re-opens only this kind, A3);
 *   wait     — its STATED size is over the size: nothing is fetched; `find` marks it (fetched when a person opens it);
 *   fetch    — fetch it by itself, the stream cut at `bound` (an unstated size, A7: cut there, the temp removed, nothing lands).
 *   later    — r7334: it failed by itself in THIS round: not before the next fresh arrival;
 *   aside    — r7334: a low disk cut it: its one more try waits for room (`need`) above the floor.
 */
function verdictOf({ stated = null, record = null } = {}, setting, { memoryMax = null, round = null } = {}) {
  const size = boundOf(setting);
  if (size === 0) return { v: 'off' };
  const mem = Number(memoryMax) > 0 ? Number(memoryMax) : null;   // the road's memory bound (r7197): null on a streamed road
  const bound = mem !== null ? Math.min(size, mem) : size;
  const r = record || {};
  if (r.kept) return { v: 'kept' };
  if (r.gone) return { v: 'gone' };
  if (r.removed) return { v: 'removed' };
  if (r.over && r.over.by === 'memory') return { v: 'over' };   // the connection's bound, not the size: no raise re-opens it
  // r7334: a file that FAILED by itself (its count, its round) or that a LOW DISK cut (its bytes, its tries) — a RAISE lifts both
  if (r.over && (r.over.by === 'failures' || r.over.by === 'disk') && !(size > sizeOf(r.over))) {
    if (r.over.stopped) return { v: 'over' };   // at its bound: only a person's open (or a raise) asks again
    if (r.over.by === 'failures' && round !== null && r.over.round === round) return { v: 'later' };   // failed in THIS round: never again before a fresh arrival
    if (r.over.by === 'disk') { const st = Number(stated); return { v: 'aside', need: Math.max(stated != null && stated !== '' && Number.isFinite(st) ? st : 0, Number(r.over.received) + 1) }; }   // its one more try waits for room above the floor greater than what it got (and room for its stated size)
  }
  if (r.over && r.over.by !== 'failures' && r.over.by !== 'disk' && !(size > sizeOf(r.over))) return { v: 'over' };
  const s = Number(stated);
  if (stated != null && stated !== '' && Number.isFinite(s)) {
    if (mem !== null && s > mem) return { v: 'wait', find: memoryFind(s, mem) };   // more than this connection can fetch — never called
    if (s > size) return { v: 'wait', find: lengthFind(s, size) };
  }
  return { v: 'fetch', bound };
}
/** A vendor's answer that means «no longer served»: 404, 410, or its own «deleted» code (the adapter names it `gone`). */
const isGoneAnswer = (a) => !!a && (a.status === 404 || a.status === 410 || a.code === 'gone' || a.code === 'not-found');

const keyOf = (e) => [e.account, e.conv, e.msg, e.att].map((x) => String(x)).join('\0');
/** r7197 MUST 1: what a file NEEDS of the disk above the floor before a fetch by itself — its stated size; an unstated one, the bound
 *  it may land (the size, or the road's memory bound); under no limit with nothing stated, nothing beyond the floor itself. */
function needOf(stated, setting, { memoryMax = null } = {}) {
  const s = Number(stated);
  if (stated != null && stated !== '' && Number.isFinite(s) && s >= 0) return s;
  const b = Math.min(boundOf(setting), Number(memoryMax) > 0 ? Number(memoryMax) : Infinity);
  return Number.isFinite(b) ? b : 0;
}
/** r7197 (d): THE PAUSE's WAKE — it asks no vendor, it reads the disk — grows slower while nothing changes: 5 min, 10, 20 … at most 6 h
 *  (an append, a raise, or room again starts it over). */
const WAKE_FIRST_MS = 5 * 60e3, WAKE_MAX_MS = 6 * 3600e3;
const wakeAfter = (n) => Math.min(WAKE_MAX_MS, WAKE_FIRST_MS * 2 ** Math.max(0, Math.min(16, Math.floor(Number(n) || 0))));
/** A SPAN of stored history: { from, to } — `from` null = the newest, `to` absent = the end; two merged reach the newer and the older. */
function mergeSpan(span, from = null, to = undefined) {
  const f = from === null || from === undefined || !Number.isFinite(Number(from)) ? null : Number(from);
  const t = to === null || to === undefined || !Number.isFinite(Number(to)) ? undefined : Number(to);
  if (!span || typeof span !== 'object') return t === undefined ? { from: f } : { from: f, to: t };
  const nf = span.from === null || span.from === undefined || f === null ? null : Math.max(Number(span.from), f);
  const nt = span.to === undefined || span.to === null || t === undefined ? undefined : Math.min(Number(span.to), t);
  return nt === undefined ? { from: nf } : { from: nf, to: nt };
}
/* ══ r7334 / r7336: THE KEEP's STATE BY ONE WRITER ══════════════════════════════════════════════════════════════════════════════════
 * The account's keep state (rec.autoKeep) changes ONLY here: `keepStep(state, event)` → { state, asks, said }. The engine reads the
 * state at the moment of each event and writes back what this answers — no caller keeps a copy across a wait. The state:
 *   pass   — the RUNNING pass: its span { from, to? } (from: the newest time it reads, null = the newest; to: where it ends) and its
 *            PLACE — the account-wide pager's (src/server/channels-history-pager.js: the conversation, the record read last, the
 *            ceiling, the phase), OPAQUE here: the engine hands it at the TAKE, at a PAGE and at the hub's START (the restart rule);
 *            only a page of the same pass (its `start`) moves it, and a page that did not move it ENDS the pass (said once);
 *   owed   — a span owed and NOT yet taken: what is owed while a pass runs lands HERE, never in the pass, and the next TAKE takes it;
 *   queued — the queue's SHADOW: the span of what the account's one queue object (and its aside) holds, at every change of it;
 *   retry  — what failed by itself, folded into `owed` only at a FRESH ARRIVAL (never at a history page of the timed sync, never at
 *            a wake); round — raised at each fresh arrival (a file that failed in this round is not asked again before the next).
 *   again  — B-9692 (主开发 r17267): THE PASS THAT COMES BACK ONCE. The reader a page was read with before 2.369.458 passed by what stood behind more
 *            than a window of a thread's old replies, and the pass said that it was done. Absent = owed: a pass of its own over the whole history,
 *            taken when nothing else is owed, of which a conversation that was read right is passed by at its first page (`pass.again`); 'done'
 *            at its end. A record made new, and a whole history taken since, need none.
 * A state of another version, or a broken one, reads as NO RECORD: the whole history owed once (the engine says so, once). */
const KEEP_V = 3, FAIL_MAX = 3, DISK_TRIES = 2, ASIDE_MAX = 32;   // v 3 (the form): the pass carries the pager's place
const spanOk = (x) => !!x && typeof x === 'object' && (x.from === null || Number.isFinite(x.from)) && (x.to === undefined || Number.isFinite(x.to));
const cloneSpan = (x) => (x ? (x.to === undefined ? { from: x.from } : { from: x.from, to: x.to }) : null);
const placeOk = (p) => p === null || p === undefined || (typeof p === 'object' && !Array.isArray(p));
const clonePass = (x) => (x ? { ...cloneSpan(x), ...(x.again === true ? { again: true } : {}), place: x.place && typeof x.place === 'object' ? JSON.parse(JSON.stringify(x.place)) : null } : null);
/** the same pass: its place's `start` (the take's instant); the place moved: anything but its ceiling changed (a ceiling only falls) */
const samePass = (a, b) => !!a && !!b && a.start !== undefined && a.start === b.start;
const placeMoved = (a, b) => JSON.stringify({ ...a, ceil: undefined }) !== JSON.stringify({ ...b, ceil: undefined });
function keepRead(raw) {
  if (!raw || typeof raw !== 'object' || raw.v !== KEEP_V) return null;
  for (const f of ['pass', 'owed', 'queued', 'retry']) if (!(raw[f] === null || spanOk(raw[f]))) return null;
  if (raw.pass && !placeOk(raw.pass.place)) return null;
  if (!Number.isInteger(raw.round) || raw.round < 0) return null;
  const out = { v: KEEP_V, pass: clonePass(raw.pass), owed: cloneSpan(raw.owed), queued: cloneSpan(raw.queued), retry: cloneSpan(raw.retry), round: raw.round, mb: raw.mb ?? null, by: raw.by ?? null };
  if (raw.ended) out.ended = String(raw.ended);
  if (raw.again === 'done') out.again = 'done';
  return out;
}
const mergeInto = (a, b) => (b ? mergeSpan(a, b.from, b.to) : a);
function keepStep(state, ev = {}) {
  const e = ev && typeof ev === 'object' ? ev : {};
  const s = state ? { ...state } : { v: KEEP_V, pass: null, owed: { from: null }, queued: null, retry: null, round: 0, mb: e.mb ?? null, by: 'update', again: 'done' };   // NO RECORD: the whole history owed once
  let said = null;
  switch (e.t) {
    case 'raise': if (isRaise(s.mb, e.mb)) { s.owed = mergeInto(s.owed, { from: null }); s.by = 'raise'; } s.mb = e.mb ?? s.mb; break;   // a lowering is remembered, nothing owed
    case 'start':   // the restart lost the queue: its shadow is owed; the running pass takes the place the restart rule gave it (r7779)
      if (s.queued) { s.owed = mergeInto(s.owed, s.queued); s.queued = null; }
      if (s.pass && e.place && typeof e.place === 'object') s.pass = { ...s.pass, place: e.place };
      break;
    case 'arrival': if (s.retry) { s.owed = mergeInto(s.owed, s.retry); s.retry = null; } s.round += 1; break;
    case 'shadow': s.queued = e.span && spanOk(e.span) ? cloneSpan(e.span) : null; break;
    case 'overflow': s.owed = mergeInto(s.owed, { from: e.from ?? null, to: e.to }); break;
    case 'fail': if (e.at != null && Number.isFinite(Number(e.at))) s.retry = mergeSpan(s.retry, Number(e.at), Number(e.at)); break;   // r7437 (6): a failure owes ITS file's place — one with no time owes nothing (its find counts it), never the whole history
    case 'take': {
      if (s.pass || !(s.owed || s.again !== 'done')) break;
      const own = !s.owed;   // nothing else is owed: the one that comes back
      s.pass = { ...(own ? { from: null, again: true } : s.owed), place: e.place && typeof e.place === 'object' ? e.place : null };
      if (!own && s.owed.from === null && s.owed.to === undefined) s.again = 'done';   // the whole history, read by the reader of now: that is it
      s.owed = null; delete s.ended; break;
    }
    case 'page': {
      if (!s.pass || !s.pass.place || !e.place || !samePass(s.pass.place, e.place)) break;   // a page of a pass that is no longer the running one moves nothing
      const over = () => { if (s.pass.again) s.again = 'done'; s.pass = null; };
      if (e.done) { over(); break; }   // its span walked
      if (!placeMoved(s.pass.place, e.place)) { over(); s.ended = 'pager-stuck'; said = 'stuck'; break; }   // neither moved nor done: ENDS, said once
      s.pass = { ...s.pass, place: e.place };
      break;
    }
    default: break;
  }
  return { state: s, asks: { take: !s.pass && (!!s.owed || s.again !== 'done') }, said };
}
/** the span of the files the queue object and its aside hold (by their messages' times), or null — the shadow, derived */
function spanOfItems(...lists) {
  const t = lists.flat().map((x) => (x ? Number(x.msgAt) : NaN));
  if (!t.length) return null;
  if (t.some((x) => !Number.isFinite(x))) return { from: null };   // a file of no known time: owed from the newest, to the end
  return { from: Math.max(...t), to: Math.min(...t) };
}
/** r7437 (2): THE SHADOW of an account — its one queue object, its aside AND the file IN FLIGHT: a file is in it from its pick until its
 *  end has been folded (a find, a retry, back in the queue or aside); a start of the hub inside a fetch owes it again */
const shadowOf = (queue, aside, inflight = null) => spanOfItems(queue || [], aside || [], inflight ? [inflight] : []);
/** r7437 (7): the ASIDE's entry asked next — the SMALLEST need (a smaller entry behind a held head is tried when there is room for it;
 *  the floor's answer only grows with the need, so if this one does not fit, none does) */
const asidePick = (aside) => (Array.isArray(aside) ? aside.reduce((a, b) => (a && !(Number(b.need) < Number(a.need)) ? a : b), null) : null);
/** the finds of r7334 on unit 1's record: a failure by itself (counted, its round) and a low disk's cut (its bytes, its tries) */
/** r7437 (3): ONE TOTAL of tries by itself a file — a failure and a low disk's cut each count, neither starts the other over (a file that
 *  alternated them was asked at every fresh arrival without bound): stopped at FAIL_MAX (3) in all, a low disk's cuts at DISK_TRIES (2)
 *  of them (r7334 N4's one more try, for a stated size too); `bytes` = its stated size when known (the tile's size check) */
const triesOf = (prev) => (prev && (prev.by === 'failures' || prev.by === 'disk') ? { n: Number(prev.n) || 0, tries: Number(prev.tries) || 0 } : { n: 0, tries: 0 });
const statedOf = (x) => (x != null && x !== '' && Number.isFinite(Number(x)) && Number(x) >= 0 ? { bytes: Number(x) } : {});
const failFind = (prev, round, bound, at, { stated = null } = {}) => { const c = triesOf(prev), n = c.n + 1; return { over: { by: 'failures', n, tries: c.tries, round, size: bound, ...statedOf(stated), stopped: n + c.tries >= FAIL_MAX, at } }; };
const diskFind = (prev, received, bound, at, { full = false, stated = null } = {}) => { const c = triesOf(prev), tries = c.tries + 1; return { over: { by: 'disk', n: c.n, received: Number(received) || 0, tries, size: bound, ...statedOf(stated), stopped: full || tries >= DISK_TRIES || c.n + tries >= FAIL_MAX, at } }; };
/** IN PLACE (r7334 N3: ONE queue object an account, never replaced while it lives): the same file never twice; past `max` the OLDEST
 *  go — their span is OWED (from the newest dropped to the oldest) */
function enqueueInto(queue, items, max = QUEUE_MAX) {
  const seen = new Set(queue.map(keyOf));
  let added = 0;
  for (const it of Array.isArray(items) ? items : []) { const k = keyOf(it); if (seen.has(k)) continue; seen.add(k); queue.push(it); added++; }
  const over = Math.max(0, queue.length - Math.max(1, max)), gone = over ? queue.splice(0, over) : [];
  const times = gone.map((x) => Number(x.msgAt)).filter(Number.isFinite);
  return { added, dropped: gone.length, owedFrom: gone.length ? (times.length === gone.length ? Math.max(...times) : null) : undefined, owedTo: gone.length && times.length === gone.length ? Math.min(...times) : undefined };
}

module.exports = { KEEP_V, FAIL_MAX, DISK_TRIES, ASIDE_MAX, keepRead, keepStep, spanOfItems, shadowOf, asidePick, failFind, diskFind, enqueueInto, NO_LIMIT, AUTO_STEPS, AUTO_DEFAULT, QUEUE_MAX, WAKE_FIRST_MS, WAKE_MAX_MS, autoMBOf, boundOf, isRaise, verdictOf, cutFind, lengthFind, goneFind, memoryFind, isGoneAnswer, keyOf, needOf, wakeAfter, mergeSpan };
