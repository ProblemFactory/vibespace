#!/usr/bin/env node
// test-bound-move-goes-on.mjs — A CONVERSATION ITS POOL MOVED AT A LIMIT GOES ON BY ITSELF (Antigravity; the owner's word of 2026-12-22,
// 主开发 r15151 / r15169 / r15180, lane bl-scratch): THE ENGINE AND THE CORE. It starts a BILLED turn nobody typed, so every leg asks two things: was
// exactly one continue sent, and where none was sent, was the move's own line said («nothing was sent»).
// THE RIG is scripts/lib/bound-move-world.mjs, all in this process, nothing spawned. The doors the conversation comes back by are the other half of these
// legs, numbered with them: scripts/test-bound-move-doors.mjs (⑥ ⑦ ⑧ ⑪ ⑮).
//   ① the verdict (PURE): what a continue needs, each part taken away in turn
//   ② the proof: the stopped message is in the conversation's transcript where it landed: yes, no, not read
//   ③ the pool's own move with a page open: one continue, counted once; every reason that sends none, each said by its own word
//   ④ the restarted run: a start without the key, on another account, already at work, stopped; a person who comes first; a send that is refused
//   ⑤ the hourly cap; two conversations at once
//   ⑨ the core: the wait is in memory only, never due on the clock, armed for no other occasion
//   ⑩ a turn that met its pool's wall is no proof of work for the breaker
//   ⑫ the line and the continue are never both said: a run named twice (the real reader), the line marked at the delivery's reply
//   ⑬ the doors a queued continue is asked again at: a Stop, a move in progress, a reading of the account filed meanwhile
//   ⑯ the spend ledger's write not landed yet (B-574d, 主开发 r15568 (1), r16751): the continue waits for it, and the line is said only once it does not —
//      its bound over, a person's message, the conversation ended, the hub told to stop; and the pool's MOVE held for that write: it still goes on by itself
//   ⑭ the next account meets its limit too: one move and one continue a stop, and never back to an account it left
// Run: node scripts/test-bound-move-goes-on.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { ledgerHold } from './lib/ledger-hold.mjs';
import { REPO, J, say, cry, legTimes, read, need, QM, UW, ENG, ENG_REL, AR, AR_REL, tick, until, G, NOW, LINE, CID, step, world, told, underWay, moved, facts, one, none } from './lib/bound-move-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
const { ok, report } = checker({ log: say, err: cry });
const M = mutantCopies('goes-on', REPO);
const APA = need('src/account-pool-auto.js'), BF_REL = 'src/agy-backfill.js', BF = need(BF_REL);
const arBy = (from, to, tag) => M.load(AR_REL, anchored(read(AR_REL), from, to, tag), tag);
const engText = read(ENG_REL);
const engBy = (from, to, tag) => M.load(ENG_REL, anchored(engText, from, to, tag), tag);

say('— ① THE VERDICT');
{
  const T = Date.now(), BASE = { enabled: true, moved: true, live: true, stop: { at: T, since: T - 60e3, failed: true, person: false }, openedAt: T - 60e3 };
  const v = (mod, o) => mod.boundContinueVerdict({ ...BASE, ...o });
  ok(v(APA, {}).go === true, 'the move landed, the switch is on, the limit ended the turn in the error, nobody stopped it, no later turn: it goes on', v(APA, {}));
  const LESS = [['the move did not happen', { moved: false }, 'not-moved'], ['the move ended no running CLI', { live: false }, 'not-moved'], ['the switch is off', { enabled: false }, 'switched-off'], ['the stop is not known', { stop: null }, 'stop-not-known'],
    ['the turn\'s start is not known', { stop: { ...BASE.stop, since: null } }, 'stop-not-known'], ['a person pressed Stop in that turn', { stop: { ...BASE.stop, person: true } }, 'person-stop'], ['the turn did not end in the error', { stop: { ...BASE.stop, failed: false } }, 'not-stopped-by-it'], ['a turn began after the stop', { openedAt: T + 1 }, 'later-turn']];
  for (const [name, o, why] of LESS) ok(v(APA, o).go === false && v(APA, o).why === why, `${name}: no continue (${why})`, v(APA, o));
  ok(APA.boundContinueVerdict().go === false, 'nothing known: no continue');
  const src = read('src/account-pool-auto.js');
  const LINES = { 'not-moved': "  if (moved !== true || live !== true) return no('not-moved');\n", 'switched-off': "  if (enabled !== true) return no('switched-off');\n", 'stop-not-known': "  if (!stop || !(Number(stop.at) > 0) || !(Number(stop.since) > 0)) return no('stop-not-known');\n",
    'person-stop': "  if (stop.person === true) return no('person-stop');\n", 'not-stopped-by-it': "  if (stop.failed !== true) return no('not-stopped-by-it');\n", 'later-turn': "  if (Number(openedAt) > Number(stop.at)) return no('later-turn');\n" };
  for (const [why, line] of Object.entries(LINES)) {
    const [name, o] = LESS.filter((x) => x[2] === why).pop(), R = M.load('src/account-pool-auto.js', anchored(src, line, '', why), 'verdict-' + why);
    ok(v(R, o).go === true, `RED, a verdict without that line (${why}): ${name}, and it goes on`, v(R, o));
  }
}

say('— ② THE PROOF: the stopped message is in the conversation\'s own transcript, where it landed');
{
  const w = world(), at = Date.now() - 60e3, NUDGE = '<vibespace-reminder>still running</vibespace-reminder>';
  const asks = async (lines, { account = w.LAND, since = at, mod = BF, on = w.LAND } = {}) => { const id = CID(); if (lines) w.transcript(id, on, lines); return mod.stopReached({ id, accountId: account, since }, { dataDir: w.dataDir }); };
  const OLD = step(0, 'USER_INPUT', at - 600e3, 'earlier'), HIT = step(1, 'USER_INPUT', at, 'the stopped message');
  ok(await asks([OLD, HIT]) === true, 'the last thing it was asked is the stopped turn\'s (its instant kept in whole seconds, just before the turn\'s own): yes');
  ok(await asks([OLD, step(1, 'PLANNER_RESPONSE', at + 1000, 'words')]) === false, 'the last thing it was asked is older than that turn: no');
  ok(await asks([OLD, step(1, 'USER_INPUT', at + 5000, NUDGE)]) === false, 'agy\'s own stop-time reminder is not a message of the conversation: no');
  ok(await asks(null) === null && await asks([OLD, HIT], { on: w.LEFT }) === null, 'no transcript there, or only in the account it left: not read');
  ok(await asks([step(0, 'PLANNER_RESPONSE', at + 1000, 'words')]) === null && await asks([OLD, HIT], { since: 0 }) === null, 'nothing asked in it, or a turn whose start is not known: not read');
  const big = [step(0, 'USER_INPUT', at, 'the stopped message'), ...Array.from({ length: 9 }, (x, i) => step(i + 1, 'GENERIC', at + 1000, 'x'.repeat(1024 * 1024)))];
  ok(await asks(big) === null, 'the question lies before the part that is read (the last 8 MB): not read, so nothing is sent');
  const blind = M.load(BF_REL, anchored(read(BF_REL), '  return at == null ? null : at >= Math.floor(Number(since) / 1000) * 1000;', '  return at == null ? null : true;', 'any question will do'), 'proof-blind');
  ok(await asks([OLD], { mod: blind }) === true && await asks([OLD]) === false, 'RED, a proof that takes any question: an older one passes');
}

say('— ③ THE POOL\'S OWN MOVE, A PAGE OPEN');
{
  const g = await moved(), s0 = g.w.sent[0] || {};
  ok(!!g.msg && g.msg.moved === true && g.msg.restartOn === g.w.LAND && /^[0-9a-f]{24}$/.test(String(g.key)), 'the page is told where it stands and that it goes on: a key of its own', g.msg);
  ok(one(g), 'the restarted conversation is sent ONE continue; the line «nothing was sent» is not said', facts(g));
  ok(J(g.w.charged) === J(['pool-restart on Home', 'auto-resume on Home']), 'counted once by the hourly limit, on the account it landed on, beside the move\'s own', g.w.charged);
  ok(/Home/.test(String(s0.note)) && !g.w.told.length, 'its card names the account; no second notice', { note: s0.note, told: g.w.told });
  const again = g.w.conv({ cid: g.c.cid, account: g.w.LAND, _goOnKey: g.key });
  g.w.eng.feedOwedLine(again.s); await tick(60);
  ok(g.w.sent.length === 1 && g.w.said.length === 0, 'a second start that brings the same key: nothing more', facts(g));
  const whole = await moved({ turn: { turnEnd: true }, restart: false });
  ok(await until(() => !!told(whole.c), 3000) && !!told(whole.c).goesOn, 'the same through the turn\'s own end (noteTurnEnd)', whole.w.journal.slice(-3));

  const NO = [['the switch is off (the default)', { first: { on: null } }, 'switched-off'], ['a person pressed Stop in the stopped turn', { turn: { person: true } }, 'person-stop'], ['the turn did not end in the error', { turn: { ended: 'end_turn' } }, 'not-stopped-by-it'],
    ['the stopped message is not in the transcript', { turn: { asked: null } }, 'not-in-its-transcript'], ['the transcript is not there', { turn: { kept: false } }, 'transcript-not-read']];
  for (const [name, o, why] of NO) {
    const x = await moved(o);
    ok(!!x.msg && x.msg.moved === true && x.key === null && none(x) && x.w.why(why), `${name}: moved, nothing sent, the line said (${why})`, { ...facts(x), journal: x.w.journal.slice(-4) });
  }
  const w = world(), c = w.conv(); w.answer = () => ({ ok: false, code: 'refused', live: true, restartOn: w.LEFT, parts: [] });
  const d = w.walled(c); if (d && d.done) await d.done;
  ok(!!told(c) && told(c).moved === false && !told(c).goesOn && w.items.length === 1, 'a move that was taken back owes nothing: the page starts it where it stands, the card is filed', { msg: told(c), items: w.items.length });
  const noProof = engBy("    why = reached === true ? null : reached === false ? 'not-in-its-transcript' : 'transcript-not-read';", '    why = null;', 'no-proof');
  const r = await moved({ eng: noProof, turn: { asked: null } });
  ok(one(r), 'RED, an engine that skips the proof: a continue is sent for a message the conversation does not hold', facts(r));
  // a read that never answers (a folder on a slow disk): the move's word to the page waits for it five seconds at most, then goes without a continue. `ms` = how long this leg looks, from the read's own start
  const silent = async (EM, ms) => { const kept = BF.stopReached, asked = new Promise((go) => { BF.stopReached = () => { go(); return new Promise(() => { }); }; }); try { return await Promise.race([moved({ eng: EM }), asked.then(() => tick(ms)).then(() => null)]); } finally { BF.stopReached = kept; } };
  const b = await silent(engBy('GO_ON_PROOF_MS = 5000', 'GO_ON_PROOF_MS = 40', 'proof-bound'), 1500);   // the bound itself, in this leg's own time
  ok(!!b && !!b.msg && b.key === null && none(b) && b.w.why('transcript-not-read'), 'a read of the transcript that never answers: the page is told at the bound, nothing sent, the line said', b && facts(b));
  ok(await silent(engBy('done(null), GO_ON_PROOF_MS)', 'done(null), 3600e3)', 'proof-unbound'), 200) === null, 'RED, a proof waited for without its bound: five times as long after the read began, the page is told nothing');
}

say('— ④ THE RESTARTED RUN, AND A PERSON WHO COMES FIRST');
{
  const RUNS = [['a person\'s own Resume (no key)', { run: { _goOnKey: null } }, 'another start of it came first'], ['another key', { run: { _goOnKey: 'f'.repeat(24) } }, 'another start of it came first'], ['it came back on another account', { run: { account: null } }, 'it runs on another account'],
    ['a turn of its own is running', { run: { _isStreaming: true } }, 'a turn of its own began'], ['a person pressed Stop in it', { run: { _turnPersonStop: true } }, 'a person pressed Stop']];
  for (const [name, o, why] of RUNS) {
    const x = await moved(o);
    ok(!!x.key && none(x) && x.w.unasked(why), `${name}: nothing sent, the line said`, { ...facts(x), journal: x.w.journal.slice(-3) });
  }
  // the run's own three facts, asked before anything is queued: a copy that asks none of them hands each case to the queue's looks
  const unlooked = engBy("\n    : String(session._accountId || '') !== g.to ? 'it runs on another account'\n      : session._isStreaming || session._turnOpenedAt ? 'a turn of its own began'\n        : session._turnPersonStop === true ? 'a person pressed Stop' : null;", ' : null;', 'run-unlooked');
  for (const [name, o, why] of RUNS.slice(2)) {
    const x = await moved({ eng: unlooked, ...o });
    ok(!!x.key && !x.w.unasked(why), `RED, a take that does not look at the run: ${name}, and its continue is queued all the same`, { ...facts(x), journal: x.w.journal.slice(-3) });
  }
  const typed = await moved({ then: (w, r) => { r.s._isStreaming = true; } });
  ok(none(typed), 'a person\'s message goes out while the continue is being judged: it takes its place', facts(typed));
  const off = await moved({ then: (w, r) => { w.ar.setEnabled(r.id, false); } });
  ok(none(off), 'the switch is turned off at that moment: nothing sent', facts(off));
  const anyStart = engBy("!session._goOnKey || session._goOnKey !== g.key ? 'another start of it came first'", "false ? ''", 'any-start');
  const r = await moved({ eng: anyStart, run: { _goOnKey: null } });
  ok(r.w.sent.length === 1, 'RED, an engine that asks no key: a person\'s own Resume gets a billed continue', facts(r));
  const MIN = 60e3, old = await moved({ late: 6 * MIN }), slow = await moved({ late: 4 * MIN });
  ok(none(old) && old.w.why('its move is minutes old') && one(slow), 'it came back six minutes after its move: nothing sent, the line said; after four: it goes on', { old: facts(old), slow: facts(slow), journal: old.w.journal.slice(-3) });
  const ageless = await moved({ late: 6 * MIN, eng: engBy("Date.now() - g.at > GO_ON_OWED_MS ? 'its move is minutes old' : ", '', 'ageless') });
  ok(one(ageless), 'RED, an engine whose owed continue has no age: it is sent into a conversation somebody opens later', facts(ageless));
  // THE CORE's LAST LOOK, right before the delivery (its gate has answered, its record is on disk)
  const LAST = [['a person pressed Stop meanwhile', (w, x) => { x.s._turnPersonStop = true; }, 'person-stop', "            if (inMemoryOnly(a2) && session._turnPersonStop === true) return 'person-stop';"], ['it is being moved again', (w, x) => { x.s._moveHold = { to: w.LEFT }; }, 'being-moved', "            if (session._moveHold) return 'being-moved';"]];
  for (const [name, then, why, line] of LAST) {
    const x = await moved({ then }), red = await moved({ then, ar: arBy(line, '', 'last-look-' + why) });
    ok(none(x) && x.w.why(why), `${name}, the continue already on its way: nothing sent, nothing counted, the line said`, { ...facts(x), journal: x.w.journal.slice(-3) });
    ok(red.w.sent.length === 1, `RED, a core without that look (${why}): it is sent`, facts(red));
  }
  // THE HUB's ONE SEND SAYS NO (server.js sendToSession: nothing was written). That no is this continue's end (主开发 r15454 (1)): its wait is in
  // memory only and the clock never asks it (⑨), and a try again by itself would be a second road for a turn nobody typed. The person is told
  const NO_SEND = { refuse: true, settings: { 'spend.unattendedPerIdentityHour': 2 } };   // the move's own restart took one of the two; this continue held the other
  const after = ({ w: x, r: c }) => ({ asked: x.refused.length, armed: x.ar.statusFor(c.id).armed, room: x.eng.spendGuard.authorize({ reason: 'auto-resume', session: c.s, sessionId: c.id, identity: x.eng.fireIdentityFor(c.s), hold: false }).ok, later: x.ar.tick(Date.now() + 3600e3) });
  const no = await moved(NO_SEND), a = after(no);
  ok(!!no.key && none(no) && a.asked === 1 && a.armed === false && a.later === 0, 'the send is refused: asked once, the line said once, nothing stays armed, nothing counted', { ...facts(no), ...a });
  ok(a.room === true, '…and the place it held in the hourly limit is free again', a);
  const waits = await moved({ ...NO_SEND, eng: engBy("    try { ar.noteRecovered(id, 'the continue after its move was not sent', { worked: false }); } catch { }\n", '', 'still-armed') }), b = after(waits);
  ok(b.asked === 1 && b.armed === true, 'RED, an engine that leaves the wait after the no: the conversation still says that it goes on by itself, and nothing ever asks it', { ...facts(waits), ...b });
  const kept = after(await moved({ ...NO_SEND, ar: arBy('(will retry)`); giveBack(); putBack(', '(will retry)`); putBack(', 'place-kept') }));
  ok(kept.asked === 1 && kept.room === false, 'RED, a core that keeps the place after the no: the hourly limit is full with a turn that never ran', kept);
}

say('— ⑤ THE HOURLY LIMIT, AND TWO AT ONCE');
{
  const cap = await moved({ settings: { 'spend.unattendedPerIdentityHour': 1 } });
  ok(!!cap.key && none(cap), 'a limit of one an hour, taken by the move: the continue is refused and the line said', facts(cap));
  const w = world(), a = w.conv(), b = w.conv();
  await Promise.all([a, b].map((c) => { const d = w.walled(c); return d && d.done; }));
  const runs = [a, b].map((c) => w.conv({ cid: c.cid, account: w.LAND, _goOnKey: (told(c) || {}).goesOn }));
  for (const r of runs) w.eng.feedOwedLine(r.s);
  await w.answered(2);
  ok(J(w.sent.map((x) => x.id)) === J(runs.map((r) => r.id)) && !w.said.length && w.charged.filter((x) => x.startsWith('auto-resume')).length === 2, 'two conversations moved together: one continue each, each counted', { sent: w.sent.map((x) => x.id), charged: w.charged });
}

say('— ⑨ THE CORE\'S WAIT');
{
  const wait = async (AM) => {
    const w = world({ ar: AM }), c = w.conv({ account: w.LAND }), file = path.join(w.dataDir, 'auto-resume.json');
    const rec = w.ar.armIfEnabled(c.id, c.s, Date.now() + 1000, 'switched to a usable account (Home)', { cause: { kind: 'bound-move' } });
    need('src/store-writer.js').storeWriter().flushSync([file], { waitedBy: 'this suite: what is on disk after an arm' });
    let kept = null; try { kept = Object.keys(JSON.parse(fs.readFileSync(file, 'utf8')).armed || {}); } catch { kept = []; }
    const fired = w.ar.tick(Date.now() + 3600e3); await w.ar.whenSettled(); await tick(60);
    return { w, c, rec: !!rec, kept: kept.includes(c.id), fired, sent: w.sent.length };
  };
  const g = await wait(AR);
  ok(g.rec && !g.kept && g.fired === 0 && g.sent === 0, 'the wait of this continue is on no disk, and the clock never sends it', { rec: g.rec, kept: g.kept, fired: g.fired, sent: g.sent });
  const r = await wait(M.load(AR_REL, anchored(read(AR_REL), "  const inMemoryOnly = (a) => !!(a && a.cause && a.cause.kind === 'bound-move');", '  const inMemoryOnly = () => false;', 'a wait like any other'), 'kept-wait'));
  ok(r.kept && r.fired === 1, 'RED, a core that keeps it as any wait: it is on disk, and the clock sends it', { kept: r.kept, fired: r.fired, sent: r.sent });
  const w = world(), c = w.conv(), loose = w.conv({ _poolMark: null });
  ok(w.ar.armIfEnabled(c.id, c.s, Date.now() + 1000, 'usage limit reached') === null && w.ar.armIfEnabled(c.id, c.s, Date.now() + 1000, 'x', { cause: { kind: 'pool' } }) === null && w.ar.statusFor(c.id).armed !== true, 'no other occasion arms this harness: a limit\'s own wait, a pool\'s');
  ok(w.ar.statusFor(loose.id).applies === false && !('applies' in w.ar.statusFor(c.id)), 'a conversation no pool holds: its switch is told as one that does nothing here');
}

say('— ⑩ THE BREAKER');
{
  const ends = async (EM, wall) => {
    const g = await moved({ eng: EM }), { w, r } = g;
    w.calls.length = 0;
    Object.assign(r.s, { _isStreaming: true, _turnOpenedAt: Date.now(), _turnOpenSaidAt: Date.now() });
    if (wall) w.eng.noteBoundWall(r.s, { limitId: G, resetsAtMs: Date.now() + 3600e3 });
    Object.assign(r.s, { _isStreaming: false, _promptStopReason: wall ? 'error' : 'end_turn' });
    w.eng.noteTurnEnd(r.s); await tick(30);
    return { refused: w.calls.some((x) => x[0] === 'refused' && x[1] === r.id && x[2] === false), worked: w.calls.some((x) => x[0] === 'recovered' && x[1] === r.id && x[2] === 'turn completed normally') };
  };
  const g = await ends(ENG, true), fine = await ends(ENG, false);
  ok(g.refused && !g.worked, 'the continue\'s turn met the next account\'s wall: the breaker is told it was refused, never that it worked', g);
  ok(fine.worked && !fine.refused, 'a turn that ended by itself: the breaker is told it worked, as before', fine);
  const r = await ends(engBy('  const boundWalled = !!session._boundWall;', '  const boundWalled = false;', 'wall-unseen'), true);
  ok(r.worked && !r.refused, 'RED, a turn end that does not see the wall: the refused continue is credited as work', r);
}

say('— ⑫ THE LINE AND THE CONTINUE ARE NEVER BOTH SAID');
{
  const AE = need('src/server/stdout/acp-events.js');
  /** the restarted run read by the REAL reader. The agy wrapper names its conversation twice: as it loads it, and once more when its CLI confirmed it */
  const twice = async (EM) => {
    const g = await moved({ eng: EM, holders: true, restart: false }), { w, c } = g, r = g.r = w.conv({ cid: c.cid, account: w.LAND, _goOnKey: g.key });
    let feed = null;
    AE.create({ engine: { noteTurnEnd() { }, feedOwedLine: (s) => w.eng.feedOwedLine(s) }, noteHarnessModels() { }, deliverRef: null, permissionRulesRef: null })
      .attach(r.s, r.id, { onData: (f) => { feed = f; } }, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } });
    const rec = (how) => J({ type: 'acp', kind: 'session', sessionId: c.cid, how, ts: new Date().toISOString() }) + '\r\n';
    feed(rec('load') + rec('confirmed'));
    await w.answered();
    feed(rec('confirmed')); await tick(20);   // and again after it went out (a hub restart replays the record)
    return g;
  };
  const g = await twice(ENG);
  ok(one(g), 'the run names its conversation twice while its continue waits, and once after: one continue, and «nothing was sent» is never said', { ...facts(g), said: g.w.said });
  const r = await twice(engBy('  if (_goOnOut.has(session._webuiId)) return;', '', 'named-twice'));
  ok(r.w.sent.length === 1 && r.w.said.length === 1 && r.w.said[0].text === LINE, 'RED, an engine that does not ask whether a continue is out: the chat says nothing was sent, and the continue goes', { ...facts(r), said: r.w.said });

  // …and the mark that did not land (a full disk): the run names itself once more after the continue went out, and is not told «nothing was sent»
  const UNMARKED = ['g.sent = true; try { g.mark(); } catch { }', 'g.sent = true;'], kept = await twice(engBy(...UNMARKED, 'sent-kept'));
  ok(one(kept), 'the line\'s mark did not land: the run it was sent to still never hears «nothing was sent»', { ...facts(kept), said: kept.w.said });
  const lostMark = await twice(M.load(ENG_REL, anchored(anchored(engText, ...UNMARKED, 'the mark that does not land'), "    if (out.sent) return;   // its line", "    _goOnOut.delete(id);\n    if (out.sent) return;   // its line", 'its entry goes first'), 'sent-forgotten'));   // stale-pins: kept — the red copy's own text
  ok(lostMark.w.sent.length === 1 && lostMark.w.said.length === 1 && lostMark.w.said[0].text === LINE, 'RED, an engine that forgets the run once its continue was sent: it says nothing was sent beside the continue', { ...facts(lostMark), said: lostMark.w.said });

  // THE HOLDER ROW: its line is marked said at the delivery's own reply, so a hub stopped right after it says nothing at the next start
  const next = async (EM) => { const x = await moved({ eng: EM, holders: true }), n = x.w.conv({ cid: x.c.cid, account: x.w.LAND }); x.w.eng.feedOwedLine(n.s); await tick(20); return { ...x, marks: x.w.marks, after: x.w.said.length }; };
  const m = await next(ENG);
  ok(m.w.sent.length === 1 && J(m.marks) === J([{ sent: true, fed: true, owed: false }]) && m.after === 0, 'its line on the holder row is marked at the delivery\'s reply; the next start says nothing', { marks: m.marks, after: m.after });
  const late = await next(engBy('g.sent = true; try { g.mark(); } catch { }', 'g.sent = true;', 'unmarked'));
  ok(late.w.sent.length === 1 && late.marks.length === 1 && late.marks[0].fed === false && late.after === 1, 'RED, a delivery that marks nothing: the next start says «nothing was sent» of a move that went on', { marks: late.marks, after: late.after });
}

say('— ⑬ ASKED AGAIN AT ITS TURN IN THE QUEUE');
{
  /** two conversations moved together: the first one's continue holds the queue while `change` happens to the second's */
  const second = async (change, opts = {}) => {
    const w = world({ paceMs: 60, ...opts }), cs = [w.conv(), w.conv()];
    await Promise.all(cs.map((c) => { const d = w.walled(c); return d && d.done; }));
    const runs = cs.map((c) => w.conv({ cid: c.cid, account: w.LAND, _goOnKey: (told(c) || {}).goesOn })), nameOf = (x) => (x.id === runs[0].id ? 'first' : 'second');
    for (const r of runs) w.eng.feedOwedLine(r.s);
    await underWay(runs[0].s); for (let i = 0; i < 20; i++) await null;   // the first one's continue is out, the second one's waits behind it
    change(w, runs[1].s);
    await w.answered(2);
    return { w, sent: w.sent.map(nameOf), said: w.said.map(nameOf), journal: w.journal.slice(-5) };
  };
  const DOORS = [['a person pressed Stop in it', (w, s) => { s._turnPersonStop = true; }, 'a person pressed Stop', "q.cause === 'bound-move' && s._turnPersonStop === true ? 'a person pressed Stop' : ", "            if (inMemoryOnly(a2) && session._turnPersonStop === true) return 'person-stop';"],
    ['it is being moved to another account', (w, s) => { s._moveHold = { to: w.LEFT }; }, 'it is being moved to another account', "s._moveHold ? 'it is being moved to another account' : ", "            if (session._moveHold) return 'being-moved';"]];
  for (const [name, change, why, atQueue, atCore] of DOORS) {
    const g = await second(change), tag = why.includes('Stop') ? 'stop' : 'hold';
    ok(J(g.sent) === J(['first']) && J(g.said) === J(['second']) && g.w.why(why), `${name} while its continue waits its turn: dropped at its turn, the line said`, { sent: g.sent, said: g.said, journal: g.journal });
    const r = await second(change, { eng: engBy(atQueue, '', 'queue-' + tag), ar: arBy(atCore, '', 'core-' + tag) });
    ok(J(r.sent) === J(['first', 'second']), `RED, neither the queue nor the core looks (${tag}): it is sent`, { sent: r.sent, said: r.said, journal: r.journal });
  }
  // A READING of the account they landed on is filed meanwhile: a waiting conversation is offered it, but this continue stays what it is
  const reading = (w) => { const at = Date.now(); UW.writeCacheObject({ cacheDir: path.join(w.dataDir, 'usage-cache'), key: w.LAND, obj: { backend: 'antigravity', source: 'cli-usage' }, measuredAt: at, source: 'cli-usage', backend: 'antigravity',
    set: QM.makeLimitSet({ identity: w.LAND, fetchedAt: at, source: 'cli-usage', limits: [QM.makeLimit({ limitId: 'plan', scope: 'plan', source: 'cli-usage', fetchedAt: at, windows: [QM.makeWindow({ kind: '7d', usedPct: 20, resetsAt: NOW + 3 * 86400, measuredAt: at })] })] }) }); };
  const g = await second(reading), r = await second(reading, { eng: engBy("    if (q && q.cause === 'bound-move') continue;", '', 'offered') });
  ok(J(g.sent) === J(['first', 'second']) && g.said.length === 0, 'a reading of its account is filed while it waits its turn: it goes on, as itself', { sent: g.sent, said: g.said, journal: g.journal });
  ok(J(r.sent) === J(['first']) && J(r.said) === J(['second']), 'RED, a queue that turns it into that reading\'s offer: nothing is sent', { sent: r.sent, said: r.said, journal: r.journal });
}

say('— ⑭ THE NEXT ACCOUNT MEETS ITS LIMIT TOO');
{
  const chain = async (EM) => {
    const g = await moved({ eng: EM, third: true }), { w, r } = g;   // Work → Home, and it went on there
    const d2 = w.walled(r, { on: w.NEXT }); if (d2 && d2.done) await d2.done;
    const msg = told(r) || {}, r2 = w.conv({ cid: g.c.cid, account: String(msg.restartOn || ''), _goOnKey: msg.goesOn });
    w.eng.feedOwedLine(r2.s); await w.answered(2);
    const d3 = w.walled(r2);   // and the third one's
    if (d3 && d3.done) await d3.done;
    return { ...g, r2, d3, to: w.moves.map((m) => (m.to === w.LAND ? 'Home' : m.to === w.NEXT ? 'Third' : 'Work')) };
  };
  const g = await chain(ENG), w = g.w;
  ok(J(g.to) === J(['Home', 'Third']) && J(w.sent.map((x) => x.id)) === J([g.r.id, g.r2.id]) && w.said.length === 0, 'the continue meets the next account\'s limit: a second stop, moved on once more, one more continue there', { to: g.to, sent: w.sent.map((x) => x.id), said: w.said, journal: w.journal.slice(-5) });
  ok(J(w.charged) === J(['pool-restart on Home', 'auto-resume on Home', 'pool-restart on another', 'auto-resume on another']), 'each move and each continue is counted by the hourly limit', w.charged);
  ok(g.d3 === null && w.moves.length === 2 && w.sent.length === 2, 'the third limit: no account is left that it has not met, so it stays, and nothing more is sent', { d3: g.d3 && g.d3.by, moves: w.moves.length });
  const r = await chain(engBy('left: [...boundLeftOf(key, nowSec), ...(notAlso ? [{ account: notAlso, until: null }] : [])], pinned: false, from: b.from, nowSec });\n  if (!d || !d.member)', 'left: [], pinned: false, from: b.from, nowSec });\n  if (!d || !d.member)', 'left-forgotten'));
  ok(r.w.moves.length === 3 && r.to[2] !== 'Third', 'RED, a pool that forgets the accounts it left: the third limit moves it back to one of them, and it would go round', { to: r.to });
}

say('— ⑯ THE SPEND LEDGER NOT ON DISK YET');
{
  // the move is made; then every turn the landed ledger allows ahead is let go, so the run's continue is held for the ledger's own next write.
  // `looks` = what the core answered each time the engine asked whether the continue still waits for that write (a leg waits on that fact)
  const SG = need('src/server/spend-guard.js'), LOOK = 20;   // the pause between two looks at an owed line (the hub's is half a second)
  const held = async (end, { talks = 1, after = 0, ...o } = {}) => {
    const w = world({ lookMs: LOOK, ...o }), cs = [];
    for (let i = 0; i < talks; i++) { const c = w.conv(), d = w.walled(c); if (d && d.done) await d.done; cs.push(c); }
    const H = ledgerHold(path.join(w.root, 'ledger')), G = w.eng.spendGuard, asked = [];
    G.authorize = (x) => { const v = H.guard.authorize(x); asked.push(v.ok ? 'yes' : v.why); return v; }; G.note = (x) => { w.charged.push('continue'); return H.guard.note(x); }; G.release = (x) => H.guard.release(x);
    const used = H.useUp(), keys = cs.map((c) => (told(c) || {}).goesOn || null), looks = [], owed = w.ar.owedToLanding;
    w.ar.owedToLanding = (id) => { const v = owed(id); looks.push(v); return v; };
    w.charged.length = 0;
    const rs = cs.map((c, i) => w.conv({ cid: c.cid, account: w.LAND, _goOnKey: keys[i] })), armed = () => rs.every((r) => w.ar.statusFor(r.id).armed);
    for (const r of rs) w.eng.feedOwedLine(r.s);
    await until(() => asked.length >= talks); await tick(20);
    const at = { used, asked: [...new Set(asked)].join(), sent: w.sent.length, said: w.said.length, armed: armed() };
    const more = await end(H, rs, { w, c: cs[0], looked: (n = looks.length) => until(() => looks.length > n) }); await w.answered(talks); if (after) await tick(after);
    return { key: keys.every(Boolean), at, asked: asked.join(), sent: w.sent.length, said: w.said.map((x) => x.text === LINE), charged: w.charged.length, armed: armed(), ...more };
  };
  const waited = (x) => x.key && x.at.used > 0 && x.at.asked === 'ledger-unwritten' && x.at.sent === 0;
  const landed = await held((H) => H.land()), failed = await held((H) => H.refuse('ENOSPC'));
  ok(waited(landed) && landed.at.said === 0 && landed.at.armed === true && landed.sent === 1 && landed.said.length === 0 && landed.charged === 1, 'held for that write alone: nothing sent and nothing said yet; its landing asks again and the one continue goes', landed);
  ok(waited(failed) && failed.at.said === 0 && failed.sent === 0 && J(failed.said) === J([true]) && failed.charged === 0 && failed.armed === false, 'the disk refuses that write: nothing sent, nothing counted, the line said once, nothing stays armed', failed);
  const atOnce = await held((H) => H.land(), { eng: engBy('if (session._arFiring || waits()) {', 'if (session._arFiring) {', 'no-landing') });
  // two of them: the landing puts both back in the ONE paced queue, the second a pace behind the first. No time is judged here: the engine's look at the
  // owed line has a shorter timer than that pace, so one falls inside it by the timers' own order, on a slow machine too (the red copy says that it did)
  const line = { talks: 2, paceMs: 3 * LOOK }, two = await held((H) => H.land(), line);
  ok(waited(two) && two.sent === 2 && two.said.length === 0 && two.charged === 2, 'two held: the second waits out the queue\'s pace after the landing, nothing is said, and both go', two);
  const early = await held((H) => H.land(), { ...line, eng: engBy('    if (_offerQueue.some((x) => x.id === id)) return true;\n    const SG', '    const SG', 'not-in-line') });
  ok(waited(early) && early.sent === 1 && J(early.said) === J([true]), 'RED, an engine that forgets the queue it went back to: the second is told «nothing was sent» while it stands in line, and is lost', early);
  // a person's Stop while it is held: its turn in the queue drops it at the landing, and both looks at the owed line end there (the first ask's and that
  // turn's). `after` = a timer as long as the engine's own, set behind it: it ends behind that look by the timers' order, and a second line has been said by then
  const stopped = async (o = {}) => held((H, rs) => { rs[0].s._turnPersonStop = true; H.land(); }, { after: LOOK, ...o }), st = await stopped(), twice = await stopped({ eng: engBy("    if (over) return;   // asked twice", '    // asked twice', 'line-twice') });
  ok(waited(st) && st.sent === 0 && J(st.said) === J([true]) && !st.armed, 'a person\'s Stop while it is held: the landing sends nothing, and the line is said once', st);
  ok(waited(twice) && twice.sent === 0 && twice.said.length === 2, 'RED, an engine without its one end: the line is said twice', twice);
  ok(waited(atOnce) && atOnce.at.said === 1 && atOnce.sent === 0, 'RED, an engine that does not ask whether it still waits: «nothing was sent» is said at the first ask, and the continue is lost at the landing', atOnce);
  // (主开发 r16751) THE BOUND OVER WITH THAT WRITE STILL OUT: looked at once inside it, then the clock stands past it (moved, never waited for); the write lands later
  const over = async (o = {}) => held(async (H, rs, { w, looked }) => {
    await looked(0); const clock = Date.now, before = w.said.length; Date.now = () => clock() + SG.LEDGER_WAIT_MS + 1;
    try { await looked(); } finally { Date.now = clock; }
    const said = w.said.length; H.land(); return { before, atBound: said };
  }, o), ov = await over(), ovX = await over({ eng: engBy('    return Date.now() < landBy;\n', '    return true;\n', 'no-bound') });
  ok(waited(ov) && ov.before === 0 && ov.atBound === 1 && ov.sent === 0 && J(ov.said) === J([true]) && ov.charged === 0 && !ov.armed, 'the ten seconds pass and that write is still out: the line is said once, and the write that lands later sends nothing', ov);
  ok(waited(ovX) && ovX.atBound === 0 && ovX.sent === 1, 'RED, an engine whose wait has no bound: nothing is said at its end, and the conversation goes on whenever that write lands', ovX);
  // …A PERSON'S OWN MESSAGE in the wait, its turn running as the write lands · …and over before it lands
  const typed = await held((H, rs) => { rs[0].s._isStreaming = true; H.land(); });
  const done = await held((H, rs, { w }) => { Object.assign(rs[0].s, { _isStreaming: true, _turnOpenedAt: Date.now() }); Object.assign(rs[0].s, { _isStreaming: false, _promptStopReason: 'end_turn' }); w.eng.noteTurnEnd(rs[0].s); const armed = w.ar.statusFor(rs[0].id).armed; H.land(); return { armedThen: armed }; });
  for (const [name, x] of [['a person writes in the wait and that turn runs as the write lands', typed], ['a person writes in the wait and that turn is over before the write lands', done]]) ok(waited(x) && x.sent === 0 && J(x.said) === J([true]) && x.charged === 0 && !x.armed && x.armedThen !== true, `${name}: no second turn, nothing counted, the line said once`, x);
  // …THE CONVERSATION ENDED in the wait: nothing is sent and nothing is said to a run that is gone; its line stands on the holder row, and its next start says it, once
  const gone = async (o = {}) => held(async (H, rs, { w, c, looked }) => {
    w.sessions.delete(rs[0].id); H.land(); await looked();
    const row = w.CH.rowOf('antigravity', c.cid), still = row.fed !== row.at, said = w.said.length, n = w.conv({ cid: c.cid, account: w.LAND }); w.eng.feedOwedLine(n.s);
    return { still, saidThen: said, next: w.said.map((x) => x.id === n.id) };
  }, { holders: true, ...o }), go = await gone();
  ok(waited(go) && go.still && go.saidThen === 0 && go.sent === 0 && go.charged === 0 && J(go.next) === J([true]), 'the conversation ends in the wait: nothing is sent, nothing is said to the run that is gone, and its next start says the line, once', go);
  const goX = await gone({ eng: engBy('if (activeSessions.get(id) === session) unsent(); };', 'unsent(); };', 'said-to-the-gone') });
  ok(waited(goX) && goX.saidThen === 1 && !goX.still && J(goX.next) === J([false]), 'RED, an engine that says it to the run that is gone: the line is marked as said, and the next start says nothing', goX);
  // …THE HUB IS TOLD TO STOP in the wait (server.js: the waits end, the ledger's last write closes the turns booked ahead, the exit's flush lands it)
  const stop = await held(async (H, rs, { looked }) => { H.guard.endLandingWaits(); H.guard.stop(); H.land(); await looked(); }, { holders: true });
  ok(waited(stop) && !stop.asked.includes('yes') && stop.sent === 0 && J(stop.said) === J([true]) && stop.charged === 0 && !stop.armed, 'the hub is told to stop in the wait: its last write starts nothing, and one more look of it says the line, once', stop);

  // THE POOL'S OWN MOVE held for that write: it lands, the wall is decided again from the top, and the conversation still goes on by itself there — the
  // stop it made at the limit goes with the wall through the wait
  const moveHeld = async (eng) => {
    const w = world({ lookMs: LOOK, eng }), c = w.conv(), H = ledgerHold(path.join(w.root, 'ledger')), G = w.eng.spendGuard, asked = [];
    G.authorize = (x) => { const v = H.guard.authorize(x); asked.push(`${x.reason} ${v.ok ? 'yes' : v.why}`); return v; }; G.note = (x) => { w.charged.push(x.reason); return H.guard.note(x); }; G.release = (x) => H.guard.release(x);
    const used = H.useUp(), d = w.walled(c), at = { used, by: d && d.by, asked: [...asked], moves: w.moves.length, told: !!told(c) };
    H.land(); if (d && d.done) await d.done;
    const key = (told(c) || {}).goesOn || null, r = w.conv({ cid: c.cid, account: w.LAND, _goOnKey: key }); w.eng.feedOwedLine(r.s); await w.answered();
    return { at, key: !!key, moves: w.moves.length, asked, sent: w.sent.map((x) => x.id === r.id), said: w.said.map((x) => x.text === LINE), charged: w.charged, why: w.why('stop-not-known') };
  };
  const mh = await moveHeld(ENG), heldMove = (x) => x.at.used > 0 && x.at.by === 'pool' && J(x.at.asked) === J(['pool-restart ledger-unwritten']) && x.at.moves === 0 && !x.at.told && x.moves === 1;
  ok(heldMove(mh) && mh.key && J(mh.sent) === J([true]) && mh.said.length === 0 && J(mh.charged) === J(['pool-restart', 'auto-resume']), 'the pool\'s own move held for that write: nothing moves before it lands; then one move, and the conversation goes on by itself, each counted once', mh);
  const mhX = await moveHeld(engBy('const d = boundDecide(again, session, conv, w, at, { by, notAlso });', 'const d = boundDecide(again, session, conv, { ...w, stop: null }, at, { by, notAlso });', 'stop-lost'));
  ok(heldMove(mhX) && !mhX.key && mhX.sent.length === 0 && J(mhX.said) === J([true]) && mhX.why, 'RED, an engine whose second decision has lost the stop: it is moved, and stands there («nothing was sent»)', mhX);
}

legTimes();
report();
