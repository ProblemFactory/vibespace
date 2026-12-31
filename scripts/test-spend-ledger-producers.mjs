#!/usr/bin/env node
// B-574d, THE SPEND LEDGER's PRODUCERS (主开发 r15568 (1)): A TURN HELD FOR THE LEDGER's OWN WRITE ('ledger-unwritten') IS NEVER DROPPED
// AND NEVER ASKED IN A LOOP — the ask again is made by that write's LANDING, never by a timer. Each producer that meets it is driven here
// over its own real code: the pool's restart (the hub's road, a page's, a cross move), the automatic reset credit and a person's press of
// it, the auto-resume (at its hour, at once, off the engine's paced queue), an automation key's open, the stop nudge, the wake of a conversation
// that is back, the hand-over a turn's end makes, the wake of an ENDED conversation, the FIRST wake of one that has ended, ends in the wait or
// runs elsewhere (r16886). The ladder and the compaction stand in
// test-spend-held-lift §13, a member-bound pool's move in test-pool-auto-bound, the ledger itself in test-spend-ledger-slots.
// The guard is a real one whose landing a leg places (scripts/lib/ledger-hold.mjs): no clock, no load, no second process. Each has its RED; those of ⑨ are
// loaded and run by the slow twin, test-spend-ledger-producers-reds (this file with SPEND_LEDGER_PRODUCERS_REDS=1).
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies } from './mutant-copy.mjs';
import { ledgerHold } from './lib/ledger-hold.mjs';
import { diskAnswered } from './lib/disk-answers.mjs';
import { rig } from './lib/notify-retry-rigs.mjs';   // the ladder's rig: a stub registry, a scripted post
import fs from 'node:fs';
import path from 'node:path';
import { require, REPO, fail, pass, ck, quietSync, ENG_REL, engMod, engText, holder, cold, conv, target, until, page, pageSaysYes, world, onBill, reading, LIVE, AccountManager } from './pool-never-bill-world.mjs';   // the one pool world of the never-bill suites
const M = mutantCopies('spend-ledger-producers', REPO), RED = process.env.SPEND_LEDGER_PRODUCERS_REDS === '1';
const text = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const red = (rel, from, to, tag) => M.load(rel, anchored(text(rel), from, to, tag), tag);
const ROOT = scratchDir('ledger-producers'), UNWRITTEN = 'ledger-unwritten', SLOTS = require(path.join(REPO, 'src/spend-authorizer.js')).LEDGER_SLOTS;
let dirs = 0;
const dirOf = (tag) => { const d = path.join(ROOT, `${tag}-${++dirs}`); fs.mkdirSync(d, { recursive: true }); return d; };
let placed = false;
const hold = (deps = {}) => { const H = ledgerHold(dirOf('ledger'), { deps }); return placed ? unknownPayer(H) : H; };
/** B-54e3 c3a (主开发 r16118 M5): the same scenes, held because what the hub knows of who pays is too old ('picture-old', its own suite: test-spend-looks): the real
 *  guard behind, its answer placed from `useUp` on; `land` = what it stands on is read again, said for this scene's conversation; `elsewhere` = for another */
const LOOK = 'picture-old', HERE = 'look:made-up', SGD = require(path.join(REPO, 'src/server/spend-guard.js')), SAU = require(path.join(REPO, 'src/spend-authorizer.js'));
const unknownPayer = (H) => { const own = H.guard.authorize; let out = false; H.guard.authorize = (o) => { if (!out) return own(o); const v = SAU.authorizeUnattendedSpend({ reason: o.reason, identity: o.identity || null, state: SAU.emptyBudget(), pictureOld: { lacks: [{ what: 'signIn', why: 'old', age: 180e3 }], waits: SAU.payerWaits(o.reason, o.owed) }, ledger: null, now: Date.now() }); return Object.defineProperty(v, 'places', { value: HERE }); };
  return Object.assign(H, { useUp() { out = true; return SLOTS; }, land() { out = false; SGD.noteGateFree([LOOK], Date.now(), [HERE]); }, elsewhere() { SGD.noteGateFree([LOOK], Date.now(), ['look:another']); } }); };
const heldForTheLook = async (fn) => { placed = true; try { return await fn(); } finally { placed = false; } };
const turns = async (n = 10) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); await diskAnswered(); };   // …and what was asked of the disk by then has its answer (主开发 r18391)
/** a guard's three verbs handed to the placed ledger's guard, each ask recorded */
const wire = (G, H) => { const asked = []; G.authorize = (o) => { asked.push(o.reason); return H.guard.authorize(o); }; G.note = (o) => H.guard.note(o); G.release = (o) => H.guard.release(o); G.keepHoldsWhile = (fn) => H.guard.keepHoldsWhile(fn); return asked; };
/** four minutes on (a hold is good for three), the gate asked by another account — its sweep retires what nobody keeps — and the ledger written
 *  → the holds retired so far, and those the file lists (what a kill now would count) */
const fourMinutesOn = (H) => { const clock = Date.now; Date.now = () => clock() + 4 * 60_000; try { H.guard.authorize({ reason: 'job-notification', session: null, identity: { key: 'made-up-other', name: 'Other' }, hold: false }); H.guard.flush(); } finally { Date.now = clock; } return { retired: H.guard.snapshot().holdsExpired, listed: H.onDisk().open.holds.length }; };
/** the turns counted on the accounts of the scene (never the other account's, whose turns used the slots up) */
const counted = (H) => Object.entries(H.guard.snapshot().budget.identities || {}).filter(([k]) => k !== 'made-up-other').reduce((n, [, a]) => n + a.length, 0);
let n = 0;
/** a scene's heading, with the milliseconds gone: the row's figure is read from them */
const BEGUN = Date.now(), scene = (words) => console.log(`${words} [+${Date.now() - BEGUN} ms]`);
/** the fact `fn` waited for, looked at every other millisecond, inside `ms` */
const soon = async (fn, ms = 4000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 >= ms) return false; await new Promise((r) => setTimeout(r, 2)); } return true; };

scene('① the pool\'s restart');
/** a restart asked while every booked turn is used, a second pass of the pool meanwhile, then the landing */
async function restartHeld(E, { onPage = false } = {}) {
  const w = cold(E), road = holder.road, H = hold(), asked = wire(w.eng.spendGuard, H), sid = 'sess-lp-' + (++n), pg = onPage ? page() : null;
  conv(w, sid, { page: pg });
  const used = H.useUp();
  quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await turns();
  const pass2 = quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await turns();
  const before = { used, asked: asked.length, waits: pass2.waits.map((x) => x.why), ended: road.ended.length, paged: pg ? pg.sent.length : 0, counted: counted(H), said: w.notices.filter((x) => /^pool-restart-/.test(x.key)).length };
  if (H.elsewhere) { H.elsewhere(); await turns(); before.elsewhere = asked.length; }
  H.land(); await until(() => asked.length > before.asked, 300);
  if (asked.length > before.asked) await until(() => (pg ? pg.sent.length > 0 : road.reopened.length > 0));
  await turns();
  const atAsk = counted(H); if (pg) quietSync(() => pageSaysYes(w, pg));   // B-4b27: a page's restart is counted when that page makes it
  return { before, atAsk, asked: asked.length, ended: road.ended.length, reopened: road.reopened.length, paged: pg ? pg.sent.length : 0, counted: counted(H) };
}
const heldStill = (b, why = UNWRITTEN) => b.used === SLOTS && b.asked === 1 && b.waits.join() === why && b.ended === 0 && b.paged === 0 && b.counted === 0 && b.said === 0;
{ const r = await restartHeld(engMod);
  ck('① the hub\'s road: held for the ledger\'s write, nothing is ended, counted or said, and a second pass of the pool asks nothing; the landing asks it ONCE: ended, resumed, counted once', heldStill(r.before) && r.asked === 2 && r.ended === 1 && r.reopened === 1 && r.counted === 1, r);
  const p = await restartHeld(engMod, { onPage: true });
  ck('① a page\'s road: the page is asked nothing while it is held; the landing asks the page ONCE, counted once, at the page\'s yes — the hub ends nothing', heldStill(p.before) && p.asked === 2 && p.paged === 1 && p.ended === 0 && p.atAsk === 0 && p.counted === 1, p);
  const noHold = M.load(ENG_REL, anchored(engText, "  if (why === 'ledger-unwritten') { holdRestartForLedger(poolId, t); return; }\n", '', 'the restart kept for no landing'), 'restart-no-landing');
  const x = await restartHeld(noHold);
  ck('① RED: a restart kept for no landing — every pass of the pool asks it again, the landing asks nothing, nothing is restarted', x.before.asked === 2 && x.asked === 2 && x.ended === 0, x); }
{ const r = await heldForTheLook(() => restartHeld(engMod)), p = await heldForTheLook(() => restartHeld(engMod, { onPage: true }));
  ck('① held because what the hub knows of who pays is too old: nothing is ended, counted or said, a second pass asks nothing, nor does the lift of another conversation; its own asks it ONCE, on the hub\'s road and on a page\'s', heldStill(r.before, LOOK) && r.before.elsewhere === 1 && r.asked === 2 && r.ended === 1 && r.reopened === 1 && r.counted === 1 && heldStill(p.before, LOOK) && p.before.elsewhere === 1 && p.asked === 2 && p.paged === 1 && p.ended === 0 && p.counted === 1, { r, p });
  const x = await heldForTheLook(() => restartHeld(M.load(ENG_REL, anchored(engText, "  if (isPictureWhy(why)) { holdRestartForLedger(poolId, t, why, places, key); return; }", '', 'the look\'s restart kept for no lift'), 'restart-no-lift')));
  ck('① RED: kept for no lift — every pass of the pool asks it again, and its lift asks nothing', x.before.asked === 2 && x.asked === 2 && x.ended === 0, x); }
/** the hub's restart whose resume answers after more than the hold's own three minutes (a slow machine, a long transcript) */
async function restartLong(E) {
  const w = cold(E), road = holder.road, H = hold(), sid = 'sess-lp-' + (++n), resume = road.reopen; wire(w.eng.spendGuard, H); let open = null; const gate = new Promise((r) => { open = r; });
  road.reopen = async (...a) => { await gate; return resume(...a); };
  conv(w, sid); quietSync(() => w.eng.sendColdRestart(w.P, target(sid))); await until(() => road.ended.length > 0); await turns();
  const out = { ...fourMinutesOn(H), counted: counted(H) }; open(); await until(() => road.reopened.length > 0 && counted(H) > 0); await turns(); H.guard.flush();
  return { out, reopened: road.reopened.length, counted: counted(H), listed: H.onDisk().open.holds.length };
}
{ const r = await restartLong(engMod);
  ck('① a restart whose resume takes four minutes: its place in the ceiling is kept while it flies — a kill then would count it — and it is counted once when it answers', r.out.retired === 0 && r.out.listed === 1 && r.out.counted === 0 && r.reopened === 1 && r.counted === 1 && r.listed === 0, r);
  const x = await restartLong(M.load(ENG_REL, anchored(engText, '  if (flies) { boundKeeper(); _boundHolds.add(flies); }\n', '', 'the restart nobody keeps'), 'restart-not-kept'));
  ck('① RED: nobody keeps it — retired after three minutes, the file lists it no more, and a kill before its count loses the turn', x.out.retired === 1 && x.out.listed === 0, x); }
/** nothing is left to restart when the write lands: `change` is what happened to the conversation while it waited (a page has it open) */
async function restartMoot(E, change, { to = false } = {}) {
  const w = cold(E), H = hold(), asked = wire(w.eng.spendGuard, H), sid = 'sess-lp-' + (++n), pg = page(), s = conv(w, sid, { page: pg });
  H.useUp(); quietSync(() => w.eng.sendColdRestart(w.P, target(sid, to ? { to: w.id.Q } : {}))); await turns();
  const before = asked.length; change(w, s, sid); quietSync(() => H.land()); await turns(30);
  return { before, asked: asked.length, paged: pg.sent.length, ended: holder.road.ended.length, said: w.notices.filter((x) => /-waitsLink-\d+$/.test(x.key)).length };
}
{ const cameBack = (w) => { const D = w.id.D; w.am.poolMemberOfSession = () => ({ id: D, held: true, origin: 'stamp' }); }, cleared = (w, s) => { s.claudeSessionId = 'c-another'; }, ended = (w, s, sid) => { w.sessions.delete(sid); };
  const none = (r) => r.before === 1 && r.asked === 1 && r.paged === 0 && r.ended === 0, got = { cameBack: await restartMoot(engMod, cameBack), cleared: await restartMoot(engMod, cleared), ended: await restartMoot(engMod, ended) };
  ck('① while it waited its link came back to the member its process holds, or its window took another conversation (a /clear), or it ended: the landing asks nothing and restarts nothing', none(got.cameBack) && none(got.cleared) && none(got.ended), got);
  const x = await restartMoot(M.load(ENG_REL, anchored(engText, '    if (landsNow && heldPoolMemberFor(s, poolId) === landsNow) continue;', '    ', 'restarted onto the member it holds'), 'restart-moot-link'), cameBack);
  const y = await restartMoot(M.load(ENG_REL, anchored(engText, 'if (cross || !s || (s.claudeSessionId || s.backendSessionId || null) !== t.backendSessionId) continue;', 'if (cross || !s) continue;', 'the window that took another conversation'), 'restart-moot-clear'), cleared);
  ck('① RED: without either look its page is asked to restart it all the same — for the member it already holds, or by the id of the conversation that left', x.asked === 2 && x.paged === 1 && y.asked === 2 && y.paged === 1, { x, y }); }
{ const unread = (w) => { w.am.poolCurrentFor = (p, sid, { told = {} } = {}) => { told.why = 'unread'; told.code = 'EIO'; told.own = true; return null; }; };   // B-b189: its own link does not read when the write lands
  const r = await restartMoot(engMod, unread, { to: true });
  ck('① while it waited its own link stopped answering: the landing puts nobody in its place, not even the member decided before the wait — its page is asked nothing, nothing is ended or counted, its line says why once', r.before === 1 && r.asked === 1 && r.paged === 0 && r.ended === 0 && r.said === 1, r);
  const x = await restartMoot(M.load(ENG_REL, anchored(engText, 'linkMemberOf(s, told) || (linkLost(told, poolId) ? null : t.to)) }).to;   // B-b189: a link that does not say hands no member', 'linkMemberOf(s, told) || t.to) }).to;   // B-b189: a link that does not say hands no member', 'the member decided before the wait'), 'restart-moot-unread'), unread, { to: true });
  ck('① RED: a landing that falls back to that member asks the page to restart it there', x.asked === 2 && x.paged === 1, x); }
/** a cross move (it hands its own go): undone at the wait, decided anew by the pool's pass at the landing — never made by the landing itself */
async function crossHeld(E) {
  let scans = 0, made = 0; const undone = [];
  const w = cold(E, { extra: { getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { }, scan() { scans++; }, scanSettled: async () => { } }) } }), H = hold(), asked = wire(w.eng.spendGuard, H), sid = 'sess-lp-' + (++n);
  conv(w, sid); H.useUp();
  quietSync(() => w.eng.sendColdRestart(w.P, target(sid, { to: w.id.Q, model: 'deepseek-chat', go: () => { made++; return true; }, waited: (why) => undone.push(why) }))); await turns();
  const before = scans; H.land(); await until(() => scans > before, 300); await turns();
  return { asked: asked.length, made, undone, passed: scans > before };
}
{ const r = await crossHeld(engMod);
  ck('① a cross move: its caller is told it waits, nothing is moved; the landing runs the pool\'s own pass, which decides it anew', r.made === 0 && r.undone.join() === UNWRITTEN && r.passed === true && r.asked === 1, r);
  const x = await crossHeld(M.load(ENG_REL, anchored(engText, "  if (held.some((h) => h.cross)) poolPass().catch(() => { });\n", '', 'no pass at the landing'), 'cross-no-pass'));
  ck('① RED: without that pass the landing passes a held cross move by', x.passed === false && x.made === 0, x); }

scene('② the reset credit: the automatic rung and a person\'s press');
const nowS = () => Math.floor(Date.now() / 1000);
function creditWorld(E = engMod, extra = {}) {
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  const root = dirOf('credit'), data = path.join(root, 'data'), cache = path.join(data, 'usage-cache'), R = nowS() + 3 * 86400;
  fs.mkdirSync(cache, { recursive: true }); fs.mkdirSync(path.join(data, 'session-buffers'), { recursive: true });
  const am = new AccountManager({ dataDir: data }), CX = quietSync(() => am.createCodexSubscription({ name: 'Foxtrot' })).id, CY = quietSync(() => am.createCodexSubscription({ name: 'Golf' })).id, sid = 'sess-cr-' + (++n);
  for (const id of [CX, CY]) fs.writeFileSync(path.join(cache, id + '.json'), JSON.stringify({ fetchedAt: Date.now(), source: 'codex-rate-limits', limitId: 'codex', spendControlReached: false, resetCredits: { availableCount: 2, at: Date.now() }, sevenDay: { usedPercent: 100, resetsAt: R, windowMinutes: 10080 } }));
  fs.writeFileSync(path.join(data, 'session-buffers', sid + '.json'), JSON.stringify({ caps: { resetCreditKey: true } }));
  const writes = [], cards = [], s = { _historyLoaded: true, _normalizer: { injectPeerCard: (c) => cards.push(c) }, backend: 'codex', mode: 'chat', _webuiId: sid, _accountId: CX, pty: { write: (x) => { writes.push(JSON.parse(String(x)).type); return true; } }, name: 'codex' };
  const sessions = new Map([[sid, s]]), eng = E.create({ app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cache, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice() { }, serverSetting: () => undefined, harnessSetting: () => 'auto', harnessDeclares: () => true, getAccounts: () => am, getHosts: () => null, getUsageHistory: () => null, recordUsageAttribution() { }, adapterRegistry: { get() { return null; } }, getAutoResume: () => null, getQuotaProbe: () => null, getUserTodos: () => null, ...extra });
  const H = hold(), asked = wire(eng.spendGuard, H);
  return { eng, am, s, sessions, CX, CY, R, writes, cards, H, asked, wall: () => quietSync(() => eng.resetCreditRung(s, { resetsAtSec: R, lane: 'plan:7d', key: CX })) };
}
async function creditHeld(E, { other = false, end = (H) => H.land() } = {}) {
  const W = creditWorld(E); W.H.useUp();
  const first = W.wall(), second = W.wall(), before = W.asked.length;   // the wall is stated twice while it waits
  if (other === 'wall') W.s._resetCreditEvent = 'another wall';
  if (other === 'account') W.s._accountId = W.CY;
  if (other === 'ended') W.sessions.delete(W.s._webuiId);
  const quietBefore = W.cards.length;
  quietSync(() => end(W.H)); await turns();
  return { first, second, before, quietBefore, asked: W.asked.length, writes: W.writes.slice(), cards: W.cards.map((c) => String(c.text)) };
}
{ const r = await creditHeld(engMod);
  ck('② the automatic rung: held, no request is written, the ladder stays at it (as for a credit in flight) and the same wall stated again asks nothing; the landing asks it ONCE and the one request goes out', r.first === 'consumed' && r.second === 'consumed' && r.before === 1 && r.asked === 2 && r.writes.join() === 'codex-reset-credit', r);
  const o = {}; for (const other of ['wall', 'account', 'ended']) o[other] = await creditHeld(engMod, { other });
  ck('② …a conversation that met ANOTHER wall meanwhile, or is on another account now, or ended: the landing spends nothing for the old one', Object.values(o).every((v) => v.asked === 1 && v.writes.length === 0 && v.cards.length === 0), o);
  const f = await creditHeld(engMod, { end: (H) => H.refuse('ENOSPC') });
  ck('② …that write refused by the disk: no credit is used, and the conversation\'s card says ONCE why and offers it to the person', f.quietBefore === 0 && f.asked === 1 && f.writes.length === 0 && f.cards.length === 1 && /2 stored reset credits available/.test(f.cards[0]) && /Not used automatically: VibeSpace's record of turns nobody typed is not saved to disk yet\.$/.test(f.cards[0]), f);
  const xa = await creditHeld(M.load(ENG_REL, anchored(engText, '        else if ((({ ci: c2, payer: p2 }) => !!p2.missing || c2.key === ci.key)(creditAsk(session))) {\n', '        else if (true) {\n', 'the account that changed'), 'credit-account'), { other: 'account' }), xf = await creditHeld(M.load(ENG_REL, anchored(engText, "        if (!landed) { if (!require('./spend-guard.js').hubEnds()) wallCard(", "        if (!landed) { if (false) wallCard(", 'the failed write without a word'), 'credit-no-word'), { end: (H) => H.refuse('ENOSPC') });
  ck('② RED: without the look at the account the OTHER account\'s credit is spent for a wall it never met; without the word nobody is told that credits stand unused', xa.asked === 2 && xa.writes.length === 1 && xf.cards.length === 0 && xf.writes.length === 0, { xa, xf });
  const st = await creditHeld(engMod, { end: (H) => H.guard.endLandingWaits() }), xs = await creditHeld(M.load(ENG_REL, anchored(engText, "if (!require('./spend-guard.js').hubEnds()) wallCard(", 'if (true) wallCard(', 'a stop said as a failure'), 'credit-stop-said'), { end: (H) => H.guard.endLandingWaits() });
  ck('② …the hub is told to stop in that wait: no credit is used, and nobody is told that a write failed', st.asked === 1 && st.writes.length === 0 && st.cards.length === 0, st);
  ck('② RED: a stop said as a failed write — the conversation\'s card names a disk that is well', xs.cards.length === 1 && /is not saved to disk yet/.test(xs.cards[0]), xs);
  const x = await creditHeld(M.load(ENG_REL, anchored(engText, "    if (!wr.ok && wr.why === 'ledger-unwritten') {\n", "    if (wr.why === 'never') {\n", 'the credit dropped at the hold'), 'credit-dropped'));
  ck('② RED: the rung without its landing — the credit is dropped for a write a few milliseconds away', x.writes.length === 0 && x.asked === x.before, x); }
{ const r = await heldForTheLook(() => creditHeld(engMod));   // B-54e3 c3a: SKIPPED by name, not owed: a stored credit is never spent at a late lift
  ck('② held because what the hub knows of who pays is too old: the rung is skipped, no credit is used, now or at the lift, and the conversation\'s card says it was not tried and what was not known', r.first === 'skipped' && r.writes.length === 0 && r.cards.length >= 1 && r.cards.every((c) => /2 stored reset credits available/.test(c) && /it was not tried — who would pay for this turn, and whether that account may, is not known recently enough: the account's sign-in was last read 3 min ago/.test(c)), r); }
const RC = 'src/routes/reset-credit.js', HELPER = require(path.join(REPO, 'src/codex-reset-helper.js'));
/** `helper`: no conversation can carry the press, so ONE helper process does (a stand-in that answers nothing: its starts are counted) ·
 *  `read`: an earlier request got no answer — the account is read first (the engine's answer to the first ask is placed), and the turns booked
 *  are used up in that read, so the press waits at its SECOND ask */
async function pressHeld(Routes, { E = engMod, helper = false, read = false } = {}) {
  const W = creditWorld(E, helper ? { resetCreditHelper: { codexCmd: 'a-made-up-codex' } } : {}), posts = {}; let starts = 0, reads = 0;
  const engine = read ? { consumeResetCreditFor: (id, o) => (o.afterRead ? W.eng.consumeResetCreditFor(id, o) : { ok: false, code: 'unsettled', needsRead: true, error: 'placed', preview: { resetsAtSec: W.R } }), settleResetCreditByRead: async () => { reads++; W.H.useUp(); return { how: 'not-landed' }; } } : W.eng;
  Routes.registerResetCreditRoutes({ get() { }, post: (p, h) => { posts[p] = h; } }, { engine });
  if (helper) { W.sessions.clear(); W.am._readAuthFor = () => ({ loggedIn: true }); }
  const realStart = HELPER.consumeResetCreditViaAppServer; HELPER.consumeResetCreditViaAppServer = () => { starts++; return new Promise(() => { }); };
  if (!read) W.H.useUp();
  const res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  const o = console.log; console.log = () => { };
  try { posts['/api/accounts/:id/reset-credit']({ params: { id: W.CX }, headers: {}, body: { sessionId: W.s._webuiId, expect: { resetsAtSec: W.R } } }, res); await turns(); } finally { console.log = o; }
  const before = { answered: !!res.body, asked: W.asked.length };
  quietSync(() => W.H.land()); await turns(); await until(() => !!res.body); HELPER.consumeResetCreditViaAppServer = realStart;
  return { before, code: res.code, body: res.body && { ok: res.body.ok, code: res.body.code, via: res.body.via }, asked: W.asked.length, writes: W.writes.slice(), starts, reads };
}
{ const r = await pressHeld(require(path.join(REPO, RC)));
  ck('② a person\'s press: held for the write, its answer waits with it; the landing asks it ONCE more and the request goes out (200)', r.before.answered === false && r.before.asked === 1 && r.asked === 2 && r.code === 200 && r.body.ok === true && r.writes.join() === 'codex-reset-credit', r);
  const x = await pressHeld(red(RC, 'while (held(c) && await SG.whenLedgerLands(by - Date.now())) c =', 'while (false) c =', 'the press that waits for no landing'));
  ck('② RED: a press that waits for no landing is refused at once', x.before.answered === true && x.code === 429 && x.writes.length === 0, x);
  const h = await pressHeld(require(path.join(REPO, RC)), { helper: true });
  ck('② …with no conversation to carry it the press travels by the helper: held the same way, the landing asks it ONCE more and ONE helper is started (200)', h.before.answered === false && h.before.asked === 1 && h.asked === 2 && h.starts === 1 && h.code === 200 && h.body.via === 'helper' && h.writes.length === 0, h);
  const xh = await pressHeld(require(path.join(REPO, RC)), { helper: true, E: M.load(ENG_REL, anchored(engText, '...(hw.code ? {} : { spendWhy: hw.why || null }) };', '};', 'the helper road that names no hold'), 'helper-no-why') });
  ck('② RED: the helper road\'s refusal without the ceiling\'s own code — the press is refused at once and no helper is started', xh.before.answered === true && xh.code === 429 && xh.starts === 0, xh);
  const s = await pressHeld(require(path.join(REPO, RC)), { read: true });
  ck('② …an earlier request got no answer: the account is read ONCE, and a press held at its second ask waits for the landing too (200, one request)', s.reads === 1 && s.before.answered === false && s.before.asked === 1 && s.asked === 2 && s.code === 200 && s.writes.join() === 'codex-reset-credit', s);
  const xs = await pressHeld(red(RC, '        if (held(r)) r = await atLanding(r, again);\n', '', 'the second ask that waits for no landing'), { read: true });
  ck('② RED: the second ask without that wait is refused at once', xs.before.answered === true && xs.code === 429 && xs.writes.length === 0, xs); }

scene('③ the auto-resume');
const AR = 'src/server/auto-resume.js';
/** `now`: an immediate continue (a pool's switch); else the reset's own hour, by the tick · `meanwhile`: what happened to its arm while it waited */
async function resumeHeld(Mod, now, meanwhile = null) {
  const H = hold({ identityOf: () => ({ key: 'sub-a', name: 'Alpha' }) }), asked = [], fired = [], sessions = new Map(), id = 'sess-ar-' + (++n), T = Date.now();
  const ar = Mod.create({ dataDir: dirOf('resume'), activeSessions: sessions, serverSetting: () => true, log: () => { }, sendToSession: (x) => { fired.push(x); return true; }, fireIdentity: () => ({ key: 'sub-a', name: 'Alpha' }),
    authorizeSpend: (x, s2, identity, o) => { asked.push(!!(o && o.hold)); return H.guard.authorize({ reason: 'auto-resume', session: s2, sessionId: x, identity, hold: !!(o && o.hold) }); },
    noteSpend: (x, s2, identity, h) => H.guard.note({ reason: 'auto-resume', session: s2, identity, hold: h }), releaseSpend: (x, s2, h) => H.guard.release({ hold: h }) });
  const s = { backend: 'claude', mode: 'chat', _webuiId: id, _autoResume: true, name: 'c' };
  sessions.set(id, s); ar.armIfEnabled(id, s, T + (now ? 3600_000 : 60_000), 'usage limit');
  H.useUp();
  if (now) ar.fireNow(id, 'the pool moved it'); else { ar.tick(T + 120_000); ar.tick(T + 150_000); }   // the tick passes it over while it waits
  await turns();
  const before = { asked: asked.length, fired: fired.length };
  if (meanwhile) meanwhile(ar, id, s, T);
  H.land(); await turns(); await ar.whenSettled(); await turns();
  const atLanding = fired.length; ar.tick(T + 180_000); await turns(); await ar.whenSettled(); await turns();   // a tick right behind the landing
  const out = { before, atLanding, asked: asked.length, fired: fired.length, counted: counted(H) }; if (typeof ar.stop === 'function') ar.stop();
  return out;
}
{ const mod = require(path.join(REPO, AR));
  for (const now of [false, true]) { const r = await resumeHeld(mod, now); ck(`③ ${now ? 'an immediate continue (its moment has no later ask of its own)' : 'a continue at its hour'}: held, asked ONCE while it waits${now ? '' : ' (two ticks)'}; the landing sends it (its look, then its hold), counted once, and a tick right behind it asks and sends nothing more`, r.before.asked === 1 && r.before.fired === 0 && r.atLanding === 1 && r.fired === 1 && r.asked === 3 && r.counted === 1, r); }
  for (const now of [false, true]) { const r = await heldForTheLook(() => resumeHeld(mod, now)); ck(`③ ${now ? 'an immediate continue' : 'a continue at its hour'}, held because what the hub knows of who pays is too old: asked once while it waits, sent at its lift, counted once`, r.before.asked === 1 && r.before.fired === 0 && r.atLanding === 1 && r.fired === 1 && r.asked === 3 && r.counted === 1, r); }
  const again = (ar, id, s, T) => ar.armIfEnabled(id, s, T + 7_200_000, 'another limit'), spent = (ar, id) => ar.noteRecovered(id, 'a turn landed');
  const ra = await resumeHeld(mod, true, again), rs = await resumeHeld(mod, true, spent), quiet = (r) => r.before.asked === 1 && r.asked === 1 && r.fired === 0 && r.counted === 0;
  ck('③ the conversation met ANOTHER limit while it was held (its arm replaced by one for a later hour), or a turn landed there (its arm spent): the landing sends nothing for the old one, nor does a tick behind it', quiet(ra) && quiet(rs), { ra, rs });
  const old = 'the old wait sent on the new arm', xa = await resumeHeld(M.load(AR, anchored(anchored(text(AR), 'if (!session || !a || a !== f.a || a.fired', 'if (!session || !a || a.fired', old), 'attemptFire(id, session, f.a, f.kind,', 'attemptFire(id, session, armed.get(id), f.kind,', old), old), true, again);   // (row B-e6fc: the ask is made for its own wait, a second guard)
  ck('③ RED: without the look at the arm the old wait\'s continue goes out on the new one, two hours early', xa.atLanding === 1 && xa.counted === 1, xa);
  const noWait = red(AR, 'places: (asked && asked.places) || null }; ledgerWaits.set(id, { a, ...fire });', 'places: (asked && asked.places) || null };', 'a continue kept for no landing');
  const x = await resumeHeld(noWait, true), y = await resumeHeld(noWait, false);
  ck('③ RED: kept for no landing — the immediate continue is lost, the timed one is asked by every tick', x.fired === 0 && y.before.asked === 2 && y.atLanding === 0, { x, y }); }

/** three continues the engine's ONE PACED QUEUE asks (their account came back), each held for a write the disk refuses; then it lands. The gate
 *  is the engine's own: inside the queue's mark on what is filed, else a pass of the pool and a usage read */
const PACE_MS = 25, UCW = require(path.join(REPO, 'src/usage-cache-write.js'));
async function queueHeld(Mod, kind = 'wake') {
  const H = hold({ identityOf: () => ({ key: 'sub-a', name: 'Alpha' }) }), asked = [], sent = [], sids = [1, 2, 3].map(() => 'sess-pq-' + (++n)); let reads = 0, ar = null;
  const w = quietSync(() => world({ D: LIVE, Q: LIVE }, undefined, engMod, AccountManager, { getAutoResume: () => ar, getQuotaProbe: () => Object.assign(async () => { reads++; return false; }, { refusal: () => null }), offerTiming: { paceMs: PACE_MS, gateWaitMs: 2000, floorMs: 0, pollMs: 2 } }));
  ar = Mod.create({ dataDir: dirOf('queue'), activeSessions: w.sessions, serverSetting: () => true, log: () => { }, sendToSession: (x) => { sent.push({ x, at: Date.now() }); return true; }, fireIdentity: (x, s2) => w.eng.fireIdentityFor(s2), beforeFire: (x, s2, o) => w.eng.beforeAutoResumeFire(x, s2, o),
    authorizeSpend: (x, s2, identity, o) => { asked.push(x); return H.guard.authorize({ reason: 'auto-resume', session: s2, sessionId: x, identity, hold: !!(o && o.hold) }); },
    noteSpend: (x, s2, identity, h) => H.guard.note({ reason: 'auto-resume', session: s2, identity, hold: h }), releaseSpend: (x, s2, h) => H.guard.release({ hold: h }) });
  for (const x of sids) { const s2 = quietSync(() => onBill(w, x)); s2.mode = 'chat'; s2._autoResume = true; ar.armIfEnabled(x, s2, Date.now() + 3600_000, 'usage limit', { bucket: 'fiveHour' }); }
  H.useUp(); H.refuse('ENOSPC');
  const o = console.log, e = console.warn; console.log = () => { }; console.warn = () => { };
  try {
    if (kind === 'wake') for (const x of sids) w.eng._paceContinue(x, w.id.D, kind, 'its account came back', 'member-usable');
    else { await new Promise((r) => setTimeout(r, 5)); const at = Date.now(); UCW.writeCacheObject({ cacheDir: w.cacheDir, key: w.id.D, obj: { ...reading({ u5: 0.03, u7: 0.41 }), fetchedAt: at }, measuredAt: at, source: 'on-demand', backend: 'claude' }); }   // a reading of their account is filed, its numbers moved (one that repeats them is no new measure): the engine offers it
    await soon(() => asked.length >= 3 && w.eng._offerIdle());
    const before = { asked: asked.length, sent: sent.length, reads };
    H.land(); await soon(() => sent.length >= 3); await soon(() => w.eng._offerIdle()); await ar.whenSettled(); await turns();
    const gaps = sent.slice(1).map((x, i) => x.at - sent[i].at);
    return { before, sent: sent.map((x) => sids.indexOf(x.x)).join(), once: new Set(sent.map((x) => x.x)).size === sent.length, reads, paced: gaps.every((g) => g >= PACE_MS - 1), gaps };
  } finally { console.log = o; console.warn = e; if (typeof ar.stop === 'function') ar.stop(); }
}
{ const mod = require(path.join(REPO, AR)), r = await queueHeld(mod), f = await queueHeld(mod, 'offer');
  ck('③ three continues of the paced queue, held for a write that FAILS: asked once each; the landing gives them BACK TO THE QUEUE — each sent once, one at a time at its pace, judged on what is filed (no usage read)', r.before.asked === 3 && r.before.sent === 0 && r.sent === '0,1,2' && r.once && r.paced && r.reads === 0, r);
  ck('③ …and a reading of their account OFFERED to them, held the same way: the landing gives each back to the queue that offered it', f.before.asked === 3 && f.before.sent === 0 && f.sent === '0,1,2' && f.once && f.paced && f.reads === 0, f);
  const x = await queueHeld(red(AR, 'if (f.requeue) f.requeue(); else attemptFire(', 'attemptFire(', 'the queue\'s continues asked by the landing itself'));
  ck('③ RED: asked by the landing itself, they go past the queue: the pool\'s own gate asks the vendor for a usage read', x.before.asked === 3 && x.reads >= 1, x); }
/** a continue held for the write while its account's readings keep coming (a harness pushes one every few seconds) */
async function readingsHeld(Mod) {
  const H = hold({ identityOf: () => ({ key: 'sub-a', name: 'Alpha' }) }), asked = [], fired = [], sessions = new Map(), id = 'sess-rd-' + (++n);
  const ar = Mod.create({ dataDir: dirOf('readings'), activeSessions: sessions, serverSetting: () => true, log: () => { }, sendToSession: (x) => { fired.push(x); return true; }, fireIdentity: () => ({ key: 'sub-a', name: 'Alpha' }),
    authorizeSpend: (x, s2, identity, o) => { asked.push(x); return H.guard.authorize({ reason: 'auto-resume', session: s2, sessionId: x, identity, hold: !!(o && o.hold) }); }, noteSpend: (x, s2, identity, h) => H.guard.note({ reason: 'auto-resume', session: s2, identity, hold: h }), releaseSpend: (x, s2, h) => H.guard.release({ hold: h }) });
  const s = { backend: 'claude', mode: 'chat', _webuiId: id, _autoResume: true, name: 'c' }, open = { fiveHour: { utilization: 0.05, resetsAt: Math.floor(Date.now() / 1000) + 18000 } }; sessions.set(id, s);
  ar.armIfEnabled(id, s, Date.now() + 3600_000, 'usage limit', { bucket: 'fiveHour' });
  H.useUp(); const whys = []; for (let i = 0; i < 5; i++) { whys.push(ar.noteQuotaReading(id, open, 'a pushed reading').why); await turns(3); }
  const before = asked.length; H.land(); await turns(); await ar.whenSettled(); await turns(); if (typeof ar.stop === 'function') ar.stop();
  return { whys, before, fired: fired.length };
}
{ const r = await readingsHeld(require(path.join(REPO, AR)));
  ck('③ its account\'s readings keep coming while it is held: the first asks, the others pass it over by name; the landing sends it once', r.before === 1 && r.whys.slice(1).every((x) => x === 'owed-to-landing') && r.fired === 1, r);
  const x = await readingsHeld(red(AR, "    if (owedToLanding(id)) return { ...v, open: false, why: 'owed-to-landing',", "    if (false) return { ...v, open: false, why: 'owed-to-landing',", 'each reading an ask'));
  ck('③ RED: each reading an ask of its own — one a push, each a line in the journal', x.before === 5, x); }

scene('④ an automation key\'s open');
const OPS = 'src/server/conversation-ops.js';
const TABLES = { backends: ['claude'], chatBackends: ['claude'], byBackend: { claude: { models: ['opus'], modelFree: true, efforts: ['high'], effortFree: true, permissionModes: ['auto'] } } };
async function openHeld(Mod, end) {
  const H = hold(), sessions = new Map(), made = [], G = {}, asked = wire(G, H);
  const ops = Mod.forDeps({ spendGuard: G, activeSessions: sessions, getSessionKey: () => '', specTables: () => TABLES, WS_OPEN: 1, handleCreate: async (ws, data) => { const id = 'sess-op-' + (++n); made.push(data.sessionName); sessions.set(id, { name: data.sessionName, cwd: data.cwd, mode: data.mode, backend: data.backend, clients: new Map([[ws, {}]]) }); ws.send(JSON.stringify({ type: 'created', sessionId: id, name: data.sessionName, cwd: data.cwd, mode: data.mode, reqId: data.reqId, billing: { accountId: null } })); } });
  H.useUp(); let r = null;
  ops.openConversation({ backend: 'claude', mode: 'chat', name: 'a made-up worker', cwd: ROOT }, { kind: 'automation', key: 'ak1', keyName: 'dispatch', subject: 'session:c0ffee', cid: 'c0ffee', sessionKey: 'claude:c0ffee' }).then((x) => { r = x; }, (e) => { r = { threw: String(e && e.message) }; });
  await turns(); const before = { answered: !!r, asked: asked.length, made: made.length };
  end(H); await turns(); await until(() => !!r);
  return { before, asked: asked.length, made: made.length, ok: !!(r && r.ok), code: r && r.code, bucket: r && r.bucket, threw: r && r.threw, counted: counted(H) };
}
{ const mod = require(path.join(REPO, OPS)), r = await openHeld(mod, (H) => H.land());
  ck('④ held: nothing is opened and the key\'s request waits; the landing asks it ONCE more, one conversation opens, counted once', r.before.answered === false && r.before.asked === 1 && r.before.made === 0 && r.asked === 2 && r.made === 1 && r.ok && r.counted === 1, r);
  const f = await openHeld(mod, (H) => H.refuse('ENOSPC'));
  ck('④ the write FAILS: the key is answered at once, by name (spend_refused, ledger-unwritten) — nothing opened, nothing asked again', f.before.answered === false && !f.ok && f.code === 'spend_refused' && f.bucket === UNWRITTEN && f.asked === 1 && f.made === 0, f);
  const x = await openHeld(red(OPS, "await require('./spend-guard.js').askAtLandings(askSpend);", 'askSpend();', 'the open that waits for no landing'), (H) => H.land());
  ck('④ RED: an open that waits for no landing is refused at once, and nothing opens', x.before.answered === true && x.code === 'spend_refused' && x.made === 0, x); }
/** the create answers after the open's own ninety seconds (that timer is run by the leg): the key was told «no answer», and the conversation opens
 *  later all the same — or never does. `no` = the refusal it ends in · `inTime`: it answers before those ninety seconds */
async function openLate(Mod, opens = true, { no = { code: 'spawn_failed', message: 'placed' }, inTime = false } = {}) {
  const H = hold(), sessions = new Map(), G = {}; wire(G, H); let bound = null, answerNow = null; const gate = new Promise((r) => { answerNow = r; }), realTimer = globalThis.setTimeout;
  const ops = Mod.forDeps({ spendGuard: G, activeSessions: sessions, getSessionKey: () => '', specTables: () => TABLES, WS_OPEN: 1, handleCreate: async (ws, data) => { await gate; const id = 'sess-op-' + (++n); if (opens) sessions.set(id, { name: data.sessionName, cwd: data.cwd, mode: data.mode, backend: data.backend, clients: new Map([[ws, {}]]) }); ws.send(JSON.stringify(opens ? { type: 'created', sessionId: id, reqId: data.reqId } : { type: 'error', ...no, reqId: data.reqId })); } });
  globalThis.setTimeout = (fn, ms, ...a) => { if (ms === Mod.OPEN_TIMEOUT_MS) { bound = fn; return realTimer(() => { }, 0); } return realTimer(fn, ms, ...a); };
  let r = null;
  try { ops.openConversation({ backend: 'claude', mode: 'chat', name: 'a made-up worker', cwd: ROOT }, { kind: 'automation', key: 'ak1', keyName: 'dispatch', subject: 'session:c0ffee', cid: 'c0ffee', sessionKey: 'claude:c0ffee' }).then((x) => { r = x; }); await until(() => !!bound); } finally { globalThis.setTimeout = realTimer; }
  if (inTime) answerNow(); else bound();
  await until(() => !!r); await turns();
  const told = { code: r.code, words: JSON.stringify(r).includes('later') }, out = { ...fourMinutesOn(H), counted: counted(H) };
  const log = console.log, lines = []; console.log = (...a) => lines.push(a.join(' '));
  try { answerNow(); await turns(30); } finally { console.log = log; }
  H.guard.flush();
  return { told, out, reads: JSON.stringify(r) + lines.join(' '), opened: sessions.size, counted: counted(H), listed: H.onDisk().open.holds.length, said: lines.filter((l) => /^\[automation\] opened sess-op-\d+ chat\/claude for session:c0ffee \(key ak1\) after its 90 s/.test(l)).length };
}
{ const mod = require(path.join(REPO, OPS)), kept = (r) => r.told.code === 'open_timeout' && !r.told.words && r.out.retired === 0 && r.out.listed === 1 && r.out.counted === 0 && r.listed === 0;
  const r = await openLate(mod), no = await openLate(mod, false);
  ck('④ a create that answers after the open\'s ninety seconds: the key is told «no answer» then, the place in the ceiling stays (a kill would count it), and the conversation that opens after all is counted once and has its one line in the journal', kept(r) && r.opened === 1 && r.counted === 1 && r.said === 1, r);
  ck('④ …and one that ends in an error gives the place back, uncounted, and no line says it opened', kept(no) && no.opened === 0 && no.counted === 0 && no.said === 0, no);
  // (主开发 r16751) A REFUSAL THAT NAMES ANOTHER CONVERSATION in a person's words (`message`) and without that name (`unnamed`): what the key reads
  const no2 = { code: 'fork-waits', message: 'placed: «A made-up fork» waits', unnamed: 'placed: a fork of it waits' }, reads = (x) => [x.told.code, x.reads.includes('A made-up fork'), x.reads.includes(no2.unnamed)].join();
  const soon1 = await openLate(mod, false, { no: no2, inTime: true }), late1 = await openLate(mod, false, { no: no2 }), byName = await openLate(red(OPS, 'String(m.unnamed || m.message ||', 'String(m.message ||', 'the words a person is told'), false, { no: no2, inTime: true });
  ck('④ a create refused in words that name another conversation: in time, the key reads the sentence without that name; behind its ninety seconds it was told «no answer», and the refusal that comes later is in no answer and in no line of the journal — its place given back, uncounted', reads(soon1) === 'fork-waits,false,true' && reads(late1) === 'open_timeout,false,false' && kept(late1) && [soon1, late1].every((x) => x.opened === 0 && x.counted === 0 && x.said === 0 && x.listed === 0), { soon1, late1 });
  ck('④ RED: the words a person is told, handed to the key: it reads the other conversation\'s name', reads(byName) === 'fork-waits,true,false', byName);
  const mute = await openLate(red(OPS, '    if (r.later) r.later.then((late) => { if (late && ', '    if (r.later) r.later.then((late) => { if (false && ', 'a late open nobody hears of'));
  ck('④ RED: without that line a conversation that opened behind «no answer» leaves no word anywhere', mute.opened === 1 && mute.said === 0, mute);
  const x = await openLate(red(OPS, '    if (r.later) { const done = keepOpenHold(', '    if (false) { const done = keepOpenHold(', 'no answer read as not opened')), y = await openLate(red(OPS, 'guard.keepHoldsWhile(() => [...openHolds]);', 'guard.keepHoldsWhile(() => []);', 'the late open nobody keeps'));
  ck('④ RED: «no answer» read as «not opened» — the place is given back and the conversation that opens is a turn nobody counted; or kept by nobody — retired after three minutes, lost at a kill', x.out.listed === 0 && x.opened === 1 && x.counted === 0 && y.out.retired === 1 && y.out.listed === 0, { x, y }); }

scene('⑤ the stop nudge');
const RT = 'src/agent-routes.js';
async function nudgeHeld(Mod, { end = (H) => H.land(), meanwhile = null, stops = 1 } = {}) {   // stops: how many of that conversation's stops are held together
  const H = hold({ identityOf: () => ({ key: 'sub-a', name: 'Alpha' }) }), G = {}, asked = wire(G, H), routes = {}, sessions = new Map(), id = 'sess-sn-' + (++n);
  const settings = { 'agents.stopNudgeStaleMinutes': 0, 'agents.stopNudgeCooldownMinutes': 30 };
  Mod.setupAgentRoutes({ app: { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; } }, activeSessions: sessions, tasks: { list: () => [], forSession: () => [] },
    sessionStatus: { snapshot: () => ({}), get: () => null, consumeNotice: () => null, consumeNotices: () => [], pendingNotices: () => [], rekey: () => { }, history: () => [] }, SessionStatusManager: { renderNotice: () => '', renderNotices: () => '' }, userTodos: { rekey: () => { }, forSession: () => [] },
    sessionStatusKey: (s2, x) => `claude:${x}`, serverSetting: (k) => settings[k], spendGuard: { nudgeRec: (k) => H.guard.nudgeRec(k), noteNudge: (k, o) => H.guard.noteNudge(k, o), authorize: (o) => G.authorize(o), note: (o) => G.note(o) }, scheduleCtxSync: () => { }, remoteCtxBaseFor: () => null });
  const s = { agentToken: 'vsst_made_up', backend: 'claude', cwd: ROOT, name: 'conv' }; sessions.set(id, s);
  H.useUp(); const outs = [];
  for (let i = 0; i < stops; i++) { const res = { json: (o) => { outs.push(o); return res; }, status: () => res }; routes['GET /api/agent/stop-check']({ headers: { authorization: 'Bearer vsst_made_up' }, query: {}, body: {} }, res); }
  await turns(); const before = { answered: outs.length > 0, asked: asked.length };
  if (meanwhile) meanwhile(s);
  end(H); await turns(); await until(() => outs.length === stops);
  return { before, block: outs[0] && outs[0].block, blocks: outs.filter((o) => o.block).length, answers: outs.length, asked: asked.length, counted: counted(H) };
}
{ const mod = require(path.join(REPO, RT)), r = await nudgeHeld(mod);
  ck('⑤ held: the stop\'s answer waits; the landing asks ONCE more and the reminder goes with it, counted once', r.before.answered === false && r.before.asked === 1 && r.block === true && r.asked === 2 && r.counted === 1, r);
  const f = await nudgeHeld(mod, { end: (H) => H.refuse('ENOSPC') }), m = await nudgeHeld(mod, { meanwhile: (s) => { s._moveHold = { at: Date.now() }; } });
  ck('⑤ the write fails, or the conversation is being moved meanwhile: the stop is answered with no reminder, nothing asked again, nothing counted', f.block === false && f.asked === 1 && f.counted === 0 && m.block === false && m.asked === 1 && m.counted === 0, { f, m });
  const two = await nudgeHeld(mod, { stops: 2 }), x2 = await nudgeHeld(red(RT, ' && !(Number(s._lastStopNudge) > lastNudgeAt)) auth = askSpend();', ') auth = askSpend();', 'the second stop that does not look back'), { stops: 2 });
  ck('⑤ TWO stops of one conversation held for one landing: both are answered, exactly ONE carries the reminder, one turn counted', two.before.answered === false && two.before.asked === 2 && two.answers === 2 && two.blocks === 1 && two.counted === 1, two);
  ck('⑤ RED: without the look at the reminder just given both carry it — two turns nobody typed', x2.blocks === 2 && x2.counted === 2, x2);
  const x = await nudgeHeld(red(RT, "await require('./server/spend-guard.js').whenLedgerLands(NUDGE_LANDING_MS)", 'false', 'the nudge that waits for no landing'));
  ck('⑤ RED: a stop that waits for no landing is answered at once, and the reminder is lost', x.before.answered === true && x.block === false && x.asked === 1, x); }

scene('⑥ the wake of a stopped conversation that is back (its stash handed over)');
const SHO = 'src/server/stash-handover.js', JOBS = require(path.join(REPO, 'src/jobs.js')), JMODEL = require(path.join(REPO, 'src/job-model.js')), { noteGateFree } = require(path.join(REPO, 'src/server/spend-guard.js'));
/** a job's notice stashed while its conversation was stopped, the conversation back, and its one post refused by `why`; then another hold's
 *  lift, then the landing. The real jobs engine, ladder and stash view; the view's checks are kept in `due` and run by the leg */
async function wakeHeld(mod, { why = UNWRITTEN, closed = false, slow = false, posts = 0, beside = null } = {}) {   // posts: how many the landing is to bring (waited for) · beside: that conversation's own ended wake in the park (a stand-in entry): its first look alone is read
  const R = rig('ledger-wake-' + (++n), { pid: 99999999 }), due = [], run = async () => { for (const x of due.splice(0)) await x.fn(); await turns(); }, armed = () => due.map((x) => x.ms).join(), still = () => new Promise((r) => setTimeout(r, 15));
  R.sessions.delete('w1');   // stopped: no live session, its CLI's process gone
  let view = null, told = 0;
  const jm = new JOBS.JobManager({ dataDir: R.dir, log: () => { }, broadcast: () => { }, notifyUser: () => { }, onStash: () => { if (view) view.changed(); }, deliverToConversation: (...a) => R.deliver.deliverToConversation(...a),
    onRetry: (fn) => R.deliver.onRetry(fn), peerReachable: (c) => R.deliver.peerReachable(c), noticeWakeWaiting: () => { told++; return 'ut-1'; }, resolveWakeWaiting: () => 1 });
  const job = { id: 'jb-cccc3333', kind: 'task', name: 'watch', state: 'done', owner: { conversation: { id: R.cid } }, access: { view: 'all', control: 'session' }, runs: [] }; jm.jobs.set(job.id, job);
  const park = beside ? Object.assign(Object.create(R.deliver), { endedEntries: () => [beside] }) : R.deliver;
  view = mod.create({ activeSessions: R.sessions, getDeliver: () => park, getJobs: () => jm, broadcastSessions: () => { }, renderMsgStash: require(path.join(REPO, 'src/agent-routes.js')).renderMsgStash, renderNotifStash: JMODEL.renderNotifStash,
    debounceMs: 1, log: { log() { }, warn() { } }, now: () => R.now(), schedule: (fn, ms) => { due.push({ fn, ms }); return null; }, wakeBootGraceMs: 0 });
  const H = hold(), asks = () => R.authorized.filter((x) => x === 'stash-reachable').length, billed = () => R.ledger.filter((x) => x.reason === 'stash-reachable').length;
  jm._notifyOwner(job, { what: 'fired while stopped' }); await until(() => due.length); await run(); await until(() => told);   // For you says that it waits: that chain is over
  H.useUp(); if (!slow) H.refuse('ENOSPC');
  R.sessions.set('w1', R.session); R.session._isStreaming = false; R.setAnswer(async () => ({ ok: true, phase: 'written' }));   // back: a live session, idle, its CLI registered and taking frames
  fs.writeFileSync(path.join(R.reg, `${process.pid}.json`), JSON.stringify({ pid: process.pid, sessionId: R.cid, messagingSocketPath: path.join(R.dir, 'inbox.sock'), name: 'Owner', version: '2.1.281' }));
  R.setRefuse(why); view.summaryFor(R.session); await until(() => due.length); await run();
  if (beside) { await soon(() => asks() || armed()); view.close(); return { asks: asks(), armed: armed() }; }
  await until(asks); await still(); view.summaryFor(R.session); await still();
  const held = { asks: asks(), posts: R.posts.length, armed: armed() };
  R.setRefuse(null); noteGateFree(['settings-unread']); await turns(); const other = armed();
  if (closed) view.close();
  H.land(); await turns(); const lift = armed();
  await run(); if (posts) await until(() => R.posts.length >= posts && !jm.peekNotifs(R.cid).length); noteGateFree([UNWRITTEN]); await still();
  return { held, other, lift, asks: asks(), posts: R.posts.length, billed: billed(), after: armed(), owed: jm.peekNotifs(R.cid).length };
}
{ const mod = require(path.join(REPO, SHO)), once = (r) => r.held.asks === 1 && r.held.posts === 0 && r.held.armed === '' && r.other === '' && r.asks === 2 && r.posts === 1 && r.billed === 1 && r.after === '' && r.owed === 0;
  const late = await wakeHeld(mod, { slow: true, posts: 1 }), r = await wakeHeld(mod, { posts: 1 });
  ck('⑥ the write merely on its way: the hand-over is given back at once (its claim held through no wait) and that landing checks it ONCE — one post, counted once, nothing armed after', once(late) && late.lift === '0', late);
  ck('⑥ the write FAILED: quiet (no step of its chain, no other hold\'s lift asks); that write\'s landing checks it ONCE — one post, counted once, nothing armed after', once(r) && r.lift === '0', r);
  const c = await wakeHeld(mod, { closed: true }), cap = await wakeHeld(mod, { why: 'hour-cap' });
  ck('⑥ the hub stopping, or a CAP\'s refusal (the person\'s word): the landing asks nothing, the notice waits for the prompt', c.lift === '' && c.posts === 0 && c.owed === 1 && cap.lift === '' && cap.asks === 1 && cap.posts === 0 && cap.owed === 1, { c, cap });
  const x = await wakeHeld(red(SHO, 'quietUntilLift(cid, r.why, r.places); return; }', "quiet(cid, 'refused'); return; }", 'a held wake read as a refusal'));
  ck('⑥ RED: a held wake read as the person\'s refusal — the landing asks nothing and the notice stays', x.held.asks === 1 && x.lift === '' && x.posts === 0 && x.owed === 1, x);
  const RESUMED = { resumedAs: { sessionId: 'w1' } }, ASIDE = { ...RESUMED, waitsHeld: { since: 0, why: 'its producer holds it' } };
  const own = await wakeHeld(mod, { beside: RESUMED }), aside = await wakeHeld(mod, { beside: ASIDE }), y = await wakeHeld(red(SHO, 'e && e.resumedAs && !e.waitsHeld', 'e && e.resumedAs', 'a wake set aside that keeps the chain off'), { beside: ASIDE });
  ck('⑥ a conversation its OWN wake resumed: the chain asks nothing and looks again in 30 s; one whose wake is set aside hands nothing over, so the chain asks for what else is owed there — RED (the mark not read): nobody asks', own.asks === 0 && own.armed === '30000' && aside.asks === 1 && y.asks === 0 && y.armed === '30000', { own, aside, y }); }

scene('⑦ the hand-over a turn\'s end makes (the notices its prompt could not carry)');
const TOLD = 'the nightly report finished: 3 files', CLEARED = 'made-up words after a clear';
/** the notices are armed for the turn's end and the hand-over is refused for the write; `clear`: the person clears their content meanwhile */
async function armedHeld(mod, { clear = false, closed = false, back = 4000, after = 4000 } = {}) {   // back: the longest its claim is waited for to come back · after: …and the landing's post (a copy that keeps the one, or makes none, waits that long)
  const R = rig('ledger-armed-' + (++n)), due = [], H = hold(), asks = () => R.authorized.filter((x) => x === 'stash-retry').length;
  const view = mod.create({ activeSessions: R.sessions, getDeliver: () => R.deliver, getJobs: () => null, broadcastSessions: () => { }, renderMsgStash: require(path.join(REPO, 'src/agent-routes.js')).renderMsgStash, renderNotifStash: JMODEL.renderNotifStash, debounceMs: 1, log: { log() { }, warn() { } }, now: () => R.now(), schedule: (fn, ms) => { due.push({ fn, ms }); return null; }, wakeBootGraceMs: 0 });
  R.setAnswer(async () => ({ ok: true, phase: 'written' })); R.deliver.stashFor(R.cid, { source: 'agent', kind: 'notification', fromName: 'Background Work · nightly', text: TOLD });
  H.useUp(); R.setRefuse(UNWRITTEN); const armed = R.deliver.armStashHandover(R.cid, 'inline-cap');
  R.session._isStreaming = false; R.deliver.noteTurnEnd(R.session); await soon(asks); await soon(() => !R.deliver.claimedCount(R.cid), back); await turns();
  const held = { armed, asks: asks(), posts: R.posts.length, claimed: R.deliver.claimedCount(R.cid) };
  if (clear) R.deliver.redactStash((e) => (String(e.text).includes(TOLD) ? { text: CLEARED } : null));
  if (closed) view.close();
  R.setRefuse(null); H.land(); if (!closed) await soon(() => R.posts.length > 0, after); await turns(); noteGateFree([UNWRITTEN]); await new Promise((r) => setTimeout(r, 15));
  view.close();
  return { held, asks: asks(), posts: R.posts.length, told: R.posts.some((x) => x.includes(TOLD)), cleared: R.posts.some((x) => x.includes(CLEARED)), left: R.deliver.stashCount(R.cid), due: due.length };
}
{ const mod = require(path.join(REPO, SHO)), r = await armedHeld(mod), c = await armedHeld(mod, { clear: true }), s = await armedHeld(mod, { closed: true });
  ck('⑦ held: its claim is given back at once and nothing is posted; the landing asks it ONCE more — one post, the stash empty, no timer', r.held.armed === true && r.held.asks === 1 && r.held.posts === 0 && r.held.claimed === 0 && r.asks === 2 && r.posts === 1 && r.told && r.left === 0 && r.due === 0, r);
  ck('⑦ a «Clear content…» pressed while it is held reaches the frame (it is rendered anew at the landing); the hub stopping meanwhile: the landing posts nothing, the notices stay', c.posts === 1 && !c.told && c.cleared && s.posts === 0 && s.left === 1, { c, s });
  const kept = red(SHO, "spendReason: 'stash-retry', fromName: FROM_NAME, cardText, atLanding: false, ...starterIn(prep) })", "spendReason: 'stash-retry', fromName: FROM_NAME, cardText, ...starterIn(prep) })", 'the armed hand-over that waits inside its claim'), x = await armedHeld(kept, { clear: true, back: 300 });
  ck('⑦ RED: waiting inside its claim — the frame rendered before the clear goes out with the cleared words', x.held.claimed === 1 && x.posts === 1 && x.told, x);
  const y = await armedHeld(red(SHO, 'armedHeld.set(marking(cid), { cid, held: String(r.why), places: r.places || null, why, upTo: own ? -1 : Math.max(0, ...noticesOf(cid).map(tsOf)), sids: meant.length ? new Map(meant) : null }); waitForLift(r.why, r.places); return;', 'return;', 'the armed hand-over owed to no lift'), { after: 300 });
  ck('⑦ RED: owed to no lift — the landing asks nothing, the notices wait for a next prompt', y.asks === 1 && y.posts === 0 && y.left === 1, y); }

scene('⑧ the wake of an ENDED conversation: refused at its hand-over\'s own door, after its reopen and its posting mark');
const DEL = 'src/server/conversation-deliver.js', DWK = 'src/server/delivery-wake.js', RLINE = require(path.join(REPO, 'src/server/resume-line.js')), ALPHA = { key: 'sub-a', name: 'Alpha' }, ENDED = 'c0ffee00-0000-4000-8000-00000000e0de';
// the park's stamps wait for the disk at most half a second (the product's budget): given room here, so a slow test disk is no scene
const SWR = require(path.join(REPO, 'src/store-writer.js')).storeWriter();
const roomy = new Proxy(SWR, { get: (t, k) => (k === 'flushSync' ? (f, o) => t.flushSync(f, o && o.budgetMs ? { ...o, budgetMs: 10_000 } : o) : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) });
/** ONE process over `dir`: the real ladder, park, stash view, resume line and start; a stub registry, reopen and post. `live`: its session lived on */
function endedWorld(dir, H, { Del = DEL, Wake = DWK, Sho = SHO, live = false, bound = null, job = false, reopen = async () => { }, Jobs = null, wrapped = false, far = null, by = null } = {}) {   // Jobs: the REAL jobs engine over this ladder (W.fire: its reminder) · wrapped: it runs here behind its wrapper · far: …on a paired machine (what that machine answers) · by: who ended it on purpose (else a restart did)
  const mod = (x) => (typeof x === 'string' ? require(path.join(REPO, x)) : x), T = { now: 1_790_000_000_000, due: [] }, sessions = new Map(), up = new Set(), W = { posts: [], reopens: 0, asks: 0, wakes: [], notes: 0, held: [], cards: [], away: [], link: 'unknown' }, sid = 'w-ended';
  const start = () => { up.add(ENDED); sessions.set(sid, { claudeSessionId: ENDED, backendSessionId: ENDED, name: 'resumed', mode: 'chat', backend: 'claude' }); };
  if (live) start();
  if (wrapped) {
    fs.mkdirSync(path.join(dir, 'session-buffers'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'session-buffers', `${sid}.json`), JSON.stringify({ pid: process.pid, startedAt: Date.now(), mode: 'chat', backend: 'codex', threadId: ENDED, caps: { peerMessage: true } }));
    sessions.set(sid, { backendSessionId: ENDED, name: 'wrapped', mode: 'chat', backend: 'codex', host: null, socketPath: path.join(dir, 'sockets', `cw-${sid}`), pty: { write: (x) => { const f = JSON.parse(String(x)); W.posts.push(f.text); W.cards.push(f.cardText); } } });
  }
  W.gone = () => { up.delete(ENDED); sessions.delete(sid); }; W.later = (ms) => { T.now += ms; }; W.now = () => T.now;
  W.deliver = mod(Del).create({ dataDir: dir, activeSessions: sessions, serverSetting: () => undefined, log: () => { }, writer: roomy, renderBatch: require(path.join(REPO, RT)).renderMsgStash, getHosts: () => (far ? { get: () => ({ id: 'far', name: 'Far' }), linkState: () => W.link, deviceBounded: async () => far(W) } : null), getConvIndex: () => (far ? { ownerHost: () => 'far' } : null), emitPeerCard: () => true,
    retryClock: { now: () => T.now, setTimeout: (fn, ms) => { const t = { at: T.now + Math.max(0, ms), fn }; T.due.push(t); return t; }, clearTimeout: (t) => { const i = T.due.indexOf(t); if (i >= 0) T.due.splice(i, 1); } },
    peerMsg: { findPeer: (c) => (up.has(c) ? { name: c, socketPath: '/dev/null' } : null), postToPeer: async (p, text) => { W.posts.push(text); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    authorizeSpend: (q) => { W.asks++; return H.guard.authorize({ ...q, identity: ALPHA }); }, noteSpend: (q) => { W.notes++; H.guard.note({ ...q, identity: ALPHA }); }, releaseSpend: (q) => H.guard.release(q) });
  // `job`: the words are a job's notice, owed a wake by the jobs engine too (a stand-in: its claim and its drain land at once) — the view's own chain
  // looks for it as well; its looks are kept, and run by the leg
  const notes = W.jobNotes = [], jm = job ? { ready: true, pendingNotifs: new Map([[ENDED, notes]]), peekNotifs: (c) => (c === ENDED ? notes.slice() : []), wakeOwed: (c) => (c === ENDED ? notes.slice() : []), claimNotifs: () => () => { }, drainNotifs: (c, set) => Object.assign(notes.splice(0).filter((n) => set.has(n)), { landed: true }), wakeSettled: () => { } }
    : Jobs ? new Jobs.JobManager({ dataDir: dir, log: () => { }, broadcast: () => { }, notifyUser: () => { }, onStash: () => { if (W.view) W.view.changed(); }, deliverToConversation: (...a) => W.deliver.deliverToConversation(...a), onRetry: (fn) => W.deliver.onRetry(fn), peerReachable: (c) => W.deliver.peerReachable(c), liveForWake: (c) => W.deliver.liveForWake(c), parkEndedWake: (c, o) => W.deliver.parkEndedWake(c, o), machineAwayOf: (h) => W.deliver.machineAwayOf(h), noticeMachineAway: (x) => { W.away.push(x.hid); return null; } }) : null;
  if (Jobs) {
    const reminder = { id: 'jb-dddd4444', kind: 'cron', name: 'nightly', state: 'scheduled', owner: { conversation: { id: ENDED } }, access: { view: 'all', control: 'session' }, runs: [] }; jm.jobs.set(reminder.id, reminder); jm._loadNotifs(); W.deliver.registerRetryJudge('jobs', (c, e) => jm.retryOwed(c, e));   // the notices' file read, and the judge, as the start and the wiring have them
    W.journal = () => (reminder.notifyLog || []).filter((l) => l.lane === 'wake' && l.ok === false).map((l) => l.reason).join(' | '); W.fire = () => jm._notifyOwner(reminder, { what: TOLD, wake: 'reminder' }); W.waiting = () => jm.peekNotifs(ENDED);
  }
  W.looks = []; W.session = () => sessions.get(sid); W.look = async () => { const l = W.looks.splice(0); for (const fn of l) fn(); await turns(); return l.length; };
  W.deliver.onRetry((ev, c, e, x) => { if (ev === 'wake') W.wakes.push((x.late ? 'late ' : '') + x.outcome); if (ev === 'held') W.held.push(x.why); });
  W.view = mod(Sho).create({ activeSessions: sessions, getDeliver: () => W.deliver, getJobs: () => jm, ...(job || Jobs ? { schedule: (fn) => { W.looks.push(fn); return null; } } : {}), broadcastSessions: () => { }, renderMsgStash: require(path.join(REPO, RT)).renderMsgStash, renderNotifStash: JMODEL.renderNotifStash, debounceMs: 5, log: { log() { }, warn() { } }, now: () => T.now, dataDir: dir });
  W.looks.length = 0;   // the view's start put its own first check on that list: from here on they are the chain's alone
  const orch = mod(Wake).create({ resumeLine: RLINE.createResumeLine({ start: (e) => e.payload.run(e), log: () => { }, ...(bound ? { startBoundMs: bound } : {}) }), getStashHandover: () => W.view, now: () => T.now, sleep: () => Promise.resolve(), log: () => { }, identityOf: () => ALPHA, quotaVerdictFor: () => ({ usable: true }), usageCacheKeyFor: () => 'sub-a', jobGrantOf: () => ({ granted: false, by: null }),
    spendGuard: { authorize: (q) => H.guard.authorize({ ...q, identity: ALPHA }) },
    seams: { keyOf: (c) => ({ sessionKey: 'claude:' + c }), factsOf: async () => ({ goal: 'none', timerMark: null, queue: 0, mode: 'chat', cwd: '/w', hostId: null, kept: true, stopReason: by ? 'ended' : 'dead-socket-at-boot', stoppedAt: T.now - 60_000, endedBy: by, accountId: null }), isArchived: () => false, rowOf: () => ({ headless: true, resumeContinues: 'goal' }), configAccountOf: () => null, heldAccountOf: () => null,
      reopen: async () => { W.reopens++; await reopen(); start(); return { ok: true, sessionId: sid }; }, noteResumed: () => { }, markPosting: (c) => W.deliver.markEndedPosting(c), markResumed: (c, f) => W.deliver.markEndedResumed(c, f), noteLateWake: (c, e, a) => W.deliver.noteLateWake(c, e, a),
      inboxOf: Object.assign(() => (up.has(ENDED) ? { open: true } : {}), { sessionGone: (x) => !sessions.has(x) }) } });
  W.deliver.registerEndedWake((c, e) => orch.onEndedWake(c, e));
  /** the park's clock run until `fn` */
  W.drive = (fn, ms) => soon(() => { const go = T.due.filter((t) => t.at <= T.now); T.due = T.due.filter((t) => t.at > T.now); T.now += 5; for (const t of go) t.fn(); return fn(); }, ms);
  W.owe = () => { if (job) notes.push({ jobId: 'jb-1', jobName: 'nightly', text: TOLD, ts: T.now, held: { kind: 'not-running' } }); else W.deliver.stashFor(ENDED, { source: 'agent', kind: 'notification', fromName: 'Background Work · nightly', text: TOLD }); W.deliver.parkEndedWake(ENDED, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · nightly', reason: 'done', meta: { jobId: 'jb-1', jobName: 'nightly', wake: 'result' } }); };
  W.entry = () => W.deliver.endedEntries(ENDED)[0] || null;
  W.end = () => { W.view.close(); W.deliver.closeRetries(); };
  return W;
}
/** every booked turn is used while the conversation is reopened, so its hand-over is refused; `fails`: the write is refused by the disk.
 *  `kill`: the process dies hard in the wait (its folder as it lay) and the next one starts over it; `clear`, `stop`: as in ⑦; `turn`: a person's
 *  turn runs on that session and ends in the wait; `job`: the words are a job's notice, the chain of the conversations owed a wake beside this one */
async function endedHeld({ mods = {}, fails = false, kill = false, clear = false, stop = false, late = false, turn = false, job = false, asks = 1, wait = 4000, after = wait } = {}) {   // asks: how often the gate is asked before the landing · wait: the longest its hold is waited for · after: …and what its landing starts (a copy that starts nothing waits that long)
  const dir = dirOf('ended'), H = hold(); let open = null; const gate = late ? new Promise((r) => { open = r; }) : null;
  const W = endedWorld(dir, H, { ...mods, job, ...(late ? { bound: 40 } : {}), reopen: async () => { if (gate) await gate; H.useUp(); if (fails) H.refuse('ENOSPC'); } });
  W.owe();
  if (late) { await W.drive(() => W.wakes.length > 0); open(); }
  await W.drive(() => W.asks > 0); if (!late) await W.drive(() => !W.entry() || W.entry().waitsLift, wait); await soon(() => !W.deliver.claimedCount(ENDED), wait); await turns();
  const e = W.entry(), held = { posts: W.posts.length, asks: W.asks, owed: !!e, lift: (e && e.waitsLift && e.waitsLift.why) || null, posting: !!(e && e.posting), session: (e && e.resumedAs && e.resumedAs.sessionId) || null, says: (W.deliver.endedAnswerOf(ENDED) || {}).code || null, claimed: W.deliver.claimedCount(ENDED), wakes: W.wakes.join() };
  if (kill) {
    await W.deliver.whenRetryOnDisk({ timeoutMs: 3000 }); await W.deliver.whenStashOnDisk({ timeoutMs: 3000 });
    const next = dirOf('ended-next'); fs.cpSync(dir, next, { recursive: true }); W.end(); H.land(); await turns();
    const N = endedWorld(next, H, { ...mods, live: true }); await N.drive(() => N.posts.length > 0 || !N.entry()); await turns(); await N.drive(() => !N.entry(), 400); N.end();
    return { held, reopens: W.reopens + N.reopens, posts: N.posts.length, first: W.posts.length, told: N.posts.some((x) => x.includes(TOLD)), left: N.deliver.stashCount(ENDED), wakes: N.wakes.join() };
  }
  if (clear) W.deliver.redactStash((x) => (String(x.text).includes(TOLD) ? { text: CLEARED } : null));
  if (stop) W.end();
  if (turn) await W.deliver.noteTurnEnd(W.session());
  // the chain's own look in the wait (`asks`: a chain that asks the gate too is looked at until it has; a look that meets the wake's hand-over still ending keeps the next)
  let looked = 0; if (job) { W.view.changed(); for (const t0 = Date.now(); !(looked && W.asks >= asks) && Date.now() - t0 < 4000;) { looked += await W.look(); await new Promise((r) => setTimeout(r, 2)); } await soon(() => !W.view.inFlight(ENDED)); }
  const waited = W.asks;
  // …and its look after the landing, BEFORE that wake's own hand-over (the park's clock stands still until it is driven): a change of the stash arms a chain that has none
  H.land(); if (job) { await turns(); W.view.changed(); await soon(() => W.looks.length > 0, 1000); looked += await W.look(); await soon(() => !W.view.inFlight(ENDED)); }
  if (!stop) await W.drive(() => (turn || W.posts.length > 0) && !W.entry() && W.wakes.length > (late ? 1 : 0), after); await turns();
  const out = { held, reopens: W.reopens, asks: W.asks, posts: W.posts.length, notes: W.notes, told: W.posts.some((x) => x.includes(TOLD)), cleared: W.posts.some((x) => x.includes(CLEARED)), left: W.deliver.stashCount(ENDED) + W.jobNotes.length, looked, waited, wakes: W.wakes.join(), owed: !!W.entry() };
  if (!stop) W.end(); return out;
}
{ const kept = (r) => r.held.posts === 0 && r.held.asks === 1 && r.held.owed && r.held.lift === UNWRITTEN && !r.held.posting && r.held.session === 'w-ended' && r.held.says === 'spend-held' && r.held.claimed === 0 && r.held.wakes === '';
  const sent = (r) => r.reopens === 1 && r.posts === 1 && r.left === 0;
  for (const fails of [false, true]) { const r = await endedHeld({ fails }); ck(`⑧ ${fails ? 'the write FAILS' : 'the write is on its way'}: nothing is posted, the wake stays owed to THAT session with no posting mark and no claim; the landing hands it over — one reopen, one frame, one count, «delivered»`, kept(r) && sent(r) && r.asks === 2 && r.notes === 1 && r.told && r.wakes === 'delivered' && !r.owed, r); }
  const k = await endedHeld({ kill: true }), c = await endedHeld({ clear: true }), s = await endedHeld({ stop: true }), late = [await endedHeld({ late: true }), await endedHeld({ late: true, fails: true })];
  ck('⑧ the hub is KILLED while it waits: the next start hands the words to the session that lived on — no second reopen, one frame', kept(k) && k.first === 0 && sent(k) && k.told && k.wakes === 'delivered', k);
  ck('⑧ a «Clear content…» in the wait reaches the frame; a hub that stops in it posts nothing at the landing and leaves the wake owed', c.posts === 1 && !c.told && c.cleared && s.posts === 0 && s.left === 1 && s.owed, { c, s });
  ck('⑧ a start that answered after the line\'s own bound (its wake already ended there): it waits for the landing by itself, on its way or failing, its claim given back meanwhile — one frame', late.every((l) => l.held.posts === 0 && l.held.claimed === 0 && !l.held.owed && l.reopens === 1 && l.posts === 1 && l.told && l.wakes === 'failed,late delivered'), late);
  const inside = red(SHO, "spendReason: 'job-notification', fromName, cardText, atLanding: false, ...wait })", "spendReason: 'job-notification', fromName, cardText, ...wait })", 'the resumed hand-over that waits inside its mark'), x = await endedHeld({ mods: { Sho: inside }, kill: true, wait: 300 });
  ck('⑧ RED: waiting inside its posting mark, a kill there reads «it may have landed» — the next start posts nothing and the wake is gone', x.held.posting && x.held.claimed === 1 && x.posts === 0 && x.left === 1, x);
  const y = await endedHeld({ mods: { Del: red(DEL, '{ delete e.posting; markResumed(e, r); }', '{ markResumed(e, r); }', 'the posting mark left on the held wake') }, kill: true });
  ck('⑧ RED: the mark left on the entry the lift owes — the same end', y.held.posting && y.posts === 0 && y.left === 1, y);
  const z = await endedHeld({ mods: { Wake: red(DWK, 'hasLift(h) ? h.why : null);\n', 'false ? h.why : null);\n', 'a held hand-over read as a refusal') }, fails: true, after: 300 });
  ck('⑧ RED: read as the person\'s refusal — the wake ends there, and the landing sends nothing', !z.held.owed && z.posts === 0 && z.left === 1 && z.wakes === 'refused', z);
  const v = await endedHeld({ mods: { Wake: red(DWK, 'while (heldFor(ho)) {', 'while (false) {', 'a late start that waits for no landing') }, late: true, after: 300 });
  ck('⑧ RED: a late start that waits for no landing is refused for good', v.posts === 0 && v.left === 1 && v.wakes === 'failed,late refused', v);
  const t = await endedHeld({ turn: true }), tr = await endedHeld({ turn: true, mods: { Del: red(DEL, "if (why === 'turn-end') { const used", 'if (false) { const used', 'a turn in the wait not read') } });
  ck('⑧ a person\'s turn runs and ends on that session in the wait: the landing posts nothing into a conversation a person took up — the wake ends «running», the words ride the next turn', kept(t) && t.posts === 0 && t.left === 1 && t.wakes === 'running' && !t.owed, t);
  ck('⑧ RED: that turn not read — the landing posts the wake\'s frame, a billed turn, after the person\'s', kept(tr) && tr.posts === 1 && tr.wakes === 'delivered', tr);
  const OWNS = "      if (parkOwns(cid)) { next = [WAKE_BUSY_STEP, null]; return; }", LIFT = 'wakeQuiet.delete(c); if (mayArm(c)) armWake(c, 0, 0); else if', asked = red(SHO, OWNS, '', 'the chain not leaving it to the wake');
  const atLift = M.load(SHO, anchored(anchored(text(SHO), OWNS, '', 'left at the lift'), LIFT, 'wakeQuiet.delete(c); if (!parkOwns(c) && mayArm(c)) armWake(c, 0, 0); else if', 'left at the lift alone'), 'the chain leaving it at the lift alone');
  const j = await endedHeld({ job: true }), took = [await endedHeld({ job: true, asks: 2, after: 600, mods: { Sho: asked } }), await endedHeld({ job: true, asks: 2, after: 600, mods: { Sho: atLift } })];
  ck('⑧ a job\'s notice, owed a wake by the jobs engine too: the chain that looks for it leaves it to the wake whose session it is, in the wait and after the landing, and asks the gate nothing — ONE frame, told «delivered»', kept(j) && j.looked > 1 && j.waited === 1 && j.asks === 2 && j.posts === 1 && j.notes === 1 && j.told && j.left === 0 && j.wakes === 'delivered', j);
  const u = await endedHeld({ job: true, turn: true, asks: 2 });
  ck('⑧ …and where a person\'s turn ended on that session in the wait the chain asks for itself: held as well, it posts the notice at the landing, one frame, and that wake ends «running»', kept(u) && u.waited === 2 && u.posts === 1 && u.told && u.left === 0 && u.wakes === 'running' && !u.owed, u);
  ck('⑧ RED: the chain asks as well, or leaves it at the lift alone (a change of the stash right after arms it again): it takes the notice first, and the wake is told that it did not go', took.every((x) => kept(x) && x.waited === 2 && x.posts === 1 && x.wakes !== 'delivered' && x.wakes !== ''), took); }

scene('⑨ the FIRST wake of a conversation, asked while the ledger\'s write is out (r16886): whether it runs is no fact of the ledger\'s');
const FAR = (answer, state) => (W) => ({ peerPost: async ({ text: words }) => { const r = answer; if (r.ok) W.posts.push(words); return r; }, peerState: async () => state });
const FAR_TAKES = FAR({ ok: true, peerName: 'Far' }), FAR_ENDED = FAR({ ok: false, reason: 'no live inbox for this conversation on this machine' }, { live: false }), FAR_MISSES = FAR({ ok: false, reason: 'the remote daemon could not reach the inbox' });
const FAR_AWAY = (W) => { if (W.link === 'offline') throw new Error('no answer within the bound'); return FAR_ENDED(W); };
const tally = (W) => ({ asks: W.asks, reopens: W.reopens, posts: W.posts.length, notes: W.notes, told: W.posts.every((x) => x.includes(TOLD)), words: W.posts.join('\n').split(TOLD).length - 1, left: W.waiting().length + W.deliver.stashCount(ENDED), kind: W.waiting().map((x) => x.held && x.held.kind).join(), wakes: W.wakes.join(), owed: !!W.entry(), parked: W.deliver.retryEntries(ENDED).length });
/** a job's reminder comes due while every booked turn is used — what a hub's start does, whose own write books none. `runs`: where its conversation
 *  runs then: nowhere (that start ended it), 'here', 'wrapped' (another program behind its wrapper), 'far' (a paired machine) · `ends`: …and ends
 *  before the landing · `kill`: the process dies hard in the wait, and the next start finds the conversation ended */
async function firstWake({ mods = {}, runs = null, far = null, ends = false, kill = false, late = 0, misses = false, after = 4000 } = {}) {   // late: how long after the ask that next start is · misses: nothing is to be carried — its end is that the words wait
  const dir = dirOf('first'), H = hold(), at = { Jobs: JOBS, ...mods, wrapped: runs === 'wrapped', far: runs === 'far' ? far : null };
  let W = endedWorld(dir, H, { ...at, live: runs === 'here' }); H.useUp(); W.fire(); await W.drive(() => W.held.length > 0); await turns();
  const held = { why: W.held.join(), posts: W.posts.length, reopens: W.reopens, owed: !!(W.entry() && W.entry().waitsLift), waiting: W.waiting().length }, before = W.asks;
  if (ends) W.gone();
  if (kill) { await W.deliver.whenRetryOnDisk({ timeoutMs: 3000 }); const next = dirOf('first-next'); fs.cpSync(dir, next, { recursive: true }); W.end(); H.land(); await turns(); W = endedWorld(next, H, at); W.later(late); }
  else H.land();
  await W.drive(() => (misses ? W.waiting().length > 0 : W.posts.length > 0 && !W.entry() && !W.waiting().length), after); await turns();
  const out = { held, ...tally(W), asks: before + (kill ? W.asks : W.asks - before) };
  W.end(); return out;
}
{ const asked = (r) => r.held.why === UNWRITTEN && r.held.posts === 0 && r.held.reopens === 0, resumed = (r) => r.reopens === 1 && r.posts === 1 && r.notes === 1 && r.told && r.words === 1 && r.left === 0 && r.wakes === 'delivered' && !r.owed, lost = (r) => r.reopens === 0 && r.posts === 0 && r.notes === 0 && r.left === 1 && r.wakes === '' && !r.owed;
  const EARLY = '        if (SA.hasLift(v) && !noWake && !localSessionFor(cid) && !peerReachable(cid)) return { ok: false, reason: NOT_RUNNING_WORDS, notRunning: true };\n';
  const deaf = RED && red('src/jobs.js', 'if (job && extra.first === true && meta.ev) {', 'if (false) {', 'a fall that is no first answer'), late = RED && red(DEL, EARLY, '', 'an ended conversation parked for the lift'), local = RED && red(DEL, 'const byLadder = (e) => isOwed(e) || neverTried(e),', 'const byLadder = (e) => isOwed(e),', 'a kept first try that looks for a local inbox alone'), belt = RED && red(DEL, 'if (wasDue.has(e) && !e.inflight', 'if (e && !e.inflight', 'a wake owed inside the sweep, paced by its belt');
  const gone = await firstWake(), ended = await firstWake({ runs: 'here', ends: true }), next = await firstWake({ runs: 'here', kill: true }), far = await firstWake({ runs: 'far', far: FAR_ENDED });
  ck('⑨ the conversation has ENDED: nothing is parked as a retry — its words wait and it is owed ONE wake, held at the resume line; the landing resumes it once, one frame, one count', asked(gone) && gone.held.owed && gone.held.waiting === 1 && resumed(gone) && gone.asks === 2, gone);
  ck('⑨ it runs at the ask and ENDS before the landing: kept as a first try, then its owner is owed that ONE wake — resumed once, one frame, one count', asked(ended) && !ended.held.owed && ended.held.waiting === 0 && resumed(ended) && ended.asks === 2, ended);
  const HOUR = 61 * 60e3, long = await firstWake({ runs: 'here', kill: true, late: HOUR }), longX = RED && await firstWake({ mods: { Del: red(DEL, 'if (untried.length && !liveForWake(cid)) {', 'if (false) {', 'a first try nobody made, bounded as a retry') }, runs: 'here', kill: true, late: HOUR, misses: true });
  ck('⑨ the hub is KILLED in that wait and the next start finds it ended: the same, once; the same too where that start comes after the park\'s hour (nothing was tried in it)', asked(next) && resumed(next) && asked(long) && resumed(long), { next, long });
  if (RED) ck('⑨ RED: that start an hour on, the first try nobody made bounded as a retry — the wake is lost', lost(longX) && longX.kind === 'not-reachable', longX);
  // row B-48e8: the same on a PAIRED machine: the list of conversations names it for ever, so that start asks it before it takes the message for a late one
  const there = await firstWake({ runs: 'far', far: FAR_ENDED, kill: true, late: HOUR }), thereX = RED && await firstWake({ mods: { Del: red(DEL, 'const far = firsts().length ? claimAlone(cid) : null;', 'const far = null;', 'a claim taken for its machine\'s word') }, runs: 'far', far: FAR_ENDED, kill: true, late: HOUR, misses: true });
  ck('⑨ …and where it ended on a paired machine: that machine is asked, says so, and it is resumed once', asked(there) && resumed(there), there);
  if (RED) ck('⑨ RED: the list\'s claim taken for «it runs»: the first try falls as a late one, nobody asks, and the wake is lost', lost(thereX) && thereX.kind === 'not-reachable', thereX);
  ck('⑨ its MACHINE says at the landing that it ended there: the same, once', asked(far) && resumed(far) && far.asks === 3, far);
  const w = await firstWake({ runs: 'wrapped' }), f = await firstWake({ runs: 'far', far: FAR_TAKES }), m = await firstWake({ runs: 'far', far: FAR_MISSES, misses: true }), carried = (r) => asked(r) && r.reopens === 0 && r.posts === 1 && r.notes === 1 && r.told && r.words === 1 && r.left === 0 && r.wakes === '' && r.asks === 2;
  ck('⑨ it RUNS with no inbox of its own here — behind its wrapper, or on a paired machine: the landing carries it there by the whole ladder, one frame, one count, nothing resumed', carried(w) && carried(f), { w, f });
  ck('⑨ …and that machine misses it: tried ONCE, its words wait for the next turn as at a first try, no schedule of its own, nothing resumed', asked(m) && m.asks === 2 && m.reopens === 0 && m.posts === 0 && m.notes === 0 && m.left === 1 && m.kind === 'not-reachable' && m.wakes === '' && !m.owed && m.parked === 0, m);
  const a = RED && await firstWake({ mods: { Del: late, Jobs: deaf }, after: 300 }), b = RED && await firstWake({ mods: { Jobs: deaf }, runs: 'here', ends: true, after: 300 }), c = RED && [await firstWake({ mods: { Del: local }, runs: 'wrapped', after: 300 }), await firstWake({ mods: { Del: local }, runs: 'far', far: FAR_TAKES, after: 300 })];
  if (RED) ck('⑨ RED: the form before — an ended conversation is parked like one that runs, falls at the landing, and nobody is resumed: the reminder stands in its notices', asked(a) && !a.held.owed && lost(a), a);
  if (RED) ck('⑨ RED: a fall its engine does not read as the first answer — ended in the wait, the same loss', asked(b) && lost(b), b);
  const d = RED && await firstWake({ mods: { Del: belt }, runs: 'here', ends: true, after: 300 });
  if (RED) ck('⑨ RED: the sweep\'s own belt paces the wake that came to be owed inside it — nothing is resumed for thirty seconds more', asked(d) && d.owed && d.reopens === 0 && d.posts === 0 && d.left === 1, d);
  if (RED) ck('⑨ RED: at the landing a local inbox alone is looked for — one behind its wrapper, or on a paired machine, falls as «not running» though it runs', c.every((x) => asked(x) && lost(x) && x.kind === 'not-running'), c);
  /** its paired machine cannot be reached at the landing, and is back a minute later: only then is it known that it ended there */
  const off = async (mods = {}) => { const H = hold(), W = endedWorld(dirOf('off'), H, { Jobs: JOBS, ...mods, far: FAR_AWAY }); W.link = 'offline'; H.useUp(); W.fire(); await W.drive(() => W.held.length > 0); await turns(); const held = { why: W.held.join(), posts: W.posts.length, reopens: W.reopens }; H.land(); await W.drive(() => W.waiting().length > 0 && !!W.entry()); await turns();
    const n = (W.waiting()[0] || {}).held || {}, then = { kind: n.kind, machine: n.hostId, tries: n.attempts, phase: n.phase, said: [...new Set(W.away)].join(), owed: !!W.entry(), reopens: W.reopens, posts: W.posts.length, notes: W.notes };
    W.link = 'online'; W.later(61e3); await W.drive(() => W.posts.length > 0 && !W.entry() && !W.waiting().length); await turns(); const out = { held, then, ...tally(W) }; W.end(); return out; };
  const o = await off(), oX = RED && await off({ Jobs: red('src/jobs.js', 'if (extra.first === true && extra.unreachable === true) Object.assign(held,', 'if (false) Object.assign(held,', 'a machine that is away, not said') }), still = (r) => asked(r) && r.then.owed && r.then.reopens === 0 && r.then.posts === 0 && r.then.notes === 0;
  ck('⑨ its machine CANNOT BE REACHED at the landing: said so by name, with no attempt nobody made, the wake owed and held, nothing resumed; it is back a minute later and says that it ended there: resumed once, one frame, one count', still(o) && o.then.kind === 'machine-away' && o.then.machine === 'far' && o.then.said === 'far' && o.then.tries === undefined && o.then.phase === undefined && resumed(o) && o.asks === 3, o);
  if (RED) ck('⑨ RED: a machine that cannot be reached, not said — the notice is kept as «not running», and nobody is told of the machine', still(oX) && oX.then.kind === 'not-running' && oX.then.said === '', oX);
  const twice = RED && await firstWake({ mods: { Del: red(DEL, EARLY, EARLY.replace('return {', "{ if (opts.retry) parkRetry(cid, text, opts, { kind, spendReason, charged: null, attempt: { at: clock.now(), reason: 'held', phase: 'spend', busy: null, late: 0, why: 'first' }, waitsLift: { why: String(v.why), since: clock.now() } }); return {").replace('};\n', '}; }\n'), 'the early answer given, and its words parked as well') }, after: 600 });
  if (RED) ck('⑨ RED: answered «not running» AND kept as a first try — the same words come twice, and the counts say so', !resumed(twice) && twice.posts >= 1 && twice.words + twice.left === 2, twice);
  /** a person handed the kept notice over in the wait, its frame got no answer, and then the conversation ended: it may have been read */
  const handed = async (mods = {}, after = 300, runs = false) => { const H = hold(), W = endedWorld(dirOf('handed'), H, { Jobs: JOBS, ...mods, live: !runs, wrapped: runs });   // runs: …it goes on, behind its wrapper
    H.useUp(); W.fire(); await W.drive(() => W.held.length > 0); await turns(); const seen = W.deliver.retryEntries(ENDED); W.deliver.noteRetryUnanswered(ENDED, seen); if (!runs) W.gone(); H.land(); await W.drive(() => W.waiting().length > 0); await W.drive(() => W.posts.length > 0 && !W.entry() && !W.waiting().length, after); await turns(); const out = { seen: seen.length, mark: W.waiting().map((x) => x.held && x.held.unanswered === true).join(), ...tally(W) }; W.end(); return out; };
  const h = await handed(), hX = RED && await handed({ Del: red(DEL, '(e) => onlyHeld(e) && !mayHaveRead(e);', '(e) => onlyHeld(e);', 'one that may have been read, taken for a first try') }, 4000);
  ck('⑨ a person handed it over in the wait, no answer came, and the conversation ended: it may have been read, so nothing is resumed for it; its words wait with that mark', h.seen === 1 && lost(h) && h.kind === 'not-running' && h.mark === 'true', h);
  if (RED) ck('⑨ RED: one that may have been read, taken for a first try — a second turn for the same words', hX.reopens === 1 && hX.posts === 1 && hX.notes === 1, hX);
  const hr = await handed({}, 300, true), hrX = RED && await handed({ Del: red(DEL, 'if (read.length && liveForWake(cid)) {', 'if (false) {', 'one that runs, told as ended') }, 300, true);
  ck('⑨ …and where that conversation RUNS, behind its wrapper: not posted again by itself, kept with that mark, never told as «not running»', hr.seen === 1 && lost(hr) && hr.kind === 'not-reachable' && hr.mark === 'true', hr);
  if (RED) ck('⑨ RED: one that may have been read and RUNS, not looked for — it is told as «not running»', lost(hrX) && hrX.kind === 'not-running', hrX);
  /** the hub is killed between two landings: the notice with its words is on disk, the park's file still holds the first try and no wake (its folder: the park as it lay before the landing, the notices as they lay after; its first run's own wake is refused, so nothing claims them) */
  const cut = async (mods = {}, after = 4000) => { const H = hold(), dir = dirOf('cut'), next = dirOf('cut-next'), F = 'job-notifications.json'; let W = endedWorld(dir, H, { Jobs: JOBS, ...mods, live: true, by: { kind: 'person' } }); H.useUp(); W.fire(); await W.drive(() => W.held.length > 0); await turns(); await W.deliver.whenRetryOnDisk({ timeoutMs: 3000 }); fs.cpSync(dir, next, { recursive: true });
    W.gone(); H.land(); await W.drive(() => W.waiting().length > 0); await soon(() => { try { return fs.readFileSync(path.join(dir, F), 'utf8').includes('"rt"'); } catch { return false; } }); W.end(); fs.copyFileSync(path.join(dir, F), path.join(next, F));
    W = endedWorld(next, H, { Jobs: JOBS, ...mods }); const found = W.waiting().length; await W.drive(() => W.posts.length > 0 && !W.entry() && !W.waiting().length, after); await turns(); const out = { found, ...tally(W) }; W.end(); return out; };
  const k = await cut(), kX = RED && await cut({ Jobs: red('src/jobs.js', 'if (kept && kept.held && ', 'if (false && ', 'a held copy that owes no wake') }, 300);
  ck('⑨ the hub is KILLED between two landings, its words on disk and the wake they are owed not: the next start owes it, once', k.found === 1 && resumed(k), k);
  if (RED) ck('⑨ RED: killed there, the held copy closed as taken — nobody is resumed', kX.found === 1 && lost(kX), kX);
  /** …ended ON PURPOSE, by a person or an agent, and its job has no leave to wake it: the rule of a meant end answers before the ledger is asked */
  const meant = async (by, mods = {}, after = 200) => { const H = hold(), W = endedWorld(dirOf('meant'), H, { Jobs: JOBS, ...mods, by }); H.useUp(); W.fire(); await W.drive(() => W.wakes.length > 0 || W.held.length > 0); await turns(); const before = { wakes: W.wakes.join(), says: W.journal() }; H.land(); await W.drive(() => W.posts.length > 0 && !W.entry() && !W.waiting().length, after); await turns(); const out = { before, ...tally(W) }; W.end(); return out; };
  const PERSON = { kind: 'person', actorId: 'person', name: null }, AGENT = { kind: 'agent', actorId: 'agent:c1', name: 'coordinator' }, mp = await meant(PERSON), ma = await meant(AGENT), mX = RED && await meant(PERSON, { Wake: red(DWK, 'const ended = D.endedRule(how, deliveries);', "const ended = D.endedRule({ kind: 'restart' }, deliveries);", 'a meant end read as a restart') }, 4000);
  const quiet = (r) => r.before.wakes === 'refused' && r.wakes === 'refused' && r.reopens === 0 && r.posts === 0 && r.notes === 0 && r.left === 1 && !r.owed;
  ck('⑨ ended ON PURPOSE, by a person or by an agent: nothing is resumed, in the wait or at the landing, and the job\'s journal says who ended it', quiet(mp) && /ended on purpose by a person/.test(mp.before.says) && quiet(ma) && /coordinator/.test(ma.before.says), { mp, ma });
  if (RED) ck('⑨ RED: a meant end read as a restart\'s — it is resumed', mX.reopens === 1 && mX.posts === 1, mX);
  /** more kept notices than one frame holds, for a paired machine that misses it: what the frame left over */
  const over = async (mods = {}) => { const H = hold(), W = endedWorld(dirOf('over'), H, { ...mods, far: FAR_MISSES }), steps = []; W.deliver.onRetry((ev, c, e, x) => { if (ev === 'attempt') steps.push(x.nextAt - W.now()); }); H.useUp(); for (let i = 0; i < 6; i++) await W.deliver.deliverToConversation(ENDED, `${TOLD} ${i} ${'x'.repeat(6000)}`, { fromName: 'nightly', kind: 'notification', spendReason: 'job-notification', retry: { producer: 'a leg', meta: {} } }); H.land(); await W.drive(() => steps.length > 0); await turns(); const out = { steps: [...new Set(steps)].join(), left: W.deliver.retryEntries(ENDED).length, fell: W.deliver.stashCount(ENDED) }; W.end(); return out; };
  const v = await over(), vX = RED && await over({ Del: red(DEL, 'if (!Number.isFinite(step)) step = RETRY_STEPS_MS[0];   // every one', '// every one', 'a rest with no step of its own') });
  ck('⑨ a frame that could not hold them all is missed: what it left over goes at the first step (30 s)', v.steps === '30000' && v.left > 0 && v.fell > 0 && v.left + v.fell === 6, v);
  if (RED) ck('⑨ RED: what a missed frame left over, with no step of its own — it goes at no time at all', vX.steps === 'Infinity', vX);
  /** two notices for one conversation behind its wrapper, both held: one frame at the landing, and what it says of the wait */
  const two = async (mods = {}) => { const H = hold(), W = endedWorld(dirOf('two'), H, { ...mods, wrapped: true }); H.useUp(); for (const words of [TOLD, 'the second one']) await W.deliver.deliverToConversation(ENDED, words, { fromName: 'nightly', kind: 'notification', spendReason: 'job-notification', retry: { producer: 'a leg', meta: {} } }); H.land(); await W.drive(() => W.posts.length > 0); await turns(); W.end(); return { frames: W.posts.length, asks: W.asks, notes: W.notes, text: W.posts[0] || '', card: String(W.cards[0] || '').split('\n')[0] }; };
  const p = await two(), pX = RED && await two({ Del: red(DEL, 'cold = batch.some(neverTried);', 'cold = false;', 'a cause said of a notice nobody tried') }), pC = RED && await two({ Del: red(DEL, 'const cold = shown.some(neverTried), kinds', 'const cold = false, kinds', 'the card\'s cause said of it') }), blames = (r) => /did not accept them|was busy|wake pace/.test(r.text);
  ck('⑨ two of them go in ONE frame, one count, and neither the frame nor its card says that the agent did not take them (nobody had asked it)', p.frames === 1 && p.asks === 3 && p.notes === 1 && p.text.includes(TOLD) && p.text.includes('the second one') && !blames(p) && p.card.endsWith('they were held until now'), p);
  if (RED) ck('⑨ RED: the retry\'s words over notices nobody had tried — in the frame, and on its card', blames(pX) && /being retried/.test(pC.card), { pX, pC });
  /** any other producer's delivery (it keeps nothing in the park) into an ended conversation while that write FAILS: what its own engine reads */
  const bare = async (mods = {}) => { const H = hold(), W = endedWorld(dirOf('bare'), H, mods); H.useUp(); H.refuse('ENOSPC'); const r = await W.deliver.deliverToConversation(ENDED, TOLD, { fromName: 'Alpha', spendReason: 'peer-message' }); W.end(); return { ended: r.notRunning === true, refused: r.refused || null, why: r.why || null, asks: W.asks, posts: W.posts.length }; };
  const g = await bare(), x = RED && await bare({ Del: late });
  ck('⑨ a delivery nobody parks (a group\'s line, an agent\'s message) while that write FAILS: told «not running» at once — a group owes its ended member the wake by that answer', g.ended && g.refused === null && g.asks === 1 && g.posts === 0, g);
  if (RED) ck('⑨ RED: such a one told the gate\'s refusal — its group owes nothing', !x.ended && x.refused === 'spend' && x.why === UNWRITTEN, x); }

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
