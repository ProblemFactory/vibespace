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
  const R = E.createOldMailRuns({ files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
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
  const R1 = E.createOldMailRuns({ files: s1, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  await startState(o1.st);
  const first = await drive(R1, ACC, b, clock, { onAsk: (id) => { if (!stopped && b.kind[id] === stopKind) { stopped = true; stopId = id; } } });
  o1.w.forget(path.join(dir, ACC, OMR.STATE_FILE)); o1.w.stop();   // THE HUB DIES: its writer stops, what was only owed is lost
  const o2 = openStore(dir);
  const R2 = E.createOldMailRuns({ files: o2.st, self: markB, verdictOf: verdicts(new Set([1002])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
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
  const RA = E.createOldMailRuns({ files: oA.st, self: markA, verdictOf: verdicts(live), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const RB = E.createOldMailRuns({ files: oB.st, self: markB, verdictOf: verdicts(live), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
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
  const mk = (mod) => (st, live3) => mod.createOldMailRuns({ files: st, self: markA, verdictOf: verdicts(live3), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const real = await takeDuring(mk(E));
  const noCheck = copy('    const own2 = await ownerOf(account);\n    if (own2.hold) return hold(account, own2.hold);\n', '', 'no owner check before the ask', 'no-owner-check');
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
  const R = E.createOldMailRuns({ files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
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
  const mkR = (mod) => mod.createOldMailRuns({ files: liar, self: markA, verdictOf: verdicts(new Set([1001, 1002])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const v3 = await mkR(E).step(ACC, doors(b3));
  const noBack = copy("      const marks = await store.oldMailOwners(account);\n      if (!Array.isArray(marks) || marks.some((m) => m && m.unreadable === true)) return { hold: 'owner-unreadable' };   // r11014 T1: a mark that cannot be read back\n      const back = marks.find((m) => m && m.g === g);\n      if (!back || back.pid !== self.pid || back.start !== self.start || back.bootId !== self.bootId) return { hold: 'another-hub' };\n", '', 'no read-back after a take', 'no-read-back');
  const d3r = tmp('readback-red'), o3r = openStore(d3r), b3r = box(KINDS);   // a folder of its own: the first taker's mark stands in d3
  await startState(o3r.st);
  const liarR = Object.create(o3r.st);
  liarR.oldMailTake = async (a, g) => { await o3r.st.oldMailTake(a, g, markB); return true; };
  const v3r = await noBack.createOldMailRuns({ files: liarR, self: markA, verdictOf: verdicts(new Set([1001, 1002])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 }).step(ACC, doors(b3r));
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
  const mkL = (mod) => mod.createOldMailRuns({ files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const listingLeg = async (mod) => {
    const R = mkL(mod), first = await R.step(ACC, doors(b)), before = total(b);
    fs.renameSync(path.join(dir, ACC), path.join(dir, `${ACC}.aside`)); fs.writeFileSync(path.join(dir, ACC), 'not a folder');   // the account's folder now cannot be listed
    clock.t += 10e3;
    const v = await R.step(ACC, doors(b));
    fs.rmSync(path.join(dir, ACC)); fs.renameSync(path.join(dir, `${ACC}.aside`), path.join(dir, ACC));
    return { first, v, asked: total(b) - before };
  };
  const real = await listingLeg(E);
  const red = await listingLeg(copy("      if (after) { owners.delete(account); return { hold: after === 'unreadable' ? 'owner-unreadable' : 'another-hub' }; }   // another process took a later generation (r11014 T1: a listing that fails is said by its own name)", "      if (after) { owners.delete(account); return { hold: 'another-hub' }; }", 'a failed listing said as another hub (3463810d6)', 'listing-another-hub'));
  ok(real.first.asked !== undefined && real.v.hold === 'owner-unreadable' && real.asked === 0, `AN OWNED RUN WHOSE FOLDER CANNOT BE LISTED holds under its OWN name and asks nothing (r11014 T1): ${J(real.v)}`);
  ok(red.v.hold === 'another-hub', `RED (3463810d6): the same listing said as «another hub» — a person looks for a second VibeSpace that is not there (${J(red.v)})`);
  // a take whose write failed for another reason than «it exists» — the store's name
  const d2 = tmp('take-failed'), o2 = openStore(d2), b2 = box(KINDS);
  await startState(o2.st);
  const failing = Object.create(o2.st);
  failing.oldMailTake = async () => 'failed';
  const v2 = await E.createOldMailRuns({ files: failing, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 }).step(ACC, doors(b2));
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
  const R = E.createOldMailRuns({ files: o.st, self, verdictOf: (m) => PI.tokenVerdict(m.pid, m.start, m.bootId), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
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
  const R = mod.createOldMailRuns({ files: s, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const out = [];
  for (let i = 0; i < 4; i++) { out.push(await R.step(ACC, doors(b))); clock.t += 10e3; }
  shut(o);
  return { out, asks: total(b) };
}
{
  const real = await failLeg(E);
  ok(real.out[0].hold === 'store-error' && real.asks === 1 && real.out.slice(1).every((v) => v.hold === 'store-error' && v.still === true),
    `the first mail's strike did not land: the run HOLDS («store-error») and asks nothing more (${real.asks} ask in four steps) until a lift`, real.out);
  const blind = copy("    if (!(await store.oldMailWrite(account, a.state, { land: a.land }))) return hold(account, 'store-error');   // an exception not on disk: nothing more is asked",
    '    await store.oldMailWrite(account, a.state, { land: a.land });', 'the write\'s answer not read', 'write-blind');
  const red = await failLeg(blind);
  ok(red.asks > 1, `RED (the write's answer not read): the run asks on over a strike that is not on disk (${red.asks} asks in four steps)`);
}

// ═══ ⑥ THE HUB's ONE RUNNING PLACE ═══
console.log('⑥ the hub\'s one running place: a second account waits; the first held, the second becomes the running one');
{
  const dir = tmp('place'), o = openStore(dir), clock = { t: 1e6 };
  const b1 = box(['kept', 'rate', 'kept']), b2 = box(['kept', 'kept']);
  await startState(o.st, 'gm-1'); await startState(o.st, 'gm-2');
  const R = E.createOldMailRuns({ files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  const s1 = await R.step('gm-1', doors(b1)); clock.t += 10e3;
  const w2 = await R.step('gm-2', doors(b2)); clock.t += 10e3;
  const h1 = await R.step('gm-1', doors(b1)); clock.t += 10e3;
  const s2 = await R.step('gm-2', doors(b2)); clock.t += 10e3;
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
  const R = E.createOldMailRuns({ files: o.st, self: markA, verdictOf: verdicts(new Set([1001])), now: () => clock.t, mono: () => clock.t, firstAskAfterMs: 0 });
  await R.step(ACC, doors(b));
  await o.w.durable(path.join(dir, ACC, OMR.STATE_FILE));
  const had = fs.readdirSync(path.join(dir, ACC)).filter((f) => f === OMR.STATE_FILE || f.startsWith(OMR.OWNER_PREFIX));
  await R.drop(ACC);
  const left = fs.readdirSync(path.join(dir, ACC)).filter((f) => f === OMR.STATE_FILE || f.startsWith(OMR.OWNER_PREFIX));
  const read = await o.st.oldMailRead(ACC);
  const ENG = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  ok(had.length === 2 && left.length === 0 && read.missing === true && R.runningNow() === null && /if \(why === 'removed'\) OldMailFiles\.createOldMailFiles\(\{ dir: store\.dir \}\)\.oldMailDrop\(id\)/.test(ENG),
    `a removed account's run is dropped at the removal: its state and its owner marks gone (${had.join(' ')} → none), the running place freed, a read now «missing»; the engine's dropLive calls the door at «removed»`);
  shut(o);
}

for (const c of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 5, label: '' })) ok(c.pass, c.name, c.detail);
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 5).join(' · ') : e}`); }
try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report();
