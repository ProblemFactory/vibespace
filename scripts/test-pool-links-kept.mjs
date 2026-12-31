#!/usr/bin/env node
// test-pool-links-kept — B-54e3 U1c (主开发 r15972 / r16610 / r16656), lane hub-loop-stalls: WHAT THE HUB KNOWS OF ITS POOLS' LINKS, AND SINCE WHEN.
// A pool's link says which account a conversation bills. The hub keeps what each link names in memory with its age (src/pool-links-kept.js),
// fed by its own writes, by what a deciding reader read, and by a beat that reads the links off the loop (src/server/pool-links-beat.js).
//   ① asked first, then the disk by the runtime's own readlink: the same member after every writer; an unlink the disk refuses is never «gone»
//   ② an older read behind a newer one lands nothing — a beat's, a deciding round's (its files read ahead of it), one behind a device's word
//   ③ a removal stands against a read that was out; a removal HANDED OFF THE LOOP has two instants, and its floor is set at its landing
//   ④ a device's word is a reason to read, never the answer
//   ⑤ another hand's move is known after one beat: the pages told once a round, its row written (a Codex pool's default too; after a held record's lift); an unchanged folder tells nobody
//   ⑥ a link or a folder that does not answer only grows older; a listed name whose first read failed is never «not there»
//   ⑦ the age is that of the oldest fact the answer stands on
//   ⑧ a call that never answers holds no other pool, no next beat and no deciding round; four threads out: nothing new is read, said once
//   ⑨ the age on two clocks; a read held 40 s lands 40 s old
//   ⑩ on the loop: the first beat, a link another hand added, and a round that meets the link of a new conversation, ask the disk nothing there
//   ⑪ the shapes: a member read off an answer that names none throws; nobody in the product asks it yet; the writers are nine: eight in their own step, an end's removal at its ask and at its landing
//   ⑫ the file door's two calls, the notice of a device's own switch (the member the device chose), and the wiring
//   ⑬ seen is not moved: a row the beat wrote says when the link was seen, and a request that went out before it is the link's
// Every account, sign-in and folder is made up; the clocks are handed in; no leg waits for a tick of the beat.
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const ROOT = scratchDir('pool-links-kept');
process.env.CODEX_HOME = path.join(ROOT, 'shared-codex');   // never a real ~/.codex
// ANOTHER HAND: the runtime's own calls, taken before the product wraps the writes of its folders (src/run-reads.js forgets what this process writes)
const raw = { symlink: fs.symlinkSync, rename: fs.renameSync, unlink: fs.unlinkSync, readlink: fs.readlinkSync, pReadlink: fs.promises.readlink, pReaddir: fs.promises.readdir };
let hands = 0;
const hand = { move: (link, dir) => { const t = `${link}.hand-${++hands}`; raw.symlink.call(fs, dir, t); raw.rename.call(fs, t, link); }, take: (link) => raw.unlink.call(fs, link) };
const turn = () => new Promise((r) => setImmediate(() => setImmediate(r)));   // the next run of the loop, and a burst's one frame
const until = async (fn) => { for (let i = 0; i < 400 && !fn(); i++) await new Promise((r) => setTimeout(r, 5)); return !!fn(); };   // …an event the product brings a moment later

const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const { waitEverySave } = require('./lib/accounts-landed.cjs');
waitEverySave(AccountManager);
const RR = require(path.join(REPO, 'src/run-reads.js'));
const AGE = require(path.join(REPO, 'src/kept-age.js'));
const LINKS = require(path.join(REPO, 'src/pool-links-kept.js'));
const BEAT = require(path.join(REPO, 'src/server/pool-links-beat.js'));
const MU = mutantCopies('pool-links-kept', REPO);
const SRC = { am: read('src/accounts.js'), kept: read('src/pool-links-kept.js'), beat: read('src/server/pool-links-beat.js'), age: read('src/kept-age.js') };
const amWith = (from, to, tag) => waitEverySave(MU.load('src/accounts.js', anchored(SRC.am, from, to, tag), tag).AccountManager);
const keptWith = (from, to, tag) => MU.load('src/pool-links-kept.js', anchored(SRC.kept, from, to, tag), tag);
const beatWith = (from, to, tag) => MU.load('src/server/pool-links-beat.js', anchored(SRC.beat, from, to, tag), tag);
const quietly = (fn) => { const o = [console.log, console.warn, console.error]; console.log = console.warn = console.error = () => { }; try { return fn(); } finally { [console.log, console.warn, console.error] = o; } };

// ── THE WORLD: accounts A, B, C and pools of the three; the real store over a temp data folder; the clocks a suite may hand in ──
const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: ['tok', id].join('-'), refreshToken: ['r', id].join('-'), expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
const handClocks = () => { const c = { s: 1e9, w: 2e12, steady: () => c.s, wall: () => c.w, go: (ms) => { c.s += ms; c.w += ms; } }; return c; };   // the steady one far ahead of this process's own
let worlds = 0;
function world({ AMC = AccountManager, K = null, clocks = null, pools = 1, at = null } = {}) {
  const dataDir = at || path.join(ROOT, 'w' + (++worlds), 'data'), told = { links: 0, list: 0 };
  fs.mkdirSync(dataDir, { recursive: true });
  const am = quietly(() => new AMC({ dataDir, onChange: () => { told.list++; }, onSessionLinks: () => { told.links++; }, ...(clocks ? { linkClocks: clocks } : {}) }));
  if (K) am._links = K.create(clocks ? { clocks } : {});
  if (at) return { am, told, dataDir };
  const id = {};
  for (const t of ['A', 'B', 'C']) { id[t] = am.createSubscription({ name: 'acct-' + t }).id; fs.writeFileSync(path.join(am.subDir(id[t]), '.credentials.json'), CREDS(id[t]), { mode: 0o600 }); }
  const P = Array.from({ length: pools }, (_, i) => { const p = am.createPool({ name: `pool-made-up-${i}`, backend: 'claude', members: [id.A, id.B, id.C] }).id; quietly(() => am.setPoolTarget(p, id.A)); return p; });
  const link = (sid, p = P[0]) => (sid == null ? am._poolLinkDir(am.get(p)) : am.sessionPoolLinkPath(p, sid));
  const place = (sid, m, p = P[0]) => quietly(() => am.ensureSessionPoolLink(p, sid, id[m], { why: 'spawn' }));
  const nameOf = (x) => Object.keys(id).find((k) => id[k] === x) || (x == null ? 'nobody' : String(x));
  /** the keeper's answer in a word, and the disk's by the runtime's own call (a link of its own, else the pool's) */
  const says = (sid = null, p = P[0]) => { const k = am.linkKnown(p, sid); return k.unknown ? `not known (${k.unknown}${k.code ? ' ' + k.code : ''})` : k.nobody ? `nobody (${k.nobody})` : nameOf(k.member); };
  const disk = (sid = null, p = P[0]) => { for (const l of sid == null ? [null] : [sid, null]) { try { return nameOf(path.basename(raw.readlink.call(fs, link(l, p)))); } catch (e) { if (e.code !== 'ENOENT') return e.code; } } return 'nobody'; };
  return { am, id, P, told, dataDir, link, place, says, disk, nameOf };
}
/** THE DOOR OF THE LEGS: the runtime's own calls off the loop, one path at a time held, failing, or running into its bound (its thread stays out) */
function handDoor() {
  const d = { calls: [], out: 0, peak: 0, ended: 0, hold: new Map(), fail: new Map(), late: new Set() };
  const run = async (kind, p) => {
    d.calls.push(p); d.out++; d.peak = Math.max(d.peak, d.out);
    try {
      if (d.hold.has(p)) { const v = await (kind === 'names' ? raw.pReaddir : raw.pReadlink).call(fs.promises, p); await d.hold.get(p); return v; }   // read, and on its way back
      if (d.late.has(p)) { d.ended++; throw Object.assign(new Error('a placed bound'), { safeFsTimeout: true, code: 'timed-out' }); }
      if (d.fail.has(p)) throw Object.assign(new Error('a placed refusal'), { code: d.fail.get(p) });
      return await (kind === 'names' ? raw.pReaddir : raw.pReadlink).call(fs.promises, p);
    } finally { d.out--; }
  };
  return Object.assign(d, { readlink: (p) => run('readlink', p), names: (p) => run('names', p), ends: () => d.ended });
}
/** the beat of a world, its timers never set: a beat is made by hand. `held`: the conversations the hub holds */
function beatOf(w, { door = handDoor(), held = [], B = BEAT, clock = undefined, aside = undefined } = {}) {
  const said = [], timers = [];
  const b = B.create({ accounts: w.am, door, held: () => held.map((h) => (typeof h === 'string' ? { poolId: w.P[0], sessKey: h } : h)), log: (m) => said.push(m), warn: (m) => said.push(m), set: (fn, ms) => { const t = { fn, ms }; timers.push(t); return t; }, clear: (t) => { if (t) t.off = true; }, ...(clock ? { clock } : {}), ...(aside ? { aside } : {}) });
  return { b, door, said, timers, beat: async () => { const s = await b.beat(); await turn(); return s; } };
}
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
/** THE POOLS' ENGINE over a world's store, with nothing else behind it */
const ENG = 'src/server/usage-pool-engine.js', { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
function engineOver(engMod, v, over = {}) {
  fs.mkdirSync(path.join(v.dataDir, 'usage-cache'), { recursive: true });
  return quietly(() => engMod.create({
    app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: path.dirname(v.dataDir), USAGE_CACHE_DIR: path.join(v.dataDir, 'usage-cache'), activeSessions: new Map(), wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { },
    serverNotice() { }, serverSetting: () => undefined, getAccounts: () => v.am, getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
    getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
    getAutoResume: () => ({ armIfEnabled() { return true; }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null }), getQuotaProbe: () => null, getSessionMetaStore: () => null, ...over,
  }));
}

console.log('① ASKED FIRST, THEN THE DISK: after every writer the keeper names whom the link names; an unlink the disk refuses is never «gone»');
{
  const scene = async (AMC) => {
    const w = world({ AMC }), { am, id, P, place, says, disk, link } = w, all = ['own', 'moved', 'swept', 'ends', 'follows', 'removed', null], parted = {}, seen = new Set();
    const { beat } = beatOf(w); await beat();   // the folder was listed once, whole
    const step = async (name, fn) => { quietly(fn); const k = all.map((s) => says(s)), d = all.map((s) => disk(s)); seen.add(d.join()); if (k.join() !== d.join()) parted[name] = { keeper: k.join(), disk: d.join() }; await turn(); };
    await step('a start', () => { for (const s of ['own', 'moved', 'swept', 'ends']) place(s, 'B'); place('removed', 'C'); });
    await step('a switch', () => place('moved', 'C'));
    await step('the default moves', () => am.setPoolTarget(P[0], id.B));
    await step('the default and every link', () => am.setPoolTarget(P[0], id.A, { sweepSessionLinks: true, skipSessKeys: new Set(['own', 'removed', 'ends', 'swept']) }));
    await step('a conversation ends', () => am.dropSessionPoolLink(P[0], 'ends', fs.unlinkSync));
    await step('the start\'s sweep of links whose conversation is gone', () => am.sweepSessionPoolLinks(new Set(['own', 'moved', 'removed'])));
    await step('a member is removed', () => am.remove(id.C));
    // …the disk refuses the removal of a link: whatever the store asked, its program bills the member the link names
    const at = link('own'), un = fs.unlinkSync; fs.unlinkSync = function (p, ...a) { if (path.resolve(String(p)) === path.resolve(at)) throw Object.assign(new Error('a placed refusal'), { code: 'EACCES' }); return un.call(this, p, ...a); };
    let refused, asked; try { quietly(() => am.dropSessionPoolLink(P[0], 'own', fs.unlinkSync)); refused = says('own'); await am.linkSettled(P[0], 'own'); asked = says('own'); } finally { fs.unlinkSync = un; }
    // …and one of the start's sweep, made in its step
    fs.unlinkSync = function (p, ...a) { if (path.resolve(String(p)) === path.resolve(at)) throw Object.assign(new Error('a placed refusal'), { code: 'EACCES' }); return un.call(this, p, ...a); };
    let swept, sweptAsked; try { quietly(() => am.sweepSessionPoolLinks(new Set())); swept = says('own'); await am.linkSettled(P[0], 'own'); sweptAsked = says('own'); } finally { fs.unlinkSync = un; }
    return { parted, steps: seen.size, refused, asked, swept, sweptAsked, disk: disk('own') };
  };
  const r = await scene(AccountManager);
  ok(Object.keys(r.parted).length === 0 && r.steps === 7, 'a start, a switch, the default\'s move with and without the links, an end, the start\'s sweep, a member\'s removal: the keeper and the disk name the same one, without a beat between', r);
  ok(r.refused === 'not known (unread EACCES)' && r.asked === 'B' && r.disk === 'B', 'a removal the disk refused: not known, and read at once — the link stands and names its member', r);
  ok(r.swept === 'not known (unread EACCES)' && r.sweptAsked === 'B', '…also one a sweep asked for in its own step', r);
  const g1 = await scene(amWith("    const away = !err || err.code === 'ENOENT';\n", '    const away = true;\n', 'swept-anyway'));
  ok(g1.swept === 'A' && g1.disk === 'B', 'RED CONTROL: a copy whose sweep says «gone» after a refusal names the pool\'s default for it', g1);
  const g = await scene(amWith('landed(why ? { code: why } : null);', 'landed(null);', 'gone-anyway'));
  ok(g.refused === 'A' && g.disk === 'B', 'RED CONTROL: a copy that says «gone» after a refused removal names the pool\'s default for a conversation whose program bills another', g);
}

console.log('② AN OLDER READ BEHIND A NEWER ONE LANDS NOTHING');
{
  // the pure keeper: two reads begun in one order land in the other; a word of a device between a read's start and its landing
  const pure = (K) => {
    const c = handClocks(), k = K.create({ clocks: c }), at = () => { c.go(10); return k.begin(); };
    const older = at(), newer = at(); k.landLink('p', 's', { to: 'B' }, newer); k.landLink('p', 's', { to: 'A' }, older);
    const mine = at(); c.go(10); k.wrote('p', 't', 'B'); k.landLink('p', 't', { to: 'A' }, mine);
    c.go(10); k.wrote('p', 'u', 'A'); const before = at(); c.go(10); k.word('p', 'u', 'C'); k.landLink('p', 'u', { to: 'A' }, before); const word = k.known('p', 'u');
    k.landLink('p', 'u', { to: 'C' }, at());
    return [k.known('p', 's').to, k.known('p', 't').to, word.unknown || word.to, k.known('p', 'u').to].join();
  };
  const now = pure(LINKS);
  ok(now === 'B,B,reading,C', 'the newer read, this hub\'s own write and a device\'s word each stand against a read that began before them; a read begun after the word lands', now);
  const noFloor = pure(keptWith("    if (was && (was.out === 'writing' || !after(start, was.floor))) return false;\n    if (ans.code)", "    if (was && was.out === 'writing') return false;\n    if (ans.code)", 'no-floor'));
  ok(noFloor === 'A,A,A,C', 'RED CONTROL: a copy without the floor keeps whatever landed last', noFloor);

  // …AND BEHIND A LISTING, of a name nothing is kept of: read before a listing that began later — one taken away since, one made since —, and one that does not answer
  const listing = (K) => {
    const c = handClocks(), k = K.create({ clocks: c }), at = () => { c.go(10); return k.begin(); }, word = (n) => { const x = k.known('p', n); return x.unknown || (x.gone ? 'gone' : x.to); };
    const early = at(); k.landList('p', ['made'], at()); k.landLink('p', 'taken', { to: 'A' }, early); k.landLink('p', 'made', { gone: true }, early); const out = [word('taken'), word('made')];
    k.landLink('p', 'taken', { code: 'EIO' }, at()); out.push(word('taken'), String(k.shown('p', 'taken')));
    k.landLink('p', 'made', { to: 'B' }, at()); k.landLink('p', 'taken', { to: 'C' }, at()); return [...out, word('made'), word('taken')].join();
  };
  const li = listing(LINKS);
  ok(li === 'gone,never,gone,null,B,C', 'the last whole listing stands against a read that began before it: a link it does not hold is not brought back, one it holds is not «not there»; a read of a name it does not hold that fails changes nothing; a later read lands', li);
  const older = listing(keptWith('(start.steady < p.listed.steady || (ans.code && !p.names.has(name)))', '(ans.code && !p.names.has(name))', 'listing-no-floor'));
  ok(older === 'A,gone,A,A,B,C', 'RED CONTROL: a copy that asks no listing brings back a link that is gone, and says «not there» of one that was made: the pool\'s default would answer for it', older);
  const failing = listing(keptWith('(start.steady < p.listed.steady || (ans.code && !p.names.has(name)))', 'start.steady < p.listed.steady', 'failure-unsays'));
  ok(failing === 'gone,never,unread,undefined,B,C', 'RED CONTROL: a copy that lets a failed read unsay the listing shows what the record last said of it', failing);

  // A DECIDING ROUND: its files are read ahead of it, and another hand moves a link between that read and its decision, which a beat has seen by then
  const round = async (AMC) => {
    const w = world({ AMC }), { am, id, P, place, link, says, nameOf } = w, hold = gate(); place('s', 'B'); await turn();
    const both = new Set(), lane = RR.lane('a round of this suite', { fsp: { ...fs.promises, readlink: async (p) => { const v = await raw.pReadlink.call(fs.promises, p); if (hold.on) { both.add(p); if (both.has(link(null)) && both.has(link('s'))) hold.in(); if (p === link(null)) await hold.p; } return v; } } });   // both links are read; the pool's own is on its way back
    const decide = () => { am.poolCurrent(P[0]); return nameOf(am.poolCurrentFor(P[0], 's')); };
    await lane.ahead(decide); await turn();
    const began = new Promise((r) => { hold.in = r; }); hold.on = true;
    const second = lane.ahead(decide); await began; await turn();
    hand.move(link('s'), am.subDir(id.C)); const { beat } = beatOf(w, { held: ['s'] }); await beat();
    const beaten = says('s'); hold.open(); const got = await second;
    return { beaten, decided: got.value, kept: says('s') };
  };
  const r = await round(AccountManager);
  ok(r.beaten === 'C' && r.decided === 'B' && r.kept === 'C', 'a round that decides on answers read before a link was moved lands nothing over the beat\'s newer read of it', r);
  const late = await round(amWith("{ to: path.basename(to) }, RR.begunAt('link', at));", "{ to: path.basename(to) }, AGE.stamp());", 'start-at-landing'));
  ok(late.beaten === 'C' && late.kept === 'B', 'RED CONTROL: a copy that takes the instant of the landing for the start of the read goes back to the member before', late);

  // A DEVICE'S WORD BETWEEN A READ'S START AND ITS LANDING: that read says where the link was before the word (the word's own read is not made here)
  const worded = async (B) => {
    const w = world(), { am, id, P, place, link, says } = w, hold = gate(), read1 = gate(); place('s', 'B'); const x = beatOf(w, { B, held: ['s'] }); await x.beat(); am.setLinkReader(null);
    x.door.hold.set(link('s'), { then: (go) => { read1.open(); hold.p.then(go); } }); const out = x.b.beat(); await read1.p;   // the link was read, and its answer is on its way back
    hand.move(link('s'), am.subDir(id.C)); quietly(() => am.noteDeviceRepoint({ link: link('s'), poolId: P[0], from: am.subDir(id.B), to: id.C, at: Date.now() })); hold.open(); await out; return says('s');
  };
  const wd = await worded(BEAT);
  ok(wd === 'not known (reading)', 'a read that was out when a device\'s word came lands nothing: the link is not known until a read that began after it', wd);
  const wl = await worded(beatWith('    return { ...accounts.linkLanded(poolId, sessKey, ans, start, { why, words })', '    return { ...accounts.linkLanded(poolId, sessKey, ans, accounts.linkReadBegins(), { why, words })', 'word-overrun'));
  ok(wl === 'B', 'RED CONTROL: a copy that lands it with the instant of its landing names the member the device moved it from', wl);
}

console.log('③ A REMOVAL AGAINST A READ THAT WAS OUT; A REMOVAL HANDED OFF THE LOOP HAS TWO INSTANTS');
{
  const scene = (K) => {
    const c = handClocks(), k = K.create({ clocks: c }), at = () => { c.go(10); return k.begin(); }, out = {}, word = (n) => { const x = k.known('p', n); return x.unknown || (x.gone ? 'gone' : x.to); };
    k.landList('p', ['a', 'b', 'c'], at()); for (const n of ['a', 'b', 'c']) k.landLink('p', n, { to: 'A' }, at());
    const read1 = at(); c.go(10); k.wrote('p', 'a', null); k.landLink('p', 'a', { to: 'A' }, read1); out.step = word('a');
    // …handed off: asked, then a read begins and finds the link, then the unlink lands, then the read does
    const done = k.writing('p', 'b'); out.asked = word('b'); const read2 = at(); c.go(10); done(); out.landed = word('b'); k.landLink('p', 'b', { to: 'A' }, read2); out.after = word('b');
    // a link made while a listing was out, which does not name it
    const list = at(); c.go(10); k.wrote('p', 'new', 'B'); k.landList('p', ['c'], list); out.made = word('new'); out.gone = word('a');
    // the removal that was handed off and failed: not known, by its code; a write made meanwhile stands against its landing
    const fails = k.writing('p', 'c'); c.go(10); fails(Object.assign(new Error('x'), { code: 'EIO' })); const f = k.known('p', 'c'); out.failed = `${f.unknown} ${f.code}`;
    const slow = k.writing('p', 'new'); c.go(10); k.wrote('p', 'new', 'C'); slow(); out.placed = word('new');
    return out;
  };
  const r = scene(LINKS);
  ok(r.step === 'gone' && r.asked === 'writing' && r.landed === 'gone' && r.after === 'gone', 'gone stays gone against a read that began before it; handed off, it is not known from the ask to the landing, and a read begun between the two lands nothing', r);
  ok(r.made === 'B' && r.gone === 'gone' && r.failed === 'unread EIO' && r.placed === 'C', 'a link made while a listing was out stays; a handed-off removal that failed leaves the link not known, by its code; a write made meanwhile stands', r);
  const askFloor = scene(keptWith('else wrote(pool, name, null); };', "else put(pool, name, { to: null, seen: at, floor: at.steady, out: null, since: null, code: null }); };", 'floor-at-the-ask'));
  ok(askFloor.landed === 'gone' && askFloor.after === 'A', 'RED CONTROL: a copy that sets the floor at the ask brings back a link that is gone', askFloor);
  const dropped = scene(keptWith('  function wrote(pool, name, to) { const at = now();', '  function wrote(pool, name, to) { if (!to) { slot(pool).links.delete(name); return; } const at = now();', 'floor-dropped'));
  ok(dropped.step === 'A', 'RED CONTROL: a copy whose removal keeps no floor is overwritten by the read that was out', dropped);
  // A MOVE HANDED OFF (row B-f8f8, 主开发 r18220): the same two instants, and the names of the folder as known
  const moves = (K) => {
    const c = handClocks(), k = K.create({ clocks: c }), at = () => { c.go(10); return k.begin(); }, out = {}, word = (n) => { const x = k.known('p', n); return x.unknown ? `${x.unknown}${x.code ? ' ' + x.code : ''}` : x.gone ? 'gone' : x.to; }, list = () => { const l = k.listing('p'); return l.unknown || l.names.sort().join(); };
    out.none = list(); k.landList('p', ['a', 'b'], at()); for (const n of ['a', 'b']) k.landLink('p', n, { to: 'A' }, at()); out.listed = list();
    const done = k.moving('p', 'a', 'B'); out.asked = word('a'); out.shown = k.shown('p', 'a'); out.during = list(); const rd = at(); c.go(10); out.says = done(); out.landed = word('a'); k.landLink('p', 'a', { to: 'A' }, rd); out.after = word('a'); out.then = list();
    const fails = k.moving('p', 'b', 'C'); c.go(10); fails(Object.assign(new Error('x'), { code: 'EIO' })); out.failed = word('b');
    const slow = k.moving('p', 'a', 'C'); c.go(10); k.wrote('p', 'a', 'D'); out.late = slow(); out.stands = word('a');
    k.wrote('p', 'n', 'A'); out.made = list(); k.wrote('p', 'n', null); out.unmade = list(); return out;
  };
  const m = moves(LINKS);
  ok(m.asked === 'writing' && m.says === true && m.landed === 'B' && m.after === 'B', 'a move handed off: not known from the ask to the landing, then the new name; a read begun between the two, which found the old one, lands nothing', m);
  ok(m.failed === 'unread EIO' && m.late === false && m.stands === 'D', '…one that failed leaves the link to be read, by the disk\'s word; a write made meanwhile stands against its landing, which says so', m);
  ok(m.none === 'never' && m.listed === 'a,b' && m.during === 'writing' && m.then === 'a,b' && m.made.includes('n') && !m.unmade.includes('n'), 'the names of a pool\'s folder: the last whole listing\'s with what this hub wrote since; while a link is being written, not known', m);
  const early = moves(keptWith("{ to: was ? was.to : null, seen: null, floor: at.steady, out: 'writing', since: at, code: null });\n    return (err = null) => { if (entry(pool, name) !== mine) return false;", "{ to, seen: at, floor: at.steady, out: null, since: null, code: null });\n    return (err = null) => { if (entry(pool, name) !== mine) return false;", 'moved-at-the-ask'));
  ok(early.asked === 'B', 'RED CONTROL (it counts at the ask): the link is said to name an account nothing has moved it to', early);
  // A HARNESS WHOSE CONVERSATIONS HAVE NO LINK OF THEIR OWN: its folder is never listed, so «gone» of each conversation it ever had would stay for good
  const codex = (AMC) => {
    const w = world({ AMC }); process.env.CODEX_HOME = path.join(w.dataDir, 'shared-codex');
    const sub = w.am.createCodexSubscription({ name: 'acct-codex' }).id; fs.writeFileSync(path.join(w.am.codexSubDir(sub), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: ['tok', 'codex'].join('-') } }), { mode: 0o600 });
    const p = quietly(() => w.am.createPool({ name: 'pool-made-up-codex', backend: 'codex' }).id); quietly(() => { for (let i = 0; i < 6; i++) { w.am.poolCurrentFor(p, 'c' + i); if (i > 2) w.am.dropSessionPoolLink(p, 'd' + i, () => { }); } });
    const old = path.join(w.dataDir, 'pool-links', p); fs.mkdirSync(old, { recursive: true }); raw.symlink.call(fs, path.join(w.dataDir, 'gone'), path.join(old, 'e0')); quietly(() => w.am.sweepSessionPoolLinks(new Set()));   // a link an older hub left there, and the start's sweep
    return fs.existsSync(old) ? 'not swept' : w.am._links.facts(p).links;
  };
  const cx = codex(AccountManager);
  ok(cx === 1, 'of a pool whose harness has no link a conversation, the default\'s is kept and nothing of its conversations', cx);
  const cxA = codex(amWith("    if (sessKey != null && !this._linksItsOwn(poolId)) return false;", '', 'codex-reads-kept')), cxB = codex(amWith(' && this._linksItsOwn(poolId) ? this._links.writing(poolId, name)', ' ? this._links.writing(poolId, name)', 'codex-ends-kept')), cxC = codex(amWith(' || (sessKey != null && !this._linksItsOwn(poolId))) return away;', ') return away;', 'codex-sweep-kept'));
  ok(cxA === 7 && cxB === 4 && cxC === 2, 'RED CONTROL: a copy that keeps what a look, an end, or the start\'s sweep said of each keeps one for every conversation there ever was', { cxA, cxB, cxC });
  const listed = scene(keptWith("      if (name === '' || e.out === 'writing' || !after(start, e.floor)) continue;\n", "      if (name === '' || e.out === 'writing') continue;\n", 'list-without-floor'));
  ok(listed.made === 'gone', 'RED CONTROL: a copy whose listing asks no floor loses the link made while it was out', listed);
}

console.log('④ A DEVICE\'S WORD IS A REASON TO READ, NEVER THE ANSWER');
{
  const scene = async (AMC) => {
    const w = world({ AMC }), { am, id, P, place, link, says } = w, out = {}; for (const s of ['agrees', 'differs', 'lies', 'meanwhile', 'clock']) place(s, 'A');
    const { beat, door } = beatOf(w); await beat();
    const word = (s, to, at = Date.now()) => quietly(() => am.noteDeviceRepoint({ link: link(s), poolId: P[0], from: am.subDir(id.A), to: id[to], at }));
    const calls = door.calls.length; word('agrees', 'A'); out.agrees = [says('agrees'), door.calls.length - calls].join();
    hand.move(link('differs'), am.subDir(id.B)); word('differs', 'B'); out.asked = says('differs'); await am.linkSettled(P[0], 'differs'); out.differs = says('differs');
    word('lies', 'C'); await am.linkSettled(P[0], 'lies'); out.lies = says('lies');   // the link moved on since: it says what it says
    word('meanwhile', 'B'); place('meanwhile', 'C'); await am.linkSettled(P[0], 'meanwhile'); out.meanwhile = says('meanwhile');
    { const real = Date.now; Date.now = () => real() - 3600e3; try { hand.move(link('clock'), am.subDir(id.B)); word('clock', 'B', Date.now()); } finally { Date.now = real; } await am.linkSettled(P[0], 'clock'); out.clock = says('clock'); }
    return out;
  };
  const r = await scene(AccountManager);
  ok(r.agrees === 'A,0', 'a word that says what is known changes nothing and asks nothing', r);
  ok(r.asked === 'not known (reading)' && r.differs === 'B' && r.lies === 'A' && r.meanwhile === 'C' && r.clock === 'B', 'one that says something else: not known, then what the link says — also where the word is wrong, where a switch was made meanwhile, and where the clock was behind', r);
  const b = await scene(amWith('      if (listed && this._links.word(poolId, this._linkName(sessionId), to)) this._askLink(poolId, sessionId);\n', '      this._links.wrote(poolId, this._linkName(sessionId), to);\n', 'word-believed'));
  ok(b.asked === 'B' && b.lies === 'C', 'RED CONTROL: a copy that believes the word names a member the link does not', b);
}

console.log('⑤ ANOTHER HAND ON THE FOLDER: known after one beat, told once, its row written; an unchanged folder tells nobody');
{
  const scene = async (AMC, { beats = true, B = BEAT } = {}) => {
    const w = world({ AMC }), { am, id, P, place, link, says, told } = w; for (const s of ['moves', 'goes', 'stays']) place(s, 'A'); await am.displaySettled();
    const { beat } = beatOf(w, { B, held: ['moves', 'goes', 'stays'] }); await beat(); await turn();
    const rows0 = am.slotTransitions.all().length, quiet = [told.links]; await beat(); await turn(); quiet.push(told.links);
    hand.move(link('moves'), am.subDir(id.B)); hand.take(link('goes')); hand.move(link(null), am.subDir(id.C)); const before = [says('moves'), says('goes'), says(null)].join(), t0 = told.links, l0 = told.list;
    if (beats) { await beat(); await until(() => told.list > l0); } await turn(); await am.displaySettled();
    const after = [says('moves'), says('goes'), says('stays'), says(null)].join(), t1 = told.links - t0;
    const rows = am.slotTransitions.all().slice(rows0).map((x) => `${x.sessionId || 'the pool'} ${w.nameOf(x.from)}>${w.nameOf(x.to)} ${x.why}`).sort();
    if (beats) { await beat(); await beat(); } await turn();
    return { quiet: quiet[1] - quiet[0], before, after, told: t1, list: told.list > l0, rows: rows.join(' · '), again: told.links - t0 - t1, rowsAgain: am.slotTransitions.all().length - rows0 - rows.length };
  };
  const r = await scene(AccountManager);
  ok(r.before === 'A,A,A' && r.after === 'B,C,A,C', 'a link moved, one taken away and the default moved by another hand: known after one beat', r);
  ok(r.told === 1 && r.list && r.quiet === 0 && r.again === 0, 'the pages are told of the three changes of that round ONCE, the accounts list of its new current too; a beat over an unchanged folder tells nobody', r);
  const each = await scene(AccountManager, { B: beatWith('return await pass(words);', 'return await pass(null);', 'told-each-link') });
  ok(each.after === 'B,C,A,C' && each.told > 1, 'RED CONTROL: a copy that gathers nothing sends the whole list again for each link', each);
  ok(r.rows === 'moves A>B beat-check · the pool A>C beat-check' && r.rowsAgain === 0, 'each move the beat found is written to the record that books a cost, once', r.rows);
  const no = await scene(AccountManager, { beats: false });
  ok(no.after === 'A,A,A,A' && no.told === 0, 'RED CONTROL: with no beat the hub goes on naming the member before', no);
  const loud = await scene(waitEverySave(MU.load('src/accounts.js', anchored(anchored(SRC.am, '    if (ans.code || this._links.shown(poolId, name) === raw) return', '    if (ans.code) return', 'loud'), '    if (now.id === before.id && now.own === before.own) return;\n', '', 'loud'), 'loud').AccountManager));
  ok(loud.quiet > 0, 'RED CONTROL: a copy that tells the pages at every landing tells them at every beat', loud);

  // THE LISTING ALONE: one link taken away of a conversation this hub does not hold — nobody reads that link, the folder's names tell of it
  const alone = async (AMC) => { const w = world({ AMC }), { am, place, link, told } = w; for (const s of ['goes', 'stays']) place(s, 'B'); await am.displaySettled(); const { beat, door } = beatOf(w, { held: ['stays'] }); await beat(); const t0 = told.links; hand.take(link('goes')); door.calls.length = 0; await beat(); await turn(); return { told: told.links - t0, shown: w.nameOf(am.linkShown(w.P[0], 'goes').id), read: door.calls.includes(link('goes')) }; };
  const al = await alone(AccountManager);
  ok(al.told === 1 && al.shown === 'A' && al.read === false, 'a link the folder no longer holds, of a conversation nobody here holds: the listing alone tells the pages, once', al);
  const mute = await alone(amWith('{ if (words) words.links = true; else this._notifyLinks(); } }', '{ } }', 'listing-mute'));
  ok(mute.told === 0 && mute.shown === 'A', 'RED CONTROL: a copy whose listing says nothing leaves the pages on the member before', mute);

  // A CODEX POOL: its conversations have no link of their own and no folder is listed; its default is read like any other
  const codexMoves = async (B) => {
    const w = world(), { am } = w; process.env.CODEX_HOME = path.join(w.dataDir, 'shared-codex'); const c = {};
    for (const t of ['X', 'Y']) { c[t] = am.createCodexSubscription({ name: 'acct-codex-' + t }).id; fs.writeFileSync(path.join(am.codexSubDir(c[t]), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: ['tok', t].join('-') } }), { mode: 0o600 }); }
    const p = quietly(() => am.createPool({ name: 'pool-made-up-codex', backend: 'codex', members: [c.X, c.Y] }).id); quietly(() => am.setPoolTarget(p, c.X)); await turn();
    const nameOf = (x) => Object.keys(c).find((k) => c[k] === x) || 'nobody', { beat, door } = beatOf(w, { B, held: [] }), st = am.slotTransitions; await beat();
    const n = st.all().length; hand.move(am._poolLinkDir(am.get(p)), am.codexSubDir(c.Y)); door.calls.length = 0; await beat();
    const rows = () => st.all().slice(n).filter((q) => q.poolId === p).map((q) => `${q.sessionId || 'the pool'} ${nameOf(q.from)}>${nameOf(q.to)} ${q.why}`).join(' · '), one = rows(); await beat();
    return { shown: nameOf(am.linkShown(p, null).id), rows: one, again: rows() === one, folder: door.calls.some((q) => q.startsWith(am.poolLinksDir(p))) };
  };
  const cm = await codexMoves(BEAT);
  ok(cm.shown === 'Y' && cm.rows === 'the pool X>Y beat-check' && cm.again && cm.folder === false, 'a Codex pool\'s default moved by another hand: shown and written to the record after one beat, once, and no folder of links asked', cm);
  const cs = await codexMoves(beatWith('    for (const p of accounts.linkPlaces()) {\n', '    for (const p of accounts.linkPlaces()) {\n      if (!p.dir) continue;\n', 'codex-left-out'));
  ok(cs.shown === 'X' && cs.rows === '', 'RED CONTROL: a copy that leaves such a pool out goes on with the member before', cs);

  // A HELD RECORD (it could not be read): the move is shown, no row is written while it is held, and the beat after its lift writes it
  // (the record's own timer, one second on, is taken out of the scene: on a busy machine its read can be out as this one is asked for, which then returns at once with the record still held, seen once, or it can lift the hold before the scene has looked)
  const heldBack = async (AMC) => {
    const w = world({ AMC }), { am, id, P, place, link, says } = w; place('s', 'A'); const { beat } = beatOf(w, { held: ['s'] }), st = am.slotTransitions, said = []; await beat(); await am.persisted(); await st.whenWritten();
    const n = st.all().length, real = console.warn; hand.move(link('s'), am.subDir(id.B)); st._hold({ file: 'slot-transitions.jsonl', code: 'EIO' }); clearTimeout(st._st.timer); console.warn = (...a) => said.push(a.join(' '));
    let shown, still; try { await beat(); await beat(); shown = says('s'); still = st.held(); await st._readAgain(); } finally { console.warn = real; }
    const rows = () => st.all().slice(n).map((q) => `${w.nameOf(q.from)}>${w.nameOf(q.to)} ${q.why}`).join(' · '), before = rows(); await beat(); const after = rows(); await beat();
    return { shown, still, before, after, again: rows() === after, said: said.filter((m) => /it is held/.test(m)).length };
  };
  const hb = await heldBack(AccountManager);
  ok(hb.shown === 'B' && hb.still === true && hb.before === '' && hb.after === 'A>B beat-check' && hb.again && hb.said === 1, 'the record held for two beats: the lists name the member, nothing is written, said once; the beat after it reads again writes the row, once', hb);
  const hf = await heldBack(amWith('      if (!isLedgerHeld(e)) this._linkRowed.set(key, to);\n      else if', '      this._linkRowed.set(key, to);\n      if (!isLedgerHeld(e)) { } else if', 'held-forgotten'));
  ok(hf.after === '', 'RED CONTROL: a copy that calls a link compared while the record was held never writes its row: a cost goes on to the member before', hf);

  // MOVED, AND MOVED BACK UNSEEN: this hub, or a device's word, moves a link the beat has compared with the record, and another hand puts it back
  // before the next beat: the record follows the link, else a cost goes on to the other one. And a row the record could not take is written at a later beat (a line the disk refuses stands in the record's own queue)
  const back = async (AMC) => {
    const w = world({ AMC }), { am, id, P, place, link, disk } = w; for (const s of ['switched', 'told', 'unwritten']) place(s, 'A');
    const { beat } = beatOf(w, { held: ['switched', 'told', 'unwritten'] }), st = am.slotTransitions, booked = (s) => { const r = st.latestAt(s, { poolId: P[0] }); return w.nameOf(r && r.id); }; await beat();
    place('switched', 'B'); hand.move(link('switched'), am.subDir(id.A));
    quietly(() => am.setPoolTarget(P[0], id.B)); hand.move(link(null), am.subDir(id.A));
    quietly(() => am.noteDeviceRepoint({ link: link('told'), poolId: P[0], from: am.subDir(id.A), to: id.B, at: Date.now() })); await am.linkSettled(P[0], 'told'); await turn();
    const queue = st._st.q, add = queue.append; const asked = []; queue.append = (t) => { asked.push(JSON.parse(t).sessionId); throw Object.assign(new Error('a placed refusal'), { code: 'ENOSPC' }); };
    let refused; try { place('unwritten', 'C'); await beat(); refused = booked('unwritten'); } finally { queue.append = add; }
    const tries = asked.filter((s) => s === 'unwritten').length; await beat(); const all = ['switched', null, 'told', 'unwritten'], one = all.map(booked).join(), n = st.all().length; await beat(); await beat();
    return { booked: one, links: all.map((s) => disk(s)).join(), refused, tries, again: st.all().length - n };
  };
  const bk = await back(AccountManager);
  ok(bk.links === 'A,A,A,C' && bk.booked === 'A,A,A,C' && bk.refused === 'A' && bk.tries >= 2 && bk.again === 0, 'a link moved by this hub or named by a device\'s word and put back unseen, and one whose row the record could not take (asked at the move and at the beat): the record names whom the link names after a beat, with no row more at the next ones', bk);
  for (const [tag, from, to, want, words] of [
    ['own-write-not-compared', "    if (poolId) this._linkRowed.delete(`${poolId}|${this._linkName(sessionId)}`);", '', 'B,B,A,C', 'compares a target once books what follows on the member the link has left'],
    ['word-not-compared', "\n      this._linkRowed.delete(`${poolId}|${this._linkName(sessionId)}`);", '\n', 'A,A,B,C', 'takes a device\'s row for compared goes on with the member the word named'],
    ['refused-row-forgotten', '      if (was === to || rowed) this._linkRowed.set(key, to);\n', '      this._linkRowed.set(key, to);\n', 'B,B,A,A', 'calls a row the record did not take compared never writes it'],
  ]) { const x = await back(amWith(from, to, tag)); ok(x.booked === want && x.links === 'A,A,A,C', `RED CONTROL: a copy that ${words}`, x); }
}

console.log('⑥ WHAT DOES NOT ANSWER ONLY GROWS OLDER, and never turns into the pool\'s default');
{
  const c = handClocks(), w = world({ clocks: c }), { am, place, link, says, P } = w; place('own', 'B'); place('other', 'C');
  const { beat, door, said } = beatOf(w, { held: ['own', 'other'], clock: c.steady }); await beat(); const age = (s) => am.linkKnown(P[0], s).age;
  door.fail.set(link('own'), 'EIO'); c.go(30e3); await beat();
  ok(says('own') === 'B' && age('own') >= 30e3 && says('other') === 'C' && age('other') === 0, 'a link that cannot be read goes on naming its member, 30 s older; the others are new', { own: [says('own'), age('own')], other: [says('other'), age('other')] });
  door.fail.set(am.poolLinksDir(P[0]), 'EACCES'); c.go(30e3); await beat();
  ok(says('follows') === 'A' && age('follows') === 30e3 && says('own') === 'B' && age('own') === 60e3, 'a folder that cannot be listed: what is not there by its last whole listing is as old as that listing', { follows: age('follows'), own: age('own') });
  ok(said.filter((x) => /do not all answer/.test(x)).length === 1 && said.every((x) => !/made-up|\bown\b|\bother\b|\bfollows\b/.test(x)), 'the journal says it once, whatever else of that pool fails meanwhile, by the pool\'s id and the code — no name of a conversation or a pool', said);
  door.fail.clear(); c.go(30e3); await beat();
  ok(age('follows') === 0 && age('own') === 0 && said.filter((x) => /its links answer again/.test(x)).length === 1, 'it answers again: new, and said once', said);
  const listed = (K) => { const h = handClocks(), k = K.create({ clocks: h }), at = () => { h.go(10); return k.begin(); }; k.landLink('p', '', { to: 'A' }, at()); k.landList('p', ['s'], at()); const never = k.known('p', 's'); k.landLink('p', 's', { code: 'EIO' }, at()); const x = k.known('p', 's'); return [never.unknown || 'gone', x.unknown || 'gone', x.code].join(); };
  const first = listed(LINKS);
  ok(first === 'never,unread,EIO', 'a listed name whose link was never read is not known; its first read failed: not known, by its code — never «not there»', first);
  const drops = listed(keptWith("else put(pool, name, { to: null, seen: null, floor: -Infinity, out: null, since: start, code: ans.code });", 'else if (pools.has(pool) && slot(pool).names) slot(pool).names.delete(name);', 'first-failure-dropped'));
  ok(drops === 'never,gone,', 'RED CONTROL: a copy that drops such a name says it is not there, and the default would answer', drops);
}

console.log('⑦ THE AGE IS THAT OF THE OLDEST FACT THE ANSWER STANDS ON');
{
  const scene = async (AMC) => {
    const c = handClocks(), w = world({ AMC, clocks: c }), { am, P } = w, { beat, door } = beatOf(w, { clock: c.steady }); await beat();
    door.fail.set(am.poolLinksDir(P[0]), 'EIO'); for (let i = 0; i < 20; i++) { c.go(30e3); await beat(); }
    return [am.linkKnown(P[0], null).age, am.linkKnown(P[0], 'follows').age].join();
  };
  const r = await scene(AccountManager);
  ok(r === '0,600000', 'the default is read at each beat and the folder was not listed for ten minutes: a conversation that follows the default is ten minutes old', r);
  const d = await scene(amWith('    const age = AGE.oldest(listedAge, d.age), mark', '    const age = d.age, mark', 'default-age-alone'));
  ok(d === '0,0', 'RED CONTROL: a copy that says the default\'s age alone calls it new', d);
}

console.log('⑧ A CALL THAT NEVER ANSWERS holds no other pool, no next beat and no deciding round');
{
  const scene = async (B) => {
    const w = world({ pools: 2 }), { am, id, P, link, says } = w; w.place('hangs', 'B'); w.place('waits', 'B'); w.place('far', 'B', P[1]); const held = [...['hangs', 'waits'].map((sessKey) => ({ poolId: P[0], sessKey })), { poolId: P[1], sessKey: 'far' }];
    const x = beatOf(w, { B, held }); await x.beat(); for (const [s, p] of [['waits', P[0]], ['far', P[1]]]) hand.move(link(s, p), am.subDir(id.C));
    x.door.late.add(link('hangs')); x.door.calls.length = 0; await x.beat();
    const one = { far: says('far', P[1]), waits: says('waits'), hangs: says('hangs'), asked: x.door.calls.length }; x.door.late.clear(); await x.beat();
    return { ...one, next: says('waits'), peak: x.door.peak, ended: x.door.ended };
  };
  const r = await scene(BEAT);
  ok(r.far === 'C' && r.hangs === 'B' && r.waits === 'B' && r.asked === 6 && r.next === 'C' && r.peak === 1, 'one link runs into its bound: the rest of its folder waits, the other pool is read in the same round, the next beat reads them all; one call at a time', r);
  const awaited = await scene(beatWith('      if (r.late && place) left.add(place);\n', '', 'folder-asked-on'));
  ok(awaited.asked === 7, 'RED CONTROL: a copy that goes on in that folder waits out a bound for each of its links', awaited);
  const ends = await scene(beatWith('      if (r.late && place) left.add(place);\n', '      if (r.late && place) { cut = true; break; }\n', 'round-ends-at-a-hang'));
  ok(ends.far === 'B', 'RED CONTROL: a copy whose round ends at the link that hangs leaves the other pool as it last was', ends);

  // a call that ran into its bound is refused by another word the next time (the file door's «path-hung»): one state, said once
  const hung = async (B) => { const w = world(), x = beatOf(w, { B, held: ['s'] }), n = (re) => x.said.filter((m) => re.test(m)).length; w.place('s', 'B'); await x.beat(); for (const code of ['timed-out', 'path-hung', 'timed-out']) { x.door.fail.set(w.link('s'), code); await x.beat(); } x.door.fail.clear(); await x.beat(); return [n(/do not all answer/), n(/answer again/)].join(); };
  const hg = await hung(BEAT); ok(hg === '1,1', 'a link that hangs, refused by another word at each beat: said once when it begins and once when it ends', hg);
  const each = await hung(beatWith('if (!silent.has(p)) {', 'if (silent.get(p) !== code) {', 'said-each-word')); ok(each === '3,1', 'RED CONTROL: a copy that says each new word says it at every beat', each);

  // THREADS: four ended with their call still out
  const w = world(), x = beatOf(w, { held: ['s'] }); w.place('s', 'B'); await x.beat(); x.door.calls.length = 0; x.door.ended = 4; await x.beat(); await x.beat();
  ok(x.door.calls.length === 0 && x.said.filter((m) => /nothing new is read/.test(m)).length === 1, 'four threads the system has not given back: nothing new is read, said once', x.said);
  quietly(() => w.am.noteDeviceRepoint({ link: w.link('s'), poolId: w.P[0], to: w.id.C, at: Date.now() })); await w.am.linkSettled(w.P[0], 's');
  ok(x.door.calls.length === 0 && w.says('s') === 'not known (unread no-thread)', 'a device\'s word meanwhile starts no fifth: the link stays not known, by its code', w.says('s'));
  x.door.ended = 3; await x.beat();
  ok(x.door.calls.length === 3 && w.says('s') === 'B' && x.said.filter((m) => /are read again/.test(m)).length === 1, 'one came back: it reads again, said once', x.said);
  const fifth = await (async () => { const v = world(), y = beatOf(v, { B: beatWith('  const crowded = () => door.ends() >= ENDS_MOST;\n', '  const crowded = () => false;\n', 'no-thread-bound') }); y.door.ended = 4; await y.beat(); return y.door.calls.length; })();
  ok(fifth > 0, 'RED CONTROL: a copy with no bound asks on', { fifth });

  // A BEAT THAT IS OUT AND THE POOLS' OWN ROUND: two roads. (The control: the same hung read made on the round's own road.)
  { const v = world(), hold = gate(), y = beatOf(v); await y.beat(); y.door.hold.set(v.link(null), hold.p); const out = y.b.beat(); await turn();
    const round = RR.lane('the round beside a beat of this suite', { waitMs: 700, log: () => { } }), one = { texts: [path.join(v.am.subDir(v.id.A), '.credentials.json')] }, aside = await round.ahead(() => v.am.poolCurrent(v.P[0]), one); hold.open(); await out;   // one file of its own, not every path this suite ever asked
    ok(aside.ran === true && aside.value === v.id.A, 'a beat whose call is still out: the pools\' round reads its files and decides', aside);
    const stuck = gate(), road = RR.lane('a read held on that road', { waitMs: 5000, log: () => { }, fsp: { ...fs.promises, readFile: () => stuck.p } }), busy = road.ahead(() => 1, { texts: [path.join(v.dataDir, 'a-file')] }); await turn();
    const awake = setInterval(() => { }, 100);   // a held read has no handle and the round's bound holds no process: with nothing else left this one would end here
    const left = await round.ahead(() => v.am.poolCurrent(v.P[0]), one); clearInterval(awake); stuck.open(''); await busy;
    ok(left.ran === false, 'RED CONTROL: on one road for both, that round is left out', left); }

  // A ROUND LONGER THAN ITS BOUND goes on where it stood; the tick beside a reading round comes a second later
  { const c = handClocks(), v = world({ pools: 2, clocks: c }); for (const s of ['a', 'b', 'c']) v.place(s, 'B'); let slow = 10e3; const door = handDoor(), real = door.readlink; door.readlink = async (p) => { c.go(slow); return real(p); };
    const y = beatOf(v, { door, held: ['a', 'b', 'c'], clock: c.steady }); await y.beat(); const one = [...door.calls]; door.calls.length = 0; await y.beat(); const two = [...door.calls];
    ok(one.length < 7 && two[0] !== one[0] && new Set([...one, ...two]).size === 7 && y.said.filter((m) => /takes more than a round/.test(m)).length === 1, 'a pass longer than its round of 25 s goes on in the next one, where it stood; said once', { one: one.length, two: two.length });
    slow = 1; await y.beat(); await y.beat(); ok(y.said.filter((m) => /fits one round again/.test(m)).length === 1, '…and once when it fits again', y.said);
    let reading = true; const z = beatOf(v, { aside: () => reading }); z.b.start(); const first = z.timers[0]; first.fn(); const wait = z.timers[1]; const none = z.door.calls.length; wait.fn(); await z.b.beat();
    ok(first.ms === 0 && wait.ms === 1000 && none === 0 && z.door.calls.length > 0 && z.timers[2].ms === 29000, 'a tick that finds the pools\' round reading comes a second later, once, whatever that round does then', z.timers.map((t) => t.ms));
    z.b.stop(); ok(z.timers[2].off === true, 'a hub that stops sets no further beat'); reading = false; }
}

console.log('⑨ THE AGE ON TWO CLOCKS');
{
  const walks = (A) => { const c = handClocks(), out = []; for (const go of [() => { c.s += 3600e3; }, () => { c.w += 3600e3; }, () => { c.go(5000); c.w += 3600e3; }]) { const st = A.stamp(c); go(); out.push(A.ageOf(st, c)); } return out.join(); };   // an hour passed and the wall clock was set back an hour · the wall clock set forward · an hour asleep
  const loadAge = (from, to, tag) => MU.load('src/kept-age.js', anchored(SRC.age, from, to, tag), tag);
  const r = walks(AGE);
  ok(r === '3600000,3600000,3605000', 'the wall clock set back an hour, set forward an hour, the machine asleep for an hour: the age is the larger of the two', r);
  const wall = walks(loadAge('clocks.steady() - st.steady, clocks.wall() - st.wall', 'clocks.wall() - st.wall', 'wall-alone')), steady = walks(loadAge('clocks.steady() - st.steady, clocks.wall() - st.wall', 'clocks.steady() - st.steady', 'steady-alone'));
  ok(wall.startsWith('0,') && steady.endsWith(',5000'), 'RED CONTROL: the wall clock alone calls an hour-old answer new after a step back; the steady one alone calls a night two seconds', { wall, steady });
  ok(AGE.oldest(1, 5, 3) === 5 && AGE.oldest(1, null) === null && AGE.ageOf(null) === null, 'several facts: the oldest; one of them not known: not known');
  const held = async (B) => { const c = handClocks(), w = world({ clocks: c }), hold = gate(), x = beatOf(w, { B, clock: c.steady }); w.place('s', 'B'); c.go(10); x.door.hold.set(w.link(null), hold.p); const out = x.b.beat(); await turn(); c.go(40e3); hold.open(); await out; return w.am.linkKnown(w.P[0], null).age; };
  const h = await held(BEAT);
  ok(h === 40e3, 'a read that was held 40 s lands 40 s old (it began after this hub\'s own write: it does land)', h);
  const l = await held(beatWith('    return { ...accounts.linkLanded(poolId, sessKey, ans, start, { why, words })', '    return { ...accounts.linkLanded(poolId, sessKey, ans, accounts.linkReadBegins(), { why, words })', 'age-at-landing'));
  ok(l === 0, 'RED CONTROL: a copy that lands it with the instant of its landing calls it new', l);
}

console.log('⑩ ON THE LOOP: the hub\'s first beat, and a link another hand added, ask the disk nothing there');
{
  const SYNC = ['readlinkSync', 'readdirSync', 'statSync', 'lstatSync', 'readFileSync', 'existsSync', 'openSync', 'realpathSync', 'accessSync'];
  const WRITES = ['appendFileSync', 'writeFileSync', 'renameSync', 'symlinkSync', 'unlinkSync', 'mkdirSync'];
  const counted = async (dirs, fn, CALLS = SYNC) => { const real = {}, asks = []; for (const k of CALLS) { real[k] = fs[k]; fs[k] = function (p, ...a) { if (typeof p === 'string' && dirs.some((d) => p === d || p.startsWith(d + path.sep))) asks.push(`${k} ${path.basename(p)}`); return real[k].call(this, p, ...a); }; } try { await fn(); } finally { for (const k of CALLS) fs[k] = real[k]; } return asks; };
  const scene = async (door) => {
    const w = world(); w.place('s', 'B'); await w.am.persisted(); await turn();
    const v = world({ at: w.dataDir }); await v.am.displaySettled(); await turn();   // the hub starts again over the same folders
    const am = v.am, dirs = [am.poolLinksDir(w.P[0]), w.link(null)], held = [{ poolId: w.P[0], sessKey: 's' }], x = beatOf({ ...w, am }, { door: door || handDoor(), held });
    const first = await counted(dirs, async () => { await x.beat(); await turn(); am.linkKnown(w.P[0], 's'); am.linkShown(w.P[0], 's'); });
    const both = [...SYNC, ...WRITES], idle = (await counted([w.dataDir], () => { for (const s of ['s', null, 'follows']) { am.linkKnown(w.P[0], s); am.linkShown(w.P[0], s); } }, both)).length, seenWrite = (await counted([w.dataDir], () => w.place('s', 'B'), WRITES)).length;
    const was = w.nameOf(am.linkKnown(w.P[0], 's').member); raw.symlink.call(fs, am.subDir(w.id.C), w.link('added')); held.push({ poolId: w.P[0], sessKey: 'added' });
    const second = await counted(dirs, async () => { await x.beat(); await turn(); am.linkKnown(w.P[0], 'added'); });
    return { first: first.length, second: second.length, idle, seenWrite, was, added: w.nameOf(am.linkKnown(w.P[0], 'added').member), rows: am.slotTransitions.all().filter((r) => r.sessionId === 'added').map((r) => r.why).join() };
  };
  const r = await scene(null);
  ok(r.first === 0 && r.second === 0 && r.was === 'B' && r.added === 'C' && r.rows === 'beat-check', 'no link and no folder of a pool is asked on the loop — at a start, and for a link the hub had never heard of, whose row is written', r);
  ok(r.idle === 0 && r.seenWrite > 0, 'the answer itself, and what a list shows, ask nothing of the disk and write nothing under the data folder (a re-point is counted by the same count)', r);
  const sync = await scene({ readlink: async (p) => RR.readlink(p), names: async (p) => RR.readdir(p), ends: () => 0 });
  ok(sync.first >= 3 && sync.second >= 4, 'RED CONTROL: a beat through the round\'s own asker asks each of them on the loop', sync);
  // THE CHECK AT A START (B-87fd (3), r6642 (2)) is this comparison over the first beat's answers
  { const w = world(); w.place('s', 'B'); w.place('same', 'B'); await w.am.persisted(); await turn(); hand.move(w.link('s'), w.am.subDir(w.id.C));   // while no hub was up
    const v = world({ at: w.dataDir }), n = v.am.slotTransitions.all().length, x = beatOf({ ...w, am: v.am }, { held: ['s', 'same'] }); await v.am.displaySettled(); await x.beat();
    const rows = () => v.am.slotTransitions.all().slice(n).map((q) => `${q.sessionId} ${w.nameOf(q.from)}>${w.nameOf(q.to)} ${q.why}`).join(' · '), one = rows(); await x.beat();
    ok(one === 's B>C start-check' && rows() === one && x.said.some((m) => /1 link\(s\) and the slot record differed/.test(m)), 'a link moved while no hub was up: its row is written at the first beat, once, and said', { one, said: x.said }); }
  // A ROUND THAT IS THE FIRST TO ASK A LINK (row B-f8f8): the conversation began since the round before, which read ahead what it knew
  const meets = async (AMC = AccountManager) => {
    const w = world({ AMC }), dirs = [w.am.poolLinksDir(w.P[0])], x = beatOf(w, { held: ['old'] }), lane = RR.lane('a round that meets a new link'), on = (sid) => w.nameOf(w.am.poolCurrentFor(w.P[0], sid)), o = {};
    w.place('old', 'B'); await x.beat(); await lane.ahead(() => on('old')); w.place('new', 'C'); w.place('moved', 'B'); await turn();
    o.met = (await counted(dirs, () => lane.ahead(() => { o.on = on('new'); }))).length; o.next = (await counted(dirs, () => lane.ahead(() => { o.then = on('new'); }))).length;
    hand.move(w.link('moved'), w.am.subDir(w.id.A)); o.again = (await counted(dirs, () => lane.ahead(() => { RR.forget(w.link('moved')); o.looked = on('moved'); }))).length;   // another hand's move no beat has seen
    return o;
  };
  const m = await meets(), noSpare = await meets(amWith('return f.unknown || f.age == null || f.age > PICTURE.MOST_MS ? null : f;', 'return null;', 'no-spare'));
  ok(m.met === 0 && m.on === 'C' && m.next === 0 && m.then === 'C', 'a round that is the first to ask the link of a conversation that began since the last one takes what is kept of it, and the next round reads it ahead', m);
  ok(m.again === 1 && m.looked === 'A', '…but a look again inside a round is the disk\'s to answer, whatever is kept', m);
  ok(noSpare.met === 1 && noSpare.on === 'C', 'RED CONTROL (nothing kept is asked): that link is read on the loop', noSpare);
}

console.log('⑪ THE SHAPES, WHO ASKS, AND THE WRITERS');
{
  const c = handClocks(), w = world({ clocks: c }), { am, P, id, link, says } = w, threw = (k) => { try { return k.member === undefined ? 'undefined' : 'a value'; } catch { return 'throws'; } };
  const never = am.linkKnown(P[0], 's'); const { beat } = beatOf(w, { held: ['nobody'] }); hand.move(link(null), path.join(ROOT, 'sub-not-in-the-list')); fs.mkdirSync(am.poolLinksDir(P[0]), { recursive: true }); raw.symlink.call(fs, path.join(ROOT, 'sub-gone'), link('nobody')); c.go(10); await beat();
  const astray = am.linkKnown(P[0], 'nobody'), dflt = am.linkKnown(P[0], null);
  ok(threw(never) === 'throws' && threw(astray) === 'throws' && threw(dflt) === 'throws' && JSON.stringify(astray).includes('sub-gone'), 'an answer that names no member throws where one is read off it, and is written out like any other', { never, astray, dflt });
  { const f = world({ AMC: amWith("Object.defineProperty(o, 'member', { get() { throw new Error(`this answer names no member (${o.nobody || o.unknown})`); } })", "Object.assign(o, { member: '' })", 'flattened') }), flat = f.am.linkKnown(f.P[0], 's');
    ok(flat.unknown === 'never' && threw(flat) === 'a value', 'RED CONTROL: a copy that answers an empty name lets «not known» be read as one', flat); }
  ok(never.unknown === 'never' && astray.nobody === 'no-account' && astray.own === true && astray.raw === 'sub-gone' && dflt.nobody === 'no-account' && dflt.own === false, 'a link of its own that names no account of the list is nobody, never the pool\'s default', { astray, dflt });
  quietly(() => am.setPoolTarget(P[0], id.A)); hand.take(link(null)); c.go(10); await beat(); const none = am.linkKnown(P[0], 'follows');
  ok(none.nobody === 'no-default' && none.mark === null && says(null) === 'nobody (no-default)', 'no link of its own and no default, with no mark of a removal: nobody', none);
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.js$/.test(e.name) ? [path.join(d, e.name)] : []));
  const askers = [...walk(path.join(REPO, 'src')), path.join(REPO, 'server.js')].filter((f) => /\.linkKnown\(/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(REPO, f));
  const within = /\n  linkWithin\(poolId, sessKey = null, mostMs = PICTURE\.MOST_MS\) \{\n[\s\S]*?\n  \}\n/.exec(fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8'));
  ok(JSON.stringify(askers) === '["src/accounts.js"]' && !!within && /\.linkKnown\(/.test(within[0]) && fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8').split('.linkKnown(').length === 2, 'one function of the product asks linkKnown, `linkWithin` (row B-e5ba), and it holds the age to the picture\'s bound', askers);
  // THE WRITERS, by search: each re-point of the store tells the keeper in its own step (the slot row's one door), each removal goes through one door, a device's word is one
  const L = SRC.am.split('\n'), sites = [];
  L.forEach((l, i) => {
    if (/repointPoolSymlink\(/.test(l) && !/^\s*(\*|\/\/)/.test(l)) { const near = L.slice(i, i + 12), j = near.findIndex((x) => /this\._noteSlot\(/.test(x)); sites.push({ kind: 're-point', line: i + 1, step: j >= 0 && !near.slice(0, j + 1).some((x) => /\bawait\b|setImmediate|setTimeout|\.then\(/.test(x)) }); }
    else if (/this\._takeLink\(/.test(l)) sites.push({ kind: 'removal', line: i + 1, step: true });
    else if (/this\._links\.word\(/.test(l)) sites.push({ kind: 'word', line: i + 1, step: true });
    else if (/= takeAway\(/.test(l)) sites.push({ kind: 'handed', line: i + 1, step: L.slice(i - 12, i).some((x) => /this\._links\.writing\(/.test(x)) });   // an end's removal, its caller's off the loop: said «not known» before it is asked
  });
  const n = (k) => sites.filter((s) => s.kind === k).length;
  ok(n('re-point') === 4 && n('removal') === 3 && n('handed') === 1 && n('word') === 1 && sites.every((s) => s.step), 'nine writers, each IN THE STEP that writes: four re-points, three removals, a device\'s word, and a conversation\'s end, which hands its removal off the loop and says so before it asks — a tenth is judged here first', sites);
  const strayUnlinks = L.map((l, i) => [i + 1, l]).filter(([, l]) => /unlinkSync\(/.test(l) && /_poolLinkDir|sessionPoolLinkPath|poolLinksDir|\bl\.path\b/.test(l));
  const takes = L.map((l, i) => [i + 1, l]).filter(([, l]) => /this\._takePoolLinks\(/.test(l));   // (row B-6631: a whole pool's removal; the links of what runs on it stay until each has ended)
  ok(strayUnlinks.length === 0 && takes.length === 1 && /this\._acctType\(a\) === 'pooled'/.test(takes[0][1]) && /this\._links\.drop\(id\)/.test(L.slice(takes[0][0] - 12, takes[0][0]).join('\n')) && /_takeLink\(poolId, sessKey, at\) \{\n    this\._overtakes\(poolId, sessKey, null\);\n    let err = null; try \{ fs\.unlinkSync\(at\); \}/.test(SRC.am), 'beside that door only a whole pool\'s removal takes links away, and what was kept of them goes in the same step', { strayUnlinks, takes });
}

console.log('⑫ THE FILE DOOR\'S TWO CALLS, AND THE NOTICE OF A DEVICE\'S WORD');
{
  const SF = require(path.join(REPO, 'src/safe-fs.js')), w = world({ pools: 2 }), { am, id, P, link, says } = w; w.place('hangs', 'B'); w.place('far', 'B', P[1]);
  // a worker of this suite whose one link never answers (a placed stall on its own thread — no mount of any kind)
  const wsrc = read('src/safe-fs-worker.js'), stuck = MU.write('src/safe-fs-worker.js', anchored(wsrc, '  readlink({ path: p }) {', "  readlink({ path: p }) { if (p.endsWith('/hangs')) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);", 'a link that never answers'), 'stuck-link');
  const pool = new SF.SafeFs({ poolSize: 1, name: 'links-of-this-suite', workerPath: stuck });
  const awake = setInterval(() => { }, 100);   // the door's own timers hold no process: while its ended thread is made again nothing else would keep this one
  try {
    const door = BEAT.doorOver(() => pool, 1500), code = async (p) => { try { return await p; } catch (e) { return e.code || e.name; } };
    const gone = path.join(ROOT, 'names-a-gone-folder'); raw.symlink.call(fs, path.join(ROOT, 'never-made'), gone); fs.mkdirSync(path.join(ROOT, 'a-folder'), { recursive: true });
    const two = [await code(door.readlink(gone)), await code(door.readlink(path.join(ROOT, 'nothing-here'))), await code(pool.call('realpath', { path: gone })).then((x) => (x && x.path) || x), await code(door.readlink(path.join(ROOT, 'a-folder')))];
    ok(two[0] === path.join(ROOT, 'never-made') && two[1] === 'ENOENT' && two[2] === 'ENOENT' && two[3] === 'EINVAL', '`readlink` tells a link whose folder is gone from no link at all; `realpath` says «not there» of both; a real folder is no link', two);
    const names = await door.names(am.poolLinksDir(P[0])); ok(names.join() === 'hangs', '`names` lists a folder of links and follows none', names);
    const words = [], told = { ...door, readlink: async (p) => { try { return await door.readlink(p); } catch (e) { if (e.code !== 'ENOENT') words.push(e.code || (e.safeFsTimeout ? 'timed-out' : e.name)); throw e; } } };   // what the door answers of the one that hangs
    const x = beatOf(w, { door: told, held: [{ poolId: P[0], sessKey: 'hangs' }, { poolId: P[1], sessKey: 'far' }] }); hand.move(link('far', P[1]), am.subDir(id.C)); await x.beat();
    ok(says('hangs') === 'B' && says('far', P[1]) === 'C' && pool.lane('links') !== pool, 'over the real door: one link hangs its worker past the bound, the other pool is known in the same round — on a lane of the links\' own', { hangs: says('hangs'), far: says('far', P[1]), said: x.said });
    hand.move(link('far', P[1]), am.subDir(id.A)); await x.beat();
    ok(says('far', P[1]) === 'A' && words.join() === 'timed-out,path-hung' && x.said.filter((m) => /do not all answer/.test(m)).length === 1 && door.ends() === 0, 'the next beat runs: the hung link is refused by its name for its time, never asked again at once, and the journal has said that state once; its thread was given back', { words, said: x.said, ends: door.ends() });
  } finally { clearInterval(awake); pool.close(); }
  ok(await (async () => { const d = BEAT.doorOver(() => null); try { await d.names('x'); return 'answered'; } catch (e) { return `${e.code} ${d.ends()}`; } })() === 'no-file-door 0', 'a hub whose file door could not start: refused by its code, no round is lost to a fault');

  // THE NOTICE «switched to … by itself while the server was offline»: what the device did, whatever the link names by the time it is said
  const notice = async (engMod) => {
    const v = world(), said = []; let hand1 = null; v.place('s', 'A'); await beatOf(v, { held: ['s'] }).beat();
    const eng = engineOver(engMod, v, { serverNotice: (key, text) => { if (/^sealed-orders-/.test(key)) said.push(String(text)); }, getHosts: () => ({ device: async () => ({ poolOrders: async (o, f) => { hand1 = f; }, ackPoolOrdersLog() { } }) }) });
    v.am.updatePool(v.P[0], { auto: true }); for (const k of [...Object.values(v.id), v.P[0]]) v.am.displayRefresh(k); await v.am.displaySettled(); await eng.usageFolder.refresh();   // an order is made on what the hub keeps
    await quietly(() => eng.pushSealedOrders(v.P[0])).catch(() => { }); if (!hand1) return { said: ['the device was handed no order'] };
    hand.move(v.link('s'), v.am.subDir(v.id.C)); const ev = (to, ts) => ({ poolId: v.P[0], link: v.link('s'), from: v.am.subDir(v.id.A), to: v.id[to], ts });
    quietly(() => hand1([ev('A', 1), ev('B', 2)], 'r')); const atOnce = said.length; await v.am.linkSettled(v.P[0], 's'); await turn();
    return { atOnce, said: said.map((m) => (m.match(/acct-[ABC]/g) || []).join()), link: v.says('s') };
  };
  const r = await notice(require(path.join(REPO, ENG)));
  ok(r.atOnce === 2 && r.said.join() === 'acct-A,acct-B' && r.link === 'C', 'two late words of one link, and another hand moved it on since: each notice names the member the device chose, at once; the lists name whom the link names', r);
  const now1 = await notice(MU.load(ENG, anchored(read(ENG), 'to: accounts.get(ev.to)?.name || ev.to }), { level:', "to: accounts.get(path.basename(fs.readlinkSync(ev.link)))?.name || ev.to }), { level:", 'the link named for the device'), 'link-for-word'));
  ok(now1.said.join() === 'acct-C,acct-C', 'RED CONTROL: a copy that names whom the link names now tells of a switch the device never made', now1);

  // THE WIRING: made over the hub's file door, beside the pools' own round; begun once the conversations are registered, before the machines' roads are waited for
  const srv = read('server.js'), at = (s) => srv.indexOf(s);
  ok(at('  poolLinksBeat.start();') > at('  restoreSessions(); hub.turn(') && at('  poolLinksBeat.start();') < at('  whenRoadsKnown().then((f) => { if (!f.done) return; try { const n = accounts.sweepSessionPoolLinks(') && /door: doorOver\(\(\) => app\.locals\.safeFs\), aside: require\('\.\/src\/run-reads\.js'\)\.readingAhead/.test(srv) && /function shutdownNow\(\) \{\n(?:  try \{[^\n]*\n){2}  try \{ poolLinksBeat\.stop\(\); \}/.test(srv), 'WIRING PIN: server.js makes the beat over the file door, starts it after the restore and before the roads, stops it at the exit');
  // …and WHICH CONVERSATIONS it is told of: the line itself, asked with sessions made up here (an empty list there leaves every leg above green)
  const line = /\n  held: (\(\) => .*) \}\)\)\(require\('\.\/src\/server\/pool-links-beat\.js'\)\);\n/.exec(srv), heldOf = (src) => new Function('activeSessions', `return (${src})();`)(new Map([['s1', { _accountId: 'pool-1' }], ['s2', { _accountId: 'pool-1', host: 'far' }], ['s3', {}], ['s4', { _accountId: 'pool-2' }]])).map((h) => `${h.poolId} ${h.sessKey}`).join();
  ok(!!line && heldOf(line[1]) === 'pool-1 s1,pool-2 s4', 'WIRING PIN: the beat is told of every conversation of this machine that has an account, by its pool and its own name', line && heldOf(line[1]));
}

console.log('⑬ SEEN IS NOT MOVED: a row the beat wrote carries the moment the link was seen, and a request that went out before it is the link\'s');
{
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), SEEN_REQ = /\n      if \(seenOnly\(r\)\) continue;   \/\/ …nor is [^\n]*/, SEEN_LAST = /\n      if \(seenOnly\(r\)\) continue;   \/\/ when a link was SEEN [^\n]*/;
  // another hand moves the link A → B; a request goes out on B; the beat sees the move and writes its row; then the request's reading arrives
  const scene = async (engMod, { why = null } = {}) => {
    const v = world(), { am, id, P } = v; v.place('s', 'A'); const x = beatOf(v, { held: ['s'] }); await x.beat(); const eng = engineOver(engMod, v), s = { _webuiId: 's', _accountId: P[0], backend: 'claude', mode: 'chat' }; await wait(3);
    hand.move(v.link('s'), am.subDir(id.B)); s._turnStartedAt = s._lastRequestOutAt = Date.now(); await wait(3); await x.beat(); await wait(3);
    if (why) { const st = am.slotTransitions; st._cache = null; await st.whenWritten(); fs.writeFileSync(st.file, fs.readFileSync(st.file, 'utf8').split('\n').map((l) => { if (!l) return l; const q = JSON.parse(l); if (q.seen) { delete q.seen; q.why = why; } return JSON.stringify(q); }).join('\n')); st._cache = null; }   // the row as an older hub's start wrote it
    const row = am.slotTransitions.all().filter((q) => q.sessionId === 's').pop(), slot = quietly(() => eng.readingSlotFor(s)), last = eng.lastRepointRow(s), out = { row: `${v.nameOf(row.from)}>${v.nameOf(row.to)} ${row.why}${row.seen ? ' seen' : ''}`, filed: v.nameOf(slot.key), movedAt: slot.movedAt || null, last: last ? v.nameOf(last.from) : null };
    // …a refusal of that turn: whose it is cannot be told, and the journal says what the row is
    const said = [], real = [console.log, console.warn]; console.log = console.warn = (...a) => said.push(a.join(' ')); const at = Math.floor(Date.now() / 1000) + 3600;
    try { eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', resetsAt: at, resets_at: at, overageStatus: 'rejected', isUsingOverage: false } }); } finally { [console.log, console.warn] = real; }
    out.refusal = said.some((m) => /marked on no account — the conversation's link moved \(\S+ → \S+ by another hand, seen at /.test(m));
    // …and this hub's own switch after it is a move, from the member the link named: the request went out before it
    v.place('s', 'C'); await wait(3); const own = quietly(() => eng.readingSlotFor(s)), l2 = eng.lastRepointRow(s); out.own = `${v.nameOf(own.key)} ${l2 ? v.nameOf(l2.from) + '>' + v.nameOf(l2.to) : 'no move'}`;
    return out;
  };
  const engNow = require(path.join(REPO, ENG)), r = await scene(engNow);
  ok(r.row === 'A>B beat-check seen' && r.filed === 'B' && r.movedAt === null && r.last === null, 'the row says «seen»; the reading of a request that went out on the new member before the beat saw the move is filed on the new member, and no move is read off the row', r);
  ok(r.own === 'B B>C', 'this hub\'s own switch after it is read as a move: the request before it is the member\'s it left', r);
  ok(r.refusal === true, 'a refusal of that turn is booked on no account, as with any move that cannot be placed, and the journal says the move was SEEN then', r);
  const older = await scene(engNow, { why: 'start-check' });
  ok(older.row === 'A>B start-check' && older.filed === 'B' && older.last === null, 'a row an older hub\'s check at its start wrote, with no such mark: read the same', older);
  const text = read(ENG), one = (re) => text.match(new RegExp(re.source, 'g')).length === 1; ok(one(SEEN_REQ) && one(SEEN_LAST), 'each of the two lines stands once');
  const red = await scene(MU.load(ENG, anchored(anchored(text, SEEN_REQ.exec(text)[0], '', 'seen-as-moved'), SEEN_LAST.exec(text)[0], '', 'seen-as-moved'), 'seen-as-moved'));
  ok(red.filed === 'A' && red.last === 'A', 'RED CONTROL: a copy that takes the moment it was seen for the moment it moved files that reading on the member before', red);
}
report();
