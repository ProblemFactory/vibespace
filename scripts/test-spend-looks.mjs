#!/usr/bin/env node
// test-spend-looks — B-54e3 c3a (主开发 r15972 / r16118 / r17942), lane hub-loop-stalls: A TURN NOBODY TYPED IS JUDGED ON WHAT THE HUB KNOWS.
// Whom it bills, whether that account may pay and whether it bills beyond its plan are ONE look of the spend guard (src/server/spend-guard.js
// factsOf) on what the hub's keepers read last (src/known-picture.js), no file asked on the loop. What such a look does not know is no answer:
// the turn waits ('picture-old'), nothing is counted, the keepers read again, and it is asked ONCE when all it needs is there.
//   ① the look: all known · each keeper silent or too old · a link the disk refused · an error · what nobody keeps · a press · no reader of links
//   ② the lift: two keepers apart, one that hangs, each conversation its own, a continue, a wait of one's own, the hub's stop
//   ③ who is told: nobody for a minute, then one item and the agent that asked; the item is over at the lift
//   ④ the askers (M2): from a road's first line to its send, whom it bills is one question to what the hub knows, and its answer goes to the guard,
//      the send and the count: a continue, a restart by a page and by the hub, an owed wake and its account's limit, a stored reset credit
//   ⑤ one at a time on one account (M4): two conversations, one picture; the turn before says nothing for a minute; the harness's own first word;
//      a turn given back; the line; whom it does not hold; what is not read in all that time; the waits of a delivery, a continue and a restart
// The restart and the reset credit held the same way: test-spend-ledger-producers. Every account, sign-in, link and reading is made up; the guard's
// timers are in the leg's hand.
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { askedCopy } from './lib/ledger-asked.mjs';   // B-574d (r16329): a red copy's guard was asked once already too
import { REPO, read, sleep, until, ROOT, GUARD, SA, AR, ENG, quietly, scene, guardOf, timedRig, wakeRig, DWO, diskBack } from './lib/payer-world.mjs';   // the world of the who-pays suites
import { mkRoad, page, pageSaysYes, target } from './pool-never-bill-world.mjs';   // …and the restarts' own: the hub's road, a page that has it open
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const KP = require(path.join(REPO, 'src/known-picture.js')), RR = require(path.join(REPO, 'src/run-reads.js')), BEAT = require(path.join(REPO, 'src/server/pool-links-beat.js'));
const MU = mutantCopies('spend-looks', REPO), engText = read(ENG), GUARD_REL = 'src/server/spend-guard.js', AR_REL = 'src/server/auto-resume.js';
const CONTINUE_KEPT = "lift === 'ledger-unwritten' || require('../spend-authorizer.js').isPictureWhy(lift) ? armed.get(id) : null";
const guardWith = (from, to, tag) => askedCopy(MU.load(GUARD_REL, anchored(read(GUARD_REL), from, to, tag), tag.replace(/\W+/g, '-')));
/** the engine, or a copy of it, that tells the facts its own guard is handed */
const engineOf = (src, tag) => MU.load(ENG, anchored(src, '    noMemberOf: noMemberNow, sessionBillingMember, wallKeyFor', '    payerAnswers, creditAsk, poolWaitsNow, readRawReading, noMemberOf: noMemberNow, sessionBillingMember, wallKeyFor', 'the engine\'s export list'), tag);
const ENGINE = engineOf(engText, 'facts');

/** every call of the runtime that asks a disk on the loop while `fn` runs */
const ASKS = ['readFileSync', 'readlinkSync', 'statSync', 'lstatSync', 'openSync', 'readdirSync', 'existsSync', 'realpathSync', 'accessSync', 'readSync', 'fstatSync'];
function onTheLoop(fn) {
  const was = {}, asked = [];
  for (const n of ASKS) { was[n] = fs[n]; fs[n] = Object.assign(function (...a) { asked.push(`${n} ${path.basename(String(a[0]))}`); return was[n].apply(fs, a); }, was[n]); }
  try { return { value: fn(), asked }; } finally { for (const n of ASKS) fs[n] = was[n]; }
}
let ahead = 0; const clock = Date.now;
const later = (ms) => { ahead += ms; Date.now = () => clock() + ahead; }, now = () => { ahead = 0; Date.now = clock; };

// ── THE WORLD: a conversation of a pool whose own link names B (a Codex one has none: its process holds A, the pool's default as it started); the hub's three keepers awake, each has read what it keeps ──
const sec = () => Math.floor(Date.now() / 1000);
/** a reading well inside its plan, or (`past`) past it with extra usage allowed: every turn on it is billed */
const reading = (past) => ({ fetchedAt: Date.now() - 60e3, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: sec() + 7200 }, sevenDay: { utilization: past ? 0.99 : 0.4, resetsAt: sec() + 4 * 86400 }, scopedWeekly: [], ...(past ? { overage: { inUse: false, status: 'allowed' } } : {}) });
const NEVER = (r) => ({ key: r && r.key, unknown: 'never', code: null, age: null }), OLD = (r) => ({ ...r, age: 180e3 }), REFUSED = (r) => ({ key: r && r.key, unknown: 'unread', code: 'EIO', age: 5e3 });
/** `past`: B is past its plan and the pool never pays. → the scene, with `quiet`: what a keeper answers instead, by its word, while it stands there */
async function awake({ past = false, E = ENGINE, backend = 'claude', more = {} } = {}) {
  const sc = await scene(backend === 'codex' ? 'default' : 'own', { E, backend, more }), { am, eng, P, id, cacheDir, sid, s } = sc, quiet = new Map();
  for (const k of [id.A, id.B]) fs.writeFileSync(path.join(cacheDir, k + '.json'), JSON.stringify(reading(past && k === id.B)));
  if (past) am._state.accounts.find((a) => a.id === P).billedLastResort = 'never';
  const told = (what, own) => (...a) => { const r = own(...a), as = quiet.get(what); return as ? as(r) : r; };
  am._linkAnswer = told('link', am._linkAnswer.bind(am)); am._signinAnswer = told('signIn', am._signinAnswer.bind(am));
  KP.keeps(cacheDir, 'reading', told('reading', eng.usageFolder.answer));
  const links = BEAT.create({ accounts: am, door: { readlink: (p) => fs.promises.readlink(p), names: (p) => fs.promises.readdir(p), ends: () => 0 }, held: () => (backend === 'codex' ? [] : [{ poolId: P, sessKey: sid }]), log: () => { }, warn: () => { }, set: () => ({ unref() { } }), clear: () => { } });
  await links.beat(); for (const k of [id.A, id.B, P]) am.displayRefresh(k); await am.displaySettled(); await eng.usageFolder.refresh();
  const lacks = () => KP.known(() => { eng.payerUnknownOf(s); eng.noMemberOf(s); eng.fireIdentityFor(s); for (const k of [id.A, id.B]) { eng.accountCredentialState(k); eng.readRawReading(k); } }).missing.map((m) => `${m.what} ${m.why}`);
  await until(() => quietly(lacks).length === 0);   // the slot record's rows are read by the first look that misses them
  return { ...sc, links, quiet, lacks, left: quietly(lacks) };
}
const ask = (g, sc, o = {}) => quietly(() => g.authorize({ reason: 'job-notification', session: sc.s, sessionId: sc.sid, sessionName: sc.s.name, hold: false, ...o }));
/** THE GUARD over that scene's own facts: `says` its answers, `read` what its keepers were asked for, `land` those keepers read again, `next` its own next look */
function handed(sc, { G = GUARD, more = {} } = {}) {
  const H = { says: [], read: [], out: [], looked: 0 };
  const g = guardOf(sc, { G, more: { readCacheFor: (k) => sc.eng.readRawReading(k), credentialStateOf: (k) => sc.eng.accountCredentialState(k), poolWaitsNow: (s, i) => sc.eng.poolWaitsNow(s, i),
    onPicture: (facts, how) => { H.looked++; return KP.known(facts, how); }, readPicture: (lacks) => { H.read.push([...new Set(lacks.map((m) => m.what))].sort().join('+')); return new Promise((r) => { H.out.push(r); }); }, ...more } });
  const own = g.g.authorize; g.g.authorize = (o) => { const v = own(o); H.says.push(v.ok ? 'allowed' : v.why); return v; };
  if (G !== GUARD) G.onGateFree((x) => GUARD.noteGateFree(x.whys, x.at, x.places || null));   // a copy's listeners are its own: what it says is said to the hub's
  H.land = async (...what) => { for (const w of what) sc.quiet.delete(w); for (const r of H.out.splice(0)) r(); await sleep(3); };
  H.next = async () => { for (const t of g.timers.filter((x) => !x.off && x.ms === 5000)) { t.off = true; quietly(() => t.fn()); } await sleep(3); };
  H.items = () => g.todos.open().filter((i) => String(i.itemKey || '').startsWith('spend-picture-old')); H.open = () => g.todos.open().length;
  return Object.assign(H, { g: g.g, logs: g.logs, charged: g.charged, timers: g.timers });
}
const heard = () => { const places = [], off = GUARD.onGateFree((x) => { if (x.whys.includes('picture-old')) places.push(...(x.places || ['everybody'])); }); return { places, off }; };

console.log('① the look: what the hub knows, and what it does not');
{
  const sc = await awake(), own = sc.eng.spendGuard; ask(own, sc); await sleep(3);   // the first turn after a start books the record's turns: asked once already
  const l = onTheLoop(() => ask(own, sc));
  ok(sc.left.length === 0 && l.value.ok === true && l.value.identity.key === sc.id.B && l.asked.length === 0, 'the hub\'s own guard, all of it known: the turn goes, on the account its link names, and no file is asked on the loop', { left: sc.left, why: l.value.why, detail: l.value.detail, asked: l.asked });

  const H = handed(sc), got = {}, want = { link: / is not known recently enough: the link by which its pool says who pays /, signIn: / is not known recently enough: the account's sign-in /, reading: / is not known recently enough: the account's usage reading / };
  for (const [what, as, how] of [['link', NEVER, 'never'], ['signIn', NEVER, 'never'], ['reading', NEVER, 'never'], ['link', OLD, 'old'], ['signIn', OLD, 'old'], ['reading', OLD, 'old']]) {
    sc.quiet.set(what, as); const v = ask(H.g, sc); sc.quiet.clear();
    got[`${what} ${how}`] = [v.why, want[what].test(String(v.detail)) && (how === 'old' ? /was last read 3 min ago/ : /is not read yet/).test(String(v.detail)), v.identity ? sc.name(v.identity.key) : null];
  }
  ok(Object.values(got).every(([why, said]) => why === 'picture-old' && said === true), 'a link, a sign-in or a reading that was never read, or read three minutes ago: the turn waits by its own name, and the words say which of them and how old', got);
  ok(got['link never'][2] === null && got['link old'][2] === null && got['signIn never'][2] === 'B' && Object.keys(H.charged()).length === 0 && ask(H.g, sc).ok === true, '…under a link that is not known nobody is named; nothing is counted; and the same turn goes once all is known', { got, charged: H.charged() });

  sc.quiet.set('link', REFUSED); const r = ask(H.g, sc); sc.quiet.clear();
  ok(r.why === 'payer-unknown' && /could not be read \(EIO\)/.test(r.detail), 'a link the disk REFUSED keeps its own word: who pays cannot be told, by that code', { why: r.why, detail: r.detail });

  for (const w of ['link', 'signIn', 'reading']) sc.quiet.set(w, NEVER);
  const before = H.looked, press = ask(H.g, sc, { reason: 'outbox-wake-now' }), credit = ask(H.g, sc, { reason: 'codex-reset-credit', session: null, identity: { key: sc.id.B, name: 'B' }, owed: 'press' });
  ok(press.ok === true && press.attended === true && credit.ok === true && H.looked === before, 'a person\'s press, and a reset credit pressed by one, are asked as ever: no look stands on them in this cut', { press: press.why, credit: credit.why, looks: H.looked - before });
  sc.am.setLinkReader(null); await sleep(3); const alone = onTheLoop(() => ask(own, sc));
  ok(alone.value.ok === true && alone.asked.length > 0, 'an engine whose links nobody reads on a clock asks the disk, as ever: a look would wait there for good', { why: alone.value.why, asked: alone.asked.length });
}
{
  const sc = await awake(), W = handed(sc, { more: { readCacheFor: (k) => { try { RR.readText(path.join(ROOT, 'kept-by-nobody', k)); } catch { } return sc.eng.readRawReading(k); } } });
  const v = [ask(W.g, sc), ask(W.g, sc)], said = W.logs.filter((x) => /asked for what nobody keeps/.test(x));
  ok(v.every((x) => x.ok === true) && W.looked === 2 && said.length === 1, 'a question no keeper keeps would wait for a landing that cannot come: asked of the disk as before, and the journal says so once', { v: v.map((x) => x.why), looked: W.looked, said });
}
{ // M1 (r16118 (B)): not known never answers a money ask as «no, it does not bill»
  const scenes = async (G) => { const sc = await awake({ past: true }), H = handed(sc, { G }), o = { known: ask(H.g, sc).why }; for (const w of ['signIn', 'reading']) { sc.quiet.set(w, NEVER); const v = ask(H.g, sc); o[w] = v.ok ? 'goes' : v.why; await H.land(w); } o.again = ask(H.g, sc).why; return o; };
  const g = await scenes(GUARD), x = await scenes(guardWith('lacks: r.missing.length ? r.missing : null };', 'lacks: null };', 'the gaps of a look unheard'));
  ok(g.known === 'pool-waits' && g.signIn === 'picture-old' && g.reading === 'picture-old' && g.again === 'pool-waits', 'a pool that never pays, its account past its plan, and the sign-ins (or the readings) not read yet: the turn waits; they are read, and it is refused as what it is', g);
  ok(x.known === 'pool-waits' && x.signIn !== 'picture-old' && x.reading !== 'picture-old', `RED (what a look missed is not heard): a sign-in nobody read yet answers «${x.signIn}», a reading «${x.reading}»: an answer made of nothing`, x);
  const PLANT = ['    const billView = poolBillView(session);\n    return memberBills(cur,', "    const billView = poolBillView(session);\n    if (billView) throw new TypeError('planted');\n    return memberBills(cur,"];
  const failing = anchored(engText, ...PLANT, 'an error in the question'), throws = async (E) => { const sc = await awake({ past: true, E }), H = handed(sc), v = ask(H.g, sc); return v.ok ? 'goes' : v.why; };
  const e = await throws(engineOf(failing, 'bill-throws')), y = await throws(engineOf(anchored(failing, "    if (RR.onPicture() && !(e && e.code === 'EUNKNOWN')) require('../known-picture.js').miss('other', null, 'unread');", '', 'the error unheard'), 'bill-throws-unheard'));
  ok(e === 'picture-old' && y === 'goes', `an error of any other kind in «does this account bill» is «not known» too; RED (heard by nobody): the turn ${y}, on an account that bills`, { e, y });
}

console.log('② the lift: asked again once, when all it needs is there');
{ // the wake of an ended conversation, two keepers that land apart
  const apart = async (G) => {
    const sc = await awake(), H = handed(sc, { G }), R = wakeRig(sc, H), o = {}; sc.quiet.set('signIn', NEVER); sc.quiet.set('reading', NEVER);
    const goes = async (n = 40) => { for (let i = 0; i < n && !R.posts.length; i++) { await R.run(50); await sleep(2); } };
    R.result(); await R.run(10); await until(() => H.says.length > 0); await goes(4); o.held = [H.says.join(), H.read.join(), R.posts.length];
    await H.land('signIn'); await goes(8); o.first = [H.says.length, R.posts.length, H.read.join()];
    await H.land('reading'); await goes(); o.end = [H.says.filter((x) => x === 'picture-old').length, H.says.at(-1), R.posts.length]; o.read = H.read.join(); return o;
  };
  const g = await apart(GUARD), x = await apart(guardWith('if (!w) { pictureLifted(place, now, r && r.f ? r.f.key : null); continue; }', 'if (true) { pictureLifted(place, now); continue; }', 'a lift at every landing')), y = await apart(guardWith('    if (!beat && newly.length) askKeepers(newly);\n', '', 'what a landing shows missing is not asked for'));
  ok(g.held.join('|') === 'picture-old|signIn|0' && g.first.slice(0, 2).join() === '1,0' && g.end.join() === '1,allowed,1', 'a message for an ended conversation, its account\'s sign-in and reading not known: the sign-in is read again and lands: it is not asked; the reading lands: asked once, and it goes', g);
  ok(g.first[2] === 'signIn,reading' && g.read === 'signIn,reading', '…the reading, which that landing showed to be missing, is asked for at the landing itself, and nothing is asked for twice', { first: g.first, read: g.read });
  ok(y.first[2] === 'signIn' && y.end[2] === 0, 'RED (left for the look of five seconds later): nobody asks for the reading, and the message waits on', y);
  ok(x.end[0] > 1, `RED (a landing that lifts whatever it brought): asked in vain ${x.end[0]} times`, x);
}
{
  const sc = await awake(), H = handed(sc), h = heard(), two = await scene('own', { w: sc.W, E: ENGINE }); await sc.links.beat(); sc.am._landLink(sc.P, two.sid, { to: sc.id.B }, sc.am.linkReadBegins());
  sc.quiet.set('signIn', NEVER); sc.quiet.set('link', (r) => (String(r && r.key).endsWith(two.sid) ? NEVER(r) : r));
  const a = ask(H.g, sc), b = ask(H.g, two); await sleep(1); const asked = H.read.length;
  await H.next(); const hung = H.read.length;   // the first ask of the keepers never came back: its five seconds are over
  await H.land('signIn'); const one = h.places.join(); await H.next(); await H.land('link'); const both = h.places.join(); h.off();
  ok(a.why === 'picture-old' && b.why === 'picture-old' && asked === 1 && hung === 2, 'one ask of the keepers is out at a time, however many turns wait; one that does not come back is given up after five seconds, and they are asked again', { a: a.why, b: b.why, asked, hung });
  ok(one === `look:${sc.sid}` && both === `look:${sc.sid},look:${two.sid}`, 'each conversation waits for its own: what one of them lacks holds no other', { one, both });
  ok(H.timers.filter((t) => !t.off && t.ms === 5000).length === 0, 'nothing waits any more: no look is due', H.timers.filter((t) => !t.off).map((t) => t.ms));
}
{ // the hub's own guard asks the hub's own keepers
  const sc = await awake(), own = sc.eng.spendGuard, h = heard(); sc.quiet.set('signIn', NEVER); const v = ask(own, sc); sc.quiet.clear();
  const lifted = await until(() => h.places.length > 0); h.off();
  ok(v.why === 'picture-old' && lifted && h.places.join() === `look:${sc.sid}` && ask(own, sc).ok === true, 'the hub\'s own guard has its keepers read at once and hears them land: the wait is over without waiting for their next round', { why: v.why, places: h.places });
}
{ // a continue whose moment has no later ask of its own (a switch of its account)
  const moved = async (ARm) => { const sc = await awake(), H = handed(sc), T = timedRig(sc, H, { ARm }); sc.quiet.set('signIn', NEVER); T.arm(); quietly(() => T.ar.fireNow(sc.sid, 'the pool moved it')); await until(() => H.says.length > 0); await sleep(5); const held = `${H.says.join()} ${T.sent.length}`; await H.land('signIn'); await until(() => T.sent.length > 0, 60); await sleep(5); if (typeof T.ar.stop === 'function') T.ar.stop(); return { held, sent: T.sent.length, asked: H.says.join() }; };
  const g = await moved(AR), x = await moved(MU.load(AR_REL, anchored(read(AR_REL), CONTINUE_KEPT, "lift === 'ledger-unwritten' ? armed.get(id) : null", 'a continue kept for no lift'), 'continue-no-lift'));
  ok(g.held === 'picture-old 0' && g.sent === 1, 'a continue at the switch of its account, refused because what the hub knows is too old: it goes at the lift, once', g);
  ok(x.held === 'picture-old 0' && x.sent === 0, 'RED (kept for no lift): it never goes', x);
}
{ // an act that waits in its own call (a move of the pool by itself)
  const sc = await awake(), H = handed(sc); sc.quiet.set('signIn', NEVER);
  const v = ask(H.g, sc), p = GUARD.whenItLifts(v, 5000); GUARD.noteGateFree(['picture-old'], Date.now(), ['look:another']); const still = await Promise.race([p, sleep(15).then(() => 'waits')]); await H.land('signIn'); const mine = await p;
  sc.quiet.set('signIn', NEVER); const v2 = ask(H.g, sc), p2 = GUARD.whenItLifts(v2, 5000); H.g.endLandingWaits(); const stop = await p2, cap = await GUARD.whenItLifts({ ok: false, why: 'hour-cap' }, 5000);
  ok(still === 'waits' && mine === true && stop === false && cap === false, 'a wait in one\'s own call ends at its own lift, not at another\'s; the hub\'s stop ends it with «no»; a refusal that no lift undoes is not waited for', { still, mine, stop, cap });
}

console.log('③ who is told');
{
  const minute = async (G) => {
    const sc = await awake(), H = handed(sc, { G }), o = {}; sc.quiet.set('signIn', NEVER);
    ask(H.g, sc); ask(H.g, sc, { reason: 'peer-message' }); ask(H.g, sc, { reason: 'pool-restart', identity: { key: sc.id.A, name: 'A' } }); o.atOnce = H.open();
    await H.next(); o.soon = H.items().length; later(61e3); await H.next(); o.minute = H.items().length; o.text = String((H.items()[0] || {}).text || ''); await H.next(); o.still = H.items().length;
    await H.land('signIn'); o.end = H.items().length; now(); return o;
  };
  const g = await minute(GUARD), x = await minute(guardWith('    if (inbox && !old && v.why', '    if (inbox && v.why', 'an item at the refusal'));
  ok(g.atOnce === 0 && g.soon === 0 && g.minute === 1 && g.still === 1 && g.end === 0 && /who would pay for this turn, and whether that account may, is not known recently enough: the account's sign-in is not read yet/.test(g.text), 'three turns wait for what is not known: nobody is told of a wait of seconds; after a minute there is one item for all of them, and it is over at the lift', g);
  ok(x.atOnce > 0, 'RED (filed at the refusal): an item for a wait of a second', x);
}
{ // an agent asked for a wake of another conversation
  const sc = await awake(), H = handed(sc), R = wakeRig(sc, H, { live: true }), S = 'cccccccc-0000-4000-8000-000000000001', told = () => R.deliver.stashEntries(S).map((e) => String(e.text));
  sc.sessions.set('w-sender', { claudeSessionId: S, backendSessionId: S, _webuiId: 'w-sender', mode: 'chat', backend: 'claude', host: null, name: 'Sender', _isStreaming: false }); sc.quiet.set('signIn', NEVER);
  R.deliver.registerOwedWake('test', { render: () => ({ text: 'a made-up wake', kind: 'peer', fromName: 'Tester' }) });
  R.deliver.parkOwedWake(R.cid, { producer: 'test', key: 'k', retryInMs: 1000, sender: S, reason: 'paced', meta: { name: 'Made-up worker' } }); await R.run(2000); await until(() => H.says.length > 0); await R.run(10); await H.next();
  const held = H.says.join(), early = told().length; later(61e3); await H.next(); await sleep(3); const late = told(); now();
  await H.land('signIn'); for (let i = 0; i < 40 && !R.posts.length; i++) { await R.run(50); await sleep(2); }
  ok(held === 'picture-old' && early === 0 && late.length === 1 && /^Your wake of Made-up worker is not sent yet: who would pay for its conversation could not be read lately \(picture-old\)\. It is asked again once, by itself, when that hold lifts\./.test(late[0]) && R.posts.length === 1 && /a made-up wake/.test(R.posts[0].text), 'the agent that asked for a wake hears nothing of a wait of seconds, is told once after a minute, and the wake goes at the lift', { held, early, late, posts: R.posts.length, says: H.says });
}
{ // the words of each end
  const ends = Object.keys(SA.PICTURE_WAIT_WORDS), said = ends.map((w) => SA.refusalText(SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: null, state: SA.emptyBudget(), pictureOld: { lacks: [{ what: 'signIn', key: 'made-up-key', why: 'old', age: 180e3 }], waits: w }, ledger: null, now: Date.now() }), { sessionName: 'Made Up Talk' }));
  ok(ends.length === 5 && new Set(said).size === 5 && said.every((t) => /Made Up Talk/.test(t) && !/made-up-key|\{\w+\}|picture.old/.test(t)), 'what becomes of a turn that waited is said in five ways, each its own, with no account\'s key in it', said);
}
{ // …and of a turn that stood behind another one, at each door that says why
  const SSH = require(path.join(REPO, 'src/stash-summary.js')), SW = require(path.join(REPO, 'src/spend-words.js')), v = SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: { key: 'made-up-key', name: 'Work' }, state: SA.emptyBudget(), pictureNext: { waits: 'lift' }, ledger: null, now: Date.now() });
  const k = SSH.heldKeyOf({ kind: 'spend-cap', why: 'picture-next' }), o = { why: v.why, card: SSH.HELD_WHY[k], code: SW.wakeRefusedCode({ refused: 'spend', why: v.why }), agent: SW.agentSpendWords(v), old: SSH.HELD_WHY[SSH.heldKeyOf({ kind: 'spend-cap', why: 'picture-old' })], cap: SSH.HELD_WHY[SSH.heldKeyOf({ kind: 'spend-cap', why: 'hour-cap' })] };
  const [zh, ja] = ['zh', 'ja'].map((l) => read(`src/lib/i18n-${l}.js`));
  ok(o.why === 'picture-next' && k === 'spend-next' && o.code === 'spend-next' && [o.card, o.agent].every((t) => /one at a time/.test(String(t)) && !/made-up-key/.test(String(t))) && o.card !== o.old && o.card !== o.cap && [zh, ja].every((t) => t.includes(JSON.stringify(o.card).slice(1, -1))), 'a turn that stood behind another one on its account is said so on the card (zh and ja too), in its code and to the agent: never the ceiling, never «not known»', o);
}
console.log('④ one question, its answer handed on: to the guard, to the send, to the count');
/** what the loop asks the disk for in that scene's own folder (its links, sign-ins, readings, slot record), from an asker's first line until `done` */
async function asksOf(sc, start, done) {
  const was = {}, asked = [], o = [console.log, console.warn];
  for (const n of ASKS) { was[n] = fs[n]; fs[n] = Object.assign(function (...a) { if (String(a[0]).startsWith(sc.dataDir)) asked.push(`${n} ${path.relative(sc.dataDir, String(a[0]))}`); return was[n].apply(fs, a); }, was[n]); }
  console.log = console.warn = () => { };
  try { await start(); return { went: await until(done, 300), asked }; } finally { [console.log, console.warn] = o; for (const n of ASKS) fs[n] = was[n]; }
}
const paidOn = (g, sc) => Object.entries((g.snapshot().budget || {}).identities || {}).filter(([, v]) => Array.isArray(v) && v.length).map(([k, v]) => `${sc.name(k)} ${v.length}`).join();
/** a pool that restarts its conversations at a move: the hub's own road, or (`page`) the page that has it open. → the scene, awake, its guard asked once already */
async function restarts({ onPage = false, E = ENGINE } = {}) {
  const at = { road: null }, sc = await awake({ E, more: { getRestartRoad: () => at.road, restartExitWaitMs: 300, restartSettleMs: 0 } }), pg = onPage ? page() : null;
  sc.am.updatePool(sc.P, { hot: false }); at.road = mkRoad(sc); Object.assign(sc.s, { claudeSessionId: 'c-' + sc.sid, _turnState: 'idle', ...(pg ? { clients: new Map([[pg, {}]]) } : {}) });
  ask(sc.eng.spendGuard, sc); await sleep(3); await until(() => quietly(sc.lacks).length === 0);
  return { ...sc, pg, road: at.road, go: () => sc.eng.sendColdRestart(sc.P, target(sc.sid)) };
}
const ROADS = {
  'a continue': async ({ E }) => { const sc = await awake({ E }), H = handed(sc), T = timedRig(sc, H); T.arm(); const r = await asksOf(sc, () => T.ar.fireNow(sc.sid, 'the pool moved it'), () => T.sent.length > 0 && Object.keys(H.charged()).length > 0); if (typeof T.ar.stop === 'function') T.ar.stop(); return { ...r, paid: paidOn(H.g, sc) }; },
  'a restart the page makes': async ({ E }) => { const sc = await restarts({ onPage: true, E }), r = await asksOf(sc, () => sc.go(), () => sc.pg.sent.length > 0 && pageSaysYes(sc, sc.pg)); return { ...r, paid: paidOn(sc.eng.spendGuard, sc) }; },
  'a restart the hub makes': async ({ E }) => { const sc = await restarts({ E }), r = await asksOf(sc, () => sc.go(), () => sc.road.reopened.length > 0 && paidOn(sc.eng.spendGuard, sc) !== ''); return { ...r, paid: paidOn(sc.eng.spendGuard, sc) }; },
  'the wake of an ended conversation': async ({ Dw = DWO, ahead = true, E }) => {
    const sc = await awake({ E }), H = handed(sc), R = wakeRig(sc, H, { Dw, wake: { quotaVerdictFor: sc.eng.quotaVerdictFor, ...(ahead ? { quotaVerdictAhead: sc.eng.quotaVerdictAhead } : {}) } });
    // the pools' own rounds ask these files on every beat of a hub, and what a round asked is read ahead of the next: here two such rounds went before
    if (ahead) for (let i = 0; i < 2; i++) await sc.eng.quotaVerdictAhead(sc.P, { session: { _accountId: sc.P, accountId: sc.P, host: null, backend: 'claude', webuiId: null, ended: true } });
    const r = await asksOf(sc, async () => { R.result(); for (let i = 0; i < 60 && !R.posts.length; i++) { await R.run(50); await sleep(2); } }, () => R.posts.length > 0); return { ...r, paid: paidOn(H.g, sc) };
  },
};
{
  const o = {}; for (const [road, run] of Object.entries(ROADS)) o[road] = await run({});
  const line = (x) => `${x.went ? 'goes' : 'does not go'}, paid by ${x.paid || 'nobody'}, ${x.asked.length} asked`;
  ok(Object.entries(o).every(([road, x]) => x.went && x.asked.length === 0 && x.paid === (road.startsWith('the wake') ? 'A 1' : 'B 1')), `from its first line to its send no road asks the disk on the loop whom it bills, whether that account may pay, or how much of it is left: ${Object.entries(o).map(([road, x]) => `${road} ${line(x)}`).join('; ')}`, o);
  const ENGX = engineOf(anchored(engText, '  const { value, missing, again } = spendGuard.looked(ask);', '  const { value, missing, again } = { value: ask(), missing: null, again: null };', 'who pays, asked of the disk'), 'payer-of-the-disk'), DWT = read('src/server/delivery-wake.js');
  const x = {}; for (const road of ['a continue', 'a restart the page makes', 'a restart the hub makes']) x[road] = await ROADS[road]({ E: ENGX });
  x['the wake of an ended conversation'] = await ROADS['the wake of an ended conversation']({ Dw: MU.load('src/server/delivery-wake.js', anchored(DWT, "spendGuard && typeof spendGuard.looked === 'function' ? spendGuard.looked(whoPays) : { value: whoPays(), missing: null }", '{ value: whoPays(), missing: null }', 'the wake\'s own ask'), 'wake-of-the-disk') });
  x['its limit'] = await ROADS['the wake of an ended conversation']({ ahead: false });
  ok(Object.values(x).every((r) => r.went && r.asked.length > 0), `RED (each asks the disk itself): ${Object.entries(x).map(([road, r]) => `${road} ${line(r)}`).join('; ')}`, Object.fromEntries(Object.entries(x).map(([k, r]) => [k, [r.went, r.paid, [...new Set(r.asked)].slice(0, 4)]])));
}
{ // the reset credit's automatic rung: whose credit it is, of a pool of Codex accounts
  const credit = async (E) => { const sc = await awake({ backend: 'codex', E }), l = onTheLoop(() => quietly(() => sc.eng.creditAsk(sc.s))); sc.quiet.set('link', NEVER); const n = quietly(() => sc.eng.creditAsk(sc.s)), p = quietly(() => sc.eng.creditAsk(sc.s, { press: true })); return { left: sc.left, asked: l.asked.length, on: sc.name(l.value.payer.key), whose: sc.name(l.value.ci.key), unread: [sc.name(n.payer.key), !!n.payer.missing], press: [sc.name(p.payer.key), !!p.payer.missing] }; };
  const g = await credit(ENGINE);
  ok(g.asked === 0 && g.on === 'A' && g.whose === 'A' && g.unread.join() === 'nobody,true' && g.press[1] === false, 'a stored reset credit nobody pressed for: whose it is comes of what the hub knows, and with its link unread nobody is named and the ceiling is handed that; a person\'s press asks as ever', g);
}
{ // what the asker could not be told is the guard's to refuse, and its lift asks again — once, on the account the link then names
  const unread = async (E) => { const sc = await restarts({ onPage: true, E }); sc.quiet.set('link', NEVER); const w = quietly(() => sc.go()), held = [w.waits.map((x) => x.why).join(), sc.pg.sent.length]; sc.quiet.clear(); const lifted = await until(() => sc.pg.sent.length > 0, 60); await sleep(5); return { held, lifted, sent: sc.pg.sent.length, yes: quietly(() => pageSaysYes(sc, sc.pg)), paid: paidOn(sc.eng.spendGuard, sc) }; };
  const g = await unread(ENGINE), x = await unread(engineOf(anchored(engText, '    if (payer.missing) {   // B-54e3 c3a', '    if (false) {   // B-54e3 c3a', 'the restart that judges a guess'), 'restart-guess'));
  ok(g.held.join() === 'picture-old,0' && g.lifted && g.sent === 1 && g.yes === true && g.paid === 'B 1', 'a restart whose conversation\'s link is not read yet waits by that name; the link is read, and it is asked of the page once, and paid by the account that link names', g);
  ok(x.held[0] !== 'picture-old', `RED (nobody hears that it is not known): it waits as «${x.held[0]}», which is not so`, x);
  const sc = await awake(), H = handed(sc), T = timedRig(sc, H); sc.quiet.set('link', NEVER); T.arm(); quietly(() => T.ar.fireNow(sc.sid, 'the pool moved it')); await until(() => H.says.length > 0); await sleep(5); const held = `${H.says.join()} ${T.sent.length} ${H.read.join()}`;
  await H.land('link'); await until(() => T.sent.length > 0, 60); await sleep(5); if (typeof T.ar.stop === 'function') T.ar.stop();
  ok(held === 'picture-old 0 link' && T.sent.length === 1 && paidOn(H.g, sc) === 'B 1', '…a continue the same: refused by what it could not be told, the link read again for it, sent once at the lift', { held, says: H.says, sent: T.sent.length, paid: paidOn(H.g, sc) });
}
{ // the wake's limit is read off the loop: an await, and all of it is judged once more behind it
  const wake = async (Dw, { moves = true, answer = null } = {}) => {
    const sc = await awake(), H = handed(sc), asked = []; let at = 'the first';
    const R = wakeRig(sc, H, { Dw, wake: { isPoolScope: () => false, usageCacheKeyFor: () => at, quotaVerdictFor: () => { asked.push('on the loop'); return null; }, quotaVerdictAhead: async (scope) => { asked.push(scope); await sleep(3); if (moves) at = 'the second'; return answer ? answer(scope) : { usable: scope !== 'the second', known: true, blockedUntil: Date.now() + 36e5 }; } } });
    R.result(); for (let i = 0; i < 12 && !R.posts.length; i++) { await R.run(50); await sleep(5); } return { asked: asked.join(', '), posts: R.posts.length, says: H.says.join() };
  };
  const g = await wake(DWO), x = await wake(MU.load('src/server/delivery-wake.js', anchored(read('src/server/delivery-wake.js'), 'const mine = asked && asked.scope === scope ? asked : null;', 'const mine = asked || null;', 'the first answer kept'), 'wake-first-answer'));
  ok(g.asked.startsWith('the first, the second') && g.posts === 0, 'its account changes while its limit is read: the limit of the one it would run on now is read too, and that one is at its limit: it does not start', g);
  ok(x.asked === 'the first' && x.posts === 1, 'RED (the first answer kept): it starts on an account that is at its limit', x);
  const none = await wake(DWO, { moves: false, answer: () => null }), threw = await wake(DWO, { moves: false, answer: () => { throw new Error('made up'); } });
  ok(none.posts === 1 && none.asked === 'the first' && /^allowed(,allowed)*$/.test(none.says) && threw.posts === 0, 'a disk that does not answer in time says nothing of the limit: the guard judges alone; a verdict that threw starts nothing', { none, threw });
}
console.log('⑤ one at a time on one account: the next yes needs that account read after the last one, and the first word of the turn before it');
const word = (v) => (v.ok ? 'goes' : v.why);
/** one more conversation of `a`'s pool, known like the first: its link (a Codex one has none: it holds the pool's default, A), and its row of the slot record, which the first look that misses it reads */
const joins = async (a, c) => { if (a.backend !== 'codex') a.am._landLink(a.P, c.sid, { to: a.id.B }, a.am.linkReadBegins()); await until(() => quietly(() => KP.known(() => { a.eng.payerUnknownOf(c.s); a.eng.noMemberOf(c.s); a.eng.fireIdentityFor(c.s); })).missing.length === 0); };
/** `n` conversations of that pool, a b c…, all on one account (B by their links; Codex: A) and known. `yes`: a turn nobody typed is asked for and, allowed, sent; `again`: that account's sign-in
 *  and reading are read from the disk anew and the guard's ask of them comes home; `next`: whose wait was lifted, in order */
async function talks(n, { G = GUARD, E = ENGINE, backend = 'claude', own = false } = {}) {
  const a = await awake({ E, backend }), all = [a]; for (let i = 1; i < n; i++) all.push(await scene(backend === 'codex' ? 'default' : 'own', { w: a.W, E, backend }));
  await a.links.beat(); for (const c of all.slice(1)) await joins(a, c);
  const H = own ? null : handed(a, { G }), g = own ? a.eng.spendGuard : H.g, h = heard(), name = (p) => 'abcdef'[all.findIndex((c) => p === `look:${c.sid}`)] || '';
  if (own) await until(() => ask(g, a).ok);
  const yes = (c, o = {}) => { const v = ask(g, c, { hold: true, ...o }); if (v.ok && o.sent !== false) g.note({ reason: o.reason || 'job-notification', session: c.s, identity: v.identity, hold: v.hold }); return o.sent === false ? v : word(v); };
  return { all, H, g, a, h, yes, next: () => h.places.map(name).join(''), spoke: async (c) => { g.turnSpoke(c.s); await sleep(3); }, paid: () => paidOn(g, a),
    again: async () => { a.am.displayRefresh(backend === 'codex' ? a.id.A : a.id.B); await a.am.displaySettled(); await a.eng.usageFolder.refresh(); await (H ? H.land() : sleep(3)); } };
}
{ // two conversations, one account, one picture
  const two = async (G) => {
    const t = await talks(2, { G }), [a, b] = t.all, o = { first: `${t.yes(a)} ${t.yes(b)}`, paid: t.paid(), told: t.H.open() };
    await t.again(); await t.H.next(); o.early = t.next(); await t.spoke(a); o.read = t.H.read.join(); o.spoken = t.next(); await t.again(); o.lifted = t.next(); o.second = t.yes(b); o.end = t.paid(); t.h.off(); return o;
  };
  const g = await two(GUARD), x = await two(guardWith(' if (looksFor(reason, owed) && goesInLine(reason)) saidYes({ key, hold, reason, names: namesOf(session, cid, sessionId) });', '', 'no memory of the last yes'));
  ok(g.first === 'goes picture-next' && g.paid === 'B 1' && g.told === 0, 'two conversations on one account, all of it known: one goes and the second waits, uncounted, and nobody is told of it', g);
  ok(g.early === '' && g.read === 'reading+signIn' && g.spoken === '' && g.lifted === 'b' && g.second === 'goes' && g.end === 'B 2', '…the first turn says its first word: the account\'s sign-in and reading are read again for the second, and with them it goes', g);
  ok(x.first === 'goes goes' && x.paid === 'B 2', 'RED (no memory of the last yes): both go on one picture', x);
  const y = await two(guardWith('    if (!y.spoke && age < FIRST_WORD_MS) return y.turn && y.who.has(whoseWait(place).slice(5)) ? null : { lacks: [] };\n', '', 'the first word not waited for')), z = await two(guardWith('{ mostMs: age - 0.001 }', '{}', 'the picture of before the yes'));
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
  const right = (o) => o.first === 'goes picture-next' && o.early === '' && o.lifted === 'b' && o.second === 'goes' && !o.threw, limits = (e, s) => e.recordRateLimitEvent(s, CLAUDE), ends = (e, s) => e.noteTurnEnd(s, { type: 'result', subtype: 'success', result: 'done' }), codex = (e, s) => e.recordCodexQuotaSignal(s, CODEX), asked = (e, s) => e.recordCodexQuotaSignal(s, { ...CODEX, onDemand: true });
  const g = { limits: await says('claude', limits), end: await says('claude', ends), codex: await says('codex', codex) }, q = await says('codex', asked, ENGINE, 20);
  ok(Object.values(g).every(right), 'the hub\'s own guard and keepers: the first turn\'s harness states its limits, or its turn ends (Claude), or it pushes its limits (Codex): the account is read again and the second goes', g);
  ok(q.first === 'goes picture-next' && q.lifted === '' && q.second === 'picture-next', '…a read of the limits that somebody asked for is no word of that turn', q);
  const deaf = async (backend, tell, from, to, tag) => says(backend, tell, engineOf(anchored(engText, from, to, tag), tag.replace(/\W+/g, '-')), 20);
  const x = { limits: await deaf('claude', limits, 'const r = recordRateLimitEventNow(session, msg); spendGuard.turnSpoke(session); return r;', 'return recordRateLimitEventNow(session, msg);', 'limits unheard'), end: await deaf('claude', ends, '  spendGuard.turnSpoke(session);   // B-54e3 c3a (M4): …or its end', '  // B-54e3 c3a (M4): …or its end', 'the end unheard'),
    codex: await deaf('codex', codex, "!payload.onDemand && !payload.beforeReset))) spendGuard.turnSpoke(session);", '!payload.onDemand && !payload.beforeReset))) { }', 'the push unheard') };
  ok(Object.values(x).every((o) => o.first === 'goes picture-next' && o.lifted === '' && o.second === 'picture-next'), 'RED (each of them unheard): the second waits on', x);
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
  const g = await line(GUARD), x = await line(guardWith("    if (key && pictureHeld.size) goesNext.set(key, { who: whoseWait(place), mark: AGE.stamp() });", '', 'every one let go at once'));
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
  o.automation = [0, 1].map(() => t.yes(b, { ...own, reason: 'automation-open', identity: { key: 'automation:made-up', name: 'Made Up' } })).join(' '); o.b = t.yes(b); await t.spoke(a); o.after = t.yes(a); t.h.off();
  const u = await talks(2); o.creditFirst = `${u.yes(u.all[0], { ...own, reason: 'codex-reset-credit', identity: { key: u.a.id.B, name: 'B' } })} ${u.yes(u.all[1])}`; u.h.off();
  const w = await talks(2); ask(w.g, w.all[0]); o.probeFirst = w.yes(w.all[1]); w.h.off();
  ok(o.a === 'goes' && o.press === 'goes' && o.credit === 'goes' && o.same === 'goes' && o.automation === 'goes goes' && o.b === 'picture-next' && o.after === 'picture-next', 'not held behind a turn on its account: a person\'s press, a stored reset credit, the same conversation while its own turn is out, and what bills no account of this hub; its next turn is', o);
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
  const g = await wait(), x = await wait(MU.load(DL, anchored(read(DL), ': SA.isPictureWhy(r.why) && !parksPicture ? from + PICTURE_LADDER_MS - Date.now() : 0);', ': 0);', 'a delivery that does not wait'), 'delivery-no-wait'));
  ok(g.held === 'picture-next 0 waits' && g.posts === 1 && g.ok === true && g.paid === 'B 2', 'a delivery nobody keeps waits in its own call for the turn before it, and is posted once', g);
  ok(x.held === 'picture-next 0 picture-next' && x.posts === 0, 'RED (the delivery waits for the ledger alone): refused at once', x);
  const turnOf = async (Dl) => {   // …and for a producer that asks first (a connection's: its waiter stays on the list on disk meanwhile)
    const t = await talks(2), [a, b] = t.all, R = wakeRig(a, t.H, { live: true, ...(Dl ? { Dl } : {}) }); t.yes(b); let over = false; R.deliver.whenItsTurn(R.cid, 'connection-approved-auto').then(() => { over = true; }); await sleep(10);
    const o = { early: over, says: t.H.says.at(-1) }; await t.spoke(b); await t.again(); await until(() => over, 100); t.h.off(); return { ...o, over, paid: t.paid(), next: t.next() };
  };
  const w = await turnOf(), wx = await turnOf(MU.load(DL, anchored(read(DL), '    if (s) await SG.askAtLandings(', '    if (false) await SG.askAtLandings(', 'nobody asks whose turn it is'), 'whose-turn-unasked'));
  ok(w.early === false && w.says === 'picture-next' && w.over === true && w.paid === 'B 1' && w.next === 'a', 'whoever asks whose turn it is waits until its own comes, holds nothing and starts nothing', w);
  ok(wx.early === true, 'RED (nobody asks): it goes on at once', wx);
  const goOn = async (ARm) => { const t = await talks(2), [a, b] = t.all, T = timedRig(a, t.H, ARm ? { ARm } : {}); t.yes(b); T.arm(); quietly(() => T.ar.fireNow(a.sid, 'the pool moved it')); await until(() => t.H.says.length > 1); await sleep(5); const held = `${t.H.says.at(-1)} ${T.sent.length}`; await t.spoke(b); await t.again(); await until(() => T.sent.length > 0, ARm ? 40 : 400); await sleep(5); if (typeof T.ar.stop === 'function') T.ar.stop(); t.h.off(); return { held, sent: T.sent.length, paid: t.paid() }; };
  const c = await goOn(), cx = await goOn(MU.load(AR_REL, anchored(read(AR_REL), CONTINUE_KEPT, "lift === 'ledger-unwritten' || lift === 'picture-old' ? armed.get(id) : null", 'a continue kept for the old picture alone'), 'continue-old-alone'));
  ok(c.held === 'picture-next 0' && c.sent === 1 && c.paid === 'B 2', 'a continue at the switch of its account the same: sent once when its place comes', c);
  ok(cx.held === 'picture-next 0' && cx.sent === 0, 'RED (kept for what is not known alone): it never goes', cx);
  const restart = async (E) => {
    const sc = await restarts({ onPage: true, E }), g2 = sc.eng.spendGuard, two = await scene('own', { w: sc.W, E }); await joins(sc, two);
    const v = ask(g2, two, { hold: true }); g2.note({ reason: 'job-notification', session: two.s, identity: v.identity, hold: v.hold }); const w = quietly(() => sc.go()), o = { v: word(v), held: `${w.waits.map((q) => q.why).join()} ${sc.pg.sent.length}` };
    g2.turnSpoke(two.s); await until(() => sc.pg.sent.length > 0, E === ENGINE ? 400 : 40); o.sent = sc.pg.sent.length; o.yes = o.sent > 0 && quietly(() => pageSaysYes(sc, sc.pg)); o.paid = paidOn(g2, sc); return o;
  };
  const r = await restart(ENGINE), rx = await restart(engineOf(anchored(engText, '  if (isPictureWhy(why)) { holdRestartForLedger(', "  if (why === 'picture-old') { holdRestartForLedger(", 'a restart that waits for the old picture alone'), 'restart-old-alone'));
  ok(r.v === 'goes' && r.held === 'picture-next 0' && r.sent === 1 && r.yes === true && r.paid === 'B 2', 'a restart by the pool the same: asked of the page once, when the turn before it on that account has said its word', r);
  ok(rx.v === 'goes' && rx.sent === 0, 'RED (it waits for what is not known alone): it is not asked again', rx);
}
diskBack();
report();
