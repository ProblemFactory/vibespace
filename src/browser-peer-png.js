'use strict';
/**
 * row B-98ea unit 2d, C2 — THE PICTURE's COVER ON ITS BYTES (主开发 r9191 (1), (6)). PURE: a PNG of the capture is read (its header
 * judged FIRST — src/browser-peer-picture.js sizeVerdict, before any inflate), decoded (8-bit RGB or RGBA, no interlace: Chrome's
 * Page.captureScreenshot), each field's box painted over (CSS px × the capture's ratio → device px, rounded OUTWARD, clamped to the
 * picture), and written again (filter 0, deflate, its own CRC32). Any other shape is NOT TAKEN (picture_unreadable). It runs ONLY inside
 * src/server/browser-picture-cover-worker.js — never on the hub's loop (a 2048² capture is 16 MiB of pixels).
 */
const zlib = require('zlib');
const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const COVER_RGBA = Object.freeze([128, 128, 128, 255]);   // a flat grey: nothing of the field shows through
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

/** the PNG's header, read before anything else → {ok, width, height, bitDepth, colorType, compression, filter, interlace} | {ok:false} */
function headerOf(png) {
  const b = Buffer.isBuffer(png) ? png : null;
  if (!b || b.length < 33 || !b.subarray(0, 8).equals(SIG) || b.toString('latin1', 12, 16) !== 'IHDR') return { ok: false, why: 'read_failed' };
  return { ok: true, width: b.readUInt32BE(16), height: b.readUInt32BE(20), bitDepth: b[24], colorType: b[25], compression: b[26], filter: b[27], interlace: b[28] };
}

/** the pixels (8-bit RGB / RGBA, no interlace; the five filters undone) → {ok, width, height, channels, pixels} | {ok:false} */
function decode(png) {
  const h = headerOf(png); if (!h.ok) return h;
  if (h.bitDepth !== 8 || (h.colorType !== 2 && h.colorType !== 6) || h.compression !== 0 || h.filter !== 0 || h.interlace !== 0) return { ok: false, why: 'read_failed', shape: { bitDepth: h.bitDepth, colorType: h.colorType, interlace: h.interlace } };
  const ch = h.colorType === 6 ? 4 : 3, stride = h.width * ch;
  const parts = []; let off = 8;
  while (off + 12 <= png.length) {
    const len = png.readUInt32BE(off), type = png.toString('latin1', off + 4, off + 8);
    if (off + 12 + len > png.length) return { ok: false, why: 'read_failed' };
    if (type === 'IDAT') parts.push(png.subarray(off + 8, off + 8 + len));
    if (type === 'IEND') break;
    off += 12 + len;
  }
  let raw = null;
  try { raw = zlib.inflateSync(Buffer.concat(parts), { maxOutputLength: (stride + 1) * h.height + 1 }); } catch { return { ok: false, why: 'read_failed' }; }
  if (raw.length !== (stride + 1) * h.height) return { ok: false, why: 'read_failed' };
  const out = Buffer.alloc(stride * h.height);
  for (let y = 0; y < h.height; y++) {
    const ft = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const cur = out.subarray(y * stride, (y + 1) * stride), prev = y ? out.subarray((y - 1) * stride, y * stride) : null;
    if (ft > 4) return { ok: false, why: 'read_failed' };
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? cur[x - ch] : 0, b = prev ? prev[x] : 0, c = prev && x >= ch ? prev[x - ch] : 0;
      let v = line[x];
      if (ft === 1) v += a;
      else if (ft === 2) v += b;
      else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[x] = v & 0xff;
    }
  }
  return { ok: true, width: h.width, height: h.height, channels: ch, pixels: out };
}

/** each device-px box painted over, clamped to the picture → the number of pixels painted */
function paint(img, boxes) {
  const { width, height, channels, pixels } = img; let n = 0;
  for (const b of Array.isArray(boxes) ? boxes : []) {
    const x0 = Math.max(0, b.x), y0 = Math.max(0, b.y), x1 = Math.min(width, b.x + b.w), y1 = Math.min(height, b.y + b.h);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = (y * width + x) * channels; for (let k = 0; k < channels; k++) pixels[o + k] = COVER_RGBA[k]; n++; }
  }
  return n;
}

/** the pixels written again: filter 0 a line, deflate, IHDR + IDAT + IEND with their CRC32 */
function encode(img) {
  const { width, height, channels, pixels } = img, stride = width * channels;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) { raw[y * (stride + 1)] = 0; pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride); }
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'latin1'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = channels === 4 ? 6 : 2;
  return Buffer.concat([SIG, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}

/** CSS-px boxes × the ratio → device px, rounded OUTWARD (a field's edge pixel is always painted) */
function deviceBoxes(boxes, ratio) {
  const r = Number(ratio);
  return (Array.isArray(boxes) ? boxes : []).map((b) => { const x0 = Math.floor(Number(b.x) * r), y0 = Math.floor(Number(b.y) * r); return { x: x0, y: y0, w: Math.ceil((Number(b.x) + Number(b.w)) * r) - x0, h: Math.ceil((Number(b.y) + Number(b.h)) * r) - y0 }; });
}

/** unit 2e (主开发 r10255 line 8): a CSS-px crop × the ratio → its device-px rectangle, rounded OUTWARD and clamped to the picture
 *  (the part's own edge pixel is kept; every field inside it is covered already) → {x, y, w, h} | null (nothing of it in the picture) */
function deviceCrop(crop, ratio, width, height) {
  const r = Number(ratio);
  if (!crop || !(r > 0)) return null;
  const x0 = Math.max(0, Math.floor(Number(crop.x) * r)), y0 = Math.max(0, Math.floor(Number(crop.y) * r));
  const x1 = Math.min(Number(width), Math.ceil((Number(crop.x) + Number(crop.w)) * r)), y1 = Math.min(Number(height), Math.ceil((Number(crop.y) + Number(crop.h)) * r));
  return Number.isFinite(x0 + y0 + x1 + y1) && x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}
/** the device-px rectangle of a decoded picture, as a picture of its own */
function cut(img, c) {
  const { width, channels, pixels } = img, stride = width * channels, row = c.w * channels;
  const out = Buffer.alloc(row * c.h);
  for (let y = 0; y < c.h; y++) pixels.copy(out, y * row, (c.y + y) * stride + c.x * channels, (c.y + y) * stride + c.x * channels + row);
  return { width: c.w, height: c.h, channels, pixels: out };
}

/** THE COVER: the header judged first, the pixels painted, the picture as it leaves judged again → {ok, png, painted, width, height} |
 *  {ok:false, code, why}. Unit 2e: a `crop` (CSS px, the part's box cut to the window) is cut AFTER the cover — COVER FIRST, THEN THE
 *  CROP, never the reverse (r10255 line 8): the picture that leaves is the covered capture's own pixels inside the part's box */
function coverPng(png, boxes, ratio, crop = null) {
  const P = require('./browser-peer-picture.js');
  const h = headerOf(png); if (!h.ok) return { ok: false, code: 'picture_unreadable', why: 'read_failed' };
  const sv = P.sizeVerdict({ width: h.width, height: h.height, bytes: png.length }); if (!sv.ok) return { ok: false, code: sv.code, why: sv.why || null };
  if (!(Number(ratio) > 0)) return { ok: false, code: 'picture_unreadable', why: 'ratio' };
  const img = decode(png); if (!img.ok) return { ok: false, code: 'picture_unreadable', why: 'read_failed' };
  const painted = paint(img, deviceBoxes(boxes, ratio));
  let leaves = img;
  if (crop) { const c = deviceCrop(crop, ratio, img.width, img.height); if (!c) return { ok: false, code: 'picture_part_outside' }; leaves = cut(img, c); }
  const out = encode(leaves);
  const sv2 = P.sizeVerdict({ width: leaves.width, height: leaves.height, bytes: out.length, covered: true }); if (!sv2.ok) return { ok: false, code: sv2.code, why: sv2.why || null };
  return { ok: true, png: out, painted, width: leaves.width, height: leaves.height };
}

module.exports = { COVER_RGBA, crc32, headerOf, decode, encode, deviceBoxes, deviceCrop, cut, coverPng };
