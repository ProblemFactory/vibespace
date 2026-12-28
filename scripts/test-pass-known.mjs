#!/usr/bin/env node
// test-pass-known — row B-f8f8, steps 2 and 3 (主开发 r18183 (4) / r18220 (1) (3) (4) (7)), lane hub-loop-stalls: A POOL'S DECISION STANDS ON WHAT THE HUB
// KEEPS, AND A MOVE IS TOLD AT ITS LANDING. The engine's half (src/server/usage-pool-engine.js); the move itself is test-pool-moves.
//   ① a turn's end decides on what is kept, asks no disk on the loop, and everything that tells of the move is of the step of its landing
//   ② a kept fact that is missing, or older than two minutes: nothing is decided, the decision is owed, one a pool, and made once the files have answered
//   ③ a reading up to 30 s old chooses a member; a limit that is MET is never missed: it marks the member in the same step
//     …also as the hub has it: the reading reaches the disk on the store writer's thread, and the pass in that step goes by it (主开发 r18964), no disk asked on the loop
//   ④ who paid, in the seconds of a move: the request, its reading and its refusal by ONE moment, when the request went out
//   ⑤ a person's message to a conversation whose link is on its way goes out behind the landing; a Stop and five seconds end that wait
//   ⑥ a continue nobody pressed goes out behind the landing
//   ⑦ the move fails: nobody is told, and the conversation stands where it stood
//   (⑨ is test-pass-changed: the pool is changed while a move is out; its last legs, ⑩, ⑫ and ⑬ are test-pass-person: what a person does meanwhile; ⑪, ⑭ and ⑮ are test-pass-late: a sign-in that failed, one that stays refused, and what else a late landing meets)
//   ⑧ the census: every write of a pool's link by the engine goes by the one road, but the two that are named
// Every account, sign-in, link and reading is made up; a held disk is a promise in the leg's hand.
import { anchored, scratch } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { checker } from './lib/check.mjs';
import { REPO, read, sleep, until, quietly, ENG, scene } from './lib/payer-world.mjs';   // the world of the who-pays suites
import { engineOf, ENGINE, engText, onTheLoop, NEVER, OLD, JUST } from './lib/looks-world.mjs';   // …with the hub's three keepers awake
import { engineWith, disk, times, gate, WALL, split, told, talk, three, passDiskBack } from './lib/pass-world.mjs';   // …and a conversation in it, its disk in the leg's hand
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify;
const INPUT = 'src/server/user-input.js';
const STAND = require('./fixtures/store-stand-writer.cjs'), ROOT = scratch('pass-known-lands');   // the store writer's thread, stood in for: it runs the thread's own writeJob

console.log('① A LIMIT MET, AND THE TURN\'S END: decided on what is kept, told at the landing');
{
  const end = async (E) => {
    const w = await talk({ E }), open = w.hold(); await w.begins(); const met = onTheLoop(() => w.meets());   // the step of the refusal decides: a limit is no soft reason to wait for
    const moving = w.am.linkMoving(w.P, w.sid), before = w.says(); if (moving) await w.asked(); w.over(); const end = onTheLoop(() => quietly(() => w.eng.maybePoolAutoSwitch(w.s, { stop: true })));   // …and the turn stops while the move is out
    open(); await w.landed();
    return { ...split(met, end), end: end.asked.length, moving, before, after: w.says(), words: w.notices.join(' ') };
  };
  const g = await end(ENGINE);
  told('asked beside the writer', g.left); told('asked by the writer of the reading', g.writer);
  ok(g.left.length === 0 && g.end === 0, 'the step of a limit that is met, over a pool of two, and the pass of that turn\'s end: whose it is, who may take the conversation and the move are asked of no disk on the loop', { left: g.left.length, end: g.end });
  ok(g.writer.length <= 5, '…what is left of it is the look of the reading\'s own writer at the file it writes over: five asks at the most', g.writer.length);
  const d = await end(engineWith("    if (ev.status === 'rejected' && !known) return onWhatIsKnown(() => { }, () => recordRateLimitEventNow(session, msg, true)).value;\n", '', 'a limit booked on the disk'));
  ok(d.left.length > 0 && d.after.on === 'A', 'RED CONTROL (the limit booked on what the disk says, as it was): the link, the sign-in and the reading are asked on the loop', d.left.length);
  ok(g.moving && J(g.before) === J({ on: 'B', rows: '', told: 0 }), '…it has decided: the move is out, and while it is the link says B, no row says a move and nobody was told', g.before);
  ok(J(g.after) === J({ on: 'A', rows: 'B>A per-session-switch', told: 1 }) && /acct-a/.test(g.words), '…its landing: the link, the row and the one notice, which names the account it is on now', g);
  const x = await end(engineWith("function keepersRun() { return typeof accounts.linksRead === 'function' && !!accounts.linksRead(); }", 'function keepersRun() { return false; }', 'decided on the disk'));
  ok(x.left.length > 0 && !x.moving && x.before.on === 'A' && x.before.told === 1, 'RED CONTROL (decided and moved in its step, as it was): the count sees the files it asks, and the link has moved before the step ends', { asked: x.left.length, before: x.before });
}

console.log('② WHAT IS NOT KNOWN, OR TOO OLD, DECIDES NOTHING: it is owed');
{
  const owed = async (what, as, { E = ENGINE } = {}) => {
    const w = await talk({ E }); await w.spent(); await w.begins(); w.quiet.set(what, as); w.over();
    const end = onTheLoop(() => quietly(() => w.eng.maybePoolAutoSwitch(w.s, { stop: true }))), p = end.value, again = quietly(() => w.eng.maybePoolAutoSwitch(w.s, { stop: true }));
    const s = split(end); told('asked', [...s.left, ...s.writer]); const at = { owed: !!p, one: p === again, asked: end.asked.length, moving: w.am.linkMoving(w.P, w.sid) }; w.quiet.delete(what);   // the files are read off the loop, and the hub knows them again
    const how = p ? await Promise.race([p, sleep(3000).then(() => 'never')]) : null; await w.landed();
    return { ...at, how, ...w.says() };
  };
  for (const [word, what, as] of [['the link was never read', 'link', NEVER], ['a sign-in is three minutes old', 'signIn', OLD], ['a reading was never read', 'reading', NEVER]]) {
    const r = await owed(what, as);
    ok(r.owed && r.one && r.asked === 0 && !r.moving, `${word}: the step decides nothing and asks no disk; the decision is owed, and a second ask is the same one`, r);
    ok(r.how === true && r.on === 'A' && r.rows === 'B>A per-session-switch' && r.told >= 1, '…the files are read off the loop, it is decided on them, and the conversation moves', r);
  }
  const fresh = await owed('reading', JUST);
  ok(!fresh.owed && fresh.on === 'A', 'CONTROL (the same reading, just read): decided in the step, nothing is owed', fresh);
  // a limit that is met is booked all the same: what is not known, and that alone, is asked of the disk
  const OF = { link: /^readlinkSync /, signIn: /^\w+ (?:\.credentials\.json|\.claude\.json|\d+) /, reading: /^\w+ (?:sub-\w+\.json|\d+) / };
  for (const [word, what, as] of [['the link was never read', 'link', NEVER], ['a sign-in is three minutes old', 'signIn', OLD], ['a reading was never read', 'reading', NEVER]]) {
    const w = await talk(); await w.begins(); w.quiet.set(what, as); const s = split(onTheLoop(() => w.meets())), other = s.left.filter((l) => !OF[what].test(l)); told(`asked beside ${what}`, other); w.quiet.delete(what);
    const p = w.stops(); if (p) await Promise.race([p, sleep(3000)]); await w.landed();
    ok(s.left.length > other.length && other.length === 0 && w.on() === 'A' && w.rows().join() === 'B>A per-session-switch', `a limit is met and ${word}: that alone is asked of the disk, the limit is booked on B and the conversation leaves it`, { asked: s.left.length, other: other.length, ...w.says() });
  }
}

console.log('③ A READING UP TO 30 s OLD CHOOSES; A LIMIT THAT IS MET IS NEVER MISSED');
{
  // the reading of A that the hub keeps says it is well; what a terminal conversation wrote beside the hub meanwhile is seen at the next beat
  const w = await talk(); await w.begins(); w.meets();
  const file = path.join(w.cacheDir, w.id.A + '.json'), was = fs.readFileSync(file, 'utf8'), v = JSON.parse(was); v.fiveHour.utilization = 1; v.fetchedAt = Date.now(); fs.writeFileSync(file, J(v));
  w.stops(); await w.landed();
  ok(w.on() === 'A', 'the status line of a terminal conversation on A, written a moment ago by another program, is not in this decision: A is chosen on the reading kept', w.says());
  const kept = () => JSON.parse(w.eng.usageFolder.kept(w.id.A + '.json').text).fiveHour.utilization, then = kept(); await w.eng.usageFolder.refresh();
  ok(then === 0.1 && kept() === 1, '…and the next look at the folder, 30 s on at the most, has it', { then, next: kept() });
  // a limit met: the member is marked in the step of the refusal, whatever the age of what is kept
  const met = async (refused) => { const m = await talk(); await m.begins(); const said = JSON.parse(m.eng.usageFolder.kept(m.id.B + '.json').text).fiveHour.utilization; if (refused) m.meets(); m.stops(); await m.landed(); return { said, ...m.says() }; };
  const g = await met(true), c = await met(false);
  ok(g.said === 0.1 && g.on === 'A' && g.rows === 'B>A per-session-switch', 'B is met at its limit while its reading of a minute ago says 10 %: the pass of that very turn\'s end leaves it', g);
  ok(c.said === 0.1 && c.on === 'B' && c.rows === '', 'CONTROL (the same turn, no limit met): the conversation stays on B', c);
  // …AS THE HUB HAS IT (row B-574d U2b meets this row): the reading's write leaves the loop, so no call of fs says that B has another figure now; who hands it over does
  const RR = require('../src/run-reads.js'), F = require('../src/usage-cache-folder.js'), SW = require('../src/store-writer.js'), says = RR.dropRun;
  const handed = async (tells) => {
    const S = STAND.make(path.join(ROOT, tells ? 'told' : 'untold')); F.landBy(SW.create({ log: { log() { }, warn() { }, error() { } }, workerPath: S.path })); let m; try { m = await talk(); } finally { F.landBy(null); }
    await m.begins(); const held = () => JSON.parse(m.eng.usageFolder.kept(m.id.B + '.json').text).fiveHour.utilization, was = held();
    if (!tells) RR.dropRun = () => { }; let look = null; try { look = onTheLoop(() => m.meets()); } finally { RR.dropRun = says; }
    const by = split(look), step = { asks: [...by.left, ...by.writer], was, held: held(), moving: m.am.linkMoving(m.P, m.sid) }; await m.landed(); return { ...step, on: m.on(), lands: m.eng.usageFolder.lands };   // …and the turn still runs
  };
  const h = await handed(true), hx = await handed(false);
  ok(h.lands && h.was === 0.1 && h.held === 1 && h.moving && h.on === 'A', 'the store writer lands the readings: the step in which B meets its limit goes by the figure it has just taken, and the conversation leaves B while its turn runs', h);
  ok(h.asks.length === 0, '…and that step asks no disk on the loop, the reading\'s own writer none either', h.asks);
  ok(hx.lands && hx.held === 1 && !hx.moving && hx.on === 'B', 'RED CONTROL (the hand-over tells nobody): that step decides on the figure from before the limit, and the conversation stays on B', hx);
}

console.log('④ WHO PAID, in the seconds of a move: the request, its reading and its refusal by one moment');
{
  const paid = async ({ E = ENGINE, behind = false } = {}) => {   // a turn begins on B while its move to A is with the disk; `behind`: it begins after the landing
    const w = await talk({ E }), open = w.hold(); await w.begins(); w.meets(); w.stops(); await w.asked();
    w.s._turnWallSigs = []; const o = {}, slot = (f) => { const r = quietly(() => f(w.s)); return r && { on: w.name(r.key), unknown: !!r.unknown }; };
    if (behind) { open(); await w.landed(); }
    await w.begins(); o.out = w.on(); const at = () => ({ request: slot(w.eng.requestSlotFor).on, reading: slot(w.eng.readingSlotFor).on, refusal: slot(w.eng.rejectionSlotFor) });
    o.before = at(); if (!behind) { open(); await w.landed(); } w.s._turnReadingSlot = null; o.after = at(); o.on = w.on(); return o;
  };
  const g = await paid();
  ok(g.out === 'B' && g.on === 'A' && g.before.request === 'B' && g.before.reading === 'B' && g.before.refusal.on === 'B' && !g.before.refusal.unknown, 'a request handed over before the landing: B, by all three, while the move is out', g);
  ok(g.after.request === 'B' && g.after.reading === 'B' && (g.after.refusal.unknown || g.after.refusal.on === 'B'), '…and the landing behind it changes nothing of that turn: its request and its reading are B\'s, and a refusal of it is never booked on A', g);
  const b = await paid({ behind: true });
  ok(b.out === 'A' && J([b.after.request, b.after.reading, b.after.refusal]) === J(['A', 'A', { on: 'A', unknown: false }]), 'CONTROL (it begins behind the landing): A, by all three', b);
  /** the link is renamed onto A, and A's sign-in file has not been given its time yet: the disk says A, and nobody has been told. The turn began on B before all that, and its refusal comes now. `follows`: a conversation with no link of its own, and the default's move */
  const between = async (E, { follows = false, anew = false } = {}) => {   // `anew`: the conversation was left without a place (its member was taken out): where it stood nobody knows
    const w = await talk({ E }), c = follows ? await scene('default', { w: w.W }) : w, creds = path.join(w.am.subDir(w.id.A), '.credentials.json'), g = gate(); if (follows) { quietly(() => w.am.setPoolTarget(w.P, w.id.B)); await sleep(3); }
    c.s._isStreaming = true; c.s._turnState = 'running'; c.s._turnStartedAt = c.s._lastRequestOutAt = Date.now(); await sleep(3); if (anew) { quietly(() => w.am.dropSessionPoolLink(w.P, w.sid, fs.unlinkSync)); await sleep(3); quietly(() => w.am._unplace(w.am.get(w.P), w.sid, w.id.B, null)); } times.set(creds, g); w.am.moveLink(w.P, follows ? null : w.sid, w.id.A, { why: 'pool-switch' }); await until(() => g.met);
    const link = follows ? w.am._poolLinkDir(w.am.get(w.P)) : w.own, disk = w.name(path.basename(fs.readlinkSync(link))), told = w.rows().length, slot = (f) => { const r = quietly(() => f(c.s)); return r && { on: w.name(r.key), unknown: !!r.unknown }; };
    const o = { disk, told, request: slot(w.eng.requestSlotFor).on, reading: slot(w.eng.readingSlotFor).on, refusal: slot(w.eng.rejectionSlotFor) }, readingOfA = () => JSON.parse(fs.readFileSync(path.join(w.cacheDir, w.id.A + '.json'), 'utf8')).fiveHour.utilization;
    if (anew) quietly(() => w.eng.recordRateLimitEvent(c.s, { type: 'rate_limit_event', rate_limit_info: { status: 'allowed_warning', rateLimitType: 'five_hour', utilization: 0.9, resetsAt: Math.floor(Date.now() / 1000) + 7200 } }));   // …and a reading of the request that is out
    quietly(() => w.eng.recordRateLimitEvent(c.s, WALL())); await sleep(3); o.ofA = readingOfA(); times.delete(creds); g.open(); await until(() => !w.am.linkMoving(w.P, w.sid) && !w.am.linkMoving(w.P)); await sleep(3); c.s._turnReadingSlot = null; c.s._turnWallSigs = []; o.after = { request: slot(w.eng.requestSlotFor).on, refusal: slot(w.eng.rejectionSlotFor).unknown }; return o;
  };
  const DISKS = (t) => anchored(anchored(t, 'if (from && w.key !== from) return { from, unknown:', 'if (false) return { from, unknown:', 'the disk is believed'), 'stood && stood !== w.key ? stood : null', 'null', 'the disk is believed');
  const n = await between(ENGINE), nx = await between(engineOf(DISKS(engText), 'the-disk-is-believed')), f = await between(ENGINE, { follows: true });
  ok(n.disk === 'A' && n.told === 0 && J([n.request, n.reading, n.refusal]) === J(['B', 'B', { on: 'B', unknown: true }]) && n.ofA === 0.1, 'between the rename and the landing the disk names A already: the request and its reading are B\'s, the refusal is stamped unknown, and A\'s reading stays as it was', n);
  ok(J(n.after) === J({ request: 'B', refusal: true }), '…and behind the landing the row says the same', n);
  ok(nx.disk === 'A' && nx.request === 'A' && nx.refusal.on === 'A' && nx.ofA > 0.1, 'RED CONTROL (the disk is believed): all of it is A\'s, which has not answered anything yet, and A is marked spent', nx);
  ok(f.disk === 'A' && f.request === 'B' && f.refusal.on === 'B' && f.refusal.unknown, 'so it is for one that follows the default, while that is on its way', f);
  const a = await between(ENGINE, { anew: true }), NOBODY = [['      if (its && r.unplaced) return { unknown:', '      if (false) return { unknown:'], ['      if (its && r.unplaced) { first = r; placed = false; continue; }\n', ''], ['    const nobody = placed ? stoodOnNobody(poolId, hasOwnLink ? sid : null, t) :', '    const nobody = placed ? false :'], ['    if (from === null) return { unknown:', '    if (false) return { unknown:'], ['    if (nobody || stood === null) return {', '    if (nobody) return {']], ax = await between(engineOf(NOBODY.reduce((t, [x, y]) => anchored(t, x, y, 'nobody known is nothing said'), engText), 'nobody-known-is-nothing-said'), { anew: true });
  ok(a.disk === 'A' && a.refusal.unknown && a.request === 'B' && a.reading === 'B' && a.ofA === 0.1, 'a conversation that was left without a place while its request was out, its link on its way to A: its refusal is unknown, its request and its reading are B\'s, the account it stood on until then, and A\'s reading stays as it was (主开发 r18765)', a); ok(J(a.after) === J({ request: 'B', refusal: true }), '…and behind the landing the rows say the same', a);
  ok(ax.disk === 'A' && !ax.refusal.unknown && ax.request === 'A' && ax.ofA > 0.1, 'RED CONTROL (nobody known is nothing said): all of it is A\'s, which has not answered anything yet', ax);
  // WHOSE A REQUEST IS where its link was written meanwhile IN A STEP OF THE HUB, by each writer of a row (主开发 r18768): the account it stood on; nobody's only by the record's own word, or where that account is no more
  const writes = async (E, how) => {
    const first = how === 'its first link', w = await talk({ E }), c = first ? await scene('default', { w: w.W }) : w, sid = c.s._webuiId, of = (t) => JSON.parse(fs.readFileSync(path.join(w.cacheDir, w.id[t] + '.json'), 'utf8')).fiveHour.utilization, slot = (f) => { const r = quietly(() => f(c.s)); return r && w.name(r.key); };
    const leaves = async (id) => { quietly(() => w.am.dropSessionPoolLink(w.P, sid, fs.unlinkSync)); await sleep(3); quietly(() => w.am._unplace(w.am.get(w.P), sid, id, null)); await sleep(3); }, onto = () => quietly(() => w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'per-session-switch' }));
    if (first) { quietly(() => w.am.setPoolTarget(w.P, w.id.B)); await sleep(3); } if (how === 'asked without a place') await leaves(w.id.B);
    c.s._isStreaming = true; c.s._turnState = 'running'; c.s._turnStartedAt = c.s._lastRequestOutAt = Date.now(); await sleep(3); const was = [of('A'), of('B')];
    if (first) onto(); else if (how === 'a row that names none') w.am.slotTransitions.record({ sessionId: sid, poolId: w.P, from: null, to: w.id.A, at: Date.now(), why: 'sealed-orders' }); else { if (how === 'its account is gone') await leaves('sub-000000000000'); onto(); }
    await sleep(3); const o = { request: slot(w.eng.requestSlotFor), refusal: !!quietly(() => w.eng.rejectionSlotFor(c.s)).unknown };
    quietly(() => w.eng.recordRateLimitEvent(c.s, { type: 'rate_limit_event', rate_limit_info: { status: 'allowed_warning', rateLimitType: 'five_hour', utilization: 0.9, resetsAt: Math.floor(Date.now() / 1000) + 7200 } })); await sleep(3);
    return { ...o, moved: ['A', 'B'].filter((t, k) => of(t) !== was[k]).join() || 'none' };
  };
  const own = await writes(ENGINE, 'its first link'), none = await writes(ENGINE, 'a row that names none'), gone = await writes(ENGINE, 'its account is gone'), without = await writes(ENGINE, 'asked without a place');
  ok(J(own) === J({ request: 'B', refusal: true, moved: 'B' }), 'a conversation that follows the default gets its own link while its request is out: the reading that comes home is the default\'s account\'s, its refusal is unknown', own);
  ok(J(none) === J({ request: 'B', refusal: false, moved: 'B' }), 'a row that names no account it came from (a device\'s word, late, about one nobody knows here): it says nothing of who paid, the link does', none);
  ok(J(gone) === J({ request: 'nobody', refusal: true, moved: 'none' }) && J(without) === J(gone), 'the account it stood on is no more, or it stood on none as the request left: filed nowhere, never on the one it is placed on', { gone, without });
  const rx = await writes(engineWith('const nobody = placed ? stoodOnNobody(poolId, hasOwnLink ? sid : null, t) :', 'const nobody = placed ? true :', 'a row without a from says nobody'), 'a row that names none'), ux = await writes(engineOf(NOBODY.reduce((t, [x, y]) => anchored(t, x, y, 'nobody asks who it stood on'), engText), 'nobody-asks-who-it-stood-on'), 'its account is gone');
  ok(rx.request === 'nobody' && rx.moved === 'none', 'RED CONTROL (a row without a from is taken for that word): the reading of a known account is lost, and it goes on being chosen', rx); ok(ux.moved === 'A', 'RED CONTROL (nobody asks): it is A\'s, which has answered nothing', ux);
}

console.log('⑤ A PERSON\'S MESSAGE GOES OUT BEHIND THE LANDING');
{
  const senderOf = (w, Mod = require(path.join(REPO, INPUT))) => {
    const lines = [], ad = { formatChatInput: (text, msgId) => { const m = { type: 'user', message: { role: 'user', content: text }, uuid: msgId || null }; return { stdinPayload: J(m), userMsg: m }; } };
    const send = quietly(() => Mod.createUserInputSender({ activeSessions: w.sessions, adapterRegistry: { get: () => ad }, BUFFERS_DIR: path.join(w.root, 'frames-of'), broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty() { }, ptyQuietSince: () => false,
      writeSessionInput: (s, l) => { lines.push({ on: w.on(), l }); }, log: () => { }, framesDir: path.join(w.root, 'frames'), linkOut: (s) => w.eng.linkOutFor(s) })).send;
    /** as the page's door does it: whatever the line answers is waited for, then it is sent */
    const types = (text, msgId) => { const l = send.landing(w.sid, text, { msgId }), x = { waited: !!l, sent: null }; x.p = (l || Promise.resolve()).then(() => { x.sent = quietly(() => send(w.sid, text, { msgId, origin: 'ws' })); return x; }); return x; };
    return { send, types, lines };
  };
  const moving = async (E = ENGINE) => { const w = await talk({ E }), open = w.hold(); await w.begins(); w.meets(); w.stops(); await w.asked(); return { w, open }; };
  {
    const { w, open } = await moving(), S = senderOf(w), a = S.types('go on, please', 'm-1'), b = S.types('and this too', 'm-2'); await sleep(20);
    const at = { waited: [a.waited, b.waited].join(), out: S.lines.length }; open(); await Promise.all([a.p, b.p]); await w.landed();
    ok(at.waited === 'true,true' && at.out === 0, 'a person writes while the link is on its way: the message stands in the conversation\'s line, and one behind it', at);
    ok(a.sent.ok !== false && b.sent.ok !== false && S.lines.length === 2 && S.lines.every((x) => x.on === 'A') && /go on, please/.test(S.lines[0].l) && /and this too/.test(S.lines[1].l), '…both go out at the landing, in order, on the account the link then names', { a: a.sent, b: b.sent, on: S.lines.map((x) => x.on) });
    const c = S.types('one more', 'm-3'); await c.p; ok(!c.waited && S.lines.length === 3, 'nothing moves any more: the next one waits for nothing', { waited: c.waited, n: S.lines.length });
  }
  {
    const { w, open } = await moving(), S = senderOf(w), a = S.types('not this one', 'm-4'); await sleep(5); S.send.stopAsked(w.sid); await a.p;
    ok(w.am.linkMoving(w.P, w.sid) && a.sent.ok === false && a.sent.code === 'stopped_first' && S.lines.length === 0, 'a Stop while it waits: the words go back at once, whatever the disk does', a.sent); open(); await w.landed();
  }
  {
    const { w, open } = await moving(engineWith('const PRESS_WAITS_MS = 5e3;', 'const PRESS_WAITS_MS = 30;', 'thirty milliseconds')), S = senderOf(w), a = S.types('it hangs', 'm-5'); await a.p;
    ok(a.waited && a.sent.ok !== false && w.am.linkMoving(w.P, w.sid) && S.lines.length === 1 && S.lines[0].on === 'B', 'the disk does not answer in the time a person waits: the message goes out as the link stands, on B, and is no refusal', { sent: a.sent, on: S.lines.map((x) => x.on) }); open(); await w.landed();
  }
  ok(/\nconst PRESS_WAITS_MS = 5e3;\n/.test(engText), '…that time is 5 s');
  {
    const { w, open } = await moving(), at = { still: !!w.eng.linkOutFor(w.s) }; w.s._isStreaming = true; w.s._turnState = 'running'; at.inTurn = !!w.eng.linkOutFor(w.s); w.over(); open(); await w.landed(); at.landed = !!w.eng.linkOutFor(w.s);
    ok(J(at) === J({ still: true, inTurn: false, landed: false }), 'a word into a running turn waits for no link (its requests follow it by themselves), nor does one where nothing moves', at);
  }
  const srv = read('server.js'); ok(/createUserInputSender\(\{[^\n]*linkOut: linkOutFor/.test(srv) || /\n\s+linkOut: linkOutFor,/.test(srv), 'WIRING PIN: the hub\'s own sender is handed it');
}

console.log('⑥ A CONTINUE NOBODY PRESSED GOES OUT BEHIND THE LANDING');
{
  const fires = async (E) => {
    const w = await talk({ E }), open = w.hold(); await w.begins(); w.meets(); w.stops(); await w.asked(); const o = { answer: 'waits' };
    const p = quietly(() => w.eng.beforeAutoResumeFire(w.sid, w.s)).then((v) => { o.answer = v; o.on = w.on(); }); await until(() => o.answer !== 'waits', E === ENGINE ? 12 : 400); const before = o.answer; open(); await Promise.race([p, sleep(4000)]); await w.landed();
    return { before, after: o.answer, on: o.on };
  };
  const g = await fires(ENGINE);
  ok(g.before === 'waits' && g.after !== 'waits' && g.on === 'A', 'the gate of a timed continue, while the link is on its way: it answers behind the landing, on the account the link then names', g);
  const x = await fires(engineWith('  if (!linkMoves(poolId, sid) && !linkMoves(poolId)) return Promise.resolve(true);', '  if (true) return Promise.resolve(true);', 'a timed continue waits for nobody'));
  ok(x.before !== 'waits', 'RED CONTROL (it waits for nobody): the gate has answered while the link is on its way', x);
}

console.log('⑦ THE MOVE FAILS: nobody is told of one');
{
  const w = await talk(); await w.begins(); w.meets(); const told = w.notices.length; disk.fail.add(w.own); w.stops(); await w.landed(); disk.fail.delete(w.own);
  ok(w.on() === 'B' && w.rows().length === 0 && w.notices.length === told, 'the disk refuses the rename: the link stands at B, no row, no notice', w.says());
}

console.log('⑧ THE CENSUS OF THE ONE ROAD');
{
  const lines = read(ENG).split('\n'), at = lines.map((l, i) => ({ l, n: i })).filter((x) => /\baccounts\.(?:ensureSessionPoolLink|setPoolTarget)\(/.test(x.l) && !/^\s*(?:\/\/|\*)/.test(x.l));
  const inOf = (n) => { for (let i = n; i >= 0; i--) { const m = /^(?:async )?function (\w+)\(/.exec(lines[i]); if (m) return m[1]; } return '?'; };
  const places = at.map((x) => inOf(x.n)).join();
  ok(places === 'applyCrossMove,applyCrossMove,moveLink', 'the engine writes a pool\'s link at the one road (moveLink), and at the two places of a move to another provider, whose conversation is ended and started again in the same breath', places);
  const roads = lines.filter((l) => /[^\w.]moveLink\(/.test(l) && !/^\s*(?:\/\/|\*)/.test(l) && !/^function moveLink\(/.test(l));
  ok(roads.length >= 15 && roads.every((l) => /why/.test(l)), '…and each that takes it says why', roads.length);
}
passDiskBack();
report();
