'use strict';
// FILE-CHECKPOINT CHAINS (row B-437e U1b — 主开发 r6144 / r6148; lane lg-rewind). ONE small hub store keyed by the conversation,
// data/file-checkpoint-chains.json: for a Claude chat conversation whose files switch is on, the FIRST start of its current chain —
// the start since which EVERY start of it ran with file copies on a build measured RESUME-KEEPS (src/ckpt-switch.js resumeVerdict).
// A resume, «Restart now to apply» and a pool or model restart each start a NEW hub session with its own meta, so the chain cannot
// ride the meta: it is kept here, by conversation (`claude:<its id>`).
// THE LAWS (r6148):
//   (1) IT FAILS TOWARD TODAY. A store that did not read, a torn one, a pruned conversation, a record of another shape: each reads as
//       NO chain, and the files door judges by this run's start alone, as U1 does. Never a wider span than a read record proves.
//   (2) NOTHING REMOVES OR REWRITES THE FILE AT A START OR ON A TIMER BECAUSE IT IS SILENT OR UNREAD: until ONE read answers data or
//       missing, nothing is written (a start before it is kept pending and applied on top of that read; a read that fails drops
//       them — no chain). Pruning happens only inside one of its own writes (the writer's produce).
//   (3) ITS WRITE IS THE STORE WRITER's PACED (handed) CLASS: the bytes go off the loop with the writer's own pacing; a start never
//       waits on it. Who asks is always a start (a person's press, a resume, a pool's restart) — none of them waits for this record:
//       a lost last write costs only a chain that starts again at the next start (today's span), never a wider one.
const fs = require('fs');
const path = require('path');
const SR = require('../store-read.js');

const FILE = 'file-checkpoint-chains.json';
const STORE_NAME = 'file-checkpoint-chains.write';
const CONV_MAX = 2000;   // the newest conversations kept — pruned only inside a write (law 2)
const KEY = /^claude:[\w-]{8,80}$/;
const isRec = (r) => !!r && typeof r === 'object' && !Array.isArray(r) && Number.isFinite(Number(r.lastAt)) && Number(r.lastAt) > 0 && typeof r.lastOn === 'boolean'
  && (r.firstAt === null || (Number.isFinite(Number(r.firstAt)) && Number(r.firstAt) > 0 && Number(r.firstAt) <= Number(r.lastAt)));
const SHAPE = (j) => !!j && typeof j === 'object' && !Array.isArray(j) && j.v === 1 && !!j.chains && typeof j.chains === 'object' && !Array.isArray(j.chains);

/** PURE — one start of a conversation → its next record. `on` = this start ran with file copies; `keeps` = its build is measured
 *  RESUME-KEEPS. The chain continues ONLY when this start is on and keeps AND the previous start was on and kept; anything else
 *  starts it again at this start (or ends it: a start without copies). */
function nextChain(prev, { on, at, keeps }) {
  const p = isRec(prev) ? prev : null;
  if (on !== true) return { firstAt: null, lastAt: at, lastOn: false, keeps: false };
  if (keeps === true && p && p.lastOn === true && p.keeps === true && p.firstAt) return { firstAt: Number(p.firstAt), lastAt: at, lastOn: true, keeps: true };
  return { firstAt: at, lastAt: at, lastOn: true, keeps: keeps === true };
}

function create({ dataDir, writer = null, readFile = null, log = () => { } } = {}) {
  const file = path.join(dataDir, FILE);
  let chains = null;   // null = not read: no chain, no write (law 2)
  let held = null;     // why the read did not answer (it stays held: no chain for this hub's life)
  let pending = [];    // the starts noted before the read answered
  const SW = () => writer || require('../store-writer.js').storeWriter();
  const prune = () => { if (chains.size > CONV_MAX) chains = new Map([...chains.entries()].sort((a, b) => Number(b[1].lastAt) - Number(a[1].lastAt)).slice(0, CONV_MAX)); };
  function save() {   // the writer's paced (handed) class — off the loop; the start that asked waits on nothing (r6148 (3))
    SW().dirty(file, { name: 'file-checkpoint-chains.write', mode: 0o600, produce: () => { prune(); return JSON.stringify({ v: 1, chains: Object.fromEntries(chains) }); } });
  }
  const apply = ({ key, on, at, keeps }) => { const next = nextChain(chains.get(key), { on, at, keeps }); chains.set(key, next); return next; };
  const reader = readFile || ((f) => fs.promises.readFile(f, 'utf8'));
  const read = Promise.resolve().then(() => reader(file)).then((text) => ({ text }), (error) => ({ error })).then((r) => {
    const a = SR.storeAnswer(r, { valid: SHAPE });
    if (a.state === 'data' || a.state === 'missing') {
      chains = new Map();
      if (a.state === 'data') for (const [k, v] of Object.entries(a.value.chains)) if (KEY.test(k) && isRec(v)) chains.set(k, { firstAt: v.firstAt === null ? null : Number(v.firstAt), lastAt: Number(v.lastAt), lastOn: v.lastOn, keeps: v.keeps === true });
      const p = pending; pending = [];
      for (const n of p) apply(n);
      if (p.length) save();
      return true;
    }
    held = a.why || a.state; pending = [];
    log(`[file-checkpoint-chains] ${file} did not read (${held}) — no chain is used and nothing is written over it`);
    return false;
  });
  /** a start of conversation `key` → the chain after it {firstAt, cut} | null (no chain: not read, held, or no key). `cut`: a
   *  previous stretch ended at this start (said where it ends — r6144 (d)) */
  function noteStart({ key, on, at, keeps }) {
    if (!KEY.test(String(key || '')) || !(Number(at) > 0)) return null;
    if (chains === null) { if (held === null) pending.push({ key, on: on === true, at: Number(at), keeps: keeps === true }); return null; }
    const prev = chains.get(key);
    if (prev && Number(prev.lastAt) === Number(at)) return prev.lastOn ? { firstAt: prev.firstAt, cut: false } : null;   // this same run noted again (a hub restart re-adopting its id): nothing new
    const next = apply({ key, on: on === true, at: Number(at), keeps: keeps === true });
    save();
    return next.lastOn ? { firstAt: next.firstAt, cut: !!prev && next.firstAt === Number(at) } : null;
  }
  const has = (key) => !!(chains && chains.has(key));
  return { noteStart, has, read, state: () => ({ read: chains !== null, held, size: chains ? chains.size : 0, pending: pending.length }) };
}

let installed = null;
function install(opts) { installed = opts ? create(opts) : null; return installed; }
const noteStart = (o) => (installed ? installed.noteStart(o) : null);
const has = (key) => !!(installed && installed.has(key));
const isInstalled = () => !!installed;

module.exports = { create, install, isInstalled, noteStart, has, nextChain, FILE, STORE_NAME, CONV_MAX };
