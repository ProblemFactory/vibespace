'use strict';
/**
 * THE ONE INDEX FILE, READ IN PIECES (row B-f37d A1, lane lg-providers; the design memo's first unit — 主开发 r6644 / r6728).
 * PURE: no fs, no clock (crypto for the streamed sha1 only). index.json was read as ONE string and parsed whole: past the
 * engine's longest string (0x1fffffe8 characters, ≈ 536 MB) a hub could not open its own index. This is a depth-tracking
 * byte machine over the file's bytes — ANY valid JSON text (the store writes JSON.stringify(ix, KEYS, 1)) — fed Buffers (the
 * caller reads 4 MB at a time). It hands the document's TOP-LEVEL members apart and, inside `conversations`, parses the rows
 * a CHUNK of at most CHUNK_ROWS rows at a time — the chunk is the byte range from its first row's key to its last row's
 * value (the commas between rows included), one JSON.parse of `{ … }` — never a string longer than one chunk. The answer is
 * the object JSON.parse would make of the whole text — the same members, the same rows in the same order (a duplicate key
 * keeps its first place and its last value, as JSON.parse does; a key named __proto__ stays an own member) — or a refusal
 * BY NAME: `parse` (not JSON: the byte where it broke), `shape` (JSON, not an index: the release's own test — an object whose
 * `conversations` is an object), `row` (one row past ROW_BYTES_MAX: its key and its size), `top` (a top member other than
 * `conversations` past TOP_BYTES_MAX). A streamed sha1 of every byte is the start's print. A chunk is whole rows, so no
 * UTF-8 character is ever cut; bytes that are not UTF-8 decode as the whole read decodes them.
 */
const crypto = require('crypto');

const CHUNK_ROWS = 256;
// 主开发 r6728 (a): A ROW A PRODUCT ROAD CAN WRITE IS NEVER NEWLY HELD. A row's writers do not bound it below any small size (a watcher's
// pending records are whole messages, ~0.6 MB each at their own bounds, 30 a watcher — and two roads push past that cap), so the row
// and the top member are bounded only where NO release can read them either: the engine's longest string (0x1fffffe8 characters; a
// run of N UTF-8 bytes decodes to at most N of them). A file a release reads is whole under that wall, so every chunk cut from it is
// too: A1 holds no file a release reads. A chunk is also cut by BYTES (CHUNK_BYTES_MAX after the row that passes it), so its one
// string stays small whatever the rows weigh.
const STRING_WALL = 0x1fffffe8;
const CHUNK_BYTES_MAX = 64 * 1024 * 1024;
const ROW_BYTES_MAX = STRING_WALL - 2;   // a chunk of one row is parsed as «{» + the row + «}»
const TOP_BYTES_MAX = STRING_WALL;
// 主开发 r7087 (THE MUST): a document whose first byte that is not blank is neither «{» nor «[» is a SINGLE VALUE — worth naming by its
// shape only when it is a few bytes. Past this bound it is refused AT ONCE (nothing more copied, nothing joined, nothing parsed, the
// read stops): a damaged index (zero-filled after a crash, a stray first byte) never costs its size in the heap at the start.
const SCALAR_BYTES_MAX = 64 * 1024;
const KEY_BYTES_MAX = 1024 * 1024;
const Q = 0x22, BS = 0x5c, OB = 0x7b, CB = 0x7d, OA = 0x5b, CA = 0x5d, CO = 0x3a, CM = 0x2c;
const isWs = (c) => c === 0x20 || c === 0x0a || c === 0x0d || c === 0x09;
const setOwn = (o, k, v) => { if (k === '__proto__') Object.defineProperty(o, k, { value: v, enumerable: true, writable: true, configurable: true }); else o[k] = v; };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const OPEN = Buffer.from('{'), SHUT = Buffer.from('}');

/** A splitter: push(buf) the file's bytes in order, then end() → `{ok:true, doc, rows, bytes, sha1}` or `{ok:false, why, words, key?, size?}`. */
function createSplitter({ chunkRows = CHUNK_ROWS, chunkBytesMax = CHUNK_BYTES_MAX, rowBytesMax = ROW_BYTES_MAX, topBytesMax = TOP_BYTES_MAX, scalarBytesMax = SCALAR_BYTES_MAX, onRow = null } = {}) {
  const sha = crypto.createHash('sha1');
  const doc = {};
  let pos = 0, failed = null;
  let depth = 0;                 // 0 outside the document, 1 inside its top object, 2 inside `conversations` / a top value, …
  let inStr = false, bsRun = 0;  // inside a string; the run of backslashes it ends with so far (across pieces)
  let state = 'start';           // the TOP object: start | key | colon | value | after | done
  let topKey = null, cap = null; // a top key / a top member's value being captured: { kind, parts, bytes, from, depth, scalar }
  // ── inside `conversations` ──
  let inConvs = false, convs = null, rows = 0;
  let row = 'key';               // key | keystr | colon | value | instr | deep | scalar | after
  let rowStartAbs = 0, rowKeyFrom = 0, rowKeyParts = [], rowKey = null;
  let chunkN = 0, chunkParts = [], chunkFrom = -1, chunkBytes = 0, chunks = 0, chunkMaxKey = null, chunkMaxSize = 0;
  let scalar = null, scalarBytes = 0;   // a document that is a single value (A1 follow, r6968 (4)): its bytes, judged at the end — never past scalarBytesMax (r7087)
  const scalarPast = (size) => { scalar = null; fail('parse', `index.json is not an index: it does not open with «{» and runs past ${scalarBytesMax} bytes (at least ${size}) — refused there, nothing more read`, { size }); };
  const fail = (why, words, extra) => { if (!failed) failed = { ok: false, why, words, ...(extra || {}) }; };
  const rowWords = (k, size, atLeast) => `one conversation's row in index.json is ${atLeast ? 'at least ' : ''}${size} bytes — past the bound of ${rowBytesMax} bytes a row${rowBytesMax >= ROW_BYTES_MAX ? ' (the engine\'s longest string: no release reads this file either)' : ''} (${k === null ? 'its key unreadable' : `the row «${String(k).slice(0, 200)}»`}); the index is held as it stands, nothing of it changed`;
  function parseChunk(buf, end) {
    if (chunkFrom >= 0 && end > chunkFrom) chunkParts.push(buf.subarray(chunkFrom, end));
    const body = chunkParts.length === 1 ? chunkParts[0] : Buffer.concat(chunkParts);
    const maxKey = chunkMaxKey, maxSize = chunkMaxSize;
    chunkParts = []; chunkFrom = -1; chunkN = 0; chunkBytes = 0; chunks++; chunkMaxKey = null; chunkMaxSize = 0;
    let o;
    try { o = JSON.parse(Buffer.concat([OPEN, body, SHUT]).toString('utf8')); } catch (e) { if (e && e.code === 'ERR_STRING_TOO_LONG') { fail('row', rowWords(maxKey, maxSize, false) + ` (its chunk of rows, ${body.length} bytes, is past the engine's longest string)`, { key: maxKey, size: maxSize }); return; }   // only a file past the wall: no release reads it either
      fail('parse', `index.json is not JSON inside its «conversations» (${String((e && e.message) || e).slice(0, 160)})`); return; }
    for (const k in o) { if (!has(o, k)) continue; const born = !has(convs, k); setOwn(convs, k, o[k]); if (born) { rows++; if (onRow) onRow(k); } }
    if (has(o, '__proto__')) { const born = !has(convs, '__proto__'); setOwn(convs, '__proto__', o.__proto__); if (born) rows++; }
  }
  function rowEnded(buf, end) {   // `end` exclusive, in this piece
    const size = pos + end - rowStartAbs;
    if (size > rowBytesMax) { fail('row', rowWords(rowKey, size, false), { key: rowKey, size }); return; }
    chunkN++; chunkBytes += size; if (size > chunkMaxSize) { chunkMaxSize = size; chunkMaxKey = rowKey; }
    row = 'after';
    if (chunkN >= chunkRows || chunkBytes >= chunkBytesMax) parseChunk(buf, end);
  }
  function endConvs(buf, i) {   // `i`: the byte of the closing brace — only whitespace stands between the last row and it
    if (chunkN) parseChunk(buf, i);
    inConvs = false; depth = 1; state = 'after';
  }
  function closeTop(buf, end) {
    const c = cap; cap = null;
    if (end > c.from) { c.parts.push(buf.subarray(c.from, end)); c.bytes += end - c.from; }
    const bytes = c.parts.length === 1 ? c.parts[0] : Buffer.concat(c.parts);
    if (c.kind === 'key') { try { topKey = JSON.parse(bytes.toString('utf8')); } catch { fail('parse', `index.json is not JSON (a key ending at byte ${pos + end})`); } state = 'colon'; return; }
    if (bytes.length > topBytesMax) { fail('top', `index.json's top member «${String(topKey).slice(0, 80)}» is ${bytes.length} bytes — past the bound of ${topBytesMax} bytes`, { key: topKey, size: bytes.length }); return; }
    let v; try { v = JSON.parse(bytes.toString('utf8')); } catch (e) { fail('parse', `index.json is not JSON at its member «${String(topKey).slice(0, 80)}» (${String((e && e.message) || e).slice(0, 160)})`); return; }
    setOwn(doc, topKey, v);
    if (topKey === 'conversations') { convs = null; }
    state = 'after';
  }
  /** Inside a string from `i`: → the index just past its closing quote, or -1 (it goes on past this piece). */
  function strEnd(buf, i, n) {
    for (;;) {
      const q = buf.indexOf(Q, i);
      if (q === -1) { let r = 0, k = n - 1; while (k >= i && buf[k] === BS) { r++; k--; } bsRun = k < i ? bsRun + r : r; return -1; }
      let r = 0, k = q - 1; while (k >= i && buf[k] === BS) { r++; k--; }
      if (k < i) r += bsRun;
      bsRun = 0;
      if (r % 2 === 0) return q + 1;
      i = q + 1;
    }
  }
  function push(buf) {
    if (failed || !buf.length) return;
    sha.update(buf);
    if (scalar) { if (scalarBytes + buf.length > scalarBytesMax) { scalarPast(scalarBytes + buf.length); return; } scalar.push(Buffer.from(buf)); scalarBytes += buf.length; return; }   // r7087: never a copy past the bound
    const n = buf.length;
    if (cap) cap.from = 0;
    if (inConvs && chunkN + (row !== 'key' && row !== 'after' ? 1 : 0) > 0) chunkFrom = 0;   // a chunk open across the piece's start
    if (inConvs && row === 'keystr') rowKeyFrom = 0;
    let i = 0;
    while (i < n && !failed) {
      // ── a string being read (any context) ──
      if (inStr) {
        const e = strEnd(buf, i, n);
        if (e === -1) { if (inConvs && row === 'keystr') rowKeyParts.push(buf.subarray(rowKeyFrom, n)); i = n; break; }
        inStr = false; i = e;
        if (cap && cap.kind === 'key') { closeTop(buf, i); continue; }
        if (cap && cap.scalar && depth === cap.depth) { closeTop(buf, i); continue; }
        if (inConvs && row === 'keystr') {
          rowKeyParts.push(buf.subarray(rowKeyFrom, i));
          const kb = rowKeyParts.length === 1 ? rowKeyParts[0] : Buffer.concat(rowKeyParts); rowKeyParts = [];
          try { rowKey = JSON.parse(kb.toString('utf8')); } catch { rowKey = null; }
          row = 'colon'; continue;
        }
        if (inConvs && row === 'instr') { rowEnded(buf, i); continue; }
        continue;   // a string inside a value: the depth walk goes on
      }
      // ── inside a row's object / array value: only quotes and brackets matter (the tight road) ──
      if (inConvs && row === 'deep') {
        let k = i;
        for (; k < n; k++) {
          const c = buf[k];
          if (c === Q) { inStr = true; bsRun = 0; k++; break; }
          if (c === OB || c === OA) depth++;
          else if (c === CB || c === CA) { depth--; if (depth === 2) { k++; rowEnded(buf, k); break; } }
        }
        if (pos + k - rowStartAbs > rowBytesMax && !failed) { fail('row', rowWords(rowKey, pos + k - rowStartAbs, true), { key: rowKey, size: pos + k - rowStartAbs }); break; }
        i = k; continue;
      }
      // ── inside a top member's object / array value ──
      if (cap && !cap.scalar && depth > cap.depth) {
        let k = i;
        for (; k < n; k++) {
          const c = buf[k];
          if (c === Q) { inStr = true; bsRun = 0; k++; break; }
          if (c === OB || c === OA) depth++;
          else if (c === CB || c === CA) { depth--; if (depth === cap.depth) { k++; closeTop(buf, k); break; } }
        }
        i = k; continue;
      }
      const c = buf[i];
      if (isWs(c)) { i++; continue; }
      if (inConvs) {
        if (row === 'key') {
          if (c === Q) {
            rowStartAbs = pos + i; rowKeyFrom = i; rowKeyParts = []; rowKey = null; row = 'keystr'; inStr = true; bsRun = 0;
            if (chunkN === 0 && chunkFrom < 0) { chunkFrom = i; chunkParts = []; }
            i++; continue;
          }
          if (c === CB && rows === 0 && chunkN === 0) { endConvs(buf, i); i++; continue; }
          fail('parse', `index.json is not JSON (a row's key expected at byte ${pos + i})`); break;
        }
        if (row === 'colon') { if (c !== CO) { fail('parse', `index.json is not JSON (a colon expected at byte ${pos + i})`); break; } row = 'value'; i++; continue; }
        if (row === 'value') {
          if (c === OB || c === OA) { depth = 3; row = 'deep'; i++; continue; }
          if (c === Q) { row = 'instr'; inStr = true; bsRun = 0; i++; continue; }
          if (c === CM || c === CB) { fail('parse', `index.json is not JSON (a row's value expected at byte ${pos + i})`); break; }
          row = 'scalar'; i++; continue;
        }
        if (row === 'scalar') {
          if (c === CM || c === CB) { rowEnded(buf, i); continue; }   // the delimiter is read again as 'after'
          i++; continue;
        }
        if (row === 'after') {
          if (c === CM) { row = 'key'; i++; continue; }
          if (c === CB) { endConvs(buf, i); i++; continue; }
          fail('parse', `index.json is not JSON (a comma or the end of «conversations» expected at byte ${pos + i})`); break;
        }
      }
      if (cap && cap.scalar) {   // a top number / true / false / null
        if (c === CM || c === CB) { closeTop(buf, i); continue; }
        i++; continue;
      }
      if (depth === 0) {
        if (state === 'start') {
          if (c === OB) { depth = 1; state = 'key'; i++; continue; }
          if (c === OA) { fail('shape', 'index.json is JSON but not an index (an array, not an object with an object «conversations»)'); break; }
          if (n - i > scalarBytesMax) { scalarPast(n - i); break; }   // r7087: past the bound in its first piece — nothing copied
          scalar = [Buffer.from(buf.subarray(i))]; scalarBytes = n - i; i = n; break;   // a single value: judged whole at the end (JSON ⇒ shape, as the release; else parse)
        }
        fail('parse', `index.json is not JSON (bytes after its end, at byte ${pos + i})`); break;
      }
      // depth 1, the top object, nothing captured
      if (state === 'key') {
        if (c === Q) { cap = { kind: 'key', parts: [], bytes: 0, from: i, depth: 1, scalar: false }; inStr = true; bsRun = 0; i++; continue; }
        if (c === CB && !Object.keys(doc).length) { depth = 0; state = 'done'; i++; continue; }
        fail('parse', `index.json is not JSON (a key expected at byte ${pos + i})`); break;
      }
      if (state === 'colon') { if (c !== CO) { fail('parse', `index.json is not JSON (a colon expected at byte ${pos + i})`); break; } state = 'value'; i++; continue; }
      if (state === 'value') {
        if (topKey === 'conversations' && c === OB) { convs = {}; rows = 0; setOwn(doc, 'conversations', convs); inConvs = true; depth = 2; row = 'key'; chunkN = 0; chunkFrom = -1; chunkParts = []; i++; continue; }
        if (c === CM || c === CB) { fail('parse', `index.json is not JSON (a value expected at byte ${pos + i})`); break; }
        cap = { kind: 'top', parts: [], bytes: 0, from: i, depth: 1, scalar: !(c === OB || c === OA) };
        if (c === OB || c === OA) depth = 2; else if (c === Q) { inStr = true; bsRun = 0; }
        i++; continue;
      }
      if (state === 'after') {
        if (c === CM) { state = 'key'; i++; continue; }
        if (c === CB) { depth = 0; state = 'done'; i++; continue; }
        fail('parse', `index.json is not JSON (a comma or the end expected at byte ${pos + i})`); break;
      }
      i++;
    }
    if (!failed) {
      // what goes on past this piece is kept as bytes
      if (cap) { if (n > cap.from) { cap.parts.push(buf.subarray(cap.from, n)); cap.bytes += n - cap.from; } const b = cap.kind === 'key' ? KEY_BYTES_MAX : topBytesMax; if (cap.bytes > b) fail(cap.kind === 'key' ? 'parse' : 'top', `index.json's ${cap.kind === 'key' ? 'key' : `top member «${String(topKey).slice(0, 80)}»`} is past its bound (at least ${cap.bytes} bytes)`, { key: topKey, size: cap.bytes }); }
      if (inConvs && chunkFrom >= 0 && chunkN + (row !== 'key' && row !== 'after' ? 1 : 0) > 0) { chunkParts.push(buf.subarray(chunkFrom, n)); chunkFrom = -1; }
      else if (inConvs && chunkFrom >= 0 && row === 'key' && chunkN === 0) chunkFrom = -1;
      if (inConvs && row === 'keystr' && rowKeyFrom < n && !inStr) { /* the key ended in this piece: kept already */ }
      if (inConvs && row !== 'key' && row !== 'after' && pos + n - rowStartAbs > rowBytesMax) fail('row', rowWords(rowKey, pos + n - rowStartAbs, true), { key: rowKey, size: pos + n - rowStartAbs });
    }
    pos += n;
  }
  function end() {
    if (failed) return failed;
    if (scalar) { let json = false; try { JSON.parse(Buffer.concat(scalar).toString('utf8')); json = true; } catch { } return json ? { ok: false, why: 'shape', words: 'index.json is JSON but not an index (a single value, not an object with an object «conversations»)' } : { ok: false, why: 'parse', words: 'index.json is not JSON (a single value that does not parse)' }; }
    if (inStr || depth !== 0 || state !== 'done') return { ok: false, why: 'parse', words: `index.json is not JSON (it ends inside ${inStr ? 'a string' : 'an object'}, at byte ${pos})` };
    const c = doc.conversations;
    if (!c || typeof c !== 'object') return { ok: false, why: 'shape', words: 'index.json is JSON but not an index (no object «conversations»)' };
    return { ok: true, doc, rows, chunks, bytes: pos, sha1: sha.digest('hex') };
  }
  return { push, end, failed: () => !!failed };
}

/** One whole read through a splitter: `read(buf) → bytes read into buf (0 at the end)`, in pieces of `pieceBytes`. */
function splitAll(read, { pieceBytes = 4 * 1024 * 1024, ...opts } = {}) {
  const s = createSplitter(opts);
  for (;;) {
    const buf = Buffer.allocUnsafe(pieceBytes);
    const got = read(buf);
    if (!got) break;
    s.push(got === buf.length ? buf : buf.subarray(0, got));
    if (s.failed()) break;   // r7087: a refused document is read no further (a damaged file's rest stays on disk)
  }
  return s.end();
}

module.exports = { createSplitter, splitAll, CHUNK_ROWS, ROW_BYTES_MAX, TOP_BYTES_MAX };
