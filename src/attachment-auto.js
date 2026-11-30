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

const sizeOf = (o) => { const n = Number(o && o.size); return Number.isFinite(n) ? n : Infinity; };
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
 */
function verdictOf({ stated = null, record = null } = {}, setting) {
  const bound = boundOf(setting);
  if (bound === 0) return { v: 'off' };
  const r = record || {};
  if (r.kept) return { v: 'kept' };
  if (r.gone) return { v: 'gone' };
  if (r.removed) return { v: 'removed' };
  if (r.over && !(bound > sizeOf(r.over))) return { v: 'over' };
  const s = Number(stated);
  if (stated != null && stated !== '' && Number.isFinite(s) && s > bound) return { v: 'wait', find: { over: { by: 'length', bytes: s, size: bound } } };
  return { v: 'fetch', bound };
}
/** The finds unit 2 writes on the record (files.mark): `at` the caller's clock. */
const cutFind = (bound, bytes, at) => ({ over: { by: 'cut', bytes, size: bound, at } });
const lengthFind = (bytes, bound, at) => ({ over: { by: 'length', bytes, size: bound, at } });
const goneFind = (status, at) => ({ gone: { status, at } });
/** A vendor's answer that means «no longer served»: 404, 410, or its own «deleted» code (the adapter names it `gone`). */
const isGoneAnswer = (a) => !!a && (a.status === 404 || a.status === 410 || a.code === 'gone' || a.code === 'not-found');

const keyOf = (e) => [e.account, e.conv, e.msg, e.att].map((x) => String(x)).join('\0');
/**
 * THE QUEUE (one account's): `items` appended, the same file never twice; past `max` the OLDEST are dropped — and the account's
 * keep pass is OWED AGAIN from where they stand: `owedFrom` = the newest dropped message's time (the pass walks newest first, so
 * from there it meets every dropped file again); null when nothing was dropped. → { queue, added, dropped, owedFrom }
 */
function enqueue(queue, items, max = QUEUE_MAX) {
  const q = Array.isArray(queue) ? queue.slice() : [], seen = new Set(q.map(keyOf));
  let added = 0;
  for (const it of Array.isArray(items) ? items : []) { const k = keyOf(it); if (seen.has(k)) continue; seen.add(k); q.push(it); added++; }
  const over = Math.max(0, q.length - Math.max(1, max)), gone = over ? q.splice(0, over) : [];
  const times = gone.map((e) => Number(e.msgAt)).filter(Number.isFinite);
  return { queue: q, added, dropped: gone.length, owedFrom: gone.length ? (times.length ? Math.max(...times) : null) : undefined };
}
/**
 * THE KEEP PASS's STATE (per account, kept in the account's own state): { owed, from, done }. `owe` marks it owed again from a
 * time (null = from the newest), keeping the NEWER of two owed starts so no stretch is skipped; `step` moves the cursor older.
 */
function owe(state, from = null) {
  const s = state && typeof state === 'object' ? state : {};
  const cur = s.owed ? s.from : undefined;
  const next = cur === undefined ? from : (cur === null || from === null ? null : Math.max(cur, from));
  return { owed: true, from: next, done: false };
}
const step = (state, olderThan) => ({ ...(state || {}), owed: true, from: Number.isFinite(Number(olderThan)) ? Number(olderThan) : (state && state.from) ?? null });
const finish = (state) => ({ ...(state || {}), owed: false, done: true });

module.exports = { NO_LIMIT, AUTO_STEPS, AUTO_DEFAULT, QUEUE_MAX, autoMBOf, boundOf, isRaise, verdictOf, cutFind, lengthFind, goneFind, isGoneAnswer, keyOf, enqueue, owe, step, finish };
