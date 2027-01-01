// THE ACCOUNTS LIST READS NO FILE ON THE LOOP (row B-360d, lane chrome-157; 主开发 r1201 / r1217 / r1221 / r1231).
// A stand-in of 12 Claude accounts and a pool over them, in a throwaway data dir. The FILE DOOR's stand-in keeps SafeFs's contract
// (stat / readText / realpath, a timeout by name) and HOLDS EACH ASK a PLACED stall (never load); the synchronous road (what the
// release's list did on the loop) is stalled the same, placed in the fs calls themselves under the stand-in dir. THE LAW is judged
// by COUNTS (asks on the loop), which no stall moves; the stall here is 2 ms (the fast tier's sum is full). THE NUMBER at 60 ms an
// ask (主开发 r1201) was measured on the test machine with this suite at 3c00329ba, both zones: the release's rows 25 asks a list,
// the loop held 1508 ms; the cure 0 asks, a list call ≤ 0.7 ms, the loop's longest gap 2.7 ms.
//   ① RED: the release's per-row reads (the decision road still in the tree: _readAuthFor + loginStateOf per row, the pool's
//      current / members / login state) — its synchronous asks a list and the loop's hold
//   ② the cure: list() — 0 synchronous asks, the loop's longest hold, door asks a list call; the bounded re-read of an old row
//   ③ a start: every row «not read yet» (never «signed out»), ONE broadcast when the reads land
//   ④ a writer sets the facts in its own step: a sign-in, then the very next list (no wait) shows it; a switch, at once
//   ⑤ THE DECISION ROAD: unknown decides nothing; confirmed within its bound; a person's act reads now; a dead share by name
//   ⑩ A PAGE'S ASK (GET /api/accounts): the rows, the machine's own sign-in and who can start here, no file asked on the thread (row B-e5ba)
//   ⑥ the census: each reader of a row's sign-in fields is a row of one kind (DISPLAY / TURN / PERSON / TIMER), pinned in its file
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-acctreads-'));
const HOME = path.join(ROOT, 'home'), DATA = path.join(ROOT, 'data');
fs.mkdirSync(HOME, { recursive: true }); fs.mkdirSync(DATA, { recursive: true });
process.env.HOME = HOME;   // the store's machine-login reads (~/.claude…) are the stand-in's
const cleanup = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });

const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const { probeEligibility, SIGNIN_UNKNOWN } = require(path.join(REPO, 'src/auto-cli-model.js'));
const { rowServes } = require(path.join(REPO, 'src/resume-account.js'));
const KEEPER = require(path.join(REPO, 'src/account-display-facts.js'));

let pass = 0, fail = 0;
const ck = (n, c, why = '') => { if (typeof n !== 'string' || !n) throw new TypeError(`ck(name, cond): the name is a ${typeof n} — swapped arguments`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (why ? '  — ' + why : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const STALL_MS = 2;   // placed; the number at 60 ms: the header

// ── the synchronous road's placed stall + its count (only paths under the stand-in's data dir) ─────────────────────────────
const SYNC = ['openSync', 'readFileSync', 'statSync', 'lstatSync', 'readlinkSync', 'realpathSync', 'existsSync', 'readdirSync', 'accessSync'];
const syncAsks = { n: 0, stall: false, by: new Map(), also: null };   // `also`: whose asks count beside the data folder's (⑩: all of the stand-in, its home too)
const sab = new Int32Array(new SharedArrayBuffer(4));
const under = (p) => typeof p === 'string' && (p.startsWith(DATA) || (!!syncAsks.also && p.startsWith(syncAsks.also)));
const ORIG = {};
for (const name of SYNC) {
  const orig = fs[name]; ORIG[name] = orig;
  const wrapped = function (p, ...rest) {
    if (under(p)) { syncAsks.n++; syncAsks.by.set(name, (syncAsks.by.get(name) || 0) + 1); if (syncAsks.stall) Atomics.wait(sab, 0, 0, STALL_MS); }
    return orig.call(this, p, ...rest);
  };
  if (orig.native) wrapped.native = orig.native;
  fs[name] = wrapped;
}
const countSync = (fn) => { const n0 = syncAsks.n; const t = process.hrtime.bigint(); const out = fn(); return { asks: syncAsks.n - n0, ms: Number(process.hrtime.bigint() - t) / 1e6, out }; };

// ── the FILE DOOR's stand-in: SafeFs's contract, each ask held STALL_MS (a placed stall); `dead` = every ask ends at its deadline ──
const door = { says: null, asks: 0, byOp: new Map(), dead: false, holdMs: STALL_MS, deadUnder: new Set(), slowUnder: new Map(), instant: false, inFlight: 0, maxInFlight: 0, textBy: new Map(), watch: null, watchIn: 0, watchMax: 0 };
const under2 = (p, set) => [...set].some((d) => p === d || p.startsWith(d + path.sep));
// `instant`: the answer is taken AT THE CALL (a worker that runs before the caller's next synchronous write), then held
const snapOf = (op, p) => { try { if (op === 'stat') { const st = ORIG.statSync(p); return { ok: true, v: { isFile: st.isFile(), isDirectory: st.isDirectory(), size: st.size, mtimeMs: st.mtimeMs } }; } if (op === 'readText') { const content = ORIG.readFileSync(p, 'utf-8'); return { ok: true, v: { content, size: Buffer.byteLength(content) } }; } if (op === 'realpath') return { ok: true, v: { path: ORIG.realpathSync(p) } }; } catch (e) { return { ok: false, e }; } return null; };
door.call = async (op, payload = {}, opts = {}) => {
  door.asks++; door.byOp.set(op, (door.byOp.get(op) || 0) + 1);
  const p = payload.path;
  if (op === 'readText') door.textBy.set(p, (door.textBy.get(p) || 0) + 1);
  const snap = door.instant ? snapOf(op, p) : null;
  door.inFlight++; door.maxInFlight = Math.max(door.maxInFlight, door.inFlight);
  const watched = !!(door.watch && p && p.startsWith(door.watch)); if (watched) { door.watchIn++; door.watchMax = Math.max(door.watchMax, door.watchIn); }
  try {
    const slow = [...door.slowUnder].find(([d]) => p === d || p.startsWith(d + path.sep));
    await sleep(door.holdMs + (slow ? slow[1] : 0));
    const word = door.says && door.says(p); if (word) throw word;   // a refusal a leg puts into its mouth
    if (door.dead || under2(p, door.deadUnder)) throw Object.assign(new Error(`safe-fs: ${op} timed out after ${opts.timeoutMs || 0} ms`), { safeFsTimeout: true, code: 'ETIMEDOUT' });
    if (snap) { if (!snap.ok) throw snap.e; return snap.v; }
    if (op === 'stat') { const st = await fs.promises.stat(p); return { isFile: st.isFile(), isDirectory: st.isDirectory(), size: st.size, mtimeMs: st.mtimeMs }; }
    if (op === 'readText') { const content = await fs.promises.readFile(p, 'utf-8'); return { content, size: Buffer.byteLength(content) }; }
    if (op === 'realpath') return { path: await fs.promises.realpath(p) };
    throw Object.assign(new Error('unknown op ' + op), { code: 'EINVAL' });
  } finally { door.inFlight--; if (watched) door.watchIn--; }
};
const doorCount = () => ({ asks: door.asks, stat: door.byOp.get('stat') || 0, readText: door.byOp.get('readText') || 0, realpath: door.byOp.get('realpath') || 0 });

// ── the stand-in: 12 accounts (each its folder: .credentials.json + .claude.json) and a pool over them ───────────────────────
const ACCESS = ['stand', 'in', 'access'].join('-'), REFRESH = ['stand', 'in', 'refresh'].join('-');   // never a token shape, never a literal
const emailOf = (i) => `user${i}@example.test`;
function signIn(am, id, i) {
  const dir = am.subDir(id);
  fs.writeFileSync(path.join(dir, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: ACCESS + '-' + i, refreshToken: REFRESH + '-' + i, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 864e5, scopes: ['user:inference', 'user:profile'], subscriptionType: 'max' } }), { mode: 0o600 });
  fs.writeFileSync(path.join(dir, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: emailOf(i), organizationName: 'Org ' + i } }));
}
let broadcasts = 0;
const am0 = new AccountManager({ dataDir: DATA, safeFs: door, onChange: () => { broadcasts++; } });
if (!am0.poolSupported()) { console.log('SKIP — pooled accounts are unsupported on ' + process.platform); process.exit(0); }
const IDS = [];
for (let i = 0; i < 12; i++) { const { id } = am0.createSubscription({ name: 'Acct ' + i }); signIn(am0, id, i); IDS.push(id); }
for (const id of IDS) am0.displayRefresh(id);   // THE ONE SEAM: this suite wrote the sign-in files itself → ask again, then the settled wait
const { id: POOL } = am0.createPool({ name: 'Pool', members: IDS.slice(0, 6) });
await am0.displaySettled();

console.log(`\nthe stand-in: 12 accounts + a pool over 6 of them · each file ask held ${STALL_MS} ms (placed) · node ${process.version}`);

// ── ① RED: the release's per-row reads, on the loop ───────────────────────────────────────────────────────────────────
console.log('\n① RED — the release\'s list read each row\'s sign-in files ON THE LOOP (its per-row reads, still the decision road\'s):');
syncAsks.by.clear();
const releaseRows = (am) => am._state.accounts.map((a) => {
  if (a.type === 'pooled') return { id: a.id, current: am.poolCurrent(a.id), members: am.poolMembers(a.id).length, login: am.poolLoginState(a.id) };
  return { id: a.id, auth: am._readAuthFor('claude', a.id), login: am.loginStateOf(a.id) };
});
syncAsks.stall = true;
const red = countSync(() => releaseRows(am0));
syncAsks.stall = false;
console.log(`    the release's rows: ${red.asks} synchronous asks a list (${[...syncAsks.by].map(([k, v]) => `${k} ${v}`).join(', ')}) · the loop held ${red.ms.toFixed(0)} ms`);
ck(`RED: the release's rows ask the files on the loop (${red.asks} asks ≥ 24: two a signed-in account)`, red.asks >= 24);
ck(`RED: and hold the loop for them (${red.ms.toFixed(0)} ms ≥ ${Math.round(red.asks * STALL_MS * 0.9)} ms)`, red.ms >= red.asks * STALL_MS * 0.9);

// ── ② the cure ───────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n② the cure — list() answers from the KEPT facts:');
syncAsks.stall = true;
const d0 = doorCount(); let worst = 0, asks = 0, rows = null; const callMs = [];
const holdGaps = []; let last = process.hrtime.bigint();
const ticker = setInterval(() => { const n = process.hrtime.bigint(); holdGaps.push(Number(n - last) / 1e6); last = n; }, 2);
for (let k = 0; k < 20; k++) { const r = countSync(() => am0.list()); asks += r.asks; worst = Math.max(worst, r.ms); callMs.push(r.ms); rows = r.out.accounts; await sleep(1); }
const medMs = [...callMs].sort((x, y) => x - y)[10];
clearInterval(ticker);
syncAsks.stall = false;
const d1 = doorCount();
const loopWorst = Math.max(...holdGaps.slice(1));
console.log(`    20 list calls: ${asks} synchronous asks · a call's median ${medMs.toFixed(1)} ms, longest ${worst.toFixed(1)} ms · the loop's longest gap ${loopWorst.toFixed(1)} ms · door asks ${d1.asks - d0.asks} (fresh rows: none asked)`);
ck('the cure asks NO file on the loop (0 synchronous asks in 20 list calls)', asks === 0, `${asks}`);
ck(`a list call's hold is a tenth of the release's list at most (median ${medMs.toFixed(2)} ms vs ${red.ms.toFixed(0)} ms; the machine's own stalls can lengthen one call, never add an ask)`, medMs * 10 < red.ms);
ck('fresh kept rows ask the door nothing', d1.asks === d0.asks);
const row0 = rows.find((x) => x.id === IDS[0]), prow = rows.find((x) => x.id === POOL);
ck('a read row: facts {state: read, at}, signed in, its email', row0.facts && row0.facts.state === 'read' && row0.loggedIn === true && row0.email === emailOf(0));
ck('the pool row: its current member by the kept link, that member\'s email', IDS.includes(prow.current) && prow.email === emailOf(IDS.indexOf(prow.current)) && prow.facts.state === 'read');
// the bounded re-read of an old row: a store whose stated age is short; the list never waits, the door confirms by stamp.
// 主开发 r5417 (the hosted proof's red, placed): THE COUNT WINDOW HOLDS EVERY ASKER — a0 is taken in the SAME continuation as the
// store's first settle (no timer runs between an await's resumption and the next statement), so the store's own coalesced push
// (its list on the 100 ms rows-soon timer) is a COUNTED asker of the re-read, never a rival that empties the suite's window; and
// the age is waited as the FACT the old fixed sleep stood for: no push pending and every kept row older than the stated age
// (agedOf, a ceiling counted in polls, red by name) — then the list over those old rows in the same continuation
const dirsOf = (am) => am._state.accounts.map((a) => { try { return am._displayFilesOf(a).dir; } catch { return null; } }).filter(Boolean);
const agedOf = async (am, ageMs, polls = 2000) => {
  const dirs = dirsOf(am);
  for (let n = 0; n < polls; n++) {
    await am.displaySettled();
    if (!am._rowsSoon && dirs.length > 0 && dirs.every((d) => am._display.stale(d, ageMs))) return { ok: true, dirs: dirs.length };
    await sleep(1);
  }
  return { ok: false, dirs: dirs.length };
};
const judgeAged = async (am, ageMs) => {   // the window opened in the continuation of the store's first settle; the age waited as its fact
  await am.displaySettled(); const b0 = doorCount();
  const aged = await agedOf(am, ageMs);
  if (!aged.ok) ck(`the rows never aged past ${ageMs} ms with no push pending (${aged.dirs} folders, the ceiling of its polls)`, false);
  syncAsks.stall = true; const r = countSync(() => am.list()); syncAsks.stall = false;
  await am.displaySettled(); const b1 = doorCount();
  return { ms: r.ms, asks: r.asks, stats: b1.stat - b0.stat, text: b1.readText - b0.readText };
};
const amAge = new AccountManager({ dataDir: DATA, safeFs: door, displayMaxAgeMs: 15 });
const ra = await judgeAged(amAge, 15);
console.log(`    an old row's bounded re-read: the list ${ra.ms.toFixed(1)} ms, ${ra.asks} synchronous asks; behind it ${ra.stats} stats, ${ra.text} text reads (the stamps unchanged: CONFIRMED)`);
ck('a list over old rows never waits for the re-read and asks nothing on the loop', ra.asks === 0, `${ra.asks} synchronous asks`);
ck('the re-read behind it CONFIRMS by stamp: stats only, no text read', ra.stats >= 24 && ra.text === 0, `stats ${ra.stats} (at least 24: 12 sign-in folders × 2 files), text reads ${ra.text} (none), synchronous asks of the list ${ra.asks}`);
// THE RACE, KEPT AS A SCENE (主开发 r5417, placed at will — never by load): the store's coalesced push IS a second list() (src/
// accounts.js _notifyRowsSoon: `this._onChange(this.list())`); placed here as that rival list, asked once the kept rows are old,
// with the count window opening once four of its stats were asked (the door counts a stat at its ask: a fact, not a clock). RED CONTROL — the release's window (opened after the
// rival, the rival not counted) reads FEWER than 24 stats, and no text read; the cured window (opened before it) counts them all
const raceStore = () => new AccountManager({ dataDir: DATA, safeFs: door, displayMaxAgeMs: 15 });
const rivalList = (am) => { syncAsks.stall = true; const r = countSync(() => am.list()); syncAsks.stall = false; return r.asks; };   // the push's own list, asked at will
const statsReach = async (n, polls = 2000) => { for (let k = 0; k < polls; k++) { if (doorCount().stat >= n) return true; await sleep(1); } return false; };
const windowOf = async (am, { counted }) => {
  await am.displaySettled();
  let b0 = counted ? doorCount() : null;   // the cured window opens HERE, before the rival
  const aged0 = await agedOf(am, 15);
  if (!aged0.ok) ck(`the race scene's rows never aged past 15 ms with no push pending (${aged0.dirs} folders, the ceiling of its polls)`, false);
  const s0 = doorCount().stat; const staleAtRival = dirsOf(am).filter((d) => am._display.stale(d, 15)).length;   // (r5452) the rival re-reads exactly these: R = 2 stats each
  const rivalAsks = rivalList(am);
  if (!(await statsReach(s0 + 4))) ck('the race scene\'s rival list never had four of its stats asked (the ceiling of its polls)', false);
  if (!counted) b0 = doorCount();          // the release's window opens HERE, after the rival
  else { const aged1 = await agedOf(am, 15); if (!aged1.ok) ck(`the race scene's rows never aged again past 15 ms (${aged1.dirs} folders, the ceiling of its polls)`, false); }
  // (主开发 r5448 / r5452) THE RED CONTROL's EXACT WITNESS, read in the SAME synchronous step as the window's own list. The door counts
  // a stat at its ASK (door.call), a folder whose read is in flight is never asked again (the keeper's stale() is false for it), so:
  // R = the rival's re-read (2 stats for each folder stale at the rival's list), B = the stats asked between the rival and the
  // window, S = the folders stale at the window's list (each asked again: 2 stats) — the window counts R − B + 2S. Judged only when
  // that is under 24; otherwise (a process held past the stated age meanwhile, a starved runner) the scene did not form
  const dirsW = counted ? null : dirsOf(am), fresh = counted ? null : dirsW.filter((d) => !am._display.stale(d, 15)).length;
  const wit = counted ? null : { R: 2 * staleAtRival, B: b0.stat - s0, S: dirsW.length - fresh, fresh, folders: dirsW.length };
  if (wit) wit.expect = wit.R - wit.B + 2 * wit.S;
  syncAsks.stall = true; const r = countSync(() => am.list()); syncAsks.stall = false;
  await am.displaySettled(); const b1 = doorCount();
  return { stats: b1.stat - b0.stat, text: b1.readText - b0.readText, asks: r.asks + rivalAsks, wit };
};
const rr = await windowOf(raceStore(), { counted: false });
const w = rr.wit, said = `R ${w.R} (the rival's re-read), B ${w.B} (asked before the window), S ${w.S} (stale at its list), R − B + 2S = ${w.expect}; ${w.fresh} of ${w.folders} kept folders not stale`;
if (!(w.expect < 24)) console.log(`  ⊘ SKIP RED CONTROL — the race scene did not form: ${said} — the window would count 24 or more by its own arithmetic (the process held past the stated age meanwhile); counted ${rr.stats}, text reads ${rr.text} — not judged`);
else ck(`RED CONTROL (witnessed: ${said}): the release's window, opened just after a rival list (the store's own push), counts FEWER than 24 stats — and reads no text (the race, at will)`, rr.stats < 24 && rr.text === 0, `counted ${rr.stats}, text reads ${rr.text}, synchronous asks ${rr.asks}; ${said}`);
const rc = await windowOf(raceStore(), { counted: true });
ck('the cured window under the same placement counts every asker: at least 24 stats, no text read, nothing asked on the loop', rc.stats >= 24 && rc.text === 0 && rc.asks === 0, `stats ${rc.stats}, text reads ${rc.text}, synchronous asks ${rc.asks}`);
console.log(`    THE COUNT (this stand-in): a list call = 0 file asks on the loop; behind the shown rows at most one confirmation a folder per stated age (60 s on the hub: ≤ ${13 * 2} stats a minute through the door, off the loop), whatever the list cadence`);

// ── ③ a start ────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n③ a start — every row «not read yet» until its read lands:');
let sb = 0, lastRows = null;
const amStart = new AccountManager({ dataDir: DATA, safeFs: door, onChange: (l) => { sb++; lastRows = l.accounts; } });
const first = amStart.list().accounts;
const subRows = first.filter((x) => x.type === 'subscription' || x.pooled);
ck('at a start every sign-in row is «not read yet» (facts unread)', subRows.length === 13 && subRows.every((x) => x.facts && x.facts.state === 'unread'));
ck('…and never «signed out»: loggedIn null, no email, no expiry claim', subRows.every((x) => x.loggedIn === null && !x.email && (!x.loginState || x.loginState.state === 'unknown' || x.loginState.facts === 'unread')));
await amStart.displaySettled(); await sleep(120);
ck(`the 13 landings ride few broadcasts, never one a folder (${sb}; coalesced over 100 ms)`, sb >= 1 && sb < 13, `${sb}`);
ck('the broadcast brings the facts: every row read, signed in', !!lastRows && lastRows.filter((x) => x.type === 'subscription').every((x) => x.facts.state === 'read' && x.loggedIn === true));

// ── ④ the writers ────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n④ a writer sets the facts in its own step:');
const { id: NEW } = am0.createSubscription({ name: 'New' });
const nrow = am0.rowOf(NEW);
ck('a folder the store just made: read at once — «not signed in», never «not read yet»', nrow.facts.state === 'read' && nrow.loggedIn === false);
signIn(am0, NEW, 99);
am0.finalizeSubscription(NEW);
const after = am0.list().accounts.find((x) => x.id === NEW);   // the very next list, no wait
ck('a sign-in: the very next list (no wait) shows the person signed in, with the email', after.loggedIn === true && after.email === emailOf(99) && after.facts.state === 'read');
const was = am0.rowOf(POOL).current, to = IDS.slice(0, 6).find((x) => x !== was);
am0.setPoolTarget(POOL, to);
const sw = am0.rowOf(POOL);
ck('a switch: the next list shows the new member — never the old identity', sw.current === to && sw.email === emailOf(IDS.indexOf(to)));
const keptBefore = am0._display.size();
am0.remove(NEW);
ck('a removal forgets the folder\'s kept facts (the keeper no longer holds it)', am0._display.get(am0._acctDir('claude', NEW)).state === 'unread' && am0._display.size() === keptBefore - 1, JSON.stringify({ before: keptBefore, after: am0._display.size() }));

// ── ⑤ the decision road ──────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n⑤ the decision road (unknown decides nothing):');
const amD = new AccountManager({ dataDir: DATA, safeFs: door });
const un = amD.signinFacts(IDS[1]);
ck('not read yet: the accessor answers unknown (why not-read-yet)', un.state === 'unknown' && un.why === 'not-read-yet');
ck('…the decision row says so, and probeEligibility decides nothing (SIGNIN_UNKNOWN, no probe)', probeEligibility(amD.decisionRowOf(IDS[1])) === SIGNIN_UNKNOWN);
ck('…the decision login state is null (no notice, no retraction)', amD.decisionLoginStateOf(IDS[1]) === null);
const settled = await amD.signinFactsSettled([IDS[1]]);
ck('signinFactsSettled confirms off the loop, then the facts are read', settled.facts.get(IDS[1]).state === 'read' && settled.facts.get(IDS[1]).auth.email === emailOf(1));
ck('a confirmed row decides: probeable', probeEligibility(amD.decisionRowOf(IDS[1], { since: settled.since })) === 'probeable');
await sleep(20);
ck('past its bound the same facts decide nothing (withinMs 10 → unknown)', amD.signinFacts(IDS[1], { withinMs: 10 }).state === 'unknown');
// a sign-in changed UNDER the hub (a terminal), no writer of ours: the display keeps its kept facts; a person's act reads now
const cfg = path.join(amD.subDir(IDS[2]), '.claude.json');
await amD.signinFactsSettled([IDS[2]]);
fs.writeFileSync(cfg, JSON.stringify({ oauthAccount: { emailAddress: 'someone-else@example.test' } }));
fs.utimesSync(cfg, new Date(), new Date(Date.now() + 2000));
ck('the display (within its age) still shows the kept email', amD.rowOf(IDS[2]).email === emailOf(2));
const now2 = await amD.signinFactsSettled([IDS[2]], { withinMs: 0 });
ck('a person\'s act (withinMs 0) reads NOW: the changed stamp re-reads, the new email decides', amD.decisionRowOf(IDS[2], { since: now2.since }).email === 'someone-else@example.test');
ck('…and the display has it too (the landing broadcast)', amD.rowOf(IDS[2]).email === 'someone-else@example.test');
// a create, its write and a person's ask in ONE synchronous run (often one millisecond): the read the ask waits for STARTED after
// it — the keeper's strictly increasing stamp (2b73a4fb8's gate: the ⟳ decided «not logged in» off the create's own confirmation)
{ const { id: SAME } = amD.createSubscription({ name: 'Same ms' }); signIn(amD, SAME, 77);
  const sm = await amD.signinFactsSettled([SAME], { withinMs: 0 }), f = sm.facts.get(SAME);
  ck('a create, its write and a person\'s ask in one run: the ask reads AFTER the write (signed in, its email)', f.state === 'read' && f.auth.loggedIn === true && f.auth.email === emailOf(77), JSON.stringify(f && { state: f.state, auth: f.auth })); }
// a dead share: every ask ends at its deadline — by name, never a blank «signed out»
door.dead = true;
const dead = await amD.signinFactsSettled([IDS[3]], { withinMs: 0 });
door.dead = false;
const dr = amD.rowOf(IDS[3]);
ck('a dead share: the accessor says unreadable with its reason (timeout)', dead.facts.get(IDS[3]).state === 'unknown' && dead.facts.get(IDS[3]).why === 'unreadable' && dead.facts.get(IDS[3]).reason === 'timeout');
ck('…the row: facts unreadable (reason timeout), loggedIn null — never «signed out»', dr.facts.state === 'unreadable' && dr.facts.reason === 'timeout' && dr.loggedIn === null);
ck('…its probe decides nothing (SIGNIN_UNKNOWN)', probeEligibility(dr) === SIGNIN_UNKNOWN);
ck('…a resume makes no claim on it (unjudged)', !!rowServes(dr, {}).unjudged && rowServes(dr, {}).ok === true);
// no secret is kept: the kept texts carry the marker, never the stand-in's value
const kd = amD._display.get(amD._acctDir('claude', IDS[1]));
const keptText = kd.rd.readText(path.join(amD.subDir(IDS[1]), '.credentials.json'));
ck('no secret is kept: the kept text holds the marker, not the value', keptText.includes(KEEPER.KEPT) && !keptText.includes(ACCESS));
ck('…and the kept answer carries no token field', !Object.keys(kd.auth || {}).some((k) => /token$/i.test(k)));

// ── ⑦ round wldn7whag: the keeper's cures ───────────────────────────────────────────────────────────────────────────
console.log('\n⑦ round wldn7whag — the keeper:');
{
  // (a) a create, its confirming read's snapshot (the door answers AT THE CALL: a worker that ran before the write), the write and
  // a person's ask: the ask reads AFTER the write; RED control: a keeper whose clock cannot order two events in one tick (a
  // constant: the millisecond race made certain) reuses the create's own confirmation — «not signed in»
  const sameMs = async (Mgr) => {
    const am = new Mgr({ dataDir: fs.mkdtempSync(path.join(ROOT, 'same-')), safeFs: door });
    door.instant = true;
    const { id } = am.createSubscription({ name: 'Same' });
    await new Promise((r) => setImmediate(r));   // the create's read takes its snapshot (before the write)
    signIn(am, id, 55);
    const f = (await am.signinFactsSettled([id], { withinMs: 0 })).facts.get(id);
    door.instant = false; await am.displaySettled();
    return f;
  };
  const f = await sameMs(AccountManager);
  ck('(a) a create, its write and a person\'s ask in one run (the door answers at the call): the ask reads AFTER the write', f.state === 'read' && f.auth.loggedIn === true, JSON.stringify(f && f.auth));
  const M = mutantCopies('acctreads', REPO);
  const kPath = M.write('src/account-display-facts.js', anchored(fs.readFileSync(path.join(REPO, 'src/account-display-facts.js'), 'utf8'), 'const clock = () => { const t = now(); lastTick = t > lastTick ? t : lastTick + 0.001; return lastTick; };', 'const clock = () => 1;', 'a clock that cannot order'), 'flat-clock');
  const MUT = M.load('src/accounts.js', anchored(fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8'), "const DISPLAY = require('./account-display-facts.js');", `const DISPLAY = require(${JSON.stringify(kPath)});`, 'the keeper copy'), 'plain-clock');
  const fr = await sameMs(MUT.AccountManager);
  ck('(a) RED control: a clock that cannot order two events answers «not signed in» (the create\'s own confirmation taken as «after»)', fr.state !== 'read' || fr.auth.loggedIn === false, JSON.stringify(fr && fr.auth));

  // (b) a seed is never overwritten by an older read: a read in flight that began BEFORE the sign-in lands after its seed
  const amB = new AccountManager({ dataDir: fs.mkdtempSync(path.join(ROOT, 'seed-')), safeFs: door });
  await amB.displaySettled();
  const { id: SB } = amB.createSubscription({ name: 'Seeded' }); await amB.displaySettled();
  door.instant = true; door.slowUnder.set(amB.subDir(SB), 40);
  amB.displayRefresh(SB);                      // the older read …
  await new Promise((r) => setImmediate(r));   // … takes its first snapshot now — before the sign-in
  door.instant = false;
  signIn(amB, SB, 66); amB.finalizeSubscription(SB);   // the writer's seed
  await amB.displaySettled(); door.slowUnder.clear();
  const rb = amB.rowOf(SB);
  ck('(b) a read that began before the sign-in lands after its seed: the row keeps the sign-in (signed in, its email)', rb.loggedIn === true && rb.email === emailOf(66), JSON.stringify({ loggedIn: rb.loggedIn, email: rb.email }));

  // (c) a seed during a read error that is not «absent» states nothing as a fact: the folder is unreadable by name
  const credsB = path.join(amB.subDir(SB), '.credentials.json');
  let rc = null;
  try { fs.chmodSync(credsB, 0o000); amB._displaySeed(amB.get(SB)); rc = amB.rowOf(SB); }
  finally { fs.chmodSync(credsB, 0o600); }
  if (process.getuid && process.getuid() === 0) console.log('    · (c) SKIP — root reads a 000 file');
  else ck('(c) a seed whose read failed (EACCES, not «absent»): «could not be read (EACCES)», never «not signed in»', rc.facts.state === 'unreadable' && rc.facts.reason === 'EACCES' && rc.loggedIn === null, JSON.stringify(rc && rc.facts));
  await amB.displayRefresh(SB);

  // (d) a CLI rewriting its own settings file is no change a row shows: no push; an identity change is one
  let pushes = 0;
  const amD2 = new AccountManager({ dataDir: DATA, safeFs: door, onChange: () => { pushes++; } });
  await amD2.displaySettled(); await sleep(120); pushes = 0;
  const cfg0 = path.join(amD2.subDir(IDS[4]), '.claude.json');
  fs.writeFileSync(cfg0, JSON.stringify({ oauthAccount: { emailAddress: emailOf(4), organizationName: 'Org 4' }, numStartups: 99, projects: { '/x': { allowedTools: [] } } }));
  fs.utimesSync(cfg0, new Date(), new Date(Date.now() + 3000));
  await amD2.displayRefresh(IDS[4]); await sleep(120);
  ck(`(d) the CLI rewrote its settings file (the identity unchanged): no push (${pushes})`, pushes === 0, String(pushes));
  fs.writeFileSync(cfg0, JSON.stringify({ oauthAccount: { emailAddress: 'moved@example.test', organizationName: 'Org 4' } }));
  fs.utimesSync(cfg0, new Date(), new Date(Date.now() + 6000));
  await amD2.displayRefresh(IDS[4]); await sleep(120);
  ck(`(d) …the identity changed: one push (${pushes})`, pushes === 1, String(pushes));
  fs.writeFileSync(cfg0, JSON.stringify({ oauthAccount: { emailAddress: emailOf(4), organizationName: 'Org 4' } }));
  fs.utimesSync(cfg0, new Date(), new Date(Date.now() + 9000));
  await amD2.displayRefresh(IDS[4]);

  // (e) what is kept: the login file's own shape only; the settings file no text; Antigravity's sign-in file never read
  const amE = new AccountManager({ dataDir: fs.mkdtempSync(path.join(ROOT, 'keep-')), safeFs: door });
  const { id: SE } = amE.createSubscription({ name: 'Kept' });
  const OTHER = ['other', 'service', 'value'].join('-');
  fs.writeFileSync(path.join(amE.subDir(SE), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: ACCESS, refreshToken: REFRESH, expiresAt: Date.now() + 36e5, scopes: ['user:inference'] }, mcpOAuth: { server: { accessToken: OTHER } } }));
  fs.writeFileSync(path.join(amE.subDir(SE), '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: 'kept@example.test' }, mcpServers: { s: { headers: { Authorization: 'Bearer ' + OTHER } } } }));
  await amE.displayRefresh(SE);
  const ke = amE._display.get(amE._acctDir('claude', SE));
  const kt = ke.rd.readText(path.join(amE.subDir(SE), '.credentials.json'));
  let cfgKept = true; try { ke.rd.readText(path.join(amE.subDir(SE), '.claude.json')); } catch { cfgKept = false; }
  ck('(e) the login file keeps only its own shape (claudeAiOauth, scrubbed) — no other service\'s credential', kt.includes('claudeAiOauth') && !kt.includes('mcpOAuth') && !kt.includes(OTHER) && !kt.includes(ACCESS), kt.slice(0, 200));
  ck('(e) the settings file keeps NO text (its identity was read at landing; its other secrets never stay)', cfgKept === false && amE.rowOf(SE).email === 'kept@example.test');
  const { id: AG, dir: AGD } = amE.createHomeSubscription('antigravity', { name: 'Agy' });
  const agFile = amE._credsOf('antigravity').displayFiles(AGD)[0].path;
  fs.mkdirSync(path.dirname(agFile), { recursive: true }); fs.writeFileSync(agFile, 'x'.repeat(64));
  const t0 = door.textBy.get(agFile) || 0;
  await amE.displayRefresh(AG);
  ck('(e) Antigravity\'s sign-in file: its stat alone (never read — as at the release), the row signed in', (door.textBy.get(agFile) || 0) === t0 && amE.rowOf(AG).loggedIn === true, JSON.stringify({ reads: (door.textBy.get(agFile) || 0) - t0, loggedIn: amE.rowOf(AG).loggedIn }));

  // (f) a person's act waits for what it needs, bounded: a slow folder answers «unknown» at the bound
  const amF = new AccountManager({ dataDir: DATA, safeFs: door });
  await amF.displaySettled();
  door.slowUnder.set(amF.subDir(IDS[5]), 400);
  const tf = Date.now(); const bf = await amF.signinFactsSettled([IDS[5], IDS[6]], { withinMs: 0, boundMs: 40 }); const waited = Date.now() - tf;
  await amF.displaySettled();
  // the CONTROL measured in this run: the same slow folder asked with no bound (the wait the bound cuts)
  const tu = Date.now(); await amF.signinFactsSettled([IDS[5]], { withinMs: 0 }); const unbounded = Date.now() - tu;
  door.slowUnder.clear();
  ck(`(f) a bounded ask with one slow folder: back at the bound (${waited} ms, under half the unbounded wait of ${unbounded} ms), the slow one «unknown», the other read`, waited * 2 < unbounded && bf.facts.get(IDS[5]).state === 'unknown' && bf.facts.get(IDS[6]).state === 'read', JSON.stringify({ waited, unbounded, slow: bf.facts.get(IDS[5]).state, other: bf.facts.get(IDS[6]).state }));

  // (g) the door is never flooded: a start reads at most two folders at a time (its OWN data dir, watched by path: every store
  // has its own keeper, and another store's background re-read is not this start's)
  const GD = fs.mkdtempSync(path.join(ROOT, 'flood-'));
  const amGb = new AccountManager({ dataDir: GD, safeFs: door });
  for (let i = 0; i < 13; i++) { const { id } = amGb.createSubscription({ name: 'G' + i }); signIn(amGb, id, 200 + i); }
  await amGb.displaySettled();
  door.watch = GD; door.watchIn = 0; door.watchMax = 0;
  const amG = new AccountManager({ dataDir: GD, safeFs: door });
  await amG.displaySettled();
  door.watch = null;
  ck(`(g) a start of 13 folders: at most 2 of the door's calls in flight (${door.watchMax}) — a deadline counts from the send`, door.watchMax <= 2 && door.watchMax >= 1, String(door.watchMax));

  // (h) the store's own door (none handed) is ended at close
  const amH = new AccountManager({ dataDir: fs.mkdtempSync(path.join(ROOT, 'own-')) });
  amH.createSubscription({ name: 'Own' }); await amH.displaySettled();
  const own = amH._ownDoor;
  amH.close();
  ck('(h) a store built with no door made its own (one worker) and ENDS it at close', !!own && own._closed === true && amH._ownDoor === null);
}

// ── ⑧ the cures' behaviour: the fold, the backfill, the undecided link, the tick ─────────────────────────────────────
console.log('\n⑧ the cures\' behaviour (round wldn7whag):');
{
  const routes = require(path.join(REPO, 'src/server/account-usage-routes.js'));
  const mkApp = () => { const h = { get: new Map(), post: new Map() }; const add = (m) => (p, ...f) => h[m].set(p, f[f.length - 1]); return { h, app: { get: add('get'), post: add('post'), put() { }, delete() { }, patch() { }, use() { }, locals: {} } }; };
  const call = (fn, req = {}) => { let code = 200, body = null; const res = { status(c) { code = c; return this; }, json(b) { body = b; return this; } }; const p = fn({ params: {}, query: {}, body: {}, headers: {}, ...req }, res); return Promise.resolve(p).then(() => ({ code, body })); };
  const wire = (am, hosts = null, mod = routes) => { const { app, h } = mkApp(); mod.create({ app, rootDir: REPO, HOST: '127.0.0.1', CLAUDE_CMD: 'claude', NODE_CMD: 'node', CLAUDE_SUBSCRIPTION_LOGIN_HELPER: '/nonexistent/helper.js', activeSessions: new Map(), auth: { enabled: false }, engine: { clearSealedOrders: () => { } }, serverSetting: () => null, recordUsageAttribution: () => { }, liveAccountIdSet: () => new Set(), buildClaudeSubscriptionLoginCommand: () => 'claude auth login', getAccounts: () => am, getHosts: () => hosts, getMounts: () => null, getTelemetry: () => null, getUsageHistory: () => null, getLoginExpiryWatch: () => null }); return h; };
  const quiet = async (fn) => { const o = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return await fn(); } finally { console.log = o; console.warn = w; } };
  // (a) THE FOLD: a readable same-account row is folded into; an unreadable one is never folded into, and the answer SAYS it
  const amR = new AccountManager({ dataDir: fs.mkdtempSync(path.join(ROOT, 'fold-')), safeFs: door, platform: 'linux' });
  const { id: OLD } = amR.createSubscription({ name: 'Old' }); signIn(amR, OLD, 71); amR.finalizeSubscription(OLD);
  const { id: OLD2 } = amR.createSubscription({ name: 'Old Two' }); signIn(amR, OLD2, 72); amR.finalizeSubscription(OLD2);
  const hR = wire(amR);
  const { id: N1 } = amR.createSubscription({ name: 'New' }); signIn(amR, N1, 71);
  const r1 = await quiet(() => call(hR.post.get('/api/accounts/subscription/:id/finalize'), { params: { id: N1 } }));
  ck('(a) the fold: a fresh sign-in whose email a READABLE row holds is folded into it', r1.body && r1.body.merged === true && r1.body.account && r1.body.account.id === OLD, JSON.stringify(r1.body && { merged: r1.body.merged, account: r1.body.account && r1.body.account.id }));
  door.deadUnder.add(amR.subDir(OLD2));
  const { id: N2 } = amR.createSubscription({ name: 'New Two' }); signIn(amR, N2, 72);
  const r2 = await quiet(() => call(hR.post.get('/api/accounts/subscription/:id/finalize'), { params: { id: N2 } }));
  door.deadUnder.clear();
  ck('(a) …a row whose sign-in could not be read is NEVER folded into, and the answer names it (foldUnjudged)', r2.body && !r2.body.merged && Array.isArray(r2.body.foldUnjudged) && r2.body.foldUnjudged.some((x) => x.id === OLD2) && !!amR.get(N2), JSON.stringify(r2.body && { merged: r2.body.merged, foldUnjudged: r2.body.foldUnjudged }));
  // (b) THE BACKFILL: a host's address fills a row's missing email only when that row's sign-in was read now
  const amS = new AccountManager({ dataDir: fs.mkdtempSync(path.join(ROOT, 'host-')), safeFs: door, platform: 'linux' });
  const { id: HU } = amS.createSubscription({ name: 'Host Unread' }); fs.writeFileSync(path.join(amS.subDir(HU), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: ACCESS, refreshToken: REFRESH, expiresAt: Date.now() + 36e5 } }));
  const { id: HR } = amS.createSubscription({ name: 'Host Read' }); fs.writeFileSync(path.join(amS.subDir(HR), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: ACCESS, refreshToken: REFRESH, expiresAt: Date.now() + 36e5 } }));
  const { id: HN } = amS.createSubscription({ name: 'Host Only' });   // no sign-in here: its folder there says whose it is
  await amS.displayRefresh(HU); await amS.displayRefresh(HR); await amS.displayRefresh(HN);
  const hostSt = { get: () => ({ transport: 'ssh', name: 'h' }), accountsStatus: async () => ({ platform: 'linux', subscription: { loggedIn: true, email: 'machine@example.test' }, codex: { email: null }, hostSubs: [HU, HR, HN], hostSubEmails: { [HU]: 'hu@example.test', [HR]: 'hr@example.test', [HN]: 'hn@example.test' } }), renameHostSubDir: async () => false };
  const hS = wire(amS, hostSt);
  door.deadUnder.add(amS.subDir(HU));
  const r3 = await quiet(() => call(hS.get.get('/api/hosts/:id/accounts-status'), { params: { id: 'h1' } }));
  door.deadUnder.clear();
  ck('(b) the backfill: a row not signed in here takes the host\'s address; one signed in here by a login that names nobody takes none (B-a69b: that address is somebody else\'s word), nor does the row that could not be read (and it is named)', amS.get(HN).email === 'hn@example.test' && !amS.get(HR).email && !amS.get(HU).email && Array.isArray(r3.body && r3.body.foldUnjudged) && r3.body.foldUnjudged.length === 1 && r3.body.foldUnjudged[0].id === HU, JSON.stringify({ HN: amS.get(HN).email || null, HR: amS.get(HR).email || null, HU: amS.get(HU).email || null, unjudged: r3.body && r3.body.foldUnjudged }));
  ck('(b) …the answer says whose that machine\'s own login is, per harness (B-a69b: named before a start runs on it): Claude\'s by its address, as its settings file there names it, ChatGPT\'s not known', JSON.stringify(r3.body && r3.body.ownLogins && [r3.body.ownLogins.claude, r3.body.ownLogins.codex]) === JSON.stringify([{ email: 'machine@example.test', by: 'settings' }, null]), JSON.stringify(r3.body && r3.body.ownLogins));
  // (b2) THE HOST's FOLD (row B-9f45): two rows are one account only when the folder there holds what its OWN row is signed in as. A folder
  // that holds ANOTHER account's sign-in — a wrong sign-in made there, or one the person is about to replace — is no second record of that
  // account; a row signed in HERE whose login names nobody is nobody's (a typed address decides nothing), on either side; one address in
  // two organizations is two accounts, and so are two rows signed in here where one names no organization (RED: a copy that folds what is only
  // not proven different); two of one person in one organization are one. A row not signed in here is still folded into the account its folder there holds. RED (the
  // release's fold, a copy): the look at that machine alone made one row of each of those pairs
  const foldThere = async (mod, no = null, marked = []) => {
    const amF = new AccountManager({ dataDir: fs.mkdtempSync(path.join(ROOT, 'there-')), safeFs: door, platform: 'linux' }), id = {}, there = {};
    const orgs = {}, row = (name, how, onHost = null, org = null) => { const s = amF.createSubscription({ name }); id[name] = s.id; how(s.id); if (onHost) there[s.id] = emailOf(onHost); if (org) orgs[s.id] = org; };
    const here = (n, org = null) => (x) => { signIn(amF, x, n); if (org) fs.writeFileSync(path.join(amF.subDir(x), '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: emailOf(n), accountUuid: 'person-' + n, organizationUuid: org } })); amF.finalizeSubscription(x); };
    const nobody = (typed = null) => (x) => { signIn(amF, x, 90); fs.unlinkSync(path.join(amF.subDir(x), '.claude.json')); if (typed) amF.setEmail(x, emailOf(typed)); }, notHere = () => { };
    row('one', here(73, 'org-1'), 74); row('two', here(74));                     // a folder there of another account
    row('three', here(78)); row('unnamed', nobody(), 78);               // signed in here, naming nobody
    row('org-a', here(75, 'org-a')); row('org-b', here(75, 'org-b'), 75);   // one address, two organizations
    row('typed', nobody(76)); row('typed-there', notHere, 76);          // the other row's address only typed, beside a login of nobody's name
    row('org-c', here(77, 'org-c')); row('no-org', here(77), 77);       // one address, and one of the two names no organization
    row('bare', notHere, 73, 'org-1');                                  // no login here: the account its folder there holds, as that computer says of which organization (.469: one that does not say it folds nothing by the address)
    row('twin-a', here(79, 'org-t')); row('twin-b', here(79, 'org-t'), 79);   // one person, one organization, twice
    for (const x of Object.values(id)) await amF.displayRefresh(x);
    for (const n of marked) amF._leaves(id[n], 'unproven');
    const nameOf = (x) => Object.keys(id).find((k) => id[k] === x), moved = [], asked = [], movedBy = new Set(), whose = (o) => (!o || !o.by ? 'nobody' : /^human:/.test(o.by) ? 'the person' : o.by);
    const h = { get: () => ({ transport: 'ssh', name: 'h' }), accountsStatus: async (_, o) => { asked.push(whose(o)); return { platform: 'linux', hostSubs: Object.keys(there), hostSubEmails: { ...there }, hostSubOrgs: { ...orgs } }; }, renameHostSubDir: async (_, from, to, o) => { if (no) throw Object.assign(new Error('not moved'), no); moved.push(`${nameOf(from)}→${nameOf(to)}`); movedBy.add(whose(o)); return true; } };
    const r = await quiet(() => call(wire(amF, h, mod).get.get('/api/hosts/:id/accounts-status'), { params: { id: 'h1' } }));
    const stands = (k) => !!amF.get(id[k]), emailNow = (k) => (amF.list().accounts.find((x) => x.id === id[k]) || {}).email || null;
    return { pairs: [['one', 'two'], ['three', 'unnamed'], ['org-a', 'org-b'], ['typed', 'typed-there'], ['org-c', 'no-org']].map((q) => q.filter(stands).length).join(), bare: stands('bare'), twin: stands('twin-b'), marks: marked.filter((n) => amF.leavingOf(id[n])).join(), one: emailNow('one'), unnamed: emailNow('unnamed'), typedThere: emailNow('typed-there'), unnamedThere: ((v) => (v ? `${v.how}:${v.heldVerified}` : null))(r.body && r.body.verdicts && r.body.verdicts[id.unnamed]), moved: moved.join(), held: ((r.body && r.body.foldHeld) || []).map((q) => q.map(nameOf).join('→')).join(), asked: asked.join(), movedBy: [...movedBy].join(), verdict: r.body && r.body.verdicts && r.body.verdicts[id.one] ? r.body.verdicts[id.one].reason : null };
  };
  const ROUTE = 'src/server/account-usage-routes.js', ROUTE_SRC = fs.readFileSync(path.join(REPO, ROUTE), 'utf8'), at0 = ROUTE_SRC.indexOf('          const wordOf = (x) =>'), at1 = ROUTE_SRC.indexOf('          if (dup) {', at0);
  const RELEASE_FOLD = "          if (!rec.email && readNow(rec)) { try { accounts.setEmail(dirId, email); } catch { } }\n          const dup = all.find((x) => x.id !== dirId && oauthUsageAccount(x) && readNow(x)\n            && String(x.email || (String(x.name || '').includes('@') ? x.name : '')).trim().toLowerCase() === em);\n";
  const FOLDS = mutantCopies('acctfold', REPO), oldFold = FOLDS.load(ROUTE, anchored(ROUTE_SRC, at0 > 0 && at1 > at0 ? ROUTE_SRC.slice(at0, at1) : 'the fold is not where this suite reads it', RELEASE_FOLD, 'the host route\'s fold'), 'release-fold');
  const notProven = FOLDS.load(ROUTE, anchored(ROUTE_SRC, 'accounts.rowOfAccount(rec.id, ', "((_, rows) => ({ one: rows.find((x) => IDENT.sameAccount(whoIs(rec), whoIs(x)) !== 'different') || null, sure: true }))(rec.id, ", 'the fold\'s own word'), 'not-proven');
  const takesTheirs = FOLDS.load(ROUTE, anchored(ROUTE_SRC, 'if (!rec.email && !rec.loggedIn && !rec.reloginAsk) {', 'if (!rec.email) {', 'the address taken from there'), 'takes-theirs');
  const inTheirName = FOLDS.load(ROUTE, anchored(ROUTE_SRC, 'await hosts.renameHostSubDir(req.params.id, gone.id, survivor.id);', "await hosts.renameHostSubDir(req.params.id, gone.id, survivor.id, { by: require('../routes/vault.js').pressOfReq(req) });", 'whose act the move is'), 'in-their-name');
  const f1 = await foldThere(routes), f2 = await foldThere(oldFold), f3 = await foldThere(notProven), f4 = await foldThere(takesTheirs), f5 = await foldThere(inTheirName);
  ck('(b2) the host\'s fold: a folder there that holds ANOTHER account\'s sign-in, a login here that names nobody (either row), one address in two organizations or with one of them not named — each pair stays two rows; the row keeps its own address and the verdict names it; the one signed in here whose login names nobody takes no address from there, and its folder there is «not verified»; a row not signed in here takes it (row B-a69b)', f1.pairs === '2,2,2,2,2' && f1.one === emailOf(73) && f1.unnamed === null && f1.unnamedThere === 'host-held:false' && f1.typedThere === emailOf(76) && f1.verdict === 'held-identity-mismatch', JSON.stringify(f1));
  ck('(b2) …and a row not signed in here is still folded into the account its folder there holds, and a second row of one person in one organization into the first — those two alone', f1.bare === false && f1.twin === false && f1.moved === 'bare→one,twin-b→twin-a', JSON.stringify(f1));
  // whose act each is (row B-0577): the person asked to SEE that machine's accounts; that a folder there is moved is the hub's own idea, for that machine's list to judge
  ck('(b2) …the look goes in the name of the person whose page asks, the move of a folder there in nobody\'s: the hub\'s own act', f1.asked === 'the person' && f1.movedBy === 'nobody', JSON.stringify([f1.asked, f1.movedBy]));
  ck('(b2) RED (the move in the name of whoever looked, a copy)', f5.moved === f1.moved && f5.movedBy === 'the person', JSON.stringify([f5.moved, f5.movedBy]));
  // row B-0577: that machine is reached by ssh and its Hub automation list did not let the hub move the folder: nothing moved, both rows stay, and the answer names the pair (src/lib/manage-agents.js says why on each)
  const f6 = await foldThere(routes, { code: 'hub_act_denied', ask: 'never' }), f7 = await foldThere(routes, {});
  ck('(b2) a move that machine\'s Hub automation list refused: both records stay, each pair named (`foldHeld`); a move that failed for any other reason names none', f6.held === 'bare→one,twin-b→twin-a' && f6.bare === true && f6.twin === true && f6.moved === '' && f7.held === '' && f7.bare === true && f1.held === '', JSON.stringify([f6.held, f6.bare, f6.twin, f6.moved, f7.held, f7.bare, f1.held]));
  // 主开发 r18361: a row whose folder holds a sign-in nobody proved is one with nobody, on either side: the fold would hand that sign-in to the other row, or take the mark off it
  const f8 = [await foldThere(routes, null, ['twin-a']), await foldThere(routes, null, ['twin-b'])], everyRow = FOLDS.load(ROUTE, [['if (!rec || accounts.leavingOf?.(rec.id)) continue;', 'if (!rec) continue;'], ['x.id !== dirId && !accounts.leavingOf?.(x.id) && ', 'x.id !== dirId && ']].reduce((s, [a, b]) => anchored(s, a, b, 'a row on its way'), ROUTE_SRC), 'marked-too'), f9 = [await foldThere(everyRow, null, ['twin-a']), await foldThere(everyRow, null, ['twin-b'])];
  ck('(b2) a row marked for a sign-in nobody proved is folded with nobody, whichever of the two it is, and keeps its mark; the other pair is folded as before', f8.every((f) => f.twin === true && f.moved === 'bare→one') && f8.map((f) => f.marks).join() === 'twin-a,twin-b', JSON.stringify(f8.map((f) => [f.twin, f.moved, f.marks])));
  ck('(b2) RED (a copy that does not ask): the folder there is moved to the other row all the same, and only the merge behind it refuses', f9.every((f) => f.twin === true && f.moved === 'bare→one,twin-b→twin-a') && f9.map((f) => f.marks).join() === 'twin-a,twin-b', JSON.stringify(f9.map((f) => [f.twin, f.moved, f.marks])));
  ck('(b2) RED (the release\'s fold, a copy): the look at that machine makes one row of each of the five pairs', f2.pairs === '1,1,1,1,1', JSON.stringify(f2));
  ck('(b2) RED (a copy that folds what is only not proven different): the pair with one organization unnamed becomes one row', f3.pairs === '2,2,2,2,1', JSON.stringify(f3));
  ck('(b2) RED (a copy that takes the address from there): that row carries another account\'s address as its own, and its folder there reads «verified» on it', f4.unnamed === emailOf(78) && f4.unnamedThere === 'host-held:true', JSON.stringify(f4));
  // (c) THE UNDECIDED LINK, both harnesses: a kept link counts only while its address is the machine login's present one
  const { setupUsage } = require(path.join(REPO, 'src/usage-routes.js'));
  const LD = fs.mkdtempSync(path.join(ROOT, 'link-'));
  const amL = new AccountManager({ dataDir: path.join(LD, 'data'), safeFs: door, platform: 'linux' });
  const LA = amL.createSubscription({ name: 'Link A' }).id; signIn(amL, LA, 81);
  const LB = amL.createSubscription({ name: 'Link B' }).id; signIn(amL, LB, 82);
  const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const cxSign = (id, email) => fs.writeFileSync(path.join(amL.codexSubDir(id), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: ACCESS, id_token: `${b64u({ alg: 'none' })}.${b64u({ email, 'https://api.openai.com/auth': { chatgpt_plan_type: 'plus' } })}.sig` } }));
  const CA = amL.createCodexSubscription({ name: 'Cx A' }).id; cxSign(CA, 'ca@example.test');
  const CB = amL.createCodexSubscription({ name: 'Cx B' }).id; cxSign(CB, 'cb@example.test');
  for (const id of [LA, LB, CA, CB]) amL.displayRefresh(id);
  await amL.displaySettled();
  // row B-e5ba: the machine's own sign-ins are its files in the home, read by the product's own road, so what a leg signs in there is what the next ask must name
  const mine = [path.join(HOME, '.claude', '.credentials.json'), path.join(HOME, '.claude.json'), path.join(HOME, '.codex', 'auth.json')], signedInAs = (claude, codex) => { for (const f of mine) fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(mine[0], JSON.stringify({ claudeAiOauth: { accessToken: ACCESS } })); fs.writeFileSync(mine[1], JSON.stringify({ oauthAccount: { emailAddress: claude } }));
    fs.writeFileSync(mine[2], JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: ACCESS, id_token: `${b64u({ alg: 'none' })}.${b64u({ email: codex })}.sig` } })); };
  signedInAs(emailOf(81), 'ca@example.test');
  const uroutes = {};
  const cacheL = path.join(LD, 'data', 'usage-cache'); fs.mkdirSync(cacheL, { recursive: true });
  const usageOver = (setup, routes) => quiet(async () => setup({ app: { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; }, put() { }, delete() { }, use() { }, locals: {} }, accounts: amL, hosts: null, usageHistory: null, activeSessions: new Map(), serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), USAGE_CACHE_FILE: path.join(LD, 'data', 'usage-cache.json'), USAGE_CACHE_DIR: cacheL, CODEX_SESSIONS_DIR: path.join(LD, 'codex-sessions'), META_DIR: path.join(LD, 'data', 'session-meta'), AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(LD, 'data', 'session-buffers'), probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: '/nonexistent/claude' }));
  await usageOver(setupUsage, uroutes);
  const usageNow = (routes = uroutes) => quiet(() => new Promise((resolve) => routes['GET /api/usage']({ headers: {}, query: {} }, { json: resolve, status() { return this; } })));
  await amL.signinFactsSettled();
  let u = await usageNow();
  ck('(c) decided: the machine logins link the named rows (claude A, codex A)', u.globalLogin.accountId === LA && u.codexGlobalLogin.accountId === CA, JSON.stringify({ c: u.globalLogin.accountId, x: u.codexGlobalLogin.accountId }));
  // row B-e5ba: another account signs in there between two asks. RED: a copy whose ask does not read the home first
  const links = (x) => `${amL.get(x.globalLogin.accountId)?.name || 'nobody'}, ${amL.get(x.codexGlobalLogin.accountId)?.name || 'nobody'}`, RT = 'src/usage-routes.js', blind = {};
  await usageOver(mutantCopies('acctusage', REPO).load(RT, anchored(fs.readFileSync(path.join(REPO, RT), 'utf8'), "  await machineLoginSeen();   // before the folder's reply: its landing runs the ingestion\n", '', 'asks-no-home'), 'asks-no-home').setupUsage, blind);
  await usageNow(blind); await amL.machineLoginNow(); await amL.codexLoginNow(); signedInAs(emailOf(82), 'cb@example.test');   // (behind every look that was still out)
  const unasked = links(await usageNow(blind)), asksBefore = syncAsks.n; syncAsks.also = HOME; const next = links(await usageNow()), onThread = syncAsks.n - asksBefore; syncAsks.also = null;
  ck('(c) another account signs in to the machine\'s own programs between two asks for the usage: the next one names it, both harnesses', next === 'Link B, Cx B', next);
  ck('(c) …and no file of the home was asked on the thread for it', onThread === 0, String(onThread));
  ck('(c) RED (a copy whose ask does not read the home first): it still names the one before', unasked === 'Link A, Cx A', unasked);
  signedInAs(emailOf(81), 'ca@example.test'); await usageNow();
  door.deadUnder.add(amL.subDir(LB)); door.deadUnder.add(amL.codexSubDir(CB));
  await amL.signinFactsSettled([LB, CB], { withinMs: 0 });
  signedInAs('someone-new@example.test', 'cx-new@example.test');
  u = await usageNow();
  ck('(c) a machine login signed in as ANOTHER identity while a row cannot be read: undecided — the old link is NOT kept (both harnesses)', u.globalLogin.accountId === null && u.codexGlobalLogin.accountId === null, JSON.stringify({ c: u.globalLogin, x: u.codexGlobalLogin }));
  signedInAs(emailOf(81), 'ca@example.test');
  u = await usageNow();
  ck('(c) the same address again (a row still unreadable): the match among the rows read decides — A again', u.globalLogin.accountId === LA && u.codexGlobalLogin.accountId === CA, JSON.stringify({ c: u.globalLogin.accountId, x: u.codexGlobalLogin.accountId }));
  door.deadUnder.clear(); for (const f of mine) fs.rmSync(f, { force: true });
  // (c) …AN UNDECIDED PASS MERGES NOTHING, by behaviour (主开发 r1574 (3)): a KEPT link (its address the machine login's present one)
  // on a pass that cannot decide writes NO other account's cache file on either harness; the same files on a DECIDED pass are
  // merged (the leg's control — the merge is there to be seen)
  {
    const usageWrite = require(path.join(REPO, 'src/usage-cache-write.js'));
    const { normalizeCodexRateLimit } = require(path.join(REPO, 'src/usage-routes.js'));
    const MD = fs.mkdtempSync(path.join(ROOT, 'merge-'));
    const amM = new AccountManager({ dataDir: path.join(MD, 'data'), safeFs: door, platform: 'linux' });
    const MA = amM.createSubscription({ name: 'Merge A' }).id; signIn(amM, MA, 91);
    const MB = amM.createSubscription({ name: 'Merge B' }).id; signIn(amM, MB, 92);
    const cxOn = (id, email) => fs.writeFileSync(path.join(amM.codexSubDir(id), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: ACCESS, id_token: `${b64u({ alg: 'none' })}.${b64u({ email, 'https://api.openai.com/auth': { chatgpt_plan_type: 'plus' } })}.sig` } }));
    const XA = amM.createCodexSubscription({ name: 'Merge Cx A' }).id; cxOn(XA, 'xa@example.test');
    const XB = amM.createCodexSubscription({ name: 'Merge Cx B' }).id; cxOn(XB, 'xb@example.test');
    for (const id of [MA, MB, XA, XB]) amM.displayRefresh(id);
    await amM.displaySettled();
    amM.machineLogin = amM.subscriptionStatus = () => ({ loggedIn: true, email: emailOf(91) });
    amM.codexGlobalStatus = () => ({ loggedIn: true, email: 'xa@example.test' });
    const cacheM = path.join(MD, 'data', 'usage-cache'); fs.mkdirSync(cacheM, { recursive: true });
    const machineFile = path.join(MD, 'data', 'usage-cache.json');
    // THE MACHINE LOGIN's FILE IS THE STORE WRITER's DERIVED COPY (src/usage-routes.js writeUsageCache: marked dirty, written LATER on the
    // writer's own thread; memory is authoritative): every judge of it reads it only after the writer's OWN LANDING of what it owes
    // (afterLanding, bounded — a store owing nothing answers at once), so «merged» is never read before the write and «merges nothing»
    // is never passed by a write still owed. The named copies below share this writer (their requires reach the real modules).
    const SW = require(path.join(REPO, 'src/store-writer.js')).storeWriter();
    const landed = () => SW.afterLanding(machineFile, () => true, { timeoutMs: 5000 });
    // codex: the machine login's reading is NEWER than A's own — a merge writes it onto A's file
    const tA = Date.now() - 60000, tG = Date.now() - 1000, rs = Math.floor(Date.now() / 1000) + 3600;
    const cxSnap = (pct, at) => normalizeCodexRateLimit({ limit_id: 'codex', primary: { used_percent: pct, window_minutes: 300, resets_at: rs }, secondary: { used_percent: pct, window_minutes: 10080, resets_at: rs + 86400 } }, at);
    const wA = usageWrite.writeCacheObject({ cacheDir: cacheM, key: XA, obj: cxSnap(11, tA), source: 'codex-rate-limits', backend: 'codex' });
    const wG = usageWrite.writeCacheObject({ cacheDir: cacheM, key: '__global_codex__', obj: cxSnap(22, tG), source: 'codex-rate-limits', backend: 'codex' });
    const atOf = (f) => { try { const o = JSON.parse(fs.readFileSync(f, 'utf8')); return Number((o && o.claude ? o.claude : o).fetchedAt) || 0; } catch { return 0; } };
    const xaAt = () => atOf(usageWrite.cacheFileFor(cacheM, XA));
    const mkUsage = async (setup = setupUsage, at = { dir: cacheM, file: machineFile }, repOf = null) => {   // setup: the real road, or a named copy's (the mutants below); at: its folder; repOf: the repair's report (r10906 legs)
      const r = {}, out = {};
      await quiet(async () => setup({ app: { get: (p, h) => { r['GET ' + p] = h; }, post: (p, h) => { r['POST ' + p] = h; }, put() { }, delete() { }, use() { }, locals: {} }, accounts: amM, hosts: null, usageHistory: null, activeSessions: new Map(), serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), USAGE_CACHE_FILE: at.file, USAGE_CACHE_DIR: at.dir, CODEX_SESSIONS_DIR: path.join(MD, 'codex-sessions'), META_DIR: path.join(MD, 'data', 'session-meta'), AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(MD, 'data', 'session-buffers'), probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: '/nonexistent/claude', repairIdentityAnchors: (why, o = {}) => { out.repairSince = o.since; return repOf ? repOf() : { counts: { restamped: 0 }, ms: 0, identities: [] }; } }));
      return { usage: () => quiet(() => new Promise((resolve) => r['GET /api/usage']({ headers: {}, query: {} }, { json: resolve, status() { return this; } }))), r, get repairSince() { return out.repairSince; } };
    };
    const X = await mkUsage();   // its first pass (at setup) DECIDES: A on both harnesses
    await amM.signinFactsSettled();
    door.deadUnder.add(amM.subDir(MA)); door.deadUnder.add(amM.codexSubDir(XA));
    await amM.signinFactsSettled([MA, XA], { withinMs: 0 });
    const aAt = Date.now() - 500;   // claude: A's own reading, newer than any the machine login holds — a merge writes it onto the machine login's file
    fs.writeFileSync(usageWrite.cacheFileFor(cacheM, MA), JSON.stringify({ fetchedAt: aAt, five_hour: { utilization: 33, resets_at: new Date(Date.now() + 36e5).toISOString() } }));
    let um = await X.usage();
    await landed();
    ck('(c) an UNDECIDED pass on a KEPT link (A, its address the machine login\'s present one, A\'s sign-in unreadable) merges NOTHING: claude — the machine login\'s file takes no reading of A; codex — A\'s file takes no reading of the machine login',
      um.globalLogin.accountId === MA && um.codexGlobalLogin.accountId === XA && atOf(machineFile) !== aAt && xaAt() === tA && wA.ok && wG.ok,
      JSON.stringify({ links: [um.globalLogin.accountId === MA, um.codexGlobalLogin.accountId === XA], machine: atOf(machineFile) === aAt ? 'A WRITTEN' : 'not A', xa: xaAt() === tA ? 'own' : xaAt(), seeds: [wA.ok, wG.ok, wA.why, wG.why] }));
    door.deadUnder.clear();
    await amM.signinFactsSettled([MA, XA], { withinMs: 0 });
    um = await X.usage();   // claude has no memo: the same instance decides and merges
    const Y = await mkUsage();   // codex's summary is a 30 s memo: a second instance's first pass, decided
    um = await Y.usage();
    await landed();
    ck('(c) …the control: the SAME files on a DECIDED pass are merged (claude: A\'s newer reading onto the machine login\'s file; codex: the machine login\'s newer reading onto A\'s file)',
      atOf(machineFile) === aAt && xaAt() === tG, JSON.stringify({ machine: atOf(machineFile) === aAt, xa: xaAt() === tG ? 'merged' : xaAt() }));
    // (e) THE MANUAL IDENTITY REPAIR (主开发 r1574 (1)) is a person's press: it reads the sign-in facts NOW within the person's bound,
    // its reads at the head of the keeper's queue (signinFactsNow — the bound itself is ⑦(f)'s), and hands that read's `since` to
    // the repair; never the timer's unbounded settle
    const seen = { now: [], settled: 0 };
    amM.signinFactsNow = async (ids) => { seen.now.push(ids); return { since: 4242, facts: new Map() }; };
    amM.signinFactsSettled = async () => { seen.settled++; return { since: 1, facts: new Map() }; };
    const pressed = await new Promise((resolve) => X.r['POST /api/usage/repair-identity']({ headers: {}, body: {} }, { json: (b) => resolve(b), status() { return this; } }));
    delete amM.signinFactsSettled; delete amM.signinFactsNow;
    ck('(e) the manual identity repair is a person\'s press: ONE bounded read-now (signinFactsNow) whose `since` the repair is handed, no timer settle', pressed && pressed.success === true && seen.now.length === 1 && seen.settled === 0 && X.repairSince === 4242, JSON.stringify({ pressed: pressed && pressed.success, seen, since: X.repairSince }));
    // NAMED COPIES (round wge361035's smalls, 主开发 r2297): each drops ONE named piece of usage-routes.js
    const M8 = mutantCopies('acctgates', REPO);
    const usrc = fs.readFileSync(path.join(REPO, 'src/usage-routes.js'), 'utf8');
    // (f) THE PRESS NAMES WHAT IT COULD NOT COMPARE: the folders not read inside the person's bound (or unreadable) are listed in
    // its reply by id, name and why; a folder read is not. RED: the copy whose reply drops the list
    const noteFacts = new Map([[MA, { state: 'unknown', why: 'not-read-yet' }], [MB, { state: 'read', auth: {}, at: 1 }], [XA, { state: 'unknown', why: 'unreadable' }]]);
    const pressOf = async (inst) => { amM.signinFactsNow = async () => ({ since: 4343, facts: noteFacts }); try { return await new Promise((resolve) => inst.r['POST /api/usage/repair-identity']({ headers: {}, body: {} }, { json: (b) => resolve(b), status() { return this; } })); } finally { delete amM.signinFactsNow; } };
    const judgeF = (b) => !!(b && b.success === true && Array.isArray(b.notCompared) && b.notCompared.length === 2 && b.notCompared.some((x) => x.id === MA && x.name === 'Merge A' && x.why === 'not-read-yet')
      && b.notCompared.some((x) => x.id === XA && x.name === 'Merge Cx A' && x.why === 'unreadable') && !b.notCompared.some((x) => x.id === MB));
    const fCure = await pressOf(X);
    const noList = M8.load('src/usage-routes.js', anchored(usrc, 'ms: rep.ms, notCompared, identities:', 'ms: rep.ms, identities:', 'the reply\'s list'), 'no-not-compared');
    const fRed = await pressOf(await mkUsage(noList.setupUsage));
    ck('(f) the press NAMES the folders it could not compare inside its bound (Merge A: not read yet; Merge Cx A: unreadable), never a folder it read', judgeF(fCure), JSON.stringify(fCure && fCure.notCompared));
    ck('(f) RED CONTROL — the copy whose reply drops the list: the judge reads it red', !judgeF(fRed) && !!(fRed && fRed.success === true), JSON.stringify(fRed && fRed.notCompared));
    // (g) r10901 F2 / F3, r10906 — THE PRESS IS TOLD: a run that could not read its evidence (no account judged) and a run that did not
    // finish inside its bound each answer the press with its own closed code; the words name the KIND, never a file's or an account's
    // name; where a run is BOTH, «not read» wins. RED: the copy without that one line answers success for both
    const pressAs = async (inst) => { amM.signinFactsNow = async () => ({ since: 4444, facts: new Map() }); try { return await new Promise((resolve) => { const res = { code: 200, status(c) { this.code = c; return this; }, json: (b) => resolve({ code: res.code, b }) }; inst.r['POST /api/usage/repair-identity']({ headers: {}, body: {} }, res); }); } finally { delete amM.signinFactsNow; } };
    const NOT_READ = () => ({ counts: {}, ms: 0, identities: [], notRead: 'anchor files' });
    const NOT_FIN = () => ({ counts: { restamped: 1 }, ms: 0, identities: [], notFinished: true });
    const BOTH = () => ({ counts: {}, ms: 0, identities: [], notRead: 'mismatch archive', notFinished: true });
    const gRead = await pressAs(await mkUsage(setupUsage, undefined, NOT_READ)), gFin = await pressAs(await mkUsage(setupUsage, undefined, NOT_FIN)), gBoth = await pressAs(await mkUsage(setupUsage, undefined, BOTH));
    ck('(g) a run that could NOT READ its evidence: the press is answered 503 «repair-not-read», its words name the kind (anchor files), no file and no account',
      gRead.code === 503 && gRead.b && gRead.b.code === 'repair-not-read' && /anchor files could not be read/.test(gRead.b.error) && !/\/|sub-|@/.test(gRead.b.error), JSON.stringify(gRead));
    ck('(g) a run that did NOT FINISH inside its bound: the press is answered 503 «repair-not-finished» (what it finished stands)', gFin.code === 503 && gFin.b && gFin.b.code === 'repair-not-finished' && /did not finish within its bound/.test(gFin.b.error), JSON.stringify(gFin));
    ck('(g) a run that is BOTH: «not read» wins (no account was judged)', gBoth.code === 503 && gBoth.b && gBoth.b.code === 'repair-not-read' && /mismatch archive/.test(gBoth.b.error), JSON.stringify(gBoth));
    const PRESS_LINE = usrc.split('\n').find((l) => l.includes("rep.notFinished || rep.notRead") && l.includes("'repair-not-read'")) || 'the press line is not found';
    const noAnswer = M8.load('src/usage-routes.js', anchored(usrc, PRESS_LINE + '\n', '', 'the press told of a run not read / not finished'), 'no-press-answer');
    const rRead = await pressAs(await mkUsage(noAnswer.setupUsage, undefined, NOT_READ)), rFin = await pressAs(await mkUsage(noAnswer.setupUsage, undefined, NOT_FIN));
    ck('(g) RED CONTROL — the copy without that line answers both as a success: the person is told nothing', rRead.code === 200 && rRead.b && rRead.b.success === true && rFin.code === 200 && rFin.b && rFin.b.success === true, JSON.stringify({ rRead, rFin }));
    // (c) NAMED MUTANTS of the two «undecided merges nothing» gates: the leg's own scene rebuilt (the seeds, a first pass that
    // DECIDES and keeps the links, A's sign-in made unreadable, A's newer reading, the undecided pass); each copy drops ONE gate and
    // that harness merges — the same judge reads each red
    let sceneN = 0;
    const undecidedPass = async (setup) => {
      await landed();   // a write owed by the pass before lands first
      door.deadUnder.clear(); await amM.signinFactsSettled([MA, XA], { withinMs: 0 });
      // THE SCENE ON A FOLDER OF ITS OWN: the usage folder has ONE reader (src/usage-cache-folder.js) and every instance this suite made
      // hears that folder's refreshes — the earlier instances, holding A's merged reading in memory, would write it into this scene's reset
      // files. A hub has ONE instance; so each rebuilt scene runs on a cache folder and a machine file no earlier instance reads.
      const dirS = path.join(MD, 'data', `usage-cache-scene-${++sceneN}`), fileS = path.join(MD, 'data', `usage-cache-scene-${sceneN}.json`);
      fs.mkdirSync(dirS, { recursive: true });
      const seeds = [usageWrite.writeCacheObject({ cacheDir: dirS, key: XA, obj: cxSnap(11, tA), source: 'codex-rate-limits', backend: 'codex' }), usageWrite.writeCacheObject({ cacheDir: dirS, key: '__global_codex__', obj: cxSnap(22, tG), source: 'codex-rate-limits', backend: 'codex' })];
      const inst = await mkUsage(setup, { dir: dirS, file: fileS });   // its first pass DECIDES: A on both harnesses
      door.deadUnder.add(amM.subDir(MA)); door.deadUnder.add(amM.codexSubDir(XA));
      await amM.signinFactsSettled([MA, XA], { withinMs: 0 });
      fs.writeFileSync(usageWrite.cacheFileFor(dirS, MA), JSON.stringify({ fetchedAt: aAt, five_hour: { utilization: 33, resets_at: new Date(Date.now() + 36e5).toISOString() } }));
      const u = await inst.usage();
      await SW.afterLanding(fileS, () => true, { timeoutMs: 5000 });   // the scene's own machine file, after the writer's landing
      door.deadUnder.clear();
      return { seeded: seeds.every((w) => w.ok), claudeLinked: u.globalLogin.accountId === MA, codexLinked: u.codexGlobalLogin.accountId === XA, machineA: atOf(fileS) === aAt, xaOwn: atOf(usageWrite.cacheFileFor(dirS, XA)) === tA };
    };
    const judgeU = (p) => p.seeded && p.claudeLinked && p.codexLinked && !p.machineA && p.xaOwn;
    const uCure = await undecidedPass(setupUsage);
    const noClaudeGate = M8.load('src/usage-routes.js', anchored(usrc, 'const gid = linkUndecided ? null : _usageGlobalLink.accountId;', 'const gid = _usageGlobalLink.accountId;', 'the claude road\'s gate'), 'no-claude-gate');
    const noCodexGate = M8.load('src/usage-routes.js', anchored(usrc, 'const gid = _codexLinkUndecided ? null : _codexUsageGlobalLink.accountId;', 'const gid = _codexUsageGlobalLink.accountId;', 'the codex road\'s gate'), 'no-codex-gate');
    const uClaude = await undecidedPass(noClaudeGate.setupUsage), uCodex = await undecidedPass(noCodexGate.setupUsage);
    ck('(c) the undecided pass rebuilt from its scene (the judge the named mutants meet) merges nothing on either harness', judgeU(uCure), JSON.stringify(uCure));
    ck('(c) NAMED MUTANT — the claude road\'s gate dropped (`gid = _usageGlobalLink.accountId`): the undecided pass writes A\'s reading onto the machine login\'s file — red', !judgeU(uClaude) && uClaude.machineA && uClaude.xaOwn, JSON.stringify(uClaude));
    ck('(c) NAMED MUTANT — the codex road\'s gate dropped (`gid = _codexUsageGlobalLink.accountId`): the undecided pass writes the machine login\'s reading onto A\'s file — red', !judgeU(uCodex) && !uCodex.xaOwn && !uCodex.machineA, JSON.stringify(uCodex));
  }
  // (d) THE TICK: one at a time; a sign-in not read is never probed; a door refusal «sign-in-unknown» gives the attempt back
  const { createAutoCliLoop } = require(path.join(REPO, 'src/server/auto-cli-loop.js'));
  const NOW = Date.now();
  const rowRead = { id: 'sub-tick-1', type: 'subscription', backend: 'claude', pooled: false, loggedIn: true, loginState: { state: 'ok' }, facts: { state: 'read' } };
  const rowUnread = { id: 'sub-tick-2', type: 'subscription', backend: 'claude', pooled: false, loggedIn: null, loginState: { state: 'unknown' }, facts: { state: 'unread' } };
  const mkLoop = ({ rows, gate = null, verdictCode = null }) => {
    const st = { probes: [], settles: 0 };
    const dir = fs.mkdtempSync(path.join(ROOT, 'tick-'));
    st.loop = createAutoCliLoop({
      serverSetting: (k) => (k === 'accounts.onDemandQuotaRefresh' ? 'auto-cli' : undefined),
      accounts: { decisionList: () => ({ accounts: rows }), signinFactsSettled: async () => { st.settles++; if (gate) await gate; return { since: 0, facts: new Map() }; } },
      autoCliReady: () => true, USAGE_CACHE_DIR: dir, usageIdentityGroupsCached: () => [], usageEstimator: { estimateFor: () => null },
      projectionRereadFor: () => null, projectionBillingIndex: () => null, lastMemberReadAt: () => 0,
      usage: { refreshViaCliPanel: async (k) => { st.probes.push(k); return false; }, panelVerdictFor: () => (verdictCode ? { at: NOW, code: verdictCode, outcome: 'not-probed', why: verdictCode } : null) },
      onMemberReadingFresh() { }, dataDir: dir, log() { }, warn() { }, now: () => NOW, rand: () => 0.5,
    });
    return st;
  };
  let open; const gate = new Promise((r) => { open = r; });
  const two = mkLoop({ rows: [rowRead], gate });
  const t1 = two.loop.tick(), t2 = two.loop.tick(); open(); await Promise.all([t1, t2]);
  ck(`(d) two ticks entered together: ONE settle, ONE probe — the second returns at once (${two.settles} settle(s), ${two.probes.length} probe(s))`, two.settles === 1 && two.probes.length === 1, JSON.stringify({ settles: two.settles, probes: two.probes }));
  const un = mkLoop({ rows: [rowUnread] }); await un.loop.tick();
  ck('(d) a row whose sign-in is not read is never probed (no attempt, nothing booked)', un.probes.length === 0, JSON.stringify(un.probes));
  const back = mkLoop({ rows: [rowRead], verdictCode: 'sign-in-unknown' }); await back.loop.tick(); await back.loop.tick();
  const kept = mkLoop({ rows: [rowRead], verdictCode: 'login' }); await kept.loop.tick(); await kept.loop.tick();
  ck(`(d) the door refused «sign-in-unknown»: the attempt is given back — the next tick probes again (${back.probes.length}); CONTROL: a «login» refusal keeps its attempt (${kept.probes.length})`, back.probes.length === 2 && kept.probes.length === 1, JSON.stringify({ back: back.probes.length, kept: kept.probes.length }));
  // B-5279: the usage-refresh row turned off inside a tick — the door refused BY THE ROW (refresh-off): nothing was asked, so the attempt
  // is given back like sign-in-unknown's (no failure booked, no backoff) — the same control («login» keeps its attempt) above
  const off = mkLoop({ rows: [rowRead], verdictCode: 'refresh-off' }); await off.loop.tick(); await off.loop.tick();
  ck(`(d) B-5279: the door refused BY THE ROW «refresh-off»: the attempt is given back — no failure booked (${off.probes.length} asks over two ticks)`, off.probes.length === 2, JSON.stringify({ off: off.probes.length }));
}

// ── ⑩ the list's answer to a page (row B-e5ba, lane hub-loop-stalls, 主开发 r18781) ──
console.log('\n⑩ GET /api/accounts — the rows, the machine\'s own sign-in and who can start here, and no file asked on the thread:');
{
  const { accountsAnswer } = require(path.join(REPO, 'src/routes/account-tails.js')), login = path.join(HOME, '.claude', '.credentials.json'), own = path.join(HOME, '.claude.json');
  const KEY = (n) => ['sk', 'ant', 'stand', 'in', String(n).repeat(8)].join('-'), homeOf = (i, key = null) => { fs.mkdirSync(path.dirname(login), { recursive: true });
    fs.writeFileSync(login, JSON.stringify({ claudeAiOauth: { accessToken: `${ACCESS}-home-${i}` } })); fs.writeFileSync(own, JSON.stringify({ oauthAccount: { emailAddress: emailOf(i), organizationName: 'Org ' + i }, ...(key ? { primaryApiKey: key } : {}) })); };
  const dir = () => fs.mkdtempSync(path.join(ROOT, 'page-')), world = async (AM = AccountManager, D = dir()) => {
    const am = new AM({ dataDir: D, safeFs: door }), ids = [0, 1, 2].map((i) => { const { id } = am.createSubscription({ name: 'Page ' + i }); if (i < 2) signIn(am, id, 200 + i); return id; });
    for (const id of ids) am.displayRefresh(id); await am.displaySettled(); const { id: pool } = am.createPool({ name: 'Page pool', members: ids.slice(0, 2) }); am.setPoolTarget(pool, ids[1]); await am.displaySettled(); return { am, ids, pool, D }; };
  /** a page's ask, as the route answers it → the answer, and how many files under the data folder or the home it asked on the thread */
  const wide = async (fn) => { syncAsks.also = ROOT; const n0 = syncAsks.n; try { const out = await fn(); return { out, n: syncAsks.n - n0 }; } finally { syncAsks.also = null; } };
  const asked = (am, o) => wide(async () => { const machine = o === null ? null : await am.machineLoginNow(o); return accountsAnswer({ accounts: am, machine }); });
  homeOf(300, KEY(3)); const w = await world(), { am, ids, pool } = w, a = await asked(am);
  ck('no file is asked on the thread, of the data folder or of the home', a.n === 0, String(a.n));
  ck('…the machine\'s own sign-in and its console key as its files say them, no tail of the key beside the list', a.out.subscription.loggedIn === true && a.out.subscription.email === emailOf(300) && a.out.subscription.org === 'Org 300' && a.out.cliKey.present === true && a.out.cliKey.imported === false && !JSON.stringify(a.out).includes('3'.repeat(8)), JSON.stringify([a.out.subscription, a.out.cliKey]));
  const at0 = await wide(() => [...ids, pool].map((id) => am.evaluateOnHost(am.get(id), null, {})));   // what the release's list asked of the data folder, and its answers
  ck(`…who can start here is what a start is told (${at0.n} asks on the thread for that)`, at0.n >= 5 && JSON.stringify([...ids, pool].map((id) => a.out.verdicts[id])) === JSON.stringify(at0.out) && at0.out[0].usable && !at0.out[2].usable && at0.out[3].usable, JSON.stringify([a.out.verdicts, at0.out]));
  const nt = await wide(() => am.cliUnmeasuredMembers({ shown: true })), nd = await wide(() => am.cliUnmeasuredMembers());
  ck(`the minute's notice of members that wait for the check of a new program asks no file either; who decides by the same list asks them (${nd.n})`, nt.n === 0 && nd.n >= 2 && JSON.stringify(nt.out) === JSON.stringify(nd.out), JSON.stringify([nt, nd]));
  const old = await asked(am, null); ck(`the control: with the machine's sign-in read where the list is made, ${old.n} files of the home on the thread`, old.n === 3 && JSON.stringify([old.out.subscription, old.out.cliKey]) === JSON.stringify([a.out.subscription, a.out.cliKey]), String(old.n));
  homeOf(301); const b = await asked(am); ck('another sign-in there is in the very next answer, and a key that is gone', b.n === 0 && b.out.subscription.email === emailOf(301) && b.out.cliKey.present === false, JSON.stringify([b.out.subscription, b.out.cliKey]));
  homeOf(301, KEY(4)); await asked(am); fs.writeFileSync(own, '{"primaryApi'); const torn = await asked(am); ck('a file a CLI is writing is no sight of a key: the one seen last stands', torn.out.cliKey.present === true && torn.out.subscription.loggedIn === true, JSON.stringify(torn.out.cliKey)); homeOf(301);
  await asked(am); const fresh = await world(), hold = door.holdMs; door.deadUnder.add(HOME); door.holdMs = 150;
  const away = await asked(am, { mostMs: 20 }); ck('a home that does not answer holds the answer so long as it was told, and it says what was known last', away.n === 0 && away.out.subscription.email === emailOf(301), JSON.stringify(away.out.subscription));
  await am.displaySettled(); const still = await asked(am, { mostMs: 5000 }); ck('…and so it does once the read has ended without an answer', still.n === 0 && still.out.subscription.email === emailOf(301), JSON.stringify(still.out.subscription));
  const none = await asked(fresh.am, { mostMs: 20 }); ck('…one that never answered: nobody is signed in, as for a file that cannot be read, and the thread asks nothing', none.n === 0 && none.out.subscription.loggedIn === false && none.out.cliKey.present === false, JSON.stringify(none.out.subscription));
  await am.displaySettled(); await fresh.am.displaySettled(); door.deadUnder.delete(HOME); door.holdMs = hold;
  // THE FILE DOOR'S OWN WORDS (src/safe-fs.js): it says «not in time» once a path; asked again the path is refused by name, at once; a read that waited behind another's hung call ends with a word that has no code.
  // None of them is a word about a sign-in: what was known last stands, in the answer and for the pass that links it, and no file is asked on the thread. The disk's own refusal is one
  const SF = require(path.join(REPO, 'src/safe-fs.js')), inHome = (p) => p === HOME || p.startsWith(HOME + path.sep), coded = (code) => Object.assign(new Error('the disk said it'), { code });
  const WORDS = [['not in time', () => Object.assign(new Error('safe-fs: stat timed out'), { safeFsTimeout: true, code: 'ETIMEDOUT' })], ['not asked again for now', () => SF.pathHungRefusal(login, 30000)], ['still being tried', () => SF.pathTryingRefusal(login)],
    ['no worker', () => SF.noWorkerRefusal('files')], ['every worker busy', () => SF.noIdleRefusal('files')], ['its worker was ended', () => new Error('storage worker restarted')], ['the drive is known to be away', () => coded('storage-blocked')]];
  const words = async (o) => { const out = {}; for (const [k, make] of WORDS) { door.says = (p) => (inHome(p) ? make() : null); const x = await asked(o.am); await o.am.codexLoginNow(); const l = await wide(() => [o.am.machineLogin(), o.am.codexGlobalStatus()]); out[k] = `${x.out.subscription.email} ${l.out[0].email} ${x.n + l.n}`; } door.says = null; return out; };
  await asked(am); await am.codexLoginNow(); const kept = await words(w), LAST = `${emailOf(301)} ${emailOf(301)} 0`;
  ck(`a home that does not answer, in each of the ${WORDS.length} words the file door has for it: what was known last, and no file on the thread`, WORDS.every(([k]) => kept[k] === LAST), JSON.stringify(kept));
  await words(fresh); const silent = await wide(() => [fresh.am.machineLogin(), fresh.am.codexGlobalStatus()]);
  ck('…one that was asked and never once answered: nobody is signed in, and the thread does not ask it instead', silent.n === 0 && silent.out.every((x) => x.loggedIn === false), JSON.stringify(silent));
  door.says = (p) => (inHome(p) ? coded('EACCES') : null); const shut = await asked(am), shutIn = await wide(() => am.machineLogin()); door.says = null;
  ck('…and the disk\'s own refusal is an answer: nobody, as for a read on the thread', shut.out.subscription.loggedIn === false && shutIn.out.loggedIn === false && shut.n + shutIn.n === 0, JSON.stringify([shut.out.subscription, shutIn]));
  const again = await asked(am); fs.rmSync(login); const gone = await asked(am); ck('it answers again, and a sign-in that is gone is gone', again.out.subscription.loggedIn === true && gone.out.subscription.loggedIn === false && gone.out.subscription.email === null, JSON.stringify([again.out.subscription, gone.out.subscription]));
  const start = new AccountManager({ dataDir: w.D, safeFs: door }), cold = accountsAnswer({ accounts: start, machine: { subscription: {}, cliKey: {} } });
  ck('at a start a folder not read yet has no verdict, never «signed in nowhere»', ids.every((id) => !(id in cold.verdicts)) && cold.accounts.length === 4, JSON.stringify(cold.verdicts));
  const MP = mutantCopies('acctpage', REPO), F = 'src/accounts.js', S = fs.readFileSync(path.join(REPO, F), 'utf8'), red = async (from, to, tag) => world(MP.load(F, anchored(S, from, to), tag).AccountManager);
  const r1 = await red('const look = PICTURE.known(() => this.evaluateOnHost(this.get(id), null, {}), { mostMs: Infinity });', 'const look = { value: this.evaluateOnHost(this.get(id), null, {}), missing: [] };', 'verdicts-from-files'), x1 = await asked(r1.am);
  ck(`a copy whose verdicts ask the files is caught (${x1.n} on the thread)`, x1.n >= 5, String(x1.n));
  const r2 = await red('if (!look.missing.length) out[id] = look.value;', 'out[id] = look.value;', 'unknown-is-signed-out'), cold2 = accountsAnswer({ accounts: new r2.am.constructor({ dataDir: r2.D, safeFs: door }), machine: { subscription: {}, cliKey: {} } });
  ck('…and one that takes «not known» for an answer', r2.ids.some((id) => cold2.verdicts[id] && cold2.verdicts[id].usable === false), JSON.stringify(cold2.verdicts));
  homeOf(302); const r3 = await red("{ after: this._display.clock(), keep: () => null, urgent: true });\n    await Promise.race(", "{ after: 0, keep: () => null, urgent: true });\n    if (!this._machineLogin) await Promise.race(", 'answers-from-before'); await asked(r3.am); homeOf(303); const x3 = await asked(r3.am);
  ck('…and one that answers with what it knew before the ask', x3.out.subscription.email === emailOf(302), JSON.stringify(x3.out.subscription));
  homeOf(304); const r4 = await red("return said || (PICTURE.diskSays(d.reason) ? null : had || null);", "return said || (d.reason === 'timeout' ? had || null : null);", 'forgets-at-any-word'); await asked(r4.am); const x4 = await words(r4);
  ck('…and one that keeps it at «not in time» alone, as it was', x4['not in time'].startsWith(emailOf(304)) && x4['not asked again for now'].startsWith('null') && x4['its worker was ended'].startsWith('null'), JSON.stringify(x4));
  // THE MINUTE'S NOTICE, EACH MEMBER BY ITSELF: one whose folder does not answer takes nobody else off it, and is itself as it was said before
  const held = async (AM) => { const m = await world(AM), on = (id) => { m.am._unplaceableWhy = (be, mid) => { m.am._readAuthFor('claude', mid); return mid === id || id === 'all' ? { code: 'cli-unmeasured' } : null; }; }, names = () => { const told = {}, r = m.am.cliUnmeasuredMembers({ shown: true, told }); return `${r.map((x) => x.name).join('+') || 'nobody'}, ${told.unread || 0} not known`; };
    const out = []; on('all'); const f = m.am.subDir(m.ids[1]); door.says = (p) => (p.startsWith(f + path.sep) || p === f ? SF.pathHungRefusal(f, 30000) : null);
    m.am.displayRefresh(m.ids[1]); await m.am.displaySettled(); out.push(names()); door.says = null; m.am.displayRefresh(m.ids[1]); await m.am.displaySettled(); out.push(names());
    door.says = (p) => (p.startsWith(f + path.sep) || p === f ? SF.pathHungRefusal(f, 30000) : null); m.am.displayRefresh(m.ids[1]); await m.am.displaySettled(); out.push(names()); door.says = null; m.am.displayRefresh(m.ids[1]); await m.am.displaySettled(); on('none'); out.push(names()); return { out, m }; };
  const h1 = await held(AccountManager), h2 = await held(MP.load(F, anchored(S, "return this._unmeasuredShown = [...(look.value || []).filter((m) => !unread.has(m.id)), ...(this._unmeasuredShown || []).filter((m) => unread.has(m.id))];", "if (!unread.size) this._unmeasuredShown = look.value; return this._unmeasuredShown || [];", 'one-empties-all'), 'one-empties-all').AccountManager);
  ck('a member whose folder does not answer: the other one is named at once, itself where it was named before, and it is counted as not known', JSON.stringify(h1.out) === JSON.stringify(['Page 0, 1 not known', 'Page 0+Page 1, 0 not known', 'Page 0+Page 1, 1 not known', 'nobody, 0 not known']), JSON.stringify(h1.out));
  ck('RED (a copy where one that is not known keeps the whole answer before): nobody is named', h2.out[0] === 'nobody, 1 not known', JSON.stringify(h2.out));
  for (const o of [w, fresh, r1, r2, r3, r4, h1.m, h2.m]) { await o.am.displaySettled(); o.am.close(); } start.close();
}

// ── ⑥ the census ─────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n⑥ the census — each reader of a row\'s sign-in fields, one kind (DISPLAY / TURN / PERSON / TIMER):');
// ── ⑨ the expiry sweep's TWO instants (主开发 r2067): the settle's `since` (what the decision road may read) is not the ledger's
// birth («watching since»: what the grace gate reads). A parameter named `since` shadowed the birth, so the birth was never
// persisted and a login that died AFTER the hub began watching read as a pre-existing death: recorded, SILENT
console.log('\n⑨ the expiry sweep keeps the ledger\'s birth apart from the settle\'s instant (主开发 r2067):');
{
  const LE = require(path.join(REPO, 'src/login-expiry.js'));
  const watch = require(path.join(REPO, 'src/server/login-expiry-watch.js'));
  const dirW = fs.mkdtempSync(path.join(ROOT, 'lew-'));
  let tw = 1_800_000_000_000, deadAt = null;
  const live = (t) => ({ claudeAiOauth: { accessToken: 'a', refreshToken: 'r', expiresAt: t + 6 * 3600e3, refreshTokenExpiresAt: t + 25 * 86400e3, scopes: ['user:inference'] } });
  const wiped = () => ({ claudeAiOauth: { accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: deadAt, scopes: ['user:inference'] } });
  const acctW = { list: () => ({ accounts: [{ id: 'sub-w1', name: 'W1', type: 'subscription', backend: 'claude' }] }), decisionLoginStateOf: (id, t) => LE.loginState(deadAt != null ? wiped() : live(t), t) };
  const filedW = [];
  const wW = watch.create({ accounts: acctW, userTodos: { add: (k, i) => filedW.push(i), resolve: () => { } }, dataDir: dirW, now: () => tw, log: () => { } });
  const t0 = tw;
  wW.sweep({ since: tw - 5 });   // the timer's settle: confirmed just before the sweep
  await wW.whenWritten();   // B-0248 unit 5 (lane bl-loop-b): the ledger is the store writer's, written on its thread
  const filedBirth = (() => { try { return JSON.parse(fs.readFileSync(path.join(dirW, 'login-expiry.json'), 'utf8')).since; } catch { return undefined; } })();
  ck('(a) the ledger\'s BIRTH is the first sweep\'s own instant and it is persisted, whatever settle instant the timer hands', wW.watchingSince() === t0 && filedBirth === t0, JSON.stringify({ birth: wW.watchingSince(), filed: filedBirth, t0 }));
  tw += 2 * 3600e3; deadAt = tw - 3600e3;   // the login dies an hour ago: AFTER the birth, before this settle's instant
  wW.sweep({ since: tw - 5 });
  ck('(b) a login that dies AFTER the hub began watching is SAID (an item filed), never recorded as a pre-existing death', filedW.length === 1, JSON.stringify(filedW.map((i) => i.text || i.title || '?')));
}

// ── ⑩ A WRITER THAT CHANGES WHAT A ROW SHOWS PUSHES THE RECOMPUTED ROWS IN ITS OWN STEP (主开发 r2201 / r2204): the page never
// waits on a landing for an act of ours — (a) a pool default switch, (b) a sign-in finished through our flow. RED: a copy of the
// store whose two writers lack their push (the pool default's: its own and _noteSlot's; the finish's own) answers only at a later landing
console.log('\n⑩ a writer that changes what a row shows pushes the rows in its own step (主开发 r2204):');
{
  const stepPushes = async (Mgr) => {
    const pushes = [];
    const am = new Mgr({ dataDir: fs.mkdtempSync(path.join(ROOT, 'push-')), safeFs: door, platform: 'linux', onChange: (l) => pushes.push(l.accounts) });
    const A = am.createSubscription({ name: 'Push A' }).id; signIn(am, A, 101); am.finalizeSubscription(A);
    const B = am.createSubscription({ name: 'Push B' }).id; signIn(am, B, 102); am.finalizeSubscription(B);
    const pool = am.createPool({ name: 'Push P', members: [A, B] });
    const C = am.createSubscription({ name: 'Push C' }).id;
    await am.displaySettled(); await new Promise((r) => setTimeout(r, 150));   // every landing and its coalesced push are past
    pushes.length = 0;
    am.setPoolTarget(pool.id, pool.current === A ? B : A);
    const switched = pushes.length ? (pushes[pushes.length - 1].find((x) => x.id === pool.id) || null) : null;   // read in the SAME step: no await yet
    const want = pool.current === A ? B : A;
    signIn(am, C, 103);
    pushes.length = 0;
    am.finalizeSubscription(C);
    const signed = pushes.length ? (pushes[pushes.length - 1].find((x) => x.id === C) || null) : null;
    await am.displaySettled();
    return { switched: !!switched && switched.current === want, signed: !!signed && signed.loggedIn === true && signed.email === emailOf(103), seen: { pool: switched && switched.current, want, c: signed && { loggedIn: signed.loggedIn, email: signed.email } } };
  };
  const real = await stepPushes(AccountManager);
  ck('(a) a pool default switch pushes the rows IN ITS OWN STEP — the pool row names its new member, no wait on any landing', real.switched, JSON.stringify(real.seen));
  ck('(b) a sign-in finished through our flow pushes the rows IN ITS OWN STEP — the row signed in, with its address', real.signed, JSON.stringify(real.seen));
  const M10 = mutantCopies('acctpush', REPO);
  const srcA = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8');
  const noPush = anchored(anchored(srcA,
    "    this._notify();\n    return { id, current: subId, name: target.name, swept };\n", "    return { id, current: subId, name: target.name, swept };\n", 'the pool default\'s own push (setPoolTarget)'),
    "    this._displaySeed(a);   // B-360d: the person's own sign-in — the row right at once\n    this._notify();\n    const { accessToken: _accessToken, ...publicInfo } = info;\n",
    "    this._displaySeed(a);   // B-360d: the person's own sign-in — the row right at once\n    const { accessToken: _accessToken, ...publicInfo } = info;\n", 'the finish\'s push');
  const red = await stepPushes(M10.load('src/accounts.js', noPush, 'nopush').AccountManager);
  ck('(a)/(b) RED CONTROL — the store without the two writers\' push: neither row reaches the page in the writer\'s step', !red.switched && !red.signed, JSON.stringify(red.seen));
}

const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const CENSUS = [
  { f: 'src/accounts.js', kind: 'DISPLAY', who: 'list() / rowOf() and their broadcast', has: ['_rowsOf(this._state.accounts)', 'rowOf(id) { const a = this.get(id); return a ? this._rowsOf([a])[0] : null; }'], unread: 'facts {state: unread}, loggedIn null', unreadable: 'facts {state: unreadable, reason}' },
  { f: 'src/server/backend-status-route.js', kind: 'DISPLAY', who: 'the onboarding chips\' counts', has: ['namedUnread', 'namedUnreadable'], unread: '«reading N account sign-in(s)…»', unreadable: '«N account sign-in(s) could not be read»' },
  { f: 'src/usage-routes.js', kind: 'DISPLAY', who: 'GET /api/usage `logins` (ALSO CURED: it read every account\'s file on the loop)', has: ['const rd = accounts.displayReaderOf(a.id);'], unread: 'no entry (no claim)', unreadable: 'no entry (no claim)' },
  { f: 'src/server/oat-shape-routes.js', kind: 'DISPLAY', who: 'the shape dialog\'s row (one row by its id)', has: ['accounts.rowOf(id)'], not: ['accounts.list()'], unread: 'the row\'s facts', unreadable: 'the row\'s facts' },
  { f: 'src/server/usage-pool-engine.js', kind: 'TURN', who: 'a reading\'s and a rejection\'s slot (readingSlotFor / rejectionSlotFor)', has: ['function readingSlotFor(session', 'function rejectionSlotFor(session'], unread: 'never the list', unreadable: 'never the list' },
  { f: 'src/server/account-usage-routes.js', kind: 'PERSON', who: 'a sign-in\'s same-account fold (finalize dupOf)', has: ['await accounts.signinFactsNow(compared)', 'foldUnjudged = own.state !== \'read\' ? bears.map(', ': rowsNow.filter((x) => !read(x))'], unread: 'read now (the folders it compares), bounded', unreadable: 'never folded into (both kept) — and SAID (foldUnjudged)' },
  { f: 'src/server/account-usage-routes.js', kind: 'PERSON', who: 'a host\'s email backfill and fold (accounts-status)', has: ['const readNow = (x) => !x.facts || x.facts.state === \'read\';'], unread: 'read now, awaited', unreadable: 'no backfill, no fold — and SAID (foldUnjudged)' },
  { f: 'src/lib/manage-agents.js', kind: 'DISPLAY', who: 'the host\'s «could not compare» where Manage Agents reads the host\'s accounts answer (client; the host\'s words: «two rows may name one account»)', has: ['export function sayHostFoldUnjudged(hostId, r)', 'foldUnjudgedWords(r && r.foldUnjudged, { host: true })', "t('Could not compare with {names} — their sign-in could not be read; two rows may name one account', { names })", 'sayHostFoldUnjudged(hostId, cur);', 'if (selectedHost) sayHostFoldUnjudged(selectedHost, racct);', 'if (!r.merged && foldUnjudgedWords(r.foldUnjudged)) showToast('], unread: 'said once a change', unreadable: 'said once a change' },
  { f: 'src/usage-routes.js', kind: 'PERSON', who: '⟳ and the tick\'s pick (refreshViaCliPanel), what a press may begin at (ownPanel) + the token road\'s same-account email', has: ['await accounts.signinFactsNow([key])', 'probeEligibility(accounts.decisionRowOf(key, { since })) === PROBEABLE', 'await accounts.signinFactsNow(compared)', 'const rowsNow = accounts.decisionList({ since }).accounts || [];'], unread: 'read now, awaited', unreadable: 'refused by name, no spawn, never «re-login»' },
  { f: 'src/server/auto-cli-loop.js', kind: 'TIMER', who: 'the automatic usage read\'s tick', has: ['await d.accounts.signinFactsSettled();', 'd.accounts.decisionList({ since: factsSince })', 'probeEligibility(a) === SIGNIN_UNKNOWN) continue;', 'if (ticking) return;'], not: ['d.accounts.list().accounts'], unread: 'NO probe this tick', unreadable: 'NO probe this tick' },   // stale-pins: kept — `not` checks the release's read is GONE
  { f: 'src/server/login-expiry-watch.js', kind: 'TIMER', who: 'the login-expiry sweep (its notices)', has: ['accounts.decisionLoginStateOf(a.id, t, ', 'accounts.signinFactsSettled()', 'sweep({ since: settled && settled.since })'], not: ['accounts.loginStateOf(a.id, t)'], unread: 'no notice, no retraction', unreadable: 'no notice, no retraction' },   // stale-pins: kept — `not` checks the release's read is GONE
  { f: 'src/accounts.js', kind: 'DISPLAY', who: 'who can start here, beside the list\'s rows (verdictsHere, row B-e5ba)', has: ['const look = PICTURE.known(() => this.evaluateOnHost(this.get(id), null, {}), { mostMs: Infinity }); if (!look.missing.length)'], unread: 'no verdict', unreadable: 'no verdict' },
  { f: 'src/usage-routes.js', kind: 'TIMER', who: 'the machine login\'s link and merge (ingestPassiveUsage)', has: ['const dec = accounts.decisionList().accounts || [];', 'const gid = linkUndecided ? null : _usageGlobalLink.accountId;', 'const gid = _codexLinkUndecided ? null : _codexUsageGlobalLink.accountId;', 'const ingestConfirmed = () => Promise.all([accounts.signinFactsSettled().catch(() => null), machineLoginSeen()])'], unread: 'no link decided, no merge', unreadable: 'no link decided, no merge' },
  { f: 'src/server/usage-pool-engine.js', kind: 'TIMER', who: 'the boot / hourly / manual identity repair (the rows it keys on)', has: ['accounts.decisionList(since != null ? { since } : {})'], unread: 'no email: never grouped by one', unreadable: 'the same' },
  { f: 'server.js', kind: 'TIMER', who: 'the boot and hourly repairs await the facts first', has: ["repairIdentityAnchors('boot', { since: settled && settled.since })", "repairIdentityAnchors('hourly', { since: settled && settled.since })"], unread: '—', unreadable: '—' },
  { f: 'src/usage-routes.js', kind: 'PERSON', who: 'the manual identity repair (a person\'s press: read now, bounded, at the head of the queue)', has: ['settled = await accounts.signinFactsNow(null)', "repairIdentityAnchors('manual', { since: settled && settled.since })"], unread: 'read now within the person\'s bound', unreadable: 'no email: never grouped by one' },
  { f: 'src/server/usage-pool-engine.js', kind: 'TIMER', who: 'the identity groups\' decision-road confirmations, asked behind (60 s; their rows key nothing since B-6a92 r5264: the release\'s grouping the door read is gone, the hold and its door read ONE notion) and, since B-87fd unit 4 (主开发 r3311 MUST 1), the names and records over the KEPT facts at any age — landed once', has: ['accounts.decisionList({ withinMs: 60000 });', 'const kept = accounts.decisionList({ since: 0 }).accounts || [];', "const f = accounts.signinFacts(accountId, { since: 0 });"], unread: 'never landed: the release\'s grouping until its first landing (the row\'s own account reads the same groups)', unreadable: 'the groups: judged, no record — unproven, apart' },
  { f: 'server.js', kind: 'TIMER', who: 'OTel\'s org→account email fallback (per record, no wait)', has: ['listAccounts: () => accounts.decisionList().accounts || [],'], unread: '«unknown org» (counted), the rid not remembered', unreadable: 'the same' },
  { f: 'src/lib/manage-agents.js', kind: 'DISPLAY', who: 'the accounts dialog\'s rows (client)', has: ['export function factsWordsHtml(a)', "t('sign-in not read yet')", "t('sign-in could not be read ({why})', { why })"], unread: '«sign-in not read yet»', unreadable: '«sign-in could not be read (why)»' },
  { f: 'src/lib/app.js', kind: 'DISPLAY', who: 'New Session\'s account choices (client)', has: ["t('sign-in not read yet')"], unread: 'offered with its words', unreadable: 'offered with its words' },
  { f: 'src/lib/session-lifecycle.js', kind: 'DISPLAY', who: 'the pre-spawn refusals (client)', has: ["if (a.facts && a.facts.state !== 'read') return null;"], unread: 'refuses nothing (the spawn reads fresh)', unreadable: 'refuses nothing' },
  { f: 'src/resume-account.js', kind: 'DISPLAY', who: 'a resume\'s account verdict', has: ["if (a.facts && a.facts.state !== 'read') return { ok: true, unjudged: true };"], unread: 'no claim', unreadable: 'no claim' },
  { f: 'src/lib/setup-flows.js', kind: 'DISPLAY', who: 'the onboarding chips (client)', has: ["t('reading {n} account sign-in(s)…', { n: unread })"], unread: '«reading…» (asked once more after the door\'s deadline)', unreadable: '«could not be read»' },
];
const KINDS = new Set(['DISPLAY', 'TURN', 'PERSON', 'TIMER']);
for (const r of CENSUS) {
  const s = src(r.f);
  const okHas = r.has.every((h) => s.includes(h)), okNot = !(r.not || []).some((h) => s.includes(h));
  ck(`${r.kind.padEnd(7)} ${r.f} — ${r.who} · not read yet: ${r.unread} · could not be read: ${r.unreadable}`, KINDS.has(r.kind) && okHas && okNot,
    !okHas ? 'missing: ' + r.has.filter((h) => !s.includes(h)).join(' | ') : 'still: ' + (r.not || []).filter((h) => s.includes(h)).join(' | '));
}
// a decider reading the DISPLAY list for a sign-in field is a NEW row without a census entry: the files above hold no such read
const deciders = ['src/server/auto-cli-loop.js'];
for (const f of deciders) ck(`${f}: no display list read`, !/accounts\.list\(\)/.test(src(f)));

console.log(`\n${fail ? `${fail} FAILED` : 'ALL PASS'} (${pass} passed)`);
process.exit(fail ? 1 : 0);
