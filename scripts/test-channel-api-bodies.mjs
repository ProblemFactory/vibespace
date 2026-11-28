#!/usr/bin/env node
// test-channel-api-bodies — r5729 (lane hub-loop-stalls, 主开发 r5729 / r5741 — the owner's incident: a dozen pending upload cards of the
// channels' API road, every «Approve» lagging, the whole hub stuttering; measured by the coordinator on real data). A RAW-API PROPOSAL's
// BODY IS ITS OWN FILE (data/channels/api-bodies/<id>.body, mode 0600): written once, off the loop, before the record names it; re-read at
// the send and checked against the approved digest byte for byte; removed with its proposal; an older record with a body inside still
// reads, and its body moves to its file once — a person's press writes a record whose size does not grow with the bodies waiting.
//   ⑧ the record small, the files byte for byte, the exact bytes sent, a changed or missing file refused, an older record moved, a press on
//     storage placed slow (the stand-in writer's own thread) under a 4th of the release's record measured in the same run, removed with
//     its proposal
//   ⑨ the reader round wdfd8f27c's legs: a body the storage cannot keep (the call, a resubmit), a shorter file, a passing read error (the
//     card stays pending), the daily budget asked again after the write, THE ROAD BACK (the release's own thaw refuses the tip's record)
// Split from test-channel-api-cards (its ⑦ — the views — stays there): the two together read past the fast tier's 10 s.
import { landingWriter, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
// law 1 of the release laws: a control whose PLANT was not witnessed is a named, counted skip — never a red, never a green
let skipped = 0;
const site8 = (witnessed, name, why, judge) => { if (witnessed) return judge(); skipped++; console.log(`  ⊘ SKIP ${name} — ${why}`); };
const SLACK = 4;   // a hold judged against the release's own code measured in the same run: the cure under a 4th of it
const nullW = () => ({ dirty() { }, flushSync: () => ({ written: [], left: [] }), durable: () => Promise.resolve(true), pending: () => false, forget() { }, whyNotDurable: () => null });

// ── ⑧ r5729 (2 of 2) ── A PERSON's PRESS WRITES A RECORD WHOSE SIZE DOES NOT GROW WITH THE BODIES WAITING: a body is its proposal's OWN
//     FILE (channels/api-bodies/<id>.body, mode 0600) — written once, off the loop, before the record names it; re-read at the send and
//     checked against the approved digest byte for byte; removed with its proposal; an older record with a body inside still reads, and its
//     body moves to its file once (the digest unchanged). The storage is placed SLOW by the stand-in writer's own thread (its `rate`: 40 ms
//     per MiB written — the release's 16.8 MB record took 640 ms a write there), never load: a press (the route's look-up, Approve, the
//     sync its broadcast runs) holds the loop under a 4th of the release's record measured in the same run — the probe read 1946–2018 ms there (zz-probe-capi-hold, machine 2) — and
//     stays durable before it answers (r5041). RED (in a copy): the release's record, the bodies inside it
console.log('⑧ r5729 a body is its proposal\'s own file: the record stays small, a press on slow storage holds the loop under a 4th of the release\'s, the send re-reads the bytes and checks them');
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored, scratchDir } = await import('./scratch.mjs');
  const MUT8 = mutantCopies('apicards-r5729b', ROOT);
  const root8 = scratchDir('apicards-r5729b'); let n8 = 0;   // ONE scratch root (removed at the exit), a subfolder a world
  const sub8 = (tag) => { const d = path.join(root8, `${tag}-${++n8}`); fs.mkdirSync(d, { recursive: true }); return d; };
  const ORCHP = path.join(ROOT, 'src/server/channel-api.js');
  const ORCH = require(ORCHP), CARDS8 = require(path.join(ROOT, 'src/server/channel-api-cards.js')), ACL = require(path.join(ROOT, 'src/channel-acl.js')), LARK = require(path.join(ROOT, 'src/channels/lark.js'));
  const SW = require(path.join(ROOT, 'src/store-writer.js')), STAND = require(path.join(ROOT, 'scripts/fixtures/store-stand-writer.cjs'));
  const quiet = { log() {}, info() {}, warn() {}, error() {} };
  const MB = 1024 * 1024;
  const bodyOf = (i, text = false) => { if (text) return Buffer.from('{"title":"' + 'x'.repeat(MB - 32) + '"}'); const b = Buffer.alloc(MB); for (let j = 0; j < MB; j++) b[j] = (j * 131 + i * 7) & 0xff; return b; };
  const RelOrch = MUT8.load('src/server/channel-api.js', anchored(anchored(fs.readFileSync(ORCHP, 'utf8'), "    const frozen = bodyFile && req.body ? { ...fz, body: null, bodyFile, bodyFacts: rawFacts(req.headers, req.body) } : fz;   // r5729: the body is its own file\n",
    "    const frozen = fz;   /* MUTANT: the release's record — the body inside it */\n", 'r5729 the release\'s record'), "      if (req.body && req.body.length) {\n        filing.add(nid);", "      if (false) {   /* the release wrote no body file */\n        filing.add(nid);", 'r5729 no body file (the release)'), 'orch-release-record');
  const world8 = async (Orch, { writer = null, dataDir = null, n = 12, file = true, fetch = null, perDay = null, clock = null } = {}) => {
    dataDir = dataDir || sub8('d');
    const e = { rows: [] }, sent = [];
    e.apiAccounts = () => [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops' }];
    e.apiGrants = () => e.rows;
    e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
    e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
    e.apiCredential = (id) => (id === 'lark-1' ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark · ops', source: 'channels', bearer: async () => 'u-TOKEN-8', gate: () => null, charge: () => {}, rateLimited: () => {} } : null);
    let cards = null;
    const W = writer || landingWriter();
    const api = Orch.create({ dataDir, engine: e, fetchFn: async (url, init) => { sent.push(init.body ? Buffer.from(init.body) : null); const f0 = fetch ? fetch(url, init) : null; return f0 || new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }); }, broadcast: (m) => { if (cards) cards.onUpdate(m); }, writer: W, log: quiet, ...(clock ? { now: () => clock.t } : {}) });
    cards = CARDS8.create({ dataDir, api, userTodos: { add: (k, it) => ({ id: 't-' + it.title, ...it }), resolveAnswered() {} }, deliver: null, writer: W, timer: false, log: quiet });
    const A = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: [] }, B = { kind: 'agent', id: 'conv-B', name: 'Agent B', groups: [] };
    await api.setTiers('lark-1', [{ principal: A, tier: 'write-ask', ...(perDay ? { perDay } : {}) }, { principal: B, tier: 'write-ask', ...(perDay ? { perDay } : {}) }], { by: 'user' });
    const ids = [], bodies = {};
    for (let i = 0; i < n && file; i++) {
      const isText = i === 0, body = bodyOf(i, isText);
      const r = await api.call(i % 2 ? B : A, { cred: 'lark-1', method: 'POST', path: isText ? '/open-apis/docx/v1/documents/dox8/blocks' : '/open-apis/drive/v1/files/upload_all', headers: { 'content-type': isText ? 'application/json' : 'multipart/form-data; boundary=zz8' }, body });
      if (r.proposal) { ids.push(r.proposal.id); bodies[r.proposal.id] = body; }
    }
    await cards.sync();
    return { dataDir, api, cards, ids, bodies, sent, A, B };
  };
  const monitor = () => { let last = performance.now(), max = 0, on = true; const tick = () => { const t = performance.now(); if (t - last > max) max = t - last; last = t; if (on) setImmediate(tick); }; setImmediate(tick); return () => { on = false; const t = performance.now(); if (t - last > max) max = t - last; return max; }; };
  const press = async (Wd, id) => { const stop = monitor(); const cur = (Wd.api.ownerView().proposals || []).find((p) => p.id === id); const r = await Wd.api.approve(id, { by: 'user', digest: cur.digest }); await Wd.cards.sync(); return { hold: stop(), ok: r.ok, notOnDisk: !!r.notOnDisk, code: r.code || null }; };
  const recFile = (d) => path.join(d, 'channels', 'api-proposals.json');
  // (a) the record and the files
  const ctl1 = sub8('ctl'), S1 = STAND.make(ctl1), SW1 = SW.create({ log: quiet, workerPath: S1.path });
  const W1 = await world8(ORCH, { writer: SW1 });
  await SW1.durable(recFile(W1.dataDir));   // its filings' handed writes have LANDED (the writer's own word)
  const rec1 = JSON.parse(fs.readFileSync(recFile(W1.dataDir), 'utf8'));
  const files = W1.ids.map((id) => ({ id, f: W1.api.bodyFileOf(id) })).map((x) => ({ ...x, st: x.f && fs.existsSync(x.f) ? fs.statSync(x.f) : null }));
  ok(!!(W1.ids.length === 12 && fs.statSync(recFile(W1.dataDir)).size < 256 * 1024 && Object.values(rec1.proposals).every((p) => p.frozen.body === null && /\.body$/.test(p.frozen.bodyFile))
    && files.every((x) => x.st && (x.st.mode & 0o777) === 0o600 && fs.readFileSync(x.f).equals(W1.bodies[x.id]))),
    `⑧ a dozen 1 MiB bodies: the record holds none of them (${fs.statSync(recFile(W1.dataDir)).size} bytes — the release's was 16.8 MB), each is its proposal's OWN FILE, mode 0600, byte for byte what will be sent, found by its proposal (bodyFileOf)`, { size: fs.statSync(recFile(W1.dataDir)).size, files: files.map((x) => ({ f: x.f && path.basename(x.f), mode: x.st ? (x.st.mode & 0o777).toString(8) : null })) });
  // (c) the send: exactly the bytes; a byte changed on disk, or the file gone, runs nothing
  const s1 = await W1.api.approve(W1.ids[1], { by: 'user', digest: W1.api.ownerView().proposals.find((p) => p.id === W1.ids[1]).digest });
  const exact = s1.ok && W1.sent.length === 1 && W1.sent[0].equals(W1.bodies[W1.ids[1]]);
  const f3 = W1.api.bodyFileOf(W1.ids[3]); { const b = fs.readFileSync(f3); b[100] ^= 1; fs.writeFileSync(f3, b); }
  const s3 = await W1.api.approve(W1.ids[3], { by: 'user', digest: W1.api.ownerView().proposals.find((p) => p.id === W1.ids[3]).digest });
  fs.rmSync(W1.api.bodyFileOf(W1.ids[5]));
  const s5 = await W1.api.approve(W1.ids[5], { by: 'user', digest: W1.api.ownerView().proposals.find((p) => p.id === W1.ids[5]).digest });
  const v5 = W1.api.ownerView().proposals.find((p) => p.id === W1.ids[5]);
  ok(!!(exact && s3.code === 'api_frozen_mismatch' && s5.code === 'api_frozen_mismatch' && /not on disk any more/.test(v5.reason || '') && W1.sent.length === 1),
    '⑧ Approve sends EXACTLY the body\'s bytes (re-read from its file); a body changed by one byte on disk after the card was drawn runs nothing (the digest, byte for byte), and one whose file is gone runs nothing and says so («not on disk any more»)', { exact, s3: s3.code, s5: s5.code, r5: v5.reason, sent: W1.sent.length });
  // (b) THE PRESS on slow storage (placed), and its red
  const pressWorld = async (Orch, given = null) => {
    let S, W, Wd, ids;
    if (given) ({ S, W, Wd, ids } = given);
    else { const ctl = sub8('ctl'); S = STAND.make(ctl); W = SW.create({ log: quiet, workerPath: S.path }); Wd = await world8(Orch, { writer: W }); await W.durable(recFile(Wd.dataDir)); ids = Wd.ids.slice(2, 3); }
    S.rate('api-proposals.json', 40);
    const runs = [];
    for (const id of ids) runs.push(await press(Wd, id));
    const applied = S.applied('api-proposals.json').filter((x) => x.startsWith('rate:'));
    try { W.stop(); } catch { }
    return { Wd, runs, hold: Math.max(...runs.map((x) => x.hold)), landed: runs.every((x) => x.ok && !x.notOnDisk), applied, size: fs.statSync(recFile(Wd.dataDir)).size };
  };
  const pc = await pressWorld(ORCH, { S: S1, W: SW1, Wd: W1, ids: W1.ids.slice(6, 9) });   // the first world, 3 presses
  ok(!!(pc.landed && pc.applied.length >= 1),
    `⑧ a person's press on storage placed slow (40 ms per MiB written, witnessed: ${pc.applied.slice(-3).join(' ')}): 3 presses, the record ${pc.size} bytes, each durable before its answer (r5041)`, { runs: pc.runs, applied: pc.applied, size: pc.size });
  const pr = await pressWorld(RelOrch);
  const wit = pr.applied.some((x) => Number(x.split(':')[1]) >= 300);
  site8(wit, 'CONTROL ⑧ (the release\'s record — the bodies inside it — in a copy)', `the storage's rate was not applied to a release-sized record (${pr.applied.join(' ')})`, () => ok(!!(pc.hold * SLACK < pr.hold),
    `⑧ a press holds the loop ${pc.hold.toFixed(1)} ms at most — under a ${SLACK}th of the release's record (the bodies inside it, in a copy) on the same slow storage in this run: ${(pr.size / MB).toFixed(1)} MB, a press ${pr.hold.toFixed(1)} ms (witnessed: ${pr.applied.slice(-2).join(' ')}; the probe read the release 1946–2018 ms there) — the release red`, { cure: pc.hold, release: pr.hold, size: pr.size }));
  // (d) an older record (filed by the release's own road: the body inside) still reads, and its body MOVES to its file — the digest unchanged
  const old = await world8(RelOrch, { n: 2 });
  const oldRec = JSON.parse(fs.readFileSync(recFile(old.dataDir), 'utf8')), oid = old.ids[1], odig = oldRec.proposals[oid].frozen.digest;
  try { old.api.close(); old.cards.stop(); } catch { }
  const now8 = await world8(ORCH, { dataDir: old.dataDir, file: false });
  await now8.api.moveBodies();
  const movedRec = JSON.parse(fs.readFileSync(recFile(old.dataDir), 'utf8')), mp = movedRec.proposals[oid];
  const mf = now8.api.bodyFileOf(oid);
  const sm = await now8.api.approve(oid, { by: 'user', digest: odig });
  ok(!!(typeof oldRec.proposals[oid].frozen.body === 'string' && mp.frozen.body === null && mp.frozen.digest === odig && !!mf && (fs.statSync(mf).mode & 0o777) === 0o600 && fs.readFileSync(mf).equals(old.bodies[oid]) && sm.ok && now8.sent.length === 1 && now8.sent[0].equals(old.bodies[oid])),
    '⑧ an OLDER record (the release\'s road: the body inside it) still reads: its body moves to its own file once (0600, byte for byte), the record keeps the same digest — the card drawn before is the card — and Approve sends exactly those bytes', { was: typeof oldRec.proposals[oid].frozen.body, now: mp.frozen.body, same: mp.frozen.digest === odig, ok: sm.ok, sent: now8.sent.length });
  // (e) REMOVED WITH ITS PROPOSAL: the record keeps the 200 newest; an older decided one leaves with its file
  const clock8 = { t: Date.now() };   // the per-minute budget (30 calls a conversation): a minute on, each round
  const many = await world8(ORCH, { n: 0, clock: clock8, writer: nullW() });   // the record is not what is judged here: nothing written
  for (let round = 0; round < 21; round++) {
    clock8.t += 61000;
    for (let i = 0; i < 10; i++) { const r = await many.api.call(many.A, { cred: 'lark-1', method: 'POST', path: '/open-apis/drive/v1/files/upload_all', headers: { 'content-type': 'multipart/form-data; boundary=zz8' }, body: Buffer.from([round, i]) }); if (r.proposal) many.ids.push(r.proposal.id); }
    for (const id of many.ids.slice(-10)) many.api.reject(id, { by: 'user' });
  }
  let left = -1; for (let k = 0; k < 100; k++) { left = fs.readdirSync(path.join(many.dataDir, 'channels', 'api-bodies')).filter((x) => /\.body$/.test(x)).length; if (left <= 200) break; await new Promise((r) => setTimeout(r, 10)); }
  const kept = many.ids.filter((id) => many.api.bodyFileOf(id) !== null).length;   // the proposals the record keeps that name a body
  ok(!!(many.ids.length === 210 && kept === 200 && left === 200 && many.api.bodyFileOf(many.ids[0]) === null),
    `⑧ a body is removed with its proposal: 210 filed and decided, the record keeps the 200 newest (${kept}) and ${left} body files remain — the 10 oldest left with their files`, { filed: many.ids.length, kept, left });
  // ── ⑨ r5729's CURE (the reader round wdfd8f27c, 主开发 r5741) — the legs the round asked for ──
  console.log('⑨ r5729 a body that cannot be kept, a shorter file, a passing read error, the budget after the wait, the road back to the release');
  const SENS = '/open-apis/drive/v1/permissions/doc_1/members';
  const tapP = async (name, pred, fn) => { const FP = fs.promises, o = FP[name]; let hit = 0; FP[name] = async function (p0, ...a) { if (pred(String(p0))) { hit++; throw Object.assign(new Error(`EIO: a ${name} PLACED to fail (⑨)`), { code: 'EIO' }); } return o.call(this, p0, ...a); }; try { return { r: await fn(), hit }; } finally { FP[name] = o; } };
  const inBodies = (p0) => p0.includes(path.join('channels', 'api-bodies') + path.sep);
  const up9 = (b) => ({ cred: 'lark-1', method: 'POST', path: '/open-apis/drive/v1/files/upload_all', headers: { 'content-type': 'multipart/form-data; boundary=zz9' }, body: b });
  const bodiesIn = (d) => { try { return fs.readdirSync(path.join(d, 'channels', 'api-bodies')); } catch { return []; } };
  // (c) a body the storage cannot keep: the CALL refuses by name and files nothing — and so does a RESUBMIT of a redirected card
  const K = await world8(ORCH, { n: 0, fetch: (url) => (new URL(url).pathname === '/r/307-sensitive' ? new Response(null, { status: 307, headers: { location: SENS } }) : null) });
  const kc = await tapP('open', inBodies, () => K.api.call(K.A, up9(Buffer.alloc(64, 7))));
  const kcLeft = bodiesIn(K.dataDir).length, kcProps = K.api.ownerView().proposals.length;
  const rr = await K.api.call(K.A, { cred: 'lark-1', method: 'POST', path: '/r/307-sensitive', headers: { 'content-type': 'application/json' }, body: '{"x":1}' });
  await K.api.approve(rr.proposal.id, { by: 'user', digest: rr.proposal.digest });
  const red9 = K.api.ownerView().proposals.find((x) => x.id === rr.proposal.id), nK = K.api.ownerView().proposals.length;
  const ks = await tapP('open', inBodies, () => K.api.resubmit(rr.proposal.id, { by: 'user', digest: rr.proposal.digest }));
  const red9b = K.api.ownerView().proposals.find((x) => x.id === rr.proposal.id);
  ok(!!(kc.hit >= 1 && kc.r.code === 'api_body_not_kept' && kcProps === 0 && kcLeft === 0 && red9 && red9.status === 'failed' && ks.hit >= 1 && ks.r.code === 'api_body_not_kept' && K.api.ownerView().proposals.length === nK && red9b && !red9b.resubmittedAs),
    '⑨ a body the storage cannot keep (its file\'s open PLACED to fail, EIO): the CALL is refused by name (api_body_not_kept), files nothing and leaves no file; a RESUBMIT of a redirected card is refused the same way, files nothing, the card not used up', { call: kc.r.code, left: kcLeft, resubmit: ks.r.code, was: red9 && red9.status });
  // (c) a body file SHORTER than the one approved; a PASSING read error (never «not on disk»: the card stays pending)
  const S9 = await world8(ORCH, { n: 0 });
  const sp = await S9.api.call(S9.A, up9(Buffer.alloc(4096, 9)));
  fs.truncateSync(S9.api.bodyFileOf(sp.proposal.id), 4000);
  const sa = await S9.api.approve(sp.proposal.id, { by: 'user', digest: sp.proposal.digest });
  const tp = await S9.api.call(S9.A, up9(Buffer.alloc(2048, 5)));
  const te = await tapP('readFile', inBodies, () => S9.api.approve(tp.proposal.id, { by: 'user', digest: tp.proposal.digest }));
  const still = S9.api.ownerView().proposals.find((x) => x.id === tp.proposal.id).status;
  const tok = await S9.api.approve(tp.proposal.id, { by: 'user', digest: tp.proposal.digest });
  ok(!!(sa.code === 'api_frozen_mismatch' && te.hit >= 1 && te.r.code === 'api_body_unread' && still === 'pending' && tok.ok && S9.sent.length === 1 && S9.sent[0].equals(Buffer.alloc(2048, 5))),
    '⑨ a body file SHORTER than the one approved (cut on disk) runs nothing (the digest); a PASSING read error of the file (EIO, placed) refuses the press by name (api_body_unread) and the card stays PENDING — the next press sends exactly its bytes', { short: sa.code, passing: te.r.code, still, then: tok.ok, sent: S9.sent.length });
  // (b) THE DAILY BUDGET asked again after the body's write: five calls in parallel on a budget of 3 a day file 3. RED: the budget
  // judged only before the wait, in a copy — all five file
  const budget9 = async (Orch) => { const Bd = await world8(Orch, { n: 0, perDay: 3 }); const par = await Promise.all([0, 1, 2, 3, 4].map((i) => Bd.api.call(Bd.A, up9(Buffer.alloc(32, i))))); await new Promise((r) => setImmediate(r)); return { Bd, filed: par.filter((r) => r.code === 'api_pending').length, refused: par.filter((r) => r.code === 'api_budget').length, files: bodiesIn(Bd.dataDir).filter((x) => /\.body$/.test(x)).length }; };
  const bq = await budget9(ORCH);
  const NoB2 = MUT8.load('src/server/channel-api.js', anchored(fs.readFileSync(ORCHP, 'utf8'), "        const b2 = F.budgetCheck(stamps.get(`${cred}|${ctx.id}`) || [], now(), { perDay: tierNow(ctx, cred).perDay });   // r5729 (b): the budget asked AGAIN (calls in parallel)\n",
    "        const b2 = { ok: true };   /* MUTANT: the budget judged only before the wait */\n", 'r5729 the budget before the wait only'), 'orch-budget-before');
  const bx = await budget9(NoB2);
  ok(!!(bq.filed === 3 && bq.refused === 2 && bx.filed === 5),
    `⑨ the daily budget is asked AGAIN after the body's write: five calls in parallel on a budget of 3 a day file ${bq.filed} (${bq.refused} refused, api_budget); CONTROL (the budget judged only before the wait, in a copy): ${bx.filed} filed — red`, { cure: { filed: bq.filed, refused: bq.refused, files: bq.files }, red: bx.filed });
  // (d) THE ROAD BACK: a record the tip wrote (its body in its own file) read by the RELEASE's own thaw — its PURE source's lines, in a
  // copy — thaws to nothing: the release's Approve refuses it by the digest, marks the card failed, and SENDS NOTHING (never an empty body)
  const FSRC = fs.readFileSync(path.join(ROOT, 'src/channel-api.js'), 'utf8');
  const THAW_TIP = "  const g = f.bodyFile ? (Buffer.isBuffer(kept) ? { ...f, body: kept.toString('base64') } : null) : f;\n  if (!g || digestOf(g) !== f.digest) return null;   // a record edited after the card was drawn runs NOTHING\n  return { method: f.method, host: f.host, path: f.path, query: f.query, headers: { ...f.headers }, body: f.bodyFile ? kept : f.body ? Buffer.from(f.body, 'base64') : null };\n";
  const THAW_REL = "  if (!f || digestOf(f) !== f.digest) return null;   // a record edited after the card was drawn runs NOTHING\n  return { method: f.method, host: f.host, path: f.path, query: f.query, headers: { ...f.headers }, body: f.body ? Buffer.from(f.body, 'base64') : null };   /* the release's thaw */\n";
  const relF = MUT8.write('src/channel-api.js', anchored(FSRC, THAW_TIP, THAW_REL, 'r5729 the release\'s thaw'), 'pure-release-thaw');
  const FR = require(relF);
  const RelSend = MUT8.load('src/server/channel-api.js', anchored(anchored(fs.readFileSync(ORCHP, 'utf8'), "const F = require('../channel-api.js');\n", `const F = require(${JSON.stringify(relF)});   /* the release's PURE thaw */\n`, 'r5729 the release\'s F'),
    "    const req = F.thaw(p.frozen, bodyKept);\n", "    const req = F.thaw(p.frozen);   /* the release's approve */\n", 'r5729 the release\'s approve'), 'orch-release-send');
  const Rb = await world8(ORCH, { n: 0 });
  const rp = await Rb.api.call(Rb.A, up9(Buffer.alloc(1024, 3)));
  const tipFrozen = JSON.parse(fs.readFileSync(recFile(Rb.dataDir), 'utf8')).proposals[rp.proposal.id].frozen;
  try { Rb.api.close(); Rb.cards.stop(); } catch { }
  const back = await world8(RelSend, { dataDir: Rb.dataDir, file: false });
  const rb8 = await back.api.approve(rp.proposal.id, { by: 'user', digest: rp.proposal.digest });
  const vb = back.api.ownerView().proposals.find((x) => x.id === rp.proposal.id);
  ok(!!(tipFrozen.body === null && !!tipFrozen.bodyFile && FR.thaw(tipFrozen) === null && rb8.code === 'api_frozen_mismatch' && back.sent.length === 0 && vb && vb.status === 'failed'),
    '⑨ THE ROAD BACK: a record the tip wrote (its body in its own file) read by the RELEASE\'s own thaw (its PURE lines, in a copy) thaws to NOTHING — the release\'s Approve refuses it by the digest, marks the card failed and SENDS NOTHING, never an empty body', { thaw: FR.thaw(tipFrozen), code: rb8.code, sent: back.sent.length, status: vb && vb.status });
  for (const x of [K, S9, bq.Bd, bx.Bd, back]) { try { x.api.close(); x.cards.stop(); } catch { } }
  for (const x of [W1, pr.Wd, now8, many]) { try { x.api.close(); x.cards.stop(); } catch { } }
}

if (skipped) console.log(`\n${skipped} skipped (named above)`);
report();
