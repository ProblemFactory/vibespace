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
  const R = MUT.load('src/attachment-auto.js', anchored(SRC, "  if (stated != null && stated !== '' && Number.isFinite(s) && s > bound) return", '  if (false) return', 'the stated size not judged'), 'stated');
  ok(R.verdictOf({ stated: 300 * MB }, 200).v === 'fetch', 'RED (the release\'s road: nothing judged by size): a 300 MB file would be fetched by itself under a 200 MB setting');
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
  // the leg r6655 asks: a walk hands the door more than the bound — every file under the size is fetched in the end
  const handed = Array.from({ length: 50 }, (_, i) => e(i, 1000 + i));
  let q = [], keep = {}, fetched = new Set();
  const r = A.enqueue(q, handed, 10); q = r.queue; if (r.dropped) keep = A.owe(keep, r.owedFrom);
  for (const x of q) fetched.add(x.msg);   // the queue's own files fetched
  if (keep.owed) for (const x of handed.filter((h) => keep.from === null || h.msgAt <= keep.from).sort((a, b) => b.msgAt - a.msgAt)) fetched.add(x.msg);   // the owed keep pass, newest first from its cursor
  ok(r.dropped === 40 && fetched.size === 50, 'r6655\'s leg: a walk hands the door MORE than its bound — the overflow owes the keep pass, and every file under the size is fetched in the end', { dropped: r.dropped, fetched: fetched.size });
  const R = MUT.load('src/attachment-auto.js', anchored(SRC, "owedFrom: gone.length ? (times.length ? Math.max(...times) : null) : undefined", 'owedFrom: undefined', 'the overflow owes nothing'), 'owe');
  const rr = R.enqueue([], handed, 10);
  ok(rr.owedFrom === undefined && rr.dropped === 40, 'RED: an overflow that owes nothing — forty files handed to the door would never be fetched (the keep pass runs only at the update and at a raise)');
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
  // a scripted vendor: one conversation, its messages each with ONE file; each file's bytes and stated size scripted
  const worldOf = (files) => {
    const W = { recs: [], calls: [], script: {} };
    files.forEach((f, i) => W.recs.push({ vendorId: `m${i}`, at: Date.UTC(2026, 10, 30, 12, 0, i), author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text: f.name, attachments: [{ id: `f${i}`, name: f.name, mime: f.mime || 'application/pdf', bytes: f.stated }] }));
    files.forEach((f, i) => { W.script[`f${i}`] = f; });
    return W;
  };
  const moduleOf = (W) => ({
    kind: 'pics',
    caps: { ...fake.fakePoll.caps, receive: 'poll', attachments: 'fetch', olderHistory: 'page', budget: { unit: 'request', default: 600, settingKey: null, metered: true } },
    create(record, deps) {
      const meter = deps.meter || (() => {});
      const rec = (m) => REC.makeRecord({ adapterId: record.id, convId: 'room', vendorId: m.vendorId, at: m.at, author: m.author, text: m.text, attachments: m.attachments, threadKey: 'room', raw: {} });
      return {
        auth: { async state() { return { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; } },
        async listConversations() { meter(1); return { conversations: [REC.makeConversation({ id: 'room', title: 'Room', kind: 'group', lastAt: W.recs[W.recs.length - 1].at })], cursor: null, complete: true }; },
        async convCaps() { meter(1); return { read: 'yes', sendAs: [], why: 'read-only-mailbox', at: Date.now() }; },
        async history() { meter(1); return { records: W.recs.map(rec), anchor: W.recs[W.recs.length - 1].vendorId, reachedAnchor: true, complete: true }; },
        async older() { meter(1); return { records: [], exhausted: true }; },
        async fetchAttachment(id, { attachmentId } = {}) {
          meter(1); W.calls.push(attachmentId);
          const f = W.script[attachmentId] || {};
          if (f.say === '429') throw new CH.ChannelError('rate-limited', 'HTTP 429', { retryable: true, detail: { retryAfterSec: 9 } });
          return { data: Buffer.alloc(f.real || 16, 7), mime: f.mime || 'application/pdf', name: f.name };
        },
      };
    },
  });
  const MB = 1024 * 1024;
  async function rig(name, files, { mb = 200, seams = {}, E0 = ENG } = {}) {
    const W = worldOf(files), registry = CH.createChannelRegistry();
    registry.register(moduleOf(W));
    const dataDir = path.join(ROOT, name);
    fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
    fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: 'pics', kind: 'pics', label: 'pics', enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0 }] }));
    const bc = [];   // what the engine pushed to the clients
    const eng = E0.create({ dataDir, registry, env: {}, now: () => Date.now(), broadcast: (m) => bc.push(m), serverSetting: (k) => (k === 'channels.attachmentAutoMB' ? mb : undefined), liveSessions: () => [], log: quiet, autoSeams: seams });
    await eng.pass('pics', { force: true });
    return { W, eng, dataDir, bc };
  }
  const OPEN = { floorHold: async () => null, share: () => null };   // stand-ins: the floor read above it, the background share has room
  const files = [{ name: 'small.pdf', stated: 10 * MB, real: 64 }, { name: 'big.mp4', stated: 300 * MB, real: 64 }, { name: 'lark.bin', stated: null, real: 64 }];
  {
    const R = await rig('held', files);   // the seams as this base ships them: every one HOLDS (r6691)
    await new Promise((r) => setTimeout(r, 120));
    const v = R.eng.autoView('pics');
    ok(R.W.calls.length === 0 && v.paused && v.paused.why === 'unread' && v.queued === 3, 'r6691: in this base the floor\'s reader is not here — its seam HOLDS: three files queued, NOTHING fetched by itself, the card says paused (unread)', { calls: R.W.calls, v });
  }
  {
    const R = await rig('open', files, { seams: OPEN });
    await settle(() => R.W.calls.length >= 2);
    await new Promise((r) => setTimeout(r, 60));
    const spec = (i) => ({ account: 'pics', kind: 'pics', conv: 'room', msg: `m${i}`, msgAt: Date.UTC(2026, 10, 30, 12, 0, i), att: `f${i}` });   // the layout's month: the message's own time
    const g0 = await R.eng.store.files.get(spec(0)), r1 = await R.eng.store.files.recordOf(spec(1));
    ok(JSON.stringify(R.W.calls.slice().sort()) === '["f0","f2"]' && g0 && g0.file && r1 && r1.over && r1.over.by === 'length' && r1.over.size === 200 * MB,
      'the live sync\'s stored message: the 10 MB file and the size-less one FETCHED BY THEMSELVES and kept; the 300 MB one NOT fetched — remembered over by its length', { calls: R.W.calls, over: r1 && r1.over });
    const before = R.W.calls.length;
    R.eng.attachmentsAuto('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 10 }), { by: 'keep' });
    await new Promise((r) => setTimeout(r, 120));
    ok(R.W.calls.length === before, 'never paid twice (A3): handed again, the kept files and the remembered over-size one are NOT asked of the vendor again', { before, after: R.W.calls.length });
    // the card's KEPT line: unit 1's tally, asked where the engine changed kept files (here the two landings) — never by a view; the
    // view says the last answer (two files, 64 bytes each)
    const keptOk = await settle(() => { const k = R.eng.autoView('pics').kept; return !!k && k.files === 2; });
    const kv = R.eng.autoView('pics').kept;
    ok(keptOk && kv.files === 2 && kv.bytes === 128 && R.W.calls.length === before, 'the card\'s kept count and size: unit 1\'s files.tallyOf (walked off the loop, kept current by its landings) — the view answers at once and says the last known', kv);
  }
  {
    const R = await rig('cut', [{ name: 'lark.bin', stated: null, real: 3 * MB }], { mb: 0, seams: OPEN });
    await new Promise((r) => setTimeout(r, 120));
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
  const NOPUSH = MUT.load('src/server/channels-engine.js', anchored(ESRC, "      if (!stopped && ready.some(([id], k) => autoCardKey(id) !== said0[k])) notify([]);   // the card's paused line: pushed when it changes\n", '', 'the paused line not pushed'), 'no-push');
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
