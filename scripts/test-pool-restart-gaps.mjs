#!/usr/bin/env node
// A POOL's RESTART THAT IS NOT MADE LEAVES NOTHING CUT, NOTHING WAITING FOR EVER, AND SAYS WHO MOVES IT (B-4b27, 主开发 r16801 / r17021; lane lg-store-writes):
//   (1) a turn that began while the restart waited in the hub's line is not cut: the restart gives way, takes no new place in that turn and is asked ONCE more behind it;
//       the press it was made for waits with it (a turn of its own mark: one that ran already when the place was taken is another, and a place taken at a turn's `result`
//       is no place in the next one); a page asked for it since makes it alone; a pool that was removed makes none
//   (2) any other wait of a plain restart is NOT kept: no pass asks it again, however much room there is, and its line says what moves it: a limit the conversation meets
//       there, or the person; of a process that reads its moved link by itself that it need not be restarted; «nothing asks again by itself» of a person's move to another
//       provider under «never»; of a move the pool decides anew that it asks again, and it does
// A page that was asked to restart one and did not: test-pool-restart-page. The world: scripts/lib/pool-press-world.mjs. Each red copy's anchor is counted here; the copies are LOADED and RUN by the slow
// twin, test-pool-restart-gaps-reds (this file with POOL_RESTART_REDS=1). Run: node scripts/test-pool-restart-gaps.mjs
import './scratch.mjs';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, ENG, eq, ds, world, hubRoad, nextSid, pressAt, waiting, onFbRec, write, NOT_MADE } from './lib/pool-press-world.mjs';

const { ok, report } = checker();
const RED = process.env.POOL_RESTART_REDS === '1';   // the red copies: loaded and run by the slow twin alone; their anchors are counted here too
const M = mutantCopies('pool-restart-gaps', REPO);
const loaded = (text, name) => (RED ? M.load('src/server/usage-pool-engine.js', text, name) : null), red = (f, ...a) => (RED ? f(...a) : null);
const engX = (from, to, why, name) => loaded(anchored(ENG, from, to, why), name);
const twoFaults = (one, two, name) => loaded(anchored(anchored(ENG, ...one), ...two), name);
const NONE = 150;   // nothing is to come: how long that is looked at (what is to come is waited for much longer, and a red copy's own act too)
const until = async (w, f, ms = 3000) => { for (let t = 0; t < ms && !f(); t += 25) await w.settle(); return f(); };
const linesOf = (w, sid) => w.cards.filter((c) => c.sid === sid && !c.text.includes(' can serve again — ')).map((c) => c.text);   // of its restart: that a member it left has room again is another matter
const guardOf = (w, answer = () => ({ ok: true })) => { const asked = []; w.eng.spendGuard.authorize = (o) => { asked.push(o.reason); return answer(o); }; w.eng.spendGuard.note = w.eng.spendGuard.release = () => { }; return asked; };

console.log('① a turn that began while the restart waited in the hub\'s line');
/** one turn of it is over and a message that waited begins the next at once: no moment between them in which it runs none (`failed`: a codex turn's failure, which comes by a road of its own) */
const nextTurn = (w, s, failed = false) => w.mute(() => (failed ? w.eng.recordCodexQuotaSignal(s, { type: 'task_failed', error: 'stream disconnected' }, { type: 'event_msg' }) : w.eng.noteTurnEnd(s, { type: 'result', subtype: 'success' })));
/** the clocks of ten minutes that are set from here on, held in hand → `back`: time runs as it did, and how many were set; `over`: they are over */
const tenMinutes = () => { const held = [], set = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => (ms > 59e4 && ms < 61e4 ? (held.push(f), { unref() { } }) : set(f, ms, ...a)); return { back: () => { globalThis.setTimeout = set; return held.length; }, over: () => held.forEach((f) => f()) }; };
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
const NEXT = 'The pool asks again on its next pass.', FEW = 'The pool asks again in a few minutes.', LIMIT = 'The pool asks again when the conversation meets a usage limit. To move it now, end it and resume it.';
const LAST = 'It is not asked again: end the conversation and resume it to move it.', NOBODY = 'Nothing asks again by itself: press again in a while.', SAYS = [NEXT, FEW, LIMIT, LAST, NOBODY];
const at = async (ms, f) => { const clock = Date.now; Date.now = () => clock() + ms; try { return await f(); } finally { Date.now = clock; } };   // that much time gone by, as a fact and not a wait
/** each of these restarts gets its place in the hub's line and gives way to a turn that began since, and that turn is over then → the clocks of those that are kept */
const givesWay = async (w, road, ask, ss) => {
  const open = road.shut(), taken = (s) => s._heldRestartAskedAt > 0; await ask(); if (!(await until(w, () => ss.every(taken)))) throw new Error('NOT FORMED: its place is taken');
  const clocks = tenMinutes(); try { for (const s of ss) s._isStreaming = true; open(); if (!(await until(w, () => !ss.some(taken)))) throw new Error('NOT FORMED: it gave way to the turn'); await w.settle(); } finally { clocks.n = clocks.back(); } for (const s of ss) s._isStreaming = false; return clocks;
};
/** a conversation whose process holds the fallback provider's member (its key rides in its start), its pool's link on Member A: where a plain restart takes it */
const onHeld = (w, road, extra = {}) => { const s = onFbRec(w, nextSid(), { fromModel: 'sonnet' }); Object.assign(s, { clients: new Map() }, extra); if (road) road.w = w; return s; };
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

console.log('② who moves it');
/** a restart refused by the hour's limit → the last line of the conversation and its notice */
const hourCap = async ({ engM = null, press = false, allow = false } = {}) => {
  const road = hubRoad(), sid = nextSid(), w = world({ ...(engM ? { engM } : {}), bHealthy: !press, road, landingMs: 40 }), s = w.mk(sid); road.w = w; s.clients = new Map(); guardOf(w, () => ({ ok: false, why: 'hour-cap' }));
  if (press) await w.pass(); if (allow) w.am.updatePool(w.P, { crossProvider: 'allow' });
  if (press) pressAt(w, sid); else { w.am.updatePool(w.P, { hot: false }); await w.pass(); }
  const line = () => linesOf(w, sid).filter((x) => /this hour's limit|need not be/.test(x)).pop(); await until(w, line);
  const n = w.notices.filter((x) => /-waitsHour-/.test(x.k)).pop() || { o: {} };
  return { line: line() || '', notice: n.t || '', then: ((n.o.i18n || {}).then || []).map((x) => x.key) };
};
const wp = await hourCap(), wn = await hourCap({ press: true }), wa = await hourCap({ press: true, allow: true });
const says = (r, tail) => r.line.endsWith(' ' + tail) && r.notice === r.line && eq(r.then, [tail]) && SAYS.filter((x) => r.line.includes(x)).length === 1;
const THERE = ' was not restarted now, and it need not be: it uses Member B from its next message on.', wpX = await red(hourCap, { engM: engX("const there = kind.startsWith('waits') && kind !== 'waitsLeft' && thereAlready(poolId, t, s),", 'const there = false,', 'a move that is made and said to wait', 'engine-gap-there-already') });
ok(says(wa, NEXT), '(B-4b27) a restart that waits: of a move that its pool decides anew, that the pool asks again on its next pass', wa);
ok(wp.line.endsWith(THERE) && wp.notice === wp.line && !wp.then.length, '…of a plain one whose process reads its moved link by itself, that it need not be restarted, and where it is', wp);
if (RED) ok(wpX.line.includes(' stays on ') && says(wpX, LAST), 'RED (the release\'s words; loaded, run): an engine copy that does not look says that it stays where it was', wpX);
ok(says(wn, NOBODY), '…and of a person\'s move to another provider under «never» that nothing asks again by itself', wn);
const wnX = await red(hourCap, { press: true, engM: engX("  if (t.once) return said(i18nKey('Nothing asks again by itself: press again in a while.'));\n", '', 'one promise for all', 'engine-gap-one-promise') });
if (RED) ok(says(wnX, NEXT), 'RED (the release\'s words; loaded, run): an engine copy with one promise for all', wnX);
/** a plain restart of a process that holds another member is not made: the hour's limit (`hour`), its end sent and not seen (`end`), no road of the hub's yet (`road`), its page's socket gone (`send`), a fork of it that waits
 *  for its first message (`fork`), no member to land on (`nothing`); half a minute later nothing stands in its way → its line, how often the pool asked by itself then and eleven minutes on, and what a limit it meets there does */
const heldWait = async (cause, engM = null) => {
  const road = hubRoad(), w = world({ ...(engM ? { engM } : {}), aHealthy: true, road, landingMs: 40 }), s = onHeld(w, road), sid = s._webuiId, { end, reopen } = road, link = w.am.poolCurrentFor, got = [], page = { readyState: 1, send() { throw new Error('gone'); } }; let room = cause !== 'hour';
  if (cause === 'end') road.end = async () => ({ ok: true }); if (cause === 'road') road.reopen = null; if (cause === 'send') s.clients.set(page, {}); if (cause === 'fork') w.mk(sid + '-fork', w.P, { claudeSessionId: s.claudeSessionId, name: 'Its fork', _forkRequested: true, _forkSourceId: s.claudeSessionId, forkedFrom: [] });
  const asked = guardOf(w, () => (room ? { ok: true } : { ok: false, why: 'hour-cap' })), ask = () => w.eng.sendColdRestart(w.P, [{ serverId: sid, backend: 'claude', backendSessionId: s.claudeSessionId, ...(cause === 'nothing' ? {} : { to: w.A }) }]);
  if (cause === 'nothing') w.am.poolCurrentFor = () => null; try { w.mute(ask); } finally { w.am.poolCurrentFor = link; } if (cause !== 'road' && !(await until(w, () => linesOf(w, sid).length))) throw new Error('NOT FORMED: its restart waits: ' + cause); await until(w, () => !s._heldRestartAskedAt);
  room = true; Object.assign(road, { end, reopen }); page.send = (m) => { got.push(...JSON.parse(m).affected); }; w.sessions.delete(sid + '-fork'); const n = asked.length, made = () => road.reopened.length + got.length;
  for (const ms of [30e3, 11 * 60e3]) { await at(ms, () => w.pass()); await until(w, made, engM ? 1000 : NONE / 3); } const itself = made(), again = asked.length - n;
  await at(12 * 60e3, () => w.mute(() => w.eng.requestHeldRestart(s))); await until(w, () => made() > itself, engM ? 300 : 1000); return { lines: linesOf(w, sid), itself, again, atLimit: made() - itself };
};
const KEPT = engX('  restartLine(poolId, t, s, kind, more);\n}', '  oweRestart(poolId, t, s); restartLine(poolId, t, s, kind, more);\n}', 'every wait kept', 'engine-gap-every-wait-kept');
const held = []; for (const cause of ['hour', 'end', 'road', 'send', 'fork', 'nothing']) held.push([cause, await heldWait(cause)]);
const wordsOf = { hour: "was not made: this hour's limit of turns nobody typed is reached.", end: 'was not made: its program could not be ended now.', send: 'was not made: the page that was asked to restart it did not.', fork: 'was not made: its fork “Its fork” still waits for its first message. Send the fork one, or end it.', nothing: 'no account of the pool is placed for it, so nothing was ended and nothing was counted.' };
ok(held.every(([cause, r]) => (cause === 'road' ? !r.lines.length : r.lines.length === 1 && r.lines[0].endsWith(' ' + wordsOf[cause] + ' ' + LIMIT))), '(B-4b27, 主开发 r17021) a plain restart that is not made, whatever stood in its way: the line names it, once, never says that it waits, and says that the pool asks again when the conversation meets a limit there, and how to move it now (the hub\'s first moments, with no road yet, say nothing)', held);
ok(held.every(([, r]) => !r.itself && !r.again), '…and that is so: it is not kept, no pass asks it again and none makes it, however much room there is', held);
ok(held.every(([, r]) => r.atLimit === 1), '…while a limit the conversation meets there does ask for it, and it is made', held);
const hwX = await red(heldWait, 'hour', KEPT);
if (RED) ok(hwX.itself === 1 && hwX.lines[0].endsWith(' ' + FEW), 'CONTROL (loaded, run): an engine copy that keeps every wait makes it by itself, and says so ⇒ the legs go RED', { hwX });
const hnX = await red(heldWait, 'hour', engX(' : keptNow(poolId, t) ? 1 : null;', ' : keptNow(poolId, t) ? 1 : 0;', 'a pass promised to all', 'engine-gap-pass-promised'));
if (RED) ok(hnX.itself === 0 && hnX.lines[0].endsWith(' ' + NEXT), 'RED (the release; loaded, run): an engine copy that promises its next pass, and no pass asks', { hnX });
/** fourteen of them asked at once, a guard that refuses, the hub's line with the product's own bound (two run, ten wait): those it cannot take and those the guard refuses → the lines of each, and how often the guard is asked by three rounds after that */
const many = async (engM = null) => {
  const road = hubRoad(), w = world({ ...(engM ? { engM } : {}), aHealthy: true, road, landingMs: 40 }), all = Array.from({ length: 14 }, () => onHeld(w, road)), asked = guardOf(w, () => ({ ok: false, why: 'hour-cap' })), lines = () => all.map((s) => linesOf(w, s._webuiId)), open = road.shut();
  w.mute(() => all.forEach((s) => w.eng.requestHeldRestart(s))); open(); if (!(await until(w, () => lines().every((l) => l.length)))) throw new Error('NOT FORMED: each has its line'); await w.settle(); const n = asked.length;
  for (const ms of [30e3, 60e3, 90e3]) { await at(ms, () => w.pass()); await until(w, () => false, NONE / 3); } return { first: n, full: lines().filter((l) => /another restart is in line/.test(l[0])).length, lines: lines().map((l) => l.length).join(''), told: lines().every((l) => l[0].endsWith(' ' + LIMIT)), again: asked.length - n };
};
const mn = await many(), mnX = await red(many, KEPT);
ok(eq(mn, { first: 12, full: 2, lines: '1'.repeat(14), told: true, again: 0 }), '…fourteen at once, more than the hub\'s line takes: each has its one line, and three rounds of the pool under a guard that refuses ask that guard nothing more', { mn });
if (RED) ok(mnX.again > 0, 'CONTROL (loaded, run): an engine copy that keeps every wait asks the guard at each round', { mnX });
/** a terminal's restart finds no page that has it open (`terminal`); then one opens it. A paired machine's finds none the same (`host`); one whose process nobody can name the member of is refused by the hour (`unknown`), both onto the member their link names already → its line, and what the page is asked by the pool's rounds */
const byHand = async (kind, engM = null) => {
  const road = hubRoad(), w = world({ ...(engM ? { engM } : {}), aHealthy: true, road, landingMs: 40 }), s = kind === 'terminal' ? onHeld(w, road, { mode: 'terminal' }) : w.mk(nextSid()), got = []; road.w = w; s.clients = new Map(); guardOf(w, () => (kind === 'unknown' ? { ok: false, why: 'hour-cap' } : { ok: true }));
  if (kind === 'host') s.host = 'm-1'; const rule = w.am.poolMemberOfSession; if (kind === 'unknown') w.am.poolMemberOfSession = () => ({ id: w.A, held: false, origin: 'unknown' });
  w.mute(() => w.eng.sendColdRestart(w.P, [{ serverId: s._webuiId, backend: 'claude', backendSessionId: s.claudeSessionId, host: s.host || null, to: w.A }])); if (!(await until(w, () => linesOf(w, s._webuiId).length))) throw new Error('NOT FORMED: its restart waits: ' + kind);
  s.clients.set({ readyState: 1, send: (m) => got.push(...(JSON.parse(m).affected || [])) }, {}); for (const ms of [30e3, 11 * 60e3]) await at(ms, () => w.pass()); w.am.poolMemberOfSession = rule; return { lines: linesOf(w, s._webuiId), got: got.length };
};
const NO_CHAT = twoFaults(['  restartLine(poolId, t, s, kind, more);\n}', '  oweRestart(poolId, t, s); restartLine(poolId, t, s, kind, more);\n}', 'every wait kept'], ["  if (t.again || !s || s.mode !== 'chat' ||", '  if (t.again || !s ||', 'a terminal\'s too'], 'engine-gap-terminal-kept');
const bt = await byHand('terminal'), btX = await red(byHand, 'terminal', NO_CHAT);
ok(eq(bt, { lines: bt.lines.slice(0, 1), got: 0 }) && bt.lines[0].includes(' stays on DeepSeek for now — its move to Member A was not made: it runs in a terminal window, and no page has it open. ') && bt.lines[0].endsWith(' ' + LAST), '(主开发 r17021) a terminal\'s restart that finds no page open says that the person alone moves it, and the page that opens it later is asked nothing: no terminal ends the moment its window opens', bt);
if (RED) ok(btX.got === 1, 'CONTROL (loaded, run): an engine copy that keeps it for that page asks at once', btX);
const bh = await byHand('host'), bu = await byHand('unknown'), bhX = await red(byHand, 'host', engX('if (!plainRestart(t) || t.model || !s || s.host) return false;', 'if (!plainRestart(t) || t.model || !s) return false;', 'a paired machine\'s taken for this one\'s', 'engine-gap-host-there')), buX = await red(byHand, 'unknown', engX(' : link === to && !heldPoolUnknown(s)); };', ' : link === to); };', 'a member nobody named', 'engine-gap-unknown-there'));
ok([bh, bu].every((r) => r.lines.length === 1 && r.lines[0].includes(' stays on ? for now — its move to Member A was not made: ') && r.lines[0].endsWith(' ' + LAST) && !r.got), '…of a conversation on a paired machine, and of one whose member nobody can name, the line names no account it stays on, never says that it need not be restarted, and that the person alone moves it', { bh, bu });
if (RED) ok([bhX, buX].every((r) => r.lines[0].includes('it need not be')), 'CONTROL (loaded, run): engine copies that take their link for where they are say that they need not be restarted', { bhX, buX });
/** two plain restarts onto a provider's member gave way to a turn, and the one's process comes there by itself → which are ended when their turns are over */
const cameThere = async (engM = null) => {
  const road = hubRoad(), w = world({ ...(engM ? { engM } : {}), road, landingMs: 40 }), both = [w.mk(nextSid()), w.mk(nextSid())]; road.w = w; both.forEach((s) => { s.clients = new Map(); }); guardOf(w);
  await givesWay(w, road, () => w.mute(() => w.eng.sendColdRestart(w.P, both.map((s) => ({ serverId: s._webuiId, backend: 'claude', backendSessionId: s.claudeSessionId, to: ds.id, model: 'deepseek-chat' })))), both);
  both[0]._heldPoolMember = ds.id; await w.pass(); await until(w, () => road.ended.length); await until(w, () => road.ended.length > 1, engM ? 1500 : NONE); return road.ended.map((id) => (id === both[0]._webuiId ? 'there' : 'not there')).sort();
};
const ct = await cameThere(), ctX = await red(cameThere, engX('    if (landsNow && landsNow === heldPoolMemberFor(s, poolId)) continue;   // its link came back to the member it holds: nothing to restart\n    if (thereAlready', '    if (thereAlready', 'a process that is there', 'engine-gap-came-there'));
ok(eq(ct, ['not there']), '…of two that are kept for their turn\'s end, the one whose process is there by then is not restarted, the other is', { ct });
if (RED) ok(eq(ctX, ['not there', 'there']), 'CONTROL (loaded, run): an engine copy that does not look ends both', { ctX });
/** one is kept behind a turn; that over, a person presses «Move back», and the record of that move is being written when the pool looks → [ended meanwhile, ended in all] */
const besidePress = async (engM = null) => {
  const road = hubRoad(), w = world({ ...(engM ? { engM } : {}), aHealthy: true, road, landingMs: 40 }), s = onHeld(w, road), sid = s._webuiId; guardOf(w); await givesWay(w, road, () => w.mute(() => w.eng.requestHeldRestart(s)), [s]);
  const land = write(w); w.mute(() => w.eng.fallbackMoveBack(w.P, [sid])); if (!(await until(w, () => w.eng._fbInFlight.has(sid) && w.meta.held.length))) throw new Error('NOT FORMED: the press is on its way');
  await w.pass(); await until(w, () => road.ended.length, engM ? 1500 : NONE); const mid = road.ended.length; land(); await until(w, () => road.reopened.length, 1500); return [mid, road.ended.length];
};
const bp = await besidePress(), bpX = await red(besidePress, engX(' || _fbInFlight.has(sid) || _fbQueue.has(sid) || restsNow(sid, s, now))', ' || restsNow(sid, s, now))', 'a press on its way', 'engine-gap-beside-a-press'));
ok(eq(bp, [0, 1]), '…and one with a person\'s press on its way is left to that press', { bp });
if (RED) ok(bpX[0] === 1, 'CONTROL (loaded, run): an engine copy that does not look ends the conversation beside it', { bpX });
/** one is kept behind a turn; that over, a person presses «Move back», and that move is not made either: the hour refuses it at its turn in the line, its page never does it (`page`), or its end is sent and not seen (`end`) → how often the older one is asked then (`end`: at the next round, and ten minutes on) */
const undonePress = async ({ engM = null, page = false, end = false } = {}) => {
  const road = hubRoad(), w = world({ ...(engM ? { engM } : {}), aHealthy: true, road, landingMs: 40 }), s = onHeld(w, road), sid = s._webuiId, got = [], ends = road.end; let room = true; guardOf(w, () => (room ? { ok: true } : { ok: false, why: 'hour-cap' })); await givesWay(w, road, () => w.mute(() => w.eng.requestHeldRestart(s)), [s]);
  room = page || end; if (page) s.clients.set({ readyState: 1, send(m) { got.push(...(JSON.parse(m).affected || [])); } }, {}); if (end) road.end = async () => ({ ok: true }); w.mute(() => w.eng.fallbackMoveBack(w.P, [sid]));
  const SAID = end ? 'could not be ended now' : page ? 'the page that was asked to restart it did not' : "this hour's limit"; if (!(await until(w, () => linesOf(w, sid).some((x) => x.includes(SAID))))) throw new Error('NOT FORMED: the press was not made'); await w.settle(); await w.settle();
  if (road.ended.length) throw new Error('NOT FORMED: nothing was ended yet'); const before = got.length; room = true; road.end = ends; const look = async (ms, wait) => { await at(ms, () => w.pass()); await until(w, () => road.reopened.length || got.length > before, wait); return road.reopened.length + got.length - before; };
  if (end) return [await look(30e3, 300), await look(11 * 60e3, 600)]; return look(page ? 11 * 60e3 : 30e3, 600);
};
const DROPS = [engX('if (plainRestart(t)) _restartsOwed.delete(t.serverId);', '_restartsOwed.delete(t.serverId);', 'the hub\'s road drops the older one', 'engine-gap-press-drops'), engX('  if (plain) _restartsOwed.delete(t.serverId);', '  _restartsOwed.delete(t.serverId);', 'the page\'s road drops the older one', 'engine-gap-press-drops-page')];
const up = [await undonePress(), await undonePress({ page: true })], upX = [await red(undonePress, { engM: DROPS[0] }), await red(undonePress, { page: true, engM: DROPS[1] })];
ok(eq(up, [1, 1]), '…a press that is not made leaves the pool\'s older restart as it stood: asked once, by the hub or by a page', { up });
if (RED) ok(eq(upX, [0, 0]), 'CONTROL (loaded, run): an engine copy that drops it at the press asks it no more', { upX });
const ue = await undonePress({ end: true }), ueX = await red(undonePress, { end: true, engM: engX(' || _fbQueue.has(sid) || restsNow(sid, s, now))) continue;', ' || _fbQueue.has(sid))) continue;', 'a rest that drops it', 'engine-gap-lost-in-a-rest') });
ok(eq(ue, [0, 1]), '…and where that move\'s end was sent and not seen, it is left alone for ten minutes, and asked then', { ue });
if (RED) ok(eq(ueX, [0, 0]), 'CONTROL (loaded, run): an engine copy that asks it within that rest loses it there', { ueX });
/** a move that points the link at a member of another provider: its end is sent and not seen → its line, and how often it was ended when it is decided again half a minute on, at a person's «Move to» then (`told`: that press has its sentence), and eleven minutes on
 *  (`pin`: a person pins it to that member meanwhile → its line alone; `full`: that press is refused by the hour, `turn`: once it has given way to a turn → its line, and how often it was ended when it is decided again after it) */
const endUnseen = async ({ engM = null, pin = false, full = false, turn = false } = {}) => {
  const road = hubRoad(), sid = nextSid(), w = world({ ...(engM ? { engM } : {}), road, landingMs: 40 }), s = w.mk(sid), line = (x = 'could not be ended now') => linesOf(w, sid).filter((l) => l.includes(x)).pop(), HOUR = "this hour's limit", taken = () => s._heldRestartAskedAt > 0; let room = true;
  road.w = w; s.clients = new Map(); guardOf(w, () => (room ? { ok: true } : { ok: false, why: 'hour-cap' })); await w.pass(); w.am.updatePool(w.P, { crossProvider: 'allow' }); road.end = async (t) => { road.ended.push(t.sessionId); if (pin) s._poolPin = { memberId: w.B, at: Date.now() }; return { ok: true }; };
  const move = async (ms, wait = 3000) => { const n = road.ended.length; if (ms === 'press') pressAt(w, sid); else w.mute(() => w.eng.applyCrossMove(w.P, sid, s, w.A, { to: w.B, cross: { from: 'Claude subscription', fromId: 'claude', to: 'DeepSeek', toId: ds.id, model: 'opus', toModel: 'deepseek-chat' } }, Date.now() + ms)); await until(w, () => road.ended.length > n || (ms === 'press' && (line(HOUR) || line(NOT_MADE('DeepSeek')))), wait); await until(w, () => !taken(), 800); return road.ended.length; };
  const soon = () => move(30e3, engM ? 1000 : 300);   // half a minute on: nothing comes, but in a red copy
  if ((await move(0)) !== 1 || !(await until(w, line))) throw new Error('NOT FORMED: its end was sent, and not seen'); if (pin) return line();
  if (!full) return { line: line(), soon: await soon(), pressed: await move('press'), told: !!line(NOT_MADE('DeepSeek')), later: await move(11 * 60e3) };
  room = false; if (!turn) await move('press');
  else { const open = road.shut(); pressAt(w, sid); if (!(await until(w, taken))) throw new Error('NOT FORMED: the press has its place'); s._isStreaming = true; open(); if (!(await until(w, () => !taken())) || line(HOUR)) throw new Error('NOT FORMED: it gave way to the turn'); await w.settle(); s._isStreaming = false; w.mute(() => w.eng.pumpFallbackMoves()); await until(w, () => line(HOUR)); await until(w, () => !taken()); }
  room = true; if (!line(HOUR) || road.ended.length !== 1) throw new Error('NOT FORMED: the hour refused the press'); return { line: line(HOUR), soon: await soon() };
};
const NO_REST = twoFaults(["letRest(t.serverId); restartWait(poolId, tl, s, 'waitsEnd'", "restartWait(poolId, tl, s, 'waitsEnd'", 'sent at every round'], [" : typeof t.stays === 'function' ? t.stays() : null);", ' : null);', 'nobody asked where it stays'], 'engine-gap-end-every-round');
const HOLDS = twoFaults([' && !pastRest && restsNow(', ' && restsNow(', 'a press held back'], [' || restsNow(t.serverId, s, Date.now()) ? 1 : 0', ' ? 1 : 0', 'no word of the rest'], 'engine-gap-press-rests');
const SLIPS = twoFaults(['_restartsForLedger.delete(e.sid); return _restartEp; }', '_restartsForLedger.delete(e.sid); if (underPress(e)) _restartsRest.delete(e.sid); return _restartEp; }', 'a press that ends the rest'], ['return mine && !pinned ? prevLink : null; };', 'return prevLink; };', 'a link that always goes back'], 'engine-gap-rest-dropped');
const FORGETS = engX('{ ...(_restartsRest.get(sid) || {}), ...(turn', '{ ...(turn', 'a turn that ends the rest of an end', 'engine-gap-turn-over-end');
const [eu, ef, en, et, euX, euP, efX, enX, etX] = await Promise.all([{}, { full: true }, { pin: true }, { full: true, turn: true }, ...(RED ? [{ engM: NO_REST }, { engM: HOLDS }, { full: true, engM: SLIPS }, { pin: true, engM: SLIPS }, { full: true, turn: true, engM: FORGETS }] : [])].map(endUnseen));   // side by side: each has a world of its own, and none touches the clock
ok(eu.line.includes(' stays on Member A for now') && eu.line.endsWith(' ' + FEW) && eq([eu.soon, eu.pressed, eu.later], [1, 2, 3]), 'a move to another provider whose end was not seen is not sent again at every round, but ten minutes on, and at once when a person presses; its line names the account it stays on', eu);
if (RED) ok(euX.line.includes(' stays on ? for now') && euX.soon === 2, 'RED (the release; loaded, run): an engine copy that does not ask the move where it stays names nobody, and one without the rest ends it again at the next round', euX);
if (RED) ok(euP.pressed === 1 && euP.told && euP.line.endsWith(' ' + NEXT), 'CONTROL (loaded, run): an engine copy whose rest holds a person\'s press as well ends nothing for it, and one whose line does not ask the rest promises the next pass', euP);
ok(ef.line.endsWith(' ' + FEW) && ef.soon === 1, '…a press the hour refuses in those ten minutes ended nothing: the pool still waits them out, and that press\'s line says so', { ef });
if (RED) ok(efX.soon === 2, 'CONTROL (loaded, run): an engine copy whose press ends the rest sends the end again half a minute on', { efX });
ok(et.line.endsWith(' ' + FEW) && et.soon === 1, '…nor does that press end them where it gave way to a turn first', { et });
if (RED) ok(etX.soon === 2, 'CONTROL (loaded, run): an engine copy whose turn takes the place of the unseen end sends it again half a minute on', { etX });
ok(en.includes(' stays on ? for now'), '…pinned meanwhile to the account it was to move to, its link does not go back, and the line names no account', { en });
if (RED) ok(enX.includes(' stays on Member A for now'), 'CONTROL (loaded, run): an engine copy that does not look names the one it left', { enX });
/** the move's record cannot be written → the conversation's line, of a press and of the pool's own move */
const unsaved = async (press, engM = null) => { const sid = nextSid(), w = world(engM ? { engM } : {}); w.client(); w.mk(sid); await w.pass(); guardOf(w); w.meta.mode = 'fail'; if (press) pressAt(w, sid); else { w.am.updatePool(w.P, { crossProvider: 'allow' }); await w.pass(); } const l = () => linesOf(w, sid).filter((x) => /could not be saved/.test(x)); await until(w, () => l().length); return l(); };
const UN = (tail) => ['Could not move to DeepSeek: the record of the move could not be saved — nothing moved; ' + tail];
const uP = await unsaved(true), uO = await unsaved(false), uX = await red(unsaved, true, engX('(underPress(e) ? FALLBACK_UNSAVED_PRESS : FALLBACK_UNSAVED_LINE)', '(FALLBACK_UNSAVED_LINE)', 'the pool\'s words for a press', 'engine-gap-unsaved'));
ok(eq(uP, UN('press again in a moment')) && eq(uO.slice(0, 1), UN('the pool tries again.')), 'the move\'s record could not be saved: a press is told to press again, the pool\'s own move that the pool tries again', { uP, uO });
if (RED) ok(eq(uX, UN('the pool tries again.')), 'RED (the release; loaded, run): the pool\'s words for a press', uX);

report();
