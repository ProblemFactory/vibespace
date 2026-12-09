#!/usr/bin/env node
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// THE PICTURE's COVER ON ITS BYTES (row B-98ea unit 2d, C2, lane lg-vault-file, 主开发 r9191 (1), (6)) — src/browser-peer-png.js (PURE),
// src/server/browser-picture-cover-worker.js and src/server/browser-picture-cover.js. Fast, in-process (one worker thread):
//   ① THE DECODER against pixels this suite knows: a PNG written HERE with every filter (None, Sub, Up, Average, Paeth), RGB and RGBA —
//      every pixel back as written; another shape (16-bit, a palette, interlaced) or a broken stream is refused (read_failed).
//   ② THE COVER: each CSS box × the ratio painted over (rounded OUTWARD, clamped), nothing else touched; the written picture reads back
//      the same. RED: a painter that stops one row short leaves a field's last row showing.
//   ③ THE SIZE judged on the header FIRST: a header past 2048² px is picture_too_large before any inflate (its stream is never read).
//   ④ THE ROAD: the hub's door covers through ONE worker and answers the covered picture; a worker that never answers is refused at its
//      deadline (slow); the memory census's three marks are there (tracked, the memory answer skipped, answered first in the worker).
// Run: node scripts/test-browser-peer-png.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const DIR = scratchDir('peer-png');
const MC = mutantCopies('browser-peer-png', REPO);
const PNG = require(path.join(REPO, 'src/browser-peer-png.js'));
const PC = require(path.join(REPO, 'src/server/browser-picture-cover.js'));
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');

/** THIS suite's own writer (never the module's): every line its own filter, the forward filters of the PNG standard */
function writePng({ width, height, channels, pixels, filters, bitDepth = 8, colorType = null, interlace = 0, raw = null }) {
  const stride = width * channels, out = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const ft = filters[y % filters.length]; out[y * (stride + 1)] = ft;
    for (let x = 0; x < stride; x++) {
      const v = pixels[y * stride + x], a = x >= channels ? pixels[y * stride + x - channels] : 0, b = y ? pixels[(y - 1) * stride + x] : 0, c = y && x >= channels ? pixels[(y - 1) * stride + x - channels] : 0;
      let p = 0;
      if (ft === 1) p = a; else if (ft === 2) p = b; else if (ft === 3) p = (a + b) >> 1; else if (ft === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[y * (stride + 1) + 1 + x] = (v - p) & 0xff;
    }
  }
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'latin1'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(PNG.crc32(td)); return Buffer.concat([len, td, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = bitDepth; ihdr[9] = colorType == null ? (channels === 4 ? 6 : 2) : colorType; ihdr[12] = interlace;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', raw || zlib.deflateSync(out)), chunk('IEND', Buffer.alloc(0))]);
}
const picture = (w, h, ch, seed = 7) => { const px = Buffer.alloc(w * h * ch); let s = seed; for (let i = 0; i < px.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; px[i] = s & 0xff; } return px; };

console.log('① the decoder: every filter, RGB and RGBA, back as written; another shape refused');
{
  const rows = [];
  for (const ch of [3, 4]) for (const ft of [0, 1, 2, 3, 4]) { const px = picture(17, 9, ch, 11 + ft); const d = PNG.decode(writePng({ width: 17, height: 9, channels: ch, pixels: px, filters: [ft] })); rows.push({ ch, ft, same: d.ok && d.pixels.equals(px) }); }
  const mixed = picture(31, 12, 4, 5); const dm = PNG.decode(writePng({ width: 31, height: 12, channels: 4, pixels: mixed, filters: [0, 1, 2, 3, 4, 4, 3] }));
  ok(rows.every((r) => r.same) && dm.ok && dm.pixels.equals(mixed), `every filter (None, Sub, Up, Average, Paeth), RGB and RGBA, and a picture mixing them line by line: every pixel back as written — ${rows.map((r) => `${r.ch === 4 ? 'RGBA' : 'RGB'}/${r.ft} ${r.same ? 'same' : 'DIFFERS'}`).join(' · ')}`, rows);
  const px = picture(4, 4, 3);
  const others = [PNG.decode(writePng({ width: 4, height: 4, channels: 3, pixels: px, filters: [0], bitDepth: 16 })), PNG.decode(writePng({ width: 4, height: 4, channels: 3, pixels: px, filters: [0], colorType: 3 })), PNG.decode(writePng({ width: 4, height: 4, channels: 3, pixels: px, filters: [0], interlace: 1 })), PNG.decode(writePng({ width: 4, height: 4, channels: 3, pixels: px, filters: [0], raw: Buffer.from('not a stream') })), PNG.decode(Buffer.from('not a png at all, not at all'))];
  ok(others.every((d) => !d.ok && d.why === 'read_failed'), '16-bit, a palette, an interlaced picture, a broken stream and no PNG at all: each refused (read_failed) — never guessed', others.map((d) => d.why));
}

console.log('② the cover: each box × the ratio painted over, outward, clamped; nothing else touched');
{
  const W = 40, H = 30, px = picture(W, H, 4, 3);
  const png = writePng({ width: W, height: H, channels: 4, pixels: px, filters: [4, 1] });
  const boxes = [{ x: 2.4, y: 3.6, w: 5, h: 4.2 }, { x: 15, y: 12, w: 30, h: 30 }];   // CSS px; the second runs past the picture's edge
  const r = PNG.coverPng(png, boxes, 2);
  const dev = PNG.deviceBoxes(boxes, 2);
  const back = r.ok ? PNG.decode(r.png) : { ok: false };
  const inside = (x, y) => dev.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  let wrongIn = 0, wrongOut = 0;
  if (back.ok) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, got = [...back.pixels.subarray(o, o + 4)]; if (inside(x, y)) { if (got.join() !== PNG.COVER_RGBA.join()) wrongIn++; } else if (got.join() !== [...px.subarray(o, o + 4)].join()) wrongOut++; }
  ok(r.ok && back.ok && wrongIn === 0 && wrongOut === 0 && dev[0].x === 4 && dev[0].y === 7 && dev[0].w === 11 && dev[0].h === 9, `the boxes × 2, rounded OUTWARD (2.4..7.4 → 4..15, 3.6..7.8 → 7..16) and clamped at the edge: ${r.painted} pixels painted, every one the cover's grey, every other pixel as captured`, { dev, wrongIn, wrongOut, painted: r.painted });
  const rt = PNG.decode(PNG.encode({ width: W, height: H, channels: 4, pixels: px }));
  ok(rt.ok && rt.pixels.equals(px), 'the writer\'s picture reads back pixel for pixel');
  const RED = MC.load('src/browser-peer-png.js', anchored(src('src/browser-peer-png.js'), 'for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++)', 'for (let y = y0; y < y1 - 1; y++) for (let x = x0; x < x1; x++)', 'a painter one row short'), 'row-short');
  const rr = RED.coverPng(png, [{ x: 2, y: 2, w: 5, h: 5 }], 1), rb = rr.ok ? RED.decode(rr.png) : null;
  const lastRowShows = !!rb && [...rb.pixels.subarray((6 * W + 2) * 4, (6 * W + 2) * 4 + 4)].join() !== PNG.COVER_RGBA.join();
  ok(lastRowShows, 'RED (a painter that stops one row short): a field\'s last row shows in the picture — ② reads it');
}

console.log('③ the size judged on the header first');
{
  const tiny = writePng({ width: 2, height: 2, channels: 3, pixels: picture(2, 2, 3), filters: [0] });
  const huge = Buffer.from(tiny); huge.writeUInt32BE(3000, 16); huge.writeUInt32BE(3000, 20);   // a header past 2048² px over a 2×2 stream
  const r = PNG.coverPng(huge, [], 1);
  ok(!r.ok && r.code === 'picture_too_large', 'a header past 2048² px is picture_too_large BEFORE any inflate (its stream, too small for it, is never read)', r);
  ok(PNG.headerOf(tiny).ok && PNG.headerOf(tiny).width === 2 && !PNG.coverPng(tiny, [], 0).ok, 'the header reads its numbers; a ratio not read refuses (ratio)');
}

console.log('④ the road: ONE worker a picture, its deadline, the memory census\'s marks');
{
  const W = 20, H = 10, px = picture(W, H, 3, 9), png = writePng({ width: W, height: H, channels: 3, pixels: px, filters: [2] });
  const r = await PC.coverPicture(png, [{ x: 1, y: 1, w: 3, h: 3 }], 1);
  const back = r.ok ? PNG.decode(r.png) : null;
  ok(r.ok && !!back && back.ok && r.painted === 9 && [...back.pixels.subarray((1 * W + 1) * 3, (1 * W + 1) * 3 + 3)].join() === PNG.COVER_RGBA.slice(0, 3).join(), `the hub's door covers through its worker and answers the covered picture (${r.painted} pixels, ${r.width}×${r.height})`, { ok: r.ok, painted: r.painted, code: r.code });
  const silent = path.join(DIR, 'silent-cover-worker.js');
  fs.writeFileSync(silent, `const { parentPort } = require('worker_threads'); const { answerMemory } = require(${JSON.stringify(path.join(REPO, 'src/worker-memory.js'))}); parentPort.on('message', (msg) => { if (answerMemory(msg, parentPort)) return; });\n`);
  const t0 = Date.now(); const s = await PC.coverPicture(png, [], 1, { timeoutMs: 400, workerFile: silent }); const took = Date.now() - t0;
  ok(!s.ok && s.code === 'picture_unreadable' && s.why === 'slow', `a worker that never answers is refused at its deadline (slow; it took ${took} ms, said, never judged), and ended`, s);
  const site = src('src/server/browser-picture-cover.js'), wk = src('src/server/browser-picture-cover-worker.js');
  ok(/\btrackWorker\(/.test(site) && site.includes(".ev === 'memory') return;") && /parentPort\.on\('message', \(msg\) => \{\s*if \(answerMemory\(msg, parentPort\)\) return;/.test(wk) && PC.COVER_MS === 3000, 'the memory census\'s three marks: the worker is tracked, its memory answer skipped by the hub, answered FIRST in the worker\'s loop; the deadline 3 s');
}

console.log('⑤ unit 2e (主开发 r10255 line 8): ONE PART — COVER FIRST, THEN THE CROP: the crop in device pixels rounded outward, clamped; the field inside it covered, the picture the crop\'s size; through the worker too');
{
  const W = 12, H = 10, px = picture(W, H, 4, 11), png = writePng({ width: W, height: H, channels: 4, pixels: px, filters: [0, 1, 4] });
  const GREY = PNG.COVER_RGBA.join();
  const at = (img, x, y) => [...img.pixels.subarray((y * img.width + x) * img.channels, (y * img.width + x) * img.channels + img.channels)].join();
  const field = { x: 3, y: 3, w: 2, h: 2 }, crop = { x: 2, y: 2, w: 5, h: 4 };
  const r = PNG.coverPng(png, [field], 1, crop), back = r.ok ? PNG.decode(r.png) : null;
  const fieldGrey = !!back && [[1, 1], [2, 1], [1, 2], [2, 2]].every(([x, y]) => at(back, x, y) === GREY);
  const restKept = !!back && [[0, 0], [4, 3], [3, 0]].every(([x, y]) => at(back, x, y) === [...px.subarray(((y + 2) * W + x + 2) * 4, ((y + 2) * W + x + 2) * 4 + 4)].join());
  ok(r.ok && r.width === 5 && r.height === 4 && !!back && back.width === 5 && back.height === 4 && fieldGrey && restKept, 'a part of 5 × 4 cut from a covered 12 × 10: the field inside it grey at its own place, every other pixel the capture\'s own', { ok: r.ok, w: r.width, h: r.height, fieldGrey, restKept });
  ok(JSON.stringify(PNG.deviceCrop({ x: 1.2, y: 1.2, w: 2.5, h: 2.5 }, 2, 100, 100)) === JSON.stringify({ x: 2, y: 2, w: 6, h: 6 }) && JSON.stringify(PNG.deviceCrop({ x: 98, y: 0, w: 10, h: 1 }, 1, 100, 100)) === JSON.stringify({ x: 98, y: 0, w: 2, h: 1 }) && PNG.deviceCrop({ x: 200, y: 0, w: 5, h: 5 }, 1, 100, 100) === null,
    'the crop × the ratio rounded OUTWARD (1.2 at ×2 ⇒ 2, 3.7 ⇒ 8), clamped to the picture; nothing of it inside ⇒ none (the part outside, by name)');
  const out = PNG.coverPng(png, [], 1, { x: 50, y: 50, w: 5, h: 5 });
  ok(!out.ok && out.code === 'picture_part_outside', 'a crop with nothing inside the capture: NOT TAKEN, outside by name — never an empty picture', out);
  const PSRC = src('src/browser-peer-png.js');
  const CUT_FIRST = MC.load('src/browser-peer-png.js', anchored(PSRC, "  const painted = paint(img, deviceBoxes(boxes, ratio));\n  let leaves = img;\n  if (crop) { const c = deviceCrop(crop, ratio, img.width, img.height); if (!c) return { ok: false, code: 'picture_part_outside' }; leaves = cut(img, c); }\n",
    "  let leaves = img;\n  if (crop) { const c = deviceCrop(crop, ratio, img.width, img.height); if (!c) return { ok: false, code: 'picture_part_outside' }; leaves = cut(img, c); }\n  const painted = paint(leaves, deviceBoxes(boxes, ratio));\n", 'crop before the cover'), 'u2e-crop-first');
  const rr = CUT_FIRST.coverPng(png, [field], 1, crop), bb = rr.ok ? CUT_FIRST.decode(rr.png) : null;
  ok(!!bb && !(at(bb, 1, 1) === GREY), 'RED (a copy that cuts the crop BEFORE the cover): the field\'s boxes land in the wrong place — its first pixel inside the part is NOT grey; the leg above reads it', bb && at(bb, 1, 1));
  const w = await PC.coverPicture(png, [field], 1, { crop }), wb = w.ok ? PNG.decode(w.png) : null;
  ok(w.ok && w.width === 5 && w.height === 4 && !!wb && at(wb, 1, 1) === GREY, 'the hub\'s road: the worker covers, then cuts (its crop by message)', { ok: w.ok, w: w.width, h: w.height });
}

fs.rmSync(DIR, { recursive: true, force: true });
report();
