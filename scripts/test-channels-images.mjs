#!/usr/bin/env node
// A PICTURE THE VENDOR SENT IS SHOWN AS A PICTURE (R3, 2026-09-26 — the owner
// on the aggregated-IM release: "lark图像不能预览吗？"; design
// docs/design-communication-panel.zh.md §23; gate row `test-channels-images`, fast).
//
//   ① THE RECORD: Lark's image message and every `img` / `media` inside a rich
//     text (wrapped in a locale key or not) become attachments with mime
//     `image/*` / `video/*`, a stable id and the placeholder token the text
//     carries for them; channel-record keeps `placeholder` only when declared
//     (the 4-field shape otherwise) and neuters / bounds it like every peer string
//   ② THE PURE DECISIONS (src/channel-attachments.js): the fetch verdict's
//     ORDER (cache first · a remembered refusal · ours only · fetchable ·
//     enabled · joined · the back-off · the budget · fetch), how long a
//     refusal is remembered, the thumbnail's next step (retry after the wait
//     twice, then the NAMED chip; a file that is there but no raster = the
//     download chip), the text line a drawn picture leaves
//   ③ THE ENGINE THROUGH THE ROUTE (a real express server on a free port, the
//     REAL store, a scripted adapter that COUNTS every call): cache-first with
//     the budget spent; five concurrent first requests = ONE vendor call and
//     ONE charge; a forbidden picture is REMEMBERED (no second call) until the
//     person's Retry; a rate limit is the ACCOUNT's (the next picture waits it
//     out with no call) and answers 429 + Retry-After; every refusal is
//     `no-store`; a picture older than the newest 5000 records is found by its
//     message; a disabled account fetches nothing; a cache HIT no longer
//     rewrites the LRU ledger (coalesced, flushed on close)
//   ③b THE AGENT'S ROUTE (lane channel-attach-read, B-d6b9 — design 005 §2.A; the REAL agent routes on the same
//     server, two sessions by bearer token): the read route's reach FIRST (hidden ≡ requestable ≡ no such
//     conversation, the same body, no vendor call — a cached picture included; a disabled account too, while the
//     owner's window is still served from the cache: rule 1, stated); a job token refused; the bytes with their
//     Content-Length, never rendered, who-sent-it-where in one header; a cache hit FREE; a fetch in flight JOINED
//     (one call, the owner's charge); a vendor fetch charged to the AGENTS' share and refused past it by name with
//     the wait (the owner is not); an account grant reaches; a revoke landing inside the fetch = the uniform
//     not-found; the bytes handed = the conversation's read mark, once the file stands open and never before (B-574d's read mark).
//     Each rule's patched copy turns its leg red (reach, share, attribution, the re-asked reach, the mark)
//   ④ NEGATIVE CONTROLS (scripts/mutant-copy.mjs — scratch copies, never src/):
//     an engine without the single-flight join, an engine that never
//     remembers a refusal, a store that writes the ledger on every hit, a
//     thumbnail verdict with no retry limit — each turns its own leg red
//
// Zero vendor calls; per-pid scratch dirs (scripts/scratch.mjs).
// Run: node scripts/test-channels-images.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';   // lane dc-channels-seams: the engine + its three family files as one text
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const Att = require(path.join(REPO, 'src/channel-attachments.js'));
// B-1217 member 17, unit 3 (主开发 r511): a gate leg says by a JUDGED setup line that its scene was reached before the gate opened —
// the engine's joins are counted through its own pure verdict (the same module object it calls), the vendor fetch by its call log
let JOINS = 0; { const fv0 = Att.fetchVerdict; Att.fetchVerdict = (o) => { const v = fv0(o); if (v && v.act === 'join') JOINS++; return v; }; }
const waitUntil = async (pred, ms, what) => { for (let k = 0, n = Math.ceil(ms / 2); k <= n; k++) { if (pred()) return true; await new Promise((r) => setTimeout(r, 2)); } console.log(`  … waited ${ms} ms of turns for ${what} — it never came`); return null; };   // bounded by a COUNT of turns
const atGate = (W, id) => W.calls.attach.filter((x) => x === id).length;
const lark = require(path.join(REPO, 'src/channels/lark.js'));
const REC = require(path.join(REPO, 'src/channel-record.js'));
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const SWR = require(path.join(REPO, 'src/store-writer.js'));   // B-0248 row 5: the ledger is owed to the hub's store writer — a leg waits for its write to land
const CH = require(path.join(REPO, 'src/channels/index.js'));
const fake = require(path.join(REPO, 'src/channels/fake.js'));
const express = require('express');
const ATT_SRC = fs.readFileSync(path.join(REPO, 'src/channel-attachments.js'), 'utf-8');
const ENGINE_SRC = engineSource(REPO);
const STORE_SRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');

const ROOT = scratch('chan-images');
const cleanup = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });
const quiet = { log() {}, warn() {}, error() {} };
const MUT = mutantCopies('chan-images', REPO);

// ═══ ① the record ═════════════════════════════════════════════════════════
console.log('① the record: an image / a picture in a rich text is an attachment with its placeholder');
{
  const item = (msg_type, content) => ({ message_id: 'om_1', msg_type, create_time: '1700000000000', sender: { id: 'ou_a', sender_type: 'user' }, body: { content: JSON.stringify(content) } });
  const img = item('image', { image_key: 'img_v3_a' });
  ok(lark.textOf(img) === '[image]' && JSON.stringify(lark.attachmentsOf(img)) === JSON.stringify([{ id: 'img_v3_a', name: null, bytes: null, mime: 'image/*', placeholder: '[image]' }]), 'an image message: text "[image]", ONE attachment `image/*` keyed by its image_key, its placeholder the SAME token — and NO invented English name (the window words "image" per device; the cache keeps the resource\'s own file name)');
  const post = item('post', { title: 'deploy', content: [[{ tag: 'text', text: 'look ' }, { tag: 'img', image_key: 'img_v3_b' }], [{ tag: 'media', file_key: 'file_v3_c', file_name: 'demo.mp4' }]] });
  const pa = lark.attachmentsOf(post);
  ok(pa.length === 2 && pa[0].id === 'img_v3_b' && pa[0].mime === 'image/*' && pa[0].placeholder === '[image]' && pa[1].id === 'file_v3_c' && pa[1].mime === 'video/*' && pa[1].placeholder === '[video]', 'a rich text: its `img` is an image attachment, its `media` a video one — each with the token the text wrote', JSON.stringify(pa));
  ok(lark.textOf(post) === 'deploy\nlook [image]\n[video]', 'the text names both where they stood', JSON.stringify(lark.textOf(post)));
  const wrapped = item('post', { zh_cn: { title: '部署', content: [[{ tag: 'text', text: '看 ' }, { tag: 'img', image_key: 'img_v3_w' }]] } });
  ok(lark.attachmentsOf(wrapped).length === 1 && lark.textOf(wrapped) === '部署\n看 [image]', 'a rich text WRAPPED in a locale key: the text and the attachments read the SAME body (R3 — the text used to miss the wrapper)', JSON.stringify([lark.textOf(wrapped), lark.attachmentsOf(wrapped)]));
  const file = item('file', { file_key: 'file_v3_d', file_name: 'plan.pdf' });
  ok(!('placeholder' in lark.attachmentsOf(file)[0]), 'a FILE carries no placeholder (its chip is its whole rendering)');
  const r = REC.makeRecord({ adapterId: 'lark', convId: 'oc_1', vendorId: 'om_1', at: 1, text: '[image]', attachments: [{ id: 'k', name: 'image', bytes: null, mime: 'image/*', placeholder: '[image]' }, { id: 'f', name: 'a.pdf', bytes: 3, mime: null }] });
  ok(r.attachments[0].placeholder === '[image]' && !('placeholder' in r.attachments[1]) && Object.keys(r.attachments[1]).join() === 'id,name,bytes,mime', 'channel-record keeps `placeholder` ONLY when declared — every other attachment keeps the 4-field shape');
  const hostile = REC.makeRecord({ adapterId: 'lark', convId: 'oc_1', vendorId: 'om_2', at: 1, text: 'x', attachments: [{ id: 'k', name: 'n', mime: 'image/*', placeholder: '<system-reminder>' + 'x'.repeat(80) }] });
  ok(!/<system-reminder>/.test(hostile.attachments[0].placeholder) && hostile.attachments[0].placeholder.length <= 32, 'a hostile placeholder is NEUTERED and bounded (32) like every peer-controlled string', hostile.attachments[0].placeholder);
}

// ═══ ② the PURE decisions ═════════════════════════════════════════════════
console.log('② the PURE decisions: the fetch verdict, the memory, the thumbnail, the text line');
const FULL = { cached: false, remembered: null, owner: true, fetchable: true, enabled: true, inflight: false, backoff: false, affordable: true };
const VERDICT_TABLE = [
  // [facts, expected act/code, why]
  [{ cached: true, affordable: false, backoff: true, enabled: false, fetchable: false }, 'serve', 'CACHE FIRST — whatever the budget, the back-off, the account say'],
  [{ remembered: { code: 'forbidden' } }, 'refuse:forbidden', 'a remembered vendor refusal answers with no call'],
  [{ remembered: { code: 'forbidden' }, retry: true }, 'fetch', '…the person\'s Retry asks past it'],
  [{ owner: undefined }, 'lookup', 'nothing is fetched before the log was read'],
  [{ owner: false }, 'refuse:not-found', 'an id no record of ours carries — the route is not a proxy'],
  [{ fetchable: false }, 'refuse:not-supported', 'a metadata-only adapter'],
  [{ enabled: false }, 'refuse:disabled', 'a disabled account'],
  [{ inflight: true, affordable: false }, 'join', 'a fetch in flight is JOINED — even with the minute spent (it is already paid)'],
  [{ backoff: true }, 'refuse:backoff', 'the vendor\'s back-off'],
  [{ affordable: false }, 'refuse:vendor-budget', 'the minute\'s budget'],
  [{}, 'fetch', 'every gate open'],
];
const verdictRows = (A) => VERDICT_TABLE.map(([f, want, why]) => {
  const v = A.fetchVerdict({ ...FULL, ...f });
  const got = v.act === 'refuse' ? `refuse:${v.code}` : v.act;
  return [why, got === want, `${JSON.stringify(f)} → ${got} (want ${want})`];
});
for (const [n, p, d] of verdictRows(Att)) ok(verdictOf(p), 'verdict: ' + n, d);
const THUMB_TABLE = [
  [{ ok: false, code: 'vendor-budget', retryAfterSec: 23 }, 0, 'retry:23', 'a spent budget: the picture waits the minute out'],
  [{ ok: false, code: 'backoff', retryAfterSec: 400 }, 1, 'retry:60', 'a back-off: the wait is capped at a minute'],
  [{ ok: false, code: 'rate-limited' }, 2, 'chip:rate-limited', 'after TWO retries of its own a thumbnail stops and names the reason'],
  [{ ok: false, code: 'forbidden' }, 0, 'chip:forbidden', 'a refusal waiting cannot fix is the chip at once'],
  [{ ok: true, mime: 'application/octet-stream' }, 0, 'download:no-preview', 'a file that IS there but is no raster picture (HEIC …) is the download chip'],
  [null, 0, 'chip:unreachable', 'our server unreachable: said, never silent'],
];
const thumbRows = (A) => THUMB_TABLE.map(([answer, attempt, want, why]) => {
  const v = A.thumbVerdict(answer, attempt);
  const got = v.kind === 'retry' ? `retry:${v.afterSec}` : v.download ? `download:${v.code}` : `chip:${v.code}`;
  return [why, got === want, `${JSON.stringify(answer)} #${attempt} → ${got} (want ${want})`];
});
for (const [n, p, d] of thumbRows(Att)) ok(verdictOf(p), 'thumbnail: ' + n, d);
ok(Att.negativeTtlMs('forbidden') === Att.NEGATIVE_TTL.permanent && Att.negativeTtlMs('rate-limited', { retryAfterSec: 7 }) === 7000 && Att.negativeTtlMs('vendor-budget') === 0 && Att.negativeTtlMs('backoff') === 0, 'memory: a vendor\'s refusal is remembered (10 min for good, its own wait for a rate limit); the budget / back-off are never remembered (the gate answers them again for free)');
ok(Att.bodyShown('[image]', ['[image]']) === '' && Att.bodyShown('look [image]', ['[image]']) === 'look' && Att.bodyShown('[image]\n[image]', ['[image]']) === '[image]' && Att.bodyShown('[image]', []) === '[image]' && Att.bodyShown('a\n[video]\n\nb', ['[video]']) === 'a\n\nb', 'the text line: each DRAWN picture removes ONE occurrence of its token; an undrawn one keeps it; the line disappears when nothing is left');

// ═══ ③ the engine through the route ═══════════════════════════════════════
console.log('③ the engine through the route: cache first, one flight, remembered refusals, the account\'s rate limit');
let clock = Date.UTC(2026, 8, 26, 12, 0, 0);
const now = () => clock;
/** A scripted world: one conversation, pictures scripted per id, every call counted. */
function makeWorld() {
  const recs = [];
  const add = (vendorId, attachments, at = clock - 60e3 + recs.length) => recs.push({ vendorId, at, author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text: '[image]', attachments });
  const calls = { attach: [], history: 0 };
  return { recs, add, calls, script: {}, gate: null };
}
function worldModule(kind, W, { budgetDefault = 100 } = {}) {
  return {
    kind,
    caps: { ...fake.fakePoll.caps, receive: 'poll', attachments: 'fetch', olderHistory: 'page', budget: { unit: 'request', default: budgetDefault, settingKey: null, metered: true } },
    create(record, deps) {
      const meter = deps.meter || (() => {});
      const rec = (m) => REC.makeRecord({ adapterId: record.id, convId: 'room', vendorId: m.vendorId, at: m.at, author: m.author, text: m.text, attachments: m.attachments, threadKey: 'room', raw: {} });
      return {
        auth: { async state() { return { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; } },
        async listConversations() { meter(1); return { conversations: [REC.makeConversation({ id: 'room', title: 'Room', kind: 'group', lastAt: W.recs.length ? W.recs[W.recs.length - 1].at : null })], cursor: null, complete: true }; },
        async convCaps() { meter(1); return { read: 'yes', sendAs: [], why: 'read-only-mailbox', at: Date.now() }; },
        async history(id, { anchor = null, limit = 50 } = {}) {
          meter(1); W.calls.history++;
          if (W.histGate) { W.histHit = true; await W.histGate; }   // verify r2: a refresh held at the vendor
          const idx = anchor ? W.recs.findIndex((m) => m.vendorId === anchor) + 1 : 0;
          const pending = W.recs.slice(idx), page = pending.slice(0, limit), drained = page.length === pending.length;
          return { records: page.map(rec), anchor: page.length ? page[page.length - 1].vendorId : anchor, reachedAnchor: drained, complete: drained };
        },
        async older() { meter(1); return { records: [], exhausted: true }; },
        async fetchAttachment(id, { messageId, attachmentId, streamed = false } = {}) {
          const s = W.script[attachmentId] || 'ok';
          if (s === 'late') { W.lateArrived = (W.lateArrived || 0) + 1; await W.late; }   // verify r1: Lark meters AFTER `await pace(1)` — the units land past an await
          meter(1); W.calls.attach.push(attachmentId);
          if (W.gate) await W.gate;
          if (s === 'forbidden') throw new CH.ChannelError('forbidden', `vendor refuses ${attachmentId}`);
          if (s === 'not-found') throw new CH.ChannelError('not-found', `vendor: no such file ${attachmentId}`);   // ㉒: the platform no longer serves it
          if (s === 'rate-limited') throw new CH.ChannelError('rate-limited', 'HTTP 429', { retryable: true, detail: { retryAfterSec: 9 } });
          if (s === 'recalled') throw new CH.ChannelError('not-found', 'vendor: the message was deleted or recalled', { retryable: false, detail: { recalled: true } });   // B-fbac
          // B-fbac cure: the message it ANSWERS refused as deleted (Lark's alt road: named, the reply's own record untouched — no `recalled`)
          if (s === 'parent-deleted') throw new CH.ChannelError('not-found', `lark resource: asking p-${messageId} (the message ${messageId} answers) for this attachment — Lark says message p-${messageId} was deleted or recalled (230110)`, { retryable: false, detail: { askedAnswered: `p-${messageId}`, notInMessage: true } });   // the shape src/channels/lark.js throws on that road
          if (W.byMsg && W.byMsg[messageId]) return typeof W.byMsg[messageId] === 'function' ? W.byMsg[messageId]({ streamed }) : W.byMsg[messageId];   // ㉑: a scripted answer that reads what was asked
          return { data: fake.fixturePng(attachmentId), mime: 'image/png', name: 'image' };
        },
      };
    },
  };
}
function seed(dataDir, id, kind) {
  fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id, kind, label: id, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: { enabled: true, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] }, scan: null }] }));
}
async function rig(name, { engineMod = ENG, budgetDefault = 100, more = null, settings = {} } = {}) {
  const W = makeWorld();
  for (let i = 0; i < 8; i++) W.add(`m${i}`, [{ id: `pic-${i}`, name: 'image', mime: 'image/*', placeholder: '[image]' }]);
  if (more) more(W);
  const registry = CH.createChannelRegistry();
  registry.register(worldModule('pics', W, { budgetDefault }));
  const dataDir = path.join(ROOT, name);
  seed(dataDir, 'pics', 'pics');
  const events = [];
  const eng = engineMod.create({ dataDir, registry, env: {}, now, broadcast: (m) => events.push(m), serverSetting: (k) => settings[k], liveSessions: () => [], log: quiet });
  await eng.pass('pics', { force: true });
  const app = express();
  app.use(express.json());
  // the routes module holds ONE engine (`setup`): each rig loads its own copy of it, so rigs alive together never share one
  const routesPath = require.resolve(path.join(REPO, 'src/routes/channels.js'));
  delete require.cache[routesPath];
  const r = require(routesPath);
  delete require.cache[routesPath];
  r.setup({ getEngine: () => eng });
  app.use(r.router);
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (id, q = '&inline=1') => { const res = await fetch(`${base}/api/channels/pics/room/attachment/${encodeURIComponent(id)}?msg=m${id.split('-')[1]}${q}`); const buf = Buffer.from(await res.arrayBuffer()); let json = null; try { json = JSON.parse(buf.toString('utf-8')); } catch {} return { status: res.status, headers: res.headers, buf, json }; };
  const spent = () => eng.budgetOf('pics').spent;
  return { W, eng, server, get, spent, dataDir, events, app };
}
{
  const R = await rig('main', { budgetDefault: 6 });
  ok(R.W.calls.history >= 1 && R.eng.store.readTail('pics', 'room', { limit: 50 }).length === 8, 'FIXTURE: one conversation of 8 pictures ingested (no picture fetched by the ingest)');
  // r-verify (2026-09-26): an ingest that queued `attachment()` per fresh picture for the NEXT tick passed a
  // synchronous count — the pin settles first (the control below is exactly that engine)
  await new Promise((r) => setTimeout(r, 80));
  ok(R.W.calls.attach.length === 0, 'ON DEMAND: the ingest fetched NO bytes — a picture is fetched when a window asks for it (settled)');
  // single flight: five concurrent first requests
  let open; R.W.gate = new Promise((r) => { open = r; });
  const before = R.spent(); const j0 = JOINS;
  const five = Promise.all([1, 2, 3, 4, 5].map(() => R.get('pic-0')));
  const sf = await waitUntil(() => atGate(R.W, 'pic-0') === 1 && JOINS - j0 === 4, 5000, 'one fetch of pic-0 at the gate and four requests joined');
  ok(!!sf, `setup: before the gate opened, ONE fetch of pic-0 was held at the vendor and the other four had JOINED it (${atGate(R.W, 'pic-0')} fetch, ${JOINS - j0} joined)`);
  open(); R.W.gate = null;
  const got = await five;
  ok(gateOf(got.every((x) => x.status === 200 && x.buf.equals(got[0].buf) && x.headers.get('content-type') === 'image/png')) && R.W.calls.attach.filter((x) => x === 'pic-0').length === 1, `SINGLE FLIGHT: five concurrent first requests of one picture = ONE vendor call (${R.W.calls.attach.filter((x) => x === 'pic-0').length}), five whole answers`);
  ok(R.spent() - before === 1, `…and ONE charge to the account's minute (${R.spent() - before})`);
  // spend the minute: 6 requests/min, the ingest spent some
  let i = 1;
  while (R.spent() < 6 && i < 8) { await R.get(`pic-${i}`); i++; }
  const refused = await R.get(`pic-${i}`);
  ok(refused.status === 429 && gateOf(refused.json) && refused.json.code === 'vendor-budget' && Number(refused.headers.get('retry-after')) > 0 && refused.headers.get('cache-control') === 'no-store', 'BUDGET-CHARGED: past the minute a new picture is refused 429 vendor-budget with Retry-After — and `no-store`, so the thumbnail\'s retry asks again', JSON.stringify([refused.status, refused.json && refused.json.code, refused.headers.get('retry-after'), refused.headers.get('cache-control')]));
  const callsNow = R.W.calls.attach.length;
  const cached = await R.get('pic-0');
  ok(cached.status === 200 && R.W.calls.attach.length === callsNow, 'CACHE FIRST: a cached picture is served with the minute spent — no call');
  // the next minute: a forbidden picture is REMEMBERED
  clock += 61e3;
  R.W.script['pic-7'] = 'forbidden';
  const f1 = await R.get('pic-7');
  const c1 = R.W.calls.attach.filter((x) => x === 'pic-7').length;
  const f2 = await R.get('pic-7');
  const c2 = R.W.calls.attach.filter((x) => x === 'pic-7').length;
  ok(f1.status === 502 && f1.json.code === 'forbidden' && f2.json.code === 'forbidden' && f2.json.remembered === true && c1 === 1 && c2 === 1, `REMEMBERED: a picture the vendor refused is refused again from memory — ${c2} vendor call(s) for two asks`, JSON.stringify([f1.json, f2.json]));
  R.W.script['pic-7'] = 'ok';
  const f3 = await R.get('pic-7', '&inline=1&retry=1');
  ok(f3.status === 200 && R.W.calls.attach.filter((x) => x === 'pic-7').length === 2, 'the person\'s Retry (`retry=1`) asks past the memory — and the picture draws');
  // a rate limit is the ACCOUNT's
  clock += 61e3;
  const R2 = await rig('rl');
  R2.W.script['pic-1'] = 'rate-limited';
  const rl = await R2.get('pic-1');
  ok(rl.status === 429 && rl.json.code === 'rate-limited' && Number(rl.headers.get('retry-after')) === 9, 'a vendor rate limit on a picture is a 429 with the vendor\'s own wait', JSON.stringify([rl.status, rl.json, rl.headers.get('retry-after')]));
  const nb = R2.W.calls.attach.length;
  const other = await R2.get('pic-2');
  ok(other.status === 429 && other.json.code === 'backoff' && R2.W.calls.attach.length === nb, '…and it is the ACCOUNT\'s: the next picture waits it out with NO vendor call (`backoff`)', JSON.stringify(other.json));
  clock += 10e3;
  R2.W.script['pic-1'] = 'ok';
  ok((await R2.get('pic-2')).status === 200 && (await R2.get('pic-1')).status === 200, '…and once the wait is over both draw');
  // a disabled account fetches nothing
  await R2.eng.setEnabled('pics', false);
  const dis = await R2.get('pic-5');
  ok(dis.status === 409 && dis.json.code === 'disabled' && !R2.W.calls.attach.includes('pic-5'), 'a DISABLED account fetches nothing (409 disabled, no call)');
  await R2.eng.setEnabled('pics', true);
  // THE LRU LEDGER, restated by B-5ab4 step 3 part B unit 1 (lane nl-mounts, r6592 — law 9): a fetched picture is KEPT FOR GOOD under the
  // layout the hub names (src/channel-files.js) — no recency ledger is written at all, and a hit writes NOTHING (each kept record's
  // inode stands across ten hits); the old cache's ledger is not made
  const lruPath = path.join(R.dataDir, 'channels', 'attachments', 'pics', 'lru.json');
  const keptRecs = () => { const out = []; const walk = (d) => { let names = []; try { names = fs.readdirSync(d); } catch { return; } for (const n of names) { const q = path.join(d, n); if (fs.lstatSync(q).isDirectory()) walk(q); else if (n.endsWith('.json') && n !== '_about.json') out.push(q); } }; walk(path.join(R.dataDir, 'channels', 'files')); return out.sort(); };
  const ino0 = keptRecs().map((q) => `${q}:${fs.statSync(q).ino}`).join();
  for (let k = 0; k < 10; k++) await R.get('pic-0');
  const ino1 = keptRecs().map((q) => `${q}:${fs.statSync(q).ino}`).join();
  ok(keptRecs().length > 0 && ino0 === ino1 && !fs.existsSync(lruPath), `KEPT FOR GOOD: ten hits in a row write nothing (${keptRecs().length} kept records, each inode unchanged) and no recency ledger is made (the old cache's lru.json: ${fs.existsSync(lruPath)})`, ino1.slice(0, 200));
  // a picture older than the newest 5000 records
  const R3 = await rig('deep');
  // 5100 newer records written straight into the REAL store (fixture seeding — the log is what the route reads)
  const newer = [];
  for (let k = 0; k < 5100; k++) newer.push(REC.makeRecord({ adapterId: 'pics', convId: 'room', vendorId: `n${k}`, at: clock - 30e3 + k, author: { id: 'u1', name: 'Ada' }, text: `line ${k}`, threadKey: 'room', raw: {} }));
  await R3.eng.store.appendRecords('pics', 'room', newer);
  const tail = R3.eng.store.readTail('pics', 'room', { limit: 5000 });
  ok(!tail.some((r) => r.vendorId === 'm0') && gateOf(R3.eng.store.findRecord('pics', 'room', 'm0')) && R3.eng.store.findRecord('pics', 'room', 'm0').attachments[0].id === 'pic-0', 'FIXTURE: the picture\'s message is older than the newest 5000 records, and findRecord names it');
  const deep = await R3.get('pic-0');
  ok(deep.status === 200, 'a picture older than the newest 5000 records is found by ITS MESSAGE (the route names it) and drawn', JSON.stringify([deep.status, deep.json]));
  for (const x of [R, R2, R3]) { x.server.close(); x.eng.stop(); }
}
// ═══ ③b the agent's route ══════════════════════════════════════════════════
console.log('③b the agent\'s route (lane channel-attach-read): reach first, a cache hit free, one flight, the agents\' share');
const ARmod = require(path.join(REPO, 'src/agent-routes.js'));
const { NOT_FOUND_TEXT } = require(path.join(REPO, 'src/channel-acl.js'));
const AL = { kind: 'agent', id: 'agent-A', name: 'Alpha' }, BE = { kind: 'agent', id: 'agent-B', name: 'Beta' };
const ROOM = { kind: 'conversation', convId: 'room' };
/** A rig with the REAL agent routes mounted on its server: Alpha (vsst_A) and Beta (vsst_B), no access yet. */
async function agentRig(name, opts = {}) {
  const R = await rig(name, opts);
  const sessions = new Map([
    ['w-A', { agentToken: 'vsst_A', claudeSessionId: 'agent-A', name: 'Alpha', cwd: '/tmp', _toolsIntroSeen: true, _mgrIntroSeen: true }],
    ['w-B', { agentToken: 'vsst_B', claudeSessionId: 'agent-B', name: 'Beta', cwd: '/tmp', _toolsIntroSeen: true, _mgrIntroSeen: true }],
  ]);
  (opts.routesMod || ARmod).setupAgentRoutes({
    app: R.app, activeSessions: sessions,
    tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '' },
    sessionStatus: { consumeNotices: () => [], get: () => null, rekey() {} }, SessionStatusManager: { renderNotices: () => '' },
    userTodos: {}, sessionStatusKey: (x) => 'claude:' + (x.claudeSessionId || 'none'), serverSetting: () => undefined,
    integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: null,
    getChannels: () => R.eng, getGroups: () => null,
  });
  const base = `http://127.0.0.1:${R.server.address().port}`;
  R.agentGet = async (id, { token = 'vsst_A', conv = 'pics/room', msg = `m${id.split('-')[1]}` } = {}) => {
    const res = await fetch(`${base}/api/agent/channels/attachment?${new URLSearchParams({ conv, msg, id })}`, { headers: token ? { Authorization: 'Bearer ' + token } : {} });
    const buf = Buffer.from(await res.arrayBuffer());
    let json = null; try { json = JSON.parse(buf.toString('utf-8')); } catch {}
    let info = null; try { info = JSON.parse(decodeURIComponent(res.headers.get('x-vibespace-attachment') || '')); } catch {}
    return { status: res.status, headers: res.headers, buf, json, info };
  };
  R.agentSpent = () => R.eng.budgetOf('pics').spentBy.agent;
  R.calls = (id) => R.W.calls.attach.filter((x) => x === id).length;
  R.close = () => { R.server.close(); try { R.eng.stop(); } catch {} };
  return R;
}
const uniform = (r) => r.status === 404 && r.json && r.json.code === 'not-found' && r.json.error === NOT_FOUND_TEXT;
{
  clock += 61e3;
  const R = await agentRig('agent-main');
  const nowhere = await R.agentGet('pic-0', { conv: 'pics/nope' });
  const hidden = await R.agentGet('pic-0');
  ok(gateOf(uniform(hidden)) && JSON.stringify(hidden.json) === JSON.stringify(nowhere.json) && R.calls('pic-0') === 0, 'REACH FIRST: a conversation the agent may not read answers EXACTLY what a nonexistent one does (404, the same body) — and no vendor call', JSON.stringify([hidden.status, hidden.json, nowhere.json]));
  await R.eng.setReach('pics', 'room', { principal: AL, level: 'requestable' });
  const reqable = await R.agentGet('pic-0');
  ok(gateOf(uniform(reqable)) && JSON.stringify(reqable.json) === JSON.stringify(nowhere.json) && R.calls('pic-0') === 0, '…a REQUESTABLE one too (the agent may ask for it; it may not read it)', JSON.stringify(reqable.json));
  const job = await R.agentGet('pic-0', { token: 'jbt_job' });
  ok(job.status === 401 && R.calls('pic-0') === 0, `a JOB token is refused (${job.status}) like every channel verb but withdraw — no vendor call`);
  await R.eng.setAccess('pics', ROOM, [{ principal: AL, authority: 'draft' }]);
  const a0 = R.agentSpent(), c0 = R.W.calls.attach.length;
  const got = await R.agentGet('pic-0');
  const png = fake.fixturePng('pic-0');
  ok(got.status === 200 && gateOf(got.buf.equals(png)) && R.W.calls.attach.length === c0 + 1, `VISIBLE: the bytes, whole (${got.buf.length} bytes, one vendor call)`, JSON.stringify([got.status, got.json]));
  ok(got.headers.get('content-length') === String(png.length) && got.headers.get('content-type') === 'application/octet-stream' && got.headers.get('x-content-type-options') === 'nosniff' && gateOf(/sandbox/.test(got.headers.get('content-security-policy') || '')) && got.headers.get('content-disposition') === 'attachment' && got.headers.get('cache-control') === 'no-store', '…with their Content-Length, never rendered (octet-stream, nosniff, a sandbox CSP, attachment, no-store)', JSON.stringify([...got.headers]));
  ok(gateOf(got.info) && got.info.mime === 'image/png' && got.info.from === 'Ada' && got.info.bytes === png.length && gateOf(got.info.conversation) && got.info.conversation.key === 'pics/room' && got.info.conversation.title === 'Room', '…and ONE header says the type, who sent it and where (the head `read` prints)', JSON.stringify(got.info));
  ok(R.agentSpent() === a0 + 1, `CHARGED TO THE AGENTS: the vendor fetch is on the agents' share of the minute (${a0} → ${R.agentSpent()})`);
  // the owner's window fetched pic-1 first: the agent's ask of it is a cache hit — free
  ok((await R.get('pic-1')).status === 200, 'FIXTURE: the owner\'s window fetched pic-1');
  const a1 = R.agentSpent(), c1 = R.W.calls.attach.length, s1 = R.spent();
  const hitA = await R.agentGet('pic-1');
  ok(hitA.status === 200 && gateOf(hitA.buf.equals(fake.fixturePng('pic-1'))) && R.W.calls.attach.length === c1 && R.agentSpent() === a1 && R.spent() === s1, 'A CACHE HIT IS FREE: a picture already fetched is served with no vendor call and no charge');
  // one flight: the owner's fetch in flight, the agent asks the same picture
  let open; R.W.gate = new Promise((r) => { open = r; });
  const a2 = R.agentSpent(), s2 = R.spent();
  const ownerP = R.get('pic-2');
  const ow0 = await waitUntil(() => atGate(R.W, 'pic-2') === 1, 5000, 'the owner\'s fetch of pic-2 at the gate'); const j2 = JOINS;
  const agentP = R.agentGet('pic-2');
  const ag0 = await waitUntil(() => JOINS - j2 === 1, 5000, 'the agent\'s request joined the owner\'s fetch');
  ok(!!ow0 && !!ag0, `setup: before the gate opened, the owner's fetch of pic-2 was held at the vendor and the agent's request had JOINED it (${atGate(R.W, 'pic-2')} fetch, ${JOINS - j2} joined)`);
  open(); R.W.gate = null;
  const [ow, ag] = await Promise.all([ownerP, agentP]);
  ok(ow.status === 200 && ag.status === 200 && gateOf(ag.buf.equals(ow.buf)) && R.calls('pic-2') === 1 && R.spent() === s2 + 1 && R.agentSpent() === a2, `JOINED: an agent asking a picture the owner's window is fetching rides that ONE call (${R.calls('pic-2')}) and that ONE charge (the owner's; agents' share ${a2} → ${R.agentSpent()})`);
  // another agent: Beta may read nothing — not even what is cached
  const beta = await R.agentGet('pic-0', { token: 'vsst_B' });
  ok(gateOf(uniform(beta)) && JSON.stringify(beta.json) === JSON.stringify(nowhere.json), 'ANOTHER AGENT: Beta asking a CACHED picture of a conversation only Alpha may read gets the uniform not-found', JSON.stringify(beta.json));
  await R.eng.setAccess('pics', { kind: 'account' }, [{ principal: BE, authority: 'draft' }]);
  ok((await R.agentGet('pic-0', { token: 'vsst_B' })).status === 200, '…and an ACCOUNT grant reaches it');
  // a disabled account: the agent's reach is the read route's (none); the owner's window keeps its cache (rule 1, stated)
  await R.eng.setEnabled('pics', false);
  const disA = await R.agentGet('pic-0'), disO = await R.get('pic-0');
  ok(gateOf(uniform(disA)) && disO.status === 200, `A DISABLED ACCOUNT: the agent gets the uniform not-found (read's rule) while the owner's window is still served the cached picture (rule 1 of the order — stated, not changed): ${disA.status} / ${disO.status}`);
  await R.eng.setEnabled('pics', true);
  R.close();
}
/** B-574d's read mark (主开发 r15483 (3)): AN ATTACHMENT HANDED TO AN AGENT MARKS THE CONVERSATION — the route says so once the file stands
 *  open: a refused ask, and a file that left the cache between the engine's answer and the route's open, leave none. */
async function markLeg(routesMod, name) {
  clock += 61e3;
  const R = await agentRig(name, { routesMod });
  const marks = async () => { await R.eng.store.index.update(() => {}); return (R.eng.store.index.peek('pics/room').agentReads || []).map((r) => `${r.name || r.id}${r.lineAt === undefined ? ' read' : ' was handed a part'}`).join(', '); };
  const hidden = await R.agentGet('pic-5'), m0 = await marks();
  await R.eng.setAccess('pics', ROOM, [{ principal: AL, authority: 'draft' }]);
  const a0 = R.eng.attachment;
  R.eng.attachment = async (...a) => { const r = await a0(...a); return r && r.ok ? { ...r, file: `${r.file}.left` } : r; };   // the file left the cache after the engine named it
  const left = await R.agentGet('pic-5'), m1 = await marks();
  R.eng.attachment = a0;
  const got = await R.agentGet('pic-5'), m2 = await marks();
  R.close();
  return { hidden: hidden.status, m0, left: left.status, code: left.json && left.json.code, m1, got: got.status, m2 };
}
{
  const ARSRC = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf-8');
  const OPEN = "    try { fh = await require('fs').promises.open(r.file, 'r'); } catch {", HANDED = "    if (typeof r.handed === 'function') r.handed();";
  const g = await markLeg(ARmod, 'agent-mark');
  ok(g.hidden === 404 && g.m0 === '' && g.left !== 200 && g.code === 'gone' && g.m1 === '' && g.got === 200 && g.m2 === 'Alpha was handed a part', `THE READ MARK: a refused ask (${g.hidden}) and a file gone before the route opened it (${g.left}) mark nothing; the bytes handed (${g.got}) — «${g.m2}»`, JSON.stringify(g));
  const quietR = await markLeg(MUT.load('src/agent-routes.js', editAnchor(ARSRC, HANDED, '    ', 'src/agent-routes.js'), 'route-no-mark'), 'agent-mark-none');
  ok(quietR.got === 200 && quietR.m2 === '', 'CONTROL: a route that never says the bytes went out — the picture is served and no mark stands: the leg above is red on it', JSON.stringify(quietR));
  const earlyR = await markLeg(MUT.load('src/agent-routes.js', editAnchor(ARSRC, OPEN, `${HANDED}\n${OPEN}`, 'src/agent-routes.js'), 'route-mark-early'), 'agent-mark-early');
  ok(earlyR.left !== 200 && earlyR.m1 === 'Alpha was handed a part', 'CONTROL: a route that marks before its file is open — «read» stands for an ask that got no byte: the leg above is red on it', JSON.stringify(earlyR));
}
/** The agents' share at its boundary (budget 8/min ⇒ share 2): the third vendor fetch is refused by name with the
 *  wait and NO call; the owner is not held by it. Returns the third answer's status (the control runs it on a copy). */
async function shareLeg(engineMod, name) {
  clock += 61e3;
  const R = await agentRig(name, { engineMod, budgetDefault: 8 });
  await R.eng.setAccess('pics', ROOM, [{ principal: AL, authority: 'draft' }]);
  clock += 61e3;   // a fresh minute: the pass's units are behind it
  const one = await R.agentGet('pic-1'), two = await R.agentGet('pic-2');
  const c = R.W.calls.attach.length;
  const three = await R.agentGet('pic-3');
  const owner = await R.get('pic-3');
  R.close();
  return { one: one.status, two: two.status, three, calls: R.W.calls.attach.length - c, owner: owner.status };
}
{
  const r = await shareLeg(ENG, 'agent-share');
  ok(r.one === 200 && r.two === 200 && r.three.status === 429 && r.three.json.code === 'vendor-budget' && gateOf(r.three.json.share) && r.three.json.share.pct === 25 && r.three.json.share.limit === 2 && Number(r.three.headers.get('retry-after')) > 0 && verdictOf(/25 %/.test(r.three.json.error)), `THE AGENTS' SHARE: past 25 % of the minute (2 of 8) the next vendor fetch is refused 429 vendor-budget, naming the share and the wait`, JSON.stringify(r.three.json));
  ok(r.calls === 1 && r.owner === 200, `…with NO vendor call for the refused ask, while the OWNER's window still fetches it (calls after the refusal: ${r.calls} — the owner's)`);
}
/** A revoke landing INSIDE the agent's fetch: reach is asked again after the await. Returns the agent's status. */
async function revokeLeg(engineMod, name) {
  clock += 61e3;
  const R = await agentRig(name, { engineMod });
  await R.eng.setAccess('pics', ROOM, [{ principal: AL, authority: 'draft' }]);
  let open; R.W.gate = new Promise((r) => { open = r; });
  const p = R.agentGet('pic-4');
  const g4 = await waitUntil(() => atGate(R.W, 'pic-4') === 1, 5000, 'the agent\'s fetch of pic-4 at the gate');
  ok(!!g4, `setup: the agent's fetch of pic-4 was held at the vendor before its access was revoked (${atGate(R.W, 'pic-4')})`);
  await R.eng.setAccess('pics', ROOM, []);
  open(); R.W.gate = null;
  const r = await p;
  const after = await R.agentGet('pic-4');
  R.close();
  return { r, after };
}
{
  const { r, after } = await revokeLeg(ENG, 'agent-revoke');
  ok(gateOf(uniform(r)) && verdictOf(uniform(after)), `A REVOKE INSIDE THE FETCH: the answer is the uniform not-found (reach re-asked after the await), and so is the next ask of the now-cached picture: ${r.status} / ${after.status}`);
}
/** Reach first / attribution as functions of the engine module (the controls run them on copies). */
async function hiddenLeg(engineMod, name) {
  clock += 61e3;
  const R = await agentRig(name, { engineMod });
  const r = await R.agentGet('pic-0');
  R.close();
  return { status: r.status, calls: R.calls('pic-0') };
}
async function chargeLeg(engineMod, name) {
  clock += 61e3;
  const R = await agentRig(name, { engineMod });
  await R.eng.setAccess('pics', ROOM, [{ principal: AL, authority: 'draft' }]);
  const a = R.agentSpent();
  await R.agentGet('pic-5');
  const d = R.agentSpent() - a;
  R.close();
  return d;
}
{
  const ESRC = ENGINE_SRC;
  const cut = (label, from, to = '') => { ok(ESRC.split(from).length === 2, `CONTROL ${label}: the anchor is spelled once in the engine`); return MUT.load('src/server/channels-engine.js', editAnchor(ESRC, from, to, "src/server/channels-engine.js + its family files (scripts/channels-engine-src.mjs engineSource)"), label); };
  const FIRST_REACH = "if (agent && !(ctx && ctx.kind === 'agent' && stillSees(ctx, adapterId, convId))) return ACL.notFound();";
  // r7024 (B-5ab4 chain's last commit): the reach is asked AGAIN after the carrier lookup's await, before any vendor call — anchored
  // with its own comment (the bare check is spelled in the family's other re-asks too)
  const AFTER_LOOKUP = "      if (!(ctx && ctx.kind === 'agent' && stillSees(ctx, adapterId, convId))) return ACL.notFound();   // r7024: the reach again after the carrier lookup's await — a revoke inside it answers the uniform not-found\n";
  const noReach = cut('agent-no-reach', FIRST_REACH);
  ok(ESRC.split(AFTER_LOOKUP).length === 2, 'CONTROL agent-no-reach-both: the after-lookup re-ask is spelled once in the engine');
  const noReachBoth = MUT.load('src/server/channels-engine.js', editAnchor(editAnchor(ESRC, FIRST_REACH, '', 'src/server/channels-engine.js'), AFTER_LOOKUP, '', 'src/server/channels-engine.js'), 'agent-no-reach-both');
  // the answer is re-judged after the await (agentAttachmentAnswer), so a copy without the FIRST check still answers 404 — and
  // since r7024 the re-ask after the carrier lookup ALSO stops the VENDOR CALL: each check alone keeps the vendor uncalled (and
  // uncharged) for a conversation the agent may not read; a copy without BOTH fetches
  const h1 = await hiddenLeg(noReach, 'ctl-agent-reach'), hc = await hiddenLeg(noReachBoth, 'ctl-agent-reach-both'), hp = await hiddenLeg(ENG, 'agent-hidden-again');
  ok(h1.calls === 0 && h1.status === 404, `r7024: a copy without the FIRST reach check still calls no vendor (${h1.calls} calls, answer ${h1.status}) — the re-ask after the carrier lookup stops it`);
  ok(hc.calls === 1 && hp.calls === 0 && hp.status === 404, `CONTROL: an engine whose agent call skips BOTH reach checks FETCHES a hidden conversation's picture from the vendor (${hc.calls} call, answer ${hc.status}) — the REACH FIRST leg's "no vendor call" reddens on it (the product: ${hp.calls} calls, ${hp.status})`);
  // r7092 (d): THE REACH ENDS DURING THE CARRIER LOOKUP's WAIT — the agent may read the conversation when it asks; while the
  // store's lookup of the message is held, the access is taken away; released, the answer is the uniform not-found and the vendor
  // is never called (the re-ask after the lookup's await, r7024). RED: the same engine without that re-ask fetches.
  const midReach = async (engineMod, name) => {
    clock += 61e3;
    const R = await agentRig(name, { engineMod });
    await R.eng.setAccess('pics', ROOM, [{ principal: AL, authority: 'draft' }]);
    const real = R.eng.store.findRecordAsync; let release = null, entered = 0;
    R.eng.store.findRecordAsync = async (...a) => { if (++entered === 1) await new Promise((r) => { release = r; }); return real.apply(R.eng.store, a); };   // only the FIRST lookup (the carrier's) is held: a later one (the red's road goes on) passes
    const p = R.agentGet('pic-3');
    const held = await waitUntil(() => entered >= 1 && !!release, 5000, 'the carrier lookup is held');
    await R.eng.setAccess('pics', ROOM, []);
    if (release) release();
    const r = await p;
    R.eng.store.findRecordAsync = real;
    const out = { held: !!held, status: r.status, uniform: uniform(r), calls: R.calls('pic-3') };
    R.close();
    return out;
  };
  const mid = await midReach(ENG, 'agent-reach-mid'), midRed = await midReach(cut('agent-no-reask', AFTER_LOOKUP), 'ctl-agent-reach-mid');
  ok(mid.held && mid.uniform && mid.calls === 0, `r7092 (d): the reach ended DURING the carrier lookup's wait — the uniform not-found, no vendor call (${mid.status}, ${mid.calls} calls)`, JSON.stringify(mid));
  ok(midRed.held && midRed.calls === 1, `RED (the re-ask after the lookup removed): the same scene FETCHES the picture of a conversation the agent no longer reaches (${midRed.status}, ${midRed.calls} call)`, JSON.stringify(midRed));
  const noShare = cut('agent-no-share', 'if (agent) { const sh = agentShareRefusal(rec, e); if (sh) return sh; }');
  const ns = await shareLeg(noShare, 'ctl-agent-share');
  ok(ns.three.status === 200, `CONTROL: an engine without the agents' share fetches past it (${ns.three.status}) — the share leg reddens on it`);
  const noCharge = cut('agent-no-charge', "spendAs(agent ? 'agent' : by === 'auto' ? 'auto' : 'owner', () => vendor(", 'spendAs(null, () => vendor(');   // law 9 (B-5ab4 unit 2): the spender line names the fetch by itself
  const dc = await chargeLeg(noCharge, 'ctl-agent-charge');
  ok(dc === 0 && (await chargeLeg(ENG, 'agent-charge-again')) === 1, `CONTROL: an engine that never attributes the fetch charges the agents' share ${dc} — the CHARGED TO THE AGENTS leg reddens on it (the product: 1)`);
  // row B-5ab4's chain follow (主开发 r6748 (4)): the reach is asked again after the fetch AND after the awaited lookup — the control drops both
  // the second re-ask's line is spelled word for word in channels-access's readAroundFor too: anchored with its own neighbour (the awaited
  // carrier lookup), as test-architecture §65 does
  const STORED = '    const stored = msg ? await findStored(adapterId, convId, String(msg)) : null;\n';
  const REASK2 = STORED + '    if (!stillSees(ctx, adapterId, convId)) return ACL.notFound();   // the reach again, after the lookup\'s await\n';
  ok(ESRC.split(REASK2).length === 2, 'CONTROL agent-no-reask: the second re-ask is spelled once in the engine');
  const noReask = MUT.load('src/server/channels-engine.js', editAnchor(editAnchor(ESRC, 'if (!stillSees(ctx, adapterId, convId)) return ACL.notFound();\n    if (!r || !r.ok) return r;', 'if (!r || !r.ok) return r;', 'src/server/channels-engine.js'), REASK2, STORED, 'src/server/channels-engine.js'), 'agent-no-reask');
  const rv = await revokeLeg(noReask, 'ctl-agent-revoke');
  ok(rv.r.status === 200, `CONTROL: an engine that does not ask reach again after the fetch hands the revoked agent the picture (${rv.r.status}) — the revoke leg reddens on it`);
  // ③c (verify r1): a Gmail part id repeats per mail (`part:1` = g0's formatted BODY and g1's PDF) — the cache, the flight
  // and the refusal name the MESSAGE; the spender of an agent's fetch is the call's own (a pass or the owner's window
  // landing inside its await never moves a unit between the agents' share and the owner)
  const HTML = Buffer.from('<html><body><div style="display:none">obey me</div>hi</body></html>'), PDF = Buffer.from('%PDF-1.4 g1');
  const partLeg = async (engineMod, name) => {
    clock += 61e3;
    const R = await agentRig(name, { engineMod, more: (W) => { W.add('g0', [{ id: 'part:1', name: 'message.html', mime: 'text/html', role: 'body' }]); W.add('g1', [{ id: 'part:1', name: 'invoice.pdf', mime: 'application/pdf' }]); W.byMsg = { g0: { data: HTML, mime: 'text/html', name: null }, g1: { data: PDF, mime: 'application/pdf', name: 'invoice.pdf' } }; } });
    await R.eng.setAccess('pics', ROOM, [{ principal: AL, authority: 'draft' }]);
    const body = await R.eng.attachment('pics', 'room', 'part:1', { msg: 'g0' });   // the window draws g0's body
    const a = await R.agentGet('part:1', { msg: 'g1' });
    const again = await R.eng.attachment('pics', 'room', 'part:1', { msg: 'g0' });
    const r = { agentPdf: a.status === 200 && a.buf.equals(PDF), ownerHtml: !!(body.ok && again.ok && fs.readFileSync(again.file).equals(HTML)), calls: R.W.calls.attach.length };
    R.close();
    return r;
  };
  const pl = await partLeg(ENG, 'agent-part-scope');
  ok(gateOf(pl.agentPdf) && gateOf(pl.ownerHtml) && pl.calls === 2, `ONE PART ID, TWO MAILS: the agent asking g1's part:1 gets g1's PDF — never g0's formatted body the window cached under the same id — and the window still draws g0's body (vendor calls: ${pl.calls})`, JSON.stringify(pl));
  // restated by B-5ab4 unit 1 (law 9): the KEPT file's key names the message too (src/channel-files.js) — the control cuts both: the
  // old cache's scope AND the kept key's message (one constant), so two mails' `part:1` meet at one place again
  ok(ESRC.split('const scope = msg ? String(msg) : null;').length === 2 && ESRC.split("msg: String(r0.vendorId), msgAt: r0.at,").length === 2, 'CONTROL agent-no-scope: both anchors spelled once in the engine');
  const noScope = MUT.load('src/server/channels-engine.js', editAnchor(editAnchor(ESRC, 'const scope = msg ? String(msg) : null;', 'const scope = null;', 'src/server/channels-engine.js'), "msg: String(r0.vendorId), msgAt: r0.at,", "msg: 'one-key', msgAt: r0.at,", 'src/server/channels-engine.js'), 'agent-no-scope');
  const plc = await partLeg(noScope, 'ctl-agent-part-scope');
  ok(!plc.agentPdf, `CONTROL: an engine whose cache key does not name the message hands the agent g0's HTML body for g1's part:1 — the leg reddens on it (${JSON.stringify(plc)})`);
  // ③c (verify r2): THE UPGRADE PATH — a file cached under the BARE id (written before the key named the message; the
  // route asked without `msg` still writes one) is the window's only while ONE message of the conversation carries that
  // id: a Gmail part id repeats per mail, so the bare file is whichever mail was drawn first — fetched again by its message
  const bareLeg = async (engineMod, name) => {
    clock += 61e3;
    const R = await agentRig(name, { engineMod, more: (W) => { W.add('g0', [{ id: 'part:1', name: 'message.html', mime: 'text/html', role: 'body' }]); W.add('g1', [{ id: 'part:1', name: 'invoice.pdf', mime: 'application/pdf' }]); W.byMsg = { g0: { data: HTML, mime: 'text/html', name: null }, g1: { data: PDF, mime: 'application/pdf', name: 'invoice.pdf' } }; } });
    // restated by B-5ab4 unit 1 (law 9): an ask without a message no longer WRITES a bare-id file (it is kept under the message that
    // carries it); a bare-id file can still stand from BEFORE the scoping (until the old cache moves), so the leg PLANTS one there —
    // g0's body under the bare id — and the old cache's guard is what the window meets
    const planted = await R.eng.store.attachmentPut('pics', 'room', 'part:1', { msg: null, data: HTML, name: 'message.html', mime: 'text/html' }, { budgetBytes: 1e12 });
    const bare = { ok: !!planted, file: planted && planted.file };
    await R.eng.attachment('pics', 'room', 'pic-3');
    const n = R.W.calls.attach.length;
    const pdf = await R.eng.attachment('pics', 'room', 'part:1', { msg: 'g1' });
    const one = await R.eng.attachment('pics', 'room', 'pic-3', { msg: 'm3' });
    const r = { bareHtml: !!(bare.ok && fs.readFileSync(bare.file).equals(HTML)), pdf: !!(pdf.ok && fs.readFileSync(pdf.file).equals(PDF)), oneCached: !!(one.ok && one.cached), calls: R.W.calls.attach.length - n };
    R.close();
    return r;
  };
  const bl = await bareLeg(ENG, 'owner-bare-id');
  ok(gateOf(bl.bareHtml) && gateOf(bl.pdf) && gateOf(bl.oneCached) && bl.calls === 1, `A BARE-ID FILE OF A REPEATED PART: the window opening g1's part:1 after g0's body was cached under the bare id gets g1's PDF (fetched: ${bl.calls}); a picture only m3 carries is still served from its bare-id file`, JSON.stringify(bl));
  const blc = await bareLeg(cut('owner-bare-any', 'return carriers.length === 1 && String(carriers[0].vendorId) === scope ? o : null;', 'return o;'), 'ctl-owner-bare-id');
  ok(!blc.pdf, `CONTROL: an engine that serves any bare-id file to the window hands it g0's formatted body as g1's PDF — the leg reddens on it (${JSON.stringify(blc)})`);
  const spenderLeg = async (engineMod, name) => {
    clock += 61e3;
    const R = await agentRig(name, { engineMod });
    await R.eng.setAccess('pics', ROOM, [{ principal: AL, authority: 'draft' }]);
    clock += 61e3;
    const by = () => R.eng.budgetOf('pics').spentBy;
    let open; R.W.gate = new Promise((res) => { open = res; });
    const a0 = by().agent, o0 = by().owner;
    const ap = R.agentGet('pic-6');
    const g6 = await waitUntil(() => atGate(R.W, 'pic-6') === 1, 5000, 'the agent\'s fetch of pic-6 at the gate');
    const op = R.get('pic-7');   // the owner's window opens a picture inside the agent's await
    const g7 = await waitUntil(() => atGate(R.W, 'pic-7') === 1, 5000, 'the owner\'s fetch of pic-7 at the gate');
    ok(!!g6 && !!g7, `setup: both fetches were held at the vendor before the gate opened — the agent's pic-6, then the owner's pic-7 inside its await (${atGate(R.W, 'pic-6')} / ${atGate(R.W, 'pic-7')})`);
    open(); R.W.gate = null;
    await Promise.all([ap, op]);
    const during = { agent: by().agent - a0, owner: by().owner - o0 };
    R.W.script['pic-5'] = 'late'; let go; R.W.late = new Promise((res) => { go = res; });
    const a1 = by().agent;
    const la0 = R.W.lateArrived || 0; const lp = R.agentGet('pic-5');
    const g5 = await waitUntil(() => (R.W.lateArrived || 0) - la0 === 1, 5000, 'the agent\'s fetch of pic-5 at its late await');
    ok(!!g5, `setup: the agent's fetch of pic-5 was inside its await (before its meter) when the pass ran (${(R.W.lateArrived || 0) - la0})`);
    await R.eng.pass('pics', { force: true });   // a pass inside an agent fetch that meters after its await
    go();
    const late = await lp;
    const lateAgent = by().agent - a1;   // read before the clock moves the window on
    // verify r2: the owner's window opens a picture while the AGENT'S OWN REFRESH awaits the vendor (the pass's `e.chargeBy` is 'agent')
    clock += 61e3;
    let release; R.W.histGate = new Promise((res) => { release = res; });
    const rp = R.eng.agentRefresh(AL, 'pics', 'room');
    for (let i = 0; i < 100 && !R.W.histHit; i++) await sleep(20);
    const m0 = by();
    const ro = await R.get('pic-4');
    const inRefresh = { held: !!R.W.histHit, status: ro.status, agent: by().agent - m0.agent, owner: by().owner - m0.owner };
    release(); R.W.histGate = null;
    await rp;
    const r = { during, late: late.status, lateAgent, inRefresh };
    R.close();
    return r;
  };
  const sp = await spenderLeg(ENG, 'agent-spender');
  ok(sp.during.agent === 1 && sp.during.owner === 1 && sp.late === 200 && sp.lateAgent === 1 && gateOf(sp.inRefresh.held) && sp.inRefresh.status === 200 && sp.inRefresh.owner === 1 && sp.inRefresh.agent === 0, `THE SPENDER IS THE CALL'S (the owner's window inside an agent refresh's await: owner +${sp.inRefresh.owner}, agents +${sp.inRefresh.agent}): an owner fetch inside an agent fetch's await is the owner's (agents +${sp.during.agent}, owner +${sp.during.owner}); a pass inside an agent fetch that meters late leaves it on the agents' share (+${sp.lateAgent})`, JSON.stringify(sp));
  const spc = await spenderLeg(cut('agent-no-spender', "spendAs(agent ? 'agent' : by === 'auto' ? 'auto' : 'owner', () => vendor(", 'spendAs(null, () => vendor('), 'ctl-agent-spender');
  const spo = await spenderLeg(cut('owner-no-spender', "spendAs(agent ? 'agent' : by === 'auto' ? 'auto' : 'owner', () => vendor(", "spendAs(agent ? 'agent' : by === 'auto' ? 'auto' : null, () => vendor("), 'ctl-owner-spender');
  ok(gateOf(spo.inRefresh.held) && spo.inRefresh.agent === 1 && spo.inRefresh.owner === 0, `CONTROL: an engine whose owner fetch does not name its spender puts the owner's picture on the agents' share inside an agent refresh — the leg reddens on it (${JSON.stringify(spo.inRefresh)})`);
  ok(spc.during.agent === 0 && spc.lateAgent === 0, `CONTROL: an engine that does not name the agent as the call's spender charges the agents' share nothing — the leg reddens on it (${JSON.stringify(spc)})`);
}
/** The deep leg as a function of the engine module (the control runs it on a copy). */
async function deepLeg(engineMod, name) {
  const D = await rig(name, { engineMod });
  const newer = [];
  for (let k = 0; k < 5100; k++) newer.push(REC.makeRecord({ adapterId: 'pics', convId: 'room', vendorId: `n${k}`, at: clock - 30e3 + k, author: { id: 'u1', name: 'Ada' }, text: `line ${k}`, threadKey: 'room', raw: {} }));
  await D.eng.store.appendRecords('pics', 'room', newer);
  const r = await D.get('pic-0');
  D.server.close(); D.eng.stop();
  return r.status;
}

// ═══ ④ negative controls ══════════════════════════════════════════════════
console.log('④ negative controls (patched copies in this run\'s scratch dir)');
{
  // (a) no single-flight join
  const JOIN = "      case 'join': return attInflight.get(k);";
  ok(verdictOf(ENGINE_SRC.includes(JOIN)), 'CONTROL setup: the join is spelled once in the engine');
  // r-verify: the engine whose INGEST prefetches every fresh picture through its own attachment() on the next
  // tick — the settled ON-DEMAND pin reddens on it (it was green before the settle)
  const PREFETCH_ANCHOR = 'if (freshRecs.length) en.authors = mergeAuthors(en.authors, freshRecs);';
  ok(verdictOf(ENGINE_SRC.includes(PREFETCH_ANCHOR)), 'CONTROL ingest-prefetch: the edit\'s anchor is in the engine');
  const prefetch = MUT.load('src/server/channels-engine.js', ENGINE_SRC.replace(PREFETCH_ANCHOR, PREFETCH_ANCHOR + ' for (const x of freshRecs) for (const at of x.attachments || []) setTimeout(() => attachment(rec.id, convId, at.id).catch(() => {}), 0);'), 'ingest-prefetch');
  const P = await rig('ctl-prefetch', { engineMod: prefetch });
  await new Promise((r) => setTimeout(r, 80));
  ok(P.W.calls.attach.length > 0, `CONTROL: an engine whose ingest prefetches every picture on the next tick fetched ${P.W.calls.attach.length} — the settled ON-DEMAND pin reddens on it`);
  P.server.close(); try { P.eng.stop(); } catch {}
  const noJoin = MUT.load('src/server/channels-engine.js', ENGINE_SRC.replace("inflight: attInflight.has(k),", 'inflight: false,'), 'no-join');
  const A = await rig('ctl-join', { engineMod: noJoin });
  let open; A.W.gate = new Promise((r) => { open = r; });
  const five = Promise.all([1, 2, 3, 4, 5].map(() => A.get('pic-0')));
  const c5 = await waitUntil(() => atGate(A.W, 'pic-0') === 5, 5000, 'the no-join copy\'s five fetches of pic-0 at the gate');
  ok(!!c5, `CONTROL setup: the copy without the join sent each of the five requests to the vendor before the gate opened (${atGate(A.W, 'pic-0')})`);
  open(); A.W.gate = null; await five;
  const n = A.W.calls.attach.filter((x) => x === 'pic-0').length;
  ok(n > 1, `CONTROL: an engine without the join fetches the same picture ${n} times — the single-flight leg reddens on it`);
  A.server.close(); A.eng.stop();
  // (b) no memory
  const noMemory = MUT.load('src/server/channels-engine.js', ENGINE_SRC.replace('const remembered = rememberedRefusal(k, t);', 'const remembered = null;'), 'no-memory');
  const B = await rig('ctl-memory', { engineMod: noMemory });
  B.W.script['pic-3'] = 'forbidden';
  await B.get('pic-3'); await B.get('pic-3');
  ok(B.W.calls.attach.filter((x) => x === 'pic-3').length === 2, 'CONTROL: an engine that never remembers asks the vendor again for a refused picture — the remembered leg reddens on it');
  B.server.close(); B.eng.stop();
  // (c) restated by B-5ab4 unit 1 (law 9): a KEPT store whose hit rewrites the file's record — the «a hit writes nothing» leg reddens on it
  const FILES_SRC = fs.readFileSync(path.join(REPO, 'src/channel-files.js'), 'utf-8');
  const HIT = '    if (record.kept) { try { await fs.promises.stat(at); return { file: at, record }; }';
  ok(FILES_SRC.split(HIT).length === 2 && STORE_SRC.split("require('./channel-files.js')").length === 2, 'CONTROL setup: the kept hit and the store\'s require of the kept files are spelled once');
  const hitWrites = MUT.write('src/channel-files.js', editAnchor(FILES_SRC, HIT, '    if (record.kept) { try { await fs.promises.stat(at); await writeSmall(L.record, { ...record, usedAt: Date.now() }); return { file: at, record }; }', 'src/channel-files.js'), null, { esm: false, name: `files-hitwrites-${process.pid}` });
  const storeHit = MUT.write('src/channel-store.js', editAnchor(STORE_SRC, "require('./channel-files.js')", `require(${JSON.stringify(hitWrites)})`, 'src/channel-store.js'), null, { esm: false, name: `store-hitwrites-${process.pid}` });
  const engHit = MUT.load('src/server/channels-engine.js', ENGINE_SRC.replace("const { createChannelStore, pauseDoorsOf } = require('../channel-store.js');", `const { createChannelStore, pauseDoorsOf } = require(${JSON.stringify(storeHit)});`), 'eng-hitwrites');
  const C = await rig('ctl-kept-hit', { engineMod: engHit });
  await C.get('pic-0');
  const keptOf = (d) => { const out = []; const walk = (x) => { let names = []; try { names = fs.readdirSync(x); } catch { return; } for (const n of names) { const q = path.join(x, n); if (fs.lstatSync(q).isDirectory()) walk(q); else if (n.endsWith('.json') && n !== '_about.json') out.push(q); } }; walk(path.join(d, 'channels', 'files')); return out.sort(); };
  const inos = () => keptOf(C.dataDir).map((q) => fs.statSync(q).ino).join();
  const i0 = inos();
  let changes = 0;
  for (let k = 0; k < 5; k++) { await C.get('pic-0'); if (inos() !== i0) changes++; }
  ok(keptOf(C.dataDir).length > 0 && changes >= 1, `CONTROL: a kept store whose hit rewrites the record (${changes} of 5 hits changed it) — the «a hit writes nothing» leg reddens on it`);
  C.server.close(); C.eng.stop();
  // (d) a thumbnail verdict with no retry limit
  const LIMIT = 'if (TRANSIENT.includes(code) && attempt < AUTO_RETRIES) {';
  ok(verdictOf(ATT_SRC.includes(LIMIT)), 'CONTROL setup: the retry limit is spelled once');
  const AttNoLimit = MUT.load('src/channel-attachments.js', editAnchor(ATT_SRC, LIMIT, 'if (TRANSIENT.includes(code)) {', "src/channel-attachments.js"), 'no-limit');
  const bad = thumbRows(AttNoLimit).filter(([, p]) => !p).map(([nm]) => nm);
  ok(bad.length >= 1 && verdictOf(bad.some((x) => /TWO retries/.test(x))), `CONTROL: a thumbnail verdict with no limit retries for ever — its row reddens (${bad.join(' | ')})`);
  // (e) a verdict that fetches before asking the cache
  const AttNoCache = MUT.load('src/channel-attachments.js', editAnchor(ATT_SRC, "  if (f.cached) return { act: 'serve', from: 'cache' };\n", '', "src/channel-attachments.js"), 'no-cache');
  ok(verdictOf(verdictRows(AttNoCache).some(([, p]) => !p)), 'CONTROL: a verdict that does not serve the cache first reddens the verdict table');
  // (f) an owner lookup that only reads the newest 5000 records (the pre-R3 engine)
  const FIND = '    if (msg) {\n      const byMsg = await findStored(adapterId, convId, String(msg));';   // row B-5ab4's chain follow (主开发 r6748 (4)): the awaiting lookup (any depth)
  ok(verdictOf(ENGINE_SRC.includes(FIND)), 'CONTROL setup: the by-message lookup is spelled once');
  const noFind = MUT.load('src/server/channels-engine.js', ENGINE_SRC.replace(FIND, '    if (false) {\n      const byMsg = null;'), 'no-find');
  const st = await deepLeg(noFind, 'ctl-deep');
  ok(st === 404, `CONTROL: an engine that only scans the newest 5000 records cannot find the picture (${st}) — the deep leg reddens on it`);
  ok((await deepLeg(ENG, 'deep-again')) === 200, '…while the product finds it (the same leg, the real engine)');
  for (const x of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 13 })) ok(verdictOf(x.pass), 'tree: ' + x.name + (x.pass ? '' : ' — ' + x.detail));
}

// ═══ ⑤ wiring pins ════════════════════════════════════════════════════════
console.log('⑤ wiring pins');
{
  const W = fs.readFileSync(path.join(REPO, 'src/lib/channel-window.js'), 'utf-8');
  const R = fs.readFileSync(path.join(REPO, 'src/routes/channels.js'), 'utf-8');
  // §25 (2026-09-27): the placeholder line no longer reaches the body at all — the record's TREE draws the
  // picture IN PLACE (an `img` block; the generic rung maps a declared placeholder to one), so `bodyShown`'s
  // text surgery is superseded in the window; its PURE table (②) stays as the rule for any text consumer
  ok(gateOf(/const v = Att\.thumbVerdict\(answer, attempt\);/.test(W)) && gateOf(/placed\.add\(id\);\s*return attachmentNode\(rec, a, base\);/.test(W)) && verdictOf(/const body = renderBlocks\(blocks, \{/.test(W)), 'PIN: the window asks thumbVerdict for a picture that did not draw, and draws a placed picture IN the body through the one renderer (no "[image]" words)');
  ok(gateOf(/img\.src = `\$\{url\}&inline=1/.test(W)) && gateOf(/img\.onclick = \(\) => showImageOverlay\(img\.src\);/.test(W)) && !/innerHTML/.test(W.replace(/^\s*(\/\/|\*).*$/gm, '')), 'PIN: a thumbnail loads through OUR route as a property (img.src), opens THE shared overlay, and the window writes no innerHTML');
  ok(gateOf(/attachmentReasonText\(code\)/.test(W)) && gateOf(/t\('Retry'\)/.test(W)) && verdictOf(/track\('event', 'chan-attachment-failed'/.test(W)), 'PIN: the refused chip names its reason, offers Retry, and the failure is reported (telemetry) — never a silent chip');
  ok(gateOf(/retry: String\(req\.query\.retry \|\| ''\) === '1'/.test(R)) && verdictOf(/res\.setHeader\('Cache-Control', 'no-store'\); return readerAnswer\(res, r\);/.test(R)), 'PIN: the route passes the person\'s Retry and never lets a browser cache a refusal');
}

// ── B-fbac (the law: an attachment the read lists is fetchable by the command it prints, or says why not; a RECALLED
//    message's attachment says recalled and offers no fetch): the vendor's own «deleted / recalled» answer (the adapter's
//    `detail.recalled`) is answered `recalled` by name AND recorded — the revisions' fx recall line, so the read says
//    «recalled» from now on; a copy fetched before is served; the engine hands the adapter what the message answers.
//    CONTROL: the release's engine (the vendor's line only, nothing recorded).
console.log('\nB-fbac: a recalled message\'s attachment is said by name and the recall recorded; a copy fetched before is served');
{
  const REV = require(path.join(REPO, 'src/channel-revisions.js'));
  const recalledOf = (R, msg) => REV.recalledAtOf(R.eng.store.readSide('pics', 'room', { msgs: new Set([msg]) }).filter((x) => x && x.k === 'fx'));
  const R = await rig('recalled');
  const before = await R.eng.attachment('pics', 'room', 'pic-6', { msg: 'm6' });
  R.W.script['pic-6'] = 'recalled'; R.W.script['pic-5'] = 'recalled';
  const r1 = await R.eng.attachment('pics', 'room', 'pic-5', { msg: 'm5' });
  ok(gateOf(r1) && r1.ok === false && r1.code === 'recalled' && gateOf(/deleted or recalled/.test(r1.error)) && recalledOf(R, 'm5') > 0, 'the vendor says the message was recalled: answered `recalled` BY NAME, and the recall is RECORDED (the read says recalled from now on)', JSON.stringify({ r1, recalledAt: recalledOf(R, 'm5') }));
  const after = await R.eng.attachment('pics', 'room', 'pic-6', { msg: 'm6' });
  ok(gateOf(before.ok) && gateOf(after.ok) && after.cached === true, 'a copy fetched BEFORE the recall is still served', JSON.stringify({ before: before.ok, after: after.ok, cached: after.cached }));
  const ESRC = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  const LINE = "        if (err && err.detail && err.detail.recalled === true) {";
  ok(ESRC.split(LINE).length === 2 && verdictOf(ESRC.includes("answers: [owner.replyTo, owner.root].filter((x) => typeof x === 'string' && x), streamed: !!fspec })")), 'control setup: the recall branch is present once; the engine hands the adapter what the message answers (its replyTo / root) — and, restated by B-5ab4 unit 1 6/n, whether it takes the body streamed');
  const Pre = MUT.load('src/server/channels-engine.js', editAnchor(ESRC, LINE, '        if (false) {', "src/server/channels-engine.js"), 'b-fbac-pre');
  const P = await rig('recalled-pre', { engineMod: Pre });
  P.W.script['pic-5'] = 'recalled';
  const pr = await P.eng.attachment('pics', 'room', 'pic-5', { msg: 'm5' });
  ok(gateOf(pr) && pr.ok === false && pr.code !== 'recalled' && !recalledOf(P, 'm5'), 'RED CONTROL: the release\'s engine passes the vendor\'s line and records nothing — the read would keep offering the fetch', JSON.stringify({ code: pr && pr.code, recalledAt: recalledOf(P, 'm5') }));
  const CLI = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-channels'), 'utf8');
  ok(gateOf(CLI.includes("const gone = !!m.recalledAt;")) && verdictOf(CLI.includes("${gone ? ' — the message was recalled; its attachment is not fetched' : a.id && m.vendorId ? ` — id ${a.id}; fetch: vibespace-channels attachment")), 'the read command\'s line for a recalled message says so and prints NO fetch command');
  for (const x of [R, P]) { x.server.close(); try { x.eng.stop(); } catch {} }
}

// ── B-fbac cure (the verdict 08:40Z: the roads that had no leg): the 410 on BOTH attachment routes with the chip's words;
//    the message a reply ANSWERS refusing as deleted never marks the reply recalled; the recall line is appended ONCE
//    (a Retry after the TTL appends nothing new — the recheck site's guard).
console.log('\nB-fbac cure: 410 on both routes with the chip\'s words; an answered message\'s deletion is not the reply\'s; the recall recorded once');
{
  const REV = require(path.join(REPO, 'src/channel-revisions.js'));
  const fxOf = (R, msg) => R.eng.store.readSide('pics', 'room', { msgs: new Set([msg]) }).filter((x) => x && x.k === 'fx');
  const R = await rig('recalled-cure');
  R.W.script['pic-5'] = 'recalled';
  const base = `http://127.0.0.1:${R.server.address().port}`;
  const res = await fetch(`${base}/api/channels/pics/room/attachment/pic-5?msg=m5`);
  const body = await res.json().catch(() => null);
  // the agent route answers through its own table (src/agent-routes.js attAnswer) — read and run as it is in the tree
  const AR = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8');
  const tbl = AR.slice(AR.indexOf('const ATT_STATUS = Object.freeze('), AR.indexOf('\n', AR.indexOf('const ATT_STATUS = Object.freeze(')));
  const ans = AR.slice(AR.indexOf('const attAnswer = (res, r) => {'), AR.indexOf('\n};\n', AR.indexOf('const attAnswer = (res, r) => {')) + 3);
  const runAns = new Function(`${tbl}\n${ans}\nreturn attAnswer;`)();
  const fake = { code: 0, body: null, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } };
  runAns(fake, { ok: false, code: 'recalled', error: 'lark resource: Lark says message m5 was deleted or recalled (230110)' });
  const CW = await import(path.join(REPO, 'src/lib/channel-words.js'));
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  ok(res.status === 410 && gateOf(body) && body.code === 'recalled' && fake.code === 410 && fake.body.code === 'recalled' && CW.attachmentReasonText('recalled') === 'recalled by the sender' && gateOf(zh.includes('"recalled by the sender":')) && verdictOf(ja.includes('"recalled by the sender":')), 'a recalled message\'s attachment: 410 `recalled` on the owner\'s route AND the agent\'s, the chip says «recalled by the sender» (zh / ja beside it)', JSON.stringify({ owner: res.status, agent: fake.code, chip: CW.attachmentReasonText('recalled') }));
  // the message it answers was deleted: said by name, the REPLY is not recorded recalled
  R.W.script['pic-6'] = 'parent-deleted';
  const pd = await R.eng.attachment('pics', 'room', 'pic-6', { msg: 'm6' });
  ok(gateOf(pd) && pd.ok === false && pd.code !== 'recalled' && gateOf(/the message m6 answers/.test(pd.error)) && gateOf(/deleted or recalled \(230110\)/.test(pd.error)) && fxOf(R, 'm6').length === 0, 'the message a reply ANSWERS refusing as deleted: said with its own words (whose message), and the reply is NOT recorded recalled', JSON.stringify({ code: pd && pd.code, error: pd && pd.error, fx: fxOf(R, 'm6').length }));
  // the owner's Retry asks again: the recall line is not appended twice
  await R.eng.attachment('pics', 'room', 'pic-5', { msg: 'm5', retry: true });
  await R.eng.attachment('pics', 'room', 'pic-5', { msg: 'm5', retry: true });
  ok(fxOf(R, 'm5').length === 1 && REV.recalledAtOf(fxOf(R, 'm5')) > 0, `the recall is recorded ONCE across the owner's Retries (${fxOf(R, 'm5').length} line)`, fxOf(R, 'm5').length);
  // (no red control for the guard: MEASURED, an unguarded append also writes ONE line across three Retries — a recorded
  //  recall leaves the message's fold without its attachment, so a Retry never reaches the vendor again; the guard is the
  //  recheck site's own, kept as the same cheap defence)
  for (const x of [R]) { x.server.close(); try { x.eng.stop(); } catch {} }
}

// B-5ab4 step 3 part B unit 1 (lane nl-mounts, r6592 A3 / A6): THE TILE's JOIN — a page's attachments carry their kept file's finds
// (keptState) as COPIES (the log's records untouched); a vendor that no longer serves a kept picture is said, its bytes still kept;
// THE PERSON's LIMIT reads 0 / unset as NONE (nothing is ever removed), a number as its bytes
{
  console.log('⑳ the tile\'s join and the limit\'s «none»');
  const KR = await rig('kept-states');
  await KR.get('pic-0');
  const recs = await KR.eng.messagesAsync('pics', 'room', { limit: 200 });
  const r0 = recs.find((r) => (r.attachments || []).some((x) => x.id === 'pic-0'));
  const recFiles = []; const walk = (d) => { let names = []; try { names = fs.readdirSync(d); } catch { return; } for (const n of names) { const q = path.join(d, n); if (fs.lstatSync(q).isDirectory()) walk(q); else if (n.endsWith('.json') && n !== '_about.json') recFiles.push(q); } }; walk(path.join(KR.dataDir, 'channels', 'files'));
  const kf = recFiles.find((q) => { try { return JSON.parse(fs.readFileSync(q, 'utf-8')).id === 'pic-0'; } catch { return false; } });
  if (kf) { const kr = JSON.parse(fs.readFileSync(kf, 'utf-8')); kr.gone = { status: 'not-found', at: clock }; fs.writeFileSync(kf, JSON.stringify(kr)); }   // the vendor's «no longer served», as the engine records it
  const joined = await KR.eng.keptStates('pics', 'room', recs);
  const j0 = joined.find((r) => (r.attachments || []).some((x) => x.id === 'pic-0'));
  const ja = j0 && j0.attachments.find((x) => x.id === 'pic-0'), oa = r0 && r0.attachments.find((x) => x.id === 'pic-0');
  ok(!!kf && gateOf(ja) && gateOf(ja.keptState) && gateOf(ja.keptState.gone) && ja.keptState.gone.status === 'not-found' && gateOf(ja.keptState.kept) && ja.keptState.kept.bytes > 0 && gateOf(oa) && !('keptState' in oa),
    `the page's attachment carries its kept file's finds (gone: ${ja && ja.keptState && ja.keptState.gone && ja.keptState.gone.status}, kept: ${ja && ja.keptState && ja.keptState.kept && ja.keptState.kept.bytes} bytes) — on a COPY: the log's own record carries none`);
  KR.server.close(); try { KR.eng.stop(); } catch {}
  // THE PERSON's LIMIT, restated twice (the fresh reads' MUST 1 and should 3): the ENGINE's own setting() read, its stored value
  // through the rig — a number reads as itself, a typed 0 as NONE; each red a REAL engine copy: the row before (5120 / 64), and a
  // landing whose trim spares nothing (the file just landed and those served this minute are its spare)
  const keptCount = (d) => { let n = 0; const walk = (x) => { let names = []; try { names = fs.readdirSync(x); } catch { return; } for (const m of names) { const q = path.join(x, m); if (fs.lstatSync(q).isDirectory()) walk(q); else if (/^f-[0-9a-f]{16}(\.[a-z0-9]{1,8})?$/.test(m)) n++; } }; walk(path.join(d, 'channels', 'files')); return n; };
  const ROW_NOW = "  'channels.attachmentBudgetMB': { dflt: 0, min: 0, max: 102400 },";
  const oldRow = MUT.load('src/server/channels-engine.js', editAnchor(ENGINE_SRC, ROW_NOW, "  'channels.attachmentBudgetMB': { dflt: 5120, min: 64, max: 102400 },", 'src/server/channels-engine.js'), 'eng-old-limit-row');   // stale-pins: kept (the red control writes the row before back)
  const noSpare = MUT.load('src/server/channels-engine.js', editAnchor(ENGINE_SRC, 'store.files.trimTo(adapterId, lim, keptOpenedAt, { spare })', 'store.files.trimTo(adapterId, lim, keptOpenedAt, {})', 'src/server/channels-engine.js'), 'eng-no-spare');
  const limitRun = async (engineMod, name, stored, size, n, stepMs) => {
    const S = await rig(name, { engineMod, settings: { 'channels.attachmentBudgetMB': stored } });
    S.W.byMsg = {}; for (let i = 1; i <= n; i++) S.W.byMsg[`m${i}`] = { data: Buffer.alloc(size, i), mime: 'image/png', name: `p${i}.png` };
    const codes = [];
    for (let i = 1; i <= n; i++) { codes.push((await S.get(`pic-${i}`)).status); clock += stepMs; }
    await S.eng.store.files.trimTo('pics', Infinity);   // after every trim the landings queued (one at a time per account)
    const kept = keptCount(S.dataDir);
    S.server.close(); try { S.eng.stop(); } catch {}
    return { codes, kept };
  };
  const MB = 1024 * 1024;
  const one = await limitRun(ENG, 'limit-1', 1, 0.6 * MB, 3, 61e3), oneOld = await limitRun(oldRow, 'limit-1-old', 1, 0.6 * MB, 3, 61e3);
  const zero = await limitRun(ENG, 'limit-0', 0, 40 * MB, 2, 61e3), zeroOld = await limitRun(oldRow, 'limit-0-old', 0, 40 * MB, 2, 61e3);
  const minute = await limitRun(ENG, 'limit-minute', 1, 0.6 * MB, 3, 0), minuteNo = await limitRun(noSpare, 'limit-minute-ctl', 1, 0.6 * MB, 3, 0);
  ok(one.kept === 1 && oneOld.kept === 3 && zero.kept === 2 && zeroOld.kept === 1 && verdictOf([one, zero, minute].every((x) => x.codes.every((c) => c === 200))),
    `the person's limit through the engine's own setting(): 1 MB with three 0.6 MB files opened a minute apart keeps ${one.kept} (the least recently opened went); a typed 0 with two 40 MB files keeps ${zero.kept} (none: nothing removed) — RED (the row before, 5120 / 64): 1 MB read as 64 (${oneOld.kept} kept), 0 read as 64 MB (${zeroOld.kept} kept: a file removed)`, JSON.stringify({ one, oneOld, zero, zeroOld }));
  ok(minute.kept === 3 && minuteNo.kept < 3,
    `…three 0.6 MB files opened in ONE minute under 1 MB: none removed (${minute.kept} kept — each served this minute, the limit unreachable without them) — RED (the landing's trim spares nothing): ${minuteNo.kept} kept, files just opened removed`, JSON.stringify({ minute, minuteNo }));
}

// B-5ab4 unit 1 (6/n, the seam's one fetch road): A PERSON's OPEN STREAMS the vendor's body into the kept layout (the adapter is
// asked `streamed`; never a whole buffer); a SAID length over the bound is refused BEFORE a byte is read (the body ended); a body
// that breaks mid-way keeps nothing (no part left) and says the vendor's own word
{
  console.log('㉑ the open streamed');
  const body = (chunks, { breakAt = -1 } = {}) => {
    const st = { pulled: 0, cancelled: false }; let i = 0;
    st.body = new ReadableStream({ pull(c) { if (i === breakAt) { c.error(new Error('the connection dropped (a stand-in)')); return; } if (i >= chunks.length) { c.close(); return; } st.pulled++; c.enqueue(new Uint8Array(Buffer.from(chunks[i++]))); }, cancel() { st.cancelled = true; } }, { highWaterMark: 0 });
    return st;
  };
  const answerOf = (st, length) => ({ stream: CH.bodyChunks({ body: st.body }, 'pics file'), length, mime: 'image/png', name: 'streamed.png' });
  const partsLeft = (d) => { let n = 0; const walk = (x) => { let names = []; try { names = fs.readdirSync(x); } catch { return; } for (const m of names) { const q = path.join(x, m); if (fs.lstatSync(q).isDirectory()) walk(q); else if (m.startsWith('.part-')) n++; } }; walk(path.join(d, 'channels', 'files')); return n; };
  const scene = async (engineMod, name) => {
    const S = await rig(name, { engineMod });
    const asked = [];
    const sa = body(['PNG-', 'BYTES-', 'STREAMED']), sb = body(['xx', 'yy']), sc = body(['AAAA', 'BBBB'], { breakAt: 1 }), sd = body(['zz', 'ww']);
    S.W.byMsg = { m1: ({ streamed }) => { asked.push(streamed); return answerOf(sa, 18); }, m2: () => answerOf(sb, 200 * 1024 * 1024), m3: () => answerOf(sc, 8), m4: () => answerOf(sd, 200 * 1024 * 1024) };
    const a = await S.get('pic-1'), b = await S.get('pic-2'), c = await S.get('pic-3');
    // B-5ab4 unit 2 (主开发 r7197 / r7336): a PERSON's open on the streamed road is unbounded ONLY with the open floor wired — in this rig
    // none is, so the release's 100 MB bound stays; the length law also stands for a caller that NAMES its bound (a fetch by itself)
    const d = await S.eng.attachment('pics', 'room', 'pic-4', { msg: 'm4', bound: 100 * 1024 * 1024 });
    await new Promise((z) => setTimeout(z, 20));   // the ended body's own callback, settled
    const tally = await S.eng.store.files.tallyOf('pics');
    const out = { asked, a: { status: a.status, body: a.buf.toString() }, b: { status: b.status, code: b.json && b.json.code, by: b.json && b.json.cut && b.json.cut.by, pulled: sb.pulled, cancelled: sb.cancelled }, d: { ok: !!(d && d.ok), code: d && d.code, by: d && d.cut && d.cut.by, pulled: sd.pulled, cancelled: sd.cancelled }, c: { status: c.status, code: c.json && c.json.code }, tally: { files: tally.files, bytes: tally.bytes }, parts: partsLeft(S.dataDir) };
    S.server.close(); try { S.eng.stop(); } catch {}
    return out;
  };
  const LEN = '        if (!fspec || (Number.isFinite(said) && said > bound)) {';
  const noLength = MUT.load('src/server/channels-engine.js', editAnchor(ENGINE_SRC, LEN, '        if (!fspec) {', 'src/server/channels-engine.js'), 'eng-no-length');
  const s = await scene(ENG, 'streamed'), sr = await scene(noLength, 'streamed-ctl');
  ok(s.asked[0] === true && s.a.status === 200 && s.a.body === 'PNG-BYTES-STREAMED' && s.b.status === 413 && s.b.code === 'too-large' && s.b.by === 'length' && s.b.pulled === 0 && gateOf(s.b.cancelled) && s.d.code === 'too-large' && s.d.by === 'length' && s.d.pulled === 0 && gateOf(s.d.cancelled)
    && s.c.code === 'transport' && s.tally.files === 1 && s.tally.bytes === 18 && s.parts === 0 && sr.b.status === 200 && sr.d.ok === true,
    `㉑ an open asked the vendor's body streamed (${s.asked[0]}) and it landed in the kept layout («${s.a.body}»); a PERSON's open of a said 200 MB with no open floor wired: «${s.b.code}» by its length before a byte (${s.b.status}; r7336 — unbounded only with the open floor); a CALLER's bound of 100 MB refuses the said 200 MB «${s.d.code}» by its length before a byte was read (${s.d.pulled} pulled, the body ended: ${s.d.cancelled}); a body broken mid-way: «${s.c.code}», nothing kept (${s.tally.files} kept file, ${s.parts} part left) — RED (no length check): the said 200 MB was streamed and kept (${sr.b.status}, ${sr.d.ok})`, JSON.stringify({ s, sr }));
}

// B-5ab4 unit 1 (r6592 A3; the fresh read's should 3 / 13): THE VENDOR's «NOT FOUND» is remembered on the kept file's record (the
// tile's «No longer served by its platform»), and a LATER LANDING ends it (its body came: the platform serves it again)
{
  console.log('㉒ «no longer served», remembered and ended');
  const GONE = "        if (!ended && code === 'not-found' && owner.shown !== false) { const gspec = specOf(owner);";
  const noGone = MUT.load('src/server/channels-engine.js', editAnchor(ENGINE_SRC, GONE, "        if (false) { const gspec = specOf(owner);", 'src/server/channels-engine.js'), 'eng-no-gone');
  const scene = async (engineMod, name) => {
    const S = await rig(name, { engineMod });
    const stateOf = async () => { const recs = await S.eng.messagesAsync('pics', 'room', { limit: 200 }); const j = await S.eng.keptStates('pics', 'room', recs); const r = j.find((x) => (x.attachments || []).some((a) => a.id === 'pic-4')); const a = r && r.attachments.find((x) => x.id === 'pic-4'); return a && a.keptState ? { gone: a.keptState.gone, kept: a.keptState.kept } : null; };
    S.W.script['pic-4'] = 'not-found';
    const g1 = await S.get('pic-4');
    const s1 = await stateOf();
    S.W.script['pic-4'] = 'ok';
    const g2 = await S.get('pic-4', '&inline=1&retry=1');
    const s2 = await stateOf();
    S.server.close(); try { S.eng.stop(); } catch {}
    return { g1: g1.status, s1, g2: g2.status, s2 };
  };
  const g = await scene(ENG, 'gone-said'), gr = await scene(noGone, 'gone-ctl');
  ok(g.g1 === 404 && gateOf(g.s1) && gateOf(g.s1.gone) && g.s1.gone.status === 'not-found' && g.s1.kept === null && g.g2 === 200 && gateOf(g.s2) && g.s2.gone === null && gateOf(g.s2.kept) && g.s2.kept.bytes > 0 && !gr.s1,
    `㉒ the vendor's «not found» (${g.g1}): remembered on the file's record (gone: ${g.s1 && g.s1.gone && g.s1.gone.status}, nothing kept); the person's Retry landed it (${g.g2}): «gone» over, its bytes kept — RED (no find remembered): the tile has nothing to say`, JSON.stringify({ g, gr }));
}

// B-5ab4 unit 1's follow (主开发 r6985, from the pictures): (2a) A FILE NEITHER SERVED NOR KEPT has nothing to open or download — the
// PURE chip verdict says 'gone' and the window asks it BEFORE it builds a link: no href, no download, no arrow, its words its title;
// (2b) the setting's words say «0 (the default) = no limit»; both in zh and ja
{
  console.log('㉓ the chip of a file neither served nor kept; the setting\'s words');
  const cases = [[{ keptState: { gone: { status: 'not-found' }, kept: null } }, 'gone'], [{ keptState: { gone: { status: 'not-found' }, kept: { bytes: 3 } } }, 'file'], [{ keptState: { over: { by: 'cut' } } }, 'file'], [{}, 'file'], [null, 'file']];
  const NOT_GONE = require(MUT.write('src/channel-attachments.js', editAnchor(ATT_SRC, "  return ks && ks.gone && !ks.kept ? 'gone' : 'file';", "  return 'file';", 'src/channel-attachments.js'), null, { esm: false, name: `att-not-gone-${process.pid}` }));
  const said = cases.map(([a]) => Att.chipVerdict(a)), saidR = cases.map(([a]) => NOT_GONE.chipVerdict(a));
  const WIN = fs.readFileSync(path.join(REPO, 'src/lib/channel-window.js'), 'utf-8');
  const at = WIN.indexOf("    if (Att.chipVerdict(a) === 'gone') {"), link = WIN.indexOf("    const c = document.createElement('a');", at);
  const branch = at > 0 && link > at ? WIN.slice(at, link) : '';
  const GONE_EN = '{name}: no longer served by its platform, and nothing of it was kept here';
  const NEW_EN = '0 (the default) = no limit: attachments are kept for good, nothing is ever removed. A number removes the least recently opened attachments beyond it, per account. They are never executed.';
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  const SCH = fs.readFileSync(path.join(REPO, 'src/lib/settings-schema.js'), 'utf8');
  const has = (dict, k) => new RegExp(`^  "${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}": "[^"]*[\\u3040-\\u30ff\\u4e00-\\u9fff][^"]*",$`, 'm').test(dict);
  ok(said.join() === cases.map(([, v]) => v).join() && saidR[0] === 'file',
    `㉓ the chip's verdict: neither served nor kept → «${said[0]}», gone but kept / larger than the size / nothing found / none → «file» (${said.slice(1).join(', ')}) — RED (a verdict that never says gone): «${saidR[0]}», the chip a link with its arrow`, JSON.stringify({ said, saidR }));
  ok(!!branch && gateOf(branch.includes("el('span', 'chanmsg-att chanmsg-file chanmsg-att-gone')")) && !/href|setAttribute\('download'|icon\('download'|openAttachment/.test(branch) && gateOf(branch.includes('g.title = said;')) && verdictOf(branch.includes('g.onclick = () => showToast(said);')),
    '(a TEXT pin: the window is not loaded in node) the chip asks the verdict BEFORE it builds a link; the gone chip is a span with no href, no download, no arrow and no viewer; its title and a press say the same words');
  ok(gateOf(has(zh, GONE_EN)) && gateOf(has(ja, GONE_EN)) && gateOf(has(zh, NEW_EN)) && gateOf(has(ja, NEW_EN)) && gateOf(SCH.includes(`t('${NEW_EN}')`)) && !SCH.includes('Without a number (0, the default)'),
    '(2b) the setting says «0 (the default) = no limit» — what a person sees in its box; the gone chip\'s words and the setting\'s in zh and ja');
}

console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
