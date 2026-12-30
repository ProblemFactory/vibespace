// A STAND-IN for src/window-stream-helper.py (scripts/test-window-stream.mjs), run by node: the same lines on stdin and stdout, the
// same file, no display. Picture n is one colour (every byte n & 255), or for a JPEG FF D8, bytes n & 127, FF D9. Every line it is told goes to
// <STANDIN_DIR>/heard; what it does is read from <STANDIN_DIR>/do (one word): '' = as the real one · 'deaf' = hears no end, and answers no question · 'refuse' ·
// 'die' = ends with no word · 'changed' = says once that the windows changed · 'display' = its display went away · 'still' = no new picture.
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const dir = process.env.STANDIN_DIR, PAGE = 4096;
const say = (o) => fs.writeSync(1, JSON.stringify(o) + '\n'), heard = (o) => fs.appendFileSync(path.join(dir, 'heard'), JSON.stringify(o) + '\n');
const todo = () => { try { return fs.readFileSync(path.join(dir, 'do'), 'utf8').trim(); } catch { return ''; } };
let req = null, fd = null, n = 0, plan = null, changed = false, over = false, bell = null;
const u32 = (at, v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v); fs.writeSync(fd, b, 0, 4, at); }, u64 = (at, v) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(v)); fs.writeSync(fd, b, 0, 8, at); };
const end = (why) => { if (over) return; over = true; if (fd !== null) { u64(16, 0); u32(12, 2); for (const f of [req.file, req.bell]) { try { fs.unlinkSync(f); } catch { } } } say({ bye: true, why, pictures: n }); process.exit(0); };
function put() {
  const [rx, ry, w0, h0] = req.region || [0, 0, plan.w, plan.h], scale = req.maxSide ? Math.min(1, req.maxSide / Math.max(w0, h0)) : 1, w = Math.round(w0 * scale), h = Math.round(h0 * scale);
  n++;
  const px = req.form === 'jpeg' ? Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.alloc(w * h, n & 127), Buffer.from([0xff, 0xd9])]) : Buffer.alloc(w * h * 4, n & 255), at = 64 + 64 * (n % req.slots);
  fs.writeSync(fd, px, 0, px.length, PAGE + req.slotBytes * (n % req.slots));
  const r = Buffer.alloc(64); r.writeBigUInt64LE(BigInt(n), 0); r.writeBigUInt64LE(BigInt(Date.now()) * 1000000n, 8); r.writeUInt32LE(w, 16); r.writeUInt32LE(h, 20); r.writeUInt32LE(req.form === 'jpeg' ? 0 : w * 4, 24); r.writeUInt32LE(req.form === 'jpeg' ? 2 : 1, 28); r.writeBigUInt64LE(BigInt(px.length), 32); r.writeDoubleLE(scale, 40); r.writeInt32LE(rx, 48); r.writeInt32LE(ry, 52);
  fs.writeSync(fd, r, 0, 64, at); u64(16, n); if (n === 1) u32(12, 1);
  try { fs.writeSync(bell, '.'); } catch { }
  return { w, h };
}
function begin(q) {
  req = q; plan = q.plan;
  if (todo() === 'refuse') { say({ ok: false, code: 'stream_no_room', why: 'no room (stand-in)' }); say({ bye: true, why: 'failed', pictures: 0 }); process.exit(0); }
  fd = fs.openSync(q.file, 'wx+', 0o600); fs.writeSync(fd, Buffer.from('VSPICT01'), 0, 8, 0); u32(8, 1); u32(24, q.slots); u32(28, PAGE); u64(32, q.slotBytes);
  execFileSync('mkfifo', ['-m', '600', q.bell]); bell = fs.openSync(q.bell, fs.constants.O_RDWR | fs.constants.O_NONBLOCK);
  say({ ok: true, ...put(), grab: 'stand-in', told: 'stand-in' });
  setInterval(() => { const d = todo(); if (d === 'die') process.exit(9); if (d === 'display') end('display'); if (d === 'changed' && !changed) { changed = true; say({ changed: true }); } if (d !== 'changed') changed = false; if (d !== 'still') put(); }, 1000 / q.fps);
}
let line = '';
process.stdin.on('data', (d) => { line += d; for (let i = line.indexOf('\n'); i >= 0; i = line.indexOf('\n')) { const q = JSON.parse(line.slice(0, i)); line = line.slice(i + 1); heard(q);
  if (q.sweep) { const swept = {}; for (const f of q.sweep) { let k = 0; try { if (/\.pictures$/.test(f)) k = Number(fs.readFileSync(f).readBigUInt64LE(16)); } catch { } try { fs.unlinkSync(f); } catch { } swept[f] = k; } say({ swept }); process.exit(0); }
  if (q.end) { if (todo() !== 'deaf') end('asked'); } else if (q.there) { if (todo() !== 'deaf') say({ there: true }); } else if (q.plan && req) plan = q.plan; else if (!req) begin(q); } });
process.stdin.on('end', () => { heard({ stdin: 'closed' }); if (todo() !== 'deaf') end('hub'); });
