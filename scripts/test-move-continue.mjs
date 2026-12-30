#!/usr/bin/env node
// test-move-continue — row B-e6fc (lane bl-accounts, 主开发 r19515 / r19520): A CONVERSATION THAT WAS MOVED TO A USABLE ACCOUNT GOES ON, ONCE. An immediate continue
// (a pool's move, a reading) has no later ask of its own: its wait may be hours long. Two orders of events left the conversation standing there:
//   ① its record did not reach the disk in its bound: nothing was sent, rightly, and nobody asked again. Now the first tick after the storage answered asks it, once;
//   ② what is owed is owed to ONE wait and ONE stop: a new stop, a person's message, the switch, another wait or the conversation's end takes it away, also while the record is still out,
//     and a press owes nothing;
//   ③ a continue that is not sent at its turn says why in the journal;
//   ④ the look at the account that refused (asked at the refusal itself) answered while the move's continue was on its way, set the wait anew, and that continue was dropped without
//     a word. Now the look leaves such a conversation alone: in the queue, at its gate, with its record on the way or owed, and where it goes on already. Not sent, it is judged behind it, on all the look said;
//   ⑤ a second move while the record of the first one's continue is out: that one is not sent, and the second's own is asked behind it.
// FAST, in process: the real engine, accounts, auto-resume and store writer over scratch folders; the writer's thread is the stand-in that keeps a write until the suite lets it go.
// Each order is placed by a fact (a gate held, a write kept, a look held back), never by a pause. Run: node scripts/test-move-continue.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import './lib/ledger-asked.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const say = console.log.bind(console);
// the engine's own lines are not a scene's; many scenes run side by side, so the page is given back when the last of them has ended
const REAL = { log: console.log, warn: console.warn }; let muted = 0;
const mute = () => { if (++muted === 1) { console.log = () => { }; console.warn = () => { }; } }, unmute = () => { if (--muted === 0) Object.assign(console, REAL); };
const hush = (fn) => { mute(); try { return fn(); } finally { unmute(); } }, scene = async (fn) => { mute(); try { return await fn(); } finally { unmute(); } };
/** A LEG: `fn` runs its scenes and hands back what judges them. Every leg of a part runs at once (each has a folder, a writer and conversations of its own, most of its time is a write's), and they are judged in their order */
const LEGS = [], leg = (fn) => LEGS.push(fn()), judged = async () => { for (const judge of await Promise.all(LEGS.splice(0))) judge(); };
const SW = require(path.join(REPO, 'src/store-writer.js')), AR = require(path.join(REPO, 'src/server/auto-resume.js')), ENG = require(path.join(REPO, 'src/server/usage-pool-engine.js'));
const STOP = require(path.join(REPO, 'src/stopped-by.js')), WO = require(path.join(REPO, 'src/write-origin.js')), USAGE = require(path.join(REPO, 'src/usage-cache-write.js')), { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
const ROOT = scratch('move-continue'), STORE = 'auto-resume.json', HOUR = 3600e3;
const quiet = { log() { }, warn() { }, error() { } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (pred, what, ms = 30000) => { const t0 = Date.now(); while (!pred()) { if (Date.now() - t0 > ms) throw new Error(`the harness waited ${ms} ms for ${what} — it never came`); await sleep(4); } };
const MUT = mutantCopies('move-continue', REPO);
const ARSRC = fs.readFileSync(path.join(REPO, 'src/server/auto-resume.js'), 'utf8'), ENGSRC = fs.readFileSync(path.join(REPO, 'src/server/usage-pool-engine.js'), 'utf8');
const PLANTS = new Map(); globalThis.__mvPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); return true; };
const arCopy = (from, to, what, tag) => MUT.load('src/server/auto-resume.js', anchored(ARSRC, from, to, what), tag), engCopy = (from, to, what, tag) => MUT.load('src/server/usage-pool-engine.js', anchored(ENGSRC, from, to, what), tag);
const redIf = (n, cond, words, detail) => (PLANTS.get(n) ? ok(cond, words, detail) : say(`  ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read`));
const stopAt = (at, resetsAt) => STOP.stopVerdict({ walled: true, resetsAt, at });
let seq = 0;

/** a writer over a stand-in of its own: `bound` its landing bound; `answers()` = the storage answers again, and from there no landing is cut short on a slow machine */
function storage(bound) {
  const dir = path.join(ROOT, `s${++seq}`), S = STAND.make(path.join(dir, 'stand')), W = SW.create({ log: quiet, workerPath: S.path, graceMs: bound * 3, durableMs: 60000 }), dataDir = path.join(dir, 'data'), file = path.join(dataDir, STORE);
  fs.mkdirSync(dataDir, { recursive: true });
  const still = () => !W.stats().some((x) => x.file === file && (x.inflight || x.dirty));
  return { dir, dataDir, file, W, keep: async () => { await waitFor(still, 'the scene\'s own writes to land'); S.clearApplied(STORE); S.holdUntil(STORE); }, kept: () => waitFor(() => S.applied(STORE).includes('hold'), 'a write to reach the storage that keeps it'),
    letGo: () => S.unhold(STORE), answers: async () => { W.flushDeadline = (b = 10000) => b; S.unhold(STORE); await waitFor(() => still() && !W.whyNotDurable(file), 'the storage to have written what was owed'); }, stop: () => { S.unhold(STORE); try { W.stop(); } catch { } } };
}
/** ONE CONVERSATION at a usage limit, its wait `inMs` away; auto-resume alone over a storage whose bound is short */
async function alone(Mod, { inMs = 5 * HOUR, gate = null, before = null, bound = 200, takes = () => true } = {}) {   // `takes(n)`: does its program take the nth continue handed to it
  const st = storage(bound), logs = [], sent = [], s = { mode: 'chat', backend: 'claude', pty: {}, _isStreaming: false, _webuiId: 'm1' }, sessions = new Map([['m1', s]]);
  if (before) before(st);
  let gates = 0, handed = 0;
  const ar = hush(() => Mod.create({ dataDir: st.dataDir, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined), log: (l) => logs.push(String(l)), notify: () => { }, broadcast: () => { }, storeWriter: st.W,
    sendToSession: (id, x, text) => { if (!takes(++handed)) return false; sent.push(text); return true; }, clearStopped: (id, x) => { x._stoppedBy = null; }, beforeFire: () => { gates++; return gate ? gate() : true; }, beforeClaim: () => { gates++; return true; },
    fireIdentity: () => ({ key: 'made-up', name: 'Member One' }), authorizeSpendBatch: () => ({ ok: true, attended: true, holds: [] }) }));
  const resetsAt = Date.now() + inMs; s._stoppedBy = stopAt(Date.now() - 1000, resetsAt);
  hush(() => ar.armIfEnabled('m1', s, resetsAt, '5h limit'));
  const w = { ...st, ar, s, sessions, sent, logs, resetsAt, gates: () => gates, handed: () => handed, wait: () => (ar._armed.get('m1') || {}).resetsAt || null,
    ticks: async (n, at = null) => { for (let k = 0; k < n; k++) { hush(() => (at ? ar.tick(at + k) : ar.tick())); await ar.whenSettled(); await new Promise((r) => setImmediate(r)); } } };
  return w;
}
/** …its immediate continue asked while the storage keeps its record past the bound: nothing is sent, the wait is back */
async function notLanded(Mod, opts = {}, ask = (w) => w.ar.fireNow('m1', 'a pool move')) {
  const w = await alone(Mod, opts); await w.keep();
  w.asked = hush(() => ask(w)); await w.ar.whenSettled(); w.first = { sent: w.sent.length, wait: w.wait() === w.resetsAt, gates: w.gates() };
  return w;
}

say('① the record of an immediate continue does not reach the disk: nothing is sent, and it is asked again when the storage answers, once');
{
  const run = async (Mod) => {
    const w = await notLanded(Mod);
    await w.ticks(2); const kept = { sent: w.sent.length, gates: w.gates() };
    await w.answers(); await w.ticks(1); const after = { sent: w.sent.length, gates: w.gates() };
    await w.ticks(3); w.stop();
    return { asked: !!w.asked, first: w.first, kept, after, later: { sent: w.sent.length, gates: w.gates(), wait: w.wait() === w.resetsAt }, said: w.logs.filter((l) => /could not be written to auto-resume\.json — nothing was sent/.test(l)).length };
  };
  leg(async () => {
    const r = await run(AR);
    return () => {
      ok(r.asked && r.first.sent === 0 && r.first.wait && r.first.gates === 1 && r.said === 1, 'the storage keeps the record past its bound: nothing is sent, the wait of hours stands as it was, and the journal says it', r);
      ok(r.kept.sent === 0 && r.kept.gates === 1, 'while the storage does not answer, no tick asks it: not one more gate, not one more read', r);
      ok(r.after.sent === 1 && r.after.gates === 2, 'the storage has answered: the next tick asks it again, and it is sent', r);
      ok(r.later.sent === 1 && r.later.gates === 2 && !r.later.wait, 'three ticks more: it was sent once, and its wait is spent', r);
    };
  });
  leg(async () => {
    const x = await run(arCopy('if (!pressed) oweNow(id, a2, asFired); close(false); return; }', "globalThis.__mvPlant('A1'); close(false); return; }", 'nothing owed', 'nothing-owed'));
    return () => {
      redIf('A1', x.after.sent === 0 && x.later.sent === 0 && x.later.wait, 'RED CONTROL (nothing kept of it): the storage answers, and the conversation stands still until its wait of hours is over', x);
    };
  });
  leg(async () => {
    const y = await run(arCopy('if (unwritten || session._isStreaming', "if ((globalThis.__mvPlant('A2'), false) || session._isStreaming", 'asked while the storage does not answer', 'asked-in-vain'));
    return () => {
      redIf('A2', y.kept.gates > 1, 'RED CONTROL (asked whether or not the storage answers): every tick opens its gate in vain', y);
    };
  });

  leg(async () => {
    let back = 0; const q = await notLanded(AR, {}, (w) => w.ar.fireNow('m1', 'a pool move', { requeue: () => { back++; } }));
    await q.answers(); await q.ticks(3); q.stop();
    return () => {
      ok(back === 1 && q.sent.length === 0 && q.gates() === 1, 'a continue the engine\'s own queue asked goes back to that queue, once: it is judged there at its turn, never sent beside it', { back, sent: q.sent.length, gates: q.gates() });
    };
  });

  leg(async () => {
    const m = await notLanded(AR); m.s._moveHold = { at: 1 }; await m.answers(); await m.ticks(2); const moving = m.sent.length;
    m.s._moveHold = null; await m.ticks(2); m.stop();
    return () => {
      ok(moving === 0 && m.sent.length === 1, 'a conversation that is being moved to another account just then: not asked meanwhile, asked once that is over', { moving, sent: m.sent.length });
    };
  });

  // its record landed, and its program did not take it: nobody else asks for an immediate one (主开发 r19594)
  const refused = async (Mod, takes, at) => { const w = await alone(Mod, { bound: 10000, takes }); hush(() => w.ar.fireNow('m1', 'a pool move')); await w.ar.whenSettled(); const first = { sent: w.sent.length, wait: w.wait() === w.resetsAt }, t0 = Date.now(); await w.ticks(1); const soon = w.handed(); for (const s of at) await w.ticks(1, t0 + s * 1000); w.stop(); return { first, soon, sent: w.sent.length, handed: w.handed(), wait: w.wait() === w.resetsAt, said: w.logs.filter((l) => /could not be delivered 6 times — not asked again/.test(l)).length }; };
  leg(async () => {
    const [f1, f2] = await Promise.all([refused(AR, (n) => n > 1, [70, 71, 200]), refused(AR, () => false, [70, 140, 270, 520, 1010, 2000, 4000, 9000])]);
    return () => {
      ok(f1.first.sent === 0 && f1.first.wait && f1.soon === 1 && f1.sent === 1 && f1.handed === 2 && !f1.wait, 'its record landed and its program did not take it: asked again after a minute, not at the next tick, and sent once', f1);
      ok(f2.sent === 0 && f2.handed === 6 && f2.wait && f2.said === 1, 'a program that never takes it is asked five times more, each time after twice as long, and no more: its wait stands, and the journal says so once', f2);
    };
  });
  leg(async () => { const fx = await refused(arCopy('if (unsent && !pressed) oweUndelivered(id, a2, asFired);', "globalThis.__mvPlant('F1');", 'a failed delivery not owed', 'failed-not-owed'), (n) => n > 1, [70, 71, 200]); return () => redIf('F1', fx.sent === 0 && fx.wait, 'RED CONTROL (not owed): it stands still until its wait of hours is over', fx); });
  // the file of the waits itself was not read (a folder stands in its place): nothing continues by itself meanwhile
  const unread = async (Mod) => {
    const w = await alone(Mod, { before: (st) => fs.mkdirSync(st.file) });
    const held = !!w.ar._hold.held(), asked = hush(() => w.ar.fireNow('m1', 'a pool move')); await w.ticks(2); const meanwhile = w.sent.length;
    fs.rmdirSync(w.file); fs.writeFileSync(w.file, JSON.stringify({ armed: {}, fires: {} })); await w.ar._hold.again(); await waitFor(() => !w.ar._hold.held(), 'the file to be read');
    w.W.flushDeadline = (b = 10000) => b; await w.ticks(3); w.stop();
    return { held, asked: !!asked, meanwhile, sent: w.sent.length };
  };
  leg(async () => {
    const u = await unread(AR);
    return () => {
      ok(u.held && !u.asked && u.meanwhile === 0 && u.sent === 1, 'asked while the record of the waits could not be read: nothing meanwhile, and once it is read the next tick asks it, once', u);
    };
  });
  leg(async () => {
    const ux = await unread(arCopy('if (!pressed) oweNow(id, a, { kind, why, cause, origin, whyJournal, requeue, anew, stopAt }); return false; }', "globalThis.__mvPlant('A3'); return false; }", 'nothing owed by an unread file', 'unread-nothing-owed'));
    return () => {
      redIf('A3', ux.held && ux.sent === 0, 'RED CONTROL (nothing kept of it): the file is read, and nobody asks again', ux);
    };
  });
  await judged();
}

say('② nothing is started that is not owed any more');
{
  const cases = {
    'a new stop on the same wait': (w) => { w.s._stoppedBy = stopAt(Date.now(), w.resetsAt); },
    'a person wrote': (w) => { w.s._stoppedBy = null; },
    'another wait': (w) => { w.ar.armIfEnabled('m1', w.s, Date.now() + 3 * HOUR, '5h limit'); },
    'auto-continue switched off': (w) => { w.ar.setEnabled('m1', false); },
    'the conversation ended': (w) => { w.ar.forget('m1'); w.sessions.delete('m1'); },
  };
  const run = async (Mod, change) => { const w = await notLanded(Mod); hush(() => change(w)); await w.answers(); await w.ticks(3); w.stop(); return { first: w.first.sent, sent: w.sent.length, gates: w.gates() }; };
  leg(async () => {
    const names = Object.keys(cases), got = await Promise.all(names.map((n) => run(AR, cases[n])));
    return () => {
      names.forEach((n, k) => ok(got[k].sent === 0 && got[k].gates === 1, `${n}: the storage answers, and no tick asks it`, got[k]));
    };
  });
  leg(async () => {
    const x = await run(arCopy("otherStop(id, f.stopAt) ? 'it stopped anew since' : ", "(globalThis.__mvPlant('B1'), false) ? '' : ", 'the stop not looked at', 'any-stop'), cases['a new stop on the same wait']);
    return () => {
      redIf('B1', x.sent === 1, 'RED CONTROL (the stop not looked at): a continue owed to the stop before starts a turn into the new one', x);
    };
  });

  // the same while the record is still out: what would have ended the wait, had it stood, ends it
  const meanwhile = async (Mod, change, lands) => {
    const w = await alone(Mod, { bound: lands ? 10000 : 200 }); await w.keep(); hush(() => w.ar.fireNow('m1', 'a pool move')); await w.kept();
    hush(() => change(w)); if (lands) await w.answers(); await w.ar.whenSettled(); const wait = w.wait() !== null; await w.answers(); await w.ticks(3); w.stop();
    return { sent: w.sent.length, wait, gates: w.gates(), why: (w.logs.map((l) => /nothing was sent \(([a-z-]+)\)/.exec(l)).find(Boolean) || [])[1] || null };
  };
  const personStop = (w) => { w.ar.noteRecovered('m1', 'user sent a prompt'); w.s._stoppedBy = stopAt(Date.now(), w.resetsAt); }, jobStop = (w) => { w.s._stoppedBy = stopAt(Date.now(), w.resetsAt); };
  leg(async () => {
    const [m1, m2, m3, m4] = await Promise.all([meanwhile(AR, personStop, false), meanwhile(AR, jobStop, false), meanwhile(AR, personStop, true), meanwhile(AR, jobStop, true)]);
    return () => {
      ok(m1.sent === 0 && !m1.wait && m1.gates === 1, 'a person wrote while the record was out, and stopped that turn at the limit; the record does not land: the old wait is not put back, and nothing starts', m1);
      ok(m2.sent === 0 && m2.gates === 1, 'a job\'s turn stopped at the limit meanwhile: what was asked for the stop before is not owed to this one', m2);
      ok(m3.sent === 0 && !m3.wait && m3.why === 'its-own-turn' && m4.sent === 0 && m4.why === 'its-own-turn', 'either of them, and the record lands: nothing is sent into the new stop', { m3, m4 });
    };
  });
  // switched off meanwhile: the journal says that, not that a turn ran; and another road's new wait beside the one that is off: a person's message ends both
  const rearmed = (w) => { w.ar.armIfEnabled('m1', w.s, Date.now() + 3 * HOUR, '5h limit'); w.ar.noteRecovered('m1', 'user sent a prompt'); };
  leg(async () => {
    const [so, re] = await Promise.all([meanwhile(AR, (w) => w.ar.setEnabled('m1', false), true), meanwhile(AR, rearmed, false)]);
    return () => {
      ok(so.sent === 0 && !so.wait && so.why === 'switched-off', 'switched off while its record was out: nothing is sent, and the journal says «switched off»', so);
      ok(re.sent === 0 && !re.wait, 'armed anew by another road, then a person wrote: neither the new wait stands nor does the old one come back', re);
    };
  });
  leg(async () => { const rx = await meanwhile(arCopy('if (worked) endsInFlight(id, why);', "if (globalThis.__mvPlant('B6') && !a && worked) endsInFlight(id, why);", 'the one in flight only where none stands', 'one-of-two'), rearmed, false); return () => redIf('B6', rx.wait, 'RED CONTROL (only the new one ended): the old wait comes back over the turn the person began', rx); });
  leg(async () => {
    const mx1 = await meanwhile(arCopy('if (!armed.has(id) && !token.ended) {', "if (!armed.has(id) && globalThis.__mvPlant('B3')) {", 'the wait put back whatever ended it', 'put-back-anyway'), personStop, false);
    return () => {
      redIf('B3', mx1.wait, 'RED CONTROL (put back whatever happened): the old wait stands again over a turn the person stopped', mx1);
    };
  });
  leg(async () => {
    const mx2 = await meanwhile(arCopy('&& !otherStop(id, fire.stopAt)) owedNow.set(id, { a, ...fire });', "&& globalThis.__mvPlant('B4')) owedNow.set(id, { a, ...fire, stopAt: stopAtOf(id) });", 'the stop read when the record failed', 'late-stop'), jobStop, false);
    return () => {
      redIf('B4', mx2.sent === 1, 'RED CONTROL (the stop read when the record failed, not when it was asked): a turn starts into the new stop', mx2);
    };
  });
  leg(async () => {
    const mx3 = await meanwhile(arCopy('if (putBack.ended() || otherStop(id, stopAt)) return', "if (globalThis.__mvPlant('B5'), false) return", 'the landing asks neither', 'landing-blind'), jobStop, true);
    return () => {
      redIf('B5', mx3.sent === 1, 'RED CONTROL (not asked at the landing): a turn starts into the new stop', mx3);
    };
  });

  const read = (w) => w.ar.noteRecovered('m1', 'a reading', { worked: false });
  leg(async () => {
    const m5 = await meanwhile(AR, read, true);
    return () => {
      ok(m5.sent === 1, 'a mere reading of its account while the record is out ends nothing: it is sent', m5);
    };
  });
  leg(async () => {
    const mx5 = await meanwhile(arCopy('if (worked) endsInFlight(id, why);', "if (globalThis.__mvPlant('B7')) endsInFlight(id, why);", 'a reading ends it too', 'ended-by-a-reading'), read, true);
    return () => {
      redIf('B7', mx5.sent === 0, 'RED CONTROL (ended by a reading): the continue on its way is dropped, and its wait with it', mx5);
    };
  });

  // the timed ask of its own wait and the owed one in the same tick, the gate shut: one gate, not two
  const twice = async (Mod) => { let shut = false; const w = await notLanded(Mod, { inMs: 60e3, gate: () => !shut }); await w.answers(); shut = true; await w.ticks(1, w.resetsAt + AR.GRACE_MS + 1000); w.stop(); return { gates: w.gates(), sent: w.sent.length }; };
  leg(async () => {
    const t2 = await twice(AR), t2x = await twice(arCopy(": due.has(id) ? 'the time of its wait has come' : null", ": (globalThis.__mvPlant('B6'), false) ? '' : null", 'the same tick asks twice', 'twice-a-tick'));
    return () => {
      ok(t2.gates === 2 && t2.sent === 0, 'its own time has come and its gate is shut: the owed one does not ask that gate again in the same tick', t2);
      redIf('B6', t2x.gates === 3, 'RED CONTROL (its own time not looked at): it is asked twice in one tick', t2x);
    };
  });

  leg(async () => {
    const t = await notLanded(AR, { inMs: 60e3 }); await t.answers(); await t.ticks(3, t.resetsAt + AR.GRACE_MS + 1000); t.stop();
    return () => {
      ok(t.sent.length === 1 && t.gates() === 2 && t.logs.some((l) => /continued automatically/.test(l)) && !t.logs.some((l) => /continued immediately/.test(l)), 'its wait\'s own time has come as the storage answers: that one ask goes, as the timed one it is, and no second', { sent: t.sent.length, gates: t.gates() });
    };
  });

  const press = (w) => w.ar.fireNowOnClaim('m1', 'a person pressed', { cause: 'claim-test', pressed: WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } }), on: 'made-up' }).sent;
  const pressRun = async (Mod) => { const w = await notLanded(Mod, {}, press); await w.answers(); await w.ticks(3); w.stop(); return { asked: !!w.asked, first: w.first.sent, sent: w.sent.length }; };
  leg(async () => {
    const p = await pressRun(AR);
    return () => {
      ok(p.asked && p.first === 0 && p.sent === 0, 'a person\'s press whose record did not land ends there: nothing presses again for them', p);
    };
  });
  leg(async () => {
    const px = await pressRun(arCopy('if (!pressed) oweNow(id, a2, asFired); close(false); return; }', "globalThis.__mvPlant('B2'); oweNow(id, a2, asFired); close(false); return; }", 'a press owed too', 'press-owed'));
    return () => {
      redIf('B2', px.sent === 1, 'RED CONTROL (a press kept like the rest): a turn starts later that nobody pressed for', px);
    };
  });
  await judged();
}

say('③ a continue that is not sent at its turn says why');
{
  const run = async (Mod, change) => {
    let open; const w = await alone(Mod, { gate: () => new Promise((r) => { open = r; }) });
    hush(() => w.ar.fireNow('m1', 'a pool move')); hush(() => change(w)); open(true); await w.ar.whenSettled(); w.stop();
    return { sent: w.sent.length, line: (w.logs.find((l) => /its continue was not sent/.test(l)) || '').replace(/\d{4}-\S+Z/, '<time>') };
  };
  const three = [['its wait set anew meanwhile', (w) => w.ar.armIfEnabled('m1', w.s, Date.now() + 45e3, 'account usable again'), '(it waits anew, for <time>)'], ['switched off meanwhile', (w) => w.ar.setEnabled('m1', false), '(its wait is over)'], ['a turn of its own runs', (w) => { w.s._isStreaming = true; }, '(it runs a turn of its own)']];
  leg(async () => {
    const got = await Promise.all(three.map(([, change]) => run(AR, change)));
    return () => {
      three.forEach(([n, , words], k) => ok(got[k].sent === 0 && got[k].line === `[auto-resume] m1: its continue was not sent ${words}`, `${n}: nothing is sent, and the journal says so by name`, got[k]));
    };
  });
  leg(async () => {
    const x = await run(arCopy("if (other) { log(`[auto-resume] ${id}: its continue was not sent (${other})`); return declined(); }", "if (other) { globalThis.__mvPlant('C1'); return declined(); }", 'dropped without a word', 'no-word'), three[0][1]);
    return () => {
      redIf('C1', x.sent === 0 && x.line === '', 'RED CONTROL (the line taken out): it is dropped without a word', x);
    };
  });
  await judged();
}

/** A POOL OF THREE, two of them spent, and conversations stopped on the first; the third signs in later. A look at the refusing account is answered when the scene lets it go */
async function pool(engine, ids = ['a']) {
  const st = storage(10000), am = new AccountManager({ dataDir: st.dataDir }), cacheDir = path.join(st.dataDir, 'usage-cache'), sec = Math.floor(Date.now() / 1000), logs = [], sent = [], looks = [], gates = new Map(); fs.mkdirSync(cacheDir, { recursive: true });
  const login = (id) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'made-up-' + id, refreshToken: 'made-up-r', expiresAt: Date.now() + HOUR, refreshTokenExpiresAt: Date.now() + 29 * 24 * HOUR, subscriptionType: 'max' } }), { mode: 0o600 });
  const reading = (id, used, inH = 8) => fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify({ fetchedAt: Date.now(), source: 'on-demand', fiveHour: { utilization: used, ...(used >= 1 ? { status: 'limited' } : {}), resetsAt: sec + inH * 3600 }, sevenDay: { utilization: 0.1, resetsAt: sec + 3 * 86400 } }));
  const [ONE, TWO, THREE] = ['Member One', 'Member Two', 'Member Three'].map((name) => am.createSubscription({ name }).id);
  for (const id of [ONE, TWO]) { login(id); reading(id, 1); }
  const P = am.createPool({ name: 'made-up pool' }).id; am.setPoolTarget(P, ONE); am.updatePool(P, { hot: true });
  const sessions = new Map(ids.map((id) => [id, { backend: 'claude', mode: 'chat', host: null, _webuiId: id, claudeSessionId: 'cid-' + id, _accountId: P, _autoResume: true, _servedModel: 'claude-fable-5', _servedModelAt: Date.now(), pty: { write() { } }, name: id }]));
  let eng = null, look = null;
  const ar = hush(() => AR.create({ dataDir: st.dataDir, activeSessions: sessions, serverSetting: () => true, log: (l) => logs.push(String(l)), notify: () => { }, broadcast: () => { }, storeWriter: st.W, sendToSession: (id) => { sent.push(id); return true; },
    clearStopped: (id, s, why) => eng.clearStoppedBy(s, why), beforeFire: async (id, s, o) => { const g = gates.get(id), v = g ? await g : undefined; return v === undefined ? eng.beforeAutoResumeFire(id, s, o) : v; }, fireIdentity: (id, s) => { try { return eng.fireIdentityFor(s); } catch { return null; } } }));
  eng = hush(() => engine.create({ app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: st.dir, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: () => 1,
    serverSetting: () => undefined, getAccounts: () => am, getHosts: () => null, getUsageHistory: () => null, recordUsageAttribution() { }, adapterRegistry: { get: () => null }, offerTiming: { paceMs: 5, pollMs: 2, floorMs: 5 }, getAutoResume: () => ar,
    getQuotaProbe: () => async (key) => { looks.push(key); if (look) await look; return false; } }));
  hush(() => { for (const id of ids) am.ensureSessionPoolLink(P, id, ONE); });
  const w = { ...st, cacheDir, am, eng, ar, sessions, sent, logs, looks, ONE, TWO, THREE, P, wait: (id) => (ar._armed.get(id) || {}).resetsAt || null, why: (id) => (ar._armed.get(id) || {}).reason || null, far: (id) => w.wait(id) > Date.now() + HOUR, link: (id) => am.poolCurrentFor(P, id),
    /** the look is held back until the scene answers it (`says`: what it brings): then each conversation of its ladder is judged, or left alone */
    holdLook: () => { let open; look = new Promise((r) => { open = r; }); return async (says = null) => { look = null; if (says) says(); open(); await waitFor(() => { const L = eng._ladderOf(ONE); return !L || (!L.reading && L.rung > 0); }, 'the look to be judged'); }; },
    /** is the conversation kept on that account's ladder: in memory, and in what is saved */
    onLadder: (id) => !!eng._ladderOf(ONE)?.ids.has(id) && !!(ar.ladderState(ONE)?.ids || []).some((e) => e[0] === id),
    holdGate: (id) => { let open; gates.set(id, new Promise((r) => { open = r; })); return (v) => { gates.delete(id); open(v); }; },
    refuse: (id) => { const s = sessions.get(id); eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', resetsAt: sec + 8 * 3600 } }); eng.noteTurnEnd(s); },
    usable: (id) => { eng._poolAutoLast.clear(); eng._poolSwitchAt.clear(); eng._memberWakeAt.clear(); eng._loginReadAt.clear(); login(id); reading(id, 0.04); eng.onMemberReadingFresh(id, 'login success'); }, spend: (id, inH) => reading(id, 1, inH),
    settled: async () => { const all = [...sessions.values()]; for (let round = 0; round < 3; round++) { await sleep(10); await waitFor(() => eng._offerIdle() && all.every((s) => !s._arFiring), 'every continue to settle'); await ar.whenSettled(); } } };
  return w;
}
/** `ids` stopped (the last one first: its look is the one that is asked), the look held back, then a usable member comes and all of them are moved to it */
async function moved(engine, ids, { gate = null, keep = false, bound = null } = {}) {
  const w = await pool(engine, ids), answer = w.holdLook(), last = ids[ids.length - 1];
  for (const id of [...ids].reverse()) w.refuse(id);
  await waitFor(() => w.looks.length === 1 && w.looks[0] === w.ONE && ids.every((id) => w.far(id)), 'the refusal\'s own look at its account');
  const open = gate ? w.holdGate(gate) : null; if (keep) await w.keep(); if (bound) w.W.flushDeadline = (b = bound) => b;
  w.usable(w.THREE); await waitFor(() => ids.every((id) => w.link(id) === w.THREE), 'the move');
  return { w, answer, open, last };
}
const NEVER_OF = ['if (!over && !ladderJudges(id, x)) {', "if (!over && globalThis.__mvPlant('N')) {", 'never judged again', 'not-judged-behind'];
const NO_LEAVE = ["      const on = goesOnAlready(id, x, target); if (on) { if (on === 'gone') L.ids.delete(id); continue; }\n", "      globalThis.__mvPlant('L');\n", 'the look sets every wait anew', 'look-as-before'];

say('④ the look at the account that refused answers while the move\'s continue is on its way');
{
  const atGate = (engine) => scene(async () => { const { w, answer, open } = await moved(engine, ['a'], { gate: 'a' }); await waitFor(() => w.sessions.get('a')._arFiring, 'the continue at its gate'); await answer(); const wait = w.far('a'), kept = w.onLadder('a'); open(); await w.settled(); const over = !w.eng._ladderOf(w.ONE); w.stop(); return { looked: w.looks.filter((k) => k === w.ONE).length, wait, kept, over, sent: w.sent, left: w.wait('a') ? w.why('a') : null }; });
  leg(async () => {
    const g = await atGate(ENG);
    return () => {
      ok(g.looked === 1 && g.wait && g.sent.join() === 'a' && g.left === null, 'at its gate: the wait stays as it is, the continue is sent once, and no wait is left', g);
      ok(g.kept && g.over, '…its ladder keeps it meanwhile, on the disk too (a restart finds it there), and is over once it was sent: no read more', g);
    };
  });
  const NEVER = engCopy(...NEVER_OF), old = engCopy(...NO_LEAVE);
  leg(async () => {
    const gx = await atGate(old);
    return () => {
      redIf('L', !gx.wait && gx.sent.length === 0 && gx.left === 'account usable again', 'RED CONTROL (the look as it was): the wait is set anew, and the continue that was on its way is dropped', gx);
    };
  });

  const atRecord = (engine) => scene(async () => { const { w, answer } = await moved(engine, ['a'], { keep: true }); await w.kept(); await waitFor(() => w.sessions.get('a')._arFiring && !w.wait('a'), 'the record on its way'); await answer(); const meanwhile = w.wait('a'); w.letGo(); await w.settled(); w.stop(); return { meanwhile: !!meanwhile, sent: w.sent, left: w.wait('a') ? w.why('a') : null, said: w.logs.filter((l) => /re-armed/.test(l)).length }; });
  leg(async () => {
    const r = await atRecord(ENG);
    return () => {
      ok(!r.meanwhile && r.sent.join() === 'a' && r.left === null && r.said === 0, 'with its record on the way to the disk: no wait is set beside it, and it is sent once', r);
    };
  });
  leg(async () => {
    const rx = await atRecord(old);
    return () => {
      redIf('L', rx.meanwhile && rx.sent.length === 0, 'RED CONTROL (the look as it was): its record lands, and nothing is sent', rx);
    };
  });

  // two were moved at once: the second waits for its place in the one queue, and the look belongs to it
  const inQueue = (engine) => scene(async () => { const { w, answer, open } = await moved(engine, ['a', 'b'], { gate: 'a' }); await waitFor(() => w.sessions.get('a')._arFiring, 'the first at its gate'); const queued = !w.eng._offerIdle() && !w.sessions.get('b')._arFiring; await answer(); const wait = w.far('b'); open(); await w.settled(); w.stop(); return { queued, wait, sent: w.sent, left: w.wait('b') ? w.why('b') : null }; });
  leg(async () => {
    const q = await inQueue(ENG);
    return () => {
      ok(q.queued && q.wait && q.sent.join() === 'a,b' && q.left === null, 'in the queue behind another one\'s: its wait stays as it is, and both are sent, once each', q);
    };
  });
  leg(async () => {
    const qx = await inQueue(engCopy('const soon = session._arFiring || _offerQueue.some((q) => q.id === id);', "const soon = session._arFiring || (globalThis.__mvPlant('Q'), false);", 'the queue not looked at', 'queue-unseen'));
    return () => {
      redIf('Q', qx.queued && qx.sent.join() === 'a' && qx.left === 'account usable again', 'RED CONTROL (its place in the queue not looked at): the wait is set anew, and its place is given up', qx);
    };
  });

  const after = (engine) => scene(async () => { const { w, answer } = await moved(engine, ['a']); await waitFor(() => w.sent.length === 1, 'the continue'); await w.settled(); await answer(); await w.settled(); w.stop(); return { sent: w.sent, left: w.wait('a') ? w.why('a') : null }; });
  leg(async () => {
    const f = await after(ENG);
    return () => {
      ok(f.sent.join() === 'a' && f.left === null, 'the continue was sent before the look answers: no wait is set for a conversation that goes on', f);
    };
  });
  leg(async () => {
    const fx = await after(old);
    return () => {
      redIf('L', fx.sent.join() === 'a' && fx.left === 'account usable again', 'RED CONTROL (the look as it was): a wait stands over a conversation that goes on', fx);
    };
  });

  // owed, since the storage kept its record past the bound: the look waits for it too
  const owed = (engine) => scene(async () => {
    const { w, answer } = await moved(engine, ['a'], { keep: true, bound: 200 }); await w.kept(); await waitFor(() => w.ar.owes('a'), 'the record past its bound'); const before = w.sent.length; await answer(); const wait = w.far('a');
    await w.answers(); w.ar.tick(); await w.settled(); await sleep(60); w.stop(); return { before, wait, sent: w.sent, left: w.wait('a') ? w.why('a') : null, over: !w.eng._ladderOf(w.ONE) };
  });
  leg(async () => {
    const o = await owed(ENG);
    return () => {
      ok(o.before === 0 && o.wait && o.sent.join() === 'a' && o.left === null && o.over, 'owed, since the storage kept its record past the bound: the wait stays as it is, and it is sent once when the storage answers', o);
    };
  });
  leg(async () => {
    const ox = await owed(engCopy("if (!soon && !getAutoResume()?.owes?.(id)) return false;", "if (!soon && globalThis.__mvPlant('O')) return false;", 'what is owed not looked at', 'owed-unseen'));
    return () => {
      redIf('O', !ox.wait && ox.left === 'account usable again', 'RED CONTROL (what is owed not looked at): the wait is set anew, and what was owed is given up', ox);
    };
  });

  // …and where that continue is not sent after all, the look's word is not lost: judged behind it, the account usable
  const refused = (engine) => scene(async () => { const { w, answer, open } = await moved(engine, ['a'], { gate: 'a' }); await waitFor(() => w.sessions.get('a')._arFiring, 'the continue at its gate'); await answer(); open(false); await w.settled(); await sleep(60); const near = w.wait('a'), why = w.why('a'), before = w.sent.length; if (near && near < Date.now() + HOUR) { w.ar.tick(near + AR.GRACE_MS + 1000); await w.settled(); } w.stop(); return { before, soon: !!near && near < Date.now() + 60e3, why, sent: w.sent }; });
  leg(async () => {
    const n = await refused(ENG);
    return () => {
      ok(n.before === 0 && n.soon && n.why === 'account usable again' && n.sent.join() === 'a', 'its gate says no: judged again behind it, its account usable, it waits less than a minute and goes on once', n);
    };
  });
  leg(async () => {
    const nx = await refused(NEVER);
    return () => {
      redIf('N', !nx.soon && nx.sent.length === 0, 'RED CONTROL (left alone for good): it stands still until its wait of hours is over', nx);
    };
  });
  // the look may say something else than «usable»: a nearer end of the limit
  const nearer = (engine) => scene(async () => { const { w, answer, open } = await moved(engine, ['a'], { gate: 'a' }); await waitFor(() => w.sessions.get('a')._arFiring, 'the continue at its gate'); await answer(() => { w.spend(w.ONE, 2); w.spend(w.THREE); }); open(false); await w.settled(); await sleep(60); w.stop(); return { inH: Math.round((w.wait('a') - Date.now()) / HOUR), sent: w.sent.length }; });
  leg(async () => {
    const h = await nearer(ENG), hx = await nearer(NEVER);
    return () => {
      ok(h.sent === 0 && h.inH === 2, 'its gate says no, and the look says that the limit ends in two hours: the wait of eight is set right', h);
      redIf('N', hx.inH === 8, 'RED CONTROL (left alone for good): it waits the eight hours', hx);
    };
  });
  // a person's press on a conversation with no wait at all (no reset known), that is not sent: the ladder still has it
  const noWait = (engine) => scene(async () => { const { w, answer } = await moved(engine, ['a'], { gate: 'a' }); const s = w.sessions.get('a'); await waitFor(() => s._arFiring, 'the continue at its gate'); w.ar._armed.delete('a'); await answer(); s._arFiring = false; await sleep(60); w.stop(); return { soon: !!w.wait('a') && !w.far('a'), why: w.why('a') }; });
  leg(async () => {
    const v = await noWait(ENG), vx = await noWait(NEVER);
    return () => {
      ok(v.soon && v.why === 'account usable again', 'a conversation with no wait of its own, its press not sent: judged behind it all the same', v);
      redIf('N', !vx.soon, 'RED CONTROL (left alone for good): nobody looks at it again', vx);
    };
  });

  // a person writes while the record is out, and the look has answered: the turn that runs then says what comes next, no wait is set over it
  const wrote = (engine) => scene(async () => { const { w, answer } = await moved(engine, ['a'], { keep: true }), s = w.sessions.get('a'); await w.kept(); await waitFor(() => s._arFiring && !w.wait('a'), 'the record on its way'); await answer(); w.ar.noteRecovered('a', 'user sent a prompt'); s._isStreaming = true; w.letGo(); await w.settled(); await sleep(60); w.stop(); return { sent: w.sent.length, left: w.wait('a') ? w.why('a') : null }; });
  leg(async () => { const p = await wrote(ENG); return () => ok(p.sent === 0 && p.left === null, 'a person wrote meanwhile: nothing is sent, and no wait is set over the turn that runs', p); });
  leg(async () => { const x = await wrote(engCopy('|| s._isStreaming || s._turnPersonStop === true;', "|| (globalThis.__mvPlant('W'), false);", 'a running turn not looked at', 'turn-unseen')); return () => redIf('W', x.left === 'account usable again', 'RED CONTROL (the running turn not looked at): the look sets a wait again that the person had ended', x); });
  // two on a ladder that gave up, one of them with a continue on its way: a filed reading frees the one, and the other is not forgotten
  const two = (engine, then = null) => scene(async () => {
    const w = await pool(engine, ['a', 'b', 'c']), [a, b] = [w.sessions.get('a'), w.sessions.get('b')], model = 'claude-fable-5'; for (const s of [a, b]) { s._stoppedBy = stopAt(Date.now(), Date.now() + 8 * HOUR); w.eng._scheduleWallProbe(s, w.P, model, 3, { once: true }); }
    const L = w.eng._ladderOf(w.ONE), both = L.ids.size; clearTimeout(L.timer); L.timer = null; L.gaveUp = true; b._arFiring = true;
    const sec = Math.floor(Date.now() / 1000); USAGE.writeCacheObject({ cacheDir: w.cacheDir, key: w.ONE, obj: { fetchedAt: Date.now(), source: 'on-demand', fiveHour: { utilization: 0.05, resetsAt: sec + 4 * 3600 }, sevenDay: { utilization: 0.1, resetsAt: sec + 3 * 86400 } }, measuredAt: Date.now(), source: 'on-demand', familyOf: () => null, backend: 'claude' });
    await waitFor(() => w.wait('a'), 'the filed reading to be heard'); if (then) { const r = await then(w, b); w.stop(); return r; }
    const meanwhile = w.wait('b'); b._arFiring = false; await sleep(120); w.stop();
    return { both, a: w.why('a'), meanwhile, b: w.why('b'), over: !w.eng._ladderOf(w.ONE) };
  });
  leg(async () => { const p = await two(ENG); return () => ok(p.both === 2 && p.a === 'account usable again' && p.meanwhile === null && p.b === 'account usable again' && p.over, 'two on a ladder that gave up: a filed reading frees the one, and the other, whose continue is on its way, is judged behind it', p); });
  leg(async () => { const x = await two(engCopy('if (changed || !L.ids.size) { if (!L.ids.size) {', "if (changed || !L.ids.size) { if (globalThis.__mvPlant('G')) {", 'the whole ladder let go', 'ladder-let-go')); return () => redIf('G', x.a === 'account usable again' && x.b === null, 'RED CONTROL (the whole ladder let go): nobody looks at the other again', x); });
  // …and that give-up is over for the one behind too: who stops on that account next is read for, and so is the one behind itself where its check knows nothing
  const ladder = (w) => { const L = w.eng._ladderOf(w.ONE); return L ? { on: [...L.ids.keys()].sort().join(), next: !!L.timer, gaveUp: !!L.gaveUp } : null; };
  const joins = (w) => { const c = w.sessions.get('c'); c._stoppedBy = stopAt(Date.now(), Date.now() + 8 * HOUR); hush(() => w.eng._scheduleWallProbe(c, w.P, 'claude-fable-5', 1, { once: true })); return ladder(w); };
  const unknown = async (w, b) => { for (const id of [w.ONE, w.TWO]) fs.writeFileSync(path.join(w.cacheDir, id + '.json'), JSON.stringify({ fetchedAt: Date.now(), source: 'on-demand', fiveHour: { utilization: 1, status: 'limited' }, sevenDay: { utilization: 0.1 } })); b._arFiring = false; await sleep(120); return { ...ladder(w), wait: w.wait('b') }; };
  leg(async () => { const p = await two(ENG, joins); return () => ok(p && p.on === 'b,c' && p.next && !p.gaveUp, 'a third one stops there meanwhile: its account\'s next look is asked for, that ladder did not stay given up', p); });
  leg(async () => { const x = await two(engCopy("_ladders.set(String(key), { rung: 1, timer: null, ids: L.ids, nextAt: Date.now() + WALL_PROBE_BACKOFF[1], gaveUp: false });", "globalThis.__mvPlant('G2');", 'the ladder stays given up', 'give-up-stays'), joins); return () => redIf('G2', x && x.gaveUp && !x.next, 'RED CONTROL (it stays given up): nobody looks for the third one', x); });
  leg(async () => { const p = await two(ENG, unknown); return () => ok(p && p.on === 'b' && p.next && !p.gaveUp && !p.wait, 'its check knows nothing of its account by then: the next look is asked for', p); });
  leg(async () => { const x = await two(engCopy('if (!L.timer && !L.gaveUp && !L.reading) scheduleWallProbe(s, x.scope, x.model, 1, { once: true });', "globalThis.__mvPlant('G3');", 'no look asked', 'no-look-behind'), unknown); return () => redIf('G3', x && x.on === 'b' && !x.next && !x.gaveUp, 'RED CONTROL (none asked): a ladder with no look to come, and nobody is told', x); });
  // a pool that waits by its owner's setting: its wait is off while the record is out, and it is no «goes on already»
  const waits = async (Mod) => { const w = await alone(Mod, { bound: 10000 }); w.ar._armed.get('m1').cause = { kind: 'pool-waits' }; w.s._stoppedBy = { kind: 'pool-waits', at: Date.now(), memberId: null, said: null }; await w.keep(); hush(() => w.ar.fireNow('m1', 'a pool move')); await w.kept(); const says = w.ar.goesOn('m1'); await w.answers(); await w.ar.whenSettled(); w.stop(); return says; };
  leg(async () => { const p = await waits(AR); return () => ok(p === false, 'a pool that waits by its owner\'s setting, its record out: it does not «go on already»', p); });
  leg(async () => { const x = await waits(arCopy('armed.get(id) || (flying.get(id) || {}).arm);', "globalThis.__mvPlant('F') && armed.get(id));", 'the wait that is off not seen', 'arm-unseen')); return () => redIf('F', x === true, 'RED CONTROL (the wait that is off not looked at): its ladder lets it go', x); });
  await judged();
}

say('⑤ moved a second time while the record of its continue is on the way');
{
  const run = (engine) => scene(async () => {
    const { w } = await moved(engine, ['a'], { keep: true }); await w.kept(); await waitFor(() => w.sessions.get('a')._arFiring && !w.wait('a'), 'the record on its way');
    w.spend(w.THREE); w.usable(w.TWO); await waitFor(() => w.link('a') === w.TWO, 'the second move');
    w.letGo(); await w.settled(); await sleep(60); await w.settled(); w.stop();
    return { sent: w.sent, wait: w.far('a'), moved: w.logs.some((l) => /nothing was sent \(account-moved\)/.test(l)) };
  });
  leg(async () => {
    const r = await run(ENG);
    return () => {
      ok(r.moved && r.sent.join() === 'a' && !r.wait, 'the one booked on the account it left is not sent, and the second move\'s own is, once', r);
    };
  });
  leg(async () => {
    const x = await run(engCopy('  if (stamp == null) { behind(); return false; }', "  if (stamp == null) { globalThis.__mvPlant('M'); return false; }", 'the second move asks nothing', 'second-move-silent'));
    return () => {
      redIf('M', x.moved && x.sent.length === 0 && x.wait, 'RED CONTROL (the second move asks nothing): it stands still on a usable account', x);
    };
  });
  // …and while the first one's is at its gate, which then says no
  const atGate = (engine, meanwhile = null) => scene(async () => {
    const { w, open } = await moved(engine, ['a'], { gate: 'a' }); await waitFor(() => w.sessions.get('a')._arFiring, 'the continue at its gate');
    w.spend(w.THREE); w.usable(w.TWO); await waitFor(() => w.link('a') === w.TWO, 'the second move'); if (meanwhile) await meanwhile(w); open(false); await w.settled(); await sleep(60); await w.settled(); w.stop();
    return { sent: w.sent, wait: w.far('a') };
  });
  leg(async () => {
    const g = await atGate(ENG);
    return () => {
      ok(g.sent.join() === 'a' && !g.wait, 'the first one\'s gate says no, and the second move\'s own goes, once', g);
    };
  });
  leg(async () => {
    const gx = await atGate(engCopy("if (s0 && s0._arFiring) { behind(); return false; } }", "if (s0 && s0._arFiring) { globalThis.__mvPlant('M2'); return false; } }", 'a move at the gate asks nothing', 'move-at-gate-silent'));
    return () => {
      redIf('M2', gx.sent.length === 0 && gx.wait, 'RED CONTROL (that move asks nothing): it stands still on a usable account', gx);
    };
  });
  // …and where a person's own (a press, many at once) is on its way in its place before that has ended: the move's is let go
  const pressed = async (w) => { const was = w.ar.asksItself; w.ar.asksItself = () => false; await sleep(40); w.ar.asksItself = was; };
  leg(async () => { const p = await atGate(ENG, pressed); return () => ok(p.sent.length === 0 && p.wait, 'a person\'s own came in its place: nothing goes on by itself behind that', p); });
  leg(async () => { const x = await atGate(engCopy('if (session._arFiring && !getAutoResume()?.asksItself?.(id)) _movesBehind.delete(id);', "globalThis.__mvPlant('T2');", 'the note kept behind a press', 'note-kept'), pressed); return () => redIf('T2', x.sent.join() === 'a', 'RED CONTROL (it is kept): a turn starts behind the person\'s own', x); });
  // …and while a PERSON's continue of it is on its way (a press, many at once), which they then stop: nothing goes on behind that
  const theirs = (engine) => scene(async () => {
    const w = await pool(engine, ['a']), s = w.sessions.get('a'); w.holdLook(); w.refuse('a'); await waitFor(() => w.looks.length === 1 && w.far('a'), 'the refusal\'s own look at its account');
    s._arFiring = true; w.usable(w.THREE); await waitFor(() => w.link('a') === w.THREE, 'the move'); await sleep(30); s._arFiring = false; await w.settled(); await sleep(60); await w.settled(); w.stop(); return { sent: w.sent.length, wait: w.far('a') };
  });
  leg(async () => { const p = await theirs(ENG); return () => ok(p.sent === 0 && p.wait, 'a person\'s own continue at its gate, then stopped by them: the move asks nothing behind it', p); });
  leg(async () => { const both = anchored(anchored(ENGSRC, 'getAutoResume()?.asksItself?.(id) !== true) return;', "(globalThis.__mvPlant('T'), !s0._arFiring)) return;", 'whose it is not asked'), 'if (session._arFiring && !getAutoResume()?.asksItself?.(id)) _movesBehind.delete(id);', '', 'nor while it waits'), x = await theirs(MUT.load('src/server/usage-pool-engine.js', both, 'whose-unasked')); return () => redIf('T', x.sent === 1, 'RED CONTROL (whose it is asked in neither place): a turn starts after the person stopped it', x); });
  await judged();
}

report();
