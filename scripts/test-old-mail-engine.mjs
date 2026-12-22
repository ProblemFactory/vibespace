#!/usr/bin/env node
// test-old-mail-engine — r9873 U3b (lane lg-providers; 主开发 r10434 lines 1 and 2, (i) and (ii)): THE OLDER MAILS' RUN's DRIVER
// (src/server/old-mail-engine.js) over the run's REAL files (src/old-mail-files.js) in a scratch folder, each hub with its own store writer, and a stand-in mailbox
// (made-up ids, no vendor, no account of anyone's). Every leg's ask is counted.
//   ① A WHOLE RUN to its end: every mail kept or ended; the state on disk holds ONLY the exceptions (a kept mail has no row), named by the
//      account's id inside its own folder; the end said ONCE.
//   ② A STOP BETWEEN AN ASK AND ITS WRITE (the hub dies: its writer stopped, what was only owed lost), then a NEW store and driver on the
//      same folder (a restart, a new process's mark): the ONE ask in flight is asked again, never two — and a stop after a KEPT mail's ask
//      repeats none (the part is kept: not owed).
//   ③ TWO HUBS ON ONE DATA FOLDER (two stores, two writers, two marks): one asks, the other HOLDS («another-hub») and asks nothing; the
//      first's process gone → the second takes the NEXT generation and asks; the first then asks nothing more; two takers of one
//      generation at once — this process and a CHILD hub (two processes, two writers) → exactly one wins (an exclusive create). RED: no
//      owner check just before the ask (a takeover during the step).
//   ④ A REAL PROCESS's MARK (src/proc-identity.js): a live child's mark holds the run; the child gone, the run is taken.
//   ⑤ AN EXCEPTION's WRITE THAT DID NOT LAND: the run holds («store-error») and asks nothing more until lifted. RED: the write's answer
//      not read (the run asks on).
//   ⑥ THE HUB's ONE RUNNING PLACE: a second account waits while the first runs; the first held → the second BECOMES the running one; the
//      first lifted waits behind it.
//   ⑦ THE REMOVAL: the run's state and every owner mark dropped (the engine's dropLive calls the door at «removed»).
// U3c unit B (主开发 r11120), each with its RED:
//   ⑧ B1 ONE DRIVER A PROCESS: a second refused by name, a closed one frees the slot — RED: two drivers count their own six (twelve)
//   ⑨ B2 ONE ASK = ONE CALL, OR ITS CALLS TOLD: told or at the worst case, never past six — RED: the told calls not read
//   ⑩ B3 THE END ONLY AFTER ITS WRITE LANDED: a refused landing is forgotten, the next read the disk's — RED: «done» from memory
//   ⑪ B4 NOT READ IS NEVER EMPTY: a page that throws holds by name — RED: the step rejects; an unreadable state is never written over
//   ⑫ B5 THE OWNER's VERDICT OFF THE LOOP: awaited, of the top mark alone — RED: a promise handed to the PURE verdict
//   ⑬ B6 A PERSON's OWN READS counted in the same minute — RED: the run asks a seventh call
//   ⑭ B8 THE REAL-FILES LEG: three takeovers by hubs of their own (real processes, real marks, the asynchronous verdict) — a live one
//      holds, a gone one is taken, the marks below pruned — RED: the prune left out (the marks grow); every child ended by its handle
//      on every way out (r11290 Q1)
//   ⑮ r11290 M2: a read owed before an ask (the labels listing) only where the step itself would ask — RED: the door ahead of the gates;
//      Q2: an account with no state gets no owner mark and no listing — RED: the owner before the state
// r11335 (the short round on unit B's cure), each with its RED:
//   ⑯ P1 THE COUNT IS THE LAW AT THE LIVE READ TOO: a person's opens noted while the ask is in flight fill the minute — the live read is
//      put off (nothing struck, the mail asked again later) — RED: the live read goes, the seventh call (e26f95f01); N2 a scope the run
//      can only hold, answered at the prepare door, is the DRIVER's hold: the place given up, a second account runs — RED: a wait of the
//      step (e26f95f01's form: the place never given back); P5 a failed process listing (no kernel process table) kept until the next
//      start — RED: each owner check lists again (e26f95f01)
// r11390 (the small follow):
//   ⑰ (1) THE MINUTE IS THE LAW TO THE LAST CALL: the live read reserved at ITS worst (a refresh inside it) — five in the minute, the
//      live read put off — RED: one reserved, the live read goes and refreshes: the seventh call (165885564)
// U3c unit C (主开发 r11120 C4; r10434 (iv)), each with its RED:
//   ⑱ A HOLD THAT LIFTS BY ITSELF: the vendor's stated wait, else 15 minutes doubling; the count and the instant IN THE STATE; the sixth
//      meeting with no change ENDS the run under the hold's name (at most six asks a hold) — RED: the hold met for ever, no count
//   ⑲ A RESTART reads the count back (nothing asked before its instant, the count goes on); an ask that moves on clears it
//   ⑳ A RUN WHOSE OWN MARK IS GONE with none later ends QUIETLY («account-gone»: nothing written) — RED: «another hub», held for ever
// U3c unit C's follow (主开发 r11839), each with its RED:
//   ⑱b M1 TWO HOLDS THAT LIFT BY THEMSELVES, MET IN TURN, ARE ONE COUNT: the sixth meeting ends the run under the class met then — RED:
//      the count of the same hold only (4a286acee): the run asks for ever
//   ㉑ M4 SIX CALLS IN ANY MINUTE OF THE INSTANTS THEY LEAVE: an ask whose third call leaves twenty seconds late keeps it in the minute —
//      RED: the calls stamped at the ask's start (4a286acee): a seventh call in one minute of send instants
// Run: node scripts/test-old-mail-engine.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import './scratch.mjs';   // §113's order: the first import after node's own
import { anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const CS = require(path.join(REPO, 'src/channel-store.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const OMR = require(path.join(REPO, 'src/old-mail-run.js'));
const OMF = require(path.join(REPO, 'src/old-mail-files.js'));
const PI = require(path.join(REPO, 'src/proc-identity.js'));
const REL = 'src/server/old-mail-engine.js';
const SRC = fs.readFileSync(path.join(REPO, REL), 'utf8');
const E = require(path.join(REPO, REL));
const MUT = mutantCopies('old-mail-engine', REPO);
const copy = (a, b, what, tag) => MUT.load(REL, anchored(SRC, a, b, what), `ome-${tag}`);
// U3c unit B (主开发 r11120 B1): ONE DRIVER A PROCESS — a module refuses a second while one lives. The suite closes a module's driver
// before it makes the next (a hub's restart: the old process is gone), and a leg that plays a SECOND LIVE HUB loads a copy of the module
// (E2: another process's module, its own one driver)
const lastOf = new Map();
const runsOf = (mod, opts) => { const prev = lastOf.get(mod); if (prev) prev.close(); const R = mod.createOldMailRuns(opts); lastOf.set(mod, R); return R; };
const E2 = MUT.load(REL, SRC, 'ome-second-hub', { same: true });   // a deliberate UNPATCHED copy: another process's module, as it is
const { ok, report } = checker();
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'old-mail-engine-'));
let n = 0;
const tmp = (tag) => { const d = path.join(ROOT, `${tag}-${n++}`); fs.mkdirSync(d, { recursive: true }); return d; };
const J = (x) => JSON.stringify(x);
const openStore = (dir) => { const w = SW.create({ log: quiet }); return { w, st: OMF.createOldMailFiles({ dir, writer: () => w, segOf: (id) => CS.safeSeg(id) }) }; };   // one hub: the run's files through ITS OWN store writer
const shut = (o) => { try { o.w.stop(); } catch { } };
const ACC = 'gm-a1';
// the stand-in mailbox: each mail's reply by its kind (classify's answers — the adapter's own judgements)
const REPLY = { odd: { status: 500 }, shared: { code: 'forbidden', status: 403 }, own: { code: 'forbidden', status: 403, reason: 'own-reason' }, gone: { status: 404 }, rate: { code: 'rate-limited', status: 429 } };
const box = (kinds) => ({ ids: kinds.map((_, i) => `m${i}`), kind: Object.fromEntries(kinds.map((k, i) => [`m${i}`, k])), kept: new Set(), asked: {} });
const KINDS = ['kept', 'odd', 'kept', 'shared', 'kept', 'gone', 'own', 'kept', 'kept', 'odd'];
const doors = (b, { onAsk = null } = {}) => ({
  page: async (cursor, n0) => { const from = cursor === null ? 0 : b.ids.indexOf(cursor) + 1; return b.ids.slice(from).filter((id) => !b.kept.has(id)).slice(0, n0).map((id) => ({ id, keptPart: false })); },
  ask: async (id) => { b.asked[id] = (b.asked[id] || 0) + 1; const k = b.kind[id]; const reply = k === 'kept' ? { ok: true } : REPLY[k]; if (k === 'kept') b.kept.add(id); if (onAsk) await onAsk(id); return reply; },
  live: async () => true,
});
const total = (b) => Object.values(b.asked).reduce((x, y) => x + y, 0);
async function drive(R, acc, b, clock, { max = 400, onAsk = null } = {}) {
  const d = doors(b, { onAsk });
  let said = 0, v = null;
  for (let i = 0; i < max; i++) {
    v = await R.step(acc, d);
    if (v.done) { if (v.said) said++; const again = await R.step(acc, d); if (again.said) said++; return { v, said }; }
    if (v.wait === 'set-aside') { clock.t = v.until; continue; }
    if (v.asked !== undefined) { clock.t += 10e3; continue; }
    if (v.wait === 'pages') continue;
    if (v.wait === 'hub-minute') { clock.t += 10e3; continue; }   // the hub's six asks a minute: the clock moves on
    return { v, said };
  }
  return { v: { forEver: true }, said };
}
const startState = async (st, acc = ACC) => st.oldMailWrite(acc, OMR.stateNew(), { land: true });   // THE START (U3c's): one state written
const markA = { pid: 1001, start: 'l1001', bootId: 'boot' }, markB = { pid: 1002, start: 'l1002', bootId: 'boot' };
const verdicts = (live) => (m) => (live.has(m.pid) ? 'same' : 'gone');

try {
// ═══ ① A WHOLE RUN ═══
console.log('① a whole run to its end: every mail kept or ended; the state holds only the exceptions; the end said once');
let baseline;
{
  const dir = tmp('whole'), o = openStore(dir), clock = { t: 1e6 }, b = box(KINDS);
  const R = runsOf(E, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  await startState(o.st);
  const r = await drive(R, ACC, b, clock);
  await o.w.durable(path.join(dir, ACC, OMR.STATE_FILE));
  const disk = JSON.parse(fs.readFileSync(path.join(dir, ACC, OMR.STATE_FILE), 'utf8'));
  const rows = Object.keys(disk.rows), notKept = b.ids.filter((id) => !b.kept.has(id));
  baseline = { ...b.asked };
  const owners = fs.readdirSync(path.join(dir, ACC)).filter((f) => f.startsWith(OMR.OWNER_PREFIX));
  ok(r.v.done === true && r.said === 1 && b.ids.every((id) => b.kept.has(id) || (disk.rows[id] && OMR.hasEnd(disk.rows[id].end))),
    `the run ENDS with every mail kept or ended, the end said ONCE (${r.said}); counts ${J(r.v.counts)}`, r.v);
  ok(rows.length === notKept.length && rows.every((id) => !b.kept.has(id)) && disk.kept === b.kept.size && owners.length === 1,
    `the state on disk holds ONLY the exceptions — ${rows.length} rows for ${b.ids.length} mails (${b.kept.size} kept, no row), at <the account's id>/${OMR.STATE_FILE}, ${fs.statSync(path.join(dir, ACC, OMR.STATE_FILE)).size} bytes; one owner mark (${owners.join(' ')})`, { rows, kept: disk.kept });
  shut(o);
}

// ═══ ② A STOP BETWEEN AN ASK AND ITS WRITE ═══
console.log('② a stop between an ask and its write, then a restart on the same folder: the ONE ask in flight again, never two');
async function stopLeg(stopKind) {
  const dir = tmp(`stop-${stopKind}`), o1 = openStore(dir), clock = { t: 1e6 }, b = box(KINDS);
  let stopped = false, stopId = null;
  const s1 = Object.create(o1.st);
  s1.oldMailWrite = (a, st, opts) => (stopped ? Promise.resolve(false) : o1.st.oldMailWrite(a, st, opts));   // after the stop nothing of it is written
  const R1 = runsOf(E, { files: s1, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  await startState(o1.st);
  const first = await drive(R1, ACC, b, clock, { onAsk: (id) => { if (!stopped && b.kind[id] === stopKind) { stopped = true; stopId = id; } } });
  o1.w.forget(path.join(dir, ACC, OMR.STATE_FILE)); o1.w.stop();   // THE HUB DIES: its writer stops, what was only owed is lost
  const o2 = openStore(dir);
  const R2 = runsOf(E, { files: o2.st, self: markB, verdictOf: verdicts(new Set([1002])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const second = await drive(R2, ACC, b, clock);
  const extra = b.ids.filter((id) => (b.asked[id] || 0) !== (baseline[id] || 0));
  shut(o2);
  return { first: first.v, second: second.v, extra, stopId, asked: { ...b.asked } };
}
{
  const odd = await stopLeg('odd'), kept = await stopLeg('kept');
  ok(odd.first.hold === 'store-error' && odd.second.done === true && odd.extra.length === 1 && odd.extra[0] === odd.stopId && odd.asked[odd.stopId] === baseline[odd.stopId] + 1,
    `a stop after an ODD reply's ask, before its strike landed: the restarted run (a new process's mark, the old one gone) asks THAT mail once more (${odd.stopId}: ${odd.asked[odd.stopId]} asks, ${baseline[odd.stopId]} without the stop) and no other — then ends`, odd);
  ok(kept.second.done === true && kept.extra.length === 0,
    'a stop after a KEPT mail\'s ask: its part is kept (not owed) — the restarted run asks nothing twice, though its cursor\'s move was lost', kept);
}

// ═══ ③ TWO HUBS ON ONE DATA FOLDER ═══
console.log('③ two hubs on one data folder: one asks, the other holds; a gone owner taken by the next generation; one taker wins');
{
  const dir = tmp('two'), oA = openStore(dir), oB = openStore(dir), clock = { t: 1e6 }, live = new Set([1001, 1002]);
  const bA = box(KINDS), dA = doors(bA);
  const RA = runsOf(E, { files: oA.st, self: markA, verdictOf: verdicts(live), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const RB = runsOf(E2, { files: oB.st, self: markB, verdictOf: verdicts(live), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  await startState(oA.st);
  const a1 = await RA.step(ACC, dA);
  const before = total(bA);
  const b1 = await RB.step(ACC, dA);
  ok(a1.asked !== undefined && b1.hold === 'another-hub' && total(bA) === before, `the first hub takes the run and asks (${J(a1)}); the second finds a LIVE owner: it HOLDS («another-hub») and asks nothing (${J(b1)})`);
  live.delete(1001);   // the first hub's process is gone
  RB.lift(ACC);
  const b2 = await RB.step(ACC, dA);
  const gens = fs.readdirSync(path.join(dir, ACC)).filter((f) => f.startsWith(OMR.OWNER_PREFIX)).sort();
  ok(gens.length === 1 && gens[0] === `${OMR.OWNER_PREFIX}2`, `THE MARKS DO NOT GROW FOR GOOD (r10956 S4): after the take only the newest generation stands (${gens.join(' ')}) — the gone owner's mark went with it`);
  ok(b2.asked !== undefined && RB.ownerOf(ACC) === 2, `the first's process gone: the second takes the NEXT generation (${gens.join(' ')}) and asks (${J(b2)})`);
  const before2 = total(bA);
  const a2 = await RA.step(ACC, dA);
  ok(a2.hold === 'another-hub' && total(bA) === before2, `the first, judged again, finds a generation after its own: it HOLDS and asks nothing (${J(a2)})`);
  // two takers of one generation AT ONCE — as two hubs are: two PROCESSES, each with its own writer (the writer names its temp by its
  // process id, so one process's two writers would share one temp file — no fair race). This process and a child hub
  // (scripts/fixtures/old-mail-take-child.cjs) take generation 1 in the same instant: exactly one exclusive create lands
  const dir2 = tmp('race'), oC = openStore(dir2);
  const raceChild = spawn(process.execPath, [path.join(REPO, 'scripts/fixtures/old-mail-take-child.cjs'), dir2, ACC, '1', '1002'], { stdio: ['pipe', 'pipe', 'ignore'], env: { PATH: process.env.PATH || '/usr/bin:/bin' } });
  let childOut = '';
  raceChild.stdout.on('data', (b) => { childOut += String(b); });
  // the child's line, by its own events (its output, or its exit) — no clock of the suite's own (a fast suite holds no wall-clock bound)
  const childLine = (want) => new Promise((z) => {
    const done = () => { raceChild.stdout.off('data', check); z(childOut); };
    const check = () => { if (childOut.includes(want)) done(); };
    raceChild.stdout.on('data', check); raceChild.once('exit', done); check();
  });
  await childLine('ready');
  raceChild.stdin.write('go\n');
  const c = await oC.st.oldMailTake(ACC, 1, markA);
  await childLine('"ok"');
  const childOk = /"ok":true/.test(childOut);
  await new Promise((z) => { if (raceChild.exitCode !== null) z(); else raceChild.once('exit', z); });
  const won = JSON.parse(fs.readFileSync(path.join(dir2, ACC, `${OMR.OWNER_PREFIX}1`), 'utf8'));
  ok(/"ok":(true|false)/.test(childOut) && (c === true) !== childOk && (c === true ? won.pid === 1001 : won.pid === 1002), `two HUBS (two processes, two writers) take ONE generation at once: exactly one wins (this process ${c} / the child hub ${childOk}) — an exclusive create (a hard link) — and the mark on disk is the winner's (pid ${won.pid})`, { c, childOut });
  // RED: no owner check just before the ask — a takeover DURING the step (while the store's page is read) still asks
  const takeDuring = async (R, store2) => {
    const dir3 = tmp('during'), o3 = openStore(dir3), o4 = openStore(dir3), b3 = box(KINDS), live3 = new Set([1001, 1002]);
    const R3 = R(o3.st, live3);
    await startState(o3.st);
    await R3.step(ACC, doors(b3));
    let took = false;
    const d3 = doors(b3);
    const page0 = d3.page;
    d3.page = async (cur, n0) => { if (!took) { took = true; live3.delete(1001); await o4.st.oldMailTake(ACC, 2, markB); } return page0(cur, n0); };
    const before3 = total(b3);
    const v = await R3.step(ACC, d3);
    shut(o3); shut(o4);
    return { v, asked: total(b3) - before3 };
  };
  const mk = (mod) => (st, live3) => runsOf(mod, { files: st, self: markA, verdictOf: verdicts(live3), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const real = await takeDuring(mk(E));
  const noCheck = copy("    const own2 = await ownerOf(account);\n    if (own2.hold === 'account-gone') return gone(account);\n    if (own2.hold) return hold(account, own2.hold);\n", '', 'no owner check before the ask', 'no-owner-check');
  const red = await takeDuring(mk(noCheck));
  ok(real.v.hold === 'another-hub' && real.asked === 0, `a takeover DURING the step (another hub takes the next generation while the store's page is read): the owner is judged again just before the ask — it HOLDS and asks nothing (${J(real.v)})`);
  ok(red.asked === 1, `RED (no owner check just before the ask): the run asks once more after another hub took it — two runs (${J(red.v)})`);
  shut(oA); shut(oB); shut(oC);
}

// ═══ ③b r10956 S1 / S2 / S3 ═══
console.log('③b a refusal names its door; the race leg\'s red; the mark read back after a take');
{
  // S1: a mark that cannot be read holds under ITS OWN name, never «another hub»
  const dir = tmp('unreadable'), o = openStore(dir), clock = { t: 1e6 }, b = box(KINDS);
  await startState(o.st);
  fs.mkdirSync(path.join(dir, ACC), { recursive: true }); fs.writeFileSync(path.join(dir, ACC, `${OMR.OWNER_PREFIX}1`), 'not a mark');
  const R = runsOf(E, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const v = await R.step(ACC, doors(b));
  ok(v.hold === 'owner-unreadable' && total(b) === 0, `a refusal names its door (S1): a mark that cannot be read holds as «owner-unreadable», never «another hub», and nothing is asked (${J(v)})`);
  shut(o);
  // S2: the race leg's red — a take that is not exclusive: the second taker of one generation believes it too (two winners)
  const FREL = 'src/old-mail-files.js', FSRC = fs.readFileSync(path.join(REPO, FREL), 'utf8');
  const loose = MUT.load(FREL, anchored(FSRC, "makeDir: true, exclusive: true, urgent: true, rank: 0 });", "makeDir: true, urgent: true, rank: 0 });", 'a take that is not exclusive'), 'omf-take-loose');
  const twoTakes = async (mod) => {
    const d = tmp('takes'), w1 = SW.create({ log: quiet }), w2 = SW.create({ log: quiet });
    const f1 = mod.createOldMailFiles({ dir: d, writer: () => w1, segOf: (id) => CS.safeSeg(id) }), f2 = mod.createOldMailFiles({ dir: d, writer: () => w2, segOf: (id) => CS.safeSeg(id) });
    const a = await f1.oldMailTake(ACC, 1, markA), b2 = await f2.oldMailTake(ACC, 1, markB);
    try { w1.stop(); } catch { } try { w2.stop(); } catch { }
    return { a, b: b2, mark: JSON.parse(fs.readFileSync(path.join(d, ACC, `${OMR.OWNER_PREFIX}1`), 'utf8')).pid };
  };
  const real = await twoTakes(OMF), red = await twoTakes(loose);
  ok(real.a === true && real.b === 'exists' && real.mark === 1001, `two takers of one generation, one after the other: the first wins, the second MEETS the file — «${real.b}» (${real.a}; the mark ${real.mark})`);
  ok(red.a === true && red.b === true, `RED (a take that is not exclusive — r10956 S2): TWO winners of one generation (${red.a} / ${red.b}; the mark on disk ${red.mark}) — two runs`);
  // S3: the mark READ BACK after a take — files whose take says yes but whose mark is another's (a file system with no links: a check
  // and then a write) — the run is not owned and asks nothing
  const d3 = tmp('readback'), o3 = openStore(d3), b3 = box(KINDS);
  await startState(o3.st);
  const liar = Object.create(o3.st);
  liar.oldMailTake = async (a, g) => { await o3.st.oldMailTake(a, g, markB); return true; };   // the other taker's mark landed, yet «true»
  const mkR = (mod) => runsOf(mod, { files: liar, self: markA, verdictOf: verdicts(new Set([1001, 1002])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const v3 = await mkR(E).step(ACC, doors(b3));
  const noBack = copy("      const marks = await store.oldMailOwners(account);\n      if (!Array.isArray(marks) || marks.some((m) => m && m.unreadable === true)) return { hold: 'owner-unreadable' };   // r11014 T1: a mark that cannot be read back\n      const back = marks.find((m) => m && m.g === g);\n      if (!back || back.pid !== me.pid || back.start !== me.start || back.bootId !== me.bootId) return { hold: 'another-hub' };\n", '', 'no read-back after a take', 'no-read-back');
  const d3r = tmp('readback-red'), o3r = openStore(d3r), b3r = box(KINDS);   // a folder of its own: the first taker's mark stands in d3
  await startState(o3r.st);
  const liarR = Object.create(o3r.st);
  liarR.oldMailTake = async (a, g) => { await o3r.st.oldMailTake(a, g, markB); return true; };
  const v3r = await runsOf(noBack, { files: liarR, self: markA, verdictOf: verdicts(new Set([1001, 1002])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 }).step(ACC, doors(b3r));
  shut(o3r);
  ok(v3.hold === 'another-hub' && total(b3) === 0, `THE MARK READ BACK after a take (S3): a take that said yes while the mark on disk is another's — the run is NOT owned and nothing is asked (${J(v3)})`);
  ok(v3r.asked !== undefined, `RED (no read-back): the run is owned on the take's word alone and asks (${J(v3r)}) — two runs where a file system has no links`);
  shut(o3);
}

// ═══ ③c r11014 T1 ═══
console.log('③c each refusal under its own name once the run is owned: a folder that cannot be listed, a take whose write failed');
{
  const dir = tmp('listing'), o = openStore(dir), clock = { t: 1e6 }, b = box(KINDS);
  await startState(o.st);
  const mkL = (mod) => runsOf(mod, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const listingLeg = async (mod) => {
    const R = mkL(mod), first = await R.step(ACC, doors(b)), before = total(b);
    fs.renameSync(path.join(dir, ACC), path.join(dir, `${ACC}.aside`)); fs.writeFileSync(path.join(dir, ACC), 'not a folder');   // the account's folder now cannot be listed
    clock.t += 10e3;
    const v = await R.step(ACC, doors(b));
    fs.rmSync(path.join(dir, ACC)); fs.renameSync(path.join(dir, `${ACC}.aside`), path.join(dir, ACC));
    return { first, v, asked: total(b) - before };
  };
  const real = await listingLeg(E);
  const red = await listingLeg(copy("      if (after) { owners.delete(account); return { hold: after === 'unreadable' ? 'owner-unreadable' : after === 'gone' ? 'account-gone' : 'another-hub' }; }   //", "      if (after) { owners.delete(account); return { hold: 'another-hub' }; }   //", 'a failed listing said as another hub (3463810d6)', 'listing-another-hub'));
  ok(real.first.asked !== undefined && real.v.hold === 'owner-unreadable' && real.asked === 0, `AN OWNED RUN WHOSE FOLDER CANNOT BE LISTED holds under its OWN name and asks nothing (r11014 T1): ${J(real.v)}`);
  ok(red.v.hold === 'another-hub', `RED (3463810d6): the same listing said as «another hub» — a person looks for a second VibeSpace that is not there (${J(red.v)})`);
  // a take whose write failed for another reason than «it exists» — the store's name
  const d2 = tmp('take-failed'), o2 = openStore(d2), b2 = box(KINDS);
  await startState(o2.st);
  const failing = Object.create(o2.st);
  failing.oldMailTake = async () => 'failed';
  const v2 = await runsOf(E, { files: failing, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 }).step(ACC, doors(b2));
  ok(v2.hold === 'store-error' && total(b2) === 0, `A TAKE WHOSE WRITE FAILED (not «it exists») holds under the store's name and asks nothing (${J(v2)})`);
  shut(o); shut(o2);
}

// ═══ ④ A REAL PROCESS's MARK ═══
console.log('④ a real process\'s mark (src/proc-identity.js): a live child holds the run; gone, the run is taken');
{
  const child = spawn('sleep', ['30'], { stdio: 'ignore', env: { PATH: process.env.PATH || '/usr/bin:/bin' } });
  const exited = new Promise((z) => child.once('exit', z));
  const markC = { pid: child.pid, start: PI.startTokenOf(child.pid).token, bootId: PI.bootToken() };
  const self = { pid: process.pid, start: PI.startTokenOf(process.pid).token, bootId: PI.bootToken() };
  const dir = tmp('real'), o = openStore(dir), clock = { t: 1e6 }, b = box(KINDS);
  await startState(o.st);
  const took = await o.st.oldMailTake(ACC, 1, markC);
  const R = runsOf(E, { files: o.st, self, verdictOf: (m) => PI.tokenVerdict(m.pid, m.start, m.bootId), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const v1 = await R.step(ACC, doors(b));
  child.kill('SIGKILL'); await exited;
  R.lift(ACC);
  const v2 = await R.step(ACC, doors(b));
  ok(took === true && !!markC.start && v1.hold === 'another-hub' && v2.asked !== undefined && R.ownerOf(ACC) === 2,
    `a live child's mark (its pid and its start, read from the process table) holds the run (${J(v1)}); the child gone, the run is taken by the next generation and asks (${J(v2)})`);
  shut(o);
}

// ═══ ⑤ AN EXCEPTION's WRITE THAT DID NOT LAND ═══
console.log('⑤ an exception\'s write that did not land: the run holds and asks nothing more until lifted');
async function failLeg(mod) {
  const dir = tmp('fail'), o = openStore(dir), clock = { t: 1e6 }, b = box(['odd', 'kept', 'kept', 'kept']);
  const s = Object.create(o.st);
  s.oldMailWrite = (a, st, opts) => (opts && opts.land ? Promise.resolve(false) : o.st.oldMailWrite(a, st, opts));
  await startState(o.st);
  const R = runsOf(mod, { files: s, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const out = [];
  for (let i = 0; i < 4; i++) { out.push(await R.step(ACC, doors(b))); clock.t += 10e3; }
  shut(o);
  return { out, asks: total(b) };
}
{
  const real = await failLeg(E);
  ok(real.out[0].hold === 'store-error' && real.asks === 1 && real.out.slice(1).every((v) => v.hold === 'store-error' && v.still === true),
    `the first mail's strike did not land: the run HOLDS («store-error») and asks nothing more (${real.asks} ask in four steps) until a lift`, real.out);
  const blind = copy("    if (!(await writeState(account, moved, { land: a.land || a.state.retry !== undefined }))) return hold(account, 'store-error');   // an exception not on disk: nothing more is asked",
    '    await writeState(account, moved, { land: a.land || a.state.retry !== undefined });', 'the write\'s answer not read', 'write-blind');
  const red = await failLeg(blind);
  ok(red.asks > 1, `RED (the write's answer not read): the run asks on over a strike that is not on disk (${red.asks} asks in four steps)`);
}

// ═══ ⑥ THE HUB's ONE RUNNING PLACE ═══
console.log('⑥ the hub\'s one running place: a second account waits; the first held, the second becomes the running one');
{
  const dir = tmp('place'), o = openStore(dir), clock = { t: 1e6 };
  const b1 = box(['kept', 'rate', 'kept']), b2 = box(['kept', 'kept']);
  await startState(o.st, 'gm-1'); await startState(o.st, 'gm-2');
  const R = runsOf(E, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const s1 = await R.step('gm-1', doors(b1)); clock.t += 10e3;
  const w2 = await R.step('gm-2', doors(b2)); clock.t += 10e3;
  const h1 = await R.step('gm-1', doors(b1)); clock.t += 10e3;
  const s2 = await R.step('gm-2', doors(b2)); clock.t += 10e3;
  if (h1.retry) clock.t = h1.retry.until;   // U3c unit C (C4): a hold that lifts by itself is lifted at ITS instant (the state's count)
  R.lift('gm-1');
  const w1 = await R.step('gm-1', doors(b1));
  ok(s1.asked !== undefined && w2.wait === 'another-account' && h1.hold === 'rate-minute' && s2.asked !== undefined && R.runningNow() === 'gm-2' && w1.wait === 'another-account',
    `one account at a time: the second WAITS while the first runs (${J(w2)}); the first HELD (${J(h1)}) gives up the place and the second BECOMES the running one (${J(s2)}); the first, lifted, waits behind it (${J(w1)})`);
  shut(o);
}

// ═══ ⑦ THE REMOVAL ═══
console.log('⑦ the removal: the run\'s state and every owner mark dropped');
{
  const dir = tmp('drop'), o = openStore(dir), clock = { t: 1e6 }, b = box(['odd', 'kept']);
  await startState(o.st);
  const R = runsOf(E, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  await R.step(ACC, doors(b));
  await o.w.durable(path.join(dir, ACC, OMR.STATE_FILE));
  const had = fs.readdirSync(path.join(dir, ACC)).filter((f) => f === OMR.STATE_FILE || f.startsWith(OMR.OWNER_PREFIX));
  await R.drop(ACC);
  const left = fs.readdirSync(path.join(dir, ACC)).filter((f) => f === OMR.STATE_FILE || f.startsWith(OMR.OWNER_PREFIX));
  const read = await o.st.oldMailRead(ACC);
  const ENG = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  ok(had.length === 2 && left.length === 0 && read.missing === true && R.runningNow() === null && /if \(why === 'removed'\) \{ \(oldMail \? oldMail\.drop\(id\) : oldMailFiles\.oldMailDrop\(id\)\)/.test(ENG),
    `a removed account's run is dropped at the removal: its state and its owner marks gone (${had.join(' ')} → none), the running place freed, a read now «missing»; the engine's dropLive calls the door at «removed»`);
  shut(o);
}

// ═══ ⑦b r14063 (B-5ab4 round 316): A REMOVAL WHILE AN ASK IS OUT ═══
console.log('⑦b r14063: a removal while the step\'s ask is out — the step writes nothing after the drop and keeps no mark; the same id linked again (a take-back) finds no run');
const dropMidAsk = async (mod, tag) => {
  const dir = tmp(tag), o = openStore(dir), clock = { t: 1e6 }, b = box(['kept', 'kept']);
  await startState(o.st);
  const R = runsOf(mod, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  let dropped = false;
  // the removal lands while the vendor's answer to the ask is still out (the engine's dropLive at «removed» calls the driver's drop)
  const out = await R.step(ACC, doors(b, { onAsk: async () => { if (!dropped) { dropped = true; await R.drop(ACC); } } }));
  const read = await o.st.oldMailRead(ACC);   // the run's own read door — what the next step of the same id reads
  const next = await R.step(ACC, doors(b));
  const r = { out, dropped, missing: read.missing === true, next, held: R.heldOf(ACC), running: R.runningNow(), asks: total(b) };
  shut(o);
  return r;
};
{
  const g = await dropMidAsk(E, 'drop-mid-ask');
  ok(g.dropped && g.out.dropped === true && g.missing && g.next.notStarted === true && g.held === null && g.running === null && g.asks === 1,
    `the step whose account was dropped during its ask answers «dropped» (${J(g.out)}); the run's state stays gone (a read «missing»), nothing of it is held or running, and the same id's next step starts nothing (${J(g.next)})`, g);
  const NOGUARD = copy('  const writeState = (a, st, o) => (droppedSince(a) ? Promise.resolve(false) : store.oldMailWrite(a, st, o));', '  const writeState = (a, st, o) => store.oldMailWrite(a, st, o);', 'a write after the drop not refused', 'write-after-drop');
  const red = await dropMidAsk(NOGUARD, 'drop-mid-ask-red');
  ok(red.dropped && !red.missing && red.next.notStarted !== true, `RED (the write after a drop not refused, in a copy): the dropped run's state is back under the id (a read finds it), and the same id's next step goes on with the old run (${J(red.next)})`, red);
}

// ═══ ⑦c r14105 W6: THE OWNER MARK IN FLIGHT ═══
console.log('⑦c r14105 W6: the drop lands while the owner mark\'s exclusive create is out — the mark the step made is removed: a dropped run keeps no mark');
const dropMidTake = async (mod, tag) => {
  const dir = tmp(tag), o = openStore(dir), clock = { t: 1e6 }, b = box(['kept']);
  await startState(o.st);
  let R = null;
  // the run's files as the hub hands them, with ONE seam: the removal lands while the create is out (its own listing saw no mark yet)
  const files = { ...o.st, oldMailTake: async (id, g, mark) => { await R.drop(id); return o.st.oldMailTake(id, g, mark); } };
  R = runsOf(mod, { files, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const out = await R.step(ACC, doors(b));
  const d = path.join(dir, ACC);
  const marks = fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.startsWith(OMR.OWNER_PREFIX)) : [];
  const r = { out, marks, asks: total(b) };
  shut(o);
  return r;
};
{
  const g = await dropMidTake(E, 'drop-mid-take');
  ok(g.marks.length === 0 && g.asks === 0 && (g.out.dropped === true || g.out.hold === 'account-gone'), `the step whose account was dropped while its mark's create was out removes that mark (${J(g.marks)} left) and asks nothing (${J(g.out)})`, g);
  const KEEPS = copy("      if (took === true && droppedSince(account)) { if (typeof store.oldMailUntake === 'function') { try { await store.oldMailUntake(account, v.take); } catch { } } return { hold: 'account-gone' }; }\n", '', 'the mark in flight kept', 'mark-in-flight');
  const red = await dropMidTake(KEEPS, 'drop-mid-take-red');
  ok(red.marks.length === 1, `RED (the mark in flight not removed, in a copy): the dropped run's folder keeps the mark the step made (${J(red.marks)})`, red);
}

// ═══ ⑧ U3c unit B, B1: ONE DRIVER A PROCESS ═══
console.log('⑧ B1 one driver a process: a second refused by name; closed, its slot is free; two would each count their own six');
const ONE_SLOT = "  if (liveDriver) throw Object.assign(new Error('the older mails\\' run has its one driver in this process already: a second is refused'), { code: DRIVER_EXISTS });\n";
{
  const prev = lastOf.get(E); if (prev) prev.close(); lastOf.delete(E);
  const dir = tmp('one'), o = openStore(dir), clock = { t: 1e6 };
  const mk1 = () => E.createOldMailRuns({ files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const R1 = mk1();
  let refused = null; try { mk1(); } catch (e) { refused = e && e.code; }
  R1.close();
  let again = null; try { const R2 = mk1(); again = typeof R2.step; R2.close(); } catch (e) { again = `threw ${e && e.code}`; }
  shut(o);
  // two drivers in ONE process would each count their own six: two accounts inside one minute — every call counted
  const minuteOf = async (mod) => {
    const d = tmp('six'), oo = openStore(d), c = { t: 1e6 }, calls = [];
    await startState(oo.st, 'gm-x'); await startState(oo.st, 'gm-y');
    const mk = () => mod.createOldMailRuns({ files: oo.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => c.t, mono: () => c.t, firstAskAfterMs: 0 });
    const made = []; let second = null;
    made.push(mk()); try { made.push(mk()); } catch (e) { second = e && e.code; }
    const ids = Array.from({ length: 40 }, (_, i) => `q${i}`);
    const dq = { page: async (cur, n0) => ids.slice(cur === null ? 0 : ids.indexOf(cur) + 1).slice(0, n0).map((id) => ({ id, keptPart: false })), ask: async () => { calls.push(c.t); return { ok: true }; }, live: async () => { calls.push(c.t); return true; } };
    for (let i = 0; i < 30; i++) { for (let k = 0; k < made.length; k++) await made[k].step(k ? 'gm-y' : 'gm-x', dq); c.t += 1e3; }
    for (const R of made) if (typeof R.close === 'function') R.close();
    shut(oo);
    return { second, inMinute: calls.length, drivers: made.length };
  };
  const real = await minuteOf(E), red = await minuteOf(copy(ONE_SLOT, '', 'no one-driver slot', 'two-drivers'));
  ok(refused === E.DRIVER_EXISTS && again === 'function' && real.second === E.DRIVER_EXISTS && real.drivers === 1 && real.inMinute <= 6,
    `ONE DRIVER A PROCESS (B1): a second driver in the same process is refused BY NAME («${refused}»); closed, the slot is free (${again}); two accounts inside one minute through the one driver: ${real.inMinute} calls`, { refused, again, real });
  ok(red.drivers === 2 && red.inMinute > 6, `RED (a module with no slot): two drivers in one process each count their own six — ${red.inMinute} calls in one minute`, red);
}

// ═══ ⑨ B2: ONE ASK = ONE CALL, OR THE CALLS IT MADE ARE TOLD ═══
console.log('⑨ B2 the minute counts the calls an ask made, as told; an ask that says nothing is counted at its worst case');
{
  const callsLeg = async (mod, { told, worst }) => {
    const d = tmp('calls'), oo = openStore(d), c = { t: 1e6 }, calls = [];
    await startState(oo.st);
    const R = runsOf(mod, { files: oo.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => c.t, mono: () => c.t, worstCalls: worst, firstAskAfterMs: 0 });
    const ids = Array.from({ length: 60 }, (_, i) => `c${i}`);
    let k = 0;
    const dq = {
      page: async (cur, n0) => ids.slice(cur === null ? 0 : ids.indexOf(cur) + 1).slice(0, n0).map((id) => ({ id, keptPart: false })),
      ask: async () => { calls.push(c.t); calls.push(c.t); k++; const said = told ? { calls: 2 } : {}; return k % 3 === 0 ? { status: 500, ...said } : { ok: true, ...said }; },   // every ask makes TWO calls
      live: async () => { calls.push(c.t); return true; },
    };
    for (let i = 0; i < 900 && k < 24; i++) { const v = await R.step(ACC, dq); if (v.wait === 'set-aside') c.t = v.until; else if (v.hold || v.done) break; else c.t += 1e3; }   // a look count, no wall-clock bound
    let most = 0; for (const t0 of calls) most = Math.max(most, calls.filter((x) => x >= t0 && x < t0 + 60e3).length);
    R.close(); lastOf.delete(mod); shut(oo);
    return { most, n: calls.length, asks: k };
  };
  const told = await callsLeg(E, { told: true, worst: 2 }), untold = await callsLeg(E, { told: false, worst: 2 });
  const deaf = copy('    const told = answer && Number.isSafeInteger(answer.calls) && answer.calls >= 1 ? answer.calls : worstCalls;\n', '    const told = 1;\n', 'the calls an ask made not read', 'calls-deaf');
  const red = await callsLeg(deaf, { told: true, worst: 2 });
  ok(told.asks > 10 && told.most <= 6 && untold.asks > 10 && untold.most <= 6,
    `ONE ASK = ONE CALL, OR ITS CALLS TOLD (B2): asks of two calls each — told, at most ${told.most} calls in any minute (${told.asks} asks); not told, counted at the worst case (2), at most ${untold.most} (${untold.asks} asks)`, { told, untold });
  ok(red.most > 6, `RED (the calls an ask made not read — one counted for two): ${red.most} calls in one minute`, red);
}

// ═══ ⑩ B3: THE END ONLY AFTER ITS WRITE HAS LANDED ═══
console.log('⑩ B3 a landing that failed is not landed: the next read is the disk\'s, never «done» from a write that did not land');
{
  const FREL = 'src/old-mail-files.js', FSRC = fs.readFileSync(path.join(REPO, FREL), 'utf8');
  const remembers = MUT.load(FREL, anchored(FSRC, "    return Promise.resolve(W().durable(file)).then((ok) => { if (ok !== true && held.get(file) === mine) held.delete(file); return ok === true; }, () => { if (held.get(file) === mine) held.delete(file); return false; });\n",
    '    return W().durable(file);\n', 'a failed landing remembered'), 'omf-remembers');
  const forgetLeg = async (filesMod) => {
    const d = tmp('forget'), w = SW.create({ log: quiet }); let failNow = false;
    const ww = { ...w, dirty: (f, o2) => (failNow && f.endsWith(OMR.STATE_FILE) ? undefined : w.dirty(f, o2)), durable: (f, o2) => (failNow && f.endsWith(OMR.STATE_FILE) ? Promise.resolve(false) : w.durable(f, o2)) };   // the disk refuses the state's writes from now
    const f = filesMod.createOldMailFiles({ dir: d, writer: () => ww, segOf: (id) => CS.safeSeg(id) });
    const s0 = { ...OMR.stateNew(), firstDone: true };   // the first pass over, nothing open: the next step reaches THE END
    const a = await f.oldMailWrite(ACC, s0, { land: true });
    failNow = true;
    const b = await f.oldMailWrite(ACC, { ...s0, written: true }, { land: true });
    const read = await f.oldMailRead(ACC);
    const R = runsOf(E, { files: f, self: markA, verdictOf: verdicts(new Set([1001])), now: () => 1e6, mono: () => 1e6, firstAskAfterMs: 0 });
    const v1 = await R.step(ACC, doors(box([])));
    R.lift(ACC);
    const v2 = await R.step(ACC, doors(box([])));
    R.close(); lastOf.delete(E);
    try { w.stop(); } catch { }
    return { a, b, written: read.value ? read.value.written : read, v1, v2 };
  };
  const real = await forgetLeg(OMF), red = await forgetLeg(remembers);
  ok(real.a === true && real.b === false && real.written === false && real.v1.hold === 'store-error' && real.v2.hold === 'store-error',
    `A LANDING THAT FAILED IS NOT LANDED (B3, T5): the disk refused the end's write — the next read is the DISK's (written ${real.written}); the run's end write fails and holds (${J(real.v1)}), and lifted it reads the disk again and holds again (${J(real.v2)}) — never «done»`, real);
  ok(red.written === true && red.v2.done === true, `RED (the failed landing remembered): the read answers the state the disk refused (written ${red.written}) and the lifted run says its END from it (${J(red.v2)})`, red);
}

// ═══ ⑪ B4: NOT READ IS NEVER EMPTY ═══
console.log('⑪ B4 a page door that throws holds by name; a state that cannot be read holds and nothing is written over it');
{
  const pageLeg = async (mod) => {
    const d = tmp('page-throws'), oo = openStore(d), b = box(KINDS);
    await startState(oo.st);
    const R = runsOf(mod, { files: oo.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => 1e6, mono: () => 1e6, firstAskAfterMs: 0 });
    const dt = doors(b); dt.page = async () => { throw Object.assign(new Error('the store could not be read'), { code: 'EIO' }); };
    let v; try { v = await R.step(ACC, dt); } catch (e) { v = { threw: String((e && e.code) || e) }; }
    R.close(); lastOf.delete(mod); shut(oo);
    return { v, asked: total(b) };
  };
  const real = await pageLeg(E);
  const red = await pageLeg(copy("      try { pg = await page(st.cursor, PAGE); } catch { return hold(account, 'store-error'); }\n", '      pg = await page(st.cursor, PAGE);\n', 'a page that throws not caught', 'page-uncaught'));
  ok(real.v.hold === 'store-error' && real.asked === 0, `a page door that THROWS holds under the store's name and asks nothing (${J(real.v)})`);
  ok(red.v.threw === 'EIO', `RED (the page's throw not caught): the step itself rejects (${J(red.v)}) — no hold, no name`);
  const d = tmp('state-unreadable'), oo = openStore(d), b = box(KINDS);
  fs.mkdirSync(path.join(d, ACC), { recursive: true }); fs.writeFileSync(path.join(d, ACC, OMR.STATE_FILE), '{ not a state');
  const R = runsOf(E, { files: oo.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => 1e6, mono: () => 1e6, firstAskAfterMs: 0 });
  const v1 = await R.step(ACC, doors(b)); R.lift(ACC); const v2 = await R.step(ACC, doors(b));
  await oo.w.durable(path.join(d, ACC, OMR.STATE_FILE));
  const bytes = fs.readFileSync(path.join(d, ACC, OMR.STATE_FILE), 'utf8');
  R.close(); lastOf.delete(E); shut(oo);
  ok(v1.hold === 'state-unreadable' && v2.hold === 'state-unreadable' && bytes === '{ not a state' && total(b) === 0,
    `a STATE THAT CANNOT BE READ pauses that account by name (${J(v1)}, again after a lift) and NOTHING is written over it (the file's bytes as they were); nothing asked`);
}

// ═══ ⑫ B5: THE OWNER's VERDICT OFF THE LOOP ═══
console.log('⑫ B5 the owner\'s verdict awaited (the engine hands its asynchronous door): a gone owner\'s mark judged off the loop is taken');
{
  const verdictLeg = async (mod) => {
    const d = tmp('verdict-async'), oo = openStore(d), b = box(KINDS), asked = [];
    await startState(oo.st);
    await oo.st.oldMailTake(ACC, 1, { pid: 1003, start: 'l1003', bootId: 'boot' });   // a gone hub's mark
    const later = (m) => new Promise((z) => { asked.push(m.pid); setImmediate(() => z(m.pid === 1001 ? 'same' : 'gone')); });   // answered on a later turn (off the loop)
    const R = runsOf(mod, { files: oo.st, self: markA, verdictOf: later, now: () => 1e6, mono: () => 1e6, firstAskAfterMs: 0 });
    const v = await R.step(ACC, doors(b));
    const g = R.ownerOf(ACC);
    R.close(); lastOf.delete(mod); shut(oo);
    return { v, g, asked };
  };
  const real = await verdictLeg(E);
  const red = await verdictLeg(copy("    const v = OMR.ownerVerdict(marks0, { self: me, verdictOf: (m) => (m === top ? tv : 'unknown') });\n", '    const v = OMR.ownerVerdict(marks0, { self: me, verdictOf });\n', 'the verdict handed unawaited', 'verdict-unawaited'));
  ok(real.v.asked !== undefined && real.g === 2 && real.asked.length >= 1 && real.asked.every((p) => p === 1003),
    `THE OWNER's VERDICT AWAITED (B5): the top mark's verdict answered on a later turn («gone») — the run takes generation ${real.g} and asks; asked only of the other hub's mark (${J(real.asked)}), never of its own`, real);
  ok(red.v.hold === 'another-hub', `RED (the asynchronous verdict handed to the PURE verdict unawaited — a promise is no «gone»): ${J(red.v)}`);
}

// ═══ ⑬ B6: A PERSON's OWN READ COUNTED IN THE SAME MINUTE ═══
console.log('⑬ B6 a person\'s own reads of the provider are counted in the same minute: the run\'s next ask waits for the room they took');
{
  const noteLeg = async (mod) => {
    const d = tmp('note'), oo = openStore(d), c = { t: 1e6 }, b = box(['kept', 'kept', 'kept', 'kept']);
    await startState(oo.st);
    const R = runsOf(mod, { files: oo.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => c.t, mono: () => c.t, firstAskAfterMs: 0 });
    const first = await R.step(ACC, doors(b));
    for (let i = 0; i < 4; i++) R.noteCall(ACC);   // a person opens four mails meanwhile: four reads of the provider, at once
    c.t += 1e3;
    const second = await R.step(ACC, doors(b));
    const minute = R.callsLastMinute();
    R.close(); lastOf.delete(mod); shut(oo);
    return { first, second, minute, asked: total(b) };
  };
  const real = await noteLeg(E), red = await noteLeg(copy('  function noteCall(account, n = 1) { if (closed) return () => {}; const k = Number.isSafeInteger(n) && n >= 1 ? n : 1; const t = tick(); prune(t); stamp(t, k); let moved = false; return () => { if (closed || moved) return; moved = true; const t1 = tick(); prune(t1); restamp(t, k, t1); }; }   // r11290 Q3: the noted calls pruned as they age (a dark hub\'s opens never grow it)\n', '  function noteCall() { return () => {}; }\n', 'a person\'s reads not counted', 'note-deaf'));
  ok(real.first.asked !== undefined && real.second.wait === 'hub-minute' && real.minute === 5 && real.asked === 1,
    `A PERSON's OWN READS (B6) are counted in the run's minute (${real.minute}): the run's next ask WAITS for the room they took (${J(real.second)})`, real);
  ok(red.second.asked !== undefined && red.asked === 2, `RED (a person's reads not counted): the run asks again inside the same minute (${J(red.second)}) — seven calls`, red);
}

// ═══ ⑭ B8: THE REAL-FILES LEG ═══
console.log('⑭ B8 several takeovers over real files, each hub a process of its own with its real mark: a live owner holds the run, a gone one is taken, the marks below pruned');
{
  const kids = [];   // r11290 Q1: every child this leg started, ended by its own handle on every way out (the finally below)
  try {
  const hub = (dir) => {
    const c = spawn(process.execPath, [path.join(REPO, 'scripts/fixtures/old-mail-hub-child.cjs'), dir, ACC], { stdio: ['pipe', 'pipe', 'ignore'], env: { PATH: process.env.PATH || '/usr/bin:/bin' } });
    kids.push(c);
    let out = '';
    c.stdout.on('data', (b) => { out += String(b); });
    const exited = new Promise((z) => { if (c.exitCode !== null) z(); else c.once('exit', z); });
    // its line, by its own events (its output, or its exit) — no clock of the suite's own (a fast suite holds no wall-clock bound)
    const line = (want) => new Promise((z) => { const done = () => { c.stdout.off('data', check); z(out); }; const check = () => { if (want(out)) done(); }; c.stdout.on('data', check); c.once('exit', done); check(); });
    const said = () => { const l = out.split('\n').find((x) => x.startsWith('{"step"')); return l ? JSON.parse(l) : null; };
    return { c, line, said, exited };
  };
  const takeOne = async (dir) => { const h = hub(dir); await h.line((x) => x.includes('ready')); h.c.stdin.write('step\n'); await h.line((x) => x.includes('{"step"')); return h; };
  const endOne = async (h) => { h.c.stdin.write('end\n'); await h.exited; };
  const self = { pid: process.pid, start: PI.startTokenOf(process.pid).token, bootId: PI.bootToken() };
  const asyncVerdict = (m) => PI.tokenVerdicts([{ pid: m.pid, token: m.start, bootId: m.bootId }]).then((a) => a[0]);
  const dir = tmp('takeovers'), o = openStore(dir);
  await startState(o.st);
  const marks = (d) => fs.readdirSync(path.join(d, ACC)).filter((f) => f.startsWith(OMR.OWNER_PREFIX)).sort();
  const seen = [];
  for (let k = 0; k < 3; k++) {
    const h = await takeOne(dir);
    let whileLive = null;
    if (k === 1) { const R = runsOf(E, { files: o.st, self, verdictOf: asyncVerdict, firstAskAfterMs: 0 }); whileLive = await R.step(ACC, doors(box(['kept']))); R.close(); lastOf.delete(E); }
    const said = h.said();
    await endOne(h);
    seen.push({ g: said && said.g, step: said && said.step, marks: marks(dir), whileLive });
  }
  const R = runsOf(E, { files: o.st, self, verdictOf: asyncVerdict, firstAskAfterMs: 0 });
  const last = await R.step(ACC, doors(box(['kept'])));
  const lastG = R.ownerOf(ACC), after = marks(dir);
  R.close(); lastOf.delete(E);
  shut(o);
  // RED: the prune left out — a gone owner's mark stays beside the new one (the marks grow with every takeover)
  const noPrune = copy('      await store.oldMailPrune(account, g);\n', '', 'the marks below not pruned', 'no-prune');
  const dirR = tmp('takeovers-red'), oR = openStore(dirR);
  await startState(oR.st);
  await endOne(await takeOne(dirR));
  const RR = runsOf(noPrune, { files: oR.st, self, verdictOf: asyncVerdict, firstAskAfterMs: 0 });
  await RR.step(ACC, doors(box(['kept'])));
  const red = marks(dirR);
  RR.close(); lastOf.delete(noPrune); shut(oR);
  ok(seen.every((x, i) => x.g === i + 1 && J(x.marks) === J([`${OMR.OWNER_PREFIX}${i + 1}`])) && seen[1].whileLive && seen[1].whileLive.hold === 'another-hub' && lastG === 4 && J(after) === J([`${OMR.OWNER_PREFIX}4`]),
    `THREE TAKEOVERS OVER REAL FILES, each hub a process with its real mark: generations ${seen.map((x) => x.g).join(', ')} — after each only the newest mark stands (${seen.map((x) => x.marks.join(' ')).join(' · ')}); a LIVE hub's mark holds this one («${seen[1].whileLive && seen[1].whileLive.hold}»); the last one gone, this hub takes generation ${lastG} (${after.join(' ')})`, { seen, last, after });
  ok(J(red) === J([`${OMR.OWNER_PREFIX}1`, `${OMR.OWNER_PREFIX}2`]), `RED (the prune left out): a gone owner's mark stays beside the new one (${red.join(' ')}) — the marks grow with every takeover`);
  } finally { for (const c of kids) if (c.exitCode === null && c.signalCode === null) { try { c.stdin.end(); } catch { } try { c.kill('SIGKILL'); } catch { } } }
}

// ═══ ⑮ r11290 M2 / Q2: NOTHING OF THE RUN BEFORE ITS GATES ═══
console.log('⑮ M2 a read owed before an ask (the labels listing) only where the step itself would ask; Q2 an account with no state gets nothing of the run');
{
  const GATE0 = "    if (held.has(account)) return { hold: held.get(account), still: true };\n";
  const early = copy(GATE0, GATE0 + "    if (typeof prepare === 'function') { const pr0 = await prepare(); if (pr0 && pr0.made === true) return { prepared: true }; }\n", 'the prepare door before every gate (d86e13eb6)', 'prepare-early');
  const STATE0 = "    const rd = OMR.stateRead(await store.oldMailRead(account));\n    if (rd.missing) return { notStarted: true };   // only THE START writes a state (U3c)\n";
  const ownerFirst = copy(STATE0, "    const own0 = await ownerOf(account);\n    if (own0.hold) return hold(account, own0.hold);\n" + STATE0, 'the owner before the state (d86e13eb6)', 'owner-first');
  const prepLeg = async (mod) => {
    const out = {};
    const counted = (dd) => { const c = { n: 0, made: 0 }; dd.prepare = async () => { c.n++; if (c.made) return { made: false }; c.made++; return { made: true, calls: 1 }; }; return c; };   // n = asked, made = the reads it made
    { const d = tmp('prep-nostate'), oo = openStore(d), dd = doors(box(['kept'])), c = counted(dd); const lists = { n: 0 }; const f = Object.create(oo.st); f.oldMailOwners = (a) => { lists.n++; return oo.st.oldMailOwners(a); };
      const R = runsOf(mod, { files: f, self: markA, verdictOf: verdicts(new Set([1001])), now: () => 1e6, mono: () => 1e6, firstAskAfterMs: 0 });
      const v = await R.step(ACC, dd); let marks = []; try { marks = fs.readdirSync(path.join(d, ACC)).filter((x) => x.startsWith(OMR.OWNER_PREFIX)); } catch { marks = []; }
      out.noState = { v, n: c.n, lists: lists.n, marks: marks.length }; R.close(); lastOf.delete(mod); shut(oo); }
    { const d = tmp('prep-minute'), oo = openStore(d), dd = doors(box(['kept'])), c = counted(dd); await startState(oo.st);
      const R = runsOf(mod, { files: oo.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => 1e6, mono: () => 0, firstAskAfterMs: 60e3 });
      out.minute = { v: await R.step(ACC, dd), n: c.n }; R.close(); lastOf.delete(mod); shut(oo); }
    { const d = tmp('prep-owner'), oo = openStore(d), dd = doors(box(['kept'])), c = counted(dd); await startState(oo.st); await oo.st.oldMailTake(ACC, 1, markB);
      const R = runsOf(mod, { files: oo.st, self: markA, verdictOf: verdicts(new Set([1001, 1002])), now: () => 1e6, mono: () => 1e6, firstAskAfterMs: 0 });
      out.owner = { v: await R.step(ACC, dd), n: c.n }; R.close(); lastOf.delete(mod); shut(oo); }
    { const d = tmp('prep-go'), oo = openStore(d), b = box(['kept']), dd = doors(b), c = counted(dd); await startState(oo.st);
      const R = runsOf(mod, { files: oo.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => 1e6, mono: () => 1e6, firstAskAfterMs: 0 });
      const first = await R.step(ACC, dd), minute = R.callsLastMinute(), second = await R.step(ACC, dd);
      out.go = { first, second, minute, n: c.n, made: c.made, asked: total(b) }; R.close(); lastOf.delete(mod); shut(oo); }
    return out;
  };
  const real = await prepLeg(E), red = await prepLeg(early), redQ2 = await prepLeg(ownerFirst);
  ok(real.noState.v.notStarted === true && real.noState.n === 0 && real.minute.v.wait === 'start-minute' && real.minute.n === 0 && real.owner.v.hold === 'another-hub' && real.owner.n === 0
    && real.go.first.prepared === true && real.go.made === 1 && real.go.minute === 1 && real.go.second.asked !== undefined && real.go.asked === 1,
    `THE READ OWED BEFORE AN ASK (M2) goes only where the step itself would ask: an account with NO STATE — never (${J(real.noState.v)}); inside the start's first minute — never (${J(real.minute.v)}); a hub that does not own the run — never (${J(real.owner.v)}); every gate passed — ONCE, in place of the ask, its one call counted (${real.go.minute} in the minute), the ask at the next step`, real);
  ok(red.noState.n === 1 && red.minute.n === 1 && red.owner.n === 1, `RED (the listing ahead of the step's gates — d86e13eb6): read with no state, inside the first minute, by a hub that does not own the run (${red.noState.n} · ${red.minute.n} · ${red.owner.n})`, red);
  ok(real.noState.lists === 0 && real.noState.marks === 0 && redQ2.noState.marks === 1 && redQ2.noState.lists >= 1,
    `Q2 AN ACCOUNT WITH NO STATE gets nothing of the run: no owner mark written (${real.noState.marks}), its folder never listed (${real.noState.lists}) — RED (the owner before the state — d86e13eb6): a mark written (${redQ2.noState.marks}) and the folder listed (${redQ2.noState.lists}) for a run that never started`, { real: real.noState, red: redQ2.noState });
}

// ═══ ⑯ r11335 P1 / N2: THE LIVE READ COUNTED AGAIN; A SCOPE HOLD IS THE DRIVER's ═══
console.log('⑯ P1 the minute read again before the live read (a person\'s opens noted while the ask was in flight); N2 a hold at the prepare door gives up the running place');
{
  const LIVE0 = "      { const t2 = tick(); prune(t2); if (asks.length + liveWorstCalls > OMR.HUB_ASKS_PER_MIN) return { wait: 'live-minute' }; }\n";
  const liveBlind = copy(LIVE0, '', 'the live read judged only at the ask (e26f95f01)', 'live-blind');
  const liveLeg = async (mod) => {
    const d = tmp('live-minute'), oo = openStore(d), c = { t: 1e6 }, b = box(['odd', 'kept']);
    await startState(oo.st);
    const R = runsOf(mod, { files: oo.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => c.t, mono: () => c.t, firstAskAfterMs: 0 });
    let lives = 0;
    const dd = doors(b, { onAsk: async (id) => { if (id === 'm0' && b.asked.m0 === 1) R.noteCall(ACC, 5); } });   // a person opens mails WHILE the ask is in flight: five reads, at once
    dd.live = async () => { lives++; return true; };
    const first = await R.step(ACC, dd), minute = R.callsLastMinute(), lives1 = lives;
    const st1 = await oo.st.oldMailRead(ACC);
    c.t += 61e3;   // the minute over
    const second = await R.step(ACC, dd);
    const st2 = await oo.st.oldMailRead(ACC);
    R.close(); lastOf.delete(mod); shut(oo);
    const strikes = (x) => { const r = x && x.value && x.value.rows ? x.value.rows.m0 : null; return r ? (Number(r.strikes) || 0) : 0; };   // the state as it stands on disk
    return { first, second, minute, lives1, lives, asked: b.asked.m0 || 0, struck1: strikes(st1), struck2: strikes(st2) };
  };
  const real = await liveLeg(E), red = await liveLeg(liveBlind);
  ok(real.first.wait === 'live-minute' && real.minute === 6 && real.lives1 === 0 && real.struck1 === 0 && real.second.asked === 'm0' && real.lives === 1 && real.struck2 >= 1 && real.asked === 2,
    `P1 THE MINUTE READ AGAIN BEFORE THE LIVE READ: a person's five opens noted while the ask was in flight fill it (${real.minute} calls) — the live read is PUT OFF (${J(real.first)}), the odd answer written nowhere, nothing struck; the minute over, the mail is asked again and its live read goes (${real.lives}), the strike written then`, real);
  ok(red.first.asked === 'm0' && red.lives1 === 1 && red.minute === 7, `RED (the live read judged only at the ask — e26f95f01): it goes into a full minute — the SEVENTH call (${red.minute} in the minute)`, red);
  // N2: the prepare door answers a hold (a name not found) — the DRIVER holds the account and gives up the hub's one running place
  const PREP_HOLD = "      if (pr && typeof pr.hold === 'string' && pr.hold) return hold(account, pr.hold);\n";
  const tickWait = copy(PREP_HOLD, "      if (pr && typeof pr.hold === 'string' && pr.hold) return { wait: pr.hold };\n", 'a scope hold as a wait of the step (e26f95f01)', 'prep-hold-wait');
  const placeLeg = async (mod) => {
    const d = tmp('place'), oo = openStore(d), c = { t: 1e6 }, A2 = 'gm-a2';
    await startState(oo.st); await startState(oo.st, A2);
    const R = runsOf(mod, { files: oo.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => c.t, mono: () => c.t, firstAskAfterMs: 0 });
    const b1 = box(['kept']), b2 = box(['kept', 'kept']), d1 = doors(b1), d2 = doors(b2);
    let lists = 0;
    d1.prepare = async () => (lists++ ? { made: false, hold: 'labels-not-found' } : { made: true, calls: 1, hold: 'labels-not-found' });   // the listing once (the engine keeps its answer for these names)
    const seen = [];
    let running = null;
    for (let i = 0; i < 4; i++) { seen.push([await R.step(ACC, d1), await R.step(A2, d2)]); if (i === 0) running = R.runningNow(); c.t += 10e3; }
    const held = R.heldOf(ACC);
    R.close(); lastOf.delete(mod); shut(oo);
    return { first: seen[0], running, held, lists, asked1: total(b1), asked2: total(b2) };
  };
  const placeReal = await placeLeg(E), placeRed = await placeLeg(tickWait);
  ok(placeReal.first[0].hold === 'labels-not-found' && placeReal.held === 'labels-not-found' && placeReal.asked1 === 0 && placeReal.asked2 === 2 && placeReal.running === 'gm-a2',
    `N2 A SCOPE THE RUN CAN ONLY HOLD, answered at the prepare door, is the DRIVER's hold (${J(placeReal.first[0])}): the first account gives up the hub's one running place and the second BECOMES the running one (${placeReal.running}) and runs (${placeReal.asked2} asks)`, placeReal);
  ok(placeRed.asked2 === 0 && placeRed.running === ACC, `RED (a wait of the step — e26f95f01's form): the place is never given back — the second account never runs (${placeRed.asked2} asks; the running one still ${placeRed.running}, its listing door consulted ${placeRed.lists} times)`, placeRed);
}

// P5: where the hub's mark is a listing (no kernel process table), a listing that FAILED is kept until the next start
{
  const SELF0 = "const selfOf = async () => { if (!selfMark && typeof self === 'function' && !selfTried) {";
  const selfRetry = copy(SELF0, "const selfOf = async () => { if (!selfMark && typeof self === 'function') {", 'a failed listing asked again at each owner check (e26f95f01)', 'self-retry');
  const selfLeg = async (mod) => {
    const d = tmp('self-fail'), oo = openStore(d);
    await startState(oo.st); await startState(oo.st, 'gm-a2');
    let n = 0;
    const R = runsOf(mod, { files: oo.st, self: async () => { n++; throw new Error('the process listing failed'); }, verdictOf: verdicts(new Set()), now: () => 1e6, mono: () => 1e6, firstAskAfterMs: 0 });
    const a = await R.step(ACC, doors(box(['kept']))), b = await R.step('gm-a2', doors(box(['kept'])));
    R.close(); lastOf.delete(mod); shut(oo);
    return { a, b, n };
  };
  const real = await selfLeg(E), red = await selfLeg(selfRetry);
  ok(real.n === 1 && real.a.hold === 'owner-unreadable' && real.b.hold === 'owner-unreadable', `P5 A FAILED PROCESS LISTING is kept until the next start: two owner checks, ONE listing (${real.n}); each run holds «${real.a.hold}»`, real);
  ok(red.n === 2, `RED (each owner check lists again — e26f95f01): ${red.n} listings for two owner checks`, red);
}

// ═══ ⑰ r11390 (1): THE LIVE READ RESERVED AT ITS WORST ═══
console.log('⑰ (1) the live read reserved at its worst before it goes: five in the minute and a live read that refreshes — put off, never a seventh');
{
  const LIVE1 = "if (asks.length + liveWorstCalls > OMR.HUB_ASKS_PER_MIN) return { wait: 'live-minute' }; }";
  const oneReserved = copy(LIVE1, "if (asks.length + 1 > OMR.HUB_ASKS_PER_MIN) return { wait: 'live-minute' }; }", 'the live read reserved at ONE call (165885564)', 'live-one');
  const worstLeg = async (mod) => {
    const d = tmp('live-worst'), oo = openStore(d), c = { t: 1e6 }, b = box(['odd', 'kept']);
    await startState(oo.st);
    const R = runsOf(mod, { files: oo.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => c.t, mono: () => c.t, firstAskAfterMs: 0, worstCalls: 1, liveWorstCalls: 2 });
    let lives = 0;
    const dd = doors(b, { onAsk: async (id) => { if (id === 'm0' && b.asked.m0 === 1) R.noteCall(ACC, 4); } });   // the ask's one call + a person's four opens: FIVE in the minute
    dd.live = async () => { lives++; return { ok: true, calls: 2 }; };   // the live read refreshes the sign-in inside it: two calls
    const first = await R.step(ACC, dd), minute = R.callsLastMinute(), lives1 = lives;
    R.close(); lastOf.delete(mod); shut(oo);
    return { first, minute, lives1 };
  };
  const real = await worstLeg(E), red = await worstLeg(oneReserved);
  ok(real.first.wait === 'live-minute' && real.lives1 === 0 && real.minute === 5, `(1) THE LIVE READ RESERVED AT ITS WORST: five in the minute and a live read that may refresh (two calls) — PUT OFF (${J(real.first)}), the minute stays at ${real.minute}`, real);
  ok(red.lives1 === 1 && red.minute === 7, `RED (one call reserved — 165885564): the live read goes and refreshes — the SEVENTH call (${red.minute} in the minute)`, red);
  let threw = null; try { E.createOldMailRuns({ files: {}, self: markA, verdictOf: () => 'same', liveWorstCalls: 6 }); } catch (e) { threw = e && e.code; }   // refused before any file is touched
  ok(threw === 'bad-worst-calls', `a live read's worst past five is refused by name (${threw})`);
}

console.log('⑱ C4 a hold that lifts by itself: the stated wait, else 15 minutes doubling; six meetings with no change end the run under its name');
{
  const sixLeg = async (mod, { stated = null } = {}) => {
    const dir = tmp('six'), o = openStore(dir), clock = { t: 5e6 }, b = box(['rate']);
    const d = doors(b);
    d.ask = async (id) => { b.asked[id] = (b.asked[id] || 0) + 1; return { ...REPLY.rate, ...(stated ? { retryAfterSec: stated } : {}) }; };
    const R = runsOf(mod, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
    await startState(o.st);
    const waits = [], states = [];
    let v = null, early = 0;
    for (let i = 0; i < 12; i++) {
      v = await R.step(ACC, d);
      if (v.ended) break;
      if (v.retry) { waits.push(v.retry.until - clock.t); states.push((await o.st.oldMailRead(ACC)).value.retry); }
      if ((await R.step(ACC, d)).asked !== undefined) early++;   // asked again before its instant: never
      if (R.retryDue(ACC)) early++;
      clock.t = (v.retry ? v.retry.until : clock.t + 60e3); if (R.retryDue(ACC)) R.lift(ACC); else R.lift(ACC);
    }
    await o.w.durable(path.join(dir, ACC, OMR.STATE_FILE));
    const disk = JSON.parse(fs.readFileSync(path.join(dir, ACC, OMR.STATE_FILE), 'utf8'));
    const after = await R.step(ACC, d);
    shut(o);
    return { v, waits, states, asks: total(b), early, disk, after };
  };
  const real = await sixLeg(E), stated = await sixLeg(E, { stated: 120 });
  const MIN = 60e3;
  ok(J(real.waits) === J([15, 30, 60, 120, 240, 240, 240, 240, 240, 240].map((m) => m * MIN)) && real.early === 0 && real.states.every((r, i) => r && r.why === 'rate-minute' && r.n === i + 1 && Number.isFinite(r.since)),
    `no stated wait: 15 minutes doubling to the fifth, then never under its last step (r11970 (B)) — ${real.waits.map((w) => w / MIN).join(', ')} min — each meeting's count, instant and the streak's first meeting in the state on disk, nothing asked before it`, real.states);
  ok(real.v.ended === 'rate-minute' && real.asks === 11 && real.disk.ended === 'rate-minute' && real.after.ended === 'rate-minute' && !('retry' in real.disk),
    `r11970 (B): the streak ENDS the run under the hold's name only at a meeting past its sixth AND a day after its first — the ${real.asks}th ask (27.75 h), written once; a step after it asks nothing`, { v: real.v, disk: { ended: real.disk.ended } });
  ok(stated.waits.length === 11 && stated.waits.slice(0, 5).every((w) => w === 120e3) && stated.waits.slice(5).every((w) => w === 4 * 3600e3) && stated.v.ended === 'rate-minute',
    `the vendor's STATED wait (Retry-After 120 s) is the wait to the fifth meeting (${stated.waits.slice(0, 5).map((w) => w / 1000).join(', ')} s), then never under the ladder's last step (${stated.waits.slice(5).map((w) => w / 3600e3).join(', ')} h); ended at its first meeting past the day`, stated.waits);
  const noCount = copy("    else if (c.cls === 'hold') return heldBy(account, st, c.why, null, c.waitMs);", "    else if (c.cls === 'hold') return hold(account, c.why);", 'the self hold met with no count (unit B)', 'no-count');
  const red = await sixLeg(noCount);
  ok(red.v.ended === undefined && red.asks >= 12 && !('retry' in red.disk), `RED (unit B's hold — no count, no instant): the hold met for ever, ${red.asks} asks and no end`, { asks: red.asks });
}

console.log('⑲ C4 a restart reads the count back — nothing asked before its instant; an ask that moves on clears the count');
{
  const dir = tmp('restart'), clock = { t: 7e6 };
  let o = openStore(dir);
  const b = box(['rate']); let mode = 'rate';
  const d = doors(b); d.ask = async (id) => { b.asked[id] = (b.asked[id] || 0) + 1; if (mode === 'ok') { b.kept.add(id); return { ok: true }; } return REPLY.rate; };
  let R = runsOf(E, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  await startState(o.st);
  const v1 = await R.step(ACC, d); clock.t = v1.retry.until; R.lift(ACC);
  const v2 = await R.step(ACC, d);
  await o.w.durable(path.join(dir, ACC, OMR.STATE_FILE)); shut(o);
  // the restart: a new store and driver on the same folder (this process's own mark: its generation taken again by the next)
  o = openStore(dir);
  R = runsOf(E, { files: o.st, self: markB, verdictOf: verdicts(new Set([1002])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const asks0 = total(b);
  const v3 = await R.step(ACC, d);
  const asks1 = total(b);
  clock.t = v2.retry.until; R.lift(ACC);
  const v4 = await R.step(ACC, d);
  mode = 'ok'; clock.t = v4.retry.until; R.lift(ACC);
  const v5 = await R.step(ACC, d);
  await o.w.durable(path.join(dir, ACC, OMR.STATE_FILE));
  const disk = JSON.parse(fs.readFileSync(path.join(dir, ACC, OMR.STATE_FILE), 'utf8'));
  shut(o);
  ok(v1.retry.n === 1 && v2.retry.n === 2 && v3.hold === 'rate-minute' && asks1 === asks0, `after a restart the state's instant holds: nothing asked before it (${asks1 - asks0} asks), the hold read back (${v3.hold})`, { v3 });
  ok(v4.retry && v4.retry.n === 3, `the count goes on across the restart — the third meeting (${v4.retry && v4.retry.n}), never a first again`, v4.retry);
  ok(v5.asked !== undefined && !('retry' in disk), `an ask that moves on (kept) clears the count (${J(disk.retry || null)})`, { v5 });
}

console.log('⑳ C4 a run whose own mark is gone with none later ends quietly («account-gone»): nothing written, no hold to lift');
{
  const goneLeg = async (mod) => {
    const dir = tmp('gone'), o = openStore(dir), clock = { t: 9e6 }, b = box(['kept', 'odd', 'kept']);
    const R = runsOf(mod, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
    await startState(o.st);
    const d = doors(b);
    const v1 = await R.step(ACC, d);
    await o.w.durable(path.join(dir, ACC, OMR.STATE_FILE));
    for (const f of fs.readdirSync(path.join(dir, ACC))) if (f.startsWith(OMR.OWNER_PREFIX)) fs.rmSync(path.join(dir, ACC, f));   // its own mark removed, none later
    const before = fs.readFileSync(path.join(dir, ACC, OMR.STATE_FILE), 'utf8');
    clock.t += 10e3;
    const v2 = await R.step(ACC, d), v3 = await R.step(ACC, d);
    const asks = total(b);
    const same = fs.readFileSync(path.join(dir, ACC, OMR.STATE_FILE), 'utf8') === before;
    shut(o);
    return { v1, v2, v3, asks, same, held: R.heldOf(ACC), done: R.doneOf ? R.doneOf(ACC) : null };
  };
  const real = await goneLeg(E);
  ok(real.v1.asked !== undefined && real.v2.ended === 'account-gone' && real.v2.quiet === true && real.held === null && real.done === true && real.same && real.asks === 1,
    `its own mark gone with none later: the run ENDS quietly («${real.v2.ended}»), nothing written over the state, no hold left to lift, nothing more asked (${real.asks} ask)`, { v2: real.v2, v3: real.v3 });
  const asHub = copy("      if (after) { owners.delete(account); return { hold: after === 'unreadable' ? 'owner-unreadable' : after === 'gone' ? 'account-gone' : 'another-hub' }; }   //", "      if (after) { owners.delete(account); return { hold: after === 'unreadable' ? 'owner-unreadable' : 'another-hub' }; }   //", 'a gone mark read as another hub (unit B)', 'gone-another-hub');
  const red = await goneLeg(asHub);
  ok(red.v2.hold === 'another-hub' && red.held === 'another-hub', `RED (unit B — «another hub»): held for ever under a name that is not its own (${red.v2.hold})`, red.v2);
}

console.log('⑱b r11839 M1: two holds that lift by themselves, met in turn, are ONE count — the sixth meeting ends the run under the class met then');
{
  const turnLeg = async (mod) => {
    const dir = tmp('turns'), o = openStore(dir), clock = { t: 6e6 }, b = box(['rate']);
    const d = doors(b);
    let k = 0;
    d.ask = async (id) => { b.asked[id] = (b.asked[id] || 0) + 1; return k++ % 2 === 0 ? REPLY.rate : REPLY.odd; };   // the minute's limit, then no answer, in turn
    d.live = async () => false;   // the odd answer's live read refused: «account-unanswered»
    const R = runsOf(mod, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
    await startState(o.st);
    const met = [], waits = [];
    let v = null;
    for (let i = 0; i < 14; i++) {
      v = await R.step(ACC, d);
      if (v.ended) break;
      if (v.retry) { met.push(`${v.retry.why}:${v.retry.n}`); waits.push((v.retry.until - clock.t) / 60e3); }
      clock.t = v.retry ? v.retry.until : clock.t + 60e3; R.lift(ACC);
    }
    await o.w.durable(path.join(dir, ACC, OMR.STATE_FILE));
    const disk = JSON.parse(fs.readFileSync(path.join(dir, ACC, OMR.STATE_FILE), 'utf8'));
    shut(o);
    return { v, met, waits, asks: total(b), disk };
  };
  const real = await turnLeg(E);
  ok(real.v.ended === 'rate-minute' && real.asks === 11 && real.disk.ended === 'rate-minute' && !('retry' in real.disk)
    && J(real.met) === J(['rate-minute:1', 'account-unanswered:2', 'rate-minute:3', 'account-unanswered:4', 'rate-minute:5', 'account-unanswered:6', 'rate-minute:7', 'account-unanswered:8', 'rate-minute:9', 'account-unanswered:10']) && J(real.waits) === J([15, 30, 60, 120, 240, 240, 240, 240, 240, 240]),
    `M1: the minute's limit and no answer, met in turn with no progress between, are ONE count (${real.met.slice(0, 4).join(' · ')} …); the streak ends the run under the class met then at its first meeting past the day (r11970 (B): «${real.v.ended}», ${real.asks} asks), each wait on its class's ladder`, { met: real.met, v: real.v });
  const sameOnly = copy('    const prev = st && st.retry ? st.retry.n : 0;', '    const prev = st && st.retry && st.retry.why === why ? st.retry.n : 0;', 'the count of the SAME hold only (4a286acee)', 'same-hold-count');
  const red = await turnLeg(sameOnly);
  ok(red.v.ended === undefined && red.asks >= 14 && red.met.every((m) => m.endsWith(':1')), `RED (the count of the same hold only — 4a286acee): each meeting a first again (${red.met.slice(0, 4).join(' · ')} …), ${red.asks} asks and no end`, { asks: red.asks });
}

console.log('⑱c r11970 (B): the streak\'s first meeting kept WITH its count — across a restart with mixed classes; over a person\'s hold between two self holds');
{
  const RDAY = { code: 'rate-limited', status: 429, reason: 'dailyLimitExceeded' };
  const diskRetry = async (o, dir) => { await o.w.durable(path.join(dir, ACC, OMR.STATE_FILE)); return JSON.parse(fs.readFileSync(path.join(dir, ACC, OMR.STATE_FILE), 'utf8')).retry; };
  // (1) a restart, mixed classes: two minute limits stating a minute, no answer, then (another process) a day's limit
  const dir = tmp('streak-restart'), clock = { t: 4e6 }, b = box(['rate']);
  const replies = [{ ...REPLY.rate, retryAfterSec: 60 }, { ...REPLY.rate, retryAfterSec: 60 }, REPLY.odd, RDAY];
  let k = 0;
  const d = doors(b);
  d.ask = async (id) => { b.asked[id] = (b.asked[id] || 0) + 1; return replies[Math.min(k++, replies.length - 1)]; };
  d.live = async () => false;
  let o = openStore(dir);
  let R = runsOf(E, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  await startState(o.st);
  const t1 = clock.t, met = [];
  for (let i = 0; i < 3; i++) { const v = await R.step(ACC, d); met.push(v.retry ? `${v.retry.why}:${v.retry.n}` : J(v)); if (!v.retry) break; clock.t = v.retry.until; R.lift(ACC); }
  const disk1 = await diskRetry(o, dir); shut(o);
  o = openStore(dir);
  R = runsOf(E, { files: o.st, self: markB, verdictOf: verdicts(new Set([1002])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const v4 = await R.step(ACC, d);
  const disk2 = await diskRetry(o, dir); shut(o);
  ok(J(met) === J(['rate-minute:1', 'rate-minute:2', 'account-unanswered:3']) && disk1 && disk1.n === 3 && disk1.since === t1 && v4.retry && v4.retry.why === 'rate-day' && v4.retry.n === 4 && v4.retry.since === t1 && disk2.since === t1,
    `the streak's first meeting rides the state WITH its count (${met.join(' · ')}: n ${disk1 && disk1.n}, first = the streak's first); after a RESTART the next meeting — a day's limit — is the 4th of the SAME streak, its first meeting read back`, { met, disk1, v4: v4.retry, disk2 });
  const loseFirst = copy("    const since = st && st.retry && Number.isFinite(st.retry.since) ? st.retry.since : null;", "    const since = null;", 'the first meeting not read back (05fa12b66)', 'first-lost');
  const o2dir = tmp('streak-restart-red'), c2 = { t: 4e6 }; k = 0;
  let o2 = openStore(o2dir);
  let R2 = runsOf(loseFirst, { files: o2.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => c2.t, mono: () => c2.t, firstAskAfterMs: 0 });
  await startState(o2.st);
  const r1 = await R2.step(ACC, d); c2.t = r1.retry.until; R2.lift(ACC);
  const r2 = await R2.step(ACC, d);
  shut(o2);
  ok(r1.retry.since === 4e6 && r2.retry && r2.retry.since === r1.retry.until, `RED (the first meeting not read back — 05fa12b66): each meeting begins the streak again (${r2.retry && r2.retry.since}), its day never reached`, { r1: r1.retry, r2: r2.retry });
  // (2) a person's hold between two self holds: the count and its first meeting stand over it
  const dir3 = tmp('streak-person'), o3 = openStore(dir3), c3 = { t: 8e6 }, b3 = box(['rate']);
  const replies3 = [REPLY.rate, { hold: 'limit-set' }, REPLY.rate]; let k3 = 0;
  const d3 = doors(b3); d3.ask = async (id) => { b3.asked[id] = (b3.asked[id] || 0) + 1; return replies3[Math.min(k3++, replies3.length - 1)]; };
  const R3 = runsOf(E, { files: o3.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => c3.t, mono: () => c3.t, firstAskAfterMs: 0 });
  await startState(o3.st);
  const p1 = await R3.step(ACC, d3); c3.t = p1.retry.until; R3.lift(ACC);
  const p2 = await R3.step(ACC, d3);
  const mid = await diskRetry(o3, dir3);
  c3.t += 60e3; R3.lift(ACC);   // the person's act (the limit removed)
  const p3 = await R3.step(ACC, d3);
  const end3 = await diskRetry(o3, dir3); shut(o3);
  ok(p1.retry && p1.retry.n === 1 && p2.hold === 'limit-set' && !p2.retry && mid && mid.n === 1 && mid.since === 8e6 && p3.retry && p3.retry.n === 2 && p3.retry.since === 8e6 && end3.since === 8e6,
    `a PERSON's hold between two self holds (the storage limit): the count (${mid && mid.n}) and the streak's first meeting stand over it — the next self hold is the 2nd of the same streak`, { p1: p1.retry, p2, mid, p3: p3.retry });
}

console.log('㉑ r11839 M4: six calls in ANY minute of the instants they LEAVE — a call its adapter sends late never makes a seventh');
{
  const sendLeg = async (mod) => {
    const dir = tmp('send'), o = openStore(dir), clock = { t: 3e6 }, b = box(['kept', 'kept', 'odd', 'kept', 'kept']);
    const sends = [];
    let n = 0, lives = 0;
    const d = doors(b);
    d.ask = async (id) => {
      b.asked[id] = (b.asked[id] || 0) + 1; n++;
      if (n === 1) { sends.push(clock.t, clock.t); clock.t += 20e3; sends.push(clock.t); b.kept.add(id); return { ok: true, calls: 3 }; }   // A: its third call leaves twenty seconds late (a refresh first, the adapter's own pace)
      sends.push(clock.t, clock.t);
      if (b.kind[id] === 'odd') return { ...REPLY.odd, calls: 2 };
      b.kept.add(id); return { ok: true, calls: 2 };
    };
    d.live = async () => { lives++; sends.push(clock.t, clock.t); return { ok: true, calls: 2 }; };   // a live read that refreshes: two calls
    const R = runsOf(mod, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, worstCalls: 3, liveWorstCalls: 2, firstAskAfterMs: 0 });
    await startState(o.st);
    const t0 = clock.t;
    const vA = await R.step(ACC, d);
    clock.t = t0 + 61e3;   // a minute after A was ENTERED (its stamps at the start would be gone; its late call left at t0 + 20 s)
    const vB = await R.step(ACC, d);
    for (let i = 0; i < 120 && lives === 0; i++) { const v = await R.step(ACC, d); if (v.done || v.ended || v.hold) break; clock.t += 1e3; }
    let worst = 0;
    for (const s0 of sends) worst = Math.max(worst, sends.filter((x) => x >= s0 && x < s0 + 60e3).length);
    shut(o);
    return { vA, vB, worst, asks: n, lives, calls: sends.length };
  };
  const real = await sendLeg(E);
  ok(real.vA.asked !== undefined && real.vB.wait === 'hub-minute' && real.worst <= 6 && real.asks >= 3 && real.lives === 1,
    `M4: an ask whose third call left twenty seconds late keeps it in the minute — the next ask a minute after the first was entered WAITS (${J(real.vB)}); over ${real.calls} calls (${real.asks} asks, a live read that refreshed) the most in any minute of SEND instants is ${real.worst}`, real);
  const atStart = copy('    { const ta = tick(); restamp(t, 1, ta); stamp(ta, told - 1); }   // r11839 M4: every call of the ask at the instant it ANSWERED — none was sent later\n', '    for (let k = 1; k < told; k++) asks.push(t);\n', 'the calls stamped at the ask\'s start (4a286acee)', 'stamp-at-start');
  const red = await sendLeg(atStart);
  ok(red.vB.asked !== undefined && red.worst === 7, `RED (the calls stamped at the ask's START — 4a286acee): the next ask goes while the late call is still in the minute — ${red.worst} calls in one minute of send instants`, { vB: red.vB, worst: red.worst });
}

console.log('㉒ 主开发 r15475: a hold of the hub\'s own is due an hour after it was met; an earlier self hold\'s instant never lifts a later hold of another kind');
{
  // the engine's tick stood in: a hold whose time came is lifted, then one step (`mono` = the clock that only rises, `now` = the wall)
  const legOf = async (mod, replies, { ticks, stepMs, wallBack = false, refuseState = false, setBack = false }) => {
    const dir = tmp('hub-hold'), o = openStore(dir), clock = { t: 5e6 }, b = box(['kept', 'kept']);
    const d = doors(b); let k = 0;
    d.ask = async (id) => { b.asked[id] = (b.asked[id] || 0) + 1; const r = replies[Math.min(k++, replies.length - 1)]; if (r.ok) b.kept.add(id); return r; };
    const files = Object.create(o.st);
    if (refuseState) files.oldMailWrite = (a, st, opts) => (opts && opts.land ? Promise.resolve(false) : o.st.oldMailWrite(a, st, opts));   // the state's awaited writes do not land (leg ⑤'s form)
    const R = runsOf(mod, { files, self: markA, verdictOf: verdicts(new Set([1001])), now: () => (wallBack ? 9e9 - clock.t : setBack ? 9e11 + clock.t - (clock.t > 5e6 ? 3 * 86400e3 : 0) : clock.t), mono: () => clock.t, firstAskAfterMs: 0 });   // `setBack`: the wall clock set three days back after the first tick
    await startState(o.st);
    const at = [], dues = [], t0 = clock.t;
    for (let i = 0; i < ticks; i++) {
      const due = R.retryDue(ACC) || R.hubRetryDue(ACC);
      if (due) { dues.push(clock.t - t0); R.lift(ACC); }
      const asks0 = total(b);
      await R.step(ACC, d);
      if (total(b) > asks0) at.push(clock.t - t0);
      clock.t += stepMs;
    }
    const held = R.heldOf(ACC); shut(o);
    return { at, dues, held, asks: total(b) };
  };
  const HOUR = 3600e3, TEN = 600e3;
  // a disk with no room at the first two asks, then room: asked again at the hour and never between, on the clock that only rises
  const low = [{ hold: 'disk-low' }, { hold: 'disk-low' }, { ok: true }];
  const real = await legOf(E, low, { ticks: 13, stepMs: TEN, wallBack: true });
  ok(J(real.at) === J([0, HOUR, 2 * HOUR]) && J(real.dues) === J([HOUR, 2 * HOUR]) && real.held === null,
    `a disk nearly full is looked at again after an hour, and an hour after that — thirteen ticks ten minutes apart, the wall clock running BACK, ${real.asks} looks (${real.at.map((x) => x / 60e3).join(', ')} min); with room the run goes on by itself`, real);
  const noHour = copy('    return held.has(a) && heldSince.has(a) && OMR.hubRetryDue(held.get(a), tick() - heldSince.get(a));\n', '    return false;\n', 'the hub\'s own hold never tried again (10d5caab2)', 'hub-hold-for-ever');
  const redHour = await legOf(noHour, low, { ticks: 13, stepMs: TEN, wallBack: true });
  ok(J(redHour.at) === J([0]) && redHour.held === 'disk-low', `RED (10d5caab2: the hold stands until the hub's next start): two hours on, the disk has room and the run still holds under «${redHour.held}», one look in all`, redHour);
  // a minute's rate, then (its instant passed) the sign-in dead: a person's hold stands over every later tick
  const mixed = [REPLY.rate, { status: 401 }];
  const stands = await legOf(E, mixed, { ticks: 12, stepMs: TEN });
  ok(stands.asks === 2 && stands.held === 'signin-dead' && stands.dues.length === 1, `a rate hold lifted at its instant, then the sign-in dead: held as the person's — ${stands.asks} asks over twelve ticks, nothing more asked of the provider`, stands);
  const stale = copy("return held.has(a) && OMR.SELF_HOLDS.includes(held.get(a)) && u !== undefined && now() >= u; }", "return held.has(a) && u !== undefined && now() >= u; }", 'an instant read for any hold (10d5caab2)', 'stale-instant');
  const redStale = await legOf(stale, mixed, { ticks: 12, stepMs: TEN });
  ok(redStale.asks > 5 && redStale.dues.length > 5, `RED (10d5caab2: the passed instant read for ANY hold): the dead sign-in is asked again at every tick — ${redStale.asks} asks over the same twelve ticks`, redStale);
  // the vendor states a wait of six hours while the state cannot be written: held as the storage's, and still never asked before those six hours
  const stated = [{ ...REPLY.rate, retryAfterSec: 6 * 3600 }, { ok: true }];
  const six = await legOf(E, stated, { ticks: 14, stepMs: HOUR / 2, refuseState: true });
  ok(J(six.at) === J([0, 6 * HOUR, 6.5 * HOUR]) && J(six.dues) === J([6 * HOUR]), `a rate's stated wait stands though its count could not be written: asked again at ${six.at[1] / HOUR} h, not at the first hour, and the other conversation at the tick after (${six.at[2] / HOUR} h)`, six);
  const early = copy('    if (left > 0 && left <= OMR.RETRY_MAX_WAIT_MS) return false;\n', '', 'the storage\'s hour alone', 'stated-wait-lost');
  const redSix = await legOf(early, stated, { ticks: 14, stepMs: HOUR / 2, refuseState: true });
  ok(J(redSix.at.slice(0, 2)) === J([0, HOUR]), `RED (the storage's hour alone): the provider that said six hours is asked again after ${redSix.at[1] / HOUR}`, redSix);
  // …and the wall clock set back three days meanwhile: an instant further ahead than the longest wait there is holds nothing — the storage's hour does
  const back3 = await legOf(E, stated, { ticks: 4, stepMs: HOUR / 2, refuseState: true, setBack: true });
  const anyAhead = copy('    if (left > 0 && left <= OMR.RETRY_MAX_WAIT_MS) return false;\n', '    if (left > 0) return false;\n', 'an instant however far ahead', 'instant-without-bound');
  const redBack = await legOf(anyAhead, stated, { ticks: 4, stepMs: HOUR / 2, refuseState: true, setBack: true });
  ok(J(back3.at) === J([0, HOUR, 1.5 * HOUR]) && J(redBack.at) === J([0]), `the wall clock set back three days after a wait was stated: the instant written before it holds nothing, asked again at ${back3.at[1] / HOUR} h, and the other conversation at the tick after; RED (an instant however far ahead): never within those ticks, and for three days`, { back3, redBack });
  // looked at by the caller and still so: held on under the name it has now, an hour from that look; an account no longer held stays so
  { const dir = tmp('renew'), o = openStore(dir), clock = { t: 5e6 }, b = box(['kept']), d = doors(b);
    d.ask = async () => ({ hold: 'disk-low' });
    const R = runsOf(E, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
    await startState(o.st); await R.step(ACC, d);
    clock.t += HOUR; const due1 = R.hubRetryDue(ACC); R.renew(ACC, 'disk-unread');
    const name = R.heldOf(ACC), due2 = R.hubRetryDue(ACC); clock.t += HOUR; const due3 = R.hubRetryDue(ACC);
    R.lift(ACC); R.renew(ACC, 'disk-low'); const lifted = R.heldOf(ACC); shut(o);
    ok(due1 && name === 'disk-unread' && !due2 && due3 && lifted === null, 'a hold renewed takes its new name and a new hour; one lifted is never brought back by a late look', { due1, name, due2, due3, lifted }); }
  // 主开发 r15490: the hub's one place given up by the account that has it, when the caller says it cannot go — by no other, and never while its step is out
  const placeLeg = async (mod) => {
    const dir = tmp('yield'), o = openStore(dir), clock = { t: 5e6 }, b = box(['kept', 'kept']), d = doors(b);
    const R = runsOf(mod, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
    let out = 'no ask';
    d.ask = async (id) => { R.yieldPlace(ACC); out = R.runningNow(); b.kept.add(id); return { ok: true }; };
    await startState(o.st); await R.step(ACC, d);
    const has = R.runningNow(); R.yieldPlace('another'); const kept = R.runningNow(); R.yieldPlace(ACC); const given = R.runningNow();
    clock.t += TEN; await R.step(ACC, d); const again = R.runningNow(); shut(o);
    return { out, has, kept, given, again };
  };
  const place = await placeLeg(E), placeRed = await placeLeg(copy('if (!busy && running === String(account)) running = null;', 'if (running === String(account)) running = null;', 'the place given up while the step is out', 'yield-mid-step'));
  ok(place.out === ACC && place.has === ACC && place.kept === ACC && place.given === null && place.again === ACC, 'the hub\'s one place is given up by the account that has it, never by another\'s name nor while its step is out; its next step takes it again', place);
  ok(placeRed.out === null, 'RED (given up while the step is out): another account could begin beside an ask still in flight', placeRed);
  // 主开发 r15490: ONE MAIL OF A CONVERSATION A PERSON OPENED, asked in place of the cursor's next — the same gates and the same strikes; the
  // cursor and the hub's one place stay where they are
  const openedLeg = async (mod) => {
    const B = 'gm-b2', dir = tmp('opened'), o = openStore(dir), clock = { t: 5e6 }, a = box(['kept', 'kept', 'kept', 'odd', 'kept']), b2 = box(['kept', 'kept', 'kept', 'kept', 'kept']);
    const R = runsOf(mod, { files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
    await startState(o.st); await startState(o.st, B);
    const out = [], go = async (acc, box1, opened = null) => { const v = await R.step(acc, { ...doors(box1), opened }); out.push(v.asked !== undefined ? v.asked : v.wait || v.hold || '?'); };
    await go(ACC, a); await go(ACC, a, 'm3'); await go(ACC, a, 'm3');   // the run's own first; an opened one the provider answers oddly: struck; the same opened again
    await go(B, b2, 'm2'); await go(B, b2); await go(B, b2, 'm3'); await go(B, b2, 'm4');   // another account's opened ones beside the running one, up to the minute's six
    const running = R.runningNow();
    clock.t += 61e3;
    const end = await drive(R, ACC, a, clock); shut(o);
    return { out, running, end: end.v.done === true ? end.v.counts : end.v, asked: a.asked };
  };
  const op = await openedLeg(E), stolen = await openedLeg(copy('if (opened === null) running = hv.running;', 'running = hv.running;', 'an opened ask takes the place', 'opened-takes-the-place'));
  const moved = await openedLeg(copy('v = { ask: opened, pass: st.pass };', 'v = { ask: opened, pass: st.pass, first: true };', 'an opened ask moves the cursor', 'opened-moves-the-cursor'));
  ok(J(op.out) === J(['m0', 'm3', 'opened-over', 'm2', 'another-account', 'm3', 'hub-minute']) && op.running === ACC,
    `an opened conversation's mail is asked at once, also of an account whose turn it is not, and never past the hub's six calls a minute; one already struck is not asked again for being opened; the running account keeps the place (${op.out.join(', ')})`, op);
  ok(['m0', 'm1', 'm2', 'm4'].every((id) => op.asked[id] === 1) && op.asked.m3 === OMR.REFUSE_AT && op.end && op.end.kept === 4 && op.end.refused === 1,
    `the run then goes on from its cursor to its end: every mail asked once, the odd one ${op.asked.m3} times in all, its opened ask counted among them (${J(op.end)})`, op);
  ok(stolen.running === 'gm-b2' && J(stolen.asked) === J({ m0: 1, m3: 1 }), `RED (the place taken by an opened ask): the running account waits for the whole run of the other (${J(stolen.asked)})`, stolen);
  ok(moved.asked.m1 === undefined && moved.asked.m2 === undefined && moved.asked.m4 === 1, `RED (the cursor moved to the opened one): the mails between are never asked for (${J(moved.asked)})`, moved);
}

for (const c of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 26, label: '' })) ok(c.pass, c.name, c.detail);
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 5).join(' · ') : e}`); }
try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report();
