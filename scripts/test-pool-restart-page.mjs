#!/usr/bin/env node
// A PAGE WAS ASKED TO RESTART A CONVERSATION OF A POOL AND DID NOT (B-4b27, 主开发 r16801 / r17021; lane lg-store-writes): it closed at that instant, it sleeps, the message was lost.
//   · a little after the time a restart has to land the move is undone, the conversation says so, and a press behind it has its end
//   · a plain restart of a chat is asked again when its stamp has run out, ONCE, and never where a person's press handed it out; the line says what moves it then. What a pass of the pool decides anew (a move
//     to another provider, a member that was taken out) is asked again by that pass, but rests longer after each miss
//   · a page makes the restarts of one press one after another, whichever call handed them: a later one has that much more time
//   · never asked again in a turn of the conversation, nor of another conversation in its window; what its resume would have read (the carry, the owed line) is taken back
//   · a page asks, at the instant before it ends the conversation, whether that restart is still wanted: one that wakes late ends nothing, opens none that has ended, makes none for a pool that was removed, and
//     cuts no turn that began since; one that was told «yes» and does not end it is waited for no longer than an end takes; a person whose own press it was hears of a question that got no answer
//   · one count is one restart that was made: at the page's «yes», or at the conversation's end for a page that asks nothing
// Beside it: test-pool-restart-gaps (a turn that began while the restart waited; who moves one that waits). The world: scripts/lib/pool-press-world.mjs. Each red copy's anchor is counted here; the copies are
// LOADED and RUN by the slow twin, test-pool-restart-page-reds (this file with POOL_RESTART_REDS=1), but the page's own, which cost nothing. Run: node scripts/test-pool-restart-page.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, ENG, read, eq, world, onFbRec, NOT_MADE, nextSid, pressAt } from './lib/pool-press-world.mjs';

const { ok, report } = checker();
const require = createRequire(import.meta.url), WO = require('../src/write-origin.js');
const RED = process.env.POOL_RESTART_REDS === '1';   // the red copies: loaded and run by the slow twin alone; their anchors are counted here too
const M = mutantCopies('pool-restart-page', REPO);
const loaded = (text, name, file = 'src/server/usage-pool-engine.js') => (RED ? M.load(file, text, name) : null), red = (f, ...a) => (RED ? f(...a) : null);
const engX = (from, to, why, name) => loaded(anchored(ENG, from, to, why), name);
const twoFaults = (one, two, name) => loaded(anchored(anchored(ENG, ...one), ...two), name);
const at = async (ms, f) => { const clock = Date.now; Date.now = () => clock() + ms; try { return await f(); } finally { Date.now = clock; } };   // that much time gone by, as a fact and not a wait
const until = async (w, f, ms = 3000) => { for (let t = 0; t < ms && !f(); t += 25) await w.settle(); return f(); };
const linesOf = (w, sid) => w.cards.filter((c) => c.sid === sid).map((c) => c.text);
const guardOf = (w, answer = () => ({ ok: true })) => { const asked = []; w.eng.spendGuard.authorize = (o) => { asked.push(o.reason); return answer(o); }; w.eng.spendGuard.note = w.eng.spendGuard.release = () => { }; return asked; };

console.log('a page was asked to restart it and did not');
const GONE = 'the page that was asked to restart it did not', gone = (l) => l.filter((x) => x.includes(GONE)).length, never = (l, to = 'DeepSeek') => l.filter((x) => x === NOT_MADE(to)).length;
const THERE = ' was not restarted now, and it need not be: it uses Member A from its next message on.', there = (l) => l.filter((x) => x.endsWith(THERE)).length, undone = (l) => gone(l) + there(l);   // a plain one whose process reads its link by itself
/** the page hears the restart and never makes it; `did`: it does (the conversation ends, another run of it opens); `plain`: the restart is one the page asked the hub for (a pool's
 *  row); `take`: it asks whether it is still wanted, once the time is over; `soon`: at once too, and does nothing with the «yes»; `ended`, `pool`, `cleared`: the conversation has ended by then, its pool was removed, or its window holds another one */
const pageGone = async ({ engM = null, did = false, plain = false, back = false, take = false } = {}) => {
  const sid = nextSid(), w = world({ ...(engM ? { engM } : {}), aHealthy: back, landingMs: 120 }), s = back ? onFbRec(w, sid, { fromModel: 'sonnet' }) : w.mk(sid), first = back ? { ...s._poolFallback } : null; w.client(); await w.pass(); guardOf(w);
  const press = () => (back ? w.mute(() => w.eng.fallbackMoveBack(w.P, [sid])) : pressAt(w, sid));
  if (plain) { w.am.updatePool(w.P, { hot: false }); w.am.setPoolTarget(w.P, w.B); }   // the person moves the pool's default: a pool that restarts sweeps no conversation's own link
  const claimed = plain ? w.mute(() => w.eng.claimColdRestarts([{ serverId: sid, backendSessionId: s.claudeSessionId, name: sid }])) : (press(), null);
  if (!(await until(w, () => s._heldRestartAskedAt > 0))) throw new Error('NOT FORMED: a page was asked');
  const askedAt = (claimed || w.restarts())[0].asked, taken = [];
  if (take) { taken.push(w.eng.takeRestartAsk(sid, askedAt + 1)); if (take === 'soon') taken.push(w.eng.takeRestartAsk(sid, askedAt)); }
  const from = linesOf(w, sid).length, door = press();
  if (take === 'ended') w.sessions.delete(sid); if (take === 'pool') w.mute(() => w.am.remove(w.P)); if (take === 'cleared') s.claudeSessionId = 'cid-another';
  if (did) { w.sessions.delete(sid); w.mk(sid + '-new', w.P, { claudeSessionId: s.claudeSessionId }); }
  await until(w, () => !did && undone(linesOf(w, sid)), did ? 200 : take === 'ended' || take === 'pool' || take === 'cleared' ? 0 : 1500);
  if (take) taken.push(w.eng.takeRestartAsk(sid, askedAt));
  const lines = linesOf(w, sid).slice(from), asked = w.restarts().length, later = did || take ? null : press(); await w.settle();
  const clock = Date.now; let again = null; if (plain) { Date.now = () => clock() + 11 * 60e3; try { await w.pass(); again = w.restarts().length; } finally { Date.now = clock; } }   // the stamp has run out
  return { door, lines, later, taken, stamp: Number(s._heldRestartAskedAt) || 0, again, after: linesOf(w, sid).slice(from + lines.length), asked, still: w.restarts().length, record: back ? eq(s._poolFallback, first) : !(w.metas.get(s.sockName) || {}).poolFallback };
};
const LAST = 'It is not asked again: end the conversation and resume it to move it.', FEW = 'The pool asks again in a few minutes.', NEXT = 'The pool asks again on its next pass.';
const LIMIT = 'The pool asks again when the conversation meets a usage limit. To move it now, end it and resume it.', FORTY = 'The pool asks again in about 40 minutes.';
const pg = await pageGone(), pb = await pageGone({ back: true }), pp = await pageGone({ plain: true }), pd = await pageGone({ did: true });
ok(pg.door.already === 1 && gone(pg.lines) === 1 && never(pg.lines) === 0 && pg.record && pg.asked === 1, '(B-4b27) «Move to» and the page never restarts it: when the time a restart has to land is over, the move is undone and the conversation says so, once for the press and the one behind it', pg);
ok(gone(pb.lines) === 1 && pb.record && pb.asked === 1, '…«Move back» the same, its record as it was', pb);
ok(pg.later.queued === 0 && pg.later.notMade === 1 && !pg.later.already && never(pg.after) === 1 && pg.still === 1, '…pressed again within the ten minutes: never «on its way» nor «queued», one line that nothing moved — and no second restart is asked, for a page that slept may still make the first', pg);
const ppX = await red(pageGone, { plain: true, engM: engX('const to = t.to || accounts.poolCurrent(s3._accountId) || null;', 'const to = null;', 'a choice nobody reads', 'engine-gap-choice-unread') });
ok(pp.door.already === 1 && gone(pp.lines) === 1 && never(pp.lines) === 1 && pp.asked === 0 && pp.again === 0 && pp.lines.some((x) => x.includes(' stays on Member A for now — its move to Member B was not made') && x.endsWith(' ' + LAST)), '…a restart the page asked the hub for itself (a person moves the pool to another member) the same, the press behind it has its end; nobody asks it again, and the line says so', pp);
if (RED) ok(there(ppX.lines) === 1, 'CONTROL (loaded, run): an engine copy that judges it by the conversation\'s own link says that it is there already ⇒ the leg goes RED', ppX.lines);
/** a choice that names the member it is with already, made again when the stamp has run out, and not made by the page a second time → the lines */
const twice = async (engM = null) => {
  const sid = nextSid(), w = world({ ...(engM ? { engM } : {}), landingMs: 40 }), s = w.mk(sid), clock = Date.now, n = () => undone(linesOf(w, sid)), claim = () => w.mute(() => w.eng.claimColdRestarts([{ serverId: sid, backendSessionId: s.claudeSessionId }])); w.client(); await w.pass(); claim(); await until(w, n, 600);
  Date.now = () => clock() + 11 * 60e3; try { claim(); await until(w, () => n() === 2, 600); } finally { Date.now = clock; } return n();
};
const tw = await twice(), twX = await red(twice, engX('    _restartSaid.delete(t.serverId);   // a new ask: what comes of it is said again\n', '', 'a second one nobody hears of', 'engine-gap-said-once'));
ok(tw === 2, '…one that names the member its link names already need not be restarted, and says so; made again and not made again: said again', { tw });
if (RED) ok(twX === 1, 'CONTROL (loaded, run): an engine copy that takes it for the same wait is silent', { twX });
ok(!pd.lines.length && pd.asked === 1, '…the page made it: nothing is said', pd);
/** a plain restart no page makes, of a process that holds another member, and the ten minutes gone by, three times over; `pressed`: a person's press handed it to its own page; `mode`: a terminal's; `cleared`: its window holds another conversation when the ten minutes are over (`early`: before the page's time is) → [asked, said so] after each */
const rounds = async ({ engM = null, pressed = false, turn = 0, mode = 'chat', cleared = false } = {}) => {   // turn: at that round the conversation runs a turn when the ten minutes are over
  const sid = nextSid(), w = world({ ...(engM ? { engM } : {}), landingMs: 40 }), s = Object.assign(onFbRec(w, sid, { fromModel: 'sonnet' }), { mode }), got = [], out = [], owed = [], clock = Date.now, keeps = () => [w.eng._crossPlacementOwed.has(s.claudeSessionId), w.eng._crossLinesOwed.has(s.claudeSessionId)]; w.client(); await w.pass(); guardOf(w);
  w.mute(() => w.eng.sendColdRestart(w.P, [{ serverId: sid, backend: 'claude', backendSessionId: s.claudeSessionId, to: w.A, ...(pressed ? { toPage: (m) => got.push(m) } : {}) }], Date.now(), pressed ? { pressed: WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } }) } : {}));
  if (cleared === 'early') s.claudeSessionId = 'cid-another'; owed.push(keeps()); const n = () => w.restarts().length + got.length, ends = () => linesOf(w, sid).filter((x) => x.includes(GONE));
  for (let i = 1; i <= 3; i++) { await until(w, () => ends().length >= n(), 600); out.push([n(), ends().length]); if (i === 1) { owed.push(keeps()); if (cleared) s.claudeSessionId = 'cid-another'; } if (i === turn) s._isStreaming = true; Date.now = () => clock() + i * 11 * 60e3; try { await w.pass(); if (i === turn) { out.push('in its turn: ' + n()); s._isStreaming = false; await w.pass(); } } finally { Date.now = clock; } }
  return { out, owed, first: ends()[0] || '', last: ends().pop() || '' };
};
const ro = await rounds(), rp = await rounds({ pressed: true }), roX = await red(rounds, { engM: engX("  if (t.again || !s || s.mode !== 'chat' ||", "  if (!s || s.mode !== 'chat' ||", 'a restart asked without end', 'engine-gap-without-end') }), rpX = await red(rounds, { pressed: true, engM: engX(' else if (!byPerson) oweRestart(', ' else oweRestart(', 'a press the pool repeats', 'engine-gap-press-repeated') });
ok(ro.first.endsWith(' ' + FEW) && eq(ro.out, [[1, 1], [2, 2], [2, 2]]) && ro.last.endsWith(' ' + LIMIT), 'a plain restart its page never makes is asked ONE more time, and the line then says what moves it: a limit it meets, or the person', ro);
ok(eq(ro.owed, [[true, true], [false, false]]), '…what the page\'s resume would have read — where it lands, the line «restarted on …» — is taken back with it', ro.owed);
const rt = await rounds({ turn: 1 }), rtX = await red(rounds, { turn: 1, engM: engX('(inTurnOf(s) || restartInFlight(s, now) ||', '((turn && inTurnOf(s)) || restartInFlight(s, now) ||', 'a turn nobody looks at', 'engine-gap-again-in-a-turn') });
ok(eq(rt.out.slice(0, 3), [[1, 1], 'in its turn: 1', [2, 2]]), '…never in a turn of the conversation: a turn that runs when the ten minutes are over is waited for', rt.out);
if (RED) ok(rtX.out[1] === 'in its turn: 2', 'CONTROL (loaded, run): an engine copy that does not look asks for the restart in that turn, and it would be cut ⇒ the leg goes RED', rtX.out);
const roK = await red(rounds, { engM: twoFaults(['if (carried && _crossPlacementOwed.get(conv) === carried) _crossPlacementOwed.delete(conv);', '', 'a carry left behind'], ['if (plain && owed && owed.fromSid === t.serverId && owed.at >= place.at) _crossLinesOwed.delete(conv);', '', 'a line left behind'], 'engine-gap-left-behind') });
if (RED) ok(eq(roK.owed[1], [true, true]), 'CONTROL (loaded, run): an engine copy that takes nothing back leaves both to the next resume ⇒ the leg goes RED', roK.owed);
ok(eq(rp.out, [[1, 1], [1, 1], [1, 1]]) && rp.last.endsWith(' ' + LIMIT), '…one a person\'s press handed out is asked no second time, by nobody', rp);
if (RED) ok(roX.out[2][0] === 3 && rpX.out[1][0] === 2, 'CONTROL (loaded, run): an engine copy without that end asks every ten minutes, and one that keeps the person\'s as well asks that once more ⇒ the legs go RED', { roX, rpX });
const rm = await rounds({ mode: 'terminal' }), rmX = await red(rounds, { mode: 'terminal', engM: engX("  if (t.again || !s || s.mode !== 'chat' ||", '  if (t.again || !s ||', 'a terminal kept', 'engine-gap-terminal-again') });
ok(eq(rm.out, [[1, 1], [1, 1], [1, 1]]) && rm.last.endsWith(' ' + LAST), '(主开发 r17021) …nor one of a terminal, whose turns the hub does not see: the person alone moves it, and its line says so', rm);
if (RED) ok(rmX.out[1][0] === 2, 'CONTROL (loaded, run): an engine copy that keeps it asks for it again, in a turn or not', rmX);
const rc = await rounds({ cleared: true }), rcX = await red(rounds, { cleared: true, engM: engX('(s.claudeSessionId || s.backendSessionId || null) === t.backendSessionId && poolStands(poolId);', 'poolStands(poolId);', 'whatever its window holds', 'engine-gap-another-conversation') });
ok(eq(rc.out, [[1, 1], [1, 1], [1, 1]]), '…nor one whose window holds another conversation by then', rc.out);
if (RED) ok(rcX.out[1][0] === 2, 'CONTROL (loaded, run): an engine copy that does not look asks its page to restart what was cleared away', rcX.out);
const re = await rounds({ cleared: 'early' }), reX = await red(rounds, { cleared: 'early', engM: engX(" || convHeld(s) !== t.backendSessionId || passAsks(", ' || passAsks(', 'kept for another', 'engine-gap-kept-for-another') });
ok(eq(re.out, [[1, 1], [1, 1], [1, 1]]) && re.first.endsWith(' ' + LIMIT), '…and where that came before the page\'s time was over, the line in the new conversation promises no second ask', re);
if (RED) ok(reX.first.endsWith(' ' + FEW) && reX.out[1][0] === 1, 'CONTROL (loaded, run): an engine copy that keeps it all the same promises one, and none comes', reX);
/** what a pass of the pool decides anew, and no page ever makes: a move to another provider under «allow» (`move`), a conversation whose process holds a member the person took out of the pool (`out`: the members' sweep, at the head of each pass; `hour`: refused by the hour's limit at first).
 *  The pool looks again and again for fifty minutes (`cleared`: from that minute on the window holds another conversation) → at which of them a page was asked, and the line after each */
const LOOKS = [0, 10, 20, 30, 45, 50];
const again = async (kind, engM = null, hour = false, cleared = 0, due = [0, 10, 50]) => {   // due: where an ask is to come, and is waited for
  const w = world({ ...(engM ? { engM } : {}), ...(kind === 'move' ? { cross: 'allow' } : { bHealthy: true }), landingMs: 40 }), s = w.mk(nextSid(), w.P, kind === 'out' ? { _heldPoolMember: w.A } : {}), sid = s._webuiId, asked = [], lines = []; let room = !hour; w.client(); guardOf(w, () => (room ? { ok: true } : { ok: false, why: 'hour-cap' }));
  if (kind === 'out') { w.am.poolMemberOfSession = () => ({ id: w.A, held: true, origin: 'stamp' }); w.am.updatePool(w.P, { members: [w.B] }); }
  for (const min of LOOKS) await at(min * 60e3, async () => {
    if (cleared === min && cleared) s.claudeSessionId = 'cid-another'; const n = w.restarts().length, l = linesOf(w, sid).length; if (kind === 'out') { await w.am.displaySettled(); w.mute(() => w.eng.sweepNonMemberLinks()); } await w.pass(); w.mute(() => w.eng.pumpFallbackMoves()); await until(w, () => w.restarts().length > n || !room, engM || due.includes(min) ? 1500 : 75); if (w.restarts().length > n) { asked.push(min); await until(w, () => linesOf(w, sid).length > l, 1500); }
    lines.push(...linesOf(w, sid).slice(l)); room = true;
  }); return { asked, lines };
};
const NO_REST = ['until: at + (n > 1 ? Math.min(FALLBACK_REFUSED_BACKOFF_MAX_MS, HELD_RESTART_GAP_MS * 2 ** n) : HELD_RESTART_GAP_MS) });', 'until: at + HELD_RESTART_GAP_MS });', 'a miss like the first'], EVERY = engX(...NO_REST, 'engine-gap-every-ten-minutes');
const am = await again('move'), amX = await red(again, 'move', EVERY), ao = await again('out'), aoX = await red(again, 'out', EVERY), GAVE = (r) => r.lines.filter((x) => x.includes(GONE));
ok(eq(am.asked, [0, 10, 50]) && GAVE(am).length === 3 && GAVE(am)[0].endsWith(' ' + FEW) && GAVE(am)[1].endsWith(' ' + FORTY), '(主开发 r17021) a move to another provider under «allow» that no page makes: asked again when its stamp has run out, and from the second miss on it rests, twice as long each time; the line says how long', am);
ok(eq(ao.asked, [0, 10, 50]) && GAVE(ao).length === 3 && GAVE(ao)[0].includes(' stays on Member A for now — its move to Member B was not made') && GAVE(ao)[0].endsWith(' ' + FEW) && GAVE(ao)[1].endsWith(' ' + FORTY), '…of a conversation whose process holds a member that was taken out of the pool the same: the pool takes it off that one at every pass, and the line never says that it is not asked again', ao);
if (RED) ok([amX, aoX].every((r) => r.asked.length > 4), 'RED (the round\'s own find; loaded, run): an engine copy without that rest asks at the end of every stamp, a line in the conversation each time', { amX, aoX });
const ac = await again('move', null, false, 20, [0, 10, 20, 30]), acX = await red(again, 'move', engX('m.to === to && m.conv === convHeld(activeSessions.get(sid)) ?', 'm.to === to ?', 'a rest of the window\'s', 'engine-gap-rest-of-another'), false, 20);
ok(eq(ac.asked, [0, 10, 20, 30]), '…the rest is that conversation\'s own: another one in its window is asked for at once, and its misses are counted anew', ac);
if (RED) ok(!acX.asked.includes(20), 'CONTROL (loaded, run): an engine copy whose rest is the window\'s holds the new conversation back, without a word', acX);
const ah = await again('out', null, true, 0, [10, 20]), ahX = await red(again, 'out', engX(' || t.byPass === true || (!!s && !s.host && outsidePool(poolId, s, heldPoolMemberFor(s, poolId)));', ' || t.byPass === true;', 'a member nobody misses', 'engine-gap-left-the-pool'), true);
ok(!!ah.lines[0] && ah.lines[0].includes(" this hour's limit") && ah.lines[0].endsWith(' ' + NEXT) && ah.asked[0] === 10, '…refused by the hour\'s limit, its line says that the pool asks again on its next pass, and it does', ah);
if (RED) ok(!!ahX.lines[0] && ahX.lines[0].endsWith(' ' + LIMIT) && ahX.asked[0] === 10, 'CONTROL (loaded, run): an engine copy that does not look says that only a limit makes the pool ask, and the pool asks at its next pass', ahX);
/** a page makes one answer's restarts one after another: three handed out at once, the third with no id a page could resume → who was told, what the page asks for, and which are a person's own; `pool`: the pool asks for
 *  the first two itself; `press`: a person's one press hands them out in two calls */
const list = async (engM = null, by = null) => {
  const w = world({ ...(engM ? { engM } : {}), landingMs: 40 }), ids = [nextSid(), nextSid(), nextSid()]; for (const id of ids) w.mk(id); w.client(); await w.pass();
  if (by) guardOf(w); const pressed = by === 'press' ? WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } }) : null, send = (some) => w.mute(() => w.eng.sendColdRestart(w.P, some.map((id) => ({ serverId: id, backend: 'claude', backendSessionId: w.sessions.get(id).claudeSessionId, to: w.A })), Date.now(), { pressed }));
  if (by) { if (pressed) { send([ids[0]]); send([ids[1]]); } else send(ids.slice(0, 2)); } const r = by ? w.restarts() : w.mute(() => w.eng.claimColdRestarts(ids.map((id, i) => ({ serverId: id, backendSessionId: i < 2 ? w.sessions.get(id).claudeSessionId : null })))); await until(w, () => undone(linesOf(w, ids[0]))); await until(w, () => false, 150);
  return { told: ids.map((id) => undone(linesOf(w, id))), asked: r.map((t) => !!t.asked), own: r.map((t) => t.tell === true) };
};
const li = await list(), liX = await red(list, engX('+ nth * PAGE_RESTART_MS', '', 'every one judged as the first', 'engine-gap-the-whole-list-at-once'));
ok(eq(li, { told: [1, 0, 0], asked: [true, true, false], own: [true, true, false] }), 'of a list its page works through, a later one has that much more time, and one with no id is watched by nobody', { li });
if (RED) ok(eq(liX.told, [1, 1, 0]), 'CONTROL (loaded, run): an engine copy that judges all as the first says of the second that it was not done', { liX });
const lp = await list(null, 'pool'), lpX = await red(list, engX('nth: handedBefore(pressed, out.page.length)', 'nth: 0', 'every one of the pool\'s judged as the first', 'engine-gap-the-pools-list-at-once'), 'pool');
ok(eq(lp.told, [1, 0, 0]) && eq(lp.own, [false, false]), '…and of a list the pool hands its page the same, none of them marked as a person\'s own', { lp });
const lh = await list(null, 'press'), lhX = await red(list, engX('nth: handedBefore(pressed, out.page.length)', 'nth: out.page.length', 'each call counted for itself', 'engine-gap-one-press-two-calls'), 'press');
ok(eq(lh.told, [1, 0, 0]) && eq(lh.own, [true, true]), '(主开发 r17021) …and of one press that hands them out in two calls the same: its page makes them one after another', { lh });
if (RED) ok(eq(lhX.told, [1, 1, 0]), 'CONTROL (loaded, run): an engine copy that counts each call for itself says of the second that it was not done', { lhX });
if (RED) ok(eq(lpX.told, [1, 1, 0]), 'CONTROL (loaded, run): an engine copy that judges all of the pool\'s as the first says the same of the second', { lpX });
const ts = await pageGone({ take: 'soon' }), te = await pageGone({ take: 'ended' }), teX = await red(pageGone, { take: 'ended', engM: twoFaults([' || !s || s._heldRestartAskedAt !== r.at || !poolStands(s._accountId)) return false;', ') return false;', 'a conversation nobody looks for'], ['  if (r.conv && r.conv !== convHeld(s)) {', '  if (false) {', 'what its window holds, looked at by nobody'], 'engine-gap-opens-an-ended-one') }), tp = await pageGone({ take: 'pool' }), tpX = await red(pageGone, { take: 'pool', engM: engX(' || s._heldRestartAskedAt !== r.at || !poolStands(s._accountId)) return false;', ' || s._heldRestartAskedAt !== r.at) return false;', 'a pool nobody looks for', 'engine-gap-pool-gone-page') }), tl = await pageGone({ take: 'late' }), tlX = await red(pageGone, { take: 'late', engM: engX('if (!r || r.hub || r.over || r.at !== Number(asked)', 'if (!r || r.hub || r.at !== Number(asked)', 'a restart given up and still wanted', 'engine-gap-late-page') });
const tsX = await red(pageGone, { take: 'soon', engM: engX('Math.min(PAGE_RESTART_MS, fallbackLandingMs)', 'HELD_RESTART_GAP_MS', 'a yes that ends every look', 'engine-gap-yes-for-ever') });
ok(eq(ts.taken, [false, true, false]) && gone(ts.lines) === 1 && ts.record, 'the page asks whether its restart is still wanted: yes in time, never for another ask; one that was told «yes» and did not end it is given up like any other, and asked for later: no', ts);
if (RED) ok(!gone(tsX.lines), 'CONTROL (loaded, run): an engine copy that waits for that page as long as its stamp stands says nothing, and the move stays half made ⇒ the leg goes RED', tsX.lines);
/** a turn begins before the page asks: of a person's «Move to»; of the pool's own restart (`plain`; `again`: its one more ask); `result`: of one that was asked at a turn's `result`, before the conversation went idle → what the page is told, what is said, and what was asked in that turn and after it */
const turnSince = async ({ engM = null, plain = false, again: more = false, result = false } = {}) => {
  const sid = nextSid(), w = world({ ...(engM ? { engM } : {}), landingMs: 120 }), s = plain ? onFbRec(w, sid, { fromModel: 'sonnet' }) : w.mk(sid); w.client(); await w.pass(); guardOf(w); if (result) { s._isStreaming = true; w.mute(() => w.eng.noteTurnEnd(s, { type: 'result', subtype: 'success' })); }
  if (plain) w.mute(() => w.eng.sendColdRestart(w.P, [{ serverId: sid, backend: 'claude', backendSessionId: s.claudeSessionId, to: w.A, ...(more ? { again: true } : {}) }])); else pressAt(w, sid);
  if (!(await until(w, () => s._heldRestartAskedAt > 0 && w.restarts().length === 1))) throw new Error('NOT FORMED: a page was asked'); if (result) { s._isStreaming = false; w.mute(() => w.eng.noteTurnStopped(s)); }
  s._isStreaming = true; const wanted = w.mute(() => w.eng.takeRestartAsk(sid, w.restarts()[0].asked)); await until(w, () => false, 200);
  const said = linesOf(w, sid).filter((x) => x.includes(GONE) || /^Could not move|middle of a turn/.test(x)), mid = w.restarts().length; s._isStreaming = false; await w.pass(); w.mute(() => w.eng.pumpFallbackMoves()); await until(w, () => w.restarts().length > mid, (plain && engM) || more ? 200 : 1500);
  return { wanted, said, mid, asked: w.restarts().length };
};
const tt = await turnSince(), tq = await turnSince({ plain: true }), ttX = await red(turnSince, { engM: engX('  if (r.turn !== null && inTurnOf(s) && turnMark(s) !== r.turn) {', '  if (false) {', 'a turn nobody looks at', 'engine-gap-yes-in-a-turn') }), tqX = await red(turnSince, { plain: true, engM: engX(' || oweRestart(poolId, t, s, { turn: true })) return', ') return', 'a turn that ends it', 'engine-gap-page-turn-drops') });
ok(eq(tt, { wanted: false, said: [], mid: 1, asked: 2 }) && eq(tq, tt), '…asked in a turn that began since: no. The restart gives way to that turn as the hub\'s own does, a person\'s press and the pool\'s own alike: nothing is said, and it is asked again when the turn is over', { tt, tq });
if (RED) ok(ttX.wanted === true && tqX.asked === 1, 'CONTROL (loaded, run): an engine copy that does not look says yes, and the page cuts that turn; one that does not keep it asks no more', { ttX, tqX });
const tm = await turnSince({ plain: true, again: true });
ok(tm.wanted === false && tm.asked === 1 && tm.said.length === 1 && tm.said[0].includes(' was not made: it was in the middle of a turn. ') && tm.said[0].endsWith(' ' + LIMIT), '(主开发 r17021) …at the pool\'s one more ask the same «no», and that was the last: its line says so and what moves it', { tm });
const tz = await turnSince({ plain: true, result: true }), tzX = await red(turnSince, { plain: true, result: true, engM: engX('    if (session) noteTurnOver(session);   // B-4b27: turnMark — a place taken', '    // B-4b27: turnMark — a place taken', 'a stop that ends no turn', 'engine-gap-page-result') });
ok(eq(tz, tq), '(主开发 r17021) …and where the page was asked at a turn\'s `result`, before the conversation went idle, the turn that begins after it is another one: no', { tz });
if (RED) ok(tzX.wanted === true, 'RED (the round\'s own find; loaded, run): an engine copy whose stop ends no turn says yes, and the page cuts that one', { tzX });
/** …but a restart the person handed to that page is the person's own: it is made in a turn too */
const own = async () => { const sid = nextSid(), w = world({}), s = w.mk(sid); w.client(); await w.pass(); const [{ asked }] = w.mute(() => w.eng.claimColdRestarts([{ serverId: sid, backendSessionId: s.claudeSessionId }])); s._isStreaming = true; return w.eng.takeRestartAsk(sid, asked); };
ok((await own()) === true, '…a restart the person\'s own page asked the hub for is made in a turn as well: the press saw it');
/** a restart a person's press handed out is refused by the guard, of a process that holds another member → its line; `kept`: one of the pool's own is kept there already, for the end of a turn */
const refused = async (engM = null, kept = false) => {
  const sid = nextSid(), w = world(engM ? { engM } : {}), s = onFbRec(w, sid, { fromModel: 'sonnet' }); let room = true; s.clients = new Map([[{ readyState: 1, send() { } }, {}]]); await w.pass(); guardOf(w, () => (room ? { ok: true } : { ok: false, why: 'spend-control-reached' }));
  if (kept) { w.mute(() => w.eng.sendColdRestart(w.P, [{ serverId: sid, backend: 'claude', backendSessionId: s.claudeSessionId, to: w.A }])); s._isStreaming = true; if (w.mute(() => w.eng.takeRestartAsk(sid, s._heldRestartAskedAt)) !== false || s._heldRestartAskedAt) throw new Error('NOT FORMED: it gave way to the turn'); } room = false;
  w.mute(() => w.eng.sendColdRestart(w.P, [{ serverId: sid, backend: 'claude', backendSessionId: s.claudeSessionId, to: w.A, toPage: () => { } }], Date.now(), { pressed: WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } }) })); return linesOf(w, sid).pop() || '';
};
const rr = [await refused(), await refused(null, true)], rrX = [await red(refused, engX(' : keptNow(poolId, t) ? 1 : null;', ' : keptNow(poolId, t) ? 1 : 0;', 'a pass promised to all', 'engine-gap-press-promised')), await red(refused, engX(' : keptNow(poolId, t) ? 1 : null;', ' : null;', 'the one that is kept forgotten', 'engine-gap-kept-forgotten'), true)];
ok(rr[0].endsWith(' ' + LIMIT) && rr[1].endsWith(' ' + FEW), 'a person\'s press the guard refuses is asked again by nobody, and its line says what moves it; where one of the pool\'s own is kept already, for a turn to end, the pool does ask again', { rr });
if (RED) ok(rrX[0].endsWith(' ' + NEXT) && rrX[1].endsWith(' ' + LIMIT), 'RED (the release\'s words; loaded, run): an engine copy that promises the pool\'s next pass — CONTROL: one that forgets the one that is kept says that nobody asks', { rrX });
/** …and one the person's page was handed takes the place of the pool's own that is kept: not made, it is asked again by nobody → [its line's end, how often the pool asked a page] */
const overtaken = async (engM = null) => {
  const sid = nextSid(), w = world({ ...(engM ? { engM } : {}), landingMs: 40 }), s = onFbRec(w, sid, { fromModel: 'sonnet' }); w.client(); await w.pass(); guardOf(w);
  w.mute(() => w.eng.sendColdRestart(w.P, [{ serverId: sid, backend: 'claude', backendSessionId: s.claudeSessionId, to: w.A }])); s._isStreaming = true; if (w.mute(() => w.eng.takeRestartAsk(sid, s._heldRestartAskedAt)) !== false || s._heldRestartAskedAt) throw new Error('NOT FORMED: the pool\'s own gave way to the turn'); s._isStreaming = false;
  w.mute(() => w.eng.claimColdRestarts([{ serverId: sid, backendSessionId: s.claudeSessionId }])); await until(w, () => gone(linesOf(w, sid)), 600); await at(11 * 60e3, () => w.pass());
  return [(linesOf(w, sid).pop() || '').endsWith(' ' + LIMIT), w.restarts().length];
};
const ov = await overtaken(), ovX = await red(overtaken, engX('  if (plain) _restartsOwed.delete(t.serverId);\n', '', 'the older one left', 'engine-gap-older-left'));
ok(eq(ov, [true, 1]), 'a restart the person\'s page was handed and did not make is the last one, though one of the pool\'s own was kept before it', { ov });
if (RED) ok(ovX[1] === 2, 'CONTROL (loaded, run): an engine copy that leaves that one asks again', { ovX });
/** what is COUNTED, by the real guard: [counted, held] at the ask, and after its end: the page is told «no» in a turn (`turn`), its socket is gone (`send`), it never does it (`never`), it is told «yes» (`yes`), it is one from before that asks nothing and
 *  ends the conversation, which then runs again (`before`), the person ends the conversation and the page is told «no» (`ended`: and does its next start say that it was restarted), the page is told «yes», ends it and its new start is not there yet when the time is over (`late`: and do its line and its place still wait for it); `never` and then «yes» at the pool's one more ask (`second`) */
const counted = async (how, engM = null) => {
  const sid = nextSid(), w = world({ ...(engM ? { engM } : {}), aHealthy: true, landingMs: 40 }), s = onFbRec(w, sid, { fromModel: 'sonnet' }), G = w.eng.spendGuard, now = () => { const x = G.snapshot(); return [Object.values(x.budget.identities || {}).reduce((n, l) => n + l.length, 0), x.holdsOpen]; }, was = now(); w.client(); await w.pass();
  if (how === 'send') s.clients = new Map([[{ readyState: 1, send() { throw new Error('gone'); } }, {}]]); w.mute(() => w.eng.sendColdRestart(w.P, [{ serverId: sid, backend: 'claude', backendSessionId: s.claudeSessionId, to: w.A }])); const asked = now(), take = () => w.mute(() => w.eng.takeRestartAsk(sid, s._heldRestartAskedAt)); let ends = null;
  if (how === 'turn') { s._isStreaming = true; take(); } if (how === 'yes') take(); if (how === 'before' || how === 'ended') { w.sessions.delete(sid); if (how === 'before') w.mk(sid + '-new', w.P, { claudeSessionId: s.claudeSessionId }); else take(); await until(w, () => !now()[1], 600); } if (how === 'never' || how === 'second') await until(w, () => gone(linesOf(w, sid)), 600);
  if (how === 'late') { if (take() !== true) throw new Error('NOT FORMED: the page was not told «yes»'); w.sessions.delete(sid); await new Promise((r) => setTimeout(r, 160)); }   // four times the page's time here
  if (how === 'second') await at(11 * 60e3, async () => { await w.pass(); take(); ends = now(); }); const r = [asked, ends || now()].map((x) => x.map((n, i) => n - was[i])); return how === 'ended' ? [...r, w.eng._crossLinesOwed.has(s.claudeSessionId)] : how === 'late' ? [...r, w.eng._crossLinesOwed.has(s.claudeSessionId), w.eng._crossPlacementOwed.has(s.claudeSessionId)] : r;
};
const HOWS = ['turn', 'send', 'never', 'yes', 'before', 'ended', 'late', 'second'], cn = []; for (const how of HOWS) cn.push(await counted(how));
ok(eq(cn, [[[0, 1], [0, 0]], [[0, 0], [0, 0]], [[0, 1], [0, 0]], [[0, 1], [1, 0]], [[0, 1], [1, 0]], [[0, 1], [0, 0], false], [[0, 1], [1, 0], true, true], [[0, 1], [1, 0]]]), '(主开发 r17021) one count is one restart that was made: the ask holds a slot of the ceiling and counts nothing; the page\'s «yes» counts it, or the conversation running again where the page asks nothing; a «no», a page that is gone, one that never does it and a conversation somebody ended give the slot back, and that one\'s next start does not say that it was restarted; the one its page ended after its «yes» does, on the account it was judged for, however late it comes', cn);
const AT_ASK = engX('_boundHolds.add(held); } else place.settle(true);', '_boundHolds.add(held); } place.settle(true);', 'counted at the ask', 'engine-gap-counted-at-the-ask'), NOT_BACK = twoFaults(['clearTimeout(timer); place.settle(false); takenBack(); s._heldRestartAskedAt = 0; letRest(', 'clearTimeout(timer); takenBack(); s._heldRestartAskedAt = 0; letRest(', 'a slot nobody gives back'], ['cur = _restartsOut.get(t.serverId); place.settle(made);', 'cur = _restartsOut.get(t.serverId);', 'nor at the end'], 'engine-gap-slot-kept'), ANY_END = engX('!== s, made = ended && [', '!== s, made = ended || [', 'an end is a restart', 'engine-gap-any-end');
const cnX = [await red(counted, 'never', AT_ASK), await red(counted, 'turn', NOT_BACK), await red(counted, 'before', NOT_BACK), await red(counted, 'ended', ANY_END), await red(counted, 'late', engX(' && !place.yes && (!cur ||', ' && (!cur ||', 'taken back behind a yes', 'engine-gap-late-start'))];
if (RED) ok(eq(cnX, [[[1, 0], [1, 0]], [[0, 1], [0, 1]], [[0, 1], [0, 1]], [[0, 1], [1, 0], true], [[0, 1], [1, 0], false, false]]), 'RED (the release; loaded, run): an engine copy that counts at the ask counts one nobody made — CONTROL: one that settles nothing holds the slot, and never counts the restart a page from before made; one that takes any end for a restart counts the person\'s; one that forgets the «yes» lets a late start land by the rules and say nothing', cnX);
ok(eq(tl.taken, [false, false]) && gone(tl.lines) === 1, '…a page that wakes when the time is over is told no: its move was undone', tl);
if (RED) ok(eq(tlX.taken, [false, true]), 'CONTROL (loaded, run): an engine copy that says yes to it lets the page end the conversation for a move that is no more ⇒ the leg goes RED', tlX);
const tc = await pageGone({ take: 'cleared' }), tcX = await red(pageGone, { take: 'cleared', engM: engX('  if (r.conv && r.conv !== convHeld(s)) { if (r.drop) r.drop(); return false; }', '', 'whatever the window holds', 'engine-gap-yes-for-another') });
ok(eq(tc.taken, [false, false]) && tc.stamp === 0 && tc.record, '…and of one whose window holds another conversation by then: no, for that page would end that one; the move is undone, and the pool may decide anew', { tc });
if (RED) ok(eq(tcX.taken, [false, true]), 'CONTROL (loaded, run): an engine copy that does not look says yes, and the person\'s new conversation is ended', { tcX: tcX.taken });
ok(eq(te.taken, [false, false]) && eq(tp.taken, [false, false]), '…and of a conversation that has ended meanwhile: no, for that page would open it again; and of one whose pool was removed: no, it runs on as it is', { te: te.taken, tp: tp.taken });
if (RED) ok(eq(teX.taken, [false, true]) && eq(tpX.taken, [false, true]), 'CONTROL (loaded, run): engine copies that do not look say yes', { teX: teX.taken, tpX: tpX.taken });
/** the account routes of the REAL hub over a world, and a call of one → [code, body] */
const routesOf = (w, mod = require('../src/server/account-usage-routes.js')) => {
  const handlers = new Map(), put = (k) => (p, h) => handlers.set(k + ' ' + p, h), root = scratchDir('pool-restart-page-routes'); fs.mkdirSync(path.join(root, 'data'), { recursive: true });
  w.mute(() => mod.create({ app: { get: put('GET'), post: put('POST'), put: put('PUT'), delete: put('DELETE'), patch: put('PATCH'), use() { }, locals: {} }, rootDir: root, HOST: '127.0.0.1', CLAUDE_CMD: 'claude', NODE_CMD: 'node', CLAUDE_SUBSCRIPTION_LOGIN_HELPER: '/dev/null', activeSessions: w.sessions, auth: { enabled: false }, engine: w.eng,
    serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(), buildClaudeSubscriptionLoginCommand: () => 'true', getAccounts: () => w.am, getHosts: () => null, getMounts: () => null, getTelemetry: () => ({ ingestRemote: () => 0, centralSummary: () => ({}) }), getUsageHistory: () => null, getLoginExpiryWatch: () => ({ sweep: () => ({ resolved: [] }) }) }));
  return async (route, body, { headers = { 'sec-fetch-site': 'same-origin' }, params = {} } = {}) => { let code = 200, out = null; const res = { json: (o) => { out = o; return res; }, status: (c) => { code = c; return res; } }; await w.mute(async () => handlers.get(route)({ params, body, headers, socket: {} }, res)); return [code, out]; };
};
/** the page's question through its route: a person's page is answered, a bearer is refused */
const door = async () => {
  const sid = nextSid(), w = world({}), s = w.mk(sid), call = routesOf(w); w.client(); await w.pass();
  const [{ asked }] = w.mute(() => w.eng.claimColdRestarts([{ serverId: sid, backendSessionId: s.claudeSessionId }]));
  const ask = async (headers) => { const [code, body] = await call('POST /api/accounts/pool-restart/take', { sid, asked }, { headers }); return [code, !!(body && body.ok), !!(body && body.wanted)]; };
  return { bearer: await ask({ authorization: 'Bearer ' + ['demo', '-key-', '0003'].join('') }), page: await ask({ 'sec-fetch-site': 'same-origin' }) };
};
const dr = await door();
ok(eq(dr, { bearer: [403, false, false], page: [200, true, true] }), 'the question\'s route: a person\'s page is answered, any bearer is refused by name', dr);
/** a member taken out in the members dialog, the default moved off it with a conversation that follows it → [handed to the page, marked as being restarted] */
const narrowed = async (hot, mod) => {
  const sid = nextSid(), w = world({ bHealthy: true }), s = w.mk(sid); await w.pass(); w.am.updatePool(w.P, { hot }); w.am.setPoolTarget(w.P, w.A); fs.unlinkSync(w.am.sessionPoolLinkPath(w.P, sid)); s._heldRestartAskedAt = 0;
  const [code, body] = await routesOf(w, mod)('PATCH /api/accounts/pool/:id', { members: [w.B] }, { params: { id: w.P } }); if (code !== 200 || !body || !body.retargeted) throw new Error('NOT FORMED: the default moved ' + JSON.stringify([code, body])); return [body.affected.length, Number(s._heldRestartAskedAt) > 0];
};
const nh = await narrowed(true), nc = await narrowed(false), nhX = await red(narrowed, true, loaded(anchored(read('src/server/account-usage-routes.js'), 'affected: hotPool(id) ? [] : claimRestarts(affected) });', 'affected: claimRestarts(affected) });', 'a hot pool\'s handed over'), 'routes-gap-hot-handed', 'src/server/account-usage-routes.js'));
ok(eq(nh, [0, false]) && eq(nc, [1, true]), 'the members dialog: a pool that switches without a restart hands its page nothing and marks nothing, one that restarts does', { nh, nc });
if (RED) ok(eq(nhX, [1, true]), 'RED (the release; loaded, run): a pool that switches without a restart hands its page the conversation, and marks it', { nhX });
/** manage-agents' own restart: → what it asked and ended, the traces it left, and what the person was told */
const onPage = async (answer, sess = {}, src = read('src/lib/manage-agents.js')) => {
  const cut = (name) => { const i = src.indexOf('\n  ' + name); if (i < 0) throw new Error('NOT FORMED: ' + name); return src.slice(i + 1, src.indexOf('\n  },\n', i) + 5); }, asks = [], ended = [], traces = [], told = [];
  const page = new Function('api', 'window', 'setTimeout', 'showToast', 't', `return ({\n${cut('_poolColdRestart(sess, poolId) {')}\n${cut('async _restartStillWanted(sess, name) {')}\n});`)(async (url, o) => { asks.push([url, JSON.parse(o.body)]); if (answer === 'broken') throw new Error('no answer'); return { ok: true, wanted: answer }; }, { __vsOp: (kind) => traces.push(kind) }, (f, ms) => { const h = setTimeout(f, ms > 1000 ? ms : 0); if (ms > 1000) h.unref(); },   // the lost end's 15 s hold nothing up
    (text) => told.push(text), (key, p) => key.replace(/\{(\w+)\}/g, (m, k) => p[k]));
  Object.assign(page, { sidebar: { _allSessions: [] }, ws: { onGlobal: (f) => { page.heard = f; }, offGlobal() { } }, resumeSession() { }, killSession: (id) => { ended.push(id); setImmediate(() => page.heard({ type: 'exited', sessionId: id })); } });
  return { ran: await page._poolColdRestart({ serverId: 'run-1', backendSessionId: 'cid-1', mode: 'chat', name: 'The plan', asked: 77, ...sess }, 'pool-1'), asks, ended, traces, told };
};
const yes = await onPage(true), nay = await onPage(false), mute = await onPage('broken'), old = await onPage(false, { asked: undefined }), ownMute = await onPage('broken', { tell: true }), ownNay = await onPage(false, { tell: true });
ok(eq(yes.asks, [['/api/accounts/pool-restart/take', { sid: 'run-1', asked: 77 }]]) && eq(yes.ended, ['run-1']) && yes.ran === true && !nay.ended.length && nay.ran === false && !mute.ended.length && mute.ran === false, 'the page asks before it ends anything: a no, or no answer, ends nothing', { yes, nay, mute });
ok(!old.asks.length && eq(old.ended, ['run-1']), '…a restart nobody asked this page for is asked of nobody', old);
ok(eq([yes, old].map((r) => r.traces), [['pool-cold-restart'], ['pool-cold-restart']]) && [nay, mute, ownMute, ownNay].every((r) => !r.traces.length), '(主开发 r17021) …it leaves one trace of each restart it makes, and none of one that is wanted no more', { yes, nay });
ok(eq(ownMute.told, ['“The plan” was not restarted: VibeSpace did not answer, so nothing was ended.']) && [yes, nay, mute, ownNay].every((r) => !r.told.length), '…and a person whose own press it was hears at once of a question that got no answer; of a «no» the conversation\'s line says why, and the pool\'s own is no person\'s to hear of', { ownMute, mute });
const PAGE = read('src/lib/manage-agents.js'), eager = await onPage(false, {}, anchored(PAGE, '    if (sess.asked) return this._restartStillWanted(sess, name)', '    if (false) return this._restartStillWanted(sess, name)', 'a page that does not ask')), silent = await onPage('broken', { tell: true }, anchored(PAGE, '    catch { if (sess.tell) showToast(', '    catch { if (false) showToast(', 'a press nobody hears of'));
ok(eq(eager.ended, ['run-1']) && !silent.told.length && !silent.ended.length, 'RED (the release): a page that does not ask ends the conversation for a restart nobody wants any more — CONTROL: one that says nothing leaves the person with a press that did nothing', { eager, silent });
const WATCH = 'if (ended || _restartsOut.get(t.serverId) !== place || place.over) return;';
const pgX = await red(pageGone, { engM: engX(WATCH, 'return;', 'a page nobody waits for', 'engine-gap-page-forgotten') }), pdX = await red(pageGone, { did: true, engM: engX(WATCH, 'if (place.over) return;', 'a page\'s restart nobody saw', 'engine-gap-page-made-it') });
if (RED) ok(!pgX.lines.length && pgX.later.already === 1 && !pgX.after.length, 'RED (the release; loaded, run): an engine copy that does not look tells the next press that it is on its way, for ten minutes, and nothing follows', pgX);
if (RED) ok(gone(pdX.lines) === 1, 'CONTROL (loaded, run): an engine copy that does not see that the page made it says that it did not ⇒ the leg goes RED', pdX);

report();
