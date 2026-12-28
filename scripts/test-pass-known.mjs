#!/usr/bin/env node
// test-pass-known — row B-f8f8, steps 2 and 3 (主开发 r18183 (4) / r18220 (1) (3) (4) (7)), lane hub-loop-stalls: A POOL'S DECISION STANDS ON WHAT THE HUB
// KEEPS, AND A MOVE IS TOLD AT ITS LANDING. The engine's half (src/server/usage-pool-engine.js); the move itself is test-pool-moves.
//   ① a turn's end decides on what is kept, asks no disk on the loop, and everything that tells of the move is of the step of its landing
//   ② a kept fact that is missing, or older than two minutes: nothing is decided, the decision is owed, one a pool, and made once the files have answered
//   ③ a reading up to 30 s old chooses a member; a limit that is MET is never missed: it marks the member in the same step
//   ④ who paid, in the seconds of a move: the request, its reading and its refusal by ONE moment, when the request went out
//   ⑤ a person's message to a conversation whose link is on its way goes out behind the landing; a Stop and five seconds end that wait
//   ⑥ a continue nobody pressed goes out behind the landing
//   ⑦ the move fails: nobody is told, and the conversation stands where it stood
//   ⑨ a member taken out, the pool changed, a person's pick, a write of the hub's own, while a move is out: it is judged by where it goes, and the continue or the restart that follows it is asked once, where the link comes to
//     rest, never into a person's running turn
//   ⑩ a person holds the conversation on the account it is just leaving, or on the one it is on its way to
//   ⑪ a sign-in that failed moves the default only where that still stands on the account that failed
//   ⑫ a press of a person waits five seconds for its files, all its waits together
//   ⑬ a decision that was left owed is settled by the next one made, and by its pool's end
//   ⑧ the census: every write of a pool's link by the engine goes by the one road, but the two that are named
// Every account, sign-in, link and reading is made up; a held disk is a promise in the leg's hand.
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, read, sleep, until, quietly, ENG, diskBack, scene } from './lib/payer-world.mjs';   // the world of the who-pays suites
import { awake, engineOf, ENGINE, engText, onTheLoop, NEVER, OLD, JUST, sec } from './lib/looks-world.mjs';   // …with the hub's three keepers awake
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify;
const INPUT = 'src/server/user-input.js', MU = mutantCopies('pass-known', REPO);
const engineWith = (from, to, tag) => engineOf(anchored(engText, from, to, tag), tag.replace(/\W+/g, '-'));

// ── THE DISK: a move's rename onto a link of a scene waits in the leg's hand, or is refused
const rename = fs.promises.rename, disk = { hold: new Map(), fail: new Set(), out: new Set() };
fs.promises.rename = async function (from, to, ...a) {
  const p = String(to); if (disk.hold.has(p)) { disk.out.add(p); await disk.hold.get(p).p; disk.out.delete(p); }
  if (disk.fail.has(p)) throw Object.assign(new Error('a placed refusal'), { code: 'EIO' });
  return rename.call(this, from, to, ...a);
};
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };

// ── WHAT A MET LIMIT STILL ASKS ITS DISK ON THE LOOP: the reading's own writer looks at the file it writes over (that road leaves the loop with unit U2). Not counted at all: a module's first
// load, an account's window file (read once, then kept in memory) and the learned rates (once in ten minutes an account)
const WRITERS = /^at [^(]*\(src\/(?:usage-cache-write|rate-limit-capture)\.js/, UNCOUNTED = /^realpathSync \S+\.js$|^\w+ \.window-|^\w+ rates\.json$/;
const split = (...looks) => { const o = { left: [], writer: [] }; for (const x of looks) x.asked.forEach((a, i) => { if (!UNCOUNTED.test(a)) (WRITERS.test(x.where[i]) ? o.writer : o.left).push(`${a} ← ${x.where[i]}`); }); return o; };
const told = (word, list) => { if (list.length) console.log(`    ${word}:\n` + list.map((l) => '      ' + l).join('\n')); };   // in full: a leg's own facts are cut short

// ── THE CONVERSATION of the world: its own link names B; A is well inside its plan
/** the vendor refuses a request: B's five hours are spent */
const WALL = () => ({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', resetsAt: sec() + 7200, resets_at: sec() + 7200, overageStatus: 'rejected', isUsingOverage: false } });
async function talk({ E = ENGINE, more = {} } = {}) {
  const booked = [], sc = await awake({ E, more }), { am, eng, s, sid, P, id, own } = sc;
  const w = { ...sc, booked,
    /** a turn runs: its request went out a moment ago */
    begins: async () => { s._isStreaming = true; s._turnState = 'running'; s._turnStartedAt = s._lastRequestOutAt = Date.now(); await sleep(3); },
    meets: () => quietly(() => eng.recordRateLimitEvent(s, WALL())),
    over: () => { s._isStreaming = false; s._turnState = 'idle'; },
    /** B's reading says its five hours are spent, and the hub has read it: the next pass leaves B */
    spent: async () => { const f = path.join(sc.cacheDir, id.B + '.json'), v = JSON.parse(fs.readFileSync(f, 'utf8')); v.fiveHour.utilization = 1; v.fetchedAt = Date.now(); fs.writeFileSync(f, J(v)); await eng.usageFolder.refresh(); await sleep(3); },
    /** …and stops: the pass of its end */
    stops: () => { w.over(); return quietly(() => eng.maybePoolAutoSwitch(s, { stop: true })); },
    hold: () => { const g = gate(); disk.hold.set(own, g); return () => { disk.hold.delete(own); g.open(); }; },
    asked: () => until(() => disk.out.has(own)),
    landed: async () => { await until(() => !am.linkMoving(P, sid)); await sleep(3); },
    on: () => sc.name(path.basename(fs.readlinkSync(own))),
    rows: () => am.slotTransitions.all().filter((r) => r.sessionId === sid && r.why !== 'spawn').map((r) => `${sc.name(r.from)}>${sc.name(r.to)} ${r.why}`),
    says: () => ({ on: w.on(), rows: w.rows().join(), told: sc.notices.length }),
  };
  return w;
}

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
    const p = quietly(() => w.eng.beforeAutoResumeFire(w.sid, w.s)).then((v) => { o.answer = v; o.on = w.on(); }); await sleep(60); const before = o.answer; open(); await Promise.race([p, sleep(4000)]); await w.landed();
    return { before, after: o.answer, on: o.on };
  };
  const g = await fires(ENGINE);
  ok(g.before === 'waits' && g.after !== 'waits' && g.on === 'A', 'the gate of a timed continue, while the link is on its way: it answers behind the landing, on the account the link then names', g);
}

console.log('⑦ THE MOVE FAILS: nobody is told of one');
{
  const w = await talk(); await w.begins(); w.meets(); const told = w.notices.length; disk.fail.add(w.own); w.stops(); await w.landed(); disk.fail.delete(w.own);
  ok(w.on() === 'B' && w.rows().length === 0 && w.notices.length === told, 'the disk refuses the rename: the link stands at B, no row, no notice', w.says());
}

// ── THREE ACCOUNTS: C beside A and B, as well inside its plan as A; an armed conversation, whose continues are written down (`fired`: the account its link names then)
async function three({ E = ENGINE, hot = true, more = {} } = {}) {
  const fired = [], at = { w: null }, ar = { armIfEnabled: () => true, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, armStamp: () => 1, fireNow: (id) => { fired.push(at.w.where(id)); return true; } };
  const w = await talk({ E, more: { getAutoResume: () => ar, offerTiming: { paceMs: 1, gateWaitMs: 50, pollMs: 2 }, ...more } }), C = w.am.createSubscription({ name: 'acct-c' }).id; at.w = w;
  for (const f of ['.credentials.json']) fs.writeFileSync(path.join(w.am.subDir(C), f), fs.readFileSync(path.join(w.am.subDir(w.id.A), f), 'utf8').replaceAll(w.id.A, C), { mode: 0o600 });
  fs.writeFileSync(path.join(w.cacheDir, C + '.json'), fs.readFileSync(path.join(w.cacheDir, w.id.A + '.json'))); w.am.updatePool(w.P, { members: [w.id.A, w.id.B, C], hot });
  w.am.displayRefresh(C); await w.am.displaySettled(); await w.eng.usageFolder.refresh(); await sleep(3);
  const nm = (x) => (x === C ? 'C' : w.name(x)), on = (l) => nm(path.basename(fs.readlinkSync(l))), dflt = w.am._poolLinkDir(w.am.get(w.P));
  return Object.assign(w, { C, nm, fired, on: () => on(w.own), dflt: () => on(dflt), where: (id) => { try { return on(w.am.sessionPoolLinkPath(w.P, id)); } catch { return on(dflt); } }, all: { A: w.id.A, B: w.id.B, C }, rows: () => w.am.slotTransitions.all().filter((r) => r.sessionId === w.sid && r.why !== 'spawn').map((r) => `${nm(r.from)}>${nm(r.to)} ${r.why}`),
    goes: () => nm(w.am.linkGoesTo(w.P, w.sid)), quiet3: async () => { await w.landed(); await w.eng._poolRoundsSettled(); await sleep(3); await w.landed(); await until(() => !w.am.linkMoving(w.P)); await sleep(3); } });
}
/** …B met at its limit, the turn over, and the move to the one the pass chose is at its rename */
async function leaving(E, hot = true, more = {}) { const w = await three({ E, hot, more }), open = w.hold(); await w.begins(); w.meets(); w.stops(); await w.asked(); const to = w.goes(); return { w, open, to, other: to === 'A' ? 'C' : 'A' }; }

console.log('⑨ THE POOL IS CHANGED WHILE A MOVE IS OUT');
{
  /** a restart asked for of `sid` while `end` is not called (this world's conversations have no id to be resumed by: the restart's door says so, once an ask) */
  const restartsOf = (w, sid) => { const was = console.log; let n = 0; console.log = (...a) => { if (a.join(' ').startsWith(`[pool] restart ${w.P}/${sid}: no conversation id`)) n++; was(...a); }; return Object.assign(() => { console.log = was; return n; }, { any: () => n > 0 }); };
  const passes = (w) => { const m = w.eng._passOwed, own = m.set; let n = 0; m.set = function (...a) { n++; return own.apply(this, a); }; return () => n; };
  /** the move to the chosen one is at its rename; `how` something happens meanwhile; it lands, and everything comes to rest */
  const rests = async (E, how, hot = true) => {
    const { w, open, to, other } = await leaving(E, hot), as = (x) => String(x).replaceAll(to, 'chosen').replaceAll(other, 'other'), asked = passes(w), restarts = restartsOf(w, w.sid); let goes = null;
    if (how === 'taken out') quietly(() => { w.am.updatePool(w.P, { members: [w.id.B, w.all[other]] }); w.eng.memberRemoved(w.P, [w.all[to]]); });
    if (how === 'order') quietly(() => w.am.updatePool(w.P, { priority: [w.all[to], w.all[other]] }));
    if (how === 'pin') quietly(() => w.eng.setConversationPin(w.sid, w.all[other]));
    if (how === 'alone') quietly(() => { w.am.updatePool(w.P, { members: [w.id.B] }); w.eng.memberRemoved(w.P, [w.all[to], w.all[other]]); });
    if (how === 'unlisted') { quietly(() => w.am.updatePool(w.P, { members: [w.id.B] })); fs.rmSync(path.join(w.am.subDir(w.id.B), '.credentials.json')); w.am.displayRefresh(w.id.B); await w.am.displaySettled(); }   // …and the one it lists is signed out: nobody can take the conversation over
    if (how === 'written') quietly(() => w.am.ensureSessionPoolLink(w.P, w.sid, w.all[other], { why: 'pin' }));
    goes = w.goes(); open(); await w.landed(); await w.quiet3(); await until(() => w.fired.length > 0 || restarts.any(), E === ENGINE && how !== 'alone' && how !== 'unlisted' ? 400 : 12); await sleep(20);   // …a second one would come in that while: the queue's pace is 1 ms here
    return { goes: as(goes), on: as(w.on()), rows: w.rows().map(as), fired: w.fired.map(as), restarts: restarts(), asked: asked(), owed: w.eng._passOwed.size };
  };
  const g = await rests(ENGINE, 'taken out');
  ok(g.goes === 'other' && g.on === 'other' && J(g.rows) === J(['B>chosen per-session-switch', 'chosen>other removed-from-pool']), 'the member it is on its way to is taken out of the pool: in that very step it is sent on to the third', g);
  ok(J(g.fired) === J(['other']), '…its limit is what it was moved for: the continue it waits for is offered once, where its link comes to rest', g);
  const x = await rests(engineWith('if (linkMoves(poolId, sid) && !removed.has(goes)) continue;', 'if (linkMoves(poolId, sid)) continue;', 'a removal passes over what moves'), 'taken out');
  ok(x.goes === 'chosen', 'RED CONTROL (what moves is passed over): it goes on, onto the member that was taken out', x);
  const p = await rests(ENGINE, 'pin');
  ok(p.on === 'other' && J(p.rows) === J(['B>chosen per-session-switch', 'chosen>other pin']) && J(p.fired) === J(['other']), 'a person picks the third meanwhile: the continue goes out once, on the account the person picked', p);
  const q = await rests(engineWith(/\n  if \(linkMoves\(poolId, sid\)\) \{ console\.log\([^\n]*said, then, true\)\); \}/.exec(engText)[0], '', 'what follows a move does not wait'), 'pin');
  ok(J(q.fired) === J(['chosen']), 'RED CONTROL (it does not wait for the last of its moves): it is offered on the one the conversation is just leaving', q);
  const c = await rests(ENGINE, 'order'), n = await rests(ENGINE, 'nothing'), dropped = engineWith('return behindPass(passOut(poolId), () => atRest(poolId, sid, null, says, then, true)); }', 'return; }', 'an edited pool drops what follows'), y = await rests(dropped, 'order');
  ok(c.on === 'chosen' && c.rows.length === 1 && c.asked === 1 && c.owed === 0 && J(c.fired) === J(['chosen']), 'a person changes the pool\'s order meanwhile: the landing is written down as it is, the pool is asked anew on what it says now, and then the continue is offered', c);
  ok(n.on === 'chosen' && J(n.fired) === J(['chosen']) && n.asked === 0, 'CONTROL (nothing changed): the armed conversation gets its continue at the landing, and nothing is asked anew', n);
  ok(y.fired.length === 0, 'RED CONTROL (an edited pool drops what follows, as it was): the conversation waits for the hour its limit ends, and nobody asks for it', y);
  const z = await rests(engineWith('  if (says !== said) { owePass(', '  if (false) { owePass(', 'nobody asks what the pool says now'), 'order');
  ok(z.asked === 0, 'RED CONTROL (the landing asks nothing): what follows stands on a decision the pool no longer says', z);
  const k = await rests(ENGINE, 'order', false), kn = await rests(ENGINE, 'nothing', false), ky = await rests(dropped, 'order', false);
  ok(k.on === 'chosen' && k.restarts === 1 && kn.restarts === 1, 'a pool that cannot switch a running conversation in place: its restart is asked once all the same, changed or not', { changed: k, not: kn });
  ok(ky.restarts === 0, 'RED CONTROL (dropped, as it was): its process stays with the account that is at its limit, and nobody asks for the restart', ky);
  const a = await rests(ENGINE, 'alone');
  ok(a.fired.length === 0 && a.restarts === 0, 'every other member is taken out meanwhile: no continue is offered on an account the pool lists no more', a);
  const LISTED = ['if (on && (!listed || listed.includes(on))) then(on, late);', 'if (on) then(on, late);', 'nobody asks whether the pool lists it'];
  const u = await rests(ENGINE, 'unlisted'), ux = await rests(engineWith(...LISTED), 'unlisted');
  ok(u.on === 'chosen' && u.fired.length === 0, 'its account is taken out, and the one the pool still lists is signed out: nobody can take it over, its link stands there, and no continue goes out on it', u);
  ok(J(ux.fired) === J(['chosen']), 'RED CONTROL (nobody asks what the pool lists): the continue is billed to an account that was taken out', ux);
  // the hub writes the link itself while the move is out: the move is told to nobody, and what it was made for is still due
  const TAKEN = ["if (how === 'superseded') atRest(poolId, sid, null, said, then, true);", '', 'a move that was taken over is over'];
  const t = await rests(ENGINE, 'written'), tx = await rests(engineWith(...TAKEN), 'written'), tc = await rests(ENGINE, 'written', false);
  ok(t.on === 'other' && t.rows.every((r) => !/per-session-switch/.test(r)) && J(t.fired) === J(['other']) && tc.restarts === 1, 'the hub writes the link in a step of its own while the move is out: no row tells of the move, and the continue (in a pool that cannot switch in place, the restart) comes once, where the link stands', { hot: t, not: tc });
  ok(tx.on === 'other' && tx.fired.length === 0, 'RED CONTROL (what followed it is dropped with it): the conversation waits for the hour its limit ends', tx);
}
{
  // the pool's default, and a conversation that follows it: its move is at its rename while the pool is changed
  const follows = async (E, hot, change = true) => {
    const w = await three({ E, hot }), f = await scene('default', { w: w.W }), link = f.dflt, g = gate(); w.sessions.delete(w.sid); quietly(() => w.am.setPoolTarget(w.P, w.id.B)); await sleep(3);
    disk.hold.set(link, g); Object.assign(f.s, { _isStreaming: true, _turnState: 'running', _turnStartedAt: Date.now(), _lastRequestOutAt: Date.now() }); await sleep(3); quietly(() => w.eng.recordRateLimitEvent(f.s, WALL())); Object.assign(f.s, { _isStreaming: false, _turnState: 'idle' }); quietly(() => w.eng.maybePoolAutoSwitch(f.s, { stop: true })); await until(() => disk.out.has(link));
    const to = w.nm(w.am.linkGoesTo(w.P)), other = to === 'A' ? 'C' : 'A', was = console.log; let restarts = 0; console.log = (...a) => { if (a.join(' ').startsWith(`[pool] restart ${w.P}/${f.sid}: no conversation id`)) restarts++; was(...a); };
    if (change === true) quietly(() => w.am.updatePool(w.P, { priority: [w.all[to], w.all[other]] })); if (change === 'hot') quietly(() => w.am.updatePool(w.P, { hot: true })); if (change === 'written') quietly(() => w.am.setPoolTarget(w.P, w.all[other])); disk.hold.delete(link); g.open(); await until(() => !w.am.linkMoving(w.P)); await sleep(3); await w.eng._poolRoundsSettled(); const word = (m) => (m === to ? 'there' : m === other ? 'other' : m); await until(() => w.fired.length > 0 || restarts > 0, E === ENGINE ? 400 : 12); await sleep(20); console.log = was;
    return { on: word(w.dflt()) === (change === 'written' ? 'other' : 'there'), fired: w.fired.map(word), restarts };
  };
  const g = await follows(ENGINE, true), c = await follows(ENGINE, false), n = await follows(ENGINE, false, false), x = await follows(engineWith('return behindPass(passOut(poolId), () => atRest(poolId, sid, null, says, then, true)); }', 'return; }', 'an edited pool drops what follows'), false);
  ok(g.on && J(g.fired) === J(['there']), 'the pool\'s default is on its way while a person changes the pool: whoever follows it and waits is offered its continue behind the pass that is asked anew', g);
  ok(c.on && c.restarts === 1 && n.restarts === 1, '…and in a pool that cannot switch in place its restart is asked once, changed or not', { changed: c, not: n });
  ok(x.on && x.restarts === 0, 'RED CONTROL (dropped, as it was): the default has moved, and the conversation\'s process stays with the account at its limit', x);
  const h = await follows(ENGINE, false, 'hot'), hx = await follows(engineWith('if (!switchesHot(poolId)) { if (list.length)', 'if (!hot) { if (list.length)', 'as the pool switched when it was decided'), false, 'hot');
  ok(h.on && h.restarts === 0 && J(h.fired) === J(['there']), 'a person sets the pool to switch in place while the default is out: nobody is restarted, the continue is offered', h);
  ok(hx.restarts === 1 && hx.fired.length === 0, 'RED CONTROL (as it was when the move was decided): the conversation is ended and started again in a pool that does not do that', hx);
  const t = await follows(ENGINE, true, 'written'), tx = await follows(engineWith("if (how === 'superseded') atRest(poolId, sid, null, said, then, true);", '', 'a move that was taken over is over'), true, 'written');
  ok(t.on && J(t.fired) === J(['other']), 'a person moves the default elsewhere while it is out: whoever follows it and waits is offered its continue there', t); ok(tx.on && tx.fired.length === 0, 'RED CONTROL (dropped with the move): nobody asks for it', tx);
}
{
  // a pool that cannot switch in place; it was edited while the move was out, so the restart waits for its pass; meanwhile a person's message runs
  const writes = async (E) => {
    const { w, open, to, other } = await leaving(E, false), was = console.log, during = [], after = []; let kept = 0; quietly(() => w.am.updatePool(w.P, { priority: [w.all[to], w.all[other]] })); await w.begins();
    console.log = (...a) => { const l = a.join(' '); if (l.startsWith(`[pool] restart ${w.P}/${w.sid}: `)) { if (/ a turn runs /.test(l)) kept++; else (w.s._isStreaming ? during : after).push(l); } was(...a); };
    open(); await w.landed(); await w.quiet3(); await sleep(20); const runs = { during: during.length, kept }; w.over(); w.eng.maybePoolAutoSwitch(w.s, { stop: true }); await w.quiet3(); await until(() => after.length > 0, E === ENGINE ? 400 : 12); console.log = was; return { ...runs, after: after.length };
  };
  const g = await writes(ENGINE), x = await writes(engineWith('const inTurn = late ? list.filter(', 'const inTurn = false ? list.filter(', 'nobody asks whether a turn runs'));
  ok(J(g) === J({ during: 0, kept: 1, after: 1 }), 'a person\'s message runs when the restart that waited for the pool\'s own pass comes: that turn is not cut, the restart is asked when it is over', g);
  ok(x.during > 0, 'RED CONTROL (it is asked all the same): the answer the person waits for is cut', x);
}
{
  // who paid: the log of the conversations' accounts says the instant of the rename, as the slot record does
  const log = async (E) => { const at = []; const { w, open } = await leaving(E, true, { recordUsageAttribution: (m, o) => { at.push(o && o.at); } }); await sleep(3); open(); await w.landed(); const row = w.am.slotTransitions.all().filter((r) => r.sessionId === w.sid && r.why !== 'spawn').pop(); return { said: at.length, same: at.length > 0 && at.every((t) => t === row.at) }; };
  const g = await log(ENGINE), x = await log(engineWith('accountId: poolId }, { at }); } catch { }\n        const toName', 'accountId: poolId }); } catch { }\n        const toName', 'the instant is not handed on'));
  ok(g.same, 'the cost\'s own log is told the instant of the rename, the one the record says', g); ok(x.said > 0 && !x.same, 'RED CONTROL (it is not handed on): the log says when the hub heard of it', x);
  const wrote = [], sid = 'sess-made-up', UA = require(path.join(REPO, 'src/server/usage-attribution.js')).create({ activeSessions: new Map(), accounts: { get: () => null, held: () => null }, usageHistory: { recordAttribution: (r) => { wrote.push(r.ts); } } }), from = Date.now();
  UA.recordUsageAttribution({ claudeSessionId: sid, accountId: 'sub-one' }, { at: 1234 }); UA.recordUsageAttribution({ claudeSessionId: sid, accountId: 'sub-two' });
  ok(wrote[0] === 1234 && wrote[1] >= from, '…and writes that one down; told none, its own', wrote);
  // the hub wrote a line of its own between the rename and the landing: by its time the older one would stand for good
  const UA_REL = 'src/server/usage-attribution.js', later = (Mod) => { const rows = [], U = Mod.create({ activeSessions: new Map(), accounts: { get: () => null, held: () => null }, usageHistory: { recordAttribution: (r) => { rows.push(r); } } }), renamed = Date.now() - 5000; U.recordUsageAttribution({ claudeSessionId: sid + '-2', accountId: 'sub-old' }); U.recordUsageAttribution({ claudeSessionId: sid + '-2', accountId: 'sub-new' }, { at: renamed }); return [...rows].sort((a, b) => a.ts - b.ts).pop().acct; };
  const last = later(require(path.join(REPO, UA_REL))), old = later(MU.load(UA_REL, anchored(read(UA_REL), 'Math.max(at, was ? was.ts + 1 : 0)', 'at', 'the rename alone'), 'the-rename-alone'));
  ok(last === 'sub-new', 'a line was written between the rename and its landing: the landing\'s stands behind it, so the conversation\'s account is the one it moved to', last); ok(old === 'sub-old', 'RED CONTROL (dated by the rename alone): by time the older account stays in force, for good', old);
}

console.log('⑩ A PERSON HOLDS THE CONVERSATION WHILE ITS LINK MOVES');
{
  const holds = async (E, m) => { const w = await talk({ E }), open = w.hold(); quietly(() => w.am.updatePool(w.P, { hot: true })); w.am.moveLink(w.P, w.sid, w.id.A, { why: 'per-session-switch' }); await w.asked(); const r = quietly(() => w.eng.setConversationPin(w.sid, w.id[m])), then = { placed: r.placed, pending: !!r.pending }; open(); await quietly(() => w.eng.whenMoved(r)); await w.landed(); return { then, placed: r.placed, on: w.on(), rows: w.rows() }; };
  const g = await holds(ENGINE, 'B'), a = await holds(ENGINE, 'A');
  ok(J(g) === J({ then: { placed: false, pending: true }, placed: true, on: 'B', rows: ['B>A per-session-switch', 'A>B pin'] }), 'on the account it is just leaving: never «already there», the link comes back behind the move, and «placed» is said then', g);
  ok(J(a) === J({ then: { placed: false, pending: true }, placed: true, on: 'A', rows: ['B>A per-session-switch'] }), 'on the one it is on its way to: «placed» is said where that lands, and it is one move', a);
  const x = await holds(engineOf(anchored(anchored(engText, 'current = goesTo(poolId, sid) || servedMemberOf(s && s._webuiId', 'current = servedMemberOf(s && s._webuiId', 'where it goes'), '(payerUnknownNow(s) || moves)) d.to', 'payerUnknownNow(s)) d.to', 'what moves'), 'held-by-the-link'), 'B');
  ok(x.then.placed && x.on === 'A', 'RED CONTROL (judged by what the link still says): «placed» at once, and the older move takes the conversation away', x);
}

console.log('⑪ A SIGN-IN FAILED, AND THE DEFAULT WAS MOVED MEANWHILE');
{
  const fails = async (E, meanwhile = true) => { const w = await three({ E }); quietly(() => w.am.setPoolTarget(w.P, w.id.B)); await sleep(3); const open = w.hold(); await w.begins(); quietly(() => w.eng.notePoolAuthFailure(w.s, w.sid, { status: 403, message: 'API Error: 403 permission_error' })); await w.asked(); const to = w.goes(), other = to === 'A' ? 'C' : 'A'; if (meanwhile) quietly(() => w.am.setPoolTarget(w.P, w.all[other])); open(); await w.landed(); await until(() => !w.am.linkMoving(w.P)); await sleep(3); return { on: w.on() === to, dflt: w.dflt() === other ? 'where the person put it' : w.dflt() === to ? 'with the conversation' : w.dflt() }; };
  const g = await fails(ENGINE), c = await fails(ENGINE, false), x = await fails(engineWith("      if (defaultMoved && hasOwnLink) defaultMoved =", "      if (false) defaultMoved =", 'the default is not looked at again'));
  ok(g.on && g.dflt === 'where the person put it', 'the conversation leaves the account whose sign-in failed; the default, which a person moved while that was out, stays', g);
  ok(c.on && c.dflt === 'with the conversation', 'CONTROL (nobody moved it): the default leaves that account behind the conversation', c);
  ok(x.dflt === 'with the conversation', 'RED CONTROL (it is not asked again): the person\'s choice is written over', x);
  // the default lands a while behind the conversation's own link: the cost's log is told of the link's rename
  const dated = async (E) => { const at = [], w = await three({ E, more: { recordUsageAttribution: (m, o) => { at.push(o && o.at); } } }), g = gate(), dflt = w.am._poolLinkDir(w.am.get(w.P)); quietly(() => w.am.setPoolTarget(w.P, w.id.B)); await sleep(3); await w.begins(); disk.hold.set(dflt, g); quietly(() => w.eng.notePoolAuthFailure(w.s, w.sid, { status: 403, message: 'API Error: 403 permission_error' })); await until(() => disk.out.has(dflt)); const t0 = Date.now(); await until(() => Date.now() > t0 + 2); disk.hold.delete(dflt); g.open(); await until(() => !w.am.linkMoving(w.P)); await sleep(3); const row = w.am.slotTransitions.all().filter((r) => r.sessionId === w.sid && r.why === 'auth-failure').pop(); return { said: at.length, same: !!row && at.length > 0 && at.every((t) => t === row.at) }; };
  const a = await dated(ENGINE), b = await dated(engineWith('landed: (y) => moved(x || y), failed })', 'landed: moved, failed })', 'the default says when')); ok(a.same, 'the default lands behind the conversation\'s own link: the cost\'s log is told the instant of its own link\'s rename', a); ok(b.said > 0 && !b.same, 'RED CONTROL (the default\'s): what the program asked for between the two is booked on the account it had left', b);
  // a conversation that follows the default fails on B while the default is on its way to A: the notice says where it lands
  const says = async (E) => { const w = await three({ E }), f = await scene('default', { w: w.W }), g = gate(); quietly(() => w.am.setPoolTarget(w.P, w.id.B)); await sleep(3); disk.hold.set(f.dflt, g); w.am.moveLink(w.P, null, w.id.A, { why: 'pool-switch' }); await until(() => disk.out.has(f.dflt)); const told = w.notices.length; quietly(() => w.eng.notePoolAuthFailure(f.s, f.sid, { status: 403, message: 'API Error: 403 permission_error' })); const words = w.notices.slice(told).join(' '); disk.hold.delete(f.dflt); g.open(); await until(() => !w.am.linkMoving(w.P)); return { words, on: w.dflt() }; };
  const s = await says(ENGINE), t = await says(engineWith('defaultMoved ? to : goesTo(poolId) || linkId;', 'defaultMoved ? to : linkId;', 'where the link still points'));
  ok(/acct-b/.test(s.words) && /acct-a/.test(s.words) && s.on === 'A', 'one that follows the default fails on the account the default is just leaving: its notice names the account it lands on', s);
  ok(t.words.length > 0 && !/acct-a/.test(t.words), 'RED CONTROL (it names what the link still says): «moved» onto the account that failed', t);
}

console.log('⑫ ONE PRESS, FIVE SECONDS');
{
  const FIFTY = ['const PRESS_WAITS_MS = 5e3;', 'const PRESS_WAITS_MS = 50;', 'fifty milliseconds'];
  /** what `fn` answers, and how long each of its waits was allowed to be */
  const timed = async (fn) => {
    const waits = [], real = global.setTimeout; global.setTimeout = Object.assign(function (f, ms, ...a) { if (/ withinMs /.test(new Error().stack)) waits.push(ms); return real.call(this, f, ms, ...a); }, real);
    let value; try { value = await quietly(fn); } finally { global.setTimeout = real; } return { value, waits: waits.map((ms) => (ms === 50 ? 'whole' : ms < 5 ? 'none left' : ms)) };
  };
  const presses = async (E) => {
    const w = await talk({ E }), open = w.hold(); w.am.moveLink(w.P, w.sid, w.id.A, { why: 'per-session-switch' }); await w.asked();
    const { value, waits } = await timed(() => w.eng.beforeAutoResumeFire(w.sid, w.s, { personAsked: true })); open(); await w.landed(); return { goes: value, waits };
  };
  const g = await presses(engineWith(...FIFTY)), x = await presses(engineOf(anchored(anchored(engText, ...FIFTY), 'finally { left = Math.max(0, left - (performance.now() - at)); }', 'finally { }', 'nothing is taken off'), 'each-wait-its-own'));
  ok(g.goes === true && g.waits.length >= 2 && g.waits[0] === 'whole' && g.waits.slice(1).every((v) => v === 'none left'), 'a person presses Continue while the link moves over a disk that does not answer: the first wait takes the whole allowance, those behind it have none, and it goes', g);
  ok(x.waits.length >= 2 && x.waits.every((v) => v === 'whole'), 'RED CONTROL (each wait its own five seconds): the person waits for every one of them', x);
  // one press for the whole pool, two conversations, a disk that does not answer
  const all = async (E) => {
    const w = await talk({ E }), two = await scene('own', { w: w.W }), g = gate(); quietly(() => w.am.updatePool(w.P, { hot: true })); for (const p of [w.own, two.own]) disk.hold.set(p, g);
    const { value, waits } = await timed(() => w.eng.pinAll(w.P, w.id.A)); for (const p of [w.own, two.own]) disk.hold.delete(p); g.open(); await until(() => !w.am.linkMoving(w.P, two.sid)); await w.landed(); return { waits, not: value.waits, moving: value.moving, now: value.now, told: w.notices.join(' '), on: [w.on(), w.name(path.basename(fs.readlinkSync(two.own)))].join() };
  };
  const m = await all(engineWith(...FIFTY)), o = await all(engineOf(anchored(anchored(engText, ...FIFTY), 'await whenMoved(r, waited);', 'await whenMoved(r);', 'one after another'), 'five-seconds-a-conversation'));
  ok(J(m.waits) === J(['whole', 'none left']) && J(m.not) === '{}' && m.moving === 2 && m.now === 0 && m.on === 'A,A' && /2 are still on their way there\./.test(m.told) && !/wait until/.test(m.told), '«Pin all» over such a disk: one allowance for them all; the answer and the notice say of both that they are still on their way, never that they wait for the account, and both land', m);
  ok(J(o.waits) === J(['whole', 'whole']), 'RED CONTROL (each conversation its own): five seconds a conversation', o);
}

console.log('⑬ WHAT WAS LEFT OWED IS SETTLED');
{
  const LEFT = ['setImmediate(() => poolRound(() => payPass(poolId)).then(', 'setImmediate(() => Promise.resolve({ ran: false }).then(', 'its files never answer'], owedOf = async (E) => { const w = await talk({ E }); await w.spent(); await w.begins(); w.quiet.set('link', NEVER); const how = await w.stops(); return { w, how, still: w.eng._passOwed.get(w.P).done }; }, ends = (p) => Promise.race([p, sleep(60).then(() => 'never')]);
  const next = async (E) => { const { w, how, still } = await owedOf(E); w.quiet.delete('link'); await w.begins(); const p = w.stops(); await w.landed(); return { how, again: !!p, on: w.on(), still: await ends(still), left: w.eng._passOwed.size }; };
  const g = await next(engineWith(...LEFT)), x = await next(engineOf(anchored(anchored(engText, ...LEFT), ' else passMade(poolId, only);', '', 'nobody settles it'), 'owed-for-good'));
  ok(g.how === false && !g.again && g.on === 'A' && g.still === true && g.left === 0, 'a decision whose files never answered is left out; the next turn\'s end is decided in its step, and with it what was owed: whoever waited hears it', g);
  ok(x.again && x.still === 'never' && x.left === 1, 'RED CONTROL (nobody settles it): the turn that was decided waits for the one that is owed', x);
  const gone = async (E) => { const { w, still } = await owedOf(E); quietly(() => w.am.remove(w.P)); await quietly(() => w.eng._poolPass()); return { still: await ends(still), left: w.eng._passOwed.size }; };
  const p = await gone(engineWith(...LEFT)), y = await gone(engineOf(anchored(anchored(engText, ...LEFT), "    if (swept.ran) for (const id of [..._passOwed.keys()])", '    if (false) for (const id of [..._passOwed.keys()])', 'a pool that is gone'), 'owed-of-nobody'));
  ok(p.still === true && p.left === 0, 'its pool is gone: the next round of thirty seconds settles it', p); ok(y.still === 'never' && y.left === 1, 'RED CONTROL (it asks for the pools there are): whoever waited waits for good', y);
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
fs.promises.rename = rename; diskBack();
report();
