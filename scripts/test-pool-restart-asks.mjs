#!/usr/bin/env node
// A POOL's RESTART THAT WAITS LEAVES NOTHING WAITING FOR EVER, AND SAYS WHO MOVES IT (B-4b27, 主开发 r16801 / r17021; lane lg-store-writes): a wait of a plain restart is NOT kept (but one that gave way to a turn). No pass asks it
// again, however much room there is, and its line says what moves it: a limit the conversation meets there, or the person; of a process that reads its moved link by itself that it need not be restarted; «nothing asks again by itself»
// of a person's move to another provider under «never»; of a move the pool decides anew that it asks again, and it does. One that is kept leaves a person's press alone, and stands where that press is not made.
// Beside it: test-pool-restart-gaps (the turn it gave way to), of which this was the second half until that file stood over ten seconds (主开发 r17232). The world: scripts/lib/pool-press-world.mjs, the scenes both share
// scripts/lib/pool-restart-scenes.mjs. Each red copy's anchor is counted here; the copies are LOADED and RUN by the slow twin, test-pool-restart-asks-reds (this file with POOL_RESTART_REDS=1). Run: node scripts/test-pool-restart-asks.mjs
import './scratch.mjs';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { checker } from './lib/check.mjs';
import { eq, ds, world, hubRoad, nextSid, pressAt, write, NOT_MADE } from './lib/pool-press-world.mjs';
import { RED, redsOf, NONE, until, linesOf, guardOf, NEXT, FEW, LIMIT, LAST, NOBODY, SAYS, at, givesWay, onHeld } from './lib/pool-restart-scenes.mjs';

const { ok, report } = checker(), { engX, twoFaults, red } = redsOf('pool-restart-asks');

console.log('who moves it');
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
const KEPT = engX('  const stood = restartLine(poolId, t, s, kind, more);\n', '  oweRestart(poolId, t, s); const stood = restartLine(poolId, t, s, kind, more);\n', 'every wait kept', 'engine-gap-every-wait-kept');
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
const NO_CHAT = twoFaults(['  const stood = restartLine(poolId, t, s, kind, more);\n', '  oweRestart(poolId, t, s); const stood = restartLine(poolId, t, s, kind, more);\n', 'every wait kept'], ["  if (t.again || !s || s.mode !== 'chat' ||", '  if (t.again || !s ||', 'a terminal\'s too'], 'engine-gap-terminal-kept');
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
