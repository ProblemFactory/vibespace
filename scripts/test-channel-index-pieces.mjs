#!/usr/bin/env node
// test-channel-index-pieces — row B-f37d A1 (lane lg-providers; the design memo's first unit, 主开发 r6644 / r6728 / r6689): THE ONE
// INDEX FILE, READ IN PIECES AND STOPPED WITHOUT ONE TURN. FAST, in-process: the real channels store in scratch folders (no engine, no
// server, no vendor). ① THE KEPT ROW COUNT (store.index.count(): O(1), kept at each birth, counted at the open, recounted once after an
// act that reached the whole map; 0 while held) equals the map's keys after every step; RED: a copy without the whole-map recount.
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const ROOT = scratch('chan-index-pieces');
const cleanup = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
fs.rmSync(ROOT, { recursive: true, force: true });
const MUTE = mutantCopies('chan-index-pieces', REPO);
const STORE_SRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
const quiet = { log() {}, warn() {}, error() {} };
let seq = 0;

// ── ① THE KEPT ROW COUNT ─────────────────────────────────────────────────────────────────────────────────────────────
console.log('① the kept row count: equal to the map\'s keys after every step; recounted after a whole-map act; 0 while held');
async function countWalk(mod) {
  const { createChannelStore } = mod;
  const dir = path.join(ROOT, `c${++seq}`);
  const steps = [];
  const st = createChannelStore({ dir, log: quiet });
  const keys = () => Object.keys(st.index.rows()).length;
  const step = (what) => steps.push({ what, count: st.index.count(), keys: keys() });
  step('empty');
  await st.index.update(() => { for (let i = 0; i < 40; i++) st.index.entry(`a${i % 3}`, `c${i}`); });
  step('40 births');
  await st.index.update(() => { st.index.entry('a0', 'c0'); st.index.entry('a0', 'c0').title = 'again'; });
  step('a row touched again (no birth)');
  await st.index.update(() => { const all = st.index.live(); for (const k of Object.keys(all)) if (k.startsWith('a1/')) delete all[k]; });   // reached the whole map: deletes by its own hand
  step('a whole-map act deleting an account\'s rows');
  await st.index.update(() => { st.index.entry('a9', 'late'); });
  step('a birth after it');
  st.close();
  const st2 = createChannelStore({ dir, log: quiet });
  steps.push({ what: 'the next open (the index + its journal replayed)', count: st2.index.count(), keys: Object.keys(st2.index.rows()).length });
  st2.close();
  fs.writeFileSync(path.join(dir, 'index.json'), '[1, 2, 3]');   // JSON, not an index: held «damaged»
  try { fs.rmSync(path.join(dir, 'index-acts.ndjson'), { force: true }); } catch { }
  const st3 = createChannelStore({ dir, log: quiet });
  steps.push({ what: 'a held start (a document that is not an index)', count: st3.index.count(), keys: Object.keys(st3.index.rows()).length, held: st3.heldOf(['index.json']).length === 1 });
  st3.close();
  return steps;
}
{
  const steps = await countWalk(require(path.join(REPO, 'src/channel-store.js')));
  const bad = steps.filter((x) => x.count !== x.keys);
  ok(bad.length === 0 && steps.length === 7 && steps[1].count === 40 && steps[3].count === 27 && steps[4].count === 28 && steps[5].count === 28 && steps[6].count === 0 && steps[6].held === true,
    'store.index.count() equals the map\'s keys after EVERY step — births, a touch that is no birth, a whole-map act deleting rows by its own hand (recounted), a birth after it, the next open (the journal replayed), a held start (0)', JSON.stringify(steps));
  const anchor = 'if (curTouch) curTouch.all = true; else { recount(); fire(null);';
  const mut = STORE_SRC.split(anchor).length === 2 ? MUTE.load('src/channel-store.js', STORE_SRC.replace(anchor, 'if (curTouch) curTouch.all = true; else { fire(null);'), 'count-no-recount') : null;
  const red = mut ? await countWalk(mut) : null;
  ok(!!red && red[3].count !== red[3].keys, 'RED CONTROL: a copy without the whole-map recount keeps a stale count after the act that deleted rows by its own hand', JSON.stringify(red && red[3]));
}

report();
