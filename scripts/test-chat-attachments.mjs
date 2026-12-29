// A PICTURE A MESSAGE SHOWED IS READ FROM THE RECORD IT CAME IN; A FILE A PERSON DROPPED LIVES WITH THE CONVERSATION
// (lane chat-attachments-persist, the cut — 主开发 2026-11-13 08:54Z: «the record is the store»). In-process, a scratch
// HOME (set before any src module loads: the harnesses' locate and the transcript worker read it), invented bytes:
//   ① THE PLACE at the record (the normalizers, PURE): Claude {tx, agent?, key = uuid, n in document order}; the LIVE
//      stream's record and its transcript line give the SAME place (law 7: scripts/fixtures/claude-cli/2.1.322-picture-
//      records.json, the real CLI against a loopback mock), a sub-agent's included; Codex {b: codex, tx, key = call_id, n}
//   ② THE READER (src/transcript-picture.js, SHARED): the base64 span of the n-th picture; gone / shortened / rescued /
//      no-bytes / compressed by name; the INDEX extended (never rebuilt) when the file only grew, rebuilt when it was
//      replaced or shrank, INDEX_MAX held (the least recently asked goes); a line longer than a read chunk; strings that
//      hold the marker or escaped quotes
//   ③ THE ROUTE (law 1) through the REAL transcript service and the REAL transcript worker: found only through the hub's
//      knowledge (the harness's locate; a sub-agent file AMONG the conversation's own); a bearer refused by name; the type
//      from an OWN entry of the closed table; nosniff, private + immutable, ETag / 304; 400 / 404 / 410 by name
//   ④ THE DEVICE (law 2): an agent whose hello-ack lacks `transcript-picture` is NEVER asked (409 old-agent); one that has
//      it answers through the same reader (its bytes served); the hub's half of the parity (test-transcript-parity runs
//      the real agent)
//   ⑤ THE INDEX'S COST (law 3): a cold pass, a warm read, an extension that reads only what was appended, the memory of
//      one index — measured and printed; the deadline answers `finding` + retryMs (the view says it and asks again)
//   ⑥ MANY AT ONCE (law 4): at most MAX_AT_ONCE readings run; a request whose page closed leaves the queue; the decode is
//      streamed block by block from the file's byte range
//   ⑦ FILES A PERSON DROPPED (law 5): the upload road (temporary cwd ⇒ <hub conversation id>/files/), never overwriting
//      (a name taken, two at once), stray temps removed at start (only old ones), the usage, the conversations that no
//      longer exist and the Remove door that acts only on what it named; the Antigravity wrapper's own write
//   ⑧ THE WORDS + THE DELETION LIST (law 6): what is covered, nothing about a bound; every name d41dc0496's store had is gone
//   ⑨ THE VIEW: the record URL (never a path), the error delegate's one swap and its words, the [Image source] note
//   ⑩ THE SYNC-FS GUARD + RED CONTROLS: a reader that re-reads from the start, a route with no limit — each red here
// Run: node scripts/test-chat-attachments.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOME = scratch('cap-home'); fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME; os.homedir = () => HOME;   // BEFORE any src module: the harnesses' locate, the codex sessions dir
const require = createRequire(import.meta.url);
const T0 = performance.now();
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 900) : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const leg = async (name, fn) => { let r; try { r = await fn(); } catch (e) { r = { ok: false, extra: 'threw: ' + String((e && e.stack) || e).slice(0, 500) }; } ok(r === true || !!(r && r.ok), name, r && r.extra); };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const quiet = { log() {}, warn() {}, error() {} };
const PNG = (n = 0, pad = 0) => Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), crypto.createHash('sha256').update('pic-' + n).digest(), Buffer.alloc(pad, n & 255)]);   // invented bytes
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── the fixture: one Claude conversation (main file + a sub-agent's), one Codex rollout ──
const TX = '5a5a5a5a-1111-4222-8333-944444444444', AG = 'a1b2c3d4e5f60718', CTX = '0198a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';
const U = (i) => `aaaaaaaa-0000-4000-8000-${String(i).padStart(12, '0')}`;
const img = (p, mt = 'image/png') => ({ type: 'image', source: { type: 'base64', media_type: mt, data: p.toString('base64') } });
const userRec = (uuid, blocks, extra = {}) => JSON.stringify({ parentUuid: null, isSidechain: false, userType: 'external', cwd: '/w/proj', sessionId: TX, version: '2.1.322', type: 'user', message: { role: 'user', content: blocks }, uuid, timestamp: '2026-11-13T00:00:00.000Z', ...extra });
const tr = (tu, content) => ({ type: 'tool_result', tool_use_id: tu, content });
const PROJ = path.join(HOME, '.claude', 'projects', '-w-proj'); fs.mkdirSync(path.join(PROJ, TX, 'subagents'), { recursive: true });
const MAIN = path.join(PROJ, `${TX}.jsonl`);
const LINES = [
  JSON.stringify({ type: 'summary', summary: 'a text that says "type":"image" and \\"quotes\\"', leafUuid: U(99) }),
  userRec(U(1), [tr('tu1', [img(PNG(1))])]),
  userRec(U(2), [tr('tu2', [{ type: 'text', text: 'two "type":"image" pictures \\" next' }, img(PNG(2))]), tr('tu3', [img(PNG(3)), img(PNG(4), 'image/jpeg')])]),
  userRec(U(3), [{ type: 'text', text: '[rescued 2026-11-13: an oversized 2MB record was removed from this message — it broke resume and the history view]' }]),
  userRec(U(4), [tr('tu4', [img(PNG(5), 'constructor'), img(PNG(6), 'image/svg+xml'), img(PNG(7), '__proto__')])]),
  userRec(U(5), [tr('tu5', [{ type: 'image', source: { type: 'url', url: 'https://x.test/a.png' } }])]),
];
fs.writeFileSync(MAIN, LINES.join('\n') + '\n');
const SUB = path.join(PROJ, TX, 'subagents', `agent-${AG}.jsonl`);
const WAG = 'b2c3d4e5f6a70819';   // a WORKFLOW's agent: <session>/subagents/workflows/wf_<run>/agent-<id>.jsonl (the layout /api/subagent-messages reads)
fs.mkdirSync(path.join(PROJ, TX, 'subagents', 'workflows', 'wf_run1'), { recursive: true });
fs.writeFileSync(SUB, userRec(U(6), [tr('tu6', [img(PNG(8))])], { isSidechain: true, agentId: AG }) + '\n');
fs.writeFileSync(path.join(PROJ, TX, 'subagents', 'workflows', 'wf_run1', `agent-${WAG}.jsonl`), userRec(U(10), [tr('tu10', [img(PNG(13))])], { isSidechain: true, agentId: WAG }) + '\n');
const CODEX_DIR = path.join(HOME, '.codex', 'sessions', '2026', '11', '13'); fs.mkdirSync(CODEX_DIR, { recursive: true });
fs.writeFileSync(path.join(CODEX_DIR, `rollout-2026-11-13T00-00-00-${CTX}.jsonl`), [
  JSON.stringify({ timestamp: '2026-11-13T00:00:00Z', type: 'session_meta', payload: { id: CTX, cwd: '/w/proj' } }),
  JSON.stringify({ timestamp: '2026-11-13T00:00:01Z', type: 'response_item', payload: { type: 'function_call_output', call_id: 'call_pic1', output: [{ type: 'input_image', image_url: 'data:image/png;base64,' + PNG(9).toString('base64') }] } }),
].join('\n') + '\n');
const ZTX = '0198a1b2-c3d4-7e5f-8a9b-00000000dead';
fs.writeFileSync(path.join(CODEX_DIR, `rollout-2026-11-13T00-00-00-${ZTX}.jsonl.zst`), Buffer.from([0x28, 0xb5, 0x2f, 0xfd, 0, 0]));

const TP = require(path.join(REPO, 'src/transcript-picture.js'));
const MMmod = require(path.join(REPO, 'src/message-manager.js'));
const { MessageManager } = MMmod;
const placesOf = (mm) => [...JSON.stringify([...mm.messageIndex.values()]).matchAll(/"place":(\{[^}]*\})/g)].map((m) => JSON.parse(m[1]));

console.log('① the place at the record');
{
  const mm = new MessageManager('cw-hub-1');
  mm.convertHistory([
    { type: 'assistant', uuid: 'a2', sessionId: TX, message: { role: 'assistant', id: 'm2', content: [{ type: 'tool_use', id: 'tu2', name: 'Read', input: { file_path: '/tmp/a.png' } }, { type: 'tool_use', id: 'tu3', name: 'Read', input: { file_path: '/tmp/b.png' } }] } },
    JSON.parse(LINES[2]),
  ]);
  const p = placesOf(mm);
  ok(p.length === 3 && gateOf(p.every((x) => x.b === 'claude' && x.tx === TX && x.key === U(2))) && p.map((x) => x.n).join() === '0,1,2',
    'a record\'s pictures carry {b, tx, key = the record\'s uuid, n} — n in DOCUMENT order across its tool results (the order the reader counts)', p);
  const F = JSON.parse(read('scripts/fixtures/claude-cli/2.1.322-picture-records.json'));
  const live = F.live.map((r) => ({ uuid: r.uuid, tx: r.session_id, agent: r.agent_id || null }));
  const disk = F.disk.map((d) => ({ uuid: d.record.uuid, tx: d.record.sessionId, agent: d.record.agentId || null, sub: /\/subagents\/agent-[0-9a-f]+\.jsonl$/.test(d.file) }));
  ok(F.cli === '2.1.322' && live.length === 2 && gateOf(live.every((l) => disk.some((d) => d.uuid === l.uuid && d.tx === l.tx && d.agent === l.agent))) && verdictOf(disk.some((d) => d.sub && d.agent && F.disk.find((x) => x.record.uuid === d.uuid).file.endsWith(`agent-${d.agent}.jsonl`))),
    'LAW 7 (measured on the real 2.1.322): the live stream\'s user record carries the SAME uuid and transcript id as its transcript line — a sub-agent\'s too (agent_id live = agentId on disk = its file\'s name): a live card has its place at once', { live, disk });
  const fromLive = MMmod.pictureBaseOf(F.live.find((r) => r.agent_id)), fromDisk = MMmod.pictureBaseOf(F.disk.find((d) => d.record.agentId).record);
  ok(JSON.stringify(fromLive) === JSON.stringify(fromDisk) && gateOf(fromLive.agent) && verdictOf(fromLive.key), 'the normalizer\'s place from the live record = from its transcript line (the same {tx, agent, key})', { fromLive, fromDisk });
  ok(MMmod.pictureBaseOf({ type: 'user', uuid: U(1) }) === null && MMmod.pictureBaseOf({ type: 'user', sessionId: TX }) === null && MMmod.pictureBaseOf({ type: 'user', uuid: U(1) }, TX)?.tx === TX && MMmod.pictureBaseOf({ sessionId: '../x', uuid: U(1) }) === null,
    'no transcript id or no uuid ⇒ no place (a reader that knows its transcript lends its id); an id that is not one ⇒ none');
  const CMM = require(path.join(REPO, 'src/codex-message-manager.js'));
  const Ctor = CMM.CodexMessageManager || CMM.default || CMM;
  const cm = new Ctor('cw-hub-c', { threadId: CTX });
  cm.convertHistory([
    { timestamp: 't', type: 'response_item', payload: { type: 'function_call', name: 'view_image', call_id: 'call_pic1', arguments: '{"path":"/tmp/c.png"}' } },
    { timestamp: 't', type: 'response_item', payload: { type: 'function_call_output', call_id: 'call_pic1', output: [{ type: 'input_image', image_url: 'data:image/png;base64,' + PNG(9).toString('base64') }] } },
  ]);
  const cp = placesOf(cm);
  ok(cp.length === 1 && cp[0].b === 'codex' && cp[0].tx === CTX && cp[0].key === 'call_pic1' && cp[0].n === 0, 'a Codex view_image picture carries {b: codex, tx = the rollout, key = its call_id, n}', cp);
}

console.log('② the reader — from the record, by its place');
{
  const R = TP.create();
  const a = await R.find({ fp: MAIN, backend: 'claude', key: U(2), n: 2 });
  const buf = fs.readFileSync(MAIN);
  ok(gateOf(a.ok) && gateOf(Buffer.from(buf.toString('latin1', a.start, a.end), 'base64').equals(PNG(4))) && a.mediaType === 'image/jpeg', 'the n-th picture\'s base64 span is found in the record (a text block holding the marker and escaped quotes is skipped as a string)', a);
  const gone = await Promise.all([R.find({ fp: MAIN, backend: 'claude', key: U(2), n: 3 }), R.find({ fp: MAIN, backend: 'claude', key: U(3), n: 0 }), R.find({ fp: MAIN, backend: 'claude', key: U(98), n: 0 }), R.find({ fp: MAIN, backend: 'claude', key: U(5), n: 0 }), R.find({ fp: path.join(CODEX_DIR, `rollout-2026-11-13T00-00-00-${ZTX}.jsonl.zst`), backend: 'codex', key: 'call_x', n: 0 })]);
  ok(gone.map((g) => g.gone).join() === 'shortened,rescued,missing,no-bytes,compressed', 'gone BY NAME: a record with fewer pictures, one the owner\'s rescue stubbed, one not in the file, a picture block without bytes, a compressed rollout', gone);
  const bad = await Promise.all([R.find({ fp: MAIN, backend: 'claude', key: '../x', n: 0 }), R.find({ fp: MAIN, backend: 'claude', key: U(1), n: -1 }), R.find({ fp: MAIN, backend: 'nope', key: U(1), n: 0 })]);
  ok(verdictOf(bad.every((g) => g.gone === 'missing')), 'a key that is not one, a bad ordinal, an unknown harness ⇒ nothing read');
  const d = scratch('cap-grow'); fs.mkdirSync(d, { recursive: true });
  const fp = path.join(d, 't.jsonl'); fs.writeFileSync(fp, LINES.slice(0, 3).join('\n') + '\n');
  const G = TP.create({ chunk: 4096 });
  await G.find({ fp, backend: 'claude', key: U(1), n: 0 });
  const s1 = G.held(), size1 = fs.statSync(fp).size;
  const more = userRec(U(7), [tr('tu7', [img(PNG(10, 9000))])]) + '\n';   // longer than one read chunk
  fs.appendFileSync(fp, more);
  const g7 = await G.find({ fp, backend: 'claude', key: U(7), n: 0 });
  const s2 = G.held();
  ok(gateOf(g7.ok) && s1.passes === 1 && s2.passes === 1 && s2.extended === 1 && s2.rebuilt === 0 && s2.bytesScanned - s1.bytesScanned === Buffer.byteLength(more) && verdictOf(Buffer.from(fs.readFileSync(fp).toString('latin1', g7.start, g7.end), 'base64').equals(PNG(10, 9000))),
    'LAW 3: a file that only GREW is indexed from where it stopped (only the appended bytes are read — a line longer than a read chunk included), never again from the start', { s1, s2, size1 });
  fs.writeFileSync(fp + '.new', LINES.slice(0, 2).join('\n') + '\n'); fs.renameSync(fp + '.new', fp);   // the rescue's swap: another inode
  const g1 = await G.find({ fp, backend: 'claude', key: U(1), n: 0 }), g2 = await G.find({ fp, backend: 'claude', key: U(2), n: 0 });
  ok(gateOf(g1.ok) && g2.gone === 'missing' && G.held().rebuilt === 1, 'a REPLACED file (another inode, the rescue\'s swap) is indexed again — its records as they are now', G.held());
  fs.truncateSync(fp, 10);
  const g3 = await G.find({ fp, backend: 'claude', key: U(1), n: 0 });
  ok(g3.gone === 'missing' && G.held().rebuilt === 2, 'a file that SHRANK is indexed again');
  {   // the INDEX FAILS CLOSED: a line at a kept offset that now parses as ANOTHER record (an equal-length swap in place — the
      // same inode, the same size) is never served for this place
    const sw = path.join(d, 'swap.jsonl');
    const A = userRec('aaaaaaaa-0000-4000-8000-0000000000a1', [tr('ta', [img(PNG(50))])]), B = userRec('aaaaaaaa-0000-4000-8000-0000000000b2', [tr('tb', [img(PNG(51))])]);
    fs.writeFileSync(sw, A + '\n' + B + '\n');
    const SW = TP.create();
    const a1 = await SW.find({ fp: sw, backend: 'claude', key: 'aaaaaaaa-0000-4000-8000-0000000000a1', n: 0 });
    const fd = fs.openSync(sw, 'r+'); fs.writeSync(fd, Buffer.from(B + '\n' + A + '\n'), 0, undefined, 0); fs.closeSync(fd);   // the two lines swapped in place
    const a2 = await SW.find({ fp: sw, backend: 'claude', key: 'aaaaaaaa-0000-4000-8000-0000000000a1', n: 0 });
    const bytesAt = (r) => (r && r.ok ? Buffer.from(fs.readFileSync(sw).toString('latin1', r.start, r.end), 'base64') : null);
    ok(gateOf(a1.ok) && gateOf(a2.ok) && gateOf(bytesAt(a2).equals(PNG(50))) && a2.start !== a1.start, 'the index FAILS CLOSED: an equal-length swap in place (same inode, same size) is caught by the record\'s key — the place is found again, never another record\'s picture', { a1: a1.start, a2: a2.start });
  }
  const L = TP.create({ indexMax: 2 });
  const fps = [0, 1, 2].map((i) => { const f = path.join(d, `l${i}.jsonl`); fs.writeFileSync(f, LINES[1] + '\n'); return f; });
  for (const f of fps) await L.find({ fp: f, backend: 'claude', key: U(1), n: 0 });
  ok(L.held().files === 2 && TP.INDEX_MAX === 16, 'at most INDEX_MAX indexes are held (16; here 2) — the least recently asked goes', L.held());
}

console.log('③ the route — found only through what the hub knows');
const express = require('express');
const CA = require(path.join(REPO, 'src/server/chat-attachments.js'));
const { createTranscriptService } = require(path.join(REPO, 'src/transcript-service.js'));
const ROUTES = require(path.join(REPO, 'src/routes/chat-attachments.js'));
const devCalls = [];
const fakeHosts = {
  get: (h) => (h === 'mac-old' || h === 'mac-new' ? { id: h } : null),
  deviceBounded: async (h) => ({
    connect: async () => ({ info: { capabilities: h === 'mac-new' ? ['transcript-op', 'transcript-picture'] : ['transcript-op'] } }),
    transcriptOp: async (method, ref, params) => { devCalls.push({ h, method, ref, params }); return method === 'picture' ? { ok: true, mediaType: 'image/png', b64: PNG(11).toString('base64') } : null; },
  }),
};
const svc = createTranscriptService({ activeSessions: new Map(), createSessionMessages: null, hosts: fakeHosts });
const filesRoot = scratch('cap-files'); fs.mkdirSync(filesRoot, { recursive: true });
const known = new Set(['cw-known-1']);
const store = CA.create({ root: filesRoot, knownIds: async () => known, log: quiet });
const serve = async (opts) => { const app = express(); app.use(express.json()); const api = ROUTES.registerChatAttachmentRoutes(app, opts); const srv = app.listen(0, '127.0.0.1'); await new Promise((r) => srv.once('listening', r)); return { base: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close(), api }; };
const S1 = await serve({ store, transcripts: svc, hostKnown: (h) => !!fakeHosts.get(h) });
const get = async (u, h = {}) => { const r = await fetch(S1.base + u, { headers: h }); const b = Buffer.from(await r.arrayBuffer()); let j = null; try { j = JSON.parse(b.toString()); } catch { } return { s: r.status, t: r.headers.get('content-type'), n: r.headers.get('x-content-type-options'), c: r.headers.get('cache-control'), e: r.headers.get('etag'), b, j }; };
{
  const a = await get(`/api/chat-picture/${TX}/${U(2)}/1`);
  ok(a.s === 200 && a.t === 'image/png' && a.n === 'nosniff' && gateOf(/private/.test(a.c || '')) && gateOf(/immutable/.test(a.c || '')) && gateOf(/^"[0-9a-f]{27}"$/.test(a.e || '')) && verdictOf(a.b.equals(PNG(3))),
    'a picture is read from its record through the hub\'s own locate (no path, no cwd from the page): its type, nosniff, private + immutable, an ETag', { s: a.s, t: a.t, c: a.c, e: a.e, j: a.j });
  const nm = await get(`/api/chat-picture/${TX}/${U(2)}/1`, { 'If-None-Match': a.e });
  ok(nm.s === 304 && nm.b.length === 0, 'the validator answers 304 (a record\'s bytes never change)');
  const sub = await get(`/api/chat-picture/${TX}/${U(6)}/0?agent=${AG}`), notAmong = await get(`/api/chat-picture/${TX}/${U(6)}/0?agent=ffffffffffffffff`), noAgent = await get(`/api/chat-picture/${TX}/${U(6)}/0`);
  ok(sub.s === 200 && gateOf(sub.b.equals(PNG(8))) && notAmong.s === 404 && notAmong.j?.code === 'unknown' && noAgent.s === 410, 'a sub-agent\'s picture: its file only when it is AMONG the conversation\'s own sub-agent files — another id answers 404 unknown', [sub.s, notAmong.s, noAgent.s]);
  const wf = await get(`/api/chat-picture/${TX}/${U(10)}/0?agent=${WAG}`);
  ok(wf.s === 200 && verdictOf(wf.b.equals(PNG(13))), 'a WORKFLOW agent\'s picture: its file under <session>/subagents/workflows/wf_<run>/ is among the conversation\'s own (the reader\'s minor: it answered 404 «not on this machine»)', { s: wf.s, j: wf.j });
  const cx = await get(`/api/chat-picture/${CTX}/call_pic1/0?b=codex`);
  ok(cx.s === 200 && verdictOf(cx.b.equals(PNG(9))), 'a Codex picture from its rollout (the codex harness\'s own locate, the output\'s call_id)', { s: cx.s, j: cx.j });
  const unk = await get(`/api/chat-picture/bbbbbbbb-0000-4000-8000-000000000000/${U(1)}/0`);
  const bad = await Promise.all([`/api/chat-picture/..%2F..%2Fetc/${U(1)}/0`, `/api/chat-picture/${TX}/a%2Fb/0`, `/api/chat-picture/${TX}/${U(1)}/x`, `/api/chat-picture/${TX}/${U(1)}/0?agent=..%2Fx`, `/api/chat-picture/${TX}/${U(1)}/0?b=agy`, `/api/chat-picture/${TX}/${U(1)}/0?host=mac-nowhere`, `/api/chat-picture/${TX}/${U(1)}/99999`].map((u) => get(u)));
  ok(unk.s === 404 && unk.j?.code === 'unknown' && verdictOf(bad.every((x) => x.s === 400 && x.j?.code === 'bad_place')), 'a conversation the hub does not know ⇒ 404 unknown; a path, a slash, a bad ordinal / agent / harness / host ⇒ 400 bad_place', [unk.s, bad.map((x) => x.s)]);
  const g = await Promise.all([get(`/api/chat-picture/${TX}/${U(2)}/3`), get(`/api/chat-picture/${TX}/${U(3)}/0`), get(`/api/chat-picture/${TX}/${U(97)}/0`), get(`/api/chat-picture/${ZTX}/call_x/0?b=codex`)]);
  ok(gateOf(g.every((x) => x.s === 410 && x.j?.code === 'gone')) && g.map((x) => x.j.why).join() === 'shortened,rescued,missing,compressed', 'a record gone / shortened / stubbed by the rescue / compressed ⇒ 410 `gone` with why (the view says it — never a broken picture)', g.map((x) => [x.s, x.j]));
  const types = await Promise.all([0, 1, 2].map((n) => get(`/api/chat-picture/${TX}/${U(4)}/${n}`)));
  ok(verdictOf(types.every((x) => x.s === 415 && x.j?.code === 'type')), 'the type only from an OWN entry of the closed table: «constructor», image/svg+xml, «__proto__» ⇒ 415, no bytes sent', types.map((x) => x.s));
  const bearer = await get(`/api/chat-picture/${TX}/${U(1)}/0`, { Authorization: 'Bearer ' + ['vsst', 'x'.repeat(20)].join('_') });
  ok(bearer.s === 403 && bearer.j?.code === 'bearer_refused' && verdictOf(/bearer token is refused/.test(bearer.j?.error || '')), 'a request carrying a bearer is refused BY NAME (the owner\'s cookie only)', bearer.j);
  const auth = read('src/auth.js') + read('src/door.js');   // the auth layer AND its door class (lifted out by B3a): a gone-check must read both
  ok(!/chat-picture|chat-attachments/.test(auth), 'auth.js (and its door class) opens no door for /api/chat-picture or /api/chat-attachments — an agent or job bearer never reaches them');
}

console.log('④ the device — never asked without its capability');
{
  devCalls.length = 0;
  const old = await get(`/api/chat-picture/${TX}/${U(1)}/0?host=mac-old`);
  ok(old.s === 409 && old.j?.code === 'old-agent' && devCalls.length === 0, 'an agent whose hello-ack does not name `transcript-picture` is NEVER asked (an unknown op would hang) ⇒ 409 old-agent (the card keeps today\'s road and says why)', { s: old.s, devCalls });
  const nw = await get(`/api/chat-picture/${TX}/${U(1)}/0?host=mac-new`);
  ok(nw.s === 200 && gateOf(nw.b.equals(PNG(11))) && devCalls.length === 1 && devCalls[0].method === 'picture' && devCalls[0].ref.sessionId === TX && devCalls[0].params.key === U(1) && devCalls[0].params.n === 0, 'an agent that names it answers through the same reader; its base64 is decoded block by block and served', devCalls);
  const ad = read('src/agentd/agentd.js');
  ok(gateOf(/capabilities: \['probe', 'transcript-op', 'transcript-picture',/.test(ad)) && verdictOf(/else if \(m === 'picture'\) result = await svc\.pictureHere\(ref,/.test(ad)), 'the agent names `transcript-picture` in its hello-ack and answers `picture` with the SHARED reader (the agent bundle changes — the cut signs it)');
  const here = await svc.pictureHere({ backend: 'claude', sessionId: TX }, { key: U(2), n: 1 });
  ok(gateOf(here.ok) && gateOf(Buffer.from(here.b64, 'base64').equals(PNG(3))) && here.mediaType === 'image/png', 'the device\'s answer (pictureHere) = the same bytes the hub serves for the same place (the parity suite proves it over a real agent)');
}

console.log('⑤ the index\'s cost — measured');
{
  const d = scratch('cap-cost'); fs.mkdirSync(d, { recursive: true });
  const fp = path.join(d, 'big.jsonl');
  const filler = JSON.stringify({ type: 'assistant', uuid: 'f', message: { role: 'assistant', content: [{ type: 'text', text: 'x'.repeat(4000) }] } }) + '\n';
  const fd = fs.openSync(fp, 'w'); const block = filler.repeat(64);   // ≈ 8 MB here; the 2 GB figures: the lane's measurement (report)
  for (let i = 0; i < 32; i++) { fs.writeSync(fd, block); if (i % 4 === 0) fs.writeSync(fd, userRec(U(1000 + i), [tr('tb' + i, [img(PNG(1000 + i, 200000))])]) + '\n'); }
  fs.closeSync(fd);
  const R = TP.create();
  let t = performance.now(); const c = await R.find({ fp, backend: 'claude', key: U(1028), n: 0 }); const cold = performance.now() - t;
  const h1 = R.held();   // 主开发 r12570: the reader's own counts after the cold read — the fact LAW 3 states, read, never timed
  t = performance.now(); const w = await R.find({ fp, backend: 'claude', key: U(1004), n: 0 }); const warm = performance.now() - t;
  const h = R.held(), size = fs.statSync(fp).size, mb = size / 1048576;
  console.log(`    measured: a ${mb.toFixed(0)} MB transcript — cold ${cold.toFixed(0)} ms (one pass), warm ${warm.toFixed(1)} ms, its index ${h.bytes} bytes for ${h.keys} picture lines`);
  // 主开发 r12570: the two times stay in the printed measure above and leave the assert — an order of two millisecond times on a shared
  // machine is no verdict (red on machine 1 at least four times on ranges that touch no picture index). The fact LAW 3 states is in the
  // reader's own counts: ONE pass over the whole file for the first picture, nothing rebuilt or extended, and the warm read made NO
  // second pass (not one byte more read). RED CONTROL 1 below (a reader that starts every pass from the beginning) stays the proof.
  ok(gateOf(c.ok) && gateOf(w.ok) && h1.passes === 1 && h1.bytesScanned === size && h.passes === 1 && h.rebuilt === 0 && h.extended === 0 && h.bytesScanned === h1.bytesScanned && h.keys === 8 && h.bytes < 4096,
    'LAW 3 stated: ONE pass over the whole file for the first picture, nothing rebuilt or extended, and the warm read made NO second pass (not one byte more read); the index ≈ 100 bytes a picture line (its times are printed above, never judged; the 2 GB numbers: the lane report)', { cold, warm, size, h1, h });
  const slow = await serve({ store, transcripts: { picture: () => sleep(150).then(() => ({ gone: 'missing' })) }, deadlineMs: 40 });
  const r = await fetch(`${slow.base}/api/chat-picture/${TX}/${U(1)}/0`), j = await r.json();
  slow.close();
  ok(r.status === 503 && j.code === 'finding' && j.retryMs === ROUTES.RETRY_MS && r.headers.get('retry-after') === '2', 'past the DEADLINE the route answers 503 `finding` + retryMs — the page is never held; the reading goes on', j);
  // B-3b03 follow-up (lane hub-loop-stalls, the round's should): the picture pool REFUSED by name (no live worker — it restarts)
  // ⇒ the same «finding» with its retry, never a final «unreadable»; RED: a copy without that line (any failure ⇒ 500 unreadable)
  {
    const refused = () => Promise.reject(require(path.join(REPO, 'src/safe-fs.js')).noWorkerRefusal('the transcript-picture pool'));
    const ask = async (Routes) => { const app = express(); app.use(express.json()); Routes.registerChatAttachmentRoutes(app, { store, transcripts: { picture: refused } }); const srv = app.listen(0, '127.0.0.1'); await new Promise((x) => srv.once('listening', x));
      try { const rr = await fetch(`http://127.0.0.1:${srv.address().port}/api/chat-picture/${TX}/${U(1)}/0`); return { status: rr.status, retry: rr.headers.get('retry-after'), j: await rr.json() }; } finally { srv.close(); } };
    const now = await ask(ROUTES);
    ok(now.status === 503 && now.j.code === 'finding' && now.j.retryMs === ROUTES.RETRY_MS && now.retry === '2', 'the picture pool REFUSED (no live worker) ⇒ 503 `finding` + its retry — never a final «unreadable» (B-3b03)', now);
    const CAR = fs.readFileSync(path.join(REPO, 'src/routes/chat-attachments.js'), 'utf8');
    const NW_LINE = CAR.split('\n').find((l) => l.includes("if (e && (e.code === 'no-worker' || e.code === 'no-idle-worker')) { stats.finding++;")) || '';   // B-23e5: «busy» rides the same retry
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const Rel = NW_LINE ? mutantCopies('chat-attach-noworker', REPO).load('src/routes/chat-attachments.js', anchored(CAR, NW_LINE + '\n', '', 'the release: no refusal branch'), 'release-unreadable') : null;
    const was = Rel ? await ask(Rel) : null;
    ok(!!was && was.status === 500 && was.j.code === 'unreadable', 'RED CONTROL (a copy without the refusal\'s line — the release): the same refusal reads as a final 500 «unreadable»', was);
  }
  let ran = 0, release; const held = new Promise((r) => { release = r; });
  // the readings are HELD until every ask has been answered (the way ⑥ holds them): the count depends on no arrival timing
  const dl = await serve({ store, transcripts: { picture: () => { ran++; return held.then(() => ({ gone: 'missing' })); } }, deadlineMs: 25 });
  const st12 = await Promise.all([...Array(12)].map((_, i) => fetch(`${dl.base}/api/chat-picture/${TX}/${U(1)}/${i}`).then((x) => x.status)));
  release();
  for (let i = 0; i < 50 && dl.api.stats().running; i++) await sleep(5);
  const dls = dl.api.stats(); dl.close();
  ok(gateOf(st12.every((x) => x === 503)) && ran === ROUTES.MAX_AT_ONCE && dls.ran === ROUTES.MAX_AT_ONCE && dls.left === 12 - ROUTES.MAX_AT_ONCE, 'a request answered at its DEADLINE withdraws its job if it has not started — twelve asks past a 25 ms deadline run only the 3 readings already started (the reader\'s minor: all 12 ran, 9 for nobody)', { st12, ran, dls });
  const cv = read('src/lib/chat-view.js');
  // r14088 N1 (the look card's one-owner follow): the failed road's «Still finding» is not a final word — it passes `false`, so the road's
  // running mark stands while its retry waits
  ok(verdictOf(/r\.status === 503 && tries < 8\) \{\s*say\(t\('Still finding this picture in the conversation…'\), false\);[^\n]*\n\s*setTimeout\(/.test(cv)), 'the view says it is still being found and asks again (a few times, then «could not be found in time»)');
}

console.log('⑥ many at once');
{
  let cur = 0, max = 0, calls = 0, open; const gate = new Promise((r) => { open = r; });
  const many = await serve({ store, transcripts: { picture: async () => { calls++; cur++; max = Math.max(max, cur); await gate; cur--; return { gone: 'missing' }; } }, deadlineMs: 20000 });
  const go = (i, signal) => fetch(`${many.base}/api/chat-picture/${TX}/${U(1)}/${i}`, { signal }).then((r) => r.status, () => 'aborted');
  const kept = [...Array(9)].map((_, i) => go(i));
  const ac = new AbortController(); const left = [...Array(6)].map((_, i) => go(20 + i, ac.signal));
  for (let i = 0; i < 200 && many.api.stats().asked < 15; i++) await sleep(5);   // every ask has reached the hub
  ac.abort(); for (let i = 0; i < 100 && many.api.stats().left < 6; i++) await sleep(5);
  const before = calls; open();
  const st = await Promise.all(kept), lt = await Promise.all(left);
  await sleep(10);
  const s = many.api.stats(); many.close();
  ok(max === ROUTES.MAX_AT_ONCE && before === ROUTES.MAX_AT_ONCE && verdictOf(st.every((x) => x === 410)), `LAW 4: fifteen asks at once — at most ${ROUTES.MAX_AT_ONCE} readings run, the rest wait in order`, { max, before, st });
  ok(gateOf(lt.every((x) => x === 'aborted')) && calls === 9 && s.left === 6, 'a closed page\'s requests LEAVE the queue: none of the six is read', { calls, s });
  const dec = ROUTES.base64Decoder(), outs = []; dec.on('data', (b) => outs.push(b));
  const b64 = PNG(12, 777).toString('base64');
  for (const cut of [1, 5, 2, 7, 3, 11, 13, 999999]) dec.write(Buffer.from(b64.slice(0, cut))), dec.write(Buffer.from(''));
  const parts = []; let i = 0; for (const n of [1, 3, 5, 7, 2, 9, 4, 6]) { parts.push(b64.slice(i, i + n)); i += n; } parts.push(b64.slice(i));
  const dec2 = ROUTES.base64Decoder(), o2 = []; dec2.on('data', (b) => o2.push(b)); for (const p of parts) dec2.write(Buffer.from(p)); dec2.end(); await new Promise((r) => dec2.on('end', r));
  ok(verdictOf(Buffer.concat(o2).equals(PNG(12, 777))), 'the decode is block by block: any split of the base64 into reads gives the same bytes');
  const rt = read('src/routes/chat-attachments.js');
  ok(gateOf(/fh\.createReadStream\(\{ start: p\.start, end: p\.end - 1 \}\)/.test(rt)) && gateOf(/const dec = base64Decoder\(\); dec\.on\('error'/.test(rt) && /rs\.pipe\(dec\)\.pipe\(res\)/.test(rt)) && !/readFile/.test(rt.replace(/\/\*[\s\S]*?\*\//g, '')), 'the hub streams the picture\'s byte range of the file through the decoder — never the transcript line held twice');
}

console.log('⑦ files a person dropped');
{
  const app = express();
  // B-3b03 (lane hub-loop-stalls): the files router never runs an op in-main — a REAL one-worker pool, as server.js wires one
  app.locals.safeFs = new (require(path.join(REPO, 'src/safe-fs.js')).SafeFs)({ poolSize: 1, name: 'test-chat-attachments' });
  const root = scratch('cap-attach-root'), notTmp = scratch('cap-work'), tmpCwd = scratch('cap-tmp-cwd');
  for (const x of [root, notTmp, tmpCwd]) fs.mkdirSync(x, { recursive: true });
  app.locals.chatAttachmentsRoot = root;
  app.locals.chatTempRoots = [path.resolve(tmpCwd)];
  app.locals.activeSessions = new Map([['cw-cap-up', { backend: 'claude', backendSessionId: TX }]]);
  app.use(require(path.join(REPO, 'src/routes/files.js')));
  const srv = app.listen(0, '127.0.0.1'); await new Promise((r) => srv.once('listening', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const up = async (destDir, name, bytes, extra = {}, sid = 'cw-cap-up') => { const fd = new FormData(); fd.append('files', new Blob([bytes]), name); fd.append('destDir', destDir); fd.append('fileNames', JSON.stringify([name])); if (sid) fd.append('sessionId', sid); for (const [k, v] of Object.entries(extra)) fd.append(k, v); const r = await fetch(base + '/api/upload', { method: 'POST', body: fd }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
  const a = await up(tmpCwd, 'a.png', PNG(21));
  const keptAt = path.join(root, 'cw-cap-up', 'files', 'a.png');
  ok(a.s === 200 && a.j.keptWithConversation === true && a.j.files[0].path === keptAt && gateOf(fs.readFileSync(keptAt).equals(PNG(21))) && !fs.existsSync(path.join(tmpCwd, 'a.png')) && (fs.statSync(keptAt).mode & 0o777) === 0o600,
    'chat.uploadDir unset + a TEMPORARY cwd ⇒ kept in data/chat-attachments/<the hub\'s conversation id>/files/ (0600), the answer says where', a.j);
  const b = await up(tmpCwd, 'a.png', PNG(22));
  ok(gateOf(b.j.files) && b.j.files[0].path === path.join(root, 'cw-cap-up', 'files', 'a (1).png') && verdictOf(fs.readFileSync(keptAt).equals(PNG(21))), 'on the KEPT road a same-named file is never overwritten: «a (1).png», the first one untouched', b.j);
  await require(path.join(REPO, 'src/store-writer.js')).storeWriter().durable(path.join(root, 'cw-cap-up', CA.LINK_FILE));
  let link = null; try { link = JSON.parse(fs.readFileSync(path.join(root, 'cw-cap-up', CA.LINK_FILE), 'utf8')); } catch { }
  ok(gateOf(link) && link.conv === 'cw-cap-up' && link.backend === 'claude' && link.tx === TX && (fs.statSync(path.join(root, 'cw-cap-up', CA.LINK_FILE)).mode & 0o777) === 0o600, 'THE LINK beside the files names their conversation\'s transcript (written at the upload, through the store writer) — it outlives the hub\'s session record', link);
  const c = await up(notTmp, 'w.png', PNG(23)), dd = await up(tmpCwd, 'chosen.png', PNG(24), { uploadDirSet: '1' });
  ok(!c.j.keptWithConversation && c.j.files[0].path === path.join(notTmp, 'w.png') && !dd.j.keptWithConversation && dd.j.files[0].path === path.join(tmpCwd, 'chosen.png'), 'a cwd that is not temporary, and a chosen chat.uploadDir, keep today\'s road');
  // THE MODERATE (reader 13:41Z), restated by B-1db4 (主开发 r6556, law 9): anywhere but the kept road a same-named file is REPLACED
  // ONLY WITH THE PERSON'S WORD (`overwrite=1`, the page's «Overwrite?» answered) — without it the hub refuses it by name, the standing
  // bytes untouched (the explorer, no conversation; a chat in an ordinary folder); the numbering stays the hub's own folder's
  fs.writeFileSync(path.join(notTmp, 'report.txt'), 'version 1');
  const ex0 = await up(notTmp, 'report.txt', Buffer.from('version 2'), {}, null), ch0 = await up(notTmp, 'w.png', PNG(28));
  ok(ex0.s === 409 && ex0.j.code === 'upload_target_stands' && gateOf(ex0.j.params) && ex0.j.params.name === 'report.txt' && fs.readFileSync(path.join(notTmp, 'report.txt'), 'utf8') === 'version 1' && ch0.s === 409 && ch0.j.code === 'upload_target_stands' && verdictOf(fs.readFileSync(path.join(notTmp, 'w.png')).equals(PNG(23))),
    'anywhere but the kept road an upload WITHOUT the person\'s word never replaces a same-named file: refused by name (409 upload_target_stands), the standing bytes untouched (B-1db4)', { ex0: ex0.j, ch0: ch0.j });
  const ex = await up(notTmp, 'report.txt', Buffer.from('version 2'), { overwrite: '1' }, null), ch = await up(notTmp, 'w.png', PNG(28), { overwrite: '1' });
  ok(gateOf(ex.j.files) && ex.j.files[0].name === 'report.txt' && fs.readFileSync(path.join(notTmp, 'report.txt'), 'utf8') === 'version 2' && !fs.existsSync(path.join(notTmp, 'report (1).txt')) && ch.j.files[0].name === 'w.png' && gateOf(fs.readFileSync(path.join(notTmp, 'w.png')).equals(PNG(28))) && !fs.existsSync(path.join(notTmp, 'w (1).png')),
    'WITH the word (overwrite=1) an upload replaces a same-named file, as the release did (the explorer\'s report.txt, a chat in an ordinary folder) — the numbering is only the hub\'s own folder\'s', { ex: ex.j, ch: ch.j });
  srv.close();
  const pd = scratch('cap-place'); fs.mkdirSync(pd, { recursive: true });
  const given = path.join(pd, 'given.bin'); fs.writeFileSync(given, PNG(25));
  fs.writeFileSync(path.join(pd, 'x.png'), 'held');
  const both = await Promise.all([CA.placeFile(given, pd, 'x.png'), CA.placeFile(given, pd, 'x.png'), CA.placeFile(given, pd, 'x.png')]);
  ok(new Set(both).size === 3 && !both.includes('x.png') && fs.readFileSync(path.join(pd, 'x.png'), 'utf8') === 'held' && gateOf(both.every((n) => fs.readFileSync(path.join(pd, n)).equals(PNG(25)))) && !fs.readdirSync(pd).some((n) => CA.isTemp(n)),
    'placeFile: a temp file LINKED to a free name — three at once for a held name get three new names, the held file untouched, no temp left', both);
  let threw = null; try { await CA.placeFile(given, pd, '../out.png'); } catch (e) { threw = e.message; }
  ok(verdictOf(/Invalid file name/.test(threw || '')), 'a name that leaves its folder is refused');
  // the start's sweep: ONLY the writer's own temp shape; a person's own «draft.vs-tmp» is theirs
  const sr = scratch('cap-sweep'); fs.mkdirSync(path.join(sr, 'cw-s1', 'files'), { recursive: true });
  const F = (n) => path.join(sr, 'cw-s1', 'files', n);
  const oldT = F(`.a.png.123-abcdef12${CA.TMP_SUFFIX}`), youngT = F(`.b.png.123-0123abcd${CA.TMP_SUFFIX}`), theirs = F('draft.vs-tmp');
  fs.writeFileSync(oldT, 'x'); fs.writeFileSync(youngT, 'y'); fs.writeFileSync(theirs, 'a person\'s own file'); fs.writeFileSync(F('kept.png'), PNG(26));
  const past = (Date.now() - 60 * 60000) / 1000; fs.utimesSync(oldT, past, past); fs.utimesSync(theirs, past, past);
  const ss = CA.create({ root: sr, knownIds: async () => new Set(['cw-s1']), log: quiet });
  const swept = await ss.sweepTemps();
  ok(swept === 1 && !fs.existsSync(oldT) && gateOf(fs.existsSync(youngT)) && gateOf(fs.existsSync(theirs)) && verdictOf(fs.existsSync(F('kept.png'))), 'AT START: only the WRITER\'S OWN temp shape a crash left (older than a minute) is removed — a write still running stays, and a person\'s own «draft.vs-tmp» (an hour old) is never touched', { swept });
  const u = await ss.usage();
  ok(u.files === 2 && u.bytes === PNG(26).length + Buffer.byteLength('a person\'s own file') && u.conversations === 1, 'the usage counts what a person dropped — their «draft.vs-tmp» included; the writer\'s temps never', u);
  // THE MUST (reader 13:41Z): «no longer exists» is PROVEN — the four rows, with the REAL hub knowledge over a scratch meta
  // dir and the REAL transcript worker's locate (the scratch HOME's transcripts)
  const meta = scratch('cap-meta'); fs.mkdirSync(meta, { recursive: true });
  const live = new Map([['cw-live', { backend: 'claude', backendSessionId: TX }]]);
  const rec = (id, ext, body = {}) => fs.writeFileSync(path.join(meta, id + ext), JSON.stringify({ backend: 'claude', backendSessionId: TX, ...body }));
  rec('cw-kept', '.json'); rec('cw-archived', '.json', { archived: true }); rec('cw-stopped', '.json.stopped', { stoppedAt: 1 }); rec('cw-orphan', '.json.orphan');
  const GONE_TX = 'deadbeef-0000-4000-8000-000000000000';
  const or = scratch('cap-orphans');
  const seed = (id, linkTo) => { fs.mkdirSync(path.join(or, id, 'files'), { recursive: true }); fs.writeFileSync(path.join(or, id, 'files', `${id}.png`), PNG(40)); if (linkTo) fs.writeFileSync(path.join(or, id, CA.LINK_FILE), JSON.stringify({ v: 1, conv: id, ...linkTo })); };
  for (const id of ['cw-live', 'cw-kept', 'cw-archived', 'cw-stopped', 'cw-orphan']) seed(id);
  seed('cw-terminated', { backend: 'claude', tx: TX });              // terminated: its record deleted, its transcript kept
  seed('cw-deleted', { backend: 'claude', tx: GONE_TX });           // deleted: no record, its transcript gone
  seed('cw-nolink');                                                 // nobody names it
  seed('cw-notx', { backend: 'claude', tx: null });                  // a link that names no transcript: unknown
  seed('cw-noproof', { backend: 'antigravity', tx: 'agy-conv-1' });  // a harness whose locate is no proof: unknown
  const HK = CA.hubKnowledge({ activeSessions: live, metaDir: meta });   // the hub's REAL knowledge: the transcript trees (this HOME's) and each harness's proof
  const os2 = CA.create({ root: or, ...HK, log: quiet });
  const ob = await os2.orphans();
  ok(ob.ids.sort().join() === 'cw-deleted,cw-nolink' && ob.files === 2, 'LAW 5 (the MUST): a TERMINATED conversation (no record, its transcript here), one a RESTART kept as stopped (.json.stopped), an ARCHIVED one, a live one, a kept one, a keeper\'s .orphan, a link naming no transcript and a harness whose locate is no proof all KEEP their files — only a DELETED conversation (its transcript proven gone) and a folder nobody names are offered', ob);
  const terminate = scratch('cap-term'); fs.mkdirSync(path.join(terminate, 'cw-t2', 'files'), { recursive: true }); fs.writeFileSync(path.join(terminate, 'cw-t2', 'files', 't.png'), PNG(41));
  const lv = new Map([['cw-t2', { backend: 'claude', backendSessionId: TX }]]);
  const ts2 = CA.create({ root: terminate, ...CA.hubKnowledge({ activeSessions: lv, metaDir: meta }), log: quiet });
  await ts2.usage(); await ts2.orphans();   // the hub sees the folder while it lists the conversation: its link is written
  await require(path.join(REPO, 'src/store-writer.js')).storeWriter().durable(path.join(terminate, 'cw-t2', CA.LINK_FILE));
  lv.delete('cw-t2');                       // terminated: the live session and its record go
  const after = await ts2.orphans();
  ok(after.conversations === 0 && JSON.parse(fs.readFileSync(path.join(terminate, 'cw-t2', CA.LINK_FILE), 'utf8')).tx === TX, 'the flow: a folder seen while its conversation is listed gets its link; TERMINATED afterwards, it is still known by its transcript — nothing offered', after);
  // THE CLOSURE (主开发 15:15Z): a door that cannot READ offers nothing it cannot prove — absence is proven only by a read that
  // SUCCEEDED. Each row asks a FRESH knowledge (no memo) over folders whose links name a terminated conversation (its
  // transcript here) and a deleted one (its transcript gone); the normal answer offers only the deleted one
  {
    const ro = scratch('cap-readfail'); fs.mkdirSync(ro, { recursive: true });
    const seedR = (id, tx) => { fs.mkdirSync(path.join(ro, id, 'files'), { recursive: true }); fs.writeFileSync(path.join(ro, id, 'files', 'f.png'), PNG(43)); fs.writeFileSync(path.join(ro, id, CA.LINK_FILE), JSON.stringify({ v: 1, conv: id, backend: 'claude', tx })); };
    seedR('cw-r-terminated', TX); seedR('cw-r-deleted', GONE_TX);
    const ask = async () => CA.create({ root: ro, ...CA.hubKnowledge({ activeSessions: new Map(), metaDir: meta }), log: quiet }).orphans();
    const projects = path.join(HOME, '.claude', 'projects');
    const normal = await ask();
    const rows = {};
    try { fs.chmodSync(projects, 0o000); rows.projectsUnreadable = await ask(); } finally { fs.chmodSync(projects, 0o755); }
    try { fs.renameSync(projects, projects + '.away'); rows.projectsAbsent = await ask(); } finally { fs.renameSync(projects + '.away', projects); }
    const lk = path.join(ro, 'cw-r-deleted', CA.LINK_FILE);
    try { fs.chmodSync(lk, 0o000); rows.linkUnreadable = await ask(); } finally { fs.chmodSync(lk, 0o600); }
    const whole = fs.readFileSync(lk, 'utf8');
    try { fs.writeFileSync(lk, whole.slice(0, 20)); rows.linkHalfWritten = await ask(); } finally { fs.writeFileSync(lk, whole); }
    try { fs.chmodSync(meta, 0o000); rows.recordsUnreadable = await ask(); } finally { fs.chmodSync(meta, 0o755); }
    const offered = Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, v.ids.join() || '(nothing)']));
    ok(normal.ids.join() === 'cw-r-deleted' && normal.unchecked === 0 && verdictOf(Object.values(rows).every((r) => r.ids.length === 0 && r.files === 0 && r.unchecked > 0)),
      'THE CLOSURE: a door that cannot READ offers NOTHING it cannot prove — the projects tree unreadable or absent, a link unreadable or half-written, the session records unreadable: nothing offered, each said as «could not check» (the normal answer offers only the deleted conversation)', { normal: normal.ids, offered, unchecked: Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, v.unchecked])) });
    const ui = read('src/lib/settings-ui.js');
    ok(gateOf(/if \(o && Number\(o\.unchecked\) > 0\) \{/.test(ui)) && gateOf(/t\('Could not check whether \{n\} conversations still exist — their files are kept', \{ n: Number\(o\.unchecked\) \}\)/.test(ui)) && verdictOf(read('src/lib/i18n-zh.js').includes('"Could not check whether {n} conversations still exist — their files are kept": "')), 'Settings SAYS «could not check» (zh / ja) for the folders a failed read kept');
  }
  const wrong = await os2.removeOrphans({ files: 3, bytes: ob.bytes }), right = await os2.removeOrphans({ files: ob.files, bytes: ob.bytes });
  ok(wrong.changed === true && right.removed === 2 && !fs.existsSync(path.join(or, 'cw-deleted')) && verdictOf(['cw-live', 'cw-kept', 'cw-archived', 'cw-stopped', 'cw-orphan', 'cw-terminated', 'cw-notx', 'cw-noproof'].every((id) => fs.existsSync(path.join(or, id, 'files', `${id}.png`)))), 'the Remove door acts ONLY on the count and size it named (anything else ⇒ «changed», nothing removed) — and only on the proven-gone', { wrong, right });
  const S2 = await serve({ store: CA.create({ root: or, knownIds: async () => new Set(), log: quiet }), transcripts: svc });
  fs.mkdirSync(path.join(or, 'cw-x', 'files'), { recursive: true }); fs.writeFileSync(path.join(or, 'cw-x', 'files', 'x.png'), PNG(42));
  const oo = await (await fetch(`${S2.base}/api/chat-attachments/orphans`)).json();
  const rm409 = await fetch(`${S2.base}/api/chat-attachments/orphans/remove`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ files: 99, bytes: 9 }) });
  S2.close();
  ok(oo.files >= 1 && !('ids' in oo) && rm409.status === 409, 'the routes: the orphans\' count and size (never their ids); a removal naming other numbers ⇒ 409 changed');
  const wiring = read('src/server/mounts-plugins-wiring.js');
  const storeSrc = read('src/server/chat-attachments.js');
  ok(gateOf(/\.\.\.CAM\.hubKnowledge\(\{ activeSessions, metaDir: path\.join\(rootDir, 'data', 'session-meta'\) \}\)/.test(wiring)) && gateOf(/transcripts = transcriptIndexes, proofOf = locateIsProof,/.test(storeSrc)) && gateOf(/claudeTranscriptIndex\(\), require\('\.\.\/adapters\/codex\.js'\)\.codexTranscriptIndex\(\)/.test(storeSrc)) && gateOf(/c\.ok && c\.topReadable === true && x\.ok \? false : null/.test(storeSrc)) && gateOf(/chatAttachments\.sweepTemps\(\)/.test(wiring)) && String(CA.RECORD_RE) === String(/^(.+)\.json(?:\.orphan|\.stopped)?$/),
    'the hub wires THAT knowledge (live sessions, the session records in every form, the transcript trees read WHOLE — the channels\' pair-sweep walks — and each harness\'s proof); the sweep runs at start');
  const agy = read('data/bin/agy-wrapper.js');
  ok(gateOf(/Object\.prototype\.hasOwnProperty\.call\(PICTURE_EXT, mt\) \? PICTURE_EXT\[mt\] : null/.test(agy)) && gateOf(/fs\.linkSync\(tmp, fp\)/.test(agy)) && verdictOf(/backend: 'antigravity', tx: null/.test(agy)), 'the Antigravity wrapper: an extension only from an OWN entry; a pasted picture written as a temp file linked to its name; its folder\'s link written (the hub fills the transcript)');
}

console.log('⑧ the words + the deletion list');
{
  // THE LANE'S OWN BULLETS, found by their own first words wherever a release's block puts them — the leg names no release
  // number (主开发 2026-11-14: the hotfix took the number this lane worked under and the train re-heads the bullets), and a
  // bound's words are banned in THOSE bullets only, as whole words (another unit's «limits» or «members» beside them is not ours)
  const OWN_FIRST = ['A picture Claude Code or Codex showed', 'A file you dropped into a chat', 'Settings › Chat says which dropped files are kept'];
  const BOUND_WORD = /\b(?:MB|bound(?:s|ed)?|limit(?:s|ed)?|trim(?:s|med)?)\b/i;
  const wordsVerdict = (md) => {
    const lines = md.split('\n'), blockOf = []; let block = -1;
    for (const l of lines) { if (/^## /.test(l)) block++; blockOf.push(block); }
    const found = OWN_FIRST.map((o) => lines.flatMap((l, k) => (l.startsWith('- ' + o) ? [k] : [])));
    if (found.some((f) => f.length !== 1)) return { ok: false, why: 'each own bullet exactly once', counts: found.map((f) => f.length) };
    const at = found.map((f) => f[0]), bullets = at.map((k) => lines[k]);
    if (new Set(at.map((k) => blockOf[k])).size !== 1 || blockOf[at[0]] < 0) return { ok: false, why: 'the three under ONE release heading' };
    const bound = bullets.filter((l) => BOUND_WORD.test(l));
    return bound.length ? { ok: false, why: 'a bound named', bound } : { ok: true, bullets };
  };
  const wv = wordsVerdict(read('CHANGELOG.md'));
  ok(verdictOf(wv.ok), 'the words say what is covered — «a picture Claude Code or Codex showed», «a file you dropped» — and nothing about a bound (the lane\'s OWN bullets, by their first words, under whichever release heading)', wv);
  // its control: one of OUR bullets with a size bound added is red; ANOTHER unit's «limits» / «members» in the same block is not
  const fakeLog = (extra, bounded) => ['# Changelog', '', '## 9.9.9 — 2099-01-01', '', '### Fixed', ...(wv.bullets || []).map((l, k) => (k === 0 && bounded ? l.replace(/\.$/, ', up to 500 MB per conversation.') : l)), ...extra, '', '## 9.9.8 — 2099-01-01', '', '- An older line.'].join('\n');
  const bounded = wordsVerdict(fakeLog([], true)), neighbour = wordsVerdict(fakeLog(['- Unattended turns keep their limits, and every member of a pool sees them.'], false));
  ok(gateOf(wv.ok) && wv.bullets.length === 3 && !bounded.ok && bounded.why === 'a bound named' && verdictOf(neighbour.ok), 'the words leg\'s control: our bullet with «500 MB» added is red; another unit\'s «limits» and «members» in the same block are not', { bounded, neighbour });
  const GONE = ['keepPicture', 'usePictureKeeper', 'PICTURE_KEEPER', 'keptPicturesMB', 'kept-pictures', 'kept.json', 'LEDGER_FILE', 'trimNow', 'wasTrimmed', 'whenKept', 'PENDING_MAX_CHARS', 'conversationBytes', 'CONVERSATION_MB_', 'chat-attachments-ledger', 'keptPictureUrl', 'data-kept-src', '_keptPictureGone', 'Pictures kept per conversation', 'Removed to stay within', '.trimmed.json'];
  const files = ['src/server/chat-attachments.js', 'src/routes/chat-attachments.js', 'src/message-manager.js', 'src/codex-message-manager.js', 'src/server/mounts-plugins-wiring.js', 'src/timed-sync.js', 'src/lib/chat-renderers.js', 'src/lib/chat-view.js', 'src/lib/settings-ui.js', 'src/lib/settings-schema.js', 'src/lib/i18n-zh.js', 'src/lib/i18n-ja.js', 'src/server/stdout/claude-stream-json.js', 'src/ws-handler.js', 'docs/settings.md', 'docs/kb-api.md', 'docs/kb-features.md', 'docs/kb-file-structure.md', 'CHANGELOG.md', 'CHANGELOG.zh.md', 'CHANGELOG.ja.md'];
  // in the docs and changelogs the ledger is named as it was spelled there («<conv>/kept.json»; another feature has a kept.json of its own)
  const gonesOf = (f) => (/^src\//.test(f) ? GONE : GONE.map((g) => (g === 'kept.json' ? '<conv>/kept.json' : g)));
  const left = files.flatMap((f) => { const t = read(f); return gonesOf(f).filter((g) => t.includes(g)).map((g) => `${f}: ${g}`); });
  ok(left.length === 0, 'THE DELETION LIST: none of d41dc0496\'s store names is left (the keeper, the ledger, the bound, the queue, the setting, their words)', left);
  ok(gateOf(/fact: 'kept-files'/.test(read('src/lib/settings-schema.js'))) && gateOf(/const files = Number\(o\.files\), bytes = Number\(o\.bytes\);[^\n]*captured BEFORE the dialog/.test(read('src/lib/settings-ui.js'))) && verdictOf(/message: t\('Remove \{n\} files \(\{size\}\) of conversations that no longer exist\? This cannot be undone\.', \{ n: files, size: mb\(bytes\) \}\)/.test(read('src/lib/settings-ui.js'))),
    'Settings › Chat SAYS what is kept (count, size) beside where files go, and the Remove door names the count and the size before it acts');
  ok(verdictOf(['"Files you dropped into a temporary folder, kept with their conversations: {n} files, {size}": "', '"Still finding this picture in the conversation…": "', '"This picture was removed from the conversation\'s record when the record was rescued": "'].every((k) => read('src/lib/i18n-zh.js').includes(k) && read('src/lib/i18n-ja.js').includes(k))), 'the new words are in zh and ja');
}

console.log('⑨ the view — the real renderer');
{
  const bv = path.join(REPO, 'src/lib/build-version.js');
  if (!fs.existsSync(bv)) fs.writeFileSync(bv, "// GENERATED at build (gitignored) — stand-in written by test-chat-attachments\nexport const BUILD_VERSION = 'test';\n");
  class El { constructor(tag) { this.tagName = String(tag).toUpperCase(); this.className = ''; this.innerHTML = ''; this.title = ''; this.children = []; this.dataset = {}; this.style = {}; } appendChild(c) { this.children.push(c); return c; } append(...c) { this.children.push(...c); } setAttribute() {} addEventListener() {} querySelector() { return null; } querySelectorAll() { return []; } }
  const R = await import(pathToFileURL(path.join(REPO, 'src/lib/chat-renderers.js')).href);
  const hadDoc = 'document' in globalThis;
  if (!hadDoc) globalThis.document = { createElement: (t) => new El(t), createTextNode: (s) => ({ textContent: s }) };
  const pl = { b: 'claude', tx: TX, key: U(2), n: 1 };
  const url = R.placePictureUrl(pl), urlSub = R.placePictureUrl({ ...pl, agent: AG }, 'mac-new'), urlCx = R.placePictureUrl({ b: 'codex', tx: CTX, key: 'call_pic1', n: 0 });
  ok(url === `/api/chat-picture/${TX}/${U(2)}/1?b=claude` && urlSub === `/api/chat-picture/${TX}/${U(2)}/1?b=claude&agent=${AG}&host=mac-new` && urlCx === `/api/chat-picture/${CTX}/call_pic1/0?b=codex`, 'the record URL from a place (a sub-agent, a machine, Codex) — never a path', [url, urlSub, urlCx]);
  ok(verdictOf(['', R.placePictureUrl({ ...pl, tx: '../x' }), R.placePictureUrl({ ...pl, key: 'a/b' }), R.placePictureUrl({ ...pl, n: -1 }), R.placePictureUrl({ ...pl, b: 'Not An Id!' }), R.placePictureUrl(null)].every((u) => u === '')), 'a traversal, a slash, a bad ordinal, a harness that is not an id, nothing ⇒ no URL (a harness with no picture shape: the route\'s 400)');
  const h1 = R.imageMediaHtml({ path: '/tmp/shot-1.png', mediaType: 'image/png', bytes: 40, place: pl });
  ok(gateOf(h1.includes(`src="${url}"`)) && verdictOf(h1.includes('data-path-src="/api/file/raw?path=%2Ftmp%2Fshot-1.png"')), '主开发 r13555: a card of a look with a path AND a place draws the RECORD (what was looked at) and carries the path\'s URL for when the record does not answer');
  const h2 = R.imageMediaHtml({ mediaType: 'image/png', bytes: 40, place: pl });
  ok(gateOf(h2.includes(`src="${url}"`)) && !h2.includes('data-record-src'), 'no path (an inline screenshot) ⇒ drawn from the record at once');
  const cv = read('src/lib/chat-view.js');
  ok(gateOf(/if \(this\._recordPictureNext\(img\)\) return;/.test(cv)) && verdictOf(/!img\.dataset\.recordTried\) \{ img\.dataset\.recordTried = '1'; this\._sayRoad\(img, null\); img\.src = rec; return true; \}/.test(cv)), 'the error delegate swaps the record\'s copy in ONCE, through .src (never innerHTML), then reads the record\'s answer — the road line cleared as the record is drawn (r14020 H2)');
  ok(gateOf(/if \(r\.status === 410 && j\.why === 'missing' && !img\.dataset\.recordAgain\) \{/.test(cv)) && gateOf(/if \(r\.status === 415\) return say\(t\('This picture\\'s type is not one this page shows'\)\);/.test(cv)) && gateOf(/say\(t\('This picture could not be read from the conversation\\'s record'\)\);/.test(cv)) && verdictOf(/\}\)\.catch\(\(\) => say\(t\('This picture could not be reached — the hub did not answer'\)\)\);/.test(cv)),
    'true words for every answer: a 415, a 500 and a network failure each say what happened; a 410 «missing» on a live line is asked ONCE more before it is called gone (the reader\'s minor)');
  ok(gateOf(/r\.status === 410\) return say\(j\.why === 'rescued'/.test(cv)) && gateOf(/r\.status === 409\) return say\(t\('That machine\\'s agent is older/.test(cv)) && verdictOf(/r\.status === 404\) return say\(t\('This conversation\\'s record is not on this machine'\)\)/.test(cv)), 'the record\'s answer is said in words: gone (the rescue named), an older agent, not on this machine');
  const r = new R.ChatRenderers({ ws: null, sessionId: 'cw-1', app: null, messageList: { addEventListener() {} }, getSessionCtx: () => ({ cwd: '/w', host: null }) });
  const note = r._renderNotificationMsg('[Image source: /tmp/claude-1000/-p/conv/images/16.png]');
  ok(gateOf(/kept in this conversation(&#39;|')s history/.test(note.innerHTML)) && !note.innerHTML.includes('/tmp/'), 'the CLI\'s «[Image source: /tmp/…]» note says the picture is kept in the conversation\'s history');
  if (!hadDoc) delete globalThis.document;
}

console.log('⑩ the sync-fs guard + RED controls');
{
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const own = ['src/server/chat-attachments.js', 'src/routes/chat-attachments.js', 'src/transcript-picture.js'].map((f) => [f, strip(read(f))]);
  ok(verdictOf(own.every(([, s]) => !/\bfs\.\w+Sync\(/.test(s))), 'no synchronous file call in the store, the route or the reader', own.filter(([, s]) => /\bfs\.\w+Sync\(/.test(s)).map(([f]) => f));
  const ts = read('src/transcript-service.js');
  ok(gateOf(/loadLine = null, pictures = picturePool \}/.test(ts)) && gateOf(/const pool = pictures\(\)[,;]/.test(ts)) && gateOf(/return await pool\.call\('picture', q\);/.test(ts)) && gateOf(/poolSize: 1/.test(ts)) && verdictOf(/case 'picture':/.test(read('src/transcript-worker.js'))), 'on the hub every reading runs in ONE transcript worker of its own (one copy of each index)');
  // RED CONTROL 1: a reader that reads every file again from the start — the LAW 3 leg's count must see it
  // a mutant copy lives in a scratch dir: its harness registry is the tree's own (absolute), or it would find no shape at all
  const src = read('src/transcript-picture.js').split("require('./harnesses')").join(`require(${JSON.stringify(path.join(REPO, 'src/harnesses'))})`), anchor = 'let pos = ix.to, lineAt = ix.to, skipping = false;';
  const mdir = scratch('cap-mutant'); fs.mkdirSync(mdir, { recursive: true });
  ok(verdictOf(src.includes(anchor)), 'the mutant\'s anchor is in the reader (where a pass starts)');
  fs.writeFileSync(path.join(mdir, 'tp.js'), editAnchor(src, anchor, 'let pos = 0, lineAt = 0, skipping = false;', "src/transcript-picture.js"));
  const M = require(path.join(mdir, 'tp.js')).create({ chunk: 4096 });
  const fp = path.join(mdir, 't.jsonl'); fs.writeFileSync(fp, LINES.slice(0, 2).join('\n') + '\n');
  await M.find({ fp, backend: 'claude', key: U(1), n: 0 }); const b1 = M.held().bytesScanned; const more = userRec(U(8), [tr('t8', [img(PNG(30))])]) + '\n'; fs.appendFileSync(fp, more); await M.find({ fp, backend: 'claude', key: U(8), n: 0 });
  ok(b1 > 0 && M.held().bytesScanned - b1 > Buffer.byteLength(more), 'RED CONTROL: a reader that starts every pass from the beginning reads more than what was appended — what the LAW 3 leg catches', { b1, after: M.held().bytesScanned });
  // RED CONTROL 3: a reader with no key check — the swap leg must see it (the reader's M3)
  {
    const KEYCHK = "if (keyOf(shape, buf, root) !== (via || key)) { ix.ino = null; continue; }";   // r13978: an alias checks its call's key
    ok(verdictOf(src.includes(KEYCHK)), 'the key check is in the reader (the third mutant\'s anchor)');
    fs.writeFileSync(path.join(mdir, 'tp3.js'), editAnchor(src, KEYCHK, '', "src/transcript-picture.js"));
    const M3 = require(path.join(mdir, 'tp3.js')).create();
    const sw = path.join(mdir, 'swap.jsonl');
    const A = userRec('aaaaaaaa-0000-4000-8000-0000000000a1', [tr('ta', [img(PNG(50))])]), B = userRec('aaaaaaaa-0000-4000-8000-0000000000b2', [tr('tb', [img(PNG(51))])]);
    fs.writeFileSync(sw, A + '\n' + B + '\n');
    await M3.find({ fp: sw, backend: 'claude', key: 'aaaaaaaa-0000-4000-8000-0000000000a1', n: 0 });
    const fd = fs.openSync(sw, 'r+'); fs.writeSync(fd, Buffer.from(B + '\n' + A + '\n'), 0, undefined, 0); fs.closeSync(fd);
    const r = await M3.find({ fp: sw, backend: 'claude', key: 'aaaaaaaa-0000-4000-8000-0000000000a1', n: 0 });
    ok(gateOf(r.ok) && verdictOf(Buffer.from(fs.readFileSync(sw).toString('latin1', r.start, r.end), 'base64').equals(PNG(51))), 'RED CONTROL: a reader without the key check serves ANOTHER record\'s picture after the swap — what the swap leg catches');
  }
  // RED CONTROL 2: a route with no limit — the LAW 4 leg's count must see it
  let cur = 0, max = 0, open; const gate = new Promise((r) => { open = r; });
  const nolimit = await serve({ store, transcripts: { picture: async () => { cur++; max = Math.max(max, cur); await gate; cur--; return { gone: 'missing' }; } }, maxAtOnce: 1000 });
  const all = [...Array(8)].map((_, i) => fetch(`${nolimit.base}/api/chat-picture/${TX}/${U(1)}/${i}`).then((x) => x.status));
  for (let i = 0; i < 200 && nolimit.api.stats().asked < 8; i++) await sleep(5);
  await sleep(5); open(); await Promise.all(all); nolimit.close();
  ok(max > ROUTES.MAX_AT_ONCE, 'RED CONTROL: a route with no limit runs every reading at once — what the LAW 4 leg catches', { max });
}
// ── B-a09e: THE LINK IS ON DISK BEFORE THE FIRST FILE IS PLACED (and its smalls, 主开发 2026-11-19 09:18Z) ────────────────────
// The upload route (src/routes/files.js) asks ONE door, chat-attachments linkOnDisk: the folder's link NOT rewritten when the same
// link is already on disk, else written through the store writer and its landing AWAITED — the route READS the answer: not on disk
// (a write that rejected, or one held past the writer's bound) ⇒ NO file is placed and the upload is refused by name (503,
// not-on-disk). A crash between the link and the files leaves a link with no files, never files with no link. RED (anchored): the
// door that ignores the landing's answer (the old dead catch); the route that places the files anyway.
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const root = scratch('cap-link-ondisk'); fs.mkdirSync(root, { recursive: true });
  const standIn = (mode) => {
    const W = { dirties: 0, owed: null };
    W.dirty = (f, o) => { W.dirties++; W.owed = { f, o }; };
    W.durable = (f) => {
      if (mode === 'lands') { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, W.owed.o.produce()); return Promise.resolve(true); }
      if (mode === 'rejects') return Promise.reject(Object.assign(new Error('EIO: the storage refused the write'), { code: 'EIO' }));
      return Promise.resolve(false);   // 'never': held past the writer's bound — the write stays owed, not on disk
    };
    return W;
  };
  const leg = async (Mod, mode, conv) => { const W = standIn(mode); const r = await Mod.linkOnDisk(root, conv, { backend: 'claude', tx: null }, () => W); return { ...r, dirties: W.dirties, onDisk: fs.existsSync(path.join(root, conv, CA.LINK_FILE)) }; };
  const landed = await leg(CA, 'lands', 'c-lands');
  ok(gateOf(landed.ok) && gateOf(landed.wrote) && landed.dirties === 1 && verdictOf(landed.onDisk), 'B-a09e: a link that LANDS ⇒ ok (written once, on disk) — the files may follow', landed);
  const again = await leg(CA, 'lands', 'c-lands');
  ok(gateOf(again.ok) && again.wrote === false && again.dirties === 0, 'B-a09e small: the SAME link already on disk is not written again (no write, no wait)', again);
  const rej = await leg(CA, 'rejects', 'c-rejects');
  ok(rej.ok === false && gateOf(/failed/.test(rej.why || '')) && !rej.onDisk, 'B-a09e small: a writer that REJECTS ⇒ not ok, said (the route places no file)', rej);
  const never = await leg(CA, 'never', 'c-never');
  ok(never.ok === false && gateOf(/not on disk/.test(never.why || '')) && !never.onDisk, 'B-a09e small: a writer that NEVER LANDS (held past its bound) ⇒ not ok, said (the route places no file)', never);
  const CAsrc = fs.readFileSync(path.join(REPO, 'src/server/chat-attachments.js'), 'utf8');
  const READS = "  try { return (await w.durable(file)) === true ? { ok: true, file, wrote: true } : { ok: false, file, why: 'not on disk inside the writer\\'s bound' }; }\n";
  const Dead = mutantCopies('chat-attach-link', REPO).load('src/server/chat-attachments.js', anchored(CAsrc, READS, "  try { await w.durable(file); } catch { /* MUTANT: the old dead catch — the answer never read */ }\n  return { ok: true, file, wrote: true };\n  try { return null; }\n", 'the door reads the landing\'s answer'), 'link-dead-catch');
  const deadRej = await leg(Dead, 'rejects', 'c-dead-rejects'), deadNever = await leg(Dead, 'never', 'c-dead-never');
  ok(deadRej.ok === true && deadNever.ok === true, 'CONTROL (the door that ignores the landing\'s answer — the old dead catch): a rejected and a never-landed link both read as ok (red)', { deadRej, deadNever });
  // THE ROUTE: the door's answer is read BEFORE the copy loop, and a link not on disk refuses the upload by name (no file placed)
  const FILES = fs.readFileSync(path.join(REPO, 'src/routes/files.js'), 'utf8');
  const LOOP = '    for (let i = 0; i < req.files.length; i++) {\n      const file = req.files[i];\n      const name = rename(names[i]);';
  const REFUSE = "      if (!L.ok) { const msg = `nothing was uploaded: this conversation's folder link is not on disk yet (${L.why}) — upload again in a moment`; throw Object.assign(new Error(msg), { status: 503, pullBody: { error: msg, code: 'not-on-disk', notOnDisk: true } }); }\n";
  const refusesFirst = (t) => { const d = t.indexOf('const L = await CA.linkOnDisk('), r = t.indexOf(REFUSE), loop = t.indexOf(LOOP); return d > 0 && r > d && loop > r; };
  ok(verdictOf(refusesFirst(FILES)), 'B-a09e: the upload asks linkOnDisk and REFUSES (503 not-on-disk, nothing placed) before its copy loop when the link is not on disk');
  ok(!refusesFirst(anchored(FILES, REFUSE, '', 'the route reads the door\'s answer')), 'CONTROL (the route that places the files whatever the link\'s answer, in a copy of the text): red');
}
S1.close();
console.log(`\n${fail ? '✗' : '✓'} test-chat-attachments: ${pass} passed, ${fail} failed`);
if (fail) { console.log('FAIL'); process.exit(1); } else { console.log(`ALL PASS (${pass}) — ${Math.round(performance.now() - T0)} ms`); process.exit(0); }
