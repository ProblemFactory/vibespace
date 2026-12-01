#!/usr/bin/env node
// test-attachments-auto — A CHANNEL MESSAGE's ATTACHMENTS FETCHED BY THEMSELVES (row B-5ab4 step 3 part B, UNIT 2 — lane bl-vault,
// 主开发 r6653 / r6655; the plan: lane nl-mounts' read.md items 2, 4, 7, 8, 9; the rulings r6592 F1, F2, A1–A9). FAST, in-process.
//   ① the size's STEPS (r6655): one choice row Off … No limit; the stored value a number of MB with ONE value for no limit
//   ② the VERDICT for one file: off / kept / gone / removed / over / wait / fetch — and its bound (an unstated size cut at it)
//   ③ THE FINDS never paid twice (A3): a remembered over-size, gone or removed is never fetched by itself again; a RAISE re-opens
//      only over-size
//   ④ THE QUEUE's OVERFLOW (r6655): nothing the door was handed is silently never fetched — the dropped owe the keep pass again
// Run: node scripts/test-attachments-auto.mjs
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113); anchored(): the reds' edits, by their anchor
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let passed = 0, failed = 0;
const ok = (c, name, detail) => { if (typeof name !== 'string') throw new TypeError('a leg\'s name is not a string — its arguments are swapped (test-ci-gate-tiers §7b)'); if (c) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name}${detail === undefined ? '' : ' — ' + JSON.stringify(detail).slice(0, 600)}`); } };
const A = require(path.join(REPO, 'src/attachment-auto.js'));
const SRC = require('node:fs').readFileSync(path.join(REPO, 'src/attachment-auto.js'), 'utf8');
const MUT = mutantCopies('attachments-auto', REPO);
const MB = 1024 * 1024;

console.log('① the size\'s steps (r6655)');
{
  ok(JSON.stringify(A.AUTO_STEPS) === JSON.stringify([0, 50, 100, 200, 500, 1024, 2048, 5120, 10240, -1]) && A.AUTO_DEFAULT === 200 && A.NO_LIMIT === -1,
    'ONE choice row: Off, 50 MB, 100 MB, 200 MB (the default), 500 MB, 1 GB, 2 GB, 5 GB, 10 GB, No limit — the stored value MB, -1 the one value for «no limit»', A.AUTO_STEPS);
  ok(A.boundOf(200) === 200 * MB && A.boundOf(-1) === Infinity && A.boundOf(0) === 0 && A.boundOf('garbage') === 200 * MB && A.boundOf(137) === 137 * MB,
    'the bound: MB × 2^20; «no limit» Infinity (only the disk\'s floor stops it); Off 0; a stored number no step names still works as itself; garbage reads the default');
  ok(A.autoMBOf(-5) === 200 && A.autoMBOf(-1) === -1 && A.autoMBOf('x') === 200 && A.boundOf(-5) === 200 * MB, 'r7197 (b): ONLY the one stored value means no limit — a stray -5 (or anything unreadable) reads the default, never WIDENS');
  ok(A.isRaise(200, 500) && A.isRaise(0, 50) && A.isRaise(10240, -1) && !A.isRaise(500, 200) && !A.isRaise(-1, 10240) && !A.isRaise(200, 200), 'a RAISE (it starts the keep pass, F2): a larger size, Off → any, any → no limit; a lowering or the same is none');
}

console.log('② the verdict for one file');
{
  const V = (o, s = 200) => A.verdictOf(o, s);
  ok(V({ stated: 10 * MB }).v === 'fetch' && V({ stated: 10 * MB }).bound === 200 * MB, 'a stated size under the size: fetched by itself, the stream bound at the size');
  const w = V({ stated: 300 * MB });
  ok(w.v === 'wait' && w.find && w.find.over.by === 'length' && w.find.over.bytes === 300 * MB && w.find.over.size === 200 * MB, 'a stated size OVER the size: not fetched — marked over by its length; fetched when a person opens it', w);
  ok(V({ stated: null }).v === 'fetch' && V({ stated: null }).bound === 200 * MB && V({}).v === 'fetch', 'an UNSTATED size (every Lark file, A7): fetched by itself, its stream cut at the size');
  ok(V({ stated: 50 * MB * 1000 }, -1).v === 'fetch' && V({ stated: 50 * MB * 1000 }, -1).bound === Infinity, '«no limit»: anything is fetched by itself — only the disk\'s floor stops it');
  ok(V({ stated: 1 }, 0).v === 'off', 'Off: nothing by itself');
  ok(V({ stated: 1, record: { kept: { bytes: 1 } } }).v === 'kept', 'kept: its bytes are on disk — nothing again');
  const R = MUT.load('src/attachment-auto.js', anchored(SRC, '    if (s > size) return', '    if (false) return', 'the stated size not judged'), 'stated');
  ok(R.verdictOf({ stated: 300 * MB }, 200).v === 'fetch', 'RED (the release\'s road: nothing judged by size): a 300 MB file would be fetched by itself under a 200 MB setting');
  // r7197 MUST 3: a road that is NOT streamed keeps the release's memory bound (100 MB) whatever the size — its own find, never re-opened by a raise
  const M = (o, s = 200) => A.verdictOf(o, s, { memoryMax: 100 * MB });
  const mw = M({ stated: 150 * MB });
  ok(mw.v === 'wait' && mw.find.over.by === 'memory' && mw.find.over.size === 100 * MB && M({ stated: null }).bound === 100 * MB && M({ stated: 50 * MB }, -1).bound === 100 * MB
    && M({ stated: 1, record: { over: { by: 'memory', bytes: 150 * MB, size: 100 * MB } } }, -1).v === 'over',
    'r7197 MUST 3: on a road NOT streamed (in memory) a stated 150 MB is never fetched by itself under a 200 MB size — found «memory», never re-opened by a raise; an unstated one is bounded at 100 MB even under no limit', mw);
  const RM = MUT.load('src/attachment-auto.js', anchored(SRC, "    if (mem !== null && s > mem) return { v: 'wait', find: memoryFind(s, mem) };", '', 'no memory bound by its length'), 'memory');
  ok(RM.verdictOf({ stated: 150 * MB }, 200, { memoryMax: 100 * MB }).v === 'fetch', 'RED: a verdict without the road\'s memory bound would fetch the 150 MB body into the hub\'s memory');
}

console.log('③ the finds, never paid twice (A3)');
{
  const V = (record, s = 200, stated = 10 * MB) => A.verdictOf({ stated, record }, s).v;
  ok(V({ gone: { status: 404 } }) === 'gone' && V({ removed: { by: 'limit' } }) === 'removed' && V({ over: { by: 'cut', bytes: 201 * MB, size: 200 * MB } }, 200, null) === 'over',
    'a remembered find — no longer served, removed by the person\'s own limit, found over the size — is never fetched by itself again');
  ok(V({ over: { by: 'cut', bytes: 201 * MB, size: 200 * MB } }, 500, null) === 'fetch' && V({ gone: { status: 404 } }, 500) === 'gone' && V({ removed: { by: 'limit' } }, -1) === 'removed',
    'a RAISE of the size re-opens ONLY the over-size find (gone and removed stay remembered)');
  const c = A.cutFind(200 * MB, 200 * MB + 1, 7), g = A.goneFind(410, 8);
  ok(c.over.by === 'cut' && c.over.size === 200 * MB && c.over.at === 7 && g.gone.status === 410 && A.isGoneAnswer({ status: 404 }) && A.isGoneAnswer({ status: 410 }) && A.isGoneAnswer({ code: 'gone' }) && !A.isGoneAnswer({ status: 500 }),
    'the finds unit 2 writes on unit 1\'s record (files.mark): over by the cut, gone by the vendor\'s 404 / 410 / own code — a 500 is no find');
  const R = MUT.load('src/attachment-auto.js', anchored(SRC, "  if (r.gone) return { v: 'gone' };\n", '', 'the gone find unread'), 'gone');
  ok(R.verdictOf({ stated: 1, record: { gone: { status: 404 } } }, 200).v === 'fetch', 'RED: a find not read back — the vendor would be asked again for a file it no longer serves');
}

console.log('④ the queue\'s overflow (r6655)');
{
  const e = (i, at) => ({ account: 'a', conv: 'c', msg: 'm' + i, att: 'f', msgAt: at });
  const r1 = A.enqueue([], [e(1, 100), e(2, 200), e(1, 100)], 5);
  ok(r1.queue.length === 2 && r1.added === 2 && r1.dropped === 0 && r1.owedFrom === undefined, 'the same file is queued once; nothing dropped owes nothing');
  const r2 = A.enqueue(r1.queue, [e(3, 300), e(4, 400), e(5, 500), e(6, 600)], 4);
  ok(r2.queue.length === 4 && r2.dropped === 2 && r2.owedFrom === 200 && r2.queue[0].msg === 'm3', 'past the bound the OLDEST are dropped — and the keep pass is owed again from the newest dropped message\'s time (the pass walks newest first: it meets them again)', r2);
  let st = A.owe({}, 200); st = A.owe(st, 150); ok(st.owed && st.from === 200 && !st.done, 'two owed starts keep the NEWER one, so no stretch is skipped');
  ok(A.owe({ owed: true, from: 100 }, null).from === null && A.finish(st).owed === false && A.step(st, 120).from === 120, 'owed from the newest (null) wins; a pass steps older; a finished pass owes nothing');
  ok(A.enqueue([], [e(1, 100), e(2, 200), e(3, 300)], 1).owedTo === 100, 'the overflow names the span it owes: from the newest dropped down to the OLDEST dropped (owedTo)');
  // r7197 MUST 2: OWED MEANS RUN — the span helpers (the engine runs them: ⑥)
  const sp = A.oweSpan({ owed: false, done: true, mb: 200 }, 500, 300);
  ok(sp.owed && sp.from === 500 && sp.stopAt === 300 && sp.mb === 200 && A.oweSpan(sp, 700, 100).stopAt === 100 && A.oweSpan(sp, 700, 100).from === 700 && A.oweSpan({ owed: true, from: 900 }, 500, 300).stopAt === undefined,
    'a SPAN owed: from its newest down to its oldest (stopAt); two merge to the newer start and the older stop; an unbounded owed pass stays unbounded', sp);
  ok(A.pastStop(sp, 299) && !A.pastStop(sp, 300) && !A.pastStop({ owed: true }, 1) && A.finish(sp).stopAt === undefined, 'a page past the stop ends the span; a finished pass keeps no stop');
  const sh = A.shadowAt(A.shadowAt({}, 400, 200), 600, 300);
  ok(sh.queued.from === 600 && sh.queued.to === 200 && !('queued' in A.drained(sh)) && A.fresh(sh).queued !== undefined && A.fresh(sh, { boot: true }).owed === true && A.fresh(sh, { boot: true }).from === 600 && A.fresh(sh, { boot: true }).stopAt === 200,
    'THE QUEUE\'s SHADOW: what the queue holds only in memory (newest 600 … oldest 200); the drain clears it; ONLY the hub\'s start folds it into the pass (a restart lost the queue)', sh);
  const rt = A.retryAt(A.retryAt({ owed: false, done: true }, 300), 500);
  ok(rt.retry.from === 500 && rt.retry.to === 300 && rt.owed === false && A.fresh(rt).owed === true && A.fresh(rt).from === 500 && A.fresh(rt).stopAt === 300 && !('retry' in A.fresh(rt)),
    'A RETRY (a file that left the queue for a reason that is no find) is NOT owed at once — a fresh start folds it into the pass: asked ONCE a round', rt);
  const RF = MUT.load('src/attachment-auto.js', anchored(SRC, "  for (const f of boot ? ['retry', 'queued'] : ['retry']) {", "  for (const f of []) {", 'nothing folds'), 'fold');
  ok(RF.fresh(rt).owed === false, 'RED: a fresh start that folds nothing — what failed is never asked again, and a restart loses the queue');
  ok(A.needOf(190 * MB, 200) === 190 * MB && A.needOf(null, 200) === 200 * MB && A.needOf(null, -1) === 0 && A.needOf(null, -1, { memoryMax: 100 * MB }) === 100 * MB && A.needOf(null, 200, { memoryMax: 100 * MB }) === 100 * MB,
    'r7197 MUST 1: what a file NEEDS above the floor before a fetch by itself — its stated size; unstated, the bound it may land (the size, or the memory bound); under no limit with nothing stated, nothing beyond the floor');
  ok(A.wakeAfter(0) === 5 * 60e3 && A.wakeAfter(1) === 10 * 60e3 && A.wakeAfter(2) === 20 * 60e3 && A.wakeAfter(30) === 6 * 3600e3 && A.WAKE_MAX_MS === 6 * 3600e3,
    'r7197 (d): the pause\'s wake grows slower while nothing changes — 5, 10, 20 min … at most 6 h');
}

console.log('⑤ the settings row (r6655): the steps as one choice row, the stored value MB');
{
  const { SETTINGS_SCHEMA } = await import(pathToFileURL(path.join(REPO, 'src/lib/settings-schema.js')).href);
  const row = SETTINGS_SCHEMA['channels.attachmentAutoMB'] || {};
  const vals = (row.options || []).map((o) => o.value);
  ok(row.type === 'enum' && row.numeric === true && row.default === A.AUTO_DEFAULT && JSON.stringify(vals) === JSON.stringify(A.AUTO_STEPS) && /No limit/.test(String((row.options || []).slice(-1)[0] && row.options.slice(-1)[0].label)),
    'ONE choice row, its steps the module\'s own (Off … No limit by its name), numeric (stored as a number of MB), default 200', vals);
  const H = require(path.join(REPO, 'src/settings-held-strict.js'));
  const strict = H.STRICT_WHILE_HELD && H.STRICT_WHILE_HELD['channels.attachmentAutoMB'];
  ok(!!strict && strict.kind === 'vendor' && strict.strict === 0, 'while the settings are held (B-225b): its strict side is Off — nothing is fetched by itself (a vendor call)', strict);
  const E = require('node:fs').readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  ok(/'channels\.attachmentAutoMB': \{ dflt: 200, min: -1, max: 1048576 \}/.test(E), 'the engine\'s bound: default 200, -1 (no limit) its lowest value, 1 TB its highest');
  const UI = require('node:fs').readFileSync(path.join(REPO, 'src/lib/settings-ui.js'), 'utf8');
  ok(/this\.settings\.set\(path, schema\.numeric \? Number\(select\.value\) : select\.value\)/.test(UI), 'the settings window stores a numeric choice as a NUMBER (a later step added changes no stored value)');
}

console.log('⑥ THE ENGINE: the door queues and answers at once; the worker fetches through the one road behind its gates');
{
  const fs = require('node:fs');
  const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
  const CH = require(path.join(REPO, 'src/channels/index.js'));
  const fake = require(path.join(REPO, 'src/channels/fake.js'));
  const REC = require(path.join(REPO, 'src/channel-record.js'));
  const ROOT = scratch('att-auto');
  const quiet = { log() {}, warn() {}, error() {} };
  const settle = async (pred, ms = 4000) => { for (let i = 0; i < ms / 5; i++) { if (pred()) return true; await new Promise((r) => setTimeout(r, 5)); } return pred(); };
  // a scripted vendor: one conversation, its messages each with ONE file; each file's bytes and stated size scripted. A file may HOLD its
  // body until the test releases it (`gate`: a promise), BREAK it part way (`breakAt`), or answer 429 (`say`); `said` = the length the
  // vendor states for a streamed body
  const worldOf = (files) => {
    const W = { recs: [], calls: [], script: {}, pages: 0 };
    files.forEach((f, i) => W.recs.push({ vendorId: `m${i}`, at: Date.UTC(2026, 10, 30, 12, 0, i), author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text: f.name, attachments: [{ id: `f${i}`, name: f.name, mime: f.mime || 'application/pdf', bytes: f.stated }] }));
    files.forEach((f, i) => { W.script[`f${i}`] = f; });
    return W;
  };
  // r7197 MUST 3: a STREAMED road (the `attachmentsStreamed` capability: Lark, Slack) answers asked bodies as a stream of chunks; the
  // stand-in's otherwise answers in memory (Gmail's road)
  const streamOf = (f) => (async function* body() {
    if (f.gate && !f.gated) { f.gated = true; await f.gate; }   // held on its FIRST fetch only
    const n = f.real || 16, chunk = Math.min(n, 256 * 1024);
    for (let at = 0, i = 0; at < n; at += chunk, i++) {
      if (f.breakAt !== undefined && i === f.breakAt) throw new CH.ChannelError('transport', 'the connection dropped (a stand-in)');
      yield Buffer.alloc(Math.min(chunk, n - at), 7);
    }
  })();
  const moduleOf = (W, { streamed = false } = {}) => ({
    kind: 'pics',
    caps: { ...fake.fakePoll.caps, receive: 'poll', attachments: 'fetch', ...(streamed ? { attachmentsStreamed: true } : {}), olderHistory: 'page', budget: { unit: 'request', default: 600, settingKey: null, metered: true } },
    create(record, deps) {
      const meter = deps.meter || (() => {});
      const rec = (m) => REC.makeRecord({ adapterId: record.id, convId: 'room', vendorId: m.vendorId, at: m.at, author: m.author, text: m.text, attachments: m.attachments, threadKey: 'room', raw: {} });
      return {
        auth: { async state() { return { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; } },
        async listConversations() { meter(1); return { conversations: [REC.makeConversation({ id: 'room', title: 'Room', kind: 'group', lastAt: W.recs[W.recs.length - 1].at })], cursor: null, complete: true }; },
        async convCaps() { meter(1); return { read: 'yes', sendAs: [], why: 'read-only-mailbox', at: Date.now() }; },
        async history() { meter(1); return { records: W.recs.map(rec), anchor: W.recs[W.recs.length - 1].vendorId, reachedAnchor: true, complete: true }; },
        async older() { meter(1); return { records: [], exhausted: true }; },
        async fetchAttachment(id, { attachmentId, streamed: asked = false } = {}) {
          meter(1); W.calls.push(attachmentId);
          const f = W.script[attachmentId] || {};
          if (f.say === '429') throw new CH.ChannelError('rate-limited', 'HTTP 429', { retryable: true, detail: { retryAfterSec: 9 } });
          if (streamed && asked) return { stream: streamOf(f), length: f.said !== undefined ? f.said : (f.stated ?? null), mime: f.mime || 'application/pdf', name: f.name };
          if (f.gate && !f.gated) { f.gated = true; await f.gate; }
          return { data: Buffer.alloc(f.real || 16, 7), mime: f.mime || 'application/pdf', name: f.name };
        },
      };
    },
  });
  const MB = 1024 * 1024;
  /** THE PAGER's stand-in (lane lg-rewind's seam): the stored records of the room, newest first, `before` INCLUSIVE (null = the newest);
   *  `olderThan` = one under the page's oldest; `stuck` answers the same place for ever (a page that neither moves nor says done) */
  const pagerOf = (W, eng, { stuck = false, limit0 = 2 } = {}) => async (id, { before = null, limit = 200 } = {}) => {
    W.pages++;
    await new Promise((r) => setImmediate(r));   // a page is I/O: it yields the loop (a stand-in that answered in the same tick starved every timer — the stuck red's loop ran out of memory)
    const all = eng().store.readTail(id, 'room', { limit: 5000 }).filter((r) => r && (before === null || Number(r.at) <= Number(before))).sort((x, y) => y.at - x.at);
    const page = all.slice(0, Math.min(limit, limit0));
    if (stuck) return { records: page.map((record) => ({ convId: 'room', record })), olderThan: before === null ? (page.length ? page[0].at : null) : before, done: false };
    return { records: page.map((record) => ({ convId: 'room', record })), olderThan: page.length ? page[page.length - 1].at - 1 : null, done: page.length >= all.length };
  };
  async function rig(name, files, { mb = 200, seams = {}, E0 = ENG, streamed = false, reuse = false, autoKeep = undefined, pass = true, start = false, pager = null, onWorld = null } = {}) {
    const W = worldOf(files), registry = CH.createChannelRegistry();
    if (typeof onWorld === 'function') onWorld(W);   // a leg's stand-ins that watch the vendor's calls
    registry.register(moduleOf(W, { streamed }));
    const dataDir = path.join(ROOT, name);
    fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
    const adaptersFile = path.join(dataDir, 'channels', 'adapters.json');
    if (!reuse) fs.writeFileSync(adaptersFile, JSON.stringify({ v: 1, adapters: [{ id: 'pics', kind: 'pics', label: 'pics', enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0 }] }));
    if (autoKeep !== undefined) { const j = JSON.parse(fs.readFileSync(adaptersFile, 'utf8')); j.adapters[0].autoKeep = autoKeep; fs.writeFileSync(adaptersFile, JSON.stringify(j)); }
    const bc = [];   // what the engine pushed to the clients
    let eng = null;
    const sm = pager ? { ...seams, olderPage: pagerOf(W, () => eng, pager) } : seams;
    eng = E0.create({ dataDir, registry, env: {}, now: () => Date.now(), broadcast: (m) => bc.push(m), serverSetting: (k) => (k === 'channels.attachmentAutoMB' ? mb : undefined), liveSessions: () => [], log: quiet, autoSeams: sm });
    if (pass) await eng.pass('pics', { force: true });
    if (start) eng.start();
    const keepOf = () => (JSON.parse(fs.readFileSync(adaptersFile, 'utf8')).adapters.find((x) => x.id === 'pics') || {}).autoKeep;
    return { W, eng, dataDir, bc, keepOf };
  }
  const OPEN = { floorHold: async () => null, share: () => null };   // stand-ins: the floor read above it, the background share has room
  const files = [{ name: 'small.pdf', stated: 10 * MB, real: 64 }, { name: 'big.mp4', stated: 300 * MB, real: 64 }, { name: 'lark.bin', stated: null, real: 64 }];
  {
    const R = await rig('held', files);   // the seams as this base ships them: every one HOLDS (r6691)
    await settle(() => { const v0 = R.eng.autoView('pics'); return !!(v0.paused && v0.queued === 3); });   // (e): a POSITIVE fact first — the worker read the floor
    const v = R.eng.autoView('pics');
    ok(R.W.calls.length === 0 && v.paused && v.paused.why === 'unread' && v.queued === 3, 'r6691: in this base the floor\'s reader is not here — its seam HOLDS: three files queued, NOTHING fetched by itself, the card says paused (unread)', { calls: R.W.calls, v });
  }
  {
    const R = await rig('open', files, { seams: OPEN, streamed: true });   // the streamed road (r7197: on the road in memory a 300 MB file is the memory bound's find)
    await settle(() => R.W.calls.length >= 2);
    await new Promise((r) => setTimeout(r, 60));
    const spec = (i) => ({ account: 'pics', kind: 'pics', conv: 'room', msg: `m${i}`, msgAt: Date.UTC(2026, 10, 30, 12, 0, i), att: `f${i}` });   // the layout's month: the message's own time
    const g0 = await R.eng.store.files.get(spec(0)), r1 = await R.eng.store.files.recordOf(spec(1));
    ok(JSON.stringify(R.W.calls.slice().sort()) === '["f0","f2"]' && g0 && g0.file && r1 && r1.over && r1.over.by === 'length' && r1.over.size === 200 * MB,
      'the live sync\'s stored message: the 10 MB file and the size-less one FETCHED BY THEMSELVES and kept; the 300 MB one NOT fetched — remembered over by its length', { calls: R.W.calls, over: r1 && r1.over });
    const before = R.W.calls.length;
    const handedAgain = R.eng.attachmentsAuto('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 10 }), { by: 'keep' });
    await settle(() => handedAgain.queued === 3 && R.eng.autoView('pics').queued === 0);   // (e): handed, and every one JUDGED (the queue drained)
    ok(R.W.calls.length === before, 'never paid twice (A3): handed again, the kept files and the remembered over-size one are NOT asked of the vendor again', { before, after: R.W.calls.length });
    // the card's KEPT line: unit 1's tally, asked where the engine changed kept files (here the two landings) — never by a view; the
    // view says the last answer (two files, 64 bytes each)
    const keptOk = await settle(() => { const k = R.eng.autoView('pics').kept; return !!k && k.files === 2; });
    const kv = R.eng.autoView('pics').kept;
    ok(keptOk && kv.files === 2 && kv.bytes === 128 && R.W.calls.length === before, 'the card\'s kept count and size: unit 1\'s files.tallyOf (walked off the loop, kept current by its landings) — the view answers at once and says the last known', kv);
  }
  {
    const R = await rig('cut', [{ name: 'lark.bin', stated: null, real: 3 * MB }], { mb: 0, seams: OPEN });
    await settle(() => R.eng.store.readTail('pics', 'room', { limit: 10 }).length === 1);   // (e): the message IS stored (the door was handed it) …
    await new Promise((r) => setTimeout(r, 40));
    ok(R.W.calls.length === 0, 'Off: nothing is fetched by itself (the RED of the door\'s first line: the release fetched nothing either — here the size says so)');
  }
  {
    // the bound cut on an unstated size (A7): a 1 MB setting is not a step a person picks — the stored number still works as itself
    const R = await rig('bound', [{ name: 'lark.bin', stated: null, real: 3 * MB }], { mb: 1, seams: OPEN });
    await settle(() => R.W.calls.length >= 1); await new Promise((r) => setTimeout(r, 80));
    const spec = { account: 'pics', kind: 'pics', conv: 'room', msg: 'm0', msgAt: Date.UTC(2026, 10, 30, 12, 0, 0), att: 'f0' };
    const g = await R.eng.store.files.get(spec), rc = await R.eng.store.files.recordOf(spec);
    ok(R.W.calls.length === 1 && (!g || !g.file) && rc && rc.over && rc.over.by === 'cut' && rc.over.size === MB, 'an UNSTATED size (A7): its stream cut at the size — nothing lands by itself, remembered over by the cut', { rc: rc && rc.over });
  }
  {
    const R = await rig('slow', [{ name: 'a.pdf', stated: 1 * MB, real: 16, say: '429' }], { seams: OPEN });
    await settle(() => R.W.calls.length >= 1); await new Promise((r) => setTimeout(r, 80));
    const v = R.eng.autoView('pics');
    ok(R.W.calls.length === 1 && v.waiting && v.waiting.sec > 0 && v.queued === 1, 'the vendor\'s «slow down» (429) is obeyed for its stated time — the file stays queued, the card says waiting', v);
  }
  {
    let asked = 0; const R = await rig('door', files, { seams: { ...OPEN, floorHold: () => { asked++; return new Promise(() => {}); } } });   // a floor read that never answers
    const before = asked, a = R.eng.attachmentsAuto('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 10 }), { by: 'walk' }), during = asked;
    ok(a && typeof a.queued === 'number' && !(a instanceof Promise) && typeof a.then !== 'function' && during === before,   // answered before its worker even asked the floor (no clock: the order of the facts)
 'the DOOR answers at once — a count, never a promise, given back before its worker asks the floor (a floor read that never answers stops nothing of the door)', { a, before, during });
  }
  {
    const R = await rig('keep', files, { seams: { ...OPEN, olderPage: async () => ({ records: [], done: true }) } });
    const rec = () => JSON.parse(fs.readFileSync(path.join(R.dataDir, 'channels', 'adapters.json'), 'utf8')).adapters.find((x) => x.id === 'pics');
    await settle(() => rec() && rec().autoKeep && rec().autoKeep.done === true);
    const k1 = rec().autoKeep;
    ok(k1 && k1.by === 'update' && k1.done === true && k1.mb === 200, 'F2: the update\'s ONE start — the keep pass ran once for the account, recorded on its record (it never starts again by itself)', k1);
  }
  // ── r7197: THE ROUND's THREE MUSTS AND ITS SMALLS, each on the REAL engine, each with a copy of it as its RED ──
  const ENGSRC = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  const copyOf = (edits, tag) => { let t = ENGSRC; for (const [from, to] of edits) t = anchored(t, from, to, tag); return MUT.load('src/server/channels-engine.js', t, tag); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const stop = (R) => { try { R.eng.stop(); } catch { /* stopped */ } };
  const SPEC0 = { account: 'pics', kind: 'pics', conv: 'room', msg: 'm0', msgAt: Date.UTC(2026, 10, 30, 12, 0, 0), att: 'f0' };
  const DONE = { owed: false, done: true, mb: 200, by: 'update' };   // an account whose update pass ran already
  // MUST 1 — A LOW DISK PAUSES, NEVER LOOPS. The floor 5 000 MB; a file of 190 MB; the disk had room for it when the worker asked, and
  // falls below the floor at the door's first byte (another writer); the partial goes — and the floor reads room again (or keeps low)
  const FL = 5000 * MB;
  const diskScene = async (E0, tag, { stays = false } = {}) => {
    const box = { W: null, seen: 0, free: 5300 * MB };
    const floorHold = async ({ need = 0 } = {}) => {
      if (box.W && box.W.calls.length > box.seen) { box.seen = box.W.calls.length; box.free = stays ? 5100 * MB : 5300 * MB; return { why: 'low', free: 4990 * MB, floor: FL }; }   // the door's first room ask after a vendor call
      return box.free - (Number(need) || 0) < FL ? { why: 'low', free: box.free, floor: FL } : null;
    };
    const R = await rig(`disk-${tag}`, [{ name: 'big.bin', stated: 190 * MB, real: 64 }], { E0, streamed: true, seams: { floorHold, share: () => null }, onWorld: (W) => { box.W = W; } });   // the streamed road: on the road in memory 190 MB is past the memory bound
    await settle(() => { const v = R.eng.autoView('pics'); return !!(v.paused && v.paused.why === 'low') && R.W.calls.length >= 1; });   // (e) the positive fact: the disk stopped it
    await sleep(60);
    const out = { calls: R.W.calls.length, paused: R.eng.autoView('pics').paused, queued: R.eng.autoView('pics').queued };
    stop(R);
    return out;
  };
  const d1 = await diskScene(ENG, 'own'), d2 = await diskScene(ENG, 'stays', { stays: true });
  ok(d1.calls === 1 && d1.queued === 1 && d2.calls === 1 && d2.paused && d2.paused.free === 5100 * MB && d2.paused.floor === FL,
    'r7197 MUST 1: the disk crosses the floor at the door\'s first byte — ONE vendor call, then the PAUSE (the file kept at the head of the queue, never asked at once again); with the disk still low the pause says the floor reader\'s TWO numbers (5100 MB free, 5000 MB the floor)', { d1, d2 });
  const LOOP = copyOf([
    ['        const hold = await seamFloor({ need: AA.needOf(q[0].stated, autoSetting(), { memoryMax: autoMemoryMax(rec) }) });\n', '        const hold = await seamFloor({ need: 0 });\n'],
    ['const n = first ? need : 0;', 'const n = 0;'],
    ["      st.paused = (await seamFloor({ need })) || { why: 'low' };\n      st.lowUntil = now() + AA.wakeAfter(st.lowWaits); st.lowWaits++;\n      q.unshift(it);\n      return;\n", "      st.paused = { why: 'low' }; q.unshift(it); return;\n"],
  ], 'the release\'s disk road');
  const dr = await diskScene(LOOP, 'red');
  ok(dr.calls >= 3, 'RED (the release\'s road: the room asked without the file\'s size, a «disk low» put back with no wait): the same file is asked of the vendor again at once, without end', dr);
  // MUST 2 (a) — A PASS CUT BY A RESTART RUNS: the first life stores two messages (the seams hold: nothing fetched), the restart's own
  // START runs the owed pass (the queue's shadow it lost) — no live sync in the second life: only the pass can hand them
  const TWO = [{ name: 'a.pdf', stated: 1 * MB, real: 32 }, { name: 'b.pdf', stated: 1 * MB, real: 32 }];
  const restart = async (E0, tag) => {
    const R1 = await rig(`boot-${tag}`, TWO);
    await settle(() => { const k = R1.keepOf(); return R1.eng.autoView('pics').queued === 2 && !!(k && k.queued); });
    stop(R1);
    const R2 = await rig(`boot-${tag}`, TWO, { E0, reuse: true, pass: false, start: true, seams: OPEN, pager: {} });
    await settle(() => R2.eng.startedCount() >= 1);   // (e) the positive fact: the start ran
    await settle(() => R2.W.calls.length >= 2, 400);
    const out = { started: R2.eng.startedCount(), calls: R2.W.calls.slice().sort(), pages: R2.W.pages, keep: R2.keepOf() };
    stop(R2);
    return out;
  };
  const b1 = await restart(ENG, 'own');
  ok(b1.started === 1 && JSON.stringify(b1.calls) === '["f0","f1"]' && b1.pages >= 1 && b1.keep && !b1.keep.owed, 'r7197 MUST 2: a queue the restart LOST is run at the hub\'s START — its shadow on the account\'s record folds into the pass, the pager hands the two messages again, both fetched by themselves', b1);
  const NOBOOT = copyOf([["    for (const rec of adapterRecords().adapters) if (rec && rec.autoKeep && typeof rec.autoKeep === 'object') autoFresh(rec, { boot: true });\n", '']], 'no run at the start');
  const b2 = await restart(NOBOOT, 'red');
  ok(b2.started === 1 && b2.calls.length === 0 && b2.pages === 0, 'RED: a start that runs no owed pass — the two files the restart took out of the queue are never fetched', b2);
  // MUST 2 (b) — THE OVERFLOW IS RUN AT THE DRAIN: the queue's bound at three (a copy of the engine changing that one number), six files
  const QB = ['    const q = AA.enqueue(autoQ.get(adapterId) || [], items);\n', '    const q = AA.enqueue(autoQ.get(adapterId) || [], items, 3);\n'];
  const SIX = Array.from({ length: 6 }, (_, i) => ({ name: `f${i}.pdf`, stated: 1 * MB, real: 32 }));
  const drainScene = async (E0, tag) => {
    const R = await rig(`drain-${tag}`, SIX, { E0, seams: OPEN, pager: { limit0: 2 }, autoKeep: DONE });
    await settle(() => R.W.calls.length >= 3 && R.eng.autoView('pics').queued === 0);
    await settle(() => new Set(R.W.calls).size >= 6, 400);
    const out = { calls: R.W.calls.length, files: new Set(R.W.calls).size, pages: R.W.pages, keep: R.keepOf() };
    stop(R);
    return out;
  };
  const o1 = await drainScene(copyOf([QB], 'the queue bound at three'), 'own');
  ok(o1.files === 6 && o1.calls === 6 && o1.pages >= 1 && o1.keep && !o1.keep.owed, 'r7197 MUST 2 / r6655: SIX files handed to a queue of THREE — three dropped and OWED (their span), the pass RUN at the drain hands them again: every one fetched, each once', o1);
  const o2 = await drainScene(copyOf([QB, ["  function autoDrained(rec) { const k = rec.autoKeep; if (k && k.queued) autoKeepSet(rec, AA.drained(k)); if (rec.autoKeep && rec.autoKeep.owed) autoKeepKick(); }\n", "  function autoDrained(rec) { const k = rec.autoKeep; if (k && k.queued) autoKeepSet(rec, AA.drained(k)); }\n"]], 'no run at the drain'), 'red');
  ok(o2.files === 3 && o2.pages === 0 && o2.keep && o2.keep.owed, 'RED: a drain that runs no owed pass — the three dropped files stay owed and are never fetched', o2);
  // MUST 2 (c) — A FILE THAT FAILS (its body broken part way: no remembered refusal) IS ASKED ONCE A ROUND: never again at the drain;
  // once more at the next fresh start (the vendor's next message), never in a loop
  const FAIL = [{ name: 'ok.pdf', stated: 1 * MB, real: 32 }, { name: 'cut.bin', stated: 1 * MB, real: 600 * 1024, breakAt: 1 }];
  const failScene = async (E0, tag, { fresh = true } = {}) => {
    const R = await rig(`fail-${tag}`, FAIL, { E0, streamed: true, seams: OPEN, pager: {}, autoKeep: DONE });
    const f1 = () => R.W.calls.filter((x) => x === 'f1').length;
    await settle(() => f1() >= 1 && R.eng.autoView('pics').queued === 0);
    await sleep(80);
    const first = f1();
    if (fresh) {
      R.W.recs.push({ vendorId: 'm9', at: Date.UTC(2026, 10, 30, 12, 0, 9), author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text: 'later', attachments: [] });
      await R.eng.pass('pics', { force: true });
      await settle(() => f1() >= 2);
      await sleep(60);
    }
    const out = { first, after: f1(), keep: R.keepOf() };
    stop(R);
    return out;
  };
  const c1 = await failScene(ENG, 'own');
  ok(c1.first === 1 && c1.after === 2 && c1.keep && c1.keep.retry, 'r7197 MUST 2: a file whose body broke part way is asked ONCE a round — never again at the drain; once more at the next fresh start (the vendor\'s next message), its retry owed again', c1);
  const c2 = await failScene(copyOf([["    if (!['not-found', 'recalled', 'account-changed'].includes(code)) { st.failed.add(AA.keyOf(it)); autoKeepSet(rec, AA.retryAt(rec.autoKeep || {}, it.msgAt)); }\n", "    if (!['not-found', 'recalled', 'account-changed'].includes(code)) { autoKeepSet(rec, AA.oweSpan(rec.autoKeep || {}, it.msgAt, it.msgAt)); }\n"]], 'a failure owed to the drain'), 'red', { fresh: false });
  ok(c2.first >= 3, 'RED: a failure that owes the PASS (run at the drain), no round\'s mark — the same broken body asked again and again, without a fresh start', c2);
  // MUST 2 (d) — A PAGE THAT NEITHER MOVES THE PLACE NOR SAYS DONE ENDS THE PASS (said once; no page read again)
  const stuckScene = async (E0, tag) => {
    const R = await rig(`stuck-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 32 }], { E0, seams: OPEN, pager: { stuck: true }, autoKeep: { owed: true, from: null, done: false, mb: 200, by: 'update' } });
    await settle(() => { const k = R.keepOf(); return R.W.pages >= 6 || !!(k && k.ended === 'pager-stuck'); });
    await sleep(50);
    const out = { pages: R.W.pages, keep: R.keepOf() };
    stop(R);
    return out;
  };
  const s1 = await stuckScene(ENG, 'own');
  ok(s1.pages === 2 && s1.keep && s1.keep.ended === 'pager-stuck' && !s1.keep.owed, 'r7197 MUST 2: a page that neither moves the place nor says done ENDS the pass, said once — the stuck page read once, never again', s1);
  const s2 = await stuckScene(copyOf([["        if (!(Number.isFinite(older) && (cur === null || older < Number(cur)))) {   // a page that neither moved the place nor said done\n          log.warn(`[channels] ${rec.id}: the keep pass read a page that neither moved its place nor said done — the pass ENDS here (no page is read again)`);\n          autoKeepSet(rec, { ...AA.finish(rec.autoKeep), ended: 'pager-stuck' });\n          break;\n        }\n", '']], 'no end at a stuck page'), 'red');
  ok(s2.pages >= 6, 'RED: a pass that does not judge its pager\'s place reads the same page for ever', s2);
  // MUST 3 — THE TILE's PROMISE IS TRUE: on the STREAMED road a file found larger than the size LANDS at a person's open (no size bound:
  // only the disk floor); on the road in memory a stated 150 MB is found «more than this connection can fetch», never asked
  const openScene = async (E0, tag) => {
    const R = await rig(`open3-${tag}`, [{ name: 'big.mp4', stated: 300 * MB, said: 300 * MB, real: 64 }], { E0, streamed: true, seams: OPEN });
    let rec0 = null;
    for (let i = 0; i < 200 && !(rec0 && rec0.over); i++) { rec0 = await R.eng.store.files.recordOf(SPEC0); if (!(rec0 && rec0.over)) await sleep(10); }   // (e) the find stands first
    const r = await R.eng.attachment('pics', 'room', 'f0', { msg: 'm0' });
    const out = { over: rec0 && rec0.over, ok: !!(r && r.ok), code: r && r.code, calls: R.W.calls.length };
    stop(R);
    return out;
  };
  const t1 = await openScene(ENG, 'own');
  ok(t1.over && t1.over.by === 'length' && t1.ok && t1.calls === 1, 'r7197 MUST 3: a 300 MB file found larger than the 200 MB size (by its length, never asked by itself) LANDS at a person\'s open on the streamed road — «fetched when you open it» is true', t1);
  const t2 = await openScene(copyOf([["    const bound = boundAsked != null ? boundAsked : (by === 'owner' ? Infinity : ATTACHMENT_MAX_BYTES);\n", '    const bound = boundAsked != null ? boundAsked : ATTACHMENT_MAX_BYTES;\n']], 'the release\'s bound on an open'), 'red');
  ok(!t2.ok && t2.code === 'too-large', 'RED (the release\'s bound on a person\'s open): the tile\'s promise refused at 100 MB', t2);
  const memScene = async (E0, tag) => {
    const R = await rig(`mem-${tag}`, [{ name: 'huge.bin', stated: 150 * MB, real: 64 }], { E0, seams: OPEN });   // no streaming capability: the road in memory
    let rec0 = null;
    for (let i = 0; i < 200 && !(rec0 && (rec0.over || rec0.kept)); i++) { rec0 = await R.eng.store.files.recordOf(SPEC0); if (!(rec0 && (rec0.over || rec0.kept))) await sleep(10); }
    const out = { over: rec0 && rec0.over, kept: !!(rec0 && rec0.kept), calls: R.W.calls.length };
    stop(R);
    return out;
  };
  const CC0 = require(path.join(REPO, 'src/channel-caps.js'));
  const m1 = await memScene(ENG, 'own');
  ok(m1.over && m1.over.by === 'memory' && m1.over.size === 100 * MB && m1.calls === 0 && CC0.overSizeText({ over: m1.over }) === 'Larger than 100 MB — more than this connection can fetch',
    'r7197 MUST 3: on the road IN MEMORY (Gmail\'s; no `attachmentsStreamed`) a stated 150 MB under a 200 MB size is never asked — found «memory», and its tile says the truth: more than this connection can fetch', m1);
  const m2 = await memScene(copyOf([['    const v = AA.verdictOf({ stated: it.stated, record }, size, { memoryMax: mem });\n', '    const v = AA.verdictOf({ stated: it.stated, record }, size, { memoryMax: null });\n']], 'no memory bound'), 'red');
  ok(m2.calls === 1, 'RED: a worker that does not know its road\'s memory bound asks the vendor for the 150 MB body (into the hub\'s memory)', m2);
  // (a) A PERSON's OPEN NEVER JOINS A FETCH BY ITSELF: the size 1 MB, an unstated 2 MB file whose by-itself fetch is IN FLIGHT (its body
  // held); the person opens it — its own flight, its own (no) bound: it lands
  const beside = async (E0, tag, { window = 3000 } = {}) => {
    let release = null; const gate = new Promise((r) => { release = r; });
    const R = await rig(`beside-${tag}`, [{ name: 'clip.bin', stated: null, real: 2 * MB, gate }], { E0, mb: 1, streamed: true, seams: OPEN });
    await settle(() => R.W.calls.length >= 1);   // (e) the by-itself fetch is in flight, its body HELD
    const p = R.eng.attachment('pics', 'room', 'f0', { msg: 'm0' });
    // the fact: the person's OWN vendor call while the background's body is still held (a joined open makes none). Its landing may wait
    // for the held one's end — unit 1's door lands one identity at a time — and then lands the 2 MB under its own (no) bound
    await settle(() => R.W.calls.length >= 2, window);
    const ownCall = R.W.calls.length >= 2;
    release();
    const r = await p;
    const out = { ok: !!(r && r.ok), code: r && r.code, calls: R.W.calls.length, raced: ownCall ? 'own' : 'held' };
    stop(R);
    return out;
  };
  const a1 = await beside(ENG, 'own');
  ok(a1.ok && a1.raced === 'own' && a1.calls === 2, 'r7197 (a): a person\'s open of a file whose fetch BY ITSELF is in flight is its OWN flight — not the background\'s bound (1 MB), its floor or its refusal: the 2 MB file lands', a1);
  const a2 = await beside(copyOf([["    const k = `${adapterId}/${convId}/${scope || ''}/${attId}${by === 'auto' ? '\\0auto' : ''}`;\n", "    const k = `${adapterId}/${convId}/${scope || ''}/${attId}`;\n"]], 'one flight for both'), 'red', { window: 300 });
  ok(!a2.ok && a2.code === 'too-large' && a2.raced === 'held', 'RED: one flight for both — the person waits on the background\'s fetch and is told its 1 MB cut', a2);
  // (b) A STRAY STORED VALUE NEVER WIDENS: -5 reads the default (200 MB), never «no limit»
  const strayMb = async (E0, tag) => { const R = await rig(`stray-${tag}`, files, { E0, mb: -5 }); const v = R.eng.autoView('pics').mb; stop(R); return v; };
  const sv = await strayMb(ENG, 'own'), sr = await strayMb(copyOf([['    if (!Number.isFinite(raw) || raw < 0) return AA.AUTO_DEFAULT;\n', '']], 'the clamped road'), 'red');
  ok(sv === 200, 'r7197 (b): a stored -5 reads the DEFAULT 200 MB — only the one stored value means no limit', sv);
  ok(sr === -1, 'RED (the engine\'s bound row clamps -5 to -1): a junk value WIDENED to no limit', sr);
  // (e) «NEVER PAID TWICE» WITH A RED THAT FAILS: a file found over the size by its CUT (unstated) is handed again — not asked again
  const twice = async (E0, tag) => {
    const R = await rig(`twice-${tag}`, [{ name: 'lark.bin', stated: null, real: 3 * MB }], { E0, mb: 1, seams: OPEN });
    let rec0 = null;
    for (let i = 0; i < 200 && !(rec0 && rec0.over); i++) { rec0 = await R.eng.store.files.recordOf(SPEC0); if (!(rec0 && rec0.over)) await sleep(10); }
    const again = R.eng.attachmentsAuto('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 10 }), { by: 'keep' });
    await settle(() => again.queued === 1 && R.eng.autoView('pics').queued === 0);   // handed, and JUDGED
    await sleep(40);
    const out = { over: rec0 && rec0.over && rec0.over.by, calls: R.W.calls.length };
    stop(R);
    return out;
  };
  const w1 = await twice(ENG, 'own'), w2 = await twice(copyOf([['    let record = null; try { record = store.files ? await store.files.recordOf(spec) : null; } catch { record = null; }\n', '    let record = null;\n']], 'the finds not read back'), 'red');
  ok(w1.over === 'cut' && w1.calls === 1, 'never paid twice (A3): a file found over the size by its cut, handed again, is NOT asked again', w1);
  ok(w2.calls === 2, 'RED: a worker that does not read the finds back asks the vendor for it again', w2);
  // (e) «THE UPDATE's ONE START» WITH A RED THAT FAILS: a second boot of the same account runs no pass of its own
  const boots = async (E0, tag) => {
    const R1 = await rig(`once-${tag}`, files, { E0, seams: OPEN, pager: {} });
    await settle(() => { const k = R1.keepOf(); return !!(k && k.done) && R1.eng.autoView('pics').queued === 0; });
    stop(R1);
    const R2 = await rig(`once-${tag}`, files, { E0, reuse: true, seams: OPEN, pager: {} });   // the second boot: its first sync
    await settle(() => R2.eng.autoView('pics').queued === 0);
    await sleep(60);
    const out = { pages2: R2.W.pages, by: (R2.keepOf() || {}).by };
    stop(R2);
    return out;
  };
  const u1 = await boots(ENG, 'own'), u2 = await boots(copyOf([["    if (!k || typeof k !== 'object') { autoKeepSet(rec, { ...AA.owe({}, null), mb: cur, by: 'update' }); return autoFresh(rec); }\n", "    if (true) { autoKeepSet(rec, { ...AA.owe({}, null), mb: cur, by: 'update' }); return autoFresh(rec); }\n"]], 'the update at every boot'), 'red');
  ok(u1.pages2 === 0 && u1.by === 'update', 'F2: the update\'s ONE start — a second boot of the account reads no page of its own', u1);
  ok(u2.pages2 >= 1, 'RED: an update that starts again at every boot walks the history again', u2);
  // THE VIEW ASKS NOTHING (test-sliced-walk's find: a tally a view asked answered later and changed a digest no push said — the fresh
  // engine's whole build against the sliced one): three views of an account whose files never landed ask unit 1's tally nothing
  const ESRC = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  const viewAsks = async (E0, tag) => {
    const R = await rig(`view-${tag}`, files, { E0 });   // the seams HOLD: nothing lands, so nothing of the engine asks after the pass
    await new Promise((r) => setTimeout(r, 60));
    const t0 = R.eng.store.files.tallyOf; let asks = 0;
    R.eng.store.files.tallyOf = (...a) => { asks++; return t0(...a); };
    for (let k = 0; k < 3; k++) R.eng.autoView('pics');
    await new Promise((r) => setTimeout(r, 30));
    return asks;
  };
  const ownAsks = await viewAsks(ENG, 'own');
  const ASKS = MUT.load('src/server/channels-engine.js', anchored(ESRC, '  const autoTallyOf = (adapterId) => autoTally.get(adapterId) || null;', '  const autoTallyOf = (adapterId) => { autoTallyAsk(adapterId); return autoTally.get(adapterId) || null; };', 'the view asks the tally'), 'view-asks');
  const redAsks = await viewAsks(ASKS, 'red');
  ok(ownAsks === 0, 'the card\'s VIEW asks unit 1\'s tally NOTHING (three views, no ask): the kept line is the last answer of an ask made where the engine changed kept files — a digest never changes by a read that answers later', ownAsks);
  ok(redAsks > 0, 'RED: a copy whose view asks the tally (the road test-sliced-walk caught) asks at every view', redAsks);
  // THE CARD's WORDS ARE PUSHED (the cache law): the floor turns low between two stored messages — the paused line goes to every client
  const pausePushed = async (E0, tag) => {
    let low = null;
    const R = await rig(`push-${tag}`, files, { seams: { floorHold: async () => low, share: () => null }, E0 });
    await settle(() => R.W.calls.length >= 2);
    await new Promise((r) => setTimeout(r, 60));
    low = { why: 'low', free: 4 * 1073741824, floor: 5 * 1073741824 };
    const n0 = R.bc.filter((m) => m && m.type === 'channels-updated').length;
    R.eng.attachmentsAuto('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 10 }), { by: 'keep' });
    await settle(() => { const v = R.eng.autoView('pics'); return !!(v.paused && v.paused.why === 'low'); });
    await new Promise((r) => setTimeout(r, 30));
    return { paused: R.eng.autoView('pics').paused, pushed: R.bc.filter((m) => m && m.type === 'channels-updated').length - n0 };
  };
  const pp = await pausePushed(ENG, 'own');
  const NOPUSH = MUT.load('src/server/channels-engine.js', anchored(ESRC, "        if (!stopped && autoCardKey(id) !== said) notify([]);   // the card's paused line: pushed when it changes\n", '', 'the paused line not pushed'), 'no-push');
  const pr = await pausePushed(NOPUSH, 'red');
  ok(pp.paused && pp.paused.why === 'low' && pp.pushed >= 1, 'the card\'s PAUSED line is PUSHED when it changes (the floor turned low between two stored messages): every client draws it — never a digest field no push said', pp);
  ok(pr.paused && pr.paused.why === 'low' && pr.pushed === 0, 'RED: a copy that sets the pause without a push leaves every other client\'s card unpaused', pr);
}

console.log('⑦ THE ACCOUNT CARD\'s LINE (r6592 F1 / A8): said only while the fetch by itself is HELD, in en / zh / ja');
{
  const fs = require('node:fs');
  const CC = require(path.join(REPO, 'src/channel-caps.js'));
  const ZH = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, JA = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
  const mkT = (d) => (k, p) => { let s = (d && d[k]) || k; if (p) s = s.replace(/\{(\w+)\}/g, (m, x) => (p[x] !== undefined ? String(p[x]) : m)); return s; };
  const GB = 1073741824, vendor = 'Lark';
  const say = (v, t = mkT(null), M = CC) => M.autoFetchText(v, { t, vendor });
  const LOW = { mb: 200, paused: { why: 'low', free: 4.1 * GB, floor: 5 * GB }, waiting: null, queued: 3 };
  const VIEWS = [LOW, { mb: 200, paused: { why: 'low' } }, { mb: 200, paused: { why: 'unread' } },
    { mb: 200, paused: null, waiting: { code: 'rate-limited', sec: 12 } }, { mb: 200, waiting: { code: 'backoff', sec: 30 } }, { mb: -1, waiting: { code: 'background-share', sec: 9 } }];
  const en = VIEWS.map((v) => say(v));
  ok(en[0] === 'Fetching attachments by themselves: paused — the disk is low (4.1 GB free; it pauses below 5 GB)', 'paused under the floor: F1\'s TWO numbers, in r6592\'s own form («4.1 GB free; it pauses below 5 GB»)', en[0]);
  ok(en[1] === 'Fetching attachments by themselves: paused — the disk is low', 'paused by the open floor\'s refusal (no read in hand): «the disk is low», no number made up', en[1]);
  ok(en[2] === 'Fetching attachments by themselves: paused — the disk\'s free space could not be read', 'paused with the disk UNREAD (A2): said as unread, never as low', en[2]);
  ok(en[3] === 'Fetching attachments by themselves: waiting — Lark asked to slow down (12 s)', 'waiting on the vendor\'s «slow down» (A8): its name and its stated seconds', en[3]);
  ok(en[4] === 'Fetching attachments by themselves: waiting — Lark refused the last fetch; it tries again (30 s)' && en[5] === 'Fetching attachments by themselves: waiting — the background share of Lark\'s minute is spent (9 s)',
    'waiting on the back-off after a refusal, and on the background share of the minute (A8: never ahead of a person\'s open) — each its own words, under «no limit» too', en.slice(4));
  ok([null, undefined, {}, { mb: 200, paused: null, waiting: null, queued: 0 }, { mb: 0, paused: { why: 'low', free: GB, floor: 5 * GB } }, { mb: 200, waiting: { code: 'rate-limited', sec: 0 } }].every((v) => say(v) === ''),
    'said ONLY while held: running, OFF (the size 0), no view, a wait already over — no line');
  for (const [d, name] of [[ZH, 'zh'], [JA, 'ja']]) {
    const out = VIEWS.map((v) => say(v, mkT(d)));
    ok(out.every((x, i) => x && x !== en[i] && !/Fetching attachments|asked to slow down|could not be read/.test(x)) && out[0].includes('4.1 GB') && out[0].includes('5 GB') && out[3].includes('Lark') && out[3].includes('12'),
      `${name}: each of the six sentences is said in ${name}, its numbers and the vendor's name kept`, out);
  }
  const PANEL = fs.readFileSync(path.join(REPO, 'src/lib/channels-panel.js'), 'utf8');
  const drawn = (txt) => /\n    out\.push\(hl\);\n    if \(chainWords\) out\.push\(chainLine\(\)\);[^\n]*\n[^\n]*\n    const autoWords = chanCaps\.autoFetchText\(a\.auto, \{ t, vendor: [^\n]*\n    if \(autoWords\) \{ const n = noteLine\('chan-sec-note', autoWords\); n\.dataset\.chanAuto = a\.id; out\.push\(n\); \}\n/.test(txt);
  ok(drawn(PANEL), 'the card draws it right under a connected account\'s health line, from the account summary\'s `auto` (the engine\'s autoView)');
  ok(!drawn(anchored(PANEL, "    if (autoWords) { const n = noteLine('chan-sec-note', autoWords); n.dataset.chanAuto = a.id; out.push(n); }\n", '', 'the release: the card says nothing')),
    'RED (the release\'s road): a card that draws no such line — paused or waiting, the person is told nothing — is red');
  const R = MUT.load('src/channel-caps.js', anchored(fs.readFileSync(path.join(REPO, 'src/channel-caps.js'), 'utf8'), "    return free !== null && floor > 0 ? t(", "    return false ? t(", 'the two numbers dropped'), 'caps');
  ok(say(LOW, mkT(null), R) !== en[0], 'RED: a line that drops F1\'s two numbers is red by its words', say(LOW, mkT(null), R));
}

console.log('⑧ THE CARD\'s KEPT LINE and A TILE\'s «LARGER THAN THE SIZE» (r6592\'s pictures), in en / zh / ja');
{
  const fs = require('node:fs');
  const CC = require(path.join(REPO, 'src/channel-caps.js'));
  const ZH = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, JA = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
  const mkT = (d) => (k, p) => { let s = (d && d[k]) || k; if (p) s = s.replace(/\{(\w+)\}/g, (m, x) => (p[x] !== undefined ? String(p[x]) : m)); return s; };
  const GB = 1073741824, MB = 1048576;
  const kept = (files, bytes, t = mkT(null)) => CC.autoKeptText({ kept: { files, bytes } }, { t });
  ok(kept(1234, 3.2 * GB) === 'Attachments kept: 1,234 files · 3.2 GB' && kept(1, 5 * MB) === 'Attachments kept: 1 file · 5 MB' && kept(3, 2048) === 'Attachments kept: 3 files · 2 KB',
    'the card\'s kept line: the count and the size, in r6592\'s own form («Attachments kept: 1,234 files · 3.2 GB»)', [kept(1234, 3.2 * GB), kept(1, 5 * MB), kept(3, 2048)]);
  ok([kept(0, 0), CC.autoKeptText({ kept: null }), CC.autoKeptText(null), CC.autoKeptText({})].every((x) => x === ''), 'no kept line before the first count or with nothing kept');
  const over = (ks, t = mkT(null)) => CC.overSizeText(ks, { t });
  const O200 = { over: { by: 'length', bytes: 300 * MB, size: 200 * MB, at: 1 } };
  ok(over(O200) === 'Larger than 200 MB — fetched when you open it' && over({ over: { by: 'cut', bytes: 2049 * MB, size: 2048 * MB, at: 1 } }) === 'Larger than 2 GB — fetched when you open it' && over({ over: { by: 'cut', bytes: 9, at: 1 } }) === 'Larger than the size fetched by itself — fetched when you open it',
    'a tile found larger than the size: the size it was found under (keptState.over.size), never today\'s setting', [over(O200)]);
  ok([null, {}, { over: null }, { ...O200, kept: { bytes: 9, at: 2 } }, { ...O200, gone: { status: 404, at: 2 } }].every((k) => over(k) === ''), 'no such word once the file is kept (a person\'s open fetched it), when its platform no longer serves it (unit 1\'s own word), or with no find');
  for (const [d, name] of [[ZH, 'zh'], [JA, 'ja']]) {
    const out = [kept(1234, 3.2 * GB, mkT(d)), kept(1, 5 * MB, mkT(d)), over(O200, mkT(d)), over({ over: { by: 'cut', bytes: 9, at: 1 } }, mkT(d))];
    ok(out.every((x) => x && !/Attachments kept|Larger than|fetched when/.test(x)) && out[0].includes('1,234') && out[0].includes('3.2 GB') && out[2].includes('200 MB'), `${name}: the kept line and the tile's word in ${name}, their numbers kept`, out);
  }
  const WIN = fs.readFileSync(path.join(REPO, 'src/lib/channel-window.js'), 'utf8'), PANEL = fs.readFileSync(path.join(REPO, 'src/lib/channels-panel.js'), 'utf8');
  const tileSays = (txt) => /\n    if \(ks && ks\.gone\) words\.appendChild\([^\n]*\n    const overW = chanCaps\.overSizeText\(ks, \{ t \}\);[^\n]*\n    if \(overW\) words\.appendChild\(el\('span', 'chanmsg-att-size', overW\)\);\n/.test(txt);
  const cardSays = (txt) => /\n    const keptWords = chanCaps\.autoKeptText\(a\.auto, \{ t \}\);[^\n]*\n    if \(keptWords\) \{ const n = noteLine\('chan-sec-note', keptWords\); n\.dataset\.chanKept = a\.id; out\.push\(n\); \}\n/.test(txt);
  ok(tileSays(WIN) && cardSays(PANEL), 'the tile says it beside unit 1\'s «no longer served» (the messages answer\'s keptState); the card says the kept line under its held line (the account summary\'s auto.kept)');
  ok(!tileSays(anchored(WIN, "    if (overW) words.appendChild(el('span', 'chanmsg-att-size', overW));\n", '', 'the release: the tile says nothing')) && !cardSays(anchored(PANEL, "    if (keptWords) { const n = noteLine('chan-sec-note', keptWords); n.dataset.chanKept = a.id; out.push(n); }\n", '', 'the release: no kept line')),
    'RED (the release\'s road): a tile that says nothing of the size (the person learns it only by opening) and a card with no kept line are red');
}

console.log(failed ? `\nFAILED (${passed} passed, ${failed} failed)` : `\nALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
