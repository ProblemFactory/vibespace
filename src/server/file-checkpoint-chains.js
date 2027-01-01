'use strict';
// FILE-CHECKPOINT CHAINS (row B-437e U1b — 主开发 r6144 / r6148 / r6228; lane lg-rewind). ONE small hub store keyed by the conversation,
// data/file-checkpoint-chains.json: for a Claude chat conversation whose files switch is on, the FIRST start of its current chain —
// the start since which EVERY start of it ran with file copies on, on ONE build, measured RESUME-KEEPS (src/ckpt-switch.js
// resumeVerdict). A resume, «Restart now to apply» and a pool or model restart each start a NEW hub session with its own meta, so the
// chain cannot ride the meta: it is kept here, by conversation (`claude:<its id>`).
// THE LAWS (r6148, r6228):
//   (1) IT FAILS TOWARD TODAY. A store that did not read, a torn one, a pruned conversation, a record of another shape: each reads as
//       NO chain, and the files door judges by this run's start alone, as U1 does. Never a wider span than a read record proves.
//   (2) NOTHING REMOVES OR REWRITES THE FILE AT A START OR ON A TIMER BECAUSE IT IS SILENT OR UNREAD: until ONE read answers data or
//       missing, nothing is written (a start before it is kept pending — at most PENDING_MAX; one more holds the store: no chain for
//       this hub's life — and applied on top of that read; a read that fails drops them — no chain). Pruning happens only inside one
//       of its own writes (the writer's produce).
//   (3) ITS WRITE IS THE STORE WRITER's PACED (handed) CLASS: the bytes go off the loop with the writer's own pacing; a start never
//       waits on it. Who asks is always a start (a person's press, a resume, a pool's restart) — none of them waits for this record:
//       a lost last write costs only a chain that starts again at the next start (today's span), never a wider one.
//   (4) A CHAIN CONTINUES ONLY ACROSS RUNS OF ONE BUILD WITH COPIES ON (r6228 (a) (b)): a start this hub makes without copies — the
//       switch off, a terminal-mode run, a run on a paired machine — ends it; a start on another build begins it again at itself
//       (each build was measured only against itself); a record without its build (another shape) is no chain. ONE BUILD MEANS THE
//       BYTES (r6294 (2)): the build is keyed as the hub's own row is — the version and the binary's sha256 (`<version>@<sha256>`).
//   (5) AN IMPLICIT FORK AT A RESUME IS NOT THE PARENT's RUN (r6294 (1)): when the CLI resumed the conversation under another id, the
//       parent's note for that start is made «off» (forkTookRun) — a gap: the parent's chain ends there.
//   NOT SEEN HERE: a person's own `claude --resume` outside VibeSpace never reaches this store; the CLI's own dry run — the files door
//   asks it before anything is written — is what refuses a copy the CLI does not hold.
const fs = require('fs');
const path = require('path');
const SR = require('../store-read.js');

const FILE = 'file-checkpoint-chains.json';
const STORE_NAME = 'file-checkpoint-chains.write';
const CONV_MAX = 2000;   // the newest conversations kept — pruned only inside a write (law 2)
const PENDING_MAX = 2000;   // the starts kept before the boot read answers (law 2): one more holds the store
const KEY = /^claude:[\w-]{8,80}$/;
const buildOf = (b) => (typeof b === 'string' && b ? b.slice(0, 120) : null);   // `<version>@<sha256>` (r6294 (2))
const isRec = (r) => !!r && typeof r === 'object' && !Array.isArray(r) && Number.isFinite(Number(r.lastAt)) && Number(r.lastAt) > 0 && typeof r.lastOn === 'boolean'
  && (r.firstAt === null || (Number.isFinite(Number(r.firstAt)) && Number(r.firstAt) > 0 && Number(r.firstAt) <= Number(r.lastAt)))
  && (r.build === undefined || r.build === null || (typeof r.build === 'string' && r.build.length <= 120));
const SHAPE = (j) => !!j && typeof j === 'object' && !Array.isArray(j) && j.v === 1 && !!j.chains && typeof j.chains === 'object' && !Array.isArray(j.chains);

/** PURE — one start of a conversation → its next record. `on` = this start ran with file copies (on this hub's machine, in a chat);
 *  `keeps` = its build is measured RESUME-KEEPS; `build` = that build. The chain continues ONLY when this start is on and keeps AND the
 *  previous start was on and kept, ON THE SAME BUILD (r6228 (b)); anything else starts it again at this start (or ends it: a start
 *  without copies). */
function nextChain(prev, { on, at, keeps, build = null }) {
  const p = isRec(prev) ? prev : null, b = buildOf(build);
  if (on !== true) return { firstAt: null, lastAt: at, lastOn: false, keeps: false, build: null };
  if (keeps === true && b && p && p.lastOn === true && p.keeps === true && p.firstAt && p.build === b) return { firstAt: Number(p.firstAt), lastAt: at, lastOn: true, keeps: true, build: b };
  return { firstAt: at, lastAt: at, lastOn: true, keeps: keeps === true, build: b };
}

function create({ dataDir, writer = null, readFile = null, log = () => { } } = {}) {
  const file = path.join(dataDir, FILE);
  let chains = null;   // null = not read: no chain, no write (law 2)
  let held = null;     // why the read did not answer, or the pending bound passed (it stays held: no chain for this hub's life)
  let pending = [];    // the starts noted before the read answered (at most PENDING_MAX)
  const SW = () => writer || require('../store-writer.js').storeWriter();
  const prune = () => { if (chains.size > CONV_MAX) chains = new Map([...chains.entries()].sort((a, b) => Number(b[1].lastAt) - Number(a[1].lastAt)).slice(0, CONV_MAX)); };
  function save() {   // the writer's paced (handed) class — off the loop; the start that asked waits on nothing (r6148 (3))
    SW().dirty(file, { name: 'file-checkpoint-chains.write', mode: 0o600, produce: () => { prune(); return JSON.stringify({ v: 1, chains: Object.fromEntries(chains) }); } });
  }
  const apply = ({ key, on, at, keeps, build }) => { const next = nextChain(chains.get(key), { on, at, keeps, build }); chains.set(key, next); return next; };
  const reader = readFile || ((f) => fs.promises.readFile(f, 'utf8'));
  const read = Promise.resolve().then(() => reader(file)).then((text) => ({ text }), (error) => ({ error })).then((r) => {
    if (held !== null) { log(`[file-checkpoint-chains] ${file}: ${held} before the read answered — no chain is used and nothing is written`); pending = []; return false; }
    const a = SR.storeAnswer(r, { valid: SHAPE });
    if (a.state === 'data' || a.state === 'missing') {
      chains = new Map();
      if (a.state === 'data') for (const [k, v] of Object.entries(a.value.chains)) if (KEY.test(k) && isRec(v)) chains.set(k, { firstAt: v.firstAt === null ? null : Number(v.firstAt), lastAt: Number(v.lastAt), lastOn: v.lastOn, keeps: v.keeps === true, build: buildOf(v.build) });
      const p = pending; pending = [];
      let wrote = 0;
      for (const n of p) {
        const prev = chains.get(n.key);
        if (n.end) { if (prev && prev.lastOn === true && Number(prev.lastAt) === Number(n.at)) { chains.set(n.key, { firstAt: null, lastAt: Number(n.at), lastOn: false, keeps: false, build: null }); wrote++; } continue; }   // r6294 (1): an implicit fork's run, queued
        if (!n.on && !prev) continue;   // a start without copies of a conversation with no record: nothing to end
        if (prev && Number(prev.lastAt) === Number(n.at)) continue;   // this same run noted again (a boot re-adopt): nothing new
        apply(n); wrote++;
      }
      if (wrote) save();
      return true;
    }
    held = a.why || a.state; pending = [];
    log(`[file-checkpoint-chains] ${file} did not read (${held}) — no chain is used and nothing is written over it`);
    return false;
  });
  /** a start of conversation `key` → the chain after it {firstAt, cut} | null (no chain: not read, held, or no key). `cut`: a
   *  previous stretch ended at this start (said where it ends — r6144 (d)) */
  function noteStart({ key, on, at, keeps, build = null }) {
    if (!KEY.test(String(key || '')) || !(Number(at) > 0)) return null;
    if (chains === null) {
      if (held === null) {
        if (pending.length >= PENDING_MAX) { held = 'too-many-starts-before-the-read'; pending = []; log(`[file-checkpoint-chains] ${file}: more than ${PENDING_MAX} starts before its read answered — held: no chain for this hub's life`); }
        else pending.push({ key, on: on === true, at: Number(at), keeps: keeps === true, build: buildOf(build) });
      }
      return null;
    }
    const prev = chains.get(key);
    if (prev && Number(prev.lastAt) === Number(at)) return prev.lastOn ? { firstAt: prev.firstAt, cut: false } : null;   // this same run noted again (a hub restart re-adopting its id): nothing new
    const next = apply({ key, on: on === true, at: Number(at), keeps: keeps === true, build: buildOf(build) });
    save();
    return next.lastOn ? { firstAt: next.firstAt, cut: !!prev && next.firstAt === Number(at) } : null;
  }
  /** r6294 (1): the start at `at` of conversation `key` was NOT its run (an implicit fork at its resume took another id): that start is
   *  made «off» — a gap, the chain ends there. Before the read it is queued with the start it ends (the same bound) */
  function endRun({ key, at }) {
    if (!KEY.test(String(key || '')) || !(Number(at) > 0)) return false;
    if (chains === null) {
      if (held === null) {
        if (pending.length >= PENDING_MAX) { held = 'too-many-starts-before-the-read'; pending = []; log(`[file-checkpoint-chains] ${file}: more than ${PENDING_MAX} starts before its read answered — held: no chain for this hub's life`); }
        else pending.push({ key, on: false, at: Number(at), keeps: false, build: null, end: true });
      }
      return false;
    }
    const prev = chains.get(key);
    if (!prev || prev.lastOn !== true || Number(prev.lastAt) !== Number(at)) return false;
    chains.set(key, { firstAt: null, lastAt: Number(at), lastOn: false, keeps: false, build: null });
    save();
    return true;
  }
  /** row B-eccc: A START THAT MAY PROVE TO BE NONE OF THIS CONVERSATION'S (a resume flag typed beside a folder that may be mistyped) is noted as any other, and → what takes it back: the chain stands again as it was before. Only while that start is the last one noted, and only where the file had been
   *  read by then; else, as after a restart of the hub in between, the chain stays ended: the narrower side */
  function noteOpen(o) {
    const at = Number(o.at), read = chains !== null, before = read ? chains.get(o.key) || null : null, last = () => (chains && chains.get(o.key)) || null; noteStart(o);
    return () => {
      const i = pending.findIndex((n) => n.key === o.key && n.at === at && !n.end); if (i >= 0) { pending.splice(i, 1); return true; }
      if (!read || !last() || Number(last().lastAt) !== at) return false;
      if (before) chains.set(o.key, before); else chains.delete(o.key);
      save(); return true;
    };
  }
  const has = (key) => !!(chains && chains.has(key));
  /** row B-333c (主开发 r19514): THE CONVERSATIONS ARE DELETED (`ids`; a key here ends with one) → how many; null: not read (its caller keeps the debt) */
  function dropConversation(ids) {
    if (chains === null) return null;
    const mine = [...chains.keys()].filter((k) => ids.some((id) => k === id || k.endsWith(`:${id}`) || k.endsWith(`-${id}`)));
    for (const k of mine) chains.delete(k);
    if (mine.length) save();
    return mine.length;
  }
  return { noteStart, noteOpen, endRun, has, dropConversation, read, state: () => ({ read: chains !== null, held, size: chains ? chains.size : 0, pending: pending.length }) };
}

let installed = null;
function install(opts) { installed = opts ? create(opts) : null; return installed; }
const noteStart = (o) => (installed ? installed.noteStart(o) : null), noteOpen = (o) => (installed ? installed.noteOpen(o) : null);
/** r6294 (1): the stream parser adopted an IMPLICIT FORK at this resume (src/server/stdout/claude-stream-json.js) — called BEFORE the
 *  session takes the new id: the parent's note for this run's start (its facts' `at`) is made «off» */
function forkTookRun(session) {
  const f = session && session._fileCheckpointsFacts;
  if (!installed || !f || f.on !== true || !session.backendSessionId) return false;
  return installed.endRun({ key: `claude:${session.backendSessionId}`, at: f.at });
}
const has = (key) => !!(installed && installed.has(key));
const dropConversation = (ids) => (installed ? installed.dropConversation(ids) : 0);
const isInstalled = () => !!installed;
/** the boot read answered (data or missing): until then a resume's start — even one without copies — is queued (r6228 (a)) */
const isRead = () => !!(installed && installed.state().read);

module.exports = { create, install, isInstalled, dropConversation, isRead, noteStart, noteOpen, forkTookRun, has, nextChain, FILE, STORE_NAME, CONV_MAX, PENDING_MAX };
