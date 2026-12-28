// scripts/lib/looks-world.mjs — THE ONE WORLD of test-spend-looks, test-spend-looks-turns and test-spend-looks-kept (B-54e3 c3a, lane hub-loop-stalls: one suite read 12.9 s
// by itself and is two now): the first suite's own lines, moved word for word — a conversation whose link, sign-ins and readings the hub's keepers have read,
// `quiet`: what a keeper answers instead; the guard over that scene's own facts, its keepers and its timers in the leg's hand; the copies of the guard and the
// engine; the disk's calls counted; a pool that restarts its conversations. Over the world of the who-pays suites (payer-world.mjs). Each suite has its own check,
// and puts the disk back at its end (`diskBack`).
import { anchored } from '../scratch.mjs';
import { mutantCopies } from '../mutant-copy.mjs';
import { askedCopy } from './ledger-asked.mjs';   // B-574d (r16329): a red copy's guard was asked once already too
import { REPO, read, sleep, until, GUARD, ENG, quietly, scene, guardOf } from './payer-world.mjs';
import { mkRoad, page, target } from '../pool-never-bill-world.mjs';   // the restarts' own: the hub's road, a page that has it open
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const KP = require(path.join(REPO, 'src/known-picture.js')), RR = require(path.join(REPO, 'src/run-reads.js')), BEAT = require(path.join(REPO, 'src/server/pool-links-beat.js'));
const MU = mutantCopies('spend-looks', REPO), engText = read(ENG), GUARD_REL = 'src/server/spend-guard.js', AR_REL = 'src/server/auto-resume.js';
const CONTINUE_KEPT = "lift === 'ledger-unwritten' || picture ? armed.get(id) : null";
const guardWith = (from, to, tag) => askedCopy(MU.load(GUARD_REL, anchored(read(GUARD_REL), from, to, tag), tag.replace(/\W+/g, '-')));
/** the engine, or a copy of it, that tells the facts its own guard is handed */
const engineOf = (src, tag) => MU.load(ENG, anchored(src, '    noMemberOf: noMemberNow, sessionBillingMember, wallKeyFor', '    payerAnswers, creditAsk, poolWaitsNow, readRawReading, readPictureAgain, noMemberOf: noMemberNow, sessionBillingMember, wallKeyFor', 'the engine\'s export list'), tag);
const ENGINE = engineOf(engText, 'facts');

/** every call of the runtime that asks a disk on the loop while `fn` runs */
const ASKS = ['readFileSync', 'readlinkSync', 'statSync', 'lstatSync', 'openSync', 'readdirSync', 'existsSync', 'realpathSync', 'accessSync', 'readSync', 'fstatSync'];
/** the product's own lines behind an ask of the disk */
const behind = () => String(new Error().stack).split('\n').filter((l) => /\/src\/|\.cjs:\d/.test(l) && !/run-reads|safe-fs/.test(l)).slice(0, 7).map((l) => l.trim().replace(/\(.*\/src\//, '(src/').replace(/\(\/.*\/(?=[^/]+\.cjs:)/, '(a copy of ')).join(' < ');   // the engine of these worlds is a copy
function onTheLoop(fn) {
  const was = {}, asked = [], where = [];   // `where`: the product's line behind each ask, for a leg that is red
  for (const n of ASKS) { was[n] = fs[n]; fs[n] = Object.assign(function (...a) { asked.push(`${n} ${path.basename(String(a[0]))}`); where.push(behind()); return was[n].apply(fs, a); }, was[n]); }
  try { return { value: fn(), asked, where }; } finally { for (const n of ASKS) fs[n] = was[n]; }
}
let ahead = 0; const clock = Date.now;
const later = (ms) => { ahead += ms; Date.now = () => clock() + ahead; }, now = () => { ahead = 0; Date.now = clock; };

// ── THE WORLD: a conversation of a pool whose own link names B (a Codex one has none: its process holds A, the pool's default as it started); the hub's three keepers awake, each has read what it keeps ──
const sec = () => Math.floor(Date.now() / 1000);
/** a reading well inside its plan, or (`past`) past it with extra usage allowed: every turn on it is billed */
const reading = (past) => ({ fetchedAt: Date.now() - 60e3, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: sec() + 7200 }, sevenDay: { utilization: past ? 0.99 : 0.4, resetsAt: sec() + 4 * 86400 }, scopedWeekly: [], ...(past ? { overage: { inUse: false, status: 'allowed' } } : {}) });
const NEVER = (r) => ({ key: r && r.key, unknown: 'never', code: null, age: null }), OLD = (r) => ({ ...r, age: 180e3 }), JUST = (r) => ({ ...r, age: 0 }), REFUSED = (r) => ({ key: r && r.key, unknown: 'unread', code: 'EIO', age: 5e3 });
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
/** …by somebody who keeps the turn for its lift, and says so, as every producer that keeps one does (`G`: whose guard it is) */
const keeps = (v, G = GUARD) => { if (!v.ok && v.places) G.noteGateWait(v.why, v.places); return v; };
/** THE GUARD over that scene's own facts: `says` its answers, `read` what its keepers were asked for, `land` those keepers read again, `next` its own next look */
function handed(sc, { G = GUARD, more = {} } = {}) {
  const H = { says: [], read: [], out: [], looked: 0 };
  const g = guardOf(sc, { G, more: { readCacheFor: (k) => sc.eng.readRawReading(k), credentialStateOf: (k) => sc.eng.accountCredentialState(k), poolWaitsNow: (s, i) => sc.eng.poolWaitsNow(s, i), runs: (s) => sc.sessions.get(s._webuiId) === s, turnsNow: () => [...sc.sessions.values()].filter((s) => s._isStreaming === true),
    onPicture: (facts, how) => { H.looked++; return KP.known(facts, how); }, readPicture: (lacks) => { H.read.push([...new Set(lacks.map((m) => m.what))].sort().join('+')); return new Promise((r) => { H.out.push(r); }); }, ...more } });
  const own = g.g.authorize; g.g.authorize = (o) => { const v = own(o); H.says.push(v.ok ? 'allowed' : v.why); return v; };
  if (G !== GUARD) G.onGateFree((x) => GUARD.noteGateFree(x.whys, x.at, x.places || null));   // a copy's listeners are its own: what it says is said to the hub's
  H.land = async (...what) => { for (const w of what) sc.quiet.delete(w); for (const r of H.out.splice(0)) r(); await sleep(3); };
  H.next = async () => { for (const t of g.timers.filter((x) => !x.off && x.ms === 5000)) { t.off = true; quietly(() => t.fn()); } await sleep(3); };
  H.items = () => g.todos.open().filter((i) => String(i.itemKey || '').startsWith('spend-picture-old')); H.open = () => g.todos.open().length;
  return Object.assign(H, { g: g.g, logs: g.logs, charged: g.charged, timers: g.timers });
}
const heard = () => { const places = [], off = GUARD.onGateFree((x) => { if (x.whys.includes('picture-old')) places.push(...(x.places || ['everybody'])); }); return { places, off }; };
const paidOn = (g, sc) => Object.entries((g.snapshot().budget || {}).identities || {}).filter(([, v]) => Array.isArray(v) && v.length).map(([k, v]) => `${sc.name(k)} ${v.length}`).join();
/** a pool that restarts its conversations at a move: the hub's own road, or (`page`) the page that has it open. → the scene, awake, its guard asked once already */
async function restarts({ onPage = false, E = ENGINE } = {}) {
  const at = { road: null }, sc = await awake({ E, more: { getRestartRoad: () => at.road, restartExitWaitMs: 300, restartSettleMs: 0 } }), pg = onPage ? page() : null;
  sc.am.updatePool(sc.P, { hot: false }); at.road = mkRoad(sc); Object.assign(sc.s, { claudeSessionId: 'c-' + sc.sid, _turnState: 'idle', ...(pg ? { clients: new Map([[pg, {}]]) } : {}) });
  ask(sc.eng.spendGuard, sc); await sleep(3); await until(() => quietly(sc.lacks).length === 0);
  return { ...sc, pg, road: at.road, go: () => sc.eng.sendColdRestart(sc.P, target(sc.sid)) };
}

// ── TWO AND MORE OF THEM ON ONE ACCOUNT ──
const word = (v) => (v.ok ? 'goes' : v.why);
/** an account's sign-in and reading are read from the disk anew, and the guard's ask of them comes home */
const anew = async (sc, H, key = sc.id.B) => { await sleep(4); sc.am.displayRefresh(key); await sc.am.displaySettled(); await sc.eng.usageFolder.refresh(); await (H ? H.land() : sleep(3)); };
/** one more conversation of `a`'s pool, known like the first: its link (a Codex one has none: it holds the pool's default, A), and its row of the slot record, which the first look that misses it reads */
const joins = async (a, c) => { if (a.backend !== 'codex') a.am._landLink(a.P, c.sid, { to: a.id.B }, a.am.linkReadBegins()); await until(() => quietly(() => KP.known(() => { a.eng.payerUnknownOf(c.s); a.eng.noMemberOf(c.s); a.eng.fireIdentityFor(c.s); })).missing.length === 0); };
/** `n` conversations of that pool, a b c…, all on one account (B by their links; Codex: A) and known. `yes`: a turn nobody typed is asked for and, allowed, sent; `again`: that account's sign-in
 *  and reading are read from the disk anew and the guard's ask of them comes home; `next`: whose wait was lifted, in order */
async function talks(n, { G = GUARD, E = ENGINE, backend = 'claude', own = false, more = {} } = {}) {   // `more`: what the hub hands the guard besides (a ceiling)
  const a = await awake({ E, backend }), all = [a]; for (let i = 1; i < n; i++) all.push(await scene(backend === 'codex' ? 'default' : 'own', { w: a.W, E, backend }));
  await a.links.beat(); for (const c of all.slice(1)) await joins(a, c);
  const H = own ? null : handed(a, { G, more }), g = own ? a.eng.spendGuard : H.g, h = heard(), name = (p) => 'abcdef'[all.findIndex((c) => p === `look:${c.sid}`)] || '';
  if (own) await until(() => ask(g, a).ok);
  const yes = (c, { kept = true, ...o } = {}) => { const v = ask(g, c, { hold: true, ...o }); if (kept) keeps(v, G); if (v.ok && o.sent !== false) g.note({ reason: o.reason || 'job-notification', session: c.s, identity: v.identity, hold: v.hold }); return o.sent === false ? v : word(v); };
  return { all, H, g, G, a, h, yes, next: () => h.places.map(name).join(''), spoke: async (c) => { g.turnSpoke(c.s); await sleep(3); }, paid: () => paidOn(g, a),
    again: () => anew(a, H, backend === 'codex' ? a.id.A : a.id.B) };
}

export { word, anew, talks, joins, KP, MU, CONTINUE_KEPT, guardWith, engineOf, ENGINE, ASKS, behind, onTheLoop, later, sec, reading, NEVER, OLD, JUST, REFUSED, awake, ask, keeps, handed, heard, paidOn, restarts, RR, engText, AR_REL, now };
