#!/usr/bin/env node
// A POOL's RESTART GIVES WAY TO A TURN THAT BEGAN WHILE IT WAITED (B-4b27, 主开发 r16801 / r17021; lane lg-store-writes): in the hub's line, a turn that began meanwhile is not cut. The restart gives way, takes no new place in
// that turn and is asked ONCE more behind it; the press it was made for waits with it (a turn of its own mark: one that ran already when the place was taken is another, and a place taken at a turn's `result` is no place in the next
// one); a page asked for it since makes it alone; a pool that was removed makes none.
// Beside it: test-pool-restart-asks (who moves one that waits for anything else; cut from this file, which stood over ten seconds), test-pool-restart-page (a page that was asked to restart one and did not). The world:
// scripts/lib/pool-press-world.mjs, the scenes both share scripts/lib/pool-restart-scenes.mjs. Each red copy's anchor is counted here; the copies are LOADED and RUN by the slow twin, test-pool-restart-gaps-reds (this file with
// POOL_RESTART_REDS=1). Run: node scripts/test-pool-restart-gaps.mjs
import './scratch.mjs';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { checker } from './lib/check.mjs';
import { eq, ds, world, hubRoad, nextSid, pressAt, waiting, NOT_MADE } from './lib/pool-press-world.mjs';
import { RED, redsOf, NONE, until, linesOf, guardOf, tenMinutes, LIMIT, at, givesWay, onHeld } from './lib/pool-restart-scenes.mjs';

const { ok, report } = checker(), { engX, twoFaults, red } = redsOf('pool-restart-gaps');

console.log('a turn that began while the restart waited in the hub\'s line');
/** one turn of it is over and a message that waited begins the next at once: no moment between them in which it runs none (`failed`: a codex turn's failure, which comes by a road of its own) */
const nextTurn = (w, s, failed = false) => w.mute(() => (failed ? w.eng.recordCodexQuotaSignal(s, { type: 'task_failed', error: 'stream disconnected' }, { type: 'event_msg' }) : w.eng.noteTurnEnd(s, { type: 'result', subtype: 'success' })));
/** `press`: the restart is a person's «Move to» (else the pool's plain one, its member at the wall); `early`: the turn ran already when the place was taken; `again`: it is
 *  asked once more in that turn, by the pool, that many ms later (its harness says in between that it opened; `other`: in another one, begun since); `long`: the turn runs on for eleven minutes, and the pool passes; `second`: the turn that ran when the place
 *  was taken is over, and another one runs at its turn; `result`: its place is taken at a turn's `result`, while the conversation still runs, then it goes idle and the next turn begins; `alone`: no pass
 *  comes after the turn, the restart's own clock does; `hot`: the person sets the pool to switch without a restart while that turn runs */
const turnBegins = async ({ engM = null, press = false, early = false, again = null, other = false, long = false, second = false, result = false, alone = false, hot = false } = {}) => {
  const road = hubRoad(), sid = nextSid(), w = world({ ...(engM ? { engM } : {}), bHealthy: !press, road, landingMs: 40 }), s = w.mk(sid), asked = guardOf(w), open = road.shut(), taken = () => s._heldRestartAskedAt > 0; road.w = w; s.clients = new Map(); s._turnOpenedAt = 500;   // the turn before's, as it stands there until the next one is said to have opened
  if (press) { await w.pass(); pressAt(w, sid); }
  else if (early || result) { w.am.updatePool(w.P, { hot: false }); s._isStreaming = true; if (result) nextTurn(w, s); w.mute(() => w.eng.sendColdRestart(w.P, [{ serverId: sid, backend: 'claude', backendSessionId: s.claudeSessionId, to: w.B }])); }
  else { w.am.updatePool(w.P, { hot: false }); await w.pass(); }
  if (!(await until(w, taken))) throw new Error('NOT FORMED: the restart has its place in the hub\'s line');
  if (result) { s._isStreaming = false; w.mute(() => w.eng.noteTurnStopped(s)); }
  const clocks = alone ? tenMinutes() : null;
  s._isStreaming = true; if (second) nextTurn(w, s, second === 'failed'); open(); await until(w, () => road.ended.length || !taken(), 600); await w.settle(); await w.settle();
  const mid = { ended: road.ended.length, asked: asked.length, stamp: Number(s._heldRestartAskedAt) || 0, waits: waiting(w), lines: linesOf(w, sid).filter((x) => /^Could not move|need not be|middle of a turn/.test(x)).length };
  if (again !== null) { if (other) nextTurn(w, s); s._turnOpenedAt = Date.now(); const r = w.mute(() => w.eng.sendColdRestart(w.P, [{ serverId: sid, backend: 'claude', backendSessionId: s.claudeSessionId, to: w.B }], Date.now() + again)); await until(w, () => road.ended.length, engM || other || again > 10 * 60e3 ? 1500 : NONE); return { mid, whys: r.waits.map((x) => x.why), ended: road.ended.length }; }
  if (long) { const clock = Date.now; Date.now = () => clock() + 11 * 60e3; try { await w.pass(); } finally { Date.now = clock; } await until(w, () => road.ended.length, engM ? 1500 : NONE); mid.ended = road.ended.length; }
  if (hot) w.am.updatePool(w.P, { hot: true });
  s._isStreaming = false; if (alone) { mid.clocks = clocks.back(); w.mute(clocks.over); } else { await w.pass(); w.mute(() => w.eng.pumpFallbackMoves()); }
  await until(w, () => road.reopened.length, hot && !engM ? NONE : 1500);
  return { mid, ended: road.ended.length, reopened: road.reopened.length, own: road.own };
};
const tb = await turnBegins(), tp = await turnBegins({ press: true }), te = await turnBegins({ early: true });
ok(eq(tb.mid, { ended: 0, asked: 0, stamp: 0, waits: [], lines: 0 }) && tb.ended === 1 && tb.reopened === 1, '(B-4b27) the pool\'s plain restart comes to its turn in the line and finds a turn that began meanwhile: nothing is asked, ended or counted; the turn over, the pool\'s next pass asks it again, and it is made', tb);
ok(eq(tp.mid, { ended: 0, asked: 0, stamp: 0, waits: [ds.id], lines: 0 }) && tp.ended === 1 && tp.reopened === 1 && eq(tp.own, [true]), '…and a person\'s «Move to» the same: the press waits for that turn\'s end in the queue, and is made then, the person\'s own', tp);
const tg = await turnBegins({ long: true }), tgX = await red(turnBegins, { long: true, engM: engX('(inTurnOf(s) || restartInFlight(s, now) ||', '(restsNow(sid, s, now) || restartInFlight(s, now) ||', 'a turn waited for ten minutes', 'engine-gap-long-turn') });
ok(tg.mid.ended === 0 && tg.ended === 1, '…and a turn that runs longer than the ten minutes is waited for as well', { tg });
if (RED) ok(tgX.mid.ended === 1, 'CONTROL (loaded, run): an engine copy that asks again after ten minutes ends it', { tgX });
ok(te.mid.ended === 1, '…a turn that ran already when its place was taken is no reason to wait: whoever asked saw it (as before)', te);
const t2 = await turnBegins({ early: true, second: 'failed' }), t2X = await red(turnBegins, { early: true, second: true, engM: engX('  if (place && inTurnOf(s) && turnMark(s) !== place.turn) {', '  if (place && inTurnOf(s) && !place.turn) {', 'any turn taken for the one that ran', 'engine-gap-any-turn') });
ok(t2.mid.ended === 0 && t2.ended === 1 && t2.reopened === 1, '…that turn over and another one begun by then: it gives way to that one, and a turn that failed is over too', { t2 });
const tr = await turnBegins({ result: true }), trX = await red(turnBegins, { result: true, engM: engX('    if (session) noteTurnOver(session);   // B-4b27: turnMark — a place taken', '    // B-4b27: turnMark — a place taken', 'a stop that ends no turn', 'engine-gap-result') });
ok(tr.mid.ended === 0 && tr.ended === 1 && tr.reopened === 1, '(主开发 r17021) …its place taken at a turn\'s `result`, before the conversation went idle: the turn that begins after it is another one, and it gives way to that', { tr });
if (RED) ok(trX.mid.ended === 1, 'RED (the round\'s own find; loaded, run): an engine copy whose stop ends no turn takes the next one for the one that was over, and ends it', { trX });
const OPENED = engX('const turnMark = (s) => (inTurnOf(s) ? 1 + (_turnsEnded.get(s) || 0) : 0);', 'const turnMark = (s) => (inTurnOf(s) ? Number(s._turnOpenedAt) || 1 : 0);', 'a turn known by the instant it opened', 'engine-gap-opened-at'), t2O = await red(turnBegins, { early: true, second: true, engM: OPENED });
const t2F = await red(turnBegins, { early: true, second: 'failed', engM: engX("payload.type === 'task_failed') noteTurnOver(session);", "payload.type === 'task_failed') { }", 'a failed turn not counted', 'engine-gap-failed-turn') });
if (RED) ok(t2F.mid.ended === 1, 'CONTROL (loaded, run): an engine copy that does not count a failed turn takes the next one for that turn, and ends it', { t2F });
if (RED) ok(t2O.mid.ended === 1, 'CONTROL (loaded, run): an engine copy that knows a turn by the instant it opened takes the next one, not said to have opened yet, for that turn, and ends it', { t2O });
if (RED) ok(t2X.mid.ended === 1, 'CONTROL (loaded, run): an engine copy that takes any turn for the one that ran already ends it', { t2X });
const ta = await turnBegins({ alone: true });
ok(ta.mid.clocks === 1 && ta.ended === 1 && ta.reopened === 1, '…and where nothing looks at the pool after the turn, the restart asks for itself', ta);
const th = await turnBegins({ hot: true }), thX = await red(turnBegins, { hot: true, engM: engX(' && !(turn && !switchesHot(poolId))) continue;', ' && !turn) continue;', 'a setting nobody reads again', 'engine-gap-hot-since') });
ok(eq(th.mid, tb.mid) && th.ended === 0, '…and one that gave way, and whose pool was set meanwhile to switch without a restart, is not restarted', { th });
if (RED) ok(thX.ended === 1, 'CONTROL (loaded, run): an engine copy that does not read the setting again ends it', { thX });
/** eleven minutes in the hub's line, a press behind it; then a page has the conversation open and a person's own choice hands the restart to that page, which never makes it */
const askedSince = async (engM = null) => {
  const road = hubRoad(), sid = nextSid(), w = world({ ...(engM ? { engM } : {}), bHealthy: true, road, landingMs: 40 }), s = w.mk(sid), open = road.shut(), clock = Date.now; road.w = w; s.clients = new Map(); guardOf(w); w.am.updatePool(w.P, { hot: false }); await w.pass();
  if (!(s._heldRestartAskedAt > 0)) throw new Error('NOT FORMED: the restart has its place in the hub\'s line');
  const door = pressAt(w, sid), never = () => linesOf(w, sid).filter((x) => x === NOT_MADE('DeepSeek')).length; let handed = null;
  Date.now = () => clock() + 11 * 60e3; try { handed = w.mute(() => w.eng.claimColdRestarts([{ serverId: sid, backendSessionId: s.claudeSessionId }])); } finally { Date.now = clock; }
  open(); await until(w, () => road.ended.length || never(), 1000); await w.settle(); await w.settle();
  return { already: door.already, handed: handed.length, ended: road.ended.length, never: never() };
};
const as = await askedSince(), asX = await red(askedSince, engX('  if (place && (Number(s._heldRestartAskedAt) || 0) > place.at) {', '  if (false) {', 'a place that is out of date', 'engine-gap-two-restarts'));
ok(eq(as, { already: 1, handed: 1, ended: 0, never: 1 }), '(r16849) a page was asked for the restart since its place was taken: at its turn the hub makes none beside it, and a press behind the older one has its end, once', as);
if (RED) ok(asX.ended === 1, 'RED (the release; loaded, run): the hub ends the conversation while a page was asked to restart it', asX);
const ag = await turnBegins({ again: 60e3 }), al = await turnBegins({ again: 11 * 60e3 }), NO_PLACE = '    if (!isPress(pressed) && !pastRest && restsNow(t.serverId, s, now)) {';
const agX = await red(turnBegins, { again: 60e3, engM: engX(NO_PLACE, '    if (false) {', 'a new place in the same turn', 'engine-gap-same-turn') }), LOOK = '  if (place && inTurnOf(s) && turnMark(s) !== place.turn) {';
ok(eq(ag.whys, ['turn-began']) && ag.ended === 0 && !al.whys.length && al.ended === 1, '…asked again by a pass in that same turn it takes no new place, for ten minutes; a turn that runs longer is one whoever asks has seen', { ag, al });
const ao = await turnBegins({ again: 60e3, other: true }), aoX = await red(turnBegins, { again: 60e3, other: true, engM: engX('r.turn && r.turn === turnMark(s)))', 'inTurnOf(s)))', 'any turn taken for that one', 'engine-gap-rest-any-turn') });
ok(!ao.whys.length && ao.ended === 1, '…it does not wait for another turn, which it never gave way to', { ao });
if (RED) ok(aoX.ended === 0, 'CONTROL (loaded, run): an engine copy that takes any turn for that one holds it back', { aoX });
if (RED) ok(agX.ended === 1, 'CONTROL (loaded, run): an engine copy that takes a new place in the turn it gave way to ends the conversation in it ⇒ the leg goes RED', agX);
const agO = await red(turnBegins, { again: 60e3, engM: OPENED });
if (RED) ok(agO.ended === 1, 'CONTROL (loaded, run): an engine copy that knows a turn by the instant it opened takes a new place once its harness says that instant, and ends the conversation in the turn it gave way to', agO);
const tbX = await red(turnBegins, { engM: engX(LOOK, '  if (false) {', 'a restart that does not look', 'engine-gap-cuts-the-turn') }), tpX = await red(turnBegins, { press: true, engM: engX("  if (why === 'turn-began') return !!pressFallbackMove(e.poolId, e.sid, p.to, { again: p });", '', 'a press that ends there', 'engine-gap-press-ends') });
if (RED) ok(tbX.mid.ended === 1 && tpX.mid.lines === 1 && eq(tpX.mid.waits, []), 'RED (the release; loaded, run): an engine copy that does not look ends the conversation in its turn — CONTROL: one whose press does not wait for that turn is over with a line', { tbX, tpX });
/** that restart gives way to a turn, is asked again behind it, and gives way to the next one as well → what is said at each, what the pool makes of it afterwards, and what a limit does that the conversation meets there */
const twiceInATurn = async (engM = null) => {
  const road = hubRoad(), w = world({ ...(engM ? { engM } : {}), aHealthy: true, road, landingMs: 40 }), s = onHeld(w, road), said = []; guardOf(w);
  await givesWay(w, road, () => w.mute(() => w.eng.requestHeldRestart(s)), [s]); said.push(linesOf(w, s._webuiId).length); await givesWay(w, road, () => w.pass(), [s]); said.push(...linesOf(w, s._webuiId));
  for (const ms of [30e3, 11 * 60e3]) { await at(ms, () => w.pass()); await until(w, () => road.ended.length, engM ? 1000 : NONE / 2); } const itself = road.ended.length;
  await at(12 * 60e3, () => w.mute(() => w.eng.requestHeldRestart(s))); await until(w, () => road.reopened.length, 1000); return { said, itself, atLimit: road.reopened.length - itself };
};
const tt = await twiceInATurn(), ttX = await red(twiceInATurn, engX("  if (t.again || !s || s.mode !== 'chat' ||", "  if (!s || s.mode !== 'chat' ||", 'kept without end', 'engine-gap-kept-again'));
ok(eq(tt.said.slice(0, 1), [0]) && tt.said.length === 2 && tt.said[1].includes(' stays on DeepSeek for now — its move to Member A was not made: it was in the middle of a turn. ') && tt.said[1].endsWith(' ' + LIMIT) && tt.itself === 0 && tt.atLimit === 1,
  '(主开发 r17021) it is asked ONE time more: the first turn it gives way to is no word in the conversation, at the second its line says where it stays and what moves it; no pass asks it then, and a limit the conversation meets there does', { tt });
if (RED) ok(ttX.itself === 1, 'CONTROL (loaded, run): an engine copy that keeps it a second time asks it again', { ttX });
/** the pool is removed while its restart waits: in the hub's line (`line`), or kept behind a turn → how many conversations were ended */
const poolGone = async (line, engM = null) => {
  const road = hubRoad(), w = world({ ...(engM ? { engM } : {}), bHealthy: true, road, landingMs: 40 }), s = w.mk(nextSid()); road.w = w; s.clients = new Map(); guardOf(w); w.am.updatePool(w.P, { hot: false }); let go = null;
  if (line) { go = road.shut(); await w.pass(); if (!(await until(w, () => s._heldRestartAskedAt > 0))) throw new Error('NOT FORMED: its place is taken'); }
  else { const clocks = await givesWay(w, road, () => w.pass(), [s]); if (clocks.n !== 1) throw new Error('NOT FORMED: it is kept behind the turn'); go = () => w.mute(clocks.over); }
  w.mute(() => w.am.remove(w.P)); go(); await until(w, () => road.ended.length, engM ? 1500 : NONE); return road.ended.length;
};
const STANDS = "  if (!poolStands(poolId)) { waited('its pool was removed'); return { ok: false, why: 'its pool was removed before its place came' }; }", AGAIN = ' === t.backendSessionId && poolStands(poolId);';
const gl = [await poolGone(true), await poolGone(false)], glX = [await red(poolGone, true, engX(STANDS, '', 'a pool nobody looks for', 'engine-gap-pool-gone-line')), await red(poolGone, false, twoFaults([STANDS, '', 'a pool nobody looks for'], [AGAIN, ' === t.backendSessionId;', 'nor one that is kept'], 'engine-gap-pool-gone-kept'))];
ok(eq(gl, [0, 0]), '(主开发 r17021) a pool that was removed meanwhile makes no restart, whether that one stood in the hub\'s line or was kept behind a turn: the conversation runs on as it is', { gl });
if (RED) ok(eq(glX, [1, 1]), 'CONTROL (loaded, run): an engine copy that does not look ends the conversation, and its resume would name a pool that is no more', { glX });

report();
