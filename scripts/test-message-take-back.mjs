#!/usr/bin/env node
// test-message-take-back.mjs — B-0ec4 unit 1 (the owner's word, 主开发 r15152): AN AGENT TAKES BACK ITS OWN MESSAGE THAT ITS RECEIVER HAS
// NOT READ. In process, over the REAL store, groups engine, ladder, retry park, queued-wakes record, hand-over and resume start; the
// agent's wrapper is a stand-in that answers as data/bin's do (its words first, then `queue_op_result`); the real wrapper's own answer is
// read in test-queued-wake ⑦. THE LAWS, each with its leg and its red control (a patched copy of the module that holds the rule):
//   ① the one place «unread» is decided (PURE takeBackVerdict over deliveryOf's row), the words each reader sees
//   ② only the sender's own, only from who has not read it; the record keeps the row, the words stay for everybody else; no wake for it
//   ③ on its way = handed (a report or a post not confirmed yet); what a member read by itself is read
//   ④ a frame in the member's queue: the mark on disk, then the ask, then ONE winner by order; whole or not at all; what it cost stays
//      counted; a frame that came back to the stash; a restart in between; the wrappers' answers reach the record
//   ⑤ the wakes parked for it end with no turn (the pace's, a stopped member's resume, before and during its reopen)
//   ⑥ what hangs on it: an await, a dispatched brief, a hand-over that did not go
//   ⑦ what is kept, written and sent of it: a clear reaches every holder of the words, nothing changed is not written, a page hears its own part
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { pacedRig } from './lib/paced-wake-rig.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const G = require(path.join(REPO, 'src/channel-groups.js'));
const GE = require(path.join(REPO, 'src/server/groups-engine.js'));
const DELIVER = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const QW = require(path.join(REPO, 'src/server/queued-wakes.js'));
const ROOT = scratchDir('take-back');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const MUT = mutantCopies('take-back', REPO);
/** a patched copy of a module: ONE named edit, its anchor there exactly once (scratch.mjs anchored) */
const red = (rel, from, to, tag) => MUT.load(rel, anchored(read(rel), from, to, `${rel}: ${tag}`), tag);

const CLAIM_MS = require(path.join(REPO, 'src/turn-carry.js')).LIMITS.claimBoundMs;
const T0 = 1_790_000_000_000;
const cidOf = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [A, B, C, X, Z] = [1, 2, 3, 4, 9].map(cidOf);
const NAMES = { [A]: 'alpha', [B]: 'beta', [C]: 'gamma', [X]: 'xray' };   // Z is in no roster: a conversation nobody knows
const rigOf = pacedRig({ ROOT, T0, NAMES });
const turns = async (n = 3) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
/** a fact awaited under a counted ceiling (never a wall clock); a scene that does not form is red by its own name. After many empty turns each
 *  step leaves the disk some room: what is awaited may stand behind a write, and a loop with nothing to do turns faster than any disk */
async function until(pred, what) { for (let i = 0; i < 8000; i++) { const v = pred(); if (v) return v; await new Promise((r) => { if (i < 2000) setImmediate(r); else setTimeout(r, 1); }); } throw new Error('NOT FORMED: ' + what); }
/** a leg that throws is a red line by name, never the end of the run */
const leg = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name} — the scene did not form`, String((e && e.stack) || e).slice(0, 700)); } };

/** ONE hub. `be` = xray is a chat of that agent IN A TURN whose wrapper queues what it is sent (its verbs in its sidecar); without it xray
 *  is a Claude chat whose inbox takes a post at once. `onRemove(id)` = the stand-in wrapper's hand for a «remove» */
function world(name, { be = null, verbs = ['remove'], ...o } = {}) {
  const W = rigOf(name, { ...(be ? { peerOf: (cid) => (cid === X ? null : { name: cid, socketPath: '/dev/null' }) } : {}), ...o });
  Object.assign(W, { frames: [], removes: [], onRemove: null, left: [] });
  if (be) {
    fs.mkdirSync(path.join(W.dataDir, 'session-buffers'), { recursive: true });
    fs.writeFileSync(path.join(W.dataDir, 'session-buffers', 'w-xray.json'), JSON.stringify({ pid: process.pid, startedAt: Date.now(), mode: 'chat', backend: be, threadId: X, caps: { peerMessage: true, notificationSteer: false, queueVerbs: verbs } }));
    W.sessions.set('w-xray', { backend: be, backendSessionId: X, mode: 'chat', name: 'xray', host: null, socketPath: path.join(W.dataDir, 'cw-w-xray'), _isStreaming: true, _turnStateSeen: true, _turnOpenedAt: T0 - 60e3,
      pty: { write: (f) => { const m = JSON.parse(String(f)); if (m.type === 'queue-op') { W.removes.push(m.id); if (m.op === 'remove' && W.onRemove) W.onRemove(m.id); } else W.frames.push(m); } } });
  }
  W.row = (gid, rec, member = X) => G.deliveryOf(W.eng.get(gid), rec, { log: [rec] }).find((x) => x.member === member) || null;
  W.state = (gid, rec, member = X) => { const r = W.row(gid, rec, member); return r ? r.state : 'no-row'; };
  // the units the guard holds: every stamp, minus the reservations given back by their ids
  W.charged = () => { const back = new Set(W.releases.map((r) => r && r.reservation).filter(Boolean)); return W.notes.filter((n) => !n.carried && !n.ended && !(n.reservation && back.has(n.reservation))).length; };
  W.returned = () => W.releases.filter((r) => r && r.reservation).length;
  W.post = async (gid, from, text, extra = {}) => { W.c.now += 1000; const r = await W.eng.post({ group: gid, from, text, ...extra }); if (!r.ok) throw new Error('post: ' + JSON.stringify(r)); return r; };
  W.pair = async (from = A) => { W.c.now += 1000; const r = await W.eng.sendToAgent({ from, to: X, text: 'hello', wake: false }); if (!r.ok) throw new Error('pair: ' + JSON.stringify(r)); return r.group.id; };
  W.turnOf = async (cid) => { const rep = W.eng.reportsForTurn(cid, { budget: 4000 }); await W.eng.commitReports(cid, rep.marks); return rep; };
  /** a --wake into the running turn: written, listed by the wrapper under `id`, answered «queued» */
  W.queued = async (gid, from, text, id) => { const r = await W.post(gid, from, text, { wake: true }); W.left.push(id); W.list(); W.deliver.settleRpcDelivery(X, { ok: true, mode: 'queued' }); await turns(); return r.message; };
  W.list = () => W.deliver.noteQueueItems(X, W.left.map((id) => ({ id })), { fresh: true });
  /** the wrapper's «remove», as data/bin/agy-wrapper.js answers it: the words handed back, its answer, the queue as it stands */
  W.giveBack = (id, text) => { W.left = W.left.filter((x) => x !== id); const ours = W.deliver.noteHandedBack(X, text, 'removed from the queue before it was delivered'); W.deliver.noteQueueOp(X, { op: 'remove', id, ok: true }); W.list(); return ours; };
  /** …and when its turn began first: the item left, a turn started, «gone» */
  W.startsFirst = (id) => { W.left = W.left.filter((x) => x !== id); W.deliver.noteTurnEnded(X); W.list(); W.deliver.noteTurnStarted(X); W.deliver.noteQueueOp(X, { op: 'remove', id, ok: false, reason: 'gone' }); };
  W.onDisk = () => { try { return JSON.parse(fs.readFileSync(path.join(W.dataDir, 'msg-queued.json'), 'utf8')).entries; } catch { return null; } };
  return W;
}
const statesOf = (r) => (r.messages || []).map((m) => m.of.map((x) => `${x.name}:${x.state}${x.why ? '/' + x.why : ''}`).join(',')).join(' | ');
const textsSeen = (W, gid, by) => W.eng.read({ by, group: gid }).records.map((r) => r.text);

console.log('① the one place «unread» is decided, and the words (PURE)');
{
  const g0 = G.makeGroup({ id: 'g-0000d001', name: 'lane', createdBy: A, at: T0, members: [B, C], names: NAMES }).group;
  const rec = (at, author, kind = 'message', extra = {}) => ({ vendorId: 'v' + at, at, author: { id: author, name: author === G.OWNER ? 'User' : NAMES[author], isSelf: author === G.OWNER }, text: 'the plan of ' + at, mentions: [], raw: { kind, ...extra } });
  const r1 = rec(T0 + 100, A), r2 = rec(T0 + 200, C);
  const withOf = (patch) => { const g = JSON.parse(JSON.stringify(g0)); patch(g); return g; };
  const taken = withOf((g) => { g.takenBack = { [r1.vendorId]: { by: A, of: { [B]: { at: T0 + 150 } } } }; });
  const rows = G.deliveryOf(taken, r1, { log: [r1] });
  ok(rows.map((x) => `${x.name}:${x.state}`).join() === 'beta:taken-back,gamma:waiting' && rows[0].at === T0 + 150 && rows[0].by === 'alpha' && G.validateGroup(taken).ok === true, 'a copy taken back is that member\'s own row (who, when); the other member\'s still waits; the index is lawful in the store', rows);
  ok(G.reachesReport(taken, B, r1) === false && G.reachesReport(taken, C, r1) === true && G.wakeVerdict(taken, B, { ...r1, mentions: [{ id: B }] }).why === 'taken-back', 'no report and no wake hold it for beta; gamma\'s are as they were');
  const LINE = "  if (takenBackFrom(group, member, msg)) return { wake: false, why: 'taken-back' };";
  ok(red('src/channel-groups.js', LINE, '', 'a wake asks nothing of the index').wakeVerdict(taken, B, { ...r1, mentions: [{ id: B }] }).wake === true, 'RED CONTROL (the wake\'s own line cut): an owed wake of a message taken back would wake beta');
  const rep = G.reportFor(taken, [r1, r2], B, { also: () => true });
  ok(!!rep && !rep.text.includes(r1.text) && rep.text.includes(r2.text) && rep.upTo === r2.at, 'a report passes over it — not even an awaited one brings it back — and the marker moves past it');
  const NoRep = red('src/channel-groups.js', '!takenBackFrom(group, member, r) && (reachesReport(group, member, r) || (typeof also', '(reachesReport(group, member, r) || (typeof also', 'a report hands it on');
  ok(NoRep.reportFor(taken, [r1, r2], B, { also: () => true }).text.includes(r1.text), 'RED CONTROL (the report\'s own test cut): the awaited road hands the words out');
  // the verdict, one line each
  const seen = (up) => withOf((g) => { G.memberOf(g, B).reportedUpTo = up; });
  const inQueue = (...qs) => withOf((g) => { G.memberOf(g, B).queued = qs.map((q) => ({ from: T0, upTo: r1.at, at: r1.at, since: null, state: 'queued', ...q })); G.memberOf(g, B).reportedUpTo = Math.max(r1.at, ...qs.map((q) => q.upTo || 0)); });
  const held = (q) => inQueue(q), second = { from: r1.at, held: T0, upTo: r1.at + 50 };   // `second` = a wake composed while the first was on its way: its words begin before its `from`
  const v = (g, o = {}, m = B, mod = G) => { const x = mod.takeBackVerdict(g, m, r1, o); return x.no || x.do; };
  const table = { mark: v(g0), author: v(g0, {}, A), already: v(taken), read: v(seen(r1.at)), saw: v(g0, { saw: [[T0, r1.at]] }), kept: v(withOf((g) => { G.memberOf(g, B).saw = [[T0, r1.at]]; })), way: v(g0, { onItsWay: [[T0, r1.at]] }), older: v(g0, { onItsWay: [[T0, r1.at - 1]] }), pull: v(held({})), back: v(held({ state: 'restashed' })), jump: v(held({ jump: true })), dropped: v(held({ state: 'dropped' })), jumpBack: v(held({ jump: true, state: 'restashed' })), wayPast: v(held({}), { onItsWay: [[r1.at, r1.at + 50]] }) };
  ok(JSON.stringify(table) === JSON.stringify({ mark: 'mark', author: 'not-addressed', already: 'already', read: 'read', saw: 'read', kept: 'read', way: 'on-its-way', older: 'mark', pull: 'pull', back: 'pull', jump: 'jump', dropped: 'mark', jumpBack: 'pull', wayPast: 'pull' }),
    'THE ONE VERDICT: nothing left the hub ⇒ marked; read (by a report, or by the member\'s own read) / on its way / a jump ⇒ too late by name; a frame waiting or handed back (a jump handed back too) ⇒ asked out, whatever newer report is on its way; a dropped copy ⇒ marked', table);
  // …and a message that stands in more than one copy: each is asked
  const copies = { beside: v(held({}), { onItsWay: [[T0, r1.at + 50]] }), twice: v(inQueue({}, second)), backToo: v(inQueue({ state: 'restashed' }, second)), firstGone: v(inQueue({ state: 'dropped' }, second)), secondGone: v(inQueue({}, { ...second, state: 'dropped' })) };
  ok(JSON.stringify(copies) === JSON.stringify({ beside: 'on-its-way', twice: 'shares-frame', backToo: 'shares-frame', firstGone: 'shares-frame', secondGone: 'pull' }), 'MORE THAN ONE COPY: a frame that waits and an answer on its way that holds the message too ⇒ on its way; two frames, or one whose words hold it without answering for it ⇒ «shares a frame»; the other copy gone ⇒ the one left is asked out', copies);
  const OneCopy = red('src/channel-groups.js', "  if (copies.length > 1 || copies[0] !== q) return { no: 'shares-frame' };", '', 'one copy is asked');
  ok(v(inQueue({}, second), {}, B, OneCopy) === 'pull', 'RED CONTROL (one copy asked): the first frame is taken out and told so, and the second hands the words over');
  const unsure = G.takeBackVerdict(g0, B, r1, { wasOut: [[T0, r1.at]] }), both = G.takeBackVerdict(g0, B, r1, { wasOut: [[T0, r1.at]], onItsWay: [[T0, r1.at]] }), pullUnsure = G.takeBackVerdict(held({}), B, r1, { wasOut: [[T0, r1.at]] });
  ok(unsure.do === 'mark' && unsure.maybe === true && both.no === 'on-its-way' && pullUnsure.do === 'pull' && pullUnsure.maybe === true && G.takeBackVerdict(g0, B, r1, { wasOut: [[T0, r1.at - 1]] }).maybe === undefined, 'a report nobody confirmed within the bound: its messages wait again and are taken back as «may have been read», from a frame too; one still open ⇒ too late', { unsure, both, pullUnsure });
  const sure = G.takeBackVerdict(taken, B, r1), unsureBefore = G.takeBackVerdict(withOf((g) => { g.takenBack = { [r1.vendorId]: { by: A, of: { [B]: { at: T0 + 150, maybe: true } } } }; }), B, r1);
  const Certain = red('src/channel-groups.js', "return { no: 'already', at: row.at, ...(row.maybe ? { maybe: true } : {}) };", "return { no: 'already', at: row.at };", 'an earlier take-back told as certain');
  ok(sure.no === 'already' && sure.maybe === undefined && unsureBefore.no === 'already' && unsureBefore.maybe === true && Certain.takeBackVerdict(withOf((g) => { g.takenBack = { [r1.vendorId]: { by: A, of: { [B]: { at: T0 + 150, maybe: true } } } }; }), B, r1).maybe === undefined, 'asked for a second time, one that may have been read is still told so; RED: a verdict without the mark reads as certain', { sure, unsureBefore });
  ok([...Object.values(table), ...Object.values(copies)].every((x) => x === 'mark' || x === 'pull' || G.TAKE_BACK_NO.includes(x)), 'every «too late» is of the closed list');
  const NoWay = red('src/channel-groups.js', "  if (inOne(onItsWay)) return { no: 'on-its-way' };", '', 'on its way is not asked');
  ok(NoWay.takeBackVerdict(g0, B, r1, { onItsWay: [[T0, r1.at]] }).do === 'mark', 'RED CONTROL (on its way not asked): the row alone says «waiting» and a message already composed for a turn is told taken back');
  // a frame goes whole or not at all
  const log = [rec(T0 + 90, A, 'rename'), r1, r2, rec(T0 + 300, G.OWNER), rec(T0 + 400, A, 'invite', { member: B })];
  const fr = (upTo, wanted, from = T0 + 50) => { const l = G.frameOthers(withOf((g) => { G.memberOf(g, B).queued = [{ from, upTo, state: 'queued' }]; }), B, upTo, log, new Set(wanted)); return l && l.map((x) => x.vendorId.slice(-3)).join(); };
  ok(fr(r1.at, [r1.vendorId]) === '' && fr(r2.at, [r1.vendorId]) === '200' && fr(r2.at, []) === '100,200' && fr(T0 + 300, [r1.vendorId, r2.vendorId]) === '300' && fr(T0 + 400, [r1.vendorId, r2.vendorId, 'v' + (T0 + 300)]) === '400' && G.frameOthers(g0, B, 5, log, new Set()) === null,
    'WHAT ELSE A FRAME HOLDS: another sender\'s, a message of the caller\'s own it did not name, the person\'s, the line that invited the member — each keeps the frame; a rename keeps nothing; no such frame ⇒ null');
  // …the words a second wake holds once more (from `held` on) are the first frame's to answer for — but where that one was dropped, this is the only copy left
  const frTwo = (state) => G.frameOthers(withOf((g) => { G.memberOf(g, B).queued = [{ from: T0 + 50, upTo: r1.at, state }, { from: r1.at, held: T0 + 50, upTo: r2.at, state: 'queued' }]; }), B, r2.at, log, new Set([r2.vendorId])).map((x) => x.vendorId.slice(-3)).join();
  ok(frTwo('queued') === '' && frTwo('restashed') === '' && frTwo('dropped') === '100', 'the second of two frames that hold one message: it may go while the first one answers for that message, and stays where the first was dropped', [frTwo('queued'), frTwo('restashed'), frTwo('dropped')]);
  // a stretch a turn read while a frame still answers for it
  const met = { reportedUpTo: r2.at, queued: [{ from: r1.at, upTo: r2.at, state: 'queued' }] }, free = { reportedUpTo: r2.at };
  G.readBeside(met, T0, r1.at); const none0 = met.saw; G.readBeside(met, T0, r2.at); G.readBeside(met, null, r2.at); G.readBeside(free, T0, r2.at);
  ok(none0 === undefined && JSON.stringify(met.saw) === JSON.stringify([[T0 + 1, r2.at]]) && free.saw === undefined && G.sawRecord(met, r2.at) && !G.sawRecord(met, T0), 'what a turn read beside a frame that holds it too is kept on the row; where no frame answers for any of it the marker says it alone', { met, free });
  // …and what it never held: a member that reads only what names it was handed no plain line of another's
  const frM = (reach, patch = () => { }, l = log.slice(0, 3)) => G.frameOthers(withOf((g) => { G.memberOf(g, B).queued = [{ from: T0 + 50, upTo: r2.at, state: 'queued', ...(reach ? { reach } : {}) }]; patch(g); }), B, r2.at, l, new Set([r1.vendorId])).length;
  const named = [log[0], r1, { ...r2, mentions: [{ id: B }] }], waited = (g) => { g.awaits = { 'v-q': { by: B, at: T0 + 60, until: T0 + 9e9, answeredAt: r2.at, wokeAt: r2.at } }; };
  ok(frM('mention') === 0 && frM(null) === 1 && frM('mention', () => { }, named) === 1 && frM('mention', waited) === 1, 'a member that reads only what names it: another\'s plain line in that stretch was never in its frame and keeps nothing; a line that names it, or an awaited answer, does — a row that does not say its mode is read as holding everything', [frM('mention'), frM(null), frM('mention', () => { }, named), frM('mention', waited)]);
  // …a line the member may have read by itself is another's line all the same: that note may say more than was read (a job reads with its conversation's token)
  const saw = (mod) => mod.frameOthers(withOf((g) => { Object.assign(G.memberOf(g, B), { saw: [[r2.at, r2.at]], queued: [{ from: T0 + 50, upTo: r2.at, state: 'queued' }] }); }), B, r2.at, log.slice(0, 3), new Set([r1.vendorId])).length;
  const Trusts = red('src/channel-groups.js', "    const kind = (r.raw && r.raw.kind) || 'message';\n    if (kind !== 'message') return kind === 'invite'", "    if (sawRecord(m, Number(r.at))) return false;\n    const kind = (r.raw && r.raw.kind) || 'message';\n    if (kind !== 'message') return kind === 'invite'", 'a line noted as read keeps nothing');
  ok(saw(G) === 1 && saw(Trusts) === 0, 'another\'s line that is only NOTED as read keeps the frame — RED CONTROL (the note taken for a reading): the frame is pulled, and the other sender\'s words go with it', [saw(G), saw(Trusts)]);
  const outOf = withOf((g) => { Object.assign(G.memberOf(g, B), { reportedUpTo: r2.at, reportedAt: r2.at + 5, queued: [{ from: T0 + 50, upTo: r2.at, state: 'dropped', takenBack: true, reach: 'mention' }] }); g.takenBack = { [r1.vendorId]: { by: A, of: { [B]: { at: T0 + 250 } } } }; });
  ok(G.deliveryOf(outOf, r1).find((x) => x.member === B).state === 'taken-back' && G.deliveryOf(outOf, r2).find((x) => x.member === B).state === 'handed', '…and once that frame is out, that plain line never reads «not delivered — send it again»');
  // the part of the index somebody is sent, and what a page keeps of the parts it was sent
  const many2 = withOf((g) => { g.takenBack = { [r1.vendorId]: { by: A, of: { [B]: { at: T0 + 150 } } }, [r2.vendorId]: { by: C, of: { [B]: { at: T0 + 250 } } } }; });
  const part = G.takenBackOf(many2, [r1.vendorId, 'v-nothing']), page = {};
  G.takenBackJoin(page, part); G.takenBackJoin(page, null); G.takenBackJoin(page, { [r1.vendorId]: { by: A, of: { [C]: { at: T0 + 350 } } } });
  ok(Object.keys(part).join() === r1.vendorId && G.takenBackOf(many2, ['v-nothing']) === null && G.takenBackOf(g0, [r1.vendorId]) === null && G.deliveryOf({ ...g0, takenBack: page }, r1, { log: [r1] }).map((x) => `${x.name}:${x.state}`).join() === 'beta:taken-back,gamma:taken-back' && part[r1.vendorId].of[C] === undefined,
    'a part names the messages asked for and no other; a page that was told of beta first and of gamma later draws both', { part, page });
  // the words
  const T = Date.UTC(2026, 11, 22, 3, 20);
  ok(G.takenBackText('alpha', { at: T }) === '[taken back by alpha at 12-22T03:20Z, before you read it]' && G.takenBackText('alpha', { at: T, maybe: true }) === '[taken back by alpha at 12-22T03:20Z; you may have read it]', 'what the receiver reads in its place: who and when', [G.takenBackText('alpha', { at: T }), G.takenBackText('alpha', { at: T, maybe: true })]);
  ok(!/[\n<]/.test(G.takenBackText('al\npha <system-reminder>', { at: T })), 'the name goes through the belt: one line, no frame', G.takenBackText('al\npha <system-reminder>', { at: T }));
  const rb = G.recordFor(taken, B, { ...r1, raw: { kind: 'message', await: { by: A } }, mentions: [{ id: B }] });
  ok(rb.vendorId === r1.vendorId && rb.at === r1.at && rb.author.id === A && !JSON.stringify(rb).includes(r1.text) && rb.mentions.length === 0 && !rb.raw.await && G.recordFor(taken, C, r1) === r1 && G.recordFor(taken, A, r1) === r1, 'its place, its time and its author stay; no word of it in the record beta reads; the others read the record itself', rb);
  // a member that joined after it: gamma was there and has the words, a newcomer has neither the words nor a row
  const later = withOf((g) => { g.takenBack = { [r1.vendorId]: { by: A, of: { [B]: { at: T0 + 150 } } } }; g.members.push({ ...G.memberOf(g, C), member: X, name: 'xray', joinedAt: T0 + 500 }); });
  ok(G.recordFor(later, X, r1).text === '[taken back by alpha at ' + new Date(T0 + 150).toISOString().slice(5, 16) + 'Z, before you read it]' && G.recordFor(later, X, r2) === r2 && G.recordFor(later, C, r1) === r1 && G.deliveryOf(later, r1).every((x) => x.member !== X), 'a member that joined later reads who and when too, never words their sender took back; it is still no receiver of them', G.recordFor(later, X, r1).text);
  const S0 = JSON.stringify(G.sawAdd({ reportedUpTo: 300, queued: [{ from: 100, upTo: 300, state: 'dropped' }] }, 110, 200));
  ok(S0 === '[[110,200]]', 'what it read of a frame that was dropped is kept: the marker is past those records and nobody handed them', S0);
  const S1 = G.sawAdd({ reportedUpTo: 100, saw: [[50, 120]] }, 110, 200), many = { saw: Array.from({ length: G.SAW_MAX }, (_, i) => [i * 10, i * 10 + 1]) };
  ok(JSON.stringify(S1) === '[[50,200]]' && JSON.stringify(G.sawAdd({ reportedUpTo: 300 }, 110, 200)) === '[]' && G.sawAdd(many, 9000, 9001).length === G.SAW_MAX && G.sawRecord({ saw: G.sawAdd(many, 9000, 9001) }, 5) === true, 'what a member read by itself: joined, dropped once the marker says it, bounded — past the bound more is called read, never less');
  ok(G.awaitState({ raw: { await: { by: A, until: T0 + 9e9 } } }, { by: A, at: T0, until: T0 + 9e9, takenAt: T0 + 5 }, T0 + 10).state === 'expired', 'a question taken back from everyone awaits nobody');
  const W = await import(pathToFileURL(path.join(REPO, 'src/lib/channel-words.js')).href);
  const row = { member: B, name: 'beta', state: 'taken-back', by: 'alpha', at: T }, time = () => '03:20';
  const inTongue = async (f) => { const d = (await import(pathToFileURL(path.join(REPO, 'src/lib', f)).href)).default; return (k, p = {}) => String(d[k] === undefined ? 'NO KEY ' + k : d[k]).replace(/\{(\w+)\}/g, (_, x) => String(p[x])); };
  const en = (k, p = {}) => k.replace(/\{(\w+)\}/g, (_, x) => String(p[x]));
  const zh = await inTongue('i18n-zh.js'), ja = await inTongue('i18n-ja.js');
  const said = [en, zh, ja].map((t) => [W.deliveryRowText(row, { t, time }), W.deliveryRowText({ ...row, maybe: true }, { t, time })]);
  ok(said[0][0] === 'Taken back by alpha before beta read it · 03:20' && said[0][1] === 'Taken back by alpha · 03:20 — beta may have read it' && said.slice(1).every((x) => x.every((s) => !s.startsWith('NO KEY') && s.includes('alpha') && s.includes('beta') && s.includes('03:20'))), 'the person\'s line under the message, in the three languages', said);
  const two = W.deliveryLineText([row, { member: C, name: 'gamma', state: 'waiting' }], { t: en, tc: (c, k, p) => en(k, p), time }), one = W.deliveryLineText([row], { t: en, tc: (c, k, p) => en(k, p), time });
  ok(!!two && /1 taken back/.test(two.text) && two.tone === 'waiting' && !!one && one.tone === 'none', 'several receivers: counted; a line whose only copy was taken back is no «read» and no «waiting»', { two, one });
}

console.log('② only the sender\'s own, only from who has not read it');
await leg('② a quiet message', async () => {
  const W = world('quiet');
  const gid = await W.pair(); await W.turnOf(X);
  const s = await W.post(gid, A, 'the first plan'), s2 = await W.post(gid, A, 'the second plan');
  const before = W.eng.listFor(X).find((g) => g.id === gid).unread;
  const r = await W.eng.takeBack({ by: A, to: 'xray', ids: [s.message.vendorId] });
  ok(r.ok === true && statesOf(r) === 'xray:taken-back' && r.group.id === gid && r.group.pair === true && W.state(gid, s.message) === 'taken-back' && W.state(gid, s2.message) === 'waiting', 'one message named, taken back by the receiver\'s name; the other waits as it did', r);
  ok(before === 2 && W.eng.listFor(X).find((g) => g.id === gid).unread === 1 && W.eng.reportsForTurn(X, { preview: true }).pending.length === 1, 'it leaves the receiver\'s unread count and the list of what waits for it at once');
  const mine = textsSeen(W, gid, A), theirs = textsSeen(W, gid, X), owners = textsSeen(W, gid, G.OWNER);
  ok(mine.includes('the first plan') && owners.includes('the first plan') && !theirs.includes('the first plan') && theirs.length === mine.length && theirs.filter((t) => /^\[taken back by alpha at \d\d-\d\dT\d\d:\d\dZ, before you read it\]$/.test(t)).length === 1, 'the log is append-only: the sender and the person read the words; the receiver reads who and when in the same place, never a hole', theirs);
  const W2 = world('quiet-2'), gid2 = await W2.pair(); await W2.turnOf(X);
  const q1 = await W2.post(gid2, A, 'one to go'); await W2.eng.takeBack({ by: A, to: gid2, ids: [q1.message.vendorId] });
  const none = W2.eng.reportsForTurn(X);
  const q2 = await W2.post(gid2, A, 'one to stay');
  const rep = await W2.turnOf(X);
  ok(none.text === '' && rep.text.includes('one to stay') && !rep.text.includes('one to go') && W2.state(gid2, q2.message) === 'handed' && W2.state(gid2, q1.message) === 'taken-back', 'taken back alone it makes no report at all; the next message\'s report holds only that one, and the row stays «taken back» once the marker passed it');
  ok(W.auths.length === 0 && W.posts.length === 0 && W2.auths.length === 0 && W2.posts.length === 0, 'nobody was woken and nothing was asked of the spending ceiling');
  const nothing = await W2.eng.takeBack({ by: A, to: gid2 });
  ok(nothing.ok === true && nothing.messages.length === 0 && nothing.latest.text === 'one to stay' && nothing.latest.of[0].state === 'handed', 'unnamed, with nothing waiting: it says what became of the newest one', nothing);
  W.close(); W2.close();
});
await leg('② whose it is', async () => {
  const W = world('whose');
  const gid = await W.group('trio', A, [B, X]);
  await W.turnOf(X); await W.turnOf(B);
  const s = await W.post(gid, A, 'from alpha'), o = await W.post(gid, G.OWNER, 'from the person');
  const byX = await W.eng.takeBack({ by: X, to: gid, ids: [s.message.vendorId] }), byA = await W.eng.takeBack({ by: A, to: gid, ids: [o.message.vendorId, 'v-nothing'] });
  const many = await W.eng.takeBack({ by: A, to: gid, ids: Array.from({ length: 201 }, (_, i) => 'v-' + i).concat(s.message.vendorId) });
  ok(many.ok === false && many.code === 'too-many' && W.state(gid, s.message) === 'waiting', 'more messages than one call takes: refused by name with nothing taken back, never the first two hundred in silence', many);
  ok(byX.messages[0].unknown === true && byX.messages[0].of.length === 0 && byA.messages.every((m) => m.unknown === true && !m.text) && W.state(gid, s.message) === 'waiting' && W.state(gid, o.message) === 'waiting', 'another sender\'s and the person\'s answer as one that is not there: the same words, nothing of them told, nothing moved', { byX, byA });
  const byOwner = await W.eng.takeBack({ by: G.OWNER, to: gid }), byZ = await W.eng.takeBack({ by: Z, to: gid });
  ok(byOwner.ok === false && byOwner.code === 'bad-member' && byZ.ok === false && W.state(gid, s.message) === 'waiting', 'never through the person\'s door, never by a conversation that is not in the group', { byOwner, byZ });
  await W.turnOf(B);
  const unnamed = await W.eng.takeBack({ by: A, to: gid }), stood = W.state(gid, s.message), r = await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] });
  ok(unnamed.messages.length === 0 && unnamed.latest.text === 'from alpha' && stood === 'waiting', 'beta has read it: an ask that names no message leaves it where it is, and says where that is', unnamed);
  ok(statesOf(r) === 'beta:too-late/read,xray:taken-back' && W.state(gid, s.message, B) === 'handed' && textsSeen(W, gid, B).includes('from alpha') && !textsSeen(W, gid, X).includes('from alpha') && W.state(gid, o.message) === 'waiting', 'in a group each receiver is judged alone: beta had read it — too late, by name — xray had not', statesOf(r));
  const again = await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] });
  ok(statesOf(again) === 'beta:too-late/read,xray:too-late/already', 'asked twice: «already»', statesOf(again));
  const M = world('whose-cut', { GE: red('src/server/groups-engine.js', 'const own = records.filter((r) => G.spokenBy(r) === by);', 'const own = records.filter((r) => G.spokenBy(r) !== null);', 'whose it is is not asked') });
  const gm = await M.group('trio', A, [B, X]); await M.turnOf(X); const sm = await M.post(gm, A, 'from alpha');
  ok(statesOf(await M.eng.takeBack({ by: B, to: gm, ids: [sm.message.vendorId] })).includes('xray:taken-back'), 'RED CONTROL (whose it is not asked): beta takes alpha\'s message away from xray');
  // the pair of a receiver nobody can reach now is found among the caller's OWN pairs only
  const P = world('stopped-pair'), gp = await P.pair(); await P.turnOf(X); const sp = await P.post(gp, A, 'for one who left');
  const e2 = GE.create({ store: P.store, deliver: P.deliver, broadcast: () => { }, now: () => P.c.now, roster: () => [A, B].map((cid) => ({ cid, name: NAMES[cid], groups: ['tg1'], reachability: null })), groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } });
  const asB = [await e2.takeBack({ by: B, to: 'xray' }), await e2.takeBack({ by: B, to: X }), await e2.takeBack({ by: B, to: gp })];
  ok(asB.every((x) => x.ok === false && !JSON.stringify(x).includes('one who left')) && P.state(gp, sp.message) === 'waiting', 'a pair the caller is not in is never found: not by the name, not by the conversation, not by its own id', asB);
  ok(statesOf(await e2.takeBack({ by: A, to: 'xray' })) === 'xray:taken-back', '…and the one who is in it finds it by the name, also while xray is stopped');
  W.close(); M.close(); P.close();
});
await leg('② the storage refuses the write', async () => {
  const scene = async (tag, ge, be = null) => {
    const W = world('unkept-' + tag, { ...(ge ? { GE: ge } : {}), ...(be ? { be } : {}) }), gid = await W.pair(); await W.turnOf(X);
    const s = be ? await W.queued(gid, A, 'kept in memory', 'k1') : (await W.post(gid, A, 'kept in memory')).message;
    W.onRemove = (id) => setImmediate(() => W.giveBack(id, W.frames[0].text));
    const up = W.store.groups.update; W.store.groups.update = async (fn) => { await up(fn); throw Object.assign(new Error('Saved, but not on disk yet'), { code: 'not-durable', applied: true }); };
    let r = null, threw = null; try { r = await W.eng.takeBack({ by: A, to: gid, ids: [s.vendorId] }); } catch (e) { threw = e.code; }
    W.store.groups.update = up; await turns();
    const out = { r: r && statesOf(r), notOnDisk: r && r.notOnDisk === true, threw, state: W.state(gid, s), asked: W.removes.length }; W.close(); return out;
  };
  const q = await scene('quiet'), f = await scene('frame', null, 'antigravity');
  ok(q.r === 'xray:taken-back' && q.notOnDisk && q.state === 'taken-back' && f.r === 'xray:taken-back' && f.notOnDisk && f.asked === 1, 'the marks stand in memory and are written later: the answer says taken back, not on disk yet — a waiting frame is still asked out', { q, f });
  const x = await scene('cut', red('src/server/groups-engine.js', '      catch (e) { if (!step) throw e; unkept = !step.refusal && !step.again; }', '      catch (e) { throw e; }', 'a refused write is an error'));
  ok(x.threw === 'not-durable' && x.state === 'taken-back', 'RED CONTROL (the refusal thrown): the sender is told it failed, and the message is gone', x);
});
await leg('② no wake for it, whatever else waits', async () => {
  const scene = async (tag, ge) => {
    const W = world('nowake-' + tag, ge ? { GE: ge } : {});
    const gid = await W.pair(); await W.turnOf(X);
    await W.post(gid, A, 'this one waits');
    const s = await W.post(gid, A, 'this one goes back');
    await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] });
    const w = await W.eng.wake(gid, X, s.message, 'mention');   // its post landed, its wake comes a step later
    const out = { ok: w.ok, reason: w.reason, posts: W.posts.length, auths: W.auths.length };
    W.close(); return out;
  };
  const r = await scene('head', null);
  ok(r.ok === false && r.reason === 'its sender took the message back' && r.posts === 0 && r.auths === 0, 'taken back between its post and its wake: no post, no unit asked — the other message waits for a turn of its own', r);
  const CUT = "    if (G.takenBackFrom(g, member, rec)) return { ok: false, reason: 'its sender took the message back', ...early('nothing') };";
  const x = await scene('cut', red('src/server/groups-engine.js', CUT, '', 'a wake of a message taken back goes'));
  ok(x.posts === 1, 'RED CONTROL (that line cut): xray is woken for a message it will never be shown, its turn billed', x);
});

console.log('③ on its way is handed');
await leg('③ a report on its way', async () => {
  const W = world('report');
  const gid = await W.pair(); await W.turnOf(X);
  const s = await W.post(gid, A, 'handed to a hook');
  const rep = W.eng.reportsForTurn(X);
  const st = W.state(gid, s.message), r = await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] });
  ok(rep.text.includes('handed to a hook') && st === 'waiting' && statesOf(r) === 'xray:too-late/on-its-way' && W.state(gid, s.message) === 'waiting', 'a report composed for a turn and not confirmed yet: the page still says «waiting», its sender hears «too late — on its way»', statesOf(r));
  await W.eng.commitReports(X, rep.marks);
  ok(statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] })) === 'xray:too-late/read' && textsSeen(W, gid, X).includes('handed to a hook'), '…the turn confirms it: read, and the words stay for the one that read them');
  const s2 = await W.post(gid, A, 'composed, not sent'), rep2 = W.eng.reportsForTurn(X);
  W.eng.reportsNotSent(X, rep2.marks);
  ok(statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [s2.message.vendorId] })) === 'xray:taken-back', 'a report that did not go gives its messages back to their senders');
  W.close();
  const lost = async (tag, ge) => {
    const L = world('lost-' + tag, ge ? { GE: ge } : {}), gl = await L.pair(); await L.turnOf(X);
    const sl = await L.post(gl, A, 'in an answer nobody confirmed'); L.eng.reportsForTurn(X);
    const ask = async () => { const x = await L.eng.takeBack({ by: A, to: gl, ids: [sl.message.vendorId] }); return statesOf(x) + (x.messages[0].of[0].maybe ? '+maybe' : ''); };
    L.c.now += CLAIM_MS - 1; const inTime = await ask(); L.c.now += 1; const after = await ask(), reads = textsSeen(L, gl, X).slice(-1)[0], row = L.row(gl, sl.message);
    L.close(); return { inTime, after, reads, maybe: !!(row && row.maybe) };
  };
  const l = await lost('head'), lx = await lost('cut', red('src/server/groups-engine.js', 'fresh = (x) => x.at === null || t - x.at < UNCONFIRMED_MS,', 'fresh = () => true,','an unconfirmed answer holds it for good'));
  ok(l.inTime === 'xray:too-late/on-its-way' && l.after === 'xray:taken-back+maybe' && l.maybe && /^\[taken back by alpha at .*; you may have read it\]$/.test(l.reads), 'an answer no turn confirmed within its bound: its messages wait for the next report, so they are taken back — and everybody is told they may have been read', l);
  ok(lx.after === 'xray:too-late/on-its-way', 'RED CONTROL (no bound): «on its way» for good, while it waits', lx);
});
await leg('③ the prompt route fails after it composed the report', async () => {
  const src = read('src/agent-routes.js'), route = src.slice(src.indexOf("app.get('/api/agent/prompt-context'"), src.indexOf('// THE CONFIRM DOOR (lane report-mark-on-ack'));
  ok(/reportUnsent = \(\) => ge\.reportsNotSent\?\.\(myCid, marks\); \}/.test(route) && /\} catch \(e\) \{ if \(reportUnsent && !res\.headersSent\) reportUnsent\(\); res\.json\(\{ success: true, context: '' \}\); \}\n\}\);\n$/.test(route), 'its answer goes out empty, so the engine hears that the report did not go (pinned in the route\'s own text)');
});
await leg('③ a report that did not fit the answer of its turn', async () => {
  const scene = async (tag, ar) => {
    const W = world('unfit-' + tag), gid = await W.pair(); await W.turnOf(X); const s = await W.post(gid, A, 'more than this answer holds');
    const routes = {}, said = console.warn; let composed = 0;
    Object.assign(W.sessions.get('w-xray'), { agentToken: 'vsst_take_back', cwd: '/tmp', _toolsIntroSeen: true, _mgrIntroSeen: true });
    const ge = { ...W.eng, reportsForTurn: (cid, o) => { const r = W.eng.reportsForTurn(cid, o); composed++; return { ...r, text: r.text + 'x'.repeat(12000) }; } };   // larger than whatever is left
    ar.setupAgentRoutes({
      app: { get: (u, h) => { routes['GET ' + u] = h; }, post() { }, put() { }, delete() { }, use() { } }, activeSessions: W.sessions,
      tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '' }, sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() { } }, SessionStatusManager: { renderNotices: () => '' },
      userTodos: {}, sessionStatusKey: (x) => 'claude:' + x.claudeSessionId, serverSetting: (k) => (k === 'agents.perTurnToolReminder' ? false : undefined),
      integrationEnabled: () => true, scheduleCtxSync() { }, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: null, getGroups: () => ge,
    });
    let ctx = ''; console.warn = () => { };
    try { ctx = await new Promise((res) => { routes['GET /api/agent/prompt-context']({ headers: { authorization: 'Bearer vsst_take_back' }, query: {} }, { json: (o) => res(String(o.context || '')), status() { return this; } }); }); } finally { console.warn = said; }
    const out = { composed, told: ctx.includes('more than this answer holds'), r: statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] })) }; W.close(); return out;
  };
  const h = await scene('head', require(path.join(REPO, 'src/agent-routes.js'))), x = await scene('cut', red('src/agent-routes.js', 'ge.reportsNotSent?.(myCid, rep.marks); console.warn(`[groups] next-turn report (', 'console.warn(`[groups] next-turn report (', 'a report left out of the answer says nothing'));
  ok(h.composed === 1 && !h.told && h.r === 'xray:taken-back', 'the prompt hook\'s answer had no room for the report: its messages wait for the next turn, and are their sender\'s to take back', h);
  ok(x.composed === 1 && !x.told && x.r === 'xray:too-late/on-its-way', 'RED CONTROL (the engine not told): «on its way» for words that answer left out', x);
});
await leg('③ read by itself', async () => {
  const W = world('itself');
  const gid = await W.pair(); await W.turnOf(X);
  const s = await W.post(gid, A, 'read on purpose');
  const st0 = textsSeen(W, gid, X).includes('read on purpose');
  const r = await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] });   // in the same step as that read: nothing of it is on disk yet
  ok(st0 && statesOf(r) === 'xray:too-late/read' && W.state(gid, s.message) === 'waiting', 'xray read it with its own «read», no report has: too late (the page goes on saying «waiting», as it did)', statesOf(r));
  await W.store.groups.update(() => { });
  const kept = G.memberOf(W.store.groups.live().groups[gid], X).saw;
  const e2 = GE.create({ store: W.store, deliver: W.deliver, broadcast: () => { }, now: () => W.c.now, roster: () => Object.entries(NAMES).map(([cid, name]) => ({ cid, name, groups: ['tg1'], reachability: null })), groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } });
  ok(Array.isArray(kept) && kept.length === 1 && statesOf(await e2.takeBack({ by: A, to: gid, ids: [s.message.vendorId] })) === 'xray:too-late/read', 'the next process knows it too: it is on the member\'s row', kept);
  const NoSaw = red('src/server/groups-engine.js', '    if (by !== G.OWNER) noteReadByItself(rg.group, by, records);\n', '', 'a read on purpose is not kept');
  const M = world('itself-cut', { GE: NoSaw }), gm = await M.pair(); await M.turnOf(X);
  const sm = await M.post(gm, A, 'read on purpose'); textsSeen(M, gm, X);
  ok(statesOf(await M.eng.takeBack({ by: A, to: gm, ids: [sm.message.vendorId] })) === 'xray:taken-back', 'RED CONTROL (that read not kept): the sender is told «before xray read it», and it had');
  W.close(); M.close();
});
await leg('③ a post in flight', async () => {
  const scene = async (tag, answer, ge, far = false) => {   // `far`: xray lives on a paired machine, whose agent is asked to post
    let open = null, entered = false; const gate = new Promise((r) => { open = r; }), wire = async () => { entered = true; await gate; if (answer instanceof Error) throw answer; return answer; };
    const W = world('post-' + tag, { ...(ge ? { GE: ge } : {}), ...(far ? { peerOf: (cid) => (cid === X ? null : { name: cid, socketPath: '/dev/null' }), hosts: { get: () => ({}), deviceBounded: async () => ({ peerPost: wire }) } } : {}) });
    const gid = await W.pair(); await W.turnOf(X);
    if (!far) W.answers.push(wire);
    const p = W.post(gid, A, 'on the wire', { wake: true });
    await until(() => entered, 'the post reached the wire');
    const rec = W.eng.read({ by: A, group: gid }).records.slice(-1)[0];
    const during = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [rec.vendorId] }));
    open(); await p; await turns();
    const after = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [rec.vendorId] })), state = W.state(gid, rec);
    W.c.now += CLAIM_MS; const z = await W.eng.takeBack({ by: A, to: gid, ids: [rec.vendorId] }), later = statesOf(z) + (z.messages[0].of[0].maybe ? '+maybe' : '');
    W.close(); return { during, after, state, later };
  };
  const landed = await scene('landed', { ok: true, phase: 'written' }), PART = { ok: false, phase: 'write', transient: true, reason: 'timeout' }, silent = await scene('silent', PART), refused = await scene('refused', { ok: false, phase: 'connect', reason: 'nobody listens' });
  ok(landed.during === 'xray:too-late/on-its-way' && landed.after === 'xray:too-late/read' && landed.state === 'handed', 'THE DELIVERY FIRST: the wake is on the wire ⇒ too late, and it lands as read', landed);
  ok(silent.during === 'xray:too-late/on-its-way' && silent.after === 'xray:too-late/on-its-way' && silent.later === 'xray:taken-back+maybe', 'the socket took part of the frame and no more ⇒ it may have landed: too late at first, and past the bound taken back as «may have been read», never «before xray read it»', silent);
  const lost = () => new Error('peer-post timeout'), away = await scene('away', lost(), null, true);   // the hub's own bound on that request: the machine may have posted it
  ok(away.during === 'xray:too-late/on-its-way' && away.after === 'xray:too-late/on-its-way' && away.later === 'xray:taken-back+maybe', 'the same where a paired machine was asked to post it and never answered', away);
  const MAY = "(r.unanswered === true || r.phase === 'write')", partX = await scene('silent-cut', PART, red('src/server/groups-engine.js', MAY, '(r.unanswered === true)', 'a frame taken in part went nowhere')), awayX = await scene('away-cut', lost(), red('src/server/groups-engine.js', MAY, "(r.phase === 'write')", 'a machine that never answered posted nothing'), true);
  ok([partX, awayX].every((x) => x.during === 'xray:too-late/on-its-way' && x.after === 'xray:taken-back'), 'RED CONTROLS (each of the two not known): told «before xray read it», and xray may have read it', { partX, awayX });
  ok(refused.during === 'xray:too-late/on-its-way' && refused.after === 'xray:taken-back' && refused.state === 'taken-back', 'it did not leave the hub ⇒ its sender\'s again', refused);
  const cut = await scene('cut', { ok: true, phase: 'written' }, red('src/server/groups-engine.js', "    const way = noteOnItsWay(gid, member, rep.upTo);   // B-0ec4: composed ⇒", '    const way = {};   // B-0ec4: composed ⇒','a wake on the wire is not known'));
  ok(cut.during === 'xray:taken-back', 'RED CONTROL (a wake on the wire not known): TWO winners — told taken back while the words land in xray\'s inbox', cut);
});

await leg('③ the count a send says, and what became of the newest one', async () => {
  const waiting = async (W, gid) => (await W.eng.ownUnread(gid, A)).n;
  const count = async (tag, ge = null) => {
    const W = world('count-' + tag, ge ? { GE: ge } : {}); W.c.now += 1000; const gid = await W.group('lane', A, [B, X]); await W.post(gid, A, 'one'); await W.post(gid, A, 'two');
    const seen = [await waiting(W, gid)]; W.eng.read({ by: B, group: gid }); seen.push(await waiting(W, gid));   // beta reads them by itself, xray still waits for both
    const m = (await W.post(gid, A, 'three')).message; await W.post(gid, A, 'four'); seen.push(await waiting(W, gid));
    await W.store.groups.update((gr) => { gr.groups[gid].takenBack = { [m.vendorId]: { by: A, of: { [B]: { at: W.c.now, maybe: true } } } }; }); seen.push(await waiting(W, gid)); W.close(); return seen.join();
  };
  const n = await count('head'), nx = await count('cut', red('src/server/groups-engine.js', "return d.state === 'left' || d.maybe || v.no === 'read' || v.maybe; });", "return d.state === 'left' || d.state === 'handed'; });", 'the reports alone are asked'));
  ok(n === '2,0,2,1' && nx === '2,2,4,4', 'the count of a sender\'s own unread messages: one a member read by itself, or may have read, is not among them, whoever else waits for it — RED CONTROL (the reports alone asked): «nobody has read them» said of messages that were read', { n, nx });
  const gone = async (tag, ge = null) => {
    const W = world('gone-' + tag, ge ? { GE: ge } : {}), gid = await W.group('lane', A, [B, X]); await W.post(gid, A, 'one'); await W.turnOf(B); W.c.now += 1000;
    const l = await W.eng.leave({ by: B, group: gid }); if (!l.ok) throw new Error('NOT FORMED: ' + JSON.stringify(l));
    const seen = [await waiting(W, gid)]; await W.post(gid, A, 'two'); seen.push(await waiting(W, gid)); W.close(); return seen.join();
  };
  const g = await gone('head'), gx = await gone('cut', red('src/server/groups-engine.js', 'const rows = G.deliveryOf(g, rec, { log: moves, liveness: livenessNow });', 'const rows = G.deliveryOf(g, rec, { liveness: livenessNow });', 'the members of today alone are asked'));
  ok(g === '0,1' && gx === '1,2', 'one that a member read before it left the group is not among them; one written after it left is — RED CONTROL (the members of today alone asked): «nobody has read it» said of a message that was read', { g, gx });
  // …and the answer of an ask that took nothing says that one left: the newest message by the same log
  const since = async (tag, ge = null) => {
    const W = world('since-left-' + tag, ge ? { GE: ge } : {}), gid = await W.group('lane', A, [B, X]); await W.post(gid, A, 'one'); W.c.now += 1000; const l = await W.eng.leave({ by: B, group: gid }); if (!l.ok) throw new Error('NOT FORMED: ' + JSON.stringify(l));
    const r = await W.eng.takeBack({ by: A, to: gid }); W.close(); return `${r.messages.length} ${r.latest && r.latest.of.map((d) => `${d.name}:${d.state}`).join()}`;
  };
  const le = await since('head'), leX = await since('cut', red('src/server/groups-engine.js', 'rowsOf(newest, records).map(became)', 'rowsOf(newest).map(became)', 'the newest one is asked of the members of today'));
  ok(le === '0 xray:waiting,beta:left' && leX === '0 xray:waiting', 'a receiver that left since is said as left in the answer that takes nothing — RED CONTROL (the members of today alone asked): «nothing waits» and «waiting for xray» in one answer, and no word of the one that left', { le, leX });
  // ONE RULE, TWO READERS (主开发 r15536): an ask that names no message takes back exactly what a send's count counts
  const GRP = 'src/server/groups-engine.js', RULE = "if (!rows.some((d) => d.state === 'waiting' || d.state === 'queued')) return false;";
  const same = async (tag, ge = null) => {
    const W = world('same-' + tag, ge ? { GE: ge } : {}), gid = await W.group('lane', A, [B, X]), sent = []; await W.turnOf(B); await W.turnOf(X);
    for (const t of ['1', '2', '3', '4', '5']) { sent.push((await W.post(gid, A, t)).message); if (t === '3') await W.turnOf(B); }   // beta read 1 to 3, xray read none
    const n = await waiting(W, gid), r = await W.eng.takeBack({ by: A, to: gid }), xray = sent.map((s) => W.state(gid, s)).join(), then = await waiting(W, gid);
    const named = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [sent[0].vendorId] })); W.close(); return { n, took: r.messages.map((m) => m.text).join(''), xray, then, named };
  };
  const s1 = await same('head'), s1x = await same('cut', red(GRP, 'own.filter((r) => Number(r.at) > floor && waits(r))', "own.filter((r) => Number(r.at) > floor && !rowsOf(r).every((d) => ['read', 'already'].includes(verdictNow(g, r, d).no)))", 'whatever somebody has not read'));
  ok(s1.n === 2 && s1.took === '45' && s1.then === 0 && s1.xray === 'waiting,waiting,waiting,taken-back,taken-back' && s1.named === 'beta:too-late/read,xray:taken-back', 'the count says two and the command it names takes these two; what beta read is taken back from xray by its name alone', s1);
  ok(s1x.n === 2 && s1x.took === '12345', 'RED CONTROL (the ask by a rule of its own): the count says two, and five are taken, three of them read by beta', s1x);
  // …a member that is muted, or whose conversation is over, waits for nothing: alone it keeps no message open
  const idle = async (tag, why, ge = GE) => {
    const W = world(`idle-${why}-${tag}`, { GE: { create: (o) => ge.create({ ...o, roster: () => o.roster().filter((s) => why === 'muted' || s.cid !== X) }) } });
    if (why !== 'muted') await W.store.groups.update((gr) => { gr.groups['g-0000e0e0'] = G.makeGroup({ id: 'g-0000e0e0', name: 'over', createdBy: A, at: T0, members: [X], names: NAMES }).group; gr.ended = { ...gr.ended, [X]: { why, at: T0 + 1 } }; });
    const gid = why === 'muted' ? await W.pair() : 'g-0000e0e0'; if (why === 'muted') await W.eng.setNotify({ by: X, group: gid, notify: 'mute' }); const first = await waiting(W, gid);
    const s = (await W.post(gid, A, 'for nobody')).message; const n = await waiting(W, gid) - first, r = await W.eng.takeBack({ by: A, to: gid }), out = `${W.row(gid, s) ? r.latest ? r.latest.of[0].state : 'taken' : 'NOT FORMED'} ${n} ${r.messages.length}`; W.close(); return out;
  };
  const ANY = red(GRP, RULE, '', 'whoever it is that has not read it');
  const i = [await idle('head', 'muted'), await idle('head', 'archived'), await idle('head', 'gone')], ix = [await idle('cut', 'muted', ANY), await idle('cut', 'archived', ANY)];
  ok(i.join(' | ') === 'muted 0 0 | undeliverable 0 0 | undeliverable 0 0' && ix.every((x) => /^taken 1 [12]$/.test(x)), 'a message that only a muted member, or one whose conversation is archived or gone, has not read is neither counted nor taken — RED CONTROL (the state not asked): «waits unread» said of one that nobody will read', { i, ix });
  // …and it says nothing of whether the copy can be had: one on its way to a turn is counted, asked, and told so
  const way = async (tag, ge = null) => { const W = world('way-' + tag, ge ? { GE: ge } : {}), gid = await W.pair(); await W.turnOf(X); await W.post(gid, A, 'one'); await W.post(gid, A, 'two'); W.eng.reportsForTurn(X); const n = await waiting(W, gid), r = await W.eng.takeBack({ by: A, to: gid }); W.close(); return `${n} ${statesOf(r)}${r.latest ? 'none, the newest: ' + r.latest.of[0].state : ''}`; };
  const wy = await way('head'), wyx = await way('cut', red(GRP, RULE, "if (!rows.some((d) => (d.state === 'waiting' || d.state === 'queued') && !!verdictNow(g, rec, d).do)) return false;", 'only what can be had'));
  ok(wy === '2 xray:too-late/on-its-way | xray:too-late/on-its-way' && wyx === '0 none, the newest: waiting', 'two messages on their way to a turn are in both sets, and the answer says why they stay — RED CONTROL (only what can be had): «nothing waits» and «waiting» in one answer', { wy, wyx });
  // …a look that was full says so: there may be more behind it
  const LOOK = (src) => anchored(src, 'const OWN_LOOK = 100;', 'const OWN_LOOK = 4;', 'groups-engine: a look of four'), full = async (tag, ge) => { const W = world('full-' + tag, { GE: ge }), gid = await W.pair(), out = []; await W.turnOf(X); for (let k = 0; k < 5; k++) { await W.post(gid, A, 'n' + k); const u = await W.eng.ownUnread(gid, A); out.push(u.n + (u.more ? '+' : '')); } W.close(); return out.join(); };
  const fl = await full('head', MUT.load(GRP, LOOK(read(GRP)), 'a look of four')), flx = await full('cut', MUT.load(GRP, anchored(LOOK(read(GRP)), 'more: records.length >= OWN_LOOK', 'more: false', 'groups-engine: a full look says nothing'), 'a full look says nothing'));
  ok(/^1\+?,2\+?,3\+,4\+,4\+$/.test(fl) && flx === '1,2,3,4,4', 'the count of a full look is told as «at least»: older ones may wait behind it — RED CONTROL: «4» said of five', { fl, flx });
  // ONE ROSTER A JUDGING: a liveness read outside a pass takes the fingerprint of every live session again
  const roster = async (tag, ge = GE) => {
    let fp = 0; const { createRosterPass } = require(path.join(REPO, 'src/server/roster-pass.js')), W = world('roster-' + tag, { GE: { create: (o) => ge.create({ ...o, roster: createRosterPass(o.roster, { fingerprint: () => { fp++; return 'one'; } }).read }) } });
    const gid = await W.group('lane', A, [B, X]), cost = async (fn) => { const was = fp; await fn(); return fp - was; }, of = {}; let last = null;
    for (const n of [2, 7]) { for (let k = 0; k < n; k++) last = (await W.post(gid, A, `m${n}${k}`)).message; const m = last; of['count' + n] = await cost(() => W.eng.ownUnread(gid, A)); of['whole' + n] = await cost(() => W.eng.takenBackWhole(gid, m)); of['ask' + n] = await cost(() => W.eng.takeBack({ by: A, to: gid })); }
    W.close(); return of;
  };
  const once = (s, from, to, what) => anchored(s, from, to, `groups-engine: ${what}`), LOOSE = '((fn) => fn())(() =>';
  const ro = await roster('head'), rox = await roster('cut', MUT.load(GRP, once(once(once(read(GRP), 'return inPass(() => { const waits', `return ${LOOSE} { const waits`, 'the count outside a pass'), 'step = inPass(() => judgeTake(', `step = ${LOOSE} judgeTake(`, 'the ask outside a pass'), 'inPass(() => G.deliveryOf(g, rec, { liveness: livenessNow })) : [];', `${LOOSE} G.deliveryOf(g, rec, { liveness: livenessNow })) : [];`, 'the floor\'s question outside a pass'), 'no pass'));
  ok(ro.count2 === 1 && ro.count7 === 1 && ro.whole2 === 1 && ro.whole7 === 1 && ro.ask2 === ro.ask7, 'the count and the floor\'s question read one roster each, and an ask as many for seven messages as for two', ro);
  ok(rox.count7 > rox.count2 && rox.count2 > 1 && rox.whole2 > 1 && rox.ask7 > rox.ask2, 'RED CONTROL (each outside a pass): the live sessions are walked again for every receiver of every message', rox);
  // the identical-text floor asks this of the message it stands for
  const whole = async (tag, ge = null) => {
    const W = world('whole-' + tag, ge ? { GE: ge } : {}), gid = await W.pair(), s = (await W.post(gid, A, 'say it again')).message, of = () => W.eng.takenBackWhole(gid, { vendorId: s.vendorId, at: s.at, author: s.author });
    const seen = [of()]; await W.eng.takeBack({ by: A, to: gid, ids: [s.vendorId] }); seen.push(of()); await W.store.groups.update((gr) => { gr.groups[gid].takenBack[s.vendorId].of[X].maybe = true; }); seen.push(of()); W.close(); return seen.join();
  };
  const wh = await whole('head'), whX = await whole('cut', red('src/server/groups-engine.js', "rows.every((d) => d.state === 'taken-back' && !d.maybe)", "rows.every((d) => d.state === 'taken-back')", 'a doubt is taken for certain'));
  ok(wh === 'false,true,false' && whX === 'false,true,true', 'taken back from everybody, for certain: only then may the same text go again; a copy that may have been read keeps the floor — RED CONTROL (the doubt not asked): the same order could reach a receiver twice', { wh, whX });
  // one call takes the newest TAKE_IDS_MAX that wait (here two), says how many older ones wait, and the next call finds them
  const FEW = (src) => anchored(src, 'const TAKE_IDS_MAX = 200;', 'const TAKE_IDS_MAX = 2;', 'groups-engine: two a call'), ENG = 'src/server/groups-engine.js';
  const many = async (tag, ge) => {
    const W = world('many-' + tag, { GE: ge }), gid = await W.pair(); await W.turnOf(X); for (const t of ['a', 'b', 'c']) await W.post(gid, A, t);
    const out = []; for (let i = 0; i < 3; i++) { const r = await W.eng.takeBack({ by: A, to: gid }); out.push(`${r.messages.map((m) => m.text).join('')}+${r.older || 0}${r.latest ? ' ' + r.latest.text : ''}`); } W.close(); return out;
  };
  const my = await many('head', MUT.load(ENG, FEW(read(ENG)), 'two a call')), mx = await many('cut', MUT.load(ENG, anchored(FEW(read(ENG)), 'own.filter((r) => Number(r.at) > floor && waits(r))', 'own.filter((r) => Number(r.at) > floor)', 'groups-engine: every own message is looked at'), 'the ones that are over take the places'));
  ok(my.join(' | ') === 'bc+1 | a+0 | +0 c' && mx[0].startsWith('bc+') && !mx.some((x) => x.startsWith('a')), 'more messages wait than one call takes: the newest go, how many older ones wait is said, and the next call takes them — RED CONTROL (the ones taken already keep their places): the older ones are never reached', { my, mx });
  const newest = async (tag, sees, ge = null) => {   // `out`: in a report that no turn confirmed within its bound
    const W = world('newest-' + tag, ge ? { GE: ge } : {}), gid = await W.pair(); if (sees === 'out') await W.turnOf(X); await W.post(gid, A, 'the newest');
    if (sees === 'out') { W.eng.reportsForTurn(X); W.c.now += CLAIM_MS; } else if (sees) W.eng.read({ by: X, group: gid }); else { await W.eng.takeBack({ by: A, to: gid }); await W.store.groups.update((gr) => { for (const t of Object.values(gr.groups[gid].takenBack)) t.of[X].maybe = true; }); }
    const r = await W.eng.takeBack({ by: A, to: gid }); W.close(); return `${r.messages.length} ${r.latest && r.latest.text}: ${r.latest && r.latest.of.map((d) => d.state + (d.maybe ? '?' : '')).join()}`;
  };
  const OLD = red('src/server/groups-engine.js', 'rowsOf(newest, records).map(became)', 'rowsOf(newest, records).map((d) => ({ member: d.member, name: d.name, state: d.state, at: d.at }))', 'the bare state');
  const w = [await newest('read', true), await newest('maybe', false), await newest('out', 'out')], wx = [await newest('read-cut', true, OLD), await newest('maybe-cut', false, OLD), await newest('out-cut', 'out', OLD)];
  ok(w.join(' | ') === '0 the newest: handed | 0 the newest: taken-back? | 0 the newest: waiting?' && wx.join(' | ') === '0 the newest: waiting | 0 the newest: taken-back | 0 the newest: waiting', 'nothing waits: the newest message is said as the log says it — read, where the receiver read it by itself; «may have been read», where nobody can vouch — RED CONTROL (the bare state): «nothing waits» and «waiting» in one answer, and a doubt told as certain', { w, wx });
});

console.log('④ a frame in the member\'s queue');
await leg('④ three frames, all the sender\'s', async () => {
  const W = world('queue', { be: 'antigravity' });
  const gid = await W.pair(); await W.turnOf(X);
  const sent = []; for (const [t, id] of [['are you there?', 'q1'], ['still waiting', 'q2'], ['please reply', 'q3']]) sent.push(await W.queued(gid, A, t, id));
  const were = sent.map((s) => W.state(gid, s)).join(), units = W.charged(), peerFrames = W.frames.length;
  const marks = [], ours = [];
  W.onRemove = (id) => { const e = (W.onDisk() || []).filter((x) => x.taken && x.taken.asked); marks.push(e.some((x) => x.bind[0] === id)); setImmediate(() => ours.push(W.giveBack(id, W.frames[Number(id.slice(1)) - 1].text))); };
  const r = await W.eng.takeBack({ by: A, to: 'xray' });
  ok(were === 'queued,queued,queued' && units === 3 && statesOf(r) === 'xray:taken-back | xray:taken-back | xray:taken-back' && sent.every((s) => W.state(gid, s) === 'taken-back'), 'three wakes waiting behind a running turn, taken back in one call', { were, units, r: statesOf(r) });
  ok(W.removes.join() === 'q1,q2,q3' && marks.join() === 'true,true,true', 'each frame asked out by the wrapper\'s own «remove», its mark ON DISK before the ask', { removes: W.removes, marks });
  ok(ours.join() === 'true,true,true' && W.deliver.stashEntries(X).length === 0 && W.deliver.queuedEntries(X).length === 0 && (await (async () => { W.deliver.drainStash(X); return W.eng.reportsForTurn(X).text; })()) === '', 'the words that came back enter no stash and no report; the queue\'s record lets go once the groups file holds the mark');
  ok(W.charged() === 3 && W.returned() === 0, 'THE MONEY: the three units stay counted, none is given back');
  W.deliver.noteTurnEnded(X); W.deliver.noteTurnStarted(X); await turns();
  ok(W.frames.length === peerFrames && W.charged() === 3 && W.returned() === 0 && sent.every((s) => W.state(gid, s) === 'taken-back') && textsSeen(W, gid, X).filter((t) => t.startsWith('[taken back by alpha')).length === 3, 'the running turn ends and the next one starts: nothing reaches xray, nothing is charged, the rows stay');
  W.close();
});
await leg('④ the pace gives nothing back', async () => {
  const scene = async (tag, first) => {
    const W = world('slot-' + tag, { be: 'antigravity' }), gid = await W.pair(); await W.turnOf(X);
    const wake = () => ({ wake: true, mayWake: W.eng.pacerFor(A) });
    let r = null;
    if (first) {
      const s = (await W.post(gid, A, 'the first wake', wake())).message; W.left.push('s1'); W.list(); W.deliver.settleRpcDelivery(X, { ok: true, mode: 'queued' }); await turns();
      W.onRemove = (id) => setImmediate(() => W.giveBack(id, W.frames[0].text)); r = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [s.vendorId] }));
    }
    const n = W.frames.length; await W.post(gid, A, 'the next one, at once', wake());
    const out = { r, went: W.frames.length - n, owed: W.owed(X).length }; W.close(); return out;
  };
  const kept = await scene('kept', true), free = await scene('free', false);
  ok(kept.r === 'xray:taken-back' && kept.went === 0 && kept.owed === 1 && free.went === 1 && free.owed === 0, 'wake, take back, wake: the second waits for the pace as if the first had been read — CONTROL (no first wake): it goes at once', { kept, free });
});
await leg('④ the groups file cannot be read when the words come back', async () => {
  const scene = async (tag, ge) => {
    const W = world('heldgroups-' + tag, { be: 'antigravity', ...(ge ? { GE: ge } : {}) }), gid = await W.pair(); await W.turnOf(X);
    const s = await W.queued(gid, A, 'taken back meanwhile', 'h1'), waits = [];
    const st = W.store, was = { heldOf: st.heldOf, whenRead: st.whenRead, update: st.groups.update };
    W.onRemove = (id) => { st.heldOf = () => ['groups.json']; st.whenRead = (n, fn) => { waits.push(fn); }; st.groups.update = async () => { throw new Error('held'); }; W.giveBack(id, W.frames[0].text); };
    await W.eng.takeBack({ by: A, to: gid }); await turns(6);
    const live = () => (G.deliveryOf(st.groups.live().groups[gid], s, { log: [s] }).find((x) => x.member === X) || {}).state;
    const during = live(); st.heldOf = was.heldOf; st.whenRead = was.whenRead; st.groups.update = was.update;
    for (const fn of waits.splice(0)) fn(); await st.groups.update(() => st.groups.unchanged); await turns();   // the mark's own write went through this door before: it has landed, and the queue's record has heard so
    const out = { during, after: live(), held: W.deliver.queuedEntries(X).length }; W.close(); return out;
  };
  const h = await scene('head'), hx = await scene('cut', red('src/server/groups-engine.js', 'if (groupsPaused() && store.whenRead) store.whenRead(GROUP_FAMILIES, mark); else mark();', 'mark();', 'the mark is tried once'));
  ok(h.during === 'queued' && h.after === 'taken-back' && h.held === 0, 'the frame is out while the groups file cannot be read: marked once it reads again', h);
  ok(hx.after === 'queued' && hx.held === 1, 'RED CONTROL (tried once): the page says «queued» until the next start, for a frame no queue holds', hx);
});
await leg('④ one winner, by order', async () => {
  const stop0 = [];
  const scene = async (tag, onRemove, ge) => {
    const W = world('order-' + tag, { be: 'codex', verbs: ['remove', 'steer'], ...(ge ? { GE: ge } : {}) });
    const gid = await W.pair(); await W.turnOf(X);
    const s = await W.queued(gid, A, 'which came first?', 'p1');
    W.onRemove = () => setImmediate(() => onRemove(W));
    const r = await W.eng.takeBack({ by: A, to: gid, ids: [s.vendorId] }); await turns(6);
    const out = { r: statesOf(r), state: W.state(gid, s), stash: W.deliver.stashEntries(X).length, charged: W.charged(), returned: W.returned(), held: W.deliver.queuedEntries(X).length, reads: textsSeen(W, gid, X).includes('which came first?') };
    W.close(); return out;
  };
  const back = await scene('back', (W) => W.giveBack('p1', W.frames[0].text));
  ok(back.r === 'xray:taken-back' && back.state === 'taken-back' && back.reads === false && back.stash === 0 && back.charged === 1 && back.returned === 0 && back.held === 0, 'THE TAKE-BACK FIRST: handed back ⇒ taken back, one unit, no copy left', back);
  const ran = await scene('ran', (W) => W.startsFirst('p1'));
  ok(ran.r === 'xray:too-late/started' && ran.state === 'handed' && ran.reads === true && ran.stash === 0 && ran.charged === 1 && ran.held === 0, 'THE DELIVERY FIRST: its turn had begun ⇒ «too late — started», read, one unit', ran);
  const goneFirst = await scene('gone', (W) => { W.left = []; W.deliver.noteQueueOp(X, { op: 'remove', id: 'p1', ok: false, reason: 'gone' }); W.deliver.noteTurnEnded(X); W.list(); W.deliver.noteTurnStarted(X); });
  ok(goneFirst.r === 'xray:too-late/started' && goneFirst.state === 'handed' && goneFirst.reads === true && goneFirst.charged === 1, '…the same with the wrapper\'s «gone» heard before the turn\'s start', goneFirst);
  const stop = await scene('stop', (W) => { W.left = []; W.deliver.noteQueueOp(X, { op: 'remove', id: 'p1', ok: true, reason: 'stopped' }); stop0.push(W.deliver.noteHandedBack(X, W.frames[0].text, 'dropped by Stop before it was delivered')); W.list(); });
  ok(stop.r === 'xray:taken-back' && stop.stash === 0 && stop0.join() === 'true' && stop.charged === 1 && stop.returned === 0, 'a Stop drops the queue in between and says so BEFORE it hands the words back: they are swallowed, never stashed', { stop, stop0 });
});
await leg('④ whole or not at all', async () => {
  const scene = async (tag, second, who, ids, ge) => {
    const W = world('whole-' + tag, { be: 'antigravity', ...(ge ? { GE: ge } : {}) });
    const gid = await W.group('trio', A, [B, X]); await W.turnOf(X);
    const first = (await W.post(gid, A, 'a quiet word first')).message;
    const last = await W.queued(gid, second, 'and a wake', 'w1');
    W.onRemove = (id) => setImmediate(() => W.giveBack(id, W.frames[0].text));
    const r = await W.eng.takeBack({ by: who, to: gid, ids: ids({ first, last }) });
    const out = { r: (r.messages || []).map((m) => m.of.filter((x) => x.name === 'xray').map((x) => x.state + (x.why ? '/' + x.why : '')).join()).join(' | '), asked: W.removes.length, first: W.state(gid, first), last: W.state(gid, last) };
    W.close(); return out;
  };
  const both = await scene('own', A, A, (m) => [m.first.vendorId, m.last.vendorId]);
  ok(both.r === 'taken-back | taken-back' && both.asked === 1 && both.first === 'taken-back' && both.last === 'taken-back', 'a frame that holds two messages of the caller\'s, both named: ONE frame out, both taken back', both);
  const half = await scene('half', A, A, (m) => [m.last.vendorId]);
  ok(half.r === 'too-late/shares-frame' && half.asked === 0 && half.first === 'queued' && half.last === 'queued', 'one of the two named: the frame stays, by name', half);
  const others = await scene('others', B, A, (m) => [m.first.vendorId]), theirs = await scene('theirs', B, B, (m) => [m.last.vendorId]), person = await scene('person', G.OWNER, A, (m) => [m.first.vendorId]);
  ok([others, theirs, person].every((x) => x.r === 'too-late/shares-frame' && x.asked === 0 && x.first === 'queued' && x.last === 'queued'), 'a frame that holds another sender\'s message, or the person\'s, stays where it is — whoever of its senders asks', { others, theirs, person });
  const cut = await scene('cut', B, A, (m) => [m.first.vendorId], red('src/server/groups-engine.js', 'if (others && !others.length) { out.push(f); continue; }', '{ out.push(f); continue; }', 'a shared frame is pulled'));
  ok(cut.asked === 1 && cut.last === 'undeliverable', 'RED CONTROL (a shared frame pulled): alpha\'s take-back costs beta the wake it paid for', cut);
});
/** xray's own row of an answer about ONE message */
const forX = (r) => (r.messages || []).flatMap((m) => m.of).filter((x) => x.name === 'xray').map((x) => x.state + (x.why ? '/' + x.why : '') + (x.maybe ? '+maybe' : '')).join();
await leg('④ two wakes made at one time', async () => {
  // both frames are composed before either post has answered (a paired machine that answers late), so each holds alpha's words
  const scene = async (tag, play, { reversed = false, ge = null } = {}) => {
    const W = world('two-' + tag, { be: 'antigravity', ...(ge ? { GE: ge } : {}) }), gid = await W.group('trio', A, [B, X]); await W.turnOf(X);
    const send = W.deliver.deliverToConversation, opens = [];
    W.deliver.deliverToConversation = async (...a) => { const r = await send(...a); await new Promise((go) => opens.push(go)); return r; };
    const pa = W.post(gid, A, '@xray from alpha'); await until(() => W.frames.length === 1 && opens.length === 1, 'alpha\'s frame is written, its answer is not here');
    const pb = W.post(gid, B, '@xray from beta'); await until(() => W.frames.length === 2 && opens.length === 2, 'beta\'s is written beside it');
    if (reversed) opens[1](); else opens[0]();
    const first = await (reversed ? pb : pa); if (reversed) opens[0](); else opens[1](); const last = await (reversed ? pa : pb);
    const a = (reversed ? last : first).message, b = (reversed ? first : last).message;
    for (const id of ['d1', 'd2']) { W.left.push(id); W.list(); W.deliver.settleRpcDelivery(X, { ok: true, mode: 'queued' }); await turns(); }
    W.onRemove = (id) => setImmediate(() => W.giveBack(id, W.frames[Number(id[1]) - 1].text));
    const take = async (by, m) => forX(await W.eng.takeBack({ by, to: gid, ids: [m.vendorId] }));
    const runs = async (id) => { W.deliver.noteTurnEnded(X); W.left = W.left.filter((x) => x !== id); W.list(); W.deliver.noteTurnStarted(X); await turns(6); };
    const out = { both: W.frames.map((f) => f.text.includes('from alpha')).join() }; await play({ W, a, b, take, runs, out }); out.asked = W.removes.join(); out.charged = W.charged(); out.returned = W.returned();
    W.close(); return out;
  };
  const asks = async ({ a, b, take, out }) => { out.alpha = await take(A, a); out.beta = await take(B, b); out.again = await take(A, a); };
  const h = await scene('head', asks);
  ok(h.both === 'true,true' && h.alpha === 'too-late/shares-frame' && h.beta === 'taken-back' && h.again === 'taken-back' && h.asked === 'd2,d1' && h.charged === 2 && h.returned === 0, 'alpha\'s words stand in both frames: too late while beta\'s holds them too, nothing asked out; beta takes its own frame back whole; then alpha\'s has one copy left and comes out — both units stay counted', h);
  const x = await scene('cut', asks, { ge: red('src/server/groups-engine.js', '{ since: r.since, held: way.from }', '{ since: r.since }', 'what the second frame holds is not kept') });
  ok(x.both === 'true,true' && x.alpha === 'taken-back' && x.asked.startsWith('d1'), 'RED CONTROL (where the second frame\'s words begin is not kept): alpha is told «taken back», and beta\'s frame hands alpha\'s words over', x);
  const ran = async ({ a, b, take, runs, out }) => { await runs('d1'); out.alpha = await take(A, a); out.beta = await take(B, b); };
  const r = await scene('ran', ran), v = await scene('reversed', ran, { reversed: true });
  ok(r.alpha === 'too-late/read' && r.beta === 'taken-back' && r.asked === 'd2', 'the first frame\'s turn runs: alpha\'s is read, though the second frame still holds it; beta\'s is still beta\'s to take back', r);
  const CARRIED = '      G.readBeside(m, Number.isFinite(run.held) ? run.held : run.from, Number(upTo));   // B-0ec4: read now, also what another frame holds\n';
  const vx = await scene('reversed-cut', ran, { reversed: true, ge: red('src/server/groups-engine.js', CARRIED, '', 'a turn that read a frame says nothing of the other') });
  ok(v.beta === 'too-late/shares-frame' && v.asked === '', '…and beta\'s frame, which answers for alpha\'s words, stays: whole or not at all, whatever is noted of them', v);
  ok(v.both === 'true,true' && v.alpha === 'too-late/read' && vx.alpha === 'too-late/shares-frame', 'the same with the answers the other way round, where beta\'s frame answers for alpha\'s words: read, by the frame that ran — RED CONTROL (that turn says nothing of it): the sender hears «shares a frame» for words xray has read', { v, vx });
  const backThenRan = async ({ W, a, take, runs, out }) => { W.giveBack('d1', W.frames[0].text); await turns(6); await runs('d2'); out.alpha = await take(A, a); };
  const br = await scene('back', backThenRan), bx = await scene('back-cut', backThenRan, { ge: red('src/server/groups-engine.js', CARRIED, '', 'a turn that read a frame says nothing of the other') });
  ok(br.alpha === 'too-late/read' && bx.alpha === 'taken-back', 'the first frame came back unread and the second one\'s turn ran: read — RED CONTROL (as above): «taken back, before xray read it», and xray had', { br, bx });
});
await leg('④ an answer on its way beside a queued frame', async () => {
  const scene = async (tag, { confirm = false, wait = false, ge = null } = {}) => {
    const W = world('beside-' + tag, { be: 'antigravity', ...(ge ? { GE: ge } : {}) }), gid = await W.pair(); await W.turnOf(X);
    const s = (await W.post(gid, A, 'in an answer and in a frame')).message, rep = W.eng.reportsForTurn(X);   // composed for a turn's own answer, which no turn has confirmed
    const w = await W.eng.wake(gid, X, s, 'mention'); W.left.push('h1'); W.list(); W.deliver.settleRpcDelivery(X, { ok: true, mode: 'queued' }); await turns();
    W.onRemove = (id) => setImmediate(() => W.giveBack(id, W.frames[0].text));
    if (confirm) await W.eng.commitReports(X, rep.marks);
    if (wait) W.c.now += CLAIM_MS;
    const out = { both: w.queued === true && [rep.text, W.frames[0].text].every((t) => t.includes('in an answer and in a frame')), page: W.state(gid, s), r: forX(await W.eng.takeBack({ by: A, to: gid, ids: [s.vendorId] })), asked: W.removes.length };
    W.close(); return out;
  };
  const open = await scene('open'), conf = await scene('confirmed', { confirm: true }), late = await scene('late', { wait: true });
  ok(open.both && open.page === 'queued' && open.r === 'too-late/on-its-way' && open.asked === 0, 'the queued frame moved the marker past a message the unconfirmed answer holds too: still on its way, the frame is not asked out', open);
  ok(conf.r === 'too-late/read' && conf.asked === 0, '…its turn confirms that answer: read, though the page says «queued» for the frame that still holds it', conf);
  ok(late.r === 'taken-back+maybe' && late.asked === 1, '…and nobody confirms it within its bound: the frame comes out, and the sender is told xray may have read it', late);
  const openX = await scene('open-cut', { ge: red('src/server/groups-engine.js', ' || G.frameMeets(m, x.from, x.upTo)', '', 'the marker ends every answer on its way') });
  const confX = await scene('confirmed-cut', { confirm: true, ge: red('src/server/groups-engine.js', '      G.readBeside(m, from, upTo);   // B-0ec4: read by this report, whatever frame still holds a copy\n', '', 'a confirmed answer says nothing of the frame') });
  ok(openX.r === 'taken-back' && confX.r === 'taken-back', 'RED CONTROLS (the marker ends the answer; the confirmed answer says nothing of the frame): both times «before xray read it», and the words had gone out', { openX, confX });
});
await leg('④ the index is full', async () => {
  const scene = async (tag, ge) => {
    const W = world('full-' + tag, { be: 'antigravity', ...(ge ? { GE: ge } : {}) }), gid = await W.group('trio', A, [B, X]); await W.turnOf(X);
    const one = (await W.post(gid, A, 'a quiet word first')).message, two = await W.queued(gid, A, 'and a wake', 'f1');
    W.onRemove = (id) => setImmediate(() => W.giveBack(id, W.frames[0].text));
    await W.store.groups.update((gr) => { const g = gr.groups[gid]; g.takenBack = Object.fromEntries([...Array.from({ length: G.TAKEN_MAX - 1 }, (_, i) => ['v-old-' + i, { by: A, of: {} }]), [one.vendorId, { by: A, of: {} }]]); });   // the first one is known to the index already, the second finds no room
    const r = await W.eng.takeBack({ by: A, to: gid, ids: [one.vendorId, two.vendorId] });
    const out = { r: r.messages.map((m) => forX({ messages: [m] })).join(' | '), asked: W.removes.length, two: W.state(gid, two) }; W.close(); return out;
  };
  const f = await scene('head'), fx = await scene('cut', red('src/server/groups-engine.js', "{ stay.add(d.member + '|' + id); Object.assign(row, { state: 'too-late', why: 'full' }); continue; }", "{ Object.assign(row, { state: 'too-late', why: 'full' }); continue; }", 'a message the index has no room for goes with its frame'));
  ok(f.r === 'too-late/shares-frame | too-late/full' && f.asked === 0 && f.two === 'queued', 'one frame, two messages, room for one: «full» by name, and the frame stays whole', f);
  ok(fx.asked === 1 && fx.two !== 'queued', 'RED CONTROL (it goes with its frame): the sender is told «too late» for a message xray will never read', fx);
});
await leg('④ what it cannot do', async () => {
  const W = world('cannot', { be: 'antigravity', verbs: [] });
  const gid = await W.pair(); await W.turnOf(X);
  const s = await W.queued(gid, A, 'an older agent holds me', 'n1');
  const r = await W.eng.takeBack({ by: A, to: gid });
  ok(statesOf(r) === 'xray:too-late/no-remove' && W.state(gid, s) === 'queued' && W.deliver.queuedEntries(X).length === 1 && !W.deliver.queuedEntries(X)[0].taken, 'an agent that serves no «remove»: refused by name, the frame waits on as if nobody had asked', statesOf(r));
  W.deliver.noteTurnEnded(X); W.left = []; W.list(); W.deliver.noteTurnStarted(X); await turns();
  ok(W.state(gid, s) === 'handed' && W.charged() === 1, '…and its turn reads it, one unit');
  const K = world('inbox'), gk = await K.pair(); await K.turnOf(X);
  const k = await K.post(gk, A, 'into the inbox', { wake: true });
  ok(statesOf(await K.eng.takeBack({ by: A, to: gk, ids: [k.message.vendorId] })) === 'xray:too-late/read' && K.posts.length === 1, 'a Claude inbox that took the post: read, too late');
  const U = world('unknown', { be: 'antigravity' }), gu = await U.pair(); await U.turnOf(X); const u = await U.queued(gu, A, 'nobody answers', 'u1');
  U.deliver.takeQueued = async () => ({ unknown: true });
  ok(statesOf(await U.eng.takeBack({ by: A, to: gu })) === 'xray:asked' && U.state(gu, u) === 'queued', 'asked and not answered yet: said as «asked», never as taken back');
  W.close(); K.close(); U.close();
});
await leg('④ a frame that came back to the stash', async () => {
  const scene = async (tag, dm) => {
    const W = world('stash-' + tag, { be: 'antigravity', ...(dm ? { DELIVER: dm } : {}) });
    const gid = await W.pair(); await W.turnOf(X);
    const s = await W.queued(gid, A, 'handed back by a Stop', 's1');
    W.left = []; W.list(); W.deliver.noteHandedBack(X, W.frames[0].text, 'dropped by Stop before it was delivered'); await turns();
    const were = `${W.state(gid, s)}:${W.deliver.stashEntries(X).length}`;
    const r = await W.eng.takeBack({ by: A, to: gid }); await turns();
    const left = W.deliver.stashEntries(X).length; W.deliver.drainStash(X); await turns();
    const out = { were, r: statesOf(r), left, state: W.state(gid, s), asked: W.removes.length, held: W.deliver.queuedEntries(X).length };
    W.close(); return out;
  };
  const r = await scene('head');
  ok(r.were === 'waiting:1' && r.r === 'xray:taken-back' && r.left === 0 && r.state === 'taken-back' && r.asked === 0 && r.held === 0, 'its words wait in the stash for the next turn: taken out of it, nothing asked of the wrapper', r);
  const x = await scene('cut', red('src/server/conversation-deliver.js', "    if (keep.length) stash[cid] = keep; else delete stash[cid];\n    handStash(); stashChanged(cid);\n    return mine", "    return mine", 'the words stay in the stash'));
  ok(x.r === 'xray:taken-back' && x.left === 1, 'RED CONTROL (the words left in the stash): told taken back, and the next turn is handed them', x);
  const claimed = async (tag, dm) => {
    const W = world('claim-' + tag, { be: 'antigravity', ...(dm ? { DELIVER: dm } : {}) }), gid = await W.pair(); await W.turnOf(X);
    await W.queued(gid, A, 'told in an answer', 's1'); W.left = []; W.list(); W.deliver.noteHandedBack(X, W.frames[0].text, 'dropped by Stop before it was delivered'); await turns();
    const ask = async () => { const z = await W.eng.takeBack({ by: A, to: gid }); return statesOf(z) + (z.messages[0].of[0].maybe ? '+maybe' : ''); };
    const free = W.deliver.claimStash(X, W.deliver.stashEntries(X), 'carry'), during = await ask(); free(); const after = await ask(); await turns();
    const out = { during, after, left: W.deliver.stashEntries(X).length }; W.close(); return out;
  };
  const c = await claimed('head'), cx = await claimed('cut', red('src/server/conversation-deliver.js', "if (tag === 'carry' && e.ref) e.wentOut = true; ", '', 'an answer that left is forgotten'));
  ok(c.during === 'xray:too-late/on-its-way' && c.after === 'xray:taken-back+maybe' && c.left === 0, 'an answer holds its words: on its way; no turn confirmed that answer and they wait again: taken back, «may have been read»', c);
  ok(cx.after === 'xray:taken-back', 'RED CONTROL (that answer forgotten): the sender is told «before xray read it», and nobody knows', cx);
});

await leg('④ words that left and nobody confirmed', async () => {
  const PRESS = require(path.join(REPO, 'src/write-origin.js')).pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
  const SH = require(path.join(REPO, 'src/server/stash-handover.js')), AR = require(path.join(REPO, 'src/agent-routes.js')), JM = require(path.join(REPO, 'src/job-model.js'));
  const back = async (tag) => {   // a frame a Stop handed back: its words wait in the stash
    const W = world(tag, { be: 'antigravity' }), gid = await W.pair(); await W.turnOf(X);
    await W.queued(gid, A, 'told once already', 's1'); W.left = []; W.list(); W.deliver.noteHandedBack(X, W.frames[0].text, 'dropped by Stop before it was delivered'); await turns();
    if (W.deliver.stashEntries(X).length !== 1) throw new Error('NOT FORMED: its words wait in the stash'); return { W, gid };
  };
  const ask = async (W, gid) => forX(await W.eng.takeBack({ by: A, to: gid }));
  // the hub stops while an answer that told them is out
  const stopped = async (tag, dm = null) => {
    const { W, gid } = await back('went-stop-' + tag); W.deliver.claimStash(X, W.deliver.stashEntries(X), 'carry');
    if (await require(path.join(REPO, 'src/store-writer.js')).storeWriter().durable(path.join(W.dataDir, 'msg-queued.json')) !== true) throw new Error('NOT FORMED: the frame is not on disk'); W.close();   // its own file is written a while after
    const V = world('went-start-' + tag, { be: 'antigravity', dir: W.dataDir, shared: { now: W.c.now, timers: [] }, ...(dm ? { DELIVER: dm } : {}) }), r = await ask(V, gid), left = V.deliver.stashEntries(X).length; V.close(); return `${r}:${left}`;
  };
  const st = await stopped('head'), stX = await stopped('cut', red('src/server/conversation-deliver.js', 'delete e.ho; if (e.ref) e.wentOut = true; }', 'delete e.ho; }', 'an answer of before the stop is forgotten'));
  ok(st === 'taken-back+maybe:0' && stX === 'taken-back:0', 'the hub stops while an answer that told the words is out: the next process takes them back as «may have been read» — RED CONTROL (that answer forgotten at the start): «before xray read it»', { st, stX });
  // a hand-over's post nobody answered
  const unsaid = async (tag, sh, answer) => {
    const { W, gid } = await back('went-post-' + tag);
    const view = sh.create({ activeSessions: W.sessions, getDeliver: () => W.deliver, getJobs: () => null, getGroups: () => W.eng, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM.renderNotifStash, debounceMs: 5, log: { log() { }, warn() { } }, now: () => W.c.now, dataDir: W.dataDir });
    W.deliver.deliverToConversation = async () => answer;
    const h = await view.handOver('w-xray', { pressed: PRESS }), out = `${h.code}:${await ask(W, gid)}`; W.close(); return out;
  };
  const NOWORD = { ok: false, unanswered: true, reason: 'no answer' }, un = await unsaid('head', SH, NOWORD), no = await unsaid('refused', SH, { ok: false, phase: 'connect', reason: 'nobody listens' });
  const unX = await unsaid('cut', red('src/server/stash-handover.js', "if (r && (r.unanswered || r.phase === 'write')) for (const e of shownStashed) if (e.ref) e.wentOut = true;", '', 'a post with no answer is forgotten'), NOWORD);
  ok(un === 'unreachable:taken-back+maybe' && no === 'unreachable:taken-back' && unX === 'unreachable:taken-back', 'a hand-over\'s post that ended with no word may have landed: «may have been read»; one that never left did not — RED CONTROL (it says nothing of itself): the sender is told xray never read them', { un, no, unX });
});

/** queued-wakes alone, its file written at once; `pulls` = what it asked out */
function queueOf(tag, { mod = QW, dir = null, pull = () => true, durable = async () => true, takeStash = null, stashHas = null, wait = undefined, now = undefined, overCap = null } = {}) {   // `wait` 1 = a leg whose wrapper never answers; without it the hub's own bound, which no leg meets
  const d = dir || fs.mkdtempSync(path.join(ROOT, 'qw-' + tag + '-'));
  const out = { dir: d, pulls: [], notes: [], returned: [], taken: [], stashed: [] };
  out.q = mod.create({ dataDir: d, writer: { dirty: (f, o) => fs.writeFileSync(f, o.produce()), durable }, noteSpend: (r) => out.notes.push(r), releaseSpend: (r) => { if (r.reservation) out.returned.push(r.reservation); }, pull: (cid, item) => { out.pulls.push(item); return pull(item); }, waitingOverCap: overCap, takeStash, stashHas, takeWaitMs: wait, now, log: () => { } });
  out.q.onTaken((cid, e) => out.taken.push(e));
  out.stash = (pub, w) => out.stashed.push(w.text);
  /** a frame of the group wake up to `upTo`, waiting under `item` */
  out.hold = (upTo, text, items) => { const e = out.q.noteWritten('c1', { charged: { reason: 'peer-message' }, text, fromName: 'alpha', mark: { gid: 'g1', upTo }, holder: '7' }); out.q.answer(e.id, { mode: 'queued' }); out.q.noteQueue('c1', items.map((id) => ({ id })), '7', { fresh: true }); return e; };
  return out;
}
const mark = (upTo) => ({ gid: 'g1', upTo }), how = { by: A, at: T0, recs: [{ id: 'v1', at: 1 }] };
await leg('④ the record of a waiting frame', async () => {
  // the money, and the pull a settled frame is
  const money = async (mod) => { const Q = queueOf('money', { mod }); Q.hold(5, 'words', ['i1']); const p = Q.q.takeBack('c1', mark(5), how); await turns(); Q.q.noteHandedBack('c1', 'words', 'removed', Q.stash); return { r: await p, returned: Q.returned.length, stashed: Q.stashed.length, taken: Q.taken.length }; };
  const m = await money(QW), mx = await money(red('src/server/queued-wakes.js', "    if (live(e)) endUnit(e);\n    e.reserved = false;\n    e.state = 'restashed'; e.text = '';", "    if (live(e)) returnUnit(e);\n    e.reserved = false;\n    e.state = 'restashed'; e.text = '';", 'the unit of a pulled frame is given back'));
  ok(m.r.done === true && m.returned === 0 && m.stashed === 0 && m.taken === 1 && mx.returned === 1, 'a pulled frame\'s unit is ENDED AS COUNTED — RED CONTROL (given back): wake, take back, wake again passes any ceiling', { m, mx });
  // its turn starts while the mark is being written
  const early = async (mod) => { let land = null; const Q = queueOf('early', { mod, durable: () => new Promise((r) => { land = r; }) }); Q.hold(5, 'words', ['i1']); const p = Q.q.takeBack('c1', mark(5), how); await until(() => land, 'the mark is being written'); Q.q.noteTurnEnded('c1'); Q.q.noteQueue('c1', [], '7', { fresh: true }); Q.q.noteTurnStarted('c1'); land(true); return { r: await p, pulls: Q.pulls.length, taken: Q.taken.length }; };
  const e = await early(QW);
  ok(e.r.no === 'started' && e.pulls === 0 && e.taken === 0, 'its turn starts while the mark is on its way to the disk: too late, and the wrapper is asked nothing', e);
  const bad = queueOf('unwritten', { durable: async () => false }); bad.hold(5, 'words', ['i1']);
  const br = await bad.q.takeBack('c1', mark(5), how);
  ok(br.no === 'not-now' && bad.pulls.length === 0 && !bad.q.entriesFor('c1')[0].taken, 'a mark that did not reach the disk asks nothing', br);
  // two frames of the same words
  const twins = async (mod) => { const Q = queueOf('twins', { mod }); const a = Q.hold(5, 'same words', ['i1']); Q.hold(6, 'same words', ['i1', 'i2']); const p = Q.q.takeBack('c1', mark(6), how); await turns(); Q.q.noteHandedBack('c1', 'same words', 'removed', Q.stash); await turns(); return { left: Q.q.entriesFor('c1').filter((x) => !x.taken).map((x) => x.mark.upTo).join(), first: a.mark.upTo, stashed: Q.stashed.length }; };
  const t = await twins(QW), tx = await twins(red('src/server/queued-wakes.js', 'const e = same.find(takeAsked) || same[0];', 'const e = same[0];', 'the oldest of two equal frames ends'));
  ok(t.left === '5' && t.stashed === 0 && tx.stashed === 1, 'two frames of the same words, the newer one asked back: that one ends, the older one waits on — RED CONTROL (the oldest taken for it): the one still wanted is handed to the stash', { t, tx });
  // the words after the answer
  const late = async (mod) => { const Q = queueOf('late', { mod }); Q.hold(5, 'words', ['i1']); const p = Q.q.takeBack('c1', mark(5), how); await turns(); Q.q.noteQueueOp('c1', { op: 'remove', id: 'i1', ok: true }); return { r: await p, ours: Q.q.noteHandedBack('c1', 'words', 'dropped by Stop', Q.stash), again: Q.q.noteHandedBack('c1', 'words', 'x', Q.stash) }; };
  const l = await late(QW), lx = await late(red('src/server/queued-wakes.js', '    if (!words && live(e)) unheard =', '    if (false) unheard =', 'words that come after the answer are nobody\'s'));
  ok(l.r.done === true && l.ours === true && l.again === false && lx.ours === false, 'words that come after «removed» are its own, once — RED CONTROL: nobody\'s, and the caller stashes them for the next turn', { l, lx });
  // no answer in time
  const n = queueOf('noanswer', { wait: 1 }); n.hold(5, 'words', ['i1']);
  const nr = await n.q.takeBack('c1', mark(5), how); n.q.noteHandedBack('c1', 'words', 'removed', n.stash);
  ok(nr.unknown === true && n.taken.length === 1 && n.stashed.length === 0, 'no answer in time ⇒ «asked, not known yet»; it settles when the answer comes', nr);
  // the ask is lost on its way: the wrapper lists the item on, later than the ask
  const lost = async (mod) => {
    const clk = { t: T0 }, Q = queueOf('lostask', { mod, wait: 1, now: () => clk.t }); Q.hold(5, 'words', ['i1']);
    const list = () => { Q.q.noteQueue('c1', [{ id: 'i1' }], '7', { fresh: true }); return Q.pulls.length; };
    const r = await Q.q.takeBack('c1', mark(5), how), soon = list(); clk.t += QW.PULL_RETRY_MS; const later = list(), once = list();
    Q.q.noteHandedBack('c1', 'words', 'removed', Q.stash); return { r: !!r.unknown, soon, later, once, taken: Q.taken.length, stashed: Q.stashed.length };
  };
  const la = await lost(QW), lax = await lost(red('src/server/queued-wakes.js', "    if (askBack(e) === 'no-remove') untake(e, 'no-remove');\n", '', 'a lost ask is not asked again'));
  ok(la.r && la.soon === 1 && la.later === 2 && la.once === 2 && la.taken === 1 && la.stashed === 0, 'an ask nobody answered, the item still listed a minute later: asked out once more, and it comes', la);
  ok(lax.later === 1, 'RED CONTROL (asked once): «asked, no answer yet» until the frame runs', lax);
  const old = { pulls: true }, od = queueOf('older', { wait: 1, now: () => old.t || T0, pull: () => old.pulls }); od.hold(5, 'words', ['i1']); await od.q.takeBack('c1', mark(5), how);
  old.pulls = 'no-remove'; old.t = T0 + QW.PULL_RETRY_MS; od.q.noteQueue('c1', [{ id: 'i1' }], '7', { fresh: true });
  ok(od.taken.length === 0 && !od.q.entriesFor('c1')[0].taken, 'asked again of a wrapper that serves no «remove»: the ask ends, the frame waits on as if nobody had asked');
  const j = queueOf('jump'); const je = j.q.noteWritten('c1', { text: 'x', mark: mark(5), holder: '7', jump: { level: 'stop', sender: 'alpha' } }); j.q.answer(je.id, { mode: 'queued' }); j.q.noteQueue('c1', [{ id: 'i1' }], '7', { fresh: true });
  const pend = queueOf('pending'); pend.q.noteWritten('c1', { text: 'x', mark: mark(5), holder: '7' });
  ok((await j.q.takeBack('c1', mark(5), how)).no === 'jump' && (await pend.q.takeBack('c1', mark(5), how)).no === 'on-its-way' && (await pend.q.takeBack('c1', mark(9), how)).no === 'not-known', 'a jump, a frame the wrapper has not answered yet, a frame nobody holds: each by its name');
  const cl = queueOf('claimed', { takeStash: () => 'claimed' }); cl.hold(5, 'words', ['i1']); cl.q.noteHandedBack('c1', 'words', 'stop', cl.stash);
  const un = queueOf('held', { takeStash: () => 'held' }); un.hold(5, 'words', ['i1']); un.q.noteHandedBack('c1', 'words', 'stop', un.stash);
  ok((await cl.q.takeBack('c1', mark(5), how)).no === 'on-its-way' && (await un.q.takeBack('c1', mark(5), how)).no === 'not-now', 'a hand-over holds its words right now ⇒ on its way; the stash cannot be read ⇒ not now');
});
await leg('④ asked back, and the frame ends another way', async () => {
  const DAY8 = QW.LIVE_MAX_AGE_MS + 1000;
  /** asked out and not answered; then `end` happens to it; then its process's queue is seen again with the item, and its words come */
  const scene = async (mod, end, { late = true, wait = undefined } = {}) => {   // `wait` 1: where this end tells the sender nothing
    const clk = { t: T0 }, Q = queueOf('ends', { mod, wait, now: () => clk.t }); const e = Q.hold(5, 'words', ['i1']);
    const p = Q.q.takeBack('c1', mark(5), how); let r = null; p.then((x) => { r = x; });
    await until(() => Q.pulls.length === 1, 'the frame is asked out'); end(Q, e, clk); await p;
    const words = Q.stashed.length;
    if (late) { Q.q.noteQueue('c1', [{ id: 'i1' }], '7', { fresh: true }); if (!Q.q.noteHandedBack('c1', 'words', 'removed', Q.stash)) Q.stashed.push('nobody\'s'); }
    return { r: r.done ? (r.maybe ? 'maybe' : 'taken') : r.no || 'unknown', stashed: words, later: Q.stashed.length - words, returned: Q.returned.length, taken: Q.taken.map((x) => (x.taken.maybe ? 'maybe' : 'sure')).join() };
  };
  const is = (x, r, taken) => x.r === r && x.taken === taken && x.stashed === 0 && x.later === 0 && x.returned === 0;
  // another process holds the conversation now, or none: the old one's last list still held the item
  const newOne = (Q) => { Q.q.noteHolder('c1', '8', Q.stash); }, noOne = (Q) => { Q.q.handBackGone('c1', Q.stash); };
  const holder = await scene(QW, newOne, { late: false }), gone = await scene(QW, noOne, { late: false });
  const holderX = await scene(red('src/server/queued-wakes.js', 'if (knownNotRun(e) && takeAsked(e)) { settleTaken(e); continue; }   // B-0ec4: it never ran, and its words go nowhere', '', 'the new process hands them on'), newOne, { late: false, wait: 1 }), goneX = await scene(red('src/server/queued-wakes.js', 'if (knownNotRun(e) && takeAsked(e)) { settleTaken(e); continue; }   // B-0ec4\n', '\n', 'a process that ended hands them on'), noOne, { late: false, wait: 1 });
  ok([holder, gone].every((x) => is(x, 'taken', 'sure')) && [holderX, goneX].every((x) => x.stashed === 1 && x.returned === 1), 'its process is replaced, or gone, before it answered, and its last list held the item: it never ran ⇒ taken back, its words nowhere, its unit counted — RED CONTROLS (either road hands them on): the words go to the next turn and the unit comes back', { holder, gone, holderX, goneX });
  // …a turn started since that list: whether it ran is not known
  const unsure = (Q) => { Q.q.noteTurnStarted('c1'); Q.q.handBackGone('c1', Q.stash); }, unknown = await scene(QW, unsure), unknownX = await scene(red('src/server/queued-wakes.js', 'if (takeAsked(e)) { settleTaken(e, { maybe: true }); giveUp(', 'if (false) { settleTaken(e, { maybe: true }); giveUp(', 'a marked repeat is stashed'), unsure, { wait: 1 });
  ok(is(unknown, 'maybe', 'maybe') && unknownX.stashed === 1, '…a turn had started since: taken back as «may have been read», and words that come out of that queue later go nowhere — RED CONTROL (the marked repeat): the next turn is handed words their sender took back', { unknown, unknownX });
  // …its conversation is archived; its entry ages out: the record leaves, and what comes later is still nobody's
  const drop = (Q) => { Q.q.noteTurnStarted('c1'); Q.q.dropConversation('c1', 'archived'); }, age = (Q, e, clk) => { clk.t += DAY8; Q.q.noteTurnStarted('c9'); };
  const dropped = await scene(QW, drop), aged = await scene(QW, age, { wait: 1 });
  const droppedX = await scene(red('src/server/queued-wakes.js', "giveUp(e, `its conversation was ${why}`, { stashed: takeAsked(e) });", 'giveUp(e, `its conversation was ${why}`, {});', 'a dropped conversation forgets the take-back'), drop), agedX = await scene(red('src/server/queued-wakes.js', "giveUp(e, 'aged out (7 days)', { stashed: takeAsked(e) });", "giveUp(e, 'aged out (7 days)', {});", 'an aged entry forgets the take-back'), age, { wait: 1 });
  ok(dropped.r === 'not-known' && dropped.stashed === 0 && dropped.later === 0 && aged.r === 'unknown' && aged.stashed === 0 && aged.later === 0 && droppedX.later === 1 && agedX.later === 1, 'its conversation is archived, or seven days pass: its words come out of that queue after all and go nowhere — RED CONTROLS (the take-back leaves with the entry): each time they reach the next turn', { dropped, aged, droppedX, agedX });
  const mute = await scene(red('src/server/queued-wakes.js', "      if (takeAsked(e)) tellTake(e, { no: 'not-known' });   // B-0ec4\n", '', 'a dropped conversation tells nobody'), drop, { wait: 1 });
  ok(mute.r === 'unknown', 'RED CONTROL (the drop tells nobody): the sender is told «asked, no answer yet» for a frame no record holds', mute);
  // …the stash lets its words go (its bound) while the mark of the take-back is being written
  const evicted = async (mod) => {
    let land = null; const Q = queueOf('evicted', { mod, takeStash: () => 'taken', durable: () => new Promise((r) => { land = r; }) }), e = Q.hold(5, 'words', ['i1']); Q.q.noteHandedBack('c1', 'words', 'stop', Q.stash);
    const p = Q.q.takeBack('c1', mark(5), how); await until(() => land, 'the mark is being written'); Q.q.noteStashEvicted('c1', [QW.REF + e.id]); land(true); const r = await p; return { r: r.no || 'taken', taken: Q.taken.length };
  };
  const ev = await evicted(QW), evX = await evicted(red('src/server/queued-wakes.js', "if (takeAsked(e)) tellTake(e, { no: 'not-known' }); remove(e); persist(); emit('dropped', e, { why: 'evicted' });", "remove(e); persist(); emit('dropped', e, { why: 'evicted' });", 'an eviction tells nobody'));
  ok(ev.r === 'not-known' && ev.taken === 0 && evX.r === 'taken', 'the stash dropped its words meanwhile, and the page says «not delivered»: the sender hears that it is not known any more — RED CONTROL (told nothing): «taken back» for a frame that had left', { ev, evX });
  // …a cap is lowered below what waits: one asked out already is not asked for the cap too
  const capped = async (mod) => { const over = [], Q = queueOf('cap', { mod, wait: 1, overCap: () => over }), e = Q.hold(5, 'words', ['i1']); await Q.q.takeBack('c1', mark(5), how); over.push(e.id); Q.q.rejudge({ fresh: true }); const pulls = Q.pulls.length; Q.q.noteHandedBack('c1', 'words', 'removed', Q.stash); return { pulls, stashed: Q.stashed.length, taken: Q.taken.length }; };
  const cp = await capped(QW), cpX = await capped(red('src/server/queued-wakes.js', 'if (!live(e) || !e.reserved || takeAsked(e) || !(all', 'if (!live(e) || !e.reserved || !(all', 'the cap asks it out again'));
  ok(cp.pulls === 1 && cp.stashed === 0 && cp.taken === 1 && cpX.pulls === 2, 'a cap lowered below what waits: a frame its sender asked back is out already, and is not asked again for the cap — RED CONTROL (it is): two asks for one frame', { cp, cpX });
});
await leg('④ a restart in between', async () => {
  const before = async (tag) => { const Q = queueOf('boot-' + tag, { wait: 1 }); Q.hold(5, 'words', ['i1']); await Q.q.takeBack('c1', mark(5), how); return Q; };   // asked, no answer: this process ends here
  const a = await before('listed'), a2 = queueOf('x', { dir: a.dir });
  a2.q.noteQueue('c1', [{ id: 'i1' }], '7', { fresh: true }); const asked = a2.pulls.join();
  a2.q.noteQueue('c1', [{ id: 'i1' }], '7', { fresh: true });
  a2.q.noteHandedBack('c1', 'words', 'removed', a2.stash);
  ok(asked === 'i1' && a2.pulls.length === 1 && a2.taken.length === 1 && !a2.taken[0].taken.maybe && a2.stashed.length === 0 && a2.taken[0].taken.by === A && a2.taken[0].taken.recs[0].id === 'v1', 'the next process finds it still in that queue: asked out once more, its words swallowed, the take-back said with who, when and which records', { asked, taken: a2.taken });
  const b = await before('gone'), b2 = queueOf('x', { dir: b.dir });
  b2.q.noteQueue('c1', [], '7', { fresh: true });
  ok(b2.taken.length === 1 && b2.taken[0].taken.maybe === true && b2.stashed.length === 0, 'it left that queue while no hub listened: which came first is not known ⇒ taken back, and marked «may have been read»', b2.taken);
  const c = queueOf('landed'); c.hold(5, 'words', ['i1']); const p = c.q.takeBack('c1', mark(5), how); await turns(); c.q.noteHandedBack('c1', 'words', 'removed', c.stash); await p;
  const c2 = queueOf('x', { dir: c.dir }), said = c2.taken.length; c2.q.takenLanded(c2.taken[0].id);
  const c3 = queueOf('x', { dir: c.dir });
  // the words waited in the stash, a file of its own: a kill may keep its copy from before the take-out
  const kept = async (mod, answer) => {
    const d1 = queueOf('kept', { takeStash: () => 'taken' }); d1.hold(5, 'words', ['i1']); d1.q.noteHandedBack('c1', 'words', 'stop', d1.stash); await d1.q.takeBack('c1', mark(5), how);
    const asks = [], d2 = queueOf('x', { mod, dir: d1.dir, takeStash: (cid, ref) => { asks.push(ref); return answer; } }), said = d2.taken.length; d2.q.takenLanded(d2.taken[0].id);
    return `${said},${asks.length > 0},${queueOf('x', { dir: d1.dir }).taken.length}`;
  };
  const k1 = await kept(QW, 'taken'), k2 = await kept(QW, 'held'), kx = await kept(red('src/server/queued-wakes.js', 'const leftStash = (e) => { try {', 'const leftStash = (e) => { return true; try {', 'the stash is not asked again'), 'held');
  ok(k1 === '1,true,0' && k2 === '1,true,1' && kx === '1,false,0', 'its words are taken out of the stash once more at that start; a stash that cannot be read keeps the entry for the next one — RED CONTROL (not asked again): the copy a kill left is handed to the next turn', { k1, k2, kx });
  // the record itself could not be read at that start
  const unread = async (mod) => {
    const clk = { t: T0 }, now = () => clk.t, d1 = queueOf('unread', { now }); d1.hold(5, 'words', ['i1']); const q = d1.q.takeBack('c1', mark(5), how); await turns(); d1.q.noteHandedBack('c1', 'words', 'removed', d1.stash); await q;
    const f = path.join(d1.dir, QW.FILE), good = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, '{torn');
    const d2 = queueOf('x', { mod, dir: d1.dir, now }), first = d2.taken.length; fs.writeFileSync(f, good); clk.t += QW.UNREAD_RECHECK_MS; d2.hold(9, 'another frame', ['i9']);
    return { first, then: d2.taken.map((x) => x.mark.upTo).join() };
  };
  const ur = await unread(QW), urx = await unread(red('src/server/queued-wakes.js', "    takenAtLoad();   // B-0ec4: what the file held", '    // B-0ec4: what the file held', 'what the file held waits'));
  ok(ur.first === 0 && ur.then === '5' && urx.then === '', 'a start that could not read the record: the take-back in it is said as soon as it reads again — RED CONTROL (not then): only at the next start', { ur, urx });
  ok(said === 1 && c3.taken.length === 0 && c3.q.entriesFor('c1').length === 0, 'settled, and the hub stops before the groups file holds it: said again at the next start; once it is held, no more');
});
await leg('④ the wrappers\' answers reach the record', async () => {
  const REC = { codex: { type: 'event_msg', payload: { type: 'queue_op_result', op: 'remove', id: 'i1', ok: false, reason: 'gone', msg_id: '' } }, acp: { type: 'acp', kind: 'queue_op_result', op: 'remove', id: 'i1', ok: false, reason: 'gone', msg_id: '' } };
  const feedOf = (mod, kind) => {
    const heard = [], noop = () => { };
    const S = { buffer: '', backendSessionId: 'c1' }; let feed = null;
    mod.create({ engine: { noteTurnEnd: noop }, noteHarnessModels: noop, deliverRef: { noteQueueOp: (cid, r) => heard.push(`${cid}:${r.op}:${r.id}:${r.ok}:${r.reason}`) }, permissionRulesRef: null })
      .attach(S, 'w1', { onData: (cb) => { feed = cb; } }, { feedLive: noop, broadcastToSession: noop, broadcastActiveSessions: noop, readSessionMeta: () => null, writeSessionMeta: noop, updateSessionTodos: noop });
    feed(JSON.stringify(REC[kind]) + '\n'); return heard.join();
  };
  for (const [kind, rel, from] of [['codex', 'src/server/stdout/codex-events.js', "else if (evType === 'queue_op_result') {"], ['acp', 'src/server/stdout/acp-events.js', "} else if (msg.kind === 'queue_op_result') {"]]) {
    const heard = feedOf(require(path.join(REPO, rel)), kind), cut = feedOf(red(rel, from, from.replace('queue_op_result', 'no_such_record'), 'its answer is not read'), kind);
    ok(heard === 'c1:remove:i1:false:gone' && cut === '', `${kind}: the wrapper's answer to «remove» reaches the ladder by its conversation — RED CONTROL (its branch cut): nobody hears it`, { heard, cut });
  }
});

console.log('⑤ the wakes parked for it');
await leg('⑤ a wake the pace held', async () => {
  const scene = async (tag, others, ge, { mode = null, newer = false } = {}) => {
    const W = world('paced-' + tag, ge ? { GE: ge } : {}), at = mode ? '' : '@xray ';
    const gid = await W.group('trio', A, [B, X]); await W.turnOf(X);
    if (mode) await W.eng.setNotify({ by: X, group: gid, notify: 'always' });
    W.c.now += 1000; await W.say(gid, A, at + 'the first');
    if (others) { W.c.now += 1000; await W.say(gid, B, at + 'beta\'s own'); }   // goes at once, before alpha's second is there: it carries nothing of it
    W.c.now += 1000; const s = (await W.say(gid, A, at + 'the second, within the minute')).message;
    if (others) { W.c.now += 1000; await W.say(gid, B, at + 'beta again'); }
    if (mode) await W.eng.setNotify({ by: X, group: gid, notify: mode });
    if (newer) W.deliver.owedEntries(X, 'groups')[0].meta.at += 1;   // a message newer than the log this take-back read asked for the same wake
    const owed = W.owed(X).length, posts = W.posts.length, auths = W.auths.length, told = [];
    W.deliver.onRetry((ev) => { told.push(ev); });
    const r = await W.eng.takeBack({ by: A, to: gid, ids: [s.vendorId] });
    const left = W.owed(X).map((e) => e.senders.map((c) => NAMES[c]).join('+')).join();
    await W.advanceTo(W.c.now + 15 * 60e3);
    const out = { owed, r: statesOf(r).split(',').pop(), left, more: W.posts.length - posts, auths: W.auths.length - auths, fell: told.filter((x) => x === 'fell').length, words: W.posts.slice(posts).map((p) => p.text).join('\n') };
    W.close(); return out;
  };
  const alone = await scene('alone', false);
  ok(alone.owed === 1 && alone.r === 'xray:taken-back' && alone.left === '' && alone.more === 0 && alone.auths === 0 && alone.fell === 0, 'the pace held its wake: it ends — no frame when the minute is over, no unit asked, no «it was not delivered» said', alone);
  const shared = await scene('shared', true);
  ok(shared.r === 'xray:taken-back' && shared.owed >= 1 && !shared.left.includes('alpha') && shared.left.includes('beta') && shared.more === 1 && shared.words.includes('beta again') && !shared.words.includes('within the minute'), 'another sender\'s wake in the same wait stands: it goes, for that one, under that one\'s name', { ...shared, words: undefined });
  const moded = await scene('mode', true, null, { mode: 'next-turn' }), modedX = await scene('mode-cut', true, red('src/server/groups-engine.js', 'return left.length === mine.length || (left.length > 0 && (left.some(asks) || !(lost || mine.some(asks))));', 'return left.some(asks);', 'only the mode is asked'), { mode: 'next-turn' });
  ok(moded.r === 'xray:taken-back' && moded.left === 'beta' && moded.more === 0 && moded.fell === 1 && modedX.r === 'xray:taken-back' && modedX.left === '' && modedX.fell === 0, 'xray stopped asking for wakes meanwhile: alpha\'s part ends in silence, and beta, who was told «sent in N s», is still told that it will not be — RED CONTROL (only the mode asked): beta hears nothing', { moded: { ...moded, words: undefined }, modedX: { ...modedX, words: undefined } });
  const newer = await scene('newer', false, null, { newer: true });
  ok(newer.left === 'alpha', 'a wake that a message newer than the log read here asked for too is left for its own frame to judge', { ...newer, words: undefined });
  const cut = await scene('cut', false, red('src/server/groups-engine.js', 'takeFrom(g, recs, member, { at, by }); withdrawWakes(g, member, records); }', 'takeFrom(g, recs, member, { at, by }); }', 'the parked wake stays'));
  ok(cut.left === 'alpha' && cut.fell === 1, 'RED CONTROL (the parked wake left alone): it stays owed and falls at its window, told as a delivery that failed', { ...cut, words: undefined });
});
await leg('⑤ a stopped member\'s resume', async () => {
  const DWO = require(path.join(REPO, 'src/server/delivery-wake.js')), RL = require(path.join(REPO, 'src/server/resume-line.js')), SH = require(path.join(REPO, 'src/server/stash-handover.js')), AR = require(path.join(REPO, 'src/agent-routes.js')), JM = require(path.join(REPO, 'src/job-model.js'));
  const scene = async (tag, when, { mod = DWO, sh = SH, dm = null } = {}) => {
    const live = new Set([A, B]), bounds = [], readNow = fs.readFileSync, heldFile = when.includes('held');
    // `held`: the park's file of the last run cannot be read at the start, and reads again later (`lift`)
    if (heldFile) fs.readFileSync = function (p, ...a) { if (path.basename(String(p)) === 'msg-retry.json') throw Object.assign(new Error('EIO'), { code: 'EIO' }); return readNow.call(this, p, ...a); };
    let W; try { W = world('stopped-' + tag, { peerOf: (cid) => (live.has(cid) ? { name: cid, socketPath: '/dev/null' } : null), ...(dm ? { DELIVER: dm } : {}) }); } finally { fs.readFileSync = readNow; }
    if (heldFile && !W.deliver.retryHeldState()) throw new Error('NOT FORMED: the park\'s file is held');
    W.sessions.delete('w-xray');
    const gid = await W.pair(); await W.turnOf(X);   // «hello» is read: what waits for xray from here is what this scene sends
    const view = sh.create({ activeSessions: W.sessions, getDeliver: () => W.deliver, getJobs: () => null, getGroups: () => W.eng, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM.renderNotifStash, debounceMs: 5, log: { log() { }, warn() { } }, now: () => W.c.now, dataDir: W.dataDir });
    let starts = 0, lateEnd = false;   // `lateEnd`: the first start has said its last word — its hand-over's end, or an answer with none to run
    const line = RL.createResumeLine({ start: (e) => { const p = e.payload.run(e); if (!starts++) p.then((x) => { if (!(x && x.rest)) lateEnd = true; }, () => { lateEnd = true; }); return p; }, log: () => { }, setTimer: (fn) => { bounds.push(fn); return fn; }, clearTimer: (fn) => { const i = bounds.indexOf(fn); if (i >= 0) bounds.splice(i, 1); } });   // the line's own bound, passed by hand
    let reopens = 0, take = async () => { }, r = null, answers = 0, beta = null, betaTold = null, missed = 0;
    const live1 = () => { live.add(X); W.sessions.set('w-xray', { claudeSessionId: X, backendSessionId: X, name: 'xray', mode: 'chat', backend: 'claude' }); };
    // beta's word lands while the session comes up: the ladder judged xray stopped, the park finds it running — «its next turn carries it»
    const betaSays = async () => { W.c.now += 1000; beta = await W.eng.sendToAgent({ from: B, to: X, text: 'beta has a word too', wake: false }); betaTold = W.deliver.parkEndedWake(X, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'beta', cardText: 'beta has a word too', sender: B, meta: { gid: beta.group.id, at: beta.message.at } }); };
    // …or a job's result does: its words in the stash, then the same question of the park
    const jobSays = () => { W.deliver.stashFor(X, { source: 'agent', kind: 'notification', fromName: 'Background Work · build', text: 'the build is done' }); betaTold = W.deliver.parkEndedWake(X, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · build', meta: { jobId: 'jb-1', jobName: 'build' } }); };
    const bound = async () => { for (const fn of bounds.splice(0)) fn(); await until(() => !W.deliver.retryPeek(X).length, 'the wake left the park at the line\'s bound'); };   // the start runs on: a late one
    // beta wakes xray too while nobody is there yet: a wake of its own, owed, whose timer is due at once — it runs into the start that holds the claim
    const betaWakes = async () => { W.c.now += 1000; await W.eng.sendToAgent({ from: B, to: X, text: 'beta wakes it too', wake: true }); for (const t of W.c.timers.splice(0)) t.fn(); await until(() => !W.deliver.endedEntries(X).length, 'beta\'s own wake was turned away'); };
    // beta's word of before, unread: owed to it by the last run's file, or asked for in a start's very last step
    const before = heldFile || when === 'late-gap' ? await W.eng.sendToAgent({ from: B, to: X, text: 'beta asked before', wake: false }) : null;
    const lift = async () => {
      W.c.now += 31e3; const meta = { gid: before.group.id, at: before.message.at };
      fs.writeFileSync(path.join(W.dataDir, 'msg-retry.json'), JSON.stringify({ [X]: [{ id: 'rt-old-1', cid: X, text: null, fromName: 'beta', cardText: 'beta asked before', kind: 'peer', spendReason: 'peer-message', producer: 'groups', producers: ['groups'], key: null, meta, metas: [meta], senders: [B], held: { why: 'ended', reason: '' }, charged: null, firstAt: T0, nextAt: T0, attempts: [], deliveries: 1 }] }));
      await W.deliver.noteTurnEnd(null); await until(() => !W.deliver.retryHeldState(), 'the park\'s file reads again');
    };
    if (when === 'late-gap') { const free = view.releaseWake; view.releaseWake = (...a) => { free(...a); if (!betaTold) betaTold = W.deliver.parkEndedWake(X, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'beta', cardText: 'beta asked before', sender: B, meta: { gid: before.group.id, at: before.message.at } }); }; }
    const unread = () => { const tail = W.store.readTail; W.store.readTail = (...a) => { if (a[1] === gid) throw Object.assign(new Error('EIO'), { code: 'EIO' }); return tail(...a); }; return () => { W.store.readTail = tail; }; };
    let readable = () => { };
    const orch = mod.create({
      resumeLine: line, getStashHandover: () => view, now: () => W.c.now, log: () => { },
      seams: {
        keyOf: (cid) => ({ sessionKey: 'claude:' + cid }), isArchived: () => false, rowOf: () => ({ headless: true, resumeContinues: 'goal' }), noteResumed: () => { },
        factsOf: async () => { if (when === 'line') await take(); if (when === 'unread') readable = unread(); return { goal: 'none', timerMark: null, queue: 0, mode: 'chat', cwd: '/w', hostId: null, kept: true, stopReason: 'dead-socket-at-boot', stoppedAt: T0 - 60e3, endedBy: null, accountId: null }; },
        reopen: async () => {
          reopens++;
          if (when === 'reopen') await take();
          if (when === 'late-early') await take();
          if (when === 'inbox') { await take(); setImmediate(betaSays); }
          if (when.startsWith('late')) await bound();
          if (['late', 'late-over', 'late-first', 'late-gap', 'late-held'].includes(when)) await take();
          if (when === 'held') await take();
          if (heldFile) await lift();
          if (heldFile) await take();
          if (when === 'late-gone') return { ok: false, why: 'it did not come up' };
          if (when === 'late-twin' || when === 'late-first') await betaWakes();
          if (when === 'late-twin') await take();
          live1();
          if (when === 'job') { jobSays(); await take(); }
          if (when === 'stamp') await betaSays();
          if (when === 'rides' || when === 'late-rides') { await betaSays(); await take(); }
          if (['over', 'late-over', 'late-early'].includes(when)) { if (!r) await take(); await betaSays(); }
          return { ok: true, sessionId: 'w-xray' };
        },
        markPosting: (cid) => (when === 'stamp' && !missed++ ? 'not-landed' : W.deliver.markEndedPosting(cid)), markResumed: (cid, f) => W.deliver.markEndedResumed(cid, f), inboxOf: (cid) => ({ open: live.has(cid) && (when !== 'inbox' || !!betaTold) }),
        noteLateWake: (cid, e, x) => { lateEnd = true; return W.deliver.noteLateWake(cid, e, x); }, forgetLateStart: (cid, e) => { lateEnd = true; W.deliver.forgetLateStart(cid, e); },
      },
      spendGuard: { authorize: () => ({ ok: true }) }, identityOf: () => ({ key: 'slot-1', name: 'Personal' }), quotaVerdictFor: () => ({ usable: true }), usageCacheKeyFor: () => 'k-1', jobGrantOf: () => ({ granted: false, by: null }), sleep: () => (when === 'inbox' ? until(() => betaTold, 'beta asks before the inbox opens') : Promise.resolve()),
    });
    W.c.now += 1000;
    const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'come back to this', wake: true });
    if (when === 'posting') W.answers.push(async () => { await take(); return { ok: true, phase: 'written' }; });   // a paired machine holds the frame until the session's inbox opens
    if (when === 'refused') W.answers.push({ ok: false, phase: 'connect', reason: 'nobody listens' });
    const owed = W.deliver.endedEntries(X).length, auths = W.auths.length;   // the send asked the ceiling once, and gave it back when nobody was there: counted from here
    take = async () => { if (!r) r = await W.eng.takeBack({ by: A, to: X, ids: [s.message.vendorId] }); };
    if (when === 'park') { await take(); }
    W.deliver.onRetry((ev) => { if (ev === 'wake') answers++; });
    const left = W.deliver.endedEntries(X).length;
    W.deliver.registerEndedWake((cid, e) => orch.onEndedWake(cid, e));
    if (when === 'stamp') { for (const t of W.c.timers.splice(0)) t.fn(); await until(() => missed === 1 && W.deliver.endedEntries(X).some((e) => !e.inflight), 'the posting mark missed the disk, and the wake is still owed'); await take(); }
    await W.advanceTo(W.c.now + 60e3); await turns(20); await W.settle();
    if (when.startsWith('late')) { await until(() => lateEnd, 'the late start has said its last word'); await turns(20); await W.advanceTo(W.c.now + 60e3); await turns(20); await W.settle(); }   // the late start has answered, and what it left owed is asked again
    readable();
    if (when === 'refused') await take();
    const out = { owed, left: when === 'park' ? left : W.deliver.endedEntries(X).length, r: r && statesOf(r), reopens, posts: W.posts.length, auths: W.auths.length - auths, state: W.state(s.group.id, s.message), gid: gid === s.group.id };
    if (when === 'none') out.answers = answers;
    if (betaTold) out.told = betaTold.live === true;
    if (when === 'posting') out.handed = (await W.turnOf(X)).text.includes('come back to this');
    if (when === 'job') out.reason = (W.auths[W.auths.length - 1] || {}).reason;
    if (when === 'job') out.words = W.posts.map((p) => p.text).join('\n').includes('the build is done');
    live1(); W.deliver.parkEndedWake(X, { producer: 'probe', spendReason: 'peer-message' }); out.late = W.deliver.withdrawOwed(X, 'probe', () => 'end');   // asked last: a delivery that comes now rides no start that is over
    W.close(); return out;
  };
  const none = await scene('none', 'none');
  ok(none.owed === 1 && none.reopens === 1 && none.posts === 1 && none.gid, 'the scene: a wake to a stopped xray is owed, resumes it and hands it one frame', none);
  const park = await scene('park', 'park');
  ok(park.owed === 1 && park.left === 0 && park.r === 'xray:taken-back' && park.reopens === 0 && park.posts === 0 && park.auths === 0, 'taken back while it waits: xray is not resumed, nothing is asked of the ceiling', park);
  const inLine = await scene('line', 'line');
  ok(inLine.r === 'xray:taken-back' && inLine.reopens === 0 && inLine.posts === 0 && inLine.left === 0, 'taken back while its start stands in the resume line: not resumed', inLine);
  const during = await scene('reopen', 'reopen');
  ok(during.r === 'xray:taken-back' && during.reopens === 1 && during.posts === 0 && during.auths === 0 && during.left === 0 && during.state === 'taken-back', 'taken back while its session is being resumed: the session stands idle — no frame, no turn, no unit', during);
  // the two doors after the reopen: the start asks its own entry, the hand-over asks whether anything still waits
  const start = red('src/server/delivery-wake.js', 'if (entry.withdrawn) { sh.releaseWake(cid, claim);', 'if (false) { sh.releaseWake(cid, claim);', 'the start does not ask'), door = red('src/server/stash-handover.js', 'if (prep.bare && groupsWaitingFor(cid) === 0) {', 'if (false) {', 'the hand-over does not ask');
  const one = await scene('one', 'reopen', { mod: start }), cut = await scene('cut', 'reopen', { mod: start, sh: door });
  ok(one.posts === 0 && one.auths === 0 && cut.r === 'xray:taken-back' && cut.posts === 1, 'the hand-over\'s own question holds alone — RED CONTROL (neither asks): a frame is posted and a turn billed for a message nobody will show xray', { one, cut });
  const late = await scene('late', 'late'), lateX = await scene('late-cut', 'late', { sh: door, dm: red('src/server/conversation-deliver.js', "if (r && r.code === 'start_bound') noteLate(cid, e);", "if (false) noteLate(cid, e);", 'a late start is forgotten') });
  ok(late.r === 'xray:taken-back' && late.reopens === 1 && late.posts === 0 && late.auths === 0 && late.late === 0, 'the start passed the line\'s bound and answers later, its message taken back in between: it hands nothing over', late);
  ok(lateX.posts === 1, 'RED CONTROL (a late start forgotten, the hand-over does not ask): it posts, and a turn is billed', lateX);
  // somebody else's word rides that resume
  const RIDE = '    for (const e of startsOf(cid)) if (live || e !== own) { onStart(e, delivery); holds(e); }   // B-0ec4: a start that runs hands this one\'s words over too (its own entry takes it below)\n', mineToo = (x) => x.r === 'xray:taken-back' && x.state === 'taken-back' && x.reopens === 1 && x.posts === 1 && x.left === 0 && x.late === 0;
  const rides = await scene('rides', 'rides'), over = await scene('over', 'over');
  ok([rides, over].every((x) => x.told === true && x.r === 'xray:taken-back' && x.state === 'taken-back' && x.reopens === 1 && x.posts === 1 && x.auths === 1), 'beta was told «its next turn carries it» because of that resume: alpha\'s take-back leaves the hand-over to beta, whichever came first', { rides, over });
  const ridesX = await scene('rides-cut', 'rides', { dm: red('src/server/conversation-deliver.js', RIDE, '', 'who rides a resume is not known') });
  ok(ridesX.told === true && ridesX.posts === 0, 'RED CONTROL (who rides it not known): the hand-over ends with alpha\'s message, and beta\'s word waits in a session that stands idle', ridesX);
  const lateRides = await scene('late-rides', 'late-rides'), lateOver = await scene('late-over', 'late-over');
  ok([lateRides, lateOver].every((x) => x.told === true && x.r === 'xray:taken-back' && x.state === 'taken-back' && x.reopens === 1 && x.posts === 1 && x.auths === 1 && x.late === 0), 'the same where that start had passed the line\'s bound: it is beta\'s now, whichever came first', { lateRides, lateOver });
  const lateX2 = await scene('late-rides-cut', 'late-rides', { dm: red('src/server/conversation-deliver.js', ', ...lateOf(cid)];', '];', 'who rides a late start is not known') });
  ok(lateX2.told === true && lateX2.posts === 0, 'RED CONTROL (who rides a late start not known): beta was told «its next turn carries it», and no turn comes', lateX2);
  const early = await scene('late-early', 'late-early'), earlyX = await scene('late-early-cut', 'late-early', { dm: red('src/server/conversation-deliver.js', "if (r && r.code === 'start_bound') noteLate(cid, e);", "if (r && r.code === 'start_bound' && !e.withdrawn) noteLate(cid, e);", 'a start whose message was taken back is not known as late') });
  ok(mineToo(early) && early.told === true && early.auths === 1 && earlyX.told === true && earlyX.posts === 0, 'taken back BEFORE the line\'s bound: the start is known past it, and beta\'s word takes it over — RED CONTROL (it is forgotten there): beta was told «its next turn carries it», and no turn comes', { early, earlyX });
  // …while the session it resumed has not opened its inbox yet
  const inbox = await scene('inbox', 'inbox'), inboxX = await scene('inbox-cut', 'inbox', { mod: red('src/server/delivery-wake.js', '    const inbox = await inboxOpened(cid, r.sessionId);\n', "    if (entry.withdrawn) { sh.releaseWake(cid, claim); return { ok: true, outcome: 'running', code: 'taken-back', sessionId: r.sessionId }; }\n    const inbox = await inboxOpened(cid, r.sessionId);\n", 'the start gives up before the inbox opens') });
  ok(mineToo(inbox) && inbox.told === true && inbox.auths === 1 && inboxX.told === true && inboxX.posts === 0, 'taken back before the session\'s inbox opens, and beta asks before it does: the start waits on and hands beta\'s word over — RED CONTROL (it gives up at once): beta was told «its next turn carries it», and no turn comes', { inbox, inboxX });
  // …in the very last step of a late start: its answer «taken back» is made, its end is not written down yet
  const gap = await scene('late-gap', 'late-gap'), gapX = await scene('late-gap-cut', 'late-gap', { dm: red('src/server/conversation-deliver.js', "    if (known && r.code === 'taken-back') {   // …and somebody", '    if (false) {   // …and somebody', 'a late start\'s answer is the last word') });
  ok(mineToo(gap) && gap.told === true && gap.auths === 1 && gapX.told === true && gapX.posts === 0, 'beta takes a late start over between its answer and its end: it is owed again and the session it resumed is handed the frame, never a second resume — RED CONTROL (the answer the last word): no turn comes', { gap, gapX });
  // …or is owed one already, by the last run's file, which reads again while the start runs
  const LIFT = "          if (isEnded(e) && live && live.withdrawn) {", LATE = "          if (isEnded(e)) for (const s of lateOf(cid)) onStart(s, withRiders(e), false);   // B-0ec4: a start past the line's bound hands over for this one too (it holds the claim: one in the line may be turned away by it)\n";
  const held = [await scene('held', 'held'), await scene('held-first', 'held-first'), await scene('late-held', 'late-held'), await scene('late-held-first', 'late-held-first')];
  ok(held.every((x) => mineToo(x) && x.auths === 1), 'a wake owed to beta comes back from the last run\'s file while the start runs, in the line or past its bound, before or after alpha\'s take-back: one resume, one turn, beta\'s', held);
  const heldX = await scene('held-cut', 'held', { dm: red('src/server/conversation-deliver.js', LIFT, '          if (false) {', 'it folds into the resume of a message taken back') }), heldY = await scene('late-held-cut', 'late-held', { dm: red('src/server/conversation-deliver.js', LATE, '', 'a late start is not told of it') });
  ok([heldX, heldY].every((x) => x.r === 'xray:taken-back' && x.posts === 0), 'RED CONTROLS (it folds into the resume of a message taken back; a late start is not told of it): beta\'s wake ends with no turn', { heldX, heldY });
  // …or wakes xray by itself while nobody is there yet: that wake is turned away by the start that holds the claim (`auths`: beta's own send asked the ceiling, and gave it back)
  const twin = await scene('late-twin', 'late-twin'), first = await scene('late-first', 'late-first');
  ok([twin, first].every((x) => mineToo(x) && x.auths === 2), 'beta\'s own wake runs into that late start: the hand-over is beta\'s, whichever of the two came first, and it is one turn', { twin, first });
  const cutAlone = red('src/server/conversation-deliver.js', 'if (live || e !== own) { onStart(e, delivery); holds(e); }', 'if (live) { onStart(e, delivery); holds(e); }', 'a wake of its own rides nothing'), twinX = await scene('late-twin-cut', 'late-twin', { dm: cutAlone }), firstX = await scene('late-first-cut', 'late-first', { dm: cutAlone });
  ok([twinX, firstX].every((x) => x.r === 'xray:taken-back' && x.posts === 0), 'RED CONTROL (a wake of its own rides nothing): beta was told xray is being resumed, and no turn comes', { twinX, firstX });
  // an answer that keeps the wake owed keeps who rides it
  const stamp = await scene('stamp', 'stamp'), stampX = await scene('stamp-cut', 'stamp', { dm: red('src/server/conversation-deliver.js', "        delete e.inflight;\n        if (r && r.code === 'start_bound')", "        delete e.inflight; delete e.riders;\n        if (r && r.code === 'start_bound')", 'riders leave with any answer') });
  const stampY = await scene('stamp-line', 'stamp', { dm: red('src/server/conversation-deliver.js', 'const asked = ended ? withRiders(e) : e;', 'const asked = ended && e.inflight ? withRiders(e) : e;', 'riders are asked for in the line alone') });
  ok(mineToo(stamp) && stamp.told === true && stamp.auths === 1 && [stampX, stampY].every((x) => x.told === true && x.r === 'xray:taken-back' && x.posts === 0), 'its posting mark missed the disk and the wake is asked again: alpha takes back in between, and the next try is beta\'s — RED CONTROLS (riders leave with any answer; or are asked for in the line alone): it ends with alpha\'s, and beta waits', { stamp, stampX, stampY });
  // a job's result, stashed while the session came up
  const job = await scene('job', 'job'), jobX = await scene('job-cut', 'job', { sh: red('src/server/stash-handover.js', '        const since = prepareHandOver(cid, id);', "        const since = { ok: false, code: 'nothing_waiting' };", 'what came during the resume is not claimed') });
  ok(job.told === true && job.r === 'xray:taken-back' && job.posts === 1 && job.words && job.auths === 1 && job.reason === 'job-notification', 'a job\'s result came during that resume and was told the same: the hand-over carries its words, one turn, asked of the ceiling as a job\'s', job);
  const jobY = await scene('job-reason', 'job', { dm: red('src/server/conversation-deliver.js', '      if (first && why[first]) Object.assign(e, { producer: first, spendReason: why[first] });\n', '', 'the turn keeps the first asker\'s reason') });
  ok(jobY.posts === 1 && jobY.reason === 'peer-message', 'RED CONTROL (the turn keeps the first asker\'s reason): the job\'s turn is counted as a peer\'s', jobY);
  ok(jobX.told === true && jobX.posts === 0, 'RED CONTROL (what came during the resume not claimed): the result waits in a session that stands idle', jobX);
  // the turn's own report is the delivery: from the hand-over's last door on it is on its way
  const posting = await scene('posting', 'posting'), postingX = await scene('posting-cut', 'posting', { sh: red('src/server/stash-handover.js', 'const starts = prep.bare ? reportStarts(cid) : null;', 'const starts = null;', 'a frame on its way says nothing') });
  ok(posting.r === 'xray:too-late/on-its-way' && posting.posts === 1 && posting.handed && posting.auths === 1, 'its frame has left for a machine that holds it until the inbox opens: too late, and the turn it starts reads the message', posting);
  ok(postingX.r === 'xray:taken-back' && postingX.posts === 1 && !postingX.handed, 'RED CONTROL (a frame on its way says nothing): alpha is told «taken back», and a turn is billed for a report that holds nothing', postingX);
  const refused = await scene('refused', 'refused'), refusedX = await scene('refused-cut', 'refused', { sh: red('src/server/stash-handover.js', '      if (starts) starts(r);\n', '', 'a frame that did not go is not told') });
  ok(refused.r === 'xray:taken-back' && refused.posts === 0 && refusedX.r === 'xray:too-late/on-its-way', 'a frame that did not go gives it back — RED CONTROL (not told): alpha hears «on its way» for words nobody carries', { refused, refusedX });
  // …until that turn begins: on its way is then what its report holds, and what found no room there waits again
  const began = async (tag, play, ge = null) => {
    const W = world('began-' + tag, ge ? { GE: ge } : {}), one = await W.group('one', A, [X]), two = await W.group('two', A, [X]); await W.turnOf(X);
    const m1 = (await W.post(one, A, 'the older word ' + 'x'.repeat(300), { wake: false })).message, m2 = (await W.post(two, A, 'the newer word', { wake: false })).message;
    W.eng.reportStarts(X)({ ok: true }); W.c.now += 1000;
    if (play !== 'out') W.eng.turnBegan(X);   // src/agent-routes.js, right before it composes (pinned below)
    let shown = '';
    if (play === 'part') { const rep = W.eng.reportsForTurn(X, { budget: 700 }); shown = rep.text; }
    if (play === 'unfit') { const rep = W.eng.reportsForTurn(X, { budget: 4000 }); shown = rep.text; W.eng.reportsNotSent(X, rep.marks); }
    const r1 = statesOf(await W.eng.takeBack({ by: A, to: one, ids: [m1.vendorId] })), r2 = statesOf(await W.eng.takeBack({ by: A, to: two, ids: [m2.vendorId] })); W.close();
    return { r: [r1, r2].map((x) => x.replace('xray:', '')).join(), shown: [shown.includes('the older word'), shown.includes('the newer word')].join() };
  };
  const WAY = 'too-late/on-its-way', BACK = 'taken-back', bg = { out: await began('out', 'out'), part: await began('part', 'part'), unfit: await began('unfit', 'unfit'), none: await began('none', 'none') };
  ok(bg.out.r === `${WAY},${WAY}` && bg.part.shown === 'false,true' && bg.part.r === `${BACK},${WAY}` && bg.unfit.shown === 'true,true' && bg.unfit.r === `${BACK},${BACK}` && bg.none.r === `${BACK},${BACK}`, 'the turn of that frame has begun: on its way is what its report holds — a group it had no room for, a report that did not fit the answer, no report at all: those messages wait, and are their sender\'s to take back', bg);
  const outlives = red('src/server/groups-engine.js', 'if (x.start) noMoreOnItsWay(x); }', '; }', 'the frame\'s stretch outlives its turn\'s report'), bgX = { part: await began('part-cut', 'part', outlives), unfit: await began('unfit-cut', 'unfit', outlives), none: await began('none-cut', 'none', outlives) };
  ok(Object.values(bgX).every((x) => x.r === `${WAY},${WAY}`), 'RED CONTROL (the frame\'s stretch outlives it): their sender hears «on its way» for words that turn did not carry', bgX);
  const route = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8'), at = (t) => { const i = route.indexOf(t); return i >= 0 && route.indexOf(t, i + 1) < 0 ? i : -1; }, atBegan = at('ge.turnBegan?.(myCid);'), atRep = at('ge.reportsForTurn(myCid, {');
  const depthOf = (t) => (/^( *)/.exec(route.slice(route.lastIndexOf('\n', at(t)) + 1)) || [])[1].length, line = (/^ *(.*?) *\/\//.exec(route.slice(route.lastIndexOf('\n', atBegan) + 1)) || [])[1];
  ok(atBegan > 0 && atRep > atBegan && !/\bawait\b/.test(route.slice(atBegan, atRep)) && line === 'ge.turnBegan?.(myCid);' && depthOf('ge.turnBegan?.(myCid);') === depthOf('const room = Math.min(GROUP_REPORT_BUDGET,'), 'the prompt hook says that the turn began right before it composes the turn\'s report, with nothing awaited in between, and says it whether or not there is room for a report (its one door)', { atBegan, atRep, line });
  // how many wait cannot be told: the wake goes
  const blind = await scene('unread', 'unread'), blindX = await scene('unread-cut', 'unread', { sh: red('src/server/stash-handover.js', '(pv.pending.length || !pv.unread)', 'true', 'a log that does not read counts as none') });
  ok(blind.reopens === 1 && blind.posts === 1 && blindX.reopens === 0 && blindX.posts === 0, 'the group\'s log does not read while the start asks what waits: not known is not «nothing», the wake goes — RED CONTROL (counted as none): it ends, and nobody is woken for alpha\'s message', { blind, blindX });
  // …and a log that did not read: the strip's tick never asks the disk for it again (a mount may hold the loop before it fails), only a change of its group does; a hand-over that must know has it read now
  const again = async (tag, ge = null) => {
    const W = world('again-' + tag, ge ? { GE: ge } : {}), gid = await W.pair(); await W.turnOf(X); await W.post(gid, A, 'one word', { wake: false });
    let reads = 0, dark = true; const tail = W.store.readTail;
    W.store.readTail = (...a) => { if (a[1] === gid) { reads++; if (dark) throw Object.assign(new Error('EIO'), { code: 'EIO' }); } return tail(...a); };
    const ask = (o = {}) => { const n = reads, v = W.eng.reportsForTurn(X, { preview: true, ...o }); return `${v.unread ? '?' : v.pending.length}${reads > n ? ' read' : ''}`; };
    const out = { first: ask() }; W.c.now += 5000; out.tick = [ask(), ask()].join(); out.dark = ask({ fresh: true });
    dark = false; W.c.now += 5000; out.tickAfter = ask(); out.fresh = ask({ fresh: true }); out.kept = ask();
    await W.post(gid, A, 'a second word', { wake: false }); dark = true; out.moved = ask(); out.movedTick = ask();
    dark = false; await W.post(gid, A, 'a third word', { wake: false }); out.told = ask(); W.close(); return out;
  };
  const ag = await again('head'), MEMO = 'if (hit && hit.sig === sig && !(fresh && hit.value.unread)) return hit.value;';
  ok(JSON.stringify(ag) === JSON.stringify({ first: '? read', tick: '?,?', dark: '? read', tickAfter: '?', fresh: '1 read', kept: '1', moved: '? read', movedTick: '?', told: '3 read' }), 'a log that failed is read once; the strip looks as often as it likes and reads nothing; a hand-over asks the disk itself, and what it learned is the strip\'s; the next message of the group has it read again', ag);
  const agX = await again('cut', red('src/server/groups-engine.js', MEMO, 'if (hit && hit.sig === sig) return hit.value;', 'a failed read is a fact for the hand-over too')), agY = await again('tick', red('src/server/groups-engine.js', MEMO, 'if (hit && hit.sig === sig && !hit.value.unread) return hit.value;', 'the strip asks a failed log at every look'));
  ok(agX.dark === '?' && agX.fresh === '?' && agY.tick === '? read,? read', 'RED CONTROLS (the failed read kept as a fact for who must know; asked again at every look): the hand-over never learns that a word waits; every tick reads the dark log', { agX, agY });
  // a late start that never comes up is late no more
  const gone = await scene('late-gone', 'late-gone'), goneX = await scene('late-gone-cut', 'late-gone', { mod: red('src/server/delivery-wake.js', 'try { return over(await start()); } catch (e) { over(null); throw e; }', 'return start();', 'a late start that failed is kept') });
  ok(gone.reopens === 1 && gone.posts === 0 && gone.late === 0 && goneX.late === 1, 'a late start that did not come up is forgotten — RED CONTROL (kept): the next word to xray would ride a start that is over', { gone, goneX });
});
const STOPPED = { peerOf: (cid) => (cid === X ? null : { name: cid, socketPath: '/dev/null' }) };
const dueNow = (W) => { for (const t of W.c.timers.splice(0)) t.fn(); };
await leg('⑤ the hub stops while the start of a message taken back runs', async () => {
  const scene = async (tag, dm = null) => {
    const W = world('boot-' + tag, STOPPED); W.sessions.delete('w-xray'); W.c.now += 1000;
    const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'come back to this', wake: true }); let r = null;
    W.deliver.registerEndedWake(async () => { r = statesOf(await W.eng.takeBack({ by: A, to: X, ids: [s.message.vendorId] })); return new Promise(() => { }); });
    dueNow(W); await until(() => r, 'taken back while its start runs'); W.close();
    const row = (JSON.parse(fs.readFileSync(path.join(W.dataDir, 'msg-retry.json'), 'utf8'))[X] || [])[0] || {}; let starts = 0;
    const V = world('boot-next-' + tag, { ...STOPPED, dir: W.dataDir, shared: { now: W.c.now, timers: [] }, ...(dm ? { DELIVER: dm } : {}) }); V.sessions.delete('w-xray');
    V.deliver.registerEndedWake(async () => { starts++; return { ok: true, outcome: 'delivered', sessionId: 'w-xray' }; }); await V.advanceTo(V.c.now + 60e3); await V.settle(); V.close();
    return { r, onDisk: !!row.withdrawn && !!row.inflight, starts };
  };
  const h = await scene('head'), x = await scene('cut', red('src/server/conversation-deliver.js', 'if (isEnded(e) && e.withdrawn) { notes.push(', 'if (false) { notes.push(', 'the next process offers it again'));
  ok(h.r === 'xray:taken-back' && h.onDisk && h.starts === 0, 'the next process finds the wake on disk with its mark, and resumes nobody for it', h);
  ok(x.onDisk && x.starts === 1, 'RED CONTROL (it is offered to the line again): xray is resumed for a message taken back', x);
});
await leg('⑤ a late start whose end never comes', async () => {
  const scene = async (tag, over, dm = null) => {
    const W = world('never-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}) }); W.sessions.delete('w-xray'); const starts = [];
    W.deliver.registerEndedWake((cid, e) => new Promise((end) => { starts.push({ e, end }); }));
    const wakes = async (from, text, n) => { W.c.now += 1000; const m = await W.eng.sendToAgent({ from, to: 'xray', text, wake: true }); dueNow(W); await until(() => starts.length === n, `start ${n} runs`); return m; };
    const s = await wakes(A, 'one', 1); starts[0].end({ ok: false, outcome: 'failed', code: 'start_bound', why: 'past the line\'s bound' }); await until(() => !W.deliver.endedEntries(X).length, 'it left the park at the line\'s bound');
    over(W); await wakes(B, 'two', 2); const old = starts[0].e, riders = (old.riders || []).length;
    await W.eng.takeBack({ by: A, to: X, ids: [s.message.vendorId] });
    W.deliver.noteLateWake(X, old, { ok: true, outcome: 'running', code: 'taken-back', sessionId: 'w-old' });   // …and it answers after all
    const out = { riders, judged: !!old.withdrawn, owed: W.deliver.retryPeek(X).length }; starts[1].end({ ok: true, outcome: 'delivered', sessionId: 'w-xray' }); await turns(20); W.close(); return out;
  };
  const hour = (W) => { W.c.now += 3600e3; }, ends = (W) => { W.deliver.noteConversationEnded(X, 'archived'); }, dead = (x) => x.riders === 0 && !x.judged && x.owed === 1;
  const h = await scene('hour', hour), e = await scene('ended', ends), open = await scene('open', () => { });
  ok(dead(h) && dead(e) && open.riders === 1, 'an hour later, or once its conversation was archived, a start that never answered is over: beta\'s word rides its own wake alone, no take-back is judged over the dead one, and an answer that comes after all makes no second wake owed (one still inside its hour takes the rider)', { h, e, open });
  const hX = await scene('hour-cut', hour, red('src/server/conversation-deliver.js', 'const LATE_START_MS = RETRY_MAX_MS;', 'const LATE_START_MS = Infinity;', 'a late start is kept for good')), eX = await scene('ended-cut', ends, red('src/server/conversation-deliver.js', '{ lateStarts.delete(cid); return queued.dropConversation(cid, why); }', '{ return queued.dropConversation(cid, why); }', 'an ended conversation keeps its late starts'));
  ok(hX.riders === 1 && eX.riders === 1, 'RED CONTROLS (no bound; the end of the conversation not heard): beta\'s word rides a start nobody will answer for', { hX, eX });
  const again = await scene('hour-again', hour, red('src/server/conversation-deliver.js', "if (known && r.code === 'taken-back') {", "if (r.code === 'taken-back') {", 'a dead start makes a wake owed again'));
  ok(again.owed === 2, 'RED CONTROL (its late answer believed): a second wake is owed to xray, for nobody', again);
});
await leg('⑤ somebody takes the start over', async () => {
  const scene = async (tag, dm) => {
    const W = world('over-' + tag, { peerOf: (cid) => (cid === X ? null : { name: cid, socketPath: '/dev/null' }), ...(dm ? { DELIVER: dm } : {}) }); W.sessions.delete('w-xray');
    W.c.now += 1000; const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'come back to this', wake: true });
    const calls = []; let r = null, b = null;
    W.deliver.registerEndedWake(async (cid, e) => {
      calls.push((e.senders || []).map((c) => NAMES[c]).join('+'));
      if (calls.length > 1) return { ok: true, outcome: 'delivered', sessionId: 'w-xray' };
      r = statesOf(await W.eng.takeBack({ by: A, to: X, ids: [s.message.vendorId] }));   // while it stands in the line…
      W.c.now += 1000; b = await W.eng.sendToAgent({ from: B, to: 'xray', text: 'and beta', wake: true });   // …and beta wakes xray before that start has answered
      return { ok: false, outcome: 'refused', code: 'taken-back', why: 'taken back' };
    });
    await W.advanceTo(W.c.now + 60e3); await turns(20); await W.settle();
    const out = { r, calls, state: W.state(s.group.id, s.message), beta: b && W.state(b.group.id, b.message) }; W.close(); return out;
  };
  // it is written down before it is answered: a hub that dies here finds beta's wake in the file, not one whose message was taken back
  const disk = async (tag, dm) => {
    const W = world('over-disk-' + tag, { peerOf: (cid) => (cid === X ? null : { name: cid, socketPath: '/dev/null' }), ...(dm ? { DELIVER: dm } : {}) }); W.sessions.delete('w-xray');
    W.c.now += 1000; const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'come back to this', wake: true }); let got = null;
    const row = () => { const e = (JSON.parse(fs.readFileSync(path.join(W.dataDir, 'msg-retry.json'), 'utf8'))[X] || [])[0]; return e ? (e.withdrawn ? 'nobody' : (e.senders || []).map((c) => NAMES[c]).join('+')) : 'no wake'; };
    W.deliver.registerEndedWake(async () => {
      if (got) return { ok: true, outcome: 'delivered', sessionId: 'w-xray' };
      await W.eng.takeBack({ by: A, to: X, ids: [s.message.vendorId] });
      W.c.now += 1000; const b = await W.eng.sendToAgent({ from: B, to: X, text: 'and beta', wake: false });
      const told = W.deliver.parkEndedWake(X, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'beta', cardText: 'and beta', sender: B, meta: { gid: b.group.id, at: b.message.at } });
      got = { told: told.parked === true && told.merged === true, onDisk: row() };   // read in the same step as the answer
      return { ok: false, outcome: 'refused', code: 'taken-back', why: 'taken back' };
    });
    await W.advanceTo(W.c.now + 60e3); await turns(20); await W.settle(); W.close(); return got;
  };
  const dk = await disk('head'), dkX = await disk('cut', red('src/server/conversation-deliver.js', 'takeOverStart(e, d); if (now) writeRetryNow(); }', 'takeOverStart(e, d); }', 'a take-over answered before it is written'));
  ok(dk && dk.told && dk.onDisk === 'beta' && dkX && dkX.told && dkX.onDisk !== 'beta', 'a take-over is on disk under beta\'s name when beta is told — RED CONTROL (written later): the file still says otherwise at that moment, and a hub that dies there owes beta nothing', { dk, dkX });
  // two starts at once, one past the line's bound (it holds the claim) and one in the line, both for messages taken back: the wake a held file brings back is BOTH's
  const both = async (tag, dm) => {
    const readNow = fs.readFileSync; fs.readFileSync = function (p, ...a) { if (path.basename(String(p)) === 'msg-retry.json') throw Object.assign(new Error('EIO'), { code: 'EIO' }); return readNow.call(this, p, ...a); };
    let W; try { W = world('over-both-' + tag, { peerOf: (cid) => (cid === X ? null : { name: cid, socketPath: '/dev/null' }), ...(dm ? { DELIVER: dm } : {}) }); } finally { fs.readFileSync = readNow; }
    W.sessions.delete('w-xray'); const starts = [], before = await W.eng.sendToAgent({ from: B, to: X, text: 'beta asked before', wake: false }), meta = { gid: before.group.id, at: before.message.at };
    W.deliver.registerEndedWake((cid, e) => new Promise((end) => { starts.push({ e, end }); }));
    const wakes = async (text, n) => { W.c.now += 1000; const m = await W.eng.sendToAgent({ from: A, to: 'xray', text, wake: true }); for (const t of W.c.timers.splice(0)) t.fn(); await until(() => starts.length === n, `start ${n} runs`); return m.message.vendorId; };
    const ids = [await wakes('one', 1)]; starts[0].end({ ok: false, outcome: 'failed', code: 'start_bound', why: 'past the line\'s bound' }); await until(() => !W.deliver.endedEntries(X).length, 'the first start left the park');
    ids.push(await wakes('two', 2)); await W.eng.takeBack({ by: A, to: X, ids });
    if (!W.deliver.retryHeldState() || !starts.every(({ e }) => e.withdrawn)) throw new Error('NOT FORMED: a held park, and two starts nobody asks for');
    W.c.now += 31e3; fs.writeFileSync(path.join(W.dataDir, 'msg-retry.json'), JSON.stringify({ [X]: [{ id: 'rt-old-1', cid: X, text: null, fromName: 'beta', cardText: 'beta asked before', kind: 'peer', spendReason: 'peer-message', producer: 'groups', producers: ['groups'], key: null, meta, metas: [meta], senders: [B], held: { why: 'ended', reason: '' }, charged: null, firstAt: T0, nextAt: T0, attempts: [], deliveries: 1 }] }));
    await W.deliver.noteTurnEnd(null); await until(() => !W.deliver.retryHeldState(), 'the park\'s file reads again');
    const out = starts.map(({ e }) => (e.withdrawn ? 'nobody' : (e.senders || []).map((c) => NAMES[c]).join('+'))).join();
    starts[1].end({ ok: true, outcome: 'delivered', sessionId: 'w-xray' }); await turns(20); await W.settle(); W.close(); return out;
  };
  const bo = await both('head'), boX = await both('cut', red('src/server/conversation-deliver.js', '          if (isEnded(e)) for (const s of lateOf(cid))', '          if (isEnded(e) && !(live && live.withdrawn)) for (const s of lateOf(cid))', 'the start in the line alone takes it'));
  ok(bo === 'beta,beta' && boX === 'nobody,beta', 'whichever of the two reaches xray hands beta\'s words over — RED CONTROL (the one in the line alone is told): the other holds the claim, turns it away, and hands nothing over', { bo, boX });
  const t = await scene('head'), tx = await scene('cut', red('src/server/conversation-deliver.js', "        if (r && r.code === 'taken-back') {", '        if (false) {', 'the answer is the last word'));
  ok(t.r === 'xray:taken-back' && t.calls.join() === 'alpha,beta' && tx.calls.join() === 'alpha', 'a wake that comes while the start of a message taken back still runs takes that start over, and is asked for again under its own name — RED CONTROL (the answer the last word): beta\'s wake ends with alpha\'s', { t, tx });
});

console.log('⑥ what hangs on it');
await leg('⑥ an awaited reply, a question', async () => {
  const W = world('await');
  const gid = await W.pair(); await W.turnOf(X);
  const q = (await W.post(gid, X, 'which port?', { awaitReply: true })).message;
  const aw = () => { const e = W.eng.get(gid).awaits[q.vendorId]; return { answered: Number.isFinite(e.answeredAt), woke: Number.isFinite(e.wokeAt), state: G.awaitState(q, e, W.c.now).state }; };
  W.refuse.add(X);   // the ceiling refuses the reply's wake: the reply waits for a turn, unread
  const a1 = (await W.post(gid, A, 'port one')).message, held = aw();
  W.refuse.delete(X);
  const r = await W.eng.takeBack({ by: A, to: gid, ids: [a1.vendorId] }), open = aw(), posts = W.posts.length;
  const a2 = (await W.post(gid, A, 'port two')).message;
  ok(held.answered && !held.woke && statesOf(r) === 'xray:taken-back' && open.state === 'awaiting' && !open.answered && W.posts.length === posts + 1 && W.posts[posts].text.includes('port two') && !W.posts[posts].text.includes('port one') && W.state(gid, a2) === 'handed', 'a reply taken back answers nothing: the question is open again and the next reply wakes its asker, with that reply alone', { held, open, r: statesOf(r) });
  const q2 = (await W.post(gid, A, 'and which host?', { awaitReply: true })).message;
  await W.eng.takeBack({ by: A, to: gid, ids: [q2.vendorId] });
  const p2 = W.posts.length; await W.post(gid, X, 'an unasked word');
  ok(G.awaitState(q2, W.eng.get(gid).awaits[q2.vendorId], W.c.now).state === 'expired' && W.posts.length === p2, 'a question taken back from everyone awaits nobody: a later word is no reply and wakes nobody');
  W.close();
});
await leg('⑥ a dispatched brief', async () => {
  const WD = require(path.join(REPO, 'src/server/worker-dispatch.js'));
  const scene = async (tag, { ge = null, during = false } = {}) => {
    const W = world('brief-' + tag, ge ? { GE: ge } : {});
    const gid = await W.pair(); await W.turnOf(X);
    W.sessions.get('w-xray').pty = { write: () => { } };   // a live chat, as a dispatch asks
    const d = WD.create({ activeSessions: W.sessions, getGroups: () => W.eng, authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' }, hold: 'h' }), noteSpend: () => { }, releaseSpend: () => { }, log: () => { }, now: () => W.c.now });
    const go = async () => { W.c.now += 1000; return d.dispatch({ from: A, target: { cid: X, name: 'xray' }, text: 'the brief', compactFirst: false, ...(during ? {} : { mayWake: () => ({ reason: 'held by the scene' }) }) }); };   // without `during` nobody is woken: the brief waits for xray's next turn

    const briefs = () => textsSeen(W, gid, A).filter((t) => t.includes('the brief')).length;
    let r = null; const take = async () => { r = statesOf(await W.eng.takeBack({ by: A, to: gid })); };
    // `during`: xray is idle, so the brief's own wake goes out at once — its post is refused by the socket, and the take-back comes before the dispatch answers
    if (during) W.answers.push(async () => ({ ok: false, phase: 'connect', reason: 'nobody listens' }));
    if (during) W.deliver.onRetry(() => { });
    const wake0 = W.eng.sendToAgent; if (during) W.eng.sendToAgent = async (o) => { const p = await wake0(o); await take(); return p; };
    const first = await go(); W.eng.sendToAgent = wake0;
    const one = briefs(), again = await go(), two = briefs();
    if (!during) await take();
    const resent = await go();
    const out = { first: first.ok, one, again: again.ok, two, r, resent: resent.ok, three: briefs() };
    W.close(); return out;
  };
  const r = await scene('head'), race = await scene('race', { during: true });
  ok(r.first === true && r.one === 1 && r.two === 1 && r.r === 'xray:taken-back' && r.resent === true && r.three === 2, 'the same brief sent twice is «already delivered»; taken back, it was not delivered: sent again it goes', r);
  ok(race.first === true && race.r === 'xray:taken-back' && race.one === 1 && race.two === 2, '…also when it was taken back before its own dispatch had answered', race);
  const x = await scene('cut', { ge: red('src/server/groups-engine.js', 'try { dispatchLedger.takenBack([...marks.values()].flat().map((r) => r.id)); }', 'try { }', 'the ledger keeps the brief') });
  ok(x.r === 'xray:taken-back' && x.three === 1, 'RED CONTROL (the ledger not told): the brief sent again answers «already delivered» and never goes', x);
});
await leg('⑥ a brief in the worker\'s queue', async () => {
  const WD = require(path.join(REPO, 'src/server/worker-dispatch.js'));
  const scene = async (tag, ge = null) => {
    const W = world('brief-frame-' + tag, { be: 'antigravity', ...(ge ? { GE: ge } : {}) }), gid = await W.pair(); await W.turnOf(X);
    const d = WD.create({ activeSessions: W.sessions, getGroups: () => W.eng, authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' }, hold: 'h' }), noteSpend: () => { }, releaseSpend: () => { }, log: () => { }, now: () => W.c.now });
    const go = async () => { W.c.now += 1000; await d.dispatch({ from: A, target: { cid: X, name: 'xray' }, text: 'the brief', compactFirst: false }); return W.frames.length; };
    const one = await go(); W.left.push('b1'); W.list(); W.deliver.settleRpcDelivery(X, { ok: true, mode: 'queued' }); await turns(); const two = await go();
    W.onRemove = (id) => setImmediate(() => W.giveBack(id, W.frames[0].text));
    const r = statesOf(await W.eng.takeBack({ by: A, to: gid })), three = await go(); d.close(); W.close(); return { frames: [one, two, three].join(), r, asked: W.removes.length };
  };
  const h = await scene('head'), x = await scene('cut', red('src/server/groups-engine.js', '    try { dispatchLedger.takenBack(t.recs.map((r) => r.id)); } catch { }\n', '', 'the ledger keeps a brief whose frame came out'));
  ok(h.frames === '1,1,2' && h.r === 'xray:taken-back' && h.asked === 1, 'a brief that waits in the worker\'s queue is «already delivered» when it is sent again; its frame taken out, it was not, and the same brief goes', h);
  ok(x.frames === '1,1,1' && x.r === 'xray:taken-back', 'RED CONTROL (the ledger not told by the frame\'s own mark): the brief sent again answers «already delivered» and never goes', x);
});
await leg('⑥ a brief whose compaction is owed', async () => {
  const WD = require(path.join(REPO, 'src/server/worker-dispatch.js')), SG = require(path.join(REPO, 'src/server/spend-guard.js')), HELD = require(path.join(REPO, 'src/spend-authorizer.js')).HELD_WHYS[0];
  const scene = async (tag, wd = WD) => {
    const W = world('compact-' + tag), gid = await W.pair(); await W.turnOf(X); Object.assign(W.sessions.get('w-xray'), { _turnState: 'idle', pty: { write: () => { } } });
    let refuse = HELD; const typed = [], said = [];
    const d = wd.create({ activeSessions: W.sessions, getGroups: () => W.eng, getSendUserInput: () => (wid, text) => { typed.push(text); return { ok: true }; }, authorizeSpend: () => (refuse ? { ok: false, why: refuse, detail: refuse } : { ok: true, identity: { key: 'slot-1' }, hold: 'h' }), noteSpend: () => { }, releaseSpend: () => { }, log: (...a) => said.push(a.join(' ')), now: () => W.c.now, waitMs: 1, awaitEnd: async () => ({ ended: true, ms: 1 }) });
    W.c.now += 1000; await d.dispatch({ from: A, target: { cid: X, name: 'xray' }, text: 'the brief', compactFirst: true });
    const owed = d._owedCompactions.size, r = statesOf(await W.eng.takeBack({ by: A, to: gid })), posts = W.posts.length;
    refuse = null; SG.noteGateFree([HELD]); await until(() => said.some((l) => /the owed compaction ends/.test(l)), 'the owed compaction is asked at the lift');
    const out = { owed, r, typed: typed.join(), woken: W.posts.length - posts, why: said.some((l) => /taken back by its sender/.test(l)) }; d.close(); W.close(); return out;
  };
  const h = await scene('head'), x = await scene('cut', red('src/server/worker-dispatch.js', "    if (o.rec && takenBackFrom(pair, o.to, o.rec)) return end('its brief was taken back by its sender');", '', 'a compaction is made for a brief taken back'));
  ok(h.owed === 1 && h.r === 'xray:taken-back' && h.typed === '' && h.woken === 0 && h.why, 'the ceiling could not be asked, so the compaction before the brief was owed to the lift of that hold; the brief is taken back meanwhile: at the lift nothing is compacted, nobody woken', h);
  ok(x.owed === 1 && x.typed === '/compact', 'RED CONTROL (that question cut): xray\'s conversation is compacted, a model call billed, for a brief it will never be shown', x);
});
await leg('⑥ a reply taken back while its askers are being woken', async () => {
  // two askers wait for it: the first one's wake is on the wire when alpha takes the reply back from the second
  const second = async (tag, ge = null) => {
    const W = world('asker-' + tag, ge ? { GE: ge } : {}), gid = await W.group('trio', A, [B, X]); await W.turnOf(X); await W.turnOf(B);
    // a question answers the question before it; xray takes its own back from beta alone (alpha has read it), and beta's is open again beside it
    const ask = async (who, text) => (await W.post(gid, who, text, { awaitReply: true })).message; await ask(B, 'which port?'); W.refuse.add(B); const q = await ask(X, 'which host?'); W.refuse.delete(B); await W.turnOf(A);
    const both = statesOf(await W.eng.takeBack({ by: X, to: gid, ids: [q.vendorId] })); if (both !== 'alpha:too-late/read,beta:taken-back') throw new Error('NOT FORMED: two open questions: ' + both);
    let open = null, wire = false; const gate = new Promise((r) => { open = r; }); W.answers.push(async () => { wire = true; await gate; return { ok: true, phase: 'written' }; });
    const p = W.post(gid, A, 'one word for both', { mayWake: (m) => (m === X ? { rule: 'the scene\'s pace', reason: 'the scene\'s pace', retryInMs: 30e3 } : true) }); await until(() => wire, 'beta\'s wake is on the wire');
    const rec = W.eng.read({ by: A, group: gid }).records.slice(-1)[0], r = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [rec.vendorId] })); open(); await p; await turns();
    const out = { r, owed: W.owed(X).length, state: G.awaitState(q, W.eng.get(gid).awaits[q.vendorId], W.c.now).state }; W.close(); return out;
  };
  const h = await second('head'), hx = await second('cut', red('src/server/groups-engine.js', '      if (G.takenBackFrom(getGroup(gid), asker, rec)) continue;   // B-0ec4', '      // B-0ec4', 'the second asker is woken for it'));
  ok(h.r === 'beta:too-late/on-its-way,xray:taken-back' && h.owed === 0 && h.state === 'awaiting', 'the second asker is passed over: no wake is made or parked for it, and its question stays open', h);
  ok(hx.r === h.r && hx.owed === 1, 'RED CONTROL (that question cut): a wake is parked for xray, for a reply it will never be shown', hx);
  // one asker: its wake failed, and alpha takes the reply back before the await's row is written
  const between = async (tag, ge = null) => {
    const W = world('answered-' + tag, ge ? { GE: ge } : {}), gid = await W.pair(); await W.turnOf(X); const q = (await W.post(gid, X, 'which port?', { awaitReply: true })).message;
    let failed = false, r = null; const up = W.store.groups.update;
    W.answers.push(async () => { failed = true; return { ok: false, phase: 'connect', reason: 'nobody listens' }; });
    W.store.groups.update = async (fn) => {   // the first write after that wake ended waits for alpha's take-back
      if (failed) { failed = false; const rec = W.eng.read({ by: A, group: gid }).records.slice(-1)[0], x = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [rec.vendorId] })); if (x === 'xray:taken-back') r = x; else failed = true; }
      return up(fn);
    };
    await W.post(gid, A, 'port one'); W.store.groups.update = up; if (!r) throw new Error('NOT FORMED: taken back between the wake and the row');
    const state = G.awaitState(q, W.eng.get(gid).awaits[q.vendorId], W.c.now).state, posts = W.posts.length; await W.post(gid, A, 'port two'); const out = { r, state, woken: W.posts.length - posts }; W.close(); return out;
  };
  const b = await between('head'), bx = await between('cut', red('src/server/groups-engine.js', 'g.awaits[vid] && !G.takenBackFrom(g, asker, rec)) g.awaits[vid] = ', 'g.awaits[vid]) g.awaits[vid] = ', 'a reply taken back answers it'));
  ok(b.state === 'awaiting' && b.woken === 1, 'taken back between its failed wake and the row that says «answered»: the question is open, and the next reply wakes its asker', b);
  ok(bx.state !== 'awaiting' && bx.woken === 0, 'RED CONTROL (the row written all the same): the question reads answered by a reply nobody was shown, and the next one wakes nobody', bx);
});
await leg('⑥ a hand-over that did not go', async () => {
  const SH = require(path.join(REPO, 'src/server/stash-handover.js')), AR = require(path.join(REPO, 'src/agent-routes.js')), JM = require(path.join(REPO, 'src/job-model.js'));
  const PRESS = require(path.join(REPO, 'src/write-origin.js')).pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
  const scene = async (tag, answer, mod = SH) => {
    const W = world('press-' + tag); const gid = await W.pair(); await W.turnOf(X);
    const s = (await W.post(gid, A, 'for the running turn')).message;
    W.sessions.get('w-xray')._isStreaming = true;
    const view = mod.create({ activeSessions: W.sessions, getDeliver: () => W.deliver, getJobs: () => null, getGroups: () => W.eng, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM.renderNotifStash, debounceMs: 5, log: { log() { }, warn() { } }, now: () => W.c.now, dataDir: W.dataDir, getSendUserInput: () => () => answer, getSpendGuard: () => ({ authorize: () => ({ ok: true, identity: { key: 'k', name: 'k' } }), note() { } }), groupHandedWaitMs: 1, schedule: (fn, ms) => setTimeout(fn, ms) });
    const h = await view.handOverGroups('w-xray', { pressed: PRESS });
    const r = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [s.vendorId] }));
    W.close(); return { code: h.code, r };
  };
  const refused = await scene('refused', { ok: false, code: 'not_mid_turn', error: 'no turn runs' }), sent = await scene('sent', { ok: true, msgId: 'm' });
  ok(refused.code === 'not_mid_turn' && refused.r === 'xray:taken-back' && sent.code === 'unconfirmed' && sent.r === 'xray:too-late/on-its-way', 'a person\'s press the agent\'s door refused gives the messages back to their senders; one whose frame went keeps them on their way', { refused, sent });
  const cut = await scene('cut', { ok: false, code: 'not_mid_turn', error: 'no turn runs' }, red('src/server/stash-handover.js', 'if (notSent && notSent.length) {', 'if (false) {', 'a refused hand-over keeps them'));
  ok(cut.r === 'xray:too-late/on-its-way', 'RED CONTROL (a refused hand-over says nothing): «on its way» for a frame that was never written', cut);
});

console.log('⑦ what is kept, written and sent of it');
await leg('⑦ a clear reaches everybody who rides a wake', async () => {
  const scene = async (tag, dm = null) => {
    const W = world('clear-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}) }), xray = W.sessions.get('w-xray'); W.sessions.delete('w-xray'); let start = null;
    // a clear HANDS the park's file to the store writer, and its own answer waits for that landing (record-clear whenStored): read once it has landed, in the red too
    const file = async () => { if (!(await W.deliver.whenRetryOnDisk())) throw new Error('NOT FORMED: the park is on disk'); return fs.readFileSync(path.join(W.dataDir, 'msg-retry.json'), 'utf8'); };
    W.deliver.registerEndedWake((cid, e) => new Promise((end) => { start = { e, end }; }));
    W.c.now += 1000; const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'alpha\'s own secret', wake: true }); dueNow(W); await until(() => start, 'its start runs');
    W.sessions.set('w-xray', xray); W.c.now += 1000;   // …it brought xray up: whoever writes now rides it
    const b = await W.eng.sendToAgent({ from: B, to: X, text: 'beta\'s own secret', wake: false }); W.deliver.parkEndedWake(X, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'beta', cardText: 'beta\'s own secret', sender: B, meta: { gid: b.group.id, at: b.message.at } });
    W.deliver.parkEndedWake(X, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · build-7', cardText: null, meta: { jobId: 'jb-1', jobName: 'build-7' } });
    const before = await file(), held = ['alpha\'s own', 'beta\'s own', 'build-7'].map((w) => before.includes(w)).join();
    await W.eng.clearMessages({ group: b.group.id, ids: [b.message.vendorId] }); const after = await file(), one = after.includes('beta\'s own'), other = after.includes('alpha\'s own');
    W.deliver.redactStash((e) => (e.fromName === 'Background Work · build-7' ? { text: 'cleared', fromName: 'Background Work · cleared' } : null), { jobIds: ['jb-1'] }); const job = (await file()).includes('build-7');   // the jobs' own clear asks in this form (src/jobs.js)
    await W.eng.clearMessages({ group: s.group.id, ids: [s.message.vendorId] }); const own = (await file()).includes('alpha\'s own');
    await W.eng.takeBack({ by: A, to: X, ids: [s.message.vendorId] });   // beta and the job stand: the start is theirs, its card the newest message still standing — beta's, as the clear left it
    const card = start.e.cardText; start.end({ ok: false, outcome: 'failed', code: 'start_bound', why: 'past the line\'s bound' }); await until(() => !W.deliver.endedEntries(X).length, 'the start is late');
    // …and the card of a start that is late, which no file holds
    start.e.cardText = 'gamma\'s own secret'; W.deliver.redactStash((e) => (e.cardText === 'gamma\'s own secret' ? { cardText: null } : null)); const late = start.e.cardText; W.close();
    return { held, one, other, job, own, card, late };
  };
  const h = await scene('head');
  ok(h.held === 'true,true,true' && h.one === false && h.other === true && h.job === false && h.own === false && h.card === "[cleared at the user's request]" && h.late === null, 'a message or a job cleared while a wake is owed: no word, no name of it stays on disk — not with the wake, not with who rides it, not with a start past the line\'s bound; the others\' stand', h);
  const x = await scene('cut', red('src/server/conversation-deliver.js', '        const more = clearRiders(e);\n', '        const more = false;\n', 'the clear reaches the wake alone'));
  ok(x.held === 'true,true,true' && x.one === true && x.job === true, 'RED CONTROL (the riders not asked): beta\'s cleared words and the job\'s name stay in the file, and the next take-over draws them', x);
});
await leg('⑦ a clear reaches a job\'s own words, and a wake two of them asked for', async () => {
  const DEL = 'src/server/conversation-deliver.js', SECRET = 'the spare plan is under the mat', JOB = { jobId: 'jb-1', jobName: 'build-7' }, FROM = 'Background Work · build-7';
  const jobClear = (W) => W.deliver.redactStash((e) => (e.fromName === FROM ? { text: 'cleared', fromName: 'Background Work · cleared' } : null), { jobIds: ['jb-1'] });   // the jobs' own clear asks in this form (src/jobs.js)
  const onFile = async (W, words) => { await W.deliver.whenRetryOnDisk(); return fs.readFileSync(path.join(W.dataDir, 'msg-retry.json'), 'utf8').includes(words); };
  // a notice that missed: parked with its text, and beside it what the job said — the next prompt is handed the second one (agent-routes)
  const notice = async (tag, dm = null) => {
    const W = world('parked-' + tag, dm ? { DELIVER: dm } : {}); W.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 });
    await W.deliver.deliverToConversation(X, 'build-7: ' + SECRET, { kind: 'notification', spendReason: 'job-notification', fromName: FROM, retry: { producer: 'jobs', meta: { ...JOB, ev: { what: SECRET, at: T0 } } } });
    if (W.deliver.retryPeek(X).length !== 1) throw new Error('NOT FORMED: the notice is not parked');
    const held = await onFile(W, SECRET); jobClear(W); const m = W.deliver.retryPeek(X)[0].meta, out = { held, kept: await onFile(W, SECRET), handed: m.ev.what, name: m.jobName }; W.close(); return out;
  };
  const n = await notice('head'), nx = await notice('cut', red(DEL, 'if (m.ev && m.ev.what && m.ev.what !== CLEARED_TEXT) { m.ev.what = CLEARED_TEXT; any = true; }', '', 'what the job said stays'));
  ok(n.held && !n.kept && n.handed === "[cleared at the user's request]" && n.name === n.handed, 'a job cleared while its notice waits: what it said is gone from the file and from what the next prompt is handed', n);
  ok(nx.held && nx.kept && nx.handed === SECRET, 'RED CONTROL (its facts not asked): the next prompt is handed the cleared words', nx);
  // a job's wake is owed first, then a message rides it: the job cleared, then the message — the card the message left on it goes too
  const both = async (tag, dm = null) => {
    const W = world('both-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}) }); W.sessions.delete('w-xray');
    W.deliver.parkEndedWake(X, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: FROM, reason: SECRET, meta: { ...JOB } });
    const held = await onFile(W, SECRET); jobClear(W); const why = await onFile(W, SECRET);
    W.c.now += 1000; const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'alpha\'s own secret', wake: true }), rides = await onFile(W, 'alpha\'s own');
    await W.eng.clearMessages({ group: s.group.id, ids: [s.message.vendorId] }); const out = { held, why, rides, kept: await onFile(W, 'alpha\'s own'), owed: W.deliver.endedEntries(X).length }; W.close(); return out;
  };
  const b = await both('head'), bx = await both('cut', red(DEL, "if (typeof r.text === 'string') { if (typeof e.text === 'string') e.text = e.kind === 'notification' ? vibespaceNoticeText(r.text) : r.text; e.cardText = null; }   // B-0ec4", "if (typeof r.text === 'string') { e.text = e.kind === 'notification' ? vibespaceNoticeText(r.text) : r.text; e.cardText = null; }   // B-0ec4", 'a wake with no text is given one'));
  ok(b.held && !b.why && b.rides && !b.kept && b.owed === 1, 'one wake for a job and a message, each cleared in its turn: neither why the job asked nor the message\'s card stays, and the wake is still owed', b);
  ok(bx.rides && bx.kept, 'RED CONTROL (the first clear leaves its sentence as the wake\'s text): the second clear takes the wake for a report and passes over its card', bx);
  // a card of several messages: a word or two is found as a word of its own, and nothing that only holds its letters
  const card = async (tag, words, ge = null) => {
    const W = world('card-' + tag, { ...STOPPED, ...(ge ? { GE: ge } : {}) }); W.sessions.delete('w-xray'); W.c.now += 1000;
    const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'ok', wake: false }); W.c.now += 1000; const later = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'the later one', wake: false });
    W.deliver.parkEndedWake(X, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'alpha', cardText: words + '\n\nthe later one', sender: A, meta: { gid: s.group.id, at: later.message.at } });
    await W.eng.clearMessages({ group: s.group.id, ids: [s.message.vendorId] }); const left = W.deliver.endedEntries(X)[0].cardText; W.close(); return left;
  };
  const c = [await card('its-own', 'ok'), await card('letters', 'the token stands')], cx = await card('cut', 'ok', red('src/server/groups-engine.js', 'card.includes(w.length >= 4 ? w : ` ${w} `)', 'w.length >= 4 && card.includes(w)', 'short words are passed over'));
  ok(c[0] === null && /token/.test(c[1] || ''), 'a cleared message of two letters leaves the card of the report that held it; a card that only has its letters inside a word stays', c);
  ok(/^ok/.test(cx || ''), 'RED CONTROL (short words not looked for): the cleared message stays on the card', cx);
  // the card of a hand-over that is being posted is drawn at its end: said, for nothing can call it back
  const posting = async (tag, dm = null) => {
    const W = world('posting-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}) }); W.sessions.delete('w-xray'); let start = null;
    W.deliver.registerEndedWake((cid, e) => new Promise((end) => { start = { e, end }; })); W.c.now += 1000; const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'alpha\'s own secret', wake: true }); dueNow(W); await until(() => start, 'its start runs');
    if (W.deliver.markEndedPosting(X) !== true) throw new Error('NOT FORMED: the hand-over is not being posted');
    await W.eng.clearMessages({ group: s.group.id, ids: [s.message.vendorId] }); const said = W.logs.some((l) => l.includes('was cleared while its hand-over was being posted')), out = { card: start.e.cardText, said }; start.end({ ok: true, outcome: 'delivered' }); await turns(); W.close(); return out;
  };
  const p = await posting('head'), px = await posting('cut', red(DEL, '          if (e.posting) log(', '          if (false) log(', 'a clear in the middle of a post says nothing'));
  ok(p.card === null && p.said === true && px.said === false, 'a message cleared while its hand-over is being posted: the wake lets the words go, and the log says that the card of that turn may still show them; RED CONTROL (nothing said): the clear is counted as whole', { p, px });
});
/** the REAL jobs engine over one hub's park: three jobs of one conversation, two of them of ONE name, the third renamed since its result was owed */
const jobsOf = (W, jobs) => {
  const dir = path.join(W.dataDir, 'jobs-engine'); fs.mkdirSync(dir, { recursive: true });
  const jm = new (jobs || require(path.join(REPO, 'src/jobs.js'))).JobManager({ dataDir: dir, broadcast() { }, log() { }, redactStash: (m, s) => W.deliver.redactStash(m, s) });
  Object.assign(jm, { readOnly: false, jobs: new Map(), events: [], pendingNotifs: new Map(), _loadArchive: () => [], _writeArchive: () => ({ ok: true }), _save: () => { }, _rewriteSpills: () => { } });
  for (const [id, name] of [['jb-0000aa01', 'nightly'], ['jb-0000aa02', 'nightly'], ['jb-0000aa03', 'renamed since']]) jm.jobs.set(id, { id, kind: 'task', name, note: '', cmd: { argv: ['true'], cwd: dir }, envFrom: [], ports: [], schedule: null, action: null, context: null, interaction: { pending: null, answers: [] }, owner: {}, access: {}, runs: [], notifyLog: [], state: 'done' });
  return jm;
};
await leg('⑦ a clear asks a job by its id, and leaves the word that it was one', async () => {
  const JOBS = 'src/jobs.js', DEL = 'src/server/conversation-deliver.js', { resumedLine } = require(path.join(REPO, 'src/delivery-wake.js')), WORD = "[cleared at the user's request]";
  // the REAL engine clears the three one by one
  const owe = (W, jobId, jobName) => W.deliver.parkEndedWake(X, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · ' + jobName, meta: { jobId, jobName } });
  const scene = async (tag, { jobs = null, dm = null } = {}) => {
    const W = world('by-id-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}) }), xray = W.sessions.get('w-xray'); W.sessions.delete('w-xray'); let start = null;
    const jm = jobsOf(W, jobs);
    W.deliver.registerEndedWake((cid, e) => new Promise((end) => { start = { e, end }; }));
    owe(W, 'jb-0000aa01', 'nightly'); dueNow(W); await until(() => start, 'its start runs');
    W.sessions.set('w-xray', xray); owe(W, 'jb-0000aa02', 'nightly'); owe(W, 'jb-0000aa03', 'the name before');   // …it brought xray up: the two others ride it
    const e = start.e, short = (d) => [d.fromName.replace('Background Work · ', ''), d.meta.jobName].map((x) => (x === WORD ? '-' : String(x))).join('/'), all = () => [e, ...(e.riders || [])].map(short).join();
    const seen = [all()]; for (const id of ['jb-0000aa02', 'jb-0000aa03', 'jb-0000aa01']) { const r = jm.clearJobs([id], { by: 'owner', at: T0 }); if (r.cleared.join() !== id) throw new Error('NOT FORMED: ' + JSON.stringify(r)); seen.push(all()); }
    const line = resumedLine(e.metas.map((m) => m.jobName), T0); await W.deliver.whenRetryOnDisk(); const kept = /nightly|the name before/.test(fs.readFileSync(path.join(W.dataDir, 'msg-retry.json'), 'utf8'));   // what the start reads its line's names from
    start.end({ ok: false, outcome: 'failed', why: 'the scene ends' }); await turns(); W.close(); return { seen: seen.join(' | '), kept, says: line && line.params.what };
  };
  const h = await scene('head'), WHOLE = 'nightly/nightly,nightly/nightly,the name before/the name before';
  ok(h.seen === [WHOLE, 'nightly/nightly,-/-,the name before/the name before', 'nightly/nightly,-/-,-/-', '-/-,-/-,-/-'].join(' | ') && !h.kept, 'a job is found by its id where the wake or its rider has one: another job of the same name keeps its own, and one owed under the name it had before is found', h);
  ok(h.says === WORD, 'and the conversation resumed for a job cleared since still says that something woke it: the cleared word, no name', h.says);
  const nameAlone = red(JOBS, 'return of.length ? e.fromName.startsWith(LABEL)', 'return false ? e.fromName.startsWith(LABEL)', 'the name alone'), x = await scene('cut', { jobs: nameAlone });
  ok(x.seen.startsWith(WHOLE + ' | -/nightly,-/-,') && x.kept, 'RED CONTROL (asked by the name alone): the clear of one takes the other\'s label, and the name a job had before stays on disk', x);
  // one wake that TWO jobs of one name asked for: its label is the name of the one that stands, and goes with the last
  const pair = async (tag, jobs = null) => {
    const W = world('pair-' + tag, STOPPED); W.sessions.delete('w-xray'); const jm = jobsOf(W, jobs), at = () => { const e = W.deliver.endedEntries(X)[0]; return [e.fromName.replace('Background Work · ', ''), ...e.metas.map((m) => m.jobName)].map((x) => (x === WORD ? '-' : x)).join('/'); };
    owe(W, 'jb-0000aa01', 'nightly'); owe(W, 'jb-0000aa02', 'nightly'); const seen = [at()]; for (const id of ['jb-0000aa01', 'jb-0000aa02']) { jm.clearJobs([id], { by: 'owner', at: T0 }); seen.push(at()); } W.close(); return seen.join(' | ');
  };
  const two = await pair('head'), twoX = await pair('cut', nameAlone);
  ok(two === 'nightly/nightly/nightly | nightly/-/nightly | -/-/-' && twoX === 'nightly/nightly/nightly | -/-/nightly | -/-/-', 'one wake for two jobs of one name keeps its label while one of them stands, and loses it with the last; RED CONTROL (asked by the name alone): the first clear takes it from both', { two, twoX });
  const nx = await scene('no-word', { dm: red(DEL, 'if (m.jobName && m.jobName !== CLEARED_TEXT) { m.jobName = CLEARED_TEXT; any = true; }', 'if (m.jobName) { m.jobName = null; any = true; }', 'the name goes, no word stays') });
  ok(nx.says === null, 'RED CONTROL (nothing left in the name\'s place): the resumed conversation says nothing of why it runs', nx);
});
await leg('⑦ a clear that could not reach a parked delivery is told to it', async () => {
  const JOBS = 'src/jobs.js', DEL = 'src/server/conversation-deliver.js', GRP = 'src/server/groups-engine.js', SECRET = 'the spare plan is under the mat', WORD = "[cleared at the user's request]", LABEL = 'Background Work · ';
  const inFile = async (W) => { await W.deliver.whenRetryOnDisk(); return fs.readFileSync(path.join(W.dataDir, 'msg-retry.json'), 'utf8'); };
  const asks = (W, jobs = null) => { const jm = jobsOf(W, jobs); jm.ready = true; W.deliver.registerStashJudge((e) => jm.judgeHeldEntry(e)); return jm; };   // as src/server/jobs-wiring.js does
  const cardOf = (s, nextAt) => { const meta = { gid: s.group.id, at: s.message.at }; return { id: 'rt-old-1', cid: X, text: null, fromName: 'beta', cardText: 'beta\'s own secret', kind: 'peer', spendReason: 'peer-message', producer: 'groups', producers: ['groups'], key: null, meta, metas: [meta], senders: [B], held: { why: 'ended', reason: '' }, charged: null, firstAt: T0, nextAt, attempts: [], deliveries: 1 }; };
  const noticeOf = (n, jobId, what) => ({ id: 'rt-old-' + n, cid: X, text: `task "nightly" (${jobId}): ${what} — poll ${jobId}`, fromName: LABEL + 'nightly', cardText: null, kind: 'notification', spendReason: 'job-notification', producer: 'jobs', meta: { jobId, jobName: 'nightly', ev: { what, at: T0 } }, charged: null, firstAt: T0, nextAt: T0 + 40 * 60e3, attempts: [{ at: T0, reason: 'timeout', phase: 'connect' }], retries: 0 });
  // (a) the park's file cannot be read when the message and the job are cleared; it reads again later, with every word it had
  const lift = async (tag, { dm = null, ge = null, jobs = null } = {}) => {
    const readNow = fs.readFileSync; fs.readFileSync = function (p, ...a) { if (path.basename(String(p)) === 'msg-retry.json') throw Object.assign(new Error('EIO'), { code: 'EIO' }); return readNow.call(this, p, ...a); };
    let W; try { W = world('told-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}), ...(ge ? { GE: ge } : {}) }); } finally { fs.readFileSync = readNow; }
    W.sessions.delete('w-xray'); const jm = asks(W, jobs); W.c.now += 1000; const s = await W.eng.sendToAgent({ from: B, to: X, text: 'beta\'s own secret', wake: false }); W.c.now += 1000;
    const c = await W.eng.clearMessages({ group: s.group.id, ids: [s.message.vendorId] }), j = jm.clearJobs(['jb-0000aa01'], { by: 'owner', at: W.c.now });
    if (!W.deliver.retryHeldState() || c.cleared.length !== 1 || j.cleared.length !== 1) throw new Error('NOT FORMED: a message and a job cleared while the park\'s file is not read');
    W.c.now += 31e3; fs.writeFileSync(path.join(W.dataDir, 'msg-retry.json'), JSON.stringify({ [X]: [{ ...cardOf(s, T0 + 40 * 60e3), riders: [{ producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'beta', cardText: 'beta\'s own secret', sender: B, meta: { gid: s.group.id, at: s.message.at } }] }, noticeOf(2, 'jb-0000aa01', SECRET), noticeOf(3, 'jb-0000aa02', 'it stands')] }));
    await W.deliver.noteTurnEnd(null); await until(() => !W.deliver.retryHeldState(), 'the park\'s file reads again');
    const file = await inFile(W), of = Object.fromEntries(W.deliver.retryPeek(X).map((e) => [e.id, e])), out = { n: Object.keys(of).length, card: of['rt-old-1'].cardText, rides: (of['rt-old-1'].riders || []).map((d) => d.cardText).join(), name: of['rt-old-2'].fromName, handed: of['rt-old-2'].meta.ev.what, other: of['rt-old-3'].fromName, kept: ['beta\'s own', SECRET].filter((w) => file.includes(w)).join(), stands: file.includes('it stands') };
    W.close(); return out;
  };
  const l = await lift('head');
  ok(l.n === 3 && l.card === null && l.rides === '' && l.name === LABEL + WORD && l.handed === WORD && l.kept === '' && l.other === LABEL + 'nightly' && l.stands, 'a message and a job cleared while the park\'s file cannot be read: when it reads again their words leave it at once — the card, the card of a delivery that rides the wake, the notice, what the next prompt is handed — and another job of the same name keeps its own', l);
  const lx = await lift('cut', { dm: red(DEL, "for (const e of q) if (e && typeof e === 'object') askFiled(e);", '', 'the file that reads again is asked nothing') });
  ok(lx.n === 3 && lx.card === 'beta\'s own secret' && lx.name === LABEL + 'nightly' && lx.kept === 'beta\'s own,' + SECRET, 'RED CONTROL (the lift asks nobody): every cleared word is back, to be handed on', lx);
  const lg = await lift('cut-card', { ge: red(GRP, "    if (e && typeof e.text !== 'string' && typeof e.cardText === 'string') return judgeHeldCard(e);   // B-0ec4 unit 2\n", '', 'a card alone is not judged') }), ByText = red(JOBS, 'const facts = this._judgeFacts(e);', 'const facts = undefined;', 'the text alone is judged'), lj = await lift('cut-facts', { jobs: ByText });
  ok(lg.kept === 'beta\'s own' && lg.name === LABEL + WORD && lj.kept === SECRET && lj.handed === SECRET && lj.card === null, 'RED CONTROLS (a card alone passed over; a notice\'s facts passed over): the message\'s words stay on the wake, what the job said is handed to the next prompt', { lg, lj });
  const lr = await lift('cut-rider', { dm: red(DEL, "if (r && typeof r === 'object') { d.cardText = null; if (typeof r.fromName === 'string') d.fromName = r.fromName; any = true; }", '', 'a delivery that rides is not asked') });
  ok(lr.card === null && lr.rides === 'beta\'s own secret' && lr.kept === 'beta\'s own', 'RED CONTROL (a delivery that rides the wake passed over): it may take the wake over, and the cleared words with it', lr);
  // (b) an earlier process stopped while it could not read the file: this start reads it, and its stores are read a little later than it
  const start = async (tag, first, { dm = null, jobs = null } = {}) => {
    const W0 = world('left-' + tag, STOPPED); W0.sessions.delete('w-xray'); W0.c.now += 1000; const s = await W0.eng.sendToAgent({ from: B, to: X, text: 'beta\'s own secret', wake: false }); W0.c.now += 1000; await W0.eng.clearMessages({ group: s.group.id, ids: [s.message.vendorId] }); W0.close();
    const e0 = cardOf(s, T0), job = { jobId: 'jb-0000aa01', jobName: 'nightly' };
    fs.writeFileSync(path.join(W0.dataDir, 'msg-retry.json'), JSON.stringify({ [X]: [first === 'card' ? e0 : { ...e0, kind: 'notification', spendReason: 'job-notification', producer: 'jobs', producers: ['jobs'], fromName: LABEL + 'nightly', cardText: null, meta: job, metas: [job], senders: [] }] }));
    const W = world('left-' + tag, { ...STOPPED, dir: W0.dataDir, shared: W0.c, ...(dm ? { DELIVER: dm } : {}) }); W.sessions.delete('w-xray');
    const jm = asks(W, jobs), registry = jm.jobs; Object.assign(registry.get('jb-0000aa01'), { name: WORD, clearedAt: T0 + 1 }); Object.assign(jm, { ready: false, jobs: new Map() });
    const seen = []; W.deliver.registerEndedWake(async (cid, e) => { seen.push(first === 'card' ? String(e.cardText) : `${e.fromName}/${e.metas.map((m) => m.jobName).join()}`.replaceAll(WORD, '-').replace(LABEL, '')); return seen.length === 1 && first === 'job' ? { ok: false, outcome: 'waits', code: 'readopt-pending', why: 'the start is not settled' } : { ok: true, outcome: 'delivered' }; });
    dueNow(W); await until(() => seen.length === 1, 'the wake goes to the line'); await turns(20);
    if (first === 'job') { Object.assign(jm, { ready: true, jobs: registry }); W.deliver.readoptSettled(); dueNow(W); await until(() => seen.length === 2, 'it goes again when the start has settled'); }
    W.close(); return seen.join(' | ');
  };
  const sc = await start('card', 'card'), scX = await start('card-cut', 'card', { dm: red(DEL, "    askParked(cid);   // B-0ec4 unit 2: the clears a start's own file never heard of\n", '', 'the first attempt asks nothing') });
  ok(sc === 'null' && scX === 'beta\'s own secret', 'a file left by a process that never heard of the clear: the wake goes to the line without the cleared card — RED CONTROL (not asked at the attempt): the card is drawn in the conversation it wakes', { sc, scX });
  const sj = await start('job', 'job'), sjX = await start('job-cut', 'job', { jobs: red(JOBS, '    if (!this.ready) return { keep: true };\n', '', 'a registry not read yet says «not cleared»') });
  ok(sj === 'nightly/nightly | -/-' && sjX === 'nightly/nightly | nightly/nightly', 'a job judged before the registry is read is asked again at the next attempt, and its name goes — RED CONTROL («not read» taken for «not cleared»): the name is kept for good', { sj, sjX });
  // (c) the clear comes while a notice's frame is on the wire: it is parked after it
  const wire = async (tag, dm = null) => {
    const W = world('wire-' + tag, dm ? { DELIVER: dm } : {}), jm = asks(W);
    W.answers.push(async () => { jm.clearJobs(['jb-0000aa01'], { by: 'owner', at: W.c.now }); return { ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 }; });
    const n = noticeOf(0, 'jb-0000aa01', SECRET); await W.deliver.deliverToConversation(X, n.text, { kind: 'notification', spendReason: 'job-notification', fromName: n.fromName, retry: { producer: 'jobs', meta: n.meta } });
    const e = W.deliver.retryPeek(X)[0]; if (!e || !jm.jobs.get('jb-0000aa01').clearedAt) throw new Error('NOT FORMED: the notice is parked after the clear');
    const out = { kept: (await inFile(W)).includes(SECRET), handed: e.meta.ev.what, name: e.fromName }; W.close(); return out;
  };
  const w = await wire('head'), wx = await wire('cut', red(DEL, '    if (judgeParked(e).keep) askLater(e);   // B-0ec4 unit 2: a clear made while its frame was on the wire found it nowhere\n', '', 'it is parked as it was sent'));
  ok(!w.kept && w.handed === WORD && w.name === LABEL + WORD && wx.kept && wx.handed === SECRET, 'a job cleared while its notice is being posted: the post fails, and what is parked for the next try holds none of its words — RED CONTROL (parked as it was sent): the retry posts them', { w, wx });
  // (d) a wake for a message cleared on its way to the park, and one for a message written after that clear
  const late = async (tag, { dm = null, ge = null, broken = false } = {}) => {
    const W = world('parked-late-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}), ...(ge ? { GE: ge } : {}) }); W.sessions.delete('w-xray'); W.c.now += 1000;
    const s1 = await W.eng.sendToAgent({ from: B, to: X, text: 'ok', wake: false }); W.c.now += 1000; await W.eng.clearMessages({ group: s1.group.id, ids: [s1.message.vendorId] }); W.c.now += 1000; const s2 = await W.eng.sendToAgent({ from: B, to: X, text: 'ok go on', wake: false });
    if (broken) W.deliver.registerStashJudge(() => { throw new Error('the store broke'); });
    const park = (s, cardText) => { W.deliver.parkEndedWake(X, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'beta', cardText, sender: B, meta: { gid: s.group.id, at: s.message.at } }); return String(W.deliver.endedEntries(X)[0].cardText); };
    const out = [park(s1, 'ok'), park(s2, 'ok go on')].join(' | ') + (broken ? ` | ${W.logs.some((l) => l.endsWith('a judge of a parked delivery threw (Error)'))} ${W.logs.some((l) => l.includes('the store broke'))}` : ''); W.close(); return out;
  };
  const d = await late('head'), dx = await late('cut', { dm: red(DEL, 'if (judged.any) {', 'if (false) {', 'parked with the words it came with') }), dg = await late('cut-since', { ge: red(GRP, '      if (!vids.some((v) => !(Number(g.cleared[v] && g.cleared[v].at) < since))) continue;\n', '', 'every clear there ever was is asked') });
  ok(d === 'null | ok go on' && dx === 'ok | ok' && dg === 'null | null', 'a message cleared before its wake is parked leaves no card, and a later message that begins with the same word keeps its own — RED CONTROLS (parked as it came: the cleared word is on the wake; an old clear asked of a new message: its card is lost)', { d, dx, dg });
  const br = await late('broken', { broken: true }), brX = await late('broken-cut', { broken: true, dm: MUT.load(DEL, anchored(anchored(read(DEL), "r = typeof x.text !== 'string' && x.cardText ? { cardText: null } : null;", 'r = null;', 'conversation-deliver: a judge that breaks says nothing'), "a judge of a parked delivery threw (${(e && (e.code || e.name)) || 'an error'})", 'a judge of a parked delivery threw (${e.message})', 'conversation-deliver: …and its message is printed'), 'a judge that breaks') });
  ok(br === 'null | null | true false' && brX === 'null | ok go on | false true', 'a judge that breaks takes the card (the message is in the log), and the journal says the error by its name — RED CONTROL: unknown is taken for «not cleared», and the message, which may quote the words, is printed', { br, brX });
  // (e) why a job asked for its owner's wake: what it said before its clear is not written down
  const why = (jobs) => { const W = world('why-' + (jobs ? 'cut' : 'head')), jm = jobsOf(W, jobs), told = [], job = jm.jobs.get('jb-0000aa01'); jm.d.parkEndedWake = (cid, o) => { told.push(o.reason); return { parked: false }; }; Object.assign(job, { name: WORD, clearedAt: T0 + 5 }); for (const [what, at] of [[SECRET, T0], ['ended well', T0 + 9]]) jm._oweWake(X, job, { what, at, wake: 'result' }); W.close(); return told.join(' | '); };
  const y = why(null), yx = why(red(JOBS, "reason: before ? '' : (ev && ev.what) || job.state,", 'reason: (ev && ev.what) || job.state,', 'the reason as it was said'));
  ok(y === ' | ended well' && yx === SECRET + ' | ended well', 'a wake owed for what a job said before its clear carries no reason; what it said after it does — RED CONTROL: the cleared words are written into the park', { y, yx });
});
await leg('⑦ a delivery parked at a bad moment is asked again, and nobody walks a log for it', async () => {
  const JOBS = 'src/jobs.js', DEL = 'src/server/conversation-deliver.js', GRP = 'src/server/groups-engine.js', SECRET = 'the spare plan is under the mat', WORD = "[cleared at the user's request]", LABEL = 'Background Work · ', JOB = 'jb-0000aa01';
  const meta = (at) => ({ jobId: JOB, jobName: 'nightly', ev: { what: SECRET, at } }), text = `task "nightly" (${JOB}): ${SECRET} — poll ${JOB}`;
  const judgedBy = (W, jobs = null) => { const jm = Object.assign(jobsOf(W, jobs), { ready: true }); W.deliver.registerStashJudge((e) => jm.judgeHeldEntry(e)); return jm; };
  // a job is cleared, its registry cannot be asked yet, and words from before the clear are parked — a notice whose post failed, or a wake owed to a stopped conversation; then the registry is read
  const early = async (tag, { owed = false, ready = false, dm = null } = {}) => {
    const W = world('early-' + tag, { ...(owed ? STOPPED : {}), ...(dm ? { DELIVER: dm } : {}) }), jm = judgedBy(W), registry = jm.jobs; jm.clearJobs([JOB], { by: 'owner', at: T0 + 1 }); if (!ready) Object.assign(jm, { ready: false, jobs: new Map() });
    let got = null;
    if (owed) { W.sessions.delete('w-xray'); W.deliver.parkEndedWake(X, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: LABEL + 'nightly', reason: SECRET, meta: { jobId: JOB, jobName: 'nightly', ev: { at: T0 } } }); }
    else { W.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 }); await W.deliver.deliverToConversation(X, text, { kind: 'notification', spendReason: 'job-notification', fromName: LABEL + 'nightly', retry: { producer: 'jobs', meta: meta(T0) } }); }
    const at = () => { const e = owed ? W.deliver.endedEntries(X)[0] : W.deliver.retryPeek(X)[0]; return `${e.fromName.replace(LABEL, '').replace(WORD, '-')}/${(owed ? e.held.reason : e.meta.ev.what).replace(WORD, '-')}`; }, first = at();
    Object.assign(jm, { ready: true, jobs: registry });
    if (owed && !ready) { W.deliver.registerEndedWake(async () => { got = at(); return { ok: true, outcome: 'delivered' }; }); dueNow(W); await until(() => got, 'the wake goes to the line'); await turns(20); }
    else if (!owed) got = W.deliver.retryEntries(X).map((v) => (v.text.includes(SECRET) ? 'told' : 'clean')).join();   // the prompt that comes first takes it
    W.close(); return `${first}${got === null ? '' : ' > ' + got}`;
  };
  const pn = await early('notice'), pw = await early('wake', { owed: true }), NoAgain = red(DEL, 'const askLater = (e) => { toAsk.set(e, 0); };', 'const askLater = () => { };', 'asked once, at the door alone'), pnX = await early('notice-cut', { dm: NoAgain }), pwX = await early('wake-cut', { owed: true, dm: NoAgain });
  ok(pn === `nightly/${SECRET} > clean` && pw === `nightly/${SECRET} > -/`, 'parked while the job registry is not read: asked again in the same process, by the prompt that takes a notice before its next try, and at the attempt of an owed wake, whose reason goes too', { pn, pw });
  ok(pnX === `nightly/${SECRET} > told` && pwX === `nightly/${SECRET} > nightly/${SECRET}`, 'RED CONTROL (the door\'s «cannot say» forgotten): the cleared words are handed to the prompt and stay on the wake', { pnX, pwX });
  const re = await early('reason', { owed: true, ready: true }), reX = await early('reason-cut', { owed: true, ready: true, dm: red(DEL, " if (meta && meta.jobId) reason = ''; }", ' }', 'why it asked is written as it was said') });
  ok(re === '-/' && reX === `-/${SECRET}`, 'a wake owed after the clear with words from before it: its name and its reason are gone from the first write — RED CONTROL (the reason written as it was said)', { re, reX });
  // a file an earlier process left, and a prompt that comes before the first timed try
  const drain = async (tag, dm = null) => {
    const dir = path.join(ROOT, 'drain-' + tag); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'msg-retry.json'), JSON.stringify({ [X]: [{ id: 'rt-old-8', cid: X, text, fromName: LABEL + 'nightly', cardText: null, kind: 'notification', spendReason: 'job-notification', producer: 'jobs', meta: meta(T0), charged: null, firstAt: T0, nextAt: T0 + 40 * 60e3, attempts: [{ at: T0, reason: 'timeout', phase: 'connect' }], retries: 0 }] }));
    const W = world('drain-' + tag, { dir, ...(dm ? { DELIVER: dm } : {}) }), jm = judgedBy(W); Object.assign(jm.jobs.get(JOB), { name: WORD, clearedAt: T0 + 1 });   // cleared by that process, which could not read the file
    const v = W.deliver.retryEntries(X); W.close(); return `${v.length} ${JSON.stringify(v).includes(SECRET)}`;
  };
  // …a job that spoke again after its clear, under a new name: the wake it is owed says so
  const since = async (tag, jobs = null) => {
    const W = world('since-' + tag, STOPPED); W.sessions.delete('w-xray'); const jm = judgedBy(W, jobs), job = jm.jobs.get(JOB); jm.d.parkEndedWake = (cid, o) => W.deliver.parkEndedWake(cid, o); Object.assign(job, { name: 'weekly', clearedAt: T0 + 5 });
    jm._oweWake(X, job, { what: 'ended well', at: T0 + 9, wake: 'result' }); const e = W.deliver.endedEntries(X)[0]; W.close(); return e ? `${e.fromName.replace(LABEL, '').replace(WORD, '-')}/${e.held.reason}` : 'NOT FORMED';
  };
  const si = await since('head'), siX = await since('no-time', red(JOBS, 'wake: ev.wake, ev: { at: Number(ev.at) || null } } }); }', 'wake: ev.wake } }); }', 'the wake says no time')), siL = await since('label', red(JOBS, 'its.some(before), text =', 'its.some(markOf), text =', 'the label by any clear'));
  ok(si === 'weekly/ended well' && siX === '-/' && siL === '-/', 'what a job said after its clear is owed under its new name and with its reason — RED CONTROLS (no time on the wake; the label by any clear there was): a new result reads as cleared', { si, siX, siL });
  // …and the cleared set of a group is taken as it is at hand: this start has read none, and it is read beside the loop
  const cold = async (tag, ge = null) => {
    const W0 = world('cold-' + tag, STOPPED); W0.sessions.delete('w-xray'); const say = async (t) => { W0.c.now += 1000; return W0.eng.sendToAgent({ from: B, to: X, text: t, wake: false }); }, stands = await say('still true'), goes = await say('beta\'s own secret'); W0.c.now += 1000;
    await W0.eng.clearMessages({ group: goes.group.id, ids: [goes.message.vendorId] }); W0.close();
    const W = world('cold-' + tag, { ...STOPPED, dir: W0.dataDir, shared: W0.c, ...(ge ? { GE: ge } : {}) }); W.sessions.delete('w-xray'); let walks = 0; for (const k of ['findRecordsBounded', 'findRecord']) { const was = W.store[k]; W.store[k] = (...a) => { walks++; return was.apply(W.store, a); }; }
    const park = () => { W.deliver.parkEndedWake(X, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'beta', cardText: 'still true', sender: B, meta: { gid: stands.group.id, at: stands.message.at } }); return String(W.deliver.endedEntries(X)[0].cardText); };
    const first = park(); await until(() => park() === 'still true', 'the cleared set is at hand'); W.close(); return `${first} ${walks}`;
  };
  const co = await cold('head'), coX = await cold('cut', red(GRP, 'const c = needlesAtHand(gid, vids);\n      if (c.partial || cardHolds(', 'const c = clearedNeedles(gid, vids);\n      if (c.partial || cardHolds(', 'the set is read where it is asked'));
  ok(co === 'null 0' && /^still true [1-9]/.test(coX), 'a card asked before this start has the group\'s cleared set: the card goes, the set is read off the loop, and the next card is judged by it — RED CONTROL (read where it is asked): the group\'s log is walked on the loop at the park\'s door', { co, coX });
  // …a TEXT that quotes a cleared line is passed over for ONE ROUND while the set is read, off the loop: what takes it next finds the line. Where nothing is found it goes after that round, as it is
  const quote = async (tag, how, { ge = null, dm = null } = {}) => {
    const W0 = world('quote-' + tag), goes = await W0.eng.sendToAgent({ from: B, to: X, text: 'beta\'s own secret', wake: false }), gid = goes.group.id; W0.c.now += 1000; await W0.eng.clearMessages({ group: gid, ids: [goes.message.vendorId] }); W0.close();
    const W = world('quote-' + tag, { dir: W0.dataDir, shared: W0.c, ...(ge ? { GE: ge } : {}), ...(dm ? { DELIVER: dm } : {}) }); let walks = 0; for (const k of ['findRecordsBounded', 'findRecord']) { const was = W.store[k]; W.store[k] = (...a) => { walks++; return was.apply(W.store, a); }; }
    const far = W.store.findRecordsAsync; let go = null, home = false; const gate = new Promise((r) => { go = r; }); W.store.findRecordsAsync = async (...a) => { await gate; const r = await far.apply(W.store, a); home = true; return r; };   // the read beside the loop comes home when the scene says so
    W.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 }); await W.deliver.deliverToConversation(X, `what the job read in "alpha" (${gid}):\n- beta: beta's own secret\n- a line that stays`, { kind: 'notification', spendReason: 'job-notification', fromName: LABEL + 'nightly', retry: { producer: 'jobs', meta: { jobId: 'jb-0000aa02', jobName: 'nightly', ev: { what: 'read', at: W.c.now } } } });
    const says = (xs) => xs.map((v) => `${v.text.includes('beta\'s own secret') ? 'told' : 'clean'}${v.text.includes('a line that stays') ? '' : ' EMPTY'}`).join() || 'passed', asks = () => says(W.deliver.retryEntries(X)), at = () => (W.deliver.retryPeek(X)[0] || {}).nextAt, out = [];
    const goesOut = async () => { const was = at(); W.c.now = Math.max(W.c.now, was); dueNow(W); await until(() => W.posts.length || at() !== was, 'the attempt has answered'); return says(W.posts); };
    if (how === 'prompt') { out.push(asks(), asks()); go(); await until(() => asks() === 'clean', 'the cleared line is found'); out.push(asks()); }   // asked twice in the first round: one prompt asks twice, and the strip at every list
    if (how === 'timer') { out.push(await goesOut()); if (!W.posts.length) { out.push(String(at() - W.c.now)); go(); await until(() => home, 'the set is read'); await turns(9); out.push(await goesOut()); } }
    if (how === 'never') { out.push(asks()); W.c.now += 29_999; out.push(asks()); W.c.now += 1; out.push(asks(), asks()); }
    if (how === 'back') { out.push(asks()); W.c.now -= 3600e3; out.push(asks()); }
    W.close(); return `${out.join(' ')} · ${walks}`;
  };
  const qp = await quote('prompt', 'prompt'), qt = await quote('timer', 'timer'), qn = await quote('never', 'never'), qb = await quote('back', 'back');
  ok(qp === 'passed passed clean · 0' && qt === 'passed 30000 clean · 0', 'a parked text that quotes a cleared line, asked before this start has the group\'s cleared set: neither a prompt nor the next try takes it in that round, the set is read off the loop, and what takes it then is not handed the line', { qp, qt });
  ok(qn === 'passed passed told told · 0' && qb === 'passed told · 0', 'ONE ROUND, NEVER MORE: the set never comes, and after 30 s the text goes as it is, whoever asked in between; a clock that went back ends the round too', { qn, qb });
  const qpX = await quote('prompt-cut', 'prompt', { dm: red(DEL, 'filter((e) => e && !keptUntil(e) && !isEnded(e)', 'filter((e) => e && !isEnded(e)', 'a prompt takes what nobody can speak for') }), qtX = await quote('timer-cut', 'timer', { dm: red(DEL, 'const kept = all.filter(keptUntil);', 'const kept = [];', 'an attempt takes what nobody can speak for') }), qwX = await quote('walk-cut', 'prompt', { ge: red(GRP, 'const c = parked ? needlesAtHand(gid, vids) : clearedNeedles(gid, vids);', 'const c = clearedNeedles(gid, vids);', 'a parked text has the set read where it is asked') });
  ok(qpX === 'told told clean · 0' && qtX === 'told · 0' && /^clean clean clean · [1-9]/.test(qwX), 'RED CONTROLS (a prompt takes it; an attempt takes it; the set read where it is asked): the cleared line is handed on, is posted; the group\'s log is walked on the loop', { qpX, qtX, qwX });
  const qnX = await quote('never-cut', 'never', { dm: red(DEL, 'return at <= now && now < at + RETRY_FLOOR_MS ?', 'return at <= now ?', 'a round without an end') }), qmX = await quote('moved-cut', 'never', { dm: red(DEL, " && !keptAt.has(e)) keptAt.set(e, clock.now());", ") keptAt.set(e, clock.now());", 'each ask begins the round again') }), qbX = await quote('back-cut', 'back', { dm: red(DEL, 'return at <= now && now < at + RETRY_FLOOR_MS ?', 'return now < at + RETRY_FLOOR_MS ?', 'a clock that went back is not seen') });
  ok([qnX, qmX].every((x) => x === 'passed passed passed passed · 0') && qbX === 'passed passed · 0', 'RED CONTROLS (a round without an end; each ask begins it again; a clock that went back not seen): the text is held for as long as nobody can say, or as somebody asks', { qnX, qmX, qbX });
  // …and a wake that folds into another leaves its question with the one that holds its words: in the resume line when the last run's file reads again (`line`), beside it at the next attempt (`twin`), or asked for while one is owed (`rides`)
  const folds = async (tag, how, dm = null) => {
    const readNow = fs.readFileSync; let W, answer = null;
    if (how !== 'rides') fs.readFileSync = function (p, ...a) { if (path.basename(String(p)) === 'msg-retry.json') throw Object.assign(new Error('EIO'), { code: 'EIO' }); return readNow.call(this, p, ...a); };
    try { W = world('folds-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}) }); } finally { fs.readFileSync = readNow; }
    W.sessions.delete('w-xray'); const jm = judgedBy(W), registry = jm.jobs, seen = [], job = { jobId: JOB, jobName: 'nightly' }, word = { gid: 'g-0000f01d', at: T0 };
    jm.clearJobs([JOB], { by: 'owner', at: T0 + 1 }); Object.assign(jm, { ready: false, jobs: new Map() });
    W.deliver.registerEndedWake((cid, e) => { seen.push(e.metas.map((m) => (m.jobId ? m.jobName.replace(WORD, '-') : 'word')).join()); return seen.length > 1 ? Promise.resolve({ ok: true, outcome: 'delivered' }) : new Promise((r) => { answer = r; }); });
    const of = (m) => (m === job ? { kind: 'notification', spendReason: 'job-notification', producer: 'jobs', fromName: LABEL + 'nightly' } : { kind: 'peer', spendReason: 'peer-message', producer: 'groups', fromName: 'beta' }), park = (m) => W.deliver.parkEndedWake(X, { ...of(m), meta: m });
    const goes = async (n) => { dueNow(W); await until(() => seen.length === n, `the wake goes to the line (${n})`); };
    const lift = async (m) => {
      if (!W.deliver.retryHeldState()) throw new Error('NOT FORMED: the park\'s file is held'); W.c.now += 31e3;
      fs.writeFileSync(path.join(W.dataDir, 'msg-retry.json'), JSON.stringify({ [X]: [{ id: 'rt-old-9', cid: X, text: null, cardText: null, ...of(m), producers: [of(m).producer], key: null, meta: m, metas: [m], senders: [], held: { why: 'ended', reason: '' }, charged: null, firstAt: T0, nextAt: T0, attempts: [], deliveries: 1 }] }));
      await W.deliver.noteTurnEnd(null); await until(() => !W.deliver.retryHeldState(), 'the park\'s file reads again');
    };
    if (how === 'line') { park(word); await goes(1); await lift(job); } else if (how === 'twin') { park(job); await lift(word); await goes(1); } else { park(word); park(job); await goes(1); }
    Object.assign(jm, { ready: true, jobs: registry }); answer({ ok: false, outcome: 'waits', code: 'readopt-pending', why: 'the start is not settled' }); await turns(20);
    W.deliver.readoptSettled(); await goes(2); await turns(20); W.close(); return seen[1];
  };
  const fo = [await folds('line', 'line'), await folds('twin', 'twin'), await folds('rides', 'rides')];
  const foX = [await folds('line-cut', 'line', red(DEL, '          if (isEnded(e) && live) askOf(e, live);   // B-0ec4 unit 2\n', '', 'the file\'s question ends with it')), await folds('twin-cut', 'twin', red(DEL, 'askOf(t, e); removeRetry(t); }', 'removeRetry(t); }', 'a twin\'s question ends with it')), await folds('rides-cut', 'rides', red(DEL, 'same.deliveries = (Number(same.deliveries) || 1) + 1; holds(same);', 'same.deliveries = (Number(same.deliveries) || 1) + 1;', 'a delivery that rides leaves no question'))];
  ok(fo.join(' ') === '-,word word,- word,-', 'a cleared job\'s name in a wake that folded into another while the job registry was not read: gone when that one goes to the line again', fo);
  ok(foX.join(' ') === 'nightly,word word,nightly word,nightly', 'RED CONTROLS (the question ends with the wake that folded, at each of the three places): the wake that goes on names the cleared job', foX);
  const dr = await drain('head'), drX = await drain('cut', red(DEL, '    askParked(cid);   // B-0ec4 unit 2\n', '', 'a prompt asks nobody'));
  ok(dr === '1 false' && drX === '1 true', 'a notice an earlier process left, its job cleared since: the prompt that comes before its first try is not handed the words — RED CONTROL (not asked at the prompt)', { dr, drX });
});
await leg('⑦ a parked notice is judged by the jobs it is for, and by when its words were said', async () => {
  const JOBS = 'src/jobs.js', DEL = 'src/server/conversation-deliver.js', { vibespaceNoticeText } = require(path.join(REPO, 'src/notification-senders.js')), WORD = "[cleared at the user's request]", LABEL = 'Background Work · ', W = world('facts', STOPPED);
  const notice = (jobId, jobName, text, at, what = text) => ({ text, fromName: LABEL + jobName, kind: 'notification', producer: 'jobs', meta: { jobId, jobName, ev: { what, at } } });
  const judged = (jobs = null) => {
    const said = (jm, e) => { const r = jm.judgeHeldEntry(e); return r ? [r.keep && 'keep', ...(r.jobIds || []), r.text && 'text', r.fromName && 'label'].filter(Boolean).join('+') : 'stays'; };
    const engine = () => Object.assign(jobsOf(W, jobs), { ready: true }), clear = (jm, id, at) => { const r = jm.clearJobs([id], { by: 'owner', at }); if ([...r.cleared, ...r.already].join() !== id) throw new Error('NOT FORMED: ' + JSON.stringify(r)); };
    const out = {}, one = engine(); clear(one, 'jb-0000aa02', T0 + 10);
    out.names = said(one, notice('jb-0000aa01', 'nightly', 'task "nightly" (jb-0000aa01): waits for jb-0000aa02 — poll jb-0000aa01', T0 + 5));   // a job that stands, whose words name a cleared one
    const two = engine(), late = (at) => said(two, notice('jb-0000aa01', WORD, `task "${WORD}" (jb-0000aa01): ended well — poll jb-0000aa01`, at)); clear(two, 'jb-0000aa01', T0 + 10); clear(two, 'jb-0000aa01', T0 + 20);
    out.between = late(T0 + 15); out.after = late(T0 + 30);
    const three = engine(), job = three.jobs.get('jb-0000aa01'), ask = () => said(three, notice('jb-0000aa01', 'nightly', 'task "nightly" (jb-0000aa01): done — poll jb-0000aa01', T0 + 5)); three.jobs.delete('jb-0000aa01');
    three._unread.store = { code: 'EIO', why: 'the scene', at: T0 }; const held = ask(); three._unread.store = null; const unknown = ask(); three.jobs.set('jb-0000aa01', job); clear(three, 'jb-0000aa01', T0 + 10); out.held = [held, unknown, ask()].join();
    return out;
  };
  const h = judged();
  ok(h.names === 'stays' && judged(red(JOBS, 'const facts = this._judgeFacts(e);', 'const facts = undefined;', 'by the ids its text names')).names === 'text+label', 'a notice of a job that stands keeps its words when they name a cleared job — RED CONTROL (judged by the ids in its text): a result nobody cleared is gone', h);
  const cutTime = judged(red(JOBS, 'before = (m) => markOf(m) > 0 && !(m.ev && Number(m.ev.at) > markOf(m));', 'before = (m) => markOf(m) > 0;', 'whenever it was said'));
  ok(h.between === 'jb-0000aa01+text' && h.after === 'stays' && cutTime.after === 'jb-0000aa01+text', 'of a job cleared twice, what it said between the two goes and what it said after the second stays — RED CONTROL (the time not asked): its new result is gone', { h, cutTime });
  const cutHeld = judged(red(JOBS, 'const keep = this._recordsHeld() && [...recs.values()].some((r) => !r);', 'const keep = false;', 'records nobody can read are no records'));
  ok(h.held === 'keep,stays,jb-0000aa01+text+label' && cutHeld.held === 'stays,stays,jb-0000aa01+text+label', 'the job records cannot be read: a notice is asked again, not taken for one nobody cleared; with the records read, a job they do not know is let be — RED CONTROL: «cannot read» is «not cleared», and it is not asked again', { h, cutHeld });
  // …and a delivery that reads the sentence already has lost nothing: no line in the log, no write for it
  const reads = async (tag, e, dm = null) => {
    const dir = path.join(ROOT, 'reads-' + tag); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'msg-retry.json'), JSON.stringify({ [X]: [{ id: 'rt-old-9', cid: X, cardText: null, spendReason: 'job-notification', charged: null, firstAt: T0, nextAt: T0, attempts: [{ at: T0, reason: 'timeout', phase: 'connect' }], retries: 0, ...e }] }));
    const V = world('reads-' + tag, { dir, ...(dm ? { DELIVER: dm } : {}) }), jm = Object.assign(jobsOf(V), { ready: true }); Object.assign(jm.jobs.get('jb-0000aa01'), { name: WORD, clearedAt: T0 + 10 }); V.deliver.registerStashJudge((x) => jm.judgeHeldEntry(x));
    dueNow(V); await until(() => V.posts.length, 'its next try'); await V.settle(); const out = `${V.posts.length} ${V.posts[0].text.includes('under the mat')} ${V.logs.filter((l) => l.includes('named a cleared record')).length}`; V.close(); return out;
  };
  const already = notice('jb-0000aa01', WORD, vibespaceNoticeText(WORD), T0, WORD), words = await reads('words', notice('jb-0000aa01', 'nightly', 'task "nightly" (jb-0000aa01): it is under the mat — poll jb-0000aa01', T0)), none = await reads('already', already), noneX = await reads('already-cut', already, red(DEL, 'if ((e[k] ?? null) !== v) { e[k] = v; any = true; }', '{ e[k] = v; any = true; }', 'the same words written again'));
  ok(words === '1 false 1' && none === '1 false 0' && noneX === '1 false 1', 'a delivery of a file that holds cleared words loses them before its next try, and the log says so; one that reads the sentence already is passed over — RED CONTROL (written again): «named a cleared record» said of it, and a write', { words, none, noneX });
  W.close();
});
await leg('⑦ nothing changed, nothing written', async () => {
  const scene = async (tag, ge = null) => {
    const W = world('unwritten-' + tag, ge ? { GE: ge } : {}), gid = await W.pair(), s = await W.post(gid, A, 'read already'); await W.turnOf(X);
    const f = path.join(W.dataDir, 'channels', 'groups.json'), still = async () => { await W.store.groups.update(() => W.store.groups.unchanged); return fs.readFileSync(f, 'utf8').endsWith('\n\n\n'); };
    await still(); fs.appendFileSync(f, '\n\n\n');   // our own mark on the file: any write of it takes the mark away
    const late = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] })), kept = await still();
    const s2 = await W.post(gid, A, 'not read'); await still(); fs.appendFileSync(f, '\n\n\n'); const back = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [s2.message.vendorId] })), wrote = !(await still());
    W.close(); return { late, kept, back, wrote };
  };
  const h = await scene('head'), x = await scene('cut', red('src/server/groups-engine.js', ' return step.marked && step.marked.length ? undefined : store.groups.unchanged; }); }', ' }); }', 'every ask is written'));
  ok(h.late === 'xray:too-late/read' && h.kept && h.back === 'xray:taken-back' && h.wrote, 'a take-back that came too late writes nothing; one that took something back does', h);
  ok(x.late === 'xray:too-late/read' && x.kept === false, 'RED CONTROL (written whatever it found): the groups file is written for an ask that changed nothing', x);
});
await leg('⑦ what a page is sent of it', async () => {
  const scene = async (tag, ge = GE) => {
    const W = world('sent-' + tag), gid = await W.group('trio', A, [B, X]), quiet = await W.group('quiet', A, [B, X]); await W.turnOf(X); const heard = [];
    const eng = ge.create({ store: W.store, deliver: W.deliver, broadcast: (m) => heard.push(m), now: () => W.c.now, roster: () => Object.entries(NAMES).map(([cid, name]) => ({ cid, name, groups: ['tg1'], reachability: null })), groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } });
    const s = (await W.post(gid, A, 'taken from beta long ago')).message, old = Object.fromEntries(Array.from({ length: 60 }, (_, i) => ['v-old-' + i, { by: A, of: { [B]: { at: T0 } } }]));
    await W.store.groups.update((gr) => { gr.groups[gid].takenBack = { [s.vendorId]: { by: A, of: { [B]: { at: T0 } } }, ...old }; gr.groups[quiet].takenBack = { ...old }; });
    heard.length = 0; const r = statesOf(await eng.takeBack({ by: A, to: gid, ids: [s.vendorId] })), m = heard.find((x) => x.type === 'channel-groups-updated' && x.changed.includes(gid));
    const row = (id) => (m.groups.find((g) => g.id === id) || {}).takenBack || {}, keys = (o) => Object.keys(o || {});
    const out = { r, event: keys(row(gid)).length, both: keys((row(gid)[s.vendorId] || {}).of).length, oldest: 'v-old-0' in row(gid), newest: 'v-old-59' in row(gid), other: keys(row(quiet)).length, page: keys(eng.read({ by: G.OWNER, group: gid }).group.takenBack).join() === s.vendorId, engine: keys(eng.get(gid).takenBack).length }; W.close(); return out;
  };
  const h = await scene('head');
  ok(h.r === 'beta:too-late/already,xray:taken-back' && h.event === 51 && h.both === 2 && !h.oldest && h.newest && h.other === 0 && h.page && h.engine === 61, 'the index only grows: an event names what this step took back and the newest fifty of the group it changed, a page\'s read the messages that page shows, no other group\'s row anything', h);
  const x = await scene('cut', red('src/server/groups-engine.js', 'G.takenBackOf(g, taken || Object.keys(g.takenBack || {}))', 'G.takenBackOf(g, Object.keys(g.takenBack || {}))', 'every row carries the whole index'));
  ok(x.other === 60 && !x.page, 'RED CONTROL (the whole index each time): every page is sent every group\'s, with each event', x);
});

report();
