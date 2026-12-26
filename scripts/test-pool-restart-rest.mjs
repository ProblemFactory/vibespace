#!/usr/bin/env node
// A PAGE THAT DID NOT MAKE WHAT A PASS OF THE POOL DECIDES ANEW RESTS, AND IT ALONE (B-4b27, 主开发 r17021 / r17311; lane lg-store-writes): a move to another provider under «allow», a conversation whose process
// holds a member that was taken out of the pool, one whose member was deleted while the move off it was on its way. The pool looks again at every pass, so without a rest such a page is asked at the end of every stamp.
//   · from its second miss on the page rests 40 minutes, then an hour each time, and the line in the conversation says how long; a person's press that takes the member out is followed the same
//   · nobody else rests: a page loaded anew is asked, a second page that has the conversation open is asked in its place, where no page has it open the hub makes the restart by itself, and a page that asks late
//     for one that was given up is awake again; a person's press goes to the page it was pressed on before one that rests, and one that names no page (the fallback card's «Allow») to the page that has it open, at once
//   · nothing is written of it while it rests: no line in the journal or in the conversation, no notice and no record at every pass
// Beside it: test-pool-restart-page (what becomes of one restart a page was asked for) and test-pool-restart-gaps. The world: scripts/lib/pool-press-world.mjs. Each red copy's anchor is counted here; the copies
// are LOADED and RUN by the slow twin, test-pool-restart-rest-reds (this file with POOL_RESTART_REDS=1). Run: node scripts/test-pool-restart-rest.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, ENG, eq, world, nextSid, hubRoad, ds, cacheOf, pressAt } from './lib/pool-press-world.mjs';

const { ok, report } = checker();
const require = createRequire(import.meta.url), WO = require('../src/write-origin.js');
const RED = process.env.POOL_RESTART_REDS === '1';   // the red copies: loaded and run by the slow twin alone; their anchors are counted here too
const M = mutantCopies('pool-restart-rest', REPO);
const engX = (from, to, why, name) => { const text = anchored(ENG, from, to, why); return RED ? M.load('src/server/usage-pool-engine.js', text, name) : null; }, red = (f, ...a) => (RED ? f(...a) : null);
const at = async (ms, f) => { const clock = Date.now; Date.now = () => clock() + ms; try { return await f(); } finally { Date.now = clock; } };   // that much time gone by, as a fact and not a wait
const until = async (w, f, ms = 3000) => { for (let t = 0; t < ms && !f(); t += 25) await w.settle(); return f(); };
const linesOf = (w, sid) => w.cards.filter((c) => c.sid === sid).map((c) => c.text);
const GONE = 'the page that was asked to restart it did not', FEW = 'The pool asks again in a few minutes.', NEXT = 'The pool asks again on its next pass.', IN = (min) => `The pool asks again in about ${min} minutes.`;
const LIMIT = 'The pool asks again when the conversation meets a usage limit. To move it now, end it and resume it.';

console.log('a page that did not make what a pass decides anew');
/** what a pass of the pool decides anew, and no page ever makes: a move to another provider under «allow» (`move`); a conversation whose process holds a member the person took out of the pool (`out`: the members'
 *  sweep, at the head of each pass); one on the pool's only member of its provider, spent, which the person deletes at minute 20, so that it has no place (`place`; the other two are members of another provider, one with quota left). `hour`: refused by the hour's limit at first. `cleared`:
 *  from that minute on the window holds another conversation. `press`: at that minute the person takes the member out, on a page that has not the conversation open. `allow`: at that minute the person answers the fallback card, a press that names no page. `since`: at minute 20, two misses behind it, the
 *  page is loaded anew (`anew`), closed with no other that has it open (`closed`), or asks late for what it missed (`late`). `beside`: a second page has it open all the time, asleep as well. Another page is
 *  connected all the time and has it not open; of `place` the hub knows no viewers, so each connected page is asked
 *  → at which looks a restart was asked, and who was (`who`: the page 1 or 2, x the one that has it not open, p the pressing one, h the hub), the lines in the conversation, what the late page was told, what the
 *  hub made, and what three passes at minute 30 write (`quiet`) */
const MIN30 = [0, 10, 20, 30, 45, 50];
const again = async (kind, { engM = null, hour = false, press = null, allow = null, cleared = 0, since = null, beside = false, looks = MIN30, due = [0, 10, 50] } = {}) => {   // due: where an ask is to come, and is waited for
  const out = kind === 'out', road = since === 'closed' ? hubRoad() : null, w = world({ ...(engM ? { engM } : {}), ...(out ? { bHealthy: true } : kind === 'place' ? { cross: 'allow', aHealthy: true, fb: [] } : { cross: 'allow' }), road, landingMs: 40 });
  const s = w.mk(nextSid(), w.P, out ? { _heldPoolMember: w.A } : kind === 'place' ? { _spawnModel: 'deepseek-chat', _pickedModel: 'deepseek-chat' } : {}), sid = s._webuiId, of = (x) => JSON.stringify(x).includes(sid), r = { asked: [], who: '', lines: [], late: null, made: 0, quiet: null }; let room = !hour, last = ''; if (road) road.w = w;
  const pages = w.client(), [other] = pages, says = (who) => (p) => { const m = JSON.parse(p); w.sent.push(m); if (m.type === 'pool-auto-switched') last = who; }, opens = (who) => { const page = { readyState: 1, send: says(who) }; pages.add(page); s.clients.set(page, {}); return page; };
  let first = other; other.send = says(kind === 'place' ? '1' : 'x'); if (kind !== 'place') { s.clients = new Map(); first = opens('1'); if (beside) opens('2'); }
  w.eng.spendGuard.authorize = () => (room ? { ok: true } : { ok: false, why: 'hour-cap' }); w.eng.spendGuard.note = w.eng.spendGuard.release = () => { };
  if (out) { w.am.poolMemberOfSession = () => ({ id: w.A, held: true, origin: 'stamp' }); w.am.updatePool(w.P, { members: [w.B] }); }
  let Z = null; if (kind === 'place') {
    for (const x of [w.A, w.B]) w.am.get(x).providerId = ds.id;
    Z = w.am.createSubscription({ name: 'Member Z' }).id; const login = JSON.parse(fs.readFileSync(path.join(w.am.subDir(w.A), '.credentials.json'), 'utf8')); Object.assign(login.claudeAiOauth, { accessToken: 'z', refreshToken: 'rz' }); fs.writeFileSync(path.join(w.am.subDir(Z), '.credentials.json'), JSON.stringify(login), { mode: 0o600 });
    fs.writeFileSync(path.join(w.cacheDir, Z + '.json'), cacheOf(1)); w.am.updatePool(w.P, { members: [w.A, w.B, Z] }); w.am.ensureSessionPoolLink(w.P, sid, Z, { why: 'spawn' });
  }
  const n = () => w.restarts().length + (road ? road.ended.length : 0), sweep = () => { if (out) w.eng.sweepNonMemberLinks(); };
  const passes = async (k) => {   // everything k passes write of it, the queue's moves run to their end (a pool whose members are all spent says that at each pass, of itself: not counted)
    const got = [], o = console.log, e = console.warn, set = w.metas.set, said = () => [...w.notices, ...w.cards].filter(of).length, before = said(); let records = 0; w.metas.set = (...x) => { records++; return set.apply(w.metas, x); }; console.log = console.warn = (...x) => got.push(x.join(' '));
    try { for (let i = 0; i < k; i++) { w.eng._poolAutoLast.clear(); w.eng._poolSwitchAt.clear(); sweep(); w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }); w.eng.pumpFallbackMoves(); await w.settle(); } await w.settle(); } finally { console.log = o; console.warn = e; delete w.metas.set; }
    return { lines: got.filter((x) => x.includes(sid) || /restart/i.test(x)), records, said: said() - before };
  };
  for (const min of looks) await at(min * 60e3, async () => {
    if (min > 60) for (const [id, u5] of [[w.A, 1], [w.B, out ? 0.1 : 1]]) fs.writeFileSync(path.join(w.cacheDir, id + '.json'), cacheOf(u5));   // hours on: the members' readings are of that hour
    if (cleared && cleared === min) s.claudeSessionId = 'cid-another';
    if (Z && min === 20) { w.mute(() => w.am.remove(Z)); r.unplaced = !!w.am.unplacedOf(w.P, sid); }
    if (since && min === 20) { if (since === 'late') r.late = w.eng.takeRestartAsk(sid, w.restarts().pop().asked); else { first.readyState = 3; s.clients.delete(first); if (since === 'anew') opens('2'); } }
    const was = n(), l = linesOf(w, sid).length; await w.am.displaySettled();
    if (press === min) w.mute(() => w.eng.memberRemoved(w.P, [w.A], { why: 'removed-from-pool', pressed: WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } }), toPage: says('p') })); else w.mute(sweep);
    if (allow === min) pressAt(w, sid);
    await w.pass(); w.mute(() => w.eng.pumpFallbackMoves()); await until(w, () => n() > was || !room, engM || due.includes(min) ? 1500 : 75);
    if (n() > was) { r.asked.push(min); r.who += road && road.ended.length ? 'h' : last; await until(w, () => linesOf(w, sid).length > l || (road && road.reopened.length), 1500); }
    if (min === 30 && !r.asked.includes(30)) r.quiet = await passes(3);
    r.lines.push(...linesOf(w, sid).slice(l)); room = true;
  });
  r.made = road ? road.reopened.length : 0; return r;
};
const GAVE = (r) => r.lines.filter((x) => x.includes(GONE)), ends = (r, ...then) => GAVE(r).length === then.length && then.every((x, i) => GAVE(r)[i].endsWith(' ' + x)), rests = (r) => eq(r.asked, [0, 10, 50]) && r.who === '111' && ends(r, FEW, IN(40), IN(60)), nothing = (r) => eq(r.quiet, { lines: [], records: 0, said: 0 });
const UNTIL = 'until: at + (n > 1 ? Math.min(FALLBACK_REFUSED_BACKOFF_MAX_MS, HELD_RESTART_GAP_MS * 2 ** n) : HELD_RESTART_GAP_MS) }] : pages });';
const EVERY = engX(UNTIL, 'until: at + HELD_RESTART_GAP_MS }] : pages });', 'a miss like the first', 'engine-gap-every-ten-minutes');
const HOURS = { looks: [...MIN30, 105, 112, 235, 246], due: [0, 10, 50, 112, 235, 246] };
const am = await again('move'), amX = await red(again, 'move', { engM: EVERY }), ao = await again('out', HOURS), aoX = await red(again, 'out', { engM: EVERY });
ok(rests(am), '(主开发 r17021) a move to another provider under «allow» that no page makes: asked again when its stamp has run out, and from the second miss on its page rests, forty minutes and then an hour; the line says how long', am);
ok(eq(ao.asked, HOURS.due) && ends(ao, FEW, IN(40), IN(60), IN(60), FEW, IN(40)) && GAVE(ao)[0].includes(' stays on Member A for now — its move to Member B was not made'), '…of a conversation whose process holds a member that was taken out of the pool the same, for the pool takes it off that one at every pass: never longer than an hour, and an hour without a miss behind its rest the page begins anew', ao);
if (RED) ok([amX, aoX].every((r) => r.asked.length > 4), 'RED (round 727\'s find; loaded, run): an engine copy without that rest asks at the end of every stamp, a line in the conversation each time', { amX, aoX });
const capX = await red(again, 'out', { ...HOURS, engM: engX(UNTIL, 'until: at + (n > 1 ? HELD_RESTART_GAP_MS * 2 ** n : HELD_RESTART_GAP_MS) }] : pages });', 'a rest without an end', 'engine-gap-rest-doubles-on') }), newX = await red(again, 'out', { ...HOURS, engM: engX('n = p && at < p.until + FALLBACK_REFUSED_BACKOFF_MAX_MS ? p.n + 1 : 1;', 'n = p ? p.n + 1 : 1;', 'misses never forgotten', 'engine-gap-misses-kept') });
if (RED) ok(capX.asked.includes(50) && !capX.asked.includes(112) && newX.asked.includes(235) && !newX.asked.includes(246), 'CONTROL (loaded, run): an engine copy whose rest goes on doubling asks nobody after an hour, and one that forgets no miss lets the page rest an hour for its first miss of a new day', { capX, newX });
const ac = await again('move', { cleared: 20, due: [0, 10, 20, 30] }), acX = await red(again, 'move', { cleared: 20, engM: engX('p = m && m.conv === convHeld(s) ? m.pages', 'p = m ? m.pages', 'a rest of the window\'s', 'engine-gap-rest-of-another') });
ok(eq(ac.asked, [0, 10, 20, 30]), '…the rest is that conversation\'s own: another one in its window is asked for at once, and its page\'s misses are counted anew', ac);
if (RED) ok(acX.asked.includes(10) && !acX.asked.includes(20), 'CONTROL (loaded, run): an engine copy whose rest is the window\'s holds the new conversation back, without a word', acX);
const LEFT = engX(' || t.byPass === true || (!!s && !s.host && outsidePool(poolId, s, ofTheLink(() => heldPoolMemberFor(s, poolId))));', ' || t.byPass === true;', 'a member nobody misses', 'engine-gap-left-the-pool');
const ah = await again('out', { hour: true, looks: [0, 0.5], due: [0.5] }), ahX = await red(again, 'out', { hour: true, looks: [0, 0.5], engM: LEFT });
ok(!!ah.lines[0] && ah.lines[0].includes(" was not made: this hour's limit") && ah.lines[0].endsWith(' ' + NEXT) && eq(ah.asked, [0.5]), '…refused by the hour\'s limit, its line says that the pool asks again on its next pass, and the next pass, half a minute on, does', ah);
if (RED) ok(!!ahX.lines[0] && ahX.lines[0].endsWith(' ' + LIMIT) && eq(ahX.asked, [0.5]), 'CONTROL (loaded, run): an engine copy that does not look says that only a limit makes the pool ask, and the pool asks at its next pass', ahX);
const ap = await again('out', { press: 0 }), apX = await red(again, 'out', { press: 0, engM: LEFT });
ok(rests(ap), '(主开发 r17311) …and where a person\'s own press took the member out and the page that has the conversation open never made its restart: the pool takes the conversation off that member all the same, and the line says so', ap);
if (RED) ok(!!GAVE(apX)[0] && GAVE(apX)[0].endsWith(' ' + LIMIT) && apX.asked.includes(10), 'CONTROL (loaded, run): an engine copy that does not look says that only a limit makes the pool ask, and the pool asks when the stamp has run out', apX);

console.log('nobody else rests for it');
const ALONE = engX(' return ws ? Math.max(0, restUntil(sid, s, ws) - now) : 0; };   // how much', ' return m && m.to === to ? Math.max(0, ...m.pages.map((p) => p.until - now)) : 0; };   // how much', 'a rest by conversation and place alone', 'engine-gap-rest-of-all');
const an = await again('move', { since: 'anew', due: [0, 10, 20, 30] }), anX = await red(again, 'move', { since: 'anew', engM: ALONE });
ok(eq(an.asked, [0, 10, 20, 30]) && an.who === '1122', '(主开发 r17311) two misses, then the person loads that tab anew: the page that is there now missed nothing, it is asked when the stamp has run out, and its own misses are counted from the first', an);
const cl = await again('out', { since: 'closed', due: [0, 10, 20] }), clX = await red(again, 'out', { since: 'closed', engM: ALONE });
ok(eq(cl.asked, [0, 10, 20]) && cl.who === '11h' && cl.made === 1, '…or closes it, and no page has the conversation open: the hub ends it and opens it again by itself', cl);
if (RED) ok([anX, clX].every((r) => eq(r.asked, [0, 10, 50])), 'RED (round 754\'s find; loaded, run): an engine copy whose rest is the conversation\'s and the place\'s alone asks nobody for forty minutes, a good page before it or none', { anX, clX });
const la = await again('move', { since: 'late', due: [0, 10, 20, 30] }), laX = await red(again, 'move', { since: 'late', engM: engX('  pageWoke(String(sid || \'\'), Number(asked));   // …asked for late', '  // …asked for late', 'a late question nobody notes', 'engine-gap-late-not-noted') });
ok(la.late === false && eq(la.asked, [0, 10, 20, 30]), '…or the tab wakes and asks late for the restart it missed: no, that one was given up — and its page is awake, so it is asked again when the stamp has run out', la);
if (RED) ok(laX.late === false && eq(laX.asked, [0, 10, 50]), 'CONTROL (loaded, run): an engine copy that does not note that question leaves the page at rest, awake as it is', laX);
const FIRST = engX('const open = pageToAsk(t.serverId, s), mine', 'const open = openPageOf(s), mine', 'the first page that has it open', 'engine-gap-first-page-again');
const be = await again('out', { beside: true, due: [0, 10, 20, 30] }), beX = await red(again, 'out', { beside: true, engM: FIRST });
ok(eq(be.asked, [0, 10, 20, 30]) && be.who === '1212', '…and where two pages have it open, the other one is asked after a miss; both asleep, each rests from its own second miss on', be);
if (RED) ok(/^1+$/.test(beX.who) && beX.who.length > 3, 'CONTROL (loaded, run): an engine copy that asks the first page it finds asks the one that sleeps at the end of every stamp', beX);
const pr = await again('out', { press: 20, due: [0, 10, 20, 50] }), prX = await red(again, 'out', { press: 20, engM: engX('mine && restUntil(t.serverId, s, open) > now ? mine : open || mine;', 'open || mine;', 'a press handed to the page that rests', 'engine-gap-press-to-the-sleeper') });
ok(eq(pr.asked, [0, 10, 20, 50]) && pr.who === '11p1' && ends(pr, FEW, IN(40), IN(30), IN(60)), '…and a person who presses on another page while the one that has it open rests: the press is not held back, and the page it was pressed on is asked, for the person is there', pr);
if (RED) ok(eq(prX.asked, [0, 10, 20]) && prX.who === '111', 'CONTROL (loaded, run): an engine copy that asks the page that has it open hands that press to the one that sleeps, and its rest grows', prX);
const al = await again('move', { allow: 20, due: [0, 10, 20] }), alX = await red(again, 'move', { allow: 20, engM: engX('if (!isPress(pressed) && !pastRest && pageRests(sid, d.to, now)) return', 'if (!isPress(pressed) && pageRests(sid, d.to, now)) return', 'a queued press held back', 'engine-gap-queued-press-rests') });
ok(eq(al.asked, [0, 10, 20]) && al.who === '111' && ends(al, FEW, IN(40), IN(60)), '…a press that names no page, the fallback card\'s «Allow»: it is not held back either, and the page that has the conversation open is asked at once', al);
if (RED) ok(eq(alX.asked, [0, 10, 50]), 'CONTROL (loaded, run): an engine copy that looks for the rest under such a press asks nobody', alX);

console.log('nothing is written of it while it rests');
const pl = await again('place'), plX = await red(again, 'place', { engM: engX("  if (!isPress(pressed) && !pastRest && pageRests(sid, d.to, now)) return { moved: false, why: 'page-never-did' };", '', 'a look at the door alone', 'engine-gap-a-line-a-pass') });
ok(pl.unplaced === true && rests(pl), '(主开发 r17311) a conversation whose member was deleted after its page had missed the move off it twice: it has no place, every pass decides that move anew, and it rests the same', pl);
ok([am, ao, pl].every(nothing), '…and while its page rests three passes write nothing of any of the three: no line in the journal or in the conversation, no notice, no record', { move: am.quiet, out: ao.quiet, place: pl.quiet });
const aoJ = await red(again, 'out', { engM: engX(' || (!isPress(pressed) && pageRests(sid, to, now))) continue;', ') continue;', 'a sweep that does not look', 'engine-gap-sweep-writes') }), amJ = await red(again, 'move', { engM: engX("  if (by !== 'person' && (pageRests(sid, to, now) || wentOnTold(sid))) return null;", "  if (by !== 'person' && wentOnTold(sid)) return null;", 'a queue that does not look', 'engine-gap-queue-writes') });
if (RED) ok([plX, aoJ, amJ].every((r) => eq(r.asked, [0, 10, 50])) && plX.quiet.lines.length >= 3 && aoJ.quiet.lines.length >= 3 && aoJ.quiet.said >= 1 && amJ.quiet.records >= 2, 'CONTROL (loaded, run): engine copies that leave one of those looks out ask no page either, and write at every pass: a line, a notice, a record', { place: plX, out: aoJ, move: amJ });
report();
