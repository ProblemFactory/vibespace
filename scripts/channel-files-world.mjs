// channel-files-world.mjs — THE ONE WORLD of the suites that judge what reads a conversation's two files (B-54e3): test-channel-loop-files,
// test-channel-count-reads, test-channel-send-reads, test-channel-thread-onward, test-channel-stretch and its -refusals. The REAL engine and the REAL store over a real folder; every synchronous call of `fs` that names one of the two
// files is COUNTED where the file is touched, and an awaited open of one is held back or made to fail by name (`gate`). Moved word for word
// out of test-channel-loop-files; a scene may say what its service declares otherwise (`caps`) and what its adapter does otherwise (`verbs`).
// Each suite is its own process: its own folder, its own copies. In process: made-up messages, a scripted service, no vendor.
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const ENG_REL = 'src/server/channels-engine.js', PL_REL = 'src/server/channel-places.js', ST_REL = 'src/channel-store.js';
const ENG = require(path.join(REPO, ENG_REL)), ENG_SRC = engineSource(REPO);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const PL_SRC = read(PL_REL), ST_SRC = read(ST_REL);
const CH = require(path.join(REPO, 'src/channels/index.js'));
const F = require(path.join(REPO, 'src/channel-filter.js'));
const { makeRecord } = require(path.join(REPO, 'src/channel-record.js'));
const ROOT = scratchDir('channel-files-world');
const M = mutantCopies('channel-files-world', REPO);
setInterval(() => {}, 1000);   // the engine's own timers keep no process alive, and a scene may wait on nothing else; the suite's report() ends it
const J = (x) => JSON.stringify(x);
const quiet = { log() {}, warn() {}, error() {} };
const MIN = 60e3, T0 = Date.UTC(2026, 11, 1, 9), NOW = T0 + 6000 * MIN;
const A = 'files', ROOM = 'room', SLOW = 'slow', SLOW2 = 'slow-too', WELL = 'well';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** true once it holds (looked at so many times at most), else false */
const until = async (fn, tries = 1200) => { for (let i = 0; i < tries; i++) { if (fn()) return true; await sleep(5); } return false; };

// ── what touches the two files ──
const FILES = new Map();   // path → { w, conv, file: 'log' | 'side' } (w = whose world it is)
const FDS = new Map();     // an open descriptor of one of them → { at, append }
const seam = { opens: new Map(), out: new Map(), gates: new Map() };
const tell = (op, at, append) => { if (at.w.on) at.w.calls.push({ op, on: `${at.conv} ${at.file}`, append }); };
for (const op of ['openSync', 'readFileSync', 'statSync', 'lstatSync', 'existsSync', 'accessSync']) {
  const real = fs[op];
  fs[op] = function (p, ...a) {
    const at = typeof p === 'string' ? FILES.get(p) : null;
    if (!at) return real.call(fs, p, ...a);
    const append = op === 'openSync' && String(a[0]).startsWith('a');
    tell(op, at, append);
    const r = real.call(fs, p, ...a);
    if (op === 'openSync') FDS.set(r, { at, append });
    return r;
  };
}
for (const op of ['readSync', 'fstatSync', 'closeSync']) {
  const real = fs[op];
  fs[op] = function (fd, ...a) {
    const d = FDS.get(fd);
    if (d && op === 'closeSync') FDS.delete(fd); else if (d) tell(op, d.at, d.append);
    return real.call(fs, fd, ...a);
  };
}
/** THE AWAITED SIDE. An append goes through, told as an append (a write of these files is awaited too: B-574d) — or, where `landing` holds it, its
 *  bytes are in the file and its writer has no answer yet (or, with a `code`, is told that it failed). Of the reads, `gates` = path → { skip, only, at, p, code }. The first `skip` opens go through; then each (`only`: that one alone) waits for
 *  `p` before the file is opened (`at: 'open'`) or once it was read (`at: 'close'`), and fails with `code` where there is one. */
const realOpen = fs.promises.open;
fs.promises.open = async function (p, ...a) {
  const at = FILES.get(String(p)), append = String(a[0]).startsWith('a');
  if (at && append) tell('open', at, true);
  const l = at && append ? landing.get(String(p)) : null;
  if (l) { const fh = await realOpen.call(fs.promises, p, ...a), close = fh.close.bind(fh); fh.close = async () => { l.holds = true; await l.p; await close(); if (l.code) throw Object.assign(new Error(`${l.code}: made up`), { code: l.code }); }; return fh; }
  if (!at || append) return realOpen.call(fs.promises, p, ...a);
  const n = (seam.opens.get(String(p)) || 0) + 1; seam.opens.set(String(p), n);
  const out = (by) => seam.out.set(String(p), (seam.out.get(String(p)) || 0) + by); out(1);   // the reads of it that are out now
  const g0 = seam.gates.get(String(p)), g = !g0 || n <= g0.skip || (g0.only && n > g0.skip + 1) ? null : g0;
  try {
    if (g && g.at === 'open') { await g.p; if (g.code) throw Object.assign(new Error('made up'), { code: g.code }); }
    const fh = await realOpen.call(fs.promises, p, ...a), close = fh.close.bind(fh);
    fh.close = async () => { if (g && g.at !== 'open') { g.holds = true; await g.p; } try { return await close(); } finally { out(-1); } };
    return fh;
  } catch (e) { out(-1); throw e; }
};
/** THE COUNT OF THE LOG THAT `act` ASKS FOR IS OVER, written into its row too: `act()`, then a read of the file begun since, and none out but those that were */
async function readOver(w, file, act) {
  const n = () => seam.opens.get(file) || 0, out = () => seam.out.get(file) || 0, from = n(), held = out(); await act();
  const over = await until(() => n() > from && out() <= held);
  for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r));
  await w.eng.store.index.update(() => {});
  return over;
}
/** hold (or fail) the appends of a file from now on: in the file, not answered → { go, holds } */
const landing = new Map();
function land(file, { code = null } = {}) { let go = () => { }; const l = { holds: false, code, p: code ? Promise.resolve() : new Promise((r) => { go = r; }) }; landing.set(file, l); return { go: () => { landing.delete(file); go(); }, holds: () => l.holds }; }
/** hold (or fail) the opens of a file from now on, `skip` of them let through → { go } */
function gate(file, { skip = 0, only = false, at = 'open', code = null, held = true } = {}) {
  let go = () => {};
  const p = held ? new Promise((r) => { go = r; }) : Promise.resolve();
  seam.opens.set(file, 0);
  const g = { skip, only, at, code, p, holds: false };
  seam.gates.set(file, g);
  return { go: () => { seam.gates.delete(file); go(); }, holds: () => g.holds };   // `holds`: a file was read and waits at its close
}
/** what was done to the two files since `w.on`: `reads` (calls in the loop's own turns, on a file not opened to append), `of` = which files, `appends` */
const tally = (w) => ({
  reads: w.calls.filter((c) => !c.append).length,
  of: [...new Set(w.calls.filter((c) => !c.append).map((c) => c.on))].sort().join(', '),
  appends: w.calls.filter((c) => c.append && c.op.startsWith('open')).map((c) => c.on).join(', '),
});
async function counted(w, fn) { w.on = true; w.calls = []; try { return { r: await fn(), ...tally(w) }; } finally { w.on = false; } }

// ── the messages ──
const NAMES = { ada: 'Ada', brook: 'Brook', cass: 'Cass', own: 'Me' };
const msg = (conv, id, m, who, text, more = {}) => makeRecord({ adapterId: A, convId: conv, vendorId: `${conv}-${id}`, at: T0 + m * MIN, author: { id: `u-${who}`, name: NAMES[who], isSelf: who === 'own', isBot: false }, text, ...more });
/** twelve messages: a topic of the log's own (m1, m2), a message that heads a thread by its side line alone (m9), the rest plain */
const talk = (c) => Array.from({ length: 12 }, (_, i) => msg(c, `m${i}`, i, ['ada', 'brook', 'cass'][i % 3], `line ${i}`, i === 1 ? { threadKey: `${c}-top` } : i === 2 ? { threadKey: `${c}-top`, root: `${c}-m1`, replyTo: `${c}-m1` } : {}));
const byLine = (c, id = 'm9') => [{ vendorId: `${c}-${id}`, threadKey: `${c}-by-line` }];

// ── the engine over a folder ──
const AGP = { kind: 'agent', id: 'agent-1', name: 'Worker' }, AG = { ...AGP, groups: [], msgLevelFor: () => 'none' };
const CAPS = {
  receive: 'push', pushTransport: 'ws-long-conn', pushAckBudgetMs: 3000, history: 'page', pollInterval: { hot: 30, cold: 300, floor: 10 }, listConversations: true, sendAs: ['user'],
  identityMarking: 'none', identityMarkingWhere: null, identityMarkingText: null, tosRisk: 'none', idempotency: 'key', threading: 'thread-id', editSent: false, readReceipts: false,
  attachments: 'none', olderHistory: 'none', budget: { unit: 'request', default: 600, settingKey: null, metered: true },
  threads: { read: 'vendor', replyInto: true, listing: 'separate', placements: ['chat', 'quote', 'thread'], rootReply: 'quote' },
  reactions: { read: 'events', add: false, remove: 'none', vocabulary: 'names', custom: 'none', perMessageMax: null },
};
/** `caps` = what this scene's service declares otherwise, `verbs` = (w, what the engine hands an adapter) → what its adapter does otherwise, `deps` = what the engine is handed besides */
function engineOver(E, dir, w, { limits = null, settings = {}, caps = {}, verbs = () => ({}), deps = {} } = {}) {
  const registry = CH.createChannelRegistry();
  registry.register({
    kind: A, caps: { ...CAPS, ...caps },
    create: (_rec, deps) => ({
      auth: { state: async () => ({ state: 'connected', expiresAt: null, scopes: ['x'], why: null }) },
      listConversations: async () => ({ conversations: [], cursor: null, complete: false }),
      convCaps: async () => ({ read: 'yes', sendAs: ['user'], why: null, at: NOW, threads: { replyInto: true, mode: 'thread', why: null } }),
      history: async () => ({ records: [], anchor: null, reachedAnchor: true, complete: true }),
      threadHistory: async () => ({ records: [], anchor: null, reachedAnchor: true, complete: true }),
      send: async (convId, o) => { w.sent.push({ convId, ...o }); return { ok: true, vendorMessageId: `sent-${w.sent.length}`, at: NOW, sentAs: 'user', observed: {} }; },
      reconcile: async () => ({ unknown: true }),
      selfId: () => 'u-own',
      live: { start({ onEvent, onState }) { w.onEvent = onEvent; onState({ state: 'live', at: NOW, heard: true }); return { stop() {} }; } },
      ...verbs(w, deps),
    }),
  });
  const deliver = { deliverToConversation: async (cid, text) => { if (w.deaf) return { ok: false, reason: 'made up', refused: 'error' }; w.woke.push({ cid, text }); if (w.ladder) await w.ladder; return { ok: true, lane: 'message' }; }, stashFor: (cid, e) => { if (w.deaf) throw new Error('made up'); w.woke.push({ cid, text: e.text, stash: true }); return { stored: true, why: null }; }, stashSlot: (cid, slot, e) => { const i = w.woke.findIndex((x) => x.slot === slot), x = { cid, text: e.text, about: e.about, slot, stash: true }; w.woke.splice(i < 0 ? w.woke.length : i, i < 0 ? 0 : 1, x); return { filed: true, removed: false, stored: true }; }, stashPeek: () => w.woke.filter((x) => x.slot) };   // one entry a slot, renewed where it stands
  return E.create({ dataDir: dir, env: {}, registry, broadcast: (m) => w.told.push(m), deliver, log: { ...quiet, warn: (...a) => { if (w.warned) w.warned.push(a.join(' ')); } }, serverSetting: (k) => settings[k], liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: [] }], now: () => w.now || NOW, placesLimits: limits, ...deps });
}
const rowKey = (c) => `${A}/${c}`;
const UNREAD = 3;   // what a row says before the scene: read up to its third newest message
/** a folder whose conversations are on the disk already, made once: [[conversation, its records, its place lines]]. `looked`: its logs were not written by a program from before B-7169, and the start asks nothing of them */
const folders = new Map();
async function folder(name, convs) {
  if (!folders.has(name)) {
    folders.set(name, (async () => {
      const dir = path.join(ROOT, `made-${name}`); fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'channels', 'adapters.json'), J({ v: 1, adapters: [{ id: A, kind: A, label: A, enabled: true, linkedAt: 1, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: { enabled: true, claimedExclusive: 'exclusive' }, scan: null }] }));
      const eng = engineOver(ENG, dir, { sent: [], told: [], woke: [] });
      for (const [c, recs, lines] of convs) { await eng.store.appendRecords(A, c, recs); await eng.store.widenPlaces(A, c, lines, { src: 'walk' }); }
      await eng.store.index.update(() => {
        for (const [c, recs] of convs) Object.assign(eng.store.index.entry(A, c), { title: c, kind: 'group', lastAt: recs.at(-1).at, looked: 1, unread: UNREAD, readAt: recs.at(-1 - UNREAD).at, trimmedAt: NOW, convCaps: { read: 'yes', sendAs: ['user'], why: null, at: NOW, threads: { replyInto: true, mode: 'thread', why: null } } });
      }, { durable: true });
      await eng.store.adapters.update(() => {}); eng.stop();
      return dir;
    })());
  }
  return folders.get(name);
}
/** one engine over its own copy of that folder: nothing a READER keeps stands in its memory. What a WRITER judges by (the ids of the log, the
 *  keys of the side log: made off the loop at a conversation's first write, an open of the file each) is made before the scene, so that what
 *  opens a file in it is a reader; `cold` = not even that, as after a start. A write told as failed lets the ids go: the next one reads them again */
async function world(E, tag, made, opts = {}) {
  const from = await folder(...made), dir = path.join(ROOT, tag);
  fs.cpSync(from, dir, { recursive: true });
  const w = { sent: [], told: [], woke: [], warned: [], onEvent: null, on: false, calls: [] };
  w.eng = engineOver(E, dir, w, opts);
  if (!opts.cold) for (const [c, recs] of made[1]) { await w.eng.store.appendRecords(A, c, [recs.at(-1)]); await w.eng.store.appendSide(A, c, []); }
  w.file = {};
  for (const [c] of made[1]) {
    const side = w.eng.store.sidePath(A, c), log = path.join(path.dirname(path.dirname(side)), path.basename(side));
    if (!fs.existsSync(side) || !fs.existsSync(log)) throw new Error(`SETUP: a file of ${c} is not there`);
    FILES.set(side, { w, conv: c, file: 'side' }); FILES.set(log, { w, conv: c, file: 'log' });
    w.file[c] = { side, log };
  }
  await w.eng.setPush(A, { claimedExclusive: 'exclusive', enabled: true });
  if (typeof w.onEvent !== 'function') throw new Error('SETUP: the push lane is not armed');
  /** the program is started again over the same folder: what stands is what was written */
  w.restart = async () => {
    w.eng.stop(); w.onEvent = null; w.eng = engineOver(E, dir, w, opts);
    if (!opts.cold) for (const [c, recs] of made[1]) { await w.eng.store.appendRecords(A, c, [recs.at(-1)]); await w.eng.store.appendSide(A, c, []); }
    await w.eng.setPush(A, { claimedExclusive: 'exclusive', enabled: true });
    if (typeof w.onEvent !== 'function') throw new Error('SETUP: the push lane is not armed again');
  };
  w.row = (c) => w.eng.store.index.live()[rowKey(c)];
  w.push = (c, r) => w.onEvent({ kind: 'record', eventId: r.vendorId, convId: c, record: r });
  w.send = (c, more = {}) => w.eng.propose({ kind: 'user' }, A, c, { text: 'made-up words', direct: true, ...more });
  w.opens = (c) => (seam.opens.get(w.file[c].log) || 0) + (seam.opens.get(w.file[c].side) || 0);
  w.lines = (c) => fs.readFileSync(w.file[c].log, 'utf8').split('\n').filter(Boolean).length;
  w.words = (c) => w.told.map((m) => m && m.places && m.places[rowKey(c)]).filter(Boolean);
  w.end = async () => { for (const f of Object.values(w.file)) for (const p of Object.values(f)) { seam.gates.delete(p); landing.delete(p); } await sleep(0); w.eng.stop(); };
  return w;
}
const placeOf = (r, id) => { const list = Array.isArray(r) ? r : (r && r.records) || [], m = list.find((x) => x && (x.vendorId === id || x.id === id)); return m ? m.place || null : undefined; };
/** a promise that may not end, looked at without waiting for it */
const look = (p) => { const s = { ended: false, value: null, code: null }; p.then((v) => { s.ended = true; s.value = v; }, (e) => { s.ended = true; s.code = e && e.code; }); return s; };

// ── copies ──
const overStore = (src, tag, eng = ENG_SRC) => M.load(ENG_REL, anchored(eng, "require('../channel-store.js')", `require(${J(M.write(ST_REL, src, tag, { esm: false }))})`, 'the engine over that store', { count: 2 }), `${tag}-engine`);
const overPlaces = (src, tag) => M.load(ENG_REL, anchored(ENG_SRC, "require('./channel-places.js')", `require(${J(M.write(PL_REL, src, tag, { esm: false }))})`, 'the engine over that copy'), `${tag}-engine`);
const engineWith = (tag, from, to) => M.load(ENG_REL, anchored(ENG_SRC, from, to, tag), tag);

export {
  REPO, require, ENG, ENG_SRC, PL_SRC, ST_SRC, ENG_REL, PL_REL, ST_REL, read, CH, F, makeRecord, ROOT, M, J, MIN, T0, NOW, A, ROOM, SLOW,
  SLOW2, WELL, sleep, until, seam, gate, land, readOver, tally, counted, msg, talk, byLine, AGP, AG, CAPS, rowKey, UNREAD, world, placeOf, look, overStore, overPlaces, engineWith,
};
