#!/usr/bin/env node
// ROW B-8c64 (主开发 r19590, the round over the first two commits): A PLACE IN THE LINE OF WHAT WAITS FOR A FULL LIMIT IS KEPT until its turn went, its words fell, or a prompt took them. What else holds a
// packet for a moment (the turn before it on its account, a ledger not written yet) begins no new wait; the continue after a usage limit and the pool's restart stand in the same line; a limit that a person
// takes back takes its loans back; an urgent notice goes first in its own frame; each notice bears the minute it was said. Over the hub of scripts/lib/urgent-packets-world.mjs, with the product's rule
// of one turn at a time on an account. What the rule itself says: test-spend-packets; the incident: test-urgent-and-packets. Every name is made up.
import './scratch.mjs';
import { A, P, SG, C, KEY, LIMITS, MIN, HOUR, ok, part, done, copy, copyOf, inPlace, hm, clock, used, hub, busyDay, from0609 } from './lib/urgent-packets-world.mjs';
const quietDay = () => used([['busy', 1950], ['third', 50]], { first: clock(12, 0) }), DAY = 24 * HOUR;

await part('§1 another hold is no new wait', async () => {
  const three = async (mods = {}) => {
    from0609(); const H = await hub('three', { state: quietDay(), convs: 3, mods }); for (let i = 0; i < 3; i++) await H.say('news for ' + i, {}, i); await H.to(clock(6, 30));
    const each = H.cids.map((c, i) => H.times(i).join()), behind = H.asked.filter((q) => q.why === 'picture-next').length; H.dies(); return { each, behind, line: H.guard.snapshot().budget.line || null };
  };
  const now = await three(), old = await three({ deliver: copyOf('src/server/conversation-deliver.js', [['if (SA.isCapWhy(why)) delete e.packet;', 'delete e.packet;'], ['some((e) => e && (e.capAt || capWaits(e)', 'some((e) => e && (capWaits(e)'], ['return at.length ? Math.min(...at) : null; };', 'return null; };']], 'any-hold-ends-its-place') });
  ok(now.behind > 0 && now.each.join() === '06:14,06:14,06:14' && !now.line, 'three whose turn comes at one moment go one behind the other, each at 06:14, and nobody stands in the line any more', now);
  ok(old.each.some((t) => t !== '06:14') && !!old.line, 'RED (whatever else holds it for a moment ends its place): its five minutes begin again, and at 06:30 it stands in the line yet', old);
});

await part('§2 the continue after a usage limit stands in the same line', async () => {
  const goes = async (reason) => {
    from0609(); const H = await hub('continue', { state: quietDay(), convs: 2 }), s = H.sessions.get('w0'), ask = (hold) => H.guard.authorize({ reason, cid: H.cids[0], session: s, packs: true, hold }), said = []; let at = null;
    for (let t = C.t; t <= clock(6, 40) && !at; t += 30 * 1000) { await H.to(t); const v = ask(false); if (!said.length) said.push(v.why, !!v.packet, H.guard.limitsNow().perIdentityDay.waiting); if (v.ok) { const g = ask(true); H.guard.note({ reason, session: s, identity: g.identity, hold: g.hold }); await H.quiet(); at = hm(C.t); } }
    const b = H.guard.snapshot().budget, out = { at, said, line: b.line || null, loan: (b.identities[KEY].at(-1) || {}).loan === true }; H.dies(); return out;
  };
  const cont = await goes('auto-resume'), restart = await goes('pool-restart'), red = await inPlace(copy('src/spend-packets.js', 'standsInLine = (reason) => goesInPackets(reason) || asksByClock(reason);', 'standsInLine = (reason) => goesInPackets(reason);', 'a-continue-stands-in-no-line'), () => goes('auto-resume'), P);
  ok(cont.at === '06:14' && cont.said.join() === 'day-cap,true,1' && !cont.line && cont.loan && restart.at === '06:14' && restart.loan, 'asked every half minute at a full limit, each is lent its turn after five minutes, and its place ends with it', { cont, restart });
  ok(red.at === null && red.said[1] === false, 'RED (it stands in no line): it is refused for as long as the count stands above the limit', red);
  { // the callers hand what the line needs
    const { src } = await import('./lib/urgent-packets-world.mjs'), hub1 = src('server.js'), pool = src('src/server/usage-pool-engine.js');
    ok(/reason: o && o\.ofPress \? 'bulk-resume' : 'auto-resume'[^\n]*packs: !\(o && o\.ofPress\)/.test(hub1) && (pool.match(/cid: t\.backendSessionId(?: \|\| null)?, packs: true/g) || []).length === 2, 'the continue and both roads of the restart say whose turn it is and that they ask again', (pool.match(/packs: true/g) || []).length);
  }
});

await part('§3 a limit that a person takes back', async () => {
  const frame = (s, o) => A.noteUnattendedSpend(s, { identity: { key: KEY, name: 'Work' }, limits: LIMITS, at: C.t, ...o }).state, WC = (L, limits, more) => L.waitingOverCap(state, limits, C.t + 1000, more).sort().join();
  from0609(); let state = frame(quietDay(), { reason: 'job-notification', print: 'calm', loan: true, rid: 'lent' }); state = frame(state, { reason: 'urgent', rid: 'alarm', by: { cid: 'calm', from: 'job:jb-1', name: 'watch' } });
  const day = { loweredAt: { perIdentityDay: C.t + 1 } }, nought = { ...LIMITS, perIdentityDay: 0 }, less = { ...LIMITS, perIdentityDay: 1500 }, blind = copy('src/spend-authorizer.js', '  if (allOf) return [...new Set(', '  if (false) return [...new Set(', 'a-limit-of-nought-keeps-what-is-lent'), deaf = copy('src/spend-authorizer.js', 'const above = (t, f) => !!(t && t.loan) && stampAt(t) > (Number(loweredAt[f]) || 0),', 'const above = (t) => !!(t && t.loan),', 'a-lowered-limit-keeps-what-is-lent');
  ok(WC(A, LIMITS) === '' && WC(A, nought) === 'alarm,lent' && WC(A, less, day) === 'lent' && WC(A, LIMITS, { loweredAt: { perIdentityHour: C.t + 1 } }) === '', 'a lent packet and an urgent one that wait behind a turn: no limit that stands names them, one of 0 names both, a lowered one names what is lent, and counts for itself alone (the hour\'s was lowered: the day\'s stands)', { stands: WC(A, LIMITS), nought: WC(A, nought), less: WC(A, less, day) });
  ok(!WC(blind, nought).includes('alarm') && WC(deaf, less, day) === '', 'RED (a limit of 0 is judged as any; a loan is above every limit on purpose): they are left there', { nought: WC(blind, nought), less: WC(deaf, less, day) });
  // …and what was paid long ago hides nothing that waits: 300 places were lent in the night, and an ordinary frame waits now
  const night = quietDay(); for (const [i, t] of night.identities[KEY].entries()) if (i % 7 === 0) t.loan = true; state = frame(night, { reason: 'job-notification', print: 'calm', rid: 'plain' });
  ok(WC(A, { ...LIMITS, perIdentityDay: 1800 }, day) === 'plain' && WC(deaf, { ...LIMITS, perIdentityDay: 1800 }, day) === '', 'the loans of the night hide no frame from a lowered limit; RED: they do', WC(A, { ...LIMITS, perIdentityDay: 1800 }, day));
  // the guard hears of the change before whoever asks what is above it
  from0609(); const H = await hub('lowered', { state: quietDay(), convs: 2, codex: { 1: {} } }), s = H.sessions.get('w1'); await H.groups.sendToAgent({ from: H.cids[0], to: H.cids[1], text: 'for a program in a long turn', wake: true }); await H.quiet(); await H.to(clock(6, 15)); const waits = H.frames.length, b0 = H.guard.waitingOverCap().length; let heard = null; const off = SG.onLimitsWritten(() => { heard = H.guard.waitingOverCap().length; });
  const was = { ...H.limits }; H.limits.perIdentityDay = 1500; SG.noteLimitsWritten(was, { ...H.limits }); if (typeof off === 'function') off(); ok(waits === 1 && s._isStreaming && b0 === 0 && heard === 1, 'a packet in a program\'s queue: named by the lowered limit the moment it is written', { waits, b0, heard }); H.dies();
});

await part('§5 an urgent one is in its own frame first', async () => {
  const full = async (mods = {}) => {
    from0609(); const H = await hub('long', { state: quietDay(), convs: 6, mods }), to = H.cids[5]; for (let i = 0; i < 4; i++) await H.groups.sendToAgent({ from: H.cids[i], to, text: `report ${i}: ` + 'the tide and the wind of the day. '.repeat(110), wake: true }); await H.quiet(); const held = H.times(5).length;
    C.t += MIN; await H.say('raid on the north base', { urgent: true }, 5); const first = H.posts.find((p) => p.to === to) || { text: '' }, at = H.times(5)[0] || null; await H.to(clock(6, 40)); const all = H.posts.filter((p) => p.to === to).map((p) => p.text).join(); H.dies();
    return { held, at, raid: first.text.indexOf('raid on the north base'), first: first.text.search(/report \d:/), whole: [0, 1, 2, 3].every((i) => all.includes(`report ${i}:`)), frames: H.times(5) };
  };
  const now = await full(), old = await full({ deliver: copy('src/server/conversation-deliver.js', 'calls(b) - calls(a) || saidAt(a) - saidAt(b)', 'saidAt(a) - saidAt(b)', 'the-oldest-first-always') });
  ok(now.held === 0 && now.at === '06:10' && now.raid >= 0 && now.raid < now.first && now.whole, 'behind four long reports that wait, it goes at its minute, first in the frame; what does not fit follows', now);
  ok(old.at !== '06:10' || old.raid < 0 || old.raid > old.first, 'RED (the oldest first, always): it is read behind the long reports, or cut out of its frame', old);
});

await part('§6 each notice bears the minute it was said', async () => {
  const minutes = async (mods = {}) => { from0609(); const H = await hub('said', { state: quietDay(), convs: 1, mods }); for (const [m, w] of [[9, 'raid'], [11, 'wall'], [13, 'rooms']]) { await H.to(clock(6, m)); await H.say(w); } await H.to(clock(6, 20)); const t = (H.posts[0] || { text: '' }).text; H.dies(); return [...t.matchAll(/^- \[[^\]]*?:(\d\d)[^\]]*\]/gm)].map((x) => x[1]).join(); };
  const now = await minutes(), red = await minutes({ deliver: copy('src/server/conversation-deliver.js', "text: wordsOf(e).text, ts: saidAt(e), ...(isOwed(e) ? { whole: true }", "text: wordsOf(e).text, ts: e.firstAt, ...(isOwed(e) ? { whole: true }", 'the-clock-of-the-bound') });
  ok(now === '09,11,13' && red !== now, 'three of 06:09, 06:11 and 06:13 in the packet of 06:14 say so; RED (the clock of the retry\'s hour): they say another minute', { now, red });
});

await part('§7 a hand-over with nothing left to hand over', async () => {
  const third = async (mods = {}) => {
    from0609(); const H = await hub('nothing-left', { state: quietDay(), convs: 1, mods }); await H.say('the first'); await H.to(clock(6, 14) + 10 * 1000); await H.say('a second within the thirty seconds'); await H.to(clock(6, 16));
    const waits = H.jm.peekNotifs(H.cids[0]).length; H.jm.drainNotifs(H.cids[0]); H.view.changed(); await H.quiet(); await H.to(clock(6, 17)); const told = await H.say('two rooms are lost'); await H.to(clock(6, 45)); const at = H.posts.filter((p) => /two rooms are lost/.test(p.text)).map((p) => hm(p.at)); H.dies(); return { first: H.times()[0], waits, told, at };
  };
  const now = await third(), old = await third({ stash: copyOf('src/server/stash-handover.js', [['const nothing = () => { over(); if (owed && isCap(owed)) capOver(cid, false); };', 'const nothing = over;'], ['for (const c of [...capDue.keys()]) if (!wakeChains.has(c)', 'for (const c of []) if (!wakeChains.has(c)']], 'a-lift-that-hands-over-nothing') });
  ok(now.first === '06:14' && now.waits === 1 && now.at.length === 1 && now.at[0] <= '06:23' && /in \d min/.test(now.told || ''), 'a person\'s prompt took what the hand-over held: the notice that waited beside it is told its lift again, and goes at about the minute its sender was told', now);
  ok(old.at.length === 0, 'RED (it is told its lift once, and by nobody else): it waits for good', old);
});

await part('…and one that another turn holds for a moment', async () => {
  // its words wait in two stores; as their turn comes, an urgent turn of another conversation is out on the same account
  const both = async (mods = {}) => {
    from0609(); const X = await hub('held-both', { state: quietDay(), convs: 2, mods, notRunning: ['c0ffee00-0000-4000-8000-000000000000'] }); await X.say('said while it did not run'); await X.runs(0); await X.to(C.t + 40 * 1000); await X.say('said while it runs');
    const due = X.guard.packetAt(X.cids[0]).at; await X.to(due - 1000); await X.say('an alarm next door', { urgent: true }, 1); await X.to(due + 2 * MIN); const behind = X.asked.some((q) => q.cid === X.cids[0] && q.why === 'picture-next'), mine = X.posts.filter((p) => p.to === X.cids[0]); X.dies();
    return { behind, n: mine.length, whole: mine.some((p) => /said while it did not run/.test(p.text) && /said while it runs/.test(p.text)) };
  };
  const now = await both(), old = await both({ stash: copyOf('src/server/stash-handover.js', [['if (r && r.code === \'spend_refused\' && SA.hasLift(r) && !SA.isPacketWhy(r.why)) capSoon(cid); else capOver(cid, !!(r && r.ok));', 'capOver(cid, !!(r && r.ok));'], ['if (next || (held && held.held && !isCap(held))) capSoon(cid); else capOver(cid, made);', 'if (next) capSoon(cid); else capOver(cid, made);']], 'any-refusal-ends-the-lift') });
  ok(now.behind && now.n === 1 && now.whole, 'both go at that turn\'s end, in one turn', now); ok(old.behind && !old.whole, 'RED (any refusal ends its lift): each store goes for itself', old);
});

await part('§8 the ledger behind the asks', async () => {
  from0609(); const H = await hub('ledger', { state: quietDay(), convs: 2 }), n0 = H.guard.snapshot().budget.identities[KEY].length; await H.say('one', {}, 0); await H.say('two', {}, 1); await H.to(clock(6, 16)); const b = H.guard.snapshot().budget;
  ok(b.identities[KEY].filter((t) => t.at > C.t - DAY).length === n0 + 2 && !b.line && H.posts.length === 2, 'each packet is counted once, whatever held it on the way', { n0, n: b.identities[KEY].length, line: b.line, whys: H.asked.map((q) => q.why) }); H.dies();
  const D = await (async () => { from0609(); const X = await hub('busy', { state: busyDay(), convs: 2 }); await X.say('the busy one', {}, 1); await X.to(clock(7, 20)); X.dies(); return X.times(1); })(); ok(D.join() === '07:09', 'whoever has used its share is heard an hour after its notice, no later', D);
});
done();
