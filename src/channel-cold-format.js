'use strict';
// B-f37d C1a (lane bl-scratch, 主开发 r6756 / r7013 / r7144): THE BORN-COLD ARCHIVE's SEGMENT FORMAT — PURE: no require of any
// kind (the PURE tier), no clock, no random, no process; only the language's own built-ins (Uint8Array, DataView, TextEncoder /
// TextDecoder). The cold store builds and checks a segment with it, its reader thread reads one. A segment is written once and never changed.
//
// A SEGMENT (the C0 memo's F1; the head 512 bytes by r7013 (1); the names block kept by measure m7):
//   [0, 512)        the HEAD: one JSON object padded with spaces to 511 bytes, then a newline —
//                   {vsc:1, kind:'vs-cold-seg', acct, owner, seg, rows, landedAt, minAt, maxAt, colsAt:512, namesAt, namesLen,
//                   rowsAt, rowsLen, sum}
//   COLUMNS at 512, little-endian: H rows×8 (Float64, the print), A rows×8 (Float64, lastAt ms), O (rows+1)×4 (each row line's
//                   offset in the rows block, then its end), N (rows+1)×4 (each names entry's offset in the names block, then its end)
//   NAMES BLOCK     a row's entry: lower(title) 0x1f folded(participants) 0x1f lower(id), then a newline — folded as the list
//                   filter folds (src/server/channels-engine.js nameCould: a titled row's participants lower-cased, an untitled
//                   one's with hidden characters dropped)
//   ROWS BLOCK      a row's line: {id, title, participants, lastAt} plus vendorId / kind / app only when they differ from the
//                   defaults (the id, 'thread', false), then a newline — the format has no place for any other field
// THE SIZE EQUATION: the file's size = 512 + 24·rows + 8 + namesLen + rowsLen (= the manifest's bytes when one is given).
// sum = the 40-hex SHA-1 of the column bytes; bodySum (主开发 r7258 (2)) = the same of the names and rows blocks — the index reads
// head and columns alone (sum); parse proves every row's bytes too (bodySum), so a torn byte of a row's kind, app or text is a NAMED
// refusal, never a quietly different conversation. The head's room: 358 bytes at most besides the account id (every number at its
// widest), so an id of up to 153 bytes (as JSON writes it) fits; a longer one is refused at build, never cut.
// THE ROW's NUMBER EVERYWHERE (主开发 r7266, C1b's first commit): every build and parse refusal names a thread by its row number,
// never its id's text (a vendor's id is a person's data — a refusal goes to a journal).
// THE WORDS OF A REFUSAL (r7258 (4)): «whose» = the account or the OWNER is not the one asked; «seat» = the segment's NUMBER or its
// row count is not the manifest's (where it sits). The rest: size, head, shape, sum, offset, line, build.
// The PURE tier admits no require, so the hash is HANDED IN (opts.sum: bytes → hex);
// C1b hands Node's crypto SHA-1; none handed is refused by name, never skipped.
//
// THE PRINT is cyrb53 of 'accountId/convId' — the store's own fpOf (src/channel-store.js), COPIED here and pinned by a test vector
// (scripts/test-channel-cold-format.mjs reads that the two texts are one function). A DEBT, named (主开发 r7144 (c)): one PURE
// module both read, in a follow after lane lg-providers' store units are picked (that file is that lane's now).
//
// PARSE NEVER TRUSTS THE HEAD BEFORE THE SIZE EQUATION (主开发 r7144 (a)): every number of the head is a whole number inside its
// stated bound and the size equation holds BEFORE any column is read or any offset followed — a torn head that names two thousand
// million rows allocates nothing and reads nothing past the head. AN OFFSET NEVER POINTS OUTSIDE ITS BLOCK (r7144 (b)): the row and
// names offsets start at 0, rise, and end at their block's length, every one checked before a line is read; a line or an entry
// longer than its stated bound is refused, never parsed. Every refusal is an Error with a NAMED reason (err.reason; err.code
// 'COLD_<REASON>'), the reason C1b's torn entry carries.

const HEAD_BYTES = 512, VSC = 1, KIND = 'vs-cold-seg';
const MAX_ROWS = 2048;                 // a head field, never a constant of the bytes: a segment holds 1 to 2 048 threads
const MAX_LINE = 16384;                // a row line's stated bound (m8: 160 B a line, 750 B for a heavy thread)
const MAX_ENTRY = 8192;                // a names entry's stated bound
const MAX_SEG = 999999;                // seg-<6 digits>.vsc
const COLS_PER_ROW = 24, COLS_EXTRA = 8;
const REASONS = ['size', 'head', 'shape', 'whose', 'seat', 'sum', 'offset', 'line', 'build'];

function refused(reason, detail) {
  return Object.assign(new Error(`cold segment refused (${reason}): ${detail}`), { reason, code: `COLD_${reason.toUpperCase()}` });
}

/** THE PRINT: cyrb53 (53 bits) — the store's fpOf, letter for letter (a debt: one pure module both read, after lg-providers' units). */
function fpOf(line) { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < line.length; i++) { const c = line.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return 4294967296 * (2097151 & h2) + (h1 >>> 0); }
/** The print of a conversation: of its key 'accountId/convId'. */
const printOf = (acct, id) => fpOf(`${acct}/${id}`);

// the list filter's own folds (src/server/channels-engine.js, the query's cheap half): the hidden characters dropped as
// src/hidden-chars.js names them (copied: the PURE tier requires nothing — test-channel-cold-format reads that the two sets agree)
const HIDDEN_RE = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u034f\u115f\u1160\u17b4\u17b5\u180b-\u180f\u2028\u2029\u3164\uffa0\p{Cf}]/gu;
const low = (x) => (x ? String(x).toLowerCase() : '');
const bare = (x) => (x ? String(x).replace(HIDDEN_RE, '').toLowerCase() : '');
/** A row's names entry (without its newline): the list filter's nameCould sources for a cold row — title, participants, id. */
function namesEntry(row) {
  const named = typeof row.title === 'string' && row.title.length > 0 && row.title !== row.id && row.title !== (row.vendorId || row.id);
  return `${low(row.title)}\u001f${(named ? low : bare)(row.participants)}\u001f${low(row.id)}`;
}

const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });   // a leading byte-order mark is a character, never stripped
/** r7258 (1): a string that is not well formed (half of a surrogate pair) has no UTF-8 of its own — its encode and decode differ. */
const loose = new TextDecoder('utf-8', { ignoreBOM: true });
const wellFormed = (s) => loose.decode(enc.encode(s)) === s;
/** bytes compared with bytes (r7258's must: a names entry is never decoded — a torn byte there is a named refusal) */
const sameBytes = (a, b) => { if (a.length !== b.length) return false; for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return false; return true; };
const isWhole = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi;
const LINE_KEYS = new Set(['id', 'title', 'participants', 'lastAt', 'vendorId', 'kind', 'app']);

/** A thread as the walk hands it → its line object (the defaults omitted), or a refusal by name: only a NAMED thread with a date
 *  lands cold (the memo's F6). */
function lineOf(t, i) {
  if (!t || typeof t !== 'object') throw refused('build', `thread ${i} is not an object`);
  if (typeof t.id !== 'string' || !t.id) throw refused('build', `thread ${i} has no id`);
  // r7258 (1): BUILD NEVER MAKES WHAT PARSE REFUSES — a string that is not well formed is refused here, by the row's NUMBER (never its text)
  for (const k of ['id', 'title', 'participants', 'vendorId', 'kind']) if (typeof t[k] === 'string' && !wellFormed(t[k])) throw refused('build', `thread ${i}: its ${k} is not a well-formed string`);
  if (typeof t.title !== 'string' || !t.title) throw refused('build', `thread ${i} is not named (no title): only a named thread lands cold`);
  if (t.participants != null && typeof t.participants !== 'string') throw refused('build', `thread ${i}: participants is not text`);
  if (!isWhole(t.lastAt, 1, Number.MAX_SAFE_INTEGER)) throw refused('build', `thread ${i} has no date (lastAt): only a dated thread lands cold`);
  const line = { id: t.id, title: t.title, participants: t.participants || '', lastAt: t.lastAt };
  if (t.vendorId != null && t.vendorId !== t.id) { if (typeof t.vendorId !== 'string' || !t.vendorId) throw refused('build', `thread ${i}: vendorId is not text`); line.vendorId = t.vendorId; }
  if (t.kind != null && t.kind !== 'thread') { if (typeof t.kind !== 'string' || !t.kind) throw refused('build', `thread ${i}: kind is not text`); line.kind = t.kind; }
  if (t.app === true) line.app = true; else if (t.app != null && t.app !== false) throw refused('build', `thread ${i}: app is not true or false`);
  return line;
}

function checkSum(sum) { if (typeof sum !== 'function') throw refused('sum', 'no hash handed in (opts.sum: bytes → 40-hex SHA-1)'); }
const hexOf = (sum, bytes) => { const h = sum(bytes); if (typeof h !== 'string' || !/^[0-9a-f]{40}$/.test(h)) throw refused('sum', 'the handed hash did not answer 40 hex'); return h; };

/** Build a segment's bytes. threads: 1 to 2 048 named, dated threads; o: {acct, owner (16 hex) | null, seg, landedAt, sum}. */
function build(threads, o = {}) {
  checkSum(o.sum);
  if (!Array.isArray(threads) || threads.length < 1 || threads.length > MAX_ROWS) throw refused('build', `a segment holds 1 to ${MAX_ROWS} threads (${Array.isArray(threads) ? threads.length : 'none'} given)`);
  if (typeof o.acct !== 'string' || !o.acct || !wellFormed(o.acct)) throw refused('build', 'no account, or one that is not a well-formed string');
  if (o.owner != null && !/^[0-9a-f]{16}$/.test(o.owner)) throw refused('build', 'owner is not 16 hex');
  if (!isWhole(o.seg, 0, MAX_SEG)) throw refused('build', `seg ${o.seg} is not a whole number 0..${MAX_SEG}`);
  if (!isWhole(o.landedAt, 1, Number.MAX_SAFE_INTEGER)) throw refused('build', 'landedAt is not a time');
  const rows = threads.length, lines = threads.map(lineOf);
  const ids = new Map(); lines.forEach((l, i) => { if (ids.has(l.id)) throw refused('build', `threads ${ids.get(l.id)} and ${i} are one conversation: twice in one segment`); ids.set(l.id, i); });
  const rowBytes = lines.map((l, i) => { const b = enc.encode(JSON.stringify(l) + '\n'); if (b.length > MAX_LINE) throw refused('build', `thread ${i}'s line is ${b.length} bytes, past ${MAX_LINE}`); return b; });
  const nameBytes = lines.map((l, i) => { const b = enc.encode(namesEntry(l) + '\n'); if (b.length > MAX_ENTRY) throw refused('build', `thread ${i}'s names entry is ${b.length} bytes, past ${MAX_ENTRY}`); return b; });
  const rowsLen = rowBytes.reduce((s, b) => s + b.length, 0), namesLen = nameBytes.reduce((s, b) => s + b.length, 0);
  const colsLen = COLS_PER_ROW * rows + COLS_EXTRA, namesAt = HEAD_BYTES + colsLen, rowsAt = namesAt + namesLen, size = rowsAt + rowsLen;
  const out = new Uint8Array(size), dv = new DataView(out.buffer);
  let minAt = Infinity, maxAt = 0;
  const hAt = HEAD_BYTES, aAt = hAt + 8 * rows, oAt = aAt + 8 * rows, nAt = oAt + 4 * (rows + 1);
  let ro = 0, no = 0;
  for (let i = 0; i < rows; i++) {
    const l = lines[i];
    dv.setFloat64(hAt + 8 * i, printOf(o.acct, l.id), true);
    dv.setFloat64(aAt + 8 * i, l.lastAt, true);
    dv.setUint32(oAt + 4 * i, ro, true); dv.setUint32(nAt + 4 * i, no, true);
    out.set(rowBytes[i], rowsAt + ro); out.set(nameBytes[i], namesAt + no);
    ro += rowBytes[i].length; no += nameBytes[i].length;
    if (l.lastAt < minAt) minAt = l.lastAt; if (l.lastAt > maxAt) maxAt = l.lastAt;
  }
  dv.setUint32(oAt + 4 * rows, ro, true); dv.setUint32(nAt + 4 * rows, no, true);
  const sum = hexOf(o.sum, out.subarray(HEAD_BYTES, namesAt)), bodySum = hexOf(o.sum, out.subarray(namesAt, size));
  const head = { vsc: VSC, kind: KIND, acct: o.acct, owner: o.owner == null ? null : o.owner, seg: o.seg, rows, landedAt: o.landedAt, minAt, maxAt, colsAt: HEAD_BYTES, namesAt, namesLen, rowsAt, rowsLen, sum, bodySum };
  const hb = enc.encode(JSON.stringify(head));
  if (hb.length > HEAD_BYTES - 1) throw refused('build', `the head is ${hb.length} bytes, past ${HEAD_BYTES - 1}: an account id this long is refused, never cut`);
  out.fill(0x20, 0, HEAD_BYTES - 1); out.set(hb, 0); out[HEAD_BYTES - 1] = 0x0a;
  return out;
}

/** THE HEAD's ROOM AT ITS BOUNDARY (主开发 r7266): the head's bytes with EVERY number at its widest (2 048 rows, every block at its
 *  stated bound, every time 16 digits, an owner, both sums) for this account id — 358 + the id as JSON writes it, so 153 bytes fit
 *  the 511 and 154 do not. THE WINDOW, said: a small segment's numbers are narrower, so a longer id fits a small head and not a large
 *  one — C1b's store decides an account ONCE, at its first landing, by this widest head (never some segments landed, others refused). */
function widestHeadBytes(acct) {
  const rows = MAX_ROWS, namesLen = rows * MAX_ENTRY, rowsLen = rows * MAX_LINE, namesAt = HEAD_BYTES + COLS_PER_ROW * rows + COLS_EXTRA;
  const T = Number.MAX_SAFE_INTEGER, hex = 'f'.repeat(40);
  return enc.encode(JSON.stringify({ vsc: VSC, kind: KIND, acct: String(acct), owner: 'f'.repeat(16), seg: MAX_SEG, rows, landedAt: T, minAt: T, maxAt: T, colsAt: HEAD_BYTES, namesAt, namesLen, rowsAt: namesAt + namesLen, rowsLen, sum: hex, bodySum: hex })).length;
}
/** an account id every segment of it can carry: a well-formed, non-empty string whose widest head fits */
const acctFits = (acct) => typeof acct === 'string' && acct.length > 0 && wellFormed(acct) && widestHeadBytes(acct) <= HEAD_BYTES - 1;

/** Judge the head alone (its bytes only, nothing past them): every number a whole number inside its stated bound, the places
 *  where the size equation puts them, then the size equation itself — before anything else of the file is touched. */
function headOf(bytes, expect = {}) {
  if (!(bytes instanceof Uint8Array)) throw refused('size', 'not bytes');
  if (bytes.length < HEAD_BYTES) throw refused('size', `${bytes.length} bytes: shorter than the head`);
  if (bytes[HEAD_BYTES - 1] !== 0x0a) throw refused('head', 'the head does not end with its newline at byte 511');
  let h;
  try { h = JSON.parse(dec.decode(bytes.subarray(0, HEAD_BYTES - 1)).replace(/ +$/, '')); } catch { throw refused('head', 'the head is not one JSON object'); }
  if (!h || typeof h !== 'object' || Array.isArray(h)) throw refused('head', 'the head is not one JSON object');
  if (h.vsc !== VSC || h.kind !== KIND) throw refused('shape', `vsc ${JSON.stringify(h.vsc)}, kind ${JSON.stringify(h.kind)}: not a cold segment of this format`);
  if (typeof h.acct !== 'string' || !h.acct) throw refused('head', 'acct is not text');
  if (h.owner !== null && !(typeof h.owner === 'string' && /^[0-9a-f]{16}$/.test(h.owner))) throw refused('head', 'owner is not 16 hex or null');
  if (!isWhole(h.seg, 0, MAX_SEG)) throw refused('head', `seg ${JSON.stringify(h.seg)} is not a whole number 0..${MAX_SEG}`);
  if (!isWhole(h.rows, 1, MAX_ROWS)) throw refused('head', `rows ${JSON.stringify(h.rows)} is not a whole number 1..${MAX_ROWS}`);
  for (const k of ['landedAt', 'minAt', 'maxAt']) if (!isWhole(h[k], 1, Number.MAX_SAFE_INTEGER)) throw refused('head', `${k} is not a time`);
  if (h.minAt > h.maxAt) throw refused('head', 'minAt is after maxAt');
  if (h.colsAt !== HEAD_BYTES) throw refused('head', `colsAt ${JSON.stringify(h.colsAt)} is not ${HEAD_BYTES}`);
  if (!isWhole(h.namesLen, 0, h.rows * MAX_ENTRY)) throw refused('head', `namesLen ${JSON.stringify(h.namesLen)} is not a whole number 0..${h.rows * MAX_ENTRY}`);
  if (!isWhole(h.rowsLen, 0, h.rows * MAX_LINE)) throw refused('head', `rowsLen ${JSON.stringify(h.rowsLen)} is not a whole number 0..${h.rows * MAX_LINE}`);
  const namesAt = HEAD_BYTES + COLS_PER_ROW * h.rows + COLS_EXTRA;
  if (h.namesAt !== namesAt) throw refused('head', `namesAt ${JSON.stringify(h.namesAt)} is not ${namesAt}`);
  if (h.rowsAt !== namesAt + h.namesLen) throw refused('head', `rowsAt ${JSON.stringify(h.rowsAt)} is not ${namesAt + h.namesLen}`);
  if (typeof h.sum !== 'string' || !/^[0-9a-f]{40}$/.test(h.sum)) throw refused('head', 'sum is not 40 hex');
  if (typeof h.bodySum !== 'string' || !/^[0-9a-f]{40}$/.test(h.bodySum)) throw refused('head', 'bodySum is not 40 hex');
  const size = h.rowsAt + h.rowsLen;
  if (bytes.length !== size) throw refused('size', `${bytes.length} bytes, the size equation says ${size}`);
  if (expect.bytes != null && expect.bytes !== size) throw refused('size', `${size} bytes, the manifest says ${expect.bytes}`);
  return h;
}

/** Parse a segment's bytes. expect: {acct, owner, seg, rows, bytes} as the manifest holds them (each optional); o: {sum}. */
function parse(bytes, expect = {}, o = {}) {
  checkSum(o.sum);
  const h = headOf(bytes, expect);
  if (expect.acct != null && expect.acct !== h.acct) throw refused('whose', `account ${h.acct}, not ${expect.acct}`);
  if (expect.owner !== undefined && expect.owner !== h.owner) throw refused('whose', 'another owner');
  if (expect.seg != null && expect.seg !== h.seg) throw refused('seat', `seg ${h.seg}, not ${expect.seg}`);
  if (expect.rows != null && expect.rows !== h.rows) throw refused('seat', `${h.rows} rows, not ${expect.rows}`);
  if (hexOf(o.sum, bytes.subarray(HEAD_BYTES, h.namesAt)) !== h.sum) throw refused('sum', 'the columns do not match their sum');
  if (hexOf(o.sum, bytes.subarray(h.namesAt, h.rowsAt + h.rowsLen)) !== h.bodySum) throw refused('sum', 'the names and rows blocks do not match their sum');   // r7258 (2): before any row
  const rows = h.rows, dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const hAt = HEAD_BYTES, aAt = hAt + 8 * rows, oAt = aAt + 8 * rows, nAt = oAt + 4 * (rows + 1);
  // every offset judged before any line is read: from 0, rising, each step within its bound, ending at its block's length
  const offsets = (at, end, max, what) => { let prev = dv.getUint32(at, true); if (prev !== 0) throw refused('offset', `the first ${what} offset is ${prev}, not 0`); for (let i = 1; i <= rows; i++) { const x = dv.getUint32(at + 4 * i, true); if (x <= prev) throw refused('offset', `${what} offset ${i} does not rise`); if (x > end) throw refused('offset', `${what} offset ${i} points past its block`); if (x - prev > max) throw refused('line', `${what} ${i - 1} is ${x - prev} bytes, past ${max}: refused, never parsed`); prev = x; } if (prev !== end) throw refused('offset', `the ${what} offsets end at ${prev}, the block at ${end}`); };
  offsets(oAt, h.rowsLen, MAX_LINE, 'row line'); offsets(nAt, h.namesLen, MAX_ENTRY, 'names entry');
  const threads = new Array(rows);
  let minAt = Infinity, maxAt = 0;
  for (let i = 0; i < rows; i++) {
    const s = h.rowsAt + dv.getUint32(oAt + 4 * i, true), e = h.rowsAt + dv.getUint32(oAt + 4 * (i + 1), true);
    if (bytes[e - 1] !== 0x0a) throw refused('line', `row line ${i} does not end with its newline`);
    let l; try { l = JSON.parse(dec.decode(bytes.subarray(s, e - 1))); } catch { throw refused('line', `row line ${i} is not one JSON object`); }
    if (!l || typeof l !== 'object' || Array.isArray(l) || Object.keys(l).some((k) => !LINE_KEYS.has(k))) throw refused('line', `row line ${i} holds a field the format has no place for`);
    let back; try { back = lineOf(l, i); } catch (e2) { throw refused('line', `row line ${i}: ${e2.message.replace(/^cold segment refused \(build\): /, '')}`); }
    if (JSON.stringify(back) !== JSON.stringify(l)) throw refused('line', `row line ${i} is not in its one form`);
    if (dv.getFloat64(hAt + 8 * i, true) !== printOf(h.acct, l.id)) throw refused('line', `row line ${i}'s id is not its print`);
    if (dv.getFloat64(aAt + 8 * i, true) !== l.lastAt) throw refused('line', `row line ${i}'s lastAt is not its column`);
    const ns = h.namesAt + dv.getUint32(nAt + 4 * i, true), ne = h.namesAt + dv.getUint32(nAt + 4 * (i + 1), true);
    if (!sameBytes(bytes.subarray(ns, ne), enc.encode(namesEntry(l) + '\n'))) throw refused('line', `names entry ${i} is not its row's`);   // bytes with bytes (r7258's must)
    if (l.lastAt < minAt) minAt = l.lastAt; if (l.lastAt > maxAt) maxAt = l.lastAt;
    threads[i] = l;
  }
  // r7258 (3): the head's smallest and largest time are PROVEN against the rows (a later reader skips a segment by them)
  if (minAt !== h.minAt || maxAt !== h.maxAt) throw refused('head', `minAt / maxAt (${h.minAt} / ${h.maxAt}) are not the rows' own (${minAt} / ${maxAt})`);
  return { head: h, threads };
}

/** THE ROW MAKER (C1b's list and C2's promote share it): a cold line → EXACTLY the eight facts of an entry (the memo's F5),
 *  nothing else — vendorId, kind, title, participants, named, app, lastAt, and readAt = the record's link instant. */
function coldRow(line, { linkedAt = 0 } = {}) {
  return { vendorId: line.vendorId || line.id, kind: line.kind || 'thread', title: line.title, participants: line.participants || '', named: true, app: line.app === true, lastAt: line.lastAt, readAt: Number(linkedAt) || 0 };
}
const ROW_FACTS = Object.freeze(['vendorId', 'kind', 'title', 'participants', 'named', 'app', 'lastAt', 'readAt']);

module.exports = { HEAD_BYTES, MAX_ROWS, MAX_LINE, MAX_ENTRY, MAX_SEG, REASONS, ROW_FACTS, fpOf, printOf, namesEntry, build, headOf, parse, coldRow, widestHeadBytes, acctFits };
