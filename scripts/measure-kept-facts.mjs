#!/usr/bin/env node
// UNIT A (主开发 r12441 / r12446, lane nl-mounts): THE HUB LOOP's COST OF A SWEEP REPLY's KEPT FACTS.
// At every sweep the facts cross from the «sessions-sweep» worker. postMessage is a structured clone, so the hub's loop
// DESERIALISES them on receipt. They are then noted into the route's Map (src/routes/sessions.js noteSweepFacts).
// Measured on made-up rows of the release's shapes (a 43-character key, a ~52-character folder, 36-character ids, no machine),
// at 1 000 and 10 000 rows, on THIS thread:
//   receive: v8.deserialize of the facts as v8.serialize writes them (the serializer a worker's postMessage uses);
//   note:    the route's own noteSweepFacts over the received list (the product's one fill, called as the product calls it).
// The serialising happens in the worker (off the loop) and is not counted.
// Nine runs a size after two warm runs; the median and the worst are printed. The LAST line is the measurement.
// Usage: node scripts/measure-kept-facts.mjs [--json]
import path from 'node:path';
import v8 from 'node:v8';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SW = require(path.join(REPO, 'src/sessions-sweep.js'));
const RS = require(path.join(REPO, 'src/routes/sessions.js'));
const JSON_OUT = process.argv.includes('--json');

const rowsOf = (n) => Array.from({ length: n }, (_, i) => {
  const id = `0c9a1e7e-made-4000-8000-${String(i).padStart(12, '0')}`;
  return { sessionKey: `claude:${id}`, cwd: `/home/made-up-user/projects/made-up-project-${i % 50}/sub`, backend: 'claude', backendSessionId: id, sessionId: id };
});
const now = () => Number(process.hrtime.bigint()) / 1e6;
const median = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
const worst = (a) => Math.max(...a);
const r2 = (x) => Math.round(x * 100) / 100;

function measure(n) {
  const bytes = v8.serialize(SW.keptFactsOf(rowsOf(n)));   // what the worker hands across (off the loop)
  const recv = [], note = [];
  for (let i = 0; i < 11; i++) {
    const t0 = now();
    const list = v8.deserialize(bytes);   // the loop's receipt
    const t1 = now();
    RS._noteSweepFacts(list);   // the route's own fill
    const t2 = now();
    if (i >= 2) { recv.push(t1 - t0); note.push(t2 - t1); }
  }
  RS._noteSweepFacts(null);
  const total = recv.map((x, i) => x + note[i]);
  return { rows: n, bytes: bytes.length, receive: { median: r2(median(recv)), worst: r2(worst(recv)) }, note: { median: r2(median(note)), worst: r2(worst(note)) }, total: { median: r2(median(total)), worst: r2(worst(total)) } };
}

const out = [measure(1000), measure(10000)];
if (JSON_OUT) console.log(JSON.stringify({ node: process.version, out }));
for (const m of out) console.log(`${m.rows} rows (${m.bytes} bytes across): receive ${m.receive.median} ms (worst ${m.receive.worst}), note ${m.note.median} ms (worst ${m.note.worst}), total ${m.total.median} ms (worst ${m.total.worst})`);
console.log(`MEASURE kept-facts (${process.version}): ${out.map((m) => `${m.rows} rows ${m.total.median} ms median / ${m.total.worst} ms worst`).join(' · ')}`);
process.exit(0);
