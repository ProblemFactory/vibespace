#!/usr/bin/env node
// test-channel-groups' §2b, §3g, §3g2 AND §4d2, MOVED VERBATIM TO THE HEAVY TIER (B-7e49, lane bl-tests-a, 主开发 r6517): §2b a torn
// groups.json HELD (damaged), never set aside at a start and never overwritten — its ONE door starts it empty; THE MISSING LAW with its
// control; the r1 cures, each with its red (an anchored copy of src/channel-store.js). §3g the owner's unread is not re-read from every
// log on every broadcast; §3g2 the boot warm-up reads each group's log once, off the loop, in windows (with the release's warm-up planted
// back as its red); §4d2 three groups' reports fill the held room beside a 6 KB preamble. Real stores and engines on disk: on the quiet
// first machine the four read 1.4–1.6 + 1.2 + 0.9 s and §2b the rest of the cut (the never-lined probes 2ad2ae803 and 7bd3fb991).
// Everything below is test-channel-groups.mjs's own text in its order but this head and the checker (the shared one: the fast file's
// order, truthiness and counts, a swap refused) with its import: the prelude (the imports through codeOk) and the fixture block
// (MARK_POLLS_MAX through fixture) are otherwise copied whole. The fast file pins that this one holds the four sections (§T there).
// Run: node scripts/test-channel-groups-held.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const waitUntil = async (pred, ms, what) => { for (let k = 0, n = Math.ceil(ms / 2); k <= n; k++) { if (pred()) return true; await new Promise((r) => setTimeout(r, 2)); } console.log(`  … waited ${ms} ms of turns for ${what} — it never came`); return null; };   // B-1217 member 17: bounded by a COUNT of turns, says what never came
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
// r1563 (B-7e49 slice 1, lane bl-tests-e): THE TREE ONCE A RUN — §5's census (git's tracked list) and §B-ff04's resolver census
// (a walk of the disk) keep their own lists but share ONE read of every file, this suite's own memo (repo-relative path → text).
// A read that fails throws as before and is not kept; a scratch copy is never read through it.
const TEXTS = new Map();
const textOf = (rel) => { let t = TEXTS.get(rel); if (t === undefined) TEXTS.set(rel, t = fs.readFileSync(path.join(REPO, rel), 'utf-8')); return t; };
let pass = 0, fail = 0;
const CHK = checker();   // B-7e49 r3655 (3): a twin takes the shared checker (scripts/lib/check.mjs), never an inline helper of its own
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — the arguments are swapped`); if (c) pass++; else fail++; return CHK.ok(!!c, n, e); };   // the fast file's order, truthiness and counts
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

const G = require(path.join(REPO, 'src/channel-groups.js'));
// r6 verify F6: the approve route REQUIRES `shown` — the digest of the card being approved (the card's own PURE function)
const SHOWN = (view) => require(path.join(REPO, 'src/channel-policy.js')).shownDigest(view);
const R = require(path.join(REPO, 'src/channel-record.js'));
const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));
const GE = require(path.join(REPO, 'src/server/groups-engine.js'));
// lane owner-press-attended r2: the PRESS a person's door mints (src/write-origin.js pressOf — the owner routes hand it down)
const PRESS = require(path.join(REPO, 'src/write-origin.js')).pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
const DELIVER = require(path.join(REPO, 'src/server/conversation-deliver.js'));

const ROOT = scratch('chan-groups');
const cleanup = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });

const A = 'aaaaaaaa-1111-4000-8000-000000000001';
const B = 'bbbbbbbb-2222-4000-8000-000000000002';
const C = 'cccccccc-3333-4000-8000-000000000003';
const D = 'dddddddd-4444-4000-8000-000000000004';
const E = 'eeeeeeee-5555-4000-8000-000000000005';
const T0 = Date.UTC(2026, 8, 22, 10, 0, 0);
// §3g2's control (B-b17f): the boot warm-up as 2.369.407 shipped it, verbatim
const OLD_WARM_B17F = /* stale-pins: kept — the release's warm-up, planted back as the red control */ `  // warm the unread memo off the boot path, a few groups per turn of the loop
  (function warm() {
    let ids = null, i = 0;
    const step = () => {
      try {
        if (!ids) ids = Object.keys(all());
        for (const end = Math.min(ids.length, i + 4); i < end; i++) {
          const g = getGroup(ids[i]);
          if (!g) continue;
          ownerUnread(g);
          for (const m of g.members) unreadFor(g, m.member, memberSince(m));
        }
      } catch { return; }
      if (i < ids.length) { const h = setImmediate(step); if (h && h.unref) h.unref(); }
    };
    const h = setImmediate(step); if (h && h.unref) h.unref();
  })();
`;
const codeOk = (r) => r && r.ok === false && G.ERROR_CODES.includes(r.code);

const MARK_POLLS_MAX = 10000;
const commitsOf = new WeakMap();
function trackCommits(eng) {
  let tr = commitsOf.get(eng);
  if (tr) return tr;
  tr = { started: 0, settled: 0 };
  const commitOf = eng.commitReports;
  eng.commitReports = (...a) => { tr.started++; const p = commitOf(...a); Promise.resolve(p).then(() => { tr.settled++; }, () => { tr.settled++; }); return p; };
  commitsOf.set(eng, tr);
  return tr;
}
async function marksSettled(eng, what, { since = null, atLeast = 0 } = {}) {
  const tr = trackCommits(eng);
  let polls = 0;
  for (; tr.settled < tr.started && polls < MARK_POLLS_MAX; polls++) await new Promise((r) => setTimeout(r, 1));
  const by = since === null ? null : tr.started - since;
  ok(tr.settled === tr.started && (by === null || by >= atLeast), `harness: ${what} — every report commit started has settled before the marks are judged: ${tr.started} started${by === null ? '' : ` (${by} by this step)`}, ${tr.settled} settled, ${polls} poll(s) of 1 ms (ceiling ${MARK_POLLS_MAX})`);
  return { started: tr.started, settled: tr.settled, polls };
}
function fixture(name, { refuse = new Set(), paceClock = undefined, log = { info() {}, warn() {}, log() {} }, onCleared = undefined, ge = GE, heldRetry = null, liveness = undefined, tailsBytes = undefined } = {}) {
  const dataDir = path.join(ROOT, name);
  fs.mkdirSync(dataDir, { recursive: true });
  const store = createChannelStore({ dir: path.join(dataDir, 'channels'), heldRetry });
  const sessions = new Map();
  const roster = [
    { cid: A, name: 'alpha', groups: ['tg1'], reachability: null },
    { cid: B, name: 'beta', groups: ['tg1'], reachability: null },
    { cid: C, name: 'gamma', groups: ['tg1'], reachability: null },
    { cid: D, name: 'delta', groups: ['tg2'], reachability: null },
    { cid: E, name: 'eps', groups: ['tg2'], reachability: 'messageable' },
  ];
  for (const r of roster) sessions.set('w-' + r.cid.slice(0, 4), { claudeSessionId: r.cid, name: r.name, mode: 'chat' });
  const auths = [], posts = [], cards = [], bcasts = [];
  const deliver = DELIVER.create({
    dataDir, activeSessions: sessions, serverSetting: () => undefined,
    peerMsg: { findPeer: (cid) => ({ name: cid, socketPath: '/dev/null' }), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text }); return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) },
    emitPeerCard: (cid, c) => cards.push({ cid, ...c }),
    authorizeSpend: (req) => { auths.push({ reason: req.reason, cid: req.cid }); return refuse.has(req.cid) ? { ok: false, why: 'hour-cap', detail: 'hour cap reached', limits: { perIdentityHour: 1 } } : { ok: true, identity: { key: 'slot-1' } }; },
    noteSpend: () => {}, releaseSpend: () => {},
  });
  let t = T0;
  const eng = ge.create({ store, deliver, broadcast: (m) => bcasts.push(m), now: () => (t += 1000), roster: () => roster, groupSetting: () => 'none', log, ...(paceClock ? { paceClock } : {}), ...(onCleared ? { onCleared } : {}), ...(liveness ? { liveness } : {}), ...(tailsBytes ? { tailsBytes } : {}) });
  trackCommits(eng);   // the marks' commits counted (r5502): marksSettled waits on them
  return { store, eng, deliver, sessions, auths, posts, cards, bcasts, dataDir, roster, close: () => { try { deliver.flush(); } catch {} store.close(); } };
}

console.log('§2b a torn groups.json is HELD (damaged), never set aside at a start and never overwritten — its ONE door starts it empty (B-f276 1b, 主开发 r809)');
{
  const dir = path.join(ROOT, 'store-corrupt', 'channels');
  fs.mkdirSync(dir, { recursive: true });
  const CORRUPT = '{"v":1,"groups":{"g-deadbeef":{"id":"g-deadbeef","name":"was here","members":[{"member":"x"';
  const TORN_AD = '{"v":1,"adapters":[{"id":';
  fs.writeFileSync(path.join(dir, 'groups.json'), CORRUPT);
  fs.writeFileSync(path.join(dir, 'adapters.json'), TORN_AD);
  const lines = [];
  const st = createChannelStore({ dir, log: { warn: (...a) => lines.push(a.join(' ')), log() {}, info() {} } });
  const asideNow = () => fs.readdirSync(dir).filter((n) => /^groups\.json\.(corrupt|damaged)-/.test(n));
  const qg = (st.quarantined || []).find((q) => q.file === 'groups.json'), qa = (st.quarantined || []).find((q) => q.file === 'adapters.json');
  ok(asideNow().length === 0 && fs.readFileSync(path.join(dir, 'groups.json'), 'utf-8') === CORRUPT, 'a truncated groups.json is NOT set aside at a start — its bytes stay where they are, untouched', fs.readdirSync(dir).join(','));
  ok(!!qg && qg.held === true && qg.kind === 'damaged' && qg.lifts === 'a-person' && !!qa && qa.kind === 'damaged', 'it is HELD as damaged (its one door is a person\'s), and so is the torn adapters.json (the same reader for every family)', JSON.stringify(st.quarantined));
  ok(lines.some((l) => /groups\.json/.test(l) && /damaged/.test(l) && /held/.test(l)), 'ONE named log line says it is held as damaged', lines.join(' | '));
  let refused = null;
  try { await st.groups.update((gr) => { gr.groups['g-00000001'] = G.makeGroup({ id: 'g-00000001', name: 'new', createdBy: A, at: T0, members: [B] }).group; }); } catch (e) { refused = e && e.code; }
  ok(refused === 'store-blocked' && fs.readFileSync(path.join(dir, 'groups.json'), 'utf-8') === CORRUPT, 'a group verb while it is held is REFUSED BY NAME (store-blocked) — nothing is written over the torn bytes', String(refused));
  // THE ONE DOOR: a person's choice — the bytes set aside under a dated name (never deleted), the family starts EMPTY in place
  const door = await st.startDamagedEmpty('groups.json');
  const kept = asideNow();
  ok(door && door.ok && door.state === 'pass' && kept.length === 1 && /^groups\.json\.damaged-/.test(kept[0]) && fs.readFileSync(path.join(dir, kept[0]), 'utf-8') === CORRUPT && !fs.existsSync(path.join(dir, 'groups.json')), 'the door (Start it empty) sets the bytes aside under a dated name — intact, never deleted — and the family starts empty', JSON.stringify({ door, kept }));
  await st.groups.update((gr) => { gr.groups['g-00000001'] = G.makeGroup({ id: 'g-00000001', name: 'new', createdBy: A, at: T0, members: [B] }).group; });
  ok(JSON.parse(fs.readFileSync(path.join(dir, 'groups.json'), 'utf-8')).groups['g-00000001'] && fs.readFileSync(path.join(dir, kept[0]), 'utf-8') === CORRUPT, 'the first group verb after the door writes a NEW groups.json — the damaged copy survives beside it');
  ok((await st.startDamagedEmpty('groups.json')).state === 'none', 'the door a second time: nothing damaged now — it answers «none» and moves nothing');
  st.close();
  fs.writeFileSync(path.join(dir, 'adapters.json'), '{"v":1,"adapters":[]}');
  const st2 = createChannelStore({ dir, log: { warn() {}, log() {}, info() {} } });
  ok(Object.keys(st2.groups.live().groups).join() === 'g-00000001' && (st2.quarantined || []).length === 0, 'CONTROL: a reload of the healthy files reads them and holds nothing');
  st2.close();
  // THE MISSING LAW (主开发 r809): a family that read MISSING claims its file by an EXCLUSIVE create before its first change — a file that
  // appeared between the read and the first change (a mount that came late) is read and KEPT, the change refused by name
  const appearRun = async (mkStore, tag) => {
    const d = path.join(ROOT, `store-appear-${tag}`, 'channels');
    fs.mkdirSync(d, { recursive: true });
    const s3 = mkStore({ dir: d, log: { warn() {}, log() {}, info() {} } });
    const LATE = JSON.stringify({ v: 1, groups: { 'g-1a7e0001': G.makeGroup({ id: 'g-1a7e0001', name: 'came late', createdBy: A, at: T0, members: [B] }).group } });
    fs.writeFileSync(path.join(d, 'groups.json'), LATE);   // appeared AFTER the store read «missing»
    let code = null;
    try { await s3.groups.update((gr) => { gr.groups['g-00000002'] = G.makeGroup({ id: 'g-00000002', name: 'mine', createdBy: A, at: T0, members: [B] }).group; }); } catch (e) { code = e && e.code; }
    const live = Object.keys(s3.groups.live().groups).sort().join();
    s3.close();   // every write this store owed lands first — the bytes are read after it
    return { code, keptBytes: fs.readFileSync(path.join(d, 'groups.json'), 'utf-8') === LATE, live };
  };
  const ap = await appearRun(createChannelStore, 'head');
  ok(ap.code === 'store-appeared' && ap.keptBytes && ap.live === 'g-1a7e0001', 'THE MISSING LAW: a groups.json that appeared between the read and the first change is READ AND KEPT — the change is refused by name (store-appeared) and the store holds the file that came', JSON.stringify(ap));
  {
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const { anchored } = await import('./scratch.mjs');
    const SSRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
    const cut = anchored(SSRC, '    return { exclusive: !!fam.missing, ownOnly: !!fam.readMissing, onWritten: (ok, err) => {', '    return { exclusive: false, ownOnly: false, onWritten: (ok, err) => {', 'the first write not exclusive');
    const M = mutantCopies('channel-groups-missing-law', REPO).load('src/channel-store.js', cut, 'no-claim');
    const apx = await appearRun(M.createChannelStore, 'cut');
    ok(!apx.keptBytes && apx.code === null, 'MISSING-LAW CONTROL (the first write not exclusive, in a copy): the file that appeared is WRITTEN OVER by the empty state plus the change — red', JSON.stringify(apx));
  }
  // ── B-f276 1b, its fresh read r1 (work/read-1b-r1.md): each cure with its red control (an anchored() copy of the product file) ──
  {
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const { anchored } = await import('./scratch.mjs');
    const SSRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
    const MC = mutantCopies('channel-groups-read-r1', REPO);
    const qlog = { warn() {}, log() {}, info() {} };
    const nap = (ms) => new Promise((z) => setTimeout(z, ms));
    // M1: a DAMAGED big family whose ends look like one object stays HELD past many rungs of its ladder — only the door lifts it
    const bigDamagedRun = async (mk, tag, until = null) => {   // until: the control waits on its condition (bounded), never a fixed nap
      const d = path.join(ROOT, `store-bigdamaged-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'index.json'), '{"v":1,"conversations":{"fake/c1":{"key":"fake/c1",}}}');   // both ends an object, the middle not JSON
      const evs = [];
      const s4 = mk({ dir: d, log: qlog, heldRetry: { firstMs: 5, maxMs: 10 } });
      if (s4.onHeldRead) s4.onHeldRead((ev) => evs.push(ev.state));
      if (until) { for (const end = Date.now() + 3000; !until(evs) && Date.now() < end;) await nap(5); } else await nap(500);   // ~50 rungs of its ladder
      const q = (s4.quarantined || []).find((x) => x.file === 'index.json') || {};
      const door = await s4.startDamagedEmpty('index.json');
      s4.close();
      return { kind: q.kind || null, events: evs.join(), door: door && door.state };
    };
    const bd = await bigDamagedRun(createChannelStore, 'head');
    ok(bd.kind === 'damaged' && !/reads-again/.test(bd.events) && bd.door === 'pass', 'r1 M1: a DAMAGED index.json whose ends look like one object stays HELD past its ladder (the cheap parse never lifts it) — the door starts it empty', JSON.stringify(bd));
    const bdx = await bigDamagedRun(MC.load('src/channel-store.js', anchored(SSRC, "    if (big && h.kind === 'damaged') fam.H.stop();\n", '', 'the damaged big hold not stopped'), 'r1-m1').createChannelStore, 'cut', (evs) => evs.includes('reads-again'));
    ok(/reads-again/.test(bdx.events) && bdx.door === 'none', 'r1 M1 CONTROL (the ladder left running): the cheap parse lifts it «reads again» and the door answers «none» for ever — red', JSON.stringify(bdx));
    // M2 + S1: the door sets the family's OTHER files aside with it (the index's acts journal, the outbox's attachment folders), and an
    // index that never landed journals NOTHING: the act writes the index itself — the next start reads no row of the damaged store
    const OLD_ACTS = '{"seq":5001,"rows":{"fake/old":{"key":"fake/old","id":"old","adapterId":"fake"}}}\n';
    const famFilesRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-famfiles-${tag}`, 'channels'); fs.mkdirSync(path.join(d, 'outbox-files', 'p-x-1'), { recursive: true });
      fs.writeFileSync(path.join(d, 'index.json'), '{"v":1,"conversations":{');
      fs.writeFileSync(path.join(d, 'index-acts.ndjson'), OLD_ACTS);
      fs.writeFileSync(path.join(d, 'outbox.json'), '{"v":1,"proposals":{');
      fs.writeFileSync(path.join(d, 'outbox-files', 'p-x-1', 'a.txt'), 'the attachment');
      const s5 = mk({ dir: d, log: qlog });
      const dIx = await s5.startDamagedEmpty('index.json'), dOb = await s5.startDamagedEmpty('outbox.json');
      let actErr = null;
      try { await s5.index.update(() => { const en = s5.index.entry('fake', 'new'); en.title = 'new'; }, { durable: true }); } catch (e) { actErr = (e && e.code) || 'threw'; }   // ONE row touched (a journal line's act — never the whole map)
      const journalNow = fs.existsSync(path.join(d, 'index-acts.ndjson'));
      s5.close();
      const names = fs.readdirSync(d), sfx = String(dIx.aside || '').slice('index.json'.length);
      const fAside = names.find((n) => n.startsWith('outbox-files.damaged-'));
      const s6 = mk({ dir: d, log: qlog });
      const rows = Object.keys(s6.index.live() || {}).sort().join();
      s6.close();
      return { dIx: dIx.state, dOb: dOb.state, actErr, journalNow, rows, actsAside: !!sfx && names.includes('index-acts.ndjson' + sfx) && fs.readFileSync(path.join(d, 'index-acts.ndjson' + sfx), 'utf8') === OLD_ACTS, filesAside: !!fAside && fs.existsSync(path.join(d, fAside, 'p-x-1', 'a.txt')) };
    };
    const ff = await famFilesRun(createChannelStore, 'head');
    ok(ff.dIx === 'pass' && ff.dOb === 'pass' && ff.actsAside && ff.filesAside, 'r1 M2 / S1: the door sets the family\'s OTHER files aside with it, under the same dated name — the index\'s acts journal (its lines intact), the outbox\'s attachment folders (the files sweep never meets them)', JSON.stringify(ff));
    ok(ff.actErr === null && !ff.journalNow && ff.rows === 'fake/new', 'r1 M2: an index started empty journals NOTHING until it landed — the durable act wrote the index itself; the next start reads its row and no row of the damaged store', JSON.stringify(ff));
    const ffx = await famFilesRun(MC.load('src/channel-store.js', anchored(SSRC, "Object.freeze({ 'index.json': ['index-acts.ndjson'], ", "Object.freeze({ 'index.json': [], ", 'the journal not set aside'), 'r1-m2').createChannelStore, 'cut');
    ok(!ffx.actsAside, 'r1 M2 CONTROL (the journal left beside the new index): the damaged store\'s journal is not kept under the dated name — compacted away or replayed over the new rows — red', JSON.stringify(ffx));
    // S5 (+ M2 under the missing law): an index that APPEARED (a late mount: the index AND its journal) — the act is refused by name, the
    // index held at once, and nothing of this life is appended to the journal that came
    const IX = JSON.stringify({ v: 1, conversations: { 'fake/late': { key: 'fake/late', id: 'late', adapterId: 'fake' } } });
    const ACTS = '{"seq":7,"rows":{"fake/late":{"key":"fake/late","id":"late","adapterId":"fake","title":"t"}}}\n';
    const ixAppearRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-ixappear-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      const s7 = mk({ dir: d, log: qlog });
      fs.writeFileSync(path.join(d, 'index.json'), IX); fs.writeFileSync(path.join(d, 'index-acts.ndjson'), ACTS);
      let code = null;
      try { await s7.index.update(() => { const en = s7.index.entry('fake', 'mine'); en.title = 'mine'; }, { durable: true }); } catch (e) { code = (e && e.code) || 'threw'; }   // ONE row touched (a journal line's act — never the whole map)
      const q = (s7.quarantined || []).find((x) => x.file === 'index.json') || {};
      s7.close();
      return { code, kind: q.kind || null, ixKept: fs.readFileSync(path.join(d, 'index.json'), 'utf8') === IX, actsKept: fs.readFileSync(path.join(d, 'index-acts.ndjson'), 'utf8') === ACTS };
    };
    const ia = await ixAppearRun(createChannelStore, 'head');
    ok(ia.code === 'store-appeared' && ia.kind === 'appeared' && ia.ixKept && ia.actsKept, 'r1 S5 / M2: an index.json (and its journal) that APPEARED — the durable act is refused by name (store-appeared), the index held at once, both files byte-identical (nothing of this life appended to the journal that came)', JSON.stringify(ia));
    const iax = await ixAppearRun(MC.load('src/channel-store.js', anchored(anchored(SSRC, "    if (t.all || ixLoad.missing) return 'whole';", "    if (t.all) return 'whole';", 'a missing index journals'), 'ownOnly: !!ixLoad.readMissing && !actsAtStart,', 'ownOnly: false,', 'and appends to any journal'), 'r1-m2a').createChannelStore, 'cut');   // stale-pins: kept — the cut's own text
    ok(!iax.actsKept && iax.code === null, 'r1 M2 CONTROL (a missing index journals its acts): the act is appended to the journal that came and answered OK — dropped as «skipped» at the next start — red', JSON.stringify(iax));
    // S6: a small family's value that appeared — its own adopt's write (the pace's union) lands
    const paceAppearRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-paceappear-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      const s8 = mk({ dir: d, log: qlog });
      fs.writeFileSync(path.join(d, 'wake-pace.json'), JSON.stringify({ v: 1, pairs: { before: 2 }, senders: {} }));
      s8.pace.set({ v: 1, pairs: { now: 1 }, senders: {} });
      try { s8.pace.flush(); } catch { }
      for (const end = Date.now() + 3000; !Object.keys((s8.pace.live() || {}).pairs || {}).includes('before') && Date.now() < end;) await nap(5);
      const live = Object.keys((s8.pace.live() || {}).pairs || {}).sort().join();
      s8.close();
      return { live, disk: Object.keys(JSON.parse(fs.readFileSync(path.join(d, 'wake-pace.json'), 'utf8')).pairs || {}).sort().join() };
    };
    const pa = await paceAppearRun(createChannelStore, 'head');
    ok(pa.live === 'before,now' && pa.disk === 'before,now', 'r1 S6: a wake-pace.json that appeared is taken in WITH this life\'s floor, and the union is on disk (the adopt\'s own write lands)', JSON.stringify(pa));
    const MISS = "        fam.missing = false; fam.readMissing = false;   // its own now (read in this life) — BEFORE the adopt (its read r1 S6: the pace's union is the adopt's own write; the writer hears `exclusive: false`)\n";
    const ADOPT = "        try { fam.adopt(a.value); } catch (e) { warn(`[channels] ${fam.file}: the file that appeared was not taken in: ${(e && e.message) || e}`); }\n";
    const pax = await paceAppearRun(MC.load('src/channel-store.js', anchored(anchored(SSRC, MISS, '', 'missing cleared late (1)'), ADOPT, ADOPT + '        fam.missing = false; fam.readMissing = false;\n', 'missing cleared late (2)'), 'r1-s6').createChannelStore, 'cut');
    ok(pax.live === 'before,now' && pax.disk === 'before', 'r1 S6 CONTROL (missing cleared after the adopt): the union lives in memory only — the file keeps the floor that came, this life\'s is lost at a restart — red', JSON.stringify(pax));
    // ── 主开发 r1143 (1), AS IF A MUST: THE LATE MOUNT AFTER THE FIRST WRITE — a family that read missing never renames over a file it has
    // not read. The first write lands (the exclusive create); the file is then REPLACED by another (a stand-in for the mount arriving)
    const MOUNT = JSON.stringify({ v: 1, groups: { 'g-0000aaaa': G.makeGroup({ id: 'g-0000aaaa', name: 'the mount', createdBy: A, at: T0, members: [B] }).group } });
    const lateMountRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-latemount-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      const s11 = mk({ dir: d, log: qlog });
      await s11.groups.update((gr) => { gr.groups['g-00000003'] = G.makeGroup({ id: 'g-00000003', name: 'first', createdBy: A, at: T0, members: [B] }).group; });
      fs.writeFileSync(path.join(d, 'groups.json.mount'), MOUNT); fs.renameSync(path.join(d, 'groups.json.mount'), path.join(d, 'groups.json'));
      let code = null;
      try { await s11.groups.update((gr) => { gr.groups['g-00000004'] = G.makeGroup({ id: 'g-00000004', name: 'next', createdBy: A, at: T0, members: [B] }).group; }); } catch (e) { code = (e && e.code) || 'threw'; }
      const live = Object.keys(s11.groups.live().groups).sort().join();
      s11.close();
      return { code, kept: fs.readFileSync(path.join(d, 'groups.json'), 'utf8') === MOUNT, live };
    };
    const lm = await lateMountRun(createChannelStore, 'head');
    ok(lm.code === 'store-appeared' && lm.kept && lm.live === 'g-0000aaaa', 'r1143 (1): the first write landed, then ANOTHER groups.json took its name (a mount that came late) — the next change is refused by name, the file that came is read and KEPT', JSON.stringify(lm));
    const lmx = await lateMountRun(MC.load('src/channel-store.js', anchored(SSRC, 'ownOnly: !!fam.readMissing, onWritten: (ok, err) => {', 'ownOnly: false, onWritten: (ok, err) => {', 'renames over any file'), 'r1143-1').createChannelStore, 'cut');
    ok(!lmx.kept && lmx.code === null, 'r1143 (1) CONTROL (the 1b law: the exclusive create only): the next write RENAMES OVER the mount\'s file — red', JSON.stringify(lmx));
    // …and the index's acts journal (an append): its first open was the exclusive create; a journal that took its name is never appended to
    const JOURNAL = '{"seq":9001,"rows":{"fake/m":{"key":"fake/m","id":"m","adapterId":"fake"}}}\n';
    const lateJournalRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-latejournal-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      const s12 = mk({ dir: d, log: qlog });
      const act = (k) => s12.index.update(() => { const en = s12.index.entry('fake', k); en.title = k; }, { durable: true });
      await act('one');   // the index's first write (whole: a never-landed index journals nothing)
      await act('two');   // the journal's first line: its exclusive create
      const had = fs.existsSync(path.join(d, 'index-acts.ndjson'));
      fs.writeFileSync(path.join(d, 'acts.mount'), JOURNAL); fs.renameSync(path.join(d, 'acts.mount'), path.join(d, 'index-acts.ndjson'));
      let code = null; try { await act('three'); } catch (e) { code = (e && e.code) || 'threw'; }
      const q = (s12.quarantined || []).find((x) => x.file === 'index.json') || {};
      s12.close();
      return { had, code, kind: q.kind || null, kept: fs.readFileSync(path.join(d, 'index-acts.ndjson'), 'utf8') === JOURNAL };
    };
    const lj = await lateJournalRun(createChannelStore, 'head');
    ok(lj.had && lj.code === 'store-appeared' && lj.kind === 'appeared' && lj.kept, 'r1143 (1): an acts journal that took the name of the one this store made is never appended to — the act refused by name, the index held, the journal byte-identical', JSON.stringify(lj));
    const ljx = await lateJournalRun(MC.load('src/channel-store.js', anchored(SSRC, 'ownOnly: !!ixLoad.readMissing && !actsAtStart,', 'ownOnly: false,', 'appends to any journal'), 'r1143-1j').createChannelStore, 'cut');
    ok(!ljx.kept && ljx.code === null, 'r1143 (1) CONTROL (the journal appended by name): this life\'s act is appended to the journal that came and answered OK — red', JSON.stringify(ljx));
    // B-f276 1c (its read r1 M3): an index held because its journal is not its own — a durable ask of the DIRTY index is answered by name
    // (false), never «done» for bytes nothing will write
    const m3Run = async (mk, tag) => {
      const d = path.join(ROOT, `store-m3-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      const s17 = mk({ dir: d, log: qlog });
      const act = (k) => s17.index.update(() => { const en = s17.index.entry('fake', k); en.title = k; }, { durable: true });
      await act('one'); await act('two');   // the index landed; the journal's first line its exclusive create
      await s17.index.update(() => { const en = s17.index.entry('fake', 'three'); en.title = 'paced'; });   // a PACED change: the index dirty (its write ≥ 500 ms away)
      fs.writeFileSync(path.join(d, 'acts.mount'), JOURNAL); fs.renameSync(path.join(d, 'acts.mount'), path.join(d, 'index-acts.ndjson'));
      let code = null; try { await act('four'); } catch (e) { code = (e && e.code) || 'threw'; }   // the append meets a journal not its own: the index held
      const done = await s17.index.durable();
      s17.close();
      return { code, done };
    };
    const m3 = await m3Run(createChannelStore, 'head');
    ok(m3.code === 'store-appeared' && m3.done === false, 'r1 M3: the index held (a journal not its own) — a durable ask of the index answers FALSE by its hold (a paced change rides the journal now: the index need not be dirty), never «done» for a change nothing will write', JSON.stringify(m3));
    const m3x = await m3Run(MC.load('src/channel-store.js', anchored(anchored(SSRC, "      if (ixLoad.q && ixLoad.q.kind === 'appeared') throw Object.assign(new Error('index.json held: ' + ixLoad.blocked), { code: 'EEXIST', familyHeld: true });\n", '', 'the held index answers null'), "      // its round wp3niroz5 (5): so does EVERY hold (unreadable, damaged, a companion's) — never «done» while the index is not written\n      return Promise.resolve(false);\n", "      if (dirty) markDirty(true); return W().durable(indexFile);\n", 'the held durable ask answers as if nothing were owed'), 'r1c-m3').createChannelStore, 'cut');   // stale-pins: kept (the control restores the train's line)
    ok(m3x.done === true, 'r1 M3 CONTROL (a held index answers «nothing to write», the 1c tip before its read): the durable ask is told DONE — red', JSON.stringify(m3x));
    // its round wp3niroz5 (7): the meeting's line ALONE carries the law (produceIndex's own refusal kept)
    const m3y = await m3Run(MC.load('src/channel-store.js', anchored(SSRC, "      // its round wp3niroz5 (5): so does EVERY hold (unreadable, damaged, a companion's) — never «done» while the index is not written\n      return Promise.resolve(false);\n", "      if (dirty) markDirty(true); return W().durable(indexFile);\n", 'the held durable ask asks the train\'s road'), 'r1c-m3-alone').createChannelStore, 'cut-alone');   // stale-pins: kept (the control restores the train's line)
    ok(m3y.done === true, 'r1 M3 CONTROL (the meeting\'s line alone cut: a held index\'s durable ask takes the train\'s whole-write road with nothing pending): told DONE — red', JSON.stringify(m3y));
    // ── 主开发 r1143 (2), AS IF A MUST: a COMPANION read that FAILS (not «not there») holds its family — never «no text»
    const companionRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-companion-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'index.json'), JSON.stringify({ v: 1, conversations: { 'fake/k': { key: 'fake/k', id: 'k', adapterId: 'fake' } } }));
      fs.writeFileSync(path.join(d, 'poll-stamps.json'), JSON.stringify({ v: 1, fields: ['lastPollAt', 'lastScanAt', 'walkStartedAt'], stamps: {} }));
      for (const n of ['index-acts.ndjson', 'poll-stamps.log']) { fs.mkdirSync(path.join(d, n)); fs.writeFileSync(path.join(d, n, 'x'), 'x'); }   // their reads FAIL (EISDIR)
      const s13 = mk({ dir: d, log: qlog });
      const q = (n) => ((s13.quarantined || []).find((x) => x.file === n) || {});
      let code = null; try { await s13.index.update(() => { const en = s13.index.entry('fake', 'k'); en.title = 'mine'; }, { durable: true }); } catch (e) { code = (e && e.code) || 'threw'; }
      const out = { ix: q('index.json').kind || null, ixLifts: q('index.json').lifts || null, ps: q('poll-stamps.json').kind || null, code };
      s13.close();
      return out;
    };
    const cp = await companionRun(createChannelStore, 'head');
    ok(cp.ix === 'unreadable' && cp.ixLifts === 'next-start' && cp.ps === 'unreadable' && cp.code === 'store-blocked', 'r1143 (2): the acts journal and the stamps journal that could not be read (EISDIR) HOLD their families — the index and the stamps held, an act refused by name', JSON.stringify(cp));
    const cpx = await companionRun(MC.load('src/channel-store.js', anchored(anchored(SSRC, " if (e && e.code !== 'ENOENT') holdCompanion(ixLoad, 'index-acts.ndjson', e);", '', 'the acts read as empty'), " if (e && e.code !== 'ENOENT') holdCompanion(psLoad, 'poll-stamps.log', e);", '', 'the stamps log read as empty'), 'r1143-2').createChannelStore, 'cut');
    ok(cpx.ix === null && cpx.ps === null && cpx.code !== 'store-blocked', 'r1143 (2) CONTROL (a failed companion read as «no text»): nothing is held, the act is TAKEN over an index read without its journal (never refused by name) — red', JSON.stringify(cpx));
    // r2 S1: a HALF-DONE press — the family's own set-aside fails after its acts journal moved: the journal is put BACK, the door says failed
    const halfRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-halfpress-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'index.json'), '{"v":1,"conversations":{');
      fs.writeFileSync(path.join(d, 'index-acts.ndjson'), OLD_ACTS);
      const s9 = mk({ dir: d, log: qlog });
      const real = fs.promises.rename, ixf = path.join(d, 'index.json');   // the door's own rename is off the loop (1c, r1143 (3)): fs.promises
      fs.promises.rename = async function (a, b) { if (path.resolve(String(a)) === path.resolve(ixf)) throw Object.assign(new Error('EIO'), { code: 'EIO' }); return real.call(this, a, b); };
      let door;
      try { door = await s9.startDamagedEmpty('index.json'); } finally { fs.promises.rename = real; }
      const q = (s9.quarantined || []).find((x) => x.file === 'index.json') || {};
      s9.close();
      return { door: door && door.state, code: door && door.code, journalBack: fs.existsSync(path.join(d, 'index-acts.ndjson')) && fs.readFileSync(path.join(d, 'index-acts.ndjson'), 'utf8') === OLD_ACTS, stillHeld: !!q.held && !q.done, aside: fs.readdirSync(d).filter((n) => /\.damaged-/.test(n)) };
    };
    const hp = await halfRun(createChannelStore, 'head');
    ok(hp.door === 'failed' && hp.code === 'EIO' && hp.journalBack && hp.stillHeld && hp.aside.length === 0, 'r2 S1: a press whose own set-aside FAILS after the acts journal moved — the journal is put BACK, the index stays held, the door answers failed (never a split family)', JSON.stringify(hp));
    const hpx = await halfRun(MC.load('src/channel-store.js', anchored(SSRC, "        await back();\n        return { ok: false, state: 'failed', code: (e && e.code) || 'EIO' };\n      }\n      if (fam.name === 'adapters.json'", "        return { ok: false, state: 'failed', code: (e && e.code) || 'EIO' };\n      }\n      if (fam.name === 'adapters.json'", 'no roll back'), 'r2-s1').createChannelStore, 'cut');
    ok(!hpx.journalBack && hpx.aside.length === 1, 'r2 S1 CONTROL (no roll back): the journal stays under the dated name beside a held index — red', JSON.stringify(hpx));
    // r2 S3: a stamps JOURNAL that appeared (a late mount) while the stamps read missing — never appended to, the stamps held at once
    const LOG = '["fake/a",1795000000000,null,null]\n';
    const logRun = async (mk, tag) => {   // (its first line is the writer's job: row B-e5ba)
      const d = path.join(ROOT, `store-logappear-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      const s10 = mk({ dir: d, log: qlog });
      fs.writeFileSync(path.join(d, 'poll-stamps.log'), LOG);
      s10.stamps.set('fake/b', { lastPollAt: 1795000001000 }); await s10.stamps.written();
      const q = (s10.quarantined || []).find((x) => x.file === 'poll-stamps.json') || {};
      s10.close();
      return { kind: q.kind || null, kept: fs.readFileSync(path.join(d, 'poll-stamps.log'), 'utf8') === LOG };
    };
    const lr = await logRun(createChannelStore, 'head');
    ok(lr.kind === 'appeared' && lr.kept, 'r2 S3: a poll-stamps.log that APPEARED while the stamps read missing is kept byte for byte — its first open is an exclusive create; the stamps held at once', JSON.stringify(lr));
    const lrx = await logRun(MC.load('src/channel-store.js', anchored(SSRC, 'ownOnly: !!psLoad.readMissing && !journalRead', 'ownOnly: false', 'the journal opened for append'), 'r2-s3').createChannelStore, 'cut');
    ok(!lrx.kept, 'r2 S3 CONTROL (the journal opened for append): this life\'s stamp is appended to the journal that came — red', JSON.stringify(lrx));
    // B-f276 1c FOLLOW (its round whfrsuwsp, 主开发 r1588 (2) and (6)): the journal's first open FAILS (EIO: the stamp stays in memory)
    // and the side file's first write lands (missing false; readMissing stays true for the life). (2) a journal that appears AFTER
    // that is met by the life-long flag: the stamps held by name, never a once-a-minute retry nobody hears of; (6a) a journal that
    // appears BEFORE that landing is never truncated by its fold (this life never read nor opened it)
    const SWR = require(path.join(REPO, 'src/store-writer.js')), LATE = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(ROOT, 'stand-late'));
    const stampsLateRun = async (mk, tag, before) => {
      const d = path.join(ROOT, `store-stampslate-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      const lg = path.resolve(path.join(d, 'poll-stamps.log')), came = () => { fs.writeFileSync(lg + '.other', LOG); fs.renameSync(lg + '.other', lg); };   // another's file under that name
      const w16 = SWR.create({ log: qlog, workerPath: LATE.path }), s16 = mk({ dir: d, log: qlog, writer: w16, stampsDebounceMs: 20 });
      LATE.failOn('poll-stamps.log', true); s16.stamps.set('fake/a', { lastPollAt: 1795000000000 });   // its lines are the writer's thread's (row B-e5ba): the storage refuses them there
      const failed = (await s16.stamps.written()) === false ? 1 : 0; if (before) came();   // (6a) a journal came before the side file landed
      LATE.failOn('poll-stamps.log', false);
      s16.stamps.flush(); await s16.stamps.written(); await new Promise((r) => setTimeout(r, 50));   // the side file's first write: the exclusive create lands — its fold meets a journal this life never opened
      if (!before) { came(); s16.stamps.set('fake/b', { lastPollAt: 1795000001000 }); await s16.stamps.written(); }   // (2) a journal came after: its own-only open answers EEXIST
      const q = (s16.quarantined || []).find((x) => x.file === 'poll-stamps.json') || {};
      s16.close(); w16.stop();
      return { failed, json: fs.existsSync(path.join(d, 'poll-stamps.json')), kind: q.kind || null, kept: fs.existsSync(lg) && fs.readFileSync(lg, 'utf8') === LOG };
    };
    const sl = await stampsLateRun(createChannelStore, 'head', false);
    ok(sl.failed === 1 && sl.json && sl.kind === 'appeared' && sl.kept, 'B-f276 1c follow (r1588 (2)): a poll-stamps.log that appears AFTER the side file\'s first write landed is met by the life-long flag — the stamps held «appeared» by name, the journal kept byte for byte', JSON.stringify(sl));
    const slx = await stampsLateRun(MC.load('src/channel-store.js', anchored(SSRC, "err.code === 'EEXIST' && (psLoad.missing || psLoad.readMissing)) { tookAppeared(psLoad", "err.code === 'EEXIST' && psLoad.missing) { tookAppeared(psLoad", 'the old flag'), 'f-stampslate').createChannelStore, 'cut', false);   // stale-pins: kept (the control restores the 1c tip's text)
    ok(slx.json && slx.kind !== 'appeared', 'B-f276 1c follow (r1588 (2)) CONTROL (the branch asks the old flag, the 1c tip): the stamps are never held — the journal retried once a minute, the person never told — red', JSON.stringify(slx));
    const sf = await stampsLateRun(createChannelStore, 'fold', true);
    ok(sf.failed === 1 && sf.json && sf.kept, 'B-f276 1c follow (r1588 (6)): THE STAMPS FOLD\'S GUARD — a journal that appeared before the side file landed is never truncated by the fold (this life never read nor opened it)', JSON.stringify(sf));
    const sfx = await stampsLateRun(MC.load('src/channel-store.js', anchored(SSRC, 'ownOnly: !!psLoad.readMissing && !journalRead', 'ownOnly: false', 'the writer not told'), 'f-foldguard').createChannelStore, 'foldcut', true);
    ok(sfx.json && !sfx.kept, 'B-f276 1c follow (r1588 (6)) CONTROL (no fold guard): the fold truncates by name the journal that came — red', JSON.stringify(sfx));
    // B-f276 1c MOVED (the meeting with B-360d unit 1, 主开发 r1568 (1a / 2a) / r1864): EVERY index change rides the journal now — a journal
    // that is not this store's own (a late mount, after the first act made its own) meets the next DURABLE act: refused BY NAME
    // (store-appeared), never appended to — the journal kept byte for byte, the index held «appeared»
    const FOREIGN = '{"seq":9001,"rows":{"fake/m":{"key":"fake/m","id":"m","adapterId":"fake"}}}\n';
    const journalAppearRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-jappear-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      fs.mkdirSync(path.join(d, 'msgs', 'planted'), { recursive: true }); fs.writeFileSync(path.join(d, 'msgs', 'planted', 'c.ndjson'), '');   // row B-f37d A1 (4): a folder where NO message log and NO journal stand lands an EMPTY index at the open (its births ride the journal); this scene's subject is the release's road — births owing the index's FIRST WHOLE WRITE — which A1 keeps where a log stands (H3's start): one is planted
      const s19 = mk({ dir: d, log: qlog });
      let first = 'ok', second = 'ok';
      try { await s19.index.update(() => { s19.index.entry('fake', 'j1').title = 'one'; }, { durable: true }); } catch (e) { first = (e && e.code) || 'threw'; }
      const jf = path.join(d, 'index-acts.ndjson'), made = fs.existsSync(jf);
      fs.writeFileSync(jf + '.other', FOREIGN); fs.renameSync(jf + '.other', jf);   // a journal of another's takes the name
      let words = '';
      try { await s19.index.update(() => { s19.index.entry('fake', 'j2').title = 'two'; }, { durable: true }); } catch (e) { second = (e && e.code) || 'threw'; words = String((e && e.message) || ''); }
      const q = (s19.quarantined || []).find((x) => x.file === 'index.json' && x.kind === 'appeared') || {};
      try { s19.close(); } catch { }
      return { first, made, second, kind: q.kind || null, came: q.came || null, words: words.slice(0, 120), kept: fs.readFileSync(jf, 'utf8') === FOREIGN };
    };
    const ja = await journalAppearRun(createChannelStore, 'head');
    ok(ja.first === 'ok' && ja.made === false && ja.second === 'store-appeared' && ja.kind === 'appeared' && ja.kept, 'B-f276 1c moved (the meeting, r1568 (1a / 2a); the scene, its round wp3niroz5 (7): a journal APPEARED WHERE NONE WAS — its exclusive create): after the first act (index.json made whole, no journal yet), a journal not its own that takes the name meets the next durable act — a journal LINE now — refused BY NAME (store-appeared), the index held «appeared», the journal kept byte for byte', JSON.stringify(ja));
    ok(ja.came === 'index-acts.ndjson' && /^index-acts\.ndjson \(beside index\.json\) appeared since the start/.test(ja.words), 'its round wp3niroz5 (2): THE WORDS NAME THE FILE THAT CAME — the hold and the act\'s refusal say index-acts.ndjson, never «index.json appeared»', JSON.stringify(ja));
    const jaw = await journalAppearRun(MC.load('src/channel-store.js', anchored(SSRC, "tookAppeared(ixLoad, err.familyHeld ? null : 'index-acts.ndjson'); return; }", "tookAppeared(ixLoad); return; }", 'the journal\'s hold named as the index\'s'), 'f-jwords').createChannelStore, 'words');   // stale-pins: kept (the control restores the line before this follow)
    ok(jaw.kind === 'appeared' && !jaw.came && /^index\.json appeared/.test(jaw.words), 'its round wp3niroz5 (2) CONTROL (the hold named as the index\'s): a person is told index.json came — the wrong file — red', JSON.stringify(jaw));
    const jax = await journalAppearRun(MC.load('src/channel-store.js', anchored(SSRC, 'mode: 0o600, rank: durable ? 0 : 1, allowEmpty: true, ...actsOwn() });', 'mode: 0o600, rank: durable ? 0 : 1, allowEmpty: true, onWritten: actsWritten });', 'the act\'s journal line by name only'), 'f-jappear').createChannelStore, 'cut');   // stale-pins: kept (the control restores the train\'s line)
    ok(!jax.kept && jax.second !== 'store-appeared', 'B-f276 1c moved (r1568 (1a)) CONTROL (the act\'s line appended by name, the train before this move): the second act is appended to the journal that came — red', JSON.stringify(jax));
    // r1568 (5b): a JOURNAL-ONLY family at open (a life that journaled and was killed before any fold: no index.json) is a store WITH
    // data: its lines replayed, its journal read at the start (its appends the store's own, never refused), the fold the exclusive
    // create of index.json
    const journalOnlyRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-jonly-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'index-acts.ndjson'), OLD_ACTS);
      const s20 = mk({ dir: d, log: qlog });
      const had = s20.index.has('fake/old');
      let act = 'ok'; try { await s20.index.update(() => { s20.index.entry('fake', 'n1').title = 'new'; }, { durable: true }); await s20.index.update(() => { s20.index.entry('fake', 'n1').title = 'newer'; }, { durable: true }); } catch (e) { act = (e && e.code) || 'threw'; }   // the first act makes index.json whole, the second is a journal LINE appended to the journal read at the start
      let fold = 'ok'; try { fold = (await s20.index.fold()) ? 'ok' : 'false'; } catch (e) { fold = (e && e.code) || 'threw'; }
      const appeared = (s20.quarantined || []).some((x) => x.kind === 'appeared');
      try { s20.close(); } catch { }
      const ixf = path.join(d, 'index.json'), ixText = fs.existsSync(ixf) ? fs.readFileSync(ixf, 'utf8') : '';
      return { had, act, fold, appeared, index: /fake\/old/.test(ixText) && /fake\/n1/.test(ixText) };
    };
    const jo = await journalOnlyRun(createChannelStore, 'head');
    ok(jo.had && jo.act === 'ok' && jo.fold === 'ok' && !jo.appeared && jo.index, 'B-f276 1c moved (the meeting, r1568 (5b)): a JOURNAL-ONLY family at open — its lines replayed, an act appended to the journal it read, the fold creates index.json holding both rows; nothing held', JSON.stringify(jo));
    const jox = await journalOnlyRun(MC.load('src/channel-store.js', anchored(SSRC, 'const actsOwn = () => ({ ownOnly: !!ixLoad.readMissing && !actsAtStart, onWritten: actsWritten });', 'const actsOwn = () => ({ ownOnly: !!ixLoad.readMissing, onWritten: actsWritten });', 'the journal read at the start taken for another\'s'), 'f-jonly').createChannelStore, 'cut');
    ok(jox.act !== 'ok' && jox.appeared, 'B-f276 1c moved (r1568 (5b)) CONTROL (the journal read at the start held to the own-only law): the act is refused as «appeared» over the store\'s own data — red', JSON.stringify(jox));
    // its round wp3niroz5 (7): index.json comes BETWEEN the replay and the first whole write of a journal-only family — the exclusive create meets
    // it: refused by name, the index held «appeared», the file that came AND the journal kept byte for byte
    const jBetweenRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-jbetween-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'index-acts.ndjson'), OLD_ACTS);
      const s24 = mk({ dir: d, log: qlog });
      const had = s24.index.has('fake/old');
      fs.writeFileSync(path.join(d, 'index.json'), IX);   // index.json CAME after the replay
      let code = 'ok'; try { await s24.index.update(() => { s24.index.entry('fake', 'b1').title = 'between'; }, { durable: true }); } catch (e) { code = (e && e.code) || 'threw'; }
      const q = (s24.quarantined || []).find((x) => x.file === 'index.json' && x.kind === 'appeared') || {};
      try { s24.close(); } catch { }
      return { had, code, kind: q.kind || null, kept: fs.readFileSync(path.join(d, 'index.json'), 'utf8') === IX, journal: fs.readFileSync(path.join(d, 'index-acts.ndjson'), 'utf8') === OLD_ACTS };
    };
    const jb = await jBetweenRun(createChannelStore, 'head');
    ok(jb.had && jb.code === 'store-appeared' && jb.kind === 'appeared' && jb.kept && jb.journal, 'its round wp3niroz5 (7): index.json comes BETWEEN the replay and the first whole write of a journal-only family — refused by name, held «appeared», the file that came and the journal kept byte for byte', JSON.stringify(jb));
    const jbx = await jBetweenRun(MC.load('src/channel-store.js', anchored(SSRC, 'return { exclusive: !!fam.missing, ownOnly: !!fam.readMissing, onWritten:', 'return { exclusive: false, ownOnly: false, onWritten:', 'neither exclusive nor own-only'), 'f-jbetween').createChannelStore, 'cut');
    ok(!jbx.kept, 'its round wp3niroz5 (7) CONTROL (the first whole write neither exclusive nor own-only): the index.json that came is written over — red', JSON.stringify(jbx));
    // its round wp3niroz5 (1): a JOURNAL-ONLY family whose index is then held because a file CAME — a journal write already queued is refused
    // for its held family, and that refusal is FINAL: the writer never says «kept in memory, retrying» for the life
    const finalRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-jfinal-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'index-acts.ndjson'), OLD_ACTS);
      const said = [], cw = console.warn, cl = console.log;
      console.warn = (...a) => said.push(a.join(' ')); console.log = (...a) => said.push(a.join(' '));
      let s21 = null, out = null, turned = false, owed = null;
      const SWf = require(path.join(REPO, 'src/store-writer.js')).storeWriter(), actsFile = path.join(d, 'index-acts.ndjson');
      try {
        s21 = mk({ dir: d, log: { warn: (...a) => said.push(a.join(' ')), log() {}, info() {} } });
        await s21.index.update(() => { s21.index.entry('fake', 'f1').title = 'one'; }, { durable: true });   // index.json made whole (its exclusive create)
        await s21.index.update(() => { s21.index.entry('fake', 'f1').title = 'two'; });   // a PACED change: its journal line queued (the pace)
        const ixf = path.join(d, 'index.json');
        fs.writeFileSync(ixf + '.other', IX); fs.renameSync(ixf + '.other', ixf);   // another index.json takes the name
        try { s21.index.flush(); } catch { }   // the index's whole write meets it: held «appeared»
        // r4363 (B-7e49; r4340 law 1): never a 1.6 s span. FIRST FACT: the queued journal write's turn came, its outcome SAID. SECOND FACT,
        // what decides «never retrying»: the process's store writer OWES nothing for the journal (pending false: no retry can come),
        // else its retry is SAID («not written (…) — kept in memory, retrying», the copy's). Each wait bounded 10 s, its expiry named
        { const t0w = Date.now(), said1 = () => said.some((l) => /channels-acts\.write not written/.test(l)), retried = () => said.some((l) => /channels-acts\.write not written \(/.test(l));
          while (!said1() && Date.now() - t0w < 10000) await new Promise((z) => setTimeout(z, 5)); turned = said1();
          const t1w = Date.now(); while (turned && !retried() && SWf.pending(actsFile) && Date.now() - t1w < 10000) await new Promise((z) => setTimeout(z, 5));
          owed = SWf.pending(actsFile) && !retried(); }
        const q = (s21.quarantined || []).find((x) => x.file === 'index.json' && x.kind === 'appeared') || {};
        out = { turned, owed, kind: q.kind || null, retrying: said.filter((l) => /channels-acts\.write not written \(/.test(l)).length, final: said.filter((l) => /channels-acts\.write not written: its file appeared/.test(l)).length };
      } finally { console.warn = cw; console.log = cl; try { s21 && s21.close(); } catch { } }
      return out;
    };
    const fn1 = await finalRun(createChannelStore, 'head');
    ok(fn1.turned && fn1.owed === false, 'HARNESS (its round wp3niroz5 (1)): the queued journal write\'s outcome was said within 10 s, and then the store writer owed nothing for the journal (no retry can come) — the leg below is judged at that', JSON.stringify(fn1));
    ok(fn1.kind === 'appeared' && fn1.retrying === 0 && fn1.final >= 1, 'its round wp3niroz5 (1): the queued journal write of a journal-only family whose index came is refused BY NAME and FINAL — never «kept in memory, retrying»', JSON.stringify(fn1));
    const fn1x = await finalRun(MC.load('src/channel-store.js', anchored(SSRC, "{ code: 'EEXIST', familyHeld: true });   // familyHeld (its round", "{ code: 'EEXIST' });   // familyHeld (its round", 'the journal\'s refusal unmarked'), 'f-jfinal').createChannelStore, 'cut');
    ok(fn1x.turned && fn1x.owed === false, 'HARNESS (its round wp3niroz5 (1) CONTROL): the queued journal write\'s outcome was said within 10 s, and its retry said within 10 s more while the writer owed it', JSON.stringify(fn1x));
    ok(fn1x.retrying >= 1, 'its round wp3niroz5 (1) CONTROL (the refusal unmarked): the writer takes it as an ordinary failure and retries for the life, «kept in memory, retrying» — red', JSON.stringify(fn1x));
    // its round wp3niroz5 (7): THE ACT'S FAILURE WORDS BY THE HOLD, whatever the writer's own record says (a stand-in writer whose record
    // reads EIO while the index's write met a file that came)
    const wordsRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-words-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      const last = new Map();
      const stand = {
        dirty: (file, o) => { last.set(file, o); },
        pending: () => false,
        flushSync: () => ({ written: [], left: [], ms: 0, budgetMs: 0 }),
        whyNotDurable: () => ({ why: 'failed', code: 'EIO' }),   // the writer's own record is NOT «already there»
        durable: (file) => { const o = last.get(file); if (o && typeof o.onWritten === 'function') o.onWritten(false, Object.assign(new Error('EEXIST'), { code: 'EEXIST' })); return Promise.resolve(false); },
      };
      const s23 = mk({ dir: d, log: qlog, writer: stand });
      let code = 'ok'; try { await s23.index.update(() => { s23.index.entry('fake', 'w').title = 'x'; }, { durable: true }); } catch (e) { code = (e && e.code) || 'threw'; }
      const q = (s23.quarantined || []).find((x) => x.kind === 'appeared') || {};
      try { s23.close(); } catch { }
      return { code, kind: q.kind || null };
    };
    const wd = await wordsRun(createChannelStore, 'head');
    ok(wd.code === 'store-appeared' && wd.kind === 'appeared', 'its round wp3niroz5 (7): the act\'s failure words by the HOLD — store-appeared by name even when the writer\'s own record reads another code (EIO)', JSON.stringify(wd));
    const wdx = await wordsRun(MC.load('src/channel-store.js', anchored(SSRC, "if ((wn && wn.code === 'EEXIST') || (ixLoad.q && ixLoad.q.kind === 'appeared')) throw", "if (wn && wn.code === 'EEXIST') throw", 'the words by the record alone'), 'f-words').createChannelStore, 'cut');   // stale-pins: kept (the control restores the line before the meeting)
    ok(wdx.code === 'not-durable', 'its round wp3niroz5 (7) CONTROL (the words by the writer\'s record alone): the act is told «not on disk yet … written when the storage can» over a file that came — red', JSON.stringify(wdx));
    // its round wp3niroz5 (7): APPEND, THE COMPACTION, APPEND THROUGH THE STORE — the compaction a fold asks rides the law; its numbers come back
    // in the reply, so the next line is never refused as «not its own»
    const storeCompactRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-scompact-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      const s25 = mk({ dir: d, log: qlog });
      const act = async (k, v) => { try { await s25.index.update(() => { s25.index.entry('fake', k).title = v; }, { durable: true }); return 'ok'; } catch (e) { return (e && e.code) || 'threw'; } };
      const out = [];
      out.push(await act('c1', 'one'));   // index.json made whole
      out.push(await act('c1', 'two'));   // a line: the journal's exclusive create
      out.push((await s25.index.fold()) ? 'ok' : 'false');   // the fold lands: the compaction is owed
      out.push((await s25.index.journalDurable()) ? 'ok' : 'false');   // the compaction lands (a whole write over its own journal)
      out.push(await act('c1', 'three'));   // a line: checked against the compaction's numbers
      const appeared = (s25.quarantined || []).some((x) => x.kind === 'appeared');
      try { s25.close(); } catch { }
      return { out: out.join(), appeared };
    };
    const sc = await storeCompactRun(createChannelStore, 'head');
    ok(sc.out === 'ok,ok,ok,ok,ok' && !sc.appeared, 'its round wp3niroz5 (7): append, the compaction, append THROUGH THE STORE — every write lands, nothing held', JSON.stringify(sc));
    const scx = await storeCompactRun(MC.load('src/channel-store.js', anchored(anchored(SSRC, "allowEmpty: true, ...actsOwn() }); }   // B-f276 1c: the compaction under the index's law", "allowEmpty: true, ownOnly: false, onWritten: actsWritten }); }   // B-f276 1c: the compaction under the index's law", 'the compaction by name'), "...actsOwn() }); }   // B-f276 1c (the meeting with B-360d unit 1)", "ownOnly: false, onWritten: actsWritten }); }   // B-f276 1c (the meeting with B-360d unit 1)", 'the journal asked by name (askActs)'), 'f-scompact').createChannelStore, 'cut');   // stale-pins: kept (the control restores the train's line)
    ok(/store-appeared$/.test(scx.out) && scx.appeared, 'its round wp3niroz5 (7) CONTROL (the compaction by name at both its doors — the fold\'s ask and askActs — its numbers never recorded): the next line refuses the store\'s own journal — the family held for nothing — red', JSON.stringify(scx));
    // its round wy3zr6ym5 (主开发 r2285 (1)): ON A CLOSED STORE the asks answer by the HOLD after the flush. Another index.json takes the
    // name after the close; a straggler act's own flush is refused «appeared» (the index held by name) — the act, «is the index durable»
    // and «fold» are none of them told «done» over an index not written
    const closedHeldRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-closedheld-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      const s26 = mk({ dir: d, log: qlog });
      const ask = async (fn) => { try { return String(await fn()); } catch (e) { return (e && e.code) || 'threw'; } };
      const first = await ask(() => s26.index.update(() => { s26.index.entry('fake', 'k1').title = 'one'; }, { durable: true }).then(() => 'ok'));   // index.json made whole: the store's own
      try { s26.close(); } catch { }
      const ixf = path.join(d, 'index.json');
      fs.writeFileSync(ixf + '.other', IX); fs.renameSync(ixf + '.other', ixf);   // another index.json takes the name after the close
      const act = await ask(() => s26.index.update(() => { s26.index.entry('fake', 'k2').title = 'late'; }, { durable: true }).then(() => 'ok'));   // a straggler act
      const durable = await ask(() => s26.index.durable());
      const fold = await ask(() => s26.index.fold());
      const q = (s26.quarantined || []).find((x) => x.file === 'index.json' && x.kind === 'appeared') || {};
      return { first, act, durable, fold, kind: q.kind || null, kept: fs.readFileSync(ixf, 'utf8') === IX };
    };
    const ch = await closedHeldRun(createChannelStore, 'head');
    ok(ch.first === 'ok' && ch.act === 'store-appeared' && ch.durable === 'false' && ch.fold === 'false' && ch.kind === 'appeared' && ch.kept, 'its round wy3zr6ym5 (r2285 (1)): ON A CLOSED STORE another index.json meets a straggler act — its flush refused «appeared»: the act refused by name, «is the index durable» and «fold» answer false, the file that came kept byte for byte', JSON.stringify(ch));
    const cha = await closedHeldRun(MC.load('src/channel-store.js', anchored(SSRC, '      const ok = closed ? !ixLoad.blocked : none ? await durableIndex() : await W().durable(whole ? indexFile : actsFile);', '      const ok = closed ? true : none ? await durableIndex() : await W().durable(whole ? indexFile : actsFile);', 'the closed act told done'), 'f-closed-act').createChannelStore, 'cut-act');   // stale-pins: kept (the control restores the line before this follow)
    ok(cha.act === 'ok', 'its round wy3zr6ym5 (r2285 (1)) CONTROL (the closed act told «done» on any return, as before): the straggler act is told saved over an index not written — red', JSON.stringify(cha));
    const chd = await closedHeldRun(MC.load('src/channel-store.js', anchored(SSRC, '    if (closed) { try { flush(); } catch { return Promise.resolve(false); } return Promise.resolve(!flushDeferred && !ixLoad.blocked && !oneStringRefused()); }   // r7087 (1): never «done» over an index the one-string refusal did not write\n    if (ixLoad.blocked) {   // r1542\'s law', '    if (closed) { try { flush(); return Promise.resolve(true); } catch { return Promise.resolve(false); } }\n    if (ixLoad.blocked) {   // r1542\'s law', 'the closed durable ask on any return'), 'f-closed-dur').createChannelStore, 'cut-dur');   // stale-pins: kept (the control restores the line before this follow)
    ok(chd.durable === 'true', 'its round wy3zr6ym5 (r2285 (1)) CONTROL (the closed «is the index durable» true on any return of the flush, as before): told on disk — red', JSON.stringify(chd));
    const chf = await closedHeldRun(MC.load('src/channel-store.js', anchored(SSRC, '      fold: () => { if (closed) { try { flush(); } catch { return Promise.resolve(false); } return Promise.resolve(!flushDeferred && !ixLoad.blocked && !oneStringRefused()); } if (ixLoad.blocked)', '      fold: () => { if (closed) { try { flush(); return Promise.resolve(true); } catch { return Promise.resolve(false); } } if (ixLoad.blocked)', 'the closed fold on any return'), 'f-closed-fold').createChannelStore, 'cut-fold');   // stale-pins: kept (the control restores the line before this follow)
    ok(chf.fold === 'true', 'its round wy3zr6ym5 (r2285 (1)) CONTROL (the closed fold true on any return of the flush, as before): told folded — red', JSON.stringify(chf));
    // (6b): a family STARTED EMPTY by the damaged door is own-only again — after its first write lands, a file that is not its own
    // takes the name: the next write is refused by name, the file kept
    const doorOwnRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-doorown-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      const ixf = path.join(d, 'index.json');
      fs.writeFileSync(ixf, '{"v":1,"conversations":{');   // torn: held as damaged, its one door
      const s18 = mk({ dir: d, log: qlog });
      const door = await s18.startDamagedEmpty('index.json');
      await s18.index.update(() => { const en = s18.index.entry('fake', 'p'); en.title = 'first'; });
      try { s18.index.flush(); } catch { }   // its first write: the exclusive create, landed
      const first = fs.existsSync(ixf) && /first/.test(fs.readFileSync(ixf, 'utf8'));
      fs.writeFileSync(ixf + '.other', IX); fs.renameSync(ixf + '.other', ixf);   // another index.json takes the name (a file of its own)
      await s18.index.update(() => { const en = s18.index.entry('fake', 'p'); en.title = 'second'; }).catch(() => { });
      try { s18.index.flush(); } catch { }
      const q = (s18.quarantined || []).find((x) => x.file === 'index.json' && x.kind === 'appeared') || {};
      s18.close();
      return { door: door && door.state, first, kind: q.kind || null, kept: fs.readFileSync(ixf, 'utf8') === IX };
    };
    const dn = await doorOwnRun(createChannelStore, 'head');
    ok(dn.door === 'pass' && dn.first && dn.kind === 'appeared' && dn.kept, 'B-f276 1c follow (r1588 (6)): a family STARTED EMPTY by the damaged door is own-only again — its first write lands, a file not its own that takes the name is never written over (held «appeared», kept)', JSON.stringify(dn));
    const dnx = await doorOwnRun(MC.load('src/channel-store.js', anchored(anchored(SSRC, 'fam.missing = true; fam.readMissing = true; fam.appearing = null;', 'fam.missing = true; fam.appearing = null;', 'the door keeps readMissing as read (1)'), '      fam.readMissing = true; if (fam === psLoad) journalWas = journalRead = false;', '      if (fam === psLoad) journalWas = journalRead = false;', 'the door keeps readMissing as read (2)'), 'f-doorown').createChannelStore, 'cut');   // stale-pins: kept (the control restores the door's text before 1c)
    ok(dnx.first && !dnx.kept, 'B-f276 1c follow (r1588 (6)) CONTROL (the door leaves the family «read»): the second write renames over the index that came — red', JSON.stringify(dnx));
    // row B-e5ba (its reader's find): THE STAMPS STARTED EMPTY by the same door, whose journal this life had read: a journal that then takes the name is another's, never appended to, never written over
    const doorStampsRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-doorstamps-${tag}`, 'channels'), lg = path.join(d, 'poll-stamps.log'); fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'poll-stamps.json'), '{"v":1,"fields":['); fs.writeFileSync(lg, LOG);   // a torn side file, and a journal beside it
      const s20 = mk({ dir: d, log: qlog, stampsDebounceMs: 20 }), door = await s20.startDamagedEmpty('poll-stamps.json'), aside = !fs.existsSync(lg);
      fs.writeFileSync(lg + '.other', LOG); fs.renameSync(lg + '.other', lg);
      s20.stamps.set('fake/a', { lastPollAt: 1795000002000 }); await s20.stamps.written(); s20.close();
      return { door: door && door.state, aside, kept: fs.readFileSync(lg, 'utf8') === LOG };
    };
    const ds = await doorStampsRun(createChannelStore, 'head');
    ok(ds.door === 'pass' && ds.aside && ds.kept, 'row B-e5ba: the poll stamps STARTED EMPTY by the damaged door: a journal that takes the name afterwards is kept byte for byte', JSON.stringify(ds));
    const dsx = await doorStampsRun(MC.load('src/channel-store.js', anchored(SSRC, 'if (fam === psLoad) journalWas = journalRead = false;', 'if (fam === psLoad) journalWas = false;', 'the door keeps the journal as read'), 'f-doorstamps').createChannelStore, 'cut');
    ok(dsx.aside && !dsx.kept, 'row B-e5ba CONTROL (the door leaves the journal «read»): this life writes into the journal that came — red', JSON.stringify(dsx));
    // S2 + S3: the writer's thread — a temp left as a second name is never opened again; our own link answered EEXIST is our link landed
    const WSRC = fs.readFileSync(path.join(REPO, 'src/store-writer-worker.js'), 'utf-8');
    const workerRun = (WK, tag) => {
      const d = path.join(ROOT, `store-worker-${tag}`); fs.mkdirSync(d, { recursive: true });
      const file = path.join(d, 'x.json'), tmp = file + '.tmp-1-w';
      const out = {};
      // S3: the link lands, its answer is EEXIST (an NFS retransmit)
      const F3 = Object.assign(Object.create(fs), { linkSync: (a, b) => { fs.linkSync(a, b); throw Object.assign(new Error('EEXIST'), { code: 'EEXIST' }); } });
      try { WK.writeJob({ file, tmp, parts: ['{"v":1}'], exclusive: true }, F3); out.s3 = fs.readFileSync(file, 'utf8') === '{"v":1}' && !fs.existsSync(tmp) ? 'landed' : 'odd'; } catch (e) { out.s3 = (e && e.code) || 'threw'; }
      // S2: the next exclusive file — its temp's removal FAILS after the link; the next write fails part-way: the store stays whole
      const file2 = path.join(d, 'y.json'), tmp2 = file2 + '.tmp-1-w';
      let failUnlink = true;
      const F2 = Object.assign(Object.create(fs), { unlinkSync: (p) => { if (failUnlink && p === tmp2) { failUnlink = false; throw Object.assign(new Error('EIO'), { code: 'EIO' }); } return fs.unlinkSync(p); } });
      try { WK.writeJob({ file: file2, tmp: tmp2, parts: ['{"v":1,"a":"whole"}'], exclusive: true }, F2); } catch (e) { out.first = (e && e.code) || 'threw'; }
      const F2b = Object.assign(Object.create(fs), { writeSync: () => { throw Object.assign(new Error('EIO'), { code: 'EIO' }); } });
      try { WK.writeJob({ file: file2, tmp: tmp2, parts: ['{"v":1,"a":"next"}'] }, F2b); out.second = 'no-throw'; } catch (e) { out.second = (e && e.code) || 'threw'; }
      try { fs.unlinkSync(tmp2); } catch { }
      out.storeWhole = fs.readFileSync(file2, 'utf8') === '{"v":1,"a":"whole"}';
      return out;
    };
    const wk = workerRun(require(path.join(REPO, 'src/store-writer-worker.js')), 'head');
    ok(wk.s3 === 'landed' && wk.second === 'EIO' && wk.storeWhole, 'r1 S3 / S2: an EEXIST whose file IS the temp is our own link landed (never «appeared»); a temp whose removal failed after its link is never opened again — a later write that fails part-way leaves the store whole', JSON.stringify(wk));
    const cutW = anchored(anchored(WSRC, "    if (e && e.code === 'EEXIST' && sameFile(fs, tmp, file)) { dropTemp(fs, tmp); return true; }\n", '', 'our own link not recognised'),
      "  if (LINKED.has(m.tmp) && !dropTemp(fs, m.tmp)) throw", "  if (false) throw", 'the second name opened');
    const wkx = workerRun(MC.load('src/store-writer-worker.js', cutW, 'r1-s2s3'), 'cut');
    ok(wkx.s3 === 'EEXIST' && !wkx.storeWhole, 'r1 S3 / S2 CONTROL (no inode check, the second name opened): our own link reads as «appeared», and the failed write truncates the live store through the shared inode — red', JSON.stringify(wkx));
    // ── round wwlskwphv lens 3: the writer's no-link FALLBACK (a filesystem without hard links: a last look, then the rename) and its
    // OWN-TEMP sweep (a second name left by an earlier life of the thread is removed before a temp is opened)
    const fallbackRun = (WK, tag) => {
      const d = path.join(ROOT, `store-nolink-${tag}`); fs.mkdirSync(d, { recursive: true });
      const FE = Object.assign(Object.create(fs), { linkSync: () => { throw Object.assign(new Error('EPERM'), { code: 'EPERM' }); } });
      const f1 = path.join(d, 'new.json'), f2 = path.join(d, 'there.json');
      fs.writeFileSync(f2, '{"theirs":1}');
      const out = {};
      try { WK.writeJob({ file: f1, tmp: f1 + '.tmp-1-w', parts: ['{"v":1}'], exclusive: true }, FE); out.fresh = fs.readFileSync(f1, 'utf8'); } catch (e) { out.fresh = (e && e.code) || 'threw'; }
      try { WK.writeJob({ file: f2, tmp: f2 + '.tmp-1-w', parts: ['{"v":1}'], exclusive: true }, FE); out.there = 'written'; } catch (e) { out.there = (e && e.code) || 'threw'; }
      out.kept = fs.readFileSync(f2, 'utf8') === '{"theirs":1}';
      return out;
    };
    const fb = fallbackRun(require(path.join(REPO, 'src/store-writer-worker.js')), 'head');
    ok(fb.fresh === '{"v":1}' && fb.there === 'EEXIST' && fb.kept, 'lens 3: a filesystem without hard links (EPERM): an exclusive create of a new file lands by the rename; over a file already there it is refused EEXIST, the file kept', JSON.stringify(fb));
    const fbx = fallbackRun(MC.load('src/store-writer-worker.js', anchored(WSRC, "    if (fs.existsSync(file)) throw Object.assign(new Error(`${file} appeared since its store read it missing`), { code: 'EEXIST' });\n", '', 'no last look'), 'lens3-nolink'), 'cut');
    ok(!fbx.kept && fbx.there === 'written', 'lens 3 CONTROL (no last look): the fallback renames over the file that was there — red', JSON.stringify(fbx));
    const sweepRun = (WK, tag) => {
      const d = path.join(ROOT, `store-ownsweep-${tag}`); fs.mkdirSync(d, { recursive: true });
      const f = path.join(d, 'y.json'), t = `${f}.tmp-${process.pid}-w`;
      fs.writeFileSync(f, '{"v":1,"a":"whole"}');
      fs.linkSync(f, t);   // an earlier life of the thread left its temp as a SECOND NAME of the store
      const FW = Object.assign(Object.create(fs), { writeSync: () => { throw Object.assign(new Error('EIO'), { code: 'EIO' }); } });
      let code = null; try { WK.writeJob({ file: f, tmp: t, parts: ['{"v":1,"a":"next"}'] }, FW); } catch (e) { code = (e && e.code) || 'threw'; }
      try { fs.unlinkSync(t); } catch { }
      return { code, whole: fs.readFileSync(f, 'utf8') === '{"v":1,"a":"whole"}' };
    };
    const fresh = (tag) => MC.load('src/store-writer-worker.js', anchored(WSRC, 'module.exports = { writeJob, pieceJob, writeAll, sweepTemps, linkedHere, rewriteJob };', `module.exports = { writeJob, pieceJob, writeAll, sweepTemps, linkedHere, rewriteJob };   // a fresh life of the thread (${tag})`, `fresh life ${tag}`), `life-${tag}`);   // a module of its own: its first sweep of the file
    const sw = sweepRun(fresh('head'), 'head');
    ok(sw.code === 'EIO' && sw.whole, 'lens 3: a temp of THIS road left by an earlier life of the thread (a second name of the store) is removed at the first sweep — a write that then fails part-way leaves the store whole', JSON.stringify(sw));
    const swx = sweepRun(MC.load('src/store-writer-worker.js', anchored(WSRC, ' || path.join(dir, n) === ownTmp)) {', ')) {', 'no own-temp sweep'), 'lens3-sweep'), 'cut');
    ok(!swx.whole, 'lens 3 CONTROL (only other pids\' temps swept): the open truncates the live store through its second name — red', JSON.stringify(swx));
    // B-f276 1c FOLLOW (its round whfrsuwsp lens 3 — 1c's line said this leg was there; it was not): the own-temp sweep's FAILED
    // unlink marks the temp a second name (LINKED) — never opened again: the write is refused by name, the store whole
    const unlinkRun = (WK, tag) => {
      const d = path.join(ROOT, `store-ownsweep-fail-${tag}`); fs.mkdirSync(d, { recursive: true });
      const f = path.join(d, 'y.json'), t = `${f}.tmp-${process.pid}-w`;
      fs.writeFileSync(f, '{"v":1,"a":"whole"}');
      fs.linkSync(f, t);   // an earlier life left its temp as a SECOND NAME of the store
      const FW = Object.assign(Object.create(fs), { unlinkSync: (p) => { if (path.resolve(String(p)) === path.resolve(t)) throw Object.assign(new Error('EPERM'), { code: 'EPERM' }); return fs.unlinkSync(p); }, writeSync: () => { throw Object.assign(new Error('EIO'), { code: 'EIO' }); } });
      let code = null; try { WK.writeJob({ file: f, tmp: t, parts: ['{"v":1,"a":"next"}'] }, FW); } catch (e) { code = (e && e.code) || 'threw'; }
      try { fs.unlinkSync(t); } catch { }
      return { code, whole: fs.readFileSync(f, 'utf8') === '{"v":1,"a":"whole"}' };
    };
    const uf = unlinkRun(fresh('unlink'), 'head');
    ok(uf.code === 'ETEMPLINKED' && uf.whole, 'B-f276 1c follow (lens 3): the own-temp sweep\'s FAILED unlink marks the temp a second name — the write through it refused by name (ETEMPLINKED), the store whole', JSON.stringify(uf));
    const ufx = unlinkRun(MC.load('src/store-writer-worker.js', anchored(WSRC, " && sameFile(fs, ownTmp, file)) LINKED.add(ownTmp); } }", " && false) LINKED.add(ownTmp); } }", 'the failed unlink marks nothing'), 'f-unlink'), 'cut');
    ok(!ufx.whole, 'B-f276 1c follow (lens 3) CONTROL (the failed unlink marks nothing): the open truncates the store through its second name — red', JSON.stringify(ufx));
    // (3) THE OWN NUMBERS (主开发 r1588 (3)): the store's own cell (m.own) first, the thread's map second — two lives of the thread
    // (one started again between two writes of the other) rewrite the store's own file 24 times: never refused
    const lifeOf = (src, tag) => MC.load('src/store-writer-worker.js', anchored(src, 'module.exports = { writeJob, pieceJob, writeAll, sweepTemps, linkedHere, rewriteJob };', `module.exports = { writeJob, pieceJob, writeAll, sweepTemps, linkedHere, rewriteJob };   // a life of the thread (${tag})`, `life ${tag}`), `life-${tag}`);
    const ownRun = (LA, LB, tag) => {
      const d = path.join(ROOT, `store-ownorder-${tag}`); fs.mkdirSync(d, { recursive: true });
      const f = path.join(d, 'z.json'), t = `${f}.tmp-${process.pid}-w`;
      let own = null, refused = 0, landed = 0;
      const hist = [];
      for (let i = 0; i < 24; i++) {
        const WK = i % 3 === 1 ? LB : LA;
        const give = i % 6 === 3 && hist.length > 1 ? hist[hist.length - 2] : own;   // every sixth: a job sent before the last reply came back (its cell one write old)
        try { const r = WK.writeJob({ file: f, tmp: t, parts: [`{"v":1,"n":${i}}`], ownOnly: true, exclusive: i === 0, own: give }); if (r && r.own) { own = r.own; hist.push(r.own); } landed++; } catch (e) { if (e && e.code === 'EEXIST') refused++; else throw e; }
      }
      return { landed, refused, last: fs.readFileSync(f, 'utf8') };
    };
    const on = ownRun(lifeOf(WSRC, 'own-a'), lifeOf(WSRC, 'own-b'), 'head');
    ok(on.landed === 24 && on.refused === 0 && on.last === '{"v":1,"n":23}', 'B-f276 1c follow (r1588 (3)): THE OWN NUMBERS — the store\'s own file, rewritten 24 times by two lives of the thread (one started again between the other\'s writes), is never refused', JSON.stringify(on));
    const ONE = (first) => anchored(anchored(anchored(anchored(WSRC, 'const mine = [m.own, OWN.get(m.file)].filter(Boolean);', `const mine = ${first} || null;`, 'one cell (append)'), 'if (mine.length && !mine.some((x) => st.ino === x.ino && st.dev === x.dev)) {', 'if (mine && !(st.ino === mine.ino && st.dev === mine.dev)) {', 'one cell (append check)'), 'mine = [m.own, OWN.get(m.file)].filter(Boolean);   // the store', `mine = ${first} || null;   // the store`, 'one cell (whole)'), 'if (cur && !mine.some((x) => cur.ino === x.ino && cur.dev === x.dev)) throw notOwn(m.file);', 'if (cur && !(mine && cur.ino === mine.ino && cur.dev === mine.dev)) throw notOwn(m.file);', 'one cell (whole check)');   // stale-pins: kept (the controls restore the one-cell forms)
    const OLD = ONE('OWN.get(m.file) || m.own');   // stale-pins: kept (the control restores the 1c tip's text)
    const onx = ownRun(lifeOf(OLD, 'own-old-a'), lifeOf(OLD, 'own-old-b'), 'cut');
    ok(onx.refused > 0, 'B-f276 1c follow (r1588 (3)) CONTROL (the thread\'s map first, the 1c tip): the first life refuses the store\'s own file once the other rewrote it — the family held for nothing — red', JSON.stringify(onx));
    const onc = ownRun(lifeOf(ONE('m.own || OWN.get(m.file)'), 'own-cell-a'), lifeOf(ONE('m.own || OWN.get(m.file)'), 'own-cell-b'), 'cell');   // stale-pins: kept (the control restores cc8630c77's text)
    ok(onc.refused > 0, 'B-f276 1c follow (r1588 (3)) CONTROL (the store\'s cell alone, cc8630c77): a job sent before the last reply came back refuses the store\'s own file — red', JSON.stringify(onc));
    // judged (the r1568 road-by-road read): a LATER own-only append never creates the file — a journal gone since is refused as not
    // its own (its store holds the family), never made again empty in a folder that may be a mount's
    const goneRun = (WK, tag) => {
      const d = path.join(ROOT, `store-owngone-${tag}`); fs.mkdirSync(d, { recursive: true });
      const f = path.join(d, 'acts.ndjson');
      const r1 = WK.writeJob({ file: f, append: true, parts: ['{"seq":1}\n'], ownOnly: true });   // its first append: the exclusive create
      fs.unlinkSync(f);   // the journal gone since
      let code = null; try { WK.writeJob({ file: f, append: true, parts: ['{"seq":2}\n'], ownOnly: true, own: r1 && r1.own }); } catch (e) { code = e && e.code; }
      return { own: !!(r1 && r1.own), code, made: fs.existsSync(f) };
    };
    const gn = goneRun(fresh('gone'), 'head');
    ok(gn.own && gn.code === 'EEXIST' && !gn.made, 'B-f276 1c follow (judged): a journal gone since an own-only store made it — the next append refused as not its own, NOTHING made in its place', JSON.stringify(gn));
    // B-f276 1c MOVED (the meeting with B-360d unit 1, 主开发 r1568 (4b)): append, the COMPACTION (a whole write over its own journal),
    // append — the next line is checked against the compaction's own numbers, never refused as «not its own»
    const compactLegRun = (WK, tag) => {
      const d = path.join(ROOT, `store-owncompact-${tag}`); fs.mkdirSync(d, { recursive: true });
      const f = path.join(d, 'acts.ndjson'), t = `${f}.tmp-${process.pid}-w`;
      let own = null; const out = [];
      const step = (m) => { try { const r = WK.writeJob(m); if (r && r.own) own = r.own; out.push('ok'); } catch (e) { out.push((e && e.code) || 'threw'); } };
      step({ file: f, append: true, parts: ['{"seq":1}\n'], ownOnly: true });
      step({ file: f, tmp: t, parts: ['{"seq":1}\n{"seq":2}\n'], ownOnly: true, own });
      step({ file: f, append: true, parts: ['{"seq":3}\n'], ownOnly: true, own });
      return { out: out.join(), text: fs.readFileSync(f, 'utf8') };
    };
    // its round wp3niroz5 (3): the writer refuses BY NAME a job that asks a rewrite under the own-file law
    const rewriteRun = (WK, tag) => {
      const d = path.join(ROOT, `store-rewriteown-${tag}`); fs.mkdirSync(d, { recursive: true });
      const f = path.join(d, 'acts.ndjson'); fs.writeFileSync(f, '{"seq":1}\n');
      let code = 'ok'; try { WK.writeJob({ file: f, tmp: `${f}.tmp-${process.pid}-w`, parts: [], rewrite: { ranges: [0, 10], size: 10 }, ownOnly: true }); } catch (e) { code = (e && e.code) || 'threw'; }
      return { code, same: fs.readFileSync(f, 'utf8') === '{"seq":1}\n' };
    };
    const rw = rewriteRun(fresh('rewriteown'), 'head');
    ok(rw.code === 'EREWRITEOWN' && rw.same, 'its round wp3niroz5 (3): a job asking BOTH a rewrite and the own-file law is refused by name (EREWRITEOWN), its file untouched', JSON.stringify(rw));
    const rwx = rewriteRun(MC.load('src/store-writer-worker.js', anchored(WSRC, "  if (m.rewrite && (m.ownOnly || m.exclusive)) throw", "  if (false) throw", 'the rewrite asks no law'), 'f-rewriteown'), 'cut');
    ok(rwx.code !== 'EREWRITEOWN', 'its round wp3niroz5 (3) CONTROL (the rewrite asks no law): the job goes to the rewrite road by name — red', JSON.stringify(rwx));
    const cmp = compactLegRun(fresh('compact'), 'head');
    ok(cmp.out === 'ok,ok,ok' && cmp.text === '{"seq":1}\n{"seq":2}\n{"seq":3}\n', 'B-f276 1c moved (the meeting, r1568 (4b)): append, the compaction over its own journal, append — the last line checked against the compaction\'s own numbers lands', JSON.stringify(cmp));
    const cmpx = compactLegRun(MC.load('src/store-writer-worker.js', anchored(WSRC, '  if (made) { res = { own: made }; OWN.set(m.file, made); }\n', '', 'the rename keeps the old numbers'), 'f-compact'), 'cut');   // stale-pins: kept (the control cuts its own unit\'s line)
    ok(/,EEXIST$/.test(cmpx.out), 'B-f276 1c moved (r1568 (4b)) CONTROL (an own-only rename keeps the old numbers): the next line refuses the store\'s own journal — the family held for nothing — red', JSON.stringify(cmpx));
    const gnx = goneRun(MC.load('src/store-writer-worker.js', anchored(WSRC, "'ax' : FS.constants.O_WRONLY | FS.constants.O_APPEND | NOW) :", "'ax' : FS.constants.O_WRONLY | FS.constants.O_APPEND | FS.constants.O_CREAT | NOW) :", 'the later open creates'), 'f-gone'), 'cut');
    ok(gnx.made, 'B-f276 1c follow (judged) CONTROL (the later open creates, the 1c tip): an empty journal is made where none was — red', JSON.stringify(gnx));
    // lens 3: a PACED change (no durable door, a stamp or a row's bookkeeping) that meets an index that appeared — never written over it;
    // the index held at once, its file kept (a person's act takes the durable road: refused by name, ixAppearRun above)
    const pacedRun = async (mk, tag) => {
      const d = path.join(ROOT, `store-pacedappear-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      const s14 = mk({ dir: d, log: qlog });
      fs.writeFileSync(path.join(d, 'index.json.came'), IX); fs.renameSync(path.join(d, 'index.json.came'), path.join(d, 'index.json'));   // row B-f37d A1 (4): the store's own EMPTY index stands from its open — an index that APPEARS is another file taking the name (a late mount's), never the same file rewritten in place
      await s14.index.update(() => { const en = s14.index.entry('fake', 'p'); en.title = 'paced'; });   // no durable: resolves in memory
      try { s14.index.flush(); } catch { }
      const q = (s14.quarantined || []).find((x) => x.file === 'index.json') || {};
      s14.close();
      return { kind: q.kind || null, kept: fs.readFileSync(path.join(d, 'index.json'), 'utf8') === IX };
    };
    const pc = await pacedRun(createChannelStore, 'head');
    ok(pc.kind === 'appeared' && pc.kept, 'lens 3: a PACED index change that meets an index that appeared is never written over it — the index held at once, its file kept', JSON.stringify(pc));
    const pcx = await pacedRun(MC.load('src/channel-store.js', anchored(SSRC, 'return { exclusive: !!fam.missing, ownOnly: !!fam.readMissing, onWritten:', 'return { exclusive: false, ownOnly: false, onWritten:', 'neither exclusive nor own-only'), 'lens3-paced').createChannelStore, 'cut');
    ok(!pcx.kept, 'lens 3 CONTROL (neither exclusive nor own-only): the paced write renames over the index that came — red', JSON.stringify(pcx));
    // lens 3: TWO PRESSES at once share one answer (one set-aside); a put-back that FAILS leaves the other file under the dated name, said
    const pressRun = async (tag, failBack) => {
      const d = path.join(ROOT, `store-press-${tag}`, 'channels'); fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'index.json'), '{"v":1,"conversations":{');
      fs.writeFileSync(path.join(d, 'index-acts.ndjson'), OLD_ACTS);
      const said = [];
      const s15 = createChannelStore({ dir: d, log: { warn: (...a) => said.push(a.join(' ')), log() {}, info() {} } });
      const real = fs.promises.rename, ixf = path.join(d, 'index.json');
      if (failBack) fs.promises.rename = async function (a, b) { if (path.resolve(String(a)) === path.resolve(ixf) || /index-acts\.ndjson\.damaged-/.test(String(a))) throw Object.assign(new Error('EIO'), { code: 'EIO' }); return real.call(this, a, b); };
      let both;
      try { both = await Promise.all([s15.startDamagedEmpty('index.json'), s15.startDamagedEmpty('index.json')]); } finally { fs.promises.rename = real; }
      s15.close();
      return { a: both[0].state, b: both[1].state, same: both[0] === both[1], asides: fs.readdirSync(d).filter((n) => /\.damaged-/.test(n)).length, byHand: said.some((l) => /move it back by hand/.test(l)) };
    };
    const p2 = await pressRun('two', false);
    ok(p2.a === 'pass' && p2.same && p2.asides === 2, 'lens 3: two presses at once share ONE answer — the index and its journal set aside once', JSON.stringify(p2));
    const pf = await pressRun('back', true);
    ok(pf.a === 'failed' && pf.asides === 1 && pf.byHand, 'lens 3: a press whose own set-aside fails and whose put-back fails too — the journal left under the dated name, said «move it back by hand», the door failed', JSON.stringify(pf));
    // lens 3: the ALIASES family refused at the store while held (its own refusal, as adapters / outbox / groups have theirs)
    {
      const d = path.join(ROOT, 'store-aliases-held', 'channels'); fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'aliases.json'), '{"v":1,"aliases":{');
      const s16 = createChannelStore({ dir: d, log: qlog });
      let code = null; try { await s16.aliases.update((al) => { al.aliases.fake = { u1: { alias: 'x', at: 1 } }; }); } catch (e) { code = (e && e.code) || 'threw'; }
      s16.close();
      ok(code === 'store-blocked' && fs.readFileSync(path.join(d, 'aliases.json'), 'utf8') === '{"v":1,"aliases":{', 'lens 3: aliases.json held (torn) — its update refused BY NAME at the store, its bytes untouched', String(code));
    }
  }
  // B-f276 1c (round wwlskwphv, lens 3): ⑮b's PURE checks in the FAST tier too (test-channel-store holds them heavy) — the walls census,
  // the wrapper's deny by default, a failed message-log read trims nothing
  {
    const SM = require(path.join(REPO, 'src/channel-store.js'));
    const W = SM.HELD_WALLS || {};
    const files = ['src/channel-store.js', 'src/server/channels-engine.js', 'src/server/channels-outbound.js', 'src/server/channels-auth.js', 'src/server/channels-access.js', 'src/server/groups-engine.js'];
    const text = files.map((f) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1')).join('\n');
    const asked = new Map();
    for (const m of text.matchAll(/wallHeld\('([A-Za-z]+)'\)|\bHELD_WALLS\.([A-Za-z]+) &&/g)) { const n = m[1] || m[2]; asked.set(n, (asked.get(n) || 0) + 1); }
    const rows = Object.keys(W);
    const unasked = rows.filter((n) => !asked.has(n)), twice = rows.filter((n) => (asked.get(n) || 0) > 1), stray = [...asked.keys()].filter((n) => !rows.includes(n));
    ok(rows.length >= 7 && !unasked.length && !twice.length && !stray.length, `THE WALLS (fast): every cleanup over what a family holds is a row of HELD_WALLS (${rows.length}) and asks it ITSELF exactly once`, JSON.stringify({ unasked, twice, stray }));
    const api = SM.pauseDoorsOf({ plantedNewDoor: () => 'yes', allowedDoor: () => 'ok' }, { allowedDoor: ['allow', 'sync', 'a test row'] }, { held: () => true, error: () => Object.assign(new Error('paused'), { code: 'store-blocked' }), answer: () => ({ ok: false }) });
    let threw = null; try { api.plantedNewDoor(); } catch (e) { threw = e && e.code; }
    ok(threw === 'store-blocked' && api.allowedDoor() === 'ok', 'THE WRAPPER (fast): a PLANTED door with no row is refused while paused (deny by default); an allowed door answers', JSON.stringify({ threw }));
    const d2 = path.join(ROOT, 'wall-trim-fast'); const st2 = SM.createChannelStore({ dir: d2, log: { log() {}, info() {}, warn() {}, error() {} } });
    fs.mkdirSync(path.join(d2, 'msgs', 'fake', 'c1.ndjson'), { recursive: true });   // the log's read fails (EISDIR)
    const t = st2.trim('fake', 'c1');
    st2.close();
    ok(t && t.unread === true && t.removed === 0, 'trim (fast): a message log whose read FAILED trims nothing (only ENOENT is «no log»)', JSON.stringify(t));
  }
  // B-f276 1c (its read r1 M4 / S4): every agent msg route asks the groups' pause FIRST (a refused door throws synchronously — inside an
  // async route it hung the request), and the group answer maps store-blocked to 503
  {
    const AR = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8');
    const routes = ["app.post('/api/agent/msg/send'", "app.post('/api/agent/msg/dispatch'", "app.get('/api/agent/msg/groups'", "app.get('/api/agent/msg/read'", "app.post('/api/agent/msg/withdraw'", "app.post('/api/agent/msg/group'"];
    const asks = routes.map((r) => { const i = AR.indexOf(r); return i >= 0 && /^[^]*?if \(!(?:who|c)\) return;\n  if \(msgPausedRefused\(res\)\) return;/.test(AR.slice(i, i + 400)); });
    ok(asks.every(Boolean) && /const status = code === 'store-blocked' \? 503 :/.test(AR) && /const msgPausedRefused = \(res\) => \{ const ge = groupsEngine\(\);/.test(AR), 'PIN (B-f276 1c, r1 M4 / S4): the six agent msg routes ask the groups\' pause first (503 store-blocked by name), and groupAnswer maps store-blocked to 503', JSON.stringify(asks));
  }
  // the For-you notice: the channels engine files ONE item per held file — a damaged one carries its door (the For-you check row)
  const ddir = path.join(ROOT, 'store-corrupt-engine');
  fs.mkdirSync(path.join(ddir, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(ddir, 'channels', 'groups.json'), CORRUPT);
  const filed = [];
  const CE = require(path.join(REPO, 'src/server/channels-engine.js'));
  const ce = CE.create({ dataDir: ddir, env: {}, broadcast() {}, userTodos: { add: (key, it) => { filed.push({ key, ...it }); return { id: 't' + filed.length }; }, get: () => null, setStatus() {} }, deliver: null, serverSetting: () => undefined, log: { log() {}, warn() {}, error() {}, info() {} } });
  const fi = filed.find((x) => /groups\.json/.test(x.text || ''));
  ok(!!fi && fi.i18n && /could not be read as itself \(damaged\)/.test(fi.i18n.text.key) && fi.action && fi.action.type === 'channel-store-damaged' && fi.action.file === 'groups.json', 'the channels engine files ONE "For you" item naming the DAMAGED file — its words as i18n structure, its one door as the action (Start it empty)', JSON.stringify(fi && { key: fi.i18n && fi.i18n.text.key, action: fi.action }));
  try { ce.stop(); } catch {}
  try { ce.store.close(); } catch {}
}

console.log('§3g the owner\'s unread is NOT re-read from every log on every broadcast (r2 finding 5)');
{
  // B-574d: the engine keeps ONE group's log (tailsBytes 1), or two hundred small ones all lie in memory and this law is never asked; a read off the loop counts like one on it
  const f = fixture('e7', { tailsBytes: 1 });
  const ids = [];
  for (let i = 0; i < 200; i++) { const g = await f.eng.create({ by: A, name: `load ${i}`, members: [B], quiet: true }); ids.push(g.group.id); }
  // a few messages in some groups, the owner has read none
  for (let i = 0; i < 20; i++) await f.eng.post({ group: ids[i], from: A, text: `seed ${i}` });
  // lane paced-wake-retry r10 (F3′): «unread» = the MESSAGES people wrote — a system row (create / invite / rename …) is never unread
  const truth = (gid, who, since) => f.store.readTail('groups', gid, { limit: 5000 }).filter((r) => r.at > since && ((r.raw && r.raw.kind) || 'message') === 'message' && !(r.author && r.author.id === who)).length;
  const warm = async () => { const w = f.eng.logsReady(ids); if (w) await w; };   // every log is in memory for the step behind this, then one again
  await warm(); f.eng.list(); f.eng.listFor(B);   // every count is made once
  await new Promise((r) => setImmediate(r));   // …and the logs are let go but one: the post below meets a cold log (kept by `warm`, it would read none and this law would not be asked)
  let reads = 0;
  const real = f.store.readTail, realAsync = f.store.readTailAsync;
  f.store.readTail = (...a) => { reads++; return real.apply(f.store, a); };
  f.store.readTailAsync = (...a) => { reads++; return realAsync.apply(f.store, a); };
  const t0 = process.hrtime.bigint();
  await f.eng.post({ group: ids[7], from: A, text: 'one more' });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  ok(reads >= 1 && reads <= 2, `ONE post with 200 groups re-reads at most 2 logs (was one per unread group: 200) — ${reads} reads, ${ms.toFixed(1)} ms`);
  reads = 0;
  const lst = f.eng.list();
  const lf = f.eng.listFor(B);
  ok(reads === 0, `list() + listFor() after that post read NO log (${reads})`);
  f.store.readTail = real; f.store.readTailAsync = realAsync;
  const bad = [];
  for (const g of lst) { const want = truth(g.id, G.OWNER, 0); if (g.unread !== want) bad.push(`${g.id}:${g.unread}≠${want}`); }
  for (const g of lf) { const m = f.store.groups.live().groups[g.id].members.find((x) => x.member === B); const since = Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : m.joinedAt - 1; const want = truth(g.id, B, since); if (g.unread !== want) bad.push(`B:${g.id}:${g.unread}≠${want}`); }
  ok(bad.length === 0, 'every unread count (the owner\'s AND a member\'s) equals a from-scratch count over the log', bad.slice(0, 5).join(' '));
  await f.eng.markRead({ group: ids[7] });
  ok(f.eng.list().find((g) => g.id === ids[7]).unread === 0, 'markRead ⇒ 0 at once');
  await f.eng.post({ group: ids[7], from: B, text: 'from beta' });
  ok(f.eng.list().find((g) => g.id === ids[7]).unread === 1 && f.eng.listFor(B).find((g) => g.id === ids[7]).unread === truth(ids[7], B, (() => { const m = f.store.groups.live().groups[ids[7]].members.find((x) => x.member === B); return Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : m.joinedAt - 1; })()), '…and a new message counts again (the owner 1; beta\'s own message not counted for beta)');
  await warm(); const rep = f.eng.reportsForTurn(B, { budget: 4096 });
  await f.eng.commitReports(B, rep.marks); await warm();
  const after = f.eng.listFor(B).filter((g) => rep.marks.some((mk) => mk.groupId === g.id));
  ok(after.length > 0 && after.every((g) => g.unread === truth(g.id, B, f.store.groups.live().groups[g.id].members.find((x) => x.member === B).reportedUpTo)), 'after a report commits, the member\'s counts follow its marker');
  f.close();
}

console.log('§3g2 B-b17f the boot warm-up reads each group\'s log ONCE, off the loop, in windows — nothing counted stale');
{ // the hub's start over a store of groups with long logs (the row: 300 groups × 2 000 records held the loop 80–100 ms a
  // turn for 8 s — four groups a turn, each log read in full for the owner and again per member). Judged by its MECHANISM
  // (counts, never a clock): the sync reads, the async reads and their window, the counts against a from-scratch count,
  // a record that lands while a group's log is read
  const NG = 12, NR = 400, WIN = 64 * 1024;
  const f = fixture('e7warm');
  const ids = [];
  for (let i = 0; i < NG; i++) { const g = await f.eng.create({ by: A, name: `warm ${i}`, members: [B, C], quiet: true }); ids.push(g.group.id); }
  const AT = T0 + 1e9, authors = [A, B, C];
  for (const gid of ids) await f.store.appendRecords('groups', gid, Array.from({ length: NR }, (_, k) => ({ adapterId: 'groups', convId: gid, vendorId: `gm-w${k.toString(36)}`, at: AT + k, author: { id: authors[k % 3], name: 'm', isSelf: false, isBot: false }, text: `a warm-up record of an ordinary length, a path /srv/work/p and a sha 0123456789 — ${k}`, mentions: [], raw: { kind: 'message' } })));
  await f.store.groups.update((gr) => { for (const gid of ids) gr.groups[gid].lastAt = AT + NR - 1; });
  const dataDir = f.dataDir, roster = f.roster;
  f.close();
  const truth = (st, gid, who, since) => st.readTail('groups', gid, { limit: 5000 }).filter((r) => r.at > since && ((r.raw && r.raw.kind) || 'message') === 'message' && !(r.author && r.author.id === who)).length;
  const sinceOf = (st, gid, who) => { const m = st.groups.live().groups[gid].members.find((x) => x.member === who); return Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : m.joinedAt - 1; };
  const boot = (ge, midRead = null, onSay = null, opts = {}) => {
    const st = createChannelStore({ dir: path.join(dataDir, 'channels') });
    const seen = { sync: 0, async: [], done: 0 }, rt = st.readTail, rta = st.readTailAsync;
    const b = { st, seen, eng: null, spyOff: () => { st.readTail = rt; } };
    st.readTail = (...a) => { seen.sync++; return rt.apply(st, a); };
    st.readTailAsync = async (ad, gid, o) => { seen.async.push({ gid, windowBytes: o && o.windowBytes }); try { const r = await rta.call(st, ad, gid, o); if (midRead) await midRead(b, gid); return r; } finally { seen.done++; } };
    b.eng = ge.create({ store: st, deliver: null, broadcast: (m) => { if (onSay) onSay(m); }, now: () => Date.now(), roster: () => roster, groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} }, ...opts });
    return b;
  };
  // the warm-up has ENDED its reads: every async read FINISHED (its spy's finally), or the sync reads counted — then turns for its last count
  // r4363 (the flake census of 2.369.419, row 68: «a 2 s fixed span, silent»): a bound of 10 s, and its expiry fails BY NAME; the five
  // immediates after it only drain the last read's own promise chain (microtasks), never a wait on another party
  const settle = async (b, want) => { const t0s = Date.now(); while (b.seen.done + b.seen.sync < want && Date.now() - t0s < 10000) await new Promise((r) => setTimeout(r, 5)); if (b.seen.done + b.seen.sync < want) ok(false, `HARNESS (settle): ${b.seen.done + b.seen.sync} of ${want} warm read(s) ended within 10 s — the leg after it is not judged on them`); for (let k = 0; k < 5; k++) await new Promise((r) => setImmediate(r)); };
  // r4363 (row 69: «N setImmediate turns, the warm-up's end»): the warm-up's END is the engine's own onWarmed (its finally: the end is said
  // in the same turn), awaited with a 10 s bound whose expiry fails BY NAME
  const warmedOf = () => { let done = false; return { onWarmed: () => { done = true; }, wait: async (what) => { const t0e = Date.now(); while (!done && Date.now() - t0e < 10000) await new Promise((r) => setTimeout(r, 5)); if (!done) ok(false, `HARNESS (${what}): the warm-up did not end within 10 s — the leg after it is not judged on its end`); return done; } }; };
  // (a) THE WARM-UP: no sync read; ONE async read per group (the owner and both members counted from it), in 64 KB windows
  const b1 = boot(GE);
  await settle(b1, NG);
  const wins = [...new Set(b1.seen.async.map((x) => x.windowBytes))];
  ok(b1.seen.sync === 0 && b1.seen.async.length === NG && new Set(b1.seen.async.map((x) => x.gid)).size === NG && wins.length === 1 && wins[0] === WIN,
    `§3g2 the warm-up read ${NG} groups' logs (${NR} records each): ${b1.seen.async.length} async read(s), one per group, in ${wins.join(',')} B windows; ${b1.seen.sync} sync read(s)`);
  // (b) after it, list() + listFor() read NO log, and every count is the from-scratch count
  const lst = b1.eng.list(), lfB = b1.eng.listFor(B), reads = b1.seen.sync;
  b1.spyOff();
  const bad = [];
  for (const g of lst) { const want = truth(b1.st, g.id, G.OWNER, 0); if (g.unread !== want) bad.push(`owner ${g.id}:${g.unread}≠${want}`); }
  for (const g of lfB) { const want = truth(b1.st, g.id, B, sinceOf(b1.st, g.id, B)); if (g.unread !== want) bad.push(`B ${g.id}:${g.unread}≠${want}`); }
  ok(reads === 0 && bad.length === 0 && lst.length === NG && lst.every((g) => g.unread > 0),
    `§3g2 then list() + listFor() read ${reads} log(s); every count (the owner's and a member's) = the from-scratch count`, bad.slice(0, 4).join(' '));
  b1.st.close();
  // (e) B-b17f's remainder (2.369.412): A READER DURING THE WARM-UP — a page asking in the start's own turn, before the
  // warm-up's first — reads NO log on the loop: every owed count the warm-up has not passed is null («not counted yet»),
  // never a synchronous read of every cold group in that turn; the warm-up's end says the list ONCE, every count in it
  const MUTWU = mutantCopies('chan-groups-warm', REPO);
  const geSrc = fs.readFileSync(path.join(REPO, 'src/server/groups-engine.js'), 'utf8');
  const COLD = "    if (!log && ((coldIds && coldIds.has(g.id)) || stuckIds.has(g.id))) { if (!(lastAt > since)) return 0; coldAsked.add(g.id); return null; }\n";
  // the release's reader: whatever memory does not hold is read on the loop, by whoever asks for a count (row B-574d keeps the newest records of each group since)
  const HERE = 'try { log = shownLog(g); }', onLoop = (src) => anchored(src, HERE, 'try { log = readLog(g.id); }', 'a count that reads on the loop');
  const early = async (ge) => {
    const said = [], we = warmedOf();
    const b = boot(ge, null, (m) => { if (m && m.type === 'channel-groups-updated') said.push(m); }, { onWarmed: we.onWarmed });
    const l0 = b.eng.list(), f0 = b.eng.listFor(B), sync0 = b.seen.sync;   // the start's own turn
    await settle(b, NG);
    await we.wait('§3g2 (e) the warm-up\'s end');   // the warm-up's END (its said list comes in the same turn), never a count of turns
    const last = said[said.length - 1], bad = [];
    for (const g of (last ? last.groups : [])) { const want = truth(b.st, g.id, G.OWNER, 0); if (g.unread !== want) bad.push(`${g.id}:${g.unread}≠${want}`); }
    const s1 = b.seen.sync, l1 = b.eng.list(), syncAfter = b.seen.sync - s1;
    b.st.close();
    const nulls = [...l0, ...f0].filter((g) => g.unread === null).length;
    return { sync0, nulls, n: l0.length + f0.length, said: said.length, changed: last && Array.isArray(last.changed) ? last.changed.length : 0, groups: last ? last.groups.length : 0, bad, syncAfter, numbers: l1.every((g) => Number.isInteger(g.unread)) };
  };
  const e1 = await early(GE);
  ok(e1.sync0 === 0 && e1.n === NG * 2 && e1.nulls === e1.n && e1.said === 1 && e1.changed === NG && e1.groups === NG && e1.bad.length === 0 && e1.syncAfter === 0 && e1.numbers,
    `§3g2 a reader in the start's own turn (list() + listFor()): ${e1.sync0} log(s) read on the loop, ${e1.nulls} of ${e1.n} counts «not counted yet» (null); the warm-up's end said the list ${e1.said}× (${e1.changed} groups named), every count = the from-scratch count; then list() reads ${e1.syncAfter} log(s)`, e1.bad.slice(0, 4).join(' '));
  const relReader = editAnchor(onLoop(geSrc), COLD, '', "src/server/groups-engine.js");
  ok(geSrc.split(COLD).length === 2 && relReader !== geSrc, 'CONTROL (the release\'s reader): its plant — the cold-group line — is spelled exactly once');
  const e2 = await early(MUTWU.load('src/server/groups-engine.js', relReader, 'release-reader'));
  ok(e2.sync0 === NG && e2.nulls === 0, `CONTROL (the release's reader): ${e2.sync0} SYNC log reads in the start's own turn (every cold group) ⇒ RED`);
  const e3 = await early(MUTWU.load('src/server/groups-engine.js', editAnchor(geSrc, COLD, '', "src/server/groups-engine.js"), 'cold-asks-itself'));
  ok(e3.sync0 === 0 && e3.said > 1, `CONTROL (a reader in the start's own turn has each cold group read by itself, beside the warm-up): nothing on the loop, and the list is said ${e3.said}× instead of once ⇒ RED`);
  // B-b17f's remainder cure (主开发 21:43Z, shoulds 1–3). (f) should 1: ONE warm read that never settles holds neither the
  // warm-up nor the other counts — past its bound the group stays «not counted yet», said ONCE by name; it is counted (and the list
  // said) when its read lands at last
  {
    const stuckG = ids[2]; let landNow = null; const hang = new Promise((r) => { landNow = r; });
    const scene = async (ge) => {
      const said = [], warns = [];
      let ends = null; const end = new Promise((r) => { ends = r; });
      const b = boot(ge, async (bb, gid) => { if (gid === stuckG) await hang; }, (m) => { if (m && m.type === 'channel-groups-updated') { said.push(m); if (said.length === 1) ends(); } }, { warmReadBoundMs: 40, log: { info() {}, log() {}, warn: (l) => warns.push(String(l)) } });
      b.eng.list();   // a reader in the start's turn: every count «not counted yet»
      const endSaid = await Promise.race([end.then(() => true), new Promise((r) => setTimeout(() => r(false), 3000))]);   // the warm-up's said end (bounded)
      if (!endSaid) ok(false, 'HARNESS (§3g2 (f)): the warm-up\'s end was not said within 3 s — the leg after it is not judged on its end');
      const l1 = b.eng.list();
      return { b, said, warns, l1 };
    };
    const f1 = await scene(GE);
    const g1 = f1.l1.find((g) => g.id === stuckG), others = f1.l1.filter((g) => g.id !== stuckG);
    const named = f1.warns.filter((l) => l.includes(stuckG) && /could not read the log of group/.test(l));
    let landed = null; const landSaid = new Promise((r) => { landed = r; }); const watch = setInterval(() => { if (f1.said.length >= 2) landed(); }, 2);
    landNow();   // the read lands at last
    const landedSaid = await Promise.race([landSaid.then(() => true), new Promise((r) => setTimeout(() => r(false), 3000))]); clearInterval(watch);
    if (!landedSaid) ok(false, 'HARNESS (§3g2 (f)): the late read\'s landing was not said within 3 s — the leg after it is not judged on it');
    const g1b = f1.b.eng.list().find((g) => g.id === stuckG), want1 = truth(f1.b.st, stuckG, G.OWNER, 0), wantOthers = others.every((g) => g.unread === truth(f1.b.st, g.id, G.OWNER, 0));
    f1.b.st.close();
    ok(g1 && g1.unread === null && others.length === NG - 1 && wantOthers && named.length === 1 && f1.said[0] && !f1.said[0].changed.includes(stuckG) && g1b && g1b.unread === want1 && f1.said[1] && f1.said[1].changed.length === 1 && f1.said[1].changed[0] === stuckG,
      `§3g2 (f) one warm read that never settles: the other ${others.length} groups counted (= from scratch), the warm-up's end said; the stuck group «not counted yet» (${g1 && g1.unread}), said once by name (${named.length} line); its read landing at last: counted ${g1b && g1b.unread} = ${want1}, the list said again naming it alone`);
    const BND = '          const got = await bounded(rd);\n';
    const noBound = anchored(geSrc, BND, '          const got = await rd;\n', 'nobound');   // B-0d3e's one door: the bounded await spelled once, else a red by name
    ok(geSrc.split(BND).length === 2 && noBound !== geSrc, 'CONTROL (no bound on a warm read): its plant — the bounded await — is spelled exactly once');
    let landNow2 = null; const hang2 = new Promise((r) => { landNow2 = r; });
    const said2 = [];
    const w2c = warmedOf();
    const b2c = boot(MUTWU.load('src/server/groups-engine.js', noBound, 'nobound'), async (bb, gid) => { if (gid === stuckG) await hang2; }, (m) => { if (m && m.type === 'channel-groups-updated') said2.push(m); }, { warmReadBoundMs: 40, onWarmed: w2c.onWarmed });
    b2c.eng.list();
    await new Promise((r) => setTimeout(r, 400));   // ten times the bound
    const nulls2 = b2c.eng.list().filter((g) => g.unread === null).length, said2n = said2.length;   // read BEFORE the read lands
    landNow2(); await settle(b2c, NG); await w2c.wait('§3g2 (f) CONTROL (no bound): the warm-up after the read lands');
    b2c.st.close();
    ok(nulls2 >= NG - 2 && !said2n, `CONTROL (no bound): the warm-up waits on the one read — ${nulls2} of ${NG} counts still «not counted yet» after ten bounds, ${said2n} end said ⇒ RED`);
  }
  // (h) should 3: a warm read that FAILS (an unreadable log) leaves the group to the next reader, who has it read again off the loop; and when
  // NOBODY was answered null the warm-up's end says nothing
  {
    const bad8 = ids[4], said8 = [];
    let warmed8 = null, failed8 = 0; const end8 = new Promise((r) => { warmed8 = r; });
    const b8 = boot(GE, async (bb, gid) => { if (gid === bad8 && !failed8++) throw new Error('an unreadable log (a stand-in)'); }, (m) => { if (m && m.type === 'channel-groups-updated') said8.push(m); }, { onWarmed: () => warmed8() });
    const ended8 = await Promise.race([end8.then(() => true), new Promise((r) => { setTimeout(() => r(false), 5000);   /* holds the loop: the warm-up's own turns are unref'd */ })]);   // the warm-up's END, told (bounded: a regression fails here by name)
    const quiet8 = said8.length, s8 = b8.seen.sync, nulls8 = b8.eng.list().filter((g) => g.unread === null).map((g) => g.id);
    for (const end = Date.now() + 10000; Date.now() < end && !said8.length;) await new Promise((r) => setTimeout(r, 5));   // the next reader's own read has landed, and is told
    const l8 = b8.eng.list(), r8 = b8.seen.sync - s8, wrong = l8.filter((g) => g.unread !== truth(b8.st, g.id, G.OWNER, 0)).map((g) => g.id);
    b8.st.close();
    ok(ended8 && quiet8 === 0 && nulls8.join() === bad8 && said8.length === 1 && said8[0].changed.join() === bad8 && r8 === 0 && failed8 === 2 && wrong.length === 0 && l8.every((g) => Number.isInteger(g.unread)),
      `§3g2 (h) a warm read that fails: nobody was answered null ⇒ the warm-up's end said nothing (${quiet8} broadcast); the next reader is told «not counted yet» for that group alone and has it read off the loop (${r8} sync read), its landing is said ${said8.length}×, every count = from scratch`, JSON.stringify({ nulls8, failed8, wrong }));
  }
  // should 2: the panel reads a count not made yet (null) as 0 until the warm-up's end says it — no badge, never «null»
  {
    const { groupListRows } = await import(path.join(REPO, 'src/lib/channel-groups-view.js'));
    const rows = groupListRows({ groups: [{ id: 'g-null', name: 'cold', unread: null }, { id: 'g-3', name: 'warm', unread: 3 }] }).rows || groupListRows({ groups: [{ id: 'g-null', name: 'cold', unread: null }, { id: 'g-3', name: 'warm', unread: 3 }] });
    const list = Array.isArray(rows) ? rows : [];
    const rn = list.find((r) => r.id === 'g-null'), r3 = list.find((r) => r.id === 'g-3');
    ok(rn && rn.unread === 0 && r3 && r3.unread === 3, `§3g2 the panel's row for a count not made yet: unread ${rn && rn.unread} (no badge until the warm-up's end says it), a counted one ${r3 && r3.unread}`);
  }
  // (c) A RECORD LANDS WHILE A GROUP'S LOG IS READ (after its bytes were read): that group is not counted from the read. The
  // post's own broadcast recounts the OWNER's count; a MEMBER's is recounted by nobody — the warm-up would keep it stale
  const late = ids[3];
  const posted = [];
  // (the post is answered once its group's log is in memory, which is this very read: what is waited for here is its LINE)
  const landed = async (b, gid) => { if (gid !== late || b.posted) return; const lastAt = () => b.st.groups.live().groups[late].lastAt, was = lastAt(); posted.push(b.posted = b.eng.post({ group: late, from: A, text: 'landed during the warm-up read' })); for (let i = 0; i < 20000 && lastAt() === was; i++) await new Promise((r) => setImmediate(r)); };
  const memberCount = (b, who = B) => { const g = b.eng.listFor(who).find((x) => x.id === late); return { got: g && g.unread, want: truth(b.st, late, who, sinceOf(b.st, late, who)) }; };
  const b2 = boot(GE, landed);
  await settle(b2, NG); posted[0] = await posted[0];
  const c2 = memberCount(b2), c2c = memberCount(b2, C);
  ok(posted.length === 1 && posted[0] && posted[0].ok && c2.got === c2.want && c2c.got === c2c.want && c2.want > 0,
    `§3g2 a post that lands during the group's read (posted: ${posted[0] && posted[0].ok}): the members' counts ${c2.got} / ${c2c.got} = the from-scratch ${c2.want} / ${c2c.want}`);
  b2.st.close();
  // CONTROLS (patched copies): the old warm-up; the new one without the «nothing landed» check
  const start = geSrc.indexOf('  // warm the unread memo off the boot path'), end = geSrc.indexOf('  })();\n', start) + '  })();\n'.length;
  const b3 = boot(MUTWU.load('src/server/groups-engine.js', onLoop(geSrc.slice(0, start) + OLD_WARM_B17F + geSrc.slice(end)), 'oldwarm'));
  await settle(b3, NG);
  ok(start > 0 && b3.seen.sync >= NG && b3.seen.async.length === 0, `CONTROL (the old warm-up over the release's reader): ${b3.seen.sync} SYNC reads of whole logs on the loop for ${NG} groups, four a turn ⇒ RED`);
  b3.st.close();
  const noCheck = editAnchor(geSrc, "if (!now2 || (Number(now2.lastAt) || 0) !== lastAt || clearedN(now2) !== cl) return false;", "if (!now2) return false;", "src/server/groups-engine.js");   // the check lives in countFrom (the cure: one helper for the warm read and a late one)
  // (what memory answers holds a line that landed during its read; the check stands for a look that memory did not serve: both copies read past it)
  const past = (src) => anchored(src, '    if (Number(opts.limit) === LOG_READ && opts.before == null) {\n', '    if (false) {\n', 'a whole look that goes past memory');
  const b4a = boot(MUTWU.load('src/server/groups-engine.js', past(geSrc), 'pastmemory'), landed);
  await settle(b4a, NG); await posted[1]; const c4a = memberCount(b4a), c4b = memberCount(b4a, C); b4a.st.close();
  ok(c4a.got === c4a.want && c4b.got === c4b.want, `§3g2 …and so for a look that memory did not serve: ${c4a.got} / ${c4b.got} = the from-scratch ${c4a.want} / ${c4b.want}`);
  const b4 = boot(MUTWU.load('src/server/groups-engine.js', past(noCheck), 'nolanded'), landed);
  await settle(b4, NG); posted[2] = await posted[2];
  const c4 = memberCount(b4), c4c = memberCount(b4, C);
  ok(noCheck !== geSrc && posted.length === 3 && posted[2] && posted[2].ok && (c4.got === c4.want - 1 || c4c.got === c4c.want - 1),
    `CONTROL (no «nothing landed» check): a member's count ${c4.got} / ${c4c.got} ≠ the from-scratch ${c4.want} / ${c4c.want} — the landed post missing from a kept count ⇒ RED`);
  // (d) A MODE CHANGE WITH NO RECORD (setNotify, before the warm-up reaches the group): every count of the group memoised
  // first, then a member's mode moves mention → next-turn. Its count is read from the log, never memoised 0 over an empty one
  // (the first cure's freshness test read since + lastAt only). The group is the warm-up's LAST: it meets the change
  const g5 = ids[NG - 1];
  const modeTo = async (mode) => { const st = createChannelStore({ dir: path.join(dataDir, 'channels') }); await st.groups.update((gr) => { gr.groups[g5].members.find((x) => x.member === B).notify = mode; }); st.close(); };
  const modeScene = async (ge) => {
    await modeTo('mention');
    let saidEnd = null; const end5 = new Promise((r) => { saidEnd = r; });
    const w5 = warmedOf();
    const b5 = boot(ge, null, (m) => { if (m && m.type === 'channel-groups-updated') saidEnd(m); }, { onWarmed: w5.onWarmed });
    b5.eng.list(); for (const who of [A, B, C]) b5.eng.listFor(who);   // the readers before the warm-up's first turn (the release's memoised every count)
    const pre = (b5.eng.listFor(B).find((x) => x.id === g5) || {}).unread;   // B-b17f's remainder: null — a cold count is never memoised by a reader
    // the state setNotify leaves (a mode moved, no record), set in the same turn — before the warm-up's first turn, so it
    // meets every group with the change in place (an awaited setNotify would race the warm-up's turns)
    const mB = b5.st.groups.live().groups[g5].members.find((x) => x.member === B);
    const was = mB.notify; mB.notify = 'next-turn';
    // r4363: the warm-up's END (onWarmed) is the fact — the said end comes in that same turn; never NG × 3 counted turns nor a 5 s race
    await w5.wait('§3g2 (d) the mode scene\'s warm-up');
    const got = (b5.eng.listFor(B).find((x) => x.id === g5) || {}).unread, want = truth(b5.st, g5, B, sinceOf(b5.st, g5, B));
    b5.st.close();
    return { ok: was === 'mention', got, want, pre };
  };
  const d1 = await modeScene(GE);
  ok(d1.ok && d1.pre === null && d1.want > 0 && d1.got === d1.want, `§3g2 a member's mode moved (mention → next-turn, no record) before the warm-up reached the group (its reader was answered ${d1.pre}: nothing memoised): its count ${d1.got} = the from-scratch ${d1.want}`);
  const firstCure = geSrc.replace("          if (!whos(g).some(([who, since]) => unreadOwed(g, who, since))) continue;   // every count known: nothing to read\n",
    "          if (!whos(g).some(([who, since]) => { const m = unreadMemo.get(g.id + '|' + who); return lastAt > since && !(m && m.since === since && m.lastAt === lastAt); })) { for (const [who, since] of whos(g)) unreadFor(g, who, since, []); continue; }\n");
  // the first cure's hazard needs a count memoised before the warm-up — the release's reader made one (the cure's makes none)
  const firstCureRel = editAnchor(onLoop(firstCure), COLD, '', "src/server/groups-engine.js");
  const d2 = await modeScene(MUTWU.load('src/server/groups-engine.js', firstCureRel, 'firstcure'));
  ok(firstCure !== geSrc && firstCureRel !== onLoop(firstCure) && d2.ok && Number.isInteger(d2.pre) && d2.got === 0 && d2.want > 0, `CONTROL (the first cure: fresh by since + lastAt, an empty log handed in — over the release's reader, which memoised ${d2.pre} first): the count ${d2.got} ≠ the from-scratch ${d2.want} — a zero memoised ⇒ RED`);
  // (g) should 3 (its read's S2): a group MADE AFTER THE START is never cold — its count is a number at once, while the warm-up is
  // HELD OPEN (one group's read hangs, so groups of the start are still cold — asserted); CONTROL: every group cold while warming
  {
    const holdG = ids[0]; let let7 = null; const hold7 = new Promise((r) => { let7 = r; });
    const made = async (ge) => {
      const w7 = warmedOf();
      const b7 = boot(ge, async (bb, gid) => { if (gid === holdG) await hold7; }, null, { warmReadBoundMs: 60000, onWarmed: w7.onWarmed });
      const g7 = await b7.eng.create({ by: A, name: 'made after the start', members: [B], quiet: true });
      await b7.eng.post({ group: g7.group.id, from: A, text: 'a post in a group made after the start' });
      const c7 = (b7.eng.listFor(B).find((x) => x.id === g7.group.id) || {}).unread, cold7 = b7.eng.listFor(B).filter((x) => x.unread === null).length;
      return { b7, c7, cold7, w7 };
    };
    const m1 = await made(GE);
    const ALLCOLD = '(coldIds && coldIds.has(g.id))';
    const allCold = anchored(geSrc, ALLCOLD, '(coldIds && coldIds.size > 0)', 'all-cold');   // B-0d3e's one door
    ok(geSrc.split(ALLCOLD).length === 2 && allCold !== geSrc, 'CONTROL (every group cold while the warm-up runs): its plant — the start set\'s own test — is spelled exactly once');
    const m2 = await made(MUTWU.load('src/server/groups-engine.js', allCold, 'all-cold'));
    let7();
    for (const m of [m1, m2]) { await settle(m.b7, NG); await m.w7.wait('§3g2 (g) the warm-up after its held read lands'); m.b7.st.close(); }
    ok(m1.c7 === 1 && m1.cold7 >= 1, `§3g2 (g) a group made after the start (a post by another member in it): its count ${m1.c7} at once — never «not counted yet» — while ${m1.cold7} group(s) of the start still are (the warm-up held open)`);
    ok(m2.c7 === null, `CONTROL (every group cold while warming): the group made after the start says «not counted yet» (${m2.c7}) ⇒ RED`);
  }
}

console.log('§4d2 three groups\' reports fill the held room beside a 6 KB preamble — the cut keeps its pointer, the report rides (B-c198 verify r1)');
{
  // verify r1: three groups with news beside a 2 000-char CJK preamble (agents.injectPreamble keeps 4 000 chars) filled
  // the held room to within 90 B; the full re-delivery's cut then got a cap under its OWN pointer, capInline's
  // subarray(0, -n) kept the whole text, and the report waited through the restart's first USER turn — B-c198 again
  const AR = require(path.join(REPO, 'src/agent-routes.js'));
  let rows = 0, reached = 0, rode = 0, over = 0;
  const seen = [];
  for (const full of [3000, 11000]) for (const msz of [3, 5]) {
    const f = fixture(`e4d2-${full}-${msz}`);
    for (let gi = 0; gi < 3; gi++) {
      const made = await f.eng.create({ by: A, name: 'g' + gi, members: [B], quiet: true });
      for (let i = 0; i < 40; i++) await f.eng.post({ group: made.group.id, from: A, text: `news ${gi}.${i} ` + '群消息内容'.repeat(msz) });
    }
    const routes = {};
    const app = { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; }, put() {}, delete() {}, use() {} };
    const wB = [...f.sessions.keys()].find((k) => f.sessions.get(k).claudeSessionId === B);
    const tok = `vsst_e4d2_${full}_${msz}`;
    const sB = Object.assign(f.sessions.get(wB), { agentToken: tok, cwd: '/tmp', _toolsIntroSeen: true, _mgrIntroSeen: true });
    const FULL = () => { const head = '# Task Group "3D house" (T-house)\nObjective: the house model\n'; const lines = []; for (let i = 0; Buffer.byteLength(head + lines.join('\n'), 'utf-8') < full; i++) lines.push(`- activity line ${i} ` + 'x'.repeat(40)); return head + lines.join('\n'); };
    AR.setupAgentRoutes({
      app, activeSessions: f.sessions,
      tasks: { groupsForSession: () => [{ id: 'T-house', title: '3D house', updatedAt: 1, contentUpdatedAt: 1 }], renderContext: () => FULL(), snapshotForDiff: () => ({}), contextDirSignature: () => '', contextSignature: () => '', contentAtOf: (g) => g.contentUpdatedAt || g.updatedAt, _persistRescueLine: () => 'If a block is cut, read it with vibespace-task show --full (persisted-output).', backlogNudgeFor: () => '' },
      sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() {} }, SessionStatusManager: { renderNotices: () => '' },
      userTodos: {}, sessionStatusKey: (s) => 'claude:' + s.claudeSessionId,
      serverSetting: (k) => (k === 'agents.perTurnToolReminder' ? false : k === 'agents.injectPreamble' ? '请'.repeat(2000) : undefined),
      integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: null,
      getGroups: () => f.eng,
    });
    const ask = () => new Promise((resolve) => { routes['GET /api/agent/prompt-context']({ headers: { authorization: 'Bearer ' + tok }, query: {} }, { json: (o) => resolve(o), status() { return this; } }); });
    sB._userInputAt = Date.now();
    const first = String((await ask()).context || '');
    rows++;
    if (/context trimmed to stay inline — run `vibespace-task show --full`/.test(first)) reached++;
    if (first.includes('### Group messages since your last turn') && first.includes('news 2.39')) rode++;
    if (Buffer.byteLength(first, 'utf-8') > 9600) over++;
    seen.push(`${full}/${msz}: ${Buffer.byteLength(first, 'utf-8')} B`);
    f.close();
  }
  ok(rows === 4 && reached === rows, `the walk REACHES the rule: every row's re-delivered full context is cut beside the held report (${reached}/${rows})`, seen.join(' · '));
  ok(rode === rows && over === 0, `three groups' reports beside a 6 KB preamble ride on the restart's first USER turn in every row (${rode}/${rows}; was 0/4: the cut's cap fell under its own pointer), each delivery ≤ 9600 B (${over} over)`, seen.join(' · '));
}

console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
