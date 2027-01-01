#!/usr/bin/env node
// test-spend-looks-turns — B-54e3 c3a (主开发 r16118 (A), M4), lane hub-loop-stalls: TURNS NOBODY TYPED GO ONE AT A TIME ON ONE ACCOUNT.
// After a yes on an account the next one on it needs that account read after that yes, and the first word of the turn before it (src/server/spend-guard.js
// nextFact, saidYes, turnSpoke). §⑤ of test-spend-looks, word for word, over the one world of both (scripts/lib/looks-world.mjs):
//   two conversations, one picture; the turn before says nothing for a minute; the harness's own first word;
//   a turn given back; the line; whom it does not hold; what is not read in all that time; the waits of a delivery, a continue and a restart
// Every account, sign-in, link and reading is made up; the guard's timers are in the leg's hand.
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { checker } from './lib/check.mjs';
import { read, sleep, until, GUARD, quietly, scene, timedRig, wakeRig, diskBack } from './lib/payer-world.mjs';   // the world of the who-pays suites
import { word, anew, talks, joins, MU, CONTINUE_KEPT, guardWith, engineOf, ENGINE, later, sec, NEVER, JUST, awake, ask, keeps, handed, heard, paidOn, restarts, engText, AR_REL, now } from './lib/looks-world.mjs';   // …and the ONE world of the two suites of the look
import { pageSaysYes, target } from './pool-never-bill-world.mjs';   // the restarts' own: the hub's road, a page that has it open
const { ok, report } = checker();

console.log('⑤ one at a time on one account: the next yes needs that account read after the last one, and the first word of the turn before it');
{ // two conversations, one account, one picture
  const two = async (G, { read = false } = {}) => {   // `read`: that account is read anew before the first turn has said a word
    const t = await talks(2, { G }), [a, b] = t.all, o = { first: `${t.yes(a)} ${t.yes(b)}`, paid: t.paid(), told: t.H.open() };
    if (read) await t.again(); await t.H.next(); o.early = t.next(); await t.spoke(a); o.read = t.H.read.join(); o.spoken = t.next(); await t.again(); o.lifted = t.next(); o.second = t.yes(b); o.end = t.paid(); t.h.off(); return o;
  };
  const g = await two(GUARD), r = await two(GUARD, { read: true }), x = await two(guardWith(' if (looksFor(reason, byHand) && goesInLine(reason)) saidYes({ key, hold, reason, names: namesOf(session, cid, sessionId) });', '', 'no memory of the last yes'));
  ok(g.first === 'goes picture-next' && g.paid === 'B 1' && g.told === 0, 'two conversations on one account, all of it known: one goes and the second waits, uncounted, and nobody is told of it', g);
  ok(g.early === '' && g.read === 'reading+signIn' && g.spoken === '' && g.lifted === 'b' && g.second === 'goes' && g.end === 'B 2', '…the first turn says its first word: the account\'s sign-in and reading are read again for the second, and with them it goes', g);
  ok(r.early === '' && r.read === '' && r.spoken === 'b' && r.second === 'goes', '…and where that account was read again before that word: the word alone is waited for, nothing is read twice, and the second goes at it', r);
  ok(x.first === 'goes goes' && x.paid === 'B 2', 'RED (no memory of the last yes): both go on one picture', x);
  const y = await two(guardWith('    if (out.length) return out.every((x) => x.turn && x.who.has(mine)) ? null : { lacks: [], unproven: held, why: unproven.get(as) };\n', '', 'the first word not waited for'), { read: true }), z = await two(guardWith('{ mostMs: AGE.ageOf(y.mark) - READ_AFTER_MS }', '{}', 'the picture of before the yes'));
  ok(y.early === 'b', 'RED (the file read alone): the second is let go before the first turn has said a word', y);
  ok(z.spoken === 'b' && z.read === '', 'RED (the picture of before the yes will do): it is let go on the reading the first one stood on', z);
}
{ // a turn that says nothing
  const t = await talks(2), [a, b] = t.all; t.yes(a); const o = { b: t.yes(b) }; later(59e3); await t.H.next(); o.before = t.H.read.join(); later(2e3); await t.H.next(); o.asked = t.H.read.join(); await t.again(); o.lifted = t.next(); o.goes = t.yes(b); now(); t.h.off();
  ok(o.b === 'picture-next' && o.before === '' && o.asked === 'reading+signIn' && o.lifted === 'b' && o.goes === 'goes', 'the first turn says nothing for a minute: its account is read anew behind that minute, and the second goes', o);
}
{ // its first word is the harness's own row
  const R5 = sec() + 7200, CLAUDE = { type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'five_hour', utilization: 0.2, resetsAt: R5 } }, CODEX = { type: 'rate_limits_updated', rateLimits: { primary: { used_percent: 20, window_minutes: 300, resets_at: R5 }, secondary: { used_percent: 40, window_minutes: 10080, resets_at: R5 + 3 * 86400 } } };
  const says = async (backend, tell, E = ENGINE, n = 400) => { const t = await talks(2, { own: true, backend, E }), [a, b] = t.all, o = { first: `${t.yes(a)} ${t.yes(b)}` }; await sleep(10); o.early = t.next(); try { quietly(() => tell(t.a.eng, a.s)); } catch (e) { o.threw = String(e && e.message).slice(0, 80); } await until(() => t.next() !== '', n); o.lifted = t.next(); o.second = t.yes(b); t.h.off(); return o; };
  const right = (o) => o.first === 'goes picture-next' && o.early === '' && o.lifted === 'b' && o.second === 'goes' && !o.threw, limits = (e, s) => e.recordRateLimitEvent(s, CLAUDE), ends = (e, s) => e.noteTurnEnd(s, { type: 'result', subtype: 'success', result: 'done' }), codex = (e, s) => { s._isStreaming = true; e.recordCodexQuotaSignal(s, CODEX); }, asked = (e, s) => { s._isStreaming = true; e.recordCodexQuotaSignal(s, { ...CODEX, onDemand: true }); }, starts = (e, s) => e.recordCodexQuotaSignal(s, CODEX);
  const g = { limits: await says('claude', limits), end: await says('claude', ends), codex: await says('codex', codex) }, q = await says('codex', asked, ENGINE, 20), st = await says('codex', starts, ENGINE, 20);
  ok(Object.values(g).every(right), 'the hub\'s own guard and keepers: the first turn\'s harness states its limits, or its turn ends (Claude), or it pushes its limits (Codex): the account is read again and the second goes', g);
  ok([q, st].every((o) => o.first === 'goes picture-next' && o.lifted === '' && o.second === 'picture-next'), '…a read of the limits that somebody asked for is no word of that turn, nor is what its program states at its start, before that turn runs', { q, st });
  const deaf = async (backend, tell, from, to, tag) => says(backend, tell, engineOf(anchored(engText, from, to, tag), tag.replace(/\W+/g, '-')), 20);
  const x = { limits: await deaf('claude', limits, 'const r = recordRateLimitEventNow(session, msg); spendGuard.turnSpoke(session, { ended: false }); return r;', 'return recordRateLimitEventNow(session, msg);', 'limits unheard'), end: await deaf('claude', ends, '  spendGuard.turnSpoke(session);   // B-54e3 c3a (M4): …or its end', '  // B-54e3 c3a (M4): …or its end', 'the end unheard'),
    codex: await deaf('codex', codex, '!payload.afterReset && inTurnOf(session) && !unread(session)))) spendGuard.turnSpoke(session);', '!payload.afterReset && inTurnOf(session) && !unread(session)))) { }', 'the push unheard') }, sx = await deaf('codex', starts, ' && !payload.afterReset && inTurnOf(session) && !unread(session)))) spendGuard', '))) spendGuard', 'a push before the turn');
  ok(Object.values(x).every((o) => o.first === 'goes picture-next' && o.lifted === '' && o.second === 'picture-next'), 'RED (each of them unheard): the second waits on', x);
  ok(sx.lifted === 'b', 'RED (whatever it pushes is its first word): the second is let go before the first turn has run', sx);
}
{ // a yes that became no turn, and one that starts none
  const back = async (G) => { const t = await talks(2, { G }), [a, b] = t.all, v = t.yes(a, { sent: false }), o = { b: t.yes(b) }; t.g.release({ hold: v.hold }); await sleep(3); o.read = t.H.read.join(); await t.again(); o.lifted = t.next(); o.goes = t.yes(b); o.paid = t.paid(); t.h.off(); return o; };
  const g = await back(GUARD), x = await back(guardWith('    yesOver(hold, true);\n', '', 'a turn given back unheard'));
  ok(g.b === 'picture-next' && g.read === 'reading+signIn' && g.lifted === 'b' && g.goes === 'goes' && g.paid === 'B 1', 'a turn whose send fell through is given back: there is no word to wait for, the account is read anew and the next goes', g);
  ok(x.lifted === '' && x.goes === 'picture-next', 'RED (given back unheard): the next waits out the minute', x);
  const t = await talks(2), [a, b] = t.all, B = { key: t.a.id.B, name: 'B' }, v = t.yes(a, { sent: false, reason: 'pool-restart', identity: B }), o = { a: word(v), b: t.yes(b) };
  await t.again(); o.before = t.next(); t.g.note({ reason: 'pool-restart', session: a.s, identity: B, hold: v.hold }); await sleep(3); await t.again(); o.lifted = t.next(); t.h.off();
  ok(o.a === 'goes' && o.b === 'picture-next' && o.before === '' && o.lifted === 'b', 'a restart starts no turn of its own: once it is counted the next needs the account\'s new reading alone', o);
}
{ // in line
  const line = async (G) => {
    const t = await talks(3, { G }), [a, b, c] = t.all, o = {}; t.yes(a); o.wait = `${t.yes(b)} ${t.yes(c)}`; await t.spoke(a); await t.again(); o.first = t.next(); o.over = t.yes(c); o.b = t.yes(b); o.then = t.next(); await t.spoke(b); await t.again(); o.last = t.next(); o.c = t.yes(c); t.h.off(); return o;
  };
  const g = await line(GUARD), x = await line(guardWith("    if (key && p && (p.kept || p.waits > 0) && pictureHeld.size) goesNext.set(key, { who: whoseWait(place), mark: AGE.stamp() });", '', 'every one let go at once'));
  ok(g.wait === 'picture-next picture-next' && g.first === 'b' && g.over === 'picture-next' && g.b === 'goes' && g.then === 'b' && g.last === 'bc' && g.c === 'goes', 'three on one account go in the order they came: one is let go at a time, and whoever asks before its turn waits on', g);
  ok(x.first === 'bc' && x.over === 'goes' && x.b === 'picture-next', 'RED (let go together): both are asked again at once and the later one goes first', x);
  const idle = async () => { const t = await talks(3), [a, b, c] = t.all; t.yes(a); t.yes(b); t.yes(c); await t.spoke(a); await t.again(); const o = { first: t.next() }; later(5001); await t.H.next(); now(); o.then = t.next(); t.h.off(); return o; }, i = await idle();
  const gone = async (G) => { const t = await talks(3, { G }), [a, b, c] = t.all; t.yes(a); t.yes(b); t.yes(c); await t.spoke(a); await t.again(); t.a.quiet.set('link', (r) => (String(r && r.key).endsWith(b.sid) ? NEVER(r) : r)); const o = { first: t.next(), b: t.yes(b) }; await sleep(3); o.then = t.next(); t.h.off(); return o; };
  const k = await gone(GUARD), y = await gone(guardWith('    hasAsked(whose);\n    if (A.isHeldWhy(v.why)', '    if (A.isHeldWhy(v.why)', 'a refusal that keeps its place'));
  ok(i.first === 'b' && i.then === 'bc', 'one that is let go and does not ask holds the line for five seconds, no longer', i);
  ok(k.first === 'b' && k.b === 'picture-old' && k.then === 'bc', '…and one that asks and may not go now gives its place on at once', k);
  ok(y.b === 'picture-old' && y.then === 'b', 'RED (a refusal keeps its place): the next waits five seconds for nothing', y);
}
{ // whom it does not hold
  const t = await talks(2), [a, b] = t.all, o = { probe: word(ask(t.g, a)), a: t.yes(a) }, own = { session: null, sessionId: null };
  o.press = word(ask(t.g, b, { reason: 'outbox-wake-now' })); o.credit = t.yes(b, { ...own, reason: 'codex-reset-credit', identity: { key: t.a.id.B, name: 'B' } }); o.same = t.yes(a, { reason: 'peer-message' });
  const opened = (T, key) => [0, 1].map(() => T.yes(T.all[1], { ...own, reason: 'automation-open', identity: { key, name: 'Made Up' } })).join(' '); o.automation = opened(t, 'automation:made-up'); o.team = opened(t, 'team:T-made-up'); o.b = t.yes(b); await t.spoke(a); o.after = t.yes(a); t.h.off();
  const u = await talks(2); o.creditFirst = `${u.yes(u.all[0], { ...own, reason: 'codex-reset-credit', identity: { key: u.a.id.B, name: 'B' } })} ${u.yes(u.all[1])}`; u.h.off();
  const w = await talks(2); ask(w.g, w.all[0]); o.probeFirst = w.yes(w.all[1]); w.h.off();
  ok(o.a === 'goes' && o.press === 'goes' && o.credit === 'goes' && o.same === 'goes' && o.automation === 'goes goes' && o.team === 'goes goes' && o.b === 'picture-next' && o.after === 'picture-next', 'not held behind a turn on its account: a person\'s press, a stored reset credit, the same conversation while its own turn is out, and what bills no account of this hub (a key\'s openings, a team\'s: a lead opens two members one behind the other); its next turn is', o);
  const z = await talks(2, { G: guardWith('automation:|team:|host:', 'automation:|host:', 'a team held as an account') }); const held = opened(z, 'team:T-made-up'); z.h.off();
  ok(held === 'goes picture-next', 'RED (a team is taken for an account): its second member is refused', { held });
  ok(o.probe === 'goes' && o.probeFirst === 'goes' && o.creditFirst === 'goes goes', 'a question that holds nothing is no yes, and neither is a stored reset credit', o);
}
{ // the account is not read again in all that time
  const t = await talks(2), [a, b] = t.all; t.yes(a); const o = { b: t.yes(b) }, at = async (ms) => { later(ms); await t.H.next(); return `${t.H.items().length} ${GUARD.pictureWaitsLong([`look:${b.sid}`])}`; };
  o.minute = await at(61e3); o.old = await at(62e3); o.why = word(ask(t.g, b)); o.said = await at(61e3); o.text = String((t.H.items()[0] || {}).text || ''); now(); t.h.off();
  ok(o.b === 'picture-next' && o.minute === '0 false' && o.old === '0 false' && o.why === 'picture-old' && o.said === '1 true' && / is not known recently enough/.test(o.text), 'nobody reads that account again: the wait for the turn before it is told to nobody; past two minutes it is a wait for what is not known, and that is said after a minute of its own', o);
}
{ // the waits of those who carry such a turn: a delivery that nobody keeps, a continue, a restart
  const DL = 'src/server/conversation-deliver.js', wait = async (Dl) => {
    const t = await talks(2), [a, b] = t.all, R = wakeRig(a, t.H, { live: true, ...(Dl ? { Dl } : {}) }); t.yes(b); let r = null;
    R.deliver.deliverToConversation(R.cid, 'a made-up wake', { kind: 'notification', spendReason: 'job-notification', fromName: 'Tester' }).then((x) => { r = x; }); await until(() => t.H.says.length > 1); await sleep(10);
    const o = { held: `${t.H.says.at(-1)} ${R.posts.length} ${r ? r.why || r.ok : 'waits'}` }; await t.spoke(b); await t.again(); await until(() => R.posts.length > 0, Dl ? 40 : 400); await sleep(3); t.h.off(); return { ...o, posts: R.posts.length, ok: !!(r && r.ok), paid: t.paid() };
  };
  const g = await wait(), x = await wait(MU.load(DL, anchored(read(DL), "r.why === 'ledger-unwritten' || (SA.isPictureWhy(r.why) && !parksPicture && !owesLift && opts.noWake !== true) ? from", "r.why === 'ledger-unwritten' ? from", 'a delivery that does not wait'), 'delivery-no-wait'));
  ok(g.held === 'picture-next 0 waits' && g.posts === 1 && g.ok === true && g.paid === 'B 2', 'a delivery nobody keeps waits in its own call for the turn before it, and is posted once', g);
  ok(x.held === 'picture-next 0 picture-next' && x.posts === 0, 'RED (the delivery waits for the ledger alone): refused at once', x);
  const turnOf = async (Dl) => {   // …and for a producer that asks first (a connection's: its waiter stays on the list on disk meanwhile)
    const t = await talks(2), [a, b] = t.all, R = wakeRig(a, t.H, { live: true, ...(Dl ? { Dl } : {}) }); t.yes(b); let over = false; R.deliver.whenItsTurn(R.cid, 'connection-approved-auto').then(() => { over = true; }); await sleep(10);
    const o = { early: over, says: t.H.says.at(-1) }; await t.spoke(b); await t.again(); await until(() => over, 100); t.h.off(); return { ...o, over, paid: t.paid(), next: t.next() };
  };
  const w = await turnOf(), wx = await turnOf(MU.load(DL, anchored(read(DL), 'const v = s ? await SG.askAtLandings(', 'const v = false ? await SG.askAtLandings(', 'nobody asks whose turn it is'), 'whose-turn-unasked'));
  ok(w.early === false && w.says === 'picture-next' && w.over === true && w.paid === 'B 1' && w.next === 'a', 'whoever asks whose turn it is waits until its own comes, holds nothing and starts nothing', w);
  ok(wx.early === true, 'RED (nobody asks): it goes on at once', wx);
  const goOn = async (ARm) => { const t = await talks(2), [a, b] = t.all, T = timedRig(a, t.H, ARm ? { ARm } : {}); t.yes(b); T.arm(); quietly(() => T.ar.fireNow(a.sid, 'the pool moved it')); await until(() => t.H.says.length > 1); await sleep(5); const held = `${t.H.says.at(-1)} ${T.sent.length}`; await t.spoke(b); await t.again(); await until(() => T.sent.length > 0, ARm ? 40 : 400); await sleep(5); if (typeof T.ar.stop === 'function') T.ar.stop(); t.h.off(); return { held, sent: T.sent.length, paid: t.paid() }; };
  const c = await goOn(), cx = await goOn(MU.load(AR_REL, anchored(read(AR_REL), CONTINUE_KEPT, "lift === 'ledger-unwritten' || lift === 'picture-old' ? armed.get(id) : null", 'a continue kept for the old picture alone'), 'continue-old-alone'));
  ok(c.held === 'picture-next 0' && c.sent === 1 && c.paid === 'B 2', 'a continue at the switch of its account the same: sent once when its place comes', c);
  ok(cx.held === 'picture-next 0' && cx.sent === 0, 'RED (kept for what is not known alone): it never goes', cx);
  const restart = async (E) => {
    const sc = await restarts({ onPage: true, E }), g2 = sc.eng.spendGuard, two = await scene('own', { w: sc.W, E }); await joins(sc, two);
    const v = ask(g2, two, { hold: true }); g2.note({ reason: 'job-notification', session: two.s, identity: v.identity, hold: v.hold }); const w = quietly(() => sc.go()), o = { v: word(v), held: `${w.waits.map((q) => q.why).join()} ${sc.pg.sent.length}` };
    await sleep(4); g2.turnSpoke(two.s); await until(() => sc.pg.sent.length > 0, E === ENGINE ? 400 : 40); o.sent = sc.pg.sent.length; o.yes = o.sent > 0 && quietly(() => pageSaysYes(sc, sc.pg)); o.paid = paidOn(g2, sc); return o;
  };
  const r = await restart(ENGINE), rx = await restart(engineOf(anchored(engText, '  if (isPictureWhy(why)) { holdRestartForLedger(', "  if (why === 'picture-old') { holdRestartForLedger(", 'a restart that waits for the old picture alone'), 'restart-old-alone'));
  ok(r.v === 'goes' && r.held === 'picture-next 0' && r.sent === 1 && r.yes === true && r.paid === 'B 2', 'a restart by the pool the same: asked of the page once, when the turn before it on that account has said its word', r);
  ok(rx.v === 'goes' && rx.sent === 0, 'RED (it waits for what is not known alone): it is not asked again', rx);
  // …and it waits seconds, or a minute, in which a person may write there: the turn that began then is not cut for it, and it is asked behind that turn's end (主开发 r18879). One that ran as it began to wait, a limit's own, is ended as ever
  const written = async (E, { ran = false } = {}) => {
    const sc = await restarts({ onPage: true, E }), g2 = sc.eng.spendGuard, two = await scene('own', { w: sc.W, E }), h = heard(), runs = (on) => { Object.assign(sc.s, { _isStreaming: on, _turnState: on ? 'running' : 'idle' }); }; await joins(sc, two); if (ran) runs(true);
    const v = ask(g2, two, { hold: true }); g2.note({ reason: 'job-notification', session: two.s, identity: v.identity, hold: v.hold }); const w = quietly(() => sc.go()), o = { held: `${w.waits.map((q) => q.why).join()} ${sc.pg.sent.length}` };
    if (!ran) runs(true); await sleep(4); g2.turnSpoke(two.s); o.lifted = await until(() => h.places.some((p) => p === `look:${sc.sid}` || p.startsWith(`look:${sc.sid}/`)), 400); /* a restart is asked with the account it lands on: its place has a second part */ await sleep(5); o.inTurn = sc.pg.sent.length; o.cut = o.inTurn > 0 && quietly(() => pageSaysYes(sc, sc.pg));
    if (!o.inTurn) { runs(false); quietly(() => sc.eng.noteTurnStopped(sc.s)); await until(() => sc.pg.sent.length > 0, 400); o.behind = sc.pg.sent.length; } h.off(); return o;
  };
  const wr = await written(ENGINE), wrx = await written(engineOf(anchored(engText, ', Date.now(), { turns: new Map([[t.serverId, turn]]) }); } catch (e) { console.warn(`[pool] restart ${poolId}/${t.serverId}: asked at the spend', '); } catch (e) { console.warn(`[pool] restart ${poolId}/${t.serverId}: asked at the spend', 'a wait that looks at no turn'), 'restart-cuts'));
  ok(wr.held === 'picture-next 0' && wr.lifted === true && wr.inTurn === 0 && wr.behind === 1, 'a person writes to a conversation whose restart waits there: that turn runs to its end, and the restart is asked of the page once behind it', wr);
  ok(wrx.held === 'picture-next 0' && wrx.lifted === true && wrx.inTurn === 1 && wrx.cut === true, 'RED (asked again without the turn it had seen): the page is asked in the middle of that turn, and told to end it', wrx);
  const lim = await written(ENGINE, { ran: true }), limx = await written(engineOf(anchored(engText, 'was.turn : s ? turnMark(s) : 0 });', 'was.turn : 0 });', 'every turn began since'), 'restart-limit-waits'), { ran: true });
  ok(lim.held === 'picture-next 0' && lim.lifted === true && lim.inTurn === 1 && lim.cut === true, 'the turn that ran as it began to wait, a limit\'s own, does not hold it up', lim); ok(limx.held === 'picture-next 0' && limx.lifted === true && limx.inTurn === 0, 'RED (no turn noted): it waits for that one too', limx);
  // …and the account it waits for is the one its link names: a pass that finds another there judges anew. A person's press waits for neither
  const again = async (E, act) => {
    const sc = await restarts({ onPage: true, E }), g2 = sc.eng.spendGuard, two = await scene('own', { w: sc.W, E }); await joins(sc, two);
    const v = ask(g2, two, { hold: true }), go = (o = {}) => { const w = quietly(() => sc.eng.sendColdRestart(sc.P, target(sc.sid), Date.now(), o)); return `${w.waits.map((q) => q.why).join()} ${sc.pg.sent.length}`; }; g2.note({ reason: 'job-notification', session: two.s, identity: v.identity, hold: v.hold });
    return { held: go(), pass: go(), then: act(sc, go) };
  };
  const toA = (sc, go) => { sc.am._landLink(sc.P, sc.sid, { to: sc.id.A }, sc.am.linkReadBegins()); return go(); }, byHand = (sc, go) => go({ pastRest: true }), unread = (sc, go) => { sc.quiet.set('link', NEVER); return go({ pastRest: true }); };
  const m = await again(ENGINE, toA), mx = await again(engineOf(anchored(engText, '(!pastRest && h.key === identity.key)', '!pastRest', 'the hold of another account'), 'restart-old-account'), toA);
  ok(m.held === 'picture-next 0' && m.pass === 'picture-next 0' && m.then === ' 1', 'a pass that meets the wait asks nothing; its link names another account now, where no turn is out: it is asked of the page', m);
  ok(mx.then === 'picture-next 0', 'RED (the wait kept whatever its link names): it waits for a turn on an account it no longer uses', mx);
  const p = await again(ENGINE, byHand), u = await again(ENGINE, unread), px = await again(engineOf(anchored(engText, 'const byHand = isPress(pressed) || pastRest,', 'const byHand = isPress(pressed),', 'a queued press in the line'), 'press-in-line'), byHand);
  ok(p.held === 'picture-next 0' && p.then === ' 1' && u.then === ' 1', 'a person\'s press on that move waits for no other turn, nor for a link that is not read yet: asked of the page at once', { p, u });
  ok(px.then === 'picture-next 0', 'RED (a press that stands in the line): it waits', px);
}
{ // whose wait holds a place in the line: one that somebody keeps, of a conversation that still runs
  const dead = async (G) => { const t = await talks(3, { G }), [a, b, c] = t.all, o = {}; t.yes(a); o.wait = `${t.yes(b, { kept: false })} ${t.yes(c)}`; await t.spoke(a); await t.again(); o.lifted = t.next(); o.c = t.yes(c); t.h.off(); return o; };
  const g = await dead(GUARD), x = await dead(guardWith('if (key && p && (p.kept || p.waits > 0) && pictureHeld.size)', 'if (key && p && pictureHeld.size)', 'a place nobody keeps'));
  ok(g.wait === 'picture-next picture-next' && g.lifted === 'bc' && g.c === 'goes', 'three on one account, and nobody keeps the second (a nudge that was dropped): it holds up nobody behind it', g);
  ok(x.lifted === 'b' && x.c === 'picture-next', 'RED (every refusal holds a place): the third waits five seconds for a turn that will not come', x);
  const dropped = async (G) => { const sc = await awake(), H = handed(sc, { G }), h = heard(), o = {}; sc.quiet.set('signIn', NEVER); const v = ask(H.g, sc); await sleep(1); await H.next(); await H.next(); const two = H.read.length; await H.next(); await H.next(); o.more = H.read.length - two; o.early = h.places.length; G.noteGateWait(v.why, v.places); await sleep(2); o.told = h.places.length; h.off(); return o; };
  const d = await dropped(GUARD), dx = await dropped(guardWith('if (beat && !p.kept && !p.waits && ++p.looks > 1)', 'if (false)', 'looked for without end'));
  ok(d.more === 0 && d.early === 0 && d.told === 1, 'a refusal nobody keeps is looked for twice and no more; who says later that it is kept is told at once to ask again', d);
  ok(dx.more > 0, 'RED (looked for without end): the keepers are asked for it at every look', dx);
  const ended = async (G) => { const t = await talks(3, { G }), [a, b, c] = t.all, o = {}; t.yes(a); t.yes(b); t.yes(c); t.a.sessions.delete(b.sid); await t.spoke(a); await t.again(); o.lifted = t.next(); o.c = t.yes(c); t.h.off(); return o; };
  const e = await ended(GUARD), ex = await ended(guardWith('if (p.over()) {', 'if (false) {', 'a place of the dead'));
  ok(e.lifted === 'bc' && e.c === 'goes', 'the second one\'s conversation ends while it waits: whoever keeps its turn is told at once, and the third goes in its place', e);
  ok(ex.lifted === 'b' && ex.c === 'picture-next', 'RED (its place stands on): the third waits behind a conversation that is gone', ex);
}
{ // a conversation with two turns out: one given back says nothing for the other
  const twice = async (G) => { const t = await talks(2, { G }), [a, b] = t.all, o = {}; t.yes(a); const v = t.yes(a, { sent: false, reason: 'peer-message' }); o.b = `${word(v)} ${t.yes(b)}`; t.g.release({ hold: v.hold }); await sleep(3); await t.again(); o.early = t.next(); await t.spoke(a); await t.again(); o.then = t.next(); t.h.off(); return o; };
  const g = await twice(GUARD), x = await twice(guardWith('[...(lastYes.get(key) || []), { mark', '[{ mark', 'the newest yes alone'));
  ok(g.b === 'goes picture-next' && g.early === '' && g.then === 'b', 'the next message of the conversation whose turn is out fell through: its first turn has still said nothing, and the other conversation waits for that word', g);
  ok(x.early === 'b', 'RED (the newest yes alone is remembered): the other one goes while that turn is out', x);
}
{ // its account changes while it waits: the lift is judged on whom it would bill then
  const follows = async (G) => {
    const t = await talks(2, { G }), [a, b] = t.all, T = timedRig(a, t.H); t.yes(b); T.arm(); quietly(() => T.ar.fireNow(a.sid, 'the pool moved it')); await until(() => t.H.says.length > 1); await sleep(5); const held = `${t.H.says.at(-1)} ${T.sent.length}`;
    a.am._landLink(a.P, a.sid, { to: a.id.A }, a.am.linkReadBegins()); await t.H.next(); await until(() => T.sent.length > 0, G === GUARD ? 400 : 40); await sleep(5); if (typeof T.ar.stop === 'function') T.ar.stop(); t.h.off(); return { held, sent: T.sent.length, paid: t.paid().split(',').sort().join() };
  };
  const g = await follows(GUARD), x = await follows(guardWith('facts: asker ? () => facts(asker.again()) : () => facts()', 'facts: () => facts()', 'the account of the first ask'));
  ok(g.held === 'picture-next 0' && g.sent === 1 && g.paid === 'A 1,B 1', 'a continue waits for the turn before it on its account; its link names another account meanwhile, where nothing is out: it goes, paid by that one', g);
  ok(x.held === 'picture-next 0' && x.sent === 0, 'RED (looked at for the account of its first ask): it waits for a turn on an account it no longer uses', x);
}
{ // its record is on its way to the disk, and by then who pays is not known any more
  const landed = async (ARm, soon = false) => {
    const sc = await awake(), H = handed(sc), T = timedRig(sc, H, ARm ? { ARm } : {}), own = H.g.authorize, back = H.g.release; let once = true;
    H.g.authorize = (o) => { const v = own(o); if (v.ok && o.hold && once) { once = false; sc.quiet.set('link', NEVER); } return v; };
    if (soon) H.g.release = (r) => { sc.quiet.clear(); for (const w of ['signIn', 'reading']) sc.quiet.set(w, JUST); return back(r); };   // …and is known again by the time the wait is back, its account read since that yes too
    T.arm(); quietly(() => T.ar.fireNow(sc.sid, 'the pool moved it')); await until(() => !once); await sleep(30); const first = soon ? 'soon' : `${T.sent.length} ${H.says.at(-1)} ${Object.keys(H.charged()).length}`;
    if (!soon) { await H.land('link'); await anew(sc, H); } await until(() => T.sent.length > 0, ARm ? 60 : 400); await sleep(10); if (typeof T.ar.stop === 'function') T.ar.stop(); return { first, sent: T.sent.length, paid: paidOn(H.g, sc) };
  };
  const AT = "if (notNow === 'payer-not-known' && !pressed) askAnew(", x = await landed(MU.load(AR_REL, anchored(read(AR_REL), AT, 'if (false) askAnew(', 'a wait put back for no lift'), 'continue-put-back'));
  const g = await landed(), s = await landed(null, true), sx = await landed(MU.load(AR_REL, anchored(anchored(read(AR_REL), 'setImmediate(() => { if (ledgerWaits.get(id) === mine) askHeld([[id, mine]]); });', '', 'known again and not asked'),
    "lift: 'picture-old', places: null };", "lift: 'picture-old', places: [`look:${id}`] };", 'its own place'), 'continue-known-again'), true);   // (that wait stands for one turn of the loop and says no place, so any lift covers it; in the copy it stands on, and an earlier scene's guard, whose own clock looks every five seconds, would let it go)
  ok(g.first === '0 picture-old 0' && g.sent === 1 && g.paid === 'B 1', 'a continue whose record landed when its link was not known any more: nothing is sent or counted, it waits for that link, then for its account read anew (a yes was given on that picture), and goes at that lift', g);
  ok(s.sent === 1 && s.paid === 'B 1', '…and where it is known again by then it is asked again at once', s);
  ok(x.sent === 0 && sx.sent === 0, 'RED (put back and asked by nobody): it never goes', { x, sx });
}
diskBack();
report();
