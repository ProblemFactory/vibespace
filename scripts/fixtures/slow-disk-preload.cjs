'use strict';
// scripts/test-start-slow-disk.mjs: A DISK THAT TAKES ITS TIME, under one hub (`node -r`, never product code; no mount and no tracer: the calls themselves wait). Each rename and each sync takes SLOW_DISK_MS, on whatever thread of
// the hub asks it. One that the MAIN thread does itself is a hold of everybody: it is written down with its time, its file and the line that asked. Programs that the hub starts are not slowed
const fs = require('fs'), path = require('path'), { isMainThread } = require('worker_threads'), MS = +process.env.SLOW_DISK_MS || 0, OUT = process.env.SLOW_DISK_OUT;
if (MS && OUT && (!isMainThread || path.basename(process.argv[1] || '') === 'server.js')) {   // (the hub, and its own threads, which are handed this file too)
  const cell = new Int32Array(new SharedArrayBuffer(4)), append = fs.appendFileSync.bind(fs), names = new Map(), open = fs.openSync, pause = () => new Promise((r) => setTimeout(r, MS));
  const told = (fn, file) => { const line = (new Error().stack || '').split('\n').slice(3).find((l) => /\/(?:src|server\.js)/.test(l) && !/durable-file|fd-close|slow-disk/.test(l)) || ''; append(OUT, JSON.stringify({ at: Date.now(), fn, file: path.basename(String(file || '?')), by: (/\/((?:src\/|server\.js)[^)]*)/.exec(line) || [])[1] || '?' }) + '\n'); };
  // the moment of the open door, in the same list: by the hub's own line, as it is written
  if (isMainThread) { const write = process.stdout.write; process.stdout.write = function (b, ...a) { if (/\[boot\] ready for pages after/.test(String(b))) append(OUT, JSON.stringify({ at: Date.now(), door: true }) + '\n'); return write.call(process.stdout, b, ...a); }; }
  fs.openSync = function (p, ...a) { const fd = open.call(fs, p, ...a); names.set(fd, p); return fd; };
  for (const k of ['renameSync', 'fsyncSync', 'fdatasyncSync']) { const f = fs[k]; fs[k] = function (...a) { if (isMainThread) told(k, k === 'renameSync' ? a[1] : names.get(a[0])); Atomics.wait(cell, 0, 0, MS); return f.apply(fs, a); }; }
  const rename = fs.promises.rename, openBeside = fs.promises.open; let met = false;
  fs.promises.rename = async (...a) => { await pause(); return rename.apply(fs.promises, a); };
  fs.promises.open = async (...a) => { const h = await openBeside.apply(fs.promises, a); if (!met) { met = true; const P = Object.getPrototypeOf(h); for (const k of ['sync', 'datasync']) { const f = P[k]; P[k] = async function (...x) { await pause(); return f.apply(this, x); }; } } return h; };
}
