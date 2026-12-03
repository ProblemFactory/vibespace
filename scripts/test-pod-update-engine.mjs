#!/usr/bin/env node
// test-pod-update-engine — row B-079b, slice 1, unit U2 (主开发 r6762 / r6772 / r6775; the staged form r6791 / r6795): the hub's engine of the fleet's pod update
// (src/server/pod-update-engine.js), the image stamp's one reader (src/image-stamp.js) and the wiring that mounts them. FAST:
// in-process — a loopback express app, a fake presets reader, a store writer whose answer a leg can hold, a scratch data folder.
// THE LAWS, each its leg and its red control:
//   1 nothing answers but «none» and nothing is read, written or pushed unless the instance is of the cluster kind AND a valid
//     target stands — RED: an engine whose kind is forced draws «asked» on a local box
//   2 «at the target» is the GENERATION's alone (r6791): VIBESPACE_POD_GENERATION read ONCE; absent or malformed = round one's
//     behaviour (r6795 (1)); the image stamp, read once, decides nothing — one journal line for the owner's cross-check; the
//     generation never reaches an agent — RED: an engine that reads the generation (or the stamp) at every read; a reader that
//     takes ENOENT for a version
//   3 the flag is ON DISK before the press is answered and names no image, version, reason or contact — RED: an engine that
//     answers before the writer's durable answer
//   4 the presses are a person's (ownerPageWhy): a token caller refused by name, another page by the verdict's word, a stale id,
//     a pod not staged (not-placed) and one at the target (already-there) by name; no refusal writes or pushes — RED: an engine
//     without its verdict answers a token caller 200; a door without the not-placed check records a wish
//   5 no turn, delivery, For-you, inbox, setting or agent module is required — RED: the census reads a planted For-you require
//   6 the owner's reason and contact reach no journal line
//   7 no synchronous call; a stalled read leaves the start free and answers none; every change pushes ONCE the read's body, a
//     refusal pushes nothing — RED: an engine whose withdraw pushes nothing
//   r6772 (b) THE FIRST-SHOWN STAMP: it stands after the target arrives with no page open; a hundred reads move nothing; a new
//     id starts a new stamp — RED: an engine whose read records it
//   r6775 THE SEAM: one named function each for a consent and a withdraw that LANDED, called there and nowhere else
//   the store-read law: torn bytes kept aside before the store starts empty; a failed read holds every press (store-unread)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const express = require('express');

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — the arguments are swapped`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(10); } return false; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const ENG_REL = 'src/server/pod-update-engine.js', STAMP_REL = 'src/image-stamp.js';
const ENG_SRC = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8'), STAMP_SRC = fs.readFileSync(path.join(REPO, STAMP_REL), 'utf8');
const ENG = require(path.join(REPO, ENG_REL));
const POD = require(path.join(REPO, 'src/pod-update-model.js'));
const STAMP = require(path.join(REPO, STAMP_REL));
const M = mutantCopies('pue', REPO);
const ROOT = scratch('pue');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
let dirs = 0;
const newDir = () => { const d = path.join(ROOT, 'data-' + (++dirs)); fs.mkdirSync(d, { recursive: true }); return d; };

// made-up names and values only (public repository)
const REASON_WORD = 'plantedreasonword', CONTACT_WORD = 'plantedcontactword';
const T = { id: '2026-12-a', image: '9.9.9', reason: { en: `Security fixes ${REASON_WORD}.`, ja: `セキュリティ修正 ${REASON_WORD}。` }, deadline: '2026-12-08T00:00:00Z', paused: false, minutes: 4, contact: `the help channel ${CONTACT_WORD}`, appFloor: '2.400.0' };
const T2 = { ...T, id: '2026-12-b' };
const PAGE = { 'sec-fetch-site': 'same-origin' };
const CLUSTER_ENV = { VIBESPACE_INSTANCE_NAME: 'pod-a', VIBESPACE_POD_GENERATION: '2026-11-z' };   // built on the road, from an older generation

/** a presets reader of the cluster presets' shape: fleet(), onChange(), dir; the release's staged mark follows the target's id
 *  unless named; set() moves the fleet fields and tells its listeners */
const stagedFor = (pu) => (pu && typeof pu === 'object' && typeof pu.id === 'string' ? pu.id : null);
function presetsOf(podUpdate, dir = path.join(ROOT, 'presets'), staged = stagedFor(podUpdate)) {
  const fleetOf = (pu, st) => (pu === undefined ? null : { podUpdate: pu, ...(st ? { podStaged: st } : {}) });
  let fleet = fleetOf(podUpdate, staged);
  const fns = new Set();
  return { dir, fleet: () => (fleet ? { ...fleet } : null), onChange: (fn) => { fns.add(fn); return () => fns.delete(fn); },
    set(pu, st = stagedFor(pu)) { fleet = fleetOf(pu, st); for (const fn of fns) fn({ kinds: ['fleet'] }); } };
}
/** a store writer whose durable answer a leg holds, fails or gives; `disk` = the bytes produce() gave when a write LANDED */
function writerOf(mode = 'ok') {
  const w = { asks: 0, durables: 0, disk: null, held: [], mode, produce: null };
  w.dirty = (file, o) => { w.asks++; w.produce = o.produce; w.file = file; };
  w.durable = (file, { answer }) => { w.durables++; const go = (good) => { if (good) w.disk = w.produce(); answer(good); }; if (w.mode === 'hold') w.held.push(go); else go(w.mode === 'ok'); return Promise.resolve(); };
  w.release = (good = true) => { for (const g of w.held.splice(0)) g(good); };
  w.flag = () => (w.produce ? POD.parseFlag(w.produce()) : null);
  return w;
}
/** the stamp's reader, counted */
function stampOf(version) { const s = { n: 0 }; s.read = () => { s.n++; return Promise.resolve(version ? { version } : { unknown: 'absent' }); }; return s; }
const capture = () => { const lines = []; return { lines, log: { log: (...a) => lines.push(a.join(' ')), warn: (...a) => lines.push('W ' + a.join(' ')), error: (...a) => lines.push('E ' + a.join(' ')) } }; };

const open = [];
/** one engine on a loopback express app (the hub's own json body parser before it, as server.js mounts it) */
async function serve(o = {}) {
  const clock = o.clock || { t: 5000 };
  const stamp = o.stamp || stampOf('9.9.8');
  const writer = 'writer' in o ? o.writer : writerOf();
  const cap = capture();
  const dataDir = o.dataDir || newDir();
  const presets = o.presets || presetsOf(T);
  const pushes = [];
  const app = express(); app.use(express.json());
  const eng = (o.mod || ENG).create({ app, dataDir, presets, env: o.env || { ...CLUSTER_ENV }, appVersion: o.appVersion || '2.400.0', broadcast: (m) => pushes.push(m), log: cap.log, now: () => clock.t,
    writer, readStamp: o.readStamp || stamp.read, ...(o.fsp ? { fsp: o.fsp } : {}) });
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const call = (method, p, body, headers = {}) => new Promise((resolve, reject) => {
    const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    const req = http.request({ host: '127.0.0.1', port, method, path: p, headers: { ...(data ? { 'content-type': 'application/json', 'content-length': data.length } : {}), ...headers } }, (res) => {
      let b = ''; res.setEncoding('utf8'); res.on('data', (c) => { b += c; }); res.on('end', () => { let j = null; try { j = JSON.parse(b); } catch { } resolve({ status: res.statusCode, body: j }); });
    });
    req.on('error', reject); if (data) req.write(data); req.end();
  });
  const s = { eng, pushes, stamp, writer, clock, cap, dataDir, presets, origin: `http://127.0.0.1:${port}`,
    get: (p = '/api/pod-update', h = {}) => call('GET', p, undefined, h), post: (p, body, h = PAGE) => call('POST', p, body, h),
    close: () => new Promise((r) => { eng.stop(); srv.close(() => r()); }) };
  open.push(s);
  return s;
}
const engineMutant = (from, to, tag) => M.load(ENG_REL, anchored(ENG_SRC, from, to, tag), tag);
const CONSENT = '/api/pod-update/consent', WITHDRAW = '/api/pod-update/withdraw';
const codeOf = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');

// ═══ LAW 1 ════════════════════════════════════════════════════════════════
console.log('law 1: nothing answers but none unless the instance is of the cluster kind AND a valid target stands');
{
  const local = await serve({ env: {}, presets: presetsOf(T, null) });
  await local.eng.ready;
  const g = await local.get(), c = await local.post(CONSENT, { id: T.id }), w = await local.post(WITHDRAW, { id: T.id });
  ok(local.eng.kind === 'local' && same(g.body, { ok: true, state: 'none' }) && c.status === 409 && c.body.code === 'none' && w.status === 409 && w.body.code === 'none', 'a local box (no instance name, no presets folder — the release\'s instanceKindOf): the read says none, both presses none 409', [g, c, w]);
  ok(local.stamp.n === 0 && local.writer.asks === 0 && local.pushes.length === 0 && fs.readdirSync(local.dataDir).length === 0 && local.cap.lines.length === 0, 'it reads nothing (no stamp, no store), writes nothing, pushes nothing, says nothing');
  for (const [what, pu] of [['no target', undefined], ['a malformed target (the 30th of February)', { ...T, deadline: '2026-02-30T00:00:00Z' }], ['a word', 'yes']]) {
    const s = await serve({ presets: presetsOf(pu) });
    await s.eng.ready;
    const r = [await s.get(), await s.post(CONSENT, { id: T.id }), await s.post(WITHDRAW, { id: T.id })];
    ok(same(r[0].body, { ok: true, state: 'none' }) && r[1].body.code === 'none' && r[2].body.code === 'none' && s.writer.asks === 0 && s.pushes.length === 0, `a cluster pod with ${what}: none, nothing written, nothing pushed`, r);
  }
  const forced = engineMutant('const instanceKind = kind || instanceKindOf(env, { presetsDir: presets && presets.dir ? presets.dir : null });', "const instanceKind = 'cluster';", 'kind-forced');
  const red = await serve({ mod: forced, env: {}, presets: presetsOf(T, null) });
  await red.eng.ready;
  ok((await red.get()).body.state === 'asked', 'RED control: an engine whose kind is forced draws «asked» on the local box (the leg above bites)');
}

// ═══ LAW 2 ════════════════════════════════════════════════════════════════
console.log('law 2: «at the target» is the generation\'s alone — read ONCE; the image stamp is the owner\'s cross-check only');
{
  const env = { ...CLUSTER_ENV };
  const s = await serve({ env });
  await s.eng.ready;
  ok((await s.get()).body.state === 'asked', 'built from an older generation (2026-11-z), the release staged with the target: asked');
  env.VIBESPACE_POD_GENERATION = T.id;
  for (let i = 0; i < 5; i++) await s.get();
  s.presets.set(T2); s.presets.set(T);
  ok((await s.get()).body.state === 'asked', 'the generation is read ONCE at the start: a changed environment moves nothing after it');
  const done = await serve({ env: { ...CLUSTER_ENV, VIBESPACE_POD_GENERATION: T.id } });
  await done.eng.ready;
  ok(same((await done.get()).body, { ok: true, state: 'done' }), 'a pod BUILT from the target\'s generation: done, and the read says nothing more');
  const bad = [];
  for (const g of [undefined, '', 'BAD_VALUE', '2026-12-A', '-a']) {
    const e = await serve({ env: { VIBESPACE_INSTANCE_NAME: 'pod-a', ...(g === undefined ? {} : { VIBESPACE_POD_GENERATION: g }) }, presets: presetsOf(T, undefined, null) });
    await e.eng.ready;
    const st = (await e.get()).body.state;
    if (st !== 'asked') bad.push({ g, st });
  }
  ok(bad.length === 0, 'NO generation — absent, empty or MALFORMED (r6795 (1)) — is never «another»: round one\'s behaviour, asked even with no staged mark', bad);
  const unplaced = await serve({ presets: presetsOf(T, undefined, '2026-11-z') });
  await unplaced.eng.ready;
  const np = await unplaced.get();
  ok(np.body.state === 'not-placed' && np.body.target.id === T.id && np.body.firstShownAt === null && np.body.wish === null, 'a generation stands and this release\'s staged mark is another id: not-placed (drawn, no button) — its firstShownAt null (r6820: a number or none)', np.body);
  const perRead = engineMutant('    kind: instanceKind, target: targetNow(), generation, staged: stagedNow(), app: app_, store,', '    kind: instanceKind, target: targetNow(), generation: POD.idOf(env.VIBESPACE_POD_GENERATION), staged: stagedNow(), app: app_, store,', 'generation-at-every-read');
  const envR = { ...CLUSTER_ENV };
  const r0 = await serve({ mod: perRead, env: envR });
  await r0.eng.ready;
  envR.VIBESPACE_POD_GENERATION = T.id;
  ok((await r0.get()).body.state === 'done', 'RED control: an engine that reads the generation at every read moves with the environment (the leg above bites)');
  // the stamp: read once, the owner's cross-check only — it decides nothing
  const s2 = await serve();
  await s2.eng.ready;
  for (let i = 0; i < 20; i++) await s2.get();
  await s2.post(CONSENT, { id: T.id }); await s2.post(WITHDRAW, { id: T.id });
  ok(s2.stamp.n === 1, `the stamp read ONCE at the start — never at a read, a press or a target move (${s2.stamp.n})`);
  const states = [];
  for (const v of [null, T.image, 'dev', '9.9.8']) { const e = await serve({ stamp: stampOf(v) }); await e.eng.ready; states.push((await e.get()).body.state); }
  ok(states.every((x) => x === 'asked'), 'the stamp decides NOTHING: unknown, equal to the target\'s image, «dev» or another version — the pod still asks (its generation differs)', states);
  const cross = await serve({ env: { ...CLUSTER_ENV, VIBESPACE_POD_GENERATION: T.id }, stamp: stampOf('9.9.8') });
  await cross.eng.ready;
  const same9 = await serve({ env: { ...CLUSTER_ENV, VIBESPACE_POD_GENERATION: T.id }, stamp: stampOf(T.image) });
  await same9.eng.ready;
  const behind = await serve({ stamp: stampOf('9.9.8') });
  await behind.eng.ready;
  const crossLine = (c) => c.cap.lines.filter((l) => /a cross-check for the administrator/.test(l));
  ok(crossLine(cross).length === 1 && crossLine(cross)[0].includes('built for 2026-12-a, whose image is 9.9.9, but the image stamp reads 9.9.8') && crossLine(same9).length === 0 && crossLine(behind).length === 0 && (await cross.get()).body.state === 'done', 'THE OWNER\'s CROSS-CHECK: built for the target\'s generation with another image stamp — ONE journal line, the state still done; the same image or a pod not at the generation: no line', cross.cap.lines);
  // the stamp's one reader, through the REAL file: never a guess
  const sd = path.join(ROOT, 'stamps'); fs.mkdirSync(sd, { recursive: true });
  const put = (name, text) => { const f = path.join(sd, name); fs.writeFileSync(f, text); return f; };
  const cases = [
    ['absent', path.join(sd, 'none.json'), 'absent'], ['a folder (unreadable)', sd, 'unreadable'], ['«dev»', put('dev.json', '{"version":"dev","built":"x","codename":"y"}'), 'dev'],
    ['«DEV»', put('dev2.json', '{"version":"DEV"}'), 'dev'], ['not JSON', put('nj.json', '{"version":'), 'not-json'], ['oversized', put('big.json', JSON.stringify({ version: '9.9.8', pad: 'x'.repeat(5000) })), 'oversized'],
    ['another shape', put('shape.json', '{"version":"9 9 8"}'), 'bad-shape'], ['no version', put('nov.json', '{"built":"x"}'), 'bad-shape'], ['an array', put('arr.json', '["9.9.8"]'), 'bad-shape']];
  const wrong = [];
  for (const [what, file, want] of cases) { const a = await STAMP.readImageStamp({ file }); if (a.unknown !== want || 'version' in a) wrong.push({ what, a }); }
  ok(wrong.length === 0, 'the real reader: absent, a folder, «dev», «DEV», not JSON, oversized, another shape, no version, an array ⇒ UNKNOWN by name, never a version', wrong);
  const good = put('good.json', '{"version":"9.9.8","built":"2026-11-30T00:00:00Z","codename":"made-up"}');
  ok(same(await STAMP.readImageStamp({ file: good }), { version: '9.9.8' }), 'a stamp of the image\'s shape reads its version');
  const oat = fs.readFileSync(path.join(REPO, 'src/claude-oat-probe.js'), 'utf8');
  ok(STAMP.IMAGE_STAMP_PATH === '/usr/share/vibespace/image.json' && oat.includes(`fs.existsSync('${STAMP.IMAGE_STAMP_PATH}')`), 'THE TWIN (src/claude-oat-probe.js machineKind: existence only) names the same path as the one reader of its content');
  const perStamp = engineMutant('    res.json(view());   // from memory; a read writes nothing', '    readStamp(); res.json(view());', 'stamp-at-every-read');
  const r1 = await serve({ mod: perStamp });
  await r1.eng.ready;
  for (let i = 0; i < 5; i++) await r1.get();
  ok(r1.stamp.n === 6, `RED control: an engine that reads the stamp at every GET reads it ${r1.stamp.n} times`);
  const guess = M.load(STAMP_REL, anchored(STAMP_SRC, "    answer = code === 'ENOENT' ? { unknown: 'absent' } : { unknown: 'unreadable', code };", "    answer = code === 'ENOENT' ? { version: '0.0.1' } : { unknown: 'unreadable', code };", 'enoent-is-a-version'), 'enoent-is-a-version');
  ok('version' in (await guess.readImageStamp({ file: path.join(sd, 'none.json') })), 'RED control: a reader that takes ENOENT for a version answers a version for an absent stamp (the reader\'s row above bites)');
  // the generation never reaches an agent, and the hub's env list names it (test-architecture §113)
  const AE = require(path.join(REPO, 'src/agent-env.js'));
  const handed = AE.agentEnv({ PATH: '/usr/bin', VIBESPACE_POD_GENERATION: T.id, VIBESPACE_INSTANCE_NAME: 'pod-a' });
  const knobs = JSON.parse(fs.readFileSync(path.join(REPO, 'src/hub-env-knobs.json'), 'utf8'));
  ok(!('VIBESPACE_POD_GENERATION' in handed) && knobs.knobs.includes('VIBESPACE_POD_GENERATION') && !fs.readFileSync(path.join(REPO, 'src/agent-env.js'), 'utf8').includes('VIBESPACE_POD_GENERATION'), 'the generation is never handed to an agent (agentEnv drops it; its keep list does not name it); the hub\'s env list names it');
}

// ═══ LAW 3 ════════════════════════════════════════════════════════════════
console.log('law 3: the flag is on disk before the press is answered, and names nothing of the cluster');
{
  const w = writerOf('hold');
  const s = await serve({ writer: w });
  await s.eng.ready;
  let answered = false;
  const p = s.post(CONSENT, { id: T.id }).then((r) => { answered = true; return r; });
  await sleep(300);
  ok(!answered && w.held.length === 1 && (await s.get()).body.state === 'asked' && s.pushes.length === 1, 'while the writer holds the flag the press is NOT answered, the read still says asked, nothing is pushed (memory moves when it LANDED)');
  s.clock.t = 7000; w.release(true);
  const r = await p;
  ok(r.status === 200 && r.body.state === 'waiting' && r.body.variant === 'by-hand' && same(r.body.wish, { by: 'person', at: 5000 }), 'the answer after it landed: waiting, by-hand, the wish at the press\'s time', r);
  const disk = w.disk, fl = POD.parseFlag(disk);
  ok(fl && fl.targetId === T.id && same(fl.wish, { by: 'person', at: 5000 }) && Object.keys(JSON.parse(disk)).every((k) => POD.FLAG_KEYS.includes(k)), 'the bytes on disk at the answer: the flag with the wish, only the flag\'s keys', disk);
  ok(!disk.includes(T.image) && !disk.includes('2.400.0') && !disk.includes(REASON_WORD) && !disk.includes(CONTACT_WORD) && !disk.includes('9.9.8'), 'the flag names no image, no version, no reason and no contact');
  const w2 = writerOf('fail');
  const s2 = await serve({ writer: w2 });
  await s2.eng.ready;
  const n0 = s2.pushes.length;
  const f = await s2.post(CONSENT, { id: T.id });
  ok(f.status === 503 && f.body.code === 'not-written' && f.body.error === POD.REFUSALS['not-written'].words && (await s2.get()).body.state === 'asked' && s2.pushes.length === n0 && w2.flag().wish === null, 'a flag that could not land: not-written by name, the read still says asked, nothing pushed, the next write carries the flag WITHOUT the wish', f);
  const early = engineMutant('      try { W().durable(file, { answer }); } catch { answer(false); }', '      answer(true);', 'answer-before-disk');
  const w3 = writerOf('hold');
  const r3 = await serve({ mod: early, writer: w3 });
  await r3.eng.ready;
  let early3 = false; r3.post(CONSENT, { id: T.id }).then(() => { early3 = true; });
  await until(() => early3, 1000);
  ok(early3 && w3.disk === null, 'RED control: an engine that answers before the writer\'s durable answer answers while nothing is on disk');
  // the REAL store writer: the file on disk holds the wish when the answer arrives
  const real = await serve({ writer: null });
  await real.eng.ready;
  const rr = await real.post(CONSENT, { id: T.id });
  let onDisk = null; try { onDisk = POD.parseFlag(fs.readFileSync(path.join(real.dataDir, 'pod-update.json'), 'utf8')); } catch { onDisk = null; }
  ok(rr.status === 200 && onDisk && onDisk.wish && onDisk.wish.by === 'person' && onDisk.targetId === T.id, 'the real store writer: at the answer the file on the pod\'s own volume holds the wish', { rr, onDisk });
}

// ═══ LAW 4 ════════════════════════════════════════════════════════════════
console.log('law 4: the presses are a person\'s — every refusal by name, none writes or pushes');
{
  const s = await serve();
  await s.eng.ready;
  const n0 = s.pushes.length, a0 = s.writer.asks;
  const got = [];
  for (const tok of ['vsst_' + 'x'.repeat(24), 'jbt_' + 'y'.repeat(24), 'vsak_' + 'z'.repeat(24)]) for (const p of [CONSENT, WITHDRAW]) { const r = await s.post(p, { id: T.id }, { authorization: 'Bearer ' + tok, ...PAGE }); got.push(`${r.status} ${r.body.code}`); }
  ok(got.every((x) => x === '403 bearer'), 'a token caller (vsst_, jbt_, an automation key) is refused BY NAME on both presses, even beside a page header', got);
  const pages = [];
  for (const [h, why] of [[{ 'sec-fetch-site': 'cross-site' }, 'cross-site'], [{ 'sec-fetch-site': 'same-site' }, 'same-site'], [{ origin: 'https://elsewhere.example.test' }, 'origin'], [{}, 'no-browser']]) {
    const r = await s.post(CONSENT, { id: T.id }, h);
    pages.push(r.status === 403 && r.body.code === 'not-the-page' && r.body.why === why ? 'ok' : JSON.stringify(r));
  }
  ok(pages.every((x) => x === 'ok'), 'another site, a sibling site, a foreign Origin and a request with no page header: not-the-page with the verdict\'s own word (ownerPageWhy)', pages);
  const stale = await s.post(CONSENT, { id: '2026-11-z' }), staleW = await s.post(WITHDRAW, { id: '2026-11-z' }), bad = await s.post(CONSENT, { id: 'a b' }), none = await s.post(CONSENT, {});
  ok(stale.status === 409 && stale.body.code === 'not-the-target' && stale.body.target === T.id && staleW.body.code === 'not-the-target' && bad.status === 400 && bad.body.code === 'bad-request' && none.body.code === 'bad-request', 'an id that is not the standing target\'s: not-the-target, naming the standing id; no id or one of another shape: bad-request', [stale, bad, none]);
  const np = await serve({ presets: presetsOf(T, undefined, '2026-11-z') });
  await np.eng.ready;
  const npc = await np.post(CONSENT, { id: T.id }), npw = await np.post(WITHDRAW, { id: T.id });
  const at = await serve({ env: { ...CLUSTER_ENV, VIBESPACE_POD_GENERATION: T.id } });
  await at.eng.ready;
  const atP = at.pushes.length;
  const atc = await at.post(CONSENT, { id: T.id }), atw = await at.post(WITHDRAW, { id: T.id });
  ok(npc.status === 409 && npc.body.code === 'not-placed' && npc.body.error === POD.REFUSALS['not-placed'].words && npw.status === 200 && npw.body.state === 'not-placed' && np.writer.durables === 0
    && atc.status === 409 && atc.body.code === 'already-there' && atw.status === 409 && atw.body.code === 'already-there' && at.writer.durables === 0 && at.pushes.length === atP,
    'r6791: a consent on a pod whose release is not staged is refused not-placed by name; on a pod at the target already-there (a withdraw too); nothing written, nothing pushed', { npc: npc.body, atc: atc.body, atw: atw.body });
  const noPlaced = engineMutant("      if (g.notice.state === 'not-placed') return refuse(res, 'not-placed');\n", '', 'no-not-placed-door');
  const redNp = await serve({ mod: noPlaced, presets: presetsOf(T, undefined, '2026-11-z') });
  await redNp.eng.ready;
  const rn = await redNp.post(CONSENT, { id: T.id });
  ok(rn.status === 200 && redNp.writer.durables === 1, 'RED control: a door without the not-placed check records a wish on a pod not staged (the refusal above bites)', rn);
  const gb = await s.get('/api/pod-update', { authorization: 'Bearer ' + 'vsst_' + 'x'.repeat(24) });
  ok(gb.status === 403 && gb.body.code === 'agent_forbidden', 'the read refuses a token caller too (the person\'s page only)', gb);
  ok(s.pushes.length === n0 && s.writer.asks === a0 && s.writer.durables === 0 && (await s.get()).body.state === 'asked', 'no refusal wrote, pushed or moved the state');
  const own = await s.post(CONSENT, { id: T.id }, { origin: s.origin });
  ok(own.status === 200 && own.body.state === 'waiting', 'the page\'s own Origin (a browser that sends no Sec-Fetch-Site) presses', own);
  const open4 = engineMutant("  function verdictOf(req) { const why = ownerPageWhy(req); return why === 'bearer' ? ['bearer'] : why ? ['not-the-page', { why }] : null; }", '  function verdictOf(req) { return null; }', 'no-verdict');
  const red = await serve({ mod: open4 });
  await red.eng.ready;
  const rb = await red.post(CONSENT, { id: T.id }, { authorization: 'Bearer ' + 'vsst_' + 'x'.repeat(24) });
  ok(rb.status === 200, 'RED control: an engine without its verdict answers a token caller 200 (the refusal above bites)', rb);
  const openRead = engineMutant("    if (pressBearer(req.headers)) return res.status(403).json({ ok: false, error: 'the person\\'s page only', code: 'agent_forbidden' });\n", '', 'read-no-bearer');
  const redR = await serve({ mod: openRead });
  await redR.eng.ready;
  const rr = await redR.get('/api/pod-update', { authorization: 'Bearer ' + 'vsst_' + 'x'.repeat(24) });
  ok(rr.status === 200, 'RED control: a read without its bearer check answers a token caller 200 (the read\'s refusal above bites)', rr);
  const auth = fs.readFileSync(path.join(REPO, 'scripts/test-auth.mjs'), 'utf8');
  ok(/'src\/server\/pod-update-engine\.js'\]\) ok\((?:verdictOf\()?c\.rows\.some\(\(r\) => r\.file === want\)/.test(auth), 'test-auth\'s route census reads this file: both presses are driven through the real sign-in gate there');
}

// ═══ LAWS 5 AND 6 ═════════════════════════════════════════════════════════
console.log('laws 5 and 6: no turn, delivery, For-you, setting or agent module; the owner\'s text in no journal line');
{
  const ALLOWED = new Set(['path', 'fs', '../pod-update-model.js', '../image-stamp.js', '../write-origin.js', '../hub-act-policy.js', '../store-read.js', '../store-read-hold.js', '../store-writer.js', '../../package.json', 'express', './pod-update-quiet-facts.js' /* U7: the quiet rule's facts, memory only */, '../pod-release-wire.js', 'http', 'https', 'crypto']);
  const reqsOf = (src) => [...codeOf(src).matchAll(/require\(\s*'([^']+)'\s*\)/g)].map((m) => m[1]);
  const outside = (src) => reqsOf(src).filter((r) => !ALLOWED.has(r));
  ok(reqsOf(ENG_SRC).length >= 8 && outside(ENG_SRC).length === 0, 'the engine requires a closed list (the model, the stamp, the verdict, the kind, the store read, its hold, the writer, the version; K2: the wire, http, https and crypto for the ONE signed call)', reqsOf(ENG_SRC));
  const planted = ENG_SRC.replace("const SR = require('../store-read.js');", "const SR = require('../store-read.js');\nconst TODOS = require('../user-todos.js');");
  ok(planted !== ENG_SRC && outside(planted).join() === '../user-todos.js', 'RED control: the census names a planted For-you require');
  ok(!/(?:^|[^\w.])t\s*\(|\btr\s*\(|\bi18n\b/.test(codeOf(ENG_SRC)) && !/\bpressOf\s*\(/.test(codeOf(ENG_SRC)), 'the engine hands nothing to the dictionary and mints no press (no turn: nothing for test-spend-paths §2b)');
  const s = await serve({ env: { ...CLUSTER_ENV, VIBESPACE_POD_GENERATION: T.id }, stamp: stampOf(null) });
  await s.eng.ready;
  const s2 = await serve();
  await s2.eng.ready;
  await s2.post(CONSENT, { id: T.id }); await s2.post(WITHDRAW, { id: T.id }); s2.presets.set(T2); s2.presets.set(undefined); s2.presets.set(T);
  const lines = [...s.cap.lines, ...s2.cap.lines];
  ok(s.cap.lines.some((l) => /built for 2026-12-a, whose image is 9\.9\.9, but the image stamp reads nothing usable \(absent\)/.test(l)) && lines.every((l) => !l.includes(REASON_WORD) && !l.includes(CONTACT_WORD)), `no journal line carries the planted reason or contact (${lines.length} lines; the owner's cross-check said once)`, lines);
  ok(s2.pushes.some((m) => m.target && m.target.reason && m.target.reason.en.includes(REASON_WORD)), 'the reason leaves the engine only in the read\'s body and its push (to the person\'s pages)');
}

// ═══ LAW 7 ════════════════════════════════════════════════════════════════
console.log('law 7: nothing synchronous; a stalled read leaves the start free; every change pushed once');
{
  ok(!/\b\w+Sync\s*\(/.test(codeOf(ENG_SRC)) && !/\b\w+Sync\s*\(/.test(codeOf(STAMP_SRC)), 'no synchronous call in the engine or the stamp reader');
  const stall = await serve({ readStamp: () => new Promise(() => { }), fsp: { readFile: () => new Promise(() => { }) } });
  const g = await stall.get(), c = await stall.post(CONSENT, { id: T.id });
  ok(same(g.body, { ok: true, state: 'none' }) && c.status === 503 && c.body.code === 'store-unread' && stall.pushes.length === 0, 'a stamp read and a store read that never answer: create() returned, the read answers none, a press is refused store-unread by name (the store has not answered), nothing pushed', { g: g.body, c: c.body });
  const s = await serve();
  await s.eng.ready;
  const steps = [];
  const step = async (what, fn) => { const n = s.pushes.length; await fn(); const g2 = await s.get(); const last = s.pushes[s.pushes.length - 1]; steps.push({ what, pushed: s.pushes.length - n, same: !!last && same({ ...last, type: undefined }, { ...g2.body, type: undefined }) && last.type === 'pod-update' }); };
  steps.push({ what: 'the start (the stamp and the store answered)', pushed: s.pushes.length, same: same({ ...s.pushes[0], type: undefined }, { ...(await s.get()).body, type: undefined }) });
  await step('consent', () => s.post(CONSENT, { id: T.id }));
  await step('withdraw', () => s.post(WITHDRAW, { id: T.id }));
  await step('a new id', async () => { s.clock.t = 9000; s.presets.set(T2); });
  await step('the target gone', async () => { s.presets.set(undefined); });
  const n = s.pushes.length;
  await s.post(CONSENT, { id: T.id }, { 'sec-fetch-site': 'cross-site' }); await s.get();
  ok(steps.every((x) => x.pushed === 1 && x.same) && s.pushes.length === n, 'the start, a consent, a withdraw, a new id and the target gone each push ONCE the read\'s own body; a refusal and a read push nothing', steps);
  const quiet = engineMutant('      afterWithdrawLanded(flag);\n      settle();\n', '      afterWithdrawLanded(flag);\n', 'withdraw-no-push');
  const red = await serve({ mod: quiet });
  await red.eng.ready;
  await red.post(CONSENT, { id: T.id });
  const before = red.pushes.length;
  await red.post(WITHDRAW, { id: T.id });
  ok(red.pushes.length === before, 'RED control: an engine whose withdraw does not settle pushes nothing at the withdraw (the leg above bites)');
}

// ═══ r6772 (b): THE FIRST-SHOWN STAMP ═════════════════════════════════════
console.log('r6772 (b): the first-shown stamp — recorded by the hub, never by a read');
{
  const s = await serve();
  await s.eng.ready;
  const f0 = s.writer.flag();
  ok(f0 && f0.targetId === T.id && f0.firstShownAt === 5000 && f0.wish === null, 'the target arrived with NO page open: the stamp stands (the flag holds it at the hub\'s own time)', f0);
  const asks = s.writer.asks;
  for (let i = 0; i < 100; i++) { s.clock.t = 5000 + i; await s.get(); }
  ok(s.writer.asks === asks && s.writer.flag().firstShownAt === 5000 && (await s.get()).body.firstShownAt === 5000, 'a hundred reads move nothing (no write asked, the stamp the same)');
  s.clock.t = 9000; s.presets.set(T2);
  ok(s.writer.flag().targetId === T2.id && s.writer.flag().firstShownAt === 9000 && (await s.get()).body.firstShownAt === 9000, 'a new id starts a new stamp');
  const np = await serve({ presets: presetsOf(T, undefined, '2026-11-z') });
  await np.eng.ready;
  const before = np.writer.flag();
  np.clock.t = 7000; np.presets.set(T);
  ok(before === null && np.writer.flag().firstShownAt === 7000 && (await np.get()).body.firstShownAt === 7000, 'not-placed starts no first-shown stamp (nothing is offered yet); the moment this release is staged and the notice asks, it stands', { before, after: np.writer.flag() });
  const reads = engineMutant('    res.json(view());   // from memory; a read writes nothing', '    if (flag) { flag = { ...flag, firstShownAt: now() }; ask(); } res.json(view());', 'read-records');
  const red = await serve({ mod: reads });
  await red.eng.ready;
  red.clock.t = 6000; await red.get();
  ok(red.writer.flag().firstShownAt === 6000, 'RED control: an engine whose read records the stamp moves it (the leg above bites)');
}

// ═══ THE REST OF THE ROAD ═════════════════════════════════════════════════
console.log('the road: at the target, another id\'s wish, app-first, paused, the store-read law, the seam, the wiring');
{
  const d1 = newDir();
  fs.writeFileSync(path.join(d1, 'pod-update.json'), POD.flagBytes({ v: 1, targetId: T.id, firstShownAt: 1, wish: { by: 'person', at: 2 } }));
  const done = await serve({ dataDir: d1, env: { ...CLUSTER_ENV, VIBESPACE_POD_GENERATION: T.id }, stamp: stampOf('9.9.8') });
  await done.eng.ready;
  const fd = done.writer.flag();
  ok(same((await done.get()).body, { ok: true, state: 'done' }) && fd && fd.wish === null && fd.doneAt === 5000 && fd.doneBy === 'person', 'AT THE TARGET (the generation, whatever the stamp) with this id\'s wish standing: the wish is closed (doneAt, doneBy) — a record, never the verdict — and the read says done', fd);
  const d2 = newDir();
  fs.writeFileSync(path.join(d2, 'pod-update.json'), POD.flagBytes({ v: 1, targetId: '2026-11-z', firstShownAt: 1, wish: { by: 'person', at: 2 } }));
  const other = await serve({ dataDir: d2 });
  await other.eng.ready;
  const fo = other.writer.flag();
  ok(fo && fo.targetId === T.id && fo.wish === null && fo.firstShownAt === 5000 && (await other.get()).body.state === 'asked', 'a wish of ANOTHER id is dropped: the new id starts its own record, asked', fo);
  const first = await serve({ appVersion: '2.399.0' });
  await first.eng.ready;
  const af = await first.post(CONSENT, { id: T.id }), aw = await first.post(WITHDRAW, { id: T.id });
  ok((await first.get()).body.state === 'app-first' && af.status === 409 && af.body.code === 'app-first' && aw.status === 200 && aw.body.state === 'app-first', 'app-first: the read says so, a consent is refused by name, a withdraw with nothing to take back answers the same body');
  const paused = await serve({ presets: presetsOf({ ...T, paused: true }) });
  await paused.eng.ready;
  const pc = await paused.post(CONSENT, { id: T.id });
  ok((await paused.get()).body.state === 'waiting' && pc.body.variant === 'paused', 'r6772 (d): a paused target still asks; a consent is kept and reads waiting, paused');
  const kept = await serve();
  await kept.eng.ready;
  await kept.post(CONSENT, { id: T.id });
  kept.presets.set({ ...T, appFloor: '9.0.0' });
  const kb = (await kept.get()).body;
  ok(kb.state === 'app-first' && kb.wish === null && kept.writer.flag().wish && kept.writer.flag().wish.by === 'person', 'r6820 (2): a consent given, then the floor raised: the body says app-first with NO wish (the wish is in the body only in waiting) while the flag keeps the consent', { kb, flag: kept.writer.flag() });
  const again = await serve();
  await again.eng.ready;
  await again.post(CONSENT, { id: T.id });
  const dur = again.writer.durables;
  const twice = await again.post(CONSENT, { id: T.id });
  ok(twice.status === 200 && twice.body.state === 'waiting' && again.writer.durables === dur, 'a second consent while waiting answers the same body and writes nothing (a pod with no road: K2 renews wish.at only where a call can follow — scripts/test-pod-release-call.mjs)');
  // the store-read law: torn bytes kept aside, then empty; a read that fails holds every press
  const d3 = newDir();
  fs.writeFileSync(path.join(d3, 'pod-update.json'), '{"v":1,"targetId":"torn');
  const torn = await serve({ dataDir: d3 });
  const lifted = await until(() => torn.eng.view().state === 'asked');
  ok(lifted && fs.readdirSync(d3).some((f) => f.startsWith('pod-update.json.corrupt-')), 'TORN BYTES: kept aside beside the store (pod-update.json.corrupt-…), then the store starts empty and the notice stands', fs.readdirSync(d3));
  const d4 = newDir();
  fs.mkdirSync(path.join(d4, 'pod-update.json'));
  const held = await serve({ dataDir: d4 });
  await held.eng.ready;
  const hp = await held.post(CONSENT, { id: T.id });
  ok(hp.status === 503 && hp.body.code === 'store-unread' && (await held.get()).body.state === 'none' && held.writer.asks === 0 && held.cap.lines.some((l) => /pod-update\.json could not be read/.test(l)), 'A READ THAT FAILED: held — the read says none, a press is refused store-unread by name, nothing is written, the journal says so', [hp, held.cap.lines]);
  // r6775: the seam
  const code = codeOf(ENG_SRC);
  const calls = (name) => (code.match(new RegExp(`\\b${name}\\(`, 'g')) || []).length;
  const consentBody = code.slice(code.indexOf('  function consent('), code.indexOf('  function withdraw('));
  const withdrawBody = code.slice(code.indexOf('  function withdraw('), code.indexOf('  const router = '));
  // U7 (memo-3 :151): the quiet road's end reaches THE SAME consent seam a press does, and a quiet wish taken down (the first
  // activity, «Not now») reaches the withdraw seam — restated: each defined once, the consent seam called by a press and the quiet
  // road, the withdraw seam by a withdraw, the take-down and «Not now»
  ok(calls('afterConsentLanded') === 3 && calls('afterWithdrawLanded') === 4 && consentBody.indexOf('afterConsentLanded(') > consentBody.indexOf('await land(') && withdrawBody.indexOf('afterWithdrawLanded(') > withdrawBody.indexOf('await land('), 'r6775 THE SEAM: one named function for a consent that LANDED and one for a withdraw, each defined once, called after its flag landed (U7: the consent seam by a press and the quiet road\'s end, the withdraw seam by a withdraw, the take-down and «Not now»)');
  // the wiring (r6772 (a)): mounted by the presets wiring, after the sign-in gate; the read among the start's smoke reads
  const wiring = fs.readFileSync(path.join(REPO, 'src/server/integrations-wiring.js'), 'utf8'), sentinel = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/boot-sentinel-gets.json'), 'utf8'));
  const server = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  ok(wiring.includes("require('./pod-update-engine.js').create({ app, dataDir, presets: reader,") && !server.includes('pod-update') && sentinel.smoke.includes('/api/pod-update') && server.indexOf('app.use(auth.middleware());') >= 0 && server.indexOf('app.use(auth.middleware());') < server.indexOf("require('./src/server/integrations-wiring.js').create("), 'the engine is made by the presets wiring on its reader (server.js names it nowhere), which server.js creates AFTER the sign-in gate; the read is a smoke read of the start');
}

for (const s of open) { try { await s.close(); } catch { } }
for (const row of copiesCensus(M.files, M.dir, REPO, { minCopies: 9 })) ok(row.pass, row.name, row.detail);
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
