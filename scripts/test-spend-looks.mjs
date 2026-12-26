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
    onPicture: (facts) => { H.looked++; return KP.known(facts); }, readPicture: (lacks) => { H.read.push([...new Set(lacks.map((m) => m.what))].sort().join('+')); return new Promise((r) => { H.out.push(r); }); }, ...more } });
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
  const g = await apart(GUARD), x = await apart(guardWith('if (!r || !r.lacks) { pictureLifted(place, now); continue; }', 'pictureLifted(place, now); continue;', 'a lift at every landing')), y = await apart(guardWith('    if (!beat && newly.length) askKeepers(newly);\n', '', 'what a landing shows missing is not asked for'));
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
  const g = await moved(AR), x = await moved(MU.load(AR_REL, anchored(read(AR_REL), "lift === 'ledger-unwritten' || lift === 'picture-old' ? armed.get(id) : null", "lift === 'ledger-unwritten' ? armed.get(id) : null", 'a continue kept for no lift'), 'continue-no-lift'));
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
diskBack();
report();
