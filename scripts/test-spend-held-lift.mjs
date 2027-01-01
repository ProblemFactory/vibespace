#!/usr/bin/env node
// B-ef83 unit 1 (主开发 r4320 / r4323): A TURN THE SPEND GATE COULD NOT JUDGE NEVER LOSES THE THING. The family «the gate could not
// judge» (src/spend-authorizer.js HELD_WHYS: the ledger's lock kept by another process — a restart's seconds — or unwritable /
// unreadable, the ledger or the settings unread) lifts by each hold's OWN event (spend-guard onGateFree); what such a refusal met is
// kept and asked ONCE at that lift: (iii) the park's entries (a parked frame, a paced wake, an ended conversation's wake), (iv) a
// first try's wake for a caller that parks, (i) a dispatch's compaction (never recorded «delivered»), (ii) an automation's
// once-grant released. Each hold is PLACED (a refusing stand-in authorizer and the guard's own lift event — never a second
// process, never load); every world is a scratch one, every name made up. The REDs are today's drops.
// THE CURE (主开发 r4410): at the lift an owed compaction asks the sender's OWN pace first (law (b)); what waits on a lift for
// one conversation is bounded by the park's own cap (the oldest falls to the stash, as at the release) and a held first try costs
// one park write; the family is pinned to the authorizer; each lift site has its leg (the lock, the ledger read again, the
// settings' lift, the ladder road); the owed record stands before the send, in MEMORY ONLY (主开发 r4473: the REAL dispatch ledger
// says «delivered» at the post, as the release — a resend is a replay), and it has an age (60 min).
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { ledgerHold } from './lib/ledger-hold.mjs';   // B-574d: a real guard whose ledger's landing a leg places (§13)
import { sweepLanding, spellWatch, unformedTail } from './lib/park-landing.mjs';   // 主开发 r10825 / r10947: the park's landing after each fired timer, ONE text — only while a stamp spell stands open
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError('ok(!!()): the condition must be a boolean (write !!x), never ' + typeof c); if (typeof n !== 'string' || !n) throw new TypeError('ok(!!()): a name'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));   // waitFor's poll step only
// r4410 (f) / r4340 law 1: every wait is ON THE FACT a leg judges; its generous bound fails by a NAMED harness line (never a verdict)
async function waitFor(pred, name, ms = 10_000) {
  const t0 = Date.now();
  for (;;) {
    let v = false; try { v = !!pred(); } catch { v = false; }
    if (v) return true;
    if (Date.now() - t0 > ms) { ok(false, `HARNESS: ${name} — not come within ${ms} ms (a harness expiry, not a verdict)`); return false; }
    await sleep(10);
  }
}
// the guard's lift listeners run AFTER its own call returns (r4410 (g)): one turn of the loop and they have run
const tick = () => new Promise((r) => setImmediate(r));
/** an answer that comes with a write's landing: the writer's thread keeps no process alive, this wait does (the hub's own loop never ends) */
const alive = async (p) => { const k = setInterval(() => { }, 1000); try { return await p; } finally { clearInterval(k); } };
const CD = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const SG = require(path.join(REPO, 'src/server/spend-guard.js'));
const SA = require(path.join(REPO, 'src/spend-authorizer.js'));
const PM = require(path.join(REPO, 'src/peer-messaging.js'));
const WD = require(path.join(REPO, 'src/server/worker-dispatch.js'));
const GE = require(path.join(REPO, 'src/server/groups-engine.js'));
const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));
// 主开发 r4473: the dispatch worlds drive the REAL dispatch ledger (the groups engine's dispatchLedger over its own store: its merge
// and its prune on every write) and, where a leg asks, the REAL pacer (pacerFor over the same store) — never a stand-in that replaces
const realEngine = (clock) => { const dir = path.join(scratchDir('shl-ge'), Math.random().toString(36).slice(2, 8)); fs.mkdirSync(dir, { recursive: true }); const quiet = { info() { }, warn() { }, log() { } }; const store = createChannelStore({ dir: path.join(dir, 'channels'), log: quiet }); return { store, eng: GE.create({ store, dataDir: dir, now: clock, paceClock: clock, log: quiet }) }; };
const MUT = mutantCopies('spend-held-lift', REPO);
const copyOf = (rel, from, to, why) => { try { return require(MUT.write(rel, anchored(fs.readFileSync(path.join(REPO, rel), 'utf8'), from, to, why))); } catch (e) { return { err: String((e && e.message) || e).slice(0, 160) }; } };
const copyOfAll = (rel, edits, why) => { try { let t = fs.readFileSync(path.join(REPO, rel), 'utf8'); for (const [a, b] of edits) t = anchored(t, a, b, why); return require(MUT.write(rel, t)); } catch (e) { return { err: String((e && e.message) || e).slice(0, 160) }; } };
const serveSock = (p) => { if (fs.existsSync(p)) return; const s = net.createServer((c) => c.destroy()); s.on('error', () => { }); s.listen(p); s.unref(); };
let seq = 0;
function rig(name, { dataDir = null, pid = process.pid, now0 = 1_700_000_000_000, Deliver = CD, auth = null } = {}) {   // auth: a REAL guard's authorize (the lift-site legs)
  const dir = dataDir || path.join(scratchDir('shl'), name);
  fs.mkdirSync(dir, { recursive: true });
  const reg = path.join(dir, 'registry'); fs.mkdirSync(reg, { recursive: true });
  const cid = 'c0ffee00-0000-4000-8000-00000000' + String(seq++).padStart(4, '0');
  const sockPath = path.join(dir, 'inbox.sock');
  fs.writeFileSync(path.join(reg, `${pid}.json`), JSON.stringify({ pid, sessionId: cid, messagingSocketPath: sockPath, name: 'Owner', version: '2.1.281' }));
  serveSock(sockPath);
  const posts = [], ledger = [], releases = [], authorized = [], cards = [], logs = [], events = [];
  const spellOpenR = spellWatch(logs);   // r10947
  let answer = () => ({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 });
  const session = { claudeSessionId: cid, backendSessionId: cid, mode: 'chat', backend: 'claude', name: 'Owner', _isStreaming: true };
  const sessions = new Map([['w1', session]]);
  // the manual clock: `now` is read by the park, timers fire when the test advances it
  let now = now0; const timers = [];
  const clock = { now: () => now, setTimeout: (fn, ms) => { const t = { at: now + ms, fn, id: timers.length }; timers.push(t); return t; }, clearTimeout: (t) => { if (t) t.dead = true; } };
  async function advance(ms) { const until = now + ms; while (true) { const due = timers.filter((t) => !t.dead && !t.fired && t.at <= until).sort((a, b) => a.at - b.at)[0]; if (!due) break; now = Math.max(now, due.at); due.fired = true; await due.fn(); await sweepLanding(deliver, path.join(dir, 'msg-retry.json'), spellOpenR, { what: 'the rig\'s clock' }); /* r11068 T1: the sweep first */ await tick(); } now = until; }
  let holdSeq = 0, refuse = null, throwAuth = false;
  const deliver = Deliver.create({ dataDir: dir, activeSessions: sessions, serverSetting: () => undefined,
    peerMsg: { findPeer: (c) => PM.findPeer(c, reg), postToPeer: async (p, text, o) => { const r = await answer(p, text, o); if (r.ok) posts.push(text); return r; }, postChannelEvent: async () => ({ ok: false }) },
    authorizeSpend: (req) => { if (throwAuth) throw new Error('guard down'); authorized.push(req.reason); if (auth) return auth(req); if (refuse) return { ok: false, why: refuse, detail: refuse + ' reached', retryAfter: 60000, identity: { key: 'acct', name: 'Work' }, limits: { perIdentityHour: 30 } }; return { ok: true, identity: { key: 'acct', name: 'Work' }, hold: 'h' + (++holdSeq), reason: req.reason }; },
    noteSpend: (rec) => ledger.push({ reason: rec.reason, hold: rec.hold }), releaseSpend: (rec) => releases.push(rec.hold),
    emitPeerCard: (c, card) => cards.push(card), log: (...a) => logs.push(a.join(' ')), retryClock: clock });
  deliver.onRetry((ev, c, entry, extra) => { events.push({ ev, cid: c, id: entry.id, extra }); if (ev === 'fell') return false; });
  return { dir, reg, cid, session, sessions, deliver, posts, ledger, releases, authorized, cards, logs, events, clock, advance, timers, setAnswer: (fn) => { answer = fn; }, setRefuse: (w) => { refuse = w; }, setThrow: (b) => { throwAuth = b; }, now: () => now, setNow: (t) => { now = t; }, pid, sockPath };   // setNow (verify r4): the wall clock steps
}

const NOTIFY = (R) => R.deliver.deliverToConversation(R.cid, 'Background Work · nightly finished: 2 new rows', { fromName: 'Background Work · nightly', kind: 'notification', spendReason: 'job-notification', retry: { producer: 'test', meta: { jobId: 'jb-1' } } });
const onDiskRaw = (R) => { try { return JSON.parse(fs.readFileSync(path.join(R.dir, 'msg-retry.json'), 'utf8'))[R.cid] || []; } catch { return []; } };
const onDisk = (R) => { try { require(path.join(REPO, 'src/store-writer.js')).storeWriter().flushSync([path.join(R.dir, 'msg-retry.json')], { waitedBy: 'a suite reading the retry park' }); } catch { } return onDiskRaw(R); };   // B-574d U4: the park is the store writer's store — a reader takes the writer's own synchronous flush of what it still owes first (the file as the last change made it, as before)
const lift = async (R, whys) => { SG.noteGateFree(whys); await tick(); for (let i = 0; i < 4; i++) await R.advance(0); };   // the listeners' turn, then the park's own manual clock run to quiet
const HELD = 'ledger-held-elsewhere';

console.log('§0 the family and the lift event');
{ ok(!!(SA.HELD_WHYS.length === 15 && SA.isHeldWhy('on-hold') && SA.isHeldWhy('hold-unread') && SA.isHeldWhy('team-busy') && SA.isHeldWhy('team-day') && SA.isHeldWhy('team-pay') && SA.isHeldWhy('overage-unproven') && SA.isHeldWhy(HELD) && SA.isHeldWhy('payer-unknown') && SA.isHeldWhy('picture-old') && SA.isHeldWhy('picture-next') && !SA.isHeldWhy('hour-cap') && !SA.isHeldWhy('day-cap') && !SA.isHeldWhy('switched-off') && !SA.isHeldWhy('reading-unread')), 'the family «the gate could not judge», a hold, or that nobody can say who is on hold, a team that is at work to its number or has used its day, and one whose money for an account billed by use is over: fifteen reasons — never a cap, a switch or a budget (pinned to the authorizer in §0a, not to a literal)', JSON.stringify(SA.HELD_WHYS));
  const seen = []; const off = SG.onGateFree((x) => seen.push(x.whys.join()));
  SG.noteGateFree(['switched-off']); SG.noteGateFree([HELD, 'reading-unread', 'day-cap']);
  const inside = seen.length;
  await tick();
  ok(!!(inside === 0 && seen.length === 1 && seen[0] === HELD + ',day-cap'), 'a lift names only what has one: the family\'s whys, and a full limit (row B-8c64: what waits for it goes in packets); a switch and a reading are never lifted here; its listeners run AFTER the guard\'s own call returned, never inside it (r4410 (g))', JSON.stringify({ inside, seen }));
  SG.noteGateFree([HELD]); off(); await tick();
  ok(!!(seen.length === 1), 'a listener taken off before its turn hears nothing — not even a lift said just before (each create keeps its off handle for its close)', JSON.stringify(seen)); }

console.log('§0a (r4410 (a)) the family is pinned to the AUTHORIZER, not to a literal');
{ const ask = (ledger, limits) => SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: { key: 'acct', name: 'Work' }, state: SA.emptyBudget(), ...(limits ? { limits } : {}), ledger, now: Date.now() });
  const facts = [{ lockUnwritable: true, error: 'EACCES' }, { lockUnreadable: true, error: 'EIO' }, { held: true, pid: 4242, host: 'another-machine.example.invalid' }, { unreadable: true, error: 'not JSON' }, { settingsUnread: true, code: 'EIO' }, { free: 0, code: 'ENOSPC' }];   // B-574d: + no slot left in the landed ledger
  // B-b189: …and the one that is no fact of the ledger — who pays cannot be told (its own suite: test-payer-unknown)
  const payer = SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: null, state: SA.emptyBudget(), payerUnknown: { cause: 'unread', code: 'EIO', pool: 'P' }, ledger: null, now: Date.now() }).why;
  // B-54e3 c3a: …and what the hub knows of who pays, not read lately enough (its own suite: test-spend-looks)
  const old = SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: { key: 'acct', name: 'Work' }, state: SA.emptyBudget(), pictureOld: { lacks: [{ what: 'signIn', why: 'old', age: 180e3 }] }, ledger: null, now: Date.now() }).why;
  // …and the turn before it on its account, still out (M4, the same suite)
  const next = SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: { key: 'acct', name: 'Work' }, state: SA.emptyBudget(), pictureNext: { waits: 'lift' }, ledger: null, now: Date.now() }).why;
  const unproven = SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: { key: 'acct', name: 'Work' }, state: SA.emptyBudget(), pictureNext: { waits: 'lift', unproven: true }, ledger: null, now: Date.now() }).why;   // …on an account nobody has proven since a kill of the hub (its own suite: test-unproven-line)
  // piece 3 of spending: …and a conversation that is on hold in its team (its own suite: test-member-hold)
  const onHold = SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: { key: 'acct', name: 'Work' }, state: SA.emptyBudget(), onHold: { id: 'hold-0011223344556677', until: null, how: 'resume' }, ledger: null, now: Date.now() }).why;
  const notRead = SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: { key: 'acct', name: 'Work' }, state: SA.emptyBudget(), onHold: { id: 'hold-not-known', until: null, how: 'unread' }, ledger: null, now: Date.now() }).why;   // …or nobody can say who is
  const busy = SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: { key: 'acct', name: 'Work' }, state: SA.emptyBudget(), teamBusy: { n: 2, works: 2, where: 'its team', ahead: 0 }, ledger: null, now: Date.now() }).why;
  const day = SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: { key: 'acct', name: 'Work' }, state: SA.emptyBudget(), teamDay: { n: 5, used: 5.2, until: Date.now() + 1e6, where: 'its team' }, ledger: null, now: Date.now() }).why;
  const paid = SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: { key: 'acct', name: 'Work' }, state: SA.emptyBudget(), teamPay: { is: 'used', most: 10, all: true }, ledger: null, now: Date.now() }).why;   // …or one whose money for an account billed by use is over (its own suite: test-team-pay)
  const whys = [...facts.map((f) => ask(f).why), payer, old, next, unproven, onHold, notRead, busy, day, paid];
  ok(!!(whys.every((w) => SA.isHeldWhy(w)) && new Set(whys).size === 15 && [...whys].sort().join() === [...SA.HELD_WHYS].sort().join()), 'each of the six ledger facts, a link that did not say who pays, a look on what is not known and a turn still out on the account, proven or not, a hold, a team at its number or past its day, and one whose money is over, known or not, run through the PURE authorizer, answers a reason of the family — the fifteen, each once', JSON.stringify(whys));
  const free = ask(null), cap = ask(null, SA.budgetLimits((k) => (k === 'spend.unattendedPerIdentityHour' ? 0 : undefined)));
  const overage = SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: { key: 'acct', name: 'Work' }, state: SA.emptyBudget(), overage: { inUse: 'yes' }, overagePolicy: 'refuse', ledger: null, now: Date.now() });
  ok(!!(free.ok === true && cap.ok === false && cap.why === 'hour-cap' && !SA.isHeldWhy(cap.why) && overage.ok === false && !SA.isHeldWhy(overage.why)), 'a free ledger is allowed; a cap\'s answer and a switch\'s answer (paid overage refused) are no reason of the family', JSON.stringify({ free: free.ok, cap: cap.why, overage: overage.why }));
  const heldBranch = (text) => [...String(text).matchAll(/(?:if \((?:(?:!urgent && )?ledger && (?:ledger\.\w+|Number\.isFinite\(ledger\.free\) && ledger\.free < nAll)|payerUnknown|pictureOld|onHold && !isAttended\(reason\)|team(?:Busy|Day|Pay) && !isAttended\(reason\))\) return|const behind = \(\) =>) no\((?:(?:pictureNext\.unproven|onHold\.how === 'unread') \? '([a-z-]+)' : )?'([a-z-]+)'/g)].flatMap((m) => [m[1], m[2]].filter(Boolean));
  const same = (a) => a.length === SA.HELD_WHYS.length && [...a].sort().join() === [...SA.HELD_WHYS].sort().join();
  const AS = fs.readFileSync(path.join(REPO, 'src/spend-authorizer.js'), 'utf8');
  ok(!!(same(heldBranch(AS)) && AS.split('  if (pictureNext) return behind();\n').length === 2), 'the authorizer\'s held branch (`if (ledger && ledger.X) return no(…)`, the slots\' own at its end, who pays: `if (payerUnknown)`, and the turn before it: `behind`, a pressed one\'s and any other\'s) names EXACTLY the family', JSON.stringify(heldBranch(AS)));
  const sixth = anchored(AS, "  if (!urgent && ledger && ledger.unreadable) return no('ledger-unreadable'", "  if (ledger && ledger.mountGone) return no('ledger-mount-gone', 'a made-up sixth hold');\n  if (!urgent && ledger && ledger.unreadable) return no('ledger-unreadable'", 'a further held reason');
  ok(!!(!same(heldBranch(sixth))), 'RED CONTROL: a further held reason added to the authorizer\'s branch (not to the list) turns this pin red', JSON.stringify(heldBranch(sixth))); }

console.log('§1 (iii) a parked frame the gate could not judge is KEPT, asked ONCE at the lift');
async function parkedHeld(Deliver = CD) {
  const R = rig('p1-' + Math.random().toString(36).slice(2, 6), { Deliver });
  await NOTIFY(R);   // a transient miss: parked, its hold on the entry
  R.setRefuse(HELD);
  await R.advance(4 * 60_000);   // the hold given back at its TTL; the next attempt asks the gate: held
  return R;
}
{ const R = await parkedHeld();
  await R.deliver.whenRetryOnDisk({ timeoutMs: 5000 });   // B-574d U4: the park's move is handed — its landing first
  const d = onDisk(R);
  ok(!!(R.deliver.retryCount(R.cid) === 1 && d.length === 1 && d[0].waitsLift && d[0].waitsLift.why === HELD && !R.events.some((e) => e.ev === 'fell') && R.events.some((e) => e.ev === 'held')), 'a parked frame whose re-ask meets the held gate is KEPT — marked on disk (waitsLift), never felled', JSON.stringify({ n: R.deliver.retryCount(R.cid), mark: d[0] && d[0].waitsLift, evs: R.events.map((e) => e.ev) }));
  const asked = R.authorized.length;
  await R.advance(3 * 3600_000);
  ok(!!(R.authorized.length === asked && R.deliver.retryCount(R.cid) === 1 && R.posts.length === 0), 'hours pass: no timer and no loop ask it while the hold stands; the park\'s bound does not fell it', JSON.stringify({ asked: R.authorized.length - asked, n: R.deliver.retryCount(R.cid) }));
  SG.noteGateFree(['ledger-unreadable']); await tick(); await R.advance(0);
  ok(!!(R.authorized.length === asked), 'the lift of ANOTHER hold does not ask it (it waits for the lift of the hold that refused it)');
  R.setRefuse(null); R.setAnswer(async () => ({ ok: true, phase: 'written', elapsedMs: 12 }));
  await lift(R, [HELD]);
  ok(!!(R.authorized.length === asked + 1 && R.posts.length === 1 && R.ledger.length === 1 && R.deliver.retryCount(R.cid) === 0 && !R.events.some((e) => e.ev === 'fell')), 'at the lift: asked ONCE, counted ONCE, delivered — by its own road (the hours it was held never fell it at the bound)', JSON.stringify({ asked: R.authorized.length - asked, posts: R.posts.length, ledger: R.ledger.length, n: R.deliver.retryCount(R.cid), evs: R.events.map((e) => e.ev) }));
  await lift(R, [HELD]);
  ok(!!(R.authorized.length === asked + 1 && R.posts.length === 1), 'a second lift asks nothing again (nothing is asked twice)'); }
{ const R = await parkedHeld();
  R.setRefuse('ledger-unreadable');
  await lift(R, [HELD]);
  const d = onDisk(R);
  ok(!!(R.posts.length === 0 && d.length === 1 && d[0].waitsLift && d[0].waitsLift.why === 'ledger-unreadable'), 'refused held AGAIN at the lift (another hold of the family stands): owed to THAT hold\'s lift', JSON.stringify(d[0] && d[0].waitsLift));
  const asked = R.authorized.length;
  await lift(R, [HELD]);
  ok(!!(R.authorized.length === asked), '…the first hold\'s lift again asks nothing');
  R.setRefuse(null); R.setAnswer(async () => ({ ok: true, phase: 'written', elapsedMs: 12 }));
  await lift(R, ['ledger-unreadable']);
  ok(!!(R.posts.length === 1 && R.ledger.length === 1), '…and the second hold\'s lift asks it once: delivered, counted once'); }
{ const R = await parkedHeld();
  R.setRefuse('hour-cap');
  await lift(R, [HELD]);
  ok(!!(R.posts.length === 0 && R.deliver.retryCount(R.cid) === 0 && R.events.some((e) => e.ev === 'fell') && !onDisk(R).length), 'a CAP that refuses it at the lift refuses it as a cap: it falls, never owed again', JSON.stringify(R.events.map((e) => e.ev)));
  const R2 = rig('p1cap', {}); await NOTIFY(R2); R2.setRefuse('hour-cap'); await R2.advance(4 * 60_000);
  ok(!!(R2.deliver.retryCount(R2.cid) === 0 && R2.events.some((e) => e.ev === 'fell') && !R2.events.some((e) => e.ev === 'held')), 'a cap refusal is never owed (it falls as today)'); }
{ const RED = copyOf('src/server/conversation-deliver.js', "        if (SA.hasLift(v)) { waitLift(own(shown), v.why, clock.now(), v.places || null); return; }   // B-ef83 unit 1: the gate could not judge — kept, asked at its lift\n", '', 'the park felling a held entry (today)');
  ok(!!(!RED.err), 'RED CONTROL built: the park\'s attempt with no held branch', RED.err);
  if (!RED.err) { const R = await parkedHeld(RED); ok(!!(R.deliver.retryCount(R.cid) === 0 && R.events.some((e) => e.ev === 'fell')), 'RED (today): the held refusal FELLS the parked frame — its wake is lost', JSON.stringify(R.events.map((e) => e.ev))); } }

console.log('§2 a restart in the middle: the park\'s file keeps the mark; the next start asks it once by its own road');
{ const R = await parkedHeld();
  R.deliver.closeRetries();
  const posts2 = [], auth2 = []; let refuse2 = HELD; let now2 = R.now(); const timers2 = [];
  const clock2 = { now: () => now2, setTimeout: (fn, ms) => { const t = { at: now2 + ms, fn }; timers2.push(t); return t; }, clearTimeout: (t) => { if (t) t.dead = true; } };
  const logs2 = [], spellOpen2 = spellWatch(logs2);   // r10947: its deliverer's words, read for a stamp spell
  const run2 = async () => { for (let k = 0; k < 6; k++) { const due = timers2.filter((t) => !t.dead && !t.fired && t.at <= now2); if (!due.length) break; for (const t of due) { t.fired = true; await t.fn(); } await sweepLanding(D2, path.join(R.dir, 'msg-retry.json'), spellOpen2, { what: '§2\'s clock' }); /* r11068 T1 */ await tick(); } };
  const D2 = CD.create({ dataDir: R.dir, activeSessions: R.sessions, serverSetting: () => undefined, peerMsg: { findPeer: (c) => PM.findPeer(c, R.reg), postToPeer: async (p, text) => { posts2.push(text); return { ok: true, phase: 'written', elapsedMs: 9 }; }, postChannelEvent: async () => ({ ok: false }) },
    authorizeSpend: (req) => { auth2.push(req.reason); return refuse2 ? { ok: false, why: refuse2, detail: refuse2, retryAfter: 0 } : { ok: true, identity: { key: 'acct', name: 'Work' }, hold: 'k' + auth2.length, reason: req.reason }; },
    noteSpend: () => { }, releaseSpend: () => { }, emitPeerCard: () => { }, log: (...a) => logs2.push(a.join(' ')), retryClock: clock2 });
  await run2();
  const d = onDisk(R);
  ok(!!(auth2.length === 1 && posts2.length === 0 && d.length === 1 && d[0].waitsLift && d[0].waitsLift.why === HELD), 'the new start (held at its boot) asks the kept entry ONCE and marks it again for ITS lift', JSON.stringify({ asked: auth2.length, mark: d[0] && d[0].waitsLift }));
  refuse2 = null; SG.noteGateFree([HELD]); await tick(); await run2();
  ok(!!(auth2.length === 2 && posts2.length === 1 && D2.retryCount(R.cid) === 0), '…and at its own lift: asked once more, delivered — the closed park of the old process asked nothing', JSON.stringify({ asked: auth2.length, posts2: posts2.length, oldPosts: R.posts.length }));
  ok(!!(R.posts.length === 0), '…the old process (closed) posted nothing'); try { D2.closeRetries(); } catch { } }

console.log('§3 (iv) a first try\'s wake the gate could not judge, for a caller that parks: PARKED by the same road');
async function firstHeld(Deliver = CD) { const R = rig('p4-' + Math.random().toString(36).slice(2, 6), { Deliver }); R.setRefuse(HELD); const r = await NOTIFY(R); return { R, r }; }
{ const { R, r } = await firstHeld();
  const d = onDisk(R);
  ok(!!(r.ok === false && r.parked === true && r.waitsLift === true && /not woken yet/.test(r.reason) && R.deliver.retryCount(R.cid) === 1 && d[0] && d[0].waitsLift && R.deliver.stashCount(R.cid) === 0), 'refused held at its first try ⇒ parked:true, kept for the lift — never stashed and lost; the caller is told «not woken yet … asked again when it lifts»', JSON.stringify({ r: { parked: r.parked, waitsLift: r.waitsLift, reason: r.reason }, n: R.deliver.retryCount(R.cid) }));
  R.setRefuse(null); R.setAnswer(async () => ({ ok: true, phase: 'written', elapsedMs: 9 }));
  await lift(R, [HELD]);
  ok(!!(R.posts.length === 1 && R.ledger.length === 1 && R.deliver.retryCount(R.cid) === 0), '…at the lift: woken once, counted once'); }
{ const R = rig('p4cap', {}); R.setRefuse('day-cap'); const r = await NOTIFY(R);
  ok(!!(r.ok === false && r.refused === 'spend' && !r.parked && R.deliver.retryCount(R.cid) === 0), 'a CAP at the first try is never parked for a lift (the caller stashes, as today)', JSON.stringify(r)); }
{ const RED = copyOf('src/server/conversation-deliver.js', "        if (SA.hasLift(v) && opts.retry && typeof opts.retry === 'object') {", '        if (false) {', 'the first try with no held park (today)');
  ok(!!(!RED.err), 'RED CONTROL built: the first try with no held park', RED.err);
  if (!RED.err) { const { R, r } = await firstHeld(RED); ok(!!(!r.parked && r.refused === 'spend' && R.deliver.retryCount(R.cid) === 0), 'RED (today): refused held at its first try ⇒ NOT parked: the caller stashes the words and the wake is lost', JSON.stringify({ parked: !!r.parked })); } }

console.log('§4 (i) a dispatch\'s compaction the gate could not judge: OWED, never «delivered», asked ONCE at the lift');
function paceOf({ perSender = 8, perTarget = 1 } = {}) {   // the sender's wake pace AS the groups engine's pacer answers (a stand-in): a grant reserves a stamp, a refund gives it back
  const P = { grants: [], refusals: [], refunds: [] };
  P.live = () => P.grants.filter((g) => !g.back).length;
  P.mayWake = Object.assign((cid) => {
    if (P.live() >= perSender) { P.refusals.push({ cid, rule: 'sender' }); return { reason: 'the sender\'s wake floor (stand-in)', rule: 'sender-floor' }; }
    if (P.grants.filter((g) => !g.back && g.cid === cid).length >= perTarget) { P.refusals.push({ cid, rule: 'target' }); return { reason: 'the worker\'s wake floor (stand-in)', rule: 'target-floor' }; }
    P.grants.push({ cid, back: false }); return true;
  }, { refund: (cid) => { const g = P.grants.find((x) => !x.back && x.cid === cid); if (g) { g.back = true; P.refunds.push(cid); } } });
  return P;
}
function dispatchWorld(Mod = WD, { reported = 0, workers = 1, sendGate = null, wakeAnswer = { ok: true }, wakeWith = null, clock = null, typing = null, auth = null } = {}) {   // auth: a REAL guard's authorize (§13)
  const FROM = 'aaaaaaaa-0000-4000-8000-0000000000a1';
  const TOs = Array.from({ length: workers }, (_, k) => 'bbbbbbbb-0000-4000-8000-0000000000' + String(k + 10));
  const E = realEngine(clock || (() => Date.now())), ledger = E.eng.dispatchLedger;   // THE REAL LEDGER (merge + prune)
  const rec = { id: 'rec-1', at: 1000, author: { id: FROM } }, wakes = [], typed = [], posts = [], asked = [], logs = [], releases = [];
  const members = TOs.map((m) => ({ member: m, reportedUpTo: reported }));
  const W = { E, ledger, wakes, typed, posts, asked, logs, releases, member: members[0], rec, FROM, TO: TOs[0], TOs, sending: 0 };
  W.entries = () => Object.values(((E.store.dispatch.live() || {}).entries) || {});
  W.keyOf = (k = 0, text = 'the brief') => WD.dispatchKey(FROM, TOs[k], text, '');
  const ge = { dispatchLedger: ledger, reach: () => 'messageable', sharesGroup: () => true, findPair: (a, b) => ({ id: 'g-1', members: members.filter((x) => x.member === b) }), get: (id) => ({ id, members }),   // (the owed compaction asks by the group's own id: test-groups-follow-conversation has it over the real engine)
    sendToAgent: async (o) => { W.sending++; if (sendGate) await sendGate(o); posts.push(o); return { ok: true, group: { id: 'g-1' }, message: { ...rec, id: 'rec-' + posts.length }, woke: [], refused: [], queued: [] }; },
    wake: async (gid, m, r, why, awaitAt, more) => { wakes.push({ gid, m, r: r && r.id, why }); return wakeWith ? wakeWith(more) : wakeAnswer; } };
  const sessions = new Map(TOs.map((t, k) => ['w-' + k, { claudeSessionId: t, backendSessionId: t, mode: 'chat', backend: 'claude', name: 'Worker ' + k, _turnState: 'idle', pty: {} }]));   // live chats (their pty)
  W.worker = sessions.get('w-0');
  let refuse = null, detail = null;
  W.setRefuse = (w) => { refuse = w; };
  W.setDetail = (d) => { detail = d; };   // r4668: the REAL authorizer's words for a held ledger (another process's id and host)
  W.make = () => Mod.create({ activeSessions: sessions, getGroups: () => ge, getSendUserInput: () => typing || ((wid, text) => { typed.push(text); return { ok: true }; }),
    authorizeSpend: (q) => { asked.push(q.reason); if (auth) return auth(q); return refuse ? { ok: false, why: refuse, detail: detail || refuse, ...(W.place ? { places: [W.place] } : {}) } : { ok: true, identity: { key: 'acct' }, hold: 'h' + asked.length }; },   // `places` (B-b189): whose lift the hold waits for
    noteSpend: () => { }, releaseSpend: (q) => releases.push(q && q.hold), log: (...a) => logs.push(a.join(' ')), waitMs: 50, awaitEnd: async () => ({ ended: true, ms: 5 }), ...(clock ? { now: clock } : {}) });
  W.D = W.make();
  W.close = () => { try { if (W.D && typeof W.D.close === 'function') W.D.close(); } catch { } };
  return W;
}
const BRIEF = (W, k = 0, text = 'the brief', mayWake = null) => W.D.dispatch({ from: W.FROM, target: { cid: W.TOs[k], name: 'Worker ' + k }, text, compactFirst: true, ...(mayWake ? { mayWake } : {}) });
const dispatchHeld = async (Mod = WD, o = {}) => { const W = dispatchWorld(Mod, o); W.setRefuse(HELD); W.r = await BRIEF(W); W.entry = W.ledger.get(W.keyOf()); return W; };
const settledN = (W) => W.logs.filter((l) => /the owed compaction (ends|is held again)/.test(l)).length;
const liftD = async (W, n = 1, whys = [HELD]) => { SG.noteGateFree(whys); await tick(); return waitFor(() => settledN(W) >= n, `${n} owed compaction(s) settled at the lift`); };
{ const W = await dispatchHeld();
  ok(!!(W.asked.join() === 'peer-compact' && W.posts.length === 1 && W.typed.length === 0 && W.entry && W.entry.deliveredAt && !W.entry.owedCompact && W.D._owedCompactions.size === 1 && [...W.D._owedCompactions.values()][0].why === HELD), 'refused held: the brief is posted (the free ride), the compaction is NOT made; the REAL ledger says «delivered» as the release writes it, and the compaction is OWED in memory (r4473: no owed mark on disk)', JSON.stringify({ r: W.r, asked: W.asked, posts: W.posts.length, entry: W.entry }));
  const again = await W.D.dispatch({ from: W.FROM, target: { cid: W.TO, name: 'Worker' }, text: 'the brief', compactFirst: true });
  ok(!!(again.ok && again.replay === true && W.posts.length === 1 && W.asked.length === 1), '…the same brief sent again meanwhile is a replay: nothing re-posted, nothing asked twice', JSON.stringify({ replay: again.replay, posts: W.posts.length }));
  W.setRefuse(null); await liftD(W);
  const e2 = W.ledger.get(W.keyOf());
  ok(!!(W.asked.length === 2 && W.typed.join() === '/compact' && W.wakes.length === 1 && W.wakes[0].r === 'rec-1' && e2 && e2.deliveredAt), 'at the lift: the compaction asked ONCE (the same authorization), made, then the worker woken for its brief by the groups engine\'s own wake; the ledger\'s entry is still the post\'s (the owed road writes nothing)', JSON.stringify({ asked: W.asked, typed: W.typed, wakes: W.wakes, entry: e2 })); }
{ const W = await dispatchHeld();
  W.worker._userInputAt = Date.now();   // its owner typed into it just now
  W.setRefuse(null); await liftD(W);
  ok(!!(W.typed.length === 0 && W.asked.length === 1 && W.wakes.length === 1 && W.wakes[0].r === 'rec-1'), 'a worker its OWNER is using at the lift is never compacted (the dispatch\'s own rule): the owed compaction ends, and its brief wakes it uncompacted (r18187)', JSON.stringify({ typed: W.typed, asked: W.asked, wakes: W.wakes })); }
{ const W = await dispatchHeld(WD, { reported: 5000 });
  W.setRefuse(null); await liftD(W);
  ok(!!(W.typed.length === 0 && W.wakes.length === 0 && W.asked.length === 1), 'the brief rode a turn meanwhile (its report marker passed it): the owed compaction ENDS — no compaction, no wake for words that rode a turn', JSON.stringify({ typed: W.typed, wakes: W.wakes.length })); }
{ const W = await dispatchHeld();
  W.setRefuse('hour-cap'); await liftD(W);
  const e3 = W.ledger.get(W.keyOf());
  ok(!!(W.typed.length === 0 && W.wakes.length === 0 && !!e3 && !!e3.deliveredAt), 'a CAP at the lift ends it as a cap (never owed again)', JSON.stringify({ e3, typed: W.typed.length })); }
{ const RED = copyOf('src/server/worker-dispatch.js', 'const owedHere = spend !== true && spend && spend.held && compactFirst === true;', 'const owedHere = false;', 'the held compaction recorded delivered (today)');
  ok(!!(!RED.err), 'RED CONTROL built: the dispatch keeping no owed record (the release)', RED.err);
  if (!RED.err) { const W = await dispatchHeld(RED); W.setRefuse(null); SG.noteGateFree([HELD]); await tick(); const again = await W.D.dispatch({ from: W.FROM, target: { cid: W.TO, name: 'Worker' }, text: 'the brief', compactFirst: true });
    ok(!!(W.entry && W.entry.deliveredAt && W.typed.length === 0 && again.replay === true && W.typed.length === 0), 'RED (the release): no owed record — the lift asks nothing and a re-dispatch replays «delivered»: the compaction is LOST', JSON.stringify({ entry: W.entry, typed: W.typed.length })); } }

console.log('§0b the guard says its OWN lift: the lock another process kept, taken');
{ const dir = path.join(scratchDir('shl-guard'), 'g1'); fs.mkdirSync(dir, { recursive: true });
  const lockFile = path.join(dir, 'spend-budget.lock');
  fs.writeFileSync(lockFile, JSON.stringify({ pid: 424242, host: 'another-machine.example.invalid', ident: null, at: Date.now() }));   // a keeper only its heartbeat can vouch for (a shared folder): PLACED, no second process
  const G = SG.create({ dataDir: dir, log: () => { }, schedule: () => null, unschedule: () => { } });
  const held = G.snapshot && G.snapshot().ledgerHeldBy;
  const seen = []; const off = SG.onGateFree((x) => seen.push(x.whys.join()));
  const took = G.lockAgain(Date.now() + 10 * 60_000);   // its silence measured by the guard's own first sight, past LOCK_STALE_MS
  const inside = seen.length;
  await waitFor(() => seen.length > 0, 'the lift said by the landing of the write that counts this process\'s turns (B-574d)'); await tick(); off();
  ok(!!(!!held && took === true && inside === 0 && seen.length === 1 && seen[0].includes(HELD) && seen[0].includes('ledger-lock-unwritable')), 'a boot held by another keeper ⇒ the lock taken when it is gone ⇒ the guard says the lock\'s holds lifted, ONCE — after its own call returned, at the landing of its first write', JSON.stringify({ held: !!held, took, inside, seen }));
  G.stop(); }   // a hub has ONE guard: left alive it answers the waits of the scenes after it («that hold stands no more»), whose gate is a stand-in

console.log('§0c (r4410 (b)) a lift site: the ledger READ AGAIN lifts what its hold kept — the real guard, end to end');
{ const dir = path.join(scratchDir('shl-recheck'), 'r1'); fs.mkdirSync(dir, { recursive: true });
  let text = '{ torn';   // PLACED: the guard's read seams answer a torn record, then a whole one — no file race, no clock
  const G = SG.create({ dataDir: dir, log: () => { }, schedule: () => null, unschedule: () => { }, readLedgerSync: () => text, readLedgerAsync: async () => text });
  const R = rig('lift-recheck', { auth: (req) => G.authorize({ reason: req.reason, identity: { key: 'acct', name: 'Work' }, hold: false }) });
  const r = await NOTIFY(R);
  const d = onDisk(R);
  ok(!!(r.parked === true && d.length === 1 && d[0].waitsLift && d[0].waitsLift.why === 'ledger-unreadable'), 'the real guard refuses while its record cannot be read (ledger-unreadable): the wake is parked, kept for THAT hold\'s lift', JSON.stringify({ r: { parked: r.parked, why: r.why }, mark: d[0] && d[0].waitsLift }));
  text = JSON.stringify({ v: 1, seq: 1, budget: SA.emptyBudget(), nudge: {} });
  R.setAnswer(async () => ({ ok: true, phase: 'written', elapsedMs: 7 }));
  const asked = R.authorized.length;
  const read = await alive(G.recheckLedger());
  const inside = R.authorized.length - asked;
  await tick(); for (let i = 0; i < 4; i++) await R.advance(0);
  ok(!!(read === true && inside === 0 && R.authorized.length === asked + 1 && R.posts.length === 1 && R.deliver.retryCount(R.cid) === 0), 'the record reads again (recheckLedger) ⇒ the guard says its lift ⇒ the kept wake asked ONCE, after the guard\'s own call returned — allowed by the real guard, delivered', JSON.stringify({ read, inside, asked: R.authorized.length - asked, posts: R.posts.length, n: R.deliver.retryCount(R.cid) }));
  G.stop(); }

console.log('§0d (r4410 (b)) a lift site: the SETTINGS\' lift — the real guard, end to end');
{ const dir = path.join(scratchDir('shl-settings'), 's1'); fs.mkdirSync(dir, { recursive: true });
  const SETTINGS_HELD = Symbol.for('vibespace.settings-held');
  let hold = { kind: 'unreadable', code: 'EIO', rung: 'said' };   // PLACED: the persistence layer's own hold fact
  const G = SG.create({ dataDir: dir, log: () => { }, schedule: () => null, unschedule: () => { }, serverSetting: (k) => (k === SETTINGS_HELD ? hold : undefined) }), said = [];
  const R = rig('lift-settings', { auth: (req) => { const v = G.authorize({ reason: req.reason, identity: { key: 'acct', name: 'Work' }, hold: false }); said.push(v.ok ? 'allowed' : v.why); return v; } });
  const r = await NOTIFY(R);
  const d = onDisk(R);
  ok(!!(r.parked === true && d[0] && d[0].waitsLift && d[0].waitsLift.why === 'settings-unread'), 'the real guard refuses while the settings are held (settings-unread): the wake is kept for the settings\' lift', JSON.stringify({ why: r.why, mark: d[0] && d[0].waitsLift }));
  R.setAnswer(async () => ({ ok: true, phase: 'written', elapsedMs: 7 }));
  const asked = R.authorized.length;
  SG.noteLimitsWritten(null, { perIdentityHour: 30 });   // a settings write while STILL held
  await tick(); for (let i = 0; i < 4; i++) await R.advance(0);
  ok(!!(R.authorized.length === asked && R.posts.length === 0), 'a settings write while the hold stands lifts nothing');
  hold = null;
  SG.noteLimitsWritten(null, { perIdentityHour: 31 });   // the settings read again: persistence's settingsAgain says the limits moved
  const inside = R.authorized.length - asked;
  await tick(); for (let i = 0; i < 4; i++) await R.advance(0);
  // B-574d (主开发 r16329): no turn was booked while no cap was known, so what the lift asks waits for ONE landing of the ledger that books it
  G.flush(); await tick(); for (let i = 0; i < 4; i++) await R.advance(0);
  ok(!!(inside === 0 && said.join() === 'settings-unread,ledger-unwritten,allowed' && R.posts.length === 1 && R.deliver.retryCount(R.cid) === 0), 'the settings read again ⇒ the guard says the settings\' lift ⇒ the kept wake asked ONCE by it (after the guard\'s own call returned) and once by the landing that books its turn: allowed and delivered', JSON.stringify({ inside, said, posts: R.posts.length }));
  G.stop(); }

console.log('§5 (ii) an automation\'s open the gate could not judge RELEASES its once-grant');
const ENG = require(path.join(REPO, 'src/server/automation-engine.js'));
const VE = require(path.join(REPO, 'src/server/vault-engine.js'));
const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
async function autoWorld(Eng = ENG, bucket = HELD, answer = 'once', onRun = null) {
  const dir = path.join(scratchDir('shl-auto'), Math.random().toString(36).slice(2, 7)); fs.mkdirSync(dir, { recursive: true });
  const vault = VE.create({ dataDir: dir, kdf: { N: 1024, r: 8, p: 1 }, log: { log() { }, warn() { }, error() { } }, idleTimer: false, register: false });
  await vault.setup(['made', 'up', 'scratch', 'phrase'].join(' '), {});
  const clock = Date.UTC(2026, 10, 1, 12, 0);
  const userTodos = new UserTodoManager({ dataDir: dir, expirySweepMs: 3600e3, now: () => clock });
  const ran = [];
  const engine = Eng.create({ dataDir: dir, vault, userTodos, now: () => clock, verbs: { 'conversations.rename': () => { ran.push(1); if (onRun) onRun(dir); return { ok: false, code: 'spend_refused', why: 'spend budget: another VibeSpace process on this data folder (pid 4242 on another-machine.example.invalid) keeps the record of unattended turns', bucket, retryAfter: 0 }; } } });   // the gate's own detail, as production words it
  engine.mint({ name: 'opener', scopes: ['conversations.rename'], by: 'user' });
  const caller = { conversationId: 'conv-1', sessionKey: 'claude:conv-1', name: 'Worker one', live: true, groups: [] };
  const cards = () => (userTodos.snapshot().open || []).filter((i) => i.action && i.action.type === 'automation-ask');
  const p = engine.use({ caller, verb: 'conversations.rename', args: { name: 'x' } });
  await waitFor(() => cards().length > 0, 'the automation ask card filed', 5000);
  if (cards().length) engine.answer(cards()[0].action.askId, { answer });
  const r = await p;
  let filed = null; if (onRun) { try { filed = JSON.parse(fs.readFileSync(path.join(dir, 'automation-keys.json'), 'utf8')).grants; } catch { } try { fs.chmodSync(dir, 0o700); } catch { } }   // the grants as the disk has them; then the folder given back (the scratch sweep)
  const grants = ((engine.list().keys || [])[0] || {}).grants || [];
  return { r, grants, ran, filed };
}
const onceLeft = (W) => W.grants.some((g) => g.mode === 'once' && !g.spentAt);
{ const W = await autoWorld();
  ok(!!(W.r.code === 'spend_refused' && W.r.bucket === HELD && W.ran.length === 1 && onceLeft(W)), 'refused held: the answer names the hold by its code (bucket) and the once-grant is RELEASED (there, unspent)', JSON.stringify({ code: W.r.code, bucket: W.r.bucket, grants: W.grants.map((g) => ({ mode: g.mode, spent: !!g.spentAt })) })); }
{ const W = await autoWorld();
  ok(!!(typeof W.r.why === 'string' && W.r.why.includes(HELD) && !/4242|another-machine/.test(W.r.why)), 'the held 429 names the hold by its code — never another process\'s pid and host (r4410, said)', JSON.stringify(W.r.why)); }
{ const RED = copyOf('src/server/automation-engine.js', "result && result.code === 'spend_refused' && SA.isHeldWhy(result.bucket) ? `${agentSpendWords(", "false ? `${agentSpendWords(", 'the held 429 carrying the gate\'s detail (the release)');
  ok(!!(!RED.err), 'RED CONTROL built: the held 429 carrying the gate\'s own detail', RED.err);
  if (!RED.err) { const W = await autoWorld(RED); ok(!!(/4242/.test(String(W.r.why))), 'RED (the release): the held 429 tells a key holder another process\'s pid and host', JSON.stringify(W.r.why)); } }
{ const W = await autoWorld(ENG, 'hour-cap');
  ok(!!(W.r.code === 'spend_refused' && W.ran.length === 1 && !onceLeft(W)), 'refused by a CAP: the once-grant stays spent (as today)', JSON.stringify(W.grants.map((g) => ({ mode: g.mode, spent: !!g.spentAt })))); }
{ const RED = copyOf('src/server/automation-engine.js', "const heldOnce = held && result && result.ok === false && result.code === 'spend_refused' && SA.isHeldWhy(result.bucket) ? { once: release() } : {};", 'const heldOnce = {};', 'the once-grant kept spent on a held refusal (today)');
  ok(!!(!RED.err), 'RED CONTROL built: the engine keeping a held refusal\'s once-grant spent', RED.err);
  if (!RED.err) { const W = await autoWorld(RED); ok(!!(W.ran.length === 1 && !onceLeft(W)), 'RED (today): a held refusal costs the owner the once-grant'); } }

console.log('§6 (iii) an ended conversation\'s owed wake the gate could not judge is KEPT');
async function endedHeld(Deliver = CD) {
  const R = rig('p6-' + Math.random().toString(36).slice(2, 6), { Deliver });
  const ended = 'dddddddd-0000-4000-8000-0000000000d6';   // no live session, no inbox: an ended conversation
  const W = { R, ended, asked: [], answer: { ok: false, outcome: 'refused', code: 'spend', why: 'the spend gate could not judge', spendWhy: HELD } };
  R.deliver.registerEndedWake(async (cid) => { W.asked.push(cid); return W.answer; });
  W.p = R.deliver.parkEndedWake(ended, { producer: 'test', spendReason: 'job-notification' });
  for (let i = 0; i < 4; i++) await R.advance(0);
  await waitFor(() => W.asked.length >= 1, 'the ended wake\'s probe asked'); await tick();
  W.disk = () => { try { require(path.join(REPO, 'src/store-writer.js')).storeWriter().flushSync([path.join(R.dir, 'msg-retry.json')], { waitedBy: 'a suite reading the retry park' }); } catch { } try { return JSON.parse(fs.readFileSync(path.join(R.dir, 'msg-retry.json'), 'utf8'))[ended] || []; } catch { return []; } };   // B-574d U4: the park is the store writer's store — a reader takes the writer's own synchronous flush of what it still owes first (the file as the last change made it, as before)
  return W;
}
{ const W = await endedHeld();
  await W.R.deliver.whenRetryOnDisk({ timeoutMs: 5000 });   // B-574d U4: the park's move is handed — its landing first
  const d = W.disk(), a = W.R.deliver.endedAnswerOf(W.ended);
  ok(!!(W.p && W.p.parked && W.asked.length === 1 && d.length === 1 && d[0].waitsLift && d[0].waitsLift.why === HELD && a && a.outcome === 'waits' && a.code === 'spend-held'), 'its probe refused held: the owed wake is KEPT (marked), the row says it waits (spend-held) — never ended', JSON.stringify({ p: W.p, asked: W.asked.length, mark: d[0] && d[0].waitsLift, a }));
  W.answer = { ok: true, outcome: 'delivered' };
  await lift(W.R, [HELD]);
  ok(!!(W.asked.length === 2 && !W.disk().length), '…at the lift: asked once more, delivered — the entry ends', JSON.stringify({ asked: W.asked.length, left: W.disk().length })); }
{ const RED = copyOf('src/server/conversation-deliver.js', "        if (r && r.outcome === 'refused' && r.code === 'spend' && SA.hasLift({ why: r.spendWhy, places: r.places })) {", '        if (false) {', 'the ended wake ending on a held refusal (today)');
  ok(!!(!RED.err), 'RED CONTROL built: the ended wake with no held branch', RED.err);
  if (!RED.err) { const W = await endedHeld(RED); ok(!!(W.asked.length === 1 && !W.disk().length), 'RED (today): the held refusal ENDS the owed wake — no wake ever comes'); } }

console.log('§7 (f) many owed wakes at ONE lift ride the pace: asked through its own road, never all at once');
{ const dir = path.join(scratchDir('shl-pace'), 'p7'); fs.mkdirSync(dir, { recursive: true });
  let now = 1_700_000_000_000; const timers = [];
  const clock = { now: () => now, setTimeout: (fn, ms) => { const t = { at: now + ms, fn }; timers.push(t); return t; }, clearTimeout: (t) => { if (t) t.dead = true; } };
  const run = async (ms = 0) => { const until = now + ms; for (let k = 0; k < 40; k++) { const due = timers.filter((t) => !t.dead && !t.fired && t.at <= until).sort((a, b) => a.at - b.at)[0]; if (!due) break; now = Math.max(now, due.at); due.fired = true; await due.fn(); await sweepLanding(D, path.join(dir, 'msg-retry.json'), spellOpenD, { what: 'a lift clock' }); /* r11068 T1 */ await tick(); } now = Math.max(now, until); };
  const posts = [], spendAsks = [], counted = []; let refuse = HELD, allowed = 99;
  const logsD = [], spellOpenD = spellWatch(logsD);   // r10947: its deliverer's words, read for a stamp spell
  const D = CD.create({ dataDir: dir, activeSessions: new Map(), serverSetting: () => undefined,
    peerMsg: { findPeer: (c) => ({ name: 'peer-' + c.slice(0, 4), socketPath: path.join(dir, c.slice(0, 8) + '.sock'), pid: process.pid }), postToPeer: async (p, text) => { posts.push(text); return { ok: true, phase: 'written', elapsedMs: 3 }; }, postChannelEvent: async () => ({ ok: false }) },
    authorizeSpend: (q) => { spendAsks.push(q.cid); return refuse ? { ok: false, why: refuse, detail: refuse, retryAfter: 0 } : { ok: true, identity: { key: 'acct', name: 'Work' }, hold: 'p' + spendAsks.length, reason: q.reason }; },
    noteSpend: (rec) => counted.push(rec.hold), releaseSpend: () => { }, emitPeerCard: () => { }, log: (...a) => logsD.push(a.join(' ')), retryClock: clock });
  D.registerOwedWake('test', { render: (cid) => ({ text: 'a wake for ' + cid.slice(0, 8), kind: 'peer', fromName: 'Tester' }) });
  D.registerWakePacer(() => Object.assign((cid) => (allowed-- > 0 ? true : { retryInMs: 30_000, reason: 'rate floor (stand-in)' }), { refund: () => { } }));
  const N = 6, cids = Array.from({ length: N }, (_, k) => `eeeeeeee-0000-4000-8000-00000000000${k}`);
  for (const c of cids) D.parkOwedWake(c, { producer: 'test', key: 'k', retryInMs: 1000, sender: 'ffffffff-0000-4000-8000-0000000000f0', reason: 'paced' });
  await run(2000);
  await D.whenRetryOnDisk({ timeoutMs: 5000 });   // B-574d U4: the park's move is handed — its landing first
  const marked = cids.filter((c) => { try { const q = JSON.parse(fs.readFileSync(path.join(dir, 'msg-retry.json'), 'utf8'))[c] || []; return q.length === 1 && q[0].waitsLift && q[0].waitsLift.why === HELD; } catch { return false; } });
  ok(!!(marked.length === N && posts.length === 0), `${N} owed wakes asked while the gate is held: every one KEPT for the lift, none posted`, JSON.stringify({ marked: marked.length, posts: posts.length, asks: spendAsks.length }));
  refuse = null; allowed = 1; const asks0 = spendAsks.length;
  SG.noteGateFree([HELD]); await tick(); await run(0);
  ok(!!(posts.length === 1 && counted.length === 1 && spendAsks.length - asks0 === 1), `at ONE lift the ${N} go through the pace's own road: the pace lets ONE go (asked and counted once) and holds the rest — never ${N} turns in one instant`, JSON.stringify({ posts: posts.length, counted: counted.length, spendAsks: spendAsks.length - asks0 }));
  try { require(path.join(REPO, 'src/store-writer.js')).storeWriter().flushSync([path.join(dir, 'msg-retry.json')], { waitedBy: 'a suite reading the retry park' }); } catch { }   // B-574d U4: the park is the store writer's store — the writer's own synchronous flush of what it owes, then the read
  const left = cids.map((c) => { try { return (JSON.parse(fs.readFileSync(path.join(dir, 'msg-retry.json'), 'utf8'))[c] || [])[0] || null; } catch { return null; } }).filter(Boolean);
  ok(!!(left.length === N - 1 && left.every((e) => !e.waitsLift && Number(e.nextAt) > now)), '…the rest are owed to the PACE now (its own wait), no longer to the lift', JSON.stringify(left.map((e) => ({ lift: !!e.waitsLift, inMs: Number(e.nextAt) - now }))));
  try { D.closeRetries(); } catch { } }

console.log('§8 (r4410 MUST 2) the waiting set is BOUNDED: forty held first tries to ONE conversation');
const NOTIFY_K = (R, k) => R.deliver.deliverToConversation(R.cid, `Background Work · nightly finished: row ${k}`, { fromName: 'Background Work · nightly', kind: 'notification', spendReason: 'job-notification', retry: { producer: 'test', meta: { jobId: 'jb-' + k } } });
const rowOf = (t) => { const m = /row (\d+)(?!\d)/.exec(String(t || '')); return m ? Number(m[1]) : null; };
const rows = (a, b) => Array.from({ length: b - a }, (_, i) => a + i).join();
function parkWrites(file) {   // the park file's WRITE REQUESTS, counted at the store writer's own door (dirty) — B-574d U4 / 主开发 r9100 (c): each door that writes the park asks ONCE; a held first try's mark rides its park's own request, never a second (landings would merge them, so they are not what is counted)
  const SWW = require(path.join(REPO, 'src/store-writer.js')).storeWriter();
  const real = SWW.dirty; let n = 0;
  SWW.dirty = function (f, ...a) { if (f === file) n++; return real.call(this, f, ...a); };
  return { n: () => n, off: () => { SWW.dirty = real; } };
}
async function fortyTries(Deliver = CD, refuse = HELD) {
  const R = rig('m2-' + Math.random().toString(36).slice(2, 6), { Deliver });
  R.setRefuse(refuse);   // null: the release's own road — each first try a transient miss (the rig's answer), parked
  const w = parkWrites(path.join(R.dir, 'msg-retry.json')); const answers = [];
  try { for (let k = 0; k < 40; k++) { const r = await NOTIFY_K(R, k); answers.push({ k, parked: r.parked === true, there: !!(r.parked && onDiskRaw(R).some((x) => x.id === r.id)) }); } } finally { w.off(); }   // a park answers «parked» on its own landed write: read raw (the count stays the parks' own)
  await R.deliver.whenRetryOnDisk({ timeoutMs: 5000 });   // B-574d U4: the cap's eviction is handed — its landing before the kept list
  return { R, answers, writes: w.n(), kept: onDisk(R), fell: R.events.filter((e) => e.ev === 'fell'), stash: R.deliver.stashPeek(R.cid).map((x) => rowOf(x.text)).sort((a, b) => a - b) };
}
const CAP = 30;   // conversation-deliver RETRY_CAP (= STASH_CAP)
{ const H = await fortyTries(CD, HELD), T = await fortyTries(CD, null);
  ok(!!(H.kept.length === CAP && H.R.deliver.retryCount(H.R.cid) === CAP && H.kept.every((e) => e.waitsLift && e.waitsLift.why === HELD) && H.kept.map((e) => rowOf(e.text)).join() === rows(10, 40)), `forty held first tries to ONE conversation leave no more than the park's cap (${CAP}) waiting — the newest thirty, each marked for the lift`, JSON.stringify({ kept: H.kept.length, rows: H.kept.map((e) => rowOf(e.text)) }));
  ok(!!(H.fell.length === 10 && H.fell.every((e) => e.extra && e.extra.evicted === true) && H.stash.join() === rows(0, 10)), 'past it the OLDEST waiting falls, as at the release: rows 0–9 fell (evicted), their words in the stash', JSON.stringify({ fell: H.fell.length, stash: H.stash }));
  ok(!!(H.answers.every((a) => a.parked && a.there)), 'every answer «parked» is TRUE when it is given: its entry is on disk at that moment (r4410 (e): never «parked» for an entry that fell at once)', JSON.stringify(H.answers.filter((a) => !(a.parked && a.there)).slice(0, 3)));
  ok(!!(T.kept.length === CAP && T.fell.length === 10 && H.writes <= T.writes), `the writes COUNTED: forty held first tries ask ${H.writes} park-file writes (at the store writer's door), the release's forty parked misses ${T.writes} — the mark rides the write that parks it`, JSON.stringify({ held: H.writes, release: T.writes })); }
{ const RED = copyOfAll('src/server/conversation-deliver.js', [
    ["oldestToGo(waiting()));) {   // B-ef83 unit 1's cure (r4410 MUST 2)", "waiting().find((x) => !aside(x)));) {   // B-ef83 unit 1's cure (r4410 MUST 2)"],
    ["              saidLift([e], v.why);   // the mark rode parkRetry's one write: said, nothing written again", '              waitLift([e], v.why);']], "83fc0f481's road: the lift set unbounded, the mark a second write");
  ok(!!(!RED.err), 'RED CONTROL built: 83fc0f481\'s road (a wake waiting on the lift never the cap\'s victim; its mark a second write)', RED.err);
  if (!RED.err) { const H = await fortyTries(RED, HELD), T = await fortyTries(CD, null);
    ok(!!(H.kept.length === 40 && H.fell.length === 0 && H.writes > T.writes), 'RED (83fc0f481): forty held first tries keep FORTY waiting past the cap of thirty, and ask more park writes than the release\'s forty parks (r9100 (c): counted as requests at the store writer\'s door)', JSON.stringify({ kept: H.kept.length, writes: H.writes, release: T.writes })); } }

console.log('§9 (r4410 MUST 1, law (b)) THE SAME PACE: owed compactions at ONE lift ask the sender\'s OWN pace, before the spend gate');
async function owedMany(Mod, workers, briefs, o = {}) {
  const W = dispatchWorld(Mod, { workers, ...o }); W.pace = paceOf(); W.setRefuse(HELD);
  for (const [k, text] of briefs) await BRIEF(W, k, text, W.pace.mayWake);
  W.owed = W.D._owedCompactions.size;   // in memory (r4473)
  return W;
}
const nine = Array.from({ length: 9 }, (_, k) => [k, 'brief ' + k]);
{ const W = await owedMany(WD, 9, nine);
  ok(!!(W.owed === 9 && W.pace.grants.length === 9 && W.pace.live() === 0 && W.typed.length === 0), 'nine briefs from ONE sender refused held: nine compactions owed; each dispatch\'s pace grant given back (the brief rode free)', JSON.stringify({ owed: W.owed, grants: W.pace.grants.length, live: W.pace.live() }));
  W.setRefuse(null); const asks0 = W.asked.length;
  await liftD(W, 9);
  ok(!!(W.pace.refusals.length === 1 && W.pace.refusals[0].rule === 'sender' && W.asked.length - asks0 === 8 && W.typed.length === 8 && W.wakes.length === 8), 'at ONE lift the sender\'s OWN pace is asked first: it grants eight and refuses the ninth — the spend gate asked eight times, never nine; eight compactions, eight wakes', JSON.stringify({ refusals: W.pace.refusals, spendAsks: W.asked.length - asks0, typed: W.typed.length, wakes: W.wakes.length }));
  ok(!!(W.pace.live() === 8 && W.pace.refunds.length === 9), '…each grant is the reservation its wake spent: eight stamps stand, none given back after a wake', JSON.stringify({ live: W.pace.live(), refunds: W.pace.refunds.length }));
  ok(!!(W.D._owedCompactions.size === 0 && W.entries().length === 9 && W.entries().every((e) => e.deliveredAt && !e.owedCompact) && W.logs.filter((l) => /the wake pace said no/.test(l)).length === 1), '…the refused one ENDS (its brief rides the worker\'s next turn, said), never a retry of ours: nothing is owed after the lift', JSON.stringify({ left: W.D._owedCompactions.size }));
  const asks1 = W.asked.length; SG.noteGateFree([HELD]); await tick();
  ok(!!(W.asked.length === asks1 && W.typed.length === 8), '…a second lift asks nothing'); W.close(); }
{ // …and a pace that names its instant keeps the wake (r18187): the compaction ends, the brief waits in the pace's own park by that instant
  const parks = [], W = await owedMany(WD, 1, [[0, 'the brief']], { wakeWith: (more) => { parks.push(more); return { ok: false, parked: true, retryInMs: 20e3, retryAt: 1790000020000 }; } });
  const slow = () => ({ reason: 'the worker\'s wake floor (stand-in)', rule: 'target-floor', retryInMs: 20e3 }); for (const o of W.D._owedCompactions.values()) o.mayWake = slow;
  W.setRefuse(null); const asks2 = W.asked.length; await liftD(W);
  ok(!!(W.asked.length === asks2 && W.typed.length === 0 && parks.length === 1 && parks[0] && parks[0].pace && parks[0].pace.retryInMs === 20e3 && W.logs.some((l) => /not compacted; its brief waits for the wake pace, and wakes it then/.test(l))), 'a pace that names its instant at the lift: nothing compacted, and the brief is handed to that pace\'s own park, which wakes the worker then', JSON.stringify({ parks, typed: W.typed.length })); W.close(); }
{ const W = await owedMany(WD, 1, [[0, 'brief a'], [0, 'brief b']]);
  W.setRefuse(null); const asks0 = W.asked.length;
  await liftD(W, 1);
  ok(!!(W.owed === 1 && W.asked.length - asks0 === 1 && W.typed.length === 1 && W.wakes.length === 1 && W.wakes[0].r === 'rec-2' && W.pace.refusals.length === 0), 'two owed to ONE worker: the set keeps ONE (the newer brief\'s, r4557) — at the lift one compaction and one wake for the newer brief; the older (posted) rides that turn', JSON.stringify({ owed: W.owed, spendAsks: W.asked.length - asks0, typed: W.typed.length, wake: W.wakes[0] && W.wakes[0].r })); W.close(); }
{ const W = await owedMany(WD, 1, [[0, 'brief c']], { wakeAnswer: { ok: false, reason: 'refused by its own gate' } });
  W.setRefuse(null);
  await liftD(W, 1);
  ok(!!(W.typed.length === 1 && W.wakes.length === 1 && W.pace.live() === 0), 'a grant is given back when nothing is sent: compacted, its wake refused ⇒ the reservation returns', JSON.stringify({ live: W.pace.live(), refunds: W.pace.refunds })); W.close(); }
{ const W = await owedMany(WD, 1, [[0, 'brief d']]);
  W.setRefuse('ledger-unreadable');
  await liftD(W, 1);
  ok(!!(W.typed.length === 0 && W.pace.live() === 0 && W.D._owedCompactions.size === 1), 'held AGAIN at the lift: the pace\'s grant is given back and the compaction stays owed to that hold\'s lift', JSON.stringify({ live: W.pace.live(), owed: W.D._owedCompactions.size })); W.close(); }
{ // B-b189: a hold of ONE pool's link is lifted for that pool alone — a compaction owed to another place is not asked early (an ask at the wrong lift can END it: the pace, a busy worker)
  const LIFTS = [['pool-b'], ['pool-a'], ['pool-c']], placed = async (Mod) => {
    const W = dispatchWorld(Mod); W.place = 'pool-a'; W.setRefuse('payer-unknown'); await BRIEF(W); const out = [];
    for (const at of LIFTS) { if (at[0] === 'pool-a') W.place = 'pool-c'; if (at[0] === 'pool-c') W.setRefuse(null); SG.noteGateFree(['payer-unknown'], Date.now(), at); await tick(); await waitFor(() => W.typed.length === 1 || W.D._owedCompactions.size === 1, 'the lift settled'); await tick(); out.push([at[0], W.asked.length, W.typed.length, [...W.D._owedCompactions.values()].map((o) => o.places).join()].join(':')); }
    W.close(); return out.join(' ');
  };
  const got = await placed(WD), RED = copyOf('src/server/worker-dispatch.js', '      if (!SA.liftCovers(places, o.places)) continue;', '', 'a lift that is heard by every place'), was = RED.err ? RED.err : await placed(RED);
  ok(!!(got === 'pool-b:1:0:pool-a pool-a:2:0:pool-c pool-c:3:1:'), 'BY PLACE: another pool\'s lift asks nothing; its own asks once (held again there by a third place: owed to that one), and that one\'s makes the compaction', got);
  ok(!!(!RED.err && was !== got && /^pool-b:2:/.test(was)), 'RED CONTROL: a dispatch that hears no place asks at another pool\'s lift', String(was)); }
{ const RED = copyOf('src/server/worker-dispatch.js', '    const pace = pacer ? pacer(o.to) : true;', '    const pace = true;', 'the lift asking no pace (83fc0f481)');
  ok(!!(!RED.err), 'RED CONTROL built: the owed compaction asking no pace at the lift', RED.err);
  if (!RED.err) { const W = await owedMany(RED, 9, nine); W.setRefuse(null); await liftD(W, 9);
    ok(!!(W.typed.length === 9 && W.wakes.length === 9 && W.pace.refusals.length === 0), 'RED (83fc0f481): at one lift nine compactions and nine wakes go at once — the sender\'s pace never asked', JSON.stringify({ typed: W.typed.length, wakes: W.wakes.length })); W.close(); } }

{ const W = await owedMany(WD, 1, [[0, 'brief e']], { typing: () => { throw new Error('a made-up typing fault'); } });
  W.setRefuse(null);
  await liftD(W, 1);
  ok(!!(W.typed.length === 0 && W.wakes.length === 0 && W.releases.length === 1 && W.pace.live() === 0 && W.D._owedCompactions.size === 0), 'the typing path THROWS at the lift (the round\'s should): the hold released and the pace grant given back — the frame never left; no wake; the owed compaction ends, said', JSON.stringify({ releases: W.releases.length, live: W.pace.live() })); W.close(); }
console.log('§9b the REAL pacer\'s refund (the groups engine\'s pacerFor over its own store): attempted:true keeps the sender\'s minute, attempted:false returns it');
const paceOfStore = (W) => { const x = W.E.store.pace.live() || {}; return { pairs: x.pairs || {}, senders: x.senders || {} }; };
async function realWakeRefused(Mod = WD) {   // compacted at the lift, its wake refused
  const W = dispatchWorld(Mod, { wakeAnswer: { ok: false, reason: 'refused by its own gate' } }); const P = W.E.eng.pacerFor(W.FROM); W.setRefuse(HELD);
  await BRIEF(W, 0, 'brief r', P);
  W.p0 = paceOfStore(W); W.pair = W.FROM + '|' + W.TO;
  W.setRefuse(null); await liftD(W, 1);
  W.p1 = paceOfStore(W);
  return W;
}
async function realHeldAgain(Mod = WD) {   // held again at the lift
  const W = dispatchWorld(Mod, {}); const P = W.E.eng.pacerFor(W.FROM); W.setRefuse(HELD);
  await BRIEF(W, 0, 'brief s', P);
  W.setRefuse('ledger-unreadable'); await liftD(W, 1);
  W.p1 = paceOfStore(W); W.pair = W.FROM + '|' + W.TO;
  return W;
}
{ const W = await realWakeRefused();
  ok(!!(!(W.pair in W.p0.pairs) && !(W.p0.senders[W.FROM] || []).length), 'the held dispatch\'s grant went back WHOLE (the dispatch\'s attempted:false): no pair stamp, no minute', JSON.stringify(W.p0));
  ok(!!(W.typed.length === 1 && W.wakes.length === 1 && !(W.pair in W.p1.pairs) && (W.p1.senders[W.FROM] || []).length === 1), 'at the lift: compacted, its wake refused ⇒ the real refund (attempted:true) gives the PAIR back and KEEPS the sender\'s minute (one stamp)', JSON.stringify(W.p1)); W.close(); }
{ const W = await realHeldAgain();
  ok(!!(W.typed.length === 0 && !(W.pair in W.p1.pairs) && !(W.p1.senders[W.FROM] || []).length && W.D._owedCompactions.size === 1), 'held AGAIN at the lift: the real refund (attempted:false) gives back the pair AND the minute; still owed to that hold', JSON.stringify(W.p1)); W.close(); }
{ const RED = copyOfAll('src/server/worker-dispatch.js', [
    ['    if (!(woke && woke.ok && !woke.rides)) giveBack({ attempted: true }); else paced = false;', '    if (!(woke && woke.ok && !woke.rides)) giveBack({ attempted: false }); else paced = false;'],
    ['      if (SA.isHeldWhy(v.why)) { giveBack({ attempted: false }); owe(key, { ...o, why: v.why });', '      if (SA.isHeldWhy(v.why)) { giveBack({ attempted: true }); owe(key, { ...o, why: v.why });']], 'the owed road\'s refund flags swapped');
  ok(!!(!RED.err), 'RED CONTROL built (r4557): the owed road\'s two refund flags swapped', RED.err);
  if (!RED.err) { const A = await realWakeRefused(RED), Hh = await realHeldAgain(RED);
    ok(!!((A.p1.senders[A.FROM] || []).length === 0 && (Hh.p1.senders[Hh.FROM] || []).length === 1), 'RED: through the REAL pacer the swapped flags show — a refused wake hands the sender\'s minute back (an unbounded re-ask), a held-again ask keeps a minute nothing spent', JSON.stringify({ wakeRefused: A.p1.senders, heldAgain: Hh.p1.senders })); A.close(); Hh.close(); } }
console.log('§9c (主开发 r4557) THE OWED SET HAS A BOUND OF ITS OWN: one record a worker, and none past its sixty minutes');
{ const W = await owedMany(WD, 1, Array.from({ length: 20 }, (_, k) => [0, 'brief ' + k]));
  const rec = [...W.D._owedCompactions.values()][0] || {};
  ok(!!(W.posts.length === 20 && W.D._owedCompactions.size === 1 && rec.rec && rec.rec.id === 'rec-20' && W.logs.filter((l) => /REPLACED by a newer brief/.test(l)).length === 19), 'COUNTED: twenty held briefs to ONE worker during a hold that does not lift ⇒ the set holds ONE record (the twentieth brief\'s), nineteen replaced, said', JSON.stringify({ size: W.D._owedCompactions.size, rec: rec.rec && rec.rec.id }));
  W.setRefuse(null); await liftD(W, 1);
  ok(!!(W.typed.length === 1 && W.wakes.length === 1 && W.wakes[0].r === 'rec-20'), '…at the lift ONE compaction and ONE wake, for the newest brief', JSON.stringify(W.wakes)); W.close(); }
{ const W = await owedMany(WD, 3, Array.from({ length: 12 }, (_, k) => [k % 3, 'brief ' + k]));
  ok(!!(W.posts.length === 12 && W.D._owedCompactions.size === 3 && new Set([...W.D._owedCompactions.values()].map((o) => o.to)).size === 3), 'COUNTED: twelve held briefs to three workers ⇒ three records, one a worker', JSON.stringify({ size: W.D._owedCompactions.size })); W.close(); }
{ let t = Date.now(); const W = dispatchWorld(WD, { workers: 2, clock: () => t }); W.setRefuse(HELD);
  await BRIEF(W, 0, 'brief old');
  t += 61 * 60_000;   // PLACED: the world's own clock steps past the sixty minutes
  await BRIEF(W, 1, 'brief new');
  const left = [...W.D._owedCompactions.values()];
  ok(!!(left.length === 1 && left[0].to === W.TOs[1] && W.logs.some((l) => /dropped at a later brief.s add/.test(l))), 'COUNTED: a record past its sixty minutes is DROPPED when another is added (no lift needed), said', JSON.stringify({ left: left.map((o) => o.to.slice(-2)) })); W.close(); }
{ const RED = copyOf('src/server/worker-dispatch.js', '  function owe(key, rec) {\n', '  function owe(key, rec) { owedCompactions.set(key, rec); return;\n', 'the owed set with no bound (1779072b8)');
  ok(!!(!RED.err), 'RED CONTROL built: the owed set with no bound of its own', RED.err);
  if (!RED.err) { const W = await owedMany(RED, 1, Array.from({ length: 20 }, (_, k) => [0, 'brief ' + k]));
    ok(!!(W.D._owedCompactions.size === 20), 'RED (1779072b8): twenty held briefs to one worker keep TWENTY records until the stop', JSON.stringify({ size: W.D._owedCompactions.size })); W.close(); } }
console.log('§10 (r4410 (c)) the owed record is honest across the SEND (memory only, 主开发 r4473)');
async function sendHeldWorld(Mod = WD) {
  let open; const gate = new Promise((r) => { open = r; });   // PLACED: the brief's send held open by the test, no clock
  const W = dispatchWorld(Mod, { sendGate: () => gate }); W.setRefuse(HELD);
  W.p = BRIEF(W); W.open = open;
  await waitFor(() => W.sending === 1, 'the brief on its way (its send held open)');
  return W;
}
{ const W = await sendHeldWorld();
  const rec0 = [...W.D._owedCompactions.values()][0] || null;
  ok(!!(W.posts.length === 0 && rec0 && rec0.pending === true && rec0.why === HELD && !W.ledger.get(W.keyOf())), 'the owed RECORD stands BEFORE the awaited send (in memory, pending) — and the ledger holds nothing for the brief until its post, as at the release', JSON.stringify({ pending: rec0 && rec0.pending, entry: W.ledger.get(W.keyOf()) }));
  W.setRefuse(null); SG.noteGateFree([HELD]); await tick();
  ok(!!(W.typed.length === 0 && W.D._owedCompactions.size === 1), 'a lift DURING the send asks nothing yet (no compaction before its brief is posted)');
  W.open(); const r = await W.p;
  await waitFor(() => settledN(W) >= 1, 'the owed compaction asked after the post');
  ok(!!(r.ok && W.posts.length === 1 && W.typed.join() === '/compact' && W.wakes.length === 1 && W.wakes[0].r === 'rec-1' && W.D._owedCompactions.size === 0), '…the lift during the send is KEPT: asked once the brief is posted — compacted, and the wake carries that brief', JSON.stringify({ typed: W.typed, wakes: W.wakes })); W.close(); }
{ const RED = copyOf('src/server/worker-dispatch.js', '      if (o.pending) { o.lifted = true; continue; }', '      if (o.pending) continue;', 'a lift during the send forgotten (83fc0f481: the mark came after the send)');
  ok(!!(!RED.err), 'RED CONTROL built: a lift during the send not kept', RED.err);
  if (!RED.err) { const W = await sendHeldWorld(RED); W.setRefuse(null); SG.noteGateFree([HELD]); await tick(); W.open(); await W.p; await tick();
    ok(!!(W.typed.length === 0 && W.D._owedCompactions.size === 1), 'RED (83fc0f481): the lift that came during the send is lost — the compaction waits for a lift that already passed', JSON.stringify({ typed: W.typed.length, owed: W.D._owedCompactions.size })); W.close(); } }
console.log('§10a (主开发 r4473) THE REAL DISPATCH LEDGER: an owed compaction is MEMORY ONLY — a resend of a held brief is a replay on every road');
async function twoHeld(Mod = WD) {
  const W = dispatchWorld(Mod, { workers: 2 }); W.setRefuse(HELD);
  W.a = await BRIEF(W, 0, 'brief A'); W.b = await BRIEF(W, 1, 'brief B');   // the second's write runs the real ledger's merge and prune
  return W;
}
{ const W = await twoHeld();
  const eA = W.ledger.get(W.keyOf(0, 'brief A')), eB = W.ledger.get(W.keyOf(1, 'brief B'));
  ok(!!(W.posts.length === 2 && eA && eA.deliveredAt && !eA.owedCompact && eB && eB.deliveredAt && W.D._owedCompactions.size === 2), 'two briefs refused held, the second written after the first: the REAL ledger keeps BOTH «delivered» (written as the release writes it, at the post) — no owed mark on disk; the two compactions owed in memory', JSON.stringify({ eA, eB, owed: W.D._owedCompactions.size }));
  const again = await BRIEF(W, 0, 'brief A');
  ok(!!(again.ok && again.replay === true && W.posts.length === 2 && W.typed.length === 0), 'a resend of the FIRST (a lost answer) before the lift is a replay: nothing posted again, nothing compacted', JSON.stringify({ replay: again.replay, posts: W.posts.length }));
  W.setRefuse(null); await liftD(W, 2);
  ok(!!(W.typed.length === 2 && W.wakes.length === 2), '…at the lift each owed compaction is asked once (its record in memory): two compactions, two wakes', JSON.stringify({ typed: W.typed.length, wakes: W.wakes.length }));
  const after = await BRIEF(W, 0, 'brief A');
  ok(!!(after.replay === true && W.posts.length === 2 && W.typed.length === 2), '…a resend after the lift: a replay, nothing asked twice'); W.close(); }
{ const W = await twoHeld();
  W.close(); W.setRefuse(null); W.D = W.make();   // a STOP during the hold: the records in memory go with the process; the ledger stays
  const a2 = await BRIEF(W, 0, 'brief A'), b2 = await BRIEF(W, 1, 'brief B');
  SG.noteGateFree([HELD]); await tick();
  ok(!!(a2.replay === true && b2.replay === true && W.posts.length === 2 && W.typed.length === 0 && W.wakes.length === 0), 'across a STOP during the hold: both resends are replays (nothing posted again); the compaction is lost and each brief rides its worker\'s next turn uncompacted — as at the release', JSON.stringify({ a2: a2.replay, b2: b2.replay, posts: W.posts.length, typed: W.typed.length })); W.close(); }
{ const RED = copyOf('src/server/worker-dispatch.js', '    if (ledger) { try { ledger.set(key, { from, to: cid, deliveredAt: now() }); } catch { } }   // the brief is in the worker\'s group: a retry is a replay\n    // B-ef83 unit 1 (i), 主开发 r4473',
    '    if (ledger) { try { ledger.set(key, owedHere ? { from, to: cid, owedCompact: { why: spend.held, since: now() } } : { from, to: cid, deliveredAt: now() }); } catch { } }\n    // B-ef83 unit 1 (i), 主开发 r4473', '9948c979c: an owed-only mark in the ledger');
  ok(!!(!RED.err), 'RED CONTROL built: 9948c979c\'s write (an owed-only mark, no «delivered»)', RED.err);
  if (!RED.err) { const W = await twoHeld(RED); const gone = !W.ledger.get(W.keyOf(0, 'brief A')); const again = await BRIEF(W, 0, 'brief A');
    ok(!!(gone && again.ok && again.replay !== true && W.posts.length === 3), 'RED (9948c979c): the REAL ledger drops the first brief\'s owed-only mark at the second\'s write — the resend of the first posts it to the worker a SECOND time', JSON.stringify({ gone, replay: again.replay, posts: W.posts.length })); W.close(); } }

console.log('§10b (r4410 (d)) an owed compaction has an AGE: past the park\'s own bound it ends');
async function agedWorld(Mod = WD) {
  let t = Date.now(); const W = await dispatchHeld(Mod, { clock: () => t });
  t += 61 * 60_000;   // PLACED: the world's own clock steps past the bound (sixty minutes from the brief)
  W.setRefuse(null); await liftD(W);
  return W;
}
{ const W = await agedWorld();
  ok(!!(W.typed.length === 0 && W.wakes.length === 0 && W.D._owedCompactions.size === 0 && W.logs.some((l) => /past its bound/.test(l))), 'an owed compaction past sixty minutes from its brief ENDS at the lift (no compaction, no wake for a brief an hour old), said', JSON.stringify({ typed: W.typed.length, log: W.logs.filter((l) => /owed compaction/.test(l)) })); W.close(); }
{ const RED = copyOf('src/server/worker-dispatch.js', '    if (now() - Number(o.since || 0) > OWED_COMPACT_MAX_MS) return end(', '    if (false) return end(', 'an owed compaction with no age (83fc0f481)');
  ok(!!(!RED.err), 'RED CONTROL built: the owed compaction with no age', RED.err);
  if (!RED.err) { const W = await agedWorld(RED); ok(!!(W.typed.length === 1 && W.wakes.length === 1), 'RED (83fc0f481): an hour-old owed compaction is still made and the worker woken', JSON.stringify({ typed: W.typed.length })); W.close(); } }

console.log('§11 (r4410 (b)) a lift site: the LADDER road\'s held branch (an owed wake for a conversation another machine runs)');
async function ladderHeld(Deliver = CD) {
  const dir = path.join(scratchDir('shl-ladder'), Math.random().toString(36).slice(2, 7)); fs.mkdirSync(dir, { recursive: true });
  let now = 1_700_000_000_000; const timers = [];
  const clock = { now: () => now, setTimeout: (fn, ms) => { const t = { at: now + ms, fn }; timers.push(t); return t; }, clearTimeout: (t) => { if (t) t.dead = true; } };
  const run = async (ms = 0) => { const until = now + ms; for (let k = 0; k < 40; k++) { const due = timers.filter((t) => !t.dead && !t.fired && t.at <= until).sort((a, b) => a.at - b.at)[0]; if (!due) break; now = Math.max(now, due.at); due.fired = true; await due.fn(); await sweepLanding(D, path.join(dir, 'msg-retry.json'), spellOpenD, { what: 'a lift clock' }); /* r11068 T1 */ await tick(); } now = Math.max(now, until); };
  const L = { asks: [], events: [], refuse: HELD, cid: 'abababab-0000-4000-8000-0000000000ab' };
  const logsD = [], spellOpenD = spellWatch(logsD);   // r10947: its deliverer's words, read for a stamp spell
  const D = Deliver.create({ dataDir: dir, activeSessions: new Map(), serverSetting: () => undefined,
    getHosts: () => ({ held: () => false, get: (hid) => ({ id: hid, name: 'Made-up machine' }) }), getConvIndex: () => ({ ownerHost: () => 'host-made-up' }),
    peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false, reason: 'no inbox here' }), postChannelEvent: async () => ({ ok: false }) },
    authorizeSpend: (q) => { L.asks.push(q.reason); return L.refuse ? { ok: false, why: L.refuse, detail: L.refuse + ' reached', retryAfter: 0 } : { ok: true, identity: { key: 'acct', name: 'Work' }, hold: 'l' + L.asks.length, reason: q.reason }; },
    noteSpend: () => { }, releaseSpend: () => { }, emitPeerCard: () => { }, log: (...a) => logsD.push(a.join(' ')), retryClock: clock });
  D.onRetry((ev, c, entry, extra) => { L.events.push({ ev, extra }); if (ev === 'fell') return false; });
  D.registerOwedWake('test', { render: (cid) => ({ text: 'a wake for ' + cid.slice(0, 8), kind: 'peer', fromName: 'Tester' }) });
  D.parkOwedWake(L.cid, { producer: 'test', key: 'k', retryInMs: 1000, sender: 'ffffffff-0000-4000-8000-0000000000f0', reason: 'paced' });
  await run(2000);
  L.disk = () => { try { require(path.join(REPO, 'src/store-writer.js')).storeWriter().flushSync([path.join(dir, 'msg-retry.json')], { waitedBy: 'a suite reading the retry park' }); } catch { } try { return JSON.parse(fs.readFileSync(path.join(dir, 'msg-retry.json'), 'utf8'))[L.cid] || []; } catch { return []; } };   // B-574d U4: the writer's flush of the park first
  Object.assign(L, { D, run });
  return L;
}
{ const L = await ladderHeld();
  const d = L.disk();
  ok(!!(L.asks.length === 1 && d.length === 1 && d[0].waitsLift && d[0].waitsLift.why === HELD && !L.events.some((e) => e.ev === 'fell')), 'an owed wake down the LADDER road (no inbox here, its machine another) meets the held gate: KEPT, marked for the lift — never felled as a cap', JSON.stringify({ asks: L.asks.length, mark: d[0] && d[0].waitsLift, evs: L.events.map((e) => e.ev) }));
  L.refuse = 'hour-cap';
  SG.noteGateFree([HELD]); await tick(); await L.run(0);
  ok(!!(L.asks.length === 2 && !L.disk().length && L.events.some((e) => e.ev === 'fell' && e.extra && e.extra.kind === 'spend-cap')), '…at the lift asked ONCE more by the same road; a cap there refuses it as a cap (it falls, never owed again)', JSON.stringify({ asks: L.asks.length, evs: L.events.map((e) => e.ev + ':' + ((e.extra && e.extra.kind) || '')) }));
  try { L.D.closeRetries(); } catch { } }
{ const RED = copyOf('src/server/conversation-deliver.js', "      if (r && r.refused === 'spend' && SA.hasLift(r)) { waitLift(own(shown), r.why, clock.now(), r.places || null); return; }   // B-ef83 unit 1: the gate could not judge — kept, asked at its lift\n", '', 'the ladder road felling a held wake (today)');
  ok(!!(!RED.err), 'RED CONTROL built: the ladder road with no held branch', RED.err);
  if (!RED.err) { const L = await ladderHeld(RED); ok(!!(!L.disk().length && L.events.some((e) => e.ev === 'fell')), 'RED (today): the held refusal FELLS the owed wake down the ladder road — its wake is lost', JSON.stringify(L.events.map((e) => e.ev))); try { L.D.closeRetries(); } catch { } } }

console.log('§12 (B-ef83 unit 2, 主开发 r4606 / r4668) the four the rounds left open');
const { JobManager } = require(path.join(REPO, 'src/jobs.js'));
const JL = await import('../src/lib/jobs-layout.js');
const ZH = (await import('../src/lib/i18n-zh.js')).default, JA = (await import('../src/lib/i18n-ja.js')).default;
const tOf = (T) => (s) => (T[s] !== undefined ? T[s] : s);
// the REAL authorizer's verdict for a ledger another process keeps: its detail names that process's id and its host
const HELD_V = SA.authorizeUnattendedSpend({ reason: 'peer-message', identity: { key: 'acct', name: 'Work' }, state: SA.emptyBudget(), ledger: { held: true, pid: 4242, host: 'another-machine.example.invalid' }, now: Date.now() });
const LEAK = /4242|another-machine/;
/** the REAL job engine notifying its owner through the rig's REAL park; `full`: thirty owed wakes wait there first, their producer turning
 *  held at once (PLACED) — read by parkRetry's own aside, after the room check */
async function jobsHeldTry(Deliver = CD, { full = false, Jobs = JobManager } = {}) {
  const R = rig('u2-' + Math.random().toString(36).slice(2, 6), { Deliver });
  let held = false;
  if (full) {
    R.deliver.registerOwedWake('hold-test', { render: (cid) => ({ text: 'a held wake for ' + cid.slice(0, 8), kind: 'peer', fromName: 'Tester' }), held: () => held });
    for (let k = 0; k < 30; k++) R.deliver.parkOwedWake(R.cid, { producer: 'hold-test', key: 'k' + k, retryInMs: 60_000, sender: 'ffffffff-0000-4000-8000-0000000000f0', reason: 'paced' });
  }
  const waiting0 = R.deliver.retryCount(R.cid);
  held = true;
  R.setRefuse(HELD);
  const jdir = path.join(R.dir, 'jobs'); fs.mkdirSync(jdir, { recursive: true });
  const answers = [];
  const jm = new Jobs({ dataDir: jdir, broadcast() { }, log() { }, notifyUser: () => ({ ok: true }), groupNotifyFor: () => null, notifyGlobal: () => true, peerReachable: () => true,
    deliverToConversation: async (cid, text, opts) => { const r = await R.deliver.deliverToConversation(cid, text, opts); answers.push(r); return r; }, onRetry: (fn) => R.deliver.onRetry(fn), parkEndedWake: (cid, o) => R.deliver.parkEndedWake(cid, o) });
  jm.init(); for (const t of jm._timers || []) clearInterval(t);
  const own = { conversation: { id: R.cid }, sessionId: 's-u2', sessionCreatedAt: 1, groupsSnapshot: [] };
  const cr = jm.create({ kind: 'cron', name: 'nightly-notes', schedule: { everyMs: 3600e3 }, action: { type: 'notify', text: 'post the nightly notes' }, owner: own, access: { view: 'group', control: 'session' } }, { conversationId: R.cid, sessionId: 's-u2', sessionCreatedAt: 1, groups: new Set() });
  const job = cr.job ? jm.jobs.get(cr.job.id) : null;
  if (job) jm._fireCron(job, 'cron');
  await waitFor(() => answers.length >= 1, 'the ladder\'s answer to the job\'s notification');
  await tick();   // the engine's own .then on that answer
  return { R, jm, job, waiting0, answers, err: cr.error || null, line: (job && [...(job.notifyLog || [])].reverse().find((l) => l && l.lane === 'message')) || {} };
}
{ const W = await jobsHeldTry(CD, { full: true });
  ok(!!(W.waiting0 === 30 && W.jm.notifCount(W.R.cid) === 1 && !W.line.parked && /fell at once/.test(String(W.line.reason || '')) && W.line.fell === true && !W.line.heldWhy && W.R.deliver.retryCount(W.R.cid) === 30), '(a) COUNTED: a held first try meets a full park whose thirty wakes turn held inside the park\'s own aside — its entry falls at once and its words are in the stash ONCE (the engine\'s fall took them); the answer says «fell, its words in the stash», never «parked», and the engine stashes nothing more', JSON.stringify({ waiting0: W.waiting0, stashed: W.jm.notifCount(W.R.cid), line: W.line, err: W.err }));
  const en = JL.deliveryReasonWords(W.line, { t: (x) => x }), zh = JL.deliveryReasonWords(W.line, { t: tOf(ZH) }), ja = JL.deliveryReasonWords(W.line, { t: tOf(JA) });
  ok(!!(!/asks? again|asked again|once that clears/i.test(en) && /wait in the stash/.test(en) && zh !== en && ja !== en && !zh.includes('再询问') && !LEAK.test(en)), '(a) r4668 REQUIRED: the fell line\'s words promise NO retry — its words wait in the stash for the next turn, en / zh / ja (the held sentence is only a parked line\'s)', JSON.stringify({ en, zh, ja })); }
{ const RED = copyOf('src/server/conversation-deliver.js', "            return { ok: false, lane: 'message', reason: `fell at once", "            if (false) return { ok: false, lane: 'message', reason: `fell at once", 'the fallen entry answered as a plain refusal (ec95cf642)');
  ok(!!(!RED.err), 'RED CONTROL built: the fallen entry answered as a plain refusal', RED.err);
  if (!RED.err) { const W = await jobsHeldTry(RED, { full: true }); ok(!!(W.jm.notifCount(W.R.cid) === 2), 'RED (ec95cf642): the same scene stashes the words TWICE — the fall\'s copy and the caller\'s', JSON.stringify({ stashed: W.jm.notifCount(W.R.cid) })); } }
{ const W = await autoWorld(ENG, HELD, 'always');
  ok(!!(W.r.code === 'spend_refused' && typeof W.r.why === 'string' && W.r.why.includes(HELD) && !/4242|another-machine/.test(W.r.why) && !/grant is kept/.test(W.r.why)), '(b) THE ONE THAT MATTERS MOST: an ALWAYS-grant key\'s held 429 names the hold — no process id, no host (the words keyed on the held family alone, whatever the grant\'s kind)', JSON.stringify(W.r.why)); }
{ const W1 = await autoWorld(ENG, HELD, 'once');
  ok(!!(onceLeft(W1) && /and the grant is kept/.test(String(W1.r.why))), '(b) r4668 small: «and the grant is kept» only when the once-grant was truly released (the release answered released), never when it stays spent', JSON.stringify(W1.r.why)); }
{ const W2 = dispatchWorld(WD); W2.setRefuse(HELD); W2.setDetail(HELD_V.detail);
  const r = await BRIEF(W2, 0, 'a brief during the hold');
  ok(!!(LEAK.test(HELD_V.detail) && HELD_V.why === HELD && r.ok && !LEAK.test(JSON.stringify(r)) && String(r.record && r.record.why).includes(HELD)), '(b) r4668 MUST, the DISPATCH road: the real authorizer\'s held detail names another process\'s id and host — the dispatch answer, its record\'s why and its wake reason carry the code only', JSON.stringify({ why: r.record && r.record.why, wake: r.record && r.record.wake }));
  W2.close(); }
{ const RED = copyOf('src/server/worker-dispatch.js', "detail: agentSpendWords(v) || 'refused', ", "detail: v.detail || v.why || 'refused', ", 'the dispatch keeping the gate\'s detail (ec95cf642)');   // stale-pins: kept (the mutant's text IS ec95cf642's line)
  ok(!!(!RED.err), 'RED CONTROL built: the dispatch keeping the gate\'s detail', RED.err);
  if (!RED.err) { const W2 = dispatchWorld(RED); W2.setRefuse(HELD); W2.setDetail(HELD_V.detail); const r = await BRIEF(W2, 0, 'a brief during the hold'); ok(!!(LEAK.test(JSON.stringify(r))), 'RED (ec95cf642): the dispatch record tells the coordinating agent another process\'s id and host', JSON.stringify(r.record && r.record.why)); W2.close(); } }
async function deliverHeldRoad(Deliver = CD) {
  const R = rig('u2b-' + Math.random().toString(36).slice(2, 6), { Deliver, auth: () => HELD_V });   // the REAL authorizer's held verdict
  const plain = await R.deliver.deliverToConversation(R.cid, 'a peer\'s words during the hold', { kind: 'peer', spendReason: 'peer-message', fromName: 'Another agent' });
  const parked = await NOTIFY(R);
  return { R, plain, parked, attempt: ((onDisk(R)[0] || {}).attempts || [])[0] || {} };
}
{ const W = await deliverHeldRoad();
  ok(!!(W.plain.refused === 'spend' && W.plain.why === HELD && !LEAK.test(String(W.plain.reason)) && String(W.plain.reason).includes(HELD) && W.parked.parked === true && !LEAK.test(String(W.attempt.reason)) && !LEAK.test(String(W.parked.reason))), '(b) r4668 MUST, the DELIVER road: a plain send\'s held refusal (answered to the sending agent) and a parked first try\'s attempt carry the code only — no process id, no host', JSON.stringify({ plain: W.plain.reason, attempt: W.attempt.reason })); }
{ const RED = copyOf('src/server/conversation-deliver.js', "const no = { ok: false, reason: `spend budget: ${agentSpendWords(v)}`, refused: 'spend',", "const no = { ok: false, reason: `spend budget: ${v.detail || v.why}`, refused: 'spend',", 'the plain refusal saying the gate\'s detail (ec95cf642)');   // stale-pins: kept (the RED's text IS 089a6fe3f's line)
  ok(!!(!RED.err), 'RED CONTROL built: the plain refusal saying the gate\'s detail', RED.err);
  if (!RED.err) { const W = await deliverHeldRoad(RED); ok(!!(LEAK.test(String(W.plain.reason))), 'RED (ec95cf642): the plain send\'s held refusal tells the sending agent another process\'s id and host', JSON.stringify(W.plain.reason)); } }
{ const RED = copyOf('src/server/automation-engine.js', "result && result.code === 'spend_refused' && SA.isHeldWhy(result.bucket) ? `${agentSpendWords(", "'once' in heldOnce ? `${agentSpendWords(", 'the once-only scrub (ec95cf642)');   // stale-pins: kept (the mutant's text IS ec95cf642's line)
  ok(!!(!RED.err), 'RED CONTROL built: the once-only scrub', RED.err);
  if (!RED.err) { const W = await autoWorld(RED, HELD, 'always'); ok(!!(/4242/.test(String(W.r.why))), 'RED (ec95cf642): with the once-only scrub an always-grant key\'s held 429 tells another process\'s pid and host', JSON.stringify(W.r.why)); } }
{ const KEY = 'Not woken yet — VibeSpace could not judge its spending limits just now; it asks again once that clears';
  const W = await jobsHeldTry(CD, { full: false });
  const en = JL.deliveryReasonWords(W.line, { t: (s) => s }), zh = JL.deliveryReasonWords(W.line, { t: tOf(ZH) }), ja = JL.deliveryReasonWords(W.line, { t: tOf(JA) });
  ok(!!(W.line.parked === true && W.line.heldWhy === HELD && String(W.line.reason).includes(HELD) && en === KEY && typeof ZH[KEY] === 'string' && zh === ZH[KEY] && typeof JA[KEY] === 'string' && ja === JA[KEY] && !en.includes(HELD)), '(c) the Delivery log\'s held line reads a PERSON\'s words, en / zh / ja, keyed on the verdict\'s reason (heldWhy); the agent-facing reason keeps its code', JSON.stringify({ line: W.line, en, zh, ja }));
  ok(!!(JL.deliveryReasonWords({ reason: 'timeout' }, { t: (s) => s }) === 'timeout' && JL.deliveryReasonWords({ reason: 'not running' }, {}) === 'not running' && JL.deliveryReasonWords({ reason: 'x', heldWhy: HELD }, { t: (s) => s }) === 'x'), '…a line that is not held reads its own reason, as before — and a held code on a line that is NOT parked says nothing of a retry');
  W.R.setRefuse(null);   // the hold lifts; the park asks the entry again, and the rig's post misses (a transient timeout): a later attempt
  await lift(W.R, [HELD]);
  await waitFor(() => W.line.retries >= 1 || W.line.heldWhy === undefined, 'the later attempt\'s rewrite of the parked line');
  ok(!!(W.line.parked === true && W.line.heldWhy === undefined && JL.deliveryReasonWords(W.line, { t: (s) => s }) === String(W.line.reason) && !/could not judge its spending limits/.test(JL.deliveryReasonWords(W.line, { t: (s) => s }))), '(c) r4668 small: a parked line DROPS its held code when a later attempt\'s reason is not a held one — the row then reads that reason, never the stale held sentence', JSON.stringify({ line: W.line }));
  W.R.setRefuse(HELD);   // r4696 should: the hold comes back — the next attempt meets it, and the park's own 'held' event marks the line held AGAIN
  for (let i = 0; i < 6 && W.line.heldWhy !== HELD; i++) await W.R.advance(5 * 60_000);
  ok(!!(W.line.heldWhy === HELD && JL.deliveryReasonWords(W.line, { t: (s) => s }) === KEY), '(c) r4696 should: a later held attempt marks the parked line held again — the row reads the held sentence again', JSON.stringify({ line: W.line }));
  W.R.setRefuse(null); W.R.setAnswer(async () => ({ ok: true, phase: 'written', elapsedMs: 5 }));
  await lift(W.R, [HELD]);
  await waitFor(() => W.line.heldWhy === undefined, 'the delivered entry\'s parked line losing its held code');
  ok(!!(W.line.heldWhy === undefined && (W.job.notifyLog || []).some((l) => l && l.ok === true)), '(c) r4696 should: once DELIVERED the parked line loses its held code (its ✓ row follows) — no stale «asks again» left', JSON.stringify({ line: W.line }));
  const PANEL = fs.readFileSync(path.join(REPO, 'src/lib/jobs-panel.js'), 'utf8');
  ok(!!(PANEL.includes("${e.reason || e.heldWhy ? ' — ' + deliveryReasonWords(e, { t }) : ''}")), '…and the panel\'s Delivery-log row renders through it (its one wiring)');
  const RED = copyOf('src/jobs.js', "...(r.waitsLift === true && r.why ? { heldWhy: String(r.why) } : {}), phase: r.phase || null,", 'phase: r.phase || null,', 'the journal line with no held code (ec95cf642)');
  ok(!!(!RED.err), 'RED CONTROL built: the parked journal line with no held code', RED.err);
  if (!RED.err) { const Wr = await jobsHeldTry(CD, { full: false, Jobs: RED.JobManager }); const raw = JL.deliveryReasonWords(Wr.line, { t: tOf(ZH) });
    ok(!!(raw.includes(HELD) && raw === String(Wr.line.reason)), 'RED (ec95cf642): with no held code on the line, a person reads the raw English reason and its code', JSON.stringify(raw)); } }
{ const W = await dispatchHeld();
  const again = await BRIEF(W);
  const words = String((again.record && again.record.wake && again.record.wake.reason) || '');
  ok(!!(again.replay === true && /its compaction is owed to the lift of the hold \(ledger-held-elsewhere\)/.test(words)), '(d) while a compaction is owed in memory, the replay record says so (not only «delivered N s ago»)', JSON.stringify(words));
  W.setRefuse(null); await liftD(W);
  const after = await BRIEF(W); const w2 = String((after.record && after.record.wake && after.record.wake.reason) || '');
  ok(!!(after.replay === true && !/owed/.test(w2) && /delivered \d+ s ago by the earlier attempt/.test(w2)), '…once the lift asked it, the replay says only «delivered»', JSON.stringify(w2)); W.close(); }
{ const W = await owedMany(WD, 1, [[0, 'brief a'], [0, 'brief b']]);   // one record a worker: brief b's replaced brief a's
  const ra = await BRIEF(W, 0, 'brief a'), rb = await BRIEF(W, 0, 'brief b');
  const wa = String(ra.record.wake.reason), wb = String(rb.record.wake.reason);
  ok(!!(ra.replay && rb.replay && /a compaction of this worker is owed/.test(wa) && !/its compaction is owed/.test(wa) && /its compaction is owed/.test(wb)), '(d) r4668 small: the replay\'s owed words are matched by THIS brief\'s key — its own record says «its compaction», another brief\'s for the same worker says «a compaction of this worker»', JSON.stringify({ wa, wb })); W.close(); }
{ const RED = copyOfAll('src/server/worker-dispatch.js', [['      const owedMine = ownOwed && !ownOwed.pending ? ownOwed : null;', '      const owedMine = null;'], ['      const owedWorker = owedMine ? null : ([...owedCompactions.values()].find((o) => o && o.to === cid && !o.pending) || null);', '      const owedWorker = null;']], 'the replay record silent on an owed compaction (ec95cf642)');
  ok(!!(!RED.err), 'RED CONTROL built: the replay record silent on an owed compaction', RED.err);
  if (!RED.err) { const W = await dispatchHeld(RED); const again = await BRIEF(W); ok(!!(again.replay === true && !/owed/.test(String(again.record.wake.reason))), 'RED (ec95cf642): the replay record says only «delivered» while the compaction is owed', JSON.stringify(again.record.wake.reason)); W.close(); } }

console.log('§12b (主开发 r4696 / r4705) THE ONE DOOR: a spend verdict\'s words for any caller that is not a person (src/spend-words.js)');
const SW = require(path.join(REPO, 'src/spend-words.js'));
{ const NEXT = 'picture-next', OPEN = 'overage-unproven', REST = SA.HELD_WHYS.filter((w) => w !== 'payer-unknown' && w !== NEXT && w !== OPEN && !SA.isHoldWhy(w)), busySaid = SW.agentSpendWords({ ok: false, why: 'team-busy', detail: SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: { key: 'acct', name: 'Work' }, state: SA.emptyBudget(), teamBusy: { n: 2, works: 2, where: 'its team', ahead: 1 } }).detail }), notRead = SW.agentSpendWords({ ok: false, why: 'hold-unread', detail: HELD_V.detail }), onHoldSaid = SW.agentSpendWords({ ok: false, why: 'on-hold', detail: HELD_V.detail }), open = SW.agentSpendWords({ ok: false, why: OPEN, detail: HELD_V.detail }), next = SW.agentSpendWords({ ok: false, why: NEXT, detail: HELD_V.detail }), held = REST.map((w) => SW.agentSpendWords({ ok: false, why: w, detail: HELD_V.detail })), pays = SW.agentSpendWords({ ok: false, why: 'payer-unknown', detail: HELD_V.detail });
  ok(!!(REST.length === 7 && /^who is on hold cannot be read right now, .* \(hold-unread\)$/.test(notRead) && !LEAK.test(notRead) && /is on hold in its team: .* \(on-hold\)$/.test(onHoldSaid) && !LEAK.test(onHoldSaid) && /^2 of its team are at work, and 2 at once .* with 1 before it, .* \(team-busy\)$/.test(busySaid) && !LEAK.test(busySaid) && /^its team has used what it may use a day, 5% .* \(team-day\)$/.test(SW.agentSpendWords({ ok: false, why: 'team-day', detail: SA.authorizeUnattendedSpend({ reason: 'job-notification', identity: { key: 'acct', name: 'Work' }, state: SA.emptyBudget(), teamDay: { n: 5, used: 5.2, until: 1, where: 'its team' } }).detail })) && /cannot be told right now \(payer-unknown\)$/.test(pays) && !LEAK.test(pays) && /one at a time on one account, and another one is out on it \(picture-next\)$/.test(next) && !LEAK.test(next) && /one at a time on this account until its program has said whether paid overage is in use \(overage-unproven\)$/.test(open) && !LEAK.test(open) && held.every((t, i) => t === `the spend gate could not judge (${REST[i]})`) && !held.some((t) => LEAK.test(t))), 'the door: each of the seven held reasons gives «the spend gate could not judge (CODE)» — the code and the family, nothing else (no id, no host); seven say themselves: that it is on hold, or that nobody can read whether it is, that its team is at work to its number or has used its day, which account pays cannot be told, another turn is out on the account, and that account is not proven yet (each its code, no pool, no error of the disk)', JSON.stringify({ held, pays, next, open }));
  const capV = { ok: false, why: 'hour-cap', detail: 'Work has 30 unattended turns this hour' };
  ok(!!(SW.agentSpendWords(capV) === capV.detail && SW.agentSpendWords(null) === null && SW.agentSpendWords({ why: 'x' }) === 'x'), 'the door: any other verdict keeps its detail, as before; no verdict, no words'); }
// THE FOURTH ROAD: an ended conversation's wake, started through the REAL resume line and the REAL delivery-wake start, probes the gate
// with the REAL authorizer's held verdict — the answer a key's joined conversations.resume reads carries the code only
const DWO = require(path.join(REPO, 'src/server/delivery-wake.js'));
const RL = require(path.join(REPO, 'src/server/resume-line.js'));
async function fourthRoad(Mod = DWO) {
  const line = RL.createResumeLine({ start: (e) => (e.payload && typeof e.payload.run === 'function' ? e.payload.run(e) : { ok: false, why: 'no start' }), log: () => { } });
  const T = Date.UTC(2026, 10, 1, 12, 0);
  const orch = Mod.create({ resumeLine: line, getStashHandover: () => ({}), now: () => T,
    seams: { keyOf: (cid) => ({ sessionKey: 'claude:' + cid }),
      factsOf: async () => ({ goal: 'none', timerMark: null, queue: 0, mode: 'chat', cwd: '/w', hostId: null, kept: true, stopReason: 'dead-socket-at-boot', stoppedAt: T - 60e3, endedBy: null, accountId: 'acct-1' }),
      heldAccountOf: () => null, configAccountOf: () => null, dropKept: async () => false, isArchived: () => false, rowOf: () => ({ headless: true, resumeContinues: 'goal' }),
      reopen: async () => ({ ok: false, why: 'never reached' }), noteResumed: () => { }, markPosting: () => { }, inboxOf: () => ({}), noteLateWake: () => { } },
    spendGuard: { authorize: () => HELD_V },   // the REAL authorizer's verdict for a ledger another process keeps
    identityOf: () => ({ key: 'slot-1', name: 'Personal' }), quotaVerdictFor: () => ({ usable: true }), usageCacheKeyFor: () => 'k-1', jobGrantOf: () => ({ granted: false, by: null }), sleep: () => Promise.resolve(), log: () => { } });
  return orch.onEndedWake('eeee1111-0000-4000-8000-00000000c0de', { producer: 'jobs', spendReason: 'job-notification', metas: [] });
}
{ const r = await fourthRoad();
  ok(!!(r && r.outcome === 'refused' && r.code === 'spend' && r.spendWhy === HELD && String(r.why).includes(HELD) && !LEAK.test(JSON.stringify(r))), '(b) r4696 THE FOURTH ROAD: an ended wake\'s start meets the held gate — its answer (what a key\'s joined conversations.resume reads) carries the code only: no process id, no host', JSON.stringify(r)); }
{ const RED = copyOf('src/server/delivery-wake.js', '{ ok: false, reason: agentSpendWords(v), spendWhy:', '{ ok: false, reason: (v && (v.detail || v.why)) || null, spendWhy:', 'the ended wake\'s probe saying the gate\'s detail (089a6fe3f)');   // stale-pins: kept (the RED's text IS 089a6fe3f's line)
  ok(!!(!RED.err), 'RED CONTROL built: the ended wake\'s probe saying the gate\'s detail', RED.err);
  if (!RED.err) { const r = await fourthRoad(RED); ok(!!(LEAK.test(String(r && r.why))), 'RED (089a6fe3f): the fourth road tells a key holder another process\'s id and host', JSON.stringify(r && r.why)); } }
{ const RED = copyOf('src/server/conversation-deliver.js', "attempt: { at, reason: agentSpendWords(v), phase: 'spend',", "attempt: { at, reason: `spend gate held: ${v.detail || v.why}`, phase: 'spend',", 'the parked attempt saying the gate\'s detail (3f60456cd)');
  ok(!!(!RED.err), 'RED CONTROL built: the parked first try\'s attempt saying the gate\'s detail', RED.err);
  if (!RED.err) { const W = await deliverHeldRoad(RED); ok(!!(LEAK.test(String(W.attempt.reason))), 'RED (3f60456cd): the parked first try\'s attempt reason tells a job\'s Delivery log another process\'s id and host', JSON.stringify(W.attempt.reason)); } }
// THE CENSUS: in every source file that asks the gate, a read of a spend verdict's detail is the door's own or a NAMED allowlist row
// (a person's page or the journal) — a new road beside the door is red. ITS REACH (主开发 r4744, line 1053's follow): it walks src/
// AND the root's .js (server.js asks the gate itself), any `.authorize(` asks, and in an asking file it reads EVERY `detail` read — on
// any name, through an optional chain (`?.detail`), by brackets (`['detail']`), or destructured (`const { detail } = x`). A read is
// green only on a NAMED verdict line (ALLOW) or on an object NAMED as no verdict at all (NOT_VERDICT, each with its why): a read on a
// new name is red until it is one or the other. (A whole verdict handed out by a spread or a json(v) is not read here.)
const GATE_ASK = /\bauthorizeSpend\s*\(|\.authorize\s*\(/;
const OBJ = '(?:[\\w$]+|\\))(?:\\??\\.[\\w$]+|\\[[^\\]]*\\])*';
const READS = [new RegExp(`(${OBJ})\\??\\.detail\\b`, 'g'), new RegExp(`(${OBJ})\\[\\s*['"\`]detail['"\`]\\s*\\]`, 'g')];
const DESTRUCT = /\b(?:const|let|var)\s*\{([^}]*)\}\s*=\s*([^;,)]+)/g;
const readsOf = (l) => {
  if (!l.includes('detail')) return [];   // most lines name no detail at all: no pattern is asked of them
  const objs = [];
  for (const re of READS) for (const m of l.matchAll(re)) objs.push(m[1]);
  for (const m of l.matchAll(DESTRUCT)) if (/\bdetail\b/.test(m[1])) { const h = new RegExp(`^${OBJ}`).exec(m[2].trim()); objs.push(h ? h[0] : m[2].trim()); }
  return objs;
};
const DOOR_FILES = new Set(['src/spend-words.js', 'src/spend-authorizer.js', 'src/server/spend-guard.js']);
const ALLOW = [   // [file, a substring unique to its line, audience, why]
  ['src/server/auto-resume.js', 'detail: (v && v.detail) || null', 'person', 'the bulk resume page a person reads (routes/bulk-resume)'],
  ['src/server/usage-pool-engine.js', 'reset credit refused for ${session._webuiId}', 'person', 'a person\'s reset-credit press (its error at the press; a bearer is refused 403)'],
  ['src/server/usage-pool-engine.js', 'reset credit refused for the helper on', 'person', 'the reset credit\'s helper, at a person\'s press'],
  ['src/server/usage-pool-engine.js', 'error: hw.why ? `${hw.why}${hw.detail ?', 'person', 'the helper\'s error answered to the person\'s press'],
  ['src/server/usage-pool-engine.js', 'error: wr.why ? `${wr.why}${wr.detail ?', 'person', 'the reset credit\'s error answered to the person\'s press'],
  ['src/server/usage-pool-engine.js', '${wr.detail ? ` — ${String(wr.detail)', 'person', 'the wall card in the person\'s own window'],
];
// objects in an asking file whose `detail` is NO spend verdict's (each named with its why; a row nothing reads is stale, red)
const NOT_VERDICT = [   // [file, the object read, why]
  ['src/agent-routes.js', 'b', 'a backlog item answered to its own agent (taskItemAnswer)'],
  ['src/agent-routes.js', 'p', 'a progress entry answered to its own agent (taskEntryAnswer)'],
  ['src/agent-routes.js', 'req.body', 'a task verb\'s own request body'],
  ['src/agent-routes.js', 'kept', 'the progress entry a task verb kept'],
  ['src/agent-routes.js', 'BACKLOG_CAPS', 'the backlog\'s size caps'],
  ['src/agent-routes.js', 'backlog[r]', 'the backlog row a verb edits'],
  ['src/agent-routes.js', 'acted', 'the backlog row a verb acted on'],
  ['src/server/usage-pool-engine.js', 'w', 'a held notice\'s own words (heldNoticeWords)'],
  ['src/server/usage-pool-engine.js', 'out', 'a reading attribution\'s own answer, written'],
  ['src/server/usage-pool-engine.js', 'x', 'a For-you item being redrawn'],
];
const srcFiles = () => {
  const out = new Map();
  const walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const rel = d + '/' + e.name; if (e.isDirectory()) walk(rel); else if (e.name.endsWith('.js')) out.set(rel, fs.readFileSync(path.join(REPO, rel), 'utf8')); } };
  walk('src');
  for (const e of fs.readdirSync(REPO, { withFileTypes: true })) if (e.isFile() && e.name.endsWith('.js')) out.set(e.name, fs.readFileSync(path.join(REPO, e.name), 'utf8'));   // the root: server.js asks the gate itself
  return out;
};
// a file's «does it ask the gate» is read ONCE from the tree's own text; a plant's copy (another string) is asked again
let BASE = null, BASE_ASK = null;
const asks = (rel, text) => (BASE && BASE.get(rel) === text ? BASE_ASK.has(rel) : GATE_ASK.test(text));
function census(files) {
  const found = [], used = new Map(ALLOW.map((a, i) => [i, 0])), plain = new Map(NOT_VERDICT.map((a, i) => [i, 0]));
  for (const [rel, text] of files) {
    if (DOOR_FILES.has(rel) || !asks(rel, text)) continue;
    text.split('\n').forEach((l, i) => {
      const objs = readsOf(l);
      if (!objs.length) return;
      const k = ALLOW.findIndex(([f, sub]) => f === rel && l.includes(sub));
      if (k >= 0) { used.set(k, used.get(k) + 1); return; }
      for (const o of objs) { const q = NOT_VERDICT.findIndex(([f, obj]) => f === rel && obj === o); if (q < 0) found.push(`${rel}:${i + 1} (${o})`); else plain.set(q, plain.get(q) + 1); }
    });
  }
  return { found, stale: [...[...used].filter(([, n]) => n !== 1).map(([k]) => ALLOW[k][0] + ' «' + ALLOW[k][1] + '»'), ...[...plain].filter(([, n]) => n < 1).map(([k]) => NOT_VERDICT[k][0] + ' «' + NOT_VERDICT[k][1] + '» read nowhere')] };
}
{ const files = srcFiles();
  BASE = files; BASE_ASK = new Set([...files].filter(([, t]) => GATE_ASK.test(t)).map(([r]) => r));
  const c = census(files);
  const askers = [...BASE_ASK].filter((f) => !DOOR_FILES.has(f));
  ok(!!(c.found.length === 0 && c.stale.length === 0 && askers.length >= 9 && askers.includes('server.js')), `THE CENSUS: in the ${askers.length} source files that ask the gate (server.js among them), every read of a detail field is on one of the ${ALLOW.length} named verdict lines (person ${ALLOW.filter((a) => a[2] === 'person').length}, journal ${ALLOW.filter((a) => a[2] === 'journal').length}), each matched once, or on one of the ${NOT_VERDICT.length} objects named as no verdict`, JSON.stringify({ ...c, askers }));
  const planted = new Map(files); planted.set('src/server/worker-dispatch.js', files.get('src/server/worker-dispatch.js') + '\nconst leak = (v) => ({ why: v.detail });\n');
  ok(!!(census(planted).found.length === 1), 'THE CENSUS RED: a road beside the door — a planted read of a verdict\'s detail in a copy of one file\'s text — is red', JSON.stringify(census(planted).found));
  const newFile = new Map(files); newFile.set('src/server/made-up-road.js', "const v = authorizeSpend({ reason: 'peer-message' });\nanswer({ reason: v.detail });\n");
  ok(!!(census(newFile).found.length === 1 && census(newFile).found[0].startsWith('src/server/made-up-road.js')), 'THE CENSUS RED: a NEW file that asks the gate and reads the detail is red', JSON.stringify(census(newFile).found));
  // ITS REACH (r4744): each shape the census once missed is red when planted — another name, an optional chain, brackets, a
  // destructured detail, an asker no `spendGuard.` names, and a read in the root's server.js
  const plant = (rel, line) => { const m = new Map(files); m.set(rel, (files.get(rel) || '') + '\n' + line + '\n'); return census(m).found; };
  const shapes = [
    ['another name', 'src/server/worker-dispatch.js', 'const res = authorizeSpend(q); say(res.detail);'],
    ['an optional chain', 'src/server/worker-dispatch.js', 'say(v?.detail);'],
    ['brackets', 'src/server/worker-dispatch.js', "say(v['detail']);"],
    ['a destructured detail', 'src/server/worker-dispatch.js', 'const { why, detail } = v;'],
    ['an asker by another handle', 'src/server/made-up-asker.js', 'const sg = getSpendGuard(); const a = sg.authorize(q); say(a.detail);'],
    ['the root server.js', 'server.js', 'app.get(\'/x\', (req, res) => res.json({ error: verdictOf(req).detail }));'],
  ];
  const caught = shapes.map(([n, rel, line]) => [n, plant(rel, line).length]);
  ok(!!caught.every(([, n]) => n === 1), `THE CENSUS's REACH (r4744): each of ${shapes.length} planted shapes is red — ${caught.map(([n, k]) => `${n} ${k}`).join(', ')}`, JSON.stringify(caught)); }
console.log('§12c (主开发 r4859) the owed compaction\'s refused spend: its journal line names the verdict\'s CODE, never its detail (a cap\'s begins with an account\'s name)');
const CAP_DETAIL = 'Made-up account has started 30 unattended turns this hour (cap 30)';
const capAtLift = async (Mod) => { const W = await dispatchHeld(Mod); W.setRefuse('hour-cap'); W.setDetail(CAP_DETAIL); await liftD(W); const line = W.logs.find((l) => /the spend ceiling refused the compaction/.test(l)) || ''; const out = { line, typed: W.typed.length, wakes: W.wakes.length }; W.close(); return out; };
{ const r = await capAtLift(WD);
  ok(!!(r.line.includes('(hour-cap)') && !r.line.includes('Made-up account') && r.typed === 0 && r.wakes === 0), '(r4859) an owed compaction an hour cap refuses at the lift ends with a journal line naming the CODE (hour-cap), never the detail (no account\'s name); nothing typed, nobody woken', JSON.stringify(r)); }
{ const RED = copyOf('src/server/worker-dispatch.js', 'refused the compaction (${v.why})`);', 'refused the compaction (${v.detail || v.why})`);', 'the refused-spend line saying the detail (c58d72871)');   // stale-pins: kept (the RED's text IS c58d72871's line)
  ok(!!(!RED.err), 'RED CONTROL built: the refused-spend journal line saying the verdict\'s detail', RED.err);
  if (!RED.err) { const r = await capAtLift(RED); ok(!!(r.line.includes('Made-up account')), 'RED (c58d72871): the journal line names the account (the cap detail\'s head)', JSON.stringify(r.line)); } }
if (typeof process.getuid === 'function' && process.getuid() === 0) console.log('  ⊘ SKIP (b) r4696 should: the once-grant that stays spent — this process runs as root, and a folder\'s mode refuses no write of root\'s (the leg would read a correct product red)');
else { const shut = (dir) => { const f = path.join(dir, 'grants.json'), w = require(path.join(REPO, 'src/store-writer.js')).storeWriter(); if (w.pending(f)) w.flushSync([f], { waitedBy: 'a suite: the grant is given, then the folder is shut' }); fs.chmodSync(dir, 0o500); }, told = (W) => ({ code: W.r.code, kept: /grant is kept/.test(String(W.r.why)), named: String(W.r.why).includes(HELD), usable: onceLeft(W), onDisk: (W.filed || []).map((g) => `${g.mode} ${g.spentAt ? 'spent' : 'unspent'}`).join() });   // the folder refuses the list as the grant is given back
  const W = told(await autoWorld(ENG, HELD, 'once', shut)), RED = copyOf('src/server/automation-engine.js', "const kept = heldOnce.once === 'released' && !(await notOnDisk());", "const kept = heldOnce.once === 'released';", 'a grant told «kept» from memory');
  ok(!!(W.code === 'spend_refused' && !W.kept && W.named && W.usable && W.onDisk === 'once spent'), '(b) r4696 should: a once-grant whose release the disk has not (it is usable again in memory, and spent for a hub that starts now) is never told «the grant is kept»', JSON.stringify(W));
  ok(!!(!RED.err), 'RED CONTROL built: «the grant is kept» said from memory alone', RED.err);
  if (!RED.err) { const r = told(await autoWorld(RED, HELD, 'once', shut)); ok(!!(r.kept && r.onDisk === 'once spent'), 'RED: the answer says «the grant is kept» of one the disk has as spent', JSON.stringify(r)); } }

console.log('§13 (B-574d, 主开发 r15568 (1)) THE SPEND LEDGER\'S OWN WRITE: what it holds is asked again by that write\'s LANDING — no timer, no loop, nothing dropped');
const UNWRITTEN = 'ledger-unwritten', ACCT = { key: 'acct', name: 'Work' };
let ledgers = 0;
const newLedger = () => ledgerHold(path.join(scratchDir('shl-ledger'), 'l' + (++ledgers)));
const turns = async (n = 4) => { for (let i = 0; i < n; i++) await tick(); };
/** three deliveries whose sender keeps no park (its caller stashes a refusal), asked while every booked turn is used */
async function plainHeld(Deliver, end) {
  const H = newLedger(), R = rig('p13-' + ledgers, { Deliver, auth: (q) => H.guard.authorize({ ...q, identity: ACCT }) });
  R.setAnswer(async () => ({ ok: true, phase: 'written', elapsedMs: 12 }));
  const used = H.useUp(), got = [];
  for (const w of ['one', 'two', 'three']) R.deliver.deliverToConversation(R.cid, w, { fromName: 'Made-up sender', kind: 'notification', spendReason: 'job-notification' }).then((r) => got.push(r));
  await waitFor(() => R.authorized.length === 3, 'the three asks'); await turns();
  const before = { used, answered: got.length, asked: R.authorized.length, posts: R.posts.length };
  end(H);
  await waitFor(() => got.length === 3, 'the three deliveries answered'); await turns();
  return { H, R, got, before, asked: R.authorized.length, posts: R.posts.slice() };
}
{ const r = await plainHeld(CD, (H) => H.land());
  ok(!!(r.before.used === SA.LEDGER_SLOTS && r.before.answered === 0 && r.before.posts === 0 && r.got.every((x) => x.ok === true) && r.asked === 6 && r.posts.length === 3 && new Set(r.posts).size === 3), `the ladder, a sender that keeps no park: ${SA.LEDGER_SLOTS} booked turns are used, three deliveries wait for the ledger's write; its landing asks each ONCE more and each is delivered once`, JSON.stringify({ before: r.before, asked: r.asked, posts: r.posts.length, got: r.got.map((x) => x.why || x.ok) }));
  const s = await plainHeld(CD, (H) => H.refuse('ENOSPC'));
  const asked = s.asked; s.H.land(); await turns();
  ok(!!(s.got.every((x) => x.ok === false && x.refused === 'spend' && x.why === UNWRITTEN) && asked === 3 && s.posts.length === 0 && s.R.authorized.length === 3), 'the write FAILS (a full disk): each refusal is answered at once, by name — its caller stashes the words as at every hold; nothing is asked again, not even at the later landing', JSON.stringify({ got: s.got.map((x) => x.why || x.ok), asked, posts: s.posts.length, later: s.R.authorized.length }));
  const RED = copyOf('src/server/conversation-deliver.js', 'while (left() > 0 && await SG.whenItLifts(r, left())) r = await', 'while (false) r = await', 'the ladder that waits for no landing');
  ok(!!(!RED.err), 'RED CONTROL built: the ladder that waits for no landing', RED.err);
  if (!RED.err) { const x = await plainHeld(RED, (H) => H.land()); ok(!!(x.posts.length === 0 && x.got.every((g) => g.ok === false)), 'RED: without the wait the three are refused for a write a few milliseconds away — none is delivered', JSON.stringify({ posts: x.posts.length })); } }
/** the hub is told to stop while three such deliveries wait — server.js shutdown's own steps: the park closed, the guard's waits ended, what is in
 *  flight waited for — and each caller stashes its refused words, as the hub's do. `told: false`: a stop that says nothing to the guard · `wire`:
 *  the landing came just before the stop, their posts are out · `deep`: a caller that reaches its stash some fifty awaits behind its answer */
const { settleInFlight } = require(path.join(REPO, 'src/server/exit-settle.js'));
async function stopWaiting(Deliver, { told = true, wire = false, deep = 0, settle = settleInFlight } = {}) {
  const H = newLedger(), R = rig('p13w-' + ledgers, { Deliver, auth: (q) => H.guard.authorize({ ...q, identity: ACCT }) }), out = [];
  R.setAnswer(wire ? () => new Promise((res) => { out.push(res); }) : async () => ({ ok: true, phase: 'written', elapsedMs: 12 })); H.useUp();
  for (const w of ['one', 'two', 'three']) R.deliver.deliverToConversation(R.cid, w, { fromName: 'Made-up sender', kind: 'notification', spendReason: 'job-notification' }).then(async (r) => { for (let i = 0; i < deep; i++) await null; if (!r.ok) R.deliver.stashFor(R.cid, { source: 'agent', kind: 'notification', fromName: 'Made-up sender', text: w }); });
  await waitFor(() => R.authorized.length === 3, 'the three asks'); await turns();
  if (wire) { H.land(); await waitFor(() => out.length === 3, 'the three posts are out'); }
  R.deliver.closeRetries(); const counted = R.deliver.retryInFlightCount(), ended = told ? H.guard.endLandingWaits() : 0; let over = false, atExit = null;
  const settled = settle({ stashView: null, deliver: R.deliver, n: 0, m: counted, maxMs: told ? 5000 : 50, log: {} }).then(() => { over = true; atExit = R.deliver.stashCount(R.cid); });
  await turns(); const early = over; for (const res of out) res({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 }); await alive(settled);
  const stashed = R.deliver.stashCount(R.cid); H.guard.endLandingWaits();   // (nothing of this scene waits into the next)
  return { counted, ended, early, stashed, atExit, posts: R.posts.length };
}
{ const r = await stopWaiting(CD), x = await stopWaiting(CD, { told: false }), w = await stopWaiting(CD, { wire: true });
  ok(!!(r.counted === 3 && r.ended === 3 && r.stashed === 3 && r.posts === 0), 'the hub is told to stop while three such deliveries wait: their waits end at once, and every one of the three stands in the stash before the exit\'s last write', JSON.stringify(r));
  // the exit gives a caller one whole turn of the loop behind the last answer (src/server/exit-settle.js): its stash may stand some awaits deeper
  const EX = copyOf('src/server/exit-settle.js', '.then(() => new Promise((res) => { setImmediate(res); }));', ';', 'an exit that gives the callers no turn');
  ok(!!(!EX.err), 'RED CONTROL built: an exit that gives the callers no turn of the loop', EX.err);
  const d = await stopWaiting(CD, { deep: 50 }), dx = EX.err ? null : await stopWaiting(CD, { deep: 50, settle: EX.settleInFlight });
  ok(!!(d.counted === 3 && d.atExit === 3), 'a caller that reaches its stash some awaits behind its answer: its words stand there before the exit goes on', JSON.stringify(d));
  ok(!!(dx && dx.atExit === 0), 'RED: without that turn of the loop the exit goes on with the three in memory alone', JSON.stringify(dx));
  ok(!!(x.stashed === 0), 'RED: a stop that does not end those waits — the exit comes with the three in memory alone, neither sent nor stashed', JSON.stringify(x));
  ok(!!(w.counted === 3 && w.early === false && w.stashed === 3), 'the landing came just before the stop, their posts are out: the exit waits for them as for every post on its way, and what did not go is stashed', JSON.stringify(w));
  const RED = copyOf('src/server/conversation-deliver.js', '    retryInFlight.add(p);\n    try { await p; } finally { retryInFlight.delete(p); }\n    return r;', '    await p;\n    return r;', 'a waiting delivery the stop does not count');
  ok(!!(!RED.err), 'RED CONTROL built: a waiting delivery the stop does not count', RED.err);
  if (!RED.err) { const y = await stopWaiting(RED, { wire: true }); ok(!!(y.counted === 0 && y.early === true), 'RED: not counted — the exit does not wait for their posts', JSON.stringify(y)); }
  const S = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), stop = S.slice(S.indexOf('\nfunction shutdown()'), S.indexOf('\nfunction shutdownNow()')), at = ['deliver.closeRetries()', 'w = spendGuard.endLandingWaits()', 'if (n > 0 || m > 0 || w > 0)', '.settleInFlight({ stashView, deliver, n, m })'].map((t) => stop.indexOf(t));
  ok(!!(at.every((i) => i > 0) && [...at].sort((a, b) => a - b).join() === at.join()), 'server.js: the stop closes the park, ends those waits, then waits for what is in flight', JSON.stringify(at)); }
/** a parked frame refused for the write AFTER that write landed (an ended conversation's wake is asked inside the resume line, some turns
 *  before its mark): the mark itself tells the guard, whose next landing says the lift */
async function markedLate(Deliver) {
  const H = newLedger(), R = rig('p13m-' + ledgers, { Deliver });
  await NOTIFY(R); R.setRefuse(UNWRITTEN); await R.advance(4 * 60_000);
  const mark = (onDisk(R)[0] || {}).waitsLift, asked = R.authorized.length;
  R.setRefuse(null); R.setAnswer(async () => ({ ok: true, phase: 'written', elapsedMs: 12 }));
  H.guard.flush(); await turns(); for (let i = 0; i < 4; i++) await R.advance(0);
  return { mark: mark && mark.why, again: R.authorized.length - asked, posts: R.posts.length, left: R.deliver.retryCount(R.cid) };
}
{ const r = await markedLate(CD);
  ok(!!(r.mark === UNWRITTEN && r.again === 1 && r.posts === 1 && r.left === 0), 'the ladder, a sender with a park: a wake marked after the lift had passed is asked ONCE by the next landing, and delivered', JSON.stringify(r));
  const RED = copyOf('src/server/conversation-deliver.js', "require('./spend-guard.js').noteGateWait(why, marked[0]", 'void (why, marked[0]', 'a mark the guard is not told of');
  ok(!!(!RED.err), 'RED CONTROL built: a mark the guard is not told of', RED.err);
  if (!RED.err) { const x = await markedLate(RED); ok(!!(x.mark === UNWRITTEN && x.again === 0 && x.posts === 0 && x.left === 1), 'RED: a mark the guard is not told of waits for a lift nobody says — the landing passes and nothing is asked', JSON.stringify(x)); } }
/** an owed wake of another conversation, asked while every booked turn is used. `failing`: the ledger's write is refused by the disk before the
 *  ask, lands, and is refused again with the room used up — the same wake is asked at two landings → how often its sender was told */
async function senderTold(Deliver, failing) {
  const H = newLedger(), R = rig('p13t-' + ledgers, { Deliver, auth: (q) => H.guard.authorize({ ...q, identity: ACCT }) }), S = 'ffffffff-0000-4000-8000-0000000000f1';
  R.sessions.set('w-sender', { claudeSessionId: S, backendSessionId: S, mode: 'chat', backend: 'claude', name: 'Sender', _isStreaming: false });
  R.session._isStreaming = false; R.setAnswer(async () => ({ ok: true, phase: 'written', elapsedMs: 12 }));
  R.deliver.registerOwedWake('test', { render: () => ({ text: 'a made-up wake', kind: 'peer', fromName: 'Tester' }) });
  const told = () => R.deliver.stashEntries(S).filter((e) => /is not sent yet: the spend gate could not judge just now \(ledger-unwritten/.test(String(e.text))).length, settle = async () => { await turns(); for (let i = 0; i < 4; i++) await R.advance(0); await turns(); };
  H.useUp(); if (failing) H.refuse('ENOSPC');
  R.deliver.parkOwedWake(R.cid, { producer: 'test', key: 'k', retryInMs: 1000, sender: S, reason: 'paced', meta: { name: 'Made-up worker' } });
  await R.advance(2000); await turns();
  const first = { asked: R.authorized.length, told: told(), posts: R.posts.length };
  let again = null;
  if (failing) { H.land(); H.useUp(); H.refuse('ENOSPC'); await settle(); again = { asked: R.authorized.length, told: told(), posts: R.posts.length }; }
  H.land(); await settle();
  return { first, again, asked: R.authorized.length, told: told(), posts: R.posts.length, left: R.deliver.retryCount(R.cid) };
}
{ const r = await senderTold(CD, false), f = await senderTold(CD, true);
  ok(!!(r.first.asked === 1 && r.first.posts === 0 && r.asked === 2 && r.posts === 1 && r.told === 0 && r.left === 0), 'an owed wake held for a write a few milliseconds away: asked again at its landing and sent — its sender is told nothing', JSON.stringify(r));
  ok(!!(f.first.asked === 1 && f.first.told === 1 && f.again.asked === 2 && f.again.posts === 0 && f.again.told === 1 && f.posts === 1 && f.told === 1 && f.left === 0), 'that write FAILED: the sender is told the wake waits — ONCE, however many landings ask the same wake again', JSON.stringify(f));
  const RED = copyOf('src/server/conversation-deliver.js', "if (e.unwrittenTold || !require('./spend-guard.js').ledgerWaitsLong()) return false; e.unwrittenTold = at; return true; };", 'return true; };', 'the sender told at every refusal');
  ok(!!(!RED.err), 'RED CONTROL built: the sender told at every refusal', RED.err);
  if (!RED.err) { const x = await senderTold(RED, false), y = await senderTold(RED, true); ok(!!(x.told === 1 && y.told > 1), 'RED: told at every refusal — a word for a wait already over, and one more at each landing and at each write that failed', JSON.stringify({ healthy: x.told, failing: y.told })); } }
/** the same wake, marked while its write was on its way: that write FAILS a moment later, or HANGS past the guard's look → how often its sender was
 *  told at the mark, then (a second failure behind the first tells nobody again), and at the end */
async function toldLater(Deliver, how) {
  const timers = [], H = ledgerHold(path.join(scratchDir('shl-ledger'), 'l' + (++ledgers)), { deps: { schedule: (fn, ms) => { timers.push({ fn, ms }); return fn; } } }), R = rig('p13u-' + ledgers, { Deliver, auth: (q) => H.guard.authorize({ ...q, identity: ACCT }) }), S = 'ffffffff-0000-4000-8000-0000000000f2';
  R.sessions.set('w-sender', { claudeSessionId: S, backendSessionId: S, mode: 'chat', backend: 'claude', name: 'Sender', _isStreaming: false });
  R.session._isStreaming = false; R.setAnswer(async () => ({ ok: true, phase: 'written', elapsedMs: 12 }));
  R.deliver.registerOwedWake('test', { render: () => ({ text: 'a made-up wake', kind: 'peer', fromName: 'Tester' }) });
  const told = () => R.deliver.stashEntries(S).filter((e) => /is not sent yet: the spend gate could not judge just now \(ledger-unwritten/.test(String(e.text))).length;
  H.useUp(); R.deliver.parkOwedWake(R.cid, { producer: 'test', key: 'k', retryInMs: 1000, sender: S, reason: 'paced', meta: { name: 'Made-up worker' } });
  await R.advance(2000); await turns(); const atMark = told();
  if (how === 'fails') { H.refuse('ENOSPC'); await turns(); H.guard.flush(); } else { const look = timers.find((t) => t.ms === SG.UNWRITTEN_LOOK_MS); if (look) look.fn(); }
  await turns(); const then = told();
  H.land(); await turns(); for (let i = 0; i < 4; i++) await R.advance(0); await turns();
  return { atMark, then, end: told(), posts: R.posts.length, left: R.deliver.retryCount(R.cid) };
}
{ const f = await toldLater(CD, 'fails'), h = await toldLater(CD, 'hangs'), once = (r) => r.atMark === 0 && r.then === 1 && r.end === 1 && r.posts === 1 && r.left === 0;
  ok(!!(once(f) && once(h)), 'the write fails a moment AFTER the wake was marked, or hangs: its sender is told then, once, and the wake goes at the landing', JSON.stringify({ fails: f, hangs: h }));
  const RED = copyOf('src/server/conversation-deliver.js', '.onLedgerStuck(ledgerStuck);', '.onLedgerStuck(() => { });', 'a failure behind the mark that tells nobody');
  ok(!!(!RED.err), 'RED CONTROL built: a failure behind the mark that tells nobody', RED.err);
  if (!RED.err) { const x = await toldLater(RED, 'fails'); ok(!!(x.then === 0 && x.end === 0), 'RED: only what had failed before the mark is told — the sender believes the wake went while the disk stays full', JSON.stringify(x)); } }
/** the hub's stop while a delivery waits in the park (its place in the ceiling taken at its first try), and while its next try is on the wire */
async function stopOpen(Deliver, wire) {
  const R = rig('p13s-' + (++ledgers), { Deliver }); let go = null;
  await NOTIFY(R);
  if (wire) { R.setAnswer(() => new Promise((res) => { go = res; })); R.advance(4 * 60_000).catch(() => { }); await waitFor(() => go, 'the next try is on the wire'); }
  const open = () => R.authorized.length - R.releases.length - R.ledger.length, before = open();
  R.deliver.closeRetries(); const atStop = open();
  if (wire) { go({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 }); await waitFor(() => R.deliver.retryCount(R.cid) === 1 && !(R.deliver.retryPeek(R.cid)[0] || {}).inflight, 'the try came back'); await turns(); }
  return { before, atStop, after: open(), parked: R.deliver.retryCount(R.cid) };
}
{ const r = await stopOpen(CD, false), w = await stopOpen(CD, true);
  ok(!!(r.before === 1 && r.atStop === 0 && r.parked === 1), 'the hub stops: a delivery that waits in the park gives its place in the ceiling back (it has not run; the next start asks for it again) and stays parked', JSON.stringify(r));
  ok(!!(w.before === 1 && w.atStop === 1 && w.after === 0 && w.parked === 1), 'a try on the wire at the stop keeps its place (it may run) until it comes back with nothing sent', JSON.stringify(w));
  const R1 = copyOf('src/server/conversation-deliver.js', "    releaseParkedHolds();\n    // line 494's follow", "    // line 494's follow", 'a stop that keeps every place'), R2 = copyOf('src/server/conversation-deliver.js', ' if (retryClosed) releaseParkedHolds(); else { postOver(cid, began); if (retry[cid]) follows.followSoon(); } }', ' if (!retryClosed) { postOver(cid, began); if (retry[cid]) follows.followSoon(); } }', 'a try back after the stop keeps its place');
  ok(!!(!R1.err && !R2.err), 'RED CONTROLS built: the places kept at the stop', R1.err || R2.err);
  if (!R1.err && !R2.err) { const x = await stopOpen(R1, false), y = await stopOpen(R2, true); ok(!!(x.atStop === 1 && y.after === 1), 'RED: kept, each is counted by the next start as a turn left open, and counted again when it runs', JSON.stringify({ parked: x, wire: y })); } }
/** a dispatch whose compaction is asked while every booked turn is used: `before` = what it did while the write was on its way, `end` = how that
 *  write ends, `briefs` = how many compactions had been typed when each brief was posted */
async function compactHeld(Mod, end = (H) => H.land()) {
  const briefs = []; let W = null;
  const H = newLedger(); W = dispatchWorld(Mod, { auth: (q) => H.guard.authorize({ ...q, identity: ACCT }), sendGate: () => { briefs.push(W.typed.length); } });
  H.useUp(); const p = BRIEF(W); await turns();
  const before = { asked: W.asked.length, typed: W.typed.length, posts: W.posts.length };
  end(H); const r = await alive(p); await turns();
  return { H, W, r, before, briefs, owed: [...W.D._owedCompactions.values()].map((o) => o.why) };
}
{ const r = await compactHeld(WD), W = r.W;
  ok(!!(Object.values(r.before).every((n) => n === 0) && r.r.ok === true && W.asked.join() === 'peer-compact' && W.typed.join() === '/compact' && r.briefs.join() === '1' && r.owed.length === 0), 'the compaction a dispatch asks: held for the ledger\'s write it waits BEFORE it reads a fact of the worker or posts its brief; the landing lets it go — the worker compacted, then briefed, nothing owed', JSON.stringify({ before: r.before, asked: W.asked, typed: W.typed, briefs: r.briefs, owed: r.owed }));
  W.close();
  const RED = copyOf('src/server/worker-dispatch.js', "    if (compactFirst === true) await require('./spend-guard.js').whenLedgerHasRoom();\n", '', 'the dispatch that waits for no landing');
  ok(!!(!RED.err), 'RED CONTROL built: the dispatch that waits for no landing', RED.err);
  if (!RED.err) { const x = await compactHeld(RED, () => { }); ok(!!(x.before.posts === 1 && x.briefs.join() === '0' && x.owed.join() === UNWRITTEN), 'RED: the brief is posted first and the compaction owed behind it, for a write a few milliseconds away', JSON.stringify({ before: x.before, briefs: x.briefs, owed: x.owed })); x.W.close(); } }
/** …and that write FAILS: the wait ends at once and the owed road stands, as at every hold — asked once by the later landing */
async function compactOwed(Mod) { const r = await compactHeld(Mod, (H) => H.refuse('ENOSPC')), owed = { why: r.owed.join(), typed: r.W.typed.length, asked: r.W.asked.length, posts: r.W.posts.length }; r.H.land(); await turns(); return { ...r, owed }; }
{ const { W, owed } = await compactOwed(WD);
  await waitFor(() => settledN(W) >= 1, 'the owed compaction settled at the landing');
  ok(!!(owed.why === UNWRITTEN && owed.typed === 0 && owed.posts === 1 && W.posts.length === 1 && W.asked.length === 2 && W.typed.join() === '/compact' && W.wakes.length === 1), '…that write FAILS: its brief is posted, the compaction is owed; the later landing asks it ONCE, then the worker is woken', JSON.stringify({ owed, asked: W.asked, typed: W.typed, wakes: W.wakes.length }));
  W.close();
  const RED = copyOf('src/server/worker-dispatch.js', 'const owedHere = spend !== true && spend && spend.held && compactFirst === true;', 'const owedHere = false;', 'the dispatch keeping no owed record, for the ledger\'s write');
  ok(!!(!RED.err), 'RED CONTROL built: the dispatch keeping no owed record', RED.err);
  if (!RED.err) { const x = await compactOwed(RED); await turns(); ok(!!(x.W.typed.length === 0 && x.W.asked.length === 1), 'RED: with no owed record the landing asks nothing — the compaction is lost', JSON.stringify({ typed: x.W.typed, asked: x.W.asked })); x.W.close(); } }

console.log('§14 (B-574d, 主开发 r16352) A FRAME THAT WENT AND GOT NO VERDICT KEEPS ITS ONE UNIT: one condition names such a frame, and it decides the unit');
/** one delivery of a paying turn over a REAL guard, its post ended as `post` says (`far`: on the machine that runs the conversation) → the units
 *  counted on the paying account, the places still open, whether the answer is one the condition names, and whether the floor and the turn were stamped.
 *  `park` = the same post as a try of the retry park: a wake the pace held, sent up the ladder `park` times over its own clock */
async function unitOf(Deliver, post, far = false, park = 0) {
  const H = newLedger(), dir = path.join(scratchDir('shl-unit'), 'u' + ledgers), cid = 'c0ffee14-0000-4000-8000-00000000' + String(ledgers).padStart(4, '0'); fs.mkdirSync(dir, { recursive: true });
  const session = { claudeSessionId: cid, backendSessionId: cid, mode: 'chat', backend: 'claude', name: 'Owner', _isStreaming: false };
  const logs = [], spellOpen = spellWatch(logs);   // its deliverer's words, read for a stamp spell
  let now = 1_700_000_000_000, tries = 0; const texts = [], due = [], retryClock = { now: () => now, setTimeout: (fn, ms) => { const t = { at: now + Math.max(0, ms), fn }; due.push(t); return t; }, clearTimeout: (t) => { const i = due.indexOf(t); if (i >= 0) due.splice(i, 1); } };
  const D = Deliver.create({ dataDir: dir, retryClock, activeSessions: new Map(far ? [] : [['w1', session]]), serverSetting: () => undefined, log: (...a) => logs.push(a.join(' ')), emitPeerCard: () => { },
    getHosts: () => ({ held: () => false, get: (hid) => ({ id: hid, name: 'Made-up machine' }), deviceBounded: async () => ({ peerPost: (...a) => { tries++; texts.push(String((a[0] || {}).text)); return post(...a); } }) }), getConvIndex: () => ({ ownerHost: () => (far ? 'host-made-up' : null) }),
    peerMsg: { findPeer: () => (far ? null : { pid: process.pid, name: 'Owner', socketPath: 'a-made-up.sock' }), postToPeer: post, postChannelEvent: async () => ({ ok: false }) },
    authorizeSpend: (q) => H.guard.authorize({ ...q, identity: ACCT }), noteSpend: (r) => H.guard.note(r), releaseSpend: (r) => H.guard.release(r) });
  let r = null;
  if (park) {
    D.registerOwedWake('test', { render: () => ({ text: 'a made-up wake', kind: 'peer', fromName: 'Tester' }) });
    D.parkOwedWake(cid, { producer: 'test', key: 'k', retryInMs: 1000, sender: 'ffffffff-0000-4000-8000-0000000000f3', reason: 'paced', meta: { name: 'Made-up worker' } });
    for (let i = 0; i < 40 && tries < park; i++) { due.sort((a, b) => a.at - b.at); const t = due.shift(); if (!t) break; now = Math.max(now, t.at); await t.fn(); await sweepLanding(D, path.join(dir, 'msg-retry.json'), spellOpen, { what: '§14\'s clock' }); await turns(); }
  } else r = await D.deliverToConversation(cid, 'made-up words', { fromName: 'Made-up sender', kind: 'notification', spendReason: 'job-notification' });
  const s = H.guard.snapshot();
  try { D.closeRetries(); } catch { }
  return { units: (s.budget.identities[ACCT.key] || []).length, open: s.holdsOpen, marked: DWP.sentUnanswered(r), stamped: Number.isFinite(D.sincePost(cid)) || !!session._machineInputAt, answer: r ? r.reason || 'delivered' : null, tries, texts, parked: D.retryCount(cid) };
}
const DWP = require(path.join(REPO, 'src/delivery-wake.js'));
const lost = (message, code) => async () => { throw Object.assign(new Error(message), code ? { code } : {}); };
const ENDS = [   // [what happened to the frame, its post, on another machine, a turn may have run]
  ['its write timed out behind the connect', async () => ({ ok: false, reason: 'timeout', phase: 'write', transient: true, elapsedMs: 5250 }), false, true],
  ['the other machine\'s answer never came', lost('peer-post timeout'), true, true],
  ['the link to that machine was lost behind the frame', lost('device link lost', 'link_lost'), true, true],
  ['it never connected', async () => ({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 }), false, false],
  ['its write failed by its own error', async () => ({ ok: false, reason: 'EPIPE', phase: 'write', code: 'EPIPE', elapsedMs: 4 }), false, false],
  ['that machine answered no', async () => ({ ok: false, reason: 'refused there' }), true, false],
  ['that machine\'s agent cannot take it', lost('peer-post is not supported by this agent'), true, false],
];
{ const got = []; for (const [what, post, far, may] of ENDS) got.push({ what, may, ...(await unitOf(CD, post, far)) });
  const may = got.filter((g) => g.may), not = got.filter((g) => !g.may);
  ok(!!(may.length === 3 && may.every((g) => g.units === 1 && g.open === 0 && g.marked && !g.stamped)), 'the write timed out here, or the other machine\'s answer was lost: ONE unit is counted on the paying account and no place stays open — the unit alone, never the floor\'s stamp nor the machine\'s turn', JSON.stringify(may));
  ok(!!(not.length === 4 && not.every((g) => g.units === 0 && g.open === 0 && !g.marked && !g.stamped)), 'never connected, failed by its own error, refused by an answer, or a machine that cannot take it: the unit is given back, as before', JSON.stringify(not));
  ok(!!(got.every((g) => (g.units === 1) === g.marked)), 'ONE condition: what `sentUnanswered` names is counted «may have run», and nothing else', JSON.stringify(got.map((g) => [g.what, g.units, g.marked])));
  const RED = copyOf('src/server/conversation-deliver.js', 'const missed = (a) => { if (charged && opts.counted !== true && sentUnanswered(a)) {', 'const missed = (a) => { if (false) {', 'every miss given back (the release)');
  ok(!!(!RED.err), 'RED CONTROL built: every miss given back (the release)', RED.err);
  if (!RED.err) { const x = []; for (const [, post, far] of ENDS.slice(0, 3)) x.push(await unitOf(RED, post, far)); ok(!!(x.every((g) => g.units === 0 && g.marked)), 'RED: each of the three is named by the condition and counted by nobody — a storage or a link that slow lets turns run beside the ceiling', JSON.stringify(x)); }
  // A TRY OF THE PARK ON THIS ROAD (主开发 r16356): a wake the pace held, for a conversation on another machine, goes up the same ladder try after
  // try — the first that got no answer is counted, the later ones are not, the one that lands is counted by itself; and the words say a part may be known
  const LOST = lost('peer-post timeout'), then = () => { let n = 0; return async () => { if (++n < 4) return LOST(); return { ok: true, peerName: 'Owner' }; }; };
  const p = await unitOf(CD, LOST, true, 3), q = await unitOf(CD, then(), true, 4), PART = /VibeSpace tried to send this before and no answer came back, so part of it may have reached you already\.$/;
  ok(!!(p.tries === 3 && p.parked === 1 && p.units === 1 && p.open === 0), 'a parked wake whose three tries went to the other machine and were never answered: ONE unit, no place left open', JSON.stringify(p));
  ok(!!(q.tries === 4 && q.parked === 0 && q.units === 2 && q.open === 0), '…and the try that lands is counted by itself: two units for two possible turns', JSON.stringify(q));
  ok(!!(q.texts.length === 4 && !/reached you already/.test(q.texts[0]) && q.texts.slice(1).every((t) => PART.test(t) && !/not news/.test(t))), 'its later frames say that part of it may be known — its words are read anew at each try, so never «not news»', JSON.stringify(q.texts));
  const RED2 = copyOf('src/server/conversation-deliver.js', 'if (charged && opts.counted !== true && sentUnanswered(a)) {', 'if (charged && sentUnanswered(a)) {', 'a unit for every try of the park');
  ok(!!(!RED2.err), 'RED CONTROL built: a unit for every try of the park', RED2.err);
  if (!RED2.err) { const x = await unitOf(RED2, LOST, true, 3); ok(!!(x.tries === 3 && x.units === 3), 'RED: one wake counts a unit at each of its tries — a machine that answers nobody uses up the account\'s hour alone', JSON.stringify(x)); } }

console.log(fail ? `\n${fail} FAILED (${pass} passed${unformedTail()})` : `\nALL PASS (${pass}${unformedTail()})`);   // r10947
process.exit(fail ? 1 : 0);
