#!/usr/bin/env node
// test-start-choice — row B-04b2 (主开发 r18183 / r18354), lane hub-loop-stalls: WHO PAYS A CONVERSATION THAT STARTS IS ASKED BESIDE THE LOOP.
// The start read the pool's link, every member's sign-in and reading and wrote the conversation's link in one step on the hub's loop, up to 78 calls one after another: on a
// slow disk everybody's windows stood with it (src/accounts.js resolveForStart, src/run-reads.js `ahead` for a press; the create: src/ws-create.js).
//   ① the same choice, and not one of its calls on the loop: a pool, an account, a harness with a home of its own, the machine's own login
//   ② the disk is read for this press: what it says when the read comes is what counts, never what the hub kept
//   ③ choice, link: the start goes on behind the landing; a default nobody can start on is set first
//   ④ asked once more behind each wait: a member taken out, removed or signed out meanwhile starts nobody; the choice is made again, once. A pool that was moved meanwhile
//     («Move every conversation here now», its members, its settings, a member whose subscription lapsed): chosen again, on the pool as it is by then
//   ⑤ a disk that does not answer: refused by name at the bound, and no link is left, also one that lands later; a sign-in that is late for its link is asked again, one the
//     disk refuses in its own word is told so and never as signed out, and a
//     start stands in no round's line
//   ⑥ THE WHOLE CREATE: link, then record, then program; a start refused behind its link leaves neither; the window hears what is waited for
//   ⑦ which machine holds a conversation named without one: off the loop too, its own folder first, a bound
// Every account, sign-in and folder is made up; a held disk is a promise in the leg's hand; nothing is started.
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { firstRecordWorld } from './lib/first-record-world.mjs';
import { diskAnswered } from './lib/disk-answers.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), ROOT = scratchDir('start-choice'), AMF = 'src/accounts.js';
process.env.CODEX_HOME = path.join(ROOT, 'shared-codex');   // never a real ~/.codex

// ── THE DISK: what a scene holds off the loop waits in its hand, by the path; and every call that asks a disk ON the loop is written down
const lookLink = fs.readlinkSync.bind(fs), real = { ...fs.promises }, held = new Map(), late = new Map(), refused = new Map(), renamed = [], J = JSON.stringify;   // `held`: whatever is asked of that path · `late`: a link's landing there alone · `refused`: the disk's own word for it
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
const holds = async (p, of = held) => { for (const [at, g] of of) if (String(p).startsWith(at)) { g.met = true; await g.p; } };
for (const n of ['open', 'readFile', 'readlink', 'stat', 'readdir', 'access']) fs.promises[n] = async function (p, ...a) { await holds(p); if (refused.has(String(p))) throw Object.assign(new Error('a placed refusal'), { code: refused.get(String(p)) }); return real[n].call(this, p, ...a); };
let landed = null;   // what a scene does the moment a link stands
fs.promises.rename = async function (a, b, ...x) { await holds(b); await holds(b, late); const r = await real.rename.call(this, a, b, ...x); renamed.push(String(b)); if (landed) landed(String(b)); return r; };
const ASKS = Object.keys(fs).filter((n) => n.endsWith('Sync') && typeof fs[n] === 'function');
/** `but`: whose asks are not the leg's, by a function's name on the way to them */
function onTheLoop(dir, but = null) {
  const was = {}, asked = [];
  for (const n of ASKS) { was[n] = fs[n]; fs[n] = Object.assign(function (...a) { if ((String(a[0]).startsWith(dir) || String(a[1]).startsWith(dir)) && !(but && but.test(new Error().stack))) asked.push(`${n} ${path.relative(dir, String(a[0]))}`); return was[n].apply(fs, a); }, was[n]); }
  return () => { for (const n of ASKS) fs[n] = was[n]; return asked; };
}
const AG = require(path.join(REPO, 'src/harnesses/antigravity.js')), { AccountManager } = require(path.join(REPO, AMF)), { waitEverySave } = require('./lib/accounts-landed.cjs');
waitEverySave(AccountManager);
const MU = mutantCopies('start-choice', REPO), SRC = fs.readFileSync(path.join(REPO, AMF), 'utf8');
const amWith = (from, to, tag) => waitEverySave(MU.load(AMF, anchored(SRC, from, to, tag), tag).AccountManager);
const turns = async (n = 40) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); await diskAnswered(); };   // …and what was asked of the disk by then has its answer (what a scene holds is asked of nobody)
const until = async (fn) => { for (let i = 0; i < 400 && !fn(); i++) await new Promise((r) => setTimeout(r, 5)); return !!fn(); };   // …an event the product brings; the bound only ends a wait that fails
const quietly = async (fn) => { const o = [console.log, console.warn]; console.log = console.warn = () => { }; try { return await fn(); } finally { [console.log, console.warn] = o; } };

// ── THE WORLD: accounts A, B, C and one pool of the three, A its default
const CREDS = (id, out = false) => J({ claudeAiOauth: { accessToken: out ? '' : ['tok', id].join('-'), refreshToken: out ? '' : ['r', id].join('-'), expiresAt: out ? 0 : Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
let worlds = 0;
async function world({ AMC = AccountManager } = {}) {
  const dataDir = path.join(ROOT, 'w' + (++worlds), 'data'), id = {};
  fs.mkdirSync(dataDir, { recursive: true });
  const am = await quietly(() => new AMC({ dataDir }));
  const file = (t) => path.join(am.subDir(id[t]), '.credentials.json'), signs = (t, out = false) => fs.writeFileSync(file(t), CREDS(id[t], out), { mode: 0o600 });
  for (const t of ['A', 'B', 'C']) { id[t] = am.createSubscription({ name: 'acct-' + t }).id; signs(t); }
  id.P = am.createPool({ name: 'pool-made-up', backend: 'claude', members: [id.A, id.B, id.C] }).id; await quietly(() => am.setPoolTarget(id.P, id.A));
  const name = (x) => ['A', 'B', 'C'].find((k) => id[k] === x) || (x == null ? 'nobody' : String(x)), link = (sid) => (sid == null ? am._poolLinkDir(am.get(id.P)) : am.sessionPoolLinkPath(id.P, sid));
  const named = (p) => { try { return name(path.basename(lookLink(p))); } catch (e) { return e.code; } };
  const w = { am, id, name, link, dataDir, file, signs, on: (sid) => named(link(sid)),
    /** a start of conversation `sid` on the pool, its chooser wanting `wants` → its story */
    start: (sid, wants = 'B', more = {}) => { const x = { end: null, asks: 0 }; x.p = am.resolveForStart(id.P, 'claude', { sessionKey: sid, chooseMember: (p, how = {}) => { x.asks++; const m = typeof wants === 'function' ? wants(how, x.asks) : wants; return m && id[m]; }, ...more }).then((r) => { x.end = 'starts'; x.r = r; x.at = named(w.link(sid)); }, (e) => { x.end = e.code || e.message; x.e = e; }); return x; },
    hold: (p, of = held) => { const g = gate(); of.set(p, g); return Object.assign(() => { of.delete(p); g.open(); }, { met: () => !!g.met }); },   // `met`: something waits there now
    lands: (sid) => w.hold(link(sid), late) };   // → the word that lets the link of `sid` land
  await turns(4); renamed.length = 0;
  return w;
}

/** THE HUB'S OWN CHOOSER AND THE PERSON'S PRESSES over the accounts of `w`: the real pools' engine and the real account routes; A's reading and the others' well inside their plans */
const ENG = 'src/server/usage-pool-engine.js', hubOver = (w, { routes = 'src/server/account-usage-routes.js', engine = require(path.join(REPO, ENG)) } = {}) => {
  const at = path.join(w.dataDir, 'usage-cache'), sec = Math.floor(Date.now() / 1000), doors = {}, none = () => { }, sessions = new Map(), app = { locals: {}, get: none, put: none, use: none, delete: none, patch: none, post: (p, h) => { doors[p] = h; } };
  fs.mkdirSync(at, { recursive: true }); for (const t of ['A', 'B', 'C']) fs.writeFileSync(path.join(at, w.id[t] + '.json'), J({ fetchedAt: Date.now() - 60e3, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: sec + 7200 }, sevenDay: { utilization: 0.3, resetsAt: sec + 4 * 86400 } }));
  const was = [console.log, console.warn]; console.log = console.warn = none;
  try {
    const eng = engine.create({ app, rootDir: path.dirname(w.dataDir), USAGE_CACHE_DIR: at, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession: none, serverNotice: none, serverSetting: none, getAccounts: () => w.am,
      getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog: none }) }), getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents: none }), recordUsageAttribution: none, adapterRegistry: { get: () => null }, getQuotaProbe: () => null, getSessionMetaStore: () => null,
      getAutoResume: () => ({ armIfEnabled: none, noteFireOutcome: none, noteRecovered: none, noteNoPoolTarget: none, statusFor: () => null, enabledFor: () => false, armStamp: () => 1, fireNow: none, armedIds: () => [] }) });
    (typeof routes === 'string' ? require(path.join(REPO, routes)) : routes).create({ app, rootDir: path.dirname(w.dataDir), activeSessions: sessions, auth: {}, engine: eng, serverSetting: none, recordUsageAttribution: none, liveAccountIdSet: () => new Set(), getAccounts: () => w.am, getHosts: () => ({ list: () => [] }),
      getMounts: () => ({}), getTelemetry: () => ({}), getUsageHistory: () => ({}), getLoginExpiryWatch: () => null });
    w.am.updatePool(w.id.P, { auto: true, hot: true });
    return { eng, start: (sid) => w.start(sid, null, { chooseMember: (p, how = {}) => eng.poolChooserForModel(p, { model: null, hinted: true, forDefault: !!how.forDefault }) }),
      /** «Move every conversation here now» on member `t` → the answer's code */
      gather: (t) => { const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } }; doors['/api/accounts/pool/:id/gather']({ params: { id: w.id.P }, body: { memberId: w.id[t] }, headers: {}, query: {} }, res); return res.code; } };
  } finally { [console.log, console.warn] = was; }
};

console.log('① THE SAME CHOICE, AND NOT ONE OF ITS CALLS ON THE LOOP');
{
  const w = await world(), end = onTheLoop(w.dataDir), s = w.start('s1'); await s.p; const asked = end();
  ok(s.end === 'starts' && s.r.poolTarget === w.id.B && s.r.linkPath === w.link('s1') && s.at === 'B' && asked.length === 0, 'a pool of three: it starts on the member its chooser picked, its link names that member, and the loop asked the disk nothing', { end: s.end, at: s.at, asked });
  const endOld = onTheLoop(w.dataDir), was = await quietly(() => w.am.resolveForSpawn(w.id.P, 'claude', { sessionKey: 's2', chooseMember: () => w.id.B })), old = endOld();
  const plain = (r) => J({ ...r, linkPath: null, localEnv: Object.keys(r.localEnv) });
  ok(plain(was) === plain(s.r) && old.length >= 12 && ['symlinkSync', 'renameSync', 'utimesSync'].every((n) => old.some((x) => x.startsWith(n))), 'RED CONTROL (the same choice in one step): the same answer, its reads and its writes on the loop, and the count sees them', { n: old.length, old: old.slice(0, 6) });
  const again = await world({ AMC: amWith('{ keys: names, anew: true, waitMs: left() }', '{ keys: names, waitMs: left() }', 'looks-again-on-the-loop') }), endA = onTheLoop(again.dataDir), a = again.start('s1'); await a.p; const lookedAgain = endA();
  ok(a.end === 'starts' && lookedAgain.length > 0, 'RED (a look again that is not answered by the read made for this press): it asks the disk on the loop', lookedAgain.slice(0, 4));
  const once = await world({ AMC: amWith('{ keys: names, anew: true, waitMs: left() }', '{ keys: names(), anew: true, waitMs: left() }', 'named-once') }), endN = onTheLoop(once.dataDir), n = once.start('s1'); await n.p; const second = endN();
  ok(n.end === 'starts' && second.length > 0, 'RED (its files are named once, before any was read): what a reader asks only where its first file answered is asked on the loop', second.slice(0, 4));
}
{
  const w = await world(), end = onTheLoop(w.dataDir), one = await w.am.resolveForStart(w.id.A, 'claude'), none = await w.am.resolveForStart('subscription', 'claude'), asked = end();
  ok(one.id === w.id.A && one.localEnv && none === null && asked.length === 0, 'one account, and the machine\'s own login: nothing on the loop either', asked);
  const cx = w.am.createCodexSubscription({ name: 'cx-A' }).id, home = w.am._acctDir('codex', cx); fs.writeFileSync(path.join(home, 'auth.json'), J({ auth_mode: 'chatgpt', tokens: { access_token: 'a.b.c', id_token: 'a.b.c', refresh_token: 'r' } }));
  const pool = w.am.createPool({ name: 'cx-pool', backend: 'codex', members: [cx] }).id; await quietly(() => w.am.setPoolTarget(pool, cx));
  const end2 = onTheLoop(w.dataDir), c1 = await w.am.resolveForStart(cx, 'codex'), c2 = await w.am.resolveForStart(pool, 'codex'), asked2 = end2();
  ok(c1.id === cx && c2.id === pool && c2.onMember === cx && asked2.length === 0, 'a harness that keeps an account in a home of its own, an account and a pool of them', asked2);
  const gone = await w.am.resolveForStart('sub-nobody', 'claude').then(() => 'starts', (e) => e.message);
  ok(gone === 'unknown account: sub-nobody', 'and what the choice refuses it refuses in the same words', gone);
}

const machine = process.env.HOME; for (const n of ['.gitconfig', '.npmrc', '.profile']) fs.writeFileSync(path.join(machine, n), '');
const agy = async (AMC) => { const w = await world({ AMC }), { id, dir } = w.am.createHomeSubscription('antigravity', { name: 'ag-A' }); fs.writeFileSync(path.join(dir, AG.TOKEN_REL), 'made up'); fs.rmSync(path.join(dir, '.npmrc')); await turns(4); return { w, id, dir }; };
{
  // an account whose program keeps everything in a home of its own: that home is refreshed at each start, in thirty calls and more
  const farm = (d) => { try { return lookLink(path.join(d, '.npmrc')) === path.join(machine, '.npmrc'); } catch { return false; } };
  const a = await agy(AccountManager), end = onTheLoop(a.w.dataDir), endM = onTheLoop(machine), r = await a.w.am.resolveForStart(a.id, 'antigravity'), then = farm(a.dir), askedM = endM(), asked = end();
  ok(r.id === a.id && r.localEnv.HOME === a.dir && then && asked.length === 0 && askedM.length === 0, 'an account with a home of its own (Antigravity): the home is refreshed before the start goes on, and not one call of it on the loop', { asked: asked.slice(0, 6), askedM: askedM.slice(0, 6), then });
  const o = await agy(amWith("    if (aside && typeof c.spawnEnvBeside === 'function') { const x = c.spawnEnvBeside(dir); aside.home = () => x.home().finally(() => this._homeOfNobody(be, dir)); return x.env; }\n", '', 'home-on-the-loop')), endO = onTheLoop(o.w.dataDir), was = await o.w.am.resolveForStart(o.id, 'antigravity'), old = endO();
  ok(was.localEnv.HOME === o.dir && farm(o.dir) && old.length >= 20, 'RED CONTROL (the home made in the choice\'s own step): the same home, each call of it on the loop', { n: old.length });
  const h = await agy(AccountManager); h.w.am.startWaitMs = 60; const open = h.w.hold(path.join(h.dir, AG.ACCOUNT_MARK)), late = await h.w.am.resolveForStart(h.id, 'antigravity').then(() => 'starts', (e) => e.code); open(); await turns(60); await until(() => farm(h.dir));
  ok(late === 'accounts-wait' && farm(h.dir), 'the home\'s disk does not answer: refused by name at the bound, never started in a home half made; the home is whole when the disk answers', late);
}

console.log('② THE DISK IS READ FOR THIS PRESS');
{
  const w = await world(), open = w.hold(w.dataDir), s = w.start('s1', 'B'); await turns(10);
  const beat = await Promise.race([new Promise((r) => setTimeout(() => r('beats'), 0)), s.p.then(() => 'the start')]);
  ok(beat === 'beats' && s.end === null && s.asks === 0, 'while the disk does not answer the hub\'s loop goes on, and nothing was chosen', { beat, end: s.end });
  w.signs('B', true); open(); await quietly(() => s.p);
  ok(s.end === 'starts' && s.at === 'A', 'B signed out before the read came: the start is not on B, whatever the hub knew of it when it was pressed', { end: s.end, at: s.at });
}
{
  const w = await world(), h = hubOver(w), asks = async (sid) => { const end = onTheLoop(w.dataDir, /\bsealedOrdersFor\b/), s = h.start(sid);   // (the pools' first round behind a change of the pool hands the device its picture; on a slow machine it falls into this start)
    await quietly(() => s.p); return { end: s.end, at: s.at, asked: end() }; };
  await asks('s0');   // (the estimate reads what it learned once, at a hub's first question)
  const named = await asks('s1');
  ok(named.end === 'starts' && named.at === 'A' && named.asked.length === 0, 'the hub\'s own chooser: what it asks of the members, their sign-ins and their readings, is named by the pools\' engine and read ahead with the rest', named);
  w.am.setStartAsks(null); const unnamed = await asks('s2');
  ok(unnamed.end === 'starts' && unnamed.at === 'A' && new Set(unnamed.asked.filter((x) => x.includes('usage-cache'))).size >= 3, 'RED (nobody named them): the same choice, each member\'s reading asked of the disk in its own step', unnamed);
}

console.log('③ CHOICE, THEN LINK; A DEFAULT NOBODY CAN START ON FIRST');
{
  const w = await world(), open = w.lands('s1'), s = w.start('s1'); await until(() => s.asks); await turns(20);
  ok(s.end === null && s.asks === 1 && w.on('s1') === 'ENOENT', 'the choice is made and the link is on its way: the start waits', { end: s.end, on: w.on('s1') });
  open(); await s.p;
  ok(s.end === 'starts' && s.at === 'B', 'it goes on when the link stands on the disk', { end: s.end, at: s.at });
  const E = await world({ AMC: amWith('how = await inTime(this.moveLink(l.poolId, l.sessKey, l.member,', 'void inTime(this.moveLink(l.poolId, l.sessKey, l.member,', 'does-not-wait') }), openE = E.lands('s1'), e = E.start('s1'); await e.p;
  ok(e.end === 'starts' && e.at === 'ENOENT', 'RED (it does not wait for the landing): the start goes on with no link under it', { end: e.end, at: e.at }); openE(); await turns(10);
}
{
  const w = await world(); w.signs('A', true); renamed.length = 0;
  const s = w.start('s1', (how) => (how.forDefault ? 'C' : 'B')); await quietly(() => s.p); const laid = renamed.map((p) => (p === w.link(null) ? 'the default' : p === w.link('s1') ? 'its link' : null)).filter(Boolean);   // (the hub's own saves are renamed into place too)
  ok(s.end === 'starts' && s.at === 'B' && w.on(null) === 'C' && J(laid) === J(['the default', 'its link']), 'the pool\'s default is signed out: it is set first, then the choice is made on what the disk says by then, and its link is laid', { end: s.end, at: s.at, dflt: w.on(null), laid });
}
{
  // a pool whose default link is gone: the person is told which account VibeSpace chose, though the default was set before the choice that started it
  const told = async (AMC, step = false) => { const w = await world({ AMC }); fs.unlinkSync(w.link(null)); await turns(4); if (step) return quietly(() => w.name((w.am.resolveForSpawn(w.id.P, 'claude', { sessionKey: 's1', chooseMember: () => null }).hubChose || {}).id)); const s = w.start('s1', () => null); await quietly(() => s.p); return s.end === 'starts' ? w.name((s.r.hubChose || {}).id) : s.end; };
  const r = await told(AccountManager), was = await told(AccountManager, true), x = await told(amWith('first = first || aside.told;', '', 'says-nothing-of-it'));
  ok(r === was && r !== 'nobody' && x === 'nobody', 'the pool\'s default was gone: it is set, the start goes on, and its answer names the account the hub chose, as the choice in one step says it; RED (the first look\'s word is not kept): it says nothing', { r, was, x });
}

console.log('④ ASKED ONCE MORE BEHIND THE LINK');
const leaves = async (AMC, how) => {
  const w = await world({ AMC }), open = w.lands('s1'), s = w.start('s1', (h, n) => (n === 1 ? 'B' : 'C')); await until(() => open.met());   // its sign-in was read again by then, and the link is about to land
  await quietly(() => how(w)); open(); await quietly(() => s.p); await turns(4); return { end: s.end, at: s.at, asks: s.asks };
};
{
  const out = (w) => w.am.updatePool(w.id.P, { members: [w.id.A, w.id.C] }), removed = (w) => w.am.remove(w.id.B),
    asked = (w) => { w.am.get(w.id.B).reloginAsk = { at: Date.now() }; };   // another login was signed in at that account: the hub waits for a person's word (relogin)
  const r = await leaves(AccountManager, out);
  ok(r.end === 'starts' && r.at === 'C', 'the pool lists the member no more by the time its link landed: the choice is made again, and the start is on another', r);
  const x = await leaves(amWith("if (how === 'landed' && (!(l || aside.home) || this._startsStill(l || whoStarts(r.value)))) return says(r.value);", "if (how === 'landed') return says(r.value);", 'asks-no-more'), asked);
  ok(x.end === 'starts' && x.at === 'B', 'RED (nobody asks again): the conversation starts on an account that waits for a person\'s word', x);
  const g = await leaves(AccountManager, removed), q = await leaves(AccountManager, asked);
  ok(g.end === 'starts' && g.at === 'C' && q.end === 'starts' && q.at === 'C', 'the account was removed meanwhile, or another login was signed in there and a person is asked: the same', { g, q });
  const pressed = (w) => { w.am.going(w.id.B); };   // its removal is pressed: the row stands until that is on the disk
  const v = await leaves(AccountManager, pressed), vx = await leaves(amWith('a.reloginAsk || leavingHow(this, member) || this.held()', 'a.reloginAsk || this.held()', 'starts-on-one-that-leaves'), pressed);
  ok(v.end === 'starts' && v.at === 'C' && v.asks === 2, 'its removal was pressed meanwhile, and is not on the disk yet: nothing starts on it', v);
  ok(vx.end === 'starts' && vx.at === 'B', 'RED (what is on its way out is not asked again): the conversation starts on the account that is being removed', vx);
}
{
  // signed out in the step's own microtask: the choice has read it signed in, and the link's road reads it again before it writes
  const outBehind = (w) => queueMicrotask(() => w.signs('B', true));
  const w = await world(), s = w.start('s1', (h, n) => { if (n === 1) { outBehind(w); return 'B'; } return 'C'; }); await quietly(() => s.p);
  ok(s.end === 'starts' && s.at === 'C' && s.asks === 2, 'signed out between the choice and the link: the link is not made, the choice is made again', { end: s.end, at: s.at, asks: s.asks });
  const t = await world(), twice = t.start('s3', () => { t.signs('B'); outBehind(t); return 'B'; }); await quietly(() => twice.p); await turns(20);
  ok(twice.end === 'signed-out' && twice.asks === 2 && t.on('s3') === 'ENOENT', 'and twice is refused by name, with no link left', { end: twice.end, asks: twice.asks, on: t.on('s3') });
  const u = await world(), before = u.start('s4', () => { u.signs('B', true); return 'B'; }); await quietly(() => before.p);
  ok(before.end === 'starts' && before.at === 'A' && before.asks === 1, 'signed out while it is chosen: seen in the same step, the start is on the pool\'s default', { end: before.end, at: before.at, asks: before.asks });
}
{
  // «Move every conversation here now» while one is still starting: it is in no list yet, its link not on the disk; through the real route, with the hub's own chooser
  const moved = async (routes) => { const w = await world(), h = hubOver(w, { routes }), open = w.lands('s1'), s = h.start('s1'); await until(() => w.am.linkMoving(w.id.P, 's1')); const code = await quietly(() => h.gather('C')); open(); await quietly(() => s.p); return { code, end: s.end, at: s.at, dflt: w.on(null) }; };
  const RT = 'src/server/account-usage-routes.js', r = await moved(), x = await moved(MU.load(RT, anchored(fs.readFileSync(path.join(REPO, RT), 'utf8'), '    accounts.startsAskAgain?.();', '    ', 'forgets-who-starts'), 'forgets-who-starts'));
  ok(r.code === 200 && r.dflt === 'C' && r.end === 'starts' && r.at === 'C', 'every conversation was moved to one account while this one was starting: it starts on that one', r);
  ok(x.code === 200 && x.dflt === 'C' && x.end === 'starts' && x.at === 'A', 'RED (the press forgets who is still starting): it goes on, on the account the person had just moved everything off', x);
  const order = (w) => w.am.updatePool(w.id.P, { priority: [w.id.C, w.id.A, w.id.B] }), lapse = (w) => w.am.setServeState(w.id.B, { state: 'lapsed', since: Date.now(), lastFail: Date.now(), why: 'made up' });
  const o = await leaves(AccountManager, order), l = await leaves(AccountManager, lapse), y = await leaves(amWith('if (this._startHand !== hand) { last = err; continue; }', '', 'one-choice-for-good'), order);
  ok(o.end === 'starts' && o.at === 'C' && o.asks === 2 && l.end === 'starts' && l.at === 'C' && l.asks === 2, 'the pool\'s settings were changed meanwhile, or the member\'s subscription lapsed: chosen again, on the pool as it is by then', { o, l });
  ok(y.end === 'starts' && y.at === 'B' && y.asks === 1, 'RED (the first choice stands): it starts on what the pool was', y);
}
{
  // an account removed while its home was being made: refused, and the walk that lays the wiped folder again leaves nothing
  const gone = async (AMC) => { const { w, id, dir } = await agy(AMC), open = w.hold(path.join(dir, AG.ACCOUNT_MARK)); let end = null; const p = w.am.resolveForStart(id, 'antigravity').then(() => 'starts', (e) => e.message).then((v) => { end = v; }); await turns(60); const waits = end === null; await quietly(() => w.am.remove(id)); const wiped = !fs.existsSync(dir); open(); await quietly(() => p); await turns(20); return { waits, wiped, end, stands: fs.existsSync(dir) }; };
  const r = await gone(AccountManager), x = await gone(amWith('x.home().finally(() => this._homeOfNobody(be, dir))', 'x.home()', 'lays-it-again'));
  ok(r.waits && r.wiped && /^unknown account/.test(r.end) && !r.stands, 'an account with a home of its own was removed while that home was refreshed: nothing starts, and its folder is gone', r);
  ok(x.wiped && x.stands, 'RED (nobody looks behind the walk): the folder of an account that is no more stands again', x);
}

console.log('⑤ A DISK THAT DOES NOT ANSWER');
const KEEP = setInterval(() => { }, 1000);   // the bound of a read ahead holds no process up; here nothing else is on its way
{
  // the link's road reads the sign-in once more, in a bound of its own (seconds): late there is not signed out
  const late = async (AMC) => { const w = await world({ AMC }), own = w.am._signedInNow.bind(w.am), how = []; w.am._signedInNow = async (id, o = {}) => { how.push(!!o.urgent); if (how.length === 1) throw Object.assign(new Error('made up'), { code: 'timeout' }); return own(id, o); }; const s = w.start('s1'); await quietly(() => s.p); return { end: s.end, at: s.at, how }; };
  const r = await late(AccountManager), x = await late(amWith("SLOW_WORDS = new Set(['timeout', 'ETIMEDOUT', 'ENOTREAD', 'path-hung', 'path-trying', 'no-worker', 'no-idle-worker'])", 'SLOW_WORDS = new Set([])', 'late-is-an-end'));
  ok(r.end === 'starts' && r.at === 'B' && J(r.how) === J([true, true]), 'the sign-in did not come in time for the link: it is asked again while there is time, before what nobody waits for, and the start goes on', r);
  ok(x.end === 'timeout', 'RED (late is an end): refused with a word that reads as a sign-in that failed', x);
}
{
  // …THROUGH THE HUB'S REAL FILE DOOR (主开发 r18577 B1): it gives a call five seconds, and a path that did not answer once is refused at once from then on, for half a minute and longer. A start's own read
  // stands behind neither: `gone`: the pool's default is gone too, so the start sets that first, onto the same account
  const remembered = async (AMC, gone = false) => {
    const w = await world({ AMC }); await w.am.readSignInAgain(w.id.B); const door = w.am._ownDoor; await door._noteHung({ path: w.file('B') }, 'stat', 5000); if (gone) { fs.unlinkSync(w.link(null)); await turns(4); }
    const says = await door.call('stat', { path: w.file('B') }, { timeoutMs: 5000 }).then(() => 'answers', (e) => e.code); w.am.startWaitMs = 1200; const s = w.start('s1', gone ? (how) => (how.forDefault ? 'B' : null) : 'B'); await quietly(() => s.p); return { says, end: s.end, at: gone ? w.on(null) : s.at };
  };
  const byDoor = ['if (urgent) { const own', 'if (false) { const own'], r = await remembered(AccountManager), g = await remembered(AccountManager, true), x = await remembered(amWith(...byDoor, 'by-the-door')), y = await remembered(amWith("why: 'pool-target', start: true,", "why: 'pool-target',", 'the-default-by-the-door'), true);
  ok(r.says === 'path-hung' && r.end === 'starts' && r.at === 'B', 'the file door refuses the account\'s sign-in, for it hung once and answers again by now: a start on that account goes on', r);
  ok(g.says === 'path-hung' && g.end === 'starts' && g.at === 'B', '…also where the pool\'s default is gone and is set first', g);
  ok(x.end === 'accounts-wait' && y.end === 'accounts-wait', 'RED (read by that door, the conversation\'s link or the default\'s): on a disk that answers it is refused until the door forgets', { x, y });
  // …and its own read takes the time it takes: the sign-in answers late, after the choice was made, and is waited for, not chosen again
  const slowly = async () => { const w = await world(); let open = null; const s = w.start('s1', () => { if (!open) open = w.hold(w.file('B')); return 'B'; }); await until(() => open && open.met()); await turns(60); const waits = s.end === null; open(); await quietly(() => s.p); return { waits, end: s.end, at: s.at, asks: s.asks }; };
  const l = await slowly(); ok(l.waits && l.end === 'starts' && l.at === 'B' && l.asks === 1, 'the sign-in answers late for the link: it is waited for, and the choice stands', l);
}
/** the disk refuses the sign-in of `t` in its own word, to the look the link's road makes alone: the first `n` of them */
const refusesLook = (w, t, code, n = 99) => { const own = w.am._signedInNow.bind(w.am); w.am._signedInNow = async (...a) => { if (n-- > 0) refused.set(w.file(t), code); try { return await own(...a); } finally { refused.delete(w.file(t)); } }; };
const HEARD = 'if (own.value.unread) throw notRead(own.value.unread); ';
{
  // A DISK THAT REFUSES THE SIGN-IN IN ITS OWN WORD (主开发 r18701 B2): the harness's parse says «not signed in» of that too; it is no signed-out account
  const looks = async (AMC, code, n) => { const w = await world({ AMC }); refusesLook(w, 'B', code, n); const s = w.start('s1'); await quietly(() => s.p); await turns(20); return { end: s.end, at: s.at, asks: s.asks, words: s.e && s.e.message, on: w.on('s1') }; };
  const once = await looks(AccountManager, 'EIO', 1), r = await looks(AccountManager, 'EIO'), x = await looks(amWith(HEARD, '', 'refused-is-signed-out'), 'EIO');
  ok(once.end === 'starts' && once.at === 'B' && once.asks === 2, 'the disk refuses the sign-in once, behind the choice: the choice is made again on what it says by then', once);
  ok(r.end === 'EIO' && r.asks === 2 && r.words === 'the sign-in of acct-B could not be read (EIO)' && r.on === 'ENOENT', 'and twice: refused in the disk\'s own word, no link left', r);
  ok(x.end === 'signed-out' && /not logged in/.test(x.words), 'RED (the parse\'s answer alone): a healthy account is told as signed out', x);
  const y = await looks(amWith(' && !e.signInUnread, pause', ', pause', 'once-is-an-end'), 'EIO', 1); ok(y.end === 'EIO' && y.asks === 1, 'RED (the first refusal ends it): a start is refused over one read', y);
  const t = await looks(AccountManager, 'ETIMEDOUT', 3), tx = await looks(amWith("'ETIMEDOUT', ", '', 'given-up-is-no-slowness'), 'ETIMEDOUT', 3);
  ok(t.end === 'starts' && t.at === 'B' && tx.end === 'ETIMEDOUT', 'a storage that gives a read up is a slow one: asked again while there is time; RED (not one of the words of slowness): refused', { t, tx });
}
{
  // NAMING A START'S FILES WRITES DOWN NOTHING (主开发 r18577 B2): the file's time has been read, its text has not; `got` as a round has it by then
  const RR = require(path.join(REPO, 'src/run-reads.js')), names = async (engine) => { const w = await world(), { eng } = hubOver(w, { engine }), f = w.file('B'), st = fs.statSync(f), got = new Map([['stat\0' + path.resolve(f), { val: { mtimeMs: st.mtimeMs, size: st.size, isFile: () => true } }]]); const asks = RR.wouldAsk(() => eng.memberLoginState(w.id.B), got); await turns(4); const s = quietly(() => eng.memberLoginState(w.id.B)); return { asks: asks.map((k) => k.split('\0')[0]).sort().join(), then: (await s).state, usable: (await s).usable }; };
  const engText = fs.readFileSync(path.join(REPO, ENG), 'utf8'), r = await names(), x = await names(MU.load(ENG, anchored(engText, "  if (RR.naming()) return st;   // B-04b2", '  // B-04b2', 'a naming keeps what it made'), 'a-naming-keeps'));
  ok(/stat/.test(r.asks) && r.asks !== 'stat' && r.usable === true, 'the files of a start are named while the sign-in\'s time is known and its text is not: the text is named, and whoever asks next reads that the account is signed in', r);
  ok(x.usable === false, 'RED (what the naming made of it is kept): a healthy account stands as «unreadable» until its file changes', x);
}
{
  // a round of the hub's own waits for a disk that does not answer: a start's files are read beside it
  const RR = require(path.join(REPO, 'src/run-reads.js')), beside = async (AMC) => { const w = await world({ AMC }), stuck = path.join(ROOT, 'w' + worlds, 'stuck.json'); fs.writeFileSync(stuck, '{}'); const open = w.hold(stuck), round = RR.lane('a made-up round', { log: () => { } }).ahead(() => 1, { texts: [stuck], waitMs: 5000 }); await turns(4); w.am.startWaitMs = 300; const s = w.start('s1'); await quietly(() => s.p); open(); await round; return s.end; };
  const r = await beside(AccountManager), x = await beside(amWith(', places: 3 });', ' });', 'one-line-for-all'));
  ok(r === 'starts' && x === 'accounts-wait', 'a round of the hub\'s own waits for its files: a start does not stand behind it; RED (one line for all): it is refused for somebody else\'s disk', { r, x });
}
const never = async (AMC, at) => {
  const w = await world({ AMC }); w.am.startWaitMs = 60; const open = at(w), s = w.start('s1'); await quietly(() => s.p); const then = { end: s.end, on: w.on('s1'), boundMs: s.e && s.e.boundMs };
  open(); await turns(60); await until(() => !w.am.linkMoving(w.id.P, 's1')); await turns(20); return { ...then, later: w.on('s1'), beside: (() => { try { return fs.readdirSync(path.dirname(w.link('s1'))).length; } catch { return 0; } })() };
};
{
  const r = await never(AccountManager, (w) => w.hold(w.dataDir));
  ok(r.end === 'accounts-wait' && r.boundMs === 60 && r.on === 'ENOENT' && r.later === 'ENOENT', 'its files do not come: refused by name at the bound, nothing chosen, no link', r);
  const l = await never(AccountManager, (w) => w.lands('s1'));
  ok(l.end === 'accounts-wait' && l.later === 'ENOENT' && l.beside === 0, 'its link does not land: refused the same way, and when the disk answers after all the link is taken away again', l);
  const x = await never(amWith('catch (e) { takeBack(); throw e; }', 'catch (e) { throw e; }', 'leaves-its-link'), (w) => w.lands('s1'));
  ok(x.end === 'accounts-wait' && x.later === 'B', 'RED (nobody takes it back): a link stands for a conversation that never was', x);
}

console.log('⑥ THE WHOLE CREATE');
const W = firstRecordWorld('start-choice-create');
const linksOf = (w) => { try { return fs.readdirSync(w.am.poolLinksDir(w.id.P)); } catch { return []; } };
/** a create on the pool of `w`, through the real create over the real record door; at the program's start: is the link there, and the record */
const creates = async (w, { WSC = W.WS, data = {}, refuses = null } = {}) => {
  const h = W.hubOf(), order = []; if (refuses) h.put('refuses', refuses);
  landed = (p) => { if (path.dirname(p) === w.am.poolLinksDir(w.id.P)) order.push(`link, ${h.names().length ? 'its record stands' : 'no record yet'}`); };
  const end = onTheLoop(w.dataDir), x = await quietly(() => W.create(h, { accountId: w.id.P, ...data }, { ws: WSC, accounts: w.am, spawn: () => { order.push('program'); return { pid: noProcessPid(4646), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } }));
  const asked = end(); landed = null; await turns(20); return { h, x, order, asked, links: linksOf(w) };
};
{
  const w = await world(), r = await creates(w);
  ok(!r.x.error && J(r.order) === J(['link, no record yet', 'program']) && r.h.starts.length === 1 && !!r.h.starts[0].record && r.links.length === 1, 'the link stands before the record is written, and the program is started once, behind both', { error: r.x.error, threw: r.x.threw, order: r.order, links: r.links });
  console.log(`  · read: a whole create asks the accounts' disk on the loop ${r.asked.length} times${r.asked.length ? ': ' + [...new Set(r.asked)].slice(0, 8).join(' · ') : ''}`);
  ok(r.asked.length === 0, 'and from the press to the program the accounts\' disk is asked nothing on the loop', [...new Set(r.asked)]);
}
{
  const w = await world(), r = await creates(w, { refuses: 'EIO' }); await until(() => !linksOf(w).length); const left = linksOf(w);
  ok(r.x.error && r.x.error.code === 'record-not-saved' && J(r.order) === J(['link, no record yet']) && r.h.starts.length === 0 && r.h.names().length === 0 && left.length === 0, 'refused behind its link, its record did not land: nothing runs, no record and no link is left', { error: r.x.error && r.x.error.code, order: r.order, left });
  const src = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8'), K = MU.load('src/ws-create.js', anchored(src, ' try { held.linkBack?.(); } catch { }', '', 'keeps-its-link'), 'keeps-its-link');
  const v = await world(), k = await creates(v, { WSC: K, refuses: 'EIO' }); await turns(40);
  ok(k.x.error && linksOf(v).length === 1, 'RED (the create takes nothing back): the link of a conversation that never was stands', { links: k.links });
}
{
  // a restart nobody pressed asks first whether the account picked for the conversation can start one
  const conv = '0badcafe-0000-4000-8000-00000000000a', its = path.join(process.env.HOME, '.claude', 'projects', '-made-up-restarted'); fs.mkdirSync(its, { recursive: true }); fs.writeFileSync(path.join(its, conv + '.jsonl'), '');
  const src = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  const again = (w, t) => ({ data: { resume: true, resumeId: conv, restartOf: { run: 'sess-ended-1', states: [], alone: true }, savedPicks: { account: w.id[t] } } });
  const w = await world(), c = await creates(w, again(w, 'C')), v = await world(); v.signs('C', true); const o = await creates(v, again(v, 'C'));
  ok(!c.x.error && c.h.starts.length === 1 && c.h.starts[0].record.accountId === w.id.C && c.asked.length === 0, 'a restart nobody pressed: the account picked for the conversation can start one, it is on that one, and none of it was asked on the loop', { error: c.x.error, on: c.h.starts[0] && c.h.starts[0].record && w.name(c.h.starts[0].record.accountId), asked: [...new Set(c.asked)] });
  ok(!o.x.error && o.h.starts.length === 1 && o.h.starts[0].record.accountId === v.id.P, 'signed out by now: the pool it ran on stands', { error: o.x.error, on: o.h.starts[0] && o.h.starts[0].record && v.name(o.h.starts[0].record.accountId) });
  const K = MU.load('src/ws-create.js', anchored(src, 'picked.length ? await accounts.besideTheLoop(picked, backend, carryOn) : carryOn()', 'carryOn()', 'asks-on-the-loop'), 'asks-on-the-loop'), u = await world(), k = await creates(u, { ...again(u, 'C'), WSC: K });
  ok(!k.x.error && k.asked.length > 0, 'RED (it is asked in one step, as before): the same start, that account\'s sign-in read on the loop', [...new Set(k.asked)].slice(0, 4));
}
{
  const w = await world(); w.am.startWaitMs = 60; const open = w.hold(w.dataDir), r = await creates(w); open(); await turns(20);
  ok(r.x.error && r.x.error.code === 'accounts-wait' && r.x.error.i18n && r.x.error.reqId === 'r1' && r.h.starts.length === 0 && r.h.names().length === 0 && r.links.length === 0, 'the accounts\' disk does not answer: the press is answered by name, nothing started, no record, no link', { error: r.x.error, starts: r.h.starts.length });
}

{
  // …and where it refuses the sign-in in its own word: the window is not told to log in again
  const src = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8'), LINE = src.split('\n').find((l) => l.includes('if (e && e.signInUnread) {')) + '\n';
  const says = async (WSC) => { const w = await world(); refusesLook(w, 'A', 'EIO'); const r = await creates(w, WSC ? { WSC } : {}); return { words: r.x.error && r.x.error.message, reqId: r.x.error && r.x.error.reqId, starts: r.h.starts.length, links: r.links.length }; };
  const r = await says(null), x = await says(MU.load('src/ws-create.js', anchored(src, LINE, '', 'says-log-in-again'), 'says-log-in-again'));
  ok(r.words === 'Account error: the sign-in of acct-A could not be read (EIO) — start it again in a moment, or pick another account.' && r.reqId === 'r1' && r.starts === 0 && r.links === 0, 'the disk refuses the account\'s sign-in: the press is told that, and what to do; nothing started, no link', r);
  ok(/log it in again/.test(x.words), 'RED (the words of every other refusal): the person is sent to log in to an account that is signed in', x);
}
{
  // THE WINDOW'S OWN LINE (three seconds of waiting are thirty milliseconds here): the page is told what is waited for, and when it is over
  const src = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8'), waits = async (WSC) => {
    const w = await world(), h = W.hubOf(), open = w.hold(w.dataDir), heard = () => h.sent.filter((m) => m.type === 'create-waiting' && m.what === 'account');
    const p = quietly(() => W.create(h, { accountId: w.id.P }, { ws: WSC, accounts: w.am, spawn: () => ({ pid: noProcessPid(4646), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }) }));
    if (WSC === W.WS) await until(() => heard().length); else await new Promise((r) => setTimeout(r, 200)); const then = { frames: heard().map((m) => ({ ms: m.ms, reqId: m.reqId, done: !!m.done })), starts: h.starts.length }; open(); const x = await p; await turns(20);
    return { ...then, over: heard().filter((m) => m.done).length, after: h.starts.length, error: x.error, words: x.words };
  };
  W.QUICK.set(3000, 30);
  const r = await waits(W.WS), x = await waits(MU.load('src/ws-create.js', anchored(src, 'const sayAt = setTimeout(() => { told = true; say({ ms: accounts.startWaitMs - 3000 }); }, 3000);', 'const sayAt = null;', 'waits-unsaid'), 'waits-unsaid')); W.QUICK.delete(3000);
  ok(J(r.frames) === J([{ ms: 27000, reqId: 'r1', done: false }]) && r.starts === 0 && r.over === 1 && r.after === 1 && !r.error, 'the accounts\' disk is slow: after three seconds the window hears that its account is asked for and how long that may take; it is over when the disk answers, and the start comes once', r);
  ok(x.frames.length === 0 && x.after === 1, 'RED (nobody says it): the window stands there with no word', x);
}

console.log('⑦ WHICH MACHINE HOLDS A CONVERSATION THAT IS NAMED WITHOUT ONE');
{
  const HOME = path.join(process.env.HOME, '.claude', 'projects'), CL = 'src/harnesses/claude.js', here = require(path.join(REPO, CL)), CWD = '/made/up/work';
  for (let i = 0; i < 30; i++) fs.mkdirSync(path.join(HOME, '-made-up-' + i), { recursive: true });
  fs.mkdirSync(path.join(HOME, '-made-up-work')); fs.writeFileSync(path.join(HOME, '-made-up-work', 'conv-own.jsonl'), ''); fs.writeFileSync(path.join(HOME, '-made-up-7', 'conv-moved.jsonl'), '');
  const HOSTS = { get: () => null, held: () => false, unreadWords: () => '', conversationOwner: () => null }, look = async (id, { harness = here, ...more } = {}) => { const end = onTheLoop(HOME), v = await W.WS.homeOf(id, { harness, hosts: HOSTS, cwd: CWD, ...more }); return { here: !v.unsure && !v.owners.length, refused: v.refused && v.refused.code, asked: end().length }; };
  const reads = { access: 0, readdir: 0 }, was = {}; for (const n of Object.keys(reads)) { was[n] = fs.promises[n]; fs.promises[n] = function (p, ...a) { if (String(p).startsWith(HOME)) reads[n]++; return was[n].call(this, p, ...a); }; }
  const own = await look('conv-own'), first = { ...reads }, moved = await look('conv-moved'), none = await look('conv-none'); Object.assign(fs.promises, was);
  ok(own.here && own.asked === 0 && J(first) === J({ access: 1, readdir: 0 }), 'one that is where it was started: said by one look, off the loop', { own, first });
  ok(moved.here && moved.asked === 0 && !none.here && none.refused === null && none.asked === 0, 'one that moved to another folder is found there, one of no folder is not here; the loop asks the disk nothing', { moved, none });
  const src = fs.readFileSync(path.join(REPO, CL), 'utf8'), a = src.indexOf('    isLocalConversation: async'), z = src.indexOf('\n    },\n', a) + 8, OLD = MU.load(CL, anchored(src, src.slice(a, z), `    isLocalConversation: (id) => { const d0 = path.join(os.homedir(), '.claude', 'projects'); return fs.readdirSync(d0).some((d) => fs.existsSync(path.join(d0, d, id + '.jsonl'))); },\n`, 'walks-on-the-loop'), 'walks-on-the-loop');
  const old = await look('conv-none', { harness: OLD });
  ok(old.asked >= 30, 'RED (the walk in one step): each folder is a call on the loop', old);
  const g = gate(); held.set(HOME, g); const late = await look('conv-own', { waitMs: 60 }); held.delete(HOME); g.open();
  ok(late.refused === 'home-wait', 'a disk that does not answer: refused by name at the bound, never started here by a guess', late);
}
W.W.stop(); clearInterval(W.KEEP); clearInterval(KEEP);
report();
