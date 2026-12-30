#!/usr/bin/env node
// test-channels-press-landing — B-574d family 4, slice S-channels (lane lg-providers, 主开发 r12116 / r12118 / r12121): A PERSON's PRESS ON
// THE CHANNELS' STORES AWAITS ITS LANDING, it never holds the hub's loop for it. Two doors moved: a person's label (src/server/channels-
// attention.js label → landLabel: the writer's durable() reply road) and every press on the API proposals (src/server/channel-api.js land:
// Approve's running mark and its outcome, a Reject, «Deny these n», a revoke, a resubmit, the tier change's prune, the hour's line, the
// files' sweep). HEAVY: the REAL store writer, its thread a stand-in that holds a file's write until the leg lifts it
// (scripts/fixtures/store-stand-writer.cjs — a fact, never the machine's load), and the red controls' copies.
//   L. THE LABEL — held: the loop turns (a timer armed before the press fires) and the label has not answered; lifted: it answers ONCE,
//      ok, the row re-drawn once, before the answer. The bound (the writer's sync bound: 200 ms at a 600 ms grace): held past it, the
//      miss's words (not-durable, 503), the example landing later. Twice while held: each press answered once, both examples on disk.
//      The stop while held: its answer comes INSIDE the exit's flush (the reply road). RED: the old synchronous flush planted back — the
//      label answers before the loop's timer (the loop held for the bound).
//   A. APPROVE (the delivery road — ONE PRESS, ONE SEND): the running mark held — the loop turns, nothing sent; lifted, the call runs
//      ONCE. The bound: api_not_recorded, nothing sent, the card pending. Pressed twice while held (a double press, a second page): one
//      send, the second press «not pending». Approved and withdrawn meanwhile (the cards' sweep's road): one send, the withdrawal a no-op.
//      The stop while held (主开发 r12122 (3)): nothing sent; the card back to PENDING inside the exit's flush (the record on disk reads
//      pending) and after the restart one press sends ONCE. Each check of the yes, alone (its account's store blocked meanwhile; the
//      credential gone; Task Groups held — the tier unknown; the access gone): nothing sent, today's words, the card as that check leaves
//      it. A writer with no reply road (r12122 (2)): NOT landed — nothing sent, a label not-durable.
//      REDS: the mark set after its landing (two sends); the stop not asked (a send after the exit's flush); the card not put back at the
//      stop (the record reads running); each check of the yes removed alone (its own red); «landed» by default (a send with nothing on
//      disk); the old synchronous flush planted back in land() (a Reject answers before the loop's timer).
//   P. THE OTHER PRESSES (a Reject, «Deny these n»): held — not answered, the loop turns; lifted — answered once, on disk.
//   T1. r12388 (1): A DECISION IS TOLD ONLY AFTER IT LANDED — a Reject's landing held: the agent's wait, the owner's view and the cards'
//      collect read the card as it stood (pending, still collecting); lifted, the decision is read. RED: the view reading memory.
//   S1. r12387: a stop ends «Approve these n» — the first card «stopping», the rest press_stopped, nothing sent. RED: the stop word no stopper.
// The census row's move (SERVING_MAX) and the pin of the index flush's callers are scripts/test-store-write-census.mjs's.
// Run: node scripts/test-channels-press-landing.mjs
import { scratch, anchored } from './scratch.mjs';   // §113: the first import after node's own
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const ROOT = scratch('press-landing');
const quiet = { log() { }, info() { }, warn() { }, error() { } };
const SW = require(path.join(REPO, 'src/store-writer.js'));
const AT = require(path.join(REPO, 'src/server/channels-attention.js'));
const API = require(path.join(REPO, 'src/server/channel-api.js'));
const ACL = require(path.join(REPO, 'src/channel-acl.js')), LARK = require(path.join(REPO, 'src/channels/lark.js')), FAPI = require(path.join(REPO, 'src/channel-api.js'));
const GH = require(path.join(REPO, 'src/server/groups-hold.js'));
const CARDS = require(path.join(REPO, 'src/server/channel-api-cards.js'));
const SAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(ROOT, 'stand'));
const MUT = mutantCopies('press-landing', REPO);
const ATSRC = fs.readFileSync(path.join(REPO, 'src/server/channels-attention.js'), 'utf8');
const APISRC = fs.readFileSync(path.join(REPO, 'src/server/channel-api.js'), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** a wait ON THE FACT the leg judges, its expiry a NAMED harness line (r4340 law 1) */
const waitFor = async (pred, ms, what) => { const t0 = Date.now(); while (!pred()) { if (Date.now() - t0 > ms) throw new Error(`the harness waited ${ms} ms for ${what} — it never came`); await sleep(5); } };
// 主开发 r5135 law 1: A CONTROL IS JUDGED ON THE FACT THAT ITS PLANT WAS IN FORCE — the planted site marks itself when the product reaches
// it; a placed hold is witnessed by the stand-in thread that applied it (SAND.applied). A plant never read is a NAMED SKIP, never a red
const PLANTS = new Map();
globalThis.__plantRead = (n) => PLANTS.set(n, (PLANTS.get(n) || 0) + 1);
const MARK = (n) => ` globalThis.__plantRead && globalThis.__plantRead(${JSON.stringify(n)});`;
const plantRead = (n) => PLANTS.get(n) || 0;
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`  ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read in the window (${witness}; 主开发 r5135 law 1)`); return true; };
const applied = (base) => SAND.applied(base).filter((x) => x === 'hold').length;
const lives = [];
// grace 600 ⇒ the writer's sync bound (a press's bound, R1) is 200 ms; grace 30000 ⇒ 10 s (a leg that lifts the hold well inside it);
// durableMs 60000 keeps the writer's own default bound out of every leg
const mkW = (graceMs = 30000) => { const W = SW.create({ log: quiet, workerPath: SAND.path, durableMs: 60000, graceMs }); lives.push(W); return W; };
let dn = 0;
const dirOf = (n) => { const d = path.join(ROOT, `${n}-${++dn}`); fs.mkdirSync(d, { recursive: true }); return d; };
const settled = (W, f) => !W.stats().some((x) => x.file === f && (x.inflight || x.dirty));
const inflight = (W, f) => W.stats().some((x) => x.file === f && x.inflight);
/** the press's order against the loop: a timer armed BEFORE the press ('timer') and the press's answer ('answer') — the first wins */
const order = (press) => { const seq = []; const t = setTimeout(() => seq.push('timer'), 0); const p = Promise.resolve(press()).then((r) => { seq.push('answer'); return r; }); return { seq, p, t }; };

// ── L. THE LABEL ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('L. a person\'s label awaits its landing (src/server/channels-attention.js)');
const view = (n) => ({ title: `made-up chat ${n}`, lastText: `a made-up line ${n}`, lastAt: 1000 * n });
const keyL = (n) => `lark-1:oc_madeup${n}`;
const labelWorld = async (Mod, W) => {
  const d = dirOf('label'), F = path.join(d, 'decision-examples.json'), notes = [];
  const a = Mod.create({ dataDir: d, log: quiet, writer: W, notify: (keys) => notes.push(...keys) });
  await a.label(keyL(1), 1000, 'needs', view(1));   // the store's first write, landed before the scene
  await waitFor(() => settled(W, F), 5000, 'the label store\'s first write to settle');
  return { a, F, notes, onDisk: () => { try { return JSON.parse(fs.readFileSync(F, 'utf8')).examples.map((x) => x.key); } catch { return []; } } };
};
{
  // L1 — held: the loop turns and the label waits; lifted: answered once, ok, the row re-drawn once before the answer
  const W = mkW(30000), L = await labelWorld(AT, W);
  SAND.holdUntil('decision-examples.json');
  let r1 = null, seq = null;
  try {
    const o = order(() => L.a.label(keyL(2), 2000, 'not', view(2))); seq = o.seq;
    await waitFor(() => inflight(W, L.F), 5000, 'the label\'s write held on the writer\'s thread');
    const held = { turned: seq[0] === 'timer', answered: seq.includes('answer'), notes: L.notes.filter((k) => k === keyL(2)).length };
    SAND.unhold('decision-examples.json');
    r1 = await o.p;
    ok(held.turned && !held.answered && held.notes === 0, 'L1 a label while its write is HELD: the loop turns (a timer armed before the press fired) and the label has not answered, its row not re-drawn yet', held);
  } finally { SAND.unhold('decision-examples.json'); }
  await waitFor(() => settled(W, L.F), 5000, 'the label\'s write to land');
  ok(!!r1 && r1.ok === true && r1.label === 'not' && L.notes.filter((k) => k === keyL(2)).length === 1 && L.onDisk().includes(keyL(2)), 'L1 lifted: the label answers ONCE (ok), its row re-drawn ONCE before the answer, the example on disk', { r1, notes: L.notes });
}
{
  // L2 — the bound (R1: the writer's sync bound, 200 ms at a 600 ms grace): the miss's words; the example lands later
  const W = mkW(600), L = await labelWorld(AT, W);
  SAND.holdUntil('decision-examples.json');
  let r = null;
  try { r = await L.a.label(keyL(3), 3000, 'needs', view(3)); } finally { SAND.unhold('decision-examples.json'); }
  await waitFor(() => settled(W, L.F), 5000, 'the held label\'s write to land after the lift');
  ok(!!r && r.ok === false && r.code === 'not-durable' && r.status === 503 && r.notOnDisk === true && L.onDisk().includes(keyL(3)), 'L2 a label held past its bound says today\'s miss (not-durable, 503 — kept and written again), and its example lands once the storage answers', r);
}
{
  // L3 — twice while held: each press answered once; both examples on disk
  const W = mkW(30000), L = await labelWorld(AT, W);
  SAND.holdUntil('decision-examples.json');
  let rs = [];
  try {
    const p1 = L.a.label(keyL(4), 4000, 'needs', view(4)), p2 = L.a.label(keyL(5), 5000, 'not', view(5));
    await waitFor(() => inflight(W, L.F), 5000, 'the first label\'s write held');
    SAND.unhold('decision-examples.json');
    rs = await Promise.all([p1, p2]);
  } finally { SAND.unhold('decision-examples.json'); }
  await waitFor(() => settled(W, L.F), 5000, 'the labels\' writes to land');
  ok(rs.length === 2 && rs.every((x) => x && x.ok === true) && L.notes.filter((k) => k === keyL(4)).length === 1 && L.notes.filter((k) => k === keyL(5)).length === 1 && L.onDisk().includes(keyL(4)) && L.onDisk().includes(keyL(5)),
    'L3 two labels while the write is held: each answered ONCE (ok), each row re-drawn once, both examples on disk', { rs, notes: L.notes });
}
{
  // L4 — the stop while held: the answer comes INSIDE the exit's flush (the reply road — a promise's .then never runs there)
  const W = mkW(30000), L = await labelWorld(AT, W);
  SAND.holdUntil('decision-examples.json');
  let replied = null, inExit = null;
  try {
    L.a.label(keyL(6), 6000, 'needs', view(6), { reply: (r) => { replied = r; } });
    await waitFor(() => inflight(W, L.F), 5000, 'the label\'s write held');
    W.beginExit();
    SAND.unhold('decision-examples.json');
    W.exitFlush();
    inExit = replied;   // read in the SAME synchronous run as the exit's flush
  } finally { SAND.unhold('decision-examples.json'); }
  ok(!!inExit && inExit.ok === true && L.onDisk().includes(keyL(6)), 'L4 the hub\'s stop while a label waits: its answer is sent INSIDE the exit\'s flush (landed: ok), the example on disk', { inExit });
}
{
  // L-RED — the old synchronous flush planted back: the label answers before the loop's timer (the loop held for the bound)
  const OLD = MUT.load('src/server/channels-attention.js', anchored(ATSRC,
    "    try { const pr = W.durable(FILE, { ...(Number.isFinite(bound) && bound > 0 ? { timeoutMs: bound } : {}), press: true, answer: end }); if (pr && typeof pr.then === 'function') pr.then(end, () => end(false)); } catch { end(false); }",
    `   ${MARK('L')} { const r = W.flushSync([FILE]); end(!!r && !r.deferred && !(r.left || []).some((x) => x && x.file === FILE)); }`, 'the label\'s old synchronous flush'), 'label-old-flush');
  const W = mkW(600), L = await labelWorld(OLD, W);
  SAND.clearApplied('decision-examples.json');
  SAND.holdUntil('decision-examples.json');
  let seq = [];
  try { const o = order(() => L.a.label(keyL(7), 7000, 'needs', view(7))); seq = o.seq; await o.p; await sleep(5); } finally { SAND.unhold('decision-examples.json'); }
  redIf(plantRead('L') > 0 && applied('decision-examples.json') > 0, `the planted flush read ${plantRead('L')} time(s), the placed hold applied ${applied('decision-examples.json')} time(s)`, seq[0] === 'answer',
    'RED CONTROL (the label\'s old synchronous flush planted back, in a copy): the label answers BEFORE the loop\'s timer — the loop held for the writer\'s bound', { seq });
}

// ── A. APPROVE AND THE OTHER PRESSES ON THE API PROPOSALS ──────────────────────────────────────────────────────────────────────────────────
console.log('A. the API proposals\' presses await their landing (src/server/channel-api.js)');
const AG = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: ['T-G'] };
const SEND = (n) => ({ cred: 'lark-1', method: 'POST', path: '/open-apis/im/v1/messages?receive_id_type=chat_id', body: `{"receive_id":"oc_${n}"}` });
const UPLOAD = (n) => ({ cred: 'lark-1', method: 'POST', path: '/open-apis/drive/v1/files/upload_all', headers: { 'content-type': 'multipart/form-data; boundary=zz' }, body: Buffer.from(`--zz\r\nContent-Disposition: form-data; name="file_name"\r\n\r\nphoto-${n}.jpg\r\n--zz--\r\n`) });
const apiWorld = async (Mod, W, { viaGroup = false, exceptGroup = false } = {}) => {
  const dataDir = dirOf('api'), e = { rows: [] }, sent = [], seen = [];
  const live = { paused: null, credGone: false };
  e.apiAccounts = () => [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops' }];
  e.apiGrants = () => e.rows;
  e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
  e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
  e.pausedState = () => live.paused;
  e.apiCredential = (id) => (id === 'lark-1' && !live.credGone ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark · ops', source: 'channels', bearer: async () => 'u-TOKEN-9', gate: () => null, charge: () => {}, rateLimited: () => {} } : null);
  const api = Mod.create({ dataDir, engine: e, fetchFn: async (url) => { sent.push(String(url)); return new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }); },
    broadcast: (m) => { if (m && m.type === 'channel-api-updated') seen.push('notice'); }, writer: W, log: quiet });
  await api.setTiers('lark-1', [viaGroup ? { principal: { kind: 'group', id: 'T-G', name: 'G' }, tier: 'write-ask' } : { principal: { kind: 'agent', id: 'conv-A' }, tier: 'write-ask' }], { by: 'user' });
  // r12157: a row the Task Groups hold leaves UNDECIDED — All agents EXCEPT group T-X (the agent is in T-G only): readable, it admits;
  // held, the exception's group cannot be judged and the row admits no one (src/grant-model.js: exceptUndecided). A grant to a group the
  // recorded principal IS in stays met from the record under the hold (the first scene's form: it never made the tier unknown)
  if (exceptGroup) e.rows = [{ ...FAPI.apiGrant({ principal: { kind: 'everyone', id: '*' }, cred: 'lark-1', tier: 'write-ask', allWrite: true }), except: [{ kind: 'group', id: 'T-X' }] }];
  const F = path.join(dataDir, 'channels', 'api-proposals.json');
  const file = async (n) => { const r = await api.call(AG, SEND(n)); return r.proposal; };
  const fileUp = async (n) => { const r = await api.call(AG, UPLOAD(n)); return r.proposal; };   // a class a press for many may cover
  const status = (id) => ((api.ownerView().proposals || []).find((p) => p.id === id) || {}).status || null;
  return { api, e, live, sent, seen, F, dataDir, file, fileUp, status };
};
const heldOn = async (W, Wd) => { await waitFor(() => settled(W, Wd.F), 5000, 'the proposals\' file to settle before the scene'); SAND.holdUntil('api-proposals.json'); };
const lift = () => SAND.unhold('api-proposals.json');
{
  // A1 — the running mark held: the loop turns, nothing sent; lifted: the call runs ONCE, the card ran, its notice before its answer
  const W = mkW(30000), Wd = await apiWorld(API, W); const c = await Wd.file(1);
  await heldOn(W, Wd);
  let r = null, held = null;
  try {
    const o = order(() => Wd.api.approve(c.id, { digest: c.digest }));
    await waitFor(() => inflight(W, Wd.F), 5000, 'the running mark\'s write held');
    held = { turned: o.seq[0] === 'timer', answered: o.seq.includes('answer'), sent: Wd.sent.length, status: Wd.status(c.id) };
    const n0 = Wd.seen.length; lift(); r = await o.p; held.noticeBeforeAnswer = Wd.seen.length > n0;
  } finally { lift(); }
  ok(!!held && held.turned && !held.answered && held.sent === 0 && held.status === 'running', 'A1 an Approve whose running mark is HELD: the loop turns, nothing is sent, the card shows running', held);
  ok(!!r && r.ok === true && Wd.sent.length === 1 && Wd.status(c.id) === 'ran' && held.noticeBeforeAnswer, 'A1 lifted: the call runs ONCE, the card ran, the owner\'s notice before the answer', { r: r && r.ok, sent: Wd.sent.length });
}
{
  // A2 — the bound: api_not_recorded, nothing sent, the card pending
  const W = mkW(600), Wd = await apiWorld(API, W); const c = await Wd.file(2);
  await heldOn(W, Wd);
  let r = null;
  try { r = await Wd.api.approve(c.id, { digest: c.digest }); } finally { lift(); }
  ok(!!r && r.ok === false && r.code === 'api_not_recorded' && r.notOnDisk === true && Wd.sent.length === 0 && Wd.status(c.id) === 'pending', 'A2 an Approve whose running mark is held past its bound: today\'s words (api_not_recorded, 503), NOTHING sent, the card still pending', r);
}
const twice = async (Mod) => {
  const W = mkW(30000), Wd = await apiWorld(Mod, W); const c = await Wd.file(3);
  await heldOn(W, Wd);
  let rs = [];
  try {
    const p1 = Wd.api.approve(c.id, { digest: c.digest }), p2 = Wd.api.approve(c.id, { digest: c.digest });   // a double press, or a second page
    await waitFor(() => inflight(W, Wd.F), 5000, 'the running mark\'s write held');
    lift(); rs = await Promise.all([p1, p2]);
  } finally { lift(); }
  return { rs, sent: Wd.sent.length, status: Wd.status(c.id) };
};
{
  // A3 — pressed twice while the mark is held: ONE send
  const t = await twice(API);
  ok(t.sent === 1 && t.rs.filter((x) => x && x.ok === true).length === 1 && t.rs.some((x) => x && x.code === 'not-pending') && t.status === 'ran', 'A3 the same card approved twice while its mark is held (a double press, a second page): ONE send, the other press «not pending»', { sent: t.sent, codes: t.rs.map((x) => x && (x.code || 'ok')) });
  PLANTS.delete('O');
  const late = MUT.load('src/server/channel-api.js', anchored(anchored(APISRC, "    p.status = 'running'; p.decidedAt = now(); p.decidedBy = by;\n", '    p.decidedBy = by;\n', 'the mark set before the wait'),
    '    const marked = await land({ deadline }, () => { if (stopping()) back(); });\n', `    const marked = await land({ deadline }, () => { if (stopping()) back(); }); p.status = 'running'; p.decidedAt = now();${MARK('O')}\n`, 'the mark set after its landing'), 'mark-late');
  SAND.clearApplied('api-proposals.json');
  const tr = await twice(late);
  redIf(plantRead('O') > 0 && applied('api-proposals.json') > 0, `the late mark read ${plantRead('O')} time(s), the placed hold applied ${applied('api-proposals.json')} time(s)`, tr.sent === 2,
    'RED CONTROL (the running mark set only after its landing, in a copy): the double press SENDS TWICE', { sent: tr.sent });
}
{
  // A4 — approved, and withdrawn meanwhile (the cards' sweep's road: a Reject by «withdrawn»): one send, the withdrawal a no-op
  const W = mkW(30000), Wd = await apiWorld(API, W); const c = await Wd.file(4);
  await heldOn(W, Wd);
  let r = null, w = null;
  try {
    const p = Wd.api.approve(c.id, { digest: c.digest });
    await waitFor(() => inflight(W, Wd.F), 5000, 'the running mark\'s write held');
    w = await Wd.api.reject(c.id, { by: 'withdrawn', reason: 'the agent\'s conversation is gone' });
    lift(); r = await p;
  } finally { lift(); }
  ok(!!w && w.code === 'not-pending' && !!r && r.ok === true && Wd.sent.length === 1 && Wd.status(c.id) === 'ran', 'A4 a card withdrawn while its Approve\'s mark is held: the withdrawal finds it running (not pending, nothing changed) and the call runs ONCE', { w: w && w.code, sent: Wd.sent.length });
}
const diskStatus = (Wd, id) => { try { return ((JSON.parse(fs.readFileSync(Wd.F, 'utf8')).proposals || {})[id] || {}).status || null; } catch { return null; } };
const stopScene = async (Mod) => {
  const W = mkW(30000), Wd = await apiWorld(Mod, W); const c = await Wd.file(5);
  await heldOn(W, Wd);
  let r = null, disk = null;
  try {
    const p = Wd.api.approve(c.id, { digest: c.digest });
    await waitFor(() => inflight(W, Wd.F), 5000, 'the running mark\'s write held');
    W.beginExit(); lift(); W.exitFlush();
    disk = diskStatus(Wd, c.id);   // read right after the exit's flush, in its own synchronous run — what the next start reads
    r = await p;
  } finally { lift(); }
  await sleep(20);
  const sent2 = [];
  const after = Mod.create({ dataDir: Wd.dataDir, engine: Wd.e, fetchFn: async (url) => { sent2.push(String(url)); return new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }); }, broadcast: () => {}, writer: mkW(30000), log: quiet });
  const st = ((after.ownerView().proposals || []).find((p) => p.id === c.id) || {}).status || null;
  const again = st === 'pending' ? await after.approve(c.id, { digest: c.digest }) : null;
  return { r, sent: Wd.sent.length, disk, st, again: again && (again.ok === true ? 'ok' : again.code), sent2: sent2.length };
};
{
  // A5 — the stop while the mark waits: nothing sent; the next start reads the card running (never run again, never pending)
  const s = await stopScene(API);
  ok(!!s.r && s.r.ok === false && s.r.code === 'stopping' && s.sent === 0 && s.disk === 'pending' && s.st === 'pending' && s.again === 'ok' && s.sent2 === 1,
    'A5 the hub\'s stop while an Approve\'s mark waits (主开发 r12122 (3)): the call is never begun (nothing sent); the card goes back to PENDING inside the exit\'s flush — the record on disk reads pending — and after the restart one press sends ONCE', s);
  PLANTS.delete('B');
  const stays = MUT.load('src/server/channel-api.js', anchored(APISRC, "    const marked = await land({ deadline }, () => { if (stopping()) back(); });", `    const marked = await land({ deadline }, () => {${MARK('B')} });`, 'the card put back at the stop'), 'stop-stays-running');
  SAND.clearApplied('api-proposals.json');
  const sb = await stopScene(stays);
  redIf(plantRead('B') > 0 && applied('api-proposals.json') > 0, `the stop's answer read ${plantRead('B')} time(s), the placed hold applied ${applied('api-proposals.json')} time(s)`, sb.disk === 'running' && sb.st === 'running',
    'RED CONTROL (the card not put back at the stop, in a copy): the record on disk reads RUNNING after the exit\'s flush — a card that says Running where nothing ran, never offered again', { disk: sb.disk, st: sb.st });
  PLANTS.delete('S');
  const noStop = MUT.load('src/server/channel-api.js', anchored(APISRC, "    if (stopping()) return { ok: false, code: 'stopping',", `   ${MARK('S')} if (false) return { ok: false, code: 'stopping',`, 'the stop asked on the yes'), 'no-stop');
  SAND.clearApplied('api-proposals.json');
  const sr = await stopScene(noStop);
  redIf(plantRead('S') > 0 && applied('api-proposals.json') > 0, `the cut stop read ${plantRead('S')} time(s), the placed hold applied ${applied('api-proposals.json')} time(s)`, sr.sent === 1,
    'RED CONTROL (the stop not asked on the yes, in a copy): the call is SENT after the exit\'s flush', { sent: sr.sent });
}
// each check of the yes, alone — its scene and its own red (the check removed in a copy)
const CHECKS = [
  { tag: 'P', name: 'its account\'s store blocked meanwhile', world: {}, change: (Wd) => { Wd.live.paused = { error: 'the channels\' store is held (a made-up refusal)' }; },
    expect: (s) => s.r.code === 'store-blocked' && s.st === 'pending', red: (s) => s.r.ok === true && s.st === 'ran' && s.sent === 1, anchor: "    { const pz = pausedOf(p.cred); if (pz) { back(); return { ok: false, code: 'store-blocked'", cut: `    {${MARK('P')} const pz = pausedOf(p.cred); if (false && pz) { back(); return { ok: false, code: 'store-blocked'` },
  { tag: 'C', name: 'its credential gone meanwhile', world: {}, change: (Wd) => { Wd.live.credGone = true; },
    expect: (s) => s.r.code === 'api_frozen_mismatch' && s.st === 'failed', red: (s) => s.r.ok === true && s.st === 'failed' && s.sent === 0, anchor: "    if (!c) { dropShape(); p.status = 'failed'; p.reason = 'the credential is gone';", cut: `   ${MARK('C')} if (false && !c) { dropShape(); p.status = 'failed'; p.reason = 'the credential is gone';` },
  { tag: 'U', name: 'Task Groups held meanwhile (an «All agents but group T-X» row left undecided: the tier unknown)', world: { exceptGroup: true }, change: () => { GH.setHeld(() => true); },
    expect: (s) => s.r.code === 'groups_unreadable' && s.st === 'pending', red: (s) => s.r.code === 'api_not_granted' && s.st === 'failed' && s.sent === 0, anchor: "    if (tierNow(ctx, p.cred).tier === 'none' && heldTierUnknown(ctx, p.cred)) { back();", cut: `   ${MARK('U')} if (false && tierNow(ctx, p.cred).tier === 'none' && heldTierUnknown(ctx, p.cred)) { back();` },
  { tag: 'N', name: 'its access taken away meanwhile', world: {}, change: (Wd) => { Wd.e.rows = []; },
    expect: (s) => s.r.code === 'api_not_granted' && s.st === 'failed', red: (s) => s.r.ok === true && s.st === 'failed' && s.sent === 0, anchor: "    if (tierNow(ctx, p.cred).tier === 'none') { dropShape(); p.status = 'failed';", cut: `   ${MARK('N')} if (false && tierNow(ctx, p.cred).tier === 'none') { dropShape(); p.status = 'failed';` },
];
const checkScene = async (Mod, k) => {
  const W = mkW(30000), Wd = await apiWorld(Mod, W, k.world); const c = await Wd.file(6);
  if (!c) throw new Error(`the harness filed no card for the scene «${k.name}» (its grant did not admit the agent before the hold)`);
  await heldOn(W, Wd);
  let r = null;
  try {
    const p = Wd.api.approve(c.id, { digest: c.digest });
    await waitFor(() => inflight(W, Wd.F), 5000, 'the running mark\'s write held');
    k.change(Wd); lift(); r = await p;
  } finally { lift(); GH.setHeld(null); }
  return { r: r || {}, sent: Wd.sent.length, st: Wd.status(c.id) };
};
for (const k of CHECKS) {
  const s = await checkScene(API, k);
  ok(s.sent === 0 && !!k.expect(s), `A6 ${k.name} while the Approve's mark waits: asked AGAIN on the yes — NOTHING sent, today's words (${s.r.code}), the card ${s.st}`, s);
  PLANTS.delete(k.tag);
  const cut = MUT.load('src/server/channel-api.js', anchored(APISRC, k.anchor, k.cut, `the check «${k.name}» on the yes`), `check-${k.tag}`);
  SAND.clearApplied('api-proposals.json');
  const rs = await checkScene(cut, k);
  // r12157: the red is judged on ITS OWN answer (the copy's next road, named), never on «not the green's» — a scene that does not form
  // reads the same in both copies, and that is now red here too
  redIf(plantRead(k.tag) > 0 && applied('api-proposals.json') > 0, `the cut check read ${plantRead(k.tag)} time(s), the placed hold applied ${applied('api-proposals.json')} time(s)`, !k.expect(rs) && !!k.red(rs),
    `RED CONTROL (the check «${k.name}» removed on the yes, in a copy): the press says something else (${rs.r.code || (rs.r.ok ? 'ok' : '?')}), the card ${rs.st}`, rs);
}
{
  // A7 — «LANDED» IS NEVER A DEFAULT (主开发 r12122 (2)): a writer with no reply road is asked nothing — an Approve's mark is NOT on disk:
  // api_not_recorded, nothing sent, the card pending; a label: not-durable
  const noRoad = () => ({ dirty() { }, pending: () => false, owed: () => null, forget() { }, flushDeadline: (b) => Date.now() + (b === undefined ? 200 : b) });
  const roadless = async (Mod) => { const Wd = await apiWorld(Mod, noRoad()); const c = await Wd.file(11); const r = await Wd.api.approve(c.id, { digest: c.digest }); return { r, sent: Wd.sent.length, st: Wd.status(c.id) }; };
  const nr = await roadless(API);
  const lr = await AT.create({ dataDir: dirOf('label-noroad'), log: quiet, writer: noRoad() }).label(keyL(8), 8000, 'needs', view(8));
  ok(nr.r.code === 'api_not_recorded' && nr.sent === 0 && nr.st === 'pending' && lr.ok === false && lr.code === 'not-durable',
    'A7 a writer with no reply road: an Approve\'s mark reads NOT on disk (api_not_recorded, nothing sent, the card pending) and a label not-durable — «landed» is never a default', { approve: nr.r.code, sent: nr.sent, label: lr.code });
  PLANTS.delete('D');
  const dflt = MUT.load('src/server/channel-api.js', anchored(APISRC, "    if (typeof W.durable !== 'function') { end(files.slice()); return p; }", `    if (typeof W.durable !== 'function') {${MARK('D')} end([]); return p; }`, 'landed by default'), 'landed-by-default');
  const dr = await roadless(dflt);
  redIf(plantRead('D') > 0, `the default read ${plantRead('D')} time(s)`, dr.sent === 1, 'RED CONTROL («landed» by default when the writer has no reply road, in a copy): the Approve\'s call is SENT with nothing on disk', { sent: dr.sent });
}
{
  // P — a Reject and «Deny these n»: held, not answered, the loop turns; lifted, answered once, on disk
  const W = mkW(30000), Wd = await apiWorld(API, W); const c1 = await Wd.file(7), c2 = await Wd.fileUp(8), c3 = await Wd.fileUp(9);
  await heldOn(W, Wd);
  let held = null, rj = null, dn2 = null;
  try {
    const o1 = order(() => Wd.api.reject(c1.id, { by: 'user' }));
    const o2 = order(() => Wd.api.denyMany({ conv: 'conv-A', cred: 'lark-1', items: [{ id: c2.id, shown: c2.digest }, { id: c3.id, shown: c3.digest }] }, { by: 'user' }));
    await waitFor(() => inflight(W, Wd.F), 5000, 'the proposals\' write held');
    held = { turned: o1.seq[0] === 'timer' && o2.seq[0] === 'timer', answered: o1.seq.includes('answer') || o2.seq.includes('answer') };
    lift(); rj = await o1.p; dn2 = await o2.p;
  } finally { lift(); }
  await waitFor(() => settled(W, Wd.F), 5000, 'the proposals\' writes to land');
  const disk = (() => { try { return JSON.parse(fs.readFileSync(Wd.F, 'utf8')).proposals; } catch { return {}; } })();
  ok(!!held && held.turned && !held.answered, 'P a person\'s Reject and «Deny these n» while the proposals\' write is held: the loop turns, neither has answered', held);
  ok(!!rj && rj.ok === true && !!dn2 && dn2.ok === true && [c1, c2, c3].every((c) => disk[c.id] && disk[c.id].status === 'rejected'), 'P lifted: each answered once (ok), every card rejected on disk', { rj: rj && rj.ok, deny: dn2 && dn2.ok });
}
// ── r12388 (1) (主开发's class hunt): A PERSON's DECISION IS TOLD ONLY AFTER IT HAS LANDED — while a Reject's landing is held, the agent's
// wait (proposalFor), the owner's view and the cards' collect read the card as it stood (pending: «still collecting»), the cards' sync
// resolves nothing; lifted, each reads the decision ONCE. RED: the view that reads memory (the hold of the view removed, in a copy)
const toldScene = async (Mod) => {
  const W = mkW(30000), Wd = await apiWorld(Mod, W); const c = await Wd.file(12);
  const cards = CARDS.create({ dataDir: Wd.dataDir, api: Wd.api, timer: false, writer: W, log: quiet });
  await heldOn(W, Wd);
  let during = null, after = null;
  try {
    const p = Wd.api.reject(c.id, { by: 'user' });
    await waitFor(() => inflight(W, Wd.F), 5000, 'the Reject\'s write held');
    const pf = Wd.api.proposalFor(AG, c.id), view = Wd.status(c.id), col = await cards.collect(c.id);
    during = { agent: pf && pf.proposal ? pf.proposal.status : null, view, collecting: !!(col && col.collecting) };
    lift(); const r = await p;
    const pf2 = Wd.api.proposalFor(AG, c.id), col2 = await cards.collect(c.id), col3 = await cards.collect(c.id);
    after = { r: r && r.ok, agent: pf2 && pf2.proposal ? pf2.proposal.status : null, view: Wd.status(c.id), collected: !!(col2 && col2.collected), again: !!(col3 && col3.collected) };
  } finally { lift(); try { cards.stop(); } catch { } }
  return { during, after };
};
{
  const t = await toldScene(API);
  ok(!!t.during && t.during.agent === 'pending' && t.during.view === 'pending' && t.during.collecting === true,
    'T1 a person\'s Reject while its landing is HELD: the agent\'s wait, the owner\'s view and the cards\' collect all read the card as it stood — pending, «still collecting»: nothing is told before the decision lands', t.during);
  ok(!!t.after && t.after.r === true && t.after.agent === 'rejected' && t.after.view === 'rejected' && t.after.collected === true,
    'T1 lifted: the decision landed and each reader reads it — rejected; the agent\'s collect takes it inline', t.after);
  PLANTS.delete('V');
  const mem = MUT.load('src/server/channel-api.js', anchored(APISRC, "    const p = shownOf(p0);", `    const p = p0;${MARK('V')}`, 'the view of a card still landing'), 'view-reads-memory');
  SAND.clearApplied('api-proposals.json');
  const tr = await toldScene(mem);
  redIf(plantRead('V') > 0 && applied('api-proposals.json') > 0, `the memory view read ${plantRead('V')} time(s), the placed hold applied ${applied('api-proposals.json')} time(s)`, !!tr.during && tr.during.agent === 'rejected' && tr.during.collecting === false,
    'RED CONTROL (the view reads memory, in a copy): the agent is told «rejected» inline while the decision is not on disk — a crash then reads the card pending again', tr.during);
}
// ── r12387: A STOP ENDS A PRESS FOR MANY — «Approve these n» whose first mark waits at the hub's stop: that card answers «stopping», the rest
// are said press_stopped, NOTHING sent. RED: the stop word not among the press's stoppers (the next card is pressed after the stop)
const manyStop = async (Mod) => {
  const W = mkW(30000), Wd = await apiWorld(Mod, W);
  const c1 = await Wd.fileUp(13), c2 = await Wd.fileUp(14);
  await heldOn(W, Wd);
  let r = null;
  try {
    const p = Wd.api.approveMany({ conv: 'conv-A', cred: 'lark-1', items: [{ id: c1.id, shown: c1.digest }, { id: c2.id, shown: c2.digest }] }, { by: 'user' });
    await waitFor(() => inflight(W, Wd.F), 5000, 'the first card\'s mark held');
    W.beginExit(); lift(); W.exitFlush();
    r = await p;
  } finally { lift(); }
  const codes = r && r.notRun ? Object.fromEntries(r.notRun.codes.map((x) => [x.code, x.n])) : {};
  return { codes, sent: Wd.sent.length };
};
{
  const m = await manyStop(API);
  ok(m.sent === 0 && m.codes.stopping === 1 && m.codes.press_stopped === 1, 'S1 «Approve these n» at the hub\'s stop: the first card answers «stopping», the rest press_stopped — nothing sent, nothing pressed after the stop (r12387)', m);
  PLANTS.delete('K');
  const noStop2 = MUT.load('src/server/channel-api.js', anchored(APISRC, "  const STOPPERS = new Set(['api_not_recorded', 'stopping']);", `  const STOPPERS = new Set(['api_not_recorded']);${MARK('K')}`, 'the stop word among the stoppers'), 'many-no-stop');
  const mr = await manyStop(noStop2);
  redIf(plantRead('K') > 0, `the cut stoppers read ${plantRead('K')} time(s)`, mr.codes.press_stopped !== 1,
    'RED CONTROL (the stop word not a stopper, in a copy): the next card is pressed after the stop — its own answer, never press_stopped', mr);
}
{
  // A-RED — the old synchronous flush planted back in land(): a Reject answers before the loop's timer
  const OLD = MUT.load('src/server/channel-api.js', anchored(APISRC, '    const left = [];\n    let n = files.length;\n',
    `   ${MARK('A')} { const r = W.flushSync(files); end(r && !r.deferred ? (r.left || []).map((x) => x && x.file).filter(Boolean) : files.slice()); return p; }\n    const left = [];\n    let n = files.length;\n`, 'land()\'s old synchronous flush'), 'land-old-flush');
  const W = mkW(600), Wd = await apiWorld(OLD, W); const c = await Wd.file(10);
  SAND.clearApplied('api-proposals.json');
  await heldOn(W, Wd);
  let seq = [];
  try { const o = order(() => Wd.api.reject(c.id, { by: 'user' })); seq = o.seq; await o.p; await sleep(5); } finally { lift(); }
  redIf(plantRead('A') > 0 && applied('api-proposals.json') > 0, `the planted flush read ${plantRead('A')} time(s), the placed hold applied ${applied('api-proposals.json')} time(s)`, seq[0] === 'answer',
    'RED CONTROL (land()\'s old synchronous flush planted back, in a copy): a Reject answers BEFORE the loop\'s timer — the loop held for the writer\'s bound', { seq });
}

for (const W of lives) { try { W.stop(); } catch { } }
report();
