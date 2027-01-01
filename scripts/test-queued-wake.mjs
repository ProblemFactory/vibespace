#!/usr/bin/env node
// THE QUEUED WAKE (lane queued-is-not-woke, law 1 — row B-580f, 主开发's brief 2026-11-11 and ruling 2026-11-12).
// THE INCIDENT: an Antigravity conversation's turn never ended (a run_command that never returned); three messages sent
// to it with --wake were each answered «woke 1 agent = 1 billed turn», drawn «read by» and charged to the spend ceiling —
// while its wrapper held them in its queue for six hours. THE LAW: the sender is told what the addressee DID, not what
// the hub wrote. A frame its wrapper queues behind a running turn is «waiting for <name>'s current turn (running since
// HH:MM)», the group's mark is not «read», the charge is OWED (authorized at the send, charged once when a turn carries
// it, released when it is handed back). Claude's cli-inbox into a running turn: true words, master's charge (ruled).
// The REAL groups-engine + conversation-deliver + channel store; ⑦ the REAL agy wrapper over the fake agy's `stuck`
// turn, through the REAL acp-events consumer. Each section's red control is a patched copy (⑩).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';   // B-0d3e: a red control's edit through THE anchored door — an anchor gone or found twice fails by name
import './lib/door-budget.mjs';   // r15177: the deliverer's doors read a landing inside 500 ms — room on a loaded machine
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { verdictOf, gateOf } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152: a planted process number no process can hold
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };   // (name, condition, detail)
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');

const G = require(path.join(REPO, 'src/channel-groups.js'));
const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));
const GE = require(path.join(REPO, 'src/server/groups-engine.js'));
const DELIVER = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const { vibespaceNoticeText: NOTICE_HEAD } = require(path.join(REPO, 'src/notification-senders.js'));
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-queued-wake-'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });

const A = 'aaaaaaaa-0000-4000-8000-00000000000a';   // the sender
const X = 'bbbbbbbb-0000-4000-8000-00000000000b';   // the addressee
const T_TURN = Date.parse('2026-11-11T17:10:03Z');   // the incident's run_command

/** a hub with ONE addressee session (`be`), in a turn or idle, its wrapper replaced by the hooks the stdout consumers call */
function world(be = 'antigravity', { streaming = true, dataDir = null, store = null, mod = DELIVER, ge = GE, guard = null, caps = null, pid = process.pid, overCap = false, accounts = null, session = {} } = {}) {   // accounts, session: whose home its program runs under (㉘)
  const dir = dataDir || fs.mkdtempSync(path.join(ROOT, be + '-'));
  fs.mkdirSync(path.join(dir, 'session-buffers'), { recursive: true });
  const st = store || createChannelStore({ dir: path.join(dir, 'channels') });
  const wid = 'w-' + be, frames = [], posts = [];
  const S = { backend: be, mode: 'chat', name: 'xray', host: null, socketPath: path.join(dir, 'cw-' + wid), _isStreaming: streaming, _turnStateSeen: true, _turnOpenedAt: streaming ? T_TURN : undefined, pty: { write: (f) => frames.push(JSON.parse(String(f))) }, ...session };
  if (be === 'claude') S.claudeSessionId = X; else S.backendSessionId = X;
  if (be !== 'claude') fs.writeFileSync(path.join(dir, 'session-buffers', wid + '.json'), JSON.stringify({ pid, startedAt: Date.now(), mode: 'chat', backend: be, threadId: X, caps: caps || (be === 'codex' ? { peerMessage: true, queueVerbs: ['remove', 'steer', 'steer-all'] } : { peerMessage: true, notificationSteer: false }) }));
  const money = { auth: 0, notes: [], releases: 0, returned: new Set() };   // notes: every noteSpend (a reservation names its frame); returned: reservations given back
  const deliver = mod.create({
    dataDir: dir, activeSessions: new Map([[wid, S]]), serverSetting: () => undefined, getHosts: () => null, getConvIndex: () => null, getAccounts: accounts ? () => accounts : null,
    peerMsg: { findPeer: (cid) => (be === 'claude' && cid === X ? { name: 'xray', socketPath: '/dev/null', pid: process.pid } : null), postToPeer: async (peer, text) => { posts.push(text); return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) },
    emitPeerCard: () => true,
    reservationState: guard ? (rid) => guard.reservationState(rid) : null,
    waitingReservations: guard && overCap ? () => guard.waitingReservations() : null,   // B-0a33 cure (c): the guard's waiting reservations (and overCap) — opt-in, as server.js wires it
    authorizeSpend: (req) => { money.auth++; if (guard) return guard.authorize(req); return { ok: true, identity: { key: 'slot-1', name: 'slot one' }, hold: 'h' + money.auth }; },
    noteSpend: (rec) => { money.notes.push({ reason: rec && rec.reason, identity: rec && rec.identity && rec.identity.key, reservation: (rec && rec.reservation) || null, carried: !!(rec && rec.carried), ended: !!(rec && rec.ended) }); if (rec && rec.reservation && !rec.carried && !rec.ended) money.returned.delete(rec.reservation); if (guard) guard.note(rec); }, releaseSpend: (rec) => { money.releases++; if (rec && rec.reservation) money.returned.add(rec.reservation); if (guard) guard.release(rec); },
    log: () => { },
  });
  let t = Date.parse('2026-11-11T19:00:00Z');
  const roster = [{ cid: A, name: 'alpha', groups: ['tg1'], reachability: null }, { cid: X, name: 'xray', groups: ['tg1'], reachability: null }];
  const eng = ge.create({ store: st, deliver, broadcast: () => { }, now: () => (t += 1000), roster: () => roster, groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } });
  const row = (gid, rec) => G.deliveryOf(eng.get(gid), rec, { log: [rec] }).find((x) => x.member === X) || null;
  const settle = (mode, ok = true) => deliver.settleRpcDelivery(X, { ok, mode });
  // charged = the units the guard holds: every stamp, minus the reservations given back (by their ids)
  return { dir, store: st, eng, deliver, S, frames, posts, money, row, settle, charged: () => money.notes.filter((n) => !n.carried && !(n.reservation && money.returned.has(n.reservation))).length, converted: () => money.notes.filter((n) => n.carried).length,
    units: () => new Set(money.notes.flatMap((n, i) => (n.carried || n.ended || (n.reservation && money.returned.has(n.reservation)) ? [] : [n.reservation || `#${i}`]))).size };   // …each counted once, however often it was told of (one that ended, one that waits again)
}
const settleTick = () => new Promise((r) => setImmediate(r));

console.log('① THE INCIDENT AT THE ENGINE — three --wake messages to an Antigravity conversation in a turn');
let W1, gid1, sent1 = [];
{
  W1 = world('antigravity');
  const s0 = await W1.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false });   // the pair, a quiet first message
  gid1 = s0.group.id;
  for (const text of ['are you there?', 'still waiting', 'please reply']) sent1.push(await W1.eng.post({ group: gid1, from: A, text, wake: true }));
  await settleTick();
  ok('① each --wake is answered QUEUED, never woke: the post\'s result lists the addressee under `queued` (with the turn it waits behind), `woke` is empty — 3 of 3',
    verdictOf(sent1.every((s) => s.ok && (s.woke || []).length === 0 && (s.queued || []).length === 1 && s.queued[0].member === X && s.queued[0].since === T_TURN)), JSON.stringify(sent1.map((s) => ({ woke: s.woke, queued: s.queued }))));
  const rows = sent1.map((s) => W1.row(gid1, s.message));
  ok('① …and each record reads «waiting for xray\'s current turn» (deliveryOf `queued`, since = the running turn\'s start), never «read by»',
    verdictOf(rows.every((r) => r && r.state === 'queued' && r.since === T_TURN)), JSON.stringify(rows));
  ok('① …the frames were written (the wrapper holds them), and each send TOOK ITS UNIT as a RESERVATION — a stamp named by its frame\'s id, counted like a spent turn (round 2: the owner\'s ceiling is never passed by queueing)', W1.frames.length === 3 && W1.money.auth === 3 && W1.money.notes.filter((n) => !n.carried).length === 3 && gateOf(W1.money.notes.every((n) => /^qw-/.test(n.reservation || ''))) && W1.charged() === 3, JSON.stringify(W1.money));
  // the wrapper's records: its queue grows (queue_changed), each frame answered «queued» (peer_result)
  for (let i = 0; i < 3; i++) { W1.deliver.noteQueueItems(X, Array.from({ length: i + 1 }, (_, k) => ({ id: 'q' + (k + 1) })), { fresh: true }); ok(`① the wrapper answers frame ${i + 1} «queued» ⇒ the settle says so; its reservation stands (no second unit)`, W1.settle('queued') === 'queued' && W1.charged() === 3 && W1.money.notes.filter((n) => !n.carried).length === 3); }
  ok('① …no hold is left open and nothing was given back: each hold BECAME its reservation', W1.money.releases === 0, JSON.stringify(W1.money));
  const rep = W1.eng.reportsForTurn(X);
  ok('① NO SECOND CARRIER: the addressee\'s next-turn report holds none of the three (they are in its wrapper\'s queue — a report would send them twice)',
    !sent1.some((s) => rep && rep.text && rep.text.includes(s.message.text)), rep && rep.text);
  ok('① the ladder keeps one entry per queued frame, each bound to its own queue item', W1.deliver.queuedEntries(X).length === 3);
}

console.log('② THE TURN ENDS — the wrapper drains one frame per turn; each is charged ONCE and read when its own turn starts');
{
  const drain = (left) => { W1.deliver.noteTurnEnded(X); W1.deliver.noteQueueItems(X, left.map((id) => ({ id })), { fresh: true }); W1.deliver.noteTurnStarted(X); };
  drain(['q2', 'q3']); await settleTick();
  let st = sent1.map((s) => W1.row(gid1, s.message).state);
  ok('② the first frame\'s turn starts ⇒ its record reads «read by» (the hand-over clock = that turn), the other two still wait for the current turn', st.join() === 'handed,queued,queued' && verdictOf(Number.isFinite(W1.row(gid1, sent1[0].message).at)), st.join());
  ok('② …the turn that carries it IS its reserved unit: nothing more is charged (3 units, the authorization\'s identity and reason)', W1.charged() === 3 && W1.money.notes.filter((n) => !n.carried).length === 3 && W1.money.notes[0].reason === 'peer-message' && W1.money.notes[0].identity === 'slot-1', JSON.stringify(W1.money.notes));
  drain(['q3']); drain([]); await settleTick();
  st = sent1.map((s) => W1.row(gid1, s.message).state);
  ok('② …each later turn carries the next: all three read, three units — one per turn that carried a message, each taken at its send', st.join() === 'handed,handed,handed' && W1.charged() === 3 && W1.money.notes.filter((n) => !n.carried).length === 3, JSON.stringify({ st, n: W1.charged() }));
  W1.deliver.noteTurnEnded(X); W1.deliver.noteTurnStarted(X);
  ok('② …a later turn charges nothing more, and the ladder holds nothing', W1.charged() === 3 && W1.deliver.queuedEntries(X).length === 0);
}

console.log('③ STOP HANDS THE THREE BACK — once each, never charged, then read at the next turn');
{
  const W = world('antigravity');
  const gid = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const sent = [];
  for (const text of ['one', 'two', 'three']) sent.push(await W.eng.post({ group: gid, from: A, text, wake: true }));
  for (let i = 0; i < 3; i++) { W.deliver.noteQueueItems(X, Array.from({ length: i + 1 }, (_, k) => ({ id: 's' + k })), { fresh: true }); W.settle('queued'); }
  // Stop: the wrapper empties its queue and hands each peer item back (peer_result ok:false + its words, mode-less)
  W.deliver.noteQueueItems(X, [], { fresh: true });
  const back = W.frames.map((f) => W.deliver.noteHandedBack(X, f.text, 'dropped by Stop before it was delivered'));
  await settleTick();
  ok('③ Stop: each of the three frames is recognised by its words and handed back (3 of 3)', verdictOf(back.every(Boolean)), JSON.stringify(back));
  ok('③ …each reservation RETURNED by its id (3 of 3) — no unit kept for a turn that never ran; the ledger holds them only as words for the next turn', W.charged() === 0 && W.money.returned.size === 3 && verdictOf(W.deliver.queuedEntries(X).every((e) => e.state === 'restashed')), JSON.stringify(W.money));
  ok('③ …the records say «waiting for xray\'s next turn» (the words ride the stash, master\'s road), never «read»', verdictOf(sent.every((s) => W.row(gid, s.message).state === 'waiting')));
  ok('③ …a second hand-back of the same words finds nothing (once)', W.deliver.noteHandedBack(X, W.frames[0].text) === false);
  W.deliver.noteTurnStarted(X); await settleTick();
  ok('③ a turn start alone reads nothing: the words are in the stash (three entries, once each, with the ref their drain answers)', gateOf(sent.every((s) => W.row(gid, s.message).state === 'waiting')) && W.deliver.stashEntries(X).length === 3 && verdictOf(W.deliver.stashEntries(X).every((e) => /^queued-wake:/.test(e.ref || ''))));
  W.deliver.drainStash(X); await settleTick();
  ok('③ the stash HANDS the three to a turn (its drain) ⇒ read, still charged nothing (the stash rode a turn somebody else paid for)', gateOf(sent.every((s) => W.row(gid, s.message).state === 'handed')) && W.charged() === 0 && W.deliver.queuedEntries(X).length === 0);
}

console.log('④ A HUB RESTART between the queue and the drain — the owed charge and the mark survive, the drain charges once');
{
  const W = world('antigravity');
  const gid = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const s = await W.eng.post({ group: gid, from: A, text: 'across a restart', wake: true });
  W.deliver.noteQueueItems(X, [{ id: 'r1' }], { fresh: true }); W.settle('queued');
  SW.storeWriter().flushSync();
  const held = JSON.parse(fs.readFileSync(path.join(W.dir, 'msg-queued.json'), 'utf8'));
  ok('④ the queued entry is on disk (msg-queued.json, through the store writer): its reservation, its words, its mark, its bound item', held.entries.length === 1 && held.entries[0].reserved === true && gateOf(/across a restart/.test(held.entries[0].text)) && gateOf(held.entries[0].mark) && held.entries[0].mark.gid === gid && held.entries[0].bind[0] === 'r1', JSON.stringify(held));
  // the new hub: the same data dir and store (the wrapper outlived the hub)
  const W2 = world('antigravity', { dataDir: W.dir, store: W.store });
  ok('④ the restarted hub holds the entry again', W2.deliver.queuedEntries(X).length === 1 && W2.row(gid, s.message).state === 'queued');
  W2.deliver.noteQueueItems(X, [], { fresh: true }); await settleTick();   // the first queue it reads: the item is gone (it ran while the hub was down)
  ok('④ …the first queue the new hub reads no longer holds the item ⇒ carried, read — and charged NOTHING more (its unit was reserved at the send, by the first hub)', W2.money.notes.filter((n) => !n.carried).length === 0 && W.charged() === 1 && W2.row(gid, s.message).state === 'handed' && W2.deliver.queuedEntries(X).length === 0, JSON.stringify({ w2: W2.money, w1: W.money }));
}

console.log('⑤ FAILS CLOSED — a frame the wrapper answers too late, or never, is never silently free');
{
  const W = world('antigravity');
  const gid = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  await W.eng.post({ group: gid, from: A, text: 'nobody answers this', wake: true });
  ok('⑤ the settle window passes with no answer, and «it waits» comes after it (B-698b: it is this frame\'s still) ⇒ nothing is given back by it; its reservation STANDS (counted — never a silent give-away)', W.deliver.settleRpcDelivery(X, { ok: true, mode: 'queued', now: Date.now() + 121 * 1000 }) === 'queued' && W.charged() === 1);
  ok('⑤ …and the entry is KEPT (law 2\'s bound speaks for it), nothing returned', W.deliver.queuedEntries(X).length === 1 && W.money.returned.size === 0);
  W.deliver.noteTurnEnded(X); W.deliver.noteTurnStarted(X); await settleTick();   // the running turn ends, the next starts (nothing bound: the oldest frame rides it)
  ok('⑤ …the next turn after the running one carries it ⇒ still ONE unit', W.charged() === 1 && W.money.notes.filter((n) => !n.carried).length === 1 && W.deliver.queuedEntries(X).length === 0, JSON.stringify(W.money));
}

console.log('⑥ CLAUDE in a turn (ruled 2026-11-12): the CLI takes the post INTO its running turn — true words, master\'s charge');
{
  const W = world('claude');
  const gid = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const s = await W.eng.post({ group: gid, from: A, text: 'join the turn', wake: true });
  ok('⑥ the wake is a wake, flagged `intoTurn` (the CLI says «handed into xray\'s running turn»), read, charged ONCE as on master',
    (s.woke || []).length === 1 && s.woke[0].intoTurn === true && !(s.queued || []).length && W.row(gid, s.message).state === 'handed' && W.charged() === 1, JSON.stringify({ woke: s.woke, n: W.charged() }));
  const W0 = world('claude', { streaming: false });
  const g0 = (await W0.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const s0 = await W0.eng.post({ group: g0, from: A, text: 'idle', wake: true });
  ok('⑥ …an IDLE claude: a plain wake (no intoTurn), charged once — master unchanged', s0.woke.length === 1 && !s0.woke[0].intoTurn && W0.charged() === 1);
}

console.log('⑦ THE INCIDENT, REAL PROCESSES — the agy wrapper over the fake agy\'s `stuck` turn, through the real acp-events consumer');
{
  const { spawn } = await import('node:child_process');
  const D = fs.mkdtempSync(path.join(ROOT, 'real-'));
  const BUF = path.join(D, 'session-buffers'); fs.mkdirSync(BUF, { recursive: true });
  const env0 = { ...process.env }; for (const k of Object.keys(env0)) if (/^VIBESPACE_|^ACP_WEBUI_|^AGY_|^CLAUDE_CODE_/.test(k)) delete env0[k];
  const CID = 'a9e7c0de-1111-4222-8333-0000deadbeef', WID = 'sess-77-1000';
  const kid = spawn(process.execPath, [path.join(REPO, 'data/bin/agy-wrapper.js'), path.join(BUF, WID + '.buf'), path.join(BUF, WID + '.json'), path.join(REPO, 'scripts/fixtures/antigravity-agy')], {
    env: { ...env0, HOME: D, AGY_WEBUI_CWD: D, AGY_WEBUI_BACKEND: 'antigravity', AGY_WEBUI_RESUME_ID: CID, AGY_WEBUI_AUTH_GRACE_MS: '400', AGY_STUB_LOG: path.join(D, 'stub.log') }, stdio: ['pipe', 'pipe', 'pipe'],
  });
  const until = async (pred, ms, what) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = pred(); if (v) return v; await new Promise((r) => setTimeout(r, 15)); } throw new Error('timeout: ' + what); };
  try {
    const frames = [];
    const S = { backend: 'antigravity', mode: 'chat', backendSessionId: null, claudeSessionId: null, name: 'verifier', host: null, buffer: '', sockName: null, socketPath: path.join(D, 'cw-' + WID), pty: { write: (s) => { frames.push(String(s)); kid.stdin.write(s); } } };
    const money = { auth: 0, notes: 0, ended: 0, releases: 0, returned: 0 };   // ended: a unit settled as counted (B-0ec4) — no second one
    const L = DELIVER.create({
      dataDir: D, activeSessions: new Map([[WID, S]]), serverSetting: () => undefined, getHosts: () => null, getConvIndex: () => null,
      peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }), postChannelEvent: async () => ({ ok: false }) }, emitPeerCard: () => true,
      authorizeSpend: () => { money.auth++; return { ok: true, identity: { key: 'slot-1', name: 's1' }, hold: 'h' + money.auth }; }, noteSpend: (rec) => { if (rec && rec.ended) money.ended++; else money.notes++; }, releaseSpend: (rec) => { money.releases++; if (rec && rec.reservation) money.returned++; }, log: () => { },
    });
    const C = require(path.join(REPO, 'src/server/stdout/acp-events.js')).create({ engine: { noteTurnEnd: () => { } }, noteHarnessModels: () => { }, deliverRef: L, permissionRulesRef: null });
    const noop = () => { };
    const log0 = console.log; console.log = (...a) => { const s = a.join(' '); if (!s.startsWith('[deliver]')) log0(...a); };
    C.attach(S, WID, { onData: (cb) => { kid.stdout.setEncoding('utf8'); kid.stdout.on('data', cb); } }, { feedLive: noop, broadcastToSession: noop, broadcastActiveSessions: noop, readSessionMeta: () => null, writeSessionMeta: noop, updateSessionTodos: noop });
    await until(() => S.backendSessionId === CID, 8000, 'the session adopted');
    const store = createChannelStore({ dir: path.join(D, 'channels') });
    const roster = [{ cid: A, name: 'alpha', groups: ['tg1'], reachability: null }, { cid: CID, name: 'verifier', groups: ['tg1'], reachability: null }];
    const eng = GE.create({ store, deliver: L, broadcast: () => { }, now: () => Date.now(), roster: () => roster, groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } });
    const gid = (await eng.sendToAgent({ from: A, to: CID, text: 'hello', wake: false })).group.id;
    // the person's prompt opens the turn that never ends: a run_command goes ACTIVE, nothing follows
    kid.stdin.write(JSON.stringify({ type: 'chat-input', text: 'run the driver (stuck)', msgId: 'u-stuck' }) + '\n');
    await until(() => S._isStreaming === true, 5000, 'the turn open');
    const sent = [];
    for (const text of ['12:02 are you alive?', '15:52 status?', '16:02 please answer']) sent.push(await eng.post({ group: gid, from: A, text, wake: true }));
    await until(() => L.queuedEntries(CID).filter((e) => e.state === 'queued').length === 3, 5000, 'three answered «queued» by the REAL wrapper');
    const rows = () => sent.map((s) => G.deliveryOf(eng.get(gid), s.message, { log: [s.message] }).find((x) => x.member === CID).state).join();
    ok('⑦ the three sends: «waiting for verifier\'s current turn» — queued, not woke; the rows `queued`; each unit RESERVED at the send (the incident said woke ×3, read ×3)',
      gateOf(sent.every((s) => !(s.woke || []).length && (s.queued || []).length === 1)) && rows() === 'queued,queued,queued' && money.notes === 3 && money.auth === 3, JSON.stringify({ rows: rows(), money }));
    await new Promise((r) => setTimeout(r, 300));
    ok('⑦ …the turn stays open (no result ever comes) and the three stay waiting — no mark, their three units held, no matter how long', S._isStreaming === true && rows() === 'queued,queued,queued' && money.notes === 3 && money.returned === 0);
    // B-0ec4: A FRAME ITS SENDER TAKES BACK, asked of the REAL wrapper — its «remove», the words it hands back, its answer
    const s4 = await eng.post({ group: gid, from: A, text: '16:05 never mind', wake: true });
    await until(() => L.queuedEntries(CID).filter((e) => e.state === 'queued').length === 4, 5000, 'a fourth answered «queued»');
    const tb = await eng.takeBack({ by: A, to: gid, ids: [s4.message.vendorId] });
    const row4 = G.deliveryOf(eng.get(gid), s4.message, { log: [s4.message] }).find((x) => x.member === CID);
    ok('⑦ B-0ec4: a fourth, taken back by its sender — the real wrapper removes it and says so ⇒ «taken-back»; the other three wait on, no word of it in the stash, its unit counted and never returned',
      tb.ok === true && tb.messages[0].of[0].state === 'taken-back' && row4.state === 'taken-back' && rows() === 'queued,queued,queued' && L.queuedEntries(CID).length === 3 && L.stashEntries(CID).length === 0 && money.notes === 4 && money.ended === 1 && money.returned === 0, JSON.stringify({ tb: tb.messages, row4, rows: rows(), money }));
    // Stop — the owner's door: the wrapper ends the turn, empties its queue and hands each peer item back
    kid.stdin.write(JSON.stringify({ type: 'interrupt' }) + '\n');
    await until(() => L.stashEntries(CID).length >= 3, 8000, 'the three re-stashed');
    await new Promise((r) => setTimeout(r, 150));
    const st = L.stashEntries(CID);
    ok('⑦ Stop hands the three over ONCE: three stash entries carrying their words (never a fourth), the three reservations RETURNED', st.length === 3 && gateOf(sent.every((s) => st.some((e) => String(e.text).includes(s.message.text)))) && money.returned === 3, JSON.stringify({ n: st.length, money }));
    ok('⑦ …the records now wait for the next turn (`waiting`), and the ladder holds them only as words for it', rows() === 'waiting,waiting,waiting' && verdictOf(L.queuedEntries(CID).every((e) => e.state === 'restashed')), rows());
    console.log = log0;
  } finally { try { kid.kill('SIGKILL'); } catch { } }
}

console.log('⑧ CODEX — the same law through its own records (peer_message_result, queue_changed)');
{
  const W = world('codex');
  const gid = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const s = await W.eng.post({ group: gid, from: A, text: 'queue me', wake: true });
  W.deliver.noteQueueItems(X, [{ id: 'peer-1-1' }], { fresh: true });
  ok('⑧ a --wake to codex in a turn: queued (thread/queue/add), «waiting for xray\'s current turn», its unit reserved', (s.queued || []).length === 1 && W.settle('queued') === 'queued' && W.row(gid, s.message).state === 'queued' && W.charged() === 1);
  W.deliver.noteTurnEnded(X); W.deliver.noteTurnStarted(X); W.deliver.noteQueueItems(X, [], { fresh: true }); await settleTick();   // codex: turn/started may precede the queue's republish
  ok('⑧ …its turn starts and the queue no longer holds it (either order) ⇒ read, still one unit', W.row(gid, s.message).state === 'handed' && W.charged() === 1 && W.money.notes.filter((n) => !n.carried).length === 1);
  const n = await W.deliver.deliverToConversation(X, 'job done', { kind: 'notification', spendReason: 'job-notification' });
  ok('⑧ a NOTIFICATION into a running codex turn still STEERS, free — master\'s cell, rowed for the owner (not this lane\'s)', gateOf(n.ok) && n.steered === true && !n.queued && W.settle('steered') === 'free');
}

console.log('⑨ WIRING — the consumers feed the ladder by PROPERTY ACCESS; the words reach the CLI, the window, zh / ja');
{
  const acp = read('src/server/stdout/acp-events.js'), cdx = read('src/server/stdout/codex-events.js');
  for (const [name, src] of [['acp-events', acp], ['codex-events', cdx]]) {
    ok(`⑨ ${name}: queue_changed → noteQueueItems, the turn's start → noteTurnStarted (+ _turnOpenedAt), its end → noteTurnEnded, a mode-less hand-back → noteHandedBack — each by property access on the lazy ref`,
      verdictOf(['deliverRef?.noteQueueItems?.(', 'deliverRef?.noteTurnStarted?.(', 'deliverRef?.noteTurnEnded?.(', 'deliverRef?.noteHandedBack?.(', 'session._turnOpenedAt = Date.now();'].every((n) => src.includes(n))));
  }
  const msg = read('data/bin/vibespace-msg');
  ok('⑨ vibespace-msg says a queued wake as waiting («waiting (not billed yet): xray\'s current turn (running since …)»), a claude one as «handed into …»; read\'s clause names the `queued` row',
    gateOf(/waiting \(not billed yet\): /.test(msg)) && gateOf(msg.includes('handed into ${[...into].map(')) && gateOf(msg.includes("wk.delivered === 'queued'")) && verdictOf(/x\.state === 'queued' \? `waiting for \$\{x\.name\}'s current turn/.test(msg)));
  const routes = read('src/agent-routes.js');
  ok('⑨ the send answer carries `queued` (name + since) and `intoTurn`; a read row carries `since`', gateOf(/queued: \(r\.queued \|\| \[\]\)\.map/.test(routes)) && gateOf(/intoTurn: msgNames\(/.test(routes)) && verdictOf(/since: d\.since/.test(routes)));
  // round 2 SMALL: the owner's toast and a channel receipt say the same truth (driven, not read)
  const CW = await import(path.join(REPO, 'src/lib/channel-words.js'));
  const toastQ = CW.wakeEchoText({ woke: [], queued: [{ member: X }] }), toastIn = CW.wakeEchoText({ woke: [{ member: X, intoTurn: true }] });
  ok('⑨ the owner\'s toast: a queued wake is «waiting behind a running turn — billed when a turn carries it» (never «woke nobody — no billed turn»); a claude hand-in is «handed into a running turn = 1 billed turn» (never «woke 1 agent»)',
    gateOf(/1 waiting behind a running turn — billed when a turn carries it/.test(toastQ)) && !/woke nobody/.test(toastQ) && gateOf(/1 handed into a running turn = 1 billed turn/.test(toastIn)) && !/woke 1 agent/.test(toastIn), JSON.stringify({ toastQ, toastIn }));
  const toastAsked = CW.wakeEchoText({ woke: [{ member: X }], refused: [{ member: X, refused: 'asking', parked: true }] });
  ok('⑨ …and a wake kept because the machine of its terminal is being asked what runs there says that, never «held by the wake pace» or «they get it next turn» (row B-8656)', gateOf(/1 wake\(s\) kept — sent once VibeSpace knows which conversation runs in that terminal now/.test(toastAsked)) && !/wake pace|next turn/.test(toastAsked), toastAsked);
  const toastLine = CW.wakeEchoText({ woke: [{ member: X }], refused: [{ member: X, refused: 'spend', parked: true }] });
  ok('⑨ …and one kept for its account says that and no pace either (B-54e3 c3a)', gateOf(/1 wake\(s\) kept — sent once a turn nobody typed can start on the agent's account/.test(toastLine)) && !/wake pace|next turn/.test(toastLine), toastLine);
  const CP = require(path.join(REPO, 'src/channel-policy.js'));
  const fate = CP.receiptFateOf({ receipt: true, draftedBy: { kind: 'agent', name: 'xray' }, receiptDelivery: { ok: true, at: Date.parse('2026-11-12T09:00:00Z'), woke: true, queued: true, lane: 'rpc-queue' } });
  ok('⑨ a channel receipt delivered into a queue reads «Queued for xray at 09:00 — it runs when its current turn ends», never «woken for it»', fate.queued === true && fate.woke === false && CP.receiptFateText(fate) === 'Queued for xray at 09:00 — it runs when its current turn ends', CP.receiptFateText(fate));
  const words = read('src/lib/channel-words.js');
  ok('⑨ the window words the `queued` row and counts it', gateOf(/case 'queued': return/.test(words)) && verdictOf(/'\{n\} waiting for a current turn'/.test(words)));
  for (const lang of ['zh', 'ja']) {
    const t = read(`src/lib/i18n-${lang}.js`);
    ok(`⑨ ${lang}: the three new strings are translated`, verdictOf(["\"Waiting for {name}'s current turn (running since {time})\"", "\"Waiting for {name}'s current turn\"", '"delivery::{n} waiting for a current turn"'].every((k) => t.includes(k))));
  }
}


console.log('⑪ THE CEILING (round 2 MUST) — the REAL spend guard at 3 an hour: queueing never takes a conversation past it');
const GUARD = require(path.join(REPO, 'src/server/spend-guard.js'));
const realGuard = (dir) => { const settings = { 'spend.unattendedPerIdentityHour': 3 }; return GUARD.create({ dataDir: dir, serverSetting: (k) => settings[k], identityOf: () => ({ key: 'slot-1', name: 'slot one' }), getUserTodos: () => null, log: () => { } }); };
const hourOf = (g) => ((g.snapshot().budget.identities || {})['slot-1'] || []).length;
{
  const dir = fs.mkdtempSync(path.join(ROOT, 'ceil-')); const guard = realGuard(dir);
  const W = world('antigravity', { dataDir: dir, guard });
  const gid = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const sent = [];
  for (let i = 0; i < 8; i++) { sent.push(await W.eng.post({ group: gid, from: A, text: 'm' + i, wake: true })); W.deliver.noteQueueItems(X, Array.from({ length: Math.min(i + 1, 3) }, (_, k) => ({ id: 'c' + k })), { fresh: true }); W.settle('queued'); }
  const shape = sent.map((s) => (s.queued || []).length ? 'Q' : (s.refused || []).length ? 'R' : '?').join('');
  ok('⑪ eight --wake sends to a conversation in a turn at cap 3: the first three QUEUED, sends 4 to 8 REFUSED at the send, by name (the hour cap) — frames written: 3', shape === 'QQQRRRRR' && W.frames.length === 3 && verdictOf(sent.slice(3).every((s) => /hour/.test(String((s.refused || [])[0] && s.refused[0].reason)))), JSON.stringify({ shape, frames: W.frames.length, r: sent[3].refused }));
  ok('⑪ …the hour reads 3 the moment they are queued (the reservations count like spent turns)', hourOf(guard) === 3, String(hourOf(guard)));
  for (const left of [['c1', 'c2'], ['c2'], []]) { W.deliver.noteTurnEnded(X); W.deliver.noteQueueItems(X, left.map((id) => ({ id })), { fresh: true }); W.deliver.noteTurnStarted(X); }
  await settleTick();
  ok('⑪ the turn ends and the wrapper runs the three: EXACTLY 3 turns, the hour still reads 3 (each carried turn is its own reserved unit)', hourOf(guard) === 3 && W.deliver.queuedEntries(X).length === 0, String(hourOf(guard)));
  const dir2 = fs.mkdtempSync(path.join(ROOT, 'ceil-stop-')); const g2 = realGuard(dir2);
  const W2 = world('antigravity', { dataDir: dir2, guard: g2 });
  const gid2 = (await W2.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  for (let i = 0; i < 3; i++) { await W2.eng.post({ group: gid2, from: A, text: 's' + i, wake: true }); W2.settle('queued'); }
  const before = hourOf(g2);
  W2.deliver.noteQueueItems(X, [], { fresh: true }); for (const f of W2.frames) W2.deliver.noteHandedBack(X, f.text, 'dropped by Stop');
  ok('⑪ Stop instead: 0 billed — the three reservations RETURNED (the hour 3 → 0)', before === 3 && hourOf(g2) === 0, JSON.stringify({ before, after: hourOf(g2) }));
}

console.log('⑫ AFTER A RESTART THE HUB ASKS (round 2, moderate 1) — an idle wrapper is asked for its queue; the answer settles the entry');
{
  const W = world('antigravity', { caps: { peerMessage: true, notificationSteer: false, queueResync: true } });
  const gid = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const s = await W.eng.post({ group: gid, from: A, text: 'carried while the hub was down', wake: true });
  W.deliver.noteQueueItems(X, [{ id: 'z1' }], { fresh: true }); W.settle('queued'); SW.storeWriter().flushSync();
  const W2 = world('antigravity', { dataDir: W.dir, store: W.store, streaming: false, caps: { peerMessage: true, notificationSteer: false, queueResync: true } });
  const asked = W2.deliver.noteAttached(W2.S);
  ok('⑫ the restarted hub ASKS the wrapper holding its frame for its queue (queue-resync, the verb its sidecar adverts)', asked === true && verdictOf(W2.frames.some((f) => f.type === 'queue-resync')), JSON.stringify(W2.frames));
  W2.deliver.noteQueueItems(X, [], { fresh: true }); await settleTick();   // the wrapper's answer: the item is gone (its turn ran while the hub was down)
  ok('⑫ …its answer settles the entry: carried, read, no second unit — never «waiting» for hours behind an idle wrapper', W2.row(gid, s.message).state === 'handed' && W2.deliver.queuedEntries(X).length === 0 && W2.money.notes.filter((n) => !n.carried).length === 0);
}

console.log('⑫b THE HUB WENT BETWEEN A MESSAGE AND ITS ANSWER (row B-5418) — the answer, heard by the next one, is that message\'s');
{
  // two frames written, answered by nobody before the hub went; `mine`: the next hub wrote one itself before it heard what was said meanwhile
  const HEARD = require(path.join(REPO, 'src/server/heard-marks.js')), after = async (answers, { mod = DELIVER, mine = false, live = false } = {}) => {
    const W = world('antigravity'), gid = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id, s = [];
    for (const text of ['the first', 'the second']) s.push(await W.eng.post({ group: gid, from: A, text, wake: true })); await settleTick(); SW.storeWriter().flushSync();
    const W2 = world('antigravity', { dataDir: W.dir, store: W.store, mod }), out = W2.deliver.queuedEntries(X).length; if (mine) s.push(await W2.eng.post({ group: gid, from: A, text: 'the third', wake: true }));
    const hear = () => answers.map(([mode, ok]) => W2.settle(mode, ok)), r = live ? hear() : HEARD.fromFile(W2.S, hear); W2.deliver.noteQueueItems(X, [], { fresh: true }); await settleTick();
    const c = (id) => W2.money.notes.filter((n) => n.carried && n.reservation === id).length; return { out, r, rows: s.map((x) => W2.row(gid, x.message).state), left: W2.deliver.queuedEntries(X).length, twice: W2.money.notes.some((n) => n.reservation && c(n.reservation) > 1) };
  };
  const both = await after([['turn'], ['turn']]), one = await after([['turn']]), live = await after([['turn'], ['turn']], { live: true }), mine = await after([['turn'], ['turn']], { mine: true }), back = await after([['undelivered', false]]);
  ok('⑫b both were taken while no hub ran: both are read, each counted once; of one answer the older one is', verdictOf(both.out === 2 && both.left === 0 && both.rows.join() === 'handed,handed' && !both.twice && one.left === 1 && one.rows[0] === 'handed' && one.rows[1] !== 'handed'), JSON.stringify({ both, one }));
  ok('⑫b …the same for an answer that comes live, and where the new hub had written one of its own before: that one still waits for its own answer', verdictOf(live.left === 0 && mine.left === 1 && mine.rows.slice(0, 2).join() === 'handed,handed' && mine.rows[2] !== 'handed'), JSON.stringify({ live, mine }));
  ok('⑫b …one that says «not taken» moves none by its place: that one is found by its words', back.left === 2, JSON.stringify(back));
  const CD = 'src/server/conversation-deliver.js', NO = mutantCopies('queued-wake-before', REPO).load(CD, editAnchor(read(CD), 'const [was] = queued.unansweredBefore(cid); if (was) return', 'const [was] = []; if (was) return', CD), 'nobody-waits'), red = await after([['turn'], ['turn']], { mod: NO });
  ok('⑫b RED CONTROL (who waited went with the hub): both stand as on their way, read by nobody', red.left === 2 && red.rows.every((x) => x !== 'handed'), JSON.stringify(red));
}

console.log('⑬ THE WRAPPER IS GONE (round 2, moderate 2) — the HUB hands its frames back to the next-turn road, once');
{
  const W = world('antigravity');
  const gid = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const s = await W.eng.post({ group: gid, from: A, text: 'held by a wrapper that dies', wake: true });
  W.deliver.noteQueueItems(X, [{ id: 'g1' }], { fresh: true }); W.settle('queued');
  const stopped = G.deliveryOf(W.eng.get(gid), s.message, { log: [s.message], liveness: () => ({ state: 'stopped' }) })[0];
  ok('⑬ a STOPPED addressee is checked before the queue: «waiting — xray is stopped», never «waiting for its current turn»', stopped.state === 'waiting' && stopped.stopped === true, JSON.stringify(stopped));
  const back = W.deliver.noteProcessGone(X);
  await settleTick();
  const st = W.deliver.stashEntries(X);
  ok('⑬ the wrapper\'s process is gone ⇒ the hub hands the frame back: ONE stash entry with its words, its reservation RETURNED, the row waits for the next turn', back.length === 1 && st.length === 1 && gateOf(/held by a wrapper that dies/.test(st[0].text)) && W.charged() === 0 && W.row(gid, s.message).state === 'waiting');
  ok('⑬ …a second notice of the same death hands nothing back twice', W.deliver.noteProcessGone(X).length === 0 && W.deliver.stashEntries(X).length === 1);
  W.deliver.drainStash(X); await settleTick();
  ok('⑬ …read only when the stash hands its words to a turn', W.row(gid, s.message).state === 'handed' && W.charged() === 0);
  // the panel's d4, as it happens: the conversation is killed and RESUMED by a NEW wrapper process (another pid in its sidecar)
  const Wk = world('antigravity');
  const gk = (await Wk.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const sk = await Wk.eng.post({ group: gk, from: A, text: 'queued, then killed', wake: true });
  Wk.deliver.noteQueueItems(X, [{ id: 'k1' }], { fresh: true }); Wk.settle('queued');   // the OLD process's last queue held it (seen by this hub)
  fs.writeFileSync(path.join(Wk.dir, 'session-buffers', 'w-antigravity.json'), JSON.stringify({ pid: noProcessPid(424242), startedAt: Date.now(), mode: 'chat', backend: 'antigravity', caps: { peerMessage: true, notificationSteer: false } }));
  Wk.deliver.noteTurnStarted(X); Wk.deliver.noteQueueItems(X, [{ id: 'q1-99999' }], { fresh: true }); Wk.deliver.noteTurnEnded(X); Wk.deliver.noteQueueItems(X, [], { fresh: true }); Wk.deliver.noteTurnStarted(X); await settleTick();
  ok('⑬ (the panel\'s d4) a RESUMED conversation (a new wrapper pid): the old process\'s last queue held the frame ⇒ KNOWN not run — handed back by the hub (one plain stash entry), its reservation returned; the new process\'s turns never carry it', Wk.row(gk, sk.message).state === 'waiting' && Wk.deliver.stashEntries(X).length === 1 && !Wk.deliver.stashEntries(X)[0].text.startsWith('(This may repeat') && Wk.charged() === 0, JSON.stringify({ row: Wk.row(gk, sk.message), n: Wk.charged() }));
}

console.log('⑬b THE BOOT ROADS (round 3, MUST 2) — the REAL guard: the hour never drops below the turns that ran; unknown counts as owed');
{
  const { spawnSync } = await import('node:child_process');
  const deadPid = spawnSync(process.execPath, ['-e', '']).pid;   // a process that has exited
  // (a) the wrapper RAN the frame while the hub was down, then exited: no queue seen, no process to ask ⇒ UNKNOWN
  {
    const dir = fs.mkdtempSync(path.join(ROOT, 'boot-a-')); const guard = realGuard(dir);
    const W = world('antigravity', { dataDir: dir, guard, pid: deadPid });
    const g = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
    await W.eng.post({ group: g, from: A, text: 'ran while the hub was down', wake: true }); W.settle('queued'); SW.storeWriter().flushSync();
    const W2 = world('antigravity', { dataDir: dir, store: W.store, guard, pid: deadPid }); W2.S.pty = null;   // restarted: its process is gone
    W2.deliver.sweepQueued(); await settleTick();
    const st = W2.deliver.stashEntries(X);
    ok('⑬b (a) the process ended while the hub was down and nothing tells whether the frame ran ⇒ the unit STAYS (the hour reads 1, never 0), the words ride the next turn ONCE, marked as a possible repeat', hourOf(guard) === 1 && st.length === 1 && verdictOf(st[0].text.startsWith('(This may repeat an earlier message.)')), JSON.stringify({ hour: hourOf(guard), st: st.map((e) => e.text.slice(0, 80)) }));
    W2.deliver.drainStash(X); await settleTick();
    ok('⑬b (a) …read when the stash hands it to a turn; the hour still 1 (that turn is the reserved unit)', hourOf(guard) === 1 && W2.deliver.queuedEntries(X).length === 0);
  }
  // (b) a carry not yet persisted at a kill, then the wrapper's death: the guard's CONVERTED mark says it ran
  {
    const dir = fs.mkdtempSync(path.join(ROOT, 'boot-b-')); const guard = realGuard(dir);
    const W = world('antigravity', { dataDir: dir, guard, pid: deadPid });
    const g = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
    await W.eng.post({ group: g, from: A, text: 'carried, killed, then the wrapper died', wake: true });
    W.deliver.noteQueueItems(X, [{ id: 'b1' }], { fresh: true }); W.settle('queued'); SW.storeWriter().flushSync();
    const stale = fs.readFileSync(path.join(dir, 'msg-queued.json'), 'utf8');
    W.deliver.noteTurnEnded(X); W.deliver.noteQueueItems(X, [], { fresh: true }); W.deliver.noteTurnStarted(X);   // carried (the guard marks it converted, on disk) …
    fs.writeFileSync(path.join(dir, 'msg-queued.json'), stale);   // … killed before the carry's own record landed
    const rid = JSON.parse(stale).entries[0].id;
    ok('⑬b (b) the carry CONVERTED the reservation in the guard (on disk before the carry\'s record) — a return of that id now returns nothing', guard.reservationState(rid) === 'converted' && guard.release({ reservation: rid }) === false && hourOf(guard) === 1);
    const W2 = world('antigravity', { dataDir: dir, store: W.store, guard, pid: deadPid }); W2.S.pty = null;
    W2.deliver.sweepQueued(); await settleTick();
    ok('⑬b (b) …the restarted hub reads the guard\'s word: CARRIED — no second copy of the words, the hour 1', W2.deliver.stashEntries(X).length === 0 && W2.deliver.queuedEntries(X).length === 0 && hourOf(guard) === 1);
  }
  // (c) a LIVE wrapper not yet attached at +60 s (a pipe session joins late; a re-attach backoff nulls the pty)
  {
    const dir = fs.mkdtempSync(path.join(ROOT, 'boot-c-')); const guard = realGuard(dir);
    const W = world('antigravity', { dataDir: dir, guard });   // the holder = a live pid (this process)
    const g = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
    await W.eng.post({ group: g, from: A, text: 'a live wrapper, not attached yet', wake: true }); W.settle('queued'); SW.storeWriter().flushSync();
    const W2 = world('antigravity', { dataDir: dir, store: W.store, guard }); W2.S.pty = null;
    W2.deliver.sweepQueued(); W2.deliver.noteTurnStarted(X); await settleTick();
    ok('⑬b (c) a live wrapper not yet attached keeps its frame and its unit: nothing handed back, nothing stashed, the hour 1 — «not attached yet» is not «gone»', W2.deliver.queuedEntries(X).length === 1 && W2.deliver.queuedEntries(X)[0].state === 'queued' && W2.deliver.stashEntries(X).length === 0 && hourOf(guard) === 1);
  }
  // a death the hub SAW with the frame still in that process's last queue ⇒ KNOWN: returned, delivered once (plain)
  {
    const dir = fs.mkdtempSync(path.join(ROOT, 'boot-d-')); const guard = realGuard(dir);
    const W = world('antigravity', { dataDir: dir, guard });
    const g = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
    await W.eng.post({ group: g, from: A, text: 'a death the hub saw', wake: true }); W.deliver.noteQueueItems(X, [{ id: 'd1' }], { fresh: true }); W.settle('queued');
    W.deliver.noteProcessGone(X); await settleTick();
    ok('⑬b a death the hub SAW, the frame still in the last queue that process published ⇒ known not run: the hour 1 → 0, one plain stash entry', hourOf(guard) === 0 && W.deliver.stashEntries(X).length === 1 && !W.deliver.stashEntries(X)[0].text.startsWith('(This may repeat'));
  }
}

console.log('⑬c THE KILL AND THE ARCHIVE ROADS (round 3, moderate 3) — at the act, never at the next boot');
{
  const wsh = read('src/ws-handler.js'), ge = read('src/server/groups-engine.js'), srv = read('server.js');
  ok('⑬c the ws kill road (it removes the session BEFORE its pty exits) hands the held frames back AT THE ACT; an archive drops them (groups-engine onConversationEnded → noteConversationEnded); server.js hands ws-handler the ladder',
    gateOf(/getDeliver\(\)\?\.noteProcessGone\?\.\(qc, 'the conversation was terminated'\)/.test(wsh)) && wsh.indexOf("noteProcessGone?.(qc, 'the conversation was terminated')") < wsh.indexOf('activeSessions.delete(data.sessionId);') && gateOf(/deliver\?\.noteConversationEnded\?\.\(cid, why\)/.test(ge)) && verdictOf(/getDeliver: \(\) => \{ try \{ return deliver; \} catch \{ return null; \} \},/.test(srv)));
  const dir = fs.mkdtempSync(path.join(ROOT, 'arch-')); const guard = realGuard(dir);
  const W = world('antigravity', { dataDir: dir, guard });
  const g = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  await W.eng.post({ group: g, from: A, text: 'in the queue at the archive', wake: true }); W.deliver.noteQueueItems(X, [{ id: 'ar1' }], { fresh: true }); W.settle('queued');
  await W.eng.post({ group: g, from: A, text: 'never seen in a queue', wake: true }); W.settle('queued');
  const before = hourOf(guard);
  const n = W.deliver.noteConversationEnded(X, 'archived'); SW.storeWriter().flushSync();
  const file = JSON.parse(fs.readFileSync(path.join(dir, 'msg-queued.json'), 'utf8'));
  ok('⑬c an ARCHIVE drops its held frames at the act (none left on disk): the one its last queue held is returned (known not run), the one never seen in a queue stays counted (unknown)', n === 2 && file.entries.length === 0 && before === 2 && hourOf(guard) === 1, JSON.stringify({ n, before, after: hourOf(guard), left: file.entries.length }));
}

console.log('⑭ A CRASH BETWEEN A CARRY AND ITS PERSIST (round 2, moderate 3) — one unit, never two (the guard is idempotent by the frame\'s id)');
{
  const dir = fs.mkdtempSync(path.join(ROOT, 'crash-')); const guard = realGuard(dir);
  const W = world('antigravity', { dataDir: dir, guard });
  const gid = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  await W.eng.post({ group: gid, from: A, text: 'carried, then a kill', wake: true });
  W.deliver.noteQueueItems(X, [{ id: 'k1' }], { fresh: true }); W.settle('queued'); SW.storeWriter().flushSync();
  const fileBefore = fs.readFileSync(path.join(dir, 'msg-queued.json'), 'utf8');
  W.deliver.noteTurnEnded(X); W.deliver.noteQueueItems(X, [], { fresh: true }); W.deliver.noteTurnStarted(X);   // carried …
  fs.writeFileSync(path.join(dir, 'msg-queued.json'), fileBefore);   // … and killed before the carry's persist: the file still holds it
  const W2 = world('antigravity', { dataDir: dir, store: W.store, guard });
  W2.deliver.noteQueueItems(X, [], { fresh: true }); await settleTick();   // the new hub carries it AGAIN
  const rid = JSON.parse(fileBefore).entries[0].id;
  guard.note({ reason: 'peer-message', identity: { key: 'slot-1', name: 'slot one' }, reservation: rid });   // even a second note for that id …
  ok('⑭ the entry carried twice across the kill is still ONE unit — the hour reads 1, the guard holds one stamp for its id', hourOf(guard) === 1, String(hourOf(guard)));
}

console.log('⑮ THE BOUND REFUSES AT THE SEND (round 2, moderate 4) — a money record is never forgotten');
{
  const W = world('antigravity');
  const QW = require(path.join(REPO, 'src/server/queued-wakes.js'));
  let refusedAt = null;
  for (let i = 0; i <= QW.PER_CONVERSATION_MAX; i++) {
    const r = await W.deliver.deliverToConversation(X, 'n' + i, { kind: 'peer', spendReason: 'peer-message' });
    if (!r.ok) { refusedAt = { i, r }; break; }
  }
  ok(`⑮ ${QW.PER_CONVERSATION_MAX} frames wait behind one running turn; the next is REFUSED at the send, by name (queued-full), no frame written, nothing dropped`,
    gateOf(refusedAt) && refusedAt.i === QW.PER_CONVERSATION_MAX && refusedAt.r.refused === 'queued-full' && gateOf(/bound is 50/.test(refusedAt.r.reason)) && W.frames.length === QW.PER_CONVERSATION_MAX && W.deliver.queuedEntries(X).length === QW.PER_CONVERSATION_MAX && W.charged() === QW.PER_CONVERSATION_MAX, JSON.stringify(refusedAt && refusedAt.r));
}

console.log('⑯ THE ONE PREDICATE (round 4, MUST 1) — a unit is returned only on evidence NEWER than every turn start the hub has seen');
{
  const QW = require(path.join(REPO, 'src/server/queued-wakes.js'));
  /** one frame queued behind a turn with the REAL guard; `after` = what the hub saw after the first listing; `exit` = the exit taken */
  async function road(after, exit) {
    const dir = fs.mkdtempSync(path.join(ROOT, 'pred-')); const guard = realGuard(dir);
    const W = world('antigravity', { dataDir: dir, guard });
    const g = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
    await W.eng.post({ group: g, from: A, text: 'one frame', wake: true });
    W.deliver.noteQueueItems(X, [{ id: 'q1' }], { fresh: after !== 'old-wrapper' }); W.settle('queued');
    if (after === 'U3') { W.deliver.noteTurnEnded(X); W.deliver.noteTurnStarted(X); }   // a turn started after the listing (it may carry q1); no listing since
    if (after === 'U3c') { W.deliver.noteTurnEnded(X); W.deliver.noteTurnStarted(X); W.deliver.noteQueueItems(X, [{ id: 'q1' }]); }   // codex: the CACHED queue re-published at the start (no fresh mark)
    if (after === 'person') { W.deliver.noteTurnEnded(X); W.deliver.noteTurnStarted(X); W.deliver.noteQueueItems(X, [{ id: 'q1' }], { fresh: true }); }   // the PERSON's turn started; the wrapper's listing read after it still holds q1
    if (after.startsWith('apart')) { W.deliver.noteQueueItems(X, [{ id: 'q1', waits: true }], { fresh: true }); W.deliver.noteTurnEnded(X); W.deliver.noteTurnStarted(X); W.deliver.noteQueueItems(X, [{ id: 'q1', waits: after === 'apart' }]); }   // B-b79a: it waits with its wrapper, a turn began for another message; `apart-out`: its own start went out
    const h0 = hourOf(guard);
    if (exit === 'gone') W.deliver.noteProcessGone(X);
    if (exit === 'kill') W.deliver.noteProcessGone(X, 'the conversation was terminated');   // the ws kill road, at the act (U3k)
    if (exit === 'holder') { fs.writeFileSync(path.join(dir, 'session-buffers', 'w-antigravity.json'), JSON.stringify({ pid: noProcessPid(424242), startedAt: Date.now(), mode: 'chat', backend: 'antigravity', caps: { peerMessage: true, notificationSteer: false } })); W.deliver.noteQueueItems(X, [], { fresh: true }); }   // a NEW process states its queue
    if (exit === 'dropped') W.deliver.noteConversationEnded(X, 'archived');
    if (exit === 'back' || exit === 'maybe') W.deliver.noteHandedBack(X, W.frames[0].text, 'its wrapper gave it back', exit === 'maybe');
    await settleTick();
    return { h0, hour: hourOf(guard), stash: W.deliver.stashEntries(X).map((e) => (e.text.startsWith(QW.REPEAT_HEAD) ? 'marked' : 'plain')), left: W.deliver.queuedEntries(X).filter((e) => e.state !== 'restashed').length };   // live entries left (a marked one waits restashed for its drain)
  }
  const same = (r, want) => r.h0 === 1 && r.hour === want.hour && JSON.stringify(r.stash) === JSON.stringify(want.stash) && r.left === 0;
  for (const after of ['U3', 'U3c']) {
    for (const exit of ['gone', 'kill', 'holder']) {
      const r = await road(after, exit);
      ok(`⑯ ${after} (${after === 'U3' ? 'a turn start after the listing, nothing listed since' : 'the cached queue re-published at the start'}) → ${exit === 'gone' ? 'the process gone' : exit === 'kill' ? 'Terminate (U3k)' : 'a new holder'}: UNKNOWN — the hour stays 1, the words once, MARKED`, verdictOf(same(r, { hour: 1, stash: ['marked'] })), JSON.stringify(r));
    }
    const d = await road(after, 'dropped');
    ok(`⑯ ${after} → the conversation dropped (archive): the unit STAYS counted (the hour 1)`, verdictOf(same(d, { hour: 1, stash: [] })), JSON.stringify(d));
  }
  const old = await road('old-wrapper', 'gone');
  ok('⑯ an OLD wrapper\'s listing (no fresh mark) is no evidence: its process gone ⇒ unknown — the hour 1, marked', verdictOf(same(old, { hour: 1, stash: ['marked'] })), JSON.stringify(old));
  for (const exit of ['gone', 'holder']) {
    const r = await road('fresh', exit);
    ok(`⑯ a FRESH listing, no turn start since → ${exit === 'gone' ? 'the process gone' : 'a new holder'}: KNOWN not run — returned (the hour 1 → 0), one PLAIN copy`, verdictOf(same(r, { hour: 0, stash: ['plain'] })), JSON.stringify(r));
  }
  const fd = await road('fresh', 'dropped');
  ok('⑯ a FRESH listing, no turn start since → dropped: returned (the hour 0)', verdictOf(same(fd, { hour: 0, stash: [] })), JSON.stringify(fd));
  // what a frame queued behind a turn the PERSON started gets
  for (const exit of ['gone', 'holder', 'dropped']) {
    const r = await road('person', exit);
    ok(`⑯ a frame still queued behind a turn the PERSON started, the wrapper's listing read AFTER that start still holding it → ${exit}: known not run — returned (the hour 0)${exit === 'dropped' ? '' : ', one plain copy'}`, verdictOf(same(r, { hour: 0, stash: exit === 'dropped' ? [] : ['plain'] })), JSON.stringify(r));
  }
  // B-b79a: a message that waits with its wrapper is in no queue but the wrapper's own, which says so, and says so no more before its start goes out
  for (const exit of ['gone', 'kill', 'holder', 'dropped']) {
    const r = await road('apart', exit), out = await road('apart-out', exit);
    ok(`⑯ a frame that waits with its own wrapper, a turn begun since for another message, no list read → ${exit}: known not run — returned (the hour 0)${exit === 'dropped' ? '' : ', one plain copy'}; CONTROL (its start had gone out): unknown, the hour stays 1`, same(r, { hour: 0, stash: exit === 'dropped' ? [] : ['plain'] }) && same(out, { hour: 1, stash: exit === 'dropped' ? [] : ['marked'] }), JSON.stringify([r, out]));
  }
  const back = await road('fresh', 'back'), maybe = await road('fresh', 'maybe');
  ok('⑯ its wrapper gives it back and cannot tell whether it ran (B-b79a, `maybe`): unknown, the hour stays 1, the words marked; CONTROL (it can tell: it did not run): the hour 0, one plain copy', same(maybe, { hour: 1, stash: ['marked'] }) && same(back, { hour: 0, stash: ['plain'] }), JSON.stringify([maybe, back]));
  const ps = await road('U3', 'gone');
  ok('⑯ …and with no listing read after the person\'s start (the U3 shape): kept and marked, never returned', verdictOf(same(ps, { hour: 1, stash: ['marked'] })), JSON.stringify(ps));
  // ONE predicate: every exit that returns a unit reads knownNotRun — no exit carries its own copy of the test
  const qsrc = read('src/server/queued-wakes.js');
  const exits = ['function noteHolder(', 'function dropConversation(', 'function handBackGone('].map((h) => { const i = qsrc.indexOf(h); const j = qsrc.indexOf('\n  }\n', i); return qsrc.slice(i, j); });
  ok('⑯ ONE predicate: the three exits (a new holder, the conversation dropped, the process gone) each read knownNotRun(e); none tests the mirror itself', gateOf(exits.every((b) => /knownNotRun\(e\)/.test(b) && !/m\.ids\.has/.test(b))) && (qsrc.match(/m\.idsFresh === true && m\.idsSeq > m\.startSeq/g) || []).length === 1, JSON.stringify(exits.map((b) => b.slice(0, 60))));
  // B-f3d9 W4 (主开发 r14074): agy's record carries its wait's facts beside the fresh mark (`waitsFor: wait`) — the pin reads the line as it is
  const cw = read('data/bin/codex-chat-wrapper.js'), aw = read('data/bin/agy-wrapper.js');
  ok('⑯ the fresh mark: codex marks only a complete thread/queue/list read (never the cached re-publish at the turn start); agy marks its own queue as it is; the consumers pass it',
    gateOf(/publishQueue\(items, \{ fresh: listed\.complete === true \}\)/.test(cw)) && (cw.match(/publishQueue\([^)]*fresh:/g) || []).length === 1 && gateOf(/emitTaskEvent\('queue_changed', \{ items, turn_id: meta\.activeTurnId \|\| null, verbs: QUEUE_VERBS_SERVED, mode_from: MODE_FROM, \.\.\.\(fresh \? \{ fresh: true \} : \{\}\), \.\.\.\(Number\.isFinite\(meta\.queueReadAt\) \? \{ read: true \} : \{\}\) \}\)/.test(cw)) && (cw.match(/fresh: true/g) || []).length === 1 && gateOf(/record\('queue_changed', \{ items, turn_id: meta\.activePromptId \|\| null, verbs: QUEUE_VERBS, fresh: true, waitsFor: wait, mode_from: WAITS\.modeFrom \}\)/.test(aw))
    && gateOf(/noteQueueItems\?\.\(session\.backendSessionId, msg\.items, \{ fresh: msg\.fresh === true \}\)/.test(read('src/server/stdout/acp-events.js'))) && verdictOf(/noteQueueItems\?\.\(qc, payload\.items, \{ fresh: payload\.fresh === true, read: payload\.read === true, keeps: true, session \}\)/.test(read('src/server/stdout/codex-events.js'))));
  {   // B-b79a: …and the REAL reader of the Codex wrapper's records hands on whether it is known that the words did not run
    const CE = 'src/server/stdout/codex-events.js', any = new Proxy({}, { get: () => () => { } }), given = { type: 'peer_message_result', ok: false, reason: 'no answer', text: 'a job ended', kind: 'notification' };
    const told = (CEm) => { const backs = []; let feed = null; CEm.create({ engine: any, deliverRef: new Proxy({}, { get: (_, k) => (k === 'noteHandedBack' ? (...a) => { backs.push(a.slice(1)); return true; } : () => undefined) }), permissionRulesRef: null })
      .attach({ backend: 'codex', backendSessionId: 'th-back', mode: 'chat' }, 'w-back', { onData: (cb) => { feed = cb; }, onExit() { }, write() { } }, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } });
      for (const payload of [given, { ...given, maybe: true }, { ...given, mode: 'undelivered' }]) feed(JSON.stringify({ timestamp: new Date().toISOString(), type: 'event_msg', payload }) + '\n'); return JSON.stringify(backs); };
    // …a notice, which no ledger holds: the hand-over its frame names hears of it, and where none is named its words wait again themselves
    const kept = (CEm) => { const got = []; let feed = null; CEm.create({ engine: any, deliverRef: new Proxy({}, { get: (_, k) => (k === 'noteHandedBack' ? () => false : k === 'restoreFrame' ? (_cid, _text, m) => { got.push(m.maybe); return 0; } : k === 'stashFor' ? (_cid, e) => { got.push(e.text, e.held || null); } : () => undefined) }), permissionRulesRef: null })
      .attach({ backend: 'codex', backendSessionId: 'th-back', mode: 'chat' }, 'w-kept', { onData: (cb) => { feed = cb; }, onExit() { }, write() { } }, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } });
      for (const payload of [given, { ...given, maybe: true }]) feed(JSON.stringify({ timestamp: new Date().toISOString(), type: 'event_msg', payload }) + '\n'); return JSON.stringify(got); };
    const HELD = { kind: 'not-reachable', maybeDelivered: true, unanswered: true }, MARKED = `...(maybe ? { held: { kind: 'not-reachable', maybeDelivered: true, unanswered: true } } : {}) `, asIs = kept(require(path.join(REPO, CE))), unmarked = kept(mutantCopies('queued-wake-unmarked', REPO).load(CE, editAnchor(read(CE), MARKED, '', CE), 'unmarked')), untold = kept(mutantCopies('queued-wake-untold', REPO).load(CE, editAnchor(read(CE), 'fromName: msg.payload.fromName || null, maybe })', 'fromName: msg.payload.fromName || null })', CE), 'untold'));
    ok('⑯ …a notice stands in no ledger: one that may have gone in waits again marked as one that was sent and not answered, and the hand-over it names hears that too; REDS (either not said): as if it had not gone in', asIs === JSON.stringify([false, 'a job ended', null, true, 'a job ended', HELD]) && unmarked === JSON.stringify([false, 'a job ended', null, true, 'a job ended', null]) && untold === JSON.stringify([null, 'a job ended', null, null, 'a job ended', HELD]), JSON.stringify({ asIs, unmarked, untold }));
    const real = told(require(path.join(REPO, CE))), red = told(mutantCopies('queued-wake-maybe', REPO).load(CE, editAnchor(read(CE), ' || null, maybe, msg.payload.mode', ' || null, undefined, msg.payload.mode', CE), 'no-maybe'));
    ok('⑯ words the codex wrapper gives back reach the ladder with whether it is known that they did not run (`maybe`), and with whether this is their frame\'s own answer (B-6b6b: its mode); RED (`maybe` not handed on): the first two alike', real === JSON.stringify([['a job ended', 'no answer', false, false], ['a job ended', 'no answer', true, false], ['a job ended', 'no answer', false, true]]) && red === JSON.stringify([['a job ended', 'no answer', null, false], ['a job ended', 'no answer', null, false], ['a job ended', 'no answer', null, true]]), JSON.stringify({ real, red }));
  }
  // the codex record census knows the new field: an undeclared one becomes an «unknown_fields» card IN THE TRANSCRIPT (the
  // round-4 heavy claim caught it — test-codex-p2-wrapper «no queue message ever enters the transcript»)
  {
    const CMM = require(path.join(REPO, 'src/codex-message-manager.js')); const Mgr = CMM.CodexMessageManager || CMM;
    const m = new Mgr('qw-fresh');
    m.processLive({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'queue_changed', items: [], turn_id: 't1', verbs: ['remove'], fresh: true } });
    ok('⑯ a codex queue_changed carrying `fresh: true` is session state only — no «unknown_fields» card enters the transcript (src/record-shape.js declares the field)', m.messages.length === 0 && m.queueState().length === 0, JSON.stringify(m.messages.map((x) => x.content)));
  }
}

console.log('⑰ THE GUARD BEFORE A MARKED COPY (round 4, small) — a frame the guard knows RAN gets no second copy when its process ends with the hub up');
{
  const dir = fs.mkdtempSync(path.join(ROOT, 'conv-up-')); const guard = realGuard(dir);
  const W = world('antigravity', { dataDir: dir, guard });
  const g = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  await W.eng.post({ group: g, from: A, text: 'carried, its record lost', wake: true });
  W.deliver.noteQueueItems(X, [{ id: 'u1' }], { fresh: true }); W.settle('queued'); SW.storeWriter().flushSync();
  const stale = fs.readFileSync(path.join(dir, 'msg-queued.json'), 'utf8');
  W.deliver.noteTurnEnded(X); W.deliver.noteQueueItems(X, [], { fresh: true }); W.deliver.noteTurnStarted(X);   // carried: converted in the guard
  fs.writeFileSync(path.join(dir, 'msg-queued.json'), stale);   // the carry's own record never landed
  const W2 = world('antigravity', { dataDir: dir, store: W.store, guard }); W2.S.pty = null;   // the wrapper alive (this pid): kept at boot
  W2.deliver.sweepQueued(); await settleTick();
  const kept = W2.deliver.queuedEntries(X).length;
  W2.deliver.noteProcessGone(X); await settleTick();   // then it dies with the hub up (U10)
  ok('⑰ (U10) converted, kept at boot, then its process ends with the hub up: the guard\'s word decides — carried, NO stash copy, the hour 1', kept === 1 && W2.deliver.stashEntries(X).length === 0 && W2.deliver.queuedEntries(X).length === 0 && hourOf(guard) === 1, JSON.stringify({ kept, stash: W2.deliver.stashEntries(X).length, hour: hourOf(guard) }));
  const QW = require(path.join(REPO, 'src/server/queued-wakes.js'));
  ok('⑰ the repeat mark is short and true on every road: «(This may repeat an earlier message.)» — no «while VibeSpace was restarting»', QW.REPEAT_HEAD === '(This may repeat an earlier message.)\n' && QW.REPEAT_HEAD.length < 40);
}

console.log('⑱ A DRAIN NEVER STAMPS; A LIVE CARRY ALWAYS COUNTS (round 4, moderate 4) — the REAL guard');
{
  const { spawnSync } = await import('node:child_process');
  const deadPid = spawnSync(process.execPath, ['-e', '']).pid;
  const REAL_NOW = Date.now; let skew = 0;
  Date.now = () => REAL_NOW() + skew;
  try {
    // U12: a kept (unknown) reservation whose marked repeat drains 25 h later — its stamp aged out; the drain rides the person's turn
    const dir = fs.mkdtempSync(path.join(ROOT, 'u12-')); const guard = realGuard(dir);
    const W = world('antigravity', { dataDir: dir, guard, pid: deadPid });
    const g = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
    await W.eng.post({ group: g, from: A, text: 'kept, drained a day later', wake: true }); W.settle('queued'); SW.storeWriter().flushSync();
    const W2 = world('antigravity', { dataDir: dir, store: W.store, guard, pid: deadPid }); W2.S.pty = null;
    W2.deliver.sweepQueued(); await settleTick();
    const atSweep = hourOf(guard);
    skew = 25 * 3600e3;
    guard.authorize({ reason: 'auto-resume', identity: { key: 'slot-1', name: 'slot one' }, hold: false });   // any read prunes: the stamp is gone
    const notesBefore = W2.money.notes.length;
    W2.deliver.drainStash(X); await settleTick();
    const stamps = ((guard.snapshot().budget.identities || {})['slot-1'] || []).length;
    ok('⑱ (U12) a marked repeat whose reservation aged out drains 25 h later on somebody else\'s turn: 0 stamps added (the drain converts a stamp still there, never adds one)', atSweep === 1 && stamps === 0 && W2.money.notes.length === notesBefore + 1 && W2.money.notes[notesBefore].carried === true, JSON.stringify({ atSweep, stamps, notes: W2.money.notes.slice(notesBefore) }));
    skew = 0;
    // M7f: a LIVE carry whose stamp is gone (the guard file lost) — the unattended turn that runs it is counted once, now
    const dir3 = fs.mkdtempSync(path.join(ROOT, 'm7f-')); const g3 = realGuard(dir3);
    const W3 = world('antigravity', { dataDir: dir3, guard: g3 });
    const gg = (await W3.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
    await W3.eng.post({ group: gg, from: A, text: 'queued, the guard file lost', wake: true }); W3.deliver.noteQueueItems(X, [{ id: 'f1' }], { fresh: true }); W3.settle('queued');
    SW.storeWriter().flushSync();
    fs.rmSync(path.join(dir3, 'spend-budget.json'), { force: true });
    const g4 = realGuard(dir3);   // a fresh guard: no stamp for the frame
    const W4 = world('antigravity', { dataDir: dir3, store: W3.store, guard: g4 });
    W4.deliver.noteQueueItems(X, [{ id: 'f1' }], { fresh: true });
    const before = hourOf(g4);
    W4.deliver.noteTurnEnded(X); W4.deliver.noteQueueItems(X, [], { fresh: true }); W4.deliver.noteTurnStarted(X); await settleTick();   // a LIVE carry
    const st = (g4.snapshot().budget.identities['slot-1'] || []);
    ok('⑱ (M7f) a LIVE carry of a frame whose stamp is gone adds exactly 1 (stamped converted, counted in the window it runs in); a second note of that id adds nothing', before === 0 && st.length === 1 && st[0].conv === true && (g4.note({ reason: 'peer-message', identity: { key: 'slot-1', name: 'slot one' }, reservation: st[0].rid, carried: true }), hourOf(g4) === 1), JSON.stringify({ before, st }));
  } finally { Date.now = REAL_NOW; }
  // A2: the reservation was never recorded (the guard threw at the send) — the live carry still counts the turn, once
  {
    const dirA = fs.mkdtempSync(path.join(ROOT, 'a2-')); const gA = realGuard(dirA);
    const QWm = require(path.join(REPO, 'src/server/queued-wakes.js'));
    let first = true; const calls = [];
    const Q = QWm.create({ dataDir: dirA, writer: { dirty() { } }, noteSpend: (r) => { calls.push(r); if (first) { first = false; throw new Error('the guard file is unwritable'); } return gA.note(r); } });
    const e = Q.noteWritten(X, { charged: { reason: 'peer-message', identity: { key: 'slot-1', name: 'slot one' } }, text: 'never reserved' });
    Q.answer(e.id, { ok: true, mode: 'queued' }); Q.noteQueue(X, [{ id: 'a2' }], undefined, { fresh: true });
    Q.noteTurnEnded(X); Q.noteQueue(X, [], undefined, { fresh: true }); Q.noteTurnStarted(X);
    ok('⑱ (A2) a frame whose reservation was never recorded (the guard threw at the send) is counted ONCE by its live carry — the hour 0 → 1, converted', e.reserved === false && calls.length === 2 && calls[1].carried === true && calls[1].drain === false && hourOf(gA) === 1, JSON.stringify({ calls: calls.map((c) => ({ carried: !!c.carried, drain: !!c.drain })), hour: hourOf(gA) }));
  }
}

console.log('⑲ AN ENTRY THAT LEAVES IS SAID IN ITS ROW (round 4, moderate 5) — evicted, aged out: «not delivered — send it again»');
{
  // the panel's (evict): 40 queued, Stop hands all back, the stash keeps 30 — 30 handed, 10 «not delivered»
  const dir = fs.mkdtempSync(path.join(ROOT, 'evict-')); const guard = GUARD.create({ dataDir: dir, serverSetting: (k) => ({ 'spend.unattendedPerIdentityHour': 200 })[k], identityOf: () => ({ key: 'slot-1', name: 'slot one' }), getUserTodos: () => null, log: () => { } });
  const W = world('antigravity', { dataDir: dir, guard });
  const gid = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const sent = [];
  for (let i = 0; i < 40; i++) { sent.push(await W.eng.post({ group: gid, from: A, text: 'busy ' + i, wake: true })); W.deliver.noteQueueItems(X, Array.from({ length: i + 1 }, (_, k) => ({ id: 'e' + k })), { fresh: true }); W.settle('queued'); }
  W.deliver.noteQueueItems(X, [], { fresh: true });
  for (const f of W.frames) W.deliver.noteHandedBack(X, f.text, 'dropped by Stop');
  W.deliver.noteTurnEnded(X); await settleTick();
  W.deliver.noteTurnStarted(X); W.deliver.drainStash(X); await settleTick(); await settleTick();
  const rows = {}; for (const s of sent) { const r = W.row(gid, s.message); const k = r.state + (r.why ? ':' + r.why : ''); rows[k] = (rows[k] || 0) + 1; }
  ok('⑲ (evict) 40 queued, all handed back by Stop, the stash keeps 30: 30 rows «handed», 10 rows «not delivered» (why: dropped) — never «waiting» for good; the hour 0', rows.handed === 30 && rows['undeliverable:dropped'] === 10 && hourOf(guard) === 0 && W.deliver.queuedEntries(X).length === 0, JSON.stringify(rows));
  const CW = await import(path.join(REPO, 'src/lib/channel-words.js'));
  const dropRow = { ...G.deliveryOf(W.eng.get(gid), sent[0].message, { log: [sent[0].message] }).find((x) => x.member === X), name: 'xray' };
  const said = CW.deliveryRowText(dropRow, { t: (k, p) => k.replace(/\{(\w+)\}/g, (_, n) => String(p[n])) });
  const cli = read('data/bin/vibespace-msg');
  ok('⑲ …what the sender reads says so: «not delivered — the copy for xray was dropped before a turn read it; send it again» (vibespace-msg and the window\'s words)', gateOf(/x\.why === 'dropped' \? `not delivered — the copy for \$\{x\.name\} was dropped before a turn read it; send it again`/.test(cli)) && gateOf(/Not delivered — the copy for \{name\} was dropped before a turn read it; send it again/.test(read('src/lib/channel-words.js'))) && said === 'Not delivered — the copy for xray was dropped before a turn read it; send it again', String(said));
  // U14: 32 handed back, the stash keeps 30 — 2 «not delivered»
  const W5 = world('antigravity');
  const g5 = (await W5.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const s5 = [];
  for (let i = 0; i < 32; i++) { s5.push(await W5.eng.post({ group: g5, from: A, text: 'busy ' + i, wake: true })); W5.deliver.noteQueueItems(X, Array.from({ length: i + 1 }, (_, k) => ({ id: 'e' + k })), { fresh: true }); W5.settle('queued'); }
  W5.deliver.noteQueueItems(X, [], { fresh: true });
  for (const f of W5.frames) W5.deliver.noteHandedBack(X, f.text, 'dropped by Stop');
  W5.deliver.noteTurnEnded(X); W5.deliver.noteTurnStarted(X); W5.deliver.drainStash(X); await settleTick(); await settleTick();
  const r5 = {}; for (const s of s5) { const r = W5.row(g5, s.message); const k = r.state + (r.why ? ':' + r.why : ''); r5[k] = (r5[k] || 0) + 1; }
  ok('⑲ (U14) 32 handed back, the stash keeps 30: 30 «handed», the oldest 2 «not delivered»', r5.handed === 30 && r5['undeliverable:dropped'] === 2 && W5.row(g5, s5[0].message).state === 'undeliverable' && W5.row(g5, s5[1].message).state === 'undeliverable', JSON.stringify(r5));
  // aged out at load (a restashed entry, a live one) and in a running hub
  const W6 = world('antigravity');
  const g6 = (await W6.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const a6 = await W6.eng.post({ group: g6, from: A, text: 'handed back, never drained', wake: true }); W6.deliver.noteQueueItems(X, [{ id: 'a1' }], { fresh: true }); W6.settle('queued');
  const b6 = await W6.eng.post({ group: g6, from: A, text: 'kept, its wrapper never back', wake: true }); W6.settle('queued');
  W6.deliver.noteQueueItems(X, [{ id: 'a1' }, { id: 'b1' }], { fresh: true });
  W6.deliver.noteHandedBack(X, W6.frames[0].text, 'dropped by Stop'); await settleTick(); SW.storeWriter().flushSync();
  const f6 = path.join(W6.dir, 'msg-queued.json'); const j6 = JSON.parse(fs.readFileSync(f6, 'utf8'));
  for (const e of j6.entries) { e.at -= 8 * 24 * 3600e3; if (e.backAt) e.backAt -= 8 * 24 * 3600e3; }
  fs.writeFileSync(f6, JSON.stringify(j6));
  const stashFile = fs.readFileSync(path.join(W6.dir, 'msg-stash.json'), 'utf8');
  const W7 = world('antigravity', { dataDir: W6.dir, store: W6.store }); await settleTick(); await settleTick();
  const ra = W7.row(g6, a6.message), rb = W7.row(g6, b6.message);
  ok('⑲ aged out AT LOAD (8 days): the LIVE entry leaves, its row «not delivered» (why: dropped); the handed-back one whose words still wait in the stash STAYS — «waiting for the next turn» is true (it leaves at their drain or eviction)', j6.entries.map((e) => e.state).sort().join() === 'queued,restashed' && W7.deliver.queuedEntries(X).map((e) => e.state).join() === 'restashed' && ra.state === 'waiting' && rb.state === 'undeliverable' && rb.why === 'dropped', JSON.stringify({ states: j6.entries.map((e) => e.state), ra, rb }));
  const d8 = fs.mkdtempSync(path.join(ROOT, 'age-gone-'));
  fs.mkdirSync(path.join(d8, 'session-buffers'), { recursive: true });
  fs.writeFileSync(path.join(d8, 'msg-queued.json'), JSON.stringify(j6));
  const st8 = JSON.parse(stashFile); for (const k of Object.keys(st8)) st8[k] = st8[k].filter((e) => !String(e && e.ref || '').startsWith('queued-wake:'));
  fs.writeFileSync(path.join(d8, 'msg-stash.json'), JSON.stringify(st8));   // the words are gone (the stash file lost them)
  const W8 = world('antigravity', { dataDir: d8, store: W6.store }); await settleTick(); await settleTick();
  const ra8 = W8.row(g6, a6.message);
  ok('⑲ …and once its words are GONE from the stash, the handed-back entry ages out at load too: its row «not delivered» (why: dropped)', W8.deliver.queuedEntries(X).length === 0 && ra8.state === 'undeliverable' && ra8.why === 'dropped', JSON.stringify({ ra8 }));
  const QW = require(path.join(REPO, 'src/server/queued-wakes.js'));
  let t = 1000; const said8 = [];
  const Q = QW.create({ dataDir: fs.mkdtempSync(path.join(ROOT, 'age-run-')), now: () => t, writer: { dirty: () => { } } });
  Q.onDropped((cid, e, x) => said8.push(x.why));
  Q.noteWritten(X, { text: 'kept for ever?' });
  t += QW.LIVE_MAX_AGE_MS + 1;
  ok('⑲ in a RUNNING hub (U13: kept at boot, its wrapper never back): the entry leaves by age at the next read, send or turn start — said («aged out»); the ladder checks hourly', Q.entriesFor(X).length === 0 && said8.join() === 'aged out' && verdictOf(/const ageTick = \(\) => \{ try \{ queued\.ageOut\(\); \}/.test(read('src/server/conversation-deliver.js'))), JSON.stringify(said8));
}

console.log('⑳ THE FOUR STATES A BOOT CAN FIND (round 4, moderate 3) — the entry with / without its carry record × the stamp with / without its converted mark; none returns a unit that may have run');
{
  const { spawnSync } = await import('node:child_process');
  const deadPid = spawnSync(process.execPath, ['-e', '']).pid;
  const QW = require(path.join(REPO, 'src/server/queued-wakes.js'));
  // one frame queued (the files BEFORE its carry), then carried (the files AFTER) — the holder's process then gone
  const dir = fs.mkdtempSync(path.join(ROOT, 'four-')); const guard = realGuard(dir);
  const W = world('antigravity', { dataDir: dir, guard, pid: deadPid });
  await W.deliver.deliverToConversation(X, 'the frame of the four states', { kind: 'peer', spendReason: 'peer-message' });
  W.deliver.noteQueueItems(X, [{ id: 'f4' }], { fresh: true }); W.settle('queued'); SW.storeWriter().flushSync(); guard.flush();
  const entryHeld = fs.readFileSync(path.join(dir, 'msg-queued.json'), 'utf8'), stampReserved = fs.readFileSync(path.join(dir, 'spend-budget.json'), 'utf8');
  W.deliver.noteTurnEnded(X); W.deliver.noteQueueItems(X, [], { fresh: true }); W.deliver.noteTurnStarted(X); SW.storeWriter().flushSync(); guard.flush();
  const entryCarried = fs.readFileSync(path.join(dir, 'msg-queued.json'), 'utf8'), stampConverted = fs.readFileSync(path.join(dir, 'spend-budget.json'), 'utf8');
  const emptyBudget = JSON.stringify({ v: 1, budget: { v: 1, identities: {}, instance: [], notices: {}, attended: [] } });
  async function boot(entryFile, budgetFile) {
    const d = fs.mkdtempSync(path.join(ROOT, 'four-b-'));
    fs.writeFileSync(path.join(d, 'msg-queued.json'), entryFile); fs.writeFileSync(path.join(d, 'spend-budget.json'), budgetFile);
    const g = realGuard(d); const B = world('antigravity', { dataDir: d, guard: g, pid: deadPid }); B.S.pty = null;
    B.deliver.sweepQueued(); await settleTick();
    const st = B.deliver.stashEntries(X).map((e) => (e.text.startsWith(QW.REPEAT_HEAD) ? 'marked' : 'plain'));
    const r = { hour: hourOf(g), stash: st, held: B.deliver.queuedEntries(X).length };
    B.deliver.drainStash(X); await settleTick();
    r.hourAfterDrain = hourOf(g);
    return r;
  }
  const rows = {
    'entry held, stamp reserved': await boot(entryHeld, stampReserved),
    'entry held, stamp converted': await boot(entryHeld, stampConverted),
    'entry carried, stamp reserved': await boot(entryCarried, stampReserved),
    'entry carried, stamp converted': await boot(entryCarried, stampConverted),
    'entry held, stamp lost (the kill window)': await boot(entryHeld, emptyBudget),
  };
  const R = (k) => rows[k];
  ok('⑳ entry HELD × stamp RESERVED (killed before the carry, or the carry\'s records both lost): unknown — the unit STAYS (hour 1), the words once, MARKED; the drain adds nothing', R('entry held, stamp reserved').hour === 1 && JSON.stringify(R('entry held, stamp reserved').stash) === '["marked"]' && R('entry held, stamp reserved').hourAfterDrain === 1, JSON.stringify(R('entry held, stamp reserved')));
  ok('⑳ entry HELD × stamp CONVERTED (the guard\'s write landed, the carry record did not): carried — no copy, the unit kept (hour 1)', R('entry held, stamp converted').hour === 1 && R('entry held, stamp converted').stash.length === 0 && R('entry held, stamp converted').held === 0, JSON.stringify(R('entry held, stamp converted')));
  ok('⑳ entry CARRIED × stamp RESERVED (the carry record landed, the conversion did not): nothing held — the stamp stays counted as promised until it ages out (hour 1), never returned', R('entry carried, stamp reserved').hour === 1 && R('entry carried, stamp reserved').stash.length === 0 && R('entry carried, stamp reserved').held === 0, JSON.stringify(R('entry carried, stamp reserved')));
  ok('⑳ entry CARRIED × stamp CONVERTED: done — one unit (hour 1)', R('entry carried, stamp converted').hour === 1 && R('entry carried, stamp converted').stash.length === 0 && R('entry carried, stamp converted').held === 0, JSON.stringify(R('entry carried, stamp converted')));
  ok('⑳ (named) the stamp LOST — a kill inside the guard\'s 500 ms debounce, the loss the release has for every spend: the words once, marked; the drain adds nothing (hour 0) — bounded by the spends of that one window', R('entry held, stamp lost (the kill window)').hour === 0 && JSON.stringify(R('entry held, stamp lost (the kill window)').stash) === '["marked"]' && R('entry held, stamp lost (the kill window)').hourAfterDrain === 0, JSON.stringify(R('entry held, stamp lost (the kill window)')));
}

console.log('㉑ AN ENTRY BINDS ITS OWN FRAME (follow-up 2026-11-13: a person\'s line or another peer\'s frame listed first is not it)');
{
  const QW = require(path.join(REPO, 'src/server/queued-wakes.js'));
  const S = JSON.stringify;
  const mk = () => { const dir = fs.mkdtempSync(path.join(ROOT, 'qw-bind-')); const spend = []; const q = QW.create({ dataDir: dir, writer: { dirty() { } }, noteSpend: (r) => spend.push(['note', r.carried ? 'carried' : 'reserve']), releaseSpend: () => spend.push(['release']), log: () => { } }); const ev = []; q.onCarried((cid, e, x) => ev.push(['carried', e.id, x.how])); q.onHandedBack((cid, e, x) => ev.push(['back', e.id])); return { q, ev, spend }; };   // the public entry carries its id, never its words
  const CID = 'conv-bind', PID = '4242';
  const start = () => { const w = mk(); w.q.noteTurnStarted(CID); w.q.noteQueue(CID, [], PID, { fresh: true }); return w; };
  const state = (w) => w.q.entriesFor(CID).map((e) => e.state);
  // A — the person's line queued in the same round trip (codex / agy state its kind): the peer frame binds the PEER item
  { const w = start(); const e = w.q.noteWritten(CID, { charged: { reason: 'peer-message' }, text: 'P', fromName: 'alpha', holder: PID });
    w.q.noteQueue(CID, [{ id: 'p', kind: 'peer', from: 'alpha' }, { id: 'h', kind: 'user' }], PID, { fresh: true }); w.q.answer(e.id, { mode: 'queued' });
    w.q.noteTurnEnded(CID); w.q.noteQueue(CID, [{ id: 'p', kind: 'peer', from: 'alpha' }], PID, { fresh: true }); w.q.noteTurnStarted(CID);   // the person's ⚡: h ran, p still queued
    ok('㉑ A: the person\'s line h listed beside the peer frame p, h run first (⚡): the entry is STILL QUEUED — never «read» while its frame waits', S(state(w)) === S(['queued']) && !w.ev.some((x) => x[0] === 'carried'), JSON.stringify({ st: state(w), ev: w.ev })); }
  // B — no kind stated (an older listing), FIFO: p written first, h after; p runs, h still queued, then a kill
  { const w = start(); const e = w.q.noteWritten(CID, { charged: { reason: 'peer-message' }, text: 'P', holder: PID });
    w.q.noteQueue(CID, [{ id: 'p' }, { id: 'h' }], PID, { fresh: true }); w.q.answer(e.id, { mode: 'queued' });
    w.q.noteTurnEnded(CID); w.q.noteTurnStarted(CID); w.q.noteQueue(CID, [{ id: 'h' }], PID, { fresh: true });
    const stash = []; w.q.handBackGone(CID, (pe, x) => stash.push(x.text), 'the conversation was terminated');
    ok('㉑ B: no kind in the listing — the EARLIEST unseen item is the frame (queue order = write order): p ran ⇒ carried; the kill hands NOTHING back (never sent twice)', gateOf(w.ev.some((x) => x[0] === 'carried' && x[1] === e.id)) && stash.length === 0, JSON.stringify({ ev: w.ev, stash })); }
  // C — two frames of ONE sender in one round trip: FIFO, p1 runs; then a kill
  { const w = start(); const e1 = w.q.noteWritten(CID, { charged: { reason: 'peer-message' }, text: 'P1', fromName: 'alpha', holder: PID }); const e2 = w.q.noteWritten(CID, { charged: { reason: 'peer-message' }, text: 'P2', fromName: 'alpha', holder: PID });
    w.q.answer(e1.id, { mode: 'queued' }); w.q.answer(e2.id, { mode: 'queued' });
    w.q.noteQueue(CID, [{ id: 'p1', kind: 'peer', from: 'alpha' }, { id: 'p2', kind: 'peer', from: 'alpha' }], PID, { fresh: true });
    w.q.noteTurnEnded(CID); w.q.noteTurnStarted(CID); w.q.noteQueue(CID, [{ id: 'p2', kind: 'peer', from: 'alpha' }], PID, { fresh: true });
    const carried = w.ev.filter((x) => x[0] === 'carried').map((x) => x[1]);
    const stash = []; w.q.handBackGone(CID, (pe, x) => stash.push(x.text), 'the conversation was terminated');
    ok('㉑ C: two frames of one sender — p1 ran ⇒ P1 carried (read), P2 still waits; the kill hands back P2 ONLY (P1 never re-sent, P2 never lost while marked read)', S(carried) === S([e1.id]) && S(stash) === S(['P2']), JSON.stringify({ carried, stash })); }
  // D — two SENDERS: beta's frame listed before alpha's — each entry binds its own sender's item
  { const w = start(); const ea = w.q.noteWritten(CID, { charged: { reason: 'peer-message' }, text: 'A1', fromName: 'alpha', holder: PID }); const eb = w.q.noteWritten(CID, { charged: { reason: 'peer-message' }, text: 'B1', fromName: 'beta', holder: PID });
    w.q.answer(ea.id, { mode: 'queued' }); w.q.answer(eb.id, { mode: 'queued' });
    w.q.noteQueue(CID, [{ id: 'qb', kind: 'peer', from: 'beta' }, { id: 'qa', kind: 'peer', from: 'alpha' }], PID, { fresh: true });
    w.q.noteTurnEnded(CID); w.q.noteTurnStarted(CID); w.q.noteQueue(CID, [{ id: 'qa', kind: 'peer', from: 'alpha' }], PID, { fresh: true });   // beta's ran first
    const carried = w.ev.filter((x) => x[0] === 'carried').map((x) => x[1]);
    ok('㉑ D: two senders, beta\'s frame listed (and run) first — B1 is carried, A1 still waits: each entry is bound by its sender, never by «newest»', S(carried) === S([eb.id]) && S(w.q.entriesFor(CID).map((x) => [x.id, x.state])) === S([[ea.id, 'queued']]), JSON.stringify({ carried, st: state(w) })); }
  // E — THE SCENE THE KIND DECIDES (the readers' person-first scene, 2026-11-13): the person's line reaches the wrapper
  //     just BEFORE the hub's peer frame, in one chunk — both unseen at the frame's write, the person's listed FIRST (agy
  //     lists a person's line with no `from`); the person's ⚡ runs it, the frame still waits. «Earliest» alone would bind
  //     the person's line; only the listing's kind keeps it off.
  { const w = start(); const e = w.q.noteWritten(CID, { charged: { reason: 'peer-message' }, text: 'P', fromName: 'alpha', holder: PID });
    w.q.noteQueue(CID, [{ id: 'h', kind: 'user', from: null }, { id: 'p', kind: 'peer', from: 'alpha' }], PID, { fresh: true }); w.q.answer(e.id, { mode: 'queued' });
    w.q.noteTurnEnded(CID); w.q.noteTurnStarted(CID); w.q.noteQueue(CID, [{ id: 'p', kind: 'peer', from: 'alpha' }], PID, { fresh: true });   // h ran (⚡), p waits
    const stash = []; w.q.handBackGone(CID, (pe, x) => stash.push(x.text), 'the conversation was terminated');
    ok('㉑ E: the person\'s line h listed BEFORE the peer frame p (both unseen at the write), h run first (⚡): the entry is NOT carried while p waits, and the kill hands P back (its unit returned, never lost while marked read)', !w.ev.some((x) => x[0] === 'carried') && S(stash) === S(['P']), JSON.stringify({ ev: w.ev, stash })); }
  // E′ — the same with a wrapper's own nudge / retry (kind 'system', agy and acp list it) listed first: not a peer frame either
  { const w = start(); const e = w.q.noteWritten(CID, { charged: { reason: 'peer-message' }, text: 'P', fromName: 'alpha', holder: PID });
    w.q.noteQueue(CID, [{ id: 's', kind: 'system', from: null }, { id: 'p', kind: 'peer', from: 'alpha' }], PID, { fresh: true }); w.q.answer(e.id, { mode: 'queued' });
    w.q.noteTurnEnded(CID); w.q.noteTurnStarted(CID); w.q.noteQueue(CID, [{ id: 'p', kind: 'peer', from: 'alpha' }], PID, { fresh: true });   // the nudge ran, p waits
    ok('㉑ E′: a wrapper nudge s (kind \'system\') listed BEFORE the peer frame p, s run first: the entry is NOT carried while p waits', !w.ev.some((x) => x[0] === 'carried') && S(state(w)) === S(['queued']), JSON.stringify({ ev: w.ev, st: state(w) })); }
  ok('㉑ the module binds by what the listing says an item IS, and takes the earliest (never `fresh[fresh.length - 1]`)', gateOf(/e\.bind = \[fresh\[0\]\];/.test(read('src/server/queued-wakes.js'))) && !/fresh\[fresh\.length - 1\]/.test(read('src/server/queued-wakes.js')) && verdictOf(/it\.kind && it\.kind !== 'peer'/.test(read('src/server/queued-wakes.js'))));
}

console.log('㉒ AN UNREAD msg-queued.json IS NEVER WRITTEN OVER (B-e3fe) — what it holds is the record until it reads again or is removed');
// THE ROW: the file was there and could not be read (torn, an I/O error, another shape) ⇒ the reconcile held off, but the
// first persist() wrote this process's { v:2, entries } over it — the frames it held (their words, their reservations) gone
const T22 = Date.parse('2026-11-19T03:00:00Z');
const TORN_QW = '{ "v": 2, "entries": [{ "id": "old-1", "cid": "conv-u", "state": "queued"';   // torn mid-write: unparsable
const OLD_QW = JSON.stringify({ v: 2, entries: [{ id: 'old-1', cid: 'conv-u', state: 'queued', at: T22 - 60e3, kind: 'peer', text: 'the old frame', digest: 'd-old', bind: ['q-old'], reserved: true, holder: '4141' }] });
// one hub's queued-wakes over a file it reads through `disk.now` (text; null = removed; 'EIO' = a read error); every write recorded
const mkUnread = (mod, onDisk) => {
  let clock = T22;
  const w = { disk: { now: onDisk }, writes: [], reads: 0, logs: [], adv: (ms) => { clock += ms; } };
  w.q = mod.create({ dataDir: fs.mkdtempSync(path.join(ROOT, 'qw-unread-')), now: () => clock, writer: { dirty: (file, o) => w.writes.push(o.produce()) },
    readFile: () => { w.reads++; if (w.disk.now === null) throw Object.assign(new Error('ENOENT: no such file'), { code: 'ENOENT' }); if (w.disk.now === 'EIO') throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return w.disk.now; },
    noteSpend: () => { }, releaseSpend: () => { }, log: (...a) => w.logs.push(a.join(' ')) });
  return w;
};
const unreadFrame = (w, text) => { const e = w.q.noteWritten('conv-u', { charged: { reason: 'peer-message' }, text, holder: '4242' }); w.q.answer(e.id, { mode: 'queued' }); return e; };
const lastWrite = (w) => (w.writes.length ? JSON.parse(w.writes[w.writes.length - 1]) : null);
{
  const QW = require(path.join(REPO, 'src/server/queued-wakes.js'));
  const S = JSON.stringify;
  // A — torn at boot: a frame is written and answered (two persists) — nothing is written; said once
  const a = mkUnread(QW, TORN_QW); const a1 = unreadFrame(a, 'new words 1'); unreadFrame(a, 'new words 2');
  ok('㉒ A: msg-queued.json torn at boot, two frames written and answered (four persists) — NOTHING is written over it, and the journal says so once',
    a.writes.length === 0 && a.logs.filter((l) => l.includes('is not written while it cannot be read')).length === 1 && a.q.entriesFor('conv-u').length === 2, S({ writes: a.writes.length, logs: a.logs }));
  // B — the re-read is bounded: inside UNREAD_RECHECK_MS no read; after it, still torn ⇒ still no write
  const readsAtBoot = a.reads; a.adv(30e3); unreadFrame(a, 'new words 3'); const readsIn = a.reads;
  a.adv(QW.UNREAD_RECHECK_MS); unreadFrame(a, 'new words 4');
  ok('㉒ B: the file is read again at most once a UNREAD_RECHECK_MS (60 s): none 30 s after the failure, one after 90 s — still torn, still not written',
    QW.UNREAD_RECHECK_MS === 60e3 && readsAtBoot === 1 && readsIn === 1 && a.reads === 2 && a.writes.length === 0, S({ readsAtBoot, readsIn, reads: a.reads, writes: a.writes.length }));
  // B′ — a clock that steps back never lengthens the wait: the next write reads the file again at once
  { const b = mkUnread(QW, TORN_QW); b.adv(-3600e3); unreadFrame(b, 'back');
    ok('㉒ B′: the clock steps back an hour after the failure — the next write reads the file again at once (still torn: still not written), never an hour more of waiting',
      b.reads === 2 && b.writes.length === 0, S({ reads: b.reads, writes: b.writes.length })); }
  // C — repaired: it reads again ⇒ what it holds joins this process's entries, and the writes resume with BOTH
  a.disk.now = OLD_QW; a.adv(QW.UNREAD_RECHECK_MS); unreadFrame(a, 'new words 5');
  const c = lastWrite(a), cIds = c ? c.entries.map((e) => e.id) : [];
  ok('㉒ C: the file repaired — at the next write past the bound it reads again: its frame (old-1, its words) and this process\'s five are written together; the journal says it reads again',
    a.writes.length > 0 && gateOf(cIds.includes('old-1')) && gateOf(cIds.includes(a1.id)) && cIds.length === 6 && c.entries.find((e) => e.id === 'old-1').text === 'the old frame' && gateOf(a.q.entriesFor('conv-u').some((e) => e.id === 'old-1')) && verdictOf(a.logs.some((l) => l.includes('reads again'))), S({ cIds, n: a.writes.length }));
  // D — an I/O error at boot, then the owner removes the file ⇒ the writes resume with this process's entries only
  const d = mkUnread(QW, 'EIO'); unreadFrame(d, 'd1'); const dHeld = d.writes.length;
  d.disk.now = null; d.adv(QW.UNREAD_RECHECK_MS); unreadFrame(d, 'd2');
  const dw = lastWrite(d);
  ok('㉒ D: a read error at boot ⇒ not written; the file then removed ⇒ the next write past the bound writes this process\'s two frames (the count starts over from what it holds)',
    dHeld === 0 && !!dw && dw.entries.length === 2 && verdictOf(d.logs.some((l) => l.includes('was removed'))), S({ dHeld, dw }));
  // E — JSON that is no record (another build's shape, a stray value) is unread too — never an empty record to write over
  const e1 = mkUnread(QW, S({ v: 3, items: [{ id: 'x' }] })); unreadFrame(e1, 'e1');
  const e2 = mkUnread(QW, 'null'); unreadFrame(e2, 'e2');
  ok('㉒ E: a file of another shape ({ v:3, items }) or a bare null reads as UNREAD — neither is written over', e1.writes.length === 0 && e2.writes.length === 0, S({ e1: e1.writes, e2: e2.writes }));
  // F — a file that reads is written at once (the guard never holds a readable record), its frame kept beside the new one
  const f = mkUnread(QW, OLD_QW); unreadFrame(f, 'f1'); const fw = lastWrite(f);
  ok('㉒ F: a readable file is written at once, its frame kept beside the new one — the guard holds only what could not be read', !!fw && fw.entries.length === 2 && gateOf(fw.entries.some((x) => x.id === 'old-1')) && f.reads === 1, S({ fw }));
  ok('㉒ persist() asks stillUnread() before every write, and the boot and the re-read share ONE reader (readHeld)',
    gateOf(/function persist\(\) \{\n    if \(stillUnread\(\)\) \{/.test(read('src/server/queued-wakes.js'))) && read('src/server/queued-wakes.js').split('readHeld()').length === 3);
}

console.log('㉓ THE HOLD IS SAID, WITH ITS DOOR (B-e3fe follow-up, 主开发 04:02Z) — ONE For-you item while the file cannot be read; «Set it aside»');
{
  const QW = require(path.join(REPO, 'src/server/queued-wakes.js'));
  const QF = require(path.join(REPO, 'src/server/queued-file-for-you.js'));
  const FA = require(path.join(REPO, 'src/foryou-actions.js'));
  const S = JSON.stringify;
  // a For-you store that records what a producer files and resolves (the store's own add / setStatus / forSession shape)
  const store = () => { const items = []; return { items, add: (key, it) => { const ex = items.find((x) => x.key === key && x.itemKey && x.itemKey === it.itemKey && x.status === 'open'); if (ex) return { id: ex.id }; const x = { id: 'ut' + (items.length + 1), key, status: 'open', ...it }; items.push(x); return { id: x.id }; }, setStatus: (id, st) => { const x = items.find((y) => y.id === id); if (x) x.status = st; }, forSession: (keys) => items.filter((x) => keys.includes(x.key)) }; };
  // one hub: the REAL queued-wakes over a REAL data dir (its default reader), the REAL producer wired to it as jobs-wiring does
  const hub = (mod = QW, qf = QF, onDisk = TORN_QW, { ut: ut0 = null, rename = null } = {}) => {
    const dir = fs.mkdtempSync(path.join(ROOT, 'qw-hold-')); if (onDisk != null) fs.writeFileSync(path.join(dir, 'msg-queued.json'), onDisk);
    let clock = T22; const writes = [];
    const q = mod.create({ dataDir: dir, now: () => clock, writer: { dirty: (f, o) => writes.push(o.produce()) }, noteSpend: () => { }, releaseSpend: () => { }, log: () => { }, ...(rename ? { rename } : {}) });
    const ut = ut0 || store(), deliver = { queuedFileState: () => q.fileState(), onQueuedFileState: (fn) => q.onFileState(fn), queuedSetAside: () => q.setAside() };
    qf.create({ getUserTodos: () => ut, deliver, log: () => { } });
    return { dir, q, ut, writes, adv: (ms) => { clock += ms; }, open: () => ut.items.filter((x) => x.status === 'open') };
  };
  // an EARLIER RUN's open item already in the store (the store outlives a restart)
  const earlier = () => { const u = store(); u.add('queued-wakes', { origin: 'server', kind: 'action', sessionName: 'Agent messages', text: 'x', action: { type: 'queued-file-unread' }, itemKey: 'queued-file-unread' }); return u; };
  // A — the boot finds it torn: ONE item, «This machine», naming the file, with the door's type; nothing written
  const a = hub(); unreadFrame(a, 'held words');
  const it = a.open()[0];
  ok('㉓ A: msg-queued.json torn at boot ⇒ ONE For-you item (origin server, head «Agent messages», high) naming data/msg-queued.json, action queued-file-unread — and nothing written',
    a.open().length === 1 && it.origin === 'server' && it.sessionName === 'Agent messages' && it.urgency === 'high' && it.action.type === 'queued-file-unread' && it.i18n.text.key === QF.TEXT && it.i18n.text.params.file === 'data/msg-queued.json' && a.writes.length === 0 && FA.FORYOU_HEADS['Agent messages'] === 'Agent messages', S({ it, writes: a.writes.length }));
  // B — the person's «Set it aside»: the file RENAMED beside it (its bytes kept), the writes resume, the item resolves itself
  const r = await a.q.setAside();
  const aside = fs.readdirSync(a.dir).filter((f) => f.startsWith('msg-queued.json.unreadable-'));
  const last = a.writes.length ? JSON.parse(a.writes[a.writes.length - 1]) : null;
  ok('㉓ B: «Set it aside» renames the torn file beside it (its bytes kept — nothing deleted), the record is written again with this process\'s frame, and the item resolves itself',
    gateOf(r.ok) && r.state === 'pass' && aside.length === 1 && fs.readFileSync(path.join(a.dir, aside[0]), 'utf8') === TORN_QW && !fs.existsSync(path.join(a.dir, 'msg-queued.json')) && !!last && last.entries.length === 1 && a.open().length === 0 && a.q.fileState().unread === false, S({ r, aside, n: a.writes.length, open: a.open().length }));
  // C — a press after the file was repaired (inside the re-read bound): it reads once more FIRST — the file joins, nothing moves
  const c = hub(); fs.writeFileSync(path.join(c.dir, 'msg-queued.json'), OLD_QW); c.adv(5e3);
  const rc = await c.q.setAside();
  ok('㉓ C: the file repaired a moment before the press — the press reads it once more first: «nothing to set aside», no file moved, its frame joined, the item resolved',
    gateOf(rc.ok) && rc.state === 'none' && fs.readdirSync(c.dir).filter((f) => f.includes('.unreadable-')).length === 0 && gateOf(c.q.entriesFor('conv-u').some((e) => e.id === 'old-1')) && c.open().length === 0, S({ rc, open: c.open().length }));
  // D — a readable file (or none): no item at all
  const d = hub(QW, QF, OLD_QW), d0 = hub(QW, QF, null);
  ok('㉓ D: a readable file, or none at all ⇒ no item (the door is only for a file that cannot be read)', d.ut.items.length === 0 && d0.ut.items.length === 0 && (await d.q.setAside()).state === 'none', S({ d: d.ut.items.length, d0: d0.ut.items.length }));
  // E — the door is declared by the registry row (the model never branches on the type), its words in zh and ja; the route is a person's press
  const row = FA.ROW_OF['queued-file-unread'], jw = read('src/server/jobs-wiring.js');
  const { dictEntries } = await import('./i18n-extract.mjs');
  const ZH = new Map([...dictEntries(read('src/lib/i18n-zh.js'))].map((e) => [e.key, e.value])), JA = new Map([...dictEntries(read('src/lib/i18n-ja.js'))].map((e) => [e.key, e.value]));
  const words = [QF.TEXT, QF.DETAIL, row.checkAgain, row.checkLabel, row.checkSaid.done, row.checkSaid.none, row.checkSaid.failed, 'Agent messages'];
  ok('㉓ E: the row declares the door (checkRoute /api/queued-wakes/set-aside, its said words) and every new sentence is in zh and ja',
    row.producer === 'src/server/queued-file-for-you.js' && row.card === 'inbox-window' && row.checkRoute === '/api/queued-wakes/set-aside' && verdictOf(words.every((k) => ZH.has(k) && JA.has(k))), words.filter((k) => !ZH.has(k) || !JA.has(k)).join(' | '));
  const WO = require(path.join(REPO, 'src/write-origin.js'));
  ok('㉓ E: the route is a PERSON\'S press — the owner\'s page verdict (ownerPageWhy) refuses before the ladder is asked; a bearer is refused by it',
    gateOf(/app\.post\('\/api\/queued-wakes\/set-aside', async \(req, res\) => \{\n    const w = require\('\.\.\/write-origin\.js'\)\.ownerPageWhy\(req\);[^\n]*\n    if \(w\) return res\.status\(403\)/.test(jw)) && WO.ownerPageWhy({ headers: { authorization: 'Bearer x', 'sec-fetch-site': 'same-origin' } }) === 'bearer' && WO.ownerPageWhy({ headers: { 'sec-fetch-site': 'same-origin' } }) === null);
  // THE CURE (round wz96dfzt3's MUST): an earlier run's open item is CLOSED — by a boot that reads the file (or finds it gone), and
  // by a press that finds no hold (its own button answers «nothing to set aside» AND closes it)
  const f1 = hub(QW, QF, OLD_QW, { ut: earlier() }), f2 = hub(QW, QF, null, { ut: earlier() });
  ok('㉓ F: the store holds an earlier run\'s open item; this boot READS the file (or finds it gone) ⇒ the item is closed at wiring — never left open with words now false',
    f1.open().length === 0 && f2.open().length === 0 && f1.ut.items.length === 1, S({ f1: f1.ut.items.map((x) => x.status), f2: f2.ut.items.map((x) => x.status) }));
  const g = hub(QW, QF, OLD_QW); g.ut.add('queued-wakes', { origin: 'server', kind: 'action', text: 'x', action: { type: 'queued-file-unread' }, itemKey: 'queued-file-unread' });
  const rg = await g.q.setAside();
  ok('㉓ G: a press with NO hold behind it (the item outlived its cause) answers «nothing to set aside» and closes the item', gateOf(rg.ok) && rg.state === 'none' && g.open().length === 0, S({ rg, open: g.open().length }));
  // small 3: two presses racing on one torn file — only the press whose rename moved it says «set aside»
  const h = hub(); const [p1, p2] = await Promise.all([h.q.setAside(), h.q.setAside()]);
  const asideH = fs.readdirSync(h.dir).filter((f2x) => f2x.startsWith('msg-queued.json.unreadable-'));
  ok('㉓ H: two presses racing — exactly ONE says «set aside» (its rename moved the file, its dest exists), the other «nothing to set aside»; the item is closed',
    [p1, p2].filter((x) => x.state === 'pass').length === 1 && [p1, p2].filter((x) => x.state === 'none').length === 1 && asideH.length === 1 && asideH[0] === [p1, p2].find((x) => x.state === 'pass').dest && h.open().length === 0, S({ p1, p2, asideH }));
  // small 2: a refused rename answers its CODE only — the toast says the row's declared sentence first, the code after it
  const iH = hub(QW, QF, TORN_QW, { rename: async () => { throw Object.assign(new Error('EACCES: permission denied, rename'), { code: 'EACCES' }); } });
  const ri = await iH.q.setAside();
  const acts = read('src/lib/user-todos-actions.js');
  // the toast line: the declared sentence, then the code. B-af94 (moved onto .413) put ONE door in front of it — a MOUNT route's code
  // worded in the reader's language (/api/mounts/… only) — so this route (/api/queued-wakes/…) falls through to the same words; any
  // other prefix is red by its text (toastPre)
  const TOAST_TAIL = "(r && r.error) || t(said.failed) + (r && r.code ? ` (${String(r.code).slice(0, 40)})` : ''), { type: 'error' });";
  const MOUNT_FIRST = "(r && r.code && String(checkRow.checkRoute).startsWith('/api/mounts/') && mountWords(r.code, r.params, { t, lang: resolveLang() })) || ";
  const toastLines = acts.split('\n').map((l) => l.trim()).filter((l) => l.includes(TOAST_TAIL));
  const toastPre = toastLines.length === 1 && toastLines[0].startsWith('showToast(') ? toastLines[0].slice('showToast('.length, toastLines[0].indexOf(TOAST_TAIL)) : null;
  ok('㉓ I: a refused rename answers {ok:false, code} (no bare text), the file stays where it was, the item stays open — and the press\'s toast is the declared sentence, then the code',
    ri.ok === false && ri.code === 'EACCES' && !('error' in ri) && fs.readFileSync(path.join(iH.dir, 'msg-queued.json'), 'utf8') === TORN_QW && iH.open().length === 1
      && toastPre !== null && (toastPre === '' || toastPre === MOUNT_FIRST), S({ ri, toastPre }));
  // small 1: the press reads the file OFF the loop — setAside awaits the async reader and never calls the bounded synchronous re-read
  const qsrc0 = read('src/server/queued-wakes.js'), sa = qsrc0.slice(qsrc0.indexOf('  async function setAside() {'), qsrc0.indexOf('\n  }\n', qsrc0.indexOf('  async function setAside() {')));
  ok('㉓ J: the press\'s re-read is OFF the loop — setAside awaits readHeldAsync (fs.promises) and calls neither stillUnread() nor readHeld()', sa.length > 200 && gateOf(/await readHeldAsync\(\)/.test(sa)) && !/stillUnread\(\)|readHeld\(\)/.test(sa) && verdictOf(/await require\('fs'\)\.promises\.readFile\(file, 'utf8'\)/.test(qsrc0)));
  // RED CONTROLS (setup-checked anchors; each fails by name when its anchor is gone)
  const MH = mutantCopies('queued-wake-hold', REPO);
  const qsrc = read('src/server/queued-wakes.js'), fsrc = read('src/server/queued-file-for-you.js');
  const REN = "    try { await ren(file, dest); moved = true; }", SUB = "  if (deliver && typeof deliver.onQueuedFileState === 'function') deliver.onQueuedFileState((ev) => { if (ev && ev.unread === false) settled(ev.how); });";
  ok('㉓ setup: the rename and the item\'s resolve are each in their module once', qsrc.split(REN).length === 2 && fsrc.split(SUB).length === 2);
  const NoRen = MH.load('src/server/queued-wakes.js', anchored(qsrc, REN, '    try { /* no rename */ moved = true; }', 'no-rename'), 'no-rename');
  const ar = hub(NoRen); await ar.q.setAside();
  ok('㉓ CONTROL: without the rename the torn file stays where it was, under its own name — nothing is set aside (㉓ B can go red)', fs.readdirSync(ar.dir).filter((f) => f.includes('.unreadable-')).length === 0 && fs.readFileSync(path.join(ar.dir, 'msg-queued.json'), 'utf8') === TORN_QW);
  const NoSub = MH.load('src/server/queued-file-for-you.js', anchored(fsrc, SUB, '', 'no-resolve'), 'no-resolve');
  const as = hub(QW, NoSub); await as.q.setAside();
  ok('㉓ CONTROL: without the producer\'s listener the item stays open after the file is set aside (㉓ B can go red)', as.open().length === 1);
  const BOOT = "else if (st) settled('boot'); }", NONE = "    if (!unread) { fileSettled('none'); return { ok: true, state: 'none' }; }";
  ok('㉓ setup: the boot\'s close and the no-hold press\'s close are each in their module once', fsrc.split(BOOT).length === 2 && qsrc.split(NONE).length === 2);
  const NoBoot = MH.load('src/server/queued-file-for-you.js', anchored(fsrc, BOOT, '}', 'no-boot-close'), 'no-boot-close');
  ok('㉓ CONTROL: without the boot\'s close an earlier run\'s item stays open at a boot that reads the file (㉓ F can go red)', hub(QW, NoBoot, OLD_QW, { ut: earlier() }).open().length === 1);
  const NoNone = MH.load('src/server/queued-wakes.js', anchored(qsrc, NONE, "    if (!unread) return { ok: true, state: 'none' };", 'no-none-close'), 'no-none-close');
  const gn = hub(NoNone, QF, OLD_QW); gn.ut.add('queued-wakes', { origin: 'server', kind: 'action', text: 'x', action: { type: 'queued-file-unread' }, itemKey: 'queued-file-unread' }); await gn.q.setAside();
  ok('㉓ CONTROL: a no-hold press that only answers «none» leaves the item open — its button closes nothing (㉓ G can go red)', gn.open().length === 1);
}

console.log('㉔ AN OLD AGENT\'S FRAME, SAID FOR REAL (B-0a33 cure (c)) — the REAL ladder\'s pullQueued answers «no-remove», the REAL guard files the For-you line');
{
  const GUARDm = require(path.join(REPO, 'src/server/spend-guard.js'));
  const run = async (mod) => {
    const dir = fs.mkdtempSync(path.join(ROOT, 'unheld-')); const settings = { 'spend.unattendedPerIdentityHour': 5 }; const filed = [];
    const ut = { add: (key, it) => { filed.push({ key, it }); return { id: 'u' + filed.length }; }, idsWhere: () => [], setStatus: () => { } };
    const guard = GUARDm.create({ dataDir: dir, serverSetting: (k) => settings[k], identityOf: () => ({ key: 'slot-1', name: 'slot one' }), getUserTodos: () => ut, log: () => { } });
    const W = world('antigravity', { dataDir: dir, guard, mod, overCap: true });   // the agy advert serves no «remove»: an agent too old to give a frame back
    const gid = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
    await W.eng.post({ group: gid, from: A, text: 'held behind the turn', wake: true });
    W.deliver.noteQueueItems(X, [{ id: 'q1' }], { fresh: true }); W.settle('queued');   // bound as ⑪ binds (the earliest unseen item)
    settings['spend.unattendedPerIdentityHour'] = 0;   // the cap lowered below what waits
    W.deliver.queuedEntries(X);   // a sweep: ageOut → rejudge → the real pullQueued
    const got = filed.filter((f) => f.it && typeof f.it.itemKey === 'string' && f.it.itemKey.startsWith('spend-unheld:'));
    got.why = { notes: W.money.notes.slice(-4), entries: W.deliver.queuedEntries(X), filed: filed.map((f) => f.it && f.it.itemKey) };   // what a red names
    return got;
  };
  const got = await run(DELIVER);
  ok('㉔ a frame waiting in an agent that serves no «remove», the cap lowered below it: the REAL pullQueued answers no-remove and the REAL guard files ONE For-you line, under the conversation it waits behind',
    got.length === 1 && gateOf(/could not be held: its agent is too old to give a queued message back/.test(got[0].it.text)) && got[0].it.sessionName === 'Spending', JSON.stringify({ got: got.map((g) => ({ key: g.key, text: g.it.text, itemKey: g.it.itemKey })), why: got.why }));
  const dsrc = read('src/server/conversation-deliver.js'), NR = "return 'no-remove';";
  ok('㉔ setup: pullQueued\'s «no-remove» is in the ladder once', dsrc.split(NR).length === 2);
  const NoNR = mutantCopies('queued-wake-nr', REPO).load('src/server/conversation-deliver.js', editAnchor(dsrc, NR, 'return false;', "src/server/conversation-deliver.js"), 'no-remove-false');
  ok('㉔ CONTROL: a ladder whose pullQueued still answers false files NO line — the person is never told (㉔ can go red)', (await run(NoNR)).length === 0);
}

console.log('㉕ A SETTINGS WRITE ASKS AGAIN (B-0a33 cure (d)) — the re-judge paces its asks; `fresh` (a write that moved the caps) asks every frame over a cap once more');
{
  const QWm = require(path.join(REPO, 'src/server/queued-wakes.js'));
  const run = (mod) => {
    const pulls = []; let over = [];
    const q = mod.create({ dataDir: fs.mkdtempSync(path.join(ROOT, 'qw-fresh-')), writer: { dirty() { } }, noteSpend: () => { }, releaseSpend: () => { }, waitingOverCap: () => over, pull: (cid, item) => { pulls.push(item); return true; }, log: () => { } });
    const e = q.noteWritten('conv-f', { charged: { reason: 'peer-message' }, text: 'F', fromName: 'alpha', holder: '4242' });
    q.answer(e.id, { mode: 'queued' }); over = [e.id];
    q.noteQueue('conv-f', [{ id: 'f1', kind: 'peer', from: 'alpha' }], '4242', { fresh: true });   // bound — and judged (one ask)
    const afterBind = pulls.length; q.rejudge(); const afterSweep = pulls.length; q.rejudge({ fresh: true }); const afterWrite = pulls.length;
    return { afterBind, afterSweep, afterWrite };
  };
  const r = run(QWm);
  ok('㉕ a frame over the cap is asked back ONCE for what it is (bound: one ask); a sweep asks nothing more; a settings write (`fresh`) asks it once more', r.afterBind === 1 && r.afterSweep === 1 && r.afterWrite === 2, JSON.stringify(r));
  const qsrc = read('src/server/queued-wakes.js'), FR = 'if (!fresh && !again && e.pulled && (';
  ok('㉕ setup: the re-judge\'s fresh test is in queued-wakes once', qsrc.split(FR).length === 2);
  const NoFresh = mutantCopies('queued-wake-fresh', REPO).load('src/server/queued-wakes.js', editAnchor(qsrc, FR, 'if (!again && e.pulled && (', "src/server/queued-wakes.js"), 'no-fresh');
  ok('㉕ CONTROL: a re-judge that ignores `fresh` never asks again after a settings write (㉕ can go red)', run(NoFresh).afterWrite === 1, JSON.stringify(run(NoFresh)));
}

console.log('⑩ RED CONTROLS — patched copies: each law-1 rule removed, its leg goes red');
{
  const MUT = mutantCopies('queued-wake', REPO);
  const dsrc = read('src/server/conversation-deliver.js');
  const BRANCH = '          else if (TF.mayRun(rpc.s)) {';
  ok('⑩ setup: the in-turn branch is in the ladder once', dsrc.split(BRANCH).length === 2);
  const NoBranch = MUT.load('src/server/conversation-deliver.js', editAnchor(dsrc, BRANCH, '          else if (false) {', "src/server/conversation-deliver.js"), 'no-branch');
  const W = world('antigravity', { mod: NoBranch });
  const gid = (await W.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const sent = [];
  for (const text of ['a', 'b', 'c']) sent.push(await W.eng.post({ group: gid, from: A, text, wake: true }));
  ok('⑩ WITHOUT the in-turn branch the incident is back: woke ×3, read ×3, charged ×3 at the stdin write (① can go red)',
    gateOf(sent.every((s) => (s.woke || []).length === 1 && !(s.queued || []).length)) && gateOf(sent.every((s) => W.row(gid, s.message).state === 'handed')) && W.charged() === 3, JSON.stringify({ n: W.charged() }));
  // the marker moves with a queued wake (no second carrier): without it, the next-turn report re-sends what the queue holds
  const gsrc = read('src/server/groups-engine.js');
  const MOVE = "      if (!(Number(m.reportedUpTo) >= upTo)) m.reportedUpTo = upTo;\n      m.queued = ";
  ok('⑩ setup: markQueued moves the marker once', gsrc.split(MOVE).length === 2);
  const NoMove = MUT.load('src/server/groups-engine.js', editAnchor(gsrc, MOVE, '      m.queued = ', "src/server/groups-engine.js"), 'no-marker-move');
  const W4 = world('antigravity', { ge: NoMove });
  const g4 = (await W4.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const s4 = await W4.eng.post({ group: g4, from: A, text: 'held by the queue', wake: true });
  const rep4 = W4.eng.reportsForTurn(X);
  ok('⑩ WITHOUT the marker move, the next-turn report re-sends the queued record — a second carrier (① «no second carrier» can go red)', !!(rep4 && rep4.text && rep4.text.includes(s4.message.text)), rep4 && rep4.text);
  // the queued delivery state: without it a queued record reads «read by» (the incident's second lie)
  const msrc = read('src/channel-groups.js');
  const Q = "    const q = queuedFor(m, at);\n    const handed = !q && Number.isFinite(m.reportedUpTo) && m.reportedUpTo >= at;";
  ok('⑩ setup: deliveryOf reads the queued entry once', msrc.split(Q).length === 2);
  const NoQ = MUT.load('src/channel-groups.js', editAnchor(msrc, Q, "    const q = null;\n    const handed = Number.isFinite(m.reportedUpTo) && m.reportedUpTo >= at;", "src/channel-groups.js"), 'no-queued-state');
  const W5 = world('antigravity');
  const g5 = (await W5.eng.sendToAgent({ from: A, to: X, text: 'hello', wake: false })).group.id;
  const s5 = await W5.eng.post({ group: g5, from: A, text: 'still in the queue', wake: true });
  const real5 = G.deliveryOf(W5.eng.get(g5), s5.message, { log: [s5.message] })[0].state, mut5 = NoQ.deliveryOf(W5.eng.get(g5), s5.message, { log: [s5.message] })[0].state;
  ok('⑩ WITHOUT the queued state a record its wrapper holds reads «read by» — the incident\'s second lie (① can go red)', real5 === 'queued' && mut5 === 'handed', JSON.stringify({ real5, mut5 }));
  // B-e3fe: persist()'s guard removed ⇒ the first write replaces an unreadable msg-queued.json (the row's scene)
  const qsrc = read('src/server/queued-wakes.js');
  const GUARD = "    if (stillUnread()) {   // B-e3fe: never written over while it cannot be read\n";
  ok('⑩ setup: persist() asks stillUnread() once', qsrc.split(GUARD).length === 2);
  const NoGuard = MUT.load('src/server/queued-wakes.js', editAnchor(qsrc, GUARD, '    if (false) {\n', "src/server/queued-wakes.js"), 'no-unread-guard');
  const wg = mkUnread(NoGuard, TORN_QW); unreadFrame(wg, 'new words'); const wgLast = lastWrite(wg);
  ok('⑩ WITHOUT the guard the torn msg-queued.json is WRITTEN OVER at the first write with this process\'s entry alone — the frame it held is gone (㉒ A can go red)',
    wg.writes.length > 0 && !!wgLast && wgLast.v === 2 && wgLast.entries.length === 1 && !wg.writes.some((x) => x.includes('old-1')), JSON.stringify({ n: wg.writes.length, wgLast }));
  // B-e3fe: the join removed ⇒ a file that reads again is written over with this process's entries alone
  const JOIN = "      entries = [...entries, ...held.entries.filter((e) => !ids.has(e.id))];";
  ok('⑩ setup: the re-read joins the file\'s entries once', qsrc.split(JOIN).length === 2);
  const NoJoin = MUT.load('src/server/queued-wakes.js', editAnchor(qsrc, JOIN, '      entries = [...entries];', "src/server/queued-wakes.js"), 'no-unread-join');
  const wj = mkUnread(NoJoin, TORN_QW); unreadFrame(wj, 'j1'); wj.disk.now = OLD_QW; wj.adv(60e3); unreadFrame(wj, 'j2'); const wjLast = lastWrite(wj);
  ok('⑩ WITHOUT the join, the file that reads again is written over with this process\'s two frames alone — old-1 is lost (㉒ C can go red)',
    !!wjLast && wjLast.entries.length === 2 && !wjLast.entries.some((x) => x.id === 'old-1'), JSON.stringify({ wjLast }));
}

console.log('㉖ 主开发 r5164 (2), a silence of the release: a frame a wrapper hands back that is NOT on disk is said by name, on every road (the ladder\'s own, the re-stash) — ACP, codex — r5176: the journal');
{
  const MS = mutantCopies('queued-wake-silence', REPO);
  const REC = { acp: { type: 'acp', kind: 'peer_result', ok: false, text: 'a frame the wrapper handed back', reason: 'stop' },
    codex: { type: 'event_msg', payload: { type: 'peer_message_result', ok: false, text: 'a frame the wrapper handed back', reason: 'stop' } } };
  const scene = (Mod, kind, road) => {
    let reached = 0, healthReads = 0; const warns = [], noop = () => { };
    // the plant: the stash is HELD (its health «not durable»). `reached` is its WITNESS (r5135 law 1): the road the frame took was reached —
    // the ladder's own (noteHandedBack: true, it stashes with its ref) or the reader's re-stash (stashFor)
    const deliverRef = { noteHandedBack: () => { if (road === 'ours') { reached++; return true; } return false; }, restoreFrame: () => 0,
      stashFor: () => { if (road === 'restash') reached++; return { stored: false, taken: true, why: 'taken, not on disk' }; },
      stashHealth: () => { healthReads++; return { durable: false, held: true, error: 'the list of messages waiting for conversations could not be read' }; } };
    const C = Mod.create({ engine: { noteTurnEnd: noop }, noteHarnessModels: noop, deliverRef, permissionRulesRef: null });
    const S = { buffer: '', backendSessionId: 'cid-hb' }; let feed = null;
    C.attach(S, 'w-hb', { onData: (cb) => { feed = cb; } }, { feedLive: noop, broadcastToSession: noop, broadcastActiveSessions: noop, readSessionMeta: () => null, writeSessionMeta: noop, updateSessionTodos: noop });
    const w0 = console.warn, l0 = console.log; console.warn = (...x) => warns.push(x.join(' ')); console.log = () => { };
    try { feed(JSON.stringify(REC[kind]) + '\n'); } finally { console.warn = w0; console.log = l0; }
    return { reached, healthReads, said: warns.some((l) => /the frame the wrapper handed back \(\d+ chars, for cid-hb\) is not on disk — the list of messages waiting for conversations could not be read: lost if VibeSpace restarts before it reads again, unless that conversation's next turn takes it first/.test(l)) };
  };
  const NEW = '  const h = cid ? deliverRef?.stashHealth?.() : null;\n', OLD = '  const h = null;\n';   // the helper's read of the stash's health (sayHandBackNotOnDisk)
  for (const [kind, rel] of [['acp', 'src/server/stdout/acp-events.js'], ['codex', 'src/server/stdout/codex-events.js']]) {
    for (const road of ['restash', 'ours']) {
      const r = scene(require(path.join(REPO, rel)), kind, road);
      if (r.reached !== 1) console.log(`  SKIP ㉖ ${kind} ${road}: the hand-back never reached its road (${JSON.stringify(r)})`);
      else ok(`㉖ ${kind}, the ${road === 'ours' ? 'ladder\'s own' : 're-stash'} road: the handed-back frame not on disk is SAID by name in the journal (its size, its conversation, why and its bound) — the stash's own health read once`, gateOf(r.said) && r.healthReads === 1, JSON.stringify(r));
    }
    const rx = scene(MS.load(rel, anchored(read(rel), NEW, OLD, `${kind}: the release (the stash's state not read)`), `silence-${kind}`), kind, 'restash');
    if (rx.reached !== 1) console.log(`  SKIP ㉖ ${kind} RED: the hand-back never reached the stash (${JSON.stringify(rx)})`);
    else ok(`㉖ ${kind} RED CONTROL (the release: nothing read after the hand-back): nothing is said`, !rx.said, JSON.stringify(rx));
  }
}

console.log('㉗ A NOTICE THAT WAITS AFTER ALL (B-6b6b) — VibeSpace\'s own notice was to go into the running turn and its wrapper says «queued»: from there on the ladder holds it as each frame that waits');
{
  const MN = mutantCopies('queued-wake-notice', REPO), LADDER = 'src/server/conversation-deliver.js', LEDGER = 'src/server/queued-wakes.js', lsrc = read(LADDER), qsrc = read(LEDGER);
  const ladder = (tag, from, to) => MN.load(LADDER, anchored(lsrc, from, to, `㉗ ${tag}`), tag);
  const ledger = (tag, from, to) => ladder(`${tag}-ladder`, "require('./queued-wakes.js')", `require(${JSON.stringify(MN.write(LEDGER, anchored(qsrc, from, to, `㉗ ${tag}`), tag))})`);
  const JOB = 'task "build" (jb-00000001) ended', row = { id: 'own-1-1', kind: 'peer', from: 'VibeSpace', waits: true }, later = () => ({ now: Date.now() + 121e3 });
  const list = (...items) => (W) => W.deliver.noteQueueItems(X, items), fresh = (...items) => (W) => W.deliver.noteQueueItems(X, items, { fresh: true }), says = (mode, o = {}) => (W) => W.deliver.settleRpcDelivery(X, { ok: true, mode, ...(typeof o === 'function' ? o() : o) }), gone = (W) => W.deliver.noteProcessGone(X);
  const loadEnds = (W) => W.deliver.noteLoadGone(W.S), failed = (W) => { if (!W.deliver.noteHandedBack(X, W.frames[0].text, 'no process')) W.deliver.stashFor(X, { source: 'agent', kind: 'notification', fromName: 'VibeSpace', text: W.frames[0].text }); };
  const clear = (W) => W.deliver.redactStash((e) => (String(e.text).includes('"build"') ? { text: '(cleared)' } : null)), file = (W) => { SW.storeWriter().flushSync(); try { return fs.readFileSync(path.join(W.dir, 'msg-queued.json'), 'utf8'); } catch { return ''; } };
  /** a codex conversation in a turn, one job's notice written to it, then `steps` → what the stash holds after them, what it cost */
  const told = async (mod, steps, { loads = false, handOver = false, inWorld = {} } = {}) => {
    const W = world('codex', { mod, ...inWorld }), restored = [];
    if (loads) W.S._resumeLoad = { state: 'loading' };
    if (handOver) W.deliver.registerFrameRestorer((cid, text, meta) => { restored.push(`${text === W.frames[0].text ? 'its frame' : 'another text'}, ${meta.kind}${meta.maybe ? ', maybe' : ''}${meta.held ? `, ${meta.held.kind}` : ''}`); return 1; });
    const sent = await W.deliver.deliverToConversation(X, JOB, { kind: 'notification', spendReason: 'job-notification', fromName: 'VibeSpace' });
    if (!sent.steered || W.frames.length !== 1) throw new Error('the scene: the notice was not written to go into the turn');
    for (const step of steps) await step(W);
    const back = W.deliver.stashEntries(X, { filed: true }).map((e) => `${/^\(This may repeat an earlier message\.\)/.test(e.text) ? 'marked in its text: ' : ''}${e.held && e.held.unanswered ? 'maybe again: ' : e.held ? `${e.held.kind}: ` : ''}${e.text.includes(JOB) ? 'the job' : e.text.includes('(cleared)') ? 'cleared' : 'something else'}`);
    return { back: back.join(' | '), held: W.deliver.queuedEntries(X).length, units: W.units(), restored: restored.join(' | '), file: file(W).includes('build') };
  };
  const waits = [list(row), says('queued')];
  const a = await told(DELIVER, [...waits, gone]), a2 = await told(DELIVER, [says('queued'), list(row), gone]), aR = await told(ladder('unheld', "if (e.notice && ok !== false && mode === 'queued') {", 'if (false) {'), [...waits, gone]), aL = await told(ladder('seen-late', ', idsAtWrite: queued.idsNow(cid) }', ' }'), [...waits, gone]);
  ok('㉗ it waits, and its wrapper is gone (a Terminate): its words ride the next turn as they were, and its unit is returned; the same where the wrapper lists it only behind its answer', a.back === 'the job' && a.units === 0 && a.held === 0 && a2.back === 'the job' && a2.units === 0, JSON.stringify({ a, a2 }));
  ok('㉗ RED CONTROLS: a ladder that takes the answer for the money alone (the release) loses the words and keeps the unit; one that reads the list only at the answer cannot tell which row it is, and marks it a repeat', aR.back === '' && aR.units === 1 && aL.back === 'maybe again: the job', JSON.stringify({ aR, aL }));
  const b = await told(DELIVER, [...waits, list(), gone]), bR = await told(ledger('not-into', ' || e.into || ', ' || '), [...waits, list(), gone]);
  ok('㉗ it left the list and no turn began: it went into the one that runs, so nothing comes back, and it is counted as before; RED CONTROL (one that waits for a turn\'s start): handed out a second time', b.back === '' && b.held === 0 && b.units === 1 && bR.back === 'maybe again: the job', JSON.stringify({ b, bR }));
  const c = await told(DELIVER, [gone]), cR = await told(ladder('unanswered', 'if (left.length) { const rest', 'if (false) { const rest'), [gone]), d = await told(DELIVER, [failed, gone]), dR = await told(ladder('twice', ' || noticeCame(cid, text, maybe)', ''), [failed, gone]);
  ok('㉗ nobody answered before the process went: it may have gone in, so it comes back marked; RED CONTROL: lost', c.back === 'maybe again: the job' && cR.back === '', JSON.stringify({ c, cR }));
  ok('㉗ the wrapper could not deliver it and gave its words back, then its process ends: once; RED CONTROL: twice', d.back === 'the job' && dR.back === 'the job | maybe again: the job', JSON.stringify({ d, dR }));
  const o = await told(DELIVER, [...waits, gone], { handOver: true }), o2 = await told(DELIVER, [gone], { handOver: true }), oR = await told(ladder('one-lump', 'if (notice && restoreFrame(', 'if (false && restoreFrame('), [...waits, gone], { handOver: true });
  ok('㉗ the frame of a hand-over comes back as what it was made of, known by its own text also where it may have gone in; RED CONTROL: one notice for all', o.restored === 'its frame, notification' && !o.back && o2.restored === 'its frame, notification, maybe' && !o2.back && !oR.restored && oR.back === 'the job', JSON.stringify({ o, o2, oR }));
  const e1 = await told(DELIVER, [...waits, clear]), e2 = await told(DELIVER, [...waits, clear, gone]), e3 = await told(DELIVER, [clear, ...waits]), eR = await told(ladder('kept-words', 'if (queued.redact(cleared) || ', 'if ('), [...waits, clear]), eL = await told(ladder('kept-early', 'if (notice) queued.clearFrame(notice, cleared);', ';'), [clear, ...waits]), eN = await told(DELIVER, waits);
  ok('㉗ «Clear content…» reaches it: the words leave the ladder\'s file, and what comes back is the sentence; so where the clear came before its answer; RED CONTROLS: each cut, they stay in the file', eN.file && !e1.file && e1.held === 1 && e2.back === 'cleared' && !e3.file && e3.held === 1 && eR.file && eL.file, JSON.stringify({ eN, e1, e2, e3, eR, eL }));
  const f = await told(DELIVER, [gone, loadEnds], { loads: true }), fR = await told(ladder('load-lost', 'if (own) backAsItWas(cid, own); }', '}'), [gone, loadEnds], { loads: true });
  ok('㉗ a load held it as the process went: it never ran, so it comes back unmarked, and its hold is given back; RED CONTROL: lost', f.back === 'the job' && f.units === 0 && fR.back === '', JSON.stringify({ f, fR }));
  const NOBODYS = ladder('late-nobodys', 'if (!e && late.length) e = late.shift();', ''), lateIn = [list(row), says('queued', later), gone], g = await told(DELIVER, [says('queued', later), list(row), gone]), listedFirst = await told(DELIVER, lateIn), g2 = await told(DELIVER, [says('steered', later), gone]), gR = await told(NOBODYS, lateIn), gR2 = await told(NOBODYS, [says('steered', later), gone]);
  ok('㉗ its answer comes after more than two minutes (the link was down): «queued» holds it all the same, «steered» does not; RED CONTROL (such an answer is nobody\'s): what waited is marked as a possible repeat, and what went in is handed out a second time', g.back === 'the job' && listedFirst.back === 'the job' && g2.back === '' && gR.back === 'maybe again: the job' && gR2.back === 'maybe again: the job', JSON.stringify({ g, listedFirst, g2, gR, gR2 }));
  /** …and its turn is counted all the same: the REAL guard, which counts nothing whose payer it is not told */
  const paid = async (mod, steps) => { const guard = realGuard(fs.mkdtempSync(path.join(ROOT, 'late-paid-'))), r = await told(mod, steps, { inWorld: { guard } }); return `${r.back}/${hourOf(guard)}`; };
  const another = (W) => W.deliver.deliverToConversation(X, 'something else', { kind: 'notification', spendReason: 'job-notification', fromName: 'VibeSpace' });
  const ran = [says('queued', later), list(row), list()], two = [another, says('turn', later), gone], p1 = await paid(DELIVER, ran), p2 = await paid(DELIVER, [says('turn', later)]), p3 = await paid(DELIVER, [says('steered', later), gone]), p4 = await paid(DELIVER, [says('queued', later), list(row), gone]), p5 = await paid(DELIVER, two);
  const PAYER_LOST = ladder('payer-lost', 'charged: e.withheld, into: true', 'charged: null, into: true'), pR1 = await paid(PAYER_LOST, ran), pR2 = await paid(ladder('payer-forgotten', 'entry.withheld = { ...rec, hold: null };', 'entry.withheld = null;'), [says('turn', later)]), pR5 = await paid(PAYER_LOST, two);
  ok('㉗ …and it is counted: from the answer on that it waits, or at once where that late answer says «turn»; one that went into the running turn, or never ran, is not; of two that are out the answer is the older one\'s, and the other, which may have run as its process ends, is counted too; RED CONTROLS: a turn that nobody counts, each time',
    p1 === '/1' && p2 === '/1' && p3 === '/0' && p4 === 'the job/0' && p5 === 'maybe again: something else/2' && pR1 === '/0' && pR2 === '/0' && pR5 === 'maybe again: something else/1', JSON.stringify({ p1, p2, p3, p4, p5, pR1, pR2, pR5 }));
  const out = [...waits, fresh({ ...row, waits: false }), gone], h = await told(DELIVER, out), hR = await told(ledger('start-out', ' && said(id) !== false)', ')'), out);
  ok('㉗ it is listed still, and its start is out as the process goes: whether it ran is not known, so it comes back marked; RED CONTROL: taken for one that never ran', h.back === 'maybe again: the job' && hR.back === 'the job', JSON.stringify({ h, hR }));
  const theirs = { id: 'q-1', kind: 'peer', from: 'VibeSpace' }, keeps = (...items) => (W) => W.deliver.noteQueueItems(X, items, { fresh: true, keeps: true }), its = [keeps(theirs), says('queued'), gone];
  const p = [await told(DELIVER, its), await told(DELIVER, [says('queued'), keeps(theirs), gone]), await told(DELIVER, [keeps(row), says('queued'), gone]), await told(DELIVER, [fresh(theirs), says('queued'), gone])], pR = await told(ledger('both-run', 'if (!e.inThread) return false;', 'return false;'), its);
  ok('㉗ it stands in its PROGRAM\'s own queue (codex), which is the thread\'s and goes on with it: it runs there after this process too, so nothing comes back, and its entry waits on with its unit (㉘); one that waits with the wrapper itself, or in a queue that ends with its process, comes back; RED CONTROL: handed out beside the one that runs there',
    p.slice(0, 2).every((x) => x.back === '' && x.units === 1 && x.held === 1) && p.slice(2).every((x) => x.back === 'the job' && x.units === 0) && pR.back === 'the job', JSON.stringify({ p, pR }));
  const accounts = { get: (id) => ({ id, type: 'subscription' }) }, otherAccount = [...its, (W) => { W.S._accountId = 'sub-b'; }, keeps()], inA = { inWorld: { accounts, session: { _accountId: 'sub-a' } } }, q = await told(DELIVER, otherAccount, inA), q2 = await told(DELIVER, [...its, keeps()], inA), qR = await told(ledger('any-home', 'elsewhere = gone && !sameQueue(e, m);', 'elsewhere = false;'), otherAccount, inA);
  ok('㉗ …and where the conversation goes on under another account, whose queue is another one and is without it: it comes back as what may be a repeat, counted once; under the same account it ran; RED CONTROL: taken for one that ran there, so nobody has it',
    q.back === 'maybe again: the job' && q.units === 1 && q.held === 0 && q2.back === '' && q2.units === 1 && q2.held === 0 && qR.back === '' && qR.held === 0, JSON.stringify({ q, q2, qR }));
  const back = (W) => { if (!W.deliver.noteHandedBack(X, W.frames[0].text, 'dropped by Stop')) W.deliver.stashFor(X, { source: 'agent', kind: 'notification', fromName: 'VibeSpace', text: W.frames[0].text }); };
  const s1 = await told(DELIVER, [keeps(theirs), says('queued'), clear, back]), s2 = await told(DELIVER, [keeps(theirs), says('queued'), keeps()]), sR = await told(ledger('stands-on', ' || e.into || ', ' || '), [keeps(theirs), says('queued'), keeps()]);
  ok('㉗ …cleared there, and then taken out by a Stop, it comes back as the sentence, its unit given back; gone from that list it went into the turn or began one: nothing is owed about it; RED CONTROL: it stands in the file for good', s1.back === 'cleared' && s1.held === 0 && s1.units === 0 && !s1.file && s2.back === '' && s2.held === 0 && s2.units === 1 && !s2.file && sR.held === 1 && sR.file, JSON.stringify({ s1, s2, sR }));
  const renames = (W) => W.deliver.redactStash((e) => (String(e.text).includes('"build"') ? { text: '(cleared)', fromName: 'Background Work · (cleared)' } : null)), NAMED = 'e.wasFrom ? digestOf(it.from) !== e.wasFrom : ';
  const v = [await told(DELIVER, [renames, says('queued'), list(row), gone]), await told(DELIVER, [says('queued'), renames, list(row), gone])], vR = await told(ledger('renamed', NAMED, ''), [says('queued'), renames, list(row), gone]);
  ok('㉗ a clear takes its sender\'s name as well, and its wrapper lists it under the old one: it is known by that name\'s digest, no word of which is kept; RED CONTROL: not found in the list, so it comes back as what may be a repeat', v.every((x) => x.back === 'cleared' && x.units === 0 && !x.file) && vR.back === 'maybe again: cleared', JSON.stringify({ v, vR }));
  const u = await told(DELIVER, [clear, failed, gone]), uR = await told(ladder('words-again', 'if (!own || queued.digestOf(own.text) === digest) return false;', 'if (e || !e) return false;'), [clear, failed, gone]);
  ok('㉗ cleared, and then its wrapper gives the old words back: what comes is the sentence; RED CONTROL: the words are back', u.back === 'cleared' && uR.back === 'the job', JSON.stringify({ u, uR }));
  /** two frames of the same words, the first waits, the second is refused: that answer is the second one's */
  const twin = async (mod) => { const W = world('codex', { mod }), send = () => W.deliver.deliverToConversation(X, 'the same words', { kind: 'peer', spendReason: 'peer-message', fromName: 'alpha' }); await send(); keeps({ id: 'q-1', kind: 'peer', from: 'alpha' })(W); says('queued')(W); await send(); const ours = W.deliver.noteHandedBack(X, W.frames[1].text, 'refused', false, true); says('undelivered', { ok: false })(W); return [ours, W.deliver.queuedEntries(X).filter((e) => e.state !== 'restashed').map((e) => e.state).join(), W.deliver.stashEntries(X, { filed: true }).length, W.deliver._unsettledCount(X), W.charged()].join(' | '); };
  const w = await twin(DELIVER), wR = await twin(ledger('oldest', "first ? x.state === 'pending' || (x.unsaid && x.state === 'queued' && !x.bind.length) : ", ''));
  ok('㉗ a frame\'s own refusal is about the one nobody has answered yet: it goes back with its unit, the one of the same words that waits stays; RED CONTROL (the oldest): both are gone', w === 'true | queued | 1 | 0 | 1' && wR !== w && !wR.includes('queued'), JSON.stringify({ w, wR }));
  /** nobody answered in time, and then its wrapper says that it did not take it */
  const lateNo = (file) => { const q = require(file).create({ dataDir: fs.mkdtempSync(path.join(ROOT, 'late-')), writer: { dirty() { } }, noteSpend() { }, releaseSpend() { }, log() { } }), e = q.noteWritten(X, { text: 'w', into: true }); q.unanswered(e.id); const got = []; return JSON.stringify([q.noteHandedBack(X, 'w', 'refused', (_, w) => got.push(w.text), false, true), got, q.entriesFor(X).length]); };
  const n1 = lateNo(path.join(REPO, LEDGER)), nR = lateNo(MN.write(LEDGER, anchored(qsrc, ' || (x.unsaid && x.state === \'queued\' && !x.bind.length) : ', ' : ', '㉗ too-late'), 'too-late'));
  ok('㉗ …also where that comes after the time an answer has; RED CONTROL: it is not found, and its entry stands on as one that waits', n1 === '[true,["w"],0]' && nR === '[false,[],1]', JSON.stringify({ n1, nR }));
  /** …and one whose words went back long ago as what may be a repeat: a later frame of the same words is refused, and that is no word about this one */
  const wentBack = (file) => { const back = [], q = require(file).create({ dataDir: fs.mkdtempSync(path.join(ROOT, 'went-')), writer: { dirty() { } }, noteSpend() { }, releaseSpend: () => back.push('unit'), log() { } }), e = q.noteWritten(X, { text: 'w', charged: { reason: 'peer-message' }, mark: { gid: 'g', upTo: 1 } }); q.unanswered(e.id); q.handBackGone(X, () => back.push('words')); return JSON.stringify([q.noteHandedBack(X, 'w', 'refused', () => back.push('again'), false, true), back]); };
  const g1 = wentBack(path.join(REPO, LEDGER)), gR1 = wentBack(MN.write(LEDGER, anchored(qsrc, "x.unsaid && x.state === 'queued' && ", 'x.unsaid && ', '㉗ long-gone'), 'long-gone'));
  ok('㉗ …and one that is back in the list already is not meant; RED CONTROL: its words come a second time, and its unit goes back', g1 === '[false,["words"]]' && gR1 === '[true,["words","again","unit"]]', JSON.stringify({ g1, gR1 }));
  /** what was written to a process that is gone: is its place still there for the next one\'s first answer? */
  const placeLeft = async (mod) => { const W = world('codex', { mod, streaming: false }); await W.deliver.deliverToConversation(X, 'to an idle one', { kind: 'peer', spendReason: 'peer-message', fromName: 'alpha' }); const had = W.deliver._unsettledCount(X); gone(W); return [had, W.deliver._unsettledCount(X)].join(); };
  const o1 = await placeLeft(DELIVER), oR1 = await placeLeft(ladder('notices-alone', 'left = out.filter((e) => !stillLoading(e.load));', 'left = out.filter((e) => e.notice && !stillLoading(e.load));'));
  ok('㉗ nobody answers what was written to a process that is gone, so no frame of it keeps its place for the next one\'s answers; RED CONTROL (notices alone): it does', o1 === '1,0' && oR1 === '1,1', JSON.stringify({ o1, oR1 }));
  /** a spending cap is now under what waits: its wrapper is asked for it and gives it back */
  const lowered = async (mod) => { let rid = null, over = false; const guard = { authorize: () => ({ ok: true, identity: { key: 'slot-1', name: 'slot one' }, hold: 'h' }), note: (r) => { if (r.reservation) rid = r.reservation; }, release() { }, reservationState: () => null, waitingReservations: () => Object.assign(rid ? [rid] : [], { overCap: over ? [rid] : [] }) }; return told(mod, [...waits, () => { over = true; }, list(row), failed], { handOver: true, inWorld: { guard, overCap: true } }); };
  const cap = await lowered(DELIVER), capR = await lowered(ladder('held-unsaid', 'over: w.over || null, held: held ? w.held : null }', 'over: w.over || null }'));
  ok('㉗ the frame of a hand-over that a lowered cap takes back comes back as what it was made of, and each hears that the cap holds it (else the list\'s own bound could push it out); RED CONTROL: nobody says so', !cap.back && cap.restored === 'its frame, notification, spend-cap' && !capR.back && capR.restored === 'its frame, notification', JSON.stringify({ cap, capR }));
  /** two notices are out and nobody has answered the first; the second, which stood in no list yet, is given back by a Stop. Then the first one waits, and its process goes */
  const beside = async (mod) => { const W = world('codex', { mod }); for (const t of ['the first', 'the second']) await W.deliver.deliverToConversation(X, t, { kind: 'notification', spendReason: 'job-notification', fromName: 'VibeSpace' }); const text = W.frames[1].text; if (!W.deliver.noteHandedBack(X, text, 'dropped by Stop', false, true)) W.deliver.stashFor(X, { source: 'agent', kind: 'notification', fromName: 'VibeSpace', text }); says('undelivered', { ok: false, text })(W); for (const step of [...waits, gone]) step(W); return `${W.deliver.stashEntries(X, { filed: true }).map((e) => (e.text.includes('the first') ? 'first' : 'second')).join()} | ${W.charged()}`; };
  const HEAD_OF_LINE = ladder('head-of-line', "own = mode === 'undelivered' && text ? q.findIndex((c) => c.digest === queued.digestOf(text)) : null;", 'own = null;'), y = await beside(DELIVER), yR = await beside(HEAD_OF_LINE);
  ok('㉗ a frame that comes back undelivered is known in the line of answers by its words: the one before it is out still, and keeps its place; RED CONTROL (the head of the line): the first loses its hold and its words, and the second is counted', y === 'second,first | 0' && yR === 'second | 1', JSON.stringify({ y, yR }));
  /** the first is out for longer than its time as the second is written, and so has left that line; then its wrapper says that it did not take it, and the second begins a turn */
  const noPlace = async (mod) => { const W = world('codex', { mod }), REAL_NOW = Date.now, send = (t) => W.deliver.deliverToConversation(X, t, { kind: 'notification', spendReason: 'job-notification', fromName: 'VibeSpace' }); Date.now = () => REAL_NOW() - 121e3; try { await send('the first'); } finally { Date.now = REAL_NOW; } await send('the second'); const text = W.frames[0].text, ours = W.deliver.noteHandedBack(X, text, 'refused', false, true); says('undelivered', { ok: false, text })(W); says('turn')(W); return `${ours} | ${W.deliver.stashEntries(X, { filed: true }).map((e) => (e.text.includes('the first') ? 'first' : 'second')).join()} | ${W.charged()}`; };
  const np = await noPlace(DELIVER), npR = await noPlace(ladder('next-ones-place', "if (own === -1) return 'not-ours';", 'if (own === -1) own = null;'));
  ok('㉗ …and one that has no place there any more takes nobody else\'s: its words are back once, and the turn of the next one is counted; RED CONTROL (it takes the next one\'s): that turn is counted nowhere', np === 'true | first | 1' && npR === 'true | first | 0', JSON.stringify({ np, npR }));
  const unheard = (W) => { failed(W); W.deliver.settleRpcDelivery(X, { ok: false, mode: 'undelivered', maybe: true, text: W.frames[0].text, ...later() }); }, z = await told(DELIVER, [unheard]), zR = await told(ladder('doubt-free', '(ok === false ? maybe : ', '(ok === false ? false : '), [unheard]);
  ok('㉗ …however late: its start was waited for as long as this line waits, and nobody knows whether it ran, so it is counted; RED CONTROL: a turn that nobody counts', z.units === 1 && zR.units === 0, JSON.stringify({ z, zR }));
  /** two jobs' notices that the spending gate could not judge wait in the park, and go out in ONE frame once it can; one of the two is cleared while that frame waits, by its sender's name as the jobs' own clear asks */
  const { CLEARED_TEXT } = require(path.join(REPO, 'src/record-clear.js')), HELD = 'ledger-held-elsewhere', parked = async (mod) => {
    let held = true; const W = world('codex', { mod, guard: { authorize: () => (held ? { ok: false, why: HELD, detail: 'held', retryAfter: 1 } : { ok: true, identity: { key: 'slot-1', name: 'slot one' }, hold: 'h' }), note() { }, release() { }, reservationState: () => null } });
    for (const [name, text] of [['build', 'it built the thing'], ['other', 'done well']]) await W.deliver.deliverToConversation(X, text, { kind: 'notification', spendReason: 'job-notification', fromName: `Background Work · ${name}`, retry: { producer: 'test', meta: {} } });
    const before = W.frames.length; held = false; require(path.join(REPO, 'src/server/spend-guard.js')).noteGateFree([HELD]); for (let i = 0; i < 600 && !W.frames.length; i++) await new Promise((r) => setTimeout(r, 5));
    const frame = W.frames[0] || { text: '' }; for (const step of [list({ ...row, from: frame.fromName }), says('queued')]) step(W);
    const had = file(W).includes('it built the thing'); W.deliver.redactStash((e) => (e.fromName === 'Background Work · build' ? { text: CLEARED_TEXT, fromName: `Background Work · ${CLEARED_TEXT}` } : null), { jobIds: ['jb-0000ee21'] });
    const kept = /built the thing|· build/.test(file(W)); gone(W); const back = W.deliver.stashEntries(X, { filed: true }).map((e) => e.text).join(' | '); try { W.deliver.closeRetries(); } catch { }
    return { before, frames: W.frames.length, both: ['it built the thing', 'done well'].every((t) => frame.text.includes(t)), had, kept, cleared: back.includes(CLEARED_TEXT), other: back.includes('done well'), old: /built the thing|· build/.test(back) };
  };
  const pk = await parked(DELIVER), pkR = await parked(ladder('one-frame', 'if (e.parts) { let hit', 'if (false) { let hit'));
  ok('㉗ the frame of several notices that were parked is asked for each of them: the cleared one leaves the ladder\'s file and is the sentence, the other comes back as it was; RED CONTROL (the frame alone): the words stay in the file, and come back', pk.before === 0 && pk.frames === 1 && pk.both && pk.had && !pk.kept && pk.cleared && pk.other && !pk.old && pkR.both && pkR.kept && pkR.old, JSON.stringify({ pk, pkR }));
  /** THE REAL MEMORY OF HAND-OVERS: a frame of two jobs' notices waits, and one of the two is cleared, by its id alone (the frame is filed under no job) */
  const SH = require(path.join(REPO, 'src/server/stash-handover.js')), pair = async (mod) => {
    const dir = fs.mkdtempSync(path.join(ROOT, 'pair-')), back = [], frame = NOTICE_HEAD(`handed over (hand-over ho-aaaa-0001):\n- 09-28 10:00 jb-0000ee11 build: it built the thing\n- 09-28 10:01 jb-0000ee12 other: done`), job = (id, name, text) => ({ jobId: id, jobName: name, text, ts: 1 });
    fs.writeFileSync(path.join(dir, SH.DELIVERED_FILE), JSON.stringify({ 'ho-aaaa-0001': { cid: X, at: Date.now(), text: frame, msg: [], jobs: [job('jb-0000ee11', 'build', 'it built the thing'), job('jb-0000ee12', 'other', 'done')] } }));
    const W = world('codex', { mod, dataDir: dir }), view = SH.create({ activeSessions: new Map(), getDeliver: () => W.deliver, getJobs: () => ({ peekNotifs: () => [], restoreNotifs: (cid, items) => { back.push(...items.map((n) => `${n.jobId}: ${n.text}`)); return items.length; } }), renderMsgStash: () => ({ text: '', shown: [], rest: [] }), renderNotifStash: () => '', log: { log() { }, warn() { } }, dataDir: dir });
    W.deliver.registerFrameRestorer((cid, text, meta) => view.restoreHandedOver(cid, text, meta)); W.deliver.registerRedactor((match, scope) => view.redactDelivered(match, scope));
    await W.deliver.deliverToConversation(X, frame, { kind: 'notification', spendReason: 'job-notification', fromName: 'VibeSpace' }); for (const step of waits) step(W);
    const same = W.frames[0].text === frame, had = file(W).includes('built the thing'); W.deliver.redactStash(() => null, { jobIds: ['jb-0000ee11'] });
    const kept = file(W).includes('built the thing'); gone(W);
    return { same, had, kept, back, stash: W.deliver.stashEntries(X, { filed: true }).length };
  };
  const x = await pair(DELIVER), xR = await pair(ladder('by-name-alone', "(over && jobIds.some((id) => namesJob(e.text, id)) ? { text: CLEARED_TEXT } : null)", 'null')), xD = await pair(ladder('digest-lost', 'text: e.kind === \'notification\' ? vibespaceNoticeText(r.text) : r.text, over }', 'text: e.kind === \'notification\' ? vibespaceNoticeText(r.text) : r.text }'));
  ok('㉗ the frame of a hand-over is cleared by the jobs it names: its words leave the ladder\'s file, and at the end of its process both notices are back, the cleared one as the sentence, the other as it was; RED CONTROLS: asked by the sender\'s name alone the words stay in the file; without the digest one sentence comes back for both',
    x.same && x.had && !x.kept && x.back.join(' | ') === `jb-0000ee11: ${CLEARED_TEXT} | jb-0000ee12: done` && x.stash === 0 && xR.kept && xD.back.length === 0 && xD.stash === 1, JSON.stringify({ x, xR, xD }));
}

console.log('㉘ A FRAME IN ITS PROGRAM\'S OWN QUEUE (B-698b, codex): another conversation\'s message there outlives its wrapper, for that queue is the thread\'s');
{
  const MN = mutantCopies('queued-wake-thread', REPO), LADDER = 'src/server/conversation-deliver.js', LEDGER = 'src/server/queued-wakes.js', lsrc = read(LADDER), qsrc = read(LEDGER);
  const copyOf = (tag, from, to) => MN.write(LEDGER, anchored(qsrc, from, to, `㉘ ${tag}`), tag), ledger = (tag, from, to) => MN.load(LADDER, anchored(lsrc, "require('./queued-wakes.js')", `require(${JSON.stringify(copyOf(tag, from, to))})`, `㉘ ${tag}-ladder`), `${tag}-ladder`);
  const its = { id: 'q-1', kind: 'peer', from: 'alpha' }, left = { id: 'q-1', kind: 'system', from: null };   // (a later process lists it without its sender)
  const reads = (...items) => (W) => W.deliver.noteQueueItems(X, items, { fresh: true, keeps: true }), says = (...items) => (W) => W.deliver.noteQueueItems(X, items, { keeps: true }), again = (...items) => (W) => W.deliver.noteQueueItems(X, items, { read: true, keeps: true });   // a list that is read now; one that its process merely begins with; one that is said again and was read before
  const gone = (W) => W.deliver.noteProcessGone(X), begins = (W) => W.deliver.noteTurnStarted(X), back = (W) => { if (!W.deliver.noteHandedBack(X, W.frames[0].text, 'dropped by Stop before it was delivered')) W.deliver.stashFor(X, { source: 'agent', kind: 'peer', fromName: null, text: W.frames[0].text }); };
  const another = (W) => { const f = path.join(W.dir, 'session-buffers', 'w-codex.json'); fs.writeFileSync(f, JSON.stringify({ ...JSON.parse(fs.readFileSync(f, 'utf8')), pid: noProcessPid(424243), startedAt: Date.now() })); };
  /** it waits in that queue behind the turn that runs, then `steps` → what the stash holds, how many entries wait, what is counted and what is said to have run */
  const told = async (mod, steps, { inWorld = {}, before = [reads(its), (W) => W.settle('queued')] } = {}) => {
    const W = world('codex', { mod, ...inWorld });
    await W.deliver.deliverToConversation(X, 'the words', { kind: 'peer', spendReason: 'peer-message', fromName: 'alpha' }); for (const step of before) await step(W);
    for (const step of steps) await step(W);
    return [W.deliver.stashEntries(X, { filed: true }).map((e) => (/^\(This may repeat/.test(e.text) ? 'marked' : 'its words')).join(), W.deliver.queuedEntries(X).length, W.units(), W.converted()].join('/');
  };
  const NOT_ON = ['if (!e.inThread) return false;', 'return false;'], a = await told(DELIVER, [gone]), a2 = await told(DELIVER, [gone, another, begins, reads()]), a3 = await told(DELIVER, [gone, another, reads()]), aR = await told(ledger('handed-out', ...NOT_ON), [gone]);
  ok('㉘ its process ends: nothing is handed back, its entry waits on with its unit; the next process\'s first list is without it: it ran there, once, and is that unit, whether its turn was seen or not; RED CONTROL: handed out beside the one that runs there, its unit given back',
    a === '/1/1/0' && a2 === '/0/1/1' && a3 === '/0/1/1' && aR === 'its words/0/0/0', JSON.stringify({ a, a2, a3, aR }));
  /** ANOTHER ACCOUNT IS ANOTHER HOME of the program, with a queue of its own for the same thread */
  const ACCOUNTS = { get: (id) => (id.startsWith('pv-') ? null : { id, type: id.startsWith('pool-') ? 'pooled' : 'subscription' }) }, on = (id, member = null) => ({ _accountId: id, _heldPoolMember: member }), from = (...who) => ({ inWorld: { accounts: ACCOUNTS, session: on(...who) } }), moves = (...who) => (W) => { Object.assign(W.S, on(...who)); another(W); };
  const ANY_HOME = ledger('any-home', 'elsewhere = gone && !sameQueue(e, m);', 'elsewhere = false;'), POOL_ALONE = MN.load(LADDER, anchored(lsrc, "a.type === 'pooled' ? s._heldPoolMember || null : a.id", 'a.id', '㉘ pool-alone'), 'pool-alone');
  const h = await told(DELIVER, [gone, moves('sub-b'), reads()], from('sub-a')), hS = await told(DELIVER, [gone, moves('sub-a'), reads()], from('sub-a')), hP = await told(DELIVER, [gone, moves('pool-1', 'sub-b'), reads()], from('pool-1', 'sub-a')), hN = await told(DELIVER, [gone, moves('pool-1'), reads()], from('pool-1'));
  const hR = await told(ANY_HOME, [gone, moves('sub-b'), reads()], from('sub-a')), hPR = await told(POOL_ALONE, [gone, moves('pool-1', 'sub-b'), reads()], from('pool-1', 'sub-a')), hNR = await told(POOL_ALONE, [gone, moves('pool-1'), reads()], from('pool-1'));
  ok('㉘ the conversation goes on under ANOTHER ACCOUNT, whose queue is another one: that its list is without it says nothing, so its words come back as what may be a repeat, its unit counted once; so where a pool moved it to another member, and where nobody knows whose home it was; the same account again: it ran there; RED CONTROLS: taken for one that ran, and nobody has it (any list will do; a pool taken for one home)',
    h === 'marked/0/1/0' && hP === 'marked/0/1/0' && hN === 'marked/0/1/0' && hS === '/0/1/1' && hR === '/0/1/1' && hPR === '/0/1/1' && hNR === '/0/1/1', JSON.stringify({ h, hS, hP, hN, hR, hPR, hNR }));
  /** a window that went back into a run on its machine, and nobody has read whose account that one is: no account is noted, as for the machine's own login (`own-login`: that one was read) */
  const into = (known) => ({ inWorld: { accounts: ACCOUNTS, session: { _accountId: null, _valuesNotKnown: known } } }), ownLogin = (W) => { W.S._valuesNotKnown = false; another(W); }, hU = await told(DELIVER, [gone, ownLogin, reads()], into(true)), hO = await told(DELIVER, [gone, ownLogin, reads()], into('own-login'));
  const hUR = await told(MN.load(LADDER, anchored(lsrc, "!id && s._valuesNotKnown === true ? null : 'machine'", "'machine'", '㉘ unread-run'), 'unread-run'), [gone, ownLogin, reads()], into(true));
  ok('㉘ …and so where nobody has read whose account it ran under (its window went back into a run on its machine); one that is known to be that machine\'s own login is that; RED CONTROL: taken for that login, and nobody has it', hU === 'marked/0/1/0' && hO === '/0/1/1' && hUR === '/0/1/1', JSON.stringify({ hU, hO, hUR }));
  /** a third party's provider is in no list of accounts, and its home is known all the same; an account that is the other machine's own login runs in that machine's home, under its own id */
  const paid = (_accountId, _billingHow = null) => ({ _accountId, _billingHow }), goesTo = (...how) => (W) => { Object.assign(W.S, paid(...how)); another(W); }, linked = { inWorld: { accounts: ACCOUNTS, session: paid('sub-a', 'host-login') } };
  const hV = await told(DELIVER, [gone, moves('pv-own'), reads()], from('pv-own')), hV2 = await told(DELIVER, [gone, moves('pv-other'), reads()], from('pv-own')), hM = await told(DELIVER, [gone, goesTo('sub-a', 'ship'), reads()], linked), hM2 = await told(DELIVER, [gone, goesTo(null), reads()], linked);
  const hVR = await told(MN.load(LADDER, anchored(lsrc, '    else if (isThirdPartyAccount(id)) key = id;\n', '', '㉘ provider-unnamed'), 'provider-unnamed'), [gone, moves('pv-own'), reads()], from('pv-own')), hMR = await told(MN.load(LADDER, anchored(lsrc, " || s._billingHow === 'host-login') key", ') key', '㉘ linked-login'), 'linked-login'), [gone, goesTo('sub-a', 'ship'), reads()], linked);
  ok('㉘ …a THIRD PARTY\'S PROVIDER is no account of the hub\'s list, and the same one again is the same home: it ran there; another one is another. An account that was the other machine\'s own login ran in that machine\'s home, not in the one its login is sent to; RED CONTROLS: what ran comes back as what may be a repeat; nobody has it',
    hV === '/0/1/1' && hV2 === 'marked/0/1/0' && hM === 'marked/0/1/0' && hM2 === '/0/1/1' && hVR === 'marked/0/1/0' && hMR === '/0/1/1', JSON.stringify({ hV, hV2, hM, hM2, hVR, hMR }));
  /** …and the hub's own start hands the ladder that list: without it an account of the list has no home that can be named, and what ran under it comes back at every such end as what may be a repeat */
  const HANDS = /conversation-deliver\.js'\)\.create\(\{[^}]{0,400}? getAccounts: \(\) => accounts,/, srv = read('server.js');
  ok('㉘ …server.js hands the ladder the accounts it asks; RED CONTROL: the same start without that word is seen', verdictOf(HANDS.test(srv)) && !HANDS.test(anchored(srv, ' getAccounts: () => accounts,   // getAccounts (B-698b)', ' // getAccounts (B-698b)', '㉘ accounts-unwired')));
  /** the ended conversation is in the hub's list still as the next one, under the other account, says what it read */
  const stated = [gone, (W) => W.deliver.noteQueueItems(X, [], { fresh: true, keeps: true, session: { ...W.S, ...on('sub-b') } })], hL = await told(DELIVER, stated, from('sub-a')), hLR = await told(MN.load(LADDER, anchored(lsrc, 'homeOf((opts && opts.session) || localSessionFor(cid))', 'homeOf(localSessionFor(cid))', '㉘ first-found'), 'first-found'), stated, from('sub-a'));
  ok('㉘ …whose list it is says the one that states it, not the first one the hub finds under that name; RED CONTROL: taken for the first account\'s, and nobody has it', hL === 'marked/0/1/0' && hLR === '/0/1/1', JSON.stringify({ hL, hLR }));
  const OWN = ': !e.unlisted && (!e.rebooted || (!!e.holder && e.holder === m.idsBy)));', ownRun = [(W) => W.deliver.noteTurnEnded(X), begins, reads()], j = await told(DELIVER, ownRun, from('pool-1')), jR = await told(ledger('own-list', OWN, ': false);'), ownRun, from('pool-1'));
  /** the hub starts anew between the two lists, and its process is the same one, or another */
  const anew = async (mod, pid) => { const dir = fs.mkdtempSync(path.join(ROOT, 'anew-')), o = { mod, dataDir: dir, accounts: ACCOUNTS, session: on('pool-1') }, W = world('codex', o); await W.deliver.deliverToConversation(X, 'the words', { kind: 'peer', spendReason: 'peer-message', fromName: 'alpha' }); reads(its)(W); W.settle('queued'); SW.storeWriter().flushSync(); const N = world('codex', { ...o, pid }); reads()(N); return [N.deliver.stashEntries(X, { filed: true }).map((e) => (/^\(This may repeat/.test(e.text) ? 'marked' : 'its words')).join(), N.deliver.queuedEntries(X).length].join('/'); };
  const j2 = await anew(DELIVER, process.pid), j3 = await anew(DELIVER, noProcessPid(424245)), jR2 = await anew(ledger('own-pid', '(!e.rebooted || (!!e.holder && e.holder === m.idsBy))', '!e.rebooted'), process.pid);
  ok('㉘ …its OWN process\'s list decides, whether that home can be named or not, also after a start of the hub; RED CONTROLS: what ran comes back as what may be a repeat', j === '/0/1/1' && j2 === '/0' && j3 === 'marked/0' && jR.startsWith('marked/') && jR2 === 'marked/0', JSON.stringify({ j, j2, j3, jR, jR2 }));
  /** …and then it goes back to the first account, whose queue has it still; `cut`: it was asked for there once before, and that process ended without an answer */
  const returns = async (mod, cut = false) => {
    const W = world('codex', { mod, accounts: ACCOUNTS, session: on('sub-a') }), pulls = () => W.frames.filter((x) => x.type === 'queue-op').map((x) => `${x.op} ${x.id}`).join();
    await W.deliver.deliverToConversation(X, 'the words', { kind: 'peer', spendReason: 'peer-message', fromName: 'alpha' }); for (const step of [reads(its), (w) => w.settle('queued'), gone, moves('sub-b'), reads()]) step(W);
    if (cut) for (const step of [gone, moves('sub-a'), reads(left), gone, moves('sub-b'), begins, reads()]) step(W);
    for (const step of [gone, moves('sub-a'), reads(left), back]) step(W);
    return [W.deliver.stashEntries(X, { filed: true }).map((e) => (/^\(This may repeat/.test(e.text) ? 'marked' : 'its words')).join(), pulls()].join('/');
  };
  const v = await returns(DELIVER), v2 = await returns(DELIVER, true), vR = await returns(ledger('not-watched-there', 'giveUp(e, reason, { stashed });   // B-0a33 (1)', '// B-0a33 (1)')), vR2 = await returns(ledger('left-elsewhere', ' && g.seenIn === queueOf(m)', ''), true);
  ok('㉘ …and back to the first account, whose queue has it still: it is asked out of there at its first list, and brings no second copy, also where the account changed once more in between; RED CONTROLS: nobody asks, and its words are there twice (not watched; another account\'s list taken for the one it left)',
    v === 'marked/remove q-1' && v2 === 'marked/remove q-1,remove q-1' && vR === 'marked,its words/' && vR2 === 'marked,its words/remove q-1', JSON.stringify({ v, v2, vR, vR2 }));
  /** …but what stood first there has mostly begun before that account's first list is read, so that list is without it: its second copy cannot be stopped, and it is counted where it ran. `asked`: a cap had it asked for as its first process ended */
  const again1 = [gone, moves('sub-b'), reads(), gone, moves('sub-a')], STOOD = 'g.stoodIn ? g.stoodIn === m.home && m.wasRead : ', asked = (mod) => { let rid = null, over = false; const guard = { authorize: () => ({ ok: true, identity: { key: 'slot-1', name: 'slot one' }, hold: 'h' }), note: (r) => { if (r.reservation) rid = r.reservation; }, release() { }, reservationState: () => null, waitingReservations: () => Object.assign(rid ? [rid] : [], { overCap: over ? [rid] : [] }) }; return told(mod, [() => { over = true; }, reads(its), gone, () => { over = false; }, ...again1.slice(1), reads()], { inWorld: { ...from('sub-a').inWorld, guard, overCap: true } }); };
  const r1 = await told(DELIVER, [...again1, reads(), reads()], from('sub-a')), r2 = await told(DELIVER, [...again1, says()], from('sub-a')), r3 = await asked(DELIVER), rR1 = await told(ledger('stood-forgotten', STOOD, ''), [...again1, reads(), reads()], from('sub-a')), rR2 = await told(ledger('stood-unread', STOOD, 'g.stoodIn ? g.stoodIn === m.home : '), [...again1, says()], from('sub-a')), rR3 = await asked(ledger('stood-asked', ' && !(e.pulled && e.pulled.asked) && e.home', ' && e.home')), rR4 = await told(ledger('stood-anywhere', STOOD, 'g.stoodIn ? m.wasRead : '), [gone, moves('sub-b'), reads()], from('sub-a'));
  const outOfThere = [...again1, reads(left), gone, another, reads()], r5 = await told(DELIVER, outOfThere, from('sub-a')), rR5 = await told(ledger('stood-on', ' g.stoodIn = null;', ''), outOfThere, from('sub-a'));   // (that list has it still, so it is asked out of there, and the next one is without it)
  ok('㉘ …and where that first list is without it, for it stood first and began as the conversation was opened: it is counted there, once; not by a list that was not read, nor where the hub\'s own ask may have taken it out; RED CONTROLS: counted nowhere; by a list nobody has read; as one that ran, though it was asked back, there or before; by the other account\'s list',
    r1 === 'marked/0/1/1' && r2 === 'marked/0/1/0' && r3 === 'marked/0/1/0' && rR1 === 'marked/0/1/0' && rR2 === 'marked/0/1/1' && rR3 === 'marked/0/1/1' && rR4 === 'marked/0/1/1' && r5 === 'marked/0/1/0' && rR5 === 'marked/0/1/1', JSON.stringify({ r1, r2, r3, r5, rR1, rR2, rR3, rR4, rR5 }));
  /** …or in a terminal window, where nobody lists that queue: a prompt there asks for what waits */
  const ROUTES = 'src/agent-routes.js', AR = require(path.join(REPO, ROUTES)), MARK = { gid: 'g-1', upTo: 1 }, prompted = async (routes, mode, { mod = DELIVER, wanted = null } = {}) => { const W = world('codex', { mod }); await W.deliver.deliverToConversation(X, 'the words', { kind: 'peer', spendReason: 'peer-message', fromName: 'alpha', ...(wanted ? { wakeMark: MARK } : {}) }); for (const step of [reads(its), (w) => w.settle('queued'), gone]) step(W); W.S.mode = mode; if (wanted) { another(W); wanted.push((await W.deliver.takeQueued(X, MARK)).no); } const text = routes.drainStashUnderCap(W.deliver, X, 0, () => { }); return [text.includes('the words') ? (text.includes('may repeat') ? 'marked' : 'its words') : '', W.deliver.queuedEntries(X).length, W.units()].join('/'); };
  const y = await prompted(AR, 'terminal'), y2 = await prompted(AR, 'chat'), yR = await prompted(MN.load(ROUTES, anchored(read(ROUTES), '  deliver.handOutUnlisted?.(cid);\n', '', '㉘ terminal-unasked'), 'terminal-unasked'), 'terminal');
  ok('㉘ …or in a TERMINAL WINDOW, where nobody says what waits in that queue: its first prompt there is handed the words as what may be a repeat, its unit counted once; a chat\'s prompt is not; RED CONTROL: it waits there for seven days', y === 'marked/0/1' && y2 === '/1/1' && yR === '/1/1', JSON.stringify({ y, y2, yR }));
  /** its sender asks for it back before that prompt: from then on the window's own process is noted as the one that has it */
  const heard = [], y3 = await prompted(AR, 'terminal', { wanted: heard }), yR3 = await prompted(AR, 'terminal', { mod: ledger('held-by-the-window', 'live(e) && e.unlisted);   // (also', 'live(e) && e.unlisted && !e.holder);   // (also'), wanted: heard });
  ok('㉘ …also where its sender had asked for it back there and was told that it cannot be now; RED CONTROL: no prompt of that window is handed it', heard.join() === 'not-now,not-now' && y3 === 'marked/0/1' && yR3 === '/1/1', JSON.stringify({ heard, y3, yR3 }));
  const EARLY = ['if (e.unlisted && !(m.fresh && m.wasRead)) continue;', ''], early = [gone, another, begins, says(), reads(left)], b = await told(DELIVER, early), b2 = await told(DELIVER, [gone, another, says(), again()]), bR = await told(ledger('too-early', ...EARLY), early), bR2 = await told(ledger('read-now-alone', 'fresh === true || read === true', 'fresh === true'), [gone, another, says(), again()]);
  ok('㉘ …what that process says before it has read that queue is no word about it: listed then, it waits on; and one that is said again counts, once it was read (the hub started anew meanwhile); RED CONTROLS: taken for one that ran; it waits for good', b === '/1/1/0' && b2 === '/0/1/1' && bR === '/0/1/1' && bR2 === '/1/1/0', JSON.stringify({ b, b2, bR, bR2 }));
  const c = await told(DELIVER, [...early, back, says()]), cR = await told(ledger('twice', ...NOT_ON), [...early, back, says()]), d = await told(DELIVER, [another, reads(left)]), dR = await told(ledger('replaced', ...NOT_ON), [another, reads(left)]);
  ok('㉘ …a Stop there gives its words back: they ride the next turn, once, and its unit goes back; and a process that takes the other\'s place without an end is the same; RED CONTROLS: its words are there twice; handed out while it still waits there', c === 'its words/0/0/0' && cR.startsWith('its words,its words/') && d === '/1/1/0' && dR.startsWith('its words/0/0') , JSON.stringify({ c, cR, d, dR }));
  /** nobody had said yet where it stands as its process ended: it is handed out as what may be a repeat, and then a Stop of the next process takes it out of the thread's queue */
  const f = await told(DELIVER, [gone, another, reads(left), back], { before: [reads()] }), UNHEARD = 'if (stashed && !came && !e.bind.length && (e.keeps || mirrorOf(e.cid).keeps)) unheard =', fR = await told(ledger('repeat-twice', UNHEARD, 'if (false) unheard ='), [gone, another, reads(left), back], { before: [reads()] });
  ok('㉘ …one that had no answer yet comes back marked, and a Stop there brings no second copy of it; RED CONTROL: its words once more, unmarked', f.startsWith('marked/') && fR.startsWith('marked,its words/'), JSON.stringify({ f, fR }));
  /** …where that queue ends with its process (the other agents) nothing is noted: a later message of the same words that its wrapper cannot take is its own */
  const sameWords = (file) => { const q = require(file).create({ dataDir: fs.mkdtempSync(path.join(ROOT, 'words-')), writer: { dirty() { } }, noteSpend() { }, releaseSpend() { }, log() { } }), e = q.noteWritten(X, { text: 'w', charged: { reason: 'peer-message' }, holder: '1' }); q.noteQueue(X, [], '1', { fresh: true }); q.unanswered(e.id); q.handBackGone(X, () => { }); return q.noteHandedBack(X, 'w', 'refused', () => { }); };
  const x = sameWords(path.join(REPO, LEDGER)), xR = sameWords(copyOf('any-queue', UNHEARD, 'if (stashed && !came && !e.bind.length) unheard ='));
  ok('㉘ …and nothing of that kind where the queue ends with its process: a later message of the same words that comes back is handed on; RED CONTROL: it is taken for the earlier one, and lost', x === false && xR === true, JSON.stringify({ x, xR }));
  /** a spending cap is now under it and its process is asked for it, but ends first; the next one has it no more */
  const lowered = async (mod) => { let rid = null, over = false; const guard = { authorize: () => ({ ok: true, identity: { key: 'slot-1', name: 'slot one' }, hold: 'h' }), note: (r) => { if (r.reservation) rid = r.reservation; }, release() { }, reservationState: () => null, waitingReservations: () => Object.assign(rid ? [rid] : [], { overCap: over ? [rid] : [] }) }; return told(mod, [() => { over = true; }, reads(its), gone, () => { over = false; }, another, reads()], { inWorld: { guard, overCap: true } }); };
  const l = await lowered(DELIVER), lR = await lowered(ledger('asked-back', 'if (ran && e.pulled && e.pulled.asked) {', 'if (false) {'));
  ok('㉘ …where the hub had just asked for it back, that ask may have taken it out: it comes back as what may be a repeat; RED CONTROL: taken for one that ran, so nobody has it', l.startsWith('marked/') && lR.startsWith('/0/'), JSON.stringify({ l, lR }));
  /** …the next one lists it still, and the cap is under it still. Nobody knows the number of either process (a paired machine) */
  const asksAgain = async (mod) => { let rid = null, over = false; const guard = { authorize: () => ({ ok: true, identity: { key: 'slot-1', name: 'slot one' }, hold: 'h' }), note: (r) => { if (r.reservation) rid = r.reservation; }, release() { }, reservationState: () => null, waitingReservations: () => Object.assign(rid ? [rid] : [], { overCap: over ? [rid] : [] }) }, W = world('codex', { mod, guard, overCap: true, pid: null }); await W.deliver.deliverToConversation(X, 'the words', { kind: 'peer', spendReason: 'peer-message', fromName: 'alpha' }); W.settle('queued'); over = true; for (const step of [reads(its), gone, reads(left)]) step(W); return W.frames.filter((x) => x.type === 'queue-op').map((x) => `${x.op} ${x.id}`).join(); };
  const l2 = await asksAgain(DELIVER), lR2 = await asksAgain(ledger('asked-once', 'delete e.pulled; waitsAgain(e);', 'waitsAgain(e);'));
  ok('㉘ …and where the next one lists it still, that one is asked for it at once; RED CONTROL: the ask went to the process that ended, and it runs past the cap', l2 === 'remove q-1,remove q-1' && lR2 === 'remove q-1', JSON.stringify({ l2, lR2 }));
  /** the file says so too, for a hub that starts anew */
  const onDisk = async (mod) => { const flush = () => SW.storeWriter().flushSync(), out = []; await told(mod, [gone, another, says(), flush, reads(left), flush, (W) => out.push(JSON.parse(fs.readFileSync(path.join(W.dir, 'msg-queued.json'), 'utf8')).entries.map((e) => `${e.state}${e.unlisted ? ', not listed yet' : ''}`).join())]); return out.join(); };
  const w1 = await onDisk(DELIVER), wR = await onDisk(ledger('in-memory-alone', 'waitsAgain(e); } persist(); }', 'waitsAgain(e); } }'));
  ok('㉘ …and once that list has it the file says so; RED CONTROL: it does not', w1 === 'queued' && wR === 'queued, not listed yet', JSON.stringify({ w1, wR }));
  /** the hub was down as that process ended: a new one reads the file */
  const restarted = async (mod) => { const dir = fs.mkdtempSync(path.join(ROOT, 'thread-')), dead = noProcessPid(424244), W = world('codex', { mod, dataDir: dir, pid: dead }); await W.deliver.deliverToConversation(X, 'the words', { kind: 'peer', spendReason: 'peer-message', fromName: 'alpha' }); reads(its)(W); W.settle('queued'); SW.storeWriter().flushSync(); const N = world('codex', { mod, dataDir: dir, pid: dead }); N.S.pty = null; N.deliver.sweepQueued(); await settleTick(); return [N.deliver.stashEntries(X, { filed: true }).map((e) => (/^\(This may repeat/.test(e.text) ? 'marked' : 'its words')).join(), N.deliver.queuedEntries(X).length].join('/'); };
  const e1 = await restarted(DELIVER), eR = await restarted(ledger('at-the-start', ...NOT_ON));
  ok('㉘ …the same where it ended while the hub was down; RED CONTROL: its words ride the next turn as what may be a repeat', e1 === '/1' && eR === 'marked/0', JSON.stringify({ e1, eR }));
  /** the ledger alone: its sender takes it back while no process has it, and the conversation is put away */
  const alone = async (file) => {
    const pulls = [], units = [], q = require(file).create({ dataDir: fs.mkdtempSync(path.join(ROOT, 'alone-')), writer: { dirty() { }, durable: async () => true }, noteSpend: (r) => units.push(r.ended ? 'ended' : 'taken'), releaseSpend: () => units.push('returned'), log() { }, takeWaitMs: 20, pull: (cid, id, holder) => { pulls.push(`${id}, ${holder}`); return holder === '2'; } });
    const e = q.noteWritten(X, { text: 'w', charged: { reason: 'peer-message' }, mark: { gid: 'g', upTo: 1 }, holder: '1' }); q.noteQueue(X, [its], '1', { fresh: true, keeps: true }); q.answer(e.id, { ok: true, mode: 'queued' }); q.handBackGone(X, () => { });
    const said = await q.takeBack(X, { gid: 'g', upTo: 1 }); q.noteHolder(X, '2', () => { }); q.noteQueue(X, [left], '2', { fresh: true, keeps: true }); const asked = pulls.at(-1); q.dropConversation(X);
    return JSON.stringify([said, asked, units, pulls.at(-1)]);
  };
  const t = await alone(path.join(REPO, LEDGER)), tR = await alone(copyOf('not-now', 'if (asked !== true && e.unlisted && !e.holder) {', 'if (false) {')), uR = await alone(copyOf('unit-back', 'knownNotRun(e) && !e.inThread, watch', 'knownNotRun(e), watch'));
  ok('㉘ its sender takes it back while no process has it: the ask stands, and the next process is asked at its first list; the conversation is put away: it would run there should that go on after all, so its unit stays counted and it is asked out of there; RED CONTROLS: refused, and nobody is asked; the unit is given back, and it is left there',
    t === '[{"unknown":true},"q-1, 2",["taken","ended","returned","taken","ended"],"q-1, null"]' && tR.startsWith('[{"no":"not-now"},"q-1, null"') && uR === '[{"unknown":true},"q-1, 2",["taken","ended","returned","taken","returned"],"q-1, 2"]', JSON.stringify({ t, tR, uR }));
  /** its process ended with a Stop's removal unanswered, so its words came back as what may be a repeat; the next process lists it still: taken out at once, and those words are no second copy */
  const stands = async (mod, { pid = process.pid, ends = true } = {}) => {   // pid null: nobody knows the number of its process (a paired machine); ends false: another takes its place, and nobody hears of an end
    const W = world('codex', { mod, pid }); let words = null; const pulls = () => W.frames.filter((x) => x.type === 'queue-op').map((x) => `${x.op} ${x.id}`);
    await W.deliver.deliverToConversation(X, 'the words', { kind: 'peer', spendReason: 'peer-message', fromName: 'alpha' }); words = W.frames[0].text; reads(its)(W); W.settle('queued');
    W.deliver.noteHandedBack(X, words, 'the agent ended while a Stop took it back', true); if (ends) gone(W); const had = pulls().length; if (pid) another(W); reads(left)(W); const more = pulls().slice(had); back(W);
    return [W.deliver.stashEntries(X, { filed: true }).map((x) => (/^\(This may repeat/.test(x.text) ? 'marked' : 'its words')).join(), more.join()].join('/');
  };
  const NO_END = { ends: false }, NO_PID = { pid: null }, n = await stands(DELIVER), n2 = await stands(DELIVER, NO_END), n3 = await stands(DELIVER, NO_PID), nR = await stands(ledger('asked-the-dead', ' || g.askedOf !== m.idsBy) {', ') {'), NO_END), nR3 = await stands(ledger('asked-lately', 'if (g.cid === cid) g.pulledAt = 0;', ';'), NO_PID);
  ok('㉘ …a Stop\'s removal had no answer as its process ended: its words ride the next turn as what may be a repeat, and the next process, which lists it still, is asked for it at once, with no second copy; so where nobody heard of that end, and where nobody can tell the two by their process; RED CONTROLS: that ask went to the process that ended, and it runs there too', [n, n2, n3].every((x) => x === 'marked/remove q-1') && nR === 'marked/' && nR3 === 'marked/', JSON.stringify({ n, n2, n3, nR, nR3 }));
  /** …the same as its sender had asked for it */
  const askedToo = async (file) => { const pulls = [], q = require(file).create({ dataDir: fs.mkdtempSync(path.join(ROOT, 'too-')), writer: { dirty() { }, durable: async () => true }, noteSpend() { }, releaseSpend() { }, log() { }, takeWaitMs: 20, pull: (cid, id, holder) => { pulls.push(id); return true; } }), e = q.noteWritten(X, { text: 'w', charged: { reason: 'peer-message' }, mark: { gid: 'g', upTo: 1 }, holder: '1' }); q.noteQueue(X, [its], '1', { fresh: true, keeps: true }); q.answer(e.id, { ok: true, mode: 'queued' }); await q.takeBack(X, { gid: 'g', upTo: 1 }); q.noteHandedBack(X, 'w', 'the agent ended while a Stop took it back', () => { }, true); q.handBackGone(X, () => { }); const had = pulls.length; q.noteHolder(X, '2', () => { }); q.noteQueue(X, [left], '2', { fresh: true, keeps: true }); return pulls.slice(had).join(); };
  const o = await askedToo(path.join(REPO, LEDGER)), oR = await askedToo(copyOf('not-watched', 'if (maybe && e.inThread) {', 'if (false) {'));
  ok('㉘ …the same where its sender had asked for it back; RED CONTROL: told that it is taken back, and it runs there', o === 'q-1' && oR === '', JSON.stringify({ o, oR }));
  /** …and where its process was asked and ended before it said so, and the next one has it no more */
  const cutOff = async (file) => { const q = require(file).create({ dataDir: fs.mkdtempSync(path.join(ROOT, 'cut-')), writer: { dirty() { }, durable: async () => true }, noteSpend() { }, releaseSpend() { }, log() { }, takeWaitMs: 20, pull: () => true }), e = q.noteWritten(X, { text: 'w', charged: { reason: 'peer-message' }, mark: { gid: 'g', upTo: 1 }, holder: '1', home: 'h' }); q.noteQueue(X, [its], '1', { fresh: true, keeps: true, home: 'h' }); q.answer(e.id, { ok: true, mode: 'queued' }); const said = await q.takeBack(X, { gid: 'g', upTo: 1 }); q.handBackGone(X, () => { }); q.noteHolder(X, '2', () => { }); q.noteQueue(X, [], '2', { fresh: true, keeps: true, home: 'h' }); return JSON.stringify([said, await q.takeBack(X, { gid: 'g', upTo: 1 })]); };
  const k = await cutOff(path.join(REPO, LEDGER)), kR = await cutOff(copyOf('cut-off', 'if (ran && takeAsked(e) && e.taken.cut) {', 'if (false) {'));
  ok('㉘ …its sender hears that it is taken back and that nobody knows whether it was read first; RED CONTROL: it is taken for one that ran', k === '[{"unknown":true},{"done":true,"maybe":true}]' && kR === '[{"unknown":true},{"no":"not-known"}]', JSON.stringify({ k, kR }));
  /** …and no later list of its home counts it as one that ran, for that ask may have taken it out: its sender's (and the conversation went on under another account), or a Stop's (`stop`) in a process that had not said its list yet */
  const saidToRun = async (file, stop) => {
    const ran = [], q = require(file).create({ dataDir: fs.mkdtempSync(path.join(ROOT, 'said-')), writer: { dirty() { }, durable: async () => true }, noteSpend: (r) => { if (r.carried) ran.push('ran'); }, releaseSpend() { }, log() { }, takeWaitMs: 20, pull: () => true });
    const e = q.noteWritten(X, { text: 'w', charged: { reason: 'peer-message' }, mark: { gid: 'g', upTo: 1 }, holder: '1', home: 'h' }), without = (holder, home) => { q.noteHolder(X, holder, () => { }); q.noteQueue(X, [], holder, { fresh: true, keeps: true, home }); };
    q.noteQueue(X, [its], '1', { fresh: true, keeps: true, home: 'h' }); q.answer(e.id, { ok: true, mode: 'queued' }); if (!stop) await q.takeBack(X, { gid: 'g', upTo: 1 }); q.handBackGone(X, () => { });
    if (stop) { q.noteHolder(X, '2', () => { }); q.noteHandedBack(X, 'w', 'the agent ended while a Stop took it back', () => { }, true); q.handBackGone(X, () => { }); } else without('2', 'other');
    without('3', 'h'); return ran.join();
  };
  const z = await saidToRun(path.join(REPO, LEDGER), false), z2 = await saidToRun(path.join(REPO, LEDGER), true), zR = await saidToRun(copyOf('ask-cut', '!(e.taken && e.taken.cut) && ', ''), false), zR2 = await saidToRun(copyOf('stop-cut', '    if (maybe) delete e.unlisted;', ''), true);
  ok('㉘ …and the next list of its home, which is without it, does not count it as one that ran, where its sender\'s ask or a Stop may have taken it out; RED CONTROLS: it is counted as one that ran', z === '' && z2 === '' && zR === 'ran' && zR2 === 'ran', JSON.stringify({ z, z2, zR, zR2 }));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
