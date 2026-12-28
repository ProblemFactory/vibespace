#!/usr/bin/env node
// test-pool-moves — row B-f8f8, step 3 (主开发 r18183 (4) / r18220 (2) (6)), lane hub-loop-stalls: A MOVE OF A POOL'S LINK LEAVES THE LOOP.
// The pool moves a conversation, or its default, to another account by a link's rename and the new sign-in file's time; done in their step they held everybody's windows on
// a slow disk (src/accounts.js moveLink; src/account-material.js repointPoolSymlinkAside; the kept link: src/pool-links-kept.js `moving`).
//   ① the same steps, none of them on the loop; it counts at its landing: until then the link is not known, nobody is told and no row says it
//   ② two moves of one link: each begins from what the link says on the disk at that moment; the last one asked wins, one that waited between them tells nobody
//   ③ the one out fails: the next goes all the same; the last one fails: the link stands as it was, and nobody is told of a move
//   ④ a move that asks for the account the last one asked for joins it: one rename, both told
//   ⑤ a write of the hub's own step over a move that is out stands: the link ends as that write said, and the move tells nobody
//   ⑥ a member signed out since the decision, or whose removal was pressed since, takes nothing; one that may not carry the link is refused by name in the step
//   ⑦ four are out at once, whatever waits; a start's look at a sign-in that the disk does not say holds none of the four
//   ⑧ a restart between the decision and the landing: the link on the disk is the truth; nothing was booked, nobody told
//   ⑨ the pool's default moves the same way
//   ⑩ what its landing asks finds the link as it now is, and a move asked there is made behind it
//   ⑪ an account that goes away takes the moves onto it with it: the link ends where the disk had it; one behind it that goes to another account stands
//   ⑫ a pool that goes away takes all of its moves with it: no link of it comes back
//   ⑬ a move that was taken over is joined by nobody, and one taken over before its rename makes none
//   ⑭ the record's row carries the instant of the rename, from which the running program may follow
// Every account, sign-in and folder is made up; a held disk is a promise in the leg's hand; no leg waits for a clock.
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { diskAnswered } from './lib/disk-answers.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), ROOT = scratchDir('pool-moves'), AMF = 'src/accounts.js';
process.env.CODEX_HOME = path.join(ROOT, 'shared-codex');   // never a real ~/.codex

// ── THE DISK, off the loop: a rename onto a link of a scene is held or refused by its place; and every call of the runtime that asks the disk ON the loop is written down
const raw = { rename: fs.promises.rename, readlink: fs.readlinkSync, lstat: fs.lstatSync }, disk = { hold: new Map(), fail: new Map(), renames: [], out: 0, peak: 0, loop: null };
fs.promises.rename = async function (from, to, ...a) {
  const p = String(to); if (!/pool/.test(p)) return raw.rename.call(this, from, to, ...a);
  disk.renames.push(p); disk.out++; disk.peak = Math.max(disk.peak, disk.out);
  try {
    if (disk.hold.has(p)) await disk.hold.get(p).p;
    if (disk.fail.has(p)) throw Object.assign(new Error('a placed refusal'), { code: disk.fail.get(p) });
    return await raw.rename.call(this, from, to, ...a);
  } finally { disk.out--; }
};
// …what is laid beside a link before it, and a sign-in file's new time behind it, wait in the leg's hand too
const raws = { symlink: fs.promises.symlink, utimes: fs.promises.utimes, open: fs.promises.open }, lays = new Map(), times = new Map(), signIns = new Map(), asked = { lays: 0, times: 0, signIns: 0 };
fs.promises.open = async function (p, ...a) { if (signIns.has(String(p))) { asked.signIns++; await signIns.get(String(p)).p; } return raws.open.call(this, p, ...a); };   // (a start's own look at a sign-in)
fs.promises.symlink = async function (to, at, ...a) { const p = String(at).replace(/\.swap-\w+$/, ''); if (lays.has(p)) { asked.lays++; await lays.get(p).p; } return raws.symlink.call(this, to, at, ...a); };
fs.promises.utimes = async function (p, ...a) { if (times.has(String(p))) { asked.times++; await times.get(String(p)).p; } return raws.utimes.call(this, p, ...a); };
const ASKS = ['readFileSync', 'readlinkSync', 'statSync', 'lstatSync', 'openSync', 'readdirSync', 'existsSync', 'realpathSync', 'accessSync', 'readSync', 'fstatSync', 'symlinkSync', 'renameSync', 'mkdirSync', 'utimesSync', 'unlinkSync', 'writeFileSync'];
/** every call that asks a disk on the loop from now to `end()`, under the scene's folder */
function onTheLoop(dir) {
  const was = {}, asked = [];
  for (const n of ASKS) { was[n] = fs[n]; fs[n] = Object.assign(function (...a) { if (String(a[0]).startsWith(dir) || String(a[1]).startsWith(dir)) asked.push(`${n} ${path.basename(String(a[0]))}`); return was[n].apply(fs, a); }, was[n]); }
  return { asked, end: () => { for (const n of ASKS) fs[n] = was[n]; return asked; } };
}
const { AccountManager } = require(path.join(REPO, AMF));
const { waitEverySave } = require('./lib/accounts-landed.cjs');
waitEverySave(AccountManager);
const BEAT = require(path.join(REPO, 'src/server/pool-links-beat.js')), MU = mutantCopies('pool-moves', REPO), SRC = fs.readFileSync(path.join(REPO, AMF), 'utf8');
const amWith = (from, to, tag) => waitEverySave(MU.load(AMF, anchored(SRC, from, to, tag), tag).AccountManager);
const J = JSON.stringify, gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
const turns = async (n = 40) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); await diskAnswered(); };   // …and what was asked of the disk by then has its answer; what a scene holds is in its hand
const until = async (fn) => { for (let i = 0; i < 400 && !fn(); i++) await new Promise((r) => setTimeout(r, 5)); return !!fn(); };   // …an event the product brings a moment later; the bound only ends a wait that fails
const quietly = (fn) => { const o = [console.log, console.warn, console.error]; console.log = console.warn = console.error = () => { }; const back = () => { [console.log, console.warn, console.error] = o; }; let v; try { v = fn(); } catch (e) { back(); throw e; } if (v && typeof v.then === 'function') return v.finally(back); back(); return v; };

// ── THE WORLD: accounts A, B, C and one pool of the three, A its default; its links read off the loop, as the server's hub has it
const CREDS = (id) => J({ claudeAiOauth: { accessToken: ['tok', id].join('-'), refreshToken: ['r', id].join('-'), expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
let worlds = 0;
async function world({ AMC = AccountManager, at = null } = {}) {
  const dataDir = at || path.join(ROOT, 'w' + (++worlds), 'data'), told = { links: 0, list: 0 };
  fs.mkdirSync(dataDir, { recursive: true });
  const am = quietly(() => new AMC({ dataDir, onChange: () => { told.list++; }, onSessionLinks: () => { told.links++; } })), id = {};
  if (at) for (const a of am.list().accounts) { if (a.type === 'pooled') id.P = a.id; else id[a.name.slice(-1)] = a.id; }
  else {
    for (const t of ['A', 'B', 'C']) { id[t] = am.createSubscription({ name: 'acct-' + t }).id; fs.writeFileSync(path.join(am.subDir(id[t]), '.credentials.json'), CREDS(id[t]), { mode: 0o600 }); }
    id.P = am.createPool({ name: 'pool-made-up', backend: 'claude', members: [id.A, id.B, id.C] }).id; quietly(() => am.setPoolTarget(id.P, id.A));
  }
  const P = id.P, name = (x) => ['A', 'B', 'C'].find((k) => id[k] === x) || (x == null ? 'nobody' : String(x)), link = (sid) => (sid == null ? am._poolLinkDir(am.get(P)) : am.sessionPoolLinkPath(P, sid));
  const beat = BEAT.create({ accounts: am, door: { readlink: (p) => fs.promises.readlink(p), names: (p) => fs.promises.readdir(p), ends: () => 0 }, held: () => [], log: () => { }, warn: () => { }, set: () => ({ unref() { } }), clear: () => { } });
  const w = { am, id, P, name, link, told, dataDir, beat,
    on: (sid) => { try { return name(path.basename(raw.readlink.call(fs, link(sid)))); } catch (e) { return e.code; } },
    knows: (sid) => { const k = am.linkKnown(P, sid); return k.unknown ? `not known (${k.unknown})` : k.nobody ? 'nobody' : name(k.member); },
    place: (sid, m) => quietly(() => am.ensureSessionPoolLink(P, sid, id[m], { why: 'spawn' })),
    rows: (sid) => am.slotTransitions.all().filter((r) => (r.sessionId || null) === (sid || null) && r.why !== 'spawn').map((r) => `${name(r.from)}>${name(r.to)} ${r.why}`),
    /** a move asked for → its story: `said` what its asker was told, `end` how it ended */
    move: (sid, m, why = 'per-session-switch') => { const x = { said: [], end: null }; x.p = am.moveLink(P, sid, id[m], { why, landed: (r) => { x.said.push(`landed ${name(r.from)}>${name(r.to)}`); if (x.then) x.then(); }, failed: (e) => { x.said.push(`failed ${e.code || e.message}`); } }).then((how) => { x.end = how; }); return x; },
    hold: (sid) => { const g = gate(); disk.hold.set(link(sid), g); return () => { disk.hold.delete(link(sid)); g.open(); }; },
    out: (sid) => until(() => disk.renames.includes(link(sid))),   // its rename is with the disk
  };
  await quietly(() => beat.beat()); await turns(4); disk.renames.length = 0; disk.peak = 0;
  return w;
}

console.log('① NONE OF ITS STEPS IS ON THE LOOP, AND IT COUNTS AT ITS LANDING');
{
  const w = await world(); w.place('s1', 'B'); await turns(4);
  const creds = path.join(w.am.subDir(w.id.A), '.credentials.json'); fs.utimesSync(creds, 1e9, 1e9);
  const open = w.hold('s1'), before = { links: w.told.links }, L = onTheLoop(w.dataDir), m = w.move('s1', 'A'); await w.out('s1');
  const out = { on: w.on('s1'), knows: w.knows('s1'), moving: w.am.linkMoving(w.P, 's1'), said: m.said.length, rows: w.rows('s1').length, told: w.told.links - before.links };
  open(); await m.p; await turns(4); const asked = L.end();
  ok(out.on === 'B' && out.knows === 'not known (writing)' && out.moving && out.said === 0 && out.rows === 0 && out.told === 0, 'while its rename is with the disk: the link says the old account, what the hub keeps of it is «not known», nobody was told and no row says a move', out);
  ok(m.end === 'landed' && J(m.said) === J(['landed B>A']) && w.on('s1') === 'A' && w.knows('s1') === 'A' && J(w.rows('s1')) === J(['B>A per-session-switch']) && w.told.links > before.links && !w.am.linkMoving(w.P, 's1'), 'at its landing, in one step: the link, what is kept of it, the row, the pages, and its asker, told once', { said: m.said, on: w.on('s1'), rows: w.rows('s1') });
  ok(fs.statSync(creds).mtimeMs > 1e12 + 1 && !fs.readdirSync(path.dirname(w.link('s1'))).some((n) => n.includes('.swap-')), 'the new account\'s sign-in file has a new time (a running program reads it again by that), and nothing is left beside the link');
  ok(asked.length === 0, 'from the ask to the landing the hub asked its disk nothing on the loop', asked);
  const L2 = onTheLoop(w.dataDir); quietly(() => w.am.ensureSessionPoolLink(w.P, 's1', w.id.B, { why: 'pin' })); const inStep = L2.end();
  ok(['symlinkSync', 'renameSync', 'utimesSync'].every((n) => inStep.some((x) => x.startsWith(n))), 'RED CONTROL (the same move made in its step): the link, its rename and the sign-in\'s time are asked on the loop, and the count sees them', inStep);
}

console.log('② TWO MOVES OF ONE LINK: each from what the disk says at that moment; the last one asked wins');
{
  const w = await world(); w.place('s1', 'B'); await turns(4);
  const open = w.hold('s1'), a = w.move('s1', 'A'); await w.out('s1');
  const c = w.move('s1', 'C'), b = w.move('s1', 'B', 'pin'); await turns(4); open(); await Promise.all([a.p, b.p, c.p]);
  ok(J([a.said, c.said, b.said]) === J([['landed B>A'], [], ['landed A>B']]) && c.end === 'superseded' && w.on('s1') === 'B' && J(w.rows('s1')) === J(['B>A per-session-switch', 'A>B pin']), 'the one out lands (B>A); one that waited behind it and was asked over again tells nobody; the last one lands from A, where the link then stood', { a: a.said, c: [c.said, c.end], b: b.said, rows: w.rows('s1') });
}

console.log('③ A MOVE THAT FAILS');
/** one that is out and meant C fails, and one for A stands behind it */
const failsFirst = async (AMC) => {
  const w = await world({ AMC }); w.place('s1', 'B'); await turns(4);
  const open = w.hold('s1'), n = w.move('s1', 'C'); await w.out('s1'); const last = w.move('s1', 'A');
  disk.fail.set(w.link('s1'), 'EIO'); open(); await quietly(() => n.p); disk.fail.clear(); await last.p;
  return { n: n.said, last: last.said, end: last.end, on: w.on('s1'), rows: w.rows('s1') };
};
{
  const r = await failsFirst(AccountManager);
  ok(J([r.n, r.last]) === J([['failed EIO'], ['landed B>A']]) && r.on === 'A' && J(r.rows) === J(['B>A per-session-switch']), 'the one out fails: the next goes all the same, from B, where the link still stands, never from C, which the one before it meant', r);
  const x = await failsFirst(amWith('      this._moveLands(job, told, r, err);\n', "      this._moveLands(job, told, r, err); if (err && m.next) { m.next.end('dropped'); m.next = null; }\n", 'a-failure-ends-the-chain'));
  ok(x.last.length === 0 && x.on === 'B', 'RED CONTROL (a failure takes the one behind it along): the conversation stays on B', x);
}
{
  const w = await world(); w.place('s1', 'B'); await turns(4); const told = w.told.links;
  disk.fail.set(w.link('s1'), 'EIO'); const a = w.move('s1', 'A'); await quietly(() => a.p); await w.am.linkSettled(w.P, 's1'); await turns(4);
  ok(J(a.said) === J(['failed EIO']) && a.end === 'failed' && w.on('s1') === 'B' && w.rows('s1').length === 0 && w.told.links === told && w.knows('s1') === 'B', 'the last one asked fails: its asker hears why, the link stands as it was and is read again, no row, no page told', { said: a.said, on: w.on('s1'), knows: w.knows('s1'), rows: w.rows('s1') });
  ok(!fs.readdirSync(path.dirname(w.link('s1'))).some((n) => n.includes('.swap-')), '…and what it laid beside the link is gone');
  disk.fail.clear();
}

console.log('④ A MOVE FOR THE ACCOUNT THE LAST ONE ASKED FOR JOINS IT');
{
  const two = async (AMC) => { const w = await world({ AMC }); w.place('s1', 'B'); await turns(4); const open = w.hold('s1'), a = w.move('s1', 'A'), b = w.move('s1', 'A', 'pin'); await w.out('s1'); open(); await Promise.all([a.p, b.p]); return { a: a.said, b: b.said, ends: [a.end, b.end], renames: disk.renames.length, rows: w.rows('s1') }; };
  const r = await two(AccountManager);
  ok(J(r.a) === J(['landed B>A']) && J(r.b) === J(r.a) && r.renames === 1 && r.rows.length === 1, 'one rename, one row, and both askers are told at the one landing', r);
  const x = await two(amWith("    if (last && last.memberId === memberId) { last.askers.push(asker); if (start) last.start = true; return last.done; }\n", '', 'nobody-joins'));
  ok(x.renames === 2 && J(x.b) === J(['landed A>A']), 'RED CONTROL (no joining): the link is renamed twice, and the second asker is told of a move from A to A', x);
  // a conversation that starts joins a move of the pool's that still waits: its account's sign-in is read by the start's own road (row B-04b2)
  const starts = async (AMC) => { const w = await world({ AMC }), own = w.am._signedInNow.bind(w.am), roads = []; w.place('s1', 'B'); await turns(4); w.am._signedInNow = (id, o = {}) => { roads.push(o.urgent ? 'the start\'s' : 'the door\'s'); return own(id, o); }; const open = w.hold('s1'), c = w.move('s1', 'C'); await w.out('s1'); const a = w.move('s1', 'A'), s = w.move('s1', 'A', 'spawn'); open(); await Promise.all([c.p, a.p, s.p]); return { roads: roads.join(', '), on: w.on('s1'), told: [a.said.length, s.said.length] }; };
  const j = await starts(AccountManager), jx = await starts(amWith(' if (start) last.start = true;', '', 'joins-as-it-is'));
  ok(j.roads === "the door's, the start's" && j.on === 'A' && J(j.told) === J([1, 1]), 'a start that joins a move which still waits: the sign-in is read as a start reads it', j); ok(jx.roads === "the door's, the door's", 'RED CONTROL (it joins the move as it is): read through the door that refuses what hung once', jx);
}

console.log('⑤ A WRITE OF THE HUB\'s OWN STEP OVER A MOVE THAT IS OUT STANDS');
{
  // the overtaken rename has come late, and somebody reads the link on the loop before it is written again: what is kept then is what was written
  const read = async (AMC) => { const w = await world({ AMC }), own = w.am._writeAgain.bind(w.am); let saw = null; w.place('s1', 'B'); await turns(4); const open = w.hold('s1'), a = w.move('s1', 'A'); await w.out('s1'); w.am._writeAgain = (...x) => { w.am._links.wrote(w.P, w.am._linkName('s1'), path.basename(fs.readlinkSync(w.link('s1')))); saw = w.knows('s1'); return own(...x); }; w.place('s1', 'C'); open(); await a.p; await w.am.moveSettled(w.P, 's1'); await turns(4); return { saw, on: w.on('s1'), knows: w.knows('s1') }; };
  const rd = await read(AccountManager), rx = await read(amWith(" && m.over === undefined) this._links.wrote(job.poolId, this._linkName(job.sessKey), over); }", ' && false) { } }', 'nobody-tells-the-kept-links'));
  ok(rd.saw === 'A' && rd.on === 'C' && rd.knows === 'C', 'a look between the late rename and the second write: the link says what the hub wrote, and so does what is kept of it', rd); ok(rx.on === 'C' && rx.knows === 'A', 'RED CONTROL (the kept links are not told): they say the overtaken account until the next beat', rx);
  const over = async (AMC, how) => { const w = await world({ AMC }); w.place('s1', 'B'); await turns(4); const open = w.hold('s1'), a = w.move('s1', 'A'); await w.out('s1'); const waits = w.move('s1', 'B', 'pin'); quietly(() => how(w)); open(); await Promise.all([a.p, waits.p]); await w.am.moveSettled(w.P, 's1'); await turns(4); return { a: [a.said, a.end], waits: [waits.said, waits.end], on: w.on('s1'), knows: w.knows('s1'), rows: w.rows('s1') }; };
  const restart = (w) => w.am.ensureSessionPoolLink(w.P, 's1', w.id.C, { why: 'restart' });
  const r = await over(AccountManager, restart);
  ok(r.on === 'C' && r.knows === 'C' && J(r.a) === J([[], 'superseded']) && J(r.waits) === J([[], 'superseded']) && J(r.rows) === J(['B>C restart']), 'a start writes C while a move to A is at its rename: the link ends at C, the move and the one behind it tell nobody, and one row says C', r);
  const gone = await over(AccountManager, (w) => w.am.dropSessionPoolLink(w.P, 's1', fs.unlinkSync));
  ok(gone.on === 'ENOENT' && gone.a[1] === 'superseded' && gone.rows.length === 0, 'a conversation ends while its link moves: the link is not brought back', gone);
  const x = await over(amWith("if (await this._writeAgain(job, at, over) && m.over === undefined) this._links.wrote(job.poolId, this._linkName(job.sessKey), over); }", '}', 'overtaken-not-written-again'), restart);
  ok(x.on === 'A', 'RED CONTROL (the late rename is left standing): the link names A while the hub believes C', x);
}

console.log('⑥ WHO MAY TAKE IT');
const CARRY = '          if (job.start) this._mayCarry(job.memberId); else await this._signedInNow(job.memberId);\n';
{
  const out = async (AMC) => {
    const w = await world({ AMC }); w.place('s1', 'B'); await turns(4);
    const open = w.hold('s1'), a = w.move('s1', 'A'); await w.out('s1'); const c = w.move('s1', 'C');
    fs.writeFileSync(path.join(w.am.subDir(w.id.C), '.credentials.json'), '{}'); open(); await a.p; await quietly(() => c.p);
    return { w, a: a.said, c: c.said, on: w.on('s1') };
  };
  const { w, ...r } = await out(AccountManager), { w: _w, ...x } = await out(amWith(CARRY, '', 'not-looked-at-again'));
  ok(J(r.a) === J(['landed B>A']) && J(r.c) === J(['failed signed-out']) && r.on === 'A', 'a member signed out since the decision takes nothing: it is looked at again right before the write', r);
  ok(x.on === 'C', 'RED CONTROL (no second look): the conversation lands on a member that is signed out', x);
  const going = async (AMC) => {   // its removal is pressed while the move waits: its row stands until that is on the disk
    const w = await world({ AMC }); w.place('s1', 'B'); await turns(4);
    const open = w.hold('s1'), a = w.move('s1', 'A'); await w.out('s1'); const c = w.move('s1', 'C'), back = w.am.going(w.id.C); open(); await a.p; await quietly(() => c.p); back();
    return { c: c.said, on: w.on('s1') };
  };
  const g = await going(AccountManager), gx = await going(amWith('if (leavingHow(this, id) || !says', 'if (!says', 'goes-onto-one-that-leaves'));
  ok(J(g.c) === J(['failed signed-out']) && g.on === 'A', 'nor does an account whose removal was pressed since the decision', g);
  ok(gx.on === 'C', 'RED CONTROL (the look asks the sign-in alone): the conversation is moved onto the account that is being removed', gx);
  const refused = []; for (const [sid, m] of [['s1', 'no-such'], [null, 'no-such'], ['s1', w.P]]) { try { w.am.moveLink(w.P, sid, m, {}); refused.push('taken'); } catch (e) { refused.push(/^not a /.test(e.message) ? 'by name' : e.message); } }
  ok(J(refused) === J(['by name', 'by name', 'by name']) && !w.am.linkMoving(w.P, 's1'), 'what may carry no link is refused by name in the step, for a conversation and for the default, and nothing is out', refused);
}

console.log('⑦ FOUR AT ONCE');
{
  const many = async (AMC) => { const w = await world({ AMC }), sids = ['s1', 's2', 's3', 's4', 's5', 's6']; for (const s of sids) w.place(s, 'B'); await turns(4); disk.renames.length = 0; disk.peak = 0; const opens = sids.map((s) => w.hold(s)), ms = sids.map((s) => w.move(s, 'A')); await until(() => disk.out >= 4); await turns(); const peak = disk.peak; for (const o of opens) o(); await Promise.all(ms.map((m) => m.p)); return { peak, on: sids.map((s) => w.on(s)).join('') }; };
  const r = await many(AccountManager), x = await many(amWith('const MOVES_AT_ONCE = 4;', 'const MOVES_AT_ONCE = 99;', 'all-at-once'));
  ok(r.peak === 4 && r.on === 'AAAAAA', 'six moves over a disk that does not answer: four are with it, two wait here, and all six land once it answers', r);
  ok(x.peak === 6, 'RED CONTROL (no bound): all six stand on it', x);
}
const creds = (w, t) => path.join(w.am.subDir(w.id[t]), '.credentials.json'), LOOK = SRC.slice(SRC.indexOf('      for (let looked = false; ;) {\n'), SRC.indexOf('      try {\n        if (!err && m.over === undefined) {\n'));   // a start's look, then a place
{
  // 主开发 r18701 (B1): the look a start makes at its account's sign-in has half a minute. Four of them on a disk that does not say it, and a move of the pool's to another account
  const beside = async (AMC, own) => {
    const w = await world({ AMC }), sids = ['s1', 's2', 's3', 's4']; for (const s of [...sids, 's5']) w.place(s, 'B'); await turns(4);
    const g = gate(), from = asked.signIns; signIns.set(creds(w, 'A'), g); const ms = sids.map((s) => w.move(s, 'A', 'spawn')); await until(() => asked.signIns - from >= 3); await turns(4);   // (three are read at once, the fourth waits in the starts' line)
    const other = w.move('s5', 'C'); if (own) await until(() => other.end); else await turns(60);
    const then = { other: w.on('s5'), starts: sids.map((s) => w.on(s)).join('') }; signIns.delete(creds(w, 'A')); g.open(); await Promise.all([...ms, other].map((m) => m.p)); return { ...then, after: [...sids, 's5'].map((s) => w.on(s)).join('') };
  };
  const inPlace = anchored(anchored(SRC, LOOK, '      await this._movePlace(); placed = true;\n', 'looks-in-its-place'), CARRY, '          await this._signedInNow(job.memberId, { urgent: job.start });\n', 'looks-in-its-place'), r = await beside(AccountManager, true), x = await beside(waitEverySave(MU.load(AMF, inPlace, 'looks-in-its-place').AccountManager), false);
  ok(r.other === 'C' && r.starts === 'BBBB' && r.after === 'AAAAC', 'four starts wait for a sign-in the disk does not say: a move of the pool\'s lands beside them, and they land once it is said', r);
  ok(x.other === 'B' && x.after === 'AAAAC', 'RED CONTROL (each looks in the place of its move): the pool moves nobody until that disk answers', x);
}
{
  // …and what happens while its move waits for a place: a start that joins it there has its look too, and a removal pressed there is seen in the step before the write
  const full = async (AMC, then) => { const w = await world({ AMC }), sids = ['s1', 's2', 's3', 's4'], own = w.am._signedInNow.bind(w.am), roads = []; for (const s of [...sids, 's5']) w.place(s, 'B'); await turns(4); const opens = sids.map((s) => w.hold(s)), ms = sids.map((s) => w.move(s, 'C')); await until(() => disk.out >= 4);
    w.am._signedInNow = (id, o = {}) => { roads.push(o.urgent ? 'the start\'s' : 'the door\'s'); return own(id, o); }; const mine = await then(w, roads); await turns(4); for (const o of opens) o(); await quietly(() => Promise.all([...ms, ...mine].map((m) => m.p))); return { roads: roads.join(', '), said: mine.map((m) => m.said.join()), on: w.on('s5') }; };
  const joins = async (w) => { const a = w.move('s5', 'A'); await turns(4); return [a, w.move('s5', 'A', 'spawn')]; }, r = await full(AccountManager, joins), x = await full(amWith('        if (looked || !job.start) break;\n', '        break;\n', 'joins-unlooked'), joins);
  ok(r.roads === "the start's" && r.on === 'A' && J(r.said) === J(['landed B>A', 'landed B>A']), 'a start joins a move that waits for its place: the sign-in is looked at as a start looks, before the place is taken', r);
  ok(x.roads === '' && x.on === 'A', 'RED CONTROL (the place is kept as it was taken): nobody looked', x);
  const pressed = async (w, roads) => { const a = w.move('s5', 'A', 'spawn'); await until(() => roads.length); await turns(20); w.am.going(w.id.A); return [a]; }, g = await full(AccountManager, pressed), gx = await full(amWith(CARRY, '          if (!job.start) await this._signedInNow(job.memberId);\n', 'asks-nobody-again'), pressed);
  ok(J(g.said) === J(['failed signed-out']) && g.on === 'B', 'the account\'s removal is pressed behind the start\'s look, while its move waits: nothing goes onto it', g);
  ok(gx.on === 'A', 'RED CONTROL (not asked again before the write): the link names the account that is being removed', gx);
}

console.log('⑧ A RESTART BETWEEN THE DECISION AND THE LANDING');
{
  const w = await world(); w.place('s1', 'B'); await turns(4); w.am.slotTransitions.flush?.();
  const told = w.told.links; w.hold('s1'); const a = w.move('s1', 'A'); await w.out('s1');   // the disk never answers: the hub ends here
  const again = await world({ at: w.dataDir }); await again.am.readLinkAgain(`${again.P}/s1`); await turns(4);   // the first look that misses that link has it read
  ok(again.on('s1') === 'B' && again.knows('s1') === 'B' && again.rows('s1').length === 0 && a.said.length === 0 && w.told.links === told, 'the link on the disk is the truth: the hub that starts knows B, no row says a move, and nobody was told of one', { on: again.on('s1'), knows: again.knows('s1'), rows: again.rows('s1') });
}

console.log('⑨ THE POOL\'s DEFAULT');
{
  const w = await world(), list = w.told.list, open = w.hold(null), m = w.move(null, 'C', 'pool-switch'); await w.out(null);
  const out = { on: w.on(null), known: w.knows(null), follower: w.knows('no-link'), told: w.told.list - list }; open(); await m.p; await w.am.displaySettled(); await turns(4);
  ok(out.on === 'A' && out.known === 'not known (writing)' && out.follower === 'not known (writing)' && out.told === 0 && J(m.said) === J(['landed A>C']) && w.on(null) === 'C' && w.am.poolCurrent(w.P) === w.id.C && w.told.list > list, 'the default moves the same way: whoever has no link of its own is not known with it, and the list is told at the landing', { out, said: m.said });
}

console.log('⑩ WHAT ITS LANDING ASKS');
{
  const w = await world(); w.place('s1', 'B'); await turns(4); const seen = {}; let next = null;
  const m = w.move('s1', 'A'); m.then = () => { Object.assign(seen, { moving: w.am.linkMoving(w.P, 's1'), knows: w.knows('s1') }); next = w.move('s1', 'C', 'pin'); };
  await m.p; const nextOut = !!next; if (next) await next.p;
  ok(seen.moving === false && seen.knows === 'A' && nextOut && J(next.said) === J(['landed A>C']) && w.on('s1') === 'C', 'its asker finds the link as it now is, no longer on its way; a move it asks for there is made behind this one', { seen, next: next && next.said });
}

console.log('⑪ AN ACCOUNT GOES AWAY WHILE A MOVE ONTO IT IS OUT');
{
  /** a move from B to C is at its rename, `behind` stands behind it, and C is deleted */
  const away = async (AMC, behind = null) => {
    const w = await world({ AMC }); w.place('s1', 'B'); await turns(4); const open = w.hold('s1'), c = w.move('s1', 'C'); await w.out('s1'); const goes = [w.name(w.am.linkGoesTo(w.P, 's1'))], n = behind ? w.move('s1', behind, 'pin') : null; goes.push(w.name(w.am.linkGoesTo(w.P, 's1')));
    quietly(() => w.am.remove(w.id.C)); goes.push(w.name(w.am.linkGoesTo(w.P, 's1'))); const said = w.knows('s1'); open(); await c.p; if (n) await n.p; await w.am.moveSettled(w.P, 's1'); await turns(4);
    return { goes, said, c: [c.said, c.end], n: n && [n.said, n.end], on: w.on('s1'), knows: w.knows('s1'), rows: w.rows('s1'), folder: fs.existsSync(w.am.subDir(w.id.C)), strays: w.am.slotTransitions.all().filter((r) => /\.swap-/.test(r.sessionId || '')).length };
  };
  const r = await away(AccountManager);
  ok(r.on === 'B' && r.knows === 'B' && r.said === 'B' && J(r.c) === J([[], 'superseded']) && r.rows.length === 0 && !r.folder, 'the deleted account\'s folder is gone, the late rename onto it is written over with what the link said, and nobody was told of a move', r);
  const u = await away(amWith(".filter((k) => !LAID_BESIDE.test(k)).map((k) => ({ sessKey: k,", '.map((k) => ({ sessKey: k,', 'what-is-laid-beside-is-a-conversation'));
  ok(r.strays === 0 && u.strays > 0, 'the link that is laid beside it meanwhile is nobody\'s: the deletion places no conversation by it, and no row names one', { rows: r.strays, listed: u.strays });
  ok(J(r.goes) === J(['C', 'C', 'nobody']), '…while it was out the link went to C; from the deletion on it goes nowhere', r.goes);
  const x = await away(amWith("        this._movesTurnBack(pool, removedId, (sessKey) => { if (alive.length) this._unplace(pool, sessKey, removedId, removedProvider); });", '        ', 'the-moves-onto-it-go-on'));
  ok(x.on === 'C' && !x.folder, 'RED CONTROL (nobody looks at what is out): the conversation\'s link names a folder that is gone', x);
  const a = await away(AccountManager, 'A');
  ok(a.on === 'A' && J(a.c) === J([[], 'superseded']) && J(a.n) === J([['landed B>A'], 'landed']) && J(a.rows) === J(['B>A pin']) && J(a.goes) === J(['C', 'A', 'A']), 'one that stands behind it and goes to another account is made, from where the link stood', a);
  // the one that is deleted is where the WAITING move goes: that one is dropped, the one out lands
  const w = await world(); w.place('s1', 'B'); await turns(4); const open = w.hold('s1'), first = w.move('s1', 'A'); await w.out('s1'); const last = w.move('s1', 'C', 'pin'); quietly(() => w.am.remove(w.id.C)); open(); await Promise.all([first.p, last.p]); await turns(4);
  ok(w.on('s1') === 'A' && J(first.said) === J(['landed B>A']) && last.end === 'superseded' && last.said.length === 0, 'the account a waiting move goes to is deleted: that move is dropped, the one that is out lands', { on: w.on('s1'), first: first.said, last: last.end });
}

{
  // the hub wrote C over a move to A in its own step; the late rename onto A is being written over with C when C is deleted
  const again = async (AMC) => {
    const w = await world({ AMC }); w.place('s1', 'B'); await turns(4); const own = w.link('s1'), one = w.hold('s1'), a = w.move('s1', 'A'); await w.out('s1'); quietly(() => w.am.ensureSessionPoolLink(w.P, 's1', w.id.C, { why: 'restart' }));
    const two = gate(); one(); disk.hold.set(own, two); await until(() => disk.renames.filter((p) => p === own).length >= 2); quietly(() => w.am.remove(w.id.C)); disk.hold.delete(own); two.open(); await a.p; await w.am.moveSettled(w.P, 's1'); await turns(4); return { on: w.on('s1') === w.id.C ? 'C' : w.on('s1'), knows: w.knows('s1'), said: a.said.length };
  };
  const r = await again(AccountManager), x = await again(amWith(' : m.over !== undefined ? m.over : m.writes; ', ' : null; ', 'what-is-written-again-is-not-asked'));
  ok(r.on === 'A' && r.knows === 'A' && r.said === 0, 'the account the hub is just writing again goes away: the link stays with what the disk says', r);
  ok(x.on === 'C', 'RED CONTROL (only a move that goes on is asked): the link names a folder that is gone', x);
  // the disk does not say what the link names while its account is deleted
  const blind = async (AMC, kept = true) => {
    const w = await world({ AMC }); w.place('s1', 'B'); await turns(4); const own = w.link('s1'), open = w.hold('s1'), c = w.move('s1', 'C'); await w.out('s1'); const was = fs.readlinkSync; fs.readlinkSync = Object.assign(function (p, ...a) { if (String(p) === own) throw Object.assign(new Error('a placed refusal'), { code: 'EIO' }); return was.call(fs, p, ...a); }, was); const shown = w.am._links.shown; if (!kept) w.am._links.shown = function (p, n) { return n === w.am._linkName('s1') ? undefined : shown.call(this, p, n); };
    try { quietly(() => w.am.remove(w.id.C)); } finally { fs.readlinkSync = was; w.am._links.shown = shown; } open(); await c.p; await w.am.moveSettled(w.P, 's1'); await turns(8); const u = w.am.unplacedOf(w.P, 's1'); return { on: w.on('s1'), without: !!u && u.member === w.id.C, row: w.am.slotTransitions.all().some((r) => r.sessionId === 's1' && r.why === 'unplaced') };
  };
  const b = await blind(AccountManager), y = await blind(amWith("to = was && was !== removedId && this.get(was) ? was : null; }", 'to = null; }', 'an-unread-link-is-no-link'));
  ok(b.on === 'B' && !b.without, 'its link cannot be read at that moment: it is written back as it was last known', b);
  const n = await blind(AccountManager, false), z = await blind(amWith('      if (err && to === null) lost(sessKey);\n', '', 'taken-away-in-silence'), false);
  ok(n.on === 'ENOENT' && n.without && n.row, '…nor was it ever read: the link is taken away, and the conversation is said to be without a place, so the pool places it and nobody pays for it meanwhile', n);
  ok(z.on === 'ENOENT' && !z.without, 'RED CONTROL (taken away in silence): the pool\'s default is billed for it', z);
  ok(y.on === 'ENOENT', 'RED CONTROL (not read taken for not there): the conversation loses its own link', y);
}

console.log('⑫ A POOL GOES AWAY WHILE ITS LINKS MOVE');
{
  const away = async (AMC) => {
    const w = await world({ AMC }), dflt = w.link(null), own = w.link('s1'); w.place('s1', 'B'); await turns(4); const g = gate(); for (const p of [own, dflt]) disk.hold.set(p, g); const a = w.move('s1', 'A'), d = w.move(null, 'C'); await w.out('s1'); await until(() => disk.renames.includes(dflt)); const waits = w.move('s1', 'C');
    quietly(() => w.am.remove(w.P)); for (const p of [own, dflt]) disk.hold.delete(p); g.open(); await Promise.all([a.p, d.p, waits.p]); await turns(8); const there = (p) => { try { raw.lstat.call(fs, p); return true; } catch { return false; } };
    return { own: there(own), dflt: there(dflt), ends: [a.end, d.end, waits.end], said: [...a.said, ...d.said, ...waits.said] };
  };
  const r = await away(AccountManager); ok(!r.own && !r.dflt && J(r.ends) === J(['superseded', 'superseded', 'superseded']) && !r.said.length, 'a conversation\'s link and the default are out, one more waits: none comes back, and nobody is told', r);
  const x = await quietly(() => away(amWith("      for (const { sessKey } of this._movesOf(id)) this._overtakes(id, sessKey, null);\n", '', 'a-gone-pool-s-moves-go-on')));
  ok(x.dflt, 'RED CONTROL (they are not told): the default\'s link stands again, of a pool that is no more', x);
}

console.log('⑬ TAKEN OVER');
{
  // the hub writes C in its own step over a move to A that is at its rename; while the link is written again, somebody asks for A once more
  const again = async (AMC) => {
    const w = await world({ AMC }); w.place('s1', 'B'); await turns(4); const own = w.link('s1'), one = w.hold('s1'), a = w.move('s1', 'A'); await w.out('s1'); quietly(() => w.am.ensureSessionPoolLink(w.P, 's1', w.id.C, { why: 'restart' }));
    const two = gate(); one(); disk.hold.set(own, two); await until(() => disk.renames.filter((p) => p === own).length >= 2); const b = w.move('s1', 'A', 'pin'); disk.hold.delete(own); two.open(); await Promise.all([a.p, b.p]); await turns(4);
    return { a: [a.said, a.end], b: [b.said, b.end], on: w.on('s1') };
  };
  const r = await again(AccountManager); ok(r.on === 'A' && J(r.a) === J([[], 'superseded']) && J(r.b) === J([['landed C>A'], 'landed']), 'it is a move of its own: made behind the writing again, from C, and its asker is told', r);
  const x = await again(amWith("(m.out && !m.out.gone ? m.out : null)), asker", '(m.over === undefined ? m.out : null)), asker', 'joins-one-taken-over')); ok(x.on === 'C' && x.b[0].length === 0, 'RED CONTROL (it joins the one that was taken over): it is never made, and its asker hears nothing', x);
  const early = async (AMC) => { const w = await world({ AMC }); w.place('s1', 'B'); await turns(4); const own = w.link('s1'), g = gate(); lays.set(own, g); asked.lays = 0; disk.renames.length = 0; const a = w.move('s1', 'A'); await until(() => asked.lays > 0); quietly(() => w.am.ensureSessionPoolLink(w.P, 's1', w.id.C, { why: 'restart' })); lays.delete(own); g.open(); await a.p; await turns(4); return { renames: disk.renames.length, on: w.on('s1'), end: a.end, beside: fs.readdirSync(path.dirname(own)).filter((n) => n.includes('.swap-')).length }; };
  const e = await early(AccountManager), y = await early(amWith(', still: () => !job.gone });', ' });', 'renames-all-the-same'));
  ok(e.renames === 0 && e.on === 'C' && e.end === 'superseded' && e.beside === 0, 'taken over while its link is laid beside: no rename at all, and nothing left there', e);
  ok(y.renames === 2 && y.on === 'C', 'RED CONTROL (nobody asks whether it still goes): the link names A for a moment, and is written a second time', y);
}

{
  // in the step of a landing its asker asks for one more move, and the hub writes the link itself: the write stands
  const step = async (AMC) => { const w = await world({ AMC }); w.place('s1', 'B'); await turns(4); let next = null; const m = w.move('s1', 'A'); m.then = () => { next = w.move('s1', 'C', 'pin'); quietly(() => w.am.ensureSessionPoolLink(w.P, 's1', w.id.B, { why: 'restart' })); }; await m.p; await next.p; await w.am.moveSettled(w.P, 's1'); await turns(4); return { on: w.on('s1'), next: [next.said, next.end] }; };
  const r = await step(AccountManager), x = await step(amWith("; if (!m) return null;\n    if (m.next)", "; if (!m || !m.out) return null;\n    if (m.next)", 'only-where-one-is-out'));
  ok(r.on === 'B' && J(r.next) === J([[], 'superseded']), 'a move asked for in the step of a landing, and written over in that same step: it is dropped, the write stands', r);
  ok(x.on === 'C', 'RED CONTROL (only a move that is out is overtaken): the one that waits takes the link away again', x);
}

console.log('⑭ THE INSTANT IN THE RECORD');
{
  const at = async (AMC) => { const w = await world({ AMC }); w.place('s1', 'B'); await turns(4); const creds = path.join(w.am.subDir(w.id.A), '.credentials.json'), g = gate(); times.set(creds, g); asked.times = 0; const a = w.move('s1', 'A'); await until(() => asked.times > 0); const renamed = Date.now(); await until(() => Date.now() > renamed + 2); times.delete(creds); g.open(); await a.p; const row = w.am.slotTransitions.all().filter((r) => r.sessionId === 's1').pop(); return { before: row.at <= renamed, to: w.name(row.to) }; };
  const r = await at(AccountManager), x = await at(amWith('landing: true, at: r.at });', 'landing: true });', 'the-landing-s-own-instant'));
  ok(r.before && r.to === 'A', 'the file\'s new time takes its while: the row says the instant of the rename before it', r);
  ok(!x.before, 'RED CONTROL (the row says when the hub heard of it): the requests between the two would be booked on the account the program had left', x);
}
Object.assign(fs.promises, { rename: raw.rename, symlink: raws.symlink, utimes: raws.utimes });
report();
