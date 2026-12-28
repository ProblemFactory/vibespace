// The world of the two suites of a pool's decision on what the hub keeps and of a move that lands later (row B-f8f8, lane hub-loop-stalls): test-pass-known and test-pass-late.
// A conversation on a pool of two (`talk`) or three (`three`), the hub's three keepers awake (looks-world.mjs), and the disk in the leg's hand: a link's rename, and the time a
// sign-in file is given behind it, wait for a gate or are refused. Every account, sign-in, link and reading is made up.
import { anchored } from '../scratch.mjs';
import { REPO, sleep, until, quietly, diskBack } from './payer-world.mjs';
import { diskAnswered } from './disk-answers.mjs';
import { awake, engineOf, ENGINE, engText, sec } from './looks-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), J = JSON.stringify;
const engineWith = (from, to, tag) => engineOf(anchored(engText, from, to, tag), tag.replace(/\W+/g, '-'));

// ── THE DISK: a move's rename onto a link of a scene waits in the leg's hand, or is refused
const rename = fs.promises.rename, disk = { hold: new Map(), fail: new Set(), out: new Set() };
const utimes = fs.promises.utimes, times = new Map();   // …and the time the new account's sign-in file is given behind it
fs.promises.utimes = async function (p, ...a) { const g = times.get(String(p)); if (g) { g.met = true; await g.p; } return utimes.call(this, p, ...a); };
fs.promises.rename = async function (from, to, ...a) {
  const p = String(to); if (disk.hold.has(p)) { disk.out.add(p); await disk.hold.get(p).p; disk.out.delete(p); }
  if (disk.fail.has(p)) throw Object.assign(new Error('a placed refusal'), { code: 'EIO' });
  return rename.call(this, from, to, ...a);
};
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };

// ── WHAT A MET LIMIT STILL ASKS ITS DISK ON THE LOOP: the reading's own writer looks at the file it writes over (that road leaves the loop with unit U2). Not counted at all: a module's first
// load, an account's window file (read once, then kept in memory) and the learned rates (once in ten minutes an account)
const WRITERS = /^at [^(]*\(src\/(?:usage-cache-write|rate-limit-capture)\.js/, UNCOUNTED = /^realpathSync \S+\.js$|^\w+ \.window-|^\w+ rates\.json$/;
const split = (...looks) => { const o = { left: [], writer: [] }; for (const x of looks) x.asked.forEach((a, i) => { if (!UNCOUNTED.test(a)) (WRITERS.test(x.where[i]) ? o.writer : o.left).push(`${a} ← ${x.where[i]}`); }); return o; };
const told = (word, list) => { if (list.length) console.log(`    ${word}:\n` + list.map((l) => '      ' + l).join('\n')); };   // in full: a leg's own facts are cut short

// ── THE CONVERSATION of the world: its own link names B; A is well inside its plan
/** the vendor refuses a request: B's five hours are spent */
const WALL = () => ({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', resetsAt: sec() + 7200, resets_at: sec() + 7200, overageStatus: 'rejected', isUsingOverage: false } });
async function talk({ E = ENGINE, more = {} } = {}) {
  const booked = [], sc = await awake({ E, more }), { am, eng, s, sid, P, id, own } = sc;
  const w = { ...sc, booked,
    /** a turn runs: its request went out a moment ago */
    begins: async () => { s._isStreaming = true; s._turnState = 'running'; s._turnStartedAt = s._lastRequestOutAt = Date.now(); await sleep(3); },
    meets: () => quietly(() => eng.recordRateLimitEvent(s, WALL())),
    over: () => { s._isStreaming = false; s._turnState = 'idle'; },
    /** B's reading says its five hours are spent, and the hub has read it: the next pass leaves B */
    spent: async () => { const f = path.join(sc.cacheDir, id.B + '.json'), v = JSON.parse(fs.readFileSync(f, 'utf8')); v.fiveHour.utilization = 1; v.fetchedAt = Date.now(); fs.writeFileSync(f, J(v)); await eng.usageFolder.refresh(); await sleep(3); },
    /** …and stops: the pass of its end */
    stops: () => { w.over(); return quietly(() => eng.maybePoolAutoSwitch(s, { stop: true })); },
    hold: () => { const g = gate(); disk.hold.set(own, g); return () => { disk.hold.delete(own); g.open(); }; },
    asked: () => until(() => disk.out.has(own)),
    landed: async () => { await until(() => !am.linkMoving(P, sid)); await sleep(3); },
    on: () => sc.name(path.basename(fs.readlinkSync(own))),
    rows: () => am.slotTransitions.all().filter((r) => r.sessionId === sid && r.why !== 'spawn').map((r) => `${sc.name(r.from)}>${sc.name(r.to)} ${r.why}`),
    says: () => ({ on: w.on(), rows: w.rows().join(), told: sc.notices.length }),
  };
  return w;
}

// ── THREE ACCOUNTS: C beside A and B, as well inside its plan as A; an armed conversation, whose continues are written down (`fired`: the account its link names then)
async function three({ E = ENGINE, hot = true, more = {} } = {}) {
  const fired = [], at = { w: null }, ar = { armIfEnabled: () => true, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, armStamp: () => 1, fireNow: (id) => { fired.push(at.w.where(id)); return true; } };
  const w = await talk({ E, more: { getAutoResume: () => ar, offerTiming: { paceMs: 1, gateWaitMs: 50, pollMs: 2 }, ...more } }), C = w.am.createSubscription({ name: 'acct-c' }).id; at.w = w;
  for (const f of ['.credentials.json']) fs.writeFileSync(path.join(w.am.subDir(C), f), fs.readFileSync(path.join(w.am.subDir(w.id.A), f), 'utf8').replaceAll(w.id.A, C), { mode: 0o600 });
  fs.writeFileSync(path.join(w.cacheDir, C + '.json'), fs.readFileSync(path.join(w.cacheDir, w.id.A + '.json'))); w.am.updatePool(w.P, { members: [w.id.A, w.id.B, C], hot });
  w.am.displayRefresh(C); await w.am.displaySettled(); await w.eng.usageFolder.refresh(); await sleep(3);
  const nm = (x) => (x === C ? 'C' : w.name(x)), on = (l) => nm(path.basename(fs.readlinkSync(l))), dflt = w.am._poolLinkDir(w.am.get(w.P));
  return Object.assign(w, { C, nm, fired, on: () => on(w.own), dflt: () => on(dflt), where: (id) => { try { return on(w.am.sessionPoolLinkPath(w.P, id)); } catch { return on(dflt); } }, all: { A: w.id.A, B: w.id.B, C }, rows: () => w.am.slotTransitions.all().filter((r) => r.sessionId === w.sid && r.why !== 'spawn').map((r) => `${nm(r.from)}>${nm(r.to)} ${r.why}`),
    goes: () => nm(w.am.linkGoesTo(w.P, w.sid)), quiet3: () => quiet(w) });
}
/** the moves have landed, and the rounds behind them, the default's too */
const quiet = async (w) => { await w.landed(); await w.eng._poolRoundsSettled(); await sleep(3); await w.landed(); await until(() => !w.am.linkMoving(w.P)); await sleep(3); };
/** ALL OF IT HAS COME TO REST: the moves, the rounds, the disk's answers, and the queue of the continues, each by its own word: what has not come by then does not come. The same end for the product and for a copy that is wrong */
const rest = async (w) => { for (let i = 0; i < 2; i++) { await quiet(w); await diskAnswered(); await until(() => w.eng._offerIdle()); } };
/** THE PERSON'S DOORS: the real account routes over the world's engine and accounts, asked by the person's own page. → the answer as it stands: { code, body (null: not there yet), done } */
const ROUTES = 'src/server/account-usage-routes.js';
function doorsOf(w, mod = require(path.join(REPO, ROUTES))) {
  const at = {}, on = (verb) => (p, ...h) => { at[`${verb} ${p}`] = h.at(-1); }, none = () => undefined, app = { locals: {}, use: none, get: on('GET'), post: on('POST'), put: on('PUT'), patch: on('PATCH'), delete: on('DELETE') };
  quietly(() => mod.create({ app, rootDir: w.root, activeSessions: w.sessions, auth: {}, engine: w.eng, serverSetting: none, recordUsageAttribution: none, liveAccountIdSet: () => new Set(), getAccounts: () => w.am, getHosts: () => ({ list: () => [] }), getMounts: () => ({}), getTelemetry: () => ({}), getUsageHistory: () => ({}), getLoginExpiryWatch: () => null }));
  const ask = (door, params, body) => { const a = { code: 200, body: null }; a.done = new Promise((go) => {
    const res = { status(c) { a.code = c; return res; }, json(b) { a.body = b; go(a); return res; } }, [method, url] = door.split(' ');
    setImmediate(() => { try { Promise.resolve(quietly(() => at[door]({ method, url, params, body, query: {}, headers: { 'sec-fetch-site': 'same-origin' } }, res))).catch((e) => { a.code = 'threw ' + (e && (e.code || e.message)); go(a); }); } catch (e) { a.code = 'threw ' + (e && (e.code || e.message)); go(a); } });   // a run of its own: a press is one of the request it came in
  }); return a; };
  return { save: (body) => ask('PATCH /api/accounts/pool/:id', { id: w.P }, body), pin: (sessionId, memberId) => ask('POST /api/accounts/:poolId/pin', { poolId: w.P }, { sessionId, memberId }) };
}
/** …B met at its limit, the turn over, and the move to the one the pass chose is at its rename */
async function leaving(E, hot = true, more = {}) { const w = await three({ E, hot, more }), open = w.hold(); await w.begins(); w.meets(); w.stops(); await w.asked(); const to = w.goes(); return { w, open, to, other: to === 'A' ? 'C' : 'A' }; }

/** …the disk as it was */
const passDiskBack = () => { fs.promises.rename = rename; fs.promises.utimes = utimes; diskBack(); };
export { engineWith, disk, times, gate, WALL, split, told, talk, three, leaving, rest, ROUTES, doorsOf, passDiskBack };
